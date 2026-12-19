import { Chess, Square } from 'chess.js';
import {
  AnalyzedGame,
  AnalyzedMove,
  AppLanguage,
  ChessPlatform,
  MoveKind,
  PlayerColor,
} from '../types/chess';
import {
  BilingualText,
  CourseEngineMode,
  LichessExplorerBracketId,
  OpeningCourse,
  OpeningLineKind,
  OpeningMoveNode,
  OpeningMoveStyle,
  PersonalOpeningPositionInsight,
} from '../data/openings/types';
import {
  getOfflineEcoDatabase,
  normalizeEcoFenKey,
} from '../data/openings/ecoDatabase';
import {
  inspectOpeningMoveBoardTraits,
} from '../utils/dynamicOpeningInterpreter';
import {
  OpeningShapeProfile,
  resolveOpeningProfile,
} from '../utils/openingShapeAnalyzer';
import {
  buildMatureSpoilerFreeQuizHint,
  cloneOpeningLineNarrativeState,
  createOpeningLineNarrativeState,
  CURRENT_OPENING_NARRATIVE_VERSION,
  narrateOpeningMove,
  OpeningLineNarrativeState,
  resolveOpeningThemeProfile,
} from '../utils/openingCoachNarrative';
import {
  buildPersonalOpeningTreeIndex,
  getOpeningTreePositionView,
  PersonalOpeningTreeIndex,
} from '../utils/personalOpeningTree';
import { evaluateMoveCoach } from '../utils/moveCoach';
import { cpToWinPercentage } from '../utils/lilaFormulas';
import { compileOpeningCourse } from '../utils/openingsTrainerLogic';
import {
  StockfishMultiPvResult,
  StockfishWasmService,
} from './stockfishEngine';
import {
  CachedExplorerMove,
  getCachedExplorerResponse,
  putCachedExplorerResponse,
} from './adoptedOpeningStorage';

// ============================================================================
// 1. Constants, Options & Eligibility Helpers
// ============================================================================

export const MIN_ADOPT_VARIATION_PLIES = 6; // 3 full moves (6 half-moves)
export const TRAP_OPPONENT_LOSS_CP_THRESHOLD = 130; // >= 1.3 pawns
export const PERSONAL_REPLY_SOUND_MAX_CP = 40; // <= 0.4 pawns
export const PERSONAL_REPLY_MISTAKE_MIN_CP = 80; // >= 0.8 pawns
export const CHESS_COM_TO_LICHESS_RATING_OFFSET = 250; // Realistic ~200-300 point bridge

export interface LichessBracketOption {
  id: LichessExplorerBracketId;
  labelAr: string;
  labelEn: string;
  ratingsParam?: string;
  isMasters?: boolean;
}

export const LICHESS_BRACKET_OPTIONS: readonly LichessBracketOption[] = [
  {
    id: '1400-1600',
    labelAr: '1400–1600',
    labelEn: '1400–1600',
    ratingsParam: '1400,1600',
  },
  {
    id: '1600-1800',
    labelAr: '1600–1800',
    labelEn: '1600–1800',
    ratingsParam: '1600,1800',
  },
  {
    id: '1800-2000',
    labelAr: '1800–2000',
    labelEn: '1800–2000',
    ratingsParam: '1800,2000',
  },
  {
    id: '2000+',
    labelAr: '2000+',
    labelEn: '2000+',
    ratingsParam: '2000,2200,2500',
  },
  {
    id: 'masters',
    labelAr: 'الأساتذة (Masters)',
    labelEn: 'Masters',
    isMasters: true,
  },
];

export interface RecommendedBracketResult {
  bracket: LichessExplorerBracketId;
  detectedRating: number | null;
  adjustedLichessRating: number | null;
  detectedPlatform: ChessPlatform | null;
  sampleGamesCount: number;
  chessComOffsetApplied: number;
}

/**
 * Inspects the user's imported games to determine their recent rating & platform,
 * mapping Chess.com ratings realistically (+250 Elo) to the matching Lichess Explorer bracket.
 * Example: ~1580 Chess.com -> ~1830 Lichess equivalent -> `1800-2000` (never `1400`).
 */
export function resolveRecommendedLichessBracket(
  games: readonly AnalyzedGame[]
): RecommendedBracketResult {
  if (!Array.isArray(games) || games.length === 0) {
    return {
      bracket: '1600-1800',
      detectedRating: null,
      adjustedLichessRating: null,
      detectedPlatform: null,
      sampleGamesCount: 0,
      chessComOffsetApplied: 0,
    };
  }

  // Prefer recent rated rapid/blitz/classical games (newest first, up to 25)
  const rated = [...games]
    .filter((g) => typeof g.userRating === 'number' && Number.isFinite(g.userRating) && g.userRating >= 400)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 25);

  if (rated.length === 0) {
    return {
      bracket: '1600-1800',
      detectedRating: null,
      adjustedLichessRating: null,
      detectedPlatform: null,
      sampleGamesCount: 0,
      chessComOffsetApplied: 0,
    };
  }

  // Prioritize rapid games if user has >= 4 of them, otherwise all rated games
  const rapidGames = rated.filter((g) => g.timeClass === 'rapid' || g.speed === 'rapid');
  const sample = rapidGames.length >= 4 ? rapidGames.slice(0, 15) : rated.slice(0, 15);

  let chessComCount = 0;
  let lichessCount = 0;
  for (const g of sample) {
    if (g.platform === 'chess.com') chessComCount++;
    else lichessCount++;
  }

  const dominantPlatform: ChessPlatform =
    chessComCount > lichessCount
      ? 'chess.com'
      : lichessCount > chessComCount
      ? 'lichess'
      : sample[0].platform || 'lichess';

  // Compute median rating of the dominant platform's games for noise resistance
  const platformRatings = sample
    .filter((g) => g.platform === dominantPlatform)
    .map((g) => g.userRating)
    .sort((a, b) => a - b);

  const mid = Math.floor(platformRatings.length / 2);
  const detectedRating =
    platformRatings.length % 2 === 1
      ? platformRatings[mid]
      : Math.round((platformRatings[mid - 1] + platformRatings[mid]) / 2);

  const chessComOffsetApplied =
    dominantPlatform === 'chess.com' ? CHESS_COM_TO_LICHESS_RATING_OFFSET : 0;
  const adjustedLichessRating = detectedRating + chessComOffsetApplied;

  let bracket: LichessExplorerBracketId;
  if (adjustedLichessRating >= 2000) {
    bracket = '2000+';
  } else if (adjustedLichessRating >= 1800) {
    bracket = '1800-2000';
  } else if (adjustedLichessRating >= 1600) {
    bracket = '1600-1800';
  } else {
    bracket = '1400-1600';
  }

  return {
    bracket,
    detectedRating,
    adjustedLichessRating,
    detectedPlatform: dominantPlatform,
    sampleGamesCount: sample.length,
    chessComOffsetApplied,
  };
}

export interface AdoptVariationEligibility {
  eligible: boolean;
  plyCount: number;
  eco: string;
  canonicalId: string;
  openingNameAr: string;
  openingNameEn: string;
  familyNameAr: string;
  familyNameEn: string;
  ideaAr: string;
  ideaEn: string;
  trumpsAr: string;
  trumpsEn: string;
  trunkMovesSan: string[];
}

/**
 * Determines whether the user in "What-If?" Mode has walked >= 3 full moves (6 plies)
 * into an opening/variation different from the current lesson course, making it eligible
 * for the "اعتماد هذا التفريع للتعلم" suggestion button.
 */
export function evaluateAdoptVariationEligibility(params: {
  courseId: string;
  courseTitle?: BilingualText;
  courseEco?: string;
  courseCanonicalId?: string;
  isWhatIfMode: boolean;
  sanHistory: readonly string[];
  fenHistory: readonly string[];
  currentFen: string;
}): AdoptVariationEligibility {
  const {
    courseId,
    courseTitle,
    courseEco,
    courseCanonicalId,
    isWhatIfMode,
    sanHistory,
    fenHistory,
    currentFen,
  } = params;

  const empty: AdoptVariationEligibility = {
    eligible: false,
    plyCount: sanHistory.length,
    eco: courseEco || 'A00',
    canonicalId: '',
    openingNameAr: '',
    openingNameEn: '',
    familyNameAr: '',
    familyNameEn: '',
    ideaAr: '',
    ideaEn: '',
    trumpsAr: '',
    trumpsEn: '',
    trunkMovesSan: [...sanHistory],
  };

  if (!isWhatIfMode || sanHistory.length < MIN_ADOPT_VARIATION_PLIES) {
    return empty;
  }

  // Ensure position is not already game over
  try {
    const c = new Chess(currentFen);
    if (c.isGameOver() || c.moves().length === 0) return empty;
  } catch {
    return empty;
  }

  const profileAr: OpeningShapeProfile = resolveOpeningProfile({
    courseId,
    courseTitle,
    courseEco,
    courseCanonicalId,
    fenHistory,
    sanHistory,
    currentFen,
    isWhatIfMode: true,
    language: 'ar',
  });
  const profileEn: OpeningShapeProfile = resolveOpeningProfile({
    courseId,
    courseTitle,
    courseEco,
    courseCanonicalId,
    fenHistory,
    sanHistory,
    currentFen,
    isWhatIfMode: true,
    language: 'en',
  });

  // Must actually be a different variation/opening than the active course
  if (!profileAr.isTransposed) {
    return empty;
  }

  return {
    eligible: true,
    plyCount: sanHistory.length,
    eco: profileAr.eco || profileEn.eco || 'A00',
    canonicalId: profileAr.canonicalId,
    openingNameAr: profileAr.name,
    openingNameEn: profileEn.name,
    familyNameAr: profileAr.familyName,
    familyNameEn: profileEn.familyName,
    ideaAr: profileAr.idea,
    ideaEn: profileEn.idea,
    trumpsAr: profileAr.trumps,
    trumpsEn: profileEn.trumps,
    trunkMovesSan: [...sanHistory],
  };
}

// ============================================================================
// 2. Lichess Explorer API Client (Rate-Limit, 429 Exponential Backoff, Cache)
// ============================================================================

export interface ExplorerFetchResult {
  ok: boolean;
  offlineFallback: boolean;
  fromCache: boolean;
  totalGames: number;
  moves: CachedExplorerMove[];
}

export function buildLichessExplorerUrl(
  fen: string,
  bracket: LichessExplorerBracketId
): string {
  const opt =
    LICHESS_BRACKET_OPTIONS.find((b) => b.id === bracket) ??
    LICHESS_BRACKET_OPTIONS[1];
  const encodedFen = encodeURIComponent(fen);
  if (opt.isMasters) {
    return `https://explorer.lichess.ovh/masters?fen=${encodedFen}&topGames=0&recentGames=0`;
  }
  const ratings = opt.ratingsParam || '1600,1800';
  return `https://explorer.lichess.ovh/lichess?fen=${encodedFen}&ratings=${encodeURIComponent(
    ratings
  )}&speeds=rapid,blitz,classical&topGames=0&recentGames=0`;
}

function abortableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

let lastExplorerNetworkRequestAt = 0;

export async function fetchLichessExplorerMoves(params: {
  fen: string;
  bracket: LichessExplorerBracketId;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
  rateLimitMs?: number;
  requestTimeoutMs?: number;
  skipPersistentCache?: boolean;
}): Promise<ExplorerFetchResult> {
  const {
    fen,
    bracket,
    signal,
    fetchFn,
    rateLimitMs = 400,
    requestTimeoutMs = 4500,
    skipPersistentCache = false,
  } = params;

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const cacheKey = `${normalizeEcoFenKey(fen)}|${bracket}`;
  if (!skipPersistentCache) {
    const cached = await getCachedExplorerResponse(cacheKey);
    if (cached) {
      return {
        ok: true,
        offlineFallback: false,
        fromCache: true,
        totalGames: cached.totalGames,
        moves: cached.moves,
      };
    }
  }

  // Respect browser offline status immediately
  if (
    !fetchFn &&
    typeof navigator !== 'undefined' &&
    navigator.onLine === false
  ) {
    return {
      ok: false,
      offlineFallback: true,
      fromCache: false,
      totalGames: 0,
      moves: [],
    };
  }

  const activeFetch =
    fetchFn ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!activeFetch) {
    return {
      ok: false,
      offlineFallback: true,
      fromCache: false,
      totalGames: 0,
      moves: [],
    };
  }

  const url = buildLichessExplorerUrl(fen, bracket);
  const maxRetriesOn429 = 2;

  for (let attempt = 0; attempt <= maxRetriesOn429; attempt++) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Safe rate-limit spacing (350-500ms) between sequential network calls
    const elapsedSinceLast = Date.now() - lastExplorerNetworkRequestAt;
    if (rateLimitMs > 0 && elapsedSinceLast < rateLimitMs) {
      await abortableDelay(rateLimitMs - elapsedSinceLast, signal);
    }
    lastExplorerNetworkRequestAt = Date.now();

    const perReqController = new AbortController();
    const onParentAbort = () => perReqController.abort();
    signal?.addEventListener('abort', onParentAbort, { once: true });
    const reqTimer = setTimeout(() => perReqController.abort(), requestTimeoutMs);

    try {
      const resp = await activeFetch(url, {
        headers: { Accept: 'application/json' },
        signal: perReqController.signal,
      });

      clearTimeout(reqTimer);
      signal?.removeEventListener('abort', onParentAbort);

      if (resp.status === 429) {
        if (attempt < maxRetriesOn429) {
          const backoffMs = Math.min(2500, (attempt + 1) * 900);
          await abortableDelay(backoffMs, signal);
          continue;
        }
        return {
          ok: false,
          offlineFallback: true,
          fromCache: false,
          totalGames: 0,
          moves: [],
        };
      }

      if (!resp.ok) {
        return {
          ok: false,
          offlineFallback: true,
          fromCache: false,
          totalGames: 0,
          moves: [],
        };
      }

      const data = (await resp.json()) as {
        white?: number;
        draws?: number;
        black?: number;
        moves?: Array<{
          uci?: string;
          san?: string;
          white?: number;
          draws?: number;
          black?: number;
          averageRating?: number;
        }>;
      };

      const rawMoves = Array.isArray(data?.moves) ? data.moves : [];
      const parsedMoves: CachedExplorerMove[] = rawMoves
        .filter((m) => Boolean(m && m.uci && m.san))
        .map((m) => {
          const w = Number(m.white) || 0;
          const d = Number(m.draws) || 0;
          const b = Number(m.black) || 0;
          return {
            uci: String(m.uci).trim().toLowerCase(),
            san: String(m.san).trim(),
            white: w,
            draws: d,
            black: b,
            total: w + d + b,
            averageRating:
              typeof m.averageRating === 'number' ? m.averageRating : undefined,
          };
        })
        .filter((m) => m.total > 0)
        .sort((a, b) => b.total - a.total);

      const totalGames =
        (Number(data?.white) || 0) +
        (Number(data?.draws) || 0) +
        (Number(data?.black) || 0) ||
        parsedMoves.reduce((acc, m) => acc + m.total, 0);

      if (!skipPersistentCache) {
        await putCachedExplorerResponse(cacheKey, {
          moves: parsedMoves,
          totalGames,
          cachedAt: Date.now(),
        });
      }

      return {
        ok: true,
        offlineFallback: false,
        fromCache: false,
        totalGames,
        moves: parsedMoves,
      };
    } catch (err) {
      clearTimeout(reqTimer);
      signal?.removeEventListener('abort', onParentAbort);
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      // Network error or timeout -> silent offline fallback
      return {
        ok: false,
        offlineFallback: true,
        fromCache: false,
        totalGames: 0,
        moves: [],
      };
    }
  }

  return {
    ok: false,
    offlineFallback: true,
    fromCache: false,
    totalGames: 0,
    moves: [],
  };
}

// ============================================================================
// 3. Trap / Mistake Classifier & Personal Reply Soundness Helpers (Pure)
// ============================================================================

function toWhiteCp(evalRes: Pick<StockfishMultiPvResult, 'cp' | 'mate'> | null): number {
  if (!evalRes) return 0;
  if (evalRes.mate !== undefined && evalRes.mate !== null && evalRes.mate !== 0) {
    return evalRes.mate > 0 ? 10000 : -10000;
  }
  return evalRes.cp ?? 0;
}

export interface OpponentCandidateClassification {
  isTrapOrMistake: boolean;
  lineKind: OpeningLineKind;
  opponentCpLoss: number;
  userAdvantageAfterCp: number;
}

/**
 * Classifies an opponent's popular human move via Stockfish:
 * - Loss >= 1.3 pawns (130 cp) or allowing forced mate -> `trap_punishment` ("فخ / خطأ شائع للخصم")
 * - Otherwise -> `main` (or `personal` if primarily driven by user's personal games).
 */
export function classifyOpponentCandidateMove(params: {
  evalBeforeWhite: Pick<StockfishMultiPvResult, 'cp' | 'mate'> | null;
  evalAfterWhite: Pick<StockfishMultiPvResult, 'cp' | 'mate'>;
  userColor: PlayerColor;
  personalFacedCount?: number;
}): OpponentCandidateClassification {
  const { evalBeforeWhite, evalAfterWhite, userColor, personalFacedCount = 0 } = params;
  const oppColor: PlayerColor = userColor === 'white' ? 'black' : 'white';
  const oppSign = oppColor === 'white' ? 1 : -1;
  const userSign = userColor === 'white' ? 1 : -1;

  const whiteBefore = toWhiteCp(evalBeforeWhite);
  const whiteAfter = toWhiteCp(evalAfterWhite);
  const oppBefore = whiteBefore * oppSign;
  const oppAfter = whiteAfter * oppSign;
  const opponentCpLoss = Math.max(0, oppBefore - oppAfter);
  const userAdvantageAfterCp = whiteAfter * userSign;

  const allowsForcedMateForUser =
    evalAfterWhite.mate !== undefined &&
    evalAfterWhite.mate !== null &&
    evalAfterWhite.mate * userSign > 0;

  const isTrapOrMistake =
    allowsForcedMateForUser ||
    opponentCpLoss >= TRAP_OPPONENT_LOSS_CP_THRESHOLD ||
    (userAdvantageAfterCp >= 160 && opponentCpLoss >= 100);

  const lineKind: OpeningLineKind = isTrapOrMistake
    ? 'trap_punishment'
    : personalFacedCount > 0
    ? 'personal'
    : 'main';

  return {
    isTrapOrMistake,
    lineKind,
    opponentCpLoss,
    userAdvantageAfterCp,
  };
}

/**
 * Evaluates a user's personal opening-tree reply at a given position against Stockfish's best move:
 * - Gap <= 0.4 pawns (40cp) -> `'sound'` (keep as valid option alongside engine recommendations!)
 * - Gap >= 0.8 pawns (80cp) -> `'mistake'` (warn user with MoveCoach explanation & train correct move!)
 * - Between 0.4 and 0.8 pawns -> `'playable'`
 */
export function evaluatePersonalReplyInsight(params: {
  fenBeforeUser: string;
  userColor: PlayerColor;
  positionReachedCount: number;
  opponentMoveFacedCount: number;
  opponentMoveSan?: string;
  userMostPlayedUci: string;
  userMostPlayedSan: string;
  userMostPlayedCount: number;
  userWinRatePct?: number;
  bestEngineUci: string;
  bestEngineSan: string;
  bestEvalWhite: Pick<StockfishMultiPvResult, 'cp' | 'mate' | 'pvLineUci'>;
  userMoveEvalWhite: Pick<StockfishMultiPvResult, 'cp' | 'mate' | 'pvLineUci'>;
  ply: number;
}): PersonalOpeningPositionInsight {
  const {
    fenBeforeUser,
    userColor,
    positionReachedCount,
    opponentMoveFacedCount,
    opponentMoveSan,
    userMostPlayedUci,
    userMostPlayedSan,
    userMostPlayedCount,
    userWinRatePct,
    bestEngineUci,
    bestEngineSan,
    bestEvalWhite,
    userMoveEvalWhite,
    ply,
  } = params;

  const normUserUci = userMostPlayedUci.trim().toLowerCase();
  const normBestUci = bestEngineUci.trim().toLowerCase();
  const userSign = userColor === 'white' ? 1 : -1;

  const bestUserCp = toWhiteCp(bestEvalWhite) * userSign;
  const playedUserCp = toWhiteCp(userMoveEvalWhite) * userSign;
  const cpDiff =
    normUserUci === normBestUci ? 0 : Math.max(0, bestUserCp - playedUserCp);

  const allowsOpponentMate =
    userMoveEvalWhite.mate !== undefined &&
    userMoveEvalWhite.mate !== null &&
    userMoveEvalWhite.mate * userSign < 0 &&
    !(
      bestEvalWhite.mate !== undefined &&
      bestEvalWhite.mate !== null &&
      bestEvalWhite.mate * userSign < 0
    );

  const soundness: 'sound' | 'playable' | 'mistake' =
    allowsOpponentMate || cpDiff >= PERSONAL_REPLY_MISTAKE_MIN_CP
      ? 'mistake'
      : cpDiff <= PERSONAL_REPLY_SOUND_MAX_CP
      ? 'sound'
      : 'playable';

  let mistakeExplanation: BilingualText | undefined;
  if (soundness === 'mistake') {
    mistakeExplanation = buildMoveCoachExplanationForGeneratedNode({
      fenBefore: fenBeforeUser,
      uci: normUserUci,
      san: userMostPlayedSan,
      ply,
      moverColor: userColor,
      userColor,
      cpBeforeWhite: toWhiteCp(bestEvalWhite),
      cpAfterWhite: toWhiteCp(userMoveEvalWhite),
      mateBeforeWhite: bestEvalWhite.mate ?? null,
      mateAfterWhite: userMoveEvalWhite.mate ?? null,
      bestMoveUci: normBestUci,
      bestMoveSan: bestEngineSan,
      replyPvUci: userMoveEvalWhite.pvLineUci,
      bestPvUci: bestEvalWhite.pvLineUci,
      forceClassification: cpDiff >= 180 || allowsOpponentMate ? 'Blunder' : 'Mistake',
    });
  }

  return {
    positionReachedCount,
    opponentMoveFacedCount,
    opponentMoveSan,
    userMostPlayedSan,
    userMostPlayedUci: normUserUci,
    userMostPlayedCount,
    soundness,
    cpDiffFromBest: Math.round(cpDiff),
    bestEngineReplySan: bestEngineSan,
    bestEngineReplyUci: normBestUci,
    mistakeExplanation,
    hasAlternativeStrongOption:
      soundness === 'sound' && Boolean(normBestUci) && normUserUci !== normBestUci,
    winRatePct: userWinRatePct,
  };
}

function formatArCount(n: number, singular: string, dual: string, plural3to10: string, plural11Plus: string): string {
  if (n <= 1) return singular;
  if (n === 2) return dual;
  const mod100 = n % 100;
  return mod100 >= 3 && mod100 <= 10 ? `${n} ${plural3to10}` : `${n} ${plural11Plus}`;
}

/**
 * Formats an honest, strictly count-accurate bilingual personal coaching banner during learning.
 * - NEVER says "ردك المعتاد" / "your usual reply" when count === 1!
 *   Instead says "لعبت هنا مرة واحدة سابقاً" / "You played ... here once before".
 */
export function formatPersonalInsightMessage(
  insight: PersonalOpeningPositionInsight,
  language: AppLanguage
): { title: string; body: string } {
  const isAr = language === 'ar';
  const faced = Math.max(1, insight.opponentMoveFacedCount || insight.positionReachedCount);
  const total = Math.max(faced, insight.positionReachedCount);
  const played = Math.max(1, insight.userMostPlayedCount);
  const san = insight.userMostPlayedSan;
  const bestSan = insight.bestEngineReplySan;

  if (insight.soundness === 'sound') {
    if (played === 1 && total === 1) {
      return isAr
        ? {
            title: 'من أرشيف مبارياتك — رد سليم ✓',
            body: insight.hasAlternativeStrongOption
              ? `وصلت لهذا الموقف مرة واحدة سابقاً ولعبت فيه ${san}، وهو اختيار سليم ومتماسك. هل تفضل الاستمرار على نفس الخط أم استكشاف البدائل القوية الأخرى؟`
              : `وصلت لهذا الموقف مرة واحدة سابقاً ولعبت فيه ${san}، وهو رد سليم ينسجم تماماً مع فكرة التفريع.`,
          }
        : {
            title: 'From Your Games — Sound Choice ✓',
            body: insight.hasAlternativeStrongOption
              ? `You reached this position once before and played ${san}, which is a sound choice. Would you like to continue on your line or explore other strong options?`
              : `You reached this position once before and played ${san} — a clean, sound choice for this structure.`,
          };
    }

    const facedAr = formatArCount(faced, 'مرة واحدة', 'مرتين', 'مرات', 'مرة');
    const gamesAr = formatArCount(total, 'دور واحد', 'دورين', 'أدوار', 'دوراً');
    const replyLabelAr =
      played === 1
        ? `ولعبت هنا مرة واحدة ${san}`
        : `وردّك المعتاد هو ${san} (في ${played} من ${total} ${total >= 3 && total <= 10 ? 'أدوار' : 'دور'})`;
    const replyLabelEn =
      played === 1
        ? `and you played ${san} once before`
        : `and your usual reply is ${san} (in ${played} of ${total} games)`;

    return isAr
      ? {
          title: 'من أرشيف مبارياتك — رد سليم ✓',
          body: insight.hasAlternativeStrongOption
            ? `واجهت هذه النقلة في أدوارك (${facedAr} من ${gamesAr})، ${replyLabelAr} وهو خيار سليم ومستقر. تحب تكمل عليه أم تجرب الردود القوية الأخرى؟`
            : `واجهت هذه النقلة في أدوارك (${facedAr})، ${replyLabelAr} وهو رد سليم ينسجم مع توصية المحرك.`,
        }
      : {
          title: 'From Your Games — Sound Choice ✓',
          body: insight.hasAlternativeStrongOption
            ? `You have met this move ${faced} ${faced === 1 ? 'time' : 'times'} in your games, ${replyLabelEn} — a solid, reliable choice. Stay on your line or check out the alternative?`
            : `You have met this move ${faced} ${faced === 1 ? 'time' : 'times'} in your games, ${replyLabelEn} — a sound choice aligned with the engine.`,
        };
  }

  if (insight.soundness === 'mistake') {
    const gapPawns = (insight.cpDiffFromBest / 100).toFixed(1);
    const reasonText = insight.mistakeExplanation?.[language] || '';
    if (played === 1) {
      return isAr
        ? {
            title: 'مراجعة من أدوارك — وقفة مهمة هنا',
            body: `لعبت هنا مرة واحدة سابقاً النقلة ${san}، لكنها تترك فجوة بنحو ${gapPawns} بيدق. ${reasonText}${
              bestSan ? ` لنجرّب الآن الرد الأدق ${bestSan} ونثبّته في الاختبار.` : ''
            }`.trim(),
          }
        : {
            title: 'Reviewing Your Games — Key Adjustment',
            body: `You played ${san} here once before, giving away roughly ${gapPawns} pawns. ${reasonText}${
              bestSan ? ` Let’s walk through the cleaner reply ${bestSan} and lock it in during the quiz.` : ''
            }`.trim(),
          };
    }

    const playedAr = formatArCount(played, 'مرة واحدة', 'مرتين', 'مرات', 'مرة');
    return isAr
      ? {
          title: 'مراجعة من أدوارك — خطأ متكرر يستحق التصحيح',
          body: `تكرر في أدوارك لعب ${san} هنا (${playedAr} من أصل ${total})، لكنها تمنح الخصم أريحية بنحو ${gapPawns} بيدق. ${reasonText}${
            bestSan ? ` تدرّب الآن على الرد الأدق ${bestSan} لتثبيته في الاختبار.` : ''
          }`.trim(),
        }
      : {
          title: 'Reviewing Your Games — Recurring Slip to Fix',
          body: `You have played ${san} here repeatedly (${played} of ${total} games), ceding roughly ${gapPawns} pawns. ${reasonText}${
            bestSan ? ` Practice the accurate reply ${bestSan} now and lock it in during the quiz.` : ''
          }`.trim(),
        };
  }

  // Borderline playable (0.4 - 0.8 pawns)
  return isAr
    ? {
        title: 'ملاحظة من أدوارك',
        body:
          played === 1
            ? `لعبت هنا مرة واحدة سابقاً النقلة ${san}، وهي مقبولة عملياً لكن ${bestSan || 'الرد المقترح'} يمنحك انسجاماً أدق.`
            : `لعبت هنا ${san} (${played} من ${total})، وهي مقبولة عملياً لكن ${bestSan || 'الرد المقترح'} يمنحك موقفاً أريح.`,
      }
    : {
        title: 'Note from Your Games',
        body:
          played === 1
            ? `You played ${san} here once before — playable in practice, though ${bestSan || 'the recommended reply'} keeps a cleaner position.`
            : `You played ${san} here (${played} of ${total} games) — playable, though ${bestSan || 'the recommended reply'} is more accurate.`,
      };
}

// ============================================================================
// 4. MoveCoach & Shape-Analyzer Bilingual Node Copy Generator
// ============================================================================

function uciToSanOnFen(fen: string, uci: string): { san: string; fenAfter: string; piece: string; moveKind: MoveKind } | null {
  if (!fen || !uci || uci.length < 4) return null;
  try {
    const chess = new Chess(fen);
    const m = chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
    if (!m) return null;
    const moveKind: MoveKind = m.promotion
      ? 'promotion'
      : m.flags.includes('k') || m.flags.includes('q')
      ? 'castling'
      : chess.inCheck()
      ? 'check'
      : m.captured
      ? 'capture'
      : 'quiet';
    return { san: m.san, fenAfter: chess.fen(), piece: m.piece, moveKind };
  } catch {
    return null;
  }
}

function sanToUciOnFen(fen: string, san: string): { uci: string; san: string; fenAfter: string } | null {
  if (!fen || !san) return null;
  try {
    const chess = new Chess(fen);
    const m = chess.move(san);
    if (!m) return null;
    return {
      uci: `${m.from}${m.to}${m.promotion || ''}`,
      san: m.san,
      fenAfter: chess.fen(),
    };
  } catch {
    return null;
  }
}

function inferStyleFromMove(fenBefore: string, uci: string, san: string): OpeningMoveStyle {
  if (san.startsWith('O-O')) return 'solid';
  if (san.includes('+') || san.includes('x')) return 'tactical';
  const traits = inspectOpeningMoveBoardTraits({
    fenBefore,
    fenAfter: uciToSanOnFen(fenBefore, uci)?.fenAfter,
    san,
    uci,
  });
  if (traits.offersUndefendedPieceOrPawn || traits.isFlankPush) return 'aggressive';
  if (traits.isCentralChallenge) return 'balanced';
  if (traits.isPieceDevelopment) return 'positional';
  return 'flexible';
}

function buildMoveCoachExplanationForGeneratedNode(params: {
  fenBefore: string;
  uci: string;
  san: string;
  ply: number;
  moverColor: PlayerColor;
  userColor: PlayerColor;
  cpBeforeWhite: number;
  cpAfterWhite: number;
  mateBeforeWhite: number | null;
  mateAfterWhite: number | null;
  bestMoveUci?: string;
  bestMoveSan?: string;
  replyPvUci?: string[];
  bestPvUci?: string[];
  sanHistoryUpToHere?: readonly string[];
  prevMoveSan?: string;
  prevMoveUci?: string;
  openingEco?: string;
  openingNameAr?: string;
  openingNameEn?: string;
  canonicalOpeningId?: string;
  narrativeState?: OpeningLineNarrativeState;
  isTrapOpponentMove?: boolean;
  trapOpponentCpLoss?: number;
  isTrapPunishmentReply?: boolean;
  punishReplyUci?: string;
  punishReplySan?: string;
  forceClassification?: AnalyzedMove['classification'];
}): BilingualText {
  // For genuine mistake/blunder explanations (e.g. personal reply mistake audit), use MoveCoach's tactical diagnostic engine first
  if (
    params.forceClassification === 'Mistake' ||
    params.forceClassification === 'Blunder'
  ) {
    const parsed = uciToSanOnFen(params.fenBefore, params.uci);
    if (parsed) {
      const moverSign = params.moverColor === 'white' ? 1 : -1;
      const winBefore = cpToWinPercentage(
        params.cpBeforeWhite * moverSign,
        params.mateBeforeWhite ? params.mateBeforeWhite * moverSign : null
      );
      const winAfter = cpToWinPercentage(
        params.cpAfterWhite * moverSign,
        params.mateAfterWhite ? params.mateAfterWhite * moverSign : null
      );
      const winLoss = Math.max(0, Number((winBefore - winAfter).toFixed(1)));
      const syntheticMove: AnalyzedMove = {
        ply: params.ply,
        moveNumber: Math.ceil(params.ply / 2),
        color: params.moverColor,
        isUserMove: params.moverColor === params.userColor,
        san: parsed.san,
        uci: params.uci,
        fenBefore: params.fenBefore,
        fenAfter: parsed.fenAfter,
        cpBefore: params.cpBeforeWhite,
        cpAfter: params.cpAfterWhite,
        mateBefore: params.mateBeforeWhite,
        mateAfter: params.mateAfterWhite,
        cpLoss: Math.max(
          0,
          Math.round(params.cpBeforeWhite * moverSign - params.cpAfterWhite * moverSign)
        ),
        winBefore,
        winAfter,
        winLoss,
        accuracy: 45,
        classification: params.forceClassification,
        evalSource: 'Stockfish WASM',
        bestMoveUci: params.bestMoveUci,
        bestMoveSan: params.bestMoveSan,
        pvLineUci: params.bestPvUci,
        replyPvLineUci: params.replyPvUci,
        clockSeconds: null,
        timeSpentSeconds: null,
        phase: 'opening',
        pieceInvolved: parsed.piece,
        moveKind: parsed.moveKind,
        isForced: false,
        isTheory: false,
      };
      const coachUserColor = params.userColor === 'white' ? 'w' : 'b';
      const coachAr = evaluateMoveCoach({
        move: syntheticMove,
        userColor: coachUserColor,
        language: 'ar',
        evalPerspectiveColor: 'white',
        moveHistorySan: params.sanHistoryUpToHere
          ? [...params.sanHistoryUpToHere]
          : undefined,
        replyPvUci: params.replyPvUci,
        bestPvUci: params.bestPvUci,
        gameId: `adopted_${params.ply}_${params.uci}`,
      });
      const coachEn = evaluateMoveCoach({
        move: syntheticMove,
        userColor: coachUserColor,
        language: 'en',
        evalPerspectiveColor: 'white',
        moveHistorySan: params.sanHistoryUpToHere
          ? [...params.sanHistoryUpToHere]
          : undefined,
        replyPvUci: params.replyPvUci,
        bestPvUci: params.bestPvUci,
        gameId: `adopted_${params.ply}_${params.uci}`,
      });
      if (coachAr.reasonCategory !== 'fallback' && coachEn.reasonCategory !== 'fallback') {
        return {
          ar: coachAr.explanation.trim(),
          en: coachEn.explanation.trim(),
        };
      }
    }
  }

  // Primary Opening Coach Narrative Engine: causal, opening-aware, line-continuous, zero robotic clichés!
  const narrated = narrateOpeningMove({
    fenBefore: params.fenBefore,
    uci: params.uci,
    san: params.san,
    ply: params.ply,
    moverColor: params.moverColor,
    userColor: params.userColor,
    openingEco: params.openingEco,
    openingNameAr: params.openingNameAr,
    openingNameEn: params.openingNameEn,
    canonicalOpeningId: params.canonicalOpeningId,
    sanHistoryUpToHere: params.sanHistoryUpToHere,
    prevMoveSan: params.prevMoveSan,
    prevMoveUci: params.prevMoveUci,
    pvUci: params.bestPvUci || params.replyPvUci,
    isTrapOpponentMove: params.isTrapOpponentMove,
    trapOpponentCpLoss: params.trapOpponentCpLoss,
    isTrapPunishmentReply: params.isTrapPunishmentReply,
    punishReplyUci: params.punishReplyUci,
    punishReplySan: params.punishReplySan,
    state: params.narrativeState,
  });

  return narrated.explanation;
}

/**
 * Generates a strictly spoiler-free conceptual hint (NEVER contains target square `to` or `san`).
 */
function buildSpoilerFreeQuizHint(
  fenBefore: string,
  uci: string,
  san: string,
  isTrapPunishment: boolean,
  openingMeta?: {
    eco?: string;
    openingNameAr?: string;
    openingNameEn?: string;
    canonicalOpeningId?: string;
  }
): BilingualText {
  const theme = openingMeta
    ? resolveOpeningThemeProfile({
        eco: openingMeta.eco,
        openingNameAr: openingMeta.openingNameAr,
        openingNameEn: openingMeta.openingNameEn,
        canonicalOpeningId: openingMeta.canonicalOpeningId,
      })
    : undefined;
  return buildMatureSpoilerFreeQuizHint({
    fenBefore,
    uci,
    san,
    isTrapPunishment,
    theme,
  });
}

// ============================================================================
// 5. Hybrid Smart Course Generator Pipeline
// ============================================================================

export interface CourseGenerationProgress {
  phase: 'initializing' | 'analyzing_candidates' | 'building_line' | 'finalizing';
  currentLineIndex: number;
  totalLines: number;
  percent: number;
  stageLabelAr: string;
  stageLabelEn: string;
  usedOfflineFallback: boolean;
}

export interface GenerateAdoptedCourseParams {
  trunkMovesSan: readonly string[];
  userColor: PlayerColor;
  engineMode: CourseEngineMode;
  explorerBracket: LichessExplorerBracketId;
  openingEco: string;
  openingNameAr: string;
  openingNameEn: string;
  openingIdeaAr?: string;
  openingIdeaEn?: string;
  canonicalOpeningId?: string;
  personalGames: readonly AnalyzedGame[];
  signal?: AbortSignal;
  onProgress?: (progress: CourseGenerationProgress) => void;
  /** Optional dependency injection for fast deterministic unit testing */
  fetchFn?: typeof fetch;
  evaluateFenFn?: (
    fen: string,
    depth: number,
    multiPv: number,
    timeoutMs?: number
  ) => Promise<StockfishMultiPvResult>;
  rateLimitMs?: number;
  perLineTimeoutMs?: number;
  skipPersistentExplorerCache?: boolean;
}

export interface GenerateAdoptedCourseResult {
  course: OpeningCourse;
  usedOfflineFallback: boolean;
  trapLinesCount: number;
  personalGamesMatchedCount: number;
  linesCount: number;
}

interface CandidateOppBranch {
  uci: string;
  san: string;
  fenAfter: string;
  personalFacedCount: number;
  explorerTotal: number;
  explorerSharePct: number;
  evalAfterWhite: StockfishMultiPvResult;
  classification: OpponentCandidateClassification;
}

interface BuiltStep {
  uci: string;
  san: string;
  fenBefore: string;
  fenAfter: string;
  color: PlayerColor;
  ply: number;
  style: OpeningMoveStyle;
  explanation: BilingualText;
  branchChoiceSummary?: BilingualText;
  quizHint?: BilingualText;
  personalInsight?: PersonalOpeningPositionInsight;
  isPersonalChoiceOption?: boolean;
  isTrapPunishment?: boolean;
  /** Optional parallel branch (e.g., user's own sound personal reply alongside Stockfish's top reply) */
  extraUserBranch?: BuiltLineSpec;
}

interface BuiltLineSpec {
  lineId: string;
  title: BilingualText;
  whiteSystemLabel: BilingualText;
  blackStyle: OpeningMoveStyle;
  summary: BilingualText;
  lineKind: OpeningLineKind;
  trapWarning?: BilingualText;
  opponentMoveFrequencyPct?: number;
  personalFacedCount?: number;
  steps: BuiltStep[];
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
}

/**
 * Merges multiple linear move-step lines (sharing a common prefix) into a clean
 * `OpeningMoveNode[]` tree validated by `compileOpeningCourse`.
 */
function mergeBuiltLinesIntoTree(lines: readonly BuiltLineSpec[]): OpeningMoveNode[] {
  const roots: OpeningMoveNode[] = [];
  let nodeCounter = 0;

  function insertSteps(
    targetList: OpeningMoveNode[],
    steps: readonly BuiltStep[],
    lineMeta: Omit<BuiltLineSpec, 'steps'>
  ): void {
    let currentList = targetList;
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      const isLast = i === steps.length - 1;
      let existing = currentList.find((n) => n.uci === st.uci);

      if (!existing) {
        nodeCounter++;
        existing = {
          id: `adp_${st.ply}_${st.uci}_${nodeCounter}`,
          uci: st.uci,
          san: st.san,
          style: st.style,
          explanation: st.explanation,
          ...(st.branchChoiceSummary ? { branchChoiceSummary: st.branchChoiceSummary } : {}),
          ...(st.quizHint ? { quizHint: st.quizHint } : {}),
          ...(st.personalInsight ? { personalInsight: st.personalInsight } : {}),
          ...(st.isPersonalChoiceOption ? { isPersonalChoiceOption: true } : {}),
          ...(st.isTrapPunishment ? { isTrapPunishment: true } : {}),
          children: [],
        };
        currentList.push(existing);
      } else {
        // Merge rich annotations if missing on existing shared node
        if (!existing.personalInsight && st.personalInsight) {
          existing.personalInsight = st.personalInsight;
        }
        if (!existing.branchChoiceSummary && st.branchChoiceSummary) {
          existing.branchChoiceSummary = st.branchChoiceSummary;
        }
      }

      if (isLast) {
        if (!existing.lineMeta) {
          existing.lineMeta = {
            lineId: lineMeta.lineId,
            title: lineMeta.title,
            whiteSystemLabel: lineMeta.whiteSystemLabel,
            blackStyle: lineMeta.blackStyle,
            summary: lineMeta.summary,
            lineKind: lineMeta.lineKind,
            ...(lineMeta.trapWarning ? { trapWarning: lineMeta.trapWarning } : {}),
            ...(lineMeta.opponentMoveFrequencyPct !== undefined
              ? { opponentMoveFrequencyPct: lineMeta.opponentMoveFrequencyPct }
              : {}),
            ...(lineMeta.personalFacedCount !== undefined
              ? { personalFacedCount: lineMeta.personalFacedCount }
              : {}),
          };
        }
      }

      if (!existing.children) {
        existing.children = [];
      }

      // If this step has a sibling personal sound branch at the NEXT ply (after this opponent move), attach it
      if (st.extraUserBranch) {
        insertSteps(existing.children, st.extraUserBranch.steps, {
          lineId: st.extraUserBranch.lineId,
          title: st.extraUserBranch.title,
          whiteSystemLabel: st.extraUserBranch.whiteSystemLabel,
          blackStyle: st.extraUserBranch.blackStyle,
          summary: st.extraUserBranch.summary,
          lineKind: st.extraUserBranch.lineKind,
          personalFacedCount: st.extraUserBranch.personalFacedCount,
        });
      }

      currentList = existing.children;
    }
  }

  for (const line of lines) {
    insertSteps(roots, line.steps, {
      lineId: line.lineId,
      title: line.title,
      whiteSystemLabel: line.whiteSystemLabel,
      blackStyle: line.blackStyle,
      summary: line.summary,
      lineKind: line.lineKind,
      trapWarning: line.trapWarning,
      opponentMoveFrequencyPct: line.opponentMoveFrequencyPct,
      personalFacedCount: line.personalFacedCount,
    });
  }

  // Ensure every multi-child branching point has clean concise `branchChoiceSummary` on all siblings
  function polishBranchSummaries(nodes: OpeningMoveNode[]): void {
    if (nodes.length > 1) {
      for (const n of nodes) {
        if (!n.branchChoiceSummary) {
          n.branchChoiceSummary = n.isPersonalChoiceOption
            ? {
                ar: `ردك السليم من مبارياتك (${n.san}) — ${n.explanation.ar}`,
                en: `Your sound repertoire move (${n.san}) — ${n.explanation.en}`,
              }
            : n.explanation;
        }
      }
    }
    for (const n of nodes) {
      if (n.children && n.children.length > 0) {
        polishBranchSummaries(n.children);
      } else {
        delete n.children;
      }
    }
  }

  polishBranchSummaries(roots);
  return roots;
}

/**
 * Full Hybrid Course Generation Pipeline:
 * 1. Personal Games Integration (priority for positions & replies user actually faces)
 * 2. Lichess Explorer Human Moves (bracket-aware, rate-limited, cached, 429 backoff, silent offline fallback)
 * 3. Trap / Common Opponent Mistake Detection (>= 1.3 pawns loss -> Punishment line)
 * 4. Offline Stockfish Verification (Fast ~14 vs Precise 17–18 with PV reuse & endpoint confirmation 15–16)
 * 5. MoveCoach + Shape Analyzer bilingual explanations + true AbortController cancellation & per-line timeouts
 */
export async function generateAdoptedOpeningCourse(
  params: GenerateAdoptedCourseParams
): Promise<GenerateAdoptedCourseResult> {
  const {
    trunkMovesSan,
    userColor,
    engineMode,
    explorerBracket,
    openingEco,
    openingNameAr,
    openingNameEn,
    openingIdeaAr,
    openingIdeaEn,
    canonicalOpeningId,
    personalGames,
    signal,
    onProgress,
    fetchFn,
    evaluateFenFn,
    rateLimitMs = 400,
    perLineTimeoutMs,
    skipPersistentExplorerCache = false,
  } = params;

  throwIfAborted(signal);

  const oppColor: PlayerColor = userColor === 'white' ? 'black' : 'white';
  const mainDepth = engineMode === 'precise' ? 17 : 14;
  const rootDepth = engineMode === 'precise' ? 18 : 14;
  const probeDepth = engineMode === 'precise' ? 14 : 12;
  const endpointConfirmDepth = engineMode === 'precise' ? 16 : 14;
  const evalTimeoutMs = engineMode === 'precise' ? 7500 : 5000;
  const lineBudgetMs =
    perLineTimeoutMs ?? (engineMode === 'precise' ? 38000 : 22000);
  const targetExtensionFullMoves = 5; // 5 to 6 full moves (10–12 plies) after trunk

  let usedOfflineFallback = false;
  let personalGamesMatchedCount = 0;

  const emitProgress = (
    phase: CourseGenerationProgress['phase'],
    currentLineIndex: number,
    totalLines: number,
    percent: number,
    stageLabelAr: string,
    stageLabelEn: string
  ) => {
    onProgress?.({
      phase,
      currentLineIndex,
      totalLines,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      stageLabelAr,
      stageLabelEn,
      usedOfflineFallback,
    });
  };

  emitProgress(
    'initializing',
    0,
    3,
    5,
    'جارٍ تهيئة المحرك وفحص مبارياتك الشخصية...',
    'Initializing engine and scanning your personal games...'
  );

  // Build dedicated local Stockfish worker when no mock evaluator was injected
  let ownedWorker: StockfishWasmService | null = null;
  const onAbortKillWorker = () => {
    if (ownedWorker) {
      ownedWorker.terminate();
      ownedWorker = null;
    }
  };
  signal?.addEventListener('abort', onAbortKillWorker, { once: true });

  const evalCache = new Map<string, StockfishMultiPvResult>();

  const evalPosition = async (
    fen: string,
    depth: number,
    multiPv: number
  ): Promise<StockfishMultiPvResult> => {
    throwIfAborted(signal);
    const cacheKey = `${normalizeEcoFenKey(fen)}|d${depth}|mpv${multiPv}`;
    const hit = evalCache.get(cacheKey);
    if (hit) return hit;

    let res: StockfishMultiPvResult;
    if (evaluateFenFn) {
      res = await evaluateFenFn(fen, depth, multiPv, evalTimeoutMs);
    } else {
      if (!ownedWorker) {
        ownedWorker = new StockfishWasmService();
        await ownedWorker.init();
        await ownedWorker.newGame();
      }
      throwIfAborted(signal);
      res = await ownedWorker.evaluateFen(fen, depth, multiPv, undefined, evalTimeoutMs);
    }

    throwIfAborted(signal);
    evalCache.set(cacheKey, res);
    return res;
  };

  try {
    // 1. Replay & validate trunk moves via chess.js with line-level narrative continuity
    const trunkChess = new Chess();
    const trunkSteps: BuiltStep[] = [];
    const trunkSansVerified: string[] = [];
    const trunkFensAfter: string[] = [];
    const trunkNarrativeState = createOpeningLineNarrativeState();
    const openingNarrativeMeta = {
      eco: openingEco,
      openingNameAr,
      openingNameEn,
      canonicalOpeningId,
    };
    const resolvedTheme = resolveOpeningThemeProfile({
      eco: openingEco,
      openingNameAr,
      openingNameEn,
      canonicalOpeningId,
      sanHistory: trunkMovesSan,
    });

    for (let i = 0; i < trunkMovesSan.length; i++) {
      const fenBefore = trunkChess.fen();
      const moved = trunkChess.move(trunkMovesSan[i]);
      if (!moved) break;
      const uci = `${moved.from}${moved.to}${moved.promotion || ''}`;
      const fenAfter = trunkChess.fen();
      const ply = i + 1;
      const moverColor: PlayerColor = moved.color === 'w' ? 'white' : 'black';
      const prevStep = trunkSteps[trunkSteps.length - 1];
      trunkSansVerified.push(moved.san);
      trunkFensAfter.push(fenAfter);

      const explanation: BilingualText = buildMoveCoachExplanationForGeneratedNode({
        fenBefore,
        uci,
        san: moved.san,
        ply,
        moverColor,
        userColor,
        cpBeforeWhite: 20,
        cpAfterWhite: 20,
        mateBeforeWhite: null,
        mateAfterWhite: null,
        sanHistoryUpToHere: trunkSansVerified,
        prevMoveSan: prevStep?.san,
        prevMoveUci: prevStep?.uci,
        openingEco,
        openingNameAr,
        openingNameEn,
        canonicalOpeningId,
        narrativeState: trunkNarrativeState,
      });

      trunkSteps.push({
        uci,
        san: moved.san,
        fenBefore,
        fenAfter,
        color: moverColor,
        ply,
        style: inferStyleFromMove(fenBefore, uci, moved.san),
        explanation,
        quizHint:
          moverColor === userColor
            ? buildSpoilerFreeQuizHint(
                fenBefore,
                uci,
                moved.san,
                false,
                openingNarrativeMeta
              )
            : undefined,
      });
    }

    if (trunkSteps.length < 2) {
      throw new Error('Insufficient valid opening moves to build course.');
    }

    // 2. Build Personal Opening Tree index for user's games in the selected color
    const personalTree: PersonalOpeningTreeIndex = buildPersonalOpeningTreeIndex(
      personalGames,
      userColor,
      36
    );
    const ecoDb = getOfflineEcoDatabase();

    // Helper: inspect personal history at a user-turn FEN
    const checkPersonalHistoryAtUserTurn = async (params: {
      fenBeforeUser: string;
      ply: number;
      incomingOppSan?: string;
      incomingOppFacedCount?: number;
      bestEvalWhite: StockfishMultiPvResult;
      bestUci: string;
      bestSan: string;
    }): Promise<PersonalOpeningPositionInsight | undefined> => {
      const view = getOpeningTreePositionView(personalTree, params.fenBeforeUser, 1);
      if (!view.node || view.totalGamesAtPosition === 0 || view.allMoves.length === 0) {
        return undefined;
      }
      personalGamesMatchedCount = Math.max(
        personalGamesMatchedCount,
        view.totalGamesAtPosition
      );
      const topUserMove = view.allMoves[0];
      const applied = uciToSanOnFen(params.fenBeforeUser, topUserMove.uci);
      if (!applied) return undefined;

      const userMoveEval =
        topUserMove.uci.toLowerCase() === params.bestUci.toLowerCase()
          ? params.bestEvalWhite
          : await evalPosition(applied.fenAfter, probeDepth, 1);

      return evaluatePersonalReplyInsight({
        fenBeforeUser: params.fenBeforeUser,
        userColor,
        positionReachedCount: view.totalGamesAtPosition,
        opponentMoveFacedCount:
          params.incomingOppFacedCount ?? view.totalGamesAtPosition,
        opponentMoveSan: params.incomingOppSan,
        userMostPlayedUci: topUserMove.uci,
        userMostPlayedSan: topUserMove.san,
        userMostPlayedCount: topUserMove.gamesCount,
        userWinRatePct: topUserMove.winRate,
        bestEngineUci: params.bestUci,
        bestEngineSan: params.bestSan,
        bestEvalWhite: params.bestEvalWhite,
        userMoveEvalWhite: userMoveEval,
        ply: params.ply,
      });
    };

    // 3. Ensure we branch on the OPPONENT'S turn right after the trunk
    // If the trunk currently ends on the opponent's move (so it's the USER'S turn now),
    // play 1 verified best user move first so all 3-4 generated lines branch cleanly on opponent replies!
    const preBranchSteps = [...trunkSteps];
    const preBranchSans = [...trunkSansVerified];
    let branchFen = trunkChess.fen();
    const turnAtTrunkEnd: PlayerColor =
      branchFen.split(' ')[1] === 'b' ? 'black' : 'white';

    if (turnAtTrunkEnd === userColor) {
      emitProgress(
        'analyzing_candidates',
        0,
        3,
        12,
        `تحليل الموقف الأساسي بـ Stockfish (عمق ${rootDepth})...`,
        `Analyzing starting position with Stockfish (depth ${rootDepth})...`
      );
      const userRootEval = await evalPosition(branchFen, rootDepth, 2);
      const bestUserUci = (
        userRootEval.bestMoveUci ||
        userRootEval.pvLineUci[0] ||
        ''
      ).toLowerCase();
      const appliedUser = uciToSanOnFen(branchFen, bestUserUci);
      if (appliedUser) {
        const nextPly = preBranchSteps.length + 1;
        const lastTrunkStep = preBranchSteps[preBranchSteps.length - 1];
        const personalInsight = await checkPersonalHistoryAtUserTurn({
          fenBeforeUser: branchFen,
          ply: nextPly,
          incomingOppSan: lastTrunkStep?.san,
          bestEvalWhite: userRootEval,
          bestUci: bestUserUci,
          bestSan: appliedUser.san,
        });
        if (personalInsight && lastTrunkStep) {
          lastTrunkStep.personalInsight = personalInsight;
        }
        preBranchSans.push(appliedUser.san);
        preBranchSteps.push({
          uci: bestUserUci,
          san: appliedUser.san,
          fenBefore: branchFen,
          fenAfter: appliedUser.fenAfter,
          color: userColor,
          ply: nextPly,
          style: inferStyleFromMove(branchFen, bestUserUci, appliedUser.san),
          explanation: buildMoveCoachExplanationForGeneratedNode({
            fenBefore: branchFen,
            uci: bestUserUci,
            san: appliedUser.san,
            ply: nextPly,
            moverColor: userColor,
            userColor,
            cpBeforeWhite: toWhiteCp(userRootEval),
            cpAfterWhite: toWhiteCp(userRootEval),
            mateBeforeWhite: userRootEval.mate ?? null,
            mateAfterWhite: userRootEval.mate ?? null,
            bestMoveUci: bestUserUci,
            bestMoveSan: appliedUser.san,
            bestPvUci: userRootEval.pvLineUci,
            sanHistoryUpToHere: preBranchSans,
            prevMoveSan: lastTrunkStep?.san,
            prevMoveUci: lastTrunkStep?.uci,
            openingEco,
            openingNameAr,
            openingNameEn,
            canonicalOpeningId,
            narrativeState: trunkNarrativeState,
          }),
          quizHint: buildSpoilerFreeQuizHint(
            branchFen,
            bestUserUci,
            appliedUser.san,
            false,
            openingNarrativeMeta
          ),
        });
        branchFen = appliedUser.fenAfter;
      }
    }

    // 4. Gather Opponent Branch Candidates at `branchFen`:
    //    Priority: (1) Personal Games -> (2) Lichess Explorer -> (3) Offline ECO + Stockfish MultiPV=3
    emitProgress(
      'analyzing_candidates',
      0,
      3,
      20,
      'فحص مبارياتك ونقلات البشر الشائعة (Lichess Explorer)...',
      'Scanning your games & popular human moves (Lichess Explorer)...'
    );

    const personalOppView = getOpeningTreePositionView(personalTree, branchFen, 1);
    if (personalOppView.totalGamesAtPosition > 0) {
      personalGamesMatchedCount = Math.max(
        personalGamesMatchedCount,
        personalOppView.totalGamesAtPosition
      );
    }

    const explorerRoot = await fetchLichessExplorerMoves({
      fen: branchFen,
      bracket: explorerBracket,
      signal,
      fetchFn,
      rateLimitMs,
      skipPersistentCache: skipPersistentExplorerCache,
    });
    if (explorerRoot.offlineFallback) {
      usedOfflineFallback = true;
    }

    const baselineBranchEval = await evalPosition(branchFen, rootDepth, 3);

    // Collect unique legal opponent candidate moves in priority order
    interface RawOppCand {
      uci: string;
      san: string;
      fenAfter: string;
      personalFacedCount: number;
      explorerTotal: number;
      explorerSharePct: number;
      priorityScore: number;
    }
    const candMap = new Map<string, RawOppCand>();

    const registerCandidate = (
      uci: string,
      personalFacedCount: number,
      explorerTotal: number,
      explorerSharePct: number,
      bonus: number
    ) => {
      const norm = uci.trim().toLowerCase();
      const parsed = uciToSanOnFen(branchFen, norm);
      if (!parsed) return;
      const existing = candMap.get(norm);
      if (existing) {
        existing.personalFacedCount = Math.max(
          existing.personalFacedCount,
          personalFacedCount
        );
        existing.explorerTotal = Math.max(existing.explorerTotal, explorerTotal);
        existing.explorerSharePct = Math.max(
          existing.explorerSharePct,
          explorerSharePct
        );
        existing.priorityScore += bonus;
      } else {
        candMap.set(norm, {
          uci: norm,
          san: parsed.san,
          fenAfter: parsed.fenAfter,
          personalFacedCount,
          explorerTotal,
          explorerSharePct,
          priorityScore:
            personalFacedCount * 1000 + explorerSharePct * 10 + bonus,
        });
      }
    };

    // Priority 1: Personal games opponent replies
    for (const pm of personalOppView.allMoves.slice(0, 4)) {
      registerCandidate(pm.uci, pm.gamesCount, 0, 0, 500);
    }

    // Priority 2: Lichess Explorer human moves
    for (const em of explorerRoot.moves.slice(0, 6)) {
      const share =
        explorerRoot.totalGames > 0
          ? Math.round((em.total / explorerRoot.totalGames) * 100)
          : 0;
      registerCandidate(em.uci, 0, em.total, share, 200);
    }

    // Priority 3: Offline ECO continuations + Stockfish MultiPV=3 candidates (Offline Fallback)
    const ecoConts = ecoDb.getEcoContinuations(preBranchSans, 5);
    for (let idx = 0; idx < ecoConts.length; idx++) {
      const converted = sanToUciOnFen(branchFen, ecoConts[idx].san);
      if (converted) {
        registerCandidate(converted.uci, 0, 0, 0, 120 - idx * 15);
      }
    }

    const sfCandidates = [
      baselineBranchEval.bestMoveUci,
      baselineBranchEval.secondBestMoveUci,
      ...(baselineBranchEval.alternativeGoodMovesUci || []),
    ].filter((u): u is string => Boolean(u && u.length >= 4));
    for (let idx = 0; idx < sfCandidates.length; idx++) {
      registerCandidate(sfCandidates[idx], 0, 0, 0, 100 - idx * 20);
    }

    // Last-resort legal moves if position is ultra-rare
    if (candMap.size < 3) {
      try {
        const tmp = new Chess(branchFen);
        for (const lm of tmp.moves({ verbose: true }).slice(0, 4)) {
          registerCandidate(`${lm.from}${lm.to}${lm.promotion || ''}`, 0, 0, 0, 10);
        }
      } catch {
        // ignore
      }
    }

    const rankedRawCandidates = Array.from(candMap.values())
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 6);

    // Evaluate top candidates with Stockfish to detect Common Traps / Mistakes (>= 1.3 pawns)
    const evaluatedCandidates: CandidateOppBranch[] = [];
    for (let ci = 0; ci < rankedRawCandidates.length; ci++) {
      throwIfAborted(signal);
      const rc = rankedRawCandidates[ci];
      emitProgress(
        'analyzing_candidates',
        0,
        Math.min(4, Math.max(3, rankedRawCandidates.length)),
        22 + (ci / Math.max(1, rankedRawCandidates.length)) * 12,
        `فحص رد الخصم ${rc.san} عبر Stockfish (عمق ${probeDepth})...`,
        `Checking opponent reply ${rc.san} with Stockfish (depth ${probeDepth})...`
      );
      const evalAfterWhite = await evalPosition(rc.fenAfter, probeDepth, 1);
      const classification = classifyOpponentCandidateMove({
        evalBeforeWhite: baselineBranchEval,
        evalAfterWhite,
        userColor,
        personalFacedCount: rc.personalFacedCount,
      });
      evaluatedCandidates.push({
        ...rc,
        evalAfterWhite,
        classification,
      });
    }

    // Select 3 to 4 balanced lines:
    // Keep top personal/main lines + include up to 1–2 trap/common-mistake punishment lines!
    const soundCandidates = evaluatedCandidates.filter(
      (c) => !c.classification.isTrapOrMistake
    );
    const trapCandidates = evaluatedCandidates.filter(
      (c) => c.classification.isTrapOrMistake
    );

    const selectedBranches: CandidateOppBranch[] = [];
    // Include up to 2–3 main/personal lines first
    const maxSound = trapCandidates.length > 0 ? 3 : 4;
    for (const sc of soundCandidates.slice(0, maxSound)) {
      selectedBranches.push(sc);
    }
    // Include at least 1 common trap/mistake punishment line if detected (up to 4 total lines)
    for (const tc of trapCandidates) {
      if (selectedBranches.length >= 4) break;
      selectedBranches.push(tc);
    }
    // Backfill to at least 3 lines if available
    for (const c of evaluatedCandidates) {
      if (selectedBranches.length >= 3) break;
      if (!selectedBranches.some((s) => s.uci === c.uci)) {
        selectedBranches.push(c);
      }
    }

    const totalLines = selectedBranches.length;
    const builtLines: BuiltLineSpec[] = [];
    let trapLinesCount = 0;

    // 5. Build each selected line (5 to 7 full moves past the starting trunk)
    for (let li = 0; li < totalLines; li++) {
      throwIfAborted(signal);
      const branch = selectedBranches[li];
      const isTrap = branch.classification.isTrapOrMistake;
      if (isTrap) trapLinesCount++;

      const lineStartMs = Date.now();
      const lineSteps: BuiltStep[] = preBranchSteps.map((s) => ({ ...s }));
      const lineSans: string[] = [...preBranchSans];
      const lineNarrativeState = cloneOpeningLineNarrativeState(trunkNarrativeState);
      const prevBeforeBranchStep = lineSteps[lineSteps.length - 1];

      const oppMovePly = lineSteps.length + 1;
      const oppMoveNumber = Math.ceil(oppMovePly / 2);
      const oppDot = oppColor === 'white' ? '.' : '...';

      emitProgress(
        'building_line',
        li + 1,
        totalLines,
        35 + (li / Math.max(1, totalLines)) * 58,
        `جارٍ تجهيز اللاين ${li + 1} من ${totalLines} (${oppMoveNumber}${oppDot} ${branch.san}) — فحص نقلات البشر — تحليل Stockfish عمق ${mainDepth}/${rootDepth}`,
        `Building line ${li + 1} of ${totalLines} (${oppMoveNumber}${oppDot} ${branch.san}) — human moves & Stockfish depth ${mainDepth}/${rootDepth}`
      );

      // Push the branching opponent move first
      lineSans.push(branch.san);
      const punishPreviewUci = (
        branch.evalAfterWhite.bestMoveUci ||
        branch.evalAfterWhite.pvLineUci?.[0] ||
        ''
      )
        .trim()
        .toLowerCase();
      const punishPreviewSan = punishPreviewUci
        ? uciToSanOnFen(branch.fenAfter, punishPreviewUci)?.san
        : undefined;

      const oppBranchExplanation: BilingualText =
        buildMoveCoachExplanationForGeneratedNode({
          fenBefore: branchFen,
          uci: branch.uci,
          san: branch.san,
          ply: oppMovePly,
          moverColor: oppColor,
          userColor,
          cpBeforeWhite: toWhiteCp(baselineBranchEval),
          cpAfterWhite: toWhiteCp(branch.evalAfterWhite),
          mateBeforeWhite: baselineBranchEval.mate ?? null,
          mateAfterWhite: branch.evalAfterWhite.mate ?? null,
          replyPvUci: branch.evalAfterWhite.pvLineUci,
          sanHistoryUpToHere: lineSans,
          prevMoveSan: prevBeforeBranchStep?.san,
          prevMoveUci: prevBeforeBranchStep?.uci,
          openingEco,
          openingNameAr,
          openingNameEn,
          canonicalOpeningId,
          narrativeState: lineNarrativeState,
          isTrapOpponentMove: isTrap,
          trapOpponentCpLoss: branch.classification.opponentCpLoss,
          punishReplyUci: isTrap ? punishPreviewUci : undefined,
          punishReplySan: isTrap ? punishPreviewSan : undefined,
        });

      const oppStep: BuiltStep = {
        uci: branch.uci,
        san: branch.san,
        fenBefore: branchFen,
        fenAfter: branch.fenAfter,
        color: oppColor,
        ply: oppMovePly,
        style: isTrap ? 'aggressive' : inferStyleFromMove(branchFen, branch.uci, branch.san),
        explanation: oppBranchExplanation,
        isTrapPunishment: isTrap,
      };
      lineSteps.push(oppStep);

      // Extend 5 to 6 full moves (10–12 plies) after `branch.fenAfter`, always ending on user's move
      let curFen = branch.fenAfter;
      let prevEvalWhite = branch.evalAfterWhite;
      let cachedPvUci = [...(branch.evalAfterWhite.pvLineUci || [])];
      let cachedPvIdx = 0;

      const maxExtensionPlies = targetExtensionFullMoves * 2 + 1; // ends on user move (odd offset from opp move)

      for (let stepIdx = 0; stepIdx < maxExtensionPlies; stepIdx++) {
        throwIfAborted(signal);

        const activeColor: PlayerColor =
          curFen.split(' ')[1] === 'b' ? 'black' : 'white';
        const isUserTurn = activeColor === userColor;

        // Safe per-line timeout guard: if line budget exceeded and we already ended on user's move (>= 3 full moves), finish cleanly
        if (
          !isUserTurn &&
          stepIdx >= 5 &&
          Date.now() - lineStartMs > lineBudgetMs
        ) {
          break;
        }

        // Stop if terminal position
        try {
          const termCheck = new Chess(curFen);
          if (termCheck.isGameOver() || termCheck.moves().length === 0) break;
        } catch {
          break;
        }

        const curPly = lineSteps.length + 1;
        const stepPct =
          35 +
          ((li + (stepIdx + 1) / (maxExtensionPlies + 1)) /
            Math.max(1, totalLines)) *
            58;

        if (isUserTurn) {
          // Decide depth: high depth on first user reply (key decision) and endpoint confirmation, PV reuse in middle!
          const isFirstUserReply = stepIdx === 0;
          const isFinalUserReply = stepIdx >= maxExtensionPlies - 2;
          const stepDepth = isFirstUserReply
            ? rootDepth
            : isFinalUserReply
            ? endpointConfirmDepth
            : mainDepth;

          let userEvalWhite: StockfishMultiPvResult;
          const pvMoveCandidate =
            !isFirstUserReply && !isFinalUserReply && cachedPvIdx < cachedPvUci.length
              ? cachedPvUci[cachedPvIdx]
              : null;

          if (pvMoveCandidate && uciToSanOnFen(curFen, pvMoveCandidate)) {
            // Exploit Stockfish PV chain in precise/fast modes to stay fast while accurate
            userEvalWhite = {
              ...prevEvalWhite,
              bestMoveUci: pvMoveCandidate,
              pvLineUci: cachedPvUci.slice(cachedPvIdx),
            };
            cachedPvIdx++;
          } else {
            emitProgress(
              'building_line',
              li + 1,
              totalLines,
              stepPct,
              `جارٍ تجهيز اللاين ${li + 1} من ${totalLines} — تحليل Stockfish عمق ${stepDepth}/${rootDepth}`,
              `Building line ${li + 1} of ${totalLines} — Stockfish depth ${stepDepth}/${rootDepth}`
            );
            userEvalWhite = await evalPosition(curFen, stepDepth, 1);
            cachedPvUci = [...(userEvalWhite.pvLineUci || [])];
            cachedPvIdx = 1;
          }

          const bestUserUci = (
            userEvalWhite.bestMoveUci ||
            userEvalWhite.pvLineUci[0] ||
            ''
          )
            .trim()
            .toLowerCase();
          const applied = uciToSanOnFen(curFen, bestUserUci);
          if (!applied) break;

          // Check Personal Games History on this user turn!
          const incomingStep = lineSteps[lineSteps.length - 1];
          const personalInsight = await checkPersonalHistoryAtUserTurn({
            fenBeforeUser: curFen,
            ply: curPly,
            incomingOppSan: incomingStep?.san,
            incomingOppFacedCount:
              stepIdx === 0 ? branch.personalFacedCount || undefined : undefined,
            bestEvalWhite: userEvalWhite,
            bestUci: bestUserUci,
            bestSan: applied.san,
          });

          if (personalInsight && incomingStep) {
            incomingStep.personalInsight = personalInsight;

            // If user's personal move is SOUND (<= 0.4 pawns) AND differs from Stockfish's #1 move,
            // build a genuine interactive choice branch so user can pick their own move OR the engine line!
            if (
              personalInsight.soundness === 'sound' &&
              personalInsight.userMostPlayedUci !== bestUserUci &&
              !incomingStep.extraUserBranch
            ) {
              const altApplied = uciToSanOnFen(
                curFen,
                personalInsight.userMostPlayedUci
              );
              if (altApplied) {
                const altEval = await evalPosition(
                  altApplied.fenAfter,
                  probeDepth,
                  1
                );
                const altNarrativeState =
                  cloneOpeningLineNarrativeState(lineNarrativeState);
                const altSans = [...lineSans, altApplied.san];
                const altSteps: BuiltStep[] = [
                  {
                    uci: personalInsight.userMostPlayedUci,
                    san: altApplied.san,
                    fenBefore: curFen,
                    fenAfter: altApplied.fenAfter,
                    color: userColor,
                    ply: curPly,
                    style: inferStyleFromMove(
                      curFen,
                      personalInsight.userMostPlayedUci,
                      altApplied.san
                    ),
                    explanation: buildMoveCoachExplanationForGeneratedNode({
                      fenBefore: curFen,
                      uci: personalInsight.userMostPlayedUci,
                      san: altApplied.san,
                      ply: curPly,
                      moverColor: userColor,
                      userColor,
                      cpBeforeWhite: toWhiteCp(userEvalWhite),
                      cpAfterWhite: toWhiteCp(altEval),
                      mateBeforeWhite: userEvalWhite.mate ?? null,
                      mateAfterWhite: altEval.mate ?? null,
                      bestMoveUci: bestUserUci,
                      bestMoveSan: applied.san,
                      bestPvUci: altEval.pvLineUci,
                      sanHistoryUpToHere: altSans,
                      prevMoveSan: incomingStep?.san,
                      prevMoveUci: incomingStep?.uci,
                      openingEco,
                      openingNameAr,
                      openingNameEn,
                      canonicalOpeningId,
                      narrativeState: altNarrativeState,
                    }),
                    branchChoiceSummary: {
                      ar:
                        personalInsight.userMostPlayedCount === 1
                          ? `ردك السليم من مباراتك السابقة (${altApplied.san})`
                          : `ردك المعتاد السليم (${altApplied.san} — ${personalInsight.userMostPlayedCount} من ${personalInsight.positionReachedCount})`,
                      en:
                        personalInsight.userMostPlayedCount === 1
                          ? `Your sound move from your previous game (${altApplied.san})`
                          : `Your usual sound reply (${altApplied.san} — ${personalInsight.userMostPlayedCount} of ${personalInsight.positionReachedCount})`,
                    },
                    quizHint: buildSpoilerFreeQuizHint(
                      curFen,
                      personalInsight.userMostPlayedUci,
                      altApplied.san,
                      false,
                      openingNarrativeMeta
                    ),
                    isPersonalChoiceOption: true,
                  },
                ];

                // Extend personal branch 2 more full moves (4 plies) via Stockfish PV so it is a complete trainable line!
                let altFen = altApplied.fenAfter;
                const altPv = altEval.pvLineUci || [];
                for (let pi = 0; pi < Math.min(4, altPv.length); pi++) {
                  const pvStep = uciToSanOnFen(altFen, altPv[pi]);
                  if (!pvStep) break;
                  const pvColor: PlayerColor =
                    altFen.split(' ')[1] === 'b' ? 'black' : 'white';
                  const pvPly = curPly + pi + 1;
                  const prevAltStep = altSteps[altSteps.length - 1];
                  altSans.push(pvStep.san);
                  altSteps.push({
                    uci: altPv[pi].toLowerCase(),
                    san: pvStep.san,
                    fenBefore: altFen,
                    fenAfter: pvStep.fenAfter,
                    color: pvColor,
                    ply: pvPly,
                    style: inferStyleFromMove(altFen, altPv[pi], pvStep.san),
                    explanation: buildMoveCoachExplanationForGeneratedNode({
                      fenBefore: altFen,
                      uci: altPv[pi].toLowerCase(),
                      san: pvStep.san,
                      ply: pvPly,
                      moverColor: pvColor,
                      userColor,
                      cpBeforeWhite: toWhiteCp(altEval),
                      cpAfterWhite: toWhiteCp(altEval),
                      mateBeforeWhite: altEval.mate ?? null,
                      mateAfterWhite: altEval.mate ?? null,
                      sanHistoryUpToHere: altSans,
                      prevMoveSan: prevAltStep?.san,
                      prevMoveUci: prevAltStep?.uci,
                      openingEco,
                      openingNameAr,
                      openingNameEn,
                      canonicalOpeningId,
                      narrativeState: altNarrativeState,
                    }),
                    quizHint:
                      pvColor === userColor
                        ? buildSpoilerFreeQuizHint(
                            altFen,
                            altPv[pi].toLowerCase(),
                            pvStep.san,
                            false,
                            openingNarrativeMeta
                          )
                        : undefined,
                  });
                  altFen = pvStep.fenAfter;
                }
                // Trim trailing opponent move so personal branch also ends on user's move
                while (
                  altSteps.length > 1 &&
                  altSteps[altSteps.length - 1].color !== userColor
                ) {
                  altSteps.pop();
                }

                incomingStep.extraUserBranch = {
                  lineId: `adopted_line_${li + 1}_personal_${altApplied.san.replace(/[^a-zA-Z0-9]/g, '')}`,
                  title: {
                    ar: `خطك الشخصي ضد ${branch.san} (${altApplied.san})`,
                    en: `Your Personal Line vs ${branch.san} (${altApplied.san})`,
                  },
                  whiteSystemLabel: {
                    ar: `ضد ${oppMoveNumber}${oppDot} ${branch.san}`,
                    en: `vs ${oppMoveNumber}${oppDot} ${branch.san}`,
                  },
                  blackStyle: 'balanced',
                  summary: {
                    ar: `تفريع مبني على ردك السليم ${altApplied.san} من مبارياتك الشخصية مع متابعة دقيقة.`,
                    en: `Line built around your sound personal move ${altApplied.san} with accurate follow-up.`,
                  },
                  lineKind: 'personal',
                  personalFacedCount: personalInsight.positionReachedCount,
                  steps: altSteps,
                };
              }
            }
          }

          lineSans.push(applied.san);
          const isPunishMove = isTrap && stepIdx === 0;
          lineSteps.push({
            uci: bestUserUci,
            san: applied.san,
            fenBefore: curFen,
            fenAfter: applied.fenAfter,
            color: userColor,
            ply: curPly,
            style: isPunishMove
              ? 'tactical'
              : inferStyleFromMove(curFen, bestUserUci, applied.san),
            explanation: buildMoveCoachExplanationForGeneratedNode({
              fenBefore: curFen,
              uci: bestUserUci,
              san: applied.san,
              ply: curPly,
              moverColor: userColor,
              userColor,
              cpBeforeWhite: toWhiteCp(prevEvalWhite),
              cpAfterWhite: toWhiteCp(userEvalWhite),
              mateBeforeWhite: prevEvalWhite.mate ?? null,
              mateAfterWhite: userEvalWhite.mate ?? null,
              bestMoveUci: bestUserUci,
              bestMoveSan: applied.san,
              bestPvUci: userEvalWhite.pvLineUci,
              sanHistoryUpToHere: lineSans,
              prevMoveSan: incomingStep?.san,
              prevMoveUci: incomingStep?.uci,
              openingEco,
              openingNameAr,
              openingNameEn,
              canonicalOpeningId,
              narrativeState: lineNarrativeState,
              isTrapPunishmentReply: isPunishMove,
            }),
            branchChoiceSummary:
              personalInsight?.soundness === 'sound' &&
              personalInsight.userMostPlayedUci !== bestUserUci
                ? {
                    ar: `توصية Stockfish القوية (${applied.san})`,
                    en: `Strong Stockfish recommendation (${applied.san})`,
                  }
                : undefined,
            quizHint: buildSpoilerFreeQuizHint(
              curFen,
              bestUserUci,
              applied.san,
              isPunishMove,
              openingNarrativeMeta
            ),
            isTrapPunishment: isPunishMove,
          });

          curFen = applied.fenAfter;
          prevEvalWhite = userEvalWhite;
        } else {
          // Opponent turn inside line extension:
          // Priority: Personal games -> Lichess Explorer (first 3 moves of main lines) -> Offline ECO -> Stockfish PV
          let chosenOppUci = '';

          const pOppView = getOpeningTreePositionView(personalTree, curFen, 1);
          if (pOppView.allMoves.length > 0 && !isTrap) {
            chosenOppUci = pOppView.allMoves[0].uci;
          }

          if (!chosenOppUci && !isTrap && !usedOfflineFallback && stepIdx <= 5) {
            emitProgress(
              'building_line',
              li + 1,
              totalLines,
              stepPct,
              `جارٍ تجهيز اللاين ${li + 1} من ${totalLines} — فحص نقلات البشر — تحليل Stockfish`,
              `Building line ${li + 1} of ${totalLines} — checking human moves & Stockfish`
            );
            const expStep = await fetchLichessExplorerMoves({
              fen: curFen,
              bracket: explorerBracket,
              signal,
              fetchFn,
              rateLimitMs,
              skipPersistentCache: skipPersistentExplorerCache,
            });
            if (expStep.offlineFallback) {
              usedOfflineFallback = true;
            } else if (expStep.moves.length > 0) {
              chosenOppUci = expStep.moves[0].uci;
            }
          }

          if (!chosenOppUci && !isTrap) {
            const ecoStep = ecoDb.getEcoContinuations(lineSans, 1)[0];
            if (ecoStep) {
              const converted = sanToUciOnFen(curFen, ecoStep.san);
              if (converted) chosenOppUci = converted.uci;
            }
          }

          if (!chosenOppUci && cachedPvIdx < cachedPvUci.length) {
            const pvOpp = cachedPvUci[cachedPvIdx];
            if (uciToSanOnFen(curFen, pvOpp)) {
              chosenOppUci = pvOpp;
              cachedPvIdx++;
            }
          }

          if (!chosenOppUci) {
            const oppEval = await evalPosition(curFen, probeDepth, 1);
            chosenOppUci = (oppEval.bestMoveUci || oppEval.pvLineUci[0] || '')
              .trim()
              .toLowerCase();
            cachedPvUci = [...(oppEval.pvLineUci || [])];
            cachedPvIdx = 1;
          } else {
            // If opponent deviated from our cached PV, invalidate PV so Stockfish re-evaluates user's exact reply
            if (
              cachedPvIdx > 0 &&
              cachedPvUci[cachedPvIdx - 1]?.toLowerCase() !== chosenOppUci.toLowerCase()
            ) {
              cachedPvUci = [];
              cachedPvIdx = 0;
            }
          }

          const appliedOpp = uciToSanOnFen(curFen, chosenOppUci);
          if (!appliedOpp) break;

          const prevStepBeforeOpp = lineSteps[lineSteps.length - 1];
          lineSans.push(appliedOpp.san);
          lineSteps.push({
            uci: chosenOppUci,
            san: appliedOpp.san,
            fenBefore: curFen,
            fenAfter: appliedOpp.fenAfter,
            color: oppColor,
            ply: curPly,
            style: inferStyleFromMove(curFen, chosenOppUci, appliedOpp.san),
            explanation: buildMoveCoachExplanationForGeneratedNode({
              fenBefore: curFen,
              uci: chosenOppUci,
              san: appliedOpp.san,
              ply: curPly,
              moverColor: oppColor,
              userColor,
              cpBeforeWhite: toWhiteCp(prevEvalWhite),
              cpAfterWhite: toWhiteCp(prevEvalWhite),
              mateBeforeWhite: prevEvalWhite.mate ?? null,
              mateAfterWhite: prevEvalWhite.mate ?? null,
              sanHistoryUpToHere: lineSans,
              prevMoveSan: prevStepBeforeOpp?.san,
              prevMoveUci: prevStepBeforeOpp?.uci,
              openingEco,
              openingNameAr,
              openingNameEn,
              canonicalOpeningId,
              narrativeState: lineNarrativeState,
            }),
          });

          curFen = appliedOpp.fenAfter;
        }
      }

      // Guarantee every line ends cleanly on the user's move
      while (
        lineSteps.length > preBranchSteps.length + 1 &&
        lineSteps[lineSteps.length - 1].color !== userColor
      ) {
        lineSteps.pop();
      }

      // Endpoint confirmation eval in Precise mode (depth 15–16)
      if (engineMode === 'precise' && Date.now() - lineStartMs < lineBudgetMs) {
        emitProgress(
          'building_line',
          li + 1,
          totalLines,
          35 + ((li + 0.95) / Math.max(1, totalLines)) * 58,
          `تأكيد نهاية اللاين ${li + 1} من ${totalLines} (Stockfish عمق ${endpointConfirmDepth})...`,
          `Confirming line ${li + 1} of ${totalLines} endpoint (Stockfish depth ${endpointConfirmDepth})...`
        );
        await evalPosition(
          lineSteps[lineSteps.length - 1].fenAfter,
          endpointConfirmDepth,
          1
        );
      }

      const lineTitleAr = isTrap
        ? `فخ / خطأ شائع للخصم: ${oppMoveNumber}${oppDot} ${branch.san}`
        : branch.personalFacedCount > 0
        ? `ضد ${oppMoveNumber}${oppDot} ${branch.san} (من مبارياتك)`
        : `الخط الرئيسي ${li + 1}: ضد ${oppMoveNumber}${oppDot} ${branch.san}`;

      const lineTitleEn = isTrap
        ? `Common Trap / Mistake: ${oppMoveNumber}${oppDot} ${branch.san}`
        : branch.personalFacedCount > 0
        ? `vs ${oppMoveNumber}${oppDot} ${branch.san} (Your Games)`
        : `Main Line ${li + 1}: vs ${oppMoveNumber}${oppDot} ${branch.san}`;

      const lineSummaryAr = isTrap
        ? `نقلة بشرية شائعة لكنها خاطئة (~${(
            branch.classification.opponentCpLoss / 100
          ).toFixed(1)} بيدق) — تتعلّم هنا كيفية معاقبتها بدقة.`
        : branch.personalFacedCount > 0
        ? `رد واجهته فعلياً ${formatArCount(
            branch.personalFacedCount,
            'مرة واحدة',
            'مرتين',
            'مرات',
            'مرة'
          )} في مبارياتك؛ خط مدقّق عبر Stockfish لتثبيت أفضل رد.`
        : branch.explorerSharePct > 0
        ? `أحد أشهر ردود البشر في شريحتك (~${branch.explorerSharePct}%) مع خطة متكاملة ومدقّقة عبر Stockfish.`
        : `تفريع أساسي مدقّق بالكامل أوفلاين عبر Stockfish ومكتبة ECO.`;

      const lineSummaryEn = isTrap
        ? `A frequent human inaccuracy (~${(
            branch.classification.opponentCpLoss / 100
          ).toFixed(1)} pawns) — learn how to punish it cleanly.`
        : branch.personalFacedCount > 0
        ? `A reply you faced ${branch.personalFacedCount} ${
            branch.personalFacedCount === 1 ? 'time' : 'times'
          } in your games, verified with Stockfish.`
        : branch.explorerSharePct > 0
        ? `One of the most common human replies in your bracket (~${branch.explorerSharePct}%), verified with Stockfish.`
        : `Core variation verified 100% offline with Stockfish and the ECO library.`;

      builtLines.push({
        lineId: `adopted_${openingEco.toLowerCase()}_line_${li + 1}_${branch.uci}`,
        title: { ar: lineTitleAr, en: lineTitleEn },
        whiteSystemLabel: {
          ar: `ضد ${oppMoveNumber}${oppDot} ${branch.san}`,
          en: `vs ${oppMoveNumber}${oppDot} ${branch.san}`,
        },
        blackStyle: isTrap ? 'tactical' : li === 0 ? 'balanced' : 'positional',
        summary: { ar: lineSummaryAr, en: lineSummaryEn },
        lineKind: branch.classification.lineKind,
        trapWarning: isTrap
          ? {
              ar: `خطأ شائع للخصم (-${(
                branch.classification.opponentCpLoss / 100
              ).toFixed(1)} بيدق)`,
              en: `Common opponent mistake (-${(
                branch.classification.opponentCpLoss / 100
              ).toFixed(1)} pawns)`,
            }
          : undefined,
        opponentMoveFrequencyPct:
          branch.explorerSharePct > 0 ? branch.explorerSharePct : undefined,
        personalFacedCount:
          branch.personalFacedCount > 0 ? branch.personalFacedCount : undefined,
        steps: lineSteps,
      });
    }

    emitProgress(
      'finalizing',
      totalLines,
      totalLines,
      96,
      'جارٍ تجميع الشجرة وتجهيز الكرت للتعلّم والاختبار أوفلاين...',
      'Assembling course tree and preparing offline lessons & quiz...'
    );

    const roots = mergeBuiltLinesIntoTree(builtLines);
    const slug = `${openingEco}_${openingNameEn}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 36);

    const subtitleMoves = trunkSansVerified
      .slice(0, 8)
      .map((s, idx) => (idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.${s}` : s))
      .join(' ');

    const course: OpeningCourse = {
      id: `adopted_${slug}`,
      eco: openingEco || 'A00',
      title: {
        ar: openingNameAr || openingNameEn,
        en: openingNameEn || openingNameAr,
      },
      subtitle: {
        ar: subtitleMoves,
        en: subtitleMoves,
      },
      userColor,
      coachWelcome: {
        greeting: {
          ar: `مرحباً بك في كرت «${openingNameAr || openingNameEn}» المخصص لك!`,
          en: `Welcome to your personalized "${openingNameEn || openingNameAr}" course!`,
        },
        coreIdea: {
          ar:
            resolvedTheme.id !== 'general_classical'
              ? resolvedTheme.coreIdeaAr
              : openingIdeaAr ||
                `تعلّم أهم ${builtLines.length} لاينات مدقّقة بـ Stockfish ومرتبطة بنقلات البشر ومبارياتك الشخصية.`,
          en:
            resolvedTheme.id !== 'general_classical'
              ? resolvedTheme.coreIdeaEn
              : openingIdeaEn ||
                `Master ${builtLines.length} Stockfish-verified lines tailored to human replies and your personal games.`,
        },
      },
      roots,
      isAdoptedCustom: true,
      status: 'in_progress',
      canonicalOpeningId: canonicalOpeningId || undefined,
      adoptedMeta: {
        engineMode,
        explorerBracket,
        usedOfflineFallback,
        personalGamesMatchedCount,
        trapLinesCount,
        trunkMovesSan: trunkSansVerified,
        createdAt: Date.now(),
        narrativeVersion: CURRENT_OPENING_NARRATIVE_VERSION,
      },
    };

    // Final strict chess.js compilation check
    const compiled = compileOpeningCourse(course);

    emitProgress(
      'finalizing',
      totalLines,
      totalLines,
      100,
      'تم تجهيز الكرت بنجاح! جاهز للتعلّم أوفلاين.',
      'Course ready! Saved for 100% offline learning & quizzes.'
    );

    return {
      course,
      usedOfflineFallback,
      trapLinesCount,
      personalGamesMatchedCount,
      linesCount: compiled.lines.length,
    };
  } finally {
    signal?.removeEventListener('abort', onAbortKillWorker);
    if (ownedWorker) {
      ownedWorker.terminate();
      ownedWorker = null;
    }
  }
}

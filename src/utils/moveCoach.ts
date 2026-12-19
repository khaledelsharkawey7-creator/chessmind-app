import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import {
  AnalyzedMove,
  AppLanguage,
  MoveClassification,
  PlayerColor,
} from '../types/chess';
import { matchOpeningPersonality } from './openingPersonality';
import {
  buildProgressiveOpeningTimeline,
  findDeepestKnownOpeningUpToPly,
  formatOpeningBreadcrumb,
  getOpeningStyleLabel,
  inferOpeningFromEcoName,
  lookupOpeningKnowledgeByFen,
  OpeningHierarchyLevel,
  OpeningStyleTag,
  ProgressiveOpeningTransition,
  ResolvedOpeningKnowledge,
} from './openingKnowledge';
import { classifyBookPliesByPrefix } from './openingBook';
import { getLichessOpeningsTrie } from './lichessOpeningsDb';
import {
  buildDubiousGambitCommentary,
  inspectOpeningMoveBoardTraits,
  interpretLichessOpeningEntry,
  isNamedDubiousGambitOrTrap,
} from './dynamicOpeningInterpreter';
import {
  getWeaknessMotifLabel,
  getWeaknessMotifTip,
  hashCoachSeed,
  mapSubThemeToWeaknessMotif,
  normalizeOpeningFamilyKey,
  OpeningPerformanceStats,
  PlayerCoachProfile,
  RecurringWeaknessMotif,
} from './playerCoachProfile';
import {
  detectOnlySoundGreatMove,
} from './greatMove';
import {
  detectBatteryOrFileSeizure,
  detectEscapeOrCounterplay,
  detectKingShelterPawnStorm,
  detectNarrativeMomentum,
  detectPieceCentralization,
  detectVerifiedNewDirectThreat,
  formatBatteryOrFileCopy,
  formatCentralizationCopy,
  formatDirectThreatCopy,
  formatEscapeOrCounterplayCopy,
  formatKingShelterPawnStormCopy,
  formatNarrativeMomentumCopy,
  pickCooldownVariant,
} from './moveCoachEvents';

export type CoachReasonCategory =
  | 'checkmate_delivered'
  | 'forces_mate'
  | 'missed_mate'
  | 'allows_mate'
  | 'dubious_gambit'
  | 'hanging_piece'
  | 'exchange_loss'
  | 'unequal_trade'
  | 'missed_free_piece'
  | 'material_gain'
  | 'double_check'
  | 'discovered_check'
  | 'fork_played'
  | 'tactical_pin'
  | 'allows_fork'
  | 'pawn_promotion'
  | 'passed_pawn'
  | 'opening_personality'
  | 'out_of_book'
  | 'book'
  | 'forced'
  | 'great_only_move'
  | 'maroczy_bind'
  | 'isolated_queens_pawn'
  | 'opposite_side_castling_storm'
  | 'king_shelter_pawn_storm'
  | 'direct_threat'
  | 'piece_battery'
  | 'piece_escape'
  | 'counterattack'
  | 'piece_centralization'
  | 'turning_point_throw'
  | 'comeback_punishment'
  | 'ice_cold_defense'
  | 'relentless_pressure'
  | 'castling'
  | 'natural_recapture'
  | 'voluntary_trade'
  | 'fianchetto'
  | 'knight_outpost'
  | 'rook_seventh_rank'
  | 'doubled_rooks'
  | 'rook_open_file'
  | 'endgame_king_activation'
  | 'central_pawn_break'
  | 'opening_development'
  | 'central_control'
  | 'endgame_simplification'
  | 'fallback';

export type CoachBadgeType =
  | MoveClassification
  | 'MissedOpportunity';

export type CoachPerspective = 'user' | 'opponent' | 'neutral';

export type CoachUserColorInput = 'w' | 'b' | PlayerColor | null;

export type PreviewModeKind = 'refutation' | 'bestMove' | 'continuation';

export interface CoachPreviewAction {
  kind: PreviewModeKind;
  label: string;
  startFen: string;
  /** Known PV moves in UCI format (may be empty for cached games without stored PV -> triggers on-demand Stockfish) */
  storedPvUci: string[];
  needsOnDemandPv: boolean;
}

export interface CoachOpeningInsight {
  family: string;
  variationName: string;
  level: OpeningHierarchyLevel;
  breadcrumb: string[];
  breadcrumbText: string;
  style: OpeningStyleTag;
  styleLabel: string;
  planLabel: string;
  planText: string;
  isEcoFallback?: boolean;
  isBranchTransition?: boolean;
}

export type CoachMemoryKind =
  | 'signature_opening_strong'
  | 'signature_opening_balanced'
  | 'signature_opening_struggling'
  | 'rare_experiment'
  | 'opponent_familiar'
  | 'recurring_habit';

export interface CoachPersonalMemory {
  kind: CoachMemoryKind;
  text: string;
  count?: number;
  winRate?: number;
}

export interface MoveCoachResult {
  badgeType: CoachBadgeType;
  badgeLabel: string;
  badgeSymbol: string;
  perspective: CoachPerspective;
  actorLabel: string | null;
  reasonCategory: CoachReasonCategory;
  explanation: string;
  openingInsight?: CoachOpeningInsight;
  personalMemory?: CoachPersonalMemory;
  actions: CoachPreviewAction[];
}

export interface PreviewStep {
  fen: string;
  moveUci: string | null;
  moveSan: string | null;
  plyOffset: number;
}

export interface PreviewLineState {
  kind: PreviewModeKind;
  startFen: string;
  steps: PreviewStep[];
  currentIndex: number;
  titleLabel?: string;
}

/**
 * Resolves initial ply when entering Game Analysis:
 * - Explicit deep-links (e.g. from Puzzles or Training Plan) jump to that exact ply (clamped).
 * - Opening from the Games list (initialPly === undefined) always starts at Ply 0 (starting position).
 */
export function resolveInitialGameAnalysisPly(
  initialPly: number | undefined,
  totalMoves: number
): number {
  const safeTotal = Math.max(0, totalMoves);
  if (initialPly === undefined || !Number.isFinite(initialPly)) {
    return 0;
  }
  return Math.max(0, Math.min(safeTotal, Math.trunc(initialPly)));
}

/**
 * Pure helper computing the exact window scrollTop needed so the chessboard section
 * aligns cleanly at the top of the viewport beneath any sticky/fixed header.
 * If the entire board section already fits cleanly within the viewport at scrollY = 0
 * (e.g. desktop split-screen layout), returns 0 so the top navigation bar is never half-clipped.
 */
export function computeBoardScrollTargetTop(params: {
  boardRectTop: number;
  currentScrollY: number;
  stickyHeaderHeight?: number;
  padding?: number;
  boardHeight?: number;
  viewportHeight?: number;
}): number {
  const {
    boardRectTop,
    currentScrollY,
    stickyHeaderHeight = 0,
    padding = 12,
    boardHeight,
    viewportHeight,
  } = params;
  const documentBoardTop = currentScrollY + boardRectTop;
  if (
    boardHeight !== undefined &&
    viewportHeight !== undefined &&
    documentBoardTop >= stickyHeaderHeight &&
    documentBoardTop + boardHeight <= viewportHeight - 8
  ) {
    return 0;
  }
  return Math.max(
    0,
    Math.round(documentBoardTop - stickyHeaderHeight - padding)
  );
}

/**
 * Resolves the user's color for Move Coach perspective ('w' | 'b' | null).
 * Returns null for neutral uploaded PGNs that don't belong to a linked account.
 */
export function resolveCoachUserColor(params: {
  gameId: string;
  userColor: PlayerColor;
  username?: string;
  linkedUsernames?: string[];
}): 'w' | 'b' | null {
  const { gameId, userColor, username, linkedUsernames } = params;
  const colorCode: 'w' | 'b' = userColor === 'white' ? 'w' : 'b';
  if (!gameId.startsWith('pgn_')) {
    return colorCode;
  }
  const normalizedUser = (username || '').trim().toLowerCase();
  if (
    !normalizedUser ||
    normalizedUser === 'white' ||
    normalizedUser === 'black' ||
    normalizedUser === '?' ||
    normalizedUser === 'anonymous' ||
    normalizedUser === 'unknown'
  ) {
    return null;
  }
  const normalizedLinked = (linkedUsernames || [])
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);
  if (normalizedLinked.length > 0 && !normalizedLinked.includes(normalizedUser)) {
    return null;
  }
  return colorCode;
}

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const CENTER_SQUARES = new Set(['e4', 'd4', 'e5', 'd5']);

export const COACH_I18N: Record<
  AppLanguage,
  {
    pieces: Record<PieceSymbol, { base: string; definite: string }>;
    sides: Record<Color, string>;
    actorTags: {
      user: string;
      opponent: string;
    };
    badges: Record<CoachBadgeType, { label: string; symbol: string }>;
    buttons: {
      refutation: string;
      bestMove: string;
      opponentPunish: string;
      opponentBest: string;
      continuation: string;
      calculating: string;
      returnToGame: string;
      prev: string;
      next: string;
      play: string;
      pause: string;
      replay: string;
    };
    previewBanner: string;
    previewModeTag: Record<PreviewModeKind, string>;
    previewEmptyFallback: string;
    coachTitle: string;
    startPositionHint: string;
    bestAlternativePrefix: string;
  }
> = {
  ar: {
    pieces: {
      k: { base: 'ملك', definite: 'الملك' },
      q: { base: 'وزير', definite: 'الوزير' },
      r: { base: 'رخ', definite: 'الرخ' },
      b: { base: 'فيل', definite: 'الفيل' },
      n: { base: 'حصان', definite: 'الحصان' },
      p: { base: 'بيدق', definite: 'البيدق' },
    },
    sides: {
      w: 'الأبيض',
      b: 'الأسود',
    },
    actorTags: {
      user: 'نقلتك',
      opponent: 'نقلة الخصم',
    },
    badges: {
      Book: { label: 'نظرية افتتاح', symbol: '📖' },
      Forced: { label: 'نقلة إجبارية', symbol: '□' },
      Great: { label: 'نقلة رائعة', symbol: '!' },
      Best: { label: 'أفضل نقلة', symbol: '★' },
      Excellent: { label: 'ممتازة', symbol: '✦' },
      Good: { label: 'جيدة', symbol: '✓' },
      Inaccuracy: { label: 'خطأ طفيف', symbol: '?!' },
      Mistake: { label: 'خطأ', symbol: '?' },
      Blunder: { label: 'خطأ فادح', symbol: '??' },
      MissedOpportunity: { label: 'فرصة فائتة', symbol: '!' },
    },
    buttons: {
      refutation: 'لماذا هي خاطئة؟',
      bestMove: 'النقلة الأفضل',
      opponentPunish: 'كيف تعاقبه؟',
      opponentBest: 'أفضل رد للخصم',
      continuation: 'عرض التكملة',
      calculating: 'جارٍ الحساب...',
      returnToGame: 'العودة للمباراة',
      prev: 'النقلة السابقة في المعاينة',
      next: 'النقلة التالية في المعاينة',
      play: 'تشغيل المعاينة',
      pause: 'إيقاف المعاينة مؤقتاً',
      replay: 'إعادة المعاينة',
    },
    previewBanner: 'وضع المعاينة — هذا خط المحرك وليس المباراة الفعلية',
    previewModeTag: {
      refutation: 'تفنيد المحرك',
      bestMove: 'الخط الأفضل',
      continuation: 'التكملة المثلى',
    },
    previewEmptyFallback: 'لا توجد نقلات إضافية متاحة في هذا الموقف.',
    coachTitle: 'مدرب النقلات',
    startPositionHint: 'اختر أي نقلة من المباراة لعرض شرحها التكتيكي وخطوط المتابعة.',
    bestAlternativePrefix: 'الأفضل كان',
  },
  en: {
    pieces: {
      k: { base: 'king', definite: 'the king' },
      q: { base: 'queen', definite: 'the queen' },
      r: { base: 'rook', definite: 'the rook' },
      b: { base: 'bishop', definite: 'the bishop' },
      n: { base: 'knight', definite: 'the knight' },
      p: { base: 'pawn', definite: 'the pawn' },
    },
    sides: {
      w: 'White',
      b: 'Black',
    },
    actorTags: {
      user: 'Your Move',
      opponent: "Opponent's Move",
    },
    badges: {
      Book: { label: 'Book Move', symbol: '📖' },
      Forced: { label: 'Forced', symbol: '□' },
      Great: { label: 'Great Move', symbol: '!' },
      Best: { label: 'Best Move', symbol: '★' },
      Excellent: { label: 'Excellent', symbol: '✦' },
      Good: { label: 'Good', symbol: '✓' },
      Inaccuracy: { label: 'Inaccuracy', symbol: '?!' },
      Mistake: { label: 'Mistake', symbol: '?' },
      Blunder: { label: 'Blunder', symbol: '??' },
      MissedOpportunity: { label: 'Missed Opportunity', symbol: '!' },
    },
    buttons: {
      refutation: 'Show Refutation',
      bestMove: 'Show Best Move',
      opponentPunish: 'How to Punish',
      opponentBest: "Opponent's Best",
      continuation: 'Show Continuation',
      calculating: 'Calculating...',
      returnToGame: 'Return to Game',
      prev: 'Previous preview move',
      next: 'Next preview move',
      play: 'Play preview',
      pause: 'Pause preview',
      replay: 'Replay preview',
    },
    previewBanner: 'Preview Mode — Engine line, not the actual game',
    previewModeTag: {
      refutation: 'Engine Refutation',
      bestMove: 'Best Line',
      continuation: 'Best Continuation',
    },
    previewEmptyFallback: 'No further legal moves are available from this position.',
    coachTitle: 'Move Coach',
    startPositionHint: 'Select any move in the game to see a concise explanation and follow-up lines.',
    bestAlternativePrefix: 'Best was',
  },
};

function toChessColor(color: PlayerColor): Color {
  return color === 'white' ? 'w' : 'b';
}

function normalizeUserColorInput(userColor: CoachUserColorInput): Color | null {
  if (userColor === null || userColor === undefined) return null;
  if (userColor === 'w' || userColor === 'white') return 'w';
  if (userColor === 'b' || userColor === 'black') return 'b';
  return null;
}

function oppositeColor(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

function formatMoveCountAr(moves: number): string {
  const n = Math.max(1, Math.round(Math.abs(moves)));
  if (n === 1) return 'نقلة واحدة';
  if (n === 2) return 'نقلتين';
  if (n >= 3 && n <= 10) return `${n} نقلات`;
  return `${n} نقلة`;
}

function formatMoveCountEn(moves: number): string {
  const n = Math.max(1, Math.round(Math.abs(moves)));
  return n === 1 ? '1 move' : `${n} moves`;
}

function parseUci(uci: string): { from: Square; to: Square; promotion?: PieceSymbol } | null {
  if (!uci || uci.length < 4) return null;
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promoRaw = uci.length >= 5 ? uci[4].toLowerCase() : undefined;
  const promotion =
    promoRaw === 'q' || promoRaw === 'r' || promoRaw === 'b' || promoRaw === 'n'
      ? (promoRaw as PieceSymbol)
      : undefined;
  return { from, to, promotion };
}

function safeLoadChess(fen: string): Chess | null {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}

function applyUciMove(chess: Chess, uci: string) {
  const parsed = parseUci(uci);
  if (!parsed) return null;
  try {
    return chess.move({
      from: parsed.from,
      to: parsed.to,
      promotion: parsed.promotion,
    });
  } catch {
    return null;
  }
}

/**
 * Total material balance from `perspective` color's point of view (Pawn=1, N/B=3, R=5, Q=9).
 */
export function computeMaterialBalance(chess: Chess, perspective: Color): number {
  let score = 0;
  const board = chess.board();
  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue;
      const val = PIECE_VALUES[cell.type] || 0;
      score += cell.color === perspective ? val : -val;
    }
  }
  return score;
}

/**
 * Checks whether `defenderColor` has at least one legal recapture on `targetSquare`
 * if an opposing piece currently sits on (or captures on) `targetSquare`.
 */
function getAttackingSquaresOn(
  chess: Chess,
  targetSquare: Square,
  attackerColor: Color
): Square[] {
  // chess.js v1 provides `attackers(square, color)`
  const anyChess = chess as unknown as {
    attackers?: (sq: Square, color?: Color) => Square[];
  };
  if (typeof anyChess.attackers === 'function') {
    try {
      return anyChess.attackers(targetSquare, attackerColor) || [];
    } catch {
      // fall through
    }
  }

  // Fallback: inspect pseudo-attacks via flipped turn legal moves if needed
  const fenParts = chess.fen().split(' ');
  fenParts[1] = attackerColor;
  fenParts[3] = '-';
  const probe = safeLoadChess(fenParts.join(' '));
  if (!probe) return [];
  const moves = probe.moves({ verbose: true });
  const squares = new Set<Square>();
  for (const m of moves) {
    if (m.to === targetSquare) {
      squares.add(m.from);
    }
  }
  return Array.from(squares);
}

/**
 * Simulates a PV line (4–6 plies) on a temporary chess.js instance AND settles any
 * unfinished capture exchange on the last capture square so we never stop mid-recapture
 * on an odd ply and falsely claim a won/lost piece.
 *
 * Returns net material delta from `perspective`'s point of view (`after - before`),
 * plus captured-piece statistics for exchange-loss detection.
 */
export function simulateHorizonSafeMaterialDelta(
  startFen: string,
  pvUci: string[],
  perspective: Color,
  maxPlies: number = 6
): {
  playedPlies: number;
  netMaterialDelta: number;
  firstCapturePiece: PieceSymbol | null;
  firstCaptureSquare: Square | null;
  lostOwnPieces: PieceSymbol[];
  capturedEnemyPieces: PieceSymbol[];
} {
  const chess = safeLoadChess(startFen);
  if (!chess) {
    return {
      playedPlies: 0,
      netMaterialDelta: 0,
      firstCapturePiece: null,
      firstCaptureSquare: null,
      lostOwnPieces: [],
      capturedEnemyPieces: [],
    };
  }

  const startBalance = computeMaterialBalance(chess, perspective);
  let playedPlies = 0;
  let lastCaptureSquare: Square | null = null;
  let lastMoveWasCapture = false;
  let firstCapturePiece: PieceSymbol | null = null;
  let firstCaptureSquare: Square | null = null;
  const lostOwnPieces: PieceSymbol[] = [];
  const capturedEnemyPieces: PieceSymbol[] = [];

  const limit = Math.min(pvUci.length, maxPlies);
  for (let i = 0; i < limit; i++) {
    const moveRes = applyUciMove(chess, pvUci[i]);
    if (!moveRes) break;
    playedPlies++;
    if (moveRes.captured) {
      lastMoveWasCapture = true;
      lastCaptureSquare = moveRes.to;
      if (firstCapturePiece === null) {
        firstCapturePiece = moveRes.captured;
        firstCaptureSquare = moveRes.to;
      }
      if (moveRes.color === perspective) {
        capturedEnemyPieces.push(moveRes.captured);
      } else {
        lostOwnPieces.push(moveRes.captured);
      }
    } else {
      lastMoveWasCapture = false;
      lastCaptureSquare = null;
    }
  }

  // Horizon safety: if the PV stopped immediately after a capture, settle legal recaptures
  // on that exact square using lowest-value attacker (greedy SEE stand-pat)
  if (lastMoveWasCapture && lastCaptureSquare) {
    let safetyPlies = 0;
    while (safetyPlies < 6 && !chess.isGameOver()) {
      const turnColor = chess.turn();
      const targetPiece = chess.get(lastCaptureSquare);
      if (!targetPiece || targetPiece.color === turnColor) break;

      const recaptures = chess
        .moves({ verbose: true })
        .filter((m) => m.to === lastCaptureSquare && m.captured);
      if (recaptures.length === 0) break;

      // Pick lowest-value recapturer
      recaptures.sort((a, b) => {
        const va = a.piece === 'k' ? 100 : PIECE_VALUES[a.piece];
        const vb = b.piece === 'k' ? 100 : PIECE_VALUES[b.piece];
        return va - vb;
      });

      const bestRecap = recaptures[0];
      const moverVal = bestRecap.piece === 'k' ? 100 : PIECE_VALUES[bestRecap.piece];
      const targetVal = PIECE_VALUES[targetPiece.type];

      // Stand-pat check: don't force an obviously losing recapture if the square is still defended
      const defenders = getAttackingSquaresOn(
        chess,
        lastCaptureSquare,
        oppositeColor(turnColor)
      );
      if (defenders.length > 0 && moverVal > targetVal) {
        break;
      }

      const applied = chess.move(bestRecap);
      if (!applied) break;
      if (applied.captured) {
        if (applied.color === perspective) {
          capturedEnemyPieces.push(applied.captured);
        } else {
          lostOwnPieces.push(applied.captured);
        }
      }
      safetyPlies++;
    }
  }

  const endBalance = computeMaterialBalance(chess, perspective);
  return {
    playedPlies,
    netMaterialDelta: endBalance - startBalance,
    firstCapturePiece,
    firstCaptureSquare,
    lostOwnPieces,
    capturedEnemyPieces,
  };
}

/**
 * Checks whether a single square is truly undefended after `attackerColor` captures it,
 * i.e. the defending side has 0 legal recaptures on `targetSquare` after the capture.
 */
function isPieceUndefendedAgainstCapture(
  fen: string,
  captureUci: string
): { isUndefended: boolean; capturedPiece: PieceSymbol; targetSquare: Square } | null {
  const chess = safeLoadChess(fen);
  if (!chess) return null;
  const moveRes = applyUciMove(chess, captureUci);
  if (!moveRes || !moveRes.captured) return null;

  const recaptures = chess
    .moves({ verbose: true })
    .filter((m) => m.to === moveRes.to && m.captured);

  return {
    isUndefended: recaptures.length === 0,
    capturedPiece: moveRes.captured,
    targetSquare: moveRes.to,
  };
}

/**
 * Checks if `pieceSquare` (belonging to `moverColor`) in `chessAfter` executes a
 * programmatically verified fork:
 * - Attacks 2+ enemy targets where each target is either the King OR undefended OR higher-value than the forker.
 * - AND the forking piece on `pieceSquare` cannot be immediately captured by the opponent for a net material loss.
 */
export function detectVerifiedFork(
  chessAfter: Chess,
  forkingSquare: Square,
  moverColor: Color
): { isFork: boolean; targets: Array<{ piece: PieceSymbol; square: Square }> } {
  const forker = chessAfter.get(forkingSquare);
  if (!forker || forker.color !== moverColor || forker.type === 'k') {
    return { isFork: false, targets: [] };
  }

  const enemyColor = oppositeColor(moverColor);
  const forkerVal = PIECE_VALUES[forker.type];

  // Safety check: ensure the forking square is NOT immediately capturable for a net material loss
  const enemyCapturesOfForker = chessAfter
    .moves({ verbose: true })
    .filter((m) => m.to === forkingSquare && m.captured);

  if (enemyCapturesOfForker.length > 0) {
    // Check if any immediate capture of the forker wins material (either undefended or cheaper attacker)
    for (const cap of enemyCapturesOfForker) {
      const capClone = safeLoadChess(chessAfter.fen());
      if (!capClone) continue;
      capClone.move(cap);
      const recaptures = capClone
        .moves({ verbose: true })
        .filter((m) => m.to === forkingSquare && m.captured);

      if (recaptures.length === 0) {
        // Forking piece can simply be captured for free!
        return { isFork: false, targets: [] };
      }
      const capturerVal = cap.piece === 'k' ? 100 : PIECE_VALUES[cap.piece];
      if (capturerVal < forkerVal) {
        // Opponent captures our forking piece with a cheaper piece -> net loss for forker
        return { isFork: false, targets: [] };
      }
    }
  }

  // Find every enemy piece square attacked specifically by `forkingSquare`
  // Using `attackers(sq, moverColor)` handles exact piece rays, knights, pawns, and blocking pieces!
  const targets: Array<{ piece: PieceSymbol; square: Square }> = [];
  const board = chessAfter.board();
  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.color !== enemyColor) continue;
      if (cell.type === 'p') continue; // Don't call attacking two pawns a tactical fork

      const sq = cell.square;
      const attackers = getAttackingSquaresOn(chessAfter, sq, moverColor);
      if (!attackers.includes(forkingSquare)) continue;

      const targetVal = PIECE_VALUES[cell.type];
      const isKing = cell.type === 'k';
      const isHigherValue = targetVal > forkerVal;
      const enemyDefenders = getAttackingSquaresOn(chessAfter, sq, enemyColor);
      const isUndefended = enemyDefenders.length === 0;

      if (isKing || isHigherValue || isUndefended) {
        targets.push({ piece: cell.type, square: sq });
      }
    }
  }

  if (targets.length >= 2) {
    // Sort highest priority targets first (King, Queen, Rook, Bishop, Knight)
    targets.sort((a, b) => {
      const va = a.piece === 'k' ? 100 : PIECE_VALUES[a.piece];
      const vb = b.piece === 'k' ? 100 : PIECE_VALUES[b.piece];
      return vb - va;
    });
    return { isFork: true, targets };
  }

  return { isFork: false, targets: [] };
}

/**
 * Verifies mathematically whether a pawn on `sq` of color `pawnColor` has NO enemy pawns
 * ahead of it on the same file or adjacent files.
 */
export function isPassedPawnOnBoard(
  chess: Chess,
  sq: Square,
  pawnColor: Color
): boolean {
  const piece = chess.get(sq);
  if (!piece || piece.type !== 'p' || piece.color !== pawnColor) return false;

  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = parseInt(sq[1], 10);
  if (fileIdx === -1 || Number.isNaN(rank)) return false;

  const enemyColor = oppositeColor(pawnColor);
  const board = chess.board();

  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.type !== 'p' || cell.color !== enemyColor) continue;
      const ef = FILES.indexOf(cell.square[0] as (typeof FILES)[number]);
      const er = parseInt(cell.square[1], 10);
      if (Math.abs(ef - fileIdx) > 1) continue;
      if (pawnColor === 'w' && er > rank) return false;
      if (pawnColor === 'b' && er < rank) return false;
    }
  }
  return true;
}

/**
 * Determines whether a rook placed on `sq` sits on an open or semi-open file.
 */
function inspectRookFileStatus(
  chess: Chess,
  sq: Square,
  rookColor: Color
): 'open' | 'semi_open' | 'closed' {
  const fileChar = sq[0];
  let friendlyPawns = 0;
  let enemyPawns = 0;
  for (let rank = 1; rank <= 8; rank++) {
    const p = chess.get(`${fileChar}${rank}` as Square);
    if (p && p.type === 'p') {
      if (p.color === rookColor) friendlyPawns++;
      else enemyPawns++;
    }
  }
  if (friendlyPawns === 0 && enemyPawns === 0) return 'open';
  if (friendlyPawns === 0 && enemyPawns > 0) return 'semi_open';
  return 'closed';
}

function squareToCoords(sq: Square): { file: number; rank: number } | null {
  const file = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = parseInt(sq[1], 10) - 1;
  if (file < 0 || file > 7 || Number.isNaN(rank) || rank < 0 || rank > 7) {
    return null;
  }
  return { file, rank };
}

function coordsToSquare(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}` as Square;
}

/**
 * Programmatically verifies whether a moved sliding piece (Bishop, Rook, or Queen)
 * creates a genuine tactical pin against the enemy King (absolute pin) or a strictly
 * higher-value enemy piece (relative pin) along one of its movement rays.
 */
export function detectVerifiedPin(
  chessAfter: Chess,
  pinnerSquare: Square,
  moverColor: Color
): {
  isPin: boolean;
  isAbsolute: boolean;
  pinnerPiece?: PieceSymbol;
  pinnedPiece?: PieceSymbol;
  pinnedSquare?: Square;
  shieldedPiece?: PieceSymbol;
  shieldedSquare?: Square;
} {
  const pinner = chessAfter.get(pinnerSquare);
  if (
    !pinner ||
    pinner.color !== moverColor ||
    (pinner.type !== 'b' && pinner.type !== 'r' && pinner.type !== 'q')
  ) {
    return { isPin: false, isAbsolute: false };
  }

  const start = squareToCoords(pinnerSquare);
  if (!start) return { isPin: false, isAbsolute: false };

  const enemyColor = oppositeColor(moverColor);
  const pinnerVal = PIECE_VALUES[pinner.type];

  // Safety check: do not praise a pin if the pinning piece can be captured immediately by a cheaper piece
  const enemyCapturesOnPinner = chessAfter
    .moves({ verbose: true })
    .filter((m) => m.to === pinnerSquare);
  if (enemyCapturesOnPinner.length > 0) {
    const friendlyDefenders = getAttackingSquaresOn(
      chessAfter,
      pinnerSquare,
      moverColor
    );
    for (const cap of enemyCapturesOnPinner) {
      if (friendlyDefenders.length === 0) {
        return { isPin: false, isAbsolute: false };
      }
      const capturerVal = cap.piece === 'k' ? 100 : PIECE_VALUES[cap.piece];
      if (capturerVal < pinnerVal) {
        return { isPin: false, isAbsolute: false };
      }
    }
  }

  const dirs: Array<[number, number]> = [];
  if (pinner.type === 'b' || pinner.type === 'q') {
    dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  }
  if (pinner.type === 'r' || pinner.type === 'q') {
    dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  }

  let bestPin: {
    isAbsolute: boolean;
    pinnedPiece: PieceSymbol;
    pinnedSquare: Square;
    shieldedPiece: PieceSymbol;
    shieldedSquare: Square;
    priority: number;
  } | null = null;

  for (const [df, dr] of dirs) {
    let f = start.file + df;
    let r = start.rank + dr;
    let firstEnemy: { piece: PieceSymbol; square: Square } | null = null;

    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const sq = coordsToSquare(f, r)!;
      const cell = chessAfter.get(sq);
      if (cell) {
        if (cell.color === moverColor) {
          break; // blocked by friendly piece
        }
        if (!firstEnemy) {
          if (cell.type === 'k') break; // direct check, not a pin
          firstEnemy = { piece: cell.type, square: sq };
        } else {
          const isAbsolute = cell.type === 'k';
          const pinnedVal = PIECE_VALUES[firstEnemy.piece];
          const shieldedVal = isAbsolute ? 100 : PIECE_VALUES[cell.type];

          // Absolute pin (any non-king piece pinned to King) OR relative pin (minor/rook pinned to higher-value piece like Queen/Rook)
          const validRelative =
            !isAbsolute &&
            firstEnemy.piece !== 'p' &&
            shieldedVal > pinnedVal &&
            shieldedVal >= 5;

          if (isAbsolute || validRelative) {
            const priority = (isAbsolute ? 1000 : shieldedVal * 10) + pinnedVal;
            if (!bestPin || priority > bestPin.priority) {
              bestPin = {
                isAbsolute,
                pinnedPiece: firstEnemy.piece,
                pinnedSquare: firstEnemy.square,
                shieldedPiece: cell.type,
                shieldedSquare: sq,
                priority,
              };
            }
          }
          break;
        }
      }
      f += df;
      r += dr;
    }
  }

  if (!bestPin) return { isPin: false, isAbsolute: false };
  return {
    isPin: true,
    isAbsolute: bestPin.isAbsolute,
    pinnerPiece: pinner.type,
    pinnedPiece: bestPin.pinnedPiece,
    pinnedSquare: bestPin.pinnedSquare,
    shieldedPiece: bestPin.shieldedPiece,
    shieldedSquare: bestPin.shieldedSquare,
  };
}

/**
 * Verifies Fianchetto setup (g3/b3/g6/b6 while corresponding bishop is on home square)
 * or Fianchetto completion (Bg2/Bb2/Bg7/Bb7 with fianchetto pawn already pushed).
 */
export function detectFianchettoMove(
  chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): { kind: 'setup' | 'completed'; wing: 'kingside' | 'queenside'; square: Square } | null {
  const movedPiece = chessAfter.get(toSq);
  if (!movedPiece || movedPiece.color !== moverColor) return null;

  if (movedPiece.type === 'b') {
    const validTargets: Array<{
      from: Square;
      to: Square;
      pawnSq: Square;
      wing: 'kingside' | 'queenside';
    }> =
      moverColor === 'w'
        ? [
            { from: 'f1', to: 'g2', pawnSq: 'g3', wing: 'kingside' },
            { from: 'c1', to: 'b2', pawnSq: 'b3', wing: 'queenside' },
          ]
        : [
            { from: 'f8', to: 'g7', pawnSq: 'g6', wing: 'kingside' },
            { from: 'c8', to: 'b7', pawnSq: 'b6', wing: 'queenside' },
          ];
    for (const cfg of validTargets) {
      if (toSq === cfg.to && (fromSq === cfg.from || fromSq[1] === (moverColor === 'w' ? '1' : '8'))) {
        const pawn = chessAfter.get(cfg.pawnSq);
        if (pawn && pawn.type === 'p' && pawn.color === moverColor) {
          return { kind: 'completed', wing: cfg.wing, square: toSq };
        }
      }
    }
  }

  if (movedPiece.type === 'p') {
    const setups: Array<{
      from: Square;
      to: Square;
      bishopHome: Square;
      wing: 'kingside' | 'queenside';
    }> =
      moverColor === 'w'
        ? [
            { from: 'g2', to: 'g3', bishopHome: 'f1', wing: 'kingside' },
            { from: 'b2', to: 'b3', bishopHome: 'c1', wing: 'queenside' },
          ]
        : [
            { from: 'g7', to: 'g6', bishopHome: 'f8', wing: 'kingside' },
            { from: 'b7', to: 'b6', bishopHome: 'c8', wing: 'queenside' },
          ];
    for (const cfg of setups) {
      if (fromSq === cfg.from && toSq === cfg.to) {
        const bishop = chessBefore.get(cfg.bishopHome);
        if (bishop && bishop.type === 'b' && bishop.color === moverColor) {
          return { kind: 'setup', wing: cfg.wing, square: toSq };
        }
      }
    }
  }

  return null;
}

/**
 * Verifies a pawn push that directly challenges an enemy pawn standing on a central square (d4, e4, d5, e5).
 */
export function detectCentralPawnBreak(
  chessAfter: Chess,
  toSq: Square,
  moverColor: Color
): { attackedCenterSquare: Square } | null {
  const pawn = chessAfter.get(toSq);
  if (!pawn || pawn.type !== 'p' || pawn.color !== moverColor) return null;
  const coords = squareToCoords(toSq);
  if (!coords) return null;

  const enemyColor = oppositeColor(moverColor);
  const forward = moverColor === 'w' ? 1 : -1;

  for (const df of [-1, 1]) {
    const targetSq = coordsToSquare(coords.file + df, coords.rank + forward);
    if (!targetSq || !CENTER_SQUARES.has(targetSq)) continue;
    const targetPiece = chessAfter.get(targetSq);
    if (targetPiece && targetPiece.type === 'p' && targetPiece.color === enemyColor) {
      return { attackedCenterSquare: targetSq };
    }
  }

  return null;
}

/**
 * Programmatically verifies a Knight Outpost:
 * - Knight lands on ranks 4–6 (for White; ranks 5–3 for Black) on files b–g
 * - Supported by at least one friendly pawn
 * - NO enemy pawns on adjacent files can advance to attack/dislodge it
 * - Not currently attacked by an enemy pawn
 */
export function detectKnightOutpost(
  chessAfter: Chess,
  toSq: Square,
  moverColor: Color
): boolean {
  const knight = chessAfter.get(toSq);
  if (!knight || knight.type !== 'n' || knight.color !== moverColor) return false;
  const coords = squareToCoords(toSq);
  if (!coords) return false;

  // Inner files b..g (1..6) and advanced ranks (White: 4..6 -> idx 3..5; Black: 5..3 -> idx 4..2)
  if (coords.file < 1 || coords.file > 6) return false;
  const validRank =
    moverColor === 'w'
      ? coords.rank >= 3 && coords.rank <= 5
      : coords.rank >= 2 && coords.rank <= 4;
  if (!validRank) return false;

  // Must be supported by a friendly pawn
  const backDir = moverColor === 'w' ? -1 : 1;
  let hasFriendlyPawnSupport = false;
  for (const df of [-1, 1]) {
    const supportSq = coordsToSquare(coords.file + df, coords.rank + backDir);
    if (!supportSq) continue;
    const sp = chessAfter.get(supportSq);
    if (sp && sp.type === 'p' && sp.color === moverColor) {
      hasFriendlyPawnSupport = true;
      break;
    }
  }
  if (!hasFriendlyPawnSupport) return false;

  // Verify NO enemy pawn on adjacent files ahead can ever attack this square
  const enemyColor = oppositeColor(moverColor);
  for (const df of [-1, 1]) {
    const adjFile = coords.file + df;
    if (adjFile < 0 || adjFile > 7) continue;
    if (moverColor === 'w') {
      for (let r = coords.rank + 1; r <= 6; r++) {
        const sq = coordsToSquare(adjFile, r)!;
        const p = chessAfter.get(sq);
        if (p && p.type === 'p' && p.color === enemyColor) {
          return false;
        }
      }
    } else {
      for (let r = coords.rank - 1; r >= 1; r--) {
        const sq = coordsToSquare(adjFile, r)!;
        const p = chessAfter.get(sq);
        if (p && p.type === 'p' && p.color === enemyColor) {
          return false;
        }
      }
    }
  }

  return true;
}

/**
 * Verifies rook invasion to the 7th/2nd rank or doubling rooks on the same file.
 */
export function detectRookSeventhOrDoubled(
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): { kind: 'seventh_rank' | 'doubled_rooks'; file: string; rank: string } | null {
  const rook = chessAfter.get(toSq);
  if (!rook || rook.type !== 'r' || rook.color !== moverColor) return null;

  const targetSeventhRank = moverColor === 'w' ? '7' : '2';
  if (toSq[1] === targetSeventhRank && fromSq[1] !== targetSeventhRank) {
    return { kind: 'seventh_rank', file: toSq[0], rank: toSq[1] };
  }

  // Check if another friendly rook sits on the same file with a clear path between them
  const fileChar = toSq[0];
  const myRank = parseInt(toSq[1], 10);
  let otherRookRank: number | null = null;
  for (let r = 1; r <= 8; r++) {
    if (r === myRank) continue;
    const p = chessAfter.get(`${fileChar}${r}` as Square);
    if (p && p.type === 'r' && p.color === moverColor) {
      otherRookRank = r;
      break;
    }
  }
  if (otherRookRank !== null && fromSq[0] !== fileChar) {
    const minR = Math.min(myRank, otherRookRank);
    const maxR = Math.max(myRank, otherRookRank);
    let clearBetween = true;
    for (let r = minR + 1; r < maxR; r++) {
      if (chessAfter.get(`${fileChar}${r}` as Square)) {
        clearBetween = false;
        break;
      }
    }
    if (clearBetween) {
      return { kind: 'doubled_rooks', file: fileChar, rank: toSq[1] };
    }
  }

  return null;
}

/**
 * Verifies Endgame King Activation:
 * - Zero queens remain on the board (for either side)
 * - King steps strictly closer to the board center (e4/d4/e5/d5)
 */
export function detectEndgameKingActivation(
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): boolean {
  const king = chessAfter.get(toSq);
  if (!king || king.type !== 'k' || king.color !== moverColor) return false;

  // Confirm queens are off the board
  for (const row of chessAfter.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'q') return false;
    }
  }

  const fromCoords = squareToCoords(fromSq);
  const toCoords = squareToCoords(toSq);
  if (!fromCoords || !toCoords) return false;

  const distToCenter = (c: { file: number; rank: number }) =>
    Math.abs(c.file - 3.5) + Math.abs(c.rank - 3.5);

  return distToCenter(toCoords) < distToCenter(fromCoords);
}

/**
 * Verifies establishment of the Maróczy Bind:
 * - White pushes a pawn to c4 or e4 so White now has pawns on BOTH c4 and e4
 * - Sicilian pawn trade has already occurred (White has no d2/d3/d4 pawn, Black has no c5/c6/c7 pawn)
 * - White did NOT already have both c4 and e4 pawns before this move.
 */
export function detectMaroczyBind(
  chessBefore: Chess,
  chessAfter: Chess,
  toSq: Square,
  moverColor: Color
): boolean {
  if (moverColor !== 'w') return false;
  if (toSq !== 'c4' && toSq !== 'e4') return false;
  const moved = chessAfter.get(toSq);
  if (!moved || moved.type !== 'p' || moved.color !== 'w') return false;

  const hasPawn = (chess: Chess, sq: Square, color: Color) => {
    const p = chess.get(sq);
    return Boolean(p && p.type === 'p' && p.color === color);
  };

  if (!hasPawn(chessAfter, 'c4', 'w') || !hasPawn(chessAfter, 'e4', 'w')) {
    return false;
  }
  if (hasPawn(chessBefore, 'c4', 'w') && hasPawn(chessBefore, 'e4', 'w')) {
    return false;
  }

  // Confirm Sicilian structure: White's d-pawn exchanged for Black's c-pawn
  const whiteHasLowDPawn =
    hasPawn(chessAfter, 'd2', 'w') ||
    hasPawn(chessAfter, 'd3', 'w') ||
    hasPawn(chessAfter, 'd4', 'w');
  const blackHasCPawn =
    hasPawn(chessAfter, 'c5', 'b') ||
    hasPawn(chessAfter, 'c6', 'b') ||
    hasPawn(chessAfter, 'c7', 'b');

  return !whiteHasLowDPawn && !blackHasCPawn;
}

function hasIsolatedQueensPawnOnBoard(chess: Chess, color: Color): boolean {
  const targetSq: Square = color === 'w' ? 'd4' : 'd5';
  const dPawn = chess.get(targetSq);
  if (!dPawn || dPawn.type !== 'p' || dPawn.color !== color) {
    return false;
  }
  for (let rank = 2; rank <= 7; rank++) {
    const cPiece = chess.get(`c${rank}` as Square);
    if (cPiece && cPiece.type === 'p' && cPiece.color === color) {
      return false;
    }
    const ePiece = chess.get(`e${rank}` as Square);
    if (ePiece && ePiece.type === 'p' && ePiece.color === color) {
      return false;
    }
  }
  return true;
}

/**
 * Verifies creation or acceptance of an Isolated Queen's Pawn (IQP on d4/d5 with
 * zero friendly pawns on the c- or e-files) on this exact move.
 */
export function detectIsolatedQueensPawn(
  chessBefore: Chess,
  chessAfter: Chess,
  moverColor: Color
): {
  kind: 'accepted' | 'inflicted';
  iqpColor: Color;
  square: 'd4' | 'd5';
} | null {
  const enemyColor = oppositeColor(moverColor);

  const enemyHadIqp = hasIsolatedQueensPawnOnBoard(chessBefore, enemyColor);
  const enemyHasIqp = hasIsolatedQueensPawnOnBoard(chessAfter, enemyColor);
  if (!enemyHadIqp && enemyHasIqp) {
    return {
      kind: 'inflicted',
      iqpColor: enemyColor,
      square: enemyColor === 'w' ? 'd4' : 'd5',
    };
  }

  const moverHadIqp = hasIsolatedQueensPawnOnBoard(chessBefore, moverColor);
  const moverHasIqp = hasIsolatedQueensPawnOnBoard(chessAfter, moverColor);
  if (!moverHadIqp && moverHasIqp) {
    return {
      kind: 'accepted',
      iqpColor: moverColor,
      square: moverColor === 'w' ? 'd4' : 'd5',
    };
  }

  return null;
}

/**
 * Verifies an Opposite-Side Castling Pawn Storm:
 * - Both kings are castled on strictly opposite wings (a-c vs f-h)
 * - Mover pushes a pawn on the files directly targeting the enemy king's castled wing.
 */
export function detectOppositeSideCastlingPawnStorm(
  chessAfter: Chess,
  toSq: Square,
  moverColor: Color
): { square: Square; targetWing: 'kingside' | 'queenside' } | null {
  const moved = chessAfter.get(toSq);
  if (!moved || moved.type !== 'p' || moved.color !== moverColor) return null;

  let whiteKingSq: Square | null = null;
  let blackKingSq: Square | null = null;
  for (const row of chessAfter.board()) {
    for (const cell of row) {
      if (!cell || cell.type !== 'k') continue;
      if (cell.color === 'w') whiteKingSq = cell.square;
      else blackKingSq = cell.square;
    }
  }
  if (!whiteKingSq || !blackKingSq) return null;

  const resolveWing = (
    sq: Square,
    color: Color
  ): 'kingside' | 'queenside' | null => {
    const file = sq[0];
    const rank = parseInt(sq[1], 10);
    const onBackRanks = color === 'w' ? rank <= 2 : rank >= 7;
    if (!onBackRanks) return null;
    if (file === 'a' || file === 'b' || file === 'c') return 'queenside';
    if (file === 'f' || file === 'g' || file === 'h') return 'kingside';
    return null;
  };

  const wWing = resolveWing(whiteKingSq, 'w');
  const bWing = resolveWing(blackKingSq, 'b');
  if (!wWing || !bWing || wWing === bWing) return null;

  const enemyWing = moverColor === 'w' ? bWing : wWing;
  const pawnFile = toSq[0];
  const pawnRank = parseInt(toSq[1], 10);
  const pushedForwardEnough = moverColor === 'w' ? pawnRank >= 4 : pawnRank <= 5;
  if (!pushedForwardEnough) return null;

  if (enemyWing === 'kingside' && (pawnFile === 'g' || pawnFile === 'h')) {
    return { square: toSq, targetWing: 'kingside' };
  }
  if (enemyWing === 'queenside' && (pawnFile === 'a' || pawnFile === 'b')) {
    return { square: toSq, targetWing: 'queenside' };
  }
  return null;
}

/**
 * Pure helper detecting the VERY FIRST move out of opening book theory (plies 2–16)
 * immediately following an identified opening/sub-variation.
 */
export function detectFirstOutOfBookDeparture(params: {
  move: AnalyzedMove;
  gameMoves?: readonly AnalyzedMove[];
  openingName?: string;
}): { variation: ResolvedOpeningKnowledge; departurePly: number } | null {
  const { move, gameMoves, openingName } = params;
  if (!gameMoves || move.ply < 2 || move.ply > 16 || gameMoves.length < move.ply) {
    return null;
  }

  const prefixSlice = gameMoves.slice(0, move.ply);
  const sans = prefixSlice.map((m) => m.san);
  const fensAfter = prefixSlice.map((m) => m.fenAfter);
  const prefixBookFlags = classifyBookPliesByPrefix(sans, {
    fensAfter,
    maxPositionPly: 14,
  });

  const idx = move.ply - 1;
  // Current move must be strictly out of book
  const currentIsBook =
    prefixBookFlags[idx] === true ||
    move.classification === 'Book' ||
    move.isTheory === true;
  if (currentIsBook) return null;

  // Every preceding ply (0 .. idx - 1) must have been in book
  for (let i = 0; i < idx; i++) {
    const prevMove = prefixSlice[i];
    const prevWasBook =
      prefixBookFlags[i] === true ||
      prevMove.classification === 'Book' ||
      prevMove.isTheory === true;
    if (!prevWasBook) {
      return null;
    }
  }

  // Resolve the deepest opening/sub-variation reached up to ply - 1
  const deepest = findDeepestKnownOpeningUpToPly(fensAfter, move.ply - 1);
  const variation =
    deepest?.match ?? inferOpeningFromEcoName(openingName, move.ply - 1);
  if (!variation) return null;

  return { variation, departurePly: move.ply };
}

function buildCoachOpeningInsight(params: {
  resolved: ResolvedOpeningKnowledge;
  normalizedUser: Color | null;
  moverColor: Color;
  language: AppLanguage;
  isBranchTransition?: boolean;
}): CoachOpeningInsight {
  const { resolved, normalizedUser, moverColor, language, isBranchTransition } = params;
  const isAr = language === 'ar';

  let planLabel: string;
  let planText: string;

  if (normalizedUser === 'w') {
    planLabel = isAr ? 'خطتك:' : 'Your plan:';
    planText = resolved.planWhite[language];
  } else if (normalizedUser === 'b') {
    planLabel = isAr ? 'خطتك:' : 'Your plan:';
    planText = resolved.planBlack[language];
  } else if (moverColor === 'w') {
    planLabel = isAr ? 'خطة الأبيض:' : "White's plan:";
    planText = resolved.planWhite[language];
  } else {
    planLabel = isAr ? 'خطة الأسود:' : "Black's plan:";
    planText = resolved.planBlack[language];
  }

  const breadcrumbSteps =
    resolved.breadcrumb && resolved.breadcrumb.length > 0
      ? resolved.breadcrumb.map((step) => step[language])
      : [resolved.family[language]];
  const breadcrumbText =
    resolved.breadcrumb && resolved.breadcrumb.length > 0
      ? formatOpeningBreadcrumb(resolved.breadcrumb, language)
      : resolved.name[language];

  return {
    family: resolved.family[language],
    variationName: resolved.name[language],
    level: resolved.level,
    breadcrumb: breadcrumbSteps,
    breadcrumbText,
    style: resolved.style,
    styleLabel: getOpeningStyleLabel(resolved.style, language),
    planLabel,
    planText,
    isEcoFallback: resolved.isEcoFallback,
    isBranchTransition,
  };
}

/**
 * Deterministic variant selector with built-in per-game rolling cooldown.
 * - Inside the same game: guaranteed zero template repetition within `variants.length`
 *   consecutive plies (e.g., 8 consecutive moves), 100% stable when stepping backward/forward.
 * - Across different games: rotates naturally across distinct shuffled phrasings.
 */
function pickDeterministicVariant<T>(
  move: AnalyzedMove,
  variants: readonly T[],
  gameId?: string,
  salt: string = ''
): T {
  return pickCooldownVariant({
    variants,
    gameId,
    ply: move.ply,
    poolKey: salt || 'default',
  });
}

function mapReasonCategoryToWeaknessMotif(
  reasonCategory: CoachReasonCategory
): RecurringWeaknessMotif | null {
  switch (reasonCategory) {
    case 'hanging_piece':
    case 'missed_free_piece':
      return 'hanging_piece';
    case 'allows_fork':
      return 'fork';
    case 'missed_mate':
    case 'allows_mate':
      return 'missed_mate';
    case 'exchange_loss':
    case 'unequal_trade':
      return 'exchange_loss';
    default:
      return null;
  }
}

/**
 * Pure selective personal-memory resolver (zero per-ply games iteration):
 * - Disabled when userColor is neutral (null) or totalGamesByColor < 8.
 * - A) Signature / Go-To Opening on defining opening ply for user moves (count >= 5 & >= 15% share)
 * - B) Rare / Fresh Experiment on defining opening ply for user moves (total >= 15 & familyCount <= 2)
 * - C) Opponent's Familiar Territory on opponent's defining opening ply (count >= 6)
 * - D) Recurring Habit Alert at most ONCE per game on the user's first Mistake/Blunder matching #1 motif
 */
export function resolveCoachPersonalMemory(params: {
  move: AnalyzedMove;
  normalizedUser: Color | null;
  perspective: CoachPerspective;
  language: AppLanguage;
  reasonCategory: CoachReasonCategory;
  gameId?: string;
  eco?: string;
  resolvedOpening?: ResolvedOpeningKnowledge | null;
  isDefiningOpeningPly?: boolean;
  playerProfile?: PlayerCoachProfile | null;
  gameMoves?: readonly AnalyzedMove[];
  firstRecurringWeaknessPly?: number | null;
}): CoachPersonalMemory | undefined {
  const {
    move,
    normalizedUser,
    perspective,
    language,
    reasonCategory,
    gameId,
    eco,
    resolvedOpening,
    isDefiningOpeningPly,
    playerProfile,
    gameMoves,
    firstRecurringWeaknessPly,
  } = params;

  if (!playerProfile || normalizedUser === null) return undefined;
  const totalForColor = playerProfile.totalGamesByColor[normalizedUser] ?? 0;
  if (totalForColor < 8) return undefined;

  const isAr = language === 'ar';
  const formatArTimes = (n: number): string => {
    if (n === 1) return 'مرة واحدة';
    if (n === 2) return 'مرتين';
    const mod100 = n % 100;
    return mod100 >= 3 && mod100 <= 10 ? `${n} مرات` : `${n} مرة`;
  };
  const formatArGames = (n: number): string => {
    if (n === 1) return 'مباراة واحدة';
    if (n === 2) return 'مباراتين';
    const mod100 = n % 100;
    return mod100 >= 3 && mod100 <= 10 ? `${n} مباريات` : `${n} مباراة`;
  };
  const formatArEncounters = (n: number): string => {
    if (n === 1) return 'مواجهة سابقة';
    if (n === 2) return 'مواجهتين سابقتين';
    const mod100 = n % 100;
    return mod100 >= 3 && mod100 <= 10 ? `${n} مواجهات سابقة` : `${n} مواجهة سابقة`;
  };
  const pickMem = (variants: readonly string[], salt: string): string => {
    const idx = hashCoachSeed(gameId, move.ply, move.san, salt) % variants.length;
    return variants[idx];
  };

  const isUserError =
    perspective === 'user' &&
    (move.classification === 'Mistake' || move.classification === 'Blunder');

  // D. Recurring Habit Alert (at most ONCE per game on user's first matching Mistake/Blunder)
  if (isUserError && playerProfile.topWeakness) {
    const topMotif = playerProfile.topWeakness.motif;
    const reasonMotif = mapReasonCategoryToWeaknessMotif(reasonCategory);
    const subThemeMotif = mapSubThemeToWeaknessMotif(move.mistakeAnnotation?.subTheme);
    const matchesTopMotif = reasonMotif === topMotif || subThemeMotif === topMotif;

    if (matchesTopMotif) {
      let isFirstInGame = true;
      if (firstRecurringWeaknessPly !== undefined && firstRecurringWeaknessPly !== null) {
        isFirstInGame = move.ply === firstRecurringWeaknessPly;
      } else if (gameMoves && gameMoves.length >= move.ply) {
        const userColorStr = normalizedUser === 'w' ? 'white' : 'black';
        for (let i = 0; i < move.ply - 1; i++) {
          const prev = gameMoves[i];
          if (
            prev.color === userColorStr &&
            (prev.classification === 'Mistake' || prev.classification === 'Blunder') &&
            mapSubThemeToWeaknessMotif(prev.mistakeAnnotation?.subTheme) === topMotif
          ) {
            isFirstInGame = false;
            break;
          }
        }
      }

      if (isFirstInGame) {
        const motifLabel = getWeaknessMotifLabel(topMotif, language);
        const motifTip = getWeaknessMotifTip(topMotif, language);
        const text = isAr
          ? pickMem(
              [
                `ملاحظة من سجلّك: ${motifLabel} هي أكثر خطأ يتكرر في مبارياتك — ${motifTip}`,
                `نمط متكرر في سجلّك: تتكرر أخطاء ${motifLabel} لديك أكثر من غيرها — ${motifTip}`,
                `تذكير من أرشيفك: ${motifLabel} تتصدر أخطاءك المتكررة — ${motifTip}`,
              ],
              'habit'
            )
          : pickMem(
              [
                `From your history: ${motifLabel} are your most frequent mistake — ${motifTip}`,
                `Recurring pattern in your games: ${motifLabel} top your error list — ${motifTip}`,
                `Personal habit alert: ${motifLabel} show up most often in your archive — ${motifTip}`,
              ],
              'habit'
            );
        return {
          kind: 'recurring_habit',
          text,
          count: playerProfile.topWeakness.count,
        };
      }
    }
  }

  // A / B / C: Opening Repertoire Memory on defining opening plies (ply 2..16, non-error)
  const isError =
    move.classification === 'Inaccuracy' ||
    move.classification === 'Mistake' ||
    move.classification === 'Blunder';
  if (!isError && isDefiningOpeningPly && resolvedOpening && move.ply >= 2 && move.ply <= 16) {
    const colorStats = playerProfile.byColor[normalizedUser];
    const famKey = normalizeOpeningFamilyKey(resolvedOpening.family.en);
    const famStats: OpeningPerformanceStats | undefined = famKey
      ? colorStats.byFamily[famKey]
      : undefined;
    const varStats: OpeningPerformanceStats | undefined =
      colorStats.byVariation[resolvedOpening.entryId] ??
      (eco ? colorStats.byEco[eco.trim().toUpperCase()] : undefined);

    // Helper: pick the most specific opening bucket meeting minCount, with matching label
    const pickMatchingBucket = (
      minCount: number,
      requireShare: number = 0
    ): { stats: OpeningPerformanceStats; label: string } | null => {
      if (
        varStats &&
        varStats.count >= minCount &&
        (requireShare === 0 || varStats.count / totalForColor >= requireShare)
      ) {
        return {
          stats: varStats,
          label: isAr ? resolvedOpening.name.ar : resolvedOpening.name.en,
        };
      }
      if (
        famStats &&
        famStats.count >= minCount &&
        (requireShare === 0 || famStats.count / totalForColor >= requireShare)
      ) {
        return {
          stats: famStats,
          label: isAr ? resolvedOpening.family.ar : resolvedOpening.family.en,
        };
      }
      return null;
    };

    if (perspective === 'user') {
      // A. Signature / Go-To Opening (count >= 5 AND >= 15% of color games)
      const sig = pickMatchingBucket(5, 0.15);
      if (sig) {
        const { stats, label } = sig;
        const c = stats.count;
        const wr = stats.winRate;

        if (wr >= 55) {
          const text = isAr
            ? pickMem(
                [
                  `سلاحك المعهود! لعبت ${label} ${formatArTimes(c)} بهذا اللون بنسبة فوز ${wr}%.`,
                  `ملعبك المفضّل! حقّقت نسبة فوز ${wr}% خلال ${formatArGames(c)} في ${label} بهذا اللون.`,
                  `ورقتك الرابحة المعتادة: ${formatArGames(c)} في ${label} بهذا اللون وبنسبة فوز قوية (${wr}%).`,
                ],
                'sig_strong'
              )
            : pickMem(
                [
                  `Your signature weapon! You've played ${label} ${c} times with this color (${wr}% win rate).`,
                  `Trusted favorite! You score a strong ${wr}% win rate across ${c} games in ${label} with this color.`,
                  `Your go-to comfort zone: ${c} games in ${label} with this color and a crisp ${wr}% win rate.`,
                ],
                'sig_strong'
              );
          return { kind: 'signature_opening_strong', text, count: c, winRate: wr };
        }

        if (wr >= 43) {
          const text = isAr
            ? pickMem(
                [
                  `اختيارك المعتاد (${formatArGames(c)} في ${label} بنسبة فوز ${wr}%) — مساحة مألوفة لك.`,
                  `أرضية مألوفة: لعبت ${label} ${formatArTimes(c)} بهذا اللون بنتائج متوازنة (${wr}% فوز).`,
                  `تعود إلى خيارك المألوف في ${label} (${formatArGames(c)}، نسبة فوز ${wr}%).`,
                ],
                'sig_balanced'
              )
            : pickMem(
                [
                  `A familiar favorite (${c} games in ${label}, ${wr}% win rate) — comfortable ground for you.`,
                  `Reliable staple: you've played ${label} ${c} times with this color at a balanced ${wr}% win rate.`,
                  `Back to familiar territory in ${label} — ${c} games played with a steady ${wr}% win rate.`,
                ],
                'sig_balanced'
              );
          return { kind: 'signature_opening_balanced', text, count: c, winRate: wr };
        }

        // Struggling (<= 42%)
        const text = isAr
          ? pickMem(
              [
                `تلعبه كثيراً (${formatArGames(c)} في ${label}) لكن نسبة الفوز ${wr}% فقط — يستحق مراجعة تفريعاته الحرجة.`,
                `خيار متكرر في أرشيفك (${formatArGames(c)} في ${label}) بنسبة فوز ${wr}% — فرصة ممتازة لتقوية خطوطه الرئيسية.`,
                `لعبت ${label} ${formatArTimes(c)} بهذا اللون (فوز ${wr}%) — مراجعة خططه الأساسية ستصنع فرقاً كبيراً.`,
              ],
              'sig_struggling'
            )
          : pickMem(
              [
                `You play ${label} often (${c} games) at a ${wr}% win rate — worth sharpening its critical lines.`,
                `Frequent choice (${c} games in ${label}) with a ${wr}% win rate — reviewing key plans here could pay off fast.`,
                `A regular in your repertoire (${c} games, ${wr}% win rate) — tightening your ${label} theory is high-value.`,
              ],
              'sig_struggling'
            );
        return { kind: 'signature_opening_struggling', text, count: c, winRate: wr };
      }

      // B. Rare / Fresh Experiment (total >= 15 AND family count <= 2)
      const familyCount = famStats?.count ?? 0;
      const isGenericRoot = famKey === 'open_game' || famKey === 'closed_game';
      if (totalForColor >= 15 && familyCount <= 2 && !isGenericRoot) {
        const label = isAr ? resolvedOpening.family.ar : resolvedOpening.family.en;
        const text = isAr
          ? pickMem(
              [
                `تغيير جريء عن المعتاد! نادراً ما تلعب ${label} بهذا اللون — خطوة رائعة لتوسيع ذخيرتك.`,
                `تجربة جديدة في ذخيرتك! لم تلعب ${label} سوى نادراً بهذا اللون — ممتاز للتنويع.`,
                `خروج منعش عن افتتاحاتك المعتادة: ${label} نادر الظهور في سجلّك بهذا اللون.`,
              ],
              'rare_exp'
            )
          : pickMem(
              [
                `A fresh departure from your usual repertoire! You rarely play ${label} with this color.`,
                `Nice experiment! ${label} is a rare choice in your games with this color — great for broadening your toolkit.`,
                `Stepping outside your usual lines: you seldom play ${label} with this color.`,
              ],
              'rare_exp'
            );
        return { kind: 'rare_experiment', text, count: familyCount };
      }
    }

    // C. Opponent's Familiar Territory (user has faced this opening >= 6 times with their color)
    if (perspective === 'opponent') {
      const oppMatch = pickMatchingBucket(6, 0);
      if (oppMatch) {
        const { stats, label } = oppMatch;
        const c = stats.count;
        const wr = stats.winRate;
        const text = isAr
          ? pickMem(
              [
                `واجهت ${label} ${formatArTimes(c)} سابقاً بنسبة فوز ${wr}%.`,
                `خصم في منطقة مألوفة لك: قابلت ${label} ${formatArTimes(c)} من قبل (نسبة فوزك ${wr}%).`,
                `من سجلّك أمام ${label}: ${formatArEncounters(c)} بنسبة فوز ${wr}%.`,
              ],
              'opp_familiar'
            )
          : pickMem(
              [
                `Familiar territory — you've faced ${label} ${c} times before (${wr}% win rate).`,
                `You've seen ${label} ${c} times with this color, scoring a ${wr}% win rate.`,
                `From your record against ${label}: ${c} games faced with a ${wr}% win rate.`,
              ],
              'opp_familiar'
            );
        return { kind: 'opponent_familiar', text, count: c, winRate: wr };
      }
    }
  }

  return undefined;
}

/**
 * Checks whether a strong move has a clear tactical/forcing continuation worth previewing.
 */
function hasClearContinuation(
  move: AnalyzedMove,
  moverCpAfter: number,
  moverMateAfter: number | null,
  replyPvUci: string[]
): boolean {
  const chessAfter = safeLoadChess(move.fenAfter);
  if (!chessAfter || chessAfter.isGameOver()) return false;

  // Forced mate sequence or decisive advantage
  if (moverMateAfter !== null && Math.abs(moverMateAfter) > 0) return true;

  // Check if stored reply PV has a forcing capture/check/promotion
  if (replyPvUci.length >= 2) {
    const sim = safeLoadChess(move.fenAfter);
    if (sim) {
      for (let i = 0; i < Math.min(replyPvUci.length, 4); i++) {
        const res = applyUciMove(sim, replyPvUci[i]);
        if (!res) break;
        if (res.captured || res.san.includes('+') || res.san.includes('#') || res.promotion) {
          return true;
        }
      }
    }
  }

  // Sharp/tactical played move (check, capture, promotion) or strong clear advantage
  if (
    move.moveKind === 'check' ||
    move.moveKind === 'capture' ||
    move.moveKind === 'promotion' ||
    Math.abs(moverCpAfter) >= 120
  ) {
    return true;
  }

  return false;
}

/**
 * Helper to resolve a legal SAN for a UCI move on a given FEN without hallucinating.
 */
function uciToSafeSan(fen: string, uci?: string): string | null {
  if (!uci || uci.length < 4) return null;
  const chess = safeLoadChess(fen);
  if (!chess) return null;
  const res = applyUciMove(chess, uci);
  return res ? res.san : null;
}

/**
 * Determines contextual Preview Mode action buttons for the selected move.
 */
export function getCoachPreviewActions(
  move: AnalyzedMove,
  userColor: CoachUserColorInput,
  language: AppLanguage,
  overrideReplyPvUci?: string[],
  overrideBestPvUci?: string[],
  evalPerspectiveColor?: PlayerColor
): CoachPreviewAction[] {
  const dict = COACH_I18N[language];
  const actions: CoachPreviewAction[] = [];

  const isError =
    move.classification === 'Inaccuracy' ||
    move.classification === 'Mistake' ||
    move.classification === 'Blunder';

  const normalizedUser = normalizeUserColorInput(userColor);
  const moverChessColor = toChessColor(move.color);
  const isOpponentMove = normalizedUser !== null && moverChessColor !== normalizedUser;

  const evalRefColor: PlayerColor =
    evalPerspectiveColor ??
    (normalizedUser === 'b' ? 'black' : 'white');
  const moverSign = move.color === evalRefColor ? 1 : -1;
  const moverCpAfter = move.cpAfter * moverSign;
  const moverMateAfter =
    move.mateAfter !== null && move.mateAfter !== undefined
      ? move.mateAfter * moverSign
      : null;

  const storedBestPv =
    overrideBestPvUci && overrideBestPvUci.length > 0
      ? overrideBestPvUci.slice(0, 6)
      : move.pvLineUci && move.pvLineUci.length > 0
      ? move.pvLineUci.slice(0, 6)
      : [];

  const storedReplyPv =
    overrideReplyPvUci && overrideReplyPvUci.length > 0
      ? overrideReplyPvUci.slice(0, 6)
      : move.replyPvLineUci && move.replyPvLineUci.length > 0
      ? move.replyPvLineUci.slice(0, 6)
      : [];

  const chessAfter = safeLoadChess(move.fenAfter);
  const isAfterGameOver = !chessAfter || chessAfter.isGameOver();

  if (isError) {
    if (!isAfterGameOver) {
      actions.push({
        kind: 'refutation',
        label: isOpponentMove ? dict.buttons.opponentPunish : dict.buttons.refutation,
        startFen: move.fenAfter,
        storedPvUci: storedReplyPv,
        needsOnDemandPv: storedReplyPv.length < 2,
      });
    }

    const bestDiffers = !move.bestMoveUci || move.bestMoveUci !== move.uci;
    if (bestDiffers) {
      actions.push({
        kind: 'bestMove',
        label: isOpponentMove ? dict.buttons.opponentBest : dict.buttons.bestMove,
        startFen: move.fenBefore,
        storedPvUci: storedBestPv,
        needsOnDemandPv: storedBestPv.length < 2,
      });
    }
  } else if (
    (move.classification === 'Great' ||
      move.classification === 'Best' ||
      move.classification === 'Excellent' ||
      move.classification === 'Good') &&
    !isAfterGameOver &&
    hasClearContinuation(move, moverCpAfter, moverMateAfter, storedReplyPv)
  ) {
    actions.push({
      kind: 'continuation',
      label: dict.buttons.continuation,
      startFen: move.fenAfter,
      storedPvUci: storedReplyPv,
      needsOnDemandPv: storedReplyPv.length < 2,
    });
  }

  return actions;
}

/**
 * Generates a concise (1–2 sentences max), mathematically verified, 100% localized
 * rule-based explanation tailored to the user's perspective (Your Move vs. Opponent's Move vs. Neutral PGN).
 */
export function evaluateMoveCoach(params: {
  move: AnalyzedMove;
  userColor: CoachUserColorInput;
  language: AppLanguage;
  evalPerspectiveColor?: PlayerColor;
  replyPvUci?: string[];
  bestPvUci?: string[];
  moveHistorySan?: string[];
  previousMove?: AnalyzedMove | null;
  gameMoves?: readonly AnalyzedMove[];
  openingName?: string;
  eco?: string;
  gameId?: string;
  playerProfile?: PlayerCoachProfile | null;
  firstRecurringWeaknessPly?: number | null;
  progressiveOpeningTimeline?: Map<number, ProgressiveOpeningTransition>;
}): MoveCoachResult {
  const {
    move,
    userColor,
    language,
    evalPerspectiveColor,
    moveHistorySan,
    previousMove,
    gameMoves,
    openingName,
    eco,
    gameId,
    playerProfile,
    firstRecurringWeaknessPly,
    progressiveOpeningTimeline,
  } = params;
  const dict = COACH_I18N[language];
  const isAr = language === 'ar';

  const moverColor = toChessColor(move.color);
  const enemyColor = oppositeColor(moverColor);
  const normalizedUser = normalizeUserColorInput(userColor);
  const isUserMove = normalizedUser !== null && moverColor === normalizedUser;
  const isOpponentMove = normalizedUser !== null && moverColor !== normalizedUser;
  const perspective: CoachPerspective = isUserMove
    ? 'user'
    : isOpponentMove
    ? 'opponent'
    : 'neutral';
  const actorLabel =
    perspective === 'user'
      ? dict.actorTags.user
      : perspective === 'opponent'
      ? dict.actorTags.opponent
      : null;

  const sideName = dict.sides[moverColor];
  const otherSideName = dict.sides[enemyColor];

  // AnalyzedMove stores cpBefore/cpAfter from game.userColor's perspective
  const evalRefColor: PlayerColor =
    evalPerspectiveColor ??
    (normalizedUser === 'b' ? 'black' : 'white');
  const moverSign = move.color === evalRefColor ? 1 : -1;

  const moverCpBefore = Number.isFinite(move.cpBefore) ? move.cpBefore * moverSign : 0;
  const moverCpAfter = Number.isFinite(move.cpAfter) ? move.cpAfter * moverSign : 0;
  const moverMateBefore =
    move.mateBefore !== null && move.mateBefore !== undefined && move.mateBefore !== 0
      ? move.mateBefore * moverSign
      : null;
  const moverMateAfter =
    move.mateAfter !== null && move.mateAfter !== undefined && move.mateAfter !== 0
      ? move.mateAfter * moverSign
      : null;

  const cpSwingAgainstMover = moverCpBefore - moverCpAfter; // positive = mover lost eval
  const cpSwingPawns = cpSwingAgainstMover / 100;

  const isError =
    move.classification === 'Inaccuracy' ||
    move.classification === 'Mistake' ||
    move.classification === 'Blunder';

  const sanPrefixToPly: string[] | undefined =
    gameMoves && gameMoves.length >= move.ply
      ? gameMoves.slice(0, move.ply).map((m) => m.san)
      : moveHistorySan && moveHistorySan.length === move.ply
      ? moveHistorySan
      : undefined;

  // Ensure in-book prefix plies (curated + Lichess 3,500+ DB, up to ply 20) display as Book for sound moves
  // NOTE: Dubious gambits flagged by Stockfish as Inaccuracy/Mistake/Blunder have `isError === true`,
  // so they ALWAYS keep the engine's honest warning badge instead of being masked as Book.
  let isBookInGamePrefix = move.classification === 'Book' || move.isTheory === true;
  if (
    !isBookInGamePrefix &&
    !isError &&
    !move.isForced &&
    move.ply >= 1 &&
    move.ply <= 20
  ) {
    if (gameMoves && gameMoves.length >= move.ply && move.ply <= 14) {
      const prefixSlice = gameMoves.slice(0, move.ply);
      const bookFlags = classifyBookPliesByPrefix(
        prefixSlice.map((m) => m.san),
        { fensAfter: prefixSlice.map((m) => m.fenAfter), maxPositionPly: 14 }
      );
      if (bookFlags[move.ply - 1] === true) {
        isBookInGamePrefix = true;
      }
    }
    if (!isBookInGamePrefix && sanPrefixToPly && sanPrefixToPly.length === move.ply) {
      if (getLichessOpeningsTrie().isPrefixInTree(sanPrefixToPly)) {
        isBookInGamePrefix = true;
      }
    }
  }

  const chessBefore = safeLoadChess(move.fenBefore);
  const chessAfter = safeLoadChess(move.fenAfter);
  const parsedPlayed = parseUci(move.uci);
  const legalMovesBeforeCount = chessBefore ? chessBefore.moves().length : null;
  const wasInCheckBefore = chessBefore ? chessBefore.inCheck() : false;

  const isStrictlyForcedMove =
    !isError &&
    (move.classification === 'Forced' ||
      move.isForced === true ||
      legalMovesBeforeCount === 1);

  const onlySoundGreatCheck =
    !isError &&
    !isStrictlyForcedMove &&
    !isBookInGamePrefix &&
    move.classification !== 'Book'
      ? detectOnlySoundGreatMove({
          fenBefore: move.fenBefore,
          playedUci: move.uci,
          classification: move.classification,
          isTheory: move.isTheory,
          isForced: move.isForced,
          moverColor,
          bestMoveUci: move.bestMoveUci,
          secondBestMoveUci: move.secondBestMoveUci,
          secondBestCp: move.secondBestCp,
          secondBestMate: move.secondBestMate,
          moverCpBefore,
          moverCpAfter,
          moverMateBefore,
          moverMateAfter,
          winLoss: move.winLoss,
          prevMoveUci: previousMove?.uci ?? null,
          prevMoveWasCapture:
            previousMove
              ? previousMove.moveKind === 'capture' || previousMove.san.includes('x')
              : undefined,
        })
      : {
          isForced: isStrictlyForcedMove,
          isOnlySoundGreat: false,
          reason: null,
          inCheck: wasInCheckBefore,
          legalMoveCount: legalMovesBeforeCount,
          cpGap: null,
        };

  const isOnlySoundGreatMove =
    !isError &&
    !isStrictlyForcedMove &&
    onlySoundGreatCheck.isOnlySoundGreat;

  // Detect "Missed Opportunity" badge when a Mistake/Blunder squandered a clear winning chance or forced mate
  const isMissedOpportunity =
    (move.classification === 'Mistake' || move.classification === 'Blunder') &&
    ((moverMateBefore !== null && moverMateBefore > 0 && (moverMateAfter === null || moverMateAfter <= 0)) ||
      (moverCpBefore >= 220 && moverCpAfter <= 90 && cpSwingAgainstMover >= 180));

  const rawMoveClassStr = String(move.classification || '').trim().toLowerCase();
  const safeClassification: MoveClassification =
    rawMoveClassStr === 'onlymove' ||
    rawMoveClassStr === 'only_move' ||
    rawMoveClassStr === 'only move'
      ? 'Great'
      : move.classification in dict.badges
      ? move.classification
      : 'Good';

  const badgeType: CoachBadgeType = isStrictlyForcedMove
    ? 'Forced'
    : isOnlySoundGreatMove
    ? 'Great'
    : isMissedOpportunity
    ? 'MissedOpportunity'
    : isBookInGamePrefix &&
      (safeClassification === 'Good' ||
        safeClassification === 'Excellent' ||
        safeClassification === 'Book')
    ? 'Book'
    : safeClassification;
  const badgeMeta = dict.badges[badgeType] ?? dict.badges.Good;

  const replyPv = (
    params.replyPvUci && params.replyPvUci.length > 0
      ? params.replyPvUci
      : move.replyPvLineUci && move.replyPvLineUci.length > 0
      ? move.replyPvLineUci
      : move.opponentBestResponseUci
      ? [move.opponentBestResponseUci]
      : []
  ).slice(0, 6);

  const bestPv = (
    params.bestPvUci && params.bestPvUci.length > 0
      ? params.bestPvUci
      : move.pvLineUci && move.pvLineUci.length > 0
      ? move.pvLineUci
      : move.bestMoveUci
      ? [move.bestMoveUci]
      : []
  ).slice(0, 6);

  const actions = getCoachPreviewActions(
    move,
    userColor,
    language,
    replyPv,
    bestPv,
    evalRefColor
  );

  const bestSan =
    move.bestMoveSan && move.bestMoveUci !== move.uci
      ? move.bestMoveSan
      : move.bestMoveUci && move.bestMoveUci !== move.uci
      ? uciToSafeSan(move.fenBefore, move.bestMoveUci) || undefined
      : undefined;

  const punishSan =
    move.opponentBestResponseSan ||
    (replyPv.length > 0 ? uciToSafeSan(move.fenAfter, replyPv[0]) || undefined : undefined);

  const bestHintSentence = bestSan
    ? isAr
      ? ` ${dict.bestAlternativePrefix} ${bestSan}.`
      : ` ${dict.bestAlternativePrefix} ${bestSan}.`
    : '';

  const opponentPunishSuffix = punishSan
    ? isAr
      ? ` — فرصة لك للمعاقبة عبر ${punishSan}.`
      : ` — a chance for you to punish with ${punishSan}.`
    : isAr
    ? ' — فرصة لك للمعاقبة.'
    : ' — a chance for you to punish.';

  const pickCopy = (copy: {
    userAr: string;
    userEn: string;
    opponentAr: string;
    opponentEn: string;
    neutralAr: string;
    neutralEn: string;
  }): string => {
    if (perspective === 'user') return isAr ? copy.userAr : copy.userEn;
    if (perspective === 'opponent') return isAr ? copy.opponentAr : copy.opponentEn;
    return isAr ? copy.neutralAr : copy.neutralEn;
  };

  const pickGameVaried = <T,>(variants: readonly T[], salt: string): T => {
    if (!gameId) return variants[0];
    return variants[hashCoachSeed(gameId, move.ply, move.san, salt) % variants.length];
  };

  const buildResult = (
    reasonCategory: CoachReasonCategory,
    explanation: string,
    openingInsight?: CoachOpeningInsight,
    memoryContext?: {
      resolvedOpening?: ResolvedOpeningKnowledge | null;
      isDefiningOpeningPly?: boolean;
    }
  ): MoveCoachResult => {
    const personalMemory = resolveCoachPersonalMemory({
      move,
      normalizedUser,
      perspective,
      language,
      reasonCategory,
      gameId,
      eco,
      resolvedOpening: memoryContext?.resolvedOpening,
      isDefiningOpeningPly: memoryContext?.isDefiningOpeningPly,
      playerProfile,
      gameMoves,
      firstRecurringWeaknessPly,
    });
    return {
      badgeType,
      badgeLabel: badgeMeta.label,
      badgeSymbol: badgeMeta.symbol,
      perspective,
      actorLabel,
      reasonCategory,
      explanation: explanation.trim(),
      ...(openingInsight ? { openingInsight } : {}),
      ...(personalMemory ? { personalMemory } : {}),
      actions,
    };
  };

  // =========================================================================
  // PRIORITY 1: Checkmate & Mate Threats
  // =========================================================================
  if ((chessAfter && chessAfter.isCheckmate()) || move.san.endsWith('#')) {
    return buildResult(
      'checkmate_delivered',
      pickCopy({
        userAr: 'أحسنت — كش مات حاسم تنهي به المباراة فوراً.',
        userEn: 'Well played — decisive checkmate that wins the game immediately.',
        opponentAr: 'نفّذ الخصم كش مات حاسماً يُنهي المباراة فوراً.',
        opponentEn: 'Your opponent delivered a decisive checkmate ending the game immediately.',
        neutralAr: `نفّذ ${sideName} كش مات حاسماً يُنهي المباراة فوراً.`,
        neutralEn: `${sideName} delivers a decisive checkmate that ends the game immediately.`,
      })
    );
  }

  if (
    moverMateAfter !== null &&
    moverMateAfter > 0 &&
    !isError &&
    !isStrictlyForcedMove &&
    !(isOnlySoundGreatMove && wasInCheckBefore)
  ) {
    const arN = formatMoveCountAr(moverMateAfter);
    const enN = formatMoveCountEn(moverMateAfter);
    return buildResult(
      'forces_mate',
      pickCopy({
        userAr: `نقلة حاسمة تفرض بها كش مات في ${arN}.`,
        userEn: `Forcing move that lets you deliver checkmate in ${enN}.`,
        opponentAr: `نقلة حاسمة من الخصم تفرض كش مات في ${arN} ضد ملكك.`,
        opponentEn: `Forcing move by your opponent setting up checkmate in ${enN}.`,
        neutralAr: `نقلة حاسمة من ${sideName} تفرض كش مات في ${arN}.`,
        neutralEn: `Forcing move by ${sideName} that delivers checkmate in ${enN}.`,
      })
    );
  }

  // =========================================================================
  // PRIORITY 1.1: Strictly Forced Move (1 Legal Move) & Great Only Sound Move
  // Handled BEFORE tactical/positional/narrative praise so forced & only-sound
  // king/check escapes NEVER receive exaggerated offensive phrasing like "killer move".
  // =========================================================================
  if (badgeType === 'Forced') {
    return buildResult(
      'forced',
      pickCopy({
        userAr: 'النقلة القانونية الوحيدة المتاحة في هذا الموقف.',
        userEn: 'The only legal move in this position.',
        opponentAr: 'النقلة القانونية الوحيدة المتاحة للخصم في هذا الموقف.',
        opponentEn: "Your opponent's only legal move in this position.",
        neutralAr: `النقلة القانونية الوحيدة المتاحة لـ${sideName} في هذا الموقف.`,
        neutralEn: `The only legal move available for ${sideName} in this position.`,
      })
    );
  }

  if (
    badgeType === 'Great' &&
    !move.greatMoveSpecial &&
    (onlySoundGreatCheck.reason === 'check_escape_only_sound' ||
      onlySoundGreatCheck.reason === 'defensive_only_sound' ||
      wasInCheckBefore)
  ) {
    const isPreservingAdvantage =
      moverCpAfter >= 120 || (moverMateAfter !== null && moverMateAfter > 0);

    if (onlySoundGreatCheck.reason === 'check_escape_only_sound' || wasInCheckBefore) {
      return buildResult(
        'great_only_move',
        isPreservingAdvantage
          ? pickCopy({
              userAr:
                'نقلة رائعة — النقلة الوحيدة السليمة التي تحافظ على التفوق وأمان ملكك عند الخروج من الكش، بينما تؤدي البدائل الأخرى إلى تراجع حاد.',
              userEn:
                'Great move — the only sound check escape that preserves your advantage and king safety, while alternatives drop sharply.',
              opponentAr:
                'نقلة رائعة من الخصم — النقلة الوحيدة السليمة للخروج من الكش والحفاظ على تفوقه وأمان ملكه.',
              opponentEn:
                'Great move by your opponent — the only sound check escape preserving their advantage and king safety.',
              neutralAr: `نقلة رائعة من ${sideName} — النقلة الوحيدة السليمة للخروج من الكش والحفاظ على التفوق وأمان الملك.`,
              neutralEn: `Great move by ${sideName} — the only sound check escape preserving the advantage and king safety.`,
            })
          : pickCopy({
              userAr:
                'نقلة رائعة — النقلة الوحيدة السليمة للخروج من الكش؛ تحافظ على توازن الموقف وأمان ملكك بينما تسقط البدائل الأخرى.',
              userEn:
                'Great move — the only sound check escape, keeping your king safe and holding the balance while every alternative collapses.',
              opponentAr:
                'نقلة رائعة من الخصم — النقلة الوحيدة السليمة للخروج من الكش والحفاظ على أمان ملكه وتوازن الموقف.',
              opponentEn:
                'Great move by your opponent — the only sound check escape to keep their king safe and hold the position.',
              neutralAr: `نقلة رائعة من ${sideName} — النقلة الوحيدة السليمة للخروج من الكش والحفاظ على أمان الملك وتوازن الموقف.`,
              neutralEn: `Great move by ${sideName} — the only sound check escape keeping the king safe and holding the evaluation.`,
            })
      );
    }

    return buildResult(
      'great_only_move',
      isPreservingAdvantage
        ? pickCopy({
            userAr:
              'نقلة رائعة — النقلة الوحيدة السليمة التي تحافظ على التفوق وأمان ملكك في هذا الموقف الحرج، بينما تتراجع البدائل الأخرى بشدة.',
            userEn:
              'Great move — the only sound move in a critical position, preserving your advantage and king safety while alternatives drop sharply.',
            opponentAr:
              'نقلة رائعة من الخصم — النقلة الوحيدة السليمة التي تحافظ على تفوقه وأمان ملكه في هذه اللحظة الحرجة.',
            opponentEn:
              'Great move by your opponent — the only sound resource preserving their advantage and king safety.',
            neutralAr: `نقلة رائعة من ${sideName} — النقلة الوحيدة السليمة التي تحافظ على التفوق وأمان الملك.`,
            neutralEn: `Great move by ${sideName} — the only sound move preserving the advantage and king safety.`,
          })
        : pickCopy({
            userAr:
              'نقلة رائعة — النقلة الوحيدة السليمة في هذا الموقف الحرج؛ تحافظ على توازن الموقف وأمان ملكك بينما تؤدي البدائل الأخرى إلى تراجع حاد.',
            userEn:
              'Great move — the only sound resource in a critical position, keeping your king safe and holding the evaluation while alternatives drop sharply.',
            opponentAr:
              'نقلة رائعة من الخصم — النقلة الوحيدة السليمة للحفاظ على أمان ملكه وتماسك موقفه في هذه اللحظة الحرجة.',
            opponentEn:
              'Great move by your opponent — the only sound resource to keep their king safe and hold the position.',
            neutralAr: `نقلة رائعة من ${sideName} — النقلة الوحيدة السليمة للحفاظ على أمان الملك وتوازن الموقف.`,
            neutralEn: `Great move by ${sideName} — the only sound move keeping the king safe and holding the balance.`,
          })
    );
  }

  if (
    isError &&
    moverMateBefore !== null &&
    moverMateBefore > 0 &&
    (moverMateAfter === null || moverMateAfter <= 0)
  ) {
    const arN = formatMoveCountAr(moverMateBefore);
    const enN = formatMoveCountEn(moverMateBefore);
    return buildResult(
      'missed_mate',
      pickCopy({
        userAr: `فوّتَّ كش مات إجبارياً في ${arN} كان متاحاً في الموقف.${bestHintSentence}`,
        userEn: `You missed a forced checkmate in ${enN} that was available.${bestHintSentence}`,
        opponentAr: `فوّت الخصم كش مات إجبارياً في ${arN} ومنحك فرصة للعودة إلى المباراة.${bestHintSentence}`,
        opponentEn: `Your opponent missed a forced checkmate in ${enN}, giving you a lifeline.${bestHintSentence}`,
        neutralAr: `فوّت ${sideName} كش مات إجبارياً في ${arN} كان متاحاً في الموقف.${bestHintSentence}`,
        neutralEn: `${sideName} missed a forced checkmate in ${enN} that was available.${bestHintSentence}`,
      })
    );
  }

  if (
    isError &&
    moverMateAfter !== null &&
    moverMateAfter < 0 &&
    !(
      moverMateBefore !== null &&
      moverMateBefore < 0 &&
      Math.abs(moverMateBefore) <= Math.abs(moverMateAfter)
    )
  ) {
    const arN = formatMoveCountAr(moverMateAfter);
    const enN = formatMoveCountEn(moverMateAfter);
    return buildResult(
      'allows_mate',
      pickCopy({
        userAr: `تسمح نقلتك للخصم بفرض كش مات في ${arN}.${bestHintSentence}`,
        userEn: `Your move allows your opponent a forced checkmate in ${enN}.${bestHintSentence}`,
        opponentAr: `أخطأ الخصم وسمح لك بفرض كش مات في ${arN}${punishSan ? ` بدءاً بـ ${punishSan}.` : '!'}`,
        opponentEn: `Your opponent blundered and allowed you a forced checkmate in ${enN}${punishSan ? ` starting with ${punishSan}.` : '!'}`,
        neutralAr: `تسمح نقلة ${sideName} لـ${otherSideName} بفرض كش مات في ${arN}.${bestHintSentence}`,
        neutralEn: `${sideName}'s move allows ${otherSideName} a forced checkmate in ${enN}.${bestHintSentence}`,
      })
    );
  }

  // =========================================================================
  // PRIORITY 1.5 (Plies 1..18): Named Dubious Gambits & Speculative Traps
  // Runs strictly BEFORE Hanging Piece / Material Loss so intentional gambits
  // like 1. d4 e5 (Englund Gambit), Stafford, Latvian, Albin, Alien Gambit, etc.
  // are recognized by name + ECO AND refuted accurately instead of called
  // "accidental hanging pawns", while keeping the engine's warning badge & Preview buttons.
  // =========================================================================
  if (isError && move.ply >= 1 && move.ply <= 18) {
    const lichessMatch =
      sanPrefixToPly && sanPrefixToPly.length === move.ply
        ? getLichessOpeningsTrie().lookupExactAtMoves(sanPrefixToPly)
        : null;
    const curatedMatch = lookupOpeningKnowledgeByFen(move.fenAfter);

    let candidateOpening: ResolvedOpeningKnowledge | null = null;
    if (curatedMatch) {
      candidateOpening = lichessMatch
        ? { ...curatedMatch, eco: lichessMatch.eco }
        : curatedMatch;
    } else if (lichessMatch) {
      candidateOpening = interpretLichessOpeningEntry({
        match: lichessMatch,
        fenBefore: move.fenBefore,
        fenAfter: move.fenAfter,
        san: move.san,
        uci: move.uci,
        gameId,
      });
    }

    if (candidateOpening) {
      const traits = inspectOpeningMoveBoardTraits({
        fenBefore: move.fenBefore,
        fenAfter: move.fenAfter,
        san: move.san,
        uci: move.uci,
      });

      if (
        isNamedDubiousGambitOrTrap({
          openingNameEn: candidateOpening.name.en,
          style: candidateOpening.style,
          traits,
          cpSwingPawns,
          moverCpAfter,
        })
      ) {
        // Ensure style pill reflects Gambit & Initiative when offering material or named as a gambit/trap
        const gambitResolved: ResolvedOpeningKnowledge =
          candidateOpening.style === 'gambit' ||
          !(
            traits.offersUndefendedPieceOrPawn ||
            /\b(gambit|countergambit|trap)\b/i.test(candidateOpening.name.en)
          )
            ? candidateOpening
            : { ...candidateOpening, style: 'gambit' };

        const gambitInsight = buildCoachOpeningInsight({
          resolved: gambitResolved,
          normalizedUser,
          moverColor,
          language,
          isBranchTransition: true,
        });

        const gambitCommentary = buildDubiousGambitCommentary({
          opening: gambitResolved,
          eco: lichessMatch?.eco ?? gambitResolved.eco ?? eco,
          traits,
          perspective,
          moverSideName: sideName,
          language,
          punishSan,
          bestSan,
          gameId,
          ply: move.ply,
          san: move.san,
        });

        return buildResult('dubious_gambit', gambitCommentary, gambitInsight, {
          resolvedOpening: gambitResolved,
          isDefiningOpeningPly: true,
        });
      }
    }
  }

  // =========================================================================
  // PRIORITY 2: Material Loss / Gain (Horizon-Safe PV + Mandatory Eval Cross-Check)
  // =========================================================================
  if (isError && chessAfter && chessBefore) {
    // 2A. Check opponent's immediate reply capture (Hanging Piece / Exchange Loss / Unequal Trade)
    const evalConfirmsPiece = cpSwingPawns >= 2.0;
    const evalConfirmsPawn = cpSwingPawns >= 0.8;

    if (replyPv.length > 0) {
      const sim = simulateHorizonSafeMaterialDelta(
        move.fenAfter,
        replyPv,
        moverColor,
        6
      );
      const materialLoss = -sim.netMaterialDelta; // positive = mover loses material

      // Verify hanging piece on first reply capture
      const undefCheck = isPieceUndefendedAgainstCapture(move.fenAfter, replyPv[0]);
      if (undefCheck && undefCheck.isUndefended) {
        const pieceVal = PIECE_VALUES[undefCheck.capturedPiece];
        const evalConfirmed =
          (pieceVal >= 3 && evalConfirmsPiece && materialLoss >= 2) ||
          (pieceVal === 1 && evalConfirmsPawn && materialLoss >= 1);

        if (evalConfirmed) {
          const pieceName = dict.pieces[undefCheck.capturedPiece];
          return buildResult(
            'hanging_piece',
            pickCopy({
              userAr: `تركت نقلتك ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية.${bestHintSentence}`,
              userEn: `Your move leaves ${pieceName.definite} on ${undefCheck.targetSquare} undefended.${bestHintSentence}`,
              opponentAr: `أخطأ الخصم وترك ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية${opponentPunishSuffix}`,
              opponentEn: `Your opponent blundered, leaving ${pieceName.definite} on ${undefCheck.targetSquare} undefended${opponentPunishSuffix}`,
              neutralAr: `ترك ${sideName} ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية.${bestHintSentence}`,
              neutralEn: `${sideName} leaves ${pieceName.definite} on ${undefCheck.targetSquare} undefended.${bestHintSentence}`,
            })
          );
        }
      }

      // Check Exchange Loss (rook lost for a minor piece, net loss = 2, eval >= 2.0)
      const lostRook = sim.lostOwnPieces.includes('r');
      const wonMinor =
        sim.capturedEnemyPieces.includes('n') || sim.capturedEnemyPieces.includes('b');
      if (lostRook && wonMinor && materialLoss === 2 && evalConfirmsPiece) {
        return buildResult(
          'exchange_loss',
          pickCopy({
            userAr: `تؤدي نقلتك إلى خسارة الفرق (الرخ مقابل قطعة خفيفة).${bestHintSentence}`,
            userEn: `Your move loses the exchange (a rook for a minor piece).${bestHintSentence}`,
            opponentAr: `أخطأ الخصم وسمح لك بكسب الفرق (رخ مقابل قطعة خفيفة)${opponentPunishSuffix}`,
            opponentEn: `Your opponent slipped and lets you win the exchange (a rook for a minor piece)${opponentPunishSuffix}`,
            neutralAr: `تؤدي نقلة ${sideName} إلى خسارة الفرق (الرخ مقابل قطعة خفيفة).${bestHintSentence}`,
            neutralEn: `${sideName}'s move loses the exchange (a rook for a minor piece).${bestHintSentence}`,
          })
        );
      }

      // Check Unequal Trade / Net Material Loss confirmed by Stockfish eval
      if (
        (materialLoss >= 2 && evalConfirmsPiece) ||
        (materialLoss === 1 && evalConfirmsPawn && move.moveKind === 'capture')
      ) {
        if (move.moveKind === 'capture') {
          return buildResult(
            'unequal_trade',
            pickCopy({
              userAr: `تبادل غير متكافئ ينتهي بخسارة مادية واضحة لصالح الخصم.${bestHintSentence}`,
              userEn: `An unequal trade that leaves you down clear material.${bestHintSentence}`,
              opponentAr: `أخطأ الخصم في التبادل وسمح لك بكسب مادي واضح${opponentPunishSuffix}`,
              opponentEn: `Your opponent miscalculated the trade, giving you a clear material gain${opponentPunishSuffix}`,
              neutralAr: `تبادل غير متكافئ من ${sideName} ينتهي بخسارة مادية لصالح ${otherSideName}.${bestHintSentence}`,
              neutralEn: `An unequal trade by ${sideName} resulting in a clear material loss to ${otherSideName}.${bestHintSentence}`,
            })
          );
        }
        if (sim.firstCapturePiece && sim.firstCaptureSquare) {
          const pieceName = dict.pieces[sim.firstCapturePiece];
          return buildResult(
            'hanging_piece',
            pickCopy({
              userAr: `تخسر نقلتك ${pieceName.definite} في ${sim.firstCaptureSquare} بعد رد الخصم الدقيق.${bestHintSentence}`,
              userEn: `Your move loses ${pieceName.definite} on ${sim.firstCaptureSquare} to your opponent's best reply.${bestHintSentence}`,
              opponentAr: `أخطأ الخصم وترك ${pieceName.definite} في ${sim.firstCaptureSquare} عرضة للخسارة${opponentPunishSuffix}`,
              opponentEn: `Your opponent blundered, losing ${pieceName.definite} on ${sim.firstCaptureSquare}${opponentPunishSuffix}`,
              neutralAr: `تخسر نقلة ${sideName} ${pieceName.definite} في ${sim.firstCaptureSquare} بعد رد ${otherSideName} الدقيق.${bestHintSentence}`,
              neutralEn: `${sideName}'s move loses ${pieceName.definite} on ${sim.firstCaptureSquare} to ${otherSideName}'s best reply.${bestHintSentence}`,
            })
          );
        }
      }
    } else if (evalConfirmsPiece) {
      // Fallback for cached games without stored reply PV: check if opponent can immediately capture an undefended minor/major piece
      const legalCaptures = chessAfter
        .moves({ verbose: true })
        .filter((m) => m.captured && PIECE_VALUES[m.captured] >= 3)
        .sort((a, b) => PIECE_VALUES[b.captured!] - PIECE_VALUES[a.captured!]);

      for (const cap of legalCaptures) {
        const capUci = `${cap.from}${cap.to}${cap.promotion || ''}`;
        const undefCheck = isPieceUndefendedAgainstCapture(move.fenAfter, capUci);
        if (undefCheck && undefCheck.isUndefended) {
          const pieceName = dict.pieces[undefCheck.capturedPiece];
          const fallbackPunishSuffix = isAr
            ? ` — فرصة لك للمعاقبة عبر ${cap.san}.`
            : ` — a chance for you to punish with ${cap.san}.`;
          return buildResult(
            'hanging_piece',
            pickCopy({
              userAr: `تركت نقلتك ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية.${bestHintSentence}`,
              userEn: `Your move leaves ${pieceName.definite} on ${undefCheck.targetSquare} undefended.${bestHintSentence}`,
              opponentAr: `أخطأ الخصم وترك ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية${fallbackPunishSuffix}`,
              opponentEn: `Your opponent blundered, leaving ${pieceName.definite} on ${undefCheck.targetSquare} undefended${fallbackPunishSuffix}`,
              neutralAr: `ترك ${sideName} ${pieceName.definite} في ${undefCheck.targetSquare} دون حماية.${bestHintSentence}`,
              neutralEn: `${sideName} leaves ${pieceName.definite} on ${undefCheck.targetSquare} undefended.${bestHintSentence}`,
            })
          );
        }
      }
    }

    // 2B. Check Missed Free Piece (bestMove on fenBefore captured an undefended opponent piece)
    if (bestPv.length > 0 && bestPv[0] !== move.uci) {
      const missedUndef = isPieceUndefendedAgainstCapture(move.fenBefore, bestPv[0]);
      if (missedUndef && missedUndef.isUndefended) {
        const pieceVal = PIECE_VALUES[missedUndef.capturedPiece];
        const bestSim = simulateHorizonSafeMaterialDelta(
          move.fenBefore,
          bestPv,
          moverColor,
          6
        );
        const evalConfirmed =
          (pieceVal >= 3 && cpSwingPawns >= 2.0 && bestSim.netMaterialDelta >= 2) ||
          (pieceVal === 1 && cpSwingPawns >= 0.8 && bestSim.netMaterialDelta >= 1);

        if (evalConfirmed) {
          const pieceName = dict.pieces[missedUndef.capturedPiece];
          const moveMentionAr = bestSan ? ` عبر ${bestSan}` : '';
          const moveMentionEn = bestSan ? ` with ${bestSan}` : '';
          return buildResult(
            'missed_free_piece',
            pickCopy({
              userAr: `فوّتَّ قطعة مجانية بأسر ${pieceName.definite} في ${missedUndef.targetSquare} كانت متاحة${moveMentionAr}.`,
              userEn: `You missed a free ${pieceName.base} on ${missedUndef.targetSquare}${moveMentionEn}.`,
              opponentAr: `فوّت الخصم أسر ${pieceName.definite} غير المحمي في ${missedUndef.targetSquare}${moveMentionAr} — فرصتُك لتأمينه الآن.`,
              opponentEn: `Your opponent missed capturing your undefended ${pieceName.base} on ${missedUndef.targetSquare}${moveMentionEn}.`,
              neutralAr: `فوّت ${sideName} أسر ${pieceName.definite} غير المحمي في ${missedUndef.targetSquare}${moveMentionAr}.`,
              neutralEn: `${sideName} missed capturing the free ${pieceName.base} on ${missedUndef.targetSquare}${moveMentionEn}.`,
            })
          );
        }
      }
    }
  }

  // Pre-resolve progressive opening branch transition for plies 1..24 (O(1) when timeline is precomputed)
  const isMajorError =
    move.classification === 'Mistake' || move.classification === 'Blunder';
  let progressiveTransition: ProgressiveOpeningTransition | undefined;
  if (move.ply <= 24 && !isMajorError) {
    if (progressiveOpeningTimeline) {
      progressiveTransition = progressiveOpeningTimeline.get(move.ply);
    } else if (gameMoves && gameMoves.length >= move.ply) {
      progressiveTransition = buildProgressiveOpeningTimeline({
        moves: gameMoves,
        openingName,
        gameId,
        maxPly: 24,
      }).get(move.ply);
    } else {
      const directHit = lookupOpeningKnowledgeByFen(move.fenAfter);
      if (directHit) {
        progressiveTransition = {
          ply: move.ply,
          opening: directHit,
          source: 'curated',
          previousEntryId: null,
          previousLevel: 0,
        };
      } else if (sanPrefixToPly && sanPrefixToPly.length === move.ply) {
        const directLichess = getLichessOpeningsTrie().lookupExactAtMoves(sanPrefixToPly);
        if (directLichess) {
          progressiveTransition = {
            ply: move.ply,
            opening: interpretLichessOpeningEntry({
              match: directLichess,
              fenBefore: move.fenBefore,
              fenAfter: move.fenAfter,
              san: move.san,
              uci: move.uci,
              gameId,
            }),
            source: 'lichess_db',
            previousEntryId: null,
            previousLevel: 0,
          };
        }
      }
    }
  }
  const hasActiveBranchTransition = Boolean(
    progressiveTransition &&
      !isMajorError &&
      (progressiveTransition.opening.level >= 2 || !isError)
  );

  // Material Gain for non-error capture / forcing move (confirmed by eval & horizon-safe settlement)
  // Do not let generic material_gain swallow a defining Level 2/3 opening capture (e.g. 3.exd5, 2...dxc4 QGA, 4.Bxc6).
  if (
    !isError &&
    !hasActiveBranchTransition &&
    move.moveKind === 'capture' &&
    chessBefore &&
    chessAfter &&
    parsedPlayed
  ) {
    const capturedTarget = chessBefore.get(parsedPlayed.to);
    if (capturedTarget && capturedTarget.color === enemyColor) {
      const capVal = PIECE_VALUES[capturedTarget.type];
      const beforeBal = computeMaterialBalance(chessBefore, moverColor);
      const afterBal = computeMaterialBalance(chessAfter, moverColor);
      const immediateGain = afterBal - beforeBal;
      const settledReply =
        replyPv.length > 0
          ? simulateHorizonSafeMaterialDelta(move.fenAfter, replyPv, moverColor, 6)
          : { netMaterialDelta: 0 };
      const netGain = immediateGain + settledReply.netMaterialDelta;

      const evalConfirmsGain =
        (netGain >= 2 && moverCpAfter >= 180) ||
        (netGain === 1 && capVal === 1 && moverCpAfter >= 80 && moverCpAfter - moverCpBefore >= -25);

      if (evalConfirmsGain && netGain >= 1) {
        const pieceName = dict.pieces[capturedTarget.type];
        return buildResult(
          'material_gain',
          pickCopy({
            userAr: `أحسنت — أسر دقيق تكسب به ${pieceName.definite} في ${parsedPlayed.to} وتعزز أفضليتك المادية.`,
            userEn: `Accurate capture winning ${pieceName.definite} on ${parsedPlayed.to} for a clean material gain.`,
            opponentAr: `كسب الخصم ${pieceName.definite} في ${parsedPlayed.to} ليعزز أفضليته المادية.`,
            opponentEn: `Your opponent captured ${pieceName.definite} on ${parsedPlayed.to} for a clean material gain.`,
            neutralAr: `كسب ${sideName} ${pieceName.definite} في ${parsedPlayed.to} لتعزيز الأفضلية المادية.`,
            neutralEn: `${sideName} wins ${pieceName.definite} on ${parsedPlayed.to} for a clean material gain.`,
          })
        );
      }
    }
  }

  // =========================================================================
  // PRIORITY 3: Programmatically Verified Tactical Motifs ONLY
  // =========================================================================
  if (chessAfter && parsedPlayed) {
    // 3A. Double Check / Discovered Check (only for non-blunders so we don't praise a blundered check)
    if (!isError && chessAfter.inCheck()) {
      let enemyKingSq: Square | null = null;
      for (const row of chessAfter.board()) {
        for (const cell of row) {
          if (cell && cell.color === enemyColor && cell.type === 'k') {
            enemyKingSq = cell.square;
          }
        }
      }
      if (enemyKingSq) {
        const kingAttackers = getAttackingSquaresOn(chessAfter, enemyKingSq, moverColor);
        if (kingAttackers.length >= 2) {
          return buildResult(
            'double_check',
            pickCopy({
              userAr: 'كش مزدوج قوي يُجبر ملك الخصم على التحرك ويمنحك مبادرة حاسمة.',
              userEn: 'Powerful double check forcing your opponent\'s king to move and giving you the initiative.',
              opponentAr: 'وجّه الخصم كشاً مزدوجاً قوياً يُجبر ملكك على التحرك.',
              opponentEn: 'Your opponent delivered a powerful double check forcing your king to move.',
              neutralAr: `وجّه ${sideName} كشاً مزدوجاً قوياً يُجبر ملك ${otherSideName} على التحرك.`,
              neutralEn: `${sideName} delivers a powerful double check forcing ${otherSideName}'s king to move.`,
            })
          );
        }
        if (kingAttackers.length === 1 && kingAttackers[0] !== parsedPlayed.to) {
          return buildResult(
            'discovered_check',
            pickCopy({
              userAr: 'كش بالكشف دقيق تفتح به خط الهجوم على ملك الخصم مع كسب زمن تكتيكي.',
              userEn: 'Sharp discovered check opening a line against your opponent\'s king with tempo.',
              opponentAr: 'نفّذ الخصم كشاً بالكشف دقيقاً يفتح الهجوم على ملكك.',
              opponentEn: 'Your opponent found a sharp discovered check against your king.',
              neutralAr: `نفّذ ${sideName} كشاً بالكشف دقيقاً يفتح خط الهجوم مع كسب زمن تكتيكي.`,
              neutralEn: `${sideName} plays a sharp discovered check opening a line against the king.`,
            })
          );
        }
      }
    }

    // 3B. Verified Fork played by mover (non-error)
    if (!isError) {
      const forkCheck = detectVerifiedFork(chessAfter, parsedPlayed.to, moverColor);
      if (forkCheck.isFork) {
        const forker = chessAfter.get(parsedPlayed.to);
        const forkerName = forker ? dict.pieces[forker.type] : dict.pieces.n;
        const t1 = forkCheck.targets[0];
        const t2 = forkCheck.targets[1];
        const t1Name = dict.pieces[t1.piece];
        const t2Name = dict.pieces[t2.piece];
        return buildResult(
          'fork_played',
          pickCopy({
            userAr: `شوكة تكتيكية قوية بـ${forkerName.definite} من ${parsedPlayed.to} تهاجم بها ${t1Name.definite} و${t2Name.definite} معاً.`,
            userEn: `Strong tactical fork with your ${forkerName.base} on ${parsedPlayed.to}, attacking ${t1Name.definite} and ${t2Name.definite} simultaneously.`,
            opponentAr: `نفّذ الخصم شوكة تكتيكية بـ${forkerName.definite} من ${parsedPlayed.to} تهاجم ${t1Name.definite} و${t2Name.definite} في وقت واحد.`,
            opponentEn: `Your opponent played a tactical fork with ${forkerName.definite} on ${parsedPlayed.to}, attacking your ${t1Name.base} and ${t2Name.base} simultaneously.`,
            neutralAr: `نفّذ ${sideName} شوكة تكتيكية بـ${forkerName.definite} من ${parsedPlayed.to} تهاجم ${t1Name.definite} و${t2Name.definite} في وقت واحد.`,
            neutralEn: `${sideName} plays a tactical fork with ${forkerName.definite} on ${parsedPlayed.to}, attacking ${t1Name.definite} and ${t2Name.definite} simultaneously.`,
          })
        );
      }
    }

    // 3B-1. Progressive 3-Level Opening Branch Intelligence (Curated 129 + Lichess 3,500+ DB + ECO safety net)
    // Placed BEFORE tactical pin and ALL generic positional detectors so defining branch moves
    // (3.e5, 3.exd5, 3...Bf5, 3...c5, 4.h4, 5...a6, etc.) are never swallowed by generic comments.
    if (move.ply <= 24 && !isMajorError) {
      const personalityMatch = !isError
        ? matchOpeningPersonality({
            moveHistorySan,
            ply: move.ply,
            perspective,
            language,
          })
        : null;

      if (hasActiveBranchTransition && progressiveTransition) {
        const matchedOpening = progressiveTransition.opening;
        const insight = buildCoachOpeningInsight({
          resolved: matchedOpening,
          normalizedUser,
          moverColor,
          language,
          isBranchTransition: true,
        });
        const baseIdea = matchedOpening.moveIdea[language];
        const varName = matchedOpening.name[language];
        const styleLbl = insight.styleLabel;
        const isDeeperStep =
          progressiveTransition.previousLevel > 0 &&
          matchedOpening.level >= progressiveTransition.previousLevel;

        // Cross-game anti-repetition: rotate natural opening phrasings seeded by gameId + ply + san
        let explanation: string;
        if (
          progressiveTransition.source === 'eco_auto' ||
          progressiveTransition.source === 'lichess_db'
        ) {
          explanation = pickGameVaried(
            perspective === 'opponent'
              ? isAr
                ? [
                    `اتّجه الخصم نحو ${baseIdea}`,
                    `اختار الخصم ${baseIdea}`,
                    `ينتقل الخصم إلى مسار ${baseIdea}`,
                  ]
                : [
                    `Your opponent enters ${baseIdea}`,
                    `Your opponent opts for ${baseIdea}`,
                    `Your opponent steers into ${baseIdea}`,
                  ]
              : isAr
              ? [
                  baseIdea,
                  `مسار نظري مميز: ${baseIdea}`,
                  `توجيه افتتاحي واضح نحو ${baseIdea}`,
                ]
              : [
                  baseIdea,
                  `Distinct theoretical track: ${baseIdea}`,
                  `Clear opening direction into ${baseIdea}`,
                ],
            progressiveTransition.source === 'lichess_db' ? 'lichess_sub' : 'eco_sub'
          );
        } else if (personalityMatch) {
          const pText = personalityMatch.explanation;
          explanation = pickGameVaried(
            isAr
              ? [
                  pText,
                  `${varName} (${styleLbl}): ${baseIdea}`,
                  perspective === 'opponent'
                    ? `اختار الخصم مسار ${varName} — ${baseIdea}`
                    : `توجيه افتتاحي واضح نحو ${varName} — ${baseIdea}`,
                  perspective === 'opponent'
                    ? `يدفعك الخصم إلى أجواء ${varName} (${styleLbl}). ${baseIdea}`
                    : `تضع المباراة على سكة ${varName} (${styleLbl}): ${baseIdea}`,
                ]
              : [
                  pText,
                  `${varName} (${styleLbl}): ${baseIdea}`,
                  perspective === 'opponent'
                    ? `Your opponent steers into ${varName} — ${baseIdea}`
                    : `Clear opening direction toward ${varName} — ${baseIdea}`,
                  perspective === 'opponent'
                    ? `Your opponent invites a ${styleLbl.toLowerCase()} battle in ${varName}. ${baseIdea}`
                    : `Steering the game into ${varName} (${styleLbl}): ${baseIdea}`,
                ],
            'opening_intro'
          );
        } else if (isDeeperStep) {
          explanation = pickGameVaried(
            perspective === 'opponent'
              ? isAr
                ? [
                    `يدخل الخصم في ${varName}: ${baseIdea}`,
                    `يتعمّق الخصم نحو ${varName} (${styleLbl}) — ${baseIdea}`,
                    `يحدّد الخصم المسار بـ ${varName}: ${baseIdea}`,
                    `ينقل الخصم الصراع إلى ${varName} (${styleLbl}). ${baseIdea}`,
                  ]
                : [
                    `Your opponent branches into ${varName}: ${baseIdea}`,
                    `Your opponent deepens the line into ${varName} (${styleLbl}) — ${baseIdea}`,
                    `Your opponent commits to ${varName}: ${baseIdea}`,
                    `Your opponent steers deeper into ${varName} (${styleLbl}). ${baseIdea}`,
                  ]
              : isAr
              ? [
                  baseIdea,
                  `تنتقل المباراة إلى ${varName} (${styleLbl}): ${baseIdea}`,
                  `تحديد دقيق لتفريع ${varName} — ${baseIdea}`,
                  `تتعمّق في طابع ${styleLbl} عبر ${varName}: ${baseIdea}`,
                ]
              : [
                  baseIdea,
                  `Branching into ${varName} (${styleLbl}): ${baseIdea}`,
                  `Sharpening the line into ${varName} — ${baseIdea}`,
                  `Stepping deeper into a ${styleLbl.toLowerCase()} fight with ${varName}: ${baseIdea}`,
                ],
            'opening_intro'
          );
        } else {
          explanation = pickGameVaried(
            perspective === 'opponent'
              ? isAr
                ? [
                    `دخل الخصم في ${varName}: ${baseIdea}`,
                    `وجّه الخصم المباراة نحو ${varName} (${styleLbl}) — ${baseIdea}`,
                    `اختار الخصم ${varName}: ${baseIdea}`,
                    `ينتقل الخصم إلى أجواء ${varName} (${styleLbl}). ${baseIdea}`,
                  ]
                : [
                    `Your opponent steers into ${varName}: ${baseIdea}`,
                    `Your opponent guides the game into ${varName} (${styleLbl}) — ${baseIdea}`,
                    `Your opponent opts for ${varName}: ${baseIdea}`,
                    `Your opponent sets up a ${styleLbl.toLowerCase()} battle in ${varName}. ${baseIdea}`,
                  ]
              : isAr
              ? [
                  baseIdea,
                  `${varName} (${styleLbl}): ${baseIdea}`,
                  `اختيار واضح لتفريع ${varName} — ${baseIdea}`,
                  `تُدخل الرقعة في طابع ${styleLbl} مع ${varName}: ${baseIdea}`,
                ]
              : [
                  baseIdea,
                  `${varName} (${styleLbl}): ${baseIdea}`,
                  `Direct route into ${varName} — ${baseIdea}`,
                  `Steering into a ${styleLbl.toLowerCase()} struggle with ${varName}: ${baseIdea}`,
                ],
            'opening_intro'
          );
        }

        return buildResult('opening_personality', explanation, insight, {
          resolvedOpening: matchedOpening,
          isDefiningOpeningPly: true,
        });
      }

      if (personalityMatch) {
        return buildResult('opening_personality', personalityMatch.explanation);
      }
    }

    // 3B-2. Verified Tactical Pin (Bishop / Rook / Queen pinning enemy piece to King or higher-value piece)
    if (!isError) {
      const pinCheck = detectVerifiedPin(chessAfter, parsedPlayed.to, moverColor);
      if (
        pinCheck.isPin &&
        pinCheck.pinnerPiece &&
        pinCheck.pinnedPiece &&
        pinCheck.pinnedSquare &&
        pinCheck.shieldedPiece &&
        pinCheck.shieldedSquare
      ) {
        const pinnerName = dict.pieces[pinCheck.pinnerPiece];
        const pinnedName = dict.pieces[pinCheck.pinnedPiece];
        const shieldedName = dict.pieces[pinCheck.shieldedPiece];
        const pinSq = parsedPlayed.to;
        const pSq = pinCheck.pinnedSquare;
        const sSq = pinCheck.shieldedSquare;

        if (pinCheck.isAbsolute) {
          return buildResult(
            'tactical_pin',
            pickCopy({
              userAr: `ربط تكتيكي مزعج بـ${pinnerName.definite} من ${pinSq} يُشلّ حركة ${pinnedName.definite} في ${pSq} أمام الملك في ${sSq}.`,
              userEn: `Sharp absolute pin with your ${pinnerName.base} on ${pinSq}, immobilizing the ${pinnedName.base} on ${pSq} against the king on ${sSq}.`,
              opponentAr: `فرض الخصم ربطاً تكتيكياً بـ${pinnerName.definite} من ${pinSq} يقيّد ${pinnedName.definite} في ${pSq} أمام ملكك في ${sSq}.`,
              opponentEn: `Your opponent established an absolute pin from ${pinSq}, freezing your ${pinnedName.base} on ${pSq} in front of your king.`,
              neutralAr: `ربط تكتيكي بـ${pinnerName.definite} من ${pinSq} يقيّد ${pinnedName.definite} في ${pSq} أمام الملك في ${sSq}.`,
              neutralEn: `${sideName} establishes an absolute pin from ${pinSq}, pinning the ${pinnedName.base} on ${pSq} to the king on ${sSq}.`,
            })
          );
        }

        return buildResult(
          'tactical_pin',
          pickCopy({
            userAr: `ربط تكتيكي ذكي بـ${pinnerName.definite} من ${pinSq} يقيّد ${pinnedName.definite} في ${pSq} أمام ${shieldedName.definite} في ${sSq}.`,
            userEn: `Clever tactical pin with your ${pinnerName.base} on ${pinSq}, pinning the ${pinnedName.base} on ${pSq} against the ${shieldedName.base} on ${sSq}.`,
            opponentAr: `فرض الخصم ربطاً تكتيكياً من ${pinSq} يقيّد ${pinnedName.definite} في ${pSq} أمام ${shieldedName.definite} في ${sSq}.`,
            opponentEn: `Your opponent sets up a tactical pin from ${pinSq}, tying your ${pinnedName.base} on ${pSq} to your ${shieldedName.base} on ${sSq}.`,
            neutralAr: `ربط تكتيكي من ${pinSq} يقيّد ${pinnedName.definite} في ${pSq} أمام ${shieldedName.definite} في ${sSq}.`,
            neutralEn: `${sideName} creates a tactical pin from ${pinSq}, pinning the ${pinnedName.base} on ${pSq} to the ${shieldedName.base} on ${sSq}.`,
          })
        );
      }
    }

    // 3C. Error allows opponent's immediate reply to deliver a Verified Fork (confirmed by eval swing >= 2.0)
    if (isError && replyPv.length > 0 && cpSwingPawns >= 2.0) {
      const replyClone = safeLoadChess(move.fenAfter);
      const parsedReply = parseUci(replyPv[0]);
      if (replyClone && parsedReply) {
        const appliedReply = applyUciMove(replyClone, replyPv[0]);
        if (appliedReply) {
          const oppFork = detectVerifiedFork(replyClone, parsedReply.to, enemyColor);
          if (oppFork.isFork) {
            const forker = replyClone.get(parsedReply.to);
            const forkerName = forker ? dict.pieces[forker.type] : dict.pieces.n;
            return buildResult(
              'allows_fork',
              pickCopy({
                userAr: `تسمح نقلتك بشوكة تكتيكية للخصم بـ${forkerName.definite} في ${parsedReply.to}.${bestHintSentence}`,
                userEn: `Your move allows your opponent a tactical fork with ${forkerName.definite} on ${parsedReply.to}.${bestHintSentence}`,
                opponentAr: `أخطأ الخصم وسمح لك بشوكة تكتيكية بـ${forkerName.definite} في ${parsedReply.to}${opponentPunishSuffix}`,
                opponentEn: `Your opponent blundered, allowing you a tactical fork with ${forkerName.definite} on ${parsedReply.to}${opponentPunishSuffix}`,
                neutralAr: `تسمح نقلة ${sideName} بشوكة تكتيكية لـ${otherSideName} بـ${forkerName.definite} في ${parsedReply.to}.${bestHintSentence}`,
                neutralEn: `${sideName}'s move allows ${otherSideName} a tactical fork with ${forkerName.definite} on ${parsedReply.to}.${bestHintSentence}`,
              })
            );
          }
        }
      }
    }

    // 3D. Pawn Promotion (non-error)
    if (!isError && (move.moveKind === 'promotion' || Boolean(parsedPlayed.promotion))) {
      const promoPiece = parsedPlayed.promotion || 'q';
      const promoName = dict.pieces[promoPiece];
      return buildResult(
        'pawn_promotion',
        pickCopy({
          userAr: `ترقية ناجحة لبيدقك إلى ${promoName.base} في ${parsedPlayed.to} لفرض أفضلية حاسمة.`,
          userEn: `Successful promotion of your pawn to a ${promoName.base} on ${parsedPlayed.to}, securing a decisive edge.`,
          opponentAr: `نجح الخصم في ترقية بيدقه إلى ${promoName.base} في ${parsedPlayed.to} ليفرض أفضلية حاسمة.`,
          opponentEn: `Your opponent promoted a pawn to a ${promoName.base} on ${parsedPlayed.to}, gaining a decisive edge.`,
          neutralAr: `نجح ${sideName} في ترقية بيدقه إلى ${promoName.base} في ${parsedPlayed.to}.`,
          neutralEn: `${sideName} promotes a pawn to a ${promoName.base} on ${parsedPlayed.to}.`,
        })
      );
    }

    // 3E. Passed Pawn created/advanced in middlegame or endgame (strictly verified)
    if (
      !isError &&
      move.phase !== 'opening' &&
      move.pieceInvolved === 'p' &&
      chessBefore
    ) {
      const isPassedNow = isPassedPawnOnBoard(chessAfter, parsedPlayed.to, moverColor);
      if (isPassedNow) {
        const wasPassedBefore = isPassedPawnOnBoard(
          chessBefore,
          parsedPlayed.from,
          moverColor
        );
        const destRank = parseInt(parsedPlayed.to[1], 10);
        const isAdvanced =
          (moverColor === 'w' && destRank >= 5) ||
          (moverColor === 'b' && destRank <= 4);

        if (!wasPassedBefore || isAdvanced) {
          return buildResult(
            'passed_pawn',
            pickCopy({
              userAr: `تقدم مهم تصنع به بيدقاً سالكاً خطيراً في ${parsedPlayed.to} دون بيادق معادية تعترض طريقه.`,
              userEn: `Important advance establishing a dangerous passed pawn on ${parsedPlayed.to} with no opposing pawns ahead.`,
              opponentAr: `دفع الخصم بيدقاً سالكاً خطيراً إلى ${parsedPlayed.to} يحتاج منك إلى إيقافه سريعاً.`,
              opponentEn: `Your opponent created an active passed pawn on ${parsedPlayed.to} that needs immediate attention.`,
              neutralAr: `صنع ${sideName} بيدقاً سالكاً خطيراً في ${parsedPlayed.to} دون بيادق معادية أمامه.`,
              neutralEn: `${sideName} establishes a dangerous passed pawn on ${parsedPlayed.to} with no opposing pawns ahead.`,
            })
          );
        }
      }
    }
  }

  // =========================================================================
  // PRIORITY 4: Opening Theory, First Out-of-Book Callout & Verified Structure Bridges
  // =========================================================================
  // 4.0 First Move Out of Opening Theory (plies 2–16, after Priority 1–3 tactical/mate checks)
  const outOfBookDeparture = detectFirstOutOfBookDeparture({
    move,
    gameMoves,
    openingName,
  });
  if (outOfBookDeparture) {
    const depVar = outOfBookDeparture.variation;
    const varNameAr = depVar.name.ar;
    const varNameEn = depVar.name.en;
    const depInsight = buildCoachOpeningInsight({
      resolved: depVar,
      normalizedUser,
      moverColor,
      language,
    });

    if (isError) {
      return buildResult(
        'out_of_book',
        pickGameVaried(
          [
            pickCopy({
              userAr: `أول خروج عن نظرية ${varNameAr} — خطأ مبكر يمنح الخصم المبادرة.${bestHintSentence}`,
              userEn: `First move out of ${varNameEn} theory — an early inaccuracy that concedes the initiative.${bestHintSentence}`,
              opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} — خطأ مبكر يمنحك المبادرة${opponentPunishSuffix}`,
              opponentEn: `Your opponent's first move out of ${varNameEn} theory — an early inaccuracy handing you the initiative${opponentPunishSuffix}`,
              neutralAr: `أول خروج عن نظرية ${varNameAr} — خطأ مبكر يمنح ${otherSideName} المبادرة.${bestHintSentence}`,
              neutralEn: `First move out of ${varNameEn} theory — an early inaccuracy conceding the initiative to ${otherSideName}.${bestHintSentence}`,
            }),
            pickCopy({
              userAr: `أول خروج عن نظرية ${varNameAr} لم يكن دقيقاً، مما يسلّم المبادرة مبكراً للخصم.${bestHintSentence}`,
              userEn: `First move out of ${varNameEn} theory misses the mark, handing over early initiative.${bestHintSentence}`,
              opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} جاء غير دقيق ويمنحك فرصة مبكرة للضغط${opponentPunishSuffix}`,
              opponentEn: `Your opponent's first move out of ${varNameEn} theory is imprecise, giving you an early edge${opponentPunishSuffix}`,
              neutralAr: `أول خروج عن نظرية ${varNameAr} يفقد بعض الدقة ويمنح ${otherSideName} أفضلية مبكرة.${bestHintSentence}`,
              neutralEn: `First move out of ${varNameEn} theory slips slightly, letting ${otherSideName} seize early initiative.${bestHintSentence}`,
            }),
            pickCopy({
              userAr: `أول خروج عن نظرية ${varNameAr} — ابتعاد مبكر غير مثالي يسمح للخصم بالسيطرة على الإيقاع.${bestHintSentence}`,
              userEn: `First move out of ${varNameEn} theory — an early misstep letting your opponent dictate the pace.${bestHintSentence}`,
              opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} — تعثّر مبكر يفتح لك باب المبادرة${opponentPunishSuffix}`,
              opponentEn: `Your opponent's first move out of ${varNameEn} theory stumbles early, letting you take charge${opponentPunishSuffix}`,
              neutralAr: `أول خروج عن نظرية ${varNameAr} — ابتعاد مبكر يمنح ${otherSideName} زمام المبادرة.${bestHintSentence}`,
              neutralEn: `First move out of ${varNameEn} theory gives ${otherSideName} an early opening to take the initiative.${bestHintSentence}`,
            }),
          ],
          'oob_err'
        ),
        depInsight
      );
    }

    return buildResult(
      'out_of_book',
      pickGameVaried(
        [
          pickCopy({
            userAr: `أول خروج عن نظرية ${varNameAr} — نقلة جانبية صالحة للعب تُخرج خصمك من تحضيره النظري.`,
            userEn: `First move out of ${varNameEn} theory — a solid playable sideline steering the game into fresh territory.`,
            opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} — نقلة جانبية معقولة تبتعد عن المسار النظري المعتاد.`,
            opponentEn: `Your opponent's first move out of ${varNameEn} theory — a playable sideline departing from main theory.`,
            neutralAr: `أول خروج عن نظرية ${varNameAr} — نقلة جانبية صالحة للعب تفتح معركة خارج النظرية المعتادة.`,
            neutralEn: `First move out of ${varNameEn} theory — a playable sideline taking the game out of main book.`,
          }),
          pickCopy({
            userAr: `أول خروج عن نظرية ${varNameAr} — فكرة عملية متماسكة تنقل المباراة إلى تفكير حر بعيداً عن الحفظ.`,
            userEn: `First move out of ${varNameEn} theory — a practical sideline shifting the battle onto original ground.`,
            opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} — اختيار جانبي مقبول يبدأ معركة حرة خارج الكتاب.`,
            opponentEn: `Your opponent's first move out of ${varNameEn} theory — a sensible deviation taking both sides out of book.`,
            neutralAr: `أول خروج عن نظرية ${varNameAr} — خيار عملي يخرج بالمباراة إلى مساحة إبداعية جديدة.`,
            neutralEn: `First move out of ${varNameEn} theory — a sound deviation moving the contest into unscripted territory.`,
          }),
          pickCopy({
            userAr: `أول خروج عن نظرية ${varNameAr} — خط جانبي مرن يحافظ على توازن الموقف ويفاجئ خصمك.`,
            userEn: `First move out of ${varNameEn} theory — a flexible sideline keeping balance while testing your opponent's understanding.`,
            opponentAr: `أول خروج للخصم عن نظرية ${varNameAr} — محاولة جانبية متماسكة للخروج من الخطوط المحفوظة.`,
            opponentEn: `Your opponent's first move out of ${varNameEn} theory — a playable attempt to sidestep main-line prep.`,
            neutralAr: `أول خروج عن نظرية ${varNameAr} — تفريع جانبي متوازن ينهي مرحلة النظرية المحفوظة.`,
            neutralEn: `First move out of ${varNameEn} theory — a balanced sideline ending the pure book phase.`,
          }),
        ],
        'oob_ok'
      ),
      depInsight
    );
  }

  if (!isError) {
    if (isBookInGamePrefix) {
      // Attach the deepest recognized opening branch reached so far for intermediate book plies
      // (Defining sub-variation & ECO auto-announcements already fired cleanly in Priority 3B-1)
      const fensUpToHere = gameMoves
        ? gameMoves.slice(0, move.ply).map((m) => m.fenAfter)
        : [move.fenAfter];
      const deepestParent = findDeepestKnownOpeningUpToPly(fensUpToHere, move.ply);
      const deepestLichess =
        sanPrefixToPly && sanPrefixToPly.length > 0
          ? getLichessOpeningsTrie().lookupDeepestPrefix(sanPrefixToPly)
          : null;
      const ecoInferred = inferOpeningFromEcoName(openingName, move.ply);

      const lichessResolved = deepestLichess
        ? interpretLichessOpeningEntry({
            match: deepestLichess,
            fenBefore: move.fenBefore,
            fenAfter: move.fenAfter,
            san: move.san,
            uci: move.uci,
            gameId,
          })
        : null;

      // Pick whichever is deeper between curated and Lichess 3,500+ DB (preferring curated on ties)
      const chosenResolved =
        deepestParent && lichessResolved
          ? lichessResolved.plyDepth > deepestParent.matchedPly &&
            lichessResolved.level >= deepestParent.match.level
            ? lichessResolved
            : deepestParent.match
          : deepestParent?.match ?? lichessResolved ?? ecoInferred;

      const bookInsight = chosenResolved
        ? buildCoachOpeningInsight({
            resolved: chosenResolved,
            normalizedUser,
            moverColor,
            language,
            isBranchTransition: false,
          })
        : undefined;

      return buildResult(
        'book',
        pickGameVaried(
          [
            pickCopy({
              userAr: 'نقلة افتتاحية نظرية سليمة تلتزم بها بالمبادئ المعروفة في هذا التفريع.',
              userEn: 'Standard opening theory move following well-established principles.',
              opponentAr: 'نقلة افتتاحية نظرية معروفة من الخصم ضمن هذا التفريع.',
              opponentEn: 'Standard opening theory move by your opponent in this line.',
              neutralAr: `نقلة افتتاحية نظرية سليمة من ${sideName} ضمن المبادئ المعروفة.`,
              neutralEn: `Standard opening theory move by ${sideName} following established principles.`,
            }),
            pickCopy({
              userAr: 'تواصل اللعب بدقة داخل المسار النظري المعتمد لهذا الافتتاح.',
              userEn: 'Staying right on track along well-tested opening theory.',
              opponentAr: 'يلتزم الخصم بالمسار النظري المعتاد في هذه المرحلة من الافتتاح.',
              opponentEn: 'Your opponent stays faithfully within main-line opening theory.',
              neutralAr: `نقلة معتمدة من ${sideName} تواكب النظرية المعروفة لهذا الخط.`,
              neutralEn: `${sideName} follows a well-established theoretical continuation.`,
            }),
            pickCopy({
              userAr: 'خيار نظري موثوق يحافظ على انسجام قطعك وبنيتك الافتتاحية.',
              userEn: 'A reliable book move keeping your pieces and structure well coordinated.',
              opponentAr: 'نقلة كتابية تقليدية من الخصم تُبقي الموقف داخل النظرية المعروفة.',
              opponentEn: 'A classic book choice by your opponent keeping the game in known theory.',
              neutralAr: `خيار كتابي متماسك من ${sideName} يدعم تطور الافتتاح بانتظام.`,
              neutralEn: `A clean book move by ${sideName} maintaining opening harmony.`,
            }),
            pickCopy({
              userAr: 'خطوة نظرية كلاسيكية تُمهّد لخطط منتصف المباراة بسلاسة.',
              userEn: 'Classic book continuation paving the way toward standard middlegame plans.',
              opponentAr: 'استمرار نظري معروف من الخصم يمهّد لخططه في منتصف المباراة.',
              opponentEn: 'Known theoretical move by your opponent preparing standard middlegame ideas.',
              neutralAr: `استمرار نظري معروف من ${sideName} يمهّد لخطط منتصف المباراة.`,
              neutralEn: `Principled book continuation by ${sideName} setting up typical middlegame plans.`,
            }),
          ],
          'book_std'
        ),
        bookInsight
      );
    }

    if (move.classification === 'Forced') {
      return buildResult(
        'forced',
        pickCopy({
          userAr: 'النقلة القانونية الوحيدة المتاحة لك في هذا الموقف.',
          userEn: 'Your only legal move available in this position.',
          opponentAr: 'النقلة القانونية الوحيدة المتاحة للخصم في هذا الموقف.',
          opponentEn: 'Your opponent\'s only legal move available in this position.',
          neutralAr: `النقلة القانونية الوحيدة المتاحة لـ${sideName} في هذا الموقف.`,
          neutralEn: `The only legal move available for ${sideName} in this position.`,
        })
      );
    }

    // 4.05 Verified Middlegame Structure Bridges (Maróczy Bind, IQP, Opposite-Side Castling Pawn Storm)
    if (chessBefore && chessAfter && parsedPlayed) {
      if (detectMaroczyBind(chessBefore, chessAfter, parsedPlayed.to, moverColor)) {
        return buildResult(
          'maroczy_bind',
          pickCopy({
            userAr: 'طوق ماروتسي (Maróczy Bind)! بيدقاك في c4 وe4 يفرضان قبضة حديدية على مربع d5 ويقيّدان لعب الأسود المضاد.',
            userEn: 'Maróczy Bind established! Your pawns on c4 and e4 clamp down on d5 and sharply restrict Black’s counterplay.',
            opponentAr: 'أقام الخصم طوق ماروتسي (c4 وe4) للهيمنة على مربع d5 وتقييد مساحتك؛ ابحث عن تقويضه بـ b5 أو f5.',
            opponentEn: 'Your opponent sets up the Maróczy Bind (c4 and e4), clamping down on d5 to squeeze your counterplay.',
            neutralAr: 'طوق ماروتسي (c4 وe4): قبضة استراتيجية محكمة على مربع d5 تقيّد حرية الأسود في الدفاع الصقلي.',
            neutralEn: 'Maróczy Bind (c4 and e4): a classic structural clamp on d5 restricting Black’s Sicilian counterplay.',
          })
        );
      }

      if (move.ply >= 6) {
        const iqpEvent = detectIsolatedQueensPawn(chessBefore, chessAfter, moverColor);
        if (iqpEvent) {
          const sq = iqpEvent.square;
          if (iqpEvent.kind === 'inflicted') {
            return buildResult(
              'isolated_queens_pawn',
              pickCopy({
                userAr: `تفرض على الخصم بيدق وزير معزول (IQP) في ${sq} بلا دعم على عمودي c وe — هدف استراتيجي ممتاز للنهاية.`,
                userEn: `You saddle your opponent with an Isolated Queen's Pawn (IQP) on ${sq} — a prime long-term target to blockade and attack.`,
                opponentAr: `فرض الخصم عليك بيدق وزير معزول (IQP) في ${sq}؛ عوّضه بنشاط القطع وتجنّب التبديلات المبسّطة.`,
                opponentEn: `Your opponent inflicts an Isolated Queen's Pawn (IQP) on ${sq}; compensate with active piece play.`,
                neutralAr: `تشكّل بيدق وزير معزول (IQP) في ${sq} دون دعم على عمودي c وe؛ صراع بين نشاط القطع وضعف البنية.`,
                neutralEn: `An Isolated Queen's Pawn (IQP) appears on ${sq} with no c- or e-file support — dynamic piece play vs. a static target.`,
              })
            );
          }
          return buildResult(
            'isolated_queens_pawn',
            pickCopy({
              userAr: `تقبل ببيدق وزير معزول (IQP) في ${sq} مقابل خطوط مفتوحة ونشاط هجومي قوي لقطعك في وسط المباراة.`,
              userEn: `You accept an Isolated Queen's Pawn (IQP) on ${sq} in exchange for open lines and dynamic middlegame piece activity.`,
              opponentAr: `قبل الخصم ببيدق وزير معزول (IQP) في ${sq}؛ سارع بحصار المربع أمامه وتبادل القطع لاستغلاله لاحقاً.`,
              opponentEn: `Your opponent accepts an Isolated Queen's Pawn (IQP) on ${sq} — aim to blockade it and trade into a favorable endgame.`,
              neutralAr: `تشكّل بيدق وزير معزول (IQP) لـ${sideName} في ${sq} يمنح مساحة ونشاطاً مقابل هدف هيكلي في النهاية.`,
              neutralEn: `${sideName} accepts an Isolated Queen's Pawn (IQP) on ${sq}, trading long-term structure for dynamic piece activity.`,
            })
          );
        }
      }

      const pawnStorm = detectOppositeSideCastlingPawnStorm(
        chessAfter,
        parsedPlayed.to,
        moverColor
      );
      if (pawnStorm) {
        return buildResult(
          'opposite_side_castling_storm',
          pickCopy({
            userAr: `عاصفة بيادق على الأجنحة المتعاكسة! اندفاع بيدقك إلى ${pawnStorm.square} يفتح الخطوط مباشرة أمام ملك الخصم المبيّت.`,
            userEn: `Opposite-side castling pawn storm! Pushing ${pawnStorm.square} charges straight toward the enemy king to pry open attacking lines.`,
            opponentAr: `أطلق الخصم عاصفة بيادق نحو ملكك المبيّت عبر ${pawnStorm.square} — سارع بهجوم مضاد حاسم على الجناح المقابل!`,
            opponentEn: `Your opponent launches an opposite-side castling pawn storm with ${pawnStorm.square} — race to counterattack on the other wing!`,
            neutralAr: `عاصفة بيادق حادة على الأجنحة المتعاكسة (${pawnStorm.square}) تستهدف فتح الخطوط أمام الملك المبيّت.`,
            neutralEn: `Opposite-side castling pawn storm (${pawnStorm.square}) racing to tear open lines against the enemy king.`,
          })
        );
      }
    }

    if (move.moveKind === 'castling') {
      return buildResult(
        'castling',
        pickGameVaried(
          [
            pickCopy({
              userAr: 'أحسنت — تبييت ممتاز لتأمين ملكك وإدخال الرخ في اللعب.',
              userEn: 'Great castling to secure your king and activate your rook.',
              opponentAr: 'تبييت سليم من الخصم لتأمين ملكه وإدخال الرخ في اللعب.',
              opponentEn: 'Solid castling by your opponent to secure their king and activate the rook.',
              neutralAr: `تبييت سليم من ${sideName} لتأمين الملك وإدخال الرخ في اللعب.`,
              neutralEn: `Solid castling by ${sideName} to secure the king and activate the rook.`,
            }),
            pickCopy({
              userAr: 'خطوة أمان مثالية: تبييت في التوقيت المناسب يحصّن ملكك ويربط الرخين.',
              userEn: 'Timely castling — tucking your king into safety while connecting your rooks.',
              opponentAr: 'أكمل الخصم التبييت ليحصّن ملكه ويُدخل رخه نحو الوسط.',
              opponentEn: 'Your opponent castles into safety and brings their rook toward the center.',
              neutralAr: `تبييت في وقته من ${sideName} يؤمّن الملك ويُدخل الرخ إلى المعركة.`,
              neutralEn: `Timely castling by ${sideName}, safeguarding the king and activating the rook.`,
            }),
            pickCopy({
              userAr: 'تبييت عملي يبعد ملكك عن قلب الصراع ويجهّز رَخّك للعمل.',
              userEn: 'Practical castling, clearing your king from the center and mobilizing the rook.',
              opponentAr: 'يؤمّن الخصم ملكه بالتبييت تمهيداً للانتقال نحو منتصف المباراة.',
              opponentEn: 'Your opponent shelters their king with castling as the middlegame begins.',
              neutralAr: `يؤمّن ${sideName} الملك بالتبييت مع تنشيط فوري للرخ.`,
              neutralEn: `${sideName} secures king safety via castling while activating the rook.`,
            }),
          ],
          'castling'
        )
      );
    }

    // 4.1 Natural Recapture vs. Voluntary Trade (non-error captures not already classified as net material_gain)
    if (move.moveKind === 'capture' && parsedPlayed && chessBefore) {
      const prevParsed = previousMove ? parseUci(previousMove.uci) : null;
      const isNaturalRecapture =
        Boolean(previousMove) &&
        previousMove!.moveKind === 'capture' &&
        prevParsed !== null &&
        prevParsed.to === parsedPlayed.to;

      if (isNaturalRecapture) {
        const sq = parsedPlayed.to;
        return buildResult(
          'natural_recapture',
          pickGameVaried(
            [
              pickCopy({
                userAr: `استعادة طبيعية للمادة في ${sq} تعيد التوازن إلى الرقعة وتحافظ على تماسك موقفك.`,
                userEn: `Natural recapture on ${sq}, restoring material balance and keeping your structure intact.`,
                opponentAr: `استعاد الخصم المادة بشكل طبيعي في ${sq} ليعيد التوازن إلى الرقعة.`,
                opponentEn: `Your opponent makes a natural recapture on ${sq}, restoring material equality.`,
                neutralAr: `استعادة طبيعية للمادة من ${sideName} في ${sq} تعيد التوازن إلى الرقعة.`,
                neutralEn: `Natural recapture by ${sideName} on ${sq}, restoring material balance.`,
              }),
              pickCopy({
                userAr: `التقاط متبادل سليم في ${sq} يبقي التوازن المادي مستقرّاً دون تنازلات.`,
                userEn: `Clean recapture on ${sq}, keeping material level and preserving harmony.`,
                opponentAr: `أعاد الخصم التوازن المادي بالتقاط طبيعي على مربع ${sq}.`,
                opponentEn: `Your opponent recaptures cleanly on ${sq} to keep material even.`,
                neutralAr: `إعادة التقاط متزنة من ${sideName} على ${sq} تحفظ التوازن.`,
                neutralEn: `Straightforward recapture by ${sideName} on ${sq}, maintaining balance.`,
              }),
              pickCopy({
                userAr: `تصفية طبيعية في ${sq} تستعيد بها القطعة وتبقي موقفك منظماً.`,
                userEn: `Routine recapture on ${sq}, winning back the piece while staying well organized.`,
                opponentAr: `تصفية طبيعية من الخصم في ${sq} لاستعادة المادة.`,
                opponentEn: `Routine recapture by your opponent on ${sq} to restore material.`,
                neutralAr: `استعادة سريعة للمادة من ${sideName} في ${sq}.`,
                neutralEn: `Expected recapture by ${sideName} on ${sq}, keeping things level.`,
              }),
            ],
            'recap'
          )
        );
      }

      // Voluntary equal-value piece trade / simplification
      const capturedPiece = chessBefore.get(parsedPlayed.to);
      const movedPieceBefore = chessBefore.get(parsedPlayed.from);
      if (capturedPiece && movedPieceBefore) {
        const capVal = PIECE_VALUES[capturedPiece.type];
        const movVal = PIECE_VALUES[movedPieceBefore.type];
        const aheadInMaterial = computeMaterialBalance(chessBefore, moverColor) >= 2;
        if (move.phase === 'endgame' && aheadInMaterial) {
          return buildResult(
            'endgame_simplification',
            pickCopy({
              userAr: 'تبسيط عملي وموفق يقرّبك من حسم أفضليتك المادية في النهاية.',
              userEn: 'Practical simplification converting your material advantage cleanly in the endgame.',
              opponentAr: 'اختار الخصم تبسيط الموقف لتحويل أفضليته المادية في النهاية.',
              opponentEn: 'Your opponent simplified the position to convert their material advantage in the endgame.',
              neutralAr: `تبسيط عملي من ${sideName} لتحويل الأفضلية المادية في النهاية.`,
              neutralEn: `Practical simplification by ${sideName} converting a material advantage in the endgame.`,
            })
          );
        }
        if (capVal >= 3 && Math.abs(capVal - movVal) === 0) {
          const pieceName = dict.pieces[capturedPiece.type];
          return buildResult(
            'voluntary_trade',
            pickCopy({
              userAr: aheadInMaterial
                ? `تبديل مدروس لـ${pieceName.definite} في ${parsedPlayed.to} يبسّط الرقعة ويقربك من استثمار أفضليتك.`
                : `تبديل متكافئ لـ${pieceName.definite} في ${parsedPlayed.to} لتخفيف الضغط وإعادة تشكيل الموقف.`,
              userEn: aheadInMaterial
                ? `Smart simplification trading ${pieceName.base}s on ${parsedPlayed.to} to smoothly convert your edge.`
                : `Voluntary equal trade of ${pieceName.base}s on ${parsedPlayed.to} to relieve tension and clarify the position.`,
              opponentAr: aheadInMaterial
                ? `اختار الخصم تبديل ${pieceName.definite} في ${parsedPlayed.to} لتبسيط الموقف وتثبيت أفضليته.`
                : `بادر الخصم بتبديل متكافئ في ${parsedPlayed.to} لتخفيف التوتر في الرقعة.`,
              opponentEn: aheadInMaterial
                ? `Your opponent trades ${pieceName.base}s on ${parsedPlayed.to} to simplify and consolidate their lead.`
                : `Your opponent initiates an equal trade on ${parsedPlayed.to} to ease the tension.`,
              neutralAr: `تبديل متكافئ لـ${pieceName.definite} في ${parsedPlayed.to} لتبسيط الموقف وتخفيف التوتر.`,
              neutralEn: `${sideName} initiates an equal ${pieceName.base} trade on ${parsedPlayed.to} to clarify the position.`,
            })
          );
        }
      }
    }

    // 4.2 Fianchetto Setup / Completion (first 15 moves)
    if (move.moveNumber <= 15 && chessBefore && chessAfter && parsedPlayed) {
      const fianchetto = detectFianchettoMove(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (fianchetto) {
        if (fianchetto.kind === 'completed') {
          return buildResult(
            'fianchetto',
            pickCopy({
              userAr: `اكتمال الفيانشيتو! فيلك في ${fianchetto.square} يفرض سيطرة بعيدة المدى على القطر الطويل والوسط.`,
              userEn: `Fianchetto complete! Your bishop on ${fianchetto.square} now commands the long diagonal and pressures the center.`,
              opponentAr: `أكمل الخصم الفيانشيتو بوضع فيله في ${fianchetto.square} للسيطرة على القطر الطويل والضغط على الوسط.`,
              opponentEn: `Your opponent completes the fianchetto on ${fianchetto.square}, aiming a powerful bishop down the long diagonal.`,
              neutralAr: `اكتمال الفيانشيتو لـ${sideName}؛ الفيل في ${fianchetto.square} يسيطر على القطر الطويل.`,
              neutralEn: `${sideName} completes the fianchetto on ${fianchetto.square}, commanding the long diagonal.`,
            })
          );
        }
        return buildResult(
          'fianchetto',
          pickCopy({
            userAr: `إعداد ذكي للفيانشيتو بنقلة ${fianchetto.square} تمهيداً لوضع فيلك على القطر الطويل.`,
            userEn: `Smart fianchetto setup (${fianchetto.square}), preparing to deploy your bishop onto the long diagonal.`,
            opponentAr: `يحضر الخصم للفيانشيتو عبر ${fianchetto.square} لوضع فيله على القطر الطويل قريباً.`,
            opponentEn: `Your opponent prepares a fianchetto with ${fianchetto.square} to unleash their bishop on the long diagonal.`,
            neutralAr: `إعداد للفيانشيتو من ${sideName} بنقلة ${fianchetto.square} لتهيئة القطر الطويل للفيل.`,
            neutralEn: `${sideName} prepares a fianchetto with ${fianchetto.square}, opening a home on the long diagonal.`,
          })
        );
      }
    }

    // 4.3 Verified Knight Outpost (supported by friendly pawn, unassailable by enemy pawns)
    if (move.pieceInvolved === 'n' && chessAfter && parsedPlayed) {
      if (detectKnightOutpost(chessAfter, parsedPlayed.to, moverColor)) {
        const sq = parsedPlayed.to;
        return buildResult(
          'knight_outpost',
          pickCopy({
            userAr: `موقع متقدم مثالي لحصانك في ${sq}! محمي ببيدقك ولا يملك الخصم أي بيدق لطرده منه.`,
            userEn: `Dream knight outpost on ${sq}! Supported by your pawn and impossible for enemy pawns to kick away.`,
            opponentAr: `ثبّت الخصم حصانه في موقع متقدم مزعج على ${sq} محمي ببيدق ولا يمكن طرده بسهولة.`,
            opponentEn: `Your opponent anchors a strong knight outpost on ${sq} that your pawns can no longer chase away.`,
            neutralAr: `موقع متقدم قوي لحصان ${sideName} في ${sq} محمي ببيدق ومحصّن ضد بيادق ${otherSideName}.`,
            neutralEn: `${sideName} plants a strong knight outpost on ${sq}, supported by a pawn and immune to enemy pawn attacks.`,
          })
        );
      }
    }

    // 4.4 Rook Activity: 7th/2nd Rank Invasion -> Doubled Rooks -> Open/Semi-Open File
    if (move.pieceInvolved === 'r' && chessAfter && parsedPlayed) {
      const rookSpecial = detectRookSeventhOrDoubled(
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (rookSpecial?.kind === 'seventh_rank') {
        const rankLabelAr = moverColor === 'w' ? 'الصف السابع' : 'الصف الثاني';
        const rankLabelEn = moverColor === 'w' ? '7th rank' : '2nd rank';
        return buildResult(
          'rook_seventh_rank',
          pickCopy({
            userAr: `اختراق خطير برخّك إلى ${rankLabelAr} (${parsedPlayed.to}) يقيّد ملك الخصم ويهدد بيادقه من الخلف!`,
            userEn: `Powerful rook invasion onto the ${rankLabelEn} (${parsedPlayed.to}), cutting off the enemy king and targeting pawns from behind!`,
            opponentAr: `توغّل الخصم برخّه إلى ${rankLabelAr} (${parsedPlayed.to}) ليضغط على بيادقك ويقيّد حركة ملكك.`,
            opponentEn: `Your opponent invades the ${rankLabelEn} (${parsedPlayed.to}) with the rook, pressuring your pawns and cramping your king.`,
            neutralAr: `اختراق قوي لرخ ${sideName} إلى ${rankLabelAr} (${parsedPlayed.to}) لزيادة الضغط الهجومي.`,
            neutralEn: `Powerful rook invasion by ${sideName} onto the ${rankLabelEn} (${parsedPlayed.to}).`,
          })
        );
      }
      if (rookSpecial?.kind === 'doubled_rooks') {
        return buildResult(
          'doubled_rooks',
          pickCopy({
            userAr: `مضاعفة قوية للرخين على العمود ${rookSpecial.file} لتكثيف الضغط والسيطرة الكاملة عليه.`,
            userEn: `Strong rook battery — doubling your rooks on the ${rookSpecial.file}-file to maximize pressure and control.`,
            opponentAr: `ضاعف الخصم رخّيه على العمود ${rookSpecial.file} لبناء ضغط ثقيل على هذا الخط.`,
            opponentEn: `Your opponent doubles rooks on the ${rookSpecial.file}-file, building heavy pressure down the line.`,
            neutralAr: `مضاعفة للرخين من ${sideName} على العمود ${rookSpecial.file} لفرض سيطرة ثقيلة عليه.`,
            neutralEn: `${sideName} doubles rooks on the ${rookSpecial.file}-file to seize full control.`,
          })
        );
      }

      const fileStatus = inspectRookFileStatus(chessAfter, parsedPlayed.to, moverColor);
      if (fileStatus === 'open') {
        return buildResult(
          'rook_open_file',
          pickCopy({
            userAr: `تمركز ممتاز لرخّك على العمود المفتوح ${parsedPlayed.to[0]} لزيادة الضغط وبسط النفوذ.`,
            userEn: `Strong rook placement on the open ${parsedPlayed.to[0]}-file to build pressure and seize control.`,
            opponentAr: `وضع الخصم رخّه على العمود المفتوح ${parsedPlayed.to[0]} لزيادة الضغط على موقفك.`,
            opponentEn: `Your opponent placed a rook on the open ${parsedPlayed.to[0]}-file to increase pressure.`,
            neutralAr: `تمركز قوي لرخ ${sideName} على العمود المفتوح ${parsedPlayed.to[0]}.`,
            neutralEn: `Strong rook placement by ${sideName} on the open ${parsedPlayed.to[0]}-file.`,
          })
        );
      }
      if (fileStatus === 'semi_open') {
        return buildResult(
          'rook_open_file',
          pickCopy({
            userAr: `تفعيل جيد لرخّك على العمود نصف المفتوح ${parsedPlayed.to[0]} لمهاجمة أهداف الخصم.`,
            userEn: `Active placement of your rook on the semi-open ${parsedPlayed.to[0]}-file, pressuring enemy targets.`,
            opponentAr: `فعّل الخصم رخّه على العمود نصف المفتوح ${parsedPlayed.to[0]} للضغط على موقفك.`,
            opponentEn: `Your opponent activated a rook on the semi-open ${parsedPlayed.to[0]}-file.`,
            neutralAr: `تفعيل جيد لرخ ${sideName} على العمود نصف المفتوح ${parsedPlayed.to[0]}.`,
            neutralEn: `Active rook placement by ${sideName} on the semi-open ${parsedPlayed.to[0]}-file.`,
          })
        );
      }
    }

    // 4.5 Endgame King Activation (queens off the board, king marching toward center)
    if (
      move.pieceInvolved === 'k' &&
      chessAfter &&
      parsedPlayed &&
      detectEndgameKingActivation(chessAfter, parsedPlayed.from, parsedPlayed.to, moverColor)
    ) {
      return buildResult(
        'endgame_king_activation',
        pickCopy({
          userAr: `تنشيط نموذجي للملك نحو الوسط (${parsedPlayed.to})! بعد غياب الوزراء يتحول ملكك إلى قطعة قتالية حاسمة.`,
          userEn: `Textbook endgame king activation toward the center (${parsedPlayed.to}) — with queens off, your king becomes a fighting piece!`,
          opponentAr: `نشّط الخصم ملكه نحو الوسط (${parsedPlayed.to}) لاستثمار غياب الوزراء والسيطرة على مربعات النهاية.`,
          opponentEn: `Your opponent activates their king toward the center (${parsedPlayed.to}), turning it into a key endgame piece.`,
          neutralAr: `تنشيط سليم لملك ${sideName} نحو الوسط (${parsedPlayed.to}) بعد خروج الوزراء من الرقعة.`,
          neutralEn: `Classic endgame king activation by ${sideName} toward the center (${parsedPlayed.to}).`,
        })
      );
    }

    // 4.6 Central Pawn Break / Challenge (pawn push attacking an enemy central pawn on d4/e4/d5/e5)
    if (
      move.pieceInvolved === 'p' &&
      move.moveKind !== 'capture' &&
      chessAfter &&
      parsedPlayed
    ) {
      const centralBreak = detectCentralPawnBreak(chessAfter, parsedPlayed.to, moverColor);
      if (centralBreak) {
        return buildResult(
          'central_pawn_break',
          pickCopy({
            userAr: `اختراق بيدقي حيوي (${parsedPlayed.to}) تتحدى به بيدق الخصم في ${centralBreak.attackedCenterSquare} لفتح الخطوط وكسب المساحة.`,
            userEn: `Energetic pawn break (${parsedPlayed.to}) challenging the central pawn on ${centralBreak.attackedCenterSquare} to contest space and open lines.`,
            opponentAr: `شنّ الخصم تحدياً بيدقياً (${parsedPlayed.to}) ضد بيدقك المركزي في ${centralBreak.attackedCenterSquare} لفتح الموقف.`,
            opponentEn: `Your opponent launches a central pawn break (${parsedPlayed.to}), challenging your pawn on ${centralBreak.attackedCenterSquare} to open lines.`,
            neutralAr: `اختراق بيدقي (${parsedPlayed.to}) من ${sideName} يتحدى بيدق الوسط في ${centralBreak.attackedCenterSquare} لفتح الخطوط.`,
            neutralEn: `Active pawn break (${parsedPlayed.to}) by ${sideName}, challenging the central pawn on ${centralBreak.attackedCenterSquare}.`,
          })
        );
      }
    }

    // 4.7 Opening piece development (first 12 full moves, minor piece leaving back rank)
    if (
      move.moveNumber <= 12 &&
      (move.pieceInvolved === 'n' || move.pieceInvolved === 'b') &&
      parsedPlayed
    ) {
      const startRank = moverColor === 'w' ? '1' : '8';
      if (parsedPlayed.from[1] === startRank && parsedPlayed.to[1] !== startRank) {
        const pieceName = dict.pieces[move.pieceInvolved as PieceSymbol];
        return buildResult(
          'opening_development',
          pickGameVaried(
            [
              pickCopy({
                userAr: `نشر سليم لـ${pieceName.definite} إلى ${parsedPlayed.to} لتنشيط قطعك وتسريع جاهزيتك في الافتتاح.`,
                userEn: `Sound development of your ${pieceName.base} to ${parsedPlayed.to}, bringing another piece smoothly into the fight.`,
                opponentAr: `نشر الخصم ${pieceName.definite} إلى ${parsedPlayed.to} لتنشيط قطعه في الافتتاح.`,
                opponentEn: `Your opponent developed ${pieceName.definite} to ${parsedPlayed.to}, activating pieces in the opening.`,
                neutralAr: `نشر ${sideName} ${pieceName.definite} إلى ${parsedPlayed.to} لتنشيط القطع في الافتتاح.`,
                neutralEn: `${sideName} develops ${pieceName.definite} to ${parsedPlayed.to}, activating pieces in the opening.`,
              }),
              pickCopy({
                userAr: `إخراج عملي لـ${pieceName.definite} نحو ${parsedPlayed.to} يرفع نشاط جيشك ويقربك من التبييت.`,
                userEn: `Active development to ${parsedPlayed.to}, getting your ${pieceName.base} off the back rank and into the game.`,
                opponentAr: `يواصل الخصم نشر قطعه بإخراج ${pieceName.definite} إلى ${parsedPlayed.to}.`,
                opponentEn: `Your opponent continues smooth development by placing ${pieceName.definite} on ${parsedPlayed.to}.`,
                neutralAr: `تطوير سلس لـ${pieceName.definite} من ${sideName} نحو مربع ${parsedPlayed.to}.`,
                neutralEn: `Smooth development by ${sideName}, bringing ${pieceName.definite} out to ${parsedPlayed.to}.`,
              }),
              pickCopy({
                userAr: `نقلة تطوير متزنة تضع ${pieceName.definite} في ${parsedPlayed.to} للمساهمة في الصراع على الوسط.`,
                userEn: `Principled opening play — your ${pieceName.base} lands on ${parsedPlayed.to} to support central control.`,
                opponentAr: `طوّر الخصم ${pieceName.definite} إلى ${parsedPlayed.to} لزيادة حضوره في الوسط.`,
                opponentEn: `Your opponent brings ${pieceName.definite} to ${parsedPlayed.to} to fight for central squares.`,
                neutralAr: `نقلة نشر متزنة تضع ${pieceName.definite} لـ${sideName} في ${parsedPlayed.to}.`,
                neutralEn: `Principled development by ${sideName}, posting ${pieceName.definite} actively on ${parsedPlayed.to}.`,
              }),
            ],
            'dev'
          )
        );
      }
    }

    // 4.7b Concrete Board-Event Detectors (100% chess.js-verified before generic central/fallback)
    if (chessBefore && chessAfter && parsedPlayed) {
      // (a) King-Shelter Pawn Storm (e.g., 23... h4 attacking g3 against king on h1 with Q/R on h-file)
      const kingStorm = detectKingShelterPawnStorm(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (kingStorm) {
        return buildResult(
          'king_shelter_pawn_storm',
          formatKingShelterPawnStormCopy({
            event: kingStorm,
            perspective,
            language,
            sideName,
            otherSideName,
            gameId,
            ply: move.ply,
          })
        );
      }

      // (b) Escape / Defensive Resource & Sharp Counterplay
      const escapeOrCounter = detectEscapeOrCounterplay(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (escapeOrCounter) {
        return buildResult(
          escapeOrCounter.kind === 'counterattack' ? 'counterattack' : 'piece_escape',
          formatEscapeOrCounterplayCopy({
            event: escapeOrCounter,
            perspective,
            language,
            sideName,
            gameId,
            ply: move.ply,
          })
        );
      }

      // (c) Direct New Threats (moved piece or newly uncovered slider attacking Q/R/minor/undefended pawn)
      const directThreat = detectVerifiedNewDirectThreat(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (directThreat) {
        return buildResult(
          'direct_threat',
          formatDirectThreatCopy({
            event: directThreat,
            perspective,
            language,
            sideName,
            gameId,
            ply: move.ply,
          })
        );
      }

      // (d) Heavy-Piece Battery (Q+R / Q+B) & Semi-Open/Open File Seizure
      const batteryOrFile = detectBatteryOrFileSeizure(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (batteryOrFile) {
        return buildResult(
          'piece_battery',
          formatBatteryOrFileCopy({
            event: batteryOrFile,
            perspective,
            language,
            sideName,
            gameId,
            ply: move.ply,
          })
        );
      }

      // (e) Piece Centralization from passive back-rank/rim square to active central square
      const centralization = detectPieceCentralization(
        chessBefore,
        chessAfter,
        parsedPlayed.from,
        parsedPlayed.to,
        moverColor
      );
      if (centralization) {
        return buildResult(
          'piece_centralization',
          formatCentralizationCopy({
            event: centralization,
            perspective,
            language,
            sideName,
            gameId,
            ply: move.ply,
          })
        );
      }
    }

    // 4.8 Central control (e4, d4, e5, d5)
    if (parsedPlayed && CENTER_SQUARES.has(parsedPlayed.to) && move.phase !== 'endgame') {
      return buildResult(
        'central_control',
        pickDeterministicVariant(
          move,
          [
            pickCopy({
              userAr: `نقلة قوية تفرض بها سيطرة مباشرة على قلب الرقعة في ${parsedPlayed.to}.`,
              userEn: `Strong move establishing direct central control right in the heart of the board on ${parsedPlayed.to}.`,
              opponentAr: `فرض الخصم سيطرة مباشرة على الوسط عبر المربع ${parsedPlayed.to}.`,
              opponentEn: `Your opponent seized direct central control on ${parsedPlayed.to}.`,
              neutralAr: `فرض ${sideName} سيطرة مباشرة على الوسط في المربع ${parsedPlayed.to}.`,
              neutralEn: `${sideName} establishes direct central control on ${parsedPlayed.to}.`,
            }),
            pickCopy({
              userAr: `حضور مركزي حازم في ${parsedPlayed.to} يمنح قطعك مساحة أوسع وخيارات أنشط.`,
              userEn: `Assertive central presence on ${parsedPlayed.to}, giving your pieces breathing room and active squares.`,
              opponentAr: `يثبّت الخصم وجوده في قلب الوسط على مربع ${parsedPlayed.to}.`,
              opponentEn: `Your opponent stakes a firm claim in the center on ${parsedPlayed.to}.`,
              neutralAr: `احتلال فعّال لمربع الوسط ${parsedPlayed.to} لصالح ${sideName}.`,
              neutralEn: `${sideName} stakes an active central claim on ${parsedPlayed.to}.`,
            }),
            pickCopy({
              userAr: `خطوة طموحة في ${parsedPlayed.to} تعزّز نفوذك في قلب الوسط وتقيّد خصمك.`,
              userEn: `Ambitious central move onto ${parsedPlayed.to}, expanding your reach and cramping your opponent.`,
              opponentAr: `يوسّع الخصم نفوذه في الوسط بالسيطرة على ${parsedPlayed.to}.`,
              opponentEn: `Your opponent expands centrally by occupying ${parsedPlayed.to}.`,
              neutralAr: `توسّع مركزي قوي لـ${sideName} عبر ${parsedPlayed.to}.`,
              neutralEn: `Strong central expansion by ${sideName} onto ${parsedPlayed.to}.`,
            }),
            pickCopy({
              userAr: `تضع بصمتك في الوسط عبر ${parsedPlayed.to} وتمنع خصمك من التحرك بحرية.`,
              userEn: `You plant your flag in the center at ${parsedPlayed.to}, cutting down your opponent's space.`,
              opponentAr: `يضع الخصم ثقله في الوسط عند ${parsedPlayed.to} لتقليص مساحتك.`,
              opponentEn: `Your opponent leans into the center on ${parsedPlayed.to} to squeeze your space.`,
              neutralAr: `تثبيت مركزي فعّال لـ${sideName} في ${parsedPlayed.to}.`,
              neutralEn: `Firm central stake by ${sideName} on ${parsedPlayed.to}.`,
            }),
            pickCopy({
              userAr: `سيطرة عملية على ${parsedPlayed.to} تمنح قطعك نقطة انطلاق مريحة نحو الجناحين.`,
              userEn: `Practical grip on ${parsedPlayed.to}, giving your pieces an easy springboard to either wing.`,
              opponentAr: `يمسك الخصم بـ ${parsedPlayed.to} ليحصل على نقطة انطلاق مريحة لقطعه.`,
              opponentEn: `Your opponent grabs ${parsedPlayed.to} as a springboard for their pieces.`,
              neutralAr: `سيطرة مريحة لـ${sideName} على مربع ${parsedPlayed.to}.`,
              neutralEn: `Comfortable central grip by ${sideName} on ${parsedPlayed.to}.`,
            }),
            pickCopy({
              userAr: `تركيز ذكي على قلب الرقعة في ${parsedPlayed.to} — من يملك الوسط يملك إيقاع المباراة.`,
              userEn: `Smart central focus on ${parsedPlayed.to} — whoever rules the center sets the tempo.`,
              opponentAr: `يركّز الخصم على قلب الرقعة عبر ${parsedPlayed.to}؛ لا تتنازل عن الوسط بسهولة.`,
              opponentEn: `Your opponent focuses on ${parsedPlayed.to} — don't hand over the center cheaply.`,
              neutralAr: `تركيز واضح من ${sideName} على السيطرة على مربع ${parsedPlayed.to}.`,
              neutralEn: `Clear central focus by ${sideName} on ${parsedPlayed.to}.`,
            }),
          ],
          gameId,
          'center'
        )
      );
    }

    // 4.9 Endgame simplification fallback (when ahead and capturing non-equal piece)
    if (
      move.phase === 'endgame' &&
      move.moveKind === 'capture' &&
      chessBefore &&
      computeMaterialBalance(chessBefore, moverColor) >= 2
    ) {
      return buildResult(
        'endgame_simplification',
        pickCopy({
          userAr: 'تبسيط عملي وموفق يقرّبك من حسم أفضليتك المادية في النهاية.',
          userEn: 'Practical simplification converting your material advantage cleanly in the endgame.',
          opponentAr: 'اختار الخصم تبسيط الموقف لتحويل أفضليته المادية في النهاية.',
          opponentEn: 'Your opponent simplified the position to convert their material advantage in the endgame.',
          neutralAr: `تبسيط عملي من ${sideName} لتحويل الأفضلية المادية في النهاية.`,
          neutralEn: `Practical simplification by ${sideName} converting a material advantage in the endgame.`,
        })
      );
    }
  }

  // =========================================================================
  // PRIORITY 4.95: Game Narrative & Momentum Awareness (Emotional Arc)
  // =========================================================================
  const narrativeMomentum = detectNarrativeMomentum({
    classification: badgeType === 'MissedOpportunity' ? move.classification : badgeType,
    moverCpBefore,
    moverCpAfter,
    moverMateBefore,
    moverMateAfter,
    previousMove,
    inCheckBefore: wasInCheckBefore,
    legalMoveCountBefore: legalMovesBeforeCount,
  });
  if (narrativeMomentum) {
    return buildResult(
      narrativeMomentum,
      formatNarrativeMomentumCopy({
        kind: narrativeMomentum,
        perspective,
        language,
        sideName,
        otherSideName,
        bestHintSentence,
        punishSan,
        gameId,
        ply: move.ply,
      })
    );
  }

  // =========================================================================
  // PRIORITY 5: Vivid, Conversational Coach Voice (8-Variant Rolling Cooldown)
  // =========================================================================
  if (move.classification === 'Great') {
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: 'نقلة رائعة بحق! كانت الخيار الوحيد الحاسم في هذا الموقف وأصبتها بدقة متناهية.',
          userEn: 'What a find! That was the only critical move on the board and you spotted it cleanly.',
          opponentAr: 'نقلة رائعة من الخصم — عثر على الخيار الوحيد الذي يحافظ على تفوقه في هذا الموقف.',
          opponentEn: 'A great find by your opponent — they spotted the sole critical move in the position.',
          neutralAr: `نقلة رائعة من ${sideName}؛ كانت الخيار الوحيد الدقيق في هذا التوقيت الحساس.`,
          neutralEn: `Great move by ${sideName} — the sole critical move available in this sharp spot.`,
        }),
        pickCopy({
          userAr: 'دقة جراحية في لحظة فاصلة! أي بديل آخر كان سيقلب الموازين فوراً.',
          userEn: 'Surgical precision at a critical moment — any other move would have swung the game.',
          opponentAr: 'لعب الخصم النقلة الوحيدة الفعّالة هنا وتجنّب كل الفخاخ المتاحة في الموقف.',
          opponentEn: 'Your opponent found the only effective move here, sidestepping every trap.',
          neutralAr: `دقة حاسمة من ${sideName} في لحظة لا تقبل إلا نقلة واحدة.`,
          neutralEn: `Clutch precision by ${sideName} in a sharp position where only one move works.`,
        }),
        pickCopy({
          userAr: 'إيجاد مذهل للنقلة الوحيدة! تحكم قبضتك على اللحظة الحاسمة بثقة كبيرة.',
          userEn: 'Clutch calculation! You found the only winning thread and kept full control of the board.',
          opponentAr: 'حساب حاد من الخصم؛ وجد النقلة الوحيدة التي تُبقي زمام المبادرة بيده.',
          opponentEn: 'Sharp calculation by your opponent, finding the lone move that holds the initiative.',
          neutralAr: `حساب حاد من ${sideName} يعثر على النقلة الوحيدة الحاسمة في الموقف.`,
          neutralEn: `Sharp calculation by ${sideName}, finding the lone decisive resource.`,
        }),
        pickCopy({
          userAr: 'اختيار استثنائي تحت الضغط! لم تترك لخصمك أي مهرب في أهم لحظات المباراة.',
          userEn: 'Standout move under pressure — you left your opponent no escape at the game’s turning point.',
          opponentAr: 'اختيار استثنائي من الخصم في لحظة حاسمة لم يكن فيها مجال لأي خطأ.',
          opponentEn: 'Standout move by your opponent at a razor-sharp turning point.',
          neutralAr: `اختيار استثنائي من ${sideName} في لحظة فارقة من المباراة.`,
          neutralEn: `Standout move by ${sideName} at a decisive turning point.`,
        }),
      ], gameId, 'fb_great')
    );
  }

  if (move.classification === 'Best') {
    // Calm check-escape copy when escaping check with <= 3 legal moves (never exaggerated killer-move prose)
    if (wasInCheckBefore && legalMovesBeforeCount !== null && legalMovesBeforeCount <= 3) {
      return buildResult(
        'fallback',
        pickCopy({
          userAr:
            'خروج سليم وهادئ من الكش يحافظ على أمان ملكك وتماسك موقفك.',
          userEn:
            'Clean, calm check escape keeping your king safe and your position intact.',
          opponentAr:
            'خروج سليم من الكش يحافظ به الخصم على أمان ملكه.',
          opponentEn:
            'Clean check escape by your opponent keeping their king safe.',
          neutralAr: `خروج سليم من الكش لـ${sideName} يحافظ على أمان الملك وتماسك الموقف.`,
          neutralEn: `Clean check escape by ${sideName}, keeping the king safe and position intact.`,
        })
      );
    }

    if (moverCpAfter >= 150) {
      return buildResult(
        'fallback',
        pickDeterministicVariant(move, [
          pickCopy({
            userAr: 'نقلة دقيقة وحاسمة تبقي بها زمام المبادرة بيدك وتزيد الضغط على الخصم.',
            userEn: 'Crisp, decisive play — you keep the initiative firmly in hand and turn up the heat.',
            opponentAr: 'نقلة دقيقة من الخصم تحكم قبضته على الموقف وتواصل الضغط عليك.',
            opponentEn: 'Precise move by your opponent keeping the initiative and tightening the grip.',
            neutralAr: `نقلة دقيقة من ${sideName} تعزز المبادرة وتبقي الضغط متواصلاً.`,
            neutralEn: `Crisp move by ${sideName}, keeping the initiative firmly in hand.`,
          }),
          pickCopy({
            userAr: 'اختيار مثالي! تحافظ به على أفضليتك الواضحة ولا تمنح خصمك أي متنفس.',
            userEn: 'Spot-on choice! You preserve your clear edge and deny your opponent any counterplay.',
            opponentAr: 'اختيار قوي من الخصم يحافظ به على أفضليته ويغلق منافذ اللعب المضاد أمامك.',
            opponentEn: 'Strong choice by your opponent, preserving their edge and cutting off your counterplay.',
            neutralAr: `اختيار مثالي من ${sideName} يثبّت الأفضلية ويمنع اللعب المضاد.`,
            neutralEn: `Spot-on move by ${sideName}, holding a clear edge while denying counterplay.`,
          }),
          pickCopy({
            userAr: 'أقوى نقلة في الموقف؛ تشدّد بها الخناق وتقرّب المباراة من الحسم لصالحك.',
            userEn: 'Top choice on the board — tightening the screws and steering the game smoothly your way.',
            opponentAr: 'أقوى نقلة متاحة للخصم؛ يواصل بها تشديد الضغط على موقفك — راقب خطته القادمة!',
            opponentEn: 'Top move by your opponent, steadily tightening the screws — watch what they prepare next!',
            neutralAr: `أقوى نقلة متاحة لـ${sideName}؛ تزيد الضغط وتقرب الموقف من الحسم.`,
            neutralEn: `Strongest move available for ${sideName}, steadily tightening the screws.`,
          }),
          pickCopy({
            userAr: 'إيقاع ممتاز! تدفع خصمك خطوة إضافية للخلف وتبقي كل الخيوط بيدك.',
            userEn: 'Great rhythm! You push your opponent another step back while keeping every thread in your hands.',
            opponentAr: 'يواصل الخصم فرض إيقاعه العالي ويدفعك إلى الخلف خطوة أخرى.',
            opponentEn: 'Your opponent keeps dictating the tempo, pushing you back another step.',
            neutralAr: `إيقاع هجومي ممتاز من ${sideName} يبقي السيطرة كاملة بيده.`,
            neutralEn: `Sharp tempo by ${sideName}, keeping full control of the board.`,
          }),
          pickCopy({
            userAr: 'دقة لافتة! لا تستعجل الحسم بل تعزّز تفوقك خطوة واثقة بعد أخرى.',
            userEn: 'Impressive poise! No rushing — just building your advantage one confident step at a time.',
            opponentAr: 'يلعب الخصم بهدوء وثقة لتوسيع أفضليته دون أن يمنحك أخطاء مجانية.',
            opponentEn: 'Your opponent builds their advantage calmly without handing out any free chances.',
            neutralAr: `دقة هادئة من ${sideName} تعزز التفوق خطوة بعد أخرى.`,
            neutralEn: `Poised accuracy by ${sideName}, building the lead methodically.`,
          }),
          pickCopy({
            userAr: 'ضربة مدروسة ترفع ضغطك وتجعل كل ردّ لخصمك أصعب من سابقه.',
            userEn: 'Well-judged move turning up the pressure and making every reply tougher for your opponent.',
            opponentAr: 'نقلة مزعجة ودقيقة من الخصم تجعل مهمتك الدفاعية أصعب الآن.',
            opponentEn: 'A nagging, accurate move from your opponent making defense even trickier.',
            neutralAr: `نقلة مدروسة من ${sideName} تزيد صعوبة الدفاع على ${otherSideName}.`,
            neutralEn: `Well-judged move by ${sideName}, making defense tougher for ${otherSideName}.`,
          }),
          pickCopy({
            userAr: 'تقرأ الموقف بوضوح تام! اختيار حاد يبقيك قائداً لمعركة الرقعة.',
            userEn: 'You’re reading the board crystal clearly — a sharp move keeping you in command.',
            opponentAr: 'يقرأ الخصم الموقف بدقة ويواصل قيادة الصراع على الرقعة.',
            opponentEn: 'Your opponent reads the position accurately and stays in command.',
            neutralAr: `قراءة دقيقة للموقف من ${sideName} تحفظ له قيادة الصراع.`,
            neutralEn: `Clear reading of the board by ${sideName}, staying firmly in command.`,
          }),
          pickCopy({
            userAr: 'انضباط وفعالية! تواصل استثمار أفضليتك بأكثر طريق عملي ومباشر.',
            userEn: 'Disciplined and effective — pressing your advantage in the cleanest, most practical way.',
            opponentAr: 'اختيار عملي ودقيق من الخصم يواصل به استثمار أفضليته.',
            opponentEn: 'Practical, accurate play from your opponent continuing to press their edge.',
            neutralAr: `اختيار عملي دقيق من ${sideName} لاستثمار الأفضلية القائمة.`,
            neutralEn: `Practical, accurate choice by ${sideName} pressing the advantage.`,
          }),
        ], gameId, 'fb_best_win')
      );
    }
    if (moverCpAfter <= -150) {
      return buildResult(
        'fallback',
        pickDeterministicVariant(move, [
          pickCopy({
            userAr: 'دفاع عنيد وذكي! هذه أدق نقلة متاحة لك لإبقاء فرص المقاومة حيّة.',
            userEn: 'Resourceful defense! This is your sharpest move to keep fighting in a tough spot.',
            opponentAr: 'وجد الخصم أدق مورد دفاعي متاح ليواصل المقاومة أمام ضغطك.',
            opponentEn: 'Your opponent found a resourceful defensive move to stay alive under pressure.',
            neutralAr: `دفاع دقيق من ${sideName} يبقي فرص المقاومة حيّة في موقف صعب.`,
            neutralEn: `Resourceful defense by ${sideName}, finding the best way to resist in a tough position.`,
          }),
          pickCopy({
            userAr: 'صمود رائع تحت الضغط — تختار الردّ الوحيد الذي يصعّب مهمة الخصم.',
            userEn: 'Cool head under pressure — you pick the toughest defensive reply to make your opponent work.',
            opponentAr: 'دفاع صلب من الخصم يصعّب مهمتك ويؤجّل الحسم.',
            opponentEn: 'Stubborn defense by your opponent, making you work hard to convert.',
            neutralAr: `صمود جيد من ${sideName} يختار أدق ردّ دفاعي تحت الضغط.`,
            neutralEn: `Cool defense by ${sideName}, picking the most resilient reply under pressure.`,
          }),
          pickCopy({
            userAr: 'أدق نقلة دفاعية في الموقف، تحفظ بها تماسكك وتبحث عن فرصة للعودة.',
            userEn: 'The most accurate defensive resource on the board, keeping your structure together.',
            opponentAr: 'أدق نقلة دفاعية للخصم يحافظ بها على تماسك موقفه أمام هجومك.',
            opponentEn: 'Your opponent picks the cleanest defensive resource to hold the position together.',
            neutralAr: `أدق نقلة دفاعية متاحة لـ${sideName} للحفاظ على التماسك.`,
            neutralEn: `The cleanest defensive resource available for ${sideName}.`,
          }),
          pickCopy({
            userAr: 'تتمسك بالبقاء بذكاء! لا تفتح ثغرات إضافية وتجبر خصمك على إثبات تفوقه.',
            userEn: 'Smart survival instinct! You give away nothing extra and make your opponent prove the win.',
            opponentAr: 'يتمسك الخصم بالبقاء بدقة ويرفض الانهيار أمام ضغطك.',
            opponentEn: 'Your opponent hangs tough accurately, refusing to crack under pressure.',
            neutralAr: `تمسّك ذكي بالموقف من ${sideName} يرفض الاستسلام للضغط.`,
            neutralEn: `Gritty survival play by ${sideName}, refusing to crack under fire.`,
          }),
          pickCopy({
            userAr: 'هدوء يُحسب لك في موقف صعب؛ تحافظ على الحد الأقصى من المرونة الدفاعية.',
            userEn: 'Commendable calm in a rough spot, keeping maximum defensive flexibility.',
            opponentAr: 'حافظ الخصم على هدوئه في الدفاع وأبقى معسكره مترابطاً.',
            opponentEn: 'Your opponent stays calm on defense, keeping their camp tied together.',
            neutralAr: `هدوء دفاعي محسوب لـ${sideName} في موقف حرج.`,
            neutralEn: `Composed defending by ${sideName} in a tight spot.`,
          }),
          pickCopy({
            userAr: 'تغلق المنافذ الخطرة بوعي؛ كل نقلة صمود كهذه ترفع فرص تعثّر خصمك لاحقاً.',
            userEn: 'Alertly shutting down the sharpest threats — every move like this raises your comeback odds.',
            opponentAr: 'يغلق الخصم أخطر منافذك الدفاعية بنقلة واعية ودقيقة.',
            opponentEn: 'Your opponent alertly plugs the most dangerous gap against your attack.',
            neutralAr: `إغلاق واعٍ لأخطر المنافذ الدفاعية من ${sideName}.`,
            neutralEn: `Alert move by ${sideName} plugging the most urgent defensive hole.`,
          }),
          pickCopy({
            userAr: 'روح قتالية عالية! ترفض الاستسلام وتجد أكثر ردّ مزعج لخصمك.',
            userEn: 'Fighting spirit! You refuse to fold and find the most awkward reply for your opponent.',
            opponentAr: 'يبدي الخصم روحاً قتالية عالية ويعثر على ردّ دفاعي مزعج.',
            opponentEn: 'Your opponent shows real fight, digging up an awkward defensive reply.',
            neutralAr: `روح قتالية عالية من ${sideName} تعثر على أدق مقاومة.`,
            neutralEn: `Strong fighting spirit from ${sideName}, finding tough resistance.`,
          }),
          pickCopy({
            userAr: 'حساب دقيق في لحظة حرجة — خطوة متماسكة تمنحك نفساً جديداً في المباراة.',
            userEn: 'Accurate calculation in a critical moment — a solid step buying you fresh air.',
            opponentAr: 'حساب دفاعي دقيق من الخصم يمنحه نفساً إضافياً في المباراة.',
            opponentEn: 'Accurate defensive calculation from your opponent buying them breathing room.',
            neutralAr: `حساب دفاعي دقيق من ${sideName} يمنحه متنفساً في الصراع.`,
            neutralEn: `Accurate defensive calculation by ${sideName}, buying breathing room.`,
          }),
        ], gameId, 'fb_best_def')
      );
    }
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: 'نقلة دقيقة ومتناغمة! تحسّن بها تنسيق قطعك وتبقي زمام الموقف متوازناً.',
          userEn: 'Sharp, harmonious play — you improve piece coordination while keeping the balance tight.',
          opponentAr: 'نقلة دقيقة من الخصم تحسّن تنسيق قطعه وتحافظ على توازن الموقف.',
          opponentEn: 'Accurate move by your opponent improving piece harmony and keeping the game level.',
          neutralAr: `نقلة دقيقة من ${sideName} تعزز تنسيق القطع وتحافظ على توازن الرقعة.`,
          neutralEn: `Accurate move by ${sideName}, refining piece harmony and keeping the position balanced.`,
        }),
        pickCopy({
          userAr: 'أفضل نقلة في الموقف؛ ترفع جودة قطعك وتُبقي خططك مرنة ومفتوحة.',
          userEn: 'Top choice in the position — upgrading your pieces while keeping your plans flexible.',
          opponentAr: 'اختار الخصم أقوى نقلة متاحة ليرفع نشاط قطعه ويبقي موقفه متماسكاً.',
          opponentEn: 'Your opponent finds the top move, upgrading their pieces while staying rock-solid.',
          neutralAr: `أفضل نقلة متاحة لـ${sideName}؛ تحسّن تموضع القطع وتحافظ على المرونة.`,
          neutralEn: `Top choice by ${sideName}, upgrading piece placement while keeping full flexibility.`,
        }),
        pickCopy({
          userAr: 'قرار ناضج ودقيق يجمع بين الأمان والنشاط دون منح الخصم أي ثغرة.',
          userEn: 'Mature, accurate decision blending safety and activity with zero weaknesses left behind.',
          opponentAr: 'لعب الخصم بنضج ودقة، محافظاً على نشاطه دون ترك ثغرات واضحة.',
          opponentEn: 'A composed, accurate reply by your opponent leaving no obvious targets.',
          neutralAr: `قرار دقيق من ${sideName} يجمع بين الأمان ونشاط القطع.`,
          neutralEn: `Composed, accurate decision by ${sideName} balancing safety and activity.`,
        }),
        pickCopy({
          userAr: 'توقيت ممتاز! تحضّر لخطتك القادمة بسلاسة وتُبقي الضغط متبادلاً لصالحك.',
          userEn: 'Spot-on timing! You set up your next idea smoothly while keeping the tension working for you.',
          opponentAr: 'توقيت جيد من الخصم — اسأل نفسك: ما الخطة التي يجهّزها للنقلة القادمة؟',
          opponentEn: 'Well-timed move from your opponent — ask yourself what idea they are setting up next.',
          neutralAr: `توقيت ممتاز من ${sideName} يمهّد لخطته القادمة بسلاسة.`,
          neutralEn: `Well-timed move by ${sideName}, smoothly preparing the next plan.`,
        }),
        pickCopy({
          userAr: 'إحساس موقعي رائع! كل قطعة لديك تعمل الآن بتكامل أوضح.',
          userEn: 'Great positional feel — every piece in your camp is working together more smoothly now.',
          opponentAr: 'إحساس موقعي دقيق من الخصم يرفع انسجام قطعه في هذا التوقيت.',
          opponentEn: 'Good positional feel from your opponent, boosting their piece harmony.',
          neutralAr: `إحساس موقعي متقن من ${sideName} يرفع انسجام القطع.`,
          neutralEn: `Strong positional feel by ${sideName}, sharpening piece coordination.`,
        }),
        pickCopy({
          userAr: 'اختيار واثق يضع خصمك أمام أسئلة صعبة دون أن تعرض موقفك لأي خطر.',
          userEn: 'Confident play posing fresh questions for your opponent without taking needless risks.',
          opponentAr: 'نقلة واثقة من الخصم تضعك أمام خيار يحتاج تركيزاً — احسب ردّك بهدوء.',
          opponentEn: 'Confident move by your opponent posing a real question — weigh your reply calmly.',
          neutralAr: `اختيار واثق من ${sideName} يطرح أسئلة عملية على ${otherSideName}.`,
          neutralEn: `Confident move by ${sideName}, posing practical questions for ${otherSideName}.`,
        }),
        pickCopy({
          userAr: 'أصبت كبد الموقف! نقلة نظيفة تمنحك مرونة كبيرة للتحوّل للهجوم متى شئت.',
          userEn: 'Right on the money! Clean play giving you full flexibility to strike when ready.',
          opponentAr: 'أصاب الخصم النقلة الأدق هنا وحافظ على كامل مرونته التكتيكية.',
          opponentEn: 'Your opponent nailed the cleanest move here, keeping full tactical flexibility.',
          neutralAr: `نقلة نظيفة ودقيقة من ${sideName} تحفظ كامل المرونة.`,
          neutralEn: `Clean, accurate move by ${sideName} keeping full flexibility.`,
        }),
        pickCopy({
          userAr: 'تحرك رشيق وذكي يبقي التوازن لصالحك ويحرم خصمك من أي مبادرة سهلة.',
          userEn: 'Nimble, smart play keeping the initiative contested and denying your opponent easy plans.',
          opponentAr: 'تحرك رشيق من الخصم يحرمك من خطة سهلة ويبقي الصراع متكافئاً.',
          opponentEn: 'Nimble reply by your opponent, denying you an easy plan and keeping the fight even.',
          neutralAr: `تحرك رشيق من ${sideName} يبقي الصراع متوازناً وحيوياً.`,
          neutralEn: `Nimble move by ${sideName}, keeping the battle lively and balanced.`,
        }),
      ], gameId, 'fb_best_eq')
    );
  }

  if (move.classification === 'Excellent') {
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: 'نقلة ممتازة ودقيقة تحافظ بها على إيقاعك وتبقي جميع مواردك نشطة.',
          userEn: 'Excellent, crisp move — you keep your tempo intact and every piece working smoothly.',
          opponentAr: 'نقلة ممتازة من الخصم تحافظ على تماسك موقفه ونشاط قطعه.',
          opponentEn: 'Excellent move by your opponent, keeping their setup tight and active.',
          neutralAr: `نقلة ممتازة من ${sideName} تحافظ على نشاط القطع وتماسك الموقف.`,
          neutralEn: `Excellent move by ${sideName}, keeping the pieces active and coordinated.`,
        }),
        pickCopy({
          userAr: 'اختيار ممتاز يدعم خطتك بثبات ويبقي قطعك جاهزة للتحرك السريع.',
          userEn: 'Strong, steady choice backing up your plan and keeping your pieces ready to spring.',
          opponentAr: 'اختيار ممتاز من الخصم يدعم خطته دون أي تنازلات ملموسة.',
          opponentEn: 'Very accurate choice by your opponent, supporting their plan cleanly.',
          neutralAr: `اختيار ممتاز من ${sideName} يدعم خطته بوضوح وثبات.`,
          neutralEn: `Strong choice by ${sideName}, backing up their plan cleanly.`,
        }),
        pickCopy({
          userAr: 'أداء منضبط وممتاز! تواصل البناء بثقة وتُبقي خياراتك مفتوحة.',
          userEn: 'Disciplined, sharp play — building with confidence and keeping all options open.',
          opponentAr: 'لعب منضبط وممتاز من الخصم يرفع جاهزية قطعه للنقلة التالية.',
          opponentEn: 'Disciplined, crisp move by your opponent preparing for the next phase.',
          neutralAr: `أداء منضبط وممتاز من ${sideName} يحفظ مرونة الموقف.`,
          neutralEn: `Disciplined, accurate move by ${sideName}, preserving full flexibility.`,
        }),
        pickCopy({
          userAr: 'لمسة ذكية ترفع انسجام جيشك دون أن تمنح خصمك أي هدف سهل.',
          userEn: 'Smart touch improving your army’s harmony without giving your opponent an easy target.',
          opponentAr: 'لمسة ذكية من الخصم تزيد تماسكه — راقب أين يريد توجيه ضغطه الآن.',
          opponentEn: 'Smart move by your opponent tightening their camp — watch where they aim next.',
          neutralAr: `لمسة ذكية من ${sideName} تعزز تماسك الموقف.`,
          neutralEn: `Smart positional touch by ${sideName}, tightening their setup.`,
        }),
        pickCopy({
          userAr: 'نقلة قوية وواثقة! تحافظ على زخمك وتُبقي المبادرة في متناول يدك.',
          userEn: 'Confident, punchy move keeping your momentum rolling and the initiative within reach.',
          opponentAr: 'ردّ قوي وواثق من الخصم يبقيه في قلب المنافسة بقوة.',
          opponentEn: 'Confident, punchy reply by your opponent keeping them right in the fight.',
          neutralAr: `نقلة قوية وواثقة من ${sideName} تحافظ على الزخم.`,
          neutralEn: `Confident move by ${sideName}, keeping momentum high.`,
        }),
        pickCopy({
          userAr: 'قرار عملي وفعّال يوازن بذكاء بين الهجوم وحماية نقاطك الحساسة.',
          userEn: 'Practical, effective move balancing attack with protection of your key squares.',
          opponentAr: 'قرار متوازن وممتاز من الخصم يجمع بين الحذر والنشاط.',
          opponentEn: 'Well-balanced move by your opponent blending caution with activity.',
          neutralAr: `قرار متوازن وممتاز من ${sideName} يجمع بين الأمان والنشاط.`,
          neutralEn: `Well-balanced move by ${sideName}, blending safety with activity.`,
        }),
        pickCopy({
          userAr: 'تسلسل سلس وممتاز! قطعك تتحرك بتناغم واضح يخدم خطتك العامة.',
          userEn: 'Smooth continuation — your pieces flow together nicely in service of your main plan.',
          opponentAr: 'تكملة سلسة من الخصم تحافظ على انسجام قطعه دون ثغرات.',
          opponentEn: 'Smooth continuation by your opponent keeping their pieces nicely linked.',
          neutralAr: `تكملة سلسة وممتازة من ${sideName} تعزز انسجام القطع.`,
          neutralEn: `Smooth, accurate continuation by ${sideName}.`,
        }),
        pickCopy({
          userAr: 'مستوى عالٍ من الدقة! تحافظ على ضغط هادئ ومستمر على خصمك.',
          userEn: 'High level of precision — keeping quiet, steady pressure on your opponent.',
          opponentAr: 'دقة عالية من الخصم تحافظ على ضغط هادئ ومستمر عليك.',
          opponentEn: 'High accuracy from your opponent, keeping quiet, steady pressure on you.',
          neutralAr: `دقة عالية من ${sideName} تحافظ على ضغط مستمر.`,
          neutralEn: `High accuracy by ${sideName}, maintaining steady pressure.`,
        }),
      ], gameId, 'fb_excellent')
    );
  }

  if (move.classification === 'Good') {
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: 'نقلة متماسكة وواثقة تبقي قطعك متناغمة وتدعم خطتك بهدوء.',
          userEn: 'Confident, well-grounded move keeping your pieces in sync and supporting your plan.',
          opponentAr: 'نقلة هادئة ومتماسكة من الخصم تدعم خطته دون مجازفة.',
          opponentEn: 'Calm, solid move by your opponent supporting their setup without unnecessary risks.',
          neutralAr: `نقلة متماسكة من ${sideName} تبقي القطع متناغمة وتدعم الخطة.`,
          neutralEn: `Well-grounded move by ${sideName}, keeping the pieces coordinated.`,
        }),
        pickCopy({
          userAr: 'اختيار عملي ومنطقي يحافظ على إيقاعك ويحمي موقفك من المفاجآت.',
          userEn: 'Practical, sensible choice keeping your rhythm steady and guarding against surprises.',
          opponentAr: 'لعب الخصم نقلة عملية ومنطقية تحافظ على استقرار موقفه.',
          opponentEn: 'A practical, sensible move by your opponent keeping their position steady.',
          neutralAr: `اختيار عملي ومنطقي من ${sideName} يحافظ على استقرار الرقعة.`,
          neutralEn: `Practical, sensible choice by ${sideName} keeping the position steady.`,
        }),
        pickCopy({
          userAr: 'خطوة سليمة تُحسن بها جاهزية موقفك وتُبقي المباراة تحت السيطرة.',
          userEn: 'Sound, useful move improving your setup and keeping the game well under control.',
          opponentAr: 'خطوة سليمة من الخصم تعزز جاهزية قطعه وتبقي الموقف متوازناً.',
          opponentEn: 'Sound move by your opponent gently improving their coordination.',
          neutralAr: `خطوة سليمة من ${sideName} تعزز جاهزية القطع وتبقي الموقف متوازناً.`,
          neutralEn: `Sound move by ${sideName}, quietly improving piece readiness.`,
        }),
        pickCopy({
          userAr: 'نقلة مرنة وهادئة تواصل بها البناء المنظم دون تقديم تنازلات.',
          userEn: 'Flexible, patient move continuing your buildup without giving anything away.',
          opponentAr: 'نقلة هادئة ومرنة من الخصم يواصل بها بناء موقفه بانضباط.',
          opponentEn: 'Patient, flexible move by your opponent continuing their buildup cleanly.',
          neutralAr: `نقلة مرنة من ${sideName} تواصل البناء المنظم دون تنازلات.`,
          neutralEn: `Flexible, patient move by ${sideName} continuing the buildup cleanly.`,
        }),
        pickCopy({
          userAr: 'تقدّم متزن يحفظ أمان معسكرك ويهيّئك للانقضاض حين تحين اللحظة.',
          userEn: 'Measured progress keeping your camp secure and readying you to strike when the moment comes.',
          opponentAr: 'تقدّم متزن من الخصم — فكّر كيف تخلق نشاطاً مضاداً قبل أن تكتمل خطته.',
          opponentEn: 'Measured move by your opponent — think about creating counterplay before their plan clicks.',
          neutralAr: `تقدّم متزن من ${sideName} يحفظ الترابط ويهيّئ للمرحلة التالية.`,
          neutralEn: `Measured progress by ${sideName}, staying solid for the next phase.`,
        }),
        pickCopy({
          userAr: 'قرار هادئ ومفيد؛ تتجنب المجازفة وتُبقي كل قطعة في مكانها الصحيح.',
          userEn: 'Calm, useful decision — avoiding needless risk and keeping every piece on a good square.',
          opponentAr: 'قرار هادئ من الخصم يتجنب المجازفة ويبقي موقفه صلباً.',
          opponentEn: 'Calm decision from your opponent, steering clear of trouble and staying solid.',
          neutralAr: `قرار هادئ ومفيد من ${sideName} يحافظ على صلابة الموقف.`,
          neutralEn: `Calm, useful choice by ${sideName} keeping the position solid.`,
        }),
        pickCopy({
          userAr: 'تمهيد طبيعي ومنسجم يضيف مرونة إلى موقفك دون تعقيد غير ضروري.',
          userEn: 'Natural, steady prep adding flexibility to your setup without unnecessary complications.',
          opponentAr: 'تمهيد طبيعي من الخصم يضيف مرونة لموقفه — راقب خطوته القادمة.',
          opponentEn: 'Natural prep by your opponent adding flexibility — keep an eye on their next step.',
          neutralAr: `تمهيد طبيعي من ${sideName} يمنح موقفه مزيداً من المرونة.`,
          neutralEn: `Natural preparation by ${sideName}, adding useful flexibility.`,
        }),
        pickCopy({
          userAr: 'لعب منظم وصبور! تواصل تطوير موقفك بثبات وتنتظر الفرصة المناسبة.',
          userEn: 'Patient, organized chess — steadily improving your position and waiting for the right opening.',
          opponentAr: 'يلعب الخصم بصبر وانضباط؛ لا تستعجل وحافظ على تماسكك أيضاً.',
          opponentEn: 'Your opponent plays patiently and cleanly — stay composed and keep your own structure tight.',
          neutralAr: `لعب صبور ومنظم من ${sideName} يبني الموقف بتأنٍ.`,
          neutralEn: `Patient, organized play by ${sideName}, improving the position steadily.`,
        }),
      ], gameId, 'fb_good')
    );
  }

  if (move.classification === 'Inaccuracy') {
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: `تنازل طفيف يفقدك شيئاً من الدقة ويفتح للخصم نافذة للّعب المضاد.${bestHintSentence}`,
          userEn: `A small slip that eases your grip and gives your opponent a touch of counterplay.${bestHintSentence}`,
          opponentAr: `تراخٍ طفيف من الخصم يمنحك فرصة لانتزاع المبادرة${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `A slight slip by your opponent handing you a chance to seize the initiative${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `خطأ طفيف من ${sideName} يخفف الضغط ويمنح ${otherSideName} متنفساً.${bestHintSentence}`,
          neutralEn: `Small inaccuracy by ${sideName}, easing the pressure and giving ${otherSideName} breathing room.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `نقلة أقل دقة بقليل؛ تسمح للخصم بالتقاط أنفاسه وتحسين وضع قطعه.${bestHintSentence}`,
          userEn: `Slightly imprecise — this lets your opponent catch their breath and untangle their pieces.${bestHintSentence}`,
          opponentAr: `نقلة غير دقيقة تماماً من الخصم تمنحك متنفساً لفرض إيقاعك${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Slightly imprecise play from your opponent, giving you room to step up${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `نقلة أقل دقة من ${sideName} تسمح لـ${otherSideName} بتحسين انتشاره.${bestHintSentence}`,
          neutralEn: `Slightly imprecise move by ${sideName}, letting ${otherSideName} improve coordination.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `خطأ طفيف يُبطئ زخم خطتك ويمنح خصمك فرصة لتعديل موقفه.${bestHintSentence}`,
          userEn: `Minor inaccuracy slowing down your momentum and letting your opponent equalize.${bestHintSentence}`,
          opponentAr: `خطأ طفيف من الخصم يبطئ خطته ويفسح لك المجال للضغط${punishSan ? ` بـ ${punishSan}.` : '.'}`,
          opponentEn: `Minor inaccuracy by your opponent slowing their plan and inviting pressure${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `خطأ طفيف من ${sideName} يُبطئ زخم الخطة ويفتح مجالاً للرد.${bestHintSentence}`,
          neutralEn: `Minor inaccuracy by ${sideName} slowing momentum and inviting counterplay.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `تسرّع بسيط أفقدك إيقاعاً ثميناً كان يمكنك استثماره بشكل أنشط.${bestHintSentence}`,
          userEn: `A bit hasty — you let go of useful tempo that could have kept more pressure on.${bestHintSentence}`,
          opponentAr: `تسرّع بسيط من الخصم يهديك إيقاعاً ثميناً لتنشيط قطعك${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Slightly hasty from your opponent, handing you useful tempo${punishSan ? ` via ${punishSan}.` : '.'}`,
          neutralAr: `تسرّع بسيط من ${sideName} يفقده جزءاً من الإيقاع.${bestHintSentence}`,
          neutralEn: `Slightly hasty move by ${sideName}, giving up a bit of tempo.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `لم تكن هذه أدق طريقة لمتابعة خطتك؛ كان هناك خيار أكثر نشاطاً وإزعاجاً للخصم.${bestHintSentence}`,
          userEn: `Not the sharpest follow-up — a more active move would have posed tougher problems.${bestHintSentence}`,
          opponentAr: `اختيار أقل حدة من الخصم يمنحك فرصة للتقدم وفرض أسلوبك${punishSan ? ` بـ ${punishSan}.` : '.'}`,
          opponentEn: `A softer move by your opponent, giving you a chance to step forward${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `متابعة أقل حدة من ${sideName} كانت تحتمل خياراً أنشط.${bestHintSentence}`,
          neutralEn: `Less incisive follow-up by ${sideName} where a sharper option existed.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `تفصيل صغير لكنه مؤثر: تخفف التوتر قليلاً لصالح خصمك بدلاً من إبقائه مضغوطاً.${bestHintSentence}`,
          userEn: `Small detail that matters: you ease the tension slightly in your opponent's favor.${bestHintSentence}`,
          opponentAr: `خفّف الخصم الضغط عنك قليلاً — استغل هذا المتنفس لإعادة تنظيم صفوفك${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Your opponent eased the tension slightly — use the breathing room to regroup${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `تنازل بسيط في التوتر من ${sideName} يمنح ${otherSideName} راحة إضافية.${bestHintSentence}`,
          neutralEn: `Slight concession in tension by ${sideName}, giving ${otherSideName} relief.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `نقلة مفهومة لكنها أهدأ مما يتطلبه الموقف، مما يسهل مهمة خصمك.${bestHintSentence}`,
          userEn: `Understandable idea, just a touch too quiet for the position, making life easier for your opponent.${bestHintSentence}`,
          opponentAr: `لعب الخصم نقلة أهدأ من اللازم؛ يمكنك الآن استلام زمام المبادرة${punishSan ? ` بـ ${punishSan}.` : '.'}`,
          opponentEn: `A bit too quiet from your opponent — you can grab the initiative now${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `نقلة أهدأ من اللازم من ${sideName} تسهل مهمة ${otherSideName}.${bestHintSentence}`,
          neutralEn: `Slightly too quiet from ${sideName}, making ${otherSideName}'s task easier.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `هفوة خفيفة تترك ثغرة صغيرة في الإيقاع؛ تمهّل قليلاً للبحث عن النقلة الأكثر حسماً.${bestHintSentence}`,
          userEn: `Light slip costing a touch of precision — pausing for the sharpest option pays off here.${bestHintSentence}`,
          opponentAr: `هفوة خفيفة من الخصم تفتح أمامك نافذة جيدة للتحرك بنشاط${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Light slip by your opponent opening a nice window to get active${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `هفوة خفيفة من ${sideName} تمنح ${otherSideName} فرصة للنشاط.${bestHintSentence}`,
          neutralEn: `Light inaccuracy by ${sideName}, giving ${otherSideName} a window for activity.${bestHintSentence}`,
        }),
      ], gameId, 'fb_inacc')
    );
  }

  if (move.classification === 'Mistake') {
    if (isMissedOpportunity) {
      return buildResult(
        'fallback',
        pickDeterministicVariant(move, [
          pickCopy({
            userAr: `فرصة ذهبية فائتة! كانت بين يديك تكملة أقوى تحكم بها سيطرتك على المباراة.${bestHintSentence}`,
            userEn: `Golden chance missed! You had a much punchier continuation to stay firmly in the driver's seat.${bestHintSentence}`,
            opponentAr: `أفلتت من الخصم فرصة حاسمة وأعادك من جديد إلى قلب الصراع.${bestHintSentence}`,
            opponentEn: `Your opponent let a big chance slip, welcoming you right back into the fight.${bestHintSentence}`,
            neutralAr: `فرصة فائتة من ${sideName}؛ كانت هناك تكملة أقوى تحسم الموقف.${bestHintSentence}`,
            neutralEn: `Missed opportunity by ${sideName}; a sharper continuation kept a winning edge.${bestHintSentence}`,
          }),
          pickCopy({
            userAr: `أضعت لحظة حاسمة كان يمكنك فيها فرض أفضلية رابحة واضحة.${bestHintSentence}`,
            userEn: `You let a critical moment slip when a stronger move would have kept a winning edge.${bestHintSentence}`,
            opponentAr: `تردّد الخصم وأضاع فرصة قوية، مما يمنحك متنفساً ثميناً للعودة.${bestHintSentence}`,
            opponentEn: `Your opponent hesitated and missed a strong strike, giving you valuable breathing room.${bestHintSentence}`,
            neutralAr: `أضاع ${sideName} لحظة حاسمة كانت تحفظ له أفضلية واضحة.${bestHintSentence}`,
            neutralEn: `${sideName} missed a decisive moment that preserved a clear winning advantage.${bestHintSentence}`,
          }),
          pickCopy({
            userAr: `فرصة فائتة؛ كان بمقدورك توجيه ضربة أدق قبل أن يلتقط الخصم أنفاسه.${bestHintSentence}`,
            userEn: `Missed chance — you could have struck much harder before your opponent recovered.${bestHintSentence}`,
            opponentAr: `فوّت الخصم ضربة قوية وسمح لك بإعادة توازن موقفك.${bestHintSentence}`,
            opponentEn: `Your opponent missed a strong strike, letting you regain your footing.${bestHintSentence}`,
            neutralAr: `فرصة فائتة من ${sideName} كان فيها ردّ أكثر حسماً.${bestHintSentence}`,
            neutralEn: `Missed opportunity by ${sideName} where a sharper move was available.${bestHintSentence}`,
          }),
          pickCopy({
            userAr: `كان الحل الحاسم قريباً جداً! تردّدك هنا سمح للخصم بالنجاة من ضغط كبير.${bestHintSentence}`,
            userEn: `The knockout punch was right there! Hesitating here lets your opponent slip off the hook.${bestHintSentence}`,
            opponentAr: `تردّد الخصم وتركك تفلت من ضغط كبير — اغتنم هذا التنفس!${bestHintSentence}`,
            opponentEn: `Your opponent hesitated and let you off the hook — make the most of it!${bestHintSentence}`,
            neutralAr: `تردّد من ${sideName} يترك ${otherSideName} يفلت من ضغط كبير.${bestHintSentence}`,
            neutralEn: `Hesitation by ${sideName}, letting ${otherSideName} off the hook.${bestHintSentence}`,
          }),
          pickCopy({
            userAr: `أفلت منك زمام الحسم في لحظة مؤثرة — كانت لديك نقلة أشد إيلاماً للخصم.${bestHintSentence}`,
            userEn: `The decisive grip slipped at a key moment — a much stingier move was on the board.${bestHintSentence}`,
            opponentAr: `أفلتت من الخصم نقلة موجعة كانت ستصعّب مهمتك كثيراً.${bestHintSentence}`,
            opponentEn: `Your opponent missed a painful blow that would have made life very tough for you.${bestHintSentence}`,
            neutralAr: `أفلتت من ${sideName} نقلة حاسمة في لحظة مؤثرة.${bestHintSentence}`,
            neutralEn: `${sideName} missed a decisive blow at an important moment.${bestHintSentence}`,
          }),
          pickCopy({
            userAr: `لحظة تفوق لم تكتمل! نقلة أدق كانت ستُغلق الباب أمام أي عودة لخصمك.${bestHintSentence}`,
            userEn: `An unfinished breakthrough! A sharper move would have slammed the door on any comeback.${bestHintSentence}`,
            opponentAr: `أبقى الخصم الباب مفتوحاً لك بعد أن فوّت تكملة قوية.${bestHintSentence}`,
            opponentEn: `Your opponent left the door open after missing a strong follow-up.${bestHintSentence}`,
            neutralAr: `تفوق لم يكتمل لـ${sideName} بعد تفويت تكملة قوية.${bestHintSentence}`,
            neutralEn: `Incomplete breakthrough by ${sideName} after missing a stronger follow-up.${bestHintSentence}`,
          }),
        ], gameId, 'fb_miss_m')
      );
    }
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: `تعثر ملموس يضعف تماسك موقفك ويحوّل دفة المبادرة نحو الخصم.${bestHintSentence}`,
          userEn: `Costly mistake that loosens your structure and hands the initiative to your opponent.${bestHintSentence}`,
          opponentAr: `تعثر واضح من الخصم يمنحك فرصة ممتازة لقلب الموازين${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `A clear slip by your opponent opening the door for you to take charge${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `خطأ ملموس من ${sideName} يُضعف موقفه لصالح ${otherSideName}.${bestHintSentence}`,
          neutralEn: `Clear mistake by ${sideName} shifting momentum in ${otherSideName}'s favor.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `خطأ مؤثر يفتح ثغرة في خطتك ويميل بالتقييم بوضوح لصالح الخصم.${bestHintSentence}`,
          userEn: `Noticeable mistake creating a weakness and swinging the evaluation toward your opponent.${bestHintSentence}`,
          opponentAr: `أخطأ الخصم وترك لك زمام المبادرة لتفرض أفضلية واضحة${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Your opponent stumbled, handing you a clear advantage${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `خطأ مؤثر من ${sideName} يمنح ${otherSideName} أفضلية ملموسة.${bestHintSentence}`,
          neutralEn: `Costly mistake by ${sideName}, giving ${otherSideName} a clear edge.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `نقلة مكلفة تُربك تنسيق قطعك وتمنح خصمك هدفاً واضحاً للضغط عليه.${bestHintSentence}`,
          userEn: `Expensive slip disrupting your coordination and giving your opponent a clear target.${bestHintSentence}`,
          opponentAr: `نقلة مكلفة من الخصم تُربك موقفه وتفتح أمامك طريقاً للأفضلية${punishSan ? ` بـ ${punishSan}.` : '.'}`,
          opponentEn: `Expensive slip by your opponent disrupting their setup and inviting you to press${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `نقلة مكلفة من ${sideName} تُربك تنسيق قطعه لصالح ${otherSideName}.${bestHintSentence}`,
          neutralEn: `Expensive mistake by ${sideName}, disrupting coordination in ${otherSideName}'s favor.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `هنا تراجعت دقّتك بوضوح؛ منحت خصمك وقتاً ومجالاً لفرض شروطه على الرقعة.${bestHintSentence}`,
          userEn: `A clear drop in accuracy here — you give your opponent time and room to dictate terms.${bestHintSentence}`,
          opponentAr: `تراجعت دقة الخصم هنا؛ فرصتك جاهزة لفرض شروطك فوراً${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Your opponent's accuracy dipped here — your cue to dictate terms${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `تراجع واضح في الدقة من ${sideName} يمنح ${otherSideName} فرصة للضغط.${bestHintSentence}`,
          neutralEn: `Clear dip in accuracy by ${sideName}, letting ${otherSideName} take over.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `ثغرة غير متوقعة! تخسر إيقاعاً مهماً وتضع نفسك في موقع دفاعي مزعج.${bestHintSentence}`,
          userEn: `Unexpected slip! You drop important tempo and put yourself on the back foot.${bestHintSentence}`,
          opponentAr: `ثغرة واضحة من الخصم تضعه في موقف دفاعي مزعج — اضغط عليه الآن${punishSan ? ` بـ ${punishSan}!` : '!'}`,
          opponentEn: `Clear slip by your opponent putting them on the back foot — press now${punishSan ? ` with ${punishSan}!` : '!'}`,
          neutralAr: `ثغرة ملموسة من ${sideName} تضعه في موقف دفاعي صعب.${bestHintSentence}`,
          neutralEn: `Tangible mistake by ${sideName}, putting them on the back foot.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `قرار متسرّع كلفك كثيراً من صلابة موقفك ومنح الخصم دفعة قوية.${bestHintSentence}`,
          userEn: `A rushed decision costing real solidity and giving your opponent a big boost.${bestHintSentence}`,
          opponentAr: `تسرّع الخصم ومنحك دفعة قوية لتوجيه دفة المباراة${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Your opponent rushed and handed you a strong boost to steer the game${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `قرار متسرّع من ${sideName} يمنح ${otherSideName} دفعة واضحة.${bestHintSentence}`,
          neutralEn: `Rushed decision by ${sideName}, handing ${otherSideName} a clear boost.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `نقلة غير موفقة تُضعف ترابط معسكرك وتسهل على خصمك إيجاد خطة مباشرة.${bestHintSentence}`,
          userEn: `Unfortunate choice loosening your camp and handing your opponent a straightforward plan.${bestHintSentence}`,
          opponentAr: `نقلة غير موفقة من الخصم تضعف معسكره وتمنحك خطة مباشرة وواضحة${punishSan ? ` عبر ${punishSan}.` : '.'}`,
          opponentEn: `Unfortunate move by your opponent loosening their camp and giving you a clear plan${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `نقلة غير موفقة من ${sideName} تسهّل خطة ${otherSideName}.${bestHintSentence}`,
          neutralEn: `Unfortunate mistake by ${sideName}, giving ${otherSideName} an easy plan.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `تنازل مؤلم في منتصف الصراع — كان بوسعك الإبقاء على توازنك بنقلة أدق.${bestHintSentence}`,
          userEn: `Painful concession in the heat of the battle — a sharper move kept everything balanced.${bestHintSentence}`,
          opponentAr: `تنازل مؤلم من الخصم في لحظة حساسة؛ استثمر هذا الخطأ فوراً${punishSan ? ` بـ ${punishSan}.` : '.'}`,
          opponentEn: `Painful concession by your opponent at a sensitive moment — cash in${punishSan ? ` with ${punishSan}.` : '.'}`,
          neutralAr: `تنازل مؤلم من ${sideName} في لحظة حساسة من المباراة.${bestHintSentence}`,
          neutralEn: `Painful mistake by ${sideName} at a sensitive juncture.`,
        }),
      ], gameId, 'fb_mistake')
    );
  }

  // Blunder fallback
  if (isMissedOpportunity) {
    return buildResult(
      'fallback',
      pickDeterministicVariant(move, [
        pickCopy({
          userAr: `فرصة حاسمة أفلتت من يدك؛ كانت لديك ضربة رابحة تنهي مقاومة الخصم.${bestHintSentence}`,
          userEn: `Huge missed win! A decisive blow was right there to put the game away.${bestHintSentence}`,
          opponentAr: `أهدر الخصم أفضلية حاسمة ومنحك طوق نجاة ثميناً للعودة في المباراة.${bestHintSentence}`,
          opponentEn: `Your opponent squandered a winning position, throwing you a huge lifeline!${bestHintSentence}`,
          neutralAr: `فرصة فائتة كبيرة من ${sideName} تبدّد أفضلية رابحة.${bestHintSentence}`,
          neutralEn: `Major missed opportunity by ${sideName}, letting a winning advantage slip away.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `فرصة فائتة كبيرة تبدّد أفضليتك الرابحة وتعيد الخصم إلى أجواء المباراة.${bestHintSentence}`,
          userEn: `Major missed opportunity giving away your winning advantage and letting your opponent back in.${bestHintSentence}`,
          opponentAr: `أضاع الخصم لحظة الحسم وأعاد المباراة إلى نقطة التوازن أمامك.${bestHintSentence}`,
          opponentEn: `Your opponent missed the knockout blow and let you right back into the game.${bestHintSentence}`,
          neutralAr: `أهدر ${sideName} ضربة حاسمة كانت تثبّت تفوقه الكبير.${bestHintSentence}`,
          neutralEn: `${sideName} missed a decisive winning continuation.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `أضعت تفوقاً كاسحاً في هذه النقلة؛ كانت هناك تكملة تضع الخصم في مأزق لا مفرّ منه.${bestHintSentence}`,
          userEn: `You let a crushing advantage slip — a stronger move left your opponent helpless.${bestHintSentence}`,
          opponentAr: `انقلبت الموازين لصالحك بعد أن أهدر الخصم أفضلية كبيرة كانت في متناوله.${bestHintSentence}`,
          opponentEn: `A big break for you — your opponent missed a crushing continuation.${bestHintSentence}`,
          neutralAr: `تبديد لأفضلية كاسحة من ${sideName} في لحظة حاسمة.${bestHintSentence}`,
          neutralEn: `${sideName} lets a crushing advantage slip away at a key moment.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `خسارة قاسية للحظة الحسم! كانت الضربة القاضية أمامك مباشرة على الرقعة.${bestHintSentence}`,
          userEn: `Tough miss! The winning blow was sitting right in front of you on the board.${bestHintSentence}`,
          opponentAr: `نجوت من ضربة قاضية! لم يرَ الخصم التكملة الحاسمة ومنحك فرصة جديدة.${bestHintSentence}`,
          opponentEn: `You dodged a knockout blow! Your opponent missed the killer line and gave you a second life.${bestHintSentence}`,
          neutralAr: `فوّت ${sideName} ضربة قاضية كانت تحسم الصراع فوراً.${bestHintSentence}`,
          neutralEn: `${sideName} missed a knockout continuation right on the board.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `كان الفوز في متناول يدك — هذه النقلة تُبدّد تفوقك وتعيد التوتر إلى الصفر.${bestHintSentence}`,
          userEn: `Victory was within reach — this move erases your edge and resets the tension.${bestHintSentence}`,
          opponentAr: `أهدر الخصم فوزاً كان في متناوله وأعاد لك فرصك كاملة.${bestHintSentence}`,
          opponentEn: `Your opponent let a win slip through their fingers, restoring your chances.${bestHintSentence}`,
          neutralAr: `يُفرّط ${sideName} في فوز كان في المتناول ويعيد الصراع مفتوحاً.${bestHintSentence}`,
          neutralEn: `${sideName} lets a win slip away, throwing the game wide open.${bestHintSentence}`,
        }),
        pickCopy({
          userAr: `آه — لحظة مؤلمة! أفلتت منك ضربة حاسمة كانت ستنهي كل آمال خصمك.${bestHintSentence}`,
          userEn: `Ouch — painful moment! A decisive strike that ended all resistance just slipped past.${bestHintSentence}`,
          opponentAr: `تنفّس الصعداء! فوّت الخصم ضربة حاسمة وأبقاك في أجواء المباراة.${bestHintSentence}`,
          opponentEn: `Breathe easy — your opponent missed a decisive blow and kept you in the fight.${bestHintSentence}`,
          neutralAr: `فوّت ${sideName} ضربة حاسمة كانت ستنهي المقاومة.${bestHintSentence}`,
          neutralEn: `${sideName} missed a decisive strike that would have ended resistance.${bestHintSentence}`,
        }),
      ], gameId, 'fb_miss_b')
    );
  }
  return buildResult(
    'fallback',
    pickDeterministicVariant(move, [
      pickCopy({
        userAr: `خطأ فادح يقلب موازين الرقعة بقوة لصالح الخصم.${bestHintSentence}`,
        userEn: `Serious blunder that dramatically flips the position in your opponent's favor.${bestHintSentence}`,
        opponentAr: `هفوة كبيرة من الخصم تفتح لك الباب واسعاً لحسم الموقف${opponentPunishSuffix}`,
        opponentEn: `Major blunder by your opponent — the door is wide open for you to take over${opponentPunishSuffix}`,
        neutralAr: `خطأ فادح من ${sideName} يقلب التقييم بشدة لصالح ${otherSideName}.${bestHintSentence}`,
        neutralEn: `Serious blunder by ${sideName} swinging the evaluation heavily toward ${otherSideName}.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `هفوة مكلفة للغاية تهزّ استقرار موقفك وتمنح خصمك تفوقاً حاسماً.${bestHintSentence}`,
        userEn: `Costly blunder shaking up your position and handing your opponent a decisive edge.${bestHintSentence}`,
        opponentAr: `خطأ فادح من الخصم يقلب التقييم لصالحك بشكل حاسم${opponentPunishSuffix}`,
        opponentEn: `Serious blunder by your opponent swinging the game decisively your way${opponentPunishSuffix}`,
        neutralAr: `هفوة مكلفة من ${sideName} تمنح ${otherSideName} تفوقاً حاسماً.${bestHintSentence}`,
        neutralEn: `Costly blunder by ${sideName} handing ${otherSideName} a decisive advantage.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `انزلاقة خطيرة تبدّد توازن الموقف وتضع الخصم في موقع السيطرة الكاملة.${bestHintSentence}`,
        userEn: `Critical blunder breaking the balance and putting your opponent firmly in command.${bestHintSentence}`,
        opponentAr: `انزلاقة خطيرة من الخصم تضعك في موقع السيطرة الكاملة${opponentPunishSuffix}`,
        opponentEn: `Critical blunder by your opponent putting you firmly in command${opponentPunishSuffix}`,
        neutralAr: `انزلاقة خطيرة من ${sideName} تضع ${otherSideName} في موقع السيطرة.${bestHintSentence}`,
        neutralEn: `Critical blunder by ${sideName} putting ${otherSideName} in command.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `ضربة قاسية لموقفك! هذه النقلة تمنح خصمك طريقاً مباشراً لحسم المباراة.${bestHintSentence}`,
        userEn: `Tough blow to your position — this hands your opponent a direct road to victory.${bestHintSentence}`,
        opponentAr: `هدية كبرى من الخصم! الطريق بات مفتوحاً أمامك لحسم المباراة${opponentPunishSuffix}`,
        opponentEn: `Huge gift from your opponent — the road to victory is wide open${opponentPunishSuffix}`,
        neutralAr: `هفوة قاسية من ${sideName} تفتح لـ${otherSideName} طريق الحسم.${bestHintSentence}`,
        neutralEn: `Harsh blunder by ${sideName}, handing ${otherSideName} a winning path.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `لحظة سهو مكلفة جداً! تترك موقفك مكشوفاً أمام ردّ حاسم من الخصم.${bestHintSentence}`,
        userEn: `Costly oversight — leaving your position exposed to a decisive reply.${bestHintSentence}`,
        opponentAr: `لحظة سهو مكلفة من الخصم تترك معسكره مكشوفاً أمامك${opponentPunishSuffix}`,
        opponentEn: `Costly oversight by your opponent leaving their camp wide open${opponentPunishSuffix}`,
        neutralAr: `لحظة سهو مكلفة من ${sideName} تكشف موقفه أمام ${otherSideName}.${bestHintSentence}`,
        neutralEn: `Costly oversight by ${sideName} leaving their position exposed.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `خطأ فادح يفتح ثغرة لا يمكن سدّها بسهولة ويُرجّح كفة خصمك بقوة.${bestHintSentence}`,
        userEn: `Heavy blunder opening a hole that's tough to patch and tipping the scales sharply.${bestHintSentence}`,
        opponentAr: `خطأ فادح من الخصم يفتح ثغرة كبيرة في دفاعاته${opponentPunishSuffix}`,
        opponentEn: `Heavy blunder by your opponent opening a huge hole in their defense${opponentPunishSuffix}`,
        neutralAr: `خطأ فادح من ${sideName} يفتح ثغرة كبيرة لصالح ${otherSideName}.${bestHintSentence}`,
        neutralEn: `Heavy blunder by ${sideName} opening a decisive weakness.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `تعثر حاسم في توقيت صعب؛ يفلت به زمام المباراة من يدك فجأة.${bestHintSentence}`,
        userEn: `Decisive stumble at the worst moment — control slips out of your hands all at once.${bestHintSentence}`,
        opponentAr: `تعثر حاسم من الخصم يضع زمام المباراة بالكامل بين يديك${opponentPunishSuffix}`,
        opponentEn: `Decisive stumble by your opponent handing you full control${opponentPunishSuffix}`,
        neutralAr: `تعثر حاسم من ${sideName} يغيّر مصير المباراة.${bestHintSentence}`,
        neutralEn: `Decisive stumble by ${sideName} changing the course of the game.${bestHintSentence}`,
      }),
      pickCopy({
        userAr: `نقلة كارثية تقلب المعادلة فوراً — توقف دائماً ثانية للتأكد من التهديدات قبل النقل.${bestHintSentence}`,
        userEn: `Severe blunder flipping the script instantly — a quick blunder-check before moving saves games here.${bestHintSentence}`,
        opponentAr: `خطأ فادح من الخصم يقلب المعادلة فوراً لصالحك${opponentPunishSuffix}`,
        opponentEn: `Severe blunder by your opponent flipping the script right into your hands${opponentPunishSuffix}`,
        neutralAr: `نقلة كارثية من ${sideName} تقلب المعادلة فوراً لصالح ${otherSideName}.${bestHintSentence}`,
        neutralEn: `Severe blunder by ${sideName}, flipping the game immediately.${bestHintSentence}`,
      }),
    ], gameId, 'fb_blunder')
  );
}

/**
 * Pure builder for Preview Mode step snapshots from a starting FEN and UCI PV line.
 * Validates every move sequentially on a temporary chess.js instance.
 */
export function buildPreviewLineState(params: {
  kind: PreviewModeKind;
  startFen: string;
  pvUci: string[];
  maxPlies?: number;
  titleLabel?: string;
}): PreviewLineState {
  const { kind, startFen, pvUci, maxPlies = 6, titleLabel } = params;
  const steps: PreviewStep[] = [
    {
      fen: startFen,
      moveUci: null,
      moveSan: null,
      plyOffset: 0,
    },
  ];

  const chess = safeLoadChess(startFen);
  if (chess) {
    const limit = Math.min(pvUci.length, maxPlies);
    for (let i = 0; i < limit; i++) {
      const uci = pvUci[i];
      const res = applyUciMove(chess, uci);
      if (!res) break;
      steps.push({
        fen: chess.fen(),
        moveUci: `${res.from}${res.to}${res.promotion || ''}`,
        moveSan: res.san,
        plyOffset: i + 1,
      });
    }
  }

  return {
    kind,
    startFen,
    steps,
    currentIndex: steps.length > 1 ? 1 : 0,
    titleLabel,
  };
}

export function stepPreviewLine(
  state: PreviewLineState,
  delta: number
): PreviewLineState {
  const nextIndex = Math.max(
    0,
    Math.min(state.steps.length - 1, state.currentIndex + delta)
  );
  if (nextIndex === state.currentIndex) return state;
  return {
    ...state,
    currentIndex: nextIndex,
  };
}

export function jumpPreviewLine(
  state: PreviewLineState,
  index: number
): PreviewLineState {
  const nextIndex = Math.max(0, Math.min(state.steps.length - 1, index));
  if (nextIndex === state.currentIndex) return state;
  return {
    ...state,
    currentIndex: nextIndex,
  };
}

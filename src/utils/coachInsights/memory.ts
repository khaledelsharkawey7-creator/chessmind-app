import { AnalyzedGame, GamePhase, PlayerColor } from '../../types/chess';
import { SUBTHEME_ARABIC, SUBTHEME_ENGLISH } from '../mistakeClassifier';
import { formatGamesCount } from '../i18nHelpers';
import { normalizeFenToPositionKey } from '../openingKnowledge';
import {
  BlindspotSubKind,
  COACH_INSIGHTS_MEMORY_STORAGE_KEY,
  COACH_MEMORY_EXPIRATION_RATED_GAMES,
  COACH_MEMORY_PRAISE_TTL_GAMES,
  COACH_MEMORY_PRAISE_TTL_MS,
  CoachInsight,
  CoachInsightSnoozeStore,
  CoachMemoryContextSpec,
  CoachMemoryStore,
  CoachStorageLike,
  CoachTrackedPatternEntry,
  MAX_ACTIVE_COACH_MEMORY_PATTERNS,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  MoveSpendCache,
  TILT_SESSION_MAX_GAP_MS,
} from './types';
import {
  buildTrend,
  computeAvgScorePct,
  computeClockBlunderThresholds,
  computeLossPct,
  computeMeanOpeningMetrics,
  deriveUserMoveSpends,
  filterAnalyzedRatedGames,
  formatOneDecimal,
  getGameBlundersCount,
  normalizeOpeningSlug,
  PHASE_NAMES_AR,
  PHASE_NAMES_EN,
  resolveMovePhase,
  safeCpLoss,
} from './helpers';
import { getInsightAllPatternKeys, isPatternSnoozed } from './storage';
import { classifyMoveBlindspots, detectBoardBlindspot } from './blindspots';
import { deduplicateOverlappingWeaknesses } from './dedup';
import {
  detectClockDecisionPattern,
  detectMissedWinConversion,
  detectOpeningWeakness,
  detectPhaseWeakness,
  detectTacticalThemeWeakness,
  detectTiltPattern,
} from './weaknesses';

// ============================================================================
// Strict Exposure-Verified Offline Coach Memory (`localStorage`)
// ============================================================================

export function loadCoachMemoryStore(
  storage?: CoachStorageLike | null
): CoachMemoryStore {
  const empty: CoachMemoryStore = { version: 1, tracked: {} };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(COACH_INSIGHTS_MEMORY_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.tracked ||
      typeof parsed.tracked !== 'object'
    ) {
      return empty;
    }
    return {
      version: 1,
      tracked: parsed.tracked as Record<string, CoachTrackedPatternEntry>,
    };
  } catch {
    return empty;
  }
}

export function saveCoachMemoryStore(
  storage: CoachStorageLike | null | undefined,
  store: CoachMemoryStore
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_MEMORY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function acknowledgeCoachMemoryPraise(
  storage: CoachStorageLike | null | undefined,
  sourcePatternKey: string
): CoachMemoryStore {
  const store = loadCoachMemoryStore(storage);
  const nextTracked: Record<string, CoachTrackedPatternEntry> = { ...store.tracked };
  if (nextTracked[sourcePatternKey]) {
    delete nextTracked[sourcePatternKey];
  }
  const nextStore: CoachMemoryStore = { version: 1, tracked: nextTracked };
  saveCoachMemoryStore(storage, nextStore);
  return nextStore;
}

function buildMemoryContextSpec(insight: CoachInsight): CoachMemoryContextSpec | null {
  switch (insight.detectorId) {
    case 'opening': {
      if (insight.action.kind !== 'open_opening') return null;
      return {
        kind: 'opening',
        eco: String(insight.action.eco || '').trim().toUpperCase(),
        openingSlug: normalizeOpeningSlug(insight.action.openingName),
        color: insight.action.color,
      };
    }
    case 'conversion':
      return { kind: 'conversion_plus3' };
    case 'tilt':
      return { kind: 'tilt_two_losses' };
    case 'phase': {
      const phase = insight.patternKey.replace('phase:', '') as GamePhase;
      if (phase === 'opening' || phase === 'middlegame' || phase === 'endgame') {
        return { kind: 'phase', phase };
      }
      return null;
    }
    case 'clock_decision':
      return {
        kind: 'clock',
        subKind: insight.patternKey === 'time:calculation' ? 'calculation' : 'rush',
      };
    case 'tactical_theme': {
      if (insight.action.kind !== 'open_tactics_theme') return null;
      return { kind: 'tactical_theme', theme: insight.action.theme };
    }
    case 'blindspot': {
      const sub = insight.patternKey.replace('blindspot:', '') as BlindspotSubKind;
      if (
        sub === 'long_range_sniper' ||
        sub === 'auto_recapture' ||
        sub === 'backward_move'
      ) {
        return { kind: 'blindspot', subKind: sub };
      }
      return null;
    }
    default:
      return null;
  }
}

/**
 * Returns rated games strictly newer than `(anchorCreatedAt, anchorGameId)`.
 * Immune to re-importing or deleting older historical games.
 */
export function getStrictlyNewerRatedGames(
  ratedGames: readonly AnalyzedGame[],
  anchorCreatedAt: number,
  anchorGameId: string
): AnalyzedGame[] {
  if (!Number.isFinite(anchorCreatedAt)) return [];
  return ratedGames.filter(
    (g) => (g.createdAt || 0) > anchorCreatedAt && g.gameId !== anchorGameId
  );
}

export interface TrackedPatternProgressResult {
  exposedGamesCount: number;
  improved: boolean;
  recurred: boolean;
  exposureDetailAr: string;
  exposureDetailEn: string;
  recurrenceNoteAr?: string;
  recurrenceNoteEn?: string;
}

/**
 * Evaluates True Context Exposure on strictly newer rated games for a tracked weakness.
 * Never claims improvement unless the user actually faced the exact same context cleanly.
 */
export function evaluateTrackedPatternProgress(
  entry: CoachTrackedPatternEntry,
  newerRatedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): TrackedPatternProgressResult {
  const ctx = entry.context;
  const emptyResult: TrackedPatternProgressResult = {
    exposedGamesCount: 0,
    improved: false,
    recurred: false,
    exposureDetailAr: '',
    exposureDetailEn: '',
  };

  if (newerRatedGames.length === 0) return emptyResult;

  if (ctx.kind === 'opening') {
    const matching = newerRatedGames.filter((g) => {
      const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
      if (color !== ctx.color) return false;
      const eco = String(g.eco || '').trim().toUpperCase();
      const slug = normalizeOpeningSlug(String(g.openingName || ''));
      if (ctx.eco && eco === ctx.eco) return true;
      return Boolean(ctx.openingSlug && slug === ctx.openingSlug);
    });

    if (matching.length === 0) return emptyResult;

    let exactMoveRepeats = 0;
    if (entry.repeatedOpeningMoveKey) {
      for (const g of matching) {
        if (!Array.isArray(g.moves)) continue;
        const hit = g.moves.some(
          (m) =>
            m &&
            m.isUserMove &&
            typeof m.fenBefore === 'string' &&
            m.fenBefore.trim().length > 0 &&
            `${normalizeFenToPositionKey(m.fenBefore)}|${String(m.san || '').trim()}` ===
              entry.repeatedOpeningMoveKey
        );
        if (hit) exactMoveRepeats += 1;
      }
    }

    const lossPct = computeLossPct(matching);
    const scorePct = computeAvgScorePct(matching);
    const opMetrics = computeMeanOpeningMetrics(matching);
    const cleanAcpl =
      opMetrics.avgAcpl12 === null || opMetrics.avgAcpl12 <= 38;

    const improved =
      matching.length >= 2 &&
      exactMoveRepeats === 0 &&
      lossPct <= 34 &&
      scorePct >= 60 &&
      cleanAcpl;

    const recurred =
      exactMoveRepeats >= 1 ||
      (matching.length >= 2 &&
        (lossPct >= 50 || (opMetrics.avgAcpl12 !== null && opMetrics.avgAcpl12 >= 55)));

    const moveNoteAr =
      exactMoveRepeats >= 1 && entry.repeatedOpeningMoveLabel
        ? `ذاكرة المدرب: تكررت نفس النقلة الخاطئة (${entry.repeatedOpeningMoveLabel}) مجدداً بعد آخر تنبيه — ثبّت النقلة البديلة الآن.`
        : `ذاكرة المدرب: لعبت هذا التفريع في ${formatGamesCount(matching.length, 'ar')} جديدة وما زالت الثغرة مستمرة.`;
    const moveNoteEn =
      exactMoveRepeats >= 1 && entry.repeatedOpeningMoveLabel
        ? `Coach Memory: You repeated ${entry.repeatedOpeningMoveLabel} again in a newer game since our last alert.`
        : `Coach Memory: Played ${matching.length} newer games in this line and the leak is still active.`;

    return {
      exposedGamesCount: matching.length,
      improved,
      recurred,
      exposureDetailAr: `لعبت هذا التفريع في ${formatGamesCount(matching.length, 'ar')} مصنفة جديدة دون الوقوع في الغلطة وبمعدل نقاط ${Math.round(scorePct)}%`,
      exposureDetailEn: `you played this exact line in ${matching.length} newer rated games cleanly (${Math.round(scorePct)}% score)`,
      ...(recurred
        ? { recurrenceNoteAr: moveNoteAr, recurrenceNoteEn: moveNoteEn }
        : {}),
    };
  }

  if (ctx.kind === 'conversion_plus3') {
    const plus3Games: AnalyzedGame[] = [];
    let convertedWins = 0;
    let missedAgain = 0;

    for (const g of newerRatedGames) {
      if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
      const reached = g.moves.some(
        (m) =>
          m &&
          ((typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
            (typeof m.mateAfter === 'number' && m.mateAfter > 0) ||
            (typeof m.cpBefore === 'number' && m.cpBefore >= 300) ||
            (typeof m.cpAfter === 'number' && m.cpAfter >= 300))
      );
      if (reached) {
        plus3Games.push(g);
        if (g.result === 'win') convertedWins += 1;
        else missedAgain += 1;
      }
    }

    if (plus3Games.length === 0) return emptyResult;

    const improved =
      plus3Games.length >= 2 && convertedWins / plus3Games.length >= 0.85;
    const recurred = missedAgain >= 1 && plus3Games.length >= 2;

    return {
      exposedGamesCount: plus3Games.length,
      improved,
      recurred,
      exposureDetailAr: `وصلت لأفضلية +3.0 في ${formatGamesCount(plus3Games.length, 'ar')} مصنفة جديدة وحسمت ${convertedWins} منها بنجاح`,
      exposureDetailEn: `you reached +3.0+ in ${plus3Games.length} newer rated games and converted ${convertedWins} cleanly`,
      ...(recurred
        ? {
            recurrenceNoteAr: `ذاكرة المدرب: أهدرت أفضلية +3.0 مجدداً في ${formatGamesCount(missedAgain, 'ar')} جديدة منذ آخر تنبيه.`,
            recurrenceNoteEn: `Coach Memory: You let another ${missedAgain} winning (+3.0+) game(s) slip since our last alert.`,
          }
        : {}),
    };
  }

  if (ctx.kind === 'tilt_two_losses') {
    const chronological = [...newerRatedGames].sort(
      (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
    );
    let streak = 0;
    let streakExposures = 0;
    const postStreakGames: AnalyzedGame[] = [];

    for (let i = 0; i < chronological.length; i++) {
      const g = chronological[i];
      const prev = i > 0 ? chronological[i - 1] : null;
      const gap = prev ? (g.createdAt || 0) - (prev.createdAt || 0) : Infinity;
      const sameSession =
        i > 0 && Number.isFinite(gap) && gap >= 0 && gap <= TILT_SESSION_MAX_GAP_MS;

      if (!sameSession) {
        streak = 0;
      } else if (streak >= 2) {
        postStreakGames.push(g);
      }

      if (g.result === 'loss') {
        streak += 1;
        if (streak === 2) streakExposures += 1;
      } else {
        streak = 0;
      }
    }

    if (streakExposures === 0) return emptyResult;

    const postAcc =
      postStreakGames.length > 0
        ? postStreakGames.reduce((s, g) => s + g.userAccuracy, 0) /
          postStreakGames.length
        : 100;
    const postLoss = computeLossPct(postStreakGames);

    const stoppedDisciplined =
      streakExposures >= 1 &&
      postStreakGames.length === 0 &&
      newerRatedGames.length >= 3;
    const playedCalmly =
      postStreakGames.length >= 2 && postAcc >= 78 && postLoss <= 50;
    const improved = stoppedDisciplined || playedCalmly;
    const recurred = postStreakGames.length >= 2 && postLoss >= 50 && postAcc < 75;

    return {
      exposedGamesCount: streakExposures,
      improved,
      recurred,
      exposureDetailAr: stoppedDisciplined
        ? 'طبّقت قاعدة التوقف بنجاح بعد خسارتين متتاليتين ولم تستنزف تقييمك'
        : `حافظت على هدوئك ودقة ${formatOneDecimal(postAcc)}% بعد خسارتين متتاليتين`,
      exposureDetailEn: stoppedDisciplined
        ? 'you applied the stop-loss break after 2 straight losses instead of tilt-queuing'
        : `you held ${formatOneDecimal(postAcc)}% accuracy even after consecutive losses`,
      ...(recurred
        ? {
            recurrenceNoteAr: `ذاكرة المدرب: واصلت اللعب الفوري بعد خسارتين في جلسة حديثة (${formatGamesCount(postStreakGames.length, 'ar')}) بهبوط دقة جديد.`,
            recurrenceNoteEn: `Coach Memory: Tilt-queuing recurred in ${postStreakGames.length} newer game(s) after 2 straight losses.`,
          }
        : {}),
    };
  }

  if (ctx.kind === 'phase') {
    let exposedGames = 0;
    let phaseMoves = 0;
    let cpLossSum = 0;
    let severe = 0;

    for (const g of newerRatedGames) {
      if (!Array.isArray(g.moves)) continue;
      const pMoves = g.moves.filter(
        (m) => m && m.isUserMove && resolveMovePhase(m) === ctx.phase
      );
      if (pMoves.length >= 4) {
        exposedGames += 1;
        phaseMoves += pMoves.length;
        for (const m of pMoves) {
          cpLossSum += safeCpLoss(m);
          if (m.classification === 'Blunder' || m.classification === 'Mistake') {
            severe += 1;
          }
        }
      }
    }

    if (exposedGames === 0) return emptyResult;
    const avgCp = phaseMoves > 0 ? cpLossSum / phaseMoves : 0;
    const improved =
      exposedGames >= 3 && phaseMoves >= 12 && severe <= 1 && avgCp <= 28;
    const recurred = exposedGames >= 3 && severe >= 3 && avgCp >= 45;
    const phaseAr = PHASE_NAMES_AR[ctx.phase];
    const phaseEn = PHASE_NAMES_EN[ctx.phase];

    return {
      exposedGamesCount: exposedGames,
      improved,
      recurred,
      exposureDetailAr: `خضت مرحلة ${phaseAr} في ${formatGamesCount(exposedGames, 'ar')} جديدة بدقة عالية (ACPL ${formatOneDecimal(avgCp)} cp)`,
      exposureDetailEn: `you played ${exposedGames} newer ${phaseEn.toLowerCase()}s cleanly (${formatOneDecimal(avgCp)} cp ACPL)`,
      ...(recurred
        ? {
            recurrenceNoteAr: `ذاكرة المدرب: استمرت أخطاء ${phaseAr} في ${formatGamesCount(exposedGames, 'ar')} حديثة منذ آخر تنبيه.`,
            recurrenceNoteEn: `Coach Memory: ${phaseEn} errors persisted across ${exposedGames} newer games.`,
          }
        : {}),
    };
  }

  if (ctx.kind === 'clock') {
    const clockedGames = newerRatedGames.filter(
      (g) => Number(g.initialClockSeconds) > 0 && Array.isArray(g.moves) && g.moves.length > 0
    );
    if (clockedGames.length === 0) return emptyResult;

    let matchingClockBlunders = 0;
    for (const g of clockedGames) {
      const init = Number(g.initialClockSeconds);
      const spends = deriveUserMoveSpends(g, spendCache);
      const { quickThinkMaxSec: quickMax, substantialThinkSec: substantialMin } =
        computeClockBlunderThresholds(init);
      for (const m of g.moves) {
        if (!m || !m.isUserMove || m.classification !== 'Blunder') continue;
        const spend = spends.get(m.ply) ?? null;
        const remRatio =
          typeof m.clockSeconds === 'number' ? m.clockSeconds / init : null;
        if (ctx.subKind === 'calculation' && spend !== null && spend >= substantialMin) {
          matchingClockBlunders += 1;
        } else if (
          ctx.subKind === 'rush' &&
          remRatio !== null &&
          remRatio > 0.5 &&
          (spend === null || spend <= quickMax)
        ) {
          matchingClockBlunders += 1;
        }
      }
    }

    const improved = clockedGames.length >= 4 && matchingClockBlunders === 0;
    const recurred = clockedGames.length >= 3 && matchingClockBlunders >= 2;

    return {
      exposedGamesCount: clockedGames.length,
      improved,
      recurred,
      exposureDetailAr: `لعبت ${formatGamesCount(clockedGames.length, 'ar')} مصنفة جديدة بدون أي خطأ فادح من هذا النمط`,
      exposureDetailEn: `you played ${clockedGames.length} newer clocked games with zero blunders of this type`,
      ...(recurred
        ? {
            recurrenceNoteAr: `ذاكرة المدرب: تكرر نمط الساعة نفسه (${matchingClockBlunders} أخطاء فادحة) في مبارياتك الأحدث.`,
            recurrenceNoteEn: `Coach Memory: ${matchingClockBlunders} more blunders of this clock pattern occurred in newer games.`,
          }
        : {}),
    };
  }

  if (ctx.kind === 'tactical_theme') {
    const gamesWithMoves = newerRatedGames.filter(
      (g) => Array.isArray(g.moves) && g.moves.some((m) => m && m.isUserMove)
    );
    if (gamesWithMoves.length === 0) return emptyResult;

    let hits = 0;
    let totalBlunders = 0;
    for (const g of gamesWithMoves) {
      totalBlunders += getGameBlundersCount(g);
      for (const m of g.moves) {
        if (!m || !m.isUserMove) continue;
        if (m.classification !== 'Mistake' && m.classification !== 'Blunder') continue;
        if (m.mistakeAnnotation?.subTheme === ctx.theme) hits += 1;
      }
    }

    const improved =
      gamesWithMoves.length >= 4 &&
      hits === 0 &&
      totalBlunders / gamesWithMoves.length <= 0.6;
    const recurred = gamesWithMoves.length >= 3 && hits >= 2;

    return {
      exposedGamesCount: gamesWithMoves.length,
      improved,
      recurred,
      exposureDetailAr: `خضت ${formatGamesCount(gamesWithMoves.length, 'ar')} مصنفة جديدة دون الوقوع في «${SUBTHEME_ARABIC[ctx.theme]}»`,
      exposureDetailEn: `you completed ${gamesWithMoves.length} newer rated games with zero ${SUBTHEME_ENGLISH[ctx.theme]} errors`,
      ...(recurred
        ? {
            recurrenceNoteAr: `ذاكرة المدرب: تكررت أخطاء «${SUBTHEME_ARABIC[ctx.theme]}» (${hits} مرات) في مبارياتك الأحدث.`,
            recurrenceNoteEn: `Coach Memory: ${SUBTHEME_ENGLISH[ctx.theme]} recurred ${hits} time(s) in your newer games.`,
          }
        : {}),
    };
  }

  // ctx.kind === 'blindspot'
  const liveGames = newerRatedGames.filter(
    (g) =>
      Array.isArray(g.moves) &&
      g.moves.some(
        (m) =>
          m &&
          m.isUserMove &&
          typeof m.fenBefore === 'string' &&
          m.fenBefore.trim().length > 0 &&
          Math.abs(m.cpBefore) <= 400
      )
  );
  if (liveGames.length === 0) return emptyResult;

  let blindHits = 0;
  for (const g of liveGames) {
    const spends = deriveUserMoveSpends(g, spendCache);
    for (let mIdx = 0; mIdx < g.moves.length; mIdx++) {
      const m = g.moves[mIdx];
      if (!m || !m.isUserMove) continue;
      const prev = mIdx > 0 ? g.moves[mIdx - 1] ?? null : null;
      const kinds = classifyMoveBlindspots(g, m, prev, spends.get(m.ply) ?? null);
      if (kinds.includes(ctx.subKind)) blindHits += 1;
    }
  }

  const improved = liveGames.length >= 4 && blindHits === 0;
  const recurred = liveGames.length >= 2 && blindHits >= 2;

  return {
    exposedGamesCount: liveGames.length,
    improved,
    recurred,
    exposureDetailAr: `لعبت ${formatGamesCount(liveGames.length, 'ar')} مصنفة جديدة بيقظة بصرية تامة دون تكرار هذه النقطة العمياء`,
    exposureDetailEn: `you played ${liveGames.length} newer rated games without repeating this visual blindspot`,
    ...(recurred
      ? {
          recurrenceNoteAr: `ذاكرة المدرب: تكررت نفس النقطة العمياء (${blindHits} مرات) في مبارياتك الأحدث.`,
          recurrenceNoteEn: `Coach Memory: This exact blindspot recurred ${blindHits} time(s) in newer games.`,
        }
      : {}),
  };
}

export function collectBaseWeaknesses(
  ratedGames: readonly AnalyzedGame[],
  spendCache: MoveSpendCache = new WeakMap()
): CoachInsight[] {
  const raw = [
    detectOpeningWeakness(ratedGames),
    detectPhaseWeakness(ratedGames),
    detectClockDecisionPattern(ratedGames, spendCache),
    detectMissedWinConversion(ratedGames, spendCache),
    detectTacticalThemeWeakness(ratedGames, spendCache),
    detectBoardBlindspot(ratedGames, spendCache),
    detectTiltPattern(ratedGames),
  ].filter((c): c is CoachInsight => c !== null);

  return deduplicateOverlappingWeaknesses(raw);
}

/**
 * Updates persistent Coach Memory strictly against the user's FULL rated game history
 * (immune to temporary UI platform/speed filters), enforcing:
 * - Cap of 3 active tracked patterns
 * - Auto-archive after 18 newer rated games without resolution
 * - Praise TTL of 3 newer rated games or 48 hours
 * - Respect for user Snooze
 */
export function syncCoachMemoryStore(
  storage: CoachStorageLike | null | undefined,
  allGames: readonly AnalyzedGame[],
  options: { snoozeStore?: CoachInsightSnoozeStore | null; nowMs?: number } = {}
): CoachMemoryStore {
  const existing = loadCoachMemoryStore(storage);
  const allRated = filterAnalyzedRatedGames(allGames);
  if (allRated.length < MIN_RATED_GAMES_FOR_INSIGHTS) {
    return existing;
  }

  const nowMs = options.nowMs ?? Date.now();
  const snoozeStore = options.snoozeStore ?? null;
  const nextTracked: Record<string, CoachTrackedPatternEntry> = {};

  // 1. Evaluate, transition, or expire currently tracked entries
  for (const [key, entry] of Object.entries(existing.tracked)) {
    if (!entry || !entry.context) continue;

    if (typeof entry.resolvedAtMs === 'number') {
      const gamesSincePraise =
        allRated.length - (entry.resolvedAtRatedCount ?? allRated.length);
      const ageMs = Math.max(0, nowMs - entry.resolvedAtMs);
      if (
        entry.praiseDismissed ||
        gamesSincePraise >= COACH_MEMORY_PRAISE_TTL_GAMES ||
        ageMs > COACH_MEMORY_PRAISE_TTL_MS
      ) {
        continue;
      }
      nextTracked[key] = entry;
      continue;
    }

    const newer = getStrictlyNewerRatedGames(
      allRated,
      entry.anchorCreatedAt,
      entry.anchorGameId
    );
    const progress = evaluateTrackedPatternProgress(entry, newer);

    if (progress.improved) {
      nextTracked[key] = {
        ...entry,
        resolvedAtMs: nowMs,
        resolvedAtRatedCount: allRated.length,
        praiseDismissed: false,
      };
    } else if (newer.length >= COACH_MEMORY_EXPIRATION_RATED_GAMES) {
      // Auto-archive stale unverified patterns so localStorage stays lean
      continue;
    } else {
      nextTracked[key] = entry;
    }
  }

  // 2. Track new top non-snoozed weaknesses up to MAX_ACTIVE_COACH_MEMORY_PATTERNS = 3
  const activeWeaknesses = collectBaseWeaknesses(allRated).sort(
    (a, b) => b.severityScore - a.severityScore
  );
  const newestGame = allRated[0];

  for (const cand of activeWeaknesses) {
    const existingEntry = nextTracked[cand.patternKey];
    if (existingEntry) {
      if (
        !existingEntry.resolvedAtMs &&
        cand.repeatedOpeningMoveKey &&
        !existingEntry.repeatedOpeningMoveKey
      ) {
        nextTracked[cand.patternKey] = {
          ...existingEntry,
          repeatedOpeningMoveKey: cand.repeatedOpeningMoveKey,
          repeatedOpeningMoveLabel: cand.repeatedOpeningMoveLabel,
        };
      }
      continue;
    }

    if (Object.keys(nextTracked).length >= MAX_ACTIVE_COACH_MEMORY_PATTERNS) {
      break;
    }
    if (
      getInsightAllPatternKeys(cand).some((k) =>
        isPatternSnoozed(snoozeStore, k, allRated.length)
      )
    ) {
      continue;
    }

    const context = buildMemoryContextSpec(cand);
    if (!context) continue;

    nextTracked[cand.patternKey] = {
      patternKey: cand.patternKey,
      detectorId: cand.detectorId,
      titleAr: cand.titleAr,
      titleEn: cand.titleEn,
      categoryBadgeAr: cand.categoryBadgeAr,
      categoryBadgeEn: cand.categoryBadgeEn,
      context,
      anchorCreatedAt: newestGame.createdAt || 0,
      anchorGameId: newestGame.gameId,
      anchorRatedCount: allRated.length,
      recordedAtMs: nowMs,
      ...(cand.repeatedOpeningMoveKey
        ? {
            repeatedOpeningMoveKey: cand.repeatedOpeningMoveKey,
            repeatedOpeningMoveLabel: cand.repeatedOpeningMoveLabel,
          }
        : {}),
    };
  }

  const nextStore: CoachMemoryStore = { version: 1, tracked: nextTracked };
  saveCoachMemoryStore(storage, nextStore);
  return nextStore;
}

export function buildVerifiedMemoryPraiseInsight(
  entry: CoachTrackedPatternEntry,
  progress: TrackedPatternProgressResult,
  newerGames: readonly AnalyzedGame[],
  isGlobalRatedScope: boolean = false
): CoachInsight {
  const recentIds = newerGames.slice(0, 5).map((g) => g.gameId);
  const detailAr =
    progress.exposureDetailAr ||
    `تجاوزت هذه الثغرة عملياً في مبارياتك المصنفة الأحدث`;
  const detailEn =
    progress.exposureDetailEn ||
    `you handled this exact context cleanly in your newer rated games`;

  return {
    detectorId: 'coach_memory',
    patternKey: `memory:improved:${entry.patternKey}`,
    memorySourcePatternKey: entry.patternKey,
    ...(isGlobalRatedScope
      ? {
          isGlobalRatedScope: true,
          scopeBadgeAr: 'على إجمالي المصنّف',
          scopeBadgeEn: 'All rated history',
        }
      : {}),
    severityScore: 41,
    severity: 'positive',
    titleAr: `تحديث من المدرب: تجاوزت مشكلة «${entry.categoryBadgeAr}»`,
    titleEn: `Coach Follow-Up: ${entry.categoryBadgeEn} Leak Resolved`,
    categoryBadgeAr: 'ذاكرة المدرب',
    categoryBadgeEn: 'Coach Memory',
    messageAr: `منذ تنبيهنا السابق حول «${entry.titleAr}»، ${detailAr}. تحسّن مبني على تعرّض حقيقي لنفس الموقف!`,
    messageEn: `Since our earlier alert on "${entry.titleEn}", ${detailEn}. Verified improvement under real exposure!`,
    prescriptionAr:
      'ثبّت هذه العادة الإيجابية وانتقل للنصيحة التالية في البطاقة إن وجدت.',
    prescriptionEn:
      'Keep this habit locked in and move on to your next priority insight if any.',
    trend: buildTrend('improving'),
    stats: [
      {
        labelAr: 'تعرّض حقيقي',
        labelEn: 'Real Exposure',
        value: String(Math.max(2, progress.exposedGamesCount)),
      },
      {
        labelAr: 'الحالة',
        labelEn: 'Status',
        value: 'OK',
      },
    ],
    evidenceGameIds: recentIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'المباريات الحديثة بعد تحسّن النمط',
      drawerTitleEn: 'Recent Rated Games After Pattern Improvement',
      gameIds: recentIds,
      labelAr: 'عرض المباريات الحديثة',
      labelEn: 'View Recent Games',
    },
  };
}

import { AnalyzedGame } from '../types/chess';
import {
  COACH_MEMORY_PRAISE_TTL_GAMES,
  COACH_MEMORY_PRAISE_TTL_MS,
  CoachInsight,
  CoachInsightMemoryFollowUp,
  CoachInsightsEvaluation,
  EvaluateCoachInsightsOptions,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  MoveSpendCache,
} from './coachInsights/types';
import { filterAnalyzedRatedGames } from './coachInsights/helpers';
import { detectPositiveProgress } from './coachInsights/weaknesses';
import { getInsightAllPatternKeys, isPatternSnoozed } from './coachInsights/storage';
import {
  buildVerifiedMemoryPraiseInsight,
  collectBaseWeaknesses,
  evaluateTrackedPatternProgress,
  getStrictlyNewerRatedGames,
} from './coachInsights/memory';
import { evaluateCoachStrengths } from './coachInsights/strengths';

export * from './coachInsights/types';
export { filterAnalyzedRatedGames } from './coachInsights/helpers';
export {
  detectOpeningWeakness,
  detectPhaseWeakness,
  detectClockDecisionPattern,
  detectMissedWinConversion,
  detectTacticalThemeWeakness,
  detectTiltPattern,
  detectPositiveProgress,
} from './coachInsights/weaknesses';
export {
  loadCoachInsightCooldownStore,
  loadCoachInsightSnoozeStore,
  saveCoachInsightSnoozeStore,
  isPatternSnoozed,
  getSnoozeRemainingGames,
  getInsightAllPatternKeys,
  snoozeCoachInsightPattern,
  snoozeCoachInsight,
  clearSnoozedCoachInsights,
  hasLegacyDismissedInsights,
  loadCoachInsightsHidden,
  saveCoachInsightsHidden,
} from './coachInsights/storage';
export { classifyMoveBlindspots, detectBoardBlindspot } from './coachInsights/blindspots';
export { deduplicateOverlappingWeaknesses } from './coachInsights/dedup';
export {
  loadCoachMemoryStore,
  saveCoachMemoryStore,
  acknowledgeCoachMemoryPraise,
  getStrictlyNewerRatedGames,
  evaluateTrackedPatternProgress,
  syncCoachMemoryStore,
} from './coachInsights/memory';
export type { TrackedPatternProgressResult } from './coachInsights/memory';
export {
  OPENING_STRENGTH_PRIOR_GAMES,
  EARLY_OPENING_BLUNDER_CP_THRESHOLD,
  computeMinBestOpeningSampleGames,
  computeOpeningStrengthScore,
  isDubiousOpponentOpening,
  computeMeanEarlyPlayerCp,
  detectPhaseOrConversionStrength,
  detectBestOpeningStrength,
  detectCalmThinkingStrength,
  detectAccuracyTacticsStrength,
  evaluateCoachStrengths,
} from './coachInsights/strengths';

/**
 * Runs all offline baseline-relative & geometric detectors strictly over analyzed Rated games,
 * fuses overlapping error-bucket echoes, applies strict exposure-verified Coach Memory,
 * separates snoozed patterns, evaluates Strengths, and returns all candidates and active insights.
 */
export function evaluateCoachInsights(
  games: readonly AnalyzedGame[],
  options: EvaluateCoachInsightsOptions = {}
): CoachInsightsEvaluation {
  const ratedGames = filterAnalyzedRatedGames(games);
  const ratedGamesCount = ratedGames.length;
  const memoryRatedPool = options.allGamesForMemory
    ? filterAnalyzedRatedGames(options.allGamesForMemory)
    : ratedGames;
  const snoozeRatedCount = memoryRatedPool.length;

  if (ratedGamesCount < MIN_RATED_GAMES_FOR_INSIGHTS) {
    return {
      ratedGamesCount,
      snoozeRatedCount,
      minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
      allCandidates: [],
      visibleCandidates: [],
      snoozedCandidates: [],
      activeInsight: null,
      strengths: [],
      activeStrength: null,
    };
  }

  const snoozeStore = options.snoozeStore ?? null;
  const memoryStore = options.memoryStore ?? null;
  const nowMs = options.nowMs ?? Date.now();
  const isNarrowScope =
    Boolean(options.isNarrowFilterActive) ||
    (Boolean(options.allGamesForMemory) && ratedGamesCount < memoryRatedPool.length);

  const spendCache: MoveSpendCache = new WeakMap();
  let weaknessCandidates = collectBaseWeaknesses(ratedGames, spendCache);
  const memoryPraiseCandidates: CoachInsight[] = [];

  if (memoryStore && memoryRatedPool.length >= MIN_RATED_GAMES_FOR_INSIGHTS) {
    const recurrenceByPattern = new Map<string, CoachInsightMemoryFollowUp>();

    for (const entry of Object.values(memoryStore.tracked)) {
      if (!entry || !entry.context) continue;
      // Respect user snooze: never nag or push memory follow-ups on snoozed patterns
      if (
        isPatternSnoozed(snoozeStore, entry.patternKey, snoozeRatedCount) ||
        isPatternSnoozed(snoozeStore, entry.patternKey, ratedGamesCount)
      ) {
        continue;
      }

      const newer = getStrictlyNewerRatedGames(
        memoryRatedPool,
        entry.anchorCreatedAt,
        entry.anchorGameId
      );
      const progress = evaluateTrackedPatternProgress(entry, newer, spendCache);

      const isResolvedValid =
        !entry.praiseDismissed &&
        (progress.improved ||
          (typeof entry.resolvedAtMs === 'number' &&
            memoryRatedPool.length -
              (entry.resolvedAtRatedCount ?? memoryRatedPool.length) <
              COACH_MEMORY_PRAISE_TTL_GAMES &&
            Math.max(0, nowMs - entry.resolvedAtMs) <= COACH_MEMORY_PRAISE_TTL_MS));

      if (isResolvedValid) {
        memoryPraiseCandidates.push(
          buildVerifiedMemoryPraiseInsight(entry, progress, newer, isNarrowScope)
        );
      } else if (
        progress.recurred &&
        progress.recurrenceNoteAr &&
        progress.recurrenceNoteEn
      ) {
        recurrenceByPattern.set(entry.patternKey, {
          kind: 'recurrence',
          exposedNewerGames: progress.exposedGamesCount,
          noteAr: progress.recurrenceNoteAr,
          noteEn: progress.recurrenceNoteEn,
          ...(isNarrowScope ? { isGlobalRatedScope: true } : {}),
        });
      }
    }

    if (recurrenceByPattern.size > 0) {
      weaknessCandidates = weaknessCandidates.map((cand) => {
        for (const k of getInsightAllPatternKeys(cand)) {
          const followUp = recurrenceByPattern.get(k);
          if (followUp) {
            return { ...cand, memoryFollowUp: followUp };
          }
        }
        return cand;
      });
    }
  }

  const positiveCandidate = detectPositiveProgress(
    ratedGames,
    weaknessCandidates.length > 0
  );

  const rawCandidates: CoachInsight[] = [
    ...weaknessCandidates,
    ...memoryPraiseCandidates,
    ...(positiveCandidate ? [positiveCandidate] : []),
  ];

  rawCandidates.sort((a, b) => {
    if (b.severityScore !== a.severityScore) {
      return b.severityScore - a.severityScore;
    }
    return a.patternKey.localeCompare(b.patternKey);
  });

  const visibleCandidates: CoachInsight[] = [];
  const snoozedCandidates: CoachInsight[] = [];

  for (const candidate of rawCandidates) {
    const isCandidateSnoozed =
      isPatternSnoozed(snoozeStore, candidate.patternKey, snoozeRatedCount) ||
      (candidate.memorySourcePatternKey
        ? isPatternSnoozed(
            snoozeStore,
            candidate.memorySourcePatternKey,
            snoozeRatedCount
          )
        : false);

    if (isCandidateSnoozed) {
      snoozedCandidates.push(candidate);
    } else {
      visibleCandidates.push(candidate);
    }
  }

  const strengthsEval = evaluateCoachStrengths(ratedGames, spendCache);

  return {
    ratedGamesCount,
    snoozeRatedCount,
    minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
    allCandidates: rawCandidates,
    visibleCandidates,
    snoozedCandidates,
    activeInsight: visibleCandidates[0] ?? null,
    strengths: strengthsEval.strengths,
    activeStrength: strengthsEval.activeStrength,
  };
}

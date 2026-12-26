import { Chess } from 'chess.js';
import { AnalyzedGame, AnalyzedMove, GamePhase, PlayerColor, TacticalSubTheme } from '../types/chess';
import {
  detectGamePhase,
  PIECE_ARABIC_NAMES,
  PIECE_ENGLISH_NAMES,
  SUBTHEME_ARABIC,
  SUBTHEME_ENGLISH,
  uciToSan,
} from './mistakeClassifier';
import { formatGamesCount, formatMistakesCount } from './i18nHelpers';
import { normalizeFenToPositionKey } from './openingKnowledge';
import { extractOpeningFamily } from './analyticsEngine';

export type CoachDetectorId =
  | 'opening'
  | 'phase'
  | 'clock_decision'
  | 'conversion'
  | 'tactical_theme'
  | 'blindspot'
  | 'tilt'
  | 'coach_memory'
  | 'positive';
export type CoachStrengthKind =
  | 'phase'
  | 'conversion'
  | 'opening'
  | 'calm_thinking'
  | 'accuracy_tactics';
export type CoachInsightSeverity = 'high' | 'medium' | 'positive';
export type CoachInsightTrendDirection = 'improving' | 'worsening' | 'stable';
export type BlindspotSubKind =
  | 'long_range_sniper'
  | 'auto_recapture'
  | 'backward_move';

export interface CoachInsightTrend {
  direction: CoachInsightTrendDirection;
  labelAr: string;
  labelEn: string;
  detailAr?: string;
  detailEn?: string;
}

export interface CoachInsightStat {
  labelAr: string;
  labelEn: string;
  value: string;
}

export interface CoachInsightSpotlight {
  gameId: string;
  ply: number;
  moveNumber: number;
  opponentName: string;
  playedSan: string;
  bestSan?: string;
  summaryAr: string;
  summaryEn: string;
}

export interface CoachInsightMemoryFollowUp {
  kind: 'recurrence';
  exposedNewerGames: number;
  noteAr: string;
  noteEn: string;
  isGlobalRatedScope?: boolean;
}

export type CoachInsightAction =
  | {
      kind: 'open_opening';
      eco: string;
      openingName: string;
      /** When set, filters Openings tab strictly to this Opening Family (`extractOpeningFamily`). */
      familyName?: string;
      /** When true, ensures the Openings tab is scoped to Rated games so counts match the card. */
      ratedOnly?: boolean;
      color: PlayerColor;
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_openings_trainer';
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_tactics_phase';
      phase: GamePhase | 'all';
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_tactics_theme';
      theme: TacticalSubTheme;
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_games_drawer';
      drawerTitleAr: string;
      drawerTitleEn: string;
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    };

export interface CoachInsight {
  detectorId: CoachDetectorId;
  /** Set on Strengths-mode insights to distinguish positive strength types. */
  strengthKind?: CoachStrengthKind;
  patternKey: string;
  /** Secondary overlapping pattern keys fused into this causal card (snoozed together). */
  mergedPatternKeys?: string[];
  severityScore: number; // 0..100
  severity: CoachInsightSeverity;
  titleAr: string;
  titleEn: string;
  categoryBadgeAr: string;
  categoryBadgeEn: string;
  messageAr: string;
  messageEn: string;
  prescriptionAr: string;
  prescriptionEn: string;
  trend?: CoachInsightTrend;
  spotlight?: CoachInsightSpotlight;
  memoryFollowUp?: CoachInsightMemoryFollowUp;
  memorySourcePatternKey?: string;
  /** Set on Coach Memory insights when evaluated against full rated history while a narrow UI filter is active. */
  isGlobalRatedScope?: boolean;
  scopeBadgeAr?: string;
  scopeBadgeEn?: string;
  repeatedOpeningMoveKey?: string;
  repeatedOpeningMoveLabel?: string;
  evidenceMoveKeys?: string[];
  stats: CoachInsightStat[];
  evidenceGameIds: string[];
  action: CoachInsightAction;
}

export interface CoachInsightMemoryEntry {
  patternKey: string;
  detectorId: CoachDetectorId;
  showCount: number;
  lastShownAtMs: number;
  lastShownRatedCount: number;
  acknowledgedAtMs?: number;
  acknowledgedRatedCount?: number;
  dismissedAtMs?: number;
  dismissedRatedCount?: number;
}

export interface CoachInsightCooldownStore {
  version: 1;
  entries: Record<string, CoachInsightMemoryEntry>;
}

export interface CoachInsightSnoozeEntry {
  patternKey: string;
  snoozedAtMs: number;
  snoozedAtRatedCount: number;
  resumeAfterRatedCount: number;
}

export interface CoachInsightSnoozeStore {
  version: 1;
  entries: Record<string, CoachInsightSnoozeEntry>;
}

export type CoachMemoryContextSpec =
  | { kind: 'opening'; eco: string; openingSlug: string; color: PlayerColor }
  | { kind: 'conversion_plus3' }
  | { kind: 'tilt_two_losses' }
  | { kind: 'phase'; phase: GamePhase }
  | { kind: 'clock'; subKind: 'rush' | 'calculation' }
  | { kind: 'tactical_theme'; theme: TacticalSubTheme }
  | { kind: 'blindspot'; subKind: BlindspotSubKind };

export interface CoachTrackedPatternEntry {
  patternKey: string;
  detectorId: CoachDetectorId;
  titleAr: string;
  titleEn: string;
  categoryBadgeAr: string;
  categoryBadgeEn: string;
  context: CoachMemoryContextSpec;
  anchorCreatedAt: number;
  anchorGameId: string;
  anchorRatedCount: number;
  recordedAtMs: number;
  repeatedOpeningMoveKey?: string;
  repeatedOpeningMoveLabel?: string;
  resolvedAtMs?: number;
  resolvedAtRatedCount?: number;
  praiseDismissed?: boolean;
}

export interface CoachMemoryStore {
  version: 1;
  tracked: Record<string, CoachTrackedPatternEntry>;
}

export type CoachStorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface EvaluateCoachInsightsOptions {
  nowMs?: number;
  snoozeStore?: CoachInsightSnoozeStore | null;
  memoryStore?: CoachMemoryStore | null;
  allGamesForMemory?: readonly AnalyzedGame[] | null;
  isNarrowFilterActive?: boolean;
}

export interface CoachStrengthsEvaluation {
  ratedGamesCount: number;
  minRatedGamesRequired: number;
  strengths: CoachInsight[];
  activeStrength: CoachInsight | null;
}

export interface CoachInsightsEvaluation {
  ratedGamesCount: number;
  /** Rated games count used for Snooze duration tracking (full history when allGamesForMemory is provided). */
  snoozeRatedCount: number;
  minRatedGamesRequired: number;
  allCandidates: CoachInsight[];
  visibleCandidates: CoachInsight[];
  snoozedCandidates: CoachInsight[];
  activeInsight: CoachInsight | null;
  strengths: CoachInsight[];
  activeStrength: CoachInsight | null;
}

export const COACH_INSIGHTS_HIDDEN_STORAGE_KEY = 'chessmind_coach_insights_hidden_v1';
export const COACH_INSIGHTS_COOLDOWN_STORAGE_KEY = 'chessmind_coach_insights_cooldown_v1';
export const COACH_INSIGHTS_SNOOZE_STORAGE_KEY = 'chessmind_coach_insights_snooze_v1';
export const COACH_INSIGHTS_MEMORY_STORAGE_KEY = 'chessmind_coach_insights_memory_v1';
export const LEGACY_READINESS_DISMISS_STORAGE_KEY = 'chessmind_daily_readiness_dismissed_date';
export const MIN_RATED_GAMES_FOR_INSIGHTS = 8;
export const RECENT_RATED_WINDOW = 15;
export const MIN_OPENING_SAMPLE_GAMES = 4;
export const SNOOZE_RATED_GAMES_DURATION = 5;
export const TILT_SESSION_MAX_GAP_MS = 30 * 60_000;
export const MAX_ACTIVE_COACH_MEMORY_PATTERNS = 3;
export const COACH_MEMORY_EXPIRATION_RATED_GAMES = 18;
export const COACH_MEMORY_PRAISE_TTL_GAMES = 3;
export const COACH_MEMORY_PRAISE_TTL_MS = 48 * 3_600_000;

const PIECE_MAT_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const GENERIC_OPENING_NAMES = new Set([
  '',
  '?',
  'unknown',
  'unknown opening',
  'افتتاحية غير مصنفة',
  'standard opening',
  'chess.com opening',
  'افتتاحية pgn',
]);

function clampScore(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function buildTrend(
  direction: CoachInsightTrendDirection,
  detailAr?: string,
  detailEn?: string,
  positiveStable: boolean = false
): CoachInsightTrend {
  if (direction === 'improving') {
    return {
      direction,
      labelAr: 'يتحسن',
      labelEn: 'Improving',
      ...(detailAr ? { detailAr } : {}),
      ...(detailEn ? { detailEn } : {}),
    };
  }
  if (direction === 'worsening') {
    return {
      direction,
      labelAr: 'يتفاقم',
      labelEn: 'Worsening',
      ...(detailAr ? { detailAr } : {}),
      ...(detailEn ? { detailEn } : {}),
    };
  }
  return {
    direction: 'stable',
    labelAr: positiveStable ? 'مستقر وقوي' : 'مستمر',
    labelEn: positiveStable ? 'Steady & Strong' : 'Ongoing',
    ...(detailAr ? { detailAr } : {}),
    ...(detailEn ? { detailEn } : {}),
  };
}

function getGameBlundersCount(game: AnalyzedGame): number {
  if (Array.isArray(game.moves) && game.moves.length > 0) {
    const fromMoves = game.moves.filter(
      (m) => m && m.isUserMove && m.classification === 'Blunder'
    ).length;
    if (Number.isFinite(game.blunders) && game.blunders > fromMoves) {
      return game.blunders;
    }
    return fromMoves;
  }
  return Number.isFinite(game.blunders) && game.blunders >= 0 ? game.blunders : 0;
}

function formatOneDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatSignedPawns(cp: number): string {
  if (!Number.isFinite(cp)) return '+0.0';
  const capped = Math.min(9.9, Math.max(-9.9, cp / 100));
  return `${capped >= 0 ? '+' : ''}${capped.toFixed(1)}`;
}

function safeCpLoss(move: AnalyzedMove): number {
  if (typeof move.cpLoss === 'number' && Number.isFinite(move.cpLoss)) {
    return Math.max(0, Math.min(1000, move.cpLoss));
  }
  return 0;
}

function resolveBestMoveSan(move: AnalyzedMove): string | undefined {
  if (typeof move.bestMoveSan === 'string' && move.bestMoveSan.trim().length > 0) {
    const clean = move.bestMoveSan.trim();
    if (clean !== move.san) return clean;
  }
  if (
    typeof move.fenBefore === 'string' &&
    move.fenBefore.trim().length > 0 &&
    typeof move.bestMoveUci === 'string' &&
    move.bestMoveUci.trim().length >= 4
  ) {
    const converted = uciToSan(move.fenBefore, move.bestMoveUci.trim());
    if (converted && converted !== move.bestMoveUci && converted !== move.san) {
      return converted;
    }
  }
  return undefined;
}

function formatMoveLabel(move: AnalyzedMove, fallbackColor?: PlayerColor): string {
  const num =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil((move.ply || 1) / 2));
  const color = move.color || fallbackColor || 'white';
  const sep = color === 'black' ? '...' : '.';
  return `${num}${sep}${move.san || move.uci || '?'}`;
}

function deriveUserMoveSpends(game: AnalyzedGame): Map<number, number> {
  const map = new Map<number, number>();
  if (!Array.isArray(game.moves) || game.moves.length === 0) return map;
  const initialClock = Number(game.initialClockSeconds);
  const hasInit = Number.isFinite(initialClock) && initialClock > 0;
  const inc = Number.isFinite(game.incrementSeconds)
    ? Math.max(0, game.incrementSeconds)
    : 0;
  const userMoves = game.moves.filter((m) => m && m.isUserMove);
  let prevClock = hasInit ? initialClock : null;

  for (let i = 0; i < userMoves.length; i++) {
    const m = userMoves[i];
    const hasExplicitSpend =
      typeof m.timeSpentSeconds === 'number' &&
      Number.isFinite(m.timeSpentSeconds) &&
      m.timeSpentSeconds >= 0;
    const hasClock =
      typeof m.clockSeconds === 'number' &&
      Number.isFinite(m.clockSeconds) &&
      m.clockSeconds >= 0;

    if (hasExplicitSpend) {
      map.set(m.ply, m.timeSpentSeconds as number);
    } else if (hasClock && prevClock !== null) {
      const spend = Math.max(
        0,
        prevClock - (m.clockSeconds as number) + (i > 0 ? inc : 0)
      );
      map.set(m.ply, spend);
    }
    if (hasClock) {
      prevClock = m.clockSeconds as number;
    }
  }
  return map;
}

function buildMoveSpotlight(
  game: AnalyzedGame,
  move: AnalyzedMove,
  extra?: { noteAr?: string; noteEn?: string }
): CoachInsightSpotlight | undefined {
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return undefined;
  const moveNumber =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil(move.ply / 2));
  const oppRaw = String(game.opponentName || '').trim();
  const oppAr = oppRaw || 'خصمك';
  const oppEn = oppRaw && !/[\u0600-\u06FF]/.test(oppRaw) ? oppRaw : 'Opponent';
  const bestSan = resolveBestMoveSan(move);
  const noteAr = extra?.noteAr ? ` (${extra.noteAr})` : '';
  const noteEn = extra?.noteEn ? ` (${extra.noteEn})` : '';
  const bestClauseAr = bestSan ? ` — كانت ${bestSan} الأفضل` : '';
  const bestClauseEn = bestSan ? ` — ${bestSan} was best` : '';

  return {
    gameId: game.gameId,
    ply: move.ply,
    moveNumber,
    opponentName: oppAr,
    playedSan: san,
    ...(bestSan ? { bestSan } : {}),
    summaryAr: `مثال ضد ${oppAr} (النقلة ${moveNumber}): لعبت ${san}${noteAr}${bestClauseAr}.`,
    summaryEn: `Example vs ${oppEn} (move ${moveNumber}): played ${san}${noteEn}${bestClauseEn}.`,
  };
}

function pickBestSpotlightFromPairs(
  pairs: ReadonlyArray<{
    game: AnalyzedGame;
    move: AnalyzedMove;
    noteAr?: string;
    noteEn?: string;
  }>
): CoachInsightSpotlight | undefined {
  if (pairs.length === 0) return undefined;
  let bestPair: (typeof pairs)[number] | null = null;
  let bestRank = -Infinity;

  for (let idx = 0; idx < pairs.length; idx++) {
    const item = pairs[idx];
    const san = String(item.move.san || '').trim();
    if (!san || typeof item.move.ply !== 'number' || item.move.ply <= 0) continue;
    const hasBest = Boolean(resolveBestMoveSan(item.move));
    const recencyBonus = Math.max(0, 30 - idx * 4);
    const lossScore = Math.min(45, safeCpLoss(item.move) / 10);
    const rank = (hasBest ? 25 : 0) + recencyBonus + lossScore;
    if (rank > bestRank) {
      bestRank = rank;
      bestPair = item;
    }
  }

  return bestPair
    ? buildMoveSpotlight(bestPair.game, bestPair.move, {
        noteAr: bestPair.noteAr,
        noteEn: bestPair.noteEn,
      })
    : undefined;
}

function normalizeOpeningSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\u0600-\u06FF:-]/g, '');
}

function isGenericOpeningName(name: string | undefined): boolean {
  if (!name || typeof name !== 'string') return true;
  return GENERIC_OPENING_NAMES.has(name.trim().toLowerCase());
}

/**
 * Strictly filters to analyzed Rated games (`rated === true`).
 * Unrated (`false`) and untagged legacy (`undefined`) games are completely excluded.
 * Returned sorted newest-first with deterministic `gameId` tie-breaking.
 */
export function filterAnalyzedRatedGames(
  games: readonly AnalyzedGame[]
): AnalyzedGame[] {
  if (!Array.isArray(games) || games.length === 0) return [];

  return games
    .filter((g) => {
      if (!g || g.rated !== true) return false;
      if (
        !Number.isFinite(g.userAccuracy) ||
        g.userAccuracy <= 0 ||
        g.userAccuracy > 100
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(a.gameId || '').localeCompare(String(b.gameId || ''));
    });
}

function getGameOpeningMetrics12(game: AnalyzedGame): {
  acpl12: number | null;
  acc12: number | null;
} {
  const userOpeningMoves = Array.isArray(game.moves)
    ? game.moves.filter(
        (m) => m && m.isUserMove && typeof m.moveNumber === 'number' && m.moveNumber <= 12
      )
    : [];

  if (userOpeningMoves.length > 0) {
    const acpl12 =
      userOpeningMoves.reduce((sum, m) => sum + safeCpLoss(m), 0) /
      userOpeningMoves.length;
    const accMoves = userOpeningMoves.filter(
      (m) => typeof m.accuracy === 'number' && Number.isFinite(m.accuracy)
    );
    const acc12 =
      accMoves.length > 0
        ? accMoves.reduce((sum, m) => sum + (m.accuracy as number), 0) /
          accMoves.length
        : Number.isFinite(game.openingAccuracy15)
        ? game.openingAccuracy15
        : null;
    return { acpl12, acc12 };
  }

  return {
    acpl12: Number.isFinite(game.userAcpl) && game.userAcpl >= 0 ? game.userAcpl : null,
    acc12:
      Number.isFinite(game.openingAccuracy15) && game.openingAccuracy15 > 0
        ? game.openingAccuracy15
        : null,
  };
}

function computeAvgScorePct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let pts = 0;
  for (const g of games) {
    if (g.result === 'win') pts += 1;
    else if (g.result === 'draw') pts += 0.5;
  }
  return (pts / games.length) * 100;
}

function computeLossPct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let losses = 0;
  for (const g of games) {
    if (g.result === 'loss') losses += 1;
  }
  return (losses / games.length) * 100;
}

function computeMeanOpeningMetrics(games: readonly AnalyzedGame[]): {
  avgAcpl12: number | null;
  avgAcc12: number | null;
} {
  let acplSum = 0;
  let acplCount = 0;
  let accSum = 0;
  let accCount = 0;

  for (const g of games) {
    const m = getGameOpeningMetrics12(g);
    if (m.acpl12 !== null && Number.isFinite(m.acpl12)) {
      acplSum += m.acpl12;
      acplCount += 1;
    }
    if (m.acc12 !== null && Number.isFinite(m.acc12)) {
      accSum += m.acc12;
      accCount += 1;
    }
  }

  return {
    avgAcpl12: acplCount > 0 ? acplSum / acplCount : null,
    avgAcc12: accCount > 0 ? accSum / accCount : null,
  };
}

/**
 * Detector 1 — Opening & Variation Weakness (Baseline-Relative).
 * Groups analyzed rated games by (ECO, variation name, color played) and compares
 * against all OTHER rated games so the weak variation never dilutes its own baseline.
 */
export function detectOpeningWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_OPENING_SAMPLE_GAMES * 2) return null;

  type OpeningGroup = {
    eco: string;
    openingName: string;
    color: PlayerColor;
    games: AnalyzedGame[];
  };

  const groups = new Map<string, OpeningGroup>();

  for (const g of ratedGames) {
    const openingName = String(g.openingName || '').trim();
    if (isGenericOpeningName(openingName)) continue;
    const eco = String(g.eco || '').trim().toUpperCase();
    const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    const normName = normalizeOpeningSlug(openingName);
    const key = `${eco}|${normName}|${color}`;

    const existing = groups.get(key);
    if (existing) {
      existing.games.push(g);
    } else {
      groups.set(key, {
        eco: eco || '—',
        openingName,
        color,
        games: [g],
      });
    }
  }

  let bestInsight: CoachInsight | null = null;

  for (const group of groups.values()) {
    if (group.games.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupIds = new Set(group.games.map((g) => g.gameId));
    const otherGames = ratedGames.filter((g) => !groupIds.has(g.gameId));
    if (otherGames.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupScorePct = computeAvgScorePct(group.games);
    const baseScorePct = computeAvgScorePct(otherGames);
    const scoreDrop = baseScorePct - groupScorePct;

    const groupLossPct = computeLossPct(group.games);
    const baseLossPct = computeLossPct(otherGames);

    const groupOpening = computeMeanOpeningMetrics(group.games);
    const baseOpening = computeMeanOpeningMetrics(otherGames);

    const acplExcess =
      groupOpening.avgAcpl12 !== null && baseOpening.avgAcpl12 !== null
        ? groupOpening.avgAcpl12 - baseOpening.avgAcpl12
        : 0;
    const accDrop =
      groupOpening.avgAcc12 !== null && baseOpening.avgAcc12 !== null
        ? baseOpening.avgAcc12 - groupOpening.avgAcc12
        : 0;

    const triggeredByScore = scoreDrop >= 18 && groupLossPct >= 50;
    const triggeredByAcpl =
      groupOpening.avgAcpl12 !== null &&
      baseOpening.avgAcpl12 !== null &&
      acplExcess >= 25 &&
      groupOpening.avgAcpl12 >= 50;
    const triggeredByAcc =
      groupOpening.avgAcc12 !== null &&
      baseOpening.avgAcc12 !== null &&
      accDrop >= 9 &&
      groupOpening.avgAcc12 <= 78 &&
      scoreDrop >= 10;

    if (!triggeredByScore && !triggeredByAcpl && !triggeredByAcc) {
      continue;
    }

    const rawScore =
      36 +
      Math.max(0, scoreDrop) * 0.9 +
      Math.max(0, acplExcess) * 0.45 +
      Math.max(0, accDrop) * 1.1 +
      Math.min(10, (group.games.length - MIN_OPENING_SAMPLE_GAMES) * 2.5);
    const severityScore = clampScore(rawScore, 45, 98);

    const ecoKeyPart =
      group.eco && group.eco !== '—'
        ? group.eco
        : normalizeOpeningSlug(group.openingName).slice(0, 24);
    const patternKey = `opening:${ecoKeyPart}:${group.color}`;

    const colorAr = group.color === 'white' ? 'بالأبيض' : 'بالأسود';
    const colorEn = group.color === 'white' ? 'as White' : 'as Black';
    const displayLabel =
      group.eco && group.eco !== '—'
        ? `${group.eco} — ${group.openingName}`
        : group.openingName;
    const lossRounded = Math.round(groupLossPct);
    const baseLossRounded = Math.round(baseLossPct);
    const acplDisplayAr =
      groupOpening.avgAcpl12 !== null
        ? ` ومتوسط ACPL في أول 12 نقلة هو ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (مقابل ${formatOneDecimal(baseOpening.avgAcpl12)} cp في باقي افتتاحياتك)`
              : ''
          }`
        : '';
    const acplDisplayEn =
      groupOpening.avgAcpl12 !== null
        ? ` and your opening ACPL (first 12 moves) is ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (vs ${formatOneDecimal(baseOpening.avgAcpl12)} cp in your other rated openings)`
              : ''
          }`
        : '';

    const gameIds = group.games.map((g) => g.gameId);

    let trend: CoachInsightTrend | undefined;
    if (group.games.length >= 6) {
      const half = Math.floor(group.games.length / 2);
      const newer = group.games.slice(0, half);
      const older = group.games.slice(half);
      const scoreDelta = computeAvgScorePct(newer) - computeAvgScorePct(older);
      const newerOpening = computeMeanOpeningMetrics(newer);
      const olderOpening = computeMeanOpeningMetrics(older);
      const acplImprovement =
        olderOpening.avgAcpl12 !== null && newerOpening.avgAcpl12 !== null
          ? olderOpening.avgAcpl12 - newerOpening.avgAcpl12
          : null;

      if (scoreDelta >= 15 || (acplImprovement !== null && acplImprovement >= 12)) {
        trend = buildTrend('improving');
      } else if (scoreDelta <= -15 || (acplImprovement !== null && acplImprovement <= -12)) {
        trend = buildTrend('worsening');
      } else {
        trend = buildTrend('stable');
      }
    }

    // Causal Analysis: check if the exact same mistake move from the exact same normalized FEN
    // occurred across >= 2 distinct games in the first 12 moves.
    type RepeatedFenBlunder = {
      key: string;
      moveLabel: string;
      bestSan?: string;
      gameIds: Set<string>;
      cpLossSum: number;
      newestPair: { game: AnalyzedGame; move: AnalyzedMove };
    };
    const repeatedByFenMove = new Map<string, RepeatedFenBlunder>();
    const openingErrorPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }> = [];

    for (const g of group.games) {
      if (!Array.isArray(g.moves)) continue;
      for (const m of g.moves) {
        if (!m || !m.isUserMove) continue;
        const moveNum =
          typeof m.moveNumber === 'number' && m.moveNumber > 0
            ? m.moveNumber
            : Math.ceil((m.ply || 1) / 2);
        if (moveNum > 12) continue;
        const loss = safeCpLoss(m);
        const isClearError =
          loss >= 90 ||
          m.classification === 'Mistake' ||
          m.classification === 'Blunder';
        if (!isClearError) continue;

        openingErrorPairs.push({ game: g, move: m });

        const fenRaw = typeof m.fenBefore === 'string' ? m.fenBefore.trim() : '';
        const sanRaw = typeof m.san === 'string' ? m.san.trim() : '';
        if (fenRaw.length > 0 && sanRaw.length > 0) {
          const normFen = normalizeFenToPositionKey(fenRaw);
          const key = `${normFen}|${sanRaw}`;
          const existing = repeatedByFenMove.get(key);
          const bestSan = resolveBestMoveSan(m);
          if (existing) {
            existing.gameIds.add(g.gameId);
            existing.cpLossSum += loss;
            if (!existing.bestSan && bestSan) {
              existing.bestSan = bestSan;
            }
          } else {
            repeatedByFenMove.set(key, {
              key,
              moveLabel: formatMoveLabel(m, group.color),
              bestSan,
              gameIds: new Set([g.gameId]),
              cpLossSum: loss,
              newestPair: { game: g, move: m },
            });
          }
        }
      }
    }

    let topRepeatedMove: RepeatedFenBlunder | null = null;
    for (const entry of repeatedByFenMove.values()) {
      if (entry.gameIds.size < 2) continue;
      if (
        !topRepeatedMove ||
        entry.gameIds.size > topRepeatedMove.gameIds.size ||
        (entry.gameIds.size === topRepeatedMove.gameIds.size &&
          entry.cpLossSum > topRepeatedMove.cpLossSum)
      ) {
        topRepeatedMove = entry;
      }
    }

    const causalMoveAr = topRepeatedMove
      ? ` السبب المباشر: كرّرت نفس الخطأ (${topRepeatedMove.moveLabel}) من نفس وضع الرقعة بالضبط في ${formatGamesCount(topRepeatedMove.gameIds.size, 'ar')}${
          topRepeatedMove.bestSan ? ` بدلاً من ${topRepeatedMove.bestSan}` : ''
        }.`
      : '';
    const causalMoveEn = topRepeatedMove
      ? ` Root cause: you repeated the exact same mistake (${topRepeatedMove.moveLabel}) from the identical board position in ${topRepeatedMove.gameIds.size} games${
          topRepeatedMove.bestSan ? ` instead of ${topRepeatedMove.bestSan}` : ''
        }.`
      : '';

    const prescriptionAr = topRepeatedMove
      ? topRepeatedMove.bestSan
        ? `ثبّت النقلة الصحيحة ${topRepeatedMove.bestSan} بدلاً من ${topRepeatedMove.moveLabel} في هذا الموقف قبل بدء مباراة مصنفة جديدة.`
        : `توقّف عند موقف النقلة ${topRepeatedMove.moveLabel} في شجرة افتتاحياتك واستبدلها بالنقلة النظرية الأصح.`
      : 'راجع أول 8 نقلات من هذا التفريع قبل بدء مباراة جديدة وحدّد النقلة التي تخرج فيها عن الخطة.';

    const prescriptionEn = topRepeatedMove
      ? topRepeatedMove.bestSan
        ? `Lock in ${topRepeatedMove.bestSan} instead of ${topRepeatedMove.moveLabel} in that exact position before queuing your next rated game.`
        : `Review the exact position before ${topRepeatedMove.moveLabel} in your opening tree and replace it with the sound book move.`
      : 'Review the first 8 moves of this line before queuing and pinpoint where you drift off plan.';

    const spotlight = topRepeatedMove
      ? buildMoveSpotlight(
          topRepeatedMove.newestPair.game,
          topRepeatedMove.newestPair.move,
          {
            noteAr: `تكررت في ${formatGamesCount(topRepeatedMove.gameIds.size, 'ar')}`,
            noteEn: `repeated in ${topRepeatedMove.gameIds.size} games`,
          }
        )
      : pickBestSpotlightFromPairs(openingErrorPairs);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'المباريات',
        labelEn: 'Games',
        value: String(group.games.length),
      },
      {
        labelAr: 'معدل الخسارة',
        labelEn: 'Loss Rate',
        value: `${lossRounded}%`,
      },
    ];
    if (groupOpening.avgAcpl12 !== null) {
      stats.push({
        labelAr: 'ACPL (أول 12)',
        labelEn: 'Opening ACPL',
        value: `${formatOneDecimal(groupOpening.avgAcpl12)} cp`,
      });
    } else if (groupOpening.avgAcc12 !== null) {
      stats.push({
        labelAr: 'دقة الافتتاح',
        labelEn: 'Opening Acc',
        value: `${formatOneDecimal(groupOpening.avgAcc12)}%`,
      });
    }

    const candidate: CoachInsight = {
      detectorId: 'opening',
      patternKey,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تراجع واضح في ${displayLabel} (${colorAr})`,
      titleEn: `Struggling in ${displayLabel} (${colorEn})`,
      categoryBadgeAr: 'افتتاحية',
      categoryBadgeEn: 'Opening',
      messageAr: `خسرت ${lossRounded}% من مبارياتك المصنفة في «${displayLabel}» ${colorAr} (${formatGamesCount(group.games.length, 'ar')}) مقارنةً بمتوسط خسارتك ${baseLossRounded}% في باقي افتتاحياتك${acplDisplayAr}.${causalMoveAr}`,
      messageEn: `You lost ${lossRounded}% of your ${group.games.length} rated games in "${displayLabel}" ${colorEn} compared to your ${baseLossRounded}% loss rate elsewhere${acplDisplayEn}.${causalMoveEn}`,
      prescriptionAr,
      prescriptionEn,
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      ...(topRepeatedMove
        ? {
            repeatedOpeningMoveKey: topRepeatedMove.key,
            repeatedOpeningMoveLabel: topRepeatedMove.moveLabel,
          }
        : {}),
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_opening',
        eco: group.eco === '—' ? '' : group.eco,
        openingName: group.openingName,
        color: group.color,
        gameIds,
        labelAr: 'مراجعة هذه الافتتاحية',
        labelEn: 'Review This Opening',
      },
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

function resolveMovePhase(move: AnalyzedMove): GamePhase {
  if (
    move.phase === 'opening' ||
    move.phase === 'middlegame' ||
    move.phase === 'endgame'
  ) {
    return move.phase;
  }
  if (typeof move.fenBefore === 'string' && move.fenBefore.trim().length > 0) {
    return detectGamePhase(move.fenBefore, move.ply || 1);
  }
  const moveNum =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.ceil((move.ply || 1) / 2);
  if (moveNum <= 12) return 'opening';
  if (moveNum <= 30) return 'middlegame';
  return 'endgame';
}

const PHASE_NAMES_AR: Record<GamePhase, string> = {
  opening: 'الافتتاح',
  middlegame: 'وسط الدور',
  endgame: 'النهايات',
};

const PHASE_NAMES_EN: Record<GamePhase, string> = {
  opening: 'Opening',
  middlegame: 'Middlegame',
  endgame: 'Endgame',
};

/**
 * Detector 2 — Game Phase Weakness (Opening vs. Middlegame vs. Endgame).
 * Evaluates recent rated games (last 15) and triggers when one phase accounts for a
 * disproportionately high share of blunders/mistakes and ACPL relative to other phases.
 */
export function detectPhaseWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type PhaseBucket = {
    movesCount: number;
    cpLossSum: number;
    blunders: number;
    mistakes: number;
    gameIds: Set<string>;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets: Record<GamePhase, PhaseBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
    middlegame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
    endgame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
  };

  type PhaseHalfBucket = { movesCount: number; cpLossSum: number; severe: number };
  const newerBuckets: Record<GamePhase, PhaseHalfBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, severe: 0 },
    middlegame: { movesCount: 0, cpLossSum: 0, severe: 0 },
    endgame: { movesCount: 0, cpLossSum: 0, severe: 0 },
  };
  const olderBuckets: Record<GamePhase, PhaseHalfBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, severe: 0 },
    middlegame: { movesCount: 0, cpLossSum: 0, severe: 0 },
    endgame: { movesCount: 0, cpLossSum: 0, severe: 0 },
  };

  let gamesWithMoves = 0;

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer = gIdx < 5;
    let sawUserMove = false;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      sawUserMove = true;
      const phase = resolveMovePhase(m);
      const b = buckets[phase];
      const hb = isNewer ? newerBuckets[phase] : olderBuckets[phase];
      const loss = safeCpLoss(m);
      b.movesCount += 1;
      b.cpLossSum += loss;
      hb.movesCount += 1;
      hb.cpLossSum += loss;
      if (m.classification === 'Blunder') {
        b.blunders += 1;
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        hb.severe += 1;
      } else if (m.classification === 'Mistake') {
        b.mistakes += 1;
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        hb.severe += 1;
      }
    }
    if (sawUserMove) gamesWithMoves += 1;
  }

  if (gamesWithMoves < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  const totalBlunders = phases.reduce((sum, p) => sum + buckets[p].blunders, 0);
  const totalSevereErrors = phases.reduce(
    (sum, p) => sum + buckets[p].blunders + buckets[p].mistakes,
    0
  );

  if (totalSevereErrors < 6) return null;

  const PHASE_PRESCRIPTIONS_AR: Record<GamePhase, string> = {
    opening:
      'ركّز على إكمال الانتشار والتبييت المبكر وتجنّب تحريك نفس القطعة مرتين في أول 10 نقلات.',
    middlegame:
      'قبل كل نقلة غير إجبارية، اسأل نفسك: ما تهديد الخصم الآن وما القطعة الأقل حماية في الرقعة؟',
    endgame:
      'فعّل ملكك مبكراً وادفع البيدق السالك، واحسب نقلات نهايات البيادق والرخاخ مرتين قبل التنفيذ.',
  };

  const PHASE_PRESCRIPTIONS_EN: Record<GamePhase, string> = {
    opening:
      'Complete development, castle early, and avoid moving the same piece twice in the first 10 moves.',
    middlegame:
      'Before each quiet move, ask: what is my opponent threatening and which piece is least defended?',
    endgame:
      'Activate your king early, push passed pawns, and double-check king-and-pawn or rook endgame moves.',
  };

  let bestInsight: CoachInsight | null = null;

  for (const phase of phases) {
    const cur = buckets[phase];
    const curSevere = cur.blunders + cur.mistakes;
    if (cur.movesCount < 16 || curSevere < 3 || cur.gameIds.size < 2) {
      continue;
    }

    const otherMoves = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].movesCount, 0);
    if (otherMoves <= 0) continue;

    const otherCpLossSum = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].cpLossSum, 0);
    const otherSevere = totalSevereErrors - curSevere;

    const curAvgCpLoss = cur.cpLossSum / cur.movesCount;
    const otherAvgCpLoss = otherCpLossSum / otherMoves;
    const curSevereRate = (curSevere / cur.movesCount) * 100;
    const otherSevereRate = (otherSevere / otherMoves) * 100;

    const errorSharePct = (curSevere / totalSevereErrors) * 100;
    const blunderSharePct = totalBlunders > 0 ? (cur.blunders / totalBlunders) * 100 : 0;
    const acplDiff = curAvgCpLoss - otherAvgCpLoss;
    const acplRatio = otherAvgCpLoss > 0 ? curAvgCpLoss / otherAvgCpLoss : 2;
    const rateRatio =
      otherSevereRate > 0 ? curSevereRate / otherSevereRate : curSevere >= 4 ? 2.5 : 1;

    const triggeredByShare =
      (errorSharePct >= 52 || blunderSharePct >= 55) &&
      rateRatio >= 1.5 &&
      acplDiff >= 12;
    const triggeredByAcpl =
      acplRatio >= 1.65 && acplDiff >= 25 && curSevere >= 4 && rateRatio >= 1.45;

    if (!triggeredByShare && !triggeredByAcpl) {
      continue;
    }

    const rawScore =
      38 +
      Math.max(0, errorSharePct - 40) * 0.7 +
      Math.max(0, acplDiff) * 0.45 +
      Math.min(14, cur.blunders * 2);
    const severityScore = clampScore(rawScore, 42, 96);

    const phaseAr = PHASE_NAMES_AR[phase];
    const phaseEn = PHASE_NAMES_EN[phase];
    const displayShare = Math.round(Math.max(errorSharePct, blunderSharePct));
    const gameIds = Array.from(cur.gameIds);
    const spotlight = pickBestSpotlightFromPairs(cur.pairs);

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10) {
      const nb = newerBuckets[phase];
      const ob = olderBuckets[phase];
      if (nb.movesCount >= 6 && ob.movesCount >= 6) {
        const newAvgCp = nb.cpLossSum / nb.movesCount;
        const oldAvgCp = ob.cpLossSum / ob.movesCount;
        const newRate = nb.severe / nb.movesCount;
        const oldRate = ob.severe / ob.movesCount;
        if (oldAvgCp - newAvgCp >= 15 || oldRate - newRate >= 0.08) {
          trend = buildTrend('improving');
        } else if (newAvgCp - oldAvgCp >= 15 || newRate - oldRate >= 0.08) {
          trend = buildTrend('worsening');
        } else {
          trend = buildTrend('stable');
        }
      }
    }

    const action: CoachInsightAction =
      phase === 'opening'
        ? {
            kind: 'open_openings_trainer',
            gameIds,
            labelAr: 'تدرّب على الافتتاحيات',
            labelEn: 'Open Openings Trainer',
          }
        : {
            kind: 'open_tactics_phase',
            phase,
            gameIds,
            labelAr:
              phase === 'endgame'
                ? 'تمارين النهايات'
                : 'تمارين وسط الدور',
            labelEn:
              phase === 'endgame'
                ? 'Practice Endgames'
                : 'Practice Middlegame',
          };

    const candidate: CoachInsight = {
      detectorId: 'phase',
      patternKey: `phase:${phase}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تركّز الأخطاء في مرحلة ${phaseAr}`,
      titleEn: `Errors Concentrated in the ${phaseEn}`,
      categoryBadgeAr: phaseAr,
      categoryBadgeEn: phaseEn,
      messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وقعت ${displayShare}% من أخطائك المؤثرة في مرحلة ${phaseAr} (${cur.blunders} خطأ فادح و${cur.mistakes} خطأ متوسط)، بمتوسط ACPL يبلغ ${formatOneDecimal(curAvgCpLoss)} cp مقابل ${formatOneDecimal(otherAvgCpLoss)} cp في باقي المراحل.`,
      messageEn: `Across your last ${recent.length} rated games, ${displayShare}% of your severe errors occurred in the ${phaseEn} (${cur.blunders} blunders, ${cur.mistakes} mistakes), with ${formatOneDecimal(curAvgCpLoss)} cp ACPL vs ${formatOneDecimal(otherAvgCpLoss)} cp in other phases.`,
      prescriptionAr: PHASE_PRESCRIPTIONS_AR[phase],
      prescriptionEn: PHASE_PRESCRIPTIONS_EN[phase],
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: cur.moveKeys,
      stats: [
        {
          labelAr: 'نسبة الأخطاء',
          labelEn: 'Error Share',
          value: `${displayShare}%`,
        },
        {
          labelAr: 'الأخطاء الفادحة',
          labelEn: 'Blunders',
          value: String(cur.blunders),
        },
        {
          labelAr: `ACPL ${phaseAr}`,
          labelEn: `${phaseEn} ACPL`,
          value: `${formatOneDecimal(curAvgCpLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action,
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 3 — Hasty Blunder vs. Unhurried Calculation Detector.
 * Distinguishes quick blunders made with >50% clock remaining from blunders made
 * despite spending substantial clock time (calculation/tactics gap, NOT rushing).
 * Never spams rushing warnings by default.
 */
export function detectClockDecisionPattern(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let totalClockBlunders = 0;
  let hastyBlunders = 0;
  let unhurriedBlunders = 0;
  let hastyRemainSum = 0;
  let hastyRemainCount = 0;
  let hastySpendSum = 0;
  let hastySpendCount = 0;
  let unhurriedSpendSum = 0;
  let unhurriedSpendCount = 0;

  const hastyGames = new Set<string>();
  const unhurriedGames = new Set<string>();
  const hastyBlundersByGame = new Map<string, number>();
  const unhurriedBlundersByGame = new Map<string, number>();
  const hastyMoveKeys: string[] = [];
  const unhurriedMoveKeys: string[] = [];
  const hastyPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove; noteAr?: string; noteEn?: string }> = [];
  const unhurriedPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove; noteAr?: string; noteEn?: string }> = [];

  for (const g of recent) {
    const initialClock = Number(g.initialClockSeconds);
    if (!Number.isFinite(initialClock) || initialClock <= 0) continue;
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    const userMoves = g.moves.filter((m) => m && m.isUserMove);
    if (userMoves.length === 0) continue;

    const derivedSpendByPly = deriveUserMoveSpends(g);

    const nonBookPositiveSpends = userMoves
      .filter((m) => !m.isTheory)
      .map((m) => derivedSpendByPly.get(m.ply))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);

    const gameAvgThinkSec =
      nonBookPositiveSpends.length > 0
        ? nonBookPositiveSpends.reduce((s, v) => s + v, 0) / nonBookPositiveSpends.length
        : Math.max(8, initialClock * 0.03);

    const substantialThinkSec = Math.max(15, initialClock * 0.05, gameAvgThinkSec * 1.5);
    const quickThinkMaxSec = Math.max(10, Math.min(14, initialClock * 0.025));

    for (const m of userMoves) {
      if (m.classification !== 'Blunder') continue;
      const hasClock =
        typeof m.clockSeconds === 'number' &&
        Number.isFinite(m.clockSeconds) &&
        m.clockSeconds >= 0;
      const spendSec = derivedSpendByPly.get(m.ply) ?? null;

      if (!hasClock && spendSec === null) continue;

      totalClockBlunders += 1;
      const remainingRatio = hasClock ? (m.clockSeconds as number) / initialClock : null;

      // Mutually exclusive: check unhurried calculation blunder FIRST so thinking deeply
      // early in the game (when >50% clock still remains) is NEVER misclassified as rushing.
      if (spendSec !== null && spendSec >= substantialThinkSec) {
        unhurriedBlunders += 1;
        unhurriedSpendSum += spendSec;
        unhurriedSpendCount += 1;
        unhurriedGames.add(g.gameId);
        unhurriedBlundersByGame.set(
          g.gameId,
          (unhurriedBlundersByGame.get(g.gameId) ?? 0) + 1
        );
        unhurriedMoveKeys.push(`${g.gameId}:${m.ply}`);
        const secRounded = Math.round(spendSec);
        unhurriedPairs.push({
          game: g,
          move: m,
          noteAr: `بعد تفكير ${secRounded}ث`,
          noteEn: `after ${secRounded}s think`,
        });
      } else if (
        remainingRatio !== null &&
        remainingRatio > 0.5 &&
        (spendSec === null || spendSec <= quickThinkMaxSec)
      ) {
        hastyBlunders += 1;
        hastyRemainSum += remainingRatio * 100;
        hastyRemainCount += 1;
        if (spendSec !== null) {
          hastySpendSum += spendSec;
          hastySpendCount += 1;
        }
        hastyGames.add(g.gameId);
        hastyBlundersByGame.set(
          g.gameId,
          (hastyBlundersByGame.get(g.gameId) ?? 0) + 1
        );
        hastyMoveKeys.push(`${g.gameId}:${m.ply}`);
        const secRounded = spendSec !== null ? Math.round(spendSec) : null;
        hastyPairs.push({
          game: g,
          move: m,
          noteAr: secRounded !== null ? `في ${secRounded}ث فقط` : undefined,
          noteEn: secRounded !== null ? `in only ${secRounded}s` : undefined,
        });
      }
    }
  }

  if (totalClockBlunders < 4) return null;

  const isRushDominant =
    hastyBlunders >= 4 &&
    hastyGames.size >= 3 &&
    hastyBlunders / totalClockBlunders >= 0.55 &&
    hastyBlunders >= unhurriedBlunders * 1.5;

  const isCalculationDominant =
    unhurriedBlunders >= 4 &&
    unhurriedGames.size >= 3 &&
    unhurriedBlunders / totalClockBlunders >= 0.45 &&
    unhurriedBlunders > hastyBlunders;

  const computeClockTrend = (countsByGame: Map<string, number>): CoachInsightTrend | undefined => {
    if (recent.length < 10) return undefined;
    const newest5 = recent.slice(0, 5);
    const older = recent.slice(5);
    const newRate = newest5.reduce((s, g) => s + (countsByGame.get(g.gameId) ?? 0), 0) / newest5.length;
    const oldRate = older.reduce((s, g) => s + (countsByGame.get(g.gameId) ?? 0), 0) / older.length;
    if (oldRate - newRate >= 0.25) return buildTrend('improving');
    if (newRate - oldRate >= 0.25) return buildTrend('worsening');
    return buildTrend('stable');
  };

  if (isRushDominant) {
    const sharePct = Math.round((hastyBlunders / totalClockBlunders) * 100);
    const avgRemainPct =
      hastyRemainCount > 0 ? Math.round(hastyRemainSum / hastyRemainCount) : 60;
    const avgQuickSec =
      hastySpendCount > 0 ? Math.round(hastySpendSum / hastySpendCount) : null;
    const severityScore = clampScore(
      42 + (sharePct - 45) * 0.8 + Math.min(18, hastyBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(hastyGames);
    const trend = computeClockTrend(hastyBlundersByGame);
    const spotlight = pickBestSpotlightFromPairs(hastyPairs);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'أخطاء تسرع',
        labelEn: 'Hasty Blunders',
        value: `${hastyBlunders}/${totalClockBlunders}`,
      },
      {
        labelAr: 'متوسط الوقت المتبقي',
        labelEn: 'Avg Clock Left',
        value: `${avgRemainPct}%`,
      },
    ];
    if (avgQuickSec !== null) {
      stats.push({
        labelAr: 'متوسط التفكير',
        labelEn: 'Avg Think',
        value: `${avgQuickSec}s`,
      });
    }

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:rush',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'التسرّع هو سبب أغلب أخطائك الأخيرة',
      titleEn: 'Rushing Is Driving Your Recent Blunders',
      categoryBadgeAr: 'التسرع',
      categoryBadgeEn: 'Rushing',
      messageAr: `${sharePct}% من أخطائك الفادحة الأخيرة (${hastyBlunders} من ${totalClockBlunders} في ${formatGamesCount(hastyGames.size, 'ar')} مصنفة) حدثت وأنت ما زلت تملك بمتوسط ${avgRemainPct}% من وقتك${
        avgQuickSec !== null ? ` بعد تفكير ${avgQuickSec} ثوانٍ فقط` : ''
      }.`,
      messageEn: `${sharePct}% of your recent rated blunders (${hastyBlunders} of ${totalClockBlunders} across ${hastyGames.size} games) happened with an average of ${avgRemainPct}% of your clock still remaining${
        avgQuickSec !== null ? ` after thinking only ${avgQuickSec}s` : ''
      }.`,
      prescriptionAr:
        'طبّق قاعدة التوقف 5 ثوانٍ قبل كل نقلة حاسمة لفحص الكشات والأسر والتهديدات المباشرة.',
      prescriptionEn:
        'Pause for 5 seconds before each critical move to scan checks, captures, and direct threats.',
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: hastyMoveKeys,
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: 'مباريات مصنفة بأخطاء تسرع (وقت متبقٍ > 50%)',
        drawerTitleEn: 'Rated Games With Hasty Blunders (>50% Clock Left)',
        gameIds,
        labelAr: 'مراجعة أخطاء التسرع',
        labelEn: 'Review Hasty Games',
      },
    };
  }

  if (isCalculationDominant) {
    const sharePct = Math.round((unhurriedBlunders / totalClockBlunders) * 100);
    const avgThinkSec =
      unhurriedSpendCount > 0 ? Math.round(unhurriedSpendSum / unhurriedSpendCount) : 0;
    const severityScore = clampScore(
      44 + (sharePct - 40) * 0.8 + Math.min(18, unhurriedBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(unhurriedGames);
    const trend = computeClockTrend(unhurriedBlundersByGame);
    const spotlight = pickBestSpotlightFromPairs(unhurriedPairs);

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:calculation',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'أخطاء تكتيكية رغم التفكير الطويل',
      titleEn: 'Calculation Gaps Despite Taking Your Time',
      categoryBadgeAr: 'الحساب والتكتيك',
      categoryBadgeEn: 'Calculation',
      messageAr: `${unhurriedBlunders} من أصل ${totalClockBlunders} أخطاء فادحة (${sharePct}%) في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة حدثت رغم قضاء متوسط ${avgThinkSec} ثانية في التفكير (${formatGamesCount(unhurriedGames.size, 'ar')}). المشكلة ليست السرعة بل دقة الحساب وتكتيكات الرؤية.`,
      messageEn: `${unhurriedBlunders} of ${totalClockBlunders} recent rated blunders (${sharePct}%) across ${unhurriedGames.size} games occurred even after spending an average of ${avgThinkSec}s thinking. The gap is tactical calculation rather than rushing.`,
      prescriptionAr:
        'في المواقف المعقدة، اختر نقلتين أو ثلاث مرشّحة واحسب أقوى رد إجباري للخصم بنقلتين للأمام.',
      prescriptionEn:
        'In complex spots, narrow down to 2–3 candidate moves and calculate your opponent’s strongest forcing reply 2 plies deep.',
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: unhurriedMoveKeys,
      stats: [
        {
          labelAr: 'أخطاء رغم التفكير',
          labelEn: 'Unhurried Blunders',
          value: `${unhurriedBlunders}/${totalClockBlunders}`,
        },
        {
          labelAr: 'متوسط التفكير',
          labelEn: 'Avg Think',
          value: `${avgThinkSec}s`,
        },
        {
          labelAr: 'المباريات المتأثرة',
          labelEn: 'Games Affected',
          value: String(unhurriedGames.size),
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_tactics_phase',
        phase: 'all',
        gameIds,
        labelAr: 'تدريب التكتيكات والحساب',
        labelEn: 'Train Tactics & Calculation',
      },
    };
  }

  return null;
}

/**
 * Detector 4 — Missed Wins / Conversion Weakness (with Root-Cause Diagnosis).
 * Detects repeated recent rated games where the user reached >= +3.0 evaluation
 * from their perspective and still drew or lost, and pinpoints WHY the win slipped.
 */
export function detectMissedWinConversion(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const reachedPlus3Games: Array<{ game: AnalyzedGame; peakCp: number }> = [];
  const missedWins: Array<{ game: AnalyzedGame; peakCp: number }> = [];

  for (const g of recent) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    let peakCp = -Infinity;
    for (const m of g.moves) {
      if (!m) continue;
      if (
        (typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
        (typeof m.mateAfter === 'number' && m.mateAfter > 0)
      ) {
        peakCp = 10000;
        break;
      }
      if (typeof m.cpBefore === 'number' && Number.isFinite(m.cpBefore)) {
        if (m.cpBefore > peakCp) peakCp = m.cpBefore;
      }
      if (typeof m.cpAfter === 'number' && Number.isFinite(m.cpAfter)) {
        if (m.cpAfter > peakCp) peakCp = m.cpAfter;
      }
    }

    if (peakCp >= 300) {
      reachedPlus3Games.push({ game: g, peakCp });
      if (g.result === 'loss' || g.result === 'draw') {
        missedWins.push({ game: g, peakCp });
      }
    }
  }

  if (missedWins.length < 2) return null;
  const conversionFailRate = missedWins.length / Math.max(1, reachedPlus3Games.length);
  if (conversionFailRate < 0.3 && missedWins.length < 3) {
    return null;
  }

  let lossesCount = 0;
  let drawsCount = 0;
  let peakAdvantageSum = 0;
  let fastRelaxThrows = 0;
  let counterKingThrows = 0;
  let badTradeThrows = 0;
  let timeTroubleThrows = 0;
  const throwPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }> = [];

  for (const item of missedWins) {
    if (item.game.result === 'loss') lossesCount += 1;
    else drawsCount += 1;
    peakAdvantageSum += Math.min(990, item.peakCp);

    // Find the decisive turning-point user move where the winning edge collapsed
    const spends = deriveUserMoveSpends(item.game);
    const initClock = Number(item.game.initialClockSeconds);
    let worstThrow: AnalyzedMove | null = null;
    let worstDrop = -Infinity;
    for (const m of item.game.moves) {
      if (!m || !m.isUserMove) continue;
      const wasWinning =
        (typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
        (typeof m.cpBefore === 'number' && m.cpBefore >= 200);
      if (!wasWinning) continue;
      const drop = (m.cpBefore ?? 0) - (m.cpAfter ?? 0);
      if (drop > worstDrop && (drop >= 150 || safeCpLoss(m) >= 150)) {
        worstDrop = drop;
        worstThrow = m;
      }
    }

    if (worstThrow) {
      throwPairs.push({ game: item.game, move: worstThrow });
      const spendSec = spends.get(worstThrow.ply) ?? null;
      const clockSec = worstThrow.clockSeconds;
      const sub = worstThrow.mistakeAnnotation?.subTheme;
      const cat = worstThrow.mistakeAnnotation?.category;

      if (
        worstThrow.mistakeAnnotation?.isTimeTrouble ||
        (typeof clockSec === 'number' && clockSec > 0 && clockSec < 30)
      ) {
        timeTroubleThrows += 1;
      } else if (
        spendSec !== null &&
        spendSec <= 5 &&
        Number.isFinite(initClock) &&
        initClock > 0 &&
        typeof clockSec === 'number' &&
        clockSec / initClock >= 0.4
      ) {
        fastRelaxThrows += 1;
      }

      if (sub === 'king_safety' || sub === 'mate_threat') {
        counterKingThrows += 1;
      } else if (sub === 'bad_trade' || cat === 'bad_simplification') {
        badTradeThrows += 1;
      }
    }
  }

  const avgPeakCp = peakAdvantageSum / missedWins.length;
  const peakText = formatSignedPawns(avgPeakCp);

  const severityScore = clampScore(
    48 + missedWins.length * 10 + conversionFailRate * 22,
    48,
    97
  );
  const gameIds = missedWins.map((m) => m.game.gameId);
  const spotlight = pickBestSpotlightFromPairs(throwPairs);

  const breakdownAr =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} خسارة و${drawsCount} تعادل`
      : lossesCount > 0
      ? `${formatGamesCount(lossesCount, 'ar')} انتهت بالخسارة`
      : `${formatGamesCount(drawsCount, 'ar')} انتهت بالتعادل`;
  const breakdownEn =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} lost, ${drawsCount} drawn`
      : lossesCount > 0
      ? `${lossesCount} lost`
      : `${drawsCount} drawn`;

  const analyzedThrows = Math.max(1, throwPairs.length);
  let rootCauseAr = '';
  let rootCauseEn = '';
  let prescriptionAr =
    'بمجرد وصولك لأفضلية +3.0 أو أكثر، هدّئ اللعب وبدّل القطع النشطة لإلغاء اللعب المضاد بدلاً من المخاطرة.';
  let prescriptionEn =
    'Once you reach +3.0 or better, slow down and trade active pieces to remove counterplay instead of forcing lines.';

  if (throwPairs.length >= 2) {
    if (counterKingThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: إهمال أمان ملكك والسماح بهجوم مضاد مباغت بعد التقدم.';
      rootCauseEn = ' Primary cause: relaxing king safety and allowing sudden counterplay while ahead.';
      prescriptionAr =
        'عند التقدم الكبير، أمّن مربعات ملكك أولاً وأغلق أي وتر أو عمود مفتوح قبل ملاحقة مكاسب إضافية.';
      prescriptionEn =
        'When comfortably ahead, secure your king’s shelter and shut down open files before hunting extra material.';
    } else if (badTradeThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: تكسير قطع غير موفّق أعطى الخصم نهاية متعادلة أو نشاطاً مضاداً.';
      rootCauseEn = ' Primary cause: mistimed piece trades that liquidated your winning pressure.';
      prescriptionAr =
        'لا تبدأ التكسير الآلي وأنت فائز إلا بعد حساب شكل النهاية والتأكد أن بيدقك السالك لا يُوقف.';
      prescriptionEn =
        'Avoid automatic trades when winning unless you have verified the resulting endgame is cleanly won.';
    } else if (fastRelaxThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: التراخي ولعب نقلات آلية سريعة بعد الشعور بحسم المباراة.';
      rootCauseEn = ' Primary cause: relaxing and playing fast reflex moves once the position felt won.';
      prescriptionAr =
        'لحظة الوصول لأفضلية +3.0 هي أخطر لحظة للتراخي — خذ 5 ثوانٍ إضافية واسأل: ما آخر فخ متبقٍ للخصم؟';
      prescriptionEn =
        'Reaching +3.0 is peak relaxation danger — pause 5 extra seconds and ask: what is my opponent’s last trick?';
    } else if (timeTroubleThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: الدخول في ضغط الوقت (< 30 ثانية) أثناء مرحلة الحسم.';
      rootCauseEn = ' Primary cause: entering severe time trouble (<30s) during the conversion phase.';
      prescriptionAr =
        'عند التفوق مع ضيق الوقت، اختر أبسط نقلات التبسيط الآمنة وتجنّب التفريعات التكتيكية المعقدة.';
      prescriptionEn =
        'When winning low on time, choose simple forcing simplifications rather than deep tactical complications.';
    }
  }

  let trend: CoachInsightTrend | undefined;
  if (recent.length >= 10) {
    const newest5Ids = new Set(recent.slice(0, 5).map((g) => g.gameId));
    const newMissed = missedWins.filter((m) => newest5Ids.has(m.game.gameId)).length;
    const oldMissed = missedWins.length - newMissed;
    const newRate = newMissed / 5;
    const oldRate = oldMissed / (recent.length - 5);
    if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
    else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
    else trend = buildTrend('stable');
  }

  return {
    detectorId: 'conversion',
    patternKey: 'conversion:missed_wins',
    severityScore,
    severity: severityScore >= 70 ? 'high' : 'medium',
    titleAr: 'إهدار مراكز فائزة (+3.0 فأكثر)',
    titleEn: 'Missed Wins From Winning Positions (+3.0+)',
    categoryBadgeAr: 'حسم المباريات',
    categoryBadgeEn: 'Conversion',
    messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وصلت إلى أفضلية حاسمة (+3.0 فأكثر، بمتوسط ذروة ${peakText}) في ${formatGamesCount(missedWins.length, 'ar')} ولم تحسمها (${breakdownAr}).${rootCauseAr}`,
    messageEn: `In your last ${recent.length} rated games, you reached a winning position (+3.0+, avg peak ${peakText}) in ${missedWins.length} games without converting (${breakdownEn}).${rootCauseEn}`,
    prescriptionAr,
    prescriptionEn,
    ...(trend ? { trend } : {}),
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'مباريات مُهدرة',
        labelEn: 'Missed Wins',
        value: `${missedWins.length}/${reachedPlus3Games.length}`,
      },
      {
        labelAr: 'متوسط الذروة',
        labelEn: 'Avg Peak Eval',
        value: peakText,
      },
      {
        labelAr: 'نسبة الإهدار',
        labelEn: 'Fail Rate',
        value: `${Math.round(conversionFailRate * 100)}%`,
      },
    ],
    evidenceGameIds: gameIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'مباريات مصنفة بأفضلية +3.0 لم تُحسم',
      drawerTitleEn: 'Rated Games With Unconverted +3.0 Advantage',
      gameIds,
      labelAr: 'مراجعة المباريات المُهدرة',
      labelEn: 'Review Missed Wins',
    },
  };
}

const CONCRETE_TACTICAL_THEMES: readonly Exclude<
  TacticalSubTheme,
  'none' | 'piece_activity'
>[] = [
  'hanging_piece',
  'fork',
  'pin_skewer',
  'mate_threat',
  'king_safety',
  'bad_trade',
  'endgame_technique',
  'pawn_structure',
];

const CONCRETE_TACTICAL_THEME_SET = new Set<string>(CONCRETE_TACTICAL_THEMES);

const THEME_PRESCRIPTIONS_AR: Record<
  Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
  string
> = {
  hanging_piece:
    'قبل تنفيذ نقلتك، تأكد بنظرة سريعة أن كل قطعك محمية وأن نقلة الخصم القادمة لا تلتقط قطعة بلا مقابل.',
  fork: 'انتبه لانتشار الفرسان والوزير وافحص المربعات التي تهاجم قطعتين غير محميتين في نفس الوقت.',
  pin_skewer:
    'تجنب وضع ملكك أو وزيرك على نفس العمود أو الوتر مع قطع ثقيلة للخصم، وابحث عن فرص الربط المضاد.',
  mate_threat:
    'افحص دائماً كل كش متاح للخصم ونقلات التهديد المباشر بالمات قبل التفكير في أي خطة هجومية.',
  king_safety:
    'لا تفتح الأوتار أو تقدم بيادق غطاء الملك إلا بعد التأكد من عدم وجود هجوم مضاد سريع.',
  bad_trade:
    'قبل أي تكسير، قارن قيمة ونشاط القطعة بعد التبادل ولا تبادل قطعة فعالة بقطعة خاملة.',
  endgame_technique:
    'فعّل ملكك مبكراً وادفع البيدق السالك، واحسب سباق الترقية والمقابلة بدقة.',
  pawn_structure:
    'تجنب خلق بيادق معزولة أو مربعات ضعيفة أمام ملكك إلا إذا حصلت على تعويض تكتيكي واضح.',
};

const THEME_PRESCRIPTIONS_EN: Record<
  Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
  string
> = {
  hanging_piece:
    'Before releasing each move, scan your board once to confirm no piece is left undefended or en prise.',
  fork: 'Watch knight jump squares and queen checks that can attack two undefended targets at once.',
  pin_skewer:
    'Avoid aligning your king or queen on the same file or diagonal as opposing sliders, and scan for counter-pins.',
  mate_threat:
    'Check every opponent forcing check and direct mating threat before committing to your own plan.',
  king_safety:
    'Keep pawns around your king intact unless you have verified your opponent lacks a fast attacking reply.',
  bad_trade:
    'Before trading, compare piece activity after the exchange and avoid giving up active pieces for passive ones.',
  endgame_technique:
    'Activate your king early, push passed pawns, and double-check opposition and pawn races.',
  pawn_structure:
    'Avoid creating isolated pawns or permanent holes in front of your king without clear tactical compensation.',
};

/**
 * Detector 5 — Recurring Tactical Theme Weakness (with Context Correlation).
 * Scans `mistakeAnnotation.subTheme` on Mistake/Blunder moves in the last 15 rated games.
 * Ignores generic `'none'` and catch-all `'piece_activity'` to prevent noisy alerts.
 */
export function detectTacticalThemeWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type ThemeBucket = {
    count: number;
    blunders: number;
    cpLossSum: number;
    gameIds: Set<string>;
    recent5Count: number;
    olderCount: number;
    fastCount: number;
    winningPosCount: number;
    pieceCounts: Map<string, number>;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets = new Map<
    Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
    ThemeBucket
  >();
  let totalAnnotatedSevere = 0;

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer5 = gIdx < 5;
    const spends = deriveUserMoveSpends(g);
    const initClock = Number(g.initialClockSeconds);

    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      if (m.classification !== 'Mistake' && m.classification !== 'Blunder') continue;
      const subTheme = m.mistakeAnnotation?.subTheme;
      if (!subTheme || subTheme === 'none') continue;

      totalAnnotatedSevere += 1;
      if (!CONCRETE_TACTICAL_THEME_SET.has(subTheme)) continue;

      const typedTheme = subTheme as Exclude<
        TacticalSubTheme,
        'none' | 'piece_activity'
      >;
      let b = buckets.get(typedTheme);
      if (!b) {
        b = {
          count: 0,
          blunders: 0,
          cpLossSum: 0,
          gameIds: new Set(),
          recent5Count: 0,
          olderCount: 0,
          fastCount: 0,
          winningPosCount: 0,
          pieceCounts: new Map(),
          moveKeys: [],
          pairs: [],
        };
        buckets.set(typedTheme, b);
      }
      b.count += 1;
      if (m.classification === 'Blunder') b.blunders += 1;
      b.cpLossSum += safeCpLoss(m);
      b.gameIds.add(g.gameId);
      b.moveKeys.push(`${g.gameId}:${m.ply}`);
      b.pairs.push({ game: g, move: m });
      if (isNewer5) b.recent5Count += 1;
      else b.olderCount += 1;

      const spendSec = spends.get(m.ply) ?? null;
      if (
        (m.mistakeAnnotation?.isFastError ||
          (spendSec !== null && spendSec <= 4)) &&
        Number.isFinite(initClock) &&
        initClock > 0 &&
        typeof m.clockSeconds === 'number' &&
        m.clockSeconds / initClock >= 0.4
      ) {
        b.fastCount += 1;
      }
      if (typeof m.cpBefore === 'number' && m.cpBefore >= 180) {
        b.winningPosCount += 1;
      }
      const pKey = String(
        m.mistakeAnnotation?.pieceInvolved || m.pieceInvolved || ''
      ).toLowerCase();
      if (pKey && PIECE_ARABIC_NAMES[pKey]) {
        b.pieceCounts.set(pKey, (b.pieceCounts.get(pKey) ?? 0) + 1);
      }
    }
  }

  if (totalAnnotatedSevere < 5) return null;

  let bestInsight: CoachInsight | null = null;
  const olderGamesCount = recent.length - 5;

  for (const [theme, bucket] of buckets.entries()) {
    const avgCpLoss = bucket.cpLossSum / bucket.count;
    const sharePct = (bucket.count / totalAnnotatedSevere) * 100;
    const meetsThreshold =
      bucket.count >= 4 &&
      bucket.gameIds.size >= 3 &&
      avgCpLoss >= 140 &&
      (sharePct >= 32 || (bucket.blunders >= 3 && sharePct >= 25));

    if (!meetsThreshold) continue;

    const shareRounded = Math.round(sharePct);
    const severityScore = clampScore(
      40 +
        sharePct * 0.55 +
        Math.min(20, bucket.count * 2.5) +
        Math.min(12, bucket.blunders * 3),
      45,
      95
    );
    const themeAr = SUBTHEME_ARABIC[theme];
    const themeEn = SUBTHEME_ENGLISH[theme];
    const gameIds = Array.from(bucket.gameIds);
    const spotlight = pickBestSpotlightFromPairs(bucket.pairs);

    // Causal context correlation: dominant piece, fast move habit, or winning complacency
    let dominantPiece: string | null = null;
    let dominantPieceCount = 0;
    for (const [pk, cnt] of bucket.pieceCounts.entries()) {
      if (cnt > dominantPieceCount) {
        dominantPieceCount = cnt;
        dominantPiece = pk;
      }
    }

    const contextClausesAr: string[] = [];
    const contextClausesEn: string[] = [];
    if (
      dominantPiece &&
      dominantPieceCount >= 3 &&
      dominantPieceCount / bucket.count >= 0.6
    ) {
      contextClausesAr.push(`تتركز أغلبها في تحركات ال${PIECE_ARABIC_NAMES[dominantPiece]}`);
      contextClausesEn.push(
        `mostly involving your ${PIECE_ENGLISH_NAMES[dominantPiece].toLowerCase()}`
      );
    }
    if (bucket.fastCount >= 3 && bucket.fastCount / bucket.count >= 0.6) {
      contextClausesAr.push('تحدث غالباً بعد نقلات سريعة في أقل من 4 ثوانٍ رغم وفرة الوقت');
      contextClausesEn.push('usually played in under 4s with plenty of clock left');
    } else if (
      bucket.winningPosCount >= 3 &&
      bucket.winningPosCount / bucket.count >= 0.6
    ) {
      contextClausesAr.push('تظهر غالباً عندما تكون متقدماً وتستعجل الحسم');
      contextClausesEn.push('often happening while you are already ahead');
    }

    const causalTailAr =
      contextClausesAr.length > 0 ? ` (${contextClausesAr.join('، و')})` : '';
    const causalTailEn =
      contextClausesEn.length > 0 ? ` (${contextClausesEn.join(', ')})` : '';

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10 && olderGamesCount > 0) {
      const newRate = bucket.recent5Count / 5;
      const oldRate = bucket.olderCount / olderGamesCount;
      if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
      else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
      else trend = buildTrend('stable');
    }

    const candidate: CoachInsight = {
      detectorId: 'tactical_theme',
      patternKey: `theme:${theme}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تكرّر أخطاء «${themeAr}» في مبارياتك`,
      titleEn: `Recurring ${themeEn} Errors`,
      categoryBadgeAr: themeAr,
      categoryBadgeEn: themeEn,
      messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، تكرّرت أخطاء «${themeAr}» (${formatMistakesCount(bucket.count, 'ar')} من أصل ${totalAnnotatedSevere}، بنسبة ${shareRounded}%) في ${formatGamesCount(bucket.gameIds.size, 'ar')} بمتوسط خسارة ${formatOneDecimal(avgCpLoss)} cp${causalTailAr}.`,
      messageEn: `In your last ${recent.length} rated games, ${themeEn} accounted for ${bucket.count} of ${totalAnnotatedSevere} annotated severe errors (${shareRounded}%) across ${bucket.gameIds.size} games, averaging ${formatOneDecimal(avgCpLoss)} cp lost${causalTailEn}.`,
      prescriptionAr: THEME_PRESCRIPTIONS_AR[theme],
      prescriptionEn: THEME_PRESCRIPTIONS_EN[theme],
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: bucket.moveKeys,
      stats: [
        {
          labelAr: 'التكرار',
          labelEn: 'Occurrences',
          value: `${bucket.count}/${totalAnnotatedSevere}`,
        },
        {
          labelAr: 'النسبة',
          labelEn: 'Share',
          value: `${shareRounded}%`,
        },
        {
          labelAr: 'متوسط الخسارة',
          labelEn: 'Avg Loss',
          value: `${formatOneDecimal(avgCpLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_tactics_theme',
        theme,
        gameIds,
        labelAr: `تدرّب على ${themeAr}`,
        labelEn: `Practice ${themeEn}`,
      },
    };

    if (
      !bestInsight ||
      candidate.severityScore > bestInsight.severityScore ||
      (candidate.severityScore === bestInsight.severityScore &&
        candidate.patternKey.localeCompare(bestInsight.patternKey) < 0)
    ) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 6 — Tilt Pattern (Consecutive Same-Session Losses).
 * Detects accuracy collapse when requeuing within 30 minutes after 2+ straight losses.
 */
export function detectTiltPattern(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const chronological = [...recent].sort((a, b) => {
    const timeDiff = (a.createdAt || 0) - (b.createdAt || 0);
    if (timeDiff !== 0) return timeDiff;
    return String(a.gameId || '').localeCompare(String(b.gameId || ''));
  });

  const postStreakSet = new Set<string>();
  const postStreakGames: AnalyzedGame[] = [];
  const calmGames: AnalyzedGame[] = [];
  let sessionLossStreak = 0;

  for (let i = 0; i < chronological.length; i++) {
    const g = chronological[i];
    const prev = i > 0 ? chronological[i - 1] : null;
    const gapMs = prev ? (g.createdAt || 0) - (prev.createdAt || 0) : Infinity;
    const sameSession =
      i > 0 && Number.isFinite(gapMs) && gapMs >= 0 && gapMs <= TILT_SESSION_MAX_GAP_MS;

    if (!sameSession) {
      sessionLossStreak = 0;
    }

    if (sameSession && sessionLossStreak >= 2) {
      postStreakGames.push(g);
      postStreakSet.add(g.gameId);
    } else {
      calmGames.push(g);
    }

    sessionLossStreak = g.result === 'loss' ? sessionLossStreak + 1 : 0;
  }

  if (postStreakGames.length < 2 || calmGames.length < 4) return null;

  const tiltAvgAcc =
    postStreakGames.reduce((sum, g) => sum + g.userAccuracy, 0) / postStreakGames.length;
  const calmAvgAcc =
    calmGames.reduce((sum, g) => sum + g.userAccuracy, 0) / calmGames.length;
  const accDrop = calmAvgAcc - tiltAvgAcc;
  const tiltLossPct = computeLossPct(postStreakGames);

  const tiltAvgBlunders =
    postStreakGames.reduce((sum, g) => sum + getGameBlundersCount(g), 0) /
    postStreakGames.length;
  const calmAvgBlunders =
    calmGames.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / calmGames.length;

  const triggered =
    (accDrop >= 7 && tiltLossPct >= 50) ||
    (tiltLossPct >= 75 && postStreakGames.length >= 3 && accDrop >= 4) ||
    (tiltAvgBlunders - calmAvgBlunders >= 1.0 && accDrop >= 5);

  if (!triggered) return null;

  const severityScore = clampScore(
    48 + Math.max(0, accDrop) * 1.8 + Math.min(18, postStreakGames.length * 4),
    48,
    96
  );
  const gameIds = recent
    .filter((g) => postStreakSet.has(g.gameId))
    .map((g) => g.gameId);
  const lossRounded = Math.round(tiltLossPct);

  let trend: CoachInsightTrend | undefined;
  if (recent.length >= 10) {
    const newest5Ids = new Set(recent.slice(0, 5).map((g) => g.gameId));
    const recentCount = gameIds.filter((id) => newest5Ids.has(id)).length;
    if (recentCount === 0) trend = buildTrend('improving');
    else if (recentCount >= 2) trend = buildTrend('worsening');
    else trend = buildTrend('stable');
  }

  return {
    detectorId: 'tilt',
    patternKey: 'psych:tilt',
    severityScore,
    severity: severityScore >= 70 ? 'high' : 'medium',
    titleAr: 'هبوط التركيز بعد خسارتين متتاليتين (Tilt)',
    titleEn: 'Tilt Drop After Consecutive Losses',
    categoryBadgeAr: 'الانضباط النفسي',
    categoryBadgeEn: 'Tilt Control',
    messageAr: `عند اللعب المباشر بعد خسارتين متتاليتين (${formatGamesCount(postStreakGames.length, 'ar')})، انخفضت دقتك إلى ${formatOneDecimal(tiltAvgAcc)}% مقارنةً بـ ${formatOneDecimal(calmAvgAcc)}% في الجلسات الهادئة، مع خسارة ${lossRounded}% منها.`,
    messageEn: `When queuing again within 30 min after 2+ straight losses (${postStreakGames.length} games), your accuracy dropped to ${formatOneDecimal(tiltAvgAcc)}% vs ${formatOneDecimal(calmAvgAcc)}% in calm play, losing ${lossRounded}%.`,
    prescriptionAr:
      'بعد خسارتين متتاليتين، توقّف لـ 15 دقيقة أو انتقل للتمارين قبل بدء مباراة مصنفة جديدة.',
    prescriptionEn:
      'Apply a stop-loss rule: after 2 straight losses, take a 15-minute break or switch to puzzles before queuing another rated game.',
    ...(trend ? { trend } : {}),
    stats: [
      {
        labelAr: 'مباريات بعد خسارتين',
        labelEn: 'Post-Streak',
        value: String(postStreakGames.length),
      },
      {
        labelAr: 'هبوط الدقة',
        labelEn: 'Acc Drop',
        value: `-${formatOneDecimal(Math.max(0, accDrop))}%`,
      },
      {
        labelAr: 'معدل الخسارة',
        labelEn: 'Loss Rate',
        value: `${lossRounded}%`,
      },
    ],
    evidenceGameIds: gameIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'مباريات مصنفة بعد خسارتين متتاليتين',
      drawerTitleEn: 'Rated Games Queued After 2+ Straight Losses',
      gameIds,
      labelAr: 'مراجعة مباريات الـ Tilt',
      labelEn: 'Review Tilt Games',
    },
  };
}

/**
 * Detector 7 — Positive Progress / Clean Form.
 * Highlights clear accuracy jumps (ranked below weaknesses in carousel) or steady clean
 * form when no weakness triggers. Flat average play stays silent (`null`).
 */
export function detectPositiveProgress(
  ratedGames: readonly AnalyzedGame[],
  hasWeaknesses: boolean
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const meanAcc = (list: readonly AnalyzedGame[]) =>
    list.length > 0
      ? list.reduce((sum, g) => sum + g.userAccuracy, 0) / list.length
      : 0;
  const meanBlunders = (list: readonly AnalyzedGame[]) =>
    list.length > 0
      ? list.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / list.length
      : 0;

  if (ratedGames.length >= 10) {
    const newest5 = ratedGames.slice(0, 5);
    const prev = ratedGames.slice(5, 15);
    const newestAcc = meanAcc(newest5);
    const prevAcc = meanAcc(prev);
    const accGain = newestAcc - prevAcc;
    const newestBlunders = meanBlunders(newest5);
    const prevBlunders = meanBlunders(prev);

    const jumped =
      (accGain >= 4.0 && newestAcc >= 75) ||
      (prevBlunders >= 1.2 && newestBlunders <= prevBlunders * 0.5 && accGain >= 2.0);

    if (jumped) {
      const gainStr = `+${formatOneDecimal(accGain)}%`;
      const gameIds = newest5.map((g) => g.gameId);
      return {
        detectorId: 'positive',
        patternKey: 'positive:accuracy_gain',
        severityScore: clampScore(30 + accGain, 30, 38),
        severity: 'positive',
        titleAr: 'قفزة واضحة في دقة لعبك',
        titleEn: 'Clear Jump in Your Accuracy',
        categoryBadgeAr: 'تقدّم إيجابي',
        categoryBadgeEn: 'Progress',
        messageAr: `ارتفعت دقتك في آخر ${formatGamesCount(newest5.length, 'ar')} مصنفة إلى ${formatOneDecimal(newestAcc)}% (${gainStr} مقارنةً بالمباريات السابقة) بمتوسط ${formatOneDecimal(newestBlunders)} خطأ فادح لكل مباراة.`,
        messageEn: `Your accuracy over the last ${newest5.length} rated games climbed to ${formatOneDecimal(newestAcc)}% (${gainStr} vs prior games), averaging ${formatOneDecimal(newestBlunders)} blunders per game.`,
        prescriptionAr:
          'حافظ على نفس وتيرة اللعب ومراجعة النقلات المرشّحة قبل التنفيذ.',
        prescriptionEn:
          'Keep the same pacing and candidate-move discipline in your next session.',
        trend: buildTrend('improving', gainStr, gainStr),
        stats: [
          {
            labelAr: 'الدقة الحالية',
            labelEn: 'Recent Acc',
            value: `${formatOneDecimal(newestAcc)}%`,
          },
          {
            labelAr: 'التحسّن',
            labelEn: 'Gain',
            value: gainStr,
          },
          {
            labelAr: 'الأخطاء الفادحة',
            labelEn: 'Blunders/G',
            value: formatOneDecimal(newestBlunders),
          },
        ],
        evidenceGameIds: gameIds,
        action: {
          kind: 'open_games_drawer',
          drawerTitleAr: 'أحدث 5 مباريات مصنفة (تحسّن الدقة)',
          drawerTitleEn: 'Latest 5 Rated Games (Accuracy Gain)',
          gameIds,
          labelAr: 'عرض أحدث المباريات',
          labelEn: 'View Recent Games',
        },
      };
    }
  }

  if (!hasWeaknesses) {
    const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
    const avgAcc = meanAcc(recent);
    const scorePct = computeAvgScorePct(recent);
    const avgBlunders = meanBlunders(recent);

    if (avgAcc >= 80 && scorePct >= 60 && avgBlunders <= 0.6) {
      let trend: CoachInsightTrend;
      if (recent.length >= 10) {
        const diff = meanAcc(recent.slice(0, 5)) - meanAcc(recent.slice(5));
        if (diff >= 1.5) {
          const detail = `+${formatOneDecimal(diff)}%`;
          trend = buildTrend('improving', detail, detail);
        } else {
          trend = buildTrend('stable', undefined, undefined, true);
        }
      } else {
        trend = buildTrend('stable', undefined, undefined, true);
      }

      return {
        detectorId: 'positive',
        patternKey: 'positive:clean_form',
        severityScore: 28,
        severity: 'positive',
        titleAr: 'أداء متّزن ونظيف مؤخراً',
        titleEn: 'Clean, Consistent Form Recently',
        categoryBadgeAr: 'نقطة قوة',
        categoryBadgeEn: 'Strength',
        messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، حافظت على دقة ${formatOneDecimal(avgAcc)}% ومعدل نقاط ${Math.round(scorePct)}% بمتوسط ${formatOneDecimal(avgBlunders)} خطأ فادح فقط دون أي ثغرة متكررة.`,
        messageEn: `Across your last ${recent.length} rated games, you held ${formatOneDecimal(avgAcc)}% accuracy and a ${Math.round(scorePct)}% score with just ${formatOneDecimal(avgBlunders)} blunders per game and no recurring weakness.`,
        prescriptionAr:
          'استثمر هذا الثبات في توسيع ذخيرتك بافتتاحية جديدة أو رفع مستوى صعوبة التمارين.',
        prescriptionEn:
          'Use this steady form to add a new opening line or step up puzzle difficulty.',
        trend,
        stats: [
          {
            labelAr: 'متوسط الدقة',
            labelEn: 'Avg Acc',
            value: `${formatOneDecimal(avgAcc)}%`,
          },
          {
            labelAr: 'معدل النقاط',
            labelEn: 'Score',
            value: `${Math.round(scorePct)}%`,
          },
          {
            labelAr: 'الأخطاء الفادحة',
            labelEn: 'Blunders/G',
            value: formatOneDecimal(avgBlunders),
          },
        ],
        evidenceGameIds: recent.map((g) => g.gameId),
        action: {
          kind: 'open_openings_trainer',
          gameIds: recent.map((g) => g.gameId),
          labelAr: 'تطوير ذخيرة الافتتاحيات',
          labelEn: 'Expand Opening Repertoire',
        },
      };
    }
  }

  return null;
}

// ============================================================================
// Persistent Manual Show / Hide & Snooze Preferences (`localStorage`)
// ============================================================================

export function loadCoachInsightCooldownStore(
  storage?: CoachStorageLike | null
): CoachInsightCooldownStore {
  const empty: CoachInsightCooldownStore = { version: 1, entries: {} };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(COACH_INSIGHTS_COOLDOWN_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.entries ||
      typeof parsed.entries !== 'object'
    ) {
      return empty;
    }
    return {
      version: 1,
      entries: parsed.entries as Record<string, CoachInsightMemoryEntry>,
    };
  } catch {
    return empty;
  }
}

export function loadCoachInsightSnoozeStore(
  storage?: CoachStorageLike | null
): CoachInsightSnoozeStore {
  const empty: CoachInsightSnoozeStore = { version: 1, entries: {} };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(COACH_INSIGHTS_SNOOZE_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.entries ||
      typeof parsed.entries !== 'object'
    ) {
      return empty;
    }
    return {
      version: 1,
      entries: parsed.entries as Record<string, CoachInsightSnoozeEntry>,
    };
  } catch {
    return empty;
  }
}

export function saveCoachInsightSnoozeStore(
  storage: CoachStorageLike | null | undefined,
  store: CoachInsightSnoozeStore
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_SNOOZE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function isPatternSnoozed(
  store: CoachInsightSnoozeStore | null | undefined,
  patternKey: string,
  currentRatedCount: number
): boolean {
  const entry = store?.entries?.[patternKey];
  if (!entry || typeof entry.resumeAfterRatedCount !== 'number') return false;
  return currentRatedCount < entry.resumeAfterRatedCount;
}

export function getSnoozeRemainingGames(
  store: CoachInsightSnoozeStore | null | undefined,
  patternKey: string,
  currentRatedCount: number
): number {
  const entry = store?.entries?.[patternKey];
  if (!entry || typeof entry.resumeAfterRatedCount !== 'number') return 0;
  return Math.max(0, entry.resumeAfterRatedCount - currentRatedCount);
}

export function getInsightAllPatternKeys(
  insight: Pick<CoachInsight, 'patternKey' | 'mergedPatternKeys'>
): string[] {
  const keys = new Set<string>([insight.patternKey]);
  if (Array.isArray(insight.mergedPatternKeys)) {
    for (const key of insight.mergedPatternKeys) {
      if (typeof key === 'string' && key.trim().length > 0) {
        keys.add(key);
      }
    }
  }
  return Array.from(keys);
}

export function snoozeCoachInsightPattern(
  storage: CoachStorageLike | null | undefined,
  patternKey: string,
  currentRatedCount: number,
  nowMs: number = Date.now(),
  durationGames: number = SNOOZE_RATED_GAMES_DURATION,
  extraPatternKeys?: readonly string[]
): CoachInsightSnoozeStore {
  const existing = loadCoachInsightSnoozeStore(storage);
  const nextEntries: Record<string, CoachInsightSnoozeEntry> = {};

  for (const [key, entry] of Object.entries(existing.entries)) {
    if (
      entry &&
      typeof entry.resumeAfterRatedCount === 'number' &&
      currentRatedCount < entry.resumeAfterRatedCount
    ) {
      nextEntries[key] = entry;
    }
  }

  const safeDuration = Math.max(1, Math.trunc(durationGames));
  const allKeys = new Set<string>([patternKey]);
  if (Array.isArray(extraPatternKeys)) {
    for (const k of extraPatternKeys) {
      if (typeof k === 'string' && k.trim().length > 0) {
        allKeys.add(k);
      }
    }
  }

  for (const key of allKeys) {
    nextEntries[key] = {
      patternKey: key,
      snoozedAtMs: nowMs,
      snoozedAtRatedCount: currentRatedCount,
      resumeAfterRatedCount: currentRatedCount + safeDuration,
    };
  }

  const nextStore: CoachInsightSnoozeStore = {
    version: 1,
    entries: nextEntries,
  };
  saveCoachInsightSnoozeStore(storage, nextStore);
  return nextStore;
}

/**
 * Snoozes an insight along with any secondary overlapping patterns fused into it
 * (`mergedPatternKeys`) so absorbed patterns do not immediately resurface standalone.
 */
export function snoozeCoachInsight(
  storage: CoachStorageLike | null | undefined,
  insight: Pick<CoachInsight, 'patternKey' | 'mergedPatternKeys'>,
  currentRatedCount: number,
  nowMs: number = Date.now(),
  durationGames: number = SNOOZE_RATED_GAMES_DURATION
): CoachInsightSnoozeStore {
  return snoozeCoachInsightPattern(
    storage,
    insight.patternKey,
    currentRatedCount,
    nowMs,
    durationGames,
    insight.mergedPatternKeys
  );
}

export function clearSnoozedCoachInsights(
  storage?: CoachStorageLike | null
): CoachInsightSnoozeStore {
  const empty: CoachInsightSnoozeStore = { version: 1, entries: {} };
  saveCoachInsightSnoozeStore(storage, empty);
  return empty;
}

/**
 * Detects whether the user explicitly dismissed the insights card in an earlier
 * version (stored under legacy `chessmind_coach_insights_cooldown_v1` `dismissedAtMs`
 * or `chessmind_daily_readiness_dismissed_date`). Automatic read/action entries
 * (`showCount` / `acknowledgedAtMs`) do NOT count as hidden.
 */
export function hasLegacyDismissedInsights(
  storage?: CoachStorageLike | null
): boolean {
  if (!storage) return false;
  try {
    const legacyStore = loadCoachInsightCooldownStore(storage);
    const entries = Object.values(legacyStore.entries);
    if (entries.some((entry) => entry && typeof entry.dismissedAtMs === 'number')) {
      return true;
    }
    const legacyDate = storage.getItem(LEGACY_READINESS_DISMISS_STORAGE_KEY);
    if (typeof legacyDate === 'string' && legacyDate.trim().length > 0) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Loads the user's persisted manual Show/Hide state for the Overview insights card.
 * Falls back to legacy dismissed keys on first load after upgrade so previously
 * dismissed cards render the compact "Show Insights" bar instead of disappearing.
 */
export function loadCoachInsightsHidden(
  storage?: CoachStorageLike | null
): boolean {
  if (!storage) return false;
  try {
    const explicit = storage.getItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY);
    if (explicit === 'true' || explicit === '1') return true;
    if (explicit === 'false' || explicit === '0') return false;
  } catch {
    return false;
  }
  return hasLegacyDismissedInsights(storage);
}

/**
 * Persists the user's manual Show/Hide toggle in `localStorage`.
 */
export function saveCoachInsightsHidden(
  storage: CoachStorageLike | null | undefined,
  hidden: boolean
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY, hidden ? 'true' : 'false');
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Strict per-move geometric classifier for Detector 8 (Board Blindspots).
 * Enforces:
 * 1) Live, non-decided position before move: `mateBefore === null` and `|cpBefore| <= 400`.
 * 2) Direct costly error: `cpDrop >= 220` or `cpLoss >= 220` or allowed forced mate.
 * 3) Human-realistic geometric criteria for each sub-kind:
 *    - `long_range_sniper`: 1-move direct opponent slider (`b`/`r`/`q`) from Chebyshev distance >= 4
 *      winning an undefended piece (>=3), winning material exchange (diff >= 2), or giving direct mate/mate-in-2 check.
 *    - `auto_recapture`: opponent just captured on X, user recaptured on X in <= 4s with comfortable clock
 *      (>=180s base, >=20s and >=15% remaining), missing a clear tactical move elsewhere (>=250 cp drop).
 *    - `backward_move`: missed non-pawn/king retreat that was a true MultiPV Only-Move
 *      (`secondBestWinPct` defined & finite, `winBefore - secondBestWinPct >= 18`) and directly tactical/rescuing.
 *      Safely ignores legacy analyzed moves where `secondBestWinPct` is `undefined`.
 */
export function classifyMoveBlindspots(
  game: AnalyzedGame,
  move: AnalyzedMove,
  prevMove: AnalyzedMove | null,
  spendSec: number | null
): BlindspotSubKind[] {
  if (!move || !move.isUserMove) return [];
  const fenBefore = typeof move.fenBefore === 'string' ? move.fenBefore.trim() : '';
  const uci = typeof move.uci === 'string' ? move.uci.trim() : '';
  if (!fenBefore || uci.length < 4) return [];

  // Gate 1: Live position [-4.0, +4.0] (exclude already decided or mate positions)
  if (move.mateBefore !== null) return [];
  if (!Number.isFinite(move.cpBefore) || Math.abs(move.cpBefore) > 400) return [];

  // Gate 2: Direct costly error (>= 220 cp or allowed forced mate)
  const cpDrop = Number.isFinite(move.cpAfter) ? move.cpBefore - move.cpAfter : 0;
  const loss = safeCpLoss(move);
  const allowedMate = typeof move.mateAfter === 'number' && move.mateAfter < 0;
  if (cpDrop < 220 && loss < 220 && !allowedMate) return [];

  const matched: BlindspotSubKind[] = [];

  // A) Long-Range Sniper (`opponentBestResponseUci` direct 1-move punishment from distance >= 4)
  const fenAfter = typeof move.fenAfter === 'string' ? move.fenAfter.trim() : '';
  const oppUci =
    typeof move.opponentBestResponseUci === 'string'
      ? move.opponentBestResponseUci.trim()
      : '';
  if (fenAfter && oppUci.length >= 4) {
    try {
      const chessAfter = new Chess(fenAfter);
      const legalReplies = chessAfter.moves({ verbose: true });
      const reply = legalReplies.find(
        (r) =>
          `${r.from}${r.to}${r.promotion || ''}` === oppUci ||
          `${r.from}${r.to}` === oppUci.slice(0, 4)
      );
      if (reply && (reply.piece === 'b' || reply.piece === 'r' || reply.piece === 'q')) {
        const df = Math.abs(reply.from.charCodeAt(0) - reply.to.charCodeAt(0));
        const dr = Math.abs(Number(reply.from[1]) - Number(reply.to[1]));
        if (Math.max(df, dr) >= 4) {
          const userSide = reply.color === 'w' ? 'b' : 'w';
          chessAfter.move(reply);
          let isDirectPunishment = false;
          if (reply.captured) {
            const capVal = PIECE_MAT_VALUES[reply.captured] ?? 1;
            const attVal = PIECE_MAT_VALUES[reply.piece] ?? 3;
            const undefendedAfter = !chessAfter.isAttacked(reply.to, userSide);
            if ((capVal >= 3 && undefendedAfter) || capVal - attVal >= 2) {
              isDirectPunishment = true;
            }
          }
          if (
            chessAfter.isCheckmate() ||
            (chessAfter.inCheck() &&
              allowedMate &&
              Math.abs(move.mateAfter as number) <= 2)
          ) {
            isDirectPunishment = true;
          }
          if (isDirectPunishment) {
            matched.push('long_range_sniper');
          }
        }
      }
    } catch {
      // ignore malformed FEN
    }
  }

  const bestUci =
    typeof move.bestMoveUci === 'string' ? move.bestMoveUci.trim() : '';
  if (bestUci.length >= 4 && bestUci.slice(0, 4) !== uci.slice(0, 4)) {
    try {
      const chessBefore = new Chess(fenBefore);
      const legalBefore = chessBefore.moves({ verbose: true });
      const bestObj = legalBefore.find(
        (b) =>
          `${b.from}${b.to}${b.promotion || ''}` === bestUci ||
          `${b.from}${b.to}` === bestUci.slice(0, 4)
      );

      if (bestObj) {
        const oppSide = bestObj.color === 'w' ? 'b' : 'w';
        const bestFromWasAttacked = chessBefore.isAttacked(bestObj.from, oppSide);
        chessBefore.move(bestObj);
        const bestGivesCheck = chessBefore.inCheck();
        const bestGivesMate = chessBefore.isCheckmate();
        const bestCapturedVal = bestObj.captured
          ? PIECE_MAT_VALUES[bestObj.captured] ?? 1
          : 0;

        // B) Auto-Recapture Reflex (exclude bullet & <20s / <15% time scrambles)
        const initClock = Number(game.initialClockSeconds);
        const clockSec = move.clockSeconds;
        const comfortableClock =
          Number.isFinite(initClock) &&
          initClock >= 180 &&
          typeof clockSec === 'number' &&
          Number.isFinite(clockSec) &&
          clockSec >= 20 &&
          clockSec / initClock >= 0.15;

        const prevWasOpponentCapture =
          prevMove !== null &&
          !prevMove.isUserMove &&
          typeof prevMove.uci === 'string' &&
          prevMove.uci.length >= 4 &&
          (prevMove.moveKind === 'capture' ||
            (typeof prevMove.san === 'string' && prevMove.san.includes('x')));

        if (
          prevWasOpponentCapture &&
          comfortableClock &&
          spendSec !== null &&
          spendSec <= 4 &&
          (cpDrop >= 250 || loss >= 250 || allowedMate)
        ) {
          const captureSq = (prevMove as AnalyzedMove).uci.slice(2, 4);
          if (uci.slice(2, 4) === captureSq && bestObj.to !== captureSq) {
            const bestIsClearTactic =
              bestGivesCheck || bestGivesMate || bestCapturedVal >= 3;
            if (bestIsClearTactic) {
              matched.push('auto_recapture');
            }
          }
        }

        // C) Backward Move Blindspot (must be MultiPV Only-Move + non-pawn/king retreat + tactical/rescue)
        // Strictly requires mover-perspective `secondBestWinPct` so legacy games without MultiPV=2
        // (where `secondBestWinPct === undefined`) are safely ignored with zero false positives.
        const hasOnlyMoveWinGap =
          typeof move.secondBestWinPct === 'number' &&
          Number.isFinite(move.secondBestWinPct) &&
          typeof move.winBefore === 'number' &&
          Number.isFinite(move.winBefore) &&
          move.winBefore - move.secondBestWinPct >= 18;

        if (
          hasOnlyMoveWinGap &&
          (bestObj.piece === 'n' ||
            bestObj.piece === 'b' ||
            bestObj.piece === 'r' ||
            bestObj.piece === 'q')
        ) {
          const bestFromRank = Number(bestObj.from[1]);
          const bestToRank = Number(bestObj.to[1]);
          const playedFromRank = Number(uci[1]);
          const playedToRank = Number(uci[3]);
          const isWhite =
            move.color === 'white' ||
            (!move.color && game.userColor === 'white');
          const bestIsRetreat = isWhite
            ? bestToRank < bestFromRank
            : bestToRank > bestFromRank;
          const playedWasRetreat = isWhite
            ? playedToRank < playedFromRank
            : playedToRank > playedFromRank;

          const isDirectRescueOrTactic =
            bestGivesCheck ||
            bestGivesMate ||
            bestCapturedVal >= 3 ||
            (bestFromWasAttacked && (cpDrop >= 250 || loss >= 250 || allowedMate));

          if (bestIsRetreat && !playedWasRetreat && isDirectRescueOrTactic) {
            matched.push('backward_move');
          }
        }
      }
    } catch {
      // ignore malformed FEN
    }
  }

  return matched;
}

const BLINDSPOT_COPY: Record<
  BlindspotSubKind,
  {
    titleAr: string;
    titleEn: string;
    badgeAr: string;
    badgeEn: string;
    buildMessageAr: (count: number, gamesCount: number, windowCount: number) => string;
    buildMessageEn: (count: number, gamesCount: number, windowCount: number) => string;
    prescriptionAr: string;
    prescriptionEn: string;
    drawerAr: string;
    drawerEn: string;
  }
> = {
  long_range_sniper: {
    titleAr: 'نقطة عمياء في الأوتار والخطوط البعيدة',
    titleEn: 'Long-Range Diagonal & File Blindspot',
    badgeAr: 'رؤية الرقعة',
    badgeEn: 'Board Vision',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، وقعت ${count} مرات (في ${formatGamesCount(gamesCount, 'ar')}) في فخ قطعة بعيدة للخصم (فيل أو رخ أو وزير على مسافة 4+ مربعات) التقطت قطعة غير محمية أو وجّهت كشاً حاسماً في نقلة واحدة.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `Across your last ${windowCount} rated games, you walked ${count} times (${gamesCount} games) into a direct 1-move strike from a distant slider (4+ squares away) winning undefended material or delivering a decisive check.`,
    prescriptionAr:
      'قبل رفع يدك عن النقلة، تتبّع امتداد أوتار فيلي الخصم ووزيره من أقصى الرقعة إلى أقصاها.',
    prescriptionEn:
      'Before committing to a move, trace your opponent’s bishops, rooks, and queen all the way across long open lines.',
    drawerAr: 'مباريات تأثرت بعمى الأوتار والخطوط الطويلة',
    drawerEn: 'Rated Games With Long-Range Sniper Blindspots',
  },
  auto_recapture: {
    titleAr: 'رد الفعل الآلي في الأسر وإغفال النقلات البينية',
    titleEn: 'Reflex Recaptures Missing Intermediate Tactics',
    badgeAr: 'رد فعل آلي',
    badgeEn: 'Auto-Recapture',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، أعدت الأسر تلقائياً على نفس المربع خلال أقل من 4 ثوانٍ في ${count} مواقف حية (${formatGamesCount(gamesCount, 'ar')}) رغم وفرة وقتك، مفوّتاً كشاً وسيطاً أو ضربة تكتيكية أقوى بكثير.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `In your last ${windowCount} rated games, you snap-recaptured on the same square in under 4s ${count} times (${gamesCount} games) with plenty of clock, missing a much stronger intermediate check or capture.`,
    prescriptionAr:
      'عندما يأسر الخصم قطعة، امنع نفسك من الرد الفوري لـ 4 ثوانٍ وافحص أولاً: هل أملك كشاً وسيطاً أو تهديداً أكبر؟',
    prescriptionEn:
      'Whenever your opponent captures, freeze for 4 seconds before recapturing and check for an intermediate check or bigger threat.',
    drawerAr: 'مباريات ضاعت فيها نقلات بينية بسبب الأسر الآلي',
    drawerEn: 'Rated Games With Missed Intermediate Moves (Auto-Recapture)',
  },
  backward_move: {
    titleAr: 'إغفال النقلات التراجعية المنقذة للقطع',
    titleEn: 'Overlooking Critical Backward Moves',
    badgeAr: 'نقلات تراجعية',
    badgeEn: 'Backward Vision',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، فاتتك ${count} مرات (${formatGamesCount(gamesCount, 'ar')}) النقلة التراجعية الوحيدة المنقذة للموقف بينما اتجهت بنظرك للأمام فقط.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `Across your last ${windowCount} rated games, you missed the only saving or winning backward retreat ${count} times (${gamesCount} games) while looking strictly forward.`,
    prescriptionAr:
      'عند تعرضك لضغط أو البحث عن مخرج تكتيكي، تعمّد فحص مربعات التراجع للخلف لفرسانك وفيلتك ووزيرك.',
    prescriptionEn:
      'Under pressure or in sharp spots, deliberately include backward retreat squares for your knights, bishops, and queen.',
    drawerAr: 'مباريات فاتت فيها نقلة تراجعية حاسمة',
    drawerEn: 'Rated Games With Missed Only-Move Retreats',
  },
};

/**
 * Detector 8 — Strict Board Geometry Blindspots.
 * Triggers ONLY when the exact same geometric blindspot repeats >= 3 times
 * across >= 2 distinct rated games in the recent window.
 */
export function detectBoardBlindspot(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type BlindspotBucket = {
    count: number;
    cpLossSum: number;
    gameIds: Set<string>;
    recent5Count: number;
    olderCount: number;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets = new Map<BlindspotSubKind, BlindspotBucket>();

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer5 = gIdx < 5;
    const spends = deriveUserMoveSpends(g);

    for (let mIdx = 0; mIdx < g.moves.length; mIdx++) {
      const m = g.moves[mIdx];
      if (!m || !m.isUserMove) continue;
      const prevMove = mIdx > 0 ? g.moves[mIdx - 1] ?? null : null;
      const spendSec = spends.get(m.ply) ?? null;
      const kinds = classifyMoveBlindspots(g, m, prevMove, spendSec);
      for (const kind of kinds) {
        let b = buckets.get(kind);
        if (!b) {
          b = {
            count: 0,
            cpLossSum: 0,
            gameIds: new Set(),
            recent5Count: 0,
            olderCount: 0,
            moveKeys: [],
            pairs: [],
          };
          buckets.set(kind, b);
        }
        b.count += 1;
        b.cpLossSum += Math.max(
          safeCpLoss(m),
          Number.isFinite(m.cpAfter) ? Math.max(0, m.cpBefore - m.cpAfter) : 0
        );
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        if (isNewer5) b.recent5Count += 1;
        else b.olderCount += 1;
      }
    }
  }

  let bestInsight: CoachInsight | null = null;
  const olderGamesCount = recent.length - 5;

  for (const [kind, bucket] of buckets.entries()) {
    // Repetition & multi-game spread gate: >= 3 occurrences across >= 2 distinct rated games
    if (bucket.count < 3 || bucket.gameIds.size < 2) continue;

    const avgLoss = bucket.cpLossSum / bucket.count;
    const severityScore = clampScore(
      52 + bucket.count * 7 + bucket.gameIds.size * 3 + Math.min(12, avgLoss / 35),
      56,
      95
    );
    const copy = BLINDSPOT_COPY[kind];
    const gameIds = Array.from(bucket.gameIds);
    const spotlight = pickBestSpotlightFromPairs(bucket.pairs);

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10 && olderGamesCount > 0) {
      const newRate = bucket.recent5Count / 5;
      const oldRate = bucket.olderCount / olderGamesCount;
      if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
      else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
      else trend = buildTrend('stable');
    }

    const candidate: CoachInsight = {
      detectorId: 'blindspot',
      patternKey: `blindspot:${kind}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: copy.titleAr,
      titleEn: copy.titleEn,
      categoryBadgeAr: copy.badgeAr,
      categoryBadgeEn: copy.badgeEn,
      messageAr: copy.buildMessageAr(bucket.count, bucket.gameIds.size, recent.length),
      messageEn: copy.buildMessageEn(bucket.count, bucket.gameIds.size, recent.length),
      prescriptionAr: copy.prescriptionAr,
      prescriptionEn: copy.prescriptionEn,
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: bucket.moveKeys,
      stats: [
        {
          labelAr: 'التكرار',
          labelEn: 'Occurrences',
          value: String(bucket.count),
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(bucket.gameIds.size),
        },
        {
          labelAr: 'متوسط الخسارة',
          labelEn: 'Avg Loss',
          value: `${formatOneDecimal(avgLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: copy.drawerAr,
        drawerTitleEn: copy.drawerEn,
        gameIds,
        labelAr: 'مراجعة مواقف النقطة العمياء',
        labelEn: 'Review Blindspot Games',
      },
    };

    if (
      !bestInsight ||
      candidate.severityScore > bestInsight.severityScore ||
      (candidate.severityScore === bestInsight.severityScore &&
        candidate.patternKey.localeCompare(bestInsight.patternKey) < 0)
    ) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

// ============================================================================
// Cross-Detector Overlap Deduplication & Causal Fusion
// ============================================================================

const FUSIBLE_DETECTORS = new Set<CoachDetectorId>([
  'blindspot',
  'tactical_theme',
  'clock_decision',
  'phase',
]);

const DETECTOR_SPECIFICITY_RANK: Record<CoachDetectorId, number> = {
  coach_memory: 7,
  blindspot: 6,
  opening: 5,
  conversion: 5,
  tilt: 5,
  tactical_theme: 4,
  clock_decision: 3,
  phase: 2,
  positive: 1,
};

function buildFusionClause(absorbed: CoachInsight): { ar: string; en: string } | null {
  if (absorbed.detectorId === 'phase') {
    return {
      ar: `وتتركز هذه المواقف في مرحلة ${absorbed.categoryBadgeAr}`,
      en: `concentrated in the ${absorbed.categoryBadgeEn}`,
    };
  }
  if (absorbed.patternKey === 'time:rush') {
    return {
      ar: 'ويرتبط أغلبها بالتسرع في النقل رغم وفرة الوقت',
      en: 'largely driven by rushing with plenty of clock remaining',
    };
  }
  if (absorbed.patternKey === 'time:calculation') {
    return {
      ar: 'وتحدث رغم قضاء وقت طويل في الحساب',
      en: 'occurring even after long calculation',
    };
  }
  if (absorbed.detectorId === 'tactical_theme') {
    return {
      ar: `وتتمحور تكتيكياً حول «${absorbed.categoryBadgeAr}»`,
      en: `tactically centered on ${absorbed.categoryBadgeEn}`,
    };
  }
  return null;
}

/**
 * Merges redundant error-bucket insights (`blindspot`, `tactical_theme`, `clock_decision`, `phase`)
 * ONLY when >= 3 exact move occurrences overlap at >= 75% Jaccard (or >= 85% containment),
 * fusing the secondary insight's causal angle into the more specific card instead of repeating 3 cards.
 */
export function deduplicateOverlappingWeaknesses(
  candidates: readonly CoachInsight[]
): CoachInsight[] {
  if (candidates.length <= 1) return [...candidates];

  const ordered = [...candidates].sort((a, b) => {
    const specDiff =
      (DETECTOR_SPECIFICITY_RANK[b.detectorId] ?? 0) -
      (DETECTOR_SPECIFICITY_RANK[a.detectorId] ?? 0);
    if (specDiff !== 0) return specDiff;
    if (b.severityScore !== a.severityScore) return b.severityScore - a.severityScore;
    return a.patternKey.localeCompare(b.patternKey);
  });

  const kept: CoachInsight[] = [];

  for (const cand of ordered) {
    if (
      !FUSIBLE_DETECTORS.has(cand.detectorId) ||
      !cand.evidenceMoveKeys ||
      cand.evidenceMoveKeys.length < 3
    ) {
      kept.push({ ...cand });
      continue;
    }

    const candSet = new Set(cand.evidenceMoveKeys);
    let mergedIntoExisting = false;

    for (let i = 0; i < kept.length; i++) {
      const target = kept[i];
      if (
        !FUSIBLE_DETECTORS.has(target.detectorId) ||
        !target.evidenceMoveKeys ||
        target.evidenceMoveKeys.length < 3
      ) {
        continue;
      }
      const targetSet = new Set(target.evidenceMoveKeys);
      let inter = 0;
      for (const mk of candSet) {
        if (targetSet.has(mk)) inter += 1;
      }
      if (inter < 3) continue;
      const union = targetSet.size + candSet.size - inter;
      const jaccard = union > 0 ? inter / union : 0;
      const containment = inter / Math.min(targetSet.size, candSet.size);

      if (jaccard >= 0.75 || containment >= 0.85) {
        const clause = buildFusionClause(cand);
        let nextMsgAr = target.messageAr;
        let nextMsgEn = target.messageEn;
        if (clause && !nextMsgAr.includes(cand.categoryBadgeAr)) {
          nextMsgAr = `${nextMsgAr.replace(/\.$/, '')} — ${clause.ar}.`;
        }
        if (
          clause &&
          !nextMsgEn.toLowerCase().includes(cand.categoryBadgeEn.toLowerCase())
        ) {
          nextMsgEn = `${nextMsgEn.replace(/\.$/, '')} — ${clause.en}.`;
        }
        const mergedScore = clampScore(
          Math.max(target.severityScore, cand.severityScore) + 2,
          target.severityScore,
          98
        );
        const mergedKeysSet = new Set<string>(target.mergedPatternKeys ?? []);
        mergedKeysSet.add(cand.patternKey);
        if (Array.isArray(cand.mergedPatternKeys)) {
          for (const mk of cand.mergedPatternKeys) {
            if (mk && mk !== target.patternKey) mergedKeysSet.add(mk);
          }
        }
        mergedKeysSet.delete(target.patternKey);
        kept[i] = {
          ...target,
          mergedPatternKeys: Array.from(mergedKeysSet),
          severityScore: mergedScore,
          severity: mergedScore >= 70 ? 'high' : target.severity,
          messageAr: nextMsgAr,
          messageEn: nextMsgEn,
          spotlight: target.spotlight ?? cand.spotlight,
        };
        mergedIntoExisting = true;
        break;
      }
    }

    if (!mergedIntoExisting) {
      kept.push({ ...cand });
    }
  }

  return kept;
}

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
  newerRatedGames: readonly AnalyzedGame[]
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
      const spends = deriveUserMoveSpends(g);
      const quickMax = Math.max(10, Math.min(14, init * 0.025));
      const substantialMin = Math.max(15, init * 0.05);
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
    const spends = deriveUserMoveSpends(g);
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

function collectBaseWeaknesses(ratedGames: readonly AnalyzedGame[]): CoachInsight[] {
  const raw = [
    detectOpeningWeakness(ratedGames),
    detectPhaseWeakness(ratedGames),
    detectClockDecisionPattern(ratedGames),
    detectMissedWinConversion(ratedGames),
    detectTacticalThemeWeakness(ratedGames),
    detectBoardBlindspot(ratedGames),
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

function buildVerifiedMemoryPraiseInsight(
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

// ============================================================================
// Rule-Based Offline Coach Strengths Engine ("نقاط القوة" / Strengths Mode)
// ============================================================================

const STRENGTH_PHASE_LABELS_AR: Record<GamePhase, string> = {
  opening: 'الافتتاحية',
  middlegame: 'وسط الدور',
  endgame: 'النهاية',
};

const STRENGTH_PHASE_LABELS_EN: Record<GamePhase, string> = {
  opening: 'Opening',
  middlegame: 'Middlegame',
  endgame: 'Endgame',
};

function safeMoveAccuracy(move: AnalyzedMove): number | null {
  if (
    typeof move.accuracy === 'number' &&
    Number.isFinite(move.accuracy) &&
    move.accuracy >= 0 &&
    move.accuracy <= 100
  ) {
    return move.accuracy;
  }
  return null;
}

interface PositiveHighlightCandidate {
  game: AnalyzedGame;
  move: AnalyzedMove;
  gameIdx: number;
  spendSec?: number | null;
  context: 'great_tactic' | 'conversion' | 'phase' | 'opening' | 'calm_thinking';
  phase?: GamePhase;
}

function isPositiveHighlightEligibleMove(move: AnalyzedMove): boolean {
  if (!move || !move.isUserMove) return false;
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return false;
  if (
    move.classification === 'Blunder' ||
    move.classification === 'Mistake' ||
    move.classification === 'Inaccuracy'
  ) {
    return false;
  }
  if (move.classification === 'Great' || move.classification === 'Best') {
    return true;
  }
  const acc = safeMoveAccuracy(move);
  return (
    move.classification === 'Good' &&
    !move.isTheory &&
    acc !== null &&
    acc >= 92 &&
    safeCpLoss(move) <= 15
  );
}

function buildPositiveMoveSpotlight(
  candidate: PositiveHighlightCandidate
): CoachInsightSpotlight | undefined {
  const { game, move, spendSec, context } = candidate;
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return undefined;

  const moveNumber =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil(move.ply / 2));
  const oppRaw = String(game.opponentName || '').trim();
  const oppAr = oppRaw || 'خصمك';
  const oppEn = oppRaw && !/[\u0600-\u06FF]/.test(oppRaw) ? oppRaw : 'Opponent';
  const accVal = safeMoveAccuracy(move);
  const accRounded = accVal !== null ? Math.round(accVal) : 100;
  const movePhase = candidate.phase ?? resolveMovePhase(move);
  const isTactical =
    move.moveKind === 'capture' ||
    move.moveKind === 'check' ||
    san.includes('x') ||
    san.includes('+') ||
    san.includes('#');

  let reasonAr: string;
  let reasonEn: string;

  if (move.classification === 'Great') {
    if (context === 'calm_thinking' && typeof spendSec === 'number' && spendSec >= 10) {
      const sec = Math.round(spendSec);
      reasonAr = `نقلة رائعة (!) بعد تفكير ${sec} ثانية كانت الخيار الأقوى في الموقف`;
      reasonEn = `a Great move (!) after ${sec}s of thought that found the strongest line`;
    } else {
      reasonAr = 'نقلة رائعة (!) كانت الخيار الأقوى في موقف حاسم';
      reasonEn = 'a Great move (!) that found the strongest move in a critical position';
    }
  } else if (
    context === 'calm_thinking' &&
    typeof spendSec === 'number' &&
    spendSec >= 10
  ) {
    const sec = Math.round(spendSec);
    reasonAr = `بعد تفكير هادئ (${sec} ثانية) اخترت أدق نقلة في الموقف (دقة ${accRounded}%)`;
    reasonEn = `after ${sec}s of calm calculation, found the top engine move (${accRounded}% accuracy)`;
  } else if (context === 'conversion') {
    reasonAr = `نقلة دقيقة (دقة ${accRounded}%) حافظت بها على التفوق وحسمت الدور`;
    reasonEn = `a precise move (${accRounded}% accuracy) that kept full control and converted the win`;
  } else if (isTactical) {
    reasonAr = `أفضل نقلة تكتيكية بدقة ${accRounded}%`;
    reasonEn = `a sharp best move with ${accRounded}% accuracy`;
  } else if (context === 'phase') {
    reasonAr = `أدق نقلة في ${STRENGTH_PHASE_LABELS_AR[movePhase]} بدقة ${accRounded}%`;
    reasonEn = `top ${STRENGTH_PHASE_LABELS_EN[movePhase].toLowerCase()} move with ${accRounded}% accuracy`;
  } else if (context === 'opening') {
    reasonAr = `نقلة قوية (دقة ${accRounded}%) منحتك أفضلية واضحة في الدور`;
    reasonEn = `a strong move (${accRounded}% accuracy) that steered the game your way`;
  } else {
    reasonAr = `أفضل نقلة في الموقف بدقة ${accRounded}%`;
    reasonEn = `top engine move with ${accRounded}% accuracy`;
  }

  return {
    gameId: game.gameId,
    ply: move.ply,
    moveNumber,
    opponentName: oppAr,
    playedSan: san,
    summaryAr: `لقطة مميزة ضد ${oppAr} (النقلة ${moveNumber}): لعبت ${san} — ${reasonAr}.`,
    summaryEn: `Highlight vs ${oppEn} (move ${moveNumber}): played ${san} — ${reasonEn}.`,
  };
}

function pickBestHighlightSpotlight(
  candidates: readonly PositiveHighlightCandidate[]
): CoachInsightSpotlight | undefined {
  if (candidates.length === 0) return undefined;
  let best: PositiveHighlightCandidate | null = null;
  let bestRank = -Infinity;

  for (const item of candidates) {
    if (!isPositiveHighlightEligibleMove(item.move)) continue;
    const m = item.move;
    const san = String(m.san || '').trim();
    const acc = safeMoveAccuracy(m) ?? 90;
    const loss = safeCpLoss(m);
    const isTactical =
      m.moveKind === 'capture' ||
      m.moveKind === 'check' ||
      san.includes('x') ||
      san.includes('+') ||
      san.includes('#');

    let rank = 0;
    if (m.classification === 'Great') rank += 55;
    else if (m.classification === 'Best') rank += 28;
    else rank += 10;

    if (!m.isTheory) rank += 16;
    if (m.ply >= 7) rank += 6;
    if (loss <= 5) rank += 10;
    else if (loss <= 12) rank += 5;
    if (acc >= 96) rank += 8;
    if (isTactical) rank += 12;
    if (item.game.result === 'win') rank += 6;
    if (
      item.context === 'calm_thinking' &&
      typeof item.spendSec === 'number' &&
      item.spendSec >= 10
    ) {
      rank += Math.min(20, item.spendSec * 0.6);
    }
    rank += Math.max(0, 18 - item.gameIdx * 2);

    if (rank > bestRank) {
      bestRank = rank;
      best = item;
    }
  }

  return best ? buildPositiveMoveSpotlight(best) : undefined;
}

/**
 * Strength Detector 1: Strongest Game Phase or Winning-Position Conversion.
 * Picks whichever positive signal is stronger (requires solid sample size).
 */
export function detectPhaseOrConversionStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let conversionInsight: CoachInsight | null = null;
  const conversionWindow = ratedGames.slice(0, 20);
  const reachedPlus2Games = conversionWindow.filter((g) => g.reachedPlus2 === true);

  if (reachedPlus2Games.length >= 4) {
    const convertedGames = reachedPlus2Games.filter((g) => g.convertedPlus2 === true);
    const convertedCount = convertedGames.length;
    const conversionRate = (convertedCount / reachedPlus2Games.length) * 100;

    if (conversionRate >= 75 && convertedCount >= 3) {
      const avgAcc =
        convertedGames.reduce((s, g) => s + g.userAccuracy, 0) / convertedGames.length;
      const highlightCandidates: PositiveHighlightCandidate[] = [];

      for (let gIdx = 0; gIdx < convertedGames.length; gIdx++) {
        const g = convertedGames[gIdx];
        if (!Array.isArray(g.moves)) continue;
        for (const m of g.moves) {
          if (!isPositiveHighlightEligibleMove(m)) continue;
          const phase = resolveMovePhase(m);
          if (phase === 'endgame' || phase === 'middlegame' || m.ply >= 15) {
            highlightCandidates.push({
              game: g,
              move: m,
              gameIdx: gIdx,
              context: 'conversion',
              phase,
            });
          }
        }
      }

      const spotlight = pickBestHighlightSpotlight(highlightCandidates);
      const evidenceIds = convertedGames.map((g) => g.gameId);
      const score = clampScore(
        60 + (conversionRate - 75) * 1.1 + Math.min(10, convertedCount * 2),
        62,
        94
      );

      conversionInsight = {
        detectorId: 'conversion',
        strengthKind: 'conversion',
        patternKey: 'strength:conversion',
        severityScore: score,
        severity: 'positive',
        titleAr: 'حسم ممتاز للمواقف الرابحة',
        titleEn: 'Clinical Winning Conversion',
        categoryBadgeAr: 'حسم المباريات',
        categoryBadgeEn: 'Conversion',
        messageAr: `حسمت ${convertedCount} من أصل ${reachedPlus2Games.length} مباريات مصنفة وصلت فيها لتفوق واضح +2.0 (بنسبة ${Math.round(conversionRate)}%) بمتوسط دقة ${formatOneDecimal(avgAcc)}%، مما يعكس هدوءاً وثباتاً في إنهاء المباريات لصالحك.`,
        messageEn: `You converted ${convertedCount} of ${reachedPlus2Games.length} rated games after reaching a +2.0 edge (${Math.round(conversionRate)}%) with ${formatOneDecimal(avgAcc)}% average accuracy, showing composed technique when ahead.`,
        prescriptionAr:
          'حافظ على نفس النهج العملي في التكسير وتبسيط المواقف عندما تكون متقدماً.',
        prescriptionEn:
          'Keep applying the same practical simplification when converting winning positions.',
        ...(spotlight ? { spotlight } : {}),
        stats: [
          {
            labelAr: 'نسبة الحسم',
            labelEn: 'Conversion',
            value: `${Math.round(conversionRate)}%`,
          },
          {
            labelAr: 'المباريات المحسومة',
            labelEn: 'Converted',
            value: `${convertedCount}/${reachedPlus2Games.length}`,
          },
          {
            labelAr: 'متوسط الدقة',
            labelEn: 'Avg Acc',
            value: `${formatOneDecimal(avgAcc)}%`,
          },
        ],
        evidenceGameIds: evidenceIds,
        action: {
          kind: 'open_games_drawer',
          drawerTitleAr: 'مباريات الحسم المميزة (+2.0)',
          drawerTitleEn: 'Clinical Conversion Wins (+2.0)',
          gameIds: evidenceIds,
          labelAr: 'مراجعة أفضل اللقطات',
          labelEn: 'Review Highlights',
        },
      };
    }
  }

  // Sub-detector B: Strongest Game Phase (Opening / Middlegame / Endgame)
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  type PhaseStrengthBucket = {
    movesCount: number;
    accSum: number;
    accCount: number;
    cpLossSum: number;
    blunders: number;
    gameIds: Set<string>;
    highlights: PositiveHighlightCandidate[];
  };

  const buckets: Record<GamePhase, PhaseStrengthBucket> = {
    opening: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
    middlegame: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
    endgame: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
  };

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      const phase = resolveMovePhase(m);
      const b = buckets[phase];
      b.movesCount += 1;
      b.cpLossSum += safeCpLoss(m);
      const acc = safeMoveAccuracy(m);
      if (acc !== null) {
        b.accSum += acc;
        b.accCount += 1;
      }
      if (m.classification === 'Blunder') {
        b.blunders += 1;
      }
      b.gameIds.add(g.gameId);
      if (isPositiveHighlightEligibleMove(m)) {
        b.highlights.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'phase',
          phase,
        });
      }
    }
  }

  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  let bestPhaseInsight: CoachInsight | null = null;

  for (const phase of phases) {
    const b = buckets[phase];
    const minGames = phase === 'endgame' ? 4 : 5;
    const minMoves = phase === 'endgame' ? 12 : 18;
    if (b.gameIds.size < minGames || b.movesCount < minMoves || b.accCount < minMoves) {
      continue;
    }

    const avgAcc = b.accSum / b.accCount;
    const avgAcpl = b.cpLossSum / b.movesCount;
    const blunderRate = b.blunders / b.movesCount;

    if (avgAcc < 82 || avgAcpl > 32 || blunderRate > 0.05) {
      continue;
    }

    let otherAccSum = 0;
    let otherAccCount = 0;
    for (const op of phases) {
      if (op === phase) continue;
      otherAccSum += buckets[op].accSum;
      otherAccCount += buckets[op].accCount;
    }
    const otherAvgAcc = otherAccCount >= 10 ? otherAccSum / otherAccCount : null;
    const phaseEdge = otherAvgAcc !== null ? avgAcc - otherAvgAcc : 0;

    // Require either clearly standout accuracy (>= 85%) or a clear edge over other phases
    if (avgAcc < 85 && phaseEdge < 3) {
      continue;
    }

    const score = clampScore(
      54 +
        (avgAcc - 82) * 1.6 +
        Math.max(0, 32 - avgAcpl) * 0.45 +
        Math.max(0, phaseEdge) * 0.9,
      58,
      92
    );

    if (bestPhaseInsight && score <= bestPhaseInsight.severityScore) {
      continue;
    }

    const titleMapAr: Record<GamePhase, string> = {
      opening: 'افتتاحيات متماسكة وقوية',
      middlegame: 'تفوق واضح في وسط الدور',
      endgame: 'دقة عالية في نهايات الدور',
    };
    const titleMapEn: Record<GamePhase, string> = {
      opening: 'Rock-Solid Opening Play',
      middlegame: 'Strong Middlegame Command',
      endgame: 'Sharp Endgame Technique',
    };

    const comparisonAr =
      otherAvgAcc !== null && phaseEdge >= 2.5
        ? ` (أعلى بـ +${formatOneDecimal(phaseEdge)}% من باقي مراحل الدور)`
        : '';
    const comparisonEn =
      otherAvgAcc !== null && phaseEdge >= 2.5
        ? ` (+${formatOneDecimal(phaseEdge)}% higher than your other phases)`
        : '';

    const spotlight = pickBestHighlightSpotlight(b.highlights);
    const evidenceIds = Array.from(b.gameIds);

    bestPhaseInsight = {
      detectorId: 'phase',
      strengthKind: 'phase',
      patternKey: `strength:phase:${phase}`,
      severityScore: score,
      severity: 'positive',
      titleAr: titleMapAr[phase],
      titleEn: titleMapEn[phase],
      categoryBadgeAr: STRENGTH_PHASE_LABELS_AR[phase],
      categoryBadgeEn: STRENGTH_PHASE_LABELS_EN[phase],
      messageAr: `مرحلة ${STRENGTH_PHASE_LABELS_AR[phase]} هي نقطة قوتك الأبرز في آخر ${formatGamesCount(b.gameIds.size, 'ar')} مصنفة بدقة ${formatOneDecimal(avgAcc)}% ومتوسط ACPL قدره ${Math.round(avgAcpl)} cp${comparisonAr}.`,
      messageEn: `The ${STRENGTH_PHASE_LABELS_EN[phase].toLowerCase()} is your sharpest phase across ${b.gameIds.size} recent rated games at ${formatOneDecimal(avgAcc)}% accuracy and ${Math.round(avgAcpl)} cp ACPL${comparisonEn}.`,
      prescriptionAr:
        phase === 'endgame'
          ? 'استمر في توجيه المباريات المتكافئة إلى نهايات واضحة حيث تتفوق دقتك.'
          : phase === 'opening'
          ? 'استثمر خروجك القوي من الافتتاحية في فرض خطة واضحة مبكراً في وسط الدور.'
          : 'حافظ على نفس الوضوح التكتيكي في وسط الدور مع تأمين انتقال نظيف للنهاية.',
      prescriptionEn:
        phase === 'endgame'
          ? 'Keep steering balanced positions into clean endgames where your technique shines.'
          : phase === 'opening'
          ? 'Carry your strong opening setups directly into an active early middlegame plan.'
          : 'Keep leaning on your middlegame clarity while transitioning cleanly into the endgame.',
      ...(spotlight ? { spotlight } : {}),
      stats: [
        {
          labelAr: 'دقة المرحلة',
          labelEn: 'Phase Acc',
          value: `${formatOneDecimal(avgAcc)}%`,
        },
        {
          labelAr: 'ACPL',
          labelEn: 'ACPL',
          value: `${Math.round(avgAcpl)} cp`,
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(b.gameIds.size),
        },
      ],
      evidenceGameIds: evidenceIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: `أفضل مبارياتك في ${STRENGTH_PHASE_LABELS_AR[phase]}`,
        drawerTitleEn: `Top ${STRENGTH_PHASE_LABELS_EN[phase]} Rated Games`,
        gameIds: evidenceIds,
        labelAr: 'مراجعة أفضل اللقطات',
        labelEn: 'Review Highlights',
      },
    };
  }

  if (conversionInsight && bestPhaseInsight) {
    return conversionInsight.severityScore >= bestPhaseInsight.severityScore
      ? conversionInsight
      : bestPhaseInsight;
  }
  return conversionInsight ?? bestPhaseInsight;
}

export const OPENING_STRENGTH_PRIOR_GAMES = 10;
export const EARLY_OPENING_BLUNDER_CP_THRESHOLD = 120; // +1.2 pawns from the tracked player's perspective

const DUBIOUS_OPPONENT_OPENINGS_VS_WHITE_RE =
  /\b(englund gambit|stafford gambit|latvian gambit|elephant gambit|damiano'?s? defense|borg defense|st\.?\s*george defense|goldsmith defense|grob'?s?\s+(?:defense|attack|opening)|barnes defense|fred defense|carr defense|lemming defense)\b/i;

const DUBIOUS_OPPONENT_OPENINGS_VS_BLACK_RE =
  /\b(wayward queen|scholar'?s? mate|bongcloud|grob'?s?\s+(?:attack|opening)|barnes opening|sodium attack|amar opening|kadas opening|ware opening|clemenz opening|desprez opening|fried liver)\b/i;

/**
 * Dynamic minimum sample size for Best Opening strength scaled to the user's same-color
 * rated archive size: floor 5 games, ~6% of same-color rated games, capped at 12.
 */
export function computeMinBestOpeningSampleGames(
  colorRatedGamesCount: number
): number {
  const safeCount = Math.max(0, Math.floor(colorRatedGamesCount));
  return Math.max(5, Math.min(12, Math.ceil(safeCount * 0.06)));
}

/**
 * Computes chess score (wins + 0.5 * draws), Bayesian smoothed score with prior=10
 * (5.0 pts / 10 games), and volume-weighted ranking metric `(smoothedScore - 0.5) * log2(games)`.
 */
export function computeOpeningStrengthScore(
  wins: number,
  draws: number,
  gamesCount: number
): {
  points: number;
  scorePct: number;
  smoothedScore: number;
  rankMetric: number;
} {
  if (gamesCount <= 0) {
    return { points: 0, scorePct: 0, smoothedScore: 0.5, rankMetric: 0 };
  }
  const points = wins + 0.5 * draws;
  const scorePct = (points / gamesCount) * 100;
  const smoothedScore =
    (points + OPENING_STRENGTH_PRIOR_GAMES * 0.5) /
    (gamesCount + OPENING_STRENGTH_PRIOR_GAMES);
  const rankMetric =
    gamesCount > 1 ? (smoothedScore - 0.5) * Math.log2(gamesCount) : 0;
  return { points, scorePct, smoothedScore, rankMetric };
}

/**
 * Side-aware filter excluding rare, dubious opponent-imposed gambits/traps
 * (e.g., Englund/Stafford/Latvian when playing White; Wayward Queen/Bongcloud when playing Black).
 */
export function isDubiousOpponentOpening(
  openingLabel: string | undefined,
  userColor: PlayerColor
): boolean {
  const cleaned = String(openingLabel || '').trim();
  if (!cleaned) return false;
  return userColor === 'white'
    ? DUBIOUS_OPPONENT_OPENINGS_VS_WHITE_RE.test(cleaned)
    : DUBIOUS_OPPONENT_OPENINGS_VS_BLACK_RE.test(cleaned);
}

/**
 * Computes mean early-opening evaluation (within the first 5 full moves, ply <= 10)
 * strictly from the tracked player's perspective.
 *
 * Note: `AnalyzedMove.cpAfter` and `mateAfter` are already normalized to the tracked
 * player's perspective via `normalizeToPlayerCp(..., userColor)` in `gameParser.ts`
 * (sign-flipped when `userColor === 'black'`), so positive values ALWAYS mean the tracked
 * player is ahead for both White and Black.
 */
export function computeMeanEarlyPlayerCp(
  games: readonly AnalyzedGame[]
): { meanCp: number | null; gamesWithEarlyEval: number } {
  let sum = 0;
  let count = 0;

  for (const g of games) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    let latestEarlyMove: AnalyzedMove | null = null;

    for (const m of g.moves) {
      if (!m) continue;
      const moveNum =
        typeof m.moveNumber === 'number' && m.moveNumber > 0
          ? m.moveNumber
          : Math.ceil((m.ply || 0) / 2);
      const isWithinFirst5 =
        (moveNum > 0 && moveNum <= 5) ||
        (typeof m.ply === 'number' && m.ply > 0 && m.ply <= 10);
      if (!isWithinFirst5) continue;

      const hasEval =
        (typeof m.cpAfter === 'number' && Number.isFinite(m.cpAfter)) ||
        (typeof m.mateAfter === 'number' && Number.isFinite(m.mateAfter));
      if (!hasEval) continue;

      if (!latestEarlyMove || (m.ply || 0) >= (latestEarlyMove.ply || 0)) {
        latestEarlyMove = m;
      }
    }

    if (!latestEarlyMove) continue;

    let playerCp: number;
    if (
      typeof latestEarlyMove.mateAfter === 'number' &&
      Number.isFinite(latestEarlyMove.mateAfter) &&
      latestEarlyMove.mateAfter !== 0
    ) {
      playerCp = latestEarlyMove.mateAfter > 0 ? 500 : -500;
    } else {
      playerCp = Math.max(-500, Math.min(500, latestEarlyMove.cpAfter));
    }

    sum += playerCp;
    count += 1;
  }

  return {
    meanCp: count > 0 ? sum / count : null,
    gamesWithEarlyEval: count,
  };
}

/**
 * Strength Detector 2: Best Performing Opening Family.
 * - Groups on the Opening Family level (`extractOpeningFamily`) per color.
 * - Uses dynamic minimum sample scaled to same-color rated volume (`max(5, 6% capped at 12)`).
 * - Ranks by chess score (`wins + 0.5*draws`) with Bayesian smoothing (`prior=10`) weighted by `log2(games)`.
 * - Filters out dubious opponent-imposed gambits/traps AND lines where opponents gift >= +1.2 pawns within move 5.
 */
export function detectBestOpeningStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const colorCounts: Record<PlayerColor, number> = { white: 0, black: 0 };
  for (const g of ratedGames) {
    const c: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    colorCounts[c] += 1;
  }

  type OpeningFamilyGroup = {
    familyName: string;
    color: PlayerColor;
    ecos: Set<string>;
    games: AnalyzedGame[];
  };

  const groups = new Map<string, OpeningFamilyGroup>();

  for (const g of ratedGames) {
    const rawName = String(g.openingName || '').trim();
    const rawEco = String(g.eco || '').trim().toUpperCase();
    const { familyName } = extractOpeningFamily(rawName, rawEco, 'en');
    if (
      !familyName ||
      familyName === 'Other' ||
      familyName === 'أخرى' ||
      isGenericOpeningName(familyName)
    ) {
      continue;
    }

    const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    const key = `${normalizeOpeningSlug(familyName)}|${color}`;

    const existing = groups.get(key);
    if (existing) {
      existing.games.push(g);
      if (rawEco && rawEco !== '?' && rawEco !== '—') existing.ecos.add(rawEco);
    } else {
      const ecos = new Set<string>();
      if (rawEco && rawEco !== '?' && rawEco !== '—') ecos.add(rawEco);
      groups.set(key, {
        familyName,
        color,
        ecos,
        games: [g],
      });
    }
  }

  let bestCandidate: {
    insight: CoachInsight;
    rankMetric: number;
    avgAcc: number;
    gamesCount: number;
  } | null = null;

  for (const group of groups.values()) {
    const minSample = computeMinBestOpeningSampleGames(colorCounts[group.color]);
    if (group.games.length < minSample) continue;

    // 1. Exclude dubious opponent-imposed gambits/traps (side-aware)
    if (isDubiousOpponentOpening(group.familyName, group.color)) continue;
    const dubiousRawCount = group.games.filter((g) =>
      isDubiousOpponentOpening(g.openingName, group.color)
    ).length;
    if (dubiousRawCount / group.games.length >= 0.6) continue;

    // 2. Engine early-blunder guard: exclude lines where opponents hand >= +1.2 pawns within move 5
    const earlyEval = computeMeanEarlyPlayerCp(group.games);
    if (
      earlyEval.gamesWithEarlyEval >= Math.min(group.games.length, 3) &&
      earlyEval.meanCp !== null &&
      earlyEval.meanCp >= EARLY_OPENING_BLUNDER_CP_THRESHOLD
    ) {
      continue;
    }

    const wins = group.games.filter((g) => g.result === 'win').length;
    const draws = group.games.filter((g) => g.result === 'draw').length;
    const losses = group.games.length - wins - draws;
    const { scorePct, smoothedScore, rankMetric } = computeOpeningStrengthScore(
      wins,
      draws,
      group.games.length
    );

    const avgAcc =
      group.games.reduce((sum, g) => sum + g.userAccuracy, 0) / group.games.length;

    const groupIds = new Set(group.games.map((g) => g.gameId));
    const otherGames = ratedGames.filter((g) => !groupIds.has(g.gameId));
    const otherScorePct =
      otherGames.length >= 2 ? computeAvgScorePct(otherGames) : null;

    const strongResult = scorePct >= 62 && smoothedScore >= 0.55 && rankMetric > 0;
    const strongQuality = avgAcc >= 75;
    const standsOut =
      otherScorePct === null || scorePct >= otherScorePct + 5 || scorePct >= 68;

    if (!strongResult || !strongQuality || !standsOut) continue;

    if (bestCandidate) {
      const metricDiff = rankMetric - bestCandidate.rankMetric;
      if (metricDiff < -1e-6) continue;
      if (
        Math.abs(metricDiff) <= 1e-6 &&
        avgAcc <= bestCandidate.avgAcc &&
        group.games.length <= bestCandidate.gamesCount
      ) {
        continue;
      }
    }

    const severityScore = clampScore(
      54 + rankMetric * 55 + Math.max(0, avgAcc - 75) * 0.25,
      58,
      96
    );

    const sortedEcos = Array.from(group.ecos).sort();
    const ecoRange =
      sortedEcos.length === 0
        ? ''
        : sortedEcos.length === 1
        ? sortedEcos[0]
        : `${sortedEcos[0]}–${sortedEcos[sortedEcos.length - 1]}`;
    const displayLabel = ecoRange
      ? `${ecoRange} — ${group.familyName}`
      : group.familyName;

    const colorAr = group.color === 'white' ? 'بالأبيض' : 'بالأسود';
    const colorEn = group.color === 'white' ? 'as White' : 'as Black';

    const winGames = group.games.filter((g) => g.result === 'win');
    const highlightPool = winGames.length > 0 ? winGames : group.games;
    const highlightCandidates: PositiveHighlightCandidate[] = [];

    for (let gIdx = 0; gIdx < highlightPool.length; gIdx++) {
      const g = highlightPool[gIdx];
      if (!Array.isArray(g.moves)) continue;
      for (const m of g.moves) {
        if (!isPositiveHighlightEligibleMove(m)) continue;
        highlightCandidates.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'opening',
          phase: resolveMovePhase(m),
        });
      }
    }

    const spotlight = pickBestHighlightSpotlight(highlightCandidates);
    const openingMetrics = computeMeanOpeningMetrics(group.games);
    const acplClauseAr =
      openingMetrics.avgAcpl12 !== null
        ? ` ومتوسط ACPL في أول 12 نقلة ${Math.round(openingMetrics.avgAcpl12)} cp`
        : '';
    const acplClauseEn =
      openingMetrics.avgAcpl12 !== null
        ? ` and ${Math.round(openingMetrics.avgAcpl12)} cp opening ACPL`
        : '';

    const recordClauseAr =
      draws > 0
        ? `${wins} فوز و${draws} تعادل من ${formatGamesCount(group.games.length, 'ar')}`
        : `${wins} فوز من ${formatGamesCount(group.games.length, 'ar')}`;
    const recordClauseEn = `${wins}W-${draws}D-${losses}L`;

    const evidenceIds = group.games.map((g) => g.gameId);
    const familyKeyPart = normalizeOpeningSlug(group.familyName).slice(0, 32);

    const insight: CoachInsight = {
      detectorId: 'opening',
      strengthKind: 'opening',
      patternKey: `strength:opening:${familyKeyPart}:${group.color}`,
      severityScore,
      severity: 'positive',
      titleAr: `أقوى افتتاحياتك: ${displayLabel} (${colorAr})`,
      titleEn: `Best Opening: ${displayLabel} (${colorEn})`,
      categoryBadgeAr: 'أفضل افتتاحية',
      categoryBadgeEn: 'Top Opening',
      messageAr: `حققت نسبة نقاط ${Math.round(scorePct)}% في عائلة «${group.familyName}» ${colorAr} (${recordClauseAr}) بمتوسط دقة ${formatOneDecimal(avgAcc)}%${acplClauseAr}.`,
      messageEn: `You scored ${Math.round(scorePct)}% across ${group.games.length} rated games in the "${group.familyName}" family ${colorEn} (${recordClauseEn}) with ${formatOneDecimal(avgAcc)}% accuracy${acplClauseEn}.`,
      prescriptionAr:
        'اعتمد على هذه الافتتاحية كسلاح رئيسي في مبارياتك المصنفة وابنِ عليها تفريعات إضافية.',
      prescriptionEn:
        'Keep relying on this opening family as a core weapon in rated play and deepen a side line or two.',
      ...(spotlight ? { spotlight } : {}),
      stats: [
        {
          labelAr: 'نسبة النقاط',
          labelEn: 'Score',
          value: `${Math.round(scorePct)}%`,
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(group.games.length),
        },
        {
          labelAr: 'متوسط الدقة',
          labelEn: 'Avg Acc',
          value: `${formatOneDecimal(avgAcc)}%`,
        },
      ],
      evidenceGameIds: evidenceIds,
      action: {
        kind: 'open_opening',
        eco: '',
        openingName: group.familyName,
        familyName: group.familyName,
        ratedOnly: true,
        color: group.color,
        gameIds: evidenceIds,
        labelAr: 'مراجعة هذه الافتتاحية',
        labelEn: 'Review This Opening',
      },
    };

    bestCandidate = {
      insight,
      rankMetric,
      avgAcc,
      gamesCount: group.games.length,
    };
  }

  return bestCandidate?.insight ?? null;
}

/**
 * Strength Detector 3: Calm Thinking Pays Off.
 * Quantifies accuracy gain on thoughtful non-theory moves (>= 10–15s) vs rushed moves (<= 4s).
 */
export function detectCalmThinkingStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let calmMoves = 0;
  let calmAccSum = 0;
  let calmBlunders = 0;
  let fastMoves = 0;
  let fastAccSum = 0;
  let fastBlunders = 0;
  let calmThresholdSum = 0;
  let calmThresholdCount = 0;

  const calmGames = new Set<string>();
  const clockGames = new Set<string>();
  const highlightCandidates: PositiveHighlightCandidate[] = [];

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const derivedSpend = deriveUserMoveSpends(g);
    if (derivedSpend.size === 0) continue;

    const initialClock = Number(g.initialClockSeconds);
    const calmThresholdSec =
      Number.isFinite(initialClock) && initialClock > 0
        ? Math.max(10, Math.min(15, Math.round(initialClock * 0.025)))
        : 12;

    let sawClockMove = false;
    for (const m of g.moves) {
      if (!m || !m.isUserMove || m.isTheory) continue;
      const spendSec = derivedSpend.get(m.ply);
      const acc = safeMoveAccuracy(m);
      if (spendSec === undefined || !Number.isFinite(spendSec) || acc === null) {
        continue;
      }
      sawClockMove = true;

      if (spendSec >= calmThresholdSec) {
        calmMoves += 1;
        calmAccSum += acc;
        if (m.classification === 'Blunder') calmBlunders += 1;
        calmGames.add(g.gameId);
        calmThresholdSum += calmThresholdSec;
        calmThresholdCount += 1;
        if (isPositiveHighlightEligibleMove(m)) {
          highlightCandidates.push({
            game: g,
            move: m,
            gameIdx: gIdx,
            spendSec,
            context: 'calm_thinking',
            phase: resolveMovePhase(m),
          });
        }
      } else if (spendSec <= 4) {
        fastMoves += 1;
        fastAccSum += acc;
        if (m.classification === 'Blunder') fastBlunders += 1;
      }
    }

    if (sawClockMove) clockGames.add(g.gameId);
  }

  if (clockGames.size < 4 || calmMoves < 10 || fastMoves < 10) return null;

  const calmAcc = calmAccSum / calmMoves;
  const fastAcc = fastAccSum / fastMoves;
  const accDelta = calmAcc - fastAcc;
  const calmBlunderPct = (calmBlunders / calmMoves) * 100;
  const fastBlunderPct = (fastBlunders / fastMoves) * 100;

  const qualifies =
    (accDelta >= 6 && calmAcc >= 80) ||
    (accDelta >= 4 && calmAcc >= 84 && fastBlunderPct - calmBlunderPct >= 6);

  if (!qualifies) return null;

  const avgThreshold =
    calmThresholdCount > 0 ? Math.round(calmThresholdSum / calmThresholdCount) : 12;
  const deltaStr = `+${formatOneDecimal(accDelta)}%`;
  const spotlight = pickBestHighlightSpotlight(highlightCandidates);
  const evidenceIds = Array.from(calmGames);
  const score = clampScore(
    55 + accDelta * 1.6 + Math.max(0, calmAcc - 80) * 0.7,
    58,
    92
  );

  return {
    detectorId: 'clock_decision',
    strengthKind: 'calm_thinking',
    patternKey: 'strength:calm_thinking',
    severityScore: score,
    severity: 'positive',
    titleAr: 'التفكير الهادئ يرفع دقتك بوضوح',
    titleEn: 'Calm Thinking Clearly Pays Off',
    categoryBadgeAr: 'إدارة الوقت',
    categoryBadgeEn: 'Calm Thinking',
    messageAr: `عندما تمنح النقلة ${avgThreshold} ثانية فأكثر (${calmMoves} نقلة)، تصل دقتك إلى ${formatOneDecimal(calmAcc)}% مقابل ${formatOneDecimal(fastAcc)}% في النقلات السريعة (بفارق ${deltaStr}). تأنّيك يصنع فارقاً ملموساً في جودة قراراتك.`,
    messageEn: `When you spend ${avgThreshold}s or more on a move (${calmMoves} moves), your accuracy jumps to ${formatOneDecimal(calmAcc)}% versus ${formatOneDecimal(fastAcc)}% on rushed moves (${deltaStr} gain). Taking a breath measurably sharpens your play.`,
    prescriptionAr:
      'استثمر هذه الميزة بمنح نفسك 10 إلى 15 ثانية في اللحظات الحرجة بدل الرد السريع.',
    prescriptionEn:
      'Lean into this strength by taking 10–15 seconds at critical moments instead of snapping off quick replies.',
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'دقة التفكير الهادئ',
        labelEn: 'Calm Acc',
        value: `${formatOneDecimal(calmAcc)}%`,
      },
      {
        labelAr: 'دقة النقل السريع',
        labelEn: 'Fast Acc',
        value: `${formatOneDecimal(fastAcc)}%`,
      },
      {
        labelAr: 'الفارق',
        labelEn: 'Gain',
        value: deltaStr,
      },
    ],
    evidenceGameIds: evidenceIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'أفضل مباريات التفكير الهادئ',
      drawerTitleEn: 'Top Calm-Thinking Games',
      gameIds: evidenceIds,
      labelAr: 'مراجعة أفضل اللقطات',
      labelEn: 'Review Highlights',
    },
  };
}

/**
 * Strength Detector 4: Tactical / Accuracy Highlight.
 * Highlights consistently strong recent accuracy / low ACPL or frequent Great (!) tactical finds.
 */
export function detectAccuracyTacticsStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const recent = ratedGames.slice(0, Math.min(10, ratedGames.length));
  const avgAcc =
    recent.reduce((sum, g) => sum + g.userAccuracy, 0) / recent.length;

  const validAcpls = recent
    .map((g) => g.userAcpl)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const avgAcpl =
    validAcpls.length > 0
      ? validAcpls.reduce((s, v) => s + v, 0) / validAcpls.length
      : 40;

  const avgBlunders =
    recent.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / recent.length;

  let greatMovesCount = 0;
  const highlightCandidates: PositiveHighlightCandidate[] = [];
  const tacticalGameIds = new Set<string>();

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves)) continue;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      if (m.classification === 'Great') {
        greatMovesCount += 1;
        tacticalGameIds.add(g.gameId);
      }
      if (isPositiveHighlightEligibleMove(m)) {
        highlightCandidates.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'great_tactic',
          phase: resolveMovePhase(m),
        });
      }
    }
  }

  const newest5 = recent.slice(0, Math.min(5, recent.length));
  const newest5Acc =
    newest5.reduce((sum, g) => sum + g.userAccuracy, 0) / newest5.length;
  const newest5Acpls = newest5
    .map((g) => g.userAcpl)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const newest5Acpl =
    newest5Acpls.length > 0
      ? newest5Acpls.reduce((s, v) => s + v, 0) / newest5Acpls.length
      : avgAcpl;

  const consistentAccuracy = avgAcc >= 82 && avgAcpl <= 32 && avgBlunders <= 0.8;
  const tacticalBrilliance =
    greatMovesCount >= 3 && avgAcc >= 78 && avgBlunders <= 1.0;
  const sharpRecentStreak = newest5.length >= 5 && newest5Acc >= 84 && newest5Acpl <= 28;

  if (!consistentAccuracy && !tacticalBrilliance && !sharpRecentStreak) {
    return null;
  }

  const isTacticalFocus = tacticalBrilliance && !consistentAccuracy;
  const spotlight = pickBestHighlightSpotlight(highlightCandidates);
  const displayAcc = sharpRecentStreak && !consistentAccuracy ? newest5Acc : avgAcc;
  const displayAcpl = sharpRecentStreak && !consistentAccuracy ? newest5Acpl : avgAcpl;
  const displayWindow =
    sharpRecentStreak && !consistentAccuracy ? newest5 : recent;

  const topGames = [...displayWindow]
    .sort((a, b) => b.userAccuracy - a.userAccuracy)
    .map((g) => g.gameId);
  const evidenceIds =
    isTacticalFocus && tacticalGameIds.size > 0
      ? Array.from(tacticalGameIds)
      : topGames;

  const score = clampScore(
    56 +
      Math.max(0, displayAcc - 80) * 1.5 +
      Math.max(0, 32 - displayAcpl) * 0.5 +
      Math.min(12, greatMovesCount * 3),
    60,
    93
  );

  const titleAr = isTacticalFocus
    ? 'نقلات تكتيكية رائعة وحسم دقيق'
    : 'ثبات واضح في دقة لعبك';
  const titleEn = isTacticalFocus
    ? 'Sharp Tactical Finds & Clean Play'
    : 'Consistently Strong Accuracy';

  const messageAr = isTacticalFocus
    ? `سجّلت ${greatMovesCount} نقلات رائعة (!) في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة مع متوسط دقة ${formatOneDecimal(avgAcc)}% وACPL قدره ${Math.round(avgAcpl)} cp.`
    : `حافظت في آخر ${formatGamesCount(displayWindow.length, 'ar')} مصنفة على دقة قوية بلغت ${formatOneDecimal(displayAcc)}% ومتوسط ACPL منخفض قدره ${Math.round(displayAcpl)} cp${greatMovesCount >= 2 ? ` مع ${greatMovesCount} نقلات رائعة (!)` : ''}.`;

  const messageEn = isTacticalFocus
    ? `You spotted ${greatMovesCount} Great moves (!) across your last ${recent.length} rated games while holding ${formatOneDecimal(avgAcc)}% accuracy and ${Math.round(avgAcpl)} cp ACPL.`
    : `Across your last ${displayWindow.length} rated games, you maintained ${formatOneDecimal(displayAcc)}% accuracy with a low ${Math.round(displayAcpl)} cp ACPL${greatMovesCount >= 2 ? ` and ${greatMovesCount} Great moves (!)` : ''}.`;

  const thirdStat: CoachInsightStat =
    greatMovesCount >= 2
      ? {
          labelAr: 'نقلات رائعة (!)',
          labelEn: 'Great Moves',
          value: String(greatMovesCount),
        }
      : {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(displayWindow.length),
        };

  return {
    detectorId: 'positive',
    strengthKind: 'accuracy_tactics',
    patternKey: 'strength:accuracy_tactics',
    severityScore: score,
    severity: 'positive',
    titleAr,
    titleEn,
    categoryBadgeAr: 'الدقة والتكتيك',
    categoryBadgeEn: 'Accuracy & Tactics',
    messageAr,
    messageEn,
    prescriptionAr:
      'واصل هذا الإيقاع الهادئ والبحث عن أقوى نقلة مرشحة في المواقف الحادة.',
    prescriptionEn:
      'Keep up this disciplined calculation rhythm when sharp candidate moves appear.',
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'متوسط الدقة',
        labelEn: 'Avg Acc',
        value: `${formatOneDecimal(displayAcc)}%`,
      },
      {
        labelAr: 'ACPL',
        labelEn: 'ACPL',
        value: `${Math.round(displayAcpl)} cp`,
      },
      thirdStat,
    ],
    evidenceGameIds: evidenceIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'أفضل المباريات من حيث الدقة والتكتيك',
      drawerTitleEn: 'Top Accuracy & Tactical Highlights',
      gameIds: evidenceIds,
      labelAr: 'مراجعة أفضل اللقطات',
      labelEn: 'Review Highlights',
    },
  };
}

/**
 * Runs all deterministic, data-backed Strengths detectors strictly over analyzed Rated games
 * matching the user's active scope/filters.
 */
export function evaluateCoachStrengths(
  games: readonly AnalyzedGame[]
): CoachStrengthsEvaluation {
  const ratedGames = filterAnalyzedRatedGames(games);
  const ratedGamesCount = ratedGames.length;

  if (ratedGamesCount < MIN_RATED_GAMES_FOR_INSIGHTS) {
    return {
      ratedGamesCount,
      minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
      strengths: [],
      activeStrength: null,
    };
  }

  const rawStrengths: Array<CoachInsight | null> = [
    detectBestOpeningStrength(ratedGames),
    detectPhaseOrConversionStrength(ratedGames),
    detectCalmThinkingStrength(ratedGames),
    detectAccuracyTacticsStrength(ratedGames),
  ];

  const strengths = rawStrengths.filter((s): s is CoachInsight => s !== null);
  strengths.sort((a, b) => {
    if (b.severityScore !== a.severityScore) {
      return b.severityScore - a.severityScore;
    }
    return a.patternKey.localeCompare(b.patternKey);
  });

  return {
    ratedGamesCount,
    minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
    strengths,
    activeStrength: strengths[0] ?? null,
  };
}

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

  let weaknessCandidates = collectBaseWeaknesses(ratedGames);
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
      const progress = evaluateTrackedPatternProgress(entry, newer);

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

  const strengthsEval = evaluateCoachStrengths(ratedGames);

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




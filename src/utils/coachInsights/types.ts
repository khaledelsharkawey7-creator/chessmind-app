import { AnalyzedGame, GamePhase, PlayerColor, TacticalSubTheme } from '../../types/chess';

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

export type MoveSpendCache = WeakMap<AnalyzedGame, Map<number, number>>;

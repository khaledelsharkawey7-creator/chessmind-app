import { AnalyzedGame, AppLanguage } from '../types/chess';

export type ReadinessState =
  | 'cold_start'
  | 'new_day'
  | 'tilt'
  | 'rushing'
  | 'fatigue'
  | 'daily_limit'
  | 'quota_calm'
  | 'time_trouble'
  | 'peak'
  | 'steady';

export type BehavioralReason =
  | 'cold_start_need_games_and_days'
  | 'cold_start_need_games'
  | 'cold_start_need_days'
  | 'new_day_after_rushing'
  | 'new_day_after_strong'
  | 'new_day_default'
  | 'quota_with_tilt'
  | 'quota_with_rushing'
  | 'quota_with_fatigue'
  | 'quota_with_time_trouble'
  | 'quota_completed'
  | 'tilt_rapid_losses'
  | 'tilt_requeue_acc_drop'
  | 'rushing_clock_blunder_or_loss'
  | 'fatigue_session_duration'
  | 'fatigue_accuracy_drop'
  | 'time_trouble_pattern'
  | 'peak_form'
  | 'steady_form';

export const COLD_START_MIN_ANALYZED_GAMES = 20;
export const COLD_START_MIN_DISTINCT_DAYS = 5;
export const BASELINE_RECENT_EXCLUSION_COUNT = 5;
export const DAILY_QUOTA_TARGET = 6;
export const BASELINE_MAX_HISTORY = 30;
export const SESSION_MAX_GAP_MINUTES = 20;
export const TILT_REQUEUE_MAX_GAP_MINUTES = 3;
export const TILT_ACCURACY_DROP_THRESHOLD = 12;
export const RUSHING_CLOCK_REMAINING_RATIO = 0.5;
export const TIME_TROUBLE_CLOCK_REMAINING_RATIO = 0.15;
export const TIME_TROUBLE_MIN_GAMES = 2;
export const SESSION_FATIGUE_MIN_MINUTES = 60;
export const SESSION_FATIGUE_MIN_GAMES = 4;
export const SESSION_FATIGUE_ACC_DROP_THRESHOLD = 10;
export const PEAK_FORM_ACC_BOOST_THRESHOLD = 4;

export interface GameClockBehavior {
  hasClockData: boolean;
  initialClockSeconds: number;
  finalUserClockSeconds: number | null;
  finalClockRatio: number | null;
  rushedBlunderCount: number;
  lostWithHalfClockLeft: boolean;
  isRushedGame: boolean;
  timeTroubleBlunderCount: number;
  hasTimeTroubleBlunder: boolean;
}

export interface DailyReadinessMetrics {
  todayDateKey: string;
  totalGames: number;
  gamesPlayedToday: number;
  dailyQuotaTarget: number;
  isColdStart: boolean;
  isUnlocked: boolean;
  analyzedGamesCount: number;
  distinctPlayDaysCount: number;
  minAnalyzedGamesRequired: number;
  minDistinctDaysRequired: number;
  gamesRemainingToUnlock: number;
  daysRemainingToUnlock: number;
  baselineExcludedRecentCount: number;
  baselineAcc: number | null;
  baselineBlundersAvg: number | null;
  baselineSampleSize: number;
  todayWins: number;
  todayLosses: number;
  todayDraws: number;
  todayLossStreak: number;
  todayAnalyzedCount: number;
  todayAvgAccuracy: number | null;
  todayTotalBlunders: number;
  todayAvgBlunders: number | null;
  activeSessionCount: number;
  activeSessionSpanMinutes: number;
  todayRushedGamesCount: number;
  todayTimeTroubleGamesCount: number;
  todayIntraDayAccDrop: number | null;
  isTiltDetected: boolean;
  isTrueRushing: boolean;
  isSessionFatigue: boolean;
  isTimeTroublePattern: boolean;
}

export interface DailyReadinessAdvice {
  state: ReadinessState;
  reason: BehavioralReason;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  messageAr: string;
  messageEn: string;
  todayCountLabelAr: string;
  todayCountLabelEn: string;
  quotaLabelAr: string;
  quotaLabelEn: string;
  coldStartGamesProgressAr?: string;
  coldStartGamesProgressEn?: string;
  coldStartDaysProgressAr?: string;
  coldStartDaysProgressEn?: string;
  metrics: DailyReadinessMetrics;
}

export const READINESS_DISMISS_STORAGE_KEY = 'chessmind_daily_readiness_dismissed_date';

/**
 * Formats a local calendar date as `YYYY-MM-DD` for daily filtering & dismiss persistence.
 */
export function getLocalCalendarDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns milliseconds remaining until the next local calendar midnight (`00:00:00.150`),
 * used to automatically reset the daily readiness counter and dismiss state at midnight.
 */
export function getMsUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    150
  );
  return Math.max(1_000, nextMidnight.getTime() - now.getTime());
}

/**
 * Parses a PGN header date (`YYYY.MM.DD` or `YYYY-MM-DD`) and time (`HH:MM:SS`) as UTC epoch ms.
 */
function parsePgnUtcDateTime(dateRaw?: string, timeRaw?: string): number | null {
  if (!dateRaw) return null;
  const cleanDate = dateRaw.trim().replace(/\./g, '-');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;
  const cleanTime = (timeRaw || '00:00:00').trim();
  if (!/^\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(cleanTime)) return null;
  const parsed = Date.parse(`${cleanDate}T${cleanTime}Z`);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Extracts a UTC timestamp (epoch ms) from PGN headers (`EndDate`/`EndTime` preferred,
 * falling back to `UTCDate`/`UTCTime` or `Date`/`StartTime`).
 */
export function extractTimestampMsFromPgn(pgn?: string): number | null {
  if (!pgn || typeof pgn !== 'string') return null;

  const endDate = pgn.match(/^\[EndDate\s+"([^"]+)"\]/m)?.[1];
  const endTime = pgn.match(/^\[EndTime\s+"([^"]+)"\]/m)?.[1];
  if (endDate && endTime) {
    const parsedEnd = parsePgnUtcDateTime(endDate, endTime);
    if (parsedEnd !== null) return parsedEnd;
  }

  const utcDate = pgn.match(/^\[UTCDate\s+"([^"]+)"\]/m)?.[1];
  const utcTime = pgn.match(/^\[UTCTime\s+"([^"]+)"\]/m)?.[1];
  if (utcDate && utcTime) {
    const parsedUtc = parsePgnUtcDateTime(utcDate, utcTime);
    if (parsedUtc !== null) return parsedUtc;
  }

  const fallbackDate = utcDate || pgn.match(/^\[Date\s+"([^"]+)"\]/m)?.[1];
  const fallbackTime =
    endTime || utcTime || pgn.match(/^\[StartTime\s+"([^"]+)"\]/m)?.[1];
  if (fallbackDate && fallbackTime) {
    return parsePgnUtcDateTime(fallbackDate, fallbackTime);
  }

  return null;
}

/**
 * Extracts explicit game start timestamp (epoch ms) from PGN `[UTCDate]`+`[UTCTime]`
 * or `[Date]`+`[StartTime]` when available.
 */
function extractStartTimestampMsFromPgn(pgn?: string): number | null {
  if (!pgn || typeof pgn !== 'string') return null;
  const utcDate = pgn.match(/^\[UTCDate\s+"([^"]+)"\]/m)?.[1];
  const utcTime = pgn.match(/^\[UTCTime\s+"([^"]+)"\]/m)?.[1];
  if (utcDate && utcTime) {
    const parsed = parsePgnUtcDateTime(utcDate, utcTime);
    if (parsed !== null) return parsed;
  }
  const dateHeader = pgn.match(/^\[Date\s+"([^"]+)"\]/m)?.[1];
  const startTime = pgn.match(/^\[StartTime\s+"([^"]+)"\]/m)?.[1];
  if (dateHeader && startTime) {
    return parsePgnUtcDateTime(dateHeader, startTime);
  }
  return null;
}

/**
 * Resolves the authoritative game completion/play timestamp in epoch milliseconds:
 * 1. Explicit `end_time` property if present (supports Unix seconds or milliseconds).
 * 2. PGN `[EndDate]` + `[EndTime]` (UTC) when present in the game's PGN headers.
 * 3. `game.createdAt` (Unix ms or seconds — Chess.com API already stores `end_time * 1000` here).
 * 4. PGN `[UTCDate]` + `[UTCTime]` converted from UTC to epoch ms.
 */
export function resolveGameTimestampMs(
  game: AnalyzedGame & { end_time?: number }
): number | null {
  if (!game) return null;

  const rawEndTime = Number(game.end_time);
  if (Number.isFinite(rawEndTime) && rawEndTime > 0) {
    return rawEndTime < 1e12 ? rawEndTime * 1000 : rawEndTime;
  }

  if (typeof game.pgn === 'string' && game.pgn.includes('[EndTime ')) {
    const pgnEndTs = extractTimestampMsFromPgn(game.pgn);
    if (pgnEndTs !== null) return pgnEndTs;
  }

  const rawCreatedAt = Number(game.createdAt);
  if (Number.isFinite(rawCreatedAt) && rawCreatedAt > 0) {
    return rawCreatedAt < 1e12 ? rawCreatedAt * 1000 : rawCreatedAt;
  }

  return extractTimestampMsFromPgn(game.pgn);
}

/**
 * Resolves the best-estimate start timestamp (ms) of a game for accurate inter-game gap
 * and continuous session duration calculations.
 */
function resolveGameStartTimestampMs(game: AnalyzedGame, endTs: number): number {
  const pgnStart = extractStartTimestampMsFromPgn(game.pgn);
  if (pgnStart !== null && pgnStart <= endTs && endTs - pgnStart <= 4 * 3_600_000) {
    return pgnStart;
  }
  return endTs;
}

/**
 * Computes the actual break gap (in minutes) between two consecutive games.
 * Uses `curr.startTs - prev.endTs` when explicit start/end timestamps exist,
 * otherwise falls back cleanly to `curr.endTs - prev.endTs`.
 */
function computeInterGameGapMinutes(
  prev: { endTs: number },
  curr: { startTs: number; endTs: number }
): number {
  const effectiveStart = curr.startTs < curr.endTs ? curr.startTs : curr.endTs;
  return Math.max(0, (effectiveStart - prev.endTs) / 60_000);
}

/**
 * Converts a game timestamp (ms) into its local calendar date key `YYYY-MM-DD`, or null if invalid.
 */
export function getTimestampLocalDateKey(timestampMs: number): string | null {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return null;
  const d = new Date(timestampMs);
  if (Number.isNaN(d.getTime())) return null;
  return getLocalCalendarDateKey(d);
}

/**
 * Computes full local calendar days elapsed between `olderTimestampMs` and `nowDate`.
 */
export function getFullCalendarDaysSince(
  olderTimestampMs: number,
  nowDate: Date = new Date()
): number {
  if (!Number.isFinite(olderTimestampMs) || olderTimestampMs <= 0) {
    return 0;
  }
  const older = new Date(olderTimestampMs);
  if (Number.isNaN(older.getTime())) {
    return 0;
  }
  const nowUtcMidnight = Date.UTC(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  );
  const olderUtcMidnight = Date.UTC(
    older.getFullYear(),
    older.getMonth(),
    older.getDate()
  );
  const diff = Math.floor((nowUtcMidnight - olderUtcMidnight) / 86_400_000);
  return Math.max(0, diff);
}

/**
 * Safely determines whether a game has valid analyzed accuracy metrics.
 */
export function isGameAnalyzedForReadiness(game: AnalyzedGame): boolean {
  if (
    !game ||
    !Number.isFinite(game.userAccuracy) ||
    game.userAccuracy <= 0 ||
    game.userAccuracy > 100
  ) {
    return false;
  }
  if (Array.isArray(game.moves) && game.moves.length > 0) {
    const hasEvaluatedPly = game.moves.some(
      (m) =>
        m.isUserMove &&
        (m.accuracy !== null || Number.isFinite(m.cpAfter) || Number.isFinite(m.winAfter))
    );
    if (!hasEvaluatedPly) {
      return false;
    }
  }
  return true;
}

/**
 * Formats numbers cleanly with at most 1 decimal place (omitting trailing `.0`).
 */
export function formatReadinessNumber(value: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(value)) return '0';
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(maxDecimals).replace(/\.0+$/, '');
}

/**
 * Natural Modern Standard Arabic game count phrasing (`مباراة واحدة`, `مباراتين`, `6 مباريات`, `11 مباراة`).
 */
export function formatArabicGameCount(count: number): string {
  const n = Math.max(0, Math.round(count));
  if (n === 1) return 'مباراة واحدة';
  if (n === 2) return 'مباراتين';
  if (n >= 3 && n <= 10) return `${n} مباريات`;
  return `${n} مباراة`;
}

/**
 * Natural Modern Standard Arabic play-day count phrasing (`يوم لعب واحد`, `يومي لعب`, `3 أيام لعب`, `11 يوم لعب`).
 */
export function formatArabicDayCount(count: number): string {
  const n = Math.max(0, Math.round(count));
  if (n === 1) return 'يوم لعب واحد';
  if (n === 2) return 'يومي لعب';
  if (n >= 3 && n <= 10) return `${n} أيام لعب`;
  return `${n} يوم لعب`;
}

function safeBlunders(game: AnalyzedGame): number {
  return Number.isFinite(game.blunders) && game.blunders >= 0 ? game.blunders : 0;
}

/**
 * Extracts `[%clk H:MM:SS(.d)?]` annotations from a PGN string into remaining seconds per ply.
 */
export function extractUserClocksFromPgn(
  pgn: string | undefined,
  userColor: 'white' | 'black'
): number[] {
  if (!pgn || typeof pgn !== 'string' || !pgn.includes('[%clk')) return [];
  const regex = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g;
  const allClocks: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pgn)) !== null) {
    const hrs = parseInt(match[1], 10) || 0;
    const mins = parseInt(match[2], 10) || 0;
    const secs = parseFloat(match[3]) || 0;
    allClocks.push(hrs * 3600 + mins * 60 + secs);
  }
  const targetParity = userColor === 'white' ? 0 : 1;
  return allClocks.filter((_, idx) => idx % 2 === targetParity);
}

/**
 * Clock-aware behavioral analysis for a single game:
 * - True rushing: user made blunders (`??`) with > 50% of starting clock remaining, OR lost
 *   the game while still having > 50% of starting clock remaining. Never flags clean wins!
 * - Time trouble: user made blunders (`??`) while under 15% of starting clock remaining.
 * Gracefully returns `hasClockData: false` when clock annotations are unavailable.
 */
export function analyzeGameClockBehavior(game: AnalyzedGame): GameClockBehavior {
  const initialClock =
    Number.isFinite(game?.initialClockSeconds) && game.initialClockSeconds > 0
      ? game.initialClockSeconds
      : 0;

  if (!game || initialClock <= 0) {
    return {
      hasClockData: false,
      initialClockSeconds: initialClock,
      finalUserClockSeconds: null,
      finalClockRatio: null,
      rushedBlunderCount: 0,
      lostWithHalfClockLeft: false,
      isRushedGame: false,
      timeTroubleBlunderCount: 0,
      hasTimeTroubleBlunder: false,
    };
  }

  const halfClockThreshold = initialClock * RUSHING_CLOCK_REMAINING_RATIO;
  const timeTroubleThreshold = initialClock * TIME_TROUBLE_CLOCK_REMAINING_RATIO;

  // Source A: Structured per-move clockSeconds from AnalyzedMove[]
  const userMovesWithClock = Array.isArray(game.moves)
    ? game.moves.filter(
        (m) =>
          m.isUserMove &&
          typeof m.clockSeconds === 'number' &&
          Number.isFinite(m.clockSeconds) &&
          m.clockSeconds >= 0
      )
    : [];

  if (userMovesWithClock.length > 0) {
    const finalUserClockSeconds =
      userMovesWithClock[userMovesWithClock.length - 1].clockSeconds!;
    const finalClockRatio = finalUserClockSeconds / initialClock;

    let rushedBlunderCount = 0;
    let timeTroubleBlunderCount = 0;

    for (const m of userMovesWithClock) {
      if (m.classification === 'Blunder') {
        if (m.clockSeconds! > halfClockThreshold) {
          rushedBlunderCount += 1;
        }
        if (m.clockSeconds! < timeTroubleThreshold) {
          timeTroubleBlunderCount += 1;
        }
      }
    }

    const lostWithHalfClockLeft =
      game.result === 'loss' && finalUserClockSeconds > halfClockThreshold;

    // Never flag rushing on a clean win with 0 blunders!
    const isRushedGame =
      rushedBlunderCount > 0 || lostWithHalfClockLeft;

    return {
      hasClockData: true,
      initialClockSeconds: initialClock,
      finalUserClockSeconds,
      finalClockRatio,
      rushedBlunderCount,
      lostWithHalfClockLeft,
      isRushedGame,
      timeTroubleBlunderCount,
      hasTimeTroubleBlunder: timeTroubleBlunderCount > 0,
    };
  }

  // Source B: Fallback to PGN [%clk H:MM:SS] annotations when move-level clocks aren't populated
  const pgnUserClocks = extractUserClocksFromPgn(game.pgn, game.userColor);
  if (pgnUserClocks.length > 0) {
    const finalUserClockSeconds = pgnUserClocks[pgnUserClocks.length - 1];
    const finalClockRatio = finalUserClockSeconds / initialClock;
    const blunders = safeBlunders(game);

    const rushedBlunderCount =
      blunders > 0 && finalUserClockSeconds > halfClockThreshold ? blunders : 0;
    const lostWithHalfClockLeft =
      game.result === 'loss' && finalUserClockSeconds > halfClockThreshold;
    const timeTroubleBlunderCount =
      blunders > 0 && finalUserClockSeconds < timeTroubleThreshold ? blunders : 0;

    return {
      hasClockData: true,
      initialClockSeconds: initialClock,
      finalUserClockSeconds,
      finalClockRatio,
      rushedBlunderCount,
      lostWithHalfClockLeft,
      isRushedGame: rushedBlunderCount > 0 || lostWithHalfClockLeft,
      timeTroubleBlunderCount,
      hasTimeTroubleBlunder: timeTroubleBlunderCount > 0,
    };
  }

  return {
    hasClockData: false,
    initialClockSeconds: initialClock,
    finalUserClockSeconds: null,
    finalClockRatio: null,
    rushedBlunderCount: 0,
    lostWithHalfClockLeft: false,
    isRushedGame: false,
    timeTroubleBlunderCount: 0,
    hasTimeTroubleBlunder: false,
  };
}

/**
 * Intelligent 100% client-side behavioral readiness engine.
 * Evaluates strictly games from the user's current local calendar day (00:00+) against
 * the player's personal analyzed baseline (last 30 analyzed games or all-time if fewer).
 *
 * Exact Priority Order:
 * 1. New Day (0 games today — tailored focus cue from the most recent previous day played)
 * 2. Tilt Warning (2+ consecutive losses < 3 min apart, OR loss + immediate re-queue with >=12% acc drop)
 * 3. True Rushing Detected (clock-aware: blunders or losses with >50% starting clock left; never clean wins)
 * 4. Real Session Fatigue (continuous session >= 60 mins OR 4+ games today with >=10% acc drop last 2 vs first 2)
 * 5. Daily Quota Completed (6+ games today)
 * 6. Time Trouble Pattern (blunders in 2+ games today under 15% starting clock)
 * 7. Peak Form (today avg acc >= baseline + 4%) / Steady Form (1-5 games today, healthy pacing)
 */
export function computeDailyPlayReadiness(
  games: readonly AnalyzedGame[],
  now: Date = new Date()
): DailyReadinessAdvice {
  const safeGames = Array.isArray(games) ? games : [];
  const totalGames = safeGames.length;
  const todayDateKey = getLocalCalendarDateKey(now);

  const startOfTodayMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  ).getTime();
  const startOfTomorrowMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  ).getTime();

  type DatedGameItem = {
    game: AnalyzedGame;
    startTs: number;
    endTs: number;
    dayKey: string;
    clock: GameClockBehavior;
  };

  const allDated: DatedGameItem[] = [];
  const todayItems: DatedGameItem[] = [];
  const priorItems: DatedGameItem[] = [];

  for (const g of safeGames) {
    const endTs = resolveGameTimestampMs(g as AnalyzedGame & { end_time?: number });
    if (endTs === null) continue;
    const dayKey = getLocalCalendarDateKey(new Date(endTs));
    const startTs = resolveGameStartTimestampMs(g, endTs);
    const clock = analyzeGameClockBehavior(g);
    const item: DatedGameItem = { game: g, startTs, endTs, dayKey, clock };
    allDated.push(item);
    if (endTs >= startOfTodayMs && endTs < startOfTomorrowMs) {
      todayItems.push(item);
    } else if (endTs < startOfTodayMs) {
      priorItems.push(item);
    }
  }

  // Sort chronological (oldest -> newest) for today's session analysis
  todayItems.sort((a, b) => a.endTs - b.endTs);
  // Sort newest-first for personal baseline and previous-day lookup
  const allNewestFirst = [...allDated].sort((a, b) => b.endTs - a.endTs);
  const priorNewestFirst = [...priorItems].sort((a, b) => b.endTs - a.endTs);

  // =========================================================================
  // COLD-START GATES & UNPOLLUTED PERSONAL BASELINE
  // - Cold-start gate: requires >= 20 analyzed games across >= 5 distinct days.
  // - Unpolluted baseline: strictly excludes the 5 most recent analyzed games
  //   so recent streaks or slumps never distort the personal baseline.
  // =========================================================================
  const priorAnalyzed = priorNewestFirst.filter((it) =>
    isGameAnalyzedForReadiness(it.game)
  );
  const allAnalyzed = allNewestFirst.filter((it) =>
    isGameAnalyzedForReadiness(it.game)
  );

  const analyzedGamesCount = allAnalyzed.length;
  const distinctPlayDaysCount = new Set(allAnalyzed.map((it) => it.dayKey)).size;
  const gamesRemainingToUnlock = Math.max(
    0,
    COLD_START_MIN_ANALYZED_GAMES - analyzedGamesCount
  );
  const daysRemainingToUnlock = Math.max(
    0,
    COLD_START_MIN_DISTINCT_DAYS - distinctPlayDaysCount
  );
  const isUnlocked =
    analyzedGamesCount >= COLD_START_MIN_ANALYZED_GAMES &&
    distinctPlayDaysCount >= COLD_START_MIN_DISTINCT_DAYS;
  const isColdStart = !isUnlocked;

  const baselineExcludedRecentCount = Math.min(
    BASELINE_RECENT_EXCLUSION_COUNT,
    allAnalyzed.length
  );
  const isolatedAnalyzedHistory = allAnalyzed.slice(
    BASELINE_RECENT_EXCLUSION_COUNT
  );
  const isolatedPriorHistory = isolatedAnalyzedHistory.filter(
    (it) => it.endTs < startOfTodayMs
  );
  const baselinePool = (
    isolatedPriorHistory.length >= 5
      ? isolatedPriorHistory
      : isolatedAnalyzedHistory
  ).slice(0, BASELINE_MAX_HISTORY);

  let baselineAcc: number | null = null;
  let baselineBlundersAvg: number | null = null;
  if (baselinePool.length > 0) {
    baselineAcc =
      baselinePool.reduce((sum, it) => sum + it.game.userAccuracy, 0) /
      baselinePool.length;
    baselineBlundersAvg =
      baselinePool.reduce((sum, it) => sum + safeBlunders(it.game), 0) /
      baselinePool.length;
  }

  // =========================================================================
  // TODAY'S CORE METRICS & BEHAVIORAL SIGNALS
  // =========================================================================
  const gamesPlayedToday = todayItems.length;
  let todayWins = 0;
  let todayLosses = 0;
  let todayDraws = 0;
  let todayRushedGamesCount = 0;
  let todayTimeTroubleGamesCount = 0;

  for (const item of todayItems) {
    if (item.game.result === 'win') todayWins += 1;
    else if (item.game.result === 'loss') todayLosses += 1;
    else todayDraws += 1;

    if (item.clock.isRushedGame) todayRushedGamesCount += 1;
    if (item.clock.hasTimeTroubleBlunder) todayTimeTroubleGamesCount += 1;
  }

  // Consecutive losses strictly within today's games (newest-first)
  let todayLossStreak = 0;
  for (let i = todayItems.length - 1; i >= 0; i--) {
    if (todayItems[i].game.result === 'loss') {
      todayLossStreak += 1;
    } else {
      break;
    }
  }

  const todayAnalyzedItems = todayItems.filter((it) =>
    isGameAnalyzedForReadiness(it.game)
  );
  const todayAnalyzedCount = todayAnalyzedItems.length;

  let todayAvgAccuracy: number | null = null;
  let todayTotalBlunders = 0;
  let todayAvgBlunders: number | null = null;
  if (todayAnalyzedCount > 0) {
    todayAvgAccuracy =
      todayAnalyzedItems.reduce((sum, it) => sum + it.game.userAccuracy, 0) /
      todayAnalyzedCount;
    todayTotalBlunders = todayAnalyzedItems.reduce(
      (sum, it) => sum + safeBlunders(it.game),
      0
    );
    todayAvgBlunders = todayTotalBlunders / todayAnalyzedCount;
  }

  // Active Session Grouping: consecutive games today with < 20 minutes gap
  let activeSessionItems: DatedGameItem[] = [];
  let activeSessionSpanMinutes = 0;
  if (todayItems.length > 0) {
    let sessionStartIdx = todayItems.length - 1;
    while (
      sessionStartIdx > 0 &&
      computeInterGameGapMinutes(
        todayItems[sessionStartIdx - 1],
        todayItems[sessionStartIdx]
      ) < SESSION_MAX_GAP_MINUTES
    ) {
      sessionStartIdx -= 1;
    }
    activeSessionItems = todayItems.slice(sessionStartIdx);
    const firstInSession = activeSessionItems[0];
    const lastInSession = activeSessionItems[activeSessionItems.length - 1];
    const sessionOriginTs = Math.min(firstInSession.startTs, firstInSession.endTs);
    activeSessionSpanMinutes = Math.max(
      0,
      (lastInSession.endTs - sessionOriginTs) / 60_000
    );
  }
  const activeSessionCount = activeSessionItems.length;

  // Signal 1: Tilt / Revenge-Queuing Detection (within current active session)
  let tiltRapidLosses = false;
  let tiltRequeueAccDrop = false;

  if (activeSessionItems.length >= 2) {
    // 1A. Lost 2+ games in a row at the tail of today's active session with < 3 mins between games
    if (todayLossStreak >= 2) {
      const tailStart = Math.max(0, activeSessionItems.length - todayLossStreak);
      for (let i = tailStart + 1; i < activeSessionItems.length; i++) {
        const gapMin = computeInterGameGapMinutes(
          activeSessionItems[i - 1],
          activeSessionItems[i]
        );
        if (gapMin < TILT_REQUEUE_MAX_GAP_MINUTES) {
          tiltRapidLosses = true;
          break;
        }
      }
    }

    // 1B. Lost a game and immediately re-queued (< 3 mins) with a sharp accuracy drop (>= 12% below personal baseline)
    if (baselineAcc !== null) {
      for (let i = activeSessionItems.length - 1; i >= 1; i--) {
        const curr = activeSessionItems[i];
        const prev = activeSessionItems[i - 1];
        if (prev.game.result === 'loss') {
          const gapMin = computeInterGameGapMinutes(prev, curr);
          if (
            gapMin < TILT_REQUEUE_MAX_GAP_MINUTES &&
            isGameAnalyzedForReadiness(curr.game) &&
            curr.game.userAccuracy <= baselineAcc - TILT_ACCURACY_DROP_THRESHOLD
          ) {
            tiltRequeueAccDrop = true;
            break;
          }
        }
      }
    }
  }
  const isTiltDetected = tiltRapidLosses || tiltRequeueAccDrop;

  // Signal 2: True Rushing Detection (Clock-Aware)
  const isTrueRushing = todayRushedGamesCount >= 1;

  // Signal 3: Real Session Fatigue Detection
  const isSessionDurationFatigue =
    activeSessionSpanMinutes >= SESSION_FATIGUE_MIN_MINUTES;

  let todayIntraDayAccDrop: number | null = null;
  let isIntraDayAccDropFatigue = false;
  if (
    gamesPlayedToday >= SESSION_FATIGUE_MIN_GAMES &&
    todayAnalyzedItems.length >= SESSION_FATIGUE_MIN_GAMES
  ) {
    const firstTwoAvg =
      (todayAnalyzedItems[0].game.userAccuracy +
        todayAnalyzedItems[1].game.userAccuracy) /
      2;
    const lastTwoAvg =
      (todayAnalyzedItems[todayAnalyzedItems.length - 2].game.userAccuracy +
        todayAnalyzedItems[todayAnalyzedItems.length - 1].game.userAccuracy) /
      2;
    todayIntraDayAccDrop = firstTwoAvg - lastTwoAvg;
    if (todayIntraDayAccDrop >= SESSION_FATIGUE_ACC_DROP_THRESHOLD) {
      isIntraDayAccDropFatigue = true;
    }
  }
  const isSessionFatigue = isSessionDurationFatigue || isIntraDayAccDropFatigue;

  // Signal 4: Time-Trouble Pattern (blunders in 2+ games today under 15% starting clock)
  const isTimeTroublePattern =
    todayTimeTroubleGamesCount >= TIME_TROUBLE_MIN_GAMES;

  const metrics: DailyReadinessMetrics = {
    todayDateKey,
    totalGames,
    gamesPlayedToday,
    dailyQuotaTarget: DAILY_QUOTA_TARGET,
    isColdStart,
    isUnlocked,
    analyzedGamesCount,
    distinctPlayDaysCount,
    minAnalyzedGamesRequired: COLD_START_MIN_ANALYZED_GAMES,
    minDistinctDaysRequired: COLD_START_MIN_DISTINCT_DAYS,
    gamesRemainingToUnlock,
    daysRemainingToUnlock,
    baselineExcludedRecentCount,
    baselineAcc,
    baselineBlundersAvg,
    baselineSampleSize: baselinePool.length,
    todayWins,
    todayLosses,
    todayDraws,
    todayLossStreak,
    todayAnalyzedCount,
    todayAvgAccuracy,
    todayTotalBlunders,
    todayAvgBlunders,
    activeSessionCount,
    activeSessionSpanMinutes,
    todayRushedGamesCount,
    todayTimeTroubleGamesCount,
    todayIntraDayAccDrop,
    isTiltDetected,
    isTrueRushing,
    isSessionFatigue,
    isTimeTroublePattern,
  };

  const todayCountLabelAr =
    gamesPlayedToday === 0
      ? 'مباريات اليوم: 0'
      : `لعبت اليوم: ${formatArabicGameCount(gamesPlayedToday)}`;
  const todayCountLabelEn = `Played today: ${gamesPlayedToday} ${
    gamesPlayedToday === 1 ? 'game' : 'games'
  }`;
  const quotaLabelAr = `${gamesPlayedToday}/${DAILY_QUOTA_TARGET} اليوم`;
  const quotaLabelEn = `${gamesPlayedToday}/${DAILY_QUOTA_TARGET} today`;

  // =========================================================================
  // PRIORITY 0 — Cold-Start Gate (< 20 analyzed games OR < 5 distinct days)
  // =========================================================================
  if (isColdStart) {
    const coldStartGamesProgressAr = `${analyzedGamesCount}/${COLD_START_MIN_ANALYZED_GAMES} مباراة محللة`;
    const coldStartGamesProgressEn = `${analyzedGamesCount}/${COLD_START_MIN_ANALYZED_GAMES} analyzed games`;
    const coldStartDaysProgressAr = `${distinctPlayDaysCount}/${COLD_START_MIN_DISTINCT_DAYS} أيام لعب`;
    const coldStartDaysProgressEn = `${distinctPlayDaysCount}/${COLD_START_MIN_DISTINCT_DAYS} play days`;

    if (gamesRemainingToUnlock > 0 && daysRemainingToUnlock > 0) {
      return {
        state: 'cold_start',
        reason: 'cold_start_need_games_and_days',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'معايرة الجاهزية',
        badgeEn: 'Calibrating Readiness',
        messageAr: `يتطلّب تفعيل تقييم الجاهزية تحليل ${COLD_START_MIN_ANALYZED_GAMES} مباراة على الأقل موزّعة على ${COLD_START_MIN_DISTINCT_DAYS} أيام لعب مختلفة — يتبقّى ${formatArabicGameCount(
          gamesRemainingToUnlock
        )} و${formatArabicDayCount(daysRemainingToUnlock)}.`,
        messageEn: `Full readiness scoring unlocks after ${COLD_START_MIN_ANALYZED_GAMES} analyzed games across ${COLD_START_MIN_DISTINCT_DAYS} distinct play days — ${gamesRemainingToUnlock} more ${
          gamesRemainingToUnlock === 1 ? 'game' : 'games'
        } and ${daysRemainingToUnlock} more play ${
          daysRemainingToUnlock === 1 ? 'day' : 'days'
        } remaining.`,
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        coldStartGamesProgressAr,
        coldStartGamesProgressEn,
        coldStartDaysProgressAr,
        coldStartDaysProgressEn,
        metrics,
      };
    }

    if (gamesRemainingToUnlock > 0) {
      return {
        state: 'cold_start',
        reason: 'cold_start_need_games',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'معايرة الجاهزية',
        badgeEn: 'Calibrating Readiness',
        messageAr: `اكتمل شرط أيام اللعب (${distinctPlayDaysCount}/${COLD_START_MIN_DISTINCT_DAYS} أيام) — يتبقّى تحليل ${formatArabicGameCount(
          gamesRemainingToUnlock
        )} لفتح تقييم الجاهزية الكامل.`,
        messageEn: `Play-days threshold met (${distinctPlayDaysCount}/${COLD_START_MIN_DISTINCT_DAYS} days) — analyze ${gamesRemainingToUnlock} more ${
          gamesRemainingToUnlock === 1 ? 'game' : 'games'
        } to unlock full readiness scoring.`,
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        coldStartGamesProgressAr,
        coldStartGamesProgressEn,
        coldStartDaysProgressAr,
        coldStartDaysProgressEn,
        metrics,
      };
    }

    return {
      state: 'cold_start',
      reason: 'cold_start_need_days',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'معايرة الجاهزية',
      badgeEn: 'Calibrating Readiness',
      messageAr: `اكتمل شرط عدد المباريات (${analyzedGamesCount}/${COLD_START_MIN_ANALYZED_GAMES} مباراة) — يتبقّى اللعب في ${formatArabicDayCount(
        daysRemainingToUnlock
      )} إضافية لفتح تقييم الجاهزية الكامل.`,
      messageEn: `Games threshold met (${analyzedGamesCount}/${COLD_START_MIN_ANALYZED_GAMES} games) — ${daysRemainingToUnlock} more distinct play ${
        daysRemainingToUnlock === 1 ? 'day' : 'days'
      } remaining to unlock full readiness scoring.`,
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      coldStartGamesProgressAr,
      coldStartGamesProgressEn,
      coldStartDaysProgressAr,
      coldStartDaysProgressEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 1 — New Day (0 games today, tailored cue from last played day)
  // =========================================================================
  if (gamesPlayedToday === 0) {
    if (priorNewestFirst.length > 0) {
      const lastDayKey = priorNewestFirst[0].dayKey;
      const lastDayItems = priorNewestFirst.filter((it) => it.dayKey === lastDayKey);
      const lastDayHadRushing = lastDayItems.some((it) => it.clock.isRushedGame);

      if (lastDayHadRushing) {
        return {
          state: 'new_day',
          reason: 'new_day_after_rushing',
          titleAr: 'جاهزيتك اليوم',
          titleEn: "Today's Readiness",
          badgeAr: 'يوم جديد',
          badgeEn: 'New Day',
          messageAr:
            'ذهن صافي ليوم جديد — آخر جلسة كان فيها تسرع والوقت معاك، استغل ساعتك النهاردة بهدوء.',
          messageEn:
            'Fresh mind for a new day — your last session had rushed moves with plenty of time left; use your clock calmly today.',
          todayCountLabelAr,
          todayCountLabelEn,
          quotaLabelAr,
          quotaLabelEn,
          metrics,
        };
      }

      const lastDayAnalyzed = lastDayItems.filter((it) =>
        isGameAnalyzedForReadiness(it.game)
      );
      if (lastDayAnalyzed.length > 0) {
        const lastDayAvgAcc =
          lastDayAnalyzed.reduce((s, it) => s + it.game.userAccuracy, 0) /
          lastDayAnalyzed.length;
        const lastDayAvgBlunders =
          lastDayAnalyzed.reduce((s, it) => s + safeBlunders(it.game), 0) /
          lastDayAnalyzed.length;

        const olderAnalyzedBeforeLastDay = priorAnalyzed.filter(
          (it) => it.dayKey !== lastDayKey
        );
        const isStrongLastSession =
          olderAnalyzedBeforeLastDay.length > 0 && baselineAcc !== null
            ? lastDayAvgAcc >= baselineAcc && lastDayAvgAcc >= 75
            : lastDayAvgAcc >= 80 && lastDayAvgBlunders <= 1;

        if (isStrongLastSession) {
          return {
            state: 'new_day',
            reason: 'new_day_after_strong',
            titleAr: 'جاهزيتك اليوم',
            titleEn: "Today's Readiness",
            badgeAr: 'يوم جديد',
            badgeEn: 'New Day',
            messageAr:
              'بداية يوم جديد — مستواك في آخر جلسة كان قوي ومستقر، حافظ على نفس الهدوء.',
            messageEn:
              'Fresh start today — your last session was sharp and steady, keep the same calm rhythm.',
            todayCountLabelAr,
            todayCountLabelEn,
            quotaLabelAr,
            quotaLabelEn,
            metrics,
          };
        }
      }
    }

    return {
      state: 'new_day',
      reason: 'new_day_default',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'يوم جديد',
      badgeEn: 'New Day',
      messageAr: 'يوم جديد وتركيز صافي — جاهز تبدأ أول مباراة النهاردة؟',
      messageEn: 'Fresh day and a clear mind — ready for your first game today?',
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 2 — Daily Quota Completed (6+ games today)
  // Always takes priority over in-session warnings so the app advises stopping
  // and reviewing, enriched with today's top behavioral takeaway.
  // =========================================================================
  if (gamesPlayedToday >= DAILY_QUOTA_TARGET) {
    if (isTiltDetected) {
      return {
        state: 'daily_limit',
        reason: 'quota_with_tilt',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'اكتملت الحصة',
        badgeEn: 'Quota Completed',
        messageAr:
          'اكتملت حصتك النهاردة — كان في دخول سريع للأدوار بعد الخسارة، افصل اللعب دلوقتي وراجع أخطاءك بهدوء.',
        messageEn:
          "You hit today's quota — noticed quick re-queues after losses; step away now and review your mistakes calmly.",
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        metrics,
      };
    }

    if (isTrueRushing) {
      return {
        state: 'daily_limit',
        reason: 'quota_with_rushing',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'اكتملت الحصة',
        badgeEn: 'Quota Completed',
        messageAr:
          'اكتملت حصتك النهاردة — أغلب أخطاءك حصلت ولسه معاك نص وقتك، راجعها دلوقتي وخلي هدفك بكرة تهدئة رتم النقلات.',
        messageEn:
          "You hit today's quota — most mistakes happened with plenty of clock left; review them now and aim for a calmer pace tomorrow.",
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        metrics,
      };
    }

    if (isSessionFatigue) {
      return {
        state: 'daily_limit',
        reason: 'quota_with_fatigue',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'اكتملت الحصة',
        badgeEn: 'Quota Completed',
        messageAr:
          'اكتملت حصتك النهاردة — تركيزك نزل شوية في آخر الجلسة، خُد راحة وراجع أخطاءك بدل إجهاد ذهنك.',
        messageEn:
          "You hit today's quota — focus dipped late in the session; rest up and review your mistakes instead of straining further.",
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        metrics,
      };
    }

    if (isTimeTroublePattern) {
      return {
        state: 'daily_limit',
        reason: 'quota_with_time_trouble',
        titleAr: 'جاهزيتك اليوم',
        titleEn: "Today's Readiness",
        badgeAr: 'اكتملت الحصة',
        badgeEn: 'Quota Completed',
        messageAr:
          'اكتملت حصتك النهاردة — أغلب أخطاءك كانت تحت ضغط الوقت، راجعها وحاول بكرة تسيب وقت أكتر لنص الدور.',
        messageEn:
          "You hit today's quota — most mistakes happened under time trouble; review them and save more clock for the middlegame tomorrow.",
        todayCountLabelAr,
        todayCountLabelEn,
        quotaLabelAr,
        quotaLabelEn,
        metrics,
      };
    }

    return {
      state: 'quota_calm',
      reason: 'quota_completed',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'اكتملت الحصة',
      badgeEn: 'Quota Completed',
      messageAr:
        'أداؤك كان مستقر وأكملت حصتك النهاردة — وقت مثالي لمراجعة أخطاءك بدل إجهاد تركيزك.',
      messageEn:
        'Solid form today and your quota is complete — ideal time to review your mistakes instead of straining your focus.',
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 3 — Tilt Warning (Revenge-queuing after losses, 1-5 games today)
  // =========================================================================
  if (isTiltDetected) {
    return {
      state: 'tilt',
      reason: tiltRapidLosses ? 'tilt_rapid_losses' : 'tilt_requeue_acc_drop',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'تنبيه ضغط نفسي',
      badgeEn: 'Tilt Warning',
      messageAr:
        'دخلت أدوار ورا بعض بسرعة بعد خسارة ودقتك نزلت عن متوسطك — اقف 15 دقيقة عشان متخسرش نقاط مجانية.',
      messageEn:
        'Quick re-queues after a loss and accuracy dipped below your baseline — step away for 15 minutes to protect your rating.',
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 4 — True Rushing Detected (Clock-Aware, 1-5 games today)
  // =========================================================================
  if (isTrueRushing) {
    return {
      state: 'rushing',
      reason: 'rushing_clock_blunder_or_loss',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'تسرع في اللعب',
      badgeEn: 'Rushing Detected',
      messageAr:
        'حصلت أخطاء النهاردة ولسه معاك نص وقتك تقريباً — إنت بتلعب رابيد بسرعة بليتز، خد 10 ثواني زيادة قبل النقلات الحاسمة.',
      messageEn:
        'Mistakes happened today with over half your clock left — slow down and use your Rapid time before critical moves.',
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 5 — Real Session Fatigue (1-5 games today)
  // =========================================================================
  if (isSessionFatigue) {
    return {
      state: 'fatigue',
      reason: isSessionDurationFatigue
        ? 'fatigue_session_duration'
        : 'fatigue_accuracy_drop',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'بداية إرهاق',
      badgeEn: 'Fatigue Sign',
      messageAr:
        'تركيزك بدأ ينزل مقارنة ببداية جلستك النهاردة — فصلان ربع ساعة هيرجعلك حدتك أحسن من الاستمرار.',
      messageEn:
        "Your accuracy is dipping compared to the start of today's session — a 15-minute break will serve you better than pushing through.",
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 6 — Time Trouble Pattern (1-5 games today)
  // =========================================================================
  if (isTimeTroublePattern) {
    return {
      state: 'time_trouble',
      reason: 'time_trouble_pattern',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'ضغط وقت',
      badgeEn: 'Time Trouble',
      messageAr:
        'أغلب أخطاءك النهاردة حصلت في آخر دقايق ساعتك — حاول متطولش زيادة في الافتتاح عشان تسيب وقت لنص الدور.',
      messageEn:
        "Most of today's mistakes happened under time pressure — play the opening a bit smoother to save clock for the middlegame.",
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  // =========================================================================
  // PRIORITY 7 — Peak / Steady Form (1 to 5 games today, healthy pacing)
  // =========================================================================
  if (
    todayAvgAccuracy !== null &&
    baselineAcc !== null &&
    todayAvgAccuracy >= baselineAcc + PEAK_FORM_ACC_BOOST_THRESHOLD
  ) {
    return {
      state: 'peak',
      reason: 'peak_form',
      titleAr: 'جاهزيتك اليوم',
      titleEn: "Today's Readiness",
      badgeAr: 'في القمة',
      badgeEn: 'Peak Form',
      messageAr:
        'دقتك النهاردة أعلى من متوسطك ورتمك ممتاز — استغل الصفاء ده وكمل بنفس التركيز.',
      messageEn:
        "Today's accuracy is above your baseline with great pacing — ride this focus and keep playing calmly.",
      todayCountLabelAr,
      todayCountLabelEn,
      quotaLabelAr,
      quotaLabelEn,
      metrics,
    };
  }

  return {
    state: 'steady',
    reason: 'steady_form',
    titleAr: 'جاهزيتك اليوم',
    titleEn: "Today's Readiness",
    badgeAr: 'أداء مستقر',
    badgeEn: 'Steady Form',
    messageAr: 'وتيرتك متزنة وتركيزك جيد النهاردة — كمل بنفس الهدوء.',
    messageEn: 'Balanced pace and solid focus today — keep going calmly.',
    todayCountLabelAr,
    todayCountLabelEn,
    quotaLabelAr,
    quotaLabelEn,
    metrics,
  };
}

/**
 * Helper to select localized copy from a computed `DailyReadinessAdvice`.
 */
export function getLocalizedReadinessCopy(
  advice: DailyReadinessAdvice,
  language: AppLanguage
): {
  title: string;
  badge: string;
  message: string;
  todayCountLabel: string;
  quotaLabel: string;
  coldStartGamesProgress?: string;
  coldStartDaysProgress?: string;
} {
  const isAr = language === 'ar';
  return {
    title: isAr ? advice.titleAr : advice.titleEn,
    badge: isAr ? advice.badgeAr : advice.badgeEn,
    message: isAr ? advice.messageAr : advice.messageEn,
    todayCountLabel: isAr ? advice.todayCountLabelAr : advice.todayCountLabelEn,
    quotaLabel: isAr ? advice.quotaLabelAr : advice.quotaLabelEn,
    coldStartGamesProgress: isAr
      ? advice.coldStartGamesProgressAr
      : advice.coldStartGamesProgressEn,
    coldStartDaysProgress: isAr
      ? advice.coldStartDaysProgressAr
      : advice.coldStartDaysProgressEn,
  };
}

/**
 * Checks whether the readiness card was dismissed for today's local calendar date.
 */
export function isReadinessDismissedForDate(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  todayDateKey: string = getLocalCalendarDateKey()
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(READINESS_DISMISS_STORAGE_KEY) === todayDateKey;
  } catch {
    return false;
  }
}

/**
 * Persists today's YYYY-MM-DD calendar date so the card stays hidden until local midnight.
 */
export function saveReadinessDismissedForDate(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  todayDateKey: string = getLocalCalendarDateKey()
): void {
  if (!storage) return;
  try {
    storage.setItem(READINESS_DISMISS_STORAGE_KEY, todayDateKey);
  } catch {
    // ignore private browsing quota errors
  }
}

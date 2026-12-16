import test from 'node:test';
import assert from 'node:assert/strict';
import { AnalyzedGame, AnalyzedMove, GameResult, MoveClassification } from '../types/chess';
import {
  analyzeGameClockBehavior,
  BASELINE_RECENT_EXCLUSION_COUNT,
  COLD_START_MIN_ANALYZED_GAMES,
  COLD_START_MIN_DISTINCT_DAYS,
  computeDailyPlayReadiness,
  extractUserClocksFromPgn,
  formatArabicDayCount,
  formatArabicGameCount,
  getLocalCalendarDateKey,
  getLocalizedReadinessCopy,
  getMsUntilNextLocalMidnight,
  isReadinessDismissedForDate,
  READINESS_DISMISS_STORAGE_KEY,
  resolveGameTimestampMs,
  saveReadinessDismissedForDate,
} from './dailyReadiness';

const FIXED_NOW = new Date(2026, 11, 15, 16, 0, 0); // Dec 15, 2026 16:00 local

function localTimestamp(
  daysAgo: number,
  hour: number,
  minute: number,
  second: number = 0
): number {
  return new Date(
    FIXED_NOW.getFullYear(),
    FIXED_NOW.getMonth(),
    FIXED_NOW.getDate() - daysAgo,
    hour,
    minute,
    second,
    0
  ).getTime();
}

function makeMove(overrides: Partial<{
  ply: number;
  isUserMove: boolean;
  classification: MoveClassification;
  clockSeconds: number | null;
}> = {}): AnalyzedMove {
  return {
    ply: overrides.ply ?? 1,
    moveNumber: Math.ceil((overrides.ply ?? 1) / 2),
    color: 'white',
    isUserMove: overrides.isUserMove ?? true,
    san: 'Nf3',
    uci: 'g1f3',
    fenBefore: '',
    fenAfter: '',
    cpBefore: 20,
    cpAfter: 20,
    mateBefore: null,
    mateAfter: null,
    cpLoss: overrides.classification === 'Blunder' ? 350 : 10,
    winBefore: 52,
    winAfter: overrides.classification === 'Blunder' ? 20 : 51,
    winLoss: overrides.classification === 'Blunder' ? 32 : 1,
    accuracy: overrides.classification === 'Blunder' ? 15 : 92,
    classification: overrides.classification ?? 'Good',
    evalSource: 'Stockfish WASM',
    clockSeconds: overrides.clockSeconds !== undefined ? overrides.clockSeconds : null,
    timeSpentSeconds: 10,
    phase: 'middlegame',
    pieceInvolved: 'n',
    moveKind: 'quiet',
    isForced: false,
    isTheory: false,
  };
}

function makeGame(
  index: number,
  overrides: Partial<{
    daysAgo: number;
    hour: number;
    minute: number;
    second: number;
    createdAt: number;
    end_time: number;
    pgn: string;
    result: GameResult;
    userAccuracy: number;
    blunders: number;
    initialClockSeconds: number;
    moves: AnalyzedMove[];
  }> = {}
): AnalyzedGame & { end_time?: number } {
  const daysAgo = overrides.daysAgo ?? 0;
  const hour = overrides.hour ?? 12;
  const minute = overrides.minute ?? index;
  const second = overrides.second ?? 0;
  const createdAt =
    overrides.createdAt !== undefined
      ? overrides.createdAt
      : localTimestamp(daysAgo, hour, minute, second);

  const game: AnalyzedGame & { end_time?: number } = {
    gameId: `g-${index}`,
    platform: 'chess.com',
    timeClass: 'rapid',
    username: 'tester',
    userColor: 'white',
    opponentName: `Opp${index}`,
    userRating: 1650,
    opponentRating: 1640,
    result: overrides.result ?? 'win',
    termination: 'normal',
    speed: 'rapid',
    createdAt,
    eco: 'B13',
    openingName: 'Caro-Kann Defense: Exchange Variation',
    initialClockSeconds: overrides.initialClockSeconds ?? 600,
    incrementSeconds: 0,
    pgn: overrides.pgn ?? '',
    hasLichessEvals: true,
    evalSource: 'Stockfish WASM',
    engineBackend: 'stockfish',
    engineVersion: 'sf-v2-winpct',
    analysisDepth: 14,
    userAccuracy: overrides.userAccuracy ?? 80,
    opponentAccuracy: 78,
    userAcpl: 31.6,
    opponentAcpl: 38,
    openingAccuracy15: 85,
    firstOutOfBookMove: 6,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 1,
    mistakes: 1,
    blunders: overrides.blunders ?? 0,
    moves: overrides.moves ?? [],
  };

  if (overrides.end_time !== undefined) {
    game.end_time = overrides.end_time;
  }

  return game;
}

function makePersonalBaselineHistory(acc: number = 80, blunders: number = 1): AnalyzedGame[] {
  // 25 analyzed games spread across 9 distinct prior play days (>= 20 games & >= 5 days,
  // leaving 20 unpolluted baseline games after isolating the 5 most recent games).
  return Array.from({ length: 25 }, (_, i) =>
    makeGame(100 + i, {
      daysAgo: 2 + Math.floor(i / 3),
      hour: 10 + (i % 3),
      minute: 0,
      result: i % 2 === 0 ? 'win' : 'draw',
      userAccuracy: acc,
      blunders,
      moves: [makeMove({ ply: 1, clockSeconds: 260, classification: 'Good' })],
    })
  );
}

function assertNoDuplicateCounterInMessage(msgAr: string, msgEn: string) {
  assert.ok(!/\(\d+\/6\)/.test(msgAr), `Unexpected (X/6) in AR message: ${msgAr}`);
  assert.ok(!/\(\d+\/6\)/.test(msgEn), `Unexpected (X/6) in EN message: ${msgEn}`);
  assert.ok(!/\(\d+\s+مبار/.test(msgAr), `Unexpected (X مباريات) in AR message: ${msgAr}`);
  assert.ok(!/\(\d+\s+games?\)/.test(msgEn), `Unexpected (X games) in EN message: ${msgEn}`);
}

test('Cold-start gates require >= 20 analyzed games across >= 5 distinct play days and isolate last 5 games from baseline', () => {
  // 0 games -> cold_start needing 20 games and 5 days, same-day play count = 0
  const zeroRes = computeDailyPlayReadiness([], FIXED_NOW);
  assert.equal(zeroRes.state, 'cold_start');
  assert.equal(zeroRes.reason, 'cold_start_need_games_and_days');
  assert.equal(zeroRes.metrics.isColdStart, true);
  assert.equal(zeroRes.metrics.isUnlocked, false);
  assert.equal(zeroRes.metrics.gamesRemainingToUnlock, COLD_START_MIN_ANALYZED_GAMES);
  assert.equal(zeroRes.metrics.daysRemainingToUnlock, COLD_START_MIN_DISTINCT_DAYS);
  assert.equal(zeroRes.metrics.gamesPlayedToday, 0);
  assert.equal(zeroRes.todayCountLabelAr, 'مباريات اليوم: 0');
  assert.equal(zeroRes.todayCountLabelEn, 'Played today: 0 games');

  // 24 games across only 3 distinct days (including 2 played today) -> still cold_start (needs 2 more days)
  const manyGamesFewDays = Array.from({ length: 24 }, (_, i) =>
    makeGame(200 + i, {
      daysAgo: i < 2 ? 0 : i < 12 ? 1 : 2,
      hour: 9 + (i % 10),
      minute: i,
      userAccuracy: 80,
      moves: [makeMove({ ply: 1, clockSeconds: 250, classification: 'Good' })],
    })
  );
  const resNeedDays = computeDailyPlayReadiness(manyGamesFewDays, FIXED_NOW);
  assert.equal(resNeedDays.state, 'cold_start');
  assert.equal(resNeedDays.reason, 'cold_start_need_days');
  assert.equal(resNeedDays.metrics.gamesRemainingToUnlock, 0);
  assert.equal(resNeedDays.metrics.daysRemainingToUnlock, 2);
  assert.equal(resNeedDays.metrics.gamesPlayedToday, 2);
  assert.equal(resNeedDays.todayCountLabelAr, 'لعبت اليوم: مباراتين');
  assert.equal(resNeedDays.todayCountLabelEn, 'Played today: 2 games');

  // 14 games across 6 distinct days -> still cold_start (needs 6 more games)
  const fewGamesManyDays = Array.from({ length: 14 }, (_, i) =>
    makeGame(300 + i, {
      daysAgo: 1 + (i % 6),
      hour: 12 + Math.floor(i / 6),
      minute: i,
      userAccuracy: 80,
      moves: [makeMove({ ply: 1, clockSeconds: 250, classification: 'Good' })],
    })
  );
  const resNeedGames = computeDailyPlayReadiness(fewGamesManyDays, FIXED_NOW);
  assert.equal(resNeedGames.state, 'cold_start');
  assert.equal(resNeedGames.reason, 'cold_start_need_games');
  assert.equal(resNeedGames.metrics.gamesRemainingToUnlock, 6);
  assert.equal(resNeedGames.metrics.daysRemainingToUnlock, 0);

  // Exact boundary: 20 analyzed games across 5 distinct days, where the 5 most recent games
  // are a severe 40% slump while the older 15 games are 82% -> unlocked AND baselineAcc === 82%!
  const older15 = Array.from({ length: 15 }, (_, i) =>
    makeGame(400 + i, {
      daysAgo: 2 + Math.floor(i / 4), // daysAgo 2, 3, 4, 5 (4 distinct days)
      hour: 10 + (i % 4),
      minute: 0,
      userAccuracy: 82,
      blunders: 1,
      moves: [makeMove({ ply: 1, clockSeconds: 250, classification: 'Good' })],
    })
  );
  const recentSlump5 = Array.from({ length: 5 }, (_, i) =>
    makeGame(500 + i, {
      daysAgo: 1, // 5th distinct day (yesterday), newest 5 games
      hour: 15 + i,
      minute: 0,
      result: 'draw',
      userAccuracy: 40,
      blunders: 5,
      moves: [makeMove({ ply: 1, clockSeconds: 250, classification: 'Good' })],
    })
  );
  const unlockedUnpolluted = computeDailyPlayReadiness(
    [...older15, ...recentSlump5],
    FIXED_NOW
  );
  assert.equal(unlockedUnpolluted.metrics.isColdStart, false);
  assert.equal(unlockedUnpolluted.metrics.isUnlocked, true);
  assert.equal(
    unlockedUnpolluted.metrics.baselineExcludedRecentCount,
    BASELINE_RECENT_EXCLUSION_COUNT
  );
  assert.equal(unlockedUnpolluted.metrics.baselineSampleSize, 15);
  assert.equal(unlockedUnpolluted.metrics.baselineAcc, 82);
  assert.equal(unlockedUnpolluted.metrics.baselineBlundersAvg, 1);
  assert.equal(unlockedUnpolluted.state, 'new_day');
});

test('Priority 1 — New Day (0 games today) has zero duplicate counters and tailors focus cue to last session played', () => {
  const baselineHistory = makePersonalBaselineHistory(80);
  const defaultNewDayGames = [
    ...baselineHistory,
    makeGame(99, {
      daysAgo: 1,
      hour: 17,
      minute: 0,
      result: 'draw',
      userAccuracy: 74,
      blunders: 1,
      moves: [makeMove({ ply: 30, clockSeconds: 210, classification: 'Good' })],
    }),
  ];
  const emptyRes = computeDailyPlayReadiness(defaultNewDayGames, FIXED_NOW);
  assert.equal(emptyRes.state, 'new_day');
  assert.equal(emptyRes.reason, 'new_day_default');
  assert.equal(emptyRes.quotaLabelAr, '0/6 اليوم');
  assert.equal(emptyRes.quotaLabelEn, '0/6 today');
  assert.equal(emptyRes.todayCountLabelAr, 'مباريات اليوم: 0');
  assert.equal(emptyRes.todayCountLabelEn, 'Played today: 0 games');
  assert.equal(emptyRes.messageAr, 'يوم جديد وتركيز صافي — جاهز تبدأ أول مباراة النهاردة؟');
  assert.equal(emptyRes.messageEn, 'Fresh day and a clear mind — ready for your first game today?');
  assertNoDuplicateCounterInMessage(emptyRes.messageAr, emptyRes.messageEn);

  // Last session had rushing -> midnight rollover gives rushing cue cleanly
  const yesterdayRushed = [
    ...makePersonalBaselineHistory(80),
    makeGame(1, {
      daysAgo: 1,
      hour: 23,
      minute: 55,
      result: 'loss',
      userAccuracy: 71,
      blunders: 1,
      moves: [makeMove({ ply: 15, classification: 'Blunder', clockSeconds: 420 })],
    }),
  ];
  const resAfterRushing = computeDailyPlayReadiness(
    yesterdayRushed,
    new Date(2026, 11, 15, 0, 1, 0)
  );
  assert.equal(resAfterRushing.state, 'new_day');
  assert.equal(resAfterRushing.reason, 'new_day_after_rushing');
  assertNoDuplicateCounterInMessage(resAfterRushing.messageAr, resAfterRushing.messageEn);

  // Last session had strong accuracy -> strong session cue
  const yesterdayStrong = [
    ...makePersonalBaselineHistory(80),
    makeGame(1, {
      daysAgo: 1,
      hour: 18,
      minute: 0,
      result: 'win',
      userAccuracy: 85,
      blunders: 0,
      moves: [makeMove({ ply: 35, classification: 'Good', clockSeconds: 220 })],
    }),
  ];
  const resAfterStrong = computeDailyPlayReadiness(yesterdayStrong, FIXED_NOW);
  assert.equal(resAfterStrong.state, 'new_day');
  assert.equal(resAfterStrong.reason, 'new_day_after_strong');
  assertNoDuplicateCounterInMessage(resAfterStrong.messageAr, resAfterStrong.messageEn);
});

test('Priority 2 — Daily Quota Completed (6+ games) ALWAYS overrides in-session warnings with dynamic behavioral takeaway & correct accent', () => {
  const history = makePersonalBaselineHistory(82);

  // 2A. 6 games + Tilt -> Quota Completed (amber daily_limit) with Tilt takeaway
  const quotaWithTilt = [
    ...history,
    ...Array.from({ length: 4 }, (_, i) =>
      makeGame(i, { daysAgo: 0, hour: 9 + i, minute: 0, result: 'win', userAccuracy: 83, blunders: 0 })
    ),
    makeGame(5, { daysAgo: 0, hour: 14, minute: 0, result: 'loss', userAccuracy: 75, blunders: 1 }),
    makeGame(6, { daysAgo: 0, hour: 14, minute: 2, result: 'loss', userAccuracy: 68, blunders: 1 }),
  ];
  const resQTilt = computeDailyPlayReadiness(quotaWithTilt, FIXED_NOW);
  assert.equal(resQTilt.state, 'daily_limit');
  assert.equal(resQTilt.reason, 'quota_with_tilt');
  assert.equal(resQTilt.badgeAr, 'اكتملت الحصة');
  assert.equal(resQTilt.badgeEn, 'Quota Completed');
  assert.equal(resQTilt.quotaLabelAr, '6/6 اليوم');
  assert.equal(
    resQTilt.messageAr,
    'اكتملت حصتك النهاردة — كان في دخول سريع للأدوار بعد الخسارة، افصل اللعب دلوقتي وراجع أخطاءك بهدوء.'
  );
  assert.equal(
    resQTilt.messageEn,
    "You hit today's quota — noticed quick re-queues after losses; step away now and review your mistakes calmly."
  );
  assertNoDuplicateCounterInMessage(resQTilt.messageAr, resQTilt.messageEn);

  // 2B. 6 games + Rushing (clock-aware) -> Quota Completed (amber daily_limit) with Rushing takeaway
  const quotaWithRushing = [
    ...history,
    ...Array.from({ length: 5 }, (_, i) =>
      makeGame(i, { daysAgo: 0, hour: 9 + i, minute: 0, result: 'win', userAccuracy: 83, blunders: 0 })
    ),
    makeGame(6, {
      daysAgo: 0,
      hour: 15,
      minute: 0,
      result: 'loss',
      userAccuracy: 74,
      blunders: 1,
      moves: [makeMove({ ply: 17, classification: 'Blunder', clockSeconds: 410 })],
    }),
  ];
  const resQRush = computeDailyPlayReadiness(quotaWithRushing, FIXED_NOW);
  assert.equal(resQRush.state, 'daily_limit');
  assert.equal(resQRush.reason, 'quota_with_rushing');
  assert.equal(
    resQRush.messageAr,
    'اكتملت حصتك النهاردة — أغلب أخطاءك حصلت ولسه معاك نص وقتك، راجعها دلوقتي وخلي هدفك بكرة تهدئة رتم النقلات.'
  );
  assert.equal(
    resQRush.messageEn,
    "You hit today's quota — most mistakes happened with plenty of clock left; review them now and aim for a calmer pace tomorrow."
  );
  assertNoDuplicateCounterInMessage(resQRush.messageAr, resQRush.messageEn);

  // 2C. 6 games + Fatigue (intraday accuracy drop >= 10%) -> Quota Completed (amber daily_limit) with Fatigue takeaway
  const quotaWithFatigue = [
    ...history,
    makeGame(1, { daysAgo: 0, hour: 9, minute: 0, result: 'win', userAccuracy: 89, blunders: 0 }),
    makeGame(2, { daysAgo: 0, hour: 10, minute: 0, result: 'win', userAccuracy: 87, blunders: 0 }),
    makeGame(3, { daysAgo: 0, hour: 11, minute: 0, result: 'win', userAccuracy: 82, blunders: 0 }),
    makeGame(4, { daysAgo: 0, hour: 12, minute: 0, result: 'draw', userAccuracy: 80, blunders: 0 }),
    makeGame(5, { daysAgo: 0, hour: 13, minute: 0, result: 'draw', userAccuracy: 76, blunders: 0 }),
    makeGame(6, { daysAgo: 0, hour: 14, minute: 0, result: 'loss', userAccuracy: 74, blunders: 0 }),
  ];
  const resQFatigue = computeDailyPlayReadiness(quotaWithFatigue, FIXED_NOW);
  assert.equal(resQFatigue.state, 'daily_limit');
  assert.equal(resQFatigue.reason, 'quota_with_fatigue');
  assert.equal(
    resQFatigue.messageAr,
    'اكتملت حصتك النهاردة — تركيزك نزل شوية في آخر الجلسة، خُد راحة وراجع أخطاءك بدل إجهاد ذهنك.'
  );
  assert.equal(
    resQFatigue.messageEn,
    "You hit today's quota — focus dipped late in the session; rest up and review your mistakes instead of straining further."
  );
  assertNoDuplicateCounterInMessage(resQFatigue.messageAr, resQFatigue.messageEn);

  // 2D. 6 games + Time Trouble -> Quota Completed (amber daily_limit) with Time Trouble takeaway
  const quotaWithTT = [
    ...history,
    ...Array.from({ length: 4 }, (_, i) =>
      makeGame(i, { daysAgo: 0, hour: 9 + i, minute: 0, result: 'win', userAccuracy: 82, blunders: 0 })
    ),
    makeGame(5, {
      daysAgo: 0,
      hour: 13,
      minute: 0,
      result: 'draw',
      userAccuracy: 79,
      blunders: 1,
      moves: [makeMove({ ply: 51, classification: 'Blunder', clockSeconds: 45 })],
    }),
    makeGame(6, {
      daysAgo: 0,
      hour: 14,
      minute: 0,
      result: 'win',
      userAccuracy: 80,
      blunders: 1,
      moves: [makeMove({ ply: 55, classification: 'Blunder', clockSeconds: 60 })],
    }),
  ];
  const resQTT = computeDailyPlayReadiness(quotaWithTT, FIXED_NOW);
  assert.equal(resQTT.state, 'daily_limit');
  assert.equal(resQTT.reason, 'quota_with_time_trouble');
  assert.equal(
    resQTT.messageAr,
    'اكتملت حصتك النهاردة — أغلب أخطاءك كانت تحت ضغط الوقت، راجعها وحاول بكرة تسيب وقت أكتر لنص الدور.'
  );
  assert.equal(
    resQTT.messageEn,
    "You hit today's quota — most mistakes happened under time trouble; review them and save more clock for the middlegame tomorrow."
  );
  assertNoDuplicateCounterInMessage(resQTT.messageAr, resQTT.messageEn);

  // 2E. 6 steady games with NO behavioral issues -> calm emerald/blue quota_calm state!
  const quotaSteady = [
    ...history,
    ...Array.from({ length: 6 }, (_, i) =>
      makeGame(i, {
        daysAgo: 0,
        hour: 9 + Math.floor((i * 30) / 60),
        minute: (i * 30) % 60,
        result: 'win',
        userAccuracy: 83,
        blunders: 0,
        moves: [makeMove({ ply: 39, classification: 'Good', clockSeconds: 210 })],
      })
    ),
  ];
  const resQCalm = computeDailyPlayReadiness(quotaSteady, FIXED_NOW);
  assert.equal(resQCalm.state, 'quota_calm');
  assert.equal(resQCalm.reason, 'quota_completed');
  assert.equal(resQCalm.badgeAr, 'اكتملت الحصة');
  assert.equal(resQCalm.badgeEn, 'Quota Completed');
  assert.equal(
    resQCalm.messageAr,
    'أداؤك كان مستقر وأكملت حصتك النهاردة — وقت مثالي لمراجعة أخطاءك بدل إجهاد تركيزك.'
  );
  assert.equal(
    resQCalm.messageEn,
    'Solid form today and your quota is complete — ideal time to review your mistakes instead of straining your focus.'
  );
  assertNoDuplicateCounterInMessage(resQCalm.messageAr, resQCalm.messageEn);
});

test('Priorities 3–7 (1 to 5 games today) detect Tilt, Clock-Aware Rushing, Fatigue, Time Trouble, Peak, and Steady with zero duplicate counters', () => {
  const history = makePersonalBaselineHistory(82);

  // Priority 3: Tilt (2 rapid losses < 3 mins apart)
  const rapidLosses = [
    ...history,
    makeGame(1, { daysAgo: 0, hour: 14, minute: 0, result: 'loss', userAccuracy: 74, blunders: 1 }),
    makeGame(2, { daysAgo: 0, hour: 14, minute: 2, result: 'loss', userAccuracy: 71, blunders: 1 }),
  ];
  const resTilt = computeDailyPlayReadiness(rapidLosses, FIXED_NOW);
  assert.equal(resTilt.state, 'tilt');
  assert.equal(resTilt.quotaLabelAr, '2/6 اليوم');
  assertNoDuplicateCounterInMessage(resTilt.messageAr, resTilt.messageEn);

  // Priority 4: Clock-Aware Rushing (blunder with >50% clock left) — NEVER triggers on clean short wins
  const cleanShortWin = [
    ...history,
    makeGame(1, {
      daysAgo: 0,
      hour: 14,
      minute: 0,
      result: 'win',
      userAccuracy: 94,
      blunders: 0,
      moves: [makeMove({ ply: 11, classification: 'Best', clockSeconds: 540 })],
    }),
  ];
  const resCleanWin = computeDailyPlayReadiness(cleanShortWin, FIXED_NOW);
  assert.equal(resCleanWin.metrics.isTrueRushing, false);
  assert.equal(resCleanWin.state, 'peak');
  assertNoDuplicateCounterInMessage(resCleanWin.messageAr, resCleanWin.messageEn);

  const rushedBlunder = [
    ...history,
    makeGame(1, {
      daysAgo: 0,
      hour: 14,
      minute: 0,
      result: 'draw',
      userAccuracy: 76,
      blunders: 1,
      moves: [makeMove({ ply: 19, classification: 'Blunder', clockSeconds: 390 })],
    }),
  ];
  const resRushed = computeDailyPlayReadiness(rushedBlunder, FIXED_NOW);
  assert.equal(resRushed.state, 'rushing');
  assertNoDuplicateCounterInMessage(resRushed.messageAr, resRushed.messageEn);

  // PGN [%clk] fallback
  const pgnRushedLoss = makeGame(2, {
    daysAgo: 0,
    hour: 14,
    minute: 20,
    result: 'loss',
    blunders: 1,
    moves: [],
    pgn: '1. e4 {[%clk 0:09:55]} 1... e5 {[%clk 0:09:50]} 2. Qh5 {[%clk 0:06:15]} 2... Nc6 {[%clk 0:09:40]}',
  });
  assert.deepEqual(extractUserClocksFromPgn(pgnRushedLoss.pgn, 'white'), [595, 375]);
  assert.equal(analyzeGameClockBehavior(pgnRushedLoss).isRushedGame, true);

  // Priority 5: Fatigue (4 games with >= 10% intraday drop)
  const accFadeDay = [
    ...history,
    makeGame(1, { daysAgo: 0, hour: 9, minute: 0, result: 'win', userAccuracy: 87, blunders: 0 }),
    makeGame(2, { daysAgo: 0, hour: 10, minute: 0, result: 'win', userAccuracy: 85, blunders: 0 }),
    makeGame(3, { daysAgo: 0, hour: 12, minute: 0, result: 'draw', userAccuracy: 75, blunders: 0 }),
    makeGame(4, { daysAgo: 0, hour: 14, minute: 0, result: 'loss', userAccuracy: 73, blunders: 0 }),
  ];
  const resFatigue = computeDailyPlayReadiness(accFadeDay, FIXED_NOW);
  assert.equal(resFatigue.state, 'fatigue');
  assertNoDuplicateCounterInMessage(resFatigue.messageAr, resFatigue.messageEn);

  // Priority 6: Time Trouble (blunders under 15% clock in 2+ games today)
  const ttGames = [
    ...history,
    makeGame(1, {
      daysAgo: 0,
      hour: 10,
      minute: 0,
      result: 'loss',
      userAccuracy: 75,
      blunders: 1,
      moves: [makeMove({ ply: 55, classification: 'Blunder', clockSeconds: 45 })],
    }),
    makeGame(2, {
      daysAgo: 0,
      hour: 11,
      minute: 0,
      result: 'draw',
      userAccuracy: 77,
      blunders: 1,
      moves: [makeMove({ ply: 61, classification: 'Blunder', clockSeconds: 70 })],
    }),
  ];
  const resTT = computeDailyPlayReadiness(ttGames, FIXED_NOW);
  assert.equal(resTT.state, 'time_trouble');
  assertNoDuplicateCounterInMessage(resTT.messageAr, resTT.messageEn);

  // Priority 7B: Steady Form
  const steadyGames = [
    ...history,
    makeGame(1, { daysAgo: 0, hour: 10, minute: 0, result: 'win', userAccuracy: 82, blunders: 0 }),
    makeGame(2, { daysAgo: 0, hour: 11, minute: 0, result: 'draw', userAccuracy: 82, blunders: 0 }),
  ];
  const resSteady = computeDailyPlayReadiness(steadyGames, FIXED_NOW);
  assert.equal(resSteady.state, 'steady');
  assert.equal(resSteady.messageAr, 'وتيرتك متزنة وتركيزك جيد النهاردة — كمل بنفس الهدوء.');
  assert.equal(resSteady.messageEn, 'Balanced pace and solid focus today — keep going calmly.');
  assertNoDuplicateCounterInMessage(resSteady.messageAr, resSteady.messageEn);
});

test('Timestamp resolution, midnight countdown, EN/AR purity, and daily dismiss reset', () => {
  const targetMs = localTimestamp(0, 10, 30, 0);
  const gEnd = makeGame(1, { createdAt: localTimestamp(5, 10, 0), end_time: Math.floor(targetMs / 1000) });
  assert.equal(resolveGameTimestampMs(gEnd), targetMs);

  assert.equal(formatArabicGameCount(6), '6 مباريات');
  assert.equal(formatArabicDayCount(3), '3 أيام لعب');
  assert.equal(getLocalCalendarDateKey(FIXED_NOW), '2026-12-15');
  assert.equal(getMsUntilNextLocalMidnight(new Date(2026, 11, 15, 23, 59, 0, 0)), 60_150);

  const coldStartEn = getLocalizedReadinessCopy(computeDailyPlayReadiness([], FIXED_NOW), 'en');
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.title));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.badge));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.message));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.todayCountLabel));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.quotaLabel));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.coldStartGamesProgress || ''));
  assert.ok(!/[\u0600-\u06FF]/.test(coldStartEn.coldStartDaysProgress || ''));

  const unlockedEn = getLocalizedReadinessCopy(
    computeDailyPlayReadiness(makePersonalBaselineHistory(80), FIXED_NOW),
    'en'
  );
  assert.ok(!/[\u0600-\u06FF]/.test(unlockedEn.title));
  assert.ok(!/[\u0600-\u06FF]/.test(unlockedEn.badge));
  assert.ok(!/[\u0600-\u06FF]/.test(unlockedEn.message));
  assert.ok(!/[\u0600-\u06FF]/.test(unlockedEn.todayCountLabel));
  assert.ok(!/[\u0600-\u06FF]/.test(unlockedEn.quotaLabel));

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  saveReadinessDismissedForDate(mockStorage, '2026-12-15');
  assert.equal(store.get(READINESS_DISMISS_STORAGE_KEY), '2026-12-15');
  assert.equal(isReadinessDismissedForDate(mockStorage, '2026-12-15'), true);
  assert.equal(isReadinessDismissedForDate(mockStorage, '2026-12-16'), false);
});

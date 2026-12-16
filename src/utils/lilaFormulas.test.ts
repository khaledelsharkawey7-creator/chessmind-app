import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGameAcpl,
  calculateGameAccuracy,
  calculateMoveAccuracy,
  calculateMoveCpLoss,
  classifyMoveByWinLoss,
  cpToWinPercentage,
  normalizeToPlayerCp,
} from './lilaFormulas';
import {
  detectGamePhase,
  updatePuzzleSpacedRepetition,
} from './mistakeClassifier';
import {
  buildAnalyzedGame,
  parseMultiGamePgnText,
  recalculateSavedGameAccuracyWithLila,
} from './gameParser';
import {
  clearAnalysisSession,
  getSavedAnalysisSession,
  removeGameFromAnalysisSessionQueue,
  saveAnalysisSession,
  setAnalysisSessionRunningState,
  validateAndMergeBackupData,
} from '../services/db';
import {
  buildLichessGamesApiUrl,
  formatGameTimestampAr,
  getLatestGameTimestamp,
} from '../services/lichessApi';
import {
  adaptChessComGameObject,
  filterChessComArchiveUrlsByPeriod,
} from '../services/chessComApi';

test('lila Win% formula matches exact open-source Lichess equations and never returns NaN', () => {
  assert.equal(cpToWinPercentage(0), 50);
  const winPlus100 = cpToWinPercentage(100);
  assert.ok(winPlus100 > 58 && winPlus100 < 60, `Expected ~59.1%, got ${winPlus100}`);

  const winMatePos = cpToWinPercentage(10000);
  assert.ok(winMatePos > 99.9 && winMatePos <= 100);

  const winMateNeg = cpToWinPercentage(-10000);
  assert.ok(winMateNeg >= 0 && winMateNeg < 0.1);

  assert.equal(cpToWinPercentage(Number.NaN), 50);
});

test('normalizeToPlayerCp flips sign when playing Black and converts mate to +-10000 cp', () => {
  assert.equal(normalizeToPlayerCp(150, null, 'white'), 150);
  assert.equal(normalizeToPlayerCp(150, null, 'black'), -150);
  assert.equal(normalizeToPlayerCp(null, 3, 'white'), 10000);
  assert.equal(normalizeToPlayerCp(null, 3, 'black'), -10000);
  assert.equal(normalizeToPlayerCp(null, -2, 'black'), 10000);
});

test('lila move accuracy and exact Win% move classification thresholds (1.5 / 3.5 / 6.5 / 12 / 22 + mate blunder + bestMove)', () => {
  assert.equal(calculateMoveAccuracy(55, 55), 100);
  const accDrop15 = calculateMoveAccuracy(60, 45);
  assert.ok(accDrop15 > 50 && accDrop15 < 55);

  // Best: played UCI === bestMove OR winLoss <= 1.5
  assert.equal(classifyMoveByWinLoss(50, 48.5), 'Best'); // 1.5% loss
  assert.equal(
    classifyMoveByWinLoss(55, 50, { playedUci: 'e2e4', bestMoveUci: 'e2e4' }),
    'Best'
  );
  // Excellent: 1.5 < winLoss <= 3.5
  assert.equal(classifyMoveByWinLoss(50, 47.0), 'Excellent'); // 3.0% loss
  assert.equal(classifyMoveByWinLoss(50, 46.5), 'Excellent'); // 3.5% loss
  // Good: 3.5 < winLoss <= 6.5
  assert.equal(classifyMoveByWinLoss(50, 45.0), 'Good'); // 5.0% loss
  assert.equal(classifyMoveByWinLoss(50, 43.5), 'Good'); // 6.5% loss
  // Inaccuracy: 6.5 < winLoss <= 12.0
  assert.equal(classifyMoveByWinLoss(50, 41.0), 'Inaccuracy'); // 9.0% loss
  assert.equal(classifyMoveByWinLoss(50, 38.0), 'Inaccuracy'); // 12.0% loss
  // Mistake: 12.0 < winLoss <= 22.0
  assert.equal(classifyMoveByWinLoss(60, 44.0), 'Mistake'); // 16.0% loss
  assert.equal(classifyMoveByWinLoss(60, 38.0), 'Mistake'); // 22.0% loss
  // Blunder: winLoss > 22.0 or allowing/missing forced mate
  assert.equal(classifyMoveByWinLoss(60, 37.5), 'Blunder'); // 22.5% loss
  assert.equal(classifyMoveByWinLoss(70, 35.0), 'Blunder'); // 35.0% loss
  assert.equal(
    classifyMoveByWinLoss(55, 50, { moverMateBefore: null, moverMateAfter: -2 }),
    'Blunder'
  );
  assert.equal(
    classifyMoveByWinLoss(95, 85, { moverMateBefore: 3, moverMateAfter: null }),
    'Blunder'
  );
  // Book & Forced overrides
  assert.equal(classifyMoveByWinLoss(70, 35, { isTheory: true }), 'Book');
  assert.equal(classifyMoveByWinLoss(70, 35, { isForced: true }), 'Forced');
});

test('lila Game Accuracy combines volatility-weighted mean and harmonic mean across all moves', () => {
  const allPliesWin = [51.4, 52, 51, 55, 25, 26, 75, 74];
  const moves = [
    { ply: 1, color: 'white' as const, accuracy: 99.5, isTheory: true },
    { ply: 3, color: 'white' as const, accuracy: 96 },
    { ply: 5, color: 'white' as const, accuracy: 45 },
    { ply: 7, color: 'white' as const, accuracy: 92 },
  ];
  const gameAcc = calculateGameAccuracy(allPliesWin, moves, 'white');
  assert.ok(Number.isFinite(gameAcc) && gameAcc > 60 && gameAcc < 90);
});

test('game phase detection and PGN parser with embedded [%eval] annotations and full lila accuracy on all plies', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  assert.equal(detectGamePhase(startFen, 2), 'opening');

  const endgameFen = '8/5pk1/6p1/8/8/5PPP/6K1/8 w - - 0 40';
  assert.equal(detectGamePhase(endgameFen, 80), 'endgame');

  const samplePgn = `[Event "Rated Blitz game"]
[Site "https://lichess.org/AbCdEf12"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]
[WhiteElo "1750"]
[BlackElo "1720"]
[TimeControl "180+2"]
[ECO "C50"]
[Opening "Italian Game"]

1. e4 { [%eval 0.25] [%clk 0:03:00] } 1... e5 { [%eval 0.22] [%clk 0:03:00] } 2. Nf3 { [%eval 0.28] [%clk 0:02:59] } 2... Nc6 { [%eval 0.30] [%clk 0:02:58] } 3. Bc4 { [%eval 0.25] [%clk 0:02:57] } { C50 Italian Game } 3... Nf6 { [%eval 0.20] [%clk 0:02:55] } 4. Ng5 { [%eval 0.10] [%clk 0:02:52] } 4... Bc5 { [%eval 4.50] [%clk 0:02:54] } 5. Nxf7 { [%eval 4.45] [%clk 0:02:49] } 1-0`;

  const parsed = parseMultiGamePgnText(samplePgn, 'PlayerTwo');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].gameId, 'AbCdEf12');

  const analyzed = buildAnalyzedGame(
    parsed[0],
    parsed[0].lichessPlyEvals || [],
    'Lichess'
  );
  assert.equal(analyzed.userColor, 'black');
  assert.equal(analyzed.blunders, 1); // 4... Bc5?? allowed Nxf7
  assert.equal(analyzed.platform, 'lichess');
  assert.equal(analyzed.timeClass, 'blitz');
  assert.ok(typeof analyzed.userAcpl === 'number' && Number.isFinite(analyzed.userAcpl));
  // Every move (including opening moves 1..3) has a numeric accuracy
  assert.ok(analyzed.moves.every((m) => typeof m.accuracy === 'number' && Number.isFinite(m.accuracy)));
  const recalculated = recalculateSavedGameAccuracyWithLila(analyzed);
  assert.equal(recalculated.userAccuracy, analyzed.userAccuracy);
});

test('spaced repetition interval progression (1d -> 3d -> 7d) and backup merge', () => {
  const dummyPuzzle: any = {
    id: 'p1',
    intervalDays: 0,
    nextReviewAt: 0,
    attempts: 0,
    successes: 0,
    totalTimeSpentMs: 0,
    lastAttemptAt: null,
  };

  const step1 = updatePuzzleSpacedRepetition(dummyPuzzle, true, 4000);
  assert.equal(step1.intervalDays, 1);

  const step2 = updatePuzzleSpacedRepetition(step1, true, 3500);
  assert.equal(step2.intervalDays, 3);

  const step3 = updatePuzzleSpacedRepetition(step2, true, 3000);
  assert.equal(step3.intervalDays, 7);

  const failedStep = updatePuzzleSpacedRepetition(step3, false, 5000);
  assert.equal(failedStep.intervalDays, 1);

  const mergeRes = validateAndMergeBackupData(
    JSON.stringify({
      version: 1,
      username: 'PlayerTwo',
      games: [{ gameId: 'g1', createdAt: 1000, moves: [] }],
      puzzles: [{ id: 'p1', fen: '8/8/8/8/8/8/8/8 w - - 0 1', lastAttemptAt: 2000 }],
    }),
    [],
    []
  );
  assert.equal(mergeRes.summary.valid, true);
  assert.equal(mergeRes.summary.addedGames, 1);
  assert.equal(mergeRes.summary.addedPuzzles, 1);
});

test('auto-resume session state saves pending games, removes completed games, pauses cleanly, and clears on cancel', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  };

  saveAnalysisSession(
    {
      isAnalyzing: true,
      username: 'DrNykterstein',
      stockfishDepth: 12,
      totalInitialGames: 2,
      pendingGameIds: ['g101', 'g102'],
      pendingGames: [{ gameId: 'g101' }, { gameId: 'g102' }],
      updatedAt: 1000,
    },
    mockStorage
  );

  const loaded = getSavedAnalysisSession(mockStorage);
  assert.ok(loaded);
  assert.equal(loaded.isAnalyzing, true);
  assert.deepEqual(loaded.pendingGameIds, ['g101', 'g102']);

  // Removing first game keeps isAnalyzing: true with 1 game left
  const afterFirst = removeGameFromAnalysisSessionQueue('g101', mockStorage);
  assert.ok(afterFirst);
  assert.equal(afterFirst.isAnalyzing, true);
  assert.deepEqual(afterFirst.pendingGameIds, ['g102']);

  // Pausing sets isAnalyzing: false so reload won't auto-resume while paused
  const paused = setAnalysisSessionRunningState(false, mockStorage);
  assert.ok(paused);
  assert.equal(paused.isAnalyzing, false);

  // Resuming and finishing last game sets isAnalyzing: false automatically
  setAnalysisSessionRunningState(true, mockStorage);
  const afterLast = removeGameFromAnalysisSessionQueue('g102', mockStorage);
  assert.ok(afterLast);
  assert.equal(afterLast.isAnalyzing, false);
  assert.equal(afterLast.pendingGames.length, 0);

  // Clearing removes session completely
  clearAnalysisSession(mockStorage);
  assert.equal(getSavedAnalysisSession(mockStorage), null);
});

test('sync latest builds Lichess URL with sort=dateDesc and since={lastGameTimestamp + 1}', () => {
  const savedGames = [
    { createdAt: 1700000100000, username: 'DrNykterstein' },
    { createdAt: 1700000500000, username: 'DrNykterstein' },
  ];
  const lastTs = getLatestGameTimestamp(savedGames, 'DrNykterstein');
  assert.equal(lastTs, 1700000500000);

  const syncUrl = buildLichessGamesApiUrl({
    username: 'DrNykterstein',
    maxGames: 20,
    speeds: ['bullet', 'blitz', 'rapid', 'classical'],
    color: 'all',
    periodDays: 'all',
    stockfishDepth: 18,
    isSyncLatest: true,
    sinceTimestampMs: lastTs! + 1,
  });

  assert.ok(syncUrl.includes('sort=dateDesc'));
  assert.ok(syncUrl.includes('since=1700000500001'));
  assert.ok(syncUrl.includes('clocks=true'));
  assert.ok(syncUrl.includes('opening=true'));
  assert.ok(syncUrl.includes('evals=true'));
  assert.ok(syncUrl.includes('accuracy=true'));

  // Without saved games, omits since and keeps sort=dateDesc
  assert.equal(getLatestGameTimestamp([], 'DrNykterstein'), null);
  const initialSyncUrl = buildLichessGamesApiUrl({
    username: 'DrNykterstein',
    maxGames: 20,
    speeds: ['bullet', 'blitz', 'rapid', 'classical'],
    color: 'all',
    periodDays: 'all',
    stockfishDepth: 18,
    isSyncLatest: true,
  });
  assert.ok(initialSyncUrl.includes('sort=dateDesc'));
  assert.ok(!initialSyncUrl.includes('since='));

  const formatted = formatGameTimestampAr(1700000500000);
  assert.ok(formatted.includes('2023/11/'));
});

test('ACPL calculation excludes Book and Forced moves and clamps extreme mate centipawns', () => {
  assert.equal(calculateMoveCpLoss(50, 20, { isTheory: true }), 0);
  assert.equal(calculateMoveCpLoss(50, -30, { isForced: true }), 0);
  assert.equal(calculateMoveCpLoss(100, 40), 60);
  assert.equal(calculateMoveCpLoss(10000, -10000), 1000);

  const gameAcpl = calculateGameAcpl(
    [
      { color: 'white', cpLoss: 45, isTheory: true, classification: 'Book' },
      { color: 'white', cpLoss: 80, isForced: true, classification: 'Forced' },
      { color: 'white', cpLoss: 20, classification: 'Good' },
      { color: 'white', cpLoss: 60, classification: 'Inaccuracy' },
      { color: 'black', cpLoss: 90, classification: 'Mistake' },
    ],
    'white'
  );
  // Only the two non-book, non-forced white moves (20 and 60) count -> average = 40
  assert.equal(gameAcpl, 40);
});

test('Chess.com archive URL filter strips old months (/YYYY/MM) before downloading and adapts games', () => {
  const fixedNowMs = Date.UTC(2026, 4, 15); // 2026-05-15 UTC
  const archives = [
    'https://api.chess.com/pub/player/hikaru/games/2025/11',
    'https://api.chess.com/pub/player/hikaru/games/2026/02',
    'https://api.chess.com/pub/player/hikaru/games/2026/04',
    'https://api.chess.com/pub/player/hikaru/games/2026/05',
  ];

  // For periodDays = 30 from May 15, 2026 -> cutoff is April 15, 2026 -> only 2026/05 and 2026/04 should be kept (newest first)
  const filtered30 = filterChessComArchiveUrlsByPeriod(archives, 30, fixedNowMs);
  assert.deepEqual(filtered30, [
    'https://api.chess.com/pub/player/hikaru/games/2026/05',
    'https://api.chess.com/pub/player/hikaru/games/2026/04',
  ]);

  const adapted = adaptChessComGameObject(
    {
      url: 'https://www.chess.com/game/live/987654321',
      time_class: 'rapid',
      time_control: '600',
      end_time: 1715000000,
      rules: 'chess',
      white: { username: 'Hikaru', rating: 2850, result: 'win' },
      black: { username: 'OpponentX', rating: 2790, result: 'checkmated' },
      accuracies: { white: 94.2, black: 81.5 },
      pgn: '[Event "Live Chess"]\n[Site "Chess.com"]\n[ECO "C65"]\n[ECOUrl "https://www.chess.com/openings/Ruy-Lopez-Berlin-Defense"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 1-0',
    },
    'hikaru'
  );
  assert.ok(adapted);
  assert.equal(adapted.platform, 'chess.com');
  assert.equal(adapted.timeClass, 'rapid');
  assert.equal(adapted.gameId, 'chesscom_987654321');
  assert.equal(adapted.eco, 'C65');
  assert.ok(adapted.openingName.includes('Ruy Lopez'));
});


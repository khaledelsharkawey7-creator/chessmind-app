import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPositionCacheKey,
  clampWorkerCount,
  computePerformanceMetrics,
  formatEtaDuration,
  formatNps,
  getDefaultWorkerCount,
  normalizeFenForCache,
  prepareNewestFirstQueue,
  resolvePerformancePanelDisplay,
} from './analysisPoolConfig';
import { buildLichessGamesApiUrl } from '../services/lichessApi';

test('getDefaultWorkerCount applies min(4, hardwareConcurrency - 2) with floor of 1', () => {
  assert.equal(getDefaultWorkerCount(1), 1);
  assert.equal(getDefaultWorkerCount(2), 1);
  assert.equal(getDefaultWorkerCount(3), 1);
  assert.equal(getDefaultWorkerCount(4), 2);
  assert.equal(getDefaultWorkerCount(5), 3);
  assert.equal(getDefaultWorkerCount(6), 4);
  assert.equal(getDefaultWorkerCount(8), 4);
  assert.equal(getDefaultWorkerCount(16), 4);
  assert.equal(getDefaultWorkerCount(undefined), 2);
});

test('clampWorkerCount enforces range 1..6', () => {
  assert.equal(clampWorkerCount(0), 1);
  assert.equal(clampWorkerCount(-3), 1);
  assert.equal(clampWorkerCount(1), 1);
  assert.equal(clampWorkerCount(4), 4);
  assert.equal(clampWorkerCount(6), 6);
  assert.equal(clampWorkerCount(12), 6);
  assert.equal(clampWorkerCount(Number.NaN), 1);
});

test('buildPositionCacheKey encodes FEN (5 fields), depth, engineVersion, threads, hashMb, multiPv', () => {
  const fenA = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
  const fenSameDiffMoveNum =
    'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 9';
  const fenDiffHalfmove =
    'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 12 1';

  assert.equal(normalizeFenForCache(fenA), normalizeFenForCache(fenSameDiffMoveNum));
  assert.notEqual(normalizeFenForCache(fenA), normalizeFenForCache(fenDiffHalfmove));

  const k1 = buildPositionCacheKey({
    fen: fenA,
    depth: 19,
    engineVersion: 'Stockfish 2019-08-15',
    threads: 1,
    hashMb: 16,
    multiPv: 1,
  });
  const k2 = buildPositionCacheKey({
    fen: fenSameDiffMoveNum,
    depth: 19,
    engineVersion: 'Stockfish 2019-08-15',
    threads: 1,
    hashMb: 16,
    multiPv: 1,
  });
  const kDiffDepth = buildPositionCacheKey({
    fen: fenA,
    depth: 17,
    engineVersion: 'Stockfish 2019-08-15',
    threads: 1,
    hashMb: 16,
    multiPv: 1,
  });
  const kDiffHash = buildPositionCacheKey({
    fen: fenA,
    depth: 19,
    engineVersion: 'Stockfish 2019-08-15',
    threads: 1,
    hashMb: 32,
    multiPv: 1,
  });

  assert.equal(k1, k2);
  assert.notEqual(k1, kDiffDepth);
  assert.notEqual(k1, kDiffHash);
});

test('prepareNewestFirstQueue sorts newest-first, deduplicates, and skips already-saved games', () => {
  const raw = [
    { gameId: 'old', createdAt: 1000 },
    { gameId: 'newest', createdAt: 5000 },
    { gameId: 'dup', createdAt: 3000 },
    { gameId: 'dup', createdAt: 3000 },
    { gameId: 'already_done', createdAt: 9000 },
    { gameId: 'mid', createdAt: 2000 },
  ];
  const saved = new Set(['already_done']);
  const queue = prepareNewestFirstQueue(raw, saved);
  assert.deepEqual(
    queue.map((g) => g.gameId),
    ['newest', 'dup', 'mid', 'old']
  );
});

test('computePerformanceMetrics computes avgSecPerGame, gamesPerHour, ETA, activeWorkers, and totalNps', () => {
  const snap = computePerformanceMetrics({
    analyzedCount: 10,
    totalCount: 50,
    elapsedMs: 100_000, // 10s per game => 360 games/hr, 40 remaining => 400s ETA
    configuredWorkers: 4,
    cacheEnabled: true,
    cacheHits: 120,
    cacheMisses: 300,
    engineId: 'Stockfish 2019-08-15',
    hashMb: 16,
    depth: 19,
    workers: [
      { workerId: 1, status: 'analyzing', gameId: 'g11', ply: 10, totalPlies: 40, nps: 900_000, positionsDone: 100, cacheHits: 30 },
      { workerId: 2, status: 'analyzing', gameId: 'g12', ply: 20, totalPlies: 50, nps: 850_000, positionsDone: 120, cacheHits: 40 },
      { workerId: 3, status: 'idle', gameId: null, ply: 0, totalPlies: 0, nps: 500_000, positionsDone: 80, cacheHits: 50 },
    ],
  });

  assert.equal(snap.avgSecPerGame, 10);
  assert.equal(snap.gamesPerHour, 360);
  assert.equal(snap.etaSeconds, 400);
  assert.equal(snap.activeWorkers, 2);
  assert.equal(snap.totalNps, 1_750_000);
  assert.equal(formatEtaDuration(400, true), '6د 40ث');
  assert.equal(formatEtaDuration(3665, false), '1h 1m');
  assert.equal(formatNps(942_000), '942k nps');
  assert.equal(formatNps(1_250_000), '1.25M nps');
});

test('buildLichessGamesApiUrl supports unlimited full archive (maxGames=0) and >200 counts', () => {
  const unlimitedUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 0,
    speeds: ['rapid'],
    color: 'all',
    periodDays: 'all',
    stockfishDepth: 19,
  });
  assert.equal(unlimitedUrl.includes('max='), false);

  const bigArchiveUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 600,
    speeds: ['rapid'],
    color: 'all',
    periodDays: 'all',
    stockfishDepth: 19,
  });
  assert.equal(bigArchiveUrl.includes('max=600'), true);
});

test('resolvePerformancePanelDisplay enforces idle hidden, embedded in fetch panel, compact-active, compact-completed, and dismiss transitions', () => {
  // 1. Idle in main view (no analysis run this session) -> hidden
  const idleMain = resolvePerformancePanelDisplay({
    isFetchPanelOpen: false,
    isAnalyzing: false,
    hasRunAnalysisInSession: false,
    isDismissed: false,
    completedCount: 0,
    totalToAnalyze: 0,
    configuredWorkers: 2,
    telemetry: null,
  });
  assert.equal(idleMain.mode, 'hidden');

  // 2. Idle inside Accounts & Fetch -> embedded (accessible)
  const idleFetch = resolvePerformancePanelDisplay({
    isFetchPanelOpen: true,
    isAnalyzing: false,
    hasRunAnalysisInSession: false,
    isDismissed: false,
    completedCount: 0,
    totalToAnalyze: 0,
    configuredWorkers: 2,
    telemetry: null,
  });
  assert.equal(idleFetch.mode, 'embedded');
  assert.equal(idleFetch.activeWorkers, 0);
  assert.equal(idleFetch.configuredWorkers, 2);

  // 3. Active in main view -> compact-active with accurate counts and pct
  const activeMain = resolvePerformancePanelDisplay({
    isFetchPanelOpen: false,
    isAnalyzing: true,
    hasRunAnalysisInSession: true,
    isDismissed: false,
    completedCount: 3,
    totalToAnalyze: 10,
    configuredWorkers: 2,
    telemetry: {
      analyzedCount: 3,
      totalCount: 10,
      elapsedMs: 12000,
      avgSecPerGame: 4,
      gamesPerHour: 900,
      etaSeconds: 28,
      activeWorkers: 2,
      configuredWorkers: 2,
      totalNps: 800000,
      cacheEnabled: false,
      cacheHits: 0,
      cacheMisses: 0,
      engineId: 'sf',
      hashMb: 16,
      depth: 14,
      workers: [],
    },
  });
  assert.equal(activeMain.mode, 'compact-active');
  assert.equal(activeMain.analyzed, 3);
  assert.equal(activeMain.total, 10);
  assert.equal(activeMain.pct, 30);
  assert.equal(activeMain.activeWorkers, 2);
  assert.equal(activeMain.configuredWorkers, 2);

  // 4. Completed in main view (not dismissed) -> compact-completed
  const completedMain = resolvePerformancePanelDisplay({
    isFetchPanelOpen: false,
    isAnalyzing: false,
    hasRunAnalysisInSession: true,
    isDismissed: false,
    completedCount: 10,
    totalToAnalyze: 10,
    configuredWorkers: 2,
    telemetry: null,
  });
  assert.equal(completedMain.mode, 'compact-completed');
  assert.equal(completedMain.pct, 100);

  // 5. Completed & dismissed in main view -> hidden
  const dismissedMain = resolvePerformancePanelDisplay({
    isFetchPanelOpen: false,
    isAnalyzing: false,
    hasRunAnalysisInSession: true,
    isDismissed: true,
    completedCount: 10,
    totalToAnalyze: 10,
    configuredWorkers: 2,
    telemetry: null,
  });
  assert.equal(dismissedMain.mode, 'hidden');

  // 6. Completed & dismissed, but user opens Accounts & Fetch -> embedded (still accessible)
  const dismissedFetch = resolvePerformancePanelDisplay({
    isFetchPanelOpen: true,
    isAnalyzing: false,
    hasRunAnalysisInSession: true,
    isDismissed: true,
    completedCount: 10,
    totalToAnalyze: 10,
    configuredWorkers: 2,
    telemetry: null,
  });
  assert.equal(dismissedFetch.mode, 'embedded');
});


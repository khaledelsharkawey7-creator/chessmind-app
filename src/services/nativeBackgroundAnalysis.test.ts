import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNativeGameJobSpec,
  mapNativeStatusToTelemetryWorkers,
  NativeJobStatus,
} from './nativeBackgroundAnalysis';
import { computePerformanceMetrics } from '../utils/analysisPoolConfig';
import { buildAnalyzedGame, RawLichessGameInput, RawPlyEvaluation } from '../utils/gameParser';

function makeSampleRawGame(overrides?: Partial<RawLichessGameInput>): RawLichessGameInput {
  return {
    gameId: 'test_native_spec_1',
    platform: 'lichess',
    timeClass: 'rapid',
    username: 'HeroPlayer',
    whiteName: 'HeroPlayer',
    blackName: 'OpponentPlayer',
    whiteRating: 1820,
    blackRating: 1805,
    winner: 'white',
    status: 'mate',
    speed: 'rapid',
    createdAt: 1765880000000,
    eco: 'C20',
    openingName: 'King Pawn Game',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '',
    ...overrides,
  };
}

test('buildNativeGameJobSpec generates exact FENs, book flags, terminal checkmate flags, and recapture filtering', () => {
  // Scholar's Mate: 1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#
  const raw = makeSampleRawGame({
    movesSanOrSpaceSeparated: 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',
  });

  const spec = buildNativeGameJobSpec(raw);
  assert.equal(spec.gameId, 'test_native_spec_1');
  assert.equal(spec.initialLegalCount, 20);
  assert.equal(spec.plies.length, 7);

  // Ply 1: 1. e4 (White, book prefix true)
  assert.equal(spec.plies[0].u, 'e2e4');
  assert.equal(spec.plies[0].c, 'w');
  assert.equal(spec.plies[0].lc, 20);
  assert.equal(spec.plies[0].bk, true);
  assert.equal(spec.plies[0].go, false);
  assert.equal(spec.plies[0].cm, false);

  // Ply 2: 1... e5 (Black, book prefix true)
  assert.equal(spec.plies[1].u, 'e7e5');
  assert.equal(spec.plies[1].c, 'b');
  assert.equal(spec.plies[1].bk, true);

  // Final ply: 4. Qxf7# (Checkmate terminal flags)
  const finalPly = spec.plies[6];
  assert.equal(finalPly.u, 'h5f7');
  assert.equal(finalPly.c, 'w');
  assert.equal(finalPly.lca, 0);
  assert.equal(finalPly.go, true);
  assert.equal(finalPly.cm, true);
});

test('buildNativeGameJobSpec filters trivial equal recaptures from Pass-2 Great Move eligibility (p2e)', () => {
  // Ruy Lopez Exchange: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6
  const raw = makeSampleRawGame({
    movesSanOrSpaceSeparated: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6',
  });

  const spec = buildNativeGameJobSpec(raw);
  assert.equal(spec.plies.length, 8);
  // 4... dxc6 (index 7) recaptures minor piece with pawn on c6 -> trivial equal/lower-value recapture -> p2e must be false
  assert.equal(spec.plies[7].u, 'd7c6');
  assert.equal(spec.plies[7].p2e, false);
});

test('Native Stockfish JSON plyEvals post-process cleanly via buildAnalyzedGame with Great Move (!) preservation', () => {
  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 h5 (out of book) 4. Bxf7+ (true bishop sacrifice on f7: Kxf7 wins bishop for pawn)
  const raw = makeSampleRawGame({
    gameId: 'native_roundtrip_great',
    status: 'resign',
    movesSanOrSpaceSeparated: 'e4 e5 Nf3 Nc6 Bc4 h5 Bxf7+',
  });

  const spec = buildNativeGameJobSpec(raw);
  // 3... h5 leaves opening theory, so 4. Bxf7+ (index 6) is out of book (bk === false) and Pass-2 eligible (p2e === true)
  assert.equal(spec.plies[6].bk, false);
  assert.equal(spec.plies[6].p2e, true);

  // Simulated raw evaluations returned from filesDir/native_analysis_results/<gameId>.json
  const nativePlyEvals: RawPlyEvaluation[] = [
    { cp: 25, bestMoveUci: 'e2e4', variationUci: ['e2e4', 'e7e5'] },
    { cp: 22, bestMoveUci: 'e7e5', variationUci: ['e7e5', 'g1f3'] },
    { cp: 28, bestMoveUci: 'g1f3', variationUci: ['g1f3', 'b8c6'] },
    { cp: 25, bestMoveUci: 'b8c6', variationUci: ['b8c6', 'f1c4'] },
    { cp: 20, bestMoveUci: 'f1c4', variationUci: ['f1c4', 'g8f6'] },
    { cp: 260, bestMoveUci: 'g8f6', variationUci: ['g8f6', 'd2d3'] },
    // 4. Bxf7+! with Pass-2 MultiPV=2 showing big gap over 2nd-best move d2d3 (-30 cp)
    {
      cp: 270,
      bestMoveUci: 'c4f7',
      bestEvalCp: 270,
      secondBestCp: -30,
      secondBestMoveUci: 'd2d3',
      variationUci: ['c4f7', 'e8f7'],
      alternativeGoodMovesUci: ['c4f7'],
    },
  ];

  const analyzed = buildAnalyzedGame(raw, nativePlyEvals, 'Stockfish WASM', {
    analysisDepth: 14,
    engineBackend: 'stockfish',
  });

  assert.equal(analyzed.engineBackend, 'stockfish');
  assert.equal(analyzed.analysisDepth, 14);
  assert.equal(analyzed.moves.length, 7);
  // 4. Bxf7+ (index 6) must be promoted to Great Move (!) with sacrifice special tag
  assert.equal(analyzed.moves[6].classification, 'Great');
  assert.equal(analyzed.moves[6].greatMoveSpecial, 'sacrifice');
  assert.ok(Number.isFinite(analyzed.userAccuracy) && analyzed.userAccuracy > 80);
});

test('mapNativeStatusToTelemetryWorkers handles 4/4 active, 2/2 mixed booting, paused, completed, and legacy fallback', () => {
  const baseStatus: NativeJobStatus = {
    jobId: 'native_test_1',
    state: 'running',
    nativeEngineAvailable: true,
    completedCount: 5,
    totalCount: 20,
    overallCompleted: 5,
    overallTotal: 20,
    depth: 14,
    configuredWorkers: 4,
    activeWorkers: 4,
    threads: 1,
    hashMb: 16,
    engineId: 'Stockfish 17.1 ARM64',
    workers: [
      { workerId: 3, state: 'analyzing', gameId: 'g3', ply: 12, totalPlies: 40, nps: 200000, cacheHits: 4, cacheMisses: 10 },
      { workerId: 1, state: 'analyzing', gameId: 'g1', ply: 20, totalPlies: 50, nps: 250000, cacheHits: 8, cacheMisses: 12 },
      { workerId: 4, state: 'analyzing', gameId: 'g4', ply: 6, totalPlies: 30, nps: 180000, cacheHits: 1, cacheMisses: 5 },
      { workerId: 2, state: 'analyzing', gameId: 'g2', ply: 15, totalPlies: 44, nps: 220000, cacheHits: 3, cacheMisses: 9 },
    ],
  };

  // 1. 4/4 active workers sorted by workerId with summed NPS in computePerformanceMetrics
  const workers4 = mapNativeStatusToTelemetryWorkers(baseStatus, 4);
  assert.deepEqual(workers4.map((w) => w.workerId), [1, 2, 3, 4]);
  assert.ok(workers4.every((w) => w.status === 'analyzing'));
  const snap4 = computePerformanceMetrics({
    analyzedCount: 5,
    totalCount: 20,
    elapsedMs: 10000,
    configuredWorkers: 4,
    cacheEnabled: true,
    cacheHits: 16,
    cacheMisses: 36,
    engineId: baseStatus.engineId,
    hashMb: 16,
    depth: 14,
    workers: workers4,
  });
  assert.equal(snap4.activeWorkers, 4);
  assert.equal(snap4.totalNps, 850000);

  // 2. 2/2 mixed booting + analyzing
  const workers2 = mapNativeStatusToTelemetryWorkers(
    {
      ...baseStatus,
      configuredWorkers: 2,
      workers: [
        { workerId: 1, state: 'analyzing', gameId: 'g1', ply: 10, totalPlies: 40, nps: 300000, cacheHits: 2, cacheMisses: 8 },
        { workerId: 2, state: 'booting', gameId: 'g2', ply: 0, totalPlies: 36, nps: 12345, cacheHits: 0, cacheMisses: 0 },
      ],
    },
    2
  );
  assert.equal(workers2[0].status, 'analyzing');
  assert.equal(workers2[0].nps, 300000);
  assert.equal(workers2[1].status, 'initializing');
  assert.equal(workers2[1].nps, 0);

  // 3. Paused forces 'paused' and 0 NPS
  const workersPaused = mapNativeStatusToTelemetryWorkers(
    { ...baseStatus, state: 'paused' },
    4
  );
  assert.ok(workersPaused.every((w) => w.status === 'paused' && w.nps === 0));

  // 4. Completed forces 'done' and 0 NPS
  const workersDone = mapNativeStatusToTelemetryWorkers(
    { ...baseStatus, state: 'completed' },
    4
  );
  assert.ok(workersDone.every((w) => w.status === 'done' && w.nps === 0));

  // 5. Legacy single-worker fallback when workers[] is absent
  const legacyWorkers = mapNativeStatusToTelemetryWorkers(
    {
      ...baseStatus,
      workers: undefined,
      currentGameId: 'legacy_g1',
      currentPly: 18,
      currentTotalPlies: 60,
      lastNps: 410000,
      cacheHits: 7,
    },
    2
  );
  assert.equal(legacyWorkers.length, 1);
  assert.equal(legacyWorkers[0].workerId, 1);
  assert.equal(legacyWorkers[0].status, 'analyzing');
  assert.equal(legacyWorkers[0].gameId, 'legacy_g1');
  assert.equal(legacyWorkers[0].ply, 18);
  assert.equal(legacyWorkers[0].totalPlies, 60);
  assert.equal(legacyWorkers[0].nps, 410000);
});

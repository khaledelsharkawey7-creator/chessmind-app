import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStockfishAnalysisOptionCommands,
  centipawnsToPawns,
  formatWhiteEvalLabel,
  getLegalMovesUciSet,
  isBlackTurnFromFen,
  normalizeUciScoreToWhite,
  parseUciMultiPvInfoLine,
} from './uciEvalParser';
import { computeEvalBarDisplay } from '../components/EvaluationBar';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_C5_FEN = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const AFTER_E4_C5_NF3_FEN = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
const FOOLS_MATE_BEFORE_BLACK_FEN =
  'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2';

test('buildStockfishAnalysisOptionCommands enforces neutral Contempt=0 and Analysis Contempt=Off to prevent odd/even ply oscillation', () => {
  const singleThreadCmds = buildStockfishAnalysisOptionCommands({
    maxThreads: 1,
    effectiveHashMb: 16,
    multiPv: 1,
  });
  assert.ok(!singleThreadCmds.some((c) => c.includes('Threads')));
  assert.ok(singleThreadCmds.includes('setoption name Hash value 16'));
  assert.ok(singleThreadCmds.includes('setoption name UCI_AnalyseMode value true'));
  assert.ok(singleThreadCmds.includes('setoption name Contempt value 0'));
  assert.ok(singleThreadCmds.includes('setoption name Analysis Contempt value Off'));
  assert.ok(singleThreadCmds.includes('setoption name MultiPV value 1'));

  const multiThreadCmds = buildStockfishAnalysisOptionCommands({
    maxThreads: 4,
    effectiveHashMb: 32,
    multiPv: 3,
  });
  assert.ok(multiThreadCmds.includes('setoption name Threads value 1'));
  assert.ok(multiThreadCmds.includes('setoption name Hash value 32'));
  assert.ok(multiThreadCmds.includes('setoption name MultiPV value 3'));
});

test('perspective normalization multiplies by -1 only when Black is to move and stays consistent across 1.e4 c5 2.Nf3', () => {
  assert.equal(isBlackTurnFromFen(START_FEN), false);
  assert.equal(isBlackTurnFromFen(AFTER_E4_FEN), true);
  assert.equal(isBlackTurnFromFen(AFTER_E4_C5_FEN), false);
  assert.equal(isBlackTurnFromFen(AFTER_E4_C5_NF3_FEN), true);

  assert.equal(normalizeUciScoreToWhite(25, START_FEN), 25);
  assert.equal(normalizeUciScoreToWhite(-40, START_FEN), -40);
  assert.equal(normalizeUciScoreToWhite(25, AFTER_E4_FEN), -25);
  assert.equal(normalizeUciScoreToWhite(-35, AFTER_E4_FEN), 35);
  // Consistent +0.30 White edge reported from alternating side-to-move perspectives:
  assert.equal(normalizeUciScoreToWhite(-30, AFTER_E4_FEN), 30);
  assert.equal(normalizeUciScoreToWhite(30, AFTER_E4_C5_FEN), 30);
  assert.equal(normalizeUciScoreToWhite(-30, AFTER_E4_C5_NF3_FEN), 30);
  // Avoids -0
  assert.equal(Object.is(normalizeUciScoreToWhite(0, AFTER_E4_FEN), 0), true);
});

test('centipawn division and formatting produce exact values without -0.0', () => {
  assert.equal(centipawnsToPawns(20), 0.2);
  assert.equal(centipawnsToPawns(-135), -1.35);
  assert.equal(formatWhiteEvalLabel(20, null), '+0.2');
  assert.equal(formatWhiteEvalLabel(-20, null), '-0.2');
  assert.equal(formatWhiteEvalLabel(0, null), '0.0');
  assert.equal(formatWhiteEvalLabel(-3, null), '0.0');
  assert.equal(formatWhiteEvalLabel(4, null), '0.0');
  assert.equal(formatWhiteEvalLabel(null, 3), '#3');
  assert.equal(formatWhiteEvalLabel(null, -1), '-#1');
});

test('parseUciMultiPvInfoLine parses exact scores, normalizes Black turn, and rejects bounds & stale PVs', () => {
  const startLegal = getLegalMovesUciSet(START_FEN);
  const validWhite = parseUciMultiPvInfoLine(
    'info depth 16 seldepth 22 multipv 1 score cp 25 nodes 500000 nps 800000 pv e2e4 e7e5 g1f3',
    START_FEN,
    startLegal
  );
  assert.ok(validWhite);
  assert.equal(validWhite.multipv, 1);
  assert.equal(validWhite.depth, 16);
  assert.equal(validWhite.cpWhite, 25);
  assert.equal(validWhite.pvUci[0], 'e2e4');

  // Reject upperbound / lowerbound aspiration window lines (common source of +1.1 spikes)
  const lowerBoundLine = parseUciMultiPvInfoLine(
    'info depth 12 seldepth 18 multipv 1 score cp 112 lowerbound nodes 120000 pv e2e4 e7e5',
    START_FEN,
    startLegal
  );
  assert.equal(lowerBoundLine, null);

  const upperBoundLine = parseUciMultiPvInfoLine(
    'info depth 12 seldepth 18 multipv 1 score cp -85 upperbound nodes 120000 pv d2d4 d7d5',
    START_FEN,
    startLegal
  );
  assert.equal(upperBoundLine, null);

  // Reject stale PV belonging to a previous position (Black's move e7e5 arriving while White is to move)
  const staleFromPrevPos = parseUciMultiPvInfoLine(
    'info depth 15 multipv 1 score cp 110 nodes 400000 pv e7e5 g1f3 b8c6',
    START_FEN,
    startLegal
  );
  assert.equal(staleFromPrevPos, null);

  // Black-to-move mate in 1 (d8h4#) is reported by Stockfish as `score mate 1`, must normalize to `-1` for White
  const blackLegal = getLegalMovesUciSet(FOOLS_MATE_BEFORE_BLACK_FEN);
  const blackMate = parseUciMultiPvInfoLine(
    'info depth 10 multipv 1 score mate 1 nodes 2000 pv d8h4',
    FOOLS_MATE_BEFORE_BLACK_FEN,
    blackLegal
  );
  assert.ok(blackMate);
  assert.equal(blackMate.mateWhite, -1);
  assert.equal(blackMate.cpWhite, undefined);
});

test('Evaluation Bar smooth sigmoid formula maps 0.0 -> 50%, +0.4..+0.7 -> 53.7%-56.4%, mates -> 100%/0%', () => {
  const equal = computeEvalBarDisplay(0, null);
  assert.equal(equal.whiteFillPct, 50);
  assert.equal(equal.label, '0.0');

  const slightWhite = computeEvalBarDisplay(20, null);
  assert.equal(slightWhite.label, '+0.2');
  assert.ok(slightWhite.whiteFillPct > 51 && slightWhite.whiteFillPct < 53);

  const edge04 = computeEvalBarDisplay(40, null);
  assert.equal(edge04.label, '+0.4');
  assert.ok(edge04.whiteFillPct > 53.5 && edge04.whiteFillPct < 54.5);

  const edge07 = computeEvalBarDisplay(70, null);
  assert.equal(edge07.label, '+0.7');
  assert.ok(edge07.whiteFillPct > 56 && edge07.whiteFillPct < 57);

  const slightBlack = computeEvalBarDisplay(-20, null);
  assert.equal(slightBlack.label, '-0.2');
  assert.ok(slightBlack.whiteFillPct > 47 && slightBlack.whiteFillPct < 49);

  const whiteMate = computeEvalBarDisplay(10000, 1);
  assert.equal(whiteMate.whiteFillPct, 100);
  assert.equal(whiteMate.label, '#1');

  const blackMate = computeEvalBarDisplay(-10000, -1);
  assert.equal(blackMate.whiteFillPct, 0);
  assert.equal(blackMate.label, '-#1');
});

test('Honest Engine Status Pill shows Stockfish • D14 ONLY after verified uciok+readyok and amber warning on fallback (AR & EN)', async () => {
  const { CURRENT_ENGINE_VERSION, resolveEngineStatusBadge } = await import('./uciEvalParser');
  assert.equal(CURRENT_ENGINE_VERSION, 'sf-v2-winpct');

  // 1. Verified Stockfish runtime -> Stockfish • D14
  const verifiedRuntime = {
    backend: 'stockfish' as const,
    engineId: 'Stockfish 17.1',
    verifiedUciOk: true,
    verifiedReadyOk: true,
    lastDepth: 14,
    lastError: null,
  };
  const verifiedAr = resolveEngineStatusBadge({
    language: 'ar',
    runtimeStatus: verifiedRuntime,
    configuredDepth: 14,
  });
  assert.equal(verifiedAr.variant, 'stockfish');
  assert.equal(verifiedAr.label, 'Stockfish • D14');

  // 2. Fallback engine -> explicit amber warning in AR & EN, NEVER "Depth 14" or "Stockfish"
  const fallbackRuntime = {
    backend: 'fallback' as const,
    engineId: 'Fallback Engine',
    verifiedUciOk: false,
    verifiedReadyOk: false,
    lastDepth: null,
    lastError: 'Worker blocked',
  };
  const fbAr = resolveEngineStatusBadge({
    language: 'ar',
    runtimeStatus: fallbackRuntime,
    configuredDepth: 14,
  });
  assert.equal(fbAr.variant, 'fallback');
  assert.equal(fbAr.label, '⚠️ محرك بديل');
  assert.ok(!fbAr.label.includes('D14') && !fbAr.label.includes('Stockfish'));

  const fbEn = resolveEngineStatusBadge({
    language: 'en',
    runtimeStatus: fallbackRuntime,
    configuredDepth: 14,
  });
  assert.equal(fbEn.variant, 'fallback');
  assert.equal(fbEn.label, '⚠️ Fallback Engine');
  assert.ok(!/[\u0600-\u06FF]/.test(fbEn.label), 'English badge must contain zero Arabic');
  assert.ok(!/[\u0600-\u06FF]/.test(fbEn.title), 'English tooltip must contain zero Arabic');

  // 3. Unverified runtime (uciok=false) MUST NOT display Stockfish • D14
  const unverified = resolveEngineStatusBadge({
    language: 'en',
    runtimeStatus: { ...verifiedRuntime, verifiedUciOk: false },
    configuredDepth: 14,
  });
  assert.notEqual(unverified.variant, 'stockfish');

  // 4. Stamped sf-v2-winpct game analyzed by verified Stockfish at D14
  const stampedGameBadge = resolveEngineStatusBadge({
    language: 'ar',
    runtimeStatus: { ...fallbackRuntime, backend: 'idle' },
    configuredDepth: 14,
    gameEvalSource: 'Stockfish WASM',
    gameEngineBackend: 'stockfish',
    gameAnalysisDepth: 14,
    gameEngineVersion: 'sf-v2-winpct',
  });
  assert.equal(stampedGameBadge.variant, 'stockfish');
  assert.equal(stampedGameBadge.label, 'Stockfish • D14');
});


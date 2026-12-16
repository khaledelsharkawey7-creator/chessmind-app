import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMoveSoundType } from './chessSound';
import {
  buildEvalChartPoints,
  clientXToChartPly,
  shouldLockHorizontalScrub,
} from './evalChartLogic';
import { computeEvalBarDisplay } from '../components/EvaluationBar';
import { formatWhiteEvalLabel } from './uciEvalParser';
import { AnalyzedMove } from '../types/chess';

function makeMove(overrides: Partial<AnalyzedMove>): AnalyzedMove {
  return {
    ply: 1,
    moveNumber: 1,
    color: 'white',
    san: 'e4',
    uci: 'e2e4',
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    isUserMove: true,
    cpBefore: 15,
    cpAfter: 25,
    mateBefore: null,
    mateAfter: null,
    cpLoss: 0,
    winBefore: 51.4,
    winAfter: 52.3,
    winLoss: 0,
    accuracy: 100,
    classification: 'Best',
    evalSource: 'Stockfish WASM',
    clockSeconds: null,
    timeSpentSeconds: null,
    phase: 'opening',
    pieceInvolved: 'p',
    moveKind: 'quiet',
    isForced: false,
    isTheory: false,
    ...overrides,
  };
}

test('classifyMoveSoundType distinguishes move, capture, castle, check, and gameEnd', () => {
  assert.equal(classifyMoveSoundType({ san: 'Nf3' }), 'move');
  assert.equal(classifyMoveSoundType({ san: 'exd5' }), 'capture');
  assert.equal(classifyMoveSoundType({ san: 'O-O' }), 'castle');
  assert.equal(classifyMoveSoundType({ san: 'O-O-O' }), 'castle');
  assert.equal(classifyMoveSoundType({ san: 'Bb5+' }), 'check');
  assert.equal(classifyMoveSoundType({ san: 'Qxf7#' }), 'gameEnd');
  assert.equal(
    classifyMoveSoundType({ san: 'Qxd8+', isCapture: true, isCheck: true }),
    'check'
  );
  assert.equal(
    classifyMoveSoundType({ san: 'Ke2', isGameOver: true }),
    'gameEnd'
  );
});

test('buildEvalChartPoints normalizes Black-player games strictly to White perspective', () => {
  // User plays Black: cpAfter = -200 means Black is worse (-2.0 for Black => +2.0 for White!)
  // MateAfter = +2 for Black means Black mates in 2 => -#2 for White (0% White Win%)
  const moves: AnalyzedMove[] = [
    makeMove({ ply: 1, moveNumber: 1, color: 'white', san: 'e4', cpAfter: -200, mateAfter: null }),
    makeMove({ ply: 2, moveNumber: 1, color: 'black', san: 'e5', cpAfter: 150, mateAfter: null }),
    makeMove({ ply: 3, moveNumber: 2, color: 'white', san: 'Qh5', cpAfter: 10000, mateAfter: 2 }),
    makeMove({ ply: 4, moveNumber: 2, color: 'black', san: 'Qh4#', cpAfter: 10000, mateAfter: 1 }),
  ];

  const pts = buildEvalChartPoints(moves, 'black');
  assert.equal(pts.length, 5);
  assert.equal(pts[0].ply, 0);
  assert.equal(pts[0].whiteWinPct, 50);
  assert.equal(pts[0].label, '0.0');

  // Ply 1: userCp = -200 => whiteCp = +200 => White winning (> 65%)
  assert.equal(pts[1].whiteCp, 200);
  assert.equal(pts[1].label, '+2.0');
  assert.ok(pts[1].whiteWinPct > 65);

  // Ply 2: userCp = +150 => whiteCp = -150 => Black winning (< 40%)
  assert.equal(pts[2].whiteCp, -150);
  assert.equal(pts[2].label, '-1.5');
  assert.ok(pts[2].whiteWinPct < 40);

  // Ply 3: userMate = +2 => whiteMate = -2 => Black mates in 2 => -#2 (0%)
  assert.equal(pts[3].whiteMate, -2);
  assert.equal(pts[3].label, '-#2');
  assert.equal(pts[3].whiteWinPct, 0);

  // Ply 4: userMate = +1 => whiteMate = -1 => -#1 (0%)
  assert.equal(pts[4].whiteMate, -1);
  assert.equal(pts[4].label, '-#1');
  assert.equal(pts[4].whiteWinPct, 0);
});

test('clientXToChartPly clamps cleanly to [0..totalPlies]', () => {
  assert.equal(clientXToChartPly(0, 100, 200, 40), 0);
  assert.equal(clientXToChartPly(100, 100, 200, 40), 0);
  assert.equal(clientXToChartPly(200, 100, 200, 40), 20);
  assert.equal(clientXToChartPly(300, 100, 200, 40), 40);
  assert.equal(clientXToChartPly(500, 100, 200, 40), 40);
  assert.equal(clientXToChartPly(150, 100, 200, 0), 0);
});

test('shouldLockHorizontalScrub differentiates vertical scroll from horizontal scrub', () => {
  assert.equal(shouldLockHorizontalScrub(2, 3), 'undecided');
  assert.equal(shouldLockHorizontalScrub(14, 3), 'horizontal');
  assert.equal(shouldLockHorizontalScrub(-12, 4), 'horizontal');
  assert.equal(shouldLockHorizontalScrub(3, 18), 'vertical');
  assert.equal(shouldLockHorizontalScrub(-4, -15), 'vertical');
});

test('EvaluationBar display calculation is strictly decoupled from board flip and handles sentinel mates', () => {
  const equal = computeEvalBarDisplay(0, null);
  assert.equal(equal.label, '0.0');
  assert.equal(equal.whiteFillPct, 50);

  const whiteMate = computeEvalBarDisplay(10000, 3);
  assert.equal(whiteMate.label, '#3');
  assert.equal(whiteMate.whiteFillPct, 100);
  assert.equal(whiteMate.advantageSide, 'white');

  const blackMate = computeEvalBarDisplay(-10000, -2);
  assert.equal(blackMate.label, '-#2');
  assert.equal(blackMate.whiteFillPct, 0);
  assert.equal(blackMate.advantageSide, 'black');

  assert.equal(formatWhiteEvalLabel(10000, null), '#1');
  assert.equal(formatWhiteEvalLabel(-10000, null), '-#1');
});

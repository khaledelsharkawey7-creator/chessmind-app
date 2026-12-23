import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { TrainingPuzzle } from '../types/chess';
import {
  applyPinnedPuzzlePosition,
  classifyAlternativePuzzleMove,
  computeTerminalPuzzleEval,
  countActivePendingPuzzles,
  evaluateUserPuzzleMove,
  executePendingComputerReply,
  formatPuzzleBeforeEvalWhitePerspective,
  formatWinDiffPercentLabel,
  getPuzzleEffectiveSolvedAt,
  getSolvedPuzzlesList,
  getWhitePerspectiveEvalFromPuzzleCpBefore,
  isFinalUserPuzzleStep,
  isPendingReplyValidForState,
  isPuzzleMarkedSolved,
  normalizeFenKey,
  resolveDisplayedNormalPuzzleEval,
  shouldAcceptPuzzleEvalResult,
  sortPuzzlesForActiveQueue,
} from './puzzleTrainerState';
import {
  returnPuzzleToActiveTraining,
  updatePuzzleSpacedRepetition,
} from './mistakeClassifier';

function makePuzzle(overrides: Partial<TrainingPuzzle> = {}): TrainingPuzzle {
  // Opening position with a clean 5-ply tactical/sample line:
  // 1. e4 e5 2. Nf3 Nc6 3. Bb5
  const startFen = new Chess().fen();
  return {
    id: 'puzzle_g1_1',
    gameId: 'g1',
    ply: 1,
    moveNumber: 1,
    fen: startFen,
    userColor: 'white',
    playedMoveSan: 'h3',
    playedMoveUci: 'h2h3',
    bestMoveSan: 'e4',
    bestMoveUci: 'e2e4',
    alternativeGoodMovesUci: ['e2e4'],
    solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'],
    solutionLineSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    cpBefore: 35,
    winBefore: 55,
    winAfterPlayed: 30,
    winDiffOverSecondBest: 20,
    classification: 'Blunder',
    theme: 'hanging_piece',
    themeLabelAr: 'قطعة معلقة',
    themeLabelEn: 'Hanging Piece',
    categoryLabelAr: 'تكتيك فائت',
    categoryLabelEn: 'Missed Tactic',
    phase: 'opening',
    difficulty: 'hard',
    eco: 'C60',
    openingName: 'Ruy Lopez',
    explanationAr: 'شرح تجريبي',
    explanationEn: 'Sample explanation',
    opponentName: 'Opponent',
    gameDate: 1700000000000,
    intervalDays: 0,
    nextReviewAt: 0,
    attempts: 0,
    successes: 0,
    totalTimeSpentMs: 0,
    lastAttemptAt: null,
    ...overrides,
  };
}

test('normalizeFenKey trims and collapses extra whitespace', () => {
  const fen = '  rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR   w  KQkq - 0 1 ';
  assert.equal(
    normalizeFenKey(fen),
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  );
});

test('evaluateUserPuzzleMove queues computer reply instead of auto-playing in 5-ply and 3-ply puzzles', () => {
  const puzzle5 = makePuzzle();
  const res1 = evaluateUserPuzzleMove({
    puzzle: puzzle5,
    currentFen: puzzle5.fen,
    stepInLine: 0,
    playedUci: 'e2e4',
  });
  assert.equal(res1.kind, 'awaiting_forward');
  if (res1.kind !== 'awaiting_forward') return;
  assert.equal(res1.lastMoveUci, 'e2e4');
  assert.equal(res1.pendingReply.puzzleId, puzzle5.id);
  assert.equal(res1.pendingReply.replyUci, 'e7e5');
  assert.equal(res1.pendingReply.previousUserTurnFen, puzzle5.fen);
  assert.equal(res1.pendingReply.previousUserStepIndex, 0);
  assert.equal(res1.pendingReply.nextUserStepIndex, 2);
  // Board is still on Black's turn waiting for "تقدم"
  assert.equal(new Chess(res1.nextFen).turn(), 'b');

  // Execute queued reply #1 via Forward
  assert.equal(
    isPendingReplyValidForState(res1.pendingReply, puzzle5.id, res1.nextFen, false),
    true
  );
  const exec1 = executePendingComputerReply({
    pendingReply: res1.pendingReply,
    currentPuzzle: puzzle5,
    currentFen: res1.nextFen,
    isExplorerActive: false,
  });
  assert.equal(exec1.applied, true);
  if (!exec1.applied) return;
  assert.equal(exec1.lastMoveUci, 'e7e5');
  assert.equal(exec1.nextStepInLine, 2);
  assert.equal(exec1.completedPuzzle, false);
  assert.equal(exec1.moveInfo.san, 'e5');
  assert.equal(new Chess(exec1.nextFen).turn(), 'w');

  // Step 2: user plays Nf3 -> queues Nc6
  const res2 = evaluateUserPuzzleMove({
    puzzle: puzzle5,
    currentFen: exec1.nextFen,
    stepInLine: exec1.nextStepInLine,
    previousLastMoveUci: exec1.lastMoveUci,
    playedUci: 'g1f3',
  });
  assert.equal(res2.kind, 'awaiting_forward');
  if (res2.kind !== 'awaiting_forward') return;
  assert.equal(res2.pendingReply.replyUci, 'b8c6');
  assert.equal(res2.pendingReply.nextUserStepIndex, 4);
  assert.equal(res2.pendingReply.previousLastMoveUci, 'e7e5');

  const exec2 = executePendingComputerReply({
    pendingReply: res2.pendingReply,
    currentPuzzle: puzzle5,
    currentFen: res2.nextFen,
    isExplorerActive: false,
  });
  assert.equal(exec2.applied, true);
  if (!exec2.applied) return;
  assert.equal(exec2.lastMoveUci, 'b8c6');
  assert.equal(exec2.nextStepInLine, 4);

  // Step 3: user plays final move Bb5 -> solved immediately (no pending reply)
  const res3 = evaluateUserPuzzleMove({
    puzzle: puzzle5,
    currentFen: exec2.nextFen,
    stepInLine: exec2.nextStepInLine,
    previousLastMoveUci: exec2.lastMoveUci,
    playedUci: 'f1b5',
  });
  assert.equal(res3.kind, 'solved');

  // Also check 3-ply puzzle
  const puzzle3 = makePuzzle({
    id: 'puzzle_3ply',
    solutionLineUci: ['e2e4', 'e7e5', 'g1f3'],
    solutionLineSan: ['e4', 'e5', 'Nf3'],
  });
  const p3Res = evaluateUserPuzzleMove({
    puzzle: puzzle3,
    currentFen: puzzle3.fen,
    stepInLine: 0,
    playedUci: 'e2e4',
  });
  assert.equal(p3Res.kind, 'awaiting_forward');
  if (p3Res.kind === 'awaiting_forward') {
    assert.equal(p3Res.pendingReply.replyUci, 'e7e5');
    assert.equal(p3Res.pendingReply.nextUserStepIndex, 2);
  }
});

test('evaluateUserPuzzleMove solves immediately for 1-ply, 2-ply, and alternative moves, and flags wrong moves', () => {
  const puzzle1 = makePuzzle({
    id: 'p_1ply',
    solutionLineUci: ['e2e4'],
    solutionLineSan: ['e4'],
  });
  const r1 = evaluateUserPuzzleMove({
    puzzle: puzzle1,
    currentFen: puzzle1.fen,
    stepInLine: 0,
    playedUci: 'e2e4',
  });
  assert.equal(r1.kind, 'solved');

  const puzzle2 = makePuzzle({
    id: 'p_2ply',
    solutionLineUci: ['e2e4', 'e7e5'],
    solutionLineSan: ['e4', 'e5'],
  });
  const r2 = evaluateUserPuzzleMove({
    puzzle: puzzle2,
    currentFen: puzzle2.fen,
    stepInLine: 0,
    playedUci: 'e2e4',
  });
  assert.equal(r2.kind, 'solved');

  const puzzleAlt = makePuzzle({
    id: 'p_alt',
    alternativeGoodMovesUci: ['e2e4', 'd2d4'],
  });
  const rAlt = evaluateUserPuzzleMove({
    puzzle: puzzleAlt,
    currentFen: puzzleAlt.fen,
    stepInLine: 0,
    playedUci: 'd2d4',
  });
  assert.equal(rAlt.kind, 'solved');

  const rWrong = evaluateUserPuzzleMove({
    puzzle: puzzleAlt,
    currentFen: puzzleAlt.fen,
    stepInLine: 0,
    playedUci: 'a2a3',
  });
  assert.equal(rWrong.kind, 'wrong');
});

test('executePendingComputerReply rejects stale replies on puzzle change, FEN reset, or Explorer mode', () => {
  const puzzleA = makePuzzle({ id: 'puzzle_A' });
  const puzzleB = makePuzzle({ id: 'puzzle_B' });

  const moveRes = evaluateUserPuzzleMove({
    puzzle: puzzleA,
    currentFen: puzzleA.fen,
    stepInLine: 0,
    playedUci: 'e2e4',
  });
  assert.equal(moveRes.kind, 'awaiting_forward');
  if (moveRes.kind !== 'awaiting_forward') return;

  // Before move (no pending reply)
  assert.equal(isPendingReplyValidForState(null, puzzleA.id, puzzleA.fen, false), false);
  assert.deepEqual(
    executePendingComputerReply({
      pendingReply: null,
      currentPuzzle: puzzleA,
      currentFen: puzzleA.fen,
      isExplorerActive: false,
    }),
    { applied: false, reason: 'inactive' }
  );

  // Puzzle switched (Next/Prev)
  assert.equal(
    isPendingReplyValidForState(moveRes.pendingReply, puzzleB.id, moveRes.nextFen, false),
    false
  );
  assert.deepEqual(
    executePendingComputerReply({
      pendingReply: moveRes.pendingReply,
      currentPuzzle: puzzleB,
      currentFen: moveRes.nextFen,
      isExplorerActive: false,
    }),
    { applied: false, reason: 'stale' }
  );

  // FEN reset (Retry)
  assert.equal(
    isPendingReplyValidForState(moveRes.pendingReply, puzzleA.id, puzzleA.fen, false),
    false
  );
  assert.deepEqual(
    executePendingComputerReply({
      pendingReply: moveRes.pendingReply,
      currentPuzzle: puzzleA,
      currentFen: puzzleA.fen,
      isExplorerActive: false,
    }),
    { applied: false, reason: 'stale' }
  );

  // Explorer Mode active
  assert.equal(
    isPendingReplyValidForState(moveRes.pendingReply, puzzleA.id, moveRes.nextFen, true),
    false
  );
  assert.deepEqual(
    executePendingComputerReply({
      pendingReply: moveRes.pendingReply,
      currentPuzzle: puzzleA,
      currentFen: moveRes.nextFen,
      isExplorerActive: true,
    }),
    { applied: false, reason: 'stale' }
  );
});

test('shouldAcceptPuzzleEvalResult strictly blocks stale, cancelled, wrong-puzzle, wrong-FEN, and Explorer results', () => {
  const fen1 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const fen2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 5,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: ` ${fen1} `,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p1',
      isExplorerActive: false,
      isCancelled: false,
    }),
    true
  );

  // Superseded requestId
  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 4,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: fen1,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p1',
      isExplorerActive: false,
      isCancelled: false,
    }),
    false
  );

  // Wrong FEN (e.g. arrived after user played or clicked Forward)
  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 5,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: fen2,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p1',
      isExplorerActive: false,
      isCancelled: false,
    }),
    false
  );

  // Wrong puzzleId
  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 5,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: fen1,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p2',
      isExplorerActive: false,
      isCancelled: false,
    }),
    false
  );

  // Explorer active
  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 5,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: fen1,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p1',
      isExplorerActive: true,
      isCancelled: false,
    }),
    false
  );

  // Cancelled
  assert.equal(
    shouldAcceptPuzzleEvalResult({
      requestId: 5,
      activeRequestId: 5,
      resultFen: fen1,
      currentFen: fen1,
      resultPuzzleId: 'p1',
      currentPuzzleId: 'p1',
      isExplorerActive: false,
      isCancelled: true,
    }),
    false
  );
});

test('resolveDisplayedNormalPuzzleEval never shows stale or static cpBefore (-#1) and updates on fresh eval', () => {
  // Non-terminal Black-to-move puzzle (even if puzzle.cpBefore in DB was 10000!)
  const fenAfterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const fenAfterE5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

  // Before engine responds: neutral 0.0 (never -#1)
  const initial = resolveDisplayedNormalPuzzleEval({
    currentPuzzleId: 'p_black_mate_before',
    currentFen: fenAfterE4,
    liveEval: null,
  });
  assert.deepEqual(initial, { whiteCp: 0, whiteMate: null, hasFreshEval: false });

  // Matching live eval after user move
  const afterUserEval = resolveDisplayedNormalPuzzleEval({
    currentPuzzleId: 'p_black_mate_before',
    currentFen: fenAfterE4,
    liveEval: {
      puzzleId: 'p_black_mate_before',
      fen: fenAfterE4,
      whiteCp: 42,
      whiteMate: null,
      depth: 13,
    },
  });
  assert.deepEqual(afterUserEval, { whiteCp: 42, whiteMate: null, hasFreshEval: true });

  // Immediately after computer replies (FEN changed): stale eval ignored -> reset to 0.0
  const staleAfterReply = resolveDisplayedNormalPuzzleEval({
    currentPuzzleId: 'p_black_mate_before',
    currentFen: fenAfterE5,
    liveEval: {
      puzzleId: 'p_black_mate_before',
      fen: fenAfterE4,
      whiteCp: 42,
      whiteMate: null,
      depth: 13,
    },
  });
  assert.deepEqual(staleAfterReply, { whiteCp: 0, whiteMate: null, hasFreshEval: false });

  // Fresh eval after computer reply arrives
  const freshAfterReply = resolveDisplayedNormalPuzzleEval({
    currentPuzzleId: 'p_black_mate_before',
    currentFen: fenAfterE5,
    liveEval: {
      puzzleId: 'p_black_mate_before',
      fen: fenAfterE5,
      whiteCp: -15,
      whiteMate: null,
      depth: 13,
    },
  });
  assert.deepEqual(freshAfterReply, { whiteCp: -15, whiteMate: null, hasFreshEval: true });

  // Switching puzzles ignores previous puzzle's liveEval even on identical FEN
  const switchedPuzzle = resolveDisplayedNormalPuzzleEval({
    currentPuzzleId: 'p_next',
    currentFen: fenAfterE5,
    liveEval: {
      puzzleId: 'p_black_mate_before',
      fen: fenAfterE5,
      whiteCp: -15,
      whiteMate: null,
      depth: 13,
    },
  });
  assert.deepEqual(switchedPuzzle, { whiteCp: 0, whiteMate: null, hasFreshEval: false });
});

test('computeTerminalPuzzleEval handles checkmate and stalemate immediately', () => {
  // Fool's mate: White is checkmated -> -10000 / -#1
  const whiteMatedFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
  assert.deepEqual(computeTerminalPuzzleEval(whiteMatedFen), {
    isTerminal: true,
    whiteCp: -10000,
    whiteMate: -1,
  });

  // Black is checkmated -> +10000 / #1
  const blackMatedFen = 'rnbqkbnr/ppppp2p/5p2/6pQ/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2';
  assert.deepEqual(computeTerminalPuzzleEval(blackMatedFen), {
    isTerminal: true,
    whiteCp: 10000,
    whiteMate: 1,
  });

  // Stalemate: Black king on h8, White king g6, White queen f7 -> Black to move has no legal moves
  const stalemateFen = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
  assert.deepEqual(computeTerminalPuzzleEval(stalemateFen), {
    isTerminal: true,
    whiteCp: 0,
    whiteMate: null,
  });

  // Regular starting position
  const startFen = new Chess().fen();
  assert.deepEqual(computeTerminalPuzzleEval(startFen), {
    isTerminal: false,
    whiteCp: 0,
    whiteMate: null,
  });
});

test('formatPuzzleBeforeEvalWhitePerspective matches White-perspective Evaluation Bar sign', () => {
  // Black winning by 4.3 pawns (stored as +430 user perspective) => "-4.3"
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(430, 'black'), '-4.3');
  // Black losing by 4.3 pawns => "+4.3"
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(-430, 'black'), '+4.3');
  // White winning by 4.3 pawns => "+4.3"
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(430, 'white'), '+4.3');
  // White losing by 4.3 pawns => "-4.3"
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(-430, 'white'), '-4.3');
  // Equal within +/-4 cp => "0.0"
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(3, 'white'), '0.0');
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(-4, 'black'), '0.0');
  // Forced mate sentinels
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(10000, 'black'), '-M');
  assert.equal(formatPuzzleBeforeEvalWhitePerspective(10000, 'white'), '+M');
});

test('formatWinDiffPercentLabel formats explicit sign and percentage', () => {
  assert.equal(formatWinDiffPercentLabel(35.9), '+35.9%');
  assert.equal(formatWinDiffPercentLabel(20), '+20%');
  assert.equal(formatWinDiffPercentLabel(0), '0%');
});

test('isFinalUserPuzzleStep matches stored multi-move puzzle termination', () => {
  assert.equal(isFinalUserPuzzleStep({ solutionLineUci: ['e2e4'] }, 0), true);
  assert.equal(isFinalUserPuzzleStep({ solutionLineUci: ['e2e4', 'e7e5'] }, 0), true);
  assert.equal(isFinalUserPuzzleStep({ solutionLineUci: ['e2e4', 'e7e5', 'g1f3'] }, 0), false);
  assert.equal(isFinalUserPuzzleStep({ solutionLineUci: ['e2e4', 'e7e5', 'g1f3'] }, 2), true);
  assert.equal(
    isFinalUserPuzzleStep({ solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] }, 0),
    false
  );
  assert.equal(
    isFinalUserPuzzleStep({ solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] }, 2),
    true
  );
  assert.equal(
    isFinalUserPuzzleStep(
      { solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'] },
      0
    ),
    false
  );
  assert.equal(
    isFinalUserPuzzleStep(
      { solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'] },
      2
    ),
    false
  );
  assert.equal(
    isFinalUserPuzzleStep(
      { solutionLineUci: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'] },
      4
    ),
    true
  );
});

test('getWhitePerspectiveEvalFromPuzzleCpBefore converts user perspective cpBefore to White perspective', () => {
  assert.deepEqual(getWhitePerspectiveEvalFromPuzzleCpBefore(170, 'white'), {
    whiteCp: 170,
    whiteMate: null,
  });
  assert.deepEqual(getWhitePerspectiveEvalFromPuzzleCpBefore(170, 'black'), {
    whiteCp: -170,
    whiteMate: null,
  });
  assert.deepEqual(getWhitePerspectiveEvalFromPuzzleCpBefore(10000, 'black'), {
    whiteCp: -10000,
    whiteMate: -1,
  });
});

test('classifyAlternativePuzzleMove accepts strong alternatives on final move as solved_alternative', () => {
  // User example: White +1.7 -> plays h3 rated +1.9 on final move
  const betterMove = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 170, whiteMate: null },
    afterEval: { whiteCp: 190, whiteMate: null },
    isFinalUserMove: true,
  });
  assert.equal(betterMove.verdict, 'solved_alternative');
  assert.equal(betterMove.winLossPct, 0);
  assert.equal(betterMove.evalLabel, '+1.9');
  assert.equal(betterMove.missedForcedMate, false);
  assert.equal(betterMove.allowedForcedMate, false);

  // Black slight drop within <= 4% Win% (-1.7 -> -1.6)
  const smallDrop = classifyAlternativePuzzleMove({
    userColor: 'black',
    beforeEval: { whiteCp: -170, whiteMate: null },
    afterEval: { whiteCp: -160, whiteMate: null },
    isFinalUserMove: true,
  });
  assert.equal(smallDrop.verdict, 'solved_alternative');
  assert.ok(smallDrop.winLossPct <= 4);
  assert.equal(smallDrop.evalLabel, '-1.6');

  // Immediate checkmate solves even when stored line had more moves
  const mateNow = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 500, whiteMate: 3 },
    afterEval: { whiteCp: 10000, whiteMate: 1 },
    isFinalUserMove: false,
    isAfterCheckmate: true,
  });
  assert.equal(mateNow.verdict, 'solved_alternative');
  assert.equal(mateNow.winLossPct, 0);
});

test('classifyAlternativePuzzleMove returns good_alternative on multi-move puzzles without penalizing', () => {
  // User example: White +1.7 -> h3 (+1.9) on a multi-move puzzle
  const whiteGood = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 170, whiteMate: null },
    afterEval: { whiteCp: 190, whiteMate: null },
    isFinalUserMove: false,
  });
  assert.equal(whiteGood.verdict, 'good_alternative');
  assert.equal(whiteGood.evalLabel, '+1.9');
  assert.equal(whiteGood.missedForcedMate, false);
  assert.equal(whiteGood.allowedForcedMate, false);

  // Black perspective strong alternative (-2.0 -> -1.8)
  const blackGood = classifyAlternativePuzzleMove({
    userColor: 'black',
    beforeEval: { whiteCp: -200, whiteMate: null },
    afterEval: { whiteCp: -180, whiteMate: null },
    isFinalUserMove: false,
  });
  assert.equal(blackGood.verdict, 'good_alternative');
  assert.equal(blackGood.evalLabel, '-1.8');
  assert.ok(blackGood.winLossPct <= 4);

  // Maintained forced mate on multi-move puzzle stays strong
  const keptMate = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 10000, whiteMate: 2 },
    afterEval: { whiteCp: 10000, whiteMate: 4 },
    isFinalUserMove: false,
  });
  assert.equal(keptMate.verdict, 'good_alternative');
  assert.equal(keptMate.evalLabel, '#4');

  const keptMateFinal = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 10000, whiteMate: 2 },
    afterEval: { whiteCp: 10000, whiteMate: 4 },
    isFinalUserMove: true,
  });
  assert.equal(keptMateFinal.verdict, 'solved_alternative');
});

test('classifyAlternativePuzzleMove rejects weak alternatives, missed forced mates, allowed mates, and stalemate blunders', () => {
  // Genuine advantage drop (+2.0 -> +0.5 => Win% loss > 4%)
  const weakMove = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 200, whiteMate: null },
    afterEval: { whiteCp: 50, whiteMate: null },
    isFinalUserMove: true,
  });
  assert.equal(weakMove.verdict, 'wrong');
  assert.ok(weakMove.winLossPct > 4);

  // Missed forced mate (even if cp stays huge and Win% diff < 4%)
  const missedMate = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 10000, whiteMate: 3 },
    afterEval: { whiteCp: 950, whiteMate: null },
    isFinalUserMove: true,
  });
  assert.equal(missedMate.verdict, 'wrong');
  assert.equal(missedMate.missedForcedMate, true);

  // Allowed opponent forced mate
  const allowedMate = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 120, whiteMate: null },
    afterEval: { whiteCp: -10000, whiteMate: -2 },
    isFinalUserMove: false,
  });
  assert.equal(allowedMate.verdict, 'wrong');
  assert.equal(allowedMate.allowedForcedMate, true);

  // Stalemate / draw blunder from winning position
  const stalemateBlunder = classifyAlternativePuzzleMove({
    userColor: 'white',
    beforeEval: { whiteCp: 400, whiteMate: null },
    afterEval: { whiteCp: 0, whiteMate: null },
    isFinalUserMove: true,
    isAfterDraw: true,
  });
  assert.equal(stalemateBlunder.verdict, 'wrong');
  assert.ok(stalemateBlunder.winLossPct > 4);
});

test('solving puzzle #1 pins it in place without jumping, defers it to the end on reload/unpin, and brings it back when due', () => {
  const baseNow = 1_700_000_000_000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const p1 = makePuzzle({ id: 'p1_first' });
  const p2 = makePuzzle({ id: 'p2_second' });
  const p3 = makePuzzle({ id: 'p3_third' });

  // Solved after a wrong try -> still counts as solved (lastSolvedAt set, deferred 1 day)
  const solvedP1 = updatePuzzleSpacedRepetition(p1, false, 6000, {
    outcome: 'solved',
    nowMs: baseNow,
  });
  assert.equal(solvedP1.lastSolvedAt, baseNow);
  assert.equal(solvedP1.solveCount, 1);
  assert.equal(solvedP1.intervalDays, 1);
  assert.equal(solvedP1.nextReviewAt, baseNow + DAY_MS);
  assert.equal(isPuzzleMarkedSolved(solvedP1), true);

  // Immediately upon reload / unpin: p1 is deferred to the end and p2 becomes #1
  const reloadedQueue = sortPuzzlesForActiveQueue([solvedP1, p2, p3], baseNow + 1000);
  assert.deepEqual(
    reloadedQueue.map((p) => p.id),
    ['p2_second', 'p3_third', 'p1_first']
  );

  // While pinned at index 0 right after solving: screen stays on p1 without jumping
  const pinnedQueue = applyPinnedPuzzlePosition(reloadedQueue, 'p1_first', 0);
  assert.deepEqual(
    pinnedQueue.map((p) => p.id),
    ['p1_first', 'p2_second', 'p3_third']
  );

  // Also works for clean first-try solves
  const cleanSolvedP2 = updatePuzzleSpacedRepetition(p2, true, 3000, {
    outcome: 'solved',
    nowMs: baseNow + 5000,
  });
  assert.equal(cleanSolvedP2.solveCount, 1);
  assert.equal(cleanSolvedP2.successes, 1);
  const afterTwoSolved = sortPuzzlesForActiveQueue(
    [solvedP1, cleanSolvedP2, p3],
    baseNow + 6000
  );
  assert.deepEqual(
    afterTwoSolved.map((p) => p.id),
    ['p3_third', 'p1_first', 'p2_second']
  );

  // Once SRS review date arrives (>= +1 day), p1 automatically returns to the due front tier
  const afterOneDay = sortPuzzlesForActiveQueue([solvedP1, p2, p3], baseNow + DAY_MS + 1);
  assert.deepEqual(
    afterOneDay.map((p) => p.id),
    ['p1_first', 'p2_second', 'p3_third']
  );
});

test('Show Solution (outcome=revealed) does not mark puzzle solved, does not defer it, and keeps it out of Solved list', () => {
  const baseNow = 1_700_000_000_000;
  const p1 = makePuzzle({ id: 'p1_revealed' });
  const p2 = makePuzzle({ id: 'p2_next' });

  const revealedP1 = updatePuzzleSpacedRepetition(p1, false, 4500, {
    outcome: 'revealed',
    nowMs: baseNow,
  });

  assert.equal(revealedP1.lastSolvedAt ?? null, null);
  assert.equal(revealedP1.solveCount ?? 0, 0);
  assert.equal(revealedP1.lastRevealedAt, baseNow);
  assert.equal(revealedP1.intervalDays, 0);
  assert.equal(revealedP1.nextReviewAt, baseNow);
  assert.equal(isPuzzleMarkedSolved(revealedP1), false);

  const activeQueue = sortPuzzlesForActiveQueue([revealedP1, p2], baseNow + 1000);
  assert.deepEqual(
    activeQueue.map((p) => p.id),
    ['p1_revealed', 'p2_next']
  );
  assert.deepEqual(getSolvedPuzzlesList([revealedP1, p2]), []);
  assert.equal(countActivePendingPuzzles([revealedP1, p2], baseNow + 1000), 2);
});

test('Solved list orders newest first and Return to Training moves puzzle back to front while preserving stats', () => {
  const baseNow = 1_700_000_000_000;
  const p1 = updatePuzzleSpacedRepetition(makePuzzle({ id: 'p1_old' }), true, 2000, {
    outcome: 'solved',
    nowMs: baseNow + 1000,
  });
  const p2 = updatePuzzleSpacedRepetition(makePuzzle({ id: 'p2_new' }), true, 2500, {
    outcome: 'solved',
    nowMs: baseNow + 5000,
  });
  const p3 = makePuzzle({ id: 'p3_unsolved' });

  const solvedList = getSolvedPuzzlesList([p1, p2, p3]);
  assert.deepEqual(
    solvedList.map((p) => p.id),
    ['p2_new', 'p1_old']
  );
  assert.equal(countActivePendingPuzzles([p1, p2, p3], baseNow + 6000), 1);

  // Return p1 to active training right now
  const requeuedP1 = returnPuzzleToActiveTraining(p1, baseNow + 10_000);
  assert.equal(isPuzzleMarkedSolved(requeuedP1), false);
  assert.equal(requeuedP1.attempts, 1);
  assert.equal(requeuedP1.successes, 1);
  assert.equal(requeuedP1.nextReviewAt, 0);

  // Removed from Solved list
  assert.deepEqual(
    getSolvedPuzzlesList([requeuedP1, p2, p3]).map((p) => p.id),
    ['p2_new']
  );
  // Placed at the very front (Tier 0) of active training ahead of unsolved p3 and deferred p2
  assert.deepEqual(
    sortPuzzlesForActiveQueue([requeuedP1, p2, p3], baseNow + 11_000).map((p) => p.id),
    ['p1_old', 'p3_unsolved', 'p2_new']
  );
  assert.equal(countActivePendingPuzzles([requeuedP1, p2, p3], baseNow + 11_000), 2);
});

test('legacy solved puzzles without lastSolvedAt/solveCount are still detected and deferred cleanly', () => {
  const baseNow = 1_700_000_000_000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const legacySolved = makePuzzle({
    id: 'legacy_solved',
    successes: 1,
    attempts: 1,
    lastAttemptAt: baseNow,
    intervalDays: 3,
    nextReviewAt: baseNow + 3 * DAY_MS,
  });
  delete legacySolved.lastSolvedAt;
  delete legacySolved.solveCount;

  const fresh = makePuzzle({ id: 'fresh_unsolved' });

  assert.equal(getPuzzleEffectiveSolvedAt(legacySolved), baseNow);
  assert.equal(isPuzzleMarkedSolved(legacySolved), true);
  assert.deepEqual(
    sortPuzzlesForActiveQueue([legacySolved, fresh], baseNow + 1000).map((p) => p.id),
    ['fresh_unsolved', 'legacy_solved']
  );
  assert.deepEqual(
    getSolvedPuzzlesList([legacySolved, fresh]).map((p) => p.id),
    ['legacy_solved']
  );
});

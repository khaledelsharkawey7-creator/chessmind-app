import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createExplorerHistory,
  jumpExplorerToStep,
  pushExplorerMove,
  resetExplorerToRoot,
  startExplorerHistoryAt,
  stepExplorerBack,
  stepExplorerForward,
} from './inlineExplorerLogic';

const PUZZLE_START_FEN =
  'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

test('linear explorer history pushes moves, tracks currentIndex/totalMoves, and steps back/forward accurately', () => {
  let state = startExplorerHistoryAt(PUZZLE_START_FEN);
  assert.equal(state.isActive, true);
  assert.equal(state.stepIndex, 0);
  assert.equal(state.steps.length - 1, 0);
  assert.equal(state.steps[0].fen, PUZZLE_START_FEN);

  // Push move 1: Ng5 (f3g5)
  const m1 = pushExplorerMove(state, 'f3g5', PUZZLE_START_FEN);
  assert.ok(m1.moved);
  assert.equal(m1.moved?.san, 'Ng5');
  state = m1.nextState;
  assert.equal(state.stepIndex, 1);
  assert.equal(state.steps.length - 1, 1);

  // Push move 2: d5 (d7d5)
  const m2 = pushExplorerMove(state, 'd7d5', PUZZLE_START_FEN);
  assert.ok(m2.moved);
  assert.equal(m2.moved?.san, 'd5');
  state = m2.nextState;
  assert.equal(state.stepIndex, 2);
  assert.equal(state.steps.length - 1, 2);

  // Push move 3: exd5 (e4d5)
  const m3 = pushExplorerMove(state, 'e4d5', PUZZLE_START_FEN);
  assert.ok(m3.moved);
  assert.equal(m3.moved?.san, 'exd5');
  state = m3.nextState;
  assert.equal(state.stepIndex, 3);
  assert.equal(state.steps.length - 1, 3);

  const fenAfterM1 = state.steps[1].fen;
  const fenAfterM2 = state.steps[2].fen;

  // Step Back twice: 3/3 -> 2/3 -> 1/3
  const b1 = stepExplorerBack(state);
  assert.equal(b1.didMove, true);
  state = b1.nextState;
  assert.equal(state.isActive, true);
  assert.equal(state.stepIndex, 2);
  assert.equal(state.steps[state.stepIndex].fen, fenAfterM2);

  const b2 = stepExplorerBack(state);
  assert.equal(b2.didMove, true);
  state = b2.nextState;
  assert.equal(state.stepIndex, 1);
  assert.equal(state.steps[state.stepIndex].fen, fenAfterM1);

  // Step Forward once: 1/3 -> 2/3
  const f1 = stepExplorerForward(state);
  assert.equal(f1.didMove, true);
  state = f1.nextState;
  assert.equal(state.stepIndex, 2);
  assert.equal(state.steps[state.stepIndex].fen, fenAfterM2);

  // Reset returns to index 0 (initial puzzle FEN) while staying active
  const rst = resetExplorerToRoot(state);
  assert.equal(rst.didMove, true);
  state = rst.nextState;
  assert.equal(state.isActive, true);
  assert.equal(state.stepIndex, 0);
  assert.equal(state.steps[0].fen, PUZZLE_START_FEN);

  // Back at index 0 is a no-op
  const bAtZero = stepExplorerBack(state);
  assert.equal(bAtZero.didMove, false);
  assert.equal(bAtZero.nextState.stepIndex, 0);
});

test('playing a new move after stepping back truncates the forward branch cleanly', () => {
  let state = startExplorerHistoryAt(PUZZLE_START_FEN);
  state = pushExplorerMove(state, 'f3g5', PUZZLE_START_FEN).nextState; // 1/1 Ng5
  state = pushExplorerMove(state, 'd7d5', PUZZLE_START_FEN).nextState; // 2/2 d5
  state = pushExplorerMove(state, 'e4d5', PUZZLE_START_FEN).nextState; // 3/3 exd5

  // Jump back to index 1 (after Ng5)
  state = jumpExplorerToStep(state, 1).nextState;
  assert.equal(state.stepIndex, 1);
  assert.equal(state.steps.length - 1, 3);

  // Play alternative reply Bc5 (f8c5) -> truncates d5/exd5 branch so counter becomes 2/2
  const alt = pushExplorerMove(state, 'f8c5', PUZZLE_START_FEN);
  assert.ok(alt.moved);
  assert.equal(alt.moved?.san, 'Bc5');
  state = alt.nextState;
  assert.equal(state.stepIndex, 2);
  assert.equal(state.steps.length - 1, 2);
  assert.equal(state.steps[2].san, 'Bc5');

  // Forward at tip is a no-op
  const fAtTip = stepExplorerForward(state);
  assert.equal(fAtTip.didMove, false);
});

test('illegal move does not mutate history stack and createExplorerHistory starts inactive', () => {
  const idle = createExplorerHistory(PUZZLE_START_FEN, false);
  assert.equal(idle.isActive, false);
  assert.equal(idle.stepIndex, 0);

  const active = startExplorerHistoryAt(PUZZLE_START_FEN);
  const illegal = pushExplorerMove(active, 'e1e8', PUZZLE_START_FEN);
  assert.equal(illegal.moved, null);
  assert.equal(illegal.nextState.stepIndex, 0);
  assert.equal(illegal.nextState.steps.length, 1);
});

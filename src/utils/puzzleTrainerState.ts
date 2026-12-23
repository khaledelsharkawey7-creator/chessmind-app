import { Chess, Square } from 'chess.js';
import { PlayerColor, TrainingPuzzle } from '../types/chess';
import { cpToWinPercentage, normalizeToPlayerCp } from './lilaFormulas';
import { formatWhiteEvalLabel } from './uciEvalParser';

export interface PendingComputerReply {
  puzzleId: string;
  expectedBoardFen: string;
  previousUserTurnFen: string;
  previousUserStepIndex: number;
  previousLastMoveUci?: string;
  replyUci: string;
  replyStepIndex: number;
  nextUserStepIndex: number;
}

export interface PuzzleLiveEval {
  puzzleId: string;
  fen: string;
  whiteCp: number;
  whiteMate: number | null;
  depth: number;
}

export type UserPuzzleMoveOutcome =
  | { kind: 'wrong' }
  | {
      kind: 'awaiting_forward';
      nextFen: string;
      lastMoveUci: string;
      pendingReply: PendingComputerReply;
    }
  | {
      kind: 'solved';
      nextFen: string;
      lastMoveUci: string;
    };

export type ExecutePendingReplyOutcome =
  | { applied: false; reason: 'inactive' | 'stale' | 'illegal' }
  | {
      applied: true;
      nextFen: string;
      lastMoveUci: string;
      nextStepInLine: number;
      completedPuzzle: boolean;
      moveInfo: {
        san: string;
        isCapture: boolean;
        isCastle: boolean;
        isCheck: boolean;
        isGameOver: boolean;
      };
    };

export function normalizeFenKey(fen: string): string {
  return String(fen || '').trim().replace(/\s+/g, ' ');
}

/**
 * Evaluates terminal chess positions (checkmate / draw / no legal moves) immediately
 * from White's absolute perspective so the eval bar never waits on Stockfish or uses stale scores.
 */
export function computeTerminalPuzzleEval(fen: string): {
  isTerminal: boolean;
  whiteCp: number;
  whiteMate: number | null;
} {
  try {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) {
      const whiteMated = chess.turn() === 'w';
      return {
        isTerminal: true,
        whiteCp: whiteMated ? -10000 : 10000,
        whiteMate: whiteMated ? -1 : 1,
      };
    }
    if (
      chess.isStalemate() ||
      chess.isInsufficientMaterial() ||
      chess.isThreefoldRepetition() ||
      chess.isDraw() ||
      chess.moves().length === 0
    ) {
      return {
        isTerminal: true,
        whiteCp: 0,
        whiteMate: null,
      };
    }
  } catch {
    // Ignore invalid FEN and let caller treat as non-terminal
  }
  return {
    isTerminal: false,
    whiteCp: 0,
    whiteMate: null,
  };
}

/**
 * Ironclad guard preventing out-of-order / stale engine evaluations from overwriting
 * the currently displayed puzzle position or interfering while Explorer Mode is active.
 */
export function shouldAcceptPuzzleEvalResult(params: {
  requestId: number;
  activeRequestId: number;
  resultFen: string;
  currentFen: string;
  resultPuzzleId: string;
  currentPuzzleId: string | null;
  isExplorerActive: boolean;
  isCancelled: boolean;
}): boolean {
  if (params.isCancelled || params.isExplorerActive) {
    return false;
  }
  if (params.requestId !== params.activeRequestId) {
    return false;
  }
  if (!params.currentPuzzleId || params.resultPuzzleId !== params.currentPuzzleId) {
    return false;
  }
  return normalizeFenKey(params.resultFen) === normalizeFenKey(params.currentFen);
}

/**
 * Resolves the White-perspective eval shown on the regular puzzle screen.
 * Never falls back to static `puzzle.cpBefore` (which lacked `mateBefore` and froze on `-#1`).
 */
export function resolveDisplayedNormalPuzzleEval(params: {
  currentPuzzleId: string | null;
  currentFen: string;
  liveEval: PuzzleLiveEval | null;
}): {
  whiteCp: number;
  whiteMate: number | null;
  hasFreshEval: boolean;
} {
  const terminal = computeTerminalPuzzleEval(params.currentFen);
  if (terminal.isTerminal) {
    return {
      whiteCp: terminal.whiteCp,
      whiteMate: terminal.whiteMate,
      hasFreshEval: true,
    };
  }

  if (
    params.liveEval &&
    params.currentPuzzleId &&
    params.liveEval.puzzleId === params.currentPuzzleId &&
    normalizeFenKey(params.liveEval.fen) === normalizeFenKey(params.currentFen)
  ) {
    return {
      whiteCp: params.liveEval.whiteCp,
      whiteMate: params.liveEval.whiteMate,
      hasFreshEval: true,
    };
  }

  return {
    whiteCp: 0,
    whiteMate: null,
    hasFreshEval: false,
  };
}

function isLegalUciMove(fen: string, uci: string): boolean {
  if (!uci || uci.length < 4) return false;
  try {
    const chess = new Chess(fen);
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promotion = uci.length > 4 ? uci[4].toLowerCase() : undefined;
    return Boolean(chess.move({ from, to, promotion }));
  } catch {
    return false;
  }
}

/**
 * Evaluates a user move on the regular Puzzles board.
 * When a legal computer reply exists in the solution line (with a follow-up user move remaining),
 * returns `awaiting_forward` with a `PendingComputerReply` instead of auto-playing the opponent move.
 */
export function evaluateUserPuzzleMove(params: {
  puzzle: TrainingPuzzle;
  currentFen: string;
  stepInLine: number;
  previousLastMoveUci?: string;
  playedUci: string;
}): UserPuzzleMoveOutcome {
  const { puzzle, currentFen, stepInLine, previousLastMoveUci, playedUci } = params;
  const expectedUci = puzzle.solutionLineUci[stepInLine] || puzzle.bestMoveUci;

  const isAcceptedAtFirstStep =
    stepInLine === 0 &&
    (playedUci === expectedUci ||
      puzzle.alternativeGoodMovesUci.includes(playedUci));
  const isExactMatch = playedUci === expectedUci;

  if (!isAcceptedAtFirstStep && !isExactMatch) {
    return { kind: 'wrong' };
  }

  try {
    const chess = new Chess(currentFen);
    const from = playedUci.slice(0, 2) as Square;
    const to = playedUci.slice(2, 4) as Square;
    const promotion = playedUci.length > 4 ? playedUci[4].toLowerCase() : undefined;
    const moved = chess.move({ from, to, promotion });
    if (!moved) {
      return { kind: 'wrong' };
    }

    const nextFen = chess.fen();
    const nextStep = stepInLine + 1;
    const hasComputerReply =
      playedUci === expectedUci &&
      nextStep < puzzle.solutionLineUci.length &&
      nextStep < 5 &&
      nextStep + 1 < puzzle.solutionLineUci.length;

    if (hasComputerReply) {
      const replyUci = puzzle.solutionLineUci[nextStep];
      if (isLegalUciMove(nextFen, replyUci)) {
        return {
          kind: 'awaiting_forward',
          nextFen,
          lastMoveUci: playedUci,
          pendingReply: {
            puzzleId: puzzle.id,
            expectedBoardFen: nextFen,
            previousUserTurnFen: currentFen,
            previousUserStepIndex: stepInLine,
            previousLastMoveUci,
            replyUci,
            replyStepIndex: nextStep,
            nextUserStepIndex: nextStep + 1,
          },
        };
      }
    }

    return {
      kind: 'solved',
      nextFen,
      lastMoveUci: playedUci,
    };
  } catch {
    return { kind: 'wrong' };
  }
}

export function isPendingReplyValidForState(
  pendingReply: PendingComputerReply | null,
  currentPuzzleId: string | null,
  currentFen: string,
  isExplorerActive: boolean
): boolean {
  if (isExplorerActive || !pendingReply || !currentPuzzleId) {
    return false;
  }
  if (pendingReply.puzzleId !== currentPuzzleId) {
    return false;
  }
  return (
    normalizeFenKey(pendingReply.expectedBoardFen) ===
    normalizeFenKey(currentFen)
  );
}

/**
 * Executes the queued computer reply when the user clicks "تقدم" / "Forward".
 * Rejects stale replies if the puzzle, FEN, or Explorer state has changed.
 */
export function executePendingComputerReply(params: {
  pendingReply: PendingComputerReply | null;
  currentPuzzle: TrainingPuzzle | null;
  currentFen: string;
  isExplorerActive: boolean;
}): ExecutePendingReplyOutcome {
  const { pendingReply, currentPuzzle, currentFen, isExplorerActive } = params;
  if (!pendingReply) {
    return { applied: false, reason: 'inactive' };
  }
  if (
    !currentPuzzle ||
    !isPendingReplyValidForState(
      pendingReply,
      currentPuzzle.id,
      currentFen,
      isExplorerActive
    )
  ) {
    return { applied: false, reason: 'stale' };
  }

  try {
    const replyChess = new Chess(currentFen);
    const rFrom = pendingReply.replyUci.slice(0, 2) as Square;
    const rTo = pendingReply.replyUci.slice(2, 4) as Square;
    const rPromo =
      pendingReply.replyUci.length > 4
        ? pendingReply.replyUci[4].toLowerCase()
        : undefined;
    const moved = replyChess.move({
      from: rFrom,
      to: rTo,
      promotion: rPromo,
    });
    if (!moved) {
      return { applied: false, reason: 'illegal' };
    }

    const isGameOver = replyChess.isGameOver();
    return {
      applied: true,
      nextFen: replyChess.fen(),
      lastMoveUci: pendingReply.replyUci,
      nextStepInLine: pendingReply.nextUserStepIndex,
      completedPuzzle: isGameOver,
      moveInfo: {
        san: moved.san,
        isCapture: Boolean(moved.captured),
        isCastle: moved.flags.includes('k') || moved.flags.includes('q'),
        isCheck: replyChess.inCheck(),
        isGameOver,
      },
    };
  } catch {
    return { applied: false, reason: 'illegal' };
  }
}

/**
 * Converts `puzzle.cpBefore` (stored from the user's perspective in gameParser/mistakeClassifier)
 * into White's absolute perspective so it always matches the Evaluation Bar (e.g., Black winning
 * with cpBefore=430 displays "-4.3" instead of "4.3").
 */
export function formatPuzzleBeforeEvalWhitePerspective(
  cpBefore: number,
  userColor: PlayerColor
): string {
  const whiteCp = userColor === 'white' ? cpBefore : -cpBefore;
  if (!Number.isFinite(whiteCp)) {
    return '0.0';
  }
  if (whiteCp >= 9999) {
    return '+M';
  }
  if (whiteCp <= -9999) {
    return '-M';
  }
  if (Math.abs(whiteCp) < 5) {
    return '0.0';
  }
  const pawns = whiteCp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Formats a win-percentage lead value with an explicit '+' prefix for positive numbers (e.g. "+35.9%").
 */
export function formatWinDiffPercentLabel(winDiff: number): string {
  if (!Number.isFinite(winDiff)) {
    return '0%';
  }
  const rounded = Number(winDiff.toFixed(1));
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

export interface WhitePerspectiveEval {
  whiteCp: number;
  whiteMate: number | null;
}

export type AlternativeMoveVerdict =
  | 'solved_alternative'
  | 'good_alternative'
  | 'wrong';

export interface AlternativeMoveClassification {
  verdict: AlternativeMoveVerdict;
  winLossPct: number;
  evalLabel: string;
  missedForcedMate: boolean;
  allowedForcedMate: boolean;
}

/**
 * Returns true when `stepInLine` is the user's final move in the stored solution line
 * (i.e., there is no subsequent opponent reply followed by another user move).
 */
export function isFinalUserPuzzleStep(
  puzzle: Pick<TrainingPuzzle, 'solutionLineUci'>,
  stepInLine: number
): boolean {
  const nextReplyStep = stepInLine + 1;
  const hasFollowUpUserMove =
    nextReplyStep < puzzle.solutionLineUci.length &&
    nextReplyStep < 5 &&
    nextReplyStep + 1 < puzzle.solutionLineUci.length;
  return !hasFollowUpUserMove;
}

/**
 * Converts `puzzle.cpBefore` (stored from the user's perspective) into White's absolute perspective.
 */
export function getWhitePerspectiveEvalFromPuzzleCpBefore(
  cpBefore: number,
  userColor: PlayerColor
): WhitePerspectiveEval {
  const whiteCp = userColor === 'white' ? cpBefore : -cpBefore;
  const whiteMate = whiteCp >= 9999 ? 1 : whiteCp <= -9999 ? -1 : null;
  return { whiteCp, whiteMate };
}

function getMoverMate(
  ev: WhitePerspectiveEval,
  userColor: PlayerColor
): number | null {
  const sign = userColor === 'white' ? 1 : -1;
  if (ev.whiteMate !== null && Number.isFinite(ev.whiteMate) && ev.whiteMate !== 0) {
    return ev.whiteMate * sign;
  }
  if (Number.isFinite(ev.whiteCp) && Math.abs(ev.whiteCp) >= 9999) {
    return (ev.whiteCp > 0 ? 1 : -1) * sign;
  }
  return null;
}

/**
 * Classifies an alternative puzzle move (not matching the saved line) using live White-perspective evals.
 * - Delivering checkmate always solves immediately.
 * - Missing own forced mate or allowing opponent forced mate is rejected as wrong.
 * - Maintaining/finding forced mate or keeping eval equal/better (or Win% loss <= 4%) is strong:
 *   accepted as `solved_alternative` on the final user move, or `good_alternative` on multi-move puzzles.
 */
export function classifyAlternativePuzzleMove(params: {
  userColor: PlayerColor;
  beforeEval: WhitePerspectiveEval;
  afterEval: WhitePerspectiveEval;
  isFinalUserMove: boolean;
  isAfterCheckmate?: boolean;
  isAfterDraw?: boolean;
  maxWinLossPct?: number;
}): AlternativeMoveClassification {
  const {
    userColor,
    beforeEval,
    afterEval,
    isFinalUserMove,
    isAfterCheckmate = false,
    isAfterDraw = false,
    maxWinLossPct = 4,
  } = params;

  const evalLabel = formatWhiteEvalLabel(afterEval.whiteCp, afterEval.whiteMate);

  if (isAfterCheckmate) {
    return {
      verdict: 'solved_alternative',
      winLossPct: 0,
      evalLabel,
      missedForcedMate: false,
      allowedForcedMate: false,
    };
  }

  const moverMateBefore = getMoverMate(beforeEval, userColor);
  const moverMateAfter = isAfterDraw ? null : getMoverMate(afterEval, userColor);

  const allowedForcedMate =
    moverMateAfter !== null &&
    moverMateAfter < 0 &&
    (moverMateBefore === null || moverMateBefore > 0);

  const missedForcedMate =
    moverMateBefore !== null &&
    moverMateBefore > 0 &&
    (moverMateAfter === null || moverMateAfter <= 0);

  const moverCpBefore = normalizeToPlayerCp(
    beforeEval.whiteCp,
    beforeEval.whiteMate,
    userColor
  );
  const moverCpAfter = isAfterDraw
    ? 0
    : normalizeToPlayerCp(afterEval.whiteCp, afterEval.whiteMate, userColor);
  const moverWinBefore = cpToWinPercentage(moverCpBefore, moverMateBefore);
  const moverWinAfter = isAfterDraw
    ? 50
    : cpToWinPercentage(moverCpAfter, moverMateAfter);
  const winLossPct = Number(Math.max(0, moverWinBefore - moverWinAfter).toFixed(2));

  if (allowedForcedMate || missedForcedMate) {
    return {
      verdict: 'wrong',
      winLossPct,
      evalLabel,
      missedForcedMate,
      allowedForcedMate,
    };
  }

  if (moverMateAfter !== null && moverMateAfter > 0) {
    return {
      verdict: isFinalUserMove ? 'solved_alternative' : 'good_alternative',
      winLossPct: 0,
      evalLabel,
      missedForcedMate: false,
      allowedForcedMate: false,
    };
  }

  if (moverMateAfter !== null && moverMateAfter < 0) {
    const delayedMate =
      moverMateBefore !== null &&
      moverMateBefore < 0 &&
      Math.abs(moverMateAfter) >= Math.abs(moverMateBefore);
    return {
      verdict: delayedMate
        ? isFinalUserMove
          ? 'solved_alternative'
          : 'good_alternative'
        : 'wrong',
      winLossPct,
      evalLabel,
      missedForcedMate: false,
      allowedForcedMate: false,
    };
  }

  const isStrong = moverCpAfter >= moverCpBefore || winLossPct <= maxWinLossPct;
  return {
    verdict: isStrong
      ? isFinalUserMove
        ? 'solved_alternative'
        : 'good_alternative'
      : 'wrong',
    winLossPct,
    evalLabel,
    missedForcedMate: false,
    allowedForcedMate: false,
  };
}

/**
 * Resolves the effective timestamp when the user last genuinely solved this puzzle.
 * Supports legacy IndexedDB records saved before `lastSolvedAt`/`solveCount` existed.
 */
export function getPuzzleEffectiveSolvedAt(
  puzzle: TrainingPuzzle
): number | null {
  if (
    typeof puzzle.lastSolvedAt === 'number' &&
    Number.isFinite(puzzle.lastSolvedAt) &&
    puzzle.lastSolvedAt > 0
  ) {
    return puzzle.lastSolvedAt;
  }
  if (
    puzzle.lastSolvedAt === undefined &&
    puzzle.solveCount === undefined &&
    puzzle.successes > 0
  ) {
    return typeof puzzle.lastAttemptAt === 'number' && puzzle.lastAttemptAt > 0
      ? puzzle.lastAttemptAt
      : 1;
  }
  return null;
}

/**
 * Returns true if the puzzle is currently considered solved (not explicitly returned to
 * training and not overwritten by a later "Show Solution" reveal).
 */
export function isPuzzleMarkedSolved(puzzle: TrainingPuzzle): boolean {
  const solvedAt = getPuzzleEffectiveSolvedAt(puzzle);
  const hasSolve = solvedAt !== null || (puzzle.solveCount ?? 0) > 0;
  if (!hasSolve) {
    return false;
  }
  if (
    typeof puzzle.requeuedAt === 'number' &&
    puzzle.requeuedAt > 0 &&
    (solvedAt === null || puzzle.requeuedAt >= solvedAt)
  ) {
    return false;
  }
  if (
    typeof puzzle.lastRevealedAt === 'number' &&
    solvedAt !== null &&
    puzzle.lastRevealedAt > solvedAt &&
    puzzle.nextReviewAt <= puzzle.lastRevealedAt
  ) {
    return false;
  }
  return true;
}

/**
 * Returns true when a solved puzzle is still waiting for its future SRS review date.
 */
export function isPuzzleDeferredAfterSolve(
  puzzle: TrainingPuzzle,
  nowMs: number = Date.now()
): boolean {
  return isPuzzleMarkedSolved(puzzle) && puzzle.nextReviewAt > nowMs;
}

/**
 * Stable 4-tier queue ordering for the Active Training tab:
 * - Tier 0: Manually returned to training (`requeuedAt`), newest requeued first.
 * - Tier 1: Previously solved & now DUE for SRS review (`nextReviewAt <= nowMs`), earliest due first.
 * - Tier 2: Unsolved / revealed puzzles (preserving original relative order).
 * - Tier 3: Recently solved & scheduled for future review (deferred to the very end).
 */
export function sortPuzzlesForActiveQueue(
  puzzles: TrainingPuzzle[],
  nowMs: number = Date.now()
): TrainingPuzzle[] {
  const getTier = (p: TrainingPuzzle): number => {
    const solved = isPuzzleMarkedSolved(p);
    if (
      !solved &&
      typeof p.requeuedAt === 'number' &&
      p.requeuedAt > 0
    ) {
      return 0;
    }
    if (solved && p.nextReviewAt <= nowMs) {
      return 1;
    }
    if (!solved) {
      return 2;
    }
    return 3;
  };

  return puzzles
    .map((puzzle, idx) => ({ puzzle, idx, tier: getTier(puzzle) }))
    .sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.tier === 0) {
        return (b.puzzle.requeuedAt || 0) - (a.puzzle.requeuedAt || 0) || a.idx - b.idx;
      }
      if (a.tier === 1) {
        return (a.puzzle.nextReviewAt || 0) - (b.puzzle.nextReviewAt || 0) || a.idx - b.idx;
      }
      if (a.tier === 3) {
        return (
          (a.puzzle.nextReviewAt || 0) - (b.puzzle.nextReviewAt || 0) ||
          (getPuzzleEffectiveSolvedAt(a.puzzle) || 0) -
            (getPuzzleEffectiveSolvedAt(b.puzzle) || 0) ||
          a.idx - b.idx
        );
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.puzzle);
}

/**
 * Returns solved puzzles ordered from most recently solved to oldest.
 */
export function getSolvedPuzzlesList(
  puzzles: TrainingPuzzle[]
): TrainingPuzzle[] {
  return puzzles
    .filter((p) => isPuzzleMarkedSolved(p))
    .slice()
    .sort((a, b) => {
      const aSolved = getPuzzleEffectiveSolvedAt(a) ?? 0;
      const bSolved = getPuzzleEffectiveSolvedAt(b) ?? 0;
      if (bSolved !== aSolved) return bSolved - aSolved;
      return (b.lastAttemptAt ?? 0) - (a.lastAttemptAt ?? 0);
    });
}

/**
 * Counts puzzles currently pending in the active queue (excluding deferred recently-solved ones).
 */
export function countActivePendingPuzzles(
  puzzles: TrainingPuzzle[],
  nowMs: number = Date.now()
): number {
  return puzzles.filter((p) => !isPuzzleDeferredAfterSolve(p, nowMs)).length;
}

/**
 * Keeps the just-solved puzzle pinned at its current slot until the user navigates away,
 * avoiding an abrupt screen jump immediately upon solving.
 */
export function applyPinnedPuzzlePosition(
  sortedPuzzles: TrainingPuzzle[],
  pinnedPuzzleId: string | null,
  pinnedIndex: number
): TrainingPuzzle[] {
  if (!pinnedPuzzleId || sortedPuzzles.length <= 1) {
    return sortedPuzzles;
  }
  const existingIdx = sortedPuzzles.findIndex((p) => p.id === pinnedPuzzleId);
  if (existingIdx < 0) {
    return sortedPuzzles;
  }
  const clampedTarget = Math.max(
    0,
    Math.min(sortedPuzzles.length - 1, pinnedIndex)
  );
  if (existingIdx === clampedTarget) {
    return sortedPuzzles;
  }
  const copy = sortedPuzzles.slice();
  const [pinned] = copy.splice(existingIdx, 1);
  copy.splice(clampedTarget, 0, pinned);
  return copy;
}

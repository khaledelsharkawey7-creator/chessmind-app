import { Chess, Square } from 'chess.js';
import { PlayerColor, TrainingPuzzle } from '../types/chess';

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

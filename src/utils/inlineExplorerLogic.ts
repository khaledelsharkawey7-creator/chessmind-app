import { Chess, Square } from 'chess.js';
import { ExplorerCandidateLine } from '../types/chess';
import type { BoardArrow } from '../components/ChessBoard';

export interface InlineExplorerStep {
  fen: string;
  san?: string;
  uci?: string;
}

export interface InlineExplorerHistoryState {
  isActive: boolean;
  steps: InlineExplorerStep[];
  stepIndex: number;
}

/**
 * Applies a UCI move (`e2e4`, `a7a8q`) onto `currentFen` and returns the next step,
 * or `null` if the move is illegal or invalid.
 */
export function applyExplorerMove(
  currentFen: string,
  uci: string
): InlineExplorerStep | null {
  const cleanUci = String(uci || '').trim().toLowerCase();
  if (!currentFen || cleanUci.length < 4) return null;
  try {
    const chess = new Chess(currentFen);
    const from = cleanUci.slice(0, 2) as Square;
    const to = cleanUci.slice(2, 4) as Square;
    const promotion =
      cleanUci.length >= 5 ? cleanUci[4].toLowerCase() : undefined;
    const moveObj = chess.move({ from, to, promotion });
    if (!moveObj) return null;
    return {
      fen: chess.fen(),
      san: moveObj.san,
      uci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`,
    };
  } catch {
    return null;
  }
}

export function createExplorerHistory(
  rootFen: string,
  isActive: boolean = false
): InlineExplorerHistoryState {
  return {
    isActive,
    steps: [{ fen: rootFen }],
    stepIndex: 0,
  };
}

export function startExplorerHistoryAt(
  rootFen: string,
  firstMoveUci?: string
): InlineExplorerHistoryState {
  const steps: InlineExplorerStep[] = [{ fen: rootFen }];
  if (firstMoveUci) {
    const moved = applyExplorerMove(rootFen, firstMoveUci);
    if (moved) {
      steps.push(moved);
    }
  }
  return {
    isActive: true,
    steps,
    stepIndex: steps.length - 1,
  };
}

export function pushExplorerMove(
  state: InlineExplorerHistoryState,
  uci: string,
  fallbackRootFen: string
): { nextState: InlineExplorerHistoryState; moved: InlineExplorerStep | null } {
  const targetFen = state.isActive
    ? state.steps[state.stepIndex]?.fen || fallbackRootFen
    : fallbackRootFen;
  const moved = applyExplorerMove(targetFen, uci);
  if (!moved) {
    return { nextState: state, moved: null };
  }

  if (!state.isActive) {
    return {
      nextState: {
        isActive: true,
        steps: [{ fen: targetFen }, moved],
        stepIndex: 1,
      },
      moved,
    };
  }

  const baseSteps =
    state.steps.length > 0 ? state.steps : [{ fen: targetFen }];
  const safeIndex = Math.max(0, Math.min(baseSteps.length - 1, state.stepIndex));
  const nextSteps = baseSteps.slice(0, safeIndex + 1);
  nextSteps.push(moved);
  return {
    nextState: {
      isActive: true,
      steps: nextSteps,
      stepIndex: nextSteps.length - 1,
    },
    moved,
  };
}

export function stepExplorerBack(
  state: InlineExplorerHistoryState
): {
  nextState: InlineExplorerHistoryState;
  didMove: boolean;
  step: InlineExplorerStep | null;
} {
  if (!state.isActive || state.stepIndex <= 0) {
    return { nextState: state, didMove: false, step: null };
  }
  const nextIndex = state.stepIndex - 1;
  return {
    nextState: {
      ...state,
      stepIndex: nextIndex,
    },
    didMove: true,
    step: state.steps[nextIndex] || null,
  };
}

export function stepExplorerForward(
  state: InlineExplorerHistoryState
): {
  nextState: InlineExplorerHistoryState;
  didMove: boolean;
  step: InlineExplorerStep | null;
} {
  if (!state.isActive || state.stepIndex >= state.steps.length - 1) {
    return { nextState: state, didMove: false, step: null };
  }
  const nextIndex = state.stepIndex + 1;
  return {
    nextState: {
      ...state,
      stepIndex: nextIndex,
    },
    didMove: true,
    step: state.steps[nextIndex] || null,
  };
}

export function jumpExplorerToStep(
  state: InlineExplorerHistoryState,
  targetIndex: number
): {
  nextState: InlineExplorerHistoryState;
  didMove: boolean;
  step: InlineExplorerStep | null;
} {
  if (!state.isActive || state.steps.length === 0) {
    return { nextState: state, didMove: false, step: null };
  }
  const clamped = Math.max(0, Math.min(state.steps.length - 1, targetIndex));
  if (clamped === state.stepIndex) {
    return { nextState: state, didMove: false, step: state.steps[clamped] || null };
  }
  return {
    nextState: {
      ...state,
      stepIndex: clamped,
    },
    didMove: true,
    step: state.steps[clamped] || null,
  };
}

export function resetExplorerToRoot(
  state: InlineExplorerHistoryState
): {
  nextState: InlineExplorerHistoryState;
  didMove: boolean;
  step: InlineExplorerStep | null;
} {
  if (!state.isActive || state.stepIndex === 0) {
    return { nextState: state, didMove: false, step: state.steps[0] || null };
  }
  return {
    nextState: {
      ...state,
      stepIndex: 0,
    },
    didMove: true,
    step: state.steps[0] || null,
  };
}

/**
 * Checks whether a move played on the Game Analysis board matches the next move
 * actually played in the game at `currentPly`. If false, the board enters
 * Inline Explorer variation mode.
 */
export function shouldContinueMainLineInGame(
  currentPly: number,
  gameMoves: ReadonlyArray<{ uci: string }>,
  playedUci: string
): boolean {
  if (!playedUci) return false;
  const nextGameMove = gameMoves[currentPly];
  return Boolean(nextGameMove && nextGameMove.uci === playedUci);
}

/**
 * Fallback White-perspective evaluation when MultiPV lines have not yet arrived
 * or the position is checkmate/draw.
 */
export function computeTerminalEvalFallback(fen: string): {
  cp: number;
  mate: number | null;
} {
  try {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) {
      return {
        cp: chess.turn() === 'w' ? -10000 : 10000,
        mate: chess.turn() === 'w' ? -1 : 1,
      };
    }
  } catch {
    // ignore invalid fen
  }
  return { cp: 0, mate: null };
}

/**
 * Converts Stockfish MultiPV=3 candidate lines into non-green board arrows:
 * Rank #1 -> Black (#141414), Rank #2 -> Amber (#B45309), Rank #3 -> Blue (#2563EB).
 */
export function buildCandidateArrowsFromLines(
  candidateLines: ReadonlyArray<ExplorerCandidateLine>
): BoardArrow[] {
  const arrows: BoardArrow[] = [];
  const ordered = [...candidateLines].sort((a, b) => b.multipv - a.multipv);
  for (const line of ordered) {
    if (!line.uci || line.uci.length < 4) continue;
    const from = line.uci.slice(0, 2);
    const to = line.uci.slice(2, 4);
    const color: BoardArrow['color'] =
      line.multipv === 1 ? 'black' : line.multipv === 2 ? 'amber' : 'blue';
    arrows.push({
      from,
      to,
      color,
      rank: line.multipv,
    });
  }
  return arrows;
}

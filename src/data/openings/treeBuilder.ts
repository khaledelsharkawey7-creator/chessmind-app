import { Chess } from 'chess.js';
import {
  BilingualText,
  OpeningCourse,
  OpeningLineMeta,
  OpeningMoveNode,
  OpeningMoveStyle,
} from './types';

export interface OpeningMoveStepSpec {
  /** Standard Algebraic Notation validated strictly by chess.js */
  san: string;
  /** Move style classification */
  style: OpeningMoveStyle;
  /** Concise position-specific bilingual explanation */
  explanation: BilingualText;
  /** Spoiler-free conceptual hint for Quiz Mode (never name square or SAN) */
  quizHint?: BilingualText;
  /** Concise option description shown at user branching points */
  branchChoiceSummary?: BilingualText;
}

export interface OpeningLineSpec {
  lineId: string;
  title: BilingualText;
  whiteSystemLabel: BilingualText;
  blackStyle: OpeningMoveStyle;
  summary: BilingualText;
  moves: readonly OpeningMoveStepSpec[];
}

export interface OpeningCourseSpec {
  id: string;
  eco: string;
  title: BilingualText;
  subtitle: BilingualText;
  userColor: 'white' | 'black';
  coachWelcome: {
    greeting: BilingualText;
    coreIdea: BilingualText;
  };
  trunkMoves?: readonly OpeningMoveStepSpec[];
  lines: readonly OpeningLineSpec[];
}

/**
 * Builds a validated OpeningCourse move tree from compact line specifications.
 * Every move is strictly replayed with `chess.js` to derive canonical UCI/SAN
 * and guarantee zero illegal moves or malformed branches.
 */
export function buildOpeningCourse(spec: OpeningCourseSpec): OpeningCourse {
  let nodeSeq = 0;
  const roots: OpeningMoveNode[] = [];
  const trunk = spec.trunkMoves ?? [];
  const seenLineIds = new Set<string>();

  for (const lineSpec of spec.lines) {
    if (seenLineIds.has(lineSpec.lineId)) {
      throw new Error(
        `Duplicate lineId "${lineSpec.lineId}" in course "${spec.id}"`
      );
    }
    seenLineIds.add(lineSpec.lineId);

    const fullMoves = [...trunk, ...lineSpec.moves];
    if (fullMoves.length === 0) {
      throw new Error(
        `Line "${lineSpec.lineId}" in course "${spec.id}" has no moves`
      );
    }

    const chess = new Chess();
    let currentList = roots;
    let lastNode: OpeningMoveNode | null = null;

    for (let i = 0; i < fullMoves.length; i++) {
      const step = fullMoves[i];
      const ply = i + 1;
      const fenBefore = chess.fen();

      let moved;
      try {
        moved = chess.move(step.san);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(
          `Illegal move "${step.san}" in course "${spec.id}", line "${lineSpec.lineId}", ply ${ply}, FEN "${fenBefore}": ${msg}`
        );
      }

      if (!moved) {
        throw new Error(
          `Illegal move "${step.san}" in course "${spec.id}", line "${lineSpec.lineId}", ply ${ply}, FEN "${fenBefore}"`
        );
      }

      const canonicalUci = `${moved.from}${moved.to}${moved.promotion ?? ''}`.toLowerCase();
      const canonicalSan = moved.san;

      let node = currentList.find((n) => n.uci === canonicalUci);
      if (!node) {
        nodeSeq += 1;
        node = {
          id: `${spec.id}-n${nodeSeq}`,
          uci: canonicalUci,
          san: canonicalSan,
          style: step.style,
          explanation: step.explanation,
          ...(step.branchChoiceSummary
            ? { branchChoiceSummary: step.branchChoiceSummary }
            : {}),
          ...(step.quizHint ? { quizHint: step.quizHint } : {}),
          children: [],
        };
        currentList.push(node);
      } else {
        // Fill optional metadata if an earlier shared-prefix line omitted it
        if (!node.branchChoiceSummary && step.branchChoiceSummary) {
          node.branchChoiceSummary = step.branchChoiceSummary;
        }
        if (!node.quizHint && step.quizHint) {
          node.quizHint = step.quizHint;
        }
      }

      lastNode = node;
      if (!node.children) {
        node.children = [];
      }
      currentList = node.children;
    }

    if (!lastNode) {
      throw new Error(
        `Internal error: no leaf node created for line "${lineSpec.lineId}" in course "${spec.id}"`
      );
    }

    if (lastNode.lineMeta) {
      throw new Error(
        `Line collision on node "${lastNode.id}" in course "${spec.id}": "${lastNode.lineMeta.lineId}" and "${lineSpec.lineId}" terminate at the same move sequence`
      );
    }

    const meta: OpeningLineMeta = {
      lineId: lineSpec.lineId,
      title: lineSpec.title,
      whiteSystemLabel: lineSpec.whiteSystemLabel,
      blackStyle: lineSpec.blackStyle,
      summary: lineSpec.summary,
    };
    lastNode.lineMeta = meta;
  }

  // Strip empty children arrays on leaves so tree shape matches Closed Sicilian
  function pruneEmptyChildren(nodes: OpeningMoveNode[]): void {
    for (const node of nodes) {
      if (node.children && node.children.length > 0) {
        pruneEmptyChildren(node.children);
      } else {
        delete node.children;
      }
    }
  }
  pruneEmptyChildren(roots);

  return {
    id: spec.id,
    eco: spec.eco,
    title: spec.title,
    subtitle: spec.subtitle,
    userColor: spec.userColor,
    coachWelcome: spec.coachWelcome,
    roots,
  };
}

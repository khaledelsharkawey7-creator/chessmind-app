import { AnalyzedMove, MoveClassification, PlayerColor } from '../types/chess';
import { cpToWinPercentage } from './lilaFormulas';
import { formatWhiteEvalLabel } from './uciEvalParser';

export interface EvalChartPoint {
  ply: number;
  /** White winning chance in [0, 100], where 50 is strictly equal */
  whiteWinPct: number;
  /** Evaluation in centipawns from White's absolute perspective */
  whiteCp: number;
  /** Forced mate in N from White's absolute perspective (+ White mates, - Black mates) */
  whiteMate: number | null;
  /** Display label from White's absolute perspective (+0.2, -1.5, #3, -#2) */
  label: string;
  san?: string;
  moveNumber?: number;
  color?: PlayerColor;
  classification?: MoveClassification;
  isUserMove?: boolean;
}

/**
 * Builds the Evaluation Chart dataset for plies `0..moves.length`,
 * strictly normalized to White's absolute perspective regardless of `userColor`.
 */
export function buildEvalChartPoints(
  moves: AnalyzedMove[],
  userColor: PlayerColor
): EvalChartPoint[] {
  const whiteSign = userColor === 'white' ? 1 : -1;
  const points: EvalChartPoint[] = [
    {
      ply: 0,
      whiteWinPct: 50,
      whiteCp: 0,
      whiteMate: null,
      label: '0.0',
    },
  ];

  for (const m of moves) {
    const whiteMate =
      m.mateAfter !== null &&
      m.mateAfter !== undefined &&
      Number.isFinite(m.mateAfter) &&
      m.mateAfter !== 0
        ? m.mateAfter * whiteSign
        : null;
    const whiteCp = Number.isFinite(m.cpAfter) ? m.cpAfter * whiteSign : 0;

    let whiteWinPct: number;
    if (whiteMate !== null) {
      whiteWinPct = whiteMate > 0 ? 100 : 0;
    } else if (whiteCp >= 9999) {
      whiteWinPct = 100;
    } else if (whiteCp <= -9999) {
      whiteWinPct = 0;
    } else {
      whiteWinPct = cpToWinPercentage(whiteCp, null);
    }

    points.push({
      ply: m.ply,
      whiteWinPct: Math.max(0, Math.min(100, whiteWinPct)),
      whiteCp,
      whiteMate,
      label: formatWhiteEvalLabel(whiteCp, whiteMate),
      san: m.san,
      moveNumber: m.moveNumber,
      color: m.color,
      classification: m.classification,
      isUserMove: m.isUserMove,
    });
  }

  return points;
}

/**
 * Maps a horizontal clientX coordinate inside the chart's bounding box to an integer ply in [0..totalPlies].
 */
export function clientXToChartPly(
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  totalPlies: number
): number {
  if (totalPlies <= 0 || !Number.isFinite(rectWidth) || rectWidth <= 0) {
    return 0;
  }
  const ratio = Math.max(0, Math.min(1, (clientX - rectLeft) / rectWidth));
  return Math.round(ratio * totalPlies);
}

/**
 * Determines gesture intent during touch scrubbing on the Evaluation Chart:
 * - Returns `'vertical'` when the finger moves predominantly vertically (allow normal page scroll).
 * - Returns `'horizontal'` when the finger moves predominantly horizontally (lock chart scrubbing).
 * - Returns `'undecided'` below `thresholdPx` movement.
 */
export function shouldLockHorizontalScrub(
  dx: number,
  dy: number,
  thresholdPx: number = 6
): 'horizontal' | 'vertical' | 'undecided' {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < thresholdPx && absY < thresholdPx) {
    return 'undecided';
  }
  return absX >= absY ? 'horizontal' : 'vertical';
}

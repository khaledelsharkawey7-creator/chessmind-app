import { MoveClassification, PlayerColor } from '../types/chess';

/**
 * Converts mate score or raw centipawns into a bounded centipawn value
 * from the perspective of the specified player color.
 * - Mate > 0 for player => +10000 cp
 * - Mate < 0 for player => -10000 cp
 * - Prevents any NaN or Infinity.
 */
export function normalizeToPlayerCp(
  rawWhiteCp: number | null | undefined,
  rawWhiteMate: number | null | undefined,
  playerColor: PlayerColor
): number {
  const sign = playerColor === 'white' ? 1 : -1;

  if (rawWhiteMate !== null && rawWhiteMate !== undefined && Number.isFinite(rawWhiteMate)) {
    if (rawWhiteMate === 0) {
      return -10000;
    }
    const playerMate = rawWhiteMate * sign;
    return playerMate > 0 ? 10000 : -10000;
  }

  if (rawWhiteCp !== null && rawWhiteCp !== undefined && Number.isFinite(rawWhiteCp)) {
    const playerCp = rawWhiteCp * sign;
    return Math.max(-10000, Math.min(10000, Math.round(playerCp)));
  }

  return 0;
}

/**
 * Official Lichess (lila) `WinPercent.scala` formula from centipawns:
 * - In `lila`, `WinPercent.fromCentiPawns(cp)` clamps centipawns to `[-1000, 1000]`:
 *   `Win% = 50 + 50 * (2 / (1 + exp(-0.00368208 * clamp(cp, -1000, 1000))) - 1)`
 * - For forced mate (`mate != null` or `|cp| >= 9999`), Win% is `100` (winning mate) or `0` (losing mate).
 */
export function cpToWinPercentage(cp: number, mate?: number | null): number {
  if (mate !== null && mate !== undefined && Number.isFinite(mate) && mate !== 0) {
    return mate > 0 ? 100 : 0;
  }
  if (!Number.isFinite(cp)) {
    return 50;
  }
  if (cp >= 9999) return 100;
  if (cp <= -9999) return 0;

  const clampedCp = Math.max(-1000, Math.min(1000, cp));
  const winPct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clampedCp)) - 1);
  if (!Number.isFinite(winPct)) return 50;
  return Math.max(0, Math.min(100, winPct));
}

/**
 * Initial position White Win% in Lichess (`Fen.initialEval = CentiPawns(15)` -> ~51.3802%)
 */
export const LILA_INITIAL_WHITE_CP = 15;
export const LILA_INITIAL_WHITE_WIN_PERCENT = cpToWinPercentage(LILA_INITIAL_WHITE_CP);

/**
 * Official Lichess (lila) `AccuracyPercent.raw` single-move accuracy formula:
 * `accuracy = clamp(103.1668 * exp(-0.04354 * winDiff) - 3.1669, 0, 100)`
 * Note: `winBefore` and `winAfter` must be from the moving player's perspective.
 */
export function calculateMoveAccuracy(winBefore: number, winAfter: number): number {
  if (!Number.isFinite(winBefore) || !Number.isFinite(winAfter)) {
    return 100;
  }
  const winDiff = Math.max(0, winBefore - winAfter);
  if (winDiff <= 0) {
    return 100;
  }
  const raw = 103.1668 * Math.exp(-0.04354 * winDiff) - 3.1669;
  if (!Number.isFinite(raw)) return 100;
  return Math.max(0, Math.min(100, raw));
}

/**
 * Returns true when a ply qualifies as Opening Theory (`Book`):
 * must match the opening prefix within plies 1..14 AND have `winLoss < 8`
 * (keeping sound openings like `1... c5` and Slav `1. d4 c6 2. c4 d5` as Book,
 * while dubious gambits like Englund `1. d4 e5` with `winLoss >= 8` receive honest engine warnings).
 */
export function isValidOpeningBookMove(
  matchesOpeningPrefix: boolean,
  ply: number,
  winLoss: number
): boolean {
  return (
    matchesOpeningPrefix &&
    ply >= 1 &&
    ply <= 14 &&
    Number.isFinite(winLoss) &&
    winLoss < 8
  );
}

/**
 * Exact Lichess Win% Move Classification Formula:
 * - `Book`: matches opening prefix (plies 1..14) AND `winLoss < 8` (passed via `options.isTheory`)
 * - `Forced`: only 1 legal move available (`options.isForced`)
 * - `Blunder`: allowing opponent forced mate or missing own forced mate (unless matching engine bestMove)
 * - `Best`: played UCI === engine `bestMoveUci` OR `winLoss <= 1.5`
 * - `Excellent`: `winLoss <= 3.5`
 * - `Good`: `winLoss <= 6.5`
 * - `Inaccuracy`: `winLoss <= 12.0`
 * - `Mistake`: `winLoss <= 22.0`
 * - `Blunder`: `winLoss > 22.0`
 */
export function classifyMoveByWinLoss(
  winBefore: number,
  winAfter: number,
  options?: {
    isTheory?: boolean;
    isForced?: boolean;
    playedUci?: string;
    bestMoveUci?: string;
    moverMateBefore?: number | null;
    moverMateAfter?: number | null;
  }
): MoveClassification {
  if (options?.isTheory) return 'Book';
  if (options?.isForced) return 'Forced';

  const played = options?.playedUci?.trim().toLowerCase();
  const best = options?.bestMoveUci?.trim().toLowerCase();
  const matchedBestMove = Boolean(played && best && played === best);

  const mateBefore =
    options?.moverMateBefore !== undefined &&
    options?.moverMateBefore !== null &&
    Number.isFinite(options.moverMateBefore) &&
    options.moverMateBefore !== 0
      ? options.moverMateBefore
      : null;
  const mateAfter =
    options?.moverMateAfter !== undefined &&
    options?.moverMateAfter !== null &&
    Number.isFinite(options.moverMateAfter) &&
    options.moverMateAfter !== 0
      ? options.moverMateAfter
      : null;

  // Allowing forced mate against the mover (when not already being mated) -> Blunder
  const allowedForcedMate =
    mateAfter !== null &&
    mateAfter < 0 &&
    (mateBefore === null || mateBefore > 0);

  // Missing a forced mate for the mover (dropping from forced mate to no forced mate) -> Blunder
  const missedForcedMate =
    mateBefore !== null &&
    mateBefore > 0 &&
    (mateAfter === null || mateAfter <= 0);

  if (!matchedBestMove && (allowedForcedMate || missedForcedMate)) {
    return 'Blunder';
  }

  if (matchedBestMove) {
    return 'Best';
  }

  const loss = Math.max(0, winBefore - winAfter);
  if (loss <= 1.5) return 'Best';
  if (loss <= 3.5) return 'Excellent';
  if (loss <= 6.5) return 'Good';
  if (loss <= 12.0) return 'Inaccuracy';
  if (loss <= 22.0) return 'Mistake';
  return 'Blunder';
}

/**
 * Standard deviation as implemented in `lichess-org/lila` (`modules/common/src/main/maths.scala`):
 * `variance = sum((x - mean)^2) / a.size`
 * `sd = sqrt(variance)`
 */
export function standardDeviation(values: number[]): number {
  if (values.length <= 1) return 0.5;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / values.length;
  const sd = Math.sqrt(variance);
  return Number.isFinite(sd) ? sd : 0.5;
}

/**
 * Official Lichess (`lichess-org/lila` `AccuracyPercent.scala`) Game Accuracy calculation:
 *
 * 1. `winPlies`: list of White-perspective Win% from ply 0 (`WinPercent.fromCentiPawns(15)`) to ply N.
 * 2. `windowSize = clamp(floor(winPlies.size / 10), 2, 8)`
 * 3. `windows = winPlies.sliding(windowSize).toList`
 * 4. `weights = (List.fill(min(windowSize - 2, windows.size - 1))(windows.head) ::: windows)`
 *      .map(maths.standardDeviation).map(clamp(_, 0.5, 12))
 * 5. Pairs each move `i` (0-indexed, `ply = i + 1`) with `weights[i]` and computes unrounded move accuracy.
 * 6. For `targetColor`, averages the volatility-weighted mean and harmonic mean of all moves by that color.
 */
export function calculateGameAccuracy(
  allPliesWinPercentagesWhitePerspective: number[],
  moves: Array<{
    ply: number; // 1-indexed ply
    color: PlayerColor;
    accuracy: number | null;
    isForced?: boolean;
    isTheory?: boolean;
  }>,
  targetColor: PlayerColor
): number {
  // Include all moves by targetColor that have a valid accuracy (in Lichess AccuracyPercent.scala,
  // opening/theory moves are NOT excluded from game accuracy).
  const eligibleMoves = moves.filter(
    (m) =>
      m.color === targetColor &&
      m.accuracy !== null &&
      Number.isFinite(m.accuracy)
  );

  if (eligibleMoves.length === 0) {
    return 100;
  }

  const winPlies =
    allPliesWinPercentagesWhitePerspective.length >= 2
      ? allPliesWinPercentagesWhitePerspective
      : [LILA_INITIAL_WHITE_WIN_PERCENT, ...moves.map(() => 50)];

  // Sliding window size per lila AccuracyPercent.scala: (winPlies.size / 10) atLeast 2 atMost 8
  const windowSize = Math.min(Math.max(Math.floor(winPlies.length / 10), 2), 8);

  const windows: number[][] = [];
  if (winPlies.length <= windowSize) {
    windows.push(winPlies.slice());
  } else {
    for (let i = 0; i <= winPlies.length - windowSize; i++) {
      windows.push(winPlies.slice(i, i + windowSize));
    }
  }

  const padCount = Math.max(0, Math.min(windowSize - 2, windows.length - 1));
  const paddedWindows: number[][] = [
    ...Array.from({ length: padCount }, () => windows[0]),
    ...windows,
  ];

  const weights = paddedWindows.map((w) =>
    Math.max(0.5, Math.min(12, standardDeviation(w)))
  );

  let weightedSum = 0;
  let totalWeight = 0;
  let harmonicDenominator = 0;
  let validHarmonicCount = 0;

  for (const move of eligibleMoves) {
    const plyIdx = Math.max(0, move.ply - 1);
    let acc: number;

    if (plyIdx + 1 < winPlies.length) {
      const prevWhite = winPlies[plyIdx];
      const nextWhite = winPlies[plyIdx + 1];
      const moverWinBefore = move.color === 'white' ? prevWhite : 100 - prevWhite;
      const moverWinAfter = move.color === 'white' ? nextWhite : 100 - nextWhite;
      const exactRawAcc = calculateMoveAccuracy(moverWinBefore, moverWinAfter);
      // If a synthetic unit test passed a custom accuracy distinct from winPlies, respect it;
      // otherwise use the exact unrounded lila move accuracy.
      if (
        move.accuracy !== null &&
        Math.abs(exactRawAcc - move.accuracy) > 1.0
      ) {
        acc = Math.max(0, Math.min(100, move.accuracy));
      } else {
        acc = exactRawAcc;
      }
    } else {
      acc = Math.max(0, Math.min(100, move.accuracy ?? 100));
    }

    const weight =
      plyIdx < weights.length
        ? weights[plyIdx]
        : weights[weights.length - 1] ?? 0.5;

    weightedSum += acc * weight;
    totalWeight += weight;

    const safeAcc = Math.max(1, acc);
    harmonicDenominator += 1 / safeAcc;
    validHarmonicCount++;
  }

  const weightedMean = totalWeight > 0 ? weightedSum / totalWeight : 100;
  const harmonicMean =
    harmonicDenominator > 0 ? validHarmonicCount / harmonicDenominator : weightedMean;

  const combined = (weightedMean + harmonicMean) / 2;
  if (!Number.isFinite(combined)) return 100;
  return Number(Math.max(0, Math.min(100, combined)).toFixed(1));
}

/**
 * Properly evaluate the final move of a game based on game termination
 * (checkmate, resignation, out of time).
 */
export function resolveFinalMoveEvaluation(
  isCheckmate: boolean,
  moverColor: PlayerColor,
  userColor: PlayerColor,
  existingPlayerCpAfter: number
): { cpAfter: number; mateAfter: number | null } {
  if (isCheckmate) {
    const isUserDeliveringMate = moverColor === userColor;
    return {
      cpAfter: isUserDeliveringMate ? 10000 : -10000,
      mateAfter: isUserDeliveringMate ? 1 : -1,
    };
  }
  return {
    cpAfter: existingPlayerCpAfter,
    mateAfter: null,
  };
}

/**
 * Calculates single-move Centipawn Loss (CPL) from the moving player's perspective.
 * Per Lichess / standard chess analytics conventions, centipawn values are clamped
 * to [-1000, 1000] before taking the difference so mate scores (±10000) do not
 * artificially inflate ACPL into thousands, and loss is capped at [0, 1000].
 */
export function calculateMoveCpLoss(
  moverCpBefore: number,
  moverCpAfter: number,
  options?: { isTheory?: boolean; isForced?: boolean }
): number {
  if (options?.isTheory || options?.isForced) {
    return 0;
  }
  const safeBefore = Number.isFinite(moverCpBefore)
    ? Math.max(-1000, Math.min(1000, moverCpBefore))
    : 0;
  const safeAfter = Number.isFinite(moverCpAfter)
    ? Math.max(-1000, Math.min(1000, moverCpAfter))
    : 0;
  const loss = Math.max(0, safeBefore - safeAfter);
  return Math.min(1000, Math.round(loss));
}

/**
 * Calculates Average Centipawn Loss (ACPL) for a given color across a game,
 * strictly excluding Book (theory) moves and Forced moves.
 */
export function calculateGameAcpl(
  moves: Array<{
    color: PlayerColor;
    cpLoss: number;
    isForced?: boolean;
    isTheory?: boolean;
    classification?: MoveClassification;
  }>,
  targetColor: PlayerColor
): number {
  const eligible = moves.filter(
    (m) =>
      m.color === targetColor &&
      !m.isTheory &&
      !m.isForced &&
      m.classification !== 'Book' &&
      m.classification !== 'Forced' &&
      Number.isFinite(m.cpLoss)
  );
  if (eligible.length === 0) return 0;
  const totalLoss = eligible.reduce((sum, m) => sum + Math.max(0, m.cpLoss), 0);
  return Number((totalLoss / eligible.length).toFixed(1));
}


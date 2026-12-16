import { Chess } from 'chess.js';
import { AppLanguage, MoveClassification } from '../types/chess';

export type GreatMoveSpecialKind = 'sacrifice' | 'mate';

/** Minimum win-probability gap (percentage points) over the 2nd-best move to earn `Great Move (!)` */
export const GREAT_MOVE_MIN_WIN_GAP = 18;

/** If even the 2nd-best move already has >= 90% win probability, the game is already decided */
export const GREAT_MOVE_MAX_SECOND_BEST_WIN = 90;

/** Maximum acceptable win-probability loss vs best move (when playedUci differs due to minor depth noise) */
export const GREAT_MOVE_MAX_WIN_LOSS = 1.5;

/** Minimum best-move win probability so we don't award Great Move in completely hopeless lost positions */
export const GREAT_MOVE_MIN_BEST_WIN = 25;

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export interface GreatMoveSpecialCopy {
  ar: string;
  en: string;
}

export const GREAT_MOVE_SPECIAL_LABELS: Record<GreatMoveSpecialKind, GreatMoveSpecialCopy> = {
  sacrifice: {
    ar: 'تضحية حاسمة!',
    en: 'Decisive sacrifice!',
  },
  mate: {
    ar: 'ضربة قاضية — النقلة الوحيدة!',
    en: 'Knockout — the only move!',
  },
};

export function getGreatMoveSpecialLabel(
  kind: GreatMoveSpecialKind | null | undefined,
  language: AppLanguage
): string | null {
  if (!kind) return null;
  const entry = GREAT_MOVE_SPECIAL_LABELS[kind];
  if (!entry) return null;
  return language === 'ar' ? entry.ar : entry.en;
}

/**
 * Counts legal moves directly via chess.js on the position before the move.
 * Returns null if the FEN is invalid.
 */
export function getLegalMoveCountFromFen(fenBefore: string): number | null {
  if (!fenBefore) return null;
  try {
    const chess = new Chess(fenBefore);
    return chess.moves().length;
  } catch {
    return null;
  }
}

/**
 * Checks whether a move is an obvious recapture on the exact square `X` the opponent
 * just captured on (e.g., trading queens `Qxd5 Qxd5`, recapturing a rook `Rxe8 Rxe8`,
 * or recapturing a minor piece `Bxc6 bxc6` with an equal or lower-value piece).
 */
export function isTrivialEqualRecapture(params: {
  fenBefore: string;
  playedUci: string;
  prevMoveUci?: string | null;
  prevMoveWasCapture?: boolean;
}): boolean {
  const { fenBefore, playedUci, prevMoveUci, prevMoveWasCapture } = params;
  if (!playedUci || playedUci.length < 4) return false;
  if (!prevMoveUci || prevMoveUci.length < 4) return false;

  const fromSq = playedUci.slice(0, 2).toLowerCase();
  const toSq = playedUci.slice(2, 4).toLowerCase();
  const promotion = playedUci.length >= 5 ? playedUci[4].toLowerCase() : undefined;
  const prevToSq = prevMoveUci.slice(2, 4).toLowerCase();

  // Must recapture on the exact square X the opponent just captured on
  if (toSq !== prevToSq) return false;
  if (prevMoveWasCapture === false) return false;

  try {
    const chess = new Chess(fenBefore);
    const played = chess.move({ from: fromSq, to: toSq, promotion });
    if (!played || !played.captured) return false;

    // Never treat a checkmating recapture as trivial
    if (chess.isCheckmate()) return false;

    const movedVal = PIECE_VALUES[played.piece] ?? 0;
    const capturedVal = PIECE_VALUES[played.captured] ?? 0;

    // Equal or lower-value piece recapturing on the exact trade square X (e.g. QxQ, RxR, NxB, pxN, KxR)
    // is ALWAYS an obvious recapture — never Great Move.
    if (movedVal <= capturedVal) {
      return true;
    }

    // If a heavier piece recaptures (e.g., Queen recapturing a Knight on d5 after Nxd5),
    // it is still trivial UNLESS the opponent can immediately capture our heavier piece for a material gain.
    const opponentCapturesOnTo = chess
      .moves({ verbose: true })
      .filter((m) => m.to === toSq && Boolean(m.captured));

    if (opponentCapturesOnTo.length === 0) {
      return true;
    }

    // Check if any opponent recapture wins material immediately (e.g. a genuine sacrificial recapture)
    for (const oppCap of opponentCapturesOnTo) {
      const oppAttackerVal = PIECE_VALUES[oppCap.piece] ?? 0;
      const afterOpp = new Chess(chess.fen());
      const applied = afterOpp.move({
        from: oppCap.from,
        to: oppCap.to,
        promotion: oppCap.promotion,
      });
      if (!applied) continue;

      const ourRecaptures = afterOpp
        .moves({ verbose: true })
        .filter((m) => m.to === toSq && Boolean(m.captured));

      if (ourRecaptures.length === 0) {
        if (movedVal - capturedVal >= 2) {
          return false;
        }
      } else if (movedVal - capturedVal - oppAttackerVal >= 2) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Determines whether an alternative blocking/capturing move while in check is suicidal
 * on its destination square:
 * - Any other legal King move is ALWAYS treated as non-suicidal.
 * - A blocking/capturing move is suicidal if the opponent can immediately legally capture
 *   the moved piece on its destination square AND any of the following holds:
 *   (a) Opponent can capture with a lower-value piece (P=1, N/B=3, R=5, Q=9), OR
 *   (b) The moved piece is undefended on the destination square (`defenders === 0`), OR
 *   (c) The destination square has strictly more opponent attackers than friendly defenders
 *       (`attackers > defenders`).
 */
function isCheckBlockAlternativeSuicidal(
  fenBefore: string,
  moverColor: 'w' | 'b',
  altMove: { from: string; to: string; promotion?: string; piece: string }
): boolean {
  // Any other legal King move counts as non-suicidal
  if (altMove.piece === 'k') {
    return false;
  }

  try {
    const afterAlt = new Chess(fenBefore);
    const applied = afterAlt.move({
      from: altMove.from,
      to: altMove.to,
      promotion: altMove.promotion,
    });
    if (!applied) return true;
    if (afterAlt.isCheckmate()) return false;

    const destSq = applied.to;
    const oppColor: 'w' | 'b' = moverColor === 'w' ? 'b' : 'w';

    // Must be immediately legally capturable by the opponent on the destination square
    const oppCapturesOnDest = afterAlt
      .moves({ verbose: true })
      .filter((m) => m.to === destSq && Boolean(m.captured));

    if (oppCapturesOnDest.length === 0) {
      return false;
    }

    const movedPiece = applied.promotion || applied.piece;
    const movedVal = PIECE_VALUES[movedPiece] ?? 0;

    // (a) Capturable by a lower-value piece (P=1, N/B=3, R=5, Q=9)
    const capturableByLowerValue = oppCapturesOnDest.some(
      (cap) => cap.piece !== 'k' && (PIECE_VALUES[cap.piece] ?? 0) < movedVal
    );
    if (capturableByLowerValue) {
      return true;
    }

    // (b) Undefended on the destination square (defenders === 0)
    const defenders = afterAlt.attackers(destSq, moverColor).length;
    if (defenders === 0) {
      return true;
    }

    // (c) Strictly more opponent attackers than friendly defenders (attackers > defenders)
    const attackers = afterAlt.attackers(destSq, oppColor).length;
    if (attackers > defenders) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Excludes trivial / functionally forced check escapes (regardless of total legal move count):
 * - If `legalMoves.length <= 1`, the move is strictly forced -> returns `true`.
 * - Whenever the side to move is in check AND the played move is a King move:
 *   Inspect all other legal moves and count how many are "non-suicidal" (any other legal
 *   King move, or any blocking/capturing move that does not immediately hang material via
 *   lower-value capture, zero defenders, or attackers > defenders).
 *   If 0 non-suicidal alternatives exist, the King escape is functionally forced -> returns `true`
 *   so it is NEVER classified as `Great Move (!)` (stays `Best`).
 */
export function isTrivialCheckEscape(params: {
  fenBefore: string;
  playedUci: string;
}): boolean {
  const { fenBefore, playedUci } = params;
  if (!fenBefore || !playedUci || playedUci.length < 4) return false;

  try {
    const chess = new Chess(fenBefore);
    if (!chess.inCheck()) return false;

    const legalMoves = chess.moves({ verbose: true });
    if (legalMoves.length <= 1) return true;

    const normalizedPlayed = playedUci.trim().toLowerCase();
    const playedMove = legalMoves.find(
      (m) => `${m.from}${m.to}${m.promotion || ''}`.toLowerCase() === normalizedPlayed
    );

    // Smarter suicidal-block rule applies specifically when the played move is a King move
    if (!playedMove || playedMove.piece !== 'k') {
      return false;
    }

    const moverColor = chess.turn();
    let nonSuicidalAlternatives = 0;

    for (const alt of legalMoves) {
      const altUci = `${alt.from}${alt.to}${alt.promotion || ''}`.toLowerCase();
      if (altUci === normalizedPlayed) continue;

      if (!isCheckBlockAlternativeSuicidal(fenBefore, moverColor, alt)) {
        nonSuicidalAlternatives += 1;
        break;
      }
    }

    return nonSuicidalAlternatives === 0;
  } catch {
    return false;
  }
}

/**
 * Fast Pass-1 filter determining whether a ply warrants a lightweight Pass-2 `MultiPV=2` check.
 * Strictly limits Pass-2 to non-book, non-forced, non-trivial-recapture, non-trivial-check-escape
 * `'Best'` moves so game analysis stays fast on low-spec laptops and avoids false positives.
 */
export function isGreatMovePass2Candidate(params: {
  pass1Classification: MoveClassification;
  isTheory: boolean;
  isForced: boolean;
  legalMoveCountBefore: number;
  fenBefore: string;
  playedUci: string;
  prevMoveUci?: string | null;
  prevMoveWasCapture?: boolean;
}): boolean {
  if (params.isTheory || params.isForced) return false;
  if (params.legalMoveCountBefore <= 1) return false;
  const verifiedLegalCount = getLegalMoveCountFromFen(params.fenBefore);
  if (verifiedLegalCount !== null && verifiedLegalCount <= 1) return false;

  if (params.pass1Classification !== 'Best' && params.pass1Classification !== 'Great') {
    return false;
  }
  if (
    isTrivialEqualRecapture({
      fenBefore: params.fenBefore,
      playedUci: params.playedUci,
      prevMoveUci: params.prevMoveUci,
      prevMoveWasCapture: params.prevMoveWasCapture,
    })
  ) {
    return false;
  }
  if (
    isTrivialCheckEscape({
      fenBefore: params.fenBefore,
      playedUci: params.playedUci,
    })
  ) {
    return false;
  }
  return true;
}

export interface GreatMoveQualificationInput {
  isTheory: boolean;
  isForced: boolean;
  legalMoveCountBefore: number;
  isTrivialRecapture: boolean;
  isTrivialCheckEscape?: boolean;
  fenBefore?: string;
  playedUci: string;
  bestMoveUci?: string;
  secondBestMoveUci?: string;
  winLoss: number;
  moverWinBest: number;
  moverWinSecondBest: number | null | undefined;
}

export interface GreatMoveQualificationResult {
  isGreat: boolean;
  winGap: number | null;
}

/**
 * Evaluates whether a move qualifies for `Great Move (!)` using the two-pass `MultiPV=2` gap:
 * 1. Outside book, not forced (`legalMoves.length > 1` verified via chess.js), not an obvious recapture,
 *    and not a trivial check escape with only 1 safe legal move.
 * 2. Requires a real, distinct 2nd PV move (`secondBestMoveUci`) returned by Stockfish `MultiPV=2`
 *    (never treats a missing 2nd PV line as a losing alternative).
 * 3. Matches engine best move (or near-zero win-probability loss <= 1.5%) and is NOT the 2nd-best move.
 * 4. Major win-probability gap (`>= 18%`) between the best move and the 2nd-best move.
 * 5. Position is NOT already completely won even with the 2nd-best move (`secondBestWinPct < 90%`).
 * 6. Best move keeps real winning or fighting chances (`moverWinBest >= 25%`).
 */
export function evaluateGreatMoveQualification(
  input: GreatMoveQualificationInput
): GreatMoveQualificationResult {
  if (
    input.isTheory ||
    input.isForced ||
    input.isTrivialRecapture ||
    input.isTrivialCheckEscape
  ) {
    return { isGreat: false, winGap: null };
  }
  if (input.legalMoveCountBefore <= 1) {
    return { isGreat: false, winGap: null };
  }

  const played = input.playedUci.trim().toLowerCase();
  const best = input.bestMoveUci?.trim().toLowerCase();
  const secondBest = input.secondBestMoveUci?.trim().toLowerCase();

  // Strictly verify legalMoves.length > 1 and trivial check escape via chess.js when fenBefore is provided
  if (input.fenBefore) {
    const verifiedLegalCount = getLegalMoveCountFromFen(input.fenBefore);
    if (verifiedLegalCount !== null && verifiedLegalCount <= 1) {
      return { isGreat: false, winGap: null };
    }
    if (isTrivialCheckEscape({ fenBefore: input.fenBefore, playedUci: played })) {
      return { isGreat: false, winGap: null };
    }
  }

  // Strictly require an actual valid, distinct 2nd PV move from MultiPV=2
  if (!secondBest || secondBest.length < 4) {
    return { isGreat: false, winGap: null };
  }
  if (best && secondBest === best) {
    return { isGreat: false, winGap: null };
  }
  if (played === secondBest) {
    return { isGreat: false, winGap: null };
  }

  const matchedBestMove = Boolean(played && best && played === best);
  const safeWinLoss = Number.isFinite(input.winLoss) ? Math.max(0, input.winLoss) : 99;

  if (!matchedBestMove && safeWinLoss > GREAT_MOVE_MAX_WIN_LOSS) {
    return { isGreat: false, winGap: null };
  }

  if (
    input.moverWinSecondBest === null ||
    input.moverWinSecondBest === undefined ||
    !Number.isFinite(input.moverWinSecondBest) ||
    !Number.isFinite(input.moverWinBest)
  ) {
    return { isGreat: false, winGap: null };
  }

  const winGap = Number((input.moverWinBest - input.moverWinSecondBest).toFixed(1));

  if (input.moverWinSecondBest >= GREAT_MOVE_MAX_SECOND_BEST_WIN) {
    return { isGreat: false, winGap };
  }

  if (input.moverWinBest < GREAT_MOVE_MIN_BEST_WIN) {
    return { isGreat: false, winGap };
  }

  if (winGap < GREAT_MOVE_MIN_WIN_GAP) {
    return { isGreat: false, winGap };
  }

  return { isGreat: true, winGap };
}

/**
 * Lightweight Special Moment check running STRICTLY on moves that already qualified as `Great Move (!)`:
 * 1. `'sacrifice'`: The moved piece (knight, bishop, rook, or queen — NOT pawn or king) lands on a square
 *    where the opponent can legally capture it for an immediate net material gain (>= 2 points).
 * 2. `'mate'`: The move delivers checkmate or initiates a forced checkmate sequence for the mover.
 */
export function detectGreatMoveSpecialMoment(params: {
  fenBefore: string;
  fenAfter: string;
  playedUci: string;
  moverMateAfter?: number | null;
}): GreatMoveSpecialKind | null {
  const { fenBefore, fenAfter, playedUci, moverMateAfter } = params;
  if (!playedUci || playedUci.length < 4) return null;

  const fromSq = playedUci.slice(0, 2);
  const toSq = playedUci.slice(2, 4);
  const promotion = playedUci.length >= 5 ? playedUci[4] : undefined;

  let movedPieceType: string | null = null;
  let capturedPieceType: string | undefined = undefined;

  try {
    const chessBefore = new Chess(fenBefore);
    const played = chessBefore.move({ from: fromSq, to: toSq, promotion });
    if (!played) return null;
    movedPieceType = played.piece;
    capturedPieceType = played.captured;
  } catch {
    return null;
  }

  let chessAfter: Chess;
  try {
    chessAfter = new Chess(fenAfter);
  } catch {
    return null;
  }

  // Check 1: Minor or Major piece (n, b, r, q — strictly NOT pawn or king) landing where
  // the opponent can legally capture it for an immediate material gain
  const isSacrificeEligiblePiece =
    movedPieceType === 'n' ||
    movedPieceType === 'b' ||
    movedPieceType === 'r' ||
    movedPieceType === 'q';

  if (isSacrificeEligiblePiece && !chessAfter.isCheckmate()) {
    const movedVal = PIECE_VALUES[movedPieceType] ?? 0;
    const capturedVal = capturedPieceType ? (PIECE_VALUES[capturedPieceType] ?? 0) : 0;
    const immediateExposure = movedVal - capturedVal;

    if (immediateExposure >= 2) {
      const oppCapturesOnTo = chessAfter
        .moves({ verbose: true })
        .filter((m) => m.to === toSq && Boolean(m.captured));

      for (const oppCap of oppCapturesOnTo) {
        const oppAttackerVal = PIECE_VALUES[oppCap.piece] ?? 0;
        const afterOpp = new Chess(fenAfter);
        const applied = afterOpp.move({
          from: oppCap.from,
          to: oppCap.to,
          promotion: oppCap.promotion,
        });
        if (!applied) continue;

        const ourRecaptures = afterOpp
          .moves({ verbose: true })
          .filter((m) => m.to === toSq && Boolean(m.captured));

        if (ourRecaptures.length === 0) {
          // Undefended landing square (or King captures, which can't be recaptured): opponent wins >= 2 immediately
          return 'sacrifice';
        }

        // Defended landing square, but opponent captures with a cheaper piece for immediate net material gain >= 2
        if (oppAttackerVal > 0 && immediateExposure - oppAttackerVal >= 2) {
          return 'sacrifice';
        }
      }
    }
  }

  // Check 2: Move delivers checkmate or initiates a forced checkmate sequence for the mover
  if (
    chessAfter.isCheckmate() ||
    (moverMateAfter !== null &&
      moverMateAfter !== undefined &&
      Number.isFinite(moverMateAfter) &&
      moverMateAfter > 0)
  ) {
    return 'mate';
  }

  return null;
}

/**
 * Computes fast Pass-2 `MultiPV=2` depth tuned for low-spec laptops:
 * caps at 12 (or `depth - 2` when depth >= 14) so checking the few Best candidates takes ~100-250ms each.
 */
export function resolvePass2MultiPvDepth(baseDepth: number): number {
  const safe = Number.isFinite(baseDepth) ? Math.round(baseDepth) : 14;
  if (safe <= 10) return Math.max(8, safe);
  return Math.max(10, Math.min(12, safe - 2));
}

import { Chess } from 'chess.js';
import { AppLanguage, MoveClassification } from '../types/chess';

export type GreatMoveSpecialKind = 'sacrifice' | 'mate';

/** Minimum win-probability gap (percentage points) over the 2nd-best move to earn `Great Move (!)` */
export const GREAT_MOVE_MIN_WIN_GAP = 18;

/** Minimum MultiPV #2 centipawn drop (>= 1.5 pawns) for an only-sound check escape to earn `Great Move (!)` */
export const GREAT_MOVE_CHECK_ESCAPE_MIN_CP_GAP = 150;

/** Minimum MultiPV #2 centipawn drop (>= 2.0 pawns) for a critical only-sound move to earn `Great Move (!)` */
export const GREAT_MOVE_CRITICAL_MIN_CP_GAP = 200;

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
  /** Optional MultiPV #1 / #2 centipawns & mates from the mover's perspective */
  moverBestCp?: number | null;
  moverBestMate?: number | null;
  moverSecondBestCp?: number | null;
  moverSecondBestMate?: number | null;
}

export interface GreatMoveQualificationResult {
  isGreat: boolean;
  winGap: number | null;
  cpGap?: number | null;
  isOnlySoundMove?: boolean;
  onlySoundMoveReason?: OnlySoundMoveReason | null;
}

/**
 * Evaluates whether a move qualifies for `Great Move (!)` using the two-pass `MultiPV=2` gap
 * (Chess.com standard, unifying tactical single-best moves AND critical only-sound moves):
 * 1. Outside book, not forced (`legalMoves.length > 1` verified via chess.js), not an obvious recapture,
 *    and not a trivial check escape with only suicidal blocking alternatives.
 * 2. Requires a real, distinct 2nd PV move (`secondBestMoveUci`) returned by Stockfish `MultiPV=2`
 *    (never treats a missing 2nd PV line as a losing alternative).
 * 3. Matches engine best move (or near-zero win-probability loss <= 1.5%) and is NOT the 2nd-best move.
 * 4. Position is NOT already completely won even with the 2nd-best move (`secondBestWinPct < 90%`),
 *    and best move keeps real winning or fighting chances (`moverWinBest >= 25%`).
 * 5. Qualifies via EITHER:
 *    - Major win-probability gap (`>= 18%`) over MultiPV #2, OR
 *    - Only sound check escape: in check with MultiPV #2 dropping by `>= 1.5` pawns (`>= 150` cp)
 *      or allowing forced mate (even when the mover is already ahead, e.g. `-3.5`), OR
 *    - Critical only sound move: MultiPV #2 drops by `>= 2.0` pawns (`>= 200` cp) or allows forced mate.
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

  let inCheckBefore = false;
  let playedPieceType: string | null = null;
  let playedWasCapture = false;

  // Strictly verify legalMoves.length > 1 and trivial check escape via chess.js when fenBefore is provided
  if (input.fenBefore) {
    try {
      const chess = new Chess(input.fenBefore);
      const legalMoves = chess.moves({ verbose: true });
      if (legalMoves.length <= 1) {
        return { isGreat: false, winGap: null };
      }
      inCheckBefore = chess.inCheck();
      const matched = legalMoves.find(
        (m) => `${m.from}${m.to}${m.promotion || ''}`.toLowerCase() === played
      );
      if (matched) {
        playedPieceType = matched.piece;
        playedWasCapture = Boolean(matched.captured);
      }
    } catch {
      const verifiedLegalCount = getLegalMoveCountFromFen(input.fenBefore);
      if (verifiedLegalCount !== null && verifiedLegalCount <= 1) {
        return { isGreat: false, winGap: null };
      }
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

  // Compute mover-perspective MultiPV #1 vs #2 centipawn/mate gap when supplied
  const pv1 = toNormalizedMoverCp(input.moverBestCp, input.moverBestMate, 1);
  const pv2 = toNormalizedMoverCp(input.moverSecondBestCp, input.moverSecondBestMate, 1);
  const cpGap = pv1.cp !== null && pv2.cp !== null ? pv1.cp - pv2.cp : null;
  const secondAllowsCatastrophicMate =
    pv2.mate !== null && pv2.mate < 0 && !(pv1.mate !== null && pv1.mate < 0);

  if (input.moverWinSecondBest >= GREAT_MOVE_MAX_SECOND_BEST_WIN && !secondAllowsCatastrophicMate) {
    return { isGreat: false, winGap, cpGap };
  }

  if (input.moverWinBest < GREAT_MOVE_MIN_BEST_WIN) {
    return { isGreat: false, winGap, cpGap };
  }

  const meetsCheckEscapeCpGap =
    inCheckBefore &&
    (secondAllowsCatastrophicMate ||
      (cpGap !== null && cpGap >= GREAT_MOVE_CHECK_ESCAPE_MIN_CP_GAP));

  const meetsCriticalCpGap =
    !inCheckBefore &&
    (secondAllowsCatastrophicMate ||
      (cpGap !== null && cpGap >= GREAT_MOVE_CRITICAL_MIN_CP_GAP));

  const meetsStandardWinGap = winGap >= GREAT_MOVE_MIN_WIN_GAP;

  if (!meetsStandardWinGap && !meetsCheckEscapeCpGap && !meetsCriticalCpGap) {
    return { isGreat: false, winGap, cpGap };
  }

  let onlySoundMoveReason: OnlySoundMoveReason | null = null;
  if (inCheckBefore) {
    onlySoundMoveReason = 'check_escape_only_sound';
  } else if (
    meetsCriticalCpGap &&
    (playedPieceType === 'k' ||
      (pv1.cp !== null && pv1.cp <= 50 && !playedWasCapture))
  ) {
    onlySoundMoveReason = 'defensive_only_sound';
  } else if (meetsCriticalCpGap) {
    onlySoundMoveReason = 'critical_only_sound';
  }

  return {
    isGreat: true,
    winGap,
    cpGap,
    isOnlySoundMove: Boolean(onlySoundMoveReason),
    onlySoundMoveReason,
  };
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

export type OnlySoundMoveReason =
  | 'single_legal_move'
  | 'check_escape_only_sound'
  | 'defensive_only_sound'
  | 'critical_only_sound';

export interface OnlySoundMoveDetectionInput {
  fenBefore: string;
  playedUci: string;
  classification?: MoveClassification;
  isTheory?: boolean;
  isForced?: boolean;
  moverColor?: 'w' | 'b' | 'white' | 'black';
  bestMoveUci?: string;
  secondBestMoveUci?: string;
  /** Best eval from White's perspective (or mover's perspective if `evalsAreMoverPerspective` is true) */
  bestEvalCp?: number | null;
  bestEvalMate?: number | null;
  secondBestCp?: number | null;
  secondBestMate?: number | null;
  /** Set true if bestEvalCp/secondBestCp are already from the mover's perspective */
  evalsAreMoverPerspective?: boolean;
  moverCpBefore?: number | null;
  moverCpAfter?: number | null;
  moverMateBefore?: number | null;
  moverMateAfter?: number | null;
  winLoss?: number | null;
  prevMoveUci?: string | null;
  prevMoveWasCapture?: boolean;
}

export interface OnlySoundMoveResult {
  isForced: boolean;
  /** True when the move is the only sound option with a verified MultiPV #2 drop (qualifies as `Great`) */
  isOnlySoundGreat: boolean;
  reason: OnlySoundMoveReason | null;
  inCheck: boolean;
  legalMoveCount: number | null;
  cpGap: number | null;
}

function toNormalizedMoverCp(
  cp: number | null | undefined,
  mate: number | null | undefined,
  sign: 1 | -1
): { cp: number | null; mate: number | null } {
  if (mate !== null && mate !== undefined && Number.isFinite(mate) && mate !== 0) {
    const moverMate = mate * sign;
    return { cp: moverMate > 0 ? 10000 : -10000, mate: moverMate };
  }
  if (cp !== null && cp !== undefined && Number.isFinite(cp)) {
    return { cp: cp * sign, mate: null };
  }
  return { cp: null, mate: null };
}

/**
 * Checks whether a position is an obvious check escape (<= 2 legal moves while in check,
 * or 1 legal move, or functionally forced check escape with only suicidal blocks)
 * that should NOT be awarded `Unhurried Good Move` credit.
 */
export function isObviousCheckEscapeForTimeFilter(params: {
  fenBefore: string;
  playedUci?: string;
}): boolean {
  if (!params.fenBefore) return false;
  try {
    const chess = new Chess(params.fenBefore);
    const legalMoves = chess.moves();
    if (legalMoves.length <= 1) return true;
    if (!chess.inCheck()) return false;
    if (legalMoves.length <= 2) return true;
    if (params.playedUci && params.playedUci.length >= 4) {
      return isTrivialCheckEscape({
        fenBefore: params.fenBefore,
        playedUci: params.playedUci,
      });
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Distinguishes:
 * 1. Truly `Forced` moves (strictly 1 legal move verified via `chess.js`),
 * 2. Only-sound-move `Great` (`!`) moves (legalMoves.length > 1, not a trivial recapture,
 *    not a functionally forced suicidal-block check escape, with a distinct MultiPV #2 dropping
 *    by >= 1.5 pawns in a check escape or >= 2.0 pawns in a critical position, or allowing mate).
 */
export function detectOnlySoundGreatMove(
  input: OnlySoundMoveDetectionInput
): OnlySoundMoveResult {
  const empty: OnlySoundMoveResult = {
    isForced: Boolean(input.isForced || input.classification === 'Forced'),
    isOnlySoundGreat: false,
    reason: input.isForced || input.classification === 'Forced' ? 'single_legal_move' : null,
    inCheck: false,
    legalMoveCount: null,
    cpGap: null,
  };

  if (input.isTheory || input.classification === 'Book') {
    return { ...empty, isForced: false, reason: null };
  }

  let chess: Chess | null = null;
  try {
    chess = input.fenBefore ? new Chess(input.fenBefore) : null;
  } catch {
    chess = null;
  }

  if (!chess) {
    return empty;
  }

  const legalMoves = chess.moves({ verbose: true });
  const legalMoveCount = legalMoves.length;
  const inCheck = chess.inCheck();

  // 1. Strictly 1 legal move -> always Forced (never Great / Best)
  if (legalMoveCount === 1 || input.isForced || input.classification === 'Forced') {
    return {
      isForced: true,
      isOnlySoundGreat: false,
      reason: 'single_legal_move',
      inCheck,
      legalMoveCount,
      cpGap: null,
    };
  }

  const isErrorClass =
    input.classification === 'Inaccuracy' ||
    input.classification === 'Mistake' ||
    input.classification === 'Blunder';
  if (isErrorClass) {
    return {
      isForced: false,
      isOnlySoundGreat: false,
      reason: null,
      inCheck,
      legalMoveCount,
      cpGap: null,
    };
  }

  const normalizedPlayed = (input.playedUci || '').trim().toLowerCase();
  const normalizedBest = (input.bestMoveUci || '').trim().toLowerCase();
  const normalizedSecond = (input.secondBestMoveUci || '').trim().toLowerCase();

  const playedMoveObj = legalMoves.find(
    (m) => `${m.from}${m.to}${m.promotion || ''}`.toLowerCase() === normalizedPlayed
  );

  const matchedBest = Boolean(
    normalizedPlayed && normalizedBest && normalizedPlayed === normalizedBest
  );
  const safeWinLoss =
    input.winLoss !== null && input.winLoss !== undefined && Number.isFinite(input.winLoss)
      ? Math.max(0, input.winLoss)
      : 0;
  const maintainsPosition =
    matchedBest ||
    input.classification === 'Great' ||
    input.classification === 'Best' ||
    safeWinLoss <= 1.5;

  if (!maintainsPosition) {
    return {
      isForced: false,
      isOnlySoundGreat: false,
      reason: null,
      inCheck,
      legalMoveCount,
      cpGap: null,
    };
  }

  // Obvious equal recaptures & suicidal-block check escapes never qualify as Great (!)
  const trivialRecapture = isTrivialEqualRecapture({
    fenBefore: input.fenBefore,
    playedUci: normalizedPlayed,
    prevMoveUci: input.prevMoveUci,
    prevMoveWasCapture: input.prevMoveWasCapture,
  });
  if (trivialRecapture) {
    return {
      isForced: false,
      isOnlySoundGreat: false,
      reason: null,
      inCheck,
      legalMoveCount,
      cpGap: null,
    };
  }

  const trivialCheck = isTrivialCheckEscape({
    fenBefore: input.fenBefore,
    playedUci: normalizedPlayed,
  });
  if (trivialCheck) {
    return {
      isForced: false,
      isOnlySoundGreat: false,
      reason: null,
      inCheck,
      legalMoveCount,
      cpGap: null,
    };
  }

  const moverTurn: 'w' | 'b' =
    input.moverColor === 'b' || input.moverColor === 'black'
      ? 'b'
      : input.moverColor === 'w' || input.moverColor === 'white'
      ? 'w'
      : chess.turn();
  const evalSign: 1 | -1 = input.evalsAreMoverPerspective
    ? 1
    : moverTurn === 'w'
    ? 1
    : -1;

  // Strictly require a distinct MultiPV #2 alternative for Great qualification
  const hasDistinctSecond =
    Boolean(normalizedSecond) &&
    normalizedSecond.length >= 4 &&
    normalizedSecond !== normalizedPlayed &&
    (!normalizedBest || normalizedSecond !== normalizedBest) &&
    ((input.secondBestCp !== undefined && input.secondBestCp !== null) ||
      (input.secondBestMate !== undefined && input.secondBestMate !== null));

  let cpGap: number | null = null;
  let secondAllowsCatastrophicMate = false;
  let pv1MoverCp: number | null = null;
  let pv2MoverCp: number | null = null;

  if (hasDistinctSecond) {
    const pv1 =
      input.bestEvalCp !== undefined || input.bestEvalMate !== undefined
        ? toNormalizedMoverCp(input.bestEvalCp, input.bestEvalMate, evalSign)
        : toNormalizedMoverCp(input.moverCpAfter, input.moverMateAfter, 1);
    const pv2 = toNormalizedMoverCp(input.secondBestCp, input.secondBestMate, evalSign);

    pv1MoverCp = pv1.cp;
    pv2MoverCp = pv2.cp;

    if (pv2.mate !== null && pv2.mate < 0 && !(pv1.mate !== null && pv1.mate < 0)) {
      secondAllowsCatastrophicMate = true;
    }
    if (pv1.cp !== null && pv2.cp !== null) {
      cpGap = pv1.cp - pv2.cp;
    }
  }

  // Never award Great in dead-lost positions (worse than ~-3.0 pawns) or where even 2nd-best is completely winning (~+6.0+)
  const isBestDeadLost = pv1MoverCp !== null && pv1MoverCp < -290;
  const isSecondStillTriviallyWon =
    !secondAllowsCatastrophicMate && pv2MoverCp !== null && pv2MoverCp >= 600;

  if (hasDistinctSecond && !isBestDeadLost && !isSecondStillTriviallyWon) {
    // Check escape with >= 1.5 pawn MultiPV #2 drop (or mate against) -> Great (!)
    if (inCheck && (secondAllowsCatastrophicMate || (cpGap !== null && cpGap >= GREAT_MOVE_CHECK_ESCAPE_MIN_CP_GAP))) {
      return {
        isForced: false,
        isOnlySoundGreat: true,
        reason: 'check_escape_only_sound',
        inCheck: true,
        legalMoveCount,
        cpGap,
      };
    }

    // Critical non-check position with >= 2.0 pawn MultiPV #2 drop (or mate against) -> Great (!)
    if (!inCheck && (secondAllowsCatastrophicMate || (cpGap !== null && cpGap >= GREAT_MOVE_CRITICAL_MIN_CP_GAP))) {
      const isKingMove = playedMoveObj?.piece === 'k';
      const isDefensiveContext =
        isKingMove ||
        (input.moverCpBefore !== null &&
          input.moverCpBefore !== undefined &&
          Number.isFinite(input.moverCpBefore) &&
          input.moverCpBefore <= 50 &&
          !playedMoveObj?.captured);

      return {
        isForced: false,
        isOnlySoundGreat: true,
        reason: isDefensiveContext ? 'defensive_only_sound' : 'critical_only_sound',
        inCheck: false,
        legalMoveCount,
        cpGap,
      };
    }
  }

  // If the move is already classified as Great in check, flag its reason for calm coach phrasing
  if (input.classification === 'Great' && inCheck) {
    return {
      isForced: false,
      isOnlySoundGreat: true,
      reason: 'check_escape_only_sound',
      inCheck: true,
      legalMoveCount,
      cpGap,
    };
  }

  return {
    isForced: false,
    isOnlySoundGreat: false,
    reason: null,
    inCheck,
    legalMoveCount,
    cpGap,
  };
}

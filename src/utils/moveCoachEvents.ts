import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { AnalyzedMove, AppLanguage } from '../types/chess';

export type CoachPerspectiveSimple = 'user' | 'opponent' | 'neutral';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const ACTIVE_CENTER_SQUARES = new Set<string>([
  'c4',
  'd4',
  'e4',
  'f4',
  'c5',
  'd5',
  'e5',
  'f5',
]);

const PIECE_AR_DEF: Record<PieceSymbol, string> = {
  p: 'البيدق',
  n: 'الحصان',
  b: 'الفيل',
  r: 'الرخ',
  q: 'الوزير',
  k: 'الملك',
};

const PIECE_AR_YOUR: Record<PieceSymbol, string> = {
  p: 'بيدقك',
  n: 'حصانك',
  b: 'فيلك',
  r: 'رخّك',
  q: 'وزيرك',
  k: 'ملكك',
};

const PIECE_AR_HIS: Record<PieceSymbol, string> = {
  p: 'بيدقه',
  n: 'حصانه',
  b: 'فيله',
  r: 'رخّه',
  q: 'وزيره',
  k: 'ملكه',
};

const PIECE_EN: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

function oppositeColor(c: Color): Color {
  return c === 'w' ? 'b' : 'w';
}

function fileIndex(sq: string): number {
  return sq.charCodeAt(0) - 97;
}

function rankNumber(sq: string): number {
  return Number(sq[1]);
}

function toSquare(fIdx: number, rNum: number): Square | null {
  if (fIdx < 0 || fIdx > 7 || rNum < 1 || rNum > 8) return null;
  return `${FILES[fIdx]}${rNum}` as Square;
}

function findKingSquare(chess: Chess, color: Color): Square | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

function getPieceAttackersOnSquare(
  chess: Chess,
  square: Square,
  attackerColor: Color
): Array<{ square: Square; type: PieceSymbol; value: number }> {
  const sqs = chess.attackers(square, attackerColor);
  const out: Array<{ square: Square; type: PieceSymbol; value: number }> = [];
  for (const sq of sqs) {
    const p = chess.get(sq);
    if (p && p.color === attackerColor) {
      out.push({ square: sq, type: p.type, value: PIECE_VALUES[p.type] });
    }
  }
  return out;
}

function isSquareTriviallyHanging(
  chess: Chess,
  square: Square,
  ownerColor: Color
): boolean {
  const piece = chess.get(square);
  if (!piece || piece.color !== ownerColor || piece.type === 'k') return false;
  const enemy = oppositeColor(ownerColor);
  const attackers = getPieceAttackersOnSquare(chess, square, enemy);
  if (attackers.length === 0) return false;
  const defenders = getPieceAttackersOnSquare(chess, square, ownerColor);
  const minAttackerVal = Math.min(...attackers.map((a) => a.value));
  const pieceVal = PIECE_VALUES[piece.type];
  if (defenders.length === 0) return true;
  if (minAttackerVal < pieceVal) return true;
  return false;
}

/**
 * Deterministic 32-bit FNV-1a hash used to build stable per-game shuffles.
 */
function fnv1a32(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Generates a deterministic per-game Fisher-Yates permutation of [0..poolSize-1].
 * Indexing into `perm[(ply - 1) % poolSize]` guarantees:
 * 1. ZERO template repetitions in ANY sliding window of `poolSize` consecutive plies
 *    (e.g. 8 consecutive plies for 8-variant pools), even across cycle boundaries.
 * 2. 100% deterministic stability when stepping forward, backward, or jumping to any ply.
 * 3. Distinct phrasing orders across different games (preserving cross-game anti-repetition).
 */
export function selectCooldownTemplateIndex(params: {
  gameId?: string;
  ply: number;
  poolKey: string;
  poolSize: number;
}): number {
  const { gameId, ply, poolKey, poolSize } = params;
  if (poolSize <= 1) return 0;
  const perm = Array.from({ length: poolSize }, (_, i) => i);
  let state = fnv1a32(`${gameId || 'single-game'}::${poolKey}`);
  for (let i = poolSize - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  const safePly = Math.max(1, Math.trunc(ply));
  return perm[(safePly - 1) % poolSize];
}

export function pickCooldownVariant<T>(params: {
  variants: readonly T[];
  gameId?: string;
  ply: number;
  poolKey: string;
}): T {
  const idx = selectCooldownTemplateIndex({
    gameId: params.gameId,
    ply: params.ply,
    poolKey: params.poolKey,
    poolSize: params.variants.length,
  });
  return params.variants[idx];
}

// ============================================================================
// 1. VERIFIED BOARD-EVENT DETECTORS (100% grounded in chess.js)
// ============================================================================

export interface KingShelterPawnStormEvent {
  pawnSquare: Square;
  pawnFile: string;
  enemyKingSquare: Square;
  attackedShelterSquare: Square | null;
  supportingHeavyPiece: {
    type: 'q' | 'r';
    square: Square;
    file: string;
  } | null;
}

/**
 * Detects a wing pawn storm (a/b/c or f/g/h pawn) advancing onto the opponent's half
 * that attacks an enemy king-shelter pawn or pries open a file right against the enemy king,
 * and checks for a friendly Queen or Rook lurking on the same or adjacent king-attack file.
 */
export function detectKingShelterPawnStorm(
  chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): KingShelterPawnStormEvent | null {
  const movedBefore = chessBefore.get(fromSq);
  const movedAfter = chessAfter.get(toSq);
  if (!movedBefore || !movedAfter || movedBefore.type !== 'p' || movedAfter.type !== 'p') {
    return null;
  }
  if (movedAfter.color !== moverColor) return null;

  const pawnFileIdx = fileIndex(toSq);
  const isWingPawn = pawnFileIdx <= 2 || pawnFileIdx >= 5; // a/b/c or f/g/h
  if (!isWingPawn) return null;

  const pawnRank = rankNumber(toSq);
  const onOpponentHalf = moverColor === 'w' ? pawnRank >= 5 : pawnRank <= 4;
  if (!onOpponentHalf) return null;

  const enemyColor = oppositeColor(moverColor);
  const enemyKingSq = findKingSquare(chessAfter, enemyColor);
  if (!enemyKingSq) return null;

  const kingFileIdx = fileIndex(enemyKingSq);
  const kingRank = rankNumber(enemyKingSq);
  const kingOnHomeBack = enemyColor === 'w' ? kingRank <= 2 : kingRank >= 7;
  if (!kingOnHomeBack) return null;
  if (Math.abs(pawnFileIdx - kingFileIdx) > 2) return null;

  // Check if the pushed pawn directly attacks an enemy pawn shielding the enemy king
  const forwardDir = moverColor === 'w' ? 1 : -1;
  const diagTargets: Square[] = [];
  for (const df of [-1, 1]) {
    const tSq = toSquare(pawnFileIdx + df, pawnRank + forwardDir);
    if (tSq) diagTargets.push(tSq);
  }

  let attackedShelterSquare: Square | null = null;
  for (const tSq of diagTargets) {
    const piece = chessAfter.get(tSq);
    if (piece && piece.color === enemyColor && piece.type === 'p') {
      const tFile = fileIndex(tSq);
      const tRank = rankNumber(tSq);
      if (Math.abs(tFile - kingFileIdx) <= 2 && Math.abs(tRank - kingRank) <= 2) {
        attackedShelterSquare = tSq;
        break;
      }
    }
  }

  // Also check if the pawn is directly advancing on the king's file or adjacent file (within 1 file)
  const directlyAtKingFlank =
    Math.abs(pawnFileIdx - kingFileIdx) <= 1 &&
    Math.abs(pawnRank - kingRank) <= 3;

  if (!attackedShelterSquare && !directlyAtKingFlank) {
    return null;
  }

  // Check for a friendly Queen or Rook lurking on the pawn's file or the king's file
  let supportingHeavyPiece: KingShelterPawnStormEvent['supportingHeavyPiece'] = null;
  const candidateFiles = new Set<number>([pawnFileIdx, kingFileIdx]);
  const board = chessAfter.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (
        cell &&
        cell.color === moverColor &&
        (cell.type === 'q' || cell.type === 'r') &&
        candidateFiles.has(c)
      ) {
        // Prefer Queen over Rook, and prefer piece on the exact pawn file
        if (
          !supportingHeavyPiece ||
          (cell.type === 'q' && supportingHeavyPiece.type === 'r') ||
          (c === pawnFileIdx && fileIndex(supportingHeavyPiece.square) !== pawnFileIdx)
        ) {
          supportingHeavyPiece = {
            type: cell.type,
            square: cell.square,
            file: FILES[c],
          };
        }
      }
    }
  }

  return {
    pawnSquare: toSq,
    pawnFile: FILES[pawnFileIdx],
    enemyKingSquare: enemyKingSq,
    attackedShelterSquare,
    supportingHeavyPiece,
  };
}

export interface DirectThreatEvent {
  attackerType: PieceSymbol;
  attackerSquare: Square;
  targetType: PieceSymbol;
  targetSquare: Square;
  isDiscovered: boolean;
  targetIsUndefended: boolean;
}

/**
 * Verifies via chess.js whether the moved piece (or a newly uncovered friendly slider)
 * creates a concrete NEW direct threat against an enemy Queen, Rook, minor piece, or undefended pawn.
 */
export function detectVerifiedNewDirectThreat(
  chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): DirectThreatEvent | null {
  const movedPiece = chessAfter.get(toSq);
  if (!movedPiece || movedPiece.color !== moverColor) return null;
  if (isSquareTriviallyHanging(chessAfter, toSq, moverColor)) return null;

  const enemyColor = oppositeColor(moverColor);
  const boardAfter = chessAfter.board();

  // Build candidate targets on the board in chessAfter
  const candidates: Array<{
    event: DirectThreatEvent;
    priority: number;
  }> = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const target = boardAfter[r][c];
      if (!target || target.color !== enemyColor || target.type === 'k') continue;

      const tSq = target.square;
      const attackersAfter = chessAfter.attackers(tSq, moverColor);
      if (attackersAfter.length === 0) continue;

      const enemyDefenders = chessAfter.attackers(tSq, enemyColor);
      const targetIsUndefended = enemyDefenders.length === 0;
      const targetVal = PIECE_VALUES[target.type];

      // Pawns are only notable threats when completely undefended
      if (target.type === 'p' && !targetIsUndefended) continue;

      // 1) Direct threat from the moved piece on toSq
      if (attackersAfter.includes(toSq)) {
        const attackerVal = PIECE_VALUES[movedPiece.type];
        // Genuine threat: target is undefended OR attacker is worth less than target OR target is Q/R
        const isMeaningful =
          targetIsUndefended ||
          attackerVal < targetVal ||
          target.type === 'q' ||
          target.type === 'r';

        // Make sure this target wasn't already attacked by the exact same piece from fromSq
        const attackedBySameBefore = chessBefore.attackers(tSq, moverColor).includes(fromSq);
        if (isMeaningful && !attackedBySameBefore) {
          const score =
            targetVal * 10 +
            (targetIsUndefended ? 6 : 0) +
            (attackerVal < targetVal ? 5 : 0);
          candidates.push({
            event: {
              attackerType: movedPiece.type,
              attackerSquare: toSq,
              targetType: target.type,
              targetSquare: tSq,
              isDiscovered: false,
              targetIsUndefended,
            },
            priority: score,
          });
          continue;
        }
      }

      // 2) Newly uncovered slider attack (discovered threat)
      const attackersBeforeSet = new Set(chessBefore.attackers(tSq, moverColor));
      for (const attSq of attackersAfter) {
        if (attSq === toSq || attackersBeforeSet.has(attSq)) continue;
        const slider = chessAfter.get(attSq);
        if (!slider || slider.color !== moverColor) continue;
        if (slider.type !== 'q' && slider.type !== 'r' && slider.type !== 'b') continue;
        const sliderVal = PIECE_VALUES[slider.type];
        if (targetIsUndefended || sliderVal < targetVal || target.type === 'q' || target.type === 'r') {
          candidates.push({
            event: {
              attackerType: slider.type,
              attackerSquare: attSq,
              targetType: target.type,
              targetSquare: tSq,
              isDiscovered: true,
              targetIsUndefended,
            },
            priority: targetVal * 10 + (targetIsUndefended ? 5 : 0) + 2,
          });
        }
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0].event;
}

export interface BatteryOrFileEvent {
  kind: 'qr_battery_file' | 'qr_battery_rank' | 'qb_battery_diag' | 'rook_open_file' | 'rook_semi_open_file' | 'rook_seventh';
  pieceType: PieceSymbol;
  square: Square;
  partnerSquare?: Square;
  file?: string;
  rank?: number;
}

function isPathClearBetween(chess: Chess, sq1: Square, sq2: Square): boolean {
  const f1 = fileIndex(sq1);
  const r1 = rankNumber(sq1);
  const f2 = fileIndex(sq2);
  const r2 = rankNumber(sq2);
  const df = Math.sign(f2 - f1);
  const dr = Math.sign(r2 - r1);
  if (df === 0 && dr === 0) return false;
  if (df !== 0 && dr !== 0 && Math.abs(f2 - f1) !== Math.abs(r2 - r1)) return false;

  let cf = f1 + df;
  let cr = r1 + dr;
  while (cf !== f2 || cr !== r2) {
    const mid = toSquare(cf, cr);
    if (!mid || chess.get(mid)) return false;
    cf += df;
    cr += dr;
  }
  return true;
}

/**
 * Detects a newly formed Queen+Rook battery, Queen+Bishop diagonal battery,
 * or a Rook seizing an open/semi-open file or 7th/2nd rank.
 */
export function detectBatteryOrFileSeizure(
  _chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): BatteryOrFileEvent | null {
  const moved = chessAfter.get(toSq);
  if (!moved || moved.color !== moverColor) return null;
  if (moved.type !== 'q' && moved.type !== 'r' && moved.type !== 'b') return null;
  if (isSquareTriviallyHanging(chessAfter, toSq, moverColor)) return null;

  const toF = fileIndex(toSq);
  const toR = rankNumber(toSq);
  const fromF = fileIndex(fromSq);
  const fromR = rankNumber(fromSq);
  const boardAfter = chessAfter.board();

  // 1) Rook landing on 7th (White) / 2nd (Black) rank
  const seventhRank = moverColor === 'w' ? 7 : 2;
  if (moved.type === 'r' && toR === seventhRank && fromR !== seventhRank) {
    return {
      kind: 'rook_seventh',
      pieceType: 'r',
      square: toSq,
      rank: seventhRank,
    };
  }

  // 2) Queen + Rook battery on same file or rank (newly aligned)
  if (moved.type === 'q' || moved.type === 'r') {
    const partnerType: PieceSymbol = moved.type === 'q' ? 'r' : 'q';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = boardAfter[r][c];
        if (!cell || cell.color !== moverColor || cell.type !== partnerType) continue;
        const pF = fileIndex(cell.square);
        const pR = rankNumber(cell.square);
        if (pF === toF && fromF !== toF && isPathClearBetween(chessAfter, toSq, cell.square)) {
          return {
            kind: 'qr_battery_file',
            pieceType: moved.type,
            square: toSq,
            partnerSquare: cell.square,
            file: FILES[toF],
          };
        }
        if (
          pR === toR &&
          fromR !== toR &&
          (moverColor === 'w' ? toR >= 3 : toR <= 6) &&
          isPathClearBetween(chessAfter, toSq, cell.square)
        ) {
          return {
            kind: 'qr_battery_rank',
            pieceType: moved.type,
            square: toSq,
            partnerSquare: cell.square,
            rank: toR,
          };
        }
      }
    }
  }

  // 3) Queen + Bishop diagonal battery (newly aligned)
  if (moved.type === 'q' || moved.type === 'b') {
    const partnerType: PieceSymbol = moved.type === 'q' ? 'b' : 'q';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = boardAfter[r][c];
        if (!cell || cell.color !== moverColor || cell.type !== partnerType) continue;
        const pF = fileIndex(cell.square);
        const pR = rankNumber(cell.square);
        const alignedNow = Math.abs(pF - toF) === Math.abs(pR - toR) && pF !== toF;
        const alignedBefore = Math.abs(pF - fromF) === Math.abs(pR - fromR) && pF !== fromF;
        if (alignedNow && !alignedBefore && isPathClearBetween(chessAfter, toSq, cell.square)) {
          return {
            kind: 'qb_battery_diag',
            pieceType: moved.type,
            square: toSq,
            partnerSquare: cell.square,
          };
        }
      }
    }
  }

  // 4) Rook seizing an open or semi-open file (changing files)
  if (moved.type === 'r' && fromF !== toF) {
    let friendlyPawns = 0;
    let enemyPawns = 0;
    for (let r = 1; r <= 8; r++) {
      const sq = toSquare(toF, r);
      if (!sq) continue;
      const p = chessAfter.get(sq);
      if (p && p.type === 'p') {
        if (p.color === moverColor) friendlyPawns++;
        else enemyPawns++;
      }
    }
    if (friendlyPawns === 0 && enemyPawns === 0) {
      return {
        kind: 'rook_open_file',
        pieceType: 'r',
        square: toSq,
        file: FILES[toF],
      };
    }
    if (friendlyPawns === 0 && enemyPawns > 0) {
      return {
        kind: 'rook_semi_open_file',
        pieceType: 'r',
        square: toSq,
        file: FILES[toF],
      };
    }
  }

  return null;
}

export interface EscapeOrCounterplayEvent {
  kind: 'piece_escaped' | 'counterattack';
  pieceType: PieceSymbol;
  fromSquare: Square;
  toSquare: Square;
  counterTargetType?: PieceSymbol;
  counterTargetSquare?: Square;
}

/**
 * Detects when a move rescues an attacked piece to safety OR launches a sharp
 * counter-attack against a higher/equal-value enemy piece while under threat.
 */
export function detectEscapeOrCounterplay(
  chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): EscapeOrCounterplayEvent | null {
  const movedBefore = chessBefore.get(fromSq);
  const movedAfter = chessAfter.get(toSq);
  if (!movedBefore || !movedAfter || movedBefore.color !== moverColor) return null;
  if (movedBefore.type === 'p' || movedBefore.type === 'k') return null;

  const wasInDanger = isSquareTriviallyHanging(chessBefore, fromSq, moverColor);
  const isSafeNow = !isSquareTriviallyHanging(chessAfter, toSq, moverColor);

  if (wasInDanger && isSafeNow) {
    return {
      kind: 'piece_escaped',
      pieceType: movedAfter.type,
      fromSquare: fromSq,
      toSquare: toSq,
    };
  }

  // Check if another friendly piece (N/B/R/Q) was in danger and mover counter-attacks a >= value enemy piece
  const enemyColor = oppositeColor(moverColor);
  let maxEndangeredVal = 0;
  const boardBefore = chessBefore.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = boardBefore[r][c];
      if (!cell || cell.color !== moverColor || cell.type === 'p' || cell.type === 'k') continue;
      if (cell.square === fromSq) continue;
      if (isSquareTriviallyHanging(chessBefore, cell.square, moverColor)) {
        maxEndangeredVal = Math.max(maxEndangeredVal, PIECE_VALUES[cell.type]);
      }
    }
  }

  if (maxEndangeredVal >= 3 && isSafeNow) {
    const boardAfter = chessAfter.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const target = boardAfter[r][c];
        if (!target || target.color !== enemyColor || target.type === 'p' || target.type === 'k') {
          continue;
        }
        if (PIECE_VALUES[target.type] >= maxEndangeredVal) {
          if (chessAfter.attackers(target.square, moverColor).includes(toSq)) {
            return {
              kind: 'counterattack',
              pieceType: movedAfter.type,
              fromSquare: fromSq,
              toSquare: toSq,
              counterTargetType: target.type,
              counterTargetSquare: target.square,
            };
          }
        }
      }
    }
  }

  return null;
}

export interface PieceCentralizationEvent {
  pieceType: PieceSymbol;
  fromSquare: Square;
  toSquare: Square;
}

/**
 * Detects a piece stepping from a passive back-rank or rim square onto an active central square.
 */
export function detectPieceCentralization(
  chessBefore: Chess,
  chessAfter: Chess,
  fromSq: Square,
  toSq: Square,
  moverColor: Color
): PieceCentralizationEvent | null {
  const movedBefore = chessBefore.get(fromSq);
  const movedAfter = chessAfter.get(toSq);
  if (!movedBefore || !movedAfter || movedAfter.color !== moverColor) return null;
  if (movedAfter.type === 'p' || movedAfter.type === 'k') return null;
  if (!ACTIVE_CENTER_SQUARES.has(toSq)) return null;
  if (ACTIVE_CENTER_SQUARES.has(fromSq)) return null;

  const fIdx = fileIndex(fromSq);
  const rNum = rankNumber(fromSq);
  const isFromRim = fIdx === 0 || fIdx === 7;
  const isFromBackRanks = moverColor === 'w' ? rNum <= 2 : rNum >= 7;
  if (!isFromRim && !isFromBackRanks) return null;
  if (isSquareTriviallyHanging(chessAfter, toSq, moverColor)) return null;

  return {
    pieceType: movedAfter.type,
    fromSquare: fromSq,
    toSquare: toSq,
  };
}

// ============================================================================
// 2. GAME NARRATIVE & MOMENTUM AWARENESS
// ============================================================================

export type NarrativeMomentumKind =
  | 'turning_point_throw'
  | 'comeback_punishment'
  | 'ice_cold_defense'
  | 'relentless_pressure';

export function detectNarrativeMomentum(params: {
  classification: AnalyzedMove['classification'];
  moverCpBefore: number;
  moverCpAfter: number;
  moverMateBefore: number | null;
  moverMateAfter: number | null;
  previousMove?: AnalyzedMove | null;
  inCheckBefore?: boolean;
  legalMoveCountBefore?: number | null;
}): NarrativeMomentumKind | null {
  const {
    classification,
    moverCpBefore,
    moverCpAfter,
    moverMateBefore,
    moverMateAfter,
    previousMove,
    inCheckBefore = false,
    legalMoveCountBefore = null,
  } = params;

  // Never attach dramatic momentum/killer-move praise to Forced responses
  if (classification === 'Forced') {
    return null;
  }
  if (legalMoveCountBefore !== null && legalMoveCountBefore <= 1) {
    return null;
  }

  const cpDrop = moverCpBefore - moverCpAfter;

  // 1) Turning Point / Throw: clearly winning (>= +2.0 or forced mate) flipped to equal or worse
  if (
    (classification === 'Mistake' || classification === 'Blunder') &&
    ((moverMateBefore !== null && moverMateBefore > 0 && (moverMateAfter === null || moverMateAfter <= 0)) ||
      (moverCpBefore >= 200 && moverCpAfter <= 70 && cpDrop >= 180))
  ) {
    return 'turning_point_throw';
  }

  // 2) Great Comeback / Punishment: capitalizing right after opponent's Mistake/Blunder
  if (
    !inCheckBefore &&
    (classification === 'Great' ||
      classification === 'Best' ||
      classification === 'Excellent' ||
      classification === 'Good') &&
    previousMove &&
    (previousMove.classification === 'Mistake' || previousMove.classification === 'Blunder') &&
    (moverCpAfter >= 130 || (moverMateAfter !== null && moverMateAfter > 0)) &&
    cpDrop <= 55
  ) {
    return 'comeback_punishment';
  }

  // 3) Ice-Cold Defense / Holding On: Great, Best, or Excellent move while under heavy pressure (<= -1.5)
  if (
    (classification === 'Great' ||
      classification === 'Best' ||
      classification === 'Excellent') &&
    moverCpBefore <= -150 &&
    moverCpAfter <= -120 &&
    cpDrop <= 50
  ) {
    return 'ice_cold_defense';
  }

  // 4) Relentless Winning Pressure: maintaining or deepening a decisive advantage (>= +3.0)
  //    Never fire on restricted check escapes (e.g. Kg8 vs Ke8) so we don't call a routine king escape a "killer move"!
  if (
    !(inCheckBefore && legalMoveCountBefore !== null && legalMoveCountBefore <= 3) &&
    (classification === 'Great' ||
      classification === 'Best' ||
      classification === 'Excellent') &&
    moverCpBefore >= 280 &&
    (moverCpAfter >= 300 || (moverMateAfter !== null && moverMateAfter > 0)) &&
    cpDrop <= 55
  ) {
    return 'relentless_pressure';
  }

  return null;
}

// ============================================================================
// 3. VIVID, BOARD-AWARE, BILINGUAL PHRASING BUILDERS (6–8 DISTINCT VARIANTS)
// ============================================================================

interface CopySpec {
  userAr: string;
  userEn: string;
  opponentAr: string;
  opponentEn: string;
  neutralAr: string;
  neutralEn: string;
}

function resolveCopy(
  copy: CopySpec,
  perspective: CoachPerspectiveSimple,
  language: AppLanguage
): string {
  const isAr = language === 'ar';
  if (perspective === 'user') return isAr ? copy.userAr : copy.userEn;
  if (perspective === 'opponent') return isAr ? copy.opponentAr : copy.opponentEn;
  return isAr ? copy.neutralAr : copy.neutralEn;
}

function pieceNameArPossessive(
  type: PieceSymbol,
  ownerPerspective: 'user' | 'opponent' | 'neutral'
): string {
  if (ownerPerspective === 'user') return PIECE_AR_YOUR[type];
  if (ownerPerspective === 'opponent') return PIECE_AR_HIS[type];
  return PIECE_AR_DEF[type];
}

export function formatKingShelterPawnStormCopy(params: {
  event: KingShelterPawnStormEvent;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  otherSideName: string;
  gameId?: string;
  ply: number;
}): string {
  const { event, perspective, language, sideName, otherSideName, gameId, ply } = params;
  const { pawnSquare, pawnFile, enemyKingSquare, attackedShelterSquare, supportingHeavyPiece } = event;

  const heavyArForUser = supportingHeavyPiece
    ? supportingHeavyPiece.type === 'q'
      ? ` بدعم من وزيرك على عمود ${supportingHeavyPiece.file}`
      : ` بدعم من رخّك على عمود ${supportingHeavyPiece.file}`
    : '';
  const heavyArForOpp = supportingHeavyPiece
    ? supportingHeavyPiece.type === 'q'
      ? ` — راقب وزيره المتربّص على عمود ${supportingHeavyPiece.file}!`
      : ` — انتبه لرخّه المتربّص على عمود ${supportingHeavyPiece.file}!`
    : ' — اسأل نفسك: كيف تحمي غطاء ملكك قبل انفتاح العمود؟';
  const heavyEnForUser = supportingHeavyPiece
    ? ` with your ${PIECE_EN[supportingHeavyPiece.type]} backing it up on the ${supportingHeavyPiece.file}-file`
    : '';
  const heavyEnForOpp = supportingHeavyPiece
    ? ` — watch out for their ${PIECE_EN[supportingHeavyPiece.type]} lurking on the ${supportingHeavyPiece.file}-file!`
    : ' — ask yourself how to keep your king shelter intact before the file opens!';

  const targetClauseAr = attackedShelterSquare
    ? `بضغطه على ${attackedShelterSquare}`
    : `لفتح عمود ${pawnFile}`;
  const targetClauseEn = attackedShelterSquare
    ? `attacking ${attackedShelterSquare}`
    : `prying open the ${pawnFile}-file`;

  const variants: CopySpec[] = [
    {
      userAr: `هجوم جريء بدفعة ${pawnSquare}! تبدأ تمزيق غطاء البيادق حول ملك الخصم في ${enemyKingSquare} ${targetClauseAr}${heavyArForUser}.`,
      userEn: `Bold pawn storm with ${pawnSquare}! You start tearing open the shelter around the king on ${enemyKingSquare} by ${targetClauseEn}${heavyEnForUser}.`,
      opponentAr: `انتبه! بدفعة ${pawnSquare} يبدأ الخصم تمزيق غطاء البيادق حول ملكك في ${enemyKingSquare} ${targetClauseAr}${heavyArForOpp}`,
      opponentEn: `Watch out! With ${pawnSquare}, your opponent starts ripping open the pawns shielding your king on ${enemyKingSquare} by ${targetClauseEn}${heavyEnForOpp}`,
      neutralAr: `دفعة هجومية قوية ${pawnSquare} من ${sideName} لخلخلة غطاء ملك ${otherSideName} في ${enemyKingSquare} ${targetClauseAr}.`,
      neutralEn: `Sharp wing thrust ${pawnSquare} by ${sideName}, prying at the pawn cover around ${otherSideName}'s king on ${enemyKingSquare} by ${targetClauseEn}.`,
    },
    {
      userAr: `ضغط مباشر على جناح الملك! نقلة ${pawnSquare} تطرق أبواب الحصن حول ${enemyKingSquare} ${targetClauseAr}${heavyArForUser}.`,
      userEn: `Direct wing pressure! Pushing ${pawnSquare} knocks right on the fortress around ${enemyKingSquare}, ${targetClauseEn}${heavyEnForUser}.`,
      opponentAr: `جرس إنذار على جناح ملكك! الخصم يدفع ${pawnSquare} ${targetClauseAr} ويستهدف حصنك حول ${enemyKingSquare}${heavyArForOpp}`,
      opponentEn: `Alarm bells on your king's wing! Your opponent pushes ${pawnSquare}, ${targetClauseEn} and targeting your shelter around ${enemyKingSquare}${heavyEnForOpp}`,
      neutralAr: `يصعّد ${sideName} الهجوم على الجناح عبر ${pawnSquare} مستهدفاً حصن الملك في ${enemyKingSquare}.`,
      neutralEn: `${sideName} ramps up the flank attack with ${pawnSquare}, chipping away at the king shelter on ${enemyKingSquare}.`,
    },
    {
      userAr: `دفعة ${pawnSquare} حادة تفتح ثغرة نحو ملك الخصم في ${enemyKingSquare}${attackedShelterSquare ? ` وتضغط مباشرة على بيدق ${attackedShelterSquare}` : ''}${heavyArForUser}.`,
      userEn: `Sharp thrust ${pawnSquare} prying a gap toward the king on ${enemyKingSquare}${attackedShelterSquare ? ` while leaning on ${attackedShelterSquare}` : ''}${heavyEnForUser}.`,
      opponentAr: `هجمة خطيرة على ملكك! نقلة ${pawnSquare} تستدرج بيدقك${attackedShelterSquare ? ` في ${attackedShelterSquare}` : ''} لفتح خطوط نحو ${enemyKingSquare}${heavyArForOpp}`,
      opponentEn: `Dangerous kingside probe! ${pawnSquare} tries to provoke your pawn${attackedShelterSquare ? ` on ${attackedShelterSquare}` : ''} and open lines toward ${enemyKingSquare}${heavyEnForOpp}`,
      neutralAr: `نقلة ${pawnSquare} تضغط على غطاء الملك في ${enemyKingSquare} وتهدّد بفتح عمود ${pawnFile}.`,
      neutralEn: `${pawnSquare} leans on the king cover near ${enemyKingSquare} and threatens to blast open the ${pawnFile}-file.`,
    },
    {
      userAr: `عاصفة بيادق في توقيتها! ${pawnSquare} تُضعف حماية الملك في ${enemyKingSquare} وتمهّد لاقتحام القطع الثقيلة${heavyArForUser}.`,
      userEn: `Well-timed pawn storm! ${pawnSquare} weakens the defenses around ${enemyKingSquare} and clears highways for your heavy pieces${heavyEnForUser}.`,
      opponentAr: `الخصم يطلق عاصفة بيادق عبر ${pawnSquare} ضد ملكك في ${enemyKingSquare}${attackedShelterSquare ? ` مهدّداً ${attackedShelterSquare}` : ''}${heavyArForOpp}`,
      opponentEn: `Your opponent launches a pawn storm with ${pawnSquare} against your king on ${enemyKingSquare}${attackedShelterSquare ? `, hitting ${attackedShelterSquare}` : ''}${heavyEnForOpp}`,
      neutralAr: `عاصفة بيادق من ${sideName} عبر ${pawnSquare} لإضعاف دفاعات الملك في ${enemyKingSquare}.`,
      neutralEn: `Pawn storm by ${sideName} with ${pawnSquare}, loosening the shelter around ${enemyKingSquare}.`,
    },
    {
      userAr: `ضربة جانبية مؤثرة بـ ${pawnSquare}! كل خطوة هنا تقرّب فتح عمود ${pawnFile} مباشرة على ملك الخصم في ${enemyKingSquare}${heavyArForUser}.`,
      userEn: `Punchy flank push ${pawnSquare}! Every step brings an open ${pawnFile}-file closer right against the king on ${enemyKingSquare}${heavyEnForUser}.`,
      opponentAr: `تهديد هجومي صريح بـ ${pawnSquare}! الخصم يحاول فتح عمود ${pawnFile} على ملكك في ${enemyKingSquare}${heavyArForOpp}`,
      opponentEn: `Clear attacking intent with ${pawnSquare}! Your opponent wants to open the ${pawnFile}-file right at your king on ${enemyKingSquare}${heavyEnForOpp}`,
      neutralAr: `يحاول ${sideName} فتح عمود ${pawnFile} عبر ${pawnSquare} لإيصال هجومه إلى الملك في ${enemyKingSquare}.`,
      neutralEn: `${sideName} pushes ${pawnSquare} to prise open the ${pawnFile}-file toward the king on ${enemyKingSquare}.`,
    },
    {
      userAr: `توسّع هجومي شرس عبر ${pawnSquare} ${targetClauseAr} لزعزعة أمان الملك في ${enemyKingSquare}${heavyArForUser}.`,
      userEn: `Fierce attacking push ${pawnSquare}, ${targetClauseEn} to shake up the king's safety on ${enemyKingSquare}${heavyEnForUser}.`,
      opponentAr: `احذر من دفعة ${pawnSquare} — الخصم يطرق حصن ملكك في ${enemyKingSquare} ${targetClauseAr}${heavyArForOpp}`,
      opponentEn: `Stay alert after ${pawnSquare} — your opponent is battering your king shelter on ${enemyKingSquare} by ${targetClauseEn}${heavyEnForOpp}`,
      neutralAr: `دفعة ${pawnSquare} تهزّ أمان الملك في ${enemyKingSquare} وتفتح آفاق الهجوم على الجناح.`,
      neutralEn: `${pawnSquare} tests the king's safety on ${enemyKingSquare} and fuels a dangerous wing attack.`,
    },
  ];

  const chosen = pickCooldownVariant({
    variants,
    gameId,
    ply,
    poolKey: 'ev_king_storm',
  });
  return resolveCopy(chosen, perspective, language);
}

export function formatDirectThreatCopy(params: {
  event: DirectThreatEvent;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  gameId?: string;
  ply: number;
}): string {
  const { event, perspective, language, sideName, gameId, ply } = params;
  const { attackerType, attackerSquare, targetType, targetSquare, isDiscovered, targetIsUndefended } = event;

  const attUserAr = pieceNameArPossessive(attackerType, 'user');
  const attOppAr = pieceNameArPossessive(attackerType, 'opponent');
  const attDefAr = PIECE_AR_DEF[attackerType];
  const tgtUserAr = pieceNameArPossessive(targetType, 'user');
  const tgtOppAr = pieceNameArPossessive(targetType, 'opponent');
  const tgtDefAr = PIECE_AR_DEF[targetType];

  const attEn = PIECE_EN[attackerType];
  const tgtEn = PIECE_EN[targetType];
  const undefAr = targetIsUndefended ? ' غير المحمي' : '';
  const undefEn = targetIsUndefended ? 'undefended ' : '';

  const variants: CopySpec[] = isDiscovered
    ? [
        {
          userAr: `كشف هجومي ذكي! تفتح الطريق أمام ${attUserAr} في ${attackerSquare} لتهديد ${tgtOppAr}${undefAr} في ${targetSquare} مباشرة.`,
          userEn: `Clever discovered threat! You unleash your ${attEn} from ${attackerSquare} directly against the ${undefEn}${tgtEn} on ${targetSquare}.`,
          opponentAr: `انتبه للهجوم المكشوف! فتح الخصم خط ${attOppAr} من ${attackerSquare} مهدّداً ${tgtUserAr}${undefAr} في ${targetSquare}.`,
          opponentEn: `Watch the discovered threat! Your opponent uncovered their ${attEn} on ${attackerSquare}, aiming straight at your ${undefEn}${tgtEn} on ${targetSquare}.`,
          neutralAr: `يكشف ${sideName} خط ${attDefAr} في ${attackerSquare} مهدّداً ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `${sideName} uncovers the ${attEn} on ${attackerSquare}, creating a direct threat against the ${undefEn}${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `نقلة بضربتين! تُخلي المسار لـ${attUserAr} في ${attackerSquare} ليصوّب فوراً نحو ${tgtOppAr} في ${targetSquare}.`,
          userEn: `Two-for-one utility! Clearing the line lets your ${attEn} on ${attackerSquare} take aim at the ${undefEn}${tgtEn} on ${targetSquare}.`,
          opponentAr: `اسأل نفسك: ما التهديد المباشر هنا؟ ${attOppAr} في ${attackerSquare} بات يصوّب نحو ${tgtUserAr}${undefAr} في ${targetSquare}!`,
          opponentEn: `Ask yourself what the direct threat is: the ${attEn} on ${attackerSquare} is now locked onto your ${undefEn}${tgtEn} on ${targetSquare}!`,
          neutralAr: `تفتح النقلة خط ${attDefAr} على ${attackerSquare} لضرب ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `The move opens a clear line for the ${attEn} on ${attackerSquare} to target the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `تمهيد تكتيكي رائع يطلق سراح ${attUserAr} على ${attackerSquare} لمطاردة ${tgtOppAr} في ${targetSquare}.`,
          userEn: `Slick tactical unmasking — your ${attEn} on ${attackerSquare} immediately goes after the ${undefEn}${tgtEn} on ${targetSquare}.`,
          opponentAr: `الخصم يكشف عن تهديد خفي عبر ${attOppAr} في ${attackerSquare} ضد ${tgtUserAr} في ${targetSquare} — احمِ قطعتك أولاً.`,
          opponentEn: `Your opponent reveals a hidden threat from the ${attEn} on ${attackerSquare} against your ${tgtEn} on ${targetSquare} — address it first.`,
          neutralAr: `تهديد مكشوف من ${attDefAr} في ${attackerSquare} نحو ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `Discovered threat from the ${attEn} on ${attackerSquare} aimed at the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `تفعيل مزدوج ممتاز! إبعاد القطعة أيقظ ${attUserAr} في ${attackerSquare} ليفرض تهديداً مباشراً على ${targetSquare}.`,
          userEn: `Great double-duty move! Vacating the line wakes up your ${attEn} on ${attackerSquare} with an instant threat on ${targetSquare}.`,
          opponentAr: `خطر مكشوف على ${targetSquare}! ${attOppAr} من ${attackerSquare} صار يهاجم ${tgtUserAr} بلا عائق.`,
          opponentEn: `Uncovered danger on ${targetSquare}! The ${attEn} from ${attackerSquare} now hits your ${tgtEn} unobstructed.`,
          neutralAr: `إخلاء المسار أيقظ ${attDefAr} في ${attackerSquare} ليهاجم ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `Clearing the path activates the ${attEn} on ${attackerSquare} against the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `تُحرج الخصم بتهديد مكشوف من ${attUserAr} (${attackerSquare}) على ${tgtOppAr} في ${targetSquare} وتكسب به الإيقاع.`,
          userEn: `You put your opponent on the back foot with a discovered strike from ${attackerSquare} onto the ${tgtEn} on ${targetSquare}.`,
          opponentAr: `كشف الخصم خط ${attOppAr} على ${attackerSquare} ليضغط على ${tgtUserAr} في ${targetSquare} ويجبرك على الرد.`,
          opponentEn: `Your opponent unmasks the ${attEn} on ${attackerSquare} to pressure your ${tgtEn} on ${targetSquare} and seize tempo.`,
          neutralAr: `تهديد مكشوف لـ${sideName} يكسب الإيقاع بمهاجمة ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `Discovered attack by ${sideName} gaining tempo against the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `ضربة متناغمة! ${attUserAr} في ${attackerSquare} دخل المعركة فجأة مهدّداً ${tgtOppAr} في ${targetSquare}.`,
          userEn: `Great coordination — your ${attEn} on ${attackerSquare} suddenly joins the fight, threatening the ${tgtEn} on ${targetSquare}.`,
          opponentAr: `انتبه لتناغم قطع الخصم: ${attOppAr} في ${attackerSquare} يستهدف الآن ${tgtUserAr} في ${targetSquare}.`,
          opponentEn: `Watch the opponent's piece harmony: the ${attEn} on ${attackerSquare} now targets your ${tgtEn} on ${targetSquare}.`,
          neutralAr: `دخل ${attDefAr} في ${attackerSquare} على الخط فجأة مهدّداً ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `The ${attEn} on ${attackerSquare} springs to life, threatening the ${tgtEn} on ${targetSquare}.`,
        },
      ]
    : [
        {
          userAr: `توجّه ${attUserAr} إلى ${attackerSquare} مهدّداً ${tgtOppAr}${undefAr} في ${targetSquare} وتجبر خصمك على الرد.`,
          userEn: `You swing your ${attEn} to ${attackerSquare}, threatening the ${undefEn}${tgtEn} on ${targetSquare} and forcing a reaction.`,
          opponentAr: `يوجّه الخصم ${attOppAr} إلى ${attackerSquare} مهدّداً ${tgtUserAr}${undefAr} في ${targetSquare} — لا تغفل عن حماية قطعتك!`,
          opponentEn: `Your opponent directs their ${attEn} to ${attackerSquare}, threatening your ${undefEn}${tgtEn} on ${targetSquare} — keep it safe!`,
          neutralAr: `يوجّه ${sideName} ${attDefAr} إلى ${attackerSquare} مهدّداً ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `${sideName} directs the ${attEn} to ${attackerSquare}, threatening the ${undefEn}${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `نقلة هجومية نشطة! ${attUserAr} على ${attackerSquare} يصوّب مباشرة نحو ${tgtOppAr}${undefAr} في ${targetSquare}.`,
          userEn: `Active attacking move! Your ${attEn} on ${attackerSquare} takes direct aim at the ${undefEn}${tgtEn} on ${targetSquare}.`,
          opponentAr: `انتبه! ${attOppAr} هبط في ${attackerSquare} ليهاجم ${tgtUserAr}${undefAr} في ${targetSquare} بشكل مباشر.`,
          opponentEn: `Heads up! The ${attEn} lands on ${attackerSquare} with a direct threat against your ${undefEn}${tgtEn} on ${targetSquare}.`,
          neutralAr: `نقلة نشطة بـ${attDefAr} إلى ${attackerSquare} تخلق تهديداً فورياً على ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `Active move with the ${attEn} to ${attackerSquare}, creating an immediate threat on the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `تكسب الإيقاع بنزول ${attUserAr} في ${attackerSquare} مع ضغط فوري على ${tgtOppAr} في ${targetSquare}.`,
          userEn: `You seize tempo by landing your ${attEn} on ${attackerSquare} with instant pressure on the ${tgtEn} on ${targetSquare}.`,
          opponentAr: `يسعى الخصم لخطف الإيقاع بـ${attOppAr} على ${attackerSquare}؛ اسأل نفسك: هل ${tgtUserAr} في ${targetSquare} بأمان؟`,
          opponentEn: `Your opponent fights for tempo via ${attackerSquare} — ask yourself: is your ${tgtEn} on ${targetSquare} really safe?`,
          neutralAr: `يكسب ${sideName} الإيقاع بـ${attDefAr} في ${attackerSquare} ضاغطاً على ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `${sideName} grabs tempo on ${attackerSquare}, pressuring the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `مطاردة دقيقة! تُجبر خصمك على الانشغال بـ${tgtOppAr} في ${targetSquare} بعد قفزة ${attUserAr} إلى ${attackerSquare}.`,
          userEn: `Sharp harassment! Putting your ${attEn} on ${attackerSquare} forces your opponent to deal with the ${tgtEn} on ${targetSquare}.`,
          opponentAr: `يضغط الخصم فوراً على ${tgtUserAr}${undefAr} في ${targetSquare} عبر ${attOppAr} في ${attackerSquare}.`,
          opponentEn: `Your opponent puts immediate pressure on your ${undefEn}${tgtEn} on ${targetSquare} with the ${attEn} on ${attackerSquare}.`,
          neutralAr: `يضغط ${attDefAr} من ${attackerSquare} مباشرة على ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `The ${attEn} from ${attackerSquare} immediately targets the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `تهديد عملي ومباشر من ${attackerSquare} على ${tgtOppAr}${undefAr} في ${targetSquare} يُبقيك صاحب المبادرة.`,
          userEn: `Practical, direct threat from ${attackerSquare} against the ${undefEn}${tgtEn} on ${targetSquare}, keeping you in the driver's seat.`,
          opponentAr: `تهديد مباشر على ${targetSquare}! الخصم يحرّك ${attOppAr} إلى ${attackerSquare} لإجبارك على الدفاع عن ${tgtUserAr}.`,
          opponentEn: `Direct threat on ${targetSquare}! Your opponent swings the ${attEn} to ${attackerSquare} to force a defensive reply.`,
          neutralAr: `تهديد مباشر لـ${sideName} من ${attackerSquare} على ${tgtDefAr} في ${targetSquare}.`,
          neutralEn: `Direct threat by ${sideName} from ${attackerSquare} against the ${tgtEn} on ${targetSquare}.`,
        },
        {
          userAr: `خطوة مزدوجة الفائدة: تحسّن موقع ${attUserAr} في ${attackerSquare} وتهدّد ${tgtOppAr} في ${targetSquare} في آنٍ واحد.`,
          userEn: `Double-purpose play: you upgrade your ${attEn} to ${attackerSquare} while hitting the ${tgtEn} on ${targetSquare}.`,
          opponentAr: `الخصم يجمع بين النشاط والهجوم — ${attOppAr} على ${attackerSquare} يطارد ${tgtUserAr} في ${targetSquare}.`,
          opponentEn: `Your opponent blends activity with aggression — the ${attEn} on ${attackerSquare} now hunts your ${tgtEn} on ${targetSquare}.`,
          neutralAr: `يحسّن ${sideName} موقع ${attDefAr} في ${attackerSquare} مع تهديد واضح على ${targetSquare}.`,
          neutralEn: `${sideName} upgrades the ${attEn} to ${attackerSquare} while posing a clear threat on ${targetSquare}.`,
        },
      ];

  const chosen = pickCooldownVariant({
    variants,
    gameId,
    ply,
    poolKey: isDiscovered ? 'ev_disc_threat' : 'ev_direct_threat',
  });
  return resolveCopy(chosen, perspective, language);
}

export function formatBatteryOrFileCopy(params: {
  event: BatteryOrFileEvent;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  gameId?: string;
  ply: number;
}): string {
  const { event, perspective, language, sideName, gameId, ply } = params;

  let variants: CopySpec[];
  let poolKey: string;

  if (event.kind === 'rook_seventh') {
    poolKey = 'ev_rook_7th';
    const r = event.rank!;
    variants = [
      {
        userAr: `غزو كلاسيكي! ${PIECE_AR_YOUR.r} يقتحم الصف ${r} في ${event.square} ليربك بيادق الخصم ويكبّل ملكه.`,
        userEn: `Classic invasion! Your rook storms onto the ${r === 7 ? '7th' : '2nd'} rank at ${event.square}, tying down pawns and king alike.`,
        opponentAr: `انتبه! ${PIECE_AR_HIS.r} اقتحم الصف ${r} في ${event.square} — هذا أخطر مربع للرخ ويجب طرده أو معادلته سريعاً.`,
        opponentEn: `Watch out! Your opponent's rook just invaded the ${r === 7 ? '7th' : '2nd'} rank at ${event.square} — challenge it before it sweeps your pawns.`,
        neutralAr: `اقتحام قوي لـ${sideName} بدخول الرخ إلى الصف ${r} في ${event.square}.`,
        neutralEn: `Strong invasion by ${sideName}, planting the rook on the ${r === 7 ? '7th' : '2nd'} rank at ${event.square}.`,
      },
      {
        userAr: `رخّك في ${event.square} يصبح وحشاً على الصف ${r}! ضغط متواصل على مؤخرة معسكر الخصم.`,
        userEn: `Your rook on ${event.square} turns into a monster on the ${r === 7 ? '7th' : '2nd'} rank, hammering the opponent's back line.`,
        opponentAr: `رخ الخصم في ${event.square} تسلّل إلى الصف ${r} وبدأ يهدد استقرار معسكرك الخلفي.`,
        opponentEn: `Your opponent's rook sneaks onto ${event.square}, threatening to wreak havoc along your back line.`,
        neutralAr: `يدخل رخ ${sideName} الصف ${r} عند ${event.square} فارضاً ضغطاً كبيراً.`,
        neutralEn: `${sideName}'s rook infiltrates to ${event.square}, generating serious pressure.`,
      },
      {
        userAr: `نقلة نشطة جداً تزرع الرخ في ${event.square} على الصف ${r} وتخنق حركة قطع الخصم.`,
        userEn: `Super active rook invasion to ${event.square}, cramping your opponent's entire setup.`,
        opponentAr: `تسلّل مقلق عبر ${event.square}! رخ الخصم على الصف ${r} يقيّد دفاعاتك بشدة.`,
        opponentEn: `Troublesome infiltration at ${event.square}! That rook on your back rank cramps your defenders.`,
        neutralAr: `تسلّل نشط للرخ في ${event.square} يقيّد حركة الدفاع.`,
        neutralEn: `Active rook infiltration at ${event.square}, cramping the defense.`,
      },
      {
        userAr: `تضرب في العمق عبر ${event.square} — الرخ على الصف ${r} يضاعف قيمته ويخلق تهديدات تكتيكية مستمرة.`,
        userEn: `Deep penetration to ${event.square} — a rook on the ${r === 7 ? '7th' : '2nd'} rank doubles in strength.`,
        opponentAr: `الخصم يخترق دفاعاتك بالرخ في ${event.square}؛ راقب بيادقك الخلفية بحذر.`,
        opponentEn: `Your opponent breaks into your camp with the rook on ${event.square} — keep an eye on your base pawns.`,
        neutralAr: `اختراق عميق بالرخ إلى ${event.square} يخلق ضغطاً مستمراً.`,
        neutralEn: `Deep rook penetration to ${event.square} generating lasting pressure.`,
      },
      {
        userAr: `أحسنت! دخولك إلى ${event.square} يفتح موسم صيد البيادق ويضع خصمك في وضع دفاعي صعب.`,
        userEn: `Nice! Landing on ${event.square} puts every back-rank pawn on notice and forces your opponent to defend.`,
        opponentAr: `انتشار هجومي للرخ في ${event.square}؛ اسأل نفسك كيف تطرد هذا الرخ قبل أن يلتهم بيادقك.`,
        opponentEn: `Aggressive rook leap to ${event.square} — ask yourself how to evict it before it starts gobbling pawns.`,
        neutralAr: `دخول هجومي للرخ في ${event.square} يضع الدفاع تحت ضغط مباشر.`,
        neutralEn: `Aggressive rook entry to ${event.square}, putting the defense under direct strain.`,
      },
      {
        userAr: `سيطرة رائعة على الصف ${r} عبر ${event.square} ترفع نشاط قطعك الثقيلة إلى أقصاه.`,
        userEn: `Commanding ${r === 7 ? '7th' : '2nd'}-rank takeover via ${event.square}, maximizing your heavy-piece activity.`,
        opponentAr: `يسيطر الخصم على الصف ${r} عبر ${event.square} ويضاعف من خطورة قطعه الثقيلة.`,
        opponentEn: `Your opponent seizes the ${r === 7 ? '7th' : '2nd'} rank via ${event.square}, supercharging their heavy pieces.`,
        neutralAr: `سيطرة قوية لـ${sideName} على الصف ${r} عبر ${event.square}.`,
        neutralEn: `Commanding rank control by ${sideName} via ${event.square}.`,
      },
    ];
  } else if (event.kind === 'qr_battery_file' || event.kind === 'qr_battery_rank') {
    poolKey = 'ev_qr_battery';
    const lineAr = event.file ? `عمود ${event.file}` : `الصف ${event.rank}`;
    const lineEn = event.file ? `the ${event.file}-file` : `rank ${event.rank}`;
    variants = [
      {
        userAr: `بطارية ثقيلة فتاكة! تجمع وزيرك ورخّك على ${lineAr} (${event.square} و${event.partnerSquare}) لتركيز نيرانك.`,
        userEn: `Lethal heavy-piece battery! You stack queen and rook on ${lineEn} (${event.square} & ${event.partnerSquare}) to focus your firepower.`,
        opponentAr: `انتبه! الخصم يكوّن بطارية وزير ورخ على ${lineAr} (${event.square} و${event.partnerSquare}) — استعد لتأمين نقاط الاختراق.`,
        opponentEn: `Watch out! Your opponent aligns queen and rook on ${lineEn} (${event.square} & ${event.partnerSquare}) — fortify any entry squares.`,
        neutralAr: `يكوّن ${sideName} بطارية ثقيلة (وزير ورخ) على ${lineAr} عبر ${event.square}.`,
        neutralEn: `${sideName} sets up a heavy queen-rook battery along ${lineEn} via ${event.square}.`,
      },
      {
        userAr: `تنسيق مثالي للقطع الثقيلة! اصطفافك في ${event.square} مع ${event.partnerSquare} يحوّل ${lineAr} إلى محور هجومي.`,
        userEn: `Top-notch heavy-piece coordination! Lining up ${event.square} with ${event.partnerSquare} turns ${lineEn} into an attacking highway.`,
        opponentAr: `تجمّع خطير للقطع الثقيلة على ${lineAr} (${event.square} و${event.partnerSquare}) — اسأل نفسك ما المربع الذي يستهدفه الخصم!`,
        opponentEn: `Dangerous heavy-piece buildup on ${lineEn} (${event.square} & ${event.partnerSquare}) — ask yourself which square they want to invade!`,
        neutralAr: `اصطفاف قوي للوزير والرخ على ${lineAr} يعزّز ضغط ${sideName}.`,
        neutralEn: `Powerful queen-rook alignment along ${lineEn} amplifying ${sideName}'s pressure.`,
      },
      {
        userAr: `تضاعف القوة النارية على ${lineAr} عبر ${event.square}؛ بطارية مترابطة يصعب على الخصم التصدي لها.`,
        userEn: `Doubling firepower on ${lineEn} with ${event.square} — a compact battery that's tough to meet.`,
        opponentAr: `الخصم يضاعف نيرانه على ${lineAr} عبر ${event.square}، مما يزيد التوتر في معسكرك.`,
        opponentEn: `Your opponent doubles firepower along ${lineEn} via ${event.square}, turning up the tension.`,
        neutralAr: `مضاعفة القوة النارية لـ${sideName} على ${lineAr} ببطارية متماسكة.`,
        neutralEn: `${sideName} doubles firepower on ${lineEn} with a crisp battery.`,
      },
      {
        userAr: `نقلة ${event.square} تربط قطعتيك الثقيلتين على ${lineAr} وتجهّز لاختراق منظم.`,
        userEn: `${event.square} links your heavy pieces along ${lineEn}, setting the stage for a clean breakthrough.`,
        opponentAr: `احذر من اصطفاف الوزير والرخ على ${lineAr} عبر ${event.square} — أي ثغرة هناك ستكون مكلفة.`,
        opponentEn: `Respect the queen-rook battery on ${lineEn} via ${event.square} — any slip along that line will hurt.`,
        neutralAr: `ربط محكم بين الوزير والرخ على ${lineAr} يمهّد لاختراق قوي.`,
        neutralEn: `Tight queen-rook coordination on ${lineEn} preparing an invasion.`,
      },
      {
        userAr: `شحن هجومي ذكي! تضع ${event.square} خلف ${event.partnerSquare} للسيطرة المطلقة على ${lineAr}.`,
        userEn: `Smart attacking buildup — pairing ${event.square} with ${event.partnerSquare} gives you command of ${lineEn}.`,
        opponentAr: `يشحن الخصم هجومه على ${lineAr} باصطفاف ${event.square} و${event.partnerSquare} — حافظ على حراسة مربعات الدخول.`,
        opponentEn: `Your opponent loads up on ${lineEn} with ${event.square} and ${event.partnerSquare} — guard your entry squares.`,
        neutralAr: `بناء هجومي منظم لـ${sideName} بالسيطرة على ${lineAr}.`,
        neutralEn: `Organized buildup by ${sideName}, stacking power on ${lineEn}.`,
      },
      {
        userAr: `ترتيب هجومي أنيق على ${lineAr} يرفع ضغطك دون أي مجازفة.`,
        userEn: `Sleek battery setup along ${lineEn}, ratcheting up the pressure with zero risk.`,
        opponentAr: `اصطفاف أنيق للخصم على ${lineAr} عبر ${event.square} يُبقي الضغط مستمراً عليك.`,
        opponentEn: `Clean battery by your opponent on ${lineEn} via ${event.square}, keeping steady pressure on you.`,
        neutralAr: `تنظيم هجومي متقن على ${lineAr} عبر ${event.square}.`,
        neutralEn: `Clean heavy-piece battery formed on ${lineEn} via ${event.square}.`,
      },
    ];
  } else if (event.kind === 'qb_battery_diag') {
    poolKey = 'ev_qb_battery';
    variants = [
      {
        userAr: `بطارية وترية خطيرة! توحّد وزيرك وفيلك على الوتر نفسه (${event.square} و${event.partnerSquare}) لفتح تهديدات حادة.`,
        userEn: `Sharp diagonal battery! You unite your queen and bishop (${event.square} & ${event.partnerSquare}) along one laser beam.`,
        opponentAr: `انتبه للبطارية الوترية! الخصم يجمع وزيره وفيله على وتر واحد (${event.square} و${event.partnerSquare}) — راقب المربعات الحساسة حول ملكك.`,
        opponentEn: `Watch the diagonal battery! Your opponent aligns queen and bishop (${event.square} & ${event.partnerSquare}) — check the squares around your king.`,
        neutralAr: `تشكيل بطارية وترية خطيرة (وزير وفيل) لـ${sideName} عبر ${event.square} و${event.partnerSquare}.`,
        neutralEn: `Dangerous queen-bishop diagonal battery formed by ${sideName} via ${event.square} and ${event.partnerSquare}.`,
      },
      {
        userAr: `تناغم رائع بين الوزير والفيل على الوتر عبر ${event.square} يخلق ضغطاً بعيد المدى.`,
        userEn: `Crisp queen-bishop harmony via ${event.square}, projecting long-range pressure across the board.`,
        opponentAr: `الخصم يصوّب وزيره وفيله معاً عبر ${event.square} — اسأل نفسك: أين يصيب هذا الوتر معسكرك؟`,
        opponentEn: `Your opponent aims queen and bishop together via ${event.square} — ask yourself where that diagonal hits your camp.`,
        neutralAr: `تنسيق وتري قوي لـ${sideName} عبر ${event.square} يضاعف الضغط بعيد المدى.`,
        neutralEn: `Strong diagonal coordination by ${sideName} via ${event.square}.`,
      },
      {
        userAr: `تشكيل هجومي مرعب على الوتر بربط ${event.square} مع ${event.partnerSquare} لإرباك دفاع الخصم.`,
        userEn: `Menacing diagonal setup pairing ${event.square} with ${event.partnerSquare} to stretch your opponent's defense.`,
        opponentAr: `بطارية وزير وفيل من الخصم (${event.square} و${event.partnerSquare}) تهدد بإضعاف أوتارك الدفاعية.`,
        opponentEn: `Opponent sets up a queen-bishop battery (${event.square} & ${event.partnerSquare}), testing your diagonal defenses.`,
        neutralAr: `ربط وتري نشط بين ${event.square} و${event.partnerSquare} يعزز فرص الهجوم.`,
        neutralEn: `Active diagonal link between ${event.square} and ${event.partnerSquare} boosting attacking chances.`,
      },
      {
        userAr: `تحالف وتري ذكي عبر ${event.square} يمنحك تهديدات خفية وطويلة المدى ضد الخصم.`,
        userEn: `Smart diagonal alliance via ${event.square}, generating dangerous long-range threats.`,
        opponentAr: `الخصم يبني بطارية وترية عبر ${event.square} — فكّر في إغلاق الوتر أو تحييد أحد قطبيها.`,
        opponentEn: `Your opponent builds a diagonal battery via ${event.square} — consider blunting the diagonal or trading one piece off.`,
        neutralAr: `بطارية وترية متقنة لـ${sideName} عبر ${event.square}.`,
        neutralEn: `Well-crafted diagonal battery by ${sideName} via ${event.square}.`,
      },
      {
        userAr: `تصويب دقيق! اصطفاف ${event.square} مع ${event.partnerSquare} يضاعف فعالية الوتر المفتوح.`,
        userEn: `Laser-focused alignment! Pairing ${event.square} with ${event.partnerSquare} maximizes diagonal power.`,
        opponentAr: `تهديد بعيد المدى يتشكّل عبر ${event.square} و${event.partnerSquare}؛ لا تترك الأوتار مكشوفة.`,
        opponentEn: `Long-range pressure building from ${event.square} and ${event.partnerSquare} — don't leave key diagonals bare.`,
        neutralAr: `اصطفاف وتري دقيق لـ${sideName} يعزّز السيطرة على المربعات الحساسة.`,
        neutralEn: `Accurate diagonal battery by ${sideName} eyeing sensitive squares.`,
      },
      {
        userAr: `خطوة مبدعة تفعّل البطارية الوترية عبر ${event.square} وتضع دفاع الخصم في حالة تأهب.`,
        userEn: `Creative move activating your queen-bishop battery at ${event.square} and putting the defense on high alert.`,
        opponentAr: `الخصم يرفع وتيرة الضغط ببطارية وترية عبر ${event.square}؛ راجع نقاط الضعف على هذا الوتر.`,
        opponentEn: `Your opponent turns up the heat with a diagonal battery at ${event.square} — check any weak points along that line.`,
        neutralAr: `تفعيل بطارية وترية لـ${sideName} يرفع وتيرة اللعب الهجومي.`,
        neutralEn: `${sideName} activates a diagonal battery, raising the attacking tempo.`,
      },
    ];
  } else {
    poolKey = event.kind === 'rook_open_file' ? 'ev_rook_open' : 'ev_rook_semi';
    const f = event.file!;
    const fileDescAr = event.kind === 'rook_open_file' ? `العمود المفتوح ${f}` : `العمود شبه المفتوح ${f}`;
    const fileDescEn = event.kind === 'rook_open_file' ? `the open ${f}-file` : `the semi-open ${f}-file`;
    variants = [
      {
        userAr: `أحسنت! تضع رخّك في ${event.square} للسيطرة على ${fileDescAr} وفتح طريق لاختراق معسكر الخصم.`,
        userEn: `Well played! You swing your rook to ${event.square}, claiming ${fileDescEn} as an invasion highway.`,
        opponentAr: `يستولي الخصم على ${fileDescAr} برخّه في ${event.square} — فكّر هل يمكنك منازعته هذا العمود سريعاً.`,
        opponentEn: `Your opponent claims ${fileDescEn} with the rook on ${event.square} — consider contesting that file before they invade.`,
        neutralAr: `يستولي ${sideName} على ${fileDescAr} بوضع الرخ في ${event.square}.`,
        neutralEn: `${sideName} claims ${fileDescEn} by swinging the rook to ${event.square}.`,
      },
      {
        userAr: `مبدأ شطرنجي ذهبي! الرخ في ${event.square} ينشط بقوة على ${fileDescAr} ويزيد ضغطك المستمر.`,
        userEn: `Golden chess principle! Your rook on ${event.square} springs to life on ${fileDescEn}, keeping steady pressure.`,
        opponentAr: `ينشّط الخصم رخّه على ${fileDescAr} عبر ${event.square} ليحكم سيطرته على الخطوط المفتوحة.`,
        opponentEn: `Your opponent activates their rook on ${fileDescEn} via ${event.square}, aiming to dominate the open lines.`,
        neutralAr: `تفعيل نموذجي للرخ في ${event.square} على ${fileDescAr}.`,
        neutralEn: `Textbook rook activation on ${event.square} along ${fileDescEn}.`,
      },
      {
        userAr: `تحرك عملي ينقل رخّك إلى ${event.square} على ${fileDescAr} ليصبح عنصراً فاعلاً في كل خطة.`,
        userEn: `Practical move bringing your rook onto ${fileDescEn} at ${event.square} so it contributes to every plan.`,
        opponentAr: `رخ الخصم يجد عملاً فورياً على ${fileDescAr} عبر ${event.square} — لا تترك له العمود دون منافسة.`,
        opponentEn: `Your opponent's rook gets right to work on ${fileDescEn} at ${event.square} — don't hand over the file uncontested.`,
        neutralAr: `إدخال فاعل للرخ على ${fileDescAr} عند ${event.square}.`,
        neutralEn: `Effective rook deployment onto ${fileDescEn} at ${event.square}.`,
      },
      {
        userAr: `سيطرة ذكية على ${fileDescAr} عبر ${event.square}؛ الرخ النشط يصنع الفارق في وسط ونهاية المباراة.`,
        userEn: `Smart control of ${fileDescEn} via ${event.square} — an active rook makes all the difference.`,
        opponentAr: `الخصم يفرض نفوذه على ${fileDescAr} بـ ${event.square}؛ احذر من اختراقه نحو صفوفك الخلفية.`,
        opponentEn: `Your opponent asserts control over ${fileDescEn} with ${event.square} — watch for a future invasion.`,
        neutralAr: `سيطرة منظمة لـ${sideName} على ${fileDescAr} عبر ${event.square}.`,
        neutralEn: `Organized control of ${fileDescEn} by ${sideName} via ${event.square}.`,
      },
      {
        userAr: `تفعيل فوري للرخ في ${event.square}! ${fileDescAr} يمنحك الآن محوراً واضحاً للضغط.`,
        userEn: `Instant rook activation on ${event.square}! ${fileDescEn} now gives you a clear avenue of pressure.`,
        opponentAr: `يحجز الخصم ${fileDescAr} برخّه في ${event.square} ليوسّع نشاطه على الرقعة.`,
        opponentEn: `Your opponent stakes a claim on ${fileDescEn} with ${event.square}, expanding their activity.`,
        neutralAr: `يحجز ${sideName} ${fileDescAr} برخّه في ${event.square}.`,
        neutralEn: `${sideName} stakes out ${fileDescEn} with the rook on ${event.square}.`,
      },
      {
        userAr: `نقلة استراتيجية متقنة تُدخل رخّك في قلب الأحداث عبر ${fileDescAr} عند ${event.square}.`,
        userEn: `Clean strategic move bringing your rook right into the action on ${fileDescEn} at ${event.square}.`,
        opponentAr: `نقلة استراتيجية جيدة من الخصم تُفعّل رخّه على ${fileDescAr} في ${event.square}.`,
        opponentEn: `Solid strategic move by your opponent, activating their rook on ${fileDescEn} at ${event.square}.`,
        neutralAr: `نقلة استراتيجية لـ${sideName} تُنشّط الرخ على ${fileDescAr}.`,
        neutralEn: `Strategic move by ${sideName} activating the rook along ${fileDescEn}.`,
      },
    ];
  }

  const chosen = pickCooldownVariant({
    variants,
    gameId,
    ply,
    poolKey,
  });
  return resolveCopy(chosen, perspective, language);
}

export function formatEscapeOrCounterplayCopy(params: {
  event: EscapeOrCounterplayEvent;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  gameId?: string;
  ply: number;
}): string {
  const { event, perspective, language, sideName, gameId, ply } = params;
  const pUserAr = pieceNameArPossessive(event.pieceType, 'user');
  const pOppAr = pieceNameArPossessive(event.pieceType, 'opponent');
  const pDefAr = PIECE_AR_DEF[event.pieceType];
  const pEn = PIECE_EN[event.pieceType];

  if (event.kind === 'counterattack' && event.counterTargetType && event.counterTargetSquare) {
    const tgtOppAr = pieceNameArPossessive(event.counterTargetType, 'opponent');
    const tgtUserAr = pieceNameArPossessive(event.counterTargetType, 'user');
    const tgtDefAr = PIECE_AR_DEF[event.counterTargetType];
    const tgtEn = PIECE_EN[event.counterTargetType];
    const variants: CopySpec[] = [
      {
        userAr: `ردّ هجومي مضاد رائع! بدلاً من التراجع السلبي، توجّه ${pUserAr} إلى ${event.toSquare} مهدّداً ${tgtOppAr} في ${event.counterTargetSquare}.`,
        userEn: `Slick counter-attack! Instead of retreating passively, you swing your ${pEn} to ${event.toSquare}, threatening the ${tgtEn} on ${event.counterTargetSquare}.`,
        opponentAr: `انتبه للهجمة المرتدة! تجاهل الخصم التهديد ووجّه ${pOppAr} إلى ${event.toSquare} مهدّداً ${tgtUserAr} في ${event.counterTargetSquare}!`,
        opponentEn: `Watch the counter-punch! Your opponent ignores the threat and fires their ${pEn} to ${event.toSquare}, hitting your ${tgtEn} on ${event.counterTargetSquare}!`,
        neutralAr: `هجمة مضادة حادة من ${sideName} عبر ${event.toSquare} تهدّد ${tgtDefAr} في ${event.counterTargetSquare}.`,
        neutralEn: `Sharp counter-attack by ${sideName} via ${event.toSquare}, threatening the ${tgtEn} on ${event.counterTargetSquare}.`,
      },
      {
        userAr: `أفضل دفاع هو الهجوم! تردّ على تهديد الخصم بضربة مضادة عبر ${event.toSquare} تستهدف ${tgtOppAr} في ${event.counterTargetSquare}.`,
        userEn: `Best defense is offense! You answer the threat with a counter-strike at ${event.toSquare} targeting the ${tgtEn} on ${event.counterTargetSquare}.`,
        opponentAr: `ردّ شرس من الخصم! يردّ على ضغطك بهجمة مضادة عبر ${event.toSquare} تطال ${tgtUserAr} في ${event.counterTargetSquare}.`,
        opponentEn: `Fierce counterplay! Your opponent answers your pressure by hitting your ${tgtEn} on ${event.counterTargetSquare} from ${event.toSquare}.`,
        neutralAr: `ردّ مضاد نشط من ${sideName} يهاجم ${tgtDefAr} في ${event.counterTargetSquare}.`,
        neutralEn: `Active counter-strike by ${sideName} hitting the ${tgtEn} on ${event.counterTargetSquare}.`,
      },
      {
        userAr: `لعب مضاد جريء عبر ${event.toSquare}! تُربك حسابات خصمك بمهاجمة ${tgtOppAr} في ${event.counterTargetSquare} فوراً.`,
        userEn: `Bold counterplay on ${event.toSquare}! You disrupt your opponent's plans by hitting the ${tgtEn} on ${event.counterTargetSquare}.`,
        opponentAr: `الخصم يخلق لعباً مضاداً حاداً عبر ${event.toSquare} — احسب التبادل بدقة قبل أخذ أي قطعة!`,
        opponentEn: `Your opponent stirs up sharp counterplay on ${event.toSquare} — calculate the captures carefully before grabbing anything!`,
        neutralAr: `لعب مضاد حاد من ${sideName} عبر ${event.toSquare} ضد ${event.counterTargetSquare}.`,
        neutralEn: `Sharp counterplay by ${sideName} via ${event.toSquare} against ${event.counterTargetSquare}.`,
      },
      {
        userAr: `ترفض الاستسلام للضغط وتطلق ضربة مرتدة بـ${pUserAr} على ${event.toSquare} ضد ${event.counterTargetSquare}.`,
        userEn: `Refusing to stay passive, you launch a counter-punch with your ${pEn} on ${event.toSquare} against ${event.counterTargetSquare}.`,
        opponentAr: `يرفض الخصم التراجع ويوجّه ضربة مضادة بـ${pOppAr} إلى ${event.toSquare} تهدّد ${tgtUserAr} في ${event.counterTargetSquare}.`,
        opponentEn: `Refusing to retreat, your opponent counter-attacks with the ${pEn} on ${event.toSquare} against your ${tgtEn} on ${event.counterTargetSquare}.`,
        neutralAr: `ضربة مضادة من ${sideName} عبر ${event.toSquare} تعقّد الموقف.`,
        neutralEn: `Counter-attack by ${sideName} via ${event.toSquare} sharpening the struggle.`,
      },
      {
        userAr: `توازن تكتيكي ذكي! هجومك المضاد على ${event.counterTargetSquare} من ${event.toSquare} يجبر خصمك على إعادة الحساب.`,
        userEn: `Smart tactical balance — counter-attacking ${event.counterTargetSquare} from ${event.toSquare} forces your opponent to recalculate.`,
        opponentAr: `ضربة مرتدة ذكية من الخصم على ${event.counterTargetSquare} تجبرك على التوقف وإعادة الحساب.`,
        opponentEn: `Clever counter-attack on ${event.counterTargetSquare} forcing you to pause and recalculate.`,
        neutralAr: `هجمة مضادة ذكية من ${sideName} نحو ${event.counterTargetSquare}.`,
        neutralEn: `Clever counter-attack by ${sideName} toward ${event.counterTargetSquare}.`,
      },
      {
        userAr: `مبادرة جريئة! تنقل ${pUserAr} إلى ${event.toSquare} وتضع ${tgtOppAr} في ${event.counterTargetSquare} تحت التهديد المباشر.`,
        userEn: `Fearless initiative! Moving your ${pEn} to ${event.toSquare} puts the ${tgtEn} on ${event.counterTargetSquare} under instant fire.`,
        opponentAr: `مبادرة مضادة من الخصم بـ${pOppAr} إلى ${event.toSquare} تضع ${tgtUserAr} في ${event.counterTargetSquare} في مرمى الخطر.`,
        opponentEn: `Counter-initiative from your opponent — the ${pEn} on ${event.toSquare} puts your ${tgtEn} on ${event.counterTargetSquare} in danger.`,
        neutralAr: `مبادرة مضادة من ${sideName} تضع ${tgtDefAr} في ${event.counterTargetSquare} تحت النار.`,
        neutralEn: `Counter-initiative by ${sideName} putting the ${tgtEn} on ${event.counterTargetSquare} under fire.`,
      },
    ];
    return resolveCopy(
      pickCooldownVariant({ variants, gameId, ply, poolKey: 'ev_counterattack' }),
      perspective,
      language
    );
  }

  // Piece escape / rescue
  const variants: CopySpec[] = [
    {
      userAr: `إنقاذ في الوقت المناسب! تسحب ${pUserAr} من الخطر في ${event.fromSquare} إلى مربع آمن في ${event.toSquare}.`,
      userEn: `Timely rescue! You pull your ${pEn} out of danger on ${event.fromSquare} to a safe square at ${event.toSquare}.`,
      opponentAr: `سحب الخصم ${pOppAr} من التهديد في ${event.fromSquare} إلى بر الأمان في ${event.toSquare}.`,
      opponentEn: `Your opponent rescues their ${pEn} from danger on ${event.fromSquare} to safety at ${event.toSquare}.`,
      neutralAr: `ينقذ ${sideName} ${pDefAr} من التهديد في ${event.fromSquare} وينقله بأمان إلى ${event.toSquare}.`,
      neutralEn: `${sideName} rescues the ${pEn} from danger on ${event.fromSquare}, retreating safely to ${event.toSquare}.`,
    },
    {
      userAr: `تراجع حذر وواعٍ يحمي ${pUserAr} من الأسر في ${event.fromSquare} ويعيد تمركزه في ${event.toSquare}.`,
      userEn: `Alert retreat keeping your ${pEn} safe from capture on ${event.fromSquare} and regrouping on ${event.toSquare}.`,
      opponentAr: `تراجع واعٍ من الخصم ينقذ ${pOppAr} من ${event.fromSquare} ويبقيه فاعلاً في ${event.toSquare}.`,
      opponentEn: `Alert retreat by your opponent saving the ${pEn} from ${event.fromSquare} and regrouping on ${event.toSquare}.`,
      neutralAr: `انسحاب آمن لـ${pDefAr} من ${event.fromSquare} إلى ${event.toSquare}.`,
      neutralEn: `Safe retreat of the ${pEn} from ${event.fromSquare} to ${event.toSquare}.`,
    },
    {
      userAr: `يقظة دفاعية ممتازة! تبعد ${pUserAr} عن مرمى النار في ${event.fromSquare} وتستقر في ${event.toSquare}.`,
      userEn: `Sharp defensive awareness — you step your ${pEn} out of the line of fire from ${event.fromSquare} to ${event.toSquare}.`,
      opponentAr: `تنبه الخصم لتهديدك وأبعد ${pOppAr} من ${event.fromSquare} إلى ${event.toSquare} بسلام.`,
      opponentEn: `Your opponent spotted the threat and moved their ${pEn} safely from ${event.fromSquare} to ${event.toSquare}.`,
      neutralAr: `يقظة دفاعية من ${sideName} تُبعد ${pDefAr} من ${event.fromSquare} إلى ${event.toSquare}.`,
      neutralEn: `Good defensive awareness by ${sideName}, moving the ${pEn} safely to ${event.toSquare}.`,
    },
    {
      userAr: `قرار سليم؛ تحفظ قطعتك بإبعاد ${pUserAr} إلى ${event.toSquare} دون أن تمنح الخصم هدفاً مجانياً.`,
      userEn: `Smart move — saving your ${pEn} on ${event.toSquare} avoids giving away a free target.`,
      opponentAr: `يحافظ الخصم على قطعه بإبعاد ${pOppAr} من ${event.fromSquare} إلى ${event.toSquare}.`,
      opponentEn: `Your opponent keeps their pieces intact, retreating the ${pEn} from ${event.fromSquare} to ${event.toSquare}.`,
      neutralAr: `حفاظ سليم على القطع بنقل ${pDefAr} إلى ${event.toSquare}.`,
      neutralEn: `Sensible preservation of material, sliding the ${pEn} to ${event.toSquare}.`,
    },
    {
      userAr: `خطوة وقائية هادئة تُخرج ${pUserAr} من المأزق في ${event.fromSquare} وتُبقيه جاهزاً في ${event.toSquare}.`,
      userEn: `Calm preventive step moving your ${pEn} out of trouble on ${event.fromSquare} and keeping it ready on ${event.toSquare}.`,
      opponentAr: `أخرج الخصم ${pOppAr} من المأزق في ${event.fromSquare} ليحافظ على تماسك قطعه في ${event.toSquare}.`,
      opponentEn: `Your opponent sidesteps trouble on ${event.fromSquare}, keeping the ${pEn} steady on ${event.toSquare}.`,
      neutralAr: `خطوة وقائية تُخرج ${pDefAr} من ${event.fromSquare} إلى ${event.toSquare}.`,
      neutralEn: `Preventive retreat moving the ${pEn} safely to ${event.toSquare}.`,
    },
    {
      userAr: `تفادٍ ذكي للتهديد! ${pUserAr} يغادر ${event.fromSquare} بأمان نحو ${event.toSquare} ليبقي موقفك متماسكاً.`,
      userEn: `Clean sidestep — your ${pEn} leaves ${event.fromSquare} safely for ${event.toSquare}, keeping your camp solid.`,
      opponentAr: `تفادى الخصم التهديد على ${event.fromSquare} ونقل ${pOppAr} إلى ${event.toSquare}.`,
      opponentEn: `Your opponent sidesteps the threat on ${event.fromSquare}, moving their ${pEn} to ${event.toSquare}.`,
      neutralAr: `تفادٍ ناجح للتهديد بنقل ${pDefAr} إلى ${event.toSquare}.`,
      neutralEn: `Clean sidestep of the threat, moving the ${pEn} to ${event.toSquare}.`,
    },
  ];
  return resolveCopy(
    pickCooldownVariant({ variants, gameId, ply, poolKey: 'ev_escape' }),
    perspective,
    language
  );
}

export function formatCentralizationCopy(params: {
  event: PieceCentralizationEvent;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  gameId?: string;
  ply: number;
}): string {
  const { event, perspective, language, sideName, gameId, ply } = params;
  const pUserAr = pieceNameArPossessive(event.pieceType, 'user');
  const pOppAr = pieceNameArPossessive(event.pieceType, 'opponent');
  const pDefAr = PIECE_AR_DEF[event.pieceType];
  const pEn = PIECE_EN[event.pieceType];

  const variants: CopySpec[] = [
    {
      userAr: `تمركز رائع! تنقل ${pUserAr} من مربع سلبي في ${event.fromSquare} إلى قلب الرقعة في ${event.toSquare} ليشعّ نفوذه في كل اتجاه.`,
      userEn: `Great centralization! Your ${pEn} leaps from a passive square on ${event.fromSquare} into the heart of the board at ${event.toSquare}.`,
      opponentAr: `يرفع الخصم فعالية ${pOppAr} بنقله من ${event.fromSquare} إلى قلب الوسط في ${event.toSquare} — راقب نشاطه المتزايد.`,
      opponentEn: `Your opponent supercharges their ${pEn}, moving it from ${event.fromSquare} into the center at ${event.toSquare}.`,
      neutralAr: `تمركز قوي لـ${sideName} بنقل ${pDefAr} من ${event.fromSquare} إلى قلب الوسط في ${event.toSquare}.`,
      neutralEn: `Strong centralization by ${sideName}, rerouting the ${pEn} from ${event.fromSquare} to ${event.toSquare}.`,
    },
    {
      userAr: `ترقية ملموسة لقطعك! ${pUserAr} يتحرّر من ${event.fromSquare} ويفرض حضوره في المربع المركزي ${event.toSquare}.`,
      userEn: `Clear piece upgrade! Your ${pEn} breaks free from ${event.fromSquare} and claims a commanding central post on ${event.toSquare}.`,
      opponentAr: `يحسّن الخصم وضع ${pOppAr} بشكل واضح بنقله من ${event.fromSquare} إلى ${event.toSquare} في وسط الرقعة.`,
      opponentEn: `Your opponent noticeably upgrades their ${pEn}, shifting it from ${event.fromSquare} to the central square ${event.toSquare}.`,
      neutralAr: `ترقية واضحة لـ${pDefAr} بالانتقال من ${event.fromSquare} إلى ${event.toSquare}.`,
      neutralEn: `Clear piece upgrade as the ${pEn} moves from ${event.fromSquare} to ${event.toSquare}.`,
    },
    {
      userAr: `تُشعل نشاط ${pUserAr} بدخوله إلى ${event.toSquare}؛ القطعة في الوسط تتحكم بضعف المربعات مقارنة بالأطراف.`,
      userEn: `You spark your ${pEn} to life on ${event.toSquare} — a centralized piece commands twice as much board.`,
      opponentAr: `ينشّط الخصم ${pOppAr} نحو الوسط في ${event.toSquare} ليوسّع مدى تأثيره على جناحي الرقعة.`,
      opponentEn: `Your opponent activates their ${pEn} into ${event.toSquare}, expanding its reach across both wings.`,
      neutralAr: `تفعيل قوي لـ${pDefAr} في المربع المركزي ${event.toSquare}.`,
      neutralEn: `Strong activation of the ${pEn} on the central square ${event.toSquare}.`,
    },
    {
      userAr: `خطوة ناضجة تُخرج ${pUserAr} من الخلف (${event.fromSquare}) وتضعه في موقع قيادي عند ${event.toSquare}.`,
      userEn: `Mature regrouping — bringing your ${pEn} off ${event.fromSquare} into a commanding spot on ${event.toSquare}.`,
      opponentAr: `يعيد الخصم توجيه ${pOppAr} من ${event.fromSquare} إلى ${event.toSquare} ليزيد نفوذه في قلب الصراع.`,
      opponentEn: `Your opponent reroutes their ${pEn} from ${event.fromSquare} to ${event.toSquare} to tighten their central grip.`,
      neutralAr: `إعادة توجيه متقنة لـ${pDefAr} من ${event.fromSquare} إلى ${event.toSquare}.`,
      neutralEn: `Clean rerouting of the ${pEn} from ${event.fromSquare} into ${event.toSquare}.`,
    },
    {
      userAr: `أحسنت! نقل ${pUserAr} إلى ${event.toSquare} يربط بين جناحي الرقعة ويضاعف خياراتك الهجومية.`,
      userEn: `Nice! Planting your ${pEn} on ${event.toSquare} bridges both wings and multiplies your attacking options.`,
      opponentAr: `يمدّ الخصم نفوذه عبر الوسط بنقل ${pOppAr} إلى ${event.toSquare}؛ فكّر في طرده أو تحييده.`,
      opponentEn: `Your opponent extends their central presence via ${event.toSquare} — look for ways to challenge or trade it.`,
      neutralAr: `يعزّز ${sideName} نفوذه المركزي بدخول ${pDefAr} إلى ${event.toSquare}.`,
      neutralEn: `${sideName} boosts central influence by posting the ${pEn} on ${event.toSquare}.`,
    },
    {
      userAr: `إدخال فاعل لـ${pUserAr} في قلب المعركة عند ${event.toSquare} — هكذا تبني أفضلية موقعية حقيقية.`,
      userEn: `Bringing your ${pEn} right into the thick of the action on ${event.toSquare} — that's how positional edges are built.`,
      opponentAr: `يدخل ${pOppAr} إلى قلب المعركة عند ${event.toSquare} ليرفع ضغط الخصم على الوسط.`,
      opponentEn: `The ${pEn} steps into the heart of the battle at ${event.toSquare}, increasing central pressure.`,
      neutralAr: `دخول نشط لـ${pDefAr} إلى قلب المعركة عند ${event.toSquare}.`,
      neutralEn: `Active entry of the ${pEn} into the center at ${event.toSquare}.`,
    },
  ];

  return resolveCopy(
    pickCooldownVariant({ variants, gameId, ply, poolKey: 'ev_centralize' }),
    perspective,
    language
  );
}

// ============================================================================
// 4. NARRATIVE MOMENTUM COPY BUILDERS (6–8 DISTINCT VARIANTS EACH)
// ============================================================================

export function formatNarrativeMomentumCopy(params: {
  kind: NarrativeMomentumKind;
  perspective: CoachPerspectiveSimple;
  language: AppLanguage;
  sideName: string;
  otherSideName: string;
  bestHintSentence: string;
  punishSan?: string;
  gameId?: string;
  ply: number;
}): string {
  const {
    kind,
    perspective,
    language,
    sideName,
    otherSideName,
    bestHintSentence,
    punishSan,
    gameId,
    ply,
  } = params;

  const oppPunishAr = punishSan ? ` عبر ${punishSan}` : '';
  const oppPunishEn = punishSan ? ` with ${punishSan}` : '';

  if (kind === 'turning_point_throw') {
    const variants: CopySpec[] = [
      {
        userAr: `نقطة تحوّل مؤلمة! كانت المباراة في جيبك، وهذه النقلة أعادت الخصم إلى الحياة.${bestHintSentence}`,
        userEn: `Painful turning point! You had the game in your pocket, and this move brings your opponent right back to life.${bestHintSentence}`,
        opponentAr: `انقلبت الموازين! كانت الكفّة تميل بقوة للخصم، لكن هذه الهفوة أعادتك تماماً إلى أجواء المباراة${oppPunishAr}.`,
        opponentEn: `Huge momentum swing! Your opponent was cruising, and this slip throws you right back into the game${oppPunishEn}.`,
        neutralAr: `نقطة تحوّل درامية! يفرّط ${sideName} في تفوق رابح ويعيد ${otherSideName} إلى المباراة.${bestHintSentence}`,
        neutralEn: `Dramatic turning point! ${sideName} throws away a winning position and lets ${otherSideName} back in.${bestHintSentence}`,
      },
      {
        userAr: `لحظة فارقة ضائعة! تبدّدت أفضليتك الكبيرة فجأة وتحوّل التفوق إلى صراع مفتوح.${bestHintSentence}`,
        userEn: `Crucial moment slipped away! Your commanding lead evaporates into a wide-open battle.${bestHintSentence}`,
        opponentAr: `طوق نجاة ثمين! فرّط الخصم في تفوقه الكبير وفتح لك الباب للعودة${oppPunishAr}.`,
        opponentEn: `Massive lifeline! Your opponent lets a winning edge slip, opening the door for your comeback${oppPunishEn}.`,
        neutralAr: `لحظة فارقة يُبدّد فيها ${sideName} أفضلية رابحة لصالح ${otherSideName}.${bestHintSentence}`,
        neutralEn: `Pivotal slip where ${sideName} squanders a winning advantage.${bestHintSentence}`,
      },
      {
        userAr: `تعثّر مكلف عند خط النهاية! كنت تقود المباراة بثقة قبل أن تمنح خصمك فرصة النجاة.${bestHintSentence}`,
        userEn: `Costly stumble while ahead! You were firmly in control before handing your opponent an escape route.${bestHintSentence}`,
        opponentAr: `تعثّر الخصم في لحظة الحسم ومنحك فرصة ذهبية لقلب الطاولة${oppPunishAr}!`,
        opponentEn: `Your opponent stumbled right when ahead, handing you a golden shot to turn the tables${oppPunishEn}!`,
        neutralAr: `تعثّر مكلف من ${sideName} يقلب مسار مباراة كانت شبه محسومة.${bestHintSentence}`,
        neutralEn: `Costly stumble by ${sideName}, flipping a nearly decided game.${bestHintSentence}`,
      },
      {
        userAr: `آه — هدية غير مقصودة في لحظة التفوق! عاد التوتر للرقعة بعد أن كانت الكلمة العليا لك.${bestHintSentence}`,
        userEn: `Ouch — an unintended gift while winning! Tension floods back onto the board after you held all the cards.${bestHintSentence}`,
        opponentAr: `هدية غير متوقعة من الخصم! تبدّدت سيطرته وعادت فرصك بقوة${oppPunishAr}.`,
        opponentEn: `Unexpected gift from your opponent! Their grip loosens and your chances surge back${oppPunishEn}.`,
        neutralAr: `هدية مكلفة من ${sideName} تعيد التوازن بعد سيطرة واضحة.${bestHintSentence}`,
        neutralEn: `Costly gift by ${sideName} erasing a commanding advantage.${bestHintSentence}`,
      },
      {
        userAr: `أفلتت السيطرة في نقلة واحدة! كنت تحتاج الهدوء لتحويل الأفضلية لا منح الخصم متنفساً.${bestHintSentence}`,
        userEn: `Control slipped in a single move! Steady conversion was all you needed instead of offering counterplay.${bestHintSentence}`,
        opponentAr: `فقد الخصم تركيزه في لحظة الحسم — استثمر هذا التحوّل فوراً${oppPunishAr}!`,
        opponentEn: `Your opponent lost focus at the critical moment — seize the swing right now${oppPunishEn}!`,
        neutralAr: `يفقد ${sideName} السيطرة في نقلة واحدة ويعيد ${otherSideName} للصراع.${bestHintSentence}`,
        neutralEn: `${sideName} loses control in a single move, reviving ${otherSideName}'s chances.${bestHintSentence}`,
      },
      {
        userAr: `منعطف حاد في المباراة! تفوقك الكبير تراجع فجأة وباتت النتيجة معلّقة من جديد.${bestHintSentence}`,
        userEn: `Sharp plot twist! Your big advantage vanishes suddenly and the game is back on a knife-edge.${bestHintSentence}`,
        opponentAr: `منعطف حاد لصالحك! أضاع الخصم أفضليته الواضحة وأعاد لك الأمل كاملاً${oppPunishAr}.`,
        opponentEn: `Big plot twist in your favor! Your opponent gave away a clear lead and revived your chances${oppPunishEn}.`,
        neutralAr: `منعطف حاد يبدّد تفوق ${sideName} ويعيد الإثارة للمباراة.${bestHintSentence}`,
        neutralEn: `Sharp plot twist erasing ${sideName}'s clear lead.${bestHintSentence}`,
      },
    ];
    return resolveCopy(
      pickCooldownVariant({ variants, gameId, ply, poolKey: 'nar_throw' }),
      perspective,
      language
    );
  }

  if (kind === 'comeback_punishment') {
    const variants: CopySpec[] = [
      {
        userAr: 'اقتناص رائع! استغللت هفوة الخصم فوراً وقلبت الطاولة لصالحك.',
        userEn: 'Clinical punishment! You pounced on your opponent’s slip and flipped the tables your way.',
        opponentAr: 'اقتنص الخصم هفوتك السابقة ببرود وفرض أفضليته على الرقعة.',
        opponentEn: 'Your opponent ruthlessly punished your previous slip and seized control.',
        neutralAr: `استغل ${sideName} هفوة ${otherSideName} السابقة فوراً وحسم المبادرة لصالحه.`,
        neutralEn: `${sideName} immediately capitalizes on ${otherSideName}'s slip to seize the upper hand.`,
      },
      {
        userAr: 'لا رحمة! قرأت خطأ خصمك بدقة وجنيت ثماره مباشرة على الرقعة.',
        userEn: 'No mercy! You spotted your opponent’s error right away and cashed in cleanly.',
        opponentAr: 'لم يفوّت الخصم الفرصة — عاقب نقلتك السابقة بدقة وأحكم قبضته.',
        opponentEn: 'Your opponent didn’t miss — they punished your last move cleanly and took charge.',
        neutralAr: `ردّ حاسم من ${sideName} يعاقب خطأ ${otherSideName} دون تردّد.`,
        neutralEn: `Crisp punishment by ${sideName}, making ${otherSideName} pay immediately.`,
      },
      {
        userAr: 'ضربة عقابية متقنة! حوّلت تعثّر خصمك إلى أفضلية ملموسة بين يديك.',
        userEn: 'Textbook punishment! You converted your opponent’s stumble into a tangible edge.',
        opponentAr: 'عقاب فوري من الخصم يترجم خطأك السابق إلى ضغط حقيقي عليك.',
        opponentEn: 'Immediate punishment as your opponent turns your last mistake into real pressure.',
        neutralAr: `يترجم ${sideName} تعثّر ${otherSideName} إلى أفضلية واضحة.`,
        neutralEn: `${sideName} translates ${otherSideName}'s stumble into a clear advantage.`,
      },
      {
        userAr: 'يقظة بطل! التقطت الهفوة في لحظتها وانتزعت زمام المباراة بجدارة.',
        userEn: 'Champion’s alertness! You caught the mistake on the spot and took over the game.',
        opponentAr: 'التقط الخصم هفوتك في توقيتها وانتزع زمام المبادرة منك.',
        opponentEn: 'Your opponent caught your slip on cue and wrestled away the initiative.',
        neutralAr: `يقظة عالية من ${sideName} تنتزع المبادرة فور تعثّر ${otherSideName}.`,
        neutralEn: `Sharp alertness by ${sideName}, seizing control right after ${otherSideName}'s error.`,
      },
      {
        userAr: 'انقضاض سريع ودقيق! لم تمنح خصمك ثانية لتدارك خطئه السابق.',
        userEn: 'Fast, accurate pounce! You didn’t give your opponent a breath to recover from their slip.',
        opponentAr: 'انقضّ الخصم سريعاً ولم يمنحك فرصة لتصحيح النقلة السابقة.',
        opponentEn: 'Your opponent pounced quickly, leaving you no time to patch up the previous slip.',
        neutralAr: `انقضاض سريع من ${sideName} يحسم العقاب على الخطأ السابق.`,
        neutralEn: `Quick pounce by ${sideName}, punishing the previous inaccuracy cleanly.`,
      },
      {
        userAr: 'قلبٌ مثالي للموازين! معاقبة ذكية تجعل خصمك يندم على نقلته الماضية.',
        userEn: 'Masterful turnaround! A sharp strike that makes your opponent regret their last move.',
        opponentAr: 'ردّ مؤلم من الخصم يستثمر خطأك السابق ويميل بالكفّة لصالحه.',
        opponentEn: 'Stinging reply by your opponent exploiting your previous mistake.',
        neutralAr: `معاقبة دقيقة من ${sideName} تميل بالموازين بوضوح لصالحه.`,
        neutralEn: `Accurate punishment by ${sideName}, tipping the balance decisively.`,
      },
    ];
    return resolveCopy(
      pickCooldownVariant({ variants, gameId, ply, poolKey: 'nar_punish' }),
      perspective,
      language
    );
  }

  if (kind === 'ice_cold_defense') {
    const variants: CopySpec[] = [
      {
        userAr: 'دفاع برباطة جأش! نقلة دقيقة تُبقيك صامداً رغم ضغط الخصم الشديد.',
        userEn: 'Ice-cold defense! A precise move that keeps you standing tall under heavy pressure.',
        opponentAr: 'دفاع عنيد من الخصم — وجد أدق نقلة ليصمد أمام ضغطك ويؤجّل الحسم.',
        opponentEn: 'Ice-cold defense from your opponent — they found the toughest reply to stay alive.',
        neutralAr: `دفاع برباطة جأش من ${sideName} يحفظ صموده رغم الضغط الشديد.`,
        neutralEn: `Composed, ice-cold defense by ${sideName}, holding firm under heavy fire.`,
      },
      {
        userAr: 'أعصاب من فولاذ! تحت الضغط تختار الردّ الأدق ولا تمنح خصمك طريقاً سهلاً للحسم.',
        userEn: 'Nerves of steel! Under fire, you find the sharpest reply and refuse to fold.',
        opponentAr: 'صمود صلب من الخصم تحت الضغط — ستحتاج صبراً ودقة لاختراق دفاعه.',
        opponentEn: 'Stubborn resilience from your opponent — you’ll need patience and precision to break through.',
        neutralAr: `صمود لافت من ${sideName} باختيار الردّ الدفاعي الأدق تحت الضغط.`,
        neutralEn: `Resilient play by ${sideName}, finding the most accurate defensive resource.`,
      },
      {
        userAr: 'مقاومة ذكية وعنيدة! هذه بالضبط النقلة التي تبقي فرص العودة حيّة في موقف صعب.',
        userEn: 'Resourceful, gritty resistance! This is the exact move that keeps comeback hopes alive.',
        opponentAr: 'مقاومة عنيدة من الخصم تُبقي المباراة حيّة رغم أفضليتك الواضحة.',
        opponentEn: 'Gritty resistance from your opponent, keeping the fight alive despite your advantage.',
        neutralAr: `مقاومة ذكية من ${sideName} تُبقي أمل العودة قائماً.`,
        neutralEn: `Resourceful defense by ${sideName}, keeping fighting chances alive.`,
      },
      {
        userAr: 'ثبات رائع في العاصفة! تتفادى الانهيار وتجبر خصمك على إثبات أفضليته نقلة بعد نقلة.',
        userEn: 'Calm in the storm! You dodge collapse and force your opponent to prove their edge move by move.',
        opponentAr: 'حافظ الخصم على هدوئه في موقف عصيب ووجد مورداً دفاعياً يصعّب مهمتك.',
        opponentEn: 'Your opponent stayed calm in a tough spot and found a resource that makes you work.',
        neutralAr: `ثبات دفاعي ممتاز من ${sideName} يصعّب مهمة ${otherSideName}.`,
        neutralEn: `Steady defense by ${sideName}, forcing ${otherSideName} to work for the win.`,
      },
      {
        userAr: 'مورد دفاعي ثمين! تتماسك دفاعياً وتنتظر أي تسرّع من خصمك لقلب الموازين.',
        userEn: 'Valuable defensive resource! You hold the fort and wait for any impatience from your opponent.',
        opponentAr: 'وجد الخصم أفضل ردّ دفاعي متاح ليتماسك أمام هجومك.',
        opponentEn: 'Your opponent dug up the best available defense to hold together against your attack.',
        neutralAr: `مورد دفاعي دقيق من ${sideName} يمنع الانهيار الفوري.`,
        neutralEn: `Key defensive resource by ${sideName}, preventing an immediate collapse.`,
      },
      {
        userAr: 'انضباط دفاعي عالٍ! لا تهتزّ أمام الضغط وتختار أدق خط للحفاظ على تماسك معسكرك.',
        userEn: 'Disciplined defending! You keep your cool and choose the cleanest line to hold your camp together.',
        opponentAr: 'انضباط دفاعي جيد من الخصم يؤخر اختراقك ويبقي الصراع مفتوحاً.',
        opponentEn: 'Disciplined defense by your opponent, delaying your breakthrough.',
        neutralAr: `انضباط دفاعي متقن من ${sideName} في موقف حرج.`,
        neutralEn: `Disciplined defense by ${sideName} in a critical spot.`,
      },
    ];
    return resolveCopy(
      pickCooldownVariant({ variants, gameId, ply, poolKey: 'nar_defense' }),
      perspective,
      language
    );
  }

  // relentless_pressure
  const variants: CopySpec[] = [
    {
      userAr: 'إحكام رائع للقبضة! تواصل الضغط بدقة ولا تترك لخصمك ذرّة أمل في العودة.',
      userEn: 'Relentless precision! You tighten the grip and leave your opponent zero hope of counterplay.',
      opponentAr: 'خطر متصاعد! الخصم يحكم قبضته بنقلة دقيقة ولا يترك لك أي متنفس — ابحث عن أي مورد مضاد.',
      opponentEn: 'Mounting danger! Your opponent tightens the screws with ruthless accuracy — hunt for any counterplay.',
      neutralAr: `يُحكم ${sideName} قبضته بنقلة دقيقة تعمّق تفوقه الحاسم.`,
      neutralEn: `${sideName} tightens the grip with a ruthless move, deepening a decisive advantage.`,
    },
    {
      userAr: 'تحويل نظيف للأفضلية! تلعب بثقة الكبار وتخنق كل محاولات المقاومة.',
      userEn: 'Clinical conversion! Confident, composed play that snuffs out every hint of resistance.',
      opponentAr: 'الخصم يحوّل أفضليته ببرود ودقة متناهية — موقفك يزداد حرجاً.',
      opponentEn: 'Your opponent is converting with icy precision — your position is growing critical.',
      neutralAr: `تحويل نظيف ومنضبط للأفضلية من ${sideName} يخنق المقاومة.`,
      neutralEn: `Clean, composed conversion by ${sideName}, extinguishing resistance.`,
    },
    {
      userAr: 'ضغط متواصل بلا هوادة! كل نقلة دقيقة هنا تقرّب لحظة الاستسلام خطوة إضافية.',
      userEn: 'Unrelenting pressure! Every accurate move brings the finish line one step closer.',
      opponentAr: 'ضغط خانق من الخصم! نقلة دقيقة أخرى تقرّبه من حسم المباراة لصالحه.',
      opponentEn: 'Suffocating pressure from your opponent — another precise move brings them closer to the win.',
      neutralAr: `ضغط متواصل من ${sideName} يقرّب المباراة من الحسم.`,
      neutralEn: `Unrelenting pressure by ${sideName}, steering the game straight to a win.`,
    },
    {
      userAr: 'قيادة حاسمة للمباراة! تحافظ على تفوقك الكاسح دون أي استعجال أو مخاطرة زائدة.',
      userEn: 'Commanding finish! You protect your crushing edge with zero rush or needless risk.',
      opponentAr: 'يدير الخصم تفوقه بذكاء وهدوء، ما يجعل مهمتك الدفاعية شديدة الصعوبة.',
      opponentEn: 'Your opponent manages their crushing edge calmly, making defense a real uphill battle.',
      neutralAr: `إدارة حاسمة للتفوق من ${sideName} دون منح أي فرص مضادة.`,
      neutralEn: `Commanding management of a winning advantage by ${sideName}.`,
    },
    {
      userAr: 'أداء متقن على طريق الفوز! تشدّد الخناق وتغلق آخر نافذة للمناورة أمام الخصم.',
      userEn: 'Smooth sailing to the win! You tighten the vice and slam shut the last escape hatch.',
      opponentAr: 'يغلق الخصم آخر منافذ المناورة أمامك بنقلة دقيقة وموجعة.',
      opponentEn: 'Your opponent shuts down your last escape hatch with a crisp, stinging move.',
      neutralAr: `يغلق ${sideName} منافذ النجاة أمام ${otherSideName} بنقلة دقيقة.`,
      neutralEn: `${sideName} seals off the last avenues of escape for ${otherSideName}.`,
    },
    {
      userAr: 'سيطرة مطلقة على مجريات اللعب! نقلة عملية تحفظ تفوقك وتضاعف معاناة الخصم.',
      userEn: 'Total command of the board! A practical killer move keeping your opponent under maximum strain.',
      opponentAr: 'سيطرة كاملة للخصم على الإيقاع — كل مربع بات تحت ضغطه المباشر.',
      opponentEn: 'Your opponent holds total command of the board — every square is under heavy strain.',
      neutralAr: `سيطرة مطلقة لـ${sideName} تعزّز تفوقه الكاسح.`,
      neutralEn: `Total command by ${sideName}, reinforcing a winning position.`,
    },
  ];
  return resolveCopy(
    pickCooldownVariant({ variants, gameId, ply, poolKey: 'nar_pressure' }),
    perspective,
    language
  );
}

import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { AnalyzedGame, AppLanguage, MoveClassification, PlayerColor } from '../types/chess';
import { GameClockTimeline } from './clockRadar';

export type BoardPaletteId = 'warm-wood' | 'slate-blue' | 'muted-olive';
export type PieceStyleId = 'classic' | 'modern';

export interface BoardPaletteMeta {
  id: BoardPaletteId;
  labelAr: string;
  labelEn: string;
  lightHex: string;
  darkHex: string;
}

export const BOARD_PALETTES: readonly BoardPaletteMeta[] = [
  {
    id: 'warm-wood',
    labelAr: 'خشبي دافئ',
    labelEn: 'Warm Wood',
    lightHex: '#F4ECE0',
    darkHex: '#8B7D6B',
  },
  {
    id: 'slate-blue',
    labelAr: 'رمادي كحلي',
    labelEn: 'Slate Blue',
    lightHex: '#E4E8EE',
    darkHex: '#7C90A6',
  },
  {
    id: 'muted-olive',
    labelAr: 'زيتوني كلاسيكي',
    labelEn: 'Muted Olive',
    lightHex: '#EAEBD8',
    darkHex: '#7B926A',
  },
] as const;

export const PIECE_STYLES: ReadonlyArray<{
  id: PieceStyleId;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'classic', labelAr: 'كلاسيكي', labelEn: 'Classic' },
  { id: 'modern', labelAr: 'عصري', labelEn: 'Modern' },
] as const;

const BOARD_PALETTE_STORAGE_KEY = 'chessmind_board_palette';
const PIECE_STYLE_STORAGE_KEY = 'chessmind_piece_style';

export interface BoardAppearanceState {
  boardPalette: BoardPaletteId;
  pieceStyle: PieceStyleId;
}

let cachedAppearance: BoardAppearanceState | null = null;
const appearanceSubscribers = new Set<(state: BoardAppearanceState) => void>();

function isValidPalette(val: string | null): val is BoardPaletteId {
  return val === 'warm-wood' || val === 'slate-blue' || val === 'muted-olive';
}

function isValidPieceStyle(val: string | null): val is PieceStyleId {
  return val === 'classic' || val === 'modern';
}

function applyBoardPaletteAttribute(palette: BoardPaletteId): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.boardPalette = palette;
  }
}

export function getBoardAppearance(): BoardAppearanceState {
  if (cachedAppearance) return cachedAppearance;
  let boardPalette: BoardPaletteId = 'warm-wood';
  let pieceStyle: PieceStyleId = 'classic';
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedPal = window.localStorage.getItem(BOARD_PALETTE_STORAGE_KEY);
      const storedPiece = window.localStorage.getItem(PIECE_STYLE_STORAGE_KEY);
      if (isValidPalette(storedPal)) boardPalette = storedPal;
      if (isValidPieceStyle(storedPiece)) pieceStyle = storedPiece;
    }
  } catch {
    // Ignore storage restriction
  }
  cachedAppearance = { boardPalette, pieceStyle };
  applyBoardPaletteAttribute(boardPalette);
  return cachedAppearance;
}

export function setBoardPalette(boardPalette: BoardPaletteId): void {
  const current = getBoardAppearance();
  const next: BoardAppearanceState = { ...current, boardPalette };
  cachedAppearance = next;
  applyBoardPaletteAttribute(boardPalette);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BOARD_PALETTE_STORAGE_KEY, boardPalette);
    }
  } catch {
    // Ignore storage restriction
  }
  for (const listener of appearanceSubscribers) {
    listener(next);
  }
}

export function setPieceStyle(pieceStyle: PieceStyleId): void {
  const current = getBoardAppearance();
  const next: BoardAppearanceState = { ...current, pieceStyle };
  cachedAppearance = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PIECE_STYLE_STORAGE_KEY, pieceStyle);
    }
  } catch {
    // Ignore storage restriction
  }
  for (const listener of appearanceSubscribers) {
    listener(next);
  }
}

export function useBoardAppearance(): {
  boardPalette: BoardPaletteId;
  pieceStyle: PieceStyleId;
  setBoardPalette: (p: BoardPaletteId) => void;
  setPieceStyle: (s: PieceStyleId) => void;
} {
  const [state, setState] = useState<BoardAppearanceState>(() => getBoardAppearance());

  useEffect(() => {
    applyBoardPaletteAttribute(state.boardPalette);
    const onUpdate = (next: BoardAppearanceState) => setState(next);
    appearanceSubscribers.add(onUpdate);
    return () => {
      appearanceSubscribers.delete(onUpdate);
    };
  }, [state.boardPalette]);

  return {
    boardPalette: state.boardPalette,
    pieceStyle: state.pieceStyle,
    setBoardPalette,
    setPieceStyle,
  };
}

// ============================================================================
// Material & Captured Pieces Calculation (Pure, FEN-based)
// ============================================================================

export type CapturedPieceType = 'q' | 'r' | 'b' | 'n' | 'p';

const STARTING_COUNTS: Record<CapturedPieceType, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const MATERIAL_VALUES: Record<CapturedPieceType, number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

const CAPTURE_SORT_ORDER: readonly CapturedPieceType[] = ['q', 'r', 'b', 'n', 'p'];

export interface MaterialAndCapturesSnapshot {
  /** Black pieces captured by White (displayed on White's player bar) */
  capturedByWhite: CapturedPieceType[];
  /** White pieces captured by Black (displayed on Black's player bar) */
  capturedByBlack: CapturedPieceType[];
  /** Net positive material lead for White (0 if equal or behind) */
  whiteAdvantage: number;
  /** Net positive material lead for Black (0 if equal or behind) */
  blackAdvantage: number;
}

export function computeMaterialAndCaptures(fen: string): MaterialAndCapturesSnapshot {
  const whiteRemaining: Record<CapturedPieceType, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const blackRemaining: Record<CapturedPieceType, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };

  try {
    const chess = new Chess(fen);
    const grid = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = grid[r][c];
        if (!cell || cell.type === 'k') continue;
        const t = cell.type as CapturedPieceType;
        if (cell.color === 'w') {
          whiteRemaining[t]++;
        } else {
          blackRemaining[t]++;
        }
      }
    }
  } catch {
    return {
      capturedByWhite: [],
      capturedByBlack: [],
      whiteAdvantage: 0,
      blackAdvantage: 0,
    };
  }

  const capturedByWhite: CapturedPieceType[] = [];
  const capturedByBlack: CapturedPieceType[] = [];
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const t of CAPTURE_SORT_ORDER) {
    whiteMaterial += whiteRemaining[t] * MATERIAL_VALUES[t];
    blackMaterial += blackRemaining[t] * MATERIAL_VALUES[t];

    const missingBlack = Math.max(0, STARTING_COUNTS[t] - blackRemaining[t]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(t);

    const missingWhite = Math.max(0, STARTING_COUNTS[t] - whiteRemaining[t]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(t);
  }

  const diff = whiteMaterial - blackMaterial;
  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: diff > 0 ? diff : 0,
    blackAdvantage: diff < 0 ? -diff : 0,
  };
}

// ============================================================================
// Live Ply Clock Snapshot & Compact Formatters
// ============================================================================

export type ClockUrgency = 'normal' | 'low' | 'critical';

export interface PlyPlayerClocks {
  hasClockData: boolean;
  whiteClockSec: number | null;
  blackClockSec: number | null;
  whiteTimeSpentSec: number | null;
  blackTimeSpentSec: number | null;
  lastMoverColor: PlayerColor | null;
}

export function computePlyPlayerClocks(
  game: Pick<AnalyzedGame, 'moves'>,
  clockTimeline: GameClockTimeline,
  currentPly: number
): PlyPlayerClocks {
  if (!clockTimeline.hasClockData) {
    return {
      hasClockData: false,
      whiteClockSec: null,
      blackClockSec: null,
      whiteTimeSpentSec: null,
      blackTimeSpentSec: null,
      lastMoverColor: null,
    };
  }

  const baseSec =
    clockTimeline.effectiveBaseTimeSec > 0 ? clockTimeline.effectiveBaseTimeSec : null;

  let whiteClockSec: number | null = baseSec;
  let blackClockSec: number | null = baseSec;
  let whiteTimeSpentSec: number | null = null;
  let blackTimeSpentSec: number | null = null;
  let lastMoverColor: PlayerColor | null = null;

  const clampedPly = Math.max(0, Math.min(game.moves.length, Math.trunc(currentPly)));

  for (let i = 0; i < clampedPly; i++) {
    const m = game.moves[i];
    const entry = clockTimeline.byPly[m.ply];
    const clk = entry?.clockRemainingSec ?? m.clockSeconds ?? null;
    if (m.color === 'white' && clk !== null) {
      whiteClockSec = clk;
    } else if (m.color === 'black' && clk !== null) {
      blackClockSec = clk;
    }
  }

  if (clampedPly >= 1) {
    const activeMove = game.moves[clampedPly - 1];
    if (activeMove) {
      lastMoverColor = activeMove.color;
      const entry = clockTimeline.byPly[activeMove.ply];
      const spent = entry?.timeSpentSec ?? activeMove.timeSpentSeconds ?? null;
      if (activeMove.color === 'white') {
        whiteTimeSpentSec = spent;
      } else {
        blackTimeSpentSec = spent;
      }
    }
  }

  return {
    hasClockData: true,
    whiteClockSec,
    blackClockSec,
    whiteTimeSpentSec,
    blackTimeSpentSec,
    lastMoverColor,
  };
}

export function formatClockDisplay(seconds: number | null): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return '--:--';
  }
  const safe = Math.max(0, seconds);
  if (safe < 10 && safe > 0 && Math.abs(safe - Math.round(safe)) >= 0.05) {
    return `0:0${safe.toFixed(1)}`;
  }
  const whole = Math.floor(safe);
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad2(mins)}:${pad2(secs)}`;
  }
  return `${mins}:${pad2(secs)}`;
}

export function formatTimeSpentMicro(seconds: number | null, language: AppLanguage = 'en'): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '';
  }
  if (seconds < 1) {
    const tenths = Math.max(0.1, Number(seconds.toFixed(1)));
    return language === 'ar' ? `${tenths}ث` : `${tenths}s`;
  }
  const whole = Math.round(seconds);
  if (whole < 60) {
    return language === 'ar' ? `${whole}ث` : `${whole}s`;
  }
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  if (language === 'ar') {
    return rem > 0 ? `${mins}د${rem}ث` : `${mins}د`;
  }
  return rem > 0 ? `${mins}m${rem}s` : `${mins}m`;
}

export function getClockUrgency(seconds: number | null): ClockUrgency {
  if (seconds === null || !Number.isFinite(seconds)) return 'normal';
  if (seconds <= 10) return 'critical';
  if (seconds <= 30) return 'low';
  return 'normal';
}

// ============================================================================
// Smooth Piece Slide Offset & On-Board Classification Badge Mapping
// ============================================================================

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export interface SlideOffsetPercent {
  dxPct: number;
  dyPct: number;
}

/**
 * Computes the CSS translate offset (in multiples of the square width/height, as percentages)
 * from `toSq` back to `fromSq` so animating from (dxPct%, dyPct%) -> (0, 0) smoothly slides
 * the moved piece across the board in 140ms.
 */
export function computeSlideOffsetPercent(
  fromSq: string | null | undefined,
  toSq: string | null | undefined,
  orientation: PlayerColor
): SlideOffsetPercent | null {
  if (!fromSq || !toSq || fromSq.length < 2 || toSq.length < 2 || fromSq === toSq) {
    return null;
  }
  const fFrom = FILES.indexOf(fromSq[0].toLowerCase());
  const rFrom = RANKS.indexOf(fromSq[1]);
  const fTo = FILES.indexOf(toSq[0].toLowerCase());
  const rTo = RANKS.indexOf(toSq[1]);
  if (fFrom < 0 || rFrom < 0 || fTo < 0 || rTo < 0) return null;

  const colFrom = orientation === 'white' ? fFrom : 7 - fFrom;
  const rowFrom = orientation === 'white' ? rFrom : 7 - rFrom;
  const colTo = orientation === 'white' ? fTo : 7 - fTo;
  const rowTo = orientation === 'white' ? rTo : 7 - rTo;

  // Piece wrapper is 84% of square size, so 1 square travel = (100 / 0.84) ~= 119.05% of piece box
  const scalePerSquare = 100 / 0.84;
  return {
    dxPct: Number(((colFrom - colTo) * scalePerSquare).toFixed(2)),
    dyPct: Number(((rowFrom - rowTo) * scalePerSquare).toFixed(2)),
  };
}

/**
 * Returns the secondary Rook slide (fromSq -> toSq) when a King castling move occurred.
 */
export function getCastlingRookSlide(
  kingFrom: string | null,
  kingTo: string | null,
  pieceOnToSq?: string
): { from: string; to: string } | null {
  if (!kingFrom || !kingTo || !pieceOnToSq || !pieceOnToSq.endsWith('K')) return null;
  if (kingFrom === 'e1' && kingTo === 'g1') return { from: 'h1', to: 'f1' };
  if (kingFrom === 'e1' && kingTo === 'c1') return { from: 'a1', to: 'd1' };
  if (kingFrom === 'e8' && kingTo === 'g8') return { from: 'h8', to: 'f8' };
  if (kingFrom === 'e8' && kingTo === 'c8') return { from: 'a8', to: 'd8' };
  return null;
}

export type OnBoardBadgeKind =
  | 'great'
  | 'great-special'
  | 'best'
  | 'forced'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export function resolveOnBoardBadgeKind(params: {
  classification?: MoveClassification;
  isBookMove?: boolean;
  greatMoveSpecial?: 'sacrifice' | 'mate' | null;
  isAntiSpoilerActive: boolean;
}): OnBoardBadgeKind | null {
  if (params.isAntiSpoilerActive) return null;
  if (params.isBookMove) return 'book';
  const rawClass = String(params.classification || '').trim().toLowerCase();
  if (rawClass === 'onlymove' || rawClass === 'only_move' || rawClass === 'only move') {
    return 'great';
  }
  switch (params.classification) {
    case 'Great':
      return params.greatMoveSpecial ? 'great-special' : 'great';
    case 'Best':
      return 'best';
    case 'Forced':
      return 'forced';
    case 'Inaccuracy':
      return 'inaccuracy';
    case 'Mistake':
      return 'mistake';
    case 'Blunder':
      return 'blunder';
    default:
      return null;
  }
}

// ============================================================================
// Desktop / Laptop Board Arrows & Persistent Right-Click Square Highlights
// ============================================================================

export type UserAnnotationColor = 'black' | 'red' | 'amber' | 'blue' | 'green';

/**
 * Toggles a user-drawn arrow on the board:
 * - Drawing the exact same arrow again (same origin `from` and destination `to` squares)
 *   deletes/removes that arrow instead of duplicating it.
 * - Drawing a new `(from, to)` arrow appends it cleanly.
 */
export function toggleUserBoardArrow<
  T extends { from: string; to: string; color: string },
>(prev: readonly T[], nextArrow: T): T[] {
  const from = (nextArrow.from || '').trim().toLowerCase();
  const to = (nextArrow.to || '').trim().toLowerCase();
  if (from.length < 2 || to.length < 2 || from === to) {
    return [...prev];
  }
  const exists = prev.some(
    (a) => a.from.toLowerCase() === from && a.to.toLowerCase() === to
  );
  if (exists) {
    return prev.filter(
      (a) => !(a.from.toLowerCase() === from && a.to.toLowerCase() === to)
    );
  }
  return [...prev, { ...nextArrow, from, to }];
}

/**
 * Toggles persistent right-click square coloring:
 * - Right-clicking an uncolored square highlights it with `color` and persists until cleared.
 * - Right-clicking an already-colored square toggles it off.
 */
export function toggleUserColoredSquare(
  prev: Readonly<Record<string, UserAnnotationColor>>,
  square: string,
  color: UserAnnotationColor
): Record<string, UserAnnotationColor> {
  const sq = (square || '').trim().toLowerCase();
  if (sq.length < 2) {
    return { ...prev };
  }
  if (Object.prototype.hasOwnProperty.call(prev, sq)) {
    const next = { ...prev };
    delete next[sq];
    return next;
  }
  return { ...prev, [sq]: color };
}

/**
 * Maps an annotation color to a high-contrast translucent square tint + crisp inner border
 * so both White and Black pieces remain legible on light and dark squares.
 */
export function resolveSquareHighlightCss(color: UserAnnotationColor): {
  backgroundColor: string;
  boxShadow: string;
} {
  switch (color) {
    case 'blue':
      return {
        backgroundColor: 'rgba(37, 99, 235, 0.44)',
        boxShadow: 'inset 0 0 0 2px rgba(29, 78, 216, 0.72)',
      };
    case 'amber':
      return {
        backgroundColor: 'rgba(217, 119, 6, 0.45)',
        boxShadow: 'inset 0 0 0 2px rgba(180, 83, 9, 0.72)',
      };
    case 'green':
      return {
        backgroundColor: 'rgba(21, 128, 61, 0.45)',
        boxShadow: 'inset 0 0 0 2px rgba(21, 128, 61, 0.72)',
      };
    case 'red':
    case 'black':
    default:
      return {
        backgroundColor: 'rgba(220, 38, 38, 0.46)',
        boxShadow: 'inset 0 0 0 2px rgba(185, 28, 28, 0.72)',
      };
  }
}

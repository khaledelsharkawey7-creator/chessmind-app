import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { BookOpen, Eraser, PenTool, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { ChessPieceSvg, PieceCode } from './ChessPiecesSvg';
import { PlayerColor } from '../types/chess';
import { playChessMoveSound, useChessSoundMute } from '../utils/chessSound';
import {
  computeSlideOffsetPercent,
  getCastlingRookSlide,
  OnBoardBadgeKind,
  resolveSquareHighlightCss,
  toggleUserBoardArrow,
  toggleUserColoredSquare,
  useBoardAppearance,
} from '../utils/boardPolish';

export type ArrowColor = 'black' | 'red' | 'amber' | 'blue' | 'green';

export interface BoardArrow {
  from: string; // e.g. 'e2'
  to: string; // e.g. 'e4'
  color: ArrowColor;
  rank?: 1 | 2 | 3; // rank 1 renders thicker and more prominent than 2 and 3
  label?: string;
}

interface ChessBoardProps {
  fen: string;
  orientation?: PlayerColor;
  interactive?: boolean;
  onMove?: (uci: string, san: string) => void;
  lastMoveUci?: string;
  arrows?: BoardArrow[];
  showArrows?: boolean;
  allowUserArrows?: boolean;
  evalBar?: React.ReactNode;
  topPlayerBar?: React.ReactNode;
  bottomPlayerBar?: React.ReactNode;
  moveBadge?: OnBoardBadgeKind | null;
  moveAnimationKey?: string | number;
  disableAnimation?: boolean;
  highlightSquares?: string[];
  flashSquare?: string | null;
  className?: string;
  language?: 'ar' | 'en';
  /** Optional previous-ply FEN where it was the opponent's turn, enabling instant What-If moving of opponent pieces */
  allowOpponentMoveFromFen?: string;
  onOpponentMove?: (uci: string, san: string) => void;
  explorerControl?: {
    active: boolean;
    onToggle: () => void;
    label?: string;
    activeLabel?: string;
    statusHint?: string;
    testId?: string;
  };
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

/** 6 subtle radial burst vectors (60° intervals) for lightweight GPU-only Great Move sparks */
const GREAT_MOVE_SPARKS: ReadonlyArray<{ sx: number; sy: number; delayMs: number }> = [
  { sx: 24, sy: -14, delayMs: 10 },
  { sx: 0, sy: -28, delayMs: 25 },
  { sx: -24, sy: -14, delayMs: 15 },
  { sx: -24, sy: 14, delayMs: 30 },
  { sx: 0, sy: 28, delayMs: 20 },
  { sx: 24, sy: 14, delayMs: 35 },
];

const ARROW_COLOR_META: Record<
  ArrowColor,
  { hex: string; markerId: string; labelAr: string; labelEn: string }
> = {
  black: { hex: '#141414', markerId: 'url(#arrowhead-black)', labelAr: 'أسود', labelEn: 'Black' },
  red: { hex: '#B91C1C', markerId: 'url(#arrowhead-red)', labelAr: 'أحمر', labelEn: 'Red' },
  blue: { hex: '#2563EB', markerId: 'url(#arrowhead-blue)', labelAr: 'أزرق', labelEn: 'Blue' },
  amber: { hex: '#D97706', markerId: 'url(#arrowhead-amber)', labelAr: 'ذهبي', labelEn: 'Amber' },
  green: { hex: '#15803D', markerId: 'url(#arrowhead-green)', labelAr: 'أخضر', labelEn: 'Green' },
};

const USER_ARROW_COLOR_ORDER: ArrowColor[] = ['black', 'red', 'blue', 'amber'];

function squareToCoords(
  square: string,
  orientation: PlayerColor
): { x: number; y: number } | null {
  if (!square || square.length < 2) return null;
  const fileIdx = FILES.indexOf(square[0].toLowerCase());
  const rankIdx = RANKS.indexOf(square[1]);
  if (fileIdx === -1 || rankIdx === -1) return null;

  const col = orientation === 'white' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'white' ? rankIdx : 7 - rankIdx;

  return {
    x: col * 12.5 + 6.25,
    y: row * 12.5 + 6.25,
  };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'white',
  interactive = false,
  onMove,
  lastMoveUci,
  arrows = [],
  showArrows = true,
  allowUserArrows = true,
  evalBar,
  topPlayerBar,
  bottomPlayerBar,
  moveBadge = null,
  moveAnimationKey,
  disableAnimation = false,
  highlightSquares = [],
  flashSquare = null,
  className = '',
  language = 'ar',
  allowOpponentMoveFromFen,
  onOpponentMove,
  explorerControl,
}) => {
  const isArBoard = language === 'ar';
  const boardRef = useRef<HTMLDivElement | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const lastDragDropUciRef = useRef<string | null>(null);
  const [soundMuted, toggleSoundMuted] = useChessSoundMute();
  // Ensure board palette CSS attribute stays synced on mount
  useBoardAppearance();

  // Key temporary selection & user-arrows cleanly by FEN so navigating to another move clears arrows automatically
  const [selectionState, setSelectionState] = useState<{
    fen: string;
    square: string | null;
  }>({ fen, square: null });
  const [draggedFrom, setDraggedFrom] = useState<string | null>(null);
  const [touchDragGhost, setTouchDragGhost] = useState<{
    from: string;
    piece: PieceCode;
    x: number;
    y: number;
  } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);

  const [userArrowsState, setUserArrowsState] = useState<{
    fen: string;
    arrows: BoardArrow[];
  }>({ fen, arrows: [] });
  const [userColoredSquaresState, setUserColoredSquaresState] = useState<{
    fen: string;
    squares: Record<string, ArrowColor>;
  }>({ fen, squares: {} });
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [selectedArrowColor, setSelectedArrowColor] =
    useState<ArrowColor>('black');
  const [draftArrow, setDraftArrow] = useState<{
    from: string;
    to: string;
    color: ArrowColor;
  } | null>(null);
  const activePointerDrawRef = useRef<{
    pointerId: number;
    button: number;
    from: string;
    to: string;
    color: ArrowColor;
  } | null>(null);

  const selectedSquare =
    selectionState.fen === fen ? selectionState.square : null;
  const userArrows =
    userArrowsState.fen === fen ? userArrowsState.arrows : [];
  const userColoredSquares =
    userColoredSquaresState.fen === fen ? userColoredSquaresState.squares : {};
  const userColoredSquaresCount = Object.keys(userColoredSquares).length;
  const hasAnyUserAnnotations =
    userArrows.length > 0 || userColoredSquaresCount > 0;

  const setSelectedSquare = useCallback(
    (sq: string | null) => {
      setSelectionState({ fen, square: sq });
    },
    [fen]
  );

  const setUserArrows = useCallback(
    (updater: BoardArrow[] | ((prev: BoardArrow[]) => BoardArrow[])) => {
      setUserArrowsState((prevState) => {
        const currentList = prevState.fen === fen ? prevState.arrows : [];
        const nextList =
          typeof updater === 'function' ? updater(currentList) : updater;
        return { fen, arrows: nextList };
      });
    },
    [fen]
  );

  const setUserColoredSquares = useCallback(
    (
      updater:
        | Record<string, ArrowColor>
        | ((prev: Record<string, ArrowColor>) => Record<string, ArrowColor>)
    ) => {
      setUserColoredSquaresState((prevState) => {
        const currentMap = prevState.fen === fen ? prevState.squares : {};
        const nextMap =
          typeof updater === 'function' ? updater(currentMap) : updater;
        return { fen, squares: nextMap };
      });
    },
    [fen]
  );

  const clearAllUserAnnotations = useCallback(() => {
    setUserArrows([]);
    setUserColoredSquares({});
  }, [setUserArrows, setUserColoredSquares]);

  const chessInstance = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const { boardMap, checkedKingSquare } = useMemo(() => {
    const map = new Map<string, PieceCode>();
    const grid = chessInstance.board();
    const inCheck = chessInstance.inCheck();
    const turnColor = chessInstance.turn();
    let kingCheckSq: string | null = null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = grid[r][c];
        if (cell) {
          const sq = `${FILES[c]}${RANKS[r]}`;
          const code = `${cell.color}${cell.type.toUpperCase()}` as PieceCode;
          map.set(sq, code);
          if (inCheck && cell.type === 'k' && cell.color === turnColor) {
            kingCheckSq = sq;
          }
        }
      }
    }
    return { boardMap: map, checkedKingSquare: kingCheckSq };
  }, [chessInstance]);

  const opponentChessInstance = useMemo(() => {
    if (!allowOpponentMoveFromFen || !onOpponentMove) return null;
    try {
      const opp = new Chess(allowOpponentMoveFromFen);
      return opp.turn() !== chessInstance.turn() ? opp : null;
    } catch {
      return null;
    }
  }, [allowOpponentMoveFromFen, onOpponentMove, chessInstance]);

  const isOpponentMovablePiece = useCallback(
    (targetSq: string): boolean => {
      if (!opponentChessInstance) return false;
      const piece = boardMap.get(targetSq);
      const oppTurn = opponentChessInstance.turn();
      if (!piece || !piece.startsWith(oppTurn)) return false;
      try {
        const curCell = chessInstance.get(targetSq as Square);
        const oppCell = opponentChessInstance.get(targetSq as Square);
        if (!curCell || !oppCell || curCell.type !== oppCell.type || curCell.color !== oppCell.color) {
          return false;
        }
        return opponentChessInstance.moves({ square: targetSq as Square }).length > 0;
      } catch {
        return false;
      }
    },
    [opponentChessInstance, boardMap, chessInstance]
  );

  const legalTargetsForSelected = useMemo(() => {
    const activeSq = selectedSquare || draggedFrom;
    if (!interactive || drawMode || !activeSq) return new Set<string>();
    try {
      if (isOpponentMovablePiece(activeSq) && opponentChessInstance) {
        const oppMoves = opponentChessInstance.moves({
          square: activeSq as Square,
          verbose: true,
        });
        return new Set(oppMoves.map((m) => m.to));
      }
      const moves = chessInstance.moves({
        square: activeSq as Square,
        verbose: true,
      });
      return new Set(moves.map((m) => m.to));
    } catch {
      return new Set<string>();
    }
  }, [
    chessInstance,
    opponentChessInstance,
    isOpponentMovablePiece,
    selectedSquare,
    draggedFrom,
    interactive,
    drawMode,
  ]);

  const clientPointToSquare = useCallback(
    (clientX: number, clientY: number): string | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
      const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
      if (col < 0 || col > 7 || row < 0 || row > 7) return null;

      const fileIdx = orientation === 'white' ? col : 7 - col;
      const rankIdx = orientation === 'white' ? row : 7 - row;
      return `${FILES[fileIdx]}${RANKS[rankIdx]}`;
    },
    [orientation]
  );

  const commitUserArrow = useCallback(
    (from: string, to: string, color: ArrowColor) => {
      if (!from || !to || from === to) return;
      setUserArrows((prev) => toggleUserBoardArrow(prev, { from, to, color }));
    },
    [setUserArrows]
  );

  const toggleColoredSquare = useCallback(
    (sq: string, color: ArrowColor) => {
      if (!sq) return;
      setUserColoredSquares((prev) => toggleUserColoredSquare(prev, sq, color));
    },
    [setUserColoredSquares]
  );

  const tryExecuteMove = useCallback(
    (
      fromSq: string,
      toSq: string,
      promotionPiece?: string,
      opts?: { viaDrag?: boolean }
    ) => {
      if (!interactive || drawMode || fromSq === toSq) return false;

      // Instant opponent What-If move from previous opponent-turn FEN (when enabled)
      if (
        opponentChessInstance &&
        allowOpponentMoveFromFen &&
        onOpponentMove &&
        isOpponentMovablePiece(fromSq)
      ) {
        try {
          const oppLegalMoves = opponentChessInstance.moves({
            square: fromSq as Square,
            verbose: true,
          });
          const oppMatching = oppLegalMoves.filter((m) => m.to === toSq);
          if (oppMatching.length === 0) return false;
          const oppNeedsPromo = oppMatching.some((m) => m.promotion);
          const tempOpp = new Chess(allowOpponentMoveFromFen);
          const oppResult = tempOpp.move({
            from: fromSq as Square,
            to: toSq as Square,
            promotion: promotionPiece || (oppNeedsPromo ? 'q' : undefined),
          });
          if (oppResult) {
            setSelectedSquare(null);
            setDraggedFrom(null);
            setTouchDragGhost(null);
            setPendingPromotion(null);
            const uci = `${oppResult.from}${oppResult.to}${oppResult.promotion || ''}`;
            lastDragDropUciRef.current = opts?.viaDrag ? uci : null;
            playChessMoveSound(
              {
                san: oppResult.san,
                isCapture: Boolean(oppResult.captured),
                isCastle:
                  oppResult.flags.includes('k') || oppResult.flags.includes('q'),
                isCheck: tempOpp.inCheck(),
                isGameOver: tempOpp.isGameOver(),
              },
              { triggerHaptic: true }
            );
            onOpponentMove(uci, oppResult.san);
            return true;
          }
        } catch {
          return false;
        }
        return false;
      }

      if (!onMove) return false;
      try {
        const legalMoves = chessInstance.moves({
          square: fromSq as Square,
          verbose: true,
        });
        const matching = legalMoves.filter((m) => m.to === toSq);
        if (matching.length === 0) return false;

        const needsPromo = matching.some((m) => m.promotion);
        if (needsPromo && !promotionPiece) {
          setPendingPromotion({
            from: fromSq,
            to: toSq,
            color: chessInstance.turn(),
          });
          return false;
        }

        const temp = new Chess(fen);
        const moveResult = temp.move({
          from: fromSq as Square,
          to: toSq as Square,
          promotion: promotionPiece || (needsPromo ? 'q' : undefined),
        });
        if (moveResult) {
          setSelectedSquare(null);
          setDraggedFrom(null);
          setTouchDragGhost(null);
          setPendingPromotion(null);
          const uci = `${moveResult.from}${moveResult.to}${moveResult.promotion || ''}`;
          // Skip redundant piece-slide animation when the user manually dragged & dropped the piece
          lastDragDropUciRef.current = opts?.viaDrag ? uci : null;
          playChessMoveSound(
            {
              san: moveResult.san,
              isCapture: Boolean(moveResult.captured),
              isCastle:
                moveResult.flags.includes('k') || moveResult.flags.includes('q'),
              isCheck: temp.inCheck(),
              isGameOver: temp.isGameOver(),
            },
            { triggerHaptic: true }
          );
          onMove(uci, moveResult.san);
          return true;
        }
      } catch {
        // invalid move
      }
      return false;
    },
    [
      interactive,
      drawMode,
      onMove,
      chessInstance,
      fen,
      setSelectedSquare,
      opponentChessInstance,
      allowOpponentMoveFromFen,
      onOpponentMove,
      isOpponentMovablePiece,
    ]
  );

  // Refs for native non-passive touch listeners (ensures touch-action: pan-y scroll works smoothly
  // when swiping empty squares or opponent pieces, while piece drags & drawMode arrows work cleanly on mobile).
  const touchSessionRef = useRef<{
    mode: 'none' | 'arrow' | 'piece';
    from: string;
    piece?: PieceCode;
    startX: number;
    startY: number;
    isDragging: boolean;
    lastTo: string;
  }>({
    mode: 'none',
    from: '',
    startX: 0,
    startY: 0,
    isDragging: false,
    lastTo: '',
  });

  const latestTouchDepsRef = useRef({
    allowUserArrows,
    drawMode,
    interactive,
    selectedArrowColor,
    boardMap,
    turnPrefix: chessInstance.turn(),
    isOpponentMovablePiece,
    clientPointToSquare,
    commitUserArrow,
    tryExecuteMove,
    setSelectedSquare,
    clearAllUserAnnotations,
  });
  latestTouchDepsRef.current = {
    allowUserArrows,
    drawMode,
    interactive,
    selectedArrowColor,
    boardMap,
    turnPrefix: chessInstance.turn(),
    isOpponentMovablePiece,
    clientPointToSquare,
    commitUserArrow,
    tryExecuteMove,
    setSelectedSquare,
    clearAllUserAnnotations,
  };

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const deps = latestTouchDepsRef.current;
      const t = e.touches[0];
      const sq = deps.clientPointToSquare(t.clientX, t.clientY);
      if (!sq) return;

      // Case 1: Draw Arrows mode is ON -> prevent scroll & begin arrow draft
      if (deps.allowUserArrows && deps.drawMode) {
        if (e.cancelable) e.preventDefault();
        touchSessionRef.current = {
          mode: 'arrow',
          from: sq,
          startX: t.clientX,
          startY: t.clientY,
          isDragging: true,
          lastTo: sq,
        };
        setDraftArrow({ from: sq, to: sq, color: deps.selectedArrowColor });
        suppressNextClickRef.current = true;
        return;
      }

      // Case 2: Interactive board & user touched a movable piece (side to move OR optional opponent What-If piece)
      const piece = deps.boardMap.get(sq);
      if (
        deps.interactive &&
        piece &&
        (piece.startsWith(deps.turnPrefix) || deps.isOpponentMovablePiece(sq))
      ) {
        touchSessionRef.current = {
          mode: 'piece',
          from: sq,
          piece,
          startX: t.clientX,
          startY: t.clientY,
          isDragging: false,
          lastTo: sq,
        };
        return;
      }

      // Case 3: Empty square or opponent piece (with Draw Arrows OFF)
      // Do NOT call preventDefault(): leave vertical page scrolling untouched and allow Tap-to-move via click.
      touchSessionRef.current = {
        mode: 'none',
        from: '',
        startX: t.clientX,
        startY: t.clientY,
        isDragging: false,
        lastTo: '',
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const sess = touchSessionRef.current;
      if (sess.mode === 'none' || e.touches.length !== 1) return;
      const deps = latestTouchDepsRef.current;
      const t = e.touches[0];

      if (sess.mode === 'arrow') {
        if (e.cancelable) e.preventDefault();
        const sq = deps.clientPointToSquare(t.clientX, t.clientY);
        if (sq && sq !== sess.lastTo) {
          sess.lastTo = sq;
          setDraftArrow((prev) => (prev ? { ...prev, to: sq } : null));
        }
        return;
      }

      if (sess.mode === 'piece' && sess.piece) {
        const dist = Math.hypot(t.clientX - sess.startX, t.clientY - sess.startY);
        if (!sess.isDragging && dist < 8) {
          return;
        }
        // User is actively dragging a side-to-move piece -> prevent scroll while dragging
        if (e.cancelable) e.preventDefault();
        if (!sess.isDragging) {
          sess.isDragging = true;
          suppressNextClickRef.current = true;
          setDraggedFrom(sess.from);
          deps.setSelectedSquare(sess.from);
        }
        const rect = el.getBoundingClientRect();
        setTouchDragGhost({
          from: sess.from,
          piece: sess.piece,
          x: t.clientX - rect.left,
          y: t.clientY - rect.top,
        });
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const sess = touchSessionRef.current;
      const deps = latestTouchDepsRef.current;
      const changed = e.changedTouches[0];

      if (sess.mode === 'arrow') {
        const endSq = changed
          ? deps.clientPointToSquare(changed.clientX, changed.clientY) || sess.lastTo
          : sess.lastTo;
        if (endSq && endSq !== sess.from) {
          deps.commitUserArrow(sess.from, endSq, deps.selectedArrowColor);
        } else if (endSq && endSq === sess.from && !deps.boardMap.has(endSq)) {
          // Tapping an empty square in draw mode clears user arrows & square highlights cleanly
          deps.clearAllUserAnnotations();
        }
        setDraftArrow(null);
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      } else if (sess.mode === 'piece' && sess.isDragging) {
        const dropSq = changed
          ? deps.clientPointToSquare(changed.clientX, changed.clientY)
          : null;
        if (dropSq && dropSq !== sess.from) {
          deps.tryExecuteMove(sess.from, dropSq, undefined, { viaDrag: true });
        }
        setDraggedFrom(null);
        setTouchDragGhost(null);
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }

      touchSessionRef.current = {
        mode: 'none',
        from: '',
        startX: 0,
        startY: 0,
        isDragging: false,
        lastTo: '',
      };
    };

    const handleTouchCancel = () => {
      touchSessionRef.current.mode = 'none';
      touchSessionRef.current.isDragging = false;
      setDraftArrow(null);
      setDraggedFrom(null);
      setTouchDragGhost(null);
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, []);

  // Mouse / pen arrow drawing & persistent right-click square coloring
  // (touch arrow drawing is handled cleanly in native touch listeners above)
  const resolvePointerAnnotationColor = (
    e: React.PointerEvent<HTMLDivElement>
  ): ArrowColor => {
    if (e.shiftKey) return 'green';
    if (e.altKey) return 'blue';
    if (e.ctrlKey || e.metaKey) return 'amber';
    return selectedArrowColor;
  };

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowUserArrows || e.pointerType === 'touch') return;
    const sq = clientPointToSquare(e.clientX, e.clientY);
    if (!sq) return;

    const isRightClick = e.button === 2;
    const isLeftDrawMode = drawMode && e.button === 0;
    if (isRightClick || isLeftDrawMode) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture error in synthetic events
      }
      const color = resolvePointerAnnotationColor(e);
      activePointerDrawRef.current = {
        pointerId: e.pointerId,
        button: e.button,
        from: sq,
        to: sq,
        color,
      };
      setDraftArrow({ from: sq, to: sq, color });
      suppressNextClickRef.current = true;
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowUserArrows || e.pointerType === 'touch') return;
    const active = activePointerDrawRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const sq = clientPointToSquare(e.clientX, e.clientY);
    if (sq && sq !== active.to) {
      active.to = sq;
      setDraftArrow({ from: active.from, to: sq, color: active.color });
    }
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowUserArrows || e.pointerType === 'touch') return;
    const active = activePointerDrawRef.current;
    if (!active || active.pointerId !== e.pointerId) return;

    activePointerDrawRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore release error
    }

    const endSq = clientPointToSquare(e.clientX, e.clientY) || active.to;
    if (endSq && endSq !== active.from) {
      // Right-click drag (or drawMode drag) across squares -> toggle arrow (adds new, removes exact duplicate)
      commitUserArrow(active.from, endSq, active.color);
    } else if (endSq && endSq === active.from) {
      if (active.button === 2) {
        // Right-click on a single square -> persistent square color highlight (toggles off when right-clicked again)
        toggleColoredSquare(endSq, active.color);
      } else if (!boardMap.has(endSq)) {
        // Left-click on empty square while in drawMode -> clear all annotations
        clearAllUserAnnotations();
      }
    }
    setDraftArrow(null);
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 50);
  };

  const handleBoardPointerCancel = () => {
    activePointerDrawRef.current = null;
    setDraftArrow(null);
  };

  const handleSquareClick = (sq: string) => {
    if (suppressNextClickRef.current || drawMode) return;

    if (!interactive) {
      if (allowUserArrows && hasAnyUserAnnotations) {
        clearAllUserAnnotations();
      }
      return;
    }

    const canSelectFriendlyPiece = (targetSq: string): boolean => {
      const piece = boardMap.get(targetSq);
      const turnPrefix = chessInstance.turn();
      if (piece && piece.startsWith(turnPrefix)) {
        try {
          if (chessInstance.moves({ square: targetSq as Square }).length > 0) {
            return true;
          }
        } catch {
          // ignore
        }
      }
      return isOpponentMovablePiece(targetSq);
    };

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        if (allowUserArrows && hasAnyUserAnnotations) {
          clearAllUserAnnotations();
        }
        return;
      }
      const moved = tryExecuteMove(selectedSquare, sq);
      if (!moved) {
        if (canSelectFriendlyPiece(sq)) {
          setSelectedSquare(sq);
        } else {
          setSelectedSquare(null);
          if (allowUserArrows && hasAnyUserAnnotations) {
            clearAllUserAnnotations();
          }
        }
      }
    } else {
      if (canSelectFriendlyPiece(sq)) {
        setSelectedSquare(sq);
      } else if (allowUserArrows && hasAnyUserAnnotations) {
        clearAllUserAnnotations();
      }
    }
  };

  const orderedRanks = orientation === 'white' ? RANKS : [...RANKS].reverse();
  const orderedFiles = orientation === 'white' ? FILES : [...FILES].reverse();

  const lastFrom = lastMoveUci && lastMoveUci.length >= 4 ? lastMoveUci.slice(0, 2) : null;
  const lastTo = lastMoveUci && lastMoveUci.length >= 4 ? lastMoveUci.slice(2, 4) : null;

  // Compute smooth 140ms slide offsets (bypassed to 0ms during live graph scrubbing or active drag-and-drop)
  const shouldAnimateSlide =
    !disableAnimation &&
    !draggedFrom &&
    !touchDragGhost &&
    Boolean(lastFrom && lastTo) &&
    lastDragDropUciRef.current !== lastMoveUci;

  const primarySlideOffset = useMemo(() => {
    if (!shouldAnimateSlide || !lastFrom || !lastTo) return null;
    return computeSlideOffsetPercent(lastFrom, lastTo, orientation);
  }, [shouldAnimateSlide, lastFrom, lastTo, orientation]);

  const castlingRookSlide = useMemo(() => {
    if (!shouldAnimateSlide || !lastFrom || !lastTo) return null;
    const landedPiece = boardMap.get(lastTo);
    const rookPair = getCastlingRookSlide(lastFrom, lastTo, landedPiece);
    if (!rookPair) return null;
    const offset = computeSlideOffsetPercent(rookPair.from, rookPair.to, orientation);
    return offset ? { to: rookPair.to, offset } : null;
  }, [shouldAnimateSlide, lastFrom, lastTo, boardMap, orientation]);

  // Clear one-shot drag bypass once FEN/lastMoveUci has advanced to a different move
  useEffect(() => {
    if (lastDragDropUciRef.current && lastDragDropUciRef.current !== lastMoveUci) {
      lastDragDropUciRef.current = null;
    }
  }, [lastMoveUci]);

  const hasAnyRenderedArrows =
    (showArrows && arrows.length > 0) ||
    userArrows.length > 0 ||
    Boolean(draftArrow && draftArrow.from !== draftArrow.to);

  const renderSvgArrow = (
    arrow: BoardArrow,
    key: string,
    opts?: { isUser?: boolean; isPreview?: boolean }
  ) => {
    const start = squareToCoords(arrow.from, orientation);
    const end = squareToCoords(arrow.to, orientation);
    if (!start || !end) return null;

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return null;

    const shorten = 2.6;
    const targetX = end.x - (dx / len) * shorten;
    const targetY = end.y - (dy / len) * shorten;

    const colorMeta = ARROW_COLOR_META[arrow.color] || ARROW_COLOR_META.black;

    const strokeW = opts?.isUser
      ? '2.55'
      : arrow.rank === 1
      ? '3.1'
      : arrow.rank === 2
      ? '1.95'
      : arrow.rank === 3
      ? '1.45'
      : '2.4';

    const lineOpacity = opts?.isPreview
      ? '0.58'
      : opts?.isUser
      ? '0.9'
      : arrow.rank === 1
      ? '0.92'
      : arrow.rank === 2
      ? '0.78'
      : arrow.rank === 3
      ? '0.66'
      : '0.88';

    return (
      <g
        key={key}
        data-arrow-rank={opts?.isUser ? undefined : arrow.rank || 1}
        data-user-arrow={opts?.isUser ? 'true' : undefined}
        data-arrow-preview={opts?.isPreview ? 'true' : undefined}
        data-arrow-color={arrow.color}
      >
        <line
          x1={start.x}
          y1={start.y}
          x2={targetX}
          y2={targetY}
          stroke={colorMeta.hex}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeDasharray={opts?.isPreview ? '3 2' : undefined}
          opacity={lineOpacity}
          markerEnd={colorMeta.markerId}
        />
        <circle
          cx={start.x}
          cy={start.y}
          r={opts?.isUser ? '1.5' : arrow.rank === 1 ? '1.8' : '1.3'}
          fill={colorMeta.hex}
          opacity={lineOpacity}
        />
      </g>
    );
  };

  const lockTouchNone = drawMode || Boolean(draftArrow) || Boolean(touchDragGhost);

  return (
    <div className={`w-full flex flex-col gap-2 ${className}`}>
      {explorerControl && (
        <div
          dir={isArBoard ? 'rtl' : 'ltr'}
          data-testid="board-explorer-topbar"
          className="flex items-center justify-between gap-2 px-1"
        >
          <button
            type="button"
            data-testid={explorerControl.testId || 'board-explorer-toggle-btn'}
            aria-pressed={explorerControl.active}
            onClick={explorerControl.onToggle}
            className={`cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold whitespace-nowrap shadow-2xs ${
              explorerControl.active
                ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {explorerControl.active
                ? explorerControl.activeLabel ||
                  (isArBoard ? 'إغلاق وضع المستكشف' : 'Close Explorer')
                : explorerControl.label ||
                  (isArBoard ? 'وضع المستكشف' : 'Explorer Mode')}
            </span>
          </button>

          <span className="text-[11px] text-[var(--cm-text-muted)] truncate">
            {explorerControl.active
              ? explorerControl.statusHint ||
                (isArBoard
                  ? 'مفعّل — جرّب أي نقلة حرة حتى التي لم تُلعب'
                  : 'Active — try any move freely on the board')
              : isArBoard
              ? 'اضغط لتجربة أي نقلة حرة على الرقعة'
              : 'Click to explore any free variation on the board'}
          </span>
        </div>
      )}
      {topPlayerBar && (
        <div
          className="w-full flex items-stretch gap-2"
          dir="ltr"
        >
          {evalBar && <div aria-hidden="true" className="w-7 sm:w-8 shrink-0" />}
          <div className="flex-1 min-w-0">{topPlayerBar}</div>
        </div>
      )}
      <div className="w-full flex items-stretch gap-2" dir="ltr">
        {evalBar}
        <div
          ref={boardRef}
          dir="ltr"
          data-testid="chessboard-container"
          data-draw-mode={drawMode ? 'on' : 'off'}
          data-animation-mode={shouldAnimateSlide ? 'slide-140ms' : 'instant'}
          onContextMenu={(e) => {
            if (allowUserArrows) e.preventDefault();
          }}
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerCancel={handleBoardPointerCancel}
          className={`cm-board-isolated relative aspect-square flex-1 min-w-0 select-none rounded-lg overflow-hidden border border-[var(--cm-border-strong)] shadow-sm ${
            lockTouchNone ? 'touch-none' : 'touch-pan-y'
          } ${drawMode || draftArrow ? 'cursor-crosshair' : ''}`}
        >
          {/* 8x8 Grid */}
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {orderedRanks.map((rank, rIdx) =>
              orderedFiles.map((file, fIdx) => {
                const sq = `${file}${rank}`;
                const fileOrigIdx = FILES.indexOf(file);
                const rankOrigIdx = RANKS.indexOf(rank);
                const isLight = (fileOrigIdx + rankOrigIdx) % 2 === 0;
                const piece = boardMap.get(sq);
                const isSelected = selectedSquare === sq || draggedFrom === sq;
                const isLastMove = sq === lastFrom || sq === lastTo;
                const isLegalTarget = legalTargetsForSelected.has(sq);
                const isHighlighted = highlightSquares.includes(sq);
                const isFlashed = flashSquare === sq;
                const isDraftStart =
                  Boolean(draftArrow) &&
                  draftArrow!.from === sq &&
                  draftArrow!.from !== draftArrow!.to;
                const userSquareColor = userColoredSquares[sq] ?? null;
                const isTouchLifted = touchDragGhost?.from === sq;
                const isCheckedKing = checkedKingSquare === sq;

                let bgClass = isLight
                  ? 'bg-[var(--cm-board-light)]'
                  : 'bg-[var(--cm-board-dark)]';

                if (isFlashed) {
                  bgClass = 'bg-[#DC2626]/70 animate-pulse';
                } else if (isSelected || isDraftStart) {
                  bgClass = 'bg-[var(--cm-board-selected)]';
                } else if (isHighlighted) {
                  bgClass = 'bg-[#D6B66E] dark:bg-[#B2924A]';
                } else if (isLastMove) {
                  bgClass = isLight
                    ? 'bg-[var(--cm-board-last-light)]'
                    : 'bg-[var(--cm-board-last-dark)]';
                }

                const landedHere = Boolean(piece && sq === lastTo);
                const isCastlingRookLanding = Boolean(
                  piece && castlingRookSlide && sq === castlingRookSlide.to
                );
                const slideOffset = landedHere
                  ? primarySlideOffset
                  : isCastlingRookLanding
                  ? castlingRookSlide!.offset
                  : null;
                const showBadgeHere = Boolean(moveBadge && sq === lastTo && piece);
                const showGreatFxHere = Boolean(
                  showBadgeHere &&
                    !disableAnimation &&
                    (moveBadge === 'great' || moveBadge === 'great-special')
                );

                return (
                  <div
                    key={sq}
                    data-square={sq}
                    onClick={() => handleSquareClick(sq)}
                    onDragOver={(e) => {
                      if (interactive && !drawMode) e.preventDefault();
                    }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (!interactive || drawMode) return;
                        const fromSq = e.dataTransfer.getData('text/plain') || draggedFrom;
                        if (fromSq) {
                          if (fromSq === sq) {
                            setSelectedSquare(null);
                            if (allowUserArrows && hasAnyUserAnnotations) {
                              clearAllUserAnnotations();
                            }
                          } else {
                            tryExecuteMove(fromSq, sq, undefined, { viaDrag: true });
                          }
                        }
                        setDraggedFrom(null);
                      }}
                      className={`relative flex items-center justify-center ${bgClass} ${
                        showGreatFxHere ? 'z-[6]' : ''
                      } ${interactive && !drawMode ? 'cursor-pointer' : ''}`}
                    >
                      {/* Persistent right-click user square highlight */}
                      {userSquareColor && (
                        <span
                          aria-hidden="true"
                          data-testid={`user-square-highlight-${sq}`}
                          data-highlight-color={userSquareColor}
                          style={resolveSquareHighlightCss(userSquareColor)}
                          className="pointer-events-none absolute inset-0 z-[1] transition-opacity"
                        />
                      )}
                    {/* Soft natural radial crimson glow centered behind a checked king */}
                    {isCheckedKing && (
                      <span
                        aria-hidden="true"
                        data-testid="king-check-glow"
                        className="cm-king-check-glow absolute inset-0 pointer-events-none z-0"
                      />
                    )}

                    {fIdx === 0 && (
                      <span
                        className={`absolute top-0.5 left-1 text-[10px] font-mono font-semibold leading-none pointer-events-none z-[1] ${
                          isLight ? 'text-[#3A332A]' : 'text-[#FFFFFF]'
                        }`}
                      >
                        {rank}
                      </span>
                    )}

                    {rIdx === 7 && (
                      <span
                        className={`absolute bottom-0.5 right-1 text-[10px] font-mono font-semibold leading-none pointer-events-none z-[1] ${
                          isLight ? 'text-[#3A332A]' : 'text-[#FFFFFF]'
                        }`}
                      >
                        {file}
                      </span>
                    )}

                    {/* Clean Legal Move Indicators: translucent center dot on empty squares, crisp ring on capturable pieces */}
                    {isLegalTarget && !piece && (
                      <span
                        data-testid="legal-move-dot"
                        className="w-[30%] h-[30%] rounded-full bg-black/[0.18] pointer-events-none z-[2]"
                      />
                    )}
                    {isLegalTarget && piece && (
                      <span
                        data-testid="legal-capture-ring"
                        className="absolute inset-[5%] rounded-full border-[3.5px] border-black/[0.20] pointer-events-none z-[2]"
                      />
                    )}

                    {piece && (
                      <div
                        key={
                          slideOffset
                            ? `${sq}-${lastMoveUci}-${fen.split(' ')[0]}`
                            : sq
                        }
                        draggable={interactive && !drawMode}
                        onDragStart={(e) => {
                          if (!interactive || drawMode) {
                            e.preventDefault();
                            return;
                          }
                          e.dataTransfer.setData('text/plain', sq);
                          setDraggedFrom(sq);
                          setSelectedSquare(sq);
                        }}
                        onDragEnd={() => setDraggedFrom(null)}
                        style={
                          slideOffset
                            ? ({
                                '--cm-slide-x': `${slideOffset.dxPct}%`,
                                '--cm-slide-y': `${slideOffset.dyPct}%`,
                              } as React.CSSProperties)
                            : undefined
                        }
                        className={`relative z-[3] w-[84%] h-[84%] flex items-center justify-center ${
                          slideOffset ? 'cm-piece-slide' : ''
                        } ${isTouchLifted ? 'opacity-25' : ''}`}
                      >
                        <ChessPieceSvg piece={piece} />
                      </div>
                    )}

                    {/* Dynamic 60fps one-time motion burst for Great Move (!) / Special Moment */}
                    {showGreatFxHere && (
                      <span
                        key={`great-fx-${moveAnimationKey ?? fen}-${sq}-${moveBadge}`}
                        aria-hidden="true"
                        data-testid="great-move-fx"
                        data-fx-kind={moveBadge}
                        className="pointer-events-none absolute inset-0 z-[5]"
                      >
                        {moveBadge === 'great-special' ? (
                          <>
                            <span
                              data-testid="great-move-shockwave"
                              className="cm-great-special-ring-outer"
                            />
                            <span
                              data-testid="great-move-shockwave-inner"
                              className="cm-great-special-ring-inner"
                            />
                          </>
                        ) : (
                          <span
                            data-testid="great-move-shockwave"
                            className="cm-great-shockwave"
                          />
                        )}
                        {GREAT_MOVE_SPARKS.map((spark, sparkIdx) => {
                          const scale = moveBadge === 'great-special' ? 1.15 : 1;
                          const sparkColorClass =
                            moveBadge === 'great-special'
                              ? sparkIdx % 2 === 0
                                ? 'bg-[#FBBF24]'
                                : 'bg-[#2DD4BF]'
                              : sparkIdx % 2 === 0
                              ? 'bg-[#38BDF8]'
                              : 'bg-[#0284C7]';
                          return (
                            <span
                              key={sparkIdx}
                              data-testid="great-move-spark"
                              style={
                                {
                                  '--cm-sx': `${Math.round(spark.sx * scale)}px`,
                                  '--cm-sy': `${Math.round(spark.sy * scale)}px`,
                                  animationDelay: `${spark.delayMs}ms`,
                                } as React.CSSProperties
                              }
                              className={`cm-great-spark ${
                                moveBadge === 'great-special'
                                  ? 'cm-great-spark-special'
                                  : ''
                              } ${sparkColorClass}`}
                            />
                          );
                        })}
                      </span>
                    )}

                    {/* Minimalist On-Board Move Classification Badge (strictly omitted in Anti-Spoiler modes) */}
                    {showBadgeHere && moveBadge && (
                      <span
                        key={
                          moveBadge === 'great' || moveBadge === 'great-special'
                            ? `badge-${moveAnimationKey ?? fen}-${sq}-${moveBadge}`
                            : undefined
                        }
                        aria-hidden="true"
                        data-testid="board-move-badge"
                        data-badge-kind={moveBadge}
                        className={`pointer-events-none absolute top-[2px] right-[2px] z-[12] w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full overflow-hidden flex items-center justify-center font-mono text-[10px] font-extrabold leading-none ring-1 ${
                          moveBadge === 'great-special'
                            ? 'cm-great-badge-pop bg-gradient-to-br from-[#D97706] via-[#E09216] to-[#0D9488] text-white ring-[#FEF3C7]/95 text-[11px]'
                            : moveBadge === 'great'
                            ? 'cm-great-badge-pop bg-[#0284C7] text-white ring-white/90 text-[11px]'
                            : moveBadge === 'best'
                            ? 'bg-[#2E7D32] text-white ring-white/85'
                            : moveBadge === 'forced'
                            ? 'bg-[#64748B] text-white ring-white/85'
                            : moveBadge === 'book'
                            ? 'bg-[#6D5A47] text-[#FAF8F2] ring-white/85'
                            : moveBadge === 'inaccuracy'
                            ? 'bg-[#C47D1D] text-white ring-white/85'
                            : moveBadge === 'mistake'
                            ? 'bg-[#D95D24] text-white ring-white/85'
                            : 'bg-[#C83E3B] text-white ring-white/85'
                        }`}
                      >
                        {(moveBadge === 'great' || moveBadge === 'great-special') &&
                          !disableAnimation && (
                            <span
                              data-testid="great-badge-shine"
                              className="cm-great-badge-shine pointer-events-none"
                            />
                          )}
                        <span className="relative z-[1]">
                          {moveBadge === 'great' || moveBadge === 'great-special' ? (
                            '!'
                          ) : moveBadge === 'best' ? (
                            <Star className="w-2.5 h-2.5 fill-current stroke-none" />
                          ) : moveBadge === 'forced' ? (
                            '□'
                          ) : moveBadge === 'book' ? (
                            <BookOpen className="w-2.5 h-2.5 stroke-[2.5]" />
                          ) : moveBadge === 'inaccuracy' ? (
                            '?!'
                          ) : moveBadge === 'mistake' ? (
                            '?'
                          ) : (
                            '??'
                          )}
                        </span>
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Floating touch-dragged piece ghost */}
          {touchDragGhost && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-20 w-[13%] h-[13%] -translate-x-1/2 -translate-y-1/2 drop-shadow-md"
              style={{ left: touchDragGhost.x, top: touchDragGhost.y }}
            >
              <ChessPieceSvg piece={touchDragGhost.piece} />
            </div>
          )}

          {/* SVG Arrows Overlay */}
          {hasAnyRenderedArrows && (
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
            >
              <defs>
                <marker
                  id="arrowhead-black"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#141414" opacity="0.92" />
                </marker>
                <marker
                  id="arrowhead-red"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#B91C1C" opacity="0.92" />
                </marker>
                <marker
                  id="arrowhead-amber"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#D97706" opacity="0.92" />
                </marker>
                <marker
                  id="arrowhead-blue"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#2563EB" opacity="0.92" />
                </marker>
                <marker
                  id="arrowhead-green"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <polygon points="0 0, 3.8 1.9, 0 3.8" fill="#15803D" opacity="0.92" />
                </marker>
              </defs>

              {showArrows &&
                arrows.map((arrow, idx) =>
                  renderSvgArrow(arrow, `engine-${arrow.from}-${arrow.to}-${idx}`)
                )}

              {userArrows.map((arrow, idx) =>
                renderSvgArrow(arrow, `user-${arrow.from}-${arrow.to}-${idx}`, {
                  isUser: true,
                })
              )}

              {draftArrow &&
                draftArrow.from !== draftArrow.to &&
                renderSvgArrow(draftArrow, 'draft-arrow', {
                  isUser: true,
                  isPreview: true,
                })}
            </svg>
          )}

          {/* Promotion Modal */}
          {pendingPromotion && (
            <div className="cm-panel-slide absolute inset-0 bg-black/50 flex items-center justify-center z-20">
              <div className="bg-[var(--cm-surface)] p-3 rounded-lg border border-[var(--cm-border-strong)] flex items-center gap-2 shadow-lg">
                {(['q', 'r', 'b', 'n'] as const).map((p) => {
                  const code = `${pendingPromotion.color}${p.toUpperCase()}` as PieceCode;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        tryExecuteMove(pendingPromotion.from, pendingPromotion.to, p)
                      }
                      className="cm-press w-12 h-12 p-1.5 rounded hover:bg-[var(--cm-surface-alt)]"
                      aria-label={
                        isArBoard
                          ? `ترقية إلى ${
                              p === 'q' ? 'وزير' : p === 'r' ? 'رخ' : p === 'b' ? 'فيل' : 'حصان'
                            }`
                          : `Promote to ${
                              p === 'q' ? 'Queen' : p === 'r' ? 'Rook' : p === 'b' ? 'Bishop' : 'Knight'
                            }`
                      }
                    >
                      <ChessPieceSvg piece={code} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      {bottomPlayerBar && (
        <div
          className="w-full flex items-stretch gap-2"
          dir="ltr"
        >
          {evalBar && <div aria-hidden="true" className="w-7 sm:w-8 shrink-0" />}
          <div className="flex-1 min-w-0">{bottomPlayerBar}</div>
        </div>
      )}

      {/* Compact Single-Row Board Controls: Draw Arrows (colors when active) + Clear Marks + Sound */}
      {(allowUserArrows || interactive) && (
        <div
          dir={isArBoard ? 'rtl' : 'ltr'}
          data-testid="user-arrows-toolbar"
          className="flex items-center justify-between gap-1 px-0.5 py-0.5 text-[11px] flex-nowrap overflow-x-auto"
        >
          <div className="flex items-center gap-1 min-w-0 shrink-0">
            {allowUserArrows && (
              <>
                <button
                  type="button"
                  data-testid="toggle-draw-arrow-mode"
                  aria-pressed={drawMode}
                  onClick={() => setDrawMode((v) => !v)}
                  className={`cm-press inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold whitespace-nowrap ${
                    drawMode
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] border border-[var(--accent)]'
                      : 'bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)]'
                  }`}
                  title={
                    isArBoard
                      ? 'تفعيل وضع رسم الأسهم بالسحب على الموبايل أو الماوس (أو السحب بالزر الأيمن)'
                      : 'Toggle arrow drawing mode by dragging on mobile or mouse (or right-click drag)'
                  }
                >
                  <PenTool className="w-3 h-3 shrink-0" />
                  <span>{isArBoard ? 'رسم الأسهم' : 'Draw Arrows'}</span>
                </button>

                {drawMode && (
                  <div
                    className="flex items-center gap-1 shrink-0"
                    role="group"
                    aria-label={isArBoard ? 'لون السهم' : 'Arrow color'}
                  >
                    {USER_ARROW_COLOR_ORDER.map((c) => {
                      const meta = ARROW_COLOR_META[c];
                      const isSelectedColor = selectedArrowColor === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          data-testid={`arrow-color-${c}`}
                          aria-label={
                            isArBoard
                              ? `لون السهم: ${meta.labelAr}`
                              : `Arrow color: ${meta.labelEn}`
                          }
                          aria-pressed={isSelectedColor}
                          onClick={() => setSelectedArrowColor(c)}
                          className={`cm-press w-4 h-4 rounded-full border-2 shrink-0 ${
                            isSelectedColor
                              ? 'scale-110 border-[var(--cm-text)] ring-1 ring-offset-1 ring-[var(--cm-accent)]'
                              : 'border-white/70 dark:border-black/40 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: meta.hex }}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {allowUserArrows && (
              <button
                type="button"
                data-testid="clear-user-arrows-btn"
                disabled={!hasAnyUserAnnotations}
                onClick={clearAllUserAnnotations}
                aria-label={isArBoard ? 'مسح الرسم' : 'Clear marks'}
                title={isArBoard ? 'مسح الرسم' : 'Clear marks'}
                className="cm-press inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md font-semibold border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40 whitespace-nowrap"
              >
                <Eraser className="w-3 h-3 shrink-0" />
                <span className={drawMode ? 'hidden sm:inline' : ''}>
                  {isArBoard ? 'مسح الرسم' : 'Clear Marks'}
                </span>
                {hasAnyUserAnnotations && (
                  <span className="font-mono tabular-nums">
                    ({userArrows.length + userColoredSquaresCount})
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              data-testid="sound-mute-toggle"
              aria-pressed={soundMuted}
              aria-label={
                soundMuted
                  ? isArBoard
                    ? 'تشغيل أصوات النقلات'
                    : 'Unmute move sounds'
                  : isArBoard
                  ? 'كتم أصوات النقلات'
                  : 'Mute move sounds'
              }
              onClick={toggleSoundMuted}
              className={`cm-press inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md font-semibold border whitespace-nowrap ${
                soundMuted
                  ? 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text-muted)]'
                  : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
              }`}
              title={
                soundMuted
                  ? isArBoard
                    ? 'الأصوات مكتومة — اضغط للتشغيل'
                    : 'Sounds muted — click to unmute'
                  : isArBoard
                  ? 'الأصوات مفعّلة — اضغط للكتم'
                  : 'Sounds on — click to mute'
              }
            >
              {soundMuted ? (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className={drawMode ? 'hidden sm:inline' : ''}>
                {soundMuted
                  ? isArBoard
                    ? 'مكتوم'
                    : 'Muted'
                  : isArBoard
                  ? 'الصوت'
                  : 'Sound'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};


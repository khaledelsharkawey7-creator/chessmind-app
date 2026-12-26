import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowRight,
  Brain,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  RefreshCw,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AnalyzedMove, AppLanguage, MoveClassification } from '../types/chess';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { BoardPlayerBar } from './BoardPlayerBar';
import { EvaluationBar } from './EvaluationBar';
import { EvaluationChart } from './EvaluationChart';
import { InlineExplorerPanel, useInlineExplorer } from './InlineExplorerPanel';
import { MoveCoachCard } from './MoveCoachCard';
import { RetryMistakesCard } from './RetryMistakesCard';
import {
  buildPreviewLineState,
  COACH_I18N,
  CoachPreviewAction,
  computeBoardScrollTargetTop,
  evaluateMoveCoach,
  jumpPreviewLine,
  PreviewLineState,
  PreviewModeKind,
  resolveCoachUserColor,
  resolveInitialGameAnalysisPly,
  stepPreviewLine,
} from '../utils/moveCoach';
import {
  computeOnDemandCoachPv,
  evaluateRetryPositionDepth10,
  getEngineRuntimeStatus,
  subscribeEngineRuntimeStatus,
  terminateCoachPvWorker,
} from '../services/stockfishEngine';
import { shouldContinueMainLineInGame } from '../utils/inlineExplorerLogic';
import {
  EngineRuntimeStatus,
  formatWhiteEvalLabel,
  resolveEngineStatusBadge,
} from '../utils/uciEvalParser';
import { playChessMoveSound, triggerChessHaptic } from '../utils/chessSound';
import {
  computeMaterialAndCaptures,
  computePlyPlayerClocks,
  formatClockDisplay,
  formatTimeSpentMicro,
  resolveOnBoardBadgeKind,
} from '../utils/boardPolish';
import { computeInternalContainerScrollTop } from '../utils/phase2Helpers';
import {
  findFirstRecurringWeaknessPly,
  PlayerCoachProfile,
} from '../utils/playerCoachProfile';
import { buildProgressiveOpeningTimeline } from '../utils/openingKnowledge';
import {
  getLichessOpeningsDbStatus,
  initLichessOpeningsDb,
  subscribeLichessOpeningsDb,
} from '../utils/lichessOpeningsDb';
import {
  buildGameClockTimeline,
  CLOCK_RADAR_I18N,
  evaluateMoveTimeContext,
  getNextCyclicPly,
} from '../utils/clockRadar';
import {
  applyUciMoveToFen,
  classifyRetryCandidateFast,
  collectUserRetryMistakes,
  evaluateRetryEngineComparison,
  RETRY_I18N,
  RetryFeedbackStatus,
  RetryMistakeItem,
} from '../utils/retryMistakes';

interface GameAnalysisViewProps {
  game: AnalyzedGame;
  initialPly?: number;
  language?: AppLanguage;
  linkedUsernames?: string[];
  playerCoachProfile?: PlayerCoachProfile | null;
  stockfishDepth: number;
  isReanalyzing: boolean;
  isBatchAnalyzing?: boolean;
  reanalyzeProgressText: string;
  onReanalyzeLocally: (game: AnalyzedGame) => void;
  onBackToDashboard: () => void;
}

const CLASSIFICATION_STYLES: Record<
  MoveClassification,
  { labelAr: string; labelEn: string; symbol: string; textClass: string; bgClass: string }
> = {
  Book: {
    labelAr: 'نظرية افتتاح',
    labelEn: 'Book',
    symbol: '📖',
    textClass: 'text-[var(--accent)]',
    bgClass: 'bg-[var(--accent-soft)] border-s-[3px] border-s-[var(--accent)]',
  },
  Forced: {
    labelAr: 'إجبارية',
    labelEn: 'Forced',
    symbol: '□',
    textClass: 'text-[var(--cm-text-muted)]',
    bgClass: 'bg-[var(--cm-surface-alt)]/70',
  },
  Great: {
    labelAr: 'نقلة رائعة',
    labelEn: 'Great Move',
    symbol: '!',
    textClass: 'text-[#0369A1] dark:text-[#38BDF8] font-bold',
    bgClass: 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 border-s-[3px] border-s-[#0284C7] dark:border-s-[#38BDF8]',
  },
  Best: {
    labelAr: 'أفضل نقلة',
    labelEn: 'Best',
    symbol: '★',
    textClass: 'text-[var(--sem-good-text)] font-bold',
    bgClass: 'bg-[var(--sem-good-bg)] border-s-[3px] border-s-[var(--sem-good-border)]',
  },
  Excellent: {
    labelAr: 'ممتازة',
    labelEn: 'Excellent',
    symbol: '✦',
    textClass: 'text-[var(--sem-good-text)] font-semibold',
    bgClass: 'bg-[var(--sem-good-bg)]/80 border-s-[3px] border-s-[var(--sem-good-border)]',
  },
  Good: {
    labelAr: 'جيدة',
    labelEn: 'Good',
    symbol: '✓',
    textClass: 'text-[var(--sem-good-text)]',
    bgClass: 'bg-[var(--sem-good-bg)]/55',
  },
  Inaccuracy: {
    labelAr: 'خطأ طفيف',
    labelEn: 'Inaccuracy',
    symbol: '?!',
    textClass: 'text-[var(--sem-warn-text)]',
    bgClass: 'bg-[var(--sem-warn-bg)] border-s-[3px] border-s-[var(--sem-warn-border)]',
  },
  Mistake: {
    labelAr: 'خطأ',
    labelEn: 'Mistake',
    symbol: '?',
    textClass: 'text-[var(--sem-warn-text)] font-semibold',
    bgClass: 'bg-[var(--sem-warn-bg)] border-s-[3px] border-s-[var(--sem-warn-border)]',
  },
  Blunder: {
    labelAr: 'خطأ فادح',
    labelEn: 'Blunder',
    symbol: '??',
    textClass: 'text-[var(--sem-bad-text)] font-bold',
    bgClass: 'bg-[var(--sem-bad-bg)] border-s-[3px] border-s-[var(--sem-bad-border)]',
  },
};

function getClassificationStyle(classification: MoveClassification | string | undefined) {
  if (!classification) return CLASSIFICATION_STYLES.Good;
  if (classification in CLASSIFICATION_STYLES) {
    return CLASSIFICATION_STYLES[classification as MoveClassification];
  }
  const lower = String(classification).trim().toLowerCase();
  if (lower === 'onlymove' || lower === 'only_move' || lower === 'only move') {
    return CLASSIFICATION_STYLES.Great;
  }
  return CLASSIFICATION_STYLES.Good;
}

export const GameAnalysisView: React.FC<GameAnalysisViewProps> = ({
  game,
  initialPly,
  language = 'ar',
  linkedUsernames,
  playerCoachProfile,
  stockfishDepth,
  isReanalyzing,
  isBatchAnalyzing = false,
  reanalyzeProgressText,
  onReanalyzeLocally,
  onBackToDashboard,
}) => {
  const [currentPly, setCurrentPly] = useState<number>(() =>
    resolveInitialGameAnalysisPly(initialPly, game.moves.length)
  );
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>(
    game.userColor
  );
  const [showArrows, setShowArrows] = useState<boolean>(true);
  const activeMoveBtnRef = useRef<HTMLButtonElement | null>(null);
  const moveListContainerRef = useRef<HTMLDivElement | null>(null);
  const boardSectionRef = useRef<HTMLDivElement | null>(null);
  const boardColumnRef = useRef<HTMLDivElement | null>(null);
  const mainSplitRef = useRef<HTMLDivElement | null>(null);
  const prevPlyForSoundRef = useRef<number>(currentPly);
  const prevGameIdForSoundRef = useRef<string>(game.gameId);
  const skipNextPlySoundRef = useRef<boolean>(false);
  const lastMoveSoundWasScrubRef = useRef<boolean>(false);
  const [isScrubbingGraph, setIsScrubbingGraph] = useState<boolean>(false);

  const [engineRuntimeStatus, setEngineRuntimeStatus] = useState<EngineRuntimeStatus>(
    () => getEngineRuntimeStatus()
  );

  useEffect(() => {
    return subscribeEngineRuntimeStatus((next) => {
      setEngineRuntimeStatus(next);
    });
  }, []);

  const engineStatusBadge = useMemo(
    () =>
      resolveEngineStatusBadge({
        language,
        runtimeStatus: engineRuntimeStatus,
        configuredDepth: stockfishDepth,
        gameEvalSource: game.evalSource,
        gameEngineBackend: game.engineBackend,
        gameAnalysisDepth: game.analysisDepth,
        gameEngineVersion: game.engineVersion,
      }),
    [
      language,
      engineRuntimeStatus,
      stockfishDepth,
      game.evalSource,
      game.engineBackend,
      game.analysisDepth,
      game.engineVersion,
    ]
  );

  // Isolated non-destructive Preview Mode state for Move Coach follow-up lines
  const [previewLine, setPreviewLine] = useState<PreviewLineState | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState<boolean>(false);
  const [loadingPreviewKind, setLoadingPreviewKind] = useState<PreviewModeKind | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [onDemandPvByFen, setOnDemandPvByFen] = useState<Record<string, string[]>>({});
  const previewRequestIdRef = useRef<number>(0);
  const lastPreviewSoundKeyRef = useRef<string>('');

  // Isolated non-destructive Interactive "Retry Your Mistakes" Mode state
  const [retryState, setRetryState] = useState<{
    items: RetryMistakeItem[];
    currentIndex: number;
    solvedIndices: number[];
    isCompleted: boolean;
    feedbackStatus: RetryFeedbackStatus;
    hintShown: boolean;
    displayFen: string;
    displayLastMoveUci?: string;
    displayArrows: BoardArrow[];
    flashSquare: string | null;
    returnPly: number;
    returnOrientation: 'white' | 'black';
  } | null>(null);
  const retryRequestIdRef = useRef<number>(0);
  const retryFlashTimerRef = useRef<number | null>(null);

  const clearRetryFlashTimer = useCallback(() => {
    if (retryFlashTimerRef.current !== null) {
      window.clearTimeout(retryFlashTimerRef.current);
      retryFlashTimerRef.current = null;
    }
  }, []);

  const exitRetryMode = useCallback(
    (restorePosition: boolean = false) => {
      retryRequestIdRef.current++;
      clearRetryFlashTimer();
      setRetryState((prev) => {
        if (prev && restorePosition) {
          setBoardOrientation(prev.returnOrientation);
          setCurrentPly(prev.returnPly);
        }
        return null;
      });
    },
    [clearRetryFlashTimer]
  );

  const exitPreviewMode = useCallback(() => {
    previewRequestIdRef.current++;
    setPreviewLine(null);
    setIsPreviewPlaying(false);
    setLoadingPreviewKind(null);
    setPreviewNotice(null);
    lastPreviewSoundKeyRef.current = '';
  }, []);

  const navigateToGamePly = useCallback(
    (next: number | ((prev: number) => number)) => {
      exitPreviewMode();
      exitRetryMode(false);
      setCurrentPly(next);
    },
    [exitPreviewMode, exitRetryMode]
  );

  const [lichessDbVersion, setLichessDbVersion] = useState<number>(
    () => getLichessOpeningsDbStatus().version
  );

  useEffect(() => {
    const unsubscribe = subscribeLichessOpeningsDb(() => {
      setLichessDbVersion(getLichessOpeningsDbStatus().version);
    });
    void initLichessOpeningsDb();
    return () => {
      unsubscribe();
      clearRetryFlashTimer();
      terminateCoachPvWorker();
    };
  }, [clearRetryFlashTimer]);

  useEffect(() => {
    exitPreviewMode();
    exitRetryMode(false);
    setBoardOrientation(game.userColor);
    const nextPly = resolveInitialGameAnalysisPly(initialPly, game.moves.length);
    prevGameIdForSoundRef.current = game.gameId;
    prevPlyForSoundRef.current = nextPly;
    setCurrentPly(nextPly);
  }, [game.gameId, game.moves.length, game.userColor, initialPly, exitPreviewMode, exitRetryMode]);

  // Immediately align the chessboard section cleanly at the top of the viewport when opening a game
  useEffect(() => {
    if (boardColumnRef.current) {
      boardColumnRef.current.scrollTop = 0;
    }
    if (mainSplitRef.current) {
      mainSplitRef.current.scrollTop = 0;
    }

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const boardEl = boardSectionRef.current;
        if (!boardEl) return;

        let stickyHeaderHeight = 0;
        const headerEl = document.querySelector('header');
        if (headerEl) {
          const pos = window.getComputedStyle(headerEl).position;
          if (pos === 'sticky' || pos === 'fixed') {
            stickyHeaderHeight = headerEl.getBoundingClientRect().height;
          }
        }

        const rect = boardEl.getBoundingClientRect();
        const targetTop = computeBoardScrollTargetTop({
          boardRectTop: rect.top,
          currentScrollY: window.scrollY,
          stickyHeaderHeight,
          padding: 12,
          boardHeight: rect.height,
          viewportHeight: window.innerHeight,
        });
        window.scrollTo({ top: targetTop, behavior: 'auto' });
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [game.gameId, initialPly]);

  // Play Web Audio chess move sound on ply navigation & chart scrubbing (silent on initial mount / game switch)
  useEffect(() => {
    if (prevGameIdForSoundRef.current !== game.gameId) {
      prevGameIdForSoundRef.current = game.gameId;
      prevPlyForSoundRef.current = currentPly;
      return;
    }
    if (prevPlyForSoundRef.current === currentPly) {
      return;
    }
    prevPlyForSoundRef.current = currentPly;

    if (skipNextPlySoundRef.current) {
      skipNextPlySoundRef.current = false;
      return;
    }

    const isScrub = lastMoveSoundWasScrubRef.current;
    lastMoveSoundWasScrubRef.current = false;

    if (currentPly >= 1 && currentPly <= game.moves.length) {
      const m = game.moves[currentPly - 1];
      const isFinalPly = currentPly === game.moves.length;
      playChessMoveSound(
        {
          san: m.san,
          isGameOver: isFinalPly && (m.san.endsWith('#') || m.mateAfter === 1 || m.mateAfter === -1),
        },
        { minIntervalMs: isScrub ? 75 : 30 }
      );
    } else if (currentPly === 0) {
      playChessMoveSound({ san: '' }, { minIntervalMs: isScrub ? 75 : 30 });
    }
  }, [currentPly, game.gameId, game.moves]);

  // Keep the current move visible strictly inside the move-list container (never scrolling window)
  useEffect(() => {
    if (!activeMoveBtnRef.current || !moveListContainerRef.current) {
      return;
    }
    const container = moveListContainerRef.current;
    const btn = activeMoveBtnRef.current;
    const containerRect = container.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const nextTop = computeInternalContainerScrollTop({
      containerScrollTop: container.scrollTop,
      containerTop: containerRect.top,
      containerHeight: containerRect.height,
      itemTop: btnRect.top,
      itemHeight: btnRect.height,
      padding: 8,
    });
    if (nextTop !== null) {
      container.scrollTop = nextTop;
    }
  }, [currentPly]);

  const currentMove: AnalyzedMove | null =
    currentPly >= 1 && currentPly <= game.moves.length
      ? game.moves[currentPly - 1]
      : null;

  const isMistakeOrBlunder =
    currentMove &&
    (currentMove.classification === 'Mistake' ||
      currentMove.classification === 'Blunder');

  const gameFenAtPly = useMemo(() => {
    if (!currentMove) {
      return new Chess().fen();
    }
    return currentMove.fenAfter;
  }, [currentMove]);

  // Built-in Inline Explorer controller for in-place variation exploration
  const inlineExplorer = useInlineExplorer({
    baseFen: gameFenAtPly,
    resetKey: `${game.gameId}:${currentPly}`,
    isBatchAnalyzing,
    defaultDepth: 15,
  });

  const coachUserColor = useMemo(
    () =>
      resolveCoachUserColor({
        gameId: game.gameId,
        userColor: game.userColor,
        username: game.username,
        linkedUsernames,
      }),
    [game.gameId, game.userColor, game.username, linkedUsernames]
  );

  // Precompute the first ply matching user's #1 recurring weakness motif ONCE per game
  const firstRecurringWeaknessPly = useMemo(
    () =>
      findFirstRecurringWeaknessPly(
        game.moves,
        coachUserColor,
        playerCoachProfile?.topWeakness?.motif ?? null
      ),
    [game.moves, coachUserColor, playerCoachProfile]
  );

  // Precompute progressive 3-level opening branch timeline (plies 1..24) ONCE per game
  const progressiveOpeningTimeline = useMemo(
    () =>
      buildProgressiveOpeningTimeline({
        moves: game.moves,
        openingName: game.openingName,
        gameId: game.gameId,
        maxPly: 24,
      }),
    [game.moves, game.openingName, game.gameId, lichessDbVersion]
  );

  // Local rule-based Move Coach evaluation for the currently selected move
  const coachResult = useMemo(() => {
    if (!currentMove) return null;
    const cachedReply = onDemandPvByFen[currentMove.fenAfter];
    const cachedBest = onDemandPvByFen[currentMove.fenBefore];
    const moveHistorySan =
      currentPly >= 1 && currentPly <= 24
        ? game.moves.slice(0, currentPly).map((m) => m.san)
        : undefined;
    const previousMove =
      currentPly >= 2 && currentPly <= game.moves.length
        ? game.moves[currentPly - 2]
        : null;
    return evaluateMoveCoach({
      move: currentMove,
      userColor: coachUserColor,
      evalPerspectiveColor: game.userColor,
      language,
      replyPvUci: cachedReply,
      bestPvUci: cachedBest,
      moveHistorySan,
      previousMove,
      gameMoves: game.moves,
      openingName: game.openingName,
      eco: game.eco,
      gameId: game.gameId,
      playerProfile: playerCoachProfile,
      firstRecurringWeaknessPly,
      progressiveOpeningTimeline,
    });
  }, [
    currentMove,
    currentPly,
    game.gameId,
    game.moves,
    game.openingName,
    game.eco,
    coachUserColor,
    game.userColor,
    language,
    onDemandPvByFen,
    playerCoachProfile,
    firstRecurringWeaknessPly,
    progressiveOpeningTimeline,
    lichessDbVersion,
  ]);

  // Precompute PGN clock timeline & Rush / Time-Pressure Radar summary ONCE per game
  const clockTimeline = useMemo(
    () => buildGameClockTimeline(game, coachUserColor),
    [game, coachUserColor]
  );

  // Per-move Rush & Time-Pressure Radar badge for the currently selected ply
  const currentMoveTimeRadar = useMemo(() => {
    if (!currentMove || !clockTimeline.hasClockData || coachUserColor === null) {
      return null;
    }
    const prevMove =
      currentPly >= 2 && currentPly <= game.moves.length
        ? game.moves[currentPly - 2]
        : null;
    const moverColor: 'w' | 'b' = currentMove.color === 'white' ? 'w' : 'b';
    return evaluateMoveTimeContext({
      move: currentMove,
      prevMove,
      clockEntry: clockTimeline.byPly[currentMove.ply],
      effectiveBaseTimeSec: clockTimeline.effectiveBaseTimeSec,
      isUserMove: moverColor === coachUserColor,
      language,
    });
  }, [currentMove, currentPly, game.moves, clockTimeline, coachUserColor, language]);

  const handleJumpNextRushMistake = useCallback(() => {
    const nextPly = getNextCyclicPly(clockTimeline.rushPlies, currentPly);
    if (nextPly !== null) {
      navigateToGamePly(nextPly);
    }
  }, [clockTimeline.rushPlies, currentPly, navigateToGamePly]);

  const handleJumpNextUnhurriedGoodMove = useCallback(() => {
    const nextPly = getNextCyclicPly(clockTimeline.unhurriedGoodPlies, currentPly);
    if (nextPly !== null) {
      navigateToGamePly(nextPly);
    }
  }, [clockTimeline.unhurriedGoodPlies, currentPly, navigateToGamePly]);

  // Chronological list of user Mistake / Blunder / MissedOpportunity plies for Retry Mode
  const retryMistakeItems = useMemo(
    () => collectUserRetryMistakes(game.moves, coachUserColor, game.userColor),
    [game.moves, coachUserColor, game.userColor]
  );

  const isRetryActive = retryState !== null;
  const activeRetryItem =
    retryState && !retryState.isCompleted
      ? retryState.items[retryState.currentIndex] || null
      : null;

  const resolveRetryItemBestMove = useCallback(
    async (item: RetryMistakeItem, itemIndex: number): Promise<RetryMistakeItem> => {
      if (item.bestMoveUci.length >= 4) return item;
      try {
        const computed = await computeOnDemandCoachPv(item.fenBefore, 10);
        const candidateUci = (
          computed.bestMoveUci ||
          computed.pvLineUci?.[0] ||
          ''
        )
          .trim()
          .toLowerCase();
        if (candidateUci.length >= 4) {
          const applied = applyUciMoveToFen(item.fenBefore, candidateUci);
          if (applied) {
            const updated: RetryMistakeItem = {
              ...item,
              bestMoveUci: candidateUci,
              bestMoveSan: applied.san,
            };
            setRetryState((prev) => {
              if (!prev || !prev.items[itemIndex]) return prev;
              if (prev.items[itemIndex].ply !== item.ply) return prev;
              const nextItems = [...prev.items];
              nextItems[itemIndex] = updated;
              return { ...prev, items: nextItems };
            });
            return updated;
          }
        }
      } catch {
        // ignore and return original item
      }
      return item;
    },
    []
  );

  const enterRetryMode = useCallback(() => {
    if (retryMistakeItems.length === 0) return;
    exitPreviewMode();
    if (inlineExplorer.isActive) {
      inlineExplorer.exitExplorer();
    }
    retryRequestIdRef.current++;
    clearRetryFlashTimer();
    const first = retryMistakeItems[0];
    setBoardOrientation(first.color);
    skipNextPlySoundRef.current = true;
    setCurrentPly(Math.max(0, first.ply - 1));
    setRetryState({
      items: retryMistakeItems,
      currentIndex: 0,
      solvedIndices: [],
      isCompleted: false,
      feedbackStatus: 'idle',
      hintShown: false,
      displayFen: first.fenBefore,
      displayLastMoveUci: undefined,
      displayArrows: [],
      flashSquare: null,
      returnPly: currentPly,
      returnOrientation: boardOrientation,
    });
    if (first.bestMoveUci.length < 4) {
      void resolveRetryItemBestMove(first, 0);
    }
  }, [
    retryMistakeItems,
    exitPreviewMode,
    inlineExplorer,
    clearRetryFlashTimer,
    currentPly,
    boardOrientation,
    resolveRetryItemBestMove,
  ]);

  const handleRetryShowHint = useCallback(async () => {
    if (!retryState || retryState.isCompleted) return;
    const idx = retryState.currentIndex;
    const item = retryState.items[idx];
    if (!item) return;
    if (item.bestMoveUci.length < 4) {
      await resolveRetryItemBestMove(item, idx);
    }
    setRetryState((prev) => {
      if (!prev || prev.isCompleted || prev.currentIndex !== idx) return prev;
      return { ...prev, hintShown: true };
    });
  }, [retryState, resolveRetryItemBestMove]);

  const handleRetryShowAnswer = useCallback(async () => {
    if (!retryState || retryState.isCompleted) return;
    const idx = retryState.currentIndex;
    const rawItem = retryState.items[idx];
    if (!rawItem) return;
    const reqId = ++retryRequestIdRef.current;
    clearRetryFlashTimer();
    const item =
      rawItem.bestMoveUci.length >= 4
        ? rawItem
        : await resolveRetryItemBestMove(rawItem, idx);
    if (reqId !== retryRequestIdRef.current) return;
    const applied = applyUciMoveToFen(item.fenBefore, item.bestMoveUci);
    if (!applied) return;
    playChessMoveSound({ san: item.bestMoveSan || applied.san }, { minIntervalMs: 30 });
    setRetryState((prev) => {
      if (!prev || prev.currentIndex !== idx) return prev;
      return {
        ...prev,
        feedbackStatus: 'revealed_answer',
        displayFen: applied.fenAfter,
        displayLastMoveUci: item.bestMoveUci,
        displayArrows: [
          {
            from: item.bestMoveUci.slice(0, 2),
            to: item.bestMoveUci.slice(2, 4),
            color: 'green',
            rank: 1,
          },
        ],
        flashSquare: null,
      };
    });
  }, [retryState, clearRetryFlashTimer, resolveRetryItemBestMove]);

  const handleRetryNext = useCallback(() => {
    if (!retryState) return;
    retryRequestIdRef.current++;
    clearRetryFlashTimer();
    const nextIndex = retryState.currentIndex + 1;
    if (nextIndex >= retryState.items.length) {
      setRetryState((prev) => (prev ? { ...prev, isCompleted: true } : prev));
      return;
    }
    const nextItem = retryState.items[nextIndex];
    setBoardOrientation(nextItem.color);
    skipNextPlySoundRef.current = true;
    setCurrentPly(Math.max(0, nextItem.ply - 1));
    setRetryState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        currentIndex: nextIndex,
        feedbackStatus: 'idle',
        hintShown: false,
        displayFen: nextItem.fenBefore,
        displayLastMoveUci: undefined,
        displayArrows: [],
        flashSquare: null,
      };
    });
    if (nextItem.bestMoveUci.length < 4) {
      void resolveRetryItemBestMove(nextItem, nextIndex);
    }
  }, [retryState, clearRetryFlashTimer, resolveRetryItemBestMove]);

  const triggerRetryBounceFlash = useCallback(
    (item: RetryMistakeItem, targetSquare: string, status: 'same_mistake' | 'wrong') => {
      clearRetryFlashTimer();
      setRetryState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          displayFen: item.fenBefore,
          displayLastMoveUci: undefined,
          displayArrows: [],
          feedbackStatus: status,
          flashSquare: targetSquare,
        };
      });
      retryFlashTimerRef.current = window.setTimeout(() => {
        setRetryState((prev) => (prev ? { ...prev, flashSquare: null } : prev));
        retryFlashTimerRef.current = null;
      }, 550);
    },
    [clearRetryFlashTimer]
  );

  const handleRetryBoardMove = useCallback(
    async (uci: string) => {
      if (!retryState || retryState.isCompleted) return;
      if (
        retryState.feedbackStatus === 'checking' ||
        retryState.feedbackStatus === 'solved_best' ||
        retryState.feedbackStatus === 'solved_alternative' ||
        retryState.feedbackStatus === 'revealed_answer'
      ) {
        return;
      }

      const item = retryState.items[retryState.currentIndex];
      if (!item) return;

      const normalizedUci = uci.trim().toLowerCase();
      const targetSquare = normalizedUci.slice(2, 4);
      const fastMatch = classifyRetryCandidateFast({
        item,
        candidateUci: normalizedUci,
      });

      if (fastMatch === 'same_mistake') {
        triggerRetryBounceFlash(item, targetSquare, 'same_mistake');
        return;
      }

      const appliedCandidate = applyUciMoveToFen(item.fenBefore, normalizedUci);
      if (!appliedCandidate) {
        triggerRetryBounceFlash(item, targetSquare, 'wrong');
        return;
      }

      if (fastMatch === 'best' || fastMatch === 'alternative_known') {
        const status: RetryFeedbackStatus =
          fastMatch === 'best' ? 'solved_best' : 'solved_alternative';
        triggerChessHaptic('success');
        setRetryState((prev) => {
          if (!prev) return prev;
          const nextSolved = prev.solvedIndices.includes(prev.currentIndex)
            ? prev.solvedIndices
            : [...prev.solvedIndices, prev.currentIndex];
          return {
            ...prev,
            solvedIndices: nextSolved,
            feedbackStatus: status,
            displayFen: appliedCandidate.fenAfter,
            displayLastMoveUci: normalizedUci,
            displayArrows: [
              {
                from: normalizedUci.slice(0, 2),
                to: normalizedUci.slice(2, 4),
                color: 'green',
                rank: 1,
              },
            ],
            flashSquare: null,
          };
        });
        return;
      }

      // On-demand fast Stockfish Depth 10 check comparing candidate vs best move (<= 0.6 pawns)
      const reqId = ++retryRequestIdRef.current;
      const itemIdx = retryState.currentIndex;
      setRetryState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          feedbackStatus: 'checking',
          displayFen: appliedCandidate.fenAfter,
          displayLastMoveUci: normalizedUci,
          displayArrows: [],
          flashSquare: null,
        };
      });

      const resolvedItem =
        item.bestMoveUci.length >= 4
          ? item
          : await resolveRetryItemBestMove(item, itemIdx);
      if (reqId !== retryRequestIdRef.current) return;

      if (resolvedItem.bestMoveUci.length >= 4 && normalizedUci === resolvedItem.bestMoveUci) {
        triggerChessHaptic('success');
        setRetryState((prev) => {
          if (!prev) return prev;
          const nextSolved = prev.solvedIndices.includes(prev.currentIndex)
            ? prev.solvedIndices
            : [...prev.solvedIndices, prev.currentIndex];
          return {
            ...prev,
            solvedIndices: nextSolved,
            feedbackStatus: 'solved_best',
            displayFen: appliedCandidate.fenAfter,
            displayLastMoveUci: normalizedUci,
            displayArrows: [
              {
                from: normalizedUci.slice(0, 2),
                to: normalizedUci.slice(2, 4),
                color: 'green',
                rank: 1,
              },
            ],
            flashSquare: null,
          };
        });
        return;
      }

      const appliedBest = applyUciMoveToFen(resolvedItem.fenBefore, resolvedItem.bestMoveUci);
      try {
        const [candEval, bestEval] = await Promise.all([
          evaluateRetryPositionDepth10(appliedCandidate.fenAfter),
          appliedBest
            ? evaluateRetryPositionDepth10(appliedBest.fenAfter)
            : Promise.resolve(null),
        ]);

        if (reqId !== retryRequestIdRef.current) return;

        if (!candEval) {
          triggerRetryBounceFlash(resolvedItem, targetSquare, 'wrong');
          return;
        }

        const refCpWhite = bestEval ? bestEval.cpWhite : resolvedItem.cpBeforeWhite;
        const refMateWhite = bestEval ? bestEval.mateWhite : resolvedItem.mateBeforeWhite;

        const verdict = evaluateRetryEngineComparison({
          moverColor: resolvedItem.userColor,
          bestEvalWhiteCp: refCpWhite,
          bestMateWhite: refMateWhite,
          candidateEvalWhiteCp: candEval.cpWhite,
          candidateMateWhite: candEval.mateWhite,
          toleranceCp: 60,
        });

        if (verdict === 'good_alternative') {
          triggerChessHaptic('success');
          setRetryState((prev) => {
            if (!prev) return prev;
            const nextSolved = prev.solvedIndices.includes(prev.currentIndex)
              ? prev.solvedIndices
              : [...prev.solvedIndices, prev.currentIndex];
            return {
              ...prev,
              solvedIndices: nextSolved,
              feedbackStatus: 'solved_alternative',
              displayFen: appliedCandidate.fenAfter,
              displayLastMoveUci: normalizedUci,
              displayArrows: [
                {
                  from: normalizedUci.slice(0, 2),
                  to: normalizedUci.slice(2, 4),
                  color: 'green',
                  rank: 1,
                },
              ],
              flashSquare: null,
            };
          });
        } else {
          triggerRetryBounceFlash(resolvedItem, targetSquare, 'wrong');
        }
      } catch {
        if (reqId !== retryRequestIdRef.current) return;
        triggerRetryBounceFlash(resolvedItem, targetSquare, 'wrong');
      }
    },
    [retryState, triggerRetryBounceFlash, resolveRetryItemBestMove]
  );

  // Play Web Audio sound whenever Preview Mode steps to a new PV ply
  useEffect(() => {
    if (!previewLine) return;
    const step = previewLine.steps[previewLine.currentIndex];
    if (!step) return;
    const soundKey = `${previewLine.kind}:${previewLine.startFen}:${previewLine.currentIndex}`;
    if (lastPreviewSoundKeyRef.current === soundKey) return;
    lastPreviewSoundKeyRef.current = soundKey;
    playChessMoveSound(
      {
        san: step.moveSan || '',
        isGameOver: Boolean(step.moveSan && step.moveSan.endsWith('#')),
      },
      { minIntervalMs: 35 }
    );
  }, [previewLine]);

  // Smooth step-by-step auto-playback while Preview Mode is playing
  useEffect(() => {
    if (!previewLine || !isPreviewPlaying) return;
    if (previewLine.currentIndex >= previewLine.steps.length - 1) {
      setIsPreviewPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPreviewLine((prev) => (prev ? stepPreviewLine(prev, 1) : null));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [previewLine, isPreviewPlaying]);

  const handleTriggerPreview = useCallback(
    async (action: CoachPreviewAction) => {
      if (inlineExplorer.isActive) {
        inlineExplorer.exitExplorer();
      }
      const reqId = ++previewRequestIdRef.current;
      setPreviewNotice(null);

      let pvMoves =
        onDemandPvByFen[action.startFen] && onDemandPvByFen[action.startFen].length >= 2
          ? onDemandPvByFen[action.startFen]
          : action.storedPvUci;

      if (pvMoves.length < 2) {
        setLoadingPreviewKind(action.kind);
        try {
          const computed = await computeOnDemandCoachPv(action.startFen, 12);
          if (reqId !== previewRequestIdRef.current) return;
          if (computed.pvLineUci.length > 0) {
            pvMoves = computed.pvLineUci;
            setOnDemandPvByFen((prev) => ({
              ...prev,
              [action.startFen]: computed.pvLineUci,
            }));
          }
        } catch {
          if (reqId !== previewRequestIdRef.current) return;
        } finally {
          if (reqId === previewRequestIdRef.current) {
            setLoadingPreviewKind(null);
          }
        }
      }

      if (reqId !== previewRequestIdRef.current) return;

      const built = buildPreviewLineState({
        kind: action.kind,
        startFen: action.startFen,
        pvUci: pvMoves,
        maxPlies: 6,
        titleLabel: action.label,
      });

      if (built.steps.length <= 1) {
        setPreviewLine(null);
        setIsPreviewPlaying(false);
        setPreviewNotice(COACH_I18N[language].previewEmptyFallback);
        return;
      }

      lastPreviewSoundKeyRef.current = '';
      setPreviewLine(built);
      setIsPreviewPlaying(built.steps.length > 2);
    },
    [inlineExplorer, onDemandPvByFen, language]
  );

  // Keyboard navigation (Left/Right arrow keys — respects variation if exploring, auto-exits Preview Mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const forwardKey = language === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      const backKey = language === 'ar' ? 'ArrowRight' : 'ArrowLeft';

      if (inlineExplorer.isActive) {
        if (e.key === forwardKey) {
          e.preventDefault();
          inlineExplorer.stepForward();
        } else if (e.key === backKey) {
          e.preventDefault();
          inlineExplorer.stepBack();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          inlineExplorer.exitExplorer();
        }
        return;
      }

      if (isRetryActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          exitRetryMode(true);
        }
        return;
      }

      if (previewLine && e.key === 'Escape') {
        e.preventDefault();
        exitPreviewMode();
        return;
      }

      if (e.key === forwardKey) {
        e.preventDefault();
        navigateToGamePly((p) => Math.min(game.moves.length, p + 1));
      } else if (e.key === backKey) {
        e.preventDefault();
        navigateToGamePly((p) => Math.max(0, p - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        navigateToGamePly(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        navigateToGamePly(game.moves.length);
      } else if (
        (e.key === 'f' || e.key === 'F') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    game.moves.length,
    inlineExplorer.isActive,
    inlineExplorer.stepForward,
    inlineExplorer.stepBack,
    inlineExplorer.exitExplorer,
    isRetryActive,
    exitRetryMode,
    previewLine,
    exitPreviewMode,
    navigateToGamePly,
    language,
  ]);

  const gameActiveArrows: BoardArrow[] = useMemo(() => {
    if (!currentMove || !isMistakeOrBlunder) return [];
    const list: BoardArrow[] = [];
    if (
      currentMove.bestMoveUci &&
      currentMove.bestMoveUci.length >= 4 &&
      currentMove.bestMoveUci !== currentMove.uci
    ) {
      list.push({
        from: currentMove.bestMoveUci.slice(0, 2),
        to: currentMove.bestMoveUci.slice(2, 4),
        color: 'black',
        label: language === 'ar' ? 'أفضل نقلة' : 'Best move',
      });
    }
    if (
      currentMove.opponentBestResponseUci &&
      currentMove.opponentBestResponseUci.length >= 4
    ) {
      list.push({
        from: currentMove.opponentBestResponseUci.slice(0, 2),
        to: currentMove.opponentBestResponseUci.slice(2, 4),
        color: 'red',
        label: language === 'ar' ? 'أقوى رد للخصم' : 'Strongest reply',
      });
    }
    return list;
  }, [currentMove, isMistakeOrBlunder, language]);

  // Group moves into pairs
  const movePairs = useMemo(() => {
    const pairs: Array<{
      moveNumber: number;
      white?: AnalyzedMove;
      black?: AnalyzedMove;
    }> = [];
    for (const m of game.moves) {
      if (m.color === 'white') {
        pairs.push({ moveNumber: m.moveNumber, white: m });
      } else {
        const last = pairs[pairs.length - 1];
        if (last && last.moveNumber === m.moveNumber) {
          last.black = m;
        } else {
          pairs.push({ moveNumber: m.moveNumber, black: m });
        }
      }
    }
    return pairs;
  }, [game.moves]);

  // Absolute White-perspective evaluation for the EvaluationBar
  const { gameEvalWhiteCp, gameEvalWhiteMate } = useMemo(() => {
    if (!currentMove) {
      return { gameEvalWhiteCp: 0, gameEvalWhiteMate: null as number | null };
    }
    const whiteSign = game.userColor === 'white' ? 1 : -1;
    const wMate =
      currentMove.mateAfter !== null &&
      currentMove.mateAfter !== undefined &&
      Number.isFinite(currentMove.mateAfter) &&
      currentMove.mateAfter !== 0
        ? currentMove.mateAfter * whiteSign
        : null;
    const wCp = currentMove.cpAfter * whiteSign;
    return { gameEvalWhiteCp: wCp, gameEvalWhiteMate: wMate };
  }, [currentMove, game.userColor]);

  // Handle interactive board move right on GameAnalysisView:
  // In Retry Mode -> validates against user's mistake position without mutating game history.
  // Otherwise -> playing the exact game move advances the main line; playing ANY OTHER move enters Inline Explorer IN PLACE!
  const handleBoardMove = (uci: string) => {
    if (isRetryActive) {
      void handleRetryBoardMove(uci);
      return;
    }
    if (previewLine) {
      const activePreviewFen =
        previewLine.steps[previewLine.currentIndex]?.fen || gameFenAtPly;
      exitPreviewMode();
      inlineExplorer.startAtPosition(activePreviewFen, uci);
      return;
    }
    if (!inlineExplorer.isActive) {
      if (shouldContinueMainLineInGame(currentPly, game.moves, uci)) {
        // Sound already played inside ChessBoard.tryExecuteMove
        skipNextPlySoundRef.current = true;
        setCurrentPly((p) => Math.min(game.moves.length, p + 1));
        return;
      }
      inlineExplorer.startAtPosition(gameFenAtPly, uci);
      return;
    }
    inlineExplorer.playMove(uci);
  };

  const handleSelectPlyFromChart = (ply: number, isScrubbing?: boolean) => {
    if (inlineExplorer.isActive) {
      inlineExplorer.exitExplorer();
    }
    exitPreviewMode();
    exitRetryMode(false);
    lastMoveSoundWasScrubRef.current = Boolean(isScrubbing);
    setCurrentPly(Math.max(0, Math.min(game.moves.length, ply)));
  };

  const formatMoveEvalWhitePerspective = (m: AnalyzedMove): string => {
    const whiteSign = game.userColor === 'white' ? 1 : -1;
    const wMate =
      m.mateAfter !== null &&
      m.mateAfter !== undefined &&
      Number.isFinite(m.mateAfter) &&
      m.mateAfter !== 0
        ? m.mateAfter * whiteSign
        : null;
    const wCp = Number.isFinite(m.cpAfter) ? m.cpAfter * whiteSign : 0;
    return formatWhiteEvalLabel(wCp, wMate);
  };

  const previewActiveStep = previewLine
    ? previewLine.steps[previewLine.currentIndex] || previewLine.steps[0]
    : null;

  const previewArrows: BoardArrow[] = useMemo(() => {
    if (!previewLine) return [];
    const activeStep =
      previewLine.steps[previewLine.currentIndex] || previewLine.steps[0];
    const moveUciToHighlight =
      activeStep?.moveUci || previewLine.steps[1]?.moveUci || null;
    if (!moveUciToHighlight || moveUciToHighlight.length < 4) return [];
    const arrowColor: BoardArrow['color'] =
      previewLine.kind === 'refutation'
        ? previewLine.currentIndex % 2 === 1 || previewLine.currentIndex === 0
          ? 'red'
          : 'blue'
        : previewLine.currentIndex % 2 === 1 || previewLine.currentIndex === 0
        ? 'black'
        : 'blue';
    return [
      {
        from: moveUciToHighlight.slice(0, 2),
        to: moveUciToHighlight.slice(2, 4),
        color: arrowColor,
        rank: 1,
      },
    ];
  }, [previewLine]);

  const isRetryResolved = Boolean(
    retryState &&
      (retryState.feedbackStatus === 'solved_best' ||
        retryState.feedbackStatus === 'solved_alternative' ||
        retryState.feedbackStatus === 'revealed_answer')
  );

  const retryHighlightSquares =
    isRetryActive &&
    retryState?.hintShown &&
    activeRetryItem &&
    activeRetryItem.bestMoveUci.length >= 2 &&
    !isRetryResolved
      ? [activeRetryItem.bestMoveUci.slice(0, 2)]
      : [];

  const displayedFen = isRetryActive
    ? retryState!.displayFen
    : inlineExplorer.isActive
    ? inlineExplorer.activeFen
    : previewActiveStep
    ? previewActiveStep.fen
    : gameFenAtPly;
  const displayedLastMove = isRetryActive
    ? retryState!.displayLastMoveUci
    : inlineExplorer.isActive
    ? inlineExplorer.lastMoveUci
    : previewActiveStep
    ? previewActiveStep.moveUci || undefined
    : currentMove?.uci;
  const displayedArrows = isRetryActive
    ? retryState!.displayArrows
    : inlineExplorer.isActive
    ? inlineExplorer.explorerArrows
    : previewLine
    ? previewArrows
    : gameActiveArrows;
  const displayedEvalCp = inlineExplorer.isActive
    ? inlineExplorer.evalWhiteCp
    : gameEvalWhiteCp;
  const displayedEvalMate = inlineExplorer.isActive
    ? inlineExplorer.evalWhiteMate
    : gameEvalWhiteMate;

  const canRetryMistakes = coachUserColor !== null && retryMistakeItems.length > 0;
  const retryDict = RETRY_I18N[language];

  // Live captured material & net advantage for the currently displayed board FEN
  const materialSnapshot = useMemo(
    () => computeMaterialAndCaptures(displayedFen),
    [displayedFen]
  );

  // Live per-side remaining clocks & last-move time spent (strictly when PGN has [%clk])
  const plyPlayerClocks = useMemo(
    () => computePlyPlayerClocks(game, clockTimeline, currentPly),
    [game, clockTimeline, currentPly]
  );

  // Resolve White & Black player names/ratings so slim bars swap accurately on board flip
  const whitePlayerInfo = useMemo(
    () =>
      game.userColor === 'white'
        ? { name: game.username, rating: game.userRating }
        : { name: game.opponentName, rating: game.opponentRating },
    [game.userColor, game.username, game.userRating, game.opponentName, game.opponentRating]
  );
  const blackPlayerInfo = useMemo(
    () =>
      game.userColor === 'black'
        ? { name: game.username, rating: game.userRating }
        : { name: game.opponentName, rating: game.opponentRating },
    [game.userColor, game.username, game.userRating, game.opponentName, game.opponentRating]
  );

  const topSideColor: 'white' | 'black' = boardOrientation === 'white' ? 'black' : 'white';
  const bottomSideColor: 'white' | 'black' = boardOrientation === 'white' ? 'white' : 'black';

  // On-board move classification badge (strictly hidden in Retry Mode, Explorer Mode, and Preview Mode)
  const isAntiSpoilerActive = isRetryActive || inlineExplorer.isActive || Boolean(previewLine);
  const onBoardMoveBadge = useMemo(() => {
    const resolvedClassification: MoveClassification | undefined =
      coachResult?.badgeType === 'Forced'
        ? 'Forced'
        : coachResult?.badgeType === 'Great'
        ? 'Great'
        : currentMove?.classification;
    return resolveOnBoardBadgeKind({
      classification: resolvedClassification,
      isBookMove: coachResult?.badgeType === 'Book' || currentMove?.classification === 'Book',
      greatMoveSpecial: currentMove?.greatMoveSpecial ?? null,
      isAntiSpoilerActive,
    });
  }, [
    currentMove?.classification,
    currentMove?.greatMoveSpecial,
    coachResult?.badgeType,
    isAntiSpoilerActive,
  ]);

  return (
    <div className="cm-view-enter w-full flex-1 min-h-0 flex flex-col bg-[var(--cm-bg)] text-[var(--cm-text)] lg:overflow-hidden">
      {/* Sub-header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 sm:px-5 py-2 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              exitPreviewMode();
              exitRetryMode(false);
              inlineExplorer.exitExplorer();
              onBackToDashboard();
            }}
            className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--cm-surface)] border border-[var(--cm-border-strong)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap shrink-0"
          >
            <ArrowRight className={`w-3.5 h-3.5 ${language === 'en' ? 'rotate-180' : ''}`} />
            <span>
              {language === 'ar' ? 'العودة للوحة التحليلات' : 'Back to Dashboard'}
            </span>
          </button>

          <div className="text-sm font-semibold text-[var(--cm-text)] flex flex-wrap items-center gap-2">
            <span>{game.username}</span>
            <span className="font-mono text-xs text-[var(--cm-text-muted)]">
              ({game.userRating})
            </span>
            <span className="text-[var(--cm-text-muted)]">
              {language === 'ar' ? 'ضد' : 'vs'}
            </span>
            <span>{game.opponentName}</span>
            <span className="font-mono text-xs text-[var(--cm-text-muted)]">
              ({game.opponentRating})
            </span>
            <span aria-hidden="true" className="text-[var(--cm-text-muted)]">·</span>
            <span className="font-mono text-xs font-bold text-[var(--cm-text)]">
              {game.eco} {game.openingName}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Interactive Retry Your Mistakes Mode Button (or subtle disabled pill when userColor !== null && N === 0) */}
          {coachUserColor !== null &&
            (canRetryMistakes || isRetryActive ? (
              <button
                type="button"
                data-testid="retry-mistakes-btn"
                onClick={() => {
                  if (isRetryActive) {
                    exitRetryMode(true);
                  } else {
                    enterRetryMode();
                  }
                }}
                className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 shadow-xs ${
                  isRetryActive
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)] ring-2 ring-[var(--accent)]/35'
                    : 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)] hover:opacity-95'
                }`}
              >
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span>{retryDict.entryButton(retryMistakeItems.length)}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                data-testid="retry-mistakes-empty-pill"
                title={retryDict.entryDisabledTooltip}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-muted)] opacity-75 cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <Target className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span>{retryDict.emptyPill}</span>
              </button>
            ))}

          {/* Toggle Inline Explorer Button */}
          <button
            type="button"
            data-testid="game-toggle-explorer-btn"
            onClick={() => {
              exitPreviewMode();
              exitRetryMode(false);
              if (inlineExplorer.isActive) {
                inlineExplorer.exitExplorer();
              } else {
                inlineExplorer.startAtPosition(gameFenAtPly);
              }
            }}
            className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 ${
              inlineExplorer.isActive
                ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {inlineExplorer.isActive
                ? language === 'ar'
                  ? 'إغلاق وضع المستكشف'
                  : 'Close Explorer'
                : language === 'ar'
                ? 'وضع المستكشف'
                : 'Explorer Mode'}
            </span>
          </button>

          {/* Toggle Arrows Button */}
          <button
            type="button"
            onClick={() => setShowArrows((v) => !v)}
            className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 ${
              showArrows
                ? 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)]'
                : 'bg-[var(--cm-surface)] text-[var(--cm-text-muted)] border-[var(--cm-border)] hover:bg-[var(--cm-surface-hover)]'
            }`}
          >
            {showArrows ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>
              {showArrows
                ? language === 'ar'
                  ? 'إخفاء الأسهم'
                  : 'Hide Arrows'
                : language === 'ar'
                ? 'إظهار الأسهم'
                : 'Show Arrows'}
            </span>
          </button>

          {/* Flip Board Button */}
          <button
            type="button"
            onClick={() =>
              setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'))
            }
            className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'قلب الرقعة' : 'Flip Board'}</span>
          </button>

          {/* Honest Engine Status Pill */}
          <span
            data-testid="game-engine-status-pill"
            data-engine-variant={engineStatusBadge.variant}
            title={engineStatusBadge.title}
            dir="ltr"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border whitespace-nowrap shrink-0 ${
              engineStatusBadge.variant === 'stockfish'
                ? 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/45'
                : engineStatusBadge.variant === 'fallback'
                ? 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/50'
                : engineStatusBadge.variant === 'cloud'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'
                : 'bg-[var(--cm-surface)] text-[var(--cm-text-muted)] border-[var(--cm-border)]'
            }`}
          >
            {engineStatusBadge.variant === 'stockfish' && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[var(--sem-good-border)] shrink-0"
              />
            )}
            <span>{engineStatusBadge.label}</span>
          </span>

          {/* Optional Local Stockfish Re-Analysis Button */}
          <button
            type="button"
            data-testid="reanalyze-locally-btn"
            disabled={isReanalyzing}
            onClick={() => onReanalyzeLocally(game)}
            className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>
              {isReanalyzing
                ? reanalyzeProgressText ||
                  (language === 'ar' ? 'جاري التحليل المحلي...' : 'Analyzing locally...')
                : language === 'ar'
                ? `إعادة تحليل محلياً (عمق ${stockfishDepth})`
                : `Re-analyze Locally (D${stockfishDepth})`}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split: Unified 100vh Desktop Workspace (Board + Nav | Coach/Retry Card + Analysis Panel) */}
      <div
        ref={mainSplitRef}
        className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] gap-3.5 lg:gap-4 p-3 lg:px-5 lg:py-3 overflow-y-auto lg:overflow-hidden"
      >
        {/* Zone 1: Board + Evaluation Bar + Navigation Controls (fits cleanly in 100vh on desktop across both Main Analysis & Retry Mode) */}
        <div
          ref={boardColumnRef}
          className="order-1 lg:col-span-7 lg:row-span-2 flex flex-col items-center justify-center h-full min-h-0 lg:overflow-hidden"
        >
          <div
            ref={boardSectionRef}
            data-testid="game-analysis-board-section"
            className="w-full max-w-[540px] lg:max-w-[min(100%,510px,calc(100vh-16.75rem))] shrink-0"
          >
            {isRetryActive && (
              <div
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                data-testid="board-retry-topbar"
                className="flex items-center justify-between gap-2 px-1 mb-2 min-h-[26px]"
              >
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold whitespace-nowrap">
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>{retryDict.bannerTitle}</span>
                </span>
                <span className="text-[11px] text-[var(--cm-text-muted)] truncate">
                  {language === 'ar'
                    ? 'جد النقلة الأفضل على الرقعة لتصحيح خطئك'
                    : 'Play the best move on the board to fix your mistake'}
                </span>
              </div>
            )}
            <ChessBoard
              fen={displayedFen}
              orientation={boardOrientation}
              language={language}
              interactive={
                !isRetryActive ||
                (!retryState!.isCompleted &&
                  !isRetryResolved &&
                  retryState!.feedbackStatus !== 'checking')
              }
              onMove={handleBoardMove}
              lastMoveUci={displayedLastMove}
              moveBadge={onBoardMoveBadge}
              moveAnimationKey={`${game.gameId}-${currentPly}`}
              disableAnimation={isScrubbingGraph}
              arrows={displayedArrows}
              showArrows={
                isRetryActive || inlineExplorer.isActive || Boolean(previewLine)
                  ? true
                  : showArrows
              }
              highlightSquares={retryHighlightSquares}
              flashSquare={isRetryActive ? retryState!.flashSquare : null}
              allowUserArrows={true}
              topPlayerBar={
                <BoardPlayerBar
                  position="top"
                  sideColor={topSideColor}
                  playerName={
                    topSideColor === 'white' ? whitePlayerInfo.name : blackPlayerInfo.name
                  }
                  rating={
                    topSideColor === 'white' ? whitePlayerInfo.rating : blackPlayerInfo.rating
                  }
                  capturedPieces={
                    topSideColor === 'white'
                      ? materialSnapshot.capturedByWhite
                      : materialSnapshot.capturedByBlack
                  }
                  materialAdvantage={
                    topSideColor === 'white'
                      ? materialSnapshot.whiteAdvantage
                      : materialSnapshot.blackAdvantage
                  }
                  hasClockData={plyPlayerClocks.hasClockData}
                  clockSec={
                    topSideColor === 'white'
                      ? plyPlayerClocks.whiteClockSec
                      : plyPlayerClocks.blackClockSec
                  }
                  timeSpentSec={
                    topSideColor === 'white'
                      ? plyPlayerClocks.whiteTimeSpentSec
                      : plyPlayerClocks.blackTimeSpentSec
                  }
                  isLastMover={plyPlayerClocks.lastMoverColor === topSideColor}
                  language={language}
                />
              }
              bottomPlayerBar={
                <BoardPlayerBar
                  position="bottom"
                  sideColor={bottomSideColor}
                  playerName={
                    bottomSideColor === 'white' ? whitePlayerInfo.name : blackPlayerInfo.name
                  }
                  rating={
                    bottomSideColor === 'white' ? whitePlayerInfo.rating : blackPlayerInfo.rating
                  }
                  capturedPieces={
                    bottomSideColor === 'white'
                      ? materialSnapshot.capturedByWhite
                      : materialSnapshot.capturedByBlack
                  }
                  materialAdvantage={
                    bottomSideColor === 'white'
                      ? materialSnapshot.whiteAdvantage
                      : materialSnapshot.blackAdvantage
                  }
                  hasClockData={plyPlayerClocks.hasClockData}
                  clockSec={
                    bottomSideColor === 'white'
                      ? plyPlayerClocks.whiteClockSec
                      : plyPlayerClocks.blackClockSec
                  }
                  timeSpentSec={
                    bottomSideColor === 'white'
                      ? plyPlayerClocks.whiteTimeSpentSec
                      : plyPlayerClocks.blackTimeSpentSec
                  }
                  isLastMover={plyPlayerClocks.lastMoverColor === bottomSideColor}
                  language={language}
                />
              }
              explorerControl={
                isRetryActive
                  ? undefined
                  : {
                      active: inlineExplorer.isActive,
                      onToggle: () => {
                        exitPreviewMode();
                        if (inlineExplorer.isActive) {
                          inlineExplorer.exitExplorer();
                        } else {
                          inlineExplorer.startAtPosition(gameFenAtPly);
                        }
                      },
                      label: language === 'ar' ? 'وضع المستكشف' : 'Explorer Mode',
                      activeLabel:
                        language === 'ar' ? 'إغلاق وضع المستكشف' : 'Close Explorer',
                      statusHint:
                        language === 'ar'
                          ? 'مفعّل — جرّب أي نقلة حتى التي لم تُلعب في المباراة'
                          : 'Active — try any move freely on the board',
                      testId: 'game-board-explorer-btn',
                    }
              }
              evalBar={
                <EvaluationBar
                  whiteCp={displayedEvalCp}
                  whiteMate={displayedEvalMate}
                  orientation={boardOrientation}
                  isSearching={inlineExplorer.isActive && inlineExplorer.isSearching}
                  masked={isRetryActive && !retryState!.isCompleted}
                  fastTransition={isScrubbingGraph}
                  language={language}
                />
              }
            />
          </div>

          {/* Navigation Controls & Arrow Legend */}
          <div className="w-full max-w-[540px] lg:max-w-[min(100%,510px,calc(100vh-16.75rem))] shrink-0 mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5" dir="ltr">
              <button
                type="button"
                data-testid="game-nav-first-btn"
                onClick={() => navigateToGamePly(0)}
                aria-label={language === 'ar' ? 'أول نقلة' : 'First move'}
                className="cm-press p-1.5 sm:p-2 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="game-nav-prev-btn"
                onClick={() => navigateToGamePly((p) => Math.max(0, p - 1))}
                aria-label={language === 'ar' ? 'النقلة السابقة' : 'Previous move'}
                className="cm-press p-1.5 sm:p-2 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span
                data-testid="game-move-nav-counter"
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className="px-2.5 py-1 text-xs font-semibold bg-[var(--cm-surface-alt)] rounded border border-[var(--cm-border-strong)] tabular-nums whitespace-nowrap"
              >
                {currentMove
                  ? language === 'ar'
                    ? `نقلة ${currentMove.moveNumber} • ${
                        currentMove.color === 'white' ? 'أبيض' : 'أسود'
                      }`
                    : `Move ${currentMove.moveNumber}${
                        currentMove.color === 'black' ? '...' : '.'
                      }`
                  : language === 'ar'
                  ? 'البداية'
                  : 'Start'}
              </span>
              <button
                type="button"
                data-testid="game-nav-next-btn"
                onClick={() =>
                  navigateToGamePly((p) => Math.min(game.moves.length, p + 1))
                }
                aria-label={language === 'ar' ? 'النقلة التالية' : 'Next move'}
                className="cm-press p-1.5 sm:p-2 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="game-nav-last-btn"
                onClick={() => navigateToGamePly(game.moves.length)}
                aria-label={language === 'ar' ? 'آخر نقلة' : 'Last move'}
                className="cm-press p-1.5 sm:p-2 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--cm-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1 bg-[#141414] dark:bg-[#EFE6D5] rounded-sm inline-block" />
                <span>{language === 'ar' ? 'سهم أسود: أفضل بديل' : 'Dark arrow: Best alternative'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1 bg-[#B91C1C] rounded-sm inline-block" />
                <span>{language === 'ar' ? 'سهم أحمر: رد الخصم' : 'Red arrow: Opponent reply'}</span>
              </span>
            </div>
          </div>

          <p
            data-testid="game-board-helper-hint"
            className="hidden xl:block text-[11px] text-[var(--cm-text-muted)] mt-1.5 text-center"
          >
            {language === 'ar'
              ? 'حرّك أي قطعة على الرقعة لتجربة بدائل مباشرة في مكانك.'
              : 'Move any piece on the board to explore alternatives right here.'}
          </p>
        </div>

        {/* Zone 2: Local Rule-Based Move Coach Card OR Interactive Retry Mistakes Card */}
        <div className="order-2 lg:col-span-5 lg:col-start-8 lg:row-start-1 w-full min-h-0 lg:max-h-[38vh] lg:overflow-y-auto">
          {isRetryActive ? (
            <RetryMistakesCard
              language={language}
              item={activeRetryItem}
              currentIndex={retryState!.currentIndex}
              totalCount={retryState!.items.length}
              solvedCount={retryState!.solvedIndices.length}
              isCompleted={retryState!.isCompleted}
              feedbackStatus={retryState!.feedbackStatus}
              hintShown={retryState!.hintShown}
              onShowHint={handleRetryShowHint}
              onShowAnswer={handleRetryShowAnswer}
              onNextMistake={handleRetryNext}
              onExit={() => exitRetryMode(true)}
            />
          ) : (
            <MoveCoachCard
              language={language}
              moveSan={currentMove?.san}
              moveNumber={currentMove?.moveNumber}
              moveColor={currentMove?.color}
              coachResult={coachResult}
              timeRadar={currentMoveTimeRadar}
              previewLine={previewLine}
              isPreviewPlaying={isPreviewPlaying}
              loadingPreviewKind={loadingPreviewKind}
              previewNotice={previewNotice}
              onTriggerPreview={handleTriggerPreview}
              onExitPreview={exitPreviewMode}
              onPreviewPrev={() => {
                setIsPreviewPlaying(false);
                setPreviewLine((prev) => (prev ? stepPreviewLine(prev, -1) : null));
              }}
              onPreviewNext={() => {
                setIsPreviewPlaying(false);
                setPreviewLine((prev) => (prev ? stepPreviewLine(prev, 1) : null));
              }}
              onPreviewTogglePlay={() => {
                if (!previewLine) return;
                if (isPreviewPlaying) {
                  setIsPreviewPlaying(false);
                } else {
                  if (previewLine.currentIndex >= previewLine.steps.length - 1) {
                    setPreviewLine(jumpPreviewLine(previewLine, 0));
                  }
                  setIsPreviewPlaying(true);
                }
              }}
              onPreviewReplay={() => {
                if (!previewLine) return;
                lastPreviewSoundKeyRef.current = '';
                setPreviewLine(jumpPreviewLine(previewLine, 0));
                setIsPreviewPlaying(true);
              }}
              onPreviewJumpTo={(idx) => {
                setIsPreviewPlaying(false);
                setPreviewLine((prev) => (prev ? jumpPreviewLine(prev, idx) : null));
              }}
              retryMistakesCount={canRetryMistakes ? retryMistakeItems.length : 0}
              onStartRetryMistakes={canRetryMistakes ? enterRetryMode : undefined}
              greatMoveSpecial={
                !isAntiSpoilerActive && currentMove?.classification === 'Great'
                  ? currentMove.greatMoveSpecial ?? null
                  : null
              }
            />
          )}
        </div>

        {/* Zone 3: Right Analysis Panel (Accuracy Strip, Split Time-Analysis Bars, Eval Chart, Move List) */}
        <div className="order-3 lg:col-span-5 lg:col-start-8 lg:row-start-2 flex flex-col h-full min-h-0 bg-[var(--cm-card-elevated)] rounded-lg border border-[var(--cm-border)] shadow-xs overflow-hidden">
          {/* Accuracy & Error Summary Strip */}
          <div className="grid grid-cols-4 gap-2 px-3 py-2 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] shrink-0 text-center">
            <div>
              <div className="text-[11px] text-[var(--cm-text-muted)]">
                {language === 'ar' ? 'دقتك' : 'Your Accuracy'}
              </div>
              <div className="text-sm sm:text-base font-mono font-bold text-[var(--cm-text)] tabular-nums">
                {game.userAccuracy.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--cm-text-muted)]">
                {language === 'ar' ? 'أخطاء طفيفة (?!)' : 'Inaccuracies (?!)'}
              </div>
              <div className="text-sm sm:text-base font-mono font-bold text-[var(--sem-warn-text)] tabular-nums">
                {game.inaccuracies}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--cm-text-muted)]">
                {language === 'ar' ? 'أخطاء (?)' : 'Mistakes (?)'}
              </div>
              <div className="text-sm sm:text-base font-mono font-bold text-[var(--sem-warn-text)] tabular-nums">
                {game.mistakes}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--cm-text-muted)]">
                {language === 'ar' ? 'أخطاء فادحة (??)' : 'Blunders (??)'}
              </div>
              <div className="text-sm sm:text-base font-mono font-bold text-[var(--sem-bad-text)] tabular-nums">
                {game.blunders}
              </div>
            </div>
          </div>

          {/* Split Time-Analysis Bar: (1) Rushing mistakes & (2) Unhurried good moves with Cyclic Navigation Arrows */}
          {clockTimeline.hasClockData && coachUserColor !== null && (() => {
            const rushDict = CLOCK_RADAR_I18N[language];
            const rushCount = clockTimeline.rushPlies.length;
            const unhurriedCount = clockTimeline.unhurriedGoodPlies.length;
            const activeRushIdx = clockTimeline.rushPlies.indexOf(currentPly);
            const activeUnhurriedIdx = clockTimeline.unhurriedGoodPlies.indexOf(currentPly);
            const ForwardIcon = language === 'ar' ? ChevronLeft : ChevronRight;

            return (
              <div
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                data-testid="split-time-analysis-bars"
                className="grid grid-cols-2 gap-1.5 px-2.5 py-1.5 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/55 shrink-0"
              >
                {/* Segment 1: Rushing mistakes (أخطاء تسرع) */}
                <div
                  data-testid="game-rush-count"
                  data-rush-count={rushCount}
                  className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors min-w-0 ${
                    rushCount > 0
                      ? 'border-[var(--sem-warn-border)]/45 bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)]'
                      : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-muted)]'
                  }`}
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{rushDict.rushingBarLabel}</span>
                    <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10px] shrink-0">
                      {activeRushIdx >= 0
                        ? `${activeRushIdx + 1}/${rushCount}`
                        : rushCount}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="jump-next-rush-btn"
                    disabled={rushCount === 0}
                    onClick={handleJumpNextRushMistake}
                    title={rushDict.jumpNextRushLabel}
                    aria-label={rushDict.jumpNextRushLabel}
                    className="cm-press p-1 rounded border border-current/25 bg-white/50 dark:bg-black/20 hover:bg-white/80 dark:hover:bg-black/35 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  >
                    <ForwardIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Segment 2: Unhurried good moves (نقلات مدروسة) */}
                <div
                  data-testid="game-unhurried-count"
                  data-unhurried-count={unhurriedCount}
                  className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors min-w-0 ${
                    unhurriedCount > 0
                      ? 'border-[var(--sem-good-border)]/45 bg-[var(--sem-good-bg)] text-[var(--sem-good-text)]'
                      : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-muted)]'
                  }`}
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <Brain className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{rushDict.unhurriedBarLabel}</span>
                    <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10px] shrink-0">
                      {activeUnhurriedIdx >= 0
                        ? `${activeUnhurriedIdx + 1}/${unhurriedCount}`
                        : unhurriedCount}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="jump-next-unhurried-btn"
                    disabled={unhurriedCount === 0}
                    onClick={handleJumpNextUnhurriedGoodMove}
                    title={rushDict.jumpNextUnhurriedLabel}
                    aria-label={rushDict.jumpNextUnhurriedLabel}
                    className="cm-press p-1 rounded border border-current/25 bg-white/50 dark:bg-black/20 hover:bg-white/80 dark:hover:bg-black/35 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  >
                    <ForwardIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Interactive Evaluation Chart with Touch Scrubbing (touch-action: pan-y) */}
          {game.moves.length > 0 && (
            <div className="p-2 border-b border-[var(--cm-border)] bg-[var(--cm-bg)]/40 shrink-0">
              <EvaluationChart
                moves={game.moves}
                userColor={game.userColor}
                currentPly={currentPly}
                onSelectPly={handleSelectPlyFromChart}
                onScrubStateChange={setIsScrubbingGraph}
                language={language}
              />
            </div>
          )}

          {/* Inline Explorer Panel when user deviates or turns Explorer ON */}
          {inlineExplorer.isActive && (
            <div className="p-3 border-b border-[var(--cm-border)] bg-[var(--cm-bg)]/60 shrink-0 max-h-[55%] overflow-y-auto">
              <InlineExplorerPanel
                controller={inlineExplorer}
                isBatchAnalyzing={isBatchAnalyzing}
                language={language}
                exitLabelAr={language === 'ar' ? 'العودة للمباراة' : 'Return to Game'}
                subtitleAr={
                  currentMove
                    ? language === 'ar'
                      ? `تفرّع خارج مسار المباراة عند النقلة ${currentMove.moveNumber}${
                          currentMove.color === 'black' ? '...' : '.'
                        }`
                      : `Branching from Move ${currentMove.moveNumber}${
                          currentMove.color === 'black' ? '...' : '.'
                        }`
                    : language === 'ar'
                    ? 'تفرّع من بداية المباراة'
                    : 'Branching from Start'
                }
              />
            </div>
          )}

          {/* Move List Header (clean, no developer debug clutter) */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] shrink-0">
            <h3 className="text-xs font-bold text-[var(--cm-text)]">
              {language === 'ar' ? 'قائمة النقلات' : 'Move List'}
            </h3>
            <span className="text-[11px] font-medium text-[var(--cm-text-muted)] tabular-nums">
              {language === 'ar'
                ? `${movePairs.length} ${movePairs.length >= 3 && movePairs.length <= 10 ? 'نقلات' : 'نقلة'}`
                : `${movePairs.length} ${movePairs.length === 1 ? 'move' : 'moves'}`}
            </span>
          </div>

          {/* Scrollable Move List */}
          <div
            ref={moveListContainerRef}
            data-testid="move-list-scroll-container"
            className="max-h-[320px] lg:max-h-none flex-1 overflow-y-auto min-h-0"
          >
            <div className="divide-y divide-[var(--cm-border)]/70 text-xs">
              {movePairs.map((pair) => {
                const whiteClkEntry = pair.white ? clockTimeline.byPly[pair.white.ply] : undefined;
                const blackClkEntry = pair.black ? clockTimeline.byPly[pair.black.ply] : undefined;
                const whiteClkSec = whiteClkEntry?.clockRemainingSec ?? pair.white?.clockSeconds ?? null;
                const blackClkSec = blackClkEntry?.clockRemainingSec ?? pair.black?.clockSeconds ?? null;
                const whiteSpentLabel =
                  whiteClkEntry?.timeSpentSec !== null && whiteClkEntry?.timeSpentSec !== undefined
                    ? formatTimeSpentMicro(whiteClkEntry.timeSpentSec, language)
                    : '';
                const blackSpentLabel =
                  blackClkEntry?.timeSpentSec !== null && blackClkEntry?.timeSpentSec !== undefined
                    ? formatTimeSpentMicro(blackClkEntry.timeSpentSec, language)
                    : '';

                return (
                  <div
                    key={pair.moveNumber}
                    className="grid grid-cols-12 items-center hover:bg-[var(--cm-surface-alt)]/50"
                  >
                    <div className="col-span-2 py-2 px-3 font-mono text-[var(--cm-text-muted)] tabular-nums">
                      {pair.moveNumber}.
                    </div>

                    {/* White move */}
                    <div className="col-span-5 p-1">
                      {pair.white && (() => {
                        const whiteStyle = getClassificationStyle(pair.white.classification);
                        return (
                        <button
                          ref={currentPly === pair.white.ply ? activeMoveBtnRef : undefined}
                          type="button"
                          data-testid={`game-move-ply-${pair.white.ply}`}
                          onClick={() => navigateToGamePly(pair.white!.ply)}
                          className={`cm-press w-full text-start px-2 py-1.5 rounded flex items-center justify-between gap-1 ${
                            currentPly === pair.white.ply
                              ? 'ring-1 ring-[var(--accent)] bg-[var(--accent-soft)] font-bold'
                              : whiteStyle.bgClass
                          }`}
                        >
                          <span
                            dir="ltr"
                            className={`font-mono truncate ${whiteStyle.textClass}`}
                          >
                            {pair.white.san}
                            {whiteStyle.symbol ? ` ${whiteStyle.symbol}` : ''}
                          </span>
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 shrink-0 font-mono tabular-nums"
                          >
                            {clockTimeline.hasClockData && whiteClkSec !== null && (
                              <span
                                data-testid={`move-list-clock-${pair.white.ply}`}
                                className="text-[10px] text-[var(--cm-text-muted)]/75"
                                title={whiteSpentLabel ? `${formatClockDisplay(whiteClkSec)} (${whiteSpentLabel})` : formatClockDisplay(whiteClkSec)}
                              >
                                {formatClockDisplay(whiteClkSec)}
                              </span>
                            )}
                            <span className="text-[11px] text-[var(--cm-text-muted)]">
                              {formatMoveEvalWhitePerspective(pair.white)}
                            </span>
                          </span>
                        </button>
                        );
                      })()}
                    </div>

                    {/* Black move */}
                    <div className="col-span-5 p-1">
                      {pair.black && (() => {
                        const blackStyle = getClassificationStyle(pair.black.classification);
                        return (
                        <button
                          ref={currentPly === pair.black.ply ? activeMoveBtnRef : undefined}
                          type="button"
                          data-testid={`game-move-ply-${pair.black.ply}`}
                          onClick={() => navigateToGamePly(pair.black!.ply)}
                          className={`cm-press w-full text-start px-2 py-1.5 rounded flex items-center justify-between gap-1 ${
                            currentPly === pair.black.ply
                              ? 'ring-1 ring-[var(--accent)] bg-[var(--accent-soft)] font-bold'
                              : blackStyle.bgClass
                          }`}
                        >
                          <span
                            dir="ltr"
                            className={`font-mono truncate ${blackStyle.textClass}`}
                          >
                            {pair.black.san}
                            {blackStyle.symbol ? ` ${blackStyle.symbol}` : ''}
                          </span>
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 shrink-0 font-mono tabular-nums"
                          >
                            {clockTimeline.hasClockData && blackClkSec !== null && (
                              <span
                                data-testid={`move-list-clock-${pair.black.ply}`}
                                className="text-[10px] text-[var(--cm-text-muted)]/75"
                                title={blackSpentLabel ? `${formatClockDisplay(blackClkSec)} (${blackSpentLabel})` : formatClockDisplay(blackClkSec)}
                              >
                                {formatClockDisplay(blackClkSec)}
                              </span>
                            )}
                            <span className="text-[11px] text-[var(--cm-text-muted)]">
                              {formatMoveEvalWhitePerspective(pair.black)}
                            </span>
                          </span>
                        </button>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  HelpCircle,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  GamePhase,
  TacticalSubTheme,
  TrainingPuzzle,
} from '../types/chess';
import {
  PHASE_ARABIC,
  PHASE_ENGLISH,
  PuzzleAttemptOutcome,
  SUBTHEME_ARABIC,
  SUBTHEME_ENGLISH,
  getPhaseLabel,
  getSubThemeLabel,
  resolvePuzzleExplanation,
} from '../utils/mistakeClassifier';
import {
  formatDaysCount,
  formatPositionsCount,
  formatPuzzlesCount,
  localizeFallbackOpeningName,
} from '../utils/i18nHelpers';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { EvaluationBar } from './EvaluationBar';
import { InlineExplorerPanel, useInlineExplorer } from './InlineExplorerPanel';
import { playChessMoveSound, triggerChessHaptic } from '../utils/chessSound';
import { puzzleEvalStockfishService } from '../services/stockfishEngine';
import {
  applyPinnedPuzzlePosition,
  classifyAlternativePuzzleMove,
  computeTerminalPuzzleEval,
  countActivePendingPuzzles,
  evaluateUserPuzzleMove,
  executePendingComputerReply,
  formatPuzzleBeforeEvalWhitePerspective,
  formatWinDiffPercentLabel,
  getPuzzleEffectiveSolvedAt,
  getSolvedPuzzlesList,
  getWhitePerspectiveEvalFromPuzzleCpBefore,
  isFinalUserPuzzleStep,
  isPendingReplyValidForState,
  normalizeFenKey,
  PendingComputerReply,
  PuzzleLiveEval,
  resolveDisplayedNormalPuzzleEval,
  shouldAcceptPuzzleEvalResult,
  sortPuzzlesForActiveQueue,
  WhitePerspectiveEval,
} from '../utils/puzzleTrainerState';

const NORMAL_PUZZLE_EVAL_MAX_DEPTH = 16;
const NORMAL_PUZZLE_EVAL_MAX_TIME_MS = 3500;
const ALT_MOVE_CHECK_DEPTH = 13;
const ALT_MOVE_CHECK_MAX_TIME_MS = 1200;
const ALT_BASELINE_CHECK_DEPTH = 12;
const ALT_BASELINE_CHECK_MAX_TIME_MS = 800;

interface PuzzlesTrainerViewProps {
  puzzles: TrainingPuzzle[];
  warmupMode: boolean;
  language?: 'ar' | 'en';
  tacticsDiscoveryRate?: number;
  tacticsStatsContent?: React.ReactNode;
  isBatchAnalyzing?: boolean;
  initialFilterTheme?: TacticalSubTheme | 'all';
  initialFilterPhase?: GamePhase | 'all';
  customSessionPuzzles?: TrainingPuzzle[] | null;
  customSessionTitle?: string | null;
  onClearCustomSession?: () => void;
  onExitWarmup: () => void;
  onAttemptCompleted: (
    puzzle: TrainingPuzzle,
    solvedOnFirstTry: boolean,
    timeSpentMs: number,
    outcome?: PuzzleAttemptOutcome
  ) => void;
  onReturnPuzzleToTraining?: (puzzle: TrainingPuzzle) => void;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
}

export const PuzzlesTrainerView: React.FC<PuzzlesTrainerViewProps> = ({
  puzzles,
  warmupMode,
  language = 'ar',
  tacticsDiscoveryRate = 0,
  tacticsStatsContent,
  isBatchAnalyzing = false,
  initialFilterTheme = 'all',
  initialFilterPhase = 'all',
  customSessionPuzzles = null,
  customSessionTitle = null,
  onClearCustomSession,
  onExitWarmup,
  onAttemptCompleted,
  onReturnPuzzleToTraining,
  onOpenGameAtPly,
}) => {
  const isAr = language === 'ar';
  const [filterTheme, setFilterTheme] = useState<string>(initialFilterTheme);
  const [filterPhase, setFilterPhase] = useState<string>(initialFilterPhase);
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterOpening, setFilterOpening] = useState<string>('all');
  const [onlyDueSrs, setOnlyDueSrs] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState<boolean>(false);
  const [isMobileDetailsOpen, setIsMobileDetailsOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'active' | 'solved'>('active');
  const [reviewingSolvedPuzzleId, setReviewingSolvedPuzzleId] = useState<
    string | null
  >(null);
  const [queueSortTimeMs, setQueueSortTimeMs] = useState<number>(() =>
    Date.now()
  );
  const [pinnedPuzzleState, setPinnedPuzzleState] = useState<{
    id: string;
    index: number;
  } | null>(null);

  useEffect(() => {
    setFilterTheme(initialFilterTheme);
  }, [initialFilterTheme]);

  useEffect(() => {
    setFilterPhase(initialFilterPhase);
  }, [initialFilterPhase]);

  const uniqueOpenings = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of puzzles) {
      map.set(p.eco, `${p.eco} - ${p.openingName}`);
    }
    return Array.from(map.entries());
  }, [puzzles]);

  const isCustomSessionActive = Boolean(
    customSessionPuzzles && customSessionPuzzles.length > 0
  );

  const filteredBasePuzzles = useMemo(() => {
    return puzzles.filter((p) => {
      if (filterTheme !== 'all' && p.theme !== filterTheme) return false;
      if (filterPhase !== 'all' && p.phase !== filterPhase) return false;
      if (filterDifficulty !== 'all' && p.difficulty !== filterDifficulty)
        return false;
      if (filterOpening !== 'all' && p.eco !== filterOpening) return false;
      return true;
    });
  }, [puzzles, filterTheme, filterPhase, filterDifficulty, filterOpening]);

  const filteredActiveCandidates = useMemo(() => {
    if (!onlyDueSrs) return filteredBasePuzzles;
    return filteredBasePuzzles.filter((p) => p.nextReviewAt <= queueSortTimeMs);
  }, [filteredBasePuzzles, onlyDueSrs, queueSortTimeMs]);

  const activePendingCount = useMemo(
    () => countActivePendingPuzzles(filteredActiveCandidates, queueSortTimeMs),
    [filteredActiveCandidates, queueSortTimeMs]
  );

  const solvedPuzzleList = useMemo(
    () => getSolvedPuzzlesList(filteredBasePuzzles),
    [filteredBasePuzzles]
  );

  const unpinnedActiveSortedList = useMemo(() => {
    if (customSessionPuzzles && customSessionPuzzles.length > 0) {
      return customSessionPuzzles;
    }

    if (warmupMode) {
      const sorted = [...puzzles].sort((a, b) => {
        const aDue = a.nextReviewAt <= queueSortTimeMs ? 0 : 1;
        const bDue = b.nextReviewAt <= queueSortTimeMs ? 0 : 1;
        if (aDue !== bDue) return aDue - bDue;
        const aFailRate =
          a.attempts > 0 ? (a.attempts - a.successes) / a.attempts : 0.5;
        const bFailRate =
          b.attempts > 0 ? (b.attempts - b.successes) / b.attempts : 0.5;
        return bFailRate - aFailRate;
      });
      return sorted.slice(0, 5);
    }

    return sortPuzzlesForActiveQueue(filteredActiveCandidates, queueSortTimeMs);
  }, [
    customSessionPuzzles,
    puzzles,
    warmupMode,
    filteredActiveCandidates,
    queueSortTimeMs,
  ]);

  const activeSortedList = useMemo(() => {
    if (!warmupMode && !isCustomSessionActive && pinnedPuzzleState) {
      return applyPinnedPuzzlePosition(
        unpinnedActiveSortedList,
        pinnedPuzzleState.id,
        pinnedPuzzleState.index
      );
    }
    return unpinnedActiveSortedList;
  }, [
    warmupMode,
    isCustomSessionActive,
    pinnedPuzzleState,
    unpinnedActiveSortedList,
  ]);

  const isSolvedTabActive =
    !warmupMode && !isCustomSessionActive && viewMode === 'solved';
  const isShowingSolvedList =
    isSolvedTabActive && reviewingSolvedPuzzleId === null;
  const activePuzzleList = isSolvedTabActive
    ? solvedPuzzleList
    : activeSortedList;

  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Interactive multi-move state keyed by puzzleId to prevent 1-frame stale FEN on switch
  const [boardPuzzleId, setBoardPuzzleId] = useState<string | null>(null);
  const [boardFen, setBoardFen] = useState<string>('');
  const [stepInLine, setStepInLine] = useState<number>(0);
  const [madeWrongTry, setMadeWrongTry] = useState<boolean>(false);
  const [lastWrongMove, setLastWrongMove] = useState<{
    uci: string;
    san: string;
  } | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [status, setStatus] = useState<'playing' | 'wrong_try' | 'solved' | 'revealed'>('playing');
  const [startTimeMs, setStartTimeMs] = useState<number>(Date.now());
  const [lastMoveUci, setLastMoveUci] = useState<string | undefined>(undefined);
  const [pendingComputerReply, setPendingComputerReply] =
    useState<PendingComputerReply | null>(null);
  const [liveEval, setLiveEval] = useState<PuzzleLiveEval | null>(null);
  const [isNormalEvalSearching, setIsNormalEvalSearching] =
    useState<boolean>(false);
  const [evalResetToken, setEvalResetToken] = useState<number>(0);
  const [isCheckingAlternative, setIsCheckingAlternative] =
    useState<boolean>(false);
  const [goodAlternativeMove, setGoodAlternativeMove] = useState<{
    uci: string;
    san: string;
    evalLabel: string;
  } | null>(null);
  const [solvedViaAlternativeSan, setSolvedViaAlternativeSan] = useState<
    string | null
  >(null);

  const evalRequestIdRef = useRef<number>(0);
  const altCheckRequestIdRef = useRef<number>(0);
  const liveEvalRef = useRef<PuzzleLiveEval | null>(null);
  liveEvalRef.current = liveEval;
  const lastEvaluatedPuzzleIdRef = useRef<string | null>(null);
  const lastResetTokenRef = useRef<number>(0);
  const pendingReplyRef = useRef<PendingComputerReply | null>(null);
  pendingReplyRef.current = pendingComputerReply;
  const prevExplorerActiveRef = useRef<boolean>(false);

  const clearAlternativeCheckState = () => {
    altCheckRequestIdRef.current++;
    setIsCheckingAlternative(false);
    setGoodAlternativeMove(null);
    setSolvedViaAlternativeSan(null);
  };

  useEffect(() => {
    if (customSessionPuzzles && customSessionPuzzles.length > 0) {
      evalRequestIdRef.current++;
      clearAlternativeCheckState();
      puzzleEvalStockfishService.stop();
      setPendingComputerReply(null);
      setLiveEval(null);
      setIsNormalEvalSearching(false);
      setPinnedPuzzleState(null);
      setReviewingSolvedPuzzleId(null);
      setViewMode('active');
      setQueueSortTimeMs(Date.now());
      setEvalResetToken((t) => t + 1);
      setCurrentIndex(0);
    }
  }, [customSessionPuzzles]);

  const currentPuzzle: TrainingPuzzle | null = isShowingSolvedList
    ? null
    : isSolvedTabActive && reviewingSolvedPuzzleId
    ? solvedPuzzleList.find((p) => p.id === reviewingSolvedPuzzleId) ||
      solvedPuzzleList[currentIndex] ||
      solvedPuzzleList[0] ||
      null
    : activePuzzleList[currentIndex] || activePuzzleList[0] || null;

  useEffect(() => {
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    if (!currentPuzzle) {
      setBoardPuzzleId(null);
      setBoardFen('');
      setStepInLine(0);
      setLastMoveUci(undefined);
      return;
    }
    setBoardPuzzleId(currentPuzzle.id);
    setBoardFen(currentPuzzle.fen);
    setStepInLine(0);
    setMadeWrongTry(false);
    setLastWrongMove(null);
    setShowHint(false);
    setStatus('playing');
    setStartTimeMs(Date.now());
    setLastMoveUci(undefined);
  }, [currentPuzzle?.id]);

  const isBoardSynced =
    currentPuzzle !== null && boardPuzzleId === currentPuzzle.id;
  const effectivePuzzleFen =
    isBoardSynced && boardFen
      ? boardFen
      : currentPuzzle?.fen || new Chess().fen();
  const effectiveLastMoveUci = isBoardSynced ? lastMoveUci : undefined;
  const effectiveStepInLine = isBoardSynced ? stepInLine : 0;

  // In-place Inline Explorer controller on the Puzzle board
  const inlineExplorer = useInlineExplorer({
    baseFen: effectivePuzzleFen,
    resetKey: currentPuzzle?.id || 'none',
    isBatchAnalyzing,
    defaultDepth: 15,
  });

  const activeEvalTargetRef = useRef<{
    puzzleId: string | null;
    fen: string;
    isExplorerActive: boolean;
  }>({
    puzzleId: currentPuzzle?.id ?? null,
    fen: effectivePuzzleFen,
    isExplorerActive: inlineExplorer.isActive,
  });
  activeEvalTargetRef.current = {
    puzzleId: currentPuzzle?.id ?? null,
    fen: effectivePuzzleFen,
    isExplorerActive: inlineExplorer.isActive,
  };

  const canStepForwardReply = isPendingReplyValidForState(
    pendingComputerReply,
    currentPuzzle?.id ?? null,
    effectivePuzzleFen,
    inlineExplorer.isActive
  );

  // Clear pending reply whenever entering or exiting Explorer Mode so stale replies never survive
  useEffect(() => {
    const wasActive = prevExplorerActiveRef.current;
    prevExplorerActiveRef.current = inlineExplorer.isActive;
    if (wasActive === inlineExplorer.isActive) return;

    clearAlternativeCheckState();
    const queued = pendingReplyRef.current;
    if (!wasActive && inlineExplorer.isActive && queued) {
      // Explorer already captured effectivePuzzleFen (post-user-move); restore normal board to user's turn
      setBoardPuzzleId(queued.puzzleId);
      setBoardFen(queued.previousUserTurnFen);
      setStepInLine(queued.previousUserStepIndex);
      setLastMoveUci(queued.previousLastMoveUci);
    }
    setPendingComputerReply(null);
  }, [inlineExplorer.isActive]);

  // Live Stockfish MultiPV=1 evaluation in normal puzzle mode (outside Explorer Mode)
  useEffect(() => {
    const reqId = ++evalRequestIdRef.current;
    setLiveEval(null);

    if (!currentPuzzle || inlineExplorer.isActive || isBatchAnalyzing) {
      setIsNormalEvalSearching(false);
      puzzleEvalStockfishService.terminate();
      return;
    }

    const terminal = computeTerminalPuzzleEval(effectivePuzzleFen);
    if (terminal.isTerminal) {
      puzzleEvalStockfishService.stop();
      setLiveEval({
        puzzleId: currentPuzzle.id,
        fen: effectivePuzzleFen,
        whiteCp: terminal.whiteCp,
        whiteMate: terminal.whiteMate,
        depth: 0,
      });
      setIsNormalEvalSearching(false);
      return;
    }

    let cancelled = false;
    const targetPuzzleId = currentPuzzle.id;
    const targetFen = effectivePuzzleFen;
    const shouldClearHash =
      lastEvaluatedPuzzleIdRef.current !== targetPuzzleId ||
      lastResetTokenRef.current !== evalResetToken;
    lastEvaluatedPuzzleIdRef.current = targetPuzzleId;
    lastResetTokenRef.current = evalResetToken;

    setIsNormalEvalSearching(true);
    puzzleEvalStockfishService.stop();

    const runSearch = async () => {
      const MAX_RETRIES = 1;
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        if (cancelled || reqId !== evalRequestIdRef.current) return;
        try {
          const finalLines =
            await puzzleEvalStockfishService.analyzePositionMultiPv3(
              targetFen,
              NORMAL_PUZZLE_EVAL_MAX_DEPTH,
              (partialLines, infoDepth) => {
                const top = partialLines[0];
                if (
                  !top ||
                  !shouldAcceptPuzzleEvalResult({
                    requestId: reqId,
                    activeRequestId: evalRequestIdRef.current,
                    resultFen: targetFen,
                    currentFen: activeEvalTargetRef.current.fen,
                    resultPuzzleId: targetPuzzleId,
                    currentPuzzleId: activeEvalTargetRef.current.puzzleId,
                    isExplorerActive:
                      activeEvalTargetRef.current.isExplorerActive,
                    isCancelled: cancelled,
                  })
                ) {
                  return;
                }
                setLiveEval({
                  puzzleId: targetPuzzleId,
                  fen: targetFen,
                  whiteCp: top.cp ?? 0,
                  whiteMate: top.mate ?? null,
                  depth: infoDepth,
                });
              },
              {
                clearHash: shouldClearHash && attempt === 0,
                maxTimeMs: NORMAL_PUZZLE_EVAL_MAX_TIME_MS,
              }
            );
          if (
            !shouldAcceptPuzzleEvalResult({
              requestId: reqId,
              activeRequestId: evalRequestIdRef.current,
              resultFen: targetFen,
              currentFen: activeEvalTargetRef.current.fen,
              resultPuzzleId: targetPuzzleId,
              currentPuzzleId: activeEvalTargetRef.current.puzzleId,
              isExplorerActive: activeEvalTargetRef.current.isExplorerActive,
              isCancelled: cancelled,
            })
          ) {
            return;
          }
          const topFinal = finalLines[0];
          if (topFinal) {
            setLiveEval({
              puzzleId: targetPuzzleId,
              fen: targetFen,
              whiteCp: topFinal.cp ?? 0,
              whiteMate: topFinal.mate ?? null,
              depth: NORMAL_PUZZLE_EVAL_MAX_DEPTH,
            });
          }
          setIsNormalEvalSearching(false);
          return;
        } catch {
          if (cancelled || reqId !== evalRequestIdRef.current) return;
          if (attempt < MAX_RETRIES) {
            puzzleEvalStockfishService.terminate();
            continue;
          }
          setIsNormalEvalSearching(false);
        }
      }
    };

    void runSearch();

    return () => {
      cancelled = true;
      evalRequestIdRef.current++;
      puzzleEvalStockfishService.stop();
    };
  }, [
    currentPuzzle?.id,
    effectivePuzzleFen,
    inlineExplorer.isActive,
    isBatchAnalyzing,
    evalResetToken,
  ]);

  useEffect(() => {
    return () => {
      altCheckRequestIdRef.current++;
      puzzleEvalStockfishService.terminate();
    };
  }, []);

  // SRS Statistics
  const srsStats = useMemo(() => {
    const now = Date.now();
    const dueCount = puzzles.filter((p) => p.nextReviewAt <= now).length;
    const totalAttempts = puzzles.reduce((s, p) => s + p.attempts, 0);
    const totalSuccesses = puzzles.reduce((s, p) => s + p.successes, 0);
    const totalTimeMs = puzzles.reduce((s, p) => s + p.totalTimeSpentMs, 0);
    const solveRatePct =
      totalAttempts > 0 ? Math.round((totalSuccesses / totalAttempts) * 100) : 0;
    const avgTimeSec =
      totalAttempts > 0
        ? Number((totalTimeMs / totalAttempts / 1000).toFixed(1))
        : 0;

    const themeStats = new Map<
      TacticalSubTheme,
      { label: string; count: number; attempts: number; successes: number }
    >();
    for (const p of puzzles) {
      const entry = themeStats.get(p.theme) || {
        label: getSubThemeLabel(p.theme, language),
        count: 0,
        attempts: 0,
        successes: 0,
      };
      entry.count++;
      entry.attempts += p.attempts;
      entry.successes += p.successes;
      themeStats.set(p.theme, entry);
    }

    const weakestThemes = Array.from(themeStats.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      dueCount,
      solveRatePct,
      avgTimeSec,
      weakestThemes,
    };
  }, [puzzles, language]);

  const handleUserMove = (uci: string, san: string) => {
    if (!currentPuzzle) return;

    // If Inline Explorer is already active, or puzzle is finished ('solved'/'revealed'), explore right in place!
    if (inlineExplorer.isActive) {
      inlineExplorer.playMove(uci);
      return;
    }

    if (canStepForwardReply || isCheckingAlternative) {
      return;
    }

    if (status === 'solved' || status === 'revealed') {
      inlineExplorer.startAtPosition(effectivePuzzleFen, uci);
      return;
    }

    const moveOutcome = evaluateUserPuzzleMove({
      puzzle: currentPuzzle,
      currentFen: effectivePuzzleFen,
      stepInLine: effectiveStepInLine,
      previousLastMoveUci: effectiveLastMoveUci,
      playedUci: uci,
    });

    if (moveOutcome.kind === 'awaiting_forward') {
      clearAlternativeCheckState();
      setBoardPuzzleId(currentPuzzle.id);
      setBoardFen(moveOutcome.nextFen);
      setLastMoveUci(moveOutcome.lastMoveUci);
      setLastWrongMove(null);
      setStatus('playing');
      setPendingComputerReply(moveOutcome.pendingReply);
      triggerChessHaptic('success');
      return;
    }

    if (moveOutcome.kind === 'solved') {
      clearAlternativeCheckState();
      if (!warmupMode && !isCustomSessionActive && viewMode === 'active') {
        setPinnedPuzzleState({ id: currentPuzzle.id, index: currentIndex });
      }
      setBoardPuzzleId(currentPuzzle.id);
      setBoardFen(moveOutcome.nextFen);
      setLastMoveUci(moveOutcome.lastMoveUci);
      setLastWrongMove(null);
      setPendingComputerReply(null);
      setStatus('solved');
      triggerChessHaptic('success');
      onAttemptCompleted(
        currentPuzzle,
        !madeWrongTry,
        Date.now() - startTimeMs,
        'solved'
      );
      return;
    }

    // Move differs from stored solution line: verify live via Stockfish before penalizing
    const targetPuzzle = currentPuzzle;
    const targetPuzzleId = currentPuzzle.id;
    const targetFen = effectivePuzzleFen;
    const targetStep = effectiveStepInLine;
    const isFinalUserMove = isFinalUserPuzzleStep(targetPuzzle, targetStep);
    const madeWrongTrySnapshot = madeWrongTry;
    const startTimeSnapshot = startTimeMs;

    const applyWrongMove = () => {
      setGoodAlternativeMove(null);
      setSolvedViaAlternativeSan(null);
      setMadeWrongTry(true);
      setLastWrongMove({ uci, san });
      setShowHint(true);
      setStatus('wrong_try');
      setIsCheckingAlternative(false);
    };

    let afterFen = '';
    let isAfterCheckmate = false;
    let isAfterDraw = false;
    try {
      const tempChess = new Chess(targetFen);
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length > 4 ? uci[4].toLowerCase() : undefined;
      const moved = tempChess.move({ from, to, promotion });
      if (!moved) {
        applyWrongMove();
        return;
      }
      afterFen = tempChess.fen();
      isAfterCheckmate = tempChess.isCheckmate();
      isAfterDraw =
        !isAfterCheckmate &&
        (tempChess.isStalemate() ||
          tempChess.isDraw() ||
          tempChess.isInsufficientMaterial() ||
          tempChess.isThreefoldRepetition() ||
          tempChess.moves().length === 0);
    } catch {
      applyWrongMove();
      return;
    }

    // Immediate checkmate always counts as a valid alternative solution without waiting on Stockfish
    if (isAfterCheckmate) {
      clearAlternativeCheckState();
      if (!warmupMode && !isCustomSessionActive && viewMode === 'active') {
        setPinnedPuzzleState({ id: targetPuzzleId, index: currentIndex });
      }
      setBoardPuzzleId(targetPuzzleId);
      setBoardFen(afterFen);
      setLastMoveUci(uci);
      setLastWrongMove(null);
      setPendingComputerReply(null);
      setSolvedViaAlternativeSan(san);
      setStatus('solved');
      triggerChessHaptic('success');
      onAttemptCompleted(
        targetPuzzle,
        !madeWrongTrySnapshot,
        Date.now() - startTimeSnapshot,
        'solved'
      );
      return;
    }

    if (isBatchAnalyzing) {
      applyWrongMove();
      return;
    }

    const shouldPinSnapshot =
      !warmupMode && !isCustomSessionActive && viewMode === 'active';
    const currentIndexSnapshot = currentIndex;

    const altReqId = ++altCheckRequestIdRef.current;
    evalRequestIdRef.current++;
    setIsNormalEvalSearching(false);
    setLastWrongMove(null);
    setGoodAlternativeMove(null);
    setIsCheckingAlternative(true);

    const isStillValid = () =>
      altReqId === altCheckRequestIdRef.current &&
      activeEvalTargetRef.current.puzzleId === targetPuzzleId &&
      normalizeFenKey(activeEvalTargetRef.current.fen) ===
        normalizeFenKey(targetFen) &&
      !activeEvalTargetRef.current.isExplorerActive;

    void (async () => {
      try {
        let beforeEval: WhitePerspectiveEval | null = null;
        const beforeTerminal = computeTerminalPuzzleEval(targetFen);
        if (beforeTerminal.isTerminal) {
          beforeEval = {
            whiteCp: beforeTerminal.whiteCp,
            whiteMate: beforeTerminal.whiteMate,
          };
        } else if (
          liveEvalRef.current &&
          liveEvalRef.current.puzzleId === targetPuzzleId &&
          normalizeFenKey(liveEvalRef.current.fen) ===
            normalizeFenKey(targetFen) &&
          liveEvalRef.current.depth >= 10
        ) {
          beforeEval = {
            whiteCp: liveEvalRef.current.whiteCp,
            whiteMate: liveEvalRef.current.whiteMate,
          };
        } else {
          const baselineLines =
            await puzzleEvalStockfishService.analyzePositionMultiPv3(
              targetFen,
              ALT_BASELINE_CHECK_DEPTH,
              undefined,
              {
                clearHash: false,
                maxTimeMs: ALT_BASELINE_CHECK_MAX_TIME_MS,
              }
            );
          if (!isStillValid()) return;
          const topBase = baselineLines[0];
          if (topBase) {
            beforeEval = {
              whiteCp: topBase.cp ?? 0,
              whiteMate: topBase.mate ?? null,
            };
            setLiveEval({
              puzzleId: targetPuzzleId,
              fen: targetFen,
              whiteCp: beforeEval.whiteCp,
              whiteMate: beforeEval.whiteMate,
              depth: ALT_BASELINE_CHECK_DEPTH,
            });
          } else if (targetStep === 0) {
            beforeEval = getWhitePerspectiveEvalFromPuzzleCpBefore(
              targetPuzzle.cpBefore,
              targetPuzzle.userColor
            );
          } else {
            applyWrongMove();
            return;
          }
        }

        let afterEval: WhitePerspectiveEval;
        const afterTerminal = computeTerminalPuzzleEval(afterFen);
        if (afterTerminal.isTerminal) {
          afterEval = isAfterDraw
            ? { whiteCp: 0, whiteMate: null }
            : {
                whiteCp: afterTerminal.whiteCp,
                whiteMate: afterTerminal.whiteMate,
              };
        } else {
          const afterLines =
            await puzzleEvalStockfishService.analyzePositionMultiPv3(
              afterFen,
              ALT_MOVE_CHECK_DEPTH,
              undefined,
              {
                clearHash: false,
                maxTimeMs: ALT_MOVE_CHECK_MAX_TIME_MS,
              }
            );
          if (!isStillValid()) return;
          const topAfter = afterLines[0];
          if (!topAfter) {
            applyWrongMove();
            return;
          }
          afterEval = {
            whiteCp: topAfter.cp ?? 0,
            whiteMate: topAfter.mate ?? null,
          };
        }

        if (!isStillValid()) return;

        const classification = classifyAlternativePuzzleMove({
          userColor: targetPuzzle.userColor,
          beforeEval,
          afterEval,
          isFinalUserMove,
          isAfterCheckmate,
          isAfterDraw,
        });

        if (classification.verdict === 'solved_alternative') {
          if (shouldPinSnapshot) {
            setPinnedPuzzleState({
              id: targetPuzzleId,
              index: currentIndexSnapshot,
            });
          }
          setIsCheckingAlternative(false);
          setGoodAlternativeMove(null);
          setLastWrongMove(null);
          setPendingComputerReply(null);
          setBoardPuzzleId(targetPuzzleId);
          setBoardFen(afterFen);
          setLastMoveUci(uci);
          setSolvedViaAlternativeSan(san);
          setStatus('solved');
          triggerChessHaptic('success');
          onAttemptCompleted(
            targetPuzzle,
            !madeWrongTrySnapshot,
            Date.now() - startTimeSnapshot,
            'solved'
          );
          return;
        }

        if (classification.verdict === 'good_alternative') {
          setIsCheckingAlternative(false);
          setLastWrongMove(null);
          setGoodAlternativeMove({
            uci,
            san,
            evalLabel: classification.evalLabel,
          });
          setStatus('playing');
          return;
        }

        applyWrongMove();
      } catch {
        if (!isStillValid()) return;
        applyWrongMove();
      }
    })();
  };

  const handleStepForwardComputerReply = () => {
    clearAlternativeCheckState();
    const replyOutcome = executePendingComputerReply({
      pendingReply: pendingComputerReply,
      currentPuzzle,
      currentFen: effectivePuzzleFen,
      isExplorerActive: inlineExplorer.isActive,
    });
    setPendingComputerReply(null);

    if (!replyOutcome.applied || !currentPuzzle) {
      return;
    }

    playChessMoveSound(replyOutcome.moveInfo);
    setBoardPuzzleId(currentPuzzle.id);
    setBoardFen(replyOutcome.nextFen);
    setLastMoveUci(replyOutcome.lastMoveUci);
    setStepInLine(replyOutcome.nextStepInLine);

    if (replyOutcome.completedPuzzle) {
      if (!warmupMode && !isCustomSessionActive && viewMode === 'active') {
        setPinnedPuzzleState({ id: currentPuzzle.id, index: currentIndex });
      }
      setStatus('solved');
      onAttemptCompleted(
        currentPuzzle,
        !madeWrongTry,
        Date.now() - startTimeMs,
        'solved'
      );
    }
  };

  const handleRetryPuzzle = () => {
    if (!currentPuzzle) return;
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    inlineExplorer.exitExplorer();
    setBoardPuzzleId(currentPuzzle.id);
    setBoardFen(currentPuzzle.fen);
    setStepInLine(0);
    setLastWrongMove(null);
    setShowHint(false);
    setStatus('playing');
    setLastMoveUci(undefined);
    setEvalResetToken((t) => t + 1);
  };

  const resetBoardForTargetPuzzle = (target: TrainingPuzzle) => {
    inlineExplorer.exitExplorer();
    setBoardPuzzleId(target.id);
    setBoardFen(target.fen);
    setStepInLine(0);
    setMadeWrongTry(false);
    setLastWrongMove(null);
    setShowHint(false);
    setStatus('playing');
    setStartTimeMs(Date.now());
    setLastMoveUci(undefined);
  };

  const handleNavigatePuzzleDirection = (direction: 'next' | 'prev') => {
    if (activePuzzleList.length === 0) return;
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    setEvalResetToken((t) => t + 1);

    const stepOffset = direction === 'next' ? 1 : activePuzzleList.length - 1;
    const rawTargetIndex = (currentIndex + stepOffset) % activePuzzleList.length;
    const targetPuzzle = activePuzzleList[rawTargetIndex];
    const targetId = targetPuzzle?.id;

    if (isSolvedTabActive && reviewingSolvedPuzzleId !== null) {
      const nextIdx = targetId
        ? solvedPuzzleList.findIndex((p) => p.id === targetId)
        : 0;
      const resolvedIdx = nextIdx >= 0 ? nextIdx : 0;
      const nextSolved = solvedPuzzleList[resolvedIdx];
      setReviewingSolvedPuzzleId(nextSolved?.id ?? null);
      setCurrentIndex(resolvedIdx);
      if (nextSolved && nextSolved.id === currentPuzzle?.id) {
        resetBoardForTargetPuzzle(nextSolved);
      }
      return;
    }

    const now = Date.now();
    setPinnedPuzzleState(null);
    setQueueSortTimeMs(now);

    const freshList =
      !warmupMode && !isCustomSessionActive
        ? sortPuzzlesForActiveQueue(
            onlyDueSrs
              ? filteredBasePuzzles.filter((p) => p.nextReviewAt <= now)
              : filteredBasePuzzles,
            now
          )
        : activePuzzleList;

    const targetIdx = targetId
      ? freshList.findIndex((p) => p.id === targetId)
      : 0;
    const resolvedIdx = targetIdx >= 0 ? targetIdx : 0;
    const resolvedPuzzle = freshList[resolvedIdx];
    setCurrentIndex(resolvedIdx);
    if (resolvedPuzzle && resolvedPuzzle.id === currentPuzzle?.id) {
      resetBoardForTargetPuzzle(resolvedPuzzle);
    }
  };

  const resetForFilterChange = () => {
    const now = Date.now();
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    setPinnedPuzzleState(null);
    setReviewingSolvedPuzzleId(null);
    setQueueSortTimeMs(now);
    setEvalResetToken((t) => t + 1);
    setCurrentIndex(0);
    if (currentPuzzle) {
      setBoardPuzzleId(currentPuzzle.id);
      setBoardFen(currentPuzzle.fen);
      setStepInLine(0);
      setLastWrongMove(null);
      setShowHint(false);
      setStatus('playing');
      setLastMoveUci(undefined);
    }
  };

  const handleSwitchViewMode = (nextMode: 'active' | 'solved') => {
    const now = Date.now();
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    inlineExplorer.exitExplorer();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    setPinnedPuzzleState(null);
    setReviewingSolvedPuzzleId(null);
    setQueueSortTimeMs(now);
    setViewMode(nextMode);
    setCurrentIndex(0);
    setEvalResetToken((t) => t + 1);
  };

  const handleOpenSolvedPuzzle = (puzzle: TrainingPuzzle) => {
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    const idx = solvedPuzzleList.findIndex((p) => p.id === puzzle.id);
    setReviewingSolvedPuzzleId(puzzle.id);
    setCurrentIndex(idx >= 0 ? idx : 0);
    resetBoardForTargetPuzzle(puzzle);
    setEvalResetToken((t) => t + 1);
  };

  const handleReturnToActiveTraining = (puzzle: TrainingPuzzle) => {
    const now = Date.now();
    evalRequestIdRef.current++;
    clearAlternativeCheckState();
    puzzleEvalStockfishService.stop();
    setPendingComputerReply(null);
    setLiveEval(null);
    setIsNormalEvalSearching(false);
    onReturnPuzzleToTraining?.(puzzle);
    setPinnedPuzzleState(null);
    setReviewingSolvedPuzzleId(null);
    setQueueSortTimeMs(now);
    setViewMode('active');
    setCurrentIndex(0);
    resetBoardForTargetPuzzle(puzzle);
    setEvalResetToken((t) => t + 1);
  };

  const handleRevealSolution = () => {
    if (!currentPuzzle || status === 'solved' || status === 'revealed') return;
    clearAlternativeCheckState();
    setPendingComputerReply(null);
    setMadeWrongTry(true);
    setStatus('revealed');
    onAttemptCompleted(
      currentPuzzle,
      false,
      Date.now() - startTimeMs,
      'revealed'
    );
  };

  const exportPuzzlesFile = (format: 'fen' | 'pgn') => {
    if (puzzles.length === 0) return;
    let content = '';
    if (format === 'fen') {
      content = puzzles
        .map(
          (p, i) =>
            `${p.fen} ; Puzzle #${i + 1} | Theme: ${p.theme} | Played: ${p.playedMoveSan} | Best: ${p.bestMoveSan}`
        )
        .join('\n');
    } else {
      content = puzzles
        .map(
          (p, i) => `[Event "Personal Mistake Puzzle #${i + 1}"]
[Site "ChessMind Local Trainer"]
[FEN "${p.fen}"]
[SetUp "1"]
[ECO "${p.eco}"]
[Opening "${p.openingName}"]
[Annotator "ChessMind / Stockfish"]

{ ${
  isAr
    ? `النقلة التي لعبتها: ${p.playedMoveSan} — الحل الأفضل: ${p.bestMoveSan}. ${resolvePuzzleExplanation(p, 'ar')}`
    : `Played: ${p.playedMoveSan} — Best: ${p.bestMoveSan}. ${resolvePuzzleExplanation(p, 'en')}`
} }
1. ${p.solutionLineSan.join(' ')} *
`
        )
        .join('\n\n');
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessmind_personal_puzzles.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const expectedCurrentUci =
    currentPuzzle?.solutionLineUci[effectiveStepInLine] ||
    currentPuzzle?.bestMoveUci ||
    '';
  const hintSquare =
    showHint && !inlineExplorer.isActive && expectedCurrentUci.length >= 2
      ? [expectedCurrentUci.slice(0, 2)]
      : [];

  const postSolveArrows: BoardArrow[] = useMemo(() => {
    if (!currentPuzzle || (status !== 'solved' && status !== 'revealed')) return [];
    const arr: BoardArrow[] = [];
    if (currentPuzzle.bestMoveUci.length >= 4) {
      arr.push({
        from: currentPuzzle.bestMoveUci.slice(0, 2),
        to: currentPuzzle.bestMoveUci.slice(2, 4),
        color: 'black',
      });
    }
    if (
      currentPuzzle.playedMoveUci.length >= 4 &&
      currentPuzzle.playedMoveUci !== currentPuzzle.bestMoveUci
    ) {
      arr.push({
        from: currentPuzzle.playedMoveUci.slice(0, 2),
        to: currentPuzzle.playedMoveUci.slice(2, 4),
        color: 'red',
      });
    }
    return arr;
  }, [currentPuzzle, status]);

  const { whiteCp: normalEvalWhiteCp, whiteMate: normalEvalWhiteMate } = useMemo(
    () =>
      resolveDisplayedNormalPuzzleEval({
        currentPuzzleId: currentPuzzle?.id ?? null,
        currentFen: effectivePuzzleFen,
        liveEval,
      }),
    [currentPuzzle?.id, effectivePuzzleFen, liveEval]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2.5 lg:overflow-hidden">
      {/* Active Custom Session Banner when launched from a Training Plan recommendation */}
      {isCustomSessionActive && (
        <div
          data-testid="custom-training-session-banner"
          className="p-3 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-2.5 text-xs cm-panel-slide"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="font-bold text-[var(--cm-text)] flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
              <span>
                {isAr
                  ? `جلسة تدريب مخصّصة: ${customSessionTitle || 'مواقف من أخطائك'}`
                  : `Custom Training Session: ${customSessionTitle || 'Positions from your mistakes'}`}
              </span>
            </div>
            <div className="text-[var(--cm-text-muted)] font-mono">
              {isAr
                ? `${formatPositionsCount(activePuzzleList.length, 'ar')} مستخرجة من مبارياتك`
                : `${formatPositionsCount(activePuzzleList.length, 'en')} extracted from your games`}
            </div>
          </div>
          {onClearCustomSession && (
            <button
              type="button"
              data-testid="exit-custom-session-btn"
              onClick={onClearCustomSession}
              className="cm-press px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)]"
            >
              {isAr ? 'عرض كل التمارين' : 'Show All Puzzles'}
            </button>
          )}
        </div>
      )}

      {/* Warmup Mode Quick Exit Bar (kept reachable when active) */}
      {warmupMode && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onExitWarmup}
            className="cm-press px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] whitespace-nowrap"
          >
            {isAr
              ? 'إنهاء جلسة الإحماء السريع (5 تمارين)'
              : 'Exit Quick Warmup (5 puzzles)'}
          </button>
        </div>
      )}

      {/* Single Collapsible Accordion for All Tactics & Puzzle Stats + PGN/FEN Export (collapsed by default) */}
      <div
        data-testid="tactics-stats-accordion"
        className="shrink-0 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden text-xs"
      >
        <button
          type="button"
          data-testid="tactics-stats-toggle"
          aria-expanded={isStatsOpen}
          onClick={() => setIsStatsOpen((prev) => !prev)}
          className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2 bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
            <span
              data-testid="tactics-stats-summary"
              className="font-semibold text-[11px] sm:text-xs truncate"
            >
              {isAr
                ? `إحصائيات التكتيكات والتمارين • اكتشاف ${tacticsDiscoveryRate}% • مستحقة: ${srsStats.dueCount}`
                : `Tactics & Puzzle Stats • ${tacticsDiscoveryRate}% Discovery • Due: ${srsStats.dueCount}`}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[var(--cm-text-muted)] shrink-0 transition-transform duration-200 ${
              isStatsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isStatsOpen && (
          <div
            data-testid="tactics-stats-body"
            className="cm-panel-slide p-3.5 sm:p-4 border-t border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/30 space-y-5 min-w-0 max-h-[34vh] overflow-y-auto"
          >
            {tacticsStatsContent}

            {/* Explicit Notice when high-quality puzzles < 20 (hidden during custom session) */}
            {!isCustomSessionActive && puzzles.length < 20 && (
              <div className="p-3.5 rounded-lg border border-[var(--cm-warning)]/40 bg-[var(--cm-warning)]/10 text-xs text-[var(--cm-text)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--cm-warning)]" />
                <div>
                  <span className="font-bold">
                    {isAr ? 'تنبيه بنك التمارين: ' : 'Puzzle Bank Notice: '}
                  </span>
                  {isAr ? (
                    <>
                      عدد التمارين المتاحة حالياً هو{' '}
                      <span className="font-mono font-bold">
                        {formatPuzzlesCount(puzzles.length, 'ar')}
                      </span>
                      . حلّل المزيد من المباريات لزيادة تنوّع المواقف التدريبية.
                    </>
                  ) : (
                    <>
                      You currently have{' '}
                      <span className="font-mono font-bold">
                        {formatPuzzlesCount(puzzles.length, 'en')}
                      </span>{' '}
                      available. Analyze more games to expand your training positions.
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Spaced Repetition Metrics & PGN/FEN Export Card */}
            <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <div>
                  <span className="text-[var(--cm-text-muted)]">
                    {isAr ? 'إجمالي التمارين: ' : 'Total Puzzles: '}
                  </span>
                  <span className="font-mono font-bold text-sm tabular-nums text-[var(--cm-text)]">
                    {puzzles.length}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">
                    {isAr ? 'مستحقة للمراجعة الآن: ' : 'Due for Review: '}
                  </span>
                  <span className="font-mono font-bold text-sm text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                    {srsStats.dueCount}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">
                    {isAr ? 'نسبة الحل الصحيح: ' : 'Solve Rate: '}
                  </span>
                  <span className="font-mono font-bold text-sm text-[var(--cm-text)] tabular-nums">
                    {srsStats.solveRatePct}%
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">
                    {isAr ? 'متوسط وقت الحل: ' : 'Avg Solve Time: '}
                  </span>
                  <span className="font-mono font-bold text-sm tabular-nums text-[var(--cm-text)]">
                    {isAr ? `${srsStats.avgTimeSec} ث` : `${srsStats.avgTimeSec}s`}
                  </span>
                </div>
                {srsStats.weakestThemes.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                    <div>
                      <span className="text-[var(--cm-text-muted)]">
                        {isAr ? 'أضعف المواضيع: ' : 'Weakest Themes: '}
                      </span>
                      <span className="font-semibold text-[var(--cm-text)]">
                        {srsStats.weakestThemes
                          .map((t) => `${t.label} (${t.count})`)
                          .join(isAr ? '، ' : ', ')}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="puzzle-export-fen-btn"
                  onClick={() => exportPuzzlesFile('fen')}
                  className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تصدير FEN' : 'Export FEN'}</span>
                </button>
                <button
                  type="button"
                  data-testid="puzzle-export-pgn-btn"
                  onClick={() => exportPuzzlesFile('pgn')}
                  className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تصدير PGN' : 'Export PGN'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Filters Accordion (closed by default so board appears near top on mobile) */}
      {!warmupMode && (
        <div
          data-testid="puzzle-filters-accordion"
          className="shrink-0 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden text-xs"
        >
          {(() => {
            const activeParts: string[] = [];
            if (filterTheme !== 'all') {
              activeParts.push(
                getSubThemeLabel(filterTheme as TacticalSubTheme, language) || filterTheme
              );
            }
            if (filterPhase !== 'all') {
              activeParts.push(
                getPhaseLabel(filterPhase as GamePhase, language) || filterPhase
              );
            }
            if (filterDifficulty !== 'all') {
              activeParts.push(
                filterDifficulty === 'easy'
                  ? isAr
                    ? 'سهل'
                    : 'Easy'
                  : filterDifficulty === 'medium'
                  ? isAr
                    ? 'متوسط'
                    : 'Medium'
                  : isAr
                  ? 'صعب'
                  : 'Hard'
              );
            }
            if (filterOpening !== 'all') {
              activeParts.push(filterOpening);
            }
            if (onlyDueSrs) {
              activeParts.push(isAr ? 'المستحقة فقط' : 'Due only');
            }
            const summaryLabel =
              activeParts.length > 0
                ? activeParts.join(' · ')
                : isAr
                ? 'الكل'
                : 'All';

            const activeFilterCount = activeParts.length;

            return (
              <div className="w-full px-1.5 sm:px-2.5 py-1 flex items-center justify-between gap-1.5 bg-[var(--cm-surface-alt)]/70 text-[var(--cm-text)]">
                {!isCustomSessionActive ? (
                  <div
                    role="tablist"
                    data-testid="puzzle-view-mode-tabs"
                    className="inline-flex items-center p-0.5 rounded-md bg-[var(--cm-surface)] border border-[var(--cm-border)] shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'active'}
                      data-testid="puzzle-view-active-tab"
                      onClick={() => handleSwitchViewMode('active')}
                      className={`cm-press inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors ${
                        viewMode === 'active'
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                          : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                      }`}
                    >
                      <span>{isAr ? 'للحل' : 'To Solve'}</span>
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono tabular-nums opacity-90"
                      >
                        ({activePendingCount})
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'solved'}
                      data-testid="puzzle-view-solved-tab"
                      onClick={() => handleSwitchViewMode('solved')}
                      className={`cm-press inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors ${
                        viewMode === 'solved'
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                          : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                      }`}
                    >
                      <CheckCheck className="w-3 h-3 shrink-0" />
                      <span>{isAr ? 'تم حلها' : 'Solved'}</span>
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono tabular-nums opacity-90"
                      >
                        ({solvedPuzzleList.length})
                      </span>
                    </button>
                  </div>
                ) : (
                  <span className="px-1.5 text-[11px] sm:text-xs font-semibold truncate tabular-nums">
                    {isAr
                      ? `القائمة (${activePuzzleList.length})`
                      : `Queue (${activePuzzleList.length})`}
                  </span>
                )}

                <button
                  type="button"
                  data-testid="puzzle-filters-toggle"
                  aria-expanded={isFiltersOpen}
                  onClick={() => setIsFiltersOpen((prev) => !prev)}
                  className="cm-press inline-flex items-center justify-end gap-1.5 px-2 py-1 rounded-md hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] min-w-0 transition-colors"
                >
                  <Filter className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="font-semibold text-[11px] sm:text-xs sm:hidden whitespace-nowrap">
                    {isAr ? 'فلاتر' : 'Filters'}
                    {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </span>
                  <span className="hidden sm:inline font-semibold truncate tabular-nums">
                    {isAr ? 'فلاتر التمارين' : 'Puzzle Filters'} • {summaryLabel}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--cm-text-muted)] shrink-0 transition-transform duration-200 ${
                      isFiltersOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            );
          })()}

          {isFiltersOpen && (
            <div
              data-testid="puzzle-filters-body"
              className="cm-panel-slide grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 border-t border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/40 text-xs max-h-[30vh] overflow-y-auto"
            >
              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  {isAr ? 'موضوع التمرين (تقديري)' : 'Puzzle Theme (Heuristic)'}
                </label>
                <select
                  value={filterTheme}
                  onChange={(e) => {
                    setFilterTheme(e.target.value);
                    resetForFilterChange();
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">{isAr ? 'جميع المواضيع' : 'All Themes'}</option>
                  {Object.entries(isAr ? SUBTHEME_ARABIC : SUBTHEME_ENGLISH).map(
                    ([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  {isAr ? 'المرحلة' : 'Phase'}
                </label>
                <select
                  value={filterPhase}
                  onChange={(e) => {
                    setFilterPhase(e.target.value);
                    resetForFilterChange();
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">{isAr ? 'جميع المراحل' : 'All Phases'}</option>
                  {Object.entries(isAr ? PHASE_ARABIC : PHASE_ENGLISH).map(
                    ([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  {isAr ? 'الصعوبة' : 'Difficulty'}
                </label>
                <select
                  value={filterDifficulty}
                  onChange={(e) => {
                    setFilterDifficulty(e.target.value);
                    resetForFilterChange();
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">{isAr ? 'جميع المستويات' : 'All Levels'}</option>
                  <option value="easy">
                    {isAr ? 'سهل (خطأ فادح واضح)' : 'Easy (Clear Blunder)'}
                  </option>
                  <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                  <option value="hard">
                    {isAr ? 'صعب (سلسلة نقلات)' : 'Hard (Multi-Move Line)'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  {isAr ? 'الافتتاحية (ECO)' : 'Opening (ECO)'}
                </label>
                <select
                  value={filterOpening}
                  onChange={(e) => {
                    setFilterOpening(e.target.value);
                    resetForFilterChange();
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">{isAr ? 'جميع الافتتاحيات' : 'All Openings'}</option>
                  {uniqueOpenings.map(([eco, label]) => (
                    <option key={eco} value={eco}>
                      {localizeFallbackOpeningName(label, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setOnlyDueSrs((v) => !v);
                    resetForFilterChange();
                  }}
                  className={`cm-press w-full py-1.5 px-3 rounded border font-semibold whitespace-nowrap ${
                    onlyDueSrs
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                      : 'bg-[var(--cm-surface)] border-[var(--cm-border-strong)] text-[var(--cm-text)]'
                  }`}
                >
                  {onlyDueSrs
                    ? isAr
                      ? 'عرض كل التمارين'
                      : 'Show All Puzzles'
                    : isAr
                    ? 'المستحقة للمراجعة فقط'
                    : 'Due for Review Only'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Puzzle Area OR Solved List View */}
      {isShowingSolvedList ? (
        <div
          data-testid="solved-puzzles-list"
          className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pb-4"
        >
          {solvedPuzzleList.length === 0 ? (
            <div className="p-8 sm:p-10 text-center rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] text-[var(--cm-text-muted)]">
                <CheckCheck className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-[var(--cm-text)]">
                {isAr
                  ? 'لا توجد تمارين محلولة بعد'
                  : 'No solved puzzles yet'}
              </div>
              <p className="text-xs text-[var(--cm-text-muted)] max-w-md mx-auto">
                {isAr
                  ? 'حل التمارين بنفسك (بدون الضغط على «اعرض الحل») لتظهر هنا مع تاريخ الحل وميعاد المراجعة القادم.'
                  : 'Solve puzzles on your own (without revealing the solution) to see them here with solve dates and next review schedules.'}
              </p>
              <button
                type="button"
                onClick={() => handleSwitchViewMode('active')}
                className="cm-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isAr ? 'الانتقال إلى قائمة للحل' : 'Go to To Solve Queue'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {solvedPuzzleList.map((puzzle) => {
                const solvedAt = getPuzzleEffectiveSolvedAt(puzzle);
                const solveCount = Math.max(
                  1,
                  puzzle.solveCount ?? (puzzle.successes > 0 ? puzzle.successes : 1)
                );
                const dateFormatter = new Intl.DateTimeFormat(
                  isAr ? 'ar-EG' : 'en-US',
                  {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }
                );
                const shortDateFormatter = new Intl.DateTimeFormat(
                  isAr ? 'ar-EG' : 'en-US',
                  {
                    month: 'short',
                    day: 'numeric',
                  }
                );
                const solvedDateLabel = solvedAt
                  ? dateFormatter.format(new Date(solvedAt))
                  : isAr
                  ? 'غير محدد'
                  : 'Unknown';
                const nowMs = Date.now();
                const isDueNow = puzzle.nextReviewAt <= nowMs;
                const daysUntilReview = isDueNow
                  ? 0
                  : Math.max(
                      1,
                      Math.ceil(
                        (puzzle.nextReviewAt - nowMs) / (24 * 60 * 60 * 1000)
                      )
                    );
                const nextReviewLabel = isDueNow
                  ? isAr
                    ? 'مستحق للمراجعة الآن'
                    : 'Due for review now'
                  : isAr
                  ? `${shortDateFormatter.format(new Date(puzzle.nextReviewAt))} (بعد ${formatDaysCount(daysUntilReview, 'ar')})`
                  : `${shortDateFormatter.format(new Date(puzzle.nextReviewAt))} (in ${formatDaysCount(daysUntilReview, 'en')})`;

                return (
                  <div
                    key={puzzle.id}
                    data-testid="solved-puzzle-card"
                    className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] p-3 space-y-2.5 shadow-xs hover:border-[var(--cm-border-strong)] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                            puzzle.userColor === 'white'
                              ? 'bg-white border-[#8C877B]'
                              : 'bg-[#181817] border-[#181817] dark:border-[#C8C4B8]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-[var(--cm-text)] truncate">
                            {isAr
                              ? `ضد ${puzzle.opponentName}`
                              : `vs ${puzzle.opponentName}`}
                          </div>
                          <div className="text-[11px] text-[var(--cm-text-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>
                              {isAr ? 'النقلة' : 'Move'}{' '}
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono"
                              >
                                #{puzzle.moveNumber}
                              </span>
                            </span>
                            <span>•</span>
                            <span
                              dir="ltr"
                              style={{ unicodeBidi: 'isolate' }}
                              className="font-mono"
                            >
                              {puzzle.eco}
                            </span>
                            <span>•</span>
                            <span className="font-medium text-[var(--cm-text)]">
                              {getSubThemeLabel(puzzle.theme, language)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>
                          {isAr ? `حُلّ ${solveCount}×` : `Solved ${solveCount}×`}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] bg-[var(--cm-surface-alt)]/70 border border-[var(--cm-border)] rounded-md px-2.5 py-1.5">
                      <div className="flex items-center gap-1 text-[var(--cm-text-muted)] min-w-0">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span className="shrink-0">
                          {isAr ? 'تاريخ الحل:' : 'Solved:'}
                        </span>
                        <span className="font-semibold text-[var(--cm-text)] truncate">
                          {solvedDateLabel}
                        </span>
                      </div>
                      <div
                        className={`font-semibold whitespace-nowrap ${
                          isDueNow
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[var(--cm-text-muted)]'
                        }`}
                      >
                        {isAr ? 'المراجعة القادمة: ' : 'Next review: '}
                        <span className={isDueNow ? '' : 'text-[var(--cm-text)]'}>
                          {nextReviewLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cm-text-muted)]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="shrink-0">
                          {isAr ? 'الخطأ → الحل:' : 'Played → Best:'}
                        </span>
                        <span
                          dir="ltr"
                          style={{ unicodeBidi: 'isolate' }}
                          className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]"
                        >
                          {puzzle.playedMoveSan}
                        </span>
                        <span>→</span>
                        <span
                          dir="ltr"
                          style={{ unicodeBidi: 'isolate' }}
                          className="font-mono font-bold text-emerald-700 dark:text-emerald-300"
                        >
                          {puzzle.bestMoveSan}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        data-testid="solved-puzzle-open-btn"
                        onClick={() => handleOpenSolvedPuzzle(puzzle)}
                        className="cm-press inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] text-[11px] sm:text-xs font-semibold whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'مراجعة / فتح' : 'Open & Review'}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="solved-puzzle-requeue-btn"
                        onClick={() => handleReturnToActiveTraining(puzzle)}
                        className="cm-press inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 text-[11px] sm:text-xs font-bold whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr ? 'إعادة للتدريب الآن' : 'Return to Training'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : !currentPuzzle ? (
        <div className="p-10 text-center rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] text-sm text-[var(--cm-text-muted)]">
          {isAr
            ? 'لا توجد تمارين تطابق الفلاتر الحالية. جرّب اختيار "جميع المواضيع" أو حلّل المزيد من المباريات.'
            : 'No puzzles match the current filters. Try selecting "All Themes" or analyze more games.'}
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-4 lg:gap-5 items-start lg:items-stretch lg:overflow-hidden">
          {/* Interactive Board + Compact Info Strip Above + Live Feedback & 2-Row Controls Directly Beneath */}
          <div className="lg:col-span-6 flex flex-col items-center justify-start min-h-0 lg:overflow-y-auto">
            <div className="w-full max-w-[490px] lg:max-w-[min(100%,440px,calc(100vh-24rem))] space-y-1 sm:space-y-1.5">
              {/* Compact strip when reviewing a puzzle opened from the Solved list */}
              {isSolvedTabActive && reviewingSolvedPuzzleId !== null && (
                <div
                  data-testid="reviewing-solved-strip"
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-[11px] sm:text-xs"
                >
                  <button
                    type="button"
                    data-testid="back-to-solved-list-btn"
                    onClick={() => {
                      evalRequestIdRef.current++;
                      clearAlternativeCheckState();
                      puzzleEvalStockfishService.stop();
                      inlineExplorer.exitExplorer();
                      setPendingComputerReply(null);
                      setLiveEval(null);
                      setIsNormalEvalSearching(false);
                      setReviewingSolvedPuzzleId(null);
                    }}
                    className="cm-press inline-flex items-center gap-1 font-semibold text-emerald-900 dark:text-emerald-200 hover:underline whitespace-nowrap"
                  >
                    {isAr ? (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {isAr ? 'العودة لقائمة تم حلها' : 'Back to Solved List'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="reviewing-solved-requeue-btn"
                    onClick={() => handleReturnToActiveTraining(currentPuzzle)}
                    className="cm-press inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent)] text-[var(--accent-text)] text-[11px] font-bold whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>
                      {isAr ? 'إعادة للتدريب الآن' : 'Return to Training'}
                    </span>
                  </button>
                </div>
              )}

              {/* Compact Info Strip Directly Above the Board */}
              <div
                data-testid="puzzle-board-info-strip"
                className="flex items-center justify-between gap-1.5 px-2 py-1 sm:py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[11px] sm:text-xs shadow-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                      currentPuzzle.userColor === 'white'
                        ? 'bg-white border-[#8C877B]'
                        : 'bg-[#181817] border-[#181817] dark:border-[#C8C4B8]'
                    }`}
                  />
                  <span
                    data-testid="puzzle-header-summary"
                    className="font-bold text-[var(--cm-text)] truncate"
                  >
                    {warmupMode
                      ? isAr
                        ? `إحماء #${currentIndex + 1} من ${activePuzzleList.length}`
                        : `Warmup #${currentIndex + 1} of ${activePuzzleList.length}`
                      : isAr
                      ? `تمرين #${currentIndex + 1} من ${activePuzzleList.length}`
                      : `Puzzle #${currentIndex + 1} of ${activePuzzleList.length}`}{' '}
                    •{' '}
                    {canStepForwardReply
                      ? isAr
                        ? 'بانتظار رد الكمبيوتر'
                        : 'Awaiting computer reply'
                      : currentPuzzle.userColor === 'white'
                      ? isAr
                        ? 'دورك بالأبيض'
                        : 'Your turn as White'
                      : isAr
                      ? 'دورك بالأسود'
                      : 'Your turn as Black'}
                  </span>
                </div>

                <button
                  type="button"
                  data-testid="puzzle-board-explorer-btn"
                  onClick={() => {
                    if (inlineExplorer.isActive) {
                      inlineExplorer.exitExplorer();
                    } else {
                      inlineExplorer.startAtPosition(effectivePuzzleFen);
                    }
                  }}
                  className={`cm-press inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                    inlineExplorer.isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                      : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>
                    {inlineExplorer.isActive
                      ? isAr
                        ? 'إغلاق المستكشف'
                        : 'Close Explorer'
                      : isAr
                      ? 'وضع المستكشف'
                      : 'Explorer Mode'}
                  </span>
                </button>
              </div>

              <ChessBoard
                fen={
                  inlineExplorer.isActive
                    ? inlineExplorer.activeFen
                    : effectivePuzzleFen
                }
                orientation={currentPuzzle.userColor}
                interactive={
                  inlineExplorer.isActive ||
                  (!canStepForwardReply && !isCheckingAlternative)
                }
                language={language}
                onMove={handleUserMove}
                lastMoveUci={
                  inlineExplorer.isActive
                    ? inlineExplorer.lastMoveUci
                    : effectiveLastMoveUci
                }
                highlightSquares={hintSquare}
                arrows={
                  inlineExplorer.isActive
                    ? inlineExplorer.explorerArrows
                    : postSolveArrows
                }
                showArrows={
                  inlineExplorer.isActive ||
                  status === 'solved' ||
                  status === 'revealed'
                }
                allowUserArrows={true}
                evalBar={
                  <EvaluationBar
                    whiteCp={
                      inlineExplorer.isActive
                        ? inlineExplorer.evalWhiteCp
                        : normalEvalWhiteCp
                    }
                    whiteMate={
                      inlineExplorer.isActive
                        ? inlineExplorer.evalWhiteMate
                        : normalEvalWhiteMate
                    }
                    orientation={currentPuzzle.userColor}
                    isSearching={
                      inlineExplorer.isActive
                        ? inlineExplorer.isSearching
                        : isNormalEvalSearching
                    }
                    language={language}
                  />
                }
              />

              {/* Compact Live Move Feedback Directly Beneath the Board (renders ZERO height when idle) */}
              {!inlineExplorer.isActive &&
                (isCheckingAlternative ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    data-state="checking"
                    role="status"
                    className="cm-panel-slide px-2.5 py-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] text-[11px] sm:text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[var(--cm-accent)]" />
                    <span className="min-w-0">
                      {isAr
                        ? 'جاري فحص النقلة بالمحرك...'
                        : 'Checking move with engine...'}
                    </span>
                  </div>
                ) : canStepForwardReply ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    role="status"
                    className="cm-panel-slide px-2.5 py-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] sm:text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="min-w-0">
                      {isAr
                        ? 'نقلة صحيحة! اضغط «تقدم» لرؤية رد الكمبيوتر'
                        : 'Good move! Press "Forward" for computer reply'}
                    </span>
                  </div>
                ) : goodAlternativeMove && status === 'playing' ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    data-state="good-alternative"
                    role="status"
                    className="cm-panel-slide px-2.5 py-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-[11px] sm:text-xs text-emerald-900 dark:text-emerald-200 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <div className="font-semibold flex items-start gap-1 min-w-0">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          {isAr ? (
                            <>
                              نقلة جيدة (
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono font-bold"
                              >
                                {goodAlternativeMove.san}
                              </span>
                              ، تقييم{' '}
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono font-bold"
                              >
                                {goodAlternativeMove.evalLabel}
                              </span>
                              ) — ليست خطأ، لكن خط الحل المحفوظ مختلف. جرّب نقلة أخرى
                            </>
                          ) : (
                            <>
                              Good move (
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono font-bold"
                              >
                                {goodAlternativeMove.san}
                              </span>
                              , eval{' '}
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono font-bold"
                              >
                                {goodAlternativeMove.evalLabel}
                              </span>
                              ) — not a mistake, but the saved solution line differs. Try another move
                            </>
                          )}
                        </span>
                      </div>

                      {showHint && expectedCurrentUci && (
                        <div className="flex items-center gap-1 text-[#78350F] dark:text-[#FDE68A] font-semibold whitespace-nowrap">
                          <Lightbulb className="w-3 h-3 shrink-0" />
                          <span>
                            {isAr ? (
                              <>
                                تلميح: المربع{' '}
                                <strong
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono uppercase"
                                >
                                  {expectedCurrentUci.slice(0, 2)}
                                </strong>
                              </>
                            ) : (
                              <>
                                Hint: square{' '}
                                <strong
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono uppercase"
                                >
                                  {expectedCurrentUci.slice(0, 2)}
                                </strong>
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      data-testid="puzzle-explore-good-alt-btn"
                      onClick={() =>
                        inlineExplorer.startAtPosition(
                          effectivePuzzleFen,
                          goodAlternativeMove.uci
                        )
                      }
                      className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-600/35 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-950 dark:text-emerald-100 text-[11px] font-bold"
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>
                        {isAr ? (
                          <>
                            استكشف{' '}
                            <span
                              dir="ltr"
                              style={{ unicodeBidi: 'isolate' }}
                              className="font-mono"
                            >
                              {goodAlternativeMove.san}
                            </span>{' '}
                            بالمستكشف
                          </>
                        ) : (
                          <>
                            Explore{' '}
                            <span
                              dir="ltr"
                              style={{ unicodeBidi: 'isolate' }}
                              className="font-mono"
                            >
                              {goodAlternativeMove.san}
                            </span>{' '}
                            in Explorer
                          </>
                        )}
                      </span>
                    </button>
                  </div>
                ) : status === 'wrong_try' ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    role="alert"
                    className="cm-panel-slide px-2.5 py-1.5 rounded-md bg-[#DC2626]/12 border border-[#DC2626]/30 text-[11px] sm:text-xs text-[#991B1B] dark:text-[#FCA5A5] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <div className="font-bold flex items-center gap-1 min-w-0">
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr ? (
                            <>
                              نقلة غير دقيقة
                              {lastWrongMove ? (
                                <>
                                  {' '}
                                  (
                                  <span
                                    dir="ltr"
                                    style={{ unicodeBidi: 'isolate' }}
                                    className="font-mono"
                                  >
                                    {lastWrongMove.san}
                                  </span>
                                  )
                                </>
                              ) : null}
                              ! حاول مرة أخرى.
                            </>
                          ) : (
                            <>
                              Not quite
                              {lastWrongMove ? (
                                <>
                                  {' '}
                                  (
                                  <span
                                    dir="ltr"
                                    style={{ unicodeBidi: 'isolate' }}
                                    className="font-mono"
                                  >
                                    {lastWrongMove.san}
                                  </span>
                                  )
                                </>
                              ) : null}
                              ! Try again.
                            </>
                          )}
                        </span>
                      </div>

                      {showHint && expectedCurrentUci && (
                        <div className="flex items-center gap-1 text-[#78350F] dark:text-[#FDE68A] font-semibold whitespace-nowrap">
                          <Lightbulb className="w-3 h-3 shrink-0" />
                          <span>
                            {isAr ? (
                              <>
                                تلميح: المربع{' '}
                                <strong
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono uppercase"
                                >
                                  {expectedCurrentUci.slice(0, 2)}
                                </strong>
                              </>
                            ) : (
                              <>
                                Hint: square{' '}
                                <strong
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono uppercase"
                                >
                                  {expectedCurrentUci.slice(0, 2)}
                                </strong>
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {lastWrongMove && (
                      <button
                        type="button"
                        data-testid="puzzle-explore-wrong-move-btn"
                        onClick={() =>
                          inlineExplorer.startAtPosition(
                            effectivePuzzleFen,
                            lastWrongMove.uci
                          )
                        }
                        className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] text-[11px] font-bold"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>
                          {isAr ? (
                            <>
                              استكشف{' '}
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono"
                              >
                                {lastWrongMove.san}
                              </span>{' '}
                              بالمستكشف (لماذا هي خطأ؟)
                            </>
                          ) : (
                            <>
                              Explore{' '}
                              <span
                                dir="ltr"
                                style={{ unicodeBidi: 'isolate' }}
                                className="font-mono"
                              >
                                {lastWrongMove.san}
                              </span>{' '}
                              in Explorer (Why is it wrong?)
                            </>
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                ) : showHint && status === 'playing' && expectedCurrentUci ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    role="status"
                    className="cm-panel-slide px-2.5 py-1 rounded-md bg-[#D97706]/12 border border-[#D97706]/30 text-[11px] sm:text-xs text-[#78350F] dark:text-[#FDE68A] font-semibold flex items-center gap-1.5"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span className="min-w-0">
                      {isAr ? (
                        <>
                          تلميح: حرّك القطعة في المربع{' '}
                          <strong
                            dir="ltr"
                            style={{ unicodeBidi: 'isolate' }}
                            className="font-mono uppercase"
                          >
                            {expectedCurrentUci.slice(0, 2)}
                          </strong>{' '}
                          (المظلل بالذهبي)
                        </>
                      ) : (
                        <>
                          Hint: Move the piece on square{' '}
                          <strong
                            dir="ltr"
                            style={{ unicodeBidi: 'isolate' }}
                            className="font-mono uppercase"
                          >
                            {expectedCurrentUci.slice(0, 2)}
                          </strong>{' '}
                          (highlighted in gold)
                        </>
                      )}
                    </span>
                  </div>
                ) : status === 'solved' || status === 'revealed' ? (
                  <div
                    data-testid="puzzle-live-feedback"
                    role="status"
                    className={`cm-panel-slide px-2.5 py-1 rounded-md border text-[11px] sm:text-xs font-semibold flex items-center justify-between gap-2 ${
                      status === 'solved'
                        ? 'bg-[var(--cm-surface-alt)] border-[var(--cm-accent)] text-[var(--cm-text)]'
                        : 'bg-[#D97706]/10 border-[#D97706]/35 text-[#78350F] dark:text-[#FDE68A]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {status === 'solved' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
                          <span className="truncate">
                            {(() => {
                              const nextDays =
                                currentPuzzle.intervalDays > 0
                                  ? currentPuzzle.intervalDays
                                  : 1;
                              if (solvedViaAlternativeSan) {
                                return isAr ? (
                                  <>
                                    حل بديل صحيح (
                                    <span
                                      dir="ltr"
                                      style={{ unicodeBidi: 'isolate' }}
                                      className="font-mono font-bold"
                                    >
                                      {solvedViaAlternativeSan}
                                    </span>
                                    ) • المراجعة بعد {formatDaysCount(nextDays, 'ar')}
                                  </>
                                ) : (
                                  <>
                                    Valid alternative solution (
                                    <span
                                      dir="ltr"
                                      style={{ unicodeBidi: 'isolate' }}
                                      className="font-mono font-bold"
                                    >
                                      {solvedViaAlternativeSan}
                                    </span>
                                    ) • Review in {formatDaysCount(nextDays, 'en')}
                                  </>
                                );
                              }
                              return isAr
                                ? `أحسنت! حللتَ التمرين • المراجعة بعد ${formatDaysCount(nextDays, 'ar')}`
                                : `Well done! Solved • Review in ${formatDaysCount(nextDays, 'en')}`;
                            })()}
                          </span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {isAr ? (
                              <>
                                تم عرض الحل • الأفضل:{' '}
                                <span
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono font-bold"
                                >
                                  {currentPuzzle.bestMoveSan}
                                </span>
                              </>
                            ) : (
                              <>
                                Solution revealed • Best:{' '}
                                <span
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono font-bold"
                                >
                                  {currentPuzzle.bestMoveSan}
                                </span>
                              </>
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                ) : null)}

              {/* Reachable Explorer History Controls directly beneath the Puzzle Board (Explorer Mode only) */}
              {inlineExplorer.isActive && (
                <div
                  data-testid="puzzle-explorer-board-controls"
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="cm-panel-slide flex items-center justify-between gap-1.5 px-0.5 py-0.5 text-xs"
                >
                  <button
                    type="button"
                    data-testid="puzzle-explorer-back-btn"
                    onClick={inlineExplorer.stepBack}
                    disabled={inlineExplorer.stepIndex === 0}
                    aria-label={isAr ? 'رجوع نقلة واحدة' : 'Step back one move'}
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    {isAr ? (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{isAr ? 'رجوع' : 'Back'}</span>
                  </button>

                  <span
                    dir="ltr"
                    data-testid="puzzle-explorer-move-counter"
                    className="px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] font-mono font-bold text-xs text-[var(--cm-text)] tabular-nums whitespace-nowrap"
                  >
                    {inlineExplorer.stepIndex} / {inlineExplorer.steps.length - 1}
                  </span>

                  <button
                    type="button"
                    data-testid="puzzle-explorer-forward-btn"
                    onClick={inlineExplorer.stepForward}
                    disabled={
                      inlineExplorer.stepIndex >= inlineExplorer.steps.length - 1
                    }
                    aria-label={isAr ? 'تقدم نقلة واحدة' : 'Step forward one move'}
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>{isAr ? 'تقدم' : 'Forward'}</span>
                    {isAr ? (
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-explorer-reset-btn"
                    onClick={inlineExplorer.resetToRoot}
                    disabled={inlineExplorer.stepIndex === 0}
                    aria-label={
                      isAr
                        ? 'العودة لبداية التمرين في المستكشف'
                        : 'Reset explorer to puzzle start'
                    }
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'البداية' : 'Reset'}</span>
                  </button>
                </div>
              )}

              {/* Primary Puzzle Navigation & Helper Controls (Strictly 2 Compact Rows including Forward) */}
              <div
                data-testid="puzzle-primary-controls"
                className="space-y-1.5"
              >
                {/* Row 1: Previous + Forward (normal mode) + Next Puzzle */}
                <div className="grid grid-cols-12 gap-1.5">
                  <button
                    type="button"
                    data-testid="puzzle-prev-btn"
                    onClick={() => handleNavigatePuzzleDirection('prev')}
                    className={`cm-press inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] whitespace-nowrap ${
                      inlineExplorer.isActive ? 'col-span-5' : 'col-span-3'
                    }`}
                  >
                    <span>{isAr ? 'السابق' : 'Previous'}</span>
                  </button>

                  {!inlineExplorer.isActive && (
                    <button
                      type="button"
                      data-testid="puzzle-forward-btn"
                      onClick={handleStepForwardComputerReply}
                      disabled={!canStepForwardReply}
                      aria-label={
                        isAr
                          ? 'تقدم لتنفيذ رد الكمبيوتر'
                          : 'Forward to play computer reply'
                      }
                      className={`cm-press col-span-4 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg border disabled:opacity-40 whitespace-nowrap ${
                        canStepForwardReply
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90'
                          : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)]'
                      }`}
                    >
                      <span>{isAr ? 'تقدم' : 'Forward'}</span>
                      {isAr ? (
                        <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="puzzle-next-btn"
                    onClick={() => handleNavigatePuzzleDirection('next')}
                    className={`cm-press inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 whitespace-nowrap shadow-xs ${
                      inlineExplorer.isActive ? 'col-span-7' : 'col-span-5'
                    }`}
                  >
                    <span>{isAr ? 'التمرين التالي' : 'Next Puzzle'}</span>
                    <SkipForward
                      className={`w-3.5 h-3.5 shrink-0 ${isAr ? 'scale-x-[-1]' : ''}`}
                    />
                  </button>
                </div>

                {/* Row 2: Retry + Show Solution + Hint */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    data-testid="puzzle-retry-btn"
                    onClick={handleRetryPuzzle}
                    className="cm-press inline-flex items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'إعادة الموقف' : 'Retry'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-reveal-btn"
                    onClick={handleRevealSolution}
                    disabled={status === 'solved' || status === 'revealed'}
                    className="cm-press inline-flex items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg border border-[#B45309] text-[#B45309] dark:text-[#FBBF24] bg-[var(--cm-surface)] hover:bg-[#B45309]/10 disabled:opacity-40 whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'اعرض الحل' : 'Solution'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-hint-btn"
                    onClick={() => setShowHint(true)}
                    disabled={status === 'solved' || status === 'revealed'}
                    className="cm-press inline-flex items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] disabled:opacity-40 whitespace-nowrap"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'تلميح' : 'Hint'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Inline Explorer Panel + Post-Solve Feedback + Collapsible Static Details (always open on Desktop) */}
          <div className="lg:col-span-6 flex flex-col gap-2 sm:gap-3 min-h-0 lg:h-full lg:overflow-y-auto">
            {/* Inline Explorer Card (kept outside collapsible static details so it shows immediately on mobile) */}
            <InlineExplorerPanel
              controller={inlineExplorer}
              isBatchAnalyzing={isBatchAnalyzing}
              language={language}
              exitLabelAr={isAr ? 'العودة للتمرين' : 'Back to Puzzle'}
              subtitleAr={
                isAr
                  ? 'استكشاف الموقف أو النقلة البديلة في نفس الرقعة'
                  : 'Explore this position or alternative moves right on the board'
              }
            />

            {/* Status Feedback: Solved or Revealed (full Stockfish explanation kept immediately reachable) */}
            {(status === 'solved' || status === 'revealed') && (
              <div
                className={`cm-panel-slide p-3.5 sm:p-4 rounded-lg border text-xs space-y-2.5 ${
                  status === 'solved'
                    ? 'bg-[var(--cm-surface)] border-[var(--cm-accent)] text-[var(--cm-text)]'
                    : 'bg-[#D97706]/10 border-[#D97706]/35 text-[#78350F] dark:text-[#FDE68A]'
                }`}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  {status === 'solved' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                      <span>
                        {(() => {
                          const nextDays =
                            currentPuzzle.intervalDays > 0
                              ? currentPuzzle.intervalDays
                              : 1;
                          if (solvedViaAlternativeSan) {
                            return isAr ? (
                              <>
                                حل بديل صحيح (
                                <span
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono font-bold"
                                >
                                  {solvedViaAlternativeSan}
                                </span>
                                )! حللتَ التمرين بنجاح — سيعود للمراجعة بعد {formatDaysCount(nextDays, 'ar')}. (يمكنك لعب أي نقلة الآن للاستكشاف!)
                              </>
                            ) : (
                              <>
                                Valid alternative solution (
                                <span
                                  dir="ltr"
                                  style={{ unicodeBidi: 'isolate' }}
                                  className="font-mono font-bold"
                                >
                                  {solvedViaAlternativeSan}
                                </span>
                                )! Puzzle solved — next review in {formatDaysCount(nextDays, 'en')}. (Feel free to play moves to explore!)
                              </>
                            );
                          }
                          return isAr
                            ? `أحسنت! حللتَ التمرين بنجاح — سيعود للمراجعة بعد ${formatDaysCount(nextDays, 'ar')}. (يمكنك لعب أي نقلة الآن للاستكشاف!)`
                            : `Well done! Puzzle solved — next review in ${formatDaysCount(nextDays, 'en')}. (Feel free to play moves to explore!)`;
                        })()}
                      </span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {isAr
                          ? 'تم عرض الحل — لا يُحتسب التمرين محلولاً وسيبقى في قائمة «للحل». (الرقعة متاحة للاستكشاف!)'
                          : 'Solution revealed — not counted as solved and kept in your "To Solve" queue. (Board is open to explore!)'}
                      </span>
                    </>
                  )}
                </div>

                <div className="p-3 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text)] space-y-1.5 border border-[var(--cm-border)]">
                  <div>
                    <span className="text-[var(--cm-text-muted)]">
                      {isAr
                        ? 'النقلة التي لعبتها فعلاً في المباراة: '
                        : 'Move played in the game: '}
                    </span>
                    <span
                      dir="ltr"
                      style={{ unicodeBidi: 'isolate' }}
                      className="inline-block font-mono font-bold text-[#B91C1C] dark:text-[#F87171]"
                    >
                      {currentPuzzle.playedMoveSan} (??)
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--cm-text-muted)]">
                      {isAr
                        ? 'أفضل سلسلة نقلات (Stockfish): '
                        : 'Best line (Stockfish): '}
                    </span>
                    <span
                      dir="ltr"
                      style={{ unicodeBidi: 'isolate' }}
                      className="inline-block font-mono font-bold text-[var(--cm-text)]"
                    >
                      {currentPuzzle.solutionLineSan.join(' → ')}
                    </span>
                  </div>
                  <p className="leading-relaxed pt-1">
                    <strong>
                      {isAr ? 'لماذا كانت نقلتك خاطئة؟ ' : 'Why was your move wrong? '}
                    </strong>
                    {resolvePuzzleExplanation(currentPuzzle, language)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenGameAtPly(currentPuzzle.gameId, currentPuzzle.ply)
                    }
                    className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)]"
                  >
                    <span>
                      {isAr
                        ? `افتح المباراة الأصلية عند النقلة #${currentPuzzle.moveNumber}`
                        : `Open original game at Move #${currentPuzzle.moveNumber}`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Static Puzzle Details Card (Collapsed by default on mobile, Always visible side column on desktop) */}
            <div
              data-testid="puzzle-details-card"
              className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden"
            >
              <button
                type="button"
                data-testid="puzzle-details-toggle"
                aria-expanded={isMobileDetailsOpen}
                onClick={() => setIsMobileDetailsOpen((prev) => !prev)}
                className="lg:hidden w-full px-3 py-2 flex items-center justify-between gap-2 bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)] text-[11px] text-[var(--cm-text)] transition-colors"
              >
                <span
                  data-testid="puzzle-details-summary"
                  className="font-semibold truncate min-w-0"
                >
                  {isAr ? (
                    <>
                      تفاصيل: ضد {currentPuzzle.opponentName} •{' '}
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono"
                      >
                        {currentPuzzle.eco}
                      </span>{' '}
                      • {getSubThemeLabel(currentPuzzle.theme, 'ar')}
                    </>
                  ) : (
                    <>
                      Details: vs {currentPuzzle.opponentName} •{' '}
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono"
                      >
                        {currentPuzzle.eco}
                      </span>{' '}
                      • {getSubThemeLabel(currentPuzzle.theme, 'en')}
                    </>
                  )}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--cm-text-muted)] shrink-0 transition-transform duration-200 ${
                    isMobileDetailsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                data-testid="puzzle-details-body"
                className={`${
                  isMobileDetailsOpen ? 'block' : 'hidden'
                } lg:block p-3.5 sm:p-4 lg:p-5 space-y-3 border-t border-[var(--cm-border)] lg:border-t-0`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold">
                      {warmupMode
                        ? isAr
                          ? `إحماء سريع: تمرين ${currentIndex + 1} من ${activePuzzleList.length}`
                          : `Quick Warmup: Puzzle ${currentIndex + 1} of ${activePuzzleList.length}`
                        : isAr
                        ? `تفاصيل التمرين #${currentIndex + 1}`
                        : `Puzzle Details #${currentIndex + 1}`}
                    </h3>
                    <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
                      {isAr ? 'من مباراتك ضد' : 'From your game vs'}{' '}
                      <span className="font-semibold">{currentPuzzle.opponentName}</span> ·{' '}
                      {isAr ? 'النقلة' : 'Move'}{' '}
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono"
                      >
                        {currentPuzzle.moveNumber}
                      </span>{' '}
                      ·{' '}
                      <span
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                        className="font-mono"
                      >
                        {currentPuzzle.eco}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cm-text-muted)]">
                  <div>
                    {isAr ? 'موضوع تقديري:' : 'Heuristic Theme:'}{' '}
                    <span className="font-semibold text-[var(--cm-text)]">
                      {getSubThemeLabel(currentPuzzle.theme, language)}
                    </span>
                  </div>
                  <div>
                    {isAr ? 'المرحلة:' : 'Phase:'}{' '}
                    {getPhaseLabel(currentPuzzle.phase, language)} ·{' '}
                    {isAr ? 'فاصل المراجعة:' : 'Review Interval:'}{' '}
                    {formatDaysCount(currentPuzzle.intervalDays || 1, language)}
                  </div>
                </div>

                {/* Prompt banner */}
                <div className="p-3.5 rounded-md bg-[var(--cm-surface-alt)] text-sm">
                  <div className="font-semibold flex items-center gap-2">
                    <Play className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                    <span>
                      {isAr
                        ? `دورك باللون ${currentPuzzle.userColor === 'white' ? 'الأبيض' : 'الأسود'} — جد أفضل نقلة لتجنب الخطأ الذي وقع في المباراة!`
                        : `Your turn as ${currentPuzzle.userColor === 'white' ? 'White' : 'Black'} — find the best move to avoid the game mistake!`}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--cm-text-muted)] mt-1">
                    {isAr ? 'التقييم قبل الخطأ:' : 'Eval before mistake:'}{' '}
                    <span
                      dir="ltr"
                      data-testid="puzzle-eval-before-mistake"
                      style={{ unicodeBidi: 'isolate' }}
                      className="inline-block font-mono font-semibold text-[var(--cm-text)] tabular-nums"
                    >
                      {formatPuzzleBeforeEvalWhitePerspective(
                        currentPuzzle.cpBefore,
                        currentPuzzle.userColor
                      )}
                    </span>{' '}
                    · {isAr ? 'تفوق الحل على ثاني خيار:' : 'Lead over 2nd best:'}{' '}
                    <span
                      dir="ltr"
                      data-testid="puzzle-win-diff-second-best"
                      style={{ unicodeBidi: 'isolate' }}
                      className="inline-block font-mono font-semibold text-[var(--cm-text)] tabular-nums"
                    >
                      {formatWinDiffPercentLabel(currentPuzzle.winDiffOverSecondBest)}
                    </span>{' '}
                    <span>{isAr ? 'نسبة فوز' : 'Win%'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

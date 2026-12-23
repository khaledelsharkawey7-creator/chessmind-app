import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitBranch,
  GraduationCap,
  HelpCircle,
  History,
  Lightbulb,
  Loader2,
  Play,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Undo2,
  XCircle,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage, PlayerColor } from '../types/chess';
import {
  computeFamilyProgress,
  getFamiliesForSide,
  getFamiliesForSideAndGroup,
  getOpeningFamilyById,
  OPENING_COURSES,
  OPENING_FIRST_MOVE_GROUPS,
  OpeningCourse,
  OpeningFirstMoveGroup,
  OpeningMoveStyle,
  OpeningSide,
} from '../data/openings';
import {
  clearActiveAdoptedCourse,
  loadActiveAdoptedCourse,
  loadActiveAdoptedCourseSync,
  saveActiveAdoptedCourse,
} from '../services/adoptedOpeningStorage';
import {
  evaluateAdoptVariationEligibility,
  formatPersonalInsightMessage,
} from '../services/openingCourseGenerator';
import { upgradeAdoptedCourseNarrative } from '../utils/openingCoachNarrative';
import { CourseBuilderModal } from './CourseBuilderModal';
import {
  classifyQuizUserMistake,
  CompiledOpeningCourse,
  compileOpeningCourse,
  computeCourseProgress,
  continueWhatIfAfterUserMove,
  evaluateOffTreeWhatIfMove,
  getMoveStyleLabel,
  INITIAL_CHESS_FEN,
  isOpeningLineCompleted,
  loadOpeningsProgress,
  lookupTreeReplyMove,
  markOpeningLineCompleted,
  OpeningsTrainerProgress,
  QuizMistakeAssessment,
  ResolvedOpeningLine,
  ResolvedOpeningNode,
  resolveNodeQuizHint,
} from '../utils/openingsTrainerLogic';
import { ArrowColor, BoardArrow, ChessBoard } from './ChessBoard';
import { ChessPieceSvg } from './ChessPiecesSvg';
import { OpeningPositionShapeCard } from './OpeningPositionShapeCard';
import {
  playBatchCompleteChime,
  playChessMoveSound,
  triggerChessHaptic,
} from '../utils/chessSound';

export interface OpeningsTrainerViewProps {
  language: AppLanguage;
  isBatchAnalyzing?: boolean;
  games?: AnalyzedGame[];
  onRegisterBackHandler?: (
    handler: (() => boolean) | null,
    depth: number
  ) => void;
}

type TrainerScreen = 'catalog' | 'learn' | 'quiz';

interface WhatIfCheckpoint {
  treePath: ResolvedOpeningNode[];
  activeLineId: string;
  selectedBranchUci: string | null;
}

interface WhatIfStepAnalysis {
  highlightKind: 'opponent_weak' | 'user_mistake' | 'normal';
  explanation: string;
  evalText: string;
  cpAfterWhite: number;
  mateAfterWhite: number | null;
  suggestedUserMoveUci: string;
  suggestedUserMoveSan: string;
  isGameOver?: boolean;
  isFallbackEngine?: boolean;
}

interface WhatIfStep {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  uci: string;
  san: string;
  fenBefore: string;
  fenAfter: string;
  autoPlayedByEngine?: boolean;
  analysis?: WhatIfStepAnalysis;
  /** Pre-computed Stockfish opponent reply ready to play immediately when user clicks Next */
  preparedOpponentStep?: WhatIfStep | null;
}

interface WhatIfSandboxState {
  baseTreePath: ResolvedOpeningNode[];
  steps: WhatIfStep[];
  loadingKind: null | 'asking_stockfish' | 'engine_thinking';
}

interface KnownWhatIfDetourBanner {
  whiteSan: string;
  ply: number;
}

const CHESS_TOKEN_RE =
  /\b(?:\d+\.{1,3}\s*[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8][+#]?|[a-h]x[a-h][1-8][+#]?|O-O-O|O-O|[a-h][1-8])\b/g;

function formatBidiText(text: string, isAr: boolean): string {
  if (!isAr || !text) return text;
  return text.replace(CHESS_TOKEN_RE, (m) => `\u2066${m}\u2069`);
}

function getStyleBadgeClass(style: OpeningMoveStyle): string {
  switch (style) {
    case 'aggressive':
    case 'tactical':
      return 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/40';
    case 'solid':
      return 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]';
    case 'positional':
    case 'balanced':
    case 'flexible':
    default:
      return 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/35';
  }
}

const BRANCH_ARROW_COLORS: ArrowColor[] = ['green', 'blue', 'amber'];

export const OpeningsTrainerView: React.FC<OpeningsTrainerViewProps> = ({
  language,
  isBatchAnalyzing = false,
  games = [],
  onRegisterBackHandler,
}) => {
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  // Single active "In Progress" adopted opening course (IndexedDB + localStorage mirror)
  const [activeAdoptedCourse, setActiveAdoptedCourse] =
    useState<OpeningCourse | null>(() => loadActiveAdoptedCourseSync());
  const [isBuilderModalOpen, setIsBuilderModalOpen] = useState<boolean>(false);
  const [confirmRemoveAdopted, setConfirmRemoveAdopted] =
    useState<boolean>(false);
  const [narrativeRefreshedNotice, setNarrativeRefreshedNotice] =
    useState<boolean>(false);

  const handleRefreshAdoptedNarrative = useCallback(async () => {
    if (!activeAdoptedCourse) return;
    const upgraded = upgradeAdoptedCourseNarrative(activeAdoptedCourse);
    const saved = await saveActiveAdoptedCourse(upgraded, {
      preserveProgress: true,
    });
    setActiveAdoptedCourse(saved);
    setNarrativeRefreshedNotice(true);
    window.setTimeout(() => {
      setNarrativeRefreshedNotice(false);
    }, 3200);
  }, [activeAdoptedCourse]);

  useEffect(() => {
    let cancelled = false;
    void loadActiveAdoptedCourse().then((loaded) => {
      if (!cancelled) {
        setActiveAdoptedCourse(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Compile built-in courses once so toggling an adopted course stays instant
  const builtInCompiledCourses = useMemo<CompiledOpeningCourse[]>(
    () => OPENING_COURSES.map((c) => compileOpeningCourse(c)),
    []
  );

  // Compile active adopted course (if any, strictly 1 max) alongside built-in courses
  const compiledAdoptedCourse = useMemo<CompiledOpeningCourse | null>(() => {
    if (!activeAdoptedCourse) return null;
    try {
      return compileOpeningCourse(activeAdoptedCourse);
    } catch {
      return null;
    }
  }, [activeAdoptedCourse]);

  const compiledCourses = useMemo<CompiledOpeningCourse[]>(() => {
    if (!compiledAdoptedCourse) return builtInCompiledCourses;
    return [compiledAdoptedCourse, ...builtInCompiledCourses];
  }, [compiledAdoptedCourse, builtInCompiledCourses]);

  const compiledById = useMemo<Map<string, CompiledOpeningCourse>>(() => {
    const map = new Map<string, CompiledOpeningCourse>();
    for (const cc of compiledCourses) {
      map.set(cc.course.id, cc);
    }
    return map;
  }, [compiledCourses]);

  // LocalStorage progress state
  const [progress, setProgress] = useState<OpeningsTrainerProgress>(() =>
    loadOpeningsProgress()
  );

  // Screen & 3-level catalog navigation state
  const [screen, setScreen] = useState<TrainerScreen>('catalog');
  const [selectedSide, setSelectedSide] = useState<OpeningSide>('white');
  const [selectedFirstMoveGroup, setSelectedFirstMoveGroup] =
    useState<OpeningFirstMoveGroup>('e4');
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const activeFamily = useMemo(
    () => (selectedFamilyId ? getOpeningFamilyById(selectedFamilyId) : null),
    [selectedFamilyId]
  );

  const activeCompiledCourse = useMemo<CompiledOpeningCourse | null>(() => {
    if (!selectedCourseId) return null;
    return compiledById.get(selectedCourseId) ?? compiledCourses[0] ?? null;
  }, [compiledById, compiledCourses, selectedCourseId]);

  // =========================================================================
  // Guided Learn Mode State
  // =========================================================================
  const [activeLineId, setActiveLineId] = useState<string>('');
  const [treePath, setTreePath] = useState<ResolvedOpeningNode[]>([]);
  const [selectedBranchUci, setSelectedBranchUci] = useState<string | null>(
    null
  );
  const [learnNudge, setLearnNudge] = useState<string | null>(null);
  const [pendingExploreMove, setPendingExploreMove] = useState<{
    uci: string;
    san: string;
  } | null>(null);
  const [flashSquare, setFlashSquare] = useState<string | null>(null);

  // Auto What-If Mode state (in-tree detour + unlimited interactive Stockfish sandbox)
  const [whatIfCheckpoint, setWhatIfCheckpoint] =
    useState<WhatIfCheckpoint | null>(null);
  const [knownWhatIfDetour, setKnownWhatIfDetour] =
    useState<KnownWhatIfDetourBanner | null>(null);
  const [whatIfSandbox, setWhatIfSandbox] =
    useState<WhatIfSandboxState | null>(null);
  const whatIfReqSeqRef = useRef<number>(0);

  // =========================================================================
  // Automatic Quiz Mode State
  // =========================================================================
  const [quizLineId, setQuizLineId] = useState<string>('');
  const [quizPlyIndex, setQuizPlyIndex] = useState<number>(0);
  const [quizFen, setQuizFen] = useState<string>(INITIAL_CHESS_FEN);
  const [quizLastMoveUci, setQuizLastMoveUci] = useState<string | undefined>(
    undefined
  );
  const [quizStatus, setQuizStatus] = useState<'playing' | 'passed'>('playing');
  const [quizCheckingMove, setQuizCheckingMove] = useState<boolean>(false);
  const [quizHintActive, setQuizHintActive] = useState<boolean>(false);
  const [quizFeedback, setQuizFeedback] = useState<{
    kind: 'info' | 'correct' | 'playable_not_learned' | 'wrong_weak';
    text: string;
  } | null>(null);
  const quizReqSeqRef = useRef<number>(0);

  const triggerFlashSquare = useCallback((sq: string | null) => {
    setFlashSquare(sq);
    if (sq) {
      window.setTimeout(() => {
        setFlashSquare((prev) => (prev === sq ? null : prev));
      }, 650);
    }
  }, []);

  // Derived active line in Learn Mode
  const activeLearnLine = useMemo<ResolvedOpeningLine | null>(() => {
    if (!activeCompiledCourse) return null;
    return (
      activeCompiledCourse.lineById.get(activeLineId) ??
      activeCompiledCourse.lines[0] ??
      null
    );
  }, [activeCompiledCourse, activeLineId]);

  // Derived active line in Quiz Mode
  const activeQuizLine = useMemo<ResolvedOpeningLine | null>(() => {
    if (!activeCompiledCourse) return null;
    return (
      activeCompiledCourse.lineById.get(quizLineId) ??
      activeCompiledCourse.lines[0] ??
      null
    );
  }, [activeCompiledCourse, quizLineId]);

  // Pick a target line passing through `node` (preferring an uncompleted line if available)
  const pickLineForNode = useCallback(
    (
      compiled: CompiledOpeningCourse,
      node: ResolvedOpeningNode,
      preferredLineId?: string
    ): string => {
      if (preferredLineId && node.descendantLineIds.includes(preferredLineId)) {
        return preferredLineId;
      }
      const uncompleted = node.descendantLineIds.find(
        (lid) => !isOpeningLineCompleted(progress, lid)
      );
      return (
        uncompleted ??
        node.descendantLineIds[0] ??
        compiled.lines[0]?.lineId ??
        ''
      );
    },
    [progress]
  );

  // =========================================================================
  // Session Entry Handlers
  // =========================================================================
  const startGuidedLesson = useCallback(
    (courseId: string, lineId?: string) => {
      const compiled =
        compiledCourses.find((cc) => cc.course.id === courseId) ??
        compiledCourses[0];
      if (!compiled) return;
      const targetLineId =
        lineId && compiled.lineById.has(lineId)
          ? lineId
          : compiled.lines.find(
              (l) => !isOpeningLineCompleted(progress, l.lineId)
            )?.lineId ??
            compiled.lines[0]?.lineId ??
            '';

      whatIfReqSeqRef.current++;
      setSelectedCourseId(compiled.course.id);
      setActiveLineId(targetLineId);
      setTreePath([]);
      setSelectedBranchUci(null);
      setLearnNudge(null);
      setPendingExploreMove(null);
      setWhatIfCheckpoint(null);
      setKnownWhatIfDetour(null);
      setWhatIfSandbox(null);
      setFlashSquare(null);
      setScreen('learn');
    },
    [compiledCourses, progress]
  );

  const startQuizForLine = useCallback(
    (courseId: string, lineId: string) => {
      const compiled =
        compiledCourses.find((cc) => cc.course.id === courseId) ??
        compiledCourses[0];
      if (!compiled) return;
      const line = compiled.lineById.get(lineId) ?? compiled.lines[0];
      if (!line) return;

      quizReqSeqRef.current++;
      setSelectedCourseId(compiled.course.id);
      setQuizLineId(line.lineId);
      setQuizPlyIndex(0);
      setQuizFen(INITIAL_CHESS_FEN);
      setQuizLastMoveUci(undefined);
      setQuizStatus('playing');
      setQuizCheckingMove(false);
      setQuizHintActive(false);
      setQuizFeedback(null);
      setFlashSquare(null);
      setScreen('quiz');
    },
    [compiledCourses]
  );

  // =========================================================================
  // Guided Learn Mode Derived Position & Tree Pointers
  // =========================================================================
  const currentLearnNode =
    treePath.length > 0 ? treePath[treePath.length - 1] : null;
  const learnFen = currentLearnNode
    ? currentLearnNode.fenAfter
    : INITIAL_CHESS_FEN;
  const currentChildren: ResolvedOpeningNode[] = useMemo(() => {
    if (!activeCompiledCourse) return [];
    return currentLearnNode
      ? currentLearnNode.children
      : activeCompiledCourse.roots;
  }, [activeCompiledCourse, currentLearnNode]);

  const userColor: PlayerColor =
    activeCompiledCourse?.course.userColor ?? 'black';
  const oppColor: PlayerColor = userColor === 'black' ? 'white' : 'black';
  const userColorLabel =
    userColor === 'black'
      ? isAr
        ? 'الأسود'
        : 'Black'
      : isAr
      ? 'الأبيض'
      : 'White';
  const oppColorLabel =
    oppColor === 'black'
      ? isAr
        ? 'الأسود'
        : 'Black'
      : isAr
      ? 'الأبيض'
      : 'White';
  const moveDot = (c: PlayerColor) => (c === 'white' ? '.' : '...');

  const handleAdoptedCourseCreated = useCallback(
    async (newCourse: OpeningCourse) => {
      const saved = await saveActiveAdoptedCourse(newCourse, {
        previousCourseId: activeAdoptedCourse?.id ?? null,
      });
      whatIfReqSeqRef.current++;
      setActiveAdoptedCourse(saved);
      setProgress(loadOpeningsProgress());
      setIsBuilderModalOpen(false);
      setWhatIfSandbox(null);
      setKnownWhatIfDetour(null);
      setWhatIfCheckpoint(null);
      setTreePath([]);
      setSelectedBranchUci(null);
      setLearnNudge(null);
      setPendingExploreMove(null);
      setSelectedFamilyId(null);
      setSelectedCourseId(saved.id);
      setScreen('catalog');
    },
    [activeAdoptedCourse?.id]
  );

  const handleConfirmRemoveAdopted = useCallback(async () => {
    if (!activeAdoptedCourse) {
      setConfirmRemoveAdopted(false);
      return;
    }
    const removedId = activeAdoptedCourse.id;
    await clearActiveAdoptedCourse({ courseIdToClear: removedId });
    setActiveAdoptedCourse(null);
    setProgress(loadOpeningsProgress());
    setConfirmRemoveAdopted(false);
    if (selectedCourseId === removedId) {
      setSelectedCourseId(null);
      setScreen('catalog');
    }
  }, [activeAdoptedCourse, selectedCourseId]);

  const internalBackDepth =
    (selectedFamilyId ? 1 : 0) +
    (selectedCourseId ? 1 : 0) +
    (screen !== 'catalog' ? 1 : 0) +
    (isBuilderModalOpen ? 1 : 0) +
    (confirmRemoveAdopted ? 1 : 0);

  const handleInternalBack = useCallback((): boolean => {
    if (isBuilderModalOpen) {
      setIsBuilderModalOpen(false);
      return true;
    }
    if (confirmRemoveAdopted) {
      setConfirmRemoveAdopted(false);
      return true;
    }
    if (screen === 'learn') {
      whatIfReqSeqRef.current++;
      setScreen('catalog');
      return true;
    }
    if (screen === 'quiz') {
      quizReqSeqRef.current++;
      setScreen('catalog');
      return true;
    }
    if (selectedCourseId !== null) {
      setSelectedCourseId(null);
      return true;
    }
    if (selectedFamilyId !== null) {
      setSelectedFamilyId(null);
      return true;
    }
    return false;
  }, [
    isBuilderModalOpen,
    confirmRemoveAdopted,
    screen,
    selectedCourseId,
    selectedFamilyId,
  ]);

  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(handleInternalBack, internalBackDepth);
  }, [onRegisterBackHandler, handleInternalBack, internalBackDepth]);

  useEffect(() => {
    if (!onRegisterBackHandler) return;
    return () => {
      onRegisterBackHandler(null, 0);
    };
  }, [onRegisterBackHandler]);

  const learnSideToMove: PlayerColor = useMemo(() => {
    const turnPart = learnFen.split(' ')[1];
    return turnPart === 'b' ? 'black' : 'white';
  }, [learnFen]);

  const isUsersTurnInLearn = learnSideToMove === userColor;
  const isLineFinishedInLearn =
    !whatIfSandbox && treePath.length > 0 && currentChildren.length === 0;

  const isAwaitingBranchChoice =
    !whatIfSandbox &&
    isUsersTurnInLearn &&
    currentChildren.length > 1 &&
    selectedBranchUci === null;

  // Derived Sandbox pointers when inside free multi-move What-If exploration
  const lastSandboxStep =
    whatIfSandbox && whatIfSandbox.steps.length > 0
      ? whatIfSandbox.steps[whatIfSandbox.steps.length - 1]
      : null;

  const sandboxBaseFen = useMemo(() => {
    if (!whatIfSandbox) return learnFen;
    return whatIfSandbox.baseTreePath.length > 0
      ? whatIfSandbox.baseTreePath[whatIfSandbox.baseTreePath.length - 1]
          .fenAfter
      : INITIAL_CHESS_FEN;
  }, [whatIfSandbox, learnFen]);

  const sandboxCurrentFen = lastSandboxStep
    ? lastSandboxStep.fenAfter
    : sandboxBaseFen;

  const sandboxSideToMove: PlayerColor = useMemo(() => {
    const turnPart = sandboxCurrentFen.split(' ')[1];
    return turnPart === 'b' ? 'black' : 'white';
  }, [sandboxCurrentFen]);

  // Resolve the active target child node on the user's turn (single child or selected branch choice)
  const targetUserNextNode: ResolvedOpeningNode | null = useMemo(() => {
    if (!isUsersTurnInLearn || currentChildren.length === 0) return null;
    if (currentChildren.length === 1) return currentChildren[0];
    if (selectedBranchUci) {
      return (
        currentChildren.find((c) => c.uci === selectedBranchUci) ?? null
      );
    }
    return null;
  }, [isUsersTurnInLearn, currentChildren, selectedBranchUci]);

  // Resolve opponent's next scheduled move along `activeLearnLine` (played when user clicks Next)
  const scheduledOpponentNextNode: ResolvedOpeningNode | null = useMemo(() => {
    if (isUsersTurnInLearn || currentChildren.length === 0) return null;
    if (activeLearnLine) {
      const fromLine = currentChildren.find((c) =>
        c.descendantLineIds.includes(activeLearnLine.lineId)
      );
      if (fromLine) return fromLine;
    }
    return currentChildren[0] ?? null;
  }, [isUsersTurnInLearn, currentChildren, activeLearnLine]);

  // =========================================================================
  // Guided Learn Mode Actions (Next, Back, Branch Select, User Move, Auto What-If)
  // =========================================================================
  const handleSelectBranchOption = useCallback(
    (optionNode: ResolvedOpeningNode) => {
      if (!activeCompiledCourse) return;
      setSelectedBranchUci(optionNode.uci);
      setActiveLineId(
        pickLineForNode(activeCompiledCourse, optionNode, activeLineId)
      );
      setLearnNudge(null);
      setPendingExploreMove(null);
    },
    [activeCompiledCourse, pickLineForNode, activeLineId]
  );

  const advanceToNodeInLearn = useCallback(
    (nextNode: ResolvedOpeningNode, opts?: { skipSound?: boolean }) => {
      if (!opts?.skipSound) {
        playChessMoveSound({ san: nextNode.san });
      }
      setTreePath((prev) => [...prev, nextNode]);
      setSelectedBranchUci(null);
      setLearnNudge(null);
      setPendingExploreMove(null);
    },
    []
  );

  const handleReturnFromWhatIf = useCallback(() => {
    whatIfReqSeqRef.current++;
    setWhatIfSandbox(null);
    setKnownWhatIfDetour(null);
    setLearnNudge(null);
    setPendingExploreMove(null);
    if (whatIfCheckpoint) {
      setTreePath(whatIfCheckpoint.treePath);
      setActiveLineId(whatIfCheckpoint.activeLineId);
      setSelectedBranchUci(whatIfCheckpoint.selectedBranchUci);
      setWhatIfCheckpoint(null);
    }
  }, [whatIfCheckpoint]);

  /**
   * Auto What-If Mode trigger for an opponent (White) move — works both from the Opening Tree
   * and at ANY ply inside an active What-If Sandbox variation!
   */
  const triggerAutoWhatIf = useCallback(
    (
      basePath: ResolvedOpeningNode[],
      priorSandboxSteps: WhatIfStep[],
      fenBeforeOpponent: string,
      oppUci: string,
      oppSan: string
    ) => {
      if (!activeCompiledCourse) return;

      // Save checkpoint once at the start of a What-If detour so user can always jump back
      if (!whatIfCheckpoint) {
        setWhatIfCheckpoint({
          treePath,
          activeLineId,
          selectedBranchUci,
        });
      }

      setLearnNudge(null);
      setPendingExploreMove(null);

      // CASE 1: Directly on the Opening Tree (no prior off-tree sandbox steps) -> check if move is in opening data!
      if (priorSandboxSteps.length === 0) {
        const parentNode =
          basePath.length > 0 ? basePath[basePath.length - 1] : null;
        const availableChildren = parentNode
          ? parentNode.children
          : activeCompiledCourse.roots;
        const matchedTreeNode = lookupTreeReplyMove(availableChildren, oppUci);

        if (matchedTreeNode) {
          whatIfReqSeqRef.current++;
          setWhatIfSandbox(null);
          setTreePath([...basePath, matchedTreeNode]);
          setSelectedBranchUci(null);
          setActiveLineId(
            pickLineForNode(activeCompiledCourse, matchedTreeNode, activeLineId)
          );
          setKnownWhatIfDetour({
            whiteSan: matchedTreeNode.san,
            ply: matchedTreeNode.ply,
          });
          return;
        }
      }

      // CASE 2: Off-tree opponent move -> apply immediately and ask Offline Stockfish!
      let fenAfterOpponent = fenBeforeOpponent;
      let resolvedSan = oppSan;
      try {
        const chess = new Chess(fenBeforeOpponent);
        const moved = chess.move({
          from: oppUci.slice(0, 2) as Square,
          to: oppUci.slice(2, 4) as Square,
          promotion: oppUci.length >= 5 ? oppUci[4] : undefined,
        });
        if (!moved) return;
        fenAfterOpponent = chess.fen();
        resolvedSan = moved.san;
      } catch {
        return;
      }

      const ply = basePath.length + priorSandboxSteps.length + 1;
      const moveNumber = Math.ceil(ply / 2);
      const oppColor: PlayerColor = userColor === 'black' ? 'white' : 'black';

      const newOppStep: WhatIfStep = {
        ply,
        moveNumber,
        color: oppColor,
        uci: oppUci.trim().toLowerCase(),
        san: resolvedSan,
        fenBefore: fenBeforeOpponent,
        fenAfter: fenAfterOpponent,
        autoPlayedByEngine: false,
      };

      const nextSteps = [...priorSandboxSteps, newOppStep];
      const reqId = ++whatIfReqSeqRef.current;
      setKnownWhatIfDetour(null);
      setWhatIfSandbox({
        baseTreePath: basePath,
        steps: nextSteps,
        loadingKind: 'asking_stockfish',
      });

      void evaluateOffTreeWhatIfMove({
        fenBefore: fenBeforeOpponent,
        fenAfter: fenAfterOpponent,
        moveUci: newOppStep.uci,
        moveSan: resolvedSan,
        ply,
        moveNumber,
        userColor,
        language,
      }).then((result) => {
        if (reqId !== whatIfReqSeqRef.current) return;
        let isGameOver = false;
        try {
          const checkEnd = new Chess(fenAfterOpponent);
          isGameOver = checkEnd.isGameOver() || checkEnd.moves().length === 0;
        } catch {
          // ignore
        }

        const analysis: WhatIfStepAnalysis = {
          highlightKind: result.verdict === 'weak' ? 'opponent_weak' : 'normal',
          explanation: result.explanation,
          evalText: result.evalText,
          cpAfterWhite: result.cpAfterWhite,
          mateAfterWhite: result.mateAfterWhite,
          suggestedUserMoveUci: isGameOver ? '' : result.bestReplyUci,
          suggestedUserMoveSan: isGameOver ? '' : result.bestReplySan,
          isGameOver,
          isFallbackEngine: result.isFallbackEngine,
        };

        setWhatIfSandbox({
          baseTreePath: basePath,
          steps: [...priorSandboxSteps, { ...newOppStep, analysis }],
          loadingKind: null,
        });
      });
    },
    [
      activeCompiledCourse,
      whatIfCheckpoint,
      treePath,
      activeLineId,
      selectedBranchUci,
      pickLineForNode,
      userColor,
      language,
    ]
  );

  /**
   * Free multi-move What-If continuation after the user (Black) plays ANY legal move
   * (either Stockfish's suggested move or any custom move they want to explore!).
   * Shows "جارٍ تفكير المحرك...", auto-plays Stockfish's best White reply, and renders the new eval + blue arrow.
   */
  const runUserSandboxContinuation = useCallback(
    (params: {
      basePath: ResolvedOpeningNode[];
      priorSteps: WhatIfStep[];
      fenBeforeUser: string;
      userUci: string;
      userSan?: string;
      prevAnalysis?: WhatIfStepAnalysis;
      playUserSound?: boolean;
    }) => {
      const {
        basePath,
        priorSteps,
        fenBeforeUser,
        userUci,
        userSan,
        prevAnalysis,
        playUserSound = false,
      } = params;

      if (!whatIfCheckpoint) {
        setWhatIfCheckpoint({
          treePath,
          activeLineId,
          selectedBranchUci,
        });
      }

      let fenAfterUser = fenBeforeUser;
      let resolvedUserSan = userSan || userUci;
      const normUserUci = userUci.trim().toLowerCase();
      try {
        const chess = new Chess(fenBeforeUser);
        const mv = chess.move({
          from: normUserUci.slice(0, 2) as Square,
          to: normUserUci.slice(2, 4) as Square,
          promotion: normUserUci.length >= 5 ? normUserUci[4] : undefined,
        });
        if (!mv) return;
        fenAfterUser = chess.fen();
        resolvedUserSan = mv.san;
        if (playUserSound) {
          playChessMoveSound({
            san: mv.san,
            isCapture: Boolean(mv.captured),
            isCastle: mv.flags.includes('k') || mv.flags.includes('q'),
            isCheck: chess.inCheck(),
            isGameOver: chess.isGameOver(),
          });
        }
      } catch {
        return;
      }

      const userPly = basePath.length + priorSteps.length + 1;
      const userStep: WhatIfStep = {
        ply: userPly,
        moveNumber: Math.ceil(userPly / 2),
        color: userColor,
        uci: normUserUci,
        san: resolvedUserSan,
        fenBefore: fenBeforeUser,
        fenAfter: fenAfterUser,
        autoPlayedByEngine: false,
      };

      const stepsWithUser = [...priorSteps, userStep];
      const reqId = ++whatIfReqSeqRef.current;
      setLearnNudge(null);
      setPendingExploreMove(null);
      setKnownWhatIfDetour(null);
      setWhatIfSandbox({
        baseTreePath: basePath,
        steps: stepsWithUser,
        loadingKind: 'engine_thinking',
      });

      void continueWhatIfAfterUserMove({
        fenBeforeUser,
        fenAfterUser,
        userMoveUci: normUserUci,
        userMoveSan: resolvedUserSan,
        userPly,
        userColor,
        language,
        knownCpBeforeWhite: prevAnalysis?.cpAfterWhite,
        knownMateBeforeWhite: prevAnalysis?.mateAfterWhite,
        knownBestUserMoveUci: prevAnalysis?.suggestedUserMoveUci,
      }).then((res) => {
        if (reqId !== whatIfReqSeqRef.current) return;

        // Evaluate Black's move & prepare White's reply in the background — DO NOT play White automatically!
        // Board stays on Black's move until the user clicks "Next" or drags a White piece manually.
        const userStepAnalysis: WhatIfStepAnalysis = {
          highlightKind: res.userMoveWasMistake ? 'user_mistake' : 'normal',
          explanation: res.afterUserMoveExplanation,
          evalText: res.evalAfterUserText,
          cpAfterWhite: res.cpAfterWhite,
          mateAfterWhite: res.mateAfterWhite,
          suggestedUserMoveUci: '',
          suggestedUserMoveSan: '',
          isGameOver: res.opponentReply === null && res.isGameOver,
          isFallbackEngine: res.isFallbackEngine,
        };

        let preparedOppStep: WhatIfStep | null = null;
        if (res.opponentReply) {
          const oppPly = userPly + 1;
          const oppColor: PlayerColor =
            userColor === 'black' ? 'white' : 'black';
          preparedOppStep = {
            ply: oppPly,
            moveNumber: Math.ceil(oppPly / 2),
            color: oppColor,
            uci: res.opponentReply.uci,
            san: res.opponentReply.san,
            fenBefore: res.opponentReply.fenBefore,
            fenAfter: res.opponentReply.fenAfter,
            autoPlayedByEngine: true,
            analysis: {
              highlightKind: 'normal',
              explanation: res.afterOpponentReplyExplanation,
              evalText: res.evalText,
              cpAfterWhite: res.cpAfterWhite,
              mateAfterWhite: res.mateAfterWhite,
              suggestedUserMoveUci: res.suggestedUserMoveUci,
              suggestedUserMoveSan: res.suggestedUserMoveSan,
              isGameOver: res.isGameOver,
              isFallbackEngine: res.isFallbackEngine,
            },
          };
        }

        setWhatIfSandbox({
          baseTreePath: basePath,
          steps: [
            ...priorSteps,
            {
              ...userStep,
              analysis: userStepAnalysis,
              preparedOpponentStep: preparedOppStep,
            },
          ],
          loadingKind: null,
        });
      });
    },
    [
      whatIfCheckpoint,
      treePath,
      activeLineId,
      selectedBranchUci,
      userColor,
      language,
    ]
  );

  /**
   * Executes Stockfish's White reply ONLY when the user explicitly clicks "تقدم / تكملة" (Next).
   * Plays immediately with zero wait if Stockfish already prepared it right after Black's move!
   */
  const runEngineOpponentMoveInSandbox = useCallback(() => {
    if (!whatIfSandbox || whatIfSandbox.loadingKind !== null) return;
    if (sandboxSideToMove === userColor) return;

    const basePath = whatIfSandbox.baseTreePath;
    const priorSteps = whatIfSandbox.steps;
    const prevStep =
      priorSteps.length > 0 ? priorSteps[priorSteps.length - 1] : null;

    // Fast path: execute pre-computed opponent reply immediately!
    if (prevStep?.preparedOpponentStep) {
      const prepared = prevStep.preparedOpponentStep;
      playChessMoveSound({ san: prepared.san });
      setWhatIfSandbox({
        baseTreePath: basePath,
        steps: [...priorSteps, prepared],
        loadingKind: null,
      });
      return;
    }

    // Fallback: compute on demand if not pre-computed
    const reqId = ++whatIfReqSeqRef.current;
    const currentPly = basePath.length + priorSteps.length;

    setWhatIfSandbox({
      ...whatIfSandbox,
      loadingKind: 'engine_thinking',
    });

    void continueWhatIfAfterUserMove({
      fenAfterUser: sandboxCurrentFen,
      userPly: currentPly,
      userColor,
      language,
      knownCpBeforeWhite: prevStep?.analysis?.cpAfterWhite,
      knownMateBeforeWhite: prevStep?.analysis?.mateAfterWhite,
    }).then((res) => {
      if (reqId !== whatIfReqSeqRef.current) return;
      if (!res.opponentReply) {
        setWhatIfSandbox((prev) =>
          prev ? { ...prev, loadingKind: null } : null
        );
        return;
      }

      playChessMoveSound({ san: res.opponentReply.san });
      const oppPly = currentPly + 1;
      const oppColor: PlayerColor = userColor === 'black' ? 'white' : 'black';
      const oppStep: WhatIfStep = {
        ply: oppPly,
        moveNumber: Math.ceil(oppPly / 2),
        color: oppColor,
        uci: res.opponentReply.uci,
        san: res.opponentReply.san,
        fenBefore: res.opponentReply.fenBefore,
        fenAfter: res.opponentReply.fenAfter,
        autoPlayedByEngine: true,
        analysis: {
          highlightKind: 'normal',
          explanation: res.afterOpponentReplyExplanation,
          evalText: res.evalText,
          cpAfterWhite: res.cpAfterWhite,
          mateAfterWhite: res.mateAfterWhite,
          suggestedUserMoveUci: res.suggestedUserMoveUci,
          suggestedUserMoveSan: res.suggestedUserMoveSan,
          isGameOver: res.isGameOver,
          isFallbackEngine: res.isFallbackEngine,
        },
      };

      setWhatIfSandbox({
        baseTreePath: basePath,
        steps: [...priorSteps, oppStep],
        loadingKind: null,
      });
    });
  }, [whatIfSandbox, sandboxSideToMove, userColor, sandboxCurrentFen, language]);

  const handlePlaySuggestedSandboxReply = useCallback(() => {
    if (!whatIfSandbox || whatIfSandbox.loadingKind !== null) return;
    if (sandboxSideToMove !== userColor) return;
    const suggestedUci = lastSandboxStep?.analysis?.suggestedUserMoveUci;
    const suggestedSan = lastSandboxStep?.analysis?.suggestedUserMoveSan;
    if (!suggestedUci) return;

    runUserSandboxContinuation({
      basePath: whatIfSandbox.baseTreePath,
      priorSteps: whatIfSandbox.steps,
      fenBeforeUser: sandboxCurrentFen,
      userUci: suggestedUci,
      userSan: suggestedSan,
      prevAnalysis: lastSandboxStep?.analysis,
      playUserSound: true,
    });
  }, [
    whatIfSandbox,
    sandboxSideToMove,
    userColor,
    lastSandboxStep,
    sandboxCurrentFen,
    runUserSandboxContinuation,
  ]);

  const handleLearnNextClick = useCallback(() => {
    // Inside interactive What-If Sandbox: Next plays the suggested Black move OR asks Stockfish for White's move!
    if (whatIfSandbox) {
      if (whatIfSandbox.loadingKind !== null) return;
      if (lastSandboxStep?.analysis?.isGameOver) return;
      if (sandboxSideToMove === userColor) {
        handlePlaySuggestedSandboxReply();
      } else {
        runEngineOpponentMoveInSandbox();
      }
      return;
    }

    if (isLineFinishedInLearn || isAwaitingBranchChoice) {
      return;
    }
    if (!isUsersTurnInLearn && scheduledOpponentNextNode) {
      advanceToNodeInLearn(scheduledOpponentNextNode);
      return;
    }
    if (isUsersTurnInLearn && targetUserNextNode) {
      advanceToNodeInLearn(targetUserNextNode);
    }
  }, [
    whatIfSandbox,
    lastSandboxStep,
    sandboxSideToMove,
    userColor,
    handlePlaySuggestedSandboxReply,
    runEngineOpponentMoveInSandbox,
    isLineFinishedInLearn,
    isAwaitingBranchChoice,
    isUsersTurnInLearn,
    scheduledOpponentNextNode,
    targetUserNextNode,
    advanceToNodeInLearn,
  ]);

  const handleLearnBackClick = useCallback(() => {
    // Inside interactive What-If Sandbox: step back 1 single ply inside the variation!
    if (whatIfSandbox) {
      whatIfReqSeqRef.current++;
      if (whatIfSandbox.steps.length > 1) {
        const nextSteps = whatIfSandbox.steps.slice(0, -1);
        setWhatIfSandbox({
          ...whatIfSandbox,
          steps: nextSteps,
          loadingKind: null,
        });
        playChessMoveSound({
          san: nextSteps[nextSteps.length - 1]?.san || '',
        });
        return;
      }

      // Popping the very first What-If step exits sandbox back to baseTreePath
      const basePath = whatIfSandbox.baseTreePath;
      setWhatIfSandbox(null);
      setTreePath(basePath);
      setSelectedBranchUci(null);
      setLearnNudge(null);
      setPendingExploreMove(null);
      if (
        !knownWhatIfDetour &&
        whatIfCheckpoint &&
        whatIfCheckpoint.treePath.length === basePath.length
      ) {
        setWhatIfCheckpoint(null);
      }
      playChessMoveSound({ san: basePath[basePath.length - 1]?.san || '' });
      return;
    }

    if (selectedBranchUci !== null && currentChildren.length > 1) {
      setSelectedBranchUci(null);
      setLearnNudge(null);
      setPendingExploreMove(null);
      return;
    }
    if (treePath.length === 0) return;
    const nextPath = treePath.slice(0, -1);
    setTreePath(nextPath);
    setSelectedBranchUci(null);
    setLearnNudge(null);
    setPendingExploreMove(null);
    if (knownWhatIfDetour && nextPath.length < knownWhatIfDetour.ply) {
      setKnownWhatIfDetour(null);
      setWhatIfCheckpoint(null);
    }
    playChessMoveSound({ san: nextPath[nextPath.length - 1]?.san || '' });
  }, [
    whatIfSandbox,
    knownWhatIfDetour,
    whatIfCheckpoint,
    selectedBranchUci,
    currentChildren.length,
    treePath,
  ]);

  // Main `onMove` handler for Guided Learn Mode + Free What-If Sandbox
  const handleLearnBoardMove = useCallback(
    (uci: string, san: string) => {
      if (!activeCompiledCourse) return;

      // 1. Inside interactive Stockfish What-If Sandbox -> allow unlimited free moves!
      if (whatIfSandbox) {
        if (whatIfSandbox.loadingKind !== null) return;
        if (sandboxSideToMove === userColor) {
          // User (Black) played either Stockfish's suggested move OR any other legal move -> continue line!
          runUserSandboxContinuation({
            basePath: whatIfSandbox.baseTreePath,
            priorSteps: whatIfSandbox.steps,
            fenBeforeUser: sandboxCurrentFen,
            userUci: uci,
            userSan: san,
            prevAnalysis: lastSandboxStep?.analysis,
            playUserSound: false, // ChessBoard already played the move sound
          });
        } else {
          // User moved a White piece directly on White's turn inside What-If (e.g., after stepping Back 1 ply)
          triggerAutoWhatIf(
            whatIfSandbox.baseTreePath,
            whatIfSandbox.steps,
            sandboxCurrentFen,
            uci,
            san
          );
        }
        return;
      }

      // 2. On Opening Tree: White's (opponent's) turn -> moving ANY White piece triggers Auto What-If!
      if (!isUsersTurnInLearn) {
        triggerAutoWhatIf(treePath, [], learnFen, uci, san);
        return;
      }

      // 3. On Opening Tree: Black's (user's) turn
      // First check if move matches the guided target or any valid branch in the opening data
      const matchedTreeReply = lookupTreeReplyMove(currentChildren, uci);
      if (matchedTreeReply) {
        if (
          isAwaitingBranchChoice ||
          !targetUserNextNode ||
          matchedTreeReply.uci.toLowerCase() !==
            targetUserNextNode.uci.toLowerCase()
        ) {
          setActiveLineId(
            pickLineForNode(
              activeCompiledCourse,
              matchedTreeReply,
              activeLineId
            )
          );
        }
        triggerChessHaptic('success');
        advanceToNodeInLearn(matchedTreeReply, { skipSound: true });
        return;
      }

      // Legal Black move is NOT in the opening data:
      // If What-If Mode is ALREADY active (e.g., inside a known in-data What-If detour), allow exploring ANY legal Black move immediately!
      if (knownWhatIfDetour || whatIfCheckpoint) {
        runUserSandboxContinuation({
          basePath: treePath,
          priorSteps: [],
          fenBeforeUser: learnFen,
          userUci: uci,
          userSan: san,
          playUserSound: false,
        });
        return;
      }

      // Otherwise (normal Guided Learn Mode): protect the lesson with a nudge + 1-click "Explore in What-If" option
      triggerFlashSquare(uci.slice(2, 4));
      setPendingExploreMove({ uci, san });
      if (isAwaitingBranchChoice) {
        setLearnNudge(
          isAr
            ? `اختر إحدى النقلات الـ (${currentChildren.length}) المتاحة من البطاقات، أو استكشف ${san} بحرية في وضع «ماذا لو؟».`
            : `Choose one of the (${currentChildren.length}) available options from the cards, or explore ${san} freely in What-If Mode.`
        );
      } else if (targetUserNextNode) {
        setLearnNudge(
          isAr
            ? `في هذا الدرس نلعب ${targetUserNextNode.san} — اتبع السهم الأخضر، أو جرّب ${san} بحرية في وضع «ماذا لو؟».`
            : `In this lesson we play ${targetUserNextNode.san} — follow the green arrow, or explore ${san} freely in What-If Mode.`
        );
      }
    },
    [
      activeCompiledCourse,
      whatIfSandbox,
      sandboxSideToMove,
      userColor,
      runUserSandboxContinuation,
      sandboxCurrentFen,
      lastSandboxStep,
      triggerAutoWhatIf,
      isUsersTurnInLearn,
      treePath,
      learnFen,
      currentChildren,
      isAwaitingBranchChoice,
      targetUserNextNode,
      pickLineForNode,
      activeLineId,
      advanceToNodeInLearn,
      knownWhatIfDetour,
      whatIfCheckpoint,
      triggerFlashSquare,
      isAr,
    ]
  );

  // Compute arrows and square highlights for Guided Learn Mode + What-If Sandbox
  const {
    learnArrows,
    learnHighlights,
    displayedLearnFen,
    displayedLearnLastUci,
  } = useMemo(() => {
    if (whatIfSandbox) {
      const arrows: BoardArrow[] = [];
      const suggestedUci = lastSandboxStep?.analysis?.suggestedUserMoveUci;
      if (
        whatIfSandbox.loadingKind === null &&
        sandboxSideToMove === userColor &&
        suggestedUci &&
        suggestedUci.length >= 4
      ) {
        arrows.push({
          from: suggestedUci.slice(0, 2),
          to: suggestedUci.slice(2, 4),
          color:
            lastSandboxStep?.analysis?.highlightKind === 'opponent_weak'
              ? 'red'
              : 'blue',
          rank: 1,
        });
      }
      return {
        learnArrows: arrows,
        learnHighlights: [] as string[],
        displayedLearnFen: sandboxCurrentFen,
        displayedLearnLastUci:
          lastSandboxStep?.uci ??
          whatIfSandbox.baseTreePath[whatIfSandbox.baseTreePath.length - 1]
            ?.uci,
      };
    }

    const arrows: BoardArrow[] = [];
    const highlights: string[] = [];

    if (isAwaitingBranchChoice) {
      currentChildren.forEach((child, idx) => {
        arrows.push({
          from: child.from,
          to: child.to,
          color: BRANCH_ARROW_COLORS[idx % BRANCH_ARROW_COLORS.length],
          rank: Math.min(3, idx + 1) as 1 | 2 | 3,
        });
      });
    } else if (targetUserNextNode) {
      arrows.push({
        from: targetUserNextNode.from,
        to: targetUserNextNode.to,
        color: 'green',
        rank: 1,
      });
      highlights.push(targetUserNextNode.from, targetUserNextNode.to);
    }

    return {
      learnArrows: arrows,
      learnHighlights: highlights,
      displayedLearnFen: learnFen,
      displayedLearnLastUci: currentLearnNode?.uci,
    };
  }, [
    whatIfSandbox,
    lastSandboxStep,
    sandboxSideToMove,
    userColor,
    sandboxCurrentFen,
    isAwaitingBranchChoice,
    currentChildren,
    targetUserNextNode,
    learnFen,
    currentLearnNode,
  ]);

  // Previous-ply opponent FEN so user can grab ANY White piece at ANY moment (even deep inside What-If Sandbox!)
  const allowOpponentWhatIfFen = useMemo(() => {
    if (screen !== 'learn') return undefined;
    if (whatIfSandbox) {
      if (whatIfSandbox.loadingKind !== null) return undefined;
      if (
        sandboxSideToMove === userColor &&
        lastSandboxStep &&
        lastSandboxStep.color !== userColor
      ) {
        return lastSandboxStep.fenBefore;
      }
      return undefined;
    }
    if (!isUsersTurnInLearn || !currentLearnNode) return undefined;
    if (currentLearnNode.color !== userColor) {
      return currentLearnNode.fenBefore;
    }
    return undefined;
  }, [
    screen,
    whatIfSandbox,
    sandboxSideToMove,
    userColor,
    lastSandboxStep,
    isUsersTurnInLearn,
    currentLearnNode,
  ]);

  // Combined FEN & SAN move history for the persistent Current Opening & Position Shape Card (Learn + What-If)
  const { activeLearnFenHistory, activeLearnSanHistory } = useMemo(() => {
    if (whatIfSandbox) {
      const fenHistory = [
        ...whatIfSandbox.baseTreePath.map((n) => n.fenAfter),
        ...whatIfSandbox.steps.map((s) => s.fenAfter),
      ];
      const sanHistory = [
        ...whatIfSandbox.baseTreePath.map((n) => n.san),
        ...whatIfSandbox.steps.map((s) => s.san),
      ];
      return {
        activeLearnFenHistory: fenHistory,
        activeLearnSanHistory: sanHistory,
      };
    }
    return {
      activeLearnFenHistory: treePath.map((n) => n.fenAfter),
      activeLearnSanHistory: treePath.map((n) => n.san),
    };
  }, [whatIfSandbox, treePath]);

  // Eligibility for suggesting "اعتماد هذا التفريع للتعلم" inside What-If Mode (>= 3 full moves & different variation)
  const adoptEligibility = useMemo(() => {
    if (screen !== 'learn' || !activeCompiledCourse) {
      return null;
    }
    return evaluateAdoptVariationEligibility({
      courseId: activeCompiledCourse.course.id,
      courseTitle: activeCompiledCourse.course.title,
      courseEco: activeCompiledCourse.course.eco,
      courseCanonicalId: activeCompiledCourse.course.canonicalOpeningId,
      isWhatIfMode: Boolean(whatIfSandbox) || Boolean(knownWhatIfDetour),
      sanHistory: activeLearnSanHistory,
      fenHistory: activeLearnFenHistory,
      currentFen: displayedLearnFen,
    });
  }, [
    screen,
    activeCompiledCourse,
    whatIfSandbox,
    knownWhatIfDetour,
    activeLearnSanHistory,
    activeLearnFenHistory,
    displayedLearnFen,
  ]);

  // =========================================================================
  // Automatic Quiz Mode Engine Loop & Move Validation
  // =========================================================================
  const expectedQuizNode: ResolvedOpeningNode | null = useMemo(() => {
    if (screen !== 'quiz' || !activeQuizLine || quizStatus !== 'playing') {
      return null;
    }
    return activeQuizLine.nodesPath[quizPlyIndex] ?? null;
  }, [screen, activeQuizLine, quizStatus, quizPlyIndex]);

  // Auto-play opponent's (White's) moves in Quiz Mode
  useEffect(() => {
    if (screen !== 'quiz' || quizStatus !== 'playing' || !expectedQuizNode) {
      return;
    }
    if (expectedQuizNode.color === userColor) {
      return;
    }
    const timer = window.setTimeout(() => {
      playChessMoveSound({ san: expectedQuizNode.san });
      setQuizFen(expectedQuizNode.fenAfter);
      setQuizLastMoveUci(expectedQuizNode.uci);
      setQuizPlyIndex((idx) => idx + 1);
    }, 380);

    return () => window.clearTimeout(timer);
  }, [screen, quizStatus, expectedQuizNode, userColor]);

  const handleQuizBoardMove = useCallback(
    (playedUci: string, playedSan: string) => {
      if (
        !activeCompiledCourse ||
        !activeQuizLine ||
        quizStatus !== 'playing' ||
        quizCheckingMove ||
        !expectedQuizNode
      ) {
        return;
      }
      if (expectedQuizNode.color !== userColor) {
        return;
      }

      const normalizedPlayed = playedUci.trim().toLowerCase();

      // Exact match!
      if (normalizedPlayed === expectedQuizNode.uci.toLowerCase()) {
        setQuizFen(expectedQuizNode.fenAfter);
        setQuizLastMoveUci(normalizedPlayed);
        setQuizHintActive(false);
        triggerChessHaptic('success');

        const nextPly = quizPlyIndex + 1;
        if (nextPly >= activeQuizLine.nodesPath.length) {
          setQuizStatus('passed');
          setQuizPlyIndex(nextPly);
          setQuizFeedback({
            kind: 'correct',
            text: isAr
              ? 'ممتاز! أجبت على كل نقلات اللاين بنجاح.'
              : 'Awesome! You nailed every move in this line.',
          });
          playBatchCompleteChime();
          const updated = markOpeningLineCompleted(
            activeCompiledCourse.course.id,
            activeQuizLine.lineId
          );
          setProgress(updated);
        } else {
          setQuizPlyIndex(nextPly);
          setQuizFeedback({
            kind: 'correct',
            text: isAr
              ? `أحسنت! ${expectedQuizNode.san} نقلة صحيحة ✓`
              : `Great! ${expectedQuizNode.san} is correct ✓`,
          });
        }
        return;
      }

      // Unexpected move -> temporarily show it, evaluate smartly, then revert!
      let tempFenAfter = expectedQuizNode.fenBefore;
      try {
        const temp = new Chess(expectedQuizNode.fenBefore);
        const mv = temp.move({
          from: normalizedPlayed.slice(0, 2) as Square,
          to: normalizedPlayed.slice(2, 4) as Square,
          promotion:
            normalizedPlayed.length >= 5 ? normalizedPlayed[4] : undefined,
        });
        if (mv) tempFenAfter = temp.fen();
      } catch {
        return;
      }

      setQuizFen(tempFenAfter);
      setQuizLastMoveUci(normalizedPlayed);
      setQuizCheckingMove(true);

      const parentNode =
        quizPlyIndex > 0 ? activeQuizLine.nodesPath[quizPlyIndex - 1] : null;
      const siblingNodes = parentNode
        ? parentNode.children
        : activeCompiledCourse.roots;
      const prefixSanBeforeMove = activeQuizLine.nodesPath
        .slice(0, quizPlyIndex)
        .map((n) => n.san);

      const reqId = ++quizReqSeqRef.current;

      void classifyQuizUserMistake({
        expectedNode: expectedQuizNode,
        siblingNodes,
        prefixSanBeforeMove,
        playedUci: normalizedPlayed,
        playedSan,
        userColor,
        language,
      }).then((assessment: QuizMistakeAssessment) => {
        if (reqId !== quizReqSeqRef.current) return;

        // Brief visual beat so the user clearly sees their move get reverted
        window.setTimeout(() => {
          if (reqId !== quizReqSeqRef.current) return;
          setQuizFen(expectedQuizNode.fenBefore);
          setQuizLastMoveUci(
            quizPlyIndex > 0
              ? activeQuizLine.nodesPath[quizPlyIndex - 1].uci
              : undefined
          );
          setQuizCheckingMove(false);
          setQuizFeedback({
            kind: assessment.kind,
            text: assessment.message,
          });
          if (assessment.kind === 'wrong_weak') {
            triggerFlashSquare(normalizedPlayed.slice(2, 4));
          }
        }, 280);
      });
    },
    [
      activeCompiledCourse,
      activeQuizLine,
      quizStatus,
      quizCheckingMove,
      expectedQuizNode,
      userColor,
      quizPlyIndex,
      isAr,
      language,
      triggerFlashSquare,
    ]
  );

  const quizHighlightSquares = useMemo(() => {
    if (
      screen !== 'quiz' ||
      !quizHintActive ||
      !expectedQuizNode ||
      expectedQuizNode.color !== userColor
    ) {
      return [];
    }
    // Hint highlights ONLY the piece's starting square (never reveals destination!)
    return [expectedQuizNode.from];
  }, [screen, quizHintActive, expectedQuizNode, userColor]);

  // =========================================================================
  // RENDER 1: CATALOG & LINES SELECTION SCREEN (3-Level Hierarchy)
  // =========================================================================
  if (screen === 'catalog' || !activeCompiledCourse) {
    const viewingCourse = selectedCourseId ? activeCompiledCourse : null;
    const familiesInActiveGroup = getFamiliesForSideAndGroup(
      selectedSide,
      selectedFirstMoveGroup
    );
    const activeGroupMeta =
      OPENING_FIRST_MOVE_GROUPS.find((g) => g.id === selectedFirstMoveGroup) ??
      OPENING_FIRST_MOVE_GROUPS[0];
    const activeGroupCopy = activeGroupMeta[selectedSide];

    const resolveFamilyVariations = (variationIds: readonly string[]) =>
      variationIds
        .map((vid) => compiledById.get(vid))
        .filter((cc): cc is CompiledOpeningCourse => Boolean(cc));

    const visibleFamilies = familiesInActiveGroup
      .map((family) => {
        const allVariations = resolveFamilyVariations(family.variationIds);
        return {
          family,
          allVariations,
          filteredVariations: allVariations,
        };
      })
      .filter((entry) => entry.filteredVariations.length > 0);

    const activeFamilyAllVariations = activeFamily
      ? resolveFamilyVariations(activeFamily.variationIds)
      : [];
    const activeFamilyVariationsToRender = activeFamilyAllVariations;

    const formatVariationsCount = (count: number) => {
      if (!isAr) {
        return count === 1 ? '1 variation' : `${count} variations`;
      }
      if (count === 1) return 'تفريع واحد';
      if (count === 2) return 'تفريعان';
      if (count <= 10) return `${count} تفريعات`;
      return `${count} تفريعاً`;
    };

    const renderVariationCard = (cc: CompiledOpeningCourse) => {
      const stats = computeCourseProgress(cc.lines, progress);
      const isAdopted = Boolean(cc.course.isAdoptedCustom);
      const trapLinesCount = cc.lines.filter(
        (l) => l.lineKind === 'trap_punishment'
      ).length;
      return (
        <div
          key={cc.course.id}
          data-testid={`opening-course-card-${cc.course.id}`}
          data-adopted-card={isAdopted ? 'true' : undefined}
          role="button"
          tabIndex={0}
          onClick={() => setSelectedCourseId(cc.course.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedCourseId(cc.course.id);
            }
          }}
          className={`cm-press group text-start p-5 rounded-xl border shadow-xs transition-all space-y-4 cursor-pointer relative ${
            isAdopted
              ? 'border-[var(--accent)] ring-1 ring-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)]/55 via-[var(--cm-card-elevated)] to-[var(--cm-card-elevated)] hover:shadow-md'
              : 'border-[var(--cm-border)] bg-[var(--cm-card-elevated)] hover:border-[var(--accent)]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`cm-board-isolated w-12 h-12 rounded-xl border p-1.5 flex items-center justify-center shrink-0 ${
                  isAdopted
                    ? 'border-[var(--accent-border)] bg-[var(--cm-board-light)] shadow-2xs'
                    : 'border-[var(--cm-border-strong)] bg-[var(--cm-board-light)]'
                }`}
              >
                <ChessPieceSvg
                  piece={cc.course.userColor === 'black' ? 'bN' : 'wN'}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {isAdopted && (
                    <span
                      data-testid="adopted-in-progress-badge"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-text)] text-[10px] font-extrabold shadow-2xs"
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>{isAr ? 'قيد التعلم' : 'In Progress'}</span>
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-mono font-bold">
                    {cc.course.eco}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border border-[var(--cm-border)] text-[10px] font-bold">
                    {cc.course.userColor === 'black'
                      ? isAr
                        ? 'تلعب بالأسود'
                        : 'Play as Black'
                      : isAr
                      ? 'تلعب بالأبيض'
                      : 'Play as White'}
                  </span>
                  {trapLinesCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border border-[var(--sem-warn-border)]/45 text-[10px] font-bold">
                      <Zap className="w-2.5 h-2.5" />
                      <span>
                        {isAr
                          ? `${trapLinesCount} فخ/خطأ شائع`
                          : `${trapLinesCount} trap line`}
                      </span>
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-base font-extrabold text-[var(--cm-text)] group-hover:text-[var(--accent)] transition-colors">
                  {cc.course.title[language]}
                </h2>
                <p className="text-xs font-mono text-[var(--cm-text-muted)]">
                  {formatBidiText(cc.course.subtitle[language], isAr)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isAdopted && (
                <button
                  type="button"
                  data-testid="remove-adopted-course-btn"
                  title={
                    isAr
                      ? 'إنهاء وإزالة التفريع قيد التعلم'
                      : 'Remove active variation card'
                  }
                  aria-label={
                    isAr
                      ? 'إزالة التفريع قيد التعلم'
                      : 'Remove active variation card'
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmRemoveAdopted(true);
                  }}
                  className="p-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-muted)] hover:text-[var(--sem-bad-text)] hover:border-[var(--sem-bad-border)]/50 hover:bg-[var(--sem-bad-bg)] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="p-2 rounded-lg bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-text)] transition-colors">
                {isAr ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </span>
            </div>
          </div>

          <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
            {formatBidiText(cc.course.coachWelcome.coreIdea[language], isAr)}
          </p>

          {/* Course Progress Bar */}
          <div className="space-y-1.5 pt-1 border-t border-[var(--cm-border)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--cm-text-muted)]">
                {isAr
                  ? `${stats.completedCount} من ${stats.totalCount} لاينات مكتملة`
                  : `${stats.completedCount} of ${stats.totalCount} lines mastered`}
              </span>
              <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                {stats.percentage}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--sem-good-border)] transition-all duration-300"
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>
        </div>
      );
    };

    return (
      <div
        dir={dir}
        data-testid="openings-trainer-catalog"
        className="space-y-4 max-w-5xl mx-auto"
      >
        {/* Top Section Header */}
        <section className="p-4 sm:p-5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center shrink-0 shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[var(--cm-text)]">
                {isAr ? 'تعليم الافتتاحيات' : 'Openings Trainer'}
              </h1>
              <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                {isAr
                  ? 'تعلّم خطوة بخطوة مع المدرب التفاعلي، اختبر "ماذا لو؟" تلقائياً مع Stockfish، وثبّت الحفظ باختبار ذكي.'
                  : 'Guided step-by-step opening lessons, automatic Stockfish "What-If?" exploration, and smart quizzes.'}
              </p>
            </div>
          </div>

          {viewingCourse ? (
            <button
              type="button"
              data-testid="openings-back-to-list-btn"
              onClick={() => setSelectedCourseId(null)}
              className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
            >
              {isAr ? (
                <ArrowRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5" />
              )}
              <span>
                {activeFamily
                  ? isAr
                    ? `تفريعات ${activeFamily.title.ar}`
                    : `${activeFamily.title.en} Variations`
                  : isAr
                  ? 'قائمة الافتتاحيات'
                  : 'All Openings'}
              </span>
            </button>
          ) : activeFamily ? (
            <button
              type="button"
              data-testid="openings-back-to-families-btn"
              onClick={() => setSelectedFamilyId(null)}
              className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
            >
              {isAr ? (
                <ArrowRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5" />
              )}
              <span>{isAr ? 'العائلات الافتتاحية' : 'Opening Families'}</span>
            </button>
          ) : null}
        </section>

        {/* Sub-screen A1: Level 1 (First-Move Groups + Color Filter) & Level 2 (Main Families) */}
        {!viewingCourse && !activeFamily ? (
          <div className="space-y-4">
            {/* Preserved Adopted Custom Variation Card (if active) */}
            {compiledAdoptedCourse && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 px-1 text-xs font-extrabold text-[var(--accent)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'المسار المخصص قيد التعلم'
                      : 'Custom Variation In Progress'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderVariationCard(compiledAdoptedCourse)}
                </div>
              </div>
            )}

            {/* Level 1 Filter Bar: Color-First (White/Black) + Context-Aware Opening Groups */}
            <section
              data-testid="openings-level1-bar"
              className="p-3 sm:p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] shadow-xs space-y-3"
            >
              {/* Row 1: Top-Level Side Selector */}
              <div
                role="tablist"
                aria-label={isAr ? 'اختر لون اللعب' : 'Choose your side'}
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]"
              >
                {(
                  [
                    {
                      id: 'white' as const,
                      ar: 'تلعب بالأبيض',
                      en: 'Play as White',
                      piece: 'wN',
                    },
                    {
                      id: 'black' as const,
                      ar: 'تلعب بالأسود',
                      en: 'Play as Black',
                      piece: 'bN',
                    },
                  ] as const
                ).map((sideOpt) => {
                  const isActive = selectedSide === sideOpt.id;
                  const sideCount = getFamiliesForSide(sideOpt.id).reduce(
                    (sum, fam) =>
                      sum + resolveFamilyVariations(fam.variationIds).length,
                    0
                  );
                  return (
                    <button
                      key={sideOpt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`opening-side-tab-${sideOpt.id}`}
                      onClick={() => setSelectedSide(sideOpt.id)}
                      className={`cm-press flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-extrabold transition-colors ${
                        isActive
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                          : 'text-[var(--cm-text)] hover:bg-[var(--cm-card-elevated)]'
                      }`}
                    >
                      <span className="cm-board-isolated w-5 h-5 shrink-0 inline-flex items-center justify-center rounded-sm bg-[var(--cm-board-light)]/90 border border-black/15 p-0.5">
                        <ChessPieceSvg piece={sideOpt.piece} />
                      </span>
                      <span>{sideOpt[language]}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          isActive
                            ? 'bg-black/15 text-[var(--accent-text)]'
                            : 'bg-[var(--cm-surface)] text-[var(--cm-text-muted)] border border-[var(--cm-border)]'
                        }`}
                      >
                        {sideCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Context-Aware Opening Group Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {OPENING_FIRST_MOVE_GROUPS.map((group) => {
                  const isActive = group.id === selectedFirstMoveGroup;
                  const copy = group[selectedSide];
                  const groupFamilies = getFamiliesForSideAndGroup(
                    selectedSide,
                    group.id
                  );
                  const variationCount = groupFamilies.reduce(
                    (sum, fam) =>
                      sum + resolveFamilyVariations(fam.variationIds).length,
                    0
                  );
                  return (
                    <button
                      key={group.id}
                      type="button"
                      data-testid={`first-move-tab-${group.id}`}
                      aria-pressed={isActive}
                      onClick={() => setSelectedFirstMoveGroup(group.id)}
                      className={`cm-press inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-colors ${
                        isActive
                          ? 'bg-[var(--cm-card-elevated)] text-[var(--accent)] border-[var(--accent)] shadow-xs'
                          : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <span className="font-mono text-xs sm:text-sm">
                        {copy.moveLabel[language]}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]'
                            : 'bg-[var(--cm-surface)] text-[var(--cm-text-muted)] border border-[var(--cm-border)]'
                        }`}
                      >
                        {variationCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active Group Subtitle */}
            <div className="px-1 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[var(--cm-text)]">
                  <span className="font-mono text-[var(--accent)]">
                    {activeGroupCopy.moveLabel[language]}
                  </span>{' '}
                  <span>— {activeGroupCopy.title[language]}</span>
                </h2>
                <p className="text-xs text-[var(--cm-text-muted)]">
                  {activeGroupCopy.description[language]}
                </p>
              </div>
            </div>

            {/* Level 2: Main Opening Families Grid */}
            {visibleFamilies.length === 0 ? (
              <div
                data-testid="openings-empty-filter-state"
                className="p-6 rounded-xl border border-dashed border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-center space-y-3"
              >
                <p className="text-sm font-bold text-[var(--cm-text)]">
                  {isAr
                    ? `لا توجد عائلات افتتاحية ضمن ${activeGroupCopy.moveLabel.ar}.`
                    : `No opening families found under ${activeGroupCopy.moveLabel.en}.`}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedFirstMoveGroup('e4')}
                  className="cm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90"
                >
                  <span>{isAr ? 'العودة إلى 1. e4' : 'Back to 1. e4'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleFamilies.map(({ family, filteredVariations }) => {
                  const famStats = computeFamilyProgress(
                    filteredVariations,
                    progress
                  );
                  const hasWhite = filteredVariations.some(
                    (v) => v.course.userColor === 'white'
                  );
                  const hasBlack = filteredVariations.some(
                    (v) => v.course.userColor === 'black'
                  );
                  const emblemPiece =
                    family.primaryColor === 'black' ? 'bN' : 'wN';
                  return (
                    <div
                      key={family.id}
                      data-testid={`opening-family-card-${family.id}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedFamilyId(family.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedFamilyId(family.id);
                        }
                      }}
                      className="cm-press group text-start p-5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] hover:border-[var(--accent)] shadow-xs transition-all space-y-4 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="cm-board-isolated w-12 h-12 rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-board-light)] p-1.5 flex items-center justify-center shrink-0">
                            <ChessPieceSvg piece={emblemPiece} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-mono font-bold">
                                {family.ecoRange}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border border-[var(--cm-border)] text-[10px] font-bold">
                                {hasWhite && hasBlack
                                  ? isAr
                                    ? 'أبيض وأسود'
                                    : 'White & Black'
                                  : hasBlack
                                  ? isAr
                                    ? 'تلعب بالأسود'
                                    : 'Play as Black'
                                  : isAr
                                  ? 'تلعب بالأبيض'
                                  : 'Play as White'}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--cm-border)] text-[10px] font-bold">
                                {formatVariationsCount(famStats.variationCount)}
                              </span>
                            </div>
                            <h3 className="mt-1 text-base font-extrabold text-[var(--cm-text)] group-hover:text-[var(--accent)] transition-colors">
                              {family.title[language]}
                            </h3>
                            <p
                              dir="ltr"
                              className="text-xs font-mono text-[var(--cm-text-muted)]"
                            >
                              {family.startingMoves}
                            </p>
                          </div>
                        </div>

                        <span className="p-2 rounded-lg bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-text)] transition-colors shrink-0">
                          {isAr ? (
                            <ChevronLeft className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                        {formatBidiText(family.coreIdea[language], isAr)}
                      </p>

                      {/* Aggregate Family Progress Bar */}
                      <div className="space-y-1.5 pt-1 border-t border-[var(--cm-border)]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--cm-text-muted)]">
                            {isAr
                              ? `${famStats.completedCount} من ${famStats.totalCount} لاينات مكتملة`
                              : `${famStats.completedCount} of ${famStats.totalCount} lines mastered`}
                          </span>
                          <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                            {famStats.percentage}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--sem-good-border)] transition-all duration-300"
                            style={{ width: `${famStats.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : !viewingCourse && activeFamily ? (
          /* Sub-screen A2: Level 3 — Variations Inside Selected Opening Family */
          <div className="space-y-4">
            {(() => {
              const famStats = computeFamilyProgress(
                activeFamilyVariationsToRender,
                progress
              );
              return (
                <section
                  data-testid="opening-family-banner"
                  className="p-4 sm:p-5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-extrabold text-[var(--cm-text)]">
                          {activeFamily.title[language]}
                        </h2>
                        <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[11px] font-mono font-bold">
                          {activeFamily.ecoRange}
                        </span>
                        <span
                          dir="ltr"
                          className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border border-[var(--cm-border)] text-[11px] font-mono font-bold"
                        >
                          {activeFamily.startingMoves}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border border-[var(--cm-border)] text-[11px] font-bold">
                          {formatVariationsCount(famStats.variationCount)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                        {formatBidiText(activeFamily.coreIdea[language], isAr)}
                      </p>
                    </div>
                  </div>

                  {/* Family Progress Summary */}
                  <div className="pt-2 border-t border-[var(--cm-border)] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--cm-text)]">
                        {isAr ? 'التقدم الإجمالي في العائلة:' : 'Family Progress:'}{' '}
                        <span className="font-mono text-[var(--sem-good-text)]">
                          {famStats.completedCount}/{famStats.totalCount}
                        </span>
                      </span>
                      <span className="font-mono font-extrabold text-[var(--accent)] tabular-nums">
                        {famStats.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--sem-good-border)] transition-all duration-300"
                        style={{ width: `${famStats.percentage}%` }}
                      />
                    </div>
                  </div>
                </section>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeFamilyVariationsToRender.map((cc) =>
                renderVariationCard(cc)
              )}
            </div>
          </div>
        ) : viewingCourse ? (
          /* Sub-screen B: Selected Opening Variations & Lines List */
          <div className="space-y-4">
            {(() => {
              const stats = computeCourseProgress(
                viewingCourse.lines,
                progress
              );
              return (
                <section className="p-4 sm:p-5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-extrabold text-[var(--cm-text)]">
                          {viewingCourse.course.title[language]}
                        </h2>
                        <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[11px] font-mono font-bold">
                          {viewingCourse.course.eco}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border border-[var(--cm-border)] text-[11px] font-bold">
                          {viewingCourse.course.userColor === 'black'
                            ? isAr
                              ? 'تلعب باللون الأسود'
                              : 'You play Black'
                            : isAr
                            ? 'تلعب باللون الأبيض'
                            : 'You play White'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                        {formatBidiText(
                          viewingCourse.course.coachWelcome.coreIdea[language],
                          isAr
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {viewingCourse.course.isAdoptedCustom && (
                        <>
                          <button
                            type="button"
                            data-testid="refresh-adopted-narrative-btn"
                            onClick={() => void handleRefreshAdoptedNarrative()}
                            title={
                              isAr
                                ? 'إعادة توليد شروحات المدرب بالأسلوب الحديث مع الحفاظ الكامل على تقدمك'
                                : 'Refresh coach explanations with the latest coaching style while keeping your progress'
                            }
                            className="cm-press inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] font-bold text-xs hover:bg-[var(--cm-surface-hover)]"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>
                              {isAr ? 'تحديث أسلوب الشرح' : 'Refresh Coach Style'}
                            </span>
                          </button>
                          <button
                            type="button"
                            data-testid="remove-adopted-course-detail-btn"
                            onClick={() => setConfirmRemoveAdopted(true)}
                            className="cm-press inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[var(--sem-bad-border)]/40 bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] font-bold text-xs hover:opacity-90"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'إنهاء الكرت' : 'Remove Card'}</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        data-testid="start-course-interactive-btn"
                        onClick={() =>
                          startGuidedLesson(viewingCourse.course.id)
                        }
                        className="cm-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-xs shadow-xs hover:opacity-90 shrink-0"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>
                          {isAr ? 'ابدأ التعلّم الآن' : 'Start Learning'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {viewingCourse.course.isAdoptedCustom &&
                    narrativeRefreshedNotice && (
                      <div
                        data-testid="narrative-refreshed-notice"
                        className="px-3 py-2 rounded-lg border border-[var(--sem-good-border)]/40 bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] text-xs font-bold flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? 'تم تحديث أسلوب الشرح بنجاح مع الحفاظ الكامل على تقدمك واللاينات المكتملة.'
                            : 'Coach style refreshed — all completed lines and progress are preserved.'}
                        </span>
                      </div>
                    )}

                  {/* Progress Summary */}
                  <div className="pt-2 border-t border-[var(--cm-border)] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--cm-text)]">
                        {isAr ? 'نسبة التقدم في الافتتاح:' : 'Opening Progress:'}{' '}
                        <span className="font-mono text-[var(--sem-good-text)]">
                          {stats.completedCount}/{stats.totalCount}
                        </span>
                      </span>
                      <span
                        data-testid="course-progress-pct"
                        className="font-mono font-extrabold text-[var(--accent)] tabular-nums"
                      >
                        {stats.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--sem-good-border)] transition-all duration-300"
                        style={{ width: `${stats.percentage}%` }}
                      />
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* Variations / Lines Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {viewingCourse.lines.map((line, idx) => {
                const completed = isOpeningLineCompleted(progress, line.lineId);
                return (
                  <div
                    key={line.lineId}
                    data-testid={`opening-line-card-${line.lineId}`}
                    className={`p-4 rounded-xl border bg-[var(--cm-card-elevated)] shadow-xs flex flex-col justify-between gap-3 transition-colors ${
                      completed
                        ? 'border-[var(--sem-good-border)]/50'
                        : 'border-[var(--cm-border)]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {completed ? (
                            <span
                              data-testid={`line-completed-check-${line.lineId}`}
                              title={isAr ? 'تم اجتياز الاختبار' : 'Quiz passed'}
                              className="w-6 h-6 rounded-full bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border border-[var(--sem-good-border)] flex items-center justify-center shrink-0 font-bold text-xs"
                            >
                              ✓
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border border-[var(--cm-border-strong)] flex items-center justify-center shrink-0 font-mono text-[11px] font-bold">
                              {idx + 1}
                            </span>
                          )}
                          <h3 className="text-sm font-bold text-[var(--cm-text)] leading-snug">
                            {formatBidiText(line.title[language], isAr)}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {line.lineKind === 'trap_punishment' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] font-extrabold">
                            <Zap className="w-3 h-3" />
                            <span>
                              {isAr ? 'فخ / خطأ شائع للخصم' : 'Common Trap / Mistake'}
                            </span>
                          </span>
                        )}
                        {line.personalFacedCount !== undefined &&
                          line.personalFacedCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-bold">
                              <History className="w-3 h-3" />
                              <span>
                                {isAr
                                  ? `واجهتها ${line.personalFacedCount} ${
                                      line.personalFacedCount === 1
                                        ? 'مرة'
                                        : line.personalFacedCount <= 10
                                        ? 'مرات'
                                        : 'مرة'
                                    }`
                                  : `Faced ${line.personalFacedCount}x`}
                              </span>
                            </span>
                          )}
                        <span className="px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] font-mono font-bold text-[var(--cm-text)]">
                          {formatBidiText(line.whiteSystemLabel[language], isAr)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border font-bold ${getStyleBadgeClass(
                            line.blackStyle
                          )}`}
                        >
                          {getMoveStyleLabel(line.blackStyle, language)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)] font-mono text-[var(--cm-text-muted)]">
                          {isAr
                            ? `${line.fullMoveCount} نقلات كاملة`
                            : `${line.fullMoveCount} full moves`}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                        {formatBidiText(line.summary[language], isAr)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--cm-border)]">
                      <button
                        type="button"
                        data-testid={`start-line-learn-${line.lineId}`}
                        onClick={() =>
                          startGuidedLesson(
                            viewingCourse.course.id,
                            line.lineId
                          )
                        }
                        className="cm-press flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {completed
                            ? isAr
                              ? 'مراجعة اللاين'
                              : 'Review Line'
                            : isAr
                            ? 'ابدأ التعلّم'
                            : 'Start Learning'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid={`start-line-quiz-${line.lineId}`}
                        onClick={() =>
                          startQuizForLine(
                            viewingCourse.course.id,
                            line.lineId
                          )
                        }
                        className="cm-press inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
                      >
                        <Target className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span>{isAr ? 'اختبار' : 'Quiz'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Confirm Remove Single Active Adopted Course Dialog */}
        {confirmRemoveAdopted && activeAdoptedCourse && (
          <div
            dir={dir}
            role="dialog"
            aria-modal="true"
            data-testid="confirm-remove-adopted-modal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          >
            <div className="w-full max-w-md rounded-2xl border border-[var(--cm-border-strong)] bg-[var(--cm-card-elevated)] p-5 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[var(--sem-warn-text)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[var(--cm-text)]">
                    {isAr
                      ? 'إنهاء وإزالة التفريع قيد التعلم؟'
                      : 'Remove Active Variation Card?'}
                  </h3>
                  <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                    {isAr
                      ? `سيتم إزالة كرت «${activeAdoptedCourse.title.ar}» وإخلاء خانة «قيد التعلم» لتتمكن من اعتماد تفريع جديد في أي وقت.`
                      : `This removes "${activeAdoptedCourse.title.en}" and frees your "In Progress" slot so you can adopt a new variation anytime.`}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRemoveAdopted(false)}
                  className="cm-press px-3.5 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-xs font-bold text-[var(--cm-text)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  data-testid="confirm-remove-adopted-yes-btn"
                  onClick={handleConfirmRemoveAdopted}
                  className="cm-press px-3.5 py-2 rounded-lg bg-[var(--sem-bad-border)] text-white text-xs font-extrabold hover:opacity-90"
                >
                  {isAr ? 'نعم، إزالة الكرت' : 'Yes, Remove Card'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER 2: GUIDED LEARN MODE (+ AUTO WHAT-IF MODE)
  // =========================================================================
  if (screen === 'learn') {
    const course = activeCompiledCourse.course;
    const totalLinePlies = activeLearnLine?.nodesPath.length ?? 16;
    const isWhatIfBusy = Boolean(whatIfSandbox?.loadingKind);
    const isSandboxGameOver = Boolean(lastSandboxStep?.analysis?.isGameOver);
    const activeSandboxAnalysis = lastSandboxStep?.analysis ?? null;
    const canSandboxNext =
      Boolean(whatIfSandbox) &&
      !isWhatIfBusy &&
      !isSandboxGameOver &&
      (sandboxSideToMove !== userColor ||
        Boolean(activeSandboxAnalysis?.suggestedUserMoveUci));

    return (
      <div
        dir={dir}
        data-testid="openings-trainer-learn"
        className="space-y-3 max-w-[1320px] mx-auto"
      >
        {/* Top Bar */}
        <div className="p-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              data-testid="learn-back-to-lines-btn"
              onClick={() => {
                whatIfReqSeqRef.current++;
                setScreen('catalog');
              }}
              className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)] shrink-0"
            >
              {isAr ? (
                <ArrowRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5" />
              )}
              <span>{isAr ? 'اللاينات' : 'Lines'}</span>
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-bold">
                  {isAr ? 'وضع التعلّم الموجّه' : 'Guided Learn Mode'}
                </span>
                <span className="text-xs font-bold text-[var(--cm-text)] truncate">
                  {formatBidiText(
                    activeLearnLine?.title[language] ?? course.title[language],
                    isAr
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeLearnLine && (
              <button
                type="button"
                onClick={() =>
                  startQuizForLine(course.id, activeLearnLine.lineId)
                }
                className="cm-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
              >
                <Target className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{isAr ? 'اختبرني' : 'Quiz'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                startGuidedLesson(course.id, activeLearnLine?.lineId)
              }
              className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-xs font-semibold text-[var(--cm-text)]"
              title={isAr ? 'إعادة الدرس من البداية' : 'Restart lesson'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isAr ? 'إعادة' : 'Restart'}
              </span>
            </button>
          </div>
        </div>

        {/* Main Responsive Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Board Column */}
          <div className="lg:col-span-6 flex flex-col items-center gap-3 lg:sticky lg:top-4">
            <div className="w-full max-w-[480px] mx-auto">
              <ChessBoard
                fen={displayedLearnFen}
                orientation={course.userColor}
                interactive={!isWhatIfBusy && !isSandboxGameOver}
                language={language}
                onMove={handleLearnBoardMove}
                allowOpponentMoveFromFen={allowOpponentWhatIfFen}
                onOpponentMove={(uci, san) => {
                  if (whatIfSandbox) {
                    if (!lastSandboxStep) return;
                    triggerAutoWhatIf(
                      whatIfSandbox.baseTreePath,
                      whatIfSandbox.steps.slice(0, -1),
                      lastSandboxStep.fenBefore,
                      uci,
                      san
                    );
                    return;
                  }
                  if (!currentLearnNode) return;
                  triggerAutoWhatIf(
                    treePath.slice(0, -1),
                    [],
                    currentLearnNode.fenBefore,
                    uci,
                    san
                  );
                }}
                lastMoveUci={displayedLearnLastUci}
                arrows={learnArrows}
                showArrows={true}
                highlightSquares={learnHighlights}
                flashSquare={flashSquare}
                allowUserArrows={true}
              />
            </div>

            {/* Pace Controls Bar: Back / Progress / Next */}
            <div className="w-full max-w-[480px] mx-auto flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] shadow-xs">
              <button
                type="button"
                data-testid="learn-back-move-btn"
                disabled={treePath.length === 0 && !whatIfSandbox}
                onClick={handleLearnBackClick}
                className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40 text-xs font-bold text-[var(--cm-text)]"
              >
                {isAr ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
                <span>{isAr ? 'رجوع نقلة' : 'Back'}</span>
              </button>

              <span className="px-2.5 py-1 rounded-md bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] font-mono text-xs font-bold text-[var(--cm-text)] tabular-nums">
                {whatIfSandbox
                  ? isAr
                    ? `ماذا لو؟ (+${whatIfSandbox.steps.length})`
                    : `What-If (+${whatIfSandbox.steps.length})`
                  : `${Math.min(treePath.length, totalLinePlies)} / ${totalLinePlies}`}
              </span>

              <button
                type="button"
                data-testid="learn-next-move-btn"
                disabled={
                  whatIfSandbox
                    ? !canSandboxNext
                    : isAwaitingBranchChoice || isLineFinishedInLearn
                }
                onClick={handleLearnNextClick}
                className="cm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 disabled:opacity-40 text-xs font-bold shadow-2xs"
              >
                <span>{isAr ? 'تقدم / تكملة' : 'Next'}</span>
                {isAr ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Coach Box, Branching Choices, Auto What-If & Move Trail Column */}
          <div className="lg:col-span-6 space-y-3">
            {/* =============================================================== */}
            {/* CURRENT OPENING & POSITION SHAPE CARD (Learn + What-If ONLY)    */}
            {/* =============================================================== */}
            <OpeningPositionShapeCard
              courseId={course.id}
              courseTitle={course.title}
              courseEco={course.eco}
              courseCanonicalId={course.canonicalOpeningId}
              fenHistory={activeLearnFenHistory}
              sanHistory={activeLearnSanHistory}
              currentFen={displayedLearnFen}
              isWhatIfMode={Boolean(whatIfSandbox)}
              language={language}
            />

            {/* =============================================================== */}
            {/* SUGGESTED "ADOPT THIS VARIATION" ACTION (What-If >= 3 full moves) */}
            {/* =============================================================== */}
            {adoptEligibility?.eligible && !isWhatIfBusy && (
              <div
                data-testid="adopt-variation-suggestion"
                className="p-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] flex flex-wrap items-center justify-between gap-2.5 shadow-2xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[var(--accent)]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? 'اكتشفنا تفريعاً جديداً مناسباً للتدريب:'
                        : 'New variation detected for training:'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--accent-border)] font-mono text-[10px] font-bold text-[var(--accent)] shrink-0"
                    >
                      {adoptEligibility.eco}
                    </span>
                    <span className="text-xs font-extrabold text-[var(--cm-text)] leading-snug">
                      {formatBidiText(
                        isAr
                          ? adoptEligibility.openingNameAr
                          : adoptEligibility.openingNameEn,
                        isAr
                      )}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="adopt-variation-btn"
                  onClick={() => setIsBuilderModalOpen(true)}
                  className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-extrabold hover:opacity-90 shadow-xs shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isAr
                      ? 'اعتماد هذا التفريع للتعلم'
                      : 'Adopt This Variation to Learn'}
                  </span>
                </button>
              </div>
            )}

            {/* =============================================================== */}
            {/* COACH MESSAGE BOX                                               */}
            {/* =============================================================== */}
            <section
              data-testid="openings-coach-box"
              className="rounded-xl border border-[var(--cm-border)] border-s-[4px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)] shadow-xs overflow-hidden"
            >
              {/* Auto What-If Known Variation Header Banner */}
              {knownWhatIfDetour && !whatIfSandbox && (
                <div
                  data-testid="whatif-known-banner"
                  className="px-3.5 py-2.5 bg-[var(--accent)] text-[var(--accent-text)] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 font-bold min-w-0">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? formatBidiText(
                            `ماذا لو لعب ${oppColorLabel} ${knownWhatIfDetour.whiteSan}؟ — نقلة معروفة في الافتتاح`,
                            true
                          )
                        : `What if ${oppColorLabel} plays ${knownWhatIfDetour.whiteSan}? — Known opening move`}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="whatif-return-other-move-btn"
                    onClick={handleReturnFromWhatIf}
                    className="cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold shrink-0"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>
                      {isAr ? 'ارجع للنقلة الأخرى' : 'Return to Other Move'}
                    </span>
                  </button>
                </div>
              )}

              {/* Auto What-If Multi-Move Interactive Stockfish Sandbox Panel */}
              {whatIfSandbox ? (
                <div
                  className="p-4 space-y-3"
                  data-testid="whatif-offtree-panel"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span className="text-xs font-extrabold text-[var(--cm-text)]">
                        {lastSandboxStep
                          ? isAr
                            ? formatBidiText(
                                `وضع «ماذا لو؟» الحر — آخر نقلة: ${lastSandboxStep.moveNumber}${
                                  lastSandboxStep.color === 'black'
                                    ? '...'
                                    : '.'
                                } ${lastSandboxStep.san}`,
                                true
                              )
                            : `Interactive What-If — Last move: ${lastSandboxStep.moveNumber}${
                                lastSandboxStep.color === 'black' ? '...' : '.'
                              } ${lastSandboxStep.san}`
                          : isAr
                          ? 'وضع «ماذا لو؟» الحر'
                          : 'Interactive What-If Mode'}
                      </span>
                    </div>
                    {!isWhatIfBusy && activeSandboxAnalysis && (
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] font-mono text-xs font-bold text-[var(--cm-text)]"
                      >
                        {activeSandboxAnalysis.evalText}
                      </span>
                    )}
                  </div>

                  {whatIfSandbox.loadingKind === 'asking_stockfish' ? (
                    <div
                      data-testid="whatif-stockfish-loading"
                      className="p-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center gap-3 text-xs font-bold text-[var(--accent)]"
                    >
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        {isAr
                          ? 'جارٍ سؤال المحرك (Stockfish)...'
                          : 'Asking Stockfish...'}
                      </span>
                    </div>
                  ) : whatIfSandbox.loadingKind === 'engine_thinking' ? (
                    <div
                      data-testid="whatif-engine-thinking"
                      className="p-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center gap-3 text-xs font-bold text-[var(--accent)]"
                    >
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        {isAr
                          ? 'جارٍ تفكير المحرك...'
                          : 'Engine is thinking...'}
                      </span>
                    </div>
                  ) : sandboxSideToMove !== userColor ? (
                    /* After Black's move (or stepped back to White's turn): wait for user to click "Next" or move a White piece */
                    <div
                      data-testid="whatif-awaiting-next-panel"
                      className={`p-3.5 rounded-xl border space-y-2.5 ${
                        activeSandboxAnalysis?.highlightKind === 'user_mistake'
                          ? 'border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)]'
                          : 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-2 text-xs font-extrabold ${
                          activeSandboxAnalysis?.highlightKind ===
                          'user_mistake'
                            ? 'text-[var(--sem-warn-text)]'
                            : 'text-[var(--accent)]'
                        }`}
                      >
                        {activeSandboxAnalysis?.highlightKind ===
                        'user_mistake' ? (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        ) : (
                          <Compass className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {activeSandboxAnalysis?.highlightKind ===
                          'user_mistake'
                            ? isAr
                              ? 'ملاحظة المدرب على نقلتك — المحرك بانتظارك'
                              : 'Coach note on your move — waiting for Next'
                            : isAr
                            ? `دور ${oppColorLabel} — المحرك جاهز وبانتظار «تقدم / تكملة»`
                            : `${oppColorLabel}'s turn — Engine ready, waiting for Next`}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                        {formatBidiText(
                          activeSandboxAnalysis?.explanation ||
                            (isAr
                              ? `اضغط «تقدم / تكملة» ليلعب المحرك رد ${oppColorLabel}، أو اسحب أي قطعة لـ${oppColorLabel} بنفسك لتجربة نقلة أخرى.`
                              : `Press "Next" for Stockfish to play ${oppColorLabel}’s reply, or drag any ${oppColorLabel} piece yourself to try another move.`),
                          isAr
                        )}
                      </p>
                      {!isSandboxGameOver && (
                        <button
                          type="button"
                          data-testid="whatif-engine-reply-btn"
                          onClick={runEngineOpponentMoveInSandbox}
                          className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>
                            {isAr
                              ? `تقدم — العب رد المحرك لـ${oppColorLabel}`
                              : `Next — Play Stockfish Reply (${oppColorLabel})`}
                          </span>
                        </button>
                      )}
                    </div>
                  ) : activeSandboxAnalysis?.highlightKind ===
                    'opponent_weak' ? (
                    <div
                      data-testid="whatif-weak-verdict"
                      className="p-3.5 rounded-xl border border-[var(--sem-bad-border)]/45 bg-[var(--sem-bad-bg)] space-y-2"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--sem-bad-text)]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? `نقلة ضعيفة من ${oppColorLabel}! يمكنك معاقبتها فوراً`
                            : `Weak move by ${oppColorLabel}! You can punish it right away`}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                        {formatBidiText(
                          activeSandboxAnalysis.explanation,
                          isAr
                        )}
                      </p>
                      {activeSandboxAnalysis.suggestedUserMoveSan && (
                        <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--sem-bad-text)]">
                          <span>
                            {isAr
                              ? 'نقلة المعاقبة (السهم الأحمر):'
                              : 'Punishing move (red arrow):'}
                          </span>
                          <span
                            dir="ltr"
                            className="px-2 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--sem-bad-border)]/40 font-mono text-[var(--cm-text)]"
                          >
                            {activeSandboxAnalysis.suggestedUserMoveSan}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : activeSandboxAnalysis?.highlightKind ===
                    'user_mistake' ? (
                    <div
                      data-testid="whatif-user-mistake-verdict"
                      className="p-3.5 rounded-xl border border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)] space-y-2"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--sem-warn-text)]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? 'ملاحظة المدرب على نقلتك الأخيرة'
                            : 'Coach note on your last move'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                        {formatBidiText(
                          activeSandboxAnalysis.explanation,
                          isAr
                        )}
                      </p>
                      {activeSandboxAnalysis.suggestedUserMoveSan && (
                        <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--accent)]">
                          <span>
                            {isAr
                              ? 'أفضل متابعة مقترحة لك (السهم الأزرق):'
                              : 'Best suggested follow-up (blue arrow):'}
                          </span>
                          <span
                            dir="ltr"
                            className="px-2 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--accent-border)] font-mono text-[var(--cm-text)]"
                          >
                            {activeSandboxAnalysis.suggestedUserMoveSan}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      data-testid="whatif-playable-verdict"
                      className="p-3.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] space-y-2"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
                        <Compass className="w-4 h-4 shrink-0" />
                        <span>
                          {whatIfSandbox.steps.length === 1
                            ? isAr
                              ? 'نقلة خارج الخط الرئيسي لكنها ممكنة — أكمل اللعب بحرية!'
                              : 'Not in the main line, but playable — keep playing freely!'
                            : isAr
                            ? 'استمرار تفريعة «ماذا لو؟» مع Stockfish'
                            : 'Continuing What-If line with Stockfish'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                        {formatBidiText(
                          activeSandboxAnalysis?.explanation || '',
                          isAr
                        )}
                      </p>
                      {activeSandboxAnalysis?.suggestedUserMoveSan && (
                        <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--accent)]">
                          <span>
                            {isAr
                              ? 'أفضل رد مقترح من Stockfish (السهم الأزرق):'
                              : 'Best Stockfish reply (blue arrow):'}
                          </span>
                          <span
                            dir="ltr"
                            className="px-2 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--accent-border)] font-mono text-[var(--cm-text)]"
                          >
                            {activeSandboxAnalysis.suggestedUserMoveSan}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {isBatchAnalyzing && (
                    <p className="text-[11px] text-[var(--cm-text-muted)]">
                      {isAr
                        ? 'ملاحظة: يعمل التحليل الجماعي في الخلفية، لذا قد يستغرق تقييم المحرك لحظة إضافية.'
                        : 'Note: Batch analysis is running in the background, so engine evaluation may take a moment.'}
                    </p>
                  )}

                  {/* Interactive Action Buttons: Play Suggested Reply + Return to Main Lesson */}
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    {!isWhatIfBusy &&
                      sandboxSideToMove === userColor &&
                      activeSandboxAnalysis?.suggestedUserMoveSan &&
                      !isSandboxGameOver && (
                        <button
                          type="button"
                          data-testid="whatif-play-suggested-btn"
                          onClick={handlePlaySuggestedSandboxReply}
                          className="cm-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--sem-good-border)] text-white text-xs font-bold hover:opacity-95 shadow-2xs"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>
                            {isAr
                              ? formatBidiText(
                                  `العب الرد المقترح (${activeSandboxAnalysis.suggestedUserMoveSan})`,
                                  true
                                )
                              : `Play Suggested Reply (${activeSandboxAnalysis.suggestedUserMoveSan})`}
                          </span>
                        </button>
                      )}

                    <button
                      type="button"
                      data-testid="whatif-offtree-return-btn"
                      onClick={handleReturnFromWhatIf}
                      className="cm-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>
                        {activeSandboxAnalysis?.highlightKind ===
                        'opponent_weak'
                          ? isAr
                            ? 'ارجع للدرس الأصلي'
                            : 'Return to Original Lesson'
                          : isAr
                          ? 'ارجع للنقلة الأخرى'
                          : 'Return to Other Move'}
                      </span>
                    </button>
                  </div>

                  {/* Interactive Sandbox Hint Footer */}
                  {!isWhatIfBusy && !isSandboxGameOver && (
                    <div className="pt-2 border-t border-[var(--cm-border)] flex items-center gap-1.5 text-[11px] text-[var(--cm-text-muted)]">
                      <HelpCircle className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                      <span>
                        {isAr
                          ? `العب الرد المقترح أو أي نقلة قانونية لـ${userColorLabel} على الرقعة لإكمال اللاين، أو اسحب أي قطعة لـ${oppColorLabel} لتجربة فكرة أخرى.`
                          : `Play the suggested move or any legal ${userColorLabel} move on the board to keep exploring, or drag any ${oppColorLabel} piece to test another idea.`}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                /* Normal Guided Coach Content */
                <div className="p-4 space-y-3">
                  {/* Coach Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
                      <GraduationCap className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'المدرب' : 'Opening Coach'}</span>
                    </div>
                    {currentLearnNode && (
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] font-mono text-xs font-bold text-[var(--cm-text)]"
                      >
                        {currentLearnNode.moveNumber}
                        {currentLearnNode.color === 'black' ? '...' : '.'}{' '}
                        {currentLearnNode.san}
                      </span>
                    )}
                  </div>

                  {/* 1. Welcome state at Ply 0 (strictly 2 concise lines!) */}
                  {treePath.length === 0 ? (
                    <div className="space-y-2" data-testid="coach-welcome-msg">
                      <p className="text-sm font-bold text-[var(--cm-text)] leading-snug">
                        {course.coachWelcome.greeting[language]}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--cm-text-muted)] leading-relaxed">
                        {formatBidiText(
                          course.coachWelcome.coreIdea[language],
                          isAr
                        )}
                      </p>
                      <div className="pt-2 text-xs font-semibold text-[var(--accent)] flex items-center gap-1.5">
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {userColor === 'white'
                            ? isAr
                              ? 'دورك الآن! العب نقلتك الأولى على الرقعة أو اضغط «تقدم / تكملة».'
                              : 'Your turn! Play your first move on the board or press "Next".'
                            : isAr
                            ? 'اضغط «تقدم / تكملة» ليبدأ الأبيض بنقلته الأولى (أو حرّك قطعة للأبيض لتجربة ماذا لو؟).'
                            : 'Press "Next" for White’s first move (or move any White piece anytime for "What if?").'}
                        </span>
                      </div>
                    </div>
                  ) : isLineFinishedInLearn ? (
                    /* 2. Line Completed -> Automatic Quiz Invitation! */
                    <div
                      className="space-y-3"
                      data-testid="learn-line-complete-panel"
                    >
                      {currentLearnNode && (
                        <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                          {formatBidiText(
                            currentLearnNode.explanation[language],
                            isAr
                          )}
                        </p>
                      )}
                      <div className="p-4 rounded-xl border border-[var(--sem-good-border)]/45 bg-[var(--sem-good-bg)] space-y-3">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--sem-good-text)]">
                          <CheckCircle2 className="w-5 h-5 shrink-0" />
                          <span>
                            {isAr
                              ? 'انتهينا! يلا نختبرك في اللاين اللي خلصته'
                              : "We're done! Ready to quiz yourself on the line you just learned?"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {activeLearnLine && (
                            <button
                              type="button"
                              data-testid="start-auto-quiz-btn"
                              onClick={() =>
                                startQuizForLine(
                                  course.id,
                                  activeLearnLine.lineId
                                )
                              }
                              className="cm-press inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--sem-good-border)] text-white text-xs font-extrabold hover:opacity-95 shadow-xs"
                            >
                              <Target className="w-4 h-4" />
                              <span>
                                {isAr ? 'ابدأ الاختبار الآن' : 'Start Quiz Now'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setScreen('catalog')}
                            className="cm-press inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-xs font-bold text-[var(--cm-text)]"
                          >
                            <span>
                              {isAr ? 'العودة لقائمة اللاينات' : 'Back to Lines'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : isAwaitingBranchChoice ? (
                    /* 3. Black Branching Point (Multiple GM Style Options!) */
                    <div
                      className="space-y-3"
                      data-testid="learn-branching-panel"
                    >
                      {currentLearnNode && (
                        <div className="p-2.5 rounded-lg bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] text-xs text-[var(--cm-text)] leading-relaxed">
                          <span className="font-bold">
                            {isAr
                              ? formatBidiText(
                                  `لعب ${oppColorLabel} ${currentLearnNode.san}: `,
                                  true
                                )
                              : `${oppColorLabel} played ${currentLearnNode.san}: `}
                          </span>
                          <span>
                            {formatBidiText(
                              currentLearnNode.explanation[language],
                              isAr
                            )}
                          </span>
                        </div>
                      )}

                      {currentLearnNode?.personalInsight && (() => {
                        const pMsg = formatPersonalInsightMessage(
                          currentLearnNode.personalInsight,
                          language
                        );
                        const isMistake =
                          currentLearnNode.personalInsight.soundness === 'mistake';
                        return (
                          <div
                            data-testid="personal-games-insight-banner"
                            data-insight-soundness={
                              currentLearnNode.personalInsight.soundness
                            }
                            className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${
                              isMistake
                                ? 'border-[var(--sem-bad-border)]/45 bg-[var(--sem-bad-bg)]'
                                : 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                            }`}
                          >
                            <div
                              className={`flex items-center gap-1.5 font-extrabold ${
                                isMistake
                                  ? 'text-[var(--sem-bad-text)]'
                                  : 'text-[var(--accent)]'
                              }`}
                            >
                              {isMistake ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <History className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{pMsg.title}</span>
                            </div>
                            <p className="text-[var(--cm-text)]">
                              {formatBidiText(pMsg.body, isAr)}
                            </p>
                          </div>
                        );
                      })()}

                      <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[var(--cm-text)]">
                        <GitBranch className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>
                          {isAr
                            ? `وصلت لنقطة يوجد فيها (${currentChildren.length}) نقلات متاحة، اختر ما تحب:`
                            : `You reached a point with (${currentChildren.length}) available moves — choose what you prefer:`}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        {currentChildren.map((opt, idx) => {
                          const allBranchDone =
                            opt.descendantLineIds.length > 0 &&
                            opt.descendantLineIds.every((lid) =>
                              isOpeningLineCompleted(progress, lid)
                            );
                          const isInSelectedLine =
                            Boolean(activeLearnLine) &&
                            opt.descendantLineIds.includes(
                              activeLearnLine!.lineId
                            );
                          const dotColors = [
                            'bg-[#15803D]',
                            'bg-[#2563EB]',
                            'bg-[#D97706]',
                          ];
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`branch-option-${opt.uci}`}
                              onClick={() => handleSelectBranchOption(opt)}
                              className={`cm-press text-start p-3 rounded-xl border bg-[var(--cm-surface)] hover:border-[var(--accent)] transition-all space-y-1.5 ${
                                isInSelectedLine
                                  ? 'border-[var(--accent-border)] ring-1 ring-[var(--accent-border)]'
                                  : 'border-[var(--cm-border-strong)]'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                      dotColors[idx % dotColors.length]
                                    }`}
                                  />
                                  <span
                                    dir="ltr"
                                    className="font-mono text-sm font-extrabold text-[var(--cm-text)]"
                                  >
                                    {opt.moveNumber}
                                    {moveDot(opt.color)} {opt.san}
                                  </span>
                                  {opt.isPersonalChoiceOption && (
                                    <span className="px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-extrabold">
                                      {isAr ? 'ردك السليم' : 'Your Sound Line'}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getStyleBadgeClass(
                                      opt.style
                                    )}`}
                                  >
                                    {getMoveStyleLabel(opt.style, language)}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {isInSelectedLine && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-bold">
                                      {isAr ? 'اللاين الحالي' : 'Selected line'}
                                    </span>
                                  )}
                                  {allBranchDone && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] text-[10px] font-bold">
                                      ✓
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                                {formatBidiText(
                                  (
                                    opt.branchChoiceSummary ?? opt.explanation
                                  )[language],
                                  isAr
                                )}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : isUsersTurnInLearn && targetUserNextNode ? (
                    /* 4. User's Turn to Play Guided Move */
                    <div className="space-y-2.5">
                      {currentLearnNode && (
                        <div className="p-2.5 rounded-lg bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] text-xs text-[var(--cm-text)] leading-relaxed">
                          <span className="font-bold">
                            {isAr
                              ? formatBidiText(
                                  `لعب ${oppColorLabel} ${currentLearnNode.san}: `,
                                  true
                                )
                              : `${oppColorLabel} played ${currentLearnNode.san}: `}
                          </span>
                          <span>
                            {formatBidiText(
                              currentLearnNode.explanation[language],
                              isAr
                            )}
                          </span>
                        </div>
                      )}

                      {currentLearnNode?.personalInsight && (() => {
                        const pMsg = formatPersonalInsightMessage(
                          currentLearnNode.personalInsight,
                          language
                        );
                        const isMistake =
                          currentLearnNode.personalInsight.soundness === 'mistake';
                        return (
                          <div
                            data-testid="personal-games-insight-banner"
                            data-insight-soundness={
                              currentLearnNode.personalInsight.soundness
                            }
                            className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${
                              isMistake
                                ? 'border-[var(--sem-bad-border)]/45 bg-[var(--sem-bad-bg)]'
                                : 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                            }`}
                          >
                            <div
                              className={`flex items-center gap-1.5 font-extrabold ${
                                isMistake
                                  ? 'text-[var(--sem-bad-text)]'
                                  : 'text-[var(--accent)]'
                              }`}
                            >
                              {isMistake ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <History className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{pMsg.title}</span>
                            </div>
                            <p className="text-[var(--cm-text)]">
                              {formatBidiText(pMsg.body, isAr)}
                            </p>
                          </div>
                        );
                      })()}

                      <div className="p-3 rounded-xl border border-[var(--sem-good-border)]/40 bg-[var(--sem-good-bg)] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[var(--sem-good-text)]">
                              {isAr ? 'دورك الآن — العب:' : 'Your turn — play:'}
                            </span>
                            <span
                              dir="ltr"
                              className="px-2 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--sem-good-border)]/45 font-mono text-sm font-extrabold text-[var(--cm-text)]"
                            >
                              {targetUserNextNode.moveNumber}
                              {moveDot(targetUserNextNode.color)}{' '}
                              {targetUserNextNode.san}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getStyleBadgeClass(
                              targetUserNextNode.style
                            )}`}
                          >
                            {getMoveStyleLabel(
                              targetUserNextNode.style,
                              language
                            )}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                          {formatBidiText(
                            targetUserNextNode.explanation[language],
                            isAr
                          )}
                        </p>
                        {knownWhatIfDetour && (
                          <div className="pt-1.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              data-testid="known-whatif-play-suggested-btn"
                              onClick={() =>
                                advanceToNodeInLearn(targetUserNextNode)
                              }
                              className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--sem-good-border)] text-white text-xs font-bold hover:opacity-95"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>
                                {isAr
                                  ? formatBidiText(
                                      `العب الرد المقترح (${targetUserNextNode.san})`,
                                      true
                                    )
                                  : `Play Suggested Reply (${targetUserNextNode.san})`}
                              </span>
                            </button>
                            <span className="text-[11px] text-[var(--cm-text-muted)]">
                              {isAr
                                ? `أو العب أي نقلة قانونية لـ${userColorLabel} على الرقعة لاستكشافها مع Stockfish.`
                                : `Or play any legal ${userColorLabel} move on the board to explore it with Stockfish.`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* 5. After Black's Move -> Waiting for User to Click "Next" (or drag a White piece for What-If!) */
                    <div className="space-y-2.5">
                      {currentLearnNode && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[var(--sem-good-text)]">
                              {isAr ? 'أحسنت! لعبت' : 'Nice! You played'}
                            </span>
                            <span
                              dir="ltr"
                              className="font-mono text-xs font-bold text-[var(--cm-text)]"
                            >
                              {currentLearnNode.moveNumber}
                              {moveDot(currentLearnNode.color)}{' '}
                              {currentLearnNode.san}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                            {formatBidiText(
                              currentLearnNode.explanation[language],
                              isAr
                            )}
                          </p>
                        </div>
                      )}
                      <div className="p-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-semibold text-[var(--accent)] flex items-center gap-2">
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr
                            ? `اضغط «تقدم / تكملة» ليلعب ${oppColorLabel} نقلته التالية — أو حرّك أي قطعة لـ${oppColorLabel} على الرقعة لتجربة «ماذا لو؟».`
                            : `Press "Next" for ${oppColorLabel}’s reply — or move any ${oppColorLabel} piece on the board to test "What if?".`}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Inline Nudge if User Played Wrong Black Move in Guided Mode */}
                  {learnNudge && (
                    <div className="p-2.5 rounded-lg border border-[var(--sem-warn-border)]/45 bg-[var(--sem-warn-bg)] text-xs font-semibold text-[var(--sem-warn-text)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{formatBidiText(learnNudge, isAr)}</span>
                      </div>
                      {pendingExploreMove && (
                        <button
                          type="button"
                          data-testid="explore-custom-black-move-btn"
                          onClick={() =>
                            runUserSandboxContinuation({
                              basePath: treePath,
                              priorSteps: [],
                              fenBeforeUser: learnFen,
                              userUci: pendingExploreMove.uci,
                              userSan: pendingExploreMove.san,
                              playUserSound: true,
                            })
                          }
                          className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--sem-warn-border)]/50 hover:bg-[var(--cm-surface-hover)] text-[11px] font-bold shrink-0"
                        >
                          <Sparkles className="w-3 h-3 text-[var(--accent)]" />
                          <span>
                            {isAr
                              ? formatBidiText(
                                  `جرّب ${pendingExploreMove.san} في «ماذا لو؟»`,
                                  true
                                )
                              : `Try ${pendingExploreMove.san} in What-If`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Subtle What-If Reminder Tip */}
                  {!knownWhatIfDetour && !isLineFinishedInLearn && (
                    <div className="pt-2 border-t border-[var(--cm-border)] flex items-center gap-1.5 text-[11px] text-[var(--cm-text-muted)]">
                      <HelpCircle className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                      <span>
                        {isAr
                          ? `ميزة «ماذا لو؟» التلقائية: أمسك أي قطعة لـ${oppColorLabel} وحرّكها في أي لحظة لاختبار أي رد مختلف.`
                          : `Auto "What-If?": grab and move any ${oppColorLabel} piece at any moment to explore any alternative reply.`}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Interactive Move Trail */}
            <section className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-2 shadow-xs">
              {(() => {
                const trailBaseNodes = whatIfSandbox
                  ? whatIfSandbox.baseTreePath
                  : treePath;
                const sandboxSteps = whatIfSandbox?.steps ?? [];
                const totalPliesDisplayed =
                  trailBaseNodes.length + sandboxSteps.length;
                return (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <h3 className="font-bold text-[var(--cm-text)]">
                        {isAr ? 'تسلسل النقلات حتى الآن' : 'Move Sequence So Far'}
                      </h3>
                      <span className="font-mono text-[11px] text-[var(--cm-text-muted)]">
                        {totalPliesDisplayed}{' '}
                        {isAr
                          ? totalPliesDisplayed === 1
                            ? 'نقلة'
                            : 'نقلات'
                          : totalPliesDisplayed === 1
                          ? 'ply'
                          : 'plies'}
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className="flex flex-wrap items-center gap-1.5 min-h-[28px]"
                    >
                      {totalPliesDisplayed === 0 ? (
                        <span
                          dir={dir}
                          className="text-xs text-[var(--cm-text-muted)]"
                        >
                          {isAr
                            ? 'الوضعية الابتدائية — اضغط «تقدم / تكملة» للبدء.'
                            : 'Starting position — press "Next" to begin.'}
                        </span>
                      ) : (
                        <>
                          {trailBaseNodes.map((node, idx) => (
                            <span
                              key={`${node.id}-${idx}`}
                              className={`px-2 py-0.5 rounded font-mono text-xs ${
                                !whatIfSandbox &&
                                idx === trailBaseNodes.length - 1
                                  ? 'bg-[var(--accent)] text-[var(--accent-text)] font-bold'
                                  : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)]'
                              }`}
                            >
                              {node.color === 'white'
                                ? `${node.moveNumber}. `
                                : ''}
                              {node.san}
                            </span>
                          ))}
                          {sandboxSteps.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-bold">
                              {isAr ? 'ماذا لو؟' : 'What-If'}
                            </span>
                          )}
                          {sandboxSteps.map((step, idx) => (
                            <span
                              key={`wi-${step.ply}-${step.uci}-${idx}`}
                              className={`px-2 py-0.5 rounded font-mono text-xs border ${
                                idx === sandboxSteps.length - 1
                                  ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)] font-bold'
                                  : 'bg-[var(--accent-soft)] text-[var(--cm-text)] border-[var(--accent-border)]'
                              }`}
                            >
                              {step.color === 'white'
                                ? `${step.moveNumber}. `
                                : idx === 0
                                ? `${step.moveNumber}... `
                                : ''}
                              {step.san}
                            </span>
                          ))}
                        </>
                      )}
                    </div>
                  </>
                );
              })()}
            </section>
          </div>
        </div>

        {/* Course Builder & Replace-Confirmation Modal */}
        {adoptEligibility && (
          <CourseBuilderModal
            isOpen={isBuilderModalOpen}
            language={language}
            eligibility={adoptEligibility}
            defaultUserColor={course.userColor}
            existingAdoptedCourse={activeAdoptedCourse}
            personalGames={games}
            onClose={() => setIsBuilderModalOpen(false)}
            onCourseGenerated={handleAdoptedCourseCreated}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER 3: AUTOMATIC QUIZ MODE
  // =========================================================================
  const course = activeCompiledCourse.course;
  const totalQuizUserMoves = activeQuizLine
    ? activeQuizLine.nodesPath.filter((n) => n.color === userColor).length
    : 0;
  const completedQuizUserMoves = activeQuizLine
    ? activeQuizLine.nodesPath
        .slice(0, quizPlyIndex)
        .filter((n) => n.color === userColor).length
    : 0;
  const courseStatsAfterQuiz = computeCourseProgress(
    activeCompiledCourse.lines,
    progress
  );
  const nextUnfinishedLine = activeCompiledCourse.lines.find(
    (l) =>
      l.lineId !== activeQuizLine?.lineId &&
      !isOpeningLineCompleted(progress, l.lineId)
  );

  return (
    <div
      dir={dir}
      data-testid="openings-trainer-quiz"
      className="space-y-3 max-w-[1320px] mx-auto"
    >
      {/* Top Quiz Header */}
      <div className="p-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="quiz-back-to-lines-btn"
            onClick={() => {
              quizReqSeqRef.current++;
              setScreen('catalog');
            }}
            className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)] shrink-0"
          >
            {isAr ? (
              <ArrowRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowLeft className="w-3.5 h-3.5" />
            )}
            <span>{isAr ? 'اللاينات' : 'Lines'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border border-[var(--sem-good-border)]/40 text-[10px] font-extrabold">
              {isAr ? 'وضع الاختبار' : 'Quiz Mode'}
            </span>
            <span className="text-xs font-bold text-[var(--cm-text)] truncate">
              {formatBidiText(
                activeQuizLine?.title[language] ?? course.title[language],
                isAr
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeQuizLine && (
            <button
              type="button"
              onClick={() =>
                startGuidedLesson(course.id, activeQuizLine.lineId)
              }
              className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isAr ? 'مراجعة الدرس' : 'Review Lesson'}</span>
            </button>
          )}
          {activeQuizLine && (
            <button
              type="button"
              onClick={() =>
                startQuizForLine(course.id, activeQuizLine.lineId)
              }
              className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-xs font-semibold text-[var(--cm-text)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة' : 'Restart'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Split: Quiz Board + Quiz Coach Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 flex flex-col items-center gap-3">
          <div className="w-full max-w-[480px] mx-auto">
            <ChessBoard
              fen={quizFen}
              orientation={course.userColor}
              interactive={
                quizStatus === 'playing' &&
                !quizCheckingMove &&
                expectedQuizNode?.color === userColor
              }
              language={language}
              onMove={handleQuizBoardMove}
              lastMoveUci={quizLastMoveUci}
              arrows={[]}
              showArrows={false}
              highlightSquares={quizHighlightSquares}
              flashSquare={flashSquare}
              allowUserArrows={false}
            />
          </div>

          {/* Quiz Progress & Hint Bar */}
          {quizStatus === 'playing' && (
            <div className="w-full max-w-[480px] mx-auto flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] shadow-xs">
              <div className="text-xs font-bold text-[var(--cm-text)] tabular-nums">
                {isAr
                  ? `نقلاتك الصحيحة: ${completedQuizUserMoves} / ${totalQuizUserMoves}`
                  : `Your Moves: ${completedQuizUserMoves} / ${totalQuizUserMoves}`}
              </div>

              <button
                type="button"
                data-testid="quiz-hint-btn"
                disabled={
                  quizCheckingMove || expectedQuizNode?.color !== userColor
                }
                onClick={() => setQuizHintActive(true)}
                className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] hover:opacity-90 disabled:opacity-40 text-xs font-extrabold"
              >
                <Lightbulb className="w-4 h-4" />
                <span>{isAr ? 'تلميح' : 'Hint'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Quiz Coach & Feedback Column */}
        <div className="lg:col-span-6 space-y-3">
          {quizStatus === 'passed' ? (
            <section
              data-testid="quiz-passed-card"
              className="p-5 rounded-xl border border-[var(--sem-good-border)]/50 bg-[var(--cm-card-elevated)] shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border border-[var(--sem-good-border)] flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[var(--sem-good-text)]">
                    {isAr
                      ? 'تهانينا! اجتزت الاختبار بنجاح ✓'
                      : 'Congratulations! Quiz Passed ✓'}
                  </h2>
                  <p className="text-xs text-[var(--cm-text-muted)]">
                    {isAr
                      ? `تم حفظ اللاين كمكتمل محلياً — تقدمك الآن في ${course.title.ar}: ${courseStatsAfterQuiz.completedCount}/${courseStatsAfterQuiz.totalCount} (${courseStatsAfterQuiz.percentage}%)`
                      : `Line saved as completed locally — your ${course.title.en} progress: ${courseStatsAfterQuiz.completedCount}/${courseStatsAfterQuiz.totalCount} (${courseStatsAfterQuiz.percentage}%)`}
                  </p>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--sem-good-border)] transition-all duration-300"
                  style={{ width: `${courseStatsAfterQuiz.percentage}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {nextUnfinishedLine && (
                  <button
                    type="button"
                    data-testid="quiz-next-line-btn"
                    onClick={() =>
                      startGuidedLesson(course.id, nextUnfinishedLine.lineId)
                    }
                    className="cm-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {isAr ? 'تعلّم اللاين التالي' : 'Learn Next Line'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setScreen('catalog')}
                  className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
                >
                  <Check className="w-3.5 h-3.5 text-[var(--sem-good-text)]" />
                  <span>
                    {isAr ? 'العودة لقائمة اللاينات' : 'Back to Lines'}
                  </span>
                </button>

                {activeQuizLine && (
                  <button
                    type="button"
                    onClick={() =>
                      startQuizForLine(course.id, activeQuizLine.lineId)
                    }
                    className="cm-press inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-xs font-semibold text-[var(--cm-text)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إعادة الاختبار' : 'Retry Quiz'}</span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section className="p-4 rounded-xl border border-[var(--cm-border)] border-s-[4px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)] shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
                  <Target className="w-4 h-4 shrink-0" />
                  <span>
                    {isAr ? 'اختبار اللاين بدون مساعدة' : 'Memory Quiz'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                  {isAr ? 'بدون أسهم' : 'Arrows Hidden'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--cm-text)] leading-relaxed">
                {quizCheckingMove
                  ? isAr
                    ? 'جارٍ فحص نقلتك عبر Stockfish...'
                    : 'Checking your move with Stockfish...'
                  : expectedQuizNode?.color === userColor
                  ? isAr
                    ? `العب نقلة ${userColorLabel} الصحيحة التي تعلّمتها في هذا اللاين.`
                    : `Play the ${userColorLabel} move you learned in this line.`
                  : isAr
                  ? `يلعب ${oppColorLabel} نقلته...`
                  : `${oppColorLabel} is playing...`}
              </p>

              {/* Checking Spinner */}
              {quizCheckingMove && (
                <div className="p-2.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>
                    {isAr
                      ? 'جارٍ التحقق من جودة النقلة...'
                      : 'Evaluating move soundness...'}
                  </span>
                </div>
              )}

              {/* Quiz Feedback Box */}
              {quizFeedback && !quizCheckingMove && (
                <div
                  data-testid="quiz-feedback-banner"
                  data-feedback-kind={quizFeedback.kind}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                    quizFeedback.kind === 'correct'
                      ? 'border-[var(--sem-good-border)]/45 bg-[var(--sem-good-bg)] text-[var(--sem-good-text)]'
                      : quizFeedback.kind === 'playable_not_learned'
                      ? 'border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)]'
                      : 'border-[var(--sem-bad-border)]/50 bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)]'
                  }`}
                >
                  {quizFeedback.kind === 'correct' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : quizFeedback.kind === 'playable_not_learned' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{formatBidiText(quizFeedback.text, isAr)}</span>
                </div>
              )}

              {/* Conceptual Spoiler-Free Hint Box (highlights piece square ONLY!) */}
              {quizHintActive &&
                expectedQuizNode &&
                expectedQuizNode.color === userColor && (
                  <div
                    data-testid="quiz-hint-box"
                    className="p-3 rounded-xl border border-[var(--sem-warn-border)]/45 bg-[var(--sem-warn-bg)] space-y-1"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--sem-warn-text)]">
                      <Lightbulb className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'تلميح فكري:' : 'Conceptual Hint:'}</span>
                    </div>
                    <p className="text-xs text-[var(--cm-text)] leading-relaxed">
                      {resolveNodeQuizHint(expectedQuizNode, language)}
                    </p>
                  </div>
                )}
            </section>
          )}

          {/* Quiz Played Moves Progress Strip */}
          {activeQuizLine && (
            <section className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-2 shadow-xs">
              <h3 className="text-xs font-bold text-[var(--cm-text)]">
                {isAr ? 'النقلات الملعوبة في الاختبار' : 'Played Quiz Moves'}
              </h3>
              <div dir="ltr" className="flex flex-wrap items-center gap-1.5">
                {activeQuizLine.nodesPath
                  .slice(0, quizPlyIndex)
                  .map((node, idx) => (
                    <span
                      key={`q-${node.id}-${idx}`}
                      className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] font-mono text-xs text-[var(--cm-text)]"
                    >
                      {node.color === 'white' ? `${node.moveNumber}. ` : ''}
                      {node.san}
                    </span>
                  ))}
                {quizPlyIndex === 0 && (
                  <span
                    dir={dir}
                    className="text-xs text-[var(--cm-text-muted)]"
                  >
                    {isAr
                      ? 'بانتظار النقلة الأولى...'
                      : 'Waiting for the first move...'}
                  </span>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

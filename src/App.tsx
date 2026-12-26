import React, {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Download,
  FileUp,
  GitBranch,
  Globe,
  GraduationCap,
  Keyboard,
  Layers,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AnalyzedGame,
  AppLanguage,
  GamePhase,
  GlobalPlatformScope,
  RatedFilterMode,
  TacticalSubTheme,
  TimeClass,
  TrainingPuzzle,
} from './types/chess';
import {
  formatGamesCount,
  formatPuzzlesCount,
  formatTimeClassLabel,
  localizeFallbackOpeningName,
} from './utils/i18nHelpers';
import {
  checkAndResetDataForNewAppVersion,
  clearAllDatabase,
  clearAnalysisSession,
  clearPositionCache,
  exportDatabaseAsJson,
  getAllGamesFromDb,
  getAllPuzzlesFromDb,
  getMetaValue,
  getPositionCacheCount,
  ImportSummary,
  loadActiveAnalysisSessionFromDbOrStorage,
  performFullAppReset,
  saveAnalysisSessionToDb,
  saveGamesBatchToDb,
  saveGameToDb,
  saveMetaValue,
  savePuzzlesBatchToDb,
  saveSinglePuzzleToDb,
  setAnalysisSessionRunningState,
  validateAndMergeBackupData,
} from './services/db';
import {
  fetchLichessUserGames,
  formatGameTimestampAr,
  getLatestGameTimestamp,
} from './services/lichessApi';
import { fetchChessComUserGames } from './services/chessComApi';
import {
  getEngineRuntimeStatus,
  reportVerifiedNativeStockfishStatus,
  stockfishService,
  subscribeEngineRuntimeStatus,
  verifyStockfishBackendOnce,
} from './services/stockfishEngine';
import { parallelStockfishPool } from './services/parallelAnalysisPool';
import {
  mapNativeStatusToTelemetryWorkers,
  nativeBackgroundAnalysis,
  NativeJobStatus,
} from './services/nativeBackgroundAnalysis';
import { AvailableAppUpdate, checkForAppUpdate } from './services/appUpdater';
import { initLichessOpeningsDb } from './utils/lichessOpeningsDb';
import {
  CURRENT_ENGINE_VERSION,
  EngineRuntimeStatus,
  resolveEngineStatusBadge,
} from './utils/uciEvalParser';
import {
  AnalysisPerformanceSnapshot,
  clampWorkerCount,
  computePerformanceMetrics,
  detectIsMobileDevice,
  getWorkerLimits,
  isCompletionProgressText,
  prepareNewestFirstQueue,
  resolvePerformancePanelDisplay,
  resolveWorkerCounters,
} from './utils/analysisPoolConfig';
import {
  buildAnalyzedGame,
  parseMultiGamePgnText,
  RawLichessGameInput,
} from './utils/gameParser';
import {
  buildPersonalTrainingPlan,
  extractRegretMoments,
  generatePuzzlesFromGames,
  PuzzleAttemptOutcome,
  returnPuzzleToActiveTraining,
  updatePuzzleSpacedRepetition,
} from './utils/mistakeClassifier';
import { computeComprehensiveAnalytics } from './utils/analyticsEngine';
const GameAnalysisView = lazy(() =>
  import('./components/GameAnalysisView').then((m) => ({ default: m.GameAnalysisView }))
);
const PuzzlesTrainerView = lazy(() =>
  import('./components/PuzzlesTrainerView').then((m) => ({ default: m.PuzzlesTrainerView }))
);
const TrainingAndRegretView = lazy(() =>
  import('./components/TrainingAndRegretView').then((m) => ({
    default: m.TrainingAndRegretView,
  }))
);
const OpeningsAnalyticsView = lazy(() =>
  import('./components/analytics/OpeningsAnalyticsView').then((m) => ({
    default: m.OpeningsAnalyticsView,
  }))
);
const MistakesAnalyticsView = lazy(() =>
  import('./components/analytics/MistakesAnalyticsView').then((m) => ({
    default: m.MistakesAnalyticsView,
  }))
);
const TacticsAndStrategyView = lazy(() =>
  import('./components/analytics/TacticsAndStrategyView').then((m) => ({
    default: m.TacticsAndStrategyView,
  }))
);
const TimeAndPsychologyView = lazy(() =>
  import('./components/analytics/TimeAndPsychologyView').then((m) => ({
    default: m.TimeAndPsychologyView,
  }))
);
const ExplorerBoardView = lazy(() =>
  import('./components/ExplorerBoardView').then((m) => ({ default: m.ExplorerBoardView }))
);
const PersonalOpeningTreeView = lazy(() =>
  import('./components/PersonalOpeningTreeView').then((m) => ({
    default: m.PersonalOpeningTreeView,
  }))
);
const OpeningsTrainerView = lazy(() =>
  import('./components/OpeningsTrainerView').then((m) => ({ default: m.OpeningsTrainerView }))
);
import { ChessPieceSvg } from './components/ChessPiecesSvg';
import { AnalysisPerformancePanel } from './components/AnalysisPerformancePanel';
import { ChessMindLogo } from './components/ChessMindLogo';
import { DailyReadinessCard } from './components/DailyReadinessCard';
import { AppUpdateModal } from './components/AppUpdateModal';
import { MoveClassificationsSummaryCard } from './components/MoveClassificationsSummaryCard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ShortcutsHelpModal } from './components/ShortcutsHelpModal';
import { OverviewPulseStrip } from './components/OverviewPulseStrip';
import { isEditableEventTarget, QuickCommandPayload } from './utils/phase2Commands';
import { countActivePendingPuzzles } from './utils/puzzleTrainerState';
import { formatScopeFilterSummary, OpeningColorFilter } from './utils/phase2Helpers';
import { CoachInsightAction } from './utils/coachInsightsEngine';
import { playBatchCompleteChime } from './utils/chessSound';
import {
  BOARD_PALETTES,
  PIECE_STYLES,
  useBoardAppearance,
} from './utils/boardPolish';
import { buildPlayerCoachProfile } from './utils/playerCoachProfile';
import { matchesRatedFilter } from './utils/ratedFilter';
import {
  AppBackStateSnapshot,
  computeAppBackDepth,
  resolveBackAction,
  resolveRootBackPress,
} from './utils/backNavigation';

type MainTab =
  | 'overview'
  | 'openings_trainer'
  | 'openings'
  | 'opening_tree'
  | 'mistakes'
  | 'tactics'
  | 'time_tilt'
  | 'explorer';

const ALL_TIME_CLASSES: TimeClass[] = ['rapid', 'blitz', 'bullet', 'classical'];

export default function App() {
  // Theme & Language state (Dark/Light + AR/EN RTL/LTR)
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [language, setLanguage] = useState<AppLanguage>('ar');
  const languageRef = useRef<AppLanguage>(language);
  languageRef.current = language;
  const isAr = language === 'ar';
  const { boardPalette, pieceStyle, setBoardPalette, setPieceStyle } = useBoardAppearance();
  const [availableUpdate, setAvailableUpdate] = useState<AvailableAppUpdate | null>(null);

  useEffect(() => {
    let cancelled = false;
    void checkForAppUpdate().then((update) => {
      if (!cancelled && update) {
        setAvailableUpdate(update);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // Persistent state from IndexedDB
  const [games, setGames] = useState<AnalyzedGame[]>([]);
  const [puzzles, setPuzzles] = useState<TrainingPuzzle[]>([]);
  const gamesRef = useRef<AnalyzedGame[]>([]);
  gamesRef.current = games;
  const puzzlesRef = useRef<TrainingPuzzle[]>([]);
  puzzlesRef.current = puzzles;

  // Collapsible Top Account & Fetch Drawer (Mobile-First, NOT sticky/fixed so it never covers content)
  const [isFetchPanelOpen, setIsFetchPanelOpen] = useState<boolean>(true);

  // Dual-Platform Usernames & Fetch Filters
  const [username, setUsername] = useState<string>(''); // Lichess username
  const [chessComUsername, setChessComUsername] = useState<string>(''); // Chess.com username
  const linkedUsernames = useMemo(
    () => [username, chessComUsername].filter(Boolean),
    [username, chessComUsername]
  );
  // Cached PlayerCoachProfile computed ONCE when games/puzzles change (zero per-ply overhead)
  const playerCoachProfile = useMemo(
    () => buildPlayerCoachProfile(games, puzzles, linkedUsernames),
    [games, puzzles, linkedUsernames]
  );
  const [maxGames, setMaxGames] = useState<number>(0); // 0 = Full Archive (no limit)
  const [fetchSpeeds, setFetchSpeeds] = useState<TimeClass[]>(['rapid']);
  const [fetchRatedFilter, setFetchRatedFilter] = useState<RatedFilterMode>('all');
  const [selectedColor, setSelectedColor] = useState<'all' | 'white' | 'black'>(
    'all'
  );
  const [periodDays, setPeriodDays] = useState<'all' | 7 | 30 | 90 | 365>('all');
  const [stockfishDepth, setStockfishDepth] = useState<number>(14); // Default: Standard Depth 14, MultiPV=1 (15/17/19 also available)
  const [engineRuntimeStatus, setEngineRuntimeStatus] = useState<EngineRuntimeStatus>(
    () => getEngineRuntimeStatus()
  );

  useEffect(() => {
    return subscribeEngineRuntimeStatus((next) => {
      setEngineRuntimeStatus(next);
    });
  }, []);

  useEffect(() => {
    if (isFetchPanelOpen && engineRuntimeStatus.backend === 'idle') {
      void verifyStockfishBackendOnce();
    }
  }, [isFetchPanelOpen, engineRuntimeStatus.backend]);

  const settingsEngineBadge = useMemo(
    () =>
      resolveEngineStatusBadge({
        language,
        runtimeStatus: engineRuntimeStatus,
        configuredDepth: stockfishDepth,
      }),
    [language, engineRuntimeStatus, stockfishDepth]
  );

  // Device-aware Parallel Engine Settings (Mobile: default 2, range 1..4; Desktop: default 2, range 1..6)
  const workerLimits = useMemo(
    () =>
      getWorkerLimits(
        detectIsMobileDevice({
          isNativeMobile: nativeBackgroundAnalysis.isNativeAndroid(),
        })
      ),
    []
  );
  const defaultWorkerCount = workerLimits.defaultWorkers;
  const [workerCount, setWorkerCount] = useState<number>(defaultWorkerCount);
  const workerCountRef = useRef<number>(workerCount);
  workerCountRef.current = workerCount;
  const [usePositionCache, setUsePositionCache] = useState<boolean>(false);
  const [cachedPositionsCount, setCachedPositionsCount] = useState<number>(0);

  // Global Scope Bar State (Platform Mode + Multi-Select Time Controls + Rated Filter)
  const [globalPlatformScope, setGlobalPlatformScope] =
    useState<GlobalPlatformScope>('all');
  const [globalTimeClasses, setGlobalTimeClasses] =
    useState<TimeClass[]>(ALL_TIME_CLASSES);
  const [globalRatedFilter, setGlobalRatedFilter] =
    useState<RatedFilterMode>('all');

  // Analysis Batch Execution State + Screen Wake Lock API + Live Telemetry
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isNativeBackgroundMode, setIsNativeBackgroundMode] =
    useState<boolean>(false);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockSupported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    Boolean((navigator as any).wakeLock?.request);
  const wakeLockSentinelRef = useRef<any>(null);
  const isPausedRef = useRef<boolean>(false);
  const cancelRequestedRef = useRef<boolean>(false);
  const hasCheckedAutoResumeRef = useRef<boolean>(false);
  const isNativeBatchActiveRef = useRef<boolean>(false);
  const nativeSessionCtxRef = useRef<{
    jobId: string;
    username: string;
    depth: number;
    totalInitial: number;
    skippedCount: number;
    useCache: boolean;
    startedAtMs: number;
    rawGamesById: Map<string, RawLichessGameInput>;
    remainingQueue: RawLichessGameInput[];
    completedCount: number;
    isAutoResumed: boolean;
  } | null>(null);
  const nativeSyncPromiseRef = useRef<Promise<{
    nativeJobActive: boolean;
    isPaused: boolean;
    consumedCount: number;
  }> | null>(null);
  const nativeSyncRerunRequestedRef = useRef<boolean>(false);

  const [autoResumeBanner, setAutoResumeBanner] = useState<{
    username: string;
    remainingCount: number;
    alreadySavedCount: number;
  } | null>(null);
  const [progressText, setProgressText] = useState<string>('');
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [totalToAnalyze, setTotalToAnalyze] = useState<number>(0);
  const [analysisTelemetry, setAnalysisTelemetry] =
    useState<AnalysisPerformanceSnapshot | null>(null);
  const [hasRunAnalysisInSession, setHasRunAnalysisInSession] =
    useState<boolean>(false);
  const [isPerfBannerDismissed, setIsPerfBannerDismissed] =
    useState<boolean>(false);
  const [apiErrorBanner, setApiErrorBanner] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [updateResetNotice, setUpdateResetNotice] = useState<boolean>(false);
  const [syncNotification, setSyncNotification] = useState<{
    messageAr: string;
    newCount: number;
    latestTimestampMs: number | null;
    pendingNewRawGames: RawLichessGameInput[];
  } | null>(null);

  // Navigation & Active View State
  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [visualTab, setVisualTab] = useState<MainTab>('overview');
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isScopeBarExpanded, setIsScopeBarExpanded] = useState<boolean>(false);
  const [isStartupHydrated, setIsStartupHydrated] = useState<boolean>(false);
  const [openingsBackDepth, setOpeningsBackDepth] = useState<number>(0);
  const openingsBackHandlerRef = useRef<(() => boolean) | null>(null);
  const [exitPromptToast, setExitPromptToast] = useState<boolean>(false);
  const lastRootBackPressMsRef = useRef<number | null>(null);
  const programmaticBackTargetRef = useRef<number | null>(null);
  const currentHistoryDepthRef = useRef<number>(-1);
  const [hasWebUserGesture, setHasWebUserGesture] = useState<boolean>(false);
  const [completionToast, setCompletionToast] = useState<{
    message: string;
  } | null>(null);
  const [selectedGameForAnalysis, setSelectedGameForAnalysis] = useState<{
    game: AnalyzedGame;
    initialPly?: number;
  } | null>(null);

  const registerOpeningsBackHandler = useCallback(
    (handler: (() => boolean) | null, depth: number) => {
      openingsBackHandlerRef.current = handler;
      setOpeningsBackDepth(depth);
    },
    []
  );

  // Single source of truth for active/configured worker counts across Settings & Performance card
  const workerCounters = useMemo(
    () =>
      resolveWorkerCounters({
        configuredWorkers: workerCount,
        maxWorkers: workerLimits.maxWorkers,
        isAnalyzing,
        telemetry: analysisTelemetry,
      }),
    [workerCount, workerLimits.maxWorkers, isAnalyzing, analysisTelemetry]
  );

  const navigateToTab = (tab: MainTab) => {
    setVisualTab(tab);
    setIsNavDrawerOpen(false);
    startTransition(() => {
      setIsFetchPanelOpen(false);
      setSelectedGameForAnalysis(null);
      setActiveTab(tab);
    });
  };
  const [isReanalyzingSingle, setIsReanalyzingSingle] = useState<boolean>(false);
  const [reanalyzeSingleText, setReanalyzeSingleText] = useState<string>('');

  // Quick Warmup & Puzzle filter jump state (integrated inside Tactics tab)
  const [warmupMode, setWarmupMode] = useState<boolean>(false);
  const [puzzleFilterTheme, setPuzzleFilterTheme] = useState<
    TacticalSubTheme | 'all'
  >('all');
  const [puzzleFilterPhase, setPuzzleFilterPhase] = useState<GamePhase | 'all'>(
    'all'
  );
  const [customTrainingSession, setCustomTrainingSession] = useState<{
    title: string;
    puzzles: TrainingPuzzle[];
  } | null>(null);
  const [openingsFilterRequest, setOpeningsFilterRequest] = useState<{
    query: string;
    exactFamilyName?: string;
    color: OpeningColorFilter;
    nonce: number;
  } | null>(null);

  const handleCoachInsightAction = useCallback(
    (action: CoachInsightAction) => {
      switch (action.kind) {
        case 'open_opening':
          if (action.ratedOnly) {
            setGlobalRatedFilter('rated');
          }
          setOpeningsFilterRequest({
            query: action.familyName || action.eco || action.openingName,
            exactFamilyName: action.familyName,
            color: action.color,
            nonce: Date.now(),
          });
          navigateToTab('openings');
          break;
        case 'open_openings_trainer':
          navigateToTab('openings_trainer');
          break;
        case 'open_tactics_phase':
          setWarmupMode(false);
          setCustomTrainingSession(null);
          setPuzzleFilterTheme('all');
          setPuzzleFilterPhase(action.phase);
          navigateToTab('tactics');
          break;
        case 'open_tactics_theme':
          setWarmupMode(false);
          setCustomTrainingSession(null);
          setPuzzleFilterPhase('all');
          setPuzzleFilterTheme(action.theme);
          navigateToTab('tactics');
          break;
        case 'open_games_drawer':
          setGamesDrawer({
            title:
              languageRef.current === 'ar'
                ? action.drawerTitleAr
                : action.drawerTitleEn,
            gameIds: action.gameIds,
          });
          break;
      }
    },
    []
  );

  // Close Navigation Drawer on Escape key
  useEffect(() => {
    if (!isNavDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsNavDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isNavDrawerOpen]);

  // Non-blocking background hydration of the full ~3,500+ Lichess Chess Openings DB (IndexedDB-cached)
  useEffect(() => {
    void initLichessOpeningsDb();
  }, []);

  // Track whenever an analysis run starts in this session and restore the banner
  useEffect(() => {
    if (isAnalyzing) {
      setHasRunAnalysisInSession(true);
      setIsPerfBannerDismissed(false);
    }
  }, [isAnalyzing]);

  // Auto-dismiss batch completion toast after 8 seconds
  useEffect(() => {
    if (!completionToast) return;
    const timer = window.setTimeout(() => {
      setCompletionToast(null);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [completionToast]);

  // Auto-dismiss "press back again to exit" toast after 2 seconds
  useEffect(() => {
    if (!exitPromptToast) return;
    const timer = window.setTimeout(() => {
      setExitPromptToast(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [exitPromptToast]);

  // Drill-down modal for clickable statistical numbers
  const [gamesDrawer, setGamesDrawer] = useState<{
    title: string;
    gameIds: string[];
  } | null>(null);

  const pgnFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportInputRef = useRef<HTMLInputElement | null>(null);

  // Screen Wake Lock API management while batch analysis is active (with visibilitychange re-request)
  const acquireWakeLock = async () => {
    try {
      if (
        typeof navigator !== 'undefined' &&
        'wakeLock' in navigator &&
        (navigator as any).wakeLock?.request
      ) {
        if (wakeLockSentinelRef.current && !wakeLockSentinelRef.current.released) {
          setWakeLockActive(true);
          return;
        }
        const sentinel = await (navigator as any).wakeLock.request('screen');
        wakeLockSentinelRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.('release', () => {
          wakeLockSentinelRef.current = null;
          setWakeLockActive(false);
        });
      }
    } catch {
      // Quietly handle unsupported browsers or battery-saver rejections
      wakeLockSentinelRef.current = null;
      setWakeLockActive(false);
    }
  };

  const releaseWakeLock = async () => {
    try {
      if (wakeLockSentinelRef.current) {
        await wakeLockSentinelRef.current.release();
        wakeLockSentinelRef.current = null;
      }
    } catch {
      // ignore
    } finally {
      setWakeLockActive(false);
    }
  };

  useEffect(() => {
    if (!isAnalyzing || isPaused) {
      releaseWakeLock();
      return;
    }

    acquireWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquireWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [isAnalyzing, isPaused]);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      saveMetaValue('dark_mode', next);
      return next;
    });
  };

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const next: AppLanguage = prev === 'ar' ? 'en' : 'ar';
      languageRef.current = next;
      saveMetaValue('app_language', next);
      return next;
    });
  };

  const handleWorkerCountChange = (nextCount: number) => {
    const clamped = clampWorkerCount(nextCount, workerLimits.maxWorkers);
    setWorkerCount(clamped);
    saveMetaValue('analysis_worker_count', clamped);
  };

  const handlePositionCacheToggle = (enabled: boolean) => {
    setUsePositionCache(enabled);
    saveMetaValue('analysis_position_cache_enabled', enabled);
  };

  const handleClearPositionCache = async () => {
    await clearPositionCache();
    setCachedPositionsCount(0);
  };

  const handleCancelAutoResumeSession = () => {
    cancelRequestedRef.current = true;
    isPausedRef.current = false;
    isNativeBatchActiveRef.current = false;
    nativeSessionCtxRef.current = null;
    setIsNativeBackgroundMode(false);
    parallelStockfishPool.terminateAll();
    void nativeBackgroundAnalysis.stop(true);
    setIsPaused(false);
    setIsAnalyzing(false);
    setCompletionToast(null);
    setAutoResumeBanner(null);
    setProgressText(
      isAr
        ? 'تم إلغاء استكمال جلسة التحليل وحذف قائمة الانتظار بناءً على طلبك.'
        : 'Batch analysis session cancelled and queue cleared.'
    );
    clearAnalysisSession();
  };

  /**
   * Maps a live `NativeJobStatus` from `AnalysisForegroundService` into `AnalysisPerformanceSnapshot`
   * so the Monitoring Panel updates smoothly both during live streaming and on resume.
   */
  const applyNativeTelemetrySnapshot = (status: NativeJobStatus) => {
    const overallTotal = Math.max(
      status.overallTotal || status.totalCount || 0,
      status.overallCompleted || status.completedCount || 0
    );
    if (overallTotal <= 0) return;

    const ctx = nativeSessionCtxRef.current;
    const elapsedMs =
      typeof status.elapsedMs === 'number' && status.elapsedMs > 0
        ? status.elapsedMs
        : ctx
        ? Math.max(0, Date.now() - ctx.startedAtMs)
        : 0;

    const configured = clampWorkerCount(
      status.configuredWorkers ?? workerCountRef.current,
      workerLimits.maxWorkers
    );
    const mappedWorkers = mapNativeStatusToTelemetryWorkers(status, configured);

    const snapshot = computePerformanceMetrics({
      analyzedCount: status.overallCompleted ?? status.completedCount ?? 0,
      totalCount: overallTotal,
      elapsedMs,
      configuredWorkers: configured,
      cacheEnabled: Boolean(ctx?.useCache),
      cacheHits: status.cacheHits ?? 0,
      cacheMisses: status.cacheMisses ?? 0,
      engineId: status.engineId || 'Stockfish ARM64',
      hashMb: status.hashMb || 32,
      depth: status.depth || ctx?.depth || stockfishDepth,
      workers: mappedWorkers,
    });
    setAnalysisTelemetry(snapshot);
  };

  /**
   * Serialized single-flight synchronization between `AnalysisForegroundService` disk results
   * (`filesDir/native_analysis_results/*.json`) and TypeScript post-processing + IndexedDB storage.
   * Safe to trigger concurrently from startup, `appStateChange` (`isActive: true`), `visibilitychange`,
   * live `nativeGameCompleted` events, and `nativeBatchFinished`.
   */
  const syncNativeAnalysisState = async (
    baseOverrides?: {
      savedGames?: AnalyzedGame[];
      savedPuzzles?: TrainingPuzzle[];
    }
  ): Promise<{
    nativeJobActive: boolean;
    isPaused: boolean;
    consumedCount: number;
  }> => {
    if (!nativeBackgroundAnalysis.isNativeAndroid()) {
      return { nativeJobActive: false, isPaused: false, consumedCount: 0 };
    }

    if (nativeSyncPromiseRef.current) {
      nativeSyncRerunRequestedRef.current = true;
      return nativeSyncPromiseRef.current;
    }

    const runSyncLoop = async (): Promise<{
      nativeJobActive: boolean;
      isPaused: boolean;
      consumedCount: number;
    }> => {
      let totalConsumed = 0;
      let latestOutcome = {
        nativeJobActive: false,
        isPaused: false,
        consumedCount: 0,
      };

      do {
        nativeSyncRerunRequestedRef.current = false;

        let status = await nativeBackgroundAnalysis.getJobStatus();
        if (status?.nativeEngineAvailable) {
          reportVerifiedNativeStockfishStatus(
            status.engineId || 'Stockfish ARM64',
            status.depth || null
          );
        }

        // Hydrate session context from IndexedDB if WebView cold-started while native service was active/finished
        if (!nativeSessionCtxRef.current) {
          const persistedSession =
            await loadActiveAnalysisSessionFromDbOrStorage<RawLichessGameInput>();
          if (
            persistedSession &&
            Array.isArray(persistedSession.pendingGames) &&
            persistedSession.pendingGames.length > 0
          ) {
            const rawMap = new Map<string, RawLichessGameInput>();
            for (const rg of persistedSession.pendingGames) {
              if (rg?.gameId) rawMap.set(rg.gameId, rg);
            }
            const totalInit =
              persistedSession.totalInitialGames ||
              persistedSession.pendingGames.length;
            const alreadyDone = Math.max(
              0,
              totalInit - persistedSession.pendingGames.length
            );
            nativeSessionCtxRef.current = {
              jobId: status?.jobId || '',
              username: persistedSession.username || '',
              depth: persistedSession.stockfishDepth || status?.depth || 14,
              totalInitial: totalInit,
              skippedCount: 0,
              useCache: usePositionCache,
              startedAtMs: status?.startedAtMs || persistedSession.updatedAt || Date.now(),
              rawGamesById: rawMap,
              remainingQueue: [...persistedSession.pendingGames],
              completedCount: alreadyDone,
              isAutoResumed: true,
            };
          }
        }

        const updatedGamesMap = new Map<string, AnalyzedGame>();
        for (const g of baseOverrides?.savedGames ?? gamesRef.current) {
          updatedGamesMap.set(g.gameId, g);
        }
        const existingPuzzlesMap = new Map<string, TrainingPuzzle>();
        for (const p of baseOverrides?.savedPuzzles ?? puzzlesRef.current) {
          existingPuzzlesMap.set(p.id, p);
        }

        // Drain all completed game evaluation JSON files from native disk in safe chunks
        while (!cancelRequestedRef.current) {
          const chunk = await nativeBackgroundAnalysis.consumeCompletedResults({
            maxGames: 25,
            autoDelete: false,
          });
          if (!chunk.results || chunk.results.length === 0) {
            break;
          }

          const ctx = nativeSessionCtxRef.current;
          const newlyAnalyzed: AnalyzedGame[] = [];
          const consumedFileNames: string[] = [];
          const completedIdsInChunk = new Set<string>();

          for (const item of chunk.results) {
            if (!item || !item.gameId) {
              if (item?.fileName) consumedFileNames.push(item.fileName);
              continue;
            }
            const rawGame = ctx?.rawGamesById.get(item.gameId);
            if (!rawGame) {
              // Orphaned result from an older cleared queue -> safe to delete file
              consumedFileNames.push(item.fileName || item.gameId);
              continue;
            }

            const analyzedGame = buildAnalyzedGame(
              rawGame,
              Array.isArray(item.plyEvals) ? item.plyEvals : [],
              'Stockfish WASM',
              {
                analysisDepth: item.depth || ctx?.depth || stockfishDepth,
                engineBackend: 'stockfish',
              }
            );
            newlyAnalyzed.push(analyzedGame);
            updatedGamesMap.set(analyzedGame.gameId, analyzedGame);
            completedIdsInChunk.add(analyzedGame.gameId);
            consumedFileNames.push(item.fileName || item.gameId);
          }

          if (newlyAnalyzed.length > 0) {
            await saveGamesBatchToDb(newlyAnalyzed);

            const newlyExtractedPuzzles = generatePuzzlesFromGames(
              newlyAnalyzed,
              existingPuzzlesMap
            );
            if (newlyExtractedPuzzles.length > 0) {
              for (const p of newlyExtractedPuzzles) {
                existingPuzzlesMap.set(p.id, p);
              }
              await savePuzzlesBatchToDb(newlyExtractedPuzzles);
            }

            if (ctx) {
              ctx.remainingQueue = ctx.remainingQueue.filter(
                (g) => !completedIdsInChunk.has(g.gameId)
              );
              ctx.completedCount = Math.max(
                ctx.completedCount,
                ctx.totalInitial - ctx.remainingQueue.length
              );
              await saveAnalysisSessionToDb({
                isAnalyzing: ctx.remainingQueue.length > 0 && !isPausedRef.current,
                username: ctx.username,
                stockfishDepth: ctx.depth,
                totalInitialGames: ctx.totalInitial,
                pendingGameIds: ctx.remainingQueue.map((g) => g.gameId),
                pendingGames: ctx.remainingQueue,
                updatedAt: Date.now(),
              });
            }

            totalConsumed += newlyAnalyzed.length;

            const sortedGamesSnapshot = Array.from(updatedGamesMap.values()).sort(
              (a, b) => b.createdAt - a.createdAt
            );
            const puzzlesSnapshot = Array.from(existingPuzzlesMap.values());
            gamesRef.current = sortedGamesSnapshot;
            puzzlesRef.current = puzzlesSnapshot;

            const latestGame = newlyAnalyzed[newlyAnalyzed.length - 1];
            const doneCount = ctx
              ? ctx.completedCount
              : status?.overallCompleted || newlyAnalyzed.length;
            const totalCount = ctx
              ? ctx.totalInitial
              : status?.overallTotal || doneCount;
            const progAr = languageRef.current === 'ar';

            startTransition(() => {
              setGames(sortedGamesSnapshot);
              if (newlyExtractedPuzzles.length > 0) {
                setPuzzles(puzzlesSnapshot);
              }
              setTotalToAnalyze(totalCount);
              setCompletedCount(doneCount);
              setProgressText(
                progAr
                  ? `تم تحليل وحفظ ${doneCount}/${totalCount} مباراة (آخر مباراة: ${latestGame.gameId} — دقة ${latestGame.userAccuracy}%)`
                  : `Analyzed & saved ${doneCount}/${totalCount} ${totalCount === 1 ? 'game' : 'games'} (latest: ${latestGame.gameId} — ${latestGame.userAccuracy}%)`
              );
              if (ctx?.isAutoResumed) {
                setAutoResumeBanner((prev) =>
                  prev
                    ? {
                        ...prev,
                        remainingCount: ctx.remainingQueue.length,
                      }
                    : null
                );
              }
            });
          }

          // Delete consumed JSON files from disk strictly AFTER IndexedDB commits succeed
          if (consumedFileNames.length > 0) {
            await nativeBackgroundAnalysis.deleteConsumedResults(consumedFileNames);
          }

          if (!chunk.hasMore) {
            break;
          }
        }

        status = await nativeBackgroundAnalysis.getJobStatus();
        const ctx = nativeSessionCtxRef.current;

        if (status && (status.state === 'running' || status.state === 'paused')) {
          isNativeBatchActiveRef.current = true;
          setIsNativeBackgroundMode(true);
          const pausedNow = status.state === 'paused';
          isPausedRef.current = pausedNow;
          setIsPaused(pausedNow);
          setIsAnalyzing(true);
          setCompletionToast(null);
          const totalCount =
            ctx?.totalInitial || status.overallTotal || status.totalCount || 1;
          const doneCount =
            ctx?.completedCount ?? status.overallCompleted ?? status.completedCount ?? 0;
          setTotalToAnalyze(totalCount);
          setCompletedCount(doneCount);
          applyNativeTelemetrySnapshot(status);
          const activeWorkerCount = Math.max(
            1,
            Math.min(
              workerLimits.maxWorkers,
              status.activeWorkers || status.configuredWorkers || workerCountRef.current || 1
            )
          );
          const activeDepthVal = status.depth || ctx?.depth || stockfishDepth;
          const syncAr = languageRef.current === 'ar';
          setProgressText((prev) => {
            if (!prev || isCompletionProgressText(prev)) {
              if (pausedNow) {
                return syncAr
                  ? `تم إيقاف Stockfish الأصلي مؤقتاً (${doneCount}/${totalCount}).`
                  : `Native Stockfish paused (${doneCount}/${totalCount}).`;
              }
              return syncAr
                ? `جاري تشغيل Stockfish الأصلي (ARM64 · ${activeWorkerCount} عمال متوازين · عمق ${activeDepthVal}) لتحليل ${totalCount} مباراة...`
                : `Running Native ARM64 Stockfish (${activeWorkerCount} parallel workers · Depth ${activeDepthVal}) on ${totalCount} games...`;
            }
            return prev;
          });

          latestOutcome = {
            nativeJobActive: true,
            isPaused: pausedNow,
            consumedCount: totalConsumed,
          };
        } else {
          const matchesTrackedJob =
            !ctx || !status?.jobId || status.jobId === ctx.jobId;
          if (!matchesTrackedJob) {
            latestOutcome = {
              nativeJobActive: false,
              isPaused: false,
              consumedCount: totalConsumed,
            };
            continue;
          }

          if (status && status.overallTotal > 0 && isNativeBatchActiveRef.current) {
            applyNativeTelemetrySnapshot(status);
          }

          const finishedTrackedBatch =
            isNativeBatchActiveRef.current ||
            (ctx !== null && ctx.remainingQueue.length === 0 && totalConsumed > 0);

          if (finishedTrackedBatch) {
            isNativeBatchActiveRef.current = false;
            setIsNativeBackgroundMode(false);
            isPausedRef.current = false;
            setIsPaused(false);

            if (status?.state === 'cancelled') {
              clearAnalysisSession();
              nativeSessionCtxRef.current = null;
              setAutoResumeBanner(null);
              setIsAnalyzing(false);
              setCompletionToast(null);
              setProgressText(
                languageRef.current === 'ar'
                  ? 'تم إيقاف جلسة التحليل في الخلفية.'
                  : 'Background analysis session stopped.'
              );
            } else if (status?.state === 'error') {
              setIsAnalyzing(false);
              if (status.errorMessage) {
                setApiErrorBanner(status.errorMessage);
              }
            } else if (
              status?.state === 'completed' ||
              (ctx && ctx.remainingQueue.length === 0)
            ) {
              const analyzedTotal = ctx?.totalInitial || status?.overallCompleted || totalConsumed;
              const skipped = ctx?.skippedCount || 0;
              const elapsedSec = (
                (status?.elapsedMs || (ctx ? Date.now() - ctx.startedAtMs : 0)) /
                1000
              ).toFixed(1);

              clearAnalysisSession();
              nativeSessionCtxRef.current = null;
              setAutoResumeBanner(null);

              const doneAr = languageRef.current === 'ar';
              const completionMsg = doneAr
                ? `اكتمل تحليل ${formatGamesCount(analyzedTotal, 'ar')} جديدة${
                    skipped > 0 ? ` (وتم تخطي ${formatGamesCount(skipped, 'ar')} محفوظة)` : ''
                  } في ${elapsedSec} ثانية.`
                : `Completed analyzing ${formatGamesCount(analyzedTotal, 'en')} in ${elapsedSec}s.`;

              setProgressText(completionMsg);
              setIsAnalyzing(false);

              if (analyzedTotal > 0) {
                setCompletionToast({ message: completionMsg });
                playBatchCompleteChime();
              }
              if (gamesRef.current.length > 0) {
                setIsFetchPanelOpen(false);
              }
            }
          }

          latestOutcome = {
            nativeJobActive: false,
            isPaused: false,
            consumedCount: totalConsumed,
          };
        }
      } while (nativeSyncRerunRequestedRef.current);

      return latestOutcome;
    };

    const promise = runSyncLoop().finally(() => {
      nativeSyncPromiseRef.current = null;
    });
    nativeSyncPromiseRef.current = promise;
    return promise;
  };

  // Subscribe to native foreground service events + Capacitor appStateChange / visibility resume
  useEffect(() => {
    if (!nativeBackgroundAnalysis.isNativeAndroid()) return;

    let disposed = false;
    let removeNativeListeners: (() => void) | null = null;
    let capAppListener: { remove?: () => Promise<void> } | null = null;

    const matchesCurrentNativeJob = (eventJobId?: string) => {
      const tracked = nativeSessionCtxRef.current?.jobId;
      if (!tracked || !eventJobId) return true;
      return eventJobId === tracked;
    };

    void nativeBackgroundAnalysis
      .addListeners({
        onProgress: (status) => {
          if (disposed || !matchesCurrentNativeJob(status.jobId)) return;
          if (status.state === 'running' || status.state === 'paused') {
            setCompletionToast(null);
            applyNativeTelemetrySnapshot(status);
          }
        },
        onGameCompleted: (event) => {
          if (disposed || !matchesCurrentNativeJob(event?.jobId)) return;
          void syncNativeAnalysisState();
        },
        onBatchFinished: (status) => {
          if (disposed || !matchesCurrentNativeJob(status?.jobId)) return;
          void syncNativeAnalysisState();
        },
        onAppStateChange: ({ isActive }) => {
          if (!disposed && isActive) {
            void syncNativeAnalysisState();
          }
        },
      })
      .then((cleanup) => {
        if (disposed) {
          cleanup();
        } else {
          removeNativeListeners = cleanup;
        }
      });

    // Also attach Capacitor App.appStateChange if present + DOM visibilitychange / focus
    try {
      const capPlugins = (window as any)?.Capacitor?.Plugins;
      if (capPlugins?.App?.addListener) {
        Promise.resolve(
          capPlugins.App.addListener(
            'appStateChange',
            (state: { isActive: boolean }) => {
              if (!disposed && state?.isActive) {
                void syncNativeAnalysisState();
              }
            }
          )
        )
          .then((handle: any) => {
            if (disposed) {
              void handle?.remove?.();
            } else {
              capAppListener = handle;
            }
          })
          .catch(() => {});
      }
    } catch {
      // ignore
    }

    const onVisibilityOrFocus = () => {
      if (!disposed && document.visibilityState === 'visible') {
        void syncNativeAnalysisState();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      removeNativeListeners?.();
      void capAppListener?.remove?.();
    };
  }, []);

  // Lightweight foreground heartbeat while viewing active native batch
  useEffect(() => {
    if (!isAnalyzing || !isNativeBackgroundMode) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && isNativeBatchActiveRef.current) {
        void syncNativeAnalysisState();
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isAnalyzing, isNativeBackgroundMode]);

  /**
   * Parallel Batch Analysis Engine:
   * - Runs `workerCount` (Mobile: 1..4, Desktop: 1..6, default 2) independent Stockfish Web Workers (`Threads=1`, `MultiPV=1`).
   * - Whole game per worker with `ucinewgame` at the start of every game.
   * - Newest-first persistent queue in IndexedDB with Auto-Save per game, Pause/Resume, Auto-Resume, and non-blocking incremental UI updates.
   */
  const processRawGamesBatch = async (
    rawList: RawLichessGameInput[],
    options?: {
      isAutoResumed?: boolean;
      knownSavedGames?: AnalyzedGame[];
      knownSavedPuzzles?: TrainingPuzzle[];
      depthOverride?: number;
      usernameOverride?: string;
      workerCountOverride?: number;
      useCacheOverride?: boolean;
    }
  ) => {
    const baseGames = options?.knownSavedGames ?? games;
    const basePuzzles = options?.knownSavedPuzzles ?? puzzles;
    const activeDepth = options?.depthOverride ?? stockfishDepth;
    const activeWorkers = clampWorkerCount(
      options?.workerCountOverride ?? workerCount,
      workerLimits.maxWorkers
    );
    const activeUseCache = options?.useCacheOverride ?? usePositionCache;
    const activeUsername =
      options?.usernameOverride ||
      username.trim() ||
      chessComUsername.trim() ||
      rawList[0]?.username ||
      '';

    cancelRequestedRef.current = false;
    setCompletionToast(null);
    setIsPerfBannerDismissed(false);
    setProgressText('');
    setIsAnalyzing(true);
    setIsPaused(false);
    isPausedRef.current = false;
    setApiErrorBanner(null);

    // Only skip already-saved games that match CURRENT_ENGINE_VERSION ('sf-v2-winpct')
    // so older cached games with stale evaluations are cleanly overwritten upon re-import/re-analysis.
    const existingIds = new Set<string>(
      baseGames
        .filter((g) => g.engineVersion === CURRENT_ENGINE_VERSION)
        .map((g) => g.gameId)
    );
    const toProcess = prepareNewestFirstQueue(rawList, existingIds);
    const skippedCount = rawList.length - toProcess.length;

    if (toProcess.length === 0) {
      clearAnalysisSession();
      setAutoResumeBanner(null);
      setProgressText(
        isAr
          ? `جميع المباريات الـ ${rawList.length} محللة ومحفوظة مسبقاً في IndexedDB (تم تخطي التكرار تلقائياً).`
          : `All ${rawList.length} games are already analyzed and saved in IndexedDB.`
      );
      setIsAnalyzing(false);
      return;
    }

    const totalInitial = toProcess.length;
    let remainingQueue: RawLichessGameInput[] = [...toProcess];

    await saveAnalysisSessionToDb({
      isAnalyzing: true,
      username: activeUsername,
      stockfishDepth: activeDepth,
      totalInitialGames: totalInitial,
      pendingGameIds: remainingQueue.map((g) => g.gameId),
      pendingGames: remainingQueue,
      updatedAt: Date.now(),
    });

    setTotalToAnalyze(totalInitial);
    setCompletedCount(0);

    const startAr = languageRef.current === 'ar';
    const updatedGamesMap = new Map<string, AnalyzedGame>();
    for (const g of baseGames) {
      updatedGamesMap.set(g.gameId, g);
    }
    const existingPuzzlesMap = new Map<string, TrainingPuzzle>();
    for (const p of basePuzzles) {
      existingPuzzlesMap.set(p.id, p);
    }

    // =========================================================================
    // PRIMARY ANDROID PATH: Self-Contained Native ARM64 Stockfish Service
    // Runs 100% inside Android's AnalysisForegroundService (immune to WebView suspension)
    // =========================================================================
    const nativeCaps = await nativeBackgroundAnalysis.getNativeCapabilities();
    if (nativeCaps.available) {
      try {
        const batchStartMs = Date.now();
        reportVerifiedNativeStockfishStatus('Stockfish ARM64', activeDepth);

        // Process any pre-evaluated cloud games immediately in TS (~1ms each)
        const cloudEvalGames = toProcess.filter(
          (g) => g.lichessPlyEvals && g.lichessPlyEvals.length > 0
        );
        const nativeEngineQueue = toProcess.filter(
          (g) => !g.lichessPlyEvals || g.lichessPlyEvals.length === 0
        );

        if (cloudEvalGames.length > 0) {
          const cloudAnalyzed = cloudEvalGames.map((rg) =>
            buildAnalyzedGame(rg, rg.lichessPlyEvals!, 'Lichess', {
              engineBackend: 'lichess',
            })
          );
          await saveGamesBatchToDb(cloudAnalyzed);
          for (const cg of cloudAnalyzed) {
            updatedGamesMap.set(cg.gameId, cg);
          }

          const cloudPuzzles = generatePuzzlesFromGames(
            cloudAnalyzed,
            existingPuzzlesMap
          );
          if (cloudPuzzles.length > 0) {
            for (const p of cloudPuzzles) {
              existingPuzzlesMap.set(p.id, p);
            }
            await savePuzzlesBatchToDb(cloudPuzzles);
          }

          const sortedGamesSnapshot = Array.from(updatedGamesMap.values()).sort(
            (a, b) => b.createdAt - a.createdAt
          );
          const puzzlesSnapshot = Array.from(existingPuzzlesMap.values());
          gamesRef.current = sortedGamesSnapshot;
          puzzlesRef.current = puzzlesSnapshot;

          setGames(sortedGamesSnapshot);
          if (cloudPuzzles.length > 0) {
            setPuzzles(puzzlesSnapshot);
          }
          setCompletedCount(cloudAnalyzed.length);
        }

        if (nativeEngineQueue.length === 0) {
          clearAnalysisSession();
          setAutoResumeBanner(null);
          const elapsedSec = ((Date.now() - batchStartMs) / 1000).toFixed(1);
          const completionMsg = startAr
            ? `اكتمل تحليل ${totalInitial} مباراة جديدة${
                skippedCount > 0 ? ` (وتم تخطي ${skippedCount} مباراة محفوظة)` : ''
              } في ${elapsedSec} ثانية.`
            : `Completed analyzing ${totalInitial} games in ${elapsedSec}s.`;
          setProgressText(completionMsg);
          setIsAnalyzing(false);
          setCompletionToast({ message: completionMsg });
          playBatchCompleteChime();
          if (updatedGamesMap.size > 0) {
            setIsFetchPanelOpen(false);
          }
          return;
        }

        remainingQueue = [...nativeEngineQueue];
        await saveAnalysisSessionToDb({
          isAnalyzing: true,
          username: activeUsername,
          stockfishDepth: activeDepth,
          totalInitialGames: totalInitial,
          pendingGameIds: remainingQueue.map((g) => g.gameId),
          pendingGames: remainingQueue,
          updatedAt: Date.now(),
        });

        const jobId = `native_${Date.now()}`;
        const rawMap = new Map<string, RawLichessGameInput>();
        for (const rg of nativeEngineQueue) {
          rawMap.set(rg.gameId, rg);
        }

        const nativeEffectiveWorkers = Math.max(
          1,
          Math.min(
            activeWorkers,
            nativeCaps.maxWorkers ?? 4,
            nativeEngineQueue.length
          )
        );
        const cpuCores = Math.max(1, nativeCaps.cpuCores ?? nativeCaps.threads * 2);
        const threadsPerWorker = Math.max(
          1,
          Math.min(2, Math.floor(cpuCores / nativeEffectiveWorkers))
        );
        const hashMbPerWorker =
          nativeEffectiveWorkers <= 1
            ? 32
            : nativeEffectiveWorkers === 2
            ? 24
            : 16;

        nativeSessionCtxRef.current = {
          jobId,
          username: activeUsername,
          depth: activeDepth,
          totalInitial,
          skippedCount,
          useCache: activeUseCache,
          startedAtMs: batchStartMs,
          rawGamesById: rawMap,
          remainingQueue: [...nativeEngineQueue],
          completedCount: cloudEvalGames.length,
          isAutoResumed: Boolean(options?.isAutoResumed),
        };
        isNativeBatchActiveRef.current = true;
        setIsNativeBackgroundMode(true);

        setProgressText(
          startAr
            ? `${
                options?.isAutoResumed ? '[استكمال تلقائي] ' : ''
              }جاري تشغيل Stockfish الأصلي (ARM64 · ${nativeEffectiveWorkers} عمال متوازين · عمق ${activeDepth}) في خدمة أندرويد مستقلة لتحليل ${totalInitial} مباراة...`
            : `${
                options?.isAutoResumed ? '[Auto-Resume] ' : ''
              }Running Native ARM64 Stockfish (${nativeEffectiveWorkers} parallel workers · Depth ${activeDepth}) in Android Foreground Service on ${totalInitial} games...`
        );

        applyNativeTelemetrySnapshot({
          jobId,
          state: 'running',
          nativeEngineAvailable: true,
          completedCount: 0,
          totalCount: nativeEngineQueue.length,
          overallCompleted: cloudEvalGames.length,
          overallTotal: totalInitial,
          depth: activeDepth,
          configuredWorkers: activeWorkers,
          activeWorkers: nativeEffectiveWorkers,
          threads: threadsPerWorker,
          hashMb: hashMbPerWorker,
          engineId: 'Stockfish ARM64',
          currentGameId: nativeEngineQueue[0]?.gameId || '',
          currentPly: 0,
          currentTotalPlies: 0,
          lastNps: 0,
          totalNps: 0,
          elapsedMs: 0,
          workers: Array.from({ length: nativeEffectiveWorkers }, (_, idx) => ({
            workerId: idx + 1,
            state: 'booting' as const,
            gameId: nativeEngineQueue[idx]?.gameId || '',
            ply: 0,
            totalPlies: 0,
            nps: 0,
            cacheHits: 0,
            cacheMisses: 0,
          })),
        });

        await nativeBackgroundAnalysis.submitAndStartNativeBatch({
          jobId,
          games: nativeEngineQueue,
          depth: activeDepth,
          completedOffset: cloudEvalGames.length,
          overallTotal: totalInitial,
          usePositionCache: activeUseCache,
          workerCount: activeWorkers,
          language: languageRef.current,
        });

        void syncNativeAnalysisState();
        return;
      } catch {
        // Automatic graceful fallback to WebView Stockfish WASM if native handoff fails
        isNativeBatchActiveRef.current = false;
        nativeSessionCtxRef.current = null;
        setIsNativeBackgroundMode(false);
      }
    }

    // =========================================================================
    // FALLBACK PATH: WebView Stockfish WASM Parallel Worker Pool
    // Used automatically on Web Browsers, Desktop, or non-ARM64 devices
    // =========================================================================
    setIsNativeBackgroundMode(false);
    void nativeBackgroundAnalysis.start({
      total: totalInitial,
      title: startAr
        ? 'ChessMind — جاري تحليل المباريات'
        : 'ChessMind — Analyzing Games',
      body: startAr
        ? `جاري تحليل 0 من ${totalInitial} مباراة بمحرك Stockfish (عمق ${activeDepth})...`
        : `Analyzing 0 of ${totalInitial} games with Stockfish (Depth ${activeDepth})...`,
    });

    setProgressText(
      startAr
        ? `${options?.isAutoResumed ? '[استكمال تلقائي] ' : ''}جاري تشغيل ${activeWorkers} محرك Stockfish بالتوازي (عمق ${activeDepth}) لتحليل ${totalInitial} مباراة (الأحدث أولاً)...`
        : `${options?.isAutoResumed ? '[Auto-Resume] ' : ''}Running ${activeWorkers} parallel Stockfish workers (Depth ${activeDepth}) on ${totalInitial} games (newest first)...`
    );

    let batchResult;
    try {
      batchResult = await parallelStockfishPool.runBatch({
        gamesQueue: toProcess,
        workerCount: activeWorkers,
        maxWorkers: workerLimits.maxWorkers,
        depth: activeDepth,
        usePositionCache: activeUseCache,
        isPaused: () => isPausedRef.current,
        isCancelled: () => cancelRequestedRef.current,
        onTelemetry: (snapshot) => {
          setAnalysisTelemetry(snapshot);
        },
        onGameCompleted: async (analyzedGame, _rawGame, doneCount, totalCount) => {
          // 1. Save game immediately to IndexedDB
          await saveGameToDb(analyzedGame);

          // 2. Remove from persistent queue in IndexedDB atomically (serialized inside pool)
          remainingQueue = remainingQueue.filter(
            (g) => g.gameId !== analyzedGame.gameId
          );
          await saveAnalysisSessionToDb({
            isAnalyzing: remainingQueue.length > 0 && !isPausedRef.current,
            username: activeUsername,
            stockfishDepth: activeDepth,
            totalInitialGames: totalInitial,
            pendingGameIds: remainingQueue.map((g) => g.gameId),
            pendingGames: remainingQueue,
            updatedAt: Date.now(),
          });

          // 3. Incrementally extract puzzles for ONLY the newly analyzed game (O(1) instead of O(N^2))
          const newlyExtractedPuzzles = generatePuzzlesFromGames(
            [analyzedGame],
            existingPuzzlesMap
          );
          if (newlyExtractedPuzzles.length > 0) {
            for (const p of newlyExtractedPuzzles) {
              existingPuzzlesMap.set(p.id, p);
            }
            await savePuzzlesBatchToDb(newlyExtractedPuzzles);
          }

          // 4. Update native Android foreground service live progress bar (no-op on web)
          const progAr = languageRef.current === 'ar';
          void nativeBackgroundAnalysis.updateProgress({
            current: doneCount,
            total: totalCount,
            title: progAr
              ? `ChessMind — تحليل المباريات (${doneCount}/${totalCount})`
              : `ChessMind — Analyzing Games (${doneCount}/${totalCount})`,
            body: progAr
              ? `تم تحليل ${doneCount} من ${totalCount} مباراة • آخر دقة: ${analyzedGame.userAccuracy}%`
              : `Analyzed ${doneCount} of ${totalCount} ${totalCount === 1 ? 'game' : 'games'} • Latest accuracy: ${analyzedGame.userAccuracy}%`,
          });

          // 5. Update React UI progressively inside startTransition so the main thread stays responsive
          updatedGamesMap.set(analyzedGame.gameId, analyzedGame);
          const sortedGamesSnapshot = Array.from(updatedGamesMap.values()).sort(
            (a, b) => b.createdAt - a.createdAt
          );
          const puzzlesSnapshot = Array.from(existingPuzzlesMap.values());

          startTransition(() => {
            setGames(sortedGamesSnapshot);
            if (newlyExtractedPuzzles.length > 0) {
              setPuzzles(puzzlesSnapshot);
            }
            setCompletedCount(doneCount);
            setProgressText(
              progAr
                ? `تم تحليل وحفظ ${doneCount}/${totalCount} مباراة (آخر مباراة: ${analyzedGame.gameId} — دقة ${analyzedGame.userAccuracy}%)`
                : `Analyzed & saved ${doneCount}/${totalCount} ${totalCount === 1 ? 'game' : 'games'} (latest: ${analyzedGame.gameId} — ${analyzedGame.userAccuracy}%)`
            );
            if (options?.isAutoResumed) {
              setAutoResumeBanner((prev) =>
                prev
                  ? {
                      ...prev,
                      remainingCount: remainingQueue.length,
                    }
                  : null
              );
            }
          });
        },
      });
    } catch (err) {
      void nativeBackgroundAnalysis.stop();
      setIsAnalyzing(false);
      throw err;
    }

    if (activeUseCache) {
      const cacheCount = await getPositionCacheCount();
      setCachedPositionsCount(cacheCount);
    }

    if (batchResult.cancelled) {
      void nativeBackgroundAnalysis.stop();
      clearAnalysisSession();
      setIsAnalyzing(false);
      return;
    }

    clearAnalysisSession();
    setAutoResumeBanner(null);
    const doneAr = languageRef.current === 'ar';
    const completionMsg = doneAr
      ? `اكتمل تحليل ${formatGamesCount(batchResult.analyzedGames.length, 'ar')} جديدة${
          skippedCount > 0 ? ` (وتم تخطي ${formatGamesCount(skippedCount, 'ar')} محفوظة)` : ''
        } في ${(batchResult.elapsedMs / 1000).toFixed(1)} ثانية.`
      : `Completed analyzing ${formatGamesCount(batchResult.analyzedGames.length, 'en')} in ${(batchResult.elapsedMs / 1000).toFixed(1)}s.`;

    setProgressText(completionMsg);
    setIsAnalyzing(false);

    if (batchResult.analyzedGames.length > 0) {
      // 1. Visual Toast notification
      setCompletionToast({ message: completionMsg });
      // 2. Light Web Audio completion chime (respects mute setting)
      playBatchCompleteChime();
      // 3. Native Android completion notification + stop foreground service (or Web Notification fallback)
      void nativeBackgroundAnalysis.complete({
        title: doneAr
          ? 'ChessMind — اكتمل تحليل المباريات'
          : 'ChessMind — Analysis Complete',
        body: completionMsg,
      });
    } else {
      void nativeBackgroundAnalysis.stop();
    }

    if (updatedGamesMap.size > 0) {
      setIsFetchPanelOpen(false);
    }
  };

  // Startup initialization: auto-wipe all old data on every new app update, then load IndexedDB + Auto-Resume check
  useEffect(() => {
    if (hasCheckedAutoResumeRef.current) return;
    hasCheckedAutoResumeRef.current = true;

    (async () => {
      try {
      const resetResult = await checkAndResetDataForNewAppVersion();
      if (resetResult.didReset) {
        await nativeBackgroundAnalysis.stop(true);
        setGames([]);
        setPuzzles([]);
        setUsername('');
        setChessComUsername('');
        setIsFetchPanelOpen(true);
        if (resetResult.hadPriorData) {
          setUpdateResetNotice(true);
        }
        return;
      }

      const [
        savedGames,
        savedPuzzles,
        savedLichessUser,
        savedChessComUser,
        savedTheme,
        savedLang,
        savedWorkerCount,
        savedUseCache,
        savedCacheCount,
        activeSession,
      ] = await Promise.all([
        getAllGamesFromDb(),
        getAllPuzzlesFromDb(),
        getMetaValue<string>('last_username', ''),
        getMetaValue<string>('last_chesscom_username', ''),
        getMetaValue<boolean>('dark_mode', false),
        getMetaValue<AppLanguage>('app_language', 'ar'),
        getMetaValue<number>('analysis_worker_count', defaultWorkerCount),
        getMetaValue<boolean>('analysis_position_cache_enabled', false),
        getPositionCacheCount(),
        loadActiveAnalysisSessionFromDbOrStorage<RawLichessGameInput>(),
      ]);

      // Rule 0: Load saved games as-is without recalculating or modifying already-analyzed records
      if (savedGames.length > 0) {
        setIsFetchPanelOpen(false);
      }
      gamesRef.current = savedGames;
      puzzlesRef.current = savedPuzzles;
      setGames(savedGames);
      setPuzzles(savedPuzzles);
      if (savedLichessUser) setUsername(savedLichessUser);
      if (savedChessComUser) setChessComUsername(savedChessComUser);
      setDarkMode(savedTheme);
      if (savedLang === 'ar' || savedLang === 'en') {
        languageRef.current = savedLang;
        setLanguage(savedLang);
      }
      const resolvedWorkers = clampWorkerCount(
        savedWorkerCount,
        workerLimits.maxWorkers
      );
      if (savedWorkerCount !== resolvedWorkers) {
        void saveMetaValue('analysis_worker_count', resolvedWorkers);
      }
      setWorkerCount(resolvedWorkers);
      setUsePositionCache(Boolean(savedUseCache));
      setCachedPositionsCount(savedCacheCount);

      // Sync any completed game results produced in the background by AnalysisForegroundService
      // and check whether a native Stockfish batch is still actively running
      if (nativeBackgroundAnalysis.isNativeAndroid()) {
        const nativeSync = await syncNativeAnalysisState({
          savedGames,
          savedPuzzles,
        });
        if (gamesRef.current.length > 0) {
          setIsFetchPanelOpen(false);
        }
        if (nativeSync.nativeJobActive) {
          if (activeSession?.stockfishDepth) {
            setStockfishDepth(activeSession.stockfishDepth);
          }
          return;
        }
      }

      const currentSavedGames = gamesRef.current;
      const currentSavedPuzzles = puzzlesRef.current;

      if (
        activeSession &&
        activeSession.isAnalyzing &&
        Array.isArray(activeSession.pendingGames) &&
        activeSession.pendingGames.length > 0
      ) {
        const savedIds = new Set(currentSavedGames.map((g) => g.gameId));
        const remainingRawGames = prepareNewestFirstQueue(
          activeSession.pendingGames,
          savedIds
        );

        if (remainingRawGames.length > 0) {
          const sessionUser = activeSession.username || savedLichessUser || '';
          if (sessionUser && !savedLichessUser) setUsername(sessionUser);
          if (activeSession.stockfishDepth) {
            setStockfishDepth(activeSession.stockfishDepth);
          }
          const alreadyDoneCount = Math.max(
            0,
            (activeSession.totalInitialGames || remainingRawGames.length) -
              remainingRawGames.length
          );
          setAutoResumeBanner({
            username: sessionUser,
            remainingCount: remainingRawGames.length,
            alreadySavedCount: alreadyDoneCount,
          });

          processRawGamesBatch(remainingRawGames, {
            isAutoResumed: true,
            knownSavedGames: currentSavedGames,
            knownSavedPuzzles: currentSavedPuzzles,
            depthOverride: activeSession.stockfishDepth || 14,
            usernameOverride: sessionUser,
            workerCountOverride: resolvedWorkers,
            useCacheOverride: Boolean(savedUseCache),
          });
        } else {
          clearAnalysisSession();
        }
      }
      } finally {
        setIsStartupHydrated(true);
      }
    })();
  }, []);

  /**
   * Dual-Platform Fetch & Analyze (Lichess + Chess.com together or either one alone)
   */
  const handleFetchAndAnalyzeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnalyzing) return;

    const cleanLichess = username.trim();
    const cleanChessCom = chessComUsername.trim();

    if (!cleanLichess && !cleanChessCom) {
      setApiErrorBanner(
        isAr
          ? 'يرجى إدخال اسم المستخدم على Lichess أو على Chess.com (أو الاثنين معاً) أو رفع ملف PGN.'
          : 'Please enter a Lichess username, a Chess.com username (or both), or upload a PGN file.'
      );
      return;
    }

    if (cleanLichess) await saveMetaValue('last_username', cleanLichess);
    if (cleanChessCom)
      await saveMetaValue('last_chesscom_username', cleanChessCom);

    setApiErrorBanner(null);
    setSyncNotification(null);
    setCompletionToast(null);
    setIsPerfBannerDismissed(false);
    setProgressText('');
    setIsAnalyzing(true);

    const combinedRaw: RawLichessGameInput[] = [];
    const errors: string[] = [];

    const activeFetchSpeeds: TimeClass[] =
      fetchSpeeds.length > 0 ? fetchSpeeds : ALL_TIME_CLASSES;

    if (cleanLichess) {
      setProgressText(
        isAr
          ? `جاري جلب مباريات Lichess للاعب "${cleanLichess}"...`
          : `Fetching Lichess games for "${cleanLichess}"...`
      );
      const lichessRes = await fetchLichessUserGames(
        {
          username: cleanLichess,
          maxGames,
          speeds: activeFetchSpeeds,
          color: selectedColor,
          ratedFilter: fetchRatedFilter,
          periodDays,
          stockfishDepth,
        },
        (msg) => setProgressText(msg),
        languageRef.current
      );
      if (lichessRes.success) {
        combinedRaw.push(...lichessRes.games);
      } else if (lichessRes.errorReasonAr) {
        errors.push(`Lichess: ${lichessRes.errorReasonAr}`);
      }
    }

    if (cleanChessCom) {
      setProgressText(
        isAr
          ? `جاري جلب مباريات Chess.com للاعب "${cleanChessCom}" مع فلترة روابط الشهور (/YYYY/MM) قبل التحميل...`
          : `Fetching Chess.com games for "${cleanChessCom}"...`
      );
      try {
        const chessComRes = await fetchChessComUserGames(
          {
            username: cleanChessCom,
            chessComUsername: cleanChessCom,
            maxGames,
            speeds: activeFetchSpeeds,
            color: selectedColor,
            ratedFilter: fetchRatedFilter,
            periodDays: periodDays === 'all' ? 0 : periodDays,
            stockfishDepth,
          },
          (msg) => setProgressText(msg),
          languageRef.current
        );
        combinedRaw.push(...chessComRes.rawGames);
      } catch (err: any) {
        errors.push(
          `Chess.com: ${
            err?.message ||
            (languageRef.current === 'ar'
              ? 'تعذر جلب المباريات'
              : 'Unable to fetch games')
          }`
        );
      }
    }

    if (combinedRaw.length === 0) {
      setIsAnalyzing(false);
      setProgressText('');
      setApiErrorBanner(
        errors.join(' | ') ||
          (isAr
            ? 'لم يتم العثور على مباريات مطابقة للفلاتر المحددة.'
            : 'No games found matching the selected filters.')
      );
      return;
    }

    if (errors.length > 0) {
      setApiErrorBanner(errors.join(' | '));
    }

    combinedRaw.sort((a, b) => b.createdAt - a.createdAt);
    await processRawGamesBatch(combinedRaw);
  };

  /**
   * Sync Latest Games from Lichess and/or Chess.com (`cache: 'no-store'`, `since={lastGameTimestamp + 1}`)
   */
  const handleSyncLatestGamesClick = async () => {
    if (isAnalyzing) return;

    const cleanLichess = username.trim();
    const cleanChessCom = chessComUsername.trim();
    if (!cleanLichess && !cleanChessCom) {
      setApiErrorBanner(
        isAr
          ? 'يرجى إدخال اسم المستخدم على Lichess أو Chess.com لتحديث أحدث المباريات.'
          : 'Please enter a Lichess or Chess.com username to sync latest games.'
      );
      return;
    }

    if (cleanLichess) await saveMetaValue('last_username', cleanLichess);
    if (cleanChessCom)
      await saveMetaValue('last_chesscom_username', cleanChessCom);

    setApiErrorBanner(null);
    setCompletionToast(null);
    setIsPerfBannerDismissed(false);
    setProgressText('');
    setIsAnalyzing(true);

    const dbGames = await getAllGamesFromDb();
    const combinedMap = new Map<string, AnalyzedGame>();
    for (const g of dbGames) combinedMap.set(g.gameId, g);
    for (const g of games) combinedMap.set(g.gameId, g);
    const currentSavedGames = Array.from(combinedMap.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );

    const fetchedRaw: RawLichessGameInput[] = [];
    const activeFetchSpeeds: TimeClass[] =
      fetchSpeeds.length > 0 ? fetchSpeeds : ALL_TIME_CLASSES;

    if (cleanLichess) {
      const lichessSaved = currentSavedGames.filter(
        (g) => (g.platform || 'lichess') === 'lichess'
      );
      const lastLichessTs = getLatestGameTimestamp(lichessSaved, cleanLichess);
      const res = await fetchLichessUserGames(
        {
          username: cleanLichess,
          maxGames,
          speeds: activeFetchSpeeds,
          color: selectedColor,
          ratedFilter: fetchRatedFilter,
          periodDays,
          stockfishDepth,
          isSyncLatest: true,
          sinceTimestampMs:
            lastLichessTs !== null ? lastLichessTs + 1 : undefined,
        },
        (msg) => setProgressText(msg),
        languageRef.current
      );
      if (res.success) {
        fetchedRaw.push(...res.games);
      }
    }

    if (cleanChessCom) {
      const chessComSaved = currentSavedGames.filter(
        (g) => g.platform === 'chess.com'
      );
      const lastChessComTs = getLatestGameTimestamp(
        chessComSaved,
        cleanChessCom
      );
      try {
        const res = await fetchChessComUserGames(
          {
            username: cleanChessCom,
            chessComUsername: cleanChessCom,
            maxGames,
            speeds: activeFetchSpeeds,
            color: selectedColor,
            ratedFilter: fetchRatedFilter,
            periodDays: 30,
            stockfishDepth,
            sinceTimestampMs:
              lastChessComTs !== null ? lastChessComTs + 1 : undefined,
          },
          (msg) => setProgressText(msg),
          languageRef.current
        );
        fetchedRaw.push(...res.rawGames);
      } catch {
        // ignore secondary sync error if one succeeded
      }
    }

    const existingIds = new Set(currentSavedGames.map((g) => g.gameId));
    const newRawGames = fetchedRaw
      .filter((g) => !existingIds.has(g.gameId))
      .sort((a, b) => b.createdAt - a.createdAt);

    const allCandidateTimestamps = [
      ...newRawGames.map((g) => g.createdAt),
      ...currentSavedGames.map((g) => g.createdAt),
    ].filter((ts) => typeof ts === 'number' && Number.isFinite(ts));

    const latestAvailableTimestamp =
      allCandidateTimestamps.length > 0
        ? Math.max(...allCandidateTimestamps)
        : null;

    if (newRawGames.length === 0) {
      setSyncNotification({
        messageAr: isAr
          ? 'مبارياتك محدثة بالفعل'
          : 'Your games are already up to date',
        newCount: 0,
        latestTimestampMs: latestAvailableTimestamp,
        pendingNewRawGames: [],
      });
      setIsAnalyzing(false);
      setProgressText('');
      return;
    }

    setSyncNotification({
      messageAr: isAr
        ? `تم جلب ${formatGamesCount(newRawGames.length, 'ar')} جديدة`
        : `Fetched ${newRawGames.length} new ${newRawGames.length === 1 ? 'game' : 'games'}`,
      newCount: newRawGames.length,
      latestTimestampMs: latestAvailableTimestamp,
      pendingNewRawGames: newRawGames,
    });

    await processRawGamesBatch(newRawGames, {
      knownSavedGames: currentSavedGames,
    });
  };

  const handleFullResetAppClick = async () => {
    cancelRequestedRef.current = true;
    isPausedRef.current = false;
    isNativeBatchActiveRef.current = false;
    nativeSessionCtxRef.current = null;
    setIsNativeBackgroundMode(false);
    parallelStockfishPool.terminateAll();
    await nativeBackgroundAnalysis.stop(true);
    setIsPaused(false);
    setIsAnalyzing(false);
    setCompletionToast(null);
    setAutoResumeBanner(null);
    setSyncNotification(null);
    setImportSummary(null);
    setApiErrorBanner(null);
    setSelectedGameForAnalysis(null);
    setGamesDrawer(null);
    setAnalysisTelemetry(null);
    setHasRunAnalysisInSession(false);
    setIsPerfBannerDismissed(false);

    await performFullAppReset();

    setGames([]);
    setPuzzles([]);
    setCachedPositionsCount(0);
    setUsername('');
    setChessComUsername('');
    setGlobalPlatformScope('all');
    setGlobalTimeClasses(ALL_TIME_CLASSES);
    setGlobalRatedFilter('all');
    setFetchSpeeds(['rapid']);
    setFetchRatedFilter('all');
    setWorkerCount(workerLimits.defaultWorkers);
    setSelectedColor('all');
    setActiveTab('overview');
    setIsFetchPanelOpen(true);
    setUpdateResetNotice(true);
    setProgressText('');
  };

  const handleClearAndReanalyzeRapidClick = async () => {
    cancelRequestedRef.current = true;
    isPausedRef.current = false;
    isNativeBatchActiveRef.current = false;
    nativeSessionCtxRef.current = null;
    setIsNativeBackgroundMode(false);
    parallelStockfishPool.terminateAll();
    await nativeBackgroundAnalysis.stop(true);
    setIsPaused(false);
    setCompletionToast(null);
    setIsPerfBannerDismissed(false);
    setAutoResumeBanner(null);
    setSyncNotification(null);
    setImportSummary(null);
    setApiErrorBanner(null);
    setSelectedGameForAnalysis(null);

    const cleanUser = username.trim();
    const cleanChessCom = chessComUsername.trim();
    await clearAllDatabase();
    clearAnalysisSession();
    if (cleanUser) await saveMetaValue('last_username', cleanUser);
    if (cleanChessCom)
      await saveMetaValue('last_chesscom_username', cleanChessCom);
    await saveMetaValue('dark_mode', darkMode);

    setGames([]);
    setPuzzles([]);
    setFetchSpeeds(['rapid']);
    setGlobalTimeClasses(['rapid']);

    if (!cleanUser && !cleanChessCom) {
      setIsAnalyzing(false);
      setProgressText(
        isAr
          ? 'تم مسح جميع البيانات المحللة مسبقاً وتحديد مباريات الرابيد (Rapid) فقط.'
          : 'Cleared all saved data and selected Rapid games only.'
      );
      return;
    }

    setIsAnalyzing(true);
    setProgressText(
      isAr
        ? 'تم مسح البيانات القديمة — جاري جلب وتحليل مباريات الرابيد (Rapid) فقط...'
        : 'Cleared old data — fetching and analyzing Rapid games only...'
    );

    const batch: RawLichessGameInput[] = [];
    if (cleanUser) {
      const result = await fetchLichessUserGames(
        {
          username: cleanUser,
          maxGames,
          speeds: ['rapid'],
          color: selectedColor,
          ratedFilter: fetchRatedFilter,
          periodDays,
          stockfishDepth,
        },
        (msg) => setProgressText(msg),
        languageRef.current
      );
      if (result.success) batch.push(...result.games);
    }
    if (cleanChessCom) {
      try {
        const ccRes = await fetchChessComUserGames(
          {
            username: cleanChessCom,
            chessComUsername: cleanChessCom,
            maxGames,
            speeds: ['rapid'],
            color: selectedColor,
            ratedFilter: fetchRatedFilter,
            periodDays: periodDays === 'all' ? 0 : periodDays,
            stockfishDepth,
          },
          undefined,
          languageRef.current
        );
        batch.push(...ccRes.rawGames);
      } catch {
        // ignore
      }
    }

    if (batch.length === 0) {
      setIsAnalyzing(false);
      setProgressText('');
      return;
    }

    await processRawGamesBatch(batch, {
      knownSavedGames: [],
      knownSavedPuzzles: [],
    });
  };

  const handlePgnFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';

    const preferredUser = username || chessComUsername || 'Player';
    const parsedRaw = parseMultiGamePgnText(text, preferredUser);
    if (parsedRaw.length === 0) {
      setApiErrorBanner(
        isAr
          ? 'لم يتم العثور على مباريات صالحة داخل ملف PGN المرفوع.'
          : 'No valid games found in the uploaded PGN file.'
      );
      return;
    }

    if (!username.trim() && !chessComUsername.trim() && parsedRaw[0]?.username) {
      setUsername(parsedRaw[0].username);
      await saveMetaValue('last_username', parsedRaw[0].username);
    }

    setCompletionToast(null);
    setIsPerfBannerDismissed(false);
    setProgressText('');
    await processRawGamesBatch(parsedRaw);
  };

  const handleReanalyzeSingleGameLocally = async (game: AnalyzedGame) => {
    if (isReanalyzingSingle) return;
    setIsReanalyzingSingle(true);
    setReanalyzeSingleText(
      isAr
        ? `جاري تشغيل Stockfish (عمق ${stockfishDepth})...`
        : `Starting Stockfish (D${stockfishDepth})...`
    );

    try {
      const movesStr = game.moves.map((m) => m.san).join(' ');
      const localEvals = await stockfishService.analyzeGamePgnLocally({
        movesSpaceSeparated: movesStr,
        pgn: game.pgn,
        depth: stockfishDepth,
        checkPaused: async () => {},
        onPlyProgress: (ply, total) => {
          const info = stockfishService.getEngineInfo();
          const label =
            info.backend === 'stockfish'
              ? isAr
                ? `Stockfish: ${ply}/${total} (عمق ${stockfishDepth})`
                : `Stockfish: ${ply}/${total} (D${stockfishDepth})`
              : isAr
              ? `محرك بديل: ${ply}/${total}`
              : `Fallback: ${ply}/${total}`;
          setReanalyzeSingleText(label);
        },
      });

      const engineInfo = stockfishService.getEngineInfo();
      const isVerifiedStockfish =
        engineInfo.backend === 'stockfish' &&
        engineInfo.verifiedUciOk &&
        engineInfo.verifiedReadyOk;

      // Preserve [%clk] timestamps so Rush & Time-Pressure Radar stays 100% intact after re-analysis
      let preservedClocksCs: number[] | undefined = undefined;
      if (game.pgn) {
        const reparsed = parseMultiGamePgnText(game.pgn, game.username);
        if (reparsed[0]?.clocksCentiseconds && reparsed[0].clocksCentiseconds.length > 0) {
          preservedClocksCs = reparsed[0].clocksCentiseconds;
        }
      }
      if (!preservedClocksCs && game.moves.some((m) => m.clockSeconds !== null)) {
        preservedClocksCs = game.moves.map((m) =>
          m.clockSeconds !== null ? Math.round(m.clockSeconds * 100) : 0
        );
      }

      const rawInput: RawLichessGameInput = {
        gameId: game.gameId,
        platform: game.platform || 'lichess',
        timeClass: game.timeClass || game.speed,
        username: game.username,
        whiteName:
          game.userColor === 'white' ? game.username : game.opponentName,
        blackName:
          game.userColor === 'black' ? game.username : game.opponentName,
        whiteRating:
          game.userColor === 'white' ? game.userRating : game.opponentRating,
        blackRating:
          game.userColor === 'black' ? game.userRating : game.opponentRating,
        winner:
          game.result === 'win'
            ? game.userColor
            : game.result === 'loss'
            ? game.userColor === 'white'
              ? 'black'
              : 'white'
            : undefined,
        status: game.termination,
        speed: game.speed,
        ...(typeof game.rated === 'boolean' ? { rated: game.rated } : {}),
        createdAt: game.createdAt,
        eco: game.eco,
        openingName: game.openingName,
        initialClockSeconds: game.initialClockSeconds,
        incrementSeconds: game.incrementSeconds,
        pgn: game.pgn,
        movesSanOrSpaceSeparated: movesStr,
        clocksCentiseconds: preservedClocksCs,
      };

      const reanalyzed = buildAnalyzedGame(
        rawInput,
        localEvals,
        isVerifiedStockfish ? 'Stockfish WASM' : 'Fallback Engine',
        {
          analysisDepth: isVerifiedStockfish ? stockfishDepth : undefined,
          engineBackend: isVerifiedStockfish ? 'stockfish' : 'fallback',
        }
      );
      await saveGameToDb(reanalyzed);

      const nextGames = games.map((g) =>
        g.gameId === reanalyzed.gameId ? reanalyzed : g
      );
      setGames(nextGames);
      setSelectedGameForAnalysis({
        game: reanalyzed,
        initialPly: selectedGameForAnalysis?.initialPly,
      });

      const existingPuzzlesMap = new Map(puzzles.map((p) => [p.id, p]));
      const nextPuzzles = generatePuzzlesFromGames(
        nextGames,
        existingPuzzlesMap
      );
      await savePuzzlesBatchToDb(nextPuzzles);
      setPuzzles(nextPuzzles);
    } finally {
      setIsReanalyzingSingle(false);
      setReanalyzeSingleText('');
    }
  };

  /**
   * GLOBAL SCOPE BAR FILTERING:
   * - Filters by `globalPlatformScope` (`'all' | 'lichess' | 'chess.com'`)
   * - Filters by `globalTimeClasses` (multi-select time controls: `rapid`, `blitz`, `bullet`, `classical`)
   * - Immediately updates all tabs, statistics, charts, puzzles, and training recommendations!
   */
  const filteredGames = useMemo(() => {
    return games
      .filter((g) => {
        const gPlatform = g.platform || 'lichess';
        if (
          globalPlatformScope !== 'all' &&
          gPlatform !== globalPlatformScope
        ) {
          return false;
        }
        const gTimeClass: TimeClass = g.timeClass || g.speed || 'rapid';
        if (
          globalTimeClasses.length > 0 &&
          !globalTimeClasses.includes(gTimeClass)
        ) {
          return false;
        }
        if (selectedColor !== 'all' && g.userColor !== selectedColor) {
          return false;
        }
        if (!matchesRatedFilter(g.rated, globalRatedFilter)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [
    games,
    globalPlatformScope,
    globalTimeClasses,
    globalRatedFilter,
    selectedColor,
  ]);

  // Filter puzzles by the active Global Scope games as well
  const scopedPuzzles = useMemo(() => {
    const activeIds = new Set(filteredGames.map((g) => g.gameId));
    return puzzles.filter((p) => activeIds.has(p.gameId));
  }, [puzzles, filteredGames]);

  const latestSavedGameTimestamp = useMemo(
    () => getLatestGameTimestamp(games),
    [games]
  );

  // Reactive analytics, training plan, and regret moments for the active Global Scope
  const analytics = useMemo(
    () => computeComprehensiveAnalytics(filteredGames, language),
    [filteredGames, language]
  );

  const trainingRecommendations = useMemo(
    () => buildPersonalTrainingPlan(filteredGames, scopedPuzzles, language),
    [filteredGames, scopedPuzzles, language]
  );
  const pendingPuzzlesCount = useMemo(
    () => countActivePendingPuzzles(scopedPuzzles),
    [scopedPuzzles]
  );

  const regretMoments = useMemo(
    () => extractRegretMoments(filteredGames),
    [filteredGames]
  );

  const handlePuzzleAttemptCompleted = async (
    puzzle: TrainingPuzzle,
    solvedOnFirstTry: boolean,
    timeSpentMs: number,
    outcome: PuzzleAttemptOutcome = 'solved'
  ) => {
    const updated = updatePuzzleSpacedRepetition(
      puzzle,
      solvedOnFirstTry,
      timeSpentMs,
      { outcome }
    );
    const nextList = puzzlesRef.current.map((p) =>
      p.id === updated.id ? updated : p
    );
    puzzlesRef.current = nextList;
    setPuzzles(nextList);
    await saveSinglePuzzleToDb(updated);
  };

  const handleReturnPuzzleToTraining = async (puzzle: TrainingPuzzle) => {
    const updated = returnPuzzleToActiveTraining(puzzle);
    const nextList = puzzlesRef.current.map((p) =>
      p.id === updated.id ? updated : p
    );
    puzzlesRef.current = nextList;
    setPuzzles(nextList);
    await saveSinglePuzzleToDb(updated);
  };

  const handleExportBackupJson = async () => {
    const exportUser = username || chessComUsername || 'chessmind_user';
    const jsonStr = await exportDatabaseAsJson(exportUser);
    const blob = new Blob([jsonStr], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessmind_backup_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackupJson = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';

    const { summary, mergedGames, mergedPuzzles, restoredUsername } =
      validateAndMergeBackupData(text, games, puzzles, language);
    setImportSummary(summary);

    if (summary.valid) {
      // Rule 0: Preserve imported game metrics as stored without recalculation
      await Promise.all([
        saveGamesBatchToDb(mergedGames),
        savePuzzlesBatchToDb(mergedPuzzles),
      ]);
      setGames(mergedGames);
      setPuzzles(mergedPuzzles);
      if (restoredUsername && !username) {
        setUsername(restoredUsername);
        await saveMetaValue('last_username', restoredUsername);
      }
    }
  };

  const handleOpenGameAtPly = (gameId: string, ply?: number) => {
    const found = games.find((g) => g.gameId === gameId);
    if (found) {
      setGamesDrawer(null);
      startTransition(() => {
        setSelectedGameForAnalysis({ game: found, initialPly: ply });
      });
    }
  };

  const toggleFetchSpeed = (sp: TimeClass) => {
    setFetchSpeeds((prev) =>
      prev.includes(sp)
        ? prev.length > 1
          ? prev.filter((s) => s !== sp)
          : prev
        : [...prev, sp]
    );
  };

  const toggleGlobalTimeClass = (tc: TimeClass) => {
    setGlobalTimeClasses((prev) => {
      if (prev.length === ALL_TIME_CLASSES.length) {
        return [tc];
      }
      if (prev.includes(tc)) {
        const next = prev.filter((item) => item !== tc);
        return next.length === 0 ? ALL_TIME_CLASSES : next;
      }
      return [...prev, tc];
    });
  };

  const isAllTimeClassesSelected =
    globalTimeClasses.length === ALL_TIME_CLASSES.length;

  const drawerGamesList = useMemo(() => {
    if (!gamesDrawer) return [];
    const setIds = new Set(gamesDrawer.gameIds);
    return games.filter((g) => setIds.has(g.gameId));
  }, [gamesDrawer, games]);

  const navItems: Array<{
    id: MainTab;
    labelAr: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'overview', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: BarChart3 },
    { id: 'openings_trainer', labelAr: 'تعليم الافتتاحيات', labelEn: 'Openings Trainer', icon: GraduationCap },
    { id: 'openings', labelAr: 'الافتتاحيات', labelEn: 'Openings', icon: BookOpen },
    { id: 'opening_tree', labelAr: 'شجرة افتتاحياتك', labelEn: 'Opening Tree', icon: GitBranch },
    { id: 'mistakes', labelAr: 'الأخطاء', labelEn: 'Mistakes', icon: ShieldAlert },
    { id: 'tactics', labelAr: 'التكتيكات', labelEn: 'Tactics', icon: Target },
    { id: 'time_tilt', labelAr: 'الوقت والنفسية', labelEn: 'Time & Plan', icon: Clock },
    { id: 'explorer', labelAr: 'الاستكشاف', labelEn: 'Explorer', icon: Sparkles },
  ];

  const showStatisticalScopeBar =
    !isFetchPanelOpen &&
    !selectedGameForAnalysis &&
    activeTab !== 'explorer' &&
    activeTab !== 'openings_trainer';

  const isDesktopBoardWorkspace =
    Boolean(selectedGameForAnalysis) ||
    (!isFetchPanelOpen &&
      (activeTab === 'tactics' ||
        activeTab === 'explorer' ||
        activeTab === 'opening_tree'));

  const scopeSummaryLabel = useMemo(
    () =>
      formatScopeFilterSummary({
        platformScope: globalPlatformScope,
        timeClasses: globalTimeClasses,
        ratedFilter: globalRatedFilter,
        filteredCount: filteredGames.length,
        language,
      }),
    [globalPlatformScope, globalTimeClasses, globalRatedFilter, filteredGames.length, language]
  );

  const hasTacticsSubMode = warmupMode || customTrainingSession !== null;
  const backSnapshot: AppBackStateSnapshot = useMemo(
    () => ({
      hasUpdateModal: availableUpdate !== null,
      isNavDrawerOpen,
      hasGamesDrawer: gamesDrawer !== null,
      hasSelectedGame: selectedGameForAnalysis !== null,
      isFetchPanelOpen,
      activeTab,
      openingsInnerDepth: openingsBackDepth,
      isScopeBarExpanded: isScopeBarExpanded && showStatisticalScopeBar,
      hasTacticsSubMode,
    }),
    [
      availableUpdate,
      isNavDrawerOpen,
      gamesDrawer,
      selectedGameForAnalysis,
      isFetchPanelOpen,
      activeTab,
      openingsBackDepth,
      isScopeBarExpanded,
      showStatisticalScopeBar,
      hasTacticsSubMode,
    ]
  );

  const backSnapshotRef = useRef<AppBackStateSnapshot>(backSnapshot);
  backSnapshotRef.current = backSnapshot;

  const currentBackDepth = useMemo(
    () => computeAppBackDepth(backSnapshot),
    [backSnapshot]
  );

  const executeBackStep = useCallback((options?: { allowNativeExit?: boolean }) => {
    const action = resolveBackAction(backSnapshotRef.current);

    if (action === 'root_back') {
      const outcome = resolveRootBackPress({
        nowMs: Date.now(),
        lastRootBackPressMs: lastRootBackPressMsRef.current,
        windowMs: 2000,
      });
      if (outcome.action === 'warn') {
        lastRootBackPressMsRef.current = outcome.nextTimestampMs;
        setExitPromptToast(true);
      } else {
        lastRootBackPressMsRef.current = null;
        setExitPromptToast(false);
        if (options?.allowNativeExit && Capacitor.isNativePlatform()) {
          void CapacitorApp.exitApp().catch(() => {});
        }
      }
      return;
    }

    lastRootBackPressMsRef.current = null;
    setExitPromptToast(false);

    switch (action) {
      case 'close_update_modal':
        setAvailableUpdate(null);
        break;
      case 'close_nav_drawer':
        setIsNavDrawerOpen(false);
        break;
      case 'close_games_drawer':
        setGamesDrawer(null);
        break;
      case 'close_game_analysis':
        startTransition(() => setSelectedGameForAnalysis(null));
        break;
      case 'close_fetch_panel':
        setIsFetchPanelOpen(false);
        break;
      case 'openings_inner_back':
        if (openingsBackHandlerRef.current) {
          const handled = openingsBackHandlerRef.current();
          if (!handled) {
            setVisualTab('overview');
            startTransition(() => setActiveTab('overview'));
          }
        } else {
          setVisualTab('overview');
          startTransition(() => setActiveTab('overview'));
        }
        break;
      case 'collapse_scope_bar':
        setIsScopeBarExpanded(false);
        break;
      case 'exit_tactics_submode':
        setWarmupMode(false);
        setCustomTrainingSession(null);
        break;
      case 'return_to_overview':
        setVisualTab('overview');
        startTransition(() => setActiveTab('overview'));
        break;
    }
  }, []);

  // Native Android / Capacitor hardware Back button listener
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    void CapacitorApp.addListener('backButton', () => {
      if (!disposed) {
        executeBackStep({ allowNativeExit: true });
      }
    })
      .then((handle) => {
        if (disposed) {
          void handle.remove().catch(() => {});
        } else {
          listenerHandle = handle;
        }
      })
      .catch(() => {});

    return () => {
      disposed = true;
      void listenerHandle?.remove().catch(() => {});
    };
  }, [executeBackStep]);

  // Capture first real user gesture on Web so Chrome allows pushing the root sentinel entry
  useEffect(() => {
    if (Capacitor.isNativePlatform() || hasWebUserGesture) return;

    const markGesture = () => {
      setHasWebUserGesture(true);
    };
    window.addEventListener('pointerdown', markGesture, { once: true, passive: true });
    window.addEventListener('keydown', markGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', markGesture);
      window.removeEventListener('keydown', markGesture);
    };
  }, [hasWebUserGesture]);

  // Web browser history / popstate fallback synced cleanly to in-app navigation depth
  // Uses depth -1 as the exit sentinel beneath root depth 0 so pressing Back at root shows the exit toast.
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !isStartupHydrated) return;

    const currentState = window.history.state;
    const isManaged =
      currentState &&
      typeof currentState === 'object' &&
      currentState.__cmNav === true &&
      typeof currentState.__cmDepth === 'number';

    if (!isManaged) {
      window.history.replaceState(
        { __cmNav: true, __cmDepth: -1 },
        '',
        window.location.href
      );
      currentHistoryDepthRef.current = -1;
    } else {
      currentHistoryDepthRef.current = currentState.__cmDepth;
    }
  }, [isStartupHydrated]);

  useEffect(() => {
    if (Capacitor.isNativePlatform() || !isStartupHydrated) return;

    if (exitPromptToast) {
      if (currentBackDepth === 0) {
        // Keep history at -1 during the 2s exit window so a second Back press exits naturally
        return;
      }
      setExitPromptToast(false);
      lastRootBackPressMsRef.current = null;
    }

    if (!hasWebUserGesture && currentBackDepth === 0) {
      return;
    }

    const prevDepth = currentHistoryDepthRef.current;
    const targetDepth = currentBackDepth;
    if (targetDepth > prevDepth) {
      for (let d = prevDepth + 1; d <= targetDepth; d++) {
        window.history.pushState(
          { __cmNav: true, __cmDepth: d },
          '',
          window.location.href
        );
      }
      currentHistoryDepthRef.current = targetDepth;
    } else if (targetDepth < prevDepth) {
      const delta = prevDepth - targetDepth;
      programmaticBackTargetRef.current = targetDepth;
      currentHistoryDepthRef.current = targetDepth;
      window.history.go(-delta);
    }
  }, [currentBackDepth, isStartupHydrated, hasWebUserGesture, exitPromptToast]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const onPopState = (ev: PopStateEvent) => {
      const state = ev.state;
      const poppedDepth =
        state &&
        typeof state === 'object' &&
        state.__cmNav === true &&
        typeof state.__cmDepth === 'number'
          ? state.__cmDepth
          : -1;

      // Ignore history.go(-delta) fired programmatically when user closed UI with an X/Back button
      if (programmaticBackTargetRef.current !== null) {
        if (poppedDepth === programmaticBackTargetRef.current) {
          programmaticBackTargetRef.current = null;
          currentHistoryDepthRef.current = poppedDepth;
        }
        return;
      }

      const prevDepth = currentHistoryDepthRef.current;
      currentHistoryDepthRef.current = poppedDepth;

      // Only trigger back handling on actual Back navigation (ignore Forward)
      if (poppedDepth < prevDepth) {
        executeBackStep({ allowNativeExit: false });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [executeBackStep]);

  const handleQuickCommand = useCallback(
    (payload: QuickCommandPayload) => {
      switch (payload.kind) {
        case 'tab':
          navigateToTab(payload.tab);
          break;
        case 'open_fetch':
          setSelectedGameForAnalysis(null);
          setIsFetchPanelOpen(true);
          break;
        case 'open_shortcuts':
          setIsShortcutsOpen(true);
          break;
        case 'toggle_language':
          toggleLanguage();
          break;
        case 'toggle_theme':
          toggleDarkMode();
          break;
        case 'filter_preset':
          if (payload.reset) {
            setGlobalPlatformScope('all');
            setGlobalTimeClasses(ALL_TIME_CLASSES);
            setGlobalRatedFilter('all');
          } else {
            if (payload.platform) setGlobalPlatformScope(payload.platform);
            if (payload.timeClasses) setGlobalTimeClasses(payload.timeClasses);
            if (payload.rated) setGlobalRatedFilter(payload.rated);
          }
          break;
        case 'open_opening':
          setOpeningsFilterRequest({
            query: payload.familyName,
            exactFamilyName: payload.familyName,
            color: 'all',
            nonce: Date.now(),
          });
          navigateToTab('openings');
          break;
        case 'open_opponent':
          setGamesDrawer({
            title:
              languageRef.current === 'ar'
                ? `مباريات ضد ${payload.opponentName}`
                : `Games vs ${payload.opponentName}`,
            gameIds: payload.gameIds,
          });
          break;
        case 'open_phase_tactics':
          setWarmupMode(false);
          setCustomTrainingSession(null);
          setPuzzleFilterTheme('all');
          setPuzzleFilterPhase(payload.phase);
          navigateToTab('tactics');
          break;
      }
    },
    [navigateToTab]
  );

  useEffect(() => {
    const TAB_KEYS: MainTab[] = [
      'overview',
      'openings_trainer',
      'openings',
      'opening_tree',
      'mistakes',
      'tactics',
      'time_tilt',
      'explorer',
    ];
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsShortcutsOpen(false);
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (isEditableEventTarget(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsCommandPaletteOpen(false);
        setIsShortcutsOpen((prev) => !prev);
        return;
      }

      // 1-8 quick tab switch (only when outside game analysis and modals)
      if (
        !selectedGameForAnalysis &&
        !isCommandPaletteOpen &&
        !isShortcutsOpen &&
        !isNavDrawerOpen &&
        !gamesDrawer &&
        e.key >= '1' &&
        e.key <= '8'
      ) {
        const idx = Number(e.key) - 1;
        const targetTab = TAB_KEYS[idx];
        if (targetTab) {
          e.preventDefault();
          navigateToTab(targetTab);
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [
    selectedGameForAnalysis,
    isCommandPaletteOpen,
    isShortcutsOpen,
    isNavDrawerOpen,
    gamesDrawer,
    navigateToTab,
  ]);

  const currentMobileHeaderLabel = selectedGameForAnalysis
    ? isAr
      ? 'تحليل المباراة'
      : 'Game Analysis'
    : isFetchPanelOpen
    ? isAr
      ? 'الحساب والجلب'
      : 'Accounts & Fetch'
    : (() => {
        const item = navItems.find((n) => n.id === visualTab);
        return item ? (isAr ? item.labelAr : item.labelEn) : '';
      })();

  return (
    <div
      className={`min-h-screen w-full overflow-x-hidden flex flex-col bg-[var(--cm-bg)] text-[var(--cm-text)] transition-colors ${
        isDesktopBoardWorkspace
          ? 'lg:h-screen lg:max-h-screen lg:overflow-hidden pb-6 lg:pb-0'
          : 'pb-6'
      }`}
    >
      {/* Top Bar: Compact Single-Row Header (Mobile-First, NOT fixed/sticky) */}
      <header className="w-full shrink-0 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] px-3 sm:px-6 py-2">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">
          {/* Hamburger Drawer Button + Brand Wordmark with Queen Crown SVG */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              data-testid="nav-drawer-open-btn"
              onClick={() => setIsNavDrawerOpen(true)}
              aria-label={isAr ? 'القائمة والإعدادات' : 'Menu & Settings'}
              title={isAr ? 'القائمة والإعدادات' : 'Menu & Settings'}
              aria-expanded={isNavDrawerOpen}
              className="p-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] cm-press shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                navigateToTab('overview');
              }}
              className="flex items-center gap-2 font-bold text-base sm:text-lg tracking-tight text-[var(--cm-text)] cm-press shrink-0"
            >
              <ChessMindLogo className="w-6 h-6 sm:w-7 sm:h-7 shadow-xs shrink-0" />
              <span>ChessMind</span>
              <span className="hidden 2xl:inline text-xs font-normal text-[var(--cm-text-muted)]">
                {isAr
                  ? '— مُحلّل الشطرنج الشخصي والمدرب التفاعلي'
                  : '— Personal Chess Analyzer & Trainer'}
              </span>
            </a>
          </div>

          {/* Desktop Section Links */}
          <nav
            aria-label={isAr ? 'التنقل الرئيسي' : 'Main Navigation'}
            className="hidden lg:flex items-center gap-1 text-xs font-bold text-[var(--cm-text-muted)]"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-tab-${item.id}`}
                onClick={() => navigateToTab(item.id)}
                className={`px-2 py-1.5 rounded-md whitespace-nowrap cm-press ${
                  visualTab === item.id && !selectedGameForAnalysis && !isFetchPanelOpen
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                    : 'hover:bg-[var(--cm-surface)] hover:text-[var(--cm-text)]'
                }`}
              >
                {isAr ? item.labelAr : item.labelEn}
              </button>
            ))}
          </nav>

          {/* Compact Quick Commands (Ctrl+K), Shortcuts (?), and Mobile View Label */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              data-testid="mobile-header-view-label"
              className="lg:hidden text-xs font-semibold text-[var(--cm-text-muted)] truncate max-w-[30vw] text-end"
            >
              {currentMobileHeaderLabel}
            </span>
            <button
              type="button"
              data-testid="command-palette-open-btn"
              onClick={() => setIsCommandPaletteOpen(true)}
              aria-label={isAr ? 'شريط الأوامر السريع (Ctrl+K)' : 'Quick Commands (Ctrl+K)'}
              title={isAr ? 'شريط الأوامر السريع (Ctrl+K)' : 'Quick Commands (Ctrl+K)'}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] text-xs font-semibold cm-press shrink-0"
            >
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline text-[11px] font-mono" dir="ltr">
                Ctrl+K
              </span>
            </button>
            <button
              type="button"
              data-testid="shortcuts-help-open-btn"
              onClick={() => setIsShortcutsOpen(true)}
              aria-label={isAr ? 'اختصارات لوحة المفاتيح (?)' : 'Keyboard Shortcuts (?)'}
              title={isAr ? 'اختصارات لوحة المفاتيح (?)' : 'Keyboard Shortcuts (?)'}
              className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] cm-press shrink-0"
            >
              <Keyboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Hidden File Inputs for PGN Upload and JSON Backup Import */}
      <input
        ref={pgnFileInputRef}
        type="file"
        accept=".pgn,text/plain"
        onChange={handlePgnFileUpload}
        className="hidden"
        aria-label={isAr ? 'رفع ملف PGN يدوياً' : 'Upload PGN file manually'}
      />
      <input
        ref={jsonImportInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportBackupJson}
        className="hidden"
        aria-label={isAr ? 'استيراد نسخة احتياطية JSON' : 'Import JSON backup'}
      />

      {/* Single Game Full Analysis & Debug View */}
      {selectedGameForAnalysis ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center p-8 text-xs font-semibold text-[var(--cm-text-muted)]">
              {isAr ? 'جاري تحميل التحليل...' : 'Loading analysis...'}
            </div>
          }
        >
          <GameAnalysisView
            game={selectedGameForAnalysis.game}
            initialPly={selectedGameForAnalysis.initialPly}
            language={language}
            linkedUsernames={linkedUsernames}
            playerCoachProfile={playerCoachProfile}
            stockfishDepth={stockfishDepth}
            isReanalyzing={isReanalyzingSingle}
            reanalyzeProgressText={reanalyzeSingleText}
            isBatchAnalyzing={isAnalyzing}
            onReanalyzeLocally={handleReanalyzeSingleGameLocally}
            onBackToDashboard={() =>
              startTransition(() => setSelectedGameForAnalysis(null))
            }
          />
        </Suspense>
      ) : (
        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto ${
            isDesktopBoardWorkspace
              ? 'px-2.5 sm:px-6 py-1.5 sm:py-3 min-h-0 flex flex-col gap-1.5 sm:gap-3 lg:overflow-hidden'
              : 'px-3 sm:px-6 py-4 space-y-4'
          }`}
        >
          {/* Clean Reset on App Update Banner */}
          {updateResetNotice && (
            <div
              role="status"
              data-testid="update-reset-banner"
              className="p-3.5 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] text-xs text-[var(--cm-text)] flex flex-wrap items-center justify-between gap-3 shadow-xs cm-panel-slide"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                <span>
                  {isAr
                    ? 'تم تطبيق التحديث الجديد ومسح جميع البيانات السابقة تلقائياً — التطبيق جاهز للبدء من جديد بكامل التحديثات.'
                    : 'App updated — all previous data was wiped automatically for a clean fresh start.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setUpdateResetNotice(false)}
                aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss'}
                className="p-1 rounded hover:bg-[var(--cm-surface-alt)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Auto-Resume Banner */}
          {autoResumeBanner && (
            <div
              role="status"
              data-testid="auto-resume-banner"
              className="p-3.5 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-accent-soft)] text-xs text-[var(--cm-text)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                <div>
                  <span className="font-bold">
                    {isAr
                      ? 'تم استكمال التحليل تلقائياً من حيث توقف:'
                      : 'Auto-Resumed batch analysis from where it stopped:'}
                  </span>{' '}
                  <span>
                    {isAr
                      ? `متبقي ${formatGamesCount(autoResumeBanner.remainingCount, 'ar')} غير محللة.`
                      : `${formatGamesCount(autoResumeBanner.remainingCount, 'en')} remaining in queue.`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCancelAutoResumeSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isAr ? 'إلغاء الاستكمال' : 'Cancel Resume'}</span>
              </button>
            </div>
          )}

          {/* Collapsible Account & Data Fetch Panel ("الحساب والجلب") */}
          {isFetchPanelOpen && (
            <section
              data-testid="account-fetch-panel"
              className="p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4 shadow-xs cm-panel-slide"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-[var(--cm-text)]">
                    {isAr
                      ? 'ربط الحسابات وجلب المباريات (Lichess + Chess.com + PGN)'
                      : 'Connect Accounts & Fetch Games (Lichess + Chess.com + PGN)'}
                  </h1>
                  <p className="text-xs text-[var(--cm-text-muted)]">
                    {isAr
                      ? 'يعمل 100% على جهازك بدون كلمات مرور أو سيرفر خلفي. اربط حساباً واحداً أو الحسابين معاً.'
                      : '100% Client-Side with zero passwords or backend servers. Link one or both usernames.'}
                  </p>
                </div>

                {/* Action utilities with flex-wrap + gap */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="full-reset-app-btn"
                    onClick={handleFullResetAppClick}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[#B91C1C]/60 bg-[#B91C1C]/10 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#B91C1C]/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'مسح الكل والبدء من جديد'
                        : 'Wipe All & Start Fresh'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="clear-and-reanalyze-rapid-btn"
                    onClick={handleClearAndReanalyzeRapidClick}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'مسح وإعادة تحليل الرابيد'
                        : 'Clear & Reanalyze Rapid'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => pgnFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cm-accent)] text-[var(--cm-accent)] hover:bg-[var(--cm-accent-soft)] transition-colors"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع ملف PGN' : 'Upload PGN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportBackupJson}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-alt)] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jsonImportInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-alt)] transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استيراد JSON' : 'Import JSON'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="close-fetch-panel-btn"
                    onClick={() => setIsFetchPanelOpen(false)}
                    aria-label={isAr ? 'إغلاق الحساب والجلب' : 'Close Accounts & Fetch'}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] cm-press"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إغلاق' : 'Close'}</span>
                  </button>
                </div>
              </div>

              {/* Dual-Platform Form */}
              <form
                onSubmit={handleFetchAndAnalyzeSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
              >
                {/* Lichess Username Input */}
                <div className="lg:col-span-2 min-w-0">
                  <label
                    htmlFor="lichess-username-input"
                    className="block text-xs font-semibold text-[var(--cm-text-muted)] mb-1"
                  >
                    {isAr ? 'حساب Lichess' : 'Lichess Username'}
                  </label>
                  <input
                    id="lichess-username-input"
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={isAr ? 'مثال: DrNykterstein' : 'e.g. DrNykterstein'}
                    className="w-full min-w-0 px-3 py-2 text-xs font-mono rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>

                {/* Chess.com Username Input */}
                <div className="lg:col-span-2 min-w-0">
                  <label
                    htmlFor="chesscom-username-input"
                    className="block text-xs font-semibold text-[var(--cm-text-muted)] mb-1"
                  >
                    {isAr ? 'حساب Chess.com' : 'Chess.com Username'}
                  </label>
                  <input
                    id="chesscom-username-input"
                    type="text"
                    dir="ltr"
                    value={chessComUsername}
                    onChange={(e) => setChessComUsername(e.target.value)}
                    placeholder={isAr ? 'مثال: Hikaru' : 'e.g. Hikaru'}
                    className="w-full min-w-0 px-3 py-2 text-xs font-mono rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>

                {/* Period Filter (filters Chess.com /YYYY/MM archives before downloading) */}
                <div className="lg:col-span-2 min-w-0">
                  <label
                    htmlFor="filter-period"
                    className="block text-xs font-semibold text-[var(--cm-text-muted)] mb-1"
                  >
                    {isAr ? 'المدة الزمنية' : 'Time Period'}
                  </label>
                  <select
                    id="filter-period"
                    value={periodDays}
                    onChange={(e) =>
                      setPeriodDays(
                        e.target.value === 'all'
                          ? 'all'
                          : (Number(e.target.value) as 7 | 30 | 90 | 365)
                      )
                    }
                    className="w-full min-w-0 px-2.5 py-2 text-xs rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                  >
                    <option value="7">{isAr ? 'آخر 7 أيام' : 'Last 7 days'}</option>
                    <option value="30">{isAr ? 'آخر 30 يوماً' : 'Last 30 days'}</option>
                    <option value="90">{isAr ? 'آخر 3 أشهر' : 'Last 3 months'}</option>
                    <option value="365">{isAr ? 'آخر سنة' : 'Last year'}</option>
                    <option value="all">{isAr ? 'كل الفترات' : 'All time'}</option>
                  </select>
                </div>

                {/* Max Games & Batch Analysis Depth (Fast Depth 15 vs Deep Depth 19) */}
                <div className="lg:col-span-3 grid grid-cols-2 gap-2 min-w-0">
                  <div className="min-w-0">
                    <label
                      htmlFor="filter-max-games"
                      className="block text-xs font-semibold text-[var(--cm-text-muted)] mb-1"
                    >
                      {isAr ? 'أقصى عدد' : 'Max Games'}
                    </label>
                    <select
                      id="filter-max-games"
                      data-testid="filter-max-games"
                      value={maxGames}
                      onChange={(e) => setMaxGames(Number(e.target.value))}
                      className="w-full min-w-0 px-2 py-2 text-xs font-mono rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                    >
                      <option value={0}>
                        {isAr ? 'الكل (الأرشيف الكامل)' : 'All (Full Archive)'}
                      </option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={300}>300</option>
                      <option value={600}>600</option>
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="stockfish-depth"
                      className="block text-xs font-semibold text-[var(--cm-text-muted)] mb-1"
                    >
                      {isAr ? 'عمق المحرك' : 'Engine Depth'}
                    </label>
                    <select
                      id="stockfish-depth"
                      data-testid="stockfish-depth-select"
                      value={stockfishDepth}
                      onChange={(e) =>
                        setStockfishDepth(Number(e.target.value))
                      }
                      className="w-full min-w-0 px-2 py-2 text-xs font-mono rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                    >
                      <option value={14}>
                        {isAr ? 'قياسي (عمق 14 — افتراضي)' : 'Standard (Depth 14 — Default)'}
                      </option>
                      <option value={15}>
                        {isAr ? 'سريع (عمق 15)' : 'Fast (Depth 15)'}
                      </option>
                      <option value={17}>
                        {isAr ? 'متوازن (عمق 17)' : 'Balanced (Depth 17)'}
                      </option>
                      <option value={19}>
                        {isAr ? 'عميق (عمق 19)' : 'Deep (Depth 19)'}
                      </option>
                    </select>
                  </div>
                </div>

                {/* Fetch & Sync Buttons */}
                <div className="lg:col-span-3 min-w-0 flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={isAnalyzing}
                    className="flex-1 py-2 px-3 text-xs font-bold text-[var(--accent-text)] bg-[var(--accent)] hover:opacity-90 disabled:opacity-50 rounded-lg cm-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isAnalyzing
                        ? isAr
                          ? 'جاري التحليل...'
                          : 'Analyzing...'
                        : isAr
                        ? 'حلّل مبارياتي'
                        : 'Fetch & Analyze'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="sync-latest-btn"
                    disabled={isAnalyzing}
                    onClick={handleSyncLatestGamesClick}
                    className="py-2 px-2.5 text-xs font-bold text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-90 border border-[var(--accent-border)] disabled:opacity-50 rounded-lg cm-press inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isAnalyzing ? 'animate-spin' : ''
                      }`}
                    />
                    <span>{isAr ? 'تحديث الأحدث' : 'Sync Latest'}</span>
                  </button>
                </div>
              </form>

              {/* Parallel Workers (Mobile: 1..4, Desktop: 1..6, default 2) & Optional IndexedDB Position Cache Settings */}
              <div
                data-testid="parallel-engine-settings"
                className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--cm-border)] text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="parallel-workers-select"
                    className="font-semibold text-[var(--cm-text)] inline-flex items-center gap-1.5"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[var(--cm-accent)]" />
                    <span>
                      {isAr ? 'عدد العمال المتوازيين:' : 'Parallel Workers:'}
                    </span>
                  </label>
                  <select
                    id="parallel-workers-select"
                    data-testid="worker-count-select"
                    value={workerCounters.configuredWorkers}
                    disabled={isAnalyzing}
                    onChange={(e) => handleWorkerCountChange(Number(e.target.value))}
                    className="px-2.5 py-1 text-xs font-mono font-bold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] disabled:opacity-60"
                  >
                    {workerLimits.options.map((n) => (
                      <option key={n} value={n}>
                        {n} {n === workerLimits.defaultWorkers ? (isAr ? '(افتراضي)' : '(default)') : ''}
                      </option>
                    ))}
                  </select>
                  <span
                    data-testid="settings-active-workers-counter"
                    className="text-[11px] text-[var(--cm-text-muted)] font-mono"
                  >
                    {isAr
                      ? `النشط الآن: ${workerCounters.activeWorkers}/${workerCounters.configuredWorkers}`
                      : `Active: ${workerCounters.activeWorkers}/${workerCounters.configuredWorkers}`}
                  </span>
                  <span
                    data-testid="settings-engine-status-pill"
                    data-engine-variant={settingsEngineBadge.variant}
                    title={settingsEngineBadge.title}
                    dir="ltr"
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md border whitespace-nowrap ${
                      settingsEngineBadge.variant === 'stockfish'
                        ? 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/45'
                        : settingsEngineBadge.variant === 'fallback'
                        ? 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/50'
                        : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border-[var(--cm-border)]'
                    }`}
                  >
                    {settingsEngineBadge.variant === 'stockfish' && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[var(--sem-good-border)] shrink-0"
                      />
                    )}
                    <span>{settingsEngineBadge.label}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      data-testid="position-cache-toggle"
                      checked={usePositionCache}
                      disabled={isAnalyzing}
                      onChange={(e) => handlePositionCacheToggle(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[var(--cm-accent)] rounded"
                    />
                    <span className="font-semibold text-[var(--cm-text)]">
                      {isAr
                        ? 'تفعيل ذاكرة المواقف المتكررة'
                        : 'Enable Repeated Position Cache'}
                    </span>
                  </label>
                  <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                    ({cachedPositionsCount} {isAr ? 'موقف مخزّن' : 'cached'})
                  </span>
                  {cachedPositionsCount > 0 && !isAnalyzing && (
                    <button
                      type="button"
                      data-testid="clear-position-cache-btn"
                      onClick={handleClearPositionCache}
                      className="px-2 py-0.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[11px] font-semibold cm-press"
                    >
                      {isAr ? 'مسح الكاش' : 'Clear Cache'}
                    </button>
                  )}
                </div>
              </div>

              {/* Minimal Board & Piece Theme Selector (persisted in localStorage, preserves Anti-Inversion Guard) */}
              <div
                data-testid="board-appearance-settings"
                className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--cm-border)] text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--cm-text)] whitespace-nowrap">
                    {isAr ? 'مظهر الرقعة والقطع:' : 'Board & Pieces:'}
                  </span>
                  <div
                    role="group"
                    aria-label={isAr ? 'ألوان الرقعة' : 'Board palette'}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {BOARD_PALETTES.map((pal) => {
                      const active = boardPalette === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          data-testid={`board-palette-${pal.id}`}
                          aria-pressed={active}
                          onClick={() => setBoardPalette(pal.id)}
                          title={isAr ? pal.labelAr : pal.labelEn}
                          className={`cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
                            active
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border-[var(--cm-border)] hover:text-[var(--cm-text)]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="cm-board-isolated grid grid-cols-2 w-3.5 h-3.5 rounded-[3px] overflow-hidden border border-black/15 shrink-0"
                          >
                            <span style={{ backgroundColor: pal.lightHex }} />
                            <span style={{ backgroundColor: pal.darkHex }} />
                            <span style={{ backgroundColor: pal.darkHex }} />
                            <span style={{ backgroundColor: pal.lightHex }} />
                          </span>
                          <span>{isAr ? pal.labelAr : pal.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  role="group"
                  aria-label={isAr ? 'شكل القطع' : 'Piece style'}
                  className="flex items-center gap-1.5"
                >
                  {PIECE_STYLES.map((st) => {
                    const active = pieceStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`piece-style-${st.id}`}
                        aria-pressed={active}
                        onClick={() => setPieceStyle(st.id)}
                        title={isAr ? st.labelAr : st.labelEn}
                        className={`cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]'
                            : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border-[var(--cm-border)] hover:text-[var(--cm-text)]'
                        }`}
                      >
                        <span className="cm-board-isolated w-4 h-4 inline-flex items-center justify-center shrink-0">
                          <ChessPieceSvg piece="wN" styleVariant={st.id} />
                        </span>
                        <span>{isAr ? st.labelAr : st.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fetch Time Controls & Game Type (Rated / Unrated) Selection */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--cm-border)] text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[var(--cm-text-muted)]">
                      {isAr
                        ? 'أنواع الوقت المطلوب جلبها:'
                        : 'Time Controls to fetch:'}
                    </span>
                    {ALL_TIME_CLASSES.map((sp) => {
                      const active = fetchSpeeds.includes(sp);
                      return (
                        <button
                          key={sp}
                          type="button"
                          data-testid={`fetch-speed-${sp}`}
                          aria-pressed={active}
                          onClick={() => toggleFetchSpeed(sp)}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold cm-press ${
                            active
                              ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)]'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]'
                          }`}
                        >
                          {sp.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[var(--cm-text-muted)]">
                      {isAr ? 'نوع المباريات:' : 'Game Type:'}
                    </span>
                    {(
                      [
                        { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                        { id: 'rated', labelAr: 'المصنفة فقط', labelEn: 'Rated Only' },
                        { id: 'unrated', labelAr: 'غير المصنفة فقط', labelEn: 'Unrated Only' },
                      ] as Array<{ id: RatedFilterMode; labelAr: string; labelEn: string }>
                    ).map((opt) => {
                      const active = fetchRatedFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`fetch-rated-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => setFetchRatedFilter(opt.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold cm-press ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                          }`}
                        >
                          {isAr ? opt.labelAr : opt.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="text-xs text-[var(--cm-text-muted)] tabular-nums">
                  {isAr ? 'المحفوظ محلياً:' : 'Saved locally:'}{' '}
                  <strong className="font-mono text-[var(--cm-text)]">
                    {formatGamesCount(games.length, language)}
                  </strong>{' '}
                  ·{' '}
                  <strong className="font-mono text-[var(--cm-text)]">
                    {formatPuzzlesCount(puzzles.length, language)}
                  </strong>
                  {latestSavedGameTimestamp !== null && (
                    <span>
                      {' '}
                      ·{' '}
                      <strong className="font-mono text-[var(--cm-text)]" dir="ltr">
                        {formatGameTimestampAr(latestSavedGameTimestamp, language)}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Sync Status Notification */}
          {syncNotification && (
            <div
              role="status"
              data-testid="sync-status-banner"
              className="p-3 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] text-[var(--cm-text)] text-xs flex flex-wrap items-center justify-between gap-2 cm-panel-slide"
            >
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                <span className="font-bold">{syncNotification.messageAr}</span>
                {syncNotification.latestTimestampMs && (
                  <span className="font-mono text-[var(--cm-text-muted)]" dir="ltr">
                    ({formatGameTimestampAr(syncNotification.latestTimestampMs, language)})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSyncNotification(null)}
                className="p-1 rounded hover:bg-[var(--cm-surface-alt)] cm-press"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Contextual & Collapsible Parallel Analysis Performance Panel */}
          {(() => {
            const perfDisplay = resolvePerformancePanelDisplay({
              isFetchPanelOpen,
              isAnalyzing,
              hasRunAnalysisInSession,
              isDismissed: isPerfBannerDismissed,
              completedCount,
              totalToAnalyze,
              configuredWorkers: workerCounters.configuredWorkers,
              telemetry: analysisTelemetry,
            });
            if (perfDisplay.mode === 'hidden') return null;
            return (
              <AnalysisPerformancePanel
                mode={perfDisplay.mode}
                isAr={isAr}
                isAnalyzing={isAnalyzing}
                isPaused={isPaused}
                isNativeBackgroundMode={isNativeBackgroundMode}
                wakeLockActive={wakeLockActive}
                wakeLockSupported={wakeLockSupported}
                progressText={progressText}
                telemetry={analysisTelemetry}
                depth={stockfishDepth}
                activeWorkers={workerCounters.activeWorkers}
                configuredWorkers={workerCounters.configuredWorkers}
                completedCount={completedCount}
                totalToAnalyze={totalToAnalyze}
                onTogglePause={() => {
                  const nextPaused = !isPaused;
                  setIsPaused(nextPaused);
                  isPausedRef.current = nextPaused;
                  setAnalysisSessionRunningState(!nextPaused);
                  if (isNativeBatchActiveRef.current) {
                    void nativeBackgroundAnalysis.setPaused(nextPaused);
                  }
                }}
                onCancel={handleCancelAutoResumeSession}
                onDismiss={() => setIsPerfBannerDismissed(true)}
              />
            );
          })()}

          {/* API Error Banner */}
          {apiErrorBanner && (
            <div className="p-3.5 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 text-xs text-[#991B1B] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2 max-w-3xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="[overflow-wrap:anywhere]">{apiErrorBanner}</div>
              </div>
              <button
                type="button"
                onClick={() => pgnFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-[#991B1B] text-white shrink-0"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>{isAr ? 'رفع ملف PGN يدوياً' : 'Upload PGN'}</span>
              </button>
            </div>
          )}

          {/* JSON Backup Import Summary */}
          {importSummary && (
            <div className="p-3 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] text-[var(--cm-text)] text-xs flex items-center justify-between gap-2 cm-panel-slide">
              <div>
                {importSummary.valid ? (
                  <span>
                    {isAr
                      ? `تم استيراد النسخة الاحتياطية: +${formatGamesCount(importSummary.addedGames, 'ar')}، الإجمالي: ${formatGamesCount(importSummary.totalGamesAfter, 'ar')} و${formatPuzzlesCount(importSummary.totalPuzzlesAfter, 'ar')}.`
                      : `Backup imported: +${formatGamesCount(importSummary.addedGames, 'en')}, total ${formatGamesCount(importSummary.totalGamesAfter, 'en')} and ${formatPuzzlesCount(importSummary.totalPuzzlesAfter, 'en')}.`}
                  </span>
                ) : (
                  <span>{importSummary.error}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setImportSummary(null)}
                className="p-1 cm-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ===================================================================== */}
          {/* COLLAPSIBLE & CONTEXT-AWARE GLOBAL SCOPE BAR                          */}
          {/* Shown only in statistical views (hidden in Settings/Fetch, Analysis, Explorer) */}
          {/* ===================================================================== */}
          {showStatisticalScopeBar && (
            <section
              data-testid="global-scope-bar"
              className="rounded-lg sm:rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden shrink-0"
            >
              {/* Single Compact Summary Toggle Row */}
              <button
                type="button"
                data-testid="scope-bar-toggle"
                aria-expanded={isScopeBarExpanded}
                onClick={() => setIsScopeBarExpanded((v) => !v)}
                className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[var(--cm-surface-alt)]/50 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
                  <span className="font-bold text-[var(--cm-text-muted)] shrink-0">
                    {isAr ? 'الفلتر:' : 'Scope:'}
                  </span>
                  <span
                    data-testid="scope-bar-summary"
                    className="font-bold text-[var(--cm-text)] truncate"
                  >
                    {scopeSummaryLabel}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cm-text-muted)] shrink-0">
                  <span>
                    {isScopeBarExpanded
                      ? isAr
                        ? 'إخفاء'
                        : 'Hide'
                      : isAr
                      ? 'تغيير'
                      : 'Filter'}
                  </span>
                  {isScopeBarExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              {/* One-Click Quick Filter Presets (synced directly with scope state) */}
              <div
                data-testid="scope-quick-presets"
                className="px-2.5 sm:px-3.5 pb-2 pt-0.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]"
              >
                {(
                  [
                    {
                      id: 'all',
                      labelAr: 'الكل',
                      labelEn: 'All',
                      active:
                        globalPlatformScope === 'all' &&
                        isAllTimeClassesSelected &&
                        globalRatedFilter === 'all',
                      onClick: () => {
                        setGlobalPlatformScope('all');
                        setGlobalTimeClasses(ALL_TIME_CLASSES);
                        setGlobalRatedFilter('all');
                      },
                    },
                    {
                      id: 'rated',
                      labelAr: 'المصنفة',
                      labelEn: 'Rated',
                      active: globalRatedFilter === 'rated',
                      onClick: () =>
                        setGlobalRatedFilter((prev) =>
                          prev === 'rated' ? 'all' : 'rated'
                        ),
                    },
                    {
                      id: 'blitz',
                      labelAr: 'Blitz',
                      labelEn: 'Blitz',
                      active:
                        !isAllTimeClassesSelected &&
                        globalTimeClasses.length === 1 &&
                        globalTimeClasses[0] === 'blitz',
                      onClick: () =>
                        setGlobalTimeClasses((prev) =>
                          prev.length === 1 && prev[0] === 'blitz'
                            ? ALL_TIME_CLASSES
                            : ['blitz']
                        ),
                    },
                    {
                      id: 'rapid',
                      labelAr: 'Rapid',
                      labelEn: 'Rapid',
                      active:
                        !isAllTimeClassesSelected &&
                        globalTimeClasses.length === 1 &&
                        globalTimeClasses[0] === 'rapid',
                      onClick: () =>
                        setGlobalTimeClasses((prev) =>
                          prev.length === 1 && prev[0] === 'rapid'
                            ? ALL_TIME_CLASSES
                            : ['rapid']
                        ),
                    },
                    {
                      id: 'bullet',
                      labelAr: 'Bullet',
                      labelEn: 'Bullet',
                      active:
                        !isAllTimeClassesSelected &&
                        globalTimeClasses.length === 1 &&
                        globalTimeClasses[0] === 'bullet',
                      onClick: () =>
                        setGlobalTimeClasses((prev) =>
                          prev.length === 1 && prev[0] === 'bullet'
                            ? ALL_TIME_CLASSES
                            : ['bullet']
                        ),
                    },
                    {
                      id: 'lichess',
                      labelAr: 'Lichess',
                      labelEn: 'Lichess',
                      active: globalPlatformScope === 'lichess',
                      onClick: () =>
                        setGlobalPlatformScope((prev) =>
                          prev === 'lichess' ? 'all' : 'lichess'
                        ),
                    },
                    {
                      id: 'chess.com',
                      labelAr: 'Chess.com',
                      labelEn: 'Chess.com',
                      active: globalPlatformScope === 'chess.com',
                      onClick: () =>
                        setGlobalPlatformScope((prev) =>
                          prev === 'chess.com' ? 'all' : 'chess.com'
                        ),
                    },
                  ]
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`quick-preset-${preset.id}`}
                    aria-pressed={preset.active}
                    onClick={preset.onClick}
                    className={`px-2 py-0.5 rounded-full border font-bold whitespace-nowrap transition-colors cm-press shrink-0 ${
                      preset.active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/60 text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                    }`}
                  >
                    {isAr ? preset.labelAr : preset.labelEn}
                  </button>
                ))}
              </div>

              {/* Expanded Platform, Time Control & Game Type (Rated) Options */}
              {isScopeBarExpanded && (
                <div
                  data-testid="scope-bar-expanded-controls"
                  className="cm-panel-slide px-3.5 pb-3.5 pt-2.5 border-t border-[var(--cm-border)] flex flex-wrap items-center justify-between gap-3"
                >
                  {/* Platform Scope Switch */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--cm-text-muted)]">
                      {isAr ? 'المنصة:' : 'Platform:'}
                    </span>
                    {(
                      [
                        {
                          id: 'all',
                          labelAr: 'الكل',
                          labelEn: 'All Combined',
                        },
                        {
                          id: 'lichess',
                          labelAr: 'Lichess فقط',
                          labelEn: 'Lichess Only',
                        },
                        {
                          id: 'chess.com',
                          labelAr: 'Chess.com فقط',
                          labelEn: 'Chess.com Only',
                        },
                      ] as Array<{
                        id: GlobalPlatformScope;
                        labelAr: string;
                        labelEn: string;
                      }>
                    ).map((mode) => {
                      const active = globalPlatformScope === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          data-testid={`scope-platform-${mode.id}`}
                          onClick={() => setGlobalPlatformScope(mode.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cm-press ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                          }`}
                        >
                          {isAr ? mode.labelAr : mode.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  {/* Multi-select Time Control Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--cm-text-muted)]">
                      {isAr ? 'فئات الوقت:' : 'Time Controls:'}
                    </span>
                    <button
                      type="button"
                      data-testid="scope-time-all"
                      onClick={() => setGlobalTimeClasses(ALL_TIME_CLASSES)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cm-press ${
                        isAllTimeClassesSelected
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                          : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]'
                      }`}
                    >
                      {isAr ? 'الكل' : 'All'}
                    </button>
                    {ALL_TIME_CLASSES.map((tc) => {
                      const isSelected =
                        !isAllTimeClassesSelected &&
                        globalTimeClasses.includes(tc);
                      return (
                        <button
                          key={tc}
                          type="button"
                          data-testid={`scope-time-${tc}`}
                          onClick={() => toggleGlobalTimeClass(tc)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold cm-press ${
                            isSelected
                              ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]'
                          }`}
                        >
                          {formatTimeClassLabel(tc, language)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Game Type / Rated Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--cm-text-muted)]">
                      {isAr ? 'نوع المباريات:' : 'Game Type:'}
                    </span>
                    {(
                      [
                        { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                        { id: 'rated', labelAr: 'المصنفة فقط', labelEn: 'Rated Only' },
                        { id: 'unrated', labelAr: 'غير المصنفة فقط', labelEn: 'Unrated Only' },
                      ] as Array<{ id: RatedFilterMode; labelAr: string; labelEn: string }>
                    ).map((opt) => {
                      const active = globalRatedFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`scope-rated-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => setGlobalRatedFilter(opt.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold cm-press ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                              : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                          }`}
                        >
                          {isAr ? opt.labelAr : opt.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {!isFetchPanelOpen && (
          <div
            key={activeTab}
            className={`cm-view-enter ${
              isDesktopBoardWorkspace ? 'flex-1 min-h-0 flex flex-col' : ''
            }`}
          >
          {/* ===================================================================== */}
          {/* 1. OVERVIEW TAB (نظرة عامة: المستوى التقديري، متوسط الدقة، ACPL، وتطور التقييم) */}
          {/* ===================================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Compact Accuracy Sparkline Pulse Strip */}
              <OverviewPulseStrip
                games={filteredGames}
                pendingPuzzlesCount={pendingPuzzlesCount}
                language={language}
                onOpenPuzzles={() => navigateToTab('tactics')}
                onOpenFetch={() => setIsFetchPanelOpen(true)}
              />

              {/* Pattern-Detection Coach Insight Card (Rated Games Only, Silent by Default) */}
              <DailyReadinessCard
                games={filteredGames}
                allGames={games}
                isNarrowFilterActive={
                  globalPlatformScope !== 'all' ||
                  !isAllTimeClassesSelected ||
                  selectedColor !== 'all'
                }
                language={language}
                onAction={handleCoachInsightAction}
                onOpenGameAtPly={handleOpenGameAtPly}
              />

              {/* Top KPI Cards including Estimated Level, Average Accuracy, and ACPL */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs">
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'المستوى التقديري' : 'Estimated Level'}
                  </div>
                  <div className="mt-1 text-sm font-bold text-[var(--cm-text)] [overflow-wrap:anywhere]">
                    {isAr ? analytics.estimatedLevelLabelAr : analytics.estimatedLevelLabelEn}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--cm-text-muted)] mt-0.5">
                    Elo ~ {analytics.estimatedEloRange}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setGamesDrawer({
                      title: isAr ? 'جميع المباريات في النطاق الحالي' : 'All Scoped Games',
                      gameIds: analytics.allGameIds,
                    })
                  }
                  className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs text-start hover:border-[var(--accent)] cm-press"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'متوسط الدقة' : 'Avg Accuracy'}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums flex items-center justify-between">
                    <span>{analytics.avgAccuracy}%</span>
                    <ArrowUpRight className="w-4 h-4 text-[var(--accent)]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setGamesDrawer({
                      title: isAr ? 'مباريات النطاق الحالي (ACPL)' : 'Scoped Games (ACPL)',
                      gameIds: analytics.allGameIds,
                    })
                  }
                  className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs text-start hover:border-[var(--accent)] cm-press"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'متوسط فقدان السنتي-بيدق (ACPL)' : 'Average CPL (ACPL)'}
                  </div>
                  <div
                    data-testid="overview-acpl-value"
                    className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums flex items-center justify-between"
                  >
                    <span>{analytics.avgAcpl}</span>
                    <span className="text-[11px] font-normal text-[var(--cm-text-muted)]">cp</span>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="overview-games-kpi-card"
                  onClick={() =>
                    setGamesDrawer({
                      title: isAr ? 'جميع المباريات المحللة' : 'All Analyzed Games',
                      gameIds: analytics.allGameIds,
                    })
                  }
                  className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs text-start hover:border-[var(--accent)] cm-press"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'المباريات' : 'Games'}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums flex items-center justify-between">
                    <span data-testid="overview-games-total">{analytics.totalGames}</span>
                    <ArrowUpRight className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  </div>
                  {isAr ? (
                    <div
                      data-testid="overview-games-breakdown"
                      className="mt-1 text-[11px] font-semibold [font-variant-numeric:tabular-nums] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug"
                    >
                      <span className="text-[var(--sem-good-text)]">
                        {analytics.wins} فوز
                      </span>
                      <span className="text-[var(--cm-text-muted)]" aria-hidden="true">
                        •
                      </span>
                      <span className="text-[var(--sem-bad-text)]">
                        {analytics.losses} خسارة
                      </span>
                      {analytics.draws > 0 && (
                        <>
                          <span className="text-[var(--cm-text-muted)]" aria-hidden="true">
                            •
                          </span>
                          <span className="text-[var(--cm-text-muted)]">
                            {analytics.draws} تعادل
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div
                      data-testid="overview-games-breakdown"
                      dir="ltr"
                      className="mt-1 text-[11px] font-semibold tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug"
                    >
                      <span className="text-[var(--sem-good-text)]">
                        {analytics.wins}W
                      </span>
                      <span className="text-[var(--cm-text-muted)]" aria-hidden="true">
                        •
                      </span>
                      <span className="text-[var(--sem-bad-text)]">
                        {analytics.losses}L
                      </span>
                      {analytics.draws > 0 && (
                        <>
                          <span className="text-[var(--cm-text-muted)]" aria-hidden="true">
                            •
                          </span>
                          <span className="text-[var(--cm-text-muted)]">
                            {analytics.draws}D
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setGamesDrawer({
                      title: isAr ? 'مباريات الأخطاء المتوسطة (?)' : 'Mistake Games',
                      gameIds: analytics.mistakeGameIds,
                    })
                  }
                  className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs text-start hover:border-[var(--sem-warn-border)] cm-press"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'الأخطاء المتوسطة (?)' : 'Mistakes (?)'}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-bold text-[var(--sem-warn-text)] tabular-nums flex items-center justify-between">
                    <span>{analytics.totalMistakes}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setGamesDrawer({
                      title: isAr ? 'مباريات الأخطاء الفادحة (??)' : 'Blunder Games',
                      gameIds: analytics.blunderGameIds,
                    })
                  }
                  className="p-3.5 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs text-start hover:border-[var(--sem-bad-border)] cm-press"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {isAr ? 'الأخطاء الفادحة (??)' : 'Blunders (??)'}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-bold text-[var(--sem-bad-text)] tabular-nums flex items-center justify-between">
                    <span>{analytics.totalBlunders}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </button>
              </div>

              {/* Move Classifications Summary Card (relying on filteredGames scope) */}
              <MoveClassificationsSummaryCard
                games={filteredGames}
                language={language}
              />

              {/* Dual-Platform Rating & Accuracy Progression in Overview (Lichess vs Chess.com separated!) */}
              {filteredGames.length > 0 && (
                <div
                  data-testid="overview-rating-progression"
                  className="p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold">
                        {isAr
                          ? 'تطور التقييم والدقة عبر الزمن (مفصول بين Lichess و Chess.com)'
                          : 'Rating & Accuracy Progression (Separated for Lichess vs Chess.com)'}
                      </h2>
                      <p className="text-xs text-[var(--cm-text-muted)]">
                        {isAr
                          ? 'في وضع "الكل"، يُعرض خط تقييم مستقل لكل منصة لعدم خلط مقياس تقييم Lichess مع مقياس تقييم Chess.com.'
                          : 'In "All" mode, separate rating progression lines are shown because Lichess and Chess.com use different rating scales.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Lichess Series Card */}
                    <div className="p-3 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--cm-text)]">
                          Lichess ({formatGamesCount(analytics.timelineByPlatform.lichess.length, language)})
                        </span>
                        {analytics.timelineByPlatform.lichess.length > 0 && (
                          <span className="font-mono font-bold">
                            {isAr ? 'آخر تقييم:' : 'Latest:'}{' '}
                            {
                              analytics.timelineByPlatform.lichess[
                                analytics.timelineByPlatform.lichess.length - 1
                              ].rating
                            }
                          </span>
                        )}
                      </div>
                      {analytics.timelineByPlatform.lichess.length === 0 ? (
                        <div className="text-xs text-[var(--cm-text-muted)] py-2">
                          {isAr
                            ? 'لا توجد مباريات Lichess في الفلتر الحالي.'
                            : 'No Lichess games in current filter.'}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                          {analytics.timelineByPlatform.lichess
                            .slice(-8)
                            .map((pt) => (
                              <button
                                key={pt.gameId}
                                type="button"
                                onClick={() => handleOpenGameAtPly(pt.gameId)}
                                className="px-2.5 py-1.5 rounded bg-[var(--cm-surface)] border border-[var(--cm-border)] text-start shrink-0 hover:border-[var(--cm-accent)]"
                              >
                                <div className="text-[10px] font-mono text-[var(--cm-text-muted)]">
                                  {pt.dateLabel}
                                </div>
                                <div className="text-xs font-mono font-bold">
                                  {pt.rating}
                                </div>
                                <div className="text-[11px] font-mono text-[var(--cm-text)]">
                                  {pt.accuracy}% · {pt.acpl}cp
                                </div>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Chess.com Series Card */}
                    <div className="p-3 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--cm-text)]">
                          Chess.com ({formatGamesCount(analytics.timelineByPlatform.chessCom.length, language)})
                        </span>
                        {analytics.timelineByPlatform.chessCom.length > 0 && (
                          <span className="font-mono font-bold">
                            {isAr ? 'آخر تقييم:' : 'Latest:'}{' '}
                            {
                              analytics.timelineByPlatform.chessCom[
                                analytics.timelineByPlatform.chessCom.length - 1
                              ].rating
                            }
                          </span>
                        )}
                      </div>
                      {analytics.timelineByPlatform.chessCom.length === 0 ? (
                        <div className="text-xs text-[var(--cm-text-muted)] py-2">
                          {isAr
                            ? 'لا توجد مباريات Chess.com في الفلتر الحالي.'
                            : 'No Chess.com games in current filter.'}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                          {analytics.timelineByPlatform.chessCom
                            .slice(-8)
                            .map((pt) => (
                              <button
                                key={pt.gameId}
                                type="button"
                                onClick={() => handleOpenGameAtPly(pt.gameId)}
                                className="px-2.5 py-1.5 rounded bg-[var(--cm-surface)] border border-[var(--cm-border)] text-start shrink-0 hover:border-[var(--cm-accent)]"
                              >
                                <div className="text-[10px] font-mono text-[var(--cm-text-muted)]">
                                  {pt.dateLabel}
                                </div>
                                <div className="text-xs font-mono font-bold">
                                  {pt.rating}
                                </div>
                                <div className="text-[11px] font-mono text-[var(--cm-text)]">
                                  {pt.accuracy}% · {pt.acpl}cp
                                </div>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Games List or Empty State */}
              {filteredGames.length === 0 ? (
                <div className="p-8 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] text-center space-y-4">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-11 h-11">
                      <ChessPieceSvg piece="wK" />
                    </div>
                    <div className="w-11 h-11">
                      <ChessPieceSvg piece="wB" />
                    </div>
                    <div className="w-11 h-11">
                      <ChessPieceSvg piece="bK" />
                    </div>
                    <div className="w-11 h-11">
                      <ChessPieceSvg piece="bB" />
                    </div>
                  </div>
                  <div className="max-w-xl mx-auto space-y-1.5">
                    {games.length === 0 ? (
                      <>
                        <h2 className="text-base font-bold">
                          {isAr
                            ? 'أدخل اسم المستخدم على Lichess أو Chess.com واضغط "حلّل مبارياتي" أو ارفع ملف PGN'
                            : 'Enter your Lichess or Chess.com username and click "Fetch & Analyze", or upload a PGN file'}
                        </h2>
                        <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                          {isAr
                            ? 'يحلل ChessMind مبارياتك محلياً عبر محرك Stockfish لحساب الدقة ومتوسط فقدان السنتي-بيدق (ACPL) وبناء خطة تدريب شخصية.'
                            : 'ChessMind analyzes your games 100% locally via Stockfish to compute accuracy, ACPL, and personalized training plans.'}
                        </p>
                        <div className="pt-2">
                          <button
                            type="button"
                            data-testid="empty-open-fetch-btn"
                            onClick={() => setIsFetchPanelOpen(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold shadow-xs cm-press"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{isAr ? 'فتح الحساب والجلب' : 'Open Accounts & Fetch'}</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <h2 className="text-base font-bold">
                          {isAr
                            ? 'لا توجد مباريات تطابق الفلاتر الحالية'
                            : 'No games match the active filters'}
                        </h2>
                        <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
                          {isAr
                            ? 'جرّب تغيير المنصة أو فئة الوقت أو نوع المباريات (مصنفة / غير مصنفة).'
                            : 'Try changing the platform, time control, or game type filter (rated / unrated).'}
                        </p>
                        <div className="pt-2">
                          <button
                            type="button"
                            data-testid="empty-reset-filters-btn"
                            onClick={() => {
                              setGlobalPlatformScope('all');
                              setGlobalTimeClasses(ALL_TIME_CLASSES);
                              setGlobalRatedFilter('all');
                              setSelectedColor('all');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold shadow-xs cm-press"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold">
                      {isAr
                        ? `قائمة المباريات المحللة (${formatGamesCount(filteredGames.length, 'ar')})`
                        : `Analyzed Games List (${formatGamesCount(filteredGames.length, 'en')})`}
                    </h2>
                    <span className="text-xs text-[var(--cm-text-muted)]">
                      {isAr
                        ? 'اضغط على أي مباراة لفتح شاشة التحليل التفصيلي'
                        : 'Click any game to open detailed board analysis'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs border-collapse tabular-nums">
                      <thead className="bg-[var(--cm-surface-alt)]/70 text-[var(--cm-text-muted)] border-b border-[var(--cm-border)]">
                        <tr>
                          <th className="py-2.5 px-3">
                            {isAr ? 'المنصة والوقت' : 'Platform & Speed'}
                          </th>
                          <th className="py-2.5 px-3">
                            {isAr ? 'اللون والخصم' : 'Color & Opponent'}
                          </th>
                          <th className="py-2.5 px-3">
                            {isAr ? 'النتيجة' : 'Result'}
                          </th>
                          <th className="py-2.5 px-3">
                            {isAr ? 'الافتتاحية (ECO)' : 'Opening (ECO)'}
                          </th>
                          <th className="py-2.5 px-3">
                            {isAr ? 'الدقة و ACPL' : 'Accuracy & ACPL'}
                          </th>
                          <th className="py-2.5 px-3">?! / ? / ??</th>
                          <th className="py-2.5 px-3">
                            {isAr ? 'إجراء' : 'Action'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--cm-border)]">
                        {filteredGames.map((g) => {
                          const d = new Date(g.createdAt);
                          const dateStr = `${d.getFullYear()}/${String(
                            d.getMonth() + 1
                          ).padStart(2, '0')}/${String(d.getDate()).padStart(
                            2,
                            '0'
                          )}`;
                          const isChessCom = g.platform === 'chess.com';
                          return (
                            <tr
                              key={g.gameId}
                              data-testid={`game-row-${g.gameId}`}
                              onClick={() => handleOpenGameAtPly(g.gameId)}
                              className="cursor-pointer hover:bg-[var(--cm-surface-alt)] transition-colors"
                            >
                              <td className="py-2.5 px-3 font-mono">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mr-1 ml-1 border ${
                                    isChessCom
                                      ? 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border-strong)]'
                                      : 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                                  }`}
                                >
                                  {isChessCom ? 'Chess.com' : 'Lichess'}
                                </span>
                                <span className="font-bold">
                                  {formatTimeClassLabel(g.timeClass || g.speed, language)}
                                </span>{' '}
                                {typeof g.rated === 'boolean' && (
                                  <span
                                    data-testid={`game-row-rated-${g.gameId}`}
                                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold mr-1 ml-1 border ${
                                      g.rated
                                        ? 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/40'
                                        : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border-[var(--cm-border)]'
                                    }`}
                                  >
                                    {g.rated
                                      ? isAr
                                        ? 'مصنفة'
                                        : 'Rated'
                                      : isAr
                                      ? 'غير مصنفة'
                                      : 'Unrated'}
                                  </span>
                                )}
                                <span className="text-[var(--cm-text-muted)]" dir="ltr">
                                  ({dateStr})
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="font-semibold">
                                  {g.userColor === 'white'
                                    ? isAr
                                      ? 'أبيض'
                                      : 'White'
                                    : isAr
                                    ? 'أسود'
                                    : 'Black'}
                                </span>{' '}
                                {isAr ? 'ضد' : 'vs'}{' '}
                                <span className="font-semibold">
                                  {g.opponentName}
                                </span>{' '}
                                <span className="font-mono text-[var(--cm-text-muted)]">
                                  ({g.opponentRating})
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-bold">
                                <span
                                  className={
                                    g.result === 'win'
                                      ? 'text-[var(--cm-text)] font-bold underline decoration-[var(--cm-border-strong)] underline-offset-4'
                                      : g.result === 'loss'
                                      ? 'text-[#B91C1C] dark:text-[#F87171]'
                                      : 'text-[var(--cm-text-muted)]'
                                  }
                                >
                                  {g.result === 'win'
                                    ? isAr
                                      ? 'فوز'
                                      : 'Win'
                                    : g.result === 'loss'
                                    ? isAr
                                      ? 'خسارة'
                                      : 'Loss'
                                    : isAr
                                    ? 'تعادل'
                                    : 'Draw'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 min-w-[155px] max-w-[240px]">
                                <div
                                  dir="ltr"
                                  data-testid={`game-row-opening-${g.gameId}`}
                                  className="line-clamp-2 break-words break-normal text-start leading-snug"
                                >
                                  <span className="font-mono font-bold text-[var(--cm-text)]">
                                    {g.eco}
                                  </span>{' '}
                                  <span>{g.openingName}</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold whitespace-nowrap tabular-nums">
                                <span
                                  dir="ltr"
                                  data-testid={`game-row-acc-acpl-${g.gameId}`}
                                  className="inline-flex items-baseline gap-1.5"
                                >
                                  <span>{g.userAccuracy.toFixed(1)}%</span>
                                  <span
                                    dir="ltr"
                                    className="text-[11px] font-normal text-[var(--cm-text-muted)] tabular-nums"
                                  >
                                    ({typeof g.userAcpl === 'number' ? g.userAcpl : 25} cp)
                                  </span>
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono" dir="ltr">
                                <span className="text-[#B45309] dark:text-[#FBBF24]">
                                  {g.inaccuracies}
                                </span>{' '}
                                /{' '}
                                <span className="text-[#C2410C] dark:text-[#FB923C]">
                                  {g.mistakes}
                                </span>{' '}
                                /{' '}
                                <span className="text-[#B91C1C] dark:text-[#F87171] font-bold">
                                  {g.blunders}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                  <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenGameAtPly(g.gameId);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] font-semibold hover:bg-[var(--cm-accent-hover)] cm-press"
                                >
                                  {isAr ? 'تحليل' : 'Analyze'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          <Suspense
            fallback={
              <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-8 text-center text-xs font-semibold text-[var(--cm-text-muted)]">
                {isAr ? 'جاري تحميل القسم...' : 'Loading section...'}
              </div>
            }
          >
          {/* ===================================================================== */}
          {/* 1B. OPENINGS TRAINER TAB (تعليم الافتتاحيات التفاعلي)                */}
          {/* ===================================================================== */}
          {activeTab === 'openings_trainer' && (
            <OpeningsTrainerView
              language={language}
              isBatchAnalyzing={isAnalyzing}
              games={games}
              onRegisterBackHandler={registerOpeningsBackHandler}
            />
          )}

          {/* ===================================================================== */}
          {/* 2. OPENINGS TAB (الافتتاحيات)                                         */}
          {/* ===================================================================== */}
          {activeTab === 'openings' && (
            <OpeningsAnalyticsView
              analytics={analytics}
              games={filteredGames}
              language={language}
              onOpenGamesDrawer={(title, gameIds) =>
                setGamesDrawer({ title, gameIds })
              }
              onOpenGameAtPly={handleOpenGameAtPly}
              onOpenFetchPanel={() => setIsFetchPanelOpen(true)}
              initialSearchQuery={openingsFilterRequest?.query}
              initialExactFamilyName={openingsFilterRequest?.exactFamilyName}
              initialColorFilter={openingsFilterRequest?.color}
              filterRequestNonce={openingsFilterRequest?.nonce}
            />
          )}

          {/* ===================================================================== */}
          {/* 2B. PERSONAL OPENING TREE TAB (شجرة افتتاحياتك التفاعلية)             */}
          {/* ===================================================================== */}
          {activeTab === 'opening_tree' && (
            <PersonalOpeningTreeView
              games={filteredGames}
              language={language}
              onOpenGameAtPly={handleOpenGameAtPly}
              onOpenFetchPanel={() => setIsFetchPanelOpen(true)}
            />
          )}

          {/* ===================================================================== */}
          {/* 3. MISTAKES TAB (الأخطاء)                                             */}
          {/* ===================================================================== */}
          {activeTab === 'mistakes' && (
            <MistakesAnalyticsView
              analytics={analytics}
              games={filteredGames}
              language={language}
              isBatchAnalyzing={isAnalyzing}
              onOpenGamesDrawer={(title, gameIds) =>
                setGamesDrawer({ title, gameIds })
              }
              onOpenGameAtPly={handleOpenGameAtPly}
            />
          )}

          {/* ===================================================================== */}
          {/* 4. TACTICS TAB (التكتيكات + مدرب التمارين التفاعلي)                   */}
          {/* ===================================================================== */}
          {activeTab === 'tactics' && (
            <PuzzlesTrainerView
              puzzles={scopedPuzzles}
              warmupMode={warmupMode}
              language={language}
              tacticsDiscoveryRate={analytics.tacticsDiscoveryRate}
              tacticsStatsContent={
                <TacticsAndStrategyView
                  analytics={analytics}
                  language={language}
                  onOpenGamesDrawer={(title, gameIds) =>
                    setGamesDrawer({ title, gameIds })
                  }
                  onOpenGameAtPly={handleOpenGameAtPly}
                />
              }
              initialFilterTheme={puzzleFilterTheme}
              initialFilterPhase={puzzleFilterPhase}
              customSessionPuzzles={customTrainingSession?.puzzles ?? null}
              customSessionTitle={customTrainingSession?.title ?? null}
              onClearCustomSession={() => setCustomTrainingSession(null)}
              isBatchAnalyzing={isAnalyzing}
              onExitWarmup={() => setWarmupMode(false)}
              onAttemptCompleted={handlePuzzleAttemptCompleted}
              onReturnPuzzleToTraining={handleReturnPuzzleToTraining}
              onOpenGameAtPly={handleOpenGameAtPly}
            />
          )}

          {/* ===================================================================== */}
          {/* 5. TIME & PSYCHOLOGY TAB (الوقت والنفسية + خطة التدريب الشخصية)       */}
          {/* ===================================================================== */}
          {activeTab === 'time_tilt' && (
            <div className="space-y-6">
              <TimeAndPsychologyView
                analytics={analytics}
                language={language}
                onOpenGamesDrawer={(title, gameIds) =>
                  setGamesDrawer({ title, gameIds })
                }
                onOpenGameAtPly={handleOpenGameAtPly}
              />

              {/* Personalized Training Plan & Regret Moments based on active Global Scope */}
              <div className="pt-2 border-t border-[var(--cm-border)]">
                <TrainingAndRegretView
                  recommendations={trainingRecommendations}
                  regretMoments={regretMoments}
                  games={filteredGames}
                  puzzles={scopedPuzzles}
                  language={language}
                  analyticsSummary={{
                    totalGames: analytics.totalGames,
                    avgAccuracy: analytics.avgAccuracy,
                    avgAcpl: analytics.avgAcpl,
                    estimatedLevelLabel: isAr
                      ? analytics.estimatedLevelLabelAr
                      : analytics.estimatedLevelLabelEn,
                    estimatedEloRange: analytics.estimatedEloRange,
                  }}
                  isBatchAnalyzing={isAnalyzing}
                  onOpenGamesDrawer={(title, gameIds) =>
                    setGamesDrawer({ title, gameIds })
                  }
                  onStartCustomSession={(title, sessionPuzzles) => {
                    setWarmupMode(false);
                    setCustomTrainingSession({ title, puzzles: sessionPuzzles });
                    navigateToTab('tactics');
                  }}
                  onOpenGameAtPly={handleOpenGameAtPly}
                />
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 6. EXPLORER / INTERACTIVE BOARD TAB (وضع الاستكشاف MultiPV=3)         */}
          {/* ===================================================================== */}
          {activeTab === 'explorer' && (
            <ExplorerBoardView
              games={filteredGames}
              isBatchAnalyzing={isAnalyzing}
              language={language}
            />
          )}
          </Suspense>
          </div>
          )}
        </main>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-OVER NAVIGATION DRAWER (قائمة جانبية تنفتح يمين RTL / يسار LTR) */}
      {/* ===================================================================== */}
      {isNavDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'قائمة التنقل الجانبية' : 'Navigation Menu'}
        >
          {/* Shaded Backdrop */}
          <div
            data-testid="nav-drawer-backdrop"
            onClick={() => setIsNavDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
          />

          {/* Drawer Sheet: Right in RTL (Arabic), Left in LTR (English) */}
          <aside
            data-testid="nav-drawer"
            data-side={isAr ? 'right' : 'left'}
            className={`fixed top-0 bottom-0 ${
              isAr ? 'right-0 border-l' : 'left-0 border-r'
            } w-72 max-w-[82vw] z-10 bg-[var(--cm-surface)] border-[var(--cm-border)] shadow-2xl flex flex-col cm-panel-slide`}
          >
            <div className="px-4 py-3.5 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--cm-text)]">
                <ChessMindLogo className="w-7 h-7" />
                <span>ChessMind</span>
              </div>
              <button
                type="button"
                data-testid="nav-drawer-close-btn"
                onClick={() => setIsNavDrawerOpen(false)}
                aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
                className="p-1.5 rounded-lg hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav
              aria-label={isAr ? 'أقسام التطبيق' : 'App Sections'}
              className="flex-1 overflow-y-auto p-3 space-y-1.5"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  visualTab === item.id &&
                  !selectedGameForAnalysis &&
                  !isFetchPanelOpen;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`drawer-nav-${item.id}`}
                    data-active={active ? 'true' : 'false'}
                    onClick={() => navigateToTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-start cm-press ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-s-[3px] border-[var(--accent)]'
                        : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-alt)] border-s-[3px] border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isAr ? item.labelAr : item.labelEn}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Consolidated Account & Fetch + Language + Theme Controls */}
            <div className="border-t border-[var(--cm-border)] p-3 space-y-2 bg-[var(--cm-surface-alt)]/60 shrink-0">
              <button
                type="button"
                data-testid="drawer-open-fetch-btn"
                aria-pressed={isFetchPanelOpen}
                onClick={() => {
                  setIsNavDrawerOpen(false);
                  startTransition(() => {
                    setSelectedGameForAnalysis(null);
                    setIsFetchPanelOpen(true);
                  });
                }}
                className={`w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold border cm-press ${
                  isFetchPanelOpen
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)] shadow-xs'
                    : 'bg-[var(--cm-surface)] text-[var(--cm-text)] border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)]'
                }`}
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'الحساب والجلب' : 'Accounts & Fetch'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="lang-toggle-btn"
                  onClick={toggleLanguage}
                  className="w-full px-2.5 py-2 rounded-xl text-xs font-bold border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] inline-flex items-center justify-center gap-1.5 cm-press"
                  title={isAr ? 'Switch to English' : 'التبديل للعربية'}
                >
                  <Globe className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
                  <span className="truncate">
                    {isAr ? 'English (EN)' : 'العربية (AR)'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="theme-toggle-btn"
                  onClick={toggleDarkMode}
                  aria-label={
                    darkMode
                      ? isAr
                        ? 'التبديل للوضع الفاتح'
                        : 'Light Mode'
                      : isAr
                      ? 'التبديل للوضع الداكن'
                      : 'Dark Mode'
                  }
                  className="w-full px-2.5 py-2 rounded-xl text-xs font-bold border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] inline-flex items-center justify-center gap-1.5 cm-press"
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[#EFE6D5] shrink-0" />
                      <span className="truncate">
                        {isAr ? 'الوضع الفاتح' : 'Light Mode'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-[#141414] shrink-0" />
                      <span className="truncate">
                        {isAr ? 'الوضع الداكن' : 'Dark Mode'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ===================================================================== */}
      {/* BATCH ANALYSIS COMPLETION TOAST                                       */}
      {/* ===================================================================== */}
      {completionToast && !isAnalyzing && (
        <div
          role="status"
          aria-live="polite"
          data-testid="analysis-complete-toast"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-5 z-50 max-w-md rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] text-[var(--cm-text)] shadow-xl px-4 py-3 flex items-center justify-between gap-3 text-xs cm-panel-slide"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[var(--cm-positive)] shrink-0" />
            <span className="font-semibold [overflow-wrap:anywhere]">
              {completionToast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCompletionToast(null)}
            aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notification'}
            className="p-1 rounded hover:bg-[var(--cm-surface-alt)] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Double-Press Back to Exit Toast */}
      {exitPromptToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="exit-back-toast"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] shadow-xl px-4 py-2 text-xs font-bold whitespace-nowrap cm-panel-slide"
        >
          {isAr ? 'اضغط مرة أخرى للخروج' : 'Press back again to exit'}
        </div>
      )}

      {/* Clickable Statistic Games Drill-Down Modal / Drawer */}
      {gamesDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={gamesDrawer.title}
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] shadow-xl overflow-hidden cm-panel-slide">
            <div className="px-4 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--cm-text)]">{gamesDrawer.title}</h3>
                <p className="text-xs text-[var(--cm-text-muted)]">
                  {formatGamesCount(drawerGamesList.length, language)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGamesDrawer(null)}
                aria-label={isAr ? 'إغلاق نافذة المباريات' : 'Close games drawer'}
                className="p-1.5 rounded hover:bg-[var(--cm-surface-hover)] cm-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--cm-border)] p-2">
              {drawerGamesList.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
                  {isAr
                    ? 'لا توجد مباريات مسجلة تحت هذا المؤشر.'
                    : 'No games found under this metric.'}
                </div>
              ) : (
                drawerGamesList.map((g) => (
                  <div
                    key={g.gameId}
                    className="p-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--cm-surface-alt)] rounded-lg transition-colors"
                  >
                    <div className="text-xs space-y-0.5 min-w-0 flex-1">
                      <div className="font-bold">
                        [{g.platform === 'chess.com' ? 'Chess.com' : 'Lichess'}]{' '}
                        {g.userColor === 'white'
                          ? isAr
                            ? 'أبيض'
                            : 'White'
                          : isAr
                          ? 'أسود'
                          : 'Black'}{' '}
                        {isAr ? 'ضد' : 'vs'} {g.opponentName} ({g.opponentRating})
                      </div>
                      <div className="text-[var(--cm-text-muted)] font-mono [overflow-wrap:anywhere]">
                        {g.eco} {localizeFallbackOpeningName(g.openingName, language)} · {g.userAccuracy}% · ACPL:{' '}
                        {g.userAcpl ?? 25}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenGameAtPly(g.gameId)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] shrink-0 cm-press"
                    >
                      {isAr ? 'افتح تحليل المباراة' : 'Open Analysis'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        games={games}
        language={language}
        onClose={() => setIsCommandPaletteOpen(false)}
        onExecute={handleQuickCommand}
      />

      <ShortcutsHelpModal
        isOpen={isShortcutsOpen}
        language={language}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <AppUpdateModal
        update={availableUpdate}
        language={language}
        onDismiss={() => setAvailableUpdate(null)}
      />
    </div>
  );
}

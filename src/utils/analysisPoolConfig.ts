export interface PositionCacheKeyParams {
  fen: string;
  depth: number;
  engineVersion: string;
  threads: number;
  hashMb: number;
  multiPv: number;
}

export interface WorkerLiveTelemetry {
  workerId: number;
  status: 'idle' | 'initializing' | 'analyzing' | 'paused' | 'done';
  gameId: string | null;
  ply: number;
  totalPlies: number;
  nps: number;
  positionsDone: number;
  cacheHits: number;
}

export interface AnalysisPerformanceSnapshot {
  analyzedCount: number;
  totalCount: number;
  elapsedMs: number;
  avgSecPerGame: number | null;
  gamesPerHour: number | null;
  etaSeconds: number | null;
  activeWorkers: number;
  configuredWorkers: number;
  totalNps: number;
  cacheEnabled: boolean;
  cacheHits: number;
  cacheMisses: number;
  engineId: string;
  hashMb: number;
  depth: number;
  workers: WorkerLiveTelemetry[];
}

export interface WorkerLimitsConfig {
  isMobile: boolean;
  minWorkers: 1;
  defaultWorkers: 2;
  maxWorkers: 4 | 6;
  options: number[];
}

export interface WorkerCounterState {
  activeWorkers: number;
  configuredWorkers: number;
}

export interface DetectMobileEnv {
  isNativeMobile?: boolean;
  userAgent?: string;
  maxTouchPoints?: number;
  coarsePointer?: boolean;
  innerWidth?: number;
}

/**
 * Detects whether the current runtime is a mobile device (phone/tablet/Capacitor)
 * versus a desktop/laptop. Defaults safely to `false` in Node/SSR environments.
 */
export function detectIsMobileDevice(env?: DetectMobileEnv): boolean {
  if (env?.isNativeMobile === true) {
    return true;
  }

  const ua =
    env?.userAgent !== undefined
      ? env.userAgent
      : typeof navigator !== 'undefined'
      ? navigator.userAgent || ''
      : '';

  if (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
      ua
    )
  ) {
    return true;
  }

  const maxTouchPoints =
    env?.maxTouchPoints !== undefined
      ? env.maxTouchPoints
      : typeof navigator !== 'undefined'
      ? navigator.maxTouchPoints || 0
      : 0;

  // iPadOS 13+ reports Macintosh in UA while exposing multi-touch points
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) {
    return true;
  }

  const coarsePointer =
    env?.coarsePointer !== undefined
      ? env.coarsePointer
      : typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;

  const innerWidth =
    env?.innerWidth !== undefined
      ? env.innerWidth
      : typeof window !== 'undefined' && typeof window.innerWidth === 'number'
      ? window.innerWidth
      : Number.POSITIVE_INFINITY;

  if (coarsePointer && innerWidth <= 1024) {
    return true;
  }

  return false;
}

/**
 * Device-aware Parallel Workers limits:
 * - Mobile: default 2, range 1..4
 * - Desktop / Laptop: default 2, range 1..6
 */
export function getWorkerLimits(isMobile: boolean): WorkerLimitsConfig {
  if (isMobile) {
    return {
      isMobile: true,
      minWorkers: 1,
      defaultWorkers: 2,
      maxWorkers: 4,
      options: [1, 2, 3, 4],
    };
  }
  return {
    isMobile: false,
    minWorkers: 1,
    defaultWorkers: 2,
    maxWorkers: 6,
    options: [1, 2, 3, 4, 5, 6],
  };
}

/**
 * Default parallel worker count: 2 across both Mobile and Desktop devices.
 */
export function getDefaultWorkerCount(_hardwareConcurrency?: number): number {
  return 2;
}

/**
 * Clamp user-selected worker count into the allowed range [1..maxWorkers] (maxWorkers capped to 6).
 */
export function clampWorkerCount(value: number, maxWorkers: number = 6): number {
  if (!Number.isFinite(value)) return 1;
  const safeMax = Number.isFinite(maxWorkers)
    ? Math.max(1, Math.min(6, Math.round(maxWorkers)))
    : 6;
  return Math.max(1, Math.min(safeMax, Math.round(value)));
}

/**
 * Single source of truth for both Settings and Parallel Analysis Performance card counters.
 */
export function resolveWorkerCounters(params: {
  configuredWorkers: number;
  maxWorkers: number;
  isAnalyzing: boolean;
  telemetry: AnalysisPerformanceSnapshot | null;
}): WorkerCounterState {
  const safeConfigured = clampWorkerCount(
    params.configuredWorkers,
    params.maxWorkers
  );
  const rawActive = params.isAnalyzing
    ? params.telemetry?.activeWorkers ?? 0
    : 0;
  const activeWorkers = Number.isFinite(rawActive)
    ? Math.max(0, Math.min(safeConfigured, Math.round(rawActive)))
    : 0;
  return {
    activeWorkers,
    configuredWorkers: safeConfigured,
  };
}

/**
 * Normalizes a FEN to its search-relevant 5 fields:
 * `piecePlacement activeColor castling enPassant halfmoveClock`
 * (Excludes fullmove number, which never affects Stockfish evaluation, while keeping
 * halfmoveClock so 50-move draw evaluations remain 100% identical).
 */
export function normalizeFenForCache(fen: string): string {
  const parts = String(fen || '')
    .trim()
    .split(/\s+/);
  if (parts.length >= 5) {
    return parts.slice(0, 5).join(' ');
  }
  return parts.join(' ');
}

/**
 * Deterministic position cache key combining normalized FEN, depth, engine version,
 * and UCI search configuration (`Threads`, `Hash`, `MultiPV`).
 */
export function buildPositionCacheKey(params: PositionCacheKeyParams): string {
  const normFen = normalizeFenForCache(params.fen);
  const safeEngine = String(params.engineVersion || 'stockfish-wasm')
    .trim()
    .replace(/\s+/g, '_');
  return [
    safeEngine,
    `d${Math.round(params.depth)}`,
    `t${Math.max(1, Math.round(params.threads))}`,
    `h${Math.max(1, Math.round(params.hashMb))}`,
    `mpv${Math.max(1, Math.round(params.multiPv))}`,
    'c0',
    normFen,
  ].join('|');
}

/**
 * Sorts a batch queue newest-first (`createdAt` descending), deduplicates by `gameId`,
 * and removes any games already present in `alreadySavedIds`.
 */
export function prepareNewestFirstQueue<
  T extends { gameId: string; createdAt: number }
>(games: T[], alreadySavedIds?: ReadonlySet<string>): T[] {
  const seen = new Set<string>();
  const filtered: T[] = [];

  for (const g of games) {
    if (!g || !g.gameId) continue;
    if (alreadySavedIds?.has(g.gameId)) continue;
    if (seen.has(g.gameId)) continue;
    seen.add(g.gameId);
    filtered.push(g);
  }

  filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return filtered;
}

/**
 * Computes real-time batch analysis performance metrics for the Monitoring Panel.
 */
export function computePerformanceMetrics(params: {
  analyzedCount: number;
  totalCount: number;
  elapsedMs: number;
  configuredWorkers: number;
  cacheEnabled: boolean;
  cacheHits: number;
  cacheMisses: number;
  engineId: string;
  hashMb: number;
  depth: number;
  workers: WorkerLiveTelemetry[];
}): AnalysisPerformanceSnapshot {
  const safeElapsedMs = Math.max(0, params.elapsedMs);
  const elapsedSec = safeElapsedMs / 1000;
  const completed = Math.max(0, params.analyzedCount);
  const total = Math.max(completed, params.totalCount);
  const remaining = Math.max(0, total - completed);

  let avgSecPerGame: number | null = null;
  let gamesPerHour: number | null = null;
  let etaSeconds: number | null = null;

  if (completed > 0 && elapsedSec > 0.05) {
    avgSecPerGame = Number((elapsedSec / completed).toFixed(2));
    gamesPerHour = Math.round((completed / elapsedSec) * 3600);
    etaSeconds = remaining > 0 ? Math.max(1, Math.round(remaining * (elapsedSec / completed))) : 0;
  }

  const activeWorkers = params.workers.filter(
    (w) => w.status === 'analyzing' || w.status === 'initializing'
  ).length;

  const totalNps = params.workers.reduce(
    (sum, w) => sum + (w.status === 'analyzing' ? Math.max(0, w.nps) : 0),
    0
  );

  return {
    analyzedCount: completed,
    totalCount: total,
    elapsedMs: safeElapsedMs,
    avgSecPerGame,
    gamesPerHour,
    etaSeconds,
    activeWorkers,
    configuredWorkers: params.configuredWorkers,
    totalNps,
    cacheEnabled: params.cacheEnabled,
    cacheHits: params.cacheHits,
    cacheMisses: params.cacheMisses,
    engineId: params.engineId,
    hashMb: params.hashMb,
    depth: params.depth,
    workers: params.workers,
  };
}

/**
 * Formats an ETA duration in seconds into compact Arabic or English text.
 */
export function formatEtaDuration(seconds: number | null, isAr: boolean): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return isAr ? 'جاري الحساب...' : 'Calculating...';
  }
  const total = Math.round(seconds);
  if (total === 0) return isAr ? 'أقل من ثانية' : '< 1s';
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs > 0) {
    return isAr ? `${hrs}س ${mins}د` : `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return isAr ? `${mins}د ${secs}ث` : `${mins}m ${secs}s`;
  }
  return isAr ? `${secs}ث` : `${secs}s`;
}

/**
 * Formats nodes-per-second (nps) cleanly (e.g., 942k nps / 1.15M nps).
 */
export function formatNps(nps: number): string {
  if (!Number.isFinite(nps) || nps <= 0) return '—';
  if (nps >= 1_000_000) return `${(nps / 1_000_000).toFixed(2)}M nps`;
  if (nps >= 1_000) return `${Math.round(nps / 1_000)}k nps`;
  return `${Math.round(nps)} nps`;
}

export type PerformancePanelMode =
  | 'hidden'
  | 'embedded'
  | 'compact-active'
  | 'compact-completed';

export interface PerformancePanelDisplayState {
  mode: PerformancePanelMode;
  analyzed: number;
  total: number;
  pct: number;
  activeWorkers: number;
  configuredWorkers: number;
}

/**
 * Pure visibility resolver for the Parallel Analysis Performance panel:
 * - Inside Accounts & Fetch (`isFetchPanelOpen === true`): always accessible ('embedded').
 * - In main view (`isFetchPanelOpen === false`):
 *   - Active analysis -> 'compact-active' (single-line progress bar with expand toggle).
 *   - Session completed/stopped and not dismissed -> 'compact-completed' (single-line summary with dismiss button).
 *   - Idle (no analysis run in current session) or dismissed -> 'hidden'.
 */
export function resolvePerformancePanelDisplay(params: {
  isFetchPanelOpen: boolean;
  isAnalyzing: boolean;
  hasRunAnalysisInSession: boolean;
  isDismissed: boolean;
  completedCount: number;
  totalToAnalyze: number;
  configuredWorkers: number;
  telemetry: AnalysisPerformanceSnapshot | null;
}): PerformancePanelDisplayState {
  const analyzed = params.telemetry?.analyzedCount ?? params.completedCount;
  const total = params.telemetry?.totalCount ?? params.totalToAnalyze;
  const pct = total > 0 ? Math.min(100, Math.round((analyzed / total) * 100)) : 0;
  const configuredWorkers = params.configuredWorkers;
  const activeWorkers = params.isAnalyzing
    ? Math.max(0, Math.min(configuredWorkers, params.telemetry?.activeWorkers ?? 0))
    : 0;

  let mode: PerformancePanelMode = 'hidden';
  if (params.isFetchPanelOpen) {
    mode = 'embedded';
  } else if (params.isAnalyzing) {
    mode = 'compact-active';
  } else if (params.hasRunAnalysisInSession && !params.isDismissed) {
    mode = 'compact-completed';
  }

  return {
    mode,
    analyzed,
    total,
    pct,
    activeWorkers,
    configuredWorkers,
  };
}

const COMPLETION_PROGRESS_RE =
  /^(اكتمل تحليل|completed analyzing|analysis complete)/i;

/**
 * Detects whether a progress status line is a completion summary message from a finished run.
 */
export function isCompletionProgressText(text: string): boolean {
  const trimmed = String(text || '').trim();
  if (!trimmed) return false;
  return COMPLETION_PROGRESS_RE.test(trimmed);
}

/**
 * Hides stale completion summary messages whenever an analysis run is actively running.
 */
export function resolveVisibleProgressText(
  progressText: string,
  isAnalyzing: boolean
): string {
  if (isAnalyzing && isCompletionProgressText(progressText)) {
    return '';
  }
  return progressText;
}


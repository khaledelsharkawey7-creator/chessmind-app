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

/**
 * Default parallel worker count per spec:
 * `min(4, hardwareConcurrency - 2)`, clamped to at least 1 so 2-core devices stay safe.
 */
export function getDefaultWorkerCount(hardwareConcurrency?: number): number {
  const cores =
    typeof hardwareConcurrency === 'number' &&
    Number.isFinite(hardwareConcurrency) &&
    hardwareConcurrency > 0
      ? Math.floor(hardwareConcurrency)
      : 4;
  return Math.max(1, Math.min(4, cores - 2));
}

/**
 * Clamp user-selected worker count into the allowed range [1..6].
 */
export function clampWorkerCount(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(6, Math.round(value)));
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
  const activeWorkers = params.telemetry?.activeWorkers ?? 0;
  const configuredWorkers =
    params.telemetry?.configuredWorkers ?? params.configuredWorkers;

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


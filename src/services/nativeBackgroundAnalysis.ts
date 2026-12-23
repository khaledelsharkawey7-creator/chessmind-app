import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { Chess } from 'chess.js';
import { AppLanguage } from '../types/chess';
import { RawLichessGameInput, RawPlyEvaluation } from '../utils/gameParser';
import {
  isTrivialCheckEscape,
  isTrivialEqualRecapture,
} from '../utils/greatMove';
import { classifyBookPliesByPrefix } from '../utils/openingBook';
import type { WorkerLiveTelemetry } from '../utils/analysisPoolConfig';

export interface BackgroundAnalysisStartOptions {
  total: number;
  title: string;
  body: string;
}

export interface BackgroundAnalysisProgressOptions {
  current: number;
  total: number;
  title: string;
  body: string;
}

export interface BackgroundAnalysisCompleteOptions {
  title: string;
  body: string;
}

export interface NativeEngineCapabilities {
  available: boolean;
  threads: number;
  hashMb: number;
  maxWorkers?: number;
  cpuCores?: number;
  binaryPath: string;
}

export interface NativeWorkerStatus {
  workerId: number;
  state: 'booting' | 'analyzing' | 'paused' | 'idle' | 'done' | 'error';
  gameId: string;
  ply: number;
  totalPlies: number;
  nps: number;
  cacheHits: number;
  cacheMisses: number;
  engineId?: string;
}

export interface NativePlySpec {
  /** Played move in UCI format (e.g. e2e4, e7e8q) */
  u: string;
  /** Mover color ('w' | 'b') */
  c: 'w' | 'b';
  /** FEN after the move */
  fa: string;
  /** Legal move count before the move */
  lc: number;
  /** Legal move count after the move */
  lca: number;
  /** True if the game is over after this move (checkmate, stalemate, draw) */
  go: boolean;
  /** True if the position after this move is checkmate */
  cm: boolean;
  /** True if this ply matches the opening book prefix */
  bk: boolean;
  /** Static Great Move Pass-2 eligibility (!isForced && !trivialRecapture && !trivialCheckEscape) */
  p2e: boolean;
}

export interface NativeGameJobSpec {
  gameId: string;
  initialFen: string;
  initialLegalCount: number;
  plies: NativePlySpec[];
}

export type NativeJobState =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'error'
  | 'interrupted';

export interface NativeJobStatus {
  jobId: string;
  state: NativeJobState;
  nativeEngineAvailable: boolean;
  serviceRunning?: boolean;
  pendingResultsCount?: number;
  completedCount: number;
  totalCount: number;
  overallCompleted: number;
  overallTotal: number;
  depth: number;
  configuredWorkers?: number;
  activeWorkers?: number;
  threads: number;
  hashMb: number;
  engineId: string;
  currentGameId?: string;
  currentPly?: number;
  currentTotalPlies?: number;
  lastNps?: number;
  totalNps?: number;
  cacheHits?: number;
  cacheMisses?: number;
  workers?: NativeWorkerStatus[];
  startedAtMs?: number;
  updatedAtMs?: number;
  elapsedMs?: number;
  language?: string;
  errorMessage?: string;
}

export interface NativeGameCompletedEvent {
  jobId: string;
  gameId: string;
  completedCount: number;
  totalCount: number;
  overallCompleted: number;
  overallTotal: number;
  engineId?: string;
  elapsedMs?: number;
}

export interface NativeCompletedGameResult {
  jobId: string;
  gameId: string;
  fileName: string;
  depth: number;
  engineId: string;
  completedAtMs: number;
  plyEvals: RawPlyEvaluation[];
}

export interface ConsumeCompletedResultsResponse {
  results: NativeCompletedGameResult[];
  hasMore: boolean;
  remainingCount: number;
}

export interface BackgroundAnalysisPluginContract {
  // Native ARM64 self-contained batch engine methods
  getNativeCapabilities(): Promise<NativeEngineCapabilities>;
  prepareNativeJob(options?: { clearOldResults?: boolean }): Promise<void>;
  appendNativeJobChunk(options: {
    games?: NativeGameJobSpec[];
    gamesJson?: string;
  }): Promise<{ appendedCount: number }>;
  startNativeBatch(options: {
    jobId: string;
    depth: number;
    totalGames: number;
    completedOffset: number;
    overallTotal: number;
    usePositionCache: boolean;
    workerCount?: number;
    language: AppLanguage;
  }): Promise<void>;
  setPaused(options: { paused: boolean }): Promise<void>;
  getJobStatus(): Promise<NativeJobStatus>;
  consumeCompletedResults(options?: {
    maxGames?: number;
    autoDelete?: boolean;
  }): Promise<ConsumeCompletedResultsResponse>;
  deleteConsumedResults(options: {
    fileNames: string[];
  }): Promise<{ deletedCount: number }>;

  // Event listeners
  addListener(
    eventName: 'nativeProgress',
    listenerFunc: (event: NativeJobStatus) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'nativeGameCompleted',
    listenerFunc: (event: NativeGameCompletedEvent) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'nativeBatchFinished',
    listenerFunc: (event: NativeJobStatus) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'appStateChange',
    listenerFunc: (event: { isActive: boolean }) => void
  ): Promise<PluginListenerHandle>;

  // Legacy WebView WASM notification methods
  start(options: BackgroundAnalysisStartOptions): Promise<void>;
  updateProgress(options: BackgroundAnalysisProgressOptions): Promise<void>;
  complete(options: BackgroundAnalysisCompleteOptions): Promise<void>;
  stop(options?: { clearNativeFiles?: boolean }): Promise<void>;
}

const BackgroundAnalysis = registerPlugin<BackgroundAnalysisPluginContract>(
  'BackgroundAnalysis'
);

const JOB_CHUNK_SIZE = 25;

/**
 * Pre-generates the exact FEN sequence, book-prefix flags, terminal flags, and
 * Pass-2 Great Move (!) static eligibility flags for a raw game so Java's
 * `AnalysisForegroundService` can run both Pass-1 and Pass-2 natively offline
 * with 100% parity with `StockfishWasmService.analyzeGamePgnLocally`.
 */
export function buildNativeGameJobSpec(
  rawGame: RawLichessGameInput
): NativeGameJobSpec {
  const chess = new Chess();
  const initialFen = chess.fen();
  const initialLegalCount = chess.moves().length;

  const rawPlies: Array<{
    san: string;
    uci: string;
    color: 'w' | 'b';
    wasCapture: boolean;
    fenBefore: string;
    fenAfter: string;
    legalCountBefore: number;
    legalCountAfter: number;
    isGameOverAfter: boolean;
    isCheckmateAfter: boolean;
  }> = [];

  if (rawGame.movesSanOrSpaceSeparated) {
    const tokens = rawGame.movesSanOrSpaceSeparated
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const fenBefore = chess.fen();
      const legalCountBefore = chess.moves().length;
      try {
        const m = chess.move(tokens[i]);
        if (!m) break;
        const fenAfter = chess.fen();
        rawPlies.push({
          san: m.san,
          uci: `${m.from}${m.to}${m.promotion || ''}`,
          color: m.color,
          wasCapture: Boolean(m.captured),
          fenBefore,
          fenAfter,
          legalCountBefore,
          legalCountAfter: chess.moves().length,
          isGameOverAfter: chess.isGameOver(),
          isCheckmateAfter: chess.isCheckmate(),
        });
      } catch {
        break;
      }
    }
  } else if (rawGame.pgn) {
    try {
      const pgnChess = new Chess();
      pgnChess.loadPgn(rawGame.pgn.replace(/\}\s*\{/g, ' '));
      const hist = pgnChess.history();
      for (let i = 0; i < hist.length; i++) {
        const fenBefore = chess.fen();
        const legalCountBefore = chess.moves().length;
        const m = chess.move(hist[i]);
        if (!m) break;
        const fenAfter = chess.fen();
        rawPlies.push({
          san: m.san,
          uci: `${m.from}${m.to}${m.promotion || ''}`,
          color: m.color,
          wasCapture: Boolean(m.captured),
          fenBefore,
          fenAfter,
          legalCountBefore,
          legalCountAfter: chess.moves().length,
          isGameOverAfter: chess.isGameOver(),
          isCheckmateAfter: chess.isCheckmate(),
        });
      }
    } catch {
      // Invalid PGN -> empty plies
    }
  }

  const bookPlies = classifyBookPliesByPrefix(
    rawPlies.map((p) => p.san),
    {
      fensAfter: rawPlies.map((p) => p.fenAfter),
      maxPositionPly: 14,
    }
  );

  const plies: NativePlySpec[] = rawPlies.map((p, idx) => {
    const prev = idx > 0 ? rawPlies[idx - 1] : null;
    const pass2StaticEligible =
      p.legalCountBefore > 1 &&
      !isTrivialEqualRecapture({
        fenBefore: p.fenBefore,
        playedUci: p.uci,
        prevMoveUci: prev?.uci ?? null,
        prevMoveWasCapture: prev?.wasCapture,
      }) &&
      !isTrivialCheckEscape({
        fenBefore: p.fenBefore,
        playedUci: p.uci,
      });

    return {
      u: p.uci,
      c: p.color,
      fa: p.fenAfter,
      lc: p.legalCountBefore,
      lca: p.legalCountAfter,
      go: p.isGameOverAfter,
      cm: p.isCheckmateAfter,
      bk: bookPlies[idx] === true,
      p2e: pass2StaticEligible,
    };
  });

  return {
    gameId: rawGame.gameId,
    initialFen,
    initialLegalCount,
    plies,
  };
}

class NativeBackgroundAnalysisService {
  private activeLegacySession = false;
  private cachedCapabilities: NativeEngineCapabilities | null = null;

  public isNativeAndroid(): boolean {
    return (
      Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
    );
  }

  public async getNativeCapabilities(): Promise<NativeEngineCapabilities> {
    if (!this.isNativeAndroid()) {
      return {
        available: false,
        threads: 1,
        hashMb: 16,
        binaryPath: '',
      };
    }
    if (this.cachedCapabilities) {
      return this.cachedCapabilities;
    }
    try {
      const caps = await BackgroundAnalysis.getNativeCapabilities();
      const normalized: NativeEngineCapabilities = {
        available: Boolean(caps?.available),
        threads: Math.max(1, Number(caps?.threads) || 1),
        hashMb: Math.max(16, Number(caps?.hashMb) || 32),
        binaryPath: String(caps?.binaryPath || ''),
      };
      this.cachedCapabilities = normalized;
      return normalized;
    } catch {
      return {
        available: false,
        threads: 1,
        hashMb: 16,
        binaryPath: '',
      };
    }
  }

  /**
   * Stages all games to an internal NDJSON job file in `filesDir` in small chunks
   * (zero WebView-to-Java bridge payload limit) and starts `AnalysisForegroundService`.
   */
  public async submitAndStartNativeBatch(params: {
    jobId: string;
    games: RawLichessGameInput[];
    depth: number;
    completedOffset: number;
    overallTotal: number;
    usePositionCache: boolean;
    workerCount?: number;
    language: AppLanguage;
  }): Promise<void> {
    if (!this.isNativeAndroid()) {
      throw new Error('Native Android platform is not active');
    }

    await BackgroundAnalysis.prepareNativeJob({ clearOldResults: true });

    for (let offset = 0; offset < params.games.length; offset += JOB_CHUNK_SIZE) {
      const slice = params.games.slice(offset, offset + JOB_CHUNK_SIZE);
      const specs = slice.map((raw) => buildNativeGameJobSpec(raw));
      await BackgroundAnalysis.appendNativeJobChunk({
        gamesJson: JSON.stringify(specs),
      });
    }

    await BackgroundAnalysis.startNativeBatch({
      jobId: params.jobId,
      depth: params.depth,
      totalGames: params.games.length,
      completedOffset: params.completedOffset,
      overallTotal: params.overallTotal,
      usePositionCache: params.usePositionCache,
      workerCount: params.workerCount,
      language: params.language,
    });
  }

  public async setPaused(paused: boolean): Promise<void> {
    if (!this.isNativeAndroid()) return;
    try {
      await BackgroundAnalysis.setPaused({ paused });
    } catch {
      // ignore bridge error
    }
  }

  public async getJobStatus(): Promise<NativeJobStatus | null> {
    if (!this.isNativeAndroid()) return null;
    try {
      return await BackgroundAnalysis.getJobStatus();
    } catch {
      return null;
    }
  }

  public async consumeCompletedResults(options?: {
    maxGames?: number;
    autoDelete?: boolean;
  }): Promise<ConsumeCompletedResultsResponse> {
    if (!this.isNativeAndroid()) {
      return { results: [], hasMore: false, remainingCount: 0 };
    }
    try {
      const res = await BackgroundAnalysis.consumeCompletedResults({
        maxGames: options?.maxGames ?? 25,
        autoDelete: options?.autoDelete ?? true,
      });
      return {
        results: Array.isArray(res?.results) ? res.results : [],
        hasMore: Boolean(res?.hasMore),
        remainingCount: Number(res?.remainingCount) || 0,
      };
    } catch {
      return { results: [], hasMore: false, remainingCount: 0 };
    }
  }

  public async deleteConsumedResults(fileNames: string[]): Promise<void> {
    if (!this.isNativeAndroid() || fileNames.length === 0) return;
    try {
      await BackgroundAnalysis.deleteConsumedResults({ fileNames });
    } catch {
      // ignore bridge error
    }
  }

  public async addListeners(handlers: {
    onProgress?: (status: NativeJobStatus) => void;
    onGameCompleted?: (ev: NativeGameCompletedEvent) => void;
    onBatchFinished?: (status: NativeJobStatus) => void;
    onAppStateChange?: (state: { isActive: boolean }) => void;
  }): Promise<() => void> {
    if (!this.isNativeAndroid()) {
      return () => {};
    }
    const handles: PluginListenerHandle[] = [];
    try {
      if (handlers.onProgress) {
        handles.push(
          await BackgroundAnalysis.addListener('nativeProgress', handlers.onProgress)
        );
      }
      if (handlers.onGameCompleted) {
        handles.push(
          await BackgroundAnalysis.addListener(
            'nativeGameCompleted',
            handlers.onGameCompleted
          )
        );
      }
      if (handlers.onBatchFinished) {
        handles.push(
          await BackgroundAnalysis.addListener(
            'nativeBatchFinished',
            handlers.onBatchFinished
          )
        );
      }
      if (handlers.onAppStateChange) {
        handles.push(
          await BackgroundAnalysis.addListener(
            'appStateChange',
            handlers.onAppStateChange
          )
        );
      }
    } catch {
      // ignore listener registration failure
    }

    return () => {
      for (const h of handles) {
        void h.remove().catch(() => {});
      }
    };
  }

  // =========================================================================
  // Legacy WebView WASM Notification Fallback Methods
  // =========================================================================

  public async start(options: BackgroundAnalysisStartOptions): Promise<void> {
    if (this.isNativeAndroid()) {
      this.activeLegacySession = true;
      try {
        await BackgroundAnalysis.start({
          total: Math.max(1, Math.round(options.total)),
          title: options.title,
          body: options.body,
        });
      } catch {
        // Keep web/JS analysis running even if foreground service fails to start
      }
      return;
    }

    // Web fallback: request optional browser Notification permission non-blockingly
    try {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'default'
      ) {
        void Notification.requestPermission().catch(() => {});
      }
    } catch {
      // Ignore environments without Notification API
    }
  }

  public async updateProgress(
    options: BackgroundAnalysisProgressOptions
  ): Promise<void> {
    if (!this.isNativeAndroid() || !this.activeLegacySession) {
      return;
    }
    try {
      const safeTotal = Math.max(1, Math.round(options.total));
      const safeCurrent = Math.max(
        0,
        Math.min(safeTotal, Math.round(options.current))
      );
      await BackgroundAnalysis.updateProgress({
        current: safeCurrent,
        total: safeTotal,
        title: options.title,
        body: options.body,
      });
    } catch {
      // Ignore transient bridge errors so batch analysis never stalls
    }
  }

  public async complete(
    options: BackgroundAnalysisCompleteOptions
  ): Promise<void> {
    if (this.isNativeAndroid()) {
      this.activeLegacySession = false;
      try {
        await BackgroundAnalysis.complete({
          title: options.title,
          body: options.body,
        });
      } catch {
        // Ignore bridge errors
      }
      return;
    }

    // Web fallback: post browser Notification if granted
    try {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(options.title || 'ChessMind', {
          body: options.body,
          icon: '/icon.svg',
        });
      }
    } catch {
      // Silently skip if Notification constructor is unavailable
    }
  }

  public async stop(clearNativeFiles: boolean = true): Promise<void> {
    if (!this.isNativeAndroid()) {
      return;
    }
    this.activeLegacySession = false;
    try {
      await BackgroundAnalysis.stop({ clearNativeFiles });
    } catch {
      // Ignore bridge errors
    }
  }
}

export const nativeBackgroundAnalysis = new NativeBackgroundAnalysisService();

/**
 * Pure mapper converting a `NativeJobStatus` (multi-worker or legacy single-worker)
 * into `WorkerLiveTelemetry[]` for `computePerformanceMetrics` and the Monitoring Panel.
 */
export function mapNativeStatusToTelemetryWorkers(
  status: NativeJobStatus,
  _configuredWorkers: number
): WorkerLiveTelemetry[] {
  const isTerminalDone =
    status.state === 'completed' || status.state === 'cancelled';
  const isTopPaused = status.state === 'paused';

  const mapWorkerState = (
    raw: NativeWorkerStatus['state']
  ): WorkerLiveTelemetry['status'] => {
    if (isTerminalDone) return 'done';
    if (raw === 'booting') return isTopPaused ? 'paused' : 'initializing';
    if (raw === 'analyzing') return isTopPaused ? 'paused' : 'analyzing';
    if (raw === 'paused') return 'paused';
    if (raw === 'done') return 'done';
    return 'idle';
  };

  if (Array.isArray(status.workers) && status.workers.length > 0) {
    return [...status.workers]
      .sort((a, b) => a.workerId - b.workerId)
      .map((w) => {
        const mappedStatus = mapWorkerState(w.state);
        const safeNps =
          isTerminalDone || isTopPaused || mappedStatus !== 'analyzing'
            ? 0
            : Math.max(0, Number(w.nps) || 0);
        return {
          workerId: w.workerId,
          status: mappedStatus,
          gameId: w.gameId ? w.gameId : null,
          ply: Math.max(0, Number(w.ply) || 0),
          totalPlies: Math.max(0, Number(w.totalPlies) || 0),
          nps: safeNps,
          positionsDone: Math.max(0, Number(w.ply) || 0),
          cacheHits: Math.max(0, Number(w.cacheHits) || 0),
        };
      });
  }

  // Legacy single-worker fallback when `status.workers` is absent
  const legacyStatus: WorkerLiveTelemetry['status'] =
    status.state === 'running'
      ? 'analyzing'
      : status.state === 'paused'
      ? 'paused'
      : status.state === 'completed' || status.state === 'cancelled'
      ? 'done'
      : 'idle';

  return [
    {
      workerId: 1,
      status: legacyStatus,
      gameId: status.currentGameId || null,
      ply: Math.max(0, Number(status.currentPly) || 0),
      totalPlies: Math.max(0, Number(status.currentTotalPlies) || 0),
      nps:
        legacyStatus === 'analyzing'
          ? Math.max(0, Number(status.totalNps ?? status.lastNps) || 0)
          : 0,
      positionsDone: Math.max(0, Number(status.currentPly) || 0),
      cacheHits: Math.max(0, Number(status.cacheHits) || 0),
    },
  ];
}

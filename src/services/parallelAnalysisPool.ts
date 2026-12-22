import { AnalyzedGame } from '../types/chess';
import {
  AnalysisPerformanceSnapshot,
  buildPositionCacheKey,
  clampWorkerCount,
  computePerformanceMetrics,
  WorkerLiveTelemetry,
} from '../utils/analysisPoolConfig';
import { buildAnalyzedGame, RawLichessGameInput } from '../utils/gameParser';
import {
  getPositionCacheEntry,
  putPositionCacheEntry,
} from './db';
import {
  PositionCacheAdapter,
  StockfishMultiPvResult,
  StockfishWasmService,
} from './stockfishEngine';

export interface ParallelBatchRunOptions {
  gamesQueue: RawLichessGameInput[];
  workerCount: number;
  maxWorkers?: number;
  depth: number;
  usePositionCache: boolean;
  isPaused: () => boolean;
  isCancelled: () => boolean;
  onGameCompleted: (
    analyzed: AnalyzedGame,
    rawGame: RawLichessGameInput,
    completedCount: number,
    totalCount: number
  ) => Promise<void> | void;
  onTelemetry?: (snapshot: AnalysisPerformanceSnapshot) => void;
  /** Optional custom in-memory cache map (useful for isolated verification tests) */
  inMemoryCacheOverride?: Map<string, StockfishMultiPvResult>;
}

export interface ParallelBatchRunResult {
  analyzedGames: AnalyzedGame[];
  cancelled: boolean;
  elapsedMs: number;
  finalTelemetry: AnalysisPerformanceSnapshot;
}

/**
 * Parallel Stockfish Web Worker Pool:
 * - Runs `N` independent Web Workers (`1..6`), each with `Threads=1`, `Hash=min(32MB, maxHash)`, `MultiPV=1`.
 * - Each worker analyzes ONE full game sequentially from ply 1 to the last ply with `ucinewgame` at game start.
 * - Never splits a single game across workers.
 * - Supports Pause/Resume, Cancel (immediate worker termination), optional IndexedDB position cache,
 *   and throttled real-time telemetry (games/hr, ETA, avg sec/game, per-worker NPS).
 */
export class ParallelStockfishPool {
  private activeServices: StockfishWasmService[] = [];

  public terminateAll(): void {
    for (const svc of this.activeServices) {
      try {
        svc.terminate();
      } catch {
        // ignore
      }
    }
    this.activeServices = [];
  }

  public async runBatch(
    options: ParallelBatchRunOptions
  ): Promise<ParallelBatchRunResult> {
    this.terminateAll();

    const queue = [...options.gamesQueue];
    const totalCount = queue.length;
    const configuredWorkers = clampWorkerCount(
      options.workerCount,
      options.maxWorkers ?? 6
    );
    // Never spawn more workers than games needing local Stockfish analysis
    const localGamesCount = queue.filter(
      (g) => !g.lichessPlyEvals || g.lichessPlyEvals.length === 0
    ).length;
    const effectiveWorkerCount = Math.max(
      1,
      Math.min(configuredWorkers, Math.max(1, localGamesCount > 0 ? Math.min(totalCount, configuredWorkers) : 1))
    );

    const startTimeMs = Date.now();
    let nextQueueIdx = 0;
    let completedCount = 0;
    let cacheHits = 0;
    let cacheMisses = 0;
    let detectedEngineId = 'Stockfish-WASM';
    let detectedHashMb = 16;

    const analyzedGames: AnalyzedGame[] = [];

    const workerStates: WorkerLiveTelemetry[] = Array.from(
      { length: effectiveWorkerCount },
      (_, idx) => ({
        workerId: idx + 1,
        status: 'initializing',
        gameId: null,
        ply: 0,
        totalPlies: 0,
        nps: 0,
        positionsDone: 0,
        cacheHits: 0,
      })
    );

    const buildSnapshot = (): AnalysisPerformanceSnapshot =>
      computePerformanceMetrics({
        analyzedCount: completedCount,
        totalCount,
        elapsedMs: Date.now() - startTimeMs,
        configuredWorkers,
        cacheEnabled: options.usePositionCache,
        cacheHits,
        cacheMisses,
        engineId: detectedEngineId,
        hashMb: detectedHashMb,
        depth: options.depth,
        workers: workerStates.map((w) => ({ ...w })),
      });

    let lastTelemetryEmitMs = 0;
    const emitTelemetry = (force: boolean = false) => {
      if (!options.onTelemetry) return;
      const now = Date.now();
      if (force || now - lastTelemetryEmitMs >= 250) {
        lastTelemetryEmitMs = now;
        options.onTelemetry(buildSnapshot());
      }
    };

    const positionCacheAdapter: PositionCacheAdapter = {
      buildKey: buildPositionCacheKey,
      get: async (key: string) => {
        if (options.inMemoryCacheOverride) {
          return options.inMemoryCacheOverride.get(key) || null;
        }
        const entry = await getPositionCacheEntry(key);
        if (!entry) return null;
        return {
          bestMoveUci: entry.bestMoveUci,
          cp: entry.cp,
          mate: entry.mate,
          pvLineUci: entry.pvLineUci || [],
          secondBestCp: entry.secondBestCp,
          secondBestMate: entry.secondBestMate,
          secondBestMoveUci: entry.secondBestMoveUci,
          alternativeGoodMovesUci: entry.alternativeGoodMovesUci || [],
        };
      },
      set: async (key: string, value: StockfishMultiPvResult) => {
        if (options.inMemoryCacheOverride) {
          options.inMemoryCacheOverride.set(key, value);
          return;
        }
        await putPositionCacheEntry({
          key,
          cp: value.cp,
          mate: value.mate,
          bestMoveUci: value.bestMoveUci,
          pvLineUci: value.pvLineUci,
          secondBestCp: value.secondBestCp,
          secondBestMate: value.secondBestMate,
          secondBestMoveUci: value.secondBestMoveUci,
          alternativeGoodMovesUci: value.alternativeGoodMovesUci,
          updatedAt: Date.now(),
        });
      },
    };

    // Keep an in-memory cache layer even when IndexedDB cache is active so parallel workers
    // immediately share opening positions evaluated seconds earlier without waiting for IDB reads
    const sharedMemoryCache = options.inMemoryCacheOverride || new Map<string, StockfishMultiPvResult>();
    const hybridCacheAdapter: PositionCacheAdapter = {
      buildKey: buildPositionCacheKey,
      get: async (key: string) => {
        const mem = sharedMemoryCache.get(key);
        if (mem) return mem;
        if (options.inMemoryCacheOverride) return null;
        const fromIdb = await positionCacheAdapter.get(key);
        if (fromIdb) {
          sharedMemoryCache.set(key, fromIdb);
        }
        return fromIdb;
      },
      set: async (key: string, value: StockfishMultiPvResult) => {
        sharedMemoryCache.set(key, value);
        if (!options.inMemoryCacheOverride) {
          await positionCacheAdapter.set(key, value);
        }
      },
    };

    const waitIfPaused = async (workerIdx: number) => {
      while (options.isPaused() && !options.isCancelled()) {
        if (workerStates[workerIdx].status !== 'paused') {
          workerStates[workerIdx].status = 'paused';
          emitTelemetry(true);
        }
        await new Promise((r) => setTimeout(r, 180));
      }
      if (!options.isCancelled() && workerStates[workerIdx].status === 'paused') {
        workerStates[workerIdx].status = 'analyzing';
        emitTelemetry(true);
      }
    };

    // Serialize completion callbacks so IndexedDB/state queue removals never race
    let completionChain = Promise.resolve();

    const runSingleWorker = async (workerIdx: number) => {
      let service: StockfishWasmService | null = null;
      const wState = workerStates[workerIdx];

      try {
        while (!options.isCancelled()) {
          await waitIfPaused(workerIdx);
          if (options.isCancelled()) break;

          // Atomically claim the next whole game from the newest-first queue
          const myIdx = nextQueueIdx++;
          if (myIdx >= queue.length) {
            break;
          }

          const rawGame = queue[myIdx];
          wState.gameId = rawGame.gameId;
          wState.ply = 0;
          wState.totalPlies = 0;
          wState.status = 'analyzing';
          emitTelemetry(true);

          let analyzed: AnalyzedGame;

          if (rawGame.lichessPlyEvals && rawGame.lichessPlyEvals.length > 0) {
            analyzed = buildAnalyzedGame(
              rawGame,
              rawGame.lichessPlyEvals,
              'Lichess',
              { engineBackend: 'lichess' }
            );
          } else {
            if (!service) {
              wState.status = 'initializing';
              emitTelemetry(true);
              service = new StockfishWasmService();
              this.activeServices.push(service);
              await service.init();
              const info = service.getEngineInfo();
              detectedEngineId = info.engineId;
              detectedHashMb = info.hashMb;
              wState.status = 'analyzing';
              emitTelemetry(true);
            }

            const localEvals = await service.analyzeGamePgnLocally({
              pgn: rawGame.pgn,
              movesSpaceSeparated: rawGame.movesSanOrSpaceSeparated,
              depth: options.depth,
              checkPaused: () => waitIfPaused(workerIdx),
              isCancelled: options.isCancelled,
              positionCache: options.usePositionCache ? hybridCacheAdapter : undefined,
              usePositionCache: options.usePositionCache,
              onPlyProgress: (ply, totalPlies) => {
                wState.ply = ply;
                wState.totalPlies = totalPlies;
                wState.positionsDone += 1;
                emitTelemetry(false);
              },
              onNpsUpdate: (nps) => {
                wState.nps = nps;
                emitTelemetry(false);
              },
              onCacheHit: () => {
                cacheHits += 1;
                wState.cacheHits += 1;
              },
              onCacheMiss: () => {
                cacheMisses += 1;
              },
            });

            if (options.isCancelled()) {
              break;
            }

            const svcInfo = service.getEngineInfo();
            const isVerifiedStockfish =
              svcInfo.backend === 'stockfish' &&
              svcInfo.verifiedUciOk &&
              svcInfo.verifiedReadyOk;

            analyzed = buildAnalyzedGame(
              rawGame,
              localEvals,
              isVerifiedStockfish ? 'Stockfish WASM' : 'Fallback Engine',
              {
                analysisDepth: isVerifiedStockfish ? options.depth : undefined,
                engineBackend: isVerifiedStockfish ? 'stockfish' : 'fallback',
              }
            );
          }

          if (options.isCancelled()) {
            break;
          }

          analyzedGames.push(analyzed);
          completedCount += 1;
          const currentCompleted = completedCount;

          completionChain = completionChain.then(async () => {
            await options.onGameCompleted(
              analyzed,
              rawGame,
              currentCompleted,
              totalCount
            );
          });
          await completionChain;
          emitTelemetry(true);
        }
      } finally {
        wState.status = 'done';
        wState.gameId = null;
        if (service) {
          service.terminate();
        }
        emitTelemetry(true);
      }
    };

    emitTelemetry(true);

    await Promise.all(
      Array.from({ length: effectiveWorkerCount }, (_, idx) =>
        runSingleWorker(idx)
      )
    );

    await completionChain;
    this.terminateAll();

    const finalTelemetry = buildSnapshot();
    emitTelemetry(true);

    return {
      analyzedGames,
      cancelled: options.isCancelled(),
      elapsedMs: Date.now() - startTimeMs,
      finalTelemetry,
    };
  }
}

export const parallelStockfishPool = new ParallelStockfishPool();

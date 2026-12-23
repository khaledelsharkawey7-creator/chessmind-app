import { Chess } from 'chess.js';
import { ExplorerCandidateLine } from '../types/chess';
import { RawPlyEvaluation } from '../utils/gameParser';
import { nativeBackgroundAnalysis } from './nativeBackgroundAnalysis';
import {
  buildStockfishAnalysisOptionCommands,
  CURRENT_ENGINE_VERSION,
  EngineBackendStatus,
  EngineRuntimeStatus,
  formatWhiteEvalLabel,
  getLegalMovesUciSet,
  parseUciMultiPvInfoLine,
} from '../utils/uciEvalParser';

import { classifyBookPliesByPrefix } from '../utils/openingBook';
import {
  classifyMoveByWinLoss,
  cpToWinPercentage,
  isValidOpeningBookMove,
  LILA_INITIAL_WHITE_CP,
  LILA_INITIAL_WHITE_WIN_PERCENT,
} from '../utils/lilaFormulas';
import {
  isGreatMovePass2Candidate,
  resolvePass2MultiPvDepth,
} from '../utils/greatMove';

export interface StockfishMultiPvResult {
  bestMoveUci: string;
  cp?: number; // Always normalized to White's absolute perspective
  mate?: number; // Always normalized to White's absolute perspective
  pvLineUci: string[];
  secondBestCp?: number;
  secondBestMate?: number;
  secondBestMoveUci?: string;
  alternativeGoodMovesUci: string[];
  reachedDepth?: number;
  isFallback?: boolean;
}

export interface StockfishEngineInfo {
  engineId: string;
  threads: number;
  hashMb: number;
  maxHashMb: number;
  multiPv: number;
  usingWasm: boolean;
  backend: EngineBackendStatus;
  verifiedUciOk: boolean;
  verifiedReadyOk: boolean;
}

export interface PositionCacheAdapter {
  get: (key: string) => Promise<StockfishMultiPvResult | null>;
  set: (key: string, value: StockfishMultiPvResult) => Promise<void>;
  buildKey: (params: {
    fen: string;
    depth: number;
    engineVersion: string;
    threads: number;
    hashMb: number;
    multiPv: number;
  }) => string;
}

const PER_PLY_SAFETY_TIMEOUT_MS = 4500;
const PASS2_MULTIPV_TIMEOUT_MS = 2200;
const PASS2_MAX_CANDIDATES_PER_GAME = 20;
const POST_STOP_HARD_RESOLVE_MS = 750;
const WORKER_INIT_TIMEOUT_MS = 8000;

// ============================================================================
// Global Verified Engine Runtime Status Store (Honest Status Pill Backbone)
// ============================================================================
type EngineStatusListener = (status: EngineRuntimeStatus) => void;

let globalEngineRuntimeStatus: EngineRuntimeStatus = {
  backend: 'idle',
  engineId: 'Stockfish',
  verifiedUciOk: false,
  verifiedReadyOk: false,
  lastDepth: null,
  lastError: null,
};

const statusListeners = new Set<EngineStatusListener>();

function updateGlobalEngineRuntimeStatus(
  patch: Partial<EngineRuntimeStatus>
): void {
  globalEngineRuntimeStatus = {
    ...globalEngineRuntimeStatus,
    ...patch,
  };
  for (const listener of statusListeners) {
    try {
      listener(globalEngineRuntimeStatus);
    } catch {
      // ignore listener error
    }
  }
}

export function getEngineRuntimeStatus(): EngineRuntimeStatus {
  return { ...globalEngineRuntimeStatus };
}

export function subscribeEngineRuntimeStatus(
  listener: EngineStatusListener
): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

function isWasmSupported(): boolean {
  try {
    return (
      typeof WebAssembly === 'object' &&
      WebAssembly.validate(
        Uint8Array.of(0x0, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00)
      )
    );
  } catch {
    return false;
  }
}

/**
 * Honest last-resort static evaluator (White's perspective) used ONLY when every real
 * Stockfish WASM/JS Worker build fails to initialize in the current browser sandbox.
 * Whenever this runs, the engine status is explicitly marked `'fallback'` so the UI shows
 * the amber `⚠️ محرك بديل` / `⚠️ Fallback Engine` warning and NEVER displays "Stockfish • D14".
 */
function evaluateFallbackFen(fen: string): StockfishMultiPvResult {
  const chess = new Chess();
  try {
    chess.load(fen);
  } catch {
    return {
      bestMoveUci: '',
      cp: 0,
      pvLineUci: [],
      alternativeGoodMovesUci: [],
      reachedDepth: 0,
      isFallback: true,
    };
  }

  if (chess.isCheckmate()) {
    const matedTurn = chess.turn();
    return {
      bestMoveUci: '',
      cp: matedTurn === 'w' ? -10000 : 10000,
      mate: matedTurn === 'w' ? -1 : 1,
      pvLineUci: [],
      alternativeGoodMovesUci: [],
      reachedDepth: 0,
      isFallback: true,
    };
  }

  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return {
      bestMoveUci: '',
      cp: 0,
      pvLineUci: [],
      alternativeGoodMovesUci: [],
      reachedDepth: 0,
      isFallback: true,
    };
  }

  const pieceValues: Record<string, number> = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 0,
  };

  const scoreBoardWhite = (boardChess: Chess): number => {
    let score = 0;
    const board = boardChess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = board[r][c];
        if (!sq) continue;
        const val = pieceValues[sq.type] || 0;
        score += sq.color === 'w' ? val : -val;
      }
    }
    return score;
  };

  const legal = chess.moves({ verbose: true });
  const isWhiteTurn = chess.turn() === 'w';
  let bestScoreWhite = isWhiteTurn ? -99999 : 99999;
  let bestMoveUci = '';

  for (const m of legal) {
    chess.move(m);
    let sc: number;
    if (chess.isCheckmate()) {
      sc = isWhiteTurn ? 10000 : -10000;
    } else if (chess.isDraw()) {
      sc = 0;
    } else {
      sc = scoreBoardWhite(chess);
    }
    chess.undo();

    if (
      (isWhiteTurn && sc > bestScoreWhite) ||
      (!isWhiteTurn && sc < bestScoreWhite)
    ) {
      bestScoreWhite = sc;
      bestMoveUci = `${m.from}${m.to}${m.promotion || ''}`;
    }
  }

  return {
    bestMoveUci,
    cp: Math.max(-10000, Math.min(10000, bestScoreWhite)),
    pvLineUci: bestMoveUci ? [bestMoveUci] : [],
    alternativeGoodMovesUci: bestMoveUci ? [bestMoveUci] : [],
    reachedDepth: 1,
    isFallback: true,
  };
}

// ============================================================================
// Same-Origin Blob URL Stockfish Worker Loader (Zero COOP/COEP Required)
// ============================================================================
interface WorkerTierConfig {
  name: string;
  scriptPath: string;
  wasmPath?: string;
  wasmPassMode: 'hash' | 'locateFile' | 'none';
  usingWasm: boolean;
}

interface VerifiedStockfishWorkerHandle {
  worker: Worker;
  blobUrl: string | null;
  engineId: string;
  maxHashMb: number;
  effectiveHashMb: number;
  usingWasm: boolean;
  supportedOptions: Set<string>;
}

const fetchedScriptCache = new Map<string, string>();

async function fetchValidWorkerScript(scriptPath: string): Promise<string> {
  const cached = fetchedScriptCache.get(scriptPath);
  if (cached) return cached;

  const absoluteUrl = new URL(scriptPath, window.location.origin).href;
  const resp = await fetch(absoluteUrl, { credentials: 'same-origin' });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} loading ${scriptPath}`);
  }
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(`Received HTML instead of JS for ${scriptPath}`);
  }
  const text = await resp.text();
  if (!text || text.trimStart().startsWith('<')) {
    throw new Error(`Invalid JS payload for ${scriptPath}`);
  }
  fetchedScriptCache.set(scriptPath, text);
  return text;
}

async function verifyAssetAvailable(assetPath: string): Promise<void> {
  const absoluteUrl = new URL(assetPath, window.location.origin).href;
  let resp = await fetch(absoluteUrl, {
    method: 'HEAD',
    credentials: 'same-origin',
  });
  // Fallback to GET if a local server or WebView asset interceptor rejects HEAD requests
  if (resp.status === 405 || resp.status === 501) {
    resp = await fetch(absoluteUrl, {
      method: 'GET',
      credentials: 'same-origin',
    });
  }
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} probing ${assetPath}`);
  }
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(`Received HTML instead of binary asset for ${assetPath}`);
  }
}

function filterSupportedUciCommands(
  commands: string[],
  supportedOptions: ReadonlySet<string>
): string[] {
  if (supportedOptions.size === 0) return commands;
  return commands.filter((cmd) => {
    const m = cmd.match(/^setoption\s+name\s+(.+?)\s+value\s+/i);
    if (!m) return true;
    const optName = m[1].trim().toLowerCase();
    // Always allow Hash and MultiPV; check optional classical options (Contempt / Analysis Contempt / UCI_AnalyseMode)
    if (optName === 'hash' || optName === 'multipv') return true;
    return supportedOptions.has(optName);
  });
}

async function tryBootSingleStockfishTier(
  tier: WorkerTierConfig,
  initialMultiPv: number,
  onMessageForward: (line: string) => void
): Promise<VerifiedStockfishWorkerHandle> {
  let blobUrl: string | null = null;
  let worker: Worker | null = null;

  try {
    if (tier.wasmPath) {
      await verifyAssetAvailable(tier.wasmPath);
    }

    const rawScript = await fetchValidWorkerScript(tier.scriptPath);
    let finalScript = rawScript;

    if (tier.wasmPassMode === 'locateFile') {
      const wasmDirUrl = new URL('/stockfish/', window.location.origin).href;
      finalScript = `var Module = typeof Module !== 'undefined' ? Module : {};\nModule.locateFile = function(p) { return ${JSON.stringify(wasmDirUrl)} + p; };\n${rawScript}`;
    }

    const blob = new Blob([finalScript], { type: 'application/javascript' });
    blobUrl = URL.createObjectURL(blob);

    let workerLaunchUrl = blobUrl;
    if (tier.wasmPassMode === 'hash' && tier.wasmPath) {
      const absWasmUrl = new URL(tier.wasmPath, window.location.origin).href;
      // Pass ONLY the encoded absolute WASM URL in hash (no ",worker" pthread flag)
      // so stockfish-17.1-lite-single boots as a main single-threaded UCI worker via Blob URL.
      workerLaunchUrl = `${blobUrl}#${encodeURIComponent(absWasmUrl)}`;
    }

    worker = new Worker(workerLaunchUrl);
  } catch (blobErr) {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = null;
    }
    // Secondary fallback: try direct same-origin Worker URL if Blob URL creation was blocked
    try {
      const directUrl = new URL(tier.scriptPath, window.location.origin).href;
      worker = new Worker(directUrl);
    } catch {
      throw blobErr;
    }
  }

  const activeWorker = worker;
  const activeBlobUrl = blobUrl;

  return new Promise<VerifiedStockfishWorkerHandle>((resolve, reject) => {
    let settled = false;
    let engineId = tier.name;
    let maxThreads = 1;
    let maxHash = 32;
    let effectiveHashMb = 16;
    let receivedUciOk = false;
    const supportedOptions = new Set<string>();

    const cleanupFailure = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(initTimer);
      try {
        activeWorker.terminate();
      } catch {
        // ignore
      }
      if (activeBlobUrl) {
        URL.revokeObjectURL(activeBlobUrl);
      }
      reject(err instanceof Error ? err : new Error(String(err || 'Worker init failed')));
    };

    const initTimer = setTimeout(() => {
      cleanupFailure(new Error(`Timeout waiting for uciok/readyok from ${tier.name}`));
    }, WORKER_INIT_TIMEOUT_MS);

    const onMessage = (e: MessageEvent) => {
      const rawData = typeof e.data === 'string' ? e.data : String(e.data || '');
      const lines = rawData.split(/\r?\n/);

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        if (!settled) {
          if (line.startsWith('id name ')) {
            engineId = line.slice('id name '.length).trim() || engineId;
          } else if (line.startsWith('option name ')) {
            const optNameMatch = line.match(/^option\s+name\s+(.+?)\s+type\s+/i);
            if (optNameMatch) {
              supportedOptions.add(optNameMatch[1].trim().toLowerCase());
            }
            if (line.startsWith('option name Threads ')) {
              const m = line.match(/\bmax\s+(\d+)/);
              if (m) maxThreads = parseInt(m[1], 10) || 1;
            } else if (line.startsWith('option name Hash ')) {
              const m = line.match(/\bmax\s+(\d+)/);
              if (m) maxHash = parseInt(m[1], 10) || 32;
            }
          } else if (line === 'uciok' || line.includes('uciok')) {
            receivedUciOk = true;
            // Keep per-worker hash lean (16MB) on low-memory devices/laptops to prevent RAM pressure
            const deviceMemGb =
              typeof navigator !== 'undefined' &&
              typeof (navigator as { deviceMemory?: number }).deviceMemory === 'number'
                ? (navigator as { deviceMemory?: number }).deviceMemory!
                : 8;
            const targetMaxHash = deviceMemGb <= 4 ? 16 : 32;
            effectiveHashMb = Math.max(16, Math.min(targetMaxHash, maxHash));
            const rawCmds = buildStockfishAnalysisOptionCommands({
              maxThreads,
              effectiveHashMb,
              multiPv: initialMultiPv,
            });
            const initCmds = filterSupportedUciCommands(rawCmds, supportedOptions);
            for (const cmd of initCmds) {
              activeWorker.postMessage(cmd);
            }
            activeWorker.postMessage('isready');
          } else if (
            receivedUciOk &&
            (line === 'readyok' || line.includes('readyok'))
          ) {
            settled = true;
            clearTimeout(initTimer);
            resolve({
              worker: activeWorker,
              blobUrl: activeBlobUrl,
              engineId,
              maxHashMb: maxHash,
              effectiveHashMb,
              usingWasm: tier.usingWasm,
              supportedOptions,
            });
            continue;
          }
        } else {
          onMessageForward(line);
        }
      }
    };

    activeWorker.addEventListener('message', onMessage);
    activeWorker.addEventListener('error', (err) => {
      if (!settled) {
        cleanupFailure(err.message || `Worker runtime error on ${tier.name}`);
      }
    });

    activeWorker.postMessage('uci');
  });
}

async function spawnVerifiedStockfishWorker(
  initialMultiPv: number,
  onMessageForward: (line: string) => void
): Promise<VerifiedStockfishWorkerHandle> {
  const wasmOk = isWasmSupported();
  const tiers: WorkerTierConfig[] = [];

  if (wasmOk) {
    // Tier 1: Stockfish 17.1 Lite Single-Threaded NNUE WASM (zero COOP/COEP, zero SharedArrayBuffer)
    tiers.push({
      name: 'Stockfish 17.1 Lite NNUE',
      scriptPath: '/stockfish/stockfish-17.1-lite-single.js',
      wasmPath: '/stockfish/stockfish-17.1-lite-single.wasm',
      wasmPassMode: 'hash',
      usingWasm: true,
    });
    // Tier 2: Legacy single-threaded Stockfish WASM fallback
    tiers.push({
      name: 'Stockfish WASM',
      scriptPath: '/stockfish/stockfish.wasm.js',
      wasmPath: '/stockfish/stockfish.wasm',
      wasmPassMode: 'locateFile',
      usingWasm: true,
    });
  }

  // Tier 3: Pure single-threaded Stockfish JS fallback (no WebAssembly needed)
  tiers.push({
    name: 'Stockfish JS',
    scriptPath: '/stockfish/stockfish.js',
    wasmPassMode: 'none',
    usingWasm: false,
  });

  let lastError: unknown = new Error('No Stockfish worker tiers available');
  for (const tier of tiers) {
    try {
      return await tryBootSingleStockfishTier(tier, initialMultiPv, onMessageForward);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError;
}

/**
 * Converts a UCI PV array into readable SAN moves starting from `fen` (up to `maxPlies`).
 */
export function uciPvToSanSequence(
  fen: string,
  pvUci: string[],
  maxPlies: number = 6
): { firstSan: string; pvSan: string[] } {
  const chess = new Chess();
  try {
    chess.load(fen);
  } catch {
    return { firstSan: pvUci[0] || '', pvSan: pvUci.slice(0, maxPlies) };
  }

  const pvSan: string[] = [];
  for (let i = 0; i < Math.min(pvUci.length, maxPlies); i++) {
    const uci = pvUci[i];
    if (!uci || uci.length < 4) break;
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length >= 5 ? uci[4] : undefined;
    try {
      const m = chess.move({ from, to, promotion });
      if (!m) break;
      pvSan.push(m.san);
    } catch {
      break;
    }
  }

  return {
    firstSan: pvSan[0] || pvUci[0] || '',
    pvSan,
  };
}

/**
 * Formats an evaluation from White's perspective into standard chess notation (`+0.6`, `-1.2`, `#3`, `-#2`).
 */
export function formatEvalText(
  cpWhite?: number | null,
  mateWhite?: number | null
): string {
  return formatWhiteEvalLabel(cpWhite, mateWhite);
}

/**
 * Local Stockfish WASM Engine Wrapper for Batch & Single-Game Analysis (`MultiPV=1`, `Threads=1`,
 * `Hash=min(32MB, maxHash)`, `ucinewgame` at game start).
 * - Boots modern single-threaded Stockfish 17.1 Lite NNUE WASM via Same-Origin Blob URL Worker
 *   (zero COOP/COEP or SharedArrayBuffer headers required).
 * - Enforces strictly sequential evaluation per worker with incrementing `requestId` + `stop` + `isready`
 *   so stale `info` lines from ply N-1 can NEVER leak into ply N.
 * - Captures final highest-depth exact `info depth ... score cp/mate ... pv ...` line until `bestmove`,
 *   with a per-ply safety timeout (>4s) so searches never stall indefinitely.
 * - Tracks honest verified backend status (`stockfish` only after `uciok` + `readyok`, else `fallback`).
 */
export class StockfishWasmService {
  private worker: Worker | null = null;
  private activeBlobUrl: string | null = null;
  private isReady = false;
  private initPromise: Promise<void> | null = null;
  private evalChain: Promise<unknown> = Promise.resolve();
  private activeRequestId = 0;
  private isSearching = false;
  private currentListener: ((line: string) => void) | null = null;
  private configuredMultiPv = 1;
  private engineId = 'Stockfish';
  private effectiveHashMb = 16;
  private maxHashMb = 32;
  private usingWasm = true;
  private backendStatus: EngineBackendStatus = 'idle';
  private verifiedUciOk = false;
  private verifiedReadyOk = false;
  private lastNps = 0;

  public getEngineInfo(): StockfishEngineInfo {
    return {
      engineId: this.engineId,
      threads: 1,
      hashMb: this.effectiveHashMb,
      maxHashMb: this.maxHashMb,
      multiPv: this.configuredMultiPv,
      usingWasm: this.usingWasm,
      backend: this.backendStatus,
      verifiedUciOk: this.verifiedUciOk,
      verifiedReadyOk: this.verifiedReadyOk,
    };
  }

  public getLastNps(): number {
    return this.lastNps;
  }

  public async init(): Promise<void> {
    if (this.isReady && (this.worker || this.backendStatus === 'fallback')) {
      return;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.backendStatus = 'initializing';
    if (globalEngineRuntimeStatus.backend === 'idle') {
      updateGlobalEngineRuntimeStatus({ backend: 'initializing', lastError: null });
    }

    this.initPromise = (async () => {
      try {
        const handle = await spawnVerifiedStockfishWorker(1, (line) => {
          if (this.currentListener) {
            this.currentListener(line);
          }
        });
        this.worker = handle.worker;
        this.activeBlobUrl = handle.blobUrl;
        this.engineId = handle.engineId;
        this.maxHashMb = handle.maxHashMb;
        this.effectiveHashMb = handle.effectiveHashMb;
        this.usingWasm = handle.usingWasm;
        this.configuredMultiPv = 1;
        this.verifiedUciOk = true;
        this.verifiedReadyOk = true;
        this.backendStatus = 'stockfish';
        this.isReady = true;

        updateGlobalEngineRuntimeStatus({
          backend: 'stockfish',
          engineId: handle.engineId,
          verifiedUciOk: true,
          verifiedReadyOk: true,
          lastError: null,
        });
      } catch (err) {
        this.worker = null;
        this.activeBlobUrl = null;
        this.usingWasm = false;
        this.verifiedUciOk = false;
        this.verifiedReadyOk = false;
        this.backendStatus = 'fallback';
        this.engineId = 'Fallback Engine';
        this.isReady = true;

        updateGlobalEngineRuntimeStatus({
          backend: 'fallback',
          engineId: 'Fallback Engine',
          verifiedUciOk: false,
          verifiedReadyOk: false,
          lastDepth: null,
          lastError: err instanceof Error ? err.message : String(err || 'Engine init failed'),
        });
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Sends `stop` + `ucinewgame` + `isready` before starting a fresh game analysis
   * so each game begins with a clean transposition table state.
   */
  public async newGame(): Promise<void> {
    const run = async (): Promise<void> => {
      await this.init();
      const w = this.worker;
      if (!w || this.backendStatus !== 'stockfish') return;

      const reqId = ++this.activeRequestId;
      return new Promise((resolve) => {
        const safetyTimer = setTimeout(() => {
          if (reqId === this.activeRequestId) {
            this.currentListener = null;
            this.isSearching = false;
            resolve();
          }
        }, 3000);

        this.currentListener = (line: string) => {
          if (reqId !== this.activeRequestId) return;
          if (line === 'readyok' || line.includes('readyok')) {
            clearTimeout(safetyTimer);
            this.currentListener = null;
            this.isSearching = false;
            resolve();
          }
        };

        if (this.isSearching) {
          w.postMessage('stop');
          this.isSearching = false;
        }
        w.postMessage('ucinewgame');
        w.postMessage('isready');
      });
    };

    const next = this.evalChain.then(run, run);
    this.evalChain = next.catch(() => undefined);
    return next;
  }

  /**
   * Strictly sequential single-FEN Stockfish evaluation at requested depth (default 14).
   * - Enforces incrementing `requestId` + `stop` + `isready` barrier before `position fen` + `go depth`.
   * - Captures the final highest-depth exact `info depth ... score cp/mate ... pv ...` before `bestmove`.
   * - Applies a per-ply safety timeout ONLY if search exceeds 4.5s (`>4s`), issuing `stop` to collect
   *   the deepest exact evaluation already computed.
   * - Returns scores unconditionally normalized to White's perspective via `fen.split(' ')[1]`.
   */
  public async evaluateFen(
    fen: string,
    depth: number = 14,
    multiPv: number = 1,
    onNpsUpdate?: (nps: number) => void,
    timeoutMs: number = PER_PLY_SAFETY_TIMEOUT_MS
  ): Promise<StockfishMultiPvResult> {
    const runEval = async (): Promise<StockfishMultiPvResult> => {
      await this.init();

      const legalMovesUci = getLegalMovesUciSet(fen);

      // Guard terminal positions cleanly without invoking Stockfish search
      if (legalMovesUci.size === 0) {
        try {
          const chess = new Chess(fen);
          if (chess.isCheckmate()) {
            const matedTurn = chess.turn();
            return {
              bestMoveUci: '',
              cp: matedTurn === 'w' ? -10000 : 10000,
              mate: matedTurn === 'w' ? -1 : 1,
              pvLineUci: [],
              alternativeGoodMovesUci: [],
              reachedDepth: depth,
            };
          }
        } catch {
          // invalid FEN
        }
        return {
          bestMoveUci: '',
          cp: 0,
          pvLineUci: [],
          alternativeGoodMovesUci: [],
          reachedDepth: depth,
        };
      }

      const w = this.worker;
      if (!w || this.backendStatus !== 'stockfish') {
        return evaluateFallbackFen(fen);
      }

      // Never request more PVs than legal moves available in the position
      const desiredMultiPv = Math.max(1, Math.min(3, multiPv, legalMovesUci.size));
      const clampedDepth = Math.max(8, Math.min(24, Math.round(depth)));
      const effectiveTimeoutMs = Math.max(1200, Math.min(8000, Math.round(timeoutMs)));
      const reqId = ++this.activeRequestId;

      return new Promise((resolve) => {
        let resolved = false;
        let safetyTimer: ReturnType<typeof setTimeout> | null = null;
        let hardResolveTimer: ReturnType<typeof setTimeout> | null = null;

        const pvMap = new Map<
          number,
          { cp?: number; mate?: number; pv: string[]; depth: number }
        >();

        const clearTimers = () => {
          if (safetyTimer) {
            clearTimeout(safetyTimer);
            safetyTimer = null;
          }
          if (hardResolveTimer) {
            clearTimeout(hardResolveTimer);
            hardResolveTimer = null;
          }
        };

        const finalize = (rawBestFromEngine: string) => {
          if (resolved) return;
          resolved = true;
          clearTimers();
          this.isSearching = false;
          if (reqId === this.activeRequestId) {
            this.currentListener = null;
          }

          const bestMoveUci = legalMovesUci.has(rawBestFromEngine)
            ? rawBestFromEngine
            : '';
          const pv1 = pvMap.get(1);
          const pv2Raw = pvMap.get(2);
          const pv3 = pvMap.get(3);

          const bestCpWhite = pv1?.cp;
          const alternativeGoodMovesUci: string[] = [];
          const resolvedBest = bestMoveUci || pv1?.pv[0] || '';
          if (resolvedBest) alternativeGoodMovesUci.push(resolvedBest);

          // Ensure PV2 represents an actual valid, legal, distinct second move from PV1
          const pv2 =
            legalMovesUci.size > 1 &&
            pv2Raw &&
            pv2Raw.pv[0] &&
            pv2Raw.pv[0] !== resolvedBest &&
            legalMovesUci.has(pv2Raw.pv[0]) &&
            (pv2Raw.cp !== undefined || pv2Raw.mate !== undefined)
              ? pv2Raw
              : undefined;

          for (const candidate of [pv2, pv3]) {
            if (
              candidate &&
              candidate.pv[0] &&
              candidate.pv[0] !== resolvedBest &&
              bestCpWhite !== undefined &&
              candidate.cp !== undefined &&
              Math.abs(bestCpWhite - candidate.cp) <= 35
            ) {
              if (!alternativeGoodMovesUci.includes(candidate.pv[0])) {
                alternativeGoodMovesUci.push(candidate.pv[0]);
              }
            }
          }

          const reachedDepth = pv1?.depth || clampedDepth;
          updateGlobalEngineRuntimeStatus({ lastDepth: clampedDepth });

          resolve({
            bestMoveUci: resolvedBest,
            cp: pv1?.cp,
            mate: pv1?.mate,
            pvLineUci: pv1?.pv || (resolvedBest ? [resolvedBest] : []),
            secondBestCp: pv2?.cp,
            secondBestMate: pv2?.mate,
            secondBestMoveUci: pv2?.pv[0],
            alternativeGoodMovesUci,
            reachedDepth,
            isFallback: false,
          });
        };

        // Strict UCI readyok barrier guarantees zero leftover info/bestmove lines from ply N-1
        let awaitingReadyBarrier = true;

        this.currentListener = (line: string) => {
          if (reqId !== this.activeRequestId || resolved) {
            return;
          }

          if (awaitingReadyBarrier) {
            if (line === 'readyok' || line.includes('readyok')) {
              awaitingReadyBarrier = false;
              this.isSearching = true;
              w.postMessage(`position fen ${fen}`);
              w.postMessage(`go depth ${clampedDepth}`);

              // Safety guard so a complex ply never stalls low-spec hardware
              safetyTimer = setTimeout(() => {
                if (resolved || reqId !== this.activeRequestId) return;
                w.postMessage('stop');
                hardResolveTimer = setTimeout(() => {
                  if (!resolved && reqId === this.activeRequestId) {
                    finalize('');
                  }
                }, POST_STOP_HARD_RESOLVE_MS);
              }, effectiveTimeoutMs);
            }
            return;
          }

          if (line.startsWith('info ')) {
            const npsMatch = line.match(/\bnps\s+(\d+)/);
            if (npsMatch) {
              const npsVal = parseInt(npsMatch[1], 10);
              if (Number.isFinite(npsVal) && npsVal > 0) {
                this.lastNps = npsVal;
                if (onNpsUpdate) onNpsUpdate(npsVal);
              }
            }

            const parsed = parseUciMultiPvInfoLine(line, fen, legalMovesUci);
            if (!parsed) return;

            const prevEntry = pvMap.get(parsed.multipv);
            if (prevEntry && parsed.depth > 0 && parsed.depth < prevEntry.depth) {
              return;
            }

            pvMap.set(parsed.multipv, {
              cp: parsed.cpWhite,
              mate: parsed.mateWhite,
              pv: parsed.pvUci,
              depth: parsed.depth,
            });
          } else if (line.startsWith('bestmove ')) {
            const tokens = line.trim().split(/\s+/);
            const rawBest = tokens[1] && tokens[1] !== '(none)' ? tokens[1] : '';
            finalize(rawBest);
          }
        };

        if (this.isSearching) {
          w.postMessage('stop');
          this.isSearching = false;
        }
        if (desiredMultiPv !== this.configuredMultiPv) {
          w.postMessage(`setoption name MultiPV value ${desiredMultiPv}`);
          this.configuredMultiPv = desiredMultiPv;
        }
        w.postMessage('isready');
      });
    };

    const nextPromise = this.evalChain.then(runEval, runEval);
    this.evalChain = nextPromise.catch(() => undefined);
    return nextPromise;
  }

  /**
   * Analyzes a full game locally in Stockfish WASM ply-by-ply using `MultiPV=1`,
   * `Threads=1`, `Hash=min(32MB, maxHash)`, and `ucinewgame` at game start.
   * Each unique non-terminal position is evaluated once and reused for the next ply.
   */
  public async analyzeGamePgnLocally(params: {
    pgn?: string;
    movesSpaceSeparated?: string;
    depth: number;
    checkPaused: () => Promise<void>;
    isCancelled?: () => boolean;
    onPlyProgress?: (ply: number, totalPlies: number) => void;
    onNpsUpdate?: (nps: number) => void;
    positionCache?: PositionCacheAdapter;
    usePositionCache?: boolean;
    onCacheHit?: () => void;
    onCacheMiss?: () => void;
  }): Promise<RawPlyEvaluation[]> {
    await this.init();
    await this.newGame();

    const chess = new Chess();
    const plyMeta: Array<{
      ply: number;
      color: 'white' | 'black';
      san: string;
      uci: string;
      wasCapture: boolean;
      legalMoveCountBefore: number;
      fenBefore: string;
      fenAfter: string;
    }> = [];

    if (params.movesSpaceSeparated) {
      const tokens = params.movesSpaceSeparated.trim().split(/\s+/).filter(Boolean);
      for (let i = 0; i < tokens.length; i++) {
        const fenBefore = chess.fen();
        const legalCount = chess.moves().length;
        const m = chess.move(tokens[i]);
        if (!m) break;
        plyMeta.push({
          ply: i + 1,
          color: m.color === 'w' ? 'white' : 'black',
          san: m.san,
          uci: `${m.from}${m.to}${m.promotion || ''}`,
          wasCapture: Boolean(m.captured),
          legalMoveCountBefore: legalCount,
          fenBefore,
          fenAfter: chess.fen(),
        });
      }
    } else if (params.pgn) {
      const pgnChess = new Chess();
      pgnChess.loadPgn(params.pgn.replace(/\}\s*\{/g, ' '));
      const hist = pgnChess.history();
      for (let i = 0; i < hist.length; i++) {
        const fenBefore = chess.fen();
        const legalCount = chess.moves().length;
        const m = chess.move(hist[i]);
        if (!m) break;
        plyMeta.push({
          ply: i + 1,
          color: m.color === 'w' ? 'white' : 'black',
          san: m.san,
          uci: `${m.from}${m.to}${m.promotion || ''}`,
          wasCapture: Boolean(m.captured),
          legalMoveCountBefore: legalCount,
          fenBefore,
          fenAfter: chess.fen(),
        });
      }
    }

    const total = plyMeta.length;
    const plyEvals: RawPlyEvaluation[] = [];
    const info = this.getEngineInfo();
    const versionedEngineKey = `${CURRENT_ENGINE_VERSION}_${info.engineId}`;

    const evalWithOptionalCache = async (
      fen: string,
      evalDepth: number,
      multiPv: number = 1,
      timeoutMs: number = PER_PLY_SAFETY_TIMEOUT_MS
    ): Promise<StockfishMultiPvResult> => {
      if (
        params.usePositionCache &&
        params.positionCache &&
        info.backend === 'stockfish'
      ) {
        const key = params.positionCache.buildKey({
          fen,
          depth: evalDepth,
          engineVersion: versionedEngineKey,
          threads: info.threads,
          hashMb: info.hashMb,
          multiPv,
        });
        const cached = await params.positionCache.get(key);
        if (cached) {
          params.onCacheHit?.();
          return cached;
        }
        params.onCacheMiss?.();
        const fresh = await this.evaluateFen(
          fen,
          evalDepth,
          multiPv,
          params.onNpsUpdate,
          timeoutMs
        );
        if (!fresh.isFallback) {
          await params.positionCache.set(key, fresh);
        }
        return fresh;
      }
      return this.evaluateFen(fen, evalDepth, multiPv, params.onNpsUpdate, timeoutMs);
    };

    // PASS 1: Fast single-line (MultiPV=1) sequential scan across the game
    // Evaluate initial position once with MultiPV=1 (used for ply 1 bestMoveUci)
    let prevPosResult = await evalWithOptionalCache(
      plyMeta[0]?.fenBefore || new Chess().fen(),
      Math.min(params.depth, 12),
      1
    );

    for (let i = 0; i < total; i++) {
      await params.checkPaused();
      if (params.isCancelled?.()) {
        break;
      }
      if (params.onPlyProgress) {
        params.onPlyProgress(i + 1, total);
      }

      const fenAfter = plyMeta[i].fenAfter;
      const tempCheck = new Chess(fenAfter);
      if (tempCheck.isGameOver()) {
        if (tempCheck.isCheckmate()) {
          const matedTurn = tempCheck.turn(); // 'w' or 'b'
          plyEvals.push({
            cp: matedTurn === 'w' ? -10000 : 10000,
            mate: matedTurn === 'w' ? -1 : 1,
            bestMoveUci: prevPosResult.bestMoveUci,
            variationUci: prevPosResult.pvLineUci,
            secondBestCp: prevPosResult.secondBestCp,
            secondBestMate: prevPosResult.secondBestMate,
            secondBestMoveUci: prevPosResult.secondBestMoveUci,
            alternativeGoodMovesUci: prevPosResult.alternativeGoodMovesUci,
          });
        } else {
          plyEvals.push({
            cp: 0,
            bestMoveUci: prevPosResult.bestMoveUci,
            variationUci: prevPosResult.pvLineUci,
          });
        }
        continue;
      }

      const evalAfter = await evalWithOptionalCache(fenAfter, params.depth, 1);

      plyEvals.push({
        cp: evalAfter.cp,
        mate: evalAfter.mate,
        bestMoveUci: prevPosResult.bestMoveUci,
        variationUci: prevPosResult.pvLineUci?.slice(0, 6),
        replyVariationUci: evalAfter.pvLineUci?.slice(0, 6),
        secondBestCp: prevPosResult.secondBestCp,
        secondBestMate: prevPosResult.secondBestMate,
        secondBestMoveUci: prevPosResult.secondBestMoveUci,
        alternativeGoodMovesUci: prevPosResult.alternativeGoodMovesUci,
      });

      // Reuse after-move evaluation as before-move evaluation for ply i+1
      prevPosResult = evalAfter;
    }

    // PASS 2: Fast selective MultiPV=2 check ONLY on non-book, non-forced, non-trivial-recapture
    // moves already identified as 'Best' in Pass 1 (keeps analysis fast on low-spec laptops)
    if (!params.isCancelled?.() && info.backend === 'stockfish' && plyEvals.length === total && total > 0) {
      const bookPlies = classifyBookPliesByPrefix(
        plyMeta.map((m) => m.san),
        { fensAfter: plyMeta.map((m) => m.fenAfter), maxPositionPly: 14 }
      );

      let prevWhiteCp: number | null = LILA_INITIAL_WHITE_CP;
      let prevWhiteMate: number | null = null;
      let prevWhiteWin = LILA_INITIAL_WHITE_WIN_PERCENT;

      const priorityCheckCandidates: number[] = [];
      const candidateIndices: number[] = [];

      for (let i = 0; i < total; i++) {
        const meta = plyMeta[i];
        const ev = plyEvals[i];

        let afterWhiteCp: number | null = prevWhiteCp;
        let afterWhiteMate: number | null = prevWhiteMate;
        if (ev.mate !== undefined && ev.mate !== null) {
          afterWhiteMate = ev.mate;
          afterWhiteCp = ev.mate > 0 ? 10000 : -10000;
        } else if (ev.cp !== undefined && ev.cp !== null) {
          afterWhiteCp = ev.cp;
          afterWhiteMate = null;
        }

        const afterWhiteWin = cpToWinPercentage(afterWhiteCp ?? 0, afterWhiteMate);
        const moverWinBefore = meta.color === 'white' ? prevWhiteWin : 100 - prevWhiteWin;
        const moverWinAfter = meta.color === 'white' ? afterWhiteWin : 100 - afterWhiteWin;
        const winLoss = Math.max(0, moverWinBefore - moverWinAfter);

        const isForced = meta.legalMoveCountBefore === 1;
        const isTheory = isValidOpeningBookMove(bookPlies[i] === true, meta.ply, winLoss);

        const moverSign = meta.color === 'white' ? 1 : -1;
        const moverMateBefore =
          prevWhiteMate !== null && prevWhiteMate !== 0 ? prevWhiteMate * moverSign : null;
        const moverMateAfter =
          afterWhiteMate !== null && afterWhiteMate !== 0 ? afterWhiteMate * moverSign : null;

        const pass1Class = classifyMoveByWinLoss(moverWinBefore, moverWinAfter, {
          isForced,
          isTheory,
          playedUci: meta.uci,
          bestMoveUci: ev.bestMoveUci,
          moverMateBefore,
          moverMateAfter,
        });

        const hasSecondBestAlready =
          ev.secondBestCp !== undefined || ev.secondBestMate !== undefined;

        if (!hasSecondBestAlready) {
          const prevMeta = i > 0 ? plyMeta[i - 1] : null;
          if (
            isGreatMovePass2Candidate({
              pass1Classification: pass1Class,
              isTheory,
              isForced,
              legalMoveCountBefore: meta.legalMoveCountBefore,
              fenBefore: meta.fenBefore,
              playedUci: meta.uci,
              prevMoveUci: prevMeta?.uci ?? null,
              prevMoveWasCapture: prevMeta?.wasCapture,
            })
          ) {
            // Prioritize non-trivial check escapes (e.g. 25... Kg8 vs Ke8) so late-game
            // only-sound check escapes are never cut off by the Pass-2 candidate budget
            let isCheckEscape = false;
            try {
              isCheckEscape = new Chess(meta.fenBefore).inCheck();
            } catch {
              isCheckEscape = false;
            }
            if (isCheckEscape) {
              priorityCheckCandidates.push(i);
            } else {
              candidateIndices.push(i);
            }
          }
        }

        prevWhiteCp = afterWhiteCp;
        prevWhiteMate = afterWhiteMate;
        prevWhiteWin = afterWhiteWin;
      }

      // Run fast MultiPV=2 at a lightweight capped depth strictly on qualifying Best candidates
      const pass2Depth = resolvePass2MultiPvDepth(params.depth);
      const boundedCandidates = [
        ...priorityCheckCandidates,
        ...candidateIndices,
      ].slice(0, PASS2_MAX_CANDIDATES_PER_GAME);

      for (const idx of boundedCandidates) {
        await params.checkPaused();
        if (params.isCancelled?.()) {
          break;
        }
        const meta = plyMeta[idx];
        const mpv2 = await evalWithOptionalCache(
          meta.fenBefore,
          pass2Depth,
          2,
          PASS2_MULTIPV_TIMEOUT_MS
        );
        const hasValidDistinctPv2 =
          Boolean(mpv2.secondBestMoveUci) &&
          mpv2.secondBestMoveUci !== mpv2.bestMoveUci &&
          (mpv2.secondBestCp !== undefined || mpv2.secondBestMate !== undefined);

        if (!mpv2.isFallback && hasValidDistinctPv2) {
          plyEvals[idx] = {
            ...plyEvals[idx],
            bestEvalCp: mpv2.cp,
            bestEvalMate: mpv2.mate,
            secondBestCp: mpv2.secondBestCp,
            secondBestMate: mpv2.secondBestMate,
            secondBestMoveUci: mpv2.secondBestMoveUci,
            alternativeGoodMovesUci:
              mpv2.alternativeGoodMovesUci.length > 0
                ? mpv2.alternativeGoodMovesUci
                : plyEvals[idx].alternativeGoodMovesUci,
          };
        }
      }
    }

    return plyEvals;
  }

  public terminate(): void {
    this.activeRequestId++;
    this.currentListener = null;
    this.isSearching = false;
    this.initPromise = null;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isReady = false;
      this.configuredMultiPv = 1;
    }
    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }
  }
}

/**
 * Dedicated Stockfish Worker for Interactive Explorer / Analysis Board Mode (`MultiPV=3`).
 * - Lazy Initialization: Created ONLY when Explorer mode is entered, using the same Blob URL
 *   Stockfish 17.1 Lite NNUE loader.
 * - Immediate Termination: `terminate()` is called immediately upon exiting Explorer mode to free mobile RAM.
 * - Instant Cancellation: Sends `stop` + `isready` barrier before starting a new search if position changes mid-search.
 */
export class ExplorerStockfishService {
  private readonly multiPv: number;
  private worker: Worker | null = null;
  private activeBlobUrl: string | null = null;
  private isReady = false;
  private initPromise: Promise<void> | null = null;
  private backendStatus: EngineBackendStatus = 'idle';
  private isSearching = false;
  private activeRequestId = 0;
  private pendingReadyOkCount = 0;
  private currentListener: ((line: string) => void) | null = null;
  private pendingResolve: ((lines: ExplorerCandidateLine[]) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private workerErrorListener: ((err: ErrorEvent) => void) | null = null;
  private lastAnalyzedFen: string | null = null;
  /** Set by `terminate()` while an init is in flight; consumed on completion unless a new caller re-requested the engine. */
  private disposeAfterInit = false;
  private readyBarrierTimer: ReturnType<typeof setInterval> | null = null;
  private searchTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private postStopResolveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(multiPv: number = 3) {
    this.multiPv = Math.max(1, Math.min(3, Math.round(multiPv)));
  }

  private clearReadyBarrierTimer(): void {
    if (this.readyBarrierTimer !== null) {
      clearInterval(this.readyBarrierTimer);
      this.readyBarrierTimer = null;
    }
  }

  private clearSearchTimers(): void {
    if (this.searchTimeoutTimer !== null) {
      clearTimeout(this.searchTimeoutTimer);
      this.searchTimeoutTimer = null;
    }
    if (this.postStopResolveTimer !== null) {
      clearTimeout(this.postStopResolveTimer);
      this.postStopResolveTimer = null;
    }
  }

  private disposeWorkerResources(): void {
    this.clearSearchTimers();
    if (this.worker) {
      if (this.workerErrorListener) {
        this.worker.removeEventListener('error', this.workerErrorListener);
        this.workerErrorListener = null;
      }
      this.worker.terminate();
      this.worker = null;
    }
    this.isReady = false;
    this.backendStatus = 'idle';
    this.pendingReadyOkCount = 0;
    this.isSearching = false;
    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }
  }

  private settlePendingSearch(): void {
    this.clearSearchTimers();
    this.pendingReject = null;
    if (this.pendingResolve) {
      const resolvePrev = this.pendingResolve;
      this.pendingResolve = null;
      resolvePrev([]);
    }
  }

  public async init(): Promise<void> {
    if (this.worker && this.isReady) return;
    if (this.initPromise) {
      // A caller still needs the engine: cancel any pending dispose requested by a prior terminate()
      this.disposeAfterInit = false;
      return this.initPromise;
    }

    this.backendStatus = 'initializing';
    this.disposeAfterInit = false;
    let initTask: Promise<void> | null = null;
    initTask = (async () => {
      try {
        const handle = await spawnVerifiedStockfishWorker(this.multiPv, (line) => {
          if (line === 'readyok' || line.includes('readyok')) {
            this.pendingReadyOkCount = Math.max(0, this.pendingReadyOkCount - 1);
          }
          if (this.currentListener) {
            this.currentListener(line);
          }
        });

        if (this.disposeAfterInit) {
          // terminate() was called (e.g. Explorer unmounted) while this worker was still booting:
          // never leak it and never let it replace a newer engine.
          this.disposeAfterInit = false;
          handle.worker.terminate();
          if (handle.blobUrl) {
            URL.revokeObjectURL(handle.blobUrl);
          }
          this.backendStatus = 'idle';
          return;
        }

        this.worker = handle.worker;
        this.activeBlobUrl = handle.blobUrl;
        this.pendingReadyOkCount = 0;
        this.isReady = true;
        this.backendStatus = 'stockfish';

        const onRuntimeError = (err: ErrorEvent) => {
          const msg = err?.message || 'Explorer Stockfish worker runtime error';
          this.activeRequestId++;
          this.clearReadyBarrierTimer();
          const rejectPending = this.pendingReject;
          this.pendingResolve = null;
          this.pendingReject = null;
          this.currentListener = null;
          this.disposeWorkerResources();
          updateGlobalEngineRuntimeStatus({
            backend: 'idle',
            lastError: msg,
          });
          rejectPending?.(new Error(msg));
        };
        this.workerErrorListener = onRuntimeError;
        this.worker.addEventListener('error', onRuntimeError);

        updateGlobalEngineRuntimeStatus({
          backend: 'stockfish',
          engineId: handle.engineId,
          verifiedUciOk: true,
          verifiedReadyOk: true,
          lastError: null,
        });
      } catch (err) {
        this.worker = null;
        this.activeBlobUrl = null;
        this.isReady = false;
        this.backendStatus = 'fallback';

        updateGlobalEngineRuntimeStatus({
          backend: 'fallback',
          engineId: 'Fallback Engine',
          verifiedUciOk: false,
          verifiedReadyOk: false,
          lastDepth: null,
          lastError: err instanceof Error ? err.message : String(err || 'Explorer engine init failed'),
        });
      } finally {
        if (this.initPromise === initTask) {
          this.initPromise = null;
        }
      }
    })();
    this.initPromise = initTask;

    return initTask;
  }

  /**
   * Analyzes `fen` with `MultiPV=3`, streaming intermediate updates via `onPartialUpdate`.
   * Prevents stale engine output via:
   * 1. Monotonic `activeRequestId` incremented on every new position/stop.
   * 2. Strict `stop` -> `isready` -> `readyok` UCI barrier so leftover `info` & `bestmove`
   *    messages from the previous search are completely drained and ignored.
   * 3. Legal-move PV validation and `upperbound`/`lowerbound` rejection.
   */
  public async analyzePositionMultiPv3(
    fen: string,
    depth: number = 16,
    onPartialUpdate?: (lines: ExplorerCandidateLine[], currentDepth: number) => void,
    options?: { clearHash?: boolean; maxTimeMs?: number }
  ): Promise<ExplorerCandidateLine[]> {
    const requestId = ++this.activeRequestId;
    this.settlePendingSearch();
    this.currentListener = null;

    await this.init();
    if (requestId !== this.activeRequestId) {
      return [];
    }

    const w = this.worker;
    if (!w || this.backendStatus !== 'stockfish') {
      const fb = evaluateFallbackFen(fen);
      if (!fb.bestMoveUci) return [];
      const { firstSan, pvSan } = uciPvToSanSequence(fen, fb.pvLineUci, 2);
      const line: ExplorerCandidateLine = {
        multipv: 1,
        uci: fb.bestMoveUci,
        san: firstSan,
        evalText: formatEvalText(fb.cp ?? null, fb.mate ?? null),
        cp: fb.cp ?? null,
        mate: fb.mate ?? null,
        pvUci: fb.pvLineUci,
        pvSan,
      };
      onPartialUpdate?.([line], 1);
      return [line];
    }

    const legalMovesUci = getLegalMovesUciSet(fen);
    if (legalMovesUci.size === 0) {
      if (this.isSearching) {
        w.postMessage('stop');
        this.isSearching = false;
      }
      return [];
    }

    const clampedDepth = Math.max(10, Math.min(20, depth));
    const maxTimeMs =
      typeof options?.maxTimeMs === 'number' && Number.isFinite(options.maxTimeMs)
        ? Math.max(500, Math.min(30000, Math.round(options.maxTimeMs)))
        : null;
    const shouldClearHash =
      Boolean(options?.clearHash) ||
      (this.lastAnalyzedFen !== null &&
        fen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w') &&
        this.lastAnalyzedFen !== fen);
    this.lastAnalyzedFen = fen;

    return new Promise((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;

      const pvMap = new Map<
        number,
        { cp?: number; mate?: number; pvUci: string[]; depth: number }
      >();

      const buildCandidateLines = (): ExplorerCandidateLine[] => {
        const items: ExplorerCandidateLine[] = [];
        for (const rank of ([1, 2, 3] as const).slice(0, this.multiPv)) {
          const entry = pvMap.get(rank);
          if (!entry || !entry.pvUci || entry.pvUci.length === 0) continue;
          const firstUci = entry.pvUci[0];
          if (!firstUci || firstUci.length < 4) continue;
          if (!legalMovesUci.has(firstUci)) continue;
          if (items.some((existing) => existing.uci === firstUci)) continue;

          const { firstSan, pvSan } = uciPvToSanSequence(fen, entry.pvUci, 6);
          items.push({
            multipv: (items.length + 1) as 1 | 2 | 3,
            uci: firstUci,
            san: firstSan,
            evalText: formatEvalText(entry.cp ?? null, entry.mate ?? null),
            cp: entry.cp ?? null,
            mate: entry.mate ?? null,
            pvUci: entry.pvUci.slice(0, 6),
            pvSan,
          });
        }
        return items;
      };

      const finishCurrentSearch = () => {
        if (requestId !== this.activeRequestId) return;
        this.clearSearchTimers();
        this.isSearching = false;
        this.currentListener = null;
        this.pendingResolve = null;
        this.pendingReject = null;
        const lines = buildCandidateLines();
        if (lines.length === 0 && legalMovesUci.size > 0) {
          reject(new Error('Explorer engine returned empty candidate lines'));
        } else {
          resolve(lines);
        }
      };

      // Strict UCI barrier: ignore ALL info/bestmove until readyok confirms prior search stopped
      let awaitingReadyBarrier = true;
      this.clearReadyBarrierTimer();
      this.clearSearchTimers();
      let barrierWatchdogTicks = 0;
      this.readyBarrierTimer = setInterval(() => {
        if (requestId !== this.activeRequestId || !awaitingReadyBarrier) {
          this.clearReadyBarrierTimer();
          return;
        }
        barrierWatchdogTicks++;
        if (barrierWatchdogTicks >= 4) {
          // Engine never answered `isready` (hung worker): drop it so the next request boots a fresh one
          this.clearReadyBarrierTimer();
          this.clearSearchTimers();
          this.pendingResolve = null;
          this.pendingReject = null;
          this.currentListener = null;
          this.disposeWorkerResources();
          reject(new Error('Explorer engine timed out waiting for readyok'));
          return;
        }
      }, 2500);

      this.currentListener = (line: string) => {
        if (requestId !== this.activeRequestId) {
          return;
        }

        if (awaitingReadyBarrier) {
          if ((line === 'readyok' || line.includes('readyok')) && this.pendingReadyOkCount === 0) {
            awaitingReadyBarrier = false;
            this.clearReadyBarrierTimer();
            this.isSearching = true;
            w.postMessage(`setoption name MultiPV value ${this.multiPv}`);
            w.postMessage(`position fen ${fen}`);
            w.postMessage(`go depth ${clampedDepth}`);

            if (maxTimeMs !== null) {
              this.searchTimeoutTimer = setTimeout(() => {
                if (requestId !== this.activeRequestId || !this.isSearching) return;
                w.postMessage('stop');
                this.postStopResolveTimer = setTimeout(() => {
                  if (requestId === this.activeRequestId && this.isSearching) {
                    finishCurrentSearch();
                  }
                }, POST_STOP_HARD_RESOLVE_MS);
              }, maxTimeMs);
            }
          }
          return;
        }

        if (line.startsWith('info ')) {
          const parsed = parseUciMultiPvInfoLine(line, fen, legalMovesUci);
          if (!parsed) return;

          pvMap.set(parsed.multipv, {
            cp: parsed.cpWhite,
            mate: parsed.mateWhite,
            pvUci: parsed.pvUci,
            depth: parsed.depth,
          });

          // Skip ultra-shallow noisy depths (1..5) so eval bar doesn't flash transient spikes
          const isStableDepth =
            parsed.depth >= 6 ||
            parsed.mateWhite !== undefined ||
            legalMovesUci.size === 1;

          if (onPartialUpdate && pvMap.has(1) && isStableDepth) {
            onPartialUpdate(buildCandidateLines(), parsed.depth);
          }
        } else if (line.startsWith('bestmove ')) {
          finishCurrentSearch();
        }
      };

      // Drain any prior search before launching the new position
      w.postMessage('stop');
      this.isSearching = false;
      if (shouldClearHash) {
        w.postMessage('ucinewgame');
      }
      this.pendingReadyOkCount++;
      w.postMessage('isready');
    });
  }

  public resetEngineState(): void {
    this.activeRequestId++;
    this.clearReadyBarrierTimer();
    this.settlePendingSearch();
    this.currentListener = null;
    this.lastAnalyzedFen = null;
    if (this.worker) {
      if (this.isSearching) {
        this.worker.postMessage('stop');
        this.isSearching = false;
      }
      this.worker.postMessage('ucinewgame');
    }
  }

  public stop(): void {
    this.activeRequestId++;
    this.clearReadyBarrierTimer();
    this.settlePendingSearch();
    this.currentListener = null;
    if (this.worker && this.isSearching) {
      this.worker.postMessage('stop');
      this.isSearching = false;
    }
  }

  public terminate(): void {
    this.activeRequestId++;
    this.clearReadyBarrierTimer();
    this.pendingReadyOkCount = 0;
    this.settlePendingSearch();
    this.currentListener = null;
    this.isSearching = false;
    this.lastAnalyzedFen = null;
    if (this.initPromise) {
      // Init still in flight: keep its promise (so concurrent callers share ONE worker) and dispose it
      // on completion unless a new caller asks for the engine again.
      this.disposeAfterInit = true;
    }
    if (this.worker) {
      if (this.workerErrorListener) {
        this.worker.removeEventListener('error', this.workerErrorListener);
        this.workerErrorListener = null;
      }
      this.worker.terminate();
      this.worker = null;
      this.isReady = false;
      this.backendStatus = 'idle';
    }
    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }
  }
}

export const stockfishService = new StockfishWasmService();
export const explorerStockfishService = new ExplorerStockfishService(3);
export const puzzleEvalStockfishService = new ExplorerStockfishService(1);

/**
 * Updates the global runtime status pill when verified Native ARM64 Stockfish is active.
 */
export function reportVerifiedNativeStockfishStatus(
  engineId: string = 'Stockfish ARM64',
  lastDepth: number | null = null
): void {
  updateGlobalEngineRuntimeStatus({
    backend: 'stockfish',
    engineId: engineId || 'Stockfish ARM64',
    verifiedUciOk: true,
    verifiedReadyOk: true,
    ...(lastDepth !== null ? { lastDepth } : {}),
    lastError: null,
  });
}

/**
 * Triggers a lightweight, idempotent verification of the real Stockfish engine
 * (Native ARM64 `libstockfish.so` on supported Android devices, or WASM Worker fallback)
 * so Engine Settings / Game Analysis can report honest live status.
 */
export async function verifyStockfishBackendOnce(): Promise<EngineRuntimeStatus> {
  if (nativeBackgroundAnalysis.isNativeAndroid()) {
    const caps = await nativeBackgroundAnalysis.getNativeCapabilities();
    if (caps.available) {
      reportVerifiedNativeStockfishStatus('Stockfish ARM64');
      return getEngineRuntimeStatus();
    }
  }
  await stockfishService.init();
  return getEngineRuntimeStatus();
}

// Dedicated lazy worker & in-memory session cache for on-demand Move Coach Preview PV lines
let coachPvWorker: StockfishWasmService | null = null;
let coachPvQueue: Promise<unknown> = Promise.resolve();
const coachPvSessionCache = new Map<string, StockfishMultiPvResult>();

/**
 * Computes a fast on-demand Stockfish PV line (default depth 12, MultiPV=1, up to 6 plies)
 * for cached games that do not have stored PV data. Results are cached in memory for the session.
 */
export async function computeOnDemandCoachPv(
  fen: string,
  depth: number = 12
): Promise<StockfishMultiPvResult> {
  const normalizedFen = fen.trim();
  const cacheKey = `${CURRENT_ENGINE_VERSION}|${normalizedFen}|d${depth}`;
  const cached = coachPvSessionCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const runTask = async (): Promise<StockfishMultiPvResult> => {
    const recheck = coachPvSessionCache.get(cacheKey);
    if (recheck) return recheck;

    const legalCheck = new Chess();
    try {
      legalCheck.load(normalizedFen);
      if (legalCheck.isGameOver()) {
        const emptyRes: StockfishMultiPvResult = {
          bestMoveUci: '',
          pvLineUci: [],
          alternativeGoodMovesUci: [],
        };
        coachPvSessionCache.set(cacheKey, emptyRes);
        return emptyRes;
      }
    } catch {
      return { bestMoveUci: '', pvLineUci: [], alternativeGoodMovesUci: [] };
    }

    if (!coachPvWorker) {
      coachPvWorker = new StockfishWasmService();
    }
    const raw = await coachPvWorker.evaluateFen(
      normalizedFen,
      Math.max(10, Math.min(14, depth)),
      1
    );
    const compact: StockfishMultiPvResult = {
      ...raw,
      pvLineUci: (raw.pvLineUci || []).slice(0, 6),
    };
    coachPvSessionCache.set(cacheKey, compact);
    return compact;
  };

  const nextPromise = coachPvQueue.then(runTask, runTask);
  coachPvQueue = nextPromise.catch(() => undefined);
  return nextPromise;
}

export interface RetryQuickEvalResult {
  cpWhite: number;
  mateWhite: number | null;
}

/**
 * Fast Depth-10 evaluation (White perspective) for Retry Mistakes alternative move checking.
 * Reuses the lazy coach worker & in-memory cache; handles terminal checkmate/draw instantly.
 */
export async function evaluateRetryPositionDepth10(
  fen: string
): Promise<RetryQuickEvalResult | null> {
  const normalizedFen = fen.trim();
  try {
    const chess = new Chess();
    chess.load(normalizedFen);
    if (chess.isCheckmate()) {
      // Side to move is checkmated -> the previous mover just delivered mate
      const matedSide = chess.turn(); // 'w' or 'b'
      return {
        cpWhite: matedSide === 'w' ? -10000 : 10000,
        mateWhite: matedSide === 'w' ? -1 : 1,
      };
    }
    if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
      return { cpWhite: 0, mateWhite: null };
    }
  } catch {
    return null;
  }

  try {
    const res = await computeOnDemandCoachPv(normalizedFen, 10);
    if (res.mate !== undefined && Number.isFinite(res.mate) && res.mate !== 0) {
      return {
        cpWhite: res.mate > 0 ? 10000 : -10000,
        mateWhite: res.mate,
      };
    }
    if (res.cp !== undefined && Number.isFinite(res.cp)) {
      return {
        cpWhite: res.cp,
        mateWhite: null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function terminateCoachPvWorker(): void {
  if (coachPvWorker) {
    coachPvWorker.terminate();
    coachPvWorker = null;
  }
}

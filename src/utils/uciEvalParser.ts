import { Chess } from 'chess.js';
import { AppLanguage, EvalSource } from '../types/chess';

export const CURRENT_ENGINE_VERSION = 'sf-v2-winpct';

export type EngineBackendStatus = 'idle' | 'initializing' | 'stockfish' | 'fallback';

export interface EngineRuntimeStatus {
  backend: EngineBackendStatus;
  engineId: string;
  verifiedUciOk: boolean;
  verifiedReadyOk: boolean;
  lastDepth: number | null;
  lastError: string | null;
}

export interface EngineStatusBadgeInfo {
  variant: 'stockfish' | 'fallback' | 'cloud' | 'idle';
  label: string;
  title: string;
}

/**
 * Pure honest status resolver for the compact Engine Status Pill in Game Analysis & Engine Settings.
 * - Shows `Stockfish • D{depth}` (green/accent) ONLY when real UCI Stockfish has been verified
 *   with both `uciok` and `readyok` (or stamped on a `sf-v2-winpct` game analyzed by verified Stockfish).
 * - Shows an explicit amber warning (`⚠️ محرك بديل` / `⚠️ Fallback Engine`) if fallback ran.
 * - Never displays "Depth 14" when running a fallback evaluator.
 */
export function resolveEngineStatusBadge(params: {
  language: AppLanguage;
  runtimeStatus: EngineRuntimeStatus;
  configuredDepth: number;
  gameEvalSource?: EvalSource;
  gameEngineBackend?: 'stockfish' | 'fallback' | 'lichess';
  gameAnalysisDepth?: number;
  gameEngineVersion?: string;
}): EngineStatusBadgeInfo {
  const isAr = params.language === 'ar';
  const {
    runtimeStatus,
    configuredDepth,
    gameEvalSource,
    gameEngineBackend,
    gameAnalysisDepth,
    gameEngineVersion,
  } = params;

  const isGameContext = gameEvalSource !== undefined || gameEngineBackend !== undefined;

  if (
    gameEngineBackend === 'fallback' ||
    gameEvalSource === 'Fallback Engine' ||
    (!isGameContext && runtimeStatus.backend === 'fallback')
  ) {
    return {
      variant: 'fallback',
      label: isAr ? '⚠️ محرك بديل' : '⚠️ Fallback Engine',
      title: isAr
        ? 'تعذر تحميل Stockfish الحقيقي — يعمل حالياً تقييم بديل مبسّط'
        : 'Real Stockfish could not load — running simplified fallback evaluator',
    };
  }

  if (
    isGameContext &&
    (gameEngineBackend === 'lichess' ||
      (gameEvalSource === 'Lichess' && gameEngineBackend !== 'stockfish'))
  ) {
    return {
      variant: 'cloud',
      label: isAr ? 'تحليل سحابي' : 'Cloud Analysis',
      title: isAr
        ? 'تقييمات مستوردة من التحليل السحابي للمباراة'
        : 'Evaluations imported from cloud game analysis',
    };
  }

  const verifiedRuntimeStockfish =
    runtimeStatus.backend === 'stockfish' &&
    runtimeStatus.verifiedUciOk &&
    runtimeStatus.verifiedReadyOk;

  const verifiedGameStockfish =
    gameEngineBackend === 'stockfish' &&
    gameEngineVersion === CURRENT_ENGINE_VERSION &&
    typeof gameAnalysisDepth === 'number' &&
    gameAnalysisDepth > 0;

  if (verifiedGameStockfish) {
    return {
      variant: 'stockfish',
      label: `Stockfish • D${gameAnalysisDepth}`,
      title: isAr
        ? `تم التحليل بمحرك Stockfish الحقيقي (عمق ${gameAnalysisDepth})`
        : `Analyzed with verified Stockfish engine (Depth ${gameAnalysisDepth})`,
    };
  }

  if (!isGameContext && verifiedRuntimeStockfish) {
    const depth = configuredDepth || runtimeStatus.lastDepth || 14;
    return {
      variant: 'stockfish',
      label: `Stockfish • D${depth}`,
      title: isAr
        ? `محرك ${runtimeStatus.engineId} مُفعّل وجاهز`
        : `${runtimeStatus.engineId} verified and ready`,
    };
  }

  if (isGameContext && gameEvalSource === 'Stockfish WASM' && gameEngineVersion !== CURRENT_ENGINE_VERSION) {
    return {
      variant: 'idle',
      label: isAr ? 'كاش قديم • أعد التحليل' : 'Legacy Cache • Re-analyze',
      title: isAr
        ? 'هذه المباراة محللة بإصدار أقدم — اضغط إعادة التحليل لتحديثها بمحرك Stockfish الدقيق'
        : 'Analyzed with an older cache version — click Re-analyze to refresh with Stockfish',
    };
  }

  if (runtimeStatus.backend === 'initializing') {
    return {
      variant: 'idle',
      label: isAr ? 'جاري تشغيل Stockfish...' : 'Starting Stockfish...',
      title: isAr ? 'جاري تهيئة محرك التحليل' : 'Initializing Stockfish engine',
    };
  }

  if (isGameContext && verifiedRuntimeStockfish) {
    const depth = gameAnalysisDepth || configuredDepth || 14;
    return {
      variant: 'stockfish',
      label: `Stockfish • D${depth}`,
      title: isAr
        ? `محرك ${runtimeStatus.engineId} جاهز (عمق ${depth})`
        : `${runtimeStatus.engineId} ready (Depth ${depth})`,
    };
  }

  return {
    variant: 'idle',
    label: isAr ? 'Stockfish بانتظار التشغيل' : 'Stockfish Standby',
    title: isAr
      ? 'سيتم تفعيل محرك Stockfish تلقائياً عند بدء التحليل'
      : 'Stockfish engine activates automatically when analysis starts',
  };
}

export interface ParsedUciMultiPvInfo {
  multipv: 1 | 2 | 3;
  depth: number;
  cpWhite?: number;
  mateWhite?: number;
  pvUci: string[];
}

/**
 * Returns true strictly when it is Black's turn to move in the given FEN string.
 * Always reads `fen.split(' ')[1]` directly — never infers side-to-move from ply parity.
 */
export function isBlackTurnFromFen(fen: string): boolean {
  const sideToMove = fen.trim().split(/\s+/)[1];
  return sideToMove === 'b';
}

/**
 * Builds the exact UCI initialization commands for neutral, oscillation-free Stockfish analysis.
 * Explicitly sets `UCI_AnalyseMode=true`, `Contempt=0`, and `Analysis Contempt=Off` so Stockfish
 * never adds side-to-move optimism bias that causes odd/even ply sawtooth oscillation
 * (e.g., 1. e4 c5 swinging 0.0 -> +0.7 -> +0.1).
 */
export function buildStockfishAnalysisOptionCommands(params: {
  maxThreads: number;
  effectiveHashMb: number;
  multiPv: number;
}): string[] {
  const cmds: string[] = [];
  if (params.maxThreads > 1) {
    cmds.push('setoption name Threads value 1');
  }
  cmds.push(`setoption name Hash value ${Math.max(16, Math.round(params.effectiveHashMb))}`);
  cmds.push('setoption name UCI_AnalyseMode value true');
  cmds.push('setoption name Contempt value 0');
  cmds.push('setoption name Analysis Contempt value Off');
  cmds.push(`setoption name MultiPV value ${Math.max(1, Math.round(params.multiPv))}`);
  return cmds;
}

/**
 * Normalizes a raw UCI score (which Stockfish always reports from the side-to-move's perspective)
 * into White's absolute perspective: multiplies by -1 ONLY when it is Black's turn in `fen`.
 */
export function normalizeUciScoreToWhite(rawScore: number, fen: string): number {
  if (!Number.isFinite(rawScore)) return 0;
  const normalized = isBlackTurnFromFen(fen) ? -rawScore : rawScore;
  return normalized === 0 ? 0 : normalized;
}

/**
 * Accurately converts centipawns to pawn units (cp / 100).
 */
export function centipawnsToPawns(cpWhite: number): number {
  if (!Number.isFinite(cpWhite)) return 0;
  const pawns = cpWhite / 100;
  return pawns === 0 ? 0 : pawns;
}

/**
 * Formats a White-perspective evaluation (`cpWhite`, `mateWhite`) into crisp notation
 * (`+0.2`, `-1.4`, `0.0`, `#3`, `-#2`), avoiding `-0.0` or `+0.0`.
 */
export function formatWhiteEvalLabel(
  cpWhite?: number | null,
  mateWhite?: number | null
): string {
  if (
    mateWhite !== undefined &&
    mateWhite !== null &&
    Number.isFinite(mateWhite) &&
    mateWhite !== 0
  ) {
    const moves = Math.abs(Math.round(mateWhite));
    return mateWhite > 0 ? `#${moves}` : `-#${moves}`;
  }
  if (cpWhite !== undefined && cpWhite !== null && Number.isFinite(cpWhite)) {
    if (cpWhite >= 9999) {
      return '#1';
    }
    if (cpWhite <= -9999) {
      return '-#1';
    }
    if (Math.abs(cpWhite) < 5) {
      return '0.0';
    }
    const pawns = centipawnsToPawns(cpWhite);
    const sign = pawns > 0 ? '+' : '';
    return `${sign}${pawns.toFixed(1)}`;
  }
  return '0.0';
}

/**
 * Builds the set of legal UCI move strings (e.g. `e2e4`, `e7e8q`) for `fen`.
 * Used as an ironclad safeguard to reject any stale PV lines from a previous board position.
 */
export function getLegalMovesUciSet(fen: string): Set<string> {
  const set = new Set<string>();
  try {
    const chess = new Chess(fen);
    const legal = chess.moves({ verbose: true });
    for (const m of legal) {
      set.add(`${m.from}${m.to}${m.promotion || ''}`);
    }
  } catch {
    // invalid FEN => empty set
  }
  return set;
}

/**
 * Parses a single Stockfish UCI `info` line for MultiPV 1..3.
 * - Strictly ignores `upperbound` / `lowerbound` aspiration-window fail lines.
 * - Strictly ignores lines without an exact `score cp X` or `score mate N` and non-empty `pv`.
 * - Rejects any line whose first PV move is not legal in `legalMovesUci` (if provided).
 * - Normalizes `cp` and `mate` to White's perspective based on `fen`.
 */
export function parseUciMultiPvInfoLine(
  line: string,
  fen: string,
  legalMovesUci?: ReadonlySet<string>
): ParsedUciMultiPvInfo | null {
  if (!line.startsWith('info ') || !line.includes(' pv ')) {
    return null;
  }

  // Reject non-exact aspiration window fail-high / fail-low bounds
  if (/\b(upperbound|lowerbound)\b/.test(line)) {
    return null;
  }

  const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
  const pvIndex = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;
  if (pvIndex < 1 || pvIndex > 3) {
    return null;
  }

  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  const depth = depthMatch ? parseInt(depthMatch[1], 10) : 0;

  const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
  const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
  if (!cpMatch && !mateMatch) {
    return null;
  }

  const pvSplit = line.split(' pv ');
  const pvMoves = pvSplit[1]
    ? pvSplit[1].trim().split(/\s+/).filter(Boolean)
    : [];
  if (pvMoves.length === 0) {
    return null;
  }

  const firstMove = pvMoves[0];
  if (legalMovesUci && !legalMovesUci.has(firstMove)) {
    return null;
  }

  const result: ParsedUciMultiPvInfo = {
    multipv: pvIndex as 1 | 2 | 3,
    depth,
    pvUci: pvMoves,
  };

  if (cpMatch) {
    const rawCp = parseInt(cpMatch[1], 10);
    result.cpWhite = normalizeUciScoreToWhite(rawCp, fen);
  } else if (mateMatch) {
    const rawMate = parseInt(mateMatch[1], 10);
    if (rawMate !== 0) {
      result.mateWhite = normalizeUciScoreToWhite(rawMate, fen);
    }
  }

  return result;
}

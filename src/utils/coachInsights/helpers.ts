import { AnalyzedGame, AnalyzedMove, GamePhase, PlayerColor } from '../../types/chess';
import { detectGamePhase, uciToSan } from '../mistakeClassifier';
import {
  CoachInsightSpotlight,
  CoachInsightTrend,
  CoachInsightTrendDirection,
  MoveSpendCache,
} from './types';

export const PIECE_MAT_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const GENERIC_OPENING_NAMES = new Set([
  '',
  '?',
  'unknown',
  'unknown opening',
  'افتتاحية غير مصنفة',
  'standard opening',
  'chess.com opening',
  'افتتاحية pgn',
]);

export function clampScore(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function buildTrend(
  direction: CoachInsightTrendDirection,
  detailAr?: string,
  detailEn?: string,
  positiveStable: boolean = false
): CoachInsightTrend {
  if (direction === 'improving') {
    return {
      direction,
      labelAr: 'يتحسن',
      labelEn: 'Improving',
      ...(detailAr ? { detailAr } : {}),
      ...(detailEn ? { detailEn } : {}),
    };
  }
  if (direction === 'worsening') {
    return {
      direction,
      labelAr: 'يتفاقم',
      labelEn: 'Worsening',
      ...(detailAr ? { detailAr } : {}),
      ...(detailEn ? { detailEn } : {}),
    };
  }
  return {
    direction: 'stable',
    labelAr: positiveStable ? 'مستقر وقوي' : 'مستمر',
    labelEn: positiveStable ? 'Steady & Strong' : 'Ongoing',
    ...(detailAr ? { detailAr } : {}),
    ...(detailEn ? { detailEn } : {}),
  };
}

export function getGameBlundersCount(game: AnalyzedGame): number {
  if (Array.isArray(game.moves) && game.moves.length > 0) {
    const fromMoves = game.moves.filter(
      (m) => m && m.isUserMove && m.classification === 'Blunder'
    ).length;
    if (Number.isFinite(game.blunders) && game.blunders > fromMoves) {
      return game.blunders;
    }
    return fromMoves;
  }
  return Number.isFinite(game.blunders) && game.blunders >= 0 ? game.blunders : 0;
}

export function formatOneDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatSignedPawns(cp: number): string {
  if (!Number.isFinite(cp)) return '+0.0';
  const capped = Math.min(9.9, Math.max(-9.9, cp / 100));
  return `${capped >= 0 ? '+' : ''}${capped.toFixed(1)}`;
}

export function safeCpLoss(move: AnalyzedMove): number {
  if (typeof move.cpLoss === 'number' && Number.isFinite(move.cpLoss)) {
    return Math.max(0, Math.min(1000, move.cpLoss));
  }
  return 0;
}

export function resolveBestMoveSan(move: AnalyzedMove): string | undefined {
  if (typeof move.bestMoveSan === 'string' && move.bestMoveSan.trim().length > 0) {
    const clean = move.bestMoveSan.trim();
    if (clean !== move.san) return clean;
  }
  if (
    typeof move.fenBefore === 'string' &&
    move.fenBefore.trim().length > 0 &&
    typeof move.bestMoveUci === 'string' &&
    move.bestMoveUci.trim().length >= 4
  ) {
    const converted = uciToSan(move.fenBefore, move.bestMoveUci.trim());
    if (converted && converted !== move.bestMoveUci && converted !== move.san) {
      return converted;
    }
  }
  return undefined;
}

export function formatMoveLabel(move: AnalyzedMove, fallbackColor?: PlayerColor): string {
  const num =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil((move.ply || 1) / 2));
  const color = move.color || fallbackColor || 'white';
  const sep = color === 'black' ? '...' : '.';
  return `${num}${sep}${move.san || move.uci || '?'}`;
}

export function deriveUserMoveSpends(
  game: AnalyzedGame,
  cache?: MoveSpendCache
): Map<number, number> {
  if (cache) {
    const hit = cache.get(game);
    if (hit) return hit;
  }
  const map = new Map<number, number>();
  if (!Array.isArray(game.moves) || game.moves.length === 0) {
    cache?.set(game, map);
    return map;
  }
  const initialClock = Number(game.initialClockSeconds);
  const hasInit = Number.isFinite(initialClock) && initialClock > 0;
  const inc = Number.isFinite(game.incrementSeconds)
    ? Math.max(0, game.incrementSeconds)
    : 0;
  const userMoves = game.moves.filter((m) => m && m.isUserMove);
  let prevClock = hasInit ? initialClock : null;

  for (let i = 0; i < userMoves.length; i++) {
    const m = userMoves[i];
    const hasExplicitSpend =
      typeof m.timeSpentSeconds === 'number' &&
      Number.isFinite(m.timeSpentSeconds) &&
      m.timeSpentSeconds >= 0;
    const hasClock =
      typeof m.clockSeconds === 'number' &&
      Number.isFinite(m.clockSeconds) &&
      m.clockSeconds >= 0;

    if (hasExplicitSpend) {
      map.set(m.ply, m.timeSpentSeconds as number);
    } else if (hasClock && prevClock !== null) {
      const spend = Math.max(
        0,
        prevClock - (m.clockSeconds as number) + (i > 0 ? inc : 0)
      );
      map.set(m.ply, spend);
    }
    if (hasClock) {
      prevClock = m.clockSeconds as number;
    }
  }
  cache?.set(game, map);
  return map;
}

export function computeClockBlunderThresholds(
  initialClockSeconds: number,
  gameAvgThinkSec?: number
): { quickThinkMaxSec: number; substantialThinkSec: number } {
  const quickThinkMaxSec = Math.max(10, Math.min(14, initialClockSeconds * 0.025));
  const baseSubstantial = Math.max(15, initialClockSeconds * 0.05);
  const substantialThinkSec =
    typeof gameAvgThinkSec === 'number' && Number.isFinite(gameAvgThinkSec)
      ? Math.max(baseSubstantial, gameAvgThinkSec * 1.5)
      : baseSubstantial;
  return { quickThinkMaxSec, substantialThinkSec };
}

export function getGameOpeningMetrics12(game: AnalyzedGame): {
  acpl12: number | null;
  acc12: number | null;
} {
  const userOpeningMoves = Array.isArray(game.moves)
    ? game.moves.filter(
        (m) => m && m.isUserMove && typeof m.moveNumber === 'number' && m.moveNumber <= 12
      )
    : [];

  if (userOpeningMoves.length > 0) {
    const acpl12 =
      userOpeningMoves.reduce((sum, m) => sum + safeCpLoss(m), 0) /
      userOpeningMoves.length;
    const accMoves = userOpeningMoves.filter(
      (m) => typeof m.accuracy === 'number' && Number.isFinite(m.accuracy)
    );
    const acc12 =
      accMoves.length > 0
        ? accMoves.reduce((sum, m) => sum + (m.accuracy as number), 0) /
          accMoves.length
        : Number.isFinite(game.openingAccuracy15)
        ? game.openingAccuracy15
        : null;
    return { acpl12, acc12 };
  }

  return {
    acpl12: Number.isFinite(game.userAcpl) && game.userAcpl >= 0 ? game.userAcpl : null,
    acc12:
      Number.isFinite(game.openingAccuracy15) && game.openingAccuracy15 > 0
        ? game.openingAccuracy15
        : null,
  };
}

export function computeAvgScorePct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let pts = 0;
  for (const g of games) {
    if (g.result === 'win') pts += 1;
    else if (g.result === 'draw') pts += 0.5;
  }
  return (pts / games.length) * 100;
}

export function computeLossPct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let losses = 0;
  for (const g of games) {
    if (g.result === 'loss') losses += 1;
  }
  return (losses / games.length) * 100;
}

export function computeMeanOpeningMetrics(games: readonly AnalyzedGame[]): {
  avgAcpl12: number | null;
  avgAcc12: number | null;
} {
  let acplSum = 0;
  let acplCount = 0;
  let accSum = 0;
  let accCount = 0;

  for (const g of games) {
    const m = getGameOpeningMetrics12(g);
    if (m.acpl12 !== null && Number.isFinite(m.acpl12)) {
      acplSum += m.acpl12;
      acplCount += 1;
    }
    if (m.acc12 !== null && Number.isFinite(m.acc12)) {
      accSum += m.acc12;
      accCount += 1;
    }
  }

  return {
    avgAcpl12: acplCount > 0 ? acplSum / acplCount : null,
    avgAcc12: accCount > 0 ? accSum / accCount : null,
  };
}

export function buildMoveSpotlight(
  game: AnalyzedGame,
  move: AnalyzedMove,
  extra?: { noteAr?: string; noteEn?: string }
): CoachInsightSpotlight | undefined {
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return undefined;
  const moveNumber =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil(move.ply / 2));
  const oppRaw = String(game.opponentName || '').trim();
  const oppAr = oppRaw || 'خصمك';
  const oppEn = oppRaw && !/[\u0600-\u06FF]/.test(oppRaw) ? oppRaw : 'Opponent';
  const bestSan = resolveBestMoveSan(move);
  const noteAr = extra?.noteAr ? ` (${extra.noteAr})` : '';
  const noteEn = extra?.noteEn ? ` (${extra.noteEn})` : '';
  const bestClauseAr = bestSan ? ` — كانت ${bestSan} الأفضل` : '';
  const bestClauseEn = bestSan ? ` — ${bestSan} was best` : '';

  return {
    gameId: game.gameId,
    ply: move.ply,
    moveNumber,
    opponentName: oppAr,
    playedSan: san,
    ...(bestSan ? { bestSan } : {}),
    summaryAr: `مثال ضد ${oppAr} (النقلة ${moveNumber}): لعبت ${san}${noteAr}${bestClauseAr}.`,
    summaryEn: `Example vs ${oppEn} (move ${moveNumber}): played ${san}${noteEn}${bestClauseEn}.`,
  };
}

export function pickBestSpotlightFromPairs(
  pairs: ReadonlyArray<{
    game: AnalyzedGame;
    move: AnalyzedMove;
    noteAr?: string;
    noteEn?: string;
  }>
): CoachInsightSpotlight | undefined {
  if (pairs.length === 0) return undefined;
  let bestPair: (typeof pairs)[number] | null = null;
  let bestRank = -Infinity;

  for (let idx = 0; idx < pairs.length; idx++) {
    const item = pairs[idx];
    const san = String(item.move.san || '').trim();
    if (!san || typeof item.move.ply !== 'number' || item.move.ply <= 0) continue;
    const hasBest = Boolean(resolveBestMoveSan(item.move));
    const recencyBonus = Math.max(0, 30 - idx * 4);
    const lossScore = Math.min(45, safeCpLoss(item.move) / 10);
    const rank = (hasBest ? 25 : 0) + recencyBonus + lossScore;
    if (rank > bestRank) {
      bestRank = rank;
      bestPair = item;
    }
  }

  return bestPair
    ? buildMoveSpotlight(bestPair.game, bestPair.move, {
        noteAr: bestPair.noteAr,
        noteEn: bestPair.noteEn,
      })
    : undefined;
}

export function normalizeOpeningSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\u0600-\u06FF:-]/g, '');
}

export function isGenericOpeningName(name: string | undefined): boolean {
  if (!name || typeof name !== 'string') return true;
  return GENERIC_OPENING_NAMES.has(name.trim().toLowerCase());
}

/**
 * Strictly filters to analyzed Rated games (`rated === true`).
 * Unrated (`false`) and untagged legacy (`undefined`) games are completely excluded.
 * Returned sorted newest-first with deterministic `gameId` tie-breaking.
 */
export function filterAnalyzedRatedGames(
  games: readonly AnalyzedGame[]
): AnalyzedGame[] {
  if (!Array.isArray(games) || games.length === 0) return [];

  return games
    .filter((g) => {
      if (!g || g.rated !== true) return false;
      if (
        !Number.isFinite(g.userAccuracy) ||
        g.userAccuracy <= 0 ||
        g.userAccuracy > 100
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(a.gameId || '').localeCompare(String(b.gameId || ''));
    });
}


export function resolveMovePhase(move: AnalyzedMove): GamePhase {
  if (
    move.phase === 'opening' ||
    move.phase === 'middlegame' ||
    move.phase === 'endgame'
  ) {
    return move.phase;
  }
  if (typeof move.fenBefore === 'string' && move.fenBefore.trim().length > 0) {
    return detectGamePhase(move.fenBefore, move.ply || 1);
  }
  const moveNum =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.ceil((move.ply || 1) / 2);
  if (moveNum <= 12) return 'opening';
  if (moveNum <= 30) return 'middlegame';
  return 'endgame';
}

export const PHASE_NAMES_AR: Record<GamePhase, string> = {
  opening: 'الافتتاح',
  middlegame: 'وسط الدور',
  endgame: 'النهايات',
};

export const PHASE_NAMES_EN: Record<GamePhase, string> = {
  opening: 'Opening',
  middlegame: 'Middlegame',
  endgame: 'Endgame',
};

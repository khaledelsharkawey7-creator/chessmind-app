import { AnalyzedGame, AppLanguage } from '../types/chess';

export type MoveSummaryBucketKey =
  | 'great'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface MoveSummaryBucket {
  key: MoveSummaryBucketKey;
  symbol: string | null;
  count: number;
  percentage: number;
}

export interface MoveClassificationsSummary {
  buckets: MoveSummaryBucket[];
  counts: Record<MoveSummaryBucketKey, number>;
  totalClassifiedMoves: number;
  totalUserMoves: number;
  excludedBookOrForced: number;
  analyzedGamesCount: number;
}

export interface MoveSummaryBucketCopy {
  labelAr: string;
  labelEn: string;
  symbol: string | null;
}

export const MOVE_SUMMARY_BUCKET_ORDER: readonly MoveSummaryBucketKey[] = [
  'great',
  'best',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
] as const;

export const MOVE_SUMMARY_BUCKET_COPY: Record<
  MoveSummaryBucketKey,
  MoveSummaryBucketCopy
> = {
  great: {
    labelAr: 'نقلة رائعة',
    labelEn: 'Great',
    symbol: '!',
  },
  best: {
    labelAr: 'أفضل نقلة',
    labelEn: 'Best',
    symbol: null,
  },
  good: {
    labelAr: 'نقلة جيدة',
    labelEn: 'Good',
    symbol: null,
  },
  inaccuracy: {
    labelAr: 'غير دقيقة',
    labelEn: 'Inaccuracy',
    symbol: '?!',
  },
  mistake: {
    labelAr: 'خطأ متوسط',
    labelEn: 'Mistake',
    symbol: '?',
  },
  blunder: {
    labelAr: 'خطأ فادح',
    labelEn: 'Blunder',
    symbol: '??',
  },
};

export interface MoveSummaryCardCopy {
  title: string;
  movesCountLabel: (movesCount: number, gamesCount: number) => string;
  emptySubtitle: string;
}

export const MOVE_SUMMARY_CARD_COPY: Record<AppLanguage, MoveSummaryCardCopy> = {
  ar: {
    title: 'توزيع أنواع النقلات',
    movesCountLabel: (movesCount, gamesCount) =>
      `${movesCount.toLocaleString('en-US')} نقلة · ${gamesCount.toLocaleString('en-US')} ${
        gamesCount === 1 ? 'مباراة' : 'مباريات'
      }`,
    emptySubtitle: 'لا توجد نقلات محللة في النطاق الحالي',
  },
  en: {
    title: 'Move Classifications Summary',
    movesCountLabel: (movesCount, gamesCount) =>
      `${movesCount.toLocaleString('en-US')} ${movesCount === 1 ? 'move' : 'moves'} · ${gamesCount.toLocaleString('en-US')} ${
        gamesCount === 1 ? 'game' : 'games'
      }`,
    emptySubtitle: 'No analyzed moves in current filter',
  },
};

/**
 * Maps an AnalyzedMove classification string to one of the 6 overview summary
 * buckets, or returns null for excluded opening book / forced moves.
 *
 * `Excellent` (1.5–3.5% win loss) is rolled into `good` so solid non-best moves
 * are faithfully represented alongside `Good` (3.5–6.5% win loss).
 */
export function mapClassificationToSummaryBucket(
  classification: string | null | undefined
): MoveSummaryBucketKey | null {
  if (!classification) return null;
  const normalized = classification.trim().toLowerCase();
  switch (normalized) {
    case 'great':
    case 'great_move':
    case 'great move':
    // Legacy v1 classification merged into Great (!)
    case 'onlymove':
    case 'only_move':
    case 'only move':
      return 'great';
    case 'best':
      return 'best';
    case 'excellent':
    case 'good':
      return 'good';
    case 'inaccuracy':
      return 'inaccuracy';
    case 'mistake':
      return 'mistake';
    case 'blunder':
      return 'blunder';
    case 'book':
    case 'forced':
    default:
      return null;
  }
}

/**
 * Formats a classification share percentage with clean precision:
 * - 0 -> "0%"
 * - (0, 0.1) -> "<0.1%"
 * - Exact whole numbers after 1-decimal rounding -> "25%"
 * - Otherwise 1 decimal place -> "14.3%"
 */
export function formatClassificationPercentage(percentage: number): string {
  if (!Number.isFinite(percentage) || percentage <= 0) return '0%';
  if (percentage < 0.1) return '<0.1%';
  const rounded = Math.round(percentage * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
}

/**
 * Aggregates ONLY the tracked user's own moves across all currently filtered
 * analyzed games into the 6 ordered move classification buckets.
 */
export function computeMoveClassificationsSummary(
  games: AnalyzedGame[]
): MoveClassificationsSummary {
  const counts: Record<MoveSummaryBucketKey, number> = {
    great: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  let totalUserMoves = 0;
  let excludedBookOrForced = 0;
  let analyzedGamesCount = 0;

  for (const game of games) {
    if (!Array.isArray(game.moves) || game.moves.length === 0) {
      continue;
    }

    let hasUserMovesInGame = false;
    for (const move of game.moves) {
      const isTrackedUserMove =
        typeof move.isUserMove === 'boolean'
          ? move.isUserMove
          : move.color === game.userColor;
      if (!isTrackedUserMove) continue;

      hasUserMovesInGame = true;
      totalUserMoves += 1;

      const bucket = mapClassificationToSummaryBucket(move.classification);
      if (bucket) {
        counts[bucket] += 1;
      } else {
        excludedBookOrForced += 1;
      }
    }

    if (hasUserMovesInGame) {
      analyzedGamesCount += 1;
    }
  }

  const totalClassifiedMoves =
    counts.great +
    counts.best +
    counts.good +
    counts.inaccuracy +
    counts.mistake +
    counts.blunder;

  const buckets: MoveSummaryBucket[] = MOVE_SUMMARY_BUCKET_ORDER.map((key) => {
    const count = counts[key];
    const percentage =
      totalClassifiedMoves > 0 ? (count / totalClassifiedMoves) * 100 : 0;
    return {
      key,
      symbol: MOVE_SUMMARY_BUCKET_COPY[key].symbol,
      count,
      percentage,
    };
  });

  return {
    buckets,
    counts,
    totalClassifiedMoves,
    totalUserMoves,
    excludedBookOrForced,
    analyzedGamesCount,
  };
}

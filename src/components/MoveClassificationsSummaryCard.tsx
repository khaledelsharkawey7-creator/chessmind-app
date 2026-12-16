import React, { useMemo } from 'react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  computeMoveClassificationsSummary,
  formatClassificationPercentage,
  MOVE_SUMMARY_BUCKET_COPY,
  MOVE_SUMMARY_CARD_COPY,
  MoveSummaryBucketKey,
} from '../utils/moveClassificationsSummary';

interface MoveClassificationsSummaryCardProps {
  games: AnalyzedGame[];
  language: AppLanguage;
}

interface BucketVisualStyle {
  accentTextClass: string;
  barBgClass: string;
  topAccentClass: string;
}

const BUCKET_VISUALS: Record<MoveSummaryBucketKey, BucketVisualStyle> = {
  great: {
    accentTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
    barBgClass: 'bg-[#0284C7] dark:bg-[#38BDF8]',
    topAccentClass: 'bg-[#0284C7] dark:bg-[#38BDF8]',
  },
  best: {
    accentTextClass: 'text-[#15803D] dark:text-[#4ADE80]',
    barBgClass: 'bg-[#16A34A] dark:bg-[#4ADE80]',
    topAccentClass: 'bg-[#16A34A] dark:bg-[#4ADE80]',
  },
  good: {
    accentTextClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
    barBgClass: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
    topAccentClass: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
  },
  inaccuracy: {
    accentTextClass: 'text-[#B45309] dark:text-[#FBBF24]',
    barBgClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
    topAccentClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
  },
  mistake: {
    accentTextClass: 'text-[#C2410C] dark:text-[#FB923C]',
    barBgClass: 'bg-[#EA580C] dark:bg-[#FB923C]',
    topAccentClass: 'bg-[#EA580C] dark:bg-[#FB923C]',
  },
  blunder: {
    accentTextClass: 'text-[var(--sem-bad-text)]',
    barBgClass: 'bg-[var(--sem-bad-border)] dark:bg-[#E06C65]',
    topAccentClass: 'bg-[var(--sem-bad-border)] dark:bg-[#E06C65]',
  },
};

export const MoveClassificationsSummaryCard: React.FC<
  MoveClassificationsSummaryCardProps
> = ({ games, language }) => {
  const isAr = language === 'ar';
  const cardCopy = MOVE_SUMMARY_CARD_COPY[language];

  const summary = useMemo(
    () => computeMoveClassificationsSummary(games),
    [games]
  );

  return (
    <section
      data-testid="move-classifications-summary-card"
      aria-label={cardCopy.title}
      className="p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs space-y-3"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-bold text-[var(--cm-text)]">
          {cardCopy.title}
        </h2>
        <span
          data-testid="move-classifications-total"
          className="text-xs text-[var(--cm-text-muted)] [font-variant-numeric:tabular-nums]"
        >
          {summary.totalClassifiedMoves > 0
            ? cardCopy.movesCountLabel(
                summary.totalClassifiedMoves,
                summary.analyzedGamesCount
              )
            : cardCopy.emptySubtitle}
        </span>
      </div>

      {/* Compact Proportional Distribution Strip */}
      {summary.totalClassifiedMoves > 0 && (
        <div
          aria-hidden="true"
          className="h-1.5 w-full rounded-full overflow-hidden flex bg-[var(--cm-surface-alt)] gap-[1px]"
        >
          {summary.buckets.map((bucket) => {
            if (bucket.count <= 0) return null;
            const visual = BUCKET_VISUALS[bucket.key];
            return (
              <div
                key={bucket.key}
                className={`${visual.barBgClass} h-full transition-all duration-200`}
                style={{ width: `${bucket.percentage}%` }}
              />
            );
          })}
        </div>
      )}

      {/* Responsive 6-Column Grid (2x3 narrow mobile, 3x2 wider mobile, 6x1 desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {summary.buckets.map((bucket) => {
          const copy = MOVE_SUMMARY_BUCKET_COPY[bucket.key];
          const visual = BUCKET_VISUALS[bucket.key];
          const label = isAr ? copy.labelAr : copy.labelEn;
          const pctLabel = formatClassificationPercentage(bucket.percentage);
          const isZero = bucket.count === 0;

          return (
            <div
              key={bucket.key}
              data-testid={`move-summary-item-${bucket.key}`}
              className="rounded-lg bg-[var(--cm-surface-alt)]/60 border border-[var(--cm-border)]/80 px-3 py-2.5 flex flex-col justify-between gap-1.5 min-w-0"
            >
              {/* Subtle top hairline accent + label */}
              <div className="space-y-1.5 min-w-0">
                <div
                  aria-hidden="true"
                  className={`h-[2px] w-6 rounded-full ${visual.topAccentClass} ${
                    isZero ? 'opacity-40' : 'opacity-90'
                  }`}
                />
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--cm-text-muted)] truncate">
                    {label}
                  </span>
                  {copy.symbol && (
                    <span
                      dir="ltr"
                      className={`text-[11px] font-mono font-bold shrink-0 ${visual.accentTextClass}`}
                    >
                      {copy.symbol}
                    </span>
                  )}
                </div>
              </div>

              {/* Count & Share Percentage */}
              <div className="flex items-baseline justify-between gap-2 pt-0.5">
                <span
                  data-testid={`move-summary-count-${bucket.key}`}
                  className={`text-xl font-mono font-bold tabular-nums leading-none ${
                    visual.accentTextClass
                  } ${isZero ? 'opacity-55' : ''}`}
                >
                  {bucket.count.toLocaleString('en-US')}
                </span>
                <span
                  data-testid={`move-summary-pct-${bucket.key}`}
                  dir="ltr"
                  className="text-xs font-mono font-medium text-[var(--cm-text-muted)] tabular-nums shrink-0"
                >
                  {pctLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

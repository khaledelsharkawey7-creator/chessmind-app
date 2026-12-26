import React from 'react';
import { ArrowUpRight, Compass } from 'lucide-react';
import { formatGamesCount, formatMovesCount } from '../../utils/i18nHelpers';
import { CommonAnalyticsProps, DistributionCard } from './shared';

export const TacticsAndStrategyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  language = 'ar',
  onOpenGamesDrawer,
}) => {
  const isAr = language === 'ar';
  return (
    <div className="space-y-6">
      {/* Section 4.2: Tactics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'التكتيكات المنفّذة بنجاح' : 'Tactics Executed Successfully'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات التكتيكات المنفّذة بنجاح'
                  : 'Games with Executed Tactics',
                analytics.executedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.executedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'ضربات حادة وأسر/كش دقيق في مواقف غير محسومة.'
              : 'Sharp strikes and accurate captures/checks in contested positions.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'التكتيكات الفائتة أو التي وقعتَ فيها'
              : 'Missed or Allowed Tactics'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات الأخطاء التكتيكية الفائتة'
                  : 'Games with Missed Tactics',
                analytics.missedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.missedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'فرص تكتيكية ضائعة أو قطع معلقة وشوكات.'
              : 'Missed tactical chances, hanging pieces, and forks.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'نسبة الاكتشاف التكتيكي' : 'Tactical Discovery Rate'}
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums">
            {analytics.tacticsDiscoveryRate}%
          </div>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'نسبة التكتيكات المكتشفة من إجمالي المواقف التكتيكية.'
              : 'Share of tactical opportunities spotted out of all tactical moments.'}
          </p>
        </div>
      </div>

      {/* Section 4.3: Strategy (Accuracy by Phase, Conversion Rate +2.0, Lost Endgames) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Compass className="w-4 h-4 text-[var(--cm-accent)]" />
            <span>
              {isAr
                ? 'الاستراتيجية: متوسط الدقة حسب المرحلة'
                : 'Strategy: Average Accuracy by Phase'}
            </span>
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center pt-1">
            {(['opening', 'middlegame', 'endgame'] as const).map((ph) => {
              const item = analytics.phaseAccuracy[ph];
              const label =
                ph === 'opening'
                  ? isAr
                    ? 'الافتتاح'
                    : 'Opening'
                  : ph === 'middlegame'
                  ? isAr
                    ? 'وسط اللعب'
                    : 'Middlegame'
                  : isAr
                  ? 'النهاية'
                  : 'Endgame';
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr ? `مباريات مرحلة ${label}` : `${label} Phase Games`,
                      item.gameIds
                    )
                  }
                  className="cm-press p-3 rounded bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)]"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {label}
                  </div>
                  <div className="text-lg font-mono font-bold text-[var(--cm-text)] mt-0.5 tabular-nums">
                    {item.avg}%
                  </div>
                  <div className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                    {formatMovesCount(item.movesCount, language)}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--cm-border)] grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                {isAr
                  ? 'معدل تحويل الأفضلية (+2.0) لفوز'
                  : 'Advantage Conversion Rate (+2.0)'}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
                <span className="text-lg font-mono font-bold text-[var(--cm-text)] tabular-nums">
                  {analytics.conversionRatePct}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr
                        ? 'مباريات وصلت إلى +2.0 ولم تفز بها'
                        : 'Games Reaching +2.0 Without Winning',
                      analytics.failedPlus2GameIds
                    )
                  }
                  className="cm-press font-mono text-[#B91C1C] dark:text-[#F87171] hover:underline font-semibold"
                >
                  {isAr
                    ? `أضعتَ ${analytics.failedPlus2Count} من ${formatGamesCount(analytics.reachedPlus2Count, 'ar')}`
                    : `Dropped ${analytics.failedPlus2Count} of ${formatGamesCount(analytics.reachedPlus2Count, 'en')}`}
                </button>
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                {isAr ? 'النهايات التي خسرتها' : 'Endgames Lost'}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr ? 'النهايات التي خسرتها' : 'Lost Endgames',
                      analytics.lostEndgameGameIds
                    )
                  }
                  className="cm-press text-lg font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline tabular-nums"
                >
                  {analytics.lostEndgamesCount} / {analytics.endgameGamesCount}
                </button>
                <span className="text-[11px] text-[var(--cm-text-muted)]">
                  {isAr ? 'مباراة وصلت للنهاية' : 'reached endgame'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <DistributionCard
          title={
            isAr
              ? 'أضعف الأنماط التكتيكية (تقديري)'
              : 'Weakest Tactical Motifs (Heuristic)'
          }
          subtitle={
            isAr
              ? 'المواضيع التكتيكية الأكثر تسبباً في خسارة فرص الفوز'
              : 'Tactical themes causing the largest Win% drops'
          }
          buckets={analytics.weakestTacticalThemes}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `نمط تكتيكي ضعيف: ${b.labelAr}` : `Weak Tactical Motif: ${b.labelEn}`,
              b.gameIds
            )
          }
        />
      </div>
    </div>
  );
};


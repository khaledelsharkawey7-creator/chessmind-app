import React, { useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { GameSpeed } from '../../types/chess';
import {
  formatGamesCount,
  formatMistakesCount,
  formatTimeClassLabel,
} from '../../utils/i18nHelpers';
import { CommonAnalyticsProps } from './shared';

export const TimeAndPsychologyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  language = 'ar',
  onOpenGamesDrawer,
}) => {
  const isAr = language === 'ar';
  const [selectedTimelineSpeed, setSelectedTimelineSpeed] = useState<GameSpeed>(() => {
    for (const sp of ['blitz', 'rapid', 'bullet', 'classical'] as GameSpeed[]) {
      if (analytics.timelineBySpeed[sp].length > 0) return sp;
    }
    return 'blitz';
  });

  const timelinePoints = analytics.timelineBySpeed[selectedTimelineSpeed] || [];

  return (
    <div className="space-y-6">
      {/* Section 4.4: Time Management & Fast Errors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'الأخطاء السريعة المتسرعة (أقل من 3 ثوانٍ)'
              : 'Fast Impulsive Errors (< 3s)'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات الأخطاء السريعة المتسرعة (< 3 ثوانٍ)'
                  : 'Games with Fast Impulsive Errors (< 3s)',
                analytics.fastErrorGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#C2410C] dark:text-[#FB923C] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{formatMistakesCount(analytics.fastErrorsCount, language)}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'أخطاء ارتُكبت بسرعة دون وجود ضغط وقت على الساعة.'
              : 'Mistakes played impulsively with plenty of time left on the clock.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'أخطاء تحت ضغط الوقت' : 'Time Trouble Errors'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr ? 'مباريات أخطاء ضغط الوقت' : 'Games with Time Trouble Errors',
                analytics.timeTroubleGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{formatMistakesCount(analytics.timeTroubleErrorsCount, language)}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'أخطاء وقعت عندما انخفضت ساعتك للثلث الأخير الحرج.'
              : 'Errors made when your clock dropped into the critical low-time zone.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'متوسط استهلاك الوقت لكل نقلة حسب المرحلة'
              : 'Avg Time per Move by Phase'}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
            <span>
              {isAr ? 'الافتتاح:' : 'Opening:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.opening}</strong>
              {isAr ? 'ث' : 's'}
            </span>
            <span>·</span>
            <span>
              {isAr ? 'الوسط:' : 'Mid:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.middlegame}</strong>
              {isAr ? 'ث' : 's'}
            </span>
            <span>·</span>
            <span>
              {isAr ? 'النهاية:' : 'End:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.endgame}</strong>
              {isAr ? 'ث' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Section 4.5: Tilt & Psychology + Time of Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
            <span>
              {isAr
                ? 'التأثر بالخسارة والنفسية: الأداء بعد الخسارة وسلاسل الخسائر'
                : 'Tilt & Psychology: Performance After Losses & Streaks'}
            </span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">{isAr ? 'الحالة النفسية' : 'Mental State'}</th>
                  <th className="py-2 px-3">{isAr ? 'المباريات' : 'Games'}</th>
                  <th className="py-2 px-3">{isAr ? 'نسبة الفوز' : 'Win%'}</th>
                  <th className="py-2 px-3">{isAr ? 'متوسط الدقة' : 'Avg Acc'}</th>
                  <th className="py-2 px-3">{isAr ? 'فادحة/مباراة' : 'Blunders/G'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">
                    {isAr
                      ? 'الأداء الطبيعي (بعد فوز أو تعادل)'
                      : 'Baseline (After Win or Draw)'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr ? 'مباريات الأداء الطبيعي' : 'Baseline Performance Games',
                          analytics.normalPerformance.gameIds
                        )
                      }
                      className="text-[var(--cm-text)] font-bold hover:underline"
                    >
                      {analytics.normalPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">{analytics.normalPerformance.winPct}%</td>
                  <td className="py-2 px-3">
                    {analytics.normalPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.normalPerformance.blundersPerGame}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">
                    {isAr ? 'بعد خسارة واحدة مباشرة' : 'Immediately After 1 Loss'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr ? 'مباريات بعد خسارة واحدة' : 'Games After 1 Loss',
                          analytics.afterOneLossPerformance.gameIds
                        )
                      }
                      className="text-[#B45309] dark:text-[#FBBF24] font-bold hover:underline"
                    >
                      {analytics.afterOneLossPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.winPct}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.blundersPerGame}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    {isAr
                      ? 'بعد سلسلة خسائر (≥ خسارتين متتاليتين)'
                      : 'After Losing Streak (≥ 2 Losses in a Row)'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr
                            ? 'مباريات بعد سلسلة خسائر'
                            : 'Games After Losing Streak (Tilt)',
                          analytics.afterStreakLossPerformance.gameIds
                        )
                      }
                      className="text-[#B91C1C] dark:text-[#F87171] font-bold hover:underline"
                    >
                      {analytics.afterStreakLossPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.winPct}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.blundersPerGame}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--cm-accent)]" />
            <span>{isAr ? 'الأداء حسب وقت اليوم' : 'Performance by Time of Day'}</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">{isAr ? 'الفترة' : 'Period'}</th>
                  <th className="py-2 px-3">{isAr ? 'المباريات' : 'Games'}</th>
                  <th className="py-2 px-3">{isAr ? 'نسبة الفوز' : 'Win%'}</th>
                  <th className="py-2 px-3">{isAr ? 'متوسط الدقة' : 'Avg Acc'}</th>
                  <th className="py-2 px-3">{isAr ? 'فادحة/مباراة' : 'Blunders/G'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                {analytics.byTimeOfDay.map((tod) => {
                  const periodLabel = isAr ? tod.labelAr : tod.labelEn;
                  return (
                    <tr key={tod.periodKey}>
                      <td className="py-2 px-3 font-sans">
                        <span className="font-semibold">{periodLabel}</span>{' '}
                        <span className="text-[11px] text-[var(--cm-text-muted)] font-mono" dir="ltr">
                          ({tod.hoursLabel})
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGamesDrawer(
                              isAr ? `مباريات فترة ${periodLabel}` : `${periodLabel} Games`,
                              tod.gameIds
                            )
                          }
                          className="text-[var(--cm-text)] font-bold hover:underline"
                        >
                          {tod.gamesCount}
                        </button>
                      </td>
                      <td className="py-2 px-3">{tod.winPct}%</td>
                      <td className="py-2 px-3">{tod.avgAccuracy}%</td>
                      <td className="py-2 px-3">{tod.blundersPerGame}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 4.6: Timeline Evolution separated by Platform (Lichess vs Chess.com) and Speed */}
      <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--cm-accent)]" />
              <span>
                {isAr
                  ? 'الاتجاه الزمني: تطور التقييم والدقة عبر الزمن (مفصول بين Lichess و Chess.com)'
                  : 'Timeline: Rating & Accuracy Evolution (Lichess vs. Chess.com)'}
              </span>
            </h3>
            <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
              {isAr
                ? 'يتم فصل منحنى تقييم Lichess عن منحنى تقييم Chess.com لاختلاف مقياس التقييم بين المنصتين.'
                : 'Lichess and Chess.com rating curves are shown separately due to different rating scales.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[var(--cm-surface-alt)]">
            {(['bullet', 'blitz', 'rapid', 'classical'] as GameSpeed[]).map(
              (sp) => {
                const count = analytics.timelineBySpeed[sp].length;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSelectedTimelineSpeed(sp)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      selectedTimelineSpeed === sp
                        ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)]'
                        : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                    }`}
                  >
                    <span className="font-mono">{formatTimeClassLabel(sp, language)}</span> ({count})
                  </button>
                );
              }
            )}
          </div>
        </div>

        {timelinePoints.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? `لا توجد مباريات محللة في فئة ${formatTimeClassLabel(selectedTimelineSpeed, 'ar')} حتى الآن.`
              : `No analyzed ${formatTimeClassLabel(selectedTimelineSpeed, 'en')} games yet.`}
          </div>
        ) : (
          <div className="space-y-4">
            {(
              [
                {
                  platform: 'lichess' as const,
                  label: isAr
                    ? 'سلسلة تقييم ودقة Lichess'
                    : 'Lichess Rating & Accuracy Series',
                  badgeClass:
                    'bg-[var(--cm-accent-soft)] text-[var(--cm-text)] border-[var(--cm-border-strong)]',
                  points: timelinePoints.filter((p) => p.platform === 'lichess'),
                },
                {
                  platform: 'chess.com' as const,
                  label: isAr
                    ? 'سلسلة تقييم ودقة Chess.com'
                    : 'Chess.com Rating & Accuracy Series',
                  badgeClass:
                    'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border-strong)]',
                  points: timelinePoints.filter((p) => p.platform === 'chess.com'),
                },
              ] as const
            )
              .filter((series) => series.points.length > 0)
              .map((series) => (
                <div key={series.platform} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${series.badgeClass}`}
                    >
                      {series.label} ({formatGamesCount(series.points.length, language)})
                    </span>
                    <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                      {isAr ? 'آخر تقييم:' : 'Latest Rating:'}{' '}
                      {series.points[series.points.length - 1]?.rating}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
                    {series.points.map((pt, idx) => (
                      <button
                        key={`${pt.gameId}_${idx}`}
                        type="button"
                        onClick={() =>
                          onOpenGamesDrawer(
                            isAr
                              ? `مباراة ${pt.dateLabel} ضد ${pt.opponentName}`
                              : `Game on ${pt.dateLabel} vs ${pt.opponentName}`,
                            [pt.gameId]
                          )
                        }
                        className="cm-press p-2.5 rounded border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 hover:border-[var(--cm-accent)] text-start space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[var(--cm-text-muted)] font-mono">
                          <span>#{idx + 1}</span>
                          <span>{pt.dateLabel}</span>
                        </div>
                        <div className="font-mono font-bold text-sm text-[var(--cm-text)] tabular-nums">
                          {isAr ? `تقييم: ${pt.rating}` : `Rating: ${pt.rating}`}
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-[var(--cm-text)] font-semibold">
                            {pt.accuracy}% · ACPL {pt.acpl}
                          </span>
                          <span
                            className={
                              pt.result === 'win'
                                ? 'text-[var(--cm-text)] font-bold'
                                : pt.result === 'loss'
                                ? 'text-[#B91C1C] dark:text-[#F87171]'
                                : 'text-[var(--cm-text-muted)]'
                            }
                          >
                            {pt.result === 'win'
                              ? isAr
                                ? 'فوز'
                                : 'Win'
                              : pt.result === 'loss'
                              ? isAr
                                ? 'خسارة'
                                : 'Loss'
                              : isAr
                              ? 'تعادل'
                              : 'Draw'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};


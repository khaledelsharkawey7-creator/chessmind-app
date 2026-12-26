import React from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Minus,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AppLanguage } from '../../types/chess';
import {
  CoachInsight,
  SNOOZE_RATED_GAMES_DURATION,
} from '../../utils/coachInsightsEngine';
import { formatGamesCount, isolateRtlLtrTokens } from '../../utils/i18nHelpers';
import {
  CoachCardPager,
  CoachHideButton,
  CoachStatsAndAction,
  getInsightIcon,
} from './CoachCardShared';

export const CoachImprovementPanel: React.FC<{
  language: AppLanguage;
  modeToggle: React.ReactNode;
  activeInsight: CoachInsight;
  visibleCount: number;
  safeIndex: number;
  snoozedCount: number;
  hasSpotlightHandler: boolean;
  onPrev: () => void;
  onNext: () => void;
  onHide: () => void;
  onSnooze: () => void;
  onDismissMemoryPraise: () => void;
  onRestoreSnoozed: () => void;
  onAction: (insight: CoachInsight | null) => void;
  onSpotlightJump: (insight: CoachInsight | null) => void;
}> = ({
  language,
  modeToggle,
  activeInsight,
  visibleCount,
  safeIndex,
  snoozedCount,
  hasSpotlightHandler,
  onPrev,
  onNext,
  onHide,
  onSnooze,
  onDismissMemoryPraise,
  onRestoreSnoozed,
  onAction,
  onSpotlightJump,
}) => {
  const isAr = language === 'ar';
  const isHighSeverity = activeInsight.severity === 'high';
  const isPositive = activeInsight.severity === 'positive';
  const isMemoryPraise =
    activeInsight.detectorId === 'coach_memory' &&
    Boolean(activeInsight.memorySourcePatternKey);

  const containerClass = isPositive
    ? 'border-[var(--sem-good-border)]/35 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)]'
    : isHighSeverity
    ? 'border-[var(--sem-bad-border)]/35 border-s-[3px] border-s-[var(--sem-bad-border)] bg-[var(--sem-bad-bg)]'
    : 'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]';

  const iconClass = isPositive
    ? 'text-[var(--sem-good-text)]'
    : isHighSeverity
    ? 'text-[var(--sem-bad-text)]'
    : 'text-[var(--sem-warn-text)]';

  const iconBoxClass = isPositive
    ? 'bg-[var(--cm-surface)]/85 border-[var(--sem-good-border)]/35'
    : isHighSeverity
    ? 'bg-[var(--cm-surface)]/85 border-[var(--sem-bad-border)]/35'
    : 'bg-[var(--cm-surface)]/85 border-[var(--sem-warn-border)]/35';

  const badgeClass = isPositive
    ? 'text-[var(--sem-good-text)] bg-[var(--cm-surface)]/80 border-[var(--sem-good-border)]/35'
    : isHighSeverity
    ? 'text-[var(--sem-bad-text)] bg-[var(--cm-surface)]/80 border-[var(--sem-bad-border)]/35'
    : 'text-[var(--sem-warn-text)] bg-[var(--cm-surface)]/80 border-[var(--sem-warn-border)]/35';

  const trend = activeInsight.trend;
  const trendBadgeClass =
    trend?.direction === 'improving'
      ? 'text-[var(--sem-good-text)] bg-[var(--sem-good-bg)] border-[var(--sem-good-border)]/35'
      : trend?.direction === 'worsening'
      ? 'text-[var(--sem-bad-text)] bg-[var(--sem-bad-bg)] border-[var(--sem-bad-border)]/35'
      : 'text-[var(--cm-text-muted)] bg-[var(--cm-surface)]/80 border-[var(--cm-border-strong)]';

  const TrendIcon =
    trend?.direction === 'improving'
      ? TrendingUp
      : trend?.direction === 'worsening'
      ? TrendingDown
      : Minus;

  const snoozeTitle = isAr
    ? `تأجيل هذه النصيحة لمدة ${formatGamesCount(SNOOZE_RATED_GAMES_DURATION, 'ar')} مصنفة`
    : `Snooze this insight for ${formatGamesCount(SNOOZE_RATED_GAMES_DURATION, 'en')}`;

  return (
    <section
      data-testid="daily-readiness-card"
      data-card-mode="improvements"
      data-insight-detector={activeInsight.detectorId}
      data-insight-key={activeInsight.patternKey}
      data-insight-severity={activeInsight.severity}
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? activeInsight.titleAr : activeInsight.titleEn}
      className={`rounded-xl border px-3.5 py-3 shadow-2xs transition-colors cm-panel-slide ${containerClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {modeToggle}

          <span
            data-testid="coach-insight-rated-badge"
            className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/85 text-[10px] font-semibold text-[var(--cm-text-muted)] whitespace-nowrap"
          >
            {isAr ? 'المباريات المصنفة فقط' : 'Rated games only'}
          </span>

          {activeInsight.isGlobalRatedScope && (
            <span
              data-testid="coach-insight-global-scope-badge"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent)] whitespace-nowrap"
            >
              <History className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? activeInsight.scopeBadgeAr || 'على إجمالي المصنّف'
                  : activeInsight.scopeBadgeEn || 'All rated history'}
              </span>
            </span>
          )}

          {trend && (
            <span
              data-testid="coach-insight-trend"
              data-trend-direction={trend.direction}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap [font-variant-numeric:tabular-nums] ${trendBadgeClass}`}
            >
              <TrendIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? trend.labelAr : trend.labelEn}</span>
              {(isAr ? trend.detailAr : trend.detailEn) && (
                <strong
                  className="font-mono"
                  dir="ltr"
                  style={{ unicodeBidi: 'isolate' }}
                >
                  {isAr ? trend.detailAr : trend.detailEn}
                </strong>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <CoachCardPager
            index={safeIndex}
            total={visibleCount}
            isAr={isAr}
            prevLabelAr="النصيحة السابقة"
            prevLabelEn="Previous insight"
            nextLabelAr="النصيحة التالية"
            nextLabelEn="Next insight"
            onPrev={onPrev}
            onNext={onNext}
          />

          {snoozedCount > 0 && (
            <button
              type="button"
              data-testid="coach-insight-restore-snoozed-btn"
              onClick={onRestoreSnoozed}
              title={
                isAr
                  ? `استعادة ${snoozedCount} نصائح مؤجّلة`
                  : `Restore ${snoozedCount} snoozed ${snoozedCount === 1 ? 'insight' : 'insights'}`
              }
              aria-label={
                isAr ? 'استعادة النصائح المؤجلة' : 'Restore snoozed insights'
              }
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--cm-surface)]/80 hover:bg-[var(--cm-surface)] text-[11px] font-semibold text-[var(--accent)] transition-colors whitespace-nowrap cm-press"
            >
              <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? `مؤجّلة (${snoozedCount})`
                  : `Snoozed (${snoozedCount})`}
              </span>
            </button>
          )}

          {isMemoryPraise ? (
            <button
              type="button"
              data-testid="coach-insight-dismiss-praise-btn"
              onClick={onDismissMemoryPraise}
              title={isAr ? 'إغلاق رسالة التهنئة' : 'Dismiss follow-up praise'}
              aria-label={isAr ? 'إغلاق رسالة التهنئة' : 'Dismiss follow-up praise'}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--sem-good-border)]/40 bg-[var(--cm-surface)]/80 hover:bg-[var(--cm-surface)] text-[11px] font-bold text-[var(--sem-good-text)] transition-colors whitespace-nowrap cm-press"
            >
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'تم' : 'Got it'}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="coach-insight-snooze-btn"
              onClick={onSnooze}
              title={snoozeTitle}
              aria-label={snoozeTitle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/75 hover:bg-[var(--cm-surface)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors whitespace-nowrap cm-press"
            >
              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'تأجيل' : 'Snooze'}</span>
            </button>
          )}

          <CoachHideButton language={language} onHide={onHide} />
        </div>
      </div>

      <div
        key={activeInsight.patternKey}
        className="flex items-start gap-2.5 min-w-0 cm-view-enter"
      >
        <div
          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${iconBoxClass}`}
        >
          {getInsightIcon(activeInsight, `w-4 h-4 ${iconClass}`)}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--cm-text)] [overflow-wrap:anywhere]">
              {isolateRtlLtrTokens(
                isAr ? activeInsight.titleAr : activeInsight.titleEn,
                isAr
              )}
            </h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeClass}`}
            >
              {isolateRtlLtrTokens(
                isAr
                  ? activeInsight.categoryBadgeAr
                  : activeInsight.categoryBadgeEn,
                isAr
              )}
            </span>
          </div>

          {activeInsight.memoryFollowUp && (
            <div
              data-testid="coach-insight-memory-followup"
              className="rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/70 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-semibold text-[var(--cm-text)]"
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <History
                  className={`w-3.5 h-3.5 shrink-0 ${iconClass}`}
                  aria-hidden="true"
                />
                <span className="[overflow-wrap:anywhere]">
                  {isolateRtlLtrTokens(
                    isAr
                      ? activeInsight.memoryFollowUp.noteAr
                      : activeInsight.memoryFollowUp.noteEn,
                    isAr
                  )}
                </span>
              </div>
              {activeInsight.memoryFollowUp.isGlobalRatedScope && (
                <span
                  data-testid="coach-insight-followup-global-scope"
                  className="inline-flex items-center px-1.5 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent)] shrink-0 whitespace-nowrap"
                >
                  {isAr ? 'على إجمالي المصنّف' : 'All rated history'}
                </span>
              )}
            </div>
          )}

          <p
            data-testid="daily-readiness-message"
            className="text-xs leading-relaxed text-[var(--cm-text)]/90 [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]"
          >
            {isolateRtlLtrTokens(
              isAr ? activeInsight.messageAr : activeInsight.messageEn,
              isAr
            )}
          </p>

          {activeInsight.spotlight && (
            <div
              data-testid="coach-insight-spotlight"
              className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]/65 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cm-text)]"
            >
              <span className="min-w-0 flex-1 text-[var(--cm-text-muted)] [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]">
                {isolateRtlLtrTokens(
                  isAr
                    ? activeInsight.spotlight.summaryAr
                    : activeInsight.spotlight.summaryEn,
                  isAr
                )}
              </span>
              {hasSpotlightHandler && (
                <button
                  type="button"
                  data-testid="coach-insight-spotlight-btn"
                  onClick={() => onSpotlightJump(activeInsight)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] hover:opacity-90 text-[11px] font-bold text-[var(--accent)] shrink-0 whitespace-nowrap cm-press"
                >
                  <span>{isAr ? 'افتح اللقطة' : 'View Moment'}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          <div
            data-testid="coach-insight-prescription"
            className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]/80 px-2.5 py-2 flex items-start gap-2 text-xs leading-relaxed text-[var(--cm-text)]"
          >
            {isPositive ? (
              <CheckCircle2
                className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--sem-good-text)]"
                aria-hidden="true"
              />
            ) : (
              <Target
                className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
            )}
            <p className="min-w-0 [overflow-wrap:anywhere]">
              <strong className="font-bold me-1">
                {isAr ? 'الروشتة:' : 'Next game:'}
              </strong>
              <span>
                {isolateRtlLtrTokens(
                  isAr
                    ? activeInsight.prescriptionAr
                    : activeInsight.prescriptionEn,
                  isAr
                )}
              </span>
            </p>
          </div>

          <CoachStatsAndAction
            insight={activeInsight}
            isAr={isAr}
            variant="improvement"
            onAction={() => onAction(activeInsight)}
          />
        </div>
      </div>
    </section>
  );
};

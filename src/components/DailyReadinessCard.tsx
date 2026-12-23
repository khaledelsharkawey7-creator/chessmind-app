import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Eye,
  EyeOff,
  Layers,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  CoachInsight,
  CoachInsightAction,
  evaluateCoachInsights,
  loadCoachInsightsHidden,
  saveCoachInsightsHidden,
} from '../utils/coachInsightsEngine';

interface DailyReadinessCardProps {
  games: AnalyzedGame[];
  language: AppLanguage;
  onAction?: (action: CoachInsightAction) => void;
}

const getInsightIcon = (insight: CoachInsight, className: string) => {
  switch (insight.detectorId) {
    case 'opening':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'phase':
      return <Layers className={className} aria-hidden="true" />;
    case 'clock_decision':
      return insight.patternKey === 'time:calculation' ? (
        <Brain className={className} aria-hidden="true" />
      ) : (
        <Zap className={className} aria-hidden="true" />
      );
    case 'conversion':
      return <TrendingDown className={className} aria-hidden="true" />;
  }
};

export const DailyReadinessCard: React.FC<DailyReadinessCardProps> = ({
  games,
  language,
  onAction,
}) => {
  const isAr = language === 'ar';
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    loadCoachInsightsHidden(typeof window !== 'undefined' ? window.localStorage : null)
  );

  const evaluation = useMemo(() => evaluateCoachInsights(games), [games]);
  const activeInsight = evaluation.activeInsight;

  // Silent by default: render nothing when rated sample is insufficient or no pattern triggers
  if (!activeInsight) {
    return null;
  }

  const handleHide = () => {
    if (typeof window !== 'undefined') {
      saveCoachInsightsHidden(window.localStorage, true);
    }
    setIsHidden(true);
  };

  const handleShow = () => {
    if (typeof window !== 'undefined') {
      saveCoachInsightsHidden(window.localStorage, false);
    }
    setIsHidden(false);
  };

  const handleActionClick = () => {
    onAction?.(activeInsight.action);
  };

  // Collapsed slim single-line toggle bar when hidden (including migrated legacy dismissed state)
  if (isHidden) {
    return (
      <div
        data-testid="daily-readiness-collapsed"
        className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden shadow-2xs transition-colors"
      >
        <button
          type="button"
          data-testid="daily-readiness-show-btn"
          onClick={handleShow}
          aria-expanded={false}
          aria-label={isAr ? 'إظهار كرت النصائح' : 'Show coach insights card'}
          className="w-full px-3 sm:px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-[var(--cm-surface-alt)]/60 transition-colors cm-press"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles
              className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--cm-text-muted)] truncate">
              {isAr ? 'كرت النصائح مخفي' : 'Coach insights hidden'}
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline text-[var(--cm-border-strong)]"
            >
              •
            </span>
            <span className="hidden sm:inline text-[11px] text-[var(--cm-text-muted)] truncate">
              {isAr ? activeInsight.categoryBadgeAr : activeInsight.categoryBadgeEn}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] shrink-0 whitespace-nowrap">
            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isAr ? 'إظهار كرت النصائح' : 'Show Insights'}</span>
          </span>
        </button>
      </div>
    );
  }

  const isHighSeverity = activeInsight.severity === 'high';
  const containerClass = isHighSeverity
    ? 'border-[var(--sem-bad-border)]/35 border-s-[3px] border-s-[var(--sem-bad-border)] bg-[var(--sem-bad-bg)]'
    : 'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]';
  const iconClass = isHighSeverity
    ? 'text-[var(--sem-bad-text)]'
    : 'text-[var(--sem-warn-text)]';
  const badgeClass = isHighSeverity
    ? 'text-[var(--sem-bad-text)] bg-[var(--cm-surface)]/80 border-[var(--sem-bad-border)]/35'
    : 'text-[var(--sem-warn-text)] bg-[var(--cm-surface)]/80 border-[var(--sem-warn-border)]/35';

  return (
    <section
      data-testid="daily-readiness-card"
      data-insight-detector={activeInsight.detectorId}
      data-insight-key={activeInsight.patternKey}
      data-insight-severity={activeInsight.severity}
      aria-label={isAr ? activeInsight.titleAr : activeInsight.titleEn}
      className={`rounded-xl border px-3.5 py-2.5 shadow-2xs transition-colors cm-panel-slide ${containerClass}`}
    >
      {/* Visually top-left rated badge + top-right Hide toggle button (explicit LTR avoids RTL/LTR collision) */}
      <div dir="ltr" className="flex items-center justify-between gap-2 mb-2">
        <span
          data-testid="coach-insight-rated-badge"
          className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/85 text-[10px] font-semibold text-[var(--cm-text-muted)] whitespace-nowrap"
        >
          {isAr ? 'المباريات المصنفة فقط' : 'Rated games only'}
        </span>

        <button
          type="button"
          dir={isAr ? 'rtl' : 'ltr'}
          data-testid="daily-readiness-hide-btn"
          onClick={handleHide}
          aria-expanded={true}
          title={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
          aria-label={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/75 hover:bg-[var(--cm-surface)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors shrink-0 whitespace-nowrap cm-press"
        >
          <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{isAr ? 'إخفاء' : 'Hide'}</span>
        </button>
      </div>

      {/* Main Insight Content */}
      <div dir={isAr ? 'rtl' : 'ltr'} className="flex items-start gap-2.5 min-w-0">
        <div className="mt-0.5 shrink-0">
          {getInsightIcon(activeInsight, `w-4 h-4 ${iconClass}`)}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--cm-text)] [overflow-wrap:anywhere]">
              {isAr ? activeInsight.titleAr : activeInsight.titleEn}
            </h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeClass}`}
            >
              {isAr
                ? activeInsight.categoryBadgeAr
                : activeInsight.categoryBadgeEn}
            </span>
          </div>

          <p
            data-testid="daily-readiness-message"
            className="text-xs leading-relaxed text-[var(--cm-text)]/90 [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]"
          >
            {isAr ? activeInsight.messageAr : activeInsight.messageEn}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            {/* Concrete Stats Chips */}
            <div
              data-testid="coach-insight-stats"
              className="flex flex-wrap items-center gap-1.5"
            >
              {activeInsight.stats.map((stat, idx) => (
                <span
                  key={`${stat.labelEn}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/80 text-[11px] text-[var(--cm-text)] [font-variant-numeric:tabular-nums]"
                >
                  <span className="text-[var(--cm-text-muted)]">
                    {isAr ? stat.labelAr : stat.labelEn}:
                  </span>
                  <strong
                    className="font-mono font-bold"
                    dir="ltr"
                    style={{ unicodeBidi: 'isolate' }}
                  >
                    {stat.value}
                  </strong>
                </span>
              ))}
            </div>

            {/* Single Direct Action Button */}
            <button
              type="button"
              data-testid="coach-insight-action-btn"
              onClick={handleActionClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 text-xs font-bold shadow-2xs shrink-0 cm-press"
            >
              <span>
                {isAr
                  ? activeInsight.action.labelAr
                  : activeInsight.action.labelEn}
              </span>
              {isAr ? (
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

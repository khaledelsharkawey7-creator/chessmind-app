import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Layers,
  TrendingDown,
  X,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  acknowledgeCoachInsight,
  CoachInsight,
  CoachInsightAction,
  dismissCoachInsight,
  evaluateCoachInsights,
  recordCoachInsightShown,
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
  const [memoryVersion, setMemoryVersion] = useState<number>(0);
  const recordedInSessionRef = useRef<Set<string>>(new Set());

  const evaluation = useMemo(() => {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    return evaluateCoachInsights(games, {
      storage,
      nowMs: Date.now(),
    });
  }, [games, memoryVersion]);

  const activeInsight = evaluation.activeInsight;

  // Record a shown impression once per session per patternKey (without triggering a re-render)
  useEffect(() => {
    if (!activeInsight || typeof window === 'undefined') return;
    if (recordedInSessionRef.current.has(activeInsight.patternKey)) return;
    recordedInSessionRef.current.add(activeInsight.patternKey);
    recordCoachInsightShown(
      window.localStorage,
      activeInsight,
      evaluation.ratedGamesCount,
      Date.now()
    );
  }, [activeInsight?.patternKey, evaluation.ratedGamesCount]);

  // Silent by default: render nothing when rated sample is insufficient or no pattern triggers
  if (!activeInsight) {
    return null;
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

  const handleDismiss = () => {
    if (typeof window !== 'undefined') {
      dismissCoachInsight(
        window.localStorage,
        activeInsight,
        evaluation.ratedGamesCount,
        Date.now()
      );
    }
    setMemoryVersion((v) => v + 1);
  };

  const handleActionClick = () => {
    if (typeof window !== 'undefined') {
      acknowledgeCoachInsight(
        window.localStorage,
        activeInsight,
        evaluation.ratedGamesCount,
        Date.now()
      );
    }
    onAction?.(activeInsight.action);
    setMemoryVersion((v) => v + 1);
  };

  return (
    <section
      data-testid="daily-readiness-card"
      data-insight-detector={activeInsight.detectorId}
      data-insight-key={activeInsight.patternKey}
      data-insight-severity={activeInsight.severity}
      aria-label={isAr ? activeInsight.titleAr : activeInsight.titleEn}
      className={`rounded-xl border px-3.5 py-2.5 shadow-2xs transition-colors cm-panel-slide ${containerClass}`}
    >
      {/* Visually top-left rated badge + top-right dismiss button (explicit LTR avoids RTL/LTR collision) */}
      <div dir="ltr" className="flex items-center justify-between gap-2 mb-2">
        <span
          data-testid="coach-insight-rated-badge"
          className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/85 text-[10px] font-semibold text-[var(--cm-text-muted)] whitespace-nowrap"
        >
          {isAr ? 'المباريات المصنفة فقط' : 'Rated games only'}
        </span>

        <button
          type="button"
          data-testid="daily-readiness-dismiss"
          onClick={handleDismiss}
          title={isAr ? 'إخفاء هذه الملاحظة مؤقتاً' : 'Dismiss this insight'}
          aria-label={
            isAr
              ? 'إخفاء هذه الملاحظة مؤقتاً'
              : 'Dismiss this insight'
          }
          className="p-1 -m-0.5 rounded-md text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cm-press"
        >
          <X className="w-3.5 h-3.5" />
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
                  <strong className="font-mono font-bold" dir="ltr">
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

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Compass,
  Flame,
  Hourglass,
  Lock,
  ShieldAlert,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  computeDailyPlayReadiness,
  getLocalCalendarDateKey,
  getLocalizedReadinessCopy,
  getMsUntilNextLocalMidnight,
  isReadinessDismissedForDate,
  ReadinessState,
  saveReadinessDismissedForDate,
} from '../utils/dailyReadiness';

interface DailyReadinessCardProps {
  games: AnalyzedGame[];
  language: AppLanguage;
}

const STATE_VISUALS: Record<
  ReadinessState,
  {
    containerClass: string;
    iconClass: string;
    badgeClass: string;
  }
> = {
  cold_start: {
    containerClass:
      'border-[var(--cm-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)]',
    iconClass: 'text-[var(--accent)]',
    badgeClass: 'text-[var(--accent)]',
  },
  new_day: {
    containerClass:
      'border-[var(--cm-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)]',
    iconClass: 'text-[var(--accent)]',
    badgeClass: 'text-[var(--accent)]',
  },
  tilt: {
    containerClass:
      'border-[var(--sem-bad-border)]/35 border-s-[3px] border-s-[var(--sem-bad-border)] bg-[var(--sem-bad-bg)]',
    iconClass: 'text-[var(--sem-bad-text)]',
    badgeClass: 'text-[var(--sem-bad-text)]',
  },
  rushing: {
    containerClass:
      'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]',
    iconClass: 'text-[var(--sem-warn-text)]',
    badgeClass: 'text-[var(--sem-warn-text)]',
  },
  fatigue: {
    containerClass:
      'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]',
    iconClass: 'text-[var(--sem-warn-text)]',
    badgeClass: 'text-[var(--sem-warn-text)]',
  },
  daily_limit: {
    containerClass:
      'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]',
    iconClass: 'text-[var(--sem-warn-text)]',
    badgeClass: 'text-[var(--sem-warn-text)]',
  },
  quota_calm: {
    containerClass:
      'border-[var(--sem-good-border)]/35 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)]',
    iconClass: 'text-[var(--sem-good-text)]',
    badgeClass: 'text-[var(--sem-good-text)]',
  },
  time_trouble: {
    containerClass:
      'border-[var(--sem-warn-border)]/35 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)]',
    iconClass: 'text-[var(--sem-warn-text)]',
    badgeClass: 'text-[var(--sem-warn-text)]',
  },
  peak: {
    containerClass:
      'border-[var(--sem-good-border)]/35 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)]',
    iconClass: 'text-[var(--sem-good-text)]',
    badgeClass: 'text-[var(--sem-good-text)]',
  },
  steady: {
    containerClass:
      'border-[var(--cm-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)]',
    iconClass: 'text-[var(--accent)]',
    badgeClass: 'text-[var(--accent)]',
  },
};

const renderStateIcon = (state: ReadinessState, className: string) => {
  switch (state) {
    case 'cold_start':
      return <Lock className={className} aria-hidden="true" />;
    case 'new_day':
      return <Sun className={className} aria-hidden="true" />;
    case 'tilt':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'rushing':
      return <Zap className={className} aria-hidden="true" />;
    case 'fatigue':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'daily_limit':
    case 'quota_calm':
      return <Clock className={className} aria-hidden="true" />;
    case 'time_trouble':
      return <Hourglass className={className} aria-hidden="true" />;
    case 'peak':
      return <Flame className={className} aria-hidden="true" />;
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
};

export const DailyReadinessCard: React.FC<DailyReadinessCardProps> = ({
  games,
  language,
}) => {
  const isAr = language === 'ar';
  const [todayKey, setTodayKey] = useState<string>(() => getLocalCalendarDateKey());

  const [dismissedDateKey, setDismissedDateKey] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const currentKey = getLocalCalendarDateKey();
    return isReadinessDismissedForDate(window.localStorage, currentKey)
      ? currentKey
      : null;
  });

  // Automatically roll over at local midnight (00:00) and when returning to the tab on a new day
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncCalendarDay = () => {
      const latestKey = getLocalCalendarDateKey();
      setTodayKey((prev) => (prev === latestKey ? prev : latestKey));
    };

    const timerId = window.setTimeout(
      syncCalendarDay,
      getMsUntilNextLocalMidnight()
    );

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncCalendarDay();
      }
    };

    window.addEventListener('focus', syncCalendarDay);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('focus', syncCalendarDay);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [todayKey]);

  const dismissedToday = dismissedDateKey === todayKey;

  const advice = useMemo(
    () => computeDailyPlayReadiness(games, new Date()),
    // Re-evaluate automatically whenever games change or the local calendar date flips at midnight
    [games, todayKey]
  );
  const copy = useMemo(
    () => getLocalizedReadinessCopy(advice, language),
    [advice, language]
  );

  if (dismissedToday) {
    return null;
  }

  const visuals = STATE_VISUALS[advice.state];

  const handleDismiss = () => {
    const activeKey = getLocalCalendarDateKey();
    if (typeof window !== 'undefined') {
      saveReadinessDismissedForDate(window.localStorage, activeKey);
    }
    setTodayKey(activeKey);
    setDismissedDateKey(activeKey);
  };

  return (
    <section
      data-testid="daily-readiness-card"
      data-readiness-state={advice.state}
      data-readiness-reason={advice.reason}
      aria-label={copy.title}
      className={`rounded-xl border px-3.5 py-2.5 shadow-2xs transition-colors ${visuals.containerClass}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="mt-0.5 shrink-0">
            {renderStateIcon(advice.state, `w-4 h-4 ${visuals.iconClass}`)}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="font-bold text-[var(--cm-text)]">{copy.title}</span>
              <span className="text-[var(--cm-text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className={`font-semibold text-[11px] ${visuals.badgeClass}`}>
                {copy.badge}
              </span>
              <span
                data-testid="daily-readiness-today-count"
                className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[11px] font-semibold text-[var(--cm-text)] [font-variant-numeric:tabular-nums]"
              >
                {copy.todayCountLabel}
              </span>
              {!advice.metrics.isColdStart && (
                <span
                  data-testid="daily-readiness-quota"
                  className="text-[11px] font-medium text-[var(--cm-text-muted)] [font-variant-numeric:tabular-nums]"
                >
                  · {copy.quotaLabel}
                </span>
              )}
            </div>
            <p
              data-testid="daily-readiness-message"
              className="text-xs leading-relaxed text-[var(--cm-text)]/90 [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]"
            >
              {copy.message}
            </p>

            {/* Cold-Start Unlock Progress Bars (20 analyzed games & 5 distinct play days) */}
            {advice.metrics.isColdStart && (
              <div
                data-testid="daily-readiness-cold-start-progress"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5"
              >
                {(() => {
                  const gamesPct = Math.min(
                    100,
                    Math.round(
                      (advice.metrics.analyzedGamesCount /
                        advice.metrics.minAnalyzedGamesRequired) *
                        100
                    )
                  );
                  const daysPct = Math.min(
                    100,
                    Math.round(
                      (advice.metrics.distinctPlayDaysCount /
                        advice.metrics.minDistinctDaysRequired) *
                        100
                    )
                  );
                  return (
                    <>
                      <div className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/65 px-2.5 py-1.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--cm-text)] [font-variant-numeric:tabular-nums]">
                          <span>
                            {isAr ? 'المباريات المحللة' : 'Analyzed Games'}
                          </span>
                          <span className="font-mono text-[var(--accent)]">
                            {copy.coldStartGamesProgress}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--cm-border-strong)]/45 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)] transition-all"
                            style={{ width: `${gamesPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/65 px-2.5 py-1.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--cm-text)] [font-variant-numeric:tabular-nums]">
                          <span>
                            {isAr ? 'أيام اللعب المختلفة' : 'Distinct Play Days'}
                          </span>
                          <span className="font-mono text-[var(--accent)]">
                            {copy.coldStartDaysProgress}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--cm-border-strong)]/45 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)] transition-all"
                            style={{ width: `${daysPct}%` }}
                          />
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          data-testid="daily-readiness-dismiss"
          onClick={handleDismiss}
          title={isAr ? 'إخفاء لباقي اليوم' : 'Hide for today'}
          aria-label={
            isAr
              ? 'إخفاء توصية جاهزيتك لباقي اليوم'
              : 'Dismiss daily readiness for today'
          }
          className="p-1 -m-0.5 rounded-md text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cm-press"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};

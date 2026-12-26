import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  History,
  Layers,
  Minus,
  RotateCcw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  acknowledgeCoachMemoryPraise,
  clearSnoozedCoachInsights,
  CoachInsight,
  CoachInsightAction,
  CoachInsightSnoozeStore,
  CoachMemoryStore,
  evaluateCoachInsights,
  getSnoozeRemainingGames,
  loadCoachInsightSnoozeStore,
  loadCoachInsightsHidden,
  loadCoachMemoryStore,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  saveCoachInsightsHidden,
  SNOOZE_RATED_GAMES_DURATION,
  snoozeCoachInsight,
  syncCoachMemoryStore,
} from '../utils/coachInsightsEngine';
import { formatGamesCount } from '../utils/i18nHelpers';

interface DailyReadinessCardProps {
  games: AnalyzedGame[];
  allGames?: AnalyzedGame[];
  isNarrowFilterActive?: boolean;
  language: AppLanguage;
  onAction?: (action: CoachInsightAction) => void;
  onOpenGameAtPly?: (gameId: string, ply?: number) => void;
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
    case 'tactical_theme':
      return <Crosshair className={className} aria-hidden="true" />;
    case 'blindspot':
      return <Eye className={className} aria-hidden="true" />;
    case 'tilt':
      return <Flame className={className} aria-hidden="true" />;
    case 'coach_memory':
      return <History className={className} aria-hidden="true" />;
    case 'positive':
      return insight.patternKey === 'positive:accuracy_gain' ? (
        <Award className={className} aria-hidden="true" />
      ) : (
        <Sparkles className={className} aria-hidden="true" />
      );
  }
};

function formatRemainingRatedGamesAr(remaining: number): string {
  if (remaining === 1) return 'مباراة مصنفة واحدة';
  if (remaining === 2) return 'مباراتان مصنفتان';
  return `${remaining} مباريات مصنفة`;
}

const RTL_BIDI_TOKEN_RE =
  /(?:\d+\.{1,3}\s*(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#!?]*)|[+-]\d+(?:\.\d+)?(?:%|(?:\s*cp))?|\d+(?:\.\d+)?\s*cp\b|\d+\/\d+|\b(?:O-O-O|O-O)[+#!?]*|\b[A-Za-z0-9]+(?:[_-][A-Za-z0-9]+)+\b|\b\d+[A-Za-z][A-Za-z0-9_-]*\b|\b[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#])/g;

function isolateRtlLtrTokens(text: string, isAr: boolean): string {
  if (!isAr || !text) return text;
  return text.replace(RTL_BIDI_TOKEN_RE, (m) => `\u2066${m}\u2069`);
}

export const DailyReadinessCard: React.FC<DailyReadinessCardProps> = ({
  games,
  allGames,
  isNarrowFilterActive = false,
  language,
  onAction,
  onOpenGameAtPly,
}) => {
  const isAr = language === 'ar';
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    loadCoachInsightsHidden(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [snoozeStore, setSnoozeStore] = useState<CoachInsightSnoozeStore>(() =>
    loadCoachInsightSnoozeStore(
      typeof window !== 'undefined' ? window.localStorage : null
    )
  );
  const [memoryStore, setMemoryStore] = useState<CoachMemoryStore>(() =>
    loadCoachMemoryStore(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const fullHistoryGames = allGames ?? games;

  useEffect(() => {
    if (fullHistoryGames.length === 0) return;
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    const synced = syncCoachMemoryStore(storage, fullHistoryGames, {
      snoozeStore,
    });
    setMemoryStore(synced);
  }, [fullHistoryGames, snoozeStore]);

  const evaluation = useMemo(
    () =>
      evaluateCoachInsights(games, {
        snoozeStore,
        memoryStore,
        allGamesForMemory: fullHistoryGames,
        isNarrowFilterActive,
      }),
    [games, snoozeStore, memoryStore, fullHistoryGames, isNarrowFilterActive]
  );

  const {
    ratedGamesCount,
    snoozeRatedCount,
    minRatedGamesRequired,
    allCandidates,
    visibleCandidates,
    snoozedCandidates,
  } = evaluation;

  // Hide completely when there are no games yet, or when sample is sufficient and flat/unremarkable
  if (games.length === 0) {
    return null;
  }
  if (ratedGamesCount >= minRatedGamesRequired && allCandidates.length === 0) {
    return null;
  }

  const isUnlocking = ratedGamesCount < minRatedGamesRequired;
  const allSnoozed =
    !isUnlocking && visibleCandidates.length === 0 && snoozedCandidates.length > 0;
  const safeIndex = Math.min(
    activeIndex,
    Math.max(0, visibleCandidates.length - 1)
  );
  const activeInsight = visibleCandidates[safeIndex] ?? null;

  const minRemainingSnoozeGames = snoozedCandidates.reduce<number>(
    (minVal, candidate) => {
      const rem = getSnoozeRemainingGames(
        snoozeStore,
        candidate.patternKey,
        snoozeRatedCount
      );
      return rem > 0 ? Math.min(minVal, rem) : minVal;
    },
    Infinity
  );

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

  const handlePrev = () => {
    if (visibleCandidates.length <= 1) return;
    setActiveIndex((prev) => {
      const clamped = Math.min(prev, visibleCandidates.length - 1);
      return clamped === 0 ? visibleCandidates.length - 1 : clamped - 1;
    });
  };

  const handleNext = () => {
    if (visibleCandidates.length <= 1) return;
    setActiveIndex((prev) => {
      const clamped = Math.min(prev, visibleCandidates.length - 1);
      return (clamped + 1) % visibleCandidates.length;
    });
  };

  const handleSnooze = () => {
    if (!activeInsight) return;
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    const nextStore = snoozeCoachInsight(
      storage,
      activeInsight,
      snoozeRatedCount,
      Date.now(),
      SNOOZE_RATED_GAMES_DURATION
    );
    setSnoozeStore(nextStore);
    setActiveIndex((prev) => {
      const nextVisibleCount = Math.max(0, visibleCandidates.length - 1);
      if (nextVisibleCount === 0) return 0;
      return Math.min(prev, nextVisibleCount - 1);
    });
  };

  const handleDismissMemoryPraise = () => {
    if (!activeInsight?.memorySourcePatternKey) return;
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    const nextMem = acknowledgeCoachMemoryPraise(
      storage,
      activeInsight.memorySourcePatternKey
    );
    setMemoryStore(nextMem);
    setActiveIndex((prev) => {
      const nextVisibleCount = Math.max(0, visibleCandidates.length - 1);
      if (nextVisibleCount === 0) return 0;
      return Math.min(prev, nextVisibleCount - 1);
    });
  };

  const handleRestoreSnoozed = () => {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    const cleared = clearSnoozedCoachInsights(storage);
    setSnoozeStore(cleared);
    setActiveIndex(0);
  };

  const handleActionClick = () => {
    if (!activeInsight) return;
    onAction?.(activeInsight.action);
  };

  const handleSpotlightJump = () => {
    if (!activeInsight?.spotlight || !onOpenGameAtPly) return;
    onOpenGameAtPly(activeInsight.spotlight.gameId, activeInsight.spotlight.ply);
  };

  // Collapsed slim single-line toggle bar when hidden (including migrated legacy dismissed state)
  if (isHidden) {
    let summaryText: string | null = null;
    if (isUnlocking) {
      summaryText = `${ratedGamesCount}/${MIN_RATED_GAMES_FOR_INSIGHTS}`;
    } else if (allSnoozed) {
      summaryText = isAr
        ? `${snoozedCandidates.length} مؤجّلة`
        : `${snoozedCandidates.length} snoozed`;
    } else if (activeInsight) {
      const badge = isAr
        ? activeInsight.categoryBadgeAr
        : activeInsight.categoryBadgeEn;
      summaryText =
        visibleCandidates.length > 1
          ? `${badge} (${visibleCandidates.length})`
          : badge;
    }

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
            {summaryText && (
              <>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline text-[var(--cm-border-strong)]"
                >
                  •
                </span>
                <span className="hidden sm:inline text-[11px] text-[var(--cm-text-muted)] truncate [font-variant-numeric:tabular-nums]">
                  {summaryText}
                </span>
              </>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] shrink-0 whitespace-nowrap">
            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isAr ? 'إظهار كرت النصائح' : 'Show Insights'}</span>
          </span>
        </button>
      </div>
    );
  }

  // Unlocking progress state when rated games are below MIN_RATED_GAMES_FOR_INSIGHTS
  if (isUnlocking) {
    const remaining = Math.max(0, minRatedGamesRequired - ratedGamesCount);
    const pct = Math.max(
      0,
      Math.min(100, (ratedGamesCount / minRatedGamesRequired) * 100)
    );

    return (
      <section
        data-testid="daily-readiness-progress"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={
          isAr ? 'تفعيل تشخيص المدرب' : 'Unlocking coach diagnostics'
        }
        className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 shadow-2xs transition-colors cm-panel-slide"
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex items-center justify-center shrink-0">
              <Sparkles
                className="w-3.5 h-3.5 text-[var(--accent)]"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-[var(--cm-text)] [overflow-wrap:anywhere]">
                  {isAr
                    ? `باقي ${formatRemainingRatedGamesAr(remaining)} لتفعيل تشخيص المدرب`
                    : `${remaining} more rated ${remaining === 1 ? 'game' : 'games'} to unlock coach insights`}
                </span>
                <span
                  className="font-mono text-[11px] font-bold text-[var(--cm-text-muted)] [font-variant-numeric:tabular-nums]"
                  dir="ltr"
                  style={{ unicodeBidi: 'isolate' }}
                >
                  {ratedGamesCount}/{minRatedGamesRequired}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="daily-readiness-hide-btn"
            onClick={handleHide}
            aria-expanded={true}
            title={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
            aria-label={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/50 hover:bg-[var(--cm-surface-alt)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors shrink-0 whitespace-nowrap cm-press"
          >
            <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{isAr ? 'إخفاء' : 'Hide'}</span>
          </button>
        </div>
      </section>
    );
  }

  // All insights snoozed state
  if (allSnoozed) {
    const returnGames = Number.isFinite(minRemainingSnoozeGames)
      ? minRemainingSnoozeGames
      : SNOOZE_RATED_GAMES_DURATION;

    return (
      <section
        data-testid="daily-readiness-snoozed-all"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={
          isAr ? 'جميع النصائح مؤجلة مؤقتاً' : 'All coach insights snoozed'
        }
        className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 shadow-2xs transition-colors cm-panel-slide"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <Clock
              className="w-4 h-4 text-[var(--cm-text-muted)] shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--cm-text)] [overflow-wrap:anywhere]">
              {isAr
                ? `تم تأجيل ${snoozedCandidates.length} نصائح مؤقتاً`
                : `${snoozedCandidates.length} ${snoozedCandidates.length === 1 ? 'insight' : 'insights'} snoozed`}
            </span>
            <span className="text-[11px] text-[var(--cm-text-muted)] [font-variant-numeric:tabular-nums]">
              {isAr
                ? `(تعود تلقائياً بعد ${formatGamesCount(returnGames, 'ar')} مصنفة)`
                : `(returns after ${formatGamesCount(returnGames, 'en')})`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="coach-insight-restore-snoozed-btn"
              onClick={handleRestoreSnoozed}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] hover:opacity-90 text-[11px] font-bold text-[var(--accent)] transition-colors whitespace-nowrap cm-press"
            >
              <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'إظهار الآن' : 'Restore'}</span>
            </button>
            <button
              type="button"
              data-testid="daily-readiness-hide-btn"
              onClick={handleHide}
              aria-expanded={true}
              title={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
              aria-label={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/50 hover:bg-[var(--cm-surface-alt)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors whitespace-nowrap cm-press"
            >
              <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'إخفاء' : 'Hide'}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!activeInsight) {
    return null;
  }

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

  const PrevChevron = isAr ? ChevronRight : ChevronLeft;
  const NextChevron = isAr ? ChevronLeft : ChevronRight;
  const snoozeTitle = isAr
    ? `تأجيل هذه النصيحة لمدة ${formatGamesCount(SNOOZE_RATED_GAMES_DURATION, 'ar')} مصنفة`
    : `Snooze this insight for ${formatGamesCount(SNOOZE_RATED_GAMES_DURATION, 'en')}`;

  return (
    <section
      data-testid="daily-readiness-card"
      data-insight-detector={activeInsight.detectorId}
      data-insight-key={activeInsight.patternKey}
      data-insight-severity={activeInsight.severity}
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? activeInsight.titleAr : activeInsight.titleEn}
      className={`rounded-xl border px-3.5 py-3 shadow-2xs transition-colors cm-panel-slide ${containerClass}`}
    >
      {/* Top utility bar: Rated + Trend badges on start, Pager + Restore + Snooze/Ack + Hide on end */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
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
          {visibleCandidates.length > 1 && (
            <div
              data-testid="coach-insight-pager"
              className="inline-flex items-center rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/80 overflow-hidden"
            >
              <button
                type="button"
                data-testid="coach-insight-prev-btn"
                onClick={handlePrev}
                aria-label={isAr ? 'النصيحة السابقة' : 'Previous insight'}
                title={isAr ? 'السابقة' : 'Previous'}
                className="p-1 hover:bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors cm-press"
              >
                <PrevChevron className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span
                data-testid="coach-insight-counter"
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
                className="px-1.5 text-[10px] font-mono font-bold text-[var(--cm-text)] border-x border-[var(--cm-border)] [font-variant-numeric:tabular-nums]"
              >
                {safeIndex + 1} / {visibleCandidates.length}
              </span>
              <button
                type="button"
                data-testid="coach-insight-next-btn"
                onClick={handleNext}
                aria-label={isAr ? 'النصيحة التالية' : 'Next insight'}
                title={isAr ? 'التالية' : 'Next'}
                className="p-1 hover:bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors cm-press"
              >
                <NextChevron className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {snoozedCandidates.length > 0 && (
            <button
              type="button"
              data-testid="coach-insight-restore-snoozed-btn"
              onClick={handleRestoreSnoozed}
              title={
                isAr
                  ? `استعادة ${snoozedCandidates.length} نصائح مؤجّلة`
                  : `Restore ${snoozedCandidates.length} snoozed ${snoozedCandidates.length === 1 ? 'insight' : 'insights'}`
              }
              aria-label={
                isAr ? 'استعادة النصائح المؤجلة' : 'Restore snoozed insights'
              }
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--cm-surface)]/80 hover:bg-[var(--cm-surface)] text-[11px] font-semibold text-[var(--accent)] transition-colors whitespace-nowrap cm-press"
            >
              <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? `مؤجّلة (${snoozedCandidates.length})`
                  : `Snoozed (${snoozedCandidates.length})`}
              </span>
            </button>
          )}

          {isMemoryPraise ? (
            <button
              type="button"
              data-testid="coach-insight-dismiss-praise-btn"
              onClick={handleDismissMemoryPraise}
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
              onClick={handleSnooze}
              title={snoozeTitle}
              aria-label={snoozeTitle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/75 hover:bg-[var(--cm-surface)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors whitespace-nowrap cm-press"
            >
              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'تأجيل' : 'Snooze'}</span>
            </button>
          )}

          <button
            type="button"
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
      </div>

      {/* Main Insight Content */}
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
              {isAr
                ? activeInsight.categoryBadgeAr
                : activeInsight.categoryBadgeEn}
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

          {/* Live Game Spotlight (1-line concrete proof + 1-click jump to exact ply) */}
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
              {onOpenGameAtPly && (
                <button
                  type="button"
                  data-testid="coach-insight-spotlight-btn"
                  onClick={handleSpotlightJump}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] hover:opacity-90 text-[11px] font-bold text-[var(--accent)] shrink-0 whitespace-nowrap cm-press"
                >
                  <span>{isAr ? 'افتح اللقطة' : 'View Moment'}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Distinct Actionable Prescription Strip */}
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

            {/* Direct Action Button */}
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

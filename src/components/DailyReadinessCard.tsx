import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Sparkles,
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
import { formatGamesCount, isolateRtlLtrTokens } from '../utils/i18nHelpers';
import { resolveCoachSwipeAction } from '../utils/phase2Commands';
import {
  CoachCardMode,
  CoachHideButton,
  CoachModeToggle,
  formatRemainingRatedGamesAr,
} from './coachCard/CoachCardShared';
import { CoachStrengthPanel } from './coachCard/CoachStrengthPanel';
import { CoachImprovementPanel } from './coachCard/CoachImprovementPanel';

interface DailyReadinessCardProps {
  games: AnalyzedGame[];
  allGames?: AnalyzedGame[];
  isNarrowFilterActive?: boolean;
  language: AppLanguage;
  onAction?: (action: CoachInsightAction) => void;
  onOpenGameAtPly?: (gameId: string, ply?: number) => void;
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
  const [activeMode, setActiveMode] = useState<CoachCardMode>('improvements');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [activeStrengthIndex, setActiveStrengthIndex] = useState<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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
    strengths,
  } = evaluation;

  if (games.length === 0) return null;
  if (
    ratedGamesCount >= minRatedGamesRequired &&
    allCandidates.length === 0 &&
    strengths.length === 0
  ) {
    return null;
  }

  const isUnlocking = ratedGamesCount < minRatedGamesRequired;
  const allSnoozed =
    !isUnlocking && visibleCandidates.length === 0 && snoozedCandidates.length > 0;
  const safeIndex = Math.min(activeIndex, Math.max(0, visibleCandidates.length - 1));
  const activeInsight = visibleCandidates[safeIndex] ?? null;

  const safeStrengthIndex = Math.min(
    activeStrengthIndex,
    Math.max(0, strengths.length - 1)
  );
  const activeStrength = strengths[safeStrengthIndex] ?? null;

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
    if (activeMode === 'strengths') {
      if (strengths.length <= 1) return;
      setActiveStrengthIndex((prev) => {
        const clamped = Math.min(prev, strengths.length - 1);
        return clamped === 0 ? strengths.length - 1 : clamped - 1;
      });
      return;
    }
    if (visibleCandidates.length <= 1) return;
    setActiveIndex((prev) => {
      const clamped = Math.min(prev, visibleCandidates.length - 1);
      return clamped === 0 ? visibleCandidates.length - 1 : clamped - 1;
    });
  };

  const handleNext = () => {
    if (activeMode === 'strengths') {
      if (strengths.length <= 1) return;
      setActiveStrengthIndex((prev) => {
        const clamped = Math.min(prev, strengths.length - 1);
        return (clamped + 1) % strengths.length;
      });
      return;
    }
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

  const handleActionClick = (insight: CoachInsight | null) => {
    if (!insight) return;
    onAction?.(insight.action);
  };

  const handleSpotlightJump = (insight: CoachInsight | null) => {
    if (!insight?.spotlight || !onOpenGameAtPly) return;
    onOpenGameAtPly(insight.spotlight.gameId, insight.spotlight.ply);
  };

  if (isHidden) {
    let summaryText: string | null = null;
    if (isUnlocking) {
      summaryText = `${ratedGamesCount}/${MIN_RATED_GAMES_FOR_INSIGHTS}`;
    } else if (allSnoozed) {
      summaryText = isAr
        ? `${snoozedCandidates.length} مؤجّلة`
        : `${snoozedCandidates.length} snoozed`;
    } else if (activeInsight) {
      const badge = isolateRtlLtrTokens(
        isAr ? activeInsight.categoryBadgeAr : activeInsight.categoryBadgeEn,
        isAr
      );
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

  if (isUnlocking) {
    const remaining = Math.max(0, minRatedGamesRequired - ratedGamesCount);
    const pct = Math.max(0, Math.min(100, (ratedGamesCount / minRatedGamesRequired) * 100));

    return (
      <section
        data-testid="daily-readiness-progress"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={isAr ? 'تفعيل تشخيص المدرب' : 'Unlocking coach diagnostics'}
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

          <CoachHideButton language={language} onHide={handleHide} compact={false} />
        </div>
      </section>
    );
  }

  const modeToggle = (
    <CoachModeToggle
      activeMode={activeMode}
      strengthsCount={strengths.length}
      isAr={isAr}
      onChangeMode={setActiveMode}
    />
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;
    const action = resolveCoachSwipeAction(
      touch.clientX - start.x,
      touch.clientY - start.y,
      isAr
    );
    if (action === 'next') handleNext();
    else if (action === 'prev') handlePrev();
  };

  if (activeMode === 'strengths') {
    return (
      <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <CoachStrengthPanel
          language={language}
          modeToggle={modeToggle}
          strengths={strengths}
          activeStrength={activeStrength}
          safeStrengthIndex={safeStrengthIndex}
          hasSpotlightHandler={Boolean(onOpenGameAtPly)}
          onPrev={handlePrev}
          onNext={handleNext}
          onHide={handleHide}
          onAction={handleActionClick}
          onSpotlightJump={handleSpotlightJump}
        />
      </div>
    );
  }

  if (allSnoozed) {
    const returnGames = Number.isFinite(minRemainingSnoozeGames)
      ? minRemainingSnoozeGames
      : SNOOZE_RATED_GAMES_DURATION;

    return (
      <section
        data-testid="daily-readiness-snoozed-all"
        data-card-mode="improvements"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={isAr ? 'جميع النصائح مؤجلة مؤقتاً' : 'All coach insights snoozed'}
        className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 shadow-2xs transition-colors cm-panel-slide"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs">
            {modeToggle}
            <div className="flex items-center gap-1.5 min-w-0">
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
            <CoachHideButton language={language} onHide={handleHide} compact={false} />
          </div>
        </div>
      </section>
    );
  }

  if (!activeInsight) {
    if (strengths.length === 0) return null;

    return (
      <section
        data-testid="daily-readiness-card"
        data-card-mode="improvements"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={
          isAr ? 'لا توجد ثغرات متكررة في النطاق الحالي' : 'No recurring weaknesses found'
        }
        className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-3 shadow-2xs transition-colors cm-panel-slide"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {modeToggle}
            <span
              data-testid="coach-insight-rated-badge"
              className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/85 text-[10px] font-semibold text-[var(--cm-text-muted)] whitespace-nowrap"
            >
              {isAr ? 'المباريات المصنفة فقط' : 'Rated games only'}
            </span>
          </div>

          <CoachHideButton language={language} onHide={handleHide} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-[var(--sem-good-text)] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-[var(--cm-text)]">
              {isAr
                ? 'لا توجد ثغرة متكررة واضحة في هذا النطاق — استعرض نقاط قوتك المميزة.'
                : 'No clear recurring weakness in this scope — check out your data-backed strengths.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveMode('strengths')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--sem-good-border)]/45 bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] text-xs font-bold shrink-0 cm-press"
          >
            <span>{isAr ? 'عرض نقاط القوة' : 'View Strengths'}</span>
            {isAr ? (
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <CoachImprovementPanel
        language={language}
        modeToggle={modeToggle}
        activeInsight={activeInsight}
        visibleCount={visibleCandidates.length}
        safeIndex={safeIndex}
        snoozedCount={snoozedCandidates.length}
        hasSpotlightHandler={Boolean(onOpenGameAtPly)}
        onPrev={handlePrev}
        onNext={handleNext}
        onHide={handleHide}
        onSnooze={handleSnooze}
        onDismissMemoryPraise={handleDismissMemoryPraise}
        onRestoreSnoozed={handleRestoreSnoozed}
        onAction={handleActionClick}
        onSpotlightJump={handleSpotlightJump}
      />
    </div>
  );
};

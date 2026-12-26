import React from 'react';
import { Award, CheckCircle2, ExternalLink } from 'lucide-react';
import { AppLanguage } from '../../types/chess';
import { CoachInsight } from '../../utils/coachInsightsEngine';
import { isolateRtlLtrTokens } from '../../utils/i18nHelpers';
import {
  CoachCardPager,
  CoachHideButton,
  CoachStatsAndAction,
  getInsightIcon,
} from './CoachCardShared';

export const CoachStrengthPanel: React.FC<{
  language: AppLanguage;
  modeToggle: React.ReactNode;
  strengths: readonly CoachInsight[];
  activeStrength: CoachInsight | null;
  safeStrengthIndex: number;
  hasSpotlightHandler: boolean;
  onPrev: () => void;
  onNext: () => void;
  onHide: () => void;
  onAction: (insight: CoachInsight | null) => void;
  onSpotlightJump: (insight: CoachInsight | null) => void;
}> = ({
  language,
  modeToggle,
  strengths,
  activeStrength,
  safeStrengthIndex,
  hasSpotlightHandler,
  onPrev,
  onNext,
  onHide,
  onAction,
  onSpotlightJump,
}) => {
  const isAr = language === 'ar';
  const strengthContainerClass =
    'border-[var(--sem-good-border)]/35 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)]';

  return (
    <section
      data-testid="daily-readiness-card"
      data-card-mode="strengths"
      data-insight-detector={activeStrength?.detectorId ?? 'positive'}
      data-insight-key={activeStrength?.patternKey ?? 'strength:empty'}
      data-insight-severity="positive"
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={
        activeStrength
          ? isAr
            ? activeStrength.titleAr
            : activeStrength.titleEn
          : isAr
          ? 'نقاط القوة'
          : 'Strengths'
      }
      className={`rounded-xl border px-3.5 py-3 shadow-2xs transition-colors cm-panel-slide ${strengthContainerClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {modeToggle}
          <span
            data-testid="coach-insight-rated-badge"
            className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--sem-good-border)]/35 bg-[var(--cm-surface)]/85 text-[10px] font-semibold text-[var(--sem-good-text)] whitespace-nowrap"
          >
            {isAr ? 'المباريات المصنفة فقط' : 'Rated games only'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <CoachCardPager
            index={safeStrengthIndex}
            total={strengths.length}
            isAr={isAr}
            prevLabelAr="نقطة القوة السابقة"
            prevLabelEn="Previous strength"
            nextLabelAr="نقطة القوة التالية"
            nextLabelEn="Next strength"
            onPrev={onPrev}
            onNext={onNext}
          />
          <CoachHideButton language={language} onHide={onHide} />
        </div>
      </div>

      {activeStrength ? (
        <div
          key={activeStrength.patternKey}
          className="flex items-start gap-2.5 min-w-0 cm-view-enter"
        >
          <div className="w-8 h-8 rounded-lg border border-[var(--sem-good-border)]/35 bg-[var(--cm-surface)]/85 flex items-center justify-center shrink-0 mt-0.5">
            {getInsightIcon(activeStrength, 'w-4 h-4 text-[var(--sem-good-text)]')}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--cm-text)] [overflow-wrap:anywhere]">
                {isolateRtlLtrTokens(
                  isAr ? activeStrength.titleAr : activeStrength.titleEn,
                  isAr
                )}
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--sem-good-border)]/35 bg-[var(--cm-surface)]/85 text-[10px] font-bold text-[var(--sem-good-text)]">
                {isolateRtlLtrTokens(
                  isAr
                    ? activeStrength.categoryBadgeAr
                    : activeStrength.categoryBadgeEn,
                  isAr
                )}
              </span>
            </div>

            <p
              data-testid="coach-strength-message"
              className="text-xs leading-relaxed text-[var(--cm-text)]/90 [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]"
            >
              {isolateRtlLtrTokens(
                isAr ? activeStrength.messageAr : activeStrength.messageEn,
                isAr
              )}
            </p>

            {activeStrength.spotlight && (
              <div
                data-testid="coach-strength-spotlight"
                className="rounded-lg border border-[var(--sem-good-border)]/30 bg-[var(--cm-surface)]/75 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cm-text)]"
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[var(--sem-good-text)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 text-[var(--cm-text)]/85 [overflow-wrap:anywhere] [font-variant-numeric:tabular-nums]">
                    {isolateRtlLtrTokens(
                      isAr
                        ? activeStrength.spotlight.summaryAr
                        : activeStrength.spotlight.summaryEn,
                      isAr
                    )}
                  </span>
                </div>
                {hasSpotlightHandler && (
                  <button
                    type="button"
                    data-testid="coach-strength-spotlight-btn"
                    onClick={() => onSpotlightJump(activeStrength)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--sem-good-border)]/40 bg-[var(--sem-good-bg)] hover:opacity-90 text-[11px] font-bold text-[var(--sem-good-text)] shrink-0 whitespace-nowrap cm-press"
                  >
                    <span>{isAr ? 'افتح اللقطة' : 'Open Position'}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <CoachStatsAndAction
              insight={activeStrength}
              isAr={isAr}
              variant="strength"
              onAction={() => onAction(activeStrength)}
            />
          </div>
        </div>
      ) : (
        <div
          data-testid="coach-strength-empty"
          className="flex items-start gap-2.5 min-w-0 py-0.5"
        >
          <div className="w-8 h-8 rounded-lg border border-[var(--sem-good-border)]/35 bg-[var(--cm-surface)]/85 flex items-center justify-center shrink-0 mt-0.5">
            <Award
              className="w-4 h-4 text-[var(--sem-good-text)]"
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--cm-text)]">
              {isAr
                ? 'لم تتكوّن بعد عيّنة كافية لتأكيد نقطة قوة واضحة في هذا النطاق'
                : 'Not enough clear strength data in this filter yet'}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--cm-text-muted)]">
              {isAr
                ? 'العب بضع مباريات مصنفة إضافية أو وسّع الفلتر أعلاه لرصد أقوى افتتاحياتك ومراحلك ولقطاتك المميزة بأرقام موثوقة.'
                : 'Play a few more rated games or broaden your filters above to surface your best openings, sharpest phases, and highlight moves with reliable sample sizes.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  History,
  Layers,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { AppLanguage } from '../../types/chess';
import { CoachInsight } from '../../utils/coachInsightsEngine';
import { isolateRtlLtrTokens } from '../../utils/i18nHelpers';

export type CoachCardMode = 'improvements' | 'strengths';

export const getInsightIcon = (insight: CoachInsight, className: string) => {
  if (insight.strengthKind) {
    switch (insight.strengthKind) {
      case 'opening':
        return <BookOpen className={className} aria-hidden="true" />;
      case 'phase':
        return <Layers className={className} aria-hidden="true" />;
      case 'conversion':
        return <Award className={className} aria-hidden="true" />;
      case 'calm_thinking':
        return <Clock className={className} aria-hidden="true" />;
      case 'accuracy_tactics':
        return <Sparkles className={className} aria-hidden="true" />;
    }
  }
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

export function formatRemainingRatedGamesAr(remaining: number): string {
  if (remaining === 1) return 'مباراة مصنفة واحدة';
  if (remaining === 2) return 'مباراتان مصنفتان';
  return `${remaining} مباريات مصنفة`;
}

export const CoachModeToggle: React.FC<{
  activeMode: CoachCardMode;
  strengthsCount: number;
  isAr: boolean;
  onChangeMode: (mode: CoachCardMode) => void;
}> = ({ activeMode, strengthsCount, isAr, onChangeMode }) => (
  <div
    role="tablist"
    aria-label={isAr ? 'وضع كرت المدرب' : 'Coach insights mode'}
    data-testid="coach-insight-mode-toggle"
    className="inline-flex items-center p-0.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)]/90 shrink-0"
  >
    <button
      type="button"
      role="tab"
      aria-selected={activeMode === 'improvements'}
      data-testid="coach-mode-improvements-btn"
      onClick={() => onChangeMode('improvements')}
      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cm-press ${
        activeMode === 'improvements'
          ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
          : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
      }`}
    >
      {isAr ? 'نقاط التحسين' : 'Improvements'}
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={activeMode === 'strengths'}
      data-testid="coach-mode-strengths-btn"
      onClick={() => onChangeMode('strengths')}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cm-press ${
        activeMode === 'strengths'
          ? 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] ring-1 ring-inset ring-[var(--sem-good-border)]/50 shadow-2xs'
          : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
      }`}
    >
      <span>{isAr ? 'نقاط القوة' : 'Strengths'}</span>
      {strengthsCount > 0 && (
        <span
          dir="ltr"
          style={{ unicodeBidi: 'isolate' }}
          className={`text-[10px] font-mono px-1 rounded-full leading-tight ${
            activeMode === 'strengths'
              ? 'bg-[var(--sem-good-border)]/20 text-[var(--sem-good-text)]'
              : 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)]'
          }`}
        >
          {strengthsCount}
        </span>
      )}
    </button>
  </div>
);

export const CoachCardPager: React.FC<{
  index: number;
  total: number;
  isAr: boolean;
  prevLabelAr: string;
  prevLabelEn: string;
  nextLabelAr: string;
  nextLabelEn: string;
  onPrev: () => void;
  onNext: () => void;
}> = ({
  index,
  total,
  isAr,
  prevLabelAr,
  prevLabelEn,
  nextLabelAr,
  nextLabelEn,
  onPrev,
  onNext,
}) => {
  if (total <= 1) return null;
  const PrevChevron = isAr ? ChevronRight : ChevronLeft;
  const NextChevron = isAr ? ChevronLeft : ChevronRight;
  return (
    <div
      data-testid="coach-insight-pager"
      className="inline-flex items-center rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)]/80 overflow-hidden"
    >
      <button
        type="button"
        data-testid="coach-insight-prev-btn"
        onClick={onPrev}
        aria-label={isAr ? prevLabelAr : prevLabelEn}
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
        {index + 1} / {total}
      </span>
      <button
        type="button"
        data-testid="coach-insight-next-btn"
        onClick={onNext}
        aria-label={isAr ? nextLabelAr : nextLabelEn}
        title={isAr ? 'التالية' : 'Next'}
        className="p-1 hover:bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors cm-press"
      >
        <NextChevron className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

export const CoachHideButton: React.FC<{
  language: AppLanguage;
  onHide: () => void;
  compact?: boolean;
}> = ({ language, onHide, compact = true }) => {
  const isAr = language === 'ar';
  return (
    <button
      type="button"
      data-testid="daily-readiness-hide-btn"
      onClick={onHide}
      aria-expanded={true}
      title={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
      aria-label={isAr ? 'إخفاء كرت النصائح' : 'Hide insights card'}
      className={`inline-flex items-center gap-1 px-2 ${
        compact ? 'py-0.5 bg-[var(--cm-surface)]/75 hover:bg-[var(--cm-surface)]' : 'py-1 bg-[var(--cm-surface-alt)]/50 hover:bg-[var(--cm-surface-alt)]'
      } rounded-md border border-[var(--cm-border)] text-[11px] font-semibold text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] transition-colors shrink-0 whitespace-nowrap cm-press`}
    >
      <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{isAr ? 'إخفاء' : 'Hide'}</span>
    </button>
  );
};

export const CoachStatsAndAction: React.FC<{
  insight: CoachInsight;
  isAr: boolean;
  variant: 'strength' | 'improvement';
  onAction: () => void;
}> = ({ insight, isAr, variant, onAction }) => {
  const isStrength = variant === 'strength';
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
      <div
        data-testid={isStrength ? 'coach-strength-stats' : 'coach-insight-stats'}
        className="flex flex-wrap items-center gap-1.5"
      >
        {insight.stats.map((stat, idx) => (
          <span
            key={`${stat.labelEn}-${idx}`}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
              isStrength
                ? 'border-[var(--sem-good-border)]/25 bg-[var(--cm-surface)]/85'
                : 'border-[var(--cm-border)] bg-[var(--cm-surface)]/80'
            } text-[11px] text-[var(--cm-text)] [font-variant-numeric:tabular-nums]`}
          >
            <span className="text-[var(--cm-text-muted)]">
              {isolateRtlLtrTokens(isAr ? stat.labelAr : stat.labelEn, isAr)}:
            </span>
            <strong
              className={`font-mono font-bold ${isStrength ? 'text-[var(--sem-good-text)]' : ''}`}
              dir="ltr"
              style={{ unicodeBidi: 'isolate' }}
            >
              {stat.value}
            </strong>
          </span>
        ))}
      </div>

      <button
        type="button"
        data-testid={isStrength ? 'coach-strength-action-btn' : 'coach-insight-action-btn'}
        onClick={onAction}
        className={
          isStrength
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--sem-good-border)]/45 bg-[var(--cm-surface)]/90 hover:bg-[var(--cm-surface)] text-[var(--sem-good-text)] text-xs font-bold shadow-2xs shrink-0 transition-colors cm-press'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 text-xs font-bold shadow-2xs shrink-0 cm-press'
        }
      >
        <span>
          {isolateRtlLtrTokens(
            isAr ? insight.action.labelAr : insight.action.labelEn,
            isAr
          )}
        </span>
        {isAr ? (
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};

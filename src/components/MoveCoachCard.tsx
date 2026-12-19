import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Undo2,
  AlertTriangle,
} from 'lucide-react';
import { AppLanguage } from '../types/chess';
import {
  COACH_I18N,
  CoachBadgeType,
  CoachPreviewAction,
  MoveCoachResult,
  PreviewLineState,
  PreviewModeKind,
} from '../utils/moveCoach';
import { CoachTimeRadar, TimeRadarKind } from '../utils/clockRadar';
import { RETRY_I18N } from '../utils/retryMistakes';
import { getGreatMoveSpecialLabel, GreatMoveSpecialKind } from '../utils/greatMove';

interface MoveCoachCardProps {
  language: AppLanguage;
  moveSan?: string;
  moveNumber?: number;
  moveColor?: 'white' | 'black';
  coachResult: MoveCoachResult | null;
  timeRadar?: CoachTimeRadar | null;
  previewLine: PreviewLineState | null;
  isPreviewPlaying: boolean;
  loadingPreviewKind: PreviewModeKind | null;
  previewNotice: string | null;
  onTriggerPreview: (action: CoachPreviewAction) => void;
  onExitPreview: () => void;
  onPreviewPrev: () => void;
  onPreviewNext: () => void;
  onPreviewTogglePlay: () => void;
  onPreviewReplay: () => void;
  onPreviewJumpTo: (index: number) => void;
  retryMistakesCount?: number;
  onStartRetryMistakes?: () => void;
  greatMoveSpecial?: GreatMoveSpecialKind | null;
}

const TIME_RADAR_STYLE_MAP: Record<TimeRadarKind, string> = {
  rush_mistake:
    'border-[var(--sem-warn-border)]/40 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)]',
  time_pressure:
    'border-[var(--sem-bad-border)]/40 border-s-[3px] border-s-[var(--sem-bad-border)] bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)]',
  deep_think:
    'border-[var(--accent-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]',
};

const BADGE_STYLE_MAP: Record<CoachBadgeType, string> = {
  Book: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] border-s-[3px] border-s-[var(--accent)]',
  Forced: 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] border-[var(--cm-border-strong)] border-s-[3px] border-s-[var(--cm-border-strong)]',
  Great: 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#7DD3FC] border-[#0284C7]/35 dark:border-[#38BDF8]/35 border-s-[3px] border-s-[#0284C7] dark:border-s-[#38BDF8]',
  Best: 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/30 border-s-[3px] border-s-[var(--sem-good-border)]',
  Excellent: 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/30 border-s-[3px] border-s-[var(--sem-good-border)]',
  Good: 'bg-[var(--sem-good-bg)] text-[var(--sem-good-text)] border-[var(--sem-good-border)]/30 border-s-[3px] border-s-[var(--sem-good-border)]',
  Inaccuracy: 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/30 border-s-[3px] border-s-[var(--sem-warn-border)]',
  Mistake: 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/30 border-s-[3px] border-s-[var(--sem-warn-border)]',
  Blunder: 'bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] border-[var(--sem-bad-border)]/30 border-s-[3px] border-s-[var(--sem-bad-border)]',
  MissedOpportunity: 'bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] border-[var(--sem-bad-border)]/30 border-s-[3px] border-s-[var(--sem-bad-border)]',
};

const CARD_START_BORDER_MAP: Record<CoachBadgeType, string> = {
  Book: 'border-s-[var(--accent)]',
  Forced: 'border-s-[var(--cm-border-strong)]',
  Great: 'border-s-[#0284C7] dark:border-s-[#38BDF8]',
  Best: 'border-s-[var(--sem-good-border)]',
  Excellent: 'border-s-[var(--sem-good-border)]',
  Good: 'border-s-[var(--sem-good-border)]',
  Inaccuracy: 'border-s-[var(--sem-warn-border)]',
  Mistake: 'border-s-[var(--sem-warn-border)]',
  Blunder: 'border-s-[var(--sem-bad-border)]',
  MissedOpportunity: 'border-s-[var(--sem-bad-border)]',
};

const CHESS_NOTATION_RE = /\b(?:\d+\.{1,3}\s*[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|O-O-O|O-O)\b/g;

function formatCoachDisplayText(text: string, isAr: boolean): string {
  if (!isAr || !text) return text;
  return text.replace(CHESS_NOTATION_RE, (m) => `\u2066${m}\u2069`);
}

export const MoveCoachCard: React.FC<MoveCoachCardProps> = ({
  language,
  moveSan,
  moveNumber,
  moveColor,
  coachResult,
  timeRadar = null,
  previewLine,
  isPreviewPlaying,
  loadingPreviewKind,
  previewNotice,
  onTriggerPreview,
  onExitPreview,
  onPreviewPrev,
  onPreviewNext,
  onPreviewTogglePlay,
  onPreviewReplay,
  onPreviewJumpTo,
  retryMistakesCount = 0,
  onStartRetryMistakes,
  greatMoveSpecial = null,
}) => {
  const dict = COACH_I18N[language];
  const retryDict = RETRY_I18N[language];
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const showRetryCta = retryMistakesCount >= 1 && Boolean(onStartRetryMistakes);
  const specialCalloutLabel =
    coachResult?.badgeType === 'Great'
      ? getGreatMoveSpecialLabel(greatMoveSpecial, language)
      : null;

  if (!coachResult) {
    return (
      <div
        dir={dir}
        data-testid="move-coach-card"
        className="w-full max-w-[540px] mx-auto lg:max-w-none shrink-0 rounded-lg border border-[var(--cm-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)] px-3.5 py-2.5 text-xs text-[var(--cm-text-muted)] flex flex-wrap items-center justify-between gap-2 shadow-sm"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GraduationCap className="w-4 h-4 shrink-0 text-[var(--accent)]" />
          <span>{dict.startPositionHint}</span>
        </div>
        {showRetryCta && (
          <button
            type="button"
            data-testid="coach-retry-mistakes-btn"
            onClick={onStartRetryMistakes}
            className="cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[var(--accent)] text-[var(--accent-text)] border border-[var(--accent)] hover:opacity-90 whitespace-nowrap shrink-0 shadow-2xs"
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            <span>{retryDict.entryButton(retryMistakesCount)}</span>
          </button>
        )}
      </div>
    );
  }

  const totalPreviewMoves = previewLine ? Math.max(0, previewLine.steps.length - 1) : 0;
  const activeStepIdx = previewLine ? previewLine.currentIndex : 0;

  return (
    <section
      dir={dir}
      aria-label={dict.coachTitle}
      data-testid="move-coach-card"
      data-badge-type={coachResult.badgeType}
      className={`w-full max-w-[540px] mx-auto lg:max-w-none shrink-0 rounded-lg border border-s-[3px] bg-[var(--cm-card-elevated)] overflow-hidden shadow-sm transition-colors ${
        CARD_START_BORDER_MAP[coachResult.badgeType] ?? CARD_START_BORDER_MAP.Good
      } ${
        previewLine
          ? 'border-[var(--accent-border)] ring-1 ring-[var(--accent-border)]'
          : 'border-[var(--cm-border)]'
      }`}
    >
      {/* Preview Mode Active Banner */}
      {previewLine && (
        <div
          role="status"
          data-testid="coach-preview-banner"
          className="px-3 py-2 bg-[var(--accent)] text-[var(--accent-text)] flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-1.5 font-semibold min-w-0">
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-snug">{dict.previewBanner}</span>
          </div>
          <button
            type="button"
            data-testid="coach-preview-return-btn"
            onClick={onExitPreview}
            className="cm-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>{dict.buttons.returnToGame}</span>
          </button>
        </div>
      )}

      {/* Main Coach Content */}
      <div className="p-3 sm:p-3.5 space-y-2.5">
        {/* Top Row: Classification Badge + Move Notation */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              data-testid="coach-classification-badge"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${
                BADGE_STYLE_MAP[coachResult.badgeType] ?? BADGE_STYLE_MAP.Good
              }`}
            >
              <span aria-hidden="true">{coachResult.badgeSymbol}</span>
              <span>{coachResult.badgeLabel}</span>
            </span>

            {specialCalloutLabel && greatMoveSpecial && (
              <span
                role="status"
                data-testid="great-special-callout"
                data-special-kind={greatMoveSpecial}
                className="cm-panel-slide inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#D97706]/45 dark:border-[#F59E0B]/40 bg-[#D97706]/12 dark:bg-[#F59E0B]/15 text-[#9A5208] dark:text-[#FCD34D] text-[11px] font-bold whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{specialCalloutLabel}</span>
              </span>
            )}

            {coachResult.actorLabel && (
              <span
                data-testid="coach-actor-tag"
                data-perspective={coachResult.perspective}
                className="inline-flex items-center px-1.5 py-0.5 rounded border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[10px] font-semibold text-[var(--cm-text-muted)] whitespace-nowrap"
              >
                {coachResult.actorLabel}
              </span>
            )}

            {moveSan && (
              <span
                dir="ltr"
                className="font-mono text-xs font-bold text-[var(--cm-text)] tabular-nums"
              >
                {moveNumber ? `${moveNumber}${moveColor === 'black' ? '...' : '.'} ` : ''}
                {moveSan}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showRetryCta && (
              <button
                type="button"
                data-testid="coach-retry-mistakes-btn"
                onClick={onStartRetryMistakes}
                className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[var(--accent)] text-[var(--accent-text)] border border-[var(--accent)] hover:opacity-90 whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Target className="w-3 h-3 shrink-0" />
                <span>{retryDict.entryButton(retryMistakesCount)}</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cm-text-muted)] shrink-0">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{dict.coachTitle}</span>
            </span>
          </div>
        </div>

        {/* Opening Sub-Variation Breadcrumb + Strategic Style Pill */}
        {coachResult.openingInsight && (
          <div
            data-testid="coach-opening-meta"
            data-opening-level={coachResult.openingInsight.level}
            className="flex flex-wrap items-center justify-between gap-1.5 min-w-0"
          >
            {coachResult.openingInsight.level >= 2 &&
            coachResult.openingInsight.breadcrumb.length >= 2 ? (
              <nav
                aria-label={language === 'ar' ? 'مسار التفريعة الافتتاحية' : 'Opening variation path'}
                data-testid="coach-opening-breadcrumb"
                className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] sm:text-xs leading-snug min-w-0 break-words"
              >
                {coachResult.openingInsight.breadcrumb.map((segment, idx, arr) => {
                  const isDeepest = idx === arr.length - 1;
                  return (
                    <React.Fragment key={`${segment}-${idx}`}>
                      {idx > 0 && (
                        <span
                          aria-hidden="true"
                          className="text-[var(--cm-text-muted)]/75 select-none font-normal"
                        >
                          {language === 'ar' ? '←' : '›'}
                        </span>
                      )}
                      <span
                        data-testid={isDeepest ? 'coach-opening-variation' : undefined}
                        className={
                          isDeepest
                            ? 'font-bold text-[var(--cm-text)]'
                            : 'font-medium text-[var(--cm-text-muted)]'
                        }
                      >
                        {formatCoachDisplayText(segment, isAr)}
                      </span>
                    </React.Fragment>
                  );
                })}
              </nav>
            ) : (
              <span
                data-testid="coach-opening-variation"
                className="text-[11px] sm:text-xs font-semibold text-[var(--cm-text)] leading-snug min-w-0 break-words"
              >
                {formatCoachDisplayText(coachResult.openingInsight.variationName, isAr)}
              </span>
            )}
            <span
              data-testid="coach-style-pill"
              data-style={coachResult.openingInsight.style}
              className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-bold whitespace-nowrap shrink-0"
            >
              {coachResult.openingInsight.styleLabel}
            </span>
          </div>
        )}

        {/* Concise 1-2 Sentence Rule-Based Explanation */}
        <p
          data-testid="coach-explanation"
          className="text-xs sm:text-[13px] leading-relaxed text-[var(--cm-text)] break-words"
        >
          {formatCoachDisplayText(coachResult.explanation, isAr)}
        </p>

        {/* Compact Rush & Time-Pressure Radar Strip */}
        {timeRadar && (
          <div
            data-testid="coach-time-radar"
            data-radar-kind={timeRadar.kind}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold leading-snug break-words ${
              TIME_RADAR_STYLE_MAP[timeRadar.kind]
            }`}
          >
            {timeRadar.message}
          </div>
        )}

        {/* Selective Personal Repertoire & Habit Memory Micro-Strip */}
        {coachResult.personalMemory && (
          <div
            data-testid="coach-memory-strip"
            data-memory-kind={coachResult.personalMemory.kind}
            className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)]/70 px-2.5 py-1.5 text-[11px] leading-snug text-[var(--cm-text)] flex items-start gap-1.5 min-w-0 break-words"
          >
            {coachResult.personalMemory.kind === 'rare_experiment' ||
            coachResult.personalMemory.kind === 'signature_opening_strong' ? (
              <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" />
            ) : (
              <History className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" />
            )}
            <span className="min-w-0 break-words">
              {formatCoachDisplayText(coachResult.personalMemory.text, isAr)}
            </span>
          </div>
        )}

        {/* Compact Perspective-Tailored Strategic Plan Strip */}
        {coachResult.openingInsight && coachResult.openingInsight.planText && (
          <div
            data-testid="coach-strategic-plan"
            className="rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/80 px-2.5 py-1.5 text-[11px] leading-snug text-[var(--cm-text-muted)] break-words"
          >
            <span className="font-bold text-[var(--accent)]">
              {coachResult.openingInsight.planLabel}
            </span>{' '}
            <span>{formatCoachDisplayText(coachResult.openingInsight.planText, isAr)}</span>
          </div>
        )}

        {/* Inline Preview Playback Controls (Only when Preview Mode is active) */}
        {previewLine && (
          <div
            data-testid="coach-preview-controls"
            className="rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/75 p-2 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                data-testid="coach-preview-mode-tag"
                className="text-[11px] font-bold text-[var(--cm-text-muted)]"
              >
                {previewLine.titleLabel || dict.previewModeTag[previewLine.kind]}
              </span>

              <div className="flex items-center gap-1" dir="ltr">
                <button
                  type="button"
                  data-testid="coach-preview-prev-btn"
                  onClick={onPreviewPrev}
                  disabled={activeStepIdx <= 0}
                  aria-label={dict.buttons.prev}
                  title={dict.buttons.prev}
                  className="cm-press p-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="coach-preview-play-btn"
                  onClick={onPreviewTogglePlay}
                  disabled={totalPreviewMoves === 0}
                  aria-label={isPreviewPlaying ? dict.buttons.pause : dict.buttons.play}
                  title={isPreviewPlaying ? dict.buttons.pause : dict.buttons.play}
                  className="cm-press px-2.5 py-1.5 rounded border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 disabled:opacity-40 inline-flex items-center justify-center"
                >
                  {isPreviewPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  data-testid="coach-preview-next-btn"
                  onClick={onPreviewNext}
                  disabled={activeStepIdx >= totalPreviewMoves}
                  aria-label={dict.buttons.next}
                  title={dict.buttons.next}
                  className="cm-press p-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="coach-preview-replay-btn"
                  onClick={onPreviewReplay}
                  disabled={totalPreviewMoves === 0}
                  aria-label={dict.buttons.replay}
                  title={dict.buttons.replay}
                  className="cm-press p-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <span className="ml-1 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-[var(--cm-text-muted)] tabular-nums">
                  {activeStepIdx}/{totalPreviewMoves}
                </span>
              </div>
            </div>

            {/* Interactive PV Move Sequence Strip */}
            {totalPreviewMoves > 0 && (
              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-1 pt-0.5"
              >
                {previewLine.steps.slice(1).map((step, idx) => {
                  const stepNumber = idx + 1;
                  const isActive = activeStepIdx === stepNumber;
                  return (
                    <button
                      key={`${step.moveUci}-${stepNumber}`}
                      type="button"
                      onClick={() => onPreviewJumpTo(stepNumber)}
                      className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold border transition-colors ${
                        isActive
                          ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                          : 'bg-[var(--cm-surface)] text-[var(--cm-text)] border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)]'
                      }`}
                    >
                      {stepNumber}. {step.moveSan}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Notice if no legal follow-up line could be computed */}
        {previewNotice && !previewLine && (
          <div className="text-[11px] text-[var(--cm-text-muted)]">
            {previewNotice}
          </div>
        )}

        {/* Contextual Preview Trigger Buttons */}
        {coachResult.actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {coachResult.actions.map((action) => {
              const isLoading = loadingPreviewKind === action.kind;
              const isActiveKind = previewLine?.kind === action.kind;
              const isBusyOther =
                loadingPreviewKind !== null && loadingPreviewKind !== action.kind;

              const btnStyle =
                action.kind === 'bestMove'
                  ? isActiveKind
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                    : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90'
                  : action.kind === 'refutation'
                  ? isActiveKind
                    ? 'bg-[var(--sem-bad-border)] text-white border-[var(--sem-bad-border)]'
                    : 'bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] border-[var(--sem-bad-border)]/35 hover:opacity-90'
                  : isActiveKind
                  ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                  : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90';

              return (
                <button
                  key={action.kind}
                  type="button"
                  data-testid={`coach-action-${action.kind}`}
                  disabled={isLoading || isBusyOther}
                  onClick={() => onTriggerPreview(action)}
                  className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold whitespace-nowrap disabled:opacity-60 ${btnStyle}`}
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : action.kind === 'refutation' ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isLoading ? dict.buttons.calculating : action.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

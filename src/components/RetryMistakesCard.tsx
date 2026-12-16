import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  Loader2,
  RotateCcw,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { AppLanguage } from '../types/chess';
import {
  RETRY_I18N,
  RetryFeedbackStatus,
  RetryMistakeItem,
} from '../utils/retryMistakes';

interface RetryMistakesCardProps {
  language: AppLanguage;
  item: RetryMistakeItem | null;
  currentIndex: number;
  totalCount: number;
  solvedCount: number;
  isCompleted: boolean;
  feedbackStatus: RetryFeedbackStatus;
  hintShown: boolean;
  onShowHint: () => void;
  onShowAnswer: () => void;
  onNextMistake: () => void;
  onExit: () => void;
}

function isolateSan(san: string, isAr: boolean): string {
  if (!isAr || !san) return san;
  return `\u2066${san}\u2069`;
}

export const RetryMistakesCard: React.FC<RetryMistakesCardProps> = ({
  language,
  item,
  currentIndex,
  totalCount,
  solvedCount,
  isCompleted,
  feedbackStatus,
  hintShown,
  onShowHint,
  onShowAnswer,
  onNextMistake,
  onExit,
}) => {
  const dict = RETRY_I18N[language];
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  if (isCompleted) {
    const isPerfect = solvedCount === totalCount && totalCount > 0;
    return (
      <section
        dir={dir}
        data-testid="retry-completion-card"
        className="w-full max-w-[540px] mx-auto lg:max-w-none shrink-0 rounded-lg border border-[var(--accent-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)] overflow-hidden shadow-sm"
      >
        <div className="px-3.5 py-2.5 bg-[var(--accent-soft)] border-b border-[var(--accent-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>{dict.completionTitle}</span>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
            {solvedCount} / {totalCount}
          </span>
        </div>

        <div className="p-3.5 space-y-3">
          <p
            data-testid="retry-completion-summary"
            className="text-xs sm:text-[13px] font-semibold leading-relaxed text-[var(--cm-text)]"
          >
            {dict.completionSummary(solvedCount, totalCount)}
          </p>
          {isPerfect && (
            <p className="text-xs text-[var(--sem-good-text)] font-medium">
              {dict.completionPerfect}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              data-testid="retry-return-analysis-btn"
              onClick={onExit}
              className="cm-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.buttons.returnToAnalysis}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!item) return null;

  const isResolved =
    feedbackStatus === 'solved_best' ||
    feedbackStatus === 'solved_alternative' ||
    feedbackStatus === 'revealed_answer';
  const isChecking = feedbackStatus === 'checking';
  const isLastItem = currentIndex >= totalCount - 1;
  const fromSquare = item.bestMoveUci.slice(0, 2);

  return (
    <section
      dir={dir}
      aria-label={dict.bannerTitle}
      data-testid="retry-mistakes-card"
      data-retry-status={feedbackStatus}
      className="w-full max-w-[540px] mx-auto lg:max-w-none shrink-0 rounded-lg border border-[var(--accent-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--cm-card-elevated)] overflow-hidden shadow-sm ring-1 ring-[var(--accent-border)]"
    >
      {/* Retry Header Banner */}
      <div
        data-testid="retry-mode-banner"
        className="px-3 py-2 bg-[var(--accent-soft)] border-b border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Target className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
          <span className="font-bold text-[var(--accent)] truncate">
            {dict.bannerTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="retry-progress-counter"
            className="px-2 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--accent-border)] text-[11px] font-bold text-[var(--accent)] tabular-nums whitespace-nowrap"
          >
            {dict.progressLabel(currentIndex + 1, totalCount)}
          </span>
          <button
            type="button"
            data-testid="retry-exit-btn"
            onClick={onExit}
            className="cm-press inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--cm-surface)] text-[var(--cm-text)] border border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap"
          >
            <X className="w-3 h-3 shrink-0" />
            <span>{dict.buttons.exit}</span>
          </button>
        </div>
      </div>

      {/* Main Drill Prompt & Feedback */}
      <div className="p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-semibold text-[var(--cm-text-muted)]" dir="ltr">
            {item.moveNumber}
            {item.color === 'black' ? '...' : '.'} {item.actualSan}
          </span>
          <span className="text-[11px] font-semibold text-[var(--cm-text-muted)] tabular-nums">
            {isAr ? `تم التصحيح: ${solvedCount}/${totalCount}` : `Solved: ${solvedCount}/${totalCount}`}
          </span>
        </div>

        <p
          data-testid="retry-prompt-text"
          className="text-xs sm:text-[13px] leading-relaxed text-[var(--cm-text)] break-words"
        >
          {dict.promptText(isolateSan(item.actualSan, isAr))}
        </p>

        {/* Hint Strip */}
        {hintShown && !isResolved && (
          <div
            data-testid="retry-hint-strip"
            className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)]/70 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] flex items-center gap-1.5"
          >
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            <span>
              {fromSquare.length === 2
                ? dict.hintNotice(isolateSan(fromSquare, isAr))
                : dict.calculatingBestMove}
            </span>
          </div>
        )}

        {/* Dynamic Validation Feedback */}
        {isChecking && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="checking"
            className="rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] px-2.5 py-2 text-xs text-[var(--cm-text-muted)] flex items-center gap-2"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[var(--accent)]" />
            <span>{dict.checkingMove}</span>
          </div>
        )}

        {feedbackStatus === 'solved_best' && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="solved_best"
            className="rounded-md border border-[var(--sem-good-border)]/40 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)] px-2.5 py-2 text-xs font-semibold text-[var(--sem-good-text)] flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dict.feedbackBest(isolateSan(item.bestMoveSan, isAr))}</span>
          </div>
        )}

        {feedbackStatus === 'solved_alternative' && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="solved_alternative"
            className="rounded-md border border-[var(--sem-good-border)]/40 border-s-[3px] border-s-[var(--sem-good-border)] bg-[var(--sem-good-bg)] px-2.5 py-2 text-xs font-semibold text-[var(--sem-good-text)] flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {dict.feedbackGoodAlternative(isolateSan(item.bestMoveSan, isAr))}
            </span>
          </div>
        )}

        {feedbackStatus === 'revealed_answer' && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="revealed_answer"
            className="rounded-md border border-[var(--accent-border)] border-s-[3px] border-s-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-2 text-xs font-semibold text-[var(--accent)] flex items-start gap-2"
          >
            <Eye className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dict.feedbackRevealed(isolateSan(item.bestMoveSan, isAr))}</span>
          </div>
        )}

        {feedbackStatus === 'same_mistake' && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="same_mistake"
            className="rounded-md border border-[var(--sem-bad-border)]/40 border-s-[3px] border-s-[var(--sem-bad-border)] bg-[var(--sem-bad-bg)] px-2.5 py-2 text-xs font-semibold text-[var(--sem-bad-text)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dict.feedbackSameMistake}</span>
          </div>
        )}

        {feedbackStatus === 'wrong' && (
          <div
            data-testid="retry-feedback"
            data-feedback-kind="wrong"
            className="rounded-md border border-[var(--sem-warn-border)]/40 border-s-[3px] border-s-[var(--sem-warn-border)] bg-[var(--sem-warn-bg)] px-2.5 py-2 text-xs font-semibold text-[var(--sem-warn-text)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dict.feedbackWrong}</span>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {!isResolved ? (
            <>
              <button
                type="button"
                data-testid="retry-hint-btn"
                disabled={isChecking || hintShown}
                onClick={onShowHint}
                className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>{dict.buttons.hint}</span>
              </button>

              <button
                type="button"
                data-testid="retry-show-answer-btn"
                disabled={isChecking}
                onClick={onShowAnswer}
                className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] text-xs font-semibold hover:bg-[var(--cm-surface-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{dict.buttons.showAnswer}</span>
              </button>

              {!isLastItem && (
                <button
                  type="button"
                  data-testid="retry-next-btn"
                  disabled={isChecking}
                  onClick={onNextMistake}
                  className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] text-xs font-semibold hover:text-[var(--cm-text)] disabled:opacity-50 whitespace-nowrap"
                >
                  <span>{dict.buttons.nextMistake}</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              data-testid="retry-next-btn"
              onClick={onNextMistake}
              className="cm-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90 whitespace-nowrap"
            >
              <span>{isLastItem ? dict.buttons.finish : dict.buttons.nextMistake}</span>
              <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

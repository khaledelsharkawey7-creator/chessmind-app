import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Globe,
  Loader2,
  Sparkles,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage, PlayerColor } from '../types/chess';
import {
  CourseEngineMode,
  LichessExplorerBracketId,
  OpeningCourse,
} from '../data/openings/types';
import {
  AdoptVariationEligibility,
  CourseGenerationProgress,
  generateAdoptedOpeningCourse,
  LICHESS_BRACKET_OPTIONS,
  resolveRecommendedLichessBracket,
} from '../services/openingCourseGenerator';

export interface CourseBuilderModalProps {
  isOpen: boolean;
  language: AppLanguage;
  eligibility: AdoptVariationEligibility;
  defaultUserColor: PlayerColor;
  existingAdoptedCourse: OpeningCourse | null;
  personalGames: readonly AnalyzedGame[];
  onClose: () => void;
  onCourseGenerated: (course: OpeningCourse) => Promise<void> | void;
}

export const CourseBuilderModal: React.FC<CourseBuilderModalProps> = ({
  isOpen,
  language,
  eligibility,
  defaultUserColor,
  existingAdoptedCourse,
  personalGames,
  onClose,
  onCourseGenerated,
}) => {
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  const recommendedBracket = useMemo(
    () => resolveRecommendedLichessBracket(personalGames),
    [personalGames]
  );

  // Step 1: If an existing "In Progress" adopted course exists, show explicit replacement confirmation first
  const [step, setStep] = useState<'confirm_replace' | 'configure' | 'generating'>(
    existingAdoptedCourse ? 'confirm_replace' : 'configure'
  );
  const [selectedColor, setSelectedColor] = useState<PlayerColor>(defaultUserColor);
  const [engineMode, setEngineMode] = useState<CourseEngineMode>('fast');
  const [selectedBracket, setSelectedBracket] = useState<LichessExplorerBracketId>(
    recommendedBracket.bracket
  );
  const [progress, setProgress] = useState<CourseGenerationProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync modal defaults when reopened; abort in-flight generation if closed (e.g. hardware Back)
  useEffect(() => {
    if (!isOpen) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      return;
    }
    setStep(existingAdoptedCourse ? 'confirm_replace' : 'configure');
    setSelectedColor(defaultUserColor);
    setSelectedBracket(recommendedBracket.bracket);
    setProgress(null);
    setErrorMsg(null);
  }, [isOpen, existingAdoptedCourse, defaultUserColor, recommendedBracket.bracket]);

  // Ensure abort on unmount so Stockfish & fetch never leak in background
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const targetName = isAr ? eligibility.openingNameAr : eligibility.openingNameEn;
  const oldName = existingAdoptedCourse?.title[language] || '';

  const handleCancelGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStep('configure');
    setProgress(null);
  };

  const handleStartGeneration = async () => {
    setErrorMsg(null);
    setStep('generating');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await generateAdoptedOpeningCourse({
        trunkMovesSan: eligibility.trunkMovesSan,
        userColor: selectedColor,
        engineMode,
        explorerBracket: selectedBracket,
        openingEco: eligibility.eco,
        openingNameAr: eligibility.openingNameAr,
        openingNameEn: eligibility.openingNameEn,
        openingIdeaAr: eligibility.ideaAr,
        openingIdeaEn: eligibility.ideaEn,
        canonicalOpeningId: eligibility.canonicalId,
        personalGames,
        signal: controller.signal,
        onProgress: (p) => {
          setProgress(p);
        },
      });

      if (controller.signal.aborted) return;
      abortControllerRef.current = null;
      await onCourseGenerated(result.course);
    } catch (err: any) {
      if (controller.signal.aborted || err?.name === 'AbortError') {
        return;
      }
      setErrorMsg(
        isAr
          ? 'تعذّر إكمال تجهيز الكرت. تأكد من الموقف وحاول مرة أخرى.'
          : 'Could not complete course generation. Please try again.'
      );
      setStep('configure');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      data-testid="course-builder-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--cm-border-strong)] bg-[var(--cm-card-elevated)] text-[var(--cm-text)] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-sm sm:text-base font-extrabold truncate">
              {step === 'confirm_replace'
                ? isAr
                  ? 'تأكيد استبدال التفريع قيد التعلم'
                  : 'Replace Current Variation?'
                : step === 'generating'
                ? isAr
                  ? 'جارٍ تجهيز كرت الافتتاح الذكي'
                  : 'Building Smart Opening Card'
                : isAr
                ? 'تجهيز كرت التعلم الشخصي'
                : 'Configure Opening Course'}
            </h2>
          </div>

          {step !== 'generating' && (
            <button
              type="button"
              data-testid="course-builder-close-btn"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="p-1.5 rounded-lg text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Detected Variation Pill */}
          <div className="p-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  dir="ltr"
                  className="px-1.5 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--accent-border)] font-mono text-[10px] font-bold text-[var(--accent)]"
                >
                  {eligibility.eco}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-[var(--cm-text)] truncate">
                  {targetName}
                </span>
              </div>
              <p
                dir="ltr"
                className="mt-1 font-mono text-[11px] text-[var(--cm-text-muted)] truncate"
              >
                {eligibility.trunkMovesSan
                  .map((s, idx) =>
                    idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.${s}` : s
                  )
                  .join(' ')}
              </p>
            </div>
          </div>

          {/* STEP 1: Confirm Replacement of Active "In Progress" Course */}
          {step === 'confirm_replace' && existingAdoptedCourse && (
            <div
              data-testid="replace-active-course-confirm"
              className="space-y-4"
            >
              <div className="p-4 rounded-xl border border-[var(--sem-warn-border)]/50 bg-[var(--sem-warn-bg)] flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[var(--sem-warn-text)] shrink-0 mt-0.5" />
                <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed">
                  <p className="font-bold text-[var(--sem-warn-text)]">
                    {isAr
                      ? `يوجد لديك تفريع قيد التعلم حالياً (${oldName}). هل تريد استبداله بـ (${targetName})؟`
                      : `You already have a variation in progress (${oldName}). Do you want to replace it with (${targetName})?`}
                  </p>
                  <p className="text-xs text-[var(--cm-text-muted)]">
                    {isAr
                      ? 'يحتفظ التطبيق بكرت واحد فقط «قيد التعلم» في كل مرة لضمان التركيز والإتقان، دون المساس بالكروت الجاهزة مثل الصقلي المغلق.'
                      : 'ChessMind keeps one active "In Progress" custom card at a time so you can stay focused. Built-in courses like the Closed Sicilian remain untouched.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  data-testid="confirm-replace-cancel-btn"
                  onClick={onClose}
                  className="cm-press px-4 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  data-testid="confirm-replace-proceed-btn"
                  onClick={() => setStep('configure')}
                  className="cm-press px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-extrabold hover:opacity-90"
                >
                  {isAr ? 'تأكيد الاستبدال' : 'Confirm Replace'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Configure 3 Course Settings */}
          {step === 'configure' && (
            <div className="space-y-4">
              {/* Setting 1: Color to Learn */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[var(--cm-text)] block">
                  {isAr
                    ? '1. اللون الذي ستتعلّمه'
                    : '1. Color You Want to Learn'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['white', 'black'] as const).map((clr) => {
                    const active = selectedColor === clr;
                    return (
                      <button
                        key={clr}
                        type="button"
                        data-testid={`builder-color-${clr}`}
                        onClick={() => setSelectedColor(clr)}
                        className={`cm-press p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]'
                            : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full border ${
                            clr === 'white'
                              ? 'bg-white border-neutral-400'
                              : 'bg-neutral-900 border-neutral-500'
                          }`}
                        />
                        <span>
                          {clr === 'white'
                            ? isAr
                              ? 'الأبيض'
                              : 'White'
                            : isAr
                            ? 'الأسود'
                            : 'Black'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Setting 2: Stockfish Accuracy & Speed */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[var(--cm-text)] flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>
                    {isAr
                      ? '2. مستوى دقة وسرعة Stockfish'
                      : '2. Stockfish Accuracy & Speed'}
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="builder-mode-fast"
                    onClick={() => setEngineMode('fast')}
                    className={`cm-press text-start p-3 rounded-xl border space-y-1 transition-colors ${
                      engineMode === 'fast'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-border)]'
                        : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--cm-text)]">
                      <Zap className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{isAr ? 'سريع (عمق ~14)' : 'Fast (Depth ~14)'}</span>
                    </div>
                    <p className="text-[11px] text-[var(--cm-text-muted)] leading-snug">
                      {isAr
                        ? 'سريع وخفيف ومناسب جداً للموبايل والتجهيز الفوري.'
                        : 'Quick and lightweight — ideal for mobile & fast setup.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid="builder-mode-precise"
                    onClick={() => setEngineMode('precise')}
                    className={`cm-press text-start p-3 rounded-xl border space-y-1 transition-colors ${
                      engineMode === 'precise'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-border)]'
                        : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--cm-text)]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sem-good-text)]" />
                      <span>
                        {isAr ? 'دقيق (عمق 17–18)' : 'Precise (Depth 17–18)'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--cm-text-muted)] leading-snug">
                      {isAr
                        ? 'دقة افتتاحية عالية مع استغلال PV وتأكيد النهايات على عمق 15–16.'
                        : 'High opening precision with PV reuse & depth 15–16 endpoint checks.'}
                    </p>
                  </button>
                </div>
              </div>

              {/* Setting 3: Human Moves Source (Lichess Explorer Bracket) */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[var(--cm-text)] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>
                    {isAr
                      ? '3. مصدر نقلات البشر (Lichess Explorer)'
                      : '3. Human Moves Source (Lichess Explorer)'}
                  </span>
                </label>

                {recommendedBracket.detectedRating !== null && (
                  <div className="px-3 py-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[11px] text-[var(--cm-text-muted)] flex items-start gap-2">
                    <Globe className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>
                      {recommendedBracket.detectedPlatform === 'chess.com'
                        ? isAr
                          ? `تم اكتشاف تقييمك ~${recommendedBracket.detectedRating} على Chess.com ← تم اختيار شريحة ${recommendedBracket.bracket} على Lichess تلقائياً (مع مراعاة فارق التقييم +${recommendedBracket.chessComOffsetApplied}).`
                          : `Detected ~${recommendedBracket.detectedRating} on Chess.com → auto-matched to Lichess ${recommendedBracket.bracket} bracket (+${recommendedBracket.chessComOffsetApplied} platform offset).`
                        : isAr
                        ? `تم اكتشاف تقييمك ~${recommendedBracket.detectedRating} على Lichess ← تم اختيار شريحة ${recommendedBracket.bracket} تلقائياً.`
                        : `Detected ~${recommendedBracket.detectedRating} on Lichess → auto-selected ${recommendedBracket.bracket} bracket.`}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {LICHESS_BRACKET_OPTIONS.map((opt) => {
                    const active = selectedBracket === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`builder-bracket-${opt.id}`}
                        onClick={() => setSelectedBracket(opt.id)}
                        className={`cm-press px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]'
                            : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
                        }`}
                      >
                        {isAr ? opt.labelAr : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl border border-[var(--sem-bad-border)]/45 bg-[var(--sem-bad-bg)] text-xs font-bold text-[var(--sem-bad-text)]">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cm-border)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="cm-press px-4 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-xs font-bold text-[var(--cm-text)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  data-testid="builder-start-generate-btn"
                  onClick={handleStartGeneration}
                  className="cm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-xs font-extrabold hover:opacity-90 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'ابدأ تجهيز الكرت' : 'Build Course Card'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Live Progress + Cancel */}
          {step === 'generating' && (
            <div data-testid="course-builder-progress" className="space-y-4 py-2">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-extrabold text-[var(--cm-text)]">
                    {progress
                      ? isAr
                        ? progress.stageLabelAr
                        : progress.stageLabelEn
                      : isAr
                      ? 'جارٍ بدء التجهيز...'
                      : 'Starting generation...'}
                  </p>
                  <p className="text-[11px] text-[var(--cm-text-muted)] mt-0.5">
                    {isAr
                      ? 'يتم دمج مبارياتك الشخصية + نقلات البشر + فحص الفخاخ وتدقيق Stockfish.'
                      : 'Combining your games, human moves, trap detection, and Stockfish verification.'}
                  </p>
                </div>
                <span className="font-mono text-xs font-extrabold text-[var(--accent)] tabular-nums shrink-0">
                  {progress?.percent ?? 5}%
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                  style={{ width: `${Math.max(5, progress?.percent ?? 5)}%` }}
                />
              </div>

              {progress?.usedOfflineFallback && (
                <div className="px-3 py-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[11px] text-[var(--cm-text-muted)] flex items-center gap-2">
                  <WifiOff className="w-3.5 h-3.5 text-[var(--sem-warn-text)] shrink-0" />
                  <span>
                    {isAr
                      ? 'يعمل التجهيز الآن بالبديل الأوفلاين (قاعدة ECO الشاملة + Stockfish المحلي).'
                      : 'Running on complete offline fallback (ECO library + local Stockfish).'}
                  </span>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-[var(--cm-border)]">
                <button
                  type="button"
                  data-testid="builder-cancel-generation-btn"
                  onClick={handleCancelGeneration}
                  className="cm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--sem-bad-border)]/50 bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] hover:opacity-90 text-xs font-extrabold"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إلغاء التجهيز' : 'Cancel Generation'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

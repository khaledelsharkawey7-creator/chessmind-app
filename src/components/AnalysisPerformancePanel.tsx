import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Database,
  Gauge,
  Pause,
  Play,
  Smartphone,
  Timer,
  X,
} from 'lucide-react';
import {
  AnalysisPerformanceSnapshot,
  formatEtaDuration,
  formatNps,
  PerformancePanelMode,
  resolveVisibleProgressText,
} from '../utils/analysisPoolConfig';

interface AnalysisPerformancePanelProps {
  mode: Exclude<PerformancePanelMode, 'hidden'>;
  isAr: boolean;
  isAnalyzing: boolean;
  isPaused: boolean;
  isNativeBackgroundMode?: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  progressText: string;
  telemetry: AnalysisPerformanceSnapshot | null;
  depth?: number;
  activeWorkers?: number;
  configuredWorkers: number;
  completedCount: number;
  totalToAnalyze: number;
  onTogglePause: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
}

export const AnalysisPerformancePanel: React.FC<AnalysisPerformancePanelProps> = ({
  mode,
  isAr,
  isAnalyzing,
  isPaused,
  isNativeBackgroundMode = false,
  wakeLockActive,
  wakeLockSupported,
  progressText,
  telemetry,
  depth = 14,
  activeWorkers: activeWorkersProp,
  configuredWorkers,
  completedCount,
  totalToAnalyze,
  onTogglePause,
  onCancel,
  onDismiss,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const prevAnalyzingRef = useRef<boolean>(isAnalyzing);

  // Auto-collapse details whenever analysis starts or transitions from active -> completed
  useEffect(() => {
    const wasAnalyzing = prevAnalyzingRef.current;
    if (wasAnalyzing !== isAnalyzing) {
      setIsExpanded(false);
    }
    prevAnalyzingRef.current = isAnalyzing;
  }, [isAnalyzing]);

  const analyzed = telemetry?.analyzedCount ?? completedCount;
  const total = telemetry?.totalCount ?? totalToAnalyze;
  const pct = total > 0 ? Math.min(100, Math.round((analyzed / total) * 100)) : 0;
  const activeDepth = telemetry?.depth ?? depth;
  const maxWorkers = configuredWorkers;
  const activeWorkers =
    typeof activeWorkersProp === 'number'
      ? Math.max(0, Math.min(maxWorkers, activeWorkersProp))
      : isAnalyzing
      ? Math.max(0, Math.min(maxWorkers, telemetry?.activeWorkers ?? 0))
      : 0;
  const visibleProgressText = resolveVisibleProgressText(
    progressText,
    isAnalyzing
  );

  const renderDetailedBody = (showHeader: boolean) => (
    <div
      data-testid="perf-details-body"
      className={showHeader ? 'space-y-3' : 'px-3.5 pb-3.5 pt-2.5 border-t border-[var(--cm-border)] space-y-3'}
    >
      {/* Header row with title, active workers count, Wake Lock badge, and Pause/Cancel */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {showHeader ? (
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
            <h2
              data-testid="perf-panel-title"
              className="text-xs sm:text-sm font-bold text-[var(--cm-text)]"
            >
              {isAr
                ? `أداء التحليل المتوازي (عمق ${activeDepth})`
                : `Parallel Analysis Performance (Depth ${activeDepth})`}
            </h2>
            <span
              data-testid="perf-active-workers-badge"
              className="px-2 py-0.5 rounded bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] text-[11px] font-mono font-bold whitespace-nowrap"
            >
              {isAr
                ? `عمال نشطون: ${activeWorkers}/${maxWorkers}`
                : `Workers: ${activeWorkers}/${maxWorkers}`}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 min-w-0 text-[11px] font-mono text-[var(--cm-text-muted)]">
            <span>
              {isAr
                ? `عمق ${activeDepth}`
                : `Depth ${activeDepth}`}
            </span>
            <span
              data-testid="perf-active-workers-badge"
              className="px-2 py-0.5 rounded bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] font-bold whitespace-nowrap"
            >
              {isAr
                ? `عمال نشطون: ${activeWorkers}/${maxWorkers}`
                : `Workers: ${activeWorkers}/${maxWorkers}`}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {isAnalyzing && (
            <span
              data-testid="wake-lock-badge"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] text-[11px] font-mono"
            >
              <Smartphone className="w-3 h-3" />
              <span>
                {wakeLockActive
                  ? isAr
                    ? 'إبقاء الشاشة نشطة: مفعّل'
                    : 'Wake Lock: ON'
                  : wakeLockSupported
                  ? isAr
                    ? 'إبقاء الشاشة نشطة: جاهز'
                    : 'Wake Lock: Ready'
                  : isAr
                  ? 'إبقاء الشاشة نشطة: غير مدعوم'
                  : 'Wake Lock: N/A'}
              </span>
            </span>
          )}

          {isAnalyzing && (
            <>
              <button
                type="button"
                data-testid="analysis-pause-btn"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] cm-press"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استكمال' : 'Resume'}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="analysis-cancel-btn"
                onClick={onCancel}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border border-[#B91C1C] text-[#B91C1C] dark:text-[#F87171] cm-press"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Idle placeholder inside Accounts & Fetch when no session has run yet */}
      {!isAnalyzing && !telemetry && !visibleProgressText && (
        <div className="text-xs text-[var(--cm-text-muted)] flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
          <span>
            {isAr
              ? `جاهز للتحليل المتوازي (${maxWorkers === 1 ? 'عامل واحد' : maxWorkers <= 10 ? `${maxWorkers} عمال` : `${maxWorkers} عامل`} · عمق ${activeDepth}) — ابدأ الجلب أو ارفع ملف PGN لمتابعة الأداء المباشر.`
              : `Ready for parallel analysis (${maxWorkers} ${maxWorkers === 1 ? 'worker' : 'workers'} · Depth ${activeDepth}) — start Fetch & Analyze or upload a PGN to monitor live speed.`}
          </span>
        </div>
      )}

      {/* Archive foreground / native background notice during analysis */}
      {isAnalyzing && (
        <div
          role="note"
          data-testid="archive-foreground-notice"
          className="px-3 py-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[11px] sm:text-xs text-[var(--cm-text)] flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-[var(--cm-accent)] shrink-0 mt-0.5" />
          <span>
            {isNativeBackgroundMode
              ? isAr
                ? 'يعمل محرك Stockfish الأصلي (ARM64) داخل خدمة أندرويد مستقلة — يستمر التحليل بأمان في الخلفية حتى عند إطفاء الشاشة.'
                : 'Native ARM64 Stockfish is running in an independent Android Foreground Service — analysis continues safely even with the screen off.'
              : isAr
              ? 'أبقِ التطبيق مفتوحاً في المقدمة والشاشة شغالة ووصّل الشاحن للحصول على أقصى سرعة بدون توقف.'
              : 'Keep the app open in the foreground with the screen awake and charger connected for maximum uninterrupted speed.'}
          </span>
        </div>
      )}

      {/* Status text + progress bar */}
      {visibleProgressText && (
        <div className="text-xs text-[var(--cm-text-muted)] flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
          <span className="[overflow-wrap:anywhere]">{visibleProgressText}</span>
        </div>
      )}

      {total > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--cm-text-muted)] tabular-nums">
            <span>
              {isAr
                ? `المحلّل: ${analyzed} من ${total} مباراة`
                : `Analyzed: ${analyzed} / ${total} ${total === 1 ? 'game' : 'games'}`}
            </span>
            <span className="font-bold text-[var(--cm-text)]">{pct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden border border-[var(--cm-border)]">
            <div
              className="h-full bg-[var(--cm-accent)] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Key KPI Grid: Games progress, Avg time/game, Games/hour, ETA, Total NPS / Cache */}
      {telemetry && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs tabular-nums">
          <div className="p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]">
            <div className="text-[11px] text-[var(--cm-text-muted)]">
              {isAr ? 'المباريات المحللة' : 'Games Done'}
            </div>
            <div data-testid="perf-games-count" className="mt-0.5 font-mono font-bold text-sm text-[var(--cm-text)]">
              {analyzed} / {total}
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]">
            <div className="text-[11px] text-[var(--cm-text-muted)] flex items-center gap-1">
              <Timer className="w-3 h-3" />
              <span>{isAr ? 'متوسط وقت المباراة' : 'Avg / Game'}</span>
            </div>
            <div data-testid="perf-avg-sec" className="mt-0.5 font-mono font-bold text-sm text-[var(--cm-text)]">
              {telemetry.avgSecPerGame !== null
                ? isAr
                  ? `${telemetry.avgSecPerGame} ث`
                  : `${telemetry.avgSecPerGame}s`
                : '—'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]">
            <div className="text-[11px] text-[var(--cm-text-muted)] flex items-center gap-1">
              <Gauge className="w-3 h-3" />
              <span>{isAr ? 'مباريات في الساعة' : 'Games / Hour'}</span>
            </div>
            <div data-testid="perf-games-per-hour" className="mt-0.5 font-mono font-bold text-sm text-[var(--cm-text)]">
              {telemetry.gamesPerHour !== null
                ? isAr
                  ? `${telemetry.gamesPerHour} /ساعة`
                  : `${telemetry.gamesPerHour} /h`
                : '—'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]">
            <div className="text-[11px] text-[var(--cm-text-muted)]">
              {isAr ? 'الوقت المتبقي التقديري' : 'Estimated ETA'}
            </div>
            <div data-testid="perf-eta" className="mt-0.5 font-mono font-bold text-sm text-[var(--cm-text)]">
              {isAnalyzing
                ? formatEtaDuration(telemetry.etaSeconds, isAr)
                : isAr
                ? 'مكتمل'
                : 'Done'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] col-span-2 sm:col-span-1">
            <div className="text-[11px] text-[var(--cm-text-muted)] flex items-center gap-1">
              <Database className="w-3 h-3" />
              <span>
                {telemetry.cacheEnabled
                  ? isAr
                    ? 'الكاش (إصابة / جديد)'
                    : 'Cache (Hit / Miss)'
                  : isAr
                  ? 'سرعة الإجمالي'
                  : 'Total Speed'}
              </span>
            </div>
            <div data-testid="perf-total-nps" className="mt-0.5 font-mono font-bold text-sm text-[var(--cm-text)]" dir="ltr">
              {telemetry.cacheEnabled
                ? `${telemetry.cacheHits} / ${telemetry.cacheMisses}`
                : formatNps(telemetry.totalNps)}
            </div>
          </div>
        </div>
      )}

      {/* Per-worker live status & NPS grid */}
      {telemetry && telemetry.workers.length > 0 && (
        <div
          data-testid="perf-workers-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1"
        >
          {telemetry.workers.map((w) => {
            const statusLabel =
              w.status === 'analyzing'
                ? isAr
                  ? 'يحلل'
                  : 'Analyzing'
                : w.status === 'initializing'
                ? isAr
                  ? 'جاري التشغيل'
                  : 'Starting'
                : w.status === 'paused'
                ? isAr
                  ? 'متوقف مؤقتاً'
                  : 'Paused'
                : w.status === 'done'
                ? isAr
                  ? 'منتهٍ'
                  : 'Done'
                : isAr
                ? 'جاهز'
                : 'Idle';

            return (
              <div
                key={w.workerId}
                data-testid={`perf-worker-card-${w.workerId}`}
                className="px-2.5 py-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[var(--cm-text)] flex items-center gap-1.5">
                    <span>{isAr ? `عامل #${w.workerId}` : `Worker #${w.workerId}`}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--cm-border)] text-[10px]">
                      {statusLabel}
                    </span>
                  </div>
                  <div className="text-[var(--cm-text-muted)] truncate mt-0.5">
                    {w.gameId
                      ? `${w.gameId}${w.totalPlies > 0 ? ` · ${w.ply}/${w.totalPlies}` : ''}`
                      : isAr
                      ? 'بانتظار المباراة التالية'
                      : 'Waiting for game'}
                  </div>
                </div>
                <div className="text-end shrink-0">
                  <div className="font-bold text-[var(--cm-text)]" dir="ltr">
                    {formatNps(w.nps)}
                  </div>
                  {telemetry.cacheEnabled && w.cacheHits > 0 && (
                    <div className="text-[10px] text-[var(--cm-text-muted)]">
                      {isAr ? `كاش: ${w.cacheHits}` : `cache: ${w.cacheHits}`}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Embedded mode: full accessible panel inside Accounts & Fetch
  if (mode === 'embedded') {
    return (
      <section
        data-testid="analysis-performance-panel"
        data-mode="embedded"
        data-depth={activeDepth}
        aria-label={isAr ? 'لوحة أداء التحليل' : 'Analysis Performance Panel'}
        className="p-4 rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] shadow-xs cm-panel-slide"
      >
        {renderDetailedBody(true)}
      </section>
    );
  }

  // Compact Active / Completed Banner Mode across main tabs
  const isCompletedMode = mode === 'compact-completed';

  const compactSummaryText = isCompletedMode
    ? total > 0
      ? isAr
        ? `مكتمل • ${analyzed}/${total} مباراة • ${pct}%`
        : `Done • ${analyzed}/${total} ${total === 1 ? 'game' : 'games'} • ${pct}%`
      : isAr
      ? `مكتمل • ${progressText || 'اكتمل التحليل'}`
      : `Done • ${progressText || 'Analysis complete'}`
    : total > 0
    ? isAr
      ? `${isPaused ? 'متوقف' : 'جاري التحليل'}: ${analyzed}/${total} مباراة • ${pct}% • العمال: ${activeWorkers}/${maxWorkers}`
      : `${isPaused ? 'Paused' : 'Analyzing'}: ${analyzed}/${total} ${total === 1 ? 'game' : 'games'} • ${pct}% • Workers: ${activeWorkers}/${maxWorkers}`
    : isAr
    ? `${isPaused ? 'متوقف' : 'جاري التحليل'}... • العمال: ${activeWorkers}/${maxWorkers}`
    : `${isPaused ? 'Paused' : 'Analyzing'}... • Workers: ${activeWorkers}/${maxWorkers}`;

  return (
    <section
      data-testid="analysis-compact-bar"
      data-mode={mode}
      data-depth={activeDepth}
      aria-label={isAr ? 'شريط حالة التحليل' : 'Analysis status bar'}
      className="rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] shadow-xs overflow-hidden cm-panel-slide"
    >
      {/* Compact single-line header row */}
      <div className="px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          {isCompletedMode ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
          ) : (
            <Activity
              className={`w-4 h-4 text-[var(--cm-accent)] shrink-0 ${
                isPaused ? '' : 'animate-pulse'
              }`}
            />
          )}
          <span
            data-testid="perf-compact-summary"
            className="text-[11px] sm:text-xs font-semibold text-[var(--cm-text)] truncate tabular-nums tracking-tight"
          >
            {compactSummaryText}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="perf-expand-toggle"
            aria-expanded={isExpanded}
            aria-label={
              isExpanded
                ? isAr
                  ? 'طي تفاصيل التحليل'
                  : 'Collapse analysis details'
                : isAr
                ? 'عرض تفاصيل التحليل'
                : 'Expand analysis details'
            }
            onClick={() => setIsExpanded((prev) => !prev)}
            className="p-1.5 rounded-lg text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface-alt)] transition-colors cm-press"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isCompletedMode && onDismiss && (
            <button
              type="button"
              data-testid="perf-dismiss-btn"
              aria-label={isAr ? 'إغلاق ملخص التحليل' : 'Dismiss analysis summary'}
              onClick={onDismiss}
              className="p-1.5 rounded-lg text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface-alt)] transition-colors cm-press"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Slim integrated progress strip while analyzing */}
      {!isCompletedMode && total > 0 && !isExpanded && (
        <div className="w-full h-1 bg-[var(--cm-surface-alt)]">
          <div
            className="h-full bg-[var(--cm-accent)] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {/* Optional expandable full worker/KPI details */}
      {isExpanded && renderDetailedBody(false)}
    </section>
  );
};

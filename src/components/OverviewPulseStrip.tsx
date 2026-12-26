import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import { computeAccuracyPulse } from '../utils/phase2Commands';
import { formatGamesCount, isolateRtlLtrTokens } from '../utils/i18nHelpers';

interface OverviewPulseStripProps {
  games: readonly AnalyzedGame[];
  pendingPuzzlesCount: number;
  language: AppLanguage;
  onOpenPuzzles: () => void;
  onOpenFetch: () => void;
}

export const OverviewPulseStrip: React.FC<OverviewPulseStripProps> = ({
  games,
  pendingPuzzlesCount,
  language,
  onOpenPuzzles,
  onOpenFetch,
}) => {
  const isAr = language === 'ar';
  const pulse = useMemo(() => computeAccuracyPulse(games, 15, 136, 30), [games]);

  if (!pulse) return null;

  const isImproving = pulse.deltaAcc !== null && pulse.deltaAcc > 0.4;
  const isDeclining = pulse.deltaAcc !== null && pulse.deltaAcc < -0.4;
  const strokeColor = isImproving
    ? 'var(--sem-good-border)'
    : isDeclining
    ? 'var(--sem-bad-border)'
    : 'var(--accent)';

  const windowLabel = isAr
    ? pulse.isRatedOnly
      ? `آخر ${formatGamesCount(pulse.windowCount, 'ar')} مصنفة`
      : `آخر ${formatGamesCount(pulse.windowCount, 'ar')}`
    : pulse.isRatedOnly
    ? `Last ${pulse.windowCount} rated`
    : `Last ${pulse.windowCount} games`;

  return (
    <section
      data-testid="overview-pulse-strip"
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'نبض الأداء الأخير' : 'Recent accuracy pulse'}
      className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2 shadow-2xs flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
    >
      {/* Sparkline + Window Label */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <Activity className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span className="text-[11px] font-bold text-[var(--cm-text-muted)] whitespace-nowrap">
            {isolateRtlLtrTokens(windowLabel, isAr)}
          </span>
        </div>

        <svg
          width="136"
          height="30"
          viewBox="0 0 136 30"
          className="shrink-0 overflow-visible"
          role="img"
          aria-label={
            isAr
              ? `مخطط دقة آخر ${pulse.windowCount} مباريات من ${pulse.minAcc}% إلى ${pulse.maxAcc}%`
              : `Accuracy trend across last ${pulse.windowCount} games (${pulse.minAcc}%–${pulse.maxAcc}%)`
          }
        >
          {pulse.areaPath && (
            <path
              d={pulse.areaPath}
              fill={strokeColor}
              fillOpacity="0.14"
            />
          )}
          {pulse.points.length >= 2 && (
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pulse.polyline}
            />
          )}
          {pulse.points.map((pt, idx) => (
            <circle
              key={pt.gameId}
              cx={pt.x}
              cy={pt.y}
              r={idx === pulse.points.length - 1 ? 2.8 : 1.7}
              fill={
                pt.result === 'win'
                  ? 'var(--sem-good-border)'
                  : pt.result === 'loss'
                  ? 'var(--sem-bad-border)'
                  : 'var(--cm-text-muted)'
              }
            >
              <title>
                {pt.opponentName
                  ? `${pt.opponentName}: ${pt.accuracy}%`
                  : `${pt.accuracy}%`}
              </title>
            </circle>
          ))}
        </svg>
      </div>

      {/* Compact Pulse Stats & Action Pill */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] [font-variant-numeric:tabular-nums]">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70">
          <span className="text-[var(--cm-text-muted)]">{isAr ? 'الدقة:' : 'Acc:'}</span>
          <strong dir="ltr" className="font-mono font-bold text-[var(--cm-text)]">
            {pulse.avgAccuracy}%
          </strong>
        </span>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70">
          <span className="text-[var(--cm-text-muted)]">{isAr ? 'النقاط:' : 'Score:'}</span>
          <strong dir="ltr" className="font-mono font-bold text-[var(--cm-text)]">
            {pulse.scorePct}%
          </strong>
        </span>

        {pulse.deltaAcc !== null && (
          <span
            data-testid="overview-pulse-delta"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono font-bold ${
              isImproving
                ? 'border-[var(--sem-good-border)]/40 bg-[var(--sem-good-bg)] text-[var(--sem-good-text)]'
                : isDeclining
                ? 'border-[var(--sem-bad-border)]/40 bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)]'
                : 'border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 text-[var(--cm-text-muted)]'
            }`}
            dir="ltr"
            style={{ unicodeBidi: 'isolate' }}
          >
            {isImproving ? (
              <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : isDeclining ? (
              <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : null}
            <span>
              {pulse.deltaAcc > 0 ? `+${pulse.deltaAcc}%` : `${pulse.deltaAcc}%`}
            </span>
          </span>
        )}

        {pulse.fallbackCount > 0 ? (
          <button
            type="button"
            data-testid="overview-pulse-fallback-btn"
            onClick={onOpenFetch}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--sem-warn-border)]/45 bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] font-bold hover:opacity-90 cm-press whitespace-nowrap"
          >
            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>
              {isAr
                ? `${pulse.fallbackCount} بتقييم احتياطي`
                : `${pulse.fallbackCount} fallback`}
            </span>
          </button>
        ) : pendingPuzzlesCount > 0 ? (
          <button
            type="button"
            data-testid="overview-pulse-puzzles-btn"
            onClick={onOpenPuzzles}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-bold hover:opacity-90 cm-press whitespace-nowrap"
          >
            <Target className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>
              {isAr
                ? `${pendingPuzzlesCount} تمرين جاهز`
                : `${pendingPuzzlesCount} puzzles due`}
            </span>
          </button>
        ) : null}
      </div>
    </section>
  );
};

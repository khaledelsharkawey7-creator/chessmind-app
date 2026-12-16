import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { AnalyzedMove, AppLanguage, PlayerColor } from '../types/chess';
import {
  buildEvalChartPoints,
  clientXToChartPly,
  shouldLockHorizontalScrub,
} from '../utils/evalChartLogic';

interface EvaluationChartProps {
  moves: AnalyzedMove[];
  userColor: PlayerColor;
  currentPly: number;
  onSelectPly: (ply: number, isScrubbing?: boolean) => void;
  onScrubStateChange?: (isScrubbing: boolean) => void;
  language?: AppLanguage;
  className?: string;
}

const CHART_W = 400;
const CHART_H = 88;
const PAD_Y = 6;

export const EvaluationChart: React.FC<EvaluationChartProps> = ({
  moves,
  userColor,
  currentPly,
  onSelectPly,
  onScrubStateChange,
  language = 'ar',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerScrubbingRef = useRef<boolean>(false);
  const touchStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    intent: 'horizontal' | 'vertical' | 'undecided';
  }>({ active: false, startX: 0, startY: 0, intent: 'undecided' });
  const lastEmittedPlyRef = useRef<number>(currentPly);
  const onSelectPlyRef = useRef(onSelectPly);
  onSelectPlyRef.current = onSelectPly;
  const onScrubStateChangeRef = useRef(onScrubStateChange);
  onScrubStateChangeRef.current = onScrubStateChange;

  const points = useMemo(
    () => buildEvalChartPoints(moves, userColor),
    [moves, userColor]
  );

  const totalPlies = moves.length;

  useEffect(() => {
    lastEmittedPlyRef.current = currentPly;
  }, [currentPly]);

  const emitPlyAtClientX = useCallback(
    (clientX: number, isScrubbing: boolean) => {
      const el = containerRef.current;
      if (!el || totalPlies <= 0) return;
      const rect = el.getBoundingClientRect();
      const targetPly = clientXToChartPly(
        clientX,
        rect.left,
        rect.width,
        totalPlies
      );
      if (targetPly !== lastEmittedPlyRef.current) {
        lastEmittedPlyRef.current = targetPly;
        onSelectPlyRef.current(targetPly, isScrubbing);
      }
    },
    [totalPlies]
  );

  // Native non-passive touch listeners so vertical page scrolling works smoothly (`touch-action: pan-y`)
  // while horizontal dragging scrubs moves live with zero Chromium passive-event warnings.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || totalPlies <= 0) return;
      const t = e.touches[0];
      touchStateRef.current = {
        active: true,
        startX: t.clientX,
        startY: t.clientY,
        intent: 'undecided',
      };
      emitPlyAtClientX(t.clientX, false);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const st = touchStateRef.current;
      if (!st.active || e.touches.length !== 1) return;
      const t = e.touches[0];

      if (st.intent === 'undecided') {
        st.intent = shouldLockHorizontalScrub(
          t.clientX - st.startX,
          t.clientY - st.startY,
          6
        );
      }

      if (st.intent === 'vertical') {
        // Yield cleanly to vertical page scrolling
        return;
      }

      if (st.intent === 'horizontal') {
        if (e.cancelable) {
          e.preventDefault();
        }
        onScrubStateChangeRef.current?.(true);
        emitPlyAtClientX(t.clientX, true);
      }
    };

    const handleTouchEnd = () => {
      if (touchStateRef.current.intent === 'horizontal') {
        onScrubStateChangeRef.current?.(false);
      }
      touchStateRef.current.active = false;
      touchStateRef.current.intent = 'undecided';
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [totalPlies, emitPlyAtClientX]);

  // Mouse/pen pointer scrubbing (touch handled natively above to preserve pan-y)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || totalPlies <= 0) return;
    pointerScrubbingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    emitPlyAtClientX(e.clientX, false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !pointerScrubbingRef.current) return;
    onScrubStateChangeRef.current?.(true);
    emitPlyAtClientX(e.clientX, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (pointerScrubbingRef.current) {
      onScrubStateChangeRef.current?.(false);
    }
    pointerScrubbingRef.current = false;
  };

  const { linePath, areaPath, activePoint, errorMarkers } = useMemo(() => {
    const usableH = CHART_H - PAD_Y * 2;
    const xFor = (ply: number) =>
      totalPlies > 0 ? (ply / totalPlies) * CHART_W : 0;
    const yFor = (winPct: number) =>
      PAD_Y + ((100 - winPct) / 100) * usableH;

    const coords = points.map((pt) => ({
      ...pt,
      x: xFor(pt.ply),
      y: yFor(pt.whiteWinPct),
    }));

    const line = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
    const area =
      coords.length > 0
        ? `${line} L${CHART_W},${CHART_H} L0,${CHART_H} Z`
        : '';

    const clampedIdx = Math.max(0, Math.min(coords.length - 1, currentPly));
    const active = coords[clampedIdx] || coords[0];

    const markers = coords.filter(
      (c) =>
        c.ply > 0 &&
        (c.classification === 'Blunder' || c.classification === 'Mistake')
    );

    return {
      linePath: line,
      areaPath: area,
      activePoint: active,
      errorMarkers: markers,
    };
  }, [points, totalPlies, currentPly]);

  if (totalPlies === 0) return null;

  const activeMoveSummary =
    activePoint.ply === 0
      ? language === 'ar'
        ? 'بداية المباراة'
        : 'Start'
      : `${activePoint.moveNumber}${activePoint.color === 'white' ? '.' : '...'} ${activePoint.san || ''}`;

  return (
    <div
      className={`w-full rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[11px]">
        <span className="font-semibold text-[var(--cm-text)]">
          {language === 'ar'
            ? 'مخطط التقييم (اسحب أفقياً للتنقل)'
            : 'Evaluation Graph (drag to scrub)'}
        </span>
        <div className="flex items-center gap-2 font-mono tabular-nums" dir="ltr">
          <span className="text-[var(--cm-text-muted)]">{activeMoveSummary}</span>
          <span
            data-testid="eval-chart-active-label"
            className="px-1.5 py-0.5 rounded bg-[var(--cm-surface)] border border-[var(--cm-border-strong)] font-bold text-[var(--cm-text)]"
          >
            {activePoint.label}
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        dir="ltr"
        role="slider"
        tabIndex={0}
        aria-label={language === 'ar' ? 'مخطط تقييم المباراة' : 'Game evaluation graph'}
        aria-valuemin={0}
        aria-valuemax={totalPlies}
        aria-valuenow={currentPly}
        aria-valuetext={`${activeMoveSummary} (${activePoint.label})`}
        data-testid="eval-chart"
        data-current-ply={currentPly}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            onSelectPly(Math.min(totalPlies, currentPly + 1), false);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onSelectPly(Math.max(0, currentPly - 1), false);
          }
        }}
        className="relative w-full h-[88px] cursor-ew-resize select-none touch-pan-y bg-[var(--cm-eval-black)]"
      >
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          preserveAspectRatio="none"
          className="w-full h-full block pointer-events-none"
        >
          {/* White winning chance fill under curve */}
          {areaPath && (
            <path d={areaPath} fill="var(--cm-eval-white)" opacity="0.94" />
          )}

          {/* 50% Equal center line */}
          <line
            x1="0"
            y1={CHART_H / 2}
            x2={CHART_W}
            y2={CHART_H / 2}
            stroke="#9B9385"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.75"
          />

          {/* Main evaluation curve */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#141414"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          )}

          {/* Mistake & Blunder subtle markers */}
          {errorMarkers.map((m) => (
            <circle
              key={`err-${m.ply}`}
              cx={m.x}
              cy={m.y}
              r={m.classification === 'Blunder' ? '3.1' : '2.3'}
              fill={m.classification === 'Blunder' ? '#B91C1C' : '#EA580C'}
              stroke="#FFFFFF"
              strokeWidth="0.8"
            />
          ))}

          {/* Active ply vertical indicator & dot */}
          {activePoint && (
            <g data-testid="eval-chart-cursor">
              <line
                x1={activePoint.x}
                y1="0"
                x2={activePoint.x}
                y2={CHART_H}
                stroke="#B45309"
                strokeWidth="1.8"
                opacity="0.95"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4"
                fill="#141414"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

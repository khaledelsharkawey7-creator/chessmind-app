import React from 'react';
import { AppLanguage, PlayerColor } from '../types/chess';
import {
  CapturedPieceType,
  formatClockDisplay,
  formatTimeSpentMicro,
  getClockUrgency,
} from '../utils/boardPolish';

export interface BoardPlayerBarProps {
  position: 'top' | 'bottom';
  sideColor: PlayerColor;
  playerName: string;
  rating?: number | null;
  capturedPieces: CapturedPieceType[];
  materialAdvantage: number;
  hasClockData: boolean;
  clockSec: number | null;
  timeSpentSec: number | null;
  isLastMover: boolean;
  language: AppLanguage;
}

const CAPTURED_UNICODE: Record<CapturedPieceType, string> = {
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

/**
 * Ultra-clean, borderless slim strip (~30px height) placed directly above and below
 * the chessboard. Swaps automatically with board flip, shows Player + Rating +
 * captured material advantage, and renders a crisp live Clock Pill only when `[%clk]` exists.
 */
export const BoardPlayerBar: React.FC<BoardPlayerBarProps> = ({
  position,
  sideColor,
  playerName,
  rating,
  capturedPieces,
  materialAdvantage,
  hasClockData,
  clockSec,
  timeSpentSec,
  isLastMover,
  language,
}) => {
  const urgency = hasClockData ? getClockUrgency(clockSec) : 'normal';
  const spentLabel =
    hasClockData && isLastMover && timeSpentSec !== null
      ? formatTimeSpentMicro(timeSpentSec, language)
      : '';

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      data-testid={`board-player-bar-${position}`}
      data-side-color={sideColor}
      className="h-[30px] flex items-center justify-between gap-2 px-1 select-none min-w-0"
    >
      {/* Left / Start: Color indicator dot + Name + Rating + compact captured silhouettes */}
      <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
        <span
          aria-hidden="true"
          className={`w-2.5 h-2.5 rounded-[3px] shrink-0 border ${
            sideColor === 'white'
              ? 'bg-[#FAF8F2] border-[#9E998D]'
              : 'bg-[#252825] border-[#52524E]'
          }`}
        />
        <span
          data-testid={`player-bar-name-${position}`}
          className="text-xs font-bold text-[var(--cm-text)] truncate max-w-[130px] sm:max-w-[180px]"
        >
          {playerName}
        </span>
        {rating !== null && rating !== undefined && rating > 0 && (
          <span
            dir="ltr"
            className="text-[11px] font-mono text-[var(--cm-text-muted)] tabular-nums shrink-0"
          >
            ({rating})
          </span>
        )}

        {(capturedPieces.length > 0 || materialAdvantage > 0) && (
          <div
            dir="ltr"
            data-testid={`player-bar-material-${position}`}
            className="flex items-center gap-1 min-w-0 overflow-hidden ps-0.5"
          >
            {capturedPieces.length > 0 && (
              <span
                aria-hidden="true"
                className="text-[11px] leading-none tracking-[-0.14em] text-[var(--cm-text-muted)]/85 truncate max-w-[92px] sm:max-w-[125px]"
              >
                {capturedPieces.map((t) => CAPTURED_UNICODE[t]).join('')}
              </span>
            )}
            {materialAdvantage > 0 && (
              <span
                data-testid={`player-bar-advantage-${position}`}
                className="text-[10px] font-mono font-bold text-[var(--cm-text-muted)] tabular-nums shrink-0"
              >
                +{materialAdvantage}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right / End: Compact muted time-spent micro-tag + Crisp Clock Pill (only when PGN has [%clk]) */}
      {hasClockData && (
        <div
          dir="ltr"
          className="flex items-center gap-1.5 shrink-0"
        >
          {spentLabel && (
            <span
              data-testid={`player-bar-spent-${position}`}
              className="text-[10px] font-mono text-[var(--cm-text-muted)] tabular-nums"
              title={
                language === 'ar'
                  ? `الوقت المستغرق في النقلة: ${spentLabel}`
                  : `Time spent on move: ${spentLabel}`
              }
            >
              {spentLabel}
            </span>
          )}
          <span
            data-testid={`player-bar-clock-${position}`}
            data-clock-urgency={urgency}
            className={`px-2 py-0.5 rounded text-xs font-mono font-bold tabular-nums leading-tight transition-colors ${
              urgency === 'critical'
                ? 'bg-[var(--sem-bad-bg)] text-[var(--sem-bad-text)] ring-1 ring-[var(--sem-bad-border)]/45'
                : urgency === 'low'
                ? 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] ring-1 ring-[var(--sem-warn-border)]/45'
                : isLastMover
                ? 'bg-[var(--cm-surface)] text-[var(--cm-text)] ring-1 ring-[var(--cm-border-strong)]'
                : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]'
            }`}
          >
            {formatClockDisplay(clockSec)}
          </span>
        </div>
      )}
    </div>
  );
};

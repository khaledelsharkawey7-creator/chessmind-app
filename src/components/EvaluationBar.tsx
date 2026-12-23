import React from 'react';
import { AppLanguage, PlayerColor } from '../types/chess';
import { cpToWinPercentage } from '../utils/lilaFormulas';

export interface EvaluationBarProps {
  /** Centipawns from White's absolute perspective (+ = White better, - = Black better) */
  whiteCp: number;
  /** Forced mate in N moves from White's absolute perspective (+ = White mates, - = Black mates, null = none) */
  whiteMate: number | null;
  /** Current board orientation ('white' => White at bottom; 'black' => White at top) */
  orientation: PlayerColor;
  /** Optional subtle pulse indicator while Explorer engine is searching */
  isSearching?: boolean;
  /** Anti-spoiler masking used strictly during Interactive Retry Mistakes Mode */
  masked?: boolean;
  /** Shorten bar fill transition to 60ms during continuous Evaluation Graph scrubbing */
  fastTransition?: boolean;
  /** UI language for accessibility labels & tooltip */
  language?: AppLanguage;
  /** Optional extra class names */
  className?: string;
}

export interface EvalBarDisplayState {
  whiteWinPct: number;
  whiteFillPct: number;
  label: string;
  advantageSide: 'white' | 'black' | 'equal';
}

/**
 * Pure display calculation for the Evaluation Bar (strictly display-only; never touches game accuracy).
 * - Converts White-perspective (cp, mate) to smooth Win% using Lichess's sigmoid (`cpToWinPercentage`).
 * - Handles forced mate (#N / -#N) with 100% / 0% bar fill.
 * - Clamps non-mate visual fill to [4%, 96%] so both sides remain subtly legible until forced mate.
 */
export function computeEvalBarDisplay(
  whiteCp: number,
  whiteMate: number | null
): EvalBarDisplayState {
  const hasMate =
    whiteMate !== null &&
    whiteMate !== undefined &&
    Number.isFinite(whiteMate) &&
    whiteMate !== 0;

  if (hasMate) {
    const isWhiteMate = (whiteMate as number) > 0;
    const movesToMate = Math.abs(Math.round(whiteMate as number));
    return {
      whiteWinPct: isWhiteMate ? 100 : 0,
      whiteFillPct: isWhiteMate ? 100 : 0,
      label: isWhiteMate ? `#${movesToMate}` : `-#${movesToMate}`,
      advantageSide: isWhiteMate ? 'white' : 'black',
    };
  }

  const safeCp = Number.isFinite(whiteCp) ? whiteCp : 0;

  // Handle extreme +/-10000 mate sentinel scores if mate wasn't explicitly set
  if (safeCp >= 9999) {
    return {
      whiteWinPct: 100,
      whiteFillPct: 100,
      label: '#1',
      advantageSide: 'white',
    };
  }
  if (safeCp <= -9999) {
    return {
      whiteWinPct: 0,
      whiteFillPct: 0,
      label: '-#1',
      advantageSide: 'black',
    };
  }

  const whiteWinPct = cpToWinPercentage(safeCp, null);
  const whiteFillPct = Math.max(4, Math.min(96, whiteWinPct));

  let label = '0.0';
  let advantageSide: 'white' | 'black' | 'equal' = 'equal';

  if (Math.abs(safeCp) >= 5) {
    const pawns = safeCp / 100;
    label = `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
    advantageSide = safeCp > 0 ? 'white' : 'black';
  }

  return {
    whiteWinPct,
    whiteFillPct,
    label,
    advantageSide,
  };
}

export const EvaluationBar: React.FC<EvaluationBarProps> = ({
  whiteCp,
  whiteMate,
  orientation,
  isSearching = false,
  masked = false,
  fastTransition = false,
  language = 'ar',
  className = '',
}) => {
  const isAr = language === 'ar';
  if (masked) {
    return (
      <div
        role="meter"
        aria-label={
          isAr
            ? 'التقييم مخفي أثناء وضع تصحيح الأخطاء'
            : 'Evaluation hidden during Retry Mistakes mode'
        }
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={50}
        aria-valuetext="?"
        data-testid="eval-bar"
        data-eval-masked="true"
        data-orientation={orientation}
        className={`cm-board-isolated relative w-7 sm:w-8 self-stretch rounded-md overflow-hidden border border-[#C8C4B8] dark:border-[#3A3A36] bg-[#2D2C2A] select-none shrink-0 shadow-xs flex items-center justify-center ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-[#D6D2C7]/35"
        />
        <span
          dir="ltr"
          data-testid="eval-bar-masked-label"
          className="relative z-20 px-1 py-0.5 rounded bg-[#181817]/80 text-[10px] font-mono font-bold text-[#F4F2EA] leading-none"
        >
          ?
        </span>
      </div>
    );
  }

  const { whiteWinPct, whiteFillPct, label, advantageSide } =
    computeEvalBarDisplay(whiteCp, whiteMate);

  // White side is at the bottom when orientation === 'white', and at the top when orientation === 'black'.
  const whiteIsOnBottom = orientation === 'white';
  const showLabelOnWhiteEnd = advantageSide !== 'black';
  const labelIsOnBottom =
    (showLabelOnWhiteEnd && whiteIsOnBottom) ||
    (!showLabelOnWhiteEnd && !whiteIsOnBottom);

  return (
    <div
      role="meter"
      aria-label={isAr ? 'شريط التقييم' : 'Evaluation bar'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(whiteWinPct)}
      aria-valuetext={label}
      data-testid="eval-bar"
      data-orientation={orientation}
      data-eval-label={label}
      data-white-pct={whiteFillPct.toFixed(1)}
      data-searching={isSearching ? 'true' : 'false'}
      title={
        isAr
          ? `تقييم الموقف (الأبيض): ${label} • نسبة فوز الأبيض ${whiteWinPct.toFixed(1)}%`
          : `Position eval (White): ${label} • White win chances ${whiteWinPct.toFixed(1)}%`
      }
      className={`cm-board-isolated relative w-7 sm:w-8 self-stretch rounded-md overflow-hidden border border-[#C8C4B8] dark:border-[#3A3A36] bg-[#181817] select-none shrink-0 shadow-xs ${className}`}
    >
      {/* White Advantage Fill anchored to White's side of the board */}
      <div
        data-testid="eval-bar-white-fill"
        className={`absolute inset-x-0 bg-[#FFFFFF] transition-[height] ease-out ${
          fastTransition ? 'duration-[60ms]' : 'duration-300'
        } ${whiteIsOnBottom ? 'bottom-0' : 'top-0'}`}
        style={{ height: `${whiteFillPct}%` }}
      />

      {/* Midpoint 50% tick line */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-px bg-[#9B9385]/70 pointer-events-none z-10"
      />

      {/* Evaluation Numeric / Mate Label pinned to the winning side with crisp contrast */}
      <span
        dir="ltr"
        data-testid="eval-bar-label"
        className={`absolute inset-x-0 px-0.5 text-center text-[9px] sm:text-[10px] font-mono font-bold leading-tight tracking-tight z-20 pointer-events-none tabular-nums ${
          labelIsOnBottom ? 'bottom-1.5' : 'top-1.5'
        } ${
          showLabelOnWhiteEnd
            ? 'text-[#181817]'
            : 'text-[#F4F2EA]'
        } ${isSearching ? 'opacity-75' : 'opacity-100'}`}
      >
        {label}
      </span>
    </div>
  );
};

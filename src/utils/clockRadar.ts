import { AnalyzedGame, AnalyzedMove, AppLanguage } from '../types/chess';
import {
  getLegalMoveCountFromFen,
  isObviousCheckEscapeForTimeFilter,
  isTrivialCheckEscape,
  isTrivialEqualRecapture,
} from './greatMove';

export type TimeRadarKind = 'rush_mistake' | 'time_pressure' | 'deep_think';

export interface ParsedTimeControl {
  baseSec: number;
  incrementSec: number;
  hasExplicitTimeControl: boolean;
}

export interface PlyClockEntry {
  ply: number;
  color: 'white' | 'black';
  clockRemainingSec: number | null;
  timeSpentSec: number | null;
}

export interface CoachTimeRadar {
  kind: TimeRadarKind;
  badgeLabel: string;
  message: string;
  timeSpentSec: number | null;
  clockRemainingSec: number;
}

export interface GameClockTimeline {
  hasClockData: boolean;
  baseTimeSec: number;
  incrementSec: number;
  effectiveBaseTimeSec: number;
  byPly: Record<number, PlyClockEntry>;
  rushCount: number;
  timePressureCount: number;
  deepThinkCount: number;
  unhurriedGoodCount: number;
  rushPlies: number[];
  unhurriedGoodPlies: number[];
}

export const CLOCK_RADAR_I18N: Record<
  AppLanguage,
  {
    rushedMistakesStat: (count: number) => string;
    rushingBarLabel: string;
    unhurriedBarLabel: string;
    jumpNextRushLabel: string;
    jumpNextUnhurriedLabel: string;
    badges: Record<TimeRadarKind, string>;
  }
> = {
  ar: {
    rushedMistakesStat: (count) => `أخطاء تسرع: ${count}`,
    rushingBarLabel: 'أخطاء تسرع',
    unhurriedBarLabel: 'نقلات مدروسة',
    jumpNextRushLabel: 'الانتقال لخطأ التسرع التالي',
    jumpNextUnhurriedLabel: 'الانتقال للنقلة المدروسة التالية',
    badges: {
      rush_mistake: 'غلطة تسرّع',
      time_pressure: 'تحت ضغط الوقت',
      deep_think: 'نقلة مدروسة',
    },
  },
  en: {
    rushedMistakesStat: (count) => `Rushing mistakes: ${count}`,
    rushingBarLabel: 'Rushing mistakes',
    unhurriedBarLabel: 'Unhurried good moves',
    jumpNextRushLabel: 'Jump to next rushing mistake',
    jumpNextUnhurriedLabel: 'Jump to next unhurried good move',
    badges: {
      rush_mistake: 'Rushed Move',
      time_pressure: 'Time Pressure',
      deep_think: 'Unhurried Good Move',
    },
  },
};

/**
 * Parses `[%clk H:MM:SS]`, `[%clk H:MM:SS.d]`, or `[%clk MM:SS(.d)]` timestamps to seconds.
 */
export function parseClockTimestampToSeconds(raw: string): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const hmsMatch = trimmed.match(/^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (hmsMatch) {
    const hours = Number(hmsMatch[1]);
    const mins = Number(hmsMatch[2]);
    const secs = Number(hmsMatch[3]);
    if (
      !Number.isFinite(hours) ||
      !Number.isFinite(mins) ||
      !Number.isFinite(secs) ||
      mins >= 60 ||
      secs >= 60
    ) {
      return null;
    }
    const total = hours * 3600 + mins * 60 + secs;
    return total >= 0 && Number.isFinite(total) ? Number(total.toFixed(2)) : null;
  }

  const msMatch = trimmed.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/);
  if (msMatch) {
    const mins = Number(msMatch[1]);
    const secs = Number(msMatch[2]);
    if (!Number.isFinite(mins) || !Number.isFinite(secs) || secs >= 60) {
      return null;
    }
    const total = mins * 60 + secs;
    return total >= 0 && Number.isFinite(total) ? Number(total.toFixed(2)) : null;
  }

  return null;
}

/**
 * Parses PGN `TimeControl` header (e.g. "600", "600+0", "180+2") into base time and increment.
 */
export function parseTimeControlHeader(
  pgnOrHeader?: string,
  fallbackBaseSec: number = 0,
  fallbackIncrementSec: number = 0
): ParsedTimeControl {
  const safeFallbackBase =
    Number.isFinite(fallbackBaseSec) && fallbackBaseSec > 0 ? fallbackBaseSec : 0;
  const safeFallbackInc =
    Number.isFinite(fallbackIncrementSec) && fallbackIncrementSec >= 0
      ? fallbackIncrementSec
      : 0;

  let rawTc = '';
  if (pgnOrHeader && typeof pgnOrHeader === 'string') {
    const headerMatch = pgnOrHeader.match(/\[TimeControl\s+"([^"]+)"\]/i);
    if (headerMatch) {
      rawTc = headerMatch[1].trim();
    } else if (!pgnOrHeader.includes('[') && !pgnOrHeader.includes('\n')) {
      rawTc = pgnOrHeader.trim();
    }
  }

  if (rawTc && rawTc !== '-' && rawTc !== '?' && !rawTc.includes('/')) {
    const tcMatch = rawTc.match(/^(\d+)(?:\+(\d+))?$/);
    if (tcMatch) {
      const baseSec = Number(tcMatch[1]);
      const incrementSec = tcMatch[2] ? Number(tcMatch[2]) : 0;
      if (Number.isFinite(baseSec) && baseSec > 0 && Number.isFinite(incrementSec)) {
        return {
          baseSec,
          incrementSec,
          hasExplicitTimeControl: true,
        };
      }
    }
  }

  return {
    baseSec: safeFallbackBase,
    incrementSec: safeFallbackInc,
    hasExplicitTimeControl: safeFallbackBase > 0,
  };
}

/**
 * Extracts `[%clk ...]` annotations aligned accurately to mainline ply indices (0-based),
 * safely ignoring nested RAV variations `(...)`, headers, NAGs, and non-clock comments.
 */
export function extractPgnClocksByPly(
  pgn: string | undefined,
  totalPlies: number
): Array<number | null> {
  const result: Array<number | null> = new Array(Math.max(0, totalPlies)).fill(null);
  if (!pgn || totalPlies <= 0) return result;
  if (!pgn.includes('%clk')) return result;

  // Remove header lines `[Tag "..."]` while keeping movetext intact
  const body = pgn.replace(/^\[[^\]]*\]\s*$/gm, ' ');

  let i = 0;
  const n = body.length;
  let variationDepth = 0;
  let plyIndex = -1;

  const isResultToken = (tok: string) =>
    tok === '1-0' || tok === '0-1' || tok === '1/2-1/2' || tok === '*';

  while (i < n) {
    const ch = body[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Semicolon line comment
    if (ch === ';') {
      while (i < n && body[i] !== '\n') i++;
      continue;
    }

    // Brace comment `{ ... }`
    if (ch === '{') {
      const start = i + 1;
      i++;
      while (i < n && body[i] !== '}') i++;
      const comment = body.slice(start, i);
      if (i < n && body[i] === '}') i++;

      if (variationDepth === 0 && plyIndex >= 0 && plyIndex < totalPlies) {
        const clkMatch = comment.match(/\[%clk\s+([0-9]+:[0-9]{1,2}(?::[0-9]{1,2})?(?:\.[0-9]+)?)\]/i);
        if (clkMatch) {
          const parsed = parseClockTimestampToSeconds(clkMatch[1]);
          if (parsed !== null && result[plyIndex] === null) {
            result[plyIndex] = parsed;
          }
        }
      }
      continue;
    }

    // Variations `(...)`
    if (ch === '(') {
      variationDepth++;
      i++;
      continue;
    }
    if (ch === ')') {
      variationDepth = Math.max(0, variationDepth - 1);
      i++;
      continue;
    }

    // Read next non-delimiter token
    const tokenStart = i;
    while (
      i < n &&
      !/\s/.test(body[i]) &&
      body[i] !== '{' &&
      body[i] !== '}' &&
      body[i] !== '(' &&
      body[i] !== ')' &&
      body[i] !== ';'
    ) {
      i++;
    }
    const rawToken = body.slice(tokenStart, i);
    if (!rawToken || variationDepth > 0) continue;

    // Strip leading move numbers like "1.", "12...", "1.e4" -> "e4"
    if (/^\d+\.+$/.test(rawToken)) continue;
    if (/^\$\d+$/.test(rawToken)) continue;
    if (isResultToken(rawToken)) break;

    const cleanedToken = rawToken.replace(/^\d+\.+/, '').trim();
    if (!cleanedToken || isResultToken(cleanedToken)) continue;

    // Recognize SAN move tokens (O-O, O-O-O, piece moves, pawn moves)
    if (/^(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#!?]*$/.test(cleanedToken)) {
      plyIndex++;
    }
  }

  return result;
}

export function formatClockMMSS(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatSecondsArabic(seconds: number): string {
  const rounded = Math.round(seconds);
  if (rounded <= 0) return 'أقل من ثانية';
  if (rounded === 1) return 'ثانية واحدة';
  if (rounded === 2) return 'ثانيتين';
  if (rounded >= 3 && rounded <= 10) return `${rounded} ثوانٍ`;
  return `${rounded} ثانية`;
}

export function formatSecondsEnglish(seconds: number): string {
  const rounded = Math.round(seconds);
  if (rounded <= 0) return 'under 1 second';
  if (rounded === 1) return '1 second';
  return `${rounded} seconds`;
}

function isMissedOpportunityMove(move: AnalyzedMove): boolean {
  if (move.classification !== 'Mistake' && move.classification !== 'Blunder') {
    return false;
  }
  const hasForcedMateBefore =
    move.mateBefore !== null &&
    move.mateBefore !== undefined &&
    move.mateBefore > 0;
  const lostForcedMate =
    hasForcedMateBefore &&
    (move.mateAfter === null || move.mateAfter === undefined || move.mateAfter <= 0);
  const threwWinningEdge =
    move.cpBefore >= 220 && move.cpAfter <= 90 && move.cpBefore - move.cpAfter >= 150;
  return lostForcedMate || threwWinningEdge;
}

function isMoveErroneousForRush(move: AnalyzedMove): boolean {
  return (
    move.classification === 'Inaccuracy' ||
    move.classification === 'Mistake' ||
    move.classification === 'Blunder' ||
    isMissedOpportunityMove(move)
  );
}

/**
 * Exclusion formula for time-analysis bars:
 * Excludes easy, forced, or trivial moves from BOTH "Rushing mistakes" and
 * "Unhurried good moves" even when thinking time was spent on them:
 * 1. Opening book / theory moves (`Book` or `isTheory`).
 * 2. Strictly forced positions with only 1 legal move (`Forced`, `isForced`, or `chess.moves().length <= 1`).
 * 3. Functionally forced King check escapes where all other legal moves are suicidal blocks.
 * 4. Obvious equal (or non-sacrificial) recaptures on the exact square the opponent just captured on.
 */
export function isEasyOrForcedMoveExcludedFromTimeBars(
  move: AnalyzedMove,
  prevMove?: AnalyzedMove | null
): boolean {
  if (!move) return true;
  if (move.classification === 'Book' || Boolean(move.isTheory)) {
    return true;
  }
  if (move.classification === 'Forced' || Boolean(move.isForced)) {
    return true;
  }
  if (move.fenBefore) {
    const legalCount = getLegalMoveCountFromFen(move.fenBefore);
    if (legalCount !== null && legalCount <= 1) {
      return true;
    }
    if (move.uci && move.uci.length >= 4) {
      if (isTrivialCheckEscape({ fenBefore: move.fenBefore, playedUci: move.uci })) {
        return true;
      }
      if (
        prevMove &&
        prevMove.uci &&
        prevMove.uci.length >= 4 &&
        isTrivialEqualRecapture({
          fenBefore: move.fenBefore,
          playedUci: move.uci,
          prevMoveUci: prevMove.uci,
          prevMoveWasCapture:
            prevMove.moveKind === 'capture' || prevMove.san.includes('x'),
        })
      ) {
        return true;
      }
    }
  }
  return false;
}

export function getRushMistakeMaxSeconds(effectiveBaseTimeSec: number): number {
  if (effectiveBaseTimeSec >= 900) return 6;
  if (effectiveBaseTimeSec >= 600) return 5;
  if (effectiveBaseTimeSec >= 180) return 3;
  return 1.5;
}

export function getRushMistakeMinRemainingSeconds(effectiveBaseTimeSec: number): number {
  if (effectiveBaseTimeSec >= 600) return 120;
  if (effectiveBaseTimeSec <= 0) return 45;
  return Math.max(25, Math.min(120, Math.round(effectiveBaseTimeSec * 0.25)));
}

export function getUnhurriedGoodMinSeconds(effectiveBaseTimeSec: number): number {
  if (effectiveBaseTimeSec >= 900) return 18;
  if (effectiveBaseTimeSec >= 600) return 12;
  if (effectiveBaseTimeSec >= 300) return 8;
  if (effectiveBaseTimeSec >= 180) return 5;
  return 3;
}

/**
 * Cyclic ply navigator for time-analysis jump buttons:
 * Returns the first matching ply strictly greater than `currentPly`,
 * cycling back to `matchingPlies[0]` after reaching the last matching move.
 */
export function getNextCyclicPly(
  matchingPlies: readonly number[],
  currentPly: number
): number | null {
  if (!Array.isArray(matchingPlies) || matchingPlies.length === 0) {
    return null;
  }
  for (const ply of matchingPlies) {
    if (ply > currentPly) {
      return ply;
    }
  }
  return matchingPlies[0];
}

function isMoveErroneousForTimePressure(move: AnalyzedMove): boolean {
  return (
    move.classification === 'Inaccuracy' ||
    move.classification === 'Mistake' ||
    move.classification === 'Blunder' ||
    isMissedOpportunityMove(move)
  );
}

/**
 * Strict exclusion check for `Unhurried Good Move` (`نقلة مدروسة`):
 * Excludes any position that does not require genuine multi-option deliberation:
 * 1. Opening book / theory moves (`Book` / `isTheory`).
 * 2. Strictly forced moves (1 legal move, `Forced`, or `isForced`).
 * 3. Obvious check escapes with <= 2 legal moves (e.g., `Kg8` vs losing `Ke8`) or
 *    functionally forced check escapes where all other legal moves are suicidal blocks.
 * 4. Obvious / forced equal recaptures on the square the opponent just captured on.
 */
export function isExcludedFromUnhurriedGoodMove(
  move: AnalyzedMove,
  prevMove?: AnalyzedMove | null
): boolean {
  if (isEasyOrForcedMoveExcludedFromTimeBars(move, prevMove)) {
    return true;
  }
  if (
    move.fenBefore &&
    isObviousCheckEscapeForTimeFilter({
      fenBefore: move.fenBefore,
      playedUci: move.uci,
    })
  ) {
    return true;
  }
  return false;
}

function isMoveAccurateForDeepThink(move: AnalyzedMove): boolean {
  if (
    move.classification === 'Great' ||
    move.classification === 'Best' ||
    move.classification === 'Excellent'
  ) {
    return true;
  }
  if (
    move.classification === 'Good' &&
    move.accuracy !== null &&
    Number.isFinite(move.accuracy) &&
    move.accuracy >= 92
  ) {
    return true;
  }
  return false;
}

/**
 * Pure detection of time-context tag for a single ply.
 */
export function evaluateMoveTimeContext(params: {
  move: AnalyzedMove;
  prevMove?: AnalyzedMove | null;
  clockEntry: PlyClockEntry | undefined;
  effectiveBaseTimeSec: number;
  isUserMove: boolean;
  language: AppLanguage;
}): CoachTimeRadar | null {
  const {
    move,
    prevMove = null,
    clockEntry,
    effectiveBaseTimeSec,
    isUserMove,
    language,
  } = params;
  if (!isUserMove || !clockEntry || clockEntry.clockRemainingSec === null) {
    return null;
  }

  const remaining = clockEntry.clockRemainingSec;
  const spent = clockEntry.timeSpentSec;
  if (!Number.isFinite(remaining) || remaining < 0) return null;

  const isAr = language === 'ar';
  const badges = CLOCK_RADAR_I18N[language].badges;
  const isExcludedEasyOrForced = isEasyOrForcedMoveExcludedFromTimeBars(move, prevMove);
  const isExcludedUnhurried = isExcludedFromUnhurriedGoodMove(move, prevMove);

  // 1. Rush Mistake (excludes easy, forced, book, and obvious recapture moves)
  const rushThresholdSec = getRushMistakeMaxSeconds(effectiveBaseTimeSec);
  const minRemainingForRush = getRushMistakeMinRemainingSeconds(effectiveBaseTimeSec);
  if (
    !isExcludedEasyOrForced &&
    isMoveErroneousForRush(move) &&
    spent !== null &&
    Number.isFinite(spent) &&
    spent <= rushThresholdSec &&
    remaining >= minRemainingForRush
  ) {
    const spentText = isAr ? formatSecondsArabic(spent) : formatSecondsEnglish(spent);
    const clockText = formatClockMMSS(remaining);
    return {
      kind: 'rush_mistake',
      badgeLabel: badges.rush_mistake,
      message: isAr
        ? `⚡ غلطة تسرّع — لعبت هذه النقلة في ${spentText} فقط بينما كان لديك ${clockText} على الساعة!`
        : `⚡ Rushed Move — played in just ${spentText} with ${clockText} left on the clock!`,
      timeSpentSec: spent,
      clockRemainingSec: remaining,
    };
  }

  // 2. Time-Pressure Error
  if (
    !isExcludedEasyOrForced &&
    isMoveErroneousForTimePressure(move) &&
    remaining <= 30 &&
    effectiveBaseTimeSec >= 60
  ) {
    const remText = isAr ? formatSecondsArabic(remaining) : formatSecondsEnglish(remaining);
    return {
      kind: 'time_pressure',
      badgeLabel: badges.time_pressure,
      message: isAr
        ? `⏳ خطأ تحت ضغط الوقت — كان متبقياً لديك ${remText} فقط.`
        : `⏳ Time Pressure — you only had ${remText} left on the clock.`,
      timeSpentSec: spent,
      clockRemainingSec: remaining,
    };
  }

  // 3. Unhurried Good Move / Deep Think Payoff (strictly excludes Forced, <=2-option check escapes, book, and obvious recaptures)
  const unhurriedMinSec = getUnhurriedGoodMinSeconds(effectiveBaseTimeSec);
  if (
    !isExcludedUnhurried &&
    isMoveAccurateForDeepThink(move) &&
    spent !== null &&
    Number.isFinite(spent) &&
    spent >= unhurriedMinSec &&
    effectiveBaseTimeSec >= 60
  ) {
    const spentText = isAr ? formatSecondsArabic(spent) : formatSecondsEnglish(spent);
    return {
      kind: 'deep_think',
      badgeLabel: badges.deep_think,
      message: isAr
        ? `🧠 تفكير مثمر — استغرقت ${spentText} ووجدت النقلة الدقيقة.`
        : `🧠 Unhurried Good Move — you spent ${spentText} and found the accurate play.`,
      timeSpentSec: spent,
      clockRemainingSec: remaining,
    };
  }

  return null;
}

/**
 * Builds the complete per-ply clock timeline and summary counts ONCE per game load.
 */
export function buildGameClockTimeline(
  game: Pick<AnalyzedGame, 'pgn' | 'moves' | 'initialClockSeconds' | 'incrementSeconds'>,
  userColor: 'w' | 'b' | null
): GameClockTimeline {
  const parsedTc = parseTimeControlHeader(
    game.pgn,
    game.initialClockSeconds,
    game.incrementSeconds
  );
  const pgnClocks = extractPgnClocksByPly(game.pgn, game.moves.length);

  const byPly: Record<number, PlyClockEntry> = {};
  const prevClockByColor: Record<'white' | 'black', number | null> = {
    white: null,
    black: null,
  };

  let hasClockData = false;
  let maxObservedClockSec = 0;

  for (let i = 0; i < game.moves.length; i++) {
    const move = game.moves[i];
    const pgnVal = pgnClocks[i];
    const fallbackVal =
      move.clockSeconds !== null &&
      move.clockSeconds !== undefined &&
      Number.isFinite(move.clockSeconds) &&
      move.clockSeconds >= 0
        ? move.clockSeconds
        : null;
    const clockRemainingSec = pgnVal !== null ? pgnVal : fallbackVal;

    let timeSpentSec: number | null = null;
    if (clockRemainingSec !== null) {
      hasClockData = true;
      if (clockRemainingSec > maxObservedClockSec) {
        maxObservedClockSec = clockRemainingSec;
      }
      const prevSameColor = prevClockByColor[move.color];
      if (prevSameColor !== null) {
        const rawSpent = prevSameColor - clockRemainingSec + parsedTc.incrementSec;
        timeSpentSec = Number(Math.max(0, rawSpent).toFixed(2));
      }
      prevClockByColor[move.color] = clockRemainingSec;
    }

    byPly[move.ply] = {
      ply: move.ply,
      color: move.color,
      clockRemainingSec,
      timeSpentSec,
    };
  }

  const effectiveBaseTimeSec =
    parsedTc.baseSec > 0 ? parsedTc.baseSec : Math.round(maxObservedClockSec);

  let rushCount = 0;
  let timePressureCount = 0;
  let deepThinkCount = 0;
  const rushPlies: number[] = [];
  const unhurriedGoodPlies: number[] = [];

  if (hasClockData && userColor !== null) {
    for (let i = 0; i < game.moves.length; i++) {
      const move = game.moves[i];
      const prevMove = i > 0 ? game.moves[i - 1] : null;
      const moverColor: 'w' | 'b' = move.color === 'white' ? 'w' : 'b';
      if (moverColor !== userColor) continue;
      const radar = evaluateMoveTimeContext({
        move,
        prevMove,
        clockEntry: byPly[move.ply],
        effectiveBaseTimeSec,
        isUserMove: true,
        language: 'en',
      });
      if (!radar) continue;
      if (radar.kind === 'rush_mistake') {
        rushCount++;
        rushPlies.push(move.ply);
      } else if (radar.kind === 'time_pressure') {
        timePressureCount++;
      } else if (radar.kind === 'deep_think') {
        deepThinkCount++;
        unhurriedGoodPlies.push(move.ply);
      }
    }
  }

  return {
    hasClockData,
    baseTimeSec: parsedTc.baseSec,
    incrementSec: parsedTc.incrementSec,
    effectiveBaseTimeSec,
    byPly,
    rushCount,
    timePressureCount,
    deepThinkCount,
    unhurriedGoodCount: deepThinkCount,
    rushPlies,
    unhurriedGoodPlies,
  };
}

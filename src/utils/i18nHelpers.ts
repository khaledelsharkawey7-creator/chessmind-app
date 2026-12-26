import { AppLanguage } from '../types/chess';

/**
 * English singular/plural formatter: e.g. pluralEn(1, 'game') -> "1 game", pluralEn(5, 'game') -> "5 games"
 */
export function pluralEn(count: number, singular: string, plural?: string): string {
  const n = Math.abs(Math.trunc(count));
  const word = n === 1 ? singular : (plural ?? `${singular}s`);
  return `${count} ${word}`;
}

/**
 * Arabic count + noun formatter following standard Arabic numeral-noun agreement:
 * - 0 or >= 11: accusative singular (e.g. "0 مباراة", "15 مباراة")
 * - 1: singular (e.g. "1 مباراة" or "مباراة واحدة")
 * - 2: dual (e.g. "2 مباراتان" / "مباراتان")
 * - 3..10: plural (e.g. "5 مباريات")
 */
export function pluralAr(
  count: number,
  singular: string,
  plural3to10: string,
  dual?: string
): string {
  const n = Math.abs(Math.trunc(count));
  if (n === 1) return `${count} ${singular}`;
  if (n === 2 && dual) return dual;
  if (n >= 3 && n <= 10) return `${count} ${plural3to10}`;
  return `${count} ${singular}`;
}

export function formatGamesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'مباراة', 'مباريات');
  }
  return pluralEn(count, 'game', 'games');
}

export function formatVariationsCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'تفريع', 'تفريعات');
  }
  return pluralEn(count, 'variation', 'variations');
}

export function formatFamiliesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'عائلة', 'عائلات');
  }
  return pluralEn(count, 'family', 'families');
}

export function formatMovesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'نقلة', 'نقلات');
  }
  return pluralEn(count, 'move', 'moves');
}

export function formatPliesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'نصف نقلة', 'أنصاف نقلات');
  }
  return pluralEn(count, 'ply', 'plies');
}

export function formatPuzzlesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'تمرين', 'تمارين');
  }
  return pluralEn(count, 'puzzle', 'puzzles');
}

export function formatPositionsCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'موقف', 'مواقف');
  }
  return pluralEn(count, 'position', 'positions');
}

export function formatDaysCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    if (count === 1) return 'يوم واحد';
    if (count === 2) return 'يومين';
    return pluralAr(count, 'يوم', 'أيام');
  }
  return pluralEn(count, 'day', 'days');
}

export function formatWorkersCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'عامل', 'عمال');
  }
  return pluralEn(count, 'worker', 'workers');
}

export function formatMistakesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'خطأ', 'أخطاء');
  }
  return pluralEn(count, 'mistake', 'mistakes');
}

export function formatTimesCount(count: number, language: AppLanguage): string {
  if (language === 'ar') {
    return pluralAr(count, 'مرة', 'مرات');
  }
  return pluralEn(count, 'time', 'times');
}

export function formatTimeClassLabel(timeClass: string, language: AppLanguage): string {
  const key = timeClass.toLowerCase();
  if (language === 'ar') {
    switch (key) {
      case 'bullet':
        return 'طلقة';
      case 'blitz':
        return 'خاطف';
      case 'rapid':
        return 'سريع';
      case 'classical':
        return 'كلاسيكي';
      default:
        return timeClass;
    }
  }
  switch (key) {
    case 'bullet':
      return 'Bullet';
    case 'blitz':
      return 'Blitz';
    case 'rapid':
      return 'Rapid';
    case 'classical':
      return 'Classical';
    default:
      return timeClass.charAt(0).toUpperCase() + timeClass.slice(1);
  }
}

export function localizeFallbackOpeningName(name: string | undefined, language: AppLanguage): string {
  const raw = (name || '').trim();
  if (!raw || raw === 'افتتاحية غير مصنفة' || raw === 'Unclassified Opening') {
    return language === 'ar' ? 'افتتاحية غير مصنفة' : 'Unclassified Opening';
  }
  if (raw === 'افتتاحية PGN' || raw === 'PGN Opening') {
    return language === 'ar' ? 'افتتاحية PGN' : 'PGN Opening';
  }
  if (raw === 'Standard Opening' && language === 'ar') {
    return 'افتتاحية قياسية';
  }
  if (raw === 'Chess.com Opening' && language === 'ar') {
    return 'افتتاحية Chess.com';
  }
  if (raw === 'أخرى' || raw === 'Other') {
    return language === 'ar' ? 'أخرى' : 'Other';
  }
  if (raw === 'الخط الرئيسي' || raw === 'Main Line') {
    return language === 'ar' ? 'الخط الرئيسي' : 'Main Line';
  }
  return raw;
}

const RTL_MOVE_SUFFIX_SRC = '(?:[+#])?(?:!!|\\?!|!\\?|\\?\\?|!|\\?)?';
const RTL_CASTLING_SRC = '(?:O-O-O|O-O|0-0-0|0-0)';
const RTL_SAN_CORE_SRC =
  '(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|[a-h][1-8])(?:=[QRBN])?';
const RTL_MOVE_BODY_SRC = `(?:${RTL_CASTLING_SRC}|${RTL_SAN_CORE_SRC})(?![A-Za-z0-9_-])${RTL_MOVE_SUFFIX_SRC}`;

const RTL_BIDI_TOKEN_RE = new RegExp(
  [
    // Move-numbered SAN moves (e.g. 8.Qd2, 18.Ne7+, 18...Ne7+, 18... O-O-O#)
    `(?<![A-Za-z0-9_-])\\d+\\.{1,3}\\s*${RTL_MOVE_BODY_SRC}`,
    // Signed deltas, percentages, and centipawn values (e.g. +12.5%, +2.5, -120 cp)
    '[+-]\\d+(?:\\.\\d+)?(?:%|(?:\\s*cp\\b))?',
    // Unsigned centipawn values (e.g. 180 cp)
    '\\d+(?:\\.\\d+)?\\s*cp\\b',
    // ECO ranges (e.g. A40-A45, A40–A45)
    '\\b[A-E]\\d{2}[–-][A-E]\\d{2}\\b',
    // Ratios (e.g. 4/5)
    '\\d+\\/\\d+',
    // Castling (O-O, O-O-O, 0-0, 0-0-0) with optional check/mate/annotations (before hyphenated usernames)
    `(?<![A-Za-z0-9_-])${RTL_CASTLING_SRC}(?![A-Za-z0-9_-])${RTL_MOVE_SUFFIX_SRC}`,
    // Compound usernames / hyphenated identifiers (e.g. Opp_1, papaco_fiji, user-123)
    '\\b[A-Za-z0-9]+(?:[_-][A-Za-z0-9]+)+\\b',
    // Digit-leading alphanumeric tokens/units (e.g. 22s, 3d)
    '\\b\\d+[A-Za-z][A-Za-z0-9_-]*\\b',
    // Standalone SAN moves incl. promotions, check/mate, and annotations (e.g. Ne7+, Qh5#, e8=Q, exd8=N+)
    `(?<![A-Za-z0-9_-])${RTL_SAN_CORE_SRC}(?![A-Za-z0-9_-])${RTL_MOVE_SUFFIX_SRC}`,
  ].join('|'),
  'g'
);

/**
 * Wraps chess move notations (e.g. `8.Qd2`, `18.Ne7+`, `18...Ne7+`, `e8=Q+`, `O-O-O#`, `0-0+`),
 * signed numbers (`+8%`, `+2.5`), centipawn values (`180 cp`), ECO ranges (`A40-A45`),
 * ratios (`4/5`), and compound usernames (`Opp_1`) with Unicode Left-to-Right Isolate markers
 * (`\u2066...\u2069`) when rendering Arabic (RTL) copy so embedded LTR tokens never visually flip.
 */
export function isolateRtlLtrTokens(text: string, isAr: boolean): string {
  if (!isAr || !text) return text;
  return text.replace(RTL_BIDI_TOKEN_RE, (m) => `\u2066${m}\u2069`);
}


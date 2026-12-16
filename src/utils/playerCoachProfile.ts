import {
  AnalyzedGame,
  AnalyzedMove,
  AppLanguage,
  TacticalSubTheme,
  TrainingPuzzle,
} from '../types/chess';
import {
  BilingualText,
  findDeepestKnownOpeningUpToPly,
  inferOpeningFromEcoName,
  lookupOpeningKnowledgeByFen,
} from './openingKnowledge';

export type CoachColorKey = 'w' | 'b';

export type RecurringWeaknessMotif =
  | 'hanging_piece'
  | 'fork'
  | 'missed_mate'
  | 'exchange_loss'
  | 'pin_skewer'
  | 'king_safety';

export interface OpeningPerformanceStats {
  key: string;
  labelAr: string;
  labelEn: string;
  count: number;
  wins: number;
  draws: number;
  losses: number;
  /** Integer percentage [0..100] */
  winRate: number;
  /** Rounded average user accuracy [0..100] */
  avgAccuracy: number;
}

export interface ColorRepertoireStats {
  totalGames: number;
  byFamily: Record<string, OpeningPerformanceStats>;
  byVariation: Record<string, OpeningPerformanceStats>;
  byEco: Record<string, OpeningPerformanceStats>;
}

export interface RecurringWeaknessSummary {
  motif: RecurringWeaknessMotif;
  count: number;
}

export interface PlayerCoachProfile {
  totalGamesByColor: Record<CoachColorKey, number>;
  byColor: Record<CoachColorKey, ColorRepertoireStats>;
  topWeakness: RecurringWeaknessSummary | null;
  weaknessCounts: Partial<Record<RecurringWeaknessMotif, number>>;
}

export const WEAKNESS_MOTIF_LABELS: Record<RecurringWeaknessMotif, BilingualText> = {
  hanging_piece: {
    ar: 'القطع المعلّقة دون حماية',
    en: 'Hanging Pieces',
  },
  fork: {
    ar: 'الشوكات التكتيكية',
    en: 'Tactical Forks',
  },
  missed_mate: {
    ar: 'فرص وتهديدات كش المات',
    en: 'Checkmate Threats',
  },
  exchange_loss: {
    ar: 'خسارة الفرق والتبادلات غير المتكافئة',
    en: 'Exchange & Trade Losses',
  },
  pin_skewer: {
    ar: 'الربط والسيخ التكتيكي',
    en: 'Pins & Skewers',
  },
  king_safety: {
    ar: 'أمان الملك',
    en: 'King Safety',
  },
};

export const WEAKNESS_MOTIF_TIPS: Record<RecurringWeaknessMotif, BilingualText> = {
  hanging_piece: {
    ar: 'خذ ثانية إضافية لفحص حماية قطعك قبل تنفيذ النقلة.',
    en: 'take an extra second to scan undefended pieces before moving.',
  },
  fork: {
    ar: 'انتبه لمربعات الحصان وتقاطعات الهجوم المزدوج قبل تحريك قطعك.',
    en: 'watch for knight forks and double-attack geometry before committing.',
  },
  missed_mate: {
    ar: 'افحص الكشّات القسرية ومربعات هروب الملك في كل موقف حاد.',
    en: 'always scan forcing checks and king escape squares in sharp positions.',
  },
  exchange_loss: {
    ar: 'احسب ناتج التبادل حتى آخر نقلة التقاط قبل الدخول فيه.',
    en: 'count captures all the way to the end of the sequence before trading.',
  },
  pin_skewer: {
    ar: 'تأكّد من الأقطار والأعمدة المفتوحة على الملك والوزير قبل التحرك.',
    en: 'check open diagonals and files aligned with your king or queen.',
  },
  king_safety: {
    ar: 'أعطِ الأولوية لسلامة ملكك وتماسك غطاء البيادق قبل فتح الوسط.',
    en: 'prioritize king safety and pawn shelter before opening the center.',
  },
};

/**
 * Normalizes an English family name (e.g. "Sicilian Defense", "Queen's Gambit")
 * into a stable canonical lookup key across curated entries and ECO headers.
 */
export function normalizeOpeningFamilyKey(rawName: string): string {
  const base = (rawName || '').split(':')[0].trim().toLowerCase();
  if (!base) return '';
  if (base.includes('sicilian')) return 'sicilian_defense';
  if (base.includes('french')) return 'french_defense';
  if (base.includes('caro-kann') || base.includes('caro kann')) return 'caro_kann_defense';
  if (base.includes('ruy lopez') || base.includes('spanish')) return 'ruy_lopez';
  if (base.includes('italian') || base.includes('giuoco') || base.includes('two knights') || base.includes('evans')) {
    return 'italian_game';
  }
  if (base.includes('scotch')) return 'scotch_game';
  if (base.includes('vienna')) return 'vienna_game';
  if (base.includes("king's gambit") || base.includes('kings gambit')) return 'kings_gambit';
  if (base.includes('petrov') || base.includes('petroff') || base.includes('russian')) return 'petrov_defense';
  if (base.includes('scandinavian')) return 'scandinavian_defense';
  if (base.includes('pirc') || base.includes('modern defense')) return 'pirc_modern';
  if (base.includes('semi-slav') || base.includes('semi slav')) return 'queens_gambit';
  if (base.includes('slav')) return 'queens_gambit';
  if (base.includes("queen's gambit") || base.includes('queens gambit') || base.includes('tarrasch')) {
    return 'queens_gambit';
  }
  if (base.includes("king's indian") || base.includes('kings indian')) return 'kings_indian';
  if (base.includes('nimzo-indian') || base.includes('nimzo indian')) return 'nimzo_indian';
  if (base.includes("queen's indian") || base.includes('queens indian')) return 'queens_indian';
  if (base.includes('bogo-indian') || base.includes('bogo indian')) return 'bogo_indian';
  if (base.includes('grunfeld') || base.includes('grünfeld')) return 'grunfeld_defense';
  if (base.includes('benoni') || base.includes('benko')) return 'benoni_defense';
  if (base.includes('dutch')) return 'dutch_defense';
  if (base.includes('london')) return 'london_system';
  if (base.includes('catalan')) return 'catalan_opening';
  if (base.includes('english')) return 'english_opening';
  if (base.includes('reti') || base.includes('réti')) return 'reti_opening';
  if (base.includes('philidor')) return 'philidor_defense';
  if (base.includes('alekhine')) return 'alekhine_defense';
  if (base.includes('four knights')) return 'open_game';
  if (base.includes('open game') || base.includes("king's pawn")) return 'open_game';
  if (base.includes('closed game') || base.includes("queen's pawn")) return 'closed_game';
  return base.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

/**
 * Maps TacticalSubTheme (stored on AnalyzedMove.mistakeAnnotation and TrainingPuzzle.theme)
 * to a normalized RecurringWeaknessMotif tracked by the Move Coach.
 */
export function mapSubThemeToWeaknessMotif(
  subTheme?: TacticalSubTheme | null
): RecurringWeaknessMotif | null {
  if (!subTheme || subTheme === 'none') return null;
  switch (subTheme) {
    case 'hanging_piece':
      return 'hanging_piece';
    case 'fork':
      return 'fork';
    case 'mate_threat':
      return 'missed_mate';
    case 'bad_trade':
      return 'exchange_loss';
    case 'pin_skewer':
      return 'pin_skewer';
    case 'king_safety':
      return 'king_safety';
    default:
      return null;
  }
}

/**
 * Deterministic 32-bit FNV-1a hash seeded by gameId + ply + san (+ optional salt).
 * - Inside the same game: 100% stable when stepping backward/forward.
 * - Across different games: cleanly rotates natural phrasings so identical moves don't repeat.
 */
export function hashCoachSeed(
  gameId: string | undefined,
  ply: number,
  san: string,
  salt: string = ''
): number {
  const input = `${gameId || ''}::${ply}::${san}::${salt}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Resolves whether an analyzed game belongs to the user (returns 'w' | 'b')
 * or is a neutral uploaded PGN (returns null).
 */
function resolveGameProfileColor(
  game: AnalyzedGame,
  linkedUsernames?: readonly string[]
): CoachColorKey | null {
  const colorCode: CoachColorKey = game.userColor === 'white' ? 'w' : 'b';
  if (!game.gameId.startsWith('pgn_')) {
    return colorCode;
  }
  const normalizedUser = (game.username || '').trim().toLowerCase();
  if (
    !normalizedUser ||
    normalizedUser === 'white' ||
    normalizedUser === 'black' ||
    normalizedUser === '?' ||
    normalizedUser === 'anonymous' ||
    normalizedUser === 'unknown'
  ) {
    return null;
  }
  const normalizedLinked = (linkedUsernames || [])
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);
  if (normalizedLinked.length > 0 && !normalizedLinked.includes(normalizedUser)) {
    return null;
  }
  return colorCode;
}

interface MutableBucket {
  key: string;
  labelAr: string;
  labelEn: string;
  count: number;
  wins: number;
  draws: number;
  losses: number;
  accSum: number;
  accCount: number;
}

function recordBucket(
  map: Record<string, MutableBucket>,
  key: string,
  labelAr: string,
  labelEn: string,
  game: AnalyzedGame
): void {
  if (!key) return;
  let bucket = map[key];
  if (!bucket) {
    bucket = {
      key,
      labelAr,
      labelEn,
      count: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      accSum: 0,
      accCount: 0,
    };
    map[key] = bucket;
  }
  bucket.count += 1;
  if (game.result === 'win') bucket.wins += 1;
  else if (game.result === 'draw') bucket.draws += 1;
  else bucket.losses += 1;

  if (Number.isFinite(game.userAccuracy) && game.userAccuracy > 0) {
    bucket.accSum += game.userAccuracy;
    bucket.accCount += 1;
  }
}

function finalizeBuckets(
  raw: Record<string, MutableBucket>
): Record<string, OpeningPerformanceStats> {
  const out: Record<string, OpeningPerformanceStats> = {};
  for (const [k, b] of Object.entries(raw)) {
    out[k] = {
      key: b.key,
      labelAr: b.labelAr,
      labelEn: b.labelEn,
      count: b.count,
      wins: b.wins,
      draws: b.draws,
      losses: b.losses,
      winRate: b.count > 0 ? Math.round((b.wins / b.count) * 100) : 0,
      avgAccuracy: b.accCount > 0 ? Math.round((b.accSum / b.accCount) * 10) / 10 : 0,
    };
  }
  return out;
}

/**
 * Lightweight, O(N) cached aggregator computed ONCE whenever the user's games/puzzles load.
 * Never invoked inside per-ply Move Coach evaluation.
 */
export function buildPlayerCoachProfile(
  games: readonly AnalyzedGame[],
  puzzles: readonly TrainingPuzzle[] = [],
  linkedUsernames?: readonly string[]
): PlayerCoachProfile {
  const totalGamesByColor: Record<CoachColorKey, number> = { w: 0, b: 0 };
  const rawByColor: Record<
    CoachColorKey,
    {
      byFamily: Record<string, MutableBucket>;
      byVariation: Record<string, MutableBucket>;
      byEco: Record<string, MutableBucket>;
    }
  > = {
    w: { byFamily: {}, byVariation: {}, byEco: {} },
    b: { byFamily: {}, byVariation: {}, byEco: {} },
  };

  const weaknessCounts: Partial<Record<RecurringWeaknessMotif, number>> = {};
  const countedWeaknessKeys = new Set<string>();

  for (const game of games) {
    const color = resolveGameProfileColor(game, linkedUsernames);
    if (!color) continue;

    totalGamesByColor[color] += 1;
    const colorBuckets = rawByColor[color];

    // Inspect up to first 16 plies to identify all curated opening/variation positions traversed
    const openingFens = game.moves.slice(0, 16).map((m) => m.fenAfter);
    const seenVariationIds = new Set<string>();
    const seenFamilyKeys = new Set<string>();

    for (let i = 0; i < openingFens.length; i++) {
      const hit = lookupOpeningKnowledgeByFen(openingFens[i]);
      if (!hit) continue;

      if (!seenVariationIds.has(hit.entryId)) {
        seenVariationIds.add(hit.entryId);
        recordBucket(
          colorBuckets.byVariation,
          hit.entryId,
          hit.name.ar,
          hit.name.en,
          game
        );
      }

      // Skip ultra-generic 1-ply roots (1.e4, 1.d4) when attributing a game's family
      // if deeper moves exist; record family from ply >= 2 or fallback later.
      if (hit.plyDepth >= 2 || openingFens.length === 1) {
        const famKey = normalizeOpeningFamilyKey(hit.family.en);
        if (famKey && !seenFamilyKeys.has(famKey)) {
          seenFamilyKeys.add(famKey);
          recordBucket(
            colorBuckets.byFamily,
            famKey,
            hit.family.ar,
            hit.family.en,
            game
          );
        }
      }
    }

    // Fallback to deepest known opening or ECO header name if no ply >= 2 family recorded yet
    if (seenFamilyKeys.size === 0) {
      const deepest = findDeepestKnownOpeningUpToPly(openingFens, openingFens.length);
      const ecoResolved = inferOpeningFromEcoName(game.openingName, openingFens.length);
      const resolved = deepest?.match ?? ecoResolved;
      if (resolved) {
        const famKey = normalizeOpeningFamilyKey(resolved.family.en);
        if (famKey) {
          seenFamilyKeys.add(famKey);
          recordBucket(
            colorBuckets.byFamily,
            famKey,
            resolved.family.ar,
            resolved.family.en,
            game
          );
        }
      }
    }

    // Also aggregate by ECO code + normalized ECO openingName for rare ECO sub-variations
    const ecoCode = (game.eco || '').trim().toUpperCase();
    const ecoInfo = inferOpeningFromEcoName(game.openingName);
    if (ecoCode && ecoCode !== '?' && ecoCode !== '---') {
      recordBucket(
        colorBuckets.byEco,
        ecoCode,
        ecoInfo?.name.ar || game.openingName || ecoCode,
        ecoInfo?.name.en || game.openingName || ecoCode,
        game
      );
    }

    // Count recurring tactical weakness motifs on user's Mistake/Blunder moves
    for (const move of game.moves) {
      if (
        !move.isUserMove ||
        (move.classification !== 'Mistake' && move.classification !== 'Blunder')
      ) {
        continue;
      }
      const motif = mapSubThemeToWeaknessMotif(move.mistakeAnnotation?.subTheme);
      if (!motif) continue;
      const dedupeKey = `${game.gameId}:${move.ply}:${motif}`;
      if (countedWeaknessKeys.has(dedupeKey)) continue;
      countedWeaknessKeys.add(dedupeKey);
      weaknessCounts[motif] = (weaknessCounts[motif] ?? 0) + 1;
    }
  }

  // Merge any additional puzzle motifs not already counted from game moves
  for (const puzzle of puzzles) {
    const motif = mapSubThemeToWeaknessMotif(puzzle.theme);
    if (!motif) continue;
    const dedupeKey = `${puzzle.gameId}:${puzzle.ply}:${motif}`;
    if (countedWeaknessKeys.has(dedupeKey)) continue;
    countedWeaknessKeys.add(dedupeKey);
    weaknessCounts[motif] = (weaknessCounts[motif] ?? 0) + 1;
  }

  let topWeakness: RecurringWeaknessSummary | null = null;
  for (const [motifKey, count] of Object.entries(weaknessCounts) as [
    RecurringWeaknessMotif,
    number | undefined,
  ][]) {
    if (!count || count < 2) continue;
    if (!topWeakness || count > topWeakness.count) {
      topWeakness = { motif: motifKey, count };
    }
  }

  return {
    totalGamesByColor,
    byColor: {
      w: {
        totalGames: totalGamesByColor.w,
        byFamily: finalizeBuckets(rawByColor.w.byFamily),
        byVariation: finalizeBuckets(rawByColor.w.byVariation),
        byEco: finalizeBuckets(rawByColor.w.byEco),
      },
      b: {
        totalGames: totalGamesByColor.b,
        byFamily: finalizeBuckets(rawByColor.b.byFamily),
        byVariation: finalizeBuckets(rawByColor.b.byVariation),
        byEco: finalizeBuckets(rawByColor.b.byEco),
      },
    },
    topWeakness,
    weaknessCounts,
  };
}

/**
 * Helper to find the very first ply in a game where the user committed a Mistake/Blunder
 * matching their #1 recurring weakness motif (computed once per game, guarantees <= 1 alert/game).
 */
export function findFirstRecurringWeaknessPly(
  moves: readonly AnalyzedMove[],
  userColor: CoachColorKey | null,
  topMotif: RecurringWeaknessMotif | null
): number | null {
  if (!userColor || !topMotif) return null;
  const targetColorStr = userColor === 'w' ? 'white' : 'black';
  for (const m of moves) {
    if (m.color !== targetColorStr) continue;
    if (m.classification !== 'Mistake' && m.classification !== 'Blunder') continue;
    const subMotif = mapSubThemeToWeaknessMotif(m.mistakeAnnotation?.subTheme);
    if (subMotif === topMotif) {
      return m.ply;
    }
  }
  return null;
}

export function getWeaknessMotifLabel(
  motif: RecurringWeaknessMotif,
  language: AppLanguage
): string {
  return WEAKNESS_MOTIF_LABELS[motif][language];
}

export function getWeaknessMotifTip(
  motif: RecurringWeaknessMotif,
  language: AppLanguage
): string {
  return WEAKNESS_MOTIF_TIPS[motif][language];
}

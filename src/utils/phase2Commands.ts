import { AnalyzedGame, GamePhase, GlobalPlatformScope, RatedFilterMode, TimeClass } from '../types/chess';
import { extractOpeningFamily } from './analyticsEngine';

export type QuickCommandCategory = 'navigate' | 'filter' | 'action' | 'opening' | 'opponent';

export type QuickCommandPayload =
  | { kind: 'tab'; tab: 'overview' | 'openings_trainer' | 'openings' | 'opening_tree' | 'mistakes' | 'tactics' | 'time_tilt' | 'explorer' }
  | { kind: 'open_fetch' }
  | { kind: 'open_shortcuts' }
  | { kind: 'toggle_language' }
  | { kind: 'toggle_theme' }
  | { kind: 'filter_preset'; platform?: GlobalPlatformScope; timeClasses?: TimeClass[]; rated?: RatedFilterMode; reset?: boolean }
  | { kind: 'open_opening'; familyName: string }
  | { kind: 'open_opponent'; opponentName: string; gameIds: string[] }
  | { kind: 'open_phase_tactics'; phase: GamePhase };

export interface QuickCommandItem {
  id: string;
  category: QuickCommandCategory;
  labelAr: string;
  labelEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  shortcut?: string;
  keywords: string[];
  payload: QuickCommandPayload;
}

export interface AccuracyPulsePoint {
  gameId: string;
  accuracy: number;
  result: AnalyzedGame['result'];
  opponentName: string;
  createdAt: number;
  x: number;
  y: number;
}

export interface AccuracyPulseSummary {
  points: AccuracyPulsePoint[];
  polyline: string;
  areaPath: string;
  windowCount: number;
  isRatedOnly: boolean;
  avgAccuracy: number;
  scorePct: number;
  deltaAcc: number | null;
  minAcc: number;
  maxAcc: number;
  fallbackCount: number;
}

const ALL_TIME_CLASSES: TimeClass[] = ['rapid', 'blitz', 'bullet', 'classical'];

export function buildQuickCommands(games: readonly AnalyzedGame[]): QuickCommandItem[] {
  const items: QuickCommandItem[] = [
    // Navigation (1-8)
    {
      id: 'nav:overview',
      category: 'navigate',
      labelAr: 'نظرة عامة',
      labelEn: 'Overview',
      subtitleAr: 'ملخص الأداء وكرت المدرب',
      subtitleEn: 'Summary metrics & Coach Insights',
      shortcut: '1',
      keywords: ['home', 'dashboard', 'summary', 'coach', 'رئيسية', 'مدرب', 'ملخص'],
      payload: { kind: 'tab', tab: 'overview' },
    },
    {
      id: 'nav:openings_trainer',
      category: 'navigate',
      labelAr: 'تعليم الافتتاحيات',
      labelEn: 'Openings Trainer',
      subtitleAr: 'تدرّب خطوة بخطوة واختبر نفسك',
      subtitleEn: 'Guided lines, quizzes & what-if',
      shortcut: '2',
      keywords: ['trainer', 'drill', 'repertoire', 'learn', 'تدريب', 'تعليم', 'افتتاح'],
      payload: { kind: 'tab', tab: 'openings_trainer' },
    },
    {
      id: 'nav:openings',
      category: 'navigate',
      labelAr: 'تحليل الافتتاحيات',
      labelEn: 'Openings Analytics',
      subtitleAr: 'أداء عائلات الافتتاح بالأبيض والأسود',
      subtitleEn: 'Opening family stats by color',
      shortcut: '3',
      keywords: ['openings', 'eco', 'family', 'افتتاحيات', 'عائلات'],
      payload: { kind: 'tab', tab: 'openings' },
    },
    {
      id: 'nav:opening_tree',
      category: 'navigate',
      labelAr: 'شجرة افتتاحياتك',
      labelEn: 'Personal Opening Tree',
      subtitleAr: 'تصفّح نقلاتك الفعلية وتفرّعاتك',
      subtitleEn: 'Explore your own opening branches',
      shortcut: '4',
      keywords: ['tree', 'branches', 'moves', 'شجرة', 'تفرعات'],
      payload: { kind: 'tab', tab: 'opening_tree' },
    },
    {
      id: 'nav:mistakes',
      category: 'navigate',
      labelAr: 'الأخطاء',
      labelEn: 'Mistakes',
      subtitleAr: 'تحليل الأخطاء الفادحة والمتوسطة',
      subtitleEn: 'Review blunders & mistakes',
      shortcut: '5',
      keywords: ['mistakes', 'blunders', 'errors', 'أخطاء', 'فادح'],
      payload: { kind: 'tab', tab: 'mistakes' },
    },
    {
      id: 'nav:tactics',
      category: 'navigate',
      labelAr: 'التكتيكات والتمارين',
      labelEn: 'Tactics & Puzzles',
      subtitleAr: 'حلّ تمارين مأخوذة من مبارياتك',
      subtitleEn: 'Solve puzzles from your games',
      shortcut: '6',
      keywords: ['tactics', 'puzzles', 'solved', 'تمارين', 'تكتيك', 'ألغاز'],
      payload: { kind: 'tab', tab: 'tactics' },
    },
    {
      id: 'nav:time_tilt',
      category: 'navigate',
      labelAr: 'الوقت والنفسية',
      labelEn: 'Time & Plan',
      subtitleAr: 'التسرّع والتركيز وخطة التدريب',
      subtitleEn: 'Clock habits, tilt & training plan',
      shortcut: '7',
      keywords: ['time', 'clock', 'tilt', 'plan', 'rush', 'وقت', 'تسرع', 'نفسية', 'خطة'],
      payload: { kind: 'tab', tab: 'time_tilt' },
    },
    {
      id: 'nav:explorer',
      category: 'navigate',
      labelAr: 'الاستكشاف',
      labelEn: 'Explorer',
      subtitleAr: 'رقعة تحليل حرة مع Stockfish',
      subtitleEn: 'Interactive board with MultiPV=3',
      shortcut: '8',
      keywords: ['explorer', 'board', 'stockfish', 'engine', 'استكشاف', 'محرك', 'رقعة'],
      payload: { kind: 'tab', tab: 'explorer' },
    },

    // Quick Filter Presets
    {
      id: 'filter:reset',
      category: 'filter',
      labelAr: 'إظهار كل المباريات (إعادة ضبط الفلتر)',
      labelEn: 'All Games (Reset Filters)',
      keywords: ['all', 'reset', 'clear', 'filter', 'كل', 'الكل', 'إعادة'],
      payload: {
        kind: 'filter_preset',
        platform: 'all',
        timeClasses: ALL_TIME_CLASSES,
        rated: 'all',
        reset: true,
      },
    },
    {
      id: 'filter:rated',
      category: 'filter',
      labelAr: 'فلتر: المباريات المصنفة فقط',
      labelEn: 'Filter: Rated Games Only',
      keywords: ['rated', 'competitive', 'مصنفة', 'مصنف', 'رسمية'],
      payload: { kind: 'filter_preset', rated: 'rated' },
    },
    {
      id: 'filter:blitz',
      category: 'filter',
      labelAr: 'فلتر: Blitz فقط',
      labelEn: 'Filter: Blitz Only',
      keywords: ['blitz', 'بليتز', 'سريع'],
      payload: { kind: 'filter_preset', timeClasses: ['blitz'] },
    },
    {
      id: 'filter:rapid',
      category: 'filter',
      labelAr: 'فلتر: Rapid فقط',
      labelEn: 'Filter: Rapid Only',
      keywords: ['rapid', 'رابيد'],
      payload: { kind: 'filter_preset', timeClasses: ['rapid'] },
    },
    {
      id: 'filter:bullet',
      category: 'filter',
      labelAr: 'فلتر: Bullet فقط',
      labelEn: 'Filter: Bullet Only',
      keywords: ['bullet', 'بوليت', 'خاطف'],
      payload: { kind: 'filter_preset', timeClasses: ['bullet'] },
    },
    {
      id: 'filter:lichess',
      category: 'filter',
      labelAr: 'فلتر: Lichess فقط',
      labelEn: 'Filter: Lichess Only',
      keywords: ['lichess', 'ليتشيس'],
      payload: { kind: 'filter_preset', platform: 'lichess' },
    },
    {
      id: 'filter:chesscom',
      category: 'filter',
      labelAr: 'فلتر: Chess.com فقط',
      labelEn: 'Filter: Chess.com Only',
      keywords: ['chess.com', 'chesscom', 'تشيس'],
      payload: { kind: 'filter_preset', platform: 'chess.com' },
    },

    // Actions
    {
      id: 'action:fetch',
      category: 'action',
      labelAr: 'الحسابات وجلب / استيراد المباريات',
      labelEn: 'Accounts, Fetch & Import Games',
      keywords: ['fetch', 'import', 'pgn', 'sync', 'account', 'جلب', 'استيراد', 'حساب'],
      payload: { kind: 'open_fetch' },
    },
    {
      id: 'action:shortcuts',
      category: 'action',
      labelAr: 'دليل اختصارات لوحة المفاتيح',
      labelEn: 'Keyboard Shortcuts Guide',
      shortcut: '?',
      keywords: ['help', 'keyboard', 'shortcuts', 'keys', 'اختصارات', 'مساعدة'],
      payload: { kind: 'open_shortcuts' },
    },
    {
      id: 'action:language',
      category: 'action',
      labelAr: 'تبديل اللغة (العربية / English)',
      labelEn: 'Switch Language (Arabic / English)',
      keywords: ['language', 'arabic', 'english', 'rtl', 'لغة', 'عربي', 'إنجليزي'],
      payload: { kind: 'toggle_language' },
    },
    {
      id: 'action:theme',
      category: 'action',
      labelAr: 'تبديل المظهر (داكن / فاتح)',
      labelEn: 'Toggle Theme (Dark / Light)',
      keywords: ['theme', 'dark', 'light', 'مظهر', 'داكن', 'فاتح'],
      payload: { kind: 'toggle_theme' },
    },
  ];

  // Top opening families from user games (up to 12)
  const familyCounts = new Map<string, number>();
  const oppMap = new Map<string, string[]>();

  for (const g of games) {
    const family = extractOpeningFamily(g.openingName, g.eco).familyName;
    if (family && family !== 'أخرى' && family !== 'Other') {
      familyCounts.set(family, (familyCounts.get(family) ?? 0) + 1);
    }
    const opp = (g.opponentName || '').trim();
    if (opp && opp.toLowerCase() !== 'opponent') {
      const list = oppMap.get(opp) ?? [];
      list.push(g.gameId);
      oppMap.set(opp, list);
    }
  }

  const topFamilies = Array.from(familyCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12);

  for (const [familyName, count] of topFamilies) {
    items.push({
      id: `opening:${familyName.toLowerCase()}`,
      category: 'opening',
      labelAr: familyName,
      labelEn: familyName,
      subtitleAr: `${count} مباراة — فتح في تحليل الافتتاحيات`,
      subtitleEn: `${count} ${count === 1 ? 'game' : 'games'} — open in Openings`,
      keywords: ['opening', 'افتتاح', familyName.toLowerCase()],
      payload: { kind: 'open_opening', familyName },
    });
  }

  const topOpponents = Array.from(oppMap.entries())
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 12);

  for (const [opponentName, gameIds] of topOpponents) {
    items.push({
      id: `opponent:${opponentName.toLowerCase()}`,
      category: 'opponent',
      labelAr: opponentName,
      labelEn: opponentName,
      subtitleAr: `${gameIds.length} مباراة ضد هذا الخصم`,
      subtitleEn: `${gameIds.length} ${gameIds.length === 1 ? 'game' : 'games'} vs opponent`,
      keywords: ['opponent', 'player', 'خصم', opponentName.toLowerCase()],
      payload: { kind: 'open_opponent', opponentName, gameIds },
    });
  }

  return items;
}

export function filterQuickCommands(
  items: readonly QuickCommandItem[],
  rawQuery: string
): QuickCommandItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    // Keep top navigation/filter/action items first plus top 5 openings & 5 opponents
    const primary = items.filter(
      (i) => i.category === 'navigate' || i.category === 'filter' || i.category === 'action'
    );
    const openings = items.filter((i) => i.category === 'opening').slice(0, 5);
    const opponents = items.filter((i) => i.category === 'opponent').slice(0, 5);
    return [...primary, ...openings, ...opponents];
  }

  const scored: Array<{ item: QuickCommandItem; score: number }> = [];
  for (const item of items) {
    const la = item.labelAr.toLowerCase();
    const le = item.labelEn.toLowerCase();
    const sa = (item.subtitleAr || '').toLowerCase();
    const se = (item.subtitleEn || '').toLowerCase();
    let score = 0;

    if (la.startsWith(q) || le.startsWith(q)) score = 100;
    else if (la.includes(q) || le.includes(q)) score = 70;
    else if (item.keywords.some((kw) => kw.toLowerCase().startsWith(q))) score = 55;
    else if (item.keywords.some((kw) => kw.toLowerCase().includes(q))) score = 40;
    else if (sa.includes(q) || se.includes(q)) score = 25;

    if (score > 0) scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  return scored.map((s) => s.item);
}

export function computeAccuracyPulse(
  games: readonly AnalyzedGame[],
  windowSize: number = 15,
  svgWidth: number = 148,
  svgHeight: number = 34
): AccuracyPulseSummary | null {
  const valid = games.filter(
    (g) =>
      Number.isFinite(g.userAccuracy) &&
      g.userAccuracy > 0 &&
      g.userAccuracy <= 100
  );
  if (valid.length === 0) return null;

  const fallbackCount = games.filter(
    (g) => g.engineBackend === 'fallback'
  ).length;

  const ratedValid = valid.filter((g) => g.rated === true);
  const isRatedOnly = ratedValid.length >= 3;
  const source = isRatedOnly ? ratedValid : valid;

  // Sort newest-first, slice window, then reverse to chronological left->right
  const newestFirst = [...source].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const windowNewest = newestFirst.slice(0, Math.max(1, windowSize));
  const chrono = [...windowNewest].reverse();

  const accs = chrono.map((g) => g.userAccuracy);
  const minAcc = Math.min(...accs);
  const maxAcc = Math.max(...accs);
  const avgAccuracy = accs.reduce((s, v) => s + v, 0) / accs.length;

  let pts = 0;
  for (const g of windowNewest) {
    if (g.result === 'win') pts += 1;
    else if (g.result === 'draw') pts += 0.5;
  }
  const scorePct = (pts / windowNewest.length) * 100;

  let deltaAcc: number | null = null;
  if (windowNewest.length >= 7) {
    const newest5 = windowNewest.slice(0, 5);
    const prior = windowNewest.slice(5);
    const newestAvg = newest5.reduce((s, g) => s + g.userAccuracy, 0) / newest5.length;
    const priorAvg = prior.reduce((s, g) => s + g.userAccuracy, 0) / prior.length;
    deltaAcc = Number((newestAvg - priorAvg).toFixed(1));
  }

  const padX = 3;
  const padY = 4;
  const innerW = Math.max(1, svgWidth - padX * 2);
  const innerH = Math.max(1, svgHeight - padY * 2);
  const span = Math.max(10, maxAcc - minAcc);
  const baseMin = Math.max(0, minAcc - Math.max(0, (10 - (maxAcc - minAcc)) / 2));

  const points: AccuracyPulsePoint[] = chrono.map((g, idx) => {
    const x =
      chrono.length === 1
        ? svgWidth / 2
        : Number((padX + (idx / (chrono.length - 1)) * innerW).toFixed(2));
    const norm = Math.max(0, Math.min(1, (g.userAccuracy - baseMin) / span));
    const y = Number((padY + (1 - norm) * innerH).toFixed(2));
    return {
      gameId: g.gameId,
      accuracy: Number(g.userAccuracy.toFixed(1)),
      result: g.result,
      opponentName: g.opponentName || '',
      createdAt: g.createdAt || 0,
      x,
      y,
    };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const firstX = points[0].x;
  const lastX = points[points.length - 1].x;
  const areaPath =
    points.length >= 2
      ? `M ${firstX} ${svgHeight - 1} L ${points
          .map((p) => `${p.x} ${p.y}`)
          .join(' L ')} L ${lastX} ${svgHeight - 1} Z`
      : '';

  return {
    points,
    polyline,
    areaPath,
    windowCount: windowNewest.length,
    isRatedOnly,
    avgAccuracy: Number(avgAccuracy.toFixed(1)),
    scorePct: Math.round(scorePct),
    deltaAcc,
    minAcc: Number(minAcc.toFixed(1)),
    maxAcc: Number(maxAcc.toFixed(1)),
    fallbackCount,
  };
}

export function resolveCoachSwipeAction(
  dx: number,
  dy: number,
  isAr: boolean,
  minDistance: number = 48
): 'prev' | 'next' | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.abs(dx) < minDistance) return null;
  if (Math.abs(dx) <= Math.abs(dy) * 1.5) return null;
  // In LTR, swiping left (dx < 0) moves to the next card.
  // In RTL, swiping right (dx > 0) moves forward to the next card.
  if (isAr) {
    return dx > 0 ? 'next' : 'prev';
  }
  return dx < 0 ? 'next' : 'prev';
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: string;
    isContentEditable?: boolean;
  };
  const tag = (el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

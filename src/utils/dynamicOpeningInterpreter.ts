import { Chess, Color, Square } from 'chess.js';
import { AppLanguage } from '../types/chess';
import { hashCoachSeed } from './playerCoachProfile';
import type {
  BilingualText,
  OpeningHierarchyLevel,
  OpeningStyleTag,
  ResolvedOpeningKnowledge,
} from './openingKnowledge';
import {
  lookupOfflineEcoOpening,
  type LichessOpeningMatch,
} from './lichessOpeningsDb';

// =========================================================================
// 1. SMART ARABIC GLOSSARY FORMATTER (FOR ALL ~3,500+ LICHESS OPENINGS)
// =========================================================================

/**
 * Full-phrase exact matches (case-insensitive) for the most iconic opening families,
 * gambits, and variations so Arabic output reads with natural Modern Standard Arabic flow.
 */
const EXACT_PHRASE_AR_MAP: ReadonlyArray<[RegExp, string]> = [
  [/^englund gambit complex$/i, 'مجمع غامبيت إنغلوند'],
  [/^englund gambit$/i, 'غامبيت إنغلوند'],
  [/^englund gambit declined$/i, 'غامبيت إنغلوند المرفوض'],
  [/^englund gambit accepted$/i, 'غامبيت إنغلوند المقبول'],
  [/^stafford gambit$/i, 'غامبيت ستافورد'],
  [/^budapest defense$/i, 'دفاع بودابست'],
  [/^budapest gambit$/i, 'غامبيت بودابست'],
  [/^benko gambit$/i, 'غامبيت بينكو'],
  [/^benko gambit accepted$/i, 'غامبيت بينكو المقبول'],
  [/^benko gambit declined$/i, 'غامبيت بينكو المرفوض'],
  [/^danish gambit$/i, 'الغامبيت الدنماركي'],
  [/^danish gambit accepted$/i, 'الغامبيت الدنماركي المقبول'],
  [/^danish gambit declined$/i, 'الغامبيت الدنماركي المرفوض'],
  [/^latvian gambit$/i, 'الغامبيت اللاتفي'],
  [/^latvian gambit accepted$/i, 'الغامبيت اللاتفي المقبول'],
  [/^elephant gambit$/i, 'غامبيت الفيل'],
  [/^albin countergambit$/i, 'غامبيت ألبين المضاد'],
  [/^traxler counterattack$/i, 'هجوم تراكسلر المضاد'],
  [/^blackmar-diemer gambit$/i, 'غامبيت بلاكمر-ديمر'],
  [/^evans gambit$/i, 'غامبيت إيفانز'],
  [/^evans gambit accepted$/i, 'غامبيت إيفانز المقبول'],
  [/^evans gambit declined$/i, 'غامبيت إيفانز المرفوض'],
  [/^alien gambit$/i, 'غامبيت إيلين'],
  [/^smith-morra gambit$/i, 'غامبيت سميث-مورا'],
  [/^smith-morra gambit accepted$/i, 'غامبيت سميث-مورا المقبول'],
  [/^smith-morra gambit declined$/i, 'غامبيت سميث-مورا المرفوض'],
  [/^halloween gambit$/i, 'غامبيت هالوين'],
  [/^fried liver attack$/i, 'هجوم الكبد المقلي'],
  [/^from'?s gambit$/i, 'غامبيت فروم'],
  [/^wing gambit$/i, 'غامبيت الجناح'],
  [/^rousseau gambit$/i, 'غامبيت روسو'],
  [/^schliemann defense$/i, 'دفاع شليمان'],
  [/^cochrane gambit$/i, 'غامبيت كوكرين'],
  [/^g[öo]ring gambit$/i, 'غامبيت غورينغ'],
  [/^damiano defense$/i, 'دفاع داميانو'],
  [/^grob opening$/i, 'افتتاح غروب'],
  [/^borg defense$/i, 'دفاع بورغ'],
  [/^queen'?s gambit$/i, 'غامبيت الوزير'],
  [/^queen'?s gambit declined$/i, 'غامبيت الوزير المرفوض'],
  [/^queen'?s gambit accepted$/i, 'غامبيت الوزير المقبول'],
  [/^king'?s gambit$/i, 'غامبيت الملك'],
  [/^king'?s gambit accepted$/i, 'غامبيت الملك المقبول'],
  [/^king'?s gambit declined$/i, 'غامبيت الملك المرفوض'],
  [/^caro-kann defense$/i, 'دفاع كارو-كان'],
  [/^sicilian defense$/i, 'الدفاع الصقلي'],
  [/^french defense$/i, 'الدفاع الفرنسي'],
  [/^italian game$/i, 'الافتتاح الإيطالي'],
  [/^ruy lopez$/i, 'الافتتاح الإسباني'],
  [/^spanish game$/i, 'الافتتاح الإسباني'],
  [/^scotch game$/i, 'الافتتاح الإسكتلندي'],
  [/^scotch gambit$/i, 'غامبيت الإسكتلندي'],
  [/^vienna game$/i, 'افتتاح فيينا'],
  [/^vienna gambit$/i, 'غامبيت فيينا'],
  [/^petrov'?s defense$/i, 'دفاع بتروف'],
  [/^russian game$/i, 'دفاع بتروف'],
  [/^philidor defense$/i, 'دفاع فيليدور'],
  [/^scandinavian defense$/i, 'الدفاع الإسكندنافي'],
  [/^alekhine'?s defense$/i, 'دفاع أليخين'],
  [/^pirc defense$/i, 'دفاع بيرك'],
  [/^modern defense$/i, 'الدفاع الحديث'],
  [/^king'?s indian defense$/i, 'الدفاع الهندي للملك'],
  [/^king'?s indian attack$/i, 'الهجوم الهندي للملك'],
  [/^queen'?s indian defense$/i, 'الدفاع الهندي للوزير'],
  [/^nimzo-indian defense$/i, 'الدفاع النيمزو-هندي'],
  [/^bogo-indian defense$/i, 'الدفاع البوغو-هندي'],
  [/^gr[üu]nfeld defense$/i, 'دفاع غرونفيلد'],
  [/^slav defense$/i, 'الدفاع السلافي'],
  [/^semi-slav defense$/i, 'الدفاع شبه السلافي'],
  [/^catalan opening$/i, 'الافتتاح الكاتالاني'],
  [/^london system$/i, 'نظام لندن'],
  [/^jobava london system$/i, 'نظام جوبافا لندن'],
  [/^english opening$/i, 'الافتتاح الإنجليزي'],
  [/^r[ée]ti opening$/i, 'افتتاح ريتي'],
  [/^bird'?s opening$/i, 'افتتاح بيرد'],
  [/^dutch defense$/i, 'الدفاع الهولندي'],
  [/^benoni defense$/i, 'دفاع بينوني'],
  [/^trompowsky attack$/i, 'هجوم ترومبوفسكي'],
  [/^torre attack$/i, 'هجوم توري'],
  [/^colle system$/i, 'نظام كولي'],
  [/^ponziani opening$/i, 'افتتاح بونزياني'],
  [/^four knights game$/i, 'افتتاح الأحصنة الأربعة'],
  [/^three knights opening$/i, 'افتتاح الأحصنة الثلاثة'],
  [/^bishop'?s opening$/i, 'افتتاح الفيل'],
  [/^center game$/i, 'لعبة الوسط'],
  [/^king'?s pawn game$/i, 'بداية بيدق الملك'],
  [/^queen'?s pawn game$/i, 'بداية بيدق الوزير'],
  [/^nimzo-larsen attack$/i, 'هجوم نيمزو-لارسن'],
  [/^owen'?s defense$/i, 'دفاع أوين'],
  [/^nimzowitsch defense$/i, 'دفاع نيمزوفيتش'],
  [/^indian defense$/i, 'الدفاع الهندي'],
  [/^old indian defense$/i, 'الدفاع الهندي القديم'],
  [/^tarrasch defense$/i, 'دفاع تاراش'],
  [/^chigorin defense$/i, 'دفاع تشيغورين'],
  [/^baltic defense$/i, 'الدفاع البلطيقي'],
  [/^marshall defense$/i, 'دفاع مارشال'],
  [/^rossolimo variation$/i, 'تفريعة روسوليمو'],
  [/^nyezhmetdinov-rossolimo attack$/i, 'هجوم نجمتدينوف-روسوليمو'],
  [/^moscow variation$/i, 'تفريعة موسكو'],
  [/^canal attack$/i, 'هجوم كانال'],
  [/^delayed alapin$/i, 'ألابين المؤجل'],
  [/^alapin variation$/i, 'تفريعة ألابين'],
  [/^najdorf variation$/i, 'تفريعة نايدورف'],
  [/^dragon variation$/i, 'تفريعة التنين'],
  [/^accelerated dragon$/i, 'التنين المُعجّل'],
  [/^sveshnikov variation$/i, 'تفريعة سفيشنيكوف'],
  [/^taimanov variation$/i, 'تفريعة تايمانوف'],
  [/^kan variation$/i, 'تفريعة كان'],
  [/^giuoco piano$/i, 'جيكو بيانو (الافتتاح الإيطالي الهاديء)'],
  [/^giuoco pianissimo$/i, 'جيكو بيانيسيمو'],
  [/^grand prix attack$/i, 'هجوم غراند بري'],
  [/^bowdler attack$/i, 'هجوم بادلر'],
  [/^main line$/i, 'الخط الرئيسي'],
  [/^classical variation$/i, 'التفريعة الكلاسيكية'],
  [/^advance variation$/i, 'التفريعة المتقدمة'],
  [/^exchange variation$/i, 'تفريعة التكسير'],
  [/^modern variation$/i, 'التفريعة الحديثة'],
  [/^closed variation$/i, 'التفريعة المغلقة'],
  [/^open variation$/i, 'التفريعة المفتوحة'],
  [/^fianchetto variation$/i, 'تفريعة الفيانشيتو'],
  [/^two knights defense$/i, 'دفاع الحصانين'],
  [/^two knights attack$/i, 'هجوم الحصانين'],
  [/^accepted$/i, 'مقبول'],
  [/^declined$/i, 'مرفوض'],
];

/**
 * Iconic proper names & opening descriptors for compositional Arabic translation.
 */
const PROPER_NAME_AR_MAP: Readonly<Record<string, string>> = {
  englund: 'إنغلوند',
  stafford: 'ستافورد',
  budapest: 'بودابست',
  benko: 'بينكو',
  danish: 'الدنماركي',
  latvian: 'اللاتفي',
  traxler: 'تراكسلر',
  'blackmar-diemer': 'بلاكمر-ديمر',
  evans: 'إيفانز',
  alien: 'إيلين',
  albin: 'ألبين',
  elephant: 'الفيل',
  damiano: 'داميانو',
  grob: 'غروب',
  borg: 'بورغ',
  from: 'فروم',
  "from's": 'فروم',
  'smith-morra': 'سميث-مورا',
  morra: 'مورا',
  wing: 'الجناح',
  halloween: 'هالوين',
  rousseau: 'روسو',
  schliemann: 'شليمان',
  cochrane: 'كوكرين',
  goring: 'غورينغ',
  göring: 'غورينغ',
  tal: 'تال',
  short: 'شورت',
  karpov: 'كاربوف',
  panov: 'بانوف',
  tartakower: 'تارتاكوفر',
  najdorf: 'نايدورف',
  dragon: 'التنين',
  sveshnikov: 'سفيشنيكوف',
  taimanov: 'تايمانوف',
  kan: 'كان',
  alapin: 'ألابين',
  rossolimo: 'روسوليمو',
  nyezhmetdinov: 'نجمتدينوف',
  nezhmetdinov: 'نجمتدينوف',
  moscow: 'موسكو',
  canal: 'كانال',
  bowdler: 'باودلر',
  sozin: 'سوزين',
  velimirovic: 'فيليميروفيتش',
  richter: 'ريختر',
  rauzer: 'راوزر',
  kalashnikov: 'كلاشنيكوف',
  scheveningen: 'شيفينينغن',
  paulsen: 'بولسن',
  maroczy: 'ماروتسي',
  pelikan: 'بيليكان',
  breyer: 'براير',
  harrwitz: 'هارفيتس',
  yugoslav: 'يوغوسلاف',
  winawer: 'فيناور',
  rubinstein: 'روبنشتاين',
  tarrasch: 'تاراش',
  steinitz: 'شتاينيتز',
  marshall: 'مارشال',
  berlin: 'برلين',
  morphy: 'مورفي',
  lasker: 'لاسكر',
  alekhine: 'أليخين',
  petrov: 'بتروف',
  philidor: 'فيليدور',
  scandinavian: 'الإسكندنافي',
  sicilian: 'الصقلي',
  french: 'الفرنسي',
  'caro-kann': 'كارو-كان',
  italian: 'الإيطالي',
  scotch: 'الإسكتلندي',
  vienna: 'فيينا',
  london: 'لندن',
  catalan: 'الكاتالاني',
  slav: 'السلافي',
  'semi-slav': 'شبه السلافي',
  grunfeld: 'غرونفيلد',
  grünfeld: 'غرونفيلد',
  dutch: 'الهولندي',
  benoni: 'بينوني',
  english: 'الإنجليزي',
  reti: 'ريتي',
  réti: 'ريتي',
  bird: 'بيرد',
  "bird's": 'بيرد',
  nimzo: 'نيمزو',
  pirc: 'بيرك',
  stockholm: 'ستوكهولم',
  soller: 'سولر',
  ryder: 'رايدر',
  icelandic: 'الأيسلندي',
  portuguese: 'البرتغالي',
  polish: 'البولندي',
  baltic: 'البلطيقي',
  chigorin: 'تشيغورين',
  botvinnik: 'بوتفينيك',
  smyslov: 'سميسلوف',
  fischer: 'فيشر',
  spassky: 'سباسكي',
  kasparov: 'كاسباروف',
  capablanca: 'كابابلانكا',
  kramnik: 'كرامنيك',
  sämisch: 'ساميش',
  samisch: 'ساميش',
  austrian: 'النمساوي',
  accelerated: 'المُعجَّل',
  reversed: 'المعكوس',
  deferred: 'المؤجل',
  symmetrical: 'المتماثل',
  classical: 'الكلاسيكي',
  modern: 'الحديث',
  orthodox: 'الأرثوذكسي',
  closed: 'المغلق',
  open: 'المفتوح',
  advance: 'المتقدم',
  exchange: 'التكسير',
  fianchetto: 'الفيانشيتو',
  accepted: 'مقبول',
  declined: 'مرفوض',
  main: 'الرئيسي',
  hypermodern: 'فائق الحداثة',
};

interface HeadNounRule {
  pattern: RegExp;
  arabicHead: string;
}

const HEAD_NOUN_RULES: readonly HeadNounRule[] = [
  { pattern: /\bcountergambit\b/i, arabicHead: 'غامبيت مضاد' },
  { pattern: /\bcounterattack\b/i, arabicHead: 'هجوم مضاد' },
  { pattern: /\bgambit\b/i, arabicHead: 'غامبيت' },
  { pattern: /\btrap\b/i, arabicHead: 'فخ' },
  { pattern: /\battack\b/i, arabicHead: 'هجوم' },
  { pattern: /\bdefen[cs]e\b/i, arabicHead: 'دفاع' },
  { pattern: /\bvariation\b/i, arabicHead: 'تفريعة' },
  { pattern: /\bsystem\b/i, arabicHead: 'نظام' },
  { pattern: /\bopening\b/i, arabicHead: 'افتتاح' },
  { pattern: /\bline\b/i, arabicHead: 'خط' },
  { pattern: /\bgame\b/i, arabicHead: 'افتتاح' },
  { pattern: /\bcomplex\b/i, arabicHead: 'مجمع' },
];

function translateDescriptorWordsToArabic(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';

  // Check exact map first
  for (const [re, ar] of EXACT_PHRASE_AR_MAP) {
    if (re.test(cleaned)) return ar;
  }

  // Handle trailing Accepted / Declined qualifiers cleanly
  let statusSuffix = '';
  let core = cleaned;
  if (/\baccepted$/i.test(core)) {
    statusSuffix = ' المقبول';
    core = core.replace(/\baccepted$/i, '').trim();
  } else if (/\bdeclined$/i.test(core)) {
    statusSuffix = ' المرفوض';
    core = core.replace(/\bdeclined$/i, '').trim();
  }

  for (const [re, ar] of EXACT_PHRASE_AR_MAP) {
    if (re.test(core)) return `${ar}${statusSuffix}`;
  }

  // Extract structural head noun (Gambit / Attack / Defense / Variation / Trap / System)
  let arabicHead = '';
  for (const rule of HEAD_NOUN_RULES) {
    if (rule.pattern.test(core)) {
      arabicHead = rule.arabicHead;
      core = core.replace(rule.pattern, '').replace(/\s+/g, ' ').trim();
      break;
    }
  }

  // Translate remaining words token-by-token (keeping unknown proper names readable in Latin)
  const translatedTokens = core
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const lower = tok.toLowerCase().replace(/^["']|["']$/g, '');
      if (PROPER_NAME_AR_MAP[lower]) {
        return PROPER_NAME_AR_MAP[lower];
      }
      // Handle hyphenated names like "Hartlaub-Charlick" -> translate known parts or keep readable
      if (tok.includes('-')) {
        const parts = tok.split('-');
        const allKnown = parts.every((p) => Boolean(PROPER_NAME_AR_MAP[p.toLowerCase()]));
        if (allKnown) {
          return parts.map((p) => PROPER_NAME_AR_MAP[p.toLowerCase()]).join('-');
        }
      }
      return tok;
    });

  const qualifier = translatedTokens.join(' ').trim();
  if (arabicHead && qualifier) {
    // Handle "Countergambit" natural Arabic word order ("غامبيت X المضاد")
    if (arabicHead === 'غامبيت مضاد') {
      return `غامبيت ${qualifier} المضاد${statusSuffix}`;
    }
    if (arabicHead === 'هجوم مضاد') {
      return `هجوم ${qualifier} المضاد${statusSuffix}`;
    }
    return `${arabicHead} ${qualifier}${statusSuffix}`;
  }
  if (arabicHead) {
    return `${arabicHead}${statusSuffix}`;
  }
  return `${qualifier || cleaned}${statusSuffix}`;
}

/**
 * Translates a single Lichess opening segment (family, variation, or sub-variation)
 * into clean, natural Modern Standard Arabic.
 */
export function translateOpeningSegmentToArabic(segment: string): string {
  return translateDescriptorWordsToArabic(segment);
}

/**
 * Parses a Lichess opening name (`Family: Variation, Sub-variation`) into
 * structured bilingual family, full display name, breadcrumb array, and hierarchy level.
 */
export function parseLichessOpeningHierarchy(englishName: string): {
  level: OpeningHierarchyLevel;
  family: BilingualText;
  fullName: BilingualText;
  breadcrumb: BilingualText[];
} {
  const cleaned = (englishName || '').trim();
  const colonIdx = cleaned.indexOf(':');
  const rawFamily = colonIdx !== -1 ? cleaned.slice(0, colonIdx).trim() : cleaned;
  const rawRest = colonIdx !== -1 ? cleaned.slice(colonIdx + 1).trim() : '';

  const subParts = rawRest
    ? rawRest
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const familyAr = translateOpeningSegmentToArabic(rawFamily);
  const family: BilingualText = { ar: familyAr, en: rawFamily };

  const breadcrumb: BilingualText[] = [family];
  for (const part of subParts.slice(0, 2)) {
    breadcrumb.push({
      ar: translateOpeningSegmentToArabic(part),
      en: part,
    });
  }

  const level: OpeningHierarchyLevel =
    breadcrumb.length >= 3 ? 3 : breadcrumb.length === 2 ? 2 : 1;

  const fullNameAr =
    breadcrumb.length === 1
      ? family.ar
      : `${family.ar} — ${breadcrumb
          .slice(1)
          .map((b) => b.ar)
          .join('، ')}`;

  return {
    level,
    family,
    fullName: { ar: fullNameAr, en: cleaned },
    breadcrumb,
  };
}

// =========================================================================
// 2. BOARD-AWARE MOVE INSPECTION & DYNAMIC STYLE INFERENCE
// =========================================================================

export interface BoardMoveTraits {
  isPawnMove: boolean;
  isCapture: boolean;
  isCheck: boolean;
  isCastle: boolean;
  isPieceDevelopment: boolean;
  isCentralChallenge: boolean;
  isFlankPush: boolean;
  offersUndefendedPieceOrPawn: boolean;
  offeredPieceType: 'p' | 'n' | 'b' | 'r' | 'q' | null;
  targetSquare: string | null;
}

const CENTRAL_SQUARES = new Set(['d4', 'd5', 'e4', 'e5']);
const FLANK_FILES = new Set(['a', 'b', 'c', 'f', 'g', 'h']);

export function inspectOpeningMoveBoardTraits(params: {
  fenBefore?: string;
  fenAfter?: string;
  san?: string;
  uci?: string;
}): BoardMoveTraits {
  const fallback: BoardMoveTraits = {
    isPawnMove: false,
    isCapture: Boolean(params.san && params.san.includes('x')),
    isCheck: Boolean(params.san && (params.san.includes('+') || params.san.includes('#'))),
    isCastle: Boolean(params.san && params.san.startsWith('O-O')),
    isPieceDevelopment: false,
    isCentralChallenge: false,
    isFlankPush: false,
    offersUndefendedPieceOrPawn: false,
    offeredPieceType: null,
    targetSquare: null,
  };

  if (!params.fenBefore || !params.fenAfter) return fallback;

  try {
    const before = new Chess(params.fenBefore);
    const after = new Chess(params.fenAfter);
    const moverColor = before.turn();
    const enemyColor: Color = moverColor === 'w' ? 'b' : 'w';

    let fromSq: Square | null = null;
    let toSq: Square | null = null;
    if (params.uci && params.uci.length >= 4) {
      fromSq = params.uci.slice(0, 2) as Square;
      toSq = params.uci.slice(2, 4) as Square;
    } else if (params.san) {
      const m = before.move(params.san);
      if (m) {
        fromSq = m.from;
        toSq = m.to;
      }
    }

    if (!fromSq || !toSq) return fallback;

    const movedPiece = after.get(toSq);
    const isPawnMove = movedPiece?.type === 'p';
    const isCapture = Boolean(params.san?.includes('x') || before.get(toSq));
    const isCastle = Boolean(params.san?.startsWith('O-O'));
    const isCheck = after.inCheck();
    const backRank = moverColor === 'w' ? '1' : '8';
    const isPieceDevelopment =
      Boolean(movedPiece && (movedPiece.type === 'n' || movedPiece.type === 'b')) &&
      fromSq[1] === backRank;
    const isCentralChallenge = isPawnMove && CENTRAL_SQUARES.has(toSq);
    const isFlankPush = isPawnMove && FLANK_FILES.has(toSq[0]);

    // Check if the moved piece/pawn is immediately capturable on toSq while undefended
    let offersUndefendedPieceOrPawn = false;
    let offeredPieceType: 'p' | 'n' | 'b' | 'r' | 'q' | null = null;
    if (movedPiece && movedPiece.type !== 'k') {
      const enemyCapturesToSq = after
        .moves({ verbose: true })
        .filter((m) => m.to === toSq && m.color === enemyColor);
      if (enemyCapturesToSq.length > 0) {
        // Check if mover can recapture on toSq after the first enemy capture
        const sim = new Chess(params.fenAfter);
        const cap = sim.move(enemyCapturesToSq[0]);
        if (cap) {
          const recaptures = sim
            .moves({ verbose: true })
            .filter((m) => m.to === toSq && m.color === moverColor);
          if (recaptures.length === 0) {
            offersUndefendedPieceOrPawn = true;
            offeredPieceType = movedPiece.type;
          }
        }
      }
    }

    return {
      isPawnMove,
      isCapture,
      isCheck,
      isCastle,
      isPieceDevelopment,
      isCentralChallenge,
      isFlankPush,
      offersUndefendedPieceOrPawn,
      offeredPieceType,
      targetSquare: toSq,
    };
  } catch {
    return fallback;
  }
}

export function inferOpeningStyleFromNameAndTraits(
  englishName: string,
  traits?: BoardMoveTraits
): OpeningStyleTag {
  const lower = englishName.toLowerCase();
  const colonIdx = lower.indexOf(':');
  const subPart = colonIdx !== -1 ? lower.slice(colonIdx + 1) : '';
  const isQueensGambitParent = /^queen'?s\s+gambit\b/.test(lower);

  // Explicit gambits / countergambits / traps
  if (
    /\b(countergambit|trap)\b/.test(lower) ||
    (/\bgambit\b/.test(subPart)) ||
    (/\bgambit\b/.test(lower) && !isQueensGambitParent) ||
    traits?.offersUndefendedPieceOrPawn
  ) {
    return 'gambit';
  }

  // Sharp attacks & counterattacks
  if (
    /\b(attack|counterattack|fried liver|yugoslav|najdorf|dragon|sveshnikov|winawer|poisoned|sharp|storm|aggressive|sacrifice)\b/.test(
      lower
    )
  ) {
    return 'sharp_attack';
  }

  // Hypermodern & fianchetto setups
  if (
    /\b(hypermodern|fianchetto|pirc|modern|alekhine|gr[üu]nfeld|r[ée]ti|nimzo-larsen|owen|king'?s indian|queen'?s indian|benoni|grob)\b/.test(
      lower
    )
  ) {
    return 'hypermodern';
  }

  // Closed & maneuvering systems
  if (/\b(closed|advance|french|english|blocked|steinitz|maneuver)\b/.test(lower)) {
    return 'closed_maneuver';
  }

  // Open & tactical battles
  if (/\b(open|scotch|vienna|italian|scandinavian|center|tactical|accepted|accelerated)\b/.test(lower)) {
    return 'tactical_open';
  }

  // Classical / solid / exchange / declined
  if (/\b(classical|orthodox|exchange|declined|slav|caro-kann|london|colle|petrov|philidor|berlin|deferred|system)\b/.test(lower)) {
    return 'solid_positional';
  }

  if (traits?.isFlankPush) return 'hypermodern';
  if (traits?.isCentralChallenge || traits?.isCapture) return 'tactical_open';
  return 'solid_positional';
}

// =========================================================================
// 3. DYNAMIC OPENING INTERPRETER (WORKS AUTOMATICALLY FOR ALL 3,500+ LINES)
// =========================================================================

export function interpretLichessOpeningEntry(params: {
  match: LichessOpeningMatch;
  fenBefore?: string;
  fenAfter?: string;
  san?: string;
  uci?: string;
  gameId?: string;
}): ResolvedOpeningKnowledge {
  const { match, fenBefore, fenAfter, san, uci, gameId } = params;
  const hierarchy = parseLichessOpeningHierarchy(match.name);
  const traits = inspectOpeningMoveBoardTraits({ fenBefore, fenAfter, san, uci });
  const style = inferOpeningStyleFromNameAndTraits(match.name, traits);

  const seed = hashCoachSeed(gameId, match.plyDepth, san || match.name, 'dyn_open');
  const pick = <T,>(arr: readonly T[]): T => arr[seed % arr.length];

  const sq = traits.targetSquare ? ` (${traits.targetSquare})` : '';
  const nameAr = hierarchy.fullName.ar;
  const nameEn = hierarchy.fullName.en;

  let ideaAr: string;
  let ideaEn: string;
  let planWhite: BilingualText;
  let planBlack: BilingualText;

  if (style === 'gambit') {
    ideaAr = pick([
      traits.offersUndefendedPieceOrPawn
        ? `${nameAr} (${match.eco}): تضحية جريئة${sq} تبحث عن المبادرة السريعة وفتح خطوط هجومية وإرباك الخصم مبكراً.`
        : `${nameAr} (${match.eco}): تفريع غامبيت هجومي يُراهن على سرعة الانتشار والمبادرة التكتيكية مقابل المغامرة المادية.`,
      `${nameAr} (${match.eco}): خط تضحية حاد يهدف لجرّ المباراة إلى معركة تكتيكية مشتعلة واختبار دقة دفاع الخصم.`,
    ]);
    ideaEn = pick([
      traits.offersUndefendedPieceOrPawn
        ? `${nameEn} (${match.eco}): A bold gambit offer${sq} trading material for rapid initiative, open lines, and early tactical traps.`
        : `${nameEn} (${match.eco}): A sharp gambit line prioritizing piece activity and direct initiative over quiet development.`,
      `${nameEn} (${match.eco}): An enterprising sacrificial track aiming to steer the game into sharp tactical complications.`,
    ]);
    planWhite = {
      ar: 'موازنة قبول التضحية مع سرعة النشر وتأمين الملك، وتفادي الأفخاخ التكتيكية المبكرة.',
      en: 'Balance material gains with fast development and king safety while sidestepping early tactical traps.',
    };
    planBlack = {
      ar: 'تفعيل القطع بأقصى سرعة وخلق تهديدات مباشرة على الوسط والملك قبل أن يثبّت الخصم تفوقه.',
      en: 'Activate pieces at top speed and generate concrete threats before the opponent consolidates.',
    };
  } else if (style === 'sharp_attack') {
    ideaAr = pick([
      `${nameAr} (${match.eco}): تفريع هجومي حاد${sq} يُشعل الصراع التكتيكي ويمنح الأولوية للمبادرة والضغط المباشر.`,
      `${nameAr} (${match.eco}): مسار ديناميكي شرس يفتح المجال لهجوم سريع وحسابات دقيقة في وسط المباراة.`,
    ]);
    ideaEn = pick([
      `${nameEn} (${match.eco}): A sharp, aggressive line${sq} raising tactical tension and fighting directly for the initiative.`,
      `${nameEn} (${match.eco}): A dynamic attacking branch setting up concrete tactical battles and active piece play.`,
    ]);
    planWhite = {
      ar: 'استثمار نشاط القطع وفتح الخطوط نحو ملك الخصم مع الانتباه للهجمات المضادة في الوسط.',
      en: 'Press the attack with active pieces and open lines while staying alert to central counterstrikes.',
    };
    planBlack = {
      ar: 'امتصاص الضغط المبكر بانتشار نشط وتوجيه ضربة مضادة دقيقة في الوسط أو الجناح المقابل.',
      en: 'Meet the attack with energetic development and a timely counterstrike in the center or opposite wing.',
    };
  } else if (style === 'hypermodern') {
    ideaAr = pick([
      `${nameAr} (${match.eco}): خيار فائق الحداثة${sq} يضغط على الوسط عن بُعد عبر الأقطار والقطع قبل كسر هيكل البيادق.`,
      `${nameAr} (${match.eco}): أسلوب مرن يسمح للخصم باحتلال الوسط مؤقتاً تمهيداً لتقويضه بالقطع وضربات الأجنحة.`,
    ]);
    ideaEn = pick([
      `${nameEn} (${match.eco}): A flexible hypermodern choice${sq} pressuring the center from afar before striking back at the pawn structure.`,
      `${nameEn} (${match.eco}): A provocative, flexible setup inviting central expansion so it can be undermined with active pieces.`,
    ]);
    planWhite = {
      ar: 'الحفاظ على تماسك الوسط وتنسيق القطع دون تمدد مفرط يمنح الخصم أهدافاً سهلة.',
      en: 'Maintain a sturdy, well-supported center without overextending pawns into targets.',
    };
    planBlack = {
      ar: 'تنشيط الفيلة على الأقطار الطويلة وتوجيه ضربة توقيتية دقيقة لتفكيك وسط الخصم.',
      en: 'Activate long-diagonal bishops and time a sharp pawn break to undermine the opposing center.',
    };
  } else if (style === 'closed_maneuver') {
    ideaAr = pick([
      `${nameAr} (${match.eco}): مسار استراتيجي مغلق${sq} يركّز على سلاسل البيادق والمناورات الصبورة وإعداد الكسر المناسب.`,
      `${nameAr} (${match.eco}): تفريع موضعي هادئ يمنح الأولوية للسيطرة على المساحة وتحسين مواقع القطع تدريجياً.`,
    ]);
    ideaEn = pick([
      `${nameEn} (${match.eco}): A closed strategic structure${sq} centered on pawn chains, patient maneuvering, and well-timed pawn breaks.`,
      `${nameEn} (${match.eco}): A disciplined positional line focused on space control and gradual piece rerouting.`,
    ]);
    planWhite = {
      ar: 'استغلال ميزة المساحة، تقييد قطع الخصم، وتحضير كسر بيدقي مدروس في الجناح الأنسب.',
      en: 'Capitalize on space, restrict opposing minor pieces, and prepare a well-supported pawn break.',
    };
    planBlack = {
      ar: 'تقويض قاعدة سلسلة البيادق بكسر جانبي مناسب وتنشيط القطع المقيّدة نحو مربعات مؤثرة.',
      en: 'Undermine the base of the pawn chain and reroute cramped pieces to active squares.',
    };
  } else if (style === 'tactical_open') {
    ideaAr = pick([
      traits.isCentralChallenge || traits.isCapture
        ? `${nameAr} (${match.eco}): نقلة نشطة${sq} تتحدى الوسط مباشرة وتفتح الخطوط للعب تكتيكي سريع.`
        : `${nameAr} (${match.eco}): تفريع مفتوح وحيوي يجمع بين الانتشار السريع والصراع المباشر على المربعات المركزية.`,
      `${nameAr} (${match.eco}): خط كلاسيكي مفتوح يمنح القطع حرية حركة واسعة ويفرض يقظة تكتيكية مبكرة.`,
    ]);
    ideaEn = pick([
      traits.isCentralChallenge || traits.isCapture
        ? `${nameEn} (${match.eco}): An energetic central move${sq} opening lines early for lively, tactical piece play.`
        : `${nameEn} (${match.eco}): An open, lively variation emphasizing swift development and direct central combat.`,
      `${nameEn} (${match.eco}): A principled open line giving pieces wide scope and rewarding sharp calculation.`,
    ]);
    planWhite = {
      ar: 'إكمال النشر سريعاً، التبييت بأمان، والسيطرة على الأعمدة المفتوحة والمربعات المركزية.',
      en: 'Develop rapidly, castle early, and seize control of open central files and diagonals.',
    };
    planBlack = {
      ar: 'مجاراة سرعة الانتشار وتأمين الملك والبحث عن نشاط مضاد متوازن في الوسط.',
      en: 'Match White’s development speed, safeguard the king, and fight actively for central squares.',
    };
  } else {
    ideaAr = pick([
      `${nameAr} (${match.eco}): تفريع صلب وموضعي${sq} يوازن بين سلامة الهيكل البيدقي والضغط المنضبط على الوسط.`,
      `${nameAr} (${match.eco}): اختيار متين وموثوق يمنح بنية واضحة للانتقال السلس نحو وسط مباراة متوازن.`,
    ]);
    ideaEn = pick([
      `${nameEn} (${match.eco}): A solid positional line${sq} balancing sound pawn structure with steady central pressure.`,
      `${nameEn} (${match.eco}): A dependable, structured variation setting up harmonious piece play into the middlegame.`,
    ]);
    planWhite = {
      ar: 'تطوير القطع بانسجام وتأمين الملك ثم بناء ضغط موضعي تدريجي على الوسط وجناح الوزير.',
      en: 'Develop harmoniously, castle safely, and build steady positional pressure across the center.',
    };
    planBlack = {
      ar: 'الحفاظ على هيكل بيادق متماسك وإكمال النشر ثم تحرير الموقف بكسر مركزي في الوقت المناسب.',
      en: 'Keep the pawn structure resilient, finish development, and free the position with a timely central break.',
    };
  }

  return {
    entryId: `lichess_${match.eco.toLowerCase()}_${match.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}`,
    eco: match.eco,
    isLichessDb: true,
    level: hierarchy.level,
    breadcrumb: hierarchy.breadcrumb,
    family: hierarchy.family,
    name: hierarchy.fullName,
    style,
    moveIdea: { ar: ideaAr, en: ideaEn },
    planWhite,
    planBlack,
    isEcoFallback: false,
    plyDepth: match.plyDepth,
  };
}

/**
 * 100% Offline ECO opening resolver & interpreter (supports all 3,800+ ECO lines A00–E99
 * plus transpositions via precomputed FEN hashes) without requiring network access.
 */
export function resolveOfflineEcoOpeningKnowledge(params: {
  movesSan?: readonly string[];
  fenHistory?: readonly string[];
  currentFen?: string;
  fenBefore?: string;
  san?: string;
  uci?: string;
  gameId?: string;
}): ResolvedOpeningKnowledge | null {
  const match = lookupOfflineEcoOpening({
    movesSan: params.movesSan,
    fenHistory: params.fenHistory,
    currentFen: params.currentFen,
  });
  if (!match) return null;
  const fenAfter =
    params.currentFen ||
    (params.fenHistory && params.fenHistory.length > 0
      ? params.fenHistory[Math.min(match.plyDepth - 1, params.fenHistory.length - 1)]
      : undefined);
  return interpretLichessOpeningEntry({
    match,
    fenBefore: params.fenBefore,
    fenAfter,
    san:
      params.san ||
      (params.movesSan && params.movesSan.length > 0
        ? params.movesSan[Math.min(match.plyDepth - 1, params.movesSan.length - 1)]
        : undefined),
    uci: params.uci,
    gameId: params.gameId,
  });
}

// =========================================================================
// 4. DUBIOUS GAMBIT / SPECULATIVE TRAP CLASSIFIER & COMBINED COMMENTARY
// =========================================================================

/**
 * Determines whether a named opening match on an engine-flagged ply (`Inaccuracy` /
 * `Mistake` / `Blunder` with eval loss >= 0.7) represents an intentional dubious gambit
 * or speculative opening trap (e.g. `1. d4 e5` Englund Gambit, Stafford, Latvian,
 * Elephant, Damiano, Alien Gambit, Wing Gambit, From's Gambit, etc.).
 */
export function isNamedDubiousGambitOrTrap(params: {
  openingNameEn: string;
  style: OpeningStyleTag;
  traits: BoardMoveTraits;
  cpSwingPawns: number;
  moverCpAfter: number;
}): boolean {
  const { openingNameEn, style, traits, cpSwingPawns, moverCpAfter } = params;
  // Require meaningful engine skepticism (>= 0.7 pawns eval swing, or >= 0.5 swing leaving >= 1.0 disadvantage)
  const hasDubiousEval =
    cpSwingPawns >= 0.7 || (cpSwingPawns >= 0.5 && moverCpAfter <= -100);
  if (!hasDubiousEval) return false;

  const lower = openingNameEn.toLowerCase();
  const hasExplicitGambitKeyword =
    /\b(gambit|countergambit|trap|counterattack|fried liver|damiano|borg|grob|halloween|stafford|englund|latvian|elephant|albin|traxler|rousseau|alien)\b/.test(
      lower
    );

  if (hasExplicitGambitKeyword || style === 'gambit') {
    return true;
  }

  // Also treat any named Lichess opening entry that intentionally offers an undefended pawn/piece
  if (traits.offersUndefendedPieceOrPawn) {
    return true;
  }

  // Named dubious attacks/defenses in the opening DB with clear eval drop
  if (/\b(attack|defense|defence)\b/.test(lower) && cpSwingPawns >= 0.7) {
    return true;
  }

  return false;
}

/**
 * Generates the Combined Gambit + Refutation commentary proving the coach knows
 * the exact opening name/ECO AND knows how Stockfish refutes it.
 */
export function buildDubiousGambitCommentary(params: {
  opening: ResolvedOpeningKnowledge;
  eco?: string;
  traits: BoardMoveTraits;
  perspective: 'user' | 'opponent' | 'neutral';
  moverSideName: string;
  language: AppLanguage;
  punishSan?: string;
  bestSan?: string;
  gameId?: string;
  ply: number;
  san: string;
}): string {
  const {
    opening,
    eco,
    traits,
    perspective,
    moverSideName,
    language,
    punishSan,
    bestSan,
    gameId,
    ply,
    san,
  } = params;

  const isAr = language === 'ar';
  const ecoTag = eco || opening.eco ? ` (${eco || opening.eco})` : '';
  const nameAr = `${opening.name.ar}${ecoTag}`;
  const nameEn = `${opening.name.en}${ecoTag}`;
  const isPieceSac =
    traits.offeredPieceType !== null && traits.offeredPieceType !== 'p';
  const isPawnSac =
    traits.offeredPieceType === 'p' ||
    (!isPieceSac && /gambit|countergambit/i.test(opening.name.en));

  const sacLabelAr = isPieceSac
    ? 'تضحية قطعة'
    : isPawnSac
    ? 'تضحية بيدق'
    : 'مغامرة افتتاحية';
  const sacLabelEn = isPieceSac
    ? 'piece sacrifice'
    : isPawnSac
    ? 'pawn sacrifice'
    : 'speculative gambit';

  const seed = hashCoachSeed(gameId, ply, san, 'dubious_gambit');
  const pick = <T,>(arr: readonly T[]): T => arr[seed % arr.length];

  if (perspective === 'opponent') {
    if (isAr) {
      const punishClause = punishSan
        ? isPawnSac || isPieceSac
          ? `فرصتك لقبول التضحية ومعاقبتها عبر ${punishSan}.`
          : `فرصتك لمعاقبة هذه المغامرة بدقة عبر ${punishSan}.`
        : 'فرصتك لمعاقبة هذه المغامرة باللعب الهادئ والدقيق.';
      return pick([
        `${nameAr}! ${sacLabelAr} جريئة لكنها غير سليمة نظرياً تهدف لنصب أفخاخ سريعة — ${punishClause}`,
        `دخل الخصم في ${nameAr}! ${sacLabelAr} مشكوك فيها تبحث عن إرباكك مبكراً — ${punishClause}`,
        `${nameAr}! خيار غامبيت مستفز يُراهن على المفاجأة والأفخاخ أكثر من السلامة — ${punishClause}`,
      ]);
    }
    const punishClauseEn = punishSan
      ? isPawnSac || isPieceSac
        ? `you can accept and punish it with ${punishSan}.`
        : `you can refute it cleanly with ${punishSan}.`
      : 'calm, accurate play refutes it cleanly.';
    return pick([
      `The ${nameEn}! A speculative ${sacLabelEn} fishing for quick traps, but objectively dubious — ${punishClauseEn}`,
      `Your opponent tries the ${nameEn}! A risky ${sacLabelEn} hoping to catch you off-guard — ${punishClauseEn}`,
      `The ${nameEn}! A provocative opening gamble that sacrifices soundness for early tricks — ${punishClauseEn}`,
    ]);
  }

  if (perspective === 'user') {
    if (isAr) {
      const refutationClause = punishSan
        ? `إذا ردّ الخصم بدقة عبر ${punishSan}.`
        : bestSan
        ? `وكان الخيار الأكثر صلابة هو ${bestSan}.`
        : 'أمام الدفاع الدقيق من الخصم.';
      return pick([
        `${nameAr}! مغامرة هجومية عبر ${sacLabelAr} بحثاً عن المبادرة والأفخاخ، لكن المحرك يراها مشكوكاً فيها ${refutationClause}`,
        `اخترت ${nameAr}! ${sacLabelAr} جريئة لإشعال المباراة مبكراً، إلا أنها تمنح الخصم أفضلية واضحة ${refutationClause}`,
        `${nameAr}! مقامرة افتتاحية شرسة تبحث عن المفاجأة، لكن تقييم المحرك يحذّر منها ${refutationClause}`,
      ]);
    }
    const refutationClauseEn = punishSan
      ? `if your opponent replies accurately with ${punishSan}.`
      : bestSan
      ? `whereas ${bestSan} keeps the position much sounder.`
      : 'against accurate defense.';
    return pick([
      `The ${nameEn}! A daring ${sacLabelEn} hunting for initiative and traps, though the engine flags it as dubious ${refutationClauseEn}`,
      `You play the ${nameEn}! A bold ${sacLabelEn} to create early chaos, but objectively risky ${refutationClauseEn}`,
      `The ${nameEn}! An aggressive opening gamble aiming for surprise value, yet objectively suspect ${refutationClauseEn}`,
    ]);
  }

  // Neutral PGN perspective
  if (isAr) {
    const punishClause = punishSan
      ? `ويمكن معاقبتها بدقة عبر ${punishSan}.`
      : 'لكنها غير سليمة أمام الدفاع الدقيق.';
    return `${nameAr}! ${sacLabelAr} جريئة من ${moverSideName} بحثاً عن المبادرة والأفخاخ، ${punishClause}`;
  }
  const punishClauseEn = punishSan
    ? `and can be punished cleanly with ${punishSan}.`
    : 'though objectively dubious against accurate play.';
  return `The ${nameEn}! A speculative ${sacLabelEn} by ${moverSideName} seeking quick traps, ${punishClauseEn}`;
}

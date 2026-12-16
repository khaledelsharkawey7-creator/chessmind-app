import { Chess } from 'chess.js';
import { AppLanguage } from '../types/chess';
import {
  BASE_OPENING_HIERARCHY_META,
  EXTENDED_OPENING_SUBVARIATIONS,
} from './openingSubVariations';
import { getLichessOpeningsTrie } from './lichessOpeningsDb';
import { interpretLichessOpeningEntry } from './dynamicOpeningInterpreter';

export type OpeningHierarchyLevel = 1 | 2 | 3;

export type OpeningStyleTag =
  | 'sharp_attack'
  | 'solid_positional'
  | 'tactical_open'
  | 'gambit'
  | 'closed_maneuver'
  | 'hypermodern';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface OpeningKnowledgeEntry {
  id: string;
  /** Explicit hierarchy depth: 1 = Parent Family, 2 = Main Variation, 3 = Deep Internal Sub-Variation. */
  level?: OpeningHierarchyLevel;
  /** Compact 1-to-3 step breadcrumb path (e.g. Caro-Kann -> Advance -> Tal Variation). */
  breadcrumb?: readonly BilingualText[];
  /** Canonical SAN move array from ply 1 — replayed via chess.js on lazy init (never hand-written FENs). */
  moves: readonly string[];
  family: BilingualText;
  name: BilingualText;
  style: OpeningStyleTag;
  moveIdea: BilingualText;
  planWhite: BilingualText;
  planBlack: BilingualText;
}

export interface ResolvedOpeningKnowledge {
  entryId: string;
  eco?: string;
  isLichessDb?: boolean;
  level: OpeningHierarchyLevel;
  breadcrumb: readonly BilingualText[];
  family: BilingualText;
  name: BilingualText;
  style: OpeningStyleTag;
  moveIdea: BilingualText;
  planWhite: BilingualText;
  planBlack: BilingualText;
  isEcoFallback: boolean;
  plyDepth: number;
}

export const OPENING_STYLE_LABELS: Record<OpeningStyleTag, BilingualText> = {
  sharp_attack: {
    ar: 'هجومي حاد',
    en: 'Sharp & Aggressive',
  },
  solid_positional: {
    ar: 'صلب وموضعي',
    en: 'Solid & Positional',
  },
  tactical_open: {
    ar: 'تكتيكي مفتوح',
    en: 'Open & Tactical',
  },
  gambit: {
    ar: 'غامبيت وتضحية',
    en: 'Gambit & Initiative',
  },
  closed_maneuver: {
    ar: 'مغلق ومناورات',
    en: 'Closed & Strategic',
  },
  hypermodern: {
    ar: 'فائق الحداثة',
    en: 'Hypermodern',
  },
};

/**
 * Normalizes any FEN string to a transposition-proof position key:
 * `piecePlacement + activeColor + castling` (ignoring en-passant and move counters).
 */
export function normalizeFenToPositionKey(fen: string): string {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 3) return fen.trim();
  return `${parts[0]} ${parts[1]} ${parts[2]}`;
}

/**
 * Curated Opening Knowledge Base (75 major openings & iconic sub-variations).
 * Every entry uses canonical SAN arrays replayed once through chess.js on lazy init
 * to build a 100% transposition-proof lookup Map and position prefix Set.
 */
const BASE_OPENING_KNOWLEDGE_ENTRIES: readonly OpeningKnowledgeEntry[] = [
  // =========================================================================
  // 1. FUNDAMENTAL FIRST MOVES & CORE REPLIES (10 entries)
  // =========================================================================
  {
    id: 'kings_pawn',
    moves: ['e4'],
    family: { ar: 'بداية بيدق الملك', en: "King's Pawn Opening" },
    name: { ar: 'بداية بيدق الملك (1.e4)', en: "King's Pawn Opening (1.e4)" },
    style: 'tactical_open',
    moveIdea: {
      ar: 'بداية كلاسيكية هجومية (e4) تفرض سيطرة مباشرة على الوسط وتفتح الطريق سريعاً أمام الوزير وفيل المربعات الفاتحة.',
      en: 'A classic, ambitious start (e4) claiming central space immediately while opening quick lines for the queen and bishop.',
    },
    planWhite: {
      ar: 'نشر القطع الخفيفة بسرعة نحو الوسط، التبييت المبكر، وبناء مبادرة هجومية.',
      en: 'Develop minor pieces rapidly toward the center, castle early, and fight for the initiative.',
    },
    planBlack: {
      ar: 'تحدي الوسط بـ e5 أو كسر التماثل بالدفاع الصقلي c5 أو بناء هيكل صلب بـ e6/c6.',
      en: 'Contest the center directly with e5, fight asymmetrically with c5, or build solidly with e6/c6.',
    },
  },
  {
    id: 'queens_pawn',
    moves: ['d4'],
    family: { ar: 'بداية بيدق الوزير', en: "Queen's Pawn Opening" },
    name: { ar: 'بداية بيدق الوزير (1.d4)', en: "Queen's Pawn Opening (1.d4)" },
    style: 'solid_positional',
    moveIdea: {
      ar: 'بداية استراتيجية صلبة (d4) تثبّت بيدقاً محمياً بالوزير في قلب الوسط وتمهّد لمعركة موضعية عميقة.',
      en: 'A solid strategic start (d4) placing a queen-protected pawn in the center to steer toward rich positional play.',
    },
    planWhite: {
      ar: 'كسب مساحة مركزية عبر c4 أو بناء هيكل متماسك في نظام لندن مع ضغط تدريجي.',
      en: 'Expand in the center with c4 or build a resilient London pyramid for steady positional pressure.',
    },
    planBlack: {
      ar: 'مقابلة الوسط بـ d5 أو إبقاء المرونة بالحصان Nf6 للدخول في الدفاعات الهندية.',
      en: 'Meet the center head-on with d5 or stay flexible with Nf6 toward Indian defenses.',
    },
  },
  {
    id: 'english_opening',
    moves: ['c4'],
    family: { ar: 'الافتتاح الإنجليزي', en: 'English Opening' },
    name: { ar: 'الافتتاح الإنجليزي (1.c4)', en: 'English Opening (1.c4)' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الافتتاح الإنجليزي (c4) يضغط على مربع d5 من الجناح ويمنح الأبيض مرونة فائقة في توجيه هيكل المباراة.',
      en: 'The English Opening (c4) fights for the d5 square from the flank while keeping maximum structural flexibility.',
    },
    planWhite: {
      ar: 'السيطرة على القطر الطويل بـ g3 وBg2 والضغط المستمر على جناح الوزير ومربع d5.',
      en: 'Fianchetto on g2 to dominate the long diagonal and build lasting pressure on d5 and the queenside.',
    },
    planBlack: {
      ar: 'احتلال الوسط بنقلة e5 كصقلي معكوس أو مجاراة التماثل بـ c5 والقتال على المربعات المركزية.',
      en: 'Claim central space with e5 (Reversed Sicilian) or mirror symmetrically with c5.',
    },
  },
  {
    id: 'reti_opening_root',
    moves: ['Nf3'],
    family: { ar: 'افتتاح ريتي', en: 'Réti Opening' },
    name: { ar: 'افتتاح ريتي (1.Nf3)', en: 'Réti Opening (1.Nf3)' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'بداية مرنة فائقة الحداثة (Nf3) تراقب مربعي e5 وd4 بالقطعة قبل الالتزام بهيكل بيادق محدد.',
      en: 'A flexible hypermodern start (Nf3) controlling e5 and d4 with a piece before committing any central pawns.',
    },
    planWhite: {
      ar: 'الفيانشيتو بـ g3 وBg2 ثم تقويض وسط الأسود لاحقاً بدفع c4 أو d4 في التوقيت الأنسب.',
      en: 'Fianchetto with g3/Bg2 and undermine Black’s center at the ideal moment with c4 or d4.',
    },
    planBlack: {
      ar: 'بناء وسط متماسك بـ d5 أو إبقاء مرونة مماثلة بـ Nf6 وc5.',
      en: 'Establish a solid d5 presence or maintain parallel flexibility with Nf6 and c5.',
    },
  },
  {
    id: 'open_game',
    moves: ['e4', 'e5'],
    family: { ar: 'المباراة المفتوحة', en: 'Open Game' },
    name: { ar: 'المباراة المفتوحة (1.e4 e5)', en: 'Open Game (1.e4 e5)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'رد كلاسيكي مباشر (e5) يقابل الوسط بالوسط ويفتح الباب لمعركة تكتيكية مفتوحة وسريعة الانتشار.',
      en: 'A principled classical reply (e5) meeting fire with fire in the center and inviting open tactical play.',
    },
    planWhite: {
      ar: 'نشر الحصان Nf3 ومهاجمة e5 للانتقال إلى الإسباني أو الإيطالي أو الإسكتلندي.',
      en: 'Develop Nf3 to pressure e5 and steer into the Ruy Lopez, Italian, or Scotch.',
    },
    planBlack: {
      ar: 'حماية e5 بنشاط عبر Nc6 أو الهجوم المضاد بـ Nf6 وإتمام النشر والتبييت سريعاً.',
      en: 'Defend e5 actively with Nc6 or counterattack with Nf6 while castling swiftly.',
    },
  },
  {
    id: 'sicilian_defense',
    moves: ['e4', 'c5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الدفاع الصقلي (1...c5)', en: 'Sicilian Defense (1...c5)' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الدفاع الصقلي (c5) يكسر التماثل منذ النقلة الأولى ويقاتل على مربع d4 تمهيداً لهجوم مضاد شرس على جناح الوزير.',
      en: 'The Sicilian Defense (c5) breaks symmetry on move one, fighting for d4 and preparing fierce queenside counterplay.',
    },
    planWhite: {
      ar: 'فتح الوسط بـ d4 للسيطرة على المساحة والهجوم على جناح الملك أو اختيار خط مضاد هادئ كألابين أو المغلق.',
      en: 'Open the center with d4 for space and kingside attack, or sidestep with the Alapin or Closed Sicilian.',
    },
    planBlack: {
      ar: 'استثمار العمود c نصف المفتوح، الضغط على جناح الوزير، والانقضاض في الوسط عبر d5 أو e5.',
      en: 'Exploit the semi-open c-file, generate queenside counterplay, and strike centrally with d5 or e5.',
    },
  },
  {
    id: 'french_defense',
    moves: ['e4', 'e6'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الدفاع الفرنسي (1...e6)', en: 'French Defense (1...e6)' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الدفاع الفرنسي (e6) يبني جداراً متيناً يحضّر لدفع d5 والانقضاض المنهجي على سلسلة بيادق الأبيض.',
      en: 'The French Defense (e6) prepares a sturdy d5 counterstrike to battle over central pawn chains.',
    },
    planWhite: {
      ar: 'الاحتفاظ بميزة المساحة في الوسط ومهاجمة جناح الملك بينما يعاني فيل الأسود في c8.',
      en: 'Use central space advantage to mount a kingside attack while Black’s c8 bishop stays cramped.',
    },
    planBlack: {
      ar: 'تقويض قاعدة السلسلة بـ c5 وf6 وتنشيط القطع على جناح الوزير لتحرير الموقف.',
      en: 'Undermine White’s pawn chain with c5 and f6 while generating active counterplay on the queenside.',
    },
  },
  {
    id: 'caro_kann_defense',
    moves: ['e4', 'c6'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'دفاع كارو-كان (1...c6)', en: 'Caro-Kann Defense (1...c6)' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'دفاع كارو-كان (c6) يحضّر لدفع d5 بصلابة فولاذية مع إبقاء فيل المربعات الفاتحة حراً خارج سلسلة البيادق.',
      en: 'The Caro-Kann Defense (c6) prepares a rock-solid d5 push while keeping the light-squared bishop free to develop.',
    },
    planWhite: {
      ar: 'كسب مساحة عبر e5 أو فتح خطوط سريعة لمحاولة معاقبة بطء انتشار الأسود.',
      en: 'Seize central space with e5 or open lines early to test Black’s slightly slower development.',
    },
    planBlack: {
      ar: 'إخراج فيل c8 مبكراً ثم ضرب الوسط بـ c5 للوصول إلى نهاية متينة بهيكل بيادق ممتاز.',
      en: 'Develop the c8 bishop smoothly, strike with c5, and aim for a structurally superior endgame.',
    },
  },
  {
    id: 'closed_game',
    moves: ['d4', 'd5'],
    family: { ar: 'المباراة المغلقة', en: 'Closed Game' },
    name: { ar: 'المباراة المغلقة (1.d4 d5)', en: 'Closed Game (1.d4 d5)' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'رد كلاسيكي رصين (d5) يثبّت وجود الأسود في قلب الوسط ويمنع الأبيض من احتكار المربعات المركزية بنقلة e4.',
      en: 'A principled classical reply (d5) anchoring the center and stopping White from grabbing a free e4 pawn duo.',
    },
    planWhite: {
      ar: 'تحدي بيدق d5 عبر c4 في غامبيت الوزير أو بناء تشكيل صلب في نظام لندن.',
      en: 'Challenge d5 from the flank with c4 (Queen’s Gambit) or build a sturdy London setup.',
    },
    planBlack: {
      ar: 'تدعيم معقل d5 بـ e6 أو c6 وإعداد ضربة التحرير c5 في التوقيت المناسب.',
      en: 'Reinforce d5 with e6 or c6 and prepare the freeing c5 pawn break.',
    },
  },
  {
    id: 'indian_defense_root',
    moves: ['d4', 'Nf6'],
    family: { ar: 'الدفاعات الهندية', en: 'Indian Defense' },
    name: { ar: 'الدفاع الهندي (1.d4 Nf6)', en: 'Indian Defense (1.d4 Nf6)' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'نشر مرن للحصان (Nf6) يمنع الأبيض من دفع e4 فوراً ويُبقي كل الخيارات الهندية مفتوحة للأسود.',
      en: 'Flexible knight development (Nf6) preventing an immediate e4 while keeping every Indian defense open.',
    },
    planWhite: {
      ar: 'التوسع بـ c4 للسيطرة على الوسط وبناء تفوق مساحي منظم.',
      en: 'Expand with c4 to fight for central space and build a broad pawn center.',
    },
    planBlack: {
      ar: 'الانتقال إلى النيمزو-هندي أو الهندي للملك أو غرونفيلد والضغط على الوسط بالقطع.',
      en: 'Steer into the Nimzo-Indian, King’s Indian, or Grünfeld to target White’s center dynamically.',
    },
  },

  // =========================================================================
  // 2. SICILIAN FAMILY (16 entries — deep sub-variation coverage)
  // =========================================================================
  {
    id: 'sicilian_open_d6',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي المفتوح', en: 'Sicilian Defense: Open Variation' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'اقتحام مباشر للوسط بنقلة d4 يفتح الخطوط لقطع الأبيض ويُطلق شرارة معركة الصقلي المفتوح عالية الإيقاع.',
      en: 'Blasting open the center with d4 unleashes rapid piece activity and ignites the classic Open Sicilian battle.',
    },
    planWhite: {
      ar: 'تطوير سريع للقطع، السيطرة على مربع d5، وإعداد هجوم مباشر على جناح الملك.',
      en: 'Develop rapidly, fight for d5 control, and prepare a direct attack against the kingside.',
    },
    planBlack: {
      ar: 'تبديل بيدق c5 بـ d4 للحصول على أغلبية وسطى وعمود c مفتوح للهجوم المضاد.',
      en: 'Trade c5 for d4 to gain a central pawn majority and an open c-file for counterplay.',
    },
  },
  {
    id: 'sicilian_open_nc6',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي المفتوح (2...Nc6)', en: 'Sicilian Defense: Open (2...Nc6)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'فتح الوسط بنقلة d4 أمام حصان c6 يمهّد لصراع مفتوح يتفرع نحو سفيشنيكوف أو التنين المعجّل أو الكلاسيكي.',
      en: 'Opening the center with d4 against Nc6 sets up an energetic fight branching into the Sveshnikov or Accelerated Dragon.',
    },
    planWhite: {
      ar: 'استغلال حرية القطع وبناء ضغط مركزي قوي عبر Nc3 وBe3/Be2.',
      en: 'Leverage free piece development and central space with Nc3 and flexible bishop placement.',
    },
    planBlack: {
      ar: 'مبادلة cxd4 ثم اختيار خط ديناميكي مثل e5 أو g6 للقتال على المبادرة.',
      en: 'Capture cxd4 and pivot into dynamic counterplay with e5 or g6.',
    },
  },
  {
    id: 'sicilian_open_e6',
    moves: ['e4', 'c5', 'Nf3', 'e6', 'd4'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي المفتوح (2...e6)', en: 'Sicilian Defense: Open (2...e6)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'تفجير الوسط بـ d4 يكسر مرونة 2...e6 ويفتح المجال لتفريعات تايمانوف وكان المليئة بالمناورات.',
      en: 'Striking with d4 opens the position against 2...e6, leading into flexible Taimanov and Kan structures.',
    },
    planWhite: {
      ar: 'السيطرة على المساحة بالحصان على d4 وبناء ضغط سريع قبل أن يكمل الأسود نشره.',
      en: 'Claim space around the d4 knight and build quick pressure before Black completes development.',
    },
    planBlack: {
      ar: 'تنظيم القطع بمرونة خلف القنفذ (a6/Qc7/Nc6) والبحث عن ضربتي b5 أو d5.',
      en: 'Arrange pieces harmoniously with a6/Qc7/Nc6 and prepare timely b5 or d5 counterbreaks.',
    },
  },
  {
    id: 'sicilian_najdorf',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة نايدورف', en: 'Sicilian Defense: Najdorf Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'نقلة نايدورف الأسطورية (5...a6) تغلق مربع b5 تماماً وتمنح الأسود مرونة هائلة للهجوم المضاد عبر e5 أو b5.',
      en: 'The iconic Najdorf move (5...a6) shuts down b5 completely and prepares fierce counterplay with e5 or b5.',
    },
    planWhite: {
      ar: 'شنّ هجوم عنيف مثل الهجوم الإنجليزي (Be3 وf3 وQd2 وO-O-O) أو Bg5 والضغط على d5.',
      en: 'Launch the English Attack (Be3, f3, Qd2, O-O-O) or sharp Bg5 play while fighting for d5.',
    },
    planBlack: {
      ar: 'توسيع جناح الوزير بـ b5 والضغط على عمود c والانقضاض على الوسط بـ e5 أو d5.',
      en: 'Expand on the queenside with b5, pressure the c-file, and counterstrike centrally with e5 or d5.',
    },
  },
  {
    id: 'sicilian_dragon',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة التنين', en: 'Sicilian Defense: Dragon Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة التنين النارية (5...g6) تطلق الفيل الأسود على القطر الطويل h8-a1 لتشعل سباق هجوم متبادل لا يرحم.',
      en: 'The fiery Dragon (5...g6) prepares a monster g7 bishop breathing fire down the long diagonal in an all-out attacking race.',
    },
    planWhite: {
      ar: 'الهجوم اليوغوسلافي (Be3 وf3 وQd2 وO-O-O) مع عاصفة بيادق h4-h5 وتبادل فيل g7.',
      en: 'Deploy the Yugoslav Attack (Be3, f3, Qd2, O-O-O), storm with h4-h5, and trade off the g7 bishop.',
    },
    planBlack: {
      ar: 'مضاعفة الضغط على عمود c، تضحية الرخ على c3 عند الفرصة، وضرب جناح الوزير قبل وصول هجوم الأبيض.',
      en: 'Hammer the c-file, watch for Rxc3 exchange sacrifices, and smash White’s queenside king first.',
    },
  },
  {
    id: 'sicilian_accelerated_dragon',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — التنين المعجّل', en: 'Sicilian Defense: Accelerated Dragon' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'التنين المعجّل (4...g6) يؤجل d6 لتوفير زمن كامل والانقضاض على الوسط بنقلة d5 دفعة واحدة.',
      en: 'The Accelerated Dragon (4...g6) omits d6 to save a tempo and prepare an immediate one-step d5 break.',
    },
    planWhite: {
      ar: 'إقامة طوق ماروتسي (c4 وe4) للهيمنة على مربع d5 وخنق لعب الأسود المضاد.',
      en: 'Establish the Maróczy Bind with c4 to clamp down on d5 and restrict Black’s counterplay.',
    },
    planBlack: {
      ar: 'وضع الفيل على g7 والضغط على الوسط بـ d5 أو تقويض طوق ماروتسي عبر b5 وf5.',
      en: 'Fianchetto on g7 and strike with d5—or undermine the Maróczy Bind with timely b5/f5 breaks.',
    },
  },
  {
    id: 'sicilian_classical',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — التفريع الكلاسيكي', en: 'Sicilian Defense: Classical Variation' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'النشر المباشر للحصان (5...Nc6) يطوّر القطع بسرعة قياسية ويدعو الأبيض لمبارزة تكتيكية في هجوم ريختر-راوزر.',
      en: 'Direct knight development (5...Nc6) prioritizes rapid piece activity and invites the sharp Richter-Rauzer clash.',
    },
    planWhite: {
      ar: 'الضغط بنقلة Bg5 ثم Qd2 وO-O-O لفرض صراع هجومي حاد ضد مركز الأسود.',
      en: 'Attack with Bg5, Qd2, and O-O-O to force sharp complications against Black’s center.',
    },
    planBlack: {
      ar: 'الاستفادة من الانتشار السريع والضغط على مربع e4 والعمود c مع الحفاظ على مرونة الملك.',
      en: 'Use rapid piece coordination to pressure e4 and the c-file while keeping king safety flexible.',
    },
  },
  {
    id: 'sicilian_scheveningen',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة شيفينينغن', en: 'Sicilian Defense: Scheveningen Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'بناء مركز صغير مرن (e6 وd6) يراقب المربعات المركزية ويخزّن طاقة كامنة لانفجار لاحق عبر d5 أو e5.',
      en: 'Building a flexible small center (e6 and d6) guards central squares while coiling up energy for a later d5 or e5 break.',
    },
    planWhite: {
      ar: 'هجوم كيريس (g4) أو التطور الهادئ بـ Be2 وf4 للاندفاع نحو جناح الملك.',
      en: 'Launch the Keres Attack (g4) or build steadily with Be2 and f4 toward the kingside.',
    },
    planBlack: {
      ar: 'تنسيق القطع خلف المركز المرن وتطوير اللعب المضاد على عمود c وجناح الوزير.',
      en: 'Coordinate pieces behind the compact center and expand on the c-file and queenside.',
    },
  },
  {
    id: 'sicilian_sveshnikov',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة سفيشنيكوف', en: 'Sicilian Defense: Sveshnikov Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'اندفاع جريء (5...e5) يطرد الحصان المركزي ويقبل بضعف مربع d5 مقابل نشاط قطعة عالٍ وهجوم مضاد ناري.',
      en: 'A daring thrust (5...e5) kicking the central knight and trading the d5 square for tremendous piece activity.',
    },
    planWhite: {
      ar: 'احتلال مربع d5 وإضعاف بيدق d6 عبر Ndb5 ثم Bg5 وNd5 وc3.',
      en: 'Fight to dominate d5 and target the backward d6 pawn via Ndb5, Bg5, and Nd5.',
    },
    planBlack: {
      ar: 'استغلال زوج الفيلة النشط ودفع f5 وb5 لفتح اللعب قبل أن يثبّت الأبيض سيطرته على d5.',
      en: 'Unleash active minor pieces and strike with f5 and b5 before White cements control over d5.',
    },
  },
  {
    id: 'sicilian_kalashnikov',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة كلاشنيكوف', en: 'Sicilian Defense: Kalashnikov Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'ضربة مبكرة بـ 4...e5 تطرد الحصان دون السماح بـ Bg5 وتفتح المجال لهجوم مضاد سريع بنقلتي d6 وf5.',
      en: 'An immediate 4...e5 kicks the knight without allowing Bg5, preparing dynamic counterplay with d6 and f5.',
    },
    planWhite: {
      ar: 'بناء قبضة ماروتسي بـ Nb5 d6 c4 لإحكام السيطرة على المربعات البيضاء وخاصة d5.',
      en: 'Build a Maróczy grip with Nb5 d6 c4 to dominate the light squares and d5.',
    },
    planBlack: {
      ar: 'تحرير فيل المربعات السوداء وشنّ هجوم مضاد سريع عبر f5 أو b5.',
      en: 'Keep the dark-squared bishop active and strike rapidly with f5 or b5.',
    },
  },
  {
    id: 'sicilian_kan',
    moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة كان', en: 'Sicilian Defense: Kan Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'نقلة كان المرنة (4...a6) تحرم الأبيض من مربع b5 وتبقي تشكيل الأسود متماسكاً ومفتوحاً على خطط القنفذ.',
      en: 'The chameleon-like Kan (4...a6) takes away b5 and keeps Black’s structure flexible for Hedgehog counterplay.',
    },
    planWhite: {
      ar: 'بناء تفوق مساحي بـ Bd3 أو c4 والضغط على مركز الأسود قبل اكتمال نشره.',
      en: 'Seize space with Bd3 or c4 and press Black’s compact setup before it uncoils.',
    },
    planBlack: {
      ar: 'تفعيل الوزير في c7 والفيانشيتو في b7 ثم تفجير الموقف بـ b5 أو d5.',
      en: 'Place the queen on c7, fianchetto on b7, and uncoil sharply with b5 or d5.',
    },
  },
  {
    id: 'sicilian_taimanov',
    moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة تايمانوف', en: 'Sicilian Defense: Taimanov Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'تفريعة تايمانوف (4...Nc6) تطوّر الحصان مبكراً وتحضّر لتشكيل مرن بـ Qc7 وa6 للضغط على جناح الوزير.',
      en: 'The Taimanov (4...Nc6) develops smoothly and prepares a flexible Qc7/a6 setup fighting for dark squares.',
    },
    planWhite: {
      ar: 'تطوير نشط بـ Nc3 وBe3 وQd2 (أو هجوم سريع بـ f4) لاختبار مرونة الأسود.',
      en: 'Develop energetically with Nc3, Be3, and Qd2 (or f4) to test Black’s flexible structure.',
    },
    planBlack: {
      ar: 'السيطرة على المربعات السوداء بـ Qc7 وBb4/Bc5 والضغط المنهجي على بيدق e4 وعمود c.',
      en: 'Contest dark squares with Qc7 and active bishops while pressuring e4 and the c-file.',
    },
  },
  {
    id: 'sicilian_alapin',
    moves: ['e4', 'c5', 'c3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة ألابين (2.c3)', en: 'Sicilian Defense: Alapin Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة ألابين العملية (2.c3) تحضّر لفرض وسط بيادق كلاسيكي بنقلة d4 وتُبعد الأسود عن خطوط الصقلي المفتوح.',
      en: 'The practical Alapin (2.c3) prepares a full classical pawn center with d4 while sidestepping sharp Open Sicilian theory.',
    },
    planWhite: {
      ar: 'إنشاء مركز قوي بـ d4 ثم استغلال المساحة أو البيدق المعزول للهجوم على جناح الملك.',
      en: 'Establish a strong d4 center and use space or dynamic IQP piece play to attack.',
    },
    planBlack: {
      ar: 'تحدي الوسط فوراً بـ 2...Nf6 أو 2...d5 لمنع الأبيض من بناء مركز مريح دون مقابل.',
      en: 'Challenge the center immediately with 2...Nf6 or 2...d5 so White never gets a free pawn duo.',
    },
  },
  {
    id: 'sicilian_closed',
    moves: ['e4', 'c5', 'Nc3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي المغلق (2.Nc3)', en: 'Sicilian Defense: Closed Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الصقلي المغلق (2.Nc3) يتجنب تعقيدات الخطوط المفتوحة ويؤسس لمناورات هادئة وهجوم تدريجي على جناح الملك.',
      en: 'The Closed Sicilian (2.Nc3) avoids razor-sharp Open theory in favor of methodical maneuvering and a slow kingside buildup.',
    },
    planWhite: {
      ar: 'الفيانشيتو بـ g3 وBg2 ثم دفع d3 وf4 لبناء عاصفة منظمة على جناح الملك.',
      en: 'Fianchetto with g3/Bg2, reinforce with d3, and launch a structured kingside attack with f4.',
    },
    planBlack: {
      ar: 'السيطرة على القطر الطويل بـ g6/Bg7 وشنّ هجوم مضاد سريع على جناح الوزير عبر Rb8 وb5.',
      en: 'Fianchetto on g7 and push queenside expansion with Rb8 and b5-b4 to seize the initiative.',
    },
  },
  {
    id: 'sicilian_closed_fianchetto',
    moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي المغلق — نظام الفيانشيتو (3.g3)', en: 'Sicilian Defense: Closed Fianchetto' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'نظام الفيانشيتو في الصقلي المغلق (g3) يجهّز فيل g2 القوي للسيطرة على القطر الطويل وتمهيد هجوم f4.',
      en: 'The Closed Sicilian Fianchetto (g3) readies a commanding g2 bishop on the long diagonal to back up a kingside f4 push.',
    },
    planWhite: {
      ar: 'إكمال Bg2 وd3 وf4 ثم تصعيد الضغط على جناح الملك مع حماية القطر الطويل.',
      en: 'Complete Bg2, d3, and f4 to launch a kingside attack backed by the long-diagonal bishop.',
    },
    planBlack: {
      ar: 'مقابلة القطر الطويل بـ g6 وBg7 ثم التمدد السريع على جناح الوزير عبر Rb8 وb5.',
      en: 'Contest the long diagonal with g6/Bg7 and race forward on the queenside with Rb8 and b5.',
    },
  },
  {
    id: 'sicilian_grand_prix',
    moves: ['e4', 'c5', 'Nc3', 'Nc6', 'f4'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — هجوم غراند بري', en: 'Sicilian Defense: Grand Prix Attack' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم غراند بري الشرس (f4) يستهدف ملك الأسود مباشرة عبر فتح عمود f وإرسال الوزير إلى h4.',
      en: 'The aggressive Grand Prix Attack (f4) takes direct aim at Black’s kingside with an f5 push and Qe1-h4 swing.',
    },
    planWhite: {
      ar: 'التطوير بـ Nf3 وBb5/Bc4 ثم دفع f5 ونقل الوزير إلى h4 للهجوم المباشر على الملك.',
      en: 'Develop Nf3 and Bb5/Bc4, then push f5 and swing Qe1-h4 for a direct kingside assault.',
    },
    planBlack: {
      ar: 'تثبيت جناح الملك بـ g6 وBg7 والرد بسرعة في الوسط بـ e6 وd5 أو على جناح الوزير بـ b5.',
      en: 'Fortify the kingside with g6/Bg7 and counterattack swiftly in the center with e6/d5 or b5.',
    },
  },
  {
    id: 'sicilian_rossolimo',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — هجوم روسوليمو (3.Bb5)', en: 'Sicilian Defense: Rossolimo Attack' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'هجوم روسوليمو العصري (3.Bb5) يضغط على حصان c6 ويهدد بتشويه هيكل بيادق الأسود على جناح الوزير.',
      en: 'The modern Rossolimo (3.Bb5) puts positional pressure on c6, threatening to saddle Black with doubled pawns.',
    },
    planWhite: {
      ar: 'التبييت السريع، استبدال الفيل بالحصان في التوقيت المناسب، واللعب على إضعاف المربعات السوداء.',
      en: 'Castle quickly, trade Bxc6 at the right moment, and play positionally against Black’s pawn structure.',
    },
    planBlack: {
      ar: 'استثمار زوج الفيلة في حال Bxc6 والقتال على المربعات السوداء بنقلات g6 وBg7 أو e5.',
      en: 'Use the bishop pair actively if White plays Bxc6, fighting for central squares with g6/Bg7 or e5.',
    },
  },
  {
    id: 'sicilian_moscow',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — تفريعة موسكو (3.Bb5+)', en: 'Sicilian Defense: Moscow Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة موسكو الهادئة (3.Bb5+) تفرض كشاً تكتيكياً مبكراً لتعطيل تنسيق الأسود والدخول في صراع موضعي مريح للأبيض.',
      en: 'The positional Moscow Variation (3.Bb5+) gives an early check to disrupt Black’s setup and steer into calm strategic waters.',
    },
    planWhite: {
      ar: 'تبديل الفيلة ذات المربعات الفاتحة ثم بناء مركز متماسك عبر c3 وd4 أو التوسع بـ c4.',
      en: 'Trade light-squared bishops, castle quickly, and build a sturdy c3-d4 or Maróczy structure.',
    },
    planBlack: {
      ar: 'الرد بـ Bd7 أو Nd7 للحفاظ على بنية نظيفة واستعادة التوازن عبر Nf6 وa6 وe6.',
      en: 'Answer with Bd7 or Nd7 to preserve a clean structure and equalize smoothly with Nf6 and e6.',
    },
  },
  {
    id: 'sicilian_smith_morra',
    moves: ['e4', 'c5', 'd4', 'cxd4', 'c3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: { ar: 'الصقلي — غامبيت سميث-مورا', en: 'Sicilian Defense: Smith-Morra Gambit' },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت سميث-مورا الجريء (3.c3) يضحّي ببيدق مقابل انتشار خاطف وخطوط مفتوحة للضغط السريع على ملك الأسود.',
      en: 'The daring Smith-Morra Gambit (3.c3) sacrifices a pawn for blazing development and wide-open attacking lines.',
    },
    planWhite: {
      ar: 'نشر سريع لـ Nxc3 وNf3 وBc4 وO-O ثم السيطرة على عمودي d وc والهجوم على f7/e6.',
      en: 'Develop rapidly with Nxc3, Nf3, Bc4, and O-O, seizing the c/d-files to hammer f7 and e6.',
    },
    planBlack: {
      ar: 'تثبيت الموقف بـ e6 وNc6 وd6 وتبادل القطع المهاجمة لتحويل البيدق الزائد في النهاية.',
      en: 'Stay solid with e6, Nc6, and d6, neutralize White’s initiative, and convert the extra pawn.',
    },
  },

  // =========================================================================
  // 3. FRENCH DEFENSE FAMILY (6 entries)
  // =========================================================================
  {
    id: 'french_advance',
    moves: ['e4', 'e6', 'd4', 'd5', 'e5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — التفريع المتقدم', en: 'French Defense: Advance Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'التفريع المتقدم (3.e5) يغلق الوسط ويكسب مساحة واسعة تضيّق الخناق على جناح الملك الأسود.',
      en: 'The Advance Variation (3.e5) locks the center, grabbing ambitious space and cramping Black’s kingside.',
    },
    planWhite: {
      ar: 'حماية سلسلة d4-e5 بنقلات c3 وNf3 ثم بناء هجوم منهجي على جناح الملك.',
      en: 'Fortify the d4-e5 chain with c3 and Nf3 while preparing a kingside attack.',
    },
    planBlack: {
      ar: 'قصف قاعدة السلسلة d4 فوراً عبر c5 وNc6 وQb6 ثم تقويض e5 لاحقاً بـ f6.',
      en: 'Attack the d4 base relentlessly with c5, Nc6, and Qb6, followed by an f6 strike.',
    },
  },
  {
    id: 'french_exchange',
    moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — تفريع التبديل', en: 'French Defense: Exchange Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريع التبديل (3.exd5) يصفي التوتر المركزي مبكراً ويحرر فيل الأسود في c8 مقابل لعب نظيف ومتوازن.',
      en: 'The Exchange Variation (3.exd5) clarifies the center early, leading to symmetrical, piece-driven positional play.',
    },
    planWhite: {
      ar: 'السعي لمبادرة طفيفة عبر c4 أو التبييت المتعاكس لكسر التماثل.',
      en: 'Try to create imbalance with c4 or opposite-side castling to avoid sterile symmetry.',
    },
    planBlack: {
      ar: 'نشر سهل وسلس للفيلين عبر Bd6 وBf5/Bg4 والسيطرة المتكافئة على عمود e المفتوح.',
      en: 'Develop both bishops smoothly to active diagonals and contest the open e-file comfortably.',
    },
  },
  {
    id: 'french_tarrasch',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nd2'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — تفريع تاراش (3.Nd2)', en: 'French Defense: Tarrasch Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريع تاراش المرن (3.Nd2) يدافع عن e4 دون السماح بربط Bb4 ويُبقي بيدق c3 جاهزاً لتدعيم الوسط.',
      en: 'The flexible Tarrasch (3.Nd2) defends e4 while sidestepping the Bb4 pin and keeping c3 ready to bolster d4.',
    },
    planWhite: {
      ar: 'تدعيم المركز بـ c3 وBd3 وNgf3 للعب على ميزة المساحة أو إضعاف بيدق معزول للأسود.',
      en: 'Support the center with c3 and Bd3, playing for space or targeting an enemy IQP.',
    },
    planBlack: {
      ar: 'الرد النشط بـ c5 لفتح الموقف أو Nf6 للضغط المباشر على بيدق e4.',
      en: 'Strike back actively with c5 to open lines or Nf6 to challenge the e4 pawn.',
    },
  },
  {
    id: 'french_winawer',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — تفريعة فيناور (3...Bb4)', en: 'French Defense: Winawer Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة فيناور الحادة (3...Bb4) تربط حصان c3 وتضغط على e4 تمهيداً لإضعاف بيادق جناح الوزير الأبيض.',
      en: 'The razor-sharp Winawer (3...Bb4) pins c3 to pressure e4, trading structural symmetry for fierce complications.',
    },
    planWhite: {
      ar: 'استغلال زوج الفيلة والمربعات السوداء الضعيفة (Qg4 وa3) للهجوم على جناح الملك.',
      en: 'Exploit the bishop pair and Black’s weakened dark squares with Qg4 and kingside pressure.',
    },
    planBlack: {
      ar: 'تدمير مركز الأبيض عبر c5 واستغلال بيادق c المزدوجة بالضغط الدائم عليها.',
      en: 'Undermine White’s center with c5 and target the doubled c-pawns for lasting counterplay.',
    },
  },
  {
    id: 'french_classical',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — التفريع الكلاسيكي', en: 'French Defense: Classical Variation' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'التفريع الكلاسيكي (3...Nf6) يضغط فوراً على بيدق e4 ويفتح معركة غنية بالخطط بين Bg5 وe5.',
      en: 'The Classical French (3...Nf6) attacks e4 immediately, sparking a rich battle after Bg5 or e5.',
    },
    planWhite: {
      ar: 'الضغط بـ Bg5 أو e5 ثم f4 لبناء هجوم قوي على جناح الملك.',
      en: 'Seize space with Bg5 or e5 followed by f4 to build a potent kingside attack.',
    },
    planBlack: {
      ar: 'الرد بـ Be7 أو dxe4 وتقويض مركز الأبيض لاحقاً عبر c5 وf6.',
      en: 'Stabilize with Be7 or dxe4, then strike back at White’s center with c5 and f6.',
    },
  },
  {
    id: 'french_rubinstein',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'dxe4'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: { ar: 'الفرنسي — تفريعة روبنشتاين', en: 'French Defense: Rubinstein Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة روبنشتاين الصلبة (3...dxe4) تصفي الوسط مبكراً لتفادي تعقيدات فيناور والوصول إلى موقف نظيف ومتماسك.',
      en: 'The sturdy Rubinstein (3...dxe4) releases central tension early to reach a clean, resilient defensive setup.',
    },
    planWhite: {
      ar: 'استغلال تفوق المساحة ونشاط القطع للضغط قبل أن يُحرر الأسود موقفه بنقلة c5.',
      en: 'Use extra space and freer development to build pressure before Black achieves c5.',
    },
    planBlack: {
      ar: 'التبادل المرن عبر Nd7 وNgf6 ثم تحرير الوضع بنقلة c5 في التوقيت السليم.',
      en: 'Develop solidly with Nd7 and Ngf6, trading pieces toward a comfortable c5 break.',
    },
  },

  // =========================================================================
  // 4. CARO-KANN DEFENSE FAMILY (6 entries)
  // =========================================================================
  {
    id: 'caro_kann_advance',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — التفريع المتقدم', en: 'Caro-Kann: Advance Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'كارو-كان المتقدم (3.e5) يكسب مساحة واسعة ويحرم حصان الأسود من مربع f6 مع فتح معركة حامية حول فيل c8.',
      en: 'The Caro-Kann Advance (3.e5) claims central space and denies f6 to Black’s knight while contesting the c8 bishop.',
    },
    planWhite: {
      ar: 'الضغط على فيل f5 (مثل Nf3 وBe2 أو h4 السريعة) والحفاظ على المساحة في الوسط.',
      en: 'Challenge Black’s active bishop (Nf3/Be2 or sharp h4 lines) while preserving central space.',
    },
    planBlack: {
      ar: 'تفعيل فيل f5 أو ضرب الوسط فوراً بـ c5 لتفكيك سلسلة بيادق الأبيض.',
      en: 'Develop the light-squared bishop to f5 or hit the center immediately with c5.',
    },
  },
  {
    id: 'caro_kann_classical',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — التفريع الكلاسيكي (4...Bf5)', en: 'Caro-Kann: Classical Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'التفريع الكلاسيكي (4...Bf5) يُخرج فيل المربعات الفاتحة إلى مربع نشط قبل إغلاق السلسلة بـ e6.',
      en: 'The Classical Caro-Kann (4...Bf5) gets the light-squared bishop outside the pawn chain before playing e6.',
    },
    planWhite: {
      ar: 'مطاردة الفيل بـ Ng3 ثم دفع h4-h5 لانتزاع المساحة وتنظيم هجوم على جناح الملك.',
      en: 'Harass the bishop with Ng3 and h4-h5 to seize space and build a kingside attack.',
    },
    planBlack: {
      ar: 'سحب الفيل إلى g6 وتدعيم الوسط بـ e6 وNd7 ثم مبادلة القطع نحو نهاية صلبة.',
      en: 'Tuck the bishop on g6, fortify with e6 and Nd7, and aim for a rock-solid endgame.',
    },
  },
  {
    id: 'caro_kann_exchange',
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — تفريع التبديل', en: 'Caro-Kann: Exchange Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريع التبديل (3.exd5) يصنع هيكل كارلسباد الكلاسيكي الذي يعد بمعركة استراتيجية دقيقة على جناح الوزير.',
      en: 'The Exchange Variation (3.exd5) establishes a classic Carlsbad pawn structure promising rich strategic play.',
    },
    planWhite: {
      ar: 'نشر الفيل في d3 والضغط على عمود e مع خيار هجوم الأقلية أو هجوم جناح الملك.',
      en: 'Develop actively with Bd3 and Nf3, aiming for central control and kingside initiative.',
    },
    planBlack: {
      ar: 'شنّ هجوم الأقلية على جناح الوزير عبر b5-b4 والضغط على العمود c نصف المفتوح.',
      en: 'Organize a queenside minority attack with b5-b4 while pressuring the semi-open c-file.',
    },
  },
  {
    id: 'caro_kann_panov',
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — هجوم بانوف (4.c4)', en: 'Caro-Kann: Panov Attack' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'هجوم بانوف الديناميكي (4.c4) يقتحم الوسط فوراً ويقبل ببيدق وزير معزول (IQP) مقابل نشاط هجومي عالٍ.',
      en: 'The energetic Panov Attack (4.c4) strikes at d5 immediately, embracing dynamic IQP piece play.',
    },
    planWhite: {
      ar: 'استغلال الخطوط المفتوحة ومربع e5 لتنظيم هجوم حيوي على جناح الملك بالقطع.',
      en: 'Use open files and the e5 outpost to mount a lively piece attack against Black’s king.',
    },
    planBlack: {
      ar: 'حصار بيدق d4 المعزول وتبادل القطع للاستفادة منه كهدف ضعيف في النهاية.',
      en: 'Blockade d5, trade minor pieces, and target White’s isolated d4 pawn in the endgame.',
    },
  },
  {
    id: 'caro_kann_fantasy',
    moves: ['e4', 'c6', 'd4', 'd5', 'f3'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — تفريع الفانتازي (3.f3)', en: 'Caro-Kann: Fantasy Variation' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريع الفانتازي الجريء (3.f3) يحمي e4 بالبيدق لبناء مركز عريض ومهاجمة ملك الأسود عبر عمود f.',
      en: 'The ambitious Fantasy Variation (3.f3) bolsters e4 with a pawn to build a massive center and open the f-file.',
    },
    planWhite: {
      ar: 'الحفاظ على وسط e4-d4 وفتح عمود f للرخ مع نشر سريع للقطع نحو الهجوم.',
      en: 'Maintain a broad e4-d4 center and use the semi-open f-file for rapid attacking play.',
    },
    planBlack: {
      ar: 'معاقبة إضعاف القطر e1-h4 عبر dxe4 ثم e5 أو Qb6 لزعزعة استقرار ملك الأبيض.',
      en: 'Punish the weakened e1-h4 diagonal with dxe4 and e5 or Qb6 to disrupt White’s king.',
    },
  },
  {
    id: 'caro_kann_two_knights',
    moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: { ar: 'كارو-كان — هجوم الحصانين', en: 'Caro-Kann: Two Knights Attack' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'هجوم الحصانين المرن (Nc3 وNf3) يؤجل d4 للتركيز على الانتشار السريع ومطاردة فيل g4.',
      en: 'The Two Knights Attack (Nc3 and Nf3) prioritizes fast piece development and sharp play against Bg4.',
    },
    planWhite: {
      ar: 'الضغط بنقلة h3 لاستجواب الفيل وكسب زوج الفيلة أو المساحة في الوسط.',
      en: 'Question Bg4 with h3 to gain the bishop pair or seize rapid attacking initiative.',
    },
    planBlack: {
      ar: 'التبادل السليم بـ Bxf3 أو dxe4 ثم تدعيم الموقف بـ e6 وNf6 بمرونة.',
      en: 'Respond cleanly with Bxf3 or dxe4, solidifying with e6 and harmonious piece development.',
    },
  },

  // =========================================================================
  // 5. ITALIAN GAME FAMILY (5 entries)
  // =========================================================================
  {
    id: 'italian_game',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: { ar: 'الافتتاح الإيطالي (3.Bc4)', en: 'Italian Game (3.Bc4)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'الافتتاح الإيطالي (3.Bc4) يصوّب الفيل مباشرة نحو نقطة f7 الحساسة ويمهّد لتبييت سريع ولعب حيوي.',
      en: 'The Italian Game (3.Bc4) targets the tender f7 square directly while preparing rapid castling and central play.',
    },
    planWhite: {
      ar: 'بناء الوسط بـ c3 وd4 (أو اللعب الهادئ بـ d3) وتكثيف الضغط على القطر a2-g8.',
      en: 'Strike centrally with c3 and d4—or play patiently with d3—while pressuring the a2-g8 diagonal.',
    },
    planBlack: {
      ar: 'الرد الكلاسيكي بـ Bc5 أو الهجوم المضاد النشيط بـ Nf6 لإكمال النشر سريعاً.',
      en: 'Answer classically with Bc5 or counterattack vigorously with Nf6 to equalize swiftly.',
    },
  },
  {
    id: 'italian_giuoco_piano',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: { ar: 'الإيطالي — جيوكو بيانو (3...Bc5)', en: 'Italian Game: Giuoco Piano' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'جيوكو بيانو الكلاسيكي (3...Bc5) ينشر الفيل بنشاط مقابل مربع f2 ويفتح صراعاً غنياً بين المبادرة والمناورة.',
      en: 'The classic Giuoco Piano (3...Bc5) mirrors active bishop development, aiming at f2 for a rich classical battle.',
    },
    planWhite: {
      ar: 'بناء الوسط عبر c3 وd4 أو المناورة الدقيقة بالحصان عبر Nbd2-f1-g3.',
      en: 'Expand with c3/d4 or maneuver smoothly with Nbd2-f1-g3 toward the kingside.',
    },
    planBlack: {
      ar: 'تأمين الفيل عبر a6-Ba7، التبييت، والرد في الوسط بنقلة d5 عند التوقيت المناسب.',
      en: 'Give the bishop a retreat with a6/Ba7, castle safely, and prepare a central d5 break.',
    },
  },
  {
    id: 'italian_giuoco_pianissimo',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'c3'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: { ar: 'الإيطالي — جيوكو بيانيسيمو', en: 'Italian Game: Giuoco Pianissimo' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'جيوكو بيانيسيمو (d3 وc3) يؤجل الصدام المباشر لصالح معركة مناورات عميقة وتنسيق متقن للقطع على طريقة الأساتذة.',
      en: 'The Giuoco Pianissimo (d3 and c3) postpones central fireworks for subtle grandmaster maneuvering and piece harmony.',
    },
    planWhite: {
      ar: 'التبييت ثم نقل الحصان Nbd2-f1-g3 وتحضير ضربة d4 أو التوسع بـ b4 على جناح الوزير.',
      en: 'Castle, reroute Nbd2-f1-g3, and prepare a well-timed d4 break or queenside expansion.',
    },
    planBlack: {
      ar: 'الاحتفاظ بالتوازن عبر d6 وa6 وh6 ومناورة الحصان نحو g6 أو الضرب في الوسط بـ d5.',
      en: 'Stay flexible with d6, a6, and h6, maneuvering actively and watching for a freeing d5 break.',
    },
  },
  {
    id: 'italian_two_knights',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: { ar: 'الإيطالي — دفاع الحصانين (3...Nf6)', en: 'Italian Game: Two Knights Defense' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'دفاع الحصانين النشط (3...Nf6) يهاجم بيدق e4 فوراً ويدعو الأبيض لمغامرات تكتيكية حادة مثل 4.Ng5.',
      en: 'The energetic Two Knights Defense (3...Nf6) attacks e4 immediately, inviting sharp tactical fireworks like 4.Ng5.',
    },
    planWhite: {
      ar: 'اختبار الأسود مباشرة بـ 4.Ng5 للهجوم على f7 أو اللعب الهادئ بـ 4.d3 لتحويل الموقف.',
      en: 'Test Black sharply with 4.Ng5 targeting f7, or steer into calm waters with 4.d3.',
    },
    planBlack: {
      ar: 'التضحية التكتيكية بالبيدق (4.Ng5 d5 exd5 Na5) لانتزاع المبادرة ومطاردة قطع الأبيض.',
      en: 'Meet 4.Ng5 with the active d5/Na5 pawn sacrifice to seize the initiative and harass White’s bishop.',
    },
  },
  {
    id: 'italian_evans_gambit',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: { ar: 'الإيطالي — غامبيت إيفانز (4.b4)', en: 'Italian Game: Evans Gambit' },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت إيفانز الرومانسي (4.b4) يضحّي ببيدق الجناح لإزاحة الفيل وكسب زمن خاطف لبناء وسط c3-d4 ساحق.',
      en: 'The romantic Evans Gambit (4.b4) sacrifices a wing pawn to deflect Black’s bishop and build a thunderous c3-d4 center.',
    },
    planWhite: {
      ar: 'دفع c3 وd4 بزمن، التبييت السريع، وفتح الخطوط للهجوم العاصف على ملك الأسود.',
      en: 'Push c3 and d4 with tempo, castle rapidly, and blast open lines against Black’s uncastled king.',
    },
    planBlack: {
      ar: 'إعادة البيدق في التوقيت المناسب لتأمين الملك وإتمام النشر دون الوقوع تحت الهجوم.',
      en: 'Return the extra pawn when needed to complete development safely and blunt White’s attack.',
    },
  },

  // =========================================================================
  // 6. RUY LOPEZ FAMILY (6 entries)
  // =========================================================================
  {
    id: 'ruy_lopez',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'الافتتاح الإسباني — روي لوبيز (3.Bb5)', en: 'Ruy Lopez (3.Bb5)' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'روي لوبيز (3.Bb5) يمارس ضغطاً استراتيجياً مستمراً على حامي بيدق e5 لفرض توتر طويل النفس.',
      en: 'The Ruy Lopez (3.Bb5) exerts enduring strategic pressure on the c6 defender of e5.',
    },
    planWhite: {
      ar: 'التبييت المبكر، بناء الوسط عبر c3 وd4، ومناورة الحصان Nbd2-f1-g3 للهجوم على جناح الملك.',
      en: 'Castle early, prepare c3 and d4, and execute the classic Nbd2-f1-g3 maneuver.',
    },
    planBlack: {
      ar: 'استجواب الفيل بـ a6 أو اللعب الصلب بدفاع برلين Nf6 للحفاظ على توازن الوسط.',
      en: 'Question the bishop with a6 or adopt the rock-solid Berlin Defense (Nf6) to neutralize pressure.',
    },
  },
  {
    id: 'ruy_lopez_morphy',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'روي لوبيز — دفاع مورفي (3...a6)', en: 'Ruy Lopez: Morphy Defense' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'دفاع مورفي الشهير (3...a6) يطرح السؤال فوراً على الفيل الإسباني ويكسب مرونة لطرده لاحقاً بنقلة b5.',
      en: 'The Morphy Defense (3...a6) immediately puts the question to the Spanish bishop and prepares queenside space with b5.',
    },
    planWhite: {
      ar: 'سحب الفيل إلى a4 للحفاظ على التوتر أو اختيار تفريع التبديل Bxc6 لإضعاف هيكل الأسود.',
      en: 'Retreat Ba4 to preserve tension, or play Bxc6 to aim for a structural endgame advantage.',
    },
    planBlack: {
      ar: 'نشر Nf6 وتوسيع جناح الوزير بـ b5 في الوقت المناسب لكسر ربط الفيل.',
      en: 'Develop Nf6 and use b5 at the right moment to break the bishop’s pin on c6.',
    },
  },
  {
    id: 'ruy_lopez_closed',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'روي لوبيز — التفريع المغلق', en: 'Ruy Lopez: Closed Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'التفريع المغلق (5...Be7) يحمي الملك سريعاً ويمهّد لأغنى معركة استراتيجية طويلة المدى في الشطرنج الكلاسيكي.',
      en: 'The Closed Ruy Lopez (5...Be7) prioritizes king safety and initiates chess’s richest long-term strategic struggle.',
    },
    planWhite: {
      ar: 'تدعيم e4 بـ Re1 ثم c3 وh3 وd4 وبناء ضغط متصاعد في الوسط وجناح الملك.',
      en: 'Protect e4 with Re1, play c3 and d4, and gradually build a kingside attacking wave.',
    },
    planBlack: {
      ar: 'طرد الفيل بـ b5، التبييت، وتقوية نقطة e5 بـ d6 ثم البحث عن لعب مضاد بـ c5.',
      en: 'Push b5, castle, fortify e5 with d6, and seek active queenside counterplay with c5.',
    },
  },
  {
    id: 'ruy_lopez_berlin',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'روي لوبيز — دفاع برلين (3...Nf6)', en: 'Ruy Lopez: Berlin Defense' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'دفاع برلين الفولاذي (3...Nf6) يهاجم e4 مباشرة ويشتهر بقدرته الخارقة على تحييد هجوم الأبيض والجرّ لنهاية صلبة.',
      en: 'The ironclad Berlin Defense (3...Nf6) counterattacks e4 immediately, famed for neutralizing White’s kingside ambitions.',
    },
    planWhite: {
      ar: 'التبييت لدخول نهاية برلين بأغلبية جناح الملك أو تفاديها بنقلة 4.d3 الهادئة.',
      en: 'Castle into the Berlin Endgame with a kingside majority, or avoid it with the patient 4.d3.',
    },
    planBlack: {
      ar: 'الاعتماد على زوج الفيلة في النهاية وتماسك الهيكل الدفاعي لامتصاص ضغط الأبيض.',
      en: 'Leverage the bishop pair and resilient defensive coordination to soak up White’s pressure.',
    },
  },
  {
    id: 'ruy_lopez_exchange',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'روي لوبيز — تفريع التبديل (4.Bxc6)', en: 'Ruy Lopez: Exchange Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريع التبديل (4.Bxc6) يضاعف بيادق الأسود على عمود c ويمنح الأبيض أفضلية هيكلية طويلة الأمد في النهاية.',
      en: 'The Exchange Variation (4.Bxc6) doubles Black’s c-pawns right away, creating a permanent endgame pawn-structure asset.',
    },
    planWhite: {
      ar: 'تبادل القطع وتصفية الوسط بـ d4 للوصول إلى نهاية بيادق رابحة بأغلبية 4 ضد 3 على جناح الملك.',
      en: 'Simplify toward an endgame where your healthy 4-vs-3 kingside majority shines.',
    },
    planBlack: {
      ar: 'إبقاء القطع على الرقعة وتفعيل زوج الفيلة في الوسط لتعويض ضعف هيكل البيادق.',
      en: 'Keep pieces on the board and unleash the active bishop pair to outweigh the doubled pawns.',
    },
  },
  {
    id: 'ruy_lopez_marshall',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5'],
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    name: { ar: 'روي لوبيز — هجوم مارشال (8...d5)', en: 'Ruy Lopez: Marshall Attack' },
    style: 'gambit',
    moveIdea: {
      ar: 'هجوم مارشال الأسطوري (8...d5) يضحّي ببيدق e5 لتفجير الوسط وإطلاق عاصفة قطع شرسة على ملك الأبيض.',
      en: 'The legendary Marshall Attack (8...d5) gambits the e5 pawn to blow open the center and launch a ferocious kingside storm.',
    },
    planWhite: {
      ar: 'الدفاع الدقيق بدفع d4 وتبادل المهاجمين لمحاولة الصمود بالبيدق الزائد حتى النهاية.',
      en: 'Defend precisely with d4 and careful trades to survive the storm and keep the extra pawn.',
    },
    planBlack: {
      ar: 'رمي القطع نحو جناح الملك عبر c6 وBd6 وQh4 لإبقاء ملك الأبيض تحت حصار متواصل.',
      en: 'Pour pieces toward the kingside with c6, Bd6, and Qh4 to keep White’s king under relentless fire.',
    },
  },

  // =========================================================================
  // 7. OTHER MAJOR 1.e4 FAMILIES (10 entries)
  // =========================================================================
  {
    id: 'scotch_game',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'],
    family: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
    name: { ar: 'الافتتاح الإسكتلندي (3.d4)', en: 'Scotch Game (3.d4)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'الافتتاح الإسكتلندي (3.d4) يقتحم الوسط مبكراً لتفكيك هيكل الأسود وفتح خطوط سريعة لقطع الأبيض.',
      en: 'The Scotch Game (3.d4) breaks open the center immediately, seeking open lines and rapid space advantage.',
    },
    planWhite: {
      ar: 'استعادة البيدق بـ Nxd4 واستغلال التفوق المركزي والانتشار السريع للضغط على الأسود.',
      en: 'Recapture Nxd4 and use central space and active piece play to keep Black under pressure.',
    },
    planBlack: {
      ar: 'الرد النشط بـ Nf6 أو Bc5 للضغط المباشر على بيدق e4 وحصان d4.',
      en: 'Counterattack actively with Nf6 or Bc5, challenging e4 and the centralized d4 knight.',
    },
  },
  {
    id: 'scotch_gambit',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4'],
    family: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
    name: { ar: 'غامبيت الإسكتلندي (4.Bc4)', en: 'Scotch Gambit (4.Bc4)' },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت الإسكتلندي (4.Bc4) يضحّي مؤقتاً بالبيدق لتوجيه الفيل إلى f7 وتسريع التبييت وفتح عمود e.',
      en: 'The Scotch Gambit (4.Bc4) postpones recapturing to target f7, castle swiftly, and seize the open e-file.',
    },
    planWhite: {
      ar: 'التبييت السريع ثم دفع c3 أو e5 لإبقاء ملك الأسود عالقاً في الوسط.',
      en: 'Castle immediately and strike with c3 or e5 to catch Black’s king in the center.',
    },
    planBlack: {
      ar: 'الانتشار الدقيق بـ Nf6 أو Bc5 وتأمين الملك بالتبييت السريع دون التمسك الجشع بالبيدق.',
      en: 'Develop accurately with Nf6 or Bc5 and prioritize king safety over clinging greedily to d4.',
    },
  },
  {
    id: 'vienna_game',
    moves: ['e4', 'e5', 'Nc3'],
    family: { ar: 'افتتاح فيينا', en: 'Vienna Game' },
    name: { ar: 'افتتاح فيينا (2.Nc3)', en: 'Vienna Game (2.Nc3)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'افتتاح فيينا المرن (2.Nc3) يدعم بيدق e4 ويُبقي خيار الاندفاع الهجومي f4 جاهزاً دون تعجيل.',
      en: 'The flexible Vienna Game (2.Nc3) defends e4 solidly while keeping an aggressive f4 kingside strike ready.',
    },
    planWhite: {
      ar: 'الاختيار بين هجوم f4 الناري أو التطور السريع بـ Bc4 وd3.',
      en: 'Choose between an aggressive f4 push or harmonious piece development with Bc4 and d3.',
    },
    planBlack: {
      ar: 'الرد الصلب بـ Nf6 ثم الاستعداد لضرب الوسط فوراً بـ d5 في وجه أي اندفاع بـ f4.',
      en: 'Develop Nf6 and stay ready to strike the center immediately with d5 against f4.',
    },
  },
  {
    id: 'vienna_gambit',
    moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
    family: { ar: 'افتتاح فيينا', en: 'Vienna Game' },
    name: { ar: 'غامبيت فيينا (3.f4)', en: 'Vienna Gambit (3.f4)' },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت فيينا الحاد (3.f4) يهاجم بيدق e5 لبناء وسط مهيمن وفتح عمود f للهجوم على جناح الملك.',
      en: 'The sharp Vienna Gambit (3.f4) challenges e5 to seize central space and pry open the f-file.',
    },
    planWhite: {
      ar: 'السيطرة على المساحة ودفع e5 عند الخطأ ثم بناء هجوم مباشر على جناح الملك.',
      en: 'Expand with space, punish imprecise replies with e5, and build a kingside attack.',
    },
    planBlack: {
      ar: 'الرد النموذجي الفوري بـ 3...d5 لتفكيك وسط الأبيض وتجنب فخ exf4.',
      en: 'Counterstrike immediately in the center with 3...d5 rather than falling into exf4.',
    },
  },
  {
    id: 'kings_gambit',
    moves: ['e4', 'e5', 'f4'],
    family: { ar: 'غامبيت الملك', en: "King's Gambit" },
    name: { ar: 'غامبيت الملك (2.f4)', en: "King's Gambit (2.f4)" },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت الملك الكلاسيكي (2.f4) يعرض بيدق الجناح لإزاحة بيدق e5 وإشعال هجوم صاعق عبر عمود f.',
      en: 'The romantic King’s Gambit (2.f4) offers a flank pawn to deflect e5 and ignite a lightning attack down the f-file.',
    },
    planWhite: {
      ar: 'السيطرة الكاملة على الوسط بـ d4 وفتح عمود f للرخ مع انتشار هجومي خاطف.',
      en: 'Dominate the center with d4, develop Nf3/Bc4 rapidly, and attack down the open f-file.',
    },
    planBlack: {
      ar: 'القبول بـ exf4 والرد النشط بـ d5 أو g5 لاستغلال ضعف جناح ملك الأبيض.',
      en: 'Accept with exf4 and strike back energetically with d5 or g5 against White’s exposed kingside.',
    },
  },
  {
    id: 'petrovs_defense',
    moves: ['e4', 'e5', 'Nf3', 'Nf6'],
    family: { ar: 'دفاع بتروف', en: "Petrov's Defense" },
    name: { ar: 'دفاع بتروف (2...Nf6)', en: "Petrov's Defense (2...Nf6)" },
    style: 'solid_positional',
    moveIdea: {
      ar: 'دفاع بتروف الصلب (2...Nf6) يردّ على تهديد e5 بهجوم مضاد فوري على e4 لتحييد مبادرة الأبيض.',
      en: 'The rock-solid Petrov’s Defense (2...Nf6) answers White’s threat on e5 with an immediate counterattack on e4.',
    },
    planWhite: {
      ar: 'البحث عن اختلال نشط عبر d4 أو Nc3 مع التبييت المتعاكس لتفادي التعادل الهادئ.',
      en: 'Create dynamic imbalance with d4 or Nc3 and sharp castling plans to avoid a quiet draw.',
    },
    planBlack: {
      ar: 'طرد الحصان بـ d6 قبل استعادة e4 ثم التطور المتوازن بـ Be7 وO-O دون نقاط ضعف.',
      en: 'Kick the knight with d6 before taking e4, then develop harmoniously with zero structural flaws.',
    },
  },
  {
    id: 'scandinavian_defense',
    moves: ['e4', 'd5'],
    family: { ar: 'الدفاع الإسكندنافي', en: 'Scandinavian Defense' },
    name: { ar: 'الدفاع الإسكندنافي (1...d5)', en: 'Scandinavian Defense (1...d5)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'الدفاع الإسكندنافي الجريء (1...d5) يتحدى بيدق e4 فوراً منذ النقلة الأولى لفرض تصفية مبكرة في الوسط.',
      en: 'The direct Scandinavian Defense (1...d5) challenges e4 on move one to force immediate central clarity.',
    },
    planWhite: {
      ar: 'كسب الأزمنة بمطاردة الوزير الأسود عبر Nc3 ثم بناء مركز قوي ونشر سريع.',
      en: 'Gain tempos harassing Black’s early queen with Nc3 while seizing rapid development and space.',
    },
    planBlack: {
      ar: 'إيواء الوزير بأمان في a5 أو d6، إخراج فيل c8، وبناء جدار صلب عبر c6 وe6.',
      en: 'Tuck the queen safely on a5 or d6, develop the c8 bishop, and fortify with a sturdy c6-e6 wall.',
    },
  },
  {
    id: 'pirc_defense',
    moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'],
    family: { ar: 'دفاع بيرك', en: 'Pirc Defense' },
    name: { ar: 'دفاع بيرك (3...g6)', en: 'Pirc Defense (3...g6)' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'دفاع بيرك فائق الحداثة (3...g6) يترك الوسط للأبيض مؤقتاً تمهيداً لقصفه لاحقاً بفيل g7 والانقضاض بـ e5 أو c5.',
      en: 'The hypermodern Pirc Defense (3...g6) invites a big white center so Black’s g7 bishop and e5/c5 breaks can dismantle it.',
    },
    planWhite: {
      ar: 'استغلال التفوق المركزي عبر الهجوم النمساوي (f4) أو Be3 وQd2 للهجوم على جناح الملك.',
      en: 'Exploit the space advantage with the Austrian Attack (f4) or Be3/Qd2 kingside pressure.',
    },
    planBlack: {
      ar: 'إتمام التبييت وتوجيه ضربات مضادة سريعة على الوسط عبر e5 أو c5 مع تفعيل فيل g7.',
      en: 'Castle swiftly and strike back at White’s center with e5 or c5 backed by the g7 bishop.',
    },
  },
  {
    id: 'modern_defense',
    moves: ['e4', 'g6'],
    family: { ar: 'الدفاع الحديث', en: 'Modern Defense' },
    name: { ar: 'الدفاع الحديث (1...g6)', en: 'Modern Defense (1...g6)' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'الدفاع الحديث المرن (1...g6) يجهّز فيل القطر الطويل g7 فوراً مع تأجيل Nf6 لإبقاء خطط الهجوم المضاد غامضة.',
      en: 'The provocative Modern Defense (1...g6) prepares the g7 sniper immediately while delaying Nf6 for maximum flexibility.',
    },
    planWhite: {
      ar: 'السيطرة العريضة على الوسط بـ d4 وNc3 وعدم السماح للأسود بتدميره بسهولة.',
      en: 'Claim a broad central presence with d4 and Nc3 while keeping your center well-fortified.',
    },
    planBlack: {
      ar: 'الضغط بعيد المدى بفيل g7 وتوجيه ضربات جانبية مفاجئة بـ c5 أو b5.',
      en: 'Snipe at the center with Bg7 and unleash flexible flank counterstrikes with c5 or b5.',
    },
  },
  {
    id: 'alekhine_defense',
    moves: ['e4', 'Nf6'],
    family: { ar: 'دفاع أليخين', en: "Alekhine's Defense" },
    name: { ar: 'دفاع أليخين (1...Nf6)', en: "Alekhine's Defense (1...Nf6)" },
    style: 'hypermodern',
    moveIdea: {
      ar: 'دفاع أليخين المستفز (1...Nf6) يستدرج بيادق الأبيض للتقدم المفرط كي تتحول إلى أهداف سهلة للهجوم المضاد.',
      en: 'The provocative Alekhine’s Defense (1...Nf6) lures White’s pawns forward so they can be undermined as targets.',
    },
    planWhite: {
      ar: 'دفع e5 وd4 بصلابة والسيطرة على المساحة دون تمدد متهور في البيادق.',
      en: 'Push e5 and d4 with discipline, keeping your space advantage solid rather than overextended.',
    },
    planBlack: {
      ar: 'مهاجمة سلسلة البيادق المتقدمة فوراً بـ d6 وc5 وNc6 وتفعيل فيل g7.',
      en: 'Undermine the advanced white pawns immediately with d6, c5, and active minor pieces.',
    },
  },

  // =========================================================================
  // 8. QUEEN'S GAMBIT FAMILY (7 entries)
  // =========================================================================
  {
    id: 'queens_gambit',
    moves: ['d4', 'd5', 'c4'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'غامبيت الوزير (2.c4)', en: "Queen's Gambit (2.c4)" },
    style: 'solid_positional',
    moveIdea: {
      ar: 'غامبيت الوزير الكلاسيكي (2.c4) يضغط من الجناح على بيدق d5 لانتزاع التفوق المركزي والسيطرة على المربعات الوسطى.',
      en: 'The classic Queen’s Gambit (2.c4) challenges d5 from the flank to fight for central space and open lines.',
    },
    planWhite: {
      ar: 'تكثيف الضغط على d5 بـ Nc3 وNf3 والسيطرة على عمود c المفتوح.',
      en: 'Increase pressure on d5 with Nc3 and Nf3 while fighting for central space and the c-file.',
    },
    planBlack: {
      ar: 'التمسك بالوسط بـ e6 (المرفوض) أو c6 (السلافي) أو تصفية التوتر بـ dxc4.',
      en: 'Hold the center with e6 (QGD) or c6 (Slav), or release tension actively with dxc4.',
    },
  },
  {
    id: 'qgd',
    moves: ['d4', 'd5', 'c4', 'e6'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'غامبيت الوزير المرفوض (QGD)', en: "Queen's Gambit Declined" },
    style: 'solid_positional',
    moveIdea: {
      ar: 'غامبيت الوزير المرفوض (2...e6) يدعم معقل d5 بصلابة كلاسيكية ويؤسس لموقف متماسك يصعب اختراقه.',
      en: 'The Queen’s Gambit Declined (2...e6) anchors d5 with timeless solidity, building a tough, resilient center.',
    },
    planWhite: {
      ar: 'الضغط على c8 عبر Bg5 أو Bf4 وتحضير هجوم الأقلية أو دفع e4 لاحقاً.',
      en: 'Keep Black’s c8 bishop passive with Bg5 or Bf4, preparing a minority attack or central e4 break.',
    },
    planBlack: {
      ar: 'إكمال النشر والتبييت بـ Nf6 وBe7 ثم تحرير الموقف بضربة c5 أو e5.',
      en: 'Develop smoothly with Nf6, Be7, and O-O, then free the position with c5 or e5.',
    },
  },
  {
    id: 'qgd_main',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'غامبيت الوزير المرفوض — الخط الرئيسي', en: "Queen's Gambit Declined: Main Line" },
    style: 'solid_positional',
    moveIdea: {
      ar: 'الخط الرئيسي لغامبيت الوزير المرفوض (3.Nc3 Nf6) يدخل في معركة استراتيجية كلاسيكية على مربع d5 والوسط.',
      en: 'The QGD Main Line (3.Nc3 Nf6) enters a timeless strategic duel over the d5 bastion and central dark squares.',
    },
    planWhite: {
      ar: 'اختيار الربط Bg5 أو Bf4 أو التبديل cxd5 للضغط المنهجي على جناح الوزير والوسط.',
      en: 'Press with Bg5, Bf4, or the cxd5 Exchange to build steady pressure on the queenside and center.',
    },
    planBlack: {
      ar: 'التبييت عبر Be7 وO-O ثم كسر الوسط بـ c5 أو c6-dxc4 لتحرير فيل المربعات الفاتحة.',
      en: 'Castle via Be7 and O-O, then strike with c5 or c6-dxc4 to activate the light-squared bishop.',
    },
  },
  {
    id: 'qga',
    moves: ['d4', 'd5', 'c4', 'dxc4'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'غامبيت الوزير المقبول (QGA)', en: "Queen's Gambit Accepted" },
    style: 'tactical_open',
    moveIdea: {
      ar: 'غامبيت الوزير المقبول (2...dxc4) يتخلى مؤقتاً عن التوتر في d5 مقابل انتشار سهل وهجوم مضاد سريع بنقلة c5.',
      en: 'The Queen’s Gambit Accepted (2...dxc4) yields d5 temporarily in exchange for smooth piece play and quick c5 counterplay.',
    },
    planWhite: {
      ar: 'استعادة البيدق بـ e3/e4 وBxc4 مع الاستفادة من التفوق المركزي ونشاط القطع.',
      en: 'Regain the pawn cleanly with e3/e4 and Bxc4 while enjoying central control and active pieces.',
    },
    planBlack: {
      ar: 'عدم التشبث ببيدق c4، بل ضرب مركز الأبيض بسرعة عبر c5 وNf6 وe6.',
      en: 'Avoid clinging to c4; strike White’s center swiftly with c5, Nf6, and smooth development.',
    },
  },
  {
    id: 'slav_defense',
    moves: ['d4', 'd5', 'c4', 'c6'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'الدفاع السلافي (2...c6)', en: 'Slav Defense (2...c6)' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'الدفاع السلافي المتين (2...c6) يحمي بيدق d5 بصلابة فولاذية مع إبقاء فيل المربعات الفاتحة في c8 حراً طليقاً.',
      en: 'The rock-solid Slav Defense (2...c6) supports d5 stoutly without trapping the light-squared bishop on c8.',
    },
    planWhite: {
      ar: 'الضغط بـ Nf3 وNc3 ومنع الأسود من إخراج فيله بسهولة أو استغلال المساحة المركزية.',
      en: 'Develop Nf3 and Nc3 to fight for central space and test Black’s c8 bishop.',
    },
    planBlack: {
      ar: 'الالتقاط dxc4 في التوقيت المناسب، إخراج الفيل إلى f5، وتدعيم الموقف بـ e6.',
      en: 'Capture dxc4 at the right moment, activate Bf5, and solidify with e6.',
    },
  },
  {
    id: 'semi_slav',
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'الدفاع شبه السلافي', en: 'Semi-Slav Defense' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'شبه السلافي (e6 وc6) يبني مثلثاً متيناً يُخفي وراءه تفريعات تكتيكية نارية مثل ميران وبوتفينيك.',
      en: 'The Semi-Slav triangle (e6 and c6) looks solid on the surface yet unleashes explosive Meran and Botvinnik battles.',
    },
    planWhite: {
      ar: 'الاختيار بين Bg5 الحادة أو e3 الصلبة للضغط على وسط الأسود المثلث.',
      en: 'Choose between the razor-sharp Bg5 or the classical e3 to test Black’s pawn triangle.',
    },
    planBlack: {
      ar: 'الالتقاط dxc4 ثم التوسع بـ b5 وBb7 لتحرير الفيل والانقضاض بـ c5.',
      en: 'Take dxc4, expand dynamically with b5, and liberate the c8 bishop via Bb7 and c5.',
    },
  },
  {
    id: 'qgd_exchange',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'غامبيت الوزير المرفوض — تفريع التبديل', en: 'QGD: Exchange Variation' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريع التبديل في QGD يثبّت هيكل كارلسباد ويمهّد لخطة هجوم الأقلية الشهيرة أو الاندفاع المركزي بـ f3 وe4.',
      en: 'The QGD Exchange fixes the Carlsbad structure, offering White the classic minority attack or a central f3-e4 push.',
    },
    planWhite: {
      ar: 'دفع b4-b5 لإضعاف بيادق جناح الوزير الأسود أو التحضير لدفع e4 بـ Nge2 وf3.',
      en: 'Launch the b4-b5 minority attack on the queenside, or prepare a central break with f3 and e4.',
    },
    planBlack: {
      ar: 'نشر الفيل على f5/g4 وتنظيم لعب نشط على جناح الملك أو احتلال مربع e4 بالحصان.',
      en: 'Activate pieces smoothly, aim for the e4 outpost, and create kingside counterplay.',
    },
  },
  {
    id: 'tarrasch_defense',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'c5'],
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    name: { ar: 'دفاع تاراش (3...c5)', en: 'Tarrasch Defense (3...c5)' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'دفاع تاراش النشط (3...c5) يضرب الوسط فوراً ويقبل ببيدق وزير معزول (d5) مقابل حرية حركة كاملة للقطع.',
      en: 'The active Tarrasch Defense (3...c5) strikes the center at once, accepting an IQP on d5 for free-flowing piece activity.',
    },
    planWhite: {
      ar: 'عزل بيدق d5 عبر cxd5، الفيانشيتو بـ g3 وBg2، ثم حصار مربع d4 وتحويل الموقف لنهاية رابحة.',
      en: 'Isolate d5 with cxd5, fianchetto Bg2 to pressure it, blockade d4, and trade into a winning endgame.',
    },
    planBlack: {
      ar: 'استثمار النشاط الحر للقطع وتجنب التبديلات غير الضرورية للضغط على ملك الأبيض ووسطه.',
      en: 'Maximize open diagonals and active pieces while avoiding trades that expose the d5 pawn.',
    },
  },

  // =========================================================================
  // 9. KING'S INDIAN DEFENSE FAMILY (4 entries)
  // =========================================================================
  {
    id: 'kings_indian',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7'],
    family: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
    name: { ar: 'الدفاع الهندي للملك (KID)', en: "King's Indian Defense" },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الدفاع الهندي للملك (Bg7) يطلق فيلاً شرساً على القطر الطويل ويستعد لتفجير الوسط بـ e5 وهجوم ناري على جناح الملك.',
      en: 'The King’s Indian (Bg7) unleashes a monster long-diagonal bishop, coiling up for an explosive e5 break and kingside storm.',
    },
    planWhite: {
      ar: 'بناء مركز ضخم بـ e4 والتوسع السريع على جناح الوزير عبر c5 قبل وصول هجوم الأسود.',
      en: 'Build a broad e4-d4-c4 center and race ahead on the queenside with c5 before Black’s attack lands.',
    },
    planBlack: {
      ar: 'التبييت السريع ثم تفجير الوسط بـ e5 وتوجيه عاصفة f5-f4 وg5 نحو ملك الأبيض.',
      en: 'Castle swiftly, strike with e5, and launch a fierce f5-f4 and g5 storm against White’s king.',
    },
  },
  {
    id: 'kid_classical',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5'],
    family: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
    name: { ar: 'الهندي للملك — التفريع الكلاسيكي', en: "King's Indian: Classical Variation" },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'التفريع الكلاسيكي (6...e5) يشعل الصراع الأشهر على جناحين متعاكسين: الأبيض ينقضّ على جناح الوزير والأسود على الملك.',
      en: 'The Classical King’s Indian (6...e5) triggers chess’s classic opposite-wing race: White storms the queenside, Black storms the king.',
    },
    planWhite: {
      ar: 'إغلاق الوسط بـ d5 والانطلاق السريع على جناح الوزير بـ b4 وc5 لاختراق دفاع الأسود.',
      en: 'Lock the center with d5 and crash through on the queenside with b4 and c5.',
    },
    planBlack: {
      ar: 'تحريك الحصان إلى d7/e8 لدفع f5 ثم إطلاق هجوم كاسح بالبيادق والقطع على جناح الملك.',
      en: 'Clear the f-pawn with Ne8/Nd7, push f5, and throw everything at White’s kingside.',
    },
  },
  {
    id: 'kid_samisch',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3'],
    family: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
    name: { ar: 'الهندي للملك — هجوم ساميش (5.f3)', en: "King's Indian: Sämisch Variation" },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم ساميش الصلب والعنيف (5.f3) يدعم بيدق e4 ويجهّز التبييت الطويل مع عاصفة بيادق g4-h4.',
      en: 'The fierce Sämisch (5.f3) fortifies e4 and prepares Be3, Qd2, O-O-O, and a ruthless g4-h4 kingside pawn storm.',
    },
    planWhite: {
      ar: 'تأمين الوسط ثم Be3 وQd2 والتبييت الطويل لشنّ هجوم مباشر على جناح الملك.',
      en: 'Lock down the center, line up Be3 and Qd2, and attack directly on the kingside.',
    },
    planBlack: {
      ar: 'ضرب جناح الوزير بـ c5 وb5 أو تفجير الوسط بـ e5 لاستغلال بطء انتشار جناح ملك الأبيض.',
      en: 'Strike back dynamically with c5/b5 or e5 to exploit White’s slightly slower kingside development.',
    },
  },
  {
    id: 'kid_four_pawns',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4'],
    family: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
    name: { ar: 'الهندي للملك — هجوم البيادق الأربعة (5.f4)', en: "King's Indian: Four Pawns Attack" },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم البيادق الأربعة الطموح (5.f4) يبني جداراً مركزياً عملاقاً (c4-d4-e4-f4) ويراهن على خنق الأسود مبكراً.',
      en: 'The ultra-ambitious Four Pawns Attack (5.f4) builds a massive c4-d4-e4-f4 wall to crush Black before counterplay begins.',
    },
    planWhite: {
      ar: 'تثبيت الجدار البيدقي بـ Nf3 وBe2 ثم كسر دفاع الأسود بدفع e5 في اللحظة الحاسمة.',
      en: 'Back up the giant center with Nf3 and Be2, then break through with a crushing e5 push.',
    },
    planBlack: {
      ar: 'التفجير الفوري لوسط الأبيض الممتد عبر c5 وe6 قبل أن يثبّت الأبيض قطعه.',
      en: 'Undermine White’s overextended center immediately with c5 and e6 before it stabilizes.',
    },
  },

  // =========================================================================
  // 10. OTHER MAJOR 1.d4 / 1.c4 / 1.Nf3 FAMILIES (15 entries)
  // =========================================================================
  {
    id: 'nimzo_indian',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
    family: { ar: 'الدفاع النيمزو-هندي', en: 'Nimzo-Indian Defense' },
    name: { ar: 'الدفاع النيمزو-هندي (3...Bb4)', en: 'Nimzo-Indian Defense' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'الدفاع النيمزو-هندي الراقي (3...Bb4) يربط حصان c3 للسيطرة على مربع e4 وإضعاف هيكل بيادق الأبيض.',
      en: 'The elite Nimzo-Indian (3...Bb4) pins c3 to clamp down on e4 and challenge White’s pawn structure with high flexibility.',
    },
    planWhite: {
      ar: 'كسب زوج الفيلة والسيطرة على الوسط عبر e3/Qc2 وf3-e4 لتعويض البيادق المزدوجة.',
      en: 'Claim the bishop pair and build a strong central push with e3/Qc2 and e4.',
    },
    planBlack: {
      ar: 'الضغط على المربعات السوداء ومربع c4 عبر c5 وd5 أو حصار البيادق المزدوجة.',
      en: 'Fight for dark squares and attack the c4 pawn with c5, d5, and harmonious piece play.',
    },
  },
  {
    id: 'queens_indian',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6'],
    family: { ar: 'الدفاع الهندي للوزير', en: "Queen's Indian Defense" },
    name: { ar: 'الدفاع الهندي للوزير (3...b6)', en: "Queen's Indian Defense" },
    style: 'hypermodern',
    moveIdea: {
      ar: 'الهندي للوزير الأنيق (3...b6) يجهّز فيل المربعات الفاتحة في b7 للسيطرة بعيدة المدى على مربع e4 والقطر الطويل.',
      en: 'The sleek Queen’s Indian (3...b6) prepares a b7 fianchetto to fight for e4 and the long light-squared diagonal.',
    },
    planWhite: {
      ar: 'مواجهة الفيل بالفيانشيتو المضاد g3 وBg2 والسعي للسيطرة على المساحة بنقلة d5 أو e4.',
      en: 'Counter the b7 bishop with g3/Bg2 and play for central space with d5 or e4.',
    },
    planBlack: {
      ar: 'منع e4 بحزم عبر Bb7 وNe4 ثم ضرب الوسط بـ d5 أو c5 بمرونة عالية.',
      en: 'Keep e4 under lock and key with Bb7 and Ne4, then strike back with d5 or c5.',
    },
  },
  {
    id: 'bogo_indian',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'Bb4+'],
    family: { ar: 'الدفاع البوغو-هندي', en: 'Bogo-Indian Defense' },
    name: { ar: 'الدفاع البوغو-هندي (3...Bb4+)', en: 'Bogo-Indian Defense' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'البوغو-هندي العملي (3...Bb4+) يطرح كشاً مبكراً لإرباك تنسيق قطع الأبيض وتبديل الفيل الأسود المربعات بمرونة.',
      en: 'The practical Bogo-Indian (3...Bb4+) gives an early check to disrupt White’s coordination and trade off the dark-squared bishop.',
    },
    planWhite: {
      ar: 'الاحتفاظ بالتفوق المساحي عبر Bd2 ثم g3 وBg2 واللعب على المربعات السوداء.',
      en: 'Preserve space with Bd2, fianchetto g3/Bg2, and capitalize on dark-square control.',
    },
    planBlack: {
      ar: 'بناء هيكل صلب على المربعات السوداء (d6 وe5 أو c5) والوصول لوضع مريح وسهل اللعب.',
      en: 'Set up a resilient dark-square pawn structure (d6/e5 or c5) for smooth equality.',
    },
  },
  {
    id: 'grunfeld_defense',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'],
    family: { ar: 'دفاع غرونفيلد', en: 'Grünfeld Defense' },
    name: { ar: 'دفاع غرونفيلد (3...d5)', en: 'Grünfeld Defense' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'دفاع غرونفيلد الديناميكي (3...d5) يتحدى وسط الأبيض فوراً ويستدعيه لبناء مركز ضخم تمهيداً لقصفه بفيل g7.',
      en: 'The dynamic Grünfeld (3...d5) strikes the center immediately, inviting White’s big pawn center only to shred it with Bg7.',
    },
    planWhite: {
      ar: 'السيطرة الكاملة على الوسط بعد cxd5 وe4 ودفع البيادق المركزية للأمام مع حماية d4.',
      en: 'Build a commanding center with cxd5 and e4, fortify d4, and advance your central mass.',
    },
    planBlack: {
      ar: 'الضغط المتواصل على بيدق d4 عبر Bg7 وc5 وNc6 واستثمار الأغلبية على جناح الوزير في النهاية.',
      en: 'Hammer White’s d4 pawn with Bg7, c5, and Nc6 while eyeing a passed queenside pawn.',
    },
  },
  {
    id: 'modern_benoni',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6'],
    family: { ar: 'الدفاع البينوني', en: 'Benoni Defense' },
    name: { ar: 'البينوني الحديث (3...e6)', en: 'Modern Benoni Defense' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'البينوني الحديث الجريء (3...e6) يصنع بنية غير متماثلة ويمنح الأسود أغلبية حيوية على جناح الوزير وفيل g7 قوياً.',
      en: 'The sharp Modern Benoni (3...e6) creates a fierce asymmetrical structure with a lively queenside majority and g7 bishop.',
    },
    planWhite: {
      ar: 'استغلال التفوق المركزي لدفع e4-e5 وشلّ بيدق d6 المتأخر مع كبح b5.',
      en: 'Use central space to prepare the crushing e4-e5 break while restraining Black’s b5 push.',
    },
    planBlack: {
      ar: 'الضغط على عمود e المفتوح وشنّ هجوم سريع على جناح الوزير عبر a6 وb5.',
      en: 'Exploit the open e-file and fire up your queenside majority with a6 and b5.',
    },
  },
  {
    id: 'benko_gambit',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'],
    family: { ar: 'الدفاع البينوني', en: 'Benoni Defense' },
    name: { ar: 'غامبيت بينكو (3...b5)', en: 'Benko Gambit' },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت بينكو الموضعي (3...b5) يضحّي ببيدق مقابل ضغط دائم ومزعج على عمودي a وb المفتوحين حتى النهاية.',
      en: 'The positional Benko Gambit (3...b5) sacrifices a pawn for relentless long-term pressure down the open a- and b-files.',
    },
    planWhite: {
      ar: 'تثبيت جناح الوزير، استغلال البيدق الزائد في الوسط، واختراق الدفاع عبر e4-e5.',
      en: 'Consolidate the queenside, keep the extra pawn, and break through centrally with e4-e5.',
    },
    planBlack: {
      ar: 'فتح عمودي a وb عبر a6 وBxa6 ومضاعفة الضغط بالرخاخ والوزير وفيل g7 على جناح الوزير.',
      en: 'Open the a- and b-files with a6/Bxa6 and swarm White’s queenside with rooks, queen, and Bg7.',
    },
  },
  {
    id: 'dutch_defense',
    moves: ['d4', 'f5'],
    family: { ar: 'الدفاع الهولندي', en: 'Dutch Defense' },
    name: { ar: 'الدفاع الهولندي (1...f5)', en: 'Dutch Defense (1...f5)' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الدفاع الهولندي الطموح (1...f5) يقاتل منذ النقلة الأولى على مربع e4 ويكشف عن نية هجومية واضحة على جناح الملك.',
      en: 'The ambitious Dutch Defense (1...f5) fights for e4 on move one and signals aggressive kingside attacking intent.',
    },
    planWhite: {
      ar: 'الفيانشيتو بـ g3 وBg2 واستغلال ضعف المربعات الفاتحة والقطر e1-h4 بنقلة e4 أو Nh3.',
      en: 'Fianchetto with g3/Bg2 and exploit Black’s light-square weaknesses with a timely e4 break.',
    },
    planBlack: {
      ar: 'الانتقال إلى تشكيلة لينينغراد (g6/Bg7) أو الجدار الحجري (d5/e6/c6) والهجوم على جناح الملك.',
      en: 'Choose the dynamic Leningrad (g6/Bg7) or sturdy Stonewall (d5/e6/c6) to attack on the kingside.',
    },
  },
  {
    id: 'london_system_d5',
    moves: ['d4', 'd5', 'Bf4'],
    family: { ar: 'نظام لندن', en: 'London System' },
    name: { ar: 'نظام لندن (2.Bf4)', en: 'London System' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'نظام لندن المنظم (2.Bf4) يُخرج فيل المربعات السوداء خارج سلسلة البيادق قبل بناء هرم متين عبر e3 وc3.',
      en: 'The structured London System (2.Bf4) develops the dark-squared bishop outside the pawn chain ahead of an e3-c3 pyramid.',
    },
    planWhite: {
      ar: 'تثبيت حصان على e5 وبناء ضغط متدرج على جناح الملك عبر Bd3 وNd2 وh3.',
      en: 'Anchor a knight on e5 and build methodical kingside pressure with Bd3 and Nd2.',
    },
    planBlack: {
      ar: 'تحدي الهرم سريعاً عبر c5 وQb6 للضغط على مربع b2 وتبديل فيل المربعات السوداء.',
      en: 'Challenge the pyramid early with c5 and Qb6, pressuring b2 and contesting the dark squares.',
    },
  },
  {
    id: 'london_system_nf6',
    moves: ['d4', 'Nf6', 'Bf4'],
    family: { ar: 'نظام لندن', en: 'London System' },
    name: { ar: 'نظام لندن (2.Bf4 ضد Nf6)', en: 'London System (vs. 1...Nf6)' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'نظام لندن المرن (2.Bf4) يحتل القطر h2-b8 مبكراً قبل إغلاق السلسلة بـ e3 ويمهّد لهيكل صلب متماسك.',
      en: 'The reliable London System (2.Bf4) claims the h2-b8 diagonal early before fortifying the center with e3.',
    },
    planWhite: {
      ar: 'تدعيم الوسط بـ e3 وc3 وNf3 والسيطرة الهادئة على مربع e5.',
      en: 'Solidify with e3, c3, and Nf3 while fighting steadily for the e5 outpost.',
    },
    planBlack: {
      ar: 'الضغط المبكر بـ c5 أو d5 وتبادل الفيل النشط عبر Bd6 لتفكيك قبضة الأبيض.',
      en: 'Strike back with c5 or d5 and challenge White’s strong f4 bishop with Bd6.',
    },
  },
  {
    id: 'jobava_london',
    moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4'],
    family: { ar: 'نظام لندن', en: 'London System' },
    name: { ar: 'لندن جوبافا (Nc3 + Bf4)', en: 'Jobava London System' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'نظام لندن جوبافا الشرس (Nc3 وBf4) يهدد بقفزة Nb5 نحو c7 ويمزج صلابة لندن بأفكار هجومية مفاجئة.',
      en: 'The sharp Jobava London (Nc3 + Bf4) threatens Nb5 toward c7, blending London structure with aggressive tactics.',
    },
    planWhite: {
      ar: 'الضغط المباشر على c7 بـ Nb5، والتحضير للتبييت الطويل مع اندفاع f3 وg4 نحو جناح الملك.',
      en: 'Threaten Nb5-c7 and prepare queenside castling with a lively f3/g4 kingside attack.',
    },
    planBlack: {
      ar: 'حماية c7 بدقة عبر a6 أو e6 وتحدي الوسط بسرعة بنقلة c5.',
      en: 'Cover c7 accurately with a6 or e6 and counterstrike promptly in the center with c5.',
    },
  },
  {
    id: 'catalan_opening',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2'],
    family: { ar: 'الافتتاح الكتالوني', en: 'Catalan Opening' },
    name: { ar: 'الافتتاح الكتالوني (g3 + Bg2)', en: 'Catalan Opening' },
    style: 'solid_positional',
    moveIdea: {
      ar: 'الافتتاح الكتالوني المتقن (Bg2) يدمج قوة غامبيت الوزير مع ضغط فيل القطر الطويل h1-a8 على جناح الوزير الأسود.',
      en: 'The refined Catalan (Bg2) blends Queen’s Gambit space with relentless h1-a8 long-diagonal pressure on Black’s queenside.',
    },
    planWhite: {
      ar: 'فتح القطر الطويل لفيل g2 وممارسة ضغط موضعي خانق على جناح الوزير والمربعات الفاتحة.',
      en: 'Open the long diagonal for the g2 monster and squeeze Black’s queenside relentlessly.',
    },
    planBlack: {
      ar: 'إيجاد توازن دقيق بين إبقاء الوسط مغلقاً أو أخذ dxc4 ثم حلّ مشكلة فيل c8 بـ c5.',
      en: 'Decide cleanly between a solid Closed setup or dxc4 with timely c5 to liberate the c8 bishop.',
    },
  },
  {
    id: 'english_symmetrical',
    moves: ['c4', 'c5'],
    family: { ar: 'الافتتاح الإنجليزي', en: 'English Opening' },
    name: { ar: 'الإنجليزي — التفريع المتماثل (1...c5)', en: 'English Opening: Symmetrical Variation' },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الإنجليزي المتماثل (1...c5) يقابل ضغط الأبيض على d5 بضغط مماثل على d4 ويقود لصراع مناورات دقيق.',
      en: 'The Symmetrical English (1...c5) mirrors White’s flank grip, steering into a subtle maneuvering contest over d4 and d5.',
    },
    planWhite: {
      ar: 'الفيانشيتو في g2 والتفوق بالزمن لكسر التماثل بدفع d4 أو b4 في اللحظة المناسبة.',
      en: 'Fianchetto on g2 and use the extra tempo to break symmetry with d4 or b4.',
    },
    planBlack: {
      ar: 'نشر مرن بـ Nc6 وg6/Bg7 أو تفجير الوسط بـ d5 لتحقيق توازن ديناميكي.',
      en: 'Develop harmoniously with Nc6 and Bg7, or break early with d5 for dynamic equality.',
    },
  },
  {
    id: 'english_reversed_sicilian',
    moves: ['c4', 'e5'],
    family: { ar: 'الافتتاح الإنجليزي', en: 'English Opening' },
    name: { ar: 'الإنجليزي — الصقلي المعكوس (1...e5)', en: 'English Opening: Reversed Sicilian' },
    style: 'tactical_open',
    moveIdea: {
      ar: 'الصقلي المعكوس (1...e5) يمنح الأبيض تشكيلة الدفاع الصقلي بزمن إضافي، مقابل حصول الأسود على مساحة فورية في الوسط.',
      en: 'The Reversed Sicilian (1...e5) gives White a Sicilian structure with an extra tempo while Black stakes immediate central space.',
    },
    planWhite: {
      ar: 'الفيانشيتو في g2 والتوسع على جناح الوزير بـ Rb1 وb4 للضغط على موقع الأسود.',
      en: 'Fianchetto on g2 and expand powerfully on the queenside with Rb1 and b4.',
    },
    planBlack: {
      ar: 'نشر Nf6 وNc6 وBb4 أو ضرب الوسط بـ d5 لاستغلال المساحة والمبادرة على جناح الملك.',
      en: 'Develop actively with Nf6, Nc6, and Bb4 or strike with d5 to contest the initiative.',
    },
  },
  {
    id: 'reti_opening',
    moves: ['Nf3', 'd5', 'c4'],
    family: { ar: 'افتتاح ريتي', en: 'Réti Opening' },
    name: { ar: 'افتتاح ريتي الكلاسيكي (2.c4)', en: 'Réti Opening (2.c4)' },
    style: 'hypermodern',
    moveIdea: {
      ar: 'افتتاح ريتي الأصيل (2.c4) يهاجم بيدق d5 من الجناح دون دفع d4، ليقوّض وسط الأسود بأسلوب فائق الحداثة.',
      en: 'The true Réti (2.c4) strikes at d5 from the flank without pushing d4, undermining Black’s center in hypermodern fashion.',
    },
    planWhite: {
      ar: 'الفيانشيتو بـ g3 وBg2 والضغط البعيد على بيدق d5 وجناح الوزير الأسود.',
      en: 'Fianchetto on g2 and apply long-range diagonal pressure against d5 and the queenside.',
    },
    planBlack: {
      ar: 'الاختيار بين دفع d4 لانتزاع المساحة أو تدعيم الوسط بـ e6/c6 بصلابة.',
      en: 'Choose between grabbing space with d4 or maintaining a solid central presence with e6/c6.',
    },
  },
  {
    id: 'trompowsky_attack',
    moves: ['d4', 'Nf6', 'Bg5'],
    family: { ar: 'هجوم ترومبوفسكي', en: 'Trompowsky Attack' },
    name: { ar: 'هجوم ترومبوفسكي (2.Bg5)', en: 'Trompowsky Attack (2.Bg5)' },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم ترومبوفسكي المباغت (2.Bg5) يتفادى جميع الدفاعات الهندية المعتادة ويهدد بإضعاف هيكل بيادق الأسود فوراً.',
      en: 'The surprising Trompowsky (2.Bg5) sidesteps all mainstream Indian theory and immediately threatens to damage Black’s structure.',
    },
    planWhite: {
      ar: 'إحداث اختلال هيكلي مبكر بـ Bxf6 أو بناء وسط متين بـ e3 وNd2 بعد Ne4.',
      en: 'Create early structural imbalances with Bxf6 or build a flexible center after Ne4.',
    },
    planBlack: {
      ar: 'الرد النشط بـ Ne4 أو d5 أو e6 للقتال على المربعات المركزية واستثمار زوج الفيلة.',
      en: 'Counter vigorously with Ne4, d5, or e6 to seize active piece play and the bishop pair.',
    },
  },
];

/**
 * Complete Curated Opening Knowledge Base (~129 entries spanning Levels 1, 2, and 3).
 * Every entry carries explicit `level` and `breadcrumb` metadata and is indexed via
 * transposition-proof chess.js board-position hashing on lazy init.
 */
export const OPENING_KNOWLEDGE_ENTRIES: readonly OpeningKnowledgeEntry[] = [
  ...BASE_OPENING_KNOWLEDGE_ENTRIES.map((entry) => {
    const meta = BASE_OPENING_HIERARCHY_META[entry.id];
    const fallbackLevel: OpeningHierarchyLevel =
      entry.moves.length <= 2 ? 1 : entry.moves.length <= 6 ? 2 : 3;
    return {
      ...entry,
      level: entry.level ?? meta?.level ?? fallbackLevel,
      breadcrumb: entry.breadcrumb ?? meta?.breadcrumb ?? [entry.family],
    };
  }),
  ...EXTENDED_OPENING_SUBVARIATIONS.map((entry) => ({
    ...entry,
    level: entry.level ?? 3,
    breadcrumb: entry.breadcrumb ?? [entry.family, entry.name],
  })),
];

// =========================================================================
// LAZY TRANSPOSITION-PROOF INDEX (Built once by replaying SAN via chess.js)
// =========================================================================

interface OpeningKnowledgeIndex {
  byPositionKey: Map<string, { entry: OpeningKnowledgeEntry; plyDepth: number }>;
  prefixPositionKeys: Set<string>;
}

let cachedIndex: OpeningKnowledgeIndex | null = null;

function ensureOpeningKnowledgeIndex(): OpeningKnowledgeIndex {
  if (cachedIndex) return cachedIndex;

  const byPositionKey = new Map<
    string,
    { entry: OpeningKnowledgeEntry; plyDepth: number }
  >();
  const prefixPositionKeys = new Set<string>();

  for (const entry of OPENING_KNOWLEDGE_ENTRIES) {
    const chess = new Chess();
    let valid = true;
    for (let i = 0; i < entry.moves.length; i++) {
      try {
        const res = chess.move(entry.moves[i]);
        if (!res) {
          valid = false;
          break;
        }
        prefixPositionKeys.add(normalizeFenToPositionKey(chess.fen()));
      } catch {
        valid = false;
        break;
      }
    }
    if (valid) {
      const finalKey = normalizeFenToPositionKey(chess.fen());
      const existing = byPositionKey.get(finalKey);
      // Prefer the more specific (higher level / deeper) entry if two lines share a terminal position
      const entryLevel = entry.level ?? 1;
      const existingLevel = existing?.entry.level ?? 0;
      if (
        !existing ||
        entryLevel > existingLevel ||
        (entryLevel === existingLevel && entry.moves.length >= existing.plyDepth)
      ) {
        byPositionKey.set(finalKey, { entry, plyDepth: entry.moves.length });
      }
    }
  }

  cachedIndex = { byPositionKey, prefixPositionKeys };
  return cachedIndex;
}

/**
 * Registers additional normalized position keys (e.g. from the ECO theory book)
 * into the shared position-prefix set for transposition-proof Book detection.
 */
let ecoBookPositionsIndexed = false;

export function registerEcoLinesIntoPositionPrefix(
  sanLines: readonly string[]
): void {
  if (ecoBookPositionsIndexed) return;
  ecoBookPositionsIndexed = true;

  const index = ensureOpeningKnowledgeIndex();
  for (const line of sanLines) {
    const tokens = line.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const chess = new Chess();
    // Cap at ply 14 for fast lazy init & strict opening boundary
    const limit = Math.min(tokens.length, 14);
    for (let i = 0; i < limit; i++) {
      try {
        const res = chess.move(tokens[i]);
        if (!res) break;
        index.prefixPositionKeys.add(normalizeFenToPositionKey(chess.fen()));
      } catch {
        break;
      }
    }
  }
}

/**
 * Returns true if the normalized board position (`piecePlacement + activeColor + castling`)
 * exists anywhere in the curated opening knowledge prefix tree (transposition-proof).
 */
export function isPositionInOpeningPrefix(fen: string): boolean {
  if (!fen) return false;
  const index = ensureOpeningKnowledgeIndex();
  return index.prefixPositionKeys.has(normalizeFenToPositionKey(fen));
}

/**
 * Transposition-proof exact lookup of a curated Opening Knowledge entry by FEN.
 */
export function lookupOpeningKnowledgeByFen(
  fen: string
): ResolvedOpeningKnowledge | null {
  if (!fen) return null;
  const index = ensureOpeningKnowledgeIndex();
  const hit = index.byPositionKey.get(normalizeFenToPositionKey(fen));
  if (!hit) return null;
  const { entry, plyDepth } = hit;
  const level: OpeningHierarchyLevel = entry.level ?? (plyDepth <= 2 ? 1 : plyDepth <= 6 ? 2 : 3);
  const breadcrumb: readonly BilingualText[] =
    entry.breadcrumb && entry.breadcrumb.length > 0 ? entry.breadcrumb : [entry.family];
  return {
    entryId: entry.id,
    level,
    breadcrumb,
    family: entry.family,
    name: entry.name,
    style: entry.style,
    moveIdea: entry.moveIdea,
    planWhite: entry.planWhite,
    planBlack: entry.planBlack,
    isEcoFallback: false,
    plyDepth,
  };
}

/**
 * Scans backward across a game's `fenAfter` history up to `upToPly` (1-indexed)
 * to identify the deepest recognized curated opening/sub-variation reached so far.
 */
export function findDeepestKnownOpeningUpToPly(
  fensAfter: readonly string[],
  upToPly: number
): { match: ResolvedOpeningKnowledge; matchedPly: number } | null {
  const maxIdx = Math.min(fensAfter.length, upToPly) - 1;
  for (let i = maxIdx; i >= 0; i--) {
    const hit = lookupOpeningKnowledgeByFen(fensAfter[i]);
    if (hit) {
      return { match: hit, matchedPly: i + 1 };
    }
  }
  return null;
}

// =========================================================================
// SMART ECO FALLBACK FOR RARE SUB-VARIATIONS
// =========================================================================

interface EcoFamilySpec {
  pattern: RegExp;
  family: BilingualText;
  defaultStyle: OpeningStyleTag;
  planWhite: BilingualText;
  planBlack: BilingualText;
}

const ECO_FAMILY_CATALOG: readonly EcoFamilySpec[] = [
  {
    pattern: /sicilian/i,
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    defaultStyle: 'sharp_attack',
    planWhite: {
      ar: 'استغلال المساحة المركزية وتوجيه الضغط نحو جناح الملك ومربع d5.',
      en: 'Use central space to press toward the kingside and fight for d5.',
    },
    planBlack: {
      ar: 'استثمار عمود c نصف المفتوح والهجوم المضاد على جناح الوزير والوسط.',
      en: 'Leverage the semi-open c-file for queenside counterplay and central breaks.',
    },
  },
  {
    pattern: /queen'?s\s+gambit\s+declined|\bqgd\b/i,
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'الضغط المنهجي على الوسط وتقييد فيل c8 مع تحضير هجوم الأقلية أو e4.',
      en: 'Maintain central pressure, restrict the c8 bishop, and prepare a minority attack or e4.',
    },
    planBlack: {
      ar: 'الحفاظ على صلابة d5 وإتمام النشر ثم تحرير الموقف بنقلة c5 أو e5.',
      en: 'Keep d5 rock-solid, complete development, and free your game with c5 or e5.',
    },
  },
  {
    pattern: /queen'?s\s+gambit\s+accepted|\bqga\b/i,
    family: { ar: 'غامبيت الوزير المقبول', en: "Queen's Gambit Accepted" },
    defaultStyle: 'tactical_open',
    planWhite: {
      ar: 'استعادة البيدق والسيطرة على الوسط بقطع نشطة ومساحة مريحة.',
      en: 'Recapture smoothly and capitalize on central space and active piece play.',
    },
    planBlack: {
      ar: 'التطور السريع وضرب مركز الأبيض بنقلة c5 لتوليد لعب مضاد حيوي.',
      en: 'Develop rapidly and counterstrike White’s center with a timely c5 break.',
    },
  },
  {
    pattern: /queen'?s\s+gambit/i,
    family: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'مواصلة الضغط على مربع d5 والسيطرة على الوسط وعمود c.',
      en: 'Maintain pressure on d5 while fighting for central space and the c-file.',
    },
    planBlack: {
      ar: 'تدعيم الوسط وتحضير ضربة التحرير c5 في التوقيت الأنسب.',
      en: 'Solidify the center and prepare a well-timed c5 freeing break.',
    },
  },
  {
    pattern: /semi-?slav/i,
    family: { ar: 'الدفاع شبه السلافي', en: 'Semi-Slav Defense' },
    defaultStyle: 'sharp_attack',
    planWhite: {
      ar: 'اختبار مثلث البيادق الأسود بالضغط المركزي والانتشار النشيط.',
      en: 'Challenge Black’s pawn triangle with energetic development and central pressure.',
    },
    planBlack: {
      ar: 'التوسع بـ dxc4 وb5 لتحرير فيل c8 وإشعال اللعب المضاد.',
      en: 'Expand with dxc4 and b5 to liberate the c8 bishop and ignite counterplay.',
    },
  },
  {
    pattern: /\bslav\b/i,
    family: { ar: 'الدفاع السلافي', en: 'Slav Defense' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'السيطرة على المساحة المركزية ومنع انتشار فيل c8 بسهولة.',
      en: 'Claim central space and challenge Black’s light-squared bishop.',
    },
    planBlack: {
      ar: 'إخراج فيل c8 بنشاط والحفاظ على صلابة d5 مع تصفية التوتر في التوقيت المناسب.',
      en: 'Activate the c8 bishop smoothly while preserving a resilient central structure.',
    },
  },
  {
    pattern: /caro-?kann/i,
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'استثمار المساحة والانتشار السريع للضغط قبل اكتمال تحرر الأسود.',
      en: 'Leverage space and faster development to press before Black fully equalizes.',
    },
    planBlack: {
      ar: 'تفعيل فيل المربعات الفاتحة ثم ضرب الوسط بـ c5 نحو نهاية متماسكة.',
      en: 'Develop the light-squared bishop actively and strike with c5 toward a solid endgame.',
    },
  },
  {
    pattern: /french/i,
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    defaultStyle: 'closed_maneuver',
    planWhite: {
      ar: 'الحفاظ على ميزة المساحة في الوسط ومهاجمة جناح الملك.',
      en: 'Maintain your central space advantage and build kingside attacking chances.',
    },
    planBlack: {
      ar: 'تقويض سلسلة البيادق بـ c5 وf6 لتوليد لعب مضاد نشط.',
      en: 'Undermine White’s pawn chain with c5 and f6 for vigorous counterplay.',
    },
  },
  {
    pattern: /ruy\s+lopez|spanish/i,
    family: { ar: 'الافتتاح الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'البناء المنهجي بـ c3 وd4 ومناورة القطع لزيادة الضغط على جناح الملك.',
      en: 'Build methodically with c3 and d4 while maneuvering pieces toward the kingside.',
    },
    planBlack: {
      ar: 'الحفاظ على تماسك e5 وإيجاد لعب مضاد نشط على جناح الوزير والوسط.',
      en: 'Keep e5 fortified and generate active counterplay on the queenside and center.',
    },
  },
  {
    pattern: /italian|giuoco|two\s+knights|evans/i,
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    defaultStyle: 'tactical_open',
    planWhite: {
      ar: 'استغلال القطر a2-g8 وبناء الوسط بـ c3 وd4 للضغط على جناح الملك.',
      en: 'Use the a2-g8 diagonal and a c3-d4 central buildup to pressure Black’s kingside.',
    },
    planBlack: {
      ar: 'إكمال النشر والتبييت سريعاً وموازنة الوسط بضربة d5 في التوقيت المناسب.',
      en: 'Complete development swiftly and contest the center with a well-timed d5 break.',
    },
  },
  {
    pattern: /king'?s\s+indian/i,
    family: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
    defaultStyle: 'sharp_attack',
    planWhite: {
      ar: 'فرض التفوق المساحي والتقدم الحاسم على جناح الوزير عبر c5.',
      en: 'Use your central space to crash through on the queenside with c5.',
    },
    planBlack: {
      ar: 'تفجير الوسط بـ e5 وتنظيم هجوم كاسح على جناح الملك عبر f5.',
      en: 'Strike with e5 and launch an all-out kingside assault backed by f5.',
    },
  },
  {
    pattern: /nimzo-?indian/i,
    family: { ar: 'الدفاع النيمزو-هندي', en: 'Nimzo-Indian Defense' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'استغلال زوج الفيلة وبناء وسط قوي عبر e4.',
      en: 'Capitalize on the bishop pair and prepare an ambitious e4 central push.',
    },
    planBlack: {
      ar: 'السيطرة على المربعات السوداء ومربع e4 والضغط على بيادق جناح الوزير.',
      en: 'Control dark squares and e4 while targeting White’s queenside pawn structure.',
    },
  },
  {
    pattern: /queen'?s\s+indian/i,
    family: { ar: 'الدفاع الهندي للوزير', en: "Queen's Indian Defense" },
    defaultStyle: 'hypermodern',
    planWhite: {
      ar: 'منافسة القطر الطويل بـ g3 وBg2 والبحث عن تفوق مساحي في الوسط.',
      en: 'Contest the long diagonal with g3/Bg2 and play for central space.',
    },
    planBlack: {
      ar: 'إحكام القبضة على مربع e4 بفيل b7 والانقضاض بـ d5 أو c5.',
      en: 'Control e4 with the b7 bishop and strike flexibly with d5 or c5.',
    },
  },
  {
    pattern: /gr[uü]nfeld/i,
    family: { ar: 'دفاع غرونفيلد', en: 'Grünfeld Defense' },
    defaultStyle: 'hypermodern',
    planWhite: {
      ar: 'تثبيت الوسط العريض ودفع البيادق المركزية للأمام بانسجام.',
      en: 'Fortify the broad pawn center and advance it harmoniously.',
    },
    planBlack: {
      ar: 'قصف مربع d4 بفيل g7 وضربة c5 واستثمار أغلبية جناح الوزير.',
      en: 'Target d4 with Bg7 and c5 while banking on your queenside majority.',
    },
  },
  {
    pattern: /benoni|benko/i,
    family: { ar: 'الدفاع البينوني', en: 'Benoni Defense' },
    defaultStyle: 'sharp_attack',
    planWhite: {
      ar: 'السيطرة على الوسط وتحضير ضربة e5 الحاسمة ضد بنية الأسود.',
      en: 'Control central space and prepare a decisive e5 breakthrough.',
    },
    planBlack: {
      ar: 'تنشيط أغلبية جناح الوزير بـ b5 والضغط البعيد بفيل g7.',
      en: 'Activate your queenside majority with b5 backed by the g7 bishop.',
    },
  },
  {
    pattern: /london/i,
    family: { ar: 'نظام لندن', en: 'London System' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'بناء هرم صلب، احتلال مربع e5، وتصعيد الضغط تدريجياً على جناح الملك.',
      en: 'Maintain a sturdy central pyramid, anchor e5, and build steady kingside pressure.',
    },
    planBlack: {
      ar: 'ضرب المركز مبكراً بـ c5 والضغط على جناح الوزير لتفكيك تشكيلة الأبيض.',
      en: 'Challenge the pyramid promptly with c5 and active queenside pressure.',
    },
  },
  {
    pattern: /catalan/i,
    family: { ar: 'الافتتاح الكتالوني', en: 'Catalan Opening' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'تفعيل فيل القطر الطويل g2 والضغط المستمر على جناح الوزير الأسود.',
      en: 'Unleash the g2 bishop down the long diagonal to squeeze Black’s queenside.',
    },
    planBlack: {
      ar: 'تحرير فيل c8 وضرب الوسط بـ c5 لتخفيف ضغط القطر الطويل.',
      en: 'Liberate the c8 bishop and push c5 to blunt White’s long-diagonal pressure.',
    },
  },
  {
    pattern: /english/i,
    family: { ar: 'الافتتاح الإنجليزي', en: 'English Opening' },
    defaultStyle: 'closed_maneuver',
    planWhite: {
      ar: 'السيطرة على القطر الطويل ومربع d5 وبناء مبادرة على جناح الوزير.',
      en: 'Dominate the long diagonal and d5 while expanding on the queenside.',
    },
    planBlack: {
      ar: 'منافسة الوسط بفاعلية والبحث عن لعب مضاد بالقطع على الأجنحة.',
      en: 'Contest central squares actively and generate dynamic piece counterplay.',
    },
  },
  {
    pattern: /r[eé]ti/i,
    family: { ar: 'افتتاح ريتي', en: 'Réti Opening' },
    defaultStyle: 'hypermodern',
    planWhite: {
      ar: 'توجيه ضغط مرن من القطر الطويل وتقويض مركز الأسود في اللحظة المثلى.',
      en: 'Apply flexible long-diagonal pressure and undermine Black’s center at the right moment.',
    },
    planBlack: {
      ar: 'تثبيت الوسط وتنسيق القطع بسلاسة دون الوقوع في تمدد زائد.',
      en: 'Stabilize the center and coordinate pieces smoothly without overextending.',
    },
  },
  {
    pattern: /scotch/i,
    family: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
    defaultStyle: 'tactical_open',
    planWhite: {
      ar: 'استغلال الخطوط المفتوحة والنشاط السريع للقطع في الوسط.',
      en: 'Exploit open central lines and rapid piece activity.',
    },
    planBlack: {
      ar: 'الرد النشط على بيدق e4 وإتمام النشر والتبييت سريعاً.',
      en: 'Pressure e4 actively and complete castling without delay.',
    },
  },
  {
    pattern: /vienna/i,
    family: { ar: 'افتتاح فيينا', en: 'Vienna Game' },
    defaultStyle: 'tactical_open',
    planWhite: {
      ar: 'دمج السيطرة على الوسط بخيار هجوم f4 على جناح الملك.',
      en: 'Combine central control with an ambitious f4 kingside strike.',
    },
    planBlack: {
      ar: 'التصدي للضغط عبر d5 في الوسط وتطوير القطع بنشاط.',
      en: 'Meet White’s flank ambitions with a sharp central d5 strike.',
    },
  },
  {
    pattern: /king'?s\s+gambit/i,
    family: { ar: 'غامبيت الملك', en: "King's Gambit" },
    defaultStyle: 'gambit',
    planWhite: {
      ar: 'فتح عمود f والانقضاض السريع على ملك الأسود والوسط.',
      en: 'Seize the open f-file and launch a rapid kingside assault.',
    },
    planBlack: {
      ar: 'الرد المضاد بـ d5 واستغلال ضعف جناح ملك الأبيض.',
      en: 'Counterattack with d5 and exploit the exposure around White’s king.',
    },
  },
  {
    pattern: /petrov|petroff|russian/i,
    family: { ar: 'دفاع بتروف', en: "Petrov's Defense" },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'البحث عن مبادرة عملية واختلال نشط لكسر التماثل.',
      en: 'Seek practical initiative and asymmetry to test Black’s solidity.',
    },
    planBlack: {
      ar: 'الحفاظ على بنية نظيفة ومتوازنة مع نشر سلس لكل القطع.',
      en: 'Maintain a clean, balanced structure with smooth piece coordination.',
    },
  },
  {
    pattern: /scandinavian/i,
    family: { ar: 'الدفاع الإسكندنافي', en: 'Scandinavian Defense' },
    defaultStyle: 'tactical_open',
    planWhite: {
      ar: 'كسب الأزمنة والانتشار السريع للضغط على موقع الأسود.',
      en: 'Leverage rapid development and space to press Black early.',
    },
    planBlack: {
      ar: 'بناء هيكل صلب بـ c6 وe6 بعد تأمين الوزير والملك.',
      en: 'Tuck the queen safely and fortify behind a sturdy c6-e6 structure.',
    },
  },
  {
    pattern: /pirc|modern/i,
    family: { ar: 'دفاع بيرك / الحديث', en: 'Pirc / Modern Defense' },
    defaultStyle: 'hypermodern',
    planWhite: {
      ar: 'استثمار التفوق المركزي والضغط الهجومي على جناح الملك.',
      en: 'Use central space to organize a strong kingside attack.',
    },
    planBlack: {
      ar: 'تقويض الوسط عبر e5 أو c5 بدعم فيل القطر الطويل g7.',
      en: 'Undermine the center with e5 or c5 backed by the g7 bishop.',
    },
  },
  {
    pattern: /dutch/i,
    family: { ar: 'الدفاع الهولندي', en: 'Dutch Defense' },
    defaultStyle: 'sharp_attack',
    planWhite: {
      ar: 'الفيانشيتو بـ Bg2 واستغلال المربعات الفاتحة بضربة e4.',
      en: 'Fianchetto on g2 and exploit light-square gaps with e4.',
    },
    planBlack: {
      ar: 'السيطرة على e4 وبناء هجوم مباشر على جناح الملك.',
      en: 'Clamp down on e4 and build direct kingside attacking chances.',
    },
  },
  {
    pattern: /philidor/i,
    family: { ar: 'دفاع فيليدور', en: 'Philidor Defense' },
    defaultStyle: 'solid_positional',
    planWhite: {
      ar: 'استغلال تفوق المساحة وفتح الوسط بـ d4 للضغط على قطع الأسود المقيّدة.',
      en: 'Exploit extra space and open lines with d4 against Black’s compact camp.',
    },
    planBlack: {
      ar: 'الاحتفاظ بمرونة البنية والبحث عن ضربات تحريرية بـ f5 أو c6-d5.',
      en: 'Stay resilient and prepare active counterbreaks with f5 or d5.',
    },
  },
  {
    pattern: /alekhine/i,
    family: { ar: 'دفاع أليخين', en: "Alekhine's Defense" },
    defaultStyle: 'hypermodern',
    planWhite: {
      ar: 'دعم البيادق المركزية المتقدمة بصلابة ومنع تفكيكها.',
      en: 'Reinforce the advanced central pawns cleanly so they remain an asset.',
    },
    planBlack: {
      ar: 'قصف المركز المتقدم بـ d6 وc5 وتفعيل القطع الخفيفة.',
      en: 'Strike White’s advanced center relentlessly with d6 and c5.',
    },
  },
];

const GENERIC_ECO_NAMES = new Set([
  '',
  'standard opening',
  'unknown',
  'unknown opening',
  'افتتاحية غير مصنفة',
  'افتتاحية pgn',
]);

/**
 * Smart ECO Fallback:
 * Parses rare ECO sub-variation names (e.g., "Queen's Gambit Declined: Harrwitz Attack",
 * "Sicilian Defense: Traditional Line") by extracting the parent family and analyzing
 * strategic keywords (`Gambit`, `Attack`, `Exchange`, `Closed`, `Advance`, `Classical`,
 * `Countergambit`, `Deferred`, `Fianchetto`) to infer an accurate style tag and guidance.
 */
export function inferOpeningFromEcoName(
  ecoName?: string,
  plyDepth: number = 6
): ResolvedOpeningKnowledge | null {
  const cleaned = (ecoName || '').trim();
  if (!cleaned || GENERIC_ECO_NAMES.has(cleaned.toLowerCase())) {
    return null;
  }

  const matchedFamily = ECO_FAMILY_CATALOG.find((spec) => spec.pattern.test(cleaned));
  const colonIdx = cleaned.indexOf(':');
  const rawSubVariation =
    colonIdx !== -1 ? cleaned.slice(colonIdx + 1).trim() : '';

  // Keyword-based dynamic style inference: prioritize the sub-variation suffix first
  // so e.g. "Queen's Gambit Declined: Harrwitz Attack" matches "Attack" instead of "Gambit".
  let style: OpeningStyleTag = matchedFamily?.defaultStyle ?? 'solid_positional';
  let styleIdeaAr =
    'تفريع نظري متماسك يوازن بين سلامة البنية وبناء الضغط التدريجي.';
  let styleIdeaEn =
    'A structured theoretical line balancing structural soundness with steady positional pressure.';

  const matchStyleKeywords = (
    text: string,
    allowGenericGambit: boolean
  ): { style: OpeningStyleTag; ar: string; en: string } | null => {
    if (!text) return null;
    const gambitRe = allowGenericGambit ? /countergambit|gambit/i : /countergambit/i;
    if (gambitRe.test(text)) {
      return {
        style: 'gambit',
        ar: 'تفريع غامبيت جريء يضحّي بالمادة مؤقتاً لانتزاع المبادرة وفتح خطوط هجومية سريعة.',
        en: 'An ambitious gambit sideline trading material for rapid initiative and open attacking lines.',
      };
    }
    if (/attack|yugoslav|keres|fried\s+liver|marshall|sharp/i.test(text)) {
      return {
        style: 'sharp_attack',
        ar: 'تفريع هجومي نشط يسعى لإشعال المبادرة والضغط المباشر على نقاط الضعف وموقع الملك.',
        en: 'An aggressive attacking variation pushing for early initiative and direct pressure on the king.',
      };
    }
    if (/fianchetto|hypermodern|accelerated/i.test(text)) {
      return {
        style: 'hypermodern',
        ar: 'تفريع فائق الحداثة يعتمد على الفيانشيتو والسيطرة غير المباشرة على الوسط من الأقطار الطويلة.',
        en: 'A hypermodern variation leveraging fianchetto geometry to pressure the center from long diagonals.',
      };
    }
    if (/closed|deferred|delayed|traditional|steinitz/i.test(text)) {
      return {
        style: 'closed_maneuver',
        ar: 'تفريع مغلق وعميق يؤجل الصدام المباشر لصالح معركة مناورات وتنسيق طويل النفس للقطع.',
        en: 'A strategic, closed variation postponing direct clashes in favor of patient maneuvering and piece coordination.',
      };
    }
    if (/advance|open/i.test(text)) {
      return {
        style: 'tactical_open',
        ar: 'تفريع ديناميكي مفتوح يوسّع المساحة في الوسط ويفتح المجال لنشاط سريع وتكتيكات حيوية.',
        en: 'An energetic, open line claiming central space and encouraging lively piece play.',
      };
    }
    if (/exchange|classical|orthodox|declined/i.test(text)) {
      return {
        style: 'solid_positional',
        ar: 'تفريع كلاسيكي متين يركّز على وضوح هيكل البيادق وبناء ضغط موضعي منضبط.',
        en: 'A classical, solid variation emphasizing clear pawn structure and disciplined positional play.',
      };
    }
    return null;
  };

  const isQueensGambitParent = /queen'?s\s+gambit/i.test(
    colonIdx !== -1 ? cleaned.slice(0, colonIdx) : cleaned
  );
  const subKeywordMatch = matchStyleKeywords(rawSubVariation, true);
  const fullKeywordMatch =
    subKeywordMatch ?? matchStyleKeywords(cleaned, !isQueensGambitParent);

  if (fullKeywordMatch) {
    style = fullKeywordMatch.style;
    styleIdeaAr = fullKeywordMatch.ar;
    styleIdeaEn = fullKeywordMatch.en;
  }

  const family: BilingualText = matchedFamily
    ? matchedFamily.family
    : {
        ar: colonIdx !== -1 ? cleaned.slice(0, colonIdx).trim() : cleaned,
        en: colonIdx !== -1 ? cleaned.slice(0, colonIdx).trim() : cleaned,
      };

  const displayNameAr = rawSubVariation
    ? `${family.ar} — ${rawSubVariation}`
    : family.ar;
  const displayNameEn = cleaned;

  const moveIdea: BilingualText = {
    ar: rawSubVariation
      ? `${displayNameAr}: ${styleIdeaAr}`
      : `${family.ar}: ${styleIdeaAr}`,
    en: rawSubVariation
      ? `${displayNameEn}: ${styleIdeaEn}`
      : `${displayNameEn}: ${styleIdeaEn}`,
  };

  const subSegments = rawSubVariation
    ? rawSubVariation
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const ecoLevel: OpeningHierarchyLevel =
    subSegments.length >= 2 ? 3 : subSegments.length === 1 ? 2 : 1;
  const ecoBreadcrumb: BilingualText[] = [family];
  for (const seg of subSegments.slice(0, 2)) {
    ecoBreadcrumb.push({ ar: seg, en: seg });
  }

  return {
    entryId: `eco_fallback_${cleaned.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    level: ecoLevel,
    breadcrumb: ecoBreadcrumb,
    family,
    name: { ar: displayNameAr, en: displayNameEn },
    style,
    moveIdea,
    planWhite: matchedFamily?.planWhite ?? {
      ar: 'تطوير القطع بانسجام والقتال على المربعات المركزية والمبادرة.',
      en: 'Develop harmoniously and fight for central control and the initiative.',
    },
    planBlack: matchedFamily?.planBlack ?? {
      ar: 'إتمام النشر والتبييت بصلابة والبحث عن ضربة مضادة نشطة في الوسط.',
      en: 'Complete development safely and look for an active central counterbreak.',
    },
    isEcoFallback: true,
    plyDepth,
  };
}

/**
 * Formats an opening breadcrumb cleanly for RTL Arabic (`←`) or LTR English (`›`).
 */
export function formatOpeningBreadcrumb(
  breadcrumb: readonly BilingualText[],
  language: AppLanguage
): string {
  const sep = language === 'ar' ? ' ← ' : ' › ';
  return breadcrumb.map((step) => step[language]).join(sep);
}

export interface ProgressiveOpeningTransition {
  ply: number;
  opening: ResolvedOpeningKnowledge;
  source: 'curated' | 'lichess_db' | 'eco_auto';
  previousEntryId: string | null;
  previousLevel: OpeningHierarchyLevel | 0;
}

export interface ProgressiveOpeningMoveInput {
  ply: number;
  fenAfter: string;
  fenBefore?: string;
  san?: string;
  uci?: string;
  classification?: string;
  isTheory?: boolean;
}

function getBreadcrumbSignature(resolved: ResolvedOpeningKnowledge): string {
  return resolved.breadcrumb
    .map((b) => b.en.trim().toLowerCase())
    .join('>');
}

function isEcoSubVariationAlreadyCovered(
  ecoName: string,
  announcedCurated: readonly ResolvedOpeningKnowledge[]
): boolean {
  const colonIdx = ecoName.indexOf(':');
  if (colonIdx === -1) return true;
  const rawSub = ecoName.slice(colonIdx + 1).trim();
  if (!rawSub) return true;

  // Extract meaningful tokens from the ECO sub-variation name (ignoring generic words)
  const STOP_WORDS = new Set([
    'variation',
    'defense',
    'defence',
    'system',
    'opening',
    'attack',
    'line',
    'main',
    'declined',
    'accepted',
    'game',
    'gambit',
    'the',
    'and',
    'of',
  ]);
  const ecoTokens = rawSub
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  // If the sub-name is purely generic like "Main Line" and we already announced a Level 3 curated branch, consider covered
  if (ecoTokens.length === 0) {
    return announcedCurated.some((m) => m.level >= 3);
  }

  for (const m of announcedCurated) {
    const hay = `${m.name.en} ${m.breadcrumb.map((b) => b.en).join(' ')}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ');
    const matchedCount = ecoTokens.filter((t) => hay.includes(t)).length;
    if (matchedCount >= ecoTokens.length || (ecoTokens.length >= 2 && matchedCount >= ecoTokens.length - 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Progressive 3-Level Opening Branch Timeline (plies 1..24):
 * Walks plies once per game, resolving BOTH:
 *  1) Curated transposition-proof 129 opening entries (rich hand-crafted Arabic & English prose), AND
 *  2) All ~3,500+ official Lichess Chess Openings via the fast Move-Sequence Prefix Trie
 *     interpreted dynamically via `interpretLichessOpeningEntry`.
 *
 * Also retains the Deepest-Prefix ECO Auto-Announcement safety net for offline first-runs.
 */
export function buildProgressiveOpeningTimeline(params: {
  moves: readonly ProgressiveOpeningMoveInput[];
  openingName?: string;
  gameId?: string;
  maxPly?: number;
}): Map<number, ProgressiveOpeningTransition> {
  const { moves, openingName, gameId, maxPly = 24 } = params;
  const timeline = new Map<number, ProgressiveOpeningTransition>();
  if (!moves || moves.length === 0) return timeline;

  const limit = Math.min(moves.length, maxPly);
  const lichessTrie = getLichessOpeningsTrie();
  let lastAnnounced: ResolvedOpeningKnowledge | null = null;
  let deepestMatchedPly = 0;
  let lastBookPly = 0;
  let stillInBook = true;
  const announcedList: ResolvedOpeningKnowledge[] = [];
  const sanPrefix: string[] = [];

  for (let i = 0; i < limit; i++) {
    const m = moves[i];
    const ply = m.ply || i + 1;
    const hasSan = Boolean(m.san);
    if (hasSan) {
      sanPrefix.push(m.san!);
    }

    // Track continuous book prefix depth across curated + Lichess 3,500+ prefix trie
    if (stillInBook) {
      const inBookHere =
        m.classification === 'Book' ||
        Boolean(m.isTheory) ||
        isPositionInOpeningPrefix(m.fenAfter) ||
        (hasSan && sanPrefix.length === i + 1 && lichessTrie.isPrefixInTree(sanPrefix));
      if (inBookHere) {
        lastBookPly = ply;
      } else {
        stillInBook = false;
      }
    }

    const curatedHit = lookupOpeningKnowledgeByFen(m.fenAfter);
    const lichessMatch =
      hasSan && sanPrefix.length === i + 1
        ? lichessTrie.lookupExactAtMoves(sanPrefix)
        : null;

    let hit: ResolvedOpeningKnowledge | null = null;
    let source: 'curated' | 'lichess_db' = 'curated';

    if (curatedHit) {
      // Curated entries have hand-crafted prose & breadcrumbs; enrich with official ECO code from Lichess DB
      hit = lichessMatch ? { ...curatedHit, eco: lichessMatch.eco } : curatedHit;
      source = 'curated';
    } else if (lichessMatch) {
      hit = interpretLichessOpeningEntry({
        match: lichessMatch,
        fenBefore: m.fenBefore,
        fenAfter: m.fenAfter,
        san: m.san,
        uci: m.uci,
        gameId,
      });
      source = 'lichess_db';
    }

    if (!hit) continue;

    deepestMatchedPly = ply;
    const isBlunderOrMistake =
      m.classification === 'Blunder' || m.classification === 'Mistake';
    if (isBlunderOrMistake) continue;

    // Avoid re-announcing the same parent family on a deeper ply, while still announcing
    // distinct Level 1 opening families/gambits (e.g. Englund Gambit after 1.d4, Latvian Gambit after 1.e4 e5)
    const isSameFamilyLevel1Repeat =
      source === 'lichess_db' &&
      hit.level === 1 &&
      lastAnnounced !== null &&
      lastAnnounced.level === 1 &&
      hit.family.en.trim().toLowerCase() === lastAnnounced.family.en.trim().toLowerCase();

    const isDeeperOrDistinctBranch =
      !lastAnnounced ||
      hit.level > lastAnnounced.level ||
      (hit.level === lastAnnounced.level &&
        hit.entryId !== lastAnnounced.entryId &&
        getBreadcrumbSignature(hit) !== getBreadcrumbSignature(lastAnnounced) &&
        !isSameFamilyLevel1Repeat);

    if (isDeeperOrDistinctBranch) {
      timeline.set(ply, {
        ply,
        opening: hit,
        source,
        previousEntryId: lastAnnounced?.entryId ?? null,
        previousLevel: lastAnnounced?.level ?? 0,
      });
      lastAnnounced = hit;
      announcedList.push(hit);
    }
  }

  // Deepest-Prefix ECO Auto-Announcement Safety Net (for rare internal ECO lines / offline first-run)
  const cleanedEco = (openingName || '').trim();
  if (
    cleanedEco &&
    cleanedEco.includes(':') &&
    !isEcoSubVariationAlreadyCovered(cleanedEco, announcedList)
  ) {
    let targetEcoPly = 0;
    const cappedBookPly = Math.min(lastBookPly, 14);
    if (cappedBookPly > deepestMatchedPly && cappedBookPly >= 4) {
      targetEcoPly = cappedBookPly;
    } else if (deepestMatchedPly >= 2 && deepestMatchedPly + 1 <= Math.min(limit, 12)) {
      const candidatePly =
        lastAnnounced && lastAnnounced.level === 1
          ? Math.min(deepestMatchedPly + 2, limit)
          : deepestMatchedPly + 1;
      const candMove = moves[candidatePly - 1];
      if (
        candMove &&
        candMove.classification !== 'Blunder' &&
        candMove.classification !== 'Mistake' &&
        !timeline.has(candidatePly)
      ) {
        targetEcoPly = candidatePly;
      }
    }

    if (targetEcoPly > 0 && !timeline.has(targetEcoPly)) {
      const targetMove = moves[targetEcoPly - 1];
      if (
        targetMove &&
        targetMove.classification !== 'Blunder' &&
        targetMove.classification !== 'Mistake'
      ) {
        const ecoInferred = inferOpeningFromEcoName(cleanedEco, targetEcoPly);
        if (ecoInferred) {
          const minLevel: OpeningHierarchyLevel = lastAnnounced
            ? (Math.min(3, Math.max(2, lastAnnounced.level + 1)) as OpeningHierarchyLevel)
            : ecoInferred.level;
          const promotedEco: ResolvedOpeningKnowledge = {
            ...ecoInferred,
            level: Math.max(ecoInferred.level, minLevel) as OpeningHierarchyLevel,
          };
          timeline.set(targetEcoPly, {
            ply: targetEcoPly,
            opening: promotedEco,
            source: 'eco_auto',
            previousEntryId: lastAnnounced?.entryId ?? null,
            previousLevel: lastAnnounced?.level ?? 0,
          });
        }
      }
    }
  }

  return timeline;
}

/**
 * Helper to localize an opening style tag cleanly.
 */
export function getOpeningStyleLabel(
  style: OpeningStyleTag,
  language: AppLanguage
): string {
  return OPENING_STYLE_LABELS[style][language];
}

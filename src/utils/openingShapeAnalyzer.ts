import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { AppLanguage } from '../types/chess';
import {
  BilingualText,
  lookupOpeningKnowledgeByFen,
  normalizeFenToPositionKey,
  ResolvedOpeningKnowledge,
} from './openingKnowledge';
import {
  getLichessOpeningsTrie,
  lookupOfflineEcoOpening,
} from './lichessOpeningsDb';
import { interpretLichessOpeningEntry } from './dynamicOpeningInterpreter';

// =========================================================================
// PUBLIC TYPES
// =========================================================================

export interface OpeningShapeProfile {
  canonicalId: string;
  eco?: string;
  name: string;
  familyName: string;
  /** Line 1: Concise general idea of the opening/structure (1 short sentence). */
  idea: string;
  /** Line 2: White's core asset vs. Black's core asset (1 short sentence). */
  trumps: string;
  /** True when the user in What-If Mode switched/transposed outside the course's native opening family. */
  isTransposed: boolean;
  source:
    | 'sicilian_curated'
    | 'knowledge_curated'
    | 'lichess_db'
    | 'course_default';
}

export type BoardShapeBadgeCategory = 'center' | 'pawns' | 'pieces' | 'king';

export interface BoardShapeBadge {
  id: string;
  category: BoardShapeBadgeCategory;
  label: string;
}

export interface OpeningAndShapeAnalysis {
  opening: OpeningShapeProfile;
  shapeBadges: BoardShapeBadge[];
}

export interface ResolveOpeningProfileParams {
  courseId: string;
  courseTitle?: BilingualText;
  courseEco?: string;
  /** Optional home canonical ID or opening family name for custom adopted courses */
  courseCanonicalId?: string;
  fenHistory: readonly string[];
  sanHistory: readonly string[];
  currentFen: string;
  isWhatIfMode: boolean;
  language: AppLanguage;
}

// =========================================================================
// LAYER 1: CURATED TRANSPOSITION-PROOF SICILIAN & ANTI-SICILIAN PROFILES
// =========================================================================

interface CuratedShapeSpec {
  canonicalId: string;
  eco: string;
  specificity: number;
  name: BilingualText;
  familyName: BilingualText;
  idea: BilingualText;
  trumps: BilingualText;
  /** Legal move sequences whose terminal FENs all index into this profile (transposition-proof). */
  sampleLines: readonly string[];
  /** Optional dynamic ECO refinement based on the live board FEN (e.g., Rossolimo g6 -> B31). */
  refineEco?: (fen: string) => string;
}

const CURATED_OPENING_PROFILES: readonly CuratedShapeSpec[] = [
  {
    canonicalId: 'kings_pawn',
    eco: 'B00',
    specificity: 1,
    name: {
      ar: 'بداية بيدق الملك (1.e4)',
      en: "King's Pawn Opening (1.e4)",
    },
    familyName: {
      ar: 'بداية بيدق الملك',
      en: "King's Pawn Opening",
    },
    idea: {
      ar: 'فتح أقطار الفيل والوزير فوراً مع المطالبة بمساحة مركزية.',
      en: 'Opens diagonals for the queen and bishop immediately while claiming central space.',
    },
    trumps: {
      ar: 'الأبيض يبادر بالانتشار السريع، والأسود يختار بين التماثل أو اللعب المضاد غير المتماثل.',
      en: 'White seizes rapid development; Black chooses between symmetry or asymmetric counterplay.',
    },
    sampleLines: ['e4'],
  },
  {
    canonicalId: 'sicilian_defense',
    eco: 'B20',
    specificity: 2,
    name: {
      ar: 'الدفاع الصقلي',
      en: 'Sicilian Defense',
    },
    familyName: {
      ar: 'الدفاع الصقلي',
      en: 'Sicilian Defense',
    },
    idea: {
      ar: 'رد غير متماثل يكافح مربع d4 من الجناح لتجنب التبسيط المبكر.',
      en: 'Asymmetric flank counter fighting for d4 without allowing early symmetrical simplifications.',
    },
    trumps: {
      ar: 'الأبيض يملك مساحة ومبادرة بجناح الملك، والأسود يراهن على عمود c واللعب المضاد بالوسط.',
      en: 'White gets kingside space and initiative; Black banks on the c-file and central counterplay.',
    },
    sampleLines: ['e4 c5'],
  },
  {
    canonicalId: 'sicilian_closed',
    eco: 'B23',
    specificity: 4,
    name: {
      ar: 'الدفاع الصقلي: الصقلي المغلق',
      en: 'Sicilian Defense: Closed Sicilian',
    },
    familyName: {
      ar: 'الصقلي المغلق',
      en: 'Closed Sicilian',
    },
    idea: {
      ar: 'بناء موضعي هادئ يؤجل فتح الوسط لصالح المناورات وهجوم الجناح.',
      en: 'Patient positional buildup postponing central clashes in favor of wing maneuvers.',
    },
    trumps: {
      ar: 'الأبيض يبني هجوماً تدريجياً بجناح الملك، والأسود يسيطر على d4 ويتوسع بجناح الوزير.',
      en: 'White builds a gradual kingside attack; Black clamps down on d4 and expands on the queenside.',
    },
    sampleLines: [
      'e4 c5 Nc3',
      'e4 c5 Nc3 Nc6',
      'e4 c5 Nc3 d6',
      'e4 c5 Nc3 e6',
      'e4 c5 Nc3 a6',
      'e4 c5 Nc3 g6',
      'e4 c5 Nc3 Nc6 Nf3',
      'e4 c5 Nc3 Nc6 Nf3 e6',
      'e4 c5 Nc3 Nc6 Nf3 d6',
      'e4 c5 Nc3 Nc6 Nf3 g6',
      'e4 c5 Nc3 Nc6 Nge2',
      'e4 c5 Nc3 Nc6 d3',
      'e4 c5 Nc3 d6 Nf3',
      'e4 c5 Nc3 e6 Nf3',
    ],
  },
  {
    canonicalId: 'sicilian_closed_fianchetto',
    eco: 'B24',
    specificity: 5,
    name: {
      ar: 'الصقلي المغلق: تفريعة الفيانشيتو (g3)',
      en: 'Closed Sicilian: Fianchetto Variation (g3)',
    },
    familyName: {
      ar: 'الصقلي المغلق',
      en: 'Closed Sicilian',
    },
    idea: {
      ar: 'صراع استراتيجي حول الأقطار الطويلة ومربع d4 مع تحضير عواصف بيادق متعاكسة.',
      en: 'Strategic duel over the long diagonals and d4 paired with opposite-wing pawn storms.',
    },
    trumps: {
      ar: 'الأبيض يهاجم بـ f4 بدعم فيل g2، والأسود يوازن بفيل g7 القوي والتمدد عبر Rb8 و b5.',
      en: 'White attacks with f4 backed by Bg2; Black counters via the g7 bishop, e5/d4 control, and b5.',
    },
    sampleLines: [
      'e4 c5 Nc3 Nc6 g3',
      'e4 c5 Nc3 Nc6 g3 g6',
      'e4 c5 Nc3 Nc6 g3 g6 Bg2',
      'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7',
      'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3',
      'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
      'e4 c5 Nc3 d6 g3',
      'e4 c5 Nc3 e6 g3',
      'e4 c5 Nc3 g6 g3',
      'e4 c5 g3 Nc6 Bg2 g6 d3 Bg7 Nc3',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasBg2 = chess.get('g2')?.type === 'b' && chess.get('g2')?.color === 'w';
        const hasBg7 = chess.get('g7')?.type === 'b' && chess.get('g7')?.color === 'b';
        const hasBe3 = chess.get('e3')?.type === 'b' && chess.get('e3')?.color === 'w';
        if (hasBg2 && hasBg7 && hasBe3) return 'B26';
        if (hasBg2 && hasBg7) return 'B25';
      } catch {
        // fallback
      }
      return 'B24';
    },
  },
  {
    canonicalId: 'sicilian_grand_prix',
    eco: 'B23',
    specificity: 5,
    name: {
      ar: 'الدفاع الصقلي: هجوم الجائزة الكبرى (Grand Prix)',
      en: 'Sicilian Defense: Grand Prix Attack',
    },
    familyName: {
      ar: 'هجوم الجائزة الكبرى',
      en: 'Grand Prix Attack',
    },
    idea: {
      ar: 'اندفاع هجومي مبكر بنقلة f4 لفتح عمود f والضغط المباشر على جناح الملك.',
      en: 'Early aggressive f4 advance aiming to open lines and target Black’s kingside directly.',
    },
    trumps: {
      ar: 'الأبيض يملك مبادرة هجومية سريعة على الملك، والأسود يضرب الوسط بـ d5 أو يحتل مربع d4.',
      en: 'White gains fast kingside attacking chances; Black strikes the center with d5 or anchors d4.',
    },
    sampleLines: [
      'e4 c5 Nc3 Nc6 f4',
      'e4 c5 Nc3 Nc6 f4 g6',
      'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7',
      'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5',
      'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4',
      'e4 c5 Nc3 d6 f4',
      'e4 c5 Nc3 e6 f4',
      'e4 c5 Nc3 e6 f4 d5',
      'e4 c5 Nc3 e6 f4 d5 Nf3',
      'e4 c5 Nc3 g6 f4',
      'e4 c5 f4',
      'e4 c5 f4 d5',
      'e4 c5 f4 Nc6',
      'e4 c5 f4 Nc6 Nf3',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasNc3 = chess.get('c3')?.type === 'n' && chess.get('c3')?.color === 'w';
        return hasNc3 ? 'B23' : 'B21';
      } catch {
        return 'B23';
      }
    },
  },
  {
    canonicalId: 'sicilian_kings_knight',
    eco: 'B27',
    specificity: 3,
    name: {
      ar: 'الدفاع الصقلي: تفريعة حصان الملك (2.Nf3)',
      en: "Sicilian Defense: King's Knight (2.Nf3)",
    },
    familyName: {
      ar: 'الدفاع الصقلي',
      en: 'Sicilian Defense',
    },
    idea: {
      ar: 'نقلة مرنة تحضّر لفتح الوسط بـ d4 أو الانتقال لتفريعات روسوليمو وموسكو.',
      en: 'Flexible developing move preparing either 3.d4 Open Sicilian or Bb5 anti-Sicilian pins.',
    },
    trumps: {
      ar: 'الأبيض يحتفظ بخيارات فتح أو إغلاق اللعب، والأسود يختار هيكل الوسط الأنسب لأسلوبه.',
      en: 'White keeps open and positional options alive; Black steers toward their preferred structure.',
    },
    sampleLines: [
      'e4 c5 Nf3',
      'e4 c5 Nf3 Nc6',
      'e4 c5 Nf3 d6',
      'e4 c5 Nf3 e6',
      'e4 c5 Nf3 g6',
      'e4 c5 Nf3 a6',
    ],
  },
  {
    canonicalId: 'sicilian_rossolimo',
    eco: 'B30',
    specificity: 6,
    name: {
      ar: 'الدفاع الصقلي: تفريعة روسوليمو (Bb5)',
      en: 'Sicilian Defense: Rossolimo Variation',
    },
    familyName: {
      ar: 'تفريعة روسوليمو',
      en: 'Rossolimo Variation',
    },
    idea: {
      ar: 'ضغط موضعي مبكر بالفيل على حصان c6 لتجنب الخطوط النظرية الطويلة للصقلي المفتوح.',
      en: 'Early positional bishop pin on c6 sidestepping heavy Open Sicilian main-line theory.',
    },
    trumps: {
      ar: 'الأبيض يضغط لإضعاف هيكل بيادق c أو السيطرة على الوسط، والأسود يراهن على زوج الفيلة وقوة فيل g7.',
      en: 'White pressures to damage Black’s c-pawns or clamp the center; Black banks on the bishop pair and active g7 bishop.',
    },
    sampleLines: [
      'e4 c5 Nf3 Nc6 Bb5',
      'e4 c5 Nf3 Nc6 Bb5 g6',
      'e4 c5 Nf3 Nc6 Bb5 e6',
      'e4 c5 Nf3 Nc6 Bb5 d6',
      'e4 c5 Nf3 Nc6 Bb5 Nf6',
      'e4 c5 Nf3 Nc6 Bb5 Qb6',
      'e4 c5 Nf3 Nc6 Bb5 g6 Bxc6 bxc6',
      'e4 c5 Nf3 Nc6 Bb5 g6 Bxc6 dxc6',
      'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7',
      'e4 c5 Nc3 Nc6 Bb5',
      'e4 c5 Nc3 Nc6 Nf3 g6 Bb5',
      'e4 c5 Nc3 Nc6 Nf3 e6 Bb5',
      'e4 c5 Nc3 Nc6 Nf3 d6 Bb5',
      'e4 c5 Nc3 Nc6 Nf3 Nf6 Bb5',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasG6 = chess.get('g6')?.type === 'p' && chess.get('g6')?.color === 'b';
        const hasBg7 = chess.get('g7')?.type === 'b' && chess.get('g7')?.color === 'b';
        return hasG6 || hasBg7 ? 'B31' : 'B30';
      } catch {
        return 'B30';
      }
    },
  },
  {
    canonicalId: 'sicilian_moscow',
    eco: 'B51',
    specificity: 6,
    name: {
      ar: 'الدفاع الصقلي: تفريعة موسكو (3.Bb5+)',
      en: 'Sicilian Defense: Moscow Variation (3.Bb5+)',
    },
    familyName: {
      ar: 'تفريعة موسكو',
      en: 'Moscow Variation',
    },
    idea: {
      ar: 'كش مبكر لتعطيل تنسيق الأسود وتوجيه المباراة نحو معركة موضعية منضبطة.',
      en: 'Early check disrupting Black’s coordination to steer into a controlled positional battle.',
    },
    trumps: {
      ar: 'الأبيض يبيّت سريعاً ويبني هيكل c3-d4 أو ماروتسي، والأسود يحتفظ بموقف صلب بلا نقاط ضعف.',
      en: 'White castles fast and builds a c3-d4 or Maróczy clamp; Black keeps a compact, solid structure.',
    },
    sampleLines: [
      'e4 c5 Nf3 d6 Bb5+',
      'e4 c5 Nf3 d6 Bb5+ Bd7',
      'e4 c5 Nf3 d6 Bb5+ Nd7',
      'e4 c5 Nf3 d6 Bb5+ Nc6',
      'e4 c5 Nc3 d6 Nf3 Nf6 Bb5+',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasBd7 = chess.get('d7')?.type === 'b' && chess.get('d7')?.color === 'b';
        return hasBd7 ? 'B52' : 'B51';
      } catch {
        return 'B51';
      }
    },
  },
  {
    canonicalId: 'sicilian_alapin',
    eco: 'B22',
    specificity: 5,
    name: {
      ar: 'الدفاع الصقلي: تفريعة ألابين (2.c3)',
      en: 'Sicilian Defense: Alapin Variation (2.c3)',
    },
    familyName: {
      ar: 'تفريعة ألابين',
      en: 'Alapin Variation',
    },
    idea: {
      ar: 'تحضير مباشر لبناء مركز بيادق كلاسيكي كامل في الوسط عبر d4.',
      en: 'Direct c3 preparation to establish a full classical d4-e4 pawn center.',
    },
    trumps: {
      ar: 'الأبيض يراهن على المساحة المركزية وسلاسة الانتشار، والأسود يضرب الوسط فوراً بـ d5 أو Nf6.',
      en: 'White banks on central space and smooth piece play; Black strikes e4/d4 immediately via d5 or Nf6.',
    },
    sampleLines: [
      'e4 c5 c3',
      'e4 c5 c3 Nf6',
      'e4 c5 c3 Nf6 e5 Nd5',
      'e4 c5 c3 d5',
      'e4 c5 c3 d5 exd5 Qxd5',
      'e4 c5 c3 e6',
      'e4 c5 c3 e6 d4',
      'e4 c5 c3 d6',
      'e4 c5 c3 d6 d4',
      'e4 c5 c3 Nc6',
      'e4 c5 c3 Nc6 d4',
      'e4 c5 Nf3 Nc6 c3',
      'e4 c5 Nf3 d6 c3',
      'e4 c5 Nf3 e6 c3',
    ],
  },
  {
    canonicalId: 'sicilian_bowdler',
    eco: 'B20',
    specificity: 5,
    name: {
      ar: 'الدفاع الصقلي: هجوم بادلر (Bc4)',
      en: 'Sicilian Defense: Bowdler Attack (Bc4)',
    },
    familyName: {
      ar: 'هجوم بادلر',
      en: 'Bowdler Attack',
    },
    idea: {
      ar: 'توجيه الفيل مبكراً نحو مربع f7، لكنه يصطدم بصلابة هيكل e6 في الصقلي.',
      en: 'Early bishop development aimed at f7, easily blunted by Black’s e6-d5 setup.',
    },
    trumps: {
      ar: 'الأبيض يسرّع التبييت القصير، والأسود يكسب وقتاً مجانياً في الوسط عبر e6 ثم ضربة d5.',
      en: 'White clears fast for short castling; Black gains easy central tempo on the bishop via e6 and d5.',
    },
    sampleLines: [
      'e4 c5 Bc4',
      'e4 c5 Bc4 e6',
      'e4 c5 Bc4 Nc6',
      'e4 c5 Bc4 d6',
      'e4 c5 Bc4 g6',
      'e4 c5 Nc3 Nc6 Bc4',
      'e4 c5 Nf3 Nc6 Bc4',
      'e4 c5 Nf3 e6 Bc4',
    ],
  },
  {
    canonicalId: 'sicilian_smith_morra',
    eco: 'B21',
    specificity: 6,
    name: {
      ar: 'الدفاع الصقلي: غامبيت سميث-مورا',
      en: 'Sicilian Defense: Smith-Morra Gambit',
    },
    familyName: {
      ar: 'غامبيت سميث-مورا',
      en: 'Smith-Morra Gambit',
    },
    idea: {
      ar: 'تضحية بيدق جريئة لفتح عمودي c و d وتسريع انتشار القطع للهجوم.',
      en: 'Bold pawn sacrifice opening the c- and d-files for rapid attacking mobilization.',
    },
    trumps: {
      ar: 'الأبيض يملك خطوطاً مفتوحة ومبادرة خطيرة، والأسود يملك بيدقاً زائداً وهيكلاً دفاعياً متماسكاً.',
      en: 'White gets open files and dangerous initiative; Black holds an extra pawn and solid central defense.',
    },
    sampleLines: [
      'e4 c5 d4 cxd4 c3',
      'e4 c5 d4 cxd4 c3 dxc3 Nxc3',
      'e4 c5 d4 cxd4 c3 Nf6',
      'e4 c5 d4 cxd4 c3 d5',
    ],
  },
  {
    canonicalId: 'sicilian_wing_gambit',
    eco: 'B20',
    specificity: 5,
    name: {
      ar: 'الدفاع الصقلي: غامبيت الجناح (2.b4)',
      en: 'Sicilian Defense: Wing Gambit (2.b4)',
    },
    familyName: {
      ar: 'غامبيت الجناح',
      en: 'Wing Gambit',
    },
    idea: {
      ar: 'تضحية بيدق جانبية لإبعاد بيدق c5 عن مراقبة مربع d4 في الوسط.',
      en: 'Flank pawn sacrifice to deflect Black’s c5 pawn away from controlling d4.',
    },
    trumps: {
      ar: 'الأبيض يسيطر على الوسط عبر d4، والأسود يكسب بيدقاً أو يرد بقوة في المركز عبر d5.',
      en: 'White seizes central control with d4; Black wins material or counters immediately in the center with d5.',
    },
    sampleLines: ['e4 c5 b4', 'e4 c5 b4 cxb4', 'e4 c5 b4 cxb4 a3'],
  },
  {
    canonicalId: 'sicilian_open',
    eco: 'B32',
    specificity: 6,
    name: {
      ar: 'الدفاع الصقلي المفتوح (d4)',
      en: 'Open Sicilian (d4)',
    },
    familyName: {
      ar: 'الصقلي المفتوح',
      en: 'Open Sicilian',
    },
    idea: {
      ar: 'فتح الوسط مبكراً لإشعال صراع تكتيكي حاد وغير متماثل عالي الإيقاع.',
      en: 'Early central d4 break igniting a sharp, asymmetric, high-tempo tactical battle.',
    },
    trumps: {
      ar: 'الأبيض يملك حرية انتشار ومساحة للهجوم، والأسود يملك أغلبية بيادق وسطى وعمود c نصف المفتوح.',
      en: 'White gets freer piece activity and attacking space; Black gains a central pawn majority and the semi-open c-file.',
    },
    sampleLines: [
      'e4 c5 d4',
      'e4 c5 d4 cxd4 Nf3',
      'e4 c5 d4 cxd4 Qxd4',
      'e4 c5 Nf3 d6 d4',
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4',
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3',
      'e4 c5 Nf3 Nc6 d4',
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4',
      'e4 c5 Nf3 e6 d4',
      'e4 c5 Nf3 e6 d4 cxd4 Nxd4',
      'e4 c5 Nc3 Nc6 d4',
      'e4 c5 Nc3 Nc6 d4 cxd4 Qxd4',
      'e4 c5 Nc3 Nc6 Nf3 d6 d4',
      'e4 c5 Nc3 Nc6 Nf3 d6 d4 cxd4 Nxd4',
      'e4 c5 Nc3 d6 d4',
      'e4 c5 Nc3 d6 d4 cxd4 Qxd4',
      'e4 c5 Nc3 e6 d4',
      'e4 c5 Nc3 e6 d4 cxd4 Qxd4',
      'e4 c5 Nc3 Nc6 Nf3 e6 d4 cxd4 Nxd4',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        if (chess.get('d6')?.type === 'p' && chess.get('d6')?.color === 'b') {
          return 'B50';
        }
        if (chess.get('e6')?.type === 'p' && chess.get('e6')?.color === 'b') {
          return 'B40';
        }
      } catch {
        // fallback
      }
      return 'B32';
    },
  },
  {
    canonicalId: 'sicilian_accelerated_dragon',
    eco: 'B34',
    specificity: 7,
    name: {
      ar: 'الدفاع الصقلي: الدراجون المُعجّل',
      en: 'Sicilian Defense: Accelerated Dragon',
    },
    familyName: {
      ar: 'الدراجون المُعجّل',
      en: 'Accelerated Dragon',
    },
    idea: {
      ar: 'فيانشيتو سريع لـ Bg7 دون لعب d6 لتوفير نقلة كاملة والتحضير لضربة d5 دفعة واحدة.',
      en: 'Fast g7 fianchetto omitting d6 to save a tempo for a single-step d5 central break.',
    },
    trumps: {
      ar: 'الأبيض يمكنه فرض طوق ماروتسي (c4) لتقييد المساحة، والأسود يراهن على نشاط فيل g7 والضغط التكتيكي.',
      en: 'White can clamp space with the Maróczy Bind (c4); Black wields a powerhouse g7 bishop and active counterplay.',
    },
    sampleLines: [
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6',
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7',
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Bg7',
      'e4 c5 Nf3 g6 d4',
      'e4 c5 Nf3 g6 d4 cxd4 Nxd4',
      'e4 c5 Nf3 g6 d4 cxd4 Nxd4 Bg7',
      'e4 c5 Nf3 g6 d4 cxd4 Nxd4 Nc6',
      'e4 c5 Nc3 Nc6 Nf3 g6 d4',
      'e4 c5 Nc3 Nc6 Nf3 g6 d4 cxd4 Nxd4',
      'e4 c5 Nc3 g6 d4 cxd4 Qxd4',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        if (chess.get('c4')?.type === 'p' && chess.get('c4')?.color === 'w') {
          return 'B36';
        }
        if (chess.get('c3')?.type === 'n' && chess.get('c3')?.color === 'w') {
          return 'B35';
        }
      } catch {
        // fallback
      }
      return 'B34';
    },
  },
  {
    canonicalId: 'sicilian_dragon',
    eco: 'B70',
    specificity: 8,
    name: {
      ar: 'الدفاع الصقلي: تفريعة التنين (Dragon)',
      en: 'Sicilian Defense: Dragon Variation',
    },
    familyName: {
      ar: 'تفريعة التنين',
      en: 'Dragon Variation',
    },
    idea: {
      ar: 'تفعيل فيل g7 على الوتر الطويل في سباق هجومي حاد على الجناحين.',
      en: 'Weaponizing the g7 fianchetto bishop in a razor-sharp opposite-wing attacking race.',
    },
    trumps: {
      ar: 'الأبيض يشن هجوماً مباشراً بـ h4-h5 على الملك، والأسود يضرب جناح الوزير عبر عمود c ووتر g7.',
      en: 'White storms the kingside via h4-h5; Black counterattacks viciously down the c-file and g7 diagonal.',
    },
    sampleLines: [
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O',
    ],
  },
  {
    canonicalId: 'sicilian_najdorf',
    eco: 'B90',
    specificity: 8,
    name: {
      ar: 'الدفاع الصقلي: تفريعة نايدورف',
      en: 'Sicilian Defense: Najdorf Variation',
    },
    familyName: {
      ar: 'تفريعة نايدورف',
      en: 'Najdorf Variation',
    },
    idea: {
      ar: 'نقلة a6 المرنة تمنع Nb5/Bb5 وتحضّر للتمدد بـ b5 والضرب بالوسط عبر e5 أو e6.',
      en: 'Flexible a6 denies b5 jumps while preparing b5 queenside expansion and e5/e6 central setups.',
    },
    trumps: {
      ar: 'الأبيض يبادر بالانتشار السريع والهجوم، والأسود يملك هيكل بيادق ديناميكياً وهجوماً مضاداً طويل الأمد.',
      en: 'White presses with active development and attacks; Black holds dynamic structure and rich counterplay.',
    },
    sampleLines: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  },
  {
    canonicalId: 'sicilian_sveshnikov',
    eco: 'B33',
    specificity: 8,
    name: {
      ar: 'الدفاع الصقلي: سفيشنيكوف / كالاشنيكوف (e5)',
      en: 'Sicilian Defense: Sveshnikov / Kalashnikov',
    },
    familyName: {
      ar: 'سفيشنيكوف / كالاشنيكوف',
      en: 'Sveshnikov / Kalashnikov',
    },
    idea: {
      ar: 'دفع e5 مبكراً لطرد حصان الوسط وكسب مساحة نشطة مقابل إضعاف مربع d5.',
      en: 'Bold e5 thrust chasing White’s central knight for dynamic activity at the cost of a d5 hole.',
    },
    trumps: {
      ar: 'الأبيض يضغط على نقطة d5 وبيدق d6 المتأخر، والأسود يملك نشاط قطع قوياً وضربة f5.',
      en: 'White targets the d5 outpost and backward d6 pawn; Black enjoys rapid piece activity and f5 breaks.',
    },
    sampleLines: [
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5',
      'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e5',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasNf6 = chess.get('f6')?.type === 'n' && chess.get('f6')?.color === 'b';
        return hasNf6 ? 'B33' : 'B32';
      } catch {
        return 'B33';
      }
    },
  },
  {
    canonicalId: 'sicilian_taimanov_kan',
    eco: 'B46',
    specificity: 7,
    name: {
      ar: 'الدفاع الصقلي: تايمانوف / كان (e6)',
      en: 'Sicilian Defense: Taimanov / Kan (e6)',
    },
    familyName: {
      ar: 'تايمانوف / كان',
      en: 'Taimanov / Kan',
    },
    idea: {
      ar: 'منظومة مرنة بـ e6 تحافظ على سلامة الهيكل وتؤجل التزام بيدق d6 وفيل f8.',
      en: 'Flexible e6 system keeping pawn structure resilient while delaying d6 and bishop commitments.',
    },
    trumps: {
      ar: 'الأبيض يستغل المساحة المركزية (مثل طوق ماروتسي)، والأسود يناور بمرونة ويضغط على e4 و b2.',
      en: 'White claims central space; Black maneuvers flexibly with counterpressure against e4 and the queenside.',
    },
    sampleLines: [
      'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6',
      'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6',
    ],
    refineEco: (fen) => {
      try {
        const chess = new Chess(fen);
        const hasA6 = chess.get('a6')?.type === 'p' && chess.get('a6')?.color === 'b';
        const hasNc6 = chess.get('c6')?.type === 'n' && chess.get('c6')?.color === 'b';
        if (hasA6 && !hasNc6) return 'B41';
        return 'B46';
      } catch {
        return 'B46';
      }
    },
  },
];

// Fallback ECO codes for popular non-Sicilian openings in `openingKnowledge.ts`
// when the full Lichess TSV hasn't been hydrated yet (e.g. cold offline start / unit tests)
const KNOWLEDGE_FALLBACK_ECO: Readonly<Record<string, string>> = {
  open_game: 'C20',
  ruy_lopez: 'C60',
  italian_game: 'C50',
  scotch_game: 'C45',
  vienna_game: 'C25',
  kings_gambit: 'C30',
  petrov_defense: 'C42',
  philidor_defense: 'C41',
  french_defense: 'C00',
  caro_kann: 'B10',
  scandinavian_defense: 'B01',
  alekhine_defense: 'B02',
  pirc_defense: 'B07',
  modern_defense: 'B06',
  queens_pawn: 'D00',
  queens_gambit: 'D06',
  queens_gambit_declined: 'D30',
  queens_gambit_accepted: 'D20',
  slav_defense: 'D10',
  semi_slav: 'D43',
  london_system: 'D02',
  kings_indian_defense: 'E60',
  nimzo_indian: 'E20',
  queens_indian: 'E12',
  grunfeld_defense: 'D80',
  benoni_defense: 'A60',
  dutch_defense: 'A80',
  catalan_opening: 'E00',
  english_opening: 'A10',
  reti_opening: 'A04',
  bird_opening: 'A02',
};

interface IndexedCuratedEntry {
  spec: CuratedShapeSpec;
  plyDepth: number;
}

let cachedCuratedIndex: Map<string, IndexedCuratedEntry> | null = null;
let cachedCuratedById: Map<string, CuratedShapeSpec> | null = null;
let cachedSampleLineFailures = 0;

function ensureCuratedIndex(): {
  byPositionKey: Map<string, IndexedCuratedEntry>;
  byId: Map<string, CuratedShapeSpec>;
} {
  if (cachedCuratedIndex && cachedCuratedById) {
    return { byPositionKey: cachedCuratedIndex, byId: cachedCuratedById };
  }

  const byPositionKey = new Map<string, IndexedCuratedEntry>();
  const byId = new Map<string, CuratedShapeSpec>();
  cachedSampleLineFailures = 0;

  for (const spec of CURATED_OPENING_PROFILES) {
    byId.set(spec.canonicalId, spec);
    for (const line of spec.sampleLines) {
      const tokens = line.trim().split(/\s+/).filter(Boolean);
      const chess = new Chess();
      let valid = true;
      for (const tok of tokens) {
        try {
          const moved = chess.move(tok);
          if (!moved) {
            valid = false;
            break;
          }
        } catch {
          valid = false;
          break;
        }
      }
      if (!valid) {
        cachedSampleLineFailures++;
        continue;
      }
      const key = normalizeFenToPositionKey(chess.fen());
      const existing = byPositionKey.get(key);
      if (
        !existing ||
        spec.specificity > existing.spec.specificity ||
        (spec.specificity === existing.spec.specificity &&
          tokens.length >= existing.plyDepth)
      ) {
        byPositionKey.set(key, { spec, plyDepth: tokens.length });
      }
    }
  }

  cachedCuratedIndex = byPositionKey;
  cachedCuratedById = byId;
  return { byPositionKey, byId };
}

/**
 * Diagnostic helper (used by unit tests) to verify all curated sample lines parsed cleanly.
 */
export function getCuratedOpeningIndexDiagnostics(): {
  indexedPositions: number;
  failedSampleLines: number;
} {
  const { byPositionKey } = ensureCuratedIndex();
  return {
    indexedPositions: byPositionKey.size,
    failedSampleLines: cachedSampleLineFailures,
  };
}

// Home opening canonical IDs belonging to each course (anything outside triggers `isTransposed` in What-If Mode)
const COURSE_HOME_OPENING_IDS: Readonly<Record<string, ReadonlySet<string>>> = {
  'closed-sicilian': new Set([
    'starting_position',
    'kings_pawn',
    'sicilian_defense',
    'sicilian_closed',
    'sicilian_closed_fianchetto',
    'sicilian_grand_prix',
  ]),
};

function isHomeOpeningForCourse(
  courseId: string,
  canonicalId: string,
  courseCanonicalId?: string,
  courseEco?: string,
  resolvedEco?: string
): boolean {
  const homeSet = COURSE_HOME_OPENING_IDS[courseId];
  if (homeSet) {
    if (homeSet.has(canonicalId)) return true;
    // Also allow matching Lichess DB entries whose slug clearly denotes Closed Sicilian or Grand Prix
    if (courseId === 'closed-sicilian') {
      const lower = canonicalId.toLowerCase();
      if (
        lower.includes('closed_sicilian') ||
        lower.includes('sicilian_closed') ||
        lower.includes('grand_prix')
      ) {
        return true;
      }
    }
    return false;
  }

  // For custom adopted courses: check if canonicalId matches courseCanonicalId or same ECO prefix
  if (courseCanonicalId && canonicalId === courseCanonicalId) {
    return true;
  }
  if (courseEco && resolvedEco) {
    const baseCourseEco = courseEco.split(/[–-]/)[0]?.trim().toUpperCase();
    const baseResolvedEco = resolvedEco.split(/[–-]/)[0]?.trim().toUpperCase();
    if (baseCourseEco && baseResolvedEco && baseCourseEco === baseResolvedEco) {
      return true;
    }
  }
  if (courseCanonicalId) {
    return false;
  }
  return true;
}

function trimSentence(raw: string, maxChars: number): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;
  // Try cutting at sentence boundary first
  const periodIdx = cleaned.indexOf('.');
  if (periodIdx > 18 && periodIdx <= maxChars) {
    return cleaned.slice(0, periodIdx + 1);
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function stripLeadingTitlePrefix(text: string, title: string): string {
  const trimmed = text.trim();
  const titlePrefix = `${title.trim()}:`;
  if (trimmed.toLowerCase().startsWith(titlePrefix.toLowerCase())) {
    return trimmed.slice(titlePrefix.length).trim();
  }
  // Also strip common `Family — Variation:` prefixes
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 4 && colonIdx < 48) {
    const afterColon = trimmed.slice(colonIdx + 1).trim();
    if (afterColon.length >= 24) {
      return afterColon;
    }
  }
  return trimmed;
}

function buildProfileFromKnowledge(params: {
  knowledge: ResolvedOpeningKnowledge;
  eco?: string;
  courseId: string;
  courseCanonicalId?: string;
  courseEco?: string;
  isWhatIfMode: boolean;
  language: AppLanguage;
  source: 'knowledge_curated' | 'lichess_db';
}): OpeningShapeProfile {
  const {
    knowledge,
    eco,
    courseId,
    courseCanonicalId,
    courseEco,
    isWhatIfMode,
    language,
    source,
  } = params;
  const name = knowledge.name[language];
  const familyName = knowledge.family[language];
  const rawIdea = stripLeadingTitlePrefix(knowledge.moveIdea[language], name);
  const idea = trimSentence(rawIdea, 125);
  const shortWhite = trimSentence(knowledge.planWhite[language], 68);
  const shortBlack = trimSentence(knowledge.planBlack[language], 68);
  const trumps =
    language === 'ar'
      ? `الأبيض: ${shortWhite} | الأسود: ${shortBlack}`
      : `White: ${shortWhite} | Black: ${shortBlack}`;

  const canonicalId = knowledge.entryId;
  const resolvedEco =
    eco || knowledge.eco || KNOWLEDGE_FALLBACK_ECO[canonicalId];

  return {
    canonicalId,
    eco: resolvedEco,
    name,
    familyName,
    idea,
    trumps,
    isTransposed:
      Boolean(isWhatIfMode) &&
      !isHomeOpeningForCourse(courseId, canonicalId, courseCanonicalId, courseEco, resolvedEco),
    source,
  };
}

function buildProfileFromCuratedSpec(params: {
  spec: CuratedShapeSpec;
  currentFen: string;
  overrideEco?: string;
  courseId: string;
  courseCanonicalId?: string;
  courseEco?: string;
  isWhatIfMode: boolean;
  language: AppLanguage;
}): OpeningShapeProfile {
  const {
    spec,
    currentFen,
    overrideEco,
    courseId,
    courseCanonicalId,
    courseEco,
    isWhatIfMode,
    language,
  } = params;
  const refinedEco = spec.refineEco ? spec.refineEco(currentFen) : spec.eco;
  const finalEco = overrideEco || refinedEco;
  return {
    canonicalId: spec.canonicalId,
    eco: finalEco,
    name: spec.name[language],
    familyName: spec.familyName[language],
    idea: spec.idea[language],
    trumps: spec.trumps[language],
    isTransposed:
      Boolean(isWhatIfMode) &&
      !isHomeOpeningForCourse(courseId, spec.canonicalId, courseCanonicalId, courseEco, finalEco),
    source: 'sicilian_curated',
  };
}

/**
 * Structural Sicilian move-pattern fallback when a user enters a Sicilian sub-variation
 * via an unusual move order or slightly deeper move not present in the static FEN table.
 */
function detectSicilianStructuralPattern(
  sanHistory: readonly string[],
  currentFen: string
): { canonicalId: string; matchedPly: number } | null {
  if (sanHistory.length < 3) return null;
  if (sanHistory[0] !== 'e4' || sanHistory[1] !== 'c5') return null;

  const limit = Math.min(sanHistory.length, 14);
  const whiteMoves: Array<{ san: string; ply: number }> = [];
  const blackMoves: Array<{ san: string; ply: number }> = [];
  for (let i = 0; i < limit; i++) {
    if (i % 2 === 0) {
      whiteMoves.push({ san: sanHistory[i], ply: i + 1 });
    } else {
      blackMoves.push({ san: sanHistory[i], ply: i + 1 });
    }
  }

  const findWhite = (pred: (san: string) => boolean) =>
    whiteMoves.find((m) => pred(m.san));
  const findBlack = (pred: (san: string) => boolean) =>
    blackMoves.find((m) => pred(m.san));

  const wD4 = findWhite((s) => s === 'd4');
  const bCxd4 = findBlack((s) => s === 'cxd4');
  const wNxd4 = findWhite((s) => s === 'Nxd4');
  const wC3 = findWhite((s) => s === 'c3');
  const wNc3 = findWhite((s) => s === 'Nc3');
  const wF4 = findWhite((s) => s === 'f4');
  const wBb5 = findWhite((s) => s === 'Bb5' || s === 'Bb5+');
  const wBc4 = findWhite((s) => s === 'Bc4');
  const bG6 = findBlack((s) => s === 'g6');
  const bD6 = findBlack((s) => s === 'd6');
  const bNc6 = findBlack((s) => s === 'Nc6');
  const bA6 = findBlack((s) => s === 'a6');
  const bE5 = findBlack((s) => s === 'e5');
  const bE6 = findBlack((s) => s === 'e6');
  const bNf6 = findBlack((s) => s === 'Nf6');

  // Smith-Morra Gambit: 2. d4 cxd4 3. c3
  if (wD4 && bCxd4 && wC3 && wD4.ply === 3 && wC3.ply === 5) {
    return { canonicalId: 'sicilian_smith_morra', matchedPly: wC3.ply };
  }

  // Open Sicilian & named sub-systems (`d4` + `cxd4` + `Nxd4`)
  if (wD4 && bCxd4 && wNxd4) {
    const openPly = Math.max(wD4.ply, bCxd4.ply, wNxd4.ply);
    if (bD6 && bNf6 && bA6) {
      return { canonicalId: 'sicilian_najdorf', matchedPly: Math.max(openPly, bA6.ply) };
    }
    if (bD6 && bNf6 && bG6) {
      return { canonicalId: 'sicilian_dragon', matchedPly: Math.max(openPly, bG6.ply) };
    }
    if (!bD6 && bG6) {
      return {
        canonicalId: 'sicilian_accelerated_dragon',
        matchedPly: Math.max(openPly, bG6.ply),
      };
    }
    if (bNc6 && bE5) {
      return {
        canonicalId: 'sicilian_sveshnikov',
        matchedPly: Math.max(openPly, bE5.ply),
      };
    }
    if (bE6 && (bNc6 || bA6)) {
      return {
        canonicalId: 'sicilian_taimanov_kan',
        matchedPly: Math.max(openPly, (bNc6 ?? bA6)!.ply),
      };
    }
    return { canonicalId: 'sicilian_open', matchedPly: openPly };
  }

  // Rossolimo (Bb5 vs Nc6 without f4)
  if (wBb5 && bNc6 && !wF4 && wBb5.ply <= 9) {
    return {
      canonicalId: 'sicilian_rossolimo',
      matchedPly: Math.max(wBb5.ply, bG6 ? bG6.ply : wBb5.ply),
    };
  }

  // Moscow (Bb5+ vs d6 without Nc6/f4)
  if (wBb5 && wBb5.san === 'Bb5+' && bD6 && !wF4 && wBb5.ply <= 7) {
    return { canonicalId: 'sicilian_moscow', matchedPly: wBb5.ply };
  }

  // Alapin (early c3 without Nc3)
  if (wC3 && !wNc3 && wC3.ply <= 5) {
    return { canonicalId: 'sicilian_alapin', matchedPly: wC3.ply };
  }

  // Bowdler (2. Bc4 or 3. Bc4 without f4/d4)
  if (wBc4 && !wF4 && !wD4 && wBc4.ply <= 5) {
    return { canonicalId: 'sicilian_bowdler', matchedPly: wBc4.ply };
  }

  // Check if current board still shows accelerated d4 break even before recapture
  if (wD4 && wD4.ply <= 7 && !wC3) {
    try {
      const chess = new Chess(currentFen);
      const hasWhiteD4 = chess.get('d4')?.type === 'p' && chess.get('d4')?.color === 'w';
      if (hasWhiteD4) {
        return { canonicalId: 'sicilian_open', matchedPly: wD4.ply };
      }
    } catch {
      // ignore
    }
  }

  return null;
}

/**
 * Layer 1 Resolver: Identifies the current opening/variation (with ECO code,
 * concise 2-line bilingual summary, and transposition detection in What-If Mode).
 */
export function resolveOpeningProfile(
  params: ResolveOpeningProfileParams
): OpeningShapeProfile {
  const {
    courseId,
    courseTitle,
    courseEco,
    courseCanonicalId,
    fenHistory,
    sanHistory,
    currentFen,
    isWhatIfMode,
    language,
  } = params;

  const { byPositionKey, byId } = ensureCuratedIndex();

  // Ply 0 (start of lesson before any move has been played)
  if (fenHistory.length === 0) {
    if (courseId === 'closed-sicilian') {
      const closedSpec = byId.get('sicilian_closed')!;
      return {
        canonicalId: 'sicilian_closed',
        eco: courseEco || 'B23–B26',
        name: closedSpec.name[language],
        familyName: closedSpec.familyName[language],
        idea: closedSpec.idea[language],
        trumps: closedSpec.trumps[language],
        isTransposed: false,
        source: 'course_default',
      };
    }

    const fallbackName =
      courseTitle?.[language] ||
      (language === 'ar' ? 'بداية الافتتاح' : 'Opening Start');
    return {
      canonicalId: 'starting_position',
      eco: courseEco,
      name: fallbackName,
      familyName: fallbackName,
      idea:
        language === 'ar'
          ? 'اضغط «تقدم / تكملة» لبدء خطوات الافتتاح والتعرف على خططه.'
          : 'Press "Next" to start the opening moves and learn the plans.',
      trumps:
        language === 'ar'
          ? 'تتحدث هذه البطاقة تلقائياً مع كل نقلة لشرح الفكرة وهيكل الموقف.'
          : 'This card updates automatically on every move with opening ideas and board shape.',
      isTransposed: false,
      source: 'course_default',
    };
  }

  // 1) Scan FEN history from deepest ply backwards against our transposition-proof Sicilian table
  //    AND against the general 129-entry curated `openingKnowledge.ts` table.
  let bestCuratedHit: { spec: CuratedShapeSpec; ply: number } | null = null;
  let bestKnowledgeHit: { knowledge: ResolvedOpeningKnowledge; ply: number } | null =
    null;

  for (let i = fenHistory.length - 1; i >= 0; i--) {
    const fen = fenHistory[i];
    const ply = i + 1;

    if (!bestCuratedHit) {
      const hit = byPositionKey.get(normalizeFenToPositionKey(fen));
      if (hit) {
        bestCuratedHit = { spec: hit.spec, ply };
      }
    }

    if (!bestKnowledgeHit) {
      const kHit = lookupOpeningKnowledgeByFen(fen);
      if (kHit) {
        bestKnowledgeHit = { knowledge: kHit, ply };
      }
    }

    if (bestCuratedHit && bestKnowledgeHit) break;
  }

  // 2) Structural Sicilian move-pattern detection (handles unusual move orders / deeper What-If lines)
  const structuralHit = detectSicilianStructuralPattern(sanHistory, currentFen);
  if (structuralHit) {
    const structSpec = byId.get(structuralHit.canonicalId);
    if (
      structSpec &&
      (!bestCuratedHit ||
        structuralHit.matchedPly > bestCuratedHit.ply ||
        (structuralHit.matchedPly === bestCuratedHit.ply &&
          structSpec.specificity > bestCuratedHit.spec.specificity))
    ) {
      bestCuratedHit = { spec: structSpec, ply: structuralHit.matchedPly };
    }
  }

  // 3) Query bundled complete offline ECO library (3,800+ move-sequence trie + transposition FEN hashes)
  const lichessMatch =
    sanHistory.length > 0 || fenHistory.length > 0
      ? lookupOfflineEcoOpening({
          movesSan: sanHistory,
          fenHistory,
          currentFen,
        })
      : null;

  // 4) Compare candidates and pick the most accurate, deepest recognized opening
  const curatedPly = bestCuratedHit?.ply ?? 0;
  const knowledgePly = bestKnowledgeHit?.ply ?? 0;
  const lichessPly = lichessMatch?.plyDepth ?? 0;

  // Check if Lichess DB found a clearly deeper non-Sicilian / specific opening
  // (but keep our hand-crafted 2-line Sicilian profiles when Lichess matches the same Sicilian variation!)
  const isLichessSicilian = Boolean(
    lichessMatch && /sicilian/i.test(lichessMatch.name)
  );
  const isKnowledgeSicilian = Boolean(
    bestKnowledgeHit &&
      bestKnowledgeHit.knowledge.entryId.startsWith('sicilian_')
  );

  // Case A: Non-Sicilian opening matched deeper in `openingKnowledge.ts` (e.g., Ruy Lopez, French, Caro-Kann, Queen's Gambit)
  if (
    bestKnowledgeHit &&
    !isKnowledgeSicilian &&
    knowledgePly >= curatedPly &&
    knowledgePly >= lichessPly
  ) {
    return buildProfileFromKnowledge({
      knowledge: bestKnowledgeHit.knowledge,
      eco:
        lichessMatch && lichessPly >= knowledgePly - 1
          ? lichessMatch.eco
          : undefined,
      courseId,
      courseCanonicalId,
      courseEco,
      isWhatIfMode,
      language,
      source: 'knowledge_curated',
    });
  }

  // Case B: Non-Sicilian opening matched deepest in complete offline ECO DB (e.g., Englund Gambit, Bird's, Vienna, etc.)
  if (
    lichessMatch &&
    !isLichessSicilian &&
    lichessPly > Math.max(curatedPly, knowledgePly)
  ) {
    const interpreted = interpretLichessOpeningEntry({
      match: lichessMatch,
      fenAfter: fenHistory[lichessMatch.plyDepth - 1] || currentFen,
      san: sanHistory[lichessMatch.plyDepth - 1],
    });
    return buildProfileFromKnowledge({
      knowledge: interpreted,
      eco: lichessMatch.eco,
      courseId,
      courseCanonicalId,
      courseEco,
      isWhatIfMode,
      language,
      source: 'lichess_db',
    });
  }

  // Case C: Curated Sicilian / Anti-Sicilian profile (crisp 2-line GM summary!)
  if (bestCuratedHit) {
    // Only take Lichess ECO override if Lichess matched at >= curatedPly and belongs to same Sicilian family
    const useLichessEco =
      lichessMatch &&
      isLichessSicilian &&
      lichessPly >= curatedPly &&
      bestCuratedHit.spec.specificity <= 4
        ? lichessMatch.eco
        : undefined;

    // If Lichess matched a MUCH deeper distinct Sicilian named variation (e.g., ply >= curatedPly + 3)
    // while our curated match is only generic `sicilian_defense` or `sicilian_open`, use dynamic Lichess interpretation
    if (
      lichessMatch &&
      isLichessSicilian &&
      lichessPly >= curatedPly + 3 &&
      bestCuratedHit.spec.specificity <= 3
    ) {
      const interpreted = interpretLichessOpeningEntry({
        match: lichessMatch,
        fenAfter: fenHistory[lichessMatch.plyDepth - 1] || currentFen,
        san: sanHistory[lichessMatch.plyDepth - 1],
      });
      return buildProfileFromKnowledge({
        knowledge: interpreted,
        eco: lichessMatch.eco,
        courseId,
        courseCanonicalId,
        courseEco,
        isWhatIfMode,
        language,
        source: 'lichess_db',
      });
    }

    return buildProfileFromCuratedSpec({
      spec: bestCuratedHit.spec,
      currentFen,
      overrideEco: useLichessEco,
      courseId,
      courseCanonicalId,
      courseEco,
      isWhatIfMode,
      language,
    });
  }

  // Case D: Any `openingKnowledge.ts` hit (e.g. 1. d4, 1. c4, 1. Nf3)
  if (bestKnowledgeHit) {
    return buildProfileFromKnowledge({
      knowledge: bestKnowledgeHit.knowledge,
      eco: lichessMatch?.eco,
      courseId,
      courseCanonicalId,
      courseEco,
      isWhatIfMode,
      language,
      source: 'knowledge_curated',
    });
  }

  // Case E: Bundled ECO DB hit (e.g., 1. b4, 1. g4, 1. f4, or any of 3,800+ lines)
  if (lichessMatch) {
    const interpreted = interpretLichessOpeningEntry({
      match: lichessMatch,
      fenAfter: fenHistory[lichessMatch.plyDepth - 1] || currentFen,
      san: sanHistory[lichessMatch.plyDepth - 1],
    });
    return buildProfileFromKnowledge({
      knowledge: interpreted,
      eco: lichessMatch.eco,
      courseId,
      courseCanonicalId,
      courseEco,
      isWhatIfMode,
      language,
      source: 'lichess_db',
    });
  }

  // Case F: Rare first-move opening not in any DB (e.g., 1. h4 or 1. Na3)
  const firstSan = sanHistory[0] || '';
  return {
    canonicalId: `rare_line_${firstSan.toLowerCase().replace(/[^a-z0-9]/g, '') || 'custom'}`,
    eco: 'A00',
    name:
      language === 'ar'
        ? `خط جانبي نادر (${firstSan})`
        : `Unusual Sideline (${firstSan})`,
    familyName: language === 'ar' ? 'خط غير قياسي' : 'Irregular Opening',
    idea:
      language === 'ar'
        ? 'بداية غير قياسية خارج الخطوط الرئيسية؛ اعتمد على المبادئ الأساسية للوسط والانتشار.'
        : 'Irregular move outside standard theory; rely on core central control and development.',
    trumps:
      language === 'ar'
        ? 'الأبيض يخرج عن النظرية المعتادة، والأسود يسيطر على الوسط بحرية بـ d5 أو e5.'
        : 'White sidesteps theory; Black freely claims the center with d5 or e5 and smooth development.',
    isTransposed: Boolean(isWhatIfMode),
    source: 'course_default',
  };
}

// =========================================================================
// LAYER 2: LIVE BOARD SHAPE ANALYZER (100% OFFLINE FOR ANY FEN POSITION)
// =========================================================================

const FILE_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

interface PieceLoc {
  type: PieceSymbol;
  color: Color;
  file: number; // 0..7 (a..h)
  rank: number; // 1..8
  square: Square;
}

interface ParsedBoardState {
  whitePawnsByFile: number[][];
  blackPawnsByFile: number[][];
  whitePieces: PieceLoc[];
  blackPieces: PieceLoc[];
  whiteKing: PieceLoc | null;
  blackKing: PieceLoc | null;
  castlingField: string;
  chess: Chess;
}

function parseBoardState(fen: string): ParsedBoardState | null {
  try {
    const chess = new Chess(fen);
    const board = chess.board();
    const whitePawnsByFile: number[][] = Array.from({ length: 8 }, () => []);
    const blackPawnsByFile: number[][] = Array.from({ length: 8 }, () => []);
    const whitePieces: PieceLoc[] = [];
    const blackPieces: PieceLoc[] = [];
    let whiteKing: PieceLoc | null = null;
    let blackKing: PieceLoc | null = null;

    for (let r = 0; r < 8; r++) {
      const rank = 8 - r;
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (!cell) continue;
        const sq = `${FILE_LETTERS[f]}${rank}` as Square;
        const loc: PieceLoc = {
          type: cell.type,
          color: cell.color,
          file: f,
          rank,
          square: sq,
        };
        if (cell.color === 'w') {
          whitePieces.push(loc);
          if (cell.type === 'p') whitePawnsByFile[f].push(rank);
          if (cell.type === 'k') whiteKing = loc;
        } else {
          blackPieces.push(loc);
          if (cell.type === 'p') blackPawnsByFile[f].push(rank);
          if (cell.type === 'k') blackKing = loc;
        }
      }
    }

    const castlingField = fen.trim().split(/\s+/)[2] || '-';
    return {
      whitePawnsByFile,
      blackPawnsByFile,
      whitePieces,
      blackPieces,
      whiteKing,
      blackKing,
      castlingField,
      chess,
    };
  } catch {
    return null;
  }
}

function hasPawnOn(
  pawnsByFile: number[][],
  file: number,
  rank: number
): boolean {
  if (file < 0 || file > 7) return false;
  return pawnsByFile[file].includes(rank);
}

function hasCentralPawnTension(state: ParsedBoardState): boolean {
  // Check if any pawn on c/d/e/f attacks an enemy pawn on c4, d4, e4, c5, d5, e5
  const { whitePawnsByFile, blackPawnsByFile } = state;
  for (let wf = 2; wf <= 5; wf++) {
    for (const wr of whitePawnsByFile[wf]) {
      const targetRank = wr + 1;
      if (targetRank < 4 || targetRank > 5) continue;
      for (const df of [-1, 1]) {
        const bf = wf + df;
        if (bf >= 2 && bf <= 4 && hasPawnOn(blackPawnsByFile, bf, targetRank)) {
          return true;
        }
      }
    }
  }
  for (let bf = 2; bf <= 5; bf++) {
    for (const br of blackPawnsByFile[bf]) {
      const targetRank = br - 1;
      if (targetRank < 4 || targetRank > 5) continue;
      for (const df of [-1, 1]) {
        const wf = bf + df;
        if (wf >= 2 && wf <= 4 && hasPawnOn(whitePawnsByFile, wf, targetRank)) {
          return true;
        }
      }
    }
  }
  return false;
}

function detectCenterBadge(
  state: ParsedBoardState,
  language: AppLanguage
): BoardShapeBadge {
  const { whitePawnsByFile, blackPawnsByFile } = state;

  const wD = whitePawnsByFile[3];
  const bD = blackPawnsByFile[3];
  const wE = whitePawnsByFile[4];
  const bE = blackPawnsByFile[4];
  const wC = whitePawnsByFile[2];
  const bC = blackPawnsByFile[2];

  const dFileTotal = wD.length + bD.length;
  const eFileTotal = wE.length + bE.length;

  // 1. Open Center: either central file (d or e) is completely pawnless,
  //    OR both d and e files have already traded pawns (<= 1 pawn on each central file, e.g. IQP open center)
  if (dFileTotal === 0 || eFileTotal === 0 || (dFileTotal <= 1 && eFileTotal <= 1)) {
    return {
      id: 'center_open',
      category: 'center',
      label: language === 'ar' ? 'وسط مفتوح' : 'Open Center',
    };
  }

  // 2. Central Tension: active central pawn-on-pawn capture available
  if (hasCentralPawnTension(state)) {
    return {
      id: 'center_tension',
      category: 'center',
      label: language === 'ar' ? 'توتر في الوسط' : 'Central Tension',
    };
  }

  // 3. Closed / Locked Center:
  //    No tension, both sides retain d & e pawns, and at least one central file is directly rammed
  //    while the neighboring central file is also committed/blocked (e.g. d3/e4 vs d6/e5, or d4/e5 vs d5/e6)
  const dRammed = wD.some((wr) => bD.some((br) => wr + 1 === br));
  const eRammed = wE.some((wr) => bE.some((br) => wr + 1 === br));
  const cRammed = wC.some((wr) => bC.some((br) => wr + 1 === br));

  const dCommitted = wD.some((r) => r >= 3) && bD.some((r) => r <= 6);
  const eCommitted = wE.some((r) => r >= 3) && bE.some((r) => r <= 6);

  if (
    (dRammed && eRammed) ||
    (dRammed && (cRammed || eCommitted)) ||
    (eRammed && dCommitted)
  ) {
    return {
      id: 'center_closed',
      category: 'center',
      label: language === 'ar' ? 'وسط مغلق' : 'Closed Center',
    };
  }

  // 4. Semi-Open Center: at least one of files c, d, e is half-open (one color has pawn(s), other has 0)
  const isHalfOpen = (f: number) =>
    (whitePawnsByFile[f].length > 0 && blackPawnsByFile[f].length === 0) ||
    (blackPawnsByFile[f].length > 0 && whitePawnsByFile[f].length === 0);

  if (isHalfOpen(3) || isHalfOpen(4) || isHalfOpen(2)) {
    return {
      id: 'center_semi_open',
      category: 'center',
      label: language === 'ar' ? 'وسط شبه مفتوح' : 'Semi-Open Center',
    };
  }

  // 5. Uncommitted Starting Center: no c/d/e/f pawn has reached rank 4 (White) or 5 (Black)
  let anyCenterAdvanced = false;
  for (let f = 2; f <= 5; f++) {
    if (
      whitePawnsByFile[f].some((r) => r >= 4) ||
      blackPawnsByFile[f].some((r) => r <= 5)
    ) {
      anyCenterAdvanced = true;
      break;
    }
  }
  if (!anyCenterAdvanced) {
    return {
      id: 'center_uncommitted',
      category: 'center',
      label: language === 'ar' ? 'وسط هادئ في البداية' : 'Uncommitted Center',
    };
  }

  // 6. Symmetrical vs Asymmetric Flexible Center
  const symmetricalCentral =
    wD.length === bD.length &&
    wE.length === bE.length &&
    wC.length === bC.length &&
    wD.every((r, idx) => r + bD[idx] === 9) &&
    wE.every((r, idx) => r + bE[idx] === 9) &&
    wC.every((r, idx) => r + bC[idx] === 9);

  if (symmetricalCentral) {
    return {
      id: 'center_symmetrical',
      category: 'center',
      label: language === 'ar' ? 'وسط متماثل' : 'Symmetrical Center',
    };
  }

  return {
    id: 'center_asymmetric',
    category: 'center',
    label: language === 'ar' ? 'وسط مرن غير متماثل' : 'Asymmetric Center',
  };
}

type CastledSide = 'kingside' | 'queenside' | null;

function detectCastledSide(
  king: PieceLoc | null,
  color: Color,
  castlingField: string
): CastledSide {
  if (!king) return null;
  if (color === 'w') {
    const canK = castlingField.includes('K');
    const canQ = castlingField.includes('Q');
    if (king.rank === 1 && (king.file === 6 || king.file === 7) && !canK) {
      return 'kingside';
    }
    if (king.rank === 1 && (king.file === 2 || king.file === 1) && !canQ) {
      return 'queenside';
    }
    return null;
  }
  const canK = castlingField.includes('k');
  const canQ = castlingField.includes('q');
  if (king.rank === 8 && (king.file === 6 || king.file === 7) && !canK) {
    return 'kingside';
  }
  if (king.rank === 8 && (king.file === 2 || king.file === 1) && !canQ) {
    return 'queenside';
  }
  return null;
}

function hasOppositeColorBishopPair(pieces: readonly PieceLoc[]): boolean {
  let hasLight = false;
  let hasDark = false;
  for (const p of pieces) {
    if (p.type !== 'b') continue;
    const isLight = (p.file + p.rank) % 2 === 1;
    if (isLight) hasLight = true;
    else hasDark = true;
  }
  return hasLight && hasDark;
}

function countDevelopedMinorPieces(
  pieces: readonly PieceLoc[],
  color: Color
): number {
  const homeRank = color === 'w' ? 1 : 8;
  let count = 0;
  for (const p of pieces) {
    if (p.type !== 'n' && p.type !== 'b') continue;
    const isHomeKnight = p.type === 'n' && p.rank === homeRank && (p.file === 1 || p.file === 6);
    const isHomeBishop = p.type === 'b' && p.rank === homeRank && (p.file === 2 || p.file === 5);
    if (!isHomeKnight && !isHomeBishop) {
      count++;
    }
  }
  return count;
}

function findIsolatedPawnFiles(pawnsByFile: number[][]): number[] {
  const isolated: number[] = [];
  for (let f = 0; f < 8; f++) {
    if (pawnsByFile[f].length === 0) continue;
    const leftCount = f > 0 ? pawnsByFile[f - 1].length : 0;
    const rightCount = f < 7 ? pawnsByFile[f + 1].length : 0;
    if (leftCount === 0 && rightCount === 0) {
      isolated.push(f);
    }
  }
  return isolated;
}

function findDoubledPawnFiles(pawnsByFile: number[][]): number[] {
  const doubled: number[] = [];
  for (let f = 0; f < 8; f++) {
    if (pawnsByFile[f].length >= 2) {
      doubled.push(f);
    }
  }
  return doubled;
}

function detectFianchettoSide(state: ParsedBoardState): {
  whiteKingside: boolean;
  whiteQueenside: boolean;
  blackKingside: boolean;
  blackQueenside: boolean;
} {
  const { chess, whitePawnsByFile, blackPawnsByFile } = state;

  const wBg2 = chess.get('g2')?.type === 'b' && chess.get('g2')?.color === 'w';
  const wBb2 = chess.get('b2')?.type === 'b' && chess.get('b2')?.color === 'w';
  const bBg7 = chess.get('g7')?.type === 'b' && chess.get('g7')?.color === 'b';
  const bBb7 = chess.get('b7')?.type === 'b' && chess.get('b7')?.color === 'b';

  // Also detect committed fianchetto pocket (e.g., g6 with g7 empty & Bf8 ready, or g3 with g2 empty & Bf1 ready)
  const wG3Pending =
    !wBg2 &&
    whitePawnsByFile[6].includes(3) &&
    !chess.get('g2') &&
    chess.get('f1')?.type === 'b' &&
    chess.get('f1')?.color === 'w';
  const bG6Pending =
    !bBg7 &&
    blackPawnsByFile[6].includes(6) &&
    !chess.get('g7') &&
    chess.get('f8')?.type === 'b' &&
    chess.get('f8')?.color === 'b';

  return {
    whiteKingside: wBg2 || wG3Pending,
    whiteQueenside: wBb2,
    blackKingside: bBg7 || bG6Pending,
    blackQueenside: bBb7,
  };
}

/**
 * Layer 2 Analyzer: Reads structural, pawn, piece, and king-safety features
 * directly from ANY live chess FEN position (100% offline, zero generic prose).
 * Always returns strictly 2 to 4 prioritized compact badges.
 */
export function analyzeLiveBoardShape(
  fen: string,
  language: AppLanguage
): BoardShapeBadge[] {
  const state = parseBoardState(fen);
  if (!state) {
    return [
      {
        id: 'center_unknown',
        category: 'center',
        label: language === 'ar' ? 'موقف نشط' : 'Active Position',
      },
      {
        id: 'shape_standard',
        category: 'pieces',
        label: language === 'ar' ? 'توازن مبدئي' : 'Balanced Setup',
      },
    ];
  }

  const centerBadge = detectCenterBadge(state, language);
  const candidates: BoardShapeBadge[] = [];

  const whiteCastled = detectCastledSide(state.whiteKing, 'w', state.castlingField);
  const blackCastled = detectCastledSide(state.blackKing, 'b', state.castlingField);

  // 1. Opposite-Side Castling (very high tactical salience)
  if (whiteCastled && blackCastled && whiteCastled !== blackCastled) {
    candidates.push({
      id: 'opposite_castling',
      category: 'king',
      label: language === 'ar' ? 'تبييت متعاكس' : 'Opposite-Side Castling',
    });
  }

  // 2. Maróczy Bind (White pawns on c4 + e4, no White d4/d5 pawn, no Black c-pawn)
  const hasMaroczy =
    hasPawnOn(state.whitePawnsByFile, 2, 4) &&
    hasPawnOn(state.whitePawnsByFile, 4, 4) &&
    !state.whitePawnsByFile[3].some((r) => r >= 4) &&
    state.blackPawnsByFile[2].length === 0;
  if (hasMaroczy) {
    candidates.push({
      id: 'maroczy_bind',
      category: 'pawns',
      label:
        language === 'ar' ? 'طوق ماروتسي (c4+e4)' : 'Maróczy Bind (c4+e4)',
    });
  }

  // 3. Bishop Pair advantage
  const whiteBP = hasOppositeColorBishopPair(state.whitePieces);
  const blackBP = hasOppositeColorBishopPair(state.blackPieces);
  if (blackBP && !whiteBP) {
    candidates.push({
      id: 'bishop_pair_black',
      category: 'pieces',
      label: language === 'ar' ? 'زوج الفيلة للأسود' : 'Black Bishop Pair',
    });
  } else if (whiteBP && !blackBP) {
    candidates.push({
      id: 'bishop_pair_white',
      category: 'pieces',
      label: language === 'ar' ? 'زوج الفيلة للأبيض' : 'White Bishop Pair',
    });
  }

  // 4. Isolated Central Pawn (IQP on d/e file has top structural salience)
  const whiteIsolated = findIsolatedPawnFiles(state.whitePawnsByFile);
  const blackIsolated = findIsolatedPawnFiles(state.blackPawnsByFile);
  const whiteCentralIso = whiteIsolated.find((f) => f === 3 || f === 4);
  const blackCentralIso = blackIsolated.find((f) => f === 3 || f === 4);
  if (whiteCentralIso !== undefined) {
    const fileCh = FILE_LETTERS[whiteCentralIso];
    candidates.push({
      id: 'isolated_pawn_white_center',
      category: 'pawns',
      label:
        language === 'ar'
          ? `بيدق ${fileCh} معزول للأبيض`
          : `White Isolated ${fileCh}-Pawn`,
    });
  } else if (blackCentralIso !== undefined) {
    const fileCh = FILE_LETTERS[blackCentralIso];
    candidates.push({
      id: 'isolated_pawn_black_center',
      category: 'pawns',
      label:
        language === 'ar'
          ? `بيدق ${fileCh} معزول للأسود`
          : `Black Isolated ${fileCh}-Pawn`,
    });
  }

  // 5. Doubled Pawns
  const whiteDoubled = findDoubledPawnFiles(state.whitePawnsByFile);
  const blackDoubled = findDoubledPawnFiles(state.blackPawnsByFile);
  if (blackDoubled.length > 0 && whiteDoubled.length === 0) {
    const fileCh =
      blackDoubled.length === 1 ? FILE_LETTERS[blackDoubled[0]] : '';
    candidates.push({
      id: 'doubled_pawns_black',
      category: 'pawns',
      label:
        language === 'ar'
          ? fileCh
            ? `بيادق ${fileCh} مدبلة للأسود`
            : 'بيادق مدبلة للأسود'
          : fileCh
          ? `Black Doubled ${fileCh}-Pawns`
          : 'Black Doubled Pawns',
    });
  } else if (whiteDoubled.length > 0 && blackDoubled.length === 0) {
    const fileCh =
      whiteDoubled.length === 1 ? FILE_LETTERS[whiteDoubled[0]] : '';
    candidates.push({
      id: 'doubled_pawns_white',
      category: 'pawns',
      label:
        language === 'ar'
          ? fileCh
            ? `بيادق ${fileCh} مدبلة للأبيض`
            : 'بيادق مدبلة للأبيض'
          : fileCh
          ? `White Doubled ${fileCh}-Pawns`
          : 'White Doubled Pawns',
    });
  } else if (whiteDoubled.length > 0 && blackDoubled.length > 0) {
    candidates.push({
      id: 'doubled_pawns_both',
      category: 'pawns',
      label: language === 'ar' ? 'بيادق مدبلة للطرفين' : 'Mutual Doubled Pawns',
    });
  }

  // 6. Fianchetto structure
  const fianchetto = detectFianchettoSide(state);
  const whiteHasFianchetto = fianchetto.whiteKingside || fianchetto.whiteQueenside;
  const blackHasFianchetto = fianchetto.blackKingside || fianchetto.blackQueenside;
  if (whiteHasFianchetto && blackHasFianchetto) {
    candidates.push({
      id: 'fianchetto_double',
      category: 'pawns',
      label:
        language === 'ar'
          ? 'فيانشيتو مزدوج (g2/g7)'
          : 'Double Fianchetto (g2/g7)',
    });
  } else if (blackHasFianchetto) {
    const sq = fianchetto.blackKingside ? 'g7' : 'b7';
    candidates.push({
      id: 'fianchetto_black',
      category: 'pawns',
      label:
        language === 'ar'
          ? `فيانشيتو للأسود (${sq})`
          : `Black Fianchetto (${sq})`,
    });
  } else if (whiteHasFianchetto) {
    const sq = fianchetto.whiteKingside ? 'g2' : 'b2';
    candidates.push({
      id: 'fianchetto_white',
      category: 'pawns',
      label:
        language === 'ar'
          ? `فيانشيتو للأبيض (${sq})`
          : `White Fianchetto (${sq})`,
    });
  }

  // 6b. Flank Isolated Pawn (lower priority than Doubled Pawns & Fianchetto)
  if (whiteCentralIso === undefined && blackCentralIso === undefined) {
    if (whiteIsolated.length > 0 && blackIsolated.length === 0) {
      candidates.push({
        id: 'isolated_pawn_white',
        category: 'pawns',
        label: language === 'ar' ? 'بيدق معزول للأبيض' : 'White Isolated Pawn',
      });
    } else if (blackIsolated.length > 0 && whiteIsolated.length === 0) {
      candidates.push({
        id: 'isolated_pawn_black',
        category: 'pawns',
        label: language === 'ar' ? 'بيدق معزول للأسود' : 'Black Isolated Pawn',
      });
    }
  }

  // 7. Development Lead (>= 2 developed minor pieces + castling tempo ahead)
  const whiteDev =
    countDevelopedMinorPieces(state.whitePieces, 'w') + (whiteCastled ? 1 : 0);
  const blackDev =
    countDevelopedMinorPieces(state.blackPieces, 'b') + (blackCastled ? 1 : 0);
  if (whiteDev - blackDev >= 2) {
    candidates.push({
      id: 'dev_lead_white',
      category: 'pieces',
      label: language === 'ar' ? 'تفوق انتشار للأبيض' : 'White Development Lead',
    });
  } else if (blackDev - whiteDev >= 2) {
    candidates.push({
      id: 'dev_lead_black',
      category: 'pieces',
      label: language === 'ar' ? 'تفوق انتشار للأسود' : 'Black Development Lead',
    });
  }

  // 8. Lost Castling Rights while opponent still has a queen
  const whiteHasQueen = state.whitePieces.some((p) => p.type === 'q');
  const blackHasQueen = state.blackPieces.some((p) => p.type === 'q');
  const whiteLostCastling =
    !whiteCastled &&
    blackHasQueen &&
    !state.castlingField.includes('K') &&
    !state.castlingField.includes('Q');
  const blackLostCastling =
    !blackCastled &&
    whiteHasQueen &&
    !state.castlingField.includes('k') &&
    !state.castlingField.includes('q');

  if (whiteLostCastling) {
    candidates.push({
      id: 'lost_castling_white',
      category: 'king',
      label: language === 'ar' ? 'ملك الأبيض بلا تبييت' : 'White Lost Castling',
    });
  } else if (blackLostCastling) {
    candidates.push({
      id: 'lost_castling_black',
      category: 'king',
      label: language === 'ar' ? 'ملك الأسود بلا تبييت' : 'Black Lost Castling',
    });
  }

  // 9. Castled King Safety (when not opposite-side castling)
  if (whiteCastled && blackCastled && whiteCastled === blackCastled) {
    candidates.push({
      id: 'castled_both',
      category: 'king',
      label: language === 'ar' ? 'الملكان مبيّتان بأمان' : 'Both Kings Castled',
    });
  } else if (blackCastled && !whiteCastled) {
    candidates.push({
      id: 'castled_black',
      category: 'king',
      label: language === 'ar' ? 'الأسود مبيّت بأمان' : 'Black King Castled',
    });
  } else if (whiteCastled && !blackCastled) {
    candidates.push({
      id: 'castled_white',
      category: 'king',
      label: language === 'ar' ? 'الأبيض مبيّت بأمان' : 'White King Castled',
    });
  }

  // 10. Wing Expansion / Space
  const whiteKingsidePush =
    (hasPawnOn(state.whitePawnsByFile, 5, 4) ||
      hasPawnOn(state.whitePawnsByFile, 5, 5) ||
      hasPawnOn(state.whitePawnsByFile, 6, 4)) &&
    (hasPawnOn(state.whitePawnsByFile, 4, 4) ||
      hasPawnOn(state.whitePawnsByFile, 4, 5));
  const blackQueensidePush =
    state.blackPawnsByFile[1].some((r) => r <= 5) ||
    (state.blackPawnsByFile[0].some((r) => r <= 5) &&
      state.blackPawnsByFile[2].some((r) => r <= 5));
  const whiteQueensidePush =
    state.whitePawnsByFile[1].some((r) => r >= 4) ||
    state.whitePawnsByFile[2].some((r) => r >= 5);

  if (whiteKingsidePush) {
    candidates.push({
      id: 'wing_white_kingside',
      category: 'pawns',
      label:
        language === 'ar'
          ? 'توسع للأبيض بجناح الملك'
          : 'White Kingside Push',
    });
  } else if (blackQueensidePush) {
    candidates.push({
      id: 'wing_black_queenside',
      category: 'pawns',
      label:
        language === 'ar'
          ? 'توسع للأسود بجناح الوزير'
          : 'Black Queenside Expansion',
    });
  } else if (whiteQueensidePush) {
    candidates.push({
      id: 'wing_white_queenside',
      category: 'pawns',
      label:
        language === 'ar'
          ? 'توسع للأبيض بجناح الوزير'
          : 'White Queenside Space',
    });
  }

  // Truthful early-opening fallback ONLY if zero structural/piece/king badges fired yet
  if (candidates.length === 0) {
    const blackPressesD4 =
      hasPawnOn(state.blackPawnsByFile, 2, 5) ||
      state.blackPieces.some((p) => p.type === 'n' && p.square === 'c6');
    const anyPieceDeveloped = whiteDev > 0 || blackDev > 0;
    if (blackPressesD4) {
      candidates.push({
        id: 'early_d4_fight',
        category: 'pawns',
        label:
          language === 'ar'
            ? 'ضغط الأسود على مربع d4'
            : 'Black Pressures d4',
      });
    } else if (anyPieceDeveloped) {
      candidates.push({
        id: 'early_development',
        category: 'pieces',
        label:
          language === 'ar'
            ? 'انتشار مبكر في الوسط'
            : 'Early Central Development',
      });
    } else {
      candidates.push({
        id: 'initial_balance',
        category: 'pieces',
        label:
          language === 'ar'
            ? 'بداية متكافئة قبل الانتشار'
            : 'Balanced Starting Setup',
      });
    }
  }

  // Cap strictly to 2..4 badges total (1 Center + up to 3 top verified structural/piece/king badges)
  return [centerBadge, ...candidates.slice(0, 3)];
}

/**
 * Combined entry point used by `OpeningPositionShapeCard` to compute both
 * Layer 1 (Opening & Transposition Profile) and Layer 2 (Live Board Shape Badges).
 */
export function analyzeOpeningAndBoardShape(
  params: ResolveOpeningProfileParams
): OpeningAndShapeAnalysis {
  return {
    opening: resolveOpeningProfile(params),
    shapeBadges: analyzeLiveBoardShape(params.currentFen, params.language),
  };
}

import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { AppLanguage, PlayerColor } from '../types/chess';
import {
  BilingualText,
  OpeningCourse,
  OpeningMoveNode,
} from '../data/openings/types';
import { hashCoachSeed } from './playerCoachProfile';

export const CURRENT_OPENING_NARRATIVE_VERSION = 2;

// ============================================================================
// 1. Tone Guard & Anti-Robotic Phrase Filter (AR + EN)
// ============================================================================

export const FORBIDDEN_ROBOTIC_PATTERNS_AR: readonly RegExp[] = [
  /تحكم كامل/,
  /سيطرة مطلقة/,
  /نقلة ساحقة/,
  /تنسيق مذهل/,
  /أداء خارق/,
  /سلاح فتاك/,
  /ضربة قاتلة/,
  /تطوير الحصان إلى/,
  /تحريك الفيل إلى/,
  /تطوير الفيل إلى/,
  /نقلة قوية تطور/,
  /أفضلية كبيرة وتفوقاً حاسماً/,
  /تمنحك تنسيقاً ممتازاً وسيطرة على الوسط/,
];

export const FORBIDDEN_ROBOTIC_PATTERNS_EN: readonly RegExp[] = [
  /\bkiller move\b/i,
  /\btotal command\b/i,
  /\bcrushing move\b/i,
  /\bamazing coordination\b/i,
  /\bsuperhuman\b/i,
  /\bdevelops? the knight to\b/i,
  /\bmoves? the bishop to\b/i,
  /\bdevelops? the bishop to\b/i,
  /\bstrong move that develops\b/i,
  /\bhuge advantage and decisive edge\b/i,
  /\bexcellent coordination and central control\b/i,
];

export function containsForbiddenRoboticPhrase(
  text: string,
  language: AppLanguage
): boolean {
  const patterns =
    language === 'ar'
      ? FORBIDDEN_ROBOTIC_PATTERNS_AR
      : FORBIDDEN_ROBOTIC_PATTERNS_EN;
  return patterns.some((re) => re.test(text));
}

function normalizeForDedupe(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,،؛:!؟?\-—()[\]"'`«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractOpenerKey(text: string): string {
  const words = normalizeForDedupe(text).split(' ').filter(Boolean);
  return words.slice(0, 3).join(' ');
}

function ensureSentenceEnd(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/[.!؟?]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

// ============================================================================
// 2. Opening-Theme Strategic Knowledge Layer (100% Offline)
// ============================================================================

export type OpeningThemeFamilyId =
  | 'sicilian_rossolimo'
  | 'sicilian_moscow'
  | 'sicilian_closed'
  | 'sicilian_alapin'
  | 'sicilian_open'
  | 'sicilian_general'
  | 'caro_kann'
  | 'french'
  | 'italian'
  | 'ruy_lopez'
  | 'scotch_vienna_petrov'
  | 'queens_gambit'
  | 'slav'
  | 'london_system'
  | 'kings_indian_pirc'
  | 'grunfeld'
  | 'nimzo_qindian_catalan'
  | 'english_reti'
  | 'dutch_bird'
  | 'general_classical';

interface ThemeMoveMotif {
  color: PlayerColor;
  /** Normalized SAN without +/# (e.g. 'Bb5', 'g6', 'dxc6', 'O-O') */
  san: string;
  /** Optional UCI constraint (e.g. 'f8g7') */
  uci?: string;
  /** Optional board/history predicate to ensure contextual accuracy */
  when?: (ctx: {
    chessBefore: Chess;
    chessAfter: Chess;
    sanHistory: readonly string[];
    prevSan?: string;
  }) => boolean;
  conceptTag: string;
  ar: string;
  en: string;
}

export interface OpeningThemeProfile {
  id: OpeningThemeFamilyId;
  keySquares: readonly string[];
  targetBreaksWhite: readonly string[];
  targetBreaksBlack: readonly string[];
  coreIdeaAr: string;
  coreIdeaEn: string;
  motifs: readonly ThemeMoveMotif[];
}

function stripSanSuffix(san: string): string {
  return (san || '').replace(/[+#!?]+$/g, '').trim();
}

const OPENING_THEME_PROFILES: Record<OpeningThemeFamilyId, OpeningThemeProfile> = {
  sicilian_rossolimo: {
    id: 'sicilian_rossolimo',
    keySquares: ['d5', 'd4', 'c6', 'e5'],
    targetBreaksWhite: ['d4', 'c3', 'e5'],
    targetBreaksBlack: ['d5', 'e5', 'f5'],
    coreIdeaAr:
      'تفريعة روسوليمو تقوم على الصراع المرن حول هيكل بيادق جناح الوزير وقيمة زوج الفيلة، مع معركة مبكرة على مربعي d4 وd5.',
    coreIdeaEn:
      'The Rossolimo revolves around queenside pawn-structure trade-offs versus the bishop pair, alongside an early struggle over d4 and d5.',
    motifs: [
      {
        color: 'white',
        san: 'Bb5',
        conceptTag: 'rossolimo_c6_pressure',
        ar: 'تضغط مبكراً على حصان c6 لتقويض دفاعه عن مربعي d4 وe5، وتفتح خيار إضعاف هيكل بيادق الأسود عبر تكسير Bxc6 في التوقيت المناسب.',
        en: 'Applies immediate pressure to the c6 knight defending d4 and e5, keeping the option to damage Black’s structure with Bxc6.',
      },
      {
        color: 'black',
        san: 'g6',
        conceptTag: 'rossolimo_fianchetto_prep',
        ar: 'تحضّر فيل المربعات السوداء للضغط على مربع d4 من الوتر الطويل وتُسرّع التبييت، دون الالتزام المبكر بـ e6 أو d6 قبل أن يحسم الأبيض قراره تجاه c6.',
        en: 'Prepares long-diagonal pressure on d4 and quick castling without committing to e6 or d6 before White declares intentions on c6.',
      },
      {
        color: 'black',
        san: 'e6',
        conceptTag: 'rossolimo_e6_flexibility',
        ar: 'تحمي مربع d5 وتفتح الطريق أمام فيل المربعات السوداء، وتُبقي خيار الرد بـ Nge7 لتفادي أي بيادق مزدوجة مزعجة على عمود c.',
        en: 'Covers d5 and frees the dark-squared bishop while keeping Nge7 ready to avoid awkward doubled c-pawns.',
      },
      {
        color: 'white',
        san: 'Bxc6',
        conceptTag: 'rossolimo_bishop_trade',
        ar: 'تقايض زوج الفيلة مقابل إضعاف هيكل بيادق الأسود على جناح الوزير ببيادق مزدوجة على عمود c، وتنتقل المعركة بعدها للسيطرة على الوسط.',
        en: 'Trades the bishop pair to saddle Black with doubled c-pawns, shifting the battle toward static structural targets and central space.',
      },
      {
        color: 'black',
        san: 'dxc6',
        conceptTag: 'rossolimo_recapture_dxc6',
        ar: 'تستعيد نحو الخارج لفتح عمود d والوتر أمام فيل c8 فوراً، مع التعويض بزوج الفيلة والنشاط السريع مقابل البيادق المزدوجة.',
        en: 'Recaptures away from the center to open the d-file and c8-bishop immediately, leaning on the bishop pair and swift activity to offset the doubled pawns.',
      },
      {
        color: 'black',
        san: 'bxc6',
        conceptTag: 'rossolimo_recapture_bxc6',
        ar: 'تستعيد نحو الوسط لتعزيز السيطرة على مربع d5 وفتح عمود b للرخ، محوّلاً البيادق المزدوجة إلى كتلة مركزية يصعب اختراقها.',
        en: 'Recaptures toward the center to reinforce d5 and open the b-file, turning the doubled pawns into a sturdy central shield.',
      },
      {
        color: 'black',
        san: 'Bg7',
        conceptTag: 'fianchetto_diagonal_d4',
        ar: 'تضع الفيل على الوتر الطويل للضغط المبكر على مربع d4، وتهيّئ التبييت السريع قبل أن يفتح الأبيض الوسط.',
        en: 'Places the bishop on the long diagonal to pressure d4 early and clears the way to castle before White opens the center.',
      },
      {
        color: 'white',
        san: 'O-O',
        conceptTag: 'king_safety_castle',
        ar: 'تؤمّن الملك سريعاً خارج عمود e وتُشرك الرخ في دعم خطة الوسط بـ Re1 أو c3 ثم d4.',
        en: 'Tucks the king off the e-file and brings the rook into position to back a Re1 or c3-d4 central push.',
      },
      {
        color: 'white',
        san: 'Re1',
        conceptTag: 'rook_e_file_support',
        ar: 'تؤمّن بيدق e4 بشكل استباقي وتُجهّز لدفع c3 وd4 أو التقدم بـ e5 دون ترك ثغرات على عمود الملك.',
        en: 'Overprotects e4 proactively and clears the way for c3-d4 or e5 without leaving tactical looseness on the e-file.',
      },
      {
        color: 'white',
        san: 'c3',
        conceptTag: 'center_break_prep_d4',
        ar: 'تحضّر للسيطرة على الوسط عبر كسر d4، وتوفّر لفيل b5 مربع تراجع مريح عند c2 إن لاحقه الأسود لاحقاً.',
        en: 'Prepares to claim the center with d4 while carving out a comfortable c2 retreat for the b5 bishop.',
      },
      {
        color: 'black',
        san: 'Nf6',
        conceptTag: 'counter_e4_pressure',
        ar: 'تضغط فوراً على بيدق e4 وتُكمل تحضير التبييت؛ التأخر هنا يمنح الأبيض فرصة فتح الوسط بـ d4 قبل أن يؤمّن ملكك.',
        en: 'Challenges the e4 pawn directly while finishing castling prep; delaying gives White time to open the center with d4 first.',
      },
      {
        color: 'black',
        san: 'e5',
        conceptTag: 'rossolimo_d4_clamp',
        ar: 'تنتزع السيطرة على مربع d4 وتغلق الوسط مؤقتاً، مع فتح الطريق أمام الحصان إلى e7 دون إغلاق وتر فيل g7.',
        en: 'Clamps down on d4 and stabilizes the center, leaving the long diagonal clear for the g7 bishop as the knight heads to e7.',
      },
      {
        color: 'white',
        san: 'd3',
        conceptTag: 'solid_e4_support',
        ar: 'تدعم بيدق e4 بصلابة وتفتح الوتر لفيل c1، مع الإبقاء على مرونة التحضير لاحقاً لـ c3-d4 أو هجوم جناح الملك.',
        en: 'Reinforces e4 solidly and frees the c1 bishop while keeping both c3-d4 and kingside expansion flexible.',
      },
      {
        color: 'black',
        san: 'O-O',
        conceptTag: 'king_safety_castle',
        ar: 'تؤمّن الملك قبل تصاعد التوتر في الوسط، وتُحرّر الرخ للمشاركة على عمود e أو دعم كسر d5 لاحقاً.',
        en: 'Secures the king before central tension peaks, freeing the rook to join along the e-file or back a future d5 break.',
      },
    ],
  },

  sicilian_moscow: {
    id: 'sicilian_moscow',
    keySquares: ['d5', 'd4', 'e5', 'c4'],
    targetBreaksWhite: ['c4', 'd4', 'e5'],
    targetBreaksBlack: ['d5', 'b5', 'e5'],
    coreIdeaAr:
      'تفريعة موسكو (Bb5+) تسعى لإحراج تنسيق قطع الأسود مبكراً مع إمكانية مقايضة الفيلة السوداء والسيطرة على مربع d5 أو تشكيل طوق ماروتسي بـ c4.',
    coreIdeaEn:
      'The Moscow Variation (Bb5+) disrupts Black’s coordination early, often trading dark-squared bishops to contest d5 or build a c4 Maroczy structure.',
    motifs: [
      {
        color: 'white',
        san: 'Bb5',
        conceptTag: 'moscow_check_disruption',
        ar: 'تكش الملك مبكراً لتجبر الأسود على حسم طريقة تغطية الكش، مما يتيح مقايضة الفيلة السوداء أو كسب مساحة بـ c4 لاحقاً.',
        en: 'Delivers an early check to force a structural concession, opening options to trade dark-squared bishops or establish a c4 bind.',
      },
      {
        color: 'black',
        san: 'Bd7',
        conceptTag: 'moscow_bd7_trade',
        ar: 'تقترح تكسير الفيلة السوداء لتخفيف الضغط عن المساحة الضيقة لدى الأسود، دون إغلاق طريق حصان b8.',
        en: 'Offers a trade of dark-squared bishops to ease Black’s slight space squeeze without blocking the queenside knight.',
      },
      {
        color: 'black',
        san: 'Nd7',
        conceptTag: 'moscow_nd7_keep_bishops',
        ar: 'تُبقي على الفيلة فوق الرقعة وتتفادى إضعاف هيكل البيادق، تمهيداً لإعادة التموضع نحو f6 والضغط على الوسط.',
        en: 'Keeps the bishops on the board and preserves an intact pawn structure while planning to reroute the knight via f6.',
      },
      {
        color: 'white',
        san: 'Bxd7',
        conceptTag: 'moscow_bishop_swap',
        ar: 'تُزيل الفيل المدافع عن المربعات الفاتحة وتفسح المجال لإعداد هيكل c4-d4 المستقر على الوسط.',
        en: 'Removes Black’s light-square defender and clears the path for a controlled c4-d4 central clamp.',
      },
      {
        color: 'white',
        san: 'c4',
        conceptTag: 'maroczy_d5_clamp',
        ar: 'تُحكم القبضة على مربع d5 وتمنع الأسود من كسر الوسط السهل بـ d5، وهو جوهر هيكل ماروتسي في موسكو.',
        en: 'Clamps down on d5 to deter Black’s freeing d5 break, establishing the signature Maroczy bind.',
      },
    ],
  },

  sicilian_closed: {
    id: 'sicilian_closed',
    keySquares: ['d5', 'd4', 'f5', 'b5'],
    targetBreaksWhite: ['f4', 'f5', 'd4'],
    targetBreaksBlack: ['b5', 'b4', 'd5'],
    coreIdeaAr:
      'الصقلي المغلق معركة أجنحة متعاكسة: الأبيض يحضّر لهجوم جناح الملك بـ f4-f5، بينما يضغط الأسود على جناح الوزير والوتر الطويل نحو d4 وb4.',
    coreIdeaEn:
      'The Closed Sicilian is an opposite-wing race: White builds a kingside f4-f5 storm while Black presses down the long diagonal and queenside with b5-b4.',
    motifs: [
      {
        color: 'white',
        san: 'Nc3',
        conceptTag: 'closed_sicilian_d5_control',
        ar: 'تثبّت السيطرة على مربع d5 وتتجنب تعقيدات الصقلي المفتوح، تمهيداً لبناء هادئ بـ g3 وBg2 أو هجوم بـ f4.',
        en: 'Reinforces d5 while sidestepping Open Sicilian theory, preparing a quiet g3-Bg2 buildup or kingside f4 expansion.',
      },
      {
        color: 'black',
        san: 'g6',
        conceptTag: 'fianchetto_diagonal_d4',
        ar: 'تجهّز الفيل على الوتر الطويل لمراقبة مربعي d4 وc3 مباشرة وتهيّئ التبييت الآمن على جناح الملك.',
        en: 'Prepares the long-diagonal bishop to eye d4 and c3 directly while setting up safe kingside castling.',
      },
      {
        color: 'black',
        san: 'Bg7',
        conceptTag: 'fianchetto_diagonal_d4',
        ar: 'تضع الفيل على الوتر الطويل للضغط المبكر على مربع d4 وعمود c3، وتهيّئ التبييت السريع قبل أن يتقدم الأبيض في جناح الملك.',
        en: 'Anchors the bishop on the long diagonal to target d4 and c3 early, clearing the way to castle before White’s kingside push.',
      },
      {
        color: 'black',
        san: 'Rb8',
        conceptTag: 'queenside_b5_prep',
        ar: 'تُخرج الرخ من وتر فيل g2 وتدعم مباشرةً اندفاع b5-b4 لزعزعة حصان c3 وفتح خطوط على جناح الوزير.',
        en: 'Steps off the g2 diagonal and backs up the b5-b4 push to dislodge White’s c3 knight and open queenside lines.',
      },
      {
        color: 'black',
        san: 'b5',
        conceptTag: 'queenside_expansion_b5',
        ar: 'تبدأ الهجوم المضاد على جناح الوزير وتهدد بدفع b4 لإبعاد حصان c3 عن حماية الوسط.',
        en: 'Launches queenside counterplay, threatening b4 to drive the c3 knight away from central squares.',
      },
      {
        color: 'white',
        san: 'f4',
        conceptTag: 'kingside_f4_expansion',
        ar: 'تكسب مساحة على جناح الملك وتجهّز لاقتحام f5 وفتح عمود f للرخ بمجرد أن يبيّت الأسود.',
        en: 'Claims kingside space and prepares the f5 push to pry open the f-file once Black castles.',
      },
    ],
  },

  sicilian_alapin: {
    id: 'sicilian_alapin',
    keySquares: ['d4', 'd5', 'e5'],
    targetBreaksWhite: ['d4', 'e5'],
    targetBreaksBlack: ['d5', 'cxd4', 'e6'],
    coreIdeaAr:
      'تفريعة ألابين (2.c3) تهدف لبناء ثنائي بيدقي قوي في الوسط بـ d4، ويرد الأسود بضربة فورية عبر d5 أو Nf6 لمنع الأبيض من الاستقرار المجاني.',
    coreIdeaEn:
      'The Alapin (2.c3) aims to build a full d4-e4 pawn center, which Black challenges immediately with d5 or Nf6 to deny White effortless space.',
    motifs: [
      {
        color: 'white',
        san: 'c3',
        conceptTag: 'alapin_d4_prep',
        ar: 'تُمهّد لبناء ثنائي مركزي كامل عبر d4 بحيث يتمكن الأبيض من استعادة البيدق ببيدق آخر في الوسط.',
        en: 'Prepares to establish a full pawn center with d4, ensuring White can recapture on d4 with a pawn.',
      },
      {
        color: 'black',
        san: 'd5',
        conceptTag: 'alapin_d5_strike',
        ar: 'تضرب الوسط فوراً قبل أن يثبّت الأبيض بيدقي e4 وd4 معاً، مستغلةً أن بيدق c3 يمنع الحصان من الخروج إلى c3 لمضايقة الوزير.',
        en: 'Strikes the center immediately before White consolidates e4 and d4, exploiting that the c3 pawn denies Nc3.',
      },
      {
        color: 'black',
        san: 'Nf6',
        conceptTag: 'alapin_nf6_counter',
        ar: 'تهاجم بيدق e4 فوراً لتُجبر الأبيض على توضيح موقفه في الوسط بدفع e5 أو الدفاع السلبي.',
        en: 'Attacks e4 immediately, forcing White to clarify the center with e5 or concede a tempo defending the pawn.',
      },
      {
        color: 'white',
        san: 'd4',
        conceptTag: 'central_claim_d4',
        ar: 'تستثمر فكرة c3 لانتزاع المساحة المركزية وفتح الأوتار أمام الفيلين.',
        en: 'Follows through on c3 to claim central space and open diagonals for both bishops.',
      },
    ],
  },

  sicilian_open: {
    id: 'sicilian_open',
    keySquares: ['d5', 'd4', 'e5', 'c5'],
    targetBreaksWhite: ['e5', 'f4', 'g4'],
    targetBreaksBlack: ['d5', 'b5', 'e5'],
    coreIdeaAr:
      'الصقلي المفتوح يمنح الأسود تفوقاً بيدقياً مركزياً وعمود c نصف المفتوح، مقابل تفوق الأبيض في سرعة الانتشار والمبادرة على جناح الملك ومربع d5.',
    coreIdeaEn:
      'The Open Sicilian trades Black’s c-pawn for an extra central pawn and the semi-open c-file, while White fights for rapid piece initiative and the d5 square.',
    motifs: [
      {
        color: 'white',
        san: 'd4',
        conceptTag: 'sicilian_open_break',
        ar: 'تفتح الوسط فوراً قبل أن يكمل الأسود انتشاره، مستعدةً لاستثمار نشاط القطع والمبادرة مقابل عمود c.',
        en: 'Blows open the center while Black is still developing, aiming for piece initiative over structural symmetry.',
      },
      {
        color: 'black',
        san: 'cxd4',
        conceptTag: 'sicilian_center_trade',
        ar: 'تُبدّل بيدق الجناح ببيدق مركزي لتكسب أغلبية بيادق في الوسط وتفتح عمود c لرخاخك لاحقاً.',
        en: 'Trades a flank pawn for a central pawn, securing a central pawn majority and the semi-open c-file.',
      },
      {
        color: 'black',
        san: 'a6',
        conceptTag: 'najdorf_b5_prophylaxis',
        ar: 'تمنع قفزات قطع الأبيض إلى مربع b5 وتحفظ خيار التوسع على جناح الوزير بـ b5 أو الضغط المركزي بـ e5.',
        en: 'Takes away the b5 square from White’s minor pieces while preparing queenside expansion with b5 or central play with e5.',
      },
      {
        color: 'black',
        san: 'e5',
        conceptTag: 'sicilian_e5_space',
        ar: 'تُبعد حصان d4 بتمبو وتكسب مساحة في الوسط، مع استعدادك لحماية مربع d5 بنشاط القطع.',
        en: 'Drives the d4 knight back with tempo and claims central space, counting on active pieces to police the d5 square.',
      },
      {
        color: 'black',
        san: 'g6',
        conceptTag: 'dragon_fianchetto',
        ar: 'تجهّز فيل التنين على القطر الطويل h8-a1 لتوجيه ضغط مباشر نحو الوسط وجناح الوزير.',
        en: 'Prepares the Dragon bishop on the h8-a1 diagonal to aim directly at White’s center and queenside.',
      },
      {
        color: 'white',
        san: 'Be3',
        conceptTag: 'english_attack_setup',
        ar: 'تؤمّن مربع d4 وتُمهّد لإعداد بطارية Qd2-Be3 مع خيار التبييت الطويل والضغط على جناح الملك.',
        en: 'Reinforces d4 and sets up the Be3-Qd2 battery, keeping queenside castling and kingside expansion on the table.',
      },
    ],
  },

  sicilian_general: {
    id: 'sicilian_general',
    keySquares: ['d5', 'd4', 'c5', 'e4'],
    targetBreaksWhite: ['d4', 'f4'],
    targetBreaksBlack: ['d5', 'b5', 'e5'],
    coreIdeaAr:
      'الدفاع الصقلي يرفض التماثل منذ النقلة الأولى ويقاتل على مربع d4 بيدق الجناح، ليبني لعباً غير متماثل غنياً بالخطط المضادة.',
    coreIdeaEn:
      'The Sicilian refuses symmetry on move one, fighting for d4 with a flank pawn to create rich, asymmetrical counterplay.',
    motifs: [
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'sicilian_d4_fight',
        ar: 'تقاتل على مربع d4 منذ النقلة الأولى ببيدق الجناح، وتفتح الطريق أمام معركة غير متماثلة وعمود c نشط لاحقاً.',
        en: 'Contests d4 from move one with a flank pawn, steering the game into an asymmetrical fight with future c-file play.',
      },
    ],
  },

  caro_kann: {
    id: 'caro_kann',
    keySquares: ['d5', 'c5', 'e4', 'f5'],
    targetBreaksWhite: ['c4', 'e5', 'h4'],
    targetBreaksBlack: ['d5', 'c5', 'e6'],
    coreIdeaAr:
      'دفاع كاروكان يبني هيكل بيادق صلباً يدعم d5 مع إخراج فيل c8 خارج السلسلة قبل إغلاقها بـ e6، ثم تقويض وسط الأبيض بكسر c5.',
    coreIdeaEn:
      'The Caro-Kann builds a solid pawn base for d5 while freeing the c8 bishop before playing e6, then undermines White’s center with the c5 break.',
    motifs: [
      {
        color: 'black',
        san: 'c6',
        conceptTag: 'caro_d5_support',
        ar: 'تُحضّر لدفع d5 مدعوماً ببيدق دون حبس فيل المربعات الفاتحة داخل السلسلة كما يحدث في الفرنسي.',
        en: 'Prepares a pawn-supported d5 push while keeping the light-squared bishop free to develop outside the chain.',
      },
      {
        color: 'black',
        san: 'd5',
        conceptTag: 'caro_central_challenge',
        ar: 'تتحدى بيدق e4 مباشرة وتفرض على الأبيض اختيار شكل الوسط: تكسير أو تقدم أو دفاع متوتر.',
        en: 'Challenges e4 directly, forcing White to declare the central structure through an exchange, advance, or defense.',
      },
      {
        color: 'black',
        san: 'Bf5',
        conceptTag: 'caro_bishop_liberation',
        ar: 'تُخرج الفيل خارج سلسلة البيادق قبل دفع e6، لتتجنب الفيل المحبوس وتسيطر على الوتر h7-b1.',
        en: 'Solves the light-squared bishop problem before playing e6, securing active control along the h7-b1 diagonal.',
      },
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'caro_c5_break',
        ar: 'تنفّذ الكسر البيدقي المحوري في الكاروكان لتقويض قاعدة وسط الأبيض على d4 وفتح خطوط لقطعك.',
        en: 'Strikes with the thematic Caro-Kann c5 break to undermine White’s d4 center and liberate your pieces.',
      },
      {
        color: 'black',
        san: 'e6',
        conceptTag: 'caro_d5_chain',
        ar: 'تثبّت هيكل البيادق في الوسط وتفتح الوتر أمام فيل f8 بعد أن ضمنت حرية الفيل الآخر.',
        en: 'Solidifies the central structure and opens the f8 bishop’s diagonal now that the light-squared bishop is free.',
      },
    ],
  },

  french: {
    id: 'french',
    keySquares: ['d4', 'd5', 'c5', 'e5'],
    targetBreaksWhite: ['e5', 'f4', 'c4'],
    targetBreaksBlack: ['c5', 'f6', 'd5'],
    coreIdeaAr:
      'الدفاع الفرنسي يرتكز على الصراع حول سلاسل البيادق: الأبيض يبحث عن مساحة بـ e5 بينما يهدم الأسود قاعدة السلسلة على d4 بكسر c5 والضغط بالقطع.',
    coreIdeaEn:
      'The French centers on pawn-chain warfare: White claims space with e5 while Black chips away at the d4 base using c5 and piece pressure.',
    motifs: [
      {
        color: 'black',
        san: 'e6',
        conceptTag: 'french_d5_prep',
        ar: 'تُمهّد لاحتلال d5 بدعم بيدقي متين، مع القبول المؤقت بمحدودية فيل c8 مقابل صلابة الوسط واللعب المضاد بـ c5.',
        en: 'Prepares a well-supported d5 strike, accepting temporary passivity for the c8 bishop in exchange for a rock-solid base and c5 counterplay.',
      },
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'french_c5_break',
        ar: 'تهاجم قاعدة سلسلة بيادق الأبيض على d4 مباشرة؛ هذا الكسر هو شريان الحياة للأسود في الدفاع الفرنسي.',
        en: 'Attacks the base of White’s pawn chain on d4—the essential counterstrike that keeps Black’s French position alive.',
      },
      {
        color: 'black',
        san: 'Qb6',
        conceptTag: 'french_qb6_pressure',
        ar: 'تُضاعف الضغط على بيدق d4 وتلمّح إلى بيدق b2 في الوقت نفسه، مما يقيّد حركة فيل c1 لدى الأبيض.',
        en: 'Piles extra pressure onto d4 while eyeing b2, tying down White’s queenside bishop.',
      },
      {
        color: 'black',
        san: 'f6',
        conceptTag: 'french_f6_undermine',
        ar: 'تهاجم رأس سلسلة بيادق الأبيض على e5 لفتح عمود f وتفكيك تفوق المساحة في الوسط.',
        en: 'Undermines the tip of White’s e5 pawn chain to open the f-file and dismantle White’s space advantage.',
      },
      {
        color: 'white',
        san: 'e5',
        conceptTag: 'french_space_clamp',
        ar: 'تكسب مساحة واضحة في الوسط وتُبعد حصان f6 عن مربعه الطبيعي، مقابل تحمل مسؤولية الدفاع عن قاعدة d4.',
        en: 'Claims space and denies Black the f6 square, accepting the long-term task of defending the d4 base.',
      },
    ],
  },

  italian: {
    id: 'italian',
    keySquares: ['d4', 'd5', 'f7', 'c4'],
    targetBreaksWhite: ['c3', 'd4', 'b4'],
    targetBreaksBlack: ['d5', 'a6', 'Na5'],
    coreIdeaAr:
      'الافتتاح الإيطالي يدور حول السيطرة على مربعي d4 وf7، والمناورة الصبورة حول بيدقي c3-d3 وتوقيت كسر الوسط بـ d4 أو d5.',
    coreIdeaEn:
      'The Italian revolves around control of d4 and f7, quiet c3-d3 maneuvering, and timing the central d4 or d5 break.',
    motifs: [
      {
        color: 'white',
        san: 'Bc4',
        conceptTag: 'italian_f7_diagonal',
        ar: 'تصوّب الفيل مباشرة نحو أضعف نقطة في معسكر الأسود (f7) وتمنعه من تنفيذ كسر d5 براحة.',
        en: 'Aims directly at Black’s tender f7 square and makes it much harder for Black to achieve a free d5 break.',
      },
      {
        color: 'black',
        san: 'Bc5',
        conceptTag: 'italian_bc5_mirror',
        ar: 'تطابق الضغط على القطر المقابل نحو f2 وتُمهّد للتبييت السريع مع السيطرة المشتركة على مربع d4.',
        en: 'Mirrors the pressure toward f2, clears the kingside for castling, and contests the key d4 square.',
      },
      {
        color: 'white',
        san: 'c3',
        conceptTag: 'italian_c3_plan',
        ar: 'تُحضّر لبناء مركز بيدقي بـ d4 أو تثبيت هيكل c3-d3 المرن مع فتح ممر تراجع آمن لفيل c4 نحو b3.',
        en: 'Supports a future d4 push and creates a safe b3/c2 retreat for the c4 bishop if Black attacks it.',
      },
      {
        color: 'white',
        san: 'd3',
        conceptTag: 'italian_pianissimo_structure',
        ar: 'تؤمّن بيدق e4 بهدوء وتفتح الوتر لفيل c1، محوّلةً اللعب إلى معركة مناورات طويلة حول الوسط وجناح الملك.',
        en: 'Solidifies e4 quietly and frees the c1 bishop, steering the game into a patient maneuvering battle.',
      },
      {
        color: 'black',
        san: 'a6',
        conceptTag: 'italian_a6_retreat',
        ar: 'تفتح لفيل c5 مربع هروب آمن عند a7 وتمنع أي مضايقة بـ Bb5، مع التحضير لتخفيف ضغط جناح الوزير.',
        en: 'Carves out the a7 sanctuary for the c5 bishop and rules out Bb5 pins before White expands on the queenside.',
      },
      {
        color: 'white',
        san: 'd4',
        conceptTag: 'italian_d4_break',
        ar: 'تكسر الوسط في التوقيت النشط لفتح الخطوط قبل أن يُكمل الأسود تنسيق قطعه وتأمين ملكه.',
        en: 'Breaks open the center immediately to open lines before Black fully coordinates and shelters the king.',
      },
    ],
  },

  ruy_lopez: {
    id: 'ruy_lopez',
    keySquares: ['d4', 'e5', 'c3', 'd5'],
    targetBreaksWhite: ['c3', 'd4', 'a4'],
    targetBreaksBlack: ['d5', 'b5', 'c5'],
    coreIdeaAr:
      'الافتتاح الإسباني يفرض ضغطاً طويل المدى على بيدق e5 والوسط، مع مناورات c3-d4 وRe1-Nbd2-Nf1 لدى الأبيض مقابل مرونة الأسود على جناح الوزير.',
    coreIdeaEn:
      'The Ruy Lopez builds lasting pressure against e5 and the center through c3-d4 and Re1-Nbd2-Nf1, while Black fights for queenside counterplay.',
    motifs: [
      {
        color: 'white',
        san: 'Bb5',
        conceptTag: 'ruy_e5_indirect_pressure',
        ar: 'تضغط بشكل غير مباشر على بيدق e5 عبر مضايقة الحصان المدافع عنه في c6، لبدء صراع استراتيجي طويل على الوسط.',
        en: 'Exerts indirect pressure on e5 by targeting its c6 defender, launching a lasting strategic fight for the center.',
      },
      {
        color: 'black',
        san: 'a6',
        conceptTag: 'ruy_morphy_question',
        ar: 'تضع الفيل أمام قرار فوري وتفتح خيار إبعاده لاحقاً بـ b5 لفك الربط المحتمل عن حصان c6.',
        en: 'Puts the question to the b5 bishop right away, gaining the option to break any pin later with b5.',
      },
      {
        color: 'white',
        san: 'Ba4',
        conceptTag: 'ruy_keep_tension',
        ar: 'تحافظ على التوتر والضغط على الوتر الطويل نحو الملك، دون التفريط المبكر في الفيل القوي.',
        en: 'Maintains the diagonal tension without surrendering the strong light-squared bishop prematurely.',
      },
      {
        color: 'white',
        san: 'Re1',
        conceptTag: 'ruy_re1_support',
        ar: 'تُحصّن بيدق e4 فتجعل التهديد على بيدق e5 حقيقياً، وتفرّغ مربع f1 لمناورة الحصان الشهيرة Nbd2-Nf1-Ng3.',
        en: 'Secures e4 so the threat against e5 becomes concrete, while vacating f1 for the classic Nbd2-Nf1-Ng3 maneuver.',
      },
      {
        color: 'white',
        san: 'c3',
        conceptTag: 'ruy_c3_d4_plan',
        ar: 'تُجهّز لاحتلال الوسط بـ d4 وتمنح فيل الإسباني مربع تراجع محمي على c2 عند الحاجة.',
        en: 'Prepares the central d4 advance while reserving the safe c2 square for the Spanish bishop.',
      },
    ],
  },

  scotch_vienna_petrov: {
    id: 'scotch_vienna_petrov',
    keySquares: ['d4', 'e4', 'e5', 'd5'],
    targetBreaksWhite: ['d4', 'f4', 'e5'],
    targetBreaksBlack: ['d5', 'c5', 'f5'],
    coreIdeaAr:
      'تفريع مفتوح حول الوسط المباشر (e4/d4/e5)، حيث يصبح الحفاظ على سرعة الانتشار وتفادي فقدان التمبو أولوية حاسمة.',
    coreIdeaEn:
      'An open central battle over e4, d4, and e5 where development speed and clean tempo management decide the initiative.',
    motifs: [
      {
        color: 'white',
        san: 'd4',
        conceptTag: 'scotch_open_center',
        ar: 'تفتح الوسط فوراً لمنافسة بيدق e5 ومنح القطع الخفيفة حرية حركة سريعة.',
        en: 'Challenges e5 immediately to open the center and give the minor pieces swift scope.',
      },
      {
        color: 'white',
        san: 'f4',
        conceptTag: 'vienna_f4_strike',
        ar: 'تهاجم بيدق e5 من الجناح لفتح عمود f وبناء تفوق مركزي إذا أخطأ الأسود التوقيت.',
        en: 'Strikes e5 from the flank to pry open the f-file and seize central space if Black mistimes the counterplay.',
      },
      {
        color: 'black',
        san: 'd5',
        conceptTag: 'central_counterstrike_d5',
        ar: 'ترد على ضغط الأبيض بضربة مضادة مباشرة في الوسط تمنعه من احتكار المساحة.',
        en: 'Meets White’s initiative with a direct central counterstrike so White cannot monopolize space.',
      },
    ],
  },

  queens_gambit: {
    id: 'queens_gambit',
    keySquares: ['d4', 'd5', 'e4', 'c5'],
    targetBreaksWhite: ['e4', 'cxd5', 'b4'],
    targetBreaksBlack: ['c5', 'e5', 'dxc4'],
    coreIdeaAr:
      'غامبيت الوزير صراع كلاسيكي على مربعي d5 وe4: الأبيض يضغط على الوسط وجناح الوزير بينما يسعى الأسود لتحرير فيل c8 وكسر c5 أو e5.',
    coreIdeaEn:
      'The Queen’s Gambit is a classical battle for d5 and e4: White presses centrally and on the queenside while Black works to free the c8 bishop with c5 or e5.',
    motifs: [
      {
        color: 'white',
        san: 'c4',
        conceptTag: 'qg_c4_challenge',
        ar: 'تهاجم بيدق d5 ببيدق الجناح لتجبر الأسود على التخلي عن الوسط أو قبول التوتر الدائم على d5.',
        en: 'Challenges d5 with a flank pawn, pressuring Black either to yield the center or defend d5 under lasting tension.',
      },
      {
        color: 'black',
        san: 'e6',
        conceptTag: 'qgd_solid_d5',
        ar: 'تُحافظ على وجود بيدق في الوسط على d5 وتفتح الوتر أمام فيل f8 للتبييت السريع والهادئ.',
        en: 'Maintains a pawn foothold on d5 and opens the diagonal for the f8 bishop to castle safely.',
      },
      {
        color: 'white',
        san: 'Bg5',
        conceptTag: 'qgd_pin_f6',
        ar: 'تربط حصان f6 وتزيد الضغط غير المباشر على مربع d5 قبل أن يكمل الأسود فك قيوده.',
        en: 'Pins the f6 knight to intensify indirect pressure on d5 before Black solves the queenside.',
      },
      {
        color: 'black',
        san: 'Be7',
        conceptTag: 'qgd_unpin_castle',
        ar: 'تفك الربط عن حصان f6 وتُنهي التحضير للتبييت دون إضعاف هيكل جناح الملك.',
        en: 'Breaks the pin on f6 and prepares castling without creating kingside pawn weaknesses.',
      },
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'qgd_c5_freeing_break',
        ar: 'تطلق الكسر التحريري في الوسط لتخفيف ضغط الأبيض وفتح خطوط نشطة لقطع جناح الوزير.',
        en: 'Unleashes the freeing central break to relieve White’s pressure and activate the queenside pieces.',
      },
    ],
  },

  slav: {
    id: 'slav',
    keySquares: ['d5', 'c4', 'e4', 'c5'],
    targetBreaksWhite: ['e4', 'e3', 'cxd5'],
    targetBreaksBlack: ['dxc4', 'Bf5', 'c5', 'e5'],
    coreIdeaAr:
      'الدفاع السلافي يدعم بيدق d5 ببيدق c6 ليبقي وتر فيل c8 مفتوحاً، ويوازن بين صلابة الوسط وتوقيت dxc4 أو c5.',
    coreIdeaEn:
      'The Slav supports d5 with c6 so the c8 bishop stays free, balancing central solidity with well-timed dxc4 or c5 breaks.',
    motifs: [
      {
        color: 'black',
        san: 'c6',
        conceptTag: 'slav_c6_support',
        ar: 'تدعم بيدق d5 بصلابة مع إبقاء الوتر مفتوحاً أمام فيل c8 للخروج إلى f5 أو g4 قبل دفع e6.',
        en: 'Reinforces d5 solidly while keeping the c8 bishop’s diagonal open to reach f5 or g4 before e6.',
      },
      {
        color: 'black',
        san: 'Bf5',
        conceptTag: 'slav_bf5_liberation',
        ar: 'تُخرج الفيل خارج سلسلة البيادق في التوقيت الصحيح، لتؤمّن سيطرة مريحة على المربعات الفاتحة قبل إغلاقها بـ e6.',
        en: 'Gets the light-squared bishop outside the pawn chain on time, claiming active light-square control before e6.',
      },
      {
        color: 'black',
        san: 'dxc4',
        conceptTag: 'slav_dxc4_tempo',
        ar: 'تستغل خروج حصان أو فيل الأبيض لتأخذ البيدق في لحظة مناسبة وتكسب مساحة على جناح الوزير أو تحرر مربع d5.',
        en: 'Captures on c4 at a favorable moment to ease central tension and fight for queenside counterplay.',
      },
    ],
  },

  london_system: {
    id: 'london_system',
    keySquares: ['e5', 'd4', 'c5', 'b2'],
    targetBreaksWhite: ['e4', 'c4', 'Ne5'],
    targetBreaksBlack: ['c5', 'e5', 'Qb6'],
    coreIdeaAr:
      'نظام لندن يبني هرماً متماسكاً (c3-d4-e3) بعد إخراج فيل f4 خارج السلسلة مع تثبيت مربع e5، بينما يضغط الأسود عبر c5 وQb6 وتكسير فيل f4.',
    coreIdeaEn:
      'The London builds a sturdy c3-d4-e3 pyramid after placing the bishop on f4 and fighting for e5, while Black counters with c5, Qb6, and challenging the f4 bishop.',
    motifs: [
      {
        color: 'white',
        san: 'Bf4',
        conceptTag: 'london_bf4_setup',
        ar: 'تُخرج الفيل خارج سلسلة البيادق قبل إغلاقها بـ e3، لتؤمّن ضغطاً دائماً على الوتر h2-b8 ومربع e5.',
        en: 'Places the dark-squared bishop outside the chain before e3, securing lasting control over the h2-b8 diagonal and e5.',
      },
      {
        color: 'white',
        san: 'e3',
        conceptTag: 'london_pyramid_e3',
        ar: 'تُغلق السلسلة بهدوء وتدعم بيدق d4 مع فتح الطريق لفيل المربعات الفاتحة نحو d3.',
        en: 'Reinforces d4 solidly and opens the path for the light-squared bishop to reach d3.',
      },
      {
        color: 'white',
        san: 'c3',
        conceptTag: 'london_pyramid_c3',
        ar: 'تُكمل الهرم البيدقي الصلب على الوسط وتوفّر لفيل f4 ملاذاً آمناً إذا تعرّض لملاحقة فيل أو حصان الأسود.',
        en: 'Completes the sturdy central pyramid and secures the structure against an early c5 or Qb6 raid.',
      },
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'london_c5_counter',
        ar: 'تتحدى هرم لندن فوراً وتضغط على مربع d4 قبل أن يثبّت الأبيض قطعه براحة على e5.',
        en: 'Challenges the London pyramid immediately and questions d4 before White cements control over e5.',
      },
      {
        color: 'black',
        san: 'Qb6',
        conceptTag: 'london_qb6_b2_target',
        ar: 'تستهدف بيدق b2 الذي تركه فيل f4 دون حماية، وتضغط في الوقت ذاته على بيدق d4.',
        en: 'Targets the b2 pawn left behind by Bf4 while adding direct pressure to d4.',
      },
      {
        color: 'black',
        san: 'Bd6',
        conceptTag: 'london_neutralize_bf4',
        ar: 'تعرض مقايضة فيل f4 النشط لتفكيك أبرز قطعة تمنح الأبيض سيطرة على المربعات السوداء.',
        en: 'Challenges White’s active f4 bishop directly to neutralize their main dark-square asset.',
      },
    ],
  },

  kings_indian_pirc: {
    id: 'kings_indian_pirc',
    keySquares: ['d4', 'e5', 'f5', 'c5'],
    targetBreaksWhite: ['c5', 'e4', 'f4'],
    targetBreaksBlack: ['e5', 'c5', 'f5'],
    coreIdeaAr:
      'الدفاع الهندي الملكي يترك للأبيض وسطاً واسعاً مؤقتاً ليضغط عليه بوتر فيل g7 ثم يضرب الوسط بـ e5 أو c5 ويشن هجوماً مضاداً بـ f5.',
    coreIdeaEn:
      'The King’s Indian concedes central space temporarily, aiming the g7 bishop at d4 before striking back with e5, c5, and kingside f5 play.',
    motifs: [
      {
        color: 'black',
        san: 'Bg7',
        conceptTag: 'kid_dragon_bishop',
        ar: 'تُشغّل الفيل على القطر الطويل للضغط المستمر على d4 وحماية الملك المبيّت، وهو حجر الأساس في هذا الهيكل.',
        en: 'Activates the long-diagonal bishop to pressure d4 and shield the castled king—the cornerstone of this setup.',
      },
      {
        color: 'black',
        san: 'e5',
        conceptTag: 'kid_e5_strike',
        ar: 'تتحدى الوسط الأبيض في التوقيت المناسب لتثبيت نقطة ارتكاز على e5 وإجبار الأبيض على إغلاق الوسط أو قبول التبادل.',
        en: 'Strikes White’s center on time to claim the e5 foothold and force a decision between closing the center or trading.',
      },
      {
        color: 'black',
        san: 'f5',
        conceptTag: 'kid_f5_storm',
        ar: 'تبدأ الهجوم المضاد الحاسم على جناح الملك في التوقيت الذي يغلق فيه الوسط، لفتح خطوط ضد ملك الأبيض.',
        en: 'Launches the signature kingside counterattack once the center stabilizes, aiming to pry open lines against White’s king.',
      },
    ],
  },

  grunfeld: {
    id: 'grunfeld',
    keySquares: ['d4', 'c5', 'd5', 'e4'],
    targetBreaksWhite: ['e4', 'd5', 'c4'],
    targetBreaksBlack: ['d5', 'c5', 'Bg7'],
    coreIdeaAr:
      'دفاع غرونفيلد يغري الأبيض ببناء وسط بيدقي واسع ثم ينقضّ عليه فوراً بكسر c5 وضغط فيل g7 وحصان c6 على مربع d4.',
    coreIdeaEn:
      'The Grünfeld invites White to build a broad pawn center only to attack d4 relentlessly with c5, Bg7, and Nc6.',
    motifs: [
      {
        color: 'black',
        san: 'd5',
        conceptTag: 'grunfeld_d5_provocation',
        ar: 'تضرب الوسط فوراً وتستدرج الأبيض لتشكيل مركز بيدقي يصبح هدفاً مباشراً لفيل g7 وكسر c5.',
        en: 'Strikes the center immediately, inviting White to build a broad center that becomes a target for Bg7 and c5.',
      },
      {
        color: 'black',
        san: 'c5',
        conceptTag: 'grunfeld_c5_undermine',
        ar: 'تضرب بيدق d4 مباشرة لفتح الوتر الكامل لفيل g7 وتفكيك تفوق الأبيض المركزي.',
        en: 'Hits d4 directly to unleash the full scope of the g7 bishop and undermine White’s central pawn mass.',
      },
    ],
  },

  nimzo_qindian_catalan: {
    id: 'nimzo_qindian_catalan',
    keySquares: ['e4', 'd4', 'c4', 'd5'],
    targetBreaksWhite: ['e4', 'd5', 'c4'],
    targetBreaksBlack: ['c5', 'd5', 'b6'],
    coreIdeaAr:
      'نظام فائق الحداثة يركّز على السيطرة بالقطع على مربع e4 والوتر الطويل، مع توازن دقيق بين هيكل البيادق ونشاط الفيلة.',
    coreIdeaEn:
      'A hypermodern battle over e4 and the long diagonals, balancing pawn-structure trade-offs against active bishop play.',
    motifs: [
      {
        color: 'black',
        san: 'Bb4',
        conceptTag: 'nimzo_bb4_pin',
        ar: 'تربط حصان c3 وتمنع الأبيض من بناء وسط سهل بـ e4، مع تهديد دائم بإضعاف هيكل بيادقه على عمود c.',
        en: 'Pins the c3 knight to restrain White’s e4 push while threatening lasting structural damage on the c-file.',
      },
      {
        color: 'white',
        san: 'Bg2',
        conceptTag: 'catalan_long_diagonal',
        ar: 'تضع الفيل الكاتالاني على القطر الطويل h1-a8 لفرض ضغط مزمن على وسط الأسود وجناح الوزير.',
        en: 'Places the Catalan bishop on the h1-a8 long diagonal to exert lasting pressure across Black’s center and queenside.',
      },
      {
        color: 'black',
        san: 'Bb7',
        conceptTag: 'qindian_e4_control',
        ar: 'تصوّب الفيل نحو مربع e4 والوتر الطويل لمنع الأبيض من بسط سيطرته على الوسط دون مقابل.',
        en: 'Aims the bishop down the long diagonal to fight for e4 and prevent uncontested central expansion.',
      },
    ],
  },

  english_reti: {
    id: 'english_reti',
    keySquares: ['d5', 'd4', 'e4', 'c4'],
    targetBreaksWhite: ['d4', 'b4', 'e4'],
    targetBreaksBlack: ['d5', 'e5', 'c5'],
    coreIdeaAr:
      'الافتتاح الإنجليزي وريتي يسيطران على مربع d5 من الجناح ويحافظان على مرونة عالية قبل اختيار التوقيت المثالي لكسر الوسط بـ d4 أو b4.',
    coreIdeaEn:
      'The English and Réti fight for d5 from the flank, keeping high structural flexibility before timing a d4 or b4 break.',
    motifs: [
      {
        color: 'white',
        san: 'c4',
        conceptTag: 'english_d5_flank',
        ar: 'تسيطر على مربع d5 من الجناح وتُبقي خطة الوسط مرنة تماماً بحسب رد الأسود.',
        en: 'Controls d5 from the flank while keeping the central pawn structure completely flexible.',
      },
      {
        color: 'white',
        san: 'Bg2',
        conceptTag: 'english_g2_diagonal',
        ar: 'تضغط من القطر الطويل على مربع d5 وجناح الوزير، وتنسجم مع بيدق c4 لخنق نشاط الأسود.',
        en: 'Targets d5 and the queenside down the long diagonal, pairing naturally with the c4 pawn.',
      },
    ],
  },

  dutch_bird: {
    id: 'dutch_bird',
    keySquares: ['e4', 'e5', 'd4', 'd5'],
    targetBreaksWhite: ['e4', 'c4', 'd4'],
    targetBreaksBlack: ['e5', 'd5', 'f5'],
    coreIdeaAr:
      'صراع غير متماثل على مربعي e4 وe5 عبر دفع بيدق f مبكراً، مع سباق بين استغلال المربعات المركزية وحماية أوتار الملك.',
    coreIdeaEn:
      'An asymmetrical fight over e4 and e5 sparked by an early f-pawn push, balancing central control against king-side diagonal safety.',
    motifs: [
      {
        color: 'black',
        san: 'f5',
        conceptTag: 'dutch_e4_fight',
        ar: 'تقاتل على مربع e4 منذ البداية وتُمهّد لنشاط مبكر على جناح الملك مقابل انتباه دقيق لسلامة الوتر h5-e8.',
        en: 'Fights for e4 right away and signals kingside ambitions, while requiring care along the h5-e8 diagonal.',
      },
    ],
  },

  general_classical: {
    id: 'general_classical',
    keySquares: ['d4', 'd5', 'e4', 'e5'],
    targetBreaksWhite: ['d4', 'e4', 'c4'],
    targetBreaksBlack: ['d5', 'e5', 'c5'],
    coreIdeaAr:
      'خطة متوازنة ترتكز على الصراع المباشر على المربعات المركزية، وتأمين الملك مبكراً قبل فتح الخطوط.',
    coreIdeaEn:
      'A balanced setup centered on fighting for the key central squares and sheltering the king before lines open.',
    motifs: [],
  },
};

/**
 * Resolves the strategic Opening Theme Profile from ECO code, opening name, canonical ID, and SAN moves.
 */
export function resolveOpeningThemeProfile(params: {
  eco?: string;
  openingNameEn?: string;
  openingNameAr?: string;
  canonicalOpeningId?: string;
  sanHistory?: readonly string[];
}): OpeningThemeProfile {
  const eco = (params.eco || '').trim().toUpperCase();
  const hay = `${params.canonicalOpeningId || ''} ${params.openingNameEn || ''} ${
    params.openingNameAr || ''
  }`.toLowerCase();
  const sans = (params.sanHistory || []).map(stripSanSuffix);

  // Specific Sicilian sub-families first
  if (
    /rossolimo|روسوليمو/.test(hay) ||
    eco === 'B30' ||
    eco === 'B31' ||
    (sans[0] === 'e4' && sans[1] === 'c5' && sans[2] === 'Nf3' && sans[3] === 'Nc6' && sans[4] === 'Bb5')
  ) {
    return OPENING_THEME_PROFILES.sicilian_rossolimo;
  }
  if (
    /moscow|canal|موسكو|كانال/.test(hay) ||
    eco === 'B51' ||
    eco === 'B52' ||
    (sans[0] === 'e4' && sans[1] === 'c5' && sans[2] === 'Nf3' && sans[3] === 'd6' && sans[4] === 'Bb5')
  ) {
    return OPENING_THEME_PROFILES.sicilian_moscow;
  }
  if (
    /closed sicilian|الصقلي المغلق|sicilian.*closed/.test(hay) ||
    /^B2[3-6]$/.test(eco) ||
    (sans[0] === 'e4' && sans[1] === 'c5' && sans[2] === 'Nc3')
  ) {
    return OPENING_THEME_PROFILES.sicilian_closed;
  }
  if (
    /alapin|ألابين/.test(hay) ||
    eco === 'B22' ||
    (sans[0] === 'e4' && sans[1] === 'c5' && sans[2] === 'c3')
  ) {
    return OPENING_THEME_PROFILES.sicilian_alapin;
  }
  if (
    /najdorf|dragon|sveshnikov|taimanov|kan|scheveningen|open sicilian|نايدورف|التنين|سفيشنيكوف|تايمانوف/.test(
      hay
    ) ||
    /^B[3-9][2-9]$/.test(eco) ||
    /^B[4-9]0$/.test(eco)
  ) {
    return OPENING_THEME_PROFILES.sicilian_open;
  }
  if (/sicilian|الصقلي/.test(hay) || /^B2[0-9]$/.test(eco) || (sans[0] === 'e4' && sans[1] === 'c5')) {
    return OPENING_THEME_PROFILES.sicilian_general;
  }

  // Other major families
  if (/caro-?kann|كارو/.test(hay) || /^B1[0-9]$/.test(eco) || (sans[0] === 'e4' && sans[1] === 'c6')) {
    return OPENING_THEME_PROFILES.caro_kann;
  }
  if (/french|الفرنسي/.test(hay) || /^C0[0-9]$|^C1[0-9]$/.test(eco) || (sans[0] === 'e4' && sans[1] === 'e6')) {
    return OPENING_THEME_PROFILES.french;
  }
  if (
    /italian|giuoco|two knights|evans|الإيطالي|جيكو/.test(hay) ||
    /^C5[0-9]$/.test(eco) ||
    (sans[0] === 'e4' && sans[1] === 'e5' && sans[2] === 'Nf3' && sans[3] === 'Nc6' && sans[4] === 'Bc4')
  ) {
    return OPENING_THEME_PROFILES.italian;
  }
  if (
    /ruy lopez|spanish|الإسباني/.test(hay) ||
    /^C[6-9][0-9]$/.test(eco) ||
    (sans[0] === 'e4' && sans[1] === 'e5' && sans[2] === 'Nf3' && sans[3] === 'Nc6' && sans[4] === 'Bb5')
  ) {
    return OPENING_THEME_PROFILES.ruy_lopez;
  }
  if (/scotch|vienna|petrov|russian|philidor|scandinavian|الإسكتلندي|فيينا|بتروف/.test(hay) || /^C2[5-9]$|^C4[0-9]$|^B01$/.test(eco)) {
    return OPENING_THEME_PROFILES.scotch_vienna_petrov;
  }
  if (/slav|السلافي/.test(hay) || /^D1[0-9]$|^D4[3-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.slav;
  }
  if (/london|colle|torre|trompowsky|لندن|كولي/.test(hay) || /^D0[0-5]$|^A4[5-8]$/.test(eco)) {
    return OPENING_THEME_PROFILES.london_system;
  }
  if (/gr[üu]nfeld|غرونفيلد/.test(hay) || /^D[7-9][0-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.grunfeld;
  }
  if (/queen'?s gambit|tarrasch|غامبيت الوزير/.test(hay) || /^D0[6-9]$|^D[2-6][0-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.queens_gambit;
  }
  if (/king'?s indian|pirc|modern|الهندي للملك|بيرك/.test(hay) || /^E[6-9][0-9]$|^B0[6-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.kings_indian_pirc;
  }
  if (/nimzo|queen'?s indian|bogo|catalan|benoni|نيمزو|كاتالاني|بينوني/.test(hay) || /^E[0-5][0-9]$|^A[5-7][0-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.nimzo_qindian_catalan;
  }
  if (/english|r[ée]ti|الإنجليزي|ريتي/.test(hay) || /^A[0-3][0-9]$/.test(eco)) {
    return OPENING_THEME_PROFILES.english_reti;
  }
  if (/dutch|bird|الهولندي|بيرد/.test(hay) || /^A[8-9][0-9]$|^A0[2-3]$/.test(eco)) {
    return OPENING_THEME_PROFILES.dutch_bird;
  }

  return OPENING_THEME_PROFILES.general_classical;
}

// ============================================================================
// 3. Line-Level Continuity & Anti-Repetition State
// ============================================================================

export interface OpeningLineNarrativeState {
  usedConceptTags: string[];
  usedTemplateIds: Set<string>;
  usedOpenersAr: string[];
  usedOpenersEn: string[];
  usedSentencesAr: Set<string>;
  usedSentencesEn: Set<string>;
  lastConceptTag: string | null;
  lastMoverColor: PlayerColor | null;
  lastConnectorIdx: number;
}

export function createOpeningLineNarrativeState(): OpeningLineNarrativeState {
  return {
    usedConceptTags: [],
    usedTemplateIds: new Set<string>(),
    usedOpenersAr: [],
    usedOpenersEn: [],
    usedSentencesAr: new Set<string>(),
    usedSentencesEn: new Set<string>(),
    lastConceptTag: null,
    lastMoverColor: null,
    lastConnectorIdx: -1,
  };
}

export function cloneOpeningLineNarrativeState(
  state: OpeningLineNarrativeState
): OpeningLineNarrativeState {
  return {
    usedConceptTags: [...state.usedConceptTags],
    usedTemplateIds: new Set(state.usedTemplateIds),
    usedOpenersAr: [...state.usedOpenersAr],
    usedOpenersEn: [...state.usedOpenersEn],
    usedSentencesAr: new Set(state.usedSentencesAr),
    usedSentencesEn: new Set(state.usedSentencesEn),
    lastConceptTag: state.lastConceptTag,
    lastMoverColor: state.lastMoverColor,
    lastConnectorIdx: state.lastConnectorIdx,
  };
}

// ============================================================================
// 4. Causal Board & PV Analysis (Why This Move Now?)
// ============================================================================

const PIECE_AR: Record<PieceSymbol, string> = {
  p: 'البيدق',
  n: 'الحصان',
  b: 'الفيل',
  r: 'الرخ',
  q: 'الوزير',
  k: 'الملك',
};

const PIECE_EN: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const CENTRAL_SQUARES: readonly Square[] = ['d4', 'd5', 'e4', 'e5'];
const EXTENDED_CENTER: readonly Square[] = ['c4', 'c5', 'd4', 'd5', 'e4', 'e5', 'f4', 'f5'];

interface CausalNarrativeCandidate {
  id: string;
  conceptTag: string;
  priority: number;
  ar: string;
  en: string;
  /** Optional subtle discourse connector eligible when building on prior moves */
  allowConnector?: boolean;
}

function getAttackedSquaresByPiece(
  chess: Chess,
  fromSq: Square,
  color: Color
): Square[] {
  // Use a clean copy with side-to-move set to `color` to read pseudo-legal targets of this piece
  const fenParts = chess.fen().split(' ');
  fenParts[1] = color;
  fenParts[3] = '-';
  try {
    const probe = new Chess(fenParts.join(' '));
    const moves = probe.moves({ square: fromSq, verbose: true });
    return Array.from(new Set(moves.map((m) => m.to as Square)));
  } catch {
    return [];
  }
}

function findDirectDefenseTarget(params: {
  chessBefore: Chess;
  chessAfter: Chess;
  moverColor: Color;
  oppColor: Color;
  prevToSq?: Square | null;
  playedFrom: Square;
  playedTo: Square;
}): { defendedSquare: Square; defendedPiece: PieceSymbol; byEscaping: boolean } | null {
  const { chessBefore, chessAfter, moverColor, oppColor, prevToSq, playedFrom, playedTo } =
    params;

  // 1. Check if the moved piece itself was under attack (especially by opponent's previous move) and moved to safety
  const movedPieceBefore = chessBefore.get(playedFrom);
  if (movedPieceBefore && movedPieceBefore.type !== 'p' && movedPieceBefore.type !== 'k') {
    const attackersBefore = chessBefore.attackers(playedFrom, oppColor);
    const defendersBefore = chessBefore.attackers(playedFrom, moverColor);
    const attackersAfter = chessAfter.attackers(playedTo, oppColor);
    const hitByPrev = prevToSq ? attackersBefore.includes(prevToSq) : false;
    const wasInDanger =
      attackersBefore.length > defendersBefore.length ||
      attackersBefore.some((sq) => {
        const p = chessBefore.get(sq);
        return p && PIECE_VALUE[p.type] < PIECE_VALUE[movedPieceBefore.type];
      });
    if ((hitByPrev || wasInDanger) && attackersAfter.length === 0) {
      return {
        defendedSquare: playedFrom,
        defendedPiece: movedPieceBefore.type,
        byEscaping: true,
      };
    }
  }

  // 2. Check if this move added a defender to a friendly piece/pawn attacked by opponent (prioritizing prevToSq's targets)
  const board = chessBefore.board();
  let bestTarget: { sq: Square; piece: PieceSymbol; score: number } | null = null;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (!cell || cell.color !== moverColor || cell.type === 'k') continue;
      if (cell.square === playedFrom) continue;
      const attBefore = chessBefore.attackers(cell.square, oppColor);
      if (attBefore.length === 0) continue;
      const defBefore = chessBefore.attackers(cell.square, moverColor).length;
      const defAfter = chessAfter.attackers(cell.square, moverColor).length;
      if (defAfter > defBefore) {
        const hitByPrev = prevToSq ? attBefore.includes(prevToSq) : false;
        const score =
          (hitByPrev ? 40 : 0) +
          (defBefore < attBefore.length ? 25 : 5) +
          PIECE_VALUE[cell.type] * 4 +
          (CENTRAL_SQUARES.includes(cell.square) ? 10 : 0);
        if (!bestTarget || score > bestTarget.score) {
          bestTarget = { sq: cell.square, piece: cell.type, score };
        }
      }
    }
  }
  if (bestTarget && bestTarget.score >= 25) {
    return {
      defendedSquare: bestTarget.sq,
      defendedPiece: bestTarget.piece,
      byEscaping: false,
    };
  }
  return null;
}

function detectFileStatus(
  chess: Chess,
  fileChar: string,
  moverColor: Color
): 'open' | 'semi_open' | 'closed' {
  let ownPawns = 0;
  let oppPawns = 0;
  for (let rank = 1; rank <= 8; rank++) {
    const p = chess.get(`${fileChar}${rank}` as Square);
    if (p && p.type === 'p') {
      if (p.color === moverColor) ownPawns++;
      else oppPawns++;
    }
  }
  if (ownPawns === 0 && oppPawns === 0) return 'open';
  if (ownPawns === 0) return 'semi_open';
  return 'closed';
}

function isKingUncastledInCenter(chess: Chess, color: Color): boolean {
  const startSq: Square = color === 'w' ? 'e1' : 'e8';
  const piece = chess.get(startSq);
  return Boolean(piece && piece.type === 'k' && piece.color === color);
}

function detectLoomingOpponentBreak(
  chessBefore: Chess,
  oppColor: Color
): string | null {
  const candidates: Array<{ from: Square; to: Square; san: string }> =
    oppColor === 'w'
      ? [
          { from: 'd2', to: 'd4', san: 'd4' },
          { from: 'e4', to: 'e5', san: 'e5' },
          { from: 'c2', to: 'c4', san: 'c4' },
          { from: 'f2', to: 'f4', san: 'f4' },
        ]
      : [
          { from: 'd7', to: 'd5', san: 'd5' },
          { from: 'c7', to: 'c5', san: 'c5' },
          { from: 'e7', to: 'e5', san: 'e5' },
          { from: 'f7', to: 'f5', san: 'f5' },
        ];

  for (const cand of candidates) {
    const p = chessBefore.get(cand.from);
    if (!p || p.type !== 'p' || p.color !== oppColor) continue;
    if (chessBefore.get(cand.to)) continue;
    const oppSupport = chessBefore.attackers(cand.to, oppColor).length;
    if (oppSupport >= 2) {
      return cand.san;
    }
  }
  return null;
}

function extractPvNextMoverIdea(
  fenAfter: string,
  pvUci: readonly string[] | undefined,
  moverColor: Color
): { san: string; to: Square; piece: PieceSymbol } | null {
  if (!pvUci || pvUci.length < 2) return null;
  try {
    const sim = new Chess(fenAfter);
    // Skip opponent's reply (pvUci[0]) if pv starts on opponent's turn; otherwise check pvUci[1] or pvUci[2]
    for (let i = 0; i < Math.min(3, pvUci.length); i++) {
      const u = pvUci[i]?.trim().toLowerCase();
      if (!u || u.length < 4) break;
      const m = sim.move({
        from: u.slice(0, 2) as Square,
        to: u.slice(2, 4) as Square,
        promotion: u.length >= 5 ? u[4] : undefined,
      });
      if (!m) break;
      if (m.color === moverColor) {
        return { san: m.san, to: m.to as Square, piece: m.piece };
      }
    }
  } catch {
    // ignore invalid pv
  }
  return null;
}

function formatShortConsequence(params: {
  chessAfter: Chess;
  moverColor: Color;
  oppColor: Color;
  loomingBreak: string | null;
  isUserMove: boolean;
}): BilingualText | null {
  const { chessAfter, moverColor, oppColor, loomingBreak, isUserMove } = params;
  const oppNameAr = oppColor === 'w' ? 'الأبيض' : 'الأسود';
  const oppNameEn = oppColor === 'w' ? 'White' : 'Black';

  if (loomingBreak && isKingUncastledInCenter(chessAfter, moverColor)) {
    return isUserMove
      ? {
          ar: `التأخر هنا يمنح ${oppNameAr} فرصة فتح الوسط بـ ${loomingBreak} قبل أن يؤمّن ملكك.`,
          en: `Delaying here gives ${oppNameEn} a free hand to open the center with ${loomingBreak} before your king is castled.`,
        }
      : {
          ar: `وتُجبرك على الانتباه قبل أن يفرض ${oppNameAr} كسر ${loomingBreak}.`,
          en: `It also keeps pressure on you before ${oppNameEn} gets in ${loomingBreak}.`,
        };
  }
  return null;
}

export interface NarrateOpeningMoveParams {
  fenBefore: string;
  uci: string;
  san: string;
  ply: number;
  moverColor: PlayerColor;
  userColor: PlayerColor;
  openingEco?: string;
  openingNameAr?: string;
  openingNameEn?: string;
  canonicalOpeningId?: string;
  sanHistoryUpToHere?: readonly string[];
  prevMoveSan?: string;
  prevMoveUci?: string;
  pvUci?: readonly string[];
  /** Optional Stockfish evaluation after move (from mover's perspective, cp) */
  moverEvalAfterCp?: number;
  isTrapOpponentMove?: boolean;
  trapOpponentCpLoss?: number;
  isTrapPunishmentReply?: boolean;
  /** Best punishing reply UCI when narrating an opponent's trap/mistake move */
  punishReplyUci?: string;
  punishReplySan?: string;
  state?: OpeningLineNarrativeState;
}

/**
 * Generates a mature, causal, context-aware 1–2 sentence bilingual opening explanation
 * with zero robotic clichés and strict line-level anti-repetition continuity.
 */
export function narrateOpeningMove(
  params: NarrateOpeningMoveParams
): { explanation: BilingualText; conceptTag: string } {
  const {
    fenBefore,
    uci,
    san,
    ply,
    moverColor,
    userColor,
    openingEco,
    openingNameAr,
    openingNameEn,
    canonicalOpeningId,
    sanHistoryUpToHere = [],
    prevMoveSan,
    prevMoveUci,
    pvUci,
    isTrapOpponentMove = false,
    trapOpponentCpLoss = 0,
    isTrapPunishmentReply = false,
    punishReplyUci,
    punishReplySan,
    state,
  } = params;

  const isUser = moverColor === userColor;
  const moverTurn: Color = moverColor === 'white' ? 'w' : 'b';
  const oppTurn: Color = moverTurn === 'w' ? 'b' : 'w';
  const oppNameAr = oppTurn === 'w' ? 'الأبيض' : 'الأسود';
  const oppNameEn = oppTurn === 'w' ? 'White' : 'Black';

  const theme = resolveOpeningThemeProfile({
    eco: openingEco,
    openingNameEn,
    openingNameAr,
    canonicalOpeningId,
    sanHistory: sanHistoryUpToHere,
  });

  // 1. Specialized mature trap / common mistake narration
  if (isTrapOpponentMove) {
    return narrateCommonTrapOpponentMove({
      fenBefore,
      uci,
      san,
      moverColor,
      userColor,
      opponentCpLoss: trapOpponentCpLoss,
      punishReplyUci,
      punishReplySan,
      theme,
      state,
    });
  }

  if (isTrapPunishmentReply) {
    return narrateTrapPunishmentReply({
      fenBefore,
      uci,
      san,
      moverColor,
      userColor,
      prevMoveSan,
      prevMoveUci,
      theme,
      state,
    });
  }

  let chessBefore: Chess;
  let chessAfter: Chess;
  let movedObj: ReturnType<Chess['move']> | null = null;
  try {
    chessBefore = new Chess(fenBefore);
    chessAfter = new Chess(fenBefore);
    movedObj = chessAfter.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
  } catch {
    return {
      explanation: {
        ar: `نقلة ${san} تخدم استقرار الهيكل وتُبقي خياراتك مفتوحة في هذا التفريع.`,
        en: `${san} keeps the structure cohesive and leaves your main plans open.`,
      },
      conceptTag: 'general_plan',
    };
  }

  if (!movedObj) {
    return {
      explanation: {
        ar: `نقلة ${san} تحافظ على تماسك الموقف وتُحضّر لخطة المرحلة التالية.`,
        en: `${san} keeps the position cohesive for the next phase.`,
      },
      conceptTag: 'general_plan',
    };
  }

  const cleanSan = stripSanSuffix(movedObj.san);
  const fromSq = movedObj.from as Square;
  const toSq = movedObj.to as Square;
  const prevToSq =
    prevMoveUci && prevMoveUci.length >= 4
      ? (prevMoveUci.slice(2, 4).toLowerCase() as Square)
      : null;

  const candidates: CausalNarrativeCandidate[] = [];
  const loomingOppBreak = detectLoomingOpponentBreak(chessBefore, oppTurn);
  const pvNext = extractPvNextMoverIdea(chessAfter.fen(), pvUci, moverTurn);

  // -------------------------------------------------------------------------
  // Signal 1: Opening-Theme Signature Motif (highest authenticity!)
  // -------------------------------------------------------------------------
  for (const motif of theme.motifs) {
    if (motif.color !== moverColor) continue;
    if (motif.san !== cleanSan) continue;
    if (motif.uci && motif.uci.toLowerCase() !== uci.toLowerCase()) continue;
    if (
      motif.when &&
      !motif.when({
        chessBefore,
        chessAfter,
        sanHistory: sanHistoryUpToHere,
        prevSan: prevMoveSan,
      })
    ) {
      continue;
    }
    candidates.push({
      id: `theme_${theme.id}_${motif.san}_${motif.conceptTag}`,
      conceptTag: motif.conceptTag,
      priority: 100,
      ar: motif.ar,
      en: motif.en,
      allowConnector: ply >= 5,
    });
  }

  // -------------------------------------------------------------------------
  // Signal 2: Direct Response to Opponent's Previous Move / Threat Defense
  // -------------------------------------------------------------------------
  const directDefense = findDirectDefenseTarget({
    chessBefore,
    chessAfter,
    moverColor: moverTurn,
    oppColor: oppTurn,
    prevToSq,
    playedFrom: fromSq,
    playedTo: toSq,
  });

  if (directDefense) {
    const pAr = PIECE_AR[directDefense.defendedPiece];
    const pEn = PIECE_EN[directDefense.defendedPiece];
    if (directDefense.byEscaping) {
      candidates.push({
        id: `escape_${fromSq}_${toSq}`,
        conceptTag: 'threat_escape',
        priority: 92,
        ar: isUser
          ? `تُبعد ${pAr} عن التهديد المباشر إلى مربع أكثر فاعلية، وتحرم ${oppNameAr} من كسب تمبو مجاني على حسابك.`
          : `يُبعد ${oppNameAr} ${pAr} من دائرة التهديد إلى مربع نشط دون التفريط في تنسيق قطعه.`,
        en: isUser
          ? `Steps the ${pEn} out of immediate danger onto a more useful square, denying ${oppNameEn} a free tempo.`
          : `${oppNameEn} relocates the threatened ${pEn} to a safer, more active post.`,
      });
    } else {
      const prevCtxAr = prevMoveSan ? ` بعد ${prevMoveSan}` : '';
      const prevCtxEn = prevMoveSan ? ` after ${prevMoveSan}` : '';
      candidates.push({
        id: `defend_${directDefense.defendedSquare}_${toSq}`,
        conceptTag: `defend_${directDefense.defendedSquare}`,
        priority: 90,
        ar: isUser
          ? `تؤمّن ${pAr} على مربع ${directDefense.defendedSquare}${prevCtxAr} بمرونة، وتحافظ على تماسك الموقف دون تنازلات هيكلية.`
          : `يدعم ${oppNameAr} ${pAr} على ${directDefense.defendedSquare}${prevCtxAr} ويُبقي هيكل قطعه متماسكاً.`,
        en: isUser
          ? `Cleanly reinforces the ${pEn} on ${directDefense.defendedSquare}${prevCtxEn} without conceding structural weaknesses.`
          : `${oppNameEn} bolsters the ${pEn} on ${directDefense.defendedSquare}${prevCtxEn} while keeping their pieces coordinated.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Signal 3: Castling (King Safety Before Center Opens)
  // -------------------------------------------------------------------------
  if (movedObj.flags.includes('k') || movedObj.flags.includes('q')) {
    const isLong = movedObj.flags.includes('q');
    const breakHintAr = loomingOppBreak
      ? ` قبل أن يفتح ${oppNameAr} الوسط بـ ${loomingOppBreak}`
      : ' قبل تصاعد التوتر في الوسط';
    const breakHintEn = loomingOppBreak
      ? ` before ${oppNameEn} opens the center with ${loomingOppBreak}`
      : ' before the central tension erupts';

    candidates.push({
      id: `castle_${isLong ? 'long' : 'short'}_${moverColor}`,
      conceptTag: 'king_safety_castle',
      priority: 88,
      ar: isLong
        ? isUser
          ? `تُبعد الملك نحو جناح الوزير وتضع الرخ فوراً على عمود d للضغط المباشر في الوسط.`
          : `يبيّت ${oppNameAr} طويلاً لتأمين ملكه وإشراك الرخ على عمود d مبكراً.`
        : isUser
        ? `تؤمّن الملك خارج عمود e${breakHintAr}، وتُحرّر الرخ للمشاركة في معركة الأعمدة الوسطى.`
        : `يؤمّن ${oppNameAr} ملكه مبكراً${breakHintAr} ويُشرك الرخ في دعم خطة الوسط.`,
      en: isLong
        ? isUser
          ? `Tucks the king safely on the queenside while landing the rook immediately on the d-file.`
          : `${oppNameEn} castles queenside, putting the rook to work on the d-file right away.`
        : isUser
        ? `Shelters your king off the e-file${breakHintEn} and brings the rook into the central fight.`
        : `${oppNameEn} tucks the king away${breakHintEn} and connects the rooks for central play.`,
      allowConnector: true,
    });
  }

  // -------------------------------------------------------------------------
  // Signal 4: Captures & Recaptures (Structure / File / Piece Trade)
  // -------------------------------------------------------------------------
  if (movedObj.captured) {
    const capAr = PIECE_AR[movedObj.captured];
    const capEn = PIECE_EN[movedObj.captured];
    const isRecapture = prevToSq === toSq;
    if (isRecapture) {
      const openedFile = movedObj.piece === 'p' ? fromSq[0] : null;
      candidates.push({
        id: `recap_${fromSq}_${toSq}`,
        conceptTag: `recapture_${toSq}`,
        priority: 86,
        ar: openedFile
          ? isUser
            ? `تستعيد التوازن المادي على ${toSq} وتفتح عمود ${openedFile} لرخاخك مع الحفاظ على صلابة الهيكل.`
            : `يستعيد ${oppNameAr} على ${toSq} ويفتح عمود ${openedFile} لإعادة ترتيب قطعه.`
          : isUser
          ? `تستعيد على ${toSq} بالقطعة الأنسب لتُبقي هيكل بيادقك سليماً وتكسب نشاطاً ملموساً في الوسط.`
          : `يستعيد ${oppNameAr} على ${toSq} للحفاظ على توازن المادة وتنشيط قطعه نحو الوسط.`,
        en: openedFile
          ? isUser
            ? `Restores material balance on ${toSq} while opening the ${openedFile}-file for future rook play.`
            : `${oppNameEn} recaptures on ${toSq}, opening the ${openedFile}-file for their pieces.`
          : isUser
          ? `Recaptures on ${toSq} cleanly, keeping the pawn structure intact while stepping into active central squares.`
          : `${oppNameEn} recaptures on ${toSq}, keeping material level and centralizing a piece.`,
      });
    } else if (movedObj.captured === 'p' && CENTRAL_SQUARES.includes(toSq)) {
      candidates.push({
        id: `central_pawn_cap_${fromSq}_${toSq}`,
        conceptTag: `central_exchange_${toSq}`,
        priority: 84,
        ar: isUser
          ? `تُزيل البيدق المركزي على ${toSq} لتخفيف توتر الوسط وفتح خطوط واضحة أمام قطعك.`
          : `يُبادر ${oppNameAr} بتصفية التوتر على ${toSq} لفتح المجال أمام انتشار قطعه.`,
        en: isUser
          ? `Eliminates the central pawn on ${toSq} to clarify the structure and open lines for your pieces.`
          : `${oppNameEn} resolves the tension on ${toSq} to free up lines for their pieces.`,
      });
    } else {
      candidates.push({
        id: `piece_trade_${fromSq}_${toSq}`,
        conceptTag: `trade_${movedObj.captured}_${toSq}`,
        priority: 83,
        ar: isUser
          ? `تُبادل ${capAr} النشط على ${toSq} لتخفيف ضغط ${oppNameAr} على المربعات الحساسة وتسهيل خطتك التالية.`
          : `يُزيل ${oppNameAr} ${capAr} على ${toSq} لتغيير موازين القطع والضغط على الهيكل.`,
        en: isUser
          ? `Trades off the active ${capEn} on ${toSq}, easing ${oppNameEn}’s grip on key squares and simplifying your plan.`
          : `${oppNameEn} removes the ${capEn} on ${toSq} to reshape the piece balance and contest key squares.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Signal 5: Check (Disrupting Opponent's Tempo / Castling)
  // -------------------------------------------------------------------------
  if (chessAfter.inCheck()) {
    candidates.push({
      id: `check_${fromSq}_${toSq}`,
      conceptTag: 'tempo_check',
      priority: 85,
      ar: isUser
        ? `تفرض كشاً بتمبو مباشر يُربك ترتيب قطع ${oppNameAr} ويمنعه من تنفيذ خطته بالسرعة التي يريدها.`
        : `يوجه ${oppNameAr} كشاً سريعاً لاختبار مرونة دفاعك وإجبارك على تحديد هيكل القطع.`,
      en: isUser
        ? `Delivers a check with tempo, disrupting ${oppNameEn}’s rhythm before they can finish consolidating.`
        : `${oppNameEn} throws in a check to test your coordination and force an immediate concession.`,
    });
  }

  // -------------------------------------------------------------------------
  // Signal 6: Fianchetto Bishop or Prep
  // -------------------------------------------------------------------------
  if (
    (movedObj.piece === 'b' &&
      (toSq === 'g7' || toSq === 'g2' || toSq === 'b7' || toSq === 'b2')) ||
    (movedObj.piece === 'p' &&
      ((moverTurn === 'b' && (toSq === 'g6' || toSq === 'b6')) ||
        (moverTurn === 'w' && (toSq === 'g3' || toSq === 'b3'))))
  ) {
    const isKingside = toSq[0] === 'g';
    const targetCenterSq =
      moverTurn === 'b'
        ? isKingside
          ? 'd4'
          : 'e4'
        : isKingside
        ? 'd5'
        : 'e5';
    const isPrep = movedObj.piece === 'p';
    candidates.push({
      id: `fianchetto_${isPrep ? 'prep' : 'bishop'}_${toSq}`,
      conceptTag: isPrep
        ? `fianchetto_prep_${toSq[0]}`
        : `fianchetto_diagonal_${targetCenterSq}`,
      priority: 82,
      ar: isPrep
        ? isUser
          ? `تفتح الوتر الطويل للفيل لاستهداف مربع ${targetCenterSq} عن بُعد وتجهيز غطاء متماسك للملك.`
          : `يحضّر ${oppNameAr} لنشر الفيل على الوتر الطويل ومراقبة مربع ${targetCenterSq}.`
        : isUser
        ? `تضع الفيل على الوتر الطويل للضغط المبكر على مربع ${targetCenterSq}، وتُعزّز أمان جناح الملك قبل اشتداد اللعب في الوسط.`
        : `يضع ${oppNameAr} الفيل على الوتر الطويل لفرض ضغط مستمر على مربع ${targetCenterSq}.`,
      en: isPrep
        ? isUser
          ? `Carves out the long diagonal so your bishop can target ${targetCenterSq} from afar while reinforcing the king’s shelter.`
          : `${oppNameEn} prepares a long-diagonal bishop aimed straight at ${targetCenterSq}.`
        : isUser
        ? `Places the bishop on the long diagonal to pressure ${targetCenterSq} early while bolstering king safety before the center opens.`
        : `${oppNameEn} posts the bishop on the long diagonal to exert steady pressure on ${targetCenterSq}.`,
      allowConnector: true,
    });
  }

  // -------------------------------------------------------------------------
  // Signal 7: Central & Strategic Pawn Breaks / Space / Prophylaxis
  // -------------------------------------------------------------------------
  if (movedObj.piece === 'p' && !movedObj.captured) {
    const file = toSq[0];
    const isCentralBreak =
      toSq === 'd4' ||
      toSq === 'd5' ||
      toSq === 'e4' ||
      toSq === 'e5' ||
      toSq === 'c5' ||
      toSq === 'c4' ||
      toSq === 'f5' ||
      toSq === 'f4';

    const attacksEnemyCenterPawn = getAttackedSquaresByPiece(
      chessAfter,
      toSq,
      moverTurn
    ).some((sq) => {
      const p = chessAfter.get(sq);
      return p && p.color === oppTurn && p.type === 'p' && EXTENDED_CENTER.includes(sq);
    });

    if (isCentralBreak && attacksEnemyCenterPawn) {
      candidates.push({
        id: `pawn_break_tension_${toSq}`,
        conceptTag: `pawn_break_${toSq}`,
        priority: 84,
        ar: isUser
          ? `تضرب هيكل الوسط في توقيت مناسب لتفكيك مساحة ${oppNameAr} وفتح خطوط نشطة لقطعك.`
          : `يدفع ${oppNameAr} بيدق ${toSq} لخلق توتر فوري في الوسط وتحدّي هيكل بيادقك.`,
        en: isUser
          ? `Strikes at ${oppNameEn}’s central pawns at the right moment to loosen their grip and open lines for your pieces.`
          : `${oppNameEn} pushes ${toSq} to challenge your pawn structure and raise central tension.`,
        allowConnector: true,
      });
    } else if (toSq === 'a6' || toSq === 'h6' || toSq === 'a3' || toSq === 'h3') {
      const preventedJump =
        toSq === 'a6'
          ? 'Bb5 أو Nb5'
          : toSq === 'h6'
          ? 'Bg5'
          : toSq === 'a3'
          ? 'Bb4 أو Nb4'
          : 'Bg4';
      const preventedJumpEn =
        toSq === 'a6'
          ? 'Bb5 or Nb5'
          : toSq === 'h6'
          ? 'Bg5'
          : toSq === 'a3'
          ? 'Bb4 or Nb4'
          : 'Bg4';
      candidates.push({
        id: `prophylaxis_${toSq}`,
        conceptTag: `prophylaxis_${toSq}`,
        priority: 76,
        ar: isUser
          ? `خطوة وقائية هادئة تمنع توغل ${oppNameAr} نحو ${preventedJump} وتُبقي خيارات التوسع على الجناح مفتوحة.`
          : `خطوة وقائية من ${oppNameAr} لإغلاق مربع ${preventedJump} أمام قطعك وتأمين المساحة الجانبية.`,
        en: isUser
          ? `A quiet prophylactic step that rules out ${preventedJumpEn} intrusions while keeping flank expansion open.`
          : `${oppNameEn} takes a prophylactic measure to deny ${preventedJumpEn} and secure flank space.`,
        allowConnector: true,
      });
    } else if (isCentralBreak) {
      const guardedSquares = getAttackedSquaresByPiece(
        chessAfter,
        toSq,
        moverTurn
      ).filter((sq) => EXTENDED_CENTER.includes(sq));
      const keySq = guardedSquares[0] || theme.keySquares[0] || 'd5';
      candidates.push({
        id: `pawn_space_${toSq}`,
        conceptTag: `space_control_${toSq}`,
        priority: 77,
        ar: isUser
          ? `تنتزع مساحة ملموسة وتشدّد الرقابة على مربع ${keySq}، مع فتح مسار مريح لانتشار بقية القطع.`
          : `يكسب ${oppNameAr} مساحة إضافية بـ ${toSq} للضغط على مربع ${keySq} وتضييق خياراتك.`,
        en: isUser
          ? `Claims useful space and tightens control over ${keySq}, clearing lines for the rest of your pieces.`
          : `${oppNameEn} gains space with ${toSq} to clamp down on ${keySq} and restrict your setup.`,
        allowConnector: true,
      });
    } else if (file === 'd' || file === 'e' || file === 'c') {
      const guardedSq =
        getAttackedSquaresByPiece(chessAfter, toSq, moverTurn).find((sq) =>
          EXTENDED_CENTER.includes(sq)
        ) || (moverTurn === 'w' ? 'd4' : 'd5');
      candidates.push({
        id: `pawn_structure_${toSq}`,
        conceptTag: `structure_support_${toSq}`,
        priority: 74,
        ar: isUser
          ? `تثبّت هيكل الوسط وتؤمّن مربع ${guardedSq}، كما تفتح الطريق أمام الفيل للخروج بسلاسة.`
          : `يدعم ${oppNameAr} هيكله المركزي ومربع ${guardedSq} مع تحرير طريق الفيل.`,
        en: isUser
          ? `Stabilizes the pawn structure around ${guardedSq} while clearing the diagonal for your bishop.`
          : `${oppNameEn} bolsters the center around ${guardedSq} and opens a path for their bishop.`,
        allowConnector: true,
      });
    } else {
      candidates.push({
        id: `flank_pawn_${toSq}`,
        conceptTag: `flank_plan_${file}`,
        priority: 70,
        ar: isUser
          ? `تبدأ نشاطاً على الجناح عبر عمود ${file} لتوسيع المساحة وخلق نقطة ضغط إضافية أمام ${oppNameAr}.`
          : `يسعى ${oppNameAr} لاكتساب مساحة على جناح ${file} وتجهيز ضغط جانبي في المرحلة التالية.`,
        en: isUser
          ? `Starts flank play along the ${file}-file to gain space and create a secondary front against ${oppNameEn}.`
          : `${oppNameEn} expands along the ${file}-file to claim flank space for the middlegame.`,
        allowConnector: true,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Signal 8: Rook Activation to Open / Semi-Open / Central Files
  // -------------------------------------------------------------------------
  if (movedObj.piece === 'r') {
    const file = toSq[0];
    const fileStatus = detectFileStatus(chessAfter, file, moverTurn);
    const fileDescAr =
      fileStatus === 'open'
        ? `عمود ${file} المفتوح`
        : fileStatus === 'semi_open'
        ? `عمود ${file} نصف المفتوح`
        : `عمود ${file} المحوري`;
    const fileDescEn =
      fileStatus === 'open'
        ? `the open ${file}-file`
        : fileStatus === 'semi_open'
        ? `the semi-open ${file}-file`
        : `the key ${file}-file`;
    candidates.push({
      id: `rook_file_${toSq}`,
      conceptTag: `rook_file_${file}`,
      priority: 81,
      ar: isUser
        ? `تشغل ${fileDescAr} بالرخ لدعم الوسط وإعداد الضغط المستمر مع الانتقال إلى وسط الدور.`
        : `يُشرك ${oppNameAr} الرخ على ${fileDescAr} لدعم خطته المركزية والضغط على الخطوط.`,
      en: isUser
        ? `Claims ${fileDescEn} with the rook to back up the center and build lasting pressure into the middlegame.`
        : `${oppNameEn} brings the rook onto ${fileDescEn} to back their central plan.`,
      allowConnector: true,
    });
  }

  // -------------------------------------------------------------------------
  // Signal 9: Minor Piece & Queen Activity (Concrete Target Squares, NEVER surface description!)
  // -------------------------------------------------------------------------
  if (movedObj.piece === 'n' || movedObj.piece === 'b' || movedObj.piece === 'q') {
    const attackedSquares = getAttackedSquaresByPiece(chessAfter, toSq, moverTurn);
    const hitEnemyPieces = attackedSquares
      .map((sq) => ({ sq, piece: chessAfter.get(sq) }))
      .filter((x) => x.piece && x.piece.color === oppTurn && x.piece.type !== 'k')
      .sort(
        (a, b) =>
          (PIECE_VALUE[b.piece!.type] ?? 0) - (PIECE_VALUE[a.piece!.type] ?? 0)
      );

    const centralControlled = attackedSquares.filter((sq) =>
      CENTRAL_SQUARES.includes(sq)
    );
    const themeControlled = attackedSquares.filter((sq) =>
      theme.keySquares.includes(sq)
    );
    const primaryTargetSq =
      themeControlled[0] || centralControlled[0] || theme.keySquares[0] || 'd4';
    const secondaryTargetSq =
      themeControlled[1] || centralControlled[1] || null;

    if (hitEnemyPieces.length > 0) {
      const tgt = hitEnemyPieces[0];
      const tgtAr = PIECE_AR[tgt.piece!.type];
      const tgtEn = PIECE_EN[tgt.piece!.type];
      candidates.push({
        id: `pressure_${movedObj.piece}_${tgt.sq}`,
        conceptTag: `pressure_${tgt.sq}`,
        priority: 80,
        ar: isUser
          ? `تفرض ضغطاً فورياً على ${tgtAr} في ${tgt.sq} وتُجبر ${oppNameAr} على التفاعل مع تهديدك بدلاً من تنفيذ خطته بهدوء.`
          : `يضغط ${oppNameAr} مباشرةً على ${tgtAr} في ${tgt.sq} لاختبار صلابة دفاعك وكسب المبادرة.`,
        en: isUser
          ? `Puts immediate pressure on the ${tgtEn} on ${tgt.sq}, forcing ${oppNameEn} to respond instead of executing their own plan freely.`
          : `${oppNameEn} immediately pressures your ${tgtEn} on ${tgt.sq} to contest the initiative.`,
        allowConnector: true,
      });
    }

    if (movedObj.piece === 'q') {
      candidates.push({
        id: `queen_coord_${toSq}`,
        conceptTag: `queen_coordination_${toSq}`,
        priority: 75,
        ar: isUser
          ? `تربط الرخين معاً وتُوجّه ضغطاً مرناً نحو مربع ${primaryTargetSq}، تمهيداً للانتقال السلس نحو خطط وسط الدور.`
          : `يُحسّن ${oppNameAr} موقع وزيره لربط الرخين وتكثيف الضغط على مربع ${primaryTargetSq}.`,
        en: isUser
          ? `Connects the rooks and adds flexible queen pressure toward ${primaryTargetSq} as the game transitions into the middlegame.`
          : `${oppNameEn} connects the rooks and aims the queen toward ${primaryTargetSq} for the middlegame.`,
        allowConnector: true,
      });
    } else if (centralControlled.length > 0 || themeControlled.length > 0) {
      const pairAr = secondaryTargetSq
        ? `مربعي ${primaryTargetSq} و${secondaryTargetSq}`
        : `مربع ${primaryTargetSq}`;
      const pairEn = secondaryTargetSq
        ? `${primaryTargetSq} and ${secondaryTargetSq}`
        : primaryTargetSq;

      candidates.push({
        id: `square_fight_${movedObj.piece}_${toSq}_${primaryTargetSq}`,
        conceptTag: `square_fight_${primaryTargetSq}`,
        priority: 76,
        ar: isUser
          ? `تُكثّف الرقابة على ${pairAr} وتُصعّب على ${oppNameAr} التمدد في الوسط دون مقابل.`
          : `يُعزّز ${oppNameAr} سيطرته على ${pairAr} لتقييد ردودك المضادة في الوسط.`,
        en: isUser
          ? `Tightens your grip over ${pairEn}, making it much harder for ${oppNameEn} to expand in the center unchallenged.`
          : `${oppNameEn} strengthens control over ${pairEn} to curb your central counterplay.`,
        allowConnector: true,
      });
    }

    // Secondary angle for anti-repetition (castling prep or rerouting)
    if (
      (movedObj.piece === 'n' || movedObj.piece === 'b') &&
      isKingUncastledInCenter(chessAfter, moverTurn)
    ) {
      candidates.push({
        id: `clear_castle_${movedObj.piece}_${toSq}`,
        conceptTag: 'castling_preparation',
        priority: 72,
        ar: isUser
          ? `تُخلي الصف الخلفي لتسريع التبييت وتمنح قطعك انتشاراً متناسقاً قبل بدء الاشتباك المركزي.`
          : `يُمهّد ${oppNameAr} لإكمال التبييت وتفعيل قطعه الخفيفة قبل فتح الخطوط في الوسط.`,
        en: isUser
          ? `Clears the back rank for rapid castling while keeping your pieces ready before central contact begins.`
          : `${oppNameEn} clears the back rank to castle quickly before the center opens up.`,
        allowConnector: true,
      });
    }

    // Tertiary angle: rerouting / prophylaxis / opening theme link
    const targetBreak =
      (moverColor === 'white'
        ? theme.targetBreaksWhite[0]
        : theme.targetBreaksBlack[0]) || 'd4';
    candidates.push({
      id: `prep_break_${movedObj.piece}_${toSq}`,
      conceptTag: `plan_break_${targetBreak}`,
      priority: 68,
      ar: isUser
        ? `تضع القطعة في موقع مرن يدعم لاحقاً خطة الكسر بـ ${targetBreak} ويُبقي هيكل قطعك جاهزاً لوسط الدور.`
        : `يُعيد ${oppNameAr} تموضع القطعة لدعم خطته المستقبلية حول كسر ${targetBreak}.`,
      en: isUser
        ? `Posts the piece flexibly to support a future ${targetBreak} break as the middlegame takes shape.`
        : `${oppNameEn} positions the piece to back up a future ${targetBreak} break.`,
      allowConnector: true,
    });
  }

  // Fallback candidate if nothing matched (e.g. rare king step)
  if (candidates.length === 0) {
    const keySq = theme.keySquares[0] || 'd4';
    candidates.push({
      id: `structural_flex_${ply}_${uci}`,
      conceptTag: `structural_step_${toSq}`,
      priority: 50,
      ar: isUser
        ? `خطوة متزنة تحافظ على صلابة الموقف وتُبقي الرقابة قائمة حول مربع ${keySq}.`
        : `خطوة هادئة من ${oppNameAr} تحفظ تماسك الموقف حول مربع ${keySq}.`,
      en: isUser
        ? `A steady move that keeps the structure solid and maintains a firm eye on ${keySq}.`
        : `${oppNameEn} plays steadily to keep the position cohesive around ${keySq}.`,
    });
  }

  // -------------------------------------------------------------------------
  // Line-Level Anti-Repetition Candidate Selection
  // -------------------------------------------------------------------------
  candidates.sort((a, b) => b.priority - a.priority);

  let chosen = candidates[0];
  if (state) {
    // Score each candidate penalizing consecutive concept tag repetition, reused templates, and reused openers/sentences
    let bestScore = -Infinity;
    for (const cand of candidates) {
      let score = cand.priority;
      if (state.lastConceptTag && cand.conceptTag === state.lastConceptTag) {
        score -= 45; // Strongly avoid repeating the same concept on consecutive plies!
      }
      if (state.usedConceptTags.slice(-2).includes(cand.conceptTag)) {
        score -= 22;
      }
      if (state.usedTemplateIds.has(cand.id)) {
        score -= 35;
      }
      if (
        state.usedSentencesAr.has(normalizeForDedupe(cand.ar)) ||
        state.usedSentencesEn.has(normalizeForDedupe(cand.en))
      ) {
        score -= 60;
      }
      if (
        state.usedOpenersAr.slice(-2).includes(extractOpenerKey(cand.ar)) ||
        state.usedOpenersEn.slice(-2).includes(extractOpenerKey(cand.en))
      ) {
        score -= 15;
      }
      if (score > bestScore) {
        bestScore = score;
        chosen = cand;
      }
    }
  }

  let arText = chosen.ar.trim();
  let enText = chosen.en.trim();

  // Optional natural discourse connector when logically building on earlier plies in the line
  const shouldConnect =
    Boolean(state) &&
    chosen.allowConnector &&
    ply >= 7 &&
    !arText.startsWith('استكمالاً') &&
    !arText.startsWith('في هذه اللحظة') &&
    !arText.startsWith('وبعد') &&
    !arText.startsWith('رداً');

  if (shouldConnect && state) {
    const stageConnectors: ReadonlyArray<{ ar: string; en: string; avoidAr?: string; avoidEn?: string }> =
      ply >= 11
        ? [
            { ar: 'في هذه المرحلة، ', en: 'At this stage, ' },
            { ar: 'ومع الانتقال لوسط الدور، ', en: 'Transitioning into the middlegame, ', avoidAr: 'وسط الدور', avoidEn: 'middlegame' },
            { ar: 'وبعد أن استقر الوسط، ', en: 'With the center now settled, ', avoidAr: 'الوسط', avoidEn: 'center' },
          ]
        : [
            { ar: 'في هذه اللحظة، ', en: 'At this point, ' },
            { ar: 'استكمالاً لخطة الافتتاح، ', en: 'Building on the opening setup, ', avoidAr: 'الافتتاح', avoidEn: 'opening' },
            { ar: 'لمواصلة الضغط، ', en: 'Keeping up the pressure, ', avoidAr: 'الضغط', avoidEn: 'pressure' },
          ];

    // Add connector sparingly (~every 3rd eligible ply, never twice in a row and never echoing body keywords)
    if (ply % 3 === 0) {
      const baseIdx =
        (hashCoachSeed(theme.id, ply, san, 'conn') + state.lastConnectorIdx + 1) %
        stageConnectors.length;
      for (let offset = 0; offset < stageConnectors.length; offset++) {
        const idx = (baseIdx + offset) % stageConnectors.length;
        if (idx === state.lastConnectorIdx) continue;
        const conn = stageConnectors[idx];
        if (conn.avoidAr && arText.includes(conn.avoidAr)) continue;
        if (conn.avoidEn && enText.toLowerCase().includes(conn.avoidEn)) continue;
        arText = `${conn.ar}${arText}`;
        enText = `${conn.en}${enText.charAt(0).toLowerCase()}${enText.slice(1)}`;
        state.lastConnectorIdx = idx;
        break;
      }
    }
  }

  // Append brief PV follow-up OR concrete consequence when explanation is a single crisp sentence
  const arSentenceCount = arText.split(/[.!؟?؛]+/).filter((s) => s.trim().length > 4).length;
  if (arSentenceCount <= 1) {
    const consequence = formatShortConsequence({
      chessAfter,
      moverColor: moverTurn,
      oppColor: oppTurn,
      loomingBreak: loomingOppBreak,
      isUserMove: isUser,
    });
    if (
      consequence &&
      chosen.conceptTag !== 'king_safety_castle' &&
      !arText.includes(loomingOppBreak || '___')
    ) {
      arText = `${ensureSentenceEnd(arText)} ${consequence.ar}`;
      enText = `${ensureSentenceEnd(enText)} ${consequence.en}`;
    } else if (
      pvNext &&
      pvNext.san !== san &&
      !arText.includes(pvNext.san) &&
      (pvNext.san.startsWith('O-O') ||
        pvNext.san === 'd4' ||
        pvNext.san === 'd5' ||
        pvNext.san === 'c5' ||
        pvNext.san === 'e5' ||
        pvNext.san === 'f5' ||
        pvNext.san === 'Re1' ||
        pvNext.san === 'Rd1')
    ) {
      const followupAr = pvNext.san.startsWith('O-O')
        ? 'تمهيداً لتأمين الملك بالتبييت في النقلة التالية.'
        : `مع التحضير للخطوة التالية بـ ${pvNext.san}.`;
      const followupEn = pvNext.san.startsWith('O-O')
        ? 'This also clears the way to castle on the very next turn.'
        : `This prepares the logical follow-up ${pvNext.san}.`;
      arText = `${ensureSentenceEnd(arText)} ${followupAr}`;
      enText = `${ensureSentenceEnd(enText)} ${followupEn}`;
    }
  }

  // Final safety: guarantee never repeating exact same sentence inside the same line
  if (state) {
    const normAr = normalizeForDedupe(arText);
    if (state.usedSentencesAr.has(normAr)) {
      const targetBreak =
        (moverColor === 'white'
          ? theme.targetBreaksWhite[0]
          : theme.targetBreaksBlack[0]) || 'd4';
      arText = `${ensureSentenceEnd(arText)} وتُبقي خطة ${targetBreak} جاهزة في التوقيت المناسب.`;
      enText = `${ensureSentenceEnd(enText)} It keeps the ${targetBreak} plan ready at the right moment.`;
    }

    state.usedConceptTags.push(chosen.conceptTag);
    state.usedTemplateIds.add(chosen.id);
    state.usedOpenersAr.push(extractOpenerKey(arText));
    state.usedOpenersEn.push(extractOpenerKey(enText));
    state.usedSentencesAr.add(normalizeForDedupe(arText));
    state.usedSentencesEn.add(normalizeForDedupe(enText));
    state.lastConceptTag = chosen.conceptTag;
    state.lastMoverColor = moverColor;
  }

  return {
    explanation: {
      ar: ensureSentenceEnd(arText),
      en: ensureSentenceEnd(enText),
    },
    conceptTag: chosen.conceptTag,
  };
}

// ============================================================================
// 5. Mature Trap & Common Opponent Mistake Narration
// ============================================================================

function inspectTrapConcreteFlaw(params: {
  fenBefore: string;
  uci: string;
  san: string;
  punishReplyUci?: string;
  punishReplySan?: string;
  theme: OpeningThemeProfile;
}): {
  temptationAr: string;
  temptationEn: string;
  flawAr: string;
  flawEn: string;
  punishGoalAr: string;
  punishGoalEn: string;
} {
  const { fenBefore, uci, san, punishReplyUci, punishReplySan, theme } = params;
  const fallbackKeySq = theme.keySquares[0] || 'd5';

  try {
    const before = new Chess(fenBefore);
    const after = new Chess(fenBefore);
    const moved = after.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });

    if (moved) {
      const oppColor = moved.color;
      const userColor: Color = oppColor === 'w' ? 'b' : 'w';
      const toSq = moved.to as Square;

      // Check how the user's punishing reply works on `after`
      let punishMove: ReturnType<Chess['move']> | null = null;
      if (punishReplyUci && punishReplyUci.length >= 4) {
        const afterPunish = new Chess(after.fen());
        punishMove = afterPunish.move({
          from: punishReplyUci.slice(0, 2) as Square,
          to: punishReplyUci.slice(2, 4) as Square,
          promotion: punishReplyUci.length >= 5 ? punishReplyUci[4] : undefined,
        });
      }

      // 1. Premature queen sortie
      if (moved.piece === 'q') {
        return {
          temptationAr: `نقلة ${san} مغرية وشائعة لأنها تبحث عن تهديد مباشر مبكر`,
          temptationEn: `${san} is a common temptation aimed at quick threats`,
          flawAr:
            'لكنها تُخرج الوزير قبل أوانه وتمنحك تمبو مجانياً لنشر قطعك والاستيلاء على المبادرة',
          flawEn:
            'but it brings the queen out too early and hands you free development tempos to seize the initiative',
          punishGoalAr: punishReplySan
            ? `عاقب هذا التسرع بنقلة ${punishReplySan} لملاحقة الوزير وكسب المبادرة فوراً.`
            : 'استثمر التمبو المجاني فوراً لتوسيع تفوقك في الانتشار والمبادرة.',
          punishGoalEn: punishReplySan
            ? `Punish this haste with ${punishReplySan}, gaining tempo on the queen and taking over the initiative.`
            : 'Use the free tempo immediately to race ahead in development and take the initiative.',
        };
      }

      // 2. Punishing reply wins material immediately (capture!)
      if (punishMove && punishMove.captured) {
        const capAr = PIECE_AR[punishMove.captured];
        const capEn = PIECE_EN[punishMove.captured];
        const targetSq = punishMove.to;
        return {
          temptationAr: `نقلة ${san} تبدو طبيعية وشائعة بين اللاعبين هنا`,
          temptationEn: `${san} looks natural and shows up often in human games`,
          flawAr: `لكنها تترك ${capAr} على مربع ${targetSq} مكشوفاً دون حماية كافية`,
          flawEn: `but it leaves the ${capEn} on ${targetSq} inadequately defended`,
          punishGoalAr: punishReplySan
            ? `الرد الدقيق ${punishReplySan} يستثمر هذا الخلل فوراً ويكسب مادة صافية.`
            : `استغل الثغرة على ${targetSq} فوراً لكسب مادة صافية والانفراد بالمبادرة.`,
          punishGoalEn: punishReplySan
            ? `${punishReplySan} immediately exploits the loose ${capEn} on ${targetSq} to win clean material.`
            : `Exploit the loose target on ${targetSq} right away to win clean material.`,
        };
      }

      // 3. Flank pawn push (h3, h4, g4, a3, b4, f4) neglecting center/king safety
      if (moved.piece === 'p' && (toSq[0] === 'h' || toSq[0] === 'g' || toSq[0] === 'a' || toSq[0] === 'f')) {
        const kingInCenter = isKingUncastledInCenter(after, oppColor);
        const flawAr =
          toSq[0] === 'g' || toSq[0] === 'f'
            ? `لكنها تُضعف غطاء الملك ومربعات جناح الملك وتُهمل السيطرة على مربع ${fallbackKeySq}`
            : kingInCenter
            ? `لكنها تُهدر وقتاً ثميناً بينما الملك ما زال في الوسط وتترك مربع ${fallbackKeySq} بلا حماية كافية`
            : `لكنها بطيئة وتترك مربع ${fallbackKeySq} بلا ضغط كافٍ مما يمنحك تمبو مجانياً للاستيلاء على المبادرة`;
        const flawEn =
          toSq[0] === 'g' || toSq[0] === 'f'
            ? `but it loosens the king’s pawn shelter and neglects control over ${fallbackKeySq}`
            : kingInCenter
            ? `but it wastes a valuable tempo while the king is still uncastled and leaves ${fallbackKeySq} underdefended`
            : `but it is too slow, leaving ${fallbackKeySq} uncontested and handing you a free tempo to seize the initiative`;

        return {
          temptationAr: `نقلة ${san} مغرية وشائعة هنا كخطوة احترازية أو جانبية`,
          temptationEn: `${san} is a tempting and common sideline move here`,
          flawAr,
          flawEn,
          punishGoalAr: punishReplySan
            ? `تستثمر هذا البطء فوراً عبر ${punishReplySan} لانتزاع المبادرة والضغط في الوسط.`
            : 'تستثمر هذا البطء فوراً باللعب النشط في الوسط قبل أن يُكمل الخصم انتشاره.',
          punishGoalEn: punishReplySan
            ? `Capitalize on this loss of time immediately with ${punishReplySan} to seize the initiative in the center.`
            : 'Capitalize on the slow flank move immediately with active central play.',
        };
      }

      // 4. King move forfeiting castling
      if (moved.piece === 'k' && !moved.flags.includes('k') && !moved.flags.includes('q')) {
        return {
          temptationAr: `نقلة ${san} قد تبدو محاولة لتفادي التهديدات`,
          temptationEn: `${san} may look like an attempt to sidestep threats`,
          flawAr: 'لكنها تحرم الملك من التبييت وتتركه هدفاً سهلاً بمجرد فتح الخطوط الوسطى',
          flawEn: 'but it forfeits castling rights and strands the king as a target once the center opens',
          punishGoalAr: punishReplySan
            ? `استغل بقاء الملك في الوسط بنقلة ${punishReplySan} لفتح الخطوط سريعاً.`
            : 'افتح الخطوط في الوسط سريعاً قبل أن يجد الخصم ملاذاً لملكه.',
          punishGoalEn: punishReplySan
            ? `Exploit the uncastled king immediately with ${punishReplySan} to open central lines.`
            : 'Open lines in the center quickly while the opposing king is stranded.',
        };
      }

      // 5. General tactical/positional oversight: check if opponent's moved piece is itself exposed or left a key square undefended
      const userAttacksTo = after.attackers(toSq, userColor).length;
      const oppDefendsTo = after.attackers(toSq, oppColor).length;
      if (userAttacksTo > oppDefendsTo) {
        return {
          temptationAr: `نقلة ${san} شائعة عند البشر لأنها تبدو نشطة في ظاهرها`,
          temptationEn: `${san} is popular in human games because it looks active at first glance`,
          flawAr: `لكن القطعة على ${toSq} تصبح هدفاً مكشوفاً وتمنحك تمبو مجانياً للاستيلاء على المبادرة`,
          flawEn: `but the piece on ${toSq} becomes an exposed target, handing you a free tempo to take over`,
          punishGoalAr: punishReplySan
            ? `انقضّ على هذا التسرع بنقلة ${punishReplySan} لاستثمار الخلل التكتيكي فوراً.`
            : 'استغل القطعة المكشوفة فوراً لانتزاع المبادرة.',
          punishGoalEn: punishReplySan
            ? `Exploit the overextended piece right away with ${punishReplySan}.`
            : 'Target the exposed piece right away to seize the initiative.',
        };
      }

      // Default concrete flaw naming key square + tempo
      const undefendedKeySq =
        theme.keySquares.find((sq) => {
          const prevDef = before.attackers(sq as Square, oppColor).length;
          const nowDef = after.attackers(sq as Square, oppColor).length;
          return nowDef < prevDef;
        }) || fallbackKeySq;

      return {
        temptationAr: `نقلة ${san} مغرية وشائعة هنا`,
        temptationEn: `${san} is a tempting and common human move here`,
        flawAr: `لكنها تترك مربع ${undefendedKeySq} بلا حماية كافية وتمنحك تمبو مجانياً للاستيلاء على المبادرة`,
        flawEn: `but it leaves ${undefendedKeySq} underprotected and hands you a free tempo to seize the initiative`,
        punishGoalAr: punishReplySan
          ? `ردّ عليها مباشرة بنقلة ${punishReplySan} للاستيلاء على مربع ${undefendedKeySq} وفرض شروطك.`
          : `استغل الضعف على مربع ${undefendedKeySq} فوراً لفرض شروطك على الموقف.`,
        punishGoalEn: punishReplySan
          ? `Meet it directly with ${punishReplySan} to take over ${undefendedKeySq} and dictate the play.`
          : `Exploit the softened ${undefendedKeySq} square right away to dictate the play.`,
      };
    }
  } catch {
    // fallback below
  }

  return {
    temptationAr: `نقلة ${san} شائعة بين اللاعبين هنا`,
    temptationEn: `${san} appears often in human games here`,
    flawAr: `لكنها تترك مربع ${fallbackKeySq} مكشوفاً وتمنحك فرصة واضحة لانتزاع المبادرة`,
    flawEn: `but it softens ${fallbackKeySq} and gives you a clear opening to seize the initiative`,
    punishGoalAr: punishReplySan
      ? `الرد الدقيق ${punishReplySan} يستثمر هذا الخلل مباشرة.`
      : 'استثمر هذا الخلل فوراً بانتشار نشط وضغط مباشر في الوسط.',
    punishGoalEn: punishReplySan
      ? `${punishReplySan} punishes this inaccuracy directly.`
      : 'Capitalize on the flaw right away with active central play.',
  };
}

export function narrateCommonTrapOpponentMove(params: {
  fenBefore: string;
  uci: string;
  san: string;
  moverColor: PlayerColor;
  userColor: PlayerColor;
  opponentCpLoss: number;
  punishReplyUci?: string;
  punishReplySan?: string;
  theme: OpeningThemeProfile;
  state?: OpeningLineNarrativeState;
}): { explanation: BilingualText; conceptTag: string } {
  const flaw = inspectTrapConcreteFlaw({
    fenBefore: params.fenBefore,
    uci: params.uci,
    san: params.san,
    punishReplyUci: params.punishReplyUci,
    punishReplySan: params.punishReplySan,
    theme: params.theme,
  });

  const ar = `${flaw.temptationAr}، ${flaw.flawAr}.`;
  const en = `${flaw.temptationEn}, ${flaw.flawEn}.`;

  if (params.state) {
    params.state.usedConceptTags.push('trap_flaw_identified');
    params.state.lastConceptTag = 'trap_flaw_identified';
    params.state.usedSentencesAr.add(normalizeForDedupe(ar));
    params.state.usedSentencesEn.add(normalizeForDedupe(en));
  }

  return {
    explanation: { ar, en },
    conceptTag: 'trap_flaw_identified',
  };
}

export function narrateTrapPunishmentReply(params: {
  fenBefore: string;
  uci: string;
  san: string;
  moverColor: PlayerColor;
  userColor: PlayerColor;
  prevMoveSan?: string;
  prevMoveUci?: string;
  theme: OpeningThemeProfile;
  state?: OpeningLineNarrativeState;
}): { explanation: BilingualText; conceptTag: string } {
  const { fenBefore, uci, san, prevMoveSan, theme, state } = params;
  const fallbackKeySq = theme.keySquares[0] || 'd5';

  let ar = '';
  let en = '';
  try {
    const after = new Chess(fenBefore);
    const moved = after.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
    if (moved) {
      const oppCtxAr = prevMoveSan ? ` على ${prevMoveSan}` : '';
      const oppCtxEn = prevMoveSan ? ` to ${prevMoveSan}` : '';
      if (moved.captured) {
        const capAr = PIECE_AR[moved.captured];
        const capEn = PIECE_EN[moved.captured];
        ar = `رد عملي وحاسم${oppCtxAr}: تقتنص ${capAr} على ${moved.to} وتُحوّل خطأ الخصم فوراً إلى مكسب مادي ملموس.`;
        en = `A clean punishment${oppCtxEn}: you win the ${capEn} on ${moved.to} and convert the opponent’s slip into concrete material.`;
      } else if (after.inCheck()) {
        ar = `تستغل الثغرة فوراً بكش بتمبو مباشر يُربك دفاع الخصم ويُبقيك المتحكم بإيقاع اللعب.`;
        en = `Exploits the slip right away with a forcing check, keeping the opponent on the back foot.`;
      } else {
        const attacked = getAttackedSquaresByPiece(after, moved.to as Square, moved.color);
        const hitTarget = attacked.find((sq) => {
          const p = after.get(sq);
          return p && p.color !== moved.color && p.type !== 'k';
        });
        if (hitTarget) {
          const tp = after.get(hitTarget)!;
          ar = `تستثمر تسرع الخصم${oppCtxAr} بمهاجمة ${PIECE_AR[tp.type]} في ${hitTarget} بتمبو مجاني وانتزاع المبادرة في الوسط.`;
          en = `Punishes the slip${oppCtxEn} by attacking the ${PIECE_EN[tp.type]} on ${hitTarget} with tempo and seizing the central initiative.`;
        } else {
          ar = `رد مباشر يستثمر الخلل الذي تركه الخصم${oppCtxAr} للاستيلاء على مربع ${fallbackKeySq} وتوسيع تفوقك في النشاط.`;
          en = `Directly exploits the flaw left behind${oppCtxEn}, claiming ${fallbackKeySq} and seizing active play.`;
        }
      }
    }
  } catch {
    // fallback below
  }

  if (!ar) {
    ar = `تستغل خطأ الخصم فوراً بنقلة ${san} لانتزاع المبادرة وفرض خطتك في الوسط.`;
    en = `${san} punishes the opponent’s mistake right away, seizing the initiative in the center.`;
  }

  if (state) {
    state.usedConceptTags.push('trap_punishment_execution');
    state.lastConceptTag = 'trap_punishment_execution';
    state.usedSentencesAr.add(normalizeForDedupe(ar));
    state.usedSentencesEn.add(normalizeForDedupe(en));
  }

  return {
    explanation: { ar, en },
    conceptTag: 'trap_punishment_execution',
  };
}

// ============================================================================
// 6. Spoiler-Free Conceptual Quiz Hint Builder (Mature & Causal)
// ============================================================================

export function buildMatureSpoilerFreeQuizHint(params: {
  fenBefore: string;
  uci: string;
  san: string;
  isTrapPunishment?: boolean;
  theme?: OpeningThemeProfile;
}): BilingualText {
  const { fenBefore, uci, san, isTrapPunishment = false, theme } = params;
  const fromSq = uci.slice(0, 2) as Square;
  const toSq = uci.slice(2, 4).toLowerCase();
  const isSafe = (text: string) =>
    !text.toLowerCase().includes(toSq) && !text.includes(san);

  if (isTrapPunishment) {
    const ar = 'عاقب ثغرة الخصم مباشرةً بالقطعة المظلّلة وانتزع المبادرة.';
    const en = 'Punish the flaw the opponent just left behind with the highlighted piece.';
    if (isSafe(ar) && isSafe(en)) return { ar, en };
  }

  try {
    const chess = new Chess(fenBefore);
    const piece = chess.get(fromSq);
    const after = new Chess(fenBefore);
    const moved = after.move({
      from: fromSq,
      to: toSq as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });

    if (san.startsWith('O-O')) {
      return {
        ar: 'أمّن ملكك بالتبييت قبل أن يُفتح الوسط وأشرك الرخ في اللعب.',
        en: 'Shelter your king by castling before the center opens and connect your rooks.',
      };
    }

    if (moved?.captured) {
      const ar = 'نفّذ التبادل أو الاستعادة الدقيقة بالقطعة المظلّلة للحفاظ على توازن الهيكل.';
      const en = 'Use the highlighted piece for the timely capture to keep your structure intact.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'b' && (toSq === 'g7' || toSq === 'g2' || toSq === 'b7' || toSq === 'b2')) {
      const ar = 'ضع الفيل المظلّل على الوتر الطويل لفرض ضغط مبكر على الوسط.';
      const en = 'Place the highlighted bishop on the long diagonal to pressure the center.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'n') {
      const ar = 'اشترك بالحصان المظلّل في الصراع على المربعات الحساسة في الوسط.';
      const en = 'Bring the highlighted knight into the fight for the key central squares.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'b') {
      const ar = 'وجّه الفيل المظلّل نحو الوتر المؤثر لدعم خطتك في هذا التفريع.';
      const en = 'Aim the highlighted bishop down the key diagonal for this variation.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'r') {
      const ar = 'فعّل الرخ المظلّل على العمود الأهم لدعم خطة الوسط أو الجناح.';
      const en = 'Bring the highlighted rook onto the most useful file to support your plan.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'q') {
      const ar = 'اربط قطعك بالوزير المظلّل وزد الضغط على نقطة الضعف في معسكر الخصم.';
      const en = 'Coordinate your pieces with the highlighted queen and increase pressure on the opponent’s weak point.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }

    if (piece?.type === 'p') {
      const keySqHint =
        theme && theme.keySquares[0] && theme.keySquares[0] !== toSq
          ? theme.keySquares[0]
          : null;
      const ar = keySqHint
        ? `استخدم البيدق المظلّل لتدعيم الهيكل ومنافسة مربع ${keySqHint} في الوسط.`
        : 'استخدم البيدق المظلّل لتحدي الوسط أو فتح خطوط لقطعك.';
      const en = keySqHint
        ? `Use the highlighted pawn to contest ${keySqHint} and support your structure.`
        : 'Advance the highlighted pawn to challenge the center or open piece lines.';
      if (isSafe(ar) && isSafe(en)) return { ar, en };
    }
  } catch {
    // fallback
  }

  return {
    ar: 'استخدم القطعة المظلّلة لتنفيذ الفكرة الأساسية في هذا الموقف.',
    en: 'Use the highlighted piece to execute the main idea in this position.',
  };
}

// ============================================================================
// 7. In-Place Narrative Upgrade for Saved "In Progress" Courses (Preserves Progress!)
// ============================================================================

export function needsNarrativeUpgrade(course: OpeningCourse | null | undefined): boolean {
  if (!course || !course.isAdoptedCustom) return false;
  const ver = course.adoptedMeta?.narrativeVersion ?? 1;
  return ver < CURRENT_OPENING_NARRATIVE_VERSION;
}

/**
 * Upgrades all explanations, branch choice summaries, trap copy, and quiz hints of a saved
 * adopted OpeningCourse to the latest mature Opening Coach Narrative Engine — 100% offline,
 * keeping every node `id`, `uci`, `san`, `lineMeta.lineId`, and `personalInsight` untouched
 * so completed-line progress stays 100% intact.
 */
export function upgradeAdoptedCourseNarrative(course: OpeningCourse): OpeningCourse {
  const theme = resolveOpeningThemeProfile({
    eco: course.eco,
    openingNameEn: course.title.en,
    openingNameAr: course.title.ar,
    canonicalOpeningId: course.canonicalOpeningId,
    sanHistory: course.adoptedMeta?.trunkMovesSan,
  });

  const initialFen = new Chess().fen();

  function upgradeNodes(
    nodes: readonly OpeningMoveNode[],
    fenBefore: string,
    ply: number,
    sanHistory: readonly string[],
    prevMove: { san?: string; uci?: string; isTrap?: boolean },
    parentState: OpeningLineNarrativeState
  ): OpeningMoveNode[] {
    const upgradedSiblings: OpeningMoveNode[] = [];

    for (const node of nodes) {
      // Each sibling branch clones the parent's line-continuity state so parallel lines don't pollute each other
      const branchState = cloneOpeningLineNarrativeState(parentState);
      const nextSans = [...sanHistory, node.san];

      let fenAfter = fenBefore;
      let moverColor: PlayerColor = ply % 2 === 1 ? 'white' : 'black';
      try {
        const c = new Chess(fenBefore);
        const m = c.move({
          from: node.uci.slice(0, 2) as Square,
          to: node.uci.slice(2, 4) as Square,
          promotion: node.uci.length >= 5 ? node.uci[4] : undefined,
        });
        if (m) {
          fenAfter = c.fen();
          moverColor = m.color === 'w' ? 'white' : 'black';
        }
      } catch {
        // keep safe fallback
      }

      const isUserMove = moverColor === course.userColor;
      const isTrapOppMove = Boolean(node.isTrapPunishment && !isUserMove);
      const isTrapUserReply = Boolean(
        (node.isTrapPunishment && isUserMove) || (prevMove.isTrap && isUserMove)
      );

      // Peek at first child as the punishment reply when narrating an opponent trap move
      const firstChild = node.children?.[0];
      const narrated = narrateOpeningMove({
        fenBefore,
        uci: node.uci,
        san: node.san,
        ply,
        moverColor,
        userColor: course.userColor,
        openingEco: course.eco,
        openingNameAr: course.title.ar,
        openingNameEn: course.title.en,
        canonicalOpeningId: course.canonicalOpeningId,
        sanHistoryUpToHere: nextSans,
        prevMoveSan: prevMove.san,
        prevMoveUci: prevMove.uci,
        isTrapOpponentMove: isTrapOppMove,
        isTrapPunishmentReply: isTrapUserReply,
        punishReplyUci: isTrapOppMove ? firstChild?.uci : undefined,
        punishReplySan: isTrapOppMove ? firstChild?.san : undefined,
        state: branchState,
      });

      const upgradedChildren =
        node.children && node.children.length > 0
          ? upgradeNodes(
              node.children,
              fenAfter,
              ply + 1,
              nextSans,
              { san: node.san, uci: node.uci, isTrap: isTrapOppMove },
              branchState
            )
          : undefined;

      const updatedBranchSummary: BilingualText | undefined =
        nodes.length > 1
          ? node.isPersonalChoiceOption
            ? {
                ar: `خيارك من مبارياتك (${node.san}) — ${narrated.explanation.ar}`,
                en: `From your games (${node.san}) — ${narrated.explanation.en}`,
              }
            : narrated.explanation
          : node.branchChoiceSummary;

      const updatedQuizHint: BilingualText | undefined = isUserMove
        ? buildMatureSpoilerFreeQuizHint({
            fenBefore,
            uci: node.uci,
            san: node.san,
            isTrapPunishment: isTrapUserReply,
            theme,
          })
        : node.quizHint;

      const updatedLineMeta = node.lineMeta
        ? {
            ...node.lineMeta,
            summary:
              node.lineMeta.lineKind === 'trap_punishment'
                ? {
                    ar: `نقلة بشرية شائعة تترك ثغرة ملموسة في الموقف — تتدرّب هنا على استثمارها بهدوء ودقة.`,
                    en: `A common human slip that leaves a concrete flaw — practice exploiting it cleanly.`,
                  }
                : node.lineMeta.summary,
          }
        : undefined;

      upgradedSiblings.push({
        ...node,
        explanation: narrated.explanation,
        ...(updatedBranchSummary ? { branchChoiceSummary: updatedBranchSummary } : {}),
        ...(updatedQuizHint ? { quizHint: updatedQuizHint } : {}),
        ...(updatedLineMeta ? { lineMeta: updatedLineMeta } : {}),
        ...(upgradedChildren && upgradedChildren.length > 0
          ? { children: upgradedChildren }
          : {}),
      });
    }

    return upgradedSiblings;
  }

  const upgradedRoots = upgradeNodes(
    course.roots,
    initialFen,
    1,
    [],
    {},
    createOpeningLineNarrativeState()
  );

  return {
    ...course,
    coachWelcome: {
      greeting: course.coachWelcome.greeting,
      coreIdea: {
        ar: theme.coreIdeaAr,
        en: theme.coreIdeaEn,
      },
    },
    roots: upgradedRoots,
    adoptedMeta: course.adoptedMeta
      ? {
          ...course.adoptedMeta,
          narrativeVersion: CURRENT_OPENING_NARRATIVE_VERSION,
        }
      : {
          engineMode: 'fast',
          explorerBracket: '1600-1800',
          usedOfflineFallback: true,
          personalGamesMatchedCount: 0,
          trapLinesCount: 0,
          trunkMovesSan: [],
          createdAt: Date.now(),
          narrativeVersion: CURRENT_OPENING_NARRATIVE_VERSION,
        },
  };
}

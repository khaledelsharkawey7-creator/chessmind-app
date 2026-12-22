import type {
  CompiledOpeningCourse,
  OpeningsTrainerProgress,
} from '../../utils/openingsTrainerLogic';
import {
  OpeningColorFilter,
  OpeningFamily,
  OpeningFirstMoveGroup,
  OpeningFirstMoveGroupMeta,
} from './types';

export const OPENING_FIRST_MOVE_GROUPS: readonly OpeningFirstMoveGroupMeta[] = [
  {
    id: 'e4',
    moveLabel: '1. e4',
    title: {
      ar: 'افتتاحات بيدق الملك',
      en: "King's Pawn Openings",
    },
    description: {
      ar: 'معارك مفتوحة وديناميكية تبدأ مباشرة للسيطرة على الوسط.',
      en: 'Open, dynamic battles contesting the center from move one.',
    },
  },
  {
    id: 'd4',
    moveLabel: '1. d4',
    title: {
      ar: 'افتتاحات بيدق الوزير',
      en: "Queen's Pawn Openings",
    },
    description: {
      ar: 'مواجهات استراتيجية صلبة وهياكل بيدقية غنية بالخطط.',
      en: 'Solid strategic structures with rich middlegame planning.',
    },
  },
  {
    id: 'c4',
    moveLabel: '1. c4',
    title: {
      ar: 'الافتتاح الإنجليزي والأجنحة',
      en: 'English & Flank Openings',
    },
    description: {
      ar: 'مرونة عالية وسيطرة غير مباشرة على المربعات المركزية.',
      en: 'Flexible flank setups claiming indirect central control.',
    },
  },
];

export const OPENING_FAMILIES: readonly OpeningFamily[] = [
  // =========================================================================
  // 1. e4 Openings (5 Families, 15 Variations)
  // =========================================================================
  {
    id: 'sicilian-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'B20–B99',
    title: {
      ar: 'الدفاع الصقلي',
      en: 'Sicilian Defense',
    },
    startingMoves: '1. e4 c5',
    coreIdea: {
      ar: 'أقوى دفاع غير متماثل ضد بيدق الملك: تحارب على الوسط بمرونة وتفتح عموداً نشطاً في جناح الوزير.',
      en: 'The sharpest asymmetric defense against 1. e4, trading a wing pawn for central imbalance and counterplay.',
    },
    primaryColor: 'black',
    variationIds: [
      'closed-sicilian', // MUST remain first to preserve user flow & prominence
      'sicilian-open-najdorf-dragon',
      'sicilian-alapin',
      'sicilian-moscow-rossolimo',
    ],
  },
  {
    id: 'caro-kann-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'B10–B19',
    title: {
      ar: 'دفاع الكارو-كان',
      en: 'Caro-Kann Defense',
    },
    startingMoves: '1. e4 c6',
    coreIdea: {
      ar: 'صلابة استراتيجية فائقة مع ميزة إخراج فيل جناح الوزير خارج السلسلة البيدقية بسهولة.',
      en: 'Ironclad solidity featuring smooth light-squared bishop development outside the pawn chain.',
    },
    primaryColor: 'black',
    variationIds: [
      'caro-kann-advance',
      'caro-kann-classical',
      'caro-kann-exchange',
      'caro-kann-two-knights',
    ],
  },
  {
    id: 'french-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'C00–C19',
    title: {
      ar: 'الدفاع الفرنسي',
      en: 'French Defense',
    },
    startingMoves: '1. e4 e6',
    coreIdea: {
      ar: 'تحدي وسط الأبيض فوراً ثم تقويض قاعدة سلسلته البيدقية بضربات منظمة ومتلاحقة.',
      en: 'Contest the center immediately and hammer the base of White’s pawn chain systematically.',
    },
    primaryColor: 'black',
    variationIds: [
      'french-advance',
      'french-exchange',
      'french-classical-tarrasch',
    ],
  },
  {
    id: 'italian-game',
    firstMoveGroup: 'e4',
    ecoRange: 'C50–C59',
    title: {
      ar: 'الافتتاح الإيطالي',
      en: 'Italian Game',
    },
    startingMoves: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
    coreIdea: {
      ar: 'ضغط مبكر ومباشر على جناح ملك الأسود مع تنوع رائع بين الهدوء الاستراتيجي والهجوم الكاسح.',
      en: 'Early pressure against Black’s kingside with options from deep maneuvering to fiery gambits.',
    },
    primaryColor: 'white',
    variationIds: ['italian-giuoco-piano', 'italian-two-knights'],
  },
  {
    id: 'ruy-lopez',
    firstMoveGroup: 'e4',
    ecoRange: 'C60–C99',
    title: {
      ar: 'روي لوبيز (الإسباني)',
      en: 'Ruy Lopez (Spanish)',
    },
    startingMoves: '1. e4 e5 2. Nf3 Nc6 3. Bb5',
    coreIdea: {
      ar: 'أحد أعمق افتتاحات الشطرنج: ضغط طويل المدى على المدافع عن الوسط وهيمنة استراتيجية مستمرة.',
      en: 'One of chess’s deepest pillars, pressuring the defender of Black’s center for lasting advantage.',
    },
    primaryColor: 'white',
    variationIds: ['ruy-lopez-morphy', 'ruy-lopez-berlin'],
  },

  // =========================================================================
  // 1. d4 Openings (4 Families, 9 Variations)
  // =========================================================================
  {
    id: 'slav-defense',
    firstMoveGroup: 'd4',
    ecoRange: 'D10–D49',
    title: {
      ar: 'الدفاع السلاف',
      en: 'Slav Defense',
    },
    startingMoves: '1. d4 d5 2. c4 c6',
    coreIdea: {
      ar: 'دفاع صلب يدعم وسط الأسود مع إبقاء فيل جناح الوزير حراً ومرونة كاملة في جناح الوزير.',
      en: 'Sturdy defense supporting the center while leaving Black’s light-squared bishop free to develop.',
    },
    primaryColor: 'black',
    variationIds: ['slav-mainline', 'slav-exchange', 'slav-semi-slav'],
  },
  {
    id: 'queens-gambit',
    firstMoveGroup: 'd4',
    ecoRange: 'D20–D69',
    title: {
      ar: 'جامبيت الوزير',
      en: "Queen's Gambit",
    },
    startingMoves: '1. d4 d5 2. c4',
    coreIdea: {
      ar: 'مقايضة بيدق جناح الوزير لانتزاع السيطرة على الوسط وممارسة ضغط هيكلي كلاسيكي.',
      en: 'Challenge Black’s center from the flank to seize central space and classical positional pressure.',
    },
    primaryColor: 'white',
    variationIds: ['queens-gambit-declined', 'queens-gambit-accepted'],
  },
  {
    id: 'kings-indian-defense',
    firstMoveGroup: 'd4',
    ecoRange: 'E70–E99',
    title: {
      ar: 'الدفاع الهندي للملك',
      en: "King's Indian Defense",
    },
    startingMoves: '1. d4 Nf6 2. c4 g6',
    coreIdea: {
      ar: 'تنازل مؤقت عن المساحة مقابل فيل قوي على الوتر الطويل وهجوم عاصف على ملك الأبيض.',
      en: 'Dynamic counterattack conceding space briefly before striking back with a fierce kingside storm.',
    },
    primaryColor: 'black',
    variationIds: ['kid-classical', 'kid-samisch-four-pawns'],
  },
  {
    id: 'london-system',
    firstMoveGroup: 'd4',
    ecoRange: 'D02 / A45',
    title: {
      ar: 'نظام لندن',
      en: 'London System',
    },
    startingMoves: '1. d4 ... 2. Bf4',
    coreIdea: {
      ar: 'بناء هرمي موثوق وموحد يخرج الفيل مبكراً ويمنح الأبيض خطة واضحة ضد كل الردود.',
      en: 'Dependable pyramid setup activating the bishop early with clear plans against almost anything.',
    },
    primaryColor: 'white',
    variationIds: ['london-classical', 'london-vs-kid'],
  },

  // =========================================================================
  // 1. c4 Openings (1 Family, 3 Variations)
  // =========================================================================
  {
    id: 'english-opening',
    firstMoveGroup: 'c4',
    ecoRange: 'A15–A39',
    title: {
      ar: 'الافتتاح الإنجليزي',
      en: 'English Opening',
    },
    startingMoves: '1. c4',
    coreIdea: {
      ar: 'سيطرة مرنة من جناح الوزير تتيح فيانشيتو الفيل القوي أو الانتقال لخطوط صقلي معكوس بنقلة زيادة.',
      en: 'Flexible flank control unleashing a strong fianchetto bishop or Reversed Sicilian play a tempo up.',
    },
    primaryColor: 'white',
    variationIds: [
      'english-reversed-sicilian',
      'english-symmetrical',
      'english-anglo-indian',
    ],
  },
];

export function getOpeningFamilyById(familyId: string): OpeningFamily | null {
  return OPENING_FAMILIES.find((family) => family.id === familyId) ?? null;
}

export function getOpeningFamilyForCourseId(
  courseId: string
): OpeningFamily | null {
  return (
    OPENING_FAMILIES.find((family) =>
      family.variationIds.includes(courseId)
    ) ?? null
  );
}

export function getFamiliesForFirstMoveGroup(
  group: OpeningFirstMoveGroup
): OpeningFamily[] {
  return OPENING_FAMILIES.filter((family) => family.firstMoveGroup === group);
}

export function filterFamilyVariations(
  variations: readonly CompiledOpeningCourse[],
  colorFilter: OpeningColorFilter
): CompiledOpeningCourse[] {
  if (colorFilter === 'all') {
    return [...variations];
  }
  return variations.filter((v) => v.course.userColor === colorFilter);
}

export function computeFamilyProgress(
  variations: readonly CompiledOpeningCourse[],
  progress: OpeningsTrainerProgress
): {
  completedCount: number;
  totalCount: number;
  percentage: number;
  variationCount: number;
} {
  let completedCount = 0;
  let totalCount = 0;
  for (const variation of variations) {
    for (const line of variation.lines) {
      totalCount += 1;
      if (progress.completedLines[line.lineId]) {
        completedCount += 1;
      }
    }
  }
  const percentage =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    completedCount,
    totalCount,
    percentage,
    variationCount: variations.length,
  };
}

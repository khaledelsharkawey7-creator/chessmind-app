import type {
  CompiledOpeningCourse,
  OpeningsTrainerProgress,
} from '../../utils/openingsTrainerLogic';
import {
  OpeningColorFilter,
  OpeningFamily,
  OpeningFirstMoveGroup,
  OpeningFirstMoveGroupMeta,
  OpeningSide,
} from './types';

export const OPENING_FIRST_MOVE_GROUPS: readonly OpeningFirstMoveGroupMeta[] = [
  {
    id: 'e4',
    white: {
      moveLabel: { ar: '1. e4', en: '1. e4' },
      title: {
        ar: 'افتتاحات بيدق الملك بالأبيض',
        en: 'White 1. e4 Openings',
      },
      description: {
        ar: 'مواجهات مفتوحة ونشيطة تقود فيها الهجوم والسيطرة على الوسط منذ النقلة الأولى.',
        en: 'Open, energetic systems seizing central initiative from move one.',
      },
    },
    black: {
      moveLabel: { ar: 'ضد 1. e4', en: 'vs. 1. e4' },
      title: {
        ar: 'دفاعاتك ضد بيدق الملك',
        en: 'Black Defenses vs. 1. e4',
      },
      description: {
        ar: 'دفاعاتك الكلاسيكية والصلبة والديناميكية لمواجهة بيدق الملك وكسب اللعب المضاد.',
        en: 'Reliable, sharp, and classical defenses neutralizing 1. e4 with counterplay.',
      },
    },
  },
  {
    id: 'd4',
    white: {
      moveLabel: { ar: '1. d4', en: '1. d4' },
      title: {
        ar: 'افتتاحات بيدق الوزير بالأبيض',
        en: 'White 1. d4 Openings',
      },
      description: {
        ar: 'أنظمة استراتيجية صلبة وهياكل بيدقية غنية بالضغط طويل الأمد.',
        en: 'Dependable strategic systems rich in long-term positional pressure.',
      },
    },
    black: {
      moveLabel: { ar: 'ضد 1. d4', en: 'vs. 1. d4' },
      title: {
        ar: 'دفاعاتك ضد بيدق الوزير',
        en: 'Black Defenses vs. 1. d4',
      },
      description: {
        ar: 'خطط دفاعية وهجومية مضادة ضد أنظمة بيدق الوزير المغلقة وشبه المفتوحة.',
        en: 'Solid walls and fierce counterattacks contesting closed queen-pawn setups.',
      },
    },
  },
  {
    id: 'flank',
    white: {
      moveLabel: { ar: '1. c4 / 1. Nf3', en: '1. c4 / 1. Nf3' },
      title: {
        ar: 'الافتتاحات الجانبية (الإنجليزي وريتي)',
        en: 'Flank Openings (English & Réti)',
      },
      description: {
        ar: 'مرونة فائقة وسيطرة غير مباشرة على المربعات المركزية من الأجنحة.',
        en: 'Hyper-flexible flank systems aiming indirect control straight into the center.',
      },
    },
    black: {
      moveLabel: { ar: 'ضد 1. c4 / 1. Nf3', en: 'vs. 1. c4 / 1. Nf3' },
      title: {
        ar: 'دفاعاتك ضد الإنجليزي وريتي',
        en: 'Black Defenses vs. Flank Openings',
      },
      description: {
        ar: 'ردود متزنة ومباشرة لكسر خطط الأجنحة والحفاظ على التوازن في الوسط.',
        en: 'Structured replies blunting flank setups and fighting cleanly for central balance.',
      },
    },
  },
];

export const OPENING_FAMILIES: readonly OpeningFamily[] = [
  // =========================================================================
  // 1. e4 Openings — White (5 Families, 10 Variations)
  // =========================================================================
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
  {
    id: 'scotch-game',
    firstMoveGroup: 'e4',
    ecoRange: 'C44–C45',
    title: {
      ar: 'الافتتاح الإسكتلندي',
      en: 'Scotch Game',
    },
    startingMoves: '1. e4 e5 2. Nf3 Nc6 3. d4',
    coreIdea: {
      ar: 'فتح الوسط فوراً لنشاط سريع للقطع ووضع الأسود تحت ضغط هيكلي وتكتيكي منذ البداية.',
      en: 'Open the center right away for fast piece activity and immediate structural pressure.',
    },
    primaryColor: 'white',
    variationIds: ['scotch-classical', 'scotch-schmidt'],
  },
  {
    id: 'vienna-game',
    firstMoveGroup: 'e4',
    ecoRange: 'C25–C29',
    title: {
      ar: 'افتتاح فيينا',
      en: 'Vienna Game',
    },
    startingMoves: '1. e4 e5 2. Nc3',
    coreIdea: {
      ar: 'مرونة عالية تجمع بين صلابة حماية الوسط وإطلاق هجمات جامبيت فيينا الحادة دون مخاطرة زائدة.',
      en: 'Combines solid central defense with venomous flank attacks and delayed gambit ideas.',
    },
    primaryColor: 'white',
    variationIds: ['vienna-gambit', 'vienna-max-lange'],
  },
  {
    id: 'kings-gambit',
    firstMoveGroup: 'e4',
    ecoRange: 'C30–C39',
    title: {
      ar: 'جامبيت الملك',
      en: "King's Gambit",
    },
    startingMoves: '1. e4 e5 2. f4',
    coreIdea: {
      ar: 'تضحية بيدق الجناح لتشتيت وسط الأسود وفتح عمود هجومي مباشر ضد ملكه.',
      en: 'Sacrifice a wing pawn to deflect Black’s center and launch a rapid kingside assault.',
    },
    primaryColor: 'white',
    variationIds: ['kings-gambit-accepted', 'kings-gambit-declined'],
  },

  // =========================================================================
  // vs. 1. e4 Defenses — Black (6 Families, 17 Variations)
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
    id: 'petrov-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'C42–C43',
    title: {
      ar: 'الدفاع الروسي (بتروف)',
      en: "Petrov's Defense",
    },
    startingMoves: '1. e4 e5 2. Nf3 Nf6',
    coreIdea: {
      ar: 'حصن حديدي صلب يرد على هجوم الأبيض بهجوم مضاد فوري في الوسط لمعادلة اللعبة بثقة.',
      en: 'Ironclad champion-level defense greeting White’s knight attack with immediate counterplay.',
    },
    primaryColor: 'black',
    variationIds: ['petrov-classical', 'petrov-modern-nimzowitsch'],
  },
  {
    id: 'scandinavian-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'B01',
    title: {
      ar: 'الدفاع الإسكندنافي',
      en: 'Scandinavian Defense',
    },
    startingMoves: '1. e4 d5',
    coreIdea: {
      ar: 'ضرب بيدق وسط الأبيض منذ النقلة الأولى لفتح خطوط سريعة وتطوير سلس لفيل جناح الوزير.',
      en: 'Challenge White’s center on move one to reach clean development and active bishop play.',
    },
    primaryColor: 'black',
    variationIds: ['scandinavian-qa5', 'scandinavian-modern-nf6'],
  },
  {
    id: 'pirc-defense',
    firstMoveGroup: 'e4',
    ecoRange: 'B07–B09',
    title: {
      ar: 'دفاع بيرك',
      en: 'Pirc Defense',
    },
    startingMoves: '1. e4 d6 2. d4 Nf6 3. Nc3 g6',
    coreIdea: {
      ar: 'دعوة الأبيض لتشييد وسط عريض ثم تقويضه بضربات ديناميكية سريعة وفيل مظلم على الوتر الطويل.',
      en: 'Invite White to overextend centrally, then strike back with fianchetto pressure and counterblows.',
    },
    primaryColor: 'black',
    variationIds: ['pirc-classical', 'pirc-austrian-attack'],
  },

  // =========================================================================
  // 1. d4 Openings — White (3 Families, 6 Variations)
  // =========================================================================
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
  {
    id: 'catalan-opening',
    firstMoveGroup: 'd4',
    ecoRange: 'E01–E09',
    title: {
      ar: 'الافتتاح الكاتالاني',
      en: 'Catalan Opening',
    },
    startingMoves: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2',
    coreIdea: {
      ar: 'دمج قوة جامبيت الوزير مع فيل فيانتشيتو يضغط بلا انقطاع على وسط الأسود وجناح وزيره.',
      en: 'Merge Queen’s Gambit pressure with a relentless long-diagonal bishop slicing across the board.',
    },
    primaryColor: 'white',
    variationIds: ['catalan-open', 'catalan-closed'],
  },

  // =========================================================================
  // vs. 1. d4 Defenses — Black (5 Families, 12 Variations)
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
    id: 'nimzo-indian-defense',
    firstMoveGroup: 'd4',
    ecoRange: 'E20–E59',
    title: {
      ar: 'الدفاع النيمزو-هندي',
      en: 'Nimzo-Indian Defense',
    },
    startingMoves: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4',
    coreIdea: {
      ar: 'تثبيت الحصان بالقطع لانتزاع السيطرة على الوسط وإلحاق ضعف هيكلي دائم ببيادق الأبيض.',
      en: 'Pin White’s knight to seize central dark squares and target lasting queenside pawn damage.',
    },
    primaryColor: 'black',
    variationIds: [
      'nimzo-indian-classical',
      'nimzo-indian-rubinstein',
      'nimzo-indian-samisch',
    ],
  },
  {
    id: 'grunfeld-defense',
    firstMoveGroup: 'd4',
    ecoRange: 'D70–D99',
    title: {
      ar: 'دفاع غرونفيلد',
      en: 'Grünfeld Defense',
    },
    startingMoves: '1. d4 Nf6 2. c4 g6 3. Nc3 d5',
    coreIdea: {
      ar: 'دعوة الأبيض لبناء وسط ضخم ثم تفجيره فوراً بضغط الفيل المظلم والهجوم المضاد الحاد.',
      en: 'Let White build a broad pawn center, then relentlessly hammer it apart with piece pressure.',
    },
    primaryColor: 'black',
    variationIds: ['grunfeld-exchange', 'grunfeld-russian'],
  },
  {
    id: 'dutch-defense',
    firstMoveGroup: 'd4',
    ecoRange: 'A80–A99',
    title: {
      ar: 'الدفاع الهولندي',
      en: 'Dutch Defense',
    },
    startingMoves: '1. d4 f5',
    coreIdea: {
      ar: 'كسر التماثل منذ النقلة الأولى بالقتال المباشر على الوسط والإعداد لهجوم ملكي طموح.',
      en: 'Unbalance 1. d4 immediately, grabbing kingside ambition and active central control.',
    },
    primaryColor: 'black',
    variationIds: ['dutch-leningrad', 'dutch-stonewall'],
  },

  // =========================================================================
  // 1. c4 / 1. Nf3 Flank Openings — White (2 Families, 5 Variations)
  // =========================================================================
  {
    id: 'english-opening',
    firstMoveGroup: 'flank',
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
  {
    id: 'reti-opening',
    firstMoveGroup: 'flank',
    ecoRange: 'A04–A09',
    title: {
      ar: 'افتتاح ريتي',
      en: 'Réti Opening',
    },
    startingMoves: '1. Nf3',
    coreIdea: {
      ar: 'السيطرة الحديثة على الوسط من الأجنحة بمرونة كاملة قبل اختيار لحظة الضربة الحاسمة.',
      en: 'Hypermodern flank control steering fluidly into sharp central strikes or the King’s Indian Attack.',
    },
    primaryColor: 'white',
    variationIds: ['reti-mainline', 'reti-kings-indian-attack'],
  },

  // =========================================================================
  // vs. 1. c4 / 1. Nf3 Defenses — Black (1 Family, 2 Variations)
  // =========================================================================
  {
    id: 'vs-flank-defenses',
    firstMoveGroup: 'flank',
    ecoRange: 'A06 / A20 / A30',
    title: {
      ar: 'دفاعات ضد الإنجليزي وريتي',
      en: 'Defenses vs. English & Réti',
    },
    startingMoves: '1. c4 e5 / c5 & 1. Nf3 d5',
    coreIdea: {
      ar: 'أفضل الردود العملية لكسر مرونة الأجنحة بالصقلي المعكوس أو التماثل الصلب و d5 المرن.',
      en: 'Practical counter-setups defusing flank flexibility via Reversed Sicilian, symmetry, or solid d5.',
    },
    primaryColor: 'black',
    variationIds: [
      'vs-english-reversed-sicilian',
      'vs-english-reti-symmetrical-d5',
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

export function getFamiliesForSide(side: OpeningSide): OpeningFamily[] {
  return OPENING_FAMILIES.filter((family) => family.primaryColor === side);
}

export function getFamiliesForSideAndGroup(
  side: OpeningSide,
  group: OpeningFirstMoveGroup
): OpeningFamily[] {
  return OPENING_FAMILIES.filter(
    (family) =>
      family.primaryColor === side && family.firstMoveGroup === group
  );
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

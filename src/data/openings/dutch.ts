import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const DUTCH_LENINGRAD_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'dutch-leningrad',
  eco: 'A87 / A88',
  title: {
    ar: 'الهولندي — لينينغراد (g6 / Bg7)',
    en: 'Dutch Defense — Leningrad Setup (g6 / Bg7)',
  },
  subtitle: {
    ar: '1. d4 f5 (الفيانتشيتو الديناميكي) — خطط بالأسود',
    en: '1. d4 f5 (Dynamic Fianchetto) — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الهولندي لينينغراد بالأسود!',
      en: 'Welcome to the ferocious Leningrad Dutch for Black!',
    },
    coreIdea: {
      ar: 'مقاتلة غير متماثلة ضد بيدق الوزير: تمنع التمدد الوسطي، وتدمج فيل الفيانتشيتو القوي مع هجوم صاعق في جناح الملك.',
      en: 'An ambitious asymmetric fight against 1. d4 combining King’s Indian-style fianchetto pressure with ruthless kingside expansion.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة صلبة من الأبيض ببيدق الوزير.',
        en: 'White stakes a central claim.',
      },
    },
    {
      san: 'f5',
      style: 'aggressive',
      explanation: {
        ar: 'الدفاع الهولندي: يكسر التماثل فوراً ويحكم سيطرته على قلب الوسط.',
        en: 'Dutch Defense: unbalances the game on move one fighting for central light squares.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوتين لتقاتل على الوسط بأسلوب غير متماثل.',
        en: 'Push your kingside flank pawn two squares to seize asymmetric control.',
      },
    },
  ],
  lines: [
    {
      lineId: 'dutch-leningrad-mainline',
      title: {
        ar: 'الخط الرئيسي (2. g3 Nf6 3. Bg2 g6)',
        en: 'Leningrad Mainline (2. g3 Nf6 3. Bg2 g6)',
      },
      whiteSystemLabel: {
        ar: '2. g3 الرئيسي',
        en: '2. g3 Mainline',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'أشهر مواجهة: تبييت سريع ثم دفع بيدق الملك للسيطرة على الوسط وإطلاق الهجوم.',
        en: 'Classic fianchetto duel: castle early, prepare the central king-pawn break, and roar forward.',
      },
      moves: [
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'معركة الفيانتشيتو: يضع الأبيض فيله على الوتر الطويل لمواجهة ضغطك.',
            en: 'Fianchetto duel aiming straight back across the long diagonal.',
          },
          explanation: {
            ar: 'يرد الأبيض بتحضير فيل الوتر الطويل.',
            en: 'White prepares to fianchetto the light-squared bishop.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الضغط المباشر على منتصف الرقعة.',
            en: 'Develops actively reinforcing central control.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتعزز قبضتك على الوسط.',
            en: 'Develop your kingside knight to clamp down on the center.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضع الأبيض فيله على الوتر الطويل.',
            en: 'White completes the kingside fianchetto.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'مفتاح لينينغراد: يجهز فيل الأسود المظلم للهجوم عبر الرقعة كلها.',
            en: 'Hallmark of the Leningrad: preparing your mighty dark-squared bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك المجاور خطوة واحدة لتفتح بيت فيلك المظلم.',
            en: 'Nudge your kingside g-pawn one step to prepare your dark-squared bishop fianchetto.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تطوير جناح الملك.',
            en: 'White keeps calm classical development.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'ينشر الفيل القوي ممهداً للتبييت.',
            en: 'Places the bishop on the prime attacking diagonal.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل واستعد لتأمين الملك.',
            en: 'Place your dark-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه.',
            en: 'White castles safely.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً جاهزاً لتجهيز دفعة وسطية حاسمة.',
            en: 'Tucks the king safely away ahead of dynamic central breaks.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتتفرغ للانطلاقة الهجومية.',
            en: 'Castle kingside safely before driving your central break.',
          },
        },
        {
          san: 'c4',
          style: 'balanced',
          explanation: {
            ar: 'يزيد الأبيض ضغطه في جناح الوزير.',
            en: 'White adds queenside pressure.',
          },
        },
        {
          san: 'd6',
          style: 'flexible',
          explanation: {
            ar: 'يدعم الدفعة الوسطية المنتظرة لفتح كامل جبهات اللعب للأسود.',
            en: 'Prepares the thematic central king-pawn advance to unleash every piece.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتعدّ لانطلاقة بيدق الملك في الوسط.',
            en: 'Step your queen pawn forward one square to support a future central push.',
          },
        },
      ],
    },
    {
      lineId: 'dutch-leningrad-c4',
      title: {
        ar: 'مواجهة (2. c4) المباشرة',
        en: 'Vs. Direct (2. c4)',
      },
      whiteSystemLabel: {
        ar: '2. c4',
        en: '2. c4',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'حافظ على نفس الخطة المرنة والعدوانية لتكسب سيطرة متوازنة على وسط الرقعة.',
        en: 'Follow the exact same resilient blueprint to secure dynamic counterplay immediately.',
      },
      moves: [
        {
          san: 'c4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التمدد المباشر بجناح الوزير لمضايقة سيطرتك الوسطية.',
            en: 'Direct queenside expansion aiming to seize early central space.',
          },
          explanation: {
            ar: 'يتمدد الأبيض مبكراً لكسب المساحة.',
            en: 'White claims early flank ground.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يحكم الوسط.',
            en: 'Develops swiftly holding central ground.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتعزز سيطرتك على قلب الرقعة.',
            en: 'Develop your kingside knight to clamp central squares.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يبني الأبيض قوة في وسط الرقعة.',
            en: 'White reinforces central presence.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'يتبع الأسود إعداد لينينغراد بثبات.',
            en: 'Stays true to the Leningrad blueprint.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك المجاور خطوة واحدة لتهيئ فيلك المظلم.',
            en: 'Push your kingside g-pawn one step to prepare fianchettoing your dark-squared bishop.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يوازي الأبيض خطة الفيانتشيتو.',
            en: 'White mirrors with a kingside fianchetto.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يضغط الفيل على الوسط ويجهز للتبييت.',
            en: 'Controls the long diagonal strongly.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على الوتر الطويل.',
            en: 'Place your dark-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأبيض الوتر المقابل.',
            en: 'White finishes the opposing fianchetto.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه تمهيداً لإعداد وسط صلب وهجوم متوازن.',
            en: 'Gets castling done swiftly ahead of central maneuvering.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside smoothly.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تطوير جناح الملك استعداداً للتبييت.',
            en: 'White completes kingside knight development before castling.',
          },
        },
        {
          san: 'd6',
          style: 'flexible',
          explanation: {
            ar: 'يهيئ لدفعة بيدق الملك نحو الوسط لإطلاق كافة قطع الأسود.',
            en: 'Prepares the thematic central king-pawn break to free every piece.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتعدّ لانطلاقة بيدق الملك في الوسط.',
            en: 'Step your queen pawn forward one square to support a future central push.',
          },
        },
      ],
    },
    {
      lineId: 'dutch-leningrad-staunton-safe',
      title: {
        ar: 'مواجهة جامبيت ستاونتون (2. e4)',
        en: 'Defusing Staunton Gambit (2. e4)',
      },
      whiteSystemLabel: {
        ar: '2. e4 الجامبيت',
        en: '2. e4 Gambit',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'أخطر مفاجأة ضد الهولندي: خذ البيدق ثم ادعمه بدقة لصد الهجوم وإحباط الأبيض.',
        en: 'White’s wildest gambit against the Dutch: accept boldly, then return it smoothly for safe active play.',
      },
      moves: [
        {
          san: 'e4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'جامبيت ستاونتون: يضحي الأبيض بالبيدق لمحاولة استهداف ملكك مبكراً.',
            en: 'Sharp Staunton Gambit trying to rip open your kingside early.',
          },
          explanation: {
            ar: 'هجوم مباغت يختبر دقة حساب الأسود.',
            en: 'Shock gambit aiming at your loosened kingside.',
          },
        },
        {
          san: 'fxe4',
          style: 'tactical',
          explanation: {
            ar: 'أفضل رد وأبسطه: قبول البيدق بثقة.',
            en: 'Coolest, soundest reaction accepting the gambit cleanly.',
          },
          quizHint: {
            ar: 'التقط بيدق الأبيض المفاجئ ببيدق جناح الملك دون خوف.',
            en: 'Capture White’s surprise thrust boldly with your flank pawn.',
          },
        },
        {
          san: 'Nc3',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الأبيض البيدق الإضافي.',
            en: 'White targets the advanced pawn immediately.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'يحرس البيدق ويطور الحصان في الوقت عينه.',
            en: 'Develops smoothly while guarding the pawn cleanly.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتحمي البيدق الإضافي وتصد التهديدات.',
            en: 'Develop your kingside knight to shield the pawn and stop early tricks.',
          },
        },
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض إزالة الحصان المدافع.',
            en: 'White threatens to snap off your defender.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط يحضر لتدعيم الوسط مع سلامة كاملة.',
            en: 'Energetic counter-development fighting cleanly for the middle.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتضغط على وسط الأبيض وتكمل تعبئتك.',
            en: 'Bring out your queenside knight to contest the center aggressively.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يطارد الأبيض الحصان المتقدم.',
            en: 'White shoves forward attacking your knight.',
          },
        },
        {
          san: 'Ne5',
          style: 'tactical',
          explanation: {
            ar: 'يقفز الحصان بثبات إلى مربع مركزي مثالي مبطلاً مفعول الجامبيت!',
            en: 'Vaults right into a commanding central outpost, killing the gambit attack.',
          },
          quizHint: {
            ar: 'اقفز بحصانك المهاجَم للأمام نحو قلب الرقعة لتفرض هيمنتك.',
            en: 'Leap your attacked knight confidently forward onto a dominant central outpost.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يحاول الأبيض إزاحة الحصان المركزي القوي.',
            en: 'White challenges your centralized knight immediately.',
          },
        },
        {
          san: 'Nxf3+',
          style: 'tactical',
          explanation: {
            ar: 'تصفية ممتازة تكسر بيادق الأبيض حول الملك وتحافظ على أفضليتك.',
            en: 'Clean exchange damaging White’s kingside pawns while neutralizing the attack.',
          },
          quizHint: {
            ar: 'بادل حصانك بحصان الأبيض بكش لتفسد بنية جناح ملكه.',
            en: 'Capture White’s knight with check to fracture the kingside pawns.',
          },
        },
      ],
    },
  ],
});

export const DUTCH_STONEWALL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'dutch-stonewall',
  eco: 'A90 / A95',
  title: {
    ar: 'الهولندي — الجدار الحجري (Stonewall)',
    en: 'Dutch Defense — Stonewall Setup',
  },
  subtitle: {
    ar: '1. d4 f5 (e6 / d5 / c6) — خطط بالأسود',
    en: '1. d4 f5 (e6 / d5 / c6) — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الجدار الحجري الصلب (Stonewall Dutch)!',
      en: 'Welcome to the rock-solid Stonewall Dutch!',
    },
    coreIdea: {
      ar: 'بناء قلعة بيدقية منيعة في الوسط تسمح لحصانك بالتربع للأبد في قلب معسكر الأبيض وحشد كل قطعك لهجوم ملكي هادر.',
      en: 'Construct an unbreakable central pawn wall that hands your knight an eternal outpost and powers up a fierce kingside attack.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة أولية من الأبيض.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'f5',
      style: 'aggressive',
      explanation: {
        ar: 'الدفاع الهولندي يعلن النوايا الهجومية منذ البداية.',
        en: 'Dutch Defense fights immediately for central light squares.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوتين لتبدأ بناء الهولندي.',
        en: 'Push your kingside flank pawn two squares to initiate the Dutch.',
      },
    },
  ],
  lines: [
    {
      lineId: 'dutch-stonewall-classic-g3',
      title: {
        ar: 'الجدار الكلاسيكي ضد (2. g3)',
        en: 'Classic Wall vs. (2. g3)',
      },
      whiteSystemLabel: {
        ar: '2. g3 الرئيسي',
        en: '2. g3 Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تشكل الهرم الحديدي بأناقة كاملة، مع تبييت مبكر وإشغال الحصان في القلب.',
        en: 'Assemble the mighty triangular wall cleanly, castle, and prepare a devastating kingside lift.',
      },
      moves: [
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'خط الفيانتشيتو الرئيسي: يحاول الأبيض تقويض الجدار الحجري من الأوتار الطويلة.',
            en: 'Main fianchetto try looking to pressure your Stonewall across the diagonal.',
          },
          explanation: {
            ar: 'يجهز الأبيض فيله للضغط على وسط الأسود.',
            en: 'White prepares to fianchetto the light-squared bishop.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان مبكراً للسيطرة على الوسط.',
            en: 'Develops swiftly clamping central squares.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك لتثبت سيطرتك على قلب الوسط.',
            en: 'Develop your kingside knight toward the center.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضع الأبيض فيله على الوتر الطويل.',
            en: 'White posts the bishop on the long diagonal.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يفتح طريق الفيل المظلم ويهيئ لمداميك الجدار الحجري.',
            en: 'Clears your dark-squared bishop and prepares the Stonewall triangle.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم.',
            en: 'Step your king pawn forward one square to free your dark-squared bishop.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأبيض للتبييت.',
            en: 'White gets ready to castle.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يكمل جدار الحجر المركزي ليقفل قلب الرقعة تماماً.',
            en: 'Locks the central Stonewall formation firmly in place.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتكتمل قلعتك البيدقية الوسطية.',
            en: 'Advance your queen pawn two squares to complete your central Stonewall.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه.',
            en: 'White castles safely.',
          },
        },
        {
          san: 'Bd6',
          style: 'aggressive',
          explanation: {
            ar: 'أفضل مربع للفيل المظلم: يصوّب نحو ملك الأبيض ويدعم التسلل.',
            en: 'Prime attacking diagonal pointed straight at White’s kingside.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على وتر هجومي يستهدف جناح ملك الأبيض.',
            en: 'Place your dark-squared bishop on its active attacking diagonal targeting White’s king.',
          },
        },
        {
          san: 'c4',
          style: 'balanced',
          explanation: {
            ar: 'يضغط الأبيض على جناح الوزير.',
            en: 'White challenges from the queenside.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'تأمين الجدار الحجري بالكامل: الآن كل قطع الأسود جاهزة لمناورة الهجوم.',
            en: 'Seals the unbreakable pyramid ready for a menacing kingside assault.',
          },
          quizHint: {
            ar: 'ادعم بيدق وسطك بدفعة صغيرة لبيدق جناح الوزير لتكتمل صلابة الجدار.',
            en: 'Fortify your central pawn with a quiet queenside flank step to lock down the wall.',
          },
        },
      ],
    },
    {
      lineId: 'dutch-stonewall-c4-setup',
      title: {
        ar: 'الحصن ضد (2. c4)',
        en: 'Fortress vs. (2. c4)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2. c4',
        en: 'vs. 2. c4',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'ثبات هادئ يحافظ على نفس الهرم المنيع ويهيئ لاندفاع الحصان والوزير نحو ملك الأبيض.',
        en: 'Build the exact same sturdy pyramid and prepare active knight-and-queen maneuvering.',
      },
      moves: [
        {
          san: 'c4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'ضغط كلاسيكي مباشر على جناح الوزير والوسط.',
            en: 'Classic flank challenge targeting queenside space.',
          },
          explanation: {
            ar: 'يتمدد الأبيض مبكراً.',
            en: 'White grabs queenside space early.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يحكم الوسط.',
            en: 'Develops smoothly contesting the center.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك نحو الوسط.',
            en: 'Develop your kingside knight toward the center.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يعزز الأبيض وسطه.',
            en: 'White reinforces central strength.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يمهد للجدار الحجري والفيل.',
            en: 'Prepares the Stonewall wall and bishop development.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم.',
            en: 'Step your king pawn forward one square to free your dark-squared bishop.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'تطوير هادئ.',
            en: 'White develops naturally.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يكمل جدار الحجر الصلب في الوسط.',
            en: 'Forms the unmistakable Stonewall blockade.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتحكم قلب الوسط بصلابة.',
            en: 'Push your queen pawn two squares to anchor your Stonewall.',
          },
        },
        {
          san: 'Bf4',
          style: 'positional',
          explanation: {
            ar: 'يحاول الأبيض استهداف المربعات الضعيفة.',
            en: 'White eyes the light squares behind your pawn chain.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'تثبيت فولاذي يغلق كل الطرق أمام الفيل.',
            en: 'Rock-solid reinforcement sealing White’s queenside pressure out.',
          },
          quizHint: {
            ar: 'ادعم بيدق الوسط بدفعة هادئة لبيدق جناح الوزير لتكتمل صلابتك.',
            en: 'Back up your center pawn with a calm queenside flank step.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه ويفسح طريق فيله الفاتح.',
            en: 'White fortifies the center and opens the light-squared bishop.',
          },
        },
        {
          san: 'Bd6',
          style: 'aggressive',
          explanation: {
            ar: 'تطوير هجومي يضع الفيل المظلم على وتره المفضل نحو ملك الأبيض.',
            en: 'Plants your dark-squared bishop on its prime attacking diagonal.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على وتر هجومي نشط يصوّب نحو جناح ملك الأبيض.',
            en: 'Develop your dark-squared bishop onto an active diagonal aimed at White’s kingside.',
          },
        },
      ],
    },
    {
      lineId: 'dutch-stonewall-knight-outpost',
      title: {
        ar: 'احتلال الموقع الذهبي (Ne4)',
        en: 'Golden Outpost Plan (Ne4)',
      },
      whiteSystemLabel: {
        ar: 'مناورة Ne4',
        en: 'Ne4 Outpost',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'الهدف الأسمى في الجدار الحجري: التبييت ثم القفز بالحصان إلى عمق معسكر الأبيض لإطلاق الهجوم.',
        en: 'The dream Stonewall scenario: castle swiftly and plant an unshakeable octopus knight right into White’s heart.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'تطوير مرن يتيح لك بناء الجدار الحجري بسرعة فائقة.',
            en: 'Flexible white setup allowing rapid Stonewall completion.',
          },
          explanation: {
            ar: 'تطوير كلاسيكي هادئ.',
            en: 'Calm natural development.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يبدأ تشكيل الجدار بمرونة.',
            en: 'Kicks off the Stonewall setup.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم.',
            en: 'Step your king pawn forward one square.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يحفظ الأبيض بنيته متوازنة.',
            en: 'White builds solidly too.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يهيئ الحصان للتسلل نحو قلب الرقعة.',
            en: 'Develops toward the prized outpost.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الوسط.',
            en: 'Develop your kingside knight toward the center.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يوجه الأبيض فيله نحو جناح الملك.',
            en: 'White activates the light-squared bishop.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يكمل جدار الوسط ويدعم قفزة الحصان القادمة.',
            en: 'Anchors the wall and supports the future octopus knight.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتحكم الوسط وتدعم حصانك.',
            en: 'Push your queen pawn two squares to anchor your center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأبيض قصيراً.',
            en: 'White castles safely.',
          },
        },
        {
          san: 'Bd6',
          style: 'aggressive',
          explanation: {
            ar: 'تطوير هجومي يضاعف الضغط نحو ملك الأبيض.',
            en: 'Aims powerfully at White’s newly castled king.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على وتر نشط يهاجم جناح ملك الأبيض.',
            en: 'Place your dark-squared bishop on the active diagonal pointing at White’s king.',
          },
        },
        {
          san: 'b3',
          style: 'positional',
          explanation: {
            ar: 'يسعى الأبيض لتبادل فيله المظلم.',
            en: 'White prepares to challenge your strong bishop.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه ويهيئ لرفع الرخ وتثبيت الحصان للأبد.',
            en: 'Castles cleanly before executing the thematic kingside rook lift.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن قبل انطلاق الهجوم.',
            en: 'Castle kingside safely to unleash your rooks.',
          },
        },
      ],
    },
  ],
});

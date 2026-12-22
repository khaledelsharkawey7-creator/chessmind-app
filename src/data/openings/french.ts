import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const FRENCH_ADVANCE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'french-advance',
  eco: 'C02',
  title: {
    ar: 'الفرنسي — تفريعة التقدم (3. e5)',
    en: 'French — Advance Variation (3. e5)',
  },
  subtitle: {
    ar: '1. e4 e6 2. d4 d5 3. e5 c5 — هجوم مباشر على القاعدة',
    en: '1. e4 e6 2. d4 d5 3. e5 c5 — Undermining the Pawn Chain',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة التقدم للدفاع الفرنسي!',
      en: 'Welcome to the Advance French for Black!',
    },
    coreIdea: {
      ar: 'تركيز الأسود كله ينصب على ضرب قاعدة سلسلة بيادق الأبيض وإرباك دفاعها بالوزير والخيول مع الاحتفاظ ببنية صلبة.',
      en: 'Black’s entire plan focuses on hammering the base of White’s pawn chain with wing pawns, queen pressure, and coordinated knight maneuvers.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط فوراً.',
        en: 'White claims the center immediately.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع الفرنسي: تمهيد متين لتحدي الوسط بقوة.',
        en: 'The French Defense: sturdy preparation to counter White’s center.',
      },
      quizHint: {
        ar: 'ادفع البيدق المركزي خطوة واحدة لتجهز لضربة وسطية صلبة.',
        en: 'Advance your king pawn one square to prepare a firm central strike.',
      },
    },
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبني الأبيض مركزاً بيدقياً كاملاً.',
        en: 'White sets up a broad central pawn duo.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يتحدى الأسود الوسط مباشرة.',
        en: 'Black challenges White’s center right away.',
      },
      quizHint: {
        ar: 'اضرب وسط خصمك بيدقك المدعوم لتبدأ الصراع.',
        en: 'Challenge White’s central pawn with your supported central pawn.',
      },
    },
    {
      san: 'e5',
      style: 'aggressive',
      explanation: {
        ar: 'تفريعة التقدم: يغلق الأبيض الوسط مراهناً على تفوق المساحة.',
        en: 'The Advance: White locks the center banking on extra space.',
      },
    },
    {
      san: 'c5',
      style: 'aggressive',
      explanation: {
        ar: 'ضربة الفرنسي الخالدة التي تهاجم قاعدة السلسلة البيدقية فوراً.',
        en: 'The timeless French counter-strike hitting the base of White’s chain immediately.',
      },
      quizHint: {
        ar: 'هاجم قاعدة سلسلة بيادق خصمك فوراً بدفعة في جناح الوزير.',
        en: 'Attack the base of White’s pawn chain with your wing pawn.',
      },
    },
    {
      san: 'c3',
      style: 'solid',
      explanation: {
        ar: 'يدعم الأبيض القاعدة بصلابة.',
        en: 'White reinforces the base solidly.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يضاعف الأسود الضغط على القاعدة الوسطية.',
        en: 'Adds immediate piece pressure against White’s central base.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الوزير لزيادة الضغط على قاعدة سلسلة خصمك.',
        en: 'Develop your queenside knight to pile pressure onto the chain base.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'يحرس الأبيض الوسط بتطوير طبيعي.',
        en: 'White reinforces the center through natural development.',
      },
    },
  ],
  lines: [
    {
      lineId: 'french-adv-qb6-a3',
      title: {
        ar: 'ضغط الوزير الرئيسي (5... Qb6) — ضد 6. a3',
        en: 'Main Queen Pressure (5... Qb6) — vs. 6. a3',
      },
      whiteSystemLabel: {
        ar: '6. a3 الجناحية',
        en: '6. a3 Positional',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'إغلاق جناح الوزير وإعادة توجيه الحصان إلى موقع يجمّد خطة الأبيض تماماً.',
        en: 'Freeze White’s queenside pawn break and reroute the knight harmoniously.',
      },
      moves: [
        {
          san: 'Qb6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضغط الوزير الرئيسي: يضرب قاعدة السلسلة ويجبر الأبيض على خيارات دفاعية دقيقة.',
            en: 'Mainline queen press: hammers the chain base and forces precise defensive choices.',
          },
          explanation: {
            ar: 'يُضاعف الهجوم على القاعدة ويعرقل انتشار فيل جناح الوزير الأبيض.',
            en: 'Hits the central base while tying down White’s dark-squared bishop.',
          },
          quizHint: {
            ar: 'صوّب وزيرك نحو قاعدة سلسلة بيادق خصمك لتزيد الضغط فوراً.',
            en: 'Aim your queen directly at the base of White’s pawn chain.',
          },
        },
        {
          san: 'a3',
          style: 'positional',
          explanation: {
            ar: 'يحضّر الأبيض للتوسع في جناح الوزير ودفع فيل الأسود بعيداً.',
            en: 'White prepares queenside pawn expansion.',
          },
        },
        {
          san: 'c4',
          style: 'positional',
          explanation: {
            ar: 'يجمّد جناح الوزير تماماً ويمنع توسع الأبيض هناك.',
            en: 'Locks down the queenside instantly, denying White’s planned expansion.',
          },
          quizHint: {
            ar: 'ادفع بيدقك المتقدم خطوة واحدة لتجمّد خطة خصمك في جناح الوزير.',
            en: 'Push your advanced wing pawn one square to freeze White’s queenside.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'يستكمل الأبيض تطويره محاولاً دعم الوسط.',
            en: 'White develops the knight toward central support.',
          },
        },
        {
          san: 'Na5',
          style: 'positional',
          explanation: {
            ar: 'يثبّت الحصان الحصار على الجناح ويراقب المربعات الفارغة.',
            en: 'Clamps down on key queenside squares permanently.',
          },
          quizHint: {
            ar: 'انقل حصانك نحو حافة جناح الوزير لإحكام الحصار على المربع الضعيف أمامه.',
            en: 'Reroute your knight to the queenside edge to clamp down on the blockade square.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يمهد الأبيض للتبييت القصير.',
            en: 'White gets ready to castle kingside.',
          },
        },
        {
          san: 'Bd7',
          style: 'solid',
          explanation: {
            ar: 'انتشار ذكي يمهد لتحريك الوزير أو إحضار الحصان الآخر.',
            en: 'Calm, multipurpose development improving Black’s once-passive bishop.',
          },
          quizHint: {
            ar: 'انشر فيل جناح الوزير بخطوة صلبة تربط خياراتك.',
            en: 'Develop your light-squared bishop cleanly inside your structure.',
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
          san: 'Ne7',
          style: 'flexible',
          explanation: {
            ar: 'انتشار مرن يبقي التوازن ويهيئ لمناورة الحصان وتأمين الملك.',
            en: 'Develops flexibly preparing smooth kingside maneuvering.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتعزيز سيطرتك الوسطية.',
            en: 'Develop your kingside knight flexibly toward central maneuvering.',
          },
        },
      ],
    },
    {
      lineId: 'french-adv-qb6-be2',
      title: {
        ar: 'ضغط الوزير الرئيسي (5... Qb6) — قبول تضحية ميلنر-باري (6. Be2)',
        en: 'Main Queen Pressure (5... Qb6) — vs. 6. Be2 Gambit',
      },
      whiteSystemLabel: {
        ar: '6. Be2 ميلنر-باري',
        en: '6. Be2 Milner-Barry',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'التعامل الجريء مع تضحية بيدق الوسط واقتناص بيدق الجناح لتعزيز التفوق المادي.',
        en: 'Challenge White’s gambit head-on, grabbing material cleanly while staying resilient.',
      },
      moves: [
        {
          san: 'Qb6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضغط الوزير الرئيسي: يضرب قاعدة السلسلة ويجبر الأبيض على خيارات دفاعية دقيقة.',
            en: 'Mainline queen press: hammers the chain base and forces precise defensive choices.',
          },
          explanation: {
            ar: 'يزيد الضغط المباشر على قاعدة الوسط الأبيض.',
            en: 'Increases immediate pressure against White’s central base.',
          },
          quizHint: {
            ar: 'صوّب وزيرك نحو قاعدة سلسلة بيادق خصمك لتزيد الضغط فوراً.',
            en: 'Aim your queen directly at the base of White’s pawn chain.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يواصل الأبيض التطوير ملمحاً لتضحية بيدق الوسط لاحقاً.',
            en: 'White prepares castling, inviting sharp pawn-grabbing lines.',
          },
        },
        {
          san: 'cxd4',
          style: 'tactical',
          explanation: {
            ar: 'يحسم التوتر الوسطي لإجبار الأبيض على إظهار نواياه.',
            en: 'Forces White to clarify how to deal with the central tension.',
          },
          quizHint: {
            ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر قاعدة السلسلة.',
            en: 'Capture White’s central pawn to dismantle the pawn chain.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالبيدق محافظاً على السلسلة الوسطية.',
            en: 'White recaptures maintaining the chain.',
          },
        },
        {
          san: 'Nh6',
          style: 'tactical',
          explanation: {
            ar: 'مناورة بارعة! يهدد بالقفز إلى الوسط للضغط على القاعدة ولا يخشى التبديل.',
            en: 'A sharp maneuver preparing a strong knight leap to pressure the central pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الحافة تمهيداً للقفز إلى قلب المعركة.',
            en: 'Develop your kingside knight via the flank to target White’s central pawn.',
          },
        },
        {
          san: 'Bxh6',
          style: 'aggressive',
          explanation: {
            ar: 'يزيل الأبيض الحصان مراهناً على هجوم سريع.',
            en: 'White grabs the knight hoping to open Black’s kingside.',
          },
        },
        {
          san: 'Qxb2',
          style: 'tactical',
          explanation: {
            ar: 'التقاط جريء يهدد رخ الأبيض فوراً ويكسب بيدقاً ثميناً قبل استعادة الفيل.',
            en: 'Crisp tactical capture hitting the rook with tempo before recapturing the bishop.',
          },
          quizHint: {
            ar: 'استغل غياب فيل خصمك والتقط بيدق جناح الوزير المهدد للرخ.',
            en: 'Punish the missing bishop by snatching White’s unprotected queenside pawn.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'يغطي الأبيض التهديد على الرخ.',
            en: 'White shields the rook via development.',
          },
        },
        {
          san: 'gxh6',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود القطعة متفوقاً ببيدق كامل وبموقف عملي ممتاز.',
            en: 'Restores piece equality while remaining a clean pawn up with active play.',
          },
          quizHint: {
            ar: 'استعد فيل خصمك لتعود متكافئاً بالقطع ومتفوقاً مادياً بالبيادق.',
            en: 'Recapture the bishop to emerge a healthy pawn up.',
          },
        },
      ],
    },
    {
      lineId: 'french-adv-bd7',
      title: {
        ar: 'الخطة الهادئة المرنة (5... Bd7)',
        en: 'Flexible Quiet Setup (5... Bd7)',
      },
      whiteSystemLabel: {
        ar: '6. Be2 ضد 5... Bd7',
        en: '6. Be2 vs. 5... Bd7',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'التفوق الموضعي عبر إعادة توجيه الحصان ثم إكمال الانتشار والتبييت بأمان كامل.',
        en: 'Solidly complete development and reroute the knight smoothly without risking queen tangles.',
      },
      moves: [
        {
          san: 'Bd7',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'خيار هادئ وصلب: يتفادى تعقيدات تضحية البيادق ويطور القطع بانتظام مريح.',
            en: 'Solid calm route: sidesteps sharp gambit complications with harmonious development.',
          },
          explanation: {
            ar: 'يتحضر لمناورات جناح الوزير وتطوير سهل.',
            en: 'Prepares queenside maneuvering and calm coordination.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الوزير بهدوء داخل سلسلتك البيدقية.',
            en: 'Develop your light-squared bishop calmly inside your pawn structure.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يحضّر الأبيض للتبييت القصير.',
            en: 'White prepares kingside castling.',
          },
        },
        {
          san: 'Nge7',
          style: 'flexible',
          explanation: {
            ar: 'انطلاق مثالي نحو الجناح للضغط على رأس السلسلة البيدقية.',
            en: 'Ideal path heading toward the kingside to pressure White’s chain.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الوسط تمهيداً لإعادة توجيهه ضد بيدق خصمك.',
            en: 'Develop your kingside knight flexibly to reroute it against White’s chain.',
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
          san: 'Ng6',
          style: 'positional',
          explanation: {
            ar: 'يزيد الحصان الضغط على بيدق الأبيض المتقدم في الوسط.',
            en: 'Presses directly on White’s advanced central pawn.',
          },
          quizHint: {
            ar: 'وجّه حصانك نحو الجناح لزيادة الضغط على بيدق الخصم المتقدم.',
            en: 'Shift your knight to the flank to increase pressure on White’s advanced pawn.',
          },
        },
        {
          san: 'Be3',
          style: 'solid',
          explanation: {
            ar: 'يعزز الأبيض دفاعات القاعدة الوسطية.',
            en: 'White fortifies the central pawn base.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يمهد لتأمين الملك وربط كل خطوط الجيش.',
            en: 'Readies castling and connects Black’s forces smoothly.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك تمهيداً للتبييت القصير.',
            en: 'Develop your dark-squared bishop calmly to prepare castling.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'ينشر الأبيض حصانه الثاني.',
            en: 'White finishes knight development.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود بأمان تام مع موقف متوازن وخيارات مرنة.',
            en: 'Black castles securely into a rich, balanced strategic fight.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل عمليات الوسط.',
            en: 'Castle short to complete king safety.',
          },
        },
      ],
    },
  ],
});

export const FRENCH_EXCHANGE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'french-exchange',
  eco: 'C01',
  title: {
    ar: 'الفرنسي — تفريعة التبادل (3. exd5)',
    en: 'French — Exchange Variation (3. exd5)',
  },
  subtitle: {
    ar: '1. e4 e6 2. d4 d5 3. exd5 exd5 — مساواة سريعة ونشاط متماثل',
    en: '1. e4 e6 2. d4 d5 3. exd5 exd5 — Fast Equality & Activity',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة التبادل للدفاع الفرنسي!',
      en: 'Welcome to the Exchange French for Black!',
    },
    coreIdea: {
      ar: 'بإزالة التوتر البيدقي يطلق الأبيض العنان لفيلنا الفاتح نفسه! نطوّر كل القطع بنشاط ونسيطر على عمود الملك المفتوح بسلاسة.',
      en: 'By exchanging early, White frees our traditionally passive light-squared bishop! Develop actively and claim balanced play along the open central file.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط.',
        en: 'White takes the center.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع الفرنسي الصلب.',
        en: 'The sturdy French setup.',
      },
      quizHint: {
        ar: 'ادفع البيدق المركزي خطوة واحدة لتجهز لضربة وسطية صلبة.',
        en: 'Advance your king pawn one square to prepare a firm central strike.',
      },
    },
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبني الأبيض وجوده المركزي.',
        en: 'White claims central space.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'تحدٍّ مباشر لمركز الأبيض.',
        en: 'Direct challenge to White’s center.',
      },
      quizHint: {
        ar: 'اضرب وسط خصمك بيدقك المدعوم لتبدأ الصراع.',
        en: 'Challenge White’s central pawn with your supported central pawn.',
      },
    },
    {
      san: 'exd5',
      style: 'solid',
      explanation: {
        ar: 'تفريعة التبادل: تفتح العمود الوسطي وتبسط الموقف مبكراً.',
        en: 'The Exchange: opens the central file and simplifies early.',
      },
    },
    {
      san: 'exd5',
      style: 'balanced',
      explanation: {
        ar: 'يستعيد الأسود محرّراً فيل جناح الوزير بشكل كامل.',
        en: 'Recaptures cleanly, immediately liberating the light-squared bishop.',
      },
      quizHint: {
        ar: 'استعد ببيدق الوسط لتفتح العمود وتُحرّر فيل جناح الوزير.',
        en: 'Recapture with your central pawn to open the file and free your bishop.',
      },
    },
  ],
  lines: [
    {
      lineId: 'french-exch-classical',
      title: {
        ar: 'التبادل الكلاسيكي — ضد 4. Nf3',
        en: 'Classical Exchange — vs. 4. Nf3',
      },
      whiteSystemLabel: {
        ar: '4. Nf3 المتماثلة',
        en: '4. Nf3 Symmetrical',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'نشر الفيلين بأقصى فعالية وتكافؤ تام في التبييت وتنسيق القطع.',
        en: 'Develop both bishops onto ideal diagonals with seamless harmony and castling parity.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي يفتح الطريق للتبييت.',
            en: 'Natural kingside knight development.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'أفضل وتر نشط لفيل جناح الملك.',
            en: 'The most active diagonal for the dark-squared bishop.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك إلى وتر نشط يراقب وسط الرقعة.',
            en: 'Place your dark-squared bishop on its most active diagonal.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يعكس الأبيض الفكرة ذاتها.',
            en: 'White mirrors the active bishop setup.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان ويهيئ للتبييت القصير.',
            en: 'Develops toward the center and clears the back rank.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك استعداداً للتبييت.',
            en: 'Develop your kingside knight actively toward castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض مبكراً.',
            en: 'White castles early.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه متساوياً تماماً.',
            en: 'Black castles safely achieving full parity.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير.',
            en: 'Castle short to safeguard your king.',
          },
        },
        {
          san: 'Bg5',
          style: 'positional',
          explanation: {
            ar: 'يربط الأبيض الحصان محاولاً خلق ضغط هادئ.',
            en: 'White pins the knight aiming for quiet pressure.',
          },
        },
        {
          san: 'Bg4',
          style: 'positional',
          explanation: {
            ar: 'يرد الأسود بالربط المقابل ليحافظ على النشاط الكامل.',
            en: 'Mirrors the pin cleanly, keeping piece activity balanced.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لرد الربط بالمثل على حصان الخصم.',
            en: 'Develop your light-squared bishop to mirror the pin.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'يفضل الأبيض دعم الحصان الآخر.',
            en: 'White finishes minor-piece development.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'انتشار كامل ومريح مع جاهزية لربط الرخين.',
            en: 'Completes harmonious development ready to contest the open file.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتكتمل خطوط قطعك.',
            en: 'Develop your queenside knight to finish harmonious development.',
          },
        },
      ],
    },
    {
      lineId: 'french-exch-c4',
      title: {
        ar: 'ضربة بانوف المماثلة (4. c4)',
        en: 'Dynamic 4. c4 Setup',
      },
      whiteSystemLabel: {
        ar: '4. c4 الديناميكية',
        en: '4. c4 Dynamic',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'التبييت المبكر والاستفادة من العمود المفتوح لإزعاج ملك الأبيض المتأخر.',
        en: 'Castle fast and seize the open file with check while White’s king remains in the center.',
      },
      moves: [
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض خلق بيدق معزول وإضفاء طابع ديناميكي.',
            en: 'White challenges the center to avoid quiet symmetry.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يدعم وسط الرقعة.',
            en: 'Rapid development supporting the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لدعم الوسط.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يزيد الأبيض الضغط على البيدق الوسطي.',
            en: 'White adds pressure to the central pawn.',
          },
        },
        {
          san: 'Bb4',
          style: 'positional',
          explanation: {
            ar: 'يربط الحصان الأبيض ويحضر لتأمين الملك سريعاً.',
            en: 'Pins the knight and readies early castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك لربط حصان الخصم.',
            en: 'Develop your dark-squared bishop to pin White’s knight.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأبيض انتشاره الكلاسيكي.',
            en: 'White completes knight development.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يسبق الأسود بالتبييت للضغط على العمود المفتوح.',
            en: 'Black castles first to take aim down the open central file.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتسبق خصمك في إشراك الرخ.',
            en: 'Castle short right away to get a jump in rook activation.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يفك الأبيض الربط ويمهّد للتبييت.',
            en: 'White prepares castling.',
          },
        },
        {
          san: 'dxc4',
          style: 'tactical',
          explanation: {
            ar: 'يفك التوتر ليخلق للأبيض بيدقاً معزولاً ويكسب وقتاً ضد الفيل.',
            en: 'Resolves tension cleanly, leaving White with an isolated central pawn.',
          },
          quizHint: {
            ar: 'التقط بيدق جناح الوزير المتقدم لتخلق بيدقاً معزولاً لخصمك.',
            en: 'Capture White’s flank push to leave an isolated central pawn.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأبيض بالفيل دون تأمين ملكه بعد.',
            en: 'White recaptures while the king still waits in the center.',
          },
        },
        {
          san: 'Re8+',
          style: 'aggressive',
          explanation: {
            ar: 'كش نشط يفرض المبادرة ويبقي ملك الأبيض متوتراً.',
            en: 'Active check seizing the open file with immediate initiative.',
          },
          quizHint: {
            ar: 'استغل العمود المفتوح وأرسل رخك بكش نشط ضد ملك الخصم.',
            en: 'Seize the open central file with a tempo-gaining rook check.',
          },
        },
      ],
    },
    {
      lineId: 'french-exch-nc6',
      title: {
        ar: 'البناء المرن ضد 4. Bd3',
        en: 'Flexible Setup vs. 4. Bd3',
      },
      whiteSystemLabel: {
        ar: '4. Bd3 الهجومية',
        en: '4. Bd3 Active',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تأمين البنية ومنع التهديدات المبكرة مع انتشار متوازن للوزير والفيلين.',
        en: 'Sidestep early kingside tricks with harmonious development of queen, knights, and bishops.',
      },
      moves: [
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يوجه الأبيض الفيل مبكراً نحو جناح الملك.',
            en: 'White points the bishop kingside immediately.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يضغط الحصان فوراً على وسط الأبيض بوقت نشط.',
            en: 'Pressures White’s central pawn immediately with tempo.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على بيدق خصمك المركزي.',
            en: 'Develop your queenside knight to hit White’s central pawn.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يحمي الأبيض الوسط بثبات.',
            en: 'White fortifies the central pawn.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'ينشر الفيل على وتره المفضل.',
            en: 'Claims the ideal active diagonal.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك إلى وتره الهجومي الأفضل.',
            en: 'Develop your dark-squared bishop to its best diagonal.',
          },
        },
        {
          san: 'Qf3',
          style: 'aggressive',
          explanation: {
            ar: 'خطة حديثة لمنع الفيل الأسود من النزول بحرية.',
            en: 'Modern plan seeking quick kingside activity.',
          },
        },
        {
          san: 'Nge7',
          style: 'solid',
          explanation: {
            ar: 'ينتشر الحصان بمرونة مانعاً الإزعاج وممهداً للتبييت.',
            en: 'Smooth flexible knight placement keeping lines clean.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتفادي إرباك هيكل بيادقك.',
            en: 'Develop your kingside knight flexibly to maintain solid structure.',
          },
        },
        {
          san: 'Ne2',
          style: 'positional',
          explanation: {
            ar: 'يواكب الأبيض الفكرة ذاتها للسيطرة على المربعات الوسطية.',
            en: 'White matches with flexible knight play.',
          },
        },
        {
          san: 'Be6',
          style: 'solid',
          explanation: {
            ar: 'يضع فيل جناح الوزير في موقع داعم لوسط الرقعة.',
            en: 'Gives the light-squared bishop a sturdy, active outpost.',
          },
          quizHint: {
            ar: 'انشر فيل جناح الوزير لحماية الوسط وإعداد موقع الوزير.',
            en: 'Develop your light-squared bishop solidly to reinforce your center.',
          },
        },
        {
          san: 'Bf4',
          style: 'balanced',
          explanation: {
            ar: 'يحاول الأبيض مبادلة الفيل النشيط.',
            en: 'White challenges Black’s strong bishop.',
          },
        },
        {
          san: 'Qd7',
          style: 'balanced',
          explanation: {
            ar: 'يربط الرخين ويحتفظ بكامل المرونة للتبييت في أي جناح.',
            en: 'Connects the rooks with complete flexibility to castle safely.',
          },
          quizHint: {
            ar: 'طوّر وزيرك بخطوة هادئة تربط الرخين وتمنحك مرونة في التبييت.',
            en: 'Step your queen up to connect your rooks and keep castling flexible.',
          },
        },
      ],
    },
  ],
});

export const FRENCH_CLASSICAL_TARRASCH_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'french-classical-tarrasch',
    eco: 'C03–C14',
    title: {
      ar: 'الفرنسي — الكلاسيكي وتاراش (3. Nc3 / 3. Nd2)',
      en: 'French — Classical, Winawer & Tarrasch',
    },
    subtitle: {
      ar: '1. e4 e6 2. d4 d5 — مواجهة الحصان الثالث بالأسود',
      en: '1. e4 e6 2. d4 d5 — Meeting 3. Nc3 & 3. Nd2',
    },
    userColor: 'black',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في قلب الدفاع الفرنسي بالأسود!',
        en: 'Welcome to the heart of the French Defense!',
      },
      coreIdea: {
        ar: 'سواء اختار الأبيض التحدي الكلاسيكي أو تفريعة تاراش، يرد الأسود بضربات وسطية دقيقة تضغط على بيدق الوسط أو تقوّض هيكل خصمه بالكامل.',
        en: 'Whether White selects 3. Nc3 or the positional Tarrasch 3. Nd2, Black responds with sharp counter-breaks and rich strategic pressure.',
      },
    },
    trunkMoves: [
      {
        san: 'e4',
        style: 'balanced',
        explanation: {
          ar: 'يحتل الأبيض الوسط.',
          en: 'White claims central space.',
        },
      },
      {
        san: 'e6',
        style: 'solid',
        explanation: {
          ar: 'الدفاع الفرنسي الصلب.',
          en: 'The sturdy French Defense.',
        },
        quizHint: {
          ar: 'ادفع البيدق المركزي خطوة واحدة لتجهز لضربة وسطية صلبة.',
          en: 'Advance your king pawn one square to prepare a firm central strike.',
        },
      },
      {
        san: 'd4',
        style: 'balanced',
        explanation: {
          ar: 'يبني الأبيض مركزه.',
          en: 'White sets up a broad pawn center.',
        },
      },
      {
        san: 'd5',
        style: 'solid',
        explanation: {
          ar: 'تحدٍّ فوري لمركز الأبيض.',
          en: 'Immediate challenge to White’s center.',
      },
        quizHint: {
          ar: 'اضرب وسط خصمك بيدقك المدعوم لتبدأ الصراع.',
          en: 'Challenge White’s central pawn with your supported central pawn.',
        },
      },
    ],
    lines: [
      {
        lineId: 'french-classical-nf6',
        title: {
          ar: 'الكلاسيكي (3. Nc3) — نظام شتاينتز (3... Nf6)',
          en: 'Classical 3. Nc3 — Steinitz (3... Nf6)',
        },
        whiteSystemLabel: {
          ar: '3. Nc3 الكلاسيكي',
          en: '3. Nc3 Classical',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'التنازل المؤقت عن المساحة لشن هجوم مركزّ ومنظم على قاعدة السلسلة البيضقية.',
          en: 'Temporarily concede space before launching a structured raid on White’s pawn base.',
        },
        moves: [
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'التفريعة الكلاسيكية: يحمي البيدق الوسطي بالتطوير المباشر.',
              en: 'Classical move defending the center with natural development.',
            },
          },
          {
            san: 'Nf6',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'تفريعة شتاينتز: تحافظ على زوج الفيلة وتهاجم السلسلة الوسطية بمنهجية صلبة.',
              en: 'Steinitz path: keeps the bishop pair intact and undermines the center methodically.',
            },
            explanation: {
              ar: 'يزيد الضغط فوراً على بيدق الوسط الأبيض.',
              en: 'Attacks White’s central pawn immediately.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك للضغط المباشر على بيدق الخصم المركزي.',
              en: 'Develop your kingside knight to pressure White’s center pawn.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'يكسب الأبيض مساحة ويدفع الحصان للتراجع.',
              en: 'White grabs space and nudges the knight back.',
            },
          },
          {
            san: 'Nfd7',
            style: 'solid',
            explanation: {
              ar: 'تراجع مدروس يمهد لدفعة قاعدة السلسلة وكسرها.',
              en: 'Classic retreat preparing immediate counter-strikes against the pawn chain.',
            },
            quizHint: {
              ar: 'تراجع بالحصان المهدد نحو مربع يدعم ضربة جناح الوزير القادمة.',
              en: 'Step your knight back toward a square that supports your wing pawn break.',
            },
          },
          {
            san: 'f4',
            style: 'aggressive',
            explanation: {
              ar: 'يقوّي الأبيض رأس السلسلة البيدقية تمهيداً للهجوم.',
              en: 'White fortifies the advanced pawn spearhead.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'الضربة المركزية النموذجية لتفكيك أساس الأبيض.',
              en: 'The thematic French break targeting the base of White’s center.',
            },
            quizHint: {
              ar: 'اضرب قاعدة سلسلة بيادق الخصم بدفعة بيدقية في جناح الوزير.',
              en: 'Strike White’s pawn chain base with a wing pawn push.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'يدعم الأبيض وسطه بالتطوير.',
              en: 'White develops to reinforce the center.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يواصل الأسود حشد القوى ضد قاعدة الوسط.',
              en: 'Piles extra pressure directly on White’s base.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لمضاعفة الضغط على وسط خصمك.',
              en: 'Develop your queenside knight to add pressure on the center.',
            },
          },
          {
            san: 'Be3',
            style: 'solid',
            explanation: {
              ar: 'يحكم الأبيض الرقابة على الوسط.',
              en: 'White bolsters the central anchor.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يزيل التوتر ليفتح الطريق لنشاط الفيل الأسود.',
              en: 'Clarifies the center to unlock active bishop squares.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر هيكل الوسط.',
              en: 'Capture White’s central pawn to break open active diagonals.',
            },
          },
          {
            san: 'Nxd4',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض بالحصان نحو المركز.',
              en: 'White recaptures actively with the knight.',
            },
          },
          {
            san: 'Bc5',
            style: 'aggressive',
            explanation: {
              ar: 'نشر نشط يربط الحصان ويضاعف الضغط التكتيكي في الوسط.',
              en: 'Dynamic bishop sortie clamping down on the central knight.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك إلى وتر هجومي يضغط على الحصان المركزي.',
              en: 'Develop your dark-squared bishop actively against White’s centralized knight.',
            },
          },
        ],
      },
      {
        lineId: 'french-winawer-bb4',
        title: {
          ar: 'الكلاسيكي (3. Nc3) — فيناور الحادة (3... Bb4)',
          en: 'Classical 3. Nc3 — Winawer Variation (3... Bb4)',
        },
        whiteSystemLabel: {
          ar: '3. Nc3 فيناور',
          en: '3. Nc3 Winawer',
        },
        blackStyle: 'tactical',
        summary: {
          ar: 'أكثر خطوط الفرنسي حدة وديناميكية، تشوّه بيادق الأبيض وتصنع هجوماً مضاداً خاطفاً.',
          en: 'The sharpest French line: double White’s pawns and unleash fierce counterplay.',
        },
        moves: [
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'دفاع طبيعي عن بيدق الوسط.',
              en: 'Natural defense of the center pawn.',
            },
          },
          {
            san: 'Bb4',
            style: 'aggressive',
            branchChoiceSummary: {
              ar: 'تفريعة فيناور: تربط الحصان فوراً وتقود لمواجهات تكتيكية حادة ومثيرة.',
              en: 'Winawer path: pins the knight immediately for razor-sharp imbalanced play.',
            },
            explanation: {
              ar: 'تفريعة فيناور! تزيل حماية بيدق الوسط بربط مزعج.',
              en: 'The Winawer! Undermines the center by pinning the defending knight.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك لربط حصان الخصم المدافع عن الوسط.',
              en: 'Develop your dark-squared bishop to pin the knight guarding White’s center.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'يهرب الأبيض بالبيدق من الضغط ويكسب مساحة.',
              en: 'White advances the threatened pawn for space.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'ضربة فورية في قاعدة الوسط الأبيض.',
              en: 'Immediate strike at the chain base.',
            },
            quizHint: {
              ar: 'اضرب قاعدة سلسلة بيادق الخصم بدفعة في جناح الوزير.',
              en: 'Hit the base of White’s pawn chain with your wing pawn.',
            },
          },
          {
            san: 'a3',
            style: 'aggressive',
            explanation: {
              ar: 'يسأل الأبيض الفيل عن نيته مباشرة.',
              en: 'White challenges the pinning bishop immediately.',
            },
          },
          {
            san: 'Bxc3+',
            style: 'tactical',
            explanation: {
              ar: 'يتنازل الأسود عن الفيل لتشويه هيكل بيادق جناح الوزير للأبد.',
              en: 'Hands over the bishop to inflict permanent doubled pawns.',
            },
            quizHint: {
              ar: 'بادل فيلك المهدد بالحصان المربوط لإضعاف هيكل بيادق الخصم.',
              en: 'Trade your challenged bishop for the pinned knight to double White’s pawns.',
            },
          },
          {
            san: 'bxc3',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض بالبيدق محصلّاً على زوج الفيلة مقابل بيدقين مضاعفين.',
              en: 'Recaptures with the bishop pair compensating for doubled pawns.',
            },
          },
          {
            san: 'Ne7',
            style: 'flexible',
            explanation: {
              ar: 'يتحضر للرد على اندفاع وزير الأبيض بهدوء وتنظيم.',
              en: 'Smooth flexible knight placement keeping lines prepared.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك بمرونة لتعزيز سيطرتك الدفاعية.',
              en: 'Develop your kingside knight flexibly toward defense and counterplay.',
            },
          },
          {
            san: 'Qg4',
            style: 'aggressive',
            explanation: {
              ar: 'هجوم فيناور المسموم على جناح الملك.',
              en: 'The famous Poisoned Pawn sortie eyeing Black’s kingside.',
            },
          },
          {
            san: 'Qc7',
            style: 'tactical',
            explanation: {
              ar: 'تجاهل شجاع لبيدق الجناح مقابل هجوم مضاد صاعق في الوسط.',
              en: 'Boldly leaves the flank pawn to generate fierce central counterplay.',
            },
            quizHint: {
              ar: 'أخرج وزيرك للضغط على جناح الوزير المتضرر وعدم الرضوخ للدفاع السلبي.',
              en: 'Activate your queen aggressively against White’s compromised queenside instead of passively defending.',
            },
          },
          {
            san: 'Qxg7',
            style: 'aggressive',
            explanation: {
              ar: 'يقبل الأبيض التضحية مهدداً رخ الأسود.',
              en: 'White grabs the flank pawn hitting Black’s rook.',
            },
          },
          {
            san: 'Rg8',
            style: 'aggressive',
            explanation: {
              ar: 'يتفادى الرخ الخطر بوقت مجاني ويستعد للرد على هجوم الأبيض.',
              en: 'Slides the rook away with tempo, opening fierce counter-threats.',
            },
            quizHint: {
              ar: 'أبعد رخك المهدد مع مهاجمة وزير الخصم فوراً لكسب الوقت.',
              en: 'Slide your attacked rook aside while attacking White’s queen with tempo.',
            },
          },
        ],
      },
      {
        lineId: 'french-tarrasch-c5',
        title: {
          ar: 'تفريعة تاراش (3. Nd2) — الرد المباشر (3... c5)',
          en: 'Tarrasch 3. Nd2 — Direct Break (3... c5)',
        },
        whiteSystemLabel: {
          ar: '3. Nd2 تاراش',
          en: '3. Nd2 Tarrasch',
        },
        blackStyle: 'aggressive',
        summary: {
          ar: 'منافسة تاراش بتبادل مفتوح ينهي فكرة الربط ويوفر انتشاراً سلساً لكل القطع.',
          en: 'Meet the Tarrasch by immediately breaking open the center for lively, open-file play.',
        },
        moves: [
          {
            san: 'Nd2',
            style: 'positional',
            explanation: {
              ar: 'تفريعة تاراش: تتجنب ربط الفيل وتحافظ على مرونة بيدق الجناح.',
              en: 'The Tarrasch: sidesteps bishop pins while keeping the wing pawn flexible.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            branchChoiceSummary: {
              ar: 'رد مباشر في تاراش: يفتح الوسط فوراً لتعطيل تنسيق الحصان الخلفي.',
              en: 'Direct Tarrasch counter: opens lines immediately against the passive knight placement.',
            },
            explanation: {
              ar: 'أكثر رد ديناميكي يستثمر تراجع الحصان نحو الصف الثاني.',
              en: 'The sharpest answer, exploiting the knight’s modest position.',
            },
            quizHint: {
              ar: 'اضرب وسط خصمك مباشرة بدفعة في جناح الوزير مستغلاً تراجع الحصان.',
              en: 'Strike White’s center right away with a wing pawn push.',
            },
          },
          {
            san: 'exd5',
            style: 'balanced',
            explanation: {
              ar: 'يبدأ الأبيض بتفكيك الوسط.',
              en: 'White resolves central pawn tension.',
            },
          },
          {
            san: 'Qxd5',
            style: 'balanced',
            explanation: {
              ar: 'استعادة نشطة تبقي هيكل البيادق نظيفاً وتضغط على الوسط.',
              en: 'Active queen recapture avoiding an isolated pawn while keeping control.',
            },
            quizHint: {
              ar: 'استعد بالوزير لتجنب تكوين بيدق معزول في وسطك.',
              en: 'Recapture actively with your queen to keep your pawn structure clean.',
            },
          },
          {
            san: 'Ngf3',
            style: 'balanced',
            explanation: {
              ar: 'يواصل الأبيض انتشاره ويحضر للتبييت.',
              en: 'White develops the kingside knight quickly.',
          },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يزيل الأسود البيدق لفتح الخطوط.',
              en: 'Opens central lines cleanly.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي.',
              en: 'Capture White’s central pawn with your wing pawn.',
            },
          },
          {
            san: 'Bc4',
            style: 'aggressive',
            explanation: {
              ar: 'يهاجم الأبيض الوزير لكسب وقت في الانتشار.',
              en: 'White develops the bishop with tempo against the queen.',
            },
          },
          {
            san: 'Qd6',
            style: 'solid',
            explanation: {
              ar: 'موقع آمن يراقب المربعات الحيوية ويعوق تسلل الأبيض.',
              en: 'Tucks the queen safely while guarding key central squares.',
            },
            quizHint: {
              ar: 'اسحب وزيرك المهدد إلى مربع آمن يواصل دعم الوسط.',
              en: 'Retreat your attacked queen to a secure square covering central lines.',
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
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'تطوير سريع للحصان نحو القلب.',
              en: 'Natural knight development heading toward castling.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
              en: 'Develop your kingside knight actively.',
            },
          },
          {
            san: 'Nb3',
            style: 'aggressive',
            explanation: {
              ar: 'يستعيد الأبيض الضغط على البيدق الإضافي.',
              en: 'White attacks Black’s extra central pawn.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يكمل تطوير الحصانين ويدافع عن البيدق بنشاط.',
              en: 'Develops smoothly while reinforcing the pawn.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لحماية بيدقك المتقدم.',
              en: 'Develop your queenside knight to defend your central pawn.',
            },
          },
        ],
      },
      {
        lineId: 'french-tarrasch-nf6',
        title: {
          ar: 'تفريعة تاراش (3. Nd2) — البناء المغلق (3... Nf6)',
          en: 'Tarrasch 3. Nd2 — Closed Setup (3... Nf6)',
        },
        whiteSystemLabel: {
          ar: '3. Nd2 المغلقة',
          en: '3. Nd2 Closed',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'تفكيك سلسلة البيادق الوسطية المزدوجة بضربة من الجناحين تفتح الأوتار كلها.',
          en: 'Break down White’s rigid pawn center from both wings to open active lines.',
        },
        moves: [
          {
            san: 'Nd2',
            style: 'positional',
            explanation: {
              ar: 'نظام تاراش المرن.',
              en: 'The flexible Tarrasch setup.',
            },
          },
          {
            san: 'Nf6',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'بناء مغلق وصلب: يحفز الأبيض على الدفع ثم يهاجم سلسلته من كلا الجناحين.',
              en: 'Solid closed system: invites White to lock the center before chipping it from both sides.',
            },
            explanation: {
              ar: 'يهاجم البيدق الوسطي ويحفز الأبيض على تحديد شكله.',
              en: 'Pressures White’s center immediately.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك للضغط على بيدق خصمك المركزي.',
              en: 'Develop your kingside knight to target White’s central pawn.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'يكسب الأبيض مساحة بإغلاق الوسط.',
              en: 'White advances to close the center and gain space.',
            },
          },
          {
            san: 'Nfd7',
            style: 'solid',
            explanation: {
              ar: 'يتراجع الحصان لدعم الضربة المزدوجة المرتقبة.',
              en: 'Classic step preparing pawn strikes from both wings.',
            },
            quizHint: {
              ar: 'اسحب الحصان المهدد نحو مربع يدعم ضربتك الوسطية القادمة.',
              en: 'Retreat your knight to support your coming wing breaks.',
            },
          },
          {
            san: 'Bd3',
            style: 'positional',
            explanation: {
              ar: 'يضع الأبيض فيله على وتر هجومي.',
              en: 'White aims the bishop toward the kingside.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'أولى الضربات لتقويض قاعدة السلسلة.',
              en: 'First strike against the base of White’s chain.',
            },
            quizHint: {
              ar: 'اضرب قاعدة سلسلة بيادق الخصم بدفعة في جناح الوزير.',
              en: 'Hit the base of White’s pawn chain with a wing push.',
            },
          },
          {
            san: 'c3',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأبيض وسطه بصلابة.',
              en: 'White solidly reinforces the center.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يضاعف الضغط على القاعدة الوسطية.',
              en: 'Adds immediate pressure against White’s base.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لمضاعفة الضغط على وسط خصمك.',
              en: 'Develop your queenside knight to pile pressure on the center.',
            },
          },
          {
            san: 'Ne2',
            style: 'solid',
            explanation: {
              ar: 'يحمي الأبيض القاعدة بالحصان الثاني دون سد طريق بيدقه.',
              en: 'White supports the base flexibly with the other knight.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'توضيح للهيكل يمهد للضربة الثانية الحاسمة.',
              en: 'Clears the wing tension ahead of a decisive second strike.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر القاعدة.',
              en: 'Exchange your wing pawn for White’s central pawn.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يستعيد الأبيض محافظاً على السلسلة.',
              en: 'White keeps the central pawn chain.',
            },
          },
          {
            san: 'f6',
            style: 'aggressive',
            explanation: {
              ar: 'الضربة الثانية على رأس السلسلة البيدقية! تفتح الأوتار وتفكك سيطرة الأبيض.',
              en: 'The second thematic break hitting the head of White’s chain to open files!',
            },
            quizHint: {
              ar: 'هاجم رأس سلسلة بيادق خصمك بدفعة بيدقية من جناح الملك.',
              en: 'Undermine the head of White’s pawn chain with a kingside pawn break.',
            },
          },
        ],
      },
    ],
  });

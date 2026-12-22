import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const RUY_LOPEZ_MORPHY_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'ruy-lopez-morphy',
  eco: 'C70–C99',
  title: {
    ar: 'روي لوبيز — دفاع مورفي (3... a6)',
    en: 'Ruy Lopez — Morphy Defense (3... a6)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 — ذخيرة بالأبيض',
    en: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 — Classic White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الافتتاح الإسباني (روي لوبيز) بالأبيض!',
      en: 'Welcome to the Ruy Lopez (Spanish Game) for White!',
    },
    coreIdea: {
      ar: 'ضغط طويل المدى على المدافع عن وسط الأسود مع بناء مركز بيدقي صلب وتنسيق ملكي للقطع، أو تبادل الفيل لإلحاق بيدق مضاعف دائم.',
      en: 'Apply enduring pressure to the defender of Black’s center while assembling a classic pawn center—or swap off for a favorable endgame pawn structure.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة فورية على قلب الرقعة.',
        en: 'Immediate control of central space.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Push your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد الأسود الكلاسيكي.',
        en: 'Black’s classical response.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير سريع يهاجم بيدق وسط الأسود.',
        en: 'Develops naturally attacking Black’s central pawn.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
        en: 'Develop your kingside knight while targeting Black’s center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يحمي الأسود بيدقه الوسطي.',
        en: 'Black guards the central pawn.',
      },
    },
    {
      san: 'Bb5',
      style: 'positional',
      explanation: {
        ar: 'روي لوبيز: يضغط الفيل على المدافع الوحيد لبيدق وسط الأسود.',
        en: 'The Ruy Lopez: indirectly pressures the center by attacking its sole defender.',
      },
      quizHint: {
        ar: 'انشر فيل جناح الملك لمهاجمة الحصان المدافع عن بيدق وسط خصمك.',
        en: 'Develop your light-squared bishop to pressure the knight defending Black’s center.',
      },
    },
    {
      san: 'a6',
      style: 'balanced',
      explanation: {
        ar: 'دفاع مورفي: يسأل الأسود الفيل عن نيته فوراً.',
        en: 'The Morphy Defense: immediately questions White’s active bishop.',
      },
    },
  ],
  lines: [
    {
      lineId: 'ruy-lopez-morphy-closed',
      title: {
        ar: 'الإسباني المغلق الرئيسي (4. Ba4 — 8. c3)',
        en: 'Closed Spanish Mainline (4. Ba4 — 8. c3)',
      },
      whiteSystemLabel: {
        ar: '4. Ba4 المغلق',
        en: '4. Ba4 Closed',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'الحفاظ على التوتر وبناء مركز كامل مع تبييت هادئ وتنسيق مثالي للرخ والفيل.',
        en: 'Maintain maximum tension, build the ideal pawn duo, and prepare kingside maneuvers.',
      },
      moves: [
        {
          san: 'Ba4',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الانسحاب الكلاسيكي: يُبقي الضغط قائماً على الحصان ويدخل معارك استراتيجية عميقة.',
            en: 'Classic retreat: preserves full bishop tension for rich strategic middlegames.',
          },
          explanation: {
            ar: 'يبقي الفيل ضاغطاً على وتر مهم.',
            en: 'Keeps long-term tension along the pinning diagonal.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد خطوة واحدة للخلف مع الحفاظ على ضغطك على الحصان.',
            en: 'Step your attacked bishop back one square while maintaining the diagonal pressure.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يهاجم الأسود بيدق وسط الأبيض.',
            en: 'Black counters against White’s central pawn.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تجاهل أنيق للتهديد المؤقت وتأمين الملك بسرعة.',
            en: 'Ignores the temporary threat since the pawn cannot be kept safely.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير بدلاً من التسرع لحماية البيدق.',
            en: 'Castle short calmly instead of defending the pawn prematurely.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود للتبييت ويجعل التهديد على الوسط حقيقياً.',
            en: 'Black readies castling and prepares to challenge the center.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'يحمي الرخ بيدق الوسط ويُجدّد التهديد الفعلي على بيدق الأسود.',
            en: 'Protects White’s center while creating a real threat to win Black’s pawn.',
          },
          quizHint: {
            ar: 'ضع رخك خلف بيدق الوسط لحمايته وإعادة التهديد على خصمك.',
            en: 'Centralize your rook behind your king pawn to defend it and threaten material.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'يطرد الأسود الفيل لينهي الضغط عن الحصان.',
            en: 'Black drives the bishop back to neutralize the pin.',
          },
        },
        {
          san: 'Bb3',
          style: 'positional',
          explanation: {
            ar: 'يستقر الفيل على وتر ذهبي يصوّب نحو ملك الأسود.',
            en: 'Lands on a glorious diagonal pointing directly toward Black’s king.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد نحو الملاذ الآمن المطلّ على ملك خصمك.',
            en: 'Tuck your bishop safely back onto the attacking kingside diagonal.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأسود بيدقه الوسطي.',
            en: 'Black defends the central pawn.',
          },
        },
        {
          san: 'c3',
          style: 'positional',
          explanation: {
            ar: 'يجهز لضربة وسطية كبرى مع تأمين ملاذ دائم للفيل.',
            en: 'Prepares a massive pawn center and provides an eternal retreat pocket.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح خطوة واحدة للتمهيد للسيطرة الوسطية ومأوى للفيل.',
            en: 'Advance your wing pawn modestly to prepare a central pawn break.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black completes castling.',
          },
        },
        {
          san: 'h3',
          style: 'solid',
          explanation: {
            ar: 'الخطوة الوقائية الشهيرة قبل دفع البيدق الوسطي بقوة.',
            en: 'Trademark Spanish prophylaxis denying pins before expanding centrally.',
          },
          quizHint: {
            ar: 'امنع ربط حصانك بخطوة وقائية على طرف جناح الملك قبل التوسع في الوسط.',
            en: 'Prevent pinning threats with a quiet wing pawn step before breaking centrally.',
          },
        },
      ],
    },
    {
      lineId: 'ruy-lopez-morphy-anti-marshall',
      title: {
        ar: 'مضاد مارشال (8. a4)',
        en: 'Anti-Marshall Setup (8. a4)',
      },
      whiteSystemLabel: {
        ar: '8. a4 مضاد مارشال',
        en: '8. a4 Anti-Marshall',
      },
      blackStyle: 'flexible',
      summary: {
        ar: 'إحباط هجوم مارشال التكتيكي بضغط مبكر على جناح الوزير وتوسيع مساحة الأبيض.',
        en: 'Sidestep the fierce Marshall Attack with early queenside pressure and smooth play.',
      },
      moves: [
        {
          san: 'Ba4',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الانسحاب الكلاسيكي: يُبقي الضغط قائماً على الحصان ويدخل معارك استراتيجية عميقة.',
            en: 'Classic retreat: preserves full bishop tension for rich strategic middlegames.',
          },
          explanation: {
            ar: 'يحتفظ الفيل بضغطه المعتاد على الحصان.',
            en: 'Maintains classic Spanish tension.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد خطوة واحدة للخلف مع الحفاظ على ضغطك على الحصان.',
            en: 'Step your attacked bishop back one square while maintaining the diagonal pressure.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط ينافس بيدق الوسط.',
            en: 'Black pressures White’s center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض بأمان.',
            en: 'White castles safely.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير بدلاً من التسرع لحماية البيدق.',
            en: 'Castle short calmly instead of defending the pawn prematurely.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود خطوة التحضير للتبييت.',
            en: 'Prepares kingside castling.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'دعم مركزي للـبيدق وتجهيز لخطة جناح الوزير.',
            en: 'Reinforces the center and threatens Black’s pawn.',
          },
          quizHint: {
            ar: 'ضع رخك خلف بيدق الوسط لحمايته وإعادة التهديد على خصمك.',
            en: 'Centralize your rook behind your king pawn to defend it and threaten material.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'يطالب الأسود بالفيل.',
            en: 'Drives the bishop away.',
          },
        },
        {
          san: 'Bb3',
          style: 'positional',
          explanation: {
            ar: 'يتربع الفيل على وتره الذهبي.',
            en: 'Settles onto its ideal attacking diagonal.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد نحو الملاذ الآمن المطلّ على ملك خصمك.',
            en: 'Tuck your bishop safely back onto the attacking kingside diagonal.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'إشارة الأسود إلى احتمال دخول هجوم مارشال الحاد.',
            en: 'Signals Black’s readiness for the dangerous Marshall Gambit.',
          },
        },
        {
          san: 'a4',
          style: 'positional',
          explanation: {
            ar: 'مضاد مارشال الذكي: يزعزع بيادق جناح الوزير قبل أن يطلق الأسود هجومه.',
            en: 'The Anti-Marshall! Immediately challenges Black’s queenside pawn expansion.',
          },
          quizHint: {
            ar: 'اضرب بيادق جناح الوزير المتقدمة لدى خصمك لتمنع خطته الهجومية.',
            en: 'Undermine Black’s expanded queenside pawns immediately with your edge pawn.',
          },
        },
        {
          san: 'Bb7',
          style: 'balanced',
          explanation: {
            ar: 'يضع الأسود فيله على الوتر الطويل.',
            en: 'Black develops the bishop to the long diagonal.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء متماسك تماماً وأفضلية استراتيجية طويلة.',
            en: 'Solidifies the center entering a rich, controlled positional game.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي بخطوة هادئة تفتح طريق فيل جناح الوزير.',
            en: 'Reinforce your central pawn modestly and free your dark-squared bishop.',
          },
        },
      ],
    },
    {
      lineId: 'ruy-lopez-morphy-exchange',
      title: {
        ar: 'تفريعة التبادل الإسبانية (4. Bxc6)',
        en: 'Ruy Lopez Exchange Variation (4. Bxc6)',
      },
      whiteSystemLabel: {
        ar: '4. Bxc6 التبادل',
        en: '4. Bxc6 Exchange',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تشويه هيكل بيادق الأسود مبكراً مع ضمان أفضلية واضحة في نهاية المباراة.',
        en: 'Inflict doubled pawns immediately to target a structurally superior endgame.',
      },
      moves: [
        {
          san: 'Bxc6',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'تفريعة التبادل: تنازل عن الفيل لإحداث بيدقين مضاعفين والسيطرة على النهايات.',
            en: 'Exchange Variation: trades the bishop early for a permanent endgame structural edge.',
          },
          explanation: {
            ar: 'يخلق الأسود هيكل بيادق مشوه ومغري لنهاية المباراة.',
            en: 'Creates doubled pawns leaving White a long-term endgame asset.',
          },
          quizHint: {
            ar: 'بادل فيلك بالحصان المهاجم لتُضعف هيكل بيادق جناح الوزير لدى خصمك.',
            en: 'Trade your challenged bishop for Black’s knight to double the queenside pawns.',
          },
        },
        {
          san: 'dxc6',
          style: 'solid',
          explanation: {
            ar: 'يستعيد الأسود بالبيدق ليفتح لوزيره وفيله الفاتح.',
            en: 'Recaptures toward the center to free the queen and bishop.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'أفضل نقلة حديثة لتجهيز الرخ قبل فتح الوسط.',
            en: 'Modern accuracy securing the king before opening central lines.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير تمهيداً لفتح الوسط بأمان.',
            en: 'Castle short before cracking the center open.',
          },
        },
        {
          san: 'f6',
          style: 'solid',
          explanation: {
            ar: 'يدافع الأسود عن بيدق الوسط بهدوء.',
            en: 'Black guards the central pawn solidly.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يفتح الأبيض الوسط مبكراً لتعظيم ميزة هيكل البيادق في النهاية.',
            en: 'Strikes open the center right away to maximize the structural advantage.',
          },
          quizHint: {
            ar: 'اضرب وسط الرقعة الآن لإجبار خصمك على فتح الخطوط.',
            en: 'Strike in the center now to clarify the advantageous pawn structure.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يزيل الأسود التوتر.',
            en: 'Black exchanges centrally.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'يتمركز الحصان في القلب مراقباً مربعات الجناحين.',
            en: 'Centralizes the knight strongly with wide control.',
          },
          quizHint: {
            ar: 'استعد البيدق بالحصان لتحتل وسط الرقعة بقطعة نشطة.',
            en: 'Recapture actively with your knight to centralize it.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يطالب الأسود بالحصان المركزي.',
            en: 'Black chases the central knight away.',
          },
        },
        {
          san: 'Nb3',
          style: 'positional',
          explanation: {
            ar: 'يدعو لتبادل الوزراء ودخول نهاية رابحة استراتيجياً للأبيض.',
            en: 'Invites a queen trade into a textbook strategically pleasant endgame.',
          },
          quizHint: {
            ar: 'اسحب الحصان المهدد لتفتح عمود الوزير وتدعو لنهاية ملائمة لهيكلك.',
            en: 'Retreat your attacked knight opening the queen file for a favorable swap.',
          },
        },
        {
          san: 'Qxd1',
          style: 'solid',
          explanation: {
            ar: 'يقبل الأسود تبديل الوزراء.',
            en: 'Black trades queens.',
          },
        },
        {
          san: 'Rxd1',
          style: 'positional',
          explanation: {
            ar: 'يسيطر الرخ فوراً على العمود الوحيد المفتوح مع تفوق هيكلي واضح.',
            en: 'Seizes the open central file directly with an enduring endgame advantage.',
          },
          quizHint: {
            ar: 'استعد الوزير برخك لتحتل العمود المفتوح بأقصى فعالية.',
            en: 'Recapture the queen with your rook to dominate the open file.',
          },
        },
      ],
    },
  ],
});

export const RUY_LOPEZ_BERLIN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'ruy-lopez-berlin',
  eco: 'C65–C67',
  title: {
    ar: 'روي لوبيز — دفاع برلين (3... Nf6)',
    en: 'Ruy Lopez — Berlin Defense (3... Nf6)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 — اختراق الجدار الحديدي',
    en: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 — Crushing the Berlin Wall',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة دفاع برلين الصلب بالأبيض!',
      en: 'Welcome to battling the Berlin Defense as White!',
    },
    coreIdea: {
      ar: 'دفاع برلين يشتهر بصلابته الفولاذية؛ نملك ضده إما الـمكافحة الاستراتيجية مع إبقاء الوزراء، أو دخول نهاية برلين الكلاسيكية، أو فك الضغط سريعاً بالرخ.',
      en: 'Famous for its iron resilience, the Berlin can be met by keeping queens on in a rich middlegame, pressing the classic endgame, or seizing open-file initiative.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط.',
        en: 'Immediate central claim.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Push your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل في الوسط.',
        en: 'Symmetrical central response.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'يهاجم بيدق وسط الأسود.',
        en: 'Attacks Black’s central pawn immediately.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
        en: 'Develop your kingside knight while targeting Black’s center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يحمي الأسود بيدقه.',
        en: 'Black guards the central pawn.',
      },
    },
    {
      san: 'Bb5',
      style: 'positional',
      explanation: {
        ar: 'الافتتاح الإسباني.',
        en: 'The Ruy Lopez.',
      },
      quizHint: {
        ar: 'انشر فيل جناح الملك لمهاجمة الحصان المدافع عن بيدق وسط خصمك.',
        en: 'Develop your light-squared bishop to pressure the knight defending Black’s center.',
      },
    },
    {
      san: 'Nf6',
      style: 'solid',
      explanation: {
        ar: 'دفاع برلين: يتجاهل الفيل ويهجم على بيدق وسط الأبيض.',
        en: 'The Berlin Defense: counterattacks White’s central pawn immediately.',
      },
    },
  ],
  lines: [
    {
      lineId: 'ruy-lopez-berlin-d3',
      title: {
        ar: 'نظام مضاد برلين (4. d3) — إبقاء الوزراء',
        en: 'Anti-Berlin (4. d3) — Keep Queens On',
      },
      whiteSystemLabel: {
        ar: '4. d3 مضاد برلين',
        en: '4. d3 Anti-Berlin',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تجنّب نهاية برلين المغلقة تماماً واللعب لموقف وسط دور غني بالخطط الهجومية.',
        en: 'Sidestep the simplified Berlin endgame entirely to wage a rich middlegame battle.',
      },
      moves: [
        {
          san: 'd3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'مضاد برلين: يحتفظ بالوزراء على الرقعة ويبحث عن أفضلية تدريجية طويلة.',
            en: 'Anti-Berlin: keeps queens on the board for a flexible, ambitious middlegame.',
          },
          explanation: {
            ar: 'الخيار المفضل لدى أبطال العالم لإبقاء التعقيدات قائمة.',
            en: 'A modern elite choice keeping maximum complexity on the board.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي بخطوة هادئة لإبقاء الوزراء والتعقيدات على الرقعة.',
            en: 'Protect your center pawn calmly to keep queens on and avoid early swaps.',
          },
        },
        {
          san: 'Bc5',
          style: 'balanced',
          explanation: {
            ar: 'يضع الأسود فيله في موقع نشط.',
            en: 'Black activates the dark-squared bishop.',
          },
        },
        {
          san: 'c3',
          style: 'positional',
          explanation: {
            ar: 'يجهز لملاذ الفيل ولضربة وسطية لاحقة.',
            en: 'Prepares both a bishop retreat and future central play.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح خطوة واحدة للتحضير للسيطرة الوسطية.',
            en: 'Make a modest wing pawn move to prepare maneuvering.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black castles early.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأبيض تأمين ملكه.',
            en: 'White matches king safety.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to safeguard your king.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الأسود وسطه.',
            en: 'Black reinforces the center.',
          },
        },
        {
          san: 'h3',
          style: 'solid',
          explanation: {
            ar: 'خطوة وقائية تمنع الربط المزعج على جناح الملك.',
            en: 'Handy prophylaxis denying annoying pins.',
          },
          quizHint: {
            ar: 'امنع ربط حصانك بخطوة وقائية قصيرة على طرف جناح الملك.',
            en: 'Prevent pinning moves on your knight with a quiet flank pawn step.',
          },
        },
        {
          san: 'a6',
          style: 'positional',
          explanation: {
            ar: 'يسأل الأسود الفيل عن نيته.',
            en: 'Black questions the bishop.',
          },
        },
        {
          san: 'Ba4',
          style: 'positional',
          explanation: {
            ar: 'يتراجع الفيل حفاظاً على موقعه القوي.',
            en: 'Tucks the bishop back onto a handy diagonal.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد خطوة واحدة للخلف مع الحفاظ على نشاطه.',
            en: 'Step your attacked bishop back one square keeping it active.',
          },
        },
        {
          san: 'Ba7',
          style: 'positional',
          explanation: {
            ar: 'مأوى آمن لفيل الأسود.',
            en: 'Black prepares its own bishop shelter.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'تنظيم مثالي يشرك الرخ ويهيئ لمناورات الوسط.',
            en: 'Places the rook harmoniously preparing central expansion.',
          },
          quizHint: {
            ar: 'ضع رخك خلف بيدق الوسط لتنشيطه ودعم خطتك القادمة.',
            en: 'Centralize your rook behind your king pawn to complete harmonious setup.',
          },
        },
      ],
    },
    {
      lineId: 'ruy-lopez-berlin-endgame',
      title: {
        ar: 'نهاية برلين الكلاسيكية (4. O-O Nxe4 5. d4)',
        en: 'Classic Berlin Endgame (4. O-O Nxe4 5. d4)',
      },
      whiteSystemLabel: {
        ar: '5. d4 نهاية برلين',
        en: '5. d4 Berlin Wall',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'الحصول على تفوق بيدقي واضح وممارسة ضغط طويل على ملك الأسود المحروم من التبييت.',
        en: 'Strip Black of castling rights and press a lasting kingside pawn majority.',
      },
      moves: [
        {
          san: 'O-O',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخط الرئيسي القتالي: يسمح للأسود بأخذ البيدق مقابل تفوق ساحق في النشاط والهيكل.',
            en: 'Mainline test: lets Black take the pawn for a rich initiative and structural press.',
          },
          explanation: {
            ar: 'يدعو الأسود إلى ساحة برلين الشهيرة.',
            en: 'Invites the iconic Berlin battleground.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير ودع خصمك يتحدى وسطك إن تجرأ.',
            en: 'Castle short immediately, welcoming Black to accept the theoretical duel.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأسود البيدق.',
            en: 'Black captures the central pawn.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'نهاية برلين الشهيرة: تحرم ملك الأسود من التبييت وتمنح الأبيض أغلبية بيادق متماسكة.',
            en: 'Berlin Endgame: strips Black’s castling rights and builds a healthy kingside majority.',
          },
          explanation: {
            ar: 'الخط الرئيسي الذي يفتح العمود الوسطي نحو الملك.',
            en: 'Classic strike tearing open central lines.',
          },
          quizHint: {
            ar: 'اضرب وسط الرقعة الآن لفتح العمود نحو ملك خصمك المكشوف.',
            en: 'Break in the center right away to blast open the file toward Black’s king.',
          },
        },
        {
          san: 'Nd6',
          style: 'solid',
          explanation: {
            ar: 'تراجع دقيق يهاجم فيل الأبيض.',
            en: 'Classic retreat attacking the bishop.',
          },
        },
        {
          san: 'Bxc6',
          style: 'positional',
          explanation: {
            ar: 'يشوه الأبيض بيادق جناح الوزير قبل استرداد البيدق.',
            en: 'Inflicts doubled pawns before regaining material.',
          },
          quizHint: {
            ar: 'بادل فيلك المهدد بحصان الخصم لإضعاف هيكل بيادقه.',
            en: 'Trade your challenged bishop for the knight to compromise Black’s pawns.',
          },
        },
        {
          san: 'dxc6',
          style: 'solid',
          explanation: {
            ar: 'يقبل الأسود البيادق المضاعفة مقابل زوج الفيلة.',
            en: 'Black gets the bishop pair to compensate for doubled pawns.',
          },
        },
        {
          san: 'dxe5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق ويدفع الحصان للتنقل.',
            en: 'Recovers the pawn immediately and nudges the knight away.',
          },
          quizHint: {
            ar: 'استعد البيدق المركزي مع إجبار حصان خصمك على التحرك.',
            en: 'Capture Black’s central pawn to regain material and attack the knight.',
          },
        },
        {
          san: 'Nf5',
          style: 'solid',
          explanation: {
            ar: 'يصل الحصان إلى مربع دفاعي صلب.',
            en: 'Black’s knight finds an active safe square.',
          },
        },
        {
          san: 'Qxd8+',
          style: 'positional',
          explanation: {
            ar: 'يكسر الوزراء لحرمان ملك الأسود من التبييت إلى الأبد.',
            en: 'Trades queens to strip Black’s castling rights permanently.',
          },
          quizHint: {
            ar: 'بادل الوزراء فوراً لتُفقد ملك خصمك حق التبييت.',
            en: 'Exchange queens immediately to take away Black’s castling rights.',
          },
        },
        {
          san: 'Kxd8',
          style: 'solid',
          explanation: {
            ar: 'ملك الأسود يتقدم للدفاع في نهاية الجدار الشهيرة.',
            en: 'Black’s king recaptures in the famous endgame fortress.',
          },
        },
        {
          san: 'Nc3',
          style: 'positional',
          explanation: {
            ar: 'تطوير هادئ وفعال يجهز لتفعيل الرخين والضغط المستمر.',
            en: 'Natural active development readying rook coordination and steady pressure.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتسارع في إشراك رخيك في نهاية المباراة.',
            en: 'Develop your queenside knight to connect rooks and keep pressing.',
          },
        },
      ],
    },
    {
      lineId: 'ruy-lopez-berlin-re1',
      title: {
        ar: 'تفريعة الرخ السريعة (5. Re1)',
        en: 'Rio de Janeiro / 5. Re1 Line',
      },
      whiteSystemLabel: {
        ar: '5. Re1 النشطة',
        en: '5. Re1 Active',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'استرداد سريع للبيدق دون تبادل الوزراء مع إبقاء المبادرة على العمود المفتوح.',
        en: 'Skip the queen trade, regain the pawn swiftly, and keep initiative down the open file.',
      },
      moves: [
        {
          san: 'O-O',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخط الرئيسي القتالي: يسمح للأسود بأخذ البيدق مقابل تفوق ساحق في النشاط والهيكل.',
            en: 'Mainline test: lets Black take the pawn for a rich initiative and structural press.',
          },
          explanation: {
            ar: 'يبيّت الأبيض ليجهز الرخ مباشرة.',
            en: 'Castles swiftly to unleash the rook.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير ودع خصمك يتحدى وسطك إن تجرأ.',
            en: 'Castle short immediately, welcoming Black to accept the theoretical duel.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأسود البيدق.',
            en: 'Black captures the central pawn.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'خيار الرخ السريع: يستعيد البيدق فوراً ويحافظ على الوزراء لمعركة نشطة.',
            en: 'Rook line: wins the pawn straight back while keeping queens on for open-file play.',
          },
          explanation: {
            ar: 'يطالب بالحصان فوراً ويستعد لاستعادة بيدق الوسط.',
            en: 'Pins and pressures the knight right away to win the pawn back.',
          },
          quizHint: {
            ar: 'ضع رخك في العمود المفتوح لمضايقة حصان خصمك واسترداد البيدق.',
            en: 'Bring your rook onto the open central file to pressure Black’s knight.',
          },
        },
        {
          san: 'Nd6',
          style: 'solid',
          explanation: {
            ar: 'يتراجع الحصان مهاجماً فيل الأبيض.',
            en: 'Black attacks the bishop as the knight retreats.',
          },
        },
        {
          san: 'Nxe5',
          style: 'tactical',
          explanation: {
            ar: 'ضربة ذكية تستغل الربط على العمود وتترك الفيل محمياً تكتيكياً.',
            en: 'A crisp tactical strike exploiting the pin down the central file.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط بحصانك مستغلاً خطر الكش المكشوف على ملك خصمك.',
            en: 'Capture Black’s central pawn with your knight, using the discovered-check threat.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يكسر الأسود خطر الكش المكشوف بالاستعداد للتبييت.',
            en: 'Covers the king file safely preparing to castle.',
          },
        },
        {
          san: 'Bf1',
          style: 'positional',
          explanation: {
            ar: 'ينسحب الفيل ليبقى محافظاً على مرونة كاملة وسلامة زوج الفيلة.',
            en: 'Tucks the bishop safely back retaining the full bishop pair.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد بهدوء إلى الصف الأول لتحتفظ به.',
            en: 'Retreat your attacked bishop safely back onto your first rank.',
          },
        },
        {
          san: 'Nxe5',
          style: 'balanced',
          explanation: {
            ar: 'يبدل الأسود الأحصنة.',
            en: 'Black trades knights to relieve pressure.',
          },
        },
        {
          san: 'Rxe5',
          style: 'balanced',
          explanation: {
            ar: 'يتوسط الرخ الرقعة بنشاط تام.',
            en: 'Active rook recapture dominating central lines.',
          },
          quizHint: {
            ar: 'استعد الحصان برخك لتبقي سيطرتك قوية على العمود المفتوح.',
            en: 'Recapture with your rook to maintain open-file dominance.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black completes castling.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يحتل الأبيض الوسط ويكسب مساحة ممتازة لإكمال التطوير.',
            en: 'Claims central space smoothly opening lines for the rest of the army.',
          },
          quizHint: {
            ar: 'تقدّم ببيدق الوسط لتكسب مساحة وتفتح لفيل جناح الوزير.',
            en: 'Advance your queen pawn to gain space and open lines for your bishop.',
          },
        },
      ],
    },
  ],
});

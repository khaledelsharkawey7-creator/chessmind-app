import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const CARO_KANN_ADVANCE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'caro-kann-advance',
  eco: 'B12',
  title: {
    ar: 'الكارو-كان — تفريعة التقدم (3. e5)',
    en: 'Caro-Kann — Advance Variation (3. e5)',
  },
  subtitle: {
    ar: '1. e4 c6 2. d4 d5 3. e5 — صلابة وهجوم مضاد بالأسود',
    en: '1. e4 c6 2. d4 d5 3. e5 — Solid Black Counterplay',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة التقدم للكارو-كان!',
      en: 'Welcome to the Advance Caro-Kann for Black!',
    },
    coreIdea: {
      ar: 'ميزة الكارو-كان الكبرى هي إخراج فيل جناح الوزير قبل إغلاق السلسلة البيدقية أو ضرب قاعدة الأبيض مباشرة بدفعة بيدقية سريعة.',
      en: 'The Caro-Kann’s greatest strength is developing the light-squared bishop outside the pawn chain—or undermining White’s center with a swift wing break.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يبدأ الأبيض بالسيطرة على الوسط.',
        en: 'White claims central space immediately.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'دفاع الكارو-كان: تحضير صلب لضربة بيدقية في الوسط دون حبس الفيل.',
        en: 'The Caro-Kann Defense: solid preparation to challenge the center without trapping the bishop.',
      },
      quizHint: {
        ar: 'ادفع البيدق المجاور للوسط خطوة واحدة تمهيداً لضربة مركزية صلبة.',
        en: 'Make a solid preparatory pawn push next to the center.',
      },
    },
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبني الأبيض مركزاً بيدقياً كاملاً.',
        en: 'White establishes a broad pawn center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يتحدى الأسود بيدق الوسط فوراً بدعم بيدق الجناح.',
        en: 'Black challenges White’s center directly with solid pawn backing.',
      },
      quizHint: {
        ar: 'تحدَّ بيدق الخصم الوسطي بدفعة بيدقية مدعومة من الجناح.',
        en: 'Challenge White’s central pawn with your backed central pawn.',
      },
    },
    {
      san: 'e5',
      style: 'aggressive',
      explanation: {
        ar: 'تفريعة التقدم: يغلق الأبيض الوسط ويكسب مساحة لمطاردة القطع.',
        en: 'The Advance Variation: White locks the center and gains space.',
      },
    },
  ],
  lines: [
    {
      lineId: 'caro-kann-adv-short',
      title: {
        ar: 'النظام الكلاسيكي بالفيل (3... Bf5) — ضد شورت (4. Nf3)',
        en: 'Classic Bishop Line (3... Bf5) — vs. Short (4. Nf3)',
      },
      whiteSystemLabel: {
        ar: '4. Nf3 نظام شورت',
        en: '4. Nf3 Short System',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'إخراج الفيل خارج السلسلة البيدقية ثم تقويض وسط الأبيض بضربة سريعة.',
        en: 'Free the light-squared bishop first, then dismantle White’s chain with a timely wing strike.',
      },
      moves: [
        {
          san: 'Bf5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخيار الكلاسيكي: يخرج فيل جناح الوزير لنشاط دائم خارج السلسلة البيدقية.',
            en: 'Classic choice: activates the light-squared bishop outside the pawn chain permanently.',
          },
          explanation: {
            ar: 'جوهر الكارو-كان! يخرج الفيل لنشاط حر قبل إغلاق البيدق.',
            en: 'The heart of the Caro-Kann! Develops the bishop outside before closing the chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير إلى وتر نشط قبل أن تغلق وسطك بالبيادق.',
            en: 'Bring your light-squared bishop outside before shutting it in with a pawn move.',
          },
        },
        {
          san: 'Nf3',
          style: 'positional',
          explanation: {
            ar: 'نظام شورت: انتشار مرن يتجنب الاندفاعات المبكرة في جناح الملك.',
            en: 'The Short System: calm, principled development controlling key central squares.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الأسود سلسلة البيادق ويفتح الطريق أمام فيل جناح الملك.',
            en: 'Completes the sturdy pawn chain and opens lines for the dark-squared bishop.',
          },
          quizHint: {
            ar: 'أغلق السلسلة البيدقية بصلابة وافتح الطريق لفيل جناح الملك.',
            en: 'Complete your solid pawn chain and free your dark-squared bishop.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يمهد الأبيض للتبييت القصير بسلاسة.',
            en: 'White prepares swift kingside castling.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة الكارو-كان النموذجية لتقويض قاعدة السلسلة البيدقية.',
            en: 'The thematic strike attacking the base of White’s pawn chain.',
          },
          quizHint: {
            ar: 'اضرب قاعدة سلسلة بيادق الخصم بدفعة بيدقية في جناح الوزير.',
            en: 'Challenge the base of White’s pawn chain with a wing pawn push.',
          },
        },
        {
          san: 'Be3',
          style: 'positional',
          explanation: {
            ar: 'يحرس الأبيض وسطه ويواصل الانتشار.',
            en: 'White defends the central pawn and develops.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يزيل الأسود التوتر ويحضر لتنشيط الحصانين.',
            en: 'Resolves the tension to gain smooth piece access.',
          },
          quizHint: {
            ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر السلسلة.',
            en: 'Capture White’s central pawn to dismantle the chain.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالحصان مهدداً الفيل النشيط.',
            en: 'White recaptures actively, attacking the light-squared bishop.',
          },
        },
        {
          san: 'Ne7',
          style: 'flexible',
          explanation: {
            ar: 'تطوير ذكي يحضر لمواجهة الحصان ويبقي الفيل مستقراً ومحمياً.',
            en: 'Clever development preparing to contest the center while staying rock-solid.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتعزيز السيطرة على الوسط وحماية فيلك.',
            en: 'Develop your kingside knight flexibly to support your pieces and center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه.',
            en: 'White secures the king.',
          },
        },
        {
          san: 'Nbc6',
          style: 'balanced',
          explanation: {
            ar: 'يزيد الأسود الضغط على بيدق الوسط والحصان بانتشار طبيعي للغاية.',
            en: 'Piles pressure onto White’s center and knight with harmonious development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على قلب الرقعة.',
            en: 'Develop your queenside knight to contest the center.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-adv-tal',
      title: {
        ar: 'النظام الكلاسيكي بالفيل (3... Bf5) — ضد تال الهجومي (4. h4)',
        en: 'Classic Bishop Line (3... Bf5) — vs. Tal Attack (4. h4)',
      },
      whiteSystemLabel: {
        ar: '4. h4 تفريعة تال',
        en: '4. h4 Tal Variation',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'تأمين مأوى للفيل فوراً وإحباط فخ الحصار بأسلوب هادئ وفعّال.',
        en: 'Secure a retreat square immediately to sidestep the bishop trap calmly.',
      },
      moves: [
        {
          san: 'Bf5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخيار الكلاسيكي: يخرج فيل جناح الوزير لنشاط دائم خارج السلسلة البيدقية.',
            en: 'Classic choice: activates the light-squared bishop outside the pawn chain permanently.',
          },
          explanation: {
            ar: 'يخرج الفيل مبكراً لنشاط واضح.',
            en: 'Brings the light-squared bishop outside actively.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير إلى وتر نشط قبل أن تغلق وسطك بالبيادق.',
            en: 'Bring your light-squared bishop outside before shutting it in with a pawn move.',
          },
        },
        {
          san: 'h4',
          style: 'aggressive',
          explanation: {
            ar: 'تفريعة تال! تهديد مباشر بحصر الفيل بدفع البيدق المجاور.',
            en: 'The Tal Variation! Threatens to trap the bishop immediately.',
          },
        },
        {
          san: 'h5',
          style: 'solid',
          explanation: {
            ar: 'أضمن دفاع: يوقف تقدم الأبيض ويمنح الفيل ملاذاً آمناً.',
            en: 'The safest reply, stopping the threat cold and carving a permanent retreat.',
          },
          quizHint: {
            ar: 'أوقف تقدم بيدق طرف جناح الملك فوراً لتصنع ملاذاً آمناً لفيلك.',
            en: 'Halt White’s wing pawn advance on the kingside to secure a retreat for your bishop.',
          },
        },
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'ينتقل الأبيض لفتح جناح الوزير والضغط على الوسط.',
            en: 'White pivots to queenside pressure against Black’s center.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يبني الأسود سلسلة صلبة ويفتح الطريق لتطوير جناح الملك.',
            en: 'Fortifies the central pawn and frees kingside development.',
          },
          quizHint: {
            ar: 'دعّم بيدق الوسط بخطوة صلبة وافتح لفيل جناح الملك.',
            en: 'Reinforce your central pawn and free your dark-squared bishop.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأبيض حصانه ضاغطاً على الوسط.',
            en: 'White develops the knight pressuring central squares.',
          },
        },
        {
          san: 'Ne7',
          style: 'flexible',
          explanation: {
            ar: 'يمهد لإعادة توجيه الحصان إلى مربع مركزي نشط بعد الحفاظ على مرونة البيادق.',
            en: 'Develops flexibly with eyes on central maneuvering.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتعزيز سيطرتك الوسطية.',
            en: 'Develop your kingside knight flexibly toward the center.',
          },
        },
        {
          san: 'Nge2',
          style: 'positional',
          explanation: {
            ar: 'يحضر الأبيض لمطاردة الفيل بنقلة لاحقة بالحصان.',
            en: 'White prepares to reroute the knight toward the bishop.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'تطوير منضبط يدعم الوسط ويهيئ لخيارات جناح الوزير.',
            en: 'Harmonious development supporting the center and future wing breaks.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير بخطوة صلبة تدعم وسطك.',
            en: 'Develop your queenside knight solidly to reinforce the center.',
          },
        },
        {
          san: 'Ng3',
          style: 'aggressive',
          explanation: {
            ar: 'يتحدى الحصان الأبيض فيل الأسود فوراً.',
            en: 'White’s knight attacks Black’s active bishop.',
          },
        },
        {
          san: 'Bg6',
          style: 'solid',
          explanation: {
            ar: 'ينسحب الفيل بهدوء إلى المأوى الذي جهزناه له مسبقاً بوضع متماسك تماماً.',
            en: 'Retreats comfortably into the pre-prepared pocket with a rock-solid position.',
          },
          quizHint: {
            ar: 'اسحب الفيل المهدد إلى المأوى الآمن الذي وفرته له في الجناح.',
            en: 'Retreat your attacked bishop safely into its prepared kingside shelter.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-adv-c5-dxc5',
      title: {
        ar: 'ضربة جناح الوزير المبكرة (3... c5) — ضد الأخذ (4. dxc5)',
        en: 'Early Wing Break (3... c5) — vs. 4. dxc5',
      },
      whiteSystemLabel: {
        ar: '4. dxc5 المفتوحة',
        en: '4. dxc5 Open Line',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'ضربة عصرية فورية تشبه الدفاع الفرنسي لكن مع توفير وقت ثمين وتطوير مريح.',
        en: 'A modern immediate break resembling the French while preserving active piece flow.',
      },
      moves: [
        {
          san: 'c5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضربة مبكرة عصريّة: تهاجم قاعدة السلسلة فوراً دون انتظار وتبتعد عن فخاخ تال.',
            en: 'Modern direct break: attacks White’s pawn base immediately, dodging kingside traps.',
          },
          explanation: {
            ar: 'تفريعة بوتفينيك-كارلس: تحدٍّ فوري لوسط الأبيض.',
            en: 'The Botvinnik-Carls line: an immediate challenge to White’s center.',
          },
          quizHint: {
            ar: 'اضرب قاعدة سلسلة بيادق الخصم فوراً بدفعة في جناح الوزير.',
            en: 'Strike White’s pawn chain base right away with a wing push.',
          },
        },
        {
          san: 'dxc5',
          style: 'aggressive',
          explanation: {
            ar: 'يأخذ الأبيض البيدق مراهناً على صعوبة استعادته بسرعة.',
            en: 'White accepts the pawn hoping to hamper Black’s recovery.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يفتح الأسود طريق الفيل لاستعادة البيدق فوراً.',
            en: 'Opens the dark-squared bishop to recapture cleanly.',
          },
          quizHint: {
            ar: 'افتح طريق فيل جناح الملك لاستعادة البيدق المضحّى.',
            en: 'Open your dark-squared bishop’s path to win back the pawn.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يركز الأبيض على التطوير السريع بدلاً من التمسك بالبيدق.',
            en: 'White prioritizes development over clinging to the extra pawn.',
          },
        },
        {
          san: 'Bxc5',
          style: 'balanced',
          explanation: {
            ar: 'يسترد الأسود البيدق بنشاط ووضع متماثل مريح.',
            en: 'Recaptures actively with comfortable piece activity.',
          },
          quizHint: {
            ar: 'استعد البيدق بفيل جناح الملك لتطور قطعة وتتعادل مادياً.',
            en: 'Recapture the pawn actively with your dark-squared bishop.',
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
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأسود الحصان ويضغط فوراً على البيدق المتقدم.',
            en: 'Develops actively while targeting White’s advanced pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على بيدق الخصم المتقدم.',
            en: 'Develop your queenside knight to hit the advanced central pawn.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويهيئ الرخ.',
            en: 'White castles safely and prepares rook activity.',
          },
        },
        {
          san: 'Nge7',
          style: 'flexible',
          explanation: {
            ar: 'يتجه الحصان إلى الجناح للضغط على البيدق المتقدم مع مرونة تامة.',
            en: 'Develops flexibly to challenge the advanced pawn while safeguarding the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتعزيز الضغط على بيدق الوسط.',
            en: 'Develop your kingside knight flexibly to prepare maneuvering against White’s pawn.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'يدعم الأبيض بيدقه المركزي بالرخ.',
            en: 'White overprotects the central pawn with the rook.',
          },
        },
        {
          san: 'Ng6',
          style: 'positional',
          explanation: {
            ar: 'مناورة نموذجية تضغط مباشرة على البيدق المتقدم وتحضّر للتبييت.',
            en: 'Model maneuver putting sharp pressure on the advanced pawn before castling.',
          },
          quizHint: {
            ar: 'أعد توجيه حصانك نحو الجناح للضغط المباشر على بيدق خصمك المتقدم.',
            en: 'Maneuver your knight to the kingside flank to attack White’s advanced pawn.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-adv-c5-c3',
      title: {
        ar: 'ضربة جناح الوزير المبكرة (3... c5) — ضد الدعم الصلب (4. c3)',
        en: 'Early Wing Break (3... c5) — vs. Solid 4. c3',
      },
      whiteSystemLabel: {
        ar: '4. c3 البناء الصلب',
        en: '4. c3 Solid Support',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'زيادة الضغط المتدرج على رأس وقاعدة سلسلة البيادق لإرباك تنسيق الأبيض.',
        en: 'Systematically overload White’s center chain with coordinated knight and bishop pressure.',
      },
      moves: [
        {
          san: 'c5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضربة مبكرة عصريّة: تهاجم قاعدة السلسلة فوراً دون انتظار وتبتعد عن فخاخ تال.',
            en: 'Modern direct break: attacks White’s pawn base immediately, dodging kingside traps.',
          },
          explanation: {
            ar: 'تحدٍّ فوري لوسط الأبيض لكسب مساحة وضغط.',
            en: 'Immediate attack on the base of White’s center.',
          },
          quizHint: {
            ar: 'اضرب قاعدة سلسلة بيادق الخصم فوراً بدفعة في جناح الوزير.',
            en: 'Strike White’s pawn chain base right away with a wing push.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء وصلابة.',
            en: 'White reinforces the central pawn solidly.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يبدأ الأسود حشد الضغط نحو الوسط.',
            en: 'Begins building pressure directly against the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتضاعف الضغط على وسط الخصم.',
            en: 'Develop your queenside knight to pile pressure on the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'انتشار طبيعي لحماية السلسلة البيدقية.',
            en: 'Natural development backing up the center.',
          },
        },
        {
          san: 'Bg4',
          style: 'aggressive',
          explanation: {
            ar: 'يربط الحصان المدافع عن الوسط مما يرفع قيمة الضغط المضاد.',
            en: 'Pins the knight defending White’s center, magnifying pressure on the chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لربط الحصان المدافع عن وسط خصمك.',
            en: 'Pin the knight guarding White’s center with your light-squared bishop.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يفك الأبيض الربط ويمهّد للتبييت.',
            en: 'White breaks the pin and readies castling.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يحكم الأسود وسطه ويحضر لتطوير جناح الملك.',
            en: 'Consolidates the center and opens kingside development.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير وافتح لفيل جناح الملك.',
            en: 'Solidify your pawn structure and free your dark-squared bishop.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض لتأمين ملكه.',
            en: 'White castles safely.',
          },
        },
        {
          san: 'Nge7',
          style: 'flexible',
          explanation: {
            ar: 'يحضّر لمناورة الحصان نحو الجناح والضغط المستمر.',
            en: 'Prepares flexible knight rerouting and king safety.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك بمرونة لتعزيز سيطرتك الوسطية.',
            en: 'Develop your kingside knight flexibly toward central maneuvering.',
          },
        },
        {
          san: 'Na3',
          style: 'positional',
          explanation: {
            ar: 'يعيد الأبيض توجيه حصانه لحماية الوسط من الجانب.',
            en: 'White reroutes the knight awkwardly to buttress the center.',
          },
        },
        {
          san: 'cxd4',
          style: 'tactical',
          explanation: {
            ar: 'يفجر الأسود التوتر المركزي مستغلاً وجود حصان الأبيض على الحافة.',
            en: 'Clarifies the center while White’s knight stands sidelined on the edge.',
          },
          quizHint: {
            ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر تماسك وسطه.',
            en: 'Capture White’s central pawn to exploit the offside knight.',
          },
        },
      ],
    },
  ],
});

export const CARO_KANN_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'caro-kann-classical',
  eco: 'B18–B19',
  title: {
    ar: 'الكارو-كان — التفريعة الكلاسيكية (3. Nc3 dxe4)',
    en: 'Caro-Kann — Classical Variation (3. Nc3 dxe4)',
  },
  subtitle: {
    ar: '1. e4 c6 2. d4 d5 3. Nc3 — ثلاث خطط رئيسية بالأسود',
    en: '1. e4 c6 2. d4 d5 3. Nc3 — Three Proven Black Setups',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الكارو-كان الكلاسيكية بالأسود!',
      en: 'Welcome to the Classical Caro-Kann for Black!',
    },
    coreIdea: {
      ar: 'بعد مبادلة البيادق الوسطية نملك ثلاثة أسلحة صلبة: إخراج الفيل النشط، أو خطة التحضير المرن بالحصان، أو المواجهة المباشرة لتحرير الأوتار.',
      en: 'After clarifying the center, Black enjoys three battle-tested paths: the classic active bishop, flexible knight maneuvering, or direct piece simplification.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط مبكراً.',
        en: 'White claims the center immediately.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع الصلب بالكارو-كان.',
        en: 'The sturdy Caro-Kann preparation.',
      },
      quizHint: {
        ar: 'ادفع البيدق المجاور للوسط خطوة واحدة تمهيداً لضربة مركزية صلبة.',
        en: 'Make a solid preparatory pawn push next to the center.',
      },
    },
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبني الأبيض وجوده المركزي.',
        en: 'White plants a pawn duo in the center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'تحدٍّ مباشر لمركز الأبيض.',
        en: 'Direct challenge to White’s central pawn.',
      },
      quizHint: {
        ar: 'تحدَّ بيدق الخصم الوسطي بدفعة بيدقية مدعومة من الجناح.',
        en: 'Challenge White’s central pawn with your backed central pawn.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يحمي الأبيض بيدقه بالتطوير الطبيعي.',
        en: 'White defends the center through natural development.',
      },
    },
    {
      san: 'dxe4',
      style: 'balanced',
      explanation: {
        ar: 'يفك الأسود التوتر ويحضر لخطة القطع السلسة.',
        en: 'Black simplifies the center to unlock smooth piece play.',
      },
      quizHint: {
        ar: 'بادل بيدقك المركزي لتفتح خطوطك وتجهز لإخراج قطعك.',
        en: 'Capture White’s central pawn to simplify and activate your pieces.',
      },
    },
    {
      san: 'Nxe4',
      style: 'balanced',
      explanation: {
        ar: 'يتمركز الحصان الأبيض في قلب الرقعة.',
        en: 'White centralizes the knight with active scope.',
      },
    },
  ],
  lines: [
    {
      lineId: 'caro-kann-classical-bf5',
      title: {
        ar: 'الخط الكلاسيكي بالفيل (4... Bf5)',
        en: 'Classical Bishop Setup (4... Bf5)',
      },
      whiteSystemLabel: {
        ar: '4... Bf5 الكلاسيكية',
        en: '4... Bf5 Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'مقاومة هادئة ومجربة لعقود تضمن فيلاً نشطاً ثم تبادله بسلامة هيكلية ممتازة.',
        en: 'Decades-proven defense trading off the active bishop into a rock-solid endgame-ready structure.',
      },
      moves: [
        {
          san: 'Bf5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الكلاسيكية بالفيل: تخرج الفيل لنشاط كامل وتضغط فوراً على الحصان المركزي.',
            en: 'Classic bishop sortie: activates the bishop immediately while hitting White’s knight.',
          },
          explanation: {
            ar: 'الخط التاريخي الأشهر يهاجم الحصان بوقت مجاني.',
            en: 'The famed historical mainline attacking the knight with tempo.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لمهاجمة حصان الخصم المركزي.',
            en: 'Develop your light-squared bishop actively to hit the central knight.',
          },
        },
        {
          san: 'Ng3',
          style: 'balanced',
          explanation: {
            ar: 'يطالب الأبيض الفيل بالتحرك ويبقي الوسط مفتوحاً.',
            en: 'White questions the bishop while shifting the knight toward the kingside.',
          },
        },
        {
          san: 'Bg6',
          style: 'solid',
          explanation: {
            ar: 'يحتفظ الفيل بوتره الذهبي مراقباً وسط الرقعة.',
            en: 'The bishop stays active on a strong central diagonal.',
          },
          quizHint: {
            ar: 'اسحب الفيل المهدد خطوة واحدة للبقاء على الوتر النشط.',
            en: 'Step the attacked bishop back one square along its strong diagonal.',
          },
        },
        {
          san: 'h4',
          style: 'aggressive',
          explanation: {
            ar: 'يهدد الأبيض بحصار الفيل سريعاً.',
            en: 'White threatens to trap the bishop.',
          },
        },
        {
          san: 'h6',
          style: 'solid',
          explanation: {
            ar: 'يمنح الفيل ملاذاً آمناً ويمنع أي مفاجأة تكتيكية.',
            en: 'Creates a safe retreat square eliminating all trapping threats.',
          },
          quizHint: {
            ar: 'وفّر منفذاً آمناً لفيلك بخطوة بيدقية قصيرة في جناح الملك.',
            en: 'Create a safe retreat pocket for your bishop with a small kingside pawn move.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأبيض حصانه مستهدفاً القفز للمركز.',
            en: 'White develops actively eyeing central outposts.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'يمنع قفزات مزعجة ويدعم تطوير الحصان الثاني دون حبس الفيل.',
            en: 'Controls vital central squares and prepares smooth knight coordination.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لمنع تغلغل خصمك في الوسط.',
            en: 'Develop your queenside knight to cover key central invading squares.',
          },
        },
        {
          san: 'h5',
          style: 'aggressive',
          explanation: {
            ar: 'يكسب الأبيض مساحة ويجبر الفيل على الانسحاب.',
            en: 'White grabs kingside space, nudging the bishop back.',
          },
        },
        {
          san: 'Bh7',
          style: 'solid',
          explanation: {
            ar: 'يتراجع الفيل إلى ملاذه المحصن.',
            en: 'Tucks cleanly into its secure corner.',
          },
          quizHint: {
            ar: 'اسحب فيلك إلى الملاذ الآمن الذي فتحته له سابقاً.',
            en: 'Tuck your bishop safely into the retreat square you prepared.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يتحدى الأبيض فيل الأسود القوي.',
            en: 'White challenges Black’s prized diagonal bishop.',
          },
        },
        {
          san: 'Bxd3',
          style: 'solid',
          explanation: {
            ar: 'تبادل مريح يضعف قوة الأبيض الهجومية.',
            en: 'Comfortable exchange relieving kingside pressure.',
          },
          quizHint: {
            ar: 'بادل فيلك بفيل الخصم لتخفف حدة الضغط وتبسط الموقف.',
            en: 'Trade bishops to neutralize White’s kingside initiative.',
          },
        },
        {
          san: 'Qxd3',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالوزير.',
            en: 'White recaptures cleanly with the queen.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'بنية صخرية خالية من أي نقطة ضعف ومثالية للعب طويل النفس.',
            en: 'Rock-solid structure with zero weaknesses and smooth play ahead.',
          },
          quizHint: {
            ar: 'أكمل سلسلة بيادقك الصلبة وافتح طريق فيل جناح الملك.',
            en: 'Complete your sturdy pawn shell and open lines for your remaining bishop.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-classical-nd7',
      title: {
        ar: 'تفريعة كاربوف المرنة (4... Nd7)',
        en: 'Karpov / Smyslov Setup (4... Nd7)',
      },
      whiteSystemLabel: {
        ar: '4... Nd7 كاربوف',
        en: '4... Nd7 Karpov',
      },
      blackStyle: 'flexible',
      summary: {
        ar: 'تحضير أنيق لتبادل الخيول دون أي إضعاف لبيادق جناح الملك.',
        en: 'Smoothly trade a pair of knights without compromising the kingside pawns.',
      },
      moves: [
        {
          san: 'Nd7',
          style: 'flexible',
          branchChoiceSummary: {
            ar: 'تفريعة كاربوف: مرونة عالية تحضّر لتبادل الخيول مع الحفاظ على سلامة بيادق الملك.',
            en: 'Karpov path: ultra-solid flexibility preparing a knight swap with intact pawns.',
          },
          explanation: {
            ar: 'خيار أبطال العالم: يتحضر لإشراك الحصان الثاني بأمان تام.',
            en: 'A world-champion favorite preparing safe knight coordination.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بخطوة مرنة تمهد لدعم الحصان الآخر.',
            en: 'Develop your queenside knight flexibly to prepare backing up the second knight.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'انتشار هادئ للأبيض يراقب الوسط.',
            en: 'Natural kingside knight development.',
          },
        },
        {
          san: 'Ngf6',
          style: 'balanced',
          explanation: {
            ar: 'يتحدى حصان الأبيض المركزي بدعم الحصان الآخر.',
            en: 'Challenges White’s active knight with ready backup.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لمنافسة حصان الخصم المركزي.',
            en: 'Develop your kingside knight to challenge White’s centralized knight.',
          },
        },
        {
          san: 'Nxf6+',
          style: 'balanced',
          explanation: {
            ar: 'يبدل الأبيض الخيول بكش لتقليص التوتر.',
            en: 'White swaps knights with check.',
          },
        },
        {
          san: 'Nxf6',
          style: 'solid',
          explanation: {
            ar: 'استعادة نظيفة تحفظ سلامة بيادق الأسود تماماً.',
            en: 'Recaptures cleanly with an unblemished pawn structure.',
          },
          quizHint: {
            ar: 'استعد بالحصان الآخر لتحافظ على هيكل بيادق سليم تماماً.',
            en: 'Recapture with your other knight to keep your pawn structure spotless.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض بيدق الوسط ويحافظ على موقف رصين.',
            en: 'White reinforces the center solidly.',
          },
        },
        {
          san: 'Bg4',
          style: 'positional',
          explanation: {
            ar: 'ينشر الفيل بنشاط خارج السلسلة ليربط حصان الأبيض.',
            en: 'Activates the light-squared bishop cleanly outside the chain with a pin.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لربط حصان الخصم وزيادة نشاطك.',
            en: 'Bring your light-squared bishop out actively to pin White’s knight.',
          },
        },
        {
          san: 'h3',
          style: 'positional',
          explanation: {
            ar: 'يطالب الأبيض الفيل بتحديد قراره.',
            en: 'White questions the pinning bishop.',
          },
        },
        {
          san: 'Bh5',
          style: 'solid',
          explanation: {
            ar: 'يبقي الفيل نشطاً ومؤثراً قبل إغلاق البيدق.',
            en: 'Maintains active pressure before calmly closing the center.',
          },
          quizHint: {
            ar: 'تراجع بالفيل خطوة واحدة للحفاظ على الربط النشط.',
            en: 'Step your bishop back one square while maintaining the pin.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-classical-nf6',
      title: {
        ar: 'تفريعة تارتاكوفر-برونشتاين (4... Nf6)',
        en: 'Tartakower / Bronstein (4... Nf6)',
      },
      whiteSystemLabel: {
        ar: '4... Nf6 الديناميكية',
        en: '4... Nf6 Dynamic',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'قبول البيدق المضاعف مقابل عمود مفتوح ونشاط أسرع بكثير للقطع والتبييت.',
        en: 'Accept doubled pawns in return for rapid castling, an open file, and lively piece play.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'تفريعة تارتاكوفر: تبادل مباشر يمنح الأسود سرعة انتشار فائقة وعموداً مفتوحاً للرخ.',
            en: 'Tartakower choice: direct trade giving rapid development and an open central file.',
          },
          explanation: {
            ar: 'تحدٍّ مباشر للحصان المركزي يسرّع انتشار جناح الملك.',
            en: 'Challenges the central knight directly to accelerate development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لمنافسة حصان الخصم المركزي فوراً.',
            en: 'Develop your kingside knight immediately to challenge White’s center knight.',
          },
        },
        {
          san: 'Nxf6+',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأبيض لإرباك هيكل الأسود قليلاً.',
            en: 'White exchanges hoping to leave slight structural flaws.',
          },
        },
        {
          san: 'exf6',
          style: 'balanced',
          explanation: {
            ar: 'خطة تارتاكوفر: يفتح عمود الملك للرخ ويطلق الفيل الأسود بحرية تامة.',
            en: 'The Tartakower recapture: opens the central file and frees the dark-squared bishop.',
          },
          quizHint: {
            ar: 'استعد ببيدق الوسط لتفتح العمود أمام رخك وتُطلق فيلك.',
            en: 'Recapture toward the center to open a file for your rook and free your bishop.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يبني الأبيض جداراً دفاعياً هادئاً.',
            en: 'White fortifies the center patiently.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'مربع مثالي للفيل يراقب الجناحين ويهيئ للتبييت السريع.',
            en: 'An ideal diagonal controlling both flanks and preparing fast castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك إلى وتر هجومي نشط تمهيداً للتبييت.',
            en: 'Develop your dark-squared bishop onto an active diagonal toward castling.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يقابل الأبيض بالفيل النشيط.',
            en: 'White develops the bishop harmoniously.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه متقدماً في الانتشار.',
            en: 'Black safeguards the king ahead in development.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'Qc2',
          style: 'aggressive',
          explanation: {
            ar: 'يضغط الأبيض على جناح الملك في بطارية مبكرة.',
            en: 'White builds an early battery targeting the kingside.',
          },
        },
        {
          san: 'Re8+',
          style: 'aggressive',
          explanation: {
            ar: 'كش نشط يستثمر العمود المفتوح ويكسب وقتاً مهماً ضد ملك الأبيض.',
            en: 'Energetic check seizing the open file with tempo against White’s uncastled king.',
          },
          quizHint: {
            ar: 'استغل العمود المفتوح وأشرك رخك بكش مزعج لملك الخصم.',
            en: 'Seize the open central file with your rook delivering check.',
          },
        },
      ],
    },
  ],
});

export const CARO_KANN_EXCHANGE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'caro-kann-exchange',
  eco: 'B13',
  title: {
    ar: 'الكارو-كان — تفريعة التبادل وبانوف (3. exd5)',
    en: 'Caro-Kann — Exchange & Panov (3. exd5)',
  },
  subtitle: {
    ar: '1. e4 c6 2. d4 d5 3. exd5 cxd5 — توازن صلب بالأسود',
    en: '1. e4 c6 2. d4 d5 3. exd5 cxd5 — Clean Black Equality',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة التبادل للكارو-كان!',
      en: 'Welcome to the Exchange Caro-Kann for Black!',
    },
    coreIdea: {
      ar: 'في هذا الهيكل المفتوح المتوازن، تملك خطة واضحة: تطوير سهل لكلا الفيلين وضغط مستمر على جناح الوزير أو بيدق الأبيض المعزول.',
      en: 'In this open structure, Black enjoys effortless development for both bishops and clear positional targets on the queenside or against an isolated pawn.',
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
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'دفاع الكارو-كان المتماسك.',
        en: 'The solid Caro-Kann Defense.',
      },
      quizHint: {
        ar: 'ادفع البيدق المجاور للوسط خطوة واحدة تمهيداً لضربة مركزية صلبة.',
        en: 'Make a solid preparatory pawn push next to the center.',
      },
    },
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبني الأبيض وسطه الكامل.',
        en: 'White plants two central pawns.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يواجه الأسود الوسط فوراً.',
        en: 'Black confronts the center directly.',
      },
      quizHint: {
        ar: 'تحدَّ بيدق الخصم الوسطي بدفعة بيدقية مدعومة من الجناح.',
        en: 'Challenge White’s central pawn with your backed central pawn.',
      },
    },
    {
      san: 'exd5',
      style: 'solid',
      explanation: {
        ar: 'تفريعة التبادل: يوضح الأبيض شكل الهيكل البيدقي مبكراً.',
        en: 'The Exchange Variation: clarifies the pawn structure immediately.',
      },
    },
    {
      san: 'cxd5',
      style: 'solid',
      explanation: {
        ar: 'استعادة نظيفة تفتح عموداً نشطاً وتطلق فيل جناح الوزير بحرية.',
        en: 'Clean recapture creating a semi-open file and easy bishop development.',
      },
      quizHint: {
        ar: 'استعد البيدق ببيدق الجناح لتفتح عموداً نشطاً لرخك.',
        en: 'Recapture with your wing pawn to open a semi-open file.',
      },
    },
  ],
  lines: [
    {
      lineId: 'caro-kann-exchange-bd3',
      title: {
        ar: 'التبادل الكلاسيكي — ضد 4. Bd3',
        en: 'Classical Exchange — vs. 4. Bd3',
      },
      whiteSystemLabel: {
        ar: '4. Bd3 التبادل',
        en: '4. Bd3 Exchange',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تطوير الفيل قبل إغلاق البيدق ثم التحدي النشط لوزير الأبيض على الجناح.',
        en: 'Develop the light-squared bishop actively before closing the chain, keeping full solidity.',
      },
      moves: [
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يوجه الأبيض فيله نحو جناح الملك مانعاً انتشار الفيل المقابل بسهولة.',
            en: 'White points the bishop kingside, watching the key diagonal.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يهاجم الحصان بيدق الوسط مباشرة بوقت مجاني.',
            en: 'Develops actively while attacking White’s central pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على بيدق خصمك المركزي.',
            en: 'Develop your queenside knight to put immediate pressure on the center.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض وسطه بصلابة.',
            en: 'White reinforces the central pawn solidly.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود تطوير الخيول نحو القلب.',
            en: 'Smooth development toward the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Bf4',
          style: 'positional',
          explanation: {
            ar: 'يسيطر الأبيض على الوتر المقابل.',
            en: 'White claims control over the opposing diagonal.',
          },
        },
        {
          san: 'Bg4',
          style: 'aggressive',
          explanation: {
            ar: 'ينشر الأسود فيله الفاتح خارج السلسلة بمضايقة سريعة للوزير.',
            en: 'Brings the light-squared bishop out actively, eyeing the queen.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير بنشاط لمضايقة وزير الخصم أو قطع جناح الملك.',
            en: 'Activate your light-squared bishop aggressively outside the chain.',
          },
        },
        {
          san: 'Qb3',
          style: 'aggressive',
          explanation: {
            ar: 'يستغل الأبيض خروج الفيل ليضغط على الجناح.',
            en: 'White shifts the queen to target the queenside.',
          },
        },
        {
          san: 'Qd7',
          style: 'solid',
          explanation: {
            ar: 'حماية مريحة تحافظ على التناسق وتمهد لإكمال الانتشار.',
            en: 'Neat defense safeguarding the pawn while connecting the back rank.',
          },
          quizHint: {
            ar: 'احمِ بيدق جناح الوزير بخطوة هادئة للوزير تربط الرخين.',
            en: 'Protect your queenside pawn cleanly with your queen to connect your pieces.',
          },
        },
        {
          san: 'Nd2',
          style: 'solid',
          explanation: {
            ar: 'يطور الأبيض الحصان الثاني بسلاسة.',
            en: 'White finishes minor-piece development.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الهيكل ويحضر لإخراج فيل جناح الملك والتبييت.',
            en: 'Solidifies the position and readies dark-squared bishop development.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير وافتح لفيل جناح الملك.',
            en: 'Reinforce your structure with a pawn move to free your remaining bishop.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-exchange-panov',
      title: {
        ar: 'هجوم بانوف (4. c4) — الضغط على البيدق المعزول',
        en: 'Panov Attack (4. c4) — Active Counterplay',
      },
      whiteSystemLabel: {
        ar: '4. c4 هجوم بانوف',
        en: '4. c4 Panov Attack',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'تثبيت الحصان المركزي واستغلال البيدق المعزول بضغط متناغم من كل القطع.',
        en: 'Target White’s isolated central pawn with active piece pressure and timely pin play.',
      },
      moves: [
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'هجوم بانوف! يهاجم الأبيض الوسط ويدفع نحو مواقف مفتوحة وديناميكية.',
            en: 'The Panov Attack! Opens dynamic battles around an isolated central pawn.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يدافع الأسود عن وسطه بتطوير طبيعي ومثالي.',
            en: 'Guards the center naturally while accelerating development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لحماية وسطك والضغط على خصمك.',
            en: 'Develop your kingside knight to support your center.',
          },
        },
        {
          san: 'Nc3',
          style: 'aggressive',
          explanation: {
            ar: 'يزيد الأبيض الضغط على بيدق الأسود المركزي.',
            en: 'White piles pressure onto Black’s central pawn.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يدعم البيدق المركزي ويفتح للفيل الأسود.',
            en: 'Solidifies the central pawn and frees the dark-squared bishop.',
          },
          quizHint: {
            ar: 'دعّم بيدقك المركزي بخطوة بيدقية هادئة تفتح لفيلك.',
            en: 'Back up your central pawn solidly and free your bishop.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأبيض انتشاره الكلاسيكي.',
            en: 'White continues classical central development.',
          },
        },
        {
          san: 'Bb4',
          style: 'positional',
          explanation: {
            ar: 'يربط الحصان الأبيض ويحضّر للتبييت السريع.',
            en: 'Pins White’s queenside knight and prepares early castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك لربط حصان الخصم والاستعداد للتبييت.',
            en: 'Develop your dark-squared bishop actively to pin White’s knight.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يحدد الأبيض الهيكل مع بقاء بيدق وسط معزول.',
            en: 'White clarifies the structure, leaving an isolated queen pawn.',
          },
        },
        {
          san: 'Nxd5',
          style: 'positional',
          explanation: {
            ar: 'يقفز الحصان إلى موقع حصار مثالي مهاجماً الحصان المربوط.',
            en: 'Superb blockading recapture pressing the pinned knight immediately.',
          },
          quizHint: {
            ar: 'استعد البيدق بالحصان لتضاعف الضغط على حصان الخصم المربوط.',
            en: 'Recapture actively with your knight to pressure the pinned knight.',
          },
        },
        {
          san: 'Qc2',
          style: 'balanced',
          explanation: {
            ar: 'يدافع الأبيض عن الحصان ويمنع إضعاف البيادق.',
            en: 'White defends the pinned knight cleanly.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان الثاني مهاجماً بيدق الوسط المعزول.',
            en: 'Brings out the second knight attacking White’s central pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على بيدق الخصم الوسطي.',
            en: 'Develop your queenside knight to target White’s central pawn.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-exchange-nf3',
      title: {
        ar: 'التبادل الهادئ — ضد 4. Nf3',
        en: 'Quiet Exchange — vs. 4. Nf3',
      },
      whiteSystemLabel: {
        ar: '4. Nf3 البناء الهادئ',
        en: '4. Nf3 Calm Setup',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'خطة تطوير كلاسيكية سلسة تمنح الأسود فيلين نشطين وتنسيقاً خالياً من المشاكل.',
        en: 'Effortless classical coordination granting both bishops active diagonals.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'انتشار هادئ يحضر للتبييت القصير.',
            en: 'Calm knight development heading for castling.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'ضغط فوري على وسط الأبيض.',
            en: 'Develops naturally while eyeing the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للضغط على قلب الرقعة.',
            en: 'Develop your queenside knight actively toward the center.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء.',
            en: 'White reinforces the central pawn solidly.',
          },
        },
        {
          san: 'Bg4',
          style: 'positional',
          explanation: {
            ar: 'يخرج الفيل خارج السلسلة لربط الحصان الأبيض.',
            en: 'Activates the light-squared bishop cleanly outside the chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لربط حصان الخصم وإشغال وتر نشط.',
            en: 'Develop your light-squared bishop actively to pin White’s knight.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يفك الأبيض الربط ويستعد للتبييت.',
            en: 'White calmly breaks the pin.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الأسود وسطه ويهيئ لفيل جناح الملك.',
            en: 'Secures the center and prepares kingside castling.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير تمهيداً لإخراج الفيل الثاني.',
            en: 'Solidify your center with a quiet pawn step to free your other bishop.',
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
          style: 'positional',
          explanation: {
            ar: 'يضع الفيل على وتر هجومي ممتاز.',
            en: 'Places the dark-squared bishop on its most active diagonal.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك نحو وتر نشط باتجاه جناح ملك الخصم.',
            en: 'Develop your dark-squared bishop to an active attacking diagonal.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'يتجه الأبيض لإكمال التطوير.',
            en: 'White finishes minor-piece development.',
          },
        },
        {
          san: 'Qc7',
          style: 'positional',
          explanation: {
            ar: 'يكمل بطارية قوية ويهيئ لتبييت مريح وحرية كاملة.',
            en: 'Forms a pleasant battery preparing castling and balanced middlegame play.',
          },
          quizHint: {
            ar: 'شكّل بطارية متناغمة مع فيلك بنقلة وزير هادئة ونشطة.',
            en: 'Build a smooth battery with your bishop via an active queen step.',
          },
        },
      ],
    },
  ],
});

export const CARO_KANN_TWO_KNIGHTS_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'caro-kann-two-knights',
  eco: 'B11',
  title: {
    ar: 'الكارو-كان — هجوم الحصانين (2. Nc3 / 3. Nf3)',
    en: 'Caro-Kann — Two Knights Attack (2. Nc3 / 3. Nf3)',
  },
  subtitle: {
    ar: '1. e4 c6 2. Nc3 d5 3. Nf3 — ردود دقيقة بالأسود',
    en: '1. e4 c6 2. Nc3 d5 3. Nf3 — Precise Black Answers',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة هجوم الحصانين للكارو-كان!',
      en: 'Welcome to meeting the Two Knights Caro-Kann!',
    },
    coreIdea: {
      ar: 'يهدف الأبيض لإخراج الحصانين سريعاً وتفادي خطوط الوسط التقليدية، ونرد بمرونة عبر الربط النشط أو تثبيت الوسط أو تبادل واضح ومريح.',
      en: 'White delays the queen pawn to develop both knights swiftly; Black meets it solidly with an active pin, a bold central knight leap, or crisp simplification.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يبدأ الأبيض بالسيطرة على الوسط.',
        en: 'White takes central space.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'دفاع الكارو-كان الصلب.',
        en: 'The solid Caro-Kann Defense.',
      },
      quizHint: {
        ar: 'ادفع البيدق المجاور للوسط خطوة واحدة تمهيداً لضربة مركزية صلبة.',
        en: 'Make a solid preparatory pawn push next to the center.',
      },
    },
    {
      san: 'Nc3',
      style: 'flexible',
      explanation: {
        ar: 'يطور الأبيض حصانه مبكراً محضراً لنظام الحصانين.',
        en: 'White develops the knight early heading for the Two Knights setup.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'ضربة وسطية كلاسيكية تتحقق فوراً.',
        en: 'Classic immediate central challenge.',
      },
      quizHint: {
        ar: 'تحدَّ بيدق الخصم الوسطي بدفعة بيدقية مدعومة من الجناح.',
        en: 'Challenge White’s central pawn with your backed central pawn.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'يكتمل نظام الحصانين، ضاغطاً على الوسط مع مرونة كاملة.',
        en: 'Completes the Two Knights setup, keeping tension alive.',
      },
    },
  ],
  lines: [
    {
      lineId: 'caro-kann-two-knights-bg4',
      title: {
        ar: 'الرد بالربط الكلاسيكي (3... Bg4)',
        en: 'Classic Pin Reply (3... Bg4)',
      },
      whiteSystemLabel: {
        ar: '3... Bg4 الرئيسية',
        en: '3... Bg4 Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'ربط الحصان والتنازل الطوعي عن الفيل مقابل بنية بيدقية صلبة للغاية كالصخر.',
        en: 'Pin the knight and happily trade bishop for knight to achieve a rock-solid pawn fortress.',
      },
      moves: [
        {
          san: 'Bg4',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخط الرئيسي بالربط: يخرج الفيل فوراً ويخلق مواقف صلبة ومضمونة تماماً.',
            en: 'Mainline pin: frees the light-squared bishop immediately into a dependable solid shell.',
          },
          explanation: {
            ar: 'الرد الأشهر والأمتن على هجوم الحصانين.',
            en: 'The most principled and dependable reply to the Two Knights.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لربط حصان خصمك النشيط.',
            en: 'Develop your light-squared bishop to pin White’s kingside knight.',
          },
        },
        {
          san: 'h3',
          style: 'aggressive',
          explanation: {
            ar: 'يجبر الأبيض الفيل على الإفصاح عن نيته.',
            en: 'White forces an immediate decision from the bishop.',
          },
        },
        {
          san: 'Bxf3',
          style: 'solid',
          explanation: {
            ar: 'تبادل مبرر يحفظ موقع الفيل خارج البيادق ويضعف الضغط الأبيض.',
            en: 'Clean exchange avoiding retreats and removing White’s central defender.',
          },
          quizHint: {
            ar: 'بادل فيلك المهدد بحصان الخصم لإبعاد الضغط عن وسطك.',
            en: 'Trade your challenged bishop for White’s knight to simplify comfortably.',
          },
        },
        {
          san: 'Qxf3',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأبيض بالوزير لتفعيل الجناحين.',
            en: 'White recaptures actively with the queen.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يحكم الأسود وسطه تماماً ويجهز لإخراج الفيل الثاني.',
            en: 'Creates an ironclad central pawn chain.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير تمهيداً لإخراج فيل جناح الملك.',
            en: 'Solidify your central pawn structure and free your dark-squared bishop.',
          },
        },
        {
          san: 'd3',
          style: 'positional',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء.',
            en: 'White guards the center calmly.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي ومثالي للحصان.',
            en: 'Smooth knight development toward central squares.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Bd2',
          style: 'solid',
          explanation: {
            ar: 'يجهّز الأبيض للتبييت الطويل في كثير من الأحيان.',
            en: 'White prepares queenside castling ideas.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'تطوير متناسق يدعم الحصان الأول ويبقي الوسط مغلقاً.',
            en: 'Harmonious development backing up the kingside knight.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بخطوة صلبة تربط خيولك.',
            en: 'Develop your queenside knight to connect with your kingside knight.',
          },
        },
        {
          san: 'g4',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض التمدد في جناح الملك.',
            en: 'White tests Black with a kingside pawn advance.',
          },
        },
        {
          san: 'h6',
          style: 'solid',
          explanation: {
            ar: 'يوقف الاندفاع ويجهز لانتشار الفيل والضغط المضاد.',
            en: 'Slows down White’s flank expansion cleanly.',
          },
          quizHint: {
            ar: 'اكبح تقدم بيادق جناح الملك بخطوة وقائية صغيرة.',
            en: 'Slow down White’s flank pawn push with a careful wing pawn step.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-two-knights-nf6',
      title: {
        ar: 'الضغط النشط بالحصان (3... Nf6)',
        en: 'Active Knight Counter (3... Nf6)',
      },
      whiteSystemLabel: {
        ar: '3... Nf6 النشطة',
        en: '3... Nf6 Active',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'زرع الحصان في عمق الوسط وإرباك تنسيق الأبيض بمناورة الوزير الجانبية.',
        en: 'Plant the knight forward and disrupt White’s coordination with an active queen sortie.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'خيار ديناميكي بالحصان: يرفض تبادل الفيلة مبكراً ويقاتل مباشرة في وسط الرقعة.',
            en: 'Dynamic knight option: keeps the bishop pair and battles directly in the center.',
          },
          explanation: {
            ar: 'رد حيوي يضغط على بيدق وسط الأبيض فوراً.',
            en: 'Lively counterattack hitting White’s central pawn immediately.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
            en: 'Develop your kingside knight actively to pressure White’s center.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يندفع الأبيض لكسب المساحة وطرد الحصان.',
            en: 'White advances to chase the knight away.',
          },
        },
        {
          san: 'Ne4',
          style: 'tactical',
          explanation: {
            ar: 'قفزة شجاعة تتوسط الرقعة وتمنع الأبيض من الانتشار المريح.',
            en: 'A bold outpost leap preventing comfortable development for White.',
          },
          quizHint: {
            ar: 'اقفز بالحصان المهدد للأمام نحو مربع مركزي مزعج.',
            en: 'Jump your attacked knight forward into an irritating central square.',
          },
        },
        {
          san: 'Ne2',
          style: 'positional',
          explanation: {
            ar: 'ينسحب الحصان الأبيض لمطاردة نظيره بالبيدق.',
            en: 'White reroutes the knight to kick Black’s outpost away.',
          },
        },
        {
          san: 'Qb6',
          style: 'aggressive',
          explanation: {
            ar: 'تهديد مباشر على نقطة الضعف يجبر الأبيض على رد دفاعي.',
            en: 'Immediate attack against White’s vulnerable flank pawn forces concessions.',
          },
          quizHint: {
            ar: 'هاجم نقطة ضعف خصمك في جناح الملك بنقلة وزير نشطة.',
            en: 'Target White’s fragile kingside pawn with an active queen sortie.',
          },
        },
        {
          san: 'd4',
          style: 'solid',
          explanation: {
            ar: 'يغلق الأبيض الوتر المزعج ويحمي النقطة الضعيفة.',
            en: 'White shuts the diagonal to defend the weak point.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الأسود حصانه المركزي ويمهّد لكسر السلسلة.',
            en: 'Supports the center and prepares to undermine White’s base.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية صلبة تمهّد لضربة جناح الوزير.',
            en: 'Reinforce your center calmly before launching a wing strike.',
          },
        },
        {
          san: 'Ng3',
          style: 'balanced',
          explanation: {
            ar: 'يتحدى الأبيض الحصان المتمركز أخيراً.',
            en: 'White finally challenges the central knight.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة وسطية قوية تحرر جناح الوزير وتشتت دفاع الأبيض.',
            en: 'A forceful break dismantling the base of White’s pawn chain.',
          },
          quizHint: {
            ar: 'اضرب قاعدة سلسلة بيادق الخصم بدفعة بيدقية في جناح الوزير.',
            en: 'Attack the base of White’s pawn chain with a queenside pawn push.',
          },
        },
        {
          san: 'Bd3',
          style: 'aggressive',
          explanation: {
            ar: 'يكثف الأبيض الضغط على الحصان والوسط.',
            en: 'White intensifies pressure on the central outpost.',
          },
        },
        {
          san: 'Nxg3',
          style: 'balanced',
          explanation: {
            ar: 'تبادل منضبط يفسد تنسيق بيادق الأبيض ويحافظ على وضعية ممتعة.',
            en: 'Clean exchange damaging White’s kingside flow with active play.',
          },
          quizHint: {
            ar: 'بادل حصانك المتقدم بحصان الخصم القريب قبل أن تخسر وقتاً.',
            en: 'Swap your advanced knight off for White’s opposing knight cleanly.',
          },
        },
      ],
    },
    {
      lineId: 'caro-kann-two-knights-dxe4',
      title: {
        ar: 'المبادلة المباشرة (3... dxe4)',
        en: 'Direct Simplification (3... dxe4)',
      },
      whiteSystemLabel: {
        ar: '3... dxe4 المبسّطة',
        en: '3... dxe4 Simplified',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'دخول نسخة مخففة من خط تارتاكوفر تضمن تبييتاً سريعاً وسيطرة على العمود المفتوح.',
        en: 'Enter a streamlined Tartakower-style position featuring rapid castling and open-file play.',
      },
      moves: [
        {
          san: 'dxe4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'تبادل مبسط: ينتقل فوراً إلى مواقف سريعة الانتشار مع عمود رخ مفتوح.',
            en: 'Direct trade: jumps straight into rapid castling and open central rook play.',
          },
          explanation: {
            ar: 'يزيل التوتر المركزي فوراً ويبسط الخطة.',
            en: 'Clarifies the center right away for straightforward play.',
          },
          quizHint: {
            ar: 'بادل بيدقك المركزي لتبسيط الموقف وتجهيز خطوط قطعك.',
            en: 'Capture White’s central pawn to simplify and open lines.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالحصان نحو قلب الرقعة.',
            en: 'White centralizes the knight cleanly.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يتحدى الأسود الحصان المركزي فوراً.',
            en: 'Immediately challenges the centralized knight.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لمنافسة حصان الخصم المركزي.',
            en: 'Develop your kingside knight to confront White’s knight.',
          },
        },
        {
          san: 'Nxf6+',
          style: 'balanced',
          explanation: {
            ar: 'يختار الأبيض إتاحة عمود مفتوح مقابل بيدق مضاعف.',
            en: 'White trades hoping to target the doubled pawns.',
          },
        },
        {
          san: 'exf6',
          style: 'balanced',
          explanation: {
            ar: 'نفس الفكرة المحبوبة: إطلاق الفيل الأسود وفتح عمود الرخ.',
            en: 'Frees the dark-squared bishop and opens the central file for the rook.',
          },
          quizHint: {
            ar: 'استعد ببيدق الوسط لتفتح العمود أمام رخك وتُطلق فيلك.',
            en: 'Recapture toward the center to open a file and free your bishop.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يضع الأبيض فيله على وتر نشط نحو جناح الملك.',
            en: 'White points the bishop actively toward the kingside.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'مربع ذهبي للفيل الأسود يدافع عن الوسط ويحضر للتبييت.',
            en: 'Golden diagonal defending central squares and readying castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك إلى وتر نشط تمهيداً للتبييت القصير.',
            en: 'Develop your dark-squared bishop onto an active diagonal toward castling.',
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
            ar: 'يبيّت الأسود بسلاسة متعادلاً في النشاط.',
            en: 'Black castles cleanly matching White’s king safety.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكتمل سلامته.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يسارع الأبيض لاحتلال الوسط قبل أن يفرض الأسود سيطرته.',
            en: 'White stakes a claim in the center.',
          },
        },
        {
          san: 'Re8',
          style: 'positional',
          explanation: {
            ar: 'يتولى الرخ السيطرة على العمود المفتوح بكل هدوء وقوة.',
            en: 'Seizes the open central file effortlessly for strong middlegame play.',
          },
          quizHint: {
            ar: 'ضع رخك على العمود المفتوح لتزيد من سيطرتك الاستراتيجية.',
            en: 'Place your rook on the open central file to take long-term initiative.',
          },
        },
      ],
    },
  ],
});

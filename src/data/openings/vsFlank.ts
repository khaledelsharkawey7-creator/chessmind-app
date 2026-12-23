import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const VS_ENGLISH_REVERSED_SICILIAN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'vs-english-reversed-sicilian',
  eco: 'A20 / A28',
  title: {
    ar: 'ضد الإنجليزي — صقلي معكوس بالأسود (1. c4 e5)',
    en: 'vs. English — Reversed Sicilian Setup (1. c4 e5)',
  },
  subtitle: {
    ar: '1. c4 e5 — خطط بالأسود',
    en: '1. c4 e5 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة الافتتاح الإنجليزي بالرد (1... e5) بالأسود!',
      en: 'Welcome to countering the English Opening with 1... e5!',
    },
    coreIdea: {
      ar: 'الرد المباشر بالسيطرة على الوسط ومنح الأبيض شعوراً مماثلاً للصقلي لكن مع نشر حر وسريع لكل قطع الأسود.',
      en: 'Claim central space immediately on move one, meeting White’s flank play with energetic piece harmony and timely central breaks.',
    },
  },
  trunkMoves: [
    {
      san: 'c4',
      style: 'flexible',
      explanation: {
        ar: 'يبدأ الأبيض بالافتتاح الإنجليزي ليتحكم في الوسط من الجناح.',
        en: 'White opens on the flank, contesting central dark squares indirectly.',
      },
    },
    {
      san: 'e5',
      style: 'aggressive',
      explanation: {
        ar: 'أكثر رد ديناميكي وطموح: يحتل الأسود وسط الرقعة ويفتح لقطعه فوراً.',
        en: 'The boldest reply: stakes an instant central claim and opens both queen and bishop.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتسيطر على الوسط وتفتح خطوطك فوراً.',
        en: 'Push your king pawn two squares to seize central space immediately.',
      },
    },
  ],
  lines: [
    {
      lineId: 'vs-english-rev-sicilian-four-knights',
      title: {
        ar: 'الفرسان الأربعة (2. Nc3 Nf6 3. Nf3 Nc6)',
        en: 'Four Knights Clash (2. Nc3 Nf6)',
      },
      whiteSystemLabel: {
        ar: '2. Nc3 الرئيسي',
        en: '2. Nc3 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'تطوير كلاسيكي نظيف يرد على طموح الأبيض في الوسط بضغط مضاد سريع بالفيل.',
        en: 'Smooth classical development answering White’s flank setup with crisp active bishop play.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التطوير الرئيسي: يعزز الأبيض سيطرته على قلب الرقعة.',
            en: 'Mainline setup increasing white pressure across the central squares.',
          },
          explanation: {
            ar: 'يضغط الأبيض على الوسط ويهيئ لخطة الفيانتشيتو.',
            en: 'White clamps down on central light squares.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط يحرس قلب الرقعة.',
            en: 'Natural knight development contesting the middle.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتنافس على وسط الرقعة.',
            en: 'Develop your kingside knight smoothly toward the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يهاجم الأبيض بيدق ملك الأسود.',
            en: 'White pokes your king pawn immediately.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يحمي البيدق بسلاسة ويدخل معركة الفرسان الأربعة المتوازنة.',
            en: 'Protects the pawn effortlessly with harmonious coordination.',
          },
          quizHint: {
            ar: 'دافع عن بيدق وسطك بتطوير حصان جناح الوزير.',
            en: 'Defend your center pawn by bringing out your queenside knight.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يمهد الأبيض للفيانتشيتو.',
            en: 'White prepares to fianchetto the bishop.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'ينفجر الأسود في الوسط فوراً قبل اكتمال تجهيز الأبيض.',
            en: 'Timely central explosion breaking open the board before White castles.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض فوراً بدفع بيدق الوزير خطوتين.',
            en: 'Break open the center immediately with your queen pawn.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأبيض العمود الوسطي.',
            en: 'White exchanges pawns opening the center.',
          },
        },
        {
          san: 'Nxd5',
          style: 'balanced',
          explanation: {
            ar: 'يسيطر الأسود بحصان رائع في منتصف الرقعة وموقف حيوي للغاية.',
            en: 'Centralizes the knight superbly with effortless piece activity.',
          },
          quizHint: {
            ar: 'استعد بيدق الوسط بحصانك النشيط لتسيطر على منتصف الرقعة.',
            en: 'Recapture in the center using your developed knight.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأبيض الفيانتشيتو ويهاجم الحصان المتمركز.',
            en: 'White completes the fianchetto pressing your central knight.',
          },
        },
        {
          san: 'Nb6',
          style: 'solid',
          explanation: {
            ar: 'تراجع مرن يحمي الحصان ويترك للأسود تطويراً سلساً ونشطاً.',
            en: 'Smooth retreat preserving harmony while sidestepping diagonal tactics.',
          },
          quizHint: {
            ar: 'اسحب حصانك المهاجَم إلى مربع آمن في جناح الوزير لتحافظ على نشاطك.',
            en: 'Retreat your challenged knight safely toward the queenside to keep active play.',
          },
        },
      ],
    },
    {
      lineId: 'vs-english-rev-sicilian-bb4',
      title: {
        ar: 'مواجهة الفيانتشيتو المباشر (2. g3)',
        en: 'Vs. Direct Fianchetto (2. g3)',
      },
      whiteSystemLabel: {
        ar: '2. g3',
        en: '2. g3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'بناء صلب ومزعج يكسر فاعلية فيل الوتر الطويل للأبيض ويحقق مساواة فورية.',
        en: 'Steady response neutralizing White’s early fianchetto bishop and claiming smooth equality.',
      },
      moves: [
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الفيانتشيتو المباشر: يتجه الأبيض نحو الوتر الطويل مبكراً.',
            en: 'Early fianchetto eyeing the long light-squared diagonal immediately.',
          },
          explanation: {
            ar: 'يهيئ الأبيض لفيانتشيتو سريع.',
            en: 'White gets ready to launch the bishop onto the long diagonal.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان بانتشار مرن وواضح.',
            en: 'Natural active development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الوسط بمرونة.',
            en: 'Develop your kingside knight smoothly toward the center.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضع الأبيض الفيل على الوتر الطويل.',
            en: 'White completes the kingside fianchetto.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يجهز الأسود لدفعة وسطية متينة تقلص تأثير الفيل العملاق.',
            en: 'Solid plan preparing a central pawn strike to blunt White’s bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتعدّ لضربة وسطية متزنة.',
            en: 'Make a quiet queenside pawn push preparing a central break.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يهاجم الأبيض بيدق الملك.',
            en: 'White pressures your center pawn.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يرد الأسود بمساحة وهجوم مباشر على حصان الأبيض.',
            en: 'Pounces forward, chasing the knight and grabbing proud space.',
          },
          quizHint: {
            ar: 'ادفع بيدقك الوسطي المهاجَم للأمام لتطرد حصان الأبيض وتكسب المساحة.',
            en: 'March your attacked king pawn forward to kick White’s knight and claim space.',
          },
        },
        {
          san: 'Nd4',
          style: 'balanced',
          explanation: {
            ar: 'يقفز الحصان نحو قلب الرقعة.',
            en: 'White leaps into the center.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يستولي الأسود على كامل وسط الرقعة بتطور مبهر.',
            en: 'Commands the entire center with easy, active piece play.',
          },
          quizHint: {
            ar: 'ثبّت وسط الرقعة بالكامل بدفع بيدق الوزير خطوتين.',
            en: 'Push your queen pawn two squares to seize broad central control.',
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
          san: 'Bc5',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الحصان المتقدم مباشرة بتطوير رائع للفيل.',
            en: 'Attacks White’s central knight immediately with brisk bishop development.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على وتر هجومي يطارد حصان الأبيض المركزي.',
            en: 'Develop your dark-squared bishop onto an active diagonal attacking White’s knight.',
          },
        },
      ],
    },
    {
      lineId: 'vs-english-rev-sicilian-nf3',
      title: {
        ar: 'مواجهة (2. Nf3) المتماثلة',
        en: 'Vs. (2. Nf3) Development',
      },
      whiteSystemLabel: {
        ar: '2. Nf3',
        en: '2. Nf3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'دفاع نشط وسلس يحمي بيدق الملك بتطوير طبيعي ويستعد للتبييت والضغط على الوسط.',
        en: 'Clean development protecting the king pawn naturally while preparing energetic bishop play.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'ضغط مبكر بالحصان على بيدق ملكك لإجبارك على الدفاع.',
            en: 'Early knight probe testing how you defend your king pawn.',
          },
          explanation: {
            ar: 'يهاجم الأبيض بيدق الأسود الوسطي مبكراً.',
            en: 'White attacks your king pawn immediately.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'حماية طبيعية تحفظ كامل خيارات الانتشار.',
            en: 'Natural defense keeping every strategic plan open.',
          },
          quizHint: {
            ar: 'دافع عن بيدق ملكك بتطوير حصان جناح الوزير.',
            en: 'Guard your king pawn by developing your queenside knight.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يتحدى الأبيض الوسط بسرعة.',
            en: 'White lashes out centrally early.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الوسط ليحصل الأسود على انتشار حر وسريع.',
            en: 'Opens lines cleanly for effortless development.',
          },
          quizHint: {
            ar: 'التقط بيدق الوزير الأبيض لتخفف الضغط وتبسط الوسط.',
            en: 'Capture White’s challenging center pawn cleanly.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالحصان.',
            en: 'White recaptures with the knight.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يزيد الضغط على الوسط.',
            en: 'Brisk kingside development fighting for central control.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الوسط لتهيئ التبييت.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يعزز الأبيض وسطه.',
            en: 'White bolsters central control.',
          },
        },
        {
          san: 'Bb4',
          style: 'aggressive',
          explanation: {
            ar: 'تثبيت رائع يشل حصان الأبيض ويهيئ للتبييت بموقف مريح للغاية.',
            en: 'Dynamic pin rattling White’s center and clearing safe castling.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم لتثبت حصان جناح الوزير وتجهز التبييت.',
            en: 'Develop your dark-squared bishop actively to pin White’s knight and prepare castling.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يمهد الأبيض للفيانتشيتو الفعّال على الوتر الطويل وتأمين الملك.',
            en: 'White prepares a kingside fianchetto and safe castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه مبكراً بوضعية نشطة وسلسة.',
            en: 'Tucks the king safely away in complete harmony.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكتمل تعبئة جناح الملك.',
            en: 'Castle kingside safely to complete smooth development.',
          },
        },
      ],
    },
  ],
});

export const VS_ENGLISH_RETI_SYMMETRICAL_D5_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'vs-english-reti-symmetrical-d5',
  eco: 'A30 / A06',
  title: {
    ar: 'ضد الإنجليزي وريتي — المتماثل و d5 الصلب',
    en: 'vs. English & Réti — Symmetrical & Solid d5',
  },
  subtitle: {
    ar: '1. c4 c5 أو 1. Nf3 d5 — خطط بالأسود',
    en: '1. c4 c5 / 1. Nf3 d5 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الصلب ضد الافتتاح الإنجليزي وريتي!',
      en: 'Welcome to the sturdy Symmetrical & d5 shields vs. English & Réti!',
    },
    coreIdea: {
      ar: 'الرد بالتماثل المرن ضد الإنجليزي لقطع أحلام الأبيض في المساحة، وببناء بيدقي صلب ضد ريتي يبقي كل خطوطك متوازنة ونشطة.',
      en: 'Meet the English symmetrically to choke off flank pressure, and answer Réti calmly with a sturdy center that lets both bishops thrive.',
    },
  },
  // Two distinct White first moves (1. c4 and 1. Nf3) -> no shared trunkMoves
  lines: [
    {
      lineId: 'vs-english-symmetrical-mainline',
      title: {
        ar: 'الدفاع المتماثل ضد الإنجليزي (1. c4 c5)',
        en: 'Symmetrical Defense vs. English (1. c4 c5)',
      },
      whiteSystemLabel: {
        ar: '1. c4 المتماثل',
        en: '1. c4 Symmetrical',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'أحد أصلب الردود: يمنع الأبيض من بناء أفضلية مساحة ويطور بالفيانتشيتو بتوازن مثالي.',
        en: 'A rock-solid mirror neutralizing White’s flank pressure with harmonious development.',
      },
      moves: [
        {
          san: 'c4',
          style: 'flexible',
          explanation: {
            ar: 'يبدأ الأبيض بالافتتاح الإنجليزي للضغط غير المباشر على الوسط.',
            en: 'White opens with the flexible English.',
          },
        },
        {
          san: 'c5',
          style: 'solid',
          explanation: {
            ar: 'الدفاع المتماثل: يمنع الأبيض من السيطرة المجانية على الوسط.',
            en: 'Symmetrical English: denies White easy central control straight away.',
          },
          quizHint: {
            ar: 'واجه خطة الأبيض بالتماثل بدفع بيدق جناح الوزير خطوتين.',
            en: 'Mirror White’s flank move boldly by pushing your queenside flank pawn two squares.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يعزز الأبيض سيطرته الوسطية.',
            en: 'White adds central strength.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يستمر التطوير المتماثل بمرونة تامة.',
            en: 'Maintains complete symmetry and central influence.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليحفظ التوازن الوسطي.',
            en: 'Develop your queenside knight to keep central balance.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يمهد الأبيض للفيانتشيتو.',
            en: 'White prepares to fianchetto the bishop.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'يحفظ الأسود التوازن الاستراتيجي الكامل على الوتر الطويل.',
            en: 'Matches White’s diagonal ambitions smoothly.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك خطوة واحدة لتعدّ فيلك المظلم للوتر الطويل.',
            en: 'Nudge your kingside flank pawn one step to mirror the fianchetto.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأبيض الوتر الطويل.',
            en: 'White posts the bishop on the long diagonal.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يطلب الأسود التساوي الكامل في الوتر الطويل.',
            en: 'Contests the long diagonal directly.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل لمواجهة فيل الأبيض.',
            en: 'Place your dark-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير كلاسيكي متزن.',
            en: 'Natural kingside development.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يدخل الأسود وسط الدور بانسجام تام دون أي نقاط ضعف.',
            en: 'Enters the middlegame harmoniously with zero structural weaknesses.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتكمل تعبئتك بتوازن مثالي.',
            en: 'Develop your kingside knight to complete harmonious symmetry.',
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
            ar: 'تأمين مطابق للملك يحفظ توازناً كاملاً ومرونة لجميع الخطط القادمة.',
            en: 'Matches castling cleanly into a completely balanced middlegame.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكتمل مرحلة التعبئة بنجاح.',
            en: 'Castle kingside safely to complete smooth symmetry.',
          },
        },
      ],
    },
    {
      lineId: 'vs-reti-solid-d5-c4',
      title: {
        ar: 'الحصن الصلب ضد ريتي (1. Nf3 d5 2. c4)',
        en: 'Solid Shield vs. Réti (1. Nf3 d5 2. c4)',
      },
      whiteSystemLabel: {
        ar: '1. Nf3 ثم 2. c4',
        en: '1. Nf3 then 2. c4',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'إعداد سلاف متماسك يمنع ألعاب ريتي الخداعية ويسمح لفيلك الفاتح بالخروج حراً.',
        en: 'Dependable Slav-style backbone neutralizing Réti tactics while freeing your light-squared bishop.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'flexible',
          explanation: {
            ar: 'افتتاح ريتي المرن.',
            en: 'White opens flexibly with the Réti.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'أفضل رد وأصلبه: يطالب الأسود بالوسط فوراً.',
            en: 'Soundest answer immediately claiming central ground.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتحتل وسط الرقعة فوراً.',
            en: 'Push your queen pawn two squares to seize central space immediately.',
          },
        },
        {
          san: 'c4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضربة ريتي الرئيسية: تتحدى بيدق وسطك مبكراً من الجناح.',
            en: 'Signature Réti flank strike chipping directly at your center pawn.',
          },
          explanation: {
            ar: 'يتحدى الأبيض وسط الأسود من الجناح.',
            en: 'White strikes your center from the flank.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'حماية فولاذية لبيدق الوسط لا تغلق أبداً طريق الفيل الفاتح.',
            en: 'Rock-solid anchor keeping your light-squared bishop totally free.',
          },
          quizHint: {
            ar: 'ادعم بيدق وسطك بخطوة هادئة لبيدق جناح الوزير تترك فيلك الفاتح حراً.',
            en: 'Support your center pawn with a calm queenside flank step that frees your bishop.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يهيئ الأبيض لفيانتشيتو الفيل.',
            en: 'White prepares to fianchetto.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير كلاسيكي متماسك.',
            en: 'Natural knight development reinforcing the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتعزز وسطك بصلابة.',
            en: 'Develop your kingside knight to support central control.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأبيض الوتر الطويل.',
            en: 'White places the bishop on the long diagonal.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'خروج مثالي للفيل الفاتح خارج السلسلة البيدقية.',
            en: 'Ideal activation of the light-squared bishop outside the pawn chain.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح إلى خارج السلسلة البيدقية قبل إغلاقها.',
            en: 'Bring your light-squared bishop outside the pawn chain cleanly.',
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
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يكمل الهرم الفولاذي الذي يقف كالصخرة أمام كل ضغط أبيض.',
            en: 'Completes an airtight fortress granting total comfort.',
          },
          quizHint: {
            ar: 'أكمل بناء هرمك الصلب بدفعة هادئة لبيدق الملك.',
            en: 'Step your king pawn modestly forward to complete the solid fortress.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يطالب الأبيض أخيراً بمساحة في وسط الرقعة.',
            en: 'White finally steps into the center with the queen pawn.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'تطوير متين يدعم المربعات الوسطية ويبقي الفيل والرخين في أمان.',
            en: 'Solid knight development backing up your center smoothly.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بهدوء ليعزز وسطك وتماسكك الدفاعي.',
            en: 'Develop your queenside knight calmly to reinforce the center.',
          },
        },
      ],
    },
    {
      lineId: 'vs-reti-solid-d5-g3',
      title: {
        ar: 'مواجهة هجوم الهندي للملك (1. Nf3 d5 2. g3)',
        en: "Handling King's Indian Attack (1. Nf3 d5 2. g3)",
      },
      whiteSystemLabel: {
        ar: '1. Nf3 ثم 2. g3',
        en: '1. Nf3 then 2. g3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'بناء مضبوط يسبق الأبيض في إخراج الفيل وتأسيس جدار قوي أمام أي هجوم ملكي.',
        en: 'Prophylactic setup activating your bishop early to blunt White’s eventual kingside plans.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'flexible',
          explanation: {
            ar: 'بداية ريتي المرنة.',
            en: 'White opens flexibly with the Réti.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يطالب بالوسط فوراً.',
            en: 'Claims central space straight away.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتحتل الوسط فوراً.',
            en: 'Push your queen pawn two squares to seize central ground.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'هجوم الهندي للملك: تحضير هادئ لفيانتشيتو الفيل ثم الضغط في الوسط.',
            en: "King's Indian Attack setup preparing a quiet fianchetto and central push.",
          },
          explanation: {
            ar: 'يتجه الأبيض لفيانتشيتو سريع.',
            en: 'White prepares a swift kingside fianchetto.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'بناء سلاف صلب يحد من تأثير فيل الأبيض القادم.',
            en: 'Blunts White’s coming fianchetto diagonal while keeping lines flexible.',
          },
          quizHint: {
            ar: 'ادعم بيدق وسطك بدفعة صغيرة لبيدق جناح الوزير لتكبح وتر الأبيض.',
            en: 'Make a quiet queenside flank step to shore up the center.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأبيض الوتر الطويل.',
            en: 'White lands the bishop on the long diagonal.',
          },
        },
        {
          san: 'Bg4',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط للفيل خارج السلسلة يثبّت حصان الأبيض.',
            en: 'Active bishop activation outside the chain pinning White’s knight.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح خارج السلسلة لتثبت حصان جناح الملك الأبيض.',
            en: 'Bring your light-squared bishop out to pin White’s kingside knight.',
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
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'يدعم الوسط ويمهد لإطلاق بيدق الملك في الوقت المناسب.',
            en: 'Reinforces key central squares and backs up future central expansion.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بهدوء ليدعم الوسط ويحضر لتحرير قطعك.',
            en: 'Develop your queenside knight solidly toward the center.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأبيض لاندفاع بيدق الملك.',
            en: 'White prepares central expansion.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الوسط في صلابة مثالية جاهزاً للتطوير الكامل.',
            en: 'Completes an airtight shell ahead of effortless development.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم وتكمل حصنك.',
            en: 'Step your king pawn modestly forward to free your dark-squared bishop.',
          },
        },
        {
          san: 'Nbd2',
          style: 'positional',
          explanation: {
            ar: 'يستعد الأبيض لإطلاق دفعة بيدق الملك نحو الوسط.',
            en: 'White prepares to push the king pawn forward centrally.',
          },
        },
        {
          san: 'Ngf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي للحصان يراقب الوسط ويهيئ للتبييت السريع بثقة تامة.',
            en: 'Natural knight development clamping central squares before castling.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك ليراقب الوسط ويهيئ لتأمين الملك.',
            en: 'Develop your kingside knight toward the center to ready castling.',
          },
        },
      ],
    },
  ],
});

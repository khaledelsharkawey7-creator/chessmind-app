import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const LONDON_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'london-classical',
  eco: 'D02',
  title: {
    ar: 'نظام لندن الكلاسيكي (1. d4 d5 2. Bf4)',
    en: 'Classical London System (1. d4 d5 2. Bf4)',
  },
  subtitle: {
    ar: '1. d4 d5 2. Bf4 — بناء هرمي صلب بالأبيض',
    en: '1. d4 d5 2. Bf4 — Rock-Solid White System',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في نظام لندن الكلاسيكي بالأبيض!',
      en: 'Welcome to the Classical London System for White!',
    },
    coreIdea: {
      ar: 'أخرج فيل جناح الوزير مبكراً قبل بناء الهرم البيدقي الصلب، ثم تحكم بالمربع المركزي الحيوي وادعم هجومك الهادئ على جناح الملك.',
      en: 'Develop the dark-squared bishop outside first, erect an unbreakable central pawn pyramid, and press smoothly on the kingside.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال الوسط وتمهيد الطريق لفيل جناح الوزير.',
        en: 'Claims central space and opens lines for the dark-squared bishop.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لتحتل وسط الرقعة.',
        en: 'Push your queen pawn two squares to seize the center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يقابل الأسود البيدق بالمثل.',
        en: 'Black matches centrally.',
      },
    },
    {
      san: 'Bf4',
      style: 'solid',
      explanation: {
        ar: 'نظام لندن! يخرج الفيل لنشاط دائم خارج السلسلة البيدقية قبل إغلاقها.',
        en: 'The London System! Activates the bishop outside before constructing the pyramid.',
      },
      quizHint: {
        ar: 'أخرج فيل جناح الوزير إلى وتر نشط قبل أن تغلق وسطك بالبيادق.',
        en: 'Bring your dark-squared bishop outside before shutting it in with pawns.',
      },
    },
  ],
  lines: [
    {
      lineId: 'london-classical-main',
      title: {
        ar: 'الهرم الكلاسيكي — ضد 2... Nf6',
        en: 'Classical Pyramid — vs. 2... Nf6',
      },
      whiteSystemLabel: {
        ar: '2... Nf6 الكلاسيكية',
        en: '2... Nf6 Classic',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تشكيل مثلث البيادق المثالي وإفساح ملاذ آمن للفيل قبل الهجوم على جناح الملك.',
        en: 'Assemble the textbook London pyramid and safely tuck the bishop before launching play.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'تطوير طبيعي بالأسود.',
            en: 'Natural kingside knight development.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'الخطوة الأولى لبناء هرم لندن المتين وفتح طريق فيل جناح الملك.',
            en: 'First wall of the London pyramid, freeing the light-squared bishop.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step to free your remaining bishop.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الأسود وسطه بهدوء.',
            en: 'Black builds a solid shell.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير الحصان للسيطرة على المربع المركزي الحيوي.',
            en: 'Develops naturally while locking down the key central outpost.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يتحدى الأسود وسط الأبيض مبكراً.',
            en: 'Black probes White’s center.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يكتمل هرم البيادق الحديدي ويوفر مأوى آمناً للفيل.',
            en: 'Completes the ironclad pawn pyramid and gives the bishop a permanent escape.',
          },
          quizHint: {
            ar: 'أكمل مثلث بيادقك الصلب بخطوة بيدقية في جناح الوزير.',
            en: 'Complete your solid pawn pyramid with a supporting queenside pawn move.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه الثاني.',
            en: 'Black develops the second knight.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'مربع الحصان النموذجي في لندن، يدعم القفزة المركزية دون حجب البيدق.',
            en: 'The textbook London knight post backing up the center flexibly.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير دون حجب بيدق الجناح المدعم لوسطك.',
            en: 'Develop your queenside knight harmoniously behind your supporting pawn.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'يتحدى الأسود فيل لندن النشيط.',
            en: 'Black challenges the trademark London bishop.',
          },
        },
        {
          san: 'Bg3',
          style: 'positional',
          explanation: {
            ar: 'انسحاب ذكي: لو بادل الأسود يفتح عمود الرخ الهجومي للأبيض!',
            en: 'Classic London retreat: if Black trades, White gains a roaring open rook file!',
          },
          quizHint: {
            ar: 'تراجع بفيلك المهدد نحو جناح الملك لتفتح عمود الرخ إن أخذ خصمك.',
            en: 'Tuck your challenged bishop kingside to open the rook file if Black swaps.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود.',
            en: 'Black castles short.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'أفضل وتر للفيل يصوّب نحو ملك الأسود ويهيئ لخطة الهجوم النموذجية.',
            en: 'Textbook attacking diagonal eyeing Black’s kingside.',
          },
          quizHint: {
            ar: 'انشر فيل جناح الملك على وتر نشط يصوّب نحو ملك خصمك.',
            en: 'Develop your light-squared bishop onto an active diagonal aimed kingside.',
          },
        },
      ],
    },
    {
      lineId: 'london-classical-c5',
      title: {
        ar: 'مواجهة الضغط السريع (2... c5)',
        en: 'Meeting Early 2... c5',
      },
      whiteSystemLabel: {
        ar: '2... c5 المبكرة',
        en: '2... c5 Direct',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'الالتزام بالبناء الهرمي المتماسك تماماً لإحباط أي مضايقة مبكرة.',
        en: 'Stay rock-steady with the exact same harmonious pyramid to shrug off early wing strikes.',
      },
      moves: [
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الأسود الوسط فوراً لمضايقة الأبيض.',
            en: 'Black hits the center immediately.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يحفظ هدوء النظام ويبني الضلع الأول للهرم.',
            en: 'Maintains complete calm while anchoring the center.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step freeing your remaining bishop.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يضاعف الأسود الضغط على الوسط.',
            en: 'Black adds pressure against the center.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الهرم بصلابة ويجهز للرد على أي اقتحام.',
            en: 'Seals the pawn triangle cleanly.',
          },
          quizHint: {
            ar: 'أكمل مثلث بيادقك الصلب بخطوة بيدقية في جناح الوزير.',
            en: 'Complete your solid pawn pyramid with a supporting queenside move.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'يطور الأسود حصانه.',
            en: 'Black develops the kingside knight.',
          },
        },
        {
          san: 'Nd2',
          style: 'solid',
          explanation: {
            ar: 'يمنع الحصان أي مبادلات غير مرغوبة ويدعم الوسط.',
            en: 'Flexible knight deployment avoiding awkward pins.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير خلف بيدقك الداعم.',
            en: 'Develop your queenside knight harmoniously behind your pyramid.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يفتح الأسود لفيله الأسود.',
            en: 'Black frees the dark-squared bishop.',
          },
        },
        {
          san: 'Ngf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل تطوير الحصانين بتنسيق كامل.',
            en: 'Brings out the second knight harmoniously.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'يطالب الأسود بفيل لندن.',
            en: 'Black questions the London bishop.',
          },
        },
        {
          san: 'Bg3',
          style: 'positional',
          explanation: {
            ar: 'يحفظ خيار فتح عمود الرخ إن أخذ الأسود.',
            en: 'Keeps the open rook-file trump ready.',
          },
          quizHint: {
            ar: 'تراجع بفيلك المهدد نحو جناح الملك لتفتح عمود الرخ إن أخذ خصمك.',
            en: 'Tuck your challenged bishop kingside to keep the open-file threat.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black castles short.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'تشكيل لندن الكلاسيكي مكتمل بنسبة 100% ومثالي لكل الأعمار والمستويات!',
            en: 'Textbook London setup completed with full harmony and attacking prospects!',
          },
          quizHint: {
            ar: 'انشر فيل جناح الملك على وتر نشط يصوّب نحو ملك خصمك.',
            en: 'Develop your light-squared bishop onto an active kingside diagonal.',
          },
        },
      ],
    },
    {
      lineId: 'london-classical-bf5',
      title: {
        ar: 'مواجهة التماثل بالفيل (3... Bf5)',
        en: 'Symmetrical London — vs. 3... Bf5',
      },
      whiteSystemLabel: {
        ar: '3... Bf5 المتماثلة',
        en: '3... Bf5 Symmetrical',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'تغيير الإيقاع فوراً بضربة جناح الوزير لاستغلال خروج فيل الأسود وغيابه عن الدفاع.',
        en: 'Switch gears boldly with a flank push to punish Black’s vacated queenside pawn.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'انتشار طبيعي بالأسود.',
            en: 'Natural knight development.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الوسط ويجهز للفيل الفاتح.',
            en: 'Supports the center calmly.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step freeing your bishop.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'يقلّد الأسود فكرة لندن بإخراج فيله الفاتح مبكراً.',
            en: 'Mirrors the London bishop sortie cleanly.',
          },
        },
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'نقلة ذكية تستغل غياب فيل الأسود عن جناح الوزير لخلق ضغط فوري.',
            en: 'Smart shift hitting the center and preparing to probe Black’s undefended wing.',
          },
          quizHint: {
            ar: 'استغل خروج فيل خصمك واضرب وسطه بدفعة في جناح الوزير.',
            en: 'Exploit Black’s vacated queenside with an active wing pawn strike.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يدافع الأسود عن وسطه.',
            en: 'Black reinforces the center.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان بمرونة ويضاعف الضغط على المربعات الوسطية.',
            en: 'Pressures central squares actively.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتضغط على وسط خصمك.',
            en: 'Develop your queenside knight actively against the center.',
          },
        },
        {
          san: 'Bb4',
          style: 'positional',
          explanation: {
            ar: 'يربط الأسود الحصان.',
            en: 'Black pins the knight.',
          },
        },
        {
          san: 'Qb3',
          style: 'aggressive',
          explanation: {
            ar: 'هجوم مزدوج مزعج على الفيل المربوط وبيدق جناح الوزير الضعيف!',
            en: 'Crisp double attack targeting both the bishop and undefended wing pawn!',
          },
          quizHint: {
            ar: 'استغل خروج فيل خصمك وهاجم جناح وزيره والفيل الآخر بضربة واحدة بالوزير.',
            en: 'Double-attack Black’s loose bishop and queenside pawn with your queen.',
          },
        },
        {
          san: 'c5',
          style: 'tactical',
          explanation: {
            ar: 'يحاول الأسود خلق لعب مضاد سريع.',
            en: 'Black launches sharp counterplay.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان بانتظار استثمار التوتر.',
            en: 'Keeps development pace ahead.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black castles short.',
          },
        },
        {
          san: 'dxc5',
          style: 'tactical',
          explanation: {
            ar: 'يكشف الضغط التام على جناح وزير الأسود بتفوق مريح.',
            en: 'Cracks open tension putting heavy pressure on Black’s wing.',
          },
          quizHint: {
            ar: 'التقط بيدق الجناح المتقدم لفتح الخطوط ضد قطع خصمك المعلقة.',
            en: 'Capture Black’s wing push to open lines against loose pieces.',
          },
        },
      ],
    },
  ],
});

export const LONDON_VS_KID_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'london-vs-kid',
  eco: 'A45 / D02',
  title: {
    ar: 'نظام لندن — ضد الهندي للملك (2... g6)',
    en: "London System — vs. King's Indian (2... g6)",
  },
  subtitle: {
    ar: '1. d4 Nf6 2. Bf4 g6 — ثلاث خطط فعّالة بالأبيض',
    en: "1. d4 Nf6 2. Bf4 g6 — White Plans vs. Fianchetto",
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة إعداد الهندي للملك بنظام لندن!',
      en: "Welcome to meeting King's Indian setups with the London!",
    },
    coreIdea: {
      ar: 'نملك أمام الفيانشيتو الأسود خطة صلبة بالهرم الكلاسيكي، أو هجوماً شرساً بـجناح الملك (هجوم جوبافا-لندن)، أو ضغطاً متماسكاً بالبطارية.',
      en: 'Meet the fianchetto flexibly with a serene pyramid, the aggressive Jobava knight jump, or a well-timed attacking battery.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط.',
        en: 'Claims central space immediately.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لتحتل وسط الرقعة.',
        en: 'Push your queen pawn two squares to seize the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'flexible',
      explanation: {
        ar: 'رد الأسود الهندي.',
        en: 'Flexible Indian development.',
      },
    },
    {
      san: 'Bf4',
      style: 'solid',
      explanation: {
        ar: 'خروج الفيل المبكر في نظام لندن.',
        en: 'The trademark early London bishop.',
      },
      quizHint: {
        ar: 'أخرج فيل جناح الوزير إلى وتر نشط قبل إغلاق الوسط بالبيادق.',
        en: 'Bring your dark-squared bishop outside before shutting it in.',
      },
    },
    {
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'يستعد الأسود للفيانشيتو بأسلوب الهندي للملك.',
        en: 'Black prepares to fianchetto on the long diagonal.',
      },
    },
  ],
  lines: [
    {
      lineId: 'london-kid-classical',
      title: {
        ar: 'الهرم الكلاسيكي الهادئ (3. e3)',
        en: 'Solid Classical Setup (3. e3)',
      },
      whiteSystemLabel: {
        ar: '3. e3 الهادئة',
        en: '3. e3 Classical',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تحجيم قوة فيل الفيانشيتو بهرم متماسك وخطوة وقائية تمنع أي ضغط.',
        en: 'Blunt Black’s fianchettoed bishop cleanly behind an unshakeable pawn shield.',
      },
      moves: [
        {
          san: 'e3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'البناء الكلاسيكي الصلب: يطفئ خطر الوتر الطويل بهرم هادئ ومتماسك.',
            en: 'Classic shield: blunts the fianchettoed bishop calmly behind a sturdy pyramid.',
          },
          explanation: {
            ar: 'يدعم الوسط ويجهز لنشر فيل جناح الملك.',
            en: 'Supports the center calmly and frees the bishop.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step freeing your bishop.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يكمل الأسود فيانشيتو الفيل.',
            en: 'Black finishes the fianchetto.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي يحكم السيطرة على المربع المركزي.',
            en: 'Natural knight development guarding central space.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود بأمان.',
            en: 'Black castles short.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'تطوير هادئ ووقائي يجهز للتبييت القصير.',
            en: 'Calm developing move readying safe castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك بهدوء تمهيداً للتبييت القصير.',
            en: 'Develop your light-squared bishop calmly to prepare castling.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحضّر الأسود لكسر الوسط المعتاد.',
            en: 'Black prepares a central break.',
          },
        },
        {
          san: 'h3',
          style: 'positional',
          explanation: {
            ar: 'مأوى وقائي لفيل لندن يمنع إزعاجه أو استبداله بالحصان.',
            en: 'Carves a permanent retreat pocket denying knight harassment against the bishop.',
          },
          quizHint: {
            ar: 'افتح مأوى آمناً لفيلك بخطوة وقائية صغيرة في جناح الملك.',
            en: 'Provide a safe retreat square for your bishop on the kingside.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأسود تفكيك الوسط.',
            en: 'Black challenges the center.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يكمل الهرم ليبطل مفعول الوتر الطويل تماماً.',
            en: 'Completes the pyramid to completely blunt the long diagonal.',
          },
          quizHint: {
            ar: 'أكمل مثلث بيادقك الصلب بخطوة بيدقية في جناح الوزير.',
            en: 'Complete your solid pawn pyramid with a supporting queenside move.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه الثاني.',
            en: 'Black develops actively.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'ملك آمن وبنية خرسانية مع فرص استراتيجية مريحة.',
            en: 'Safely castled into an ultra-solid strategic middlegame.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
      ],
    },
    {
      lineId: 'london-kid-nc3',
      title: {
        ar: 'هجوم جوبافا-لندن الشرس (3. Nc3)',
        en: 'Jobava London Attack (3. Nc3)',
      },
      whiteSystemLabel: {
        ar: '3. Nc3 جوبافا-لندن',
        en: '3. Nc3 Jobava',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'تهديدات مزدوجة ومباشرة على جناح الوزير واندفاع سريع لبيدق طرف جناح الملك.',
        en: 'Unleash creative threats mixing a rapid wing pawn push with a stinging knight leap.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'جوبافا-لندن الهجومية: تطور سريع يستعد للتمدد والقفز المزعج في جناح الوزير.',
            en: 'Jobava London: fiery setup combining kingside aggression with tricky knight leaps.',
          },
          explanation: {
            ar: 'خيار جوبافا العصري المليء بالفخاخ والهجوم المباشر.',
            en: 'The dynamic Jobava London teeming with attacking ideas.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بنشاط للضغط المبكر على مربعات جناح الوزير.',
            en: 'Develop your queenside knight actively ahead of your flank pawn.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يتحدى الأسود سيطرة الأبيض.',
            en: 'Black clamps down on the center.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يبني الدعم ويفتح للوزير والفيل.',
            en: 'Supports the center and frees the king bishop.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step freeing your bishop.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يكمل الفيانشيتو.',
            en: 'Black completes the fianchetto.',
          },
        },
        {
          san: 'h4',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة جوبافا الهجومية التي تهدد بفتح خط الرخ بسرعة نحو ملك الأسود!',
            en: 'Signature kingside charge threatening to rip open the rook file early!',
          },
          quizHint: {
            ar: 'ابدأ هجومك على جناح الملك بدفعة جريئة لبيدق طرف الجناح.',
            en: 'Launch a bold kingside attack with your edge pawn.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأسود ضرب الوسط المضاد.',
            en: 'Black seeks rapid central counterplay.',
          },
        },
        {
          san: 'Nb5',
          style: 'tactical',
          explanation: {
            ar: 'تهديد مباشر وقاتل بشوكة الملك والرخ يجبر الأسود على الرد القسري!',
            en: 'Classic Jobava threat eyeing a devastating fork on king and rook!',
          },
          quizHint: {
            ar: 'اقفز بحصانك نحو جناح الوزير لتصنع تهديد شوكة خطير على ملك خصمك ورخه.',
            en: 'Leap your queenside knight forward threatening a deadly king-rook fork.',
          },
        },
        {
          san: 'Na6',
          style: 'solid',
          explanation: {
            ar: 'الدفاع الوحيد الذي يضطر الأسود لإبعاد حصانه إلى الحافة.',
            en: 'Forced to sidestep the fork with an awkward rim knight.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الوسط مبقياً حصان الأسود معزولاً على الحافة.',
            en: 'Consolidates the center while leaving Black’s knight awkwardly sidelined.',
          },
          quizHint: {
            ar: 'ثبّت وسطك بخطوة بيدقية في جناح الوزير لإحكام سيطرتك.',
            en: 'Solidify your center with a supporting queenside pawn step.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود وسط التوتر.',
            en: 'Black castles into the storm.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي ومثالي يكتمل معه تفوق الأبيض الهجومي.',
            en: 'Smoothly finishes development with a lively attacking game.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
      ],
    },
    {
      lineId: 'london-kid-battery',
      title: {
        ar: 'التنسيق المرن بالحصان (3. Nf3)',
        en: 'Flexible 3. Nf3 Setup',
      },
      whiteSystemLabel: {
        ar: '3. Nf3 المرنة',
        en: '3. Nf3 Flexible',
      },
      blackStyle: 'flexible',
      summary: {
        ar: 'إبقاء خطط الهجوم مفتوحة مع فيل نشط يصوب مباشرة على جناح ملك الأسود.',
        en: 'Keep structural options wide open while activating the bishop toward Black’s king.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'flexible',
          branchChoiceSummary: {
            ar: 'خيار مرن وممتاز: يحافظ على خيارات التوسع أو البناء الهادئ حسب رد الأسود.',
            en: 'Flexible choice: adapts smoothly to Black’s exact move order.',
          },
          explanation: {
            ar: 'انتشار مرن يحرس المربعات الوسطية.',
            en: 'Flexible central knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يتمّ الأسود فيانشيتو الفيل.',
            en: 'Black finishes the fianchetto.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يحمي الوسط ويفتح لفيل جناح الملك.',
            en: 'Supports the center and frees the light-squared bishop.',
          },
          quizHint: {
            ar: 'دعّم وسطك بخطوة بيدقية قصيرة وافتح لفيل جناح الملك.',
            en: 'Support your center with a quiet pawn step freeing your bishop.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود.',
            en: 'Black castles short.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'يمهد للهيكل الهرمي مع تحضير خطط الوسط.',
            en: 'Smooth development leaving pawn breaks flexible.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير دون حجب بيدق الجناح المدعم لوسطك.',
            en: 'Develop your queenside knight harmoniously behind your center.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحضّر الأسود لـدفع الوسط.',
            en: 'Black prepares central play.',
          },
        },
        {
          san: 'h3',
          style: 'positional',
          explanation: {
            ar: 'يوفر ملاذاً دائماً لفيل لندن.',
            en: 'Creates the signature bishop retreat pocket.',
          },
          quizHint: {
            ar: 'افتح مأوى آمناً لفيلك بخطوة وقائية صغيرة في جناح الملك.',
            en: 'Provide a safe retreat square for your bishop on the kingside.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'يطور الأسود حصانه الثاني.',
            en: 'Black completes knight development.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يُغلق الهرم الحديدي بنجاح كامل.',
            en: 'Locks down the long diagonal cleanly.',
          },
          quizHint: {
            ar: 'أكمل مثلث بيادقك الصلب بخطوة بيدقية في جناح الوزير.',
            en: 'Complete your solid pawn pyramid with a supporting queenside move.',
          },
        },
        {
          san: 'Re8',
          style: 'positional',
          explanation: {
            ar: 'يستعد الأسود لـدفع الوسط.',
            en: 'Prepares central counterplay.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يركّز الفيل الهجومي مباشرة على نقطة ضعف الأسود ويبطئ خطته الوسطية!',
            en: 'Active bishop eyeing Black’s kingside pawn and curbing central breaks!',
          },
          quizHint: {
            ar: 'انشر فيل جناح الملك على الوتر النشط المستهدف لنقطة ضعف خصمك.',
            en: 'Place your light-squared bishop actively aiming at Black’s fragile kingside pawn.',
          },
        },
      ],
    },
  ],
});

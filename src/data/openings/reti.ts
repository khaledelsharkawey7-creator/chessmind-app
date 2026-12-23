import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const RETI_MAINLINE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'reti-mainline',
  eco: 'A09',
  title: {
    ar: 'ريتي — الخط الرئيسي (1. Nf3 d5 2. c4)',
    en: 'Réti Opening — Mainline (1. Nf3 d5 2. c4)',
  },
  subtitle: {
    ar: '1. Nf3 d5 2. c4 — خطط بالأبيض',
    en: '1. Nf3 d5 2. c4 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في افتتاح ريتي الرئيسي بالأبيض!',
      en: 'Welcome to the Réti Opening Mainline for White!',
    },
    coreIdea: {
      ar: 'التحكم في الوسط من بعيد عبر الحصان وفيل الفيانتشيتو، ثم ضرب بيدق وسط الأسود مبكراً لكشف ضعف موقعه بمرونة فائقة.',
      en: 'Control the center from afar with knight and fianchetto bishop, then undermine Black’s center pawn with swift hypermodern flank strikes.',
    },
  },
  trunkMoves: [
    {
      san: 'Nf3',
      style: 'flexible',
      explanation: {
        ar: 'افتتاح ريتي: مرونة كاملة ومراقبة فورية لمنتصف الرقعة.',
        en: 'The Réti Opening: supreme flexibility controlling key central squares without committing pawns.',
      },
      quizHint: {
        ar: 'ابدأ بتطوير حصان جناح الملك لتسيطر على الوسط بمرونة عالية.',
        en: 'Open flexibly by developing your kingside knight to watch the center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يحتل الأسود الوسط فوراً ببيدق الوزير.',
        en: 'Black claims the center directly with the queen pawn.',
      },
    },
    {
      san: 'c4',
      style: 'aggressive',
      explanation: {
        ar: 'الضربة المميزة في ريتي: تتحدى بيدق وسط الأسود من الجناح مباشرة.',
        en: 'Signature Réti flank strike challenging Black’s central pawn immediately.',
      },
      quizHint: {
        ar: 'تحدَّ بيدق وسط الخصم مباشرة بدفعة جريئة من بيدق جناح الوزير.',
        en: 'Challenge Black’s central pawn right away with your queenside flank pawn.',
      },
    },
  ],
  lines: [
    {
      lineId: 'reti-mainline-d4-push',
      title: {
        ar: 'مواجهة التقدم (2... d4)',
        en: 'Tackling the Push (2... d4)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... d4',
        en: 'vs. 2... d4',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'يكسب الأسود مساحة مؤقتة لكنه يصبح هدفاً واضحاً لفيانتشيتو الأبيض وكسر الوسط لاحقاً.',
        en: 'Black grabs tempting space, inviting hypermodern undermining from both flanks.',
      },
      moves: [
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يقبل الأسود التحدي ويزحف لكسب المساحة.',
            en: 'Black marches forward ambitiously to clamp White down.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يتجه الأبيض لإخراج فيله على الوتر الطويل لتقويض البيدق المتقدم.',
            en: 'Prepares the fianchetto bishop aimed directly at Black’s overextended pawn.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك خطوة واحدة لتعدّ فيلك الفاتح على الوتر الطويل.',
            en: 'Nudge your kingside flank pawn one step to prepare your long-diagonal bishop.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يدعم الأسود مربعات الوسط ويستعد للتوسع.',
            en: 'Black develops actively fighting for central space.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يربط الفيل هجومه بوسط الرقعة ويزيد الضغط على البيدق المتقدم.',
            en: 'Slashes straight through the light squares toward Black’s center.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح على الوتر الطويل ليضغط على وسط خصمك.',
            en: 'Place your light-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يسعى الأسود لبناء جدار بيدقي ضخم.',
            en: 'Black builds an imposing central pawn duo.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يحدّ من طموح الأسود ويهيئ للتبييت وكسر الجناح.',
            en: 'Restrains Black’s push and keeps the position super resilient.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتثبّت الدفاع وتفتح طريق فيلك المظلم.',
            en: 'Step your queen pawn modestly forward to stop further advance and free your dark-squared bishop.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأسود تطويره الطبيعي.',
            en: 'Black brings out the kingside knight.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تأمين سريع للملك تمهيداً لهدم جناح الوزير بالضربات الجانبية.',
            en: 'Castles early before tearing into Black’s center with flank breaks.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل الشروع في تقويض وسط الخصم.',
            en: 'Castle kingside swiftly before launching flank undermining.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود لتأمين ملكه.',
            en: 'Black gets ready to castle.',
          },
        },
        {
          san: 'e3',
          style: 'positional',
          explanation: {
            ar: 'الضربة الموقوتة: تفكك وسط الأسود وتفتح المجال لفيانتشيتو الأبيض النشيط.',
            en: 'The timely lever dismantling Black’s big pawn chain.',
          },
          quizHint: {
            ar: 'اكسر رأس بيدق خصمك المتقدم بدفعة هادئة لبيدق الملك.',
            en: 'Chip directly at Black’s advanced center pawn with a modest king-pawn push.',
          },
        },
      ],
    },
    {
      lineId: 'reti-mainline-dxc4',
      title: {
        ar: 'قبول البيدق (2... dxc4)',
        en: 'Capturing the Pawn (2... dxc4)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... dxc4',
        en: 'vs. 2... dxc4',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'عندما يقبل الأسود البيدق، يستعيد الأبيض توازنه بسلاسة مع أفضلية واضحة في بنية الوسط.',
        en: 'If Black grabs early, White regains cleanly with superior central pawn presence.',
      },
      moves: [
        {
          san: 'dxc4',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأسود البيدق تاركاً وسط الرقعة خالياً.',
            en: 'Black takes the pawn, giving up the central foothold.',
          },
        },
        {
          san: 'e3',
          style: 'positional',
          explanation: {
            ar: 'أبسط الطرق: يفتح للفيل الفاتح لاستعادة البيدق فوراً مع التبييت السريع.',
            en: 'Simplest remedy: frees the light-squared bishop to win the pawn straight back.',
          },
          quizHint: {
            ar: 'افتح طريق فيلك الفاتح بدفعة صغيرة لبيدق الملك كي تستعيد البيدق بسهولة.',
            en: 'Open the diagonal for your light-squared bishop with a modest king-pawn step.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود دون التشبث بالبيدق غير القابل للحماية.',
            en: 'Black sensibly develops instead of overreaching to defend.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يسترد البيدق بتطوير ممتاز واستعداد تام للتبييت.',
            en: 'Recovers the pawn cleanly with active bishop development.',
          },
          quizHint: {
            ar: 'استعد البيدق الجانبي بفيلك الفاتح لتكتمل أفضلية التطوير.',
            en: 'Recapture the flank pawn smoothly using your light-squared bishop.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'بناء صلب يفتح لفيل الأسود المظلم.',
            en: 'Black prepares calm kingside development.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يتأمن الملك مبكراً تمهيداً لاحتلال الوسط.',
            en: 'Tucks the king safely before clamping down on the center.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتتفرغ للسيطرة الوسطية.',
            en: 'Castle kingside early for king safety.',
          },
        },
        {
          san: 'a6',
          style: 'balanced',
          explanation: {
            ar: 'يسعى الأسود لمساحة في جناح الوزير.',
            en: 'Black hints at queenside expansion.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'ينال الأبيض وسطاً مثالياً بتطور مثالي خالٍ من التعقيد.',
            en: 'Claims the ideal center cleanly after Black surrendered it earlier.',
          },
          quizHint: {
            ar: 'احتل الوسط بالكامل الآن بدفع بيدق الوزير خطوتين.',
            en: 'Seize full central space with your queen pawn now.',
          },
        },
      ],
    },
    {
      lineId: 'reti-mainline-c6-solid',
      title: {
        ar: 'الحصن الصلب (2... c6)',
        en: 'Solid Fortress (2... c6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... c6',
        en: 'vs. 2... c6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يحمي الأسود وسطه بقوة، فيطوّر الأبيض كلا الفيلين بمرونة لضغط استراتيجي عميق.',
        en: 'Against a rock-solid center, White brings the bishop onto the long diagonal for patient strategic dominance.',
      },
      moves: [
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت بيدق الوسط بأسلوب شبيه بالدفاع السلاف.',
            en: 'Solidifies the central pawn Slav-style.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يواصل خطة الفيانتشيتو الهادئة مع ضغط غير مباشر.',
            en: 'Steers smoothly toward the active fianchetto setup.',
          },
          quizHint: {
            ar: 'مهّد لفيلك الفاتح على الوتر الطويل بدفع بيدق جناح الملك خطوة واحدة.',
            en: 'Step your kingside flank pawn forward one square to prepare your bishop fianchetto.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي من الأسود.',
            en: 'Natural knight development.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضغط الفيل على الوسط من بعيد ويهيئ للتبييت.',
            en: 'Aims long-range pressure down the light-squared diagonal.',
          },
          quizHint: {
            ar: 'ضع فيلك الفاتح على الوتر الطويل ليبدأ ضغطه المستمر.',
            en: 'Place your light-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Bg4',
          style: 'balanced',
          explanation: {
            ar: 'يخرج الأسود فيله خارج السلسلة البيدقية بنشاط.',
            en: 'Black sensibly develops the light-squared bishop outside the pawn chain.',
          },
        },
        {
          san: 'cxd5',
          style: 'positional',
          explanation: {
            ar: 'يفتح العمود ويضع ضغطاً مبكراً على وسط وجناح وزير الأسود.',
            en: 'Opens central lines and invites tension down the queen-side file.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط لتبقي الضغط موجهاً عبر الأوتار والأعمدة.',
            en: 'Capture Black’s central pawn to open lines for your pieces.',
          },
        },
        {
          san: 'cxd5',
          style: 'solid',
          explanation: {
            ar: 'يحفظ الأسود توازنه البيدقي.',
            en: 'Black recaptures cleanly.',
          },
        },
        {
          san: 'Qb3',
          style: 'tactical',
          explanation: {
            ar: 'يستغل خروج الفيل ليضرب البيدقين المكشوفين معاً في ضربة مزدوجة.',
            en: 'Immediately exploits the departed bishop by hitting both tender pawns at once.',
          },
          quizHint: {
            ar: 'اخرج بوزيرك نحو جناح الوزير لتضغط فوراً على البيدقين غير المحميين.',
            en: 'Swing your queen actively to the queenside to target Black’s unguarded pawn.',
          },
        },
      ],
    },
  ],
});

export const RETI_KIA_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'reti-kings-indian-attack',
  eco: 'A07 / A08',
  title: {
    ar: 'ريتي — هجوم الهندي للملك (1. Nf3 d5 2. g3)',
    en: "Réti — King's Indian Attack (1. Nf3 d5 2. g3)",
  },
  subtitle: {
    ar: '1. Nf3 d5 2. g3 — خطط بالأبيض',
    en: "1. Nf3 d5 2. g3 — White Repertoire",
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في هجوم الهندي للملك بالأبيض!',
      en: "Welcome to the King's Indian Attack for White!",
    },
    coreIdea: {
      ar: 'نظام هيكلي موحد وآمن جداً يعيد استخدام أفكار الدفاع الهندي للملك بنقلة زيادة لبناء هجوم ملكي منظم ضد شتى الدفاعات.',
      en: 'A remarkably versatile system mirroring King’s Indian ideas a full tempo up, building a systematic kingside attack against almost any reply.',
    },
  },
  trunkMoves: [
    {
      san: 'Nf3',
      style: 'flexible',
      explanation: {
        ar: 'انطلاقة هادئة ومرنة لا تكشف خطتك مبكراً.',
        en: 'Calm, flexible start hiding your setup plans.',
      },
      quizHint: {
        ar: 'ابدأ بنشر حصان جناح الملك بمرونة دون التزام مبكر بالبيادق.',
        en: 'Open flexibly with your kingside knight without committing central pawns yet.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يطالب الأسود بالوسط مبكراً.',
        en: 'Black takes early central ground.',
      },
    },
    {
      san: 'g3',
      style: 'positional',
      explanation: {
        ar: 'السمة الأساسية لهجوم الهندي للملك: فيانتشيتو سريع وتبييت آمن.',
        en: 'Signature move of the King’s Indian Attack preparing a swift fianchetto.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتفتح بيت فيلك الفاتح.',
        en: 'Push your kingside flank pawn one step to fianchetto your light-squared bishop.',
      },
    },
  ],
  lines: [
    {
      lineId: 'kia-vs-c5-french-setup',
      title: {
        ar: 'الهجوم ضد الدفاع الفرنسي/الصقلي (2... c5)',
        en: 'Kingside Storm vs. (2... c5)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... c5',
        en: 'vs. 2... c5',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'خطة بوبي فيشر الخالدة: إغلاق الوسط بدفعة متقنة ثم حشد القطع في هجوم صاعق على جناح الملك.',
        en: 'Bobby Fischer’s classic formula: clamp the center closed and flood every piece toward Black’s king.',
      },
      moves: [
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يتمدد الأسود في جناح الوزير طامعاً في مساحة.',
            en: 'Black grabs queenside space boldly.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضع الفيل على الوتر الطويل ويهيئ للتبييت.',
            en: 'Posts the bishop on its ideal long diagonal.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح على الوتر الطويل وتأهب للتبييت.',
            en: 'Place your light-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يعزز الأسود سيطرته على وسط الرقعة.',
            en: 'Black reinforces central dark squares.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه أولاً بهدوء وثقة.',
            en: 'Tucks the king away early in full harmony.',
          },
          quizHint: {
            ar: 'بادر بالتبييت القصير قبل البدء بخطط الوسط والهجوم.',
            en: 'Castle kingside swiftly before launching central play.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي للأسود.',
            en: 'Natural knight development.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'القاعدة الصلبة للهجوم: تحضير الدفعة الوسطية لاحقاً.',
            en: 'Core pyramid move preparing the thematic central break.',
          },
          quizHint: {
            ar: 'ادعم الوسط بخطوة متزنة لبيدق الوزير تحضيراً للتوسع القادم.',
            en: 'Step your queen pawn modestly forward to prepare future central expansion.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الأسود موضعاً متيناً يشبه الدفاع الفرنسي.',
            en: 'Black sets up a sturdy French-like shell.',
          },
        },
        {
          san: 'Nbd2',
          style: 'positional',
          explanation: {
            ar: 'يحفظ طريق الفيل مفتوحاً ويهيئ لاندفاع بيدق الملك نحو الهجوم.',
            en: 'Develops flexibly while preparing the central king-pawn advance.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير دون غلق الوتر الطويل لدعم الدفعة الوسطية.',
            en: 'Bring your queenside knight out to support the king-pawn push without blocking your bishop.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود للتبييت.',
            en: 'Black prepares to castle.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'بداية الخطة الهجومية الكبرى: إشعال المساحة والضغط على جناح الملك.',
            en: 'Unlocks the classic attacking engine with central space and kingside momentum.',
          },
          quizHint: {
            ar: 'انفجر الآن في الوسط بدفع بيدق الملك خطوتين لتبدأ هجومك.',
            en: 'Launch the thematic two-square king-pawn thrust to power up your attack.',
          },
        },
      ],
    },
    {
      lineId: 'kia-vs-nf6-bg4',
      title: {
        ar: 'مواجهة التطوير السريع (2... Nf6)',
        en: 'Systematic Plan vs. (2... Nf6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... Nf6',
        en: 'vs. 2... Nf6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'بناء مريح وموحد يمنع كل مفاجآت الأسود ويبقي جميع قطعك متناسقة للانطلاق في الوسط.',
        en: 'A dependable universal setup keeping every piece coordinated for an eventual central push.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يرد الأسود بتطوير سلس ومتوازن.',
            en: 'Smooth classical development by Black.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يكمل الفيانتشيتو ويراقب قلب الرقعة.',
            en: 'Completes the fianchetto and eyes the middle.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح على الوتر الطويل.',
            en: 'Place your light-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'يخرج الأسود فيله الفاتح خارج السلسلة بأسلوب لندن.',
            en: 'Black brings the light-squared bishop outside the pawn chain London-style.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه بهدوء.',
            en: 'Safe castling keeping tempo high.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside smoothly.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود بنيته الهرمية الصلبة.',
            en: 'Black completes a tough defensive pyramid.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يقف فيل الأسود أمام جدار صلب ويهيئ الأبيض لفتح الوسط.',
            en: 'Blunts Black’s bishop cleanly while setting up central expansion.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتعدّ لتوسع الوسط وتغلق طريق الفيل.',
            en: 'Step your queen pawn forward one square to support central expansion.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'تطوير طبيعي للاستعداد للتبييت.',
            en: 'Natural piece development toward castling.',
          },
        },
        {
          san: 'Nbd2',
          style: 'positional',
          explanation: {
            ar: 'ينسق دعم الدفعة المركزية الحاسمة مع الحفاظ على المرونة.',
            en: 'Supports the central break harmoniously.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليدعم الدفعة الوسطية المنتظرة.',
            en: 'Develop your queenside knight to back up your planned central break.',
          },
        },
      ],
    },
    {
      lineId: 'kia-vs-c6-solid',
      title: {
        ar: 'اختراق الوسط ضد (2... c6)',
        en: 'Central Break vs. (2... c6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 2... c6',
        en: 'vs. 2... c6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تحضير أنيق يحطم تماسك الجدار الأسود في الوقت المناسب ويكسب مساحة ثمينة.',
        en: 'A patient buildup breaking Black’s defensive wall at the ideal moment for extra space.',
      },
      moves: [
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يحصن الأسود بيدقه المركزي دون عناء.',
            en: 'Black quietly fortifies the central pawn.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يلقي الفيل ضغطاً فورياً على الوتر الطويل.',
            en: 'Aims steady diagonal pressure toward the queenside.',
          },
          quizHint: {
            ar: 'ضع فيلك الفاتح على الوتر الطويل لتهيئ التبييت.',
            en: 'Place your light-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'Bg4',
          style: 'balanced',
          explanation: {
            ar: 'يسعى الأسود لتطوير الفيل ومضايقة حصان الأبيض.',
            en: 'Black activates the bishop against your knight.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويحافظ على هدوء الخطة.',
            en: 'Castles swiftly keeping calm harmony.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل البدء بخطط الجناح.',
            en: 'Castle kingside safely.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأسود المربعات الوسطية بسلاسة.',
            en: 'Black shores up central dark squares.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'خطوة كلاسيكية تستعد لتحريك بيدق الملك نحو الوسط.',
            en: 'Classic groundwork preparing central expansion.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتفتح خط التوسع الوسطي.',
            en: 'Nudge your queen pawn one step forward to prepare central play.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود لإكمال انتشاره.',
            en: 'Black gets ready to develop the dark-squared bishop.',
          },
        },
        {
          san: 'Nbd2',
          style: 'positional',
          explanation: {
            ar: 'يدعم الوسط ويحضر لإخراج بيدق الملك وإزعاج الفيل المتقدم.',
            en: 'Coordinates cleanly behind the forthcoming central thrust.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليدعم انطلاقة بيدق الملك.',
            en: 'Develop your queenside knight to support your coming central advance.',
          },
        },
      ],
    },
  ],
});

import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const KINGS_GAMBIT_ACCEPTED_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'kings-gambit-accepted',
  eco: 'C33 / C39',
  title: {
    ar: 'جامبيت الملك — المقبول (2... exf4)',
    en: "King's Gambit — Accepted (2... exf4)",
  },
  subtitle: {
    ar: '1. e4 e5 2. f4 exf4 — خطط بالأبيض',
    en: "1. e4 e5 2. f4 exf4 — White Repertoire",
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في جامبيت الملك المقبول بالأبيض!',
      en: "Welcome to the King's Gambit Accepted for White!",
    },
    coreIdea: {
      ar: 'تضحية كلاسيكية خالدة تمنحك السيطرة المطلقة على الوسط، وعموداً مفتوحاً للرخ بعد التبييت، وضغطاً هجومياً متواصلاً على نقطة ضعف الأسود.',
      en: 'An immortal romantic gambit trading a wing pawn for total central control, an open rook file after castling, and relentless kingside attacking play.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط وفتح خطوط التطوير.',
        en: 'Immediate central occupation freeing your bishop and queen.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتبدأ المعركة على الوسط.',
        en: 'Push your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل يؤمن موطئ قدم في الوسط.',
        en: 'Black answers symmetrically in the center.',
      },
    },
    {
      san: 'f4',
      style: 'aggressive',
      explanation: {
        ar: 'جامبيت الملك: يعرض بيدق الجناح لتشتيت بيدق وسط الأسود وفتح عمود الهجوم.',
        en: 'The King’s Gambit: offers the flank pawn to deflect Black’s center and open the attacking file.',
      },
      quizHint: {
        ar: 'ضحِّ ببيدق جناح الملك لتشتت بيدق الخصم الوسطي وتفتح عموداً للهجوم.',
        en: 'Offer your flanking kingside pawn to lure Black’s center pawn aside.',
      },
    },
    {
      san: 'exf4',
      style: 'aggressive',
      explanation: {
        ar: 'يقبل الأسود التحدي ويلتقط البيدق الجناحي.',
        en: 'Black accepts the gambit pawn.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'جامبيت الحصان: يمنع كش الوزير المزعج فوراً ويجهز للسيطرة الكاملة على الوسط.',
        en: 'The King’s Knight Gambit: stops the nasty queen check immediately while preparing central domination.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتمنع كش الوزير المبكر وتستعد لبسط السيطرة.',
        en: 'Develop your kingside knight to stop early queen checks and build central control.',
      },
    },
  ],
  lines: [
    {
      lineId: 'kga-fischer-defense',
      title: {
        ar: 'دفاع فيشر الصلب (3... d6)',
        en: 'Fischer Defense (3... d6)',
      },
      whiteSystemLabel: {
        ar: '3... d6',
        en: '3... d6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'أشهر رد حديث للأسود، ويواجهه الأبيض بوسط عريض وانتشار منسق يبقي فرص الهجوم مشتعلة.',
        en: 'Bobby Fischer’s famous defense, met by a broad pawn center and harmonious piece development.',
      },
      moves: [
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحرس المربعات الوسطية ويمهد لطرد حصان الأبيض أو تأمين البيدق.',
            en: 'A prophylactic push preparing to keep Black’s extra pawn guarded.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يبني الأبيض ثنائياً بيدقياً مثالياً في قلب الرقعة.',
            en: 'Establishes the dream two-pawn center cleanly.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتمتلك وسط الرقعة بالكامل.',
            en: 'Push your queen pawn two squares to establish a dominant central duo.',
          },
        },
        {
          san: 'g5',
          style: 'aggressive',
          explanation: {
            ar: 'يدعم الأسود البيدق الإضافي ويهدد بدفع الحصان.',
            en: 'Black clings to the extra pawn and threatens to kick your knight.',
          },
        },
        {
          san: 'h4',
          style: 'aggressive',
          explanation: {
            ar: 'يقوّض الأبيض سلسلة بيادق الأسود المتقدمة فوراً.',
            en: 'Immediately undermines Black’s overextended kingside pawn chain.',
          },
          quizHint: {
            ar: 'اضرب سلسلة بيادق الخصم المتقدمة ببيدق حافة جناح الملك.',
            en: 'Undermine Black’s ambitious flank chain using your rook pawn.',
          },
        },
        {
          san: 'g4',
          style: 'aggressive',
          explanation: {
            ar: 'يواصل الأسود الاندفاع لمطاردة الحصان.',
            en: 'Black drives the knight forward aggressively.',
          },
        },
        {
          san: 'Ng1',
          style: 'flexible',
          explanation: {
            ar: 'انسحاب ذكي يعيد الحصان للمشاركة لاحقاً ويهاجم البيدق المكشوف بالفيل والوزير.',
            en: 'Subtle retreat keeping the kingside open to undermine Black’s loose pawn chain.',
          },
          quizHint: {
            ar: 'أعد حصانك بهدوء إلى الخلف ليبقى طريق فيلك والضغط على البيدق الإضافي مفتوحاً.',
            en: 'Drop the knight calmly back to its home post so your bishop can target the loose pawn.',
          },
        },
        {
          san: 'Qf6',
          style: 'tactical',
          explanation: {
            ar: 'يدافع الأسود عن بيادقه ويضغط على وسط الأبيض.',
            en: 'Black defends the pawn and eyes central pressure.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط يحمي الوسط ويهيئ لمناورة الحصان نحو الهجوم.',
            en: 'Energetic development overprotecting the center with attacking jump ideas.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لحماية وسطك وتعزيز الضغط الهجومي.',
            en: 'Develop your queenside knight to guard your center and prepare tactical jumps.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يمنع الأسود اختراق حصان الأبيض لقلب معسكره.',
            en: 'Black takes away the central outpost square.',
          },
        },
        {
          san: 'Nge2',
          style: 'positional',
          explanation: {
            ar: 'يستعد الأبيض لاستعادة البيدق بوضوح مع تفوق هيكلي ملموس.',
            en: 'Prepares to reclaim the gambit pawn smoothly while activating the rook.',
          },
          quizHint: {
            ar: 'أعد إخراج حصان جناح الملك نحو الوسط ليحاصر البيدق الإضافي.',
            en: 'Re-develop your kingside knight modestly toward the center to surround Black’s extra pawn.',
          },
        },
      ],
    },
    {
      lineId: 'kga-modern-d5',
      title: {
        ar: 'الدفاع الحديث (3... d5)',
        en: 'Modern Defense (3... d5)',
      },
      whiteSystemLabel: {
        ar: '3... d5',
        en: '3... d5',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'يعيد الأسود البيدق لفتح الوسط بسرعة، فيواجهه الأبيض بتطوير أسرع وضغط مستمر على الملك.',
        en: 'Black returns the pawn early for counterplay; White relies on faster development and open central pressure.',
      },
      moves: [
        {
          san: 'd5',
          style: 'balanced',
          explanation: {
            ar: 'أكثر الحلول عملية للأسود: يحطم الوسط فوراً.',
            en: 'Black’s healthiest modern equalizer, hitting the center right away.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يفتح خطوط الهجوم في وسط الرقعة.',
            en: 'Opens central lines cleanly for swift piece activation.',
          },
          quizHint: {
            ar: 'خذ بيدق الخصم الوسطي لفتح الخطوط لقطعك النشيطة.',
            en: 'Capture Black’s central pawn to open lines for your pieces.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يستهدف الأسود استعادة البيدق مع التطوير.',
            en: 'Black develops while aiming to recover the pawn.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'تطوير نشط يحمي البيدق ويستعد للتبييت السريع.',
            en: 'Active development shielding the pawn and readying castling.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح ليحمي البيدق الإضافي ويصوّب على جناح الملك.',
            en: 'Develop your light-squared bishop actively toward Black’s kingside.',
          },
        },
        {
          san: 'Nxd5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بحصان متمركز.',
            en: 'Black retrieves the pawn with a central knight.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويشغل الرخ فوراً على العمود المفتوح.',
            en: 'Castles swiftly and unleashes the rook straight down the open file.',
          },
          quizHint: {
            ar: 'بادر بالتبييت القصير لتأمين ملكك وتشغيل رخك على العمود المفتوح.',
            en: 'Castle kingside swiftly to shelter your king and activate your rook.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود التطوير نحو التبييت.',
            en: 'Black prepares to castle safely.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يستولي الأبيض على الوسط ويهيئ لاسترداد البيدق مع انتشار ممتاز.',
            en: 'Claims central space and prepares to regain the pawn with great harmony.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتمتلك الوسط وتفتح الطريق لفيلك المظلم.',
            en: 'Push your queen pawn two squares to seize central space and open your dark-squared bishop.',
          },
        },
      ],
    },
    {
      lineId: 'kga-classical-g5',
      title: {
        ar: 'المحاولة الكلاسيكية الجشعة (3... g5)',
        en: 'Classical Pawn-Grab (3... g5)',
      },
      whiteSystemLabel: {
        ar: '3... g5',
        en: '3... g5',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'عندما يتمسك الأسود بالبيدق الإضافي بعناد، يضرب الأبيض في الوسط والجناح معاً لفتح ملكه.',
        en: 'When Black greedily clings to the extra pawn, White tears open both center and kingside lines.',
      },
      moves: [
        {
          san: 'g5',
          style: 'aggressive',
          explanation: {
            ar: 'يدافع الأسود بشراسة عن البيدق مع إضعاف كبير حول ملكه.',
            en: 'Black defends greedily while seriously weakening the kingside.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يتجه فوراً نحو أضعف نقطة حول ملك الأسود مع تحضير التبييت.',
            en: 'Aims right at Black’s tenderest kingside pawn and clears castling.',
          },
          quizHint: {
            ar: 'طوّر فيلك الفاتح نحو وتر الهجوم الرئيسي ضد ملك خصمك.',
            en: 'Bring your light-squared bishop out targeting Black’s weak kingside square.',
          },
        },
        {
          san: 'g4',
          style: 'aggressive',
          explanation: {
            ar: 'يندفع الأسود لإرباك الحصان.',
            en: 'Black charges ahead chasing the knight.',
          },
        },
        {
          san: 'O-O',
          style: 'aggressive',
          explanation: {
            ar: 'جامبيت موزيو: تضحية جريئة جداً بالحصان مقابل هجوم عاصف على ملك مكشوف!',
            en: 'The daring Muzio Gambit: sacrifices the knight outright for a ferocious attack!',
          },
          quizHint: {
            ar: 'تجاهل تهديد الحصان وأمّن ملكك بالتبييت القصير لفتح هجوم مدمر بالرخ.',
            en: 'Ignore the knight threat and castle kingside to ignite a raging attack.',
          },
        },
        {
          san: 'gxf3',
          style: 'aggressive',
          explanation: {
            ar: 'يقبل الأسود التضحية في قلب العاصفة.',
            en: 'Black grabs the piece and braces for impact.',
          },
        },
        {
          san: 'Qxf3',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الوزير والرخ والفيل نقطة واحدة حول ملك الأسود المكشوف.',
            en: 'Queen, rook, and bishop converge menacingly on Black’s vulnerable king.',
          },
          quizHint: {
            ar: 'استعد البيدق بوزيرك لتضم كامل قوتك نحو العمود المفتوح.',
            en: 'Recapture with your queen to align queen, rook, and bishop down the attack file.',
          },
        },
        {
          san: 'Qf6',
          style: 'tactical',
          explanation: {
            ar: 'يحاول الأسود حماية النقطة الحساسة والدفاع عن ملكه.',
            en: 'Black defends the weak kingside target actively.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يُشتت وزير الأسود ويفتح كامل الطرق نحو الملك.',
            en: 'Deflects Black’s queen and blasts open lines straight toward the king.',
          },
          quizHint: {
            ar: 'ادفع بيدقك الوسطي للأمام لتشتّت وزير الخصم وتفتح الهجوم.',
            en: 'Push your central pawn forward to distract Black’s queen and open lines.',
          },
        },
      ],
    },
  ],
});

export const KINGS_GAMBIT_DECLINED_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'kings-gambit-declined',
  eco: 'C30 / C31',
  title: {
    ar: 'جامبيت الملك — المرفوض (2... Bc5 / 2... d5)',
    en: "King's Gambit — Declined (2... Bc5 / 2... d5)",
  },
  subtitle: {
    ar: '1. e4 e5 2. f4 (رفض التضحية) — خطط بالأبيض',
    en: "1. e4 e5 2. f4 (Declined) — White Repertoire",
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة رفض جامبيت الملك بالأبيض!',
      en: "Welcome to facing the King's Gambit Declined!",
    },
    coreIdea: {
      ar: 'عندما يرفض الأسود البيدق بالفيل الكلاسيكي أو بهجوم فالكبير المضاد، يحافظ الأبيض على ضغطه الوسطي ويبني هجوماً منظماً بأقل قدر من المخاطر.',
      en: 'Whether Black declines classically with the bishop or counter-strikes with Falkbeer, White stays disciplined, claims the center, and gains smooth initiative.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر لقلب الرقعة.',
        en: 'Immediate central claim opening your lines.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل الوسط.',
        en: 'Push your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل يؤمن موطئ قدم بالوسط.',
        en: 'Black matches your central pawn.',
      },
    },
    {
      san: 'f4',
      style: 'aggressive',
      explanation: {
        ar: 'يعرض بيدق الجناح لتحدي وسط الأسود فوراً.',
        en: 'Challenges Black’s central pawn immediately with the flank thrust.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوتين لتعرض التحدي في الوسط.',
        en: 'Push your flanking kingside pawn two squares to challenge Black’s center.',
      },
    },
  ],
  lines: [
    {
      lineId: 'kgd-classical-bc5',
      title: {
        ar: 'الرفض الكلاسيكي (2... Bc5)',
        en: 'Classical Decline (2... Bc5)',
      },
      whiteSystemLabel: {
        ar: '2... Bc5 الكلاسيكي',
        en: '2... Bc5 Classical',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'يرفض الأسود ويمنع التبييت القصير مؤقتاً، فيطور الأبيض بسلاسة ويستولي على وسط الرقعة.',
        en: 'Black declines to block kingside castling; White develops smoothly and wins the central battle.',
      },
      moves: [
        {
          san: 'Bc5',
          style: 'balanced',
          explanation: {
            ar: 'يراقب وتر الملك ويمنع الأبيض من التبييت مؤقتاً.',
            en: 'Aims along the diagonal to discourage immediate castling.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يمنع كش الوزير ويهاجم بيدق وسط الأسود فوراً.',
            en: 'Covers the dangerous diagonal and attacks Black’s center pawn.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك لتهاجم بيدق وسط الخصم وتصد التهديدات المبكرة.',
            en: 'Develop your kingside knight to attack Black’s central pawn safely.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحمي الأسود بيدقه بصلابة.',
            en: 'Black defends the pawn solidly.',
          },
        },
        {
          san: 'c3',
          style: 'positional',
          explanation: {
            ar: 'يهيئ لاندفاع مركزي قوي يطيح بتوازن الأسود.',
            en: 'Prepares a powerful central pawn break to challenge the active bishop.',
          },
          quizHint: {
            ar: 'حرك بيدق الجناح خطوة واحدة للتحضير لدعم دفعة وسطية قوية.',
            en: 'Make a quiet queenside pawn push to prepare central expansion.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يضغط الأسود على بيدق ملك الأبيض.',
            en: 'Black counters against your king pawn.',
          },
        },
        {
          san: 'fxe5',
          style: 'aggressive',
          explanation: {
            ar: 'يكسب مساحة ويجهز للسيطرة الوسطية بتطوير سلس.',
            en: 'Simplifies centrally to prepare a forceful central pawn advance.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط ببيدق الجناح لتجبر خصمك على التفاعل.',
            en: 'Capture Black’s central pawn with your flank pawn to win central initiative.',
          },
        },
        {
          san: 'dxe5',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأسود الالتقاط مع فتح العمود الأوسط.',
            en: 'Black recaptures opening the central file.',
          },
        },
        {
          san: 'Nxe5',
          style: 'tactical',
          explanation: {
            ar: 'يستولي الأبيض على بيدق الوسط مع الحذر التام من تكتيكات العودة.',
            en: 'Snags the center pawn cleanly while staying solid.',
          },
          quizHint: {
            ar: 'خذ البيدق الوسطي الذي أصبح مكشوفاً بحصانك النشيط.',
            en: 'Take the undefended central pawn right away with your knight.',
          },
        },
      ],
    },
    {
      lineId: 'kgd-falkbeer-counter',
      title: {
        ar: 'جامبيت فالكبير المضاد (2... d5)',
        en: 'Falkbeer Countergambit (2... d5)',
      },
      whiteSystemLabel: {
        ar: '2... d5 فالكبير',
        en: '2... d5 Falkbeer',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'رد جريء يحاول إرباك الأبيض، لكن بالتقاط البيدق الصحيح يبقى الأبيض متفوقاً هيكلياً وواضح الخطط.',
        en: 'An ambitious countergambit; accurate capturing nets White a sound, well-coordinated advantage.',
      },
      moves: [
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الأسود الوسط فوراً لانتزاع المبادرة.',
            en: 'Black strikes the center to snatch the initiative early.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'الخيار الأدق نظرياً: يأخذ البيدق الصحيح ويحافظ على المرونة.',
            en: 'The soundest theoretical capture keeping central control intact.',
          },
          quizHint: {
            ar: 'التقط البيدق المتقدم ببيدقك الوسطي دون أن تسقط في إرباك التضحية.',
            en: 'Capture Black’s thrust with your central pawn rather than the flank pawn.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يقيّد الأسود مربع تطوير حصان الأبيض مؤقتاً.',
            en: 'Cramping wedge trying to hinder natural knight development.',
          },
        },
        {
          san: 'd3',
          style: 'positional',
          explanation: {
            ar: 'يهاجم البيدق المزعج فوراً ويفسح الطريق للفيل.',
            en: 'Immediately chips away at Black’s cramping wedge pawn.',
          },
          quizHint: {
            ar: 'تحدَّ البيدق المتقدم فوراً بدفعة هادئة لبيدق الوزير.',
            en: 'Undermine the annoying cramping pawn straight away with your queen pawn.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطوّر الأسود حصانه لحماية البيدق.',
            en: 'Black develops to shore up the advanced pawn.',
          },
        },
        {
          san: 'dxe4',
          style: 'balanced',
          explanation: {
            ar: 'يزيل الإزعاج بالكامل ويخرج بميزة بيدق ملموسة.',
            en: 'Eliminates the wedge pawn cleanly, banking an extra pawn.',
          },
          quizHint: {
            ar: 'التقط البيدق المزعج لتفك الازدحام وتكسب تفوقاً مادياً واضحاً.',
            en: 'Capture the wedge pawn to free your pieces with extra material.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود بيدقاً مع بقاء الأبيض بوضعية أسهل للتطوير.',
            en: 'Black grabs a pawn back while White enjoys smoother development.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يضغط على الحصان المتقدم ويحضر لتأمين الملك بسرعة.',
            en: 'Challenges the centralized knight and gets ready to castle.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتهاجم حصان الخصم المتقدم وتجهز التبييت.',
            en: 'Develop your kingside knight to contest Black’s active knight and prepare castling.',
          },
        },
      ],
    },
    {
      lineId: 'kgd-nimzowitsch-d6',
      title: {
        ar: 'الدفاع الهادئ (2... d6)',
        en: 'Solid Declined (2... d6)',
      },
      whiteSystemLabel: {
        ar: '2... d6',
        en: '2... d6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'رفض حذر يمنح الأبيض تطوير فيل وحصان سلساً مع ضغط مبكر ومستقر في وسط الرقعة.',
        en: 'A cautious refusal handing White easy classical development and lasting central initiative.',
      },
      moves: [
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يدعم البيدق الوسطي ويحافظ على بنية حذرة.',
            en: 'Cautiously defends the center while avoiding sharp tactical lines.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي يبقي كل خيارات الهجوم والتبييت مفتوحة.',
            en: 'Natural development keeping all central and kingside options alive.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك لتواصل التعبئة بانسجام تام.',
            en: 'Develop your kingside knight to continue smooth piece mobilization.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأسود حصانه لحماية الوسط.',
            en: 'Black brings out the knight to bolster the center.',
          },
        },
        {
          san: 'Bb5',
          style: 'positional',
          explanation: {
            ar: 'يثبّت الحصان المدافع ويضغط مباشرة على وسط الأسود.',
            en: 'Pins the defender cleanly to step up pressure on Black’s center.',
          },
          quizHint: {
            ar: 'طوّر فيلك الفاتح لتثبت حصان جناح الوزير وتقوّي سيطرتك.',
            en: 'Develop your light-squared bishop actively to pin Black’s queenside knight.',
          },
        },
        {
          san: 'Bd7',
          style: 'solid',
          explanation: {
            ar: 'يفك الأسود التثبيت بهدوء.',
            en: 'Black calmly breaks the pin.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سلس يسبق به الأبيض خصمه ويجهز لفرض خطته.',
            en: 'Brings out the last minor piece while securing central control.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير لتكتمل تعبئة قطعك الخفيفة.',
            en: 'Develop your queenside knight to harmonize your entire army.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود تطوير جناح الملك.',
            en: 'Black finishes kingside knight development.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يسبق الأبيض إلى الأمان ويشرك الرخ في دعم الهجوم.',
            en: 'Castles cleanly and activates the rook right behind the f-pawn.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتدخل الرخ في العمود النشيط.',
            en: 'Castle kingside safely to activate your rook behind the flank push.',
          },
        },
      ],
    },
  ],
});

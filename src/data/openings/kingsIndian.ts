import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const KID_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'kid-classical',
  eco: 'E90–E99',
  title: {
    ar: 'الهندي للملك — التفريعة الكلاسيكية',
    en: "King's Indian — Classical Variation",
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5',
    en: "1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 — Black Counterattack",
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الهندي للملك الكلاسيكي!',
      en: "Welcome to the Classical King's Indian Defense!",
    },
    coreIdea: {
      ar: 'اترك للأبيض مساحة مؤقتة في الوسط ثم اضرب في قلبه بالبيدق، وأطلق عاصفة بيادق شرسة في جناح الملك عند انغلاق المركز.',
      en: 'Grant White temporary central space, strike back immediately with your king pawn, and unleash a roaring kingside pawn storm once the center locks.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط.',
        en: 'White claims central space.',
      },
    },
    {
      san: 'Nf6',
      style: 'flexible',
      explanation: {
        ar: 'رد مرن يمنع احتلال الوسط بحرية ويجهز للأنظمة الهندية.',
        en: 'Flexible Indian development guarding the center.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لمنع خصمك من التوسع السهل في الوسط.',
        en: 'Develop your kingside knight to curb White’s free central expansion.',
      },
    },
    {
      san: 'c4',
      style: 'aggressive',
      explanation: {
        ar: 'يكسب الأبيض مساحة إضافية في الوسط.',
        en: 'White expands aggressively in the center.',
      },
    },
    {
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'الدفاع الهندي للملك: تحضير الفيانشيتو على الوتر الطويل.',
        en: "The King's Indian: prepares to fianchetto the dark-squared bishop.",
      },
      quizHint: {
        ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
        en: 'Prepare a kingside fianchetto along the long dark diagonal.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يبسط الأبيض سيطرته تمهيداً لبناء الوسط الكامل.',
        en: 'White prepares to erect a huge pawn center.',
      },
    },
    {
      san: 'Bg7',
      style: 'positional',
      explanation: {
        ar: 'فيل الهندي للملك الجبار على الوتر الطويل.',
        en: 'The mighty Indian bishop takes command of the long diagonal.',
      },
      quizHint: {
        ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على وسط خصمك.',
        en: 'Fianchetto your dark-squared bishop onto the long diagonal.',
      },
    },
    {
      san: 'e4',
      style: 'aggressive',
      explanation: {
        ar: 'يبني الأبيض المركز الثلاثي الكامل.',
        en: 'White establishes a broad three-pawn center.',
      },
    },
    {
      san: 'd6',
      style: 'solid',
      explanation: {
        ar: 'يمنع تقدم بيدق وسط الأبيض ويحضّر للضربة المضادة.',
        en: 'Blocks White’s central push and readies counter-strikes.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوة واحدة لتوقف تقدم خصمك وتفتح لفيلك الفاتح.',
        en: 'Advance your queen pawn one square to stop White pushing further.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'انتشار طبيعي للأبيض.',
        en: 'Natural kingside knight development.',
      },
    },
    {
      san: 'O-O',
      style: 'solid',
      explanation: {
        ar: 'يؤمّن الأسود ملكه مبكراً قبل إشعال المعركة الوسطية.',
        en: 'Black safeguards the king before lighting up the center.',
      },
      quizHint: {
        ar: 'أمّن ملكك بالتبييت القصير قبل البدء بالضربات الوسطية.',
        en: 'Castle kingside swiftly before launching central counterplay.',
      },
    },
    {
      san: 'Be2',
      style: 'solid',
      explanation: {
        ar: 'التفريعة الكلاسيكية: استعداد هادئ للتبييت.',
        en: 'The Classical Variation: calm preparation to castle.',
      },
    },
    {
      san: 'e5',
      style: 'aggressive',
      explanation: {
        ar: 'الضربة القلبية للدفاع الهندي! تهاجم مركز الأبيض مباشرة.',
        en: "The heart of the King's Indian! Strikes White’s center directly.",
      },
      quizHint: {
        ar: 'اضرب وسط خصمك بدفعة جريئة لبيدق الملك بعد أن أمّنت ملكك.',
        en: 'Strike White’s center boldly with your king pawn now that your king is safe.',
      },
    },
  ],
  lines: [
    {
      lineId: 'kid-classical-mar-del-plata',
      title: {
        ar: 'مار ديل بلاتا — الهجوم العاصف (7. O-O)',
        en: 'Mar del Plata Attack (7. O-O)',
      },
      whiteSystemLabel: {
        ar: '7. O-O مار ديل بلاتا',
        en: '7. O-O Mar del Plata',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'تأمين إغلاق الوسط ثم سحب الحصان لفتح طريق عاصفة بيادق ملكية لا تُرحم.',
        en: 'Provoke a locked center, slide the knight away, and launch a thunderous kingside pawn storm.',
      },
      moves: [
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض قبل حسم الوسط.',
            en: 'White castles short keeping center tension.',
          },
        },
        {
          san: 'Nc6',
          style: 'aggressive',
          explanation: {
            ar: 'يزيد الضغط مباشرة لإرغام الأبيض على إغلاق الوسط.',
            en: 'Directly pressures the central pawn to coax White into closing the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتضغط على بيدق خصمك المركزي وتجبره على إغلاق الوسط.',
            en: 'Develop your queenside knight to pile pressure onto White’s center pawn.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يغلق الأبيض الوسط وتبدأ معركة الجناحين المشتعلة.',
            en: 'Closes the center launching the famed opposite-wing race.',
          },
        },
        {
          san: 'Ne7',
          style: 'positional',
          explanation: {
            ar: 'يبتعد الحصان نحو جناح الملك ليشارك في الهجوم القادم.',
            en: 'Tucks the knight toward the kingside to reinforce the storm.',
          },
          quizHint: {
            ar: 'اسحب الحصان المهدد نحو جناح الملك ليشارك في هجومك المرتقب.',
            en: 'Retreat the attacked knight toward the kingside to aid your attack.',
          },
        },
        {
          san: 'Ne1',
          style: 'positional',
          explanation: {
            ar: 'يُحضّر الأبيض لاندفاعه السريع في جناح الوزير.',
            en: 'White shifts pieces to fuel a queenside break.',
          },
        },
        {
          san: 'Nd7',
          style: 'aggressive',
          explanation: {
            ar: 'الخطوة المفتاحية! تفسح الطريق لبيدق جناح الملك بالانطلاق فوراً.',
            en: 'The signature maneuver! Clears the path for the devastating flank pawn advance.',
          },
          quizHint: {
            ar: 'اسحب حصان جناح الملك للخلف لتفتح طريق البيدق الهجومي بجانبك.',
            en: 'Step your kingside knight back to clear the path for your attacking flank pawn.',
          },
        },
        {
          san: 'Be3',
          style: 'positional',
          explanation: {
            ar: 'يدعم الأبيض وسطه وجناحه.',
            en: 'White fortifies the queenside break.',
          },
        },
        {
          san: 'f5',
          style: 'aggressive',
          explanation: {
            ar: 'انطلاقة الهجوم الكلاسيكي لـمار ديل بلاتا ضد ملك الأبيض!',
            en: 'Launches the roaring Mar del Plata kingside attack against White’s king!',
          },
          quizHint: {
            ar: 'أطلق هجومك المضاد فوراً بدفع بيدق جناح الملك الذي حرّرته.',
            en: 'Launch your kingside pawn storm with the pawn you just cleared.',
          },
        },
      ],
    },
    {
      lineId: 'kid-classical-exchange',
      title: {
        ar: 'تفريعة التبادل الكلاسيكية (7. dxe5)',
        en: 'Classical Exchange Line (7. dxe5)',
      },
      whiteSystemLabel: {
        ar: '7. dxe5 التبادل',
        en: '7. dxe5 Exchange',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'قبول مبادلة الوزراء وتأمين السيطرة على عمود الملك والقفزة القوية بالحصان.',
        en: 'Welcome the queen trade, activate the rook immediately, and dominate the open central square.',
      },
      moves: [
        {
          san: 'dxe5',
          style: 'solid',
          explanation: {
            ar: 'يبادل الأبيض لإبطاء الهجوم الملكي ودخول نهاية هادئة.',
            en: 'White simplifies seeking a calm endgame edge.',
          },
        },
        {
          san: 'dxe5',
          style: 'solid',
          explanation: {
            ar: 'استعادة نظيفة تحافظ على عمود الوزير المفتوح.',
            en: 'Clean recapture opening the queen file.',
          },
          quizHint: {
            ar: 'استعد البيدق ببيدق الوسط لتبقي عمود الوزير مفتوحاً لرخك.',
            en: 'Recapture with your central pawn to open the central file.',
          },
        },
        {
          san: 'Qxd8',
          style: 'solid',
          explanation: {
            ar: 'يزيل الأبيض الوزراء.',
            en: 'White exchanges queens.',
          },
        },
        {
          san: 'Rxd8',
          style: 'balanced',
          explanation: {
            ar: 'يحتل الرخ العمود المفتوح بنشاط كامل.',
            en: 'Immediately takes command of the open file.',
          },
          quizHint: {
            ar: 'استعد الوزير برخك لتسيطر على العمود المفتوح فوراً.',
            en: 'Recapture the queen with your rook to control the open file.',
          },
        },
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض مضايقة الرخ وتهديد التوغل بالحصان.',
            en: 'White threatens central knight invasion against the rook.',
          },
        },
        {
          san: 'Re8',
          style: 'solid',
          explanation: {
            ar: 'خطوة وقائية هادئة تحفظ الرخ وتبقي التوازن تاماً.',
            en: 'Calmly sidesteps threats while defending the back-rank tension.',
          },
          quizHint: {
            ar: 'اسحب رخك المهدد بهدوء إلى عمود آمن يدعم وسطك.',
            en: 'Slide your rook calmly aside to sidestep threats and guard the center.',
          },
        },
        {
          san: 'Nd5',
          style: 'aggressive',
          explanation: {
            ar: 'يقتحم الأبيض مربعاً مزعجاً مهدداً بنقاط متفرقة.',
            en: 'White leaps into the central outpost targeting forks.',
          },
        },
        {
          san: 'Nxd5',
          style: 'solid',
          explanation: {
            ar: 'يزيل أخطر قطعة مهاجمة فوراً ليبقي موقفاً صلباً تماماً ومكافئاً.',
            en: 'Eliminates White’s aggressive knight cleanly for effortless equality.',
          },
          quizHint: {
            ar: 'تخلّص فوراً من حصان خصمك المتوغل بتبادله بحصانك.',
            en: 'Neutralize White’s invading knight immediately by capturing it.',
          },
        },
      ],
    },
    {
      lineId: 'kid-classical-petrosian',
      title: {
        ar: 'نظام بتروسيان المغلق (7. d5)',
        en: 'Petrosian System (7. d5)',
      },
      whiteSystemLabel: {
        ar: '7. d5 بتروسيان',
        en: '7. d5 Petrosian',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'الوقاية ضد تمدد الأبيض على الجناح ثم إزعاج الفيل وإعادة توجيه الحصان والوزير.',
        en: 'Restrain White’s queenside expansion, kick the pinning bishop, and prepare flexible wing breaks.',
      },
      moves: [
        {
          san: 'd5',
          style: 'positional',
          explanation: {
            ar: 'يغلق الأبيض الوسط مبكراً لتقليل هجوم الأسود.',
            en: 'Closes the center early aiming to clamp down on Black.',
          },
        },
        {
          san: 'a5',
          style: 'positional',
          explanation: {
            ar: 'يثبّت مربع ارتكاز ممتاز لحصان جناح الوزير ويمنع توسع الأبيض.',
            en: 'Carves an ideal outpost for the queenside knight and slows White’s wing play.',
          },
          quizHint: {
            ar: 'اكبح توسّع خصمك في جناح الوزير وحضّر مربعاً ممتازاً لحصانك.',
            en: 'Clamp down on White’s queenside flank and prepare a knight outpost.',
          },
        },
        {
          san: 'Bg5',
          style: 'positional',
          explanation: {
            ar: 'نظام بتروسيان: ربط وقائي يعرقل هجوم جناح الملك.',
            en: 'The Petrosian pin restricting Black’s natural kingside counterplay.',
          },
        },
        {
          san: 'h6',
          style: 'aggressive',
          explanation: {
            ar: 'يطالب الفيل بتحديد مكانه فوراً.',
            en: 'Immediately questions the pinning bishop.',
          },
          quizHint: {
            ar: 'اطلب فيل خصمك المزعج بخطوة بيدقية على طرف جناح الملك.',
            en: 'Challenge White’s pinning bishop with your edge kingside pawn.',
          },
        },
        {
          san: 'Bh4',
          style: 'positional',
          explanation: {
            ar: 'يحافظ الأبيض على الربط.',
            en: 'White maintains the pin.',
          },
        },
        {
          san: 'Na6',
          style: 'positional',
          explanation: {
            ar: 'ينشر الحصان متجهاً إلى المربع الذهبي الذي حجزه البيدق.',
            en: 'Heads straight for the outpost secured earlier.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير عبر الحافة تمهيداً لاحتلال مربع الارتكاز.',
            en: 'Develop your queenside knight via the rim toward its prized outpost.',
          },
        },
        {
          san: 'Nd2',
          style: 'positional',
          explanation: {
            ar: 'يدعم الأبيض وسطه ويهيئ لخطة جناح الوزير.',
            en: 'Prophylactically steps back to reinforce central squares.',
          },
        },
        {
          san: 'Qe8',
          style: 'flexible',
          explanation: {
            ar: 'يفك الربط بذكاء ويجهّز لدفع البيدق وإعادة تنظيم القطع بأعلى كفاءة.',
            en: 'Unpins cleverly while preparing a flexible central or kingside break.',
          },
          quizHint: {
            ar: 'حرّر وزيرك من الربط بخطوة هادئة تفتح طريق هجومك القادم.',
            en: 'Break the pin calmly with your queen to prepare your flank counterplay.',
          },
        },
      ],
    },
  ],
});

export const KID_SAMISCH_FOUR_PAWNS_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'kid-samisch-four-pawns',
    eco: 'E76–E89',
    title: {
      ar: 'الهندي للملك — ساميش وهجوم البيادق الأربعة',
      en: "King's Indian — Sämisch & Four Pawns",
    },
    subtitle: {
      ar: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 — ضد الأنظمة الشرسة',
      en: "1. d4 Nf6 2. c4 g6 — Meeting 5. f3 & 5. f4",
    },
    userColor: 'black',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في مواجهة أنظمة ساميش والبيادق الأربعة!',
        en: "Welcome to fighting the Sämisch & Four Pawns Attack!",
      },
      coreIdea: {
        ar: 'عندما يمدّ الأبيض بيادقه بشكل مفرط، يتعين علينا تقويض هذا الجدار فوراً بضربات سريعة من جناح الوزير أو الوسط لفضح الفراغات خلفه.',
        en: 'When White overextends with aggressive kingside pawns, undermine the fragile structure right away with crisp central and wing strikes.',
      },
    },
    trunkMoves: [
      {
        san: 'd4',
        style: 'balanced',
        explanation: {
          ar: 'يحتل الأبيض الوسط.',
          en: 'White claims central space.',
        },
      },
      {
        san: 'Nf6',
        style: 'flexible',
        explanation: {
          ar: 'انتشار مرن للهندي للملك.',
          en: 'Flexible Indian development.',
        },
        quizHint: {
          ar: 'طوّر حصان جناح الملك لمنع خصمك من التوسع السهل في الوسط.',
          en: 'Develop your kingside knight to curb White’s free central expansion.',
        },
      },
      {
        san: 'c4',
        style: 'aggressive',
        explanation: {
          ar: 'مساحة إضافية للأبيض.',
          en: 'White expands centrally.',
        },
      },
      {
        san: 'g6',
        style: 'positional',
        explanation: {
          ar: 'تحضير فيانشيتو الهندي.',
          en: 'Prepares the fianchetto.',
        },
        quizHint: {
          ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
          en: 'Prepare a kingside fianchetto along the long dark diagonal.',
        },
      },
      {
        san: 'Nc3',
        style: 'balanced',
        explanation: {
          ar: 'تطوير الحصان ودعم التمدد.',
          en: 'Develops supporting central expansion.',
        },
      },
      {
        san: 'Bg7',
        style: 'positional',
        explanation: {
          ar: 'ينشر الفيل على الوتر الطويل.',
          en: 'Places the bishop on the long diagonal.',
        },
        quizHint: {
          ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على وسط خصمك.',
          en: 'Fianchetto your dark-squared bishop onto the long diagonal.',
        },
      },
      {
        san: 'e4',
        style: 'aggressive',
        explanation: {
          ar: 'مركز كامل للأبيض.',
          en: 'White builds a broad center.',
        },
      },
      {
        san: 'd6',
        style: 'solid',
        explanation: {
          ar: 'يقيد حركة وسط الأبيض ويجهز للتبييت.',
          en: 'Controls central advance ahead of castling.',
        },
        quizHint: {
          ar: 'ادفع بيدق الوزير خطوة واحدة لتوقف تقدم خصمك وتفتح لفيلك الفاتح.',
          en: 'Advance your queen pawn one square to stop White pushing further.',
        },
      },
    ],
    lines: [
      {
        lineId: 'kid-samisch-e5',
        title: {
          ar: 'هجوم ساميش (5. f3) — الضربة المركزية (6... e5)',
          en: 'Sämisch 5. f3 — Central Break (6... e5)',
        },
        whiteSystemLabel: {
          ar: '5. f3 ساميش',
          en: '5. f3 Sämisch',
        },
        blackStyle: 'aggressive',
        summary: {
          ar: 'تقويض الوسط فوراً بعد إغلاقه وفتح خطوط سريعة لمهاجمة ملك الأبيض في جناح الوزير.',
          en: 'Lock the center and open the wing quickly to launch counterplay against White’s king.',
        },
        moves: [
          {
            san: 'f3',
            style: 'solid',
            explanation: {
              ar: 'نظام ساميش! يثبت الوسط ويمهد لهجوم شرس في جناح الملك.',
              en: 'The Sämisch! Reinforces the center solidly and primes a kingside pawn storm.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأسود ملكه مبكراً.',
              en: 'Black castles early safely.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير قبل البدء بضرب الوسط.',
              en: 'Castle short before striking back in the center.',
            },
          },
          {
            san: 'Be3',
            style: 'positional',
            explanation: {
              ar: 'يحضر الأبيض للبطارية الهجومية والتبييت الطويل.',
              en: 'White prepares a battery and queenside castling.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            branchChoiceSummary: {
              ar: 'كسر ساميش الكلاسيكي: يجبر الأبيض على تحديد وسطه ويفتح جناح الوزير لهجوم مضاد.',
              en: 'Classic break: forces White to commit the center while opening wing counterplay.',
            },
            explanation: {
              ar: 'تحدٍّ مباشر لمركز ساميش المتراص.',
              en: 'Direct challenge to White’s fortified center.',
            },
            quizHint: {
              ar: 'اضرب وسط خصمك مباشرة ببيدق الملك لإرباك ترتيبه الهجومي.',
              en: 'Challenge White’s fortified center with a bold king pawn strike.',
            },
          },
          {
            san: 'd5',
            style: 'positional',
            explanation: {
              ar: 'يغلق الأبيض الوسط.',
              en: 'White closes the center.',
            },
          },
          {
            san: 'c6',
            style: 'aggressive',
            explanation: {
              ar: 'تبدأ خطة فتح جناح الوزير لمواجهة التبييت الطويل المرتقب.',
              en: 'Starts opening the queenside right toward White’s likely king shelter.',
            },
            quizHint: {
              ar: 'ابدأ تفكيك وسط خصمك وتحضير فتح جناح الوزير بخطوة بيدقية قصيرة.',
              en: 'Undermine White’s center and start opening queenside files.',
            },
          },
          {
            san: 'Qd2',
            style: 'aggressive',
            explanation: {
              ar: 'يكمل الأبيض تشكيل البطارية الهجومية.',
              en: 'Completes the menacing attacking battery.',
            },
          },
          {
            san: 'cxd5',
            style: 'tactical',
            explanation: {
              ar: 'يفجر الأسود عمود جناح الوزير فوراً.',
              en: 'Blasts open the queenside file immediately.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح لتفتح عموداً نشطاً تجاه جناح وزير خصمك.',
              en: 'Capture White’s central pawn to open a file toward the queenside.',
            },
          },
          {
            san: 'cxd5',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض بالبيدق.',
              en: 'White recaptures maintaining space.',
            },
          },
          {
            san: 'a6',
            style: 'aggressive',
            explanation: {
              ar: 'يمهد لعاصفة بيادق سريعة في جناح الوزير تعادل هجوم الأبيض.',
              en: 'Readies a swift queenside pawn expansion countering White’s attack.',
            },
            quizHint: {
              ar: 'مهّد لتوسع سريع في جناح الوزير بدفعة بيدقية على الطرف.',
              en: 'Prepare a fast queenside pawn advance with an edge pawn move.',
            },
          },
        ],
      },
      {
        lineId: 'kid-samisch-c5',
        title: {
          ar: 'هجوم ساميش (5. f3) — أسلوب بينوني (6... c5)',
          en: 'Sämisch 5. f3 — Benoni Counter (6... c5)',
        },
        whiteSystemLabel: {
          ar: '5. f3 ساميش',
          en: '5. f3 Sämisch',
        },
        blackStyle: 'tactical',
        summary: {
          ar: 'إضعاف الوسط الأبيض بمناورة الحصان النشطة واستثمار تباطؤ تطوير الأبيض.',
          en: 'Strike immediately from the flank to take advantage of White’s delayed development.',
        },
        moves: [
          {
            san: 'f3',
            style: 'solid',
            explanation: {
              ar: 'نظام ساميش القوي.',
              en: 'The Sämisch Variation.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'تأمين الملك أولاً.',
              en: 'Secures the king early.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير قبل البدء بضرب الوسط.',
              en: 'Castle short before striking back in the center.',
            },
          },
          {
            san: 'Be3',
            style: 'positional',
            explanation: {
              ar: 'تمهيد للبطارية الهجومية.',
              en: 'Readies White’s battery.',
            },
          },
          {
            san: 'c5',
            style: 'tactical',
            branchChoiceSummary: {
              ar: 'أسلوب بينوني الديناميكي: يفتح الوتر الطويل لفيلك فوراً ويضغط على المربعات الوسطية.',
              en: 'Benoni approach: cracks open your bishop’s long diagonal right away.',
            },
            explanation: {
              ar: 'ضربة حيوية تستغل أن حصان جناح الملك الأبيض لا يزال نائماً.',
              en: 'Sharp thrust exploiting White’s delayed kingside development.',
            },
            quizHint: {
              ar: 'اضرب وسط خصمك من جناح الوزير لتفتح وتر فيلك الطويل.',
              en: 'Challenge White’s center from the wing to unleash your long diagonal.',
            },
          },
          {
            san: 'Nge2',
            style: 'positional',
            explanation: {
              ar: 'يدعم الأبيض وسطه بمرونة.',
              en: 'White backs up the center flexibly.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يزيد الضغط التكتيكي على وسط الأبيض.',
              en: 'Piles tactical pressure on the center.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لمضاعفة الضغط على وسط خصمك.',
              en: 'Develop your queenside knight to pressure White’s center.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'يطالب الأبيض بالحصان ويكسب مساحة.',
              en: 'White advances attacking the knight.',
            },
          },
          {
            san: 'Ne5',
            style: 'tactical',
            explanation: {
              ar: 'قفزة نشطة تهدد بيدق جناح الوزير الأبيض وتعيق تنسيقه.',
              en: 'Active leap hitting White’s wing pawn directly!',
            },
            quizHint: {
              ar: 'اقفز بالحصان المهدد للأمام لمهاجمة بيدق جناح الوزير لدى خصمك.',
              en: 'Jump your attacked knight forward to hit White’s flank pawn.',
            },
          },
          {
            san: 'Ng3',
            style: 'solid',
            explanation: {
              ar: 'يدافع الأبيض ويجهز للتوسع.',
              en: 'White reshuffles keeping control.',
            },
          },
          {
            san: 'e6',
            style: 'aggressive',
            explanation: {
              ar: 'ضربة وسطية ثانية تفكك قمة بيادق الأبيض وتفتح الخطوط لفيلنا النشط!',
              en: 'Second sharp break shattering White’s central wedge and freeing lines!',
            },
            quizHint: {
              ar: 'هاجم رأس سلسلة بيادق خصمك بخطوة بيدقية قصيرة تفتح خطوطك.',
              en: 'Undermine the tip of White’s pawn wedge with a crisp pawn break.',
            },
          },
        ],
      },
      {
        lineId: 'kid-four-pawns-c5',
        title: {
          ar: 'هجوم البيادق الأربعة (5. f4) — تفكيك الجدار',
          en: 'Four Pawns Attack (5. f4) — Dismantling the Center',
        },
        whiteSystemLabel: {
          ar: '5. f4 البيادق الأربعة',
          en: '5. f4 Four Pawns',
        },
        blackStyle: 'tactical',
        summary: {
          ar: 'معاقبة التمدد المفرط بضربتين متتاليتين ثم السيطرة الفورية على العمود المفتوح.',
          en: 'Punish White’s overextension with twin pawn breaks and fierce rook pressure.',
        },
        moves: [
          {
            san: 'f4',
            style: 'aggressive',
            explanation: {
              ar: 'هجوم البيادق الأربعة! قوة ساحقة ظاهرياً لكنها تترك خلفها ثغرات كبيرة.',
              en: 'The Four Pawns Attack! Impressive space at the cost of glaring weaknesses.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'تأمين الملك أولاً قبل تفجير وسط الأبيض المتضخم.',
              en: 'Safe castling before blowing open White’s overextended center.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير قبل البدء بضرب الوسط.',
              en: 'Castle short before attacking White’s overextended center.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'يحاول الأبيض إكمال التطوير لتثبيت الجدار.',
              en: 'White races to support the massive pawn front.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'أول ضربة صارخة لتفكيك السلسلة البيدقية المتقدمة.',
              en: 'First sharp break testing White’s overextended pawns immediately.',
            },
            quizHint: {
              ar: 'اضرب وسط خصمك المتمدد فوراً بدفعة بيدقية في جناح الوزير.',
              en: 'Challenge White’s overextended center right away with your wing pawn.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'يمدد الأبيض سلسلته إلى أقصى حد.',
              en: 'White pushes even further forward.',
            },
          },
          {
            san: 'e6',
            style: 'aggressive',
            explanation: {
              ar: 'الضربة الثانية القاتلة على رأس الجدار المتقدم!',
              en: 'Second punishing break attacking the very tip of White’s chain!',
            },
            quizHint: {
              ar: 'واصل تفكيك وسط خصمك بضربة بيدقية وسطية ثانية ضد رأس سلسلته.',
              en: 'Hammer White’s pawn center again with a second pawn break.',
            },
          },
          {
            san: 'Be2',
            style: 'solid',
            explanation: {
              ar: 'يسرع الأبيض نحو التبييت قبل انهيار وسطه.',
              en: 'White scrambles to castle safely.',
            },
          },
          {
            san: 'exd5',
            style: 'tactical',
            explanation: {
              ar: 'يفجر العمود الأوسط تجاه ملك الأبيض المتأخر.',
              en: 'Rips open the central file right against White’s uncastled king.',
            },
            quizHint: {
              ar: 'التقط البيدق المتقدم لتفتح العمود الأوسط تجاه ملك خصمك.',
              en: 'Capture White’s central pawn to crack open the central file.',
            },
          },
          {
            san: 'cxd5',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض بالبيدق.',
              en: 'White recaptures.',
            },
          },
          {
            san: 'Re8',
            style: 'aggressive',
            explanation: {
              ar: 'احتلال صاعق للعمود المفتوح يهدد بيدق الوسط ويفرض ضغطاً هائلاً!',
              en: 'Seizes the open central file directly, pinning and blasting White’s center!',
            },
            quizHint: {
              ar: 'ضع رخك في العمود المفتوح فوراً لتضغط على بيدق الوسط وملك خصمك.',
              en: 'Plant your rook on the open central file to pressure White’s center and king.',
            },
          },
        ],
      },
    ],
  });

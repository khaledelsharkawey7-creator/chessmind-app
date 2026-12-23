import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const SCOTCH_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'scotch-classical',
  eco: 'C45',
  title: {
    ar: 'الإسكتلندي — التفريعة الكلاسيكية (4... Bc5)',
    en: 'Scotch Game — Classical Variation (4... Bc5)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 — خطط بالأبيض',
    en: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الافتتاح الإسكتلندي الكلاسيكي بالأبيض!',
      en: 'Welcome to the Classical Scotch Game for White!',
    },
    coreIdea: {
      ar: 'فتح الوسط مبكراً للحصول على مساحة ونشاط فوري للقطع، مع اختيار بين الدفاع المرن عن الحصان، أو سحبه لتقييد فيل الأسود، أو تكسير بنية بيادقه.',
      en: 'Rip open the center early for immediate piece activity, choosing between defending the central knight, retreating to harass the bishop, or fracturing Black’s pawns.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر لقلب الرقعة وفتح طريق الفيل والوزير.',
        en: 'Claims central space immediately and frees the light-squared bishop and queen.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتبدأ السيطرة على الوسط.',
        en: 'Push your king pawn two squares to seize central control.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'يقابل الأسود بيدق الوسط ببيدق متماثل.',
        en: 'Black mirrors your central claim directly.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير نشط للحصان مع تهديد فوري لبيدق الوسط.',
        en: 'Active knight development hitting Black’s central pawn immediately.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك مع مهاجمة بيدق الخصم المركزي.',
        en: 'Develop your kingside knight while attacking the enemy center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يدافع الأسود عن بيدقه بتطوير طبيعي للحصان.',
        en: 'Black defends the pawn with smooth knight development.',
      },
    },
    {
      san: 'd4',
      style: 'aggressive',
      explanation: {
        ar: 'ضربة الافتتاح الإسكتلندي: تتحدى وسط الأسود فوراً وتفتح خطوطاً سريعة للهجوم.',
        en: 'The Scotch thrust: immediately challenges Black’s center and opens active lines.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لتشتبك فوراً في وسط الرقعة.',
        en: 'Strike in the center right away with your queen pawn.',
      },
    },
    {
      san: 'exd4',
      style: 'balanced',
      explanation: {
        ar: 'يلتقط الأسود البيدق لتجنب خسارة المساحة.',
        en: 'Black captures to avoid conceding central space passively.',
      },
    },
    {
      san: 'Nxd4',
      style: 'balanced',
      explanation: {
        ar: 'يستعيد الأبيض البيدق بحصان مهيمن في قلب الرقعة.',
        en: 'White recaptures with a commanding knight right in the heart of the board.',
      },
      quizHint: {
        ar: 'استعد البيدق المركزي بحصانك النشط في الوسط.',
        en: 'Recapture the central pawn with your developed knight.',
      },
    },
    {
      san: 'Bc5',
      style: 'aggressive',
      explanation: {
        ar: 'يزيد الأسود الضغط على الحصان المركزي بتطوير نشط للفيل.',
        en: 'Black targets your centralized knight with energetic bishop development.',
      },
    },
  ],
  lines: [
    {
      lineId: 'scotch-classical-be3',
      title: {
        ar: 'الحماية النشطة بالفيل (5. Be3)',
        en: 'Active Bishop Support (5. Be3)',
      },
      whiteSystemLabel: {
        ar: '5. Be3 الرئيسي',
        en: '5. Be3 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'أكثر الخطوط الكلاسيكية انتشاراً: يدعم الحصان ويضع فخاً تكتيكياً ضد الفيل الأسود المكشوف.',
        en: 'The most classical defense: supports the knight and sets tactical pressure along the diagonal toward Black’s bishop.',
      },
      moves: [
        {
          san: 'Be3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'دعم الفيل الرئيسي: يحمي الحصان ويهدد تكتيكات كشف ضد الفيل المنافس.',
            en: 'Mainline bishop support: reinforces the knight with discovered-attack threats against the bishop.',
          },
          explanation: {
            ar: 'يحمي الحصان المركزي ويهيئ لكشف خطير على فيل الأسود في حال تسرعه.',
            en: 'Supports the central knight and creates potential discovered attacks on Black’s bishop.',
          },
          quizHint: {
            ar: 'طوّر فيل المربعات السوداء لحماية حصانك المركزي وتوليد ضغط تكتيكي.',
            en: 'Develop your dark-squared bishop to reinforce the center knight and create tactical tension.',
          },
        },
        {
          san: 'Qf6',
          style: 'aggressive',
          explanation: {
            ar: 'يكثف الأسود الهجوم على الحصان المركزي باستخدام الوزير.',
            en: 'Black piles extra pressure onto the centralized knight with the queen.',
          },
        },
        {
          san: 'c3',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الحصان تماماً ويبني حاجزاً صلباً في الوسط.',
            en: 'Cements the knight cleanly and builds a sturdy central wall.',
          },
          quizHint: {
            ar: 'ادعم حصانك المركزي ببيدق مجاور هادئ يبقي الوسط متماسكاً.',
            en: 'Reinforce your central knight solidly with a quiet flanking pawn step.',
          },
        },
        {
          san: 'Nge7',
          style: 'balanced',
          explanation: {
            ar: 'يجهز الأسود للتبييت وضربة وسطية لاحقة بالبيدق.',
            en: 'Black prepares castling and a future central break.',
          },
        },
        {
          san: 'Bc4',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط للفيل الفاتح يجهز للتبييت ويراقب جناح الملك.',
            en: 'Develops the light-squared bishop actively and prepares kingside castling.',
          },
          quizHint: {
            ar: 'انشر فيل جناح الملك على وتر هجومي نشط لتهيئ التبييت.',
            en: 'Bring your light-squared bishop to an active diagonal and prepare to castle.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه مبكراً.',
            en: 'Black tucks the king away early.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يُؤمّن الأبيض ملكه ويحافظ على تفوق المساحة وتنظيم القطع.',
            en: 'White castles safely, keeping a clear space edge and harmonious pieces.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتدخل وسط الدور بثقة.',
            en: 'Safeguard your king by castling kingside before launching active play.',
          },
        },
        {
          san: 'Bb6',
          style: 'solid',
          explanation: {
            ar: 'يسحب الأسود فيله بعيداً عن التكتيكات المكشوفة.',
            en: 'Black tucks the bishop safely away from discovered threats.',
          },
        },
        {
          san: 'Na3',
          style: 'positional',
          explanation: {
            ar: 'يمهد الأبيض لمناورة الحصان نحو الوسط وحماية بنيته بمرونة.',
            en: 'Flexible knight development eyeing central outposts and protecting the position.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير عبر الحافة لتبقى البنية الوسطية مفتوحة ومرنة.',
            en: 'Develop your queenside knight via the rim to keep central lines flexible.',
          },
        },
      ],
    },
    {
      lineId: 'scotch-classical-nb3',
      title: {
        ar: 'انسحاب المطاردة (5. Nb3)',
        en: 'Tempo Retreat (5. Nb3)',
      },
      whiteSystemLabel: {
        ar: '5. Nb3',
        en: '5. Nb3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'يجبر فيل الأسود على التراجع بنقلة مكسوبة، ثم يعِد الأبيض هجوماً سريعاً بالتبييت الطويل.',
        en: 'Drives Black’s active bishop back with tempo, setting up a fierce queenside castling attack.',
      },
      moves: [
        {
          san: 'Nb3',
          style: 'tactical',
          branchChoiceSummary: {
            ar: 'تراجع بنقلة مكسوبة: يبعد فيل الأسود النشط ويمهد لتطوير سريع وهجوم حاد.',
            en: 'Tempo retreat: kicks Black’s active bishop back and prepares rapid queenside castling.',
          },
          explanation: {
            ar: 'ينسحب الحصان بهجوم مباشر على فيل الأسود لكسب الوقت وتخفيف التوتر.',
            en: 'Steps back with tempo against Black’s bishop while sidestepping central pressure.',
          },
          quizHint: {
            ar: 'انقل حصانك المركزي إلى مربع آمن يهاجم فيل الخصم في الوقت نفسه.',
            en: 'Retreat your central knight to a safe square that simultaneously hits the enemy bishop.',
          },
        },
        {
          san: 'Bb6',
          style: 'solid',
          explanation: {
            ar: 'يتراجع الأسود بالفيل ليحافظ على الوتر الطويل.',
            en: 'Black drops the bishop back along the active diagonal.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يسيطر على الوسط ويحرم الأسود من التقدم بحرية.',
            en: 'Rapid development fighting for dark central squares.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير ليدعم وسطك ويسارع في تعبئة الجيش.',
            en: 'Develop your queenside knight toward the center to boost coordination.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه ويضغط على بيدق وسط الأبيض.',
            en: 'Black develops and puts pressure on your king pawn.',
          },
        },
        {
          san: 'Qe2',
          style: 'positional',
          explanation: {
            ar: 'يدعم بيدق الوسط ويفتح مربعاً للوزير ومجالاً للتبييت الطويل.',
            en: 'Overprotects the center pawn and clears the path for queenside castling.',
          },
          quizHint: {
            ar: 'دعّم بيدقك الوسطي بنقلة مرنة للوزير تفسح الطريق للتبييت في جناح الوزير.',
            en: 'Guard your central pawn with your queen while clearing the way to castle long.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يفتح الأسود طريق فيله الفاتح ويؤمن وسطه.',
            en: 'Black opens the light-squared bishop and stabilizes the center.',
          },
        },
        {
          san: 'Be3',
          style: 'balanced',
          explanation: {
            ar: 'يتحدى فيل الأسود القوي ويستعد لإخراج الملك بأمان.',
            en: 'Challenges Black’s strong diagonal bishop and completes minor-piece setup.',
          },
          quizHint: {
            ar: 'طوّر فيلك المظلم لتواجه فيل الخصم وتفتح خط التبييت الطويل.',
            en: 'Bring out your dark-squared bishop to contest Black’s active bishop and clear the back rank.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً مما يحدد هدف الهجوم.',
            en: 'Black castles short, giving White a clear target.',
          },
        },
        {
          san: 'O-O-O',
          style: 'aggressive',
          explanation: {
            ar: 'يدخل الأبيض معركة مثيرة بأجنحة متقابلة مع سيطرة واضحة على عمود الوزير.',
            en: 'Launches an exciting opposite-side castling battle with central rook control.',
          },
          quizHint: {
            ar: 'أمّن ملكك في جناح الوزير لتضع رخك فوراً في مواجهة وزير الخصم.',
            en: 'Castle queenside to shelter your king and aim your rook straight down the center.',
          },
        },
      ],
    },
    {
      lineId: 'scotch-classical-nxc6',
      title: {
        ar: 'تكسير البنية البيدقية (5. Nxc6)',
        en: 'Pawn-Structure Crack (5. Nxc6)',
      },
      whiteSystemLabel: {
        ar: '5. Nxc6',
        en: '5. Nxc6',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'خيار عملي مباشر يجبر الأسود على إعادة الالتقاط بالوزير أو قبول بيادق مضاعفة وتفوق هيكلي طويل المدى.',
        en: 'Practical exchange forcing Black to face structural damage and quick White piece pressure.',
      },
      moves: [
        {
          san: 'Nxc6',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'تبديل مباشر: يخلق توتراً هيكلياً ويبسط الطريق لانتشار هادئ ومريح بالأبيض.',
            en: 'Direct exchange: creates lasting structural imbalances with easy White development.',
          },
          explanation: {
            ar: 'يزيل مدافع الوسط ويجبر الأسود على إجابة دقيقة بالوزير.',
            en: 'Removes Black’s knight defender and demands accurate play with the queen.',
          },
          quizHint: {
            ar: 'بادل حصانك المركزي بحصان الخصم لتهز بنية بيادقه.',
            en: 'Trade your central knight for Black’s developed knight to threaten structural damage.',
          },
        },
        {
          san: 'Qf6',
          style: 'tactical',
          explanation: {
            ar: 'يتجنب الأسود تشويه البيادق مباشرة ويوجه تهديد كش مات سريع.',
            en: 'Black counters actively by threatening mate before recapturing.',
          },
        },
        {
          san: 'Qd2',
          style: 'solid',
          explanation: {
            ar: 'يصد تهديد المات ببساطة ويحمي الحصان دون أي تنازل.',
            en: 'Calmly blocks the mate threat while keeping the extra knight protected.',
          },
          quizHint: {
            ar: 'دافع عن مربع التهديد بوزيرك مع الحفاظ على حماية قطعك وفتح خط التطوير.',
            en: 'Step your queen forward one square to parry the mate threat cleanly.',
          },
        },
        {
          san: 'dxc6',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود الحصان ويفسح لفيله الفاتح.',
            en: 'Black recaptures and clears the light-squared bishop.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يخرج الأبيض حصانه بسهولة مع أفضلية بيدقية واضحة في جناح الملك.',
            en: 'Easy development enjoying the cleaner kingside pawn structure.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير نحو الوسط لتكمل حشد قواتك.',
            en: 'Develop your queenside knight to strengthen central control.',
          },
        },
        {
          san: 'Be6',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأسود فيله الفاتح ويهيئ للتبييت الطويل.',
            en: 'Black activates the light-squared bishop preparing long castling.',
          },
        },
        {
          san: 'Na4',
          style: 'tactical',
          explanation: {
            ar: 'يلاحق الأبيض فيل الأسود القوي لإزالته واكتساب ميزة الفيلين.',
            en: 'Chases Black’s active bishop off the board to grab the bishop pair.',
          },
          quizHint: {
            ar: 'أرسل حصانك إلى حافة الرقعة لمطاردة فيل الخصم القوي وكسب ميزة الفيلين.',
            en: 'Jump your knight to the queenside rim to hunt down Black’s active bishop.',
          },
        },
        {
          san: 'Rd8',
          style: 'aggressive',
          explanation: {
            ar: 'يدافع الأسود تكتيكياً بالهجوم على وزير الأبيض.',
            en: 'Black responds tactically by attacking your queen with the rook.',
          },
        },
        {
          san: 'Bd3',
          style: 'solid',
          explanation: {
            ar: 'يعترض العمود بتطوير متقن للفيل مع استمرار الضغط على فيل الأسود.',
            en: 'Blocks the file cleanly with smooth development while keeping the bishop threatened.',
          },
          quizHint: {
            ar: 'اقطع طريق الرخ بتطوير فيلك الفاتح مع إبقاء وزيرك محمياً ومستعداً للتبييت.',
            en: 'Interpose your light-squared bishop smoothly to shield your queen and stay ready to castle.',
          },
        },
      ],
    },
  ],
});

export const SCOTCH_SCHMIDT_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'scotch-schmidt',
  eco: 'C45 / C47',
  title: {
    ar: 'الإسكتلندي — تفريعة شميت (4... Nf6)',
    en: 'Scotch Game — Schmidt Variation (4... Nf6)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 — خطط بالأبيض',
    en: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة شميت ضد الإسكتلندي بالأبيض!',
      en: 'Welcome to the Scotch Schmidt Variation for White!',
    },
    coreIdea: {
      ar: 'الرد الحاسم على هجوم بيدق الملك بتبديل حاد يربك بيادق الأسود، أو الانتقال المرن إلى خطوط الفرسان الأربعة الهادئة والمضبوطة.',
      en: 'Meet Black’s counter-pressure against your center pawn either by smashing Black’s queenside pawns or entering the solid, positional Four Knights structure.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط يفتح خطوط التطوير.',
        en: 'Immediate central claim freeing your pieces.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Advance your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'يرد الأسود ببيدق مقابل في الوسط.',
        en: 'Black contests the center symmetrically.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير الحصان مع ضغط مباشر على الوسط.',
        en: 'Develops with immediate pressure against the center pawn.',
      },
      quizHint: {
        ar: 'انشر حصان جناح الملك مهدداً بيدق خصمك.',
        en: 'Bring out your kingside knight attacking the enemy center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يدافع الأسود عن بيدقه بتطوير الحصان.',
        en: 'Black defends naturally with the knight.',
      },
    },
    {
      san: 'd4',
      style: 'aggressive',
      explanation: {
        ar: 'فتح الوسط فوراً لدفع الأسود إلى قرارات دقيقة.',
        en: 'Cracks open the center early demanding precise replies.',
      },
      quizHint: {
        ar: 'تحدَّ وسط الخصم فوراً بدفع بيدق الوزير خطوتين.',
        en: 'Challenge Black’s center straight away with your queen pawn.',
      },
    },
    {
      san: 'exd4',
      style: 'balanced',
      explanation: {
        ar: 'يأخذ الأسود البيدق ليبقى متماسكاً.',
        en: 'Black captures the central pawn.',
      },
    },
    {
      san: 'Nxd4',
      style: 'balanced',
      explanation: {
        ar: 'يستعيد الأبيض البيدق بحصان قوي في منتصف الرقعة.',
        en: 'Recaptures with a dominant central knight.',
      },
      quizHint: {
        ar: 'استعد البيدق المركزي بحصانك النشط.',
        en: 'Recapture in the center using your developed knight.',
      },
    },
    {
      san: 'Nf6',
      style: 'aggressive',
      explanation: {
        ar: 'يتجاهل الأسود الحصان قليلاً ليهاجم بيدق الملك مباشرة.',
        en: 'Black counterattacks your king pawn immediately with the knight.',
      },
    },
  ],
  lines: [
    {
      lineId: 'scotch-schmidt-mieses',
      title: {
        ar: 'تفريعة ميزيس الرئيسية (5. Nxc6 & 6. e5)',
        en: 'Mieses Mainline (5. Nxc6 & 6. e5)',
      },
      whiteSystemLabel: {
        ar: '5. Nxc6 ثم 6. e5',
        en: '5. Nxc6 then 6. e5',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'خيار كاسباروف المفضل: يدمر بيادق جناح الوزير ويطرد حصان الأسود فوراً بنقلة مكسوبة.',
        en: 'Kasparov’s razor-sharp weapon: fractures Black’s queenside pawns and immediately drives the knight away.',
      },
      moves: [
        {
          san: 'Nxc6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'خط ميزيس الحاد: يكسر بيادق الأسود ويحصل على ميزة هيكلية طويلة الأمد.',
            en: 'Sharp Mieses exchange: doubles Black’s queenside pawns for lasting pressure.',
          },
          explanation: {
            ar: 'يجبر الأسود على إعادة الالتقاط بالبيدق مع تشويه هيكلي واضح.',
            en: 'Forces Black to double pawns on the queenside.',
          },
          quizHint: {
            ar: 'بادل حصانك بحصان الخصم لإضعاف هيكل بيادقه في جناح الوزير.',
            en: 'Trade knights right away to inflict doubled pawns on Black’s queenside.',
          },
        },
        {
          san: 'bxc6',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأسود الالتقاط نحو الوسط ليبقي هيكل دفاعه قريباً من المركز.',
            en: 'Black recaptures toward the center to maintain pawn control.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الاندفاع المباشر: يطرد الحصان ويفسح لمواجهة ديناميكية وسطية.',
            en: 'Immediate advance: chases the knight and launches dynamic central play.',
          },
          explanation: {
            ar: 'يطارد حصان الأسود ويكسب مساحة ثمينة في قلب الرقعة.',
            en: 'Drives Black’s knight away while grabbing ambitious space.',
          },
          quizHint: {
            ar: 'ادفع بيدقك المهدَّد للأمام لتهاجم حصان الخصم وتكسب المساحة.',
            en: 'Push your attacked central pawn forward to chase the enemy knight.',
          },
        },
        {
          san: 'Qe7',
          style: 'tactical',
          explanation: {
            ar: 'يثبّت الأسود البيدق على الملك بالوزير في أخطر رد دفاعي.',
            en: 'Black pins the pawn straight against your king in the sharpest response.',
          },
        },
        {
          san: 'Qe2',
          style: 'solid',
          explanation: {
            ar: 'يفك التثبيت ويستعد لدحرجة الحصان بعيداً عن الوسط.',
            en: 'Unpins cleanly and renews the threat against Black’s knight.',
          },
          quizHint: {
            ar: 'ارفع وزيرك أمام الملك لتفك التثبيت وتعيد التهديد على الحصان.',
            en: 'Step your queen directly in front of your king to break the pin and renew the threat.',
          },
        },
        {
          san: 'Nd5',
          style: 'balanced',
          explanation: {
            ar: 'يضع الأسود حصانه في موقع مركزي نشط.',
            en: 'Black leaps the knight into the center.',
          },
        },
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'يبعد الحصان مرة أخرى ويسيطر على مزيد من المساحة.',
            en: 'Kicks the knight again and claims broad central space.',
          },
          quizHint: {
            ar: 'هاجم الحصان المتمركز ببيدق جناح الوزير لتنتزع المزيد من المساحة.',
            en: 'Drive the centralized knight away using a flank pawn push.',
          },
        },
        {
          san: 'Nb6',
          style: 'solid',
          explanation: {
            ar: 'يتراجع الأسود بحصانه إلى مربع آمن لكن بعيد نسبياً.',
            en: 'Black retreats safely, though the knight steps slightly offside.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'انتشار هادئ يمنح الأبيض أفضلية مساحة وبنية أوضح.',
            en: 'Smooth development leaving White with cleaner structure and extra space.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك على المربعات الوسطية.',
            en: 'Develop your remaining knight to tighten your grip on the center.',
          },
        },
      ],
    },
    {
      lineId: 'scotch-schmidt-solid-bd3',
      title: {
        ar: 'المناورة الهادئة (5. Nxc6 & 6. Bd3)',
        en: 'Calm Development (5. Nxc6 & 6. Bd3)',
      },
      whiteSystemLabel: {
        ar: '5. Nxc6 ثم 6. Bd3',
        en: '5. Nxc6 then 6. Bd3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'خيار أقل حدة من ميزيس: يحمي بيدق الملك بالفيل ثم يبيت بهدوء مع أفضلية نهاية دور واضحة.',
        en: 'Lower-risk alternative to Mieses: defends the center pawn smoothly and castles with a healthier long-term structure.',
      },
      moves: [
        {
          san: 'Nxc6',
          style: 'positional',
          explanation: {
            ar: 'يبدأ بنفس التبديل لتخريب بيادق جناح الوزير.',
            en: 'Opens with the same exchange to damage Black’s queenside pawns.',
          },
          quizHint: {
            ar: 'بادل حصانك بحصان الخصم لإضعاف هيكل بيادقه.',
            en: 'Trade knights immediately to fracture Black’s pawn structure.',
          },
        },
        {
          san: 'bxc6',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأسود بالبيدق نحو الوسط.',
            en: 'Black recaptures toward the middle.',
          },
        },
        {
          san: 'Bd3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التطوير الهادئ: يحمي البيدق بالفيل ويبني ميزة هيكلية مستقرة بعيداً عن تعقيدات ميزيس.',
            en: 'Calm development: protects the center pawn smoothly and banks on long-term structure.',
          },
          explanation: {
            ar: 'يحمي بيدق الملك مع تطوير الفيل الفاتح وتحضير التبييت القصير.',
            en: 'Shields the king pawn while developing actively for castling.',
          },
          quizHint: {
            ar: 'طوّر فيلك الفاتح لحماية بيدق الوسط المهدد والتمهيد للتبييت.',
            en: 'Develop your light-squared bishop to protect your center pawn and prepare to castle.',
          },
        },
        {
          san: 'd5',
          style: 'balanced',
          explanation: {
            ar: 'ينفتح الأسود في الوسط ليحصل على لعب حر لقطعه.',
            en: 'Black strikes the center to free both bishops.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يثبّت الأبيض وجود الجزر البيدقية الضعيفة لدى الأسود.',
            en: 'Locks in Black’s queenside pawn weaknesses cleanly.',
          },
          quizHint: {
            ar: 'التقط بيدق الخصم في الوسط لتظل بيادقه متقطعة وسهلة الضغط.',
            en: 'Capture the challenging center pawn to leave Black with structural islands.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يصلح الأسود بيدقه لكنه يفتح وتراً قوياً ضد ملكه.',
            en: 'Straightens the pawn structure while exposing central lines.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يسبق الأبيض في تأمين الملك ويهيئ لاحتلال العمود المفتوح.',
            en: 'White leads in king safety and lines up rook pressure down the center.',
          },
          quizHint: {
            ar: 'بادر بالتبييت القصير لتأمين ملكك قبل إشراك الرخ في العمود المفتوح.',
            en: 'Castle kingside first to secure your king and activate your rook.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود التطوير الهادئ استعداداً للتبييت.',
            en: 'Black finishes development steadily.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'يضع الرخ على العمود المفتوح للضغط المبكر على ملك الأسود غير المبيت.',
            en: 'Claims the open central file immediately against Black’s king.',
          },
          quizHint: {
            ar: 'حرك رخك نحو العمود المفتوح الأوسط للضغط على ملك الخصم.',
            en: 'Swing your rook onto the open central file to pressure Black’s uncastled king.',
          },
        },
      ],
    },
    {
      lineId: 'scotch-schmidt-four-knights',
      title: {
        ar: 'الانتقال إلى الفرسان الأربعة (5. Nc3)',
        en: 'Four Knights Transpose (5. Nc3)',
      },
      whiteSystemLabel: {
        ar: '5. Nc3',
        en: '5. Nc3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يحمي بيدق الوسط بتطوير طبيعي للحصان وينتقل إلى لعبة متماسكة مليئة بالخطط الهادئة والضغط التراكمي.',
        en: 'Overprotects the center via classical knight development for a rich, low-risk positional fight.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'خط الفرسان الأربعة: تطوير سلس يحمي البيدق ويقود إلى معركة كلاسيكية متوازنة.',
            en: 'Four Knights setup: natural development guarding the center for steady classical play.',
          },
          explanation: {
            ar: 'يحمي بيدق الوسط ويبقي خيارات التطوير كلاسيكية ومريحة.',
            en: 'Protects the king pawn naturally and retains great piece harmony.',
          },
          quizHint: {
            ar: 'دافع عن بيدق الوسط المهدد بتطوير حصان جناح الوزير.',
            en: 'Defend your attacked center pawn by developing your queenside knight.',
          },
        },
        {
          san: 'Bb4',
          style: 'balanced',
          explanation: {
            ar: 'يثبّت الأسود الحصان المدافع للضغط غير المباشر على الوسط.',
            en: 'Black pins the defender to heighten central tension.',
          },
        },
        {
          san: 'Nxc6',
          style: 'positional',
          explanation: {
            ar: 'تكسير موقوت يُفقد الأسود السيطرة على بعض المربعات ويجهز للضغط بالفيل.',
            en: 'Timed exchange weakening Black’s structure ahead of bishop development.',
          },
          quizHint: {
            ar: 'بادل الحصان المركزي الآن لتفك التوتر بتفوق هيكلي واضح.',
            en: 'Trade off your central knight now to expose structural weaknesses.',
          },
        },
        {
          san: 'bxc6',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأسود الالتقاط نحو الوسط.',
            en: 'Black recaptures toward the middle.',
          },
        },
        {
          san: 'Bd3',
          style: 'solid',
          explanation: {
            ar: 'يدعم بيدق الملك ويهيئ للتبييت السريع.',
            en: 'Reinforces the center pawn cleanly and clears the kingside.',
          },
          quizHint: {
            ar: 'طوّر فيلك الفاتح لحماية البيدق المركزي وتجهيز التبييت.',
            en: 'Develop your light-squared bishop to back up your center pawn and prepare castling.',
          },
        },
        {
          san: 'd5',
          style: 'balanced',
          explanation: {
            ar: 'يتحدى الأسود الوسط مباشرة.',
            en: 'Black fights back centrally right away.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يزيل التوتر ويكشف عن ضعف جزيرة بيادق الأسود.',
            en: 'Releases tension while highlighting Black’s split pawns.',
          },
          quizHint: {
            ar: 'خذ بيدق الخصم في الوسط ليتحمل عبء البنية المكشوفة.',
            en: 'Capture in the center to saddle Black with exposed pawn structure.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأسود بالبيدق ليحفظ كتلة وسطية.',
            en: 'Black recaptures to maintain a central pawn presence.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يسبق الأبيض بتأمين ملكه تمهيداً لإشراك الفيل والرخ.',
            en: 'Secures the king quickly ahead of active rook and bishop play.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتصبح جاهزاً لاحتلال الوسط.',
            en: 'Castle kingside swiftly to ready your central pieces.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه بالمقابل.',
            en: 'Black matches with safe kingside castling.',
          },
        },
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'تثبيت مزعج للحصان يكمل انتشار الأبيض بضغط فوري على الوسط.',
            en: 'Pins Black’s knight sharply while finishing minor-piece development.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم لتثبت حصان الخصم وتزيد الضغط على الوسط.',
            en: 'Bring your dark-squared bishop out to pin Black’s knight and intensify central pressure.',
          },
        },
      ],
    },
  ],
});

import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const SCANDINAVIAN_QA5_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'scandinavian-qa5',
  eco: 'B01',
  title: {
    ar: 'الإسكندنافي — تفريعة الوزير (3... Qa5)',
    en: 'Scandinavian Defense — Mainline Qa5 (3... Qa5)',
  },
  subtitle: {
    ar: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 — خطط بالأسود',
    en: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الإسكندنافي الرئيسي (3... Qa5) بالأسود!',
      en: 'Welcome to the Mainline Scandinavian Defense (3... Qa5) for Black!',
    },
    coreIdea: {
      ar: 'كسر هيمنة الأبيض على الوسط منذ النقلة الأولى، ثم سحب الوزير لموقع جانبي آمن لبناء حصن صلب شبيه بالكارو-كان دون حبس الفيل الفاتح.',
      en: 'Smash White’s central pawn on move one, tuck the queen safely aside, and build an ironclad Caro-Kann-style wall with your light-squared bishop free.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يبدأ الأبيض بالسيطرة المباشرة على الوسط.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'd5',
      style: 'aggressive',
      explanation: {
        ar: 'الدفاع الإسكندنافي: يتحدى بيدق الأبيض منذ النقلة الأولى مباشرة.',
        en: 'Scandinavian Defense: contests White’s center pawn straight out of the gate.',
      },
      quizHint: {
        ar: 'اضرب بيدق الأبيض الوسطي فوراً بتقدم مباشر لبيدق الوزير.',
        en: 'Challenge White’s center immediately by pushing your queen pawn two squares.',
      },
    },
    {
      san: 'exd5',
      style: 'balanced',
      explanation: {
        ar: 'يلتقط الأبيض البيدق ليكسب وقتاً ضد الوزير.',
        en: 'White accepts the challenge to invite queen play.',
      },
    },
    {
      san: 'Qxd5',
      style: 'balanced',
      explanation: {
        ar: 'يستعيد الأسود البيدق فوراً ويفتح كامل خطوط التطوير.',
        en: 'Recovers the pawn immediately with open lines ahead.',
      },
      quizHint: {
        ar: 'استعد البيدق المركزي فوراً بوزيرك لتظل المادة متساوية.',
        en: 'Recapture the central pawn immediately with your queen.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يطارد الأبيض الوزير بتطوير نشط للحصان.',
        en: 'White develops with tempo against your queen.',
      },
    },
    {
      san: 'Qa5',
      style: 'solid',
      explanation: {
        ar: 'المربع الكلاسيكي الآمن للوزير: يحافظ على ضغط خفي على وسط الأبيض ويفسح للتطوير.',
        en: 'Classic sanctuary: sidesteps attacks while pinning subtle pressure on the center.',
      },
      quizHint: {
        ar: 'اسحب وزيرك إلى حافة جناح الوزير حيث يبقى آمناً ويراقب ملك الأبيض.',
        en: 'Tuck your queen along the fifth rank toward the queenside edge where it stays active and safe.',
      },
    },
  ],
  lines: [
    {
      lineId: 'scandinavian-qa5-classical-d4',
      title: {
        ar: 'البناء الكلاسيكي (4. d4 Nf6 5. Nf3)',
        en: 'Classical Wall (4. d4 Nf6 5. Nf3)',
      },
      whiteSystemLabel: {
        ar: '4. d4 الرئيسي',
        en: '4. d4 Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'الخط الأساسي: إخراج فيل جناح الوزير أولاً قبل إغلاق السلسلة البيدقية لتأسيس دفاع فولاذي.',
        en: 'The textbook plan: bring the light-squared bishop out before closing the pawn chain solidly.',
      },
      moves: [
        {
          san: 'd4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التحدي الرئيسي: يحتل الأبيض الوسط ويطمح لاستغلال تقدم تطويره.',
            en: 'Mainline central claim trying to use White’s early lead in tempo.',
          },
          explanation: {
            ar: 'يبسط الأبيض سيطرته على قلب الرقعة.',
            en: 'White claims broad central space immediately.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الحصان ويهيئ لمناورة الفيل خارج السلسلة.',
            en: 'Develops smoothly and controls central light squares.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك ليراقب الوسط ويساند الدفاع.',
            en: 'Develop your kingside knight to contest the central squares.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تطويره السريع.',
            en: 'White keeps brisk development going.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'أهم فكرة في الإسكندنافي: الفيل يخرج نشطاً قبل دفع بيدق الملك.',
            en: 'Crucial idea: get your light-squared bishop outside the pawn chain before closing it.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح إلى خارج سلسلة بيادقك قبل إغلاقها.',
            en: 'Bring your light-squared bishop outside the pawn chain right now.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يصوّب الأبيض نحو جناح الملك.',
            en: 'White activates the bishop toward your kingside.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'بنية فولاذية تغلق وتر فيل الأبيض وتفتح لفيلك المظلم.',
            en: 'Constructs a rock-solid wall blunting White’s bishop.',
          },
          quizHint: {
            ar: 'أغلق وتر فيل الأبيض بخطوة هادئة لبيدق الملك تفتح لفيلك المظلم.',
            en: 'Step your king pawn forward modestly to shield the diagonal and free your dark-squared bishop.',
          },
        },
        {
          san: 'Bd2',
          style: 'tactical',
          explanation: {
            ar: 'يحضّر الأبيض لتهديد كشف ضد وزير الأسود.',
            en: 'White lines up a sneaky discovered attack on your queen.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يوفر مأوى آمناً للوزير عند الحاجة ويبني هرماً متيناً في الوسط.',
            en: 'Provides a clean retreat square for your queen and completes the pyramid.',
          },
          quizHint: {
            ar: 'ادعم وسطك وافتح مأوىً آمناً لوزيرك بدفعة صغيرة لبيدق جناح الوزير.',
            en: 'Make a quiet queenside pawn step to secure a queen retreat and fortify the center.',
          },
        },
      ],
    },
    {
      lineId: 'scandinavian-qa5-bc4-line',
      title: {
        ar: 'مواجهة الضغط المبكر (4. Bc4)',
        en: 'Sidestepping Early Pressure (4. Bc4)',
      },
      whiteSystemLabel: {
        ar: '4. Bc4 المبكرة',
        en: 'Early 4. Bc4',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'عندما يهاجم الأبيض جناح الملك مبكراً بالفيل، يبني الأسود ملاذاً آمناً للوزير وينشط فيله الفاتح بثبات.',
        en: 'Meet White’s early bishop pressure calmly by building a safe queen retreat and pinning with the light-squared bishop.',
      },
      moves: [
        {
          san: 'Bc4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'ضغط مبكر بالفيل: يصوّب الأبيض نحو جناح الملك قبل دفع بيدق الوسط.',
            en: 'Early bishop sortie targeting your kingside before pushing the queen pawn.',
          },
          explanation: {
            ar: 'يوجه الأبيض فيله مبكراً نحو أضعف نقطة حول ملك الأسود.',
            en: 'White aims the bishop early at your fragile kingside pawn.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'الملاذ الآمن للوزير والدرع المتين ضد القفزات التكتيكية.',
            en: 'Creates an effortless queen retreat while shutting out knight leaps.',
          },
          quizHint: {
            ar: 'افتح مأوى آمناً لوزيرك وامنع قفزات حصان الأبيض بدفعة هادئة لبيدق جناح الوزير.',
            en: 'Give your queen a safe retreat path with a solid queenside pawn step.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأبيض حصانه.',
            en: 'White continues kingside development.',
          },
        },
        {
          san: 'Bg4',
          style: 'balanced',
          explanation: {
            ar: 'ينشط الفيل الفاتح ويثبّت الحصان لمنازلة الوسط.',
            en: 'Activates the light-squared bishop cleanly, pinning the knight.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح بنشاط لتثبت حصان جناح الملك الأبيض.',
            en: 'Develop your light-squared bishop actively to pin White’s kingside knight.',
          },
        },
        {
          san: 'h3',
          style: 'aggressive',
          explanation: {
            ar: 'يسأل الأبيض عن نية الفيل.',
            en: 'White challenges your active bishop.',
          },
        },
        {
          san: 'Bh5',
          style: 'solid',
          explanation: {
            ar: 'يحفظ الفيل والتثبيت قائماً بنجاح.',
            en: 'Maintains the active diagonal pin comfortably.',
          },
          quizHint: {
            ar: 'اسحب فيلك خطوة واحدة إلى الخلف لتبقي الضغط والتثبيت قائمين.',
            en: 'Drop your bishop back gently to preserve the annoying pin.',
          },
        },
        {
          san: 'g4',
          style: 'aggressive',
          explanation: {
            ar: 'يضغط الأبيض بشجاعة مبالغاً في فتح جناح ملكه.',
            en: 'White pushes fiercely, loosening the kingside pawn cover.',
          },
        },
        {
          san: 'Bg6',
          style: 'solid',
          explanation: {
            ar: 'يختبئ الفيل في موقع ممتاز يضرب وسط الأبيض لاحقاً.',
            en: 'Tucks the bishop nicely where it remains remarkably active.',
          },
          quizHint: {
            ar: 'أعد فيلك بهدوء خطوة أخرى ليحافظ على وتر هجومي رائع.',
            en: 'Tuck your bishop back safely along the active diagonal.',
          },
        },
      ],
    },
    {
      lineId: 'scandinavian-qa5-g3-fianchetto',
      title: {
        ar: 'مواجهة الفيانتشيتو (4. g3)',
        en: 'Vs. Fianchetto (4. g3)',
      },
      whiteSystemLabel: {
        ar: '4. g3',
        en: '4. g3',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'عندما يؤخر الأبيض دفع بيدق الوسط، ينتشر الأسود بأريحية تامة ويستولي على مساحة ممتازة.',
        en: 'When White delays central pawns, Black develops smoothly and claims equal central influence.',
      },
      moves: [
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الفيانتشيتو الجانبي: يراهن الأبيض على الوتر الطويل بدلاً من الوسط المباشر.',
            en: 'Flank fianchetto aiming long-diagonal pressure at your queenside.',
          },
          explanation: {
            ar: 'يهيئ الأبيض لإخراج فيله على الوتر الطويل.',
            en: 'White prepares to fianchetto the light-squared bishop.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يحكم المربعات الوسطية.',
            en: 'Develops swiftly contesting central control.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتنافس على وسط الرقعة.',
            en: 'Develop your kingside knight smoothly toward the center.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يطلق الأبيض فيله نحو جناح وزير الأسود.',
            en: 'White activates the bishop down the long diagonal.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الوتر الطويل ويحفظ مأوى آمناً للوزير في الوقت عينه.',
            en: 'Blunts the fianchetto diagonal while securing a safe retreat for the queen.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتكسر قوة فيل الأبيض وتفتح مأوىً لوزيرك.',
            en: 'Make a quiet queenside pawn step to blunt White’s diagonal and shield your queen.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تطوير جناح الملك.',
            en: 'White completes kingside knight development.',
          },
        },
        {
          san: 'Bg4',
          style: 'balanced',
          explanation: {
            ar: 'خروج مثالي للفيل الفاتح خارج السلسلة.',
            en: 'Activates the light-squared bishop harmoniously.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح خارج السلسلة لتثبت حصان الأبيض.',
            en: 'Develop your light-squared bishop outside your pawn chain to pin White’s knight.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه.',
            en: 'White castles kingside safely.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود لإكمال انتشاره بهدوء تام وتكافؤ ممتاز.',
            en: 'Prepares calm kingside completion with comfortable solidity.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم وتكمل حصنك.',
            en: 'Step your king pawn modestly forward to free your dark-squared bishop.',
          },
        },
      ],
    },
  ],
});

export const SCANDINAVIAN_MODERN_NF6_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'scandinavian-modern-nf6',
  eco: 'B01',
  title: {
    ar: 'الإسكندنافي — الحديث (2... Nf6)',
    en: 'Scandinavian Defense — Modern Variation (2... Nf6)',
  },
  subtitle: {
    ar: '1. e4 d5 2. exd5 Nf6 — خطط بالأسود',
    en: '1. e4 d5 2. exd5 Nf6 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الإسكندنافي الحديث بالأسود!',
      en: 'Welcome to the Modern Scandinavian (2... Nf6) for Black!',
    },
    coreIdea: {
      ar: 'بدلاً من إخراج الوزير مبكراً، تطور حصانك أولاً لاستعادة البيدق بأناقة، أو تعرض جامبيت برتغالي حاد إن حاول الأبيض التمسك بالبيدق.',
      en: 'Avoid early queen exposure by developing your knight first, reclaiming the pawn actively or unleashing sharp counterplay if White greedily clings to it.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط.',
        en: 'White opens with the king pawn.',
      },
    },
    {
      san: 'd5',
      style: 'aggressive',
      explanation: {
        ar: 'ضربة مباشرة لبيدق وسط الأبيض منذ النقلة الأولى.',
        en: 'Immediate challenge to White’s central pawn.',
      },
      quizHint: {
        ar: 'اضرب وسط الأبيض فوراً بدفع بيدق الوزير خطوتين.',
        en: 'Strike White’s center pawn directly with your queen pawn.',
      },
    },
    {
      san: 'exd5',
      style: 'balanced',
      explanation: {
        ar: 'يلتقط الأبيض البيدق.',
        en: 'White captures in the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'flexible',
      explanation: {
        ar: 'الإسكندنافي الحديث: يحضّر لاستعادة البيدق بالحصان مع تطوير سلس.',
        en: 'Modern Scandinavian: develops smoothly to recapture without exposing the queen.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك بدلاً من الوزير لتستعيد البيدق بسلام.',
        en: 'Develop your kingside knight instead of your queen to prepare recapturing cleanly.',
      },
    },
  ],
  lines: [
    {
      lineId: 'scandinavian-modern-d4',
      title: {
        ar: 'الخط الهادئ (3. d4 Nxd5)',
        en: 'Calm Mainline (3. d4 Nxd5)',
      },
      whiteSystemLabel: {
        ar: '3. d4 الرئيسي',
        en: '3. d4 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'أكثر الخطوط شيوعاً: يستعيد الأسود البيدق بحصان مركزي ويهيئ لفيانتشيتو الفيل أو تطوير كلاسيكي سلس.',
        en: 'White accepts peaceful play; recover cleanly with the knight and build dynamic dark-square pressure.',
      },
      moves: [
        {
          san: 'd4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التنازل المرن: يأخذ الأبيض الوسط ويسمح لك باستعادة البيدق بالحصان.',
            en: 'Flexible mainline allowing clean knight recapture.',
          },
          explanation: {
            ar: 'يبسط الأبيض سيطرته الوسطية بدلاً من التمسك العنيد بالبيدق.',
            en: 'White prefers central development over hanging onto the pawn.',
          },
        },
        {
          san: 'Nxd5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بحصان نشط دون تعريض الوزير.',
            en: 'Recovers the pawn cleanly with zero queen exposure.',
          },
          quizHint: {
            ar: 'استعد البيدق المركزي بحصانك النشط بأمان.',
            en: 'Recapture the central pawn cleanly with your knight.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي من الأبيض.',
            en: 'Smooth knight development by White.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'خطة فيانتشيتو ديناميكية تزيد الضغط على بيدق وسط الأبيض.',
            en: 'Dynamic fianchetto putting long-range heat onto White’s center.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك خطوة واحدة لتفتح طريق فيلك المظلم على الوتر الطويل.',
            en: 'Nudge your kingside flank pawn one step to prepare fianchettoing your dark-squared bishop.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'تطوير متزن من الأبيض.',
            en: 'Solid kingside bishop development.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يضرب الفيل قلب الوسط ويستعد للتبييت السريع.',
            en: 'Sweeps straight across the center and prepares swift castling.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل لتزيد الضغط على وسط الأبيض.',
            en: 'Place your dark-squared bishop on the long diagonal.',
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
            ar: 'يكمل الأسود التبييت بوضعية مرنة غنية باللعب المضاد.',
            en: 'Castles comfortably into a flexible, active middlegame.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتتفرغ للضغط الوسطي.',
            en: 'Castle kingside safely before launching central counterplay.',
          },
        },
      ],
    },
    {
      lineId: 'scandinavian-modern-c4-grab',
      title: {
        ar: 'مواجهة التمسك بالبيدق (3. c4)',
        en: 'Punishing Pawn-Hold (3. c4)',
      },
      whiteSystemLabel: {
        ar: '3. c4 الجشعة',
        en: '3. c4 Greedy Hold',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'عندما يطمع الأبيض بالبيدق، يعرض الأسود الجامبيت الأيسلندي/البرتغالي ليكسب هجوماً متقدماً وتطويراً خاطفاً.',
        en: 'Against greedy pawn defense, respond dynamically to turn your development lead into serious initiative.',
      },
      moves: [
        {
          san: 'c4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الدفاع الجشع عن البيدق: يحاول الأبيض الاحتفاظ بالبيدق على حساب التأخر في التطوير.',
            en: 'Greedy attempt to keep the extra pawn while lagging behind in development.',
          },
          explanation: {
            ar: 'يتمسك الأبيض بالبيدق الإضافي مع تأخير تطوير قطعه الخفيفة.',
            en: 'White tries holding the extra pawn with uncastled delay.',
          },
        },
        {
          san: 'c6',
          style: 'aggressive',
          explanation: {
            ar: 'جامبيت أيسلندي مرن: يقوّض سلسلة بيادق الأبيض فوراً ويفتح الخطوط للهجوم.',
            en: 'Energetic flank strike immediately undermining White’s extra pawn.',
          },
          quizHint: {
            ar: 'اضرب البيدق المتقدم ببيدق جناح الوزير لتفتح الخطوط وتسبق في التطوير.',
            en: 'Chip directly at White’s pawn chain with your queenside flank pawn.',
          },
        },
        {
          san: 'dxc6',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأبيض البيدق الثاني مفسحاً خطوطاً خطيرة للأسود.',
            en: 'White grabs again, opening wide lines for Black’s pieces.',
          },
        },
        {
          san: 'Nxc6',
          style: 'aggressive',
          explanation: {
            ar: 'تعويض رائع: تطوير سريع وسيطرة على الوسط بينما الأبيض بلا أي قطعة مطورة.',
            en: 'Dynamic compensation: soaring development and central grip while White sleeps.',
          },
          quizHint: {
            ar: 'استعد البيدق بحصان جناح الوزير لتضاعف تفوقك في نشاط القطع.',
            en: 'Recapture smoothly using your queenside knight to seize a big development lead.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يحاول الأبيض اللحاق في التعبئة.',
            en: 'White tries to catch up in development.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يمسك الأسود بزمام الوسط ويفتح طريق فيله المظلم بنشاط كاسح.',
            en: 'Claims broad central space and throws open the dark-squared bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوتين لتمتلك الوسط وتفتح طريق فيلك المظلم.',
            en: 'Push your king pawn two squares to dominate central space and open your dark-squared bishop.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يغلق الأبيض مؤقتاً لمنع الاندفاع.',
            en: 'White tries to blunt your advance.',
          },
        },
        {
          san: 'Bc5',
          style: 'aggressive',
          explanation: {
            ar: 'انتشار مذهل يصوّب نحو ملك الأبيض ويعوض البيدق كاملاً وأكثر.',
            en: 'Blazing activity aimed straight at White’s fragile kingside.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم على وتر هجومي نشط يستهدف جناح ملك الأبيض.',
            en: 'Bring your dark-squared bishop out onto a fiery diagonal attacking White’s king.',
          },
        },
      ],
    },
    {
      lineId: 'scandinavian-modern-bb5-check',
      title: {
        ar: 'مواجهة كش الفيل (3. Bb5+)',
        en: 'Handling Check (3. Bb5+)',
      },
      whiteSystemLabel: {
        ar: '3. Bb5+',
        en: '3. Bb5+',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'رد بسيط ومنطقي يعترض الكش بالفيل ويستعيد التوازن بأريحية كاملة.',
        en: 'Cool interposition parrying the check seamlessly while threatening smooth recapture.',
      },
      moves: [
        {
          san: 'Bb5+',
          style: 'tactical',
          branchChoiceSummary: {
            ar: 'كش مزعج: يحاول الأبيض إرباك تنسيق قطع الأسود مبكراً.',
            en: 'Disruptive check attempting to force awkward blocking moves.',
          },
          explanation: {
            ar: 'يهدف الأبيض لإضعاف دفاع الأسود أو كسب وقت إضافي.',
            en: 'White checks early hoping to scramble your development.',
          },
        },
        {
          san: 'Bd7',
          style: 'solid',
          explanation: {
            ar: 'يعترض الكش بتطوير سلس ويعرض تبديل الفيلين.',
            en: 'Smoothly blocks with active development and challenges White’s bishop.',
          },
          quizHint: {
            ar: 'اعترض الكش بتطوير فيلك الفاتح لتواجه فيل الأبيض مباشرة.',
            en: 'Block the check cleanly by developing your light-squared bishop.',
          },
        },
        {
          san: 'Bc4',
          style: 'balanced',
          explanation: {
            ar: 'يتراجع الأبيض للفيل الهجومي للحفاظ على القطع.',
            en: 'White drops back to avoid simplifying.',
          },
        },
        {
          san: 'Bg4',
          style: 'tactical',
          explanation: {
            ar: 'خطوة نشطة تقيد وسط الأبيض وتجهز لاستعادة البيدق أو اقتناص الوزير.',
            en: 'Energetic counter-pin aiming to disrupt White’s coordination.',
          },
          quizHint: {
            ar: 'انقل فيلك الفاتح للأمام ليضغط على جناح ملك الأبيض ويثبّت مسار التطوير.',
            en: 'Advance your light-squared bishop actively toward White’s kingside to create pressure.',
          },
        },
        {
          san: 'f3',
          style: 'aggressive',
          explanation: {
            ar: 'يطارد الأبيض الفيل مع إضعاف ملحوظ حول الملك.',
            en: 'White kicks the bishop while loosening the king’s diagonal.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'يستقر الفيل بمكان رائع يراقب المربعات المركزية ويضغط على البيدق.',
            en: 'Drops to a lovely outpost eyeing the center and the extra pawn.',
          },
          quizHint: {
            ar: 'اسحب فيلك خطوة هادئة للخلف ليبقى نشطاً ومسيطراً على وسط الرقعة.',
            en: 'Tuck your bishop back calmly onto a strong central diagonal.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض التعبئة.',
            en: 'White brings out the queenside knight.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'يجهز لمطاردة الفيل واستعادة البيدق الوسطي بسلاسة.',
            en: 'Prepares to chase the bishop and reclaim the center pawn smoothly.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليدعم حصانك الآخر ويهيئ لاستعادة البيدق.',
            en: 'Develop your queenside knight to coordinate smoothly toward regaining the pawn.',
          },
        },
      ],
    },
  ],
});

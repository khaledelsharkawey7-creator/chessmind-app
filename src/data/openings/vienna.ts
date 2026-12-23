import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const VIENNA_GAMBIT_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'vienna-gambit',
  eco: 'C29',
  title: {
    ar: 'فيينا — جامبيت فيينا (2... Nf6 3. f4)',
    en: 'Vienna Game — Vienna Gambit (2... Nf6 3. f4)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nc3 Nf6 3. f4 — خطط بالأبيض',
    en: '1. e4 e5 2. Nc3 Nf6 3. f4 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في جامبيت فيينا الهجومي بالأبيض!',
      en: 'Welcome to the explosive Vienna Gambit for White!',
    },
    coreIdea: {
      ar: 'نسخة محسنة وآمنة من جامبيت الملك: تحرم الأسود من الكش المبكر المزعج وتفتح عموداً هجومياً نارياً ضد ملكه مع سيطرة كاملة على الوسط.',
      en: 'A sharper, safer cousin of the King’s Gambit: deny early queen checks, seize the center, and unleash a roaring attack down the half-open f-file.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة فورية على قلب الرقعة وفتح خطوط التطوير.',
        en: 'Immediate central occupation opening lines for your pieces.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Push your king pawn two squares to stake your claim in the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'يرد الأسود بشكل متماثل في الوسط.',
        en: 'Black matches your central pawn.',
      },
    },
    {
      san: 'Nc3',
      style: 'flexible',
      explanation: {
        ar: 'افتتاح فيينا: يحمي بيدق الوسط ويمنع تسرع الأسود مع التمهيد لدفعة هجومية جانبية.',
        en: 'The Vienna Game: guards the center flexibly while preparing an ambitious kingside pawn break.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الوزير لتحمي بيدقك الوسطي وتبقي خططك الجناحية مرنة.',
        en: 'Develop your queenside knight to guard your center and keep flank breaks open.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'ينشر الأسود حصانه ويهاجم بيدق الملك مباشرة.',
        en: 'Black develops while pressuring your king pawn.',
      },
    },
    {
      san: 'f4',
      style: 'aggressive',
      explanation: {
        ar: 'جامبيت فيينا: يضرب وسط الأسود فوراً ويهيئ لاجتياح بالمساحة والعمود المفتوح.',
        en: 'The Vienna Gambit: blasts open the kingside flank and dares Black to defend precisely.',
      },
      quizHint: {
        ar: 'اضرب بيدق خصمك الوسطي بدفعة جريئة من بيدق جناح الملك.',
        en: 'Strike Black’s center boldly with your flanking kingside pawn.',
      },
    },
  ],
  lines: [
    {
      lineId: 'vienna-gambit-main-d5',
      title: {
        ar: 'الرد الرئيسي للأسود (3... d5)',
        en: 'Main Theoretical Counter (3... d5)',
      },
      whiteSystemLabel: {
        ar: '3... d5 الرئيسي',
        en: '3... d5 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'أفضل دفاع للأسود في النظرية، ويجيبه الأبيض بتصفية الوسط ثم تثبيت حصانه والضغط الدائم.',
        en: 'Black’s toughest theoretical reply, met by accurate tension release and swift piece activity.',
      },
      moves: [
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'أفضل رد دفاعي: يقابل الأسود هجوم الجناح بضربة مضادة في الوسط.',
            en: 'Best defense: Black meets the flank break with an immediate central counter.',
          },
        },
        {
          san: 'fxe5',
          style: 'aggressive',
          explanation: {
            ar: 'يزيل بيدق الأسود الوسطي ويطارد حصانه في الوقت نفسه.',
            en: 'Eliminates Black’s center pawn and hits the knight with tempo.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط ببيدق الجناح لتطارد حصان خصمك.',
            en: 'Capture Black’s center pawn with your flank pawn to kick the enemy knight.',
          },
        },
        {
          san: 'Nxe4',
          style: 'tactical',
          explanation: {
            ar: 'يقفز الأسود بالحصان لمركز الرقعة مهدداً تكسير بنية الأبيض.',
            en: 'Black’s knight leaps actively into the middle.',
          },
        },
        {
          san: 'Qf3',
          style: 'aggressive',
          explanation: {
            ar: 'ينسق ضغطاً قوياً على الحصان المركزي ويهيئ للتبييت الطويل والهجوم.',
            en: 'Piles sharp pressure on Black’s centralized knight and hints at active play.',
          },
          quizHint: {
            ar: 'فعّل وزيرك نحو جناح الملك ليضغط مباشرة على حصان الخصم المتقدم.',
            en: 'Bring your queen out toward the kingside to pile pressure onto the intruder knight.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود التطوير لحماية حصانه والضغط على بيدق وسط الأبيض.',
            en: 'Black develops to reinforce the center and eyes your advanced pawn.',
          },
        },
        {
          san: 'Bb5',
          style: 'aggressive',
          explanation: {
            ar: 'يثبّت الحصان المدافع ويستعيد السيطرة الكاملة على المركز.',
            en: 'Pins the defender cleanly and clamps down on the center.',
          },
          quizHint: {
            ar: 'طوّر فيلك الفاتح لتثبيت حصان جناح الوزير المنافس وتخفيف ضغطه.',
            en: 'Develop your light-squared bishop to pin Black’s queenside knight.',
          },
        },
        {
          san: 'Nxc3',
          style: 'balanced',
          explanation: {
            ar: 'يتخلص الأسود من الحصان النشط ليفك الضغط.',
            en: 'Black trades knights to simplify the tension.',
          },
        },
        {
          san: 'bxc3',
          style: 'solid',
          explanation: {
            ar: 'يعيد الأبيض الالتقاط نحو الوسط ويفتح عموداً ومربعاً قوياً لدعم البيدق.',
            en: 'Recaptures toward the middle, reinforcing the center and opening the flank file.',
          },
          quizHint: {
            ar: 'استعد الحصان ببيدق الجناح لتبني كتلة بيدقية متماسكة في الوسط.',
            en: 'Recapture toward the center with your outer pawn to fortify your central pawns.',
          },
        },
        {
          san: 'Qh4+',
          style: 'tactical',
          explanation: {
            ar: 'يبحث الأسود عن إرباك ملك الأبيض بكش مزعج.',
            en: 'Black looks for active counterplay with an irritating queen check.',
          },
        },
        {
          san: 'g3',
          style: 'solid',
          explanation: {
            ar: 'يصد الكش ويكسب وقتاً ضد الوزير الأسود.',
            en: 'Blocks the check cleanly and gains a tempo against the queen.',
          },
          quizHint: {
            ar: 'اعترض الكش بدفع بيدق صغير يطرد وزير الخصم في الوقت نفسه.',
            en: 'Block the check calmly with a kingside pawn nudge that hits Black’s queen.',
          },
        },
        {
          san: 'Qe4+',
          style: 'tactical',
          explanation: {
            ar: 'يفرض الأسود تبديل الوزيرين لتخفيف حدة الهجوم.',
            en: 'Black offers a queen trade to ease kingside danger.',
          },
        },
        {
          san: 'Qxe4',
          style: 'balanced',
          explanation: {
            ar: 'يدخل الأبيض نهاية دور مريحة مع بيدق مركزي متقدم وتفوق في المساحة.',
            en: 'Trades happily into a pleasant endgame with extra central space.',
          },
          quizHint: {
            ar: 'اقبل تبديل الوزيرين لتدخل نهاية دور مستقرة ذات أفضلية مساحة.',
            en: 'Accept the queen trade to reach a comfortable endgame with a space edge.',
          },
        },
      ],
    },
    {
      lineId: 'vienna-gambit-accepted',
      title: {
        ar: 'قبول الجامبيت بالخطأ (3... exf4?)',
        en: 'Gambit Accepted Trap (3... exf4?)',
      },
      whiteSystemLabel: {
        ar: '3... exf4?',
        en: '3... exf4?',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'قبول التضحية في فيينا خطأ شهير: يسيطر الأبيض على الوسط فوراً ويطرد حصان الأسود إلى الخلف.',
        en: 'Accepting the gambit is a classic trap: White storms the center and sends the enemy knight fleeing home.',
      },
      moves: [
        {
          san: 'exf4',
          style: 'aggressive',
          explanation: {
            ar: 'خطأ متكرر من الأسود يسلّم الأبيض قلب الرقعة بالكامل.',
            en: 'A common inaccuracy that hands White complete control of the center.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يطرد حصان الأسود الذي لم يجد مربعاً جيداً في الوسط.',
            en: 'Drives Black’s knight straight back with nowhere comfortable forward.',
          },
          quizHint: {
            ar: 'ادفع بيدقك الوسطي للأمام لتطارد حصان خصمك بلا رحمة.',
            en: 'March your center pawn forward to kick Black’s knight backward immediately.',
          },
        },
        {
          san: 'Qe7',
          style: 'tactical',
          explanation: {
            ar: 'يحاول الأسود تثبيت البيدق والهرب من التراجع المحرج.',
            en: 'Black tries to pin the pawn to dodge an awkward retreat.',
          },
        },
        {
          san: 'Qe2',
          style: 'solid',
          explanation: {
            ar: 'يفك التثبيت بسهولة ويجبر الحصان أخيراً على العودة.',
            en: 'Calmly breaks the pin and renews the knight threat.',
          },
          quizHint: {
            ar: 'انقل وزيرك أمام ملكك لتفك التثبيت وتستعيد تهديد الحصان.',
            en: 'Place your queen in front of your king to neutralize the pin cleanly.',
          },
        },
        {
          san: 'Ng8',
          style: 'solid',
          explanation: {
            ar: 'تراجع مذل للحصان إلى موقعه الابتدائي.',
            en: 'A grim retreat all the way back to the starting square.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يتابع الأبيض الحشد الهجومي بفارق هائل في النشاط والتطوير.',
            en: 'Continues brisk development with an overwhelming lead in tempo.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتستثمر تقدمك الهائل في التعبئة.',
            en: 'Develop your kingside knight to press your massive lead in activity.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحاول الأسود كسر البيدق المتقدم.',
            en: 'Black attempts to undermine the annoying wedge pawn.',
          },
        },
        {
          san: 'Nd5',
          style: 'tactical',
          explanation: {
            ar: 'قفزة حاسمة تهدد الوزير ونقطة التسلل نحو الرخ.',
            en: 'A crushing leap hitting the queen and threatening a devastating fork.',
          },
          quizHint: {
            ar: 'اقفز بحصانك نحو قلب معسكر الخصم مهاجماً وزيره ومهدداً رخاً.',
            en: 'Leap your developed knight aggressively forward to attack Black’s queen and threaten a fork.',
          },
        },
        {
          san: 'Qd8',
          style: 'solid',
          explanation: {
            ar: 'تراجع اضطراري للوزير لإنقاذ الجناح.',
            en: 'Forced retreat to guard the vulnerable queenside fork square.',
          },
        },
        {
          san: 'Nxc7+',
          style: 'tactical',
          explanation: {
            ar: 'ضربة قاضية تكشف الملك وتنتزع تفوقاً مادياً وموضعياً كاسحاً.',
            en: 'A tactical knockout snagging a pawn with check and wrecking Black’s position.',
          },
          quizHint: {
            ar: 'اضرب البيدق الضعيف بجوار ملك الخصم بحصانك لكشف خطير ومكسب فوري.',
            en: 'Smash the fragile pawn beside Black’s king with your knight to deliver a stinging check.',
          },
        },
      ],
    },
    {
      lineId: 'vienna-gambit-d6',
      title: {
        ar: 'الدفاع الصلب (3... d6)',
        en: 'Solid Defense (3... d6)',
      },
      whiteSystemLabel: {
        ar: '3... d6',
        en: '3... d6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يحافظ الأسود على وسطه دون قبول التحدي، فيرد الأبيض بالسيطرة السلسة على عمود الهجوم وتفوق المساحة.',
        en: 'Black declines calmly, letting White develop swiftly, castle short, and dominate the open flank file.',
      },
      moves: [
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'دفاع هادئ يدعم بيدق الوسط ويفتح طريق فيل المربعات الفاتحة.',
            en: 'A solid declining reply supporting the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي يحافظ على كامل التوتر والضغط.',
            en: 'Natural development keeping maximum central tension.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتسارع في تعبئة قطعك.',
            en: 'Bring out your kingside knight to keep up swift development.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأسود حصانه لحماية الوسط.',
            en: 'Black adds knight support to the center.',
          },
        },
        {
          san: 'Bb5',
          style: 'positional',
          explanation: {
            ar: 'يثبّت الحصان ويعظم السيطرة على الوسط ويمهد للتبييت.',
            en: 'Pins the knight to clamp down on the center while readying castling.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح لتثبت حصان جناح الوزير وتهيئ التبييت.',
            en: 'Develop your light-squared bishop actively to pin the enemy knight.',
          },
        },
        {
          san: 'Bd7',
          style: 'solid',
          explanation: {
            ar: 'يفك الأسود التثبيت بنشاط هادئ.',
            en: 'Black smoothly unpins with the light-squared bishop.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يدعم وسط الأبيض بصلابة ويفتح طريق فيله المظلم.',
            en: 'Reinforces the center solidly and frees your dark-squared bishop.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي بخطوة متزنة تفسح المجال لفيلك المظلم.',
            en: 'Support your king pawn calmly while opening the diagonal for your dark-squared bishop.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود لتأمين ملكه.',
            en: 'Black readies kingside castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويضع الرخ مباشرة خلف البيدق الهجومي.',
            en: 'Castles safely and puts the rook right behind the f-pawn break.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتدخل الرخ إلى خط الهجوم.',
            en: 'Castle kingside to activate your rook behind the flank push.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً بالمقابل.',
            en: 'Black shelters the king as well.',
          },
        },
        {
          san: 'f5',
          style: 'aggressive',
          explanation: {
            ar: 'يغلق الوسط في جناح الملك ليبدأ هجوماً مضبوطاً بالمساحة.',
            en: 'Clamps down on kingside space to launch a methodical attack.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الملك للأمام لتقيّد فيل الخصم وتكتسب مساحة هجومية.',
            en: 'Push your flank pawn forward to cramp Black’s bishops and build kingside space.',
          },
        },
      ],
    },
  ],
});

export const VIENNA_MAX_LANGE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'vienna-max-lange',
  eco: 'C25 / C28',
  title: {
    ar: 'فيينا — دفاع ماكس لانغ (2... Nc6 3. Bc4)',
    en: 'Vienna Game — Max Lange Defense (2... Nc6 3. Bc4)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nc3 Nc6 3. Bc4 — خطط بالأبيض',
    en: '1. e4 e5 2. Nc3 Nc6 3. Bc4 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في خط ماكس لانغ داخل افتتاح فيينا بالأبيض!',
      en: 'Welcome to the Max Lange lines of the Vienna Game!',
    },
    coreIdea: {
      ar: 'تطوير هادئ ومرن يدمج صلابة الفيل الإيطالي مع خيار مفاجأة الأسود بتضحية جانبية متأخرة أو بناء هرمي متفوق.',
      en: 'Blend Italian-style pressure with Vienna flexibility, keeping delayed flank strikes and smooth central development ready at any moment.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة مباشرة على الوسط وفتح خطوط القطع.',
        en: 'Immediate central claim freeing bishop and queen.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Advance your king pawn two squares to claim central space.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل يحارب على الوسط.',
        en: 'Symmetric central reply by Black.',
      },
    },
    {
      san: 'Nc3',
      style: 'flexible',
      explanation: {
        ar: 'يبدأ افتتاح فيينا بحماية الوسط ومرونة كاملة في التخطيط.',
        en: 'Launches the Vienna Game with solid protection and wide flexibility.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الوزير لحماية وسطك مع الحفاظ على خيار الهجوم الجناحي.',
        en: 'Develop your queenside knight to defend the center flexibly.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير طبيعي من الأسود يحمي بيدق الوسط.',
        en: 'Natural knight development defending the central pawn.',
      },
    },
    {
      san: 'Bc4',
      style: 'aggressive',
      explanation: {
        ar: 'يصوّب الفيل نحو أضعف نقطة حول ملك الأسود.',
        en: 'Aims straight at Black’s weakest kingside pawn.',
      },
      quizHint: {
        ar: 'انشر فيلك الفاتح على وتر نشط يستهدف جناح ملك خصمك.',
        en: 'Bring your light-squared bishop out targeting the fragile pawn near Black’s king.',
      },
    },
  ],
  lines: [
    {
      lineId: 'vienna-max-lange-delayed-f4',
      title: {
        ar: 'جامبيت فيينا المؤجل ضد (3... Nf6)',
        en: 'Delayed Flank Strike vs. (3... Nf6)',
      },
      whiteSystemLabel: {
        ar: '3... Nf6 ثم 4. d3',
        en: '3... Nf6 then 4. d3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'تحضير أنيق يحمي بيدق الوسط أولاً ثم ينفجر بدفعة الجناح في توقيت مثالي بعد تطوير الفيل.',
        en: 'A polished setup securing the center first before unleashing a well-timed flank strike.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه ويهدد تضحية تكتيكية مؤقتة في الوسط.',
            en: 'Black develops while eyeing a central fork trick.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يمنع كل الحيل التكتيكية ويفتح لفيل المربعات السوداء.',
            en: 'Shuts down central fork tricks and opens your dark-squared bishop.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي بخطوة متزنة تفسح المجال لفيلك المظلم وتمنع الحيل.',
            en: 'Reinforce your center pawn quietly to prevent tricks and free your other bishop.',
          },
        },
        {
          san: 'Bc5',
          style: 'balanced',
          explanation: {
            ar: 'تطوير كلاسيكي متماثل من الأسود.',
            en: 'Classical mirroring bishop development.',
          },
        },
        {
          san: 'f4',
          style: 'aggressive',
          explanation: {
            ar: 'الجامبيت المؤجل: يهاجم وسط الأسود في ظل حماية محكمة لكل قطع الأبيض.',
            en: 'Delayed flank break striking the center while every piece stays backed up.',
          },
          quizHint: {
            ar: 'اضرب وسط خصمك بدفعة هجومية من بيدق جناح الملك الآن.',
            en: 'Launch the delayed kingside pawn break against Black’s center.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحاول الأسود الحفاظ على البيدق المركزي.',
            en: 'Black reinforces the center calmly.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يمنع تهديدات الوزير ويهيئ للتبييت الآمن.',
            en: 'Covers key diagonals and readies castling.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك لتكمل تطويرك وتجهز التبييت.',
            en: 'Develop your kingside knight to prepare safe castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه مبكراً.',
            en: 'Black castles early for safety.',
          },
        },
        {
          san: 'Na4',
          style: 'positional',
          explanation: {
            ar: 'يصطاد فيل الأسود القوي لضمان أفضلية الفيلين وتخفيف الضغط على التبييت.',
            en: 'Targets Black’s strong bishop to claim the bishop pair and make castling effortless.',
          },
          quizHint: {
            ar: 'أرسل حصانك نحو حافة جناح الوزير لمطاردة فيل الخصم النشط.',
            en: 'Shift your knight toward the queenside edge to hunt Black’s strong bishop.',
          },
        },
      ],
    },
    {
      lineId: 'vienna-max-lange-bc5',
      title: {
        ar: 'مناورة الهدوء ضد (3... Bc5)',
        en: 'Calm Plan vs. (3... Bc5)',
      },
      whiteSystemLabel: {
        ar: '3... Bc5 و 4. Qg4',
        en: '3... Bc5 & 4. Qg4',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'ضربة تكتيكية كلاسيكية لاختبار دقة الأسود: تهدد جناح ملكه مباشرة وتجبره على دفاع غير مريح.',
        en: 'A razor-sharp classic probe putting immediate pressure on Black’s kingside pawn structure.',
      },
      moves: [
        {
          san: 'Bc5',
          style: 'balanced',
          explanation: {
            ar: 'يحاكي الأسود تطوير الفيل قبل إخراج الحصان.',
            en: 'Black mirrors bishop development before bringing out the knight.',
          },
        },
        {
          san: 'Qg4',
          style: 'aggressive',
          explanation: {
            ar: 'هجوم جريء يستهدف بيدق الجناح الضعيف فوراً بعد غياب الدفاع.',
            en: 'Bold queen sortie attacking Black’s unprotected kingside pawn immediately.',
          },
          quizHint: {
            ar: 'فعّل وزيرك نحو جناح الملك لتستهدف البيدق غير المحمي أمام الملك.',
            en: 'Swing your queen to the kingside attacking the newly unprotected pawn.',
          },
        },
        {
          san: 'Qf6',
          style: 'tactical',
          explanation: {
            ar: 'يدافع الأسود عن الجناح ويهدد بكش مات مضاد.',
            en: 'Black defends actively while threatening mate back.',
          },
        },
        {
          san: 'Nd5',
          style: 'tactical',
          explanation: {
            ar: 'رد ساحق يهاجم الوزير ويهدد تدمير جناح الوزير بكش خطير.',
            en: 'A stunning counter hitting Black’s queen and threatening a devastating fork.',
          },
          quizHint: {
            ar: 'اقفز بحصانك نحو قلب الرقعة لتهاجم الوزير وتهدد اختراقاً حاسماً.',
            en: 'Leap your knight into the heart of Black’s camp to hit the queen and threaten a fork.',
          },
        },
        {
          san: 'Qxf2+',
          style: 'tactical',
          explanation: {
            ar: 'يلتقط الأسود البيدق بكش لكنه يترك ملكه مكشوفاً للهجوم.',
            en: 'Black grabs the pawn with check, but the queen overextends.',
          },
        },
        {
          san: 'Kd1',
          style: 'tactical',
          explanation: {
            ar: 'يحمي الملك بثبات ويُبقي كل تهديدات الأبيض القاتلة قائمة.',
            en: 'Tucks the king safely while keeping every devastating counter-threat alive.',
          },
          quizHint: {
            ar: 'تحرك بملكك جانباً إلى مربع آمن يبقي تهديدات هجومك كلها قائمة.',
            en: 'Sidestep your king cleanly to stay safe while keeping your threats crashing through.',
          },
        },
        {
          san: 'Kf8',
          style: 'solid',
          explanation: {
            ar: 'يفقد الأسود حق التبييت لإنقاذ بيادقه.',
            en: 'Black forfeits castling rights to save the kingside.',
          },
        },
        {
          san: 'Nh3',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الوزير الأسود المحاصر ويدخله في مأزق مع تقدم تطويري مذهل.',
            en: 'Develops with tempo chasing the overextended queen while activating the rook.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك عبر الحافة لتهاجم وزير الخصم المتوغل.',
            en: 'Bring out your kingside knight via the rim to chase Black’s exposed queen.',
          },
        },
      ],
    },
    {
      lineId: 'vienna-max-lange-na5',
      title: {
        ar: 'مواجهة (3... Na5)',
        en: 'Handling Early (3... Na5)',
      },
      whiteSystemLabel: {
        ar: '3... Na5',
        en: '3... Na5',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'عندما يحاول الأسود خطف الفيل مبكراً، يتجاوب الأبيض بتطوير متقن وميزة في السيطرة على الوسط.',
        en: 'When Black hunts your bishop early, White secures strong central play and a lasting lead in tempo.',
      },
      moves: [
        {
          san: 'Na5',
          style: 'positional',
          explanation: {
            ar: 'يتجه الأسود مبكراً لحرمان الأبيض من فيله القوي.',
            en: 'Black tries to grab White’s light-squared bishop immediately.',
          },
        },
        {
          san: 'Be2',
          style: 'positional',
          explanation: {
            ar: 'يحفظ الفيل سليماً ويجعل حصان الأسود معزولاً على حافة الرقعة.',
            en: 'Preserves the bishop cleanly, leaving Black’s knight awkwardly stranded on the rim.',
          },
          quizHint: {
            ar: 'اسحب فيلك إلى مربع آمن يحافظ عليه ويترك حصان الخصم بعيداً عن الوسط.',
            en: 'Tuck your bishop safely back so Black’s knight ends up stranded on the edge.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأسود تطوير جناح الملك.',
            en: 'Black gets on with kingside development.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يهاجم بيدق الوسط ويجهز للتبييت.',
            en: 'Natural knight development hitting the center pawn.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك لتهاجم بيدق خصمك الوسطي.',
            en: 'Develop your kingside knight to pressure Black’s center pawn.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يقرّ الأسود بإضاعة الوقت ويعيد حصانه لحماية الوسط.',
            en: 'Black admits the wasted tempo and returns to defend.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يستثمر الأبيض الوقت المكتسب للسيطرة فوراً على الوسط.',
            en: 'Pounces on the lost tempo by blowing open the center.',
          },
          quizHint: {
            ar: 'استغل تأخر الخصم وادفع بيدق الوزير خطوتين لفتح الوسط.',
            en: 'Exploit Black’s lost tempo with a central queen pawn break.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط مضطراً.',
            en: 'Black is forced to open the middle.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'يتمركز الحصان في منتصف الرقعة بتفوق واضح في النشاط.',
            en: 'Centralizes the knight strongly with a clear lead in activity.',
          },
          quizHint: {
            ar: 'استعد البيدق المركزي بحصانك لتفرض سيطرتك على قلب الرقعة.',
            en: 'Recapture in the center with your knight to dominate the board.',
          },
        },
      ],
    },
  ],
});

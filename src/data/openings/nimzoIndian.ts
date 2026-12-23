import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const NIMZO_INDIAN_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'nimzo-indian-classical',
  eco: 'E32 / E38',
  title: {
    ar: 'النيمزو-هندي — الكلاسيكي (4. Qc2)',
    en: 'Nimzo-Indian Defense — Classical (4. Qc2)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 — خطط بالأسود',
    en: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع النيمزو-هندي الكلاسيكي بالأسود!',
      en: 'Welcome to the Classical Nimzo-Indian for Black!',
    },
    coreIdea: {
      ar: 'تثبيت حصان الأبيض للسيطرة على المربعات السوداء في الوسط بالقطع، والرد على حماية الوزير بتطوير صلب وتفجير مضبوط للوسط.',
      en: 'Clamp down on central dark squares by pinning White’s knight, then counter the queen’s shield with rapid castling and crisp central strikes.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبدأ الأبيض بالسيطرة الصلبة على الوسط.',
        en: 'White claims central space.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'رد مرن يمنع الأبيض من احتلال الوسط بحرية.',
        en: 'Flexible development controlling central squares.',
      },
      quizHint: {
        ar: 'انشر حصان جناح الملك لتمنع الأبيض من السيطرة المطلقة على الوسط.',
        en: 'Develop your kingside knight to watch the middle flexibly.',
      },
    },
    {
      san: 'c4',
      style: 'balanced',
      explanation: {
        ar: 'يتحدى الأبيض الوسط من جناح الوزير.',
        en: 'White expands on the queenside.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'يفتح طريق الفيل المظلم نحو التثبيت القوي.',
        en: 'Opens the dark-squared bishop toward the classic pin.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم.',
        en: 'Step your king pawn forward one square to free your dark-squared bishop.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يدعم الأبيض وسطه ملوحاً بالتمدد الكامل.',
        en: 'White prepares broad central expansion.',
      },
    },
    {
      san: 'Bb4',
      style: 'positional',
      explanation: {
        ar: 'الدفاع النيمزو-هندي: تثبيت عبقري يفرض سيطرة قوية على قلب الوسط.',
        en: 'Nimzo-Indian Defense: iconic pin seizing dark-square control over the center.',
      },
      quizHint: {
        ar: 'طوّر فيلك المظلم لتثبت حصان جناح الوزير وتكبح تمدد الأبيض.',
        en: 'Develop your dark-squared bishop actively to pin White’s queenside knight.',
      },
    },
    {
      san: 'Qc2',
      style: 'positional',
      explanation: {
        ar: 'التفريعة الكلاسيكية (كابابلانكا): تتجنب تشويه البيادق مع حماية الحصان.',
        en: 'Classical Variation: stops doubled pawns at the cost of a queen tempo.',
      },
    },
  ],
  lines: [
    {
      lineId: 'nimzo-classical-oo',
      title: {
        ar: 'التطوير السريع (4... O-O)',
        en: 'Rapid Castling (4... O-O)',
      },
      whiteSystemLabel: {
        ar: '4... O-O الرئيسي',
        en: '4... O-O Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'خيار العصر الحديث: تأمين الملك فوراً ثم الانقضاض على الوسط قبل أن يكتمل انتشار الأبيض.',
        en: 'The modern favorite: castle immediately to exploit White’s slow queen move with swift central play.',
      },
      moves: [
        {
          san: 'O-O',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التبييت المبكر: يحافظ على المرونة ويستعد لكسر الوسط بسرعة.',
            en: 'Fast castling preserving maximum flexibility to hit the center.',
          },
          explanation: {
            ar: 'يسبق الأسود بتأمين ملكه مستغلاً إضاعة الأبيض لنقلة بالوزير.',
            en: 'Gets the king tucked away while White lags behind slightly.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن لتسبق الأبيض في التعبئة.',
            en: 'Castle kingside swiftly to build a lead in development.',
          },
        },
        {
          san: 'a3',
          style: 'aggressive',
          explanation: {
            ar: 'يسأل الأبيض الفيل عن قراره فوراً.',
            en: 'White forces your bishop to commit.',
          },
        },
        {
          san: 'Bxc3+',
          style: 'positional',
          explanation: {
            ar: 'تكسير محسوب يوازن بين ميزة الفيلين وخفة تطوير الأسود.',
            en: 'Crisp trade sacrificing the bishop pair for superior piece harmony.',
          },
          quizHint: {
            ar: 'بادل فيلك المهدد بالحصان بكش لتشتت وقت الأبيض.',
            en: 'Trade your challenged bishop for White’s knight with check.',
          },
        },
        {
          san: 'Qxc3',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالوزير لتظل بيادقه سليمة.',
            en: 'White recaptures cleanly with the queen.',
          },
        },
        {
          san: 'b6',
          style: 'positional',
          explanation: {
            ar: 'يمهد لفيانتشيتو الفيل الفاتح لمحاصرة وسط الأبيض.',
            en: 'Prepares to slice across the center with your light-squared bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتفتح بيت فيلك الفاتح على الوتر الطويل.',
            en: 'Push your queenside b-pawn one step to prepare your light-squared bishop fianchetto.',
          },
        },
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'يثبّت الأبيض حصان جناح الملك.',
            en: 'White pins your knight actively.',
          },
        },
        {
          san: 'Bb7',
          style: 'positional',
          explanation: {
            ar: 'فيل عملاق يضبط قلب الوسط ويوازن تهديد الأبيض.',
            en: 'Dominant diagonal bishop aiming straight at White’s kingside.',
          },
          quizHint: {
            ar: 'ضع فيلك الفاتح على الوتر الطويل لتزيد الضغط على الوسط وجناح الملك.',
            en: 'Place your light-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يثبت الأبيض وسطه استعداداً للتطوير.',
            en: 'White shores up the center.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يتابع خطة دفاع صلب مع ضغط قادم على التثبيت.',
            en: 'Solid flexible setup ready to challenge the pin anytime.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتحفظ مرونة دفاعك وتراقب الوسط.',
            en: 'Step your queen pawn modestly forward to fortify the center.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-classical-d5',
      title: {
        ar: 'تحدي الوسط الكلاسيكي (4... d5)',
        en: 'Central Stand (4... d5)',
      },
      whiteSystemLabel: {
        ar: '4... d5 الكلاسيكي',
        en: '4... d5 Classic',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يواجه الوسط بالوسط فوراً لمنع الأبيض من حصد أي مساحة مجانية.',
        en: 'Contest White’s central ambitions instantly with rock-solid classical control.',
      },
      moves: [
        {
          san: 'd5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التحدي المباشر: تقابل الوسط بالوسط لمنع التمدد الأبيض المريح.',
            en: 'Direct challenge meeting center with center right away.',
          },
          explanation: {
            ar: 'يمنع الأبيض من دفع بيدق الملك ويبني جداراً متيناً.',
            en: 'Clamps down on central expansion immediately.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتواجه وسط الأبيض مباشرة.',
            en: 'Push your queen pawn two squares to challenge White’s center directly.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يبسط الأبيض التوتر مبكراً.',
            en: 'White releases central tension.',
          },
        },
        {
          san: 'exd5',
          style: 'solid',
          explanation: {
            ar: 'يفتح طريق الفيل الفاتح فوراً مع توازن صلب.',
            en: 'Frees your light-squared bishop cleanly.',
          },
          quizHint: {
            ar: 'استعد بيدق الوسط ببيدق الملك لتفتح طريق فيلك الفاتح.',
            en: 'Recapture with your king pawn to free your light-squared bishop.',
          },
        },
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'تثبيت كلاسيكي ضد الحصان.',
            en: 'White pins your knight actively.',
          },
        },
        {
          san: 'h6',
          style: 'aggressive',
          explanation: {
            ar: 'يسأل الفيل فوراً عن خطته لتخفيف الضغط.',
            en: 'Immediately asks White’s bishop for clarity.',
          },
          quizHint: {
            ar: 'هاجم الفيل المثبّت بدفعة صغيرة لبيدق حافة جناح الملك.',
            en: 'Challenge White’s pinning bishop with your kingside rook pawn.',
          },
        },
        {
          san: 'Bh4',
          style: 'solid',
          explanation: {
            ar: 'يحفظ الأبيض التثبيت.',
            en: 'White drops back preserving the pin.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة حيوية تكسر تماسك وسط الأبيض وتفعل قطع الأسود.',
            en: 'Energetic flank blow undermining White’s central anchor.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض بدفع بيدق جناح الوزير خطوتين لتكسر تماسكه.',
            en: 'Undermine White’s center with a forceful queenside flank pawn thrust.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-classical-c5',
      title: {
        ar: 'هجوم الجناح المضاد (4... c5)',
        en: 'Dynamic Counter (4... c5)',
      },
      whiteSystemLabel: {
        ar: '4... c5 النشطة',
        en: '4... c5 Active',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'رد جريء يقابل بطء الوزير بضغط سريع ومباشر على هيكل وسط الأبيض.',
        en: 'An ambitious strike hitting White’s center immediately while White’s queen wanders.',
      },
      moves: [
        {
          san: 'c5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الهجوم السريع: تضرب وسط الأبيض فوراً لتستغل بطء حركة الوزير.',
            en: 'Immediate flank break punishing White’s early queen move.',
          },
          explanation: {
            ar: 'يخلق توتراً فورياً على بيدق وسط الأبيض.',
            en: 'Immediately pressures White’s queen pawn.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض بدفعة جريئة من بيدق جناح الوزير.',
            en: 'Challenge White’s center boldly with your queenside flank pawn.',
          },
        },
        {
          san: 'dxc5',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأبيض الوسط لتبسيط المواجهة.',
            en: 'White captures to open the central lines.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'أمان الملك أولاً قبل استرداد البيدق بنشاط متفوق.',
            en: 'Castles smoothly before reclaiming the pawn with easy development.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن قبل استعادة البيدق.',
            en: 'Castle kingside safely before retrieving the flank pawn.',
          },
        },
        {
          san: 'a3',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الأبيض الفيل النشط.',
            en: 'White pokes your active bishop.',
          },
        },
        {
          san: 'Bxc5',
          style: 'balanced',
          explanation: {
            ar: 'يسترد البيدق بتطور رائع دون التخلي عن الفيل!',
            en: 'Recovers the pawn cleanly and keeps the strong bishop active.',
          },
          quizHint: {
            ar: 'اسحب فيلك المهدد ليلتقط البيدق الإضافي وينتشر بنشاط.',
            en: 'Pull your bishop back onto the active diagonal capturing the extra pawn.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يحاول الأبيض اللحاق في التعبئة.',
            en: 'White develops kingside pieces.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود التطوير بمبادرة سلسة وواضحة.',
            en: 'Completes brisk development with active central play.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليعزز ضغطك على قلب الوسط.',
            en: 'Develop your queenside knight toward the center.',
          },
        },
      ],
    },
  ],
});

export const NIMZO_INDIAN_RUBINSTEIN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'nimzo-indian-rubinstein',
  eco: 'E46 / E54',
  title: {
    ar: 'النيمزو-هندي — روبنشتاين (4. e3)',
    en: 'Nimzo-Indian Defense — Rubinstein (4. e3)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 — خطط بالأسود',
    en: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في خط روبنشتاين ضد النيمزو-هندي بالأسود!',
      en: 'Welcome to facing the Rubinstein Nimzo-Indian (4. e3)!',
    },
    coreIdea: {
      ar: 'مقابل خطة التطوير الهادئ للأبيض، يسارع الأسود بالتبييت وتفجير الوسط في اللحظة الدقيقة لضمان مساواة كاملة وفرص فوز حقيقية.',
      en: 'Against White’s quietest, most classical try, stay disciplined: castle swiftly, clamp central squares, and tear open the center with crisp timing.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة أولية من الأبيض.',
        en: 'White occupies the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير مرن يمنع احتلال الوسط مجاناً.',
        en: 'Flexible knight development watching central squares.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتنافس على وسط الرقعة.',
        en: 'Develop your kingside knight flexibly toward the center.',
      },
    },
    {
      san: 'c4',
      style: 'balanced',
      explanation: {
        ar: 'توسع كلاسيكي في جناح الوزير.',
        en: 'White expands from the flank.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'يفتح طريق الفيل المظلم.',
        en: 'Clears the dark-squared bishop.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوة واحدة لتفتح لفيلك المظلم.',
        en: 'Push your king pawn forward one square to free your dark-squared bishop.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'تحضير للضغط الوسطي.',
        en: 'White adds central strength.',
      },
    },
    {
      san: 'Bb4',
      style: 'positional',
      explanation: {
        ar: 'تثبيت الحصان لانتزاع السيطرة على قلب الرقعة.',
        en: 'Classic Nimzo-Indian pin locking White’s knight down.',
      },
      quizHint: {
        ar: 'انشر فيلك المظلم لتثبت حصان جناح الوزير الأبيض.',
        en: 'Develop your dark-squared bishop to pin White’s queenside knight.',
      },
    },
    {
      san: 'e3',
      style: 'solid',
      explanation: {
        ar: 'نظام روبنشتاين: الأكثر شعبية ومرونة بين أبطال العالم.',
        en: 'Rubinstein System: White’s solidest, most flexible classical choice.',
      },
    },
  ],
  lines: [
    {
      lineId: 'nimzo-rubinstein-main-oo',
      title: {
        ar: 'المواجهة الرئيسية (4... O-O 5. Bd3 d5)',
        en: 'Mainline Clash (4... O-O & d5)',
      },
      whiteSystemLabel: {
        ar: 'الخط الرئيسي',
        en: 'Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'الصلابة المطلقة: يبني الأسود وسطاً كلاسيكياً متماسكاً ثم يعادل اللعب بضربة جانبية موقوتة.',
        en: 'Rock-solid classical blueprint: castle immediately, strike the center, and free both pieces cleanly.',
      },
      moves: [
        {
          san: 'O-O',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التبييت المبكر: الخيار الأكثر مرونة ضد نظام روبنشتاين.',
            en: 'Flexible castling keeping all central counter-options alive.',
          },
          explanation: {
            ar: 'يضع الملك في الأمان ويحافظ على خيارات الوسط كلها مفتوحة.',
            en: 'Tucks the king safely before deciding the central pawn structure.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن قبل حسم الوسط.',
            en: 'Castle kingside swiftly before choosing your central setup.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يوجه الأبيض الفيل نحو جناح الملك.',
            en: 'White aims the bishop toward your kingside.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يوقف الأبيض تماماً ويحرس المربعات المركزية بقوة.',
            en: 'Clamps firmly on the center and anchors key light squares.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتنافس على وسط الرقعة بقوة.',
            en: 'Advance your queen pawn two squares to stand firm in the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض التطوير الطبيعي.',
            en: 'Natural kingside development.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يفتح التوتر المضبوط ويدخل خطوط كاربوف/كاسباروف الكلاسيكية.',
            en: 'The thematic strike dismantling White’s central bind.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض الآن بدفع بيدق جناح الوزير خطوتين.',
            en: 'Strike back at White’s center with your queenside flank pawn.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه.',
            en: 'White castles too.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يُكمل الضغط على وسط الأبيض بانسجام كامل.',
            en: 'Develops harmoniously, turning up the heat on the middle.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير ليزيد الضغط على قلب الوسط.',
            en: 'Develop your queenside knight to reinforce central tension.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-rubinstein-b6',
      title: {
        ar: 'خطة الفيانتشيتو (4... b6)',
        en: 'Fianchetto Setup (4... b6)',
      },
      whiteSystemLabel: {
        ar: '4... b6 المرنة',
        en: '4... b6 Flexible',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'تأكيد السيطرة الكاملة على المربعات الوسطية بإشراك الفيل الفاتح على الوتر الطويل مبكراً.',
        en: 'Double down on dark-square control by flinging your light-squared bishop down the long diagonal early.',
      },
      moves: [
        {
          san: 'b6',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'فيانتشيتو الجناح: ينشط الفيل الفاتح باكراً للسيطرة على المربع المحوري في الوسط.',
            en: 'Quick fianchetto putting immediate pressure down the central long diagonal.',
          },
          explanation: {
            ar: 'يستعد لفرض سيطرة ساحقة على المربعات المركزية.',
            en: 'Prepares to clamp down on the central dark squares.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتفتح بيت فيلك الفاتح على الوتر الطويل.',
            en: 'Push your queenside b-pawn one square to prepare your light-squared bishop fianchetto.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يطوّر الأبيض فيله الفاتح.',
            en: 'White brings out the light-squared bishop.',
          },
        },
        {
          san: 'Bb7',
          style: 'positional',
          explanation: {
            ar: 'يهاجم جناح ملك الأبيض فوراً ويدفع حصانه للدفاع.',
            en: 'Slices menacingly toward White’s kingside pawn immediately.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح على الوتر الطويل ليضغط نحو جناح ملك الأبيض.',
            en: 'Place your light-squared bishop onto the long diagonal attacking kingside.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'يحرس الأبيض المربعات المهمة.',
            en: 'White develops naturally to protect the center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه متأهباً لضرب الوسط.',
            en: 'Tucks the king away early.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside swiftly.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأبيض قصيراً.',
            en: 'White castles safely too.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يحطم طموح الأبيض بتقدم الوسط ويبقي الفيلين فعّالين.',
            en: 'Snuffs out central expansion and anchors both bishops.',
          },
          quizHint: {
            ar: 'ثبّت وسطك الآن بدفع بيدق الوزير خطوتين لتكبح الأبيض.',
            en: 'Stake your central claim with a two-square queen pawn push.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-rubinstein-c5-hübner',
      title: {
        ar: 'ضربة هوبنر (4... c5)',
        en: 'Hübner Setup (4... c5)',
      },
      whiteSystemLabel: {
        ar: '4... c5',
        en: '4... c5',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'بناء استراتيجي عميق يحاصر بنية بيادق الأبيض ويضاعف من فعالية حصاني الأسود.',
        en: 'Deep positional clamp targeting White’s pawns and turning minor pieces into superstars.',
      },
      moves: [
        {
          san: 'c5',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'تشكيل هوبنر: يضغط على وسط الأبيض فوراً ويحضر لحصار هيكلي مستمر.',
            en: 'Hübner plan pressuring White’s center right away to target pawn structure.',
          },
          explanation: {
            ar: 'يتحدى بيدق وسط الأبيض دون التزام مبكر بوسط متماثل.',
            en: 'Attacks the center dynamically while staying structurally flexible.',
          },
          quizHint: {
            ar: 'اضغط على وسط الأبيض بدفع بيدق جناح الوزير خطوتين.',
            en: 'Challenge White’s center immediately with your queenside flank pawn.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير كلاسيكي متزن.',
            en: 'White keeps flexible kingside development.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يتحضّر لحصار المربع المركزي إن بادل الأبيض الفيلين.',
            en: 'Prepares a positional blockade targeting White’s pawn weaknesses.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليزيد الضغط على وسط الأبيض.',
            en: 'Bring out your queenside knight to tighten your central grip.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير نشط نحو جناح الملك.',
            en: 'White develops the light-squared bishop actively.',
          },
        },
        {
          san: 'Bxc3+',
          style: 'positional',
          explanation: {
            ar: 'السمة الأساسية لهوبنر: تسليم الفيل مقابل إفساد بنية بيادق الأبيض وحصارها للأبد.',
            en: 'Signature Hübner exchange: wreck White’s queenside pawns permanently.',
          },
          quizHint: {
            ar: 'بادل فيلك بحصان الأبيض بكش لتشوه هيكل بيادقه.',
            en: 'Trade your bishop for White’s knight with check to damage the queenside pawns.',
          },
        },
        {
          san: 'bxc3',
          style: 'balanced',
          explanation: {
            ar: 'بيادق مضاعفة أصبحت هدفاً استراتيجياً للأسود.',
            en: 'Doubled pawns become a crisp long-term target.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يكمل بناء السور الفولاذي الذي يخنق فيلي الأبيض تماماً.',
            en: 'Constructs a fortress that locks White’s bishop pair behind pawns.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتكمل الجدار الدفاعي الصلب.',
            en: 'Step your queen pawn modestly forward to seal the solid blockade.',
          },
        },
      ],
    },
  ],
});

export const NIMZO_INDIAN_SAMISCH_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'nimzo-indian-samisch',
  eco: 'E24 / E29',
  title: {
    ar: 'النيمزو-هندي — ساميش (4. a3)',
    en: 'Nimzo-Indian Defense — Sämisch (4. a3)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. a3 — خطط بالأسود',
    en: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. a3 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة تفريعة ساميش الحادة ضد النيمزو-هندي!',
      en: 'Welcome to battling the sharp Sämisch Nimzo-Indian (4. a3)!',
    },
    coreIdea: {
      ar: 'استغل تشويه بيادق الأبيض فوراً بالحصار الدقيق وتوجيه كامل ضغطك نحو بيدقه المتروك وحيداً على جناح الوزير.',
      en: 'Punish White’s doubled pawns immediately: build an ironclad blockade and swarm the helpless doubled pawn with swift coordinated attack.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة أولية من الأبيض.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير مرن.',
        en: 'Flexible knight development.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتنافس على وسط الرقعة.',
        en: 'Develop your kingside knight flexibly toward the center.',
      },
    },
    {
      san: 'c4',
      style: 'balanced',
      explanation: {
        ar: 'توسع كلاسيكي.',
        en: 'White expands from the flank.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'يمهد لإخراج الفيل المظلم.',
        en: 'Clears your dark-squared bishop.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوة واحدة لتفتح طريق فيلك المظلم.',
        en: 'Step your king pawn forward one square to free your dark-squared bishop.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'تحضير للضغط الوسطي.',
        en: 'White prepares broad central play.',
      },
    },
    {
      san: 'Bb4',
      style: 'positional',
      explanation: {
        ar: 'تثبيت الحصان على طريقة النيمزو-هندي.',
        en: 'Classic Nimzo-Indian pin.',
      },
      quizHint: {
        ar: 'انشر فيلك المظلم لتثبت حصان جناح الوزير الأبيض.',
        en: 'Develop your dark-squared bishop to pin White’s queenside knight.',
      },
    },
    {
      san: 'a3',
      style: 'aggressive',
      explanation: {
        ar: 'ساميش: يتحدى الفيل فوراً طمعاً في ميزة الفيلين مقابل قبول بيادق مضاعفة.',
        en: 'Sämisch: demands clarity right now, trading pawn structure for the bishop pair.',
      },
    },
    {
      san: 'Bxc3+',
      style: 'positional',
      explanation: {
        ar: 'يجعل الأبيض يعاني من بيادق مضاعفة ثابتة على جناح الوزير.',
        en: 'Inflicts permanent doubled queenside pawns right away.',
      },
      quizHint: {
        ar: 'بادل فيلك بالحصان بكش لتشوه بيادق جناح وزير الأبيض.',
        en: 'Capture White’s knight with check to damage White’s pawn structure.',
      },
    },
    {
      san: 'bxc3',
      style: 'aggressive',
      explanation: {
        ar: 'يدعم الأبيض وسطه لكنه يترك هدفاً واضحاً أمام الأسود.',
        en: 'Bolsters the center while creating a crystal-clear target pawn.',
      },
    },
  ],
  lines: [
    {
      lineId: 'nimzo-samisch-blockade-c5',
      title: {
        ar: 'الحصار الكلاسيكي (5... c5)',
        en: 'Blockade Strike (5... c5)',
      },
      whiteSystemLabel: {
        ar: '5... c5 الرئيسي',
        en: '5... c5 Mainline',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'أشهر خطة ضد ساميش: تثبيت البيدق المضاعف ومهاجمته بالحصان والوزير والفيل دفعة واحدة.',
        en: 'Classic blockade: freeze White’s weak front pawn and pile every queenside piece onto it.',
      },
      moves: [
        {
          san: 'c5',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الحصار الكلاسيكي: يثبّت البيدق المضاعف ويضغط على الوسط فوراً.',
            en: 'Classic blockade freezing the doubled pawn and hitting the center early.',
          },
          explanation: {
            ar: 'يضغط فوراً على وسط الأبيض ويثبّت البيدق المضاعف هدفاً دائماً.',
            en: 'Immediately challenges White’s center while setting up the siege.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض بدفع بيدق جناح الوزير خطوتين لتحاصر بيادقه المضاعفة.',
            en: 'Push your queenside flank pawn two squares to start blockading White’s doubled pawns.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يجهز الأبيض للتطوير الهادئ والهجوم لاحقاً.',
            en: 'White prepares smooth kingside development.',
          },
        },
        {
          san: 'Nc6',
          style: 'positional',
          explanation: {
            ar: 'يُعد لمناورة الحصان السحرية لخنق البيدق الضعيف للأبد.',
            en: 'Prepares the signature knight hop to attack the vulnerable pawn forever.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتضغط على المربع الأوسط وتعد لمحاصرة البيدق الضعيف.',
            en: 'Develop your queenside knight to eye White’s weak doubled pawn.',
          },
        },
        {
          san: 'Bd3',
          style: 'aggressive',
          explanation: {
            ar: 'يوجه الأبيض الفيل نحو جناح الملك.',
            en: 'White aims the bishop toward your kingside.',
          },
        },
        {
          san: 'b6',
          style: 'positional',
          explanation: {
            ar: 'تمهيد لإشراك الفيل الفاتح في الحصار القاتل.',
            en: 'Prepares to swing your light-squared bishop onto the siege diagonal.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتعدّ فيلك الفاتح للحصار.',
            en: 'Push your queenside b-pawn one step to prepare activating your light-squared bishop.',
          },
        },
        {
          san: 'Ne2',
          style: 'aggressive',
          explanation: {
            ar: 'يجهز الأبيض لدفعة هجومية كبيرة في جناح الملك.',
            en: 'White prepares an aggressive kingside pawn storm.',
          },
        },
        {
          san: 'Ba6',
          style: 'positional',
          explanation: {
            ar: 'ضربة موضعية مذهلة: يصوّب الفيل مباشرة نحو بيدق الأبيض المضاعف المحاصر!',
            en: 'A positional masterpiece: pins pressure directly onto White’s helpless front pawn.',
          },
          quizHint: {
            ar: 'ضع فيلك الفاتح على حافة جناح الوزير ليهاجم بيدق الأبيض الضعيف مباشرة.',
            en: 'Place your light-squared bishop on the queenside edge targeting the weak doubled pawn.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-samisch-d6',
      title: {
        ar: 'تشكيل الجدار (5... d6)',
        en: 'Solid Fortress (5... d6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 5... d6',
        en: 'vs. 5... d6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'إغلاق ذكي لوسط الرقعة يحرم فيلي الأبيض من الأوتار المفتوحة ويدخلك في مناورة استراتيجية مريحة.',
        en: 'Lock the center closed to render White’s bishop pair harmless while maneuvering smoothly.',
      },
      moves: [
        {
          san: 'd6',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'تشكيل الجدار: يغلق الوسط تماماً ليحرم فيلي الأبيض من الأوتار المفتوحة.',
            en: 'Solid wall locking the center closed against White’s bishop pair.',
          },
          explanation: {
            ar: 'يحفظ الوسط مغلقاً ويمهد لضربة سريعة بالبيدق لاحقاً.',
            en: 'Keeps the center sturdy and prepares future undermining.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوة واحدة لتحفظ صلابة وسطك وتحدّ من فيلي الأبيض.',
            en: 'Step your queen pawn forward one square to keep White’s bishops blunted.',
          },
        },
        {
          san: 'f3',
          style: 'aggressive',
          explanation: {
            ar: 'يسعى الأبيض لاجتياح الوسط بالبيادق.',
            en: 'White aims for a giant central pawn duo.',
          },
        },
        {
          san: 'e5',
          style: 'positional',
          explanation: {
            ar: 'يغلق الوسط تماماً في وجه فيلي الأبيض ويمنعهما من التنفس.',
            en: 'Freezes the center solid so White’s bishops stare at concrete.',
          },
          quizHint: {
            ar: 'ثبّت وسط الرقعة بدفع بيدق الملك خطوة إضافية لإغلاق خطوط فيلي الأبيض.',
            en: 'Advance your king pawn one more square to lock White’s bishops out of action.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يمدد الأبيض سلسلته البيدقية.',
            en: 'White closes the middle further.',
          },
        },
        {
          san: 'Nc6',
          style: 'positional',
          explanation: {
            ar: 'يعيد الضغط نحو جناح الوزير الضعيف.',
            en: 'Swivels smoothly toward White’s vulnerable queenside pawns.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتركز ضغطك على نقاط ضعف الأبيض.',
            en: 'Develop your queenside knight to target White’s fragile squares.',
          },
        },
        {
          san: 'Be3',
          style: 'balanced',
          explanation: {
            ar: 'يدعم الأبيض وسطه بانتشار طبيعي.',
            en: 'White reinforces the central wedge.',
          },
        },
        {
          san: 'b6',
          style: 'positional',
          explanation: {
            ar: 'تهيئة كلاسيكية لمحاصرة البيدق المتقدم بالفيل.',
            en: 'Prepares to clamp White’s queenside target down with the bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتعدّ فيلك الفاتح للحصار.',
            en: 'Push your queenside b-pawn one step to free your light-squared bishop.',
          },
        },
      ],
    },
    {
      lineId: 'nimzo-samisch-b6',
      title: {
        ar: 'الحصار السريع (5... b6)',
        en: 'Rapid Siege (5... b6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 5... b6',
        en: 'vs. 5... b6',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'انطلاق مباشر لمحاصرة بيدق جناح الوزير الأبيض بأسرع صورة ممكنة.',
        en: 'Waste zero time: rush your light-squared bishop straight out against White’s fragile front pawn.',
      },
      moves: [
        {
          san: 'b6',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الحصار السريع: ينطلق بالفيل فوراً ضد بيدق الأبيض المضاعف دون إضاعة أي نقلة.',
            en: 'Rapid siege racing your light-squared bishop straight against the weak pawn.',
          },
          explanation: {
            ar: 'يوجه خطة الأسود فوراً نحو جناح الوزير الهش.',
            en: 'Immediately sets up the siege against White’s doubled pawn.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتعدّ فيلك الفاتح بسرعة.',
            en: 'Make a quiet queenside pawn push to prepare activating your light-squared bishop.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يحاول الأبيض تطوير جناح الملك.',
            en: 'White calmly opens the light-squared bishop.',
          },
        },
        {
          san: 'Ba6',
          style: 'positional',
          explanation: {
            ar: 'يثبّت البيدق المضاعف ويقيد حركة الأبيض فوراً.',
            en: 'Zeroes in on the weak doubled pawn, tying White’s pieces down.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح إلى حافة جناح الوزير ليصوّب على البيدق الضعيف مباشرة.',
            en: 'Swing your light-squared bishop to the queenside edge attacking the weak front pawn.',
          },
        },
        {
          san: 'f3',
          style: 'aggressive',
          explanation: {
            ar: 'يسعى الأبيض لبناء هجوم وسطى سريع.',
            en: 'White ignores the wing to prepare a central pawn march.',
          },
        },
        {
          san: 'Nc6',
          style: 'positional',
          explanation: {
            ar: 'يواصل الأسود جمع القوات على البيدق الأعزل.',
            en: 'Adds another piece aiming straight at White’s crippled pawn.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير لتضاعف الحصار على البيدق الضعيف.',
            en: 'Develop your queenside knight to pile more heat on White’s vulnerable pawn.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الأبيض بالوسط لكنه يترك البيدق دون حماية.',
            en: 'White surges forward, leaving the flank behind.',
          },
        },
        {
          san: 'Na5',
          style: 'tactical',
          explanation: {
            ar: 'الضربة القاضية للبيدق: صار تحت هجوم ثلاثي بلا أي أمل بالنجاة!',
            en: 'Sinks the tactical blow: White’s front pawn falls completely under siege.',
          },
          quizHint: {
            ar: 'قفز بحصانك نحو حافة جناح الوزير لتنقض على البيدق الضعيف بلا رحمة.',
            en: 'Hop your knight to the queenside edge to complete the siege on White’s target pawn.',
          },
        },
      ],
    },
  ],
});

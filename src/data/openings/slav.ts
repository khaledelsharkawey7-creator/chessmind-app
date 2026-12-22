import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const SLAV_MAINLINE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'slav-mainline',
  eco: 'D17–D19',
  title: {
    ar: 'السلاف — الخط الرئيسي (4... dxc4)',
    en: 'Slav Defense — Mainline (4... dxc4)',
  },
  subtitle: {
    ar: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 — دفاع نشط بالأسود',
    en: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 — Active Black Mainline',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع السلاف الرئيسي بالأسود!',
      en: 'Welcome to the Mainline Slav Defense for Black!',
    },
    coreIdea: {
      ar: 'دعم بيدق الوسط ببيدق الجناح يبقي فيل جناح الوزير حراً؛ وبأخذ البيدق نخرجه بنشاط ثم نضرب وسط الأبيض بتوقيت دقيق.',
      en: 'Supporting the center with the queenside pawn frees our light-squared bishop; capturing the gambit pawn lets us activate it cleanly before striking the center.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط ويفتح الطريق لفيل جناح الوزير.',
        en: 'White stakes a claim in the center and frees the dark-squared bishop.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يرد الأسود بالمثل ليحكم قبضته على قلب الرقعة.',
        en: 'Black meets White head-on in the center.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لمنافسة وسط الخصم مباشرة.',
        en: 'Push your queen pawn two squares to contest the center directly.',
      },
    },
    {
      san: 'c4',
      style: 'aggressive',
      explanation: {
        ar: 'جامبيت الوزير: يتحدى بيدق وسط الأسود لفتح الخطوط.',
        en: 'The Queen’s Gambit: challenges Black’s central pawn immediately.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع السلاف! يحمي الوسط دون إغلاق وتر فيل جناح الوزير.',
        en: 'The Slav Defense! Supports the center while keeping the light-squared bishop free.',
      },
      quizHint: {
        ar: 'ادعم بيدقك المركزي ببيدق جناح الوزير دون حبس فيلك الفاتح.',
        en: 'Support your central pawn from the queenside while keeping your bishop free.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'انتشار طبيعي يمنع الاندفاعات المبكرة للأسود.',
        en: 'Natural kingside knight development.',
      },
    },
    {
      san: 'Nf6',
      style: 'solid',
      explanation: {
        ar: 'يطور الأسود حصانه محضراً لدعم الوسط والتبييت.',
        en: 'Solid development backing up the center.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لحماية وسطك.',
        en: 'Develop your kingside knight actively toward the center.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يكمل الأبيض تطوير الخيول ضاغطاً على الوسط.',
        en: 'White completes knight development pressuring Black’s center.',
      },
    },
    {
      san: 'dxc4',
      style: 'tactical',
      explanation: {
        ar: 'يلتقط الأسود البيدق لإخراج الفيل الفاتح بحرية ومنع ربطه.',
        en: 'Captures the pawn to unleash the light-squared bishop outside the chain.',
      },
      quizHint: {
        ar: 'التقط بيدق الجناح المتقدم لتفتح طريق فيلك وتخلق تهديدات في الجناح.',
        en: 'Capture White’s flank pawn to free your bishop and prepare active development.',
      },
    },
  ],
  lines: [
    {
      lineId: 'slav-mainline-a4-e3',
      title: {
        ar: 'الخط الرئيسي (5. a4 Bf5) — النظام الهادئ (6. e3)',
        en: 'Mainline Slav (5. a4 Bf5) — Classical 6. e3',
      },
      whiteSystemLabel: {
        ar: '6. e3 الكلاسيكية',
        en: '6. e3 Classical',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'إخراج الفيل خارج السلسلة وتثبيت الوسط مع تبييت مبكر وتنسيق رائع لكل القطع.',
        en: 'Activate the light-squared bishop outside the chain and coordinate smoothly into castling.',
      },
      moves: [
        {
          san: 'a4',
          style: 'positional',
          explanation: {
            ar: 'يمنع الأبيض الأسود من حماية البيدق بدفعة الجناح.',
            en: 'White prevents Black from holding the pawn with a wing advance.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'جوهر السلاف! يتطور الفيل لنشاط دائم خارج السلسلة البيدقية.',
            en: 'The soul of the Slav! Brings the light-squared bishop out to dominate the diagonal.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لنشاط حر قبل أن تغلق وسطك بالبيادق.',
            en: 'Develop your light-squared bishop outside before closing the chain.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يفتح الأبيض لفيله الفاتح لاستعادة البيدق بسلام.',
            en: 'White prepares to recapture the gambit pawn smoothly.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يبني الأسود سلسلة صلبة ويجهز لتطوير فيل جناح الملك.',
            en: 'Builds a rock-solid pawn chain and frees the dark-squared bishop.',
          },
          quizHint: {
            ar: 'أكمل سلسلة بيادقك الصلبة وافتح طريق فيل جناح الملك.',
            en: 'Complete your sturdy central pawn shell and free your remaining bishop.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يسترد الأبيض البيدق مع تكافؤ مادي كامل.',
            en: 'White regains the pawn cleanly.',
          },
        },
        {
          san: 'Bb4',
          style: 'positional',
          explanation: {
            ar: 'يربط الحصان الأبيض ويحكم السيطرة على المربع المركزي الحيوي.',
            en: 'Pins White’s knight and fights vigorously for central control.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك لربط حصان الخصم والاستعداد للتبييت.',
            en: 'Develop your dark-squared bishop actively to pin White’s knight.',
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
            ar: 'يؤمّن الأسود ملكه متساوياً تماماً.',
            en: 'Black completes castling smoothly.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'Qe2',
          style: 'positional',
          explanation: {
            ar: 'يمهد الأبيض لتوسيع الوسط وكسب مساحة.',
            en: 'White prepares central pawn expansion.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'انتشار سلس يدعم الكسر الوسطي المرتقب أو التمدد في الجناح.',
            en: 'Harmonious development backing up future central counter-breaks.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتكتمل خطوط قطعك وتدعم كسراً مركزياً لاحقاً.',
            en: 'Develop your queenside knight to finish harmonious development.',
          },
        },
      ],
    },
    {
      lineId: 'slav-mainline-krause',
      title: {
        ar: 'الخط الرئيسي (5. a4 Bf5) — هجوم كراوز (6. Ne5)',
        en: 'Mainline Slav (5. a4 Bf5) — Krause Attack (6. Ne5)',
      },
      whiteSystemLabel: {
        ar: '6. Ne5 كراوز',
        en: '6. Ne5 Krause',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'مواجهة القفزة المبكرة للخصم بهدوء عبر تحدي الحصان ثم تفجير الوسط.',
        en: 'Defuse White’s early knight lunge by contesting the center with a sharp central break.',
      },
      moves: [
        {
          san: 'a4',
          style: 'positional',
          explanation: {
            ar: 'يكبح الأبيض دفاع الأسود عن البيدق.',
            en: 'Stops Black from hanging onto the extra pawn.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'تطوير خارجي نشط للفيل الفاتح.',
            en: 'Active development outside the pawn chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لنشاط حر قبل أن تغلق وسطك بالبيادق.',
            en: 'Develop your light-squared bishop outside before closing the chain.',
          },
        },
        {
          san: 'Ne5',
          style: 'aggressive',
          explanation: {
            ar: 'هجوم كراوز: يطارد استرداد البيدق بالحصان ويضغط على الجناح.',
            en: 'The Krause Attack: targets the pawn and eyes kingside pressure.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'يتحدى الحصان المتقدم مباشرة ويهيئ لدفع الوسط.',
            en: 'Directly questions the invading knight while preparing a central break.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتحدّي حصان الخصم المتقدم.',
            en: 'Develop your queenside knight to challenge White’s advanced knight.',
          },
        },
        {
          san: 'Nxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق بحصانه.',
            en: 'White recaptures the pawn with the knight.',
          },
        },
        {
          san: 'Qc7',
          style: 'positional',
          explanation: {
            ar: 'تجهيز كلاسيكي لضربة وسطية قوية تحرّر كامل الجيش.',
            en: 'Classic preparation for a freeing central pawn break.',
          },
          quizHint: {
            ar: 'ضع وزيرك في مربع يدعم ضربة مركزية قادمة ويراقب جناح الملك.',
            en: 'Position your queen to back up your coming central break.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يحضّر الأبيض لنشر فيله عبر الفيانشيتو للضغط على الوتر الطويل.',
            en: 'White plans a kingside fianchetto eyeing the queenside.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة وسطية نموذجية تحرر فيل جناح الملك وتوازن الرقعة فوراً.',
            en: 'Model central break liberating the bishop and matching White’s activity.',
          },
          quizHint: {
            ar: 'اضرب في قلب الوسط مستفيداً من دعم وزيرك وحصانك لتحرر قطعك.',
            en: 'Strike forcefully in the center backed by your queen and knight.',
          },
        },
        {
          san: 'dxe5',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأبيض لفتح الوسط.',
            en: 'White exchanges centrally.',
          },
        },
        {
          san: 'Nxe5',
          style: 'balanced',
          explanation: {
            ar: 'تتمركز قطعة الأسود بنشاط كامل مع جاهزية تامة للتبييت واللعب السلس.',
            en: 'Recaptures actively with harmonious piece play and smooth equality.',
          },
          quizHint: {
            ar: 'استعد البيدق بالحصان لتتمركز بقطعة نشطة في وسط الرقعة.',
            en: 'Recapture actively with your knight to centralize it.',
          },
        },
      ],
    },
    {
      lineId: 'slav-mainline-e3',
      title: {
        ar: 'الدفاع عن البيدق ضد 5. e3 (تفريعة بيدق الجناح)',
        en: 'Holding the Pawn vs. 5. e3',
      },
      whiteSystemLabel: {
        ar: '5. e3 السريعة',
        en: '5. e3 Early Capture',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'التمسك بالبيدق الإضافي وإرغام الأبيض على فقدان التوازن وحق التبييت في الجناح.',
        en: 'Cling energetically to the extra pawn while stripping White of castling rights.',
      },
      moves: [
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يحاول الأبيض استرداد البيدق فوراً دون منع دفعة الجناح.',
            en: 'White skips stopping Black’s wing push in order to develop faster.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'يحمي الأسود بيدقه الإضافي ويكسب مساحة ممتازة على جناح الوزير.',
            en: 'Defends the extra pawn while gaining sweeping queenside space.',
          },
          quizHint: {
            ar: 'احمِ بيدقك الإضافي بتوسع جريء في جناح الوزير.',
            en: 'Guard your extra pawn boldly with a queenside wing pawn push.',
          },
        },
        {
          san: 'a4',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الأبيض أساس السلسلة البيدقية فوراً.',
            en: 'White immediately undermines the defending pawn.',
          },
        },
        {
          san: 'b4',
          style: 'aggressive',
          explanation: {
            ar: 'يدفع البيدق للأمام مطارداً حصان الأبيض بوقت إضافي.',
            en: 'Pushes forward with tempo chasing White’s queenside knight.',
          },
          quizHint: {
            ar: 'تقدّم ببيدق جناح الوزير لطرد حصان الخصم وكسب مساحة إضافية.',
            en: 'Advance your queenside pawn to kick White’s knight and save your chain.',
          },
        },
        {
          san: 'Nb1',
          style: 'positional',
          explanation: {
            ar: 'يتراجع الحصان إلى مربع البداية ليُعيد تنظيم صفوفه.',
            en: 'Retreats all the way back aiming to swing toward the pawn.',
          },
        },
        {
          san: 'Ba6',
          style: 'aggressive',
          explanation: {
            ar: 'ضغط رائع على وتر مفتوح يثبّت البيدق الإضافي ويمنع التبييت السهل.',
            en: 'Brilliant diagonal bishop preventing easy castling and locking down the pawn.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الوزير إلى أقصى وتر جانبي لحماية البيدق ومنع تبييت خصمك.',
            en: 'Place your light-squared bishop on the flank diagonal to eye White’s castling.',
          },
        },
        {
          san: 'Nbd2',
          style: 'balanced',
          explanation: {
            ar: 'يحضر الأبيض لاستعادة البيدق بقطع متعددة.',
            en: 'White prepares to gang up on the extra pawn.',
          },
        },
        {
          san: 'c3',
          style: 'tactical',
          explanation: {
            ar: 'ضربة تكتيكية تشوّه بيادق الأبيض وتنتزع منه حق التبييت.',
            en: 'Sharp disruption tearing up White’s queenside pawn shell.',
          },
          quizHint: {
            ar: 'تقدّم ببيدقك الإضافي لشق صفوف بيادق خصمك ومهاجمة الحصان.',
            en: 'Push your extra pawn forward to fracture White’s queenside structure.',
          },
        },
        {
          san: 'bxc3',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأبيض البيدق مكرهاً.',
            en: 'White captures reluctantly.',
          },
        },
        {
          san: 'Bxf1',
          style: 'tactical',
          explanation: {
            ar: 'يبادل الفيلان ليحرم ملك الأبيض من التبييت القصير بتوازن ديناميكي رائع.',
            en: 'Trades off White’s strong bishop and robs White of easy kingside castling.',
          },
          quizHint: {
            ar: 'التقط فيل خصمك على طرف الجناح لتحرم ملكه من التبييت القصير.',
            en: 'Capture White’s light-squared bishop to strip White’s castling comfort.',
          },
        },
      ],
    },
  ],
});

export const SLAV_EXCHANGE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'slav-exchange',
  eco: 'D13–D14',
  title: {
    ar: 'السلاف — تفريعة التبادل (3. cxd5)',
    en: 'Slav Defense — Exchange Variation (3. cxd5)',
  },
  subtitle: {
    ar: '1. d4 d5 2. c4 c6 3. cxd5 cxd5 — توازن كامل بالأسود',
    en: '1. d4 d5 2. c4 c6 3. cxd5 cxd5 — Easy Symmetrical Equality',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في تفريعة التبادل للدفاع السلاف!',
      en: 'Welcome to the Exchange Slav for Black!',
    },
    coreIdea: {
      ar: 'بالمبادلة المبكرة يصنع الأبيض هيكلاً متماثلاً يسهل عليك التعامل معه: نطوّر الفيلين بنشاط متكامل ونعادل الموقف بكل ثقة.',
      en: 'Early symmetry hands Black smooth piece play: develop both bishops actively, contest the open file, and neutralize White’s modest opening edge effortlessly.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'رد متماثل في الوسط.',
        en: 'Symmetrical central reply.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لمنافسة وسط الخصم.',
        en: 'Push your queen pawn two squares to contest the center.',
      },
    },
    {
      san: 'c4',
      style: 'aggressive',
      explanation: {
        ar: 'جامبيت الوزير.',
        en: 'The Queen’s Gambit.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع السلاف الصلب.',
        en: 'The sturdy Slav Defense.',
      },
      quizHint: {
        ar: 'ادعم بيدقك المركزي ببيدق جناح الوزير دون حبس فيلك الفاتح.',
        en: 'Support your central pawn from the queenside while keeping your bishop free.',
      },
    },
    {
      san: 'cxd5',
      style: 'solid',
      explanation: {
        ar: 'تفريعة التبادل: تفتح عمود جناح الوزير مبكراً وتُبسط البنية.',
        en: 'The Exchange Slav: creates immediate symmetry and an open wing file.',
      },
    },
    {
      san: 'cxd5',
      style: 'solid',
      explanation: {
        ar: 'استعادة نظيفة تبقي التماثل الكامل وتطلق فيل جناح الوزير.',
        en: 'Clean recapture keeping balanced structure and a free light-squared bishop.',
      },
      quizHint: {
        ar: 'استعد البيدق ببيدق الجناح لتبقي التماثل وتفتح العمود لرخك.',
        en: 'Recapture with your wing pawn to maintain symmetry and open the file.',
      },
    },
  ],
  lines: [
    {
      lineId: 'slav-exchange-bf4',
      title: {
        ar: 'التبادل النشط — ضد 5. Bf4',
        en: 'Active Exchange — vs. 5. Bf4',
      },
      whiteSystemLabel: {
        ar: '5. Bf4 الرئيسية',
        en: '5. Bf4 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'مجاراة نشاط الفيل الأبيض بفيل مماثل ثم الضغط على جناح الوزير بالربط.',
        en: 'Match White’s active bishop immediately and counter White’s queen sortie with a pin.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأبيض حصانه ضاغطاً على الوسط.',
            en: 'White develops naturally eyeing central squares.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'انتشار هادئ يدعم الوسط.',
            en: 'Calm development reinforcing the center.',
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
            ar: 'يطور الأبيض فيله خارج السلسلة.',
            en: 'White brings the dark-squared bishop out actively.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير الحصان الثاني لمراقبة الوسط.',
            en: 'Develops the second knight naturally.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لإكمال انتشار خيولك.',
            en: 'Develop your queenside knight toward the center.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه.',
            en: 'White consolidates the central pawn.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'يُقابل الأسود بالفيل النشيط خارج البيادق تماماً مثل الأبيض.',
            en: 'Mirrors White’s active bishop cleanly before shutting the chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لمحاكاة نشاط فيل خصمك قبل إغلاق السلسلة.',
            en: 'Mirror White by bringing your light-squared bishop out actively.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض انتشار الخيول.',
            en: 'White completes knight development.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الوسط ويفتح الطريق لفيل جناح الملك.',
            en: 'Solidifies the pawn structure and frees the dark-squared bishop.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير وافتح لفيل جناح الملك.',
            en: 'Reinforce your structure with a pawn move freeing your remaining bishop.',
          },
        },
        {
          san: 'Qb3',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض استغلال خروج الفيل للضغط على بيدق الجناح.',
            en: 'White probes the vacated queenside pawn immediately.',
          },
        },
        {
          san: 'Bb4',
          style: 'tactical',
          explanation: {
            ar: 'الرد العصري الأنيق الذي يربط الحصان ويدافع عن الجناح بفاعلية تامة.',
            en: 'Smart active defense pinning the knight while keeping counterplay thriving.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك لربط حصان خصمك وإيقاف ضغطه التكتيكي.',
            en: 'Develop your dark-squared bishop actively to pin White’s knight.',
          },
        },
      ],
    },
    {
      lineId: 'slav-exchange-nf3',
      title: {
        ar: 'التبادل الكلاسيكي — ضد ترتيب 4. Nf3',
        en: 'Classical Exchange — vs. 4. Nf3',
      },
      whiteSystemLabel: {
        ar: '4. Nf3 المتناظرة',
        en: '4. Nf3 Symmetrical',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تنسيق هادئ متكافئ مع تفادي أي فخ في جناح الوزير.',
        en: 'Balanced piece harmony with careful counterplay against bishop sorties.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'انتشار هادئ يحافظ على المرونة.',
            en: 'Calm knight development keeping plans open.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'يواصل الأسود التناظر الصحي.',
            en: 'Maintains healthy central control.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تطوير الخيول.',
            en: 'White develops the second knight.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'نشر طبيعي للحصان الثاني.',
            en: 'Matches knight development symmetrically.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للسيطرة على المربعات الوسطية.',
            en: 'Develop your queenside knight actively.',
          },
        },
        {
          san: 'Bf4',
          style: 'positional',
          explanation: {
            ar: 'يخرج الأبيض فيله للسيطرة على الوتر.',
            en: 'White activates the bishop.',
          },
        },
        {
          san: 'Bf5',
          style: 'solid',
          explanation: {
            ar: 'يرد الأسود بتفعيل فيله المقابل.',
            en: 'Black activates the counterpart bishop.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير ليعادل نشاط فيل خصمك.',
            en: 'Bring your light-squared bishop out to mirror White’s activity.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'تثبيت للبيدق وفتح لفيل جناح الملك.',
            en: 'White prepares dark-squared bishop development.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'توازن كامل وموقف صلب.',
            en: 'Mirrors the sturdy pawn structure.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير وافتح لفيل جناح الملك.',
            en: 'Solidify your pawn structure to free your remaining bishop.',
          },
        },
        {
          san: 'Bb5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأبيض خلق ضغط عبر ربط الحصان.',
            en: 'White introduces a pin trying to break symmetry.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'إحباط تام لفكرة الربط مع فتح الطريق لمطاردة الفيل وموازنة الموقف.',
            en: 'Clean prophylactic maneuver preparing to kick the bishop safely.',
          },
          quizHint: {
            ar: 'اسحب حصان جناح الملك لدعم الحصان المربوط وتفادي تشويه البيادق.',
            en: 'Step your kingside knight back to support the pinned knight cleanly.',
          },
        },
      ],
    },
    {
      lineId: 'slav-exchange-e3',
      title: {
        ar: 'البناء الهادئ — ضد 6. e3',
        en: 'Quiet Setup — vs. 6. e3',
      },
      whiteSystemLabel: {
        ar: '6. e3 الهادئة',
        en: '6. e3 Quiet',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'منع القفزات المزعجة بخطوة وقائية صغيرة قبل إخراج الفيل بحرية تامة.',
        en: 'Use smart prophylaxis to deny invading knights before deploying your active bishop.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي للحصان.',
            en: 'Natural knight development.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'تطوير متوازن بالأسود.',
            en: 'Solid developing move.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'انتشار هادئ للأبيض.',
            en: 'Solid kingside development.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأسود التطور الطبيعي.',
            en: 'Natural queenside knight deployment.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير للسيطرة على المربعات الوسطية.',
            en: 'Develop your queenside knight actively.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء مع إبقاء الفيل المظلم بالداخل.',
            en: 'White plays calmly keeping the dark-squared bishop inside.',
          },
        },
        {
          san: 'a6',
          style: 'positional',
          explanation: {
            ar: 'خطوة وقائية ذكية تمنع ربط الحصان بالفيل وتحضر لتوسع مريح.',
            en: 'Smart prophylaxis preventing any bishop pins while keeping plans flexible.',
          },
          quizHint: {
            ar: 'امنع ربط حصانك بخطوة وقائية صغيرة على طرف جناح الوزير.',
            en: 'Prevent pinning moves on your knight with a quiet queenside flank pawn step.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يضع الأبيض فيله على وتر هجومي.',
            en: 'White develops the bishop actively.',
          },
        },
        {
          san: 'Bg4',
          style: 'positional',
          explanation: {
            ar: 'يخرج الأسود فيله الفاتح خارج السلسلة ليربط حصان الأبيض.',
            en: 'Develops the light-squared bishop actively outside the chain.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير لربط حصان خصمك وإشغال وتر نشط.',
            en: 'Bring your light-squared bishop out to pin White’s knight.',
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
            ar: 'بنية صخرية متوازنة تماماً جاهزة للتبييت واللعب المريح.',
            en: 'Spotless structure readying smooth kingside castling and full equality.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير وافتح لفيل جناح الملك.',
            en: 'Solidify your center with a pawn move to free your remaining bishop.',
          },
        },
      ],
    },
  ],
});

export const SLAV_SEMI_SLAV_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'slav-semi-slav',
  eco: 'D43–D49',
  title: {
    ar: 'شبه السلاف (4... e6)',
    en: 'Semi-Slav Defense (4... e6)',
  },
  subtitle: {
    ar: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 — صلابة ميران وبوتفينيك',
    en: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 — Meran & Dynamic Play',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في دفاع شبه السلاف المرن بالأسود!',
      en: 'Welcome to the rock-solid Semi-Slav Defense!',
    },
    coreIdea: {
      ar: 'الجمع بين صلابة جامبيت الوزير المرفوض وحيوية السلاف يبني مثلث بيادق لا يُقهر، ثم تنفجر في الوقت المناسب بتوسع سريع في جناح الوزير.',
      en: 'Blending Queen’s Gambit solidity with Slav dynamism builds an unbreakable pawn triangle—unleashed later by a fierce queenside pawn storm.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'يبدأ الأبيض بالسيطرة على الوسط.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'رد الأسود المباشر.',
        en: 'Black meets White centrally.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لمنافسة وسط الخصم.',
        en: 'Push your queen pawn two squares to contest the center.',
      },
    },
    {
      san: 'c4',
      style: 'aggressive',
      explanation: {
        ar: 'جامبيت الوزير.',
        en: 'The Queen’s Gambit.',
      },
    },
    {
      san: 'c6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع السلاف الصلب.',
        en: 'The Slav Defense setup.',
      },
      quizHint: {
        ar: 'ادعم بيدقك المركزي ببيدق جناح الوزير.',
        en: 'Support your central pawn from the queenside.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير طبيعي للحصان.',
        en: 'Natural knight development.',
      },
    },
    {
      san: 'Nf6',
      style: 'solid',
      explanation: {
        ar: 'تطوير الحصان ودعم الوسط.',
        en: 'Solid kingside development.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
        en: 'Develop your kingside knight actively.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يكمل الأبيض تطوير الأحصنة.',
        en: 'White completes knight development.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'شبه السلاف! مثلث بيادق شديد الصلابة يفتح طريق فيل جناح الملك.',
        en: 'The Semi-Slav! Creates the iconic pawn triangle and frees the dark-squared bishop.',
      },
      quizHint: {
        ar: 'أكمل مثلث بيادقك الصلب بخطوة بيدقية قصيرة تفتح لفيل جناح الملك.',
        en: 'Complete your sturdy pawn triangle and free your dark-squared bishop.',
      },
    },
  ],
  lines: [
    {
      lineId: 'slav-semi-meran',
      title: {
        ar: 'تفريعة ميران الديناميكية (5. e3)',
        en: 'Meran Variation (5. e3)',
      },
      whiteSystemLabel: {
        ar: '5. e3 ميران',
        en: '5. e3 Meran',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'التقاط البيدق بعد تطوير الفيل الأبيض ثم كسب مساحات شاسعة على جناح الوزير.',
        en: 'Wait for White’s bishop to move, capture to save a tempo, and storm the queenside.',
      },
      moves: [
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأبيض وسطه بهدوء.',
            en: 'White reinforces the center solidly.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'تطوير كلاسيكي يبقي التوتر قائماً تمهيداً لانتزاع بيدق الجناح بتوقيت مثالي.',
            en: 'Classic developing move awaiting White’s bishop move before grabbing the pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتدعم كسر الوسط أو جناح الوزير لاحقاً.',
            en: 'Develop your queenside knight solidly before releasing central tension.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يضع الأبيض فيله على وتر هجومي.',
            en: 'White aims the bishop kingside.',
          },
        },
        {
          san: 'dxc4',
          style: 'tactical',
          explanation: {
            ar: 'التوقيت الذهبي! يجبر فيل الأبيض على التحرك مرتين متتاليتين.',
            en: 'Perfect timing! Forces White’s bishop to move twice in a row.',
          },
          quizHint: {
            ar: 'التقط بيدق الجناح الآن لتجبر فيل خصمك على التحرك مرتين وتكسب وقتاً.',
            en: 'Capture White’s flank pawn now so the bishop loses a tempo recapturing.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يسترد الأبيض البيدق بوقت إضافي خسره الفيل.',
            en: 'White recaptures having spent an extra tempo.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'قلب تفريعة ميران! توسع قوي يطرد الفيل ويطلق الفيل الآخر على الوتر الطويل.',
            en: 'The trademark Meran expansion kicking the bishop with tempo!',
          },
          quizHint: {
            ar: 'اطرد فيل خصمك بتوسع جريء في جناح الوزير يفتح الطريق لفيلك.',
            en: 'Kick White’s bishop with a bold queenside pawn expansion.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يتراجع الفيل إلى وتره السابق.',
            en: 'The bishop returns to its previous diagonal.',
          },
        },
        {
          san: 'Bb7',
          style: 'positional',
          explanation: {
            ar: 'يصبح فيل الأسود الفاتح وحشاً على الوتر الطويل!',
            en: 'Transforms the formerly locked bishop into a powerhouse along the long diagonal!',
          },
          quizHint: {
            ar: 'انشر فيل جناح الوزير على الوتر الطويل المفتوح بعد توسع بيادقك.',
            en: 'Fianchetto your light-squared bishop onto the newly opened long diagonal.',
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
          san: 'a6',
          style: 'positional',
          explanation: {
            ar: 'يحمي التوسع ويحضّر للضربة المركزية الحاسمة لتفجير اللعب.',
            en: 'Supports the queenside expansion ahead of an active central break.',
          },
          quizHint: {
            ar: 'ثبّت بيدق جناح الوزير المتقدم بخطوة داعمة قبل الضرب في الوسط.',
            en: 'Support your advanced queenside pawn with a careful edge pawn move.',
          },
        },
      ],
    },
    {
      lineId: 'slav-semi-bg5',
      title: {
        ar: 'مواجهة الربط الحاد (5. Bg5)',
        en: 'Meeting Sharp 5. Bg5 (Cambridge Springs / Anti-Moscow)',
      },
      whiteSystemLabel: {
        ar: '5. Bg5 الحادة',
        en: '5. Bg5 Sharp',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'تحدّي الفيل فوراً وقبول البنية الصلبة بالوزير لتسريع الفيانشيتو والهجوم المضاد.',
        en: 'Question the pinning bishop immediately, recapture actively, and unleash dynamic counterplay.',
      },
      moves: [
        {
          san: 'Bg5',
          style: 'aggressive',
          explanation: {
            ar: 'يربط الأبيض الحصان بحثاً عن تفوق تكتيكي حاد.',
            en: 'White pins the knight seeking sharp complications.',
          },
        },
        {
          san: 'h6',
          style: 'aggressive',
          explanation: {
            ar: 'يسأل الفيل فوراً لفرض قرار مبكر.',
            en: 'Questions the bishop immediately to avoid deep theoretical traps.',
          },
          quizHint: {
            ar: 'اطلب فيل خصمك المزعج بخطوة بيدقية على طرف جناح الملك.',
            en: 'Challenge White’s pinning bishop immediately with your flank kingside pawn.',
          },
        },
        {
          san: 'Bxf6',
          style: 'positional',
          explanation: {
            ar: 'يتنازل الأبيض عن زوج الفيلة.',
            en: 'White concedes the bishop pair cleanly.',
          },
        },
        {
          san: 'Qxf6',
          style: 'balanced',
          explanation: {
            ar: 'استعادة نظيفة بالوزير تحمي هيكل بيادق الملك وتمنحك زوج الفيلة.',
            en: 'Recaptures cleanly keeping intact pawns and the prized bishop pair.',
          },
          quizHint: {
            ar: 'استعد الفيل بالوزير لتحتفظ بهيكل بيادق سليم وزوج الفيلة.',
            en: 'Recapture with your queen to keep your kingside pawns unbroken.',
          },
        },
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يواصل الأبيض البناء الهادئ.',
            en: 'White develops quietly toward castling.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'يدعم الوسط ويفتح للوزير مرونة كاملة.',
            en: 'Solid development backing up the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بخطوة صلبة تربط قطعك.',
            en: 'Develop your queenside knight to reinforce central control.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'ينشر الأبيض فيله على وتر هجومي.',
            en: 'White aims the bishop actively.',
          },
        },
        {
          san: 'dxc4',
          style: 'tactical',
          explanation: {
            ar: 'يضرب التوقيت المثالي لإهدار وقت على فيل الأبيض.',
            en: 'Again forces the bishop to move twice.',
          },
          quizHint: {
            ar: 'التقط بيدق الجناح الآن لتجبر فيل خصمك على التحرك مرتين.',
            en: 'Capture White’s flank pawn now to cost White’s bishop a tempo.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق.',
            en: 'White recaptures.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'تفعيل ذكي لفيل المربعات السوداء نحو الوتر الطويل مع زوج الفيلة!',
            en: 'Smartly activates the dark-squared bishop on the long diagonal!',
          },
          quizHint: {
            ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو واستثمار زوج الفيلة.',
            en: 'Prepare a kingside fianchetto to put your dark-squared bishop pair to work.',
          },
        },
      ],
    },
    {
      lineId: 'slav-semi-qc2',
      title: {
        ar: 'مواجهة خط الوزير الهادئ (6. Qc2)',
        en: 'Solid Setup vs. 6. Qc2',
      },
      whiteSystemLabel: {
        ar: '6. Qc2 الهادئة',
        en: '6. Qc2 Positional',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'الانتشار السريع وتأمين الملك أولاً ثم الانتظار الذكي لفتح جناح الوزير.',
        en: 'Develop smoothly and castle before unleashing the classic queenside expansion.',
      },
      moves: [
        {
          san: 'e3',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض وسطه.',
            en: 'White reinforces the center.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'انتشار ميران المرن.',
            en: 'Flexible Meran development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتدعم الوسط وتبقي مرونتك.',
            en: 'Develop your queenside knight solidly before releasing central tension.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'يؤخر الأبيض نشر الفيل حتى لا يخسر وقتاً إن أخذ الأسود البيدق.',
            en: 'Delays the bishop move to save a tempo against early captures.',
          },
        },
        {
          san: 'Bd6',
          style: 'positional',
          explanation: {
            ar: 'موقف ممتاز للفيل يدفع نحو التبييت القصير بسلاسة.',
            en: 'Places the dark-squared bishop actively heading for castling.',
          },
          quizHint: {
            ar: 'طوّر فيل جناح الملك إلى وتر نشط تمهيداً للتبييت.',
            en: 'Develop your dark-squared bishop actively toward castling.',
          },
        },
        {
          san: 'Bd3',
          style: 'positional',
          explanation: {
            ar: 'يتابع الأبيض الانتشار المتزن.',
            en: 'White develops the bishop harmoniously.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود بأمان تام منتظراً لحظة الانطلاق.',
            en: 'Black safely tucks the king away first.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل فتح المعركة في الجناح.',
            en: 'Castle short safely before opening queenside play.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأبيض التبييت.',
            en: 'White castles short.',
          },
        },
        {
          san: 'dxc4',
          style: 'balanced',
          explanation: {
            ar: 'الآن يبدأ الأسود خطة ميران في جناح الوزير.',
            en: 'Now Black launches the thematic queenside counterplay.',
          },
          quizHint: {
            ar: 'التقط بيدق الجناح لتجبر فيل خصمك على التحرك مرتين وتبدأ التوسع.',
            en: 'Capture White’s flank pawn now to start your wing expansion with tempo.',
          },
        },
        {
          san: 'Bxc4',
          style: 'balanced',
          explanation: {
            ar: 'يسترد الأبيض البيدق.',
            en: 'White recaptures.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'توسع نشط يحرّر فيل جناح الوزير ويكسب مساحة ممتازة.',
            en: 'Active expansion winning space and clearing a diagonal for the bishop.',
          },
          quizHint: {
            ar: 'اطرد فيل خصمك بتوسع جريء في جناح الوزير يفتح لفيلك.',
            en: 'Kick White’s bishop back with a bold queenside pawn expansion.',
          },
        },
      ],
    },
  ],
});

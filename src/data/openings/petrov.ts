import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const PETROV_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'petrov-classical',
  eco: 'C42',
  title: {
    ar: 'بتروف / الروسي — التفريعة الكلاسيكية (3. Nxe5)',
    en: "Petrov's Defense — Classical Variation (3. Nxe5)",
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 — خطط بالأسود',
    en: "1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 — Black Repertoire",
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الدفاع الروسي (بتروف) الكلاسيكي بالأسود!',
      en: "Welcome to the Classical Petrov's Defense for Black!",
    },
    coreIdea: {
      ar: 'دفاع حديدي صلب يختاره أبطال العالم لفرض التعادل النشط ومعاقبة تسرع الأبيض عبر الهجوم المضاد السريع في قلب الرقعة.',
      en: 'A rock-solid fortress trusted by world champions: neutralize White’s initiative immediately with active central counterplay and precise symmetry breaking.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط ويفتح خطوط قطعه.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل يحافظ على وجود صلب في الوسط.',
        en: 'Black matches central control symmetrically.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتواجه سيطرة الأبيض الوسطية.',
        en: 'Push your king pawn two squares to contest the center directly.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'يهاجم الأبيض بيدق وسط الأسود مباشرة.',
        en: 'White attacks your central pawn right away.',
      },
    },
    {
      san: 'Nf6',
      style: 'solid',
      explanation: {
        ar: 'الدفاع الروسي (بتروف): هجوم مضاد فوري يتجاهل الدفاع السلبي.',
        en: 'Petrov’s Defense: rejects passive defense with an immediate counterattack.',
      },
      quizHint: {
        ar: 'انشر حصان جناح الملك لتهاجم بيدق الأبيض الوسطي بالمقابل.',
        en: 'Counterattack White’s center pawn directly with your kingside knight.',
      },
    },
    {
      san: 'Nxe5',
      style: 'balanced',
      explanation: {
        ar: 'يلتقط الأبيض البيدق لاختبار دقة الأسود.',
        en: 'White takes the pawn, testing your precision.',
      },
    },
    {
      san: 'd6',
      style: 'solid',
      explanation: {
        ar: 'المفتاح الذهبي في بتروف: طرد الحصان أولاً قبل استرداد البيدق لتجنب الفخ القاتل!',
        en: 'The golden key of the Petrov: kick White’s knight first before recapturing to dodge the nasty trap.',
      },
      quizHint: {
        ar: 'اطرد حصان الأبيض المتقدم أولاً ببيدق الوزير قبل أن تستعيد البيدق.',
        en: 'Drive White’s knight back with a modest pawn push before reclaiming your pawn.',
      },
    },
    {
      san: 'Nf3',
      style: 'solid',
      explanation: {
        ar: 'يتراجع الأبيض بالحصان للحفاظ على أمانه.',
        en: 'White retreats safely.',
      },
    },
    {
      san: 'Nxe4',
      style: 'balanced',
      explanation: {
        ar: 'يستعيد الأسود البيدق بأمان وحصان متمركز.',
        en: 'Recovers the pawn cleanly with an active central knight.',
      },
      quizHint: {
        ar: 'استعد الآن بيدق الأبيض الوسطي بحصانك النشيط بأمان.',
        en: 'Now safely capture White’s center pawn with your knight.',
      },
    },
  ],
  lines: [
    {
      lineId: 'petrov-classical-d4',
      title: {
        ar: 'المواجهة الرئيسية (5. d4 d5)',
        en: 'Mainline Clash (5. d4 d5)',
      },
      whiteSystemLabel: {
        ar: '5. d4 الرئيسي',
        en: '5. d4 Mainline',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'أكثر الخطوط كلاسيكية: يثبّت الأسود حصانه بصلابة تامة ويحصل على مساواة مريحة جداً.',
        en: 'The classical backbone: anchor your knight firmly in the center and neutralize every attacking try.',
      },
      moves: [
        {
          san: 'd4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'الخط الرئيسي: معركة كلاسيكية على تثبيت الحصان الوسطي ومساحات الوسط.',
            en: 'Mainline battle centered around your strong outpost knight.',
          },
          explanation: {
            ar: 'يطالب الأبيض بالوسط ويهيئ لمضايقة الحصان المتمركز.',
            en: 'White stakes central space and prepares to challenge the knight.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'دعم حديدي للحصان الوسطي يجعل إخراجه مهمة عسيرة.',
            en: 'Rock-solid anchor keeping your central knight firmly entrenched.',
          },
          quizHint: {
            ar: 'ادعم حصانك المتمركز بدفع بيدق الوزير خطوة واحدة إضافية.',
            en: 'Anchor your centralized knight firmly by stepping your queen pawn forward.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          explanation: {
            ar: 'يضغط الأبيض على الحصان ويهيئ للتبييت السريع.',
            en: 'Targets the knight while clearing kingside castling.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'تطوير هادئ ومرن يؤمّن التبييت.',
            en: 'Calm, dependable development toward castling.',
          },
          quizHint: {
            ar: 'طوّر فيلك المظلم بهدوء لتحمي وتستعد للتبييت القصير.',
            en: 'Develop your dark-squared bishop calmly to prepare safe castling.',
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
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه بضغط واضح على بيدق وسط الأبيض.',
            en: 'Brings out the queenside knight adding central pressure.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير لتضغط على وسط الأبيض وتكمل تعبئتك.',
            en: 'Develop your queenside knight to reinforce central control.',
          },
        },
        {
          san: 'Re1',
          style: 'aggressive',
          explanation: {
            ar: 'يزيد الأبيض الضغط على العمود المفتوح.',
            en: 'Adds rook pressure down the semi-open central file.',
          },
        },
        {
          san: 'Bg4',
          style: 'tactical',
          explanation: {
            ar: 'ينشر الفيل بنشاط مزعج يثبّت حصان الأبيض ويضغط على بيدق الوسط.',
            en: 'Activates the light-squared bishop cleanly with nagging central pressure.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح لتثبت حصان الأبيض وتخفف ضغط الرخ على وسطك.',
            en: 'Develop your light-squared bishop actively to pin White’s knight and ease central pressure.',
          },
        },
      ],
    },
    {
      lineId: 'petrov-classical-qe2',
      title: {
        ar: 'مواجهة التثبيت السريع (5. Qe2)',
        en: 'Neutralizing the Pin (5. Qe2)',
      },
      whiteSystemLabel: {
        ar: '5. Qe2',
        en: '5. Qe2',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يواجه الأسود التثبيت بهدوء ودقة ليبدل الوزيرين ويدخل نهاية دور مريحة للغاية.',
        en: 'Calmly meet the quick pin to glide smoothly into a completely safe, equal position.',
      },
      moves: [
        {
          san: 'Qe2',
          style: 'tactical',
          branchChoiceSummary: {
            ar: 'خط التثبيت: يحاول الأبيض إرباك الحصان بسرعة على عمود الملك.',
            en: 'Quick pin attempt trying to exploit the central file.',
          },
          explanation: {
            ar: 'يثبّت حصان الأسود أمام الملك على العمود المفتوح.',
            en: 'Pins your knight straight toward the king.',
          },
        },
        {
          san: 'Qe7',
          style: 'solid',
          explanation: {
            ar: 'يحمي الحصان ويفسح لفيل المربعات السوداء ويبسط الموقف.',
            en: 'Calmly backs up the knight and neutralizes every trick.',
          },
          quizHint: {
            ar: 'ادعم حصانك المثبّت بوضع وزيرك أمام ملكك بهدوء.',
            en: 'Shield your pinned knight by stepping your queen squarely in front of your king.',
          },
        },
        {
          san: 'd3',
          style: 'positional',
          explanation: {
            ar: 'يطارد الحصان المزعج من جديد.',
            en: 'White pokes the knight again.',
          },
        },
        {
          san: 'Nf6',
          style: 'solid',
          explanation: {
            ar: 'انسحاب آمن يدعو لتبديل الوزيرين في توازن تام.',
            en: 'Steps safely back inviting a calm queen trade.',
          },
          quizHint: {
            ar: 'اسحب حصانك بهدوء إلى موقعه الطبيعي لتبسط الموقف وتدعو لتبديل الوزيرين.',
            en: 'Retreat your knight calmly back home to offer a peaceful queen trade.',
          },
        },
        {
          san: 'Bg5',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأبيض التطوير لتجنب التبسيط السريع.',
            en: 'White keeps tension with bishop development.',
          },
        },
        {
          san: 'Qxe2+',
          style: 'solid',
          explanation: {
            ar: 'تصفية موفقة للوزيرين تزيل كل خطر هجومي على ملك الأسود.',
            en: 'Cleans off the queens swiftly, killing White’s attacking chances.',
          },
          quizHint: {
            ar: 'بادل الوزيرين بكش الآن لتصل إلى نهاية دور آمنة ومريحة.',
            en: 'Trade queens right away with check to enter a safe endgame.',
          },
        },
        {
          san: 'Bxe2',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض بالفيل.',
            en: 'White recaptures with the bishop.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يفك التثبيت ويستعد للتبييت بمساواة كاملة.',
            en: 'Breaks the pin smoothly with full equality ahead.',
          },
          quizHint: {
            ar: 'انشر فيلك المظلم لتفك التثبيت وتهيئ للتبييت القصير.',
            en: 'Develop your dark-squared bishop to break the pin and prepare castling.',
          },
        },
      ],
    },
    {
      lineId: 'petrov-classical-nc3-stafford-safe',
      title: {
        ar: 'مواجهة التبديل الحاد (5. Nc3)',
        en: 'Handling (5. Nc3)',
      },
      whiteSystemLabel: {
        ar: '5. Nc3',
        en: '5. Nc3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'أفضل رد آمن على نقلة الفيل/الحصان المبكرة: التبديل المباشر وتأمين الملك بدقة.',
        en: 'Simple, airtight handling of White’s early knight challenge without risky gambit sidelines.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'تحدي الحصان المباشر: يقود إلى معركة تكتيكية مبكرة أو تبسيط متوازن.',
            en: 'Immediate knight challenge testing whether Black simplifies accurately.',
          },
          explanation: {
            ar: 'يدعو الأبيض لتبديل الحصانين وفتح خطوط الهجوم.',
            en: 'Invites a knight trade to boost White’s piece activity.',
          },
        },
        {
          san: 'Nxc3',
          style: 'solid',
          explanation: {
            ar: 'أضمن وأقوى رد: يزيل أي فخاخ ويبسط الدفاع فوراً.',
            en: 'Safest, soundest choice eliminating sharp gambit traps cleanly.',
          },
          quizHint: {
            ar: 'بادل حصانك بحصان الأبيض لتبسط الوسط وتبقي وضعك صلباً.',
            en: 'Trade knights right away to keep your position completely solid.',
          },
        },
        {
          san: 'dxc3',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأبيض خطوط الفيل والوزير.',
            en: 'White recaptures opening lines for queen and bishop.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'تطوير هادئ ووقائي يمهد للتبييت.',
            en: 'Solid prophylactic development preparing castling.',
          },
          quizHint: {
            ar: 'طوّر فيلك المظلم لتؤمن ملكك بسرعة وتسبق الهجوم.',
            en: 'Develop your dark-squared bishop calmly to prepare rapid castling.',
          },
        },
        {
          san: 'Be3',
          style: 'balanced',
          explanation: {
            ar: 'يجهز الأبيض للتبييت الطويل.',
            en: 'White hints at active queenside castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يسبق الأسود بتأمين ملكه.',
            en: 'Gets the king safe early.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside safely before fighting for the center.',
          },
        },
        {
          san: 'Qd2',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض التحضير للتبييت الطويل.',
            en: 'White lines up queenside castling.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'تطوير متين يدعم المربعات الوسطية ويبقي البنية صلبة.',
            en: 'Solid flexible knight development securing key central squares.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بهدوء ليدعم الوسط ويحمي جناح الملك.',
            en: 'Develop your queenside knight solidly toward the center.',
          },
        },
      ],
    },
  ],
});

export const PETROV_MODERN_NIMZOWITSCH_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'petrov-modern-nimzowitsch',
  eco: 'C43',
  title: {
    ar: 'بتروف — الحديث ونيمزوفيتش (3. d4 / 3. Nc3)',
    en: "Petrov's Defense — Modern & Nimzowitsch (3. d4 / 3. Nc3)",
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nf6 (3. d4 أو 3. Nc3) — خطط بالأسود',
    en: "1. e4 e5 2. Nf3 Nf6 (3. d4 / 3. Nc3) — Black Repertoire",
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة الهجوم الحديث على بتروف بالأسود!',
      en: "Welcome to handling White's Modern & Four Knights tries vs. Petrov!",
    },
    coreIdea: {
      ar: 'استغلال صلابة بنية بتروف لمعادلة اللعبة بسرعة ضد الهجوم الحديث، واللعب المتزن ضد التبديلات والفرسان الأربعة.',
      en: 'Meet White’s sharp central thrust with accurate counterplay and steer Four Knights transpositions into calm, comfortable equality.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر لقلب الرقعة.',
        en: 'White occupies the center immediately.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل يؤمن موطئ قدم في الوسط.',
        en: 'Black matches symmetrically.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتنافس على وسط الرقعة.',
        en: 'Push your king pawn two squares to contest central space.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'يهاجم الأبيض بيدق الوسط.',
        en: 'White attacks the central pawn.',
      },
    },
    {
      san: 'Nf6',
      style: 'solid',
      explanation: {
        ar: 'يدخل الدفاع الروسي بهجوم مضاد متوازن.',
        en: 'Enters Petrov’s Defense with calm counter-pressure.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتهاجم بيدق الأبيض المقابل.',
        en: 'Develop your kingside knight to counterattack White’s center pawn.',
      },
    },
  ],
  lines: [
    {
      lineId: 'petrov-modern-d4-nxe4',
      title: {
        ar: 'الهجوم الحديث (3. d4 Nxe4)',
        en: 'Modern Attack (3. d4 Nxe4)',
      },
      whiteSystemLabel: {
        ar: '3. d4 الحديث',
        en: '3. d4 Modern',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'يقبل الأسود التحدي في الوسط ويثبت وجوده بدفعة دقيقة تمنع الأبيض من خطف المبادرة.',
        en: 'Pick up the offered central pawn and counter firmly in the middle to neutralize White’s initiative.',
      },
      moves: [
        {
          san: 'd4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الهجوم الحديث: ضربة وسطية مباشرة تهدف لتنشيط قطع الأبيض بسرعة.',
            en: 'Modern thrust opening the center early for swift piece pressure.',
          },
          explanation: {
            ar: 'يتحدى الأبيض الوسط مبكراً بدلاً من أخذ البيدق.',
            en: 'Challenges the center immediately instead of taking the pawn.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'الالتقاط المباشر بالحصان: أسرع رد نظري يفرض توازناً دقيقاً في الوسط.',
            en: 'Direct knight capture: the sharpest theoretical reply securing clean central equality.',
          },
          explanation: {
            ar: 'أفضل رد وأكثره دقة: يستولي الأسود على الوسط فوراً.',
            en: 'Most accurate answer grabbing central influence immediately.',
          },
          quizHint: {
            ar: 'التقط بيدق الملك المكشوف بحصانك النشط.',
            en: 'Capture White’s undefended king pawn with your knight.',
          },
        },
        {
          san: 'Bd3',
          style: 'aggressive',
          explanation: {
            ar: 'يضغط الأبيض على الحصان ويهيئ للتبييت.',
            en: 'White pokes the knight while readying castling.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الحصان تماماً ويدافع عن الوسط بصلابة فائقة.',
            en: 'Anchors the knight rock-solidly in the middle.',
          },
          quizHint: {
            ar: 'ادفع بيدق الوزير خطوتين لتحمي حصانك المتمركز بقوة.',
            en: 'Advance your queen pawn two squares to anchor your active knight firmly.',
          },
        },
        {
          san: 'Nxe5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق بنشاط متبادل.',
            en: 'White restores material with active play.',
          },
        },
        {
          san: 'Nd7',
          style: 'solid',
          explanation: {
            ar: 'يتحدى الحصان المتقدم فوراً ليعادل الضغط.',
            en: 'Immediately challenges White’s knight to neutralize pressure.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليواجه حصان الأبيض القوي ويبسط الموقف.',
            en: 'Bring out your queenside knight to contest White’s strong outpost knight.',
          },
        },
        {
          san: 'Nxd7',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأبيض الحصانين لتخفيف الضغط.',
            en: 'White trades knights cleanly.',
          },
        },
        {
          san: 'Bxd7',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الالتقاط بالفيل بتطوير مثالي لقطعة أخرى.',
            en: 'Recaptures with the bishop, keeping fluid piece development.',
          },
          quizHint: {
            ar: 'استعد الحصان بفيلك لتواصل تطوير قطعك بانسيابية.',
            en: 'Recapture smoothly using your bishop to keep developing.',
          },
        },
      ],
    },
    {
      lineId: 'petrov-modern-d4-exd4',
      title: {
        ar: 'تصفية الوسط ضد (3. d4)',
        en: 'Central Simplification vs. (3. d4)',
      },
      whiteSystemLabel: {
        ar: '3. d4 و 3... exd4',
        en: '3. d4 & 3... exd4',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'خيار عملي بسيط يجبر الأبيض على مطاردة بيدقه ثم يمنح الأسود مساواة هادئة ومضمونة.',
        en: 'Practical simplification avoiding deeper complications while reaching clean equality.',
      },
      moves: [
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يضغط الأبيض في قلب الرقعة.',
            en: 'White strikes directly in the center.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التصفية العملية: تبسّط التوتر الوسطي فوراً وتدعو لمناورة ديناميكية بالحصان.',
            en: 'Practical release: simplifies central tension early for nimble knight play.',
          },
          explanation: {
            ar: 'يفسح الوسط ويفتح المجال لضغط مضاد على بيدق الأبيض.',
            en: 'Opens central lines cleanly for immediate counter-pressure.',
          },
          quizHint: {
            ar: 'خذ بيدق الوزير الأبيض لتبسط التوتر الوسطي فوراً.',
            en: 'Capture White’s challenging center pawn to simplify tension.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يطارد الأبيض حصان الأسود في الوقت نفسه.',
            en: 'White shoves the pawn forward to chase your knight.',
          },
        },
        {
          san: 'Ne4',
          style: 'tactical',
          explanation: {
            ar: 'يقفز الحصان بنشاط نحو قلب الرقعة ويضغط على وسط الأبيض.',
            en: 'Leaps confidently into the heart of the board.',
          },
          quizHint: {
            ar: 'اقفز بحصانك المهاجَم للأمام نحو مربع مركزي نشط.',
            en: 'Jump your attacked knight forward onto an active central outpost.',
          },
        },
        {
          san: 'Qxd4',
          style: 'balanced',
          explanation: {
            ar: 'يسترد الأبيض البيدق بوزيره.',
            en: 'White recaptures actively with the queen.',
          },
        },
        {
          san: 'd5',
          style: 'solid',
          explanation: {
            ar: 'يدعم الحصان ويفسح للفيل الفاتح فوراً.',
            en: 'Supports the knight and frees your light-squared bishop immediately.',
          },
          quizHint: {
            ar: 'ادعم حصانك المتمركز بدفع بيدق الوزير خطوتين.',
            en: 'Push your queen pawn two squares to back up your knight and free the bishop.',
          },
        },
        {
          san: 'exd6',
          style: 'tactical',
          explanation: {
            ar: 'أخذ بالمرور لفتح الخطوط.',
            en: 'En passant capture keeping the center fluid.',
          },
        },
        {
          san: 'Nxd6',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الحصان إلى مربع متميز مع مساواة سلسة.',
            en: 'Tucks the knight gracefully back into a solid active square.',
          },
          quizHint: {
            ar: 'استعد البيدق بحصانك لتتوازن الرقعة بسلاسة.',
            en: 'Recapture the pawn using your knight for balanced harmony.',
          },
        },
      ],
    },
    {
      lineId: 'petrov-nimzowitsch-nc3',
      title: {
        ar: 'مواجهة الفرسان الأربعة (3. Nc3)',
        en: 'Meeting Four Knights (3. Nc3)',
      },
      whiteSystemLabel: {
        ar: '3. Nc3',
        en: '3. Nc3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'عندما يحول الأبيض إلى الفرسان الأربعة، يخرج الأسود فيله بنشاط ويفرض لعباً متوازناً تماماً.',
        en: 'Steer White’s quiet transposition into a remarkably steady, active game with Bb4 pinning ideas.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'خط نيمزوفيتش/الفرسان الأربعة: تطوير هادئ يقود لمعركة متماسكة.',
            en: 'Solid Four Knights setup leading to calm positional play.',
          },
          explanation: {
            ar: 'يحمي الأبيض بيدقه الوسطي بتطوير طبيعي للحصان.',
            en: 'White guards the pawn via natural knight development.',
          },
        },
        {
          san: 'Bb4',
          style: 'positional',
          explanation: {
            ar: 'رد قوي يضغط فوراً على الحصان المدافع عن الوسط.',
            en: 'Dynamic pin targeting the defender of White’s center pawn.',
          },
          quizHint: {
            ar: 'طوّر فيلك المظلم لتثبت حصان جناح الوزير وتضغط على الوسط.',
            en: 'Develop your dark-squared bishop actively to pin White’s queenside knight.',
          },
        },
        {
          san: 'Nxe5',
          style: 'tactical',
          explanation: {
            ar: 'محاولة لاقتناص البيدق قبل تأمين الملك.',
            en: 'White tries snagging the pawn tactically.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يتجاهل الأسود القلق ويضع الملك في الأمان تمهيداً لمطاردة الملك المكشوف.',
            en: 'Castles swiftly, preparing to punish White’s uncastled king down the open file.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتستعد لضرب وسط الأبيض بالرخ.',
            en: 'Castle kingside swiftly to prepare central rook pressure.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يبعد الأبيض الخطر عن ملكه ويستعد للتبييت.',
            en: 'White shields the king line and gets ready to castle.',
          },
        },
        {
          san: 'Re8',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الحصان والعمود الأوسط ليستعيد البيدق بنشاط متفوق.',
            en: 'Slams the rook down the center, regaining the pawn with active harmony.',
          },
          quizHint: {
            ar: 'انقل رخك إلى العمود المفتوح الأوسط لتهاجم حصان الأبيض المتقدم.',
            en: 'Swing your rook onto the open central file to hit White’s advanced knight.',
          },
        },
        {
          san: 'Nd3',
          style: 'balanced',
          explanation: {
            ar: 'يتراجع الأبيض بالحصان مهدداً الفيل.',
            en: 'White drops back poking your bishop.',
          },
        },
        {
          san: 'Bxc3',
          style: 'positional',
          explanation: {
            ar: 'يفسد بنية الأبيض البيدقية قبل استعادة البيدق الوسطي.',
            en: 'Damages White’s queenside pawns before picking the pawn back up.',
          },
          quizHint: {
            ar: 'بادل فيلك بالحصان المثبّت لتهز هيكل بيادق الأبيض.',
            en: 'Trade off your bishop for White’s knight to weaken the pawn structure.',
          },
        },
        {
          san: 'dxc3',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض ويفتح للفيل.',
            en: 'White recaptures opening lines.',
          },
        },
        {
          san: 'Nxe4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد البيدق بأمان مع أفضلية هيكلية مريحة جداً للأسود.',
            en: 'Reclaims the pawn cleanly with a comfortable structural advantage.',
          },
          quizHint: {
            ar: 'استعد بيدق الوسط المكشوف بحصانك لتتعادل المادة بتفوق هيكلي.',
            en: 'Capture White’s center pawn with your knight to restore equality with cleaner pawns.',
          },
        },
      ],
    },
  ],
});

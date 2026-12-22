import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const ENGLISH_REVERSED_SICILIAN_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'english-reversed-sicilian',
    eco: 'A20–A29',
    title: {
      ar: 'الإنجليزي — الصقلي المعكوس (1. c4 e5)',
      en: 'English — Reversed Sicilian (1. c4 e5)',
    },
    subtitle: {
      ar: '1. c4 e5 2. Nc3 — اللعب بالأبيض بنقلة زائدة',
      en: '1. c4 e5 2. Nc3 — Sicilian With an Extra Tempo',
    },
    userColor: 'white',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في الصقلي المعكوس بالافتتاح الإنجليزي!',
        en: 'Welcome to the Reversed Sicilian in the English Opening!',
      },
      coreIdea: {
        ar: 'تلعب وكأنك الأسود في الدفاع الصقلي لكن مع نقلة زيادة ثمينة! سيطر على الوتر الطويل بالفيانشيتو وأحكم قبضتك على قلب الرقعة.',
        en: 'Play a Sicilian Defense an entire tempo ahead! Dominate the long light-squared diagonal with a crisp fianchetto and clamp down on the center.',
      },
    },
    trunkMoves: [
      {
        san: 'c4',
        style: 'positional',
        explanation: {
          ar: 'الافتتاح الإنجليزي: قتال جانبي مرن على وسط الرقعة.',
          en: 'The English Opening: flexible flank battle for central control.',
        },
        quizHint: {
          ar: 'ادفع بيدق جناح الوزير خطوتين لمحاربة وسط الرقعة بأسلوب غير متماثل.',
          en: 'Push your queenside flank pawn two squares to fight for the center.',
        },
      },
      {
        san: 'e5',
        style: 'aggressive',
        explanation: {
          ar: 'يحتل الأسود الوسط محولاً الموقف إلى صقلي معكوس.',
          en: 'Black claims the center, entering a Reversed Sicilian.',
        },
      },
      {
        san: 'Nc3',
        style: 'balanced',
        explanation: {
          ar: 'انتشار مرن يزيد السيطرة على المربعات الوسطية الحيوية.',
          en: 'Flexible knight development eyeing critical central squares.',
        },
        quizHint: {
          ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك على المربعات الوسطية.',
          en: 'Develop your queenside knight to contest the center.',
        },
      },
    ],
    lines: [
      {
        lineId: 'english-rev-four-knights',
        title: {
          ar: 'الأحصنة الأربعة الإنجليزي (3. Nf3)',
          en: 'English Four Knights (3. Nf3)',
        },
        whiteSystemLabel: {
          ar: '3. Nf3 الأحصنة الأربعة',
          en: '3. Nf3 Four Knights',
        },
        blackStyle: 'balanced',
        summary: {
          ar: 'تأمين التبييت والفيانشيتو ثم اقتناص زوج الفيلة وممارسة ضغط طويل المدى.',
          en: 'Fianchetto and castle briskly before welcoming swaps that yield long-term trumps.',
        },
        moves: [
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'يطور الأسود حصانه بنشاط.',
              en: 'Black develops the kingside knight.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            branchChoiceSummary: {
              ar: 'الأحصنة الأربعة: تضغط على بيدق وسط الأسود فوراً وتحافظ على مرونة الترتيب.',
              en: 'Four Knights: pressures Black’s center immediately while keeping setups flexible.',
            },
            explanation: {
              ar: 'يهاجم بيدق وسط الأسود ويقرب التبييت.',
              en: 'Attacks Black’s center pawn directly.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
              en: 'Develop your kingside knight attacking Black’s center pawn.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يحمي الأسود بيدقه.',
              en: 'Black defends the central pawn.',
            },
          },
          {
            san: 'g3',
            style: 'positional',
            explanation: {
              ar: 'يمهد لفيانشيتو الفيل للسيطرة على الوتر الطويل.',
              en: 'Prepares to fianchetto the bishop down the long diagonal.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare a kingside fianchetto along the long light diagonal.',
            },
          },
          {
            san: 'Bb4',
            style: 'aggressive',
            explanation: {
              ar: 'يربط الأسود الحصان.',
              en: 'Black pins White’s knight.',
            },
          },
          {
            san: 'Bg2',
            style: 'positional',
            explanation: {
              ar: 'يتربع الفيل على الوتر الذهبي.',
              en: 'Claims command of the long diagonal.',
            },
            quizHint: {
              ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على الوسط.',
              en: 'Fianchetto your light-squared bishop onto the long diagonal.',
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
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يبيّت الأبيض بأمان.',
              en: 'White castles safely.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
              en: 'Castle short to complete king safety.',
            },
          },
          {
            san: 'e4',
            style: 'aggressive',
            explanation: {
              ar: 'يطارد الأسود الحصان الأبيض.',
              en: 'Black chases the knight forward.',
            },
          },
          {
            san: 'Ng5',
            style: 'tactical',
            explanation: {
              ar: 'قفزة نشطة تستهدف البيدق المتقدم وتغري بتبادلات لصالح الأبيض.',
              en: 'Active leap pressing the overextended central pawn.',
            },
            quizHint: {
              ar: 'اقفز بحصانك المهدد للأمام لمهاجمة بيدق خصمك المتقدم.',
              en: 'Jump your attacked knight forward to attack Black’s advanced pawn.',
            },
          },
          {
            san: 'Bxc3',
            style: 'balanced',
            explanation: {
              ar: 'يتنازل الأسود عن الفيل.',
              en: 'Black trades off the dark-squared bishop.',
            },
          },
          {
            san: 'bxc3',
            style: 'positional',
            explanation: {
              ar: 'يكسب الأبيض زوج الفيلة والسيطرة على عمود مفتوح مع ضغط ممتاز على الوسط!',
              en: 'Secures the bishop pair and recaptures toward the center with lively play!',
            },
            quizHint: {
              ar: 'استعد ببيدق الجناح نحو الوسط لتحتفظ بزوج الفيلة.',
              en: 'Recapture toward the center with your wing pawn to keep the bishop pair.',
            },
          },
        ],
      },
      {
        lineId: 'english-rev-open',
        title: {
          ar: 'الفيانشيتو المفتوح (3. g3)',
          en: 'Open Reversed Sicilian (3. g3)',
        },
        whiteSystemLabel: {
          ar: '3. g3 المفتوحة',
          en: '3. g3 Fianchetto',
        },
        blackStyle: 'positional',
        summary: {
          ar: 'دخول تنين معكوس بنقلة إضافية يمنح فيلنا الفاتح نفوذاً لا يُضاهى.',
          en: 'Enter a Reversed Dragon a full tempo up, unleashing a powerhouse fianchettoed bishop.',
        },
        moves: [
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'انتشار طبيعي بالأسود.',
              en: 'Black develops actively.',
            },
          },
          {
            san: 'g3',
            style: 'positional',
            branchChoiceSummary: {
              ar: 'فيانشيتو فوري: يتجه نحو تنين معكوس بضغط رائع على الوتر الطويل.',
              en: 'Immediate fianchetto: aims for a Reversed Dragon a tempo ahead.',
            },
            explanation: {
              ar: 'يبني الوتر الطويل فوراً.',
              en: 'Starts the fianchetto right away.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare a kingside fianchetto along the long light diagonal.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'يفتح الأسود الوسط مبكراً.',
              en: 'Black strikes open the center.',
            },
          },
          {
            san: 'cxd5',
            style: 'balanced',
            explanation: {
              ar: 'يبادل الأبيض بيدق الجناح ليحصل على أغلبية وسطية مثل الصقلي.',
              en: 'Trades a wing pawn for a central pawn just like a Sicilian a tempo up.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق وسط خصمك لتفتح الوتر الطويل والعمود.',
              en: 'Exchange your wing pawn for Black’s central pawn to open lines.',
            },
          },
          {
            san: 'Nxd5',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأسود بالحصان.',
              en: 'Black recaptures centrally.',
            },
          },
          {
            san: 'Bg2',
            style: 'positional',
            explanation: {
              ar: 'يهاجم الفيل حصان وسط الأسود فوراً.',
              en: 'Eyes Black’s central knight straight down the diagonal.',
            },
            quizHint: {
              ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على حصان خصمك.',
              en: 'Fianchetto your light-squared bishop to target Black’s central knight.',
            },
          },
          {
            san: 'Nb6',
            style: 'solid',
            explanation: {
              ar: 'يهرب الأسود بالحصان من الضغط.',
              en: 'Black pulls the knight back safely.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'يهاجم بيدق وسط الأسود ويهيئ للتبييت.',
              en: 'Pressures the center while readying castling.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
              en: 'Develop your kingside knight actively toward the center.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يدافع الأسود.',
              en: 'Black guards the central pawn.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأبيض ملكه.',
              en: 'White castles safely.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
              en: 'Castle short to secure your king.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'يتجه الأسود للتبييت.',
              en: 'Black readies castling.',
            },
          },
          {
            san: 'd3',
            style: 'solid',
            explanation: {
              ar: 'تنين معكوس متكامل مع جاهزية لإطلاق الهجوم على جناح الوزير!',
              en: 'Textbook Reversed Dragon setup ready for active wing expansion!',
            },
            quizHint: {
              ar: 'ثبّت وسطك بخطوة بيدقية قصيرة وافتح طريق فيل جناح الوزير.',
              en: 'Steady your center with a pawn move and free your dark-squared bishop.',
            },
          },
        ],
      },
      {
        lineId: 'english-rev-botvinnik',
        title: {
          ar: 'نظام بوتفينيك الإنجليزي (2... Nc6)',
          en: 'English Botvinnik System (2... Nc6)',
        },
        whiteSystemLabel: {
          ar: '2... Nc6 بوتفينيك',
          en: '2... Nc6 Botvinnik',
        },
        blackStyle: 'positional',
        summary: {
          ar: 'بناء قبضة فولاذية على الوسط بمثلث البيادق مع فيل جبار وحصان مرن.',
          en: 'Build an iron central grip with the Botvinnik pawn triangle and harmonious fianchetto.',
        },
        moves: [
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يقابل الأسود بمرونة كاملة.',
              en: 'Flexible central knight development.',
            },
          },
          {
            san: 'g3',
            style: 'positional',
            explanation: {
              ar: 'تمهيد الفيانشيتو للسيطرة على الوسط.',
              en: 'Prepares the fianchetto immediately.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare a kingside fianchetto along the long light diagonal.',
            },
          },
          {
            san: 'g6',
            style: 'positional',
            explanation: {
              ar: 'يواجه الأسود بالفيانشيتو المقابل.',
              en: 'Black matches with a fianchetto.',
            },
          },
          {
            san: 'Bg2',
            style: 'positional',
            explanation: {
              ar: 'يفرض الفيل نفوذه على الوتر الطويل.',
              en: 'Commands the long light diagonal.',
            },
            quizHint: {
              ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على الوسط.',
              en: 'Fianchetto your light-squared bishop onto the long diagonal.',
            },
          },
          {
            san: 'Bg7',
            style: 'positional',
            explanation: {
              ar: 'رد متماثل في الوتر المقابل.',
              en: 'Mirrors on the opposing diagonal.',
            },
          },
          {
            san: 'd3',
            style: 'solid',
            explanation: {
              ar: 'يدعم الوسط ويمهد لنظام بوتفينيك المميز.',
              en: 'Prepares the Botvinnik structure opening lines for the bishop.',
            },
            quizHint: {
              ar: 'ثبّت وسطك بخطوة بيدقية قصيرة وافتح طريق فيل جناح الوزير.',
              en: 'Steady your center with a pawn move and free your dark-squared bishop.',
            },
          },
          {
            san: 'd6',
            style: 'solid',
            explanation: {
              ar: 'يثبّت الأسود وسطه بالمثل.',
              en: 'Black mirrors solidly.',
            },
          },
          {
            san: 'e4',
            style: 'positional',
            explanation: {
              ar: 'مفتاح بوتفينيك! يحكم قبضة الأبيض تماماً على المربع المركزي ويفتح لإشراك الحصان.',
              en: 'The Botvinnik stamp! Clamps down hard on the central square while keeping flexibility.',
            },
            quizHint: {
              ar: 'شكّل مثلث بيادقك في الوسط لإحكام السيطرة على المربعات المركزية الفارغة.',
              en: 'Push your king pawn forward to complete the Botvinnik pawn clamp.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'ينشر الأسود حصانه.',
              en: 'Black develops the knight.',
            },
          },
          {
            san: 'Nge2',
            style: 'positional',
            explanation: {
              ar: 'انتشار كلاسيكي لا يحجب وتر الفيل ولا طريق البيدق الهجومي.',
              en: 'Ideal knight post leaving both bishop and attacking flank pawn unblocked.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك دون إغلاق وتر فيل الفيانشيتو.',
              en: 'Develop your kingside knight without blocking your fianchettoed bishop.',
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
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'تشكيل بوتفينيك متماسك ومريح مع فرص هجومية هائلة على جناح الملك أو الوزير!',
              en: 'Textbook Botvinnik harmony primed for expansion on either flank!',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
              en: 'Castle short to secure your king.',
            },
          },
        ],
      },
    ],
  });

export const ENGLISH_SYMMETRICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'english-symmetrical',
  eco: 'A30–A39',
  title: {
    ar: 'الإنجليزي — التفريعة المتماثلة (1. c4 c5)',
    en: 'English — Symmetrical Variation (1. c4 c5)',
  },
  subtitle: {
    ar: '1. c4 c5 — سيطرة استراتيجية هادئة بالأبيض',
    en: '1. c4 c5 — Rich Positional Control for White',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الإنجليزي المتماثل بالأبيض!',
      en: 'Welcome to the Symmetrical English for White!',
    },
    coreIdea: {
      ar: 'في معركة التماثل البيدقي، تحسم الدقة الاستراتيجية الصراع: استثمر نقلة الزيادة لضرب الوسط بالتوقيت الأنسب والاستحواذ على عمود مفتوح.',
      en: 'In symmetrical terrain, nuance wins: convert White’s extra tempo by breaking centrally at the exact moment to dominate the open file.',
    },
  },
  trunkMoves: [
    {
      san: 'c4',
      style: 'positional',
      explanation: {
        ar: 'الافتتاح الإنجليزي المرن.',
        en: 'The flexible English Opening.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الوزير خطوتين لمحاربة وسط الرقعة.',
        en: 'Push your queenside flank pawn two squares to contest the center.',
      },
    },
    {
      san: 'c5',
      style: 'balanced',
      explanation: {
        ar: 'التفريعة المتماثلة: يعكس الأسود الخطوة لمنع الأبيض من السيطرة المنفردة.',
        en: 'Symmetrical English: mirrors White to contest the center equally.',
      },
    },
  ],
  lines: [
    {
      lineId: 'english-sym-fianchetto',
      title: {
        ar: 'الفيانشيتو الرئيسي وكسر الوسط (3. g3)',
        en: 'Symmetrical Fianchetto (3. g3)',
      },
      whiteSystemLabel: {
        ar: '3. g3 الرئيسية',
        en: '3. g3 Mainline',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'إحكام التطوير والسبق بالتبييت ثم كسر الوسط في التوقيت الذهبي لاحتلال المركز.',
        en: 'Out-develop smoothly via fianchetto and break open the center to seize the initiative.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التطوير بالحصان: يضغط فوراً على المربع المركزي ويبقي الترتيب مفتوحاً.',
            en: 'Knight first: contests the center immediately with flexible follow-ups.',
          },
          explanation: {
            ar: 'يطوّر الحصان ويسيطر على الوسط.',
            en: 'Develops actively controlling the center.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك على المربعات الوسطية.',
            en: 'Develop your queenside knight to contest the center.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يواصل الأسود التناظر.',
            en: 'Black keeps symmetry.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'الفيانشيتو المباشر: ينشر الفيل فوراً للضغط على الوتر الطويل.',
            en: 'Direct fianchetto: races the light-squared bishop onto the long diagonal.',
          },
          explanation: {
            ar: 'يمهد للفيانشيتو على الوتر الطويل.',
            en: 'Prepares the long-diagonal bishop.',
          },
          quizHint: {
            ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
            en: 'Prepare a kingside fianchetto along the long light diagonal.',
          },
        },
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'يعكس الأسود الخطة.',
            en: 'Black echoes the fianchetto.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'ينشط الفيل في قلب المعركة.',
            en: 'Seizes the long diagonal.',
          },
          quizHint: {
            ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على الوسط.',
            en: 'Fianchetto your light-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'تناظر تام على الأوتار.',
            en: 'Black answers symmetrically.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير الحصان للضغط المركزي.',
            en: 'Smooth kingside knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يماثله الأسود.',
            en: 'Black completes knight play.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض أولاً.',
            en: 'White castles first.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأسود.',
            en: 'Black follows suit.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يكسر التماثل بالضربة الوسطية المثالية لكسب المساحة وفتح الخطوط!',
            en: 'Shatters symmetry decisively with the classic central break!',
          },
          quizHint: {
            ar: 'اكسر التماثل الآن بدفعة جريئة في قلب الوسط لتنتزع المبادرة.',
            en: 'Break the symmetry boldly in the center to seize initiative.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط.',
            en: 'Black trades pawns centrally.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'يتمركز الحصان بنشاط متفوق في وسط الرقعة مع إشعاع فيل الفيانشيتو!',
            en: 'Centralizes actively backed by the gleaming fianchettoed bishop!',
          },
          quizHint: {
            ar: 'استعد البيدق بالحصان لتتمركز بقطعة نشطة في وسط الرقعة.',
            en: 'Recapture actively with your knight to centralize it.',
          },
        },
      ],
    },
    {
      lineId: 'english-sym-hedgehog',
      title: {
        ar: 'مواجهة إعداد القنفذ (2. Nf3 / 7. d4)',
        en: 'Meeting Hedgehog Setup (2. Nf3)',
      },
      whiteSystemLabel: {
        ar: '2. Nf3 ضد القنفذ',
        en: '2. Nf3 vs. Hedgehog',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'استثمار التفوق في المساحة وكسر الوسط مبكراً لتفعيل الوزير وسط الرقعة.',
        en: 'Expand smoothly and crack the center open early to centralize the queen actively.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'flexible',
          branchChoiceSummary: {
            ar: 'الترتيب بالحصان: أقصى درجات المرونة للانتقال نحو هياكل متعددة.',
            en: 'Knight order: maximum flexibility heading into open central battles.',
          },
          explanation: {
            ar: 'تطوير طبيعي يحفظ كل الخيارات مفتوحة.',
            en: 'Flexible knight development keeping plans open.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'رد متماثل.',
            en: 'Mirrors naturally.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير الحصان الثاني.',
            en: 'Completes knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك الوسطية.',
            en: 'Develop your queenside knight to contest the center.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يتجه الأسود نحو دفاع القنفذ المرن.',
            en: 'Black aims for a compact Hedgehog setup.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'تحضير الفيانشيتو.',
            en: 'Prepares the long-diagonal fianchetto.',
          },
          quizHint: {
            ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
            en: 'Prepare a kingside fianchetto along the long light diagonal.',
          },
        },
        {
          san: 'b6',
          style: 'positional',
          explanation: {
            ar: 'فيانشيتو معاكس من الأسود.',
            en: 'Black prepares a queenside fianchetto.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضغط الفيل عبر الوتر الطويل كله.',
            en: 'Eyes Black’s queenside straight down the diagonal.',
          },
          quizHint: {
            ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على جناح خصمك.',
            en: 'Fianchetto your light-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Bb7',
          style: 'positional',
          explanation: {
            ar: 'يعادل الأسود الضغط على الوتر.',
            en: 'Black contests the long diagonal.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تأمين الملك مبكراً.',
            en: 'White castles early.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يجهز الأسود للتبييت.',
            en: 'Black prepares short castling.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'استثمار مثالي لتأخر الأسود في التبييت بضربة وسطية قوية.',
            en: 'Well-timed central break exploiting Black’s uncastled king.',
          },
          quizHint: {
            ar: 'اضرب وسط الرقعة الآن مستفيداً من تأخر خصمك في التبييت.',
            en: 'Break in the center while Black’s king stays uncastled.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط.',
            en: 'Black opens the center.',
          },
        },
        {
          san: 'Qxd4',
          style: 'aggressive',
          explanation: {
            ar: 'توسط نشط للوزير يحفظ بنية بيادق ممتازة ويمنع استرخاء الأسود.',
            en: 'Active queen centralization denying Black comfortable regrouping.',
          },
          quizHint: {
            ar: 'استعد البيدق بالوزير لتسيطر على الوسط وتحتفظ بضغطك.',
            en: 'Recapture actively with your queen to keep central initiative.',
          },
        },
      ],
    },
    {
      lineId: 'english-sym-rubinstein',
      title: {
        ar: 'نظام روبنشتاين الكلاسيكي (3. Nf3)',
        en: 'Rubinstein Setup (3. Nf3)',
      },
      whiteSystemLabel: {
        ar: '3. Nf3 روبنشتاين',
        en: '3. Nf3 Rubinstein',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'معاقبة التسرع في فتح الوسط عبر فيل الوتر الطويل القوي وتطوير سلس للغاية.',
        en: 'Use the gleaming fianchetto bishop to claim smooth dominance against early central breaks.',
      },
      moves: [
        {
          san: 'Nc3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التطوير بالحصان: يضغط فوراً على المربع المركزي ويبقي الترتيب مفتوحاً.',
            en: 'Knight first: contests the center immediately with flexible follow-ups.',
          },
          explanation: {
            ar: 'يطور حصان جناح الوزير.',
            en: 'Natural queenside knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك الوسطية.',
            en: 'Develop your queenside knight to contest the center.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'تناظر بالحصان.',
            en: 'Black mirrors with the knight.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'نظام روبنشتاين: يؤخر الفيانشيتو قليلاً ويمنع التوسعات المبكرة.',
            en: 'Rubinstein order: brings both knights out before committing the kingside bishop.',
          },
          explanation: {
            ar: 'انتشار سلس ومريح.',
            en: 'Calm balanced development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود تطوير الخيول.',
            en: 'Black completes knight play.',
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يحضر لفيانشيتو الفيل القوي.',
            en: 'Prepares the long-diagonal fianchetto.',
          },
          quizHint: {
            ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
            en: 'Prepare a kingside fianchetto along the long light diagonal.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الأسود الوسط مبكراً.',
            en: 'Black breaks centrally first.',
          },
        },
        {
          san: 'cxd5',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأبيض لفتح الوتر الطويل بالكامل.',
            en: 'Trades cleanly to open the long light diagonal.',
          },
          quizHint: {
            ar: 'بادل بيدق الجناح ببيدق وسط خصمك لتفتح الوتر الطويل.',
            en: 'Capture Black’s central pawn with your wing pawn to open lines.',
          },
        },
        {
          san: 'Nxd5',
          style: 'balanced',
          explanation: {
            ar: 'يتمركز حصان الأسود.',
            en: 'Black recaptures centrally.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'يضغط الفيل فوراً على حصان وسط الأسود.',
            en: 'Immediately pressures Black’s centralized knight.',
          },
          quizHint: {
            ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على حصان خصمك.',
            en: 'Fianchetto your light-squared bishop to target Black’s knight.',
          },
        },
        {
          san: 'Nc7',
          style: 'solid',
          explanation: {
            ar: 'يتراجع الأسود بحذر ليمنع أي مبادلات مزعجة.',
            en: 'Carefully sidesteps tactical threats down the diagonal.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تأمين الملك بسرعة.',
            en: 'White castles early.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'e5',
          style: 'positional',
          explanation: {
            ar: 'يمسك الأسود بالوسط.',
            en: 'Black claims central space.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'تحول سلس لبنية صلبة جداً تمنح الأبيض خطة ضغط هادئة ومستمرة.',
            en: 'Solid flexible stance priming queenside pawn breaks and lasting play.',
          },
          quizHint: {
            ar: 'ثبّت وسطك بخطوة بيدقية قصيرة وافتح طريق فيل جناح الوزير.',
            en: 'Steady your center with a pawn move and free your dark-squared bishop.',
          },
        },
      ],
    },
  ],
});

export const ENGLISH_ANGLO_INDIAN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'english-anglo-indian',
  eco: 'A15–A19',
  title: {
    ar: 'الإنجليزي — الأنجلو-هندي (1. c4 Nf6)',
    en: 'English — Anglo-Indian (1. c4 Nf6)',
  },
  subtitle: {
    ar: '1. c4 Nf6 2. Nc3 — مرونة ضد الأنظمة الهندية',
    en: '1. c4 Nf6 2. Nc3 — Flexible White Systems',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الأنجلو-هندي بالافتتاح الإنجليزي!',
      en: 'Welcome to the Anglo-Indian English Opening!',
    },
    coreIdea: {
      ar: 'تأخير دفع بيدق الوزير يمنحك تفوقاً مرناً؛ إن فتح الأسود للوسط نرد بضغط سريع، وإن اختار الفيانشيتو نتوسع في جناح الوزير بانتظام.',
      en: 'Delaying the queen pawn grants immense flexibility: punish tentative setups with a bold central surge, or meet fianchettoes with queenside expansion.',
    },
  },
  trunkMoves: [
    {
      san: 'c4',
      style: 'positional',
      explanation: {
        ar: 'الافتتاح الإنجليزي المرن.',
        en: 'The flexible English Opening.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الوزير خطوتين لمحاربة وسط الرقعة.',
        en: 'Push your queenside flank pawn two squares to contest the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'flexible',
      explanation: {
        ar: 'رد هندي مرن يراقب المربع المركزي.',
        en: 'Flexible Indian development guarding the center.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير الحصان لمنافسة الوسط ومنع الاختراقات المبكرة.',
        en: 'Contests the center flexibly keeping pawn pushes open.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الوزير لتعزز سيطرتك الوسطية.',
        en: 'Develop your queenside knight to contest the center.',
      },
    },
  ],
  lines: [
    {
      lineId: 'english-anglo-e6',
      title: {
        ar: 'تفريعة ميكيناس الهجومية (3. e4)',
        en: 'Mikenas Attack (3. e4)',
      },
      whiteSystemLabel: {
        ar: '3. e4 ميكيناس',
        en: '3. e4 Mikenas',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'اقتحام وسط الرقعة بقوة وإحداث إخلال هيكلي للأسود يمنحنا مبادرة مفتوحة.',
        en: 'Claim the center aggressively and shatter Black’s pawn shelter for dynamic piece play.',
      },
      moves: [
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يمهد الأسود للضرب في الوسط.',
            en: 'Black readies central play.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'هجوم ميكيناس: يستولي على الوسط فوراً ويبني معركة حادة وديناميكية.',
            en: 'Mikenas Attack: seizes the center boldly for sharp, aggressive play.',
          },
          explanation: {
            ar: 'يغتنم الفرصة لاحتلال المربع الذهبي.',
            en: 'Seizes central space right away before Black clamps it.',
          },
          quizHint: {
            ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة فوراً.',
            en: 'Push your king pawn two squares boldly to grab central space.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'رد الأسود الحاد يتحدى الوسط فوراً.',
            en: 'Sharp immediate challenge to the center.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الحصان ليكسب مساحة ومبادرة.',
            en: 'Drives the knight forward gaining space and tempo.',
          },
          quizHint: {
            ar: 'تقدّم ببيدقك الوسطي لمطاردة حصان خصمك وكسب مساحة.',
            en: 'Advance your central pawn to chase Black’s knight with tempo.',
          },
        },
        {
          san: 'd4',
          style: 'tactical',
          explanation: {
            ar: 'هجوم مضاد حاد يطارد حصان الأبيض.',
            en: 'Fierce counterattack hitting White’s knight.',
          },
        },
        {
          san: 'exf6',
          style: 'tactical',
          explanation: {
            ar: 'يزيل الحصان ويضعف غطاء ملك الأسود.',
            en: 'Snatches the knight fracturing Black’s kingside.',
          },
          quizHint: {
            ar: 'التقط حصان خصمك ببيدقك المتقدم لتفتيت هيكل جناح ملكه.',
            en: 'Capture Black’s knight with your advanced pawn to crack the kingside.',
          },
        },
        {
          san: 'dxc3',
          style: 'tactical',
          explanation: {
            ar: 'يستعيد الأسود القطعة.',
            en: 'Black wins back the piece.',
          },
        },
        {
          san: 'bxc3',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض تاركاً خط وسط نشطاً.',
            en: 'Recaptures cleanly toward the center.',
          },
          quizHint: {
            ar: 'استعد الحصان ببيدق جناح الوزير لتفتح الأوتار.',
            en: 'Recapture toward the center with your wing pawn.',
          },
        },
        {
          san: 'Qxf6',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بالوزير.',
            en: 'Black recaptures with the queen.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يبني الأبيض مركزاً قوياً ويستعد للضغط على الوزير.',
            en: 'Stakes a glorious central claim while eyeing tempo against the queen.',
          },
          quizHint: {
            ar: 'تقدّم ببيدق الوزير لبناء وسط قوي وفتح طريق لفيلك.',
            en: 'Advance your queen pawn to establish a commanding center.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يحاول الأسود ضرب الوسط.',
            en: 'Black strikes back centrally.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع ونشط يضع الأبيض في وضع هجومي ممتاز.',
            en: 'Rapid natural development securing lively initiative.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة لتسرّع التبييت.',
            en: 'Develop your kingside knight actively heading for castling.',
          },
        },
      ],
    },
    {
      lineId: 'english-anglo-b6',
      title: {
        ar: 'مواجهة إعداد الفيانشيتو المعاكس (3. Nf3 b6)',
        en: "Queen's Indian Setup (3. Nf3 b6)",
      },
      whiteSystemLabel: {
        ar: '3. Nf3 المرنة',
        en: '3. Nf3 Flexible',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'احتلال الوسط بالكامل ووضع الفيلين في موقعين مثاليين لحرمان الأسود من المساحة.',
        en: 'Claim a broad central duo and coordinate both bishops harmoniously.',
      },
      moves: [
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'تحضير مرن من الأسود.',
            en: 'Flexible setup by Black.',
          },
        },
        {
          san: 'Nf3',
          style: 'flexible',
          branchChoiceSummary: {
            ar: 'خيار مرن بالحصان: يحضر لبناء مركز كلاسيكي ضخم دون التزام مبكر.',
            en: 'Flexible knight move: prepares a commanding central build without early risk.',
          },
          explanation: {
            ar: 'تطوير طبيعي يبقي كل الخيارات متاحة.',
            en: 'Flexible kingside development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'b6',
          style: 'positional',
          explanation: {
            ar: 'فيانشيتو جناح الوزير للضغط على الوسط.',
            en: 'Black prepares a queenside fianchetto.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يغتنم المساحة الوسطية فوراً ويهدد بالتوسع الساحق.',
            en: 'Grabs central space immediately while curbing Black’s bishop.',
          },
          quizHint: {
            ar: 'اغتنم مساحة الوسط بدفع بيدق الملك خطوتين.',
            en: 'Claim central space boldly with your king pawn.',
          },
        },
        {
          san: 'Bb7',
          style: 'positional',
          explanation: {
            ar: 'يضغط الفيل على بيدق وسط الأبيض.',
            en: 'Black attacks the advanced central pawn.',
          },
        },
        {
          san: 'Bd3',
          style: 'solid',
          explanation: {
            ar: 'يدعم البيدق بتطوير أنيق للفيل.',
            en: 'Protects the central pawn cleanly while developing.',
          },
          quizHint: {
            ar: 'احمِ بيدقك الوسطي بتطوير فيل جناح الملك إلى وتر نشط.',
            en: 'Defend your central pawn while developing your light-squared bishop.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يبقي الأسود موقفه مرناً ومغلقاً.',
            en: 'Black keeps play compact.',
          },
        },
        {
          san: 'Bc2',
          style: 'positional',
          explanation: {
            ar: 'تحضير ذكي لإتاحة عمود الوزير المفتوح لاحقاً دون إزعاج الفيل.',
            en: 'Smart prophylaxis vacating the queen file before opening the center.',
          },
          quizHint: {
            ar: 'اسحب فيلك خطوة وقائية لتخلي العمود الوسطي لوزيرك وتدفع وسطك بأمان.',
            en: 'Tuck your bishop back modestly to keep central lines clean.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الأسود الوسط.',
            en: 'Black challenges White’s center.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'يفتح الأبيض الوسط بأفضل توقيت مع تفوق واضح في المساحة.',
            en: 'Claims a vast, harmonious center at the ideal instant.',
          },
          quizHint: {
            ar: 'اضرب الوسط الآن لتكمل هيمنتك المساحية وتفتح لقطعك.',
            en: 'Push your queen pawn to crown your dominating center.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط.',
            en: 'Black captures centrally.',
          },
        },
        {
          san: 'Nxd4',
          style: 'balanced',
          explanation: {
            ar: 'بنية ماروتزي مثالية تمنح الأبيض سيطرة استراتيجية مريحة على كل الرقعة!',
            en: 'Textbook Maróczy grip delivering effortless board-wide control!',
          },
          quizHint: {
            ar: 'استعد البيدق بالحصان لتتمركز بقطعة نشطة في وسط الرقعة.',
            en: 'Recapture actively with your knight to centralize it.',
          },
        },
      ],
    },
    {
      lineId: 'english-anglo-kid',
      title: {
        ar: 'مواجهة إعداد الهندي للملك (2... g6)',
        en: "vs. King's Indian Setup (2... g6)",
      },
      whiteSystemLabel: {
        ar: '2... g6 فيانشيتو',
        en: '2... g6 Fianchetto',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'تجاهل دفع بيدق الوزير وإطلاق هجوم جناح الوزير المنهجي بالرخ والبيدق.',
        en: 'Keep the queen pawn back and launch classic queenside expansion powered by rook and fianchetto.',
      },
      moves: [
        {
          san: 'g6',
          style: 'positional',
          explanation: {
            ar: 'يدخل الأسود إعداد الهندي للملك.',
            en: "Black heads toward a King's Indian fianchetto.",
          },
        },
        {
          san: 'g3',
          style: 'positional',
          explanation: {
            ar: 'يحضر لفيانشيتو الفيل للسيطرة على جناح الوزير.',
            en: 'Prepares the powerful light-squared bishop.',
          },
          quizHint: {
            ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
            en: 'Prepare a kingside fianchetto along the long light diagonal.',
          },
        },
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يضع الأسود فيله على الوتر الطويل.',
            en: 'Black completes the fianchetto.',
          },
        },
        {
          san: 'Bg2',
          style: 'positional',
          explanation: {
            ar: 'ينشر الفيل بنشاط متكامل.',
            en: 'Takes control of the opposing long diagonal.',
          },
          quizHint: {
            ar: 'ضع فيل جناح الملك على الوتر الطويل للضغط على جناح خصمك.',
            en: 'Fianchetto your light-squared bishop onto the long diagonal.',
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
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير الحصان بمرونة.',
            en: 'Smooth kingside knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يحضر الأسود لدفع بيدق الملك.',
            en: 'Black prepares central expansion.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض بأمان تام.',
            en: 'White castles short safely.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
            en: 'Castle short to secure your king.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يكسب الأسود مساحة في الوسط.',
            en: 'Black stakes a central claim.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          explanation: {
            ar: 'يفتح لفيل جناح الوزير ويحفظ مرونة الهيكل بالكامل.',
            en: 'Opens the dark-squared bishop while preserving total structure flexibility.',
          },
          quizHint: {
            ar: 'ثبّت وسطك بخطوة بيدقية قصيرة وافتح طريق فيل جناح الوزير.',
            en: 'Steady your center with a pawn move and free your dark-squared bishop.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه.',
            en: 'Black develops the second knight.',
          },
        },
        {
          san: 'Rb1',
          style: 'positional',
          explanation: {
            ar: 'نقلة الأساتذة النموذجية! تمهد لعاصفة بيادق سريعة على جناح الوزير.',
            en: 'Trademark English GM move gearing up for a swift queenside pawn storm!',
          },
          quizHint: {
            ar: 'أشرك رخ جناح الوزير بخطوة جانبية للتمهيد لتوسع بيادق الجناح.',
            en: 'Step your queenside rook over to prepare a flank pawn push.',
          },
        },
      ],
    },
  ],
});

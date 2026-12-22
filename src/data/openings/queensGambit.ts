import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const QUEENS_GAMBIT_DECLINED_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'queens-gambit-declined',
    eco: 'D30–D69',
    title: {
      ar: 'جامبيت الوزير المرفوض (2... e6)',
      en: "Queen's Gambit Declined (2... e6)",
    },
    subtitle: {
      ar: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 — خطط كلاسيكية بالأبيض',
      en: "1. d4 d5 2. c4 e6 3. Nc3 Nf6 — Classic White Plans",
    },
    userColor: 'white',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في جامبيت الوزير المرفوض بالأبيض!',
        en: "Welcome to the Queen's Gambit Declined for White!",
      },
      coreIdea: {
        ar: 'اضغط على فيل الأسود المحبوس داخل سلسلة بيادقه، واختر بين البنية الاستراتيجية لهجوم الأقلية أو الربط الكلاسيكي أو التبادل المرن.',
        en: 'Exploit Black’s hemmed-in light-squared bishop via the Exchange minority attack, the classic pin, or active modern development.',
      },
    },
    trunkMoves: [
      {
        san: 'd4',
        style: 'balanced',
        explanation: {
          ar: 'يحتل الأبيض الوسط ويمهد لنشر الفيل المظلم.',
          en: 'White claims central space and frees the dark-squared bishop.',
        },
        quizHint: {
          ar: 'ادفع بيدق الوزير خطوتين لتحتل قلب الرقعة.',
          en: 'Push your queen pawn two squares to seize the center.',
        },
      },
      {
        san: 'd5',
        style: 'solid',
        explanation: {
          ar: 'رد الأسود الكلاسيكي الصلب.',
          en: 'Black’s sturdy classical reply.',
        },
      },
      {
        san: 'c4',
        style: 'aggressive',
        explanation: {
          ar: 'جامبيت الوزير: يهاجم بيدق وسط الأسود للسيطرة على المركز.',
          en: "The Queen's Gambit: immediately contests Black’s center pawn.",
        },
        quizHint: {
          ar: 'اضرب وسط خصمك ببيدق جناح الوزير لبدء الجامبيت.',
          en: 'Challenge Black’s central pawn with your wing pawn.',
        },
      },
      {
        san: 'e6',
        style: 'solid',
        explanation: {
          ar: 'جامبيت الوزير المرفوض: يدعم الوسط لكنه يحبس فيل جناح الوزير.',
          en: 'Declines the gambit solidly while shutting in the light-squared bishop.',
        },
      },
      {
        san: 'Nc3',
        style: 'balanced',
        explanation: {
          ar: 'تطوير طبيعي يزيد الضغط على الوسط.',
          en: 'Natural development increasing central pressure.',
        },
        quizHint: {
          ar: 'طوّر حصان جناح الوزير لزيادة الضغط على وسط خصمك.',
          en: 'Develop your queenside knight actively against the center.',
        },
      },
      {
        san: 'Nf6',
        style: 'solid',
        explanation: {
          ar: 'يدافع الأسود عن وسطه بحصان جناح الملك.',
          en: 'Black reinforces the center cleanly.',
        },
      },
    ],
    lines: [
      {
        lineId: 'qgd-exchange',
        title: {
          ar: 'تفريعة التبادل الكلاسيكية (4. cxd5)',
          en: 'Exchange Variation (4. cxd5)',
        },
        whiteSystemLabel: {
          ar: '4. cxd5 التبادل',
          en: '4. cxd5 Exchange',
        },
        blackStyle: 'positional',
        summary: {
          ar: 'إحداث هيكل كارلسباد الشهير لبدء هجوم الأقلية وإرباك جناح وزير الأسود.',
          en: 'Fix the Carlsbad pawn structure to launch a textbook minority attack.',
        },
        moves: [
          {
            san: 'cxd5',
            style: 'positional',
            branchChoiceSummary: {
              ar: 'تفريعة التبادل: تصنع هيكلاً واضحاً يقود مباشرة إلى هجوم الأقلية الكلاسيكي.',
              en: 'Exchange Variation: locks in the Carlsbad structure for a classic minority attack.',
            },
            explanation: {
              ar: 'تفريعة التبادل! توضح الهيكل البيدقي فوراً لصالح الأبيض.',
              en: 'Fixes the pawn structure immediately to unlock strong positional plans.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق وسط خصمك لتوضيح الهيكل البيدقي.',
              en: 'Capture Black’s central pawn with your wing pawn to fix the structure.',
            },
          },
          {
            san: 'exd5',
            style: 'solid',
            explanation: {
              ar: 'يعيد الأسود بالبيدق مطلقاً فيله الفاتح.',
              en: 'Black recaptures opening a path for the light-squared bishop.',
            },
          },
          {
            san: 'Bg5',
            style: 'positional',
            explanation: {
              ar: 'ربط كلاسيكي مزعج يضغط على الحصان والوسط.',
              en: 'Classic pin pressuring Black’s kingside knight and center.',
            },
            quizHint: {
              ar: 'أخرج فيل جناح الوزير لربط حصان خصمك وإضعاف دفاعه عن الوسط.',
              en: 'Develop your dark-squared bishop to pin Black’s knight.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'يفك الأسود الربط ويجهز للتبييت.',
              en: 'Black neutralizes the pin calmly.',
            },
          },
          {
            san: 'e3',
            style: 'solid',
            explanation: {
              ar: 'يغلق سلسلة الأبيض بصلابة ويفتح لفيل جناح الملك.',
              en: 'Supports the center and frees the light-squared bishop.',
            },
            quizHint: {
              ar: 'حصّن وسطك ببيدق قصير وافتح طريق فيل جناح الملك.',
              en: 'Solidify your center modestly to free your remaining bishop.',
            },
          },
          {
            san: 'c6',
            style: 'solid',
            explanation: {
              ar: 'تدعيم إضافي لوسط الأسود.',
              en: 'Extra reinforcement for Black’s center.',
            },
          },
          {
            san: 'Bd3',
            style: 'positional',
            explanation: {
              ar: 'يوضع الفيل في موقع هجومي ممتاز يسيطر على الأوتار.',
              en: 'Places the bishop aggressively eyeing Black’s kingside.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك نحو وتر نشط باتجاه ملك خصمك.',
              en: 'Develop your light-squared bishop to its most active diagonal.',
            },
          },
          {
            san: 'Nbd7',
            style: 'solid',
            explanation: {
              ar: 'يحضّر الأسود لتبادل الأحصنة لاحقاً.',
              en: 'Black prepares smooth coordination.',
            },
          },
          {
            san: 'Qc2',
            style: 'positional',
            explanation: {
              ar: 'نقلة ذهبية تمنع فيل الأسود الفاتح من الخروج بحرية وتكمل البطارية.',
              en: 'Golden prophylactic queen move clamping down on Black’s light-squared bishop.',
            },
            quizHint: {
              ar: 'شكّل بطارية متناغمة مع فيلك بنقلة وزير تمنع نشاط فيل خصمك الفاتح.',
              en: 'Step your queen up to pair with your bishop and curb Black’s bishop.',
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
              ar: 'انتشار سلس مكتمل قبل التبييت وهجوم الأقلية الرائع.',
              en: 'Smoothly nears full development ready for castling and minority attack.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
              en: 'Develop your kingside knight actively toward the center.',
            },
          },
        ],
      },
      {
        lineId: 'qgd-orthodox',
        title: {
          ar: 'الخط الأرثوذكسي الكلاسيكي (4. Bg5)',
          en: 'Orthodox Mainline (4. Bg5)',
        },
        whiteSystemLabel: {
          ar: '4. Bg5 الكلاسيكية',
          en: '4. Bg5 Classic',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'الضغط المتواصل على الوسط بالربط والرخ قبل أن يستطيع الأسود التحرر.',
          en: 'Maintain lasting central tension with rook coordination and active recapturing.',
        },
        moves: [
          {
            san: 'Bg5',
            style: 'positional',
            branchChoiceSummary: {
              ar: 'الربط الكلاسيكي: يبقي الضغط والتوتر الأعلى قائمين ضد حصان الأسود.',
              en: 'Classic pin: retains maximum central tension against Black’s setup.',
            },
            explanation: {
              ar: 'يبدأ الضغط الكلاسيكي على المدافع عن وسط الأسود.',
              en: 'Applies traditional pressure against Black’s central knight.',
            },
            quizHint: {
              ar: 'أخرج فيل جناح الوزير لربط حصان خصمك وزيادة الضغط المركزي.',
              en: 'Develop your dark-squared bishop to pin Black’s knight.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'يفك الأسود الربط.',
              en: 'Black unpins immediately.',
            },
          },
          {
            san: 'e3',
            style: 'solid',
            explanation: {
              ar: 'يدعم الوسط ويفتح للفيل الفاتح.',
              en: 'Supports the center and frees the light-squared bishop.',
            },
            quizHint: {
              ar: 'حصّن وسطك ببيدق قصير وافتح طريق فيل جناح الملك.',
              en: 'Solidify your center modestly to free your remaining bishop.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يبيّت الأسود بأمان.',
              en: 'Black castles early.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'يكمل تطوير الحصانين.',
              en: 'Develops the kingside knight cleanly.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
              en: 'Develop your kingside knight actively.',
            },
          },
          {
            san: 'Nbd7',
            style: 'solid',
            explanation: {
              ar: 'دفاع كلاسيكي متماسك.',
              en: 'Classic sturdy setup.',
            },
          },
          {
            san: 'Rc1',
            style: 'positional',
            explanation: {
              ar: 'ينشّط الرخ على العمود المهم منتظراً تحرك الأسود.',
              en: 'Activates the rook down the semi-open file keeping tempo flexible.',
            },
            quizHint: {
              ar: 'ضع رخ جناح الوزير على العمود شبه المفتوح لزيادة ضغطك.',
              en: 'Bring your queenside rook onto the semi-open wing file.',
            },
          },
          {
            san: 'c6',
            style: 'solid',
            explanation: {
              ar: 'يدعم الأسود وسطه بمثلث متين.',
              en: 'Reinforces the center solidly.',
            },
          },
          {
            san: 'Bd3',
            style: 'positional',
            explanation: {
              ar: 'يطوّر الفيل بانتظار التبادل لكسب وقت لاحقاً.',
              en: 'Develops actively while remaining patient on pawn tension.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك إلى وتر هجومي نشط.',
              en: 'Develop your light-squared bishop onto an active diagonal.',
            },
          },
          {
            san: 'dxc4',
            style: 'balanced',
            explanation: {
              ar: 'يقرر الأسود تحرير التوتر.',
              en: 'Black clarifies central tension.',
            },
          },
          {
            san: 'Bxc4',
            style: 'balanced',
            explanation: {
              ar: 'استعادة نشطة بمركز قوي وجاهزية للتبييت.',
              en: 'Active recapture claiming central space and easy castling.',
            },
            quizHint: {
              ar: 'استعد البيدق بفيلك النشط مع الحفاظ على سيطرة وسطية قوية.',
              en: 'Recapture actively with your light-squared bishop.',
            },
          },
        ],
      },
      {
        lineId: 'qgd-bf4',
        title: {
          ar: 'النظام العصري النشط (4. Nf3 / 5. Bf4)',
          en: 'Modern 4. Nf3 & 5. Bf4 System',
        },
        whiteSystemLabel: {
          ar: '5. Bf4 العصرية',
          en: '5. Bf4 Modern',
        },
        blackStyle: 'flexible',
        summary: {
          ar: 'تفعيل سريع للفيل في موقع حديث ومريح يمنح الأبيض نشاطاً عالياً.',
          en: 'Deploy the dark-squared bishop aggressively to steer the game into dynamic positions.',
        },
        moves: [
          {
            san: 'Nf3',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'الترتيب العصري: مرونة عالية تفتح المجال لنظام الفيل النشط بدون استعجال.',
              en: 'Modern order: stays flexible and prepares the fashionable bishop sortie.',
            },
            explanation: {
              ar: 'ترتيب مرن يمنع مفاجآت الأسود المبكرة.',
              en: 'Flexible move keeping options wide open.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
              en: 'Develop your kingside knight actively.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'يستعد الأسود للتبييت.',
              en: 'Black readies castling.',
            },
          },
          {
            san: 'Bf4',
            style: 'positional',
            explanation: {
              ar: 'تفعيل رائع للفيل خارج السلسلة مع ضغط دائم على الوسط.',
              en: 'Fashionable active bishop placing pressure right through the center.',
            },
            quizHint: {
              ar: 'أخرج فيل جناح الوزير على وتر نشط يتحكم بمربعات وسط خصمك.',
              en: 'Develop your dark-squared bishop onto an active central diagonal.',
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
            san: 'e3',
            style: 'solid',
            explanation: {
              ar: 'يحمي الوسط ويفتح لفيل جناح الملك.',
              en: 'Reinforces the center calmly.',
            },
            quizHint: {
              ar: 'حصّن وسطك ببيدق قصير وافتح طريق فيل جناح الملك.',
              en: 'Solidify your center modestly to free your remaining bishop.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'يضرب الأسود الوسط لتحرير مواقعه.',
              en: 'Black strikes centrally for counterplay.',
            },
          },
          {
            san: 'dxc5',
            style: 'balanced',
            explanation: {
              ar: 'يزيل التوتر لتقوية الرقابة على الوسط.',
              en: 'Clarifies tension to leave active targets.',
            },
            quizHint: {
              ar: 'بادل بيدق وسطك بالبيدق الجانبي لتفتح الخطوط.',
              en: 'Capture Black’s wing pawn with your central pawn to clarify.',
            },
          },
          {
            san: 'Bxc5',
            style: 'balanced',
            explanation: {
              ar: 'يستعيد الأسود بالفيل.',
              en: 'Black recaptures cleanly.',
            },
          },
          {
            san: 'Qc2',
            style: 'positional',
            explanation: {
              ar: 'يربط الوسط ويجهز للضغط على عمود الوزير بالتبييت السريع.',
              en: 'Centralized queen supporting the attack and castling flexibly.',
            },
            quizHint: {
              ar: 'حرّك وزيرك لتنسيق البطارية ومراقبة وسط الرقعة.',
              en: 'Position your queen harmoniously to reinforce central control.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يطوّر الأسود حصانه بنشاط.',
              en: 'Black develops the knight actively.',
            },
          },
          {
            san: 'a3',
            style: 'positional',
            explanation: {
              ar: 'يمنع قفزات الحصان المزعجة ويهيئ لمساحة مريحة وتطوير هادئ.',
              en: 'Prevents annoying jumps while readying smooth kingside expansion.',
            },
            quizHint: {
              ar: 'امنع قفز حصان خصمك بخطوة وقائية صغيرة على طرف جناح الوزير.',
              en: 'Prevent Black’s knight from jumping in with a quiet queenside wing step.',
            },
          },
        ],
      },
    ],
  });

export const QUEENS_GAMBIT_ACCEPTED_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'queens-gambit-accepted',
    eco: 'D20–D29',
    title: {
      ar: 'جامبيت الوزير المقبول (2... dxc4)',
      en: "Queen's Gambit Accepted (2... dxc4)",
    },
    subtitle: {
      ar: '1. d4 d5 2. c4 dxc4 — استرداد البيدق بالأبيض',
      en: "1. d4 d5 2. c4 dxc4 — Strong White Repertoire",
    },
    userColor: 'white',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في مواجهة جامبيت الوزير المقبول بالأبيض!',
        en: "Welcome to fighting the Queen's Gambit Accepted!",
      },
      coreIdea: {
        ar: 'التقاط الأسود لبيدقنا يمنحنا السيطرة على الوسط فوراً؛ نختار بين الانتشار الكلاسيكي، أو احتلال المركز بقوة بالبيدقين، أو الاسترداد الهادئ.',
        en: 'When Black gives up the center, seize space immediately with classical development, a bold dual pawn center, or a smooth quiet setup.',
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
        quizHint: {
          ar: 'ادفع بيدق الوزير خطوتين لتحتل قلب الرقعة.',
          en: 'Push your queen pawn two squares to seize the center.',
        },
      },
      {
        san: 'd5',
        style: 'solid',
        explanation: {
          ar: 'يرد الأسود بالمثل.',
          en: 'Black matches centrally.',
        },
      },
      {
        san: 'c4',
        style: 'aggressive',
        explanation: {
          ar: 'جامبيت الوزير.',
          en: "The Queen's Gambit.",
        },
        quizHint: {
          ar: 'اضرب وسط خصمك ببيدق جناح الوزير لبدء الجامبيت.',
          en: 'Challenge Black’s central pawn with your wing pawn.',
        },
      },
      {
        san: 'dxc4',
        style: 'balanced',
        explanation: {
          ar: 'جامبيت الوزير المقبول: يتنازل الأسود مؤقتاً عن وسطه مقابل بيدق.',
          en: 'Accepts the pawn temporarily giving White central leeway.',
        },
      },
    ],
    lines: [
      {
        lineId: 'qga-classical',
        title: {
          ar: 'الخط الرئيسي الكلاسيكي (3. Nf3)',
          en: 'Classical Mainline (3. Nf3)',
        },
        whiteSystemLabel: {
          ar: '3. Nf3 الرئيسية',
          en: '3. Nf3 Mainline',
        },
        blackStyle: 'balanced',
        summary: {
          ar: 'منع ضربة الوسط المضادة مع استرداد البيدق بنشاط وتطور أسرع بكثير.',
          en: 'Prevent Black’s central counter immediately and recover the pawn with sweeping development.',
        },
        moves: [
          {
            san: 'Nf3',
            style: 'balanced',
            branchChoiceSummary: {
              ar: 'الخط الرئيسي المضمون: يمنع ضربة وسط الأسود المبكرة ويحضر لاسترداد سلس.',
              en: 'Most reliable mainline: prevents early central breaks and develops briskly.',
            },
            explanation: {
              ar: 'تمنع ضربة الوسط المبكرة للأسود وتُسرّع التبييت.',
              en: 'Stops Black’s freeing pawn thrust while aiding castling.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك لمنع ضربة خصمك الوسطية وتحضير استرداد البيدق.',
              en: 'Develop your kingside knight to control the key central square.',
            },
          },
          {
            san: 'Nf6',
            style: 'solid',
            explanation: {
              ar: 'يحارب الأسود السيطرة الوسطية بالحصان.',
              en: 'Black contests central control naturally.',
            },
          },
          {
            san: 'e3',
            style: 'solid',
            explanation: {
              ar: 'يفتح لفيل جناح الملك لاستعادة البيدق بيسر.',
              en: 'Opens the light-squared bishop to win back the pawn comfortably.',
            },
            quizHint: {
              ar: 'افتح طريق فيل جناح الملك بخطوة بيدقية قصيرة لاسترداد البيدق.',
              en: 'Open your light-squared bishop’s diagonal to reclaim the pawn.',
            },
          },
          {
            san: 'e6',
            style: 'solid',
            explanation: {
              ar: 'يفتح الأسود لفيله الآخر.',
              en: 'Black opens lines for development.',
            },
          },
          {
            san: 'Bxc4',
            style: 'balanced',
            explanation: {
              ar: 'يستعيد الأبيض البيدق بنشاط وتفوق في الانتشار.',
              en: 'Reclaims the pawn with an active bishop and lead in development.',
            },
            quizHint: {
              ar: 'استعد البيدق بفيل جناح الملك لتطور قطعة وتتعادل مادياً.',
              en: 'Recapture the pawn actively with your light-squared bishop.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'يضرب الأسود وسط الأبيض.',
              en: 'Black challenges White’s center.',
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
            san: 'a6',
            style: 'positional',
            explanation: {
              ar: 'يحضّر الأسود لتوسع جناح الوزير.',
              en: 'Black prepares queenside pawn play.',
            },
          },
          {
            san: 'Bb3',
            style: 'positional',
            explanation: {
              ar: 'يسحب الفيل بذكاء لتفادي فقدان الوقت.',
              en: 'Proactively retreats the bishop before Black strikes with tempo.',
            },
            quizHint: {
              ar: 'اسحب فيلك النشيط للخلف بخطوة وقائية قبل أن يطارده خصمك.',
              en: 'Tuck your bishop back proactively to preserve its diagonal.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يحدد الأسود الهيكل البيدقي.',
              en: 'Black clarifies the pawn structure.',
            },
          },
          {
            san: 'exd4',
            style: 'balanced',
            explanation: {
              ar: 'بيدق معزول ديناميكي يفتح كل خطوط القطع لشن هجوم نشط.',
              en: 'Dynamic isolated queen pawn opening sweeping attacking diagonals.',
            },
            quizHint: {
              ar: 'استعد بالبيدق لتفتح طريق فيل جناح الوزير وعمود الملك.',
              en: 'Recapture with your king pawn to free your dark-squared bishop and open lines.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يضغط الأسود على البيدق الوسطي.',
              en: 'Black pressures the central pawn.',
            },
          },
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'انتشار كامل ومريح للأبيض مع فرص هجومية واضحة.',
              en: 'Harmonious development with lively piece initiative.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لتكتمل خطوط قطعك.',
              en: 'Develop your queenside knight to finish harmonious deployment.',
            },
          },
        ],
      },
      {
        lineId: 'qga-e4',
        title: {
          ar: 'السيطرة المركزية الكاملة (3. e4)',
          en: 'Classical Central Grab (3. e4)',
        },
        whiteSystemLabel: {
          ar: '3. e4 الهجومية',
          en: '3. e4 Aggressive',
        },
        blackStyle: 'aggressive',
        summary: {
          ar: 'بناء مركز بيدقي ضخم واستغلال ثغرة جناح وزير الأسود للحصول على مبادرة صاعقة.',
          en: 'Build an imposing pawn center and punish Black’s risky defense with direct queen tactics.',
        },
        moves: [
          {
            san: 'e4',
            style: 'aggressive',
            branchChoiceSummary: {
              ar: 'خيار هجومي شرس: يحتل كامل الوسط فوراً ويدفع نحو معارك تكتيكية مفتوحة.',
              en: 'Ambitious strike: seizes the entire center right away for sharp tactical play.',
            },
            explanation: {
              ar: 'يأخذ كل الوسط ويستغل تنازل الأسود عن المركز.',
              en: 'Claims a massive pawn center immediately.',
            },
            quizHint: {
              ar: 'اغتنم الفرصة وادفع بيدق الملك خطوتين لتحتل وسط الرقعة بالكامل.',
              en: 'Seize the center boldly by pushing your king pawn two squares.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'أفضل رد للأسود يتحدى الوسط فوراً.',
              en: 'Sharpest reply undermining White’s pawn duo.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'يضغط على بيدق وسط الأسود مع انتشار سريع.',
              en: 'Develops actively while targeting Black’s central pawn.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
              en: 'Develop your kingside knight attacking Black’s center pawn.',
            },
          },
          {
            san: 'exd4',
            style: 'balanced',
            explanation: {
              ar: 'يفتح الأسود الوسط.',
              en: 'Black opens central lines.',
            },
          },
          {
            san: 'Bxc4',
            style: 'aggressive',
            explanation: {
              ar: 'يصوّب الفيل على نقطة ضعف الأسود ويسترد البيدق.',
              en: 'Reclaims material while aiming down the kingside diagonal.',
            },
            quizHint: {
              ar: 'استعد بيدق الجناح بفيلك النشيط موجهاً الضغط نحو ملك خصمك.',
              en: 'Recapture the flank pawn with your light-squared bishop.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يطور الأسود حصانه لحماية بيدقه المتقدم.',
              en: 'Black defends the extra pawn actively.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأبيض ملكه ويحضر لهجوم خاطف.',
              en: 'Secures the king ahead of concrete tactics.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك في الهجوم.',
              en: 'Castle short to complete king safety and prime your rook.',
            },
          },
          {
            san: 'Be6',
            style: 'solid',
            explanation: {
              ar: 'يحاول الأسود إطفاء ضغط فيل الأبيض.',
              en: 'Black tries to blunt White’s active bishop.',
            },
          },
          {
            san: 'Bxe6',
            style: 'tactical',
            explanation: {
              ar: 'يشوّه بيادق وسط الأسود ويفتح عمود الهجوم فوراً.',
              en: 'Damages Black’s center and creates immediate tactical weaknesses.',
            },
            quizHint: {
              ar: 'بادل فيلك بفيل خصمك لإضعاف هيكل بيادقه وفتح الطريق لوزيرك.',
              en: 'Trade bishops to fracture Black’s center and expose the queenside.',
            },
          },
          {
            san: 'fxe6',
            style: 'solid',
            explanation: {
              ar: 'اضطر الأسود لفتح الوتر على ملكه.',
              en: 'Black recaptures leaving weak squares.',
            },
          },
          {
            san: 'Qb3',
            style: 'aggressive',
            explanation: {
              ar: 'شوكة مزدوجة قاتلة تضرب البيدقين الضعيفين وتفرض هيمنة مطلقة!',
              en: 'Razor-sharp double attack targeting both weakened pawns at once!',
            },
            quizHint: {
              ar: 'هاجم البيدق الوسطي الضعيف وبيدق جناح الوزير في ضربة واحدة بالوزير.',
              en: 'Launch a double attack with your queen hitting two fragile pawns at once.',
            },
          },
          {
            san: 'Qd7',
            style: 'solid',
            explanation: {
              ar: 'يحاول الأسود الدفاع عن البيدق الوسطي الأهم.',
              en: 'Defends the central pawn leaving the wing pawn vulnerable.',
            },
          },
          {
            san: 'Qxb7',
            style: 'aggressive',
            explanation: {
              ar: 'يكسب الأبيض بيدقاً ثميناً ويهاجم رخ الأسود بتفوق هجومي واضح.',
              en: 'Snatches the pawn hitting Black’s rook with crisp initiative.',
            },
            quizHint: {
              ar: 'التقط البيدق المتروك في جناح الوزير لتهدد رخ خصمك.',
              en: 'Snap up the loose queenside pawn with tempo on Black’s rook.',
            },
          },
        ],
      },
      {
        lineId: 'qga-e3',
        title: {
          ar: 'الترتيب المرن الهادئ (3. e3)',
          en: 'Quiet Order (3. e3)',
        },
        whiteSystemLabel: {
          ar: '3. e3 الهادئة',
          en: '3. e3 Quiet',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'استعادة فورية للبيدق مع انتشار منظم بالوزير والرخ نحو العمود الأوسط.',
          en: 'Swiftly win back the gambit pawn and coordinate queen and rook seamlessly.',
        },
        moves: [
          {
            san: 'e3',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'خيار هادئ ومباشر: يستعيد البيدق بسرعة بأقل قدر من المخاطر النظرية.',
              en: 'Calm direct route: recovers the pawn immediately with minimal tactical risk.',
            },
            explanation: {
              ar: 'يفتح لفيله لاسترداد البيدق بأبسط أسلوب.',
              en: 'Simplest way to reclaim the gambit pawn cleanly.',
            },
            quizHint: {
              ar: 'افتح طريق فيل جناح الملك بخطوة بيدقية قصيرة لاسترداد البيدق.',
              en: 'Open your light-squared bishop’s diagonal to reclaim the pawn.',
            },
          },
          {
            san: 'Nf6',
            style: 'solid',
            explanation: {
              ar: 'تطوير طبيعي بالأسود.',
              en: 'Natural developing move.',
            },
          },
          {
            san: 'Bxc4',
            style: 'balanced',
            explanation: {
              ar: 'يسترد الأبيض البيدق بنشاط.',
              en: 'Reclaims the pawn actively.',
            },
            quizHint: {
              ar: 'استعد البيدق بفيل جناح الملك لتطور قطعة وتتعادل مادياً.',
              en: 'Recapture the pawn actively with your light-squared bishop.',
            },
          },
          {
            san: 'e6',
            style: 'solid',
            explanation: {
              ar: 'يدعم الوسط ويفتح للفيل.',
              en: 'Frees Black’s dark-squared bishop.',
            },
          },
          {
            san: 'Nf3',
            style: 'balanced',
            explanation: {
              ar: 'تطوير كلاسيكي للحصان.',
              en: 'Smooth kingside knight development.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
              en: 'Develop your kingside knight actively.',
            },
          },
          {
            san: 'c5',
            style: 'aggressive',
            explanation: {
              ar: 'يتحدى الأسود مركز الأبيض.',
              en: 'Challenges White’s center.',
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
              en: 'Castle short to secure your king.',
            },
          },
          {
            san: 'a6',
            style: 'positional',
            explanation: {
              ar: 'يهيئ الأسود لتوسع الجناح.',
              en: 'Black readies wing expansion.',
            },
          },
          {
            san: 'Qe2',
            style: 'positional',
            explanation: {
              ar: 'يحضّر لوضع الرخ على عمود الوزير وإبعاد الوزير عن أي تبادل مبكر.',
              en: 'Clears the back rank so the rook can occupy the central file.',
            },
            quizHint: {
              ar: 'حرّك وزيرك لتفريغ الصف الأول لرخك والضغط على الوسط.',
              en: 'Step your queen up to clear the back rank for your rook.',
            },
          },
          {
            san: 'b5',
            style: 'aggressive',
            explanation: {
              ar: 'يطارد الأسود الفيل.',
              en: 'Black kicks the bishop.',
            },
          },
          {
            san: 'Bb3',
            style: 'positional',
            explanation: {
              ar: 'يتراجع الفيل إلى وتره الممتاز.',
              en: 'Tucks cleanly onto a strong diagonal.',
            },
            quizHint: {
              ar: 'اسحب فيلك المهدد للخلف مع الحفاظ على وتره القوي.',
              en: 'Tuck your attacked bishop back preserving its active diagonal.',
            },
          },
          {
            san: 'Bb7',
            style: 'positional',
            explanation: {
              ar: 'يضع الأسود فيله على الوتر الطويل.',
              en: 'Black fianchettoes the bishop.',
            },
          },
          {
            san: 'Rd1',
            style: 'positional',
            explanation: {
              ar: 'يضع الرخ على عمود وزير الأسود لفرض ضغط تكتيكي متواصل.',
              en: 'X-rays Black’s queen down the central file with real initiative.',
            },
            quizHint: {
              ar: 'ضع رخك على العمود الأوسط لمقابلة وزير خصمك وخلق تهديدات تكتيكية.',
              en: 'Place your rook opposite Black’s queen on the central file.',
            },
          },
        ],
      },
    ],
  });

import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const SICILIAN_OPEN_NAJDORF_DRAGON_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'sicilian-open-najdorf-dragon',
    eco: 'B35 / B90',
    title: {
      ar: 'الصقلي المفتوح — ناجدورف والتنين المعجّل',
      en: 'Open Sicilian — Najdorf & Accelerated Dragon',
    },
    subtitle: {
      ar: '1. e4 c5 2. Nf3 — أهم تفريعتين ديناميكيتين بالأسود',
      en: '1. e4 c5 2. Nf3 — Dynamic Black Open Sicilian Repertoire',
    },
    userColor: 'black',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في الصقلي المفتوح بالأسود!',
        en: 'Welcome to the Open Sicilian for Black!',
      },
      coreIdea: {
        ar: 'استبدال بيدق الجناح ببيدق الوسط يمنحك أغلبية مركزية وعمود c مفتوحاً، سواء بأسلوب ناجدورف القتالي أو التنين المعجّل المرن.',
        en: 'Trading a wing pawn for White’s center pawn secures a central majority and an open c-file, combining Najdorf dynamism with Accelerated Dragon harmony.',
      },
    },
    trunkMoves: [
      {
        san: 'e4',
        style: 'balanced',
        explanation: {
          ar: 'يحتل الأبيض الوسط فوراً ويفتح الخطوط أمام الوزير والفيل الفاتح.',
          en: 'White claims central space immediately and opens lines for the queen and light-squared bishop.',
        },
      },
      {
        san: 'c5',
        style: 'aggressive',
        explanation: {
          ar: 'الدفاع الصقلي: يقاتل الأسود على الوسط بشكل غير متماثل بحثاً عن لعب هجومي نشط.',
          en: 'The Sicilian Defense: Black fights asymmetrically for the center in search of dynamic counterplay.',
        },
        quizHint: {
          ar: 'ادفع بيدق الجناح لبدء الدفاع غير المتماثل ومنافسة الوسط.',
          en: 'Push your queenside wing pawn to contest the center asymmetrically.',
        },
      },
      {
        san: 'Nf3',
        style: 'balanced',
        explanation: {
          ar: 'يطور الأبيض الحصان ويمهد لفتح الوسط قريباً بالبيدق.',
          en: 'White develops the kingside knight and prepares to open the center with a pawn break.',
        },
      },
    ],
    lines: [
      {
        lineId: 'sicilian-open-najdorf-be3',
        title: {
          ar: 'تفريعة ناجدورف — الهجوم الإنجليزي (6. Be3)',
          en: 'Najdorf Variation — English Attack (6. Be3)',
        },
        whiteSystemLabel: {
          ar: '6. Be3 الهجوم الإنجليزي',
          en: '6. Be3 English Attack',
        },
        blackStyle: 'aggressive',
        summary: {
          ar: 'مواجهة الهجوم الإنجليزي بضربة مركزية مبكرة وتطوير سريع نحو التبييت القصير.',
          en: 'Meet the English Attack with an active central thrust and fast kingside castling.',
        },
        moves: [
          {
            san: 'd6',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'تفريعة ناجدورف: تُبقي هيكل الوسط مرناً وتمنع أي قفزة مزعجة نحو المربع الأمامي.',
              en: 'Najdorf path: keeps central structure flexible and prepares rapid counterplay on both flanks.',
            },
            explanation: {
              ar: 'يمهد لناجدورف ويسيطر على الوسط ويفتح الطريق أمام فيل جناح الوزير.',
              en: 'Sets up the Najdorf structure, guards the central square, and opens a diagonal for the bishop.',
            },
            quizHint: {
              ar: 'ادفع البيدق الوسطي خطوة واحدة لحماية المربع الأمامي وفتح طريق الفيل.',
              en: 'Advance your central pawn one square to control key space and free your bishop.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يفتح الأبيض الوسط رسمياً معلناً بداية الصقلي المفتوح.',
              en: 'White breaks open the center to enter the Open Sicilian.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يكسر الأسود بيدق الجناح مقابل بيدق وسط الأبيض ليحصل على أغلبية مركزية.',
              en: 'Black trades a wing pawn for a central pawn, securing an extra central pawn.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق الوسط لفتح عمود نشط للرخ.',
              en: 'Exchange your wing pawn for White’s central pawn to open a file.',
            },
          },
          {
            san: 'Nxd4',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض الحصان إلى موقع نشط في قلب الرقعة.',
              en: 'White recaptures actively, placing the knight in the heart of the board.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'تطوير طبيعي يهاجم بيدق وسط الأبيض فوراً بوقت مجاني.',
              en: 'Natural development attacking White’s central pawn immediately with tempo.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد مباشر لبيدق الخصم الوسطي.',
              en: 'Develop your kingside knight while attacking White’s central pawn.',
            },
          },
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'يحمي الأبيض بيدقه الوسطي ويواصل تطوير قطعه بسرعة.',
              en: 'White defends the central pawn and continues rapid piece development.',
            },
          },
          {
            san: 'a6',
            style: 'positional',
            explanation: {
              ar: 'نقلة ناجدورف المميزة! تمنع الفيلة والأحصنة من الإنزعاج في الجناح وتمهد لتوسع سريع.',
              en: 'The signature Najdorf move! Denies key invading squares and prepares queenside expansion.',
            },
            quizHint: {
              ar: 'تقدّم ببيدق طرف جناح الوزير لمنع ربط القطع والتمهيد للتوسع.',
              en: 'Push the edge queenside pawn to deny invading squares and prepare expansion.',
            },
          },
          {
            san: 'Be3',
            style: 'aggressive',
            explanation: {
              ar: 'يدشن الأبيض الهجوم الإنجليزي تمهيداً لدفع بيادق جناح الملك والتبييت الطويل.',
              en: 'White launches the English Attack, preparing a pawn storm and queenside castling.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'ضربة قوية تطرد الحصان المركزي وتكسب مساحة مهمة في الوسط.',
              en: 'An energetic thrust kicking the centralized knight and grabbing central space.',
            },
            quizHint: {
              ar: 'اطرد حصان الخصم المركزي بدفعة بيدقية جريئة في الوسط.',
              en: 'Chase White’s centralized knight away with a bold central pawn push.',
            },
          },
          {
            san: 'Nb3',
            style: 'positional',
            explanation: {
              ar: 'ينسحب الحصان إلى جناح الوزير مراقباً المربعات الحيوية أمام بيدق الأسود المتأخر.',
              en: 'The knight retreats to watch the queenside squares around Black’s backward pawn.',
            },
          },
          {
            san: 'Be6',
            style: 'balanced',
            explanation: {
              ar: 'يطور الأسود الفيل إلى مربع مركزي نشط يسيطر على الأوتار والمربع أمام بيدقه.',
              en: 'Black develops the bishop actively, guarding critical central squares and preparing castling.',
            },
            quizHint: {
              ar: 'انشر فيل جناح الوزير نحو مربع مركزي نشط لمنافسة سيطرة الخصم.',
              en: 'Develop your queenside bishop to an active central diagonal.',
            },
          },
          {
            san: 'f3',
            style: 'solid',
            explanation: {
              ar: 'يدعم الأبيض بيدق الوسط ويحضر لهجوم البيدق المتصاعد على جناح الملك.',
              en: 'White reinforces the center and prepares a kingside pawn advance.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'انتشار هادئ يجهز التبييت القصير ويربط جناحي الرقعة.',
              en: 'Smooth development readying short castling and connecting the back rank.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك بهدوء تمهيداً لتأمين ملكك.',
              en: 'Develop your kingside bishop calmly to prepare castling.',
            },
          },
          {
            san: 'Qd2',
            style: 'aggressive',
            explanation: {
              ar: 'يكمل الأبيض تشكيل البطارية ويمهد للتبييت الطويل.',
              en: 'White connects the rooks and prepares to castle queenside.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأسود ملكه بالكامل ويصبح مستعداً لضربة جناح الوزير المضادة.',
              en: 'Black secures the king and prepares swift queenside counterplay.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك الرخ في اللعب.',
              en: 'Castle short to safeguard your king and activate the rook.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-open-najdorf-bg5',
        title: {
          ar: 'تفريعة ناجدورف — الخط الرئيسي (6. Bg5)',
          en: 'Najdorf Variation — Classical Mainline (6. Bg5)',
        },
        whiteSystemLabel: {
          ar: '6. Bg5 الخط الحاد',
          en: '6. Bg5 Sharp Mainline',
        },
        blackStyle: 'tactical',
        summary: {
          ar: 'مقاومة الربط الكلاسيكي بتنظيم صلب وتنسيق سريع بين الوزير والحصان.',
          en: 'Neutralize the classic pin with a resilient pawn shield and coordinated queen-knight setup.',
        },
        moves: [
          {
            san: 'd6',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'تفريعة ناجدورف: تُبقي هيكل الوسط مرناً وتمنع أي قفزة مزعجة نحو المربع الأمامي.',
              en: 'Najdorf path: keeps central structure flexible and prepares rapid counterplay on both flanks.',
            },
            explanation: {
              ar: 'يحضر الأسود لنقلة ناجدورف ويبقي وسطه محصناً.',
              en: 'Prepares the Najdorf setup while keeping central squares covered.',
            },
            quizHint: {
              ar: 'ادفع البيدق الوسطي خطوة واحدة لحماية المربع الأمامي وفتح طريق الفيل.',
              en: 'Advance your central pawn one square to control key space and free your bishop.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يتحدى الأبيض الوسط مبكراً لفتح الأوتار أمام قطعه.',
              en: 'White challenges the center early to open diagonals for the pieces.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يأخذ الأسود البيدق الوسطي ليحصل على أفضلية هيكلية طويلة الأمد.',
              en: 'Black captures the central pawn for long-term structural imbalance.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق الوسط لفتح عمود نشط للرخ.',
              en: 'Exchange your wing pawn for White’s central pawn to open a file.',
            },
          },
          {
            san: 'Nxd4',
            style: 'balanced',
            explanation: {
              ar: 'يتمركز الحصان الأبيض في الوسط متحكماً بعدة مربعات.',
              en: 'White centralizes the knight with wide board influence.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'يضغط الأسود على الوسط مع سرعة في الانتشار.',
              en: 'Black pressures the center while accelerating development.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد مباشر لبيدق الخصم الوسطي.',
              en: 'Develop your kingside knight while attacking White’s central pawn.',
            },
          },
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'يؤمّن الأبيض وسطه ويحضر لهجومه النشط.',
              en: 'White defends the center and readies piece deployment.',
            },
          },
          {
            san: 'a6',
            style: 'positional',
            explanation: {
              ar: 'بصمة ناجدورف التي تحفظ توازن جناح الوزير وتجهز للتمدد.',
              en: 'The trademark Najdorf step controlling key queenside squares.',
            },
            quizHint: {
              ar: 'تقدّم ببيدق طرف جناح الوزير لمنع ربط القطع والتمهيد للتوسع.',
              en: 'Push the edge queenside pawn to deny invading squares and prepare expansion.',
            },
          },
          {
            san: 'Bg5',
            style: 'aggressive',
            explanation: {
              ar: 'أحدّ الأسلحة ضد ناجدورف! يربط الحصان ويهدد بتدمير هيكل جناح الملك.',
              en: 'The sharpest weapon against the Najdorf, pinning the knight and eyeing kingside weaknesses.',
            },
          },
          {
            san: 'e6',
            style: 'solid',
            explanation: {
              ar: 'يكسر الأسود حدة الضغط ويفتح للفيل الأسود لحماية الحصان المربوط.',
              en: 'Black blunts the attack and frees the dark-squared bishop to break the pin.',
            },
            quizHint: {
              ar: 'حصّن الوسط ببيدق قصير وافتح طريق فيل جناح الملك لفك الربط.',
              en: 'Reinforce the center with a pawn move and free your dark-squared bishop.',
            },
          },
          {
            san: 'f4',
            style: 'aggressive',
            explanation: {
              ar: 'يزيد الأبيض الضغط الهجومي مهدداً باختراق الوسط.',
              en: 'White expands aggressively on the kingside threatening a central break.',
            },
          },
          {
            san: 'Be7',
            style: 'solid',
            explanation: {
              ar: 'يفك الربط عن الحصان ويحضر لتأمين الملك بسرعة.',
              en: 'Unpins the knight immediately and prepares castling.',
            },
            quizHint: {
              ar: 'طوّر فيل جناح الملك لفك الربط المزعج عن الحصان.',
              en: 'Develop your kingside bishop to break the irritating pin.',
            },
          },
          {
            san: 'Qf3',
            style: 'aggressive',
            explanation: {
              ar: 'يهيئ الأبيض للتبييت الطويل ويراقب الوتر الطويل.',
              en: 'White prepares queenside castling and eyes the long diagonal.',
            },
          },
          {
            san: 'Qc7',
            style: 'positional',
            explanation: {
              ar: 'خطوة نموذجية في الصقلي: تضع الوزير على العمود المفتوح وتدعم الوسط.',
              en: 'A model Sicilian move placing the queen on the semi-open file and guarding key squares.',
            },
            quizHint: {
              ar: 'انقل وزيرك إلى مربع آمن على العمود شبه المفتوح لدعم وسطك.',
              en: 'Place your queen actively on the semi-open file to support your center.',
            },
          },
          {
            san: 'O-O-O',
            style: 'aggressive',
            explanation: {
              ar: 'يبيّت الأبيض طويلاً ليشرك الرخ فوراً على العمود الوسطي.',
              en: 'White castles long, bringing the rook directly into the central file.',
            },
          },
          {
            san: 'Nbd7',
            style: 'solid',
            explanation: {
              ar: 'يكمل الأسود تطوير الحصان الثاني دون إغلاق عمود الوزير ويهيّئ للهجوم المضاد.',
              en: 'Completes knight development while keeping the open file clear for counterplay.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير دون إغلاق العمود المفتوح أمام وزيرك.',
              en: 'Develop your queenside knight without obstructing your queen’s file.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-open-acc-dragon-maroczy',
        title: {
          ar: 'التنين المعجّل — ضد ربط ماروتزي (5. c4)',
          en: 'Accelerated Dragon — vs. Maróczy Bind (5. c4)',
        },
        whiteSystemLabel: {
          ar: '5. c4 ربط ماروتزي',
          en: '5. c4 Maróczy Bind',
        },
        blackStyle: 'positional',
        summary: {
          ar: 'بناء فيانشيتو سريع مع ضغط منظم على قلب الرقعة لتجاوز قبضة ماروتزي.',
          en: 'Build a rapid fianchetto with harmonious piece pressure to challenge the Maróczy Bind.',
        },
        moves: [
          {
            san: 'Nc6',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'التنين المعجّل: تأخير دفع بيدق الوسط لتوفير وقت مهم والسيطرة الفورية على الوتر الطويل.',
              en: 'Accelerated Dragon: delays the central pawn move to save a tempo and rush the bishop fianchetto.',
            },
            explanation: {
              ar: 'يتطور الحصان بمرونة ويحرس المربعات المركزية ممهداً للتنين المعجّل.',
              en: 'Develops naturally while eyeing the center and preparing the Accelerated Dragon.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لزيادة السيطرة على قلب الرقعة.',
              en: 'Develop your queenside knight to reinforce central control.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يفتح الأبيض الوسط للدخول في الصقلي المفتوح.',
              en: 'White opens the center into an Open Sicilian.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يكسر الأسود بيدق الوسط ليفتح عموداً نشطاً في جناح الوزير.',
              en: 'Black exchanges the wing pawn to create an open queenside file.',
            },
            quizHint: {
              ar: 'استغل فتح الوسط وبادل بيدق الجناح ببيدق خصمك المركزي.',
              en: 'Capture White’s central pawn with your wing pawn to open lines.',
            },
          },
          {
            san: 'Nxd4',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض الحصان إلى المركز.',
              en: 'White recaptures in the center.',
            },
          },
          {
            san: 'g6',
            style: 'positional',
            explanation: {
              ar: 'التنين المعجّل! يفتح الوتر الطويل فوراً دون إضاعة وقت على بيدق آخر.',
              en: 'The Accelerated Dragon! Opens the long diagonal immediately without wasting a pawn tempo.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare to fianchetto your dark-squared bishop along the long diagonal.',
            },
          },
          {
            san: 'c4',
            style: 'positional',
            explanation: {
              ar: 'ربط ماروتزي: يحكم الأبيض قبضته على المربعات الوسطية لمنع تحرر الأسود.',
              en: 'The Maróczy Bind: White clamps down on the dark central square to restrict Black.',
            },
          },
          {
            san: 'Bg7',
            style: 'positional',
            explanation: {
              ar: 'يضغط الفيل فوراً على حصان الوسط ويفرض احترام الوتر الطويل.',
              en: 'The bishop exerts immediate pressure down the long diagonal against the central knight.',
            },
            quizHint: {
              ar: 'انشر فيل جناح الملك على الوتر الطويل للضغط على وسط الأبيض.',
              en: 'Place your dark-squared bishop on the long diagonal to target the center.',
            },
          },
          {
            san: 'Be3',
            style: 'solid',
            explanation: {
              ar: 'يدعم الأبيض حصانه المركزي ويكمل تطوير الفيل المظلم.',
              en: 'White reinforces the centralized knight and develops harmoniously.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'يضغط الحصان على الوسط ويحضّر للتبييت السريع.',
              en: 'Develops actively toward the center and clears the back rank for castling.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك بنشاط استعداداً للتبييت.',
              en: 'Develop your kingside knight actively toward the center to prepare castling.',
            },
          },
          {
            san: 'Nc3',
            style: 'solid',
            explanation: {
              ar: 'يكمل الأبيض تطوير الأحصنة ويؤمّن الوسط.',
              en: 'White finishes knight development and solidifies the center.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأسود ملكه مبكراً قبل بدء مناوراته المضادة.',
              en: 'Black safeguards the king early before initiating central counterplay.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير لتكتمل سلامته.',
              en: 'Castle kingside to secure your king.',
            },
          },
          {
            san: 'Be2',
            style: 'solid',
            explanation: {
              ar: 'انتشار هادئ للأبيض يمهّد للتبييت القصير واللعب الاستراتيجي.',
              en: 'Calm bishop development preparing short castling.',
            },
          },
          {
            san: 'd6',
            style: 'solid',
            explanation: {
              ar: 'يثبّت الأسود هيكله ويفتح الطريق لفيل جناح الوزير للدخول في المعركة.',
              en: 'Stabilizes the pawn structure and frees the light-squared bishop for active duty.',
            },
            quizHint: {
              ar: 'ثبّت الوسط ببيدق قصير وافتح طريق فيل جناح الوزير.',
              en: 'Steady your center with a pawn step and open a line for your queenside bishop.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-open-acc-dragon-main',
        title: {
          ar: 'التنين المعجّل — ضد الانتشار الكلاسيكي (5. Nc3)',
          en: 'Accelerated Dragon — Classical Setup (5. Nc3)',
        },
        whiteSystemLabel: {
          ar: '5. Nc3 الخط الكلاسيكي',
          en: '5. Nc3 Classical',
        },
        blackStyle: 'balanced',
        summary: {
          ar: 'انتشار سلس ومنضبط يواجه هجوم الفيل على نقطة الضعف بنجاح كامل.',
          en: 'Smooth, balanced development that cleanly neutralizes White’s active light-squared bishop.',
        },
        moves: [
          {
            san: 'Nc6',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'التنين المعجّل: تأخير دفع بيدق الوسط لتوفير وقت مهم والسيطرة الفورية على الوتر الطويل.',
              en: 'Accelerated Dragon: delays the central pawn move to save a tempo and rush the bishop fianchetto.',
            },
            explanation: {
              ar: 'انتشار طبيعي مرن ينافس الأبيض على الوسط.',
              en: 'Flexible natural development contesting the center.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير لزيادة السيطرة على قلب الرقعة.',
              en: 'Develop your queenside knight to reinforce central control.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يفتح الأبيض الوسط لتفعيل قطعه بسرعة.',
              en: 'White opens the center for fast piece play.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'مبادلة بيدقية كلاسيكية تكسب الأسود تفوقاً في الوسط.',
              en: 'Classic pawn trade granting Black a healthy central majority.',
            },
            quizHint: {
              ar: 'استغل فتح الوسط وبادل بيدق الجناح ببيدق خصمك المركزي.',
              en: 'Capture White’s central pawn with your wing pawn to open lines.',
            },
          },
          {
            san: 'Nxd4',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض الحصان إلى وسط الرقعة.',
              en: 'White recaptures centrally with the knight.',
            },
          },
          {
            san: 'g6',
            style: 'positional',
            explanation: {
              ar: 'يحضّر الأسود لفيانشيتو الفيل الأسود على الوتر الطويل.',
              en: 'Black prepares to fianchetto the dark-squared bishop.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare to fianchetto your dark-squared bishop along the long diagonal.',
            },
          },
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'يفضّل الأبيض الانتشار السريع بدلاً من ربط ماروتزي.',
              en: 'White prefers rapid piece development over the Maróczy Bind.',
            },
          },
          {
            san: 'Bg7',
            style: 'positional',
            explanation: {
              ar: 'يربط الفيل الوتر الطويل بقوة ويضغط على حصان الوسط.',
              en: 'The bishop commands the long diagonal and attacks the centralized knight.',
            },
            quizHint: {
              ar: 'انشر فيل جناح الملك على الوتر الطويل للضغط على وسط الأبيض.',
              en: 'Place your dark-squared bishop on the long diagonal to target the center.',
            },
          },
          {
            san: 'Be3',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأبيض حصانه المركزي ويستكمل بناءه الهجومي.',
              en: 'White guards the central knight and develops harmoniously.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'يهاجم الحصان بيدق الوسط ويحضر للتبييت.',
              en: 'Develops actively and puts pressure on White’s center.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك بنشاط استعداداً للتبييت.',
              en: 'Develop your kingside knight actively toward the center to prepare castling.',
            },
          },
          {
            san: 'Bc4',
            style: 'aggressive',
            explanation: {
              ar: 'يوجه الأبيض فيله نحو نقطة ضعف الأسود في جناح الملك.',
              en: 'White points the bishop actively toward Black’s kingside pawn.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يحمي الأسود ملكه فوراً ويبعد الخطر عن نقطة الضعف.',
              en: 'Black safely tucks the king away, reinforcing the kingside immediately.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير لتكتمل سلامته.',
              en: 'Castle kingside to secure your king.',
            },
          },
          {
            san: 'Bb3',
            style: 'positional',
            explanation: {
              ar: 'يسحب الأبيض فيله لتفادي ضربات تكتيكية بالحصان.',
              en: 'White tucks the bishop back to avoid tactical fork tricks.',
            },
          },
          {
            san: 'd6',
            style: 'solid',
            explanation: {
              ar: 'يكمل الأسود هيكله الصلب ويفتح للفيل الآخر للضغط على جناح الملك.',
              en: 'Completes the solid pawn shell and opens the diagonal for the light-squared bishop.',
            },
            quizHint: {
              ar: 'ثبّت الوسط ببيدق قصير وافتح طريق فيل جناح الوزير.',
              en: 'Steady your center with a pawn step and open a line for your queenside bishop.',
            },
          },
        ],
      },
    ],
  });

export const SICILIAN_ALAPIN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'sicilian-alapin',
  eco: 'B22',
  title: {
    ar: 'تفريعة ألابين (2. c3)',
    en: 'Alapin Sicilian (2. c3)',
  },
  subtitle: {
    ar: '1. e4 c5 2. c3 — ردود مباشرة لكسر مركز الأبيض',
    en: '1. e4 c5 2. c3 — Direct Black Equalizers',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة ألابين بالأسود!',
      en: 'Welcome to fighting the Alapin Sicilian as Black!',
    },
    coreIdea: {
      ar: 'بما أن الأبيض يريد احتلال الوسط بالبيادق، نضربه فوراً بالحصان أو بالبيدق المركزي لنعادل الموقف ونشغل قطعنا قبل اكتمال خطته.',
      en: 'Since White wants a big pawn center, Black hits back immediately with knight pressure or a central pawn break to neutralize it cleanly.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط ويفتح طريقاً للقطع.',
        en: 'White claims the center and opens development lines.',
      },
    },
    {
      san: 'c5',
      style: 'aggressive',
      explanation: {
        ar: 'الدفاع الصقلي لكسر التماثل وخلق لعب ديناميكي.',
        en: 'The Sicilian Defense for dynamic, asymmetrical counterplay.',
      },
      quizHint: {
        ar: 'ادفع بيدق الجناح لتدخل الدفاع الصقلي وتقاتل على الوسط.',
        en: 'Push your queenside wing pawn to enter the Sicilian Defense.',
      },
    },
    {
      san: 'c3',
      style: 'positional',
      explanation: {
        ar: 'تفريعة ألابين: يحضّر الأبيض لبناء ثنائي بيدقي قوي في الوسط.',
        en: 'The Alapin: White prepares a broad pawn center with the queen pawn.',
      },
    },
  ],
  lines: [
    {
      lineId: 'sicilian-alapin-nf6-main',
      title: {
        ar: 'الرد النشط بالحصان — الخط الرئيسي (2... Nf6)',
        en: 'Active Knight Reply — Mainline (2... Nf6)',
      },
      whiteSystemLabel: {
        ar: '2... Nf6 مع 4. d4',
        en: '2... Nf6 & 4. d4',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'إرغام بيدق الوسط على التقدم ثم الضغط عليه وتفكيك هيكل الأبيض.',
        en: 'Provoke White’s central pawn forward, then systematically undermine its base.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'رد نشط بالحصان: يجبر الأبيض على تحديد شكل وسطه فوراً ويهيئ لتفكيكه.',
            en: 'Active knight attack: forces White to commit the center immediately before dismantling it.',
          },
          explanation: {
            ar: 'يهاجم الأسود بيدق الوسط مباشرة قبل أن يبني الأبيض جداراً بيدقياً.',
            en: 'Attacks the central pawn directly before White establishes a pawn duo.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك مع تهديد فوري لبيدق الخصم المركزي.',
            en: 'Develop your kingside knight and hit White’s center right away.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يدفع الأبيض بيدقه للأمام لطرد الحصان وكسب مساحة.',
            en: 'White advances to chase the knight and gain space.',
          },
        },
        {
          san: 'Nd5',
          style: 'positional',
          explanation: {
            ar: 'يتمركز الحصان بنشاط في قلب الرقعة مراقباً عدة مربعات حيوية.',
            en: 'The knight leaps cleanly into an active central outpost.',
          },
          quizHint: {
            ar: 'اقفز بالحصان المهدد إلى مربع مركزي نشط بدلاً من التراجع السلبي.',
            en: 'Step your attacked knight forward into an active central square.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يبني الأبيض مركزه كما خطط بتفريعة ألابين.',
            en: 'White erects the planned broad pawn center.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يبدأ الأسود تفكيك المركز الأبيض وفتح طريق للقطع.',
            en: 'Black begins chipping away at White’s central pawn chain.',
          },
          quizHint: {
            ar: 'كسر هيكل الوسط بمبادلة بيدقك المتقدم ببيدق الخصم.',
            en: 'Break down the center by capturing with your wing pawn.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يتطور الأبيض ويزيد الضغط على البيدق الوسطي.',
            en: 'White develops naturally and prepares to recapture actively.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يزيد الأسود الضغط على بيدق الوسط المتقدم وينشر حصانه الثاني.',
            en: 'Develops the second knight while piling pressure onto the advanced pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لزيادة الضغط على بيدق الخصم المتقدم.',
            en: 'Develop your queenside knight to pressure the advanced central pawn.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق تاركاً لنفسه مركزاً يسهل استهدافه.',
            en: 'White recaptures to keep a classic pawn duo that Black will target.',
          },
        },
        {
          san: 'd6',
          style: 'tactical',
          explanation: {
            ar: 'يضرب الأسود رأس السلسلة البيدقية فوراً ويفتح لفيل جناح الوزير.',
            en: 'Strikes directly at the head of White’s pawn chain and frees the light-squared bishop.',
          },
          quizHint: {
            ar: 'هاجم بيدق الخصم المتقدم بخطوة بيدقية وسطية تفتح لفيلك.',
            en: 'Challenge White’s advanced pawn while freeing your bishop.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يهاجم الأبيض الحصان المركزي بتوقيت سريع.',
            en: 'White develops actively, attacking the central knight.',
          },
        },
        {
          san: 'Nb6',
          style: 'positional',
          explanation: {
            ar: 'يهرب الحصان ويضغط في الوقت نفسه على الفيل الأبيض النشيط.',
            en: 'Steps safely away while questioning the active bishop.',
          },
          quizHint: {
            ar: 'تراجع بالحصان المهدد إلى مربع يهاجم فيه فيل الخصم بالمقابل.',
            en: 'Retreat the attacked knight to a square that targets White’s bishop.',
          },
        },
        {
          san: 'Bb5',
          style: 'tactical',
          explanation: {
            ar: 'يربط الأبيض الحصان للضغط على وسط الأسود.',
            en: 'White pins the knight to keep central tension alive.',
          },
        },
        {
          san: 'dxe5',
          style: 'tactical',
          explanation: {
            ar: 'يلغي الأسود التفوق المساحي تماماً ويدخل في موقف نشط ومتوازن.',
            en: 'Eliminates White’s space advantage and secures lively, equal piece play.',
          },
          quizHint: {
            ar: 'أزل البيدق المتقدم للخصم بمبادلة نظيفة في قلب الوسط.',
            en: 'Remove White’s advanced pawn with a clean central exchange.',
          },
        },
      ],
    },
    {
      lineId: 'sicilian-alapin-nf6-bc4',
      title: {
        ar: 'الرد النشط بالحصان — ضد الضغط المبكر (6. Bc4)',
        en: 'Active Knight Reply — vs. Early Bishop Pressure (6. Bc4)',
      },
      whiteSystemLabel: {
        ar: '6. Bc4 السريعة',
        en: '6. Bc4 Early Attack',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'استغلال استعجال الأبيض بالتراجع الهادئ ثم الضربة المركزية المضادة.',
        en: 'Punish White’s hurried bishop sortie with a crisp retreat and central counter-strike.',
      },
      moves: [
        {
          san: 'Nf6',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'رد نشط بالحصان: يجبر الأبيض على تحديد شكل وسطه فوراً ويهيئ لتفكيكه.',
            en: 'Active knight attack: forces White to commit the center immediately before dismantling it.',
          },
          explanation: {
            ar: 'يتحدى بيدق الوسط فوراً ليكسب المبادرة.',
            en: 'Challenges White’s center right away to seize initiative.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك مع تهديد فوري لبيدق الخصم المركزي.',
            en: 'Develop your kingside knight and hit White’s center right away.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'يدفع الأبيض البيدق للأمام لكسب المساحة.',
            en: 'White advances for space against the knight.',
          },
        },
        {
          san: 'Nd5',
          style: 'positional',
          explanation: {
            ar: 'انتقال قوي للحصان إلى وسط الرقعة.',
            en: 'Places the knight actively in the center.',
          },
          quizHint: {
            ar: 'اقفز بالحصان المهدد إلى مربع مركزي نشط بدلاً من التراجع السلبي.',
            en: 'Step your attacked knight forward into an active central square.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يركز الأبيض على الانتشار السريع.',
            en: 'White emphasizes speedy piece development.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يطور الأسود حصانه الثاني ضاغطاً على الوسط.',
            en: 'Develops naturally while eyeing the advanced pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لزيادة الضغط على المربعات الوسطية.',
            en: 'Develop your queenside knight to increase central pressure.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض سيطرته الوسطية بالبيدق.',
            en: 'White pushes in the center to support the advanced pawn.',
          },
        },
        {
          san: 'cxd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط للضغط على هيكل الأبيض.',
            en: 'Opens central lines to test White’s setup.',
          },
          quizHint: {
            ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر هيكل الأبيض.',
            en: 'Capture White’s central pawn to dismantle the pawn chain.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          explanation: {
            ar: 'يتجاهل الأبيض استرداد البيدق مؤقتاً ليطارد الحصان.',
            en: 'White delays recapturing to kick the centralized knight.',
          },
        },
        {
          san: 'Nb6',
          style: 'positional',
          explanation: {
            ar: 'يبتعد الحصان مهدداً الفيل بوقت إضافي.',
            en: 'Evades the attack while forcing the bishop to spend another tempo.',
          },
          quizHint: {
            ar: 'اسحب الحصان المهدد نحو مربع يضايق فيل الخصم بالمقابل.',
            en: 'Move the attacked knight to a square that hits White’s bishop.',
          },
        },
        {
          san: 'Bb3',
          style: 'positional',
          explanation: {
            ar: 'يتراجع الفيل حفاظاً على الوتر الهجومي.',
            en: 'The bishop pulls back to preserve diagonal pressure.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة وسطية ممتازة تحرر الفيل الفاتح وتكسر توتر الأبيض.',
            en: 'An energetic central break that frees the light-squared bishop immediately.',
          },
          quizHint: {
            ar: 'وجّه ضربة بيدقية جريئة في الوسط لتحرير فيلك المظلم.',
            en: 'Strike boldly in the center to open lines for your bishop.',
          },
        },
        {
          san: 'exd6',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأبيض بالمرور لإبقاء الخطوط مفتوحة.',
            en: 'White captures en passant to keep central play sharp.',
          },
        },
        {
          san: 'Qxd6',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بنشاط ويبقي وضعه متماسكاً ومريحاً.',
            en: 'Recaptures actively with the queen, enjoying easy development and equality.',
          },
          quizHint: {
            ar: 'استعد البيدق بالوزير للبقاء نشطاً والحفاظ على هيكل نظيف.',
            en: 'Recapture actively with your queen to keep a clean pawn structure.',
          },
        },
      ],
    },
    {
      lineId: 'sicilian-alapin-d5-be2',
      title: {
        ar: 'الضربة المركزية (2... d5) — النظام الهادئ (6. Be2)',
        en: 'Central Counter (2... d5) — Solid System (6. Be2)',
      },
      whiteSystemLabel: {
        ar: '2... d5 الكلاسيكية',
        en: '2... d5 Classical',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'تعديل الهيكل سريعاً عبر بيدق الوسط مع انتشار متناغم وتبييت مبكر.',
        en: 'Challenge White’s center on move two and smoothly equalize with harmonious piece play.',
      },
      moves: [
        {
          san: 'd5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'ضربة وسطية مباشرة: تفرض على الأبيض التعامل مع التوتر مبكراً وتسهّل انتشار الأسود.',
            en: 'Direct central strike: forces immediate clarification and offers smooth, easy development.',
          },
          explanation: {
            ar: 'تحدٍ مباشر لبيدق الوسط يمنع الأبيض من بناء مركز مثالي.',
            en: 'Direct challenge stopping White from building a free pawn center.',
          },
          quizHint: {
            ar: 'اضرب وسط خصمك مباشرة بدفعة بيدقية مركزية شجاعة.',
            en: 'Strike directly at White’s center with a bold pawn advance.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأبيض البيدق لفتح الوسط أمام وزيره وقطعه.',
            en: 'White exchanges to clarify the center quickly.',
          },
        },
        {
          san: 'Qxd5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بالوزير مستفيداً من أن حصان الأبيض محجوب بالبيدق.',
            en: 'Recaptures cleanly with the queen, since White cannot kick it with the knight.',
          },
          quizHint: {
            ar: 'استعد البيدق بالوزير مستفيداً من غياب تهديد الحصان المبكر.',
            en: 'Recapture with your queen while White’s knight lacks a tempo-gaining square.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يدفع الأبيض بيدقه الوسطي لينافس الوزير ويفتح لفيله.',
            en: 'White pushes in the center and opens lines for the dark-squared bishop.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يضغط على الوسط ويمهد للتبييت.',
            en: 'Fast development adding central control and clearing the kingside.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأبيض حصانه مدعماً الوسط ومحضراً للتبييت.',
            en: 'White develops the knight supporting central squares.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'بناء صلب ومرن: يغلق أي تهديدات ويمهّد لتطوير سريع وتبييت آمن.',
            en: 'Solid setup: keeps the position rock-steady and prepares smooth kingside castling.',
          },
          explanation: {
            ar: 'يمهد لتطوير الفيل الأسود والتبييت بهدوء تام.',
            en: 'Prepares development of the dark-squared bishop and calm castling.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير تمهيداً لتطوير فيل جناح الملك.',
            en: 'Support your center with a quiet pawn step to free your kingside bishop.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يتابع الأبيض الانتشار الهادئ استعداداً للتبييت القصير.',
            en: 'White develops solidly preparing short castling.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود تطوير الجناح ليكون جاهزاً لتأمين الملك.',
            en: 'Completes kingside development cleanly.',
          },
          quizHint: {
            ar: 'انشر فيل جناح الملك تمهيداً للتبييت الآمن.',
            en: 'Develop your kingside bishop calmly to ready castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض ليؤمّن ملكه ويدخل منتصف المباراة.',
            en: 'White secures the king before opening queenside play.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه متساوياً في الانتشار.',
            en: 'Black castles safely matching White’s development pace.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل عمليات الوسط.',
            en: 'Castle kingside to complete king safety.',
          },
        },
        {
          san: 'c4',
          style: 'aggressive',
          explanation: {
            ar: 'يطلب الأبيض الوزير ليكسب مساحة لكنه يخلق بيدقاً معزولاً محتملاً.',
            en: 'White gains tempo chasing the queen while risking an isolated pawn.',
          },
        },
        {
          san: 'Qd6',
          style: 'positional',
          explanation: {
            ar: 'يتراجع الوزير إلى مربع مريح يراقب الوسط وجناح الملك.',
            en: 'The queen tucks safely onto a flexible square eyeing both flanks.',
          },
          quizHint: {
            ar: 'اسحب وزيرك المهدد إلى مربع آمن يواصل مراقبة الوسط.',
            en: 'Retreat your attacked queen to a safe square controlling the center.',
          },
        },
      ],
    },
    {
      lineId: 'sicilian-alapin-d5-bg4',
      title: {
        ar: 'الضربة المركزية (2... d5) — الربط النشط بالـفيل',
        en: 'Central Counter (2... d5) — Active Bishop Pin',
      },
      whiteSystemLabel: {
        ar: '6. Be2 ضد الربط',
        en: '6. Be2 vs. Pin',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'إخراج فيل جناح الوزير مبكراً قبل إغلاق البيدق للحصول على قطع نشطة للغاية.',
        en: 'Activate the light-squared bishop outside the pawn chain before sealing the structure.',
      },
      moves: [
        {
          san: 'd5',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'ضربة وسطية مباشرة: تفرض على الأبيض التعامل مع التوتر مبكراً وتسهّل انتشار الأسود.',
            en: 'Direct central strike: forces immediate clarification and offers smooth, easy development.',
          },
          explanation: {
            ar: 'يتحدى الأسود مركز الأبيض مبكراً لكسب المساواة السريعة.',
            en: 'Challenges White’s center early for clean equality.',
          },
          quizHint: {
            ar: 'اضرب وسط خصمك مباشرة بدفعة بيدقية مركزية شجاعة.',
            en: 'Strike directly at White’s center with a bold pawn advance.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأبيض لإزالة التوتر المركزي.',
            en: 'White resolves the central pawn tension.',
          },
        },
        {
          san: 'Qxd5',
          style: 'balanced',
          explanation: {
            ar: 'استعادة نظيفة بالوزير مع انتشار حر.',
            en: 'Clean recapture keeping pieces active.',
          },
          quizHint: {
            ar: 'استعد البيدق بالوزير مستفيداً من غياب تهديد الحصان المبكر.',
            en: 'Recapture with your queen while White’s knight lacks a tempo-gaining square.',
          },
        },
        {
          san: 'd4',
          style: 'balanced',
          explanation: {
            ar: 'يبني الأبيض وجوده المركزي المعتاد.',
            en: 'White stakes a claim in the center.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع ونشط للحصان.',
            en: 'Rapid, active knight development.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو قلب الرقعة.',
            en: 'Develop your kingside knight actively toward the center.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يحرس الأبيض الوسط ويمهّد للتبييت.',
            en: 'White guards central squares and prepares castling.',
          },
        },
        {
          san: 'Bg4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'انتشار نشط للفيل: يخرج الفيل الفاتح خارج سلسلة البيادق للضغط الفوري على الحصان.',
            en: 'Active bishop pin: brings the light-squared bishop outside the chain immediately.',
          },
          explanation: {
            ar: 'يخرج الفيل بنشاط ويربط الحصان الأبيض لتقليل ضغطه على الوسط.',
            en: 'Brings the bishop out actively, pinning the knight to ease central pressure.',
          },
          quizHint: {
            ar: 'أخرج فيل جناح الوزير مبكراً لربط حصان الخصم وإضعاف سيطرته.',
            en: 'Develop your light-squared bishop actively to pin White’s knight.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'يفك الأبيض الربط بهدوء ويحضر للتبييت القصير.',
            en: 'White calmly breaks the pin and prepares castling.',
          },
        },
        {
          san: 'e6',
          style: 'solid',
          explanation: {
            ar: 'يغلق الأسود الوتر ويجهز لتطوير الفيل الثاني بعد أن ضمن نشاط الأول.',
            en: 'Closes the structure safely now that the light-squared bishop is already active.',
          },
          quizHint: {
            ar: 'حصّن وسطك ببيدق قصير بعد أن ضمنت نشاط فيل جناح الوزير.',
            en: 'Solidify your center with a pawn move now that your light-squared bishop is free.',
          },
        },
        {
          san: 'h3',
          style: 'positional',
          explanation: {
            ar: 'يسأل الأبيض الفيل عن نيته في الجناح.',
            en: 'White questions the bishop immediately.',
          },
        },
        {
          san: 'Bh5',
          style: 'positional',
          explanation: {
            ar: 'يحتفظ الفيل بضغطه المزعج على الحصان والوسط.',
            en: 'Preserves the pin and keeps steady pressure on the center.',
          },
          quizHint: {
            ar: 'تراجع بالفيل خطوة واحدة للحفاظ على ربط الحصان والوتر النشط.',
            en: 'Step your bishop back slightly while keeping the pin intact.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأبيض تأمين ملكه.',
            en: 'White tucks the king safely away.',
          },
        },
        {
          san: 'Nc6',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأسود تطوير الأحصنة ويضغط على بيدق وسط الأبيض.',
            en: 'Completes knight development while eyeing White’s central pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لزيادة الضغط على وسط الخصم.',
            en: 'Develop your queenside knight to pressure the center.',
          },
        },
      ],
    },
  ],
});

export const SICILIAN_MOSCOW_ROSSOLIMO_COURSE: OpeningCourse =
  buildOpeningCourse({
    id: 'sicilian-moscow-rossolimo',
    eco: 'B30 / B52',
    title: {
      ar: 'موسكو وروسوليمو (3. Bb5)',
      en: 'Moscow & Rossolimo (3. Bb5)',
    },
    subtitle: {
      ar: '1. e4 c5 2. Nf3 — مواجهة ربط الفيل المبكر بالأسود',
      en: '1. e4 c5 2. Nf3 — Handling Early Bishop Pins',
    },
    userColor: 'black',
    coachWelcome: {
      greeting: {
        ar: 'أهلاً بك في مواجهة موسكو وروسوليمو بالأسود!',
        en: 'Welcome to meeting the Moscow & Rossolimo setups!',
      },
      coreIdea: {
        ar: 'عندما يتجنب الأبيض الصقلي المفتوح بربط الفيل المبكر، نحافظ على سلامة بيادقنا ونكافئ أنفسنا بزوج الفيلة أو بوسط مرن ومريح.',
        en: 'When White sidesteps the Open Sicilian with an early bishop check or pin, keep your structure clean and claim either the bishop pair or smooth central counterplay.',
      },
    },
    trunkMoves: [
      {
        san: 'e4',
        style: 'balanced',
        explanation: {
          ar: 'يحتل الأبيض الوسط ويفتح الطريق لانتشار القطع.',
          en: 'White grabs central space and opens lines.',
        },
      },
      {
        san: 'c5',
        style: 'aggressive',
        explanation: {
          ar: 'الدفاع الصقلي لكسر تماثل الوسط.',
          en: 'The Sicilian Defense for dynamic, imbalanced play.',
        },
        quizHint: {
          ar: 'ادفع بيدق الجناح لتدخل الدفاع الصقلي وتقاتل على الوسط.',
          en: 'Push your queenside wing pawn to enter the Sicilian Defense.',
        },
      },
      {
        san: 'Nf3',
        style: 'balanced',
        explanation: {
          ar: 'انتشار طبيعي يمهد لخيارات متعددة بما فيها ربط الفيل المبكر.',
          en: 'Natural development opening multiple paths, including early bishop pins.',
        },
      },
    ],
    lines: [
      {
        lineId: 'sicilian-moscow-bd7',
        title: {
          ar: 'تفريعة موسكو — كسر الكش بالفيل (3... Bd7)',
          en: 'Moscow Variation — Bishop Block (3... Bd7)',
        },
        whiteSystemLabel: {
          ar: '3. Bb5+ موسكو',
          en: '3. Bb5+ Moscow',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'مبادلة الفيلة بسرعة والحصول على موقف مريح ينتهي بكسر مركزي محرّر.',
          en: 'Offer a calm bishop trade and equalize smoothly with a timely central break.',
        },
        moves: [
          {
            san: 'd6',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'تفريعة موسكو: تعترض الكش بمرونة وتفتح الطريق لتبادل الفيلة أو انتشار سريع.',
              en: 'Moscow setup: meets White’s check flexibly with easy development and solid structure.',
            },
            explanation: {
              ar: 'يحرس الوسط ويفتح للفيل الفاتح مما يفسح المجال لمواجهة الكش.',
              en: 'Covers key central squares and frees the light-squared bishop.',
            },
            quizHint: {
              ar: 'ادفع البيدق الوسطي خطوة واحدة لفتح طريق الفيل وتأمين الوسط.',
              en: 'Push your central pawn one square to steady the center and free your bishop.',
            },
          },
          {
            san: 'Bb5+',
            style: 'positional',
            explanation: {
              ar: 'تفريعة موسكو: كش مبكر يسعى لتبادل هادئ أو تعطيل تناسق الأسود.',
              en: 'The Moscow Variation: an early check aiming for calm positional play.',
            },
          },
          {
            san: 'Bd7',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'صدّ صلب بالفيل: يجبر الأبيض على التبديل أو خسارة وقت ويتجنب إضعاف البيادق.',
              en: 'Solid bishop block: forces a decision immediately without creating pawn weaknesses.',
            },
            explanation: {
              ar: 'أبسط وأصلب رد يطالب الأبيض بتوضيح نواياه فوراً.',
              en: 'The simplest solid answer, immediately challenging the checking bishop.',
            },
            quizHint: {
              ar: 'اعترض الكش بتطوير فيل جناح الوزير مع طلب المبادلة.',
              en: 'Block the check by developing your light-squared bishop actively.',
            },
          },
          {
            san: 'Bxd7+',
            style: 'solid',
            explanation: {
              ar: 'يتنازل الأبيض عن فيله الفاتح مفضلاً البنية الهادئة.',
              en: 'White trades off the light-squared bishop for a quiet structure.',
            },
          },
          {
            san: 'Qxd7',
            style: 'balanced',
            explanation: {
              ar: 'استعادة نظيفة تحافظ على مرونة الحصان للقفز إلى موقعه الأمثل.',
              en: 'Recaptures cleanly with the queen, keeping the queenside knight square free.',
            },
            quizHint: {
              ar: 'استعد الفيل بالوزير لتبقي مربع تطوير الحصان متاحاً.',
              en: 'Recapture with your queen so your knight retains its natural developing square.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يبيّت الأبيض ليحضر لبناء بيدقي في الوسط.',
              en: 'White castles early to prepare a central pawn duo.',
            },
          },
          {
            san: 'Nc6',
            style: 'balanced',
            explanation: {
              ar: 'يطور الأسود حصانه الأفضل ويسيطر على الوسط.',
              en: 'Develops the queenside knight actively into the center fight.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير للسيطرة على المربعات الوسطية.',
              en: 'Develop your queenside knight to contest the center.',
            },
          },
          {
            san: 'c3',
            style: 'positional',
            explanation: {
              ar: 'يدعم الأبيض التقدم المرتقب بالبيدق الوسطي.',
              en: 'White prepares to build a classic central pawn duo.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'يهاجم الحصان بيدق الوسط ويُتمّ انتشار الخيول.',
              en: 'Completes knight development while putting pressure on White’s center.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
              en: 'Develop your kingside knight and pressure White’s center.',
            },
          },
          {
            san: 'd4',
            style: 'balanced',
            explanation: {
              ar: 'يحقق الأبيض هدفه بتشكيل الوسط القوي.',
              en: 'White completes the central pawn duo.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يفتح الأسود الوسط فوراً قبل تثبيت المركز الأبيض.',
              en: 'Opens central tension immediately before White consolidates.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر التوتر.',
              en: 'Trade your wing pawn for White’s central pawn to open lines.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يعيد الأبيض بالبيدق محافظاً على زوج البيادق الوسطي.',
              en: 'White recaptures with the pawn to keep a broad center.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'ضربة وسطية نموذجية تحرّر وضع الأسود تماماً وتضغط على بيدق الأبيض.',
              en: 'A thematic central strike that fully equalizes and disrupts White’s coordination.',
            },
            quizHint: {
              ar: 'هاجم وسط الأبيض بدفعة بيدقية شجاعة تكافئ الموقف فوراً.',
              en: 'Strike back in the center to dismantle White’s pawn duo.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-moscow-nd7',
        title: {
          ar: 'تفريعة موسكو — صدّ الحصان المرن (3... Nd7)',
          en: 'Moscow Variation — Flexible Knight Block (3... Nd7)',
        },
        whiteSystemLabel: {
          ar: '3. Bb5+ موسكو',
          en: '3. Bb5+ Moscow',
        },
        blackStyle: 'flexible',
        summary: {
          ar: 'الاحتفاظ بكامل القطع وبناء هجوم مضاد في الوسط مع مضايقة وزير الأبيض.',
          en: 'Keep extra tension on the board, gain tempo on White’s queen, and grab central space.',
        },
        moves: [
          {
            san: 'd6',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'تفريعة موسكو: تعترض الكش بمرونة وتفتح الطريق لتبادل الفيلة أو انتشار سريع.',
              en: 'Moscow setup: meets White’s check flexibly with easy development and solid structure.',
            },
            explanation: {
              ar: 'تأسيس مرن يفسح المجال لصدّ الكش بطرق متعددة.',
              en: 'Flexible setup opening multiple smooth ways to meet the check.',
            },
            quizHint: {
              ar: 'ادفع البيدق الوسطي خطوة واحدة لفتح طريق الفيل وتأمين الوسط.',
              en: 'Push your central pawn one square to steady the center and free your bishop.',
            },
          },
          {
            san: 'Bb5+',
            style: 'positional',
            explanation: {
              ar: 'يواصل الأبيض فكرة موسكو بمضايقة الانتشار.',
              en: 'White delivers the Moscow check to test Black’s piece coordination.',
            },
          },
          {
            san: 'Nd7',
            style: 'flexible',
            branchChoiceSummary: {
              ar: 'صدّ مرن بالحصان: يُبقي فيل جناح الوزير نشطاً لحماية المربعات الفاتحة وكسب الأوقات.',
              en: 'Flexible knight block: preserves the light-squared bishop for active counterplay.',
            },
            explanation: {
              ar: 'يحتفظ بالفيل الفاتح على الرقعة ويدعم المربعات الوسطية بسلاسة.',
              en: 'Keeps the light-squared bishop available and avoids premature simplifications.',
            },
            quizHint: {
              ar: 'اعترض الكش بحصان جناح الوزير لتحتفظ بمرونة فيلك الفاتح.',
              en: 'Block the check with your queenside knight to retain bishop flexibility.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يسارع الأبيض لفتح الوسط مستغلاً وجود الحصان أمام الفيل.',
              en: 'White strikes open the center while the knight shields the bishop.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يأخذ الأسود البيدق الوسطي ليحرر الموقف.',
              en: 'Black captures the central pawn to open lines.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي.',
              en: 'Exchange your wing pawn for White’s central pawn.',
            },
          },
          {
            san: 'Qxd4',
            style: 'aggressive',
            explanation: {
              ar: 'يتوسط الوزير الرقعة محاولاً استثمار تقدم الانتشار.',
              en: 'The queen recaptures actively, trying to press White’s development lead.',
            },
          },
          {
            san: 'a6',
            style: 'aggressive',
            explanation: {
              ar: 'يسأل الفيل فوراً ليفك الضغط عن الحصان ويكسب مساحة.',
              en: 'Immediately questions the bishop and loosens White’s grip.',
            },
            quizHint: {
              ar: 'اطلب الفيل المتقدم ببيدق طرف جناح الوزير لتكسب وقتاً ومساحة.',
              en: 'Kick the bishop with your edge queenside pawn to gain tempo and space.',
            },
          },
          {
            san: 'Bxd7+',
            style: 'solid',
            explanation: {
              ar: 'يكسر الأبيض الفيل قبل انسحاب الحصان.',
              en: 'White trades the bishop before retreating.',
            },
          },
          {
            san: 'Bxd7',
            style: 'balanced',
            explanation: {
              ar: 'يستعيد الأسود بالفيل حاصلاً على زوج الفيلة وموقع مريح للغاية.',
              en: 'Recaptures actively with the bishop, securing the bishop pair and clean coordination.',
            },
            quizHint: {
              ar: 'استعد بالفيل لتحتفظ بزوج الفيلة وتسرّع الانتشار.',
              en: 'Recapture with your bishop to secure the bishop pair smoothly.',
            },
          },
          {
            san: 'Nc3',
            style: 'balanced',
            explanation: {
              ar: 'يطور الأبيض حصانه مراقباً الوسط.',
              en: 'White develops the knight into central play.',
            },
          },
          {
            san: 'e5',
            style: 'aggressive',
            explanation: {
              ar: 'يطرد الوزير بوقت مجاني ويستولي على مساحة وسطية واسعة.',
              en: 'Kicks the queen with tempo and stakes a strong claim in the center.',
            },
            quizHint: {
              ar: 'اطرد وزير الخصم من وسط الرقعة بدفعة بيدقية جريئة.',
              en: 'Chase White’s centralized queen away with a bold central pawn push.',
            },
          },
          {
            san: 'Qd3',
            style: 'positional',
            explanation: {
              ar: 'ينسحب الوزير لمراقبة المربعات الوسطية والضغط على البيدق الخلفي.',
              en: 'The queen drops back to watch central lines.',
            },
          },
          {
            san: 'h6',
            style: 'solid',
            explanation: {
              ar: 'يمنع الأسود القفزات المزعجة على الجناح قبل إكمال تطوير الفيل والحصان.',
              en: 'Prevents annoying jumps into the kingside while preparing smooth piece deployment.',
            },
            quizHint: {
              ar: 'أمّن جناح ملكك بخطوة بيدقية وقائية تمنع ضغط فيل الخصم.',
              en: 'Make a prophylactic wing pawn step on the kingside to deny pinning squares.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-rossolimo-g6',
        title: {
          ar: 'تفريعة روسوليمو — الفيانشيتو المرن (3... g6)',
          en: 'Rossolimo Variation — Fianchetto Setup (3... g6)',
        },
        whiteSystemLabel: {
          ar: '3. Bb5 روسوليمو',
          en: '3. Bb5 Rossolimo',
        },
        blackStyle: 'positional',
        summary: {
          ar: 'الفيانشيتو النشط الذي يحول الضغط على الحصان إلى تفوق على الوتر الطويل وكسر مركزي سريع.',
          en: 'Use an energetic fianchetto to take control of the long diagonal and break centrally.',
        },
        moves: [
          {
            san: 'Nc6',
            style: 'balanced',
            branchChoiceSummary: {
              ar: 'تفريعة روسوليمو: انتشار طبيعي بالحصان يدفع الأبيض نحو خيارات موضعية دقيقة.',
              en: 'Rossolimo setup: natural knight development inviting rich positional play.',
            },
            explanation: {
              ar: 'يطوّر الحصان ويسيطر على الوسط قبل ظهور الفيل الأبيض.',
              en: 'Develops the knight actively contesting central squares.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير للسيطرة على المربعات الوسطية.',
              en: 'Develop your queenside knight to contest the center.',
            },
          },
          {
            san: 'Bb5',
            style: 'positional',
            explanation: {
              ar: 'تفريعة روسوليمو: يضغط الأبيض على الحصان مهدداً بتشويه بيادق جناح الوزير.',
              en: 'The Rossolimo: White pressures the knight threatening doubled pawns.',
            },
          },
          {
            san: 'g6',
            style: 'positional',
            branchChoiceSummary: {
              ar: 'فيانشيتو نشط: يسيطر على الوتر الطويل ويهيئ لانتشار سلس وضربة مركزية.',
              en: 'Active fianchetto: takes over the long dark diagonal and prepares smooth central play.',
            },
            explanation: {
              ar: 'أحد أنشط الردود: يفتح الوتر الطويل ويجعل تشويه البيادق غير مقلق.',
              en: 'One of the liveliest replies, targeting the long diagonal regardless of trades.',
            },
            quizHint: {
              ar: 'افتح الوتر الطويل لتطوير فيل جناح الملك بأسلوب الفيانشيتو.',
              en: 'Prepare a dark-squared bishop fianchetto along the long diagonal.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يبيّت الأبيض مبكراً تمهيداً لبناء الوسط بالرخ والبيدق.',
              en: 'White castles early to prepare central rook and pawn play.',
            },
          },
          {
            san: 'Bg7',
            style: 'positional',
            explanation: {
              ar: 'يفرض الفيل سيطرته القوية على وسط الرقعة.',
              en: 'Places the bishop on a dominating diagonal eyeing the center.',
            },
            quizHint: {
              ar: 'ضع فيل جناح الملك على الوتر الطويل ليزيد ضغطك المركزي.',
              en: 'Fianchetto your dark-squared bishop onto the long diagonal.',
            },
          },
          {
            san: 'Re1',
            style: 'positional',
            explanation: {
              ar: 'يحمي الأبيض بيدق الوسط ويُعدّ لمحاولة التمدد.',
              en: 'White overprotects the center and frees pieces to expand.',
            },
          },
          {
            san: 'Nf6',
            style: 'balanced',
            explanation: {
              ar: 'انتشار مرن وهادئ يقترب من تأمين الملك.',
              en: 'Smooth development readying short castling.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الملك بنشاط استعداداً للتبييت.',
              en: 'Develop your kingside knight actively toward castling.',
            },
          },
          {
            san: 'c3',
            style: 'positional',
            explanation: {
              ar: 'يخطط الأبيض للسيطرة على الوسط بزوج من البيادق.',
              en: 'White prepares to build a broad pawn center.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأسود ملكه تماماً قبل مواجهة الوسط.',
              en: 'Black completes king safety before central clashes.',
            },
            quizHint: {
              ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك.',
              en: 'Castle short to safeguard your king.',
            },
          },
          {
            san: 'd4',
            style: 'aggressive',
            explanation: {
              ar: 'يندفع الأبيض للسيطرة على قلب الرقعة.',
              en: 'White expands boldly in the center.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'مبادلة توقيتية تفتح المجال للضربة المضادة.',
              en: 'Resolves pawn tension to set up an active break.',
            },
            quizHint: {
              ar: 'بادل بيدق الجناح ببيدق خصمك المركزي لكسر الجدار.',
              en: 'Capture White’s central pawn to dismantle the duo.',
            },
          },
          {
            san: 'cxd4',
            style: 'balanced',
            explanation: {
              ar: 'يحافظ الأبيض على زوج البيادق لكنه يكشف نقاط استهداف.',
              en: 'White recaptures with the pawn keeping a big center.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'كسر مركزي مثالي يعادل الموقف ويحرر كل قطع الأسود.',
              en: 'Model central counter-strike granting Black full equality and dynamic pieces.',
            },
            quizHint: {
              ar: 'هاجم وسط الأبيض بدفعة بيدقية شجاعة تكسر سيطرته.',
              en: 'Strike back in the center with a thematic pawn break.',
            },
          },
        ],
      },
      {
        lineId: 'sicilian-rossolimo-e6',
        title: {
          ar: 'تفريعة روسوليمو — البناء الصلب (3... e6)',
          en: 'Rossolimo Variation — Solid Setup (3... e6)',
        },
        whiteSystemLabel: {
          ar: '3. Bb5 روسوليمو',
          en: '3. Bb5 Rossolimo',
        },
        blackStyle: 'solid',
        summary: {
          ar: 'حماية الحصان بالحصان الثاني لتفادي البيادق المضاعفة ثم تحرير الوسط.',
          en: 'Protect the knight smoothly to avoid doubled pawns, kick the bishop, and strike centrally.',
        },
        moves: [
          {
            san: 'Nc6',
            style: 'balanced',
            branchChoiceSummary: {
              ar: 'تفريعة روسوليمو: انتشار طبيعي بالحصان يدفع الأبيض نحو خيارات موضعية دقيقة.',
              en: 'Rossolimo setup: natural knight development inviting rich positional play.',
            },
            explanation: {
              ar: 'يطور الحصان نحو الوسط بمرونة.',
              en: 'Natural development contesting the center.',
            },
            quizHint: {
              ar: 'طوّر حصان جناح الوزير للسيطرة على المربعات الوسطية.',
              en: 'Develop your queenside knight to contest the center.',
            },
          },
          {
            san: 'Bb5',
            style: 'positional',
            explanation: {
              ar: 'يضغط الأبيض على الحصان مبكراً.',
              en: 'White puts early pressure on Black’s knight.',
            },
          },
          {
            san: 'e6',
            style: 'solid',
            branchChoiceSummary: {
              ar: 'بناء صلب ومباشر: يمهد لتطوير الحصان الآخر وحماية الهيكل من أي تشويه.',
              en: 'Solid central shell: sets up harmonious knight protection and a clean pawn structure.',
            },
            explanation: {
              ar: 'يمهد لحماية الحصان ويضبط المربعات الوسطية الفاتحة.',
              en: 'Prepares flexible knight support while keeping central control.',
            },
            quizHint: {
              ar: 'حصّن وسطك بخطوة بيدقية صلبة تمهّد لتطوير الحصان الثاني.',
              en: 'Reinforce your center with a solid pawn move to support your pieces.',
            },
          },
          {
            san: 'O-O',
            style: 'solid',
            explanation: {
              ar: 'يؤمّن الأبيض ملكه بسرعة.',
              en: 'White completes kingside castling swiftly.',
            },
          },
          {
            san: 'Nge7',
            style: 'solid',
            explanation: {
              ar: 'يحمي الحصان الأول ليحافظ على سلامة البيادق عند التبديل.',
              en: 'Defends the pinned knight cleanly so pawns stay uncompromised.',
            },
            quizHint: {
              ar: 'طوّر الحصان الثاني لحماية الحصان المربوط وتجنب إضعاف البيادق.',
              en: 'Develop your kingside knight to back up the queenside knight.',
            },
          },
          {
            san: 'c3',
            style: 'positional',
            explanation: {
              ar: 'يبحث الأبيض عن سيطرة وسطية ويوفر مخرجاً لفيله.',
              en: 'White eyes a broad center while opening a retreat for the bishop.',
            },
          },
          {
            san: 'a6',
            style: 'aggressive',
            explanation: {
              ar: 'يسأل الفيل فوراً ويكسب مساحة ممتازة على جناح الوزير.',
              en: 'Questions the bishop immediately and earns space on the queenside.',
            },
            quizHint: {
              ar: 'اطرد فيل الخصم المتقدم ببيدق طرف جناح الوزير لكسب مساحة.',
              en: 'Kick White’s advanced bishop with your wing pawn to gain space.',
            },
          },
          {
            san: 'Ba4',
            style: 'positional',
            explanation: {
              ar: 'يحفظ الأبيض الفيل ليبقى الضغط قائماً على الجناح.',
              en: 'The bishop drops back to keep diagonal influence.',
            },
          },
          {
            san: 'b5',
            style: 'aggressive',
            explanation: {
              ar: 'مطاردة نشطة للفيل تكسب مساحة كبيرة وتجهّز لتطوير فيل جناح الوزير.',
              en: 'Expands forcefully on the queenside while driving the bishop away.',
            },
            quizHint: {
              ar: 'واصل مطاردة الفيل المتراجع بدفعة بيدقية تكسب لك مساحة.',
              en: 'Keep gaining queenside space by pushing another pawn against the bishop.',
            },
          },
          {
            san: 'Bc2',
            style: 'solid',
            explanation: {
              ar: 'يتراجع الفيل إلى وتر آمن يراقب جناح الملك.',
              en: 'White tucks the bishop back onto a safe central diagonal.',
            },
          },
          {
            san: 'd5',
            style: 'aggressive',
            explanation: {
              ar: 'كسر مركزي مثالي التوقيت يستثمر مساحة الأسود.',
              en: 'Well-timed central break seizing initiative after pushing White back.',
            },
            quizHint: {
              ar: 'اضرب في قلب الوسط ببيدقك الآن بعد أن دفعت فيل الخصم للخلف.',
              en: 'Break directly in the center while White’s bishop is pushed back.',
            },
          },
          {
            san: 'exd5',
            style: 'balanced',
            explanation: {
              ar: 'يبادل الأبيض لفتح العمود الوسطي.',
              en: 'White exchanges pawns to open central lines.',
            },
          },
          {
            san: 'Nxd5',
            style: 'positional',
            explanation: {
              ar: 'يتوسط الحصان الرقعة بنشاط تام ويمنح الأسود موقفاً سلساً وممتازاً.',
              en: 'Centralizes the knight superbly, completing an active and comfortable equalizer.',
            },
            quizHint: {
              ar: 'استعد البيدق بالحصان لتتمركز بقطعة نشطة في وسط الرقعة.',
              en: 'Recapture with your knight to centralize it actively.',
            },
          },
        ],
      },
    ],
  });

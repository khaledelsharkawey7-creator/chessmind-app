import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const PIRC_CLASSICAL_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'pirc-classical',
  eco: 'B07 / B08',
  title: {
    ar: 'بيرك — النظام الكلاسيكي (4. Nf3 Bg7)',
    en: 'Pirc Defense — Classical System (4. Nf3 Bg7)',
  },
  subtitle: {
    ar: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 — خطط بالأسود',
    en: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في دفاع بيرك الكلاسيكي بالأسود!',
      en: 'Welcome to the Classical Pirc Defense for Black!',
    },
    coreIdea: {
      ar: 'التخلي المؤقت عن وسط الرقعة لدعوة الأبيض للتقدم، ثم تقويضه بضربات ديناميكية سريعة وفيل عملاق على الوتر الطويل.',
      en: 'Invite White to build a flashy center, then calmly castle and shatter it with a towering fianchettoed bishop and timely pawn strikes.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط ببيدق الملك.',
        en: 'White stakes the first central claim.',
      },
    },
    {
      san: 'd6',
      style: 'flexible',
      explanation: {
        ar: 'دفاع بيرك: انطلاقة مرنة تترك الوسط مؤقتاً لاقتناص اللعب المضاد.',
        en: 'Pirc Defense: calm hypermodern start inviting White to overextend.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوة واحدة لتحافظ على مرونة دفاعك وتعد لفيل الجناح.',
        en: 'Make a quiet one-square queen pawn step to keep your setup super flexible.',
      },
    },
    {
      san: 'd4',
      style: 'aggressive',
      explanation: {
        ar: 'يبني الأبيض ثنائياً بيدقياً مثالياً في الوسط.',
        en: 'White builds the classic two-pawn center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'ضغط مباشر على بيدق ملك الأبيض لإبقاء التوازن.',
        en: 'Develops actively while attacking White’s king pawn.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتهاجم بيدق ملك الأبيض فوراً.',
        en: 'Develop your kingside knight to pressure White’s king pawn immediately.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يدافع الأبيض عن بيدقه بتطوير طبيعي.',
        en: 'White protects the pawn smoothly.',
      },
    },
    {
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'تمهيد للفيل المظلم على الوتر الطويل لضرب وسط الأبيض.',
        en: 'Prepares to unleash the dark-squared bishop across the long diagonal.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتعدّ مكاناً لفيلك المظلم على الوتر الطويل.',
        en: 'Nudge your kingside flank pawn one step to prepare your dark-squared bishop fianchetto.',
      },
    },
    {
      san: 'Nf3',
      style: 'solid',
      explanation: {
        ar: 'النظام الكلاسيكي: تطوير هادئ ومتزن من الأبيض.',
        en: 'Classical System: calm, principled piece development.',
      },
    },
    {
      san: 'Bg7',
      style: 'positional',
      explanation: {
        ar: 'يرسم الفيل ضغطاً فورياً على وسط الأبيض ويهيئ للتبييت.',
        en: 'Fires down the long diagonal and clears castling.',
      },
      quizHint: {
        ar: 'انشر فيلك المظلم على الوتر الطويل واستعد لتأمين الملك.',
        en: 'Place your dark-squared bishop on the long diagonal to ready castling.',
      },
    },
  ],
  lines: [
    {
      lineId: 'pirc-classical-be2',
      title: {
        ar: 'المناورة الهادئة (5. Be2 O-O 6. O-O)',
        en: 'Classical Be2 Setup (5. Be2)',
      },
      whiteSystemLabel: {
        ar: '5. Be2 الهادئ',
        en: '5. Be2 Quiet',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'أكثر الخطوط كلاسيكية: تبييت مبكر يتبعه تفجير الوسط بدفعة منظمة تحرر كل قطع الأسود.',
        en: 'Castle rapidly, wait patiently, then strike straight at White’s central pawn mass.',
      },
      moves: [
        {
          san: 'Be2',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التطوير الكلاسيكي الهادئ: يفضل الأبيض الأمان والبنية المتوازنة.',
            en: 'Calm Classical Be2 prioritizing smooth development and king safety.',
          },
          explanation: {
            ar: 'يجهز الأبيض للتبييت القصير بأمان.',
            en: 'White prepares safe kingside castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه فوراً.',
            en: 'Tucks the king away early.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل البدء بضربات الوسط المضادة.',
            en: 'Castle kingside safely before launching central counterstrikes.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تبييت مطابق من الأبيض.',
            en: 'White castles too.',
          },
        },
        {
          san: 'c6',
          style: 'flexible',
          explanation: {
            ar: 'خطة مرنة تمنع القفزات وتجهز للرد في الوسط أو التوسع بجناح الوزير.',
            en: 'Prophylactic gem blunting knight jumps while readying central or queenside expansion.',
          },
          quizHint: {
            ar: 'حرك بيدق جناح الوزير خطوة واحدة لتحدّ من قفزات قطع الأبيض وتدعم خطتك المضادة.',
            en: 'Make a quiet queenside pawn push to blunt White’s knights and support counterplay.',
          },
        },
        {
          san: 'a4',
          style: 'positional',
          explanation: {
            ar: 'يحاول الأبيض كبح توسع جناح الوزير.',
            en: 'White tries to clamp down queenside expansion.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'يجهز لدفعة وسطية متفجرة تحطم تماسك الأبيض.',
            en: 'Coordinates cleanly behind a central pawn break.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بهدوء ليدعم ضربة وسطية قريبة.',
            en: 'Develop your queenside knight modestly to prepare a central pawn break.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'يعزز الأبيض وسطه تحسباً للانفتاح.',
            en: 'White overprotects the center anticipating tension.',
          },
        },
        {
          san: 'e5',
          style: 'aggressive',
          explanation: {
            ar: 'اللحظة الحاسمة: يضرب الأسود وسط الأبيض بقوة ويحصل على لعب حر متكافئ.',
            en: 'The thematic central strike claiming equal space and active piece play.',
          },
          quizHint: {
            ar: 'اضرب الآن وسط الأبيض بدفع بيدق الملك خطوتين لتفتح لقطعك.',
            en: 'Strike back in the center right now with your king pawn.',
          },
        },
      ],
    },
    {
      lineId: 'pirc-classical-h3',
      title: {
        ar: 'مواجهة (5. h3) الوقائية',
        en: 'Vs. Prophylactic (5. h3)',
      },
      whiteSystemLabel: {
        ar: '5. h3',
        en: '5. h3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'يضيع الأبيض وقتاً لمنع التثبيت، فيستغل الأسود الفرصة لتفجير الوسط مبكراً بدقة.',
        en: 'When White spends a slow tempo stopping pins, immediately counterattack in the center.',
      },
      moves: [
        {
          san: 'h3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'نقلة وقائية بطيئة تهدف لمنع تثبيت الحصان على جناح الملك.',
            en: 'Slow prophylactic move stopping kingside bishop pins.',
          },
          explanation: {
            ar: 'يمنع الأبيض مجيء الفيل الفاتح لتثبيت الحصان.',
            en: 'White takes away the active pin square.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تبييت هادئ يعزز سرعة الأسود.',
            en: 'Smooth castling keeps tempo ahead.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن قبل الشروع في كسر الوسط.',
            en: 'Castle kingside swiftly before cracking open the center.',
          },
        },
        {
          san: 'Be3',
          style: 'balanced',
          explanation: {
            ar: 'يبني الأبيض نظامه الهجومي الكلاسيكي.',
            en: 'White keeps flexible piece placement.',
          },
        },
        {
          san: 'c6',
          style: 'flexible',
          explanation: {
            ar: 'بناء وقائي مثالي يهيئ للتمدد المضاد.',
            en: 'Solid prophylaxis preparing queenside expansion.',
          },
          quizHint: {
            ar: 'ادفع بيدق جناح الوزير خطوة واحدة لتفتح خطاً للوزير وتمنع تسلل الأبيض.',
            en: 'Make a calm queenside pawn step to blunt White’s center and keep counterplay ready.',
          },
        },
        {
          san: 'Qd2',
          style: 'aggressive',
          explanation: {
            ar: 'يربط الأبيض بين الفيل والوزير ملوحاً بمبادلة فيل الفيانتشيتو.',
            en: 'White lines up to challenge your strong diagonal bishop.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'هجوم مضاد خاطف يهدد حصان الأبيض ويزاحمه في جناح الوزير.',
            en: 'Sharp counter-thrust racing out on the queenside before White attacks.',
          },
          quizHint: {
            ar: 'اشن هجوماً مضاداً في جناح الوزير بدفع بيدق الجناح خطوتين.',
            en: 'Launch swift queenside counterplay by pushing your b-pawn two squares.',
          },
        },
      ],
    },
    {
      lineId: 'pirc-classical-be3-150',
      title: {
        ar: 'مواجهة الهجوم 150 (5. Be3)',
        en: 'Vs. 150-Style Setup (5. Be3)',
      },
      whiteSystemLabel: {
        ar: '5. Be3 الهجومي',
        en: '5. Be3 Attack',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'يحاول الأبيض التبييت الطويل والهجوم بالفيل والوزير، فيواجهه الأسود بسباق مضاد جريء.',
        en: 'Counter White’s aggressive queen-and-bishop battery with brisk central and queenside blows.',
      },
      moves: [
        {
          san: 'Be3',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'إعداد هجومي حاد يهدد باستبدال فيل الفيانتشيتو ثم اقتحام جناح الملك.',
            en: 'Aggressive setup lining up to trade your fianchetto bishop and attack.',
          },
          explanation: {
            ar: 'يمهد الأبيض لتشكيل بطارية مع الوزير ضد جناح ملك الأسود.',
            en: 'White sets up a dangerous queen-and-bishop battery.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود تأمين الملك أولاً.',
            en: 'Gets castling out of the way swiftly.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside swiftly.',
          },
        },
        {
          san: 'Qd2',
          style: 'aggressive',
          explanation: {
            ar: 'تهديد مباشر بتبادل فيل المربعات السوداء المهم.',
            en: 'White clearly aims to trade off your prized dark-squared bishop.',
          },
        },
        {
          san: 'Ng4',
          style: 'tactical',
          explanation: {
            ar: 'رد تكتيكي بارع يطارد فيل الأبيض القوي ويفكك البطارية فوراً!',
            en: 'Tactical gem immediately hunting White’s key bishop and spoiling the battery.',
          },
          quizHint: {
            ar: 'اقفز بحصانك نحو جناح الملك لتطارد فيل الأبيض المظلم وتفكك هجومه.',
            en: 'Leap your developed knight forward toward the kingside to hunt down White’s dark-squared bishop.',
          },
        },
        {
          san: 'Bg5',
          style: 'tactical',
          explanation: {
            ar: 'يهرب الأبيض بالفيل ضاغطاً على بيدق الملك.',
            en: 'White dodges and pokes your king pawn.',
          },
        },
        {
          san: 'h6',
          style: 'aggressive',
          explanation: {
            ar: 'يدفع الفيل للقرار الفوري ويكسب نشاطاً مضاداً ممتازاً.',
            en: 'Forces the bishop to declare itself immediately.',
          },
          quizHint: {
            ar: 'هاجم الفيل المتوغل بدفعة صغيرة لبيدق حافة جناح الملك.',
            en: 'Challenge White’s intruding bishop with your kingside rook pawn.',
          },
        },
        {
          san: 'Bh4',
          style: 'solid',
          explanation: {
            ar: 'يحفظ الأبيض التثبيت.',
            en: 'White retreats maintaining pressure.',
          },
        },
        {
          san: 'g5',
          style: 'aggressive',
          explanation: {
            ar: 'يطرد الفيل تماماً مع إضعاف محسوب ليكتسب مبادرة فعّالة في الوسط.',
            en: 'Drives the bishop back permanently to reclaim dynamic control.',
          },
          quizHint: {
            ar: 'واصل مطاردة الفيل بدفع بيدق جناح الملك لإبعاد خطره تماماً.',
            en: 'Keep kicking the bishop back with your adjacent flank pawn push.',
          },
        },
      ],
    },
  ],
});

export const PIRC_AUSTRIAN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'pirc-austrian-attack',
  eco: 'B09',
  title: {
    ar: 'بيرك — الهجوم النمساوي (4. f4 Bg7)',
    en: 'Pirc Defense — Austrian Attack (4. f4 Bg7)',
  },
  subtitle: {
    ar: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 — خطط بالأسود',
    en: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة الهجوم النمساوي العاصف ضد بيرك!',
      en: 'Welcome to neutralizing the fiery Austrian Attack vs. Pirc!',
    },
    coreIdea: {
      ar: 'عندما يحشد الأبيض ثلاثة بيادق في الوسط، ابقَ هادئاً واضرب قلب سلسلته بالضربة الموقوتة لإرباك ملكه غير المبيت.',
      en: 'Meet White’s intimidating three-pawn center calmly: castle, undermine the base immediately with a timely break, and punish any overextension.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط.',
        en: 'White claims the center.',
      },
    },
    {
      san: 'd6',
      style: 'flexible',
      explanation: {
        ar: 'بداية مرنة لدفاع بيرك.',
        en: 'Flexible Pirc opening move.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوة واحدة لتحتفظ بمرونة دفاعك.',
        en: 'Step your queen pawn forward one square to stay flexible.',
      },
    },
    {
      san: 'd4',
      style: 'aggressive',
      explanation: {
        ar: 'يتوسع الأبيض في الوسط.',
        en: 'White establishes a broad center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير نشط يهاجم بيدق الملك.',
        en: 'Pressures White’s king pawn immediately.',
      },
      quizHint: {
        ar: 'انشر حصان جناح الملك لتهاجم بيدق الأبيض الوسطي.',
        en: 'Develop your kingside knight to attack White’s king pawn.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يدعم الأبيض بيدقه.',
        en: 'White guards the pawn solidly.',
      },
    },
    {
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'إعداد فيل الفيانتشيتو الحاسم.',
        en: 'Prepares your signature dark-squared bishop fianchetto.',
      },
      quizHint: {
        ar: 'مهّد لفيلك المظلم على الوتر الطويل بدفع بيدق جناح الملك خطوة واحدة.',
        en: 'Nudge your kingside flank pawn one step to prepare fianchettoing your bishop.',
      },
    },
    {
      san: 'f4',
      style: 'aggressive',
      explanation: {
        ar: 'الهجوم النمساوي: أخطر وأعنف محاولة ضد دفاع بيرك!',
        en: 'Austrian Attack: White’s fiercest three-pawn assault.',
      },
    },
    {
      san: 'Bg7',
      style: 'positional',
      explanation: {
        ar: 'لا يرتبك الأسود بل يكمل تجهيز التبييت والضغط على الوسط.',
        en: 'Stay cool, aim straight at the center, and prepare to castle.',
      },
      quizHint: {
        ar: 'أكمل نشر فيلك المظلم على الوتر الطويل ولا ترتبك أمام الاندفاع.',
        en: 'Place your dark-squared bishop on the long diagonal calmly.',
      },
    },
  ],
  lines: [
    {
      lineId: 'pirc-austrian-nf3-c5',
      title: {
        ar: 'ضربة (5... c5) ضد (5. Nf3)',
        en: 'Dynamic (5... c5) vs. (5. Nf3)',
      },
      whiteSystemLabel: {
        ar: '5. Nf3 الرئيسي',
        en: '5. Nf3 Mainline',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'أشهر رد حديث: تدمير وسط الأبيض العريض مباشرة بضربة جانبية جريئة قبل أن تكتمل التعبئة.',
        en: 'Modern razor-sharp answer: hammer White’s giant center straight away before White castles.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'البناء الرئيسي: يستعد الأبيض للهجوم الوسطي السريع.',
            en: 'Mainline setup building toward a crushing central pawn break.',
          },
          explanation: {
            ar: 'تطوير طبيعي يحمي الوسط.',
            en: 'Natural knight development reinforcing the center.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الضربة المباشرة: تقوض وسط الأبيض العريض فوراً قبل أن يبيت.',
            en: 'Direct strike undermining White’s big center before castling.',
          },
          explanation: {
            ar: 'انقضاض مباشر على قاعدة وسط الأبيض لفتح الوتر الطويل فوراً.',
            en: 'Dynamic strike undermining White’s central fortress immediately.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض فوراً بدفعة جريئة من بيدق جناح الوزير.',
            en: 'Challenge White’s center right away with a two-square queenside flank pawn push.',
          },
        },
        {
          san: 'dxc5',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأبيض البيدق ليبقى التوتر عالياً.',
            en: 'White accepts the challenge to crack the center open.',
          },
        },
        {
          san: 'Qa5',
          style: 'tactical',
          explanation: {
            ar: 'تثبيت ذكي لحصان الأبيض يضمن استعادة البيدق بوضعية مثالية.',
            en: 'Pinning White’s knight guarantees active pawn recovery and sharp play.',
          },
          quizHint: {
            ar: 'اخرج بوزيرك نحو حافة جناح الوزير لتثبت حصان الأبيض وتضغط على البيدق.',
            en: 'Swing your queen to the queenside edge to pin White’s knight and hit the pawn.',
          },
        },
        {
          san: 'Bd3',
          style: 'solid',
          explanation: {
            ar: 'يحمي الأبيض بيدق الملك ويهيئ للتبييت.',
            en: 'White reinforces the center and gets ready to castle.',
          },
        },
        {
          san: 'Qxc5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق بنشاط ويدمر حق الأبيض في التبييت المؤقت.',
            en: 'Reclaims the pawn actively while stopping immediate kingside castling.',
          },
          quizHint: {
            ar: 'استعد البيدق المأخوذ بوزيرك لتعطل تبييت الأبيض وتنتزع المبادرة.',
            en: 'Recapture the flank pawn with your queen to interrupt White’s castling.',
          },
        },
        {
          san: 'Qe2',
          style: 'positional',
          explanation: {
            ar: 'يجهز الأبيض لفك قيود الفيل والتهديد في الوسط.',
            en: 'White hints at central breakthroughs.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه متقدماً في التطور واستعداداً للهجوم المضاد.',
            en: 'Castles cleanly into a remarkably vibrant position.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكتمل أفضلية نشاطك.',
            en: 'Castle kingside safely to complete active mobilization.',
          },
        },
      ],
    },
    {
      lineId: 'pirc-austrian-e5-push',
      title: {
        ar: 'مواجهة الاندفاع المبكر (5. e5)',
        en: 'Neutralizing Early (5. e5)',
      },
      whiteSystemLabel: {
        ar: '5. e5 العنيف',
        en: '5. e5 Thrust',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'عندما يندفع الأبيض متسرعاً في الوسط، يصفي الأسود التوتر ويصطاد البيدق المتقدم بدقة.',
        en: 'Meet an overly eager central surge calmly by exchanging pawns and harassing White’s weak center.',
      },
      moves: [
        {
          san: 'e5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'اندفاع مبكر: يهدف الأبيض لخنق جناح ملك الأسود وإزاحة الحصان فوراً.',
            en: 'Ambitious early advance trying to kick your knight backward right away.',
          },
          explanation: {
            ar: 'يهاجم حصان الأسود مبكراً قبل إكمال التطوير.',
            en: 'White pushes prematurely attacking your knight.',
          },
        },
        {
          san: 'Nfd7',
          style: 'solid',
          explanation: {
            ar: 'تراجع حكيم يحضر لضربة مضادة مباشرة ضد قاعدة الوسط.',
            en: 'Smart retreat lining up an immediate undermining break.',
          },
          quizHint: {
            ar: 'اسحب حصانك بهدوء للوراء ليفتح طريق فيلك ويجهز لهدم الوسط.',
            en: 'Drop your knight back modestly to clear your bishop and prepare undermining.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل الأبيض تعبئته ويدعم البيدق.',
            en: 'White reinforces the ambitious center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'الأمان أولاً قبل تمزيق الوسط.',
            en: 'Secures the king before cracking White’s center apart.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside safely before counterstriking.',
          },
        },
        {
          san: 'Be3',
          style: 'balanced',
          explanation: {
            ar: 'يزيد الأبيض الضغط والصلابة.',
            en: 'White develops the dark-squared bishop.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'ينفجر الأسود في قاعدة وسط الأبيض الممدد بشكل مبالغ فيه.',
            en: 'Smashes straight into the base of White’s overextended pawn center.',
          },
          quizHint: {
            ar: 'هاجم قاعدة وسط الأبيض فوراً بدفع بيدق جناح الوزير خطوتين.',
            en: 'Undermine White’s extended center by advancing your queenside flank pawn.',
          },
        },
      ],
    },
    {
      lineId: 'pirc-austrian-bd3-solid',
      title: {
        ar: 'مواجهة (5. Nf3 O-O 6. Bd3)',
        en: 'Solid Answer vs. (6. Bd3)',
      },
      whiteSystemLabel: {
        ar: '5. Nf3 ثم 6. Bd3',
        en: '5. Nf3 then 6. Bd3',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'ضد التنظيم الهادئ للهجوم النمساوي، يرد الأسود بتطوير سلس وضربة وسطية واضحة بالحصان.',
        en: 'Against a calm Austrian setup, develop briskly and chip away with dynamic queenside knight play.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير كلاسيكي يضغط على الوسط.',
            en: 'White strengthens the center calmly.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التبييت الهادئ: يؤمن الملك أولاً قبل الرد بانتشار مرن وتثبيت.',
            en: 'Calm castling prioritizing king safety before launching counter-pressure.',
          },
          explanation: {
            ar: 'يسبق الأسود بتأمين ملكه.',
            en: 'Black castles early for total flexibility.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside swiftly.',
          },
        },
        {
          san: 'Bd3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'تطوير مرن للفيل يدعم بيدق الملك ويهيئ للتبييت السريع.',
            en: 'Harmonious bishop setup backing up the king pawn for swift castling.',
          },
          explanation: {
            ar: 'يحمي الأبيض وسطه ويفسح للتبييت.',
            en: 'White shores up the center and prepares to castle.',
          },
        },
        {
          san: 'Nc6',
          style: 'aggressive',
          explanation: {
            ar: 'ينشر الحصان مع ضغط قوي على وسط الأبيض وتحضير لإغلاق الهجوم.',
            en: 'Active development applying heat directly onto White’s center.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الوزير ليضغط بقوة على قلب وسط الأبيض.',
            en: 'Develop your queenside knight aggressively toward the center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأبيض قصيراً أخيراً.',
            en: 'White finishes castling.',
          },
        },
        {
          san: 'Bg4',
          style: 'tactical',
          explanation: {
            ar: 'تثبيت رائع يقلق دفاع الأبيض عن بيدق الوسط ويُفعّل جميع القطع.',
            en: 'Sharp pin rattling the defender of White’s central fortress.',
          },
          quizHint: {
            ar: 'أخرج فيلك الفاتح لتثبت حصان جناح الملك الأبيض وتضغط على وسطه.',
            en: 'Bring your light-squared bishop out to pin White’s knight and rattle the center.',
          },
        },
      ],
    },
  ],
});

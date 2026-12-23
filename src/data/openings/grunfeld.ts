import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const GRUNFELD_EXCHANGE_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'grunfeld-exchange',
  eco: 'D85 / D87',
  title: {
    ar: 'غرونفيلد — تفريعة التبديل (4. cxd5 Nxd5 5. e4)',
    en: 'Grünfeld Defense — Exchange Variation (4. cxd5 Nxd5 5. e4)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 — خطط بالأسود',
    en: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في دفاع غرونفيلد الحاد بالأسود!',
      en: 'Welcome to the dynamic Grünfeld Defense for Black!',
    },
    coreIdea: {
      ar: 'السماح للأبيض ببناء وسط ضخم فقط لتفجيره بضربات متلاحقة من الفيل المظلم العملاق وبيدق جناح الوزير.',
      en: 'Let White build an imposing pawn center, then immediately shred it apart with your roaring dark-squared bishop and rapid flank strikes.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال صلب للوسط.',
        en: 'White stakes a claim in the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير مرن يمنع سيطرة بيضاء مجانية.',
        en: 'Flexible defense watching central squares.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك لتنافس على الوسط بمرونة.',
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
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'إعداد فيل الفيانتشيتو المظلم.',
        en: 'Prepares your powerful dark-squared bishop.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتفتح بيت فيلك المظلم.',
        en: 'Step your kingside flank pawn forward one square to prepare your bishop fianchetto.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'يواصل الأبيض حشد الوسط.',
        en: 'White reinforces central ambitions.',
      },
    },
    {
      san: 'd5',
      style: 'aggressive',
      explanation: {
        ar: 'دفاع غرونفيلد: ضربة وسطية مفاجئة تتحدى الأبيض فوراً.',
        en: 'Grünfeld Defense: strikes White’s center boldly instead of giving it away.',
      },
      quizHint: {
        ar: 'تحدَّ وسط الأبيض فوراً بدفع بيدق الوزير خطوتين.',
        en: 'Strike back straight into the center by pushing your queen pawn two squares.',
      },
    },
    {
      san: 'cxd5',
      style: 'balanced',
      explanation: {
        ar: 'يلتقط الأبيض البيدق ليبسط هيمنته الوسطية.',
        en: 'White accepts the central challenge.',
      },
    },
    {
      san: 'Nxd5',
      style: 'balanced',
      explanation: {
        ar: 'يعيد الالتقاط بالحصان ليدعو الأبيض للاندفاع.',
        en: 'Recaptures cleanly, daring White to build a giant center.',
      },
      quizHint: {
        ar: 'استعد بيدق الوسط بحصانك النشط في منتصف الرقعة.',
        en: 'Recapture the central pawn using your knight.',
      },
    },
    {
      san: 'e4',
      style: 'aggressive',
      explanation: {
        ar: 'تفريعة التبديل الرئيسية: يطارد الحصان ويبني وسطاً ضخماً ومكشوفاً للضرب.',
        en: 'Exchange Variation: kicks your knight to construct a huge target center.',
      },
    },
    {
      san: 'Nxc3',
      style: 'balanced',
      explanation: {
        ar: 'يقوّي الوسط الأبيض مؤقتاً لكنه يبعد الحصان المدافع ويفتح الوتر الطويل.',
        en: 'Trades knights immediately to strip defenders away from the center.',
      },
      quizHint: {
        ar: 'بادل حصانك بحصان الأبيض لتبسط الوسط وتبدأ خطتك المضادة.',
        en: 'Trade your attacked knight for White’s queenside knight.',
      },
    },
    {
      san: 'bxc3',
      style: 'balanced',
      explanation: {
        ar: 'وسط أبيض مهاب، لكنه هدف رائع لهجوم الأسود المضاد.',
        en: 'Imposing white center waiting to be torn down.',
      },
    },
  ],
  lines: [
    {
      lineId: 'grunfeld-exchange-classical-bg7-c5',
      title: {
        ar: 'الهدم الكلاسيكي (6... Bg7 7... c5)',
        en: 'Classic Breakdown (6... Bg7 & c5)',
      },
      whiteSystemLabel: {
        ar: 'الهدم الكلاسيكي',
        en: 'Classic Breakdown',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'الروح الحقيقية لغرونفيلد: فيل مظلم مرعب وضربة قاضية في وسط الأبيض.',
        en: 'The soul of the Grünfeld: unleash your long-diagonal monster and rip straight into White’s center.',
      },
      moves: [
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يوجه الفيل سهامه نحو وسط الأبيض فوراً.',
            en: 'Aims a piercing laser straight at White’s central pawn.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل ليبدأ الضغط على وسط الأبيض.',
            en: 'Place your dark-squared bishop onto the long diagonal.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'يحرس الأبيض بيدقه الوسطي بتطوير سلس.',
            en: 'White fortifies the central bastion.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'الضربة المذهلة في غرونفيلد: تنقض على بيدق وسط الأبيض دون انتظار.',
            en: 'Signature Grünfeld hammer smashing directly at White’s proud center.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض فوراً بدفع بيدق جناح الوزير خطوتين لتقوضه.',
            en: 'Attack White’s center straight away with a two-square queenside flank pawn push.',
          },
        },
        {
          san: 'Rb1',
          style: 'positional',
          explanation: {
            ar: 'يحمي الأبيض جناح الوزير من ضغط الفيل القوي.',
            en: 'White steps the rook off the dangerous long diagonal.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'الأمان أولاً مع إبقاء التوتر العنيف على وسط الأبيض.',
            en: 'Tucks the king safely while maintaining intense central pressure.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتبقي ضغطك مستمراً.',
            en: 'Castle kingside swiftly while keeping central tension razor-sharp.',
          },
        },
      ],
    },
    {
      lineId: 'grunfeld-exchange-bc4-line',
      title: {
        ar: 'مواجهة (7. Bc4)',
        en: 'Vs. Active (7. Bc4)',
      },
      whiteSystemLabel: {
        ar: 'ضد 7. Bc4',
        en: 'vs. 7. Bc4',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'أكثر الخطوط حدة في الشطرنج: يتأخر الأبيض بحصانه، فيبادر الأسود بتدمير الوسط فوراً.',
        en: 'Tactical fireworks: target White’s central pawn mass relentlessly against the active bishop.',
      },
      moves: [
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يفعل فيل الوتر الطويل.',
            en: 'Launches the long-diagonal bishop.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل الآن.',
            en: 'Place your dark-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'Bc4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'خط التطوير الحاد: يصوّب الأبيض على جناح الملك ويتأخر في حماية الوسط.',
            en: 'Sharp attacking bishop aiming at your kingside while delaying knight support.',
          },
          explanation: {
            ar: 'يصوّب الفيل على جناح الملك ويترك بيدق الوسط دون حماية الحصان.',
            en: 'White prioritizes rapid kingside pressure.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يفجر الأسود الوسط قبل أن ينظم الأبيض هجومه.',
            en: 'Immediately attacks the under-supported central pawn.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض بدفعة جريئة من بيدق جناح الوزير.',
            en: 'Hammer White’s center with your queenside flank pawn push.',
          },
        },
        {
          san: 'Ne2',
          style: 'solid',
          explanation: {
            ar: 'يدافع الأبيض عن الوسط ويمنع تثبيت الحصان.',
            en: 'White shields the center flexibly with Ne2.',
          },
        },
        {
          san: 'Nc6',
          style: 'aggressive',
          explanation: {
            ar: 'يضاعف الأسود الضغط على بيدق وسط الأبيض الضعيف.',
            en: 'Heaps another layer of direct heat onto the central pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير ليضغط مباشرة على بيدق وسط الأبيض.',
            en: 'Develop your queenside knight to pile extra heat on White’s center pawn.',
          },
        },
      ],
    },
    {
      lineId: 'grunfeld-exchange-be3',
      title: {
        ar: 'مواجهة الدعم المتين (7. Be3)',
        en: 'Vs. Solid (7. Be3)',
      },
      whiteSystemLabel: {
        ar: 'ضد 7. Be3',
        en: 'vs. 7. Be3',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'عندما يحمي الأبيض الوسط بالفيل، يكسر الأسود السلسلة بانتظام ليخلق هجوماً منظماً بالحصان والوزير.',
        en: 'Against White’s rock-solid bishop shield, keep chipping smoothly with flank pressure and swift castling.',
      },
      moves: [
        {
          san: 'Bg7',
          style: 'positional',
          explanation: {
            ar: 'يقوّي الضغط على قلب الرقعة.',
            en: 'Activates the dark-squared bishop.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل.',
            en: 'Place your dark-squared bishop on the long diagonal.',
          },
        },
        {
          san: 'Be3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'التدعيم المتين: يحمي الأبيض بيدق وسطه بالفيل لمنع التكتيكات المبكرة.',
            en: 'Solid bishop shield anchoring White’s central bastion.',
          },
          explanation: {
            ar: 'يدعم الأبيض وسطه بصلابة.',
            en: 'White reinforces the central pawn solidly.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'يواصل الأسود الهجوم المنهجي على الوسط.',
            en: 'Maintains ruthless central pressure.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض بدفع بيدق جناح الوزير خطوتين.',
            en: 'Attack White’s center right away with your queenside flank pawn.',
          },
        },
        {
          san: 'Qd2',
          style: 'aggressive',
          explanation: {
            ar: 'يهيئ الأبيض لبطارية لمهاجمة فيل الفيانتشيتو.',
            en: 'White hints at challenging your dark-squared bishop.',
          },
        },
        {
          san: 'Qa5',
          style: 'tactical',
          explanation: {
            ar: 'خطة حديثة بارعة تضغط على وسط وجناح وزير الأبيض معاً وتجهز لتبادل الوزيرين.',
            en: 'Brilliant active retort poking both flanks and defending dynamically.',
          },
          quizHint: {
            ar: 'أخرج وزيرك إلى حافة جناح الوزير لتضغط على وسط الأبيض وتشتت بطاريته.',
            en: 'Swing your queen actively to the queenside edge to pressure White’s center.',
          },
        },
      ],
    },
  ],
});

export const GRUNFELD_RUSSIAN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'grunfeld-russian',
  eco: 'D97 / D98',
  title: {
    ar: 'غرونفيلد — النظام الروسي (4. Nf3 Bg7 5. Qb3)',
    en: 'Grünfeld Defense — Russian System (4. Nf3 Bg7 5. Qb3)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 — خطط بالأسود',
    en: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 — Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة النظام الروسي ضد غرونفيلد!',
      en: 'Welcome to countering the Russian System vs. Grünfeld!',
    },
    coreIdea: {
      ar: 'بدلاً من قبول بيادق الأبيض الضخمة، خفف الضغط بأخذ البيدق بدقة، ثم استخدم سرعة تطويرك وفيلك المظلم لضرب الوزير المتقدم.',
      en: 'Coolly sidestep White’s early queen probe: take centrally with crisp timing, castle fast, and bounce White’s exposed queen back with tempo.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال صلب للوسط.',
        en: 'White stakes central space.',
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
        ar: 'انشر حصان جناح الملك لتنافس على وسط الرقعة.',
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
      san: 'g6',
      style: 'positional',
      explanation: {
        ar: 'تمهيد لإخراج الفيل المظلم على الوتر الطويل.',
        en: 'Prepares the dark-squared bishop fianchetto.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتفتح بيت فيلك المظلم.',
        en: 'Nudge your kingside flank pawn one step to prepare your bishop fianchetto.',
      },
    },
    {
      san: 'Nc3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير يدعم الوسط.',
        en: 'White reinforces central control.',
      },
    },
    {
      san: 'd5',
      style: 'aggressive',
      explanation: {
        ar: 'تحدي غرونفيلد المباشر لوسط الأبيض.',
        en: 'Signature Grünfeld central strike.',
      },
      quizHint: {
        ar: 'اضرب وسط الأبيض فوراً بدفع بيدق الوزير خطوتين.',
        en: 'Challenge White’s center boldly with your queen pawn.',
      },
    },
    {
      san: 'Nf3',
      style: 'solid',
      explanation: {
        ar: 'يتجنب الأبيض التبديل المبكر ويبقي التوتر.',
        en: 'White develops calmly keeping central tension.',
      },
    },
    {
      san: 'Bg7',
      style: 'positional',
      explanation: {
        ar: 'تفعيل سريع للفيل وتحضير للتبييت.',
        en: 'Activates your trademark diagonal bishop immediately.',
      },
      quizHint: {
        ar: 'ضع فيلك المظلم على الوتر الطويل لتقوي ضغطك وتهيئ التبييت.',
        en: 'Place your dark-squared bishop onto the long diagonal.',
      },
    },
    {
      san: 'Qb3',
      style: 'aggressive',
      explanation: {
        ar: 'النظام الروسي: يضغط بالوزير فوراً على وسط الأسود.',
        en: 'Russian System: immediately targets your central pawn with the queen.',
      },
    },
  ],
  lines: [
    {
      lineId: 'grunfeld-russian-dxc4',
      title: {
        ar: 'التصفية العملية (5... dxc4)',
        en: 'Practical Release (5... dxc4)',
      },
      whiteSystemLabel: {
        ar: '5... dxc4 الرئيسي',
        en: '5... dxc4 Mainline',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'أفضل رد وأكثره نشاطاً: يريح الوسط، يسبق بالتبييت، ثم يعود لتفجير قلب الأبيض.',
        en: 'Cleanest theoretical antidote: grab, castle briskly, and turn White’s exposed queen into a target.',
      },
      moves: [
        {
          san: 'dxc4',
          style: 'balanced',
          explanation: {
            ar: 'يحل الأسود التوتر الوسطي فوراً ويجهز للتبييت ومطاردة الوزير.',
            en: 'Releases tension cleanly to prepare swift castling and tempo play.',
          },
          quizHint: {
            ar: 'التقط بيدق جناح وزير الأبيض لتخفف التوتر وتستعد لمطاردة وزيره.',
            en: 'Capture White’s flank pawn now to simplify the center cleanly.',
          },
        },
        {
          san: 'Qxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق بالوزير في قلب الرقعة.',
            en: 'White recaptures actively with the queen.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه أولاً مستعداً لشن هجماته المضادة.',
            en: 'Tucks the king safely before striking at the center.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتسبق الأبيض في التعبئة.',
            en: 'Castle kingside swiftly before launching central counterstrikes.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يبني الأبيض وسطاً قوياً ملوحاً بالسيطرة.',
            en: 'White grabs ambitious central space.',
          },
        },
        {
          san: 'Na6',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'خطة بيرانز: يحضر لضربة وسطية ومطاردة وزير الأبيض بمرونة.',
            en: 'Prins plan preparing central counterstrikes against White’s queen.',
          },
          explanation: {
            ar: 'خطة بيرانز الشهيرة: يحضر لضربة وسطية مباغتة ومطاردة الوزير.',
            en: 'Famous Prins idea preparing to jump into the center and harass White’s queen.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير عبر الحافة لتدعم ضربة وسطية مباغتة قريبة.',
            en: 'Bring your queenside knight out to the rim to support a swift central break.',
          },
        },
      ],
    },
    {
      lineId: 'grunfeld-russian-a6',
      title: {
        ar: 'مواجهة الضغط بالوزير (6. e4 Bg4)',
        en: 'Active Pin vs. (6. e4)',
      },
      whiteSystemLabel: {
        ar: 'خطة 6... Bg4',
        en: '6... Bg4 Plan',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'تنشيط سريع للفيل الفاتح لتثبيت الحصان المدافع عن وسط الأبيض وهز تماسكه.',
        en: 'Energetic light-squared bishop pin shaking the defender behind White’s proud center.',
      },
      moves: [
        {
          san: 'dxc4',
          style: 'balanced',
          explanation: {
            ar: 'إزالة التوتر فوراً.',
            en: 'Releases central tension immediately.',
          },
          quizHint: {
            ar: 'التقط بيدق جناح وزير الأبيض لتخفف الضغط على الوسط.',
            en: 'Capture White’s flank pawn cleanly.',
          },
        },
        {
          san: 'Qxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق.',
            en: 'White recaptures.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تأمين سريع للملك.',
            en: 'Secures your king first.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside swiftly.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'يتمدد الأبيض في الوسط.',
            en: 'White expands centrally.',
          },
        },
        {
          san: 'Bg4',
          style: 'tactical',
          branchChoiceSummary: {
            ar: 'خطة سميسلوف: تثبيت سريع لحصان جناح الملك لزعزعة السيطرة الوسطية.',
            en: 'Smyslov setup: pin White’s knight immediately to undermine central control.',
          },
          explanation: {
            ar: 'تثبيت مزعج يستهدف المدافع الأساسي عن قلب الأبيض.',
            en: 'Pressures the knight defending White’s central fortress.',
          },
          quizHint: {
            ar: 'انشر فيلك الفاتح لتثبت حصان جناح الملك وتزعزع وسط الأبيض.',
            en: 'Bring out your light-squared bishop to pin White’s knight and rattle the center.',
          },
        },
      ],
    },
    {
      lineId: 'grunfeld-russian-c5-strike',
      title: {
        ar: 'ضربة (6... c5) ضد (6. e4)',
        en: 'Dynamic (6... c5) Counter',
      },
      whiteSystemLabel: {
        ar: 'خطة 6... c5',
        en: '6... c5 Strike',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'مهاجمة الوسط مباشرة بضربة بيدق خاطفة تفتح خطوط الفيل والوزير معاً.',
        en: 'Meet White’s big center instantly by hammering its base before White castles.',
      },
      moves: [
        {
          san: 'dxc4',
          style: 'balanced',
          explanation: {
            ar: 'إزالة التوتر.',
            en: 'Clears central tension.',
          },
          quizHint: {
            ar: 'التقط بيدق جناح وزير الأبيض.',
            en: 'Capture White’s flank pawn.',
          },
        },
        {
          san: 'Qxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق.',
            en: 'White recaptures.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Castles safely.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside safely.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'تقدم طموح من الأبيض.',
            en: 'Ambitious white central push.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الضربة المباشرة: تقوض بيدق الأبيض فوراً وتفتح خطوطاً نشطة.',
            en: 'Direct flank thrust challenging White’s center while uncastled.',
          },
          explanation: {
            ar: 'يتحدى الأبيض مباشرة ويفتح مسارات سريعة لتنشيط القطع.',
            en: 'Blasts into White’s center before White gets safely castled.',
          },
          quizHint: {
            ar: 'اضرب وسط الأبيض فوراً بدفعة جريئة من بيدق جناح الوزير.',
            en: 'Strike back straight at White’s center using your queenside flank pawn.',
          },
        },
      ],
    },
  ],
});

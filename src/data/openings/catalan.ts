import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const CATALAN_OPEN_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'catalan-open',
  eco: 'E04 / E05',
  title: {
    ar: 'الكاتالاني — المفتوح (4... dxc4)',
    en: 'Catalan Opening — Open Variation (4... dxc4)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 — خطط بالأبيض',
    en: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الافتتاح الكاتالاني المفتوح بالأبيض!',
      en: 'Welcome to the Open Catalan for White!',
    },
    coreIdea: {
      ar: 'الجمع بين ضغط جامبيت الوزير وقوة فيل الفيانتشيتو العملاق على الوتر الطويل لخنق جناح وزير الأسود حتى بعد أن يأخذ البيدق.',
      en: 'Unite Queen’s Gambit pressure with a mighty fianchettoed bishop slicing right across Black’s queenside, even after Black accepts the pawn.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال صلب للوسط يبدأ خطة الضغط الاستراتيجي.',
        en: 'Solid central occupation kicking off positional pressure.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لتسيطر على وسط الرقعة.',
        en: 'Push your queen pawn two squares to claim central ground.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير مرن يمنع الأبيض من احتلال الوسط كاملاً بسهولة.',
        en: 'Flexible defense preventing easy central expansion.',
      },
    },
    {
      san: 'c4',
      style: 'balanced',
      explanation: {
        ar: 'يتحدى المربعات الوسطية من جناح الوزير.',
        en: 'Contests the center dynamically from the flank.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الوزير خطوتين لتزيد سيطرتك على قلب الرقعة.',
        en: 'Advance your flank queen-side pawn two squares to fight for the center.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'يدعم الأسود الوسط تمهيداً لإخراج فيله.',
        en: 'Black prepares solid central reinforcement.',
      },
    },
    {
      san: 'g3',
      style: 'positional',
      explanation: {
        ar: 'بداية الكاتالاني: تجهيز فيل الفيانتشيتو للهيمنة على الوتر الطويل.',
        en: 'Hallmark of the Catalan: preparing a towering light-squared bishop on the long diagonal.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتفتح بيتاً لفيلك الفاتح على الوتر الطويل.',
        en: 'Nudge your kingside flank pawn one step to fianchetto your light-squared bishop.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يثبّت الأسود وجوده في قلب الوسط.',
        en: 'Black stakes a classic central foothold.',
      },
    },
    {
      san: 'Bg2',
      style: 'positional',
      explanation: {
        ar: 'يرسم الفيل ضغطاً مستمراً ومخفياً عبر كامل الرقعة نحو جناح وزير الأسود.',
        en: 'Slings laser-like pressure along the entire light-squared diagonal toward Black’s queenside.',
      },
      quizHint: {
        ar: 'ضع فيلك الفاتح على الوتر الطويل ليسيطر على وسط الرقعة وجناح الوزير.',
        en: 'Place your light-squared bishop on the long diagonal aiming across the board.',
      },
    },
    {
      san: 'dxc4',
      style: 'aggressive',
      explanation: {
        ar: 'الكاتالاني المفتوح: يأخذ الأسود البيدق لفتح الوتر أملاً في التمسك به أو التحرر لاحقاً.',
        en: 'Open Catalan: Black grabs the pawn, opening the long diagonal willingly.',
      },
    },
  ],
  lines: [
    {
      lineId: 'catalan-open-classical-be7',
      title: {
        ar: 'الرد الكلاسيكي (5. Nf3 Be7)',
        en: 'Classical Setup (5. Nf3 Be7)',
      },
      whiteSystemLabel: {
        ar: '5. Nf3 و 6. O-O',
        en: '5. Nf3 & 6. O-O',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'يواصل الأبيض التطوير الهادئ والتبييت قبل استرداد البيدق مع ضغط موضعي لا ينقطع.',
        en: 'White calmly finishes castling before picking up the pawn back with relentless diagonal pressure.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          branchChoiceSummary: {
            ar: 'التطوير المرن: يؤجل استرداد البيدق ليسبق بالتبييت ويحتفظ بضغط هائل.',
            en: 'Flexible development delaying pawn recovery to maximize diagonal pressure.',
          },
          explanation: {
            ar: 'يطور الحصان ويتحكم في الوسط قبل استعادة البيدق.',
            en: 'Develops smoothly and controls key central squares before regaining the pawn.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك أولاً وتجاهل استعادة البيدق المستعجلة.',
            en: 'Develop your kingside knight first instead of rushing to win the pawn back.',
          },
        },
        {
          san: 'Be7',
          style: 'solid',
          explanation: {
            ar: 'يدافع الأسود بهدوء استعداداً للتبييت.',
            en: 'Black develops calmly toward castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويحضّر للضغط على البيدق الإضافي بالوزير.',
            en: 'Tucks the king safely away while preparing effortless pawn recovery.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكمل التحضير للسيطرة على جناح الوزير.',
            en: 'Castle kingside safely before turning your focus to regaining the pawn.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً بالمقابل.',
            en: 'Black castles cleanly too.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'الخطة الرئيسية: يستعيد البيدق دون تشتيت القطع ويحافظ على الوسط متماسكاً.',
            en: 'Main Catalan plan: regains the pawn harmoniously while eyeing central expansion.',
          },
          quizHint: {
            ar: 'أخرج وزيرك بهدوء لمراقبة البيدق الإضافي واسترداده في الوقت الأنسب.',
            en: 'Lift your queen modestly to target the extra flank pawn with ease.',
          },
        },
        {
          san: 'a6',
          style: 'balanced',
          explanation: {
            ar: 'يسعى الأسود لتحرير نفسه عبر توسيع جناح الوزير.',
            en: 'Black plans queenside expansion to solve the bishop problem.',
          },
        },
        {
          san: 'Qxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأبيض البيدق بوضعية مثالية وسيطرة شاملة على الوسط.',
            en: 'Recovers the pawn cleanly enjoying a commanding bishop and central grip.',
          },
          quizHint: {
            ar: 'استعد البيدق الموجود في جناح الوزير بوزيرك لتكتمل أفضليتك.',
            en: 'Recapture the gambit pawn smoothly with your queen.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'يدفع الأسود الوزير ليبني مساحة لتطوير فيله الفاتح.',
            en: 'Black kicks the queen to fianchetto the light-squared bishop.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'يعود الوزير لموقعه المثالي بينما يتفوق الأبيض في السيطرة على العمود والوسط.',
            en: 'Drops calmly back to its finest post while keeping strong queenside pressure.',
          },
          quizHint: {
            ar: 'أعد وزيرك خطوة واحدة إلى مكانه الآمن لتظل ضاغطاً على الوتر الطويل.',
            en: 'Tuck your queen back gently to its ideal square while keeping central dominance.',
          },
        },
      ],
    },
    {
      lineId: 'catalan-open-bb4-check',
      title: {
        ar: 'مواجهة كش الفيل (5. Nf3 Bb4+)',
        en: 'Meeting the Check (5. Nf3 Bb4+)',
      },
      whiteSystemLabel: {
        ar: '5... Bb4+',
        en: '5... Bb4+',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'عندما يحاول الأسود إرباك التنسيق بكش مبكر، يعترض الأبيض بالفيل ويستعيد البيدق بهيمنة ملموسة.',
        en: 'Black tries to disrupt coordination with check; White interposes smartly and regains strong diagonal play.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يتبع الأبيض تطويره الطبيعي مع الثقة في تفوق الوتر الطويل.',
            en: 'Keeps development smooth, trusting the long diagonal compensation.',
          },
          quizHint: {
            ar: 'انشر حصان جناح الملك دون التسرع خلف البيدق.',
            en: 'Develop your kingside knight calmly rather than grabbing the pawn immediately.',
          },
        },
        {
          san: 'Bb4+',
          style: 'tactical',
          explanation: {
            ar: 'يهدف الأسود لتشتيت قطع الأبيض عبر كش نشط.',
            en: 'Black looks to disturb White’s ideal piece placement.',
          },
        },
        {
          san: 'Bd2',
          style: 'solid',
          explanation: {
            ar: 'أقوى رد نظري: يعترض الكش ويجبر الأسود إما على خسارة الوقت أو التفريط في الفيل.',
            en: 'Strongest reply: blocks cleanly and challenges Black’s bishop immediately.',
          },
          quizHint: {
            ar: 'اعترض الكش بتطوير فيلك المظلم مع تهديد فيل الخصم النشط.',
            en: 'Block the check by developing your dark-squared bishop to challenge Black’s bishop.',
          },
        },
        {
          san: 'a5',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأسود فيله النشط في الجناح.',
            en: 'Black bolsters the bishop out on the flank.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تبييت هادئ يحكم الضغط على بيدق جناح الوزير.',
            en: 'Calmly completes castling while keeping the queenside tension alive.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتتفرغ تماماً لاستعادة البيدق والهجوم.',
            en: 'Castle kingside safely before harvesting the extra flank pressure.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه بالمثل.',
            en: 'Black castles cleanly too.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'يضغط على البيدق الإضافي ويهيئ لفرض تبديل مريح للفيلين.',
            en: 'Targets the loose pawn cleanly and prepares advantageous piece trades.',
          },
          quizHint: {
            ar: 'انقل وزيرك خطوة واحدة للضغط على البيدق المتقدم وإزالة إزعاج الخصم.',
            en: 'Lift your queen gently to pressure the extra pawn in the queenside.',
          },
        },
        {
          san: 'Bxd2',
          style: 'balanced',
          explanation: {
            ar: 'يبادل الأسود الفيلين لتخفيف الضغط.',
            en: 'Black trades dark-squared bishops to ease the bind.',
          },
        },
        {
          san: 'Nbxd2',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد بالحصان ليستهدف بيدق جناح الوزير فوراً مع نشاط ممتاز.',
            en: 'Recaptures with the knight aiming directly at the pawn to recapture cleanly.',
          },
          quizHint: {
            ar: 'استعد الفيل بحصان جناح الوزير لتضغط فوراً على البيدق المعلّق.',
            en: 'Recapture with your queenside knight to immediately target Black’s hanging pawn.',
          },
        },
      ],
    },
    {
      lineId: 'catalan-open-immediate-qa4',
      title: {
        ar: 'استعادة فورية بالوزير (5. Qa4+)',
        en: 'Immediate Recovery (5. Qa4+)',
      },
      whiteSystemLabel: {
        ar: '5. Qa4+',
        en: '5. Qa4+',
      },
      blackStyle: 'balanced',
      summary: {
        ar: 'بديل عملي مباشر: يستعيد البيدق فوراً مع إضعاف تناغم بيادق الأسود إن حاول الاحتفاظ به.',
        en: 'Direct practical weapon snatching the pawn back immediately with check.',
      },
      moves: [
        {
          san: 'Qa4+',
          style: 'tactical',
          branchChoiceSummary: {
            ar: 'استرداد مباشر: كش بالوزير يستعيد البيدق فوراً ويختبر دقة رد الأسود.',
            en: 'Direct check snatching the flank pawn straight back while probing coordination.',
          },
          explanation: {
            ar: 'كش مزدوج يستهدف الملك والبيدق المعلّق في وقت واحد.',
            en: 'Immediate check forking Black’s king and the extra pawn.',
          },
          quizHint: {
            ar: 'اخرج بوزيرك إلى حافة جناح الوزير لتعطي كشاً وتهاجم البيدق المأخوذ في آن واحد.',
            en: 'Swing your queen to the queenside edge with check, picking up the extra pawn next.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'أكثر الردود صلابة دون إضعاف المربعات الوسطية.',
            en: 'Solid interposition avoiding structural weaknesses.',
          },
        },
        {
          san: 'Qxc4',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد البيدق مبكراً مع الاحتفاظ بفيل الوتر الطويل المخيف.',
            en: 'Recovers the pawn cleanly while the fianchettoed bishop commands the board.',
          },
          quizHint: {
            ar: 'استعد البيدق المأخوذ بوزيرك فوراً لتعادل المادة بأفضلية موضعية.',
            en: 'Capture the extra pawn right away with your queen to restore material.',
          },
        },
        {
          san: 'a6',
          style: 'balanced',
          explanation: {
            ar: 'يهيئ الأسود للتوسع وتحرير فيل جناح الوزير.',
            en: 'Prepares queenside expansion to develop the light-squared bishop.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'خطوة وقائية تخرج الوزير من مرمى الهجمات وتدعم وسط الأبيض.',
            en: 'Prophylactic retreat dodging future pawn kicks while anchoring central control.',
          },
          quizHint: {
            ar: 'أعد وزيرك بهدوء للوراء لتتفادى هجمات البيادق القادمة وتحكم الوسط.',
            en: 'Step your queen calmly back out of tempo attacks while guarding the center.',
          },
        },
        {
          san: 'b5',
          style: 'aggressive',
          explanation: {
            ar: 'يمضي الأسود في خطته ويضع فيله على الوتر.',
            en: 'Black pushes on to free the bishop.',
          },
        },
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير سريع يحكم الوسط ويجهز للتبييت القصير.',
            en: 'Smooth knight development securing the center and readying castling.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتكمل تعبئتك وتجهز التبييت.',
            en: 'Develop your kingside knight to support central play and prepare castling.',
          },
        },
        {
          san: 'Bb7',
          style: 'balanced',
          explanation: {
            ar: 'ينشر الأسود فيله لمواجهة فيل الأبيض القوي.',
            en: 'Black activates the bishop directly opposite yours.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه ويحافظ على انسجام قطعه وأفضليته المستقرة.',
            en: 'White castles swiftly, keeping comfortable space and tight piece harmony.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتكتمل مرحلة التعبئة بنجاح.',
            en: 'Castle kingside safely to complete a harmonious opening.',
          },
        },
      ],
    },
  ],
});

export const CATALAN_CLOSED_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'catalan-closed',
  eco: 'E06 / E07',
  title: {
    ar: 'الكاتالاني — المغلق (4... Be7)',
    en: 'Catalan Opening — Closed Variation (4... Be7)',
  },
  subtitle: {
    ar: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 — خطط بالأبيض',
    en: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الكاتالاني المغلق بالأبيض!',
      en: 'Welcome to the Closed Catalan for White!',
    },
    coreIdea: {
      ar: 'إبقاء التوتر طويلاً في قلب الرقعة والضغط المتراكم على جناح وزير الأسود دون التسرع في فتح الخطوط قبل جاهزية قطعك.',
      en: 'Maintain relentless central tension and accumulate quiet positional pressure against Black’s queenside until your entire army is ready.',
    },
  },
  trunkMoves: [
    {
      san: 'd4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة أولية صلبة على وسط الرقعة.',
        en: 'Solid central foothold launching the positional fight.',
      },
      quizHint: {
        ar: 'ادفع بيدق الوزير خطوتين لتحتل الوسط.',
        en: 'Push your queen pawn two squares to seize the center.',
      },
    },
    {
      san: 'Nf6',
      style: 'balanced',
      explanation: {
        ar: 'تطوير مرن من الأسود.',
        en: 'Flexible knight development by Black.',
      },
    },
    {
      san: 'c4',
      style: 'balanced',
      explanation: {
        ar: 'يتحدى الوسط من الجناح.',
        en: 'Challenges central control from the flank.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الوزير خطوتين لمضايقة وسط الخصم.',
        en: 'Advance your queenside flank pawn two squares to contest the center.',
      },
    },
    {
      san: 'e6',
      style: 'solid',
      explanation: {
        ar: 'دفاع صلب يهيئ لإخراج الفيل المظلم.',
        en: 'Solid reply preparing bishop development.',
      },
    },
    {
      san: 'g3',
      style: 'positional',
      explanation: {
        ar: 'يجهز لوضع الفيل الفاتح على أطول وتر.',
        en: 'Prepares the powerful Catalan fianchetto.',
      },
      quizHint: {
        ar: 'ادفع بيدق جناح الملك خطوة واحدة لتعدّ مكاناً لفيلك الفاتح.',
        en: 'Step your kingside flank pawn forward one square to prepare your bishop fianchetto.',
      },
    },
    {
      san: 'd5',
      style: 'solid',
      explanation: {
        ar: 'يتخذ الأسود موضعاً كلاسيكياً في الوسط.',
        en: 'Classic central presence by Black.',
      },
    },
    {
      san: 'Bg2',
      style: 'positional',
      explanation: {
        ar: 'يرسل الضغط عبر الوتر الطويل مباشرة نحو جناح وزير الأسود.',
        en: 'Projects lasting pressure down the long light-squared diagonal.',
      },
      quizHint: {
        ar: 'انشر فيلك الفاتح على الوتر الطويل ليسيطر على الوسط وجناح الوزير.',
        en: 'Place your light-squared bishop on the long diagonal.',
      },
    },
    {
      san: 'Be7',
      style: 'solid',
      explanation: {
        ar: 'الكاتالاني المغلق: يتمسك الأسود بالوسط ويرفض فتح الوتر مبكراً.',
        en: 'Closed Catalan: Black holds the center firm instead of opening the diagonal.',
      },
    },
  ],
  lines: [
    {
      lineId: 'catalan-closed-mainline',
      title: {
        ar: 'الضغط الكلاسيكي (5. Nf3 O-O 6. O-O)',
        en: 'Classical Squeeze (5. Nf3 O-O 6. O-O)',
      },
      whiteSystemLabel: {
        ar: 'الخط الرئيسي المغلق',
        en: 'Main Closed Squeeze',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'خطة كبار الأساتذة المفضلة: بناء هادئ يحكم قبضته على المربعات الوسطية قبل كسر الوسط.',
        en: 'The grandmaster favorite: calm mobilization clamping down on central squares before opening lines.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يكمل التطوير الطبيعي ويبقي جميع الخيارات مفتوحة.',
            en: 'Natural development maintaining rich central tension.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك لتعزز وسطك وتستعد للتبييت.',
            en: 'Develop your kingside knight to prepare safe castling.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه بهدوء.',
            en: 'Black castles early for safety.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تبييت مطابق يحافظ على كامل المرونة الهجومية.',
            en: 'Safe castling preserving total strategic flexibility.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير لتصل بأمان إلى وسط الدور.',
            en: 'Castle kingside safely before steering the central plan.',
          },
        },
        {
          san: 'Nbd7',
          style: 'solid',
          explanation: {
            ar: 'يدعم الأسود وسطه دون حجب بيدق جناح الوزير.',
            en: 'Supports the center while keeping flank pawn counterplay open.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'مربع الوزير المثالي: يراقب الوسط ويدعم التوسع ويحمي بيدق جناح الوزير.',
            en: 'Ideal queen square reinforcing central tension and covering the queenside pawn.',
          },
          quizHint: {
            ar: 'ارفع وزيرك خطوة هادئة ليدعم البيدق الجناحي ويستعد لفتح العمود.',
            en: 'Step your queen modestly forward to support your flank pawn and control the middle.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'يبني الأسود هرماً صلباً في مواجهة الفيل العملاق.',
            en: 'Black builds a sturdy defensive pyramid.',
          },
        },
        {
          san: 'Nbd2',
          style: 'positional',
          explanation: {
            ar: 'يحضر لفتح الوسط بالبيدق مع إبقاء الوتر الطويل مفتوحاً.',
            en: 'Prepares central expansion while never blocking the mighty Catalan bishop.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير دون أن تغلق وتر فيلك الفاتح الطويل.',
            en: 'Develop your queenside knight without obstructing your long-diagonal bishop.',
          },
        },
        {
          san: 'b6',
          style: 'solid',
          explanation: {
            ar: 'يسعى الأسود لتطوير فيله الفاتح على الوتر المقابل.',
            en: 'Black finally prepares to counter-fianchetto the bishop.',
          },
        },
        {
          san: 'e4',
          style: 'aggressive',
          explanation: {
            ar: 'الضربة المركزية الموعودة: تفجر الوسط لصالح قطع الأبيض الأفضل تنظيماً.',
            en: 'The thematic central break unleashing White’s superior piece harmony.',
          },
          quizHint: {
            ar: 'نفّذ الآن الدفعة الوسطية التي حضّرتها لتطلق فيلك العملاق.',
            en: 'Strike with the thematic central king-pawn advance to unleash your army.',
          },
        },
      ],
    },
    {
      lineId: 'catalan-closed-c6-setup',
      title: {
        ar: 'اختناق جناح الوزير (5. Nf3 c6)',
        en: 'Queenside Clamp vs. (5... c6)',
      },
      whiteSystemLabel: {
        ar: 'ضد 5... c6 المبكرة',
        en: 'vs. Early 5... c6',
      },
      blackStyle: 'solid',
      summary: {
        ar: 'عندما يتحصّن الأسود مبكراً، يواصل الأبيض التحضير للسيطرة المطلقة على الوسط.',
        en: 'Against an early defensive wall, White builds smoothly toward an overwhelming central breakthrough.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'يحافظ على سلاسة التطوير والضغط الوسطي.',
            en: 'Smooth development sustaining central tension.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك نحو الوسط.',
            en: 'Develop your kingside knight toward the center.',
          },
        },
        {
          san: 'c6',
          style: 'solid',
          explanation: {
            ar: 'تحصين مبكر لبيدق الوسط لكنه يؤخر تحرر الفيل.',
            en: 'Solidifies early at the cost of slower queenside freedom.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأبيض تأمين ملكه بأمان تام.',
            en: 'Secures the king without committing the queenside pieces yet.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير قبل كشف خطتك الوسطية.',
            en: 'Castle kingside smoothly to preserve flexibility.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً بالمقابل.',
            en: 'Black castles cleanly too.',
          },
        },
        {
          san: 'b3',
          style: 'positional',
          explanation: {
            ar: 'يحمي بيدق جناح الوزير ويفسح لفيل المربعات السوداء للانضمام للضغط.',
            en: 'Overprotects the flank pawn and opens a lovely home for the dark-squared bishop.',
          },
          quizHint: {
            ar: 'احمِ بيدق جناح الوزير بخطوة صغيرة تمهّد أيضاً لتطوير فيلك المظلم.',
            en: 'Support your queenside pawn with a modest step that also frees your dark-squared bishop.',
          },
        },
        {
          san: 'b6',
          style: 'solid',
          explanation: {
            ar: 'يستعد الأسود لحل معضلة فيله الفاتح.',
            en: 'Black prepares to free the trapped bishop.',
          },
        },
        {
          san: 'Bb2',
          style: 'positional',
          explanation: {
            ar: 'فيلان رائعان يمزقان الرقعة بأكملها نحو جناح ملك الأسود.',
            en: 'Double fianchetto bishops slashing menacingly across Black’s entire camp.',
          },
          quizHint: {
            ar: 'ضع فيلك المظلم على الوتر الطويل الآخر ليكمل ثنائي الفيلة المزدوج.',
            en: 'Place your dark-squared bishop on the opposite long diagonal for a double fianchetto.',
          },
        },
        {
          san: 'Bb7',
          style: 'solid',
          explanation: {
            ar: 'يوازن الأسود الأوتار قدر استطاعته.',
            en: 'Black contests the long diagonal in return.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'يستعد لإشعال الوسط بأفضلية مساحة واضحة.',
            en: 'Completes minor development while preparing central expansion.',
          },
          quizHint: {
            ar: 'أخرج حصان جناح الوزير ليدعم الوسط وتكتمل تعبئة قطعك.',
            en: 'Develop your queenside knight to finish harmonious piece coordination.',
          },
        },
      ],
    },
    {
      lineId: 'catalan-closed-early-c5',
      title: {
        ar: 'مواجهة ضربة (5... dxc4 / 6... c5)',
        en: 'Central Strike vs. (5... c5)',
      },
      whiteSystemLabel: {
        ar: 'ضد 5... c5 النشطة',
        en: 'vs. Active 5... c5',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'عندما يحاول الأسود ضرب الوسط مبكراً، يصفي الأبيض بتوقيت مثالي ليترك للأسود توتراً مزمناً.',
        en: 'When Black strikes early, White clarifies the center accurately to keep lasting positional edge.',
      },
      moves: [
        {
          san: 'Nf3',
          style: 'balanced',
          explanation: {
            ar: 'تطوير طبيعي يبقي الضغط الكاتالاني على أشده.',
            en: 'Natural development sustaining Catalan pressure.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الملك أولاً قبل حسم التوتر الوسطي.',
            en: 'Develop your kingside knight before resolving central tension.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيت الأسود قصيراً.',
            en: 'Black castles early.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'تبييت مطابق يحفظ المبادرة.',
            en: 'Safe castling keeping White’s positional edge.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير الآن.',
            en: 'Castle kingside smoothly.',
          },
        },
        {
          san: 'c5',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة جريئة تحاول كسر قيد الكاتالاني مبكراً.',
            en: 'Ambitious counter aiming to shatter White’s diagonal pressure early.',
          },
        },
        {
          san: 'cxd5',
          style: 'positional',
          explanation: {
            ar: 'يُبسط الأبيض المركز ليُبرز قوة فيل الوتر الطويل.',
            en: 'Simplifies the center so your fianchettoed bishop stares right down the board.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط ببيدق جناح الوزير لتفتح الوتر لفيلك القوي.',
            en: 'Capture Black’s central pawn with your flank pawn to reveal your long diagonal.',
          },
        },
        {
          san: 'Nxd5',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأسود الالتقاط بالحصان ليبقي خطوطه مفتوحة.',
            en: 'Black recaptures actively with the knight.',
          },
        },
        {
          san: 'dxc5',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الوسط تماماً ويكسب نشاطاً فورياً على جناح الوزير.',
            en: 'Opens central lines cleanly and hands White immediate queenside tempo.',
          },
          quizHint: {
            ar: 'التقط البيدق الجانبي المتقدم لتكسب خطاً مفتوحاً لفيلك ووزيرك.',
            en: 'Capture the challenging side pawn to open clean lines for your bishop and queen.',
          },
        },
        {
          san: 'Bxc5',
          style: 'balanced',
          explanation: {
            ar: 'يستعيد الأسود البيدق لكن فيله يظل هدفاً سهلاً.',
            en: 'Black retrieves the pawn, leaving the bishop exposed to tempo play.',
          },
        },
        {
          san: 'Qc2',
          style: 'positional',
          explanation: {
            ar: 'يهاجم الفيل ويدفع الأسود إلى خطوات دفاعية إضافية.',
            en: 'Pokes the bishop and builds smooth attacking harmony.',
          },
          quizHint: {
            ar: 'ارفع وزيرك ليهاجم فيل خصمك غير المحمي ويستحوذ على العمود.',
            en: 'Step your queen forward to pressure Black’s exposed bishop and seize the file.',
          },
        },
      ],
    },
  ],
});

import { buildOpeningCourse } from './treeBuilder';
import { OpeningCourse } from './types';

export const ITALIAN_GIUOCO_PIANO_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'italian-giuoco-piano',
  eco: 'C50 / C54',
  title: {
    ar: 'الإيطالي — الجيوكو بيانو وجامبيت إيفانز',
    en: 'Italian — Giuoco Piano & Evans Gambit',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 — خطط بالأبيض',
    en: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 — White Repertoire',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الافتتاح الإيطالي باللون الأبيض!',
      en: 'Welcome to the Italian Game for White!',
    },
    coreIdea: {
      ar: 'بناء ضغط دائم على نقطة ضعف الأسود في جناح الملك مع الاختيار بين الهدوء الاستراتيجي للبيانيسيمو، أو كسر الوسط الكلاسيكي، أو التضحية الهجومية المشتعلة.',
      en: 'Target Black’s fragile kingside pawn while choosing between strategic Pianissimo maneuvering, a classic central break, or the fiery Evans Gambit.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'احتلال مباشر للوسط وفتح طريق الفيل والوزير.',
        en: 'Immediate central occupation freeing bishop and queen.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة وتفتح لقطعك.',
        en: 'Push your king pawn two squares to claim the center and free your pieces.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'يقابل الأسود البيدق ببيدق متماثل في الوسط.',
        en: 'Black mirrors White’s central claim directly.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير طبيعي يهاجم بيدق وسط الأسود فوراً.',
        en: 'Natural development attacking Black’s central pawn immediately.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
        en: 'Develop your kingside knight while hitting Black’s center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يدافع الأسود عن بيدقه بتطوير الحصان.',
        en: 'Black defends the pawn with smooth knight development.',
      },
    },
    {
      san: 'Bc4',
      style: 'aggressive',
      explanation: {
        ar: 'الافتتاح الإيطالي: يصوّب الفيل مباشرة نحو أضعف نقطة في معسكر الأسود.',
        en: 'The Italian Game: aims directly at the weakest square around Black’s king.',
      },
      quizHint: {
        ar: 'انشر فيل جناح الملك على وتر نشط يستهدف نقطة ضعف خصمك.',
        en: 'Develop your light-squared bishop onto an active diagonal targeting Black’s king.',
      },
    },
    {
      san: 'Bc5',
      style: 'balanced',
      explanation: {
        ar: 'يرد الأسود بالمثل ليدخل تفريعة الجيوكو بيانو الكلاسيكية.',
        en: 'Black mirrors the active bishop entering the Giuoco Piano.',
      },
    },
  ],
  lines: [
    {
      lineId: 'italian-pianissimo',
      title: {
        ar: 'البيانيسيمو الهادئ — البناء الاستراتيجي (5. d3)',
        en: 'Giuoco Pianissimo — Positional Setup (5. d3)',
      },
      whiteSystemLabel: {
        ar: '5. d3 بيانيسيمو',
        en: '5. d3 Pianissimo',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'خطة أبطال العالم الحديثة: تحريك الفيل لأمان الجناح ثم إشراك الرخ ومناورة طويلة النفس.',
        en: 'The modern GM favorite: tuck the bishop safely back, castle early, and build subtle kingside pressure.',
      },
      moves: [
        {
          san: 'c3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'البناء المركزي: يهيئ لاحتلال الوسط أو الدخول في اللعب الاستراتيجي العميق.',
            en: 'Central setup: prepares either a strong central break or deep maneuvering.',
          },
          explanation: {
            ar: 'يمهد لدعم بيدق الوسط ويوفر مأوى آمناً للفيل الفاتح.',
            en: 'Prepares central expansion and creates a retreat path for the bishop.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح خطوة واحدة للتحضير للسيطرة الوسطية ومأوى للفيل.',
            en: 'Make a preparatory queenside pawn step to support future central play.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يضغط الأسود فوراً على بيدق وسط الأبيض.',
            en: 'Black pressures White’s central pawn immediately.',
          },
        },
        {
          san: 'd3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'البيانيسيمو الهادئ: يحافظ على بيدق الوسط صلباً ويفتح معركة استراتيجية طويلة النفس.',
            en: 'Pianissimo: keeps the center rock-solid for a rich, slow-burning maneuvering game.',
          },
          explanation: {
            ar: 'يثبّت الوسط ويحافظ على خيارات الهجوم الهادئ.',
            en: 'Solidifies the center and keeps maneuvering plans wide open.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي بخطوة هادئة وافتح الطريق لفيل جناح الوزير.',
            en: 'Support your central pawn modestly and open a diagonal for your dark-squared bishop.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يعكس الأسود البنية الصلبة.',
            en: 'Black mirrors the solid structure.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأبيض ملكه مبكراً.',
            en: 'White castles kingside safely.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير وأشرك رخك في المعركة.',
            en: 'Castle short to secure your king and activate the rook.',
          },
        },
        {
          san: 'a6',
          style: 'positional',
          explanation: {
            ar: 'يفتح الأسود مأوى آمناً لفيله تحسباً لأي مضايقة.',
            en: 'Black carves a retreat pocket for the dark-squared bishop.',
          },
        },
        {
          san: 'Bb3',
          style: 'positional',
          explanation: {
            ar: 'يسحب الفيل مبكراً لتفادي خسارة الوقت ضد بيدق الجناح.',
            en: 'Proactively tucks the bishop back before Black can attack it with tempo.',
          },
          quizHint: {
            ar: 'اسحب فيلك النشيط للخلف بخطوة وقائية لتحفظ الوتر القوي.',
            en: 'Tuck your active bishop back proactively to preserve its strong diagonal.',
          },
        },
        {
          san: 'Ba7',
          style: 'positional',
          explanation: {
            ar: 'يقلّد الأسود الخطوة الوقائية نفسها.',
            en: 'Black drops the bishop into its own safe perch.',
          },
        },
        {
          san: 'Re1',
          style: 'positional',
          explanation: {
            ar: 'ينشّط الرخ ويهيئ لمناورة الحصان الشهيرة في الإيطالي.',
            en: 'Activates the rook and prepares the classic Italian knight maneuver.',
          },
          quizHint: {
            ar: 'أشرك رخك في حماية البيدق الوسطي وتمهيداً لإعادة توجيه الحصان.',
            en: 'Centralize your rook behind the king pawn to prepare maneuvering.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يؤمّن الأسود ملكه.',
            en: 'Black completes castling.',
          },
        },
        {
          san: 'h3',
          style: 'solid',
          explanation: {
            ar: 'خطوة وقائية نموذجية تمنع ربط الحصان قبل بدء خطط الهجوم.',
            en: 'Model prophylaxis denying pins before pivoting into kingside play.',
          },
          quizHint: {
            ar: 'امنع ربط حصانك بخطوة وقائية قصيرة على طرف جناح الملك.',
            en: 'Prevent pinning moves on your knight with a quiet flank pawn step.',
          },
        },
      ],
    },
    {
      lineId: 'italian-central-d4',
      title: {
        ar: 'الكسر المركزي الكلاسيكي (5. d4)',
        en: 'Classical Central Break (5. d4)',
      },
      whiteSystemLabel: {
        ar: '5. d4 الكلاسيكية',
        en: '5. d4 Classical',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'تفجير الوسط مبكراً بالبيادق لفتح خطوط سريعة ووضع الأسود تحت ضغط تكتيكي.',
        en: 'Crack the center open early to build a mobile pawn center and open attacking lines.',
      },
      moves: [
        {
          san: 'c3',
          style: 'positional',
          branchChoiceSummary: {
            ar: 'البناء المركزي: يهيئ لاحتلال الوسط أو الدخول في اللعب الاستراتيجي العميق.',
            en: 'Central setup: prepares either a strong central break or deep maneuvering.',
          },
          explanation: {
            ar: 'تمهيد كلاسيكي للضربة الوسطية الكبرى.',
            en: 'Classic preparation for the immediate central pawn break.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح خطوة واحدة للتحضير للسيطرة الوسطية ومأوى للفيل.',
            en: 'Make a preparatory queenside pawn step to support future central play.',
          },
        },
        {
          san: 'Nf6',
          style: 'balanced',
          explanation: {
            ar: 'يهاجم الأسود بيدق وسط الأبيض.',
            en: 'Black counters against White’s central pawn.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الضربة المركزية: تفتح الوسط فوراً لبناء هيكل هجومي ونشط.',
            en: 'Direct central strike: cracks the center open for immediate dynamic initiative.',
          },
          explanation: {
            ar: 'يضرب الوسط بقوة لكسب المساحة وفتح الأوتار.',
            en: 'Strikes forcefully in the center to claim space and open diagonals.',
          },
          quizHint: {
            ar: 'اضرب وسط الرقعة الآن مستفيداً من دعم بيدقك المساعد.',
            en: 'Break directly in the center using the support you just prepared.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود الوسط تجنباً لفقدان مساحة كبيرة.',
            en: 'Black accepts to prevent an overwhelming pawn duo.',
          },
        },
        {
          san: 'cxd4',
          style: 'aggressive',
          explanation: {
            ar: 'يبني الأبيض زوج بيادق مثالياً ويطارد فيل الأسود.',
            en: 'Forms a textbook central duo while kicking Black’s bishop.',
          },
          quizHint: {
            ar: 'استعد بالبيدق لتبني مركزاً بيدقياً مثالياً وتطرد فيل الخصم.',
            en: 'Recapture with your wing pawn to build a classic center with tempo.',
          },
        },
        {
          san: 'Bb4+',
          style: 'aggressive',
          explanation: {
            ar: 'يرد الأسود بكش لإبقاء المبادرة.',
            en: 'Black answers with a forcing check.',
          },
        },
        {
          san: 'Bd2',
          style: 'solid',
          explanation: {
            ar: 'يعترض الكش بنشر الفيل مع إبقاء الضغط على الوسط.',
            en: 'Blocks the check cleanly while developing.',
          },
          quizHint: {
            ar: 'اعترض الكش بتطوير فيل جناح الوزير وتحدَّ فيل خصمك.',
            en: 'Block the check by developing your dark-squared bishop to challenge Black’s bishop.',
          },
        },
        {
          san: 'Bxd2+',
          style: 'balanced',
          explanation: {
            ar: 'تبادل مباشر لتخفيف ضغط الأبيض.',
            en: 'Direct trade to ease White’s attacking edge.',
          },
        },
        {
          san: 'Nbxd2',
          style: 'balanced',
          explanation: {
            ar: 'يعيد الأبيض بالحصان للحفاظ على الحراسة التامة للوسط والتبييت السريع.',
            en: 'Recaptures actively preserving center control and knight coordination.',
          },
          quizHint: {
            ar: 'استعد بحصان جناح الوزير لتنشر قطعة وتُبقي وزيرك آمناً.',
            en: 'Recapture with your queenside knight to develop harmoniously.',
          },
        },
        {
          san: 'd5',
          style: 'aggressive',
          explanation: {
            ar: 'يضرب الأسود الوسط لتحرير مواقعه.',
            en: 'Black breaks centrally to fight for equality.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يزيل الأبيض التوتر ليفتح العمود الوسطي على ملك الأسود غير المبيّت.',
            en: 'Opens the central file while Black’s king has yet to castle.',
          },
          quizHint: {
            ar: 'بادل في الوسط لتفتح العمود باتجاه ملك خصمك المكشوف.',
            en: 'Capture centrally to open the file toward Black’s uncastled king.',
          },
        },
      ],
    },
    {
      lineId: 'italian-evans-gambit',
      title: {
        ar: 'جامبيت إيفانز الهجومي (4. b4)',
        en: 'Evans Gambit Attack (4. b4)',
      },
      whiteSystemLabel: {
        ar: '4. b4 إيفانز',
        en: '4. b4 Evans Gambit',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'تضحية ببيدق جناح الوزير لاكتساح الوسط بأوقات مجانية وإطلاق هجوم خاطف على الملك.',
        en: 'Sacrifice a wing pawn for lightning central dominance and relentless initiative.',
      },
      moves: [
        {
          san: 'b4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'جامبيت إيفانز: تضحية تكتيكية مثيرة تبني وسطاً ساحقاً وهجوماً سريعاً.',
            en: 'Evans Gambit: thrilling pawn sacrifice earning overwhelming central tempo and attack.',
          },
          explanation: {
            ar: 'تضحية رومانسية فتاكة تشتّت فيل الأسود وتهدي الأبيض مركزاً خالياً.',
            en: 'A fiery gambit deflecting Black’s bishop to unleash a massive pawn center.',
          },
          quizHint: {
            ar: 'ضحِّ ببيدق في جناح الوزير لمطاردة فيل خصمك وكسب أوقات هجومية.',
            en: 'Offer a wing pawn sacrifice to deflect Black’s active bishop with tempo.',
          },
        },
        {
          san: 'Bxb4',
          style: 'aggressive',
          explanation: {
            ar: 'يقبل الأسود التضحية.',
            en: 'Black accepts the gambit pawn.',
          },
        },
        {
          san: 'c3',
          style: 'aggressive',
          explanation: {
            ar: 'يطلب الفيل بوقت إضافي تمهيداً لاحتلال الوسط.',
            en: 'Kicks the bishop again while preparing the big central push.',
          },
          quizHint: {
            ar: 'واصل مطاردة الفيل بدفعة بيدقية تجهز لبناء الوسط.',
            en: 'Chase the bishop back again with a pawn move preparing central control.',
          },
        },
        {
          san: 'Ba5',
          style: 'positional',
          explanation: {
            ar: 'ينسحب الفيل إلى وتر آمن يضغط على الوسط.',
            en: 'Retreats to keep pressure alive against White’s pawn.',
          },
        },
        {
          san: 'd4',
          style: 'aggressive',
          explanation: {
            ar: 'ضربة وسطية كاسحة تفتح كل الأوتار أمام قطع الأبيض.',
            en: 'Smashing central thrust opening lines for every White piece.',
          },
          quizHint: {
            ar: 'اضرب الوسط الآن مستغلاً أوقات التفوق التي كسبتها.',
            en: 'Strike boldly in the center using the tempos you just won.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يأخذ الأسود البيدق.',
            en: 'Black grabs another pawn.',
          },
        },
        {
          san: 'O-O',
          style: 'aggressive',
          explanation: {
            ar: 'تجاهل أنيق للبيادق وتأمين الملك مع تجهيز الهجوم بالرخ.',
            en: 'Prioritizes rapid king safety and open-file rook firepower over recapturing.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير بدلاً من التسرع في استعادة البيادق.',
            en: 'Castle kingside swiftly to fuel your attack before counting pawns.',
          },
        },
        {
          san: 'Bb6',
          style: 'positional',
          explanation: {
            ar: 'يعيد الأسود توجيه فيله لتفادي المفاجآت التكتيكية.',
            en: 'Steps back carefully to avoid tactical hits.',
          },
        },
        {
          san: 'cxd4',
          style: 'aggressive',
          explanation: {
            ar: 'يستعيد الأبيض مركزاً مثالياً وسيطرة شاملة على الرقعة.',
            en: 'Reclaims a gorgeous central pawn duo with sweeping diagonals.',
          },
          quizHint: {
            ar: 'استعد ببيدق الجناح لتبني مركزاً ساحقاً يفتح لقطعك.',
            en: 'Recapture with your wing pawn to assemble a dominating pawn center.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يفتح الأسود لفيله لإكمال التطوير.',
            en: 'Black opens lines for development.',
          },
        },
        {
          san: 'Nc3',
          style: 'balanced',
          explanation: {
            ar: 'ضغط متكامل وانتشار ممتاز يعوض البيدق بأضعاف من المبادرة.',
            en: 'Harmonious development delivering massive attacking compensation.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لتكتمل قوة هجومك المركزي.',
            en: 'Develop your queenside knight to complete your formidable attacking setup.',
          },
        },
      ],
    },
  ],
});

export const ITALIAN_TWO_KNIGHTS_COURSE: OpeningCourse = buildOpeningCourse({
  id: 'italian-two-knights',
  eco: 'C55–C59',
  title: {
    ar: 'الإيطالي — الدفاع بالحصانين (3... Nf6)',
    en: 'Italian — Two Knights Defense (3... Nf6)',
  },
  subtitle: {
    ar: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 — هجوم مباشر بالأبيض',
    en: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 — Attacking Options',
  },
  userColor: 'white',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في مواجهة الحصانين بالإيطالي بالأبيض!',
      en: 'Welcome to meeting the Two Knights Defense!',
    },
    coreIdea: {
      ar: 'تملك ثلاثة أسلحة قوية ومميزة: الهجوم المباشر بالحصان لكسب بيدق، أو التحول المرن إلى الهادئ، أو كسر الوسط التكتيكي الخاطف.',
      en: 'Choose among three forceful White weapons: the sharp knight attack grabbing a pawn, the reliable positional retreat, or the fiery central break.',
    },
  },
  trunkMoves: [
    {
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'سيطرة فورية على الوسط.',
        en: 'Immediate central claim.',
      },
      quizHint: {
        ar: 'ادفع بيدق الملك خطوتين لتحتل وسط الرقعة.',
        en: 'Push your king pawn two squares to seize the center.',
      },
    },
    {
      san: 'e5',
      style: 'balanced',
      explanation: {
        ar: 'رد متماثل في الوسط.',
        en: 'Symmetrical central reply.',
      },
    },
    {
      san: 'Nf3',
      style: 'balanced',
      explanation: {
        ar: 'تطوير يهاجم بيدق وسط الأسود.',
        en: 'Develops actively attacking Black’s central pawn.',
      },
      quizHint: {
        ar: 'طوّر حصان جناح الملك مع تهديد بيدق الخصم الوسطي.',
        en: 'Develop your kingside knight while targeting Black’s center pawn.',
      },
    },
    {
      san: 'Nc6',
      style: 'balanced',
      explanation: {
        ar: 'يدافع الأسود عن بيدقه.',
        en: 'Black guards the central pawn.',
      },
    },
    {
      san: 'Bc4',
      style: 'aggressive',
      explanation: {
        ar: 'يصوّب الفيل على نقطة الضعف أمام ملك الأسود.',
        en: 'Targets Black’s fragile kingside pawn directly.',
      },
      quizHint: {
        ar: 'انشر فيل جناح الملك نحو الوتر المهاجم لملك خصمك.',
        en: 'Develop your light-squared bishop actively against Black’s kingside.',
      },
    },
    {
      san: 'Nf6',
      style: 'aggressive',
      explanation: {
        ar: 'دفاع الحصانين: يهاجم بيدق وسط الأبيض بدلاً من تقليد الفيل.',
        en: 'The Two Knights Defense: counters against White’s central pawn directly.',
      },
    },
  ],
  lines: [
    {
      lineId: 'italian-two-knights-ng5',
      title: {
        ar: 'الهجوم المباشر بالحصان (4. Ng5)',
        en: 'Direct Knight Attack (4. Ng5)',
      },
      whiteSystemLabel: {
        ar: '4. Ng5 الحادة',
        en: '4. Ng5 Sharp',
      },
      blackStyle: 'aggressive',
      summary: {
        ar: 'أشد تحدٍّ نظري يكسب بيدقاً حقيقياً ويفرض على الأسود دفاعاً دقيقاً للغاية.',
        en: 'The most concrete theoretical test, winning a real pawn and demanding exact compensation from Black.',
      },
      moves: [
        {
          san: 'Ng5',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الهجوم المباشر: تهديد مضاعف على نقطة الضعف يختبر حفظ الأسود التكتيكي.',
            en: 'Direct attack: immediately double-attacks the weak pawn demanding precise defense.',
          },
          explanation: {
            ar: 'تهديد صاعق على أضعف نقطة في جيش الأسود.',
            en: 'Fierce double attack aimed straight at Black’s weakest square.',
          },
          quizHint: {
            ar: 'اقفز بحصانك المطور للأمام لتضاعف الهجوم على نقطة ضعف خصمك.',
            en: 'Jump your developed knight forward to double-attack Black’s fragile kingside pawn.',
          },
        },
        {
          san: 'd5',
          style: 'tactical',
          explanation: {
            ar: 'الدفاع الإجباري الوحيد الذي يقطع وتر الفيل الأبيض.',
            en: 'The only principled defense, blocking the bishop’s attack.',
          },
        },
        {
          san: 'exd5',
          style: 'balanced',
          explanation: {
            ar: 'يكسب الأبيض البيدق الوسطي ويطالب بالحصان.',
            en: 'Wins the pawn while attacking Black’s knight.',
          },
          quizHint: {
            ar: 'التقط بيدق الوسط الذي اعترض وتر فيلك لتكسب البيدق.',
            en: 'Capture the blocking pawn to pocket material and attack the knight.',
          },
        },
        {
          san: 'Na5',
          style: 'tactical',
          explanation: {
            ar: 'الخط الرئيسي: يهاجم الأسود الفيل الأبيض مضحياً بالبيدق مقابل النشاط.',
            en: 'Mainline counterattack kicking White’s bishop for active compensation.',
          },
        },
        {
          san: 'Bb5+',
          style: 'tactical',
          explanation: {
            ar: 'كش مزعج يجبر الأسود على التنازل عن بيدق إضافي أو إرباك التنسيق.',
            en: 'A forcing check that keeps Black scrambling to untangle.',
          },
          quizHint: {
            ar: 'تجنّب التراجع السلبي ووجّه فيلك المهدد بكش مزعج لملك خصمك.',
            en: 'Sidestep the attack by delivering a sharp check with your bishop.',
          },
        },
        {
          san: 'c6',
          style: 'tactical',
          explanation: {
            ar: 'يعترض الأسود الكش.',
            en: 'Black blocks the check with a pawn.',
          },
        },
        {
          san: 'dxc6',
          style: 'balanced',
          explanation: {
            ar: 'يلتقط الأبيض البيدق مبقياً الضغط قائماً.',
            en: 'Grabs the pawn keeping tension sharp.',
          },
          quizHint: {
            ar: 'بادل بيدقك المتقدم بالبيدق الذي اعترض الكش.',
            en: 'Capture the blocking pawn with your advanced central pawn.',
          },
        },
        {
          san: 'bxc6',
          style: 'tactical',
          explanation: {
            ar: 'يستعيد الأسود ويهجم على الفيل.',
            en: 'Recaptures while kicking White’s bishop.',
          },
        },
        {
          san: 'Be2',
          style: 'solid',
          explanation: {
            ar: 'الانسحاب العصري الأمتن الذي يجهز لطرد الحصان والعودة للتطوير.',
            en: 'The modern safest retreat preparing to kick Black’s flank knight back.',
          },
          quizHint: {
            ar: 'تراجع بالفيل المهدد إلى مربع آمن يحرس جناح الملك.',
            en: 'Tuck your attacked bishop safely back toward your kingside.',
          },
        },
        {
          san: 'h6',
          style: 'aggressive',
          explanation: {
            ar: 'يطالب الأسود الحصان المتقدم فوراً.',
            en: 'Black questions the invading knight.',
          },
        },
        {
          san: 'Nf3',
          style: 'solid',
          explanation: {
            ar: 'يعود الحصان إلى مكانه المثالي والأبيض متقدم ببيدق كامل وموقف متين.',
            en: 'Drops calmly back to its best post, staying a clean pawn ahead.',
          },
          quizHint: {
            ar: 'تراجع بحصانك المهدد إلى مربعه الكلاسيكي لتحتفظ بالبيدق الإضافي.',
            en: 'Return your attacked knight to its natural post while keeping the extra pawn.',
          },
        },
      ],
    },
    {
      lineId: 'italian-two-knights-d3',
      title: {
        ar: 'التحول الاستراتيجي المرن (4. d3)',
        en: 'Modern Positional Approach (4. d3)',
      },
      whiteSystemLabel: {
        ar: '4. d3 الهادئة',
        en: '4. d3 Positional',
      },
      blackStyle: 'positional',
      summary: {
        ar: 'حماية البيدق الوسطي والتحول بأناقة إلى خطط البيانيسيمو العميقة الخالية من المخاطر.',
        en: 'Calmly protect the center and glide smoothly into risk-free Italian maneuvering.',
      },
      moves: [
        {
          san: 'd3',
          style: 'solid',
          branchChoiceSummary: {
            ar: 'الخيار الاستراتيجي: يتجنب التعقيد النظري ويدعم الوسط بثبات طويل النفس.',
            en: 'Positional choice: avoids wild theory and protects the center smoothly.',
          },
          explanation: {
            ar: 'يحمي بيدق الوسط ويفتح طريق فيل جناح الوزير بسلاسة.',
            en: 'Defends the central pawn cleanly while opening lines for the bishop.',
          },
          quizHint: {
            ar: 'ادعم بيدقك الوسطي المهدد بخطوة هادئة تفتح الطريق لفيلك.',
            en: 'Defend your attacked central pawn with a quiet pawn step freeing your bishop.',
          },
        },
        {
          san: 'Bc5',
          style: 'balanced',
          explanation: {
            ar: 'يدخل الأسود خطوط الإيطالي الهادئة.',
            en: 'Black settles into familiar Italian setups.',
          },
        },
        {
          san: 'c3',
          style: 'positional',
          explanation: {
            ar: 'تهيئة كلاسيكية لملاذ الفيل والضربة الوسطية المستقبلية.',
            en: 'Creates a bishop retreat while preparing central play.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح خطوة واحدة للتحضير للسيطرة الوسطية.',
            en: 'Make a modest queenside pawn step to prepare maneuvering.',
          },
        },
        {
          san: 'd6',
          style: 'solid',
          explanation: {
            ar: 'يثبّت الأسود وسطه.',
            en: 'Black solidifies the center.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يبيّت الأبيض مبكراً.',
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
            ar: 'يجهز الأسود مأوى آمناً لفيله.',
            en: 'Prepares a retreat square for the bishop.',
          },
        },
        {
          san: 'Bb3',
          style: 'positional',
          explanation: {
            ar: 'يسحب الفيل بحكمة قبل تعرضه للمطاردة.',
            en: 'Steps back proactively keeping diagonal strength.',
          },
          quizHint: {
            ar: 'اسحب فيلك النشيط للخلف بخطوة وقائية لتحفظ الوتر القوي.',
            en: 'Tuck your bishop back proactively to preserve its strong diagonal.',
          },
        },
        {
          san: 'Ba7',
          style: 'positional',
          explanation: {
            ar: 'يتراجع فيل الأسود بالمثل.',
            en: 'Black echoes the retreat.',
          },
        },
        {
          san: 'Nbd2',
          style: 'solid',
          explanation: {
            ar: 'تحضير أنيق لإعادة توجيه الحصان نحو جناح الملك.',
            en: 'Classic flexible knight deployment ready to maneuver kingside.',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير بخطوة مرنة تمهد لنقله نحو الوسط أو الجناح.',
            en: 'Develop your queenside knight flexibly to prepare future maneuvering.',
          },
        },
        {
          san: 'O-O',
          style: 'solid',
          explanation: {
            ar: 'يكمل الأسود التبييت.',
            en: 'Black castles safely.',
          },
        },
        {
          san: 'h3',
          style: 'solid',
          explanation: {
            ar: 'يمنع ربط الحصان مستقبلاً ويدخل وسط دور غني بالخطط.',
            en: 'Prophylactically curbs pins entering a rich strategic middlegame.',
          },
          quizHint: {
            ar: 'امنع ربط حصانك بخطوة وقائية قصيرة على طرف جناح الملك.',
            en: 'Prevent pinning moves on your knight with a quiet flank pawn step.',
          },
        },
      ],
    },
    {
      lineId: 'italian-two-knights-d4',
      title: {
        ar: 'الكسر التكتيكي المباشر (4. d4)',
        en: 'Tactical Gambit Break (4. d4)',
      },
      whiteSystemLabel: {
        ar: '4. d4 التكتيكية',
        en: '4. d4 Tactical',
      },
      blackStyle: 'tactical',
      summary: {
        ar: 'فتح عمود الملك الخاطف لاصطياد الملك الأسود أو استرداد البيدق بهجوم ساحق.',
        en: 'Rip open the central file immediately to exploit Black’s uncastled king.',
      },
      moves: [
        {
          san: 'd4',
          style: 'aggressive',
          branchChoiceSummary: {
            ar: 'الكسر التكتيكي: يفتح الخطوط فوراً لمهاجمة ملك الأسود قبل أن يبيّت.',
            en: 'Tactical break: blasts open the center instantly against Black’s uncastled king.',
          },
          explanation: {
            ar: 'يفتح الوسط بسرعة هائلة مقابل تضحية محتملة.',
            en: 'Cracks open lines rapidly to seize attacking momentum.',
          },
          quizHint: {
            ar: 'اضرب وسط الرقعة فوراً لفتح الخطوط قبل أن يؤمّن خصمك ملكه.',
            en: 'Break open the center immediately while Black’s king stays uncastled.',
          },
        },
        {
          san: 'exd4',
          style: 'balanced',
          explanation: {
            ar: 'يفتح الأسود العمود الوسطي.',
            en: 'Black captures opening the central file.',
          },
        },
        {
          san: 'O-O',
          style: 'aggressive',
          explanation: {
            ar: 'يحضر الرخ فوراً للنزول على عمود ملك الأسود المكشوف.',
            en: 'Readies the rook directly for the open central file.',
          },
          quizHint: {
            ar: 'أمّن ملكك بالتبييت القصير ليكون رخك جاهزاً لاحتلال العمود المفتوح.',
            en: 'Castle short rapidly to unleash your rook down the open file.',
          },
        },
        {
          san: 'Nxe4',
          style: 'aggressive',
          explanation: {
            ar: 'يطمع الأسود ببيدق الوسط مع تأخر خطير في التبييت.',
            en: 'Black snatches the central pawn, risking tactical disaster.',
          },
        },
        {
          san: 'Re1',
          style: 'aggressive',
          explanation: {
            ar: 'ربط صاعق للحصان مع الملك! يربك كل حسابات الأسود.',
            en: 'Devastating pin along the open file pinning the knight right to the king!',
          },
          quizHint: {
            ar: 'اربط حصان خصمك بالملك عبر وضع رخك في العمود المفتوح.',
            en: 'Pin Black’s knight straight to the king using your rook.',
          },
        },
        {
          san: 'd5',
          style: 'tactical',
          explanation: {
            ar: 'الرد الوحيد الذي يحمي الحصان ويهاجم الفيل الأبيض.',
            en: 'The only reply supporting the knight while attacking White’s bishop.',
          },
        },
        {
          san: 'Bxd5',
          style: 'tactical',
          explanation: {
            ar: 'تضحية بارعة تشتت حماية الحصان وتستغل الربط على العمود.',
            en: 'Brilliant tactical capture exploiting the absolute pin down the file.',
          },
          quizHint: {
            ar: 'التقط البيدق الذي يدعم الحصان مستغلاً الربط الكامل على الملك.',
            en: 'Snatch the pawn defending the knight by exploiting the pin down the file.',
          },
        },
        {
          san: 'Qxd5',
          style: 'tactical',
          explanation: {
            ar: 'تستعيد الوزيرة الفيل، لكنها تنكشف لضربة قاتلة.',
            en: 'Black accepts the bishop, opening up to a forceful tactical strike.',
          },
        },
        {
          san: 'Nc3',
          style: 'aggressive',
          explanation: {
            ar: 'يطور الحصان مهاجماً الوزير والحصان المربوط في ضربة واحدة مزدوجة!',
            en: 'Develops with a crusher hitting the queen while piling up on the pinned knight!',
          },
          quizHint: {
            ar: 'طوّر حصان جناح الوزير لمهاجمة وزير خصمك واستغلال الربط التكتيكي.',
            en: 'Develop your queenside knight attacking the queen to pile onto the pin.',
          },
        },
        {
          san: 'Qa5',
          style: 'tactical',
          explanation: {
            ar: 'يهرب الوزير محافظاً على حماية الحصان.',
            en: 'The queen retreats trying to keep contact with the pinned knight.',
          },
        },
        {
          san: 'Nxe4',
          style: 'tactical',
          explanation: {
            ar: 'يستعيد الأبيض القطعة مع تهديد كش مكشوف فتاك وتفوق هائل في النشاط.',
            en: 'Regains the piece with terrifying discovered-check threats and overwhelming initiative.',
          },
          quizHint: {
            ar: 'التقط الحصان المربوط الآن لتهيّئ لكش مكشوف مدمر.',
            en: 'Capture the pinned knight now to unleash devastating discovered-check threats.',
          },
        },
      ],
    },
  ],
});

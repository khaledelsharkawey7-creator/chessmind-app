import { AppLanguage } from '../types/chess';

export type OpeningPerspective = 'user' | 'opponent' | 'neutral';

export interface OpeningPersonalityCopy {
  userAr: string;
  userEn: string;
  opponentAr: string;
  opponentEn: string;
  neutralAr: string;
  neutralEn: string;
}

export interface OpeningPersonalityEntry {
  key: string;
  nameAr: string;
  nameEn: string;
  copy: OpeningPersonalityCopy;
}

/**
 * Normalizes a SAN move string for opening sequence matching
 * (strips check/mate/annotation glyphs like +, #, !, ?).
 */
export function normalizeOpeningSan(san: string): string {
  return san.trim().replace(/[+#!?]+$/g, '');
}

/**
 * Builds the normalized opening prefix key from ply 1..currentPly.
 */
export function buildOpeningSequenceKey(moveHistorySan: string[]): string {
  return moveHistorySan.map(normalizeOpeningSan).filter(Boolean).join(' ');
}

/**
 * Compact built-in Opening Personality Dictionary (45 major openings & defining replies, plies 1–10).
 * Every entry provides vivid, natural, perspective-aware Arabic (Modern Standard) & English copy.
 */
export const OPENING_PERSONALITY_DICTIONARY: Record<string, OpeningPersonalityEntry> = {
  // ===== 1st Move Openings =====
  'e4': {
    key: 'e4',
    nameAr: 'بداية بيدق الملك',
    nameEn: "King's Pawn Opening",
    copy: {
      userAr: 'بداية كلاسيكية هجومية (e4) تسيطر بها مباشرة على الوسط وتفتح الطريق سريعاً للوزير والفيل.',
      userEn: 'A classic, ambitious start (e4) — you claim the center right away and open lines for your queen and bishop.',
      opponentAr: 'اختار الخصم بداية هجومية كلاسيكية (e4) يسيطر بها على الوسط ويفتح خطوط قطعه مبكراً.',
      opponentEn: 'Your opponent opens aggressively with e4, claiming central space and freeing the queen and bishop immediately.',
      neutralAr: 'بداية كلاسيكية هجومية (e4) تسيطر مباشرة على الوسط وتفتح الطريق سريعاً للوزير والفيل.',
      neutralEn: 'A classic, aggressive start (e4) claiming central control and opening lines for the queen and bishop.',
    },
  },
  'd4': {
    key: 'd4',
    nameAr: 'بداية بيدق الوزير',
    nameEn: "Queen's Pawn Opening",
    copy: {
      userAr: 'بداية استراتيجية صلبة (d4) تمنحك سيطرة محمية على الوسط وتمهّد لمعركة موضعية عميقة.',
      userEn: 'A solid strategic opening (d4) securing a well-defended central foothold and steering toward rich positional play.',
      opponentAr: 'افتتح الخصم بنقلة d4 الصلبة ليفرض سيطرة محمية على الوسط ويبني ضغطاً موضعياً طويل النفس.',
      opponentEn: 'Your opponent opens with the solid d4, staking a protected central claim for a structured positional battle.',
      neutralAr: 'بداية استراتيجية صلبة (d4) تمنح سيطرة محمية على الوسط وتمهّد لمعركة موضعية عميقة.',
      neutralEn: 'A solid strategic start (d4) establishing a protected central claim for a deep positional fight.',
    },
  },
  'c4': {
    key: 'c4',
    nameAr: 'الافتتاح الإنجليزي',
    nameEn: 'English Opening',
    copy: {
      userAr: 'الافتتاح الإنجليزي (c4)! خيار مرن وموضعي تضغط به من الجناح على مربع d5 دون كشف نواياك مبكراً.',
      userEn: 'The English Opening (c4)! A flexible flank setup where you pressure d5 from the side while keeping your options open.',
      opponentAr: 'اختار الخصم الافتتاح الإنجليزي (c4) للضغط غير المباشر على مربع d5 بمرونة عالية.',
      opponentEn: 'Your opponent plays the English Opening (c4), fighting for d5 from the flank with high flexibility.',
      neutralAr: 'الافتتاح الإنجليزي (c4): بداية مرنة من الجناح تضغط على مربع d5 وتفتح مجالاً لتشكيلات متنوعة.',
      neutralEn: 'The English Opening (c4): a flexible flank start fighting for the d5 square from the side.',
    },
  },
  'Nf3': {
    key: 'Nf3',
    nameAr: 'افتتاح ريتي',
    nameEn: 'Réti Opening',
    copy: {
      userAr: 'افتتاح ريتي (Nf3)! أسلوب عصري مرن تراقب به الوسط بالقطع قبل الالتزام بهيكل البيادق.',
      userEn: 'The Réti Opening (Nf3)! A hypermodern, flexible move controlling e5 and d4 with pieces before committing your pawns.',
      opponentAr: 'بدأ الخصم بافتتاح ريتي (Nf3) لمراقبة الوسط بالقطع والحفاظ على مرونة الانتقال بين التفريعات.',
      opponentEn: 'Your opponent begins with the Réti (Nf3), controlling central squares with pieces while keeping flexible transposition options.',
      neutralAr: 'افتتاح ريتي (Nf3): بداية مرنة تسيطر على الوسط بالقطع قبل تحديد هيكل البيادق.',
      neutralEn: 'The Réti Opening (Nf3): a flexible hypermodern start controlling the center with pieces first.',
    },
  },

  // ===== Major Replies to 1.e4 =====
  'e4 e5': {
    key: 'e4 e5',
    nameAr: 'المباراة المفتوحة',
    nameEn: 'Open Game',
    copy: {
      userAr: 'رد كلاسيكي مباشر (e5) تقابل به الوسط بالوسط وتعلن استعدادك لمعركة مفتوحة وسريعة الانتشار.',
      userEn: 'A classical, principled reply (e5) meeting fire with fire in the center and inviting an open tactical battle.',
      opponentAr: 'ردّ الخصم بنقلة e5 الكلاسيكية ليتقاسم السيطرة على الوسط ويدخلك في معركة مفتوحة.',
      opponentEn: 'Your opponent meets e4 head-on with e5, contesting the center directly and inviting an open tactical fight.',
      neutralAr: 'المباراة المفتوحة (1.e4 e5): تحدٍّ كلاسيكي مباشر في الوسط يمهّد لنشر سريع ولعب حيوي.',
      neutralEn: 'The Open Game (1.e4 e5): a principled classical contest for the center promising active piece play.',
    },
  },
  'e4 c5': {
    key: 'e4 c5',
    nameAr: 'الدفاع الصقلي',
    nameEn: 'Sicilian Defense',
    copy: {
      userAr: 'الدفاع الصقلي (c5)! خيار حاد يكسر التماثل منذ النقلة الأولى، تقاتل به على مربع d4 وتفتح الطريق لهجوم مضاد شرس على جناح الوزير.',
      userEn: 'The Sicilian Defense (c5)! A sharp, asymmetrical fight for d4 that sets up aggressive queenside counterplay from move one.',
      opponentAr: 'اختار الخصم الدفاع الصقلي (c5) لكسر التماثل والقتال على مربع d4؛ توقّع منه هجوماً مضاداً حاداً على جناح الوزير.',
      opponentEn: 'Your opponent chooses the Sicilian Defense (c5) to break symmetry and fight for d4 — expect sharp queenside counterplay.',
      neutralAr: 'الدفاع الصقلي (c5)! خيار حاد يكسر التماثل منذ النقلة الأولى ويقاتل على مربع d4 تمهيداً لهجوم مضاد على جناح الوزير.',
      neutralEn: 'The Sicilian Defense (c5)! A sharp, asymmetrical battle for d4 preparing ambitious queenside counterplay.',
    },
  },
  'e4 e6': {
    key: 'e4 e6',
    nameAr: 'الدفاع الفرنسي',
    nameEn: 'French Defense',
    copy: {
      userAr: 'الدفاع الفرنسي (e6)! اختيار صلب وعملي تحضّر به لدفع d5 والضغط المنهجي على سلسلة بيادق الوسط.',
      userEn: 'The French Defense (e6)! A resilient, counterattacking structure preparing d5 to challenge the white center.',
      opponentAr: 'دخل الخصم في الدفاع الفرنسي (e6) محضّراً لنقلة d5 الصلبة وهجوم مضاد على مركزك.',
      opponentEn: 'Your opponent enters the French Defense (e6), preparing a sturdy d5 counterstrike against your center.',
      neutralAr: 'الدفاع الفرنسي (e6): بنية صلبة تحضّر لدفع d5 وخلق صراع استراتيجي على سلاسل البيادق.',
      neutralEn: 'The French Defense (e6): a sturdy structure preparing d5 and a strategic pawn-chain struggle.',
    },
  },
  'e4 c6': {
    key: 'e4 c6',
    nameAr: 'دفاع كارو-كان',
    nameEn: 'Caro-Kann Defense',
    copy: {
      userAr: 'دفاع كارو-كان (c6)! اختيار هادئ ومتماسك يمهّد لـ d5 مع إبقاء فيل المربعات الفاتحة حراً وخارج سلسلة البيادق.',
      userEn: 'The Caro-Kann Defense (c6)! A rock-solid setup preparing d5 while keeping your light-squared bishop free to develop.',
      opponentAr: 'اختار الخصم دفاع كارو-كان (c6) المتين لتحضير d5 مع هيكل بيادق نظيف ومقاوم للضغط.',
      opponentEn: 'Your opponent plays the solid Caro-Kann (c6), preparing d5 with a healthy pawn structure and an active light-squared bishop.',
      neutralAr: 'دفاع كارو-كان (c6): دفاع متين يمهّد لنقلة d5 دون حبس فيل المربعات الفاتحة.',
      neutralEn: 'The Caro-Kann Defense (c6): a rock-solid defense preparing d5 without blocking the light-squared bishop.',
    },
  },
  'e4 d5': {
    key: 'e4 d5',
    nameAr: 'الدفاع الإسكندنافي',
    nameEn: 'Scandinavian Defense',
    copy: {
      userAr: 'الدفاع الإسكندنافي (d5)! تحدٍّ فوري وجريء لبيدق الوسط يكسر خطط الأبيض المعتادة منذ النقلة الأولى.',
      userEn: 'The Scandinavian Defense (d5)! An immediate, direct strike at the e4 pawn forcing early central clarity.',
      opponentAr: 'فاجأك الخصم بالدفاع الإسكندنافي (d5) متحدياً بيدقك في e4 مباشرة منذ النقلة الأولى.',
      opponentEn: 'Your opponent strikes immediately with the Scandinavian Defense (d5), challenging your e4 pawn on move one.',
      neutralAr: 'الدفاع الإسكندنافي (d5): تحدٍّ فوري لبيدق e4 يفرض تصفية مبكرة في الوسط.',
      neutralEn: 'The Scandinavian Defense (d5): an immediate central challenge to e4 forcing early simplification.',
    },
  },
  'e4 d6': {
    key: 'e4 d6',
    nameAr: 'دفاع بيرك',
    nameEn: 'Pirc Defense',
    copy: {
      userAr: 'دفاع بيرك (d6)! أسلوب ديناميكي تدعو به الأبيض لبناء وسط واسع ثم تنقضّ عليه لاحقاً بالقطع والفيل على القطر الطويل.',
      userEn: 'The Pirc Defense (d6)! A hypermodern invitation letting White build a center that you plan to undermine dynamically.',
      opponentAr: 'لجأ الخصم إلى دفاع بيرك (d6) المرن، مستعداً لترك الوسط لك مؤقتاً قبل شنّ هجوم مضاد من الأجنحة.',
      opponentEn: 'Your opponent adopts the flexible Pirc Defense (d6), allowing you central space with plans to counterattack later.',
      neutralAr: 'دفاع بيرك (d6): دفاع ديناميكي يمهّد لنشر الفيل على g7 والانقضاض لاحقاً على الوسط.',
      neutralEn: 'The Pirc Defense (d6): a dynamic hypermodern defense preparing a kingside fianchetto and central counterplay.',
    },
  },
  'e4 g6': {
    key: 'e4 g6',
    nameAr: 'الدفاع الحديث',
    nameEn: 'Modern Defense',
    copy: {
      userAr: 'الدفاع الحديث (g6)! اختيار مرن ومشاكس يجهّز الفيل للقطر الطويل g7 للضغط البعيد على الوسط وجناح الوزير.',
      userEn: 'The Modern Defense (g6)! A provocative, flexible setup preparing a powerful fianchetto bishop on g7.',
      opponentAr: 'اختار الخصم الدفاع الحديث (g6) ليضع فيله على القطر الطويل ويحارب الوسط عن بُعد.',
      opponentEn: 'Your opponent chooses the Modern Defense (g6), preparing a long-diagonal bishop on g7 to snipe at your center.',
      neutralAr: 'الدفاع الحديث (g6): إعداد مرن يعتمد على فيل القطر الطويل g7 للضغط على الوسط.',
      neutralEn: 'The Modern Defense (g6): a flexible hypermodern setup relying on the g7 bishop to pressure the center.',
    },
  },
  'e4 Nf6': {
    key: 'e4 Nf6',
    nameAr: 'دفاع أليخين',
    nameEn: "Alekhine's Defense",
    copy: {
      userAr: 'دفاع أليخين (Nf6)! نقلة مستفزة تستدرج بيادق الأبيض للتقدم المفرط حتى تصبح هدفاً لهجومك المضاد.',
      userEn: "Alekhine's Defense (Nf6)! A provocative counterattacking line luring White's pawns forward to become targets.",
      opponentAr: 'لعب الخصم دفاع أليخين (Nf6) لاستدراج بيادقك نحو التقدم الزائد ثم مهاجمتها لاحقاً.',
      opponentEn: "Your opponent plays Alekhine's Defense (Nf6), tempting your central pawns to overextend.",
      neutralAr: 'دفاع أليخين (Nf6): اختيار جريء يستدرج بيادق الوسط للتقدم بهدف تقويضها لاحقاً.',
      neutralEn: "Alekhine's Defense (Nf6): an audacious hypermodern defense inviting central pawns forward to attack them later.",
    },
  },

  // ===== Sicilian Sub-Lines =====
  'e4 c5 Nc3': {
    key: 'e4 c5 Nc3',
    nameAr: 'الصقلي المغلق',
    nameEn: 'Closed Sicilian',
    copy: {
      userAr: 'الصقلي المغلق (Nc3)! تتجنب به حدة الخطوط النظرية المفتوحة وتحضّر لهجوم متدرج وهادئ على جناح الملك.',
      userEn: 'The Closed Sicilian (Nc3)! You sidestep sharp Open Sicilian theory and steer toward a methodical kingside attack.',
      opponentAr: 'اختار الخصم الصقلي المغلق (Nc3) لتفادي المعارك النظرية الحادة والبناء التدريجي على جناح الملك.',
      opponentEn: 'Your opponent chooses the Closed Sicilian (Nc3), avoiding sharp Open theory to build a slower kingside buildup.',
      neutralAr: 'الصقلي المغلق (Nc3): مسار استراتيجي يبتعد عن تعقيدات الصقلي المفتوح لصالح بناء هادئ.',
      neutralEn: 'The Closed Sicilian (Nc3): a strategic alternative steering away from sharp Open Sicilian theory.',
    },
  },
  'e4 c5 c3': {
    key: 'e4 c5 c3',
    nameAr: 'صقلي ألابين',
    nameEn: 'Sicilian Alapin',
    copy: {
      userAr: 'تفريع ألابين (c3)! رد عملي ومباشر تحضّر به لبناء وسط بيادق قوي عبر d4 وتفادي خطوط الصقلي المرهقة.',
      userEn: 'The Alapin Sicilian (c3)! A practical, principled line preparing a strong d4 pawn center.',
      opponentAr: 'لجأ الخصم إلى تفريع ألابين (c3) لبناء وسط قوي بنقلة d4 والحد من نشاطك الصقلي المعتاد.',
      opponentEn: 'Your opponent plays the Alapin (c3), aiming to establish a classic pawn center with d4.',
      neutralAr: 'صقلي ألابين (c3): خطة عملية تهدف إلى دفع d4 وبناء وسط كلاسيكي متماسك.',
      neutralEn: 'The Sicilian Alapin (c3): a practical plan aiming to build a classical pawn center with d4.',
    },
  },
  'e4 c5 Nf3 d6 d4': {
    key: 'e4 c5 Nf3 d6 d4',
    nameAr: 'الصقلي المفتوح',
    nameEn: 'Open Sicilian',
    copy: {
      userAr: 'الصقلي المفتوح (d4)! تفتح الخطوط في الوسط فوراً وتكسب مساحة ونشاطاً سريعاً لقطعك في معركة شرسة.',
      userEn: 'The Open Sicilian (d4)! You blast open the center right away, trading into rapid piece activity and attacking chances.',
      opponentAr: 'فتح الخصم الصقلي بنقلة d4 الحادة بحثاً عن مساحة واسعة وانتشار هجومي سريع.',
      opponentEn: 'Your opponent enters the Open Sicilian (d4), seizing space and aiming for rapid attacking development.',
      neutralAr: 'الصقلي المفتوح (d4): تفجير مبكر للوسط يعد بمعركة تكتيكية عالية الإيقاع.',
      neutralEn: 'The Open Sicilian (d4): an ambitious central break promising a high-voltage tactical battle.',
    },
  },
  'e4 c5 Nf3 Nc6 d4': {
    key: 'e4 c5 Nf3 Nc6 d4',
    nameAr: 'الصقلي المفتوح',
    nameEn: 'Open Sicilian',
    copy: {
      userAr: 'الصقلي المفتوح (d4)! تقتحم الوسط مباشرة وتفتح الأعمدة لقطعك بحثاً عن المبادرة.',
      userEn: 'The Open Sicilian (d4)! You crack the center open immediately to seize space and rapid piece activity.',
      opponentAr: 'دخل الخصم في الصقلي المفتوح بنقلة d4 بحثاً عن لعب مفتوح وضغط سريع على موقفك.',
      opponentEn: 'Your opponent opens the Sicilian with d4, pushing for open lines and fast piece development.',
      neutralAr: 'الصقلي المفتوح (d4): نقلة طموحة تفتح الوسط وتمنح المباراة طابعاً تكتيكياً حاداً.',
      neutralEn: 'The Open Sicilian (d4): an energetic central strike kicking off a sharp tactical fight.',
    },
  },
  'e4 c5 Nf3 e6 d4': {
    key: 'e4 c5 Nf3 e6 d4',
    nameAr: 'الصقلي المفتوح',
    nameEn: 'Open Sicilian',
    copy: {
      userAr: 'الصقلي المفتوح (d4)! تفكّك الوسط مبكراً لتمنح قطعك حرية حركة كاملة وضغطاً هجومياً.',
      userEn: 'The Open Sicilian (d4)! Breaking open the center right away for space and free-flowing piece activity.',
      opponentAr: 'فتح الخصم الوسط بنقلة d4 في الصقلي المفتوح باحثاً عن مبادرة هجومية مبكرة.',
      opponentEn: 'Your opponent enters the Open Sicilian with d4, seeking early space and attacking momentum.',
      neutralAr: 'الصقلي المفتوح (d4): فتح مباشر للوسط يقود إلى صراع ديناميكي غني بالفرص.',
      neutralEn: 'The Open Sicilian (d4): a direct central opening leading to a rich dynamic struggle.',
    },
  },
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6': {
    key: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    nameAr: 'صقلي نايدورف',
    nameEn: 'Sicilian Najdorf',
    copy: {
      userAr: 'صقلي نايدورف (a6)! ملك الدفاعات الحادة — تغلق مربع b5 أمام قطع الأبيض وتستعد لهجوم مضاد مرن عبر e5 أو b5.',
      userEn: 'The Sicilian Najdorf (a6)! The king of sharp defenses — guarding b5 and preparing dynamic counterplay with e5 or b5.',
      opponentAr: 'دخل الخصم في صقلي نايدورف الشهير (a6) ليمنع b5 ويجهّز لهجوم مضاد شرس في الوسط أو جناح الوزير.',
      opponentEn: 'Your opponent unveils the famous Sicilian Najdorf (a6), covering b5 and gearing up for fierce counterplay.',
      neutralAr: 'صقلي نايدورف (a6): أحد أشرس تفريعات الشطرنج؛ يؤمّن مربع b5 ويمهّد للعب مضاد ديناميكي.',
      neutralEn: 'The Sicilian Najdorf (a6): one of chess\'s sharpest battlegrounds, guarding b5 and preparing dynamic counterplay.',
    },
  },
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6': {
    key: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
    nameAr: 'صقلي التنين',
    nameEn: 'Sicilian Dragon',
    copy: {
      userAr: 'صقلي التنين (g6)! اختيار ناري تضع به فيل التنين على القطر الطويل h8-a1 لتشعل سباق هجوم متبادل.',
      userEn: 'The Sicilian Dragon (g6)! A fiery choice preparing the monster g7 bishop to breathe fire down the long diagonal.',
      opponentAr: 'أطلق الخصم صقلي التنين (g6) ليضع فيله على القطر الطويل — استعد لسباق هجومي حاد على جناحين متعاكسين.',
      opponentEn: 'Your opponent enters the fiery Sicilian Dragon (g6), unleashing the g7 bishop for an all-out attacking race.',
      neutralAr: 'صقلي التنين (g6): تفريع ناري يُعدّ فيل المربعات السوداء للسيطرة على القطر الطويل h8-a1.',
      neutralEn: 'The Sicilian Dragon (g6): a razor-sharp variation unleashing the dark-squared bishop down the long diagonal.',
    },
  },
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5': {
    key: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5',
    nameAr: 'صقلي سفيشنيكوف',
    nameEn: 'Sicilian Sveshnikov',
    copy: {
      userAr: 'صقلي سفيشنيكوف (e5)! نقلة ديناميكية جريئة تطرد الحصان وتقبل بضعف d5 مقابل نشاط قطعة عالٍ وهجوم مضاد قوي.',
      userEn: 'The Sicilian Sveshnikov (e5)! A bold, dynamic thrust kicking the knight and trading the d5 square for fierce activity.',
      opponentAr: 'لعب الخصم صقلي سفيشنيكوف الجريء (e5) مطارداً حصانك ومستعداً لمعركة اختلالات عميقة.',
      opponentEn: 'Your opponent plays the ambitious Sveshnikov (e5), kicking your knight and embracing an imbalanced tactical fight.',
      neutralAr: 'صقلي سفيشنيكوف (e5): اندفاع جريء يقبل باختلال هيكلي مقابل مبادرة نشطة وفرص هجوم مضاد.',
      neutralEn: 'The Sicilian Sveshnikov (e5): a dynamic thrust accepting structural concessions for energetic piece play.',
    },
  },

  // ===== French & Caro-Kann Sub-Lines =====
  'e4 e6 d4 d5 e5': {
    key: 'e4 e6 d4 d5 e5',
    nameAr: 'الفرنسي المتقدم',
    nameEn: 'French Advance',
    copy: {
      userAr: 'التفريع المتقدم في الفرنسي (e5)! تكسب مساحة واسعة وتضيّق الخناق على قطع الأسود وتفتح المجال لهجوم على جناح الملك.',
      userEn: 'The French Advance (e5)! You claim ambitious space, cramping Black\'s kingside and setting up an attack.',
      opponentAr: 'دفع الخصم e5 في الفرنسي المتقدم ليكسب المساحة ويقيّد انتشارك؛ ردّك المعتاد سيكون تقويض السلسلة عبر c5.',
      opponentEn: 'Your opponent pushes e5 in the French Advance to seize space — undermining the chain with c5 is your key counterplay.',
      neutralAr: 'التفريع المتقدم في الدفاع الفرنسي (e5): كسب مساحة في الوسط وإغلاق الموقف لصالح صراع على سلاسل البيادق.',
      neutralEn: 'The French Advance (e5): seizing central space and locking the structure into a pawn-chain battle.',
    },
  },
  'e4 c6 d4 d5 e5': {
    key: 'e4 c6 d4 d5 e5',
    nameAr: 'كارو-كان المتقدم',
    nameEn: 'Caro-Kann Advance',
    copy: {
      userAr: 'تفريع كارو-كان المتقدم (e5)! تفرض مساحة واسعة وتمنع حصان الأسود من مربعه المفضل f6.',
      userEn: 'The Caro-Kann Advance (e5)! You claim central space and deny Black\'s knight its natural f6 square.',
      opponentAr: 'لعب الخصم كارو-كان المتقدم (e5) ليكسب المساحة ويقيّد مربع f6، مما يمنحك فرصة إخراج فيل c8 بحرية.',
      opponentEn: 'Your opponent chooses the Caro-Kann Advance (e5) to gain space, giving your light-squared bishop room to step out.',
      neutralAr: 'كارو-كان المتقدم (e5): كسب مساحة في الوسط ومحاولة تقييد انتشار جناح الملك الأسود.',
      neutralEn: 'The Caro-Kann Advance (e5): claiming space and restricting the black kingside knights.',
    },
  },

  // ===== 1.e4 e5 Classics =====
  'e4 e5 Nf3 Nf6': {
    key: 'e4 e5 Nf3 Nf6',
    nameAr: 'دفاع بتروف',
    nameEn: "Petrov's Defense",
    copy: {
      userAr: 'دفاع بتروف (Nf6)! ردّ صلب ومتماثل تهاجم به بيدق e4 مباشرة لتقليص فرص الأبيض الهجومية منذ البداية.',
      userEn: "Petrov's Defense (Nf6)! A rock-solid, counterattacking reply hitting e4 right away to neutralize White's initiative.",
      opponentAr: 'اختار الخصم دفاع بتروف الصلب (Nf6) مهاجماً بيدقك في e4 بحثاً عن توازن هادئ وصلب.',
      opponentEn: "Your opponent plays the solid Petrov's Defense (Nf6), counterattacking your e4 pawn immediately.",
      neutralAr: 'دفاع بتروف (Nf6): اختيار متماسك يردّ على الهجوم بهجوم مضاد فوري على بيدق e4.',
      neutralEn: "Petrov's Defense (Nf6): a sturdy symmetrical reply answering the attack on e5 with an immediate hit on e4.",
    },
  },
  'e4 e5 Nf3 Nc6 Bc4': {
    key: 'e4 e5 Nf3 Nc6 Bc4',
    nameAr: 'الافتتاح الإيطالي',
    nameEn: 'Italian Game',
    copy: {
      userAr: 'الافتتاح الإيطالي (Bc4)! تصوّب فيلك مباشرة نحو نقطة f7 الحساسة وتستعد لتبييت سريع ولعب حيوي في الوسط.',
      userEn: 'The Italian Game (Bc4)! You aim straight at the tender f7 square while preparing rapid castling and lively central play.',
      opponentAr: 'دخل الخصم في الافتتاح الإيطالي (Bc4) مصوّباً فيله نحو مربع f7 الضعيف تمهيداً لضغط مبكر.',
      opponentEn: 'Your opponent enters the Italian Game (Bc4), eyeing the sensitive f7 square and preparing fast development.',
      neutralAr: 'الافتتاح الإيطالي (Bc4): نشر كلاسيكي نشط يضغط على نقطة f7 ويجهّز لتبييت سريع.',
      neutralEn: 'The Italian Game (Bc4): a timeless classical move targeting f7 and accelerating kingside castling.',
    },
  },
  'e4 e5 Nf3 Nc6 Bc4 Bc5': {
    key: 'e4 e5 Nf3 Nc6 Bc4 Bc5',
    nameAr: 'جيوكو بيانو',
    nameEn: 'Giuoco Piano',
    copy: {
      userAr: 'جيوكو بيانو (Bc5)! تنشر فيلك بنشاط على القطر الحساس مقابل f2 وتفتح الباب لمعركة استراتيجية كلاسيكية متوازنة.',
      userEn: 'The Giuoco Piano (Bc5)! An active, balanced reply aiming at f2 and steering toward a rich classical middlegame.',
      opponentAr: 'ردّ الخصم بنقلة Bc5 الكلاسيكية (جيوكو بيانو) ليوازن نشاط فيلك ويضغط على مربع f2.',
      opponentEn: 'Your opponent answers with the classical Giuoco Piano (Bc5), matching your bishop activity and eyeing f2.',
      neutralAr: 'جيوكو بيانو (Bc5): تطور كلاسيكي نشط للفيل يوازن القوى في الافتتاح الإيطالي.',
      neutralEn: 'The Giuoco Piano (Bc5): active classical bishop development balancing the Italian Game.',
    },
  },
  'e4 e5 Nf3 Nc6 Bc4 Nf6': {
    key: 'e4 e5 Nf3 Nc6 Bc4 Nf6',
    nameAr: 'دفاع الحصانين',
    nameEn: 'Two Knights Defense',
    copy: {
      userAr: 'دفاع الحصانين (Nf6)! ردّ نشط ومشاكس تضغط به فوراً على بيدق e4 وتدعو الأبيض لمعركة تكتيكية حادة.',
      userEn: 'The Two Knights Defense (Nf6)! An energetic counterattack hitting e4 immediately and inviting sharp tactical complications.',
      opponentAr: 'لعب الخصم دفاع الحصانين النشط (Nf6) مهاجماً بيدق e4 ومستعداً لخوض تعقيدات تكتيكية مبكرة.',
      opponentEn: 'Your opponent enters the sharp Two Knights Defense (Nf6), counterattacking e4 and inviting early tactics.',
      neutralAr: 'دفاع الحصانين (Nf6): ردّ هجومي يضغط فوراً على بيدق e4 ويفتح الباب لتعقيدات حادة.',
      neutralEn: 'The Two Knights Defense (Nf6): an active counterattack pressing e4 and inviting sharp tactical play.',
    },
  },
  'e4 e5 Nf3 Nc6 Bb5': {
    key: 'e4 e5 Nf3 Nc6 Bb5',
    nameAr: 'الافتتاح الإسباني (روي لوبيز)',
    nameEn: 'Ruy Lopez',
    copy: {
      userAr: 'الافتتاح الإسباني — روي لوبيز (Bb5)! أقوى الأسلحة الكلاسيكية؛ تضغط به على حامي بيدق e5 وتفرض توتراً استراتيجياً طويل الأمد.',
      userEn: 'The Ruy Lopez (Bb5)! One of chess\'s richest weapons, pressuring the defender of e5 for lasting strategic tension.',
      opponentAr: 'اختار الخصم الافتتاح الإسباني — روي لوبيز (Bb5) ليفرض ضغطاً استراتيجياً مستمراً على وسطك وحصان c6.',
      opponentEn: 'Your opponent plays the classic Ruy Lopez (Bb5), putting long-term strategic pressure on your c6 knight and e5 pawn.',
      neutralAr: 'الافتتاح الإسباني — روي لوبيز (Bb5): ضغط كلاسيكي عميق على حامي بيدق e5 يمهّد لصراع استراتيجي طويل.',
      neutralEn: 'The Ruy Lopez (Bb5): classic long-term pressure on the c6 defender of e5, promising deep strategic play.',
    },
  },
  'e4 e5 Nf3 Nc6 Bb5 a6': {
    key: 'e4 e5 Nf3 Nc6 Bb5 a6',
    nameAr: 'دفاع مورفي في روي لوبيز',
    nameEn: 'Ruy Lopez: Morphy Defense',
    copy: {
      userAr: 'دفاع مورفي (a6)! تسأل الفيل الإسباني فوراً عن نواياه وتكسب مرونة لطرده لاحقاً بنقلة b5.',
      userEn: 'The Morphy Defense (a6)! You put the question to the Spanish bishop immediately and gain the option of b5.',
      opponentAr: 'طرح الخصم السؤال على فيلك عبر دفاع مورفي (a6) لكسب مساحة على جناح الوزير.',
      opponentEn: 'Your opponent plays the Morphy Defense (a6), questioning your bishop and preparing queenside space with b5.',
      neutralAr: 'دفاع مورفي (a6): الردّ الأكثر شعبية على روي لوبيز لطرح السؤال مبكراً على الفيل.',
      neutralEn: 'The Morphy Defense (a6): the main reply to the Ruy Lopez, putting the question to the bishop early.',
    },
  },
  'e4 e5 Nf3 Nc6 d4': {
    key: 'e4 e5 Nf3 Nc6 d4',
    nameAr: 'الافتتاح الإسكتلندي',
    nameEn: 'Scotch Game',
    copy: {
      userAr: 'الافتتاح الإسكتلندي (d4)! تقتحم الوسط مبكراً لتفكيك هيكل الأسود وكسب حرية حركة واسعة لقطعك.',
      userEn: 'The Scotch Game (d4)! An energetic early central strike breaking the tension immediately for open piece play.',
      opponentAr: 'فاجأك الخصم بالافتتاح الإسكتلندي (d4) مقتحماً الوسط مبكراً لفتح الخطوط سريعاً.',
      opponentEn: 'Your opponent opens the center right away with the Scotch Game (d4), pushing for rapid open play.',
      neutralAr: 'الافتتاح الإسكتلندي (d4): اقتحام مبكر للوسط يمنح المباراة إيقاعاً مفتوحاً وحيوياً.',
      neutralEn: 'The Scotch Game (d4): a direct central strike promising an open, energetic battle.',
    },
  },
  'e4 e5 Nc3': {
    key: 'e4 e5 Nc3',
    nameAr: 'افتتاح فيينا',
    nameEn: 'Vienna Game',
    copy: {
      userAr: 'افتتاح فيينا (Nc3)! بداية مرنة تحمي بها بيدق e4 وتُبقي خيار الاندفاع الهجومي f4 جاهزاً على الطاولة.',
      userEn: 'The Vienna Game (Nc3)! A flexible setup defending e4 while keeping an aggressive f4 kingside strike in reserve.',
      opponentAr: 'اختار الخصم افتتاح فيينا (Nc3) ليحمي بيدق e4 ويُبقي فكرة الدفع الهجومي f4 واردة.',
      opponentEn: 'Your opponent plays the Vienna Game (Nc3), reinforcing e4 and keeping an aggressive f4 break on the cards.',
      neutralAr: 'افتتاح فيينا (Nc3): تطوير مرن يحمي الوسط ويمهّد لهجوم محتمل عبر f4.',
      neutralEn: 'The Vienna Game (Nc3): flexible development guarding e4 while keeping an ambitious f4 strike ready.',
    },
  },
  'e4 e5 f4': {
    key: 'e4 e5 f4',
    nameAr: 'غامبيت الملك',
    nameEn: "King's Gambit",
    copy: {
      userAr: 'غامبيت الملك (f4)! تضحية رومانسية جريئة ببيدق الجناح لإزاحة بيدق الوسط وإشعال هجوم صاعق على عمود f.',
      userEn: "The King's Gambit (f4)! A daring romantic gambit deflecting Black's center to unleash a fierce attack down the f-file.",
      opponentAr: 'غامر الخصم بغامبيت الملك (f4) المثير! يعرض بيدقاً مقابل فتح عمود f والسيطرة على الوسط.',
      opponentEn: "Your opponent unleashes the daring King's Gambit (f4), offering a pawn to open the f-file and seize the center.",
      neutralAr: 'غامبيت الملك (f4): تضحية هجومية كلاسيكية تفتح عمود f وتعد بمباراة نارية.',
      neutralEn: "The King's Gambit (f4): a bold romantic gambit aiming to open the f-file and ignite a sharp attack.",
    },
  },
  'e4 e5 Nf3 Nc6 Nc3 Nf6': {
    key: 'e4 e5 Nf3 Nc6 Nc3 Nf6',
    nameAr: 'افتتاح الأحصنة الأربعة',
    nameEn: 'Four Knights Game',
    copy: {
      userAr: 'افتتاح الأحصنة الأربعة (Nf6)! تطوير كلاسيكي متماثل وسليم يضع كل الأحصنة في مربعاتها المثالية.',
      userEn: 'The Four Knights Game (Nf6)! Classical, principled development bringing all four knights into harmonious central posts.',
      opponentAr: 'استكمل الخصم افتتاح الأحصنة الأربعة (Nf6) بنشر متزن وسليم دون مخاطر مبكرة.',
      opponentEn: 'Your opponent completes the Four Knights Game (Nf6) with classical, harmonious piece development.',
      neutralAr: 'افتتاح الأحصنة الأربعة (Nf6): نشر كلاسيكي متزن يضع الأحصنة في مواقعها الطبيعية.',
      neutralEn: 'The Four Knights Game (Nf6): classical, well-balanced development of all four knights.',
    },
  },

  // ===== 1.d4 Classics & Indian Defenses =====
  'd4 d5': {
    key: 'd4 d5',
    nameAr: 'المباراة المغلقة',
    nameEn: 'Closed Game',
    copy: {
      userAr: 'ردّ كلاسيكي متين (d5) تثبّت به حضورك في الوسط وتمنع الأبيض من احتكار المربعات المركزية بحرية.',
      userEn: 'A principled, sturdy reply (d5) staking an equal claim in the center and denying White a free e4 push.',
      opponentAr: 'ثبّت الخصم بيدقه في الوسط بنقلة d5 الكلاسيكية لمقارعة مركزك ومنع تقدم e4 السهل.',
      opponentEn: 'Your opponent stakes an equal central claim with d5, preventing an easy e4 expansion.',
      neutralAr: 'المباراة المغلقة (1.d4 d5): صراع كلاسيكي متوازن على مربعات الوسط.',
      neutralEn: 'The Closed Game (1.d4 d5): a classic, balanced central struggle.',
    },
  },
  'd4 d5 c4': {
    key: 'd4 d5 c4',
    nameAr: 'غامبيت الوزير',
    nameEn: "Queen's Gambit",
    copy: {
      userAr: 'غامبيت الوزير (c4)! تضغط من الجناح على بيدق d5 لتقويض مركز الأسود والسيطرة على الوسط بمرونة عالية.',
      userEn: "The Queen's Gambit (c4)! You challenge the d5 pawn from the flank to claim central space and open lines.",
      opponentAr: 'عرض الخصم غامبيت الوزير (c4) للضغط على بيدقك في d5 ومحاولة الاستحواذ على الوسط.',
      opponentEn: "Your opponent plays the Queen's Gambit (c4), pressuring your d5 pawn from the flank to contest the center.",
      neutralAr: 'غامبيت الوزير (c4): ضغط كلاسيكي من الجناح على بيدق d5 للسيطرة على الوسط.',
      neutralEn: "The Queen's Gambit (c4): a classic flank strike challenging d5 to fight for central space.",
    },
  },
  'd4 d5 c4 e6': {
    key: 'd4 d5 c4 e6',
    nameAr: 'غامبيت الوزير المرفوض',
    nameEn: "Queen's Gambit Declined",
    copy: {
      userAr: 'غامبيت الوزير المرفوض (e6)! اختيار كلاسيكي رصين تحافظ به على معقل d5 وتبني موقفاً صلباً يصعب اختراقه.',
      userEn: "The Queen's Gambit Declined (e6)! A classical, resilient choice keeping your d5 anchor firmly supported.",
      opponentAr: 'دعم الخصم وسطه بصلابة عبر غامبيت الوزير المرفوض (e6) محكماً قبضته على مربع d5.',
      opponentEn: "Your opponent reinforces d5 with the sturdy Queen's Gambit Declined (e6), aiming for a rock-solid center.",
      neutralAr: 'غامبيت الوزير المرفوض (e6): دفاع كلاسيكي متين يدعم بيدق d5 ويبني بنية متماسكة.',
      neutralEn: "The Queen's Gambit Declined (e6): a classical defense solidly reinforcing the d5 outpost.",
    },
  },
  'd4 d5 c4 c6': {
    key: 'd4 d5 c4 c6',
    nameAr: 'الدفاع السلافي',
    nameEn: 'Slav Defense',
    copy: {
      userAr: 'الدفاع السلافي (c6)! تدعم به بيدق d5 بمتانة فولاذية دون حبس فيل المربعات الفاتحة في c8.',
      userEn: 'The Slav Defense (c6)! You reinforce d5 solidly while keeping your light-squared bishop free to develop.',
      opponentAr: 'اختار الخصم الدفاع السلافي المتين (c6) لحماية d5 مع إبقاء فيل c8 حراً خارج سلسلة البيادق.',
      opponentEn: 'Your opponent adopts the solid Slav Defense (c6), defending d5 without locking in the light-squared bishop.',
      neutralAr: 'الدفاع السلافي (c6): حماية صلبة لمربع d5 مع الحفاظ على حرية فيل المربعات الفاتحة.',
      neutralEn: 'The Slav Defense (c6): sturdy support for d5 while keeping the light-squared bishop unobstructed.',
    },
  },
  'd4 d5 c4 dxc4': {
    key: 'd4 d5 c4 dxc4',
    nameAr: 'غامبيت الوزير المقبول',
    nameEn: "Queen's Gambit Accepted",
    copy: {
      userAr: 'غامبيت الوزير المقبول (dxc4)! تتخلى مؤقتاً عن التوتر في d5 مقابل نشر سهل لقطعك وهجوم مضاد سريع بنقلة c5.',
      userEn: "The Queen's Gambit Accepted (dxc4)! You release central tension early in exchange for smooth development and c5 counterplay.",
      opponentAr: 'قبل الخصم غامبيت الوزير (dxc4) متنازلاً عن مربع d5 مؤقتاً ليبحث عن نشاط سريع لقطعه.',
      opponentEn: "Your opponent accepts the Queen's Gambit (dxc4), giving up the d5 anchor temporarily for active piece play.",
      neutralAr: 'غامبيت الوزير المقبول (dxc4): تصفية مبكرة في الوسط تمنح الأسود انتشاراً سلساً ولعباً مضاداً.',
      neutralEn: "The Queen's Gambit Accepted (dxc4): releasing tension early for active development and counterplay.",
    },
  },
  'd4 d5 Bf4': {
    key: 'd4 d5 Bf4',
    nameAr: 'نظام لندن',
    nameEn: 'London System',
    copy: {
      userAr: 'نظام لندن (Bf4)! خطة منظمة وموثوقة تخرج بها الفيل قبل إغلاق السلسلة بـ e3 لبناء قلعة صلبة.',
      userEn: 'The London System (Bf4)! A reliable, well-organized setup developing the dark-squared bishop before locking the center with e3.',
      opponentAr: 'دخل الخصم في نظام لندن المنظم (Bf4) لبناء بنية بيادق متماسكة وضغط تدريجي على جناح الملك.',
      opponentEn: 'Your opponent enters the structured London System (Bf4), getting the bishop outside the pawn chain early.',
      neutralAr: 'نظام لندن (Bf4): أسلوب منظم يخرج الفيل خارج سلسلة البيادق تمهيداً لبنية صلبة.',
      neutralEn: 'The London System (Bf4): a structured setup bringing the bishop outside the pawn chain early.',
    },
  },
  'd4 Nf6 Bf4': {
    key: 'd4 Nf6 Bf4',
    nameAr: 'نظام لندن',
    nameEn: 'London System',
    copy: {
      userAr: 'نظام لندن (Bf4)! تضع فيلك في موقع نشط على القطر h2-b8 قبل دعم الوسط بنقلات e3 و c3.',
      userEn: 'The London System (Bf4)! Claiming an active diagonal for your dark-squared bishop before fortifying the center.',
      opponentAr: 'اعتمد الخصم نظام لندن (Bf4) ليخرج فيله مبكراً ويبني هيكلاً صلباً ومنظماً.',
      opponentEn: 'Your opponent sets up the London System (Bf4), activating the dark-squared bishop before solidifying the center.',
      neutralAr: 'نظام لندن (Bf4): نشر مبكر للفيل الأسود المربعات قبل تدعيم الوسط بهيكل متين.',
      neutralEn: 'The London System (Bf4): early dark-squared bishop development ahead of a solid central pyramid.',
    },
  },
  'd4 Nf6 c4 g6 Nc3 Bg7': {
    key: 'd4 Nf6 c4 g6 Nc3 Bg7',
    nameAr: 'الدفاع الهندي للملك',
    nameEn: "King's Indian Defense",
    copy: {
      userAr: 'الدفاع الهندي للملك (Bg7)! تضع فيلاً وحشياً على القطر الطويل وتستعد لتفجير الوسط عبر e5 أو c5 وهجوم شرس على الملك.',
      userEn: "The King's Indian Defense (Bg7)! You unleash a monster bishop on the long diagonal, gearing up for an explosive e5 or c5 strike.",
      opponentAr: 'أكمل الخصم تشكيلة الدفاع الهندي للملك (Bg7)؛ استعد لصراع ديناميكي وهجوم مضاد متوقع على جناح ملكك.',
      opponentEn: "Your opponent completes the King's Indian setup (Bg7) — expect a dynamic counterstrike with e5 and kingside aggression.",
      neutralAr: 'الدفاع الهندي للملك (Bg7): اختيار ديناميكي ناري يعتمد على فيل g7 وهجوم مضاد حاد في الوسط وجناح الملك.',
      neutralEn: "The King's Indian Defense (Bg7): a fierce, dynamic setup fueling future e5 counterplay and kingside attacks.",
    },
  },
  'd4 Nf6 c4 g6 Nc3 d5': {
    key: 'd4 Nf6 c4 g6 Nc3 d5',
    nameAr: 'دفاع غرونفيلد',
    nameEn: 'Grünfeld Defense',
    copy: {
      userAr: 'دفاع غرونفيلد (d5)! تفجير ديناميكي للوسط تدعو به الأبيض لبناء مركز ضخم ثم تقصفه بفيْل g7 والضغط المتواصل.',
      userEn: 'The Grünfeld Defense (d5)! A sharp hypermodern strike inviting a big white center so your g7 bishop and pieces can dismantle it.',
      opponentAr: 'لعب الخصم دفاع غرونفيلد الحاد (d5) متحدياً وسطك مباشرة تمهيداً للضغط عليه بفيل القطر الطويل.',
      opponentEn: 'Your opponent strikes back with the sharp Grünfeld Defense (d5), aiming to target your central pawns with active pieces.',
      neutralAr: 'دفاع غرونفيلد (d5): تحدٍّ ديناميكي فوري للوسط يعتمد على نشاط القطع وضغط فيل g7.',
      neutralEn: 'The Grünfeld Defense (d5): a dynamic counterattack targeting the central pawn mass with active pieces.',
    },
  },
  'd4 Nf6 c4 e6 Nc3 Bb4': {
    key: 'd4 Nf6 c4 e6 Nc3 Bb4',
    nameAr: 'الدفاع النيمزو-هندي',
    nameEn: 'Nimzo-Indian Defense',
    copy: {
      userAr: 'الدفاع النيمزو-هندي (Bb4)! تربط حصان c3 وتسيطر مباشرة على مربع e4 بمرونة استراتيجية رفيعة.',
      userEn: 'The Nimzo-Indian Defense (Bb4)! You pin the c3 knight to fight for e4 with top-tier strategic flexibility.',
      opponentAr: 'دخل الخصم في الدفاع النيمزو-هندي (Bb4) رابطاً حصانك في c3 للسيطرة على مربع e4 وإضعاف هيكل بيادقك.',
      opponentEn: 'Your opponent enters the Nimzo-Indian Defense (Bb4), pinning your c3 knight to clamp down on e4.',
      neutralAr: 'الدفاع النيمزو-هندي (Bb4): ربط استراتيجي لحصان c3 للسيطرة على مربع e4 ومواجهة وسط الأبيض.',
      neutralEn: 'The Nimzo-Indian Defense (Bb4): a prized strategic pin on c3 fighting directly for control of e4.',
    },
  },
  'd4 Nf6 c4 e6 Nf3 b6': {
    key: 'd4 Nf6 c4 e6 Nf3 b6',
    nameAr: 'الدفاع الهندي للوزير',
    nameEn: "Queen's Indian Defense",
    copy: {
      userAr: 'الدفاع الهندي للوزير (b6)! تحضّر الفيانشيتو في b7 للسيطرة الأنيقة على مربع e4 والقطر الطويل.',
      userEn: "The Queen's Indian Defense (b6)! Preparing a queenside fianchetto on b7 to control e4 and the long light diagonal.",
      opponentAr: 'اختار الخصم الدفاع الهندي للوزير (b6) ليضع فيله على b7 ويقاتل على مربع e4 بمرونة موضعية.',
      opponentEn: "Your opponent chooses the Queen's Indian Defense (b6), preparing Bb7 to fight for the e4 square.",
      neutralAr: 'الدفاع الهندي للوزير (b6): إعداد للفيانشيتو في b7 لمراقبة مربع e4 والقطر الطويل.',
      neutralEn: "The Queen's Indian Defense (b6): preparing Bb7 to contest e4 and control the long diagonal.",
    },
  },
  'd4 f5': {
    key: 'd4 f5',
    nameAr: 'الدفاع الهولندي',
    nameEn: 'Dutch Defense',
    copy: {
      userAr: 'الدفاع الهولندي (f5)! اختيار جريء وغير متماثل تمنع به e4 وتعلن مبكراً عن خطط هجومية على جناح الملك.',
      userEn: 'The Dutch Defense (f5)! An ambitious, asymmetrical fight for e4 signaling early kingside attacking ambitions.',
      opponentAr: 'لجأ الخصم إلى الدفاع الهولندي الجريء (f5) للقتال على مربع e4 والتحضير لهجوم على جناح الملك.',
      opponentEn: 'Your opponent answers with the ambitious Dutch Defense (f5), fighting for e4 and aiming for kingside attack.',
      neutralAr: 'الدفاع الهولندي (f5): خيار غير متماثل يقاتل على مربع e4 ويمهّد للعب هجومي على جناح الملك.',
      neutralEn: 'The Dutch Defense (f5): an asymmetrical defense contesting e4 and preparing kingside play.',
    },
  },
  'd4 Nf6 c4 c5': {
    key: 'd4 Nf6 c4 c5',
    nameAr: 'دفاع بينوني',
    nameEn: 'Benoni Defense',
    copy: {
      userAr: 'دفاع بينوني (c5)! تحدٍّ فوري لـ d4 يخلق بنية غير متماثلة مليئة باللعب المضاد النشط على جناح الوزير.',
      userEn: 'The Benoni Defense (c5)! A combative strike at d4 creating an asymmetrical structure rich in queenside counterplay.',
      opponentAr: 'تحدى الخصم وسطك بنقلة بينوني الحادة (c5) ساعياً لموقف غير متماثل ولعب مضاد نشط.',
      opponentEn: 'Your opponent hits d4 immediately with the Benoni (c5), steering toward a sharp, asymmetrical struggle.',
      neutralAr: 'دفاع بينوني (c5): تحدٍّ مباشر لبيدق d4 يقود إلى معركة غير متماثلة مليئة بالفرص.',
      neutralEn: 'The Benoni Defense (c5): an immediate strike at d4 leading to an imbalanced tactical fight.',
    },
  },
};

/**
 * Matches an exact opening move sequence (plies 1..10) against the built-in Opening Personality Dictionary.
 */
export function matchOpeningPersonality(params: {
  moveHistorySan?: string[];
  ply: number;
  perspective: OpeningPerspective;
  language: AppLanguage;
}): { key: string; name: string; explanation: string } | null {
  const { moveHistorySan, ply, perspective, language } = params;
  if (!moveHistorySan || moveHistorySan.length === 0 || ply < 1 || ply > 10) {
    return null;
  }
  const seqKey = buildOpeningSequenceKey(moveHistorySan);
  const entry = OPENING_PERSONALITY_DICTIONARY[seqKey];
  if (!entry) return null;

  const isAr = language === 'ar';
  let explanation: string;
  if (perspective === 'user') {
    explanation = isAr ? entry.copy.userAr : entry.copy.userEn;
  } else if (perspective === 'opponent') {
    explanation = isAr ? entry.copy.opponentAr : entry.copy.opponentEn;
  } else {
    explanation = isAr ? entry.copy.neutralAr : entry.copy.neutralEn;
  }

  return {
    key: entry.key,
    name: isAr ? entry.nameAr : entry.nameEn,
    explanation,
  };
}

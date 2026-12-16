import type {
  BilingualText,
  OpeningHierarchyLevel,
  OpeningKnowledgeEntry,
} from './openingKnowledge';

export interface OpeningHierarchyMeta {
  level: OpeningHierarchyLevel;
  breadcrumb: readonly BilingualText[];
}

// Reusable family root breadcrumbs for crisp AR/EN consistency
const FAM = {
  kingsPawn: { ar: 'بداية بيدق الملك', en: "King's Pawn" },
  queensPawn: { ar: 'بداية بيدق الوزير', en: "Queen's Pawn" },
  english: { ar: 'الإنجليزي', en: 'English' },
  reti: { ar: 'ريتي', en: 'Réti' },
  openGame: { ar: 'المباراة المفتوحة', en: 'Open Game' },
  sicilian: { ar: 'الصقلي', en: 'Sicilian' },
  french: { ar: 'الفرنسي', en: 'French' },
  caroKann: { ar: 'الكارو-كان', en: 'Caro-Kann' },
  closedGame: { ar: 'المباراة المغلقة', en: 'Closed Game' },
  indian: { ar: 'الدفاعات الهندية', en: 'Indian Defenses' },
  italian: { ar: 'الإيطالي', en: 'Italian' },
  ruyLopez: { ar: 'الإسباني (روي لوبيز)', en: 'Ruy Lopez' },
  scotch: { ar: 'الإسكتلندي', en: 'Scotch' },
  vienna: { ar: 'فيينا', en: 'Vienna' },
  kingsGambit: { ar: 'غامبيت الملك', en: "King's Gambit" },
  petrov: { ar: 'بتروف', en: 'Petrov' },
  scandinavian: { ar: 'الإسكندنافي', en: 'Scandinavian' },
  pirc: { ar: 'بيرك', en: 'Pirc' },
  modern: { ar: 'الدفاع الحديث', en: 'Modern' },
  alekhine: { ar: 'أليخين', en: 'Alekhine' },
  queensGambit: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
  qgd: { ar: 'المرفوض (QGD)', en: 'QGD' },
  slav: { ar: 'السلافي', en: 'Slav' },
  kid: { ar: 'الهندي للملك', en: "King's Indian" },
  nimzo: { ar: 'النيمزو-هندي', en: 'Nimzo-Indian' },
  queensIndian: { ar: 'الهندي للوزير', en: "Queen's Indian" },
  bogoIndian: { ar: 'بوغو-هندي', en: 'Bogo-Indian' },
  grunfeld: { ar: 'غرونفيلد', en: 'Grünfeld' },
  benoni: { ar: 'البينوني', en: 'Benoni' },
  dutch: { ar: 'الهولندي', en: 'Dutch' },
  london: { ar: 'نظام لندن', en: 'London System' },
  catalan: { ar: 'الكتالوني', en: 'Catalan' },
  trompowsky: { ar: 'ترومبوفسكي', en: 'Trompowsky' },
} as const;

const SUB = {
  sicilianOpen: { ar: 'الصقلي المفتوح', en: 'Open' },
  sicilianClosed: { ar: 'الصقلي المغلق', en: 'Closed' },
  sicilianNajdorf: { ar: 'نايدورف', en: 'Najdorf' },
  sicilianDragon: { ar: 'التنين', en: 'Dragon' },
  sicilianClassical: { ar: 'الكلاسيكي', en: 'Classical' },
  caroAdvance: { ar: 'التفريعة المتقدمة', en: 'Advance' },
  caroClassical: { ar: 'الكلاسيكي', en: 'Classical' },
  caroExchange: { ar: 'تفريعة التبادل', en: 'Exchange' },
  frenchAdvance: { ar: 'التفريعة المتقدمة', en: 'Advance' },
  frenchWinawer: { ar: 'فيناور', en: 'Winawer' },
  frenchClassical: { ar: 'الكلاسيكي', en: 'Classical' },
  frenchTarrasch: { ar: 'تاراش', en: 'Tarrasch' },
  frenchExchange: { ar: 'تفريعة التبادل', en: 'Exchange' },
  giuocoPiano: { ar: 'جوكو بيانو', en: 'Giuoco Piano' },
  twoKnights: { ar: 'الدفاع بحصانين', en: 'Two Knights' },
  morphy: { ar: 'دفاع مورفي', en: 'Morphy Defense' },
  engReversedSic: { ar: 'صقلي معكوس', en: 'Reversed Sicilian' },
} as const;

/**
 * Explicit 3-level hierarchy & compact breadcrumb metadata for all base curated entries.
 * Level 1 = Parent Family, Level 2 = Main Variation, Level 3 = Deep Internal Sub-Variation.
 */
export const BASE_OPENING_HIERARCHY_META: Record<string, OpeningHierarchyMeta> = {
  // Level 1 Roots
  kings_pawn: { level: 1, breadcrumb: [FAM.kingsPawn] },
  queens_pawn: { level: 1, breadcrumb: [FAM.queensPawn] },
  english_opening: { level: 1, breadcrumb: [FAM.english] },
  reti_opening_root: { level: 1, breadcrumb: [FAM.reti] },
  open_game: { level: 1, breadcrumb: [FAM.openGame] },
  sicilian_defense: { level: 1, breadcrumb: [FAM.sicilian] },
  french_defense: { level: 1, breadcrumb: [FAM.french] },
  caro_kann_defense: { level: 1, breadcrumb: [FAM.caroKann] },
  closed_game: { level: 1, breadcrumb: [FAM.closedGame] },
  indian_defense_root: { level: 1, breadcrumb: [FAM.indian] },
  scandinavian_defense: { level: 1, breadcrumb: [FAM.scandinavian] },
  modern_defense: { level: 1, breadcrumb: [FAM.modern] },
  alekhine_defense: { level: 1, breadcrumb: [FAM.alekhine] },
  dutch_defense: { level: 1, breadcrumb: [FAM.dutch] },

  // Sicilian Family
  sicilian_open_d6: { level: 2, breadcrumb: [FAM.sicilian, SUB.sicilianOpen] },
  sicilian_open_nc6: { level: 2, breadcrumb: [FAM.sicilian, SUB.sicilianOpen] },
  sicilian_open_e6: { level: 2, breadcrumb: [FAM.sicilian, SUB.sicilianOpen] },
  sicilian_najdorf: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, SUB.sicilianNajdorf],
  },
  sicilian_dragon: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, SUB.sicilianDragon],
  },
  sicilian_accelerated_dragon: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'التنين المتسارع', en: 'Accelerated Dragon' }],
  },
  sicilian_classical: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, SUB.sicilianClassical],
  },
  sicilian_scheveningen: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'شيفينينغن', en: 'Scheveningen' }],
  },
  sicilian_sveshnikov: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'سفيشنيكوف', en: 'Sveshnikov' }],
  },
  sicilian_kalashnikov: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'كلاشنيكوف', en: 'Kalashnikov' }],
  },
  sicilian_kan: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'كان', en: 'Kan' }],
  },
  sicilian_taimanov: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianOpen, { ar: 'تايمانوف', en: 'Taimanov' }],
  },
  sicilian_alapin: {
    level: 2,
    breadcrumb: [FAM.sicilian, { ar: 'ألابين', en: 'Alapin' }],
  },
  sicilian_closed: {
    level: 2,
    breadcrumb: [FAM.sicilian, SUB.sicilianClosed],
  },
  sicilian_closed_fianchetto: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianClosed, { ar: 'التقليدي (g3)', en: 'Traditional (g3)' }],
  },
  sicilian_grand_prix: {
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianClosed, { ar: 'هجوم الجائزة الكبرى', en: 'Grand Prix Attack' }],
  },
  sicilian_rossolimo: {
    level: 2,
    breadcrumb: [FAM.sicilian, { ar: 'روسوليمو', en: 'Rossolimo' }],
  },
  sicilian_moscow: {
    level: 2,
    breadcrumb: [FAM.sicilian, { ar: 'موسكو', en: 'Moscow' }],
  },
  sicilian_smith_morra: {
    level: 2,
    breadcrumb: [FAM.sicilian, { ar: 'غامبيت سميث-مورا', en: 'Smith-Morra Gambit' }],
  },

  // French Family
  french_advance: { level: 2, breadcrumb: [FAM.french, SUB.frenchAdvance] },
  french_exchange: { level: 2, breadcrumb: [FAM.french, SUB.frenchExchange] },
  french_tarrasch: { level: 2, breadcrumb: [FAM.french, SUB.frenchTarrasch] },
  french_winawer: { level: 2, breadcrumb: [FAM.french, SUB.frenchWinawer] },
  french_classical: { level: 2, breadcrumb: [FAM.french, SUB.frenchClassical] },
  french_rubinstein: {
    level: 2,
    breadcrumb: [FAM.french, { ar: 'روبنشتاين', en: 'Rubinstein' }],
  },

  // Caro-Kann Family
  caro_kann_advance: { level: 2, breadcrumb: [FAM.caroKann, SUB.caroAdvance] },
  caro_kann_classical: {
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroClassical, { ar: 'الخط الرئيسي (4...Bf5)', en: 'Main Line (4...Bf5)' }],
  },
  caro_kann_exchange: { level: 2, breadcrumb: [FAM.caroKann, SUB.caroExchange] },
  caro_kann_panov: {
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroExchange, { ar: 'هجوم بانوف-بوتفينيك', en: 'Panov-Botvinnik' }],
  },
  caro_kann_fantasy: {
    level: 2,
    breadcrumb: [FAM.caroKann, { ar: 'تفريعة الفانتازيا', en: 'Fantasy Variation' }],
  },
  caro_kann_two_knights: {
    level: 2,
    breadcrumb: [FAM.caroKann, { ar: 'هجوم الحصانين', en: 'Two Knights Attack' }],
  },

  // Italian & Ruy Lopez
  italian_game: { level: 2, breadcrumb: [FAM.openGame, FAM.italian] },
  italian_giuoco_piano: { level: 2, breadcrumb: [FAM.italian, SUB.giuocoPiano] },
  italian_giuoco_pianissimo: {
    level: 3,
    breadcrumb: [FAM.italian, SUB.giuocoPiano, { ar: 'جوكو بيانيسيمو', en: 'Giuoco Pianissimo' }],
  },
  italian_two_knights: { level: 2, breadcrumb: [FAM.italian, SUB.twoKnights] },
  italian_evans_gambit: {
    level: 3,
    breadcrumb: [FAM.italian, SUB.giuocoPiano, { ar: 'غامبيت إيفانز', en: 'Evans Gambit' }],
  },
  ruy_lopez: { level: 2, breadcrumb: [FAM.openGame, FAM.ruyLopez] },
  ruy_lopez_morphy: { level: 2, breadcrumb: [FAM.ruyLopez, SUB.morphy] },
  ruy_lopez_closed: {
    level: 3,
    breadcrumb: [FAM.ruyLopez, SUB.morphy, { ar: 'الإسباني المغلق', en: 'Closed Ruy Lopez' }],
  },
  ruy_lopez_berlin: {
    level: 2,
    breadcrumb: [FAM.ruyLopez, { ar: 'دفاع برلين', en: 'Berlin Defense' }],
  },
  ruy_lopez_exchange: {
    level: 3,
    breadcrumb: [FAM.ruyLopez, SUB.morphy, { ar: 'تفريعة التبادل', en: 'Exchange Variation' }],
  },
  ruy_lopez_marshall: {
    level: 3,
    breadcrumb: [FAM.ruyLopez, SUB.morphy, { ar: 'هجوم مارشال', en: 'Marshall Attack' }],
  },

  // Other 1.e4 Families
  scotch_game: { level: 2, breadcrumb: [FAM.openGame, FAM.scotch] },
  scotch_gambit: {
    level: 3,
    breadcrumb: [FAM.scotch, { ar: 'غامبيت إسكتلندي', en: 'Scotch Gambit' }],
  },
  vienna_game: { level: 2, breadcrumb: [FAM.openGame, FAM.vienna] },
  vienna_gambit: {
    level: 3,
    breadcrumb: [FAM.vienna, { ar: 'غامبيت فيينا', en: 'Vienna Gambit' }],
  },
  kings_gambit: { level: 2, breadcrumb: [FAM.openGame, FAM.kingsGambit] },
  petrovs_defense: { level: 2, breadcrumb: [FAM.openGame, FAM.petrov] },
  pirc_defense: { level: 2, breadcrumb: [FAM.pirc, { ar: 'الهيكل الكلاسيكي', en: 'Classical Setup' }] },

  // Queen's Gambit & 1.d4 Families
  queens_gambit: { level: 1, breadcrumb: [FAM.queensGambit] },
  qgd: { level: 2, breadcrumb: [FAM.queensGambit, FAM.qgd] },
  qgd_main: {
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'الأرثوذكسي الرئيسي', en: 'Orthodox Main Line' }],
  },
  qga: {
    level: 2,
    breadcrumb: [FAM.queensGambit, { ar: 'المقبول (QGA)', en: 'Accepted (QGA)' }],
  },
  slav_defense: { level: 2, breadcrumb: [FAM.queensGambit, FAM.slav] },
  semi_slav: {
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.slav, { ar: 'شبه السلافي', en: 'Semi-Slav' }],
  },
  qgd_exchange: {
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'تفريعة التبادل', en: 'Exchange Variation' }],
  },
  tarrasch_defense: {
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'دفاع تاراش', en: 'Tarrasch Defense' }],
  },
  kings_indian: { level: 2, breadcrumb: [FAM.indian, FAM.kid] },
  kid_classical: {
    level: 3,
    breadcrumb: [FAM.kid, { ar: 'التفريعة الكلاسيكية', en: 'Classical Variation' }],
  },
  kid_samisch: {
    level: 3,
    breadcrumb: [FAM.kid, { ar: 'تفريعة ساميش', en: 'Sämisch Variation' }],
  },
  kid_four_pawns: {
    level: 3,
    breadcrumb: [FAM.kid, { ar: 'هجوم البيادق الأربعة', en: 'Four Pawns Attack' }],
  },
  nimzo_indian: { level: 2, breadcrumb: [FAM.indian, FAM.nimzo] },
  queens_indian: { level: 2, breadcrumb: [FAM.indian, FAM.queensIndian] },
  bogo_indian: { level: 2, breadcrumb: [FAM.indian, FAM.bogoIndian] },
  grunfeld_defense: { level: 2, breadcrumb: [FAM.indian, FAM.grunfeld] },
  modern_benoni: {
    level: 2,
    breadcrumb: [FAM.indian, FAM.benoni, { ar: 'البينوني الحديث', en: 'Modern Benoni' }],
  },
  benko_gambit: {
    level: 2,
    breadcrumb: [FAM.indian, { ar: 'غامبيت بينكو', en: 'Benko Gambit' }],
  },
  london_system_d5: { level: 2, breadcrumb: [FAM.closedGame, FAM.london] },
  london_system_nf6: { level: 2, breadcrumb: [FAM.indian, FAM.london] },
  jobava_london: {
    level: 3,
    breadcrumb: [FAM.london, { ar: 'جوبافا لندن', en: 'Jobava London' }],
  },
  catalan_opening: { level: 2, breadcrumb: [FAM.queensGambit, FAM.catalan] },
  english_symmetrical: {
    level: 2,
    breadcrumb: [FAM.english, { ar: 'المتماثل', en: 'Symmetrical' }],
  },
  english_reversed_sicilian: {
    level: 2,
    breadcrumb: [FAM.english, SUB.engReversedSic],
  },
  reti_opening: {
    level: 2,
    breadcrumb: [FAM.reti, { ar: 'غامبيت ريتي (2.c4)', en: 'Réti Gambit (2.c4)' }],
  },
  trompowsky_attack: { level: 2, breadcrumb: [FAM.indian, FAM.trompowsky] },
};

/**
 * Extended Level 2 & Level 3 Curated Internal Sub-Variations (44 compact entries).
 * Merged seamlessly into OPENING_KNOWLEDGE_ENTRIES to provide ~129 transposition-proof entries
 * spanning 3 hierarchy depths across every major opening family.
 */
export const EXTENDED_OPENING_SUBVARIATIONS: readonly OpeningKnowledgeEntry[] = [
  // =========================================================================
  // CARO-KANN DEEP INTERNAL SUB-VARIATIONS (12 entries)
  // =========================================================================
  {
    id: 'caro_kann_advance_classical_bf5',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroAdvance, { ar: 'الكلاسيكي (3...Bf5)', en: 'Classical (3...Bf5)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان المتقدم — الكلاسيكي (3...Bf5)',
      en: 'Caro-Kann: Advance, Classical (3...Bf5)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'إخراج فيل المربعات الفاتحة إلى f5 قبل إغلاق السلسلة بـ e6 — جوهر فلسفة الكارو-كان لتجنب الفيل المحبوس.',
      en: 'Developing the light-squared bishop to f5 before closing the chain with e6 — the core philosophy of the Caro-Kann.',
    },
    planWhite: {
      ar: 'مطاردة الفيل بنظام شورت (Nf3 + Be2) أو إشعال الموقف فوراً بهجوم تال (4.h4) أو 4.Nc3.',
      en: 'Challenge the bishop with the Short System (Nf3/Be2), launch the sharp Tal Attack (4.h4), or expand with 4.Nc3.',
    },
    planBlack: {
      ar: 'تثبيت الوسط بـ e6 وتقويض سلسلة الأبيض بـ c5 لاحقاً مع إبقاء فيل f5 نشطاً.',
      en: 'Solidify with e6 and undermine White’s chain via c5 while keeping the f5 bishop active.',
    },
  },
  {
    id: 'caro_kann_advance_short',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroAdvance, { ar: 'نظام شورت', en: 'Short System' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان المتقدم — نظام شورت',
      en: 'Caro-Kann: Advance, Short System',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'نظام شورت (Nf3 وBe2) يؤمّن الملك سريعاً ويبقي التفوق المساحي على e5 تحت سيطرة هادئة ومنظمة.',
      en: 'The Short System (Nf3 and Be2) prioritizes rapid castling and calm, disciplined control of the e5 space edge.',
    },
    planWhite: {
      ar: 'التبييت المبكر ثم استثمار المساحة في الوسط والضغط على جناح الوزير أو تحضير c4 في الوقت الأنسب.',
      en: 'Castle early, nurse your central space advantage, and prepare a timely c4 or kingside squeeze.',
    },
    planBlack: {
      ar: 'الضغط الفوري على d4 عبر c5 وNc6 أو المناورة بـ Ne7-g6 لتحرير الموقف.',
      en: 'Strike d4 promptly with c5 and Nc6, or maneuver Ne7 to fight for central counterplay.',
    },
  },
  {
    id: 'caro_kann_advance_tal',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroAdvance, { ar: 'تفريعة تال (4.h4)', en: 'Tal Variation (4.h4)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'h4'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان المتقدم — تفريعة تال (4.h4)',
      en: 'Caro-Kann: Advance, Tal Variation (4.h4)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة تال الشرسة (4.h4)! تهدد بمحاصرة فيل f5 بنقلة g4 وتُجبر الأسود على خلق مربع هروب فوري بـ h5 أو h6.',
      en: 'The fierce Tal Variation (4.h4)! Immediately threatens g4 to trap the f5 bishop and forces an instant loft with h5 or h6.',
    },
    planWhite: {
      ar: 'انتزاع مساحة على جناح الملك، استغلال ثقوب المربعات الفاتحة، وإطلاق هجوم سريع ضد ملك الأسود.',
      en: 'Grab kingside space, exploit weakened squares around f5/g6, and build a direct kingside attack.',
    },
    planBlack: {
      ar: 'تأمين ملاذ للفيل بـ h5 أو h6 ثم ضرب مركز الأبيض بسرعة عبر e6 وc5.',
      en: 'Create an escape square with h5 or h6, then counterattack White’s center swiftly with e6 and c5.',
    },
  },
  {
    id: 'caro_kann_advance_van_der_wiel',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroAdvance, { ar: 'فان دير فيل (4.Nc3)', en: 'Van der Wiel (4.Nc3)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nc3'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان المتقدم — تفريعة فان دير فيل (4.Nc3)',
      en: 'Caro-Kann: Advance, Van der Wiel (4.Nc3)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة فان دير فيل الديناميكية (4.Nc3) تُحضّر لـ g4 ومطاردة فيل f5 مع انتشار سريع للقطع وتبييت طويل محتمل.',
      en: 'The dynamic Van der Wiel Attack (4.Nc3) prepares g4 to chase the f5 bishop alongside rapid piece play.',
    },
    planWhite: {
      ar: 'دفع g4 وNge2 للسيطرة على المربعات السوداء وفتح آفاق هجومية على جناح الملك.',
      en: 'Push g4 and Nge2 to claim dark squares and ignite a sharp kingside initiative.',
    },
    planBlack: {
      ar: 'الرد الحازم بـ e6 ثم c5 وQb6 للضغط المباشر على جناح الوزير وبيدق d4.',
      en: 'Respond solidly with e6, c5, and Qb6 to target d4 and White’s queenside.',
    },
  },
  {
    id: 'caro_kann_advance_botvinnik_carls',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroAdvance, { ar: 'بوتفينيك-كارلز (3...c5)', en: 'Botvinnik-Carls (3...c5)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'c5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان المتقدم — تفريعة بوتفينيك-كارلز (3...c5)',
      en: 'Caro-Kann: Advance, Botvinnik-Carls (3...c5)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'ضربة بوتفينيك-كارلز المباشرة (3...c5) تهاجم قلب مركز الأبيض فوراً دون انتظار إخراج الفيل إلى f5.',
      en: 'The direct Botvinnik-Carls Defense (3...c5) immediately challenges White’s d4 anchor without waiting for Bf5.',
    },
    planWhite: {
      ar: 'الأخذ بـ dxc5 لاستغلال تفوق الأزمنة أو تدعيم الوسط بـ c3 للحفاظ على ميزة المساحة.',
      en: 'Capture dxc5 to press your development lead or reinforce d4 with c3 to preserve space.',
    },
    planBlack: {
      ar: 'تطوير الحصان Nc6 وتفعيل الفيل عبر g4 أو f5 مع استعادة السيطرة على المربعات المركزية.',
      en: 'Follow up with Nc6 and Bg4/Bf5 while fighting vigorously for central light squares.',
    },
  },
  {
    id: 'caro_kann_classical_root',
    level: 2,
    breadcrumb: [FAM.caroKann, SUB.caroClassical],
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان — التفريعة الكلاسيكية (4.Nxe4)',
      en: 'Caro-Kann: Classical Variation (4.Nxe4)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'يدخل الموقف قلب الكارو-كان الكلاسيكي (4.Nxe4): الأبيض يملك مساحة مفتوحة والأسود يختار الآن بين 4...Bf5 أو 4...Nd7 أو 4...Nf6.',
      en: 'Entering the heart of the Classical Caro-Kann (4.Nxe4): White has free central play while Black chooses between 4...Bf5, 4...Nd7, or 4...Nf6.',
    },
    planWhite: {
      ar: 'توسيع المبادرة بنشر سريع للقطع والضغط على مركز الأسود قبل إتمام التبييت.',
      en: 'Use active central piece placement to keep Black under steady pressure before castling.',
    },
    planBlack: {
      ar: 'إخراج فيل c8 بـ Bf5 أو التحضير المرن بـ Nd7 أو Nf6 للحفاظ على بنية صلبة بلا ثغرات.',
      en: 'Activate with Bf5, play solidly with Nd7, or invite dynamic structure via Nf6.',
    },
  },
  {
    id: 'caro_kann_karpov',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroClassical, { ar: 'كاربوف / سميسلوف (4...Nd7)', en: 'Karpov / Smyslov (4...Nd7)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان الكلاسيكي — تفريعة كاربوف / سميسلوف (4...Nd7)',
      en: 'Caro-Kann: Classical, Karpov / Smyslov (4...Nd7)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة كاربوف الرصينة (4...Nd7) تُمهّد لنقلة Ngf6 وتبادل الحصان دون مضاعفة أي بيادق.',
      en: 'The ultra-solid Karpov Variation (4...Nd7) prepares Ngf6 so Black can trade knights without doubling pawns.',
    },
    planWhite: {
      ar: 'استغلال تفوق المساحة عبر Bc4 أو Ng5 للضغط المبكر على مربع f7 قبل اكتمال انتشار الأسود.',
      en: 'Test Black’s slightly passive setup with Bc4 or Ng5 aiming early pressure at f7.',
    },
    planBlack: {
      ar: 'إكمال الخطة بـ Ngf6 ثم e6 وBe7 والتبييت نحو موقف متين للغاية خالٍ من نقاط الضعف.',
      en: 'Follow with Ngf6, e6, Be7, and O-O to reach a resilient, weakness-free middlegame.',
    },
  },
  {
    id: 'caro_kann_tartakower',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroClassical, { ar: 'تارتاكوير (5...exf6)', en: 'Tartakower (5...exf6)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Nxf6+', 'exf6'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان الكلاسيكي — تفريعة تارتاكوير (5...exf6)',
      en: 'Caro-Kann: Classical, Tartakower (5...exf6)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة تارتاكوير (5...exf6) تقبل ببيدقين متراكبين مقابل انتشار فائق السلاسة وموقف صعب الاختراق.',
      en: 'The Tartakower Variation (5...exf6) accepts doubled f-pawns in exchange for effortless development and granite solidity.',
    },
    planWhite: {
      ar: 'استثمار أغلبية البيادق على جناح الوزير (4 مقابل 3) ومحاولة تحويلها إلى بيدق سالك في النهاية.',
      en: 'Capitalize on your healthy 4-vs-3 queenside pawn majority toward a favorable endgame.',
    },
    planBlack: {
      ar: 'نشر الفيلين بحرية إلى d6 وe6/g4 والتبييت سريعاً للعب على نشاط القطع وتفادي نهايات البيادق البحتة.',
      en: 'Develop both bishops freely (Bd6, Be6/Bg4) and stay active to neutralize White’s queenside majority.',
    },
  },
  {
    id: 'caro_kann_bronstein_larsen',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroClassical, { ar: 'برونشتاين-لارسن (5...gxf6)', en: 'Bronstein-Larsen (5...gxf6)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Nxf6+', 'gxf6'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان الكلاسيكي — تفريعة برونشتاين-لارسن (5...gxf6)',
      en: 'Caro-Kann: Classical, Bronstein-Larsen (5...gxf6)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة برونشتاين-لارسن الجريئة (5...gxf6) تفتح عمود g للرخ وتُحضّر لتبييت طويل ومعركة غير متماثلة مثيرة.',
      en: 'The daring Bronstein-Larsen (5...gxf6) opens the g-file for the rook and invites lively, asymmetrical play.',
    },
    planWhite: {
      ar: 'استغلال هيكل جناح الملك المتصدع والتقدم بـ c3 وBf4 مع لعب منظم في الوسط.',
      en: 'Exploit Black’s fractured kingside pawns with disciplined central play and active pieces.',
    },
    planBlack: {
      ar: 'الضغط على عمود g المفتوح بالرخ، تنشيط الفيل إلى f5، والقتال بديناميكية عالية.',
      en: 'Seize the open g-file with Rg8, activate Bf5, and generate fierce dynamic counterplay.',
    },
  },
  {
    id: 'caro_kann_exchange_exd5',
    level: 2,
    breadcrumb: [FAM.caroKann, SUB.caroExchange],
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان — تفريعة التبادل (3.exd5)',
      en: 'Caro-Kann: Exchange Variation (3.exd5)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة التبادل في الكارو-كان (3.exd5) تحسم التوتر المركزي مبكراً وتُمهّد لهيكل كارلسباد أو لهجوم بانوف الحاد بـ 4.c4.',
      en: 'The Caro-Kann Exchange (3.exd5) clarifies the central structure early, leading either to a Carlsbad fight or the sharp Panov 4.c4.',
    },
    planWhite: {
      ar: 'بعد 3...cxd5، الاختيار بين اللعب الموضعي بـ 4.Bd3 أو إشعال الوسط بهجوم بانوف 4.c4.',
      en: 'After 3...cxd5, choose between calm positional pressure with 4.Bd3 or the sharp 4.c4 Panov Attack.',
    },
    planBlack: {
      ar: 'استعادة البيدق بـ cxd5 ثم نشر الحصان Nc6 وإخراج الفيل بنشاط والبحث عن هجوم الأقلية على جناح الوزير.',
      en: 'Recapture cxd5, develop Nc6 and Bf5/Bg4 smoothly, and prepare queenside counterplay.',
    },
  },
  {
    id: 'caro_kann_exchange_standard',
    level: 3,
    breadcrumb: [FAM.caroKann, SUB.caroExchange, { ar: 'الخط القياسي (4.Bd3)', en: 'Standard (4.Bd3)' }],
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'Bd3'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان التبادل — الخط القياسي (4.Bd3)',
      en: 'Caro-Kann: Exchange, Standard (4.Bd3)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'النقلة القياسية (4.Bd3) تمنع فيل الأسود من احتلال مربع f5 بسهولة وتُمهّد لسيطرة هادئة على عمود e.',
      en: 'The classic 4.Bd3 stops Black’s bishop from settling comfortably on f5 and sets up harmonious kingside play.',
    },
    planWhite: {
      ar: 'البناء بـ c3 وBf4 والضغط على عمود e نصف المفتوح مع تحضير مبادرة على جناح الملك.',
      en: 'Follow with c3, Bf4, and Re1 to control the e-file and build steady kingside pressure.',
    },
    planBlack: {
      ar: 'نشر Nc6 ثم Nf6 وBg4 وتنظيم هجوم الأقلية على جناح الوزير عبر b5-b4.',
      en: 'Develop Nc6, Nf6, and Bg4 while planning a classic b5-b4 minority attack on the queenside.',
    },
  },
  {
    id: 'caro_kann_hillbilly',
    level: 2,
    breadcrumb: [FAM.caroKann, { ar: 'هجوم هيلبيلي (2.Bc4)', en: 'Hillbilly Attack (2.Bc4)' }],
    moves: ['e4', 'c6', 'Bc4'],
    family: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
    name: {
      ar: 'كارو-كان — هجوم هيلبيلي (2.Bc4)',
      en: 'Caro-Kann: Hillbilly Attack (2.Bc4)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'هجوم هيلبيلي الجانبي (2.Bc4) يصوّب الفيل مبكراً نحو f7 ويُخرج الأسود من خطوطه المحفوظة المعتادة.',
      en: 'The offbeat Hillbilly Attack (2.Bc4) aims early at f7 and tries to pull Black out of mainstream Caro-Kann prep.',
    },
    planWhite: {
      ar: 'الحفاظ على نشاط الفيل بـ Bb3 بعد d5 والبحث عن لعب تكتيكي سريع حول الوسط.',
      en: 'Tuck the bishop to b3 after d5 and seek lively, practical piece play.',
    },
    planBlack: {
      ar: 'ضرب الوسط فوراً بـ 2...d5 مع كسب زمن على الفيل وبناء مركز مريح وقوي.',
      en: 'Strike immediately with 2...d5 gaining tempo on the bishop and seizing comfortable central equality.',
    },
  },

  // =========================================================================
  // SICILIAN DEEP INTERNAL SUB-VARIATIONS (6 entries)
  // =========================================================================
  {
    id: 'sicilian_najdorf_english',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianNajdorf, { ar: 'الهجوم الإنجليزي (6.Be3)', en: 'English Attack (6.Be3)' }],
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'صقلي نايدورف — الهجوم الإنجليزي (6.Be3)',
      en: 'Sicilian: Najdorf, English Attack (6.Be3)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الهجوم الإنجليزي العصري (6.Be3) يُحضّر لتشكيلة f3 وQd2 والتبييت الطويل لإطلاق عاصفة بيادق كاسحة بـ g4-h4.',
      en: 'The modern English Attack (6.Be3) prepares f3, Qd2, and O-O-O for a blistering g4-h4 kingside pawn storm.',
    },
    planWhite: {
      ar: 'إكمال التشكيلة بـ f3 وQd2 وO-O-O ثم الانقضاض بـ g4-g5 مع السيطرة على مربع d5.',
      en: 'Set up f3, Qd2, and O-O-O, clamp down on d5, and storm the kingside with g4-g5.',
    },
    planBlack: {
      ar: 'الرد الديناميكي بـ e5 أو e6 وبناء هجوم مضاد خاطف على جناح الوزير عبر b5 وBe6 وRc8.',
      en: 'Counter dynamically with e5 or e6 and race on the queenside with b5, Be6, and Rc8.',
    },
  },
  {
    id: 'sicilian_najdorf_bg5',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianNajdorf, { ar: 'الخط الرئيسي (6.Bg5)', en: 'Bg5 Main Line (6.Bg5)' }],
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'صقلي نايدورف — الخط الرئيسي (6.Bg5)',
      en: 'Sicilian: Najdorf, Bg5 Main Line (6.Bg5)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الخط الرئيسي الأشرس ضد نايدورف (6.Bg5)! يربط حصان f6 ويمنع e5 مباشرة فاتحاً الباب لمعارك فائقة الحدة.',
      en: 'The sharpest classical test of the Najdorf (6.Bg5)! Pins the f6 knight, prevents e5, and invites razor-sharp theory.',
    },
    planWhite: {
      ar: 'دفع f4 وQf3 والتبييت الطويل لاختبار صمود الأسود في الوسط وعلى عمودي d وe.',
      en: 'Advance f4, Qf3, and O-O-O to unleash maximum tactical pressure against Black’s center.',
    },
    planBlack: {
      ar: 'الرد المرن بـ e6 ثم Be7 أو تفريعة البيدق المسموم (Qb6) لتوليد لعب مضاد هائل.',
      en: 'Reply with e6 followed by Be7 or the fiery Poisoned Pawn (Qb6) for intense counterplay.',
    },
  },
  {
    id: 'sicilian_najdorf_sozin',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianNajdorf, { ar: 'فيشر-سوزين (6.Bc4)', en: 'Fischer-Sozin (6.Bc4)' }],
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bc4'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'صقلي نايدورف — هجوم فيشر-سوزين (6.Bc4)',
      en: 'Sicilian: Najdorf, Fischer-Sozin (6.Bc4)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'سلاح بوبي فيشر المفضل (6.Bc4)! يصوّب الفيل مباشرة على القطر a2-g8 الحساس ويضغط على e6 وf7.',
      en: 'Bobby Fischer’s signature weapon (6.Bc4)! Aims straight down the sensitive a2-g8 diagonal at e6 and f7.',
    },
    planWhite: {
      ar: 'دعم الفيل بـ Bb3 وتحضير f4-f5 لاختراق دفاعات الأسود حول e6 وf7.',
      en: 'Tuck the bishop to b3 and build a thematic f4-f5 breakthrough against e6.',
    },
    planBlack: {
      ar: 'إغلاق القطر بـ e6 والانتشار عبر b5 وBb7 أو Nbd7-c5 لتخفيف الضغط وتوليد لعب مضاد.',
      en: 'Blunt the diagonal with e6 and expand with b5 and Bb7/Nbd7-c5.',
    },
  },
  {
    id: 'sicilian_dragon_yugoslav',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianDragon, { ar: 'الهجوم اليوغوسلافي', en: 'Yugoslav Attack' }],
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'صقلي التنين — الهجوم اليوغوسلافي',
      en: 'Sicilian: Dragon, Yugoslav Attack',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الهجوم اليوغوسلافي الأسطوري (Be3 + f3)! يمهّد لـ Qd2 والتبييت الطويل ثم Bh6 وh4-h5 لفتح عمود h على ملك التنين.',
      en: 'The legendary Yugoslav Attack (Be3 and f3)! Prepares Qd2, O-O-O, Bh6, and h4-h5 to pry open the h-file.',
    },
    planWhite: {
      ar: 'تبادل فيل التنين g7 عبر Bh6 وفتح عمود h بدفع h4-h5 بأقصى سرعة ممكنة.',
      en: 'Trade off the g7 dragon bishop via Bh6 and blast open the h-file with h4-h5.',
    },
    planBlack: {
      ar: 'سباق مضاد شرس على جناح الوزير عبر Nc6 وRc8 وQa5 وتضحية الفرق المعتادة Rxc3.',
      en: 'Race down the queenside with Nc6, Rc8, Qa5, and thematic Rxc3 exchange sacrifices.',
    },
  },
  {
    id: 'sicilian_richter_rauzer',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianClassical, { ar: 'ريختر-راوزر (6.Bg5)', en: 'Richter-Rauzer (6.Bg5)' }],
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6', 'Bg5'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'الصقلي الكلاسيكي — هجوم ريختر-راوزر (6.Bg5)',
      en: 'Sicilian: Classical, Richter-Rauzer (6.Bg5)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم ريختر-راوزر (6.Bg5) يهدد بإضعاف هيكل بيادق الأسود عبر Bxf6 ويمهّد للتبييت الطويل وضغط مباشر على عمود d.',
      en: 'The Richter-Rauzer Attack (6.Bg5) threatens to damage Black’s structure with Bxf6 while preparing O-O-O and d-file pressure.',
    },
    planWhite: {
      ar: 'لعب Qd2 وO-O-O مع الضغط المتواصل على بيدق d6 وفتح خطوط على جناح الملك.',
      en: 'Develop Qd2 and O-O-O, piling pressure onto d6 while launching kingside threats.',
    },
    planBlack: {
      ar: 'الرد بـ e6 ثم a6 وBd7-Be7 للبحث عن لعب مضاد سريع على عمود c وجناح الوزير.',
      en: 'Fortify with e6, a6, and Bd7 while generating brisk queenside counterplay along the c-file.',
    },
  },
  {
    id: 'sicilian_closed_traditional_nf3',
    level: 3,
    breadcrumb: [FAM.sicilian, SUB.sicilianClosed, { ar: 'التقليدي (3.Nf3)', en: 'Traditional (3.Nf3)' }],
    moves: ['e4', 'c5', 'Nc3', 'Nc6', 'Nf3'],
    family: { ar: 'الدفاع الصقلي', en: 'Sicilian Defense' },
    name: {
      ar: 'الصقلي المغلق — الخط التقليدي (3.Nf3)',
      en: 'Sicilian: Closed, Traditional (3.Nf3)',
    },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الخط التقليدي المرن (3.Nf3) يبقي خيارات الأبيض مفتوحة بين الانتقال للفيانشيتو أو الضغط الموضعي بـ Bb5 أو d4.',
      en: 'The flexible Traditional Closed Sicilian (3.Nf3) keeps options open between a calm fianchetto, Bb5, or a delayed d4.',
    },
    planWhite: {
      ar: 'إكمال النشر بسلاسة بـ Bb5 أو g3 وتوجيه المعركة نحو مناورات هادئة ومضبوطة.',
      en: 'Develop smoothly with Bb5 or g3 and steer toward controlled, maneuvering middlegame play.',
    },
    planBlack: {
      ar: 'بناء هيكل مرن بـ g6 أو e5 أو Nf6 مع السيطرة على المربعات المركزية.',
      en: 'Build flexibly with g6, e5, or Nf6 to claim your fair share of central space.',
    },
  },

  // =========================================================================
  // FRENCH DEEP INTERNAL SUB-VARIATIONS (5 entries)
  // =========================================================================
  {
    id: 'french_advance_c5',
    level: 3,
    breadcrumb: [FAM.french, SUB.frenchAdvance, { ar: 'الخط الرئيسي (3...c5)', en: 'Main Line (3...c5)' }],
    moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: {
      ar: 'الفرنسي المتقدم — الخط الرئيسي (3...c5)',
      en: 'French: Advance, Main Line (3...c5)',
    },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'الضربة الكلاسيكية (3...c5) تضرب قاعدة سلسلة بيادق الأبيض في d4 فوراً وتشعل الصراع النموذجي للفرنسي المتقدم.',
      en: 'The thematic strike (3...c5) attacks the base of White’s pawn chain on d4 immediately — the defining fight of the Advance French.',
    },
    planWhite: {
      ar: 'تدعيم d4 بـ c3 وNf3 والاحتفاظ بوتد e5 لبناء هجوم طويل النفس على جناح الملك.',
      en: 'Reinforce d4 with c3 and Nf3 while using your e5 wedge to build kingside attacking chances.',
    },
    planBlack: {
      ar: 'تكثيف الضغط على d4 عبر Nc6 وQb6 ثم التفكير بـ Nh6-f5 أو f6 لتفكيك السلسلة.',
      en: 'Pile pressure onto d4 with Nc6, Qb6, and Nh6-f5, reserving f6 to crack the chain.',
    },
  },
  {
    id: 'french_exchange_exd5',
    level: 2,
    breadcrumb: [FAM.french, SUB.frenchExchange],
    moves: ['e4', 'e6', 'd4', 'd5', 'exd5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: {
      ar: 'الفرنسي — تفريعة التبادل (3.exd5)',
      en: 'French: Exchange Variation (3.exd5)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة التبادل (3.exd5) تفتح عمود e مبكراً وتُبسّط الهيكل نحو معركة متناظرة تعتمد على نشاط القطع.',
      en: 'The Exchange French (3.exd5) opens the e-file immediately and steers into a symmetrical battle of piece activity.',
    },
    planWhite: {
      ar: 'البحث عن اختلال نشط بعد 3...exd5 عبر c4 أو التبييت المعاكس لمنع التعادل الهادئ.',
      en: 'After 3...exd5, create practical imbalance with c4 or opposite-side castling.',
    },
    planBlack: {
      ar: 'استعادة البيدق بـ exd5 ونشر فيل c8 بحرية تامة دون أي قيود هيكلية.',
      en: 'Recapture exd5 and enjoy effortless development of your light-squared bishop.',
    },
  },
  {
    id: 'french_winawer_main',
    level: 3,
    breadcrumb: [FAM.french, SUB.frenchWinawer, { ar: 'الخط الرئيسي (4.e5 c5)', en: 'Main Line (4.e5 c5)' }],
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: {
      ar: 'الفرنسي فيناور — الخط الرئيسي (4.e5 c5)',
      en: 'French: Winawer, Main Line (4.e5 c5)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'ذروة الصراع في تفريعة فيناور (4.e5 c5): الأبيض يراهن على المربعات السوداء وزوج الفيلة، والأسود يهاجم الوسط وبيدق c3.',
      en: 'The sharp heart of the Winawer (4.e5 c5): White plays for dark squares and the bishop pair while Black shreds the center.',
    },
    planWhite: {
      ar: 'دفع a3 لاستفزاز Bxc3 ثم إطلاق هجوم خاطف بالوزير Qg4 ضد جناح ملك الأسود المكشوف.',
      en: 'Play a3 to win the bishop pair and unleash Qg4 against Black’s weakened dark squares.',
    },
    planBlack: {
      ar: 'تدمير هيكل الأبيض بـ Bxc3 وNe7 وQc7 مع لعب مضاد عنيف في الوسط وجناح الوزير.',
      en: 'Damage White’s queenside with Bxc3 and counterstrike relentlessly with Ne7 and Qc7.',
    },
  },
  {
    id: 'french_steinitz',
    level: 3,
    breadcrumb: [FAM.french, SUB.frenchClassical, { ar: 'تفريعة شتاينتس', en: 'Steinitz Variation' }],
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: {
      ar: 'الفرنسي الكلاسيكي — تفريعة شتاينتس (4.e5 Nfd7)',
      en: 'French: Classical, Steinitz Variation',
    },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'تفريعة شتاينتس (4.e5 Nfd7) تثبّت تفوق المساحة للأبيض وتفتح الطريق لهجوم f4 بينما يجهّز الأسود لضربة c5.',
      en: 'The Steinitz Variation (4.e5 Nfd7) claims central space and clears the way for f4 while Black prepares the c5 break.',
    },
    planWhite: {
      ar: 'دعم السلسلة بـ f4 وNf3 ثم Be3 وتوسيع الهجوم التدريجي على جناح الملك.',
      en: 'Reinforce the chain with f4, Nf3, and Be3 to build a powerful kingside offensive.',
    },
    planBlack: {
      ar: 'ضرب المركز فوراً بـ c5 وNc6 وتفجير قاعدة السلسلة لاحقاً بـ f6.',
      en: 'Counterattack immediately with c5 and Nc6, reserving f6 to undermine White’s center.',
    },
  },
  {
    id: 'french_tarrasch_open',
    level: 3,
    breadcrumb: [FAM.french, SUB.frenchTarrasch, { ar: 'التفريع المفتوح (3...c5)', en: 'Open (3...c5)' }],
    moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5'],
    family: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
    name: {
      ar: 'الفرنسي تاراش — التفريع المفتوح (3...c5)',
      en: 'French: Tarrasch, Open Variation (3...c5)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'تاراش المفتوح (3...c5) يتحدى الوسط مباشرة ويقود غالباً إلى معارك بيدق الوزير المعزول (IQP) المليئة بنشاط القطع.',
      en: 'The Open Tarrasch (3...c5) strikes the center right away, often producing lively Isolated Queen’s Pawn (IQP) positions.',
    },
    planWhite: {
      ar: 'الضغط على بيدق d5 المعزول وحصار مربع d4 للوصول إلى تفوق موضعي واضح في النهاية.',
      en: 'Blockade d4 and target Black’s isolated d5 pawn toward a pleasant positional endgame.',
    },
    planBlack: {
      ar: 'تعويض هيكل البيدق المعزول بنشر سريع ونشاط قوي للقطع على الوسط وجناح الملك.',
      en: 'Use active piece play and open diagonals to generate dynamic compensation.',
    },
  },

  // =========================================================================
  // ITALIAN DEEP INTERNAL SUB-VARIATIONS (3 entries)
  // =========================================================================
  {
    id: 'italian_giuoco_piano_c3',
    level: 3,
    breadcrumb: [FAM.italian, SUB.giuocoPiano, { ar: 'الخط الرئيسي (4.c3)', en: 'Main Line (4.c3)' }],
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: {
      ar: 'الإيطالي جوكو بيانو — الخط الرئيسي (4.c3)',
      en: 'Italian: Giuoco Piano, Main Line (4.c3)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'النقلة الكلاسيكية (4.c3) تحضّر لبناء مركز بيادق مثالي بدفع d4 والسيطرة القوية على قلب الرقعة.',
      en: 'The principled 4.c3 prepares a full central pawn duo with d4 to fight aggressively for central space.',
    },
    planWhite: {
      ar: 'التقدم بـ d4 أو الانتقال المرن إلى خطط d3 مع الحفاظ على ملاذ للفيل في c2.',
      en: 'Advance d4 directly or pivot flexibly with d3 while securing a c2 retreat for the bishop.',
    },
    planBlack: {
      ar: 'نشر الحصان Nf6 لمهاجمة e4 فوراً وإعداد الرد المركزي d5 في التوقيت المناسب.',
      en: 'Counterattack e4 right away with Nf6 and prepare a timely d5 central strike.',
    },
  },
  {
    id: 'italian_giuoco_pianissimo_d3',
    level: 3,
    breadcrumb: [FAM.italian, SUB.giuocoPiano, { ar: 'جوكو بيانيسيمو (4.d3)', en: 'Giuoco Pianissimo (4.d3)' }],
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: {
      ar: 'الإيطالي — جوكو بيانيسيمو (4.d3)',
      en: 'Italian: Giuoco Pianissimo (4.d3)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'جوكو بيانيسيمو الهادئ (4.d3) يثبّت e4 ويحول الإيطالي إلى معركة استراتيجية عميقة طويلة النفس على طريقة كبار الأساتذة.',
      en: 'The quiet Giuoco Pianissimo (4.d3) fortifies e4 and transforms the Italian into a rich, slow-burning grandmaster maneuvering battle.',
    },
    planWhite: {
      ar: 'التبييت ثم c3 ومناورة الحصان Nbd2-f1-g3 لتجميع القطع بهدوء نحو جناح الملك.',
      en: 'Castle, play c3, and reroute Nbd2-f1-g3 to quietly mass pieces toward the kingside.',
    },
    planBlack: {
      ar: 'تأمين الفيل بـ a6-Ba7 ثم d6 والتبييت والقتال على المربعات المركزية بصبر.',
      en: 'Preserve the bishop with a6/Ba7, play d6, castle safely, and contest central squares patiently.',
    },
  },
  {
    id: 'italian_fried_liver',
    level: 3,
    breadcrumb: [FAM.italian, SUB.twoKnights, { ar: 'هجوم الحصان (4.Ng5)', en: 'Knight Attack (4.Ng5)' }],
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5'],
    family: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
    name: {
      ar: 'الإيطالي بحصانين — هجوم الحصان / الكبد المقلي (4.Ng5)',
      en: 'Italian: Two Knights, Knight Attack (4.Ng5)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم 4.Ng5 الناري! يهاجم مربع f7 الضعيف بالحصان والفيل معاً ويُجبر الأسود على رد دقيق وفوري عبر 4...d5.',
      en: 'The fiery Knight Attack (4.Ng5)! Strikes f7 immediately with knight and bishop, demanding Black’s exact 4...d5 counter.',
    },
    planWhite: {
      ar: 'كسب بيدق بعد 4...d5 5.exd5 مع الصمود أمام المبادرة المضادة والاحتفاظ بالتفوق المادي.',
      en: 'Win the d5 pawn after 4...d5 5.exd5 and consolidate your material edge against Black’s initiative.',
    },
    planBlack: {
      ar: 'إغلاق القطر بـ 4...d5 ثم 5...Na5 (أو b5/Nd4) لانتزاع المبادرة ونشاط القطع بدلاً من 5...Nxd5 المحفوف بالمخاطر.',
      en: 'Block the diagonal with 4...d5 and meet 5.exd5 with 5...Na5 for brisk initiative (avoiding 5...Nxd5?!).',
    },
  },

  // =========================================================================
  // QUEEN'S GAMBIT & 1.d4 DEEP INTERNAL SUB-VARIATIONS (11 entries)
  // =========================================================================
  {
    id: 'qgd_harrwitz',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'هجوم هارفيتس (Bf4)', en: 'Harrwitz Attack (Bf4)' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bf4'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — هجوم هارفيتس (Bf4)',
      en: "Queen's Gambit Declined: Harrwitz Attack (Bf4)",
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم هارفيتس العصري (Bf4) يفرض ضغطاً مزمناً على مربع c7 والقطر h2-b8 قبل أن يكمل الأسود تحرير موقفه.',
      en: 'The modern Harrwitz Attack (Bf4) exerts nagging pressure on c7 and the h2-b8 diagonal before Black can equalize.',
    },
    planWhite: {
      ar: 'دعم الفيل بـ e3 وNf3 والسيطرة على عمود c ومربع e5 لتقييد قطع الأسود.',
      en: 'Follow with e3 and Nf3, dominating the c-file and e5 square to squeeze Black’s camp.',
    },
    planBlack: {
      ar: 'التحدي النشط عبر c5 أو Bd6 لمبادلة فيل هارفيتس القوي وتحرير الموقف.',
      en: 'Challenge White actively with c5 or Bd6 to trade off the powerful f4 bishop.',
    },
  },
  {
    id: 'qgd_harrwitz_main',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'هجوم هارفيتس (Bf4)', en: 'Harrwitz Attack (Bf4)' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Be7', 'Bf4'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — هجوم هارفيتس (Bf4)',
      en: "Queen's Gambit Declined: Harrwitz Attack (Bf4)",
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'هجوم هارفيتس الكلاسيكي (Bf4 بعد Be7) يضع الفيل على القطر الذهبي h2-b8 لمضايقة جناح وزير الأسود ومنع c5 السهل.',
      en: 'The mainline Harrwitz Attack (Bf4 after Be7) plants the bishop on the prime h2-b8 diagonal to hamper Black’s c5 break.',
    },
    planWhite: {
      ar: 'اللعب المنظم بـ e3 وRc1 ثم استثمار ضغط عمود c ومربع e5.',
      en: 'Coordinate e3, Rc1, and Bd3 to maximize c-file and central pressure.',
    },
    planBlack: {
      ar: 'التبييت ثم تحضير ضربة c5 أو b6-Bb7 لتنشيط القطع وموازنة الوسط.',
      en: 'Castle safely and prepare c5 or b6/Bb7 to activate your queenside pieces.',
    },
  },
  {
    id: 'qgd_ragozin',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'دفاع راغوزين (Bb4)', en: 'Ragozin Defense (Bb4)' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Bb4'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — دفاع راغوزين (Bb4)',
      en: "Queen's Gambit Declined: Ragozin Defense (Bb4)",
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'دفاع راغوزين النشط (Bb4) يدمج صلابة QGD مع ربط النيمزو-هندي لانتزاع نشاط فوري للقطع على حساب التوتر التكتيكي.',
      en: 'The active Ragozin Defense (Bb4) blends QGD solidity with a Nimzo-style pin to generate immediate dynamic piece play.',
    },
    planWhite: {
      ar: 'استغلال الربط بـ Qa4+ أو cxd5 ثم Bg5 لفرض ضغط مركزي والحصول على زوج الفيلة.',
      en: 'Challenge the pin with Qa4+ or cxd5/Bg5 to claim central control and the bishop pair.',
    },
    planBlack: {
      ar: 'التبييت السريع وضرب الوسط بـ dxc4 أو c5 مع استثمار نشاط القطع الخفيفة.',
      en: 'Castle quickly and strike with dxc4 or c5 backed by lively minor-piece activity.',
    },
  },
  {
    id: 'qgd_cambridge_springs',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'كامبريدج سبرينغز', en: 'Cambridge Springs' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Nbd7', 'e3', 'c6', 'Nf3', 'Qa5'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — دفاع كامبريدج سبرينغز (Qa5)',
      en: "Queen's Gambit Declined: Cambridge Springs",
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'فخ كامبريدج سبرينغز الكلاسيكي (Qa5)! يفك ربط حصان f6 ويضغط على c3 وفيل g5 بضربات تكتيكية مثل Ne4 وBb4.',
      en: 'The tricky Cambridge Springs (Qa5)! Unpins the f6 knight and aims tactical shots like Ne4 and Bb4 at c3 and g5.',
    },
    planWhite: {
      ar: 'تحييد التهديدات بـ Nd2 أو cxd5 مع الاحتفاظ بالسيطرة المركزية الهادئة.',
      en: 'Defuse tactical threats accurately with Nd2 or cxd5 to keep a slight central edge.',
    },
    planBlack: {
      ar: 'استغلال الربط على c3 عبر Bb4 وNe4 والضغط المكثف على جناح الوزير.',
      en: 'Exploit the pin along a5-e1 with Bb4 and Ne4 to seize sharp tactical counterplay.',
    },
  },
  {
    id: 'qgd_exchange_cxd5',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'تفريعة التبادل', en: 'Exchange Variation' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — تفريعة التبادل (cxd5)',
      en: "Queen's Gambit Declined: Exchange Variation",
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة التبادل (cxd5) تحدد هيكل كارلسباد الاستراتيجي وتمهّد لهجوم الأقلية الشهير (b4-b5) أو الاختراق المركزي e4.',
      en: 'The Exchange Variation (cxd5) fixes the classic Carlsbad structure, opening plans for a queenside minority attack or e4.',
    },
    planWhite: {
      ar: 'تنظيم هجوم الأقلية b4-b5 لتفكيك جناح وزير الأسود أو البناء لـ f3 وe4.',
      en: 'Launch a b4-b5 minority attack on the queenside or prepare a central f3-e4 push.',
    },
    planBlack: {
      ar: 'تدعيم جناح الوزير بـ c6 والبحث عن نشاط مضاد على جناح الملك وعمود e.',
      en: 'Fortify the queenside with c6 and seek active kingside counterplay along the e-file.',
    },
  },
  {
    id: 'qgd_exchange_early',
    level: 3,
    breadcrumb: [FAM.queensGambit, FAM.qgd, { ar: 'تفريعة التبادل', en: 'Exchange Variation' }],
    moves: ['d4', 'd5', 'c4', 'e6', 'cxd5', 'exd5'],
    family: { ar: 'غامبيت الوزير المرفوض', en: "Queen's Gambit Declined" },
    name: {
      ar: 'غامبيت الوزير المرفوض — التبادل المبكر (3.cxd5 exd5)',
      en: "Queen's Gambit Declined: Early Exchange",
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'التبادل المبكر في غامبيت الوزير يثبّت هيكل كارلسباد منذ النقلة الثالثة ويقود لمعركة خطط موضعية نقية.',
      en: 'The Early Exchange fixes the Carlsbad pawn structure on move three, leading to a pure strategic battle.',
    },
    planWhite: {
      ar: 'نشر القطع بمرونة (Nc3, Bf4/Bg5, e3, Bd3) ثم التقدم بهجوم الأقلية أو دفع e4.',
      en: 'Develop smoothly (Nc3, Bf4/Bg5, Bd3) and choose between a minority attack or e4.',
    },
    planBlack: {
      ar: 'الانتشار السريع بـ c6 وNf6 وBd6-O-O مع السيطرة على المربعات المركزية.',
      en: 'Develop c6, Nf6, and Bd6/Be7 solidly while contesting e4 and the queenside.',
    },
  },
  {
    id: 'nimzo_rubinstein',
    level: 3,
    breadcrumb: [FAM.nimzo, { ar: 'نظام روبنشتاين (4.e3)', en: 'Rubinstein System (4.e3)' }],
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3'],
    family: { ar: 'الدفاع النيمزو-هندي', en: 'Nimzo-Indian Defense' },
    name: {
      ar: 'النيمزو-هندي — نظام روبنشتاين (4.e3)',
      en: 'Nimzo-Indian: Rubinstein System (4.e3)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'نظام روبنشتاين الكلاسيكي (4.e3) يُكمل انتشار جناح الملك بسلاسة ويقبل بمرونة عالية بهيكل بيادق ديناميكي.',
      en: 'The classical Rubinstein System (4.e3) develops the kingside harmoniously while keeping rich structural flexibility.',
    },
    planWhite: {
      ar: 'تطوير Bd3 وNe2 والتبييت السريع ثم التحضير لدفع f3-e4 للسيطرة على الوسط.',
      en: 'Play Bd3, Ne2, and O-O, preparing an ambitious central expansion with f3 and e4.',
    },
    planBlack: {
      ar: 'مواجهة الوسط عبر c5 أو d5 أو b6-Bb7 لمنع الأبيض من إقامة مركز بيادق قوي.',
      en: 'Challenge the center immediately with c5, d5, or b6/Bb7 to prevent a free e4 push.',
    },
  },
  {
    id: 'nimzo_classical',
    level: 3,
    breadcrumb: [FAM.nimzo, { ar: 'الكلاسيكي (4.Qc2)', en: 'Classical (4.Qc2)' }],
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2'],
    family: { ar: 'الدفاع النيمزو-هندي', en: 'Nimzo-Indian Defense' },
    name: {
      ar: 'النيمزو-هندي — التفريعة الكلاسيكية (4.Qc2)',
      en: 'Nimzo-Indian: Classical Variation (4.Qc2)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'تفريعة كابابلانكا الكلاسيكية (4.Qc2) تحمي مربع c3 لتفادي مضاعفة البيادق مع الضغط على مربع e4 وزوج الفيلة.',
      en: 'Capablanca’s Classical Variation (4.Qc2) defends c3 to avoid doubled pawns while eyeing the bishop pair and e4.',
    },
    planWhite: {
      ar: 'إحراج الفيل بـ a3 للحصول على زوج الفيلة بدون أي تشويه في هيكل بيادق جناح الوزير.',
      en: 'Ask the bishop the question with a3 to claim the bishop pair with an intact structure.',
    },
    planBlack: {
      ar: 'استغلال خروج الوزير المبكر بالانتشار السريع (O-O, d5, c5) ومهاجمة الوسط فوراً.',
      en: 'Exploit White’s early queen move with rapid development (O-O, d5, c5) and central strikes.',
    },
  },
  {
    id: 'nimzo_samisch',
    level: 3,
    breadcrumb: [FAM.nimzo, { ar: 'تفريعة ساميش (4.a3)', en: 'Sämisch (4.a3)' }],
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'a3'],
    family: { ar: 'الدفاع النيمزو-هندي', en: 'Nimzo-Indian Defense' },
    name: {
      ar: 'النيمزو-هندي — تفريعة ساميش (4.a3)',
      en: 'Nimzo-Indian: Sämisch Variation (4.a3)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة ساميش الحادة (4.a3) تُجبر الفيل على الحسم فوراً وتراهن على زوج الفيلة ومركز ساحق مقابل بيادق c المتراكبة.',
      en: 'The uncompromising Sämisch (4.a3) forces an immediate decision, trading doubled c-pawns for the bishop pair and a huge center.',
    },
    planWhite: {
      ar: 'بناء جدار مركزي هائل بـ f3 وe4 ثم إطلاق هجوم كاسح على جناح الملك بزوج الفيلة.',
      en: 'Build a massive f3-e4 pawn center and launch an all-out kingside attack with both bishops.',
    },
    planBlack: {
      ar: 'حصار بيدق c4 الضعيف عبر c5 وNc6 وBa6-Na5 لشل حركة الأبيض على جناح الوزير.',
      en: 'Blockade and gang up on the weak c4 pawn with c5, Nc6, Ba6, and Na5.',
    },
  },
  {
    id: 'grunfeld_exchange',
    level: 3,
    breadcrumb: [FAM.grunfeld, { ar: 'تفريعة التبادل', en: 'Exchange Variation' }],
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3'],
    family: { ar: 'دفاع غرونفيلد', en: 'Grünfeld Defense' },
    name: {
      ar: 'دفاع غرونفيلد — تفريعة التبادل',
      en: 'Grünfeld Defense: Exchange Variation',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'الصدام الأيقوني في غرونفيلد (تفريعة التبادل)! الأبيض يمتلك وسطاً عريضاً (c3-d4-e4) والأسود ينقض عليه بفيل g7 وضربة c5.',
      en: 'The iconic clash of the Grünfeld Exchange! White erects a towering c3-d4-e4 center while Black hammers it with Bg7 and c5.',
    },
    planWhite: {
      ar: 'حماية المركز المتكامل وتطوير Bc4/Be3 وNe2 ثم التقدم الحاسم بـ d5 أو الهجوم على جناح الملك.',
      en: 'Fortify the broad pawn center, develop smoothly, and push d5 or mount a kingside attack.',
    },
    planBlack: {
      ar: 'قصف مربع d4 بكل قوة عبر Bg7 وc5 وNc6 والاستثمار في أغلبية جناح الوزير في النهاية.',
      en: 'Bombard d4 relentlessly with Bg7, c5, and Nc6 while banking on your queenside majority.',
    },
  },
  {
    id: 'catalan_early',
    level: 2,
    breadcrumb: [FAM.queensGambit, FAM.catalan],
    moves: ['d4', 'd5', 'c4', 'e6', 'Nf3', 'Nf6', 'g3'],
    family: { ar: 'الافتتاح الكتالوني', en: 'Catalan Opening' },
    name: {
      ar: 'الافتتاح الكتالوني (g3 + Bg2)',
      en: 'Catalan Opening (g3 + Bg2)',
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'النقلة الكتالونية (g3) تُمهّد لتثبيت الفيل على القطر الطويل g2 وبسط ضغط موضعي خانق على جناح وزير الأسود.',
      en: 'Steering into the Catalan (g3) to fianchetto on g2 and apply relentless long-diagonal pressure on Black’s queenside.',
    },
    planWhite: {
      ar: 'نشر Bg2 والتبييت السريع والضغط المستمر على بيدق d5 وجناح الوزير.',
      en: 'Complete Bg2 and O-O, letting the g2 bishop radiate pressure across the entire board.',
    },
    planBlack: {
      ar: 'الاختيار بين الكتالوني المفتوح (dxc4) أو المغلق المتين (Be7 وO-O وc6) لتحييد القطر الطويل.',
      en: 'Choose between the sharp Open Catalan (dxc4) or a solid Closed setup (Be7, c6) to blunt Bg2.',
    },
  },

  // =========================================================================
  // SCOTCH, PETROV, SCANDINAVIAN & ENGLISH SUB-VARIATIONS (7 entries)
  // =========================================================================
  {
    id: 'scotch_classical',
    level: 3,
    breadcrumb: [FAM.scotch, { ar: 'الكلاسيكي (4...Bc5)', en: 'Classical (4...Bc5)' }],
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5'],
    family: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
    name: {
      ar: 'الإسكتلندي — التفريعة الكلاسيكية (4...Bc5)',
      en: 'Scotch Game: Classical Variation (4...Bc5)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'التفريعة الكلاسيكية في الإسكتلندي (4...Bc5) تهاجم الحصان في d4 مباشرة وتقود لنشاط تكتيكي مفتوح وسريع.',
      en: 'The Classical Scotch (4...Bc5) immediately pressures the d4 knight, sparking fast, open tactical play.',
    },
    planWhite: {
      ar: 'تدعيم الحصان بـ Be3 أو تصفية الوسط بـ Nxc6 واستثمار المساحة والانتشار السريع.',
      en: 'Support d4 with Be3 or trade Nxc6 to press your central space and quick piece activity.',
    },
    planBlack: {
      ar: 'مواصلة الضغط بـ Qf6 وإكمال التطور السلس دون السماح للأبيض بالهيمنة على الوسط.',
      en: 'Keep up active pressure with Qf6 and rapid development to contest the open center.',
    },
  },
  {
    id: 'scotch_mieses',
    level: 3,
    breadcrumb: [FAM.scotch, { ar: 'تفريعة ميزس', en: 'Mieses Variation' }],
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5'],
    family: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
    name: {
      ar: 'الإسكتلندي — تفريعة ميزس (6.e5)',
      en: 'Scotch Game: Mieses Variation (6.e5)',
    },
    style: 'sharp_attack',
    moveIdea: {
      ar: 'تفريعة ميزس الشهيرة (6.e5) تدفع حصان الأسود للتراجع وتستهدف إضعاف هيكل بيادق جناح الوزير المتراكبة.',
      en: 'The sharp Mieses Variation (6.e5) drives Black’s knight back while eyeing Black’s doubled c-pawns long-term.',
    },
    planWhite: {
      ar: 'السيطرة على المساحة مع Qe2 وNd2 واستثمار هيكل بيادق أفضل في وسط ونهاية المباراة.',
      en: 'Consolidate space with Qe2 and Nd2 while banking on your healthier pawn structure.',
    },
    planBlack: {
      ar: 'الربط النشط بـ Qe7 ثم Nd5 والبحث عن لعب مضاد حيوي بـ d6 قبل أن يتثبت الأبيض.',
      en: 'Pin e5 with Qe7, reroute Nd5, and generate brisk counterplay via d6.',
    },
  },
  {
    id: 'petrov_classical',
    level: 3,
    breadcrumb: [FAM.petrov, { ar: 'الهجوم الكلاسيكي', en: 'Classical Attack' }],
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4'],
    family: { ar: 'دفاع بتروف', en: "Petrov's Defense" },
    name: {
      ar: 'دفاع بتروف — الهجوم الكلاسيكي (5.d4)',
      en: "Petrov's Defense: Classical Attack (5.d4)",
    },
    style: 'solid_positional',
    moveIdea: {
      ar: 'الهجوم الكلاسيكي في بتروف (5.d4) يبسط سيطرة متينة على الوسط ويحاول اختبار استقرار حصان الأسود في e4.',
      en: 'The Classical Attack in the Petrov (5.d4) claims central space and tests the outpost of Black’s e4 knight.',
    },
    planWhite: {
      ar: 'نشر Bd3 وO-O ثم c4 لطرد حصان e4 وكسب مبادرة عملية على عمود e.',
      en: 'Play Bd3, O-O, and c4 to challenge the e4 knight and press along the e-file.',
    },
    planBlack: {
      ar: 'تدعيم الحصان بـ d5 ثم Be7/Bd6 وNc6 والوصول إلى موقف متوازن ومتين جداً.',
      en: 'Anchor the knight with d5, develop Be7/Nc6 smoothly, and maintain rock-solid balance.',
    },
  },
  {
    id: 'petrov_stafford',
    level: 3,
    breadcrumb: [FAM.petrov, { ar: 'غامبيت ستافورد (3...Nc6)', en: 'Stafford Gambit (3...Nc6)' }],
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6'],
    family: { ar: 'دفاع بتروف', en: "Petrov's Defense" },
    name: {
      ar: 'دفاع بتروف — غامبيت ستافورد (3...Nc6)',
      en: "Petrov's Defense: Stafford Gambit (3...Nc6)",
    },
    style: 'gambit',
    moveIdea: {
      ar: 'غامبيت ستافورد الفخّي (3...Nc6)! يضحي ببيدق لفتح خطوط سريعة للوزير والفيلين ونصب فخاخ تكتيكية خطيرة حول جناح الملك.',
      en: 'The trappy Stafford Gambit (3...Nc6)! Sacrifices a pawn for rapid piece lines and deadly kingside tactical traps.',
    },
    planWhite: {
      ar: 'التعامل الهادئ والدقيق بعد Nxc6 dxc6 عبر d3 أو f3 دون الوقوع في فخاخ Bc5 وNg4.',
      en: 'Stay calm after Nxc6 dxc6 with accurate moves like d3 or f3, sidestepping Bc5/Ng4 tricks.',
    },
    planBlack: {
      ar: 'استغلال الخطوط المفتوحة بـ Bc5 وNg4 وQh4 لمباغتة الأبيض قبل أن يُكمل تبييته.',
      en: 'Unleash Bc5, Ng4, and Qh4 rapidly to overwhelm White before they consolidate.',
    },
  },
  {
    id: 'scandinavian_qxd5',
    level: 2,
    breadcrumb: [FAM.scandinavian, { ar: 'الخط الرئيسي (2...Qxd5)', en: 'Main Line (2...Qxd5)' }],
    moves: ['e4', 'd5', 'exd5', 'Qxd5'],
    family: { ar: 'الدفاع الإسكندنافي', en: 'Scandinavian Defense' },
    name: {
      ar: 'الإسكندنافي — الخط الرئيسي (2...Qxd5)',
      en: 'Scandinavian: Main Line (2...Qxd5)',
    },
    style: 'tactical_open',
    moveIdea: {
      ar: 'استعادة البيدق بالوزير (2...Qxd5) تضمن تصفية الوسط فوراً مع الاستعداد لسحب الوزير بأمان إلى a5 أو d6 أو d8.',
      en: 'Recapturing immediately with 2...Qxd5 clears the center right away, preparing a safe queen retreat to a5, d6, or d8.',
    },
    planWhite: {
      ar: 'كسب زمن فوري بنقلة 3.Nc3 ثم d4 والانتشار السريع للضغط على تأخر الأسود في النشر.',
      en: 'Gain instant tempo with 3.Nc3 followed by d4 and rapid development.',
    },
    planBlack: {
      ar: 'تأمين الوزير ثم إخراج فيل المربعات الفاتحة مبكراً وبناء جدار صلب بـ c6 وe6.',
      en: 'Tuck the queen safely, develop the light-squared bishop outside the chain, and fortify with c6-e6.',
    },
  },
  {
    id: 'scandinavian_modern',
    level: 2,
    breadcrumb: [FAM.scandinavian, { ar: 'الحديث (2...Nf6)', en: 'Modern (2...Nf6)' }],
    moves: ['e4', 'd5', 'exd5', 'Nf6'],
    family: { ar: 'الدفاع الإسكندنافي', en: 'Scandinavian Defense' },
    name: {
      ar: 'الإسكندنافي — التفريع الحديث (2...Nf6)',
      en: 'Scandinavian: Modern Variation (2...Nf6)',
    },
    style: 'gambit',
    moveIdea: {
      ar: 'الإسكندنافي الحديث (2...Nf6) يتجنب تعريض الوزير المبكر ويستعد لاستعادة d5 بالحصان أو الدخول في غامبيت ديناميكي.',
      en: 'The Modern Scandinavian (2...Nf6) avoids exposing the queen early, preparing Nxd5 or lively gambit play.',
    },
    planWhite: {
      ar: 'الرد الهادئ بـ d4 وNf3 (أو c4 للتمسك بالبيدق) مع الاحتفاظ بتفوق في المساحة.',
      en: 'Play calmly with d4 and Nf3 (or c4 to challenge Black) to retain a space edge.',
    },
    planBlack: {
      ar: 'استعادة d5 بنشاط عبر Nxd5 أو إشعال الموقف بـ Bg4 للحصول على انتشار سريع وحر.',
      en: 'Recapture actively with Nxd5 or spice things up with Bg4 for swift, free development.',
    },
  },
  {
    id: 'english_four_knights',
    level: 3,
    breadcrumb: [FAM.english, SUB.engReversedSic, { ar: 'الأحصنة الأربعة', en: 'Four Knights' }],
    moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6'],
    family: { ar: 'الافتتاح الإنجليزي', en: 'English Opening' },
    name: {
      ar: 'الإنجليزي — صقلي معكوس: الأحصنة الأربعة',
      en: 'English: Reversed Sicilian, Four Knights',
    },
    style: 'closed_maneuver',
    moveIdea: {
      ar: 'تفريعة الأحصنة الأربعة في الإنجليزي تضع القطع الخفيفة في مواقع مرنة وتفتح الطريق لـ g3 أو e3 أو d4 الموقوت.',
      en: 'The English Four Knights develops all knights harmoniously, preparing a flexible g3 fianchetto, e3, or a well-timed d4.',
    },
    planWhite: {
      ar: 'الفيانشيتو بـ g3 وBg2 أو فتح الوسط بـ d4 لاستثمار الإيقاع الإضافي كصقلي معكوس.',
      en: 'Fianchetto with g3/Bg2 or break centrally with d4 to leverage your extra tempo.',
    },
    planBlack: {
      ar: 'الضغط النشط بـ Bb4 أو d5 في الوسط لمنع الأبيض من فرض إيقاعه الهادئ.',
      en: 'Stay active with Bb4 or a central d5 strike so White cannot dictate the tempo.',
    },
  },
];

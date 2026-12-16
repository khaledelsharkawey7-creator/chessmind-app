import {
  AnalyzedGame,
  AppLanguage,
  GamePhase,
  GameSpeed,
  MistakeCategory,
  PlayerColor,
  TacticalSubTheme,
} from '../types/chess';
import {
  CATEGORY_ARABIC,
  CATEGORY_ENGLISH,
  MOVE_KIND_ARABIC,
  MOVE_KIND_ENGLISH,
  PHASE_ARABIC,
  PHASE_ENGLISH,
  PIECE_ARABIC_NAMES,
  PIECE_ENGLISH_NAMES,
  SUBTHEME_ARABIC,
  SUBTHEME_ENGLISH,
  resolveMistakeExplanation,
} from './mistakeClassifier';

export interface OpeningStatRow {
  key: string;
  eco: string;
  openingName: string;
  color: PlayerColor;
  gamesCount: number;
  wins: number;
  draws: number;
  losses: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
  avgAccuracy15: number;
  avgOutOfBookMove: number;
  compositeScore: number;
  gameIds: string[];
}

export interface OpeningVariationRow extends OpeningStatRow {
  variationName: string;
}

export interface OpeningFamilyRow {
  key: string;
  familyName: string;
  ecoRange: string;
  color: PlayerColor;
  gamesCount: number;
  wins: number;
  draws: number;
  losses: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
  avgAccuracy: number;
  avgAccuracy15: number;
  avgOutOfBookMove: number;
  gameIds: string[];
  variations: OpeningVariationRow[];
}

export interface MistakeExampleRef {
  gameId: string;
  ply: number;
  moveNumber: number;
  san: string;
  bestMoveSan: string;
  opponentName: string;
  winLoss: number;
  explanationAr: string;
  explanationEn: string;
}

export interface RecurringMistakePattern {
  id: string;
  titleAr: string;
  titleEn: string;
  category: MistakeCategory;
  subTheme: TacticalSubTheme;
  phase: GamePhase;
  count: number;
  gameIds: string[];
  examples: MistakeExampleRef[];
}

export interface DistributionBucket {
  key: string;
  labelAr: string;
  labelEn: string;
  count: number;
  percentage: number;
  gameIds: string[];
}

export interface TimeOfDayStat {
  periodKey: 'morning' | 'afternoon' | 'evening' | 'night';
  labelAr: string;
  labelEn: string;
  hoursLabel: string;
  gamesCount: number;
  winPct: number;
  avgAccuracy: number;
  blundersPerGame: number;
  gameIds: string[];
}

export interface TimelinePoint {
  gameId: string;
  platform: 'lichess' | 'chess.com';
  date: number;
  dateLabel: string;
  speed: GameSpeed;
  rating: number;
  accuracy: number;
  acpl: number;
  opponentName: string;
  result: string;
}

export interface ComprehensiveAnalytics {
  totalGames: number;
  allGameIds: string[];
  wins: number;
  winGameIds: string[];
  draws: number;
  drawGameIds: string[];
  losses: number;
  lossGameIds: string[];
  avgAccuracy: number;
  avgAcpl: number;
  estimatedLevelLabelAr: string;
  estimatedLevelLabelEn: string;
  estimatedEloRange: string;
  lichessGamesCount: number;
  chessComGamesCount: number;
  totalInaccuracies: number;
  inaccuracyGameIds: string[];
  totalMistakes: number;
  mistakeGameIds: string[];
  totalBlunders: number;
  blunderGameIds: string[];

  // Section 3: Error distributions & Top 5 patterns
  byPhase: DistributionBucket[];
  byCategory: DistributionBucket[];
  byPositionState: DistributionBucket[];
  byPiece: DistributionBucket[];
  byMoveKind: DistributionBucket[];
  top5Patterns: RecurringMistakePattern[];

  // Section 4.1: Openings separated by White & Black (individual + Opening Families)
  whiteOpenings: OpeningStatRow[];
  blackOpenings: OpeningStatRow[];
  whiteOpeningFamilies: OpeningFamilyRow[];
  blackOpeningFamilies: OpeningFamilyRow[];
  best3Openings: OpeningStatRow[];
  worst3Openings: OpeningStatRow[];

  // Section 4.2: Tactics
  executedTacticsCount: number;
  executedTacticsGameIds: string[];
  missedTacticsCount: number;
  missedTacticsGameIds: string[];
  tacticsDiscoveryRate: number;
  weakestTacticalThemes: DistributionBucket[];

  // Section 4.3: Strategy & Phase accuracy & Advantage conversion
  phaseAccuracy: Record<GamePhase, { avg: number; movesCount: number; gameIds: string[] }>;
  reachedPlus2Count: number;
  reachedPlus2GameIds: string[];
  convertedPlus2Count: number;
  convertedPlus2GameIds: string[];
  failedPlus2Count: number;
  failedPlus2GameIds: string[];
  conversionRatePct: number;
  endgameGamesCount: number;
  endgameGameIds: string[];
  lostEndgamesCount: number;
  lostEndgameGameIds: string[];

  // Section 4.4: Time management
  fastErrorsCount: number;
  fastErrorGameIds: string[];
  timeTroubleErrorsCount: number;
  timeTroubleGameIds: string[];
  avgTimePerMoveByPhase: Record<GamePhase, number>;
  byTimeOfDay: TimeOfDayStat[];
  bySpeed: Array<{
    speed: GameSpeed;
    labelAr: string;
    labelEn: string;
    gamesCount: number;
    winPct: number;
    avgAccuracy: number;
    avgRating: number;
    gameIds: string[];
  }>;

  // Section 4.5: Tilt & Psychology
  normalPerformance: {
    gamesCount: number;
    winPct: number;
    avgAccuracy: number;
    blundersPerGame: number;
    gameIds: string[];
  };
  afterOneLossPerformance: {
    gamesCount: number;
    winPct: number;
    avgAccuracy: number;
    blundersPerGame: number;
    gameIds: string[];
  };
  afterStreakLossPerformance: {
    gamesCount: number;
    winPct: number;
    avgAccuracy: number;
    blundersPerGame: number;
    gameIds: string[];
  };

  // Section 4.6: Timeline by speed and separated by platform
  timelineBySpeed: Record<GameSpeed, TimelinePoint[]>;
  timelineByPlatform: {
    lichess: TimelinePoint[];
    chessCom: TimelinePoint[];
  };
}

const SPEED_LABELS_AR: Record<GameSpeed, string> = {
  bullet: 'طلقة',
  blitz: 'خاطف',
  rapid: 'سريع',
  classical: 'كلاسيكي',
};

const SPEED_LABELS_EN: Record<GameSpeed, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  classical: 'Classical',
};

const POSITION_STATE_EN: Record<string, string> = {
  winning: 'Winning Position',
  losing: 'Losing Position',
  equal: 'Equal Position',
};

const CANONICAL_OPENING_FAMILIES: Array<{ pattern: RegExp; family: string }> = [
  { pattern: /^sicilian defense\b/i, family: 'Sicilian Defense' },
  { pattern: /^italian game\b/i, family: 'Italian Game' },
  { pattern: /^ruy lopez\b|^spanish\b/i, family: 'Ruy Lopez' },
  { pattern: /^french defense\b/i, family: 'French Defense' },
  { pattern: /^caro[- ]kann defense\b/i, family: 'Caro-Kann Defense' },
  { pattern: /^queen'?s gambit\b/i, family: "Queen's Gambit" },
  { pattern: /^king'?s gambit\b/i, family: "King's Gambit" },
  { pattern: /^london system\b/i, family: 'London System' },
  { pattern: /^king'?s indian defense\b/i, family: "King's Indian Defense" },
  { pattern: /^king'?s indian attack\b/i, family: "King's Indian Attack" },
  { pattern: /^queen'?s indian defense\b/i, family: "Queen's Indian Defense" },
  { pattern: /^nimzo[- ]indian defense\b/i, family: 'Nimzo-Indian Defense' },
  { pattern: /^english opening\b/i, family: 'English Opening' },
  { pattern: /^scandinavian defense\b/i, family: 'Scandinavian Defense' },
  { pattern: /^scotch game\b|^scotch opening\b/i, family: 'Scotch Game' },
  { pattern: /^vienna game\b/i, family: 'Vienna Game' },
  { pattern: /^slav defense\b|^semi[- ]slav\b/i, family: 'Slav Defense' },
  { pattern: /^gr[uü]nfeld defense\b/i, family: 'Grünfeld Defense' },
  { pattern: /^pirc defense\b/i, family: 'Pirc Defense' },
  { pattern: /^alekhine'?s? defense\b/i, family: 'Alekhine Defense' },
  { pattern: /^philidor defense\b/i, family: 'Philidor Defense' },
  { pattern: /^petrov'?s? defense\b|^russian game\b/i, family: "Petrov's Defense" },
  { pattern: /^four knights game\b/i, family: 'Four Knights Game' },
  { pattern: /^dutch defense\b/i, family: 'Dutch Defense' },
  { pattern: /^benoni defense\b/i, family: 'Benoni Defense' },
  { pattern: /^catalan opening\b/i, family: 'Catalan Opening' },
  { pattern: /^r[eé]ti opening\b/i, family: 'Réti Opening' },
  { pattern: /^bishop'?s opening\b/i, family: "Bishop's Opening" },
  { pattern: /^queen'?s pawn game\b/i, family: "Queen's Pawn Game" },
  { pattern: /^king'?s pawn game\b/i, family: "King's Pawn Game" },
  { pattern: /^modern defense\b/i, family: 'Modern Defense' },
  { pattern: /^bird'?s? opening\b/i, family: "Bird's Opening" },
  { pattern: /^trompowsky attack\b/i, family: 'Trompowsky Attack' },
];

function inferFamilyFromEco(eco: string): string | null {
  const clean = (eco || '').trim().toUpperCase();
  if (!/^[A-E]\d{2}$/.test(clean)) return null;
  const letter = clean[0];
  const num = parseInt(clean.slice(1), 10);

  if (letter === 'B') {
    if (num >= 20 && num <= 99) return 'Sicilian Defense';
    if (num >= 10 && num <= 19) return 'Caro-Kann Defense';
    if (num === 1) return 'Scandinavian Defense';
    if (num >= 2 && num <= 5) return 'Alekhine Defense';
    if (num >= 7 && num <= 9) return 'Pirc Defense';
  } else if (letter === 'C') {
    if (num >= 0 && num <= 19) return 'French Defense';
    if (num >= 50 && num <= 59) return 'Italian Game';
    if (num >= 60 && num <= 99) return 'Ruy Lopez';
    if (num >= 30 && num <= 39) return "King's Gambit";
    if (num >= 25 && num <= 29) return 'Vienna Game';
    if (num === 41) return 'Philidor Defense';
    if (num === 42 || num === 43) return "Petrov's Defense";
    if (num === 45) return 'Scotch Game';
    if (num >= 47 && num <= 49) return 'Four Knights Game';
  } else if (letter === 'D') {
    if (num >= 10 && num <= 19) return 'Slav Defense';
    if (num >= 6 && num <= 69) return "Queen's Gambit";
    if (num >= 70 && num <= 99) return 'Grünfeld Defense';
  } else if (letter === 'E') {
    if (num >= 20 && num <= 59) return 'Nimzo-Indian Defense';
    if (num >= 60 && num <= 99) return "King's Indian Defense";
  } else if (letter === 'A') {
    if (num >= 10 && num <= 39) return 'English Opening';
    if (num >= 80 && num <= 99) return 'Dutch Defense';
    if (num >= 4 && num <= 9) return 'Réti Opening';
  }
  return null;
}

/**
 * Deterministically extracts the Opening Family and sub-variation name from existing
 * `openingName` and `eco` without altering any stored/analyzed game data.
 * Unclear or unknown openings are grouped cleanly under "أخرى".
 */
export function extractOpeningFamily(
  openingName: string,
  eco: string,
  language: AppLanguage = 'ar'
): { familyName: string; variationName: string } {
  const isAr = language === 'ar';
  const otherLabel = isAr ? 'أخرى' : 'Other';
  const mainLineLabel = isAr ? 'الخط الرئيسي' : 'Main Line';
  const unclassifiedLabel = isAr ? 'افتتاحية غير مصنفة' : 'Unclassified Opening';

  const cleaned = (openingName || '').trim();
  const isUnknown =
    !cleaned ||
    /^(unknown|unknown opening|unclassified opening|افتتاحية غير مصنفة|غير معروف|غير محدد|-|\?)$/i.test(cleaned);

  if (isUnknown) {
    const ecoFamily = inferFamilyFromEco(eco);
    if (ecoFamily) {
      return { familyName: ecoFamily, variationName: eco || mainLineLabel };
    }
    return { familyName: otherLabel, variationName: unclassifiedLabel };
  }

  // Normalize canonical families (e.g., Queen's Gambit Declined/Accepted -> Queen's Gambit)
  for (const rule of CANONICAL_OPENING_FAMILIES) {
    if (rule.pattern.test(cleaned)) {
      const remainder = cleaned
        .replace(rule.pattern, '')
        .replace(/^[\s:,\-–—]+/, '')
        .trim();
      return {
        familyName: rule.family,
        variationName: remainder || mainLineLabel,
      };
    }
  }

  // Standard Lichess / Chess.com format: "Family Name: Sub-variation, Line"
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 1) {
    const fam = cleaned.slice(0, colonIdx).trim();
    const variation = cleaned.slice(colonIdx + 1).trim();
    if (fam.length >= 3) {
      return {
        familyName: fam,
        variationName: variation || mainLineLabel,
      };
    }
  }

  // Comma-separated fallback: "Family Name, Sub-variation"
  const commaIdx = cleaned.indexOf(',');
  if (commaIdx > 1) {
    const fam = cleaned.slice(0, commaIdx).trim();
    const variation = cleaned.slice(commaIdx + 1).trim();
    if (fam.length >= 3) {
      return {
        familyName: fam,
        variationName: variation || mainLineLabel,
      };
    }
  }

  // If still a clean standalone opening name (at least 4 chars with letters), use it as its own family
  if (/[a-zA-Z\u0600-\u06FF]{3,}/.test(cleaned)) {
    return {
      familyName: cleaned,
      variationName: mainLineLabel,
    };
  }

  const ecoFamily = inferFamilyFromEco(eco);
  if (ecoFamily) {
    return { familyName: ecoFamily, variationName: cleaned };
  }

  return { familyName: otherLabel, variationName: cleaned };
}

export function computeComprehensiveAnalytics(
  gamesInput: AnalyzedGame[],
  language: AppLanguage = 'ar'
): ComprehensiveAnalytics {
  // Sort chronologically ascending for timeline & tilt calculation
  const games = [...gamesInput].sort((a, b) => a.createdAt - b.createdAt);
  const totalGames = games.length;

  const winGames = games.filter((g) => g.result === 'win');
  const drawGames = games.filter((g) => g.result === 'draw');
  const lossGames = games.filter((g) => g.result === 'loss');

  const lichessGamesCount = games.filter((g) => (g.platform || 'lichess') === 'lichess').length;
  const chessComGamesCount = games.filter((g) => g.platform === 'chess.com').length;

  const avgAccuracy =
    totalGames > 0
      ? Number(
          (games.reduce((s, g) => s + g.userAccuracy, 0) / totalGames).toFixed(1)
        )
      : 0;

  const avgAcpl =
    totalGames > 0
      ? Number(
          (
            games.reduce((s, g) => s + (typeof g.userAcpl === 'number' ? g.userAcpl : 32), 0) /
            totalGames
          ).toFixed(1)
        )
      : 0;

  let estimatedLevelLabelAr = 'مبتدئ قيد التطور';
  let estimatedLevelLabelEn = 'Developing Beginner';
  let estimatedEloRange = '1000 – 1250';
  if (totalGames > 0) {
    if (avgAcpl <= 18 || avgAccuracy >= 91) {
      estimatedLevelLabelAr = 'خبير / ماستر تكتيكي';
      estimatedLevelLabelEn = 'Expert / Tactical Master';
      estimatedEloRange = '2100+';
    } else if (avgAcpl <= 26 || avgAccuracy >= 85) {
      estimatedLevelLabelAr = 'متقدم تنافسي';
      estimatedLevelLabelEn = 'Club Advanced';
      estimatedEloRange = '1800 – 2050';
    } else if (avgAcpl <= 36 || avgAccuracy >= 78) {
      estimatedLevelLabelAr = 'متوسط قوي';
      estimatedLevelLabelEn = 'Strong Intermediate';
      estimatedEloRange = '1500 – 1790';
    } else if (avgAcpl <= 48 || avgAccuracy >= 70) {
      estimatedLevelLabelAr = 'متوسط';
      estimatedLevelLabelEn = 'Intermediate';
      estimatedEloRange = '1250 – 1490';
    }
  }

  let totalInaccuracies = 0;
  let totalMistakes = 0;
  let totalBlunders = 0;
  const inaccuracyGameSet = new Set<string>();
  const mistakeGameSet = new Set<string>();
  const blunderGameSet = new Set<string>();

  // Distribution maps
  const phaseMap = new Map<GamePhase, { count: number; gameIds: Set<string> }>();
  const categoryMap = new Map<MistakeCategory, { count: number; gameIds: Set<string> }>();
  const posStateMap = new Map<
    string,
    { labelAr: string; labelEn: string; count: number; gameIds: Set<string> }
  >();
  const pieceMap = new Map<
    string,
    { labelAr: string; labelEn: string; count: number; gameIds: Set<string> }
  >();
  const moveKindMap = new Map<
    string,
    { labelAr: string; labelEn: string; count: number; gameIds: Set<string> }
  >();
  const patternMap = new Map<
    string,
    {
      titleAr: string;
      titleEn: string;
      category: MistakeCategory;
      subTheme: TacticalSubTheme;
      phase: GamePhase;
      count: number;
      gameIds: Set<string>;
      examples: MistakeExampleRef[];
    }
  >();

  // Tactics tracking
  let executedTacticsCount = 0;
  const executedTacticsGames = new Set<string>();
  let missedTacticsCount = 0;
  const missedTacticsGames = new Set<string>();
  const tacticalThemeMap = new Map<TacticalSubTheme, { count: number; gameIds: Set<string> }>();

  // Phase accuracy tracking
  const phaseAccAgg: Record<
    GamePhase,
    { sum: number; count: number; gameIds: Set<string> }
  > = {
    opening: { sum: 0, count: 0, gameIds: new Set() },
    middlegame: { sum: 0, count: 0, gameIds: new Set() },
    endgame: { sum: 0, count: 0, gameIds: new Set() },
  };

  // Time tracking
  let fastErrorsCount = 0;
  const fastErrorGames = new Set<string>();
  let timeTroubleErrorsCount = 0;
  const timeTroubleGames = new Set<string>();
  const timePerPhaseAgg: Record<GamePhase, { sumSec: number; count: number }> = {
    opening: { sumSec: 0, count: 0 },
    middlegame: { sumSec: 0, count: 0 },
    endgame: { sumSec: 0, count: 0 },
  };

  for (const game of games) {
    totalInaccuracies += game.inaccuracies;
    totalMistakes += game.mistakes;
    totalBlunders += game.blunders;
    if (game.inaccuracies > 0) inaccuracyGameSet.add(game.gameId);
    if (game.mistakes > 0) mistakeGameSet.add(game.gameId);
    if (game.blunders > 0) blunderGameSet.add(game.gameId);

    for (const move of game.moves) {
      if (!move.isUserMove) continue;

      if (move.accuracy !== null && Number.isFinite(move.accuracy)) {
        phaseAccAgg[move.phase].sum += move.accuracy;
        phaseAccAgg[move.phase].count += 1;
        phaseAccAgg[move.phase].gameIds.add(game.gameId);
      }

      if (move.timeSpentSeconds !== null && move.timeSpentSeconds >= 0) {
        timePerPhaseAgg[move.phase].sumSec += move.timeSpentSeconds;
        timePerPhaseAgg[move.phase].count += 1;
      }

      // Check if user executed a sharp tactical move (capture or check that kept high accuracy in a dynamic spot)
      if (
        (move.classification === 'Great' ||
          move.classification === 'Best' ||
          move.classification === 'Excellent' ||
          move.classification === 'Good') &&
        (move.moveKind === 'capture' || move.moveKind === 'check') &&
        Math.abs(move.cpBefore) <= 500 &&
        move.winLoss <= 3
      ) {
        executedTacticsCount++;
        executedTacticsGames.add(game.gameId);
      }

      const isError =
        move.classification === 'Inaccuracy' ||
        move.classification === 'Mistake' ||
        move.classification === 'Blunder';

      if (isError && move.mistakeAnnotation) {
        const ann = move.mistakeAnnotation;

        // Phase bucket
        const phEntry = phaseMap.get(move.phase) || { count: 0, gameIds: new Set() };
        phEntry.count++;
        phEntry.gameIds.add(game.gameId);
        phaseMap.set(move.phase, phEntry);

        // Category bucket
        const catEntry = categoryMap.get(ann.category) || { count: 0, gameIds: new Set() };
        catEntry.count++;
        catEntry.gameIds.add(game.gameId);
        categoryMap.set(ann.category, catEntry);

        // Position state bucket
        const posEntry = posStateMap.get(ann.positionStateBefore) || {
          labelAr: ann.positionStateLabelAr,
          labelEn:
            ann.positionStateLabelEn ||
            POSITION_STATE_EN[ann.positionStateBefore] ||
            'Equal Position',
          count: 0,
          gameIds: new Set(),
        };
        posEntry.count++;
        posEntry.gameIds.add(game.gameId);
        posStateMap.set(ann.positionStateBefore, posEntry);

        // Piece bucket
        const pieceEntry = pieceMap.get(move.pieceInvolved) || {
          labelAr: PIECE_ARABIC_NAMES[move.pieceInvolved] || 'قطعة',
          labelEn: PIECE_ENGLISH_NAMES[move.pieceInvolved] || 'Piece',
          count: 0,
          gameIds: new Set(),
        };
        pieceEntry.count++;
        pieceEntry.gameIds.add(game.gameId);
        pieceMap.set(move.pieceInvolved, pieceEntry);

        // Move kind bucket
        const mkEntry = moveKindMap.get(move.moveKind) || {
          labelAr: MOVE_KIND_ARABIC[move.moveKind],
          labelEn: MOVE_KIND_ENGLISH[move.moveKind],
          count: 0,
          gameIds: new Set(),
        };
        mkEntry.count++;
        mkEntry.gameIds.add(game.gameId);
        moveKindMap.set(move.moveKind, mkEntry);

        // Time trouble & fast errors
        if (ann.isFastError) {
          fastErrorsCount++;
          fastErrorGames.add(game.gameId);
        }
        if (ann.isTimeTrouble) {
          timeTroubleErrorsCount++;
          timeTroubleGames.add(game.gameId);
        }

        // Missed tactics & tactical subthemes
        if (
          ann.category === 'missed_tactic' ||
          ann.category === 'blundered_tactic'
        ) {
          missedTacticsCount++;
          missedTacticsGames.add(game.gameId);

          const thEntry = tacticalThemeMap.get(ann.subTheme) || {
            count: 0,
            gameIds: new Set(),
          };
          thEntry.count++;
          thEntry.gameIds.add(game.gameId);
          tacticalThemeMap.set(ann.subTheme, thEntry);
        }

        // Pattern grouping for Top 5 recurring patterns (focus on Mistake & Blunder, or Inaccuracy if few)
        if (move.classification === 'Mistake' || move.classification === 'Blunder') {
          const patKey = `${ann.category}__${ann.subTheme}__${move.phase}`;
          const titleAr = `${CATEGORY_ARABIC[ann.category]}: ${SUBTHEME_ARABIC[ann.subTheme]} في ${PHASE_ARABIC[move.phase]}`;
          const titleEn = `${CATEGORY_ENGLISH[ann.category]}: ${SUBTHEME_ENGLISH[ann.subTheme]} in ${PHASE_ENGLISH[move.phase]}`;
          const existingPat = patternMap.get(patKey) || {
            titleAr,
            titleEn,
            category: ann.category,
            subTheme: ann.subTheme,
            phase: move.phase,
            count: 0,
            gameIds: new Set<string>(),
            examples: [],
          };
          existingPat.count++;
          existingPat.gameIds.add(game.gameId);
          if (existingPat.examples.length < 4) {
            existingPat.examples.push({
              gameId: game.gameId,
              ply: move.ply,
              moveNumber: move.moveNumber,
              san: move.san,
              bestMoveSan: move.bestMoveSan || move.bestMoveUci || '—',
              opponentName: game.opponentName,
              winLoss: move.winLoss,
              explanationAr: ann.explanationAr,
              explanationEn: resolveMistakeExplanation(ann, 'en', {
                san: move.san,
                bestSan: move.bestMoveSan || move.bestMoveUci,
                winDrop: move.winLoss,
              }),
            });
          }
          patternMap.set(patKey, existingPat);
        }
      }
    }
  }

  const totalErrors = Math.max(1, totalInaccuracies + totalMistakes + totalBlunders);

  const byPhase: DistributionBucket[] = (['opening', 'middlegame', 'endgame'] as GamePhase[]).map(
    (ph) => {
      const item = phaseMap.get(ph);
      const count = item?.count || 0;
      return {
        key: ph,
        labelAr: PHASE_ARABIC[ph],
        labelEn: PHASE_ENGLISH[ph],
        count,
        percentage: Math.round((count / totalErrors) * 100),
        gameIds: item ? Array.from(item.gameIds) : [],
      };
    }
  );

  const byCategory: DistributionBucket[] = (
    [
      'blundered_tactic',
      'missed_tactic',
      'positional_error',
      'wasted_winning_pos',
      'bad_simplification',
    ] as MistakeCategory[]
  ).map((cat) => {
    const item = categoryMap.get(cat);
    const count = item?.count || 0;
    return {
      key: cat,
      labelAr: CATEGORY_ARABIC[cat],
      labelEn: CATEGORY_ENGLISH[cat],
      count,
      percentage: Math.round((count / totalErrors) * 100),
      gameIds: item ? Array.from(item.gameIds) : [],
    };
  });

  const byPositionState: DistributionBucket[] = Array.from(posStateMap.entries()).map(
    ([key, val]) => ({
      key,
      labelAr: val.labelAr,
      labelEn: val.labelEn,
      count: val.count,
      percentage: Math.round((val.count / totalErrors) * 100),
      gameIds: Array.from(val.gameIds),
    })
  );

  const byPiece: DistributionBucket[] = Array.from(pieceMap.entries())
    .map(([key, val]) => ({
      key,
      labelAr: val.labelAr,
      labelEn: val.labelEn,
      count: val.count,
      percentage: Math.round((val.count / totalErrors) * 100),
      gameIds: Array.from(val.gameIds),
    }))
    .sort((a, b) => b.count - a.count);

  const byMoveKind: DistributionBucket[] = Array.from(moveKindMap.entries())
    .map(([key, val]) => ({
      key,
      labelAr: val.labelAr,
      labelEn: val.labelEn,
      count: val.count,
      percentage: Math.round((val.count / totalErrors) * 100),
      gameIds: Array.from(val.gameIds),
    }))
    .sort((a, b) => b.count - a.count);

  const top5Patterns: RecurringMistakePattern[] = Array.from(patternMap.entries())
    .map(([id, p]) => ({
      id,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      category: p.category,
      subTheme: p.subTheme,
      phase: p.phase,
      count: p.count,
      gameIds: Array.from(p.gameIds),
      examples: p.examples,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Openings calculation separated by White and Black
  const buildOpeningStats = (color: PlayerColor): OpeningStatRow[] => {
    const group = new Map<
      string,
      {
        eco: string;
        openingName: string;
        games: AnalyzedGame[];
      }
    >();

    for (const g of games) {
      if (g.userColor !== color) continue;
      const key = `${g.eco}__${g.openingName}`;
      const entry = group.get(key) || {
        eco: g.eco,
        openingName: g.openingName,
        games: [],
      };
      entry.games.push(g);
      group.set(key, entry);
    }

    return Array.from(group.entries())
      .map(([key, val]) => {
        const cnt = val.games.length;
        const w = val.games.filter((g) => g.result === 'win').length;
        const d = val.games.filter((g) => g.result === 'draw').length;
        const l = val.games.filter((g) => g.result === 'loss').length;
        const winPct = Math.round((w / cnt) * 100);
        const drawPct = Math.round((d / cnt) * 100);
        const lossPct = Math.max(0, 100 - winPct - drawPct);
        const avgAccuracy15 = Number(
          (
            val.games.reduce((s, g) => s + g.openingAccuracy15, 0) / cnt
          ).toFixed(1)
        );
        const outMoves = val.games
          .map((g) => g.firstOutOfBookMove)
          .filter((m): m is number => m !== null);
        const avgOutOfBookMove =
          outMoves.length > 0
            ? Number(
                (outMoves.reduce((a, b) => a + b, 0) / outMoves.length).toFixed(1)
              )
            : 6;

        // Composite score for ranking best/worst openings
        const compositeScore = winPct * 0.65 + avgAccuracy15 * 0.35 - lossPct * 0.3;

        return {
          key: `${color}_${key}`,
          eco: val.eco,
          openingName: val.openingName,
          color,
          gamesCount: cnt,
          wins: w,
          draws: d,
          losses: l,
          winPct,
          drawPct,
          lossPct,
          avgAccuracy15,
          avgOutOfBookMove,
          compositeScore,
          gameIds: val.games.map((g) => g.gameId),
        };
      })
      .sort((a, b) => b.gamesCount - a.gamesCount);
  };

  const whiteOpenings = buildOpeningStats('white');
  const blackOpenings = buildOpeningStats('black');

  // Group openings under their Opening Family (White & Black strictly separated)
  const buildOpeningFamilies = (
    color: PlayerColor,
    openingsList: OpeningStatRow[]
  ): OpeningFamilyRow[] => {
    const familyMap = new Map<
      string,
      {
        familyName: string;
        games: AnalyzedGame[];
        variations: OpeningVariationRow[];
        ecos: Set<string>;
      }
    >();

    const gameById = new Map<string, AnalyzedGame>();
    for (const g of games) {
      if (g.userColor === color) {
        gameById.set(g.gameId, g);
      }
    }

    for (const row of openingsList) {
      const { familyName, variationName } = extractOpeningFamily(
        row.openingName,
        row.eco,
        language
      );
      const entry = familyMap.get(familyName) || {
        familyName,
        games: [],
        variations: [],
        ecos: new Set<string>(),
      };

      entry.variations.push({
        ...row,
        variationName,
      });

      if (row.eco && row.eco !== '?') {
        entry.ecos.add(row.eco);
      }

      for (const gid of row.gameIds) {
        const gObj = gameById.get(gid);
        if (gObj) entry.games.push(gObj);
      }
      familyMap.set(familyName, entry);
    }

    return Array.from(familyMap.values())
      .map((entry) => {
        const cnt = entry.games.length;
        const w = entry.games.filter((g) => g.result === 'win').length;
        const d = entry.games.filter((g) => g.result === 'draw').length;
        const l = entry.games.filter((g) => g.result === 'loss').length;
        const winPct = cnt > 0 ? Math.round((w / cnt) * 100) : 0;
        const drawPct = cnt > 0 ? Math.round((d / cnt) * 100) : 0;
        const lossPct = Math.max(0, 100 - winPct - drawPct);
        const avgAccuracy =
          cnt > 0
            ? Number(
                (
                  entry.games.reduce((s, g) => s + g.userAccuracy, 0) / cnt
                ).toFixed(1)
              )
            : 0;
        const avgAccuracy15 =
          cnt > 0
            ? Number(
                (
                  entry.games.reduce((s, g) => s + g.openingAccuracy15, 0) / cnt
                ).toFixed(1)
              )
            : 0;
        const outMoves = entry.games
          .map((g) => g.firstOutOfBookMove)
          .filter((m): m is number => m !== null);
        const avgOutOfBookMove =
          outMoves.length > 0
            ? Number(
                (
                  outMoves.reduce((a, b) => a + b, 0) / outMoves.length
                ).toFixed(1)
              )
            : 6;

        const sortedEcos = Array.from(entry.ecos).sort();
        const ecoRange =
          sortedEcos.length === 0
            ? '—'
            : sortedEcos.length === 1
            ? sortedEcos[0]
            : `${sortedEcos[0]}–${sortedEcos[sortedEcos.length - 1]}`;

        return {
          key: `${color}_fam_${entry.familyName}`,
          familyName: entry.familyName,
          ecoRange,
          color,
          gamesCount: cnt,
          wins: w,
          draws: d,
          losses: l,
          winPct,
          drawPct,
          lossPct,
          avgAccuracy,
          avgAccuracy15,
          avgOutOfBookMove,
          gameIds: entry.games.map((g) => g.gameId),
          variations: entry.variations.sort((a, b) => b.gamesCount - a.gamesCount),
        };
      })
      .sort((a, b) => {
        // Keep "أخرى" / "Other" at the bottom, otherwise sort by gamesCount descending
        const aIsOther = a.familyName === 'أخرى' || a.familyName === 'Other';
        const bIsOther = b.familyName === 'أخرى' || b.familyName === 'Other';
        if (aIsOther && !bIsOther) return 1;
        if (bIsOther && !aIsOther) return -1;
        return b.gamesCount - a.gamesCount;
      });
  };

  const whiteOpeningFamilies = buildOpeningFamilies('white', whiteOpenings);
  const blackOpeningFamilies = buildOpeningFamilies('black', blackOpenings);

  const allOpeningsCombined = [...whiteOpenings, ...blackOpenings].sort(
    (a, b) => b.compositeScore - a.compositeScore
  );
  const best3Openings = allOpeningsCombined.slice(0, 3);
  const worst3Openings = [...allOpeningsCombined]
    .sort((a, b) => a.compositeScore - b.compositeScore)
    .slice(0, 3);

  // Tactics discovery rate
  const totalTacticalOpportunities = executedTacticsCount + missedTacticsCount;
  const tacticsDiscoveryRate =
    totalTacticalOpportunities > 0
      ? Math.round((executedTacticsCount / totalTacticalOpportunities) * 100)
      : 100;

  const weakestTacticalThemes: DistributionBucket[] = Array.from(
    tacticalThemeMap.entries()
  )
    .map(([th, val]) => ({
      key: th,
      labelAr: SUBTHEME_ARABIC[th],
      labelEn: SUBTHEME_ENGLISH[th],
      count: val.count,
      percentage: Math.round(
        (val.count / Math.max(1, missedTacticsCount)) * 100
      ),
      gameIds: Array.from(val.gameIds),
    }))
    .sort((a, b) => b.count - a.count);

  // Strategy & Conversion
  const reachedPlus2Games = games.filter((g) => g.reachedPlus2);
  const convertedPlus2Games = reachedPlus2Games.filter((g) => g.convertedPlus2);
  const failedPlus2Games = reachedPlus2Games.filter((g) => !g.convertedPlus2);
  const conversionRatePct =
    reachedPlus2Games.length > 0
      ? Math.round((convertedPlus2Games.length / reachedPlus2Games.length) * 100)
      : 100;

  const endgameGames = games.filter((g) => g.hadEndgame);
  const lostEndgameGames = endgameGames.filter((g) => g.lostEndgame);

  // Time of day performance
  const todBuckets: Record<
    'morning' | 'afternoon' | 'evening' | 'night',
    { labelAr: string; labelEn: string; hoursLabel: string; games: AnalyzedGame[] }
  > = {
    morning: { labelAr: 'الصباح', labelEn: 'Morning', hoursLabel: '05:00 – 11:59', games: [] },
    afternoon: { labelAr: 'الظهيرة والعصر', labelEn: 'Afternoon', hoursLabel: '12:00 – 16:59', games: [] },
    evening: { labelAr: 'المساء', labelEn: 'Evening', hoursLabel: '17:00 – 21:59', games: [] },
    night: { labelAr: 'الليل المتأخر', labelEn: 'Late Night', hoursLabel: '22:00 – 04:59', games: [] },
  };

  for (const g of games) {
    const hour = new Date(g.createdAt).getHours();
    if (hour >= 5 && hour < 12) todBuckets.morning.games.push(g);
    else if (hour >= 12 && hour < 17) todBuckets.afternoon.games.push(g);
    else if (hour >= 17 && hour < 22) todBuckets.evening.games.push(g);
    else todBuckets.night.games.push(g);
  }

  const byTimeOfDay: TimeOfDayStat[] = (
    ['morning', 'afternoon', 'evening', 'night'] as const
  ).map((k) => {
    const b = todBuckets[k];
    const cnt = b.games.length;
    const wins = b.games.filter((g) => g.result === 'win').length;
    const avgAcc =
      cnt > 0
        ? Number((b.games.reduce((s, g) => s + g.userAccuracy, 0) / cnt).toFixed(1))
        : 0;
    const blundersPerGame =
      cnt > 0
        ? Number((b.games.reduce((s, g) => s + g.blunders, 0) / cnt).toFixed(2))
        : 0;
    return {
      periodKey: k,
      labelAr: b.labelAr,
      labelEn: b.labelEn,
      hoursLabel: b.hoursLabel,
      gamesCount: cnt,
      winPct: cnt > 0 ? Math.round((wins / cnt) * 100) : 0,
      avgAccuracy: avgAcc,
      blundersPerGame,
      gameIds: b.games.map((g) => g.gameId),
    };
  });

  // By speed
  const bySpeed = (['bullet', 'blitz', 'rapid', 'classical'] as GameSpeed[]).map(
    (sp) => {
      const spGames = games.filter((g) => g.speed === sp);
      const cnt = spGames.length;
      const wins = spGames.filter((g) => g.result === 'win').length;
      return {
        speed: sp,
        labelAr: SPEED_LABELS_AR[sp],
        labelEn: SPEED_LABELS_EN[sp],
        gamesCount: cnt,
        winPct: cnt > 0 ? Math.round((wins / cnt) * 100) : 0,
        avgAccuracy:
          cnt > 0
            ? Number(
                (spGames.reduce((s, g) => s + g.userAccuracy, 0) / cnt).toFixed(1)
              )
            : 0,
        avgRating:
          cnt > 0
            ? Math.round(spGames.reduce((s, g) => s + g.userRating, 0) / cnt)
            : 0,
        gameIds: spGames.map((g) => g.gameId),
      };
    }
  );

  // Tilt & Psychology: track consecutive losses prior to each game
  const normalBucket: AnalyzedGame[] = [];
  const afterOneLossBucket: AnalyzedGame[] = [];
  const afterStreakBucket: AnalyzedGame[] = [];

  let consecutiveLosses = 0;
  for (const g of games) {
    if (consecutiveLosses === 0) {
      normalBucket.push(g);
    } else if (consecutiveLosses === 1) {
      afterOneLossBucket.push(g);
    } else {
      afterStreakBucket.push(g);
    }

    if (g.result === 'loss') {
      consecutiveLosses++;
    } else {
      consecutiveLosses = 0;
    }
  }

  const summarizeTiltBucket = (arr: AnalyzedGame[]) => {
    const cnt = arr.length;
    const w = arr.filter((g) => g.result === 'win').length;
    return {
      gamesCount: cnt,
      winPct: cnt > 0 ? Math.round((w / cnt) * 100) : 0,
      avgAccuracy:
        cnt > 0
          ? Number((arr.reduce((s, g) => s + g.userAccuracy, 0) / cnt).toFixed(1))
          : 0,
      blundersPerGame:
        cnt > 0
          ? Number((arr.reduce((s, g) => s + g.blunders, 0) / cnt).toFixed(2))
          : 0,
      gameIds: arr.map((g) => g.gameId),
    };
  };

  // Timeline separated by speed and by platform
  const timelineBySpeed: Record<GameSpeed, TimelinePoint[]> = {
    bullet: [],
    blitz: [],
    rapid: [],
    classical: [],
  };
  const timelineByPlatform: {
    lichess: TimelinePoint[];
    chessCom: TimelinePoint[];
  } = {
    lichess: [],
    chessCom: [],
  };

  for (const g of games) {
    const d = new Date(g.createdAt);
    const dateLabel = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    const platform = g.platform === 'chess.com' ? 'chess.com' : 'lichess';
    const speedKey: GameSpeed = g.timeClass || g.speed || 'rapid';
    const pt: TimelinePoint = {
      gameId: g.gameId,
      platform,
      date: g.createdAt,
      dateLabel,
      speed: speedKey,
      rating: g.userRating,
      accuracy: g.userAccuracy,
      acpl: typeof g.userAcpl === 'number' ? g.userAcpl : 28,
      opponentName: g.opponentName,
      result: g.result,
    };
    timelineBySpeed[speedKey].push(pt);
    if (platform === 'chess.com') {
      timelineByPlatform.chessCom.push(pt);
    } else {
      timelineByPlatform.lichess.push(pt);
    }
  }

  return {
    totalGames,
    allGameIds: games.map((g) => g.gameId),
    wins: winGames.length,
    winGameIds: winGames.map((g) => g.gameId),
    draws: drawGames.length,
    drawGameIds: drawGames.map((g) => g.gameId),
    losses: lossGames.length,
    lossGameIds: lossGames.map((g) => g.gameId),
    avgAccuracy,
    avgAcpl,
    estimatedLevelLabelAr,
    estimatedLevelLabelEn,
    estimatedEloRange,
    lichessGamesCount,
    chessComGamesCount,
    totalInaccuracies,
    inaccuracyGameIds: Array.from(inaccuracyGameSet),
    totalMistakes,
    mistakeGameIds: Array.from(mistakeGameSet),
    totalBlunders,
    blunderGameIds: Array.from(blunderGameSet),

    byPhase,
    byCategory,
    byPositionState,
    byPiece,
    byMoveKind,
    top5Patterns,

    whiteOpenings,
    blackOpenings,
    whiteOpeningFamilies,
    blackOpeningFamilies,
    best3Openings,
    worst3Openings,

    executedTacticsCount,
    executedTacticsGameIds: Array.from(executedTacticsGames),
    missedTacticsCount,
    missedTacticsGameIds: Array.from(missedTacticsGames),
    tacticsDiscoveryRate,
    weakestTacticalThemes,

    phaseAccuracy: {
      opening: {
        avg:
          phaseAccAgg.opening.count > 0
            ? Number((phaseAccAgg.opening.sum / phaseAccAgg.opening.count).toFixed(1))
            : 100,
        movesCount: phaseAccAgg.opening.count,
        gameIds: Array.from(phaseAccAgg.opening.gameIds),
      },
      middlegame: {
        avg:
          phaseAccAgg.middlegame.count > 0
            ? Number(
                (phaseAccAgg.middlegame.sum / phaseAccAgg.middlegame.count).toFixed(1)
              )
            : 100,
        movesCount: phaseAccAgg.middlegame.count,
        gameIds: Array.from(phaseAccAgg.middlegame.gameIds),
      },
      endgame: {
        avg:
          phaseAccAgg.endgame.count > 0
            ? Number((phaseAccAgg.endgame.sum / phaseAccAgg.endgame.count).toFixed(1))
            : 100,
        movesCount: phaseAccAgg.endgame.count,
        gameIds: Array.from(phaseAccAgg.endgame.gameIds),
      },
    },
    reachedPlus2Count: reachedPlus2Games.length,
    reachedPlus2GameIds: reachedPlus2Games.map((g) => g.gameId),
    convertedPlus2Count: convertedPlus2Games.length,
    convertedPlus2GameIds: convertedPlus2Games.map((g) => g.gameId),
    failedPlus2Count: failedPlus2Games.length,
    failedPlus2GameIds: failedPlus2Games.map((g) => g.gameId),
    conversionRatePct,
    endgameGamesCount: endgameGames.length,
    endgameGameIds: endgameGames.map((g) => g.gameId),
    lostEndgamesCount: lostEndgameGames.length,
    lostEndgameGameIds: lostEndgameGames.map((g) => g.gameId),

    fastErrorsCount,
    fastErrorGameIds: Array.from(fastErrorGames),
    timeTroubleErrorsCount,
    timeTroubleGameIds: Array.from(timeTroubleGames),
    avgTimePerMoveByPhase: {
      opening:
        timePerPhaseAgg.opening.count > 0
          ? Number(
              (timePerPhaseAgg.opening.sumSec / timePerPhaseAgg.opening.count).toFixed(1)
            )
          : 0,
      middlegame:
        timePerPhaseAgg.middlegame.count > 0
          ? Number(
              (
                timePerPhaseAgg.middlegame.sumSec / timePerPhaseAgg.middlegame.count
              ).toFixed(1)
            )
          : 0,
      endgame:
        timePerPhaseAgg.endgame.count > 0
          ? Number(
              (timePerPhaseAgg.endgame.sumSec / timePerPhaseAgg.endgame.count).toFixed(1)
            )
          : 0,
    },
    byTimeOfDay,
    bySpeed,

    normalPerformance: summarizeTiltBucket(normalBucket),
    afterOneLossPerformance: summarizeTiltBucket(afterOneLossBucket),
    afterStreakLossPerformance: summarizeTiltBucket(afterStreakBucket),

    timelineBySpeed,
    timelineByPlatform,
  };
}

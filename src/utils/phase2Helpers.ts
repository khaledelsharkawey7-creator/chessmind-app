import {
  AnalyzedGame,
  AnalyzedMove,
  AppLanguage,
  GamePhase,
  GlobalPlatformScope,
  RatedFilterMode,
  TacticalSubTheme,
  TimeClass,
  TrainingPuzzle,
  TrainingRecommendation,
} from '../types/chess';
import { OpeningFamilyRow } from './analyticsEngine';
import { formatTimeClassLabel } from './i18nHelpers';
import { CATEGORY_ENGLISH, SUBTHEME_ENGLISH, resolveMistakeExplanation } from './mistakeClassifier';

const ALL_TIME_CLASSES_COUNT = 4;

/**
 * Formats a concise single-line summary for the collapsible Global Scope Filter Bar.
 * Example (AR): "الكل (261) • جميع الأوقات" or "Lichess (42) • سريع • المصنفة فقط"
 * Example (EN): "All (261) • All Times" or "Chess.com (18) • Rapid, Blitz • Rated Only"
 */
export function formatScopeFilterSummary(params: {
  platformScope: GlobalPlatformScope;
  timeClasses: TimeClass[];
  ratedFilter?: RatedFilterMode;
  filteredCount: number;
  language: AppLanguage;
}): string {
  const { platformScope, timeClasses, ratedFilter, filteredCount, language } = params;
  const isAr = language === 'ar';

  const platformLabel =
    platformScope === 'lichess'
      ? 'Lichess'
      : platformScope === 'chess.com'
      ? 'Chess.com'
      : isAr
      ? 'الكل'
      : 'All';

  const isAllTimes =
    timeClasses.length === 0 || timeClasses.length >= ALL_TIME_CLASSES_COUNT;

  const timeLabel = isAllTimes
    ? isAr
      ? 'جميع الأوقات'
      : 'All Times'
    : timeClasses
        .map((tc) => formatTimeClassLabel(tc, language))
        .join(isAr ? '، ' : ', ');

  const ratedSuffix =
    ratedFilter === 'rated'
      ? isAr
        ? ' • المصنفة فقط'
        : ' • Rated Only'
      : ratedFilter === 'unrated'
      ? isAr
        ? ' • غير المصنفة فقط'
        : ' • Unrated Only'
      : '';

  return `${platformLabel} (${filteredCount}) • ${timeLabel}${ratedSuffix}`;
}

export type OpeningColorFilter = 'all' | 'white' | 'black';

/**
 * Filters opening families by search query (family name, variation name, or ECO code).
 * If a query matches specific sub-variations inside a family, only the matching variations
 * are returned while preserving the family row; if the query matches the family name or ECO
 * range itself, all variations of that family are kept.
 */
export function filterOpeningFamilies(
  families: OpeningFamilyRow[],
  query: string,
  exactFamilyName?: string
): OpeningFamilyRow[] {
  const exact = (exactFamilyName || '').trim().toLowerCase();
  if (exact) {
    return families.filter((fam) => fam.familyName.trim().toLowerCase() === exact);
  }

  const q = query.trim().toLowerCase();
  if (!q) return families;

  const result: OpeningFamilyRow[] = [];
  for (const fam of families) {
    const familyMatches =
      fam.familyName.toLowerCase().includes(q) ||
      fam.ecoRange.toLowerCase().includes(q);

    if (familyMatches) {
      result.push(fam);
      continue;
    }

    const matchingVariations = fam.variations.filter(
      (v) =>
        v.variationName.toLowerCase().includes(q) ||
        v.openingName.toLowerCase().includes(q) ||
        v.eco.toLowerCase().includes(q)
    );

    if (matchingVariations.length > 0) {
      result.push({
        ...fam,
        variations: matchingVariations,
      });
    }
  }

  return result;
}

const SUBTHEME_LABELS_FALLBACK: Record<TacticalSubTheme, string> = {
  hanging_piece: 'قطعة معلّقة بدون حماية',
  fork: 'شوكة تكتيكية',
  pin_skewer: 'ربط أو سيخ تكتيكي',
  mate_threat: 'تهديد كش مات',
  pawn_structure: 'إضعاف هيكل البيادق',
  piece_activity: 'ضعف نشاط القطع',
  king_safety: 'تعرّض أمان الملك',
  bad_trade: 'تبادل غير مناسب',
  endgame_technique: 'تقنية النهايات',
  none: 'خطأ من مبارياتك',
};

function isMoveValidForTraining(
  m: AnalyzedMove
): m is AnalyzedMove & { bestMoveUci: string } {
  if (!m.isUserMove) return false;
  if (m.classification !== 'Blunder' && m.classification !== 'Mistake') {
    return false;
  }
  if (!m.fenBefore || !m.bestMoveUci || m.bestMoveUci.length < 4) {
    return false;
  }
  if (m.bestMoveUci === m.uci) return false;
  return true;
}

function matchesRecommendationMove(
  recId: string,
  move: AnalyzedMove,
  game: AnalyzedGame,
  linkedPhase?: GamePhase
): move is AnalyzedMove & { bestMoveUci: string } {
  if (!isMoveValidForTraining(move)) return false;

  switch (recId) {
    case 'rec_tactics':
      return (
        move.mistakeAnnotation?.category === 'blundered_tactic' ||
        move.mistakeAnnotation?.category === 'missed_tactic' ||
        move.classification === 'Blunder'
      );
    case 'rec_conversion':
      return (
        (move.cpBefore >= 150 && move.winLoss >= 15) ||
        (game.reachedPlus2 && !game.convertedPlus2 && move.phase !== 'opening')
      );
    case 'rec_openings':
      return move.phase === 'opening' || move.moveNumber <= 15;
    case 'rec_time':
      return Boolean(
        move.mistakeAnnotation?.isFastError ||
          move.mistakeAnnotation?.isTimeTrouble
      );
    case 'rec_endgame':
      return move.phase === 'endgame';
    default:
      if (linkedPhase) return move.phase === linkedPhase;
      return true;
  }
}

function synthesizePuzzleFromMove(
  game: AnalyzedGame,
  move: AnalyzedMove & { bestMoveUci: string }
): TrainingPuzzle {
  const theme: TacticalSubTheme =
    move.mistakeAnnotation?.subTheme || 'hanging_piece';
  const difficulty: 'easy' | 'medium' | 'hard' =
    move.classification === 'Blunder' && move.winLoss >= 35
      ? 'easy'
      : move.winLoss >= 25
      ? 'medium'
      : 'hard';

  const bestUci = move.bestMoveUci;
  const bestSan = move.bestMoveSan || bestUci;

  return {
    id: `rec_pos_${game.gameId}_${move.ply}`,
    gameId: game.gameId,
    platform: game.platform,
    timeClass: game.timeClass,
    ply: move.ply,
    moveNumber: move.moveNumber,
    fen: move.fenBefore,
    userColor: game.userColor,
    playedMoveSan: move.san,
    playedMoveUci: move.uci,
    bestMoveSan: bestSan,
    bestMoveUci: bestUci,
    alternativeGoodMovesUci: move.alternativeGoodMovesUci || [],
    solutionLineUci:
      move.pvLineUci && move.pvLineUci.length > 0 ? move.pvLineUci : [bestUci],
    solutionLineSan: [bestSan],
    cpBefore: move.cpBefore,
    winBefore: move.winBefore,
    winAfterPlayed: move.winAfter,
    winDiffOverSecondBest: Math.max(15, Math.round(move.winLoss)),
    classification:
      move.classification === 'Blunder' ? 'Blunder' : 'Mistake',
    theme,
    themeLabelAr:
      move.mistakeAnnotation?.subThemeLabelAr || SUBTHEME_LABELS_FALLBACK[theme],
    themeLabelEn:
      move.mistakeAnnotation?.subThemeLabelEn || SUBTHEME_ENGLISH[theme],
    categoryLabelAr:
      move.mistakeAnnotation?.categoryLabelAr || 'خطأ من مبارياتك',
    categoryLabelEn:
      move.mistakeAnnotation?.categoryLabelEn ||
      (move.mistakeAnnotation?.category
        ? CATEGORY_ENGLISH[move.mistakeAnnotation.category]
        : 'Mistake from Your Games'),
    phase: move.phase,
    difficulty,
    eco: game.eco,
    openingName: game.openingName,
    explanationAr:
      move.mistakeAnnotation?.explanationAr ||
      `لعبتَ ${move.san} وفقدت ${move.winLoss.toFixed(1)}% من فرص الفوز؛ النقلة الأدق كانت ${bestSan}.`,
    explanationEn: resolveMistakeExplanation(move.mistakeAnnotation, 'en', {
      san: move.san,
      bestSan,
      winDrop: move.winLoss,
    }),
    opponentName: game.opponentName,
    gameDate: game.createdAt,
    intervalDays: 0,
    nextReviewAt: 0,
    attempts: 0,
    successes: 0,
    totalTimeSpentMs: 0,
    lastAttemptAt: null,
  };
}

/**
 * Collects real, playable training positions for a TrainingRecommendation:
 * 1) Reuses any already-extracted TrainingPuzzle matching the recommendation.
 * 2) Synthesizes playable TrainingPuzzle positions directly from the user's real
 *    mistakes/blunders in the evidence/scoped games so recommendations never show
 *    an empty "0 puzzles" count when real mistakes exist in the games.
 */
export function buildRecommendationTrainingPuzzles(
  rec: TrainingRecommendation,
  games: AnalyzedGame[],
  existingPuzzles: TrainingPuzzle[],
  maxPositions = 25
): TrainingPuzzle[] {
  const byGamePly = new Map<string, TrainingPuzzle>();
  const evidenceGameSet = new Set(rec.evidenceGameIds);
  const linkedPuzzleSet = new Set(rec.linkedPuzzleIds);

  // 1. Existing puzzles explicitly linked or belonging to evidence games
  for (const p of existingPuzzles) {
    const matchesLinked = linkedPuzzleSet.has(p.id);
    const matchesEvidenceGame =
      evidenceGameSet.size > 0 && evidenceGameSet.has(p.gameId);
    const matchesPhaseOrTheme =
      (rec.linkedPhase && p.phase === rec.linkedPhase) ||
      (rec.linkedTheme && p.theme === rec.linkedTheme);

    if (matchesLinked || (matchesEvidenceGame && matchesPhaseOrTheme)) {
      const key = `${p.gameId}:${p.ply}`;
      if (!byGamePly.has(key)) {
        byGamePly.set(key, p);
      }
    }
  }

  // 2. Real mistake/blunder positions directly from the user's games
  // Prioritize evidence games first, then remaining scoped games matching the recommendation
  const orderedGames = [
    ...games.filter((g) => evidenceGameSet.has(g.gameId)),
    ...games.filter((g) => !evidenceGameSet.has(g.gameId)),
  ];

  const synthesizedCandidates: Array<{
    puzzle: TrainingPuzzle;
    winLoss: number;
    fromEvidence: boolean;
  }> = [];

  for (const g of orderedGames) {
    const fromEvidence = evidenceGameSet.has(g.gameId);
    for (const m of g.moves) {
      const key = `${g.gameId}:${m.ply}`;
      if (byGamePly.has(key)) continue;

      if (matchesRecommendationMove(rec.id, m, g, rec.linkedPhase)) {
        synthesizedCandidates.push({
          puzzle: synthesizePuzzleFromMove(g, m),
          winLoss: m.winLoss,
          fromEvidence,
        });
      }
    }
  }

  // Sort synthesized positions: evidence games first, then highest Win% drop
  synthesizedCandidates.sort((a, b) => {
    if (a.fromEvidence !== b.fromEvidence) {
      return a.fromEvidence ? -1 : 1;
    }
    return b.winLoss - a.winLoss;
  });

  for (const cand of synthesizedCandidates) {
    if (byGamePly.size >= maxPositions) break;
    const key = `${cand.puzzle.gameId}:${cand.puzzle.ply}`;
    if (!byGamePly.has(key)) {
      byGamePly.set(key, cand.puzzle);
    }
  }

  // 3. Fallback: if evidence games exist and still 0 matched (e.g., strict phase mismatch),
  // pull any real user mistake/blunder from those specific evidence games
  if (byGamePly.size === 0 && evidenceGameSet.size > 0) {
    const fallbackCandidates: Array<{ puzzle: TrainingPuzzle; winLoss: number }> = [];
    for (const g of games) {
      if (!evidenceGameSet.has(g.gameId)) continue;
      for (const m of g.moves) {
        if (!isMoveValidForTraining(m)) continue;
        fallbackCandidates.push({
          puzzle: synthesizePuzzleFromMove(g, m),
          winLoss: m.winLoss,
        });
      }
    }
    fallbackCandidates.sort((a, b) => b.winLoss - a.winLoss);
    for (const cand of fallbackCandidates.slice(0, maxPositions)) {
      byGamePly.set(`${cand.puzzle.gameId}:${cand.puzzle.ply}`, cand.puzzle);
    }
  }

  return Array.from(byGamePly.values()).slice(0, maxPositions);
}

/**
 * Pure calculation for internal container-only scrolling so active move buttons
 * remain visible inside the move-list container without EVER scrolling `window`.
 * Returns null if the item is already comfortably inside the visible viewport.
 */
export function computeInternalContainerScrollTop(params: {
  containerScrollTop: number;
  containerTop: number;
  containerHeight: number;
  itemTop: number;
  itemHeight: number;
  padding?: number;
}): number | null {
  const {
    containerScrollTop,
    containerTop,
    containerHeight,
    itemTop,
    itemHeight,
    padding = 8,
  } = params;

  if (containerHeight <= 0) return null;

  const relativeTop = itemTop - containerTop;
  const relativeBottom = relativeTop + itemHeight;

  if (relativeTop < padding) {
    return Math.max(0, containerScrollTop + relativeTop - padding);
  }
  if (relativeBottom > containerHeight - padding) {
    return Math.max(
      0,
      containerScrollTop + (relativeBottom - containerHeight) + padding
    );
  }
  return null;
}

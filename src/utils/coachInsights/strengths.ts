import { AnalyzedGame, AnalyzedMove, GamePhase, PlayerColor } from '../../types/chess';
import { PHASE_ARABIC, PHASE_ENGLISH } from '../mistakeClassifier';
import { formatGamesCount } from '../i18nHelpers';
import { extractOpeningFamily } from '../analyticsEngine';
import {
  CoachInsight,
  CoachInsightSpotlight,
  CoachInsightStat,
  CoachStrengthsEvaluation,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  MoveSpendCache,
  RECENT_RATED_WINDOW,
} from './types';
import {
  clampScore,
  computeAvgScorePct,
  computeMeanOpeningMetrics,
  deriveUserMoveSpends,
  filterAnalyzedRatedGames,
  formatOneDecimal,
  getGameBlundersCount,
  isGenericOpeningName,
  normalizeOpeningSlug,
  resolveMovePhase,
  safeCpLoss,
} from './helpers';

// ============================================================================
// Rule-Based Offline Coach Strengths Engine ("نقاط القوة" / Strengths Mode)
// ============================================================================



function safeMoveAccuracy(move: AnalyzedMove): number | null {
  if (
    typeof move.accuracy === 'number' &&
    Number.isFinite(move.accuracy) &&
    move.accuracy >= 0 &&
    move.accuracy <= 100
  ) {
    return move.accuracy;
  }
  return null;
}

interface PositiveHighlightCandidate {
  game: AnalyzedGame;
  move: AnalyzedMove;
  gameIdx: number;
  spendSec?: number | null;
  context: 'great_tactic' | 'conversion' | 'phase' | 'opening' | 'calm_thinking';
  phase?: GamePhase;
}

function isPositiveHighlightEligibleMove(move: AnalyzedMove): boolean {
  if (!move || !move.isUserMove) return false;
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return false;
  if (
    move.classification === 'Blunder' ||
    move.classification === 'Mistake' ||
    move.classification === 'Inaccuracy'
  ) {
    return false;
  }
  if (move.classification === 'Great' || move.classification === 'Best') {
    return true;
  }
  const acc = safeMoveAccuracy(move);
  return (
    move.classification === 'Good' &&
    !move.isTheory &&
    acc !== null &&
    acc >= 92 &&
    safeCpLoss(move) <= 15
  );
}

function buildPositiveMoveSpotlight(
  candidate: PositiveHighlightCandidate
): CoachInsightSpotlight | undefined {
  const { game, move, spendSec, context } = candidate;
  const san = String(move.san || '').trim();
  if (!san || typeof move.ply !== 'number' || move.ply <= 0) return undefined;

  const moveNumber =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.max(1, Math.ceil(move.ply / 2));
  const oppRaw = String(game.opponentName || '').trim();
  const oppAr = oppRaw || 'خصمك';
  const oppEn = oppRaw && !/[\u0600-\u06FF]/.test(oppRaw) ? oppRaw : 'Opponent';
  const accVal = safeMoveAccuracy(move);
  const accRounded = accVal !== null ? Math.round(accVal) : 100;
  const movePhase = candidate.phase ?? resolveMovePhase(move);
  const isTactical =
    move.moveKind === 'capture' ||
    move.moveKind === 'check' ||
    san.includes('x') ||
    san.includes('+') ||
    san.includes('#');

  let reasonAr: string;
  let reasonEn: string;

  if (move.classification === 'Great') {
    if (context === 'calm_thinking' && typeof spendSec === 'number' && spendSec >= 10) {
      const sec = Math.round(spendSec);
      reasonAr = `نقلة رائعة (!) بعد تفكير ${sec} ثانية كانت الخيار الأقوى في الموقف`;
      reasonEn = `a Great move (!) after ${sec}s of thought that found the strongest line`;
    } else {
      reasonAr = 'نقلة رائعة (!) كانت الخيار الأقوى في موقف حاسم';
      reasonEn = 'a Great move (!) that found the strongest move in a critical position';
    }
  } else if (
    context === 'calm_thinking' &&
    typeof spendSec === 'number' &&
    spendSec >= 10
  ) {
    const sec = Math.round(spendSec);
    reasonAr = `بعد تفكير هادئ (${sec} ثانية) اخترت أدق نقلة في الموقف (دقة ${accRounded}%)`;
    reasonEn = `after ${sec}s of calm calculation, found the top engine move (${accRounded}% accuracy)`;
  } else if (context === 'conversion') {
    reasonAr = `نقلة دقيقة (دقة ${accRounded}%) حافظت بها على التفوق وحسمت الدور`;
    reasonEn = `a precise move (${accRounded}% accuracy) that kept full control and converted the win`;
  } else if (isTactical) {
    reasonAr = `أفضل نقلة تكتيكية بدقة ${accRounded}%`;
    reasonEn = `a sharp best move with ${accRounded}% accuracy`;
  } else if (context === 'phase') {
    reasonAr = `أدق نقلة في ${PHASE_ARABIC[movePhase]} بدقة ${accRounded}%`;
    reasonEn = `top ${PHASE_ENGLISH[movePhase].toLowerCase()} move with ${accRounded}% accuracy`;
  } else if (context === 'opening') {
    reasonAr = `نقلة قوية (دقة ${accRounded}%) منحتك أفضلية واضحة في الدور`;
    reasonEn = `a strong move (${accRounded}% accuracy) that steered the game your way`;
  } else {
    reasonAr = `أفضل نقلة في الموقف بدقة ${accRounded}%`;
    reasonEn = `top engine move with ${accRounded}% accuracy`;
  }

  return {
    gameId: game.gameId,
    ply: move.ply,
    moveNumber,
    opponentName: oppAr,
    playedSan: san,
    summaryAr: `لقطة مميزة ضد ${oppAr} (النقلة ${moveNumber}): لعبت ${san} — ${reasonAr}.`,
    summaryEn: `Highlight vs ${oppEn} (move ${moveNumber}): played ${san} — ${reasonEn}.`,
  };
}

function pickBestHighlightSpotlight(
  candidates: readonly PositiveHighlightCandidate[]
): CoachInsightSpotlight | undefined {
  if (candidates.length === 0) return undefined;
  let best: PositiveHighlightCandidate | null = null;
  let bestRank = -Infinity;

  for (const item of candidates) {
    if (!isPositiveHighlightEligibleMove(item.move)) continue;
    const m = item.move;
    const san = String(m.san || '').trim();
    const acc = safeMoveAccuracy(m) ?? 90;
    const loss = safeCpLoss(m);
    const isTactical =
      m.moveKind === 'capture' ||
      m.moveKind === 'check' ||
      san.includes('x') ||
      san.includes('+') ||
      san.includes('#');

    let rank = 0;
    if (m.classification === 'Great') rank += 55;
    else if (m.classification === 'Best') rank += 28;
    else rank += 10;

    if (!m.isTheory) rank += 16;
    if (m.ply >= 7) rank += 6;
    if (loss <= 5) rank += 10;
    else if (loss <= 12) rank += 5;
    if (acc >= 96) rank += 8;
    if (isTactical) rank += 12;
    if (item.game.result === 'win') rank += 6;
    if (
      item.context === 'calm_thinking' &&
      typeof item.spendSec === 'number' &&
      item.spendSec >= 10
    ) {
      rank += Math.min(20, item.spendSec * 0.6);
    }
    rank += Math.max(0, 18 - item.gameIdx * 2);

    if (rank > bestRank) {
      bestRank = rank;
      best = item;
    }
  }

  return best ? buildPositiveMoveSpotlight(best) : undefined;
}

/**
 * Strength Detector 1: Strongest Game Phase or Winning-Position Conversion.
 * Picks whichever positive signal is stronger (requires solid sample size).
 */
export function detectPhaseOrConversionStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let conversionInsight: CoachInsight | null = null;
  const conversionWindow = ratedGames.slice(0, 20);
  const reachedPlus2Games = conversionWindow.filter((g) => g.reachedPlus2 === true);

  if (reachedPlus2Games.length >= 4) {
    const convertedGames = reachedPlus2Games.filter((g) => g.convertedPlus2 === true);
    const convertedCount = convertedGames.length;
    const conversionRate = (convertedCount / reachedPlus2Games.length) * 100;

    if (conversionRate >= 75 && convertedCount >= 3) {
      const avgAcc =
        convertedGames.reduce((s, g) => s + g.userAccuracy, 0) / convertedGames.length;
      const highlightCandidates: PositiveHighlightCandidate[] = [];

      for (let gIdx = 0; gIdx < convertedGames.length; gIdx++) {
        const g = convertedGames[gIdx];
        if (!Array.isArray(g.moves)) continue;
        for (const m of g.moves) {
          if (!isPositiveHighlightEligibleMove(m)) continue;
          const phase = resolveMovePhase(m);
          if (phase === 'endgame' || phase === 'middlegame' || m.ply >= 15) {
            highlightCandidates.push({
              game: g,
              move: m,
              gameIdx: gIdx,
              context: 'conversion',
              phase,
            });
          }
        }
      }

      const spotlight = pickBestHighlightSpotlight(highlightCandidates);
      const evidenceIds = convertedGames.map((g) => g.gameId);
      const score = clampScore(
        60 + (conversionRate - 75) * 1.1 + Math.min(10, convertedCount * 2),
        62,
        94
      );

      conversionInsight = {
        detectorId: 'conversion',
        strengthKind: 'conversion',
        patternKey: 'strength:conversion',
        severityScore: score,
        severity: 'positive',
        titleAr: 'حسم ممتاز للمواقف الرابحة',
        titleEn: 'Clinical Winning Conversion',
        categoryBadgeAr: 'حسم المباريات',
        categoryBadgeEn: 'Conversion',
        messageAr: `حسمت ${convertedCount} من أصل ${reachedPlus2Games.length} مباريات مصنفة وصلت فيها لتفوق واضح +2.0 (بنسبة ${Math.round(conversionRate)}%) بمتوسط دقة ${formatOneDecimal(avgAcc)}%، مما يعكس هدوءاً وثباتاً في إنهاء المباريات لصالحك.`,
        messageEn: `You converted ${convertedCount} of ${reachedPlus2Games.length} rated games after reaching a +2.0 edge (${Math.round(conversionRate)}%) with ${formatOneDecimal(avgAcc)}% average accuracy, showing composed technique when ahead.`,
        prescriptionAr:
          'حافظ على نفس النهج العملي في التكسير وتبسيط المواقف عندما تكون متقدماً.',
        prescriptionEn:
          'Keep applying the same practical simplification when converting winning positions.',
        ...(spotlight ? { spotlight } : {}),
        stats: [
          {
            labelAr: 'نسبة الحسم',
            labelEn: 'Conversion',
            value: `${Math.round(conversionRate)}%`,
          },
          {
            labelAr: 'المباريات المحسومة',
            labelEn: 'Converted',
            value: `${convertedCount}/${reachedPlus2Games.length}`,
          },
          {
            labelAr: 'متوسط الدقة',
            labelEn: 'Avg Acc',
            value: `${formatOneDecimal(avgAcc)}%`,
          },
        ],
        evidenceGameIds: evidenceIds,
        action: {
          kind: 'open_games_drawer',
          drawerTitleAr: 'مباريات الحسم المميزة (+2.0)',
          drawerTitleEn: 'Clinical Conversion Wins (+2.0)',
          gameIds: evidenceIds,
          labelAr: 'مراجعة أفضل اللقطات',
          labelEn: 'Review Highlights',
        },
      };
    }
  }

  // Sub-detector B: Strongest Game Phase (Opening / Middlegame / Endgame)
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  type PhaseStrengthBucket = {
    movesCount: number;
    accSum: number;
    accCount: number;
    cpLossSum: number;
    blunders: number;
    gameIds: Set<string>;
    highlights: PositiveHighlightCandidate[];
  };

  const buckets: Record<GamePhase, PhaseStrengthBucket> = {
    opening: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
    middlegame: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
    endgame: {
      movesCount: 0,
      accSum: 0,
      accCount: 0,
      cpLossSum: 0,
      blunders: 0,
      gameIds: new Set(),
      highlights: [],
    },
  };

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      const phase = resolveMovePhase(m);
      const b = buckets[phase];
      b.movesCount += 1;
      b.cpLossSum += safeCpLoss(m);
      const acc = safeMoveAccuracy(m);
      if (acc !== null) {
        b.accSum += acc;
        b.accCount += 1;
      }
      if (m.classification === 'Blunder') {
        b.blunders += 1;
      }
      b.gameIds.add(g.gameId);
      if (isPositiveHighlightEligibleMove(m)) {
        b.highlights.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'phase',
          phase,
        });
      }
    }
  }

  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  let bestPhaseInsight: CoachInsight | null = null;

  for (const phase of phases) {
    const b = buckets[phase];
    const minGames = phase === 'endgame' ? 4 : 5;
    const minMoves = phase === 'endgame' ? 12 : 18;
    if (b.gameIds.size < minGames || b.movesCount < minMoves || b.accCount < minMoves) {
      continue;
    }

    const avgAcc = b.accSum / b.accCount;
    const avgAcpl = b.cpLossSum / b.movesCount;
    const blunderRate = b.blunders / b.movesCount;

    if (avgAcc < 82 || avgAcpl > 32 || blunderRate > 0.05) {
      continue;
    }

    let otherAccSum = 0;
    let otherAccCount = 0;
    for (const op of phases) {
      if (op === phase) continue;
      otherAccSum += buckets[op].accSum;
      otherAccCount += buckets[op].accCount;
    }
    const otherAvgAcc = otherAccCount >= 10 ? otherAccSum / otherAccCount : null;
    const phaseEdge = otherAvgAcc !== null ? avgAcc - otherAvgAcc : 0;

    // Require either clearly standout accuracy (>= 85%) or a clear edge over other phases
    if (avgAcc < 85 && phaseEdge < 3) {
      continue;
    }

    const score = clampScore(
      54 +
        (avgAcc - 82) * 1.6 +
        Math.max(0, 32 - avgAcpl) * 0.45 +
        Math.max(0, phaseEdge) * 0.9,
      58,
      92
    );

    if (bestPhaseInsight && score <= bestPhaseInsight.severityScore) {
      continue;
    }

    const titleMapAr: Record<GamePhase, string> = {
      opening: 'افتتاحيات متماسكة وقوية',
      middlegame: 'تفوق واضح في وسط الدور',
      endgame: 'دقة عالية في نهايات الدور',
    };
    const titleMapEn: Record<GamePhase, string> = {
      opening: 'Rock-Solid Opening Play',
      middlegame: 'Strong Middlegame Command',
      endgame: 'Sharp Endgame Technique',
    };

    const comparisonAr =
      otherAvgAcc !== null && phaseEdge >= 2.5
        ? ` (أعلى بـ +${formatOneDecimal(phaseEdge)}% من باقي مراحل الدور)`
        : '';
    const comparisonEn =
      otherAvgAcc !== null && phaseEdge >= 2.5
        ? ` (+${formatOneDecimal(phaseEdge)}% higher than your other phases)`
        : '';

    const spotlight = pickBestHighlightSpotlight(b.highlights);
    const evidenceIds = Array.from(b.gameIds);

    bestPhaseInsight = {
      detectorId: 'phase',
      strengthKind: 'phase',
      patternKey: `strength:phase:${phase}`,
      severityScore: score,
      severity: 'positive',
      titleAr: titleMapAr[phase],
      titleEn: titleMapEn[phase],
      categoryBadgeAr: PHASE_ARABIC[phase],
      categoryBadgeEn: PHASE_ENGLISH[phase],
      messageAr: `مرحلة ${PHASE_ARABIC[phase]} هي نقطة قوتك الأبرز في آخر ${formatGamesCount(b.gameIds.size, 'ar')} مصنفة بدقة ${formatOneDecimal(avgAcc)}% ومتوسط ACPL قدره ${Math.round(avgAcpl)} cp${comparisonAr}.`,
      messageEn: `The ${PHASE_ENGLISH[phase].toLowerCase()} is your sharpest phase across ${b.gameIds.size} recent rated games at ${formatOneDecimal(avgAcc)}% accuracy and ${Math.round(avgAcpl)} cp ACPL${comparisonEn}.`,
      prescriptionAr:
        phase === 'endgame'
          ? 'استمر في توجيه المباريات المتكافئة إلى نهايات واضحة حيث تتفوق دقتك.'
          : phase === 'opening'
          ? 'استثمر خروجك القوي من الافتتاحية في فرض خطة واضحة مبكراً في وسط الدور.'
          : 'حافظ على نفس الوضوح التكتيكي في وسط الدور مع تأمين انتقال نظيف للنهاية.',
      prescriptionEn:
        phase === 'endgame'
          ? 'Keep steering balanced positions into clean endgames where your technique shines.'
          : phase === 'opening'
          ? 'Carry your strong opening setups directly into an active early middlegame plan.'
          : 'Keep leaning on your middlegame clarity while transitioning cleanly into the endgame.',
      ...(spotlight ? { spotlight } : {}),
      stats: [
        {
          labelAr: 'دقة المرحلة',
          labelEn: 'Phase Acc',
          value: `${formatOneDecimal(avgAcc)}%`,
        },
        {
          labelAr: 'ACPL',
          labelEn: 'ACPL',
          value: `${Math.round(avgAcpl)} cp`,
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(b.gameIds.size),
        },
      ],
      evidenceGameIds: evidenceIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: `أفضل مبارياتك في ${PHASE_ARABIC[phase]}`,
        drawerTitleEn: `Top ${PHASE_ENGLISH[phase]} Rated Games`,
        gameIds: evidenceIds,
        labelAr: 'مراجعة أفضل اللقطات',
        labelEn: 'Review Highlights',
      },
    };
  }

  if (conversionInsight && bestPhaseInsight) {
    return conversionInsight.severityScore >= bestPhaseInsight.severityScore
      ? conversionInsight
      : bestPhaseInsight;
  }
  return conversionInsight ?? bestPhaseInsight;
}

export const OPENING_STRENGTH_PRIOR_GAMES = 10;
export const EARLY_OPENING_BLUNDER_CP_THRESHOLD = 120; // +1.2 pawns from the tracked player's perspective

const DUBIOUS_OPPONENT_OPENINGS_VS_WHITE_RE =
  /\b(englund gambit|stafford gambit|latvian gambit|elephant gambit|damiano'?s? defense|borg defense|st\.?\s*george defense|goldsmith defense|grob'?s?\s+(?:defense|attack|opening)|barnes defense|fred defense|carr defense|lemming defense)\b/i;

const DUBIOUS_OPPONENT_OPENINGS_VS_BLACK_RE =
  /\b(wayward queen|scholar'?s? mate|bongcloud|grob'?s?\s+(?:attack|opening)|barnes opening|sodium attack|amar opening|kadas opening|ware opening|clemenz opening|desprez opening|fried liver)\b/i;

/**
 * Dynamic minimum sample size for Best Opening strength scaled to the user's same-color
 * rated archive size: floor 5 games, ~6% of same-color rated games, capped at 12.
 */
export function computeMinBestOpeningSampleGames(
  colorRatedGamesCount: number
): number {
  const safeCount = Math.max(0, Math.floor(colorRatedGamesCount));
  return Math.max(5, Math.min(12, Math.ceil(safeCount * 0.06)));
}

/**
 * Computes chess score (wins + 0.5 * draws), Bayesian smoothed score with prior=10
 * (5.0 pts / 10 games), and volume-weighted ranking metric `(smoothedScore - 0.5) * log2(games)`.
 */
export function computeOpeningStrengthScore(
  wins: number,
  draws: number,
  gamesCount: number
): {
  points: number;
  scorePct: number;
  smoothedScore: number;
  rankMetric: number;
} {
  if (gamesCount <= 0) {
    return { points: 0, scorePct: 0, smoothedScore: 0.5, rankMetric: 0 };
  }
  const points = wins + 0.5 * draws;
  const scorePct = (points / gamesCount) * 100;
  const smoothedScore =
    (points + OPENING_STRENGTH_PRIOR_GAMES * 0.5) /
    (gamesCount + OPENING_STRENGTH_PRIOR_GAMES);
  const rankMetric =
    gamesCount > 1 ? (smoothedScore - 0.5) * Math.log2(gamesCount) : 0;
  return { points, scorePct, smoothedScore, rankMetric };
}

/**
 * Side-aware filter excluding rare, dubious opponent-imposed gambits/traps
 * (e.g., Englund/Stafford/Latvian when playing White; Wayward Queen/Bongcloud when playing Black).
 */
export function isDubiousOpponentOpening(
  openingLabel: string | undefined,
  userColor: PlayerColor
): boolean {
  const cleaned = String(openingLabel || '').trim();
  if (!cleaned) return false;
  return userColor === 'white'
    ? DUBIOUS_OPPONENT_OPENINGS_VS_WHITE_RE.test(cleaned)
    : DUBIOUS_OPPONENT_OPENINGS_VS_BLACK_RE.test(cleaned);
}

/**
 * Computes mean early-opening evaluation (within the first 5 full moves, ply <= 10)
 * strictly from the tracked player's perspective.
 *
 * Note: `AnalyzedMove.cpAfter` and `mateAfter` are already normalized to the tracked
 * player's perspective via `normalizeToPlayerCp(..., userColor)` in `gameParser.ts`
 * (sign-flipped when `userColor === 'black'`), so positive values ALWAYS mean the tracked
 * player is ahead for both White and Black.
 */
export function computeMeanEarlyPlayerCp(
  games: readonly AnalyzedGame[]
): { meanCp: number | null; gamesWithEarlyEval: number } {
  let sum = 0;
  let count = 0;

  for (const g of games) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    let latestEarlyMove: AnalyzedMove | null = null;

    for (const m of g.moves) {
      if (!m) continue;
      const moveNum =
        typeof m.moveNumber === 'number' && m.moveNumber > 0
          ? m.moveNumber
          : Math.ceil((m.ply || 0) / 2);
      const isWithinFirst5 =
        (moveNum > 0 && moveNum <= 5) ||
        (typeof m.ply === 'number' && m.ply > 0 && m.ply <= 10);
      if (!isWithinFirst5) continue;

      const hasEval =
        (typeof m.cpAfter === 'number' && Number.isFinite(m.cpAfter)) ||
        (typeof m.mateAfter === 'number' && Number.isFinite(m.mateAfter));
      if (!hasEval) continue;

      if (!latestEarlyMove || (m.ply || 0) >= (latestEarlyMove.ply || 0)) {
        latestEarlyMove = m;
      }
    }

    if (!latestEarlyMove) continue;

    let playerCp: number;
    if (
      typeof latestEarlyMove.mateAfter === 'number' &&
      Number.isFinite(latestEarlyMove.mateAfter) &&
      latestEarlyMove.mateAfter !== 0
    ) {
      playerCp = latestEarlyMove.mateAfter > 0 ? 500 : -500;
    } else {
      playerCp = Math.max(-500, Math.min(500, latestEarlyMove.cpAfter));
    }

    sum += playerCp;
    count += 1;
  }

  return {
    meanCp: count > 0 ? sum / count : null,
    gamesWithEarlyEval: count,
  };
}

/**
 * Strength Detector 2: Best Performing Opening Family.
 * - Groups on the Opening Family level (`extractOpeningFamily`) per color.
 * - Uses dynamic minimum sample scaled to same-color rated volume (`max(5, 6% capped at 12)`).
 * - Ranks by chess score (`wins + 0.5*draws`) with Bayesian smoothing (`prior=10`) weighted by `log2(games)`.
 * - Filters out dubious opponent-imposed gambits/traps AND lines where opponents gift >= +1.2 pawns within move 5.
 */
export function detectBestOpeningStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const colorCounts: Record<PlayerColor, number> = { white: 0, black: 0 };
  for (const g of ratedGames) {
    const c: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    colorCounts[c] += 1;
  }

  type OpeningFamilyGroup = {
    familyName: string;
    color: PlayerColor;
    ecos: Set<string>;
    games: AnalyzedGame[];
  };

  const groups = new Map<string, OpeningFamilyGroup>();

  for (const g of ratedGames) {
    const rawName = String(g.openingName || '').trim();
    const rawEco = String(g.eco || '').trim().toUpperCase();
    const { familyName } = extractOpeningFamily(rawName, rawEco, 'en');
    if (
      !familyName ||
      familyName === 'Other' ||
      familyName === 'أخرى' ||
      isGenericOpeningName(familyName)
    ) {
      continue;
    }

    const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    const key = `${normalizeOpeningSlug(familyName)}|${color}`;

    const existing = groups.get(key);
    if (existing) {
      existing.games.push(g);
      if (rawEco && rawEco !== '?' && rawEco !== '—') existing.ecos.add(rawEco);
    } else {
      const ecos = new Set<string>();
      if (rawEco && rawEco !== '?' && rawEco !== '—') ecos.add(rawEco);
      groups.set(key, {
        familyName,
        color,
        ecos,
        games: [g],
      });
    }
  }

  let bestCandidate: {
    insight: CoachInsight;
    rankMetric: number;
    avgAcc: number;
    gamesCount: number;
  } | null = null;

  for (const group of groups.values()) {
    const minSample = computeMinBestOpeningSampleGames(colorCounts[group.color]);
    if (group.games.length < minSample) continue;

    // 1. Exclude dubious opponent-imposed gambits/traps (side-aware)
    if (isDubiousOpponentOpening(group.familyName, group.color)) continue;
    const dubiousRawCount = group.games.filter((g) =>
      isDubiousOpponentOpening(g.openingName, group.color)
    ).length;
    if (dubiousRawCount / group.games.length >= 0.6) continue;

    // 2. Engine early-blunder guard: exclude lines where opponents hand >= +1.2 pawns within move 5
    const earlyEval = computeMeanEarlyPlayerCp(group.games);
    if (
      earlyEval.gamesWithEarlyEval >= Math.min(group.games.length, 3) &&
      earlyEval.meanCp !== null &&
      earlyEval.meanCp >= EARLY_OPENING_BLUNDER_CP_THRESHOLD
    ) {
      continue;
    }

    const wins = group.games.filter((g) => g.result === 'win').length;
    const draws = group.games.filter((g) => g.result === 'draw').length;
    const losses = group.games.length - wins - draws;
    const { scorePct, smoothedScore, rankMetric } = computeOpeningStrengthScore(
      wins,
      draws,
      group.games.length
    );

    const avgAcc =
      group.games.reduce((sum, g) => sum + g.userAccuracy, 0) / group.games.length;

    const groupIds = new Set(group.games.map((g) => g.gameId));
    const otherGames = ratedGames.filter((g) => !groupIds.has(g.gameId));
    const otherScorePct =
      otherGames.length >= 2 ? computeAvgScorePct(otherGames) : null;

    const strongResult = scorePct >= 62 && smoothedScore >= 0.55 && rankMetric > 0;
    const strongQuality = avgAcc >= 75;
    const standsOut =
      otherScorePct === null || scorePct >= otherScorePct + 5 || scorePct >= 68;

    if (!strongResult || !strongQuality || !standsOut) continue;

    if (bestCandidate) {
      const metricDiff = rankMetric - bestCandidate.rankMetric;
      if (metricDiff < -1e-6) continue;
      if (
        Math.abs(metricDiff) <= 1e-6 &&
        avgAcc <= bestCandidate.avgAcc &&
        group.games.length <= bestCandidate.gamesCount
      ) {
        continue;
      }
    }

    const severityScore = clampScore(
      54 + rankMetric * 55 + Math.max(0, avgAcc - 75) * 0.25,
      58,
      96
    );

    const sortedEcos = Array.from(group.ecos).sort();
    const ecoRange =
      sortedEcos.length === 0
        ? ''
        : sortedEcos.length === 1
        ? sortedEcos[0]
        : `${sortedEcos[0]}–${sortedEcos[sortedEcos.length - 1]}`;
    const displayLabel = ecoRange
      ? `${ecoRange} — ${group.familyName}`
      : group.familyName;

    const colorAr = group.color === 'white' ? 'بالأبيض' : 'بالأسود';
    const colorEn = group.color === 'white' ? 'as White' : 'as Black';

    const winGames = group.games.filter((g) => g.result === 'win');
    const highlightPool = winGames.length > 0 ? winGames : group.games;
    const highlightCandidates: PositiveHighlightCandidate[] = [];

    for (let gIdx = 0; gIdx < highlightPool.length; gIdx++) {
      const g = highlightPool[gIdx];
      if (!Array.isArray(g.moves)) continue;
      for (const m of g.moves) {
        if (!isPositiveHighlightEligibleMove(m)) continue;
        highlightCandidates.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'opening',
          phase: resolveMovePhase(m),
        });
      }
    }

    const spotlight = pickBestHighlightSpotlight(highlightCandidates);
    const openingMetrics = computeMeanOpeningMetrics(group.games);
    const acplClauseAr =
      openingMetrics.avgAcpl12 !== null
        ? ` ومتوسط ACPL في أول 12 نقلة ${Math.round(openingMetrics.avgAcpl12)} cp`
        : '';
    const acplClauseEn =
      openingMetrics.avgAcpl12 !== null
        ? ` and ${Math.round(openingMetrics.avgAcpl12)} cp opening ACPL`
        : '';

    const recordClauseAr =
      draws > 0
        ? `${wins} فوز و${draws} تعادل من ${formatGamesCount(group.games.length, 'ar')}`
        : `${wins} فوز من ${formatGamesCount(group.games.length, 'ar')}`;
    const recordClauseEn = `${wins}W-${draws}D-${losses}L`;

    const evidenceIds = group.games.map((g) => g.gameId);
    const familyKeyPart = normalizeOpeningSlug(group.familyName).slice(0, 32);

    const insight: CoachInsight = {
      detectorId: 'opening',
      strengthKind: 'opening',
      patternKey: `strength:opening:${familyKeyPart}:${group.color}`,
      severityScore,
      severity: 'positive',
      titleAr: `أقوى افتتاحياتك: ${displayLabel} (${colorAr})`,
      titleEn: `Best Opening: ${displayLabel} (${colorEn})`,
      categoryBadgeAr: 'أفضل افتتاحية',
      categoryBadgeEn: 'Top Opening',
      messageAr: `حققت نسبة نقاط ${Math.round(scorePct)}% في عائلة «${group.familyName}» ${colorAr} (${recordClauseAr}) بمتوسط دقة ${formatOneDecimal(avgAcc)}%${acplClauseAr}.`,
      messageEn: `You scored ${Math.round(scorePct)}% across ${group.games.length} rated games in the "${group.familyName}" family ${colorEn} (${recordClauseEn}) with ${formatOneDecimal(avgAcc)}% accuracy${acplClauseEn}.`,
      prescriptionAr:
        'اعتمد على هذه الافتتاحية كسلاح رئيسي في مبارياتك المصنفة وابنِ عليها تفريعات إضافية.',
      prescriptionEn:
        'Keep relying on this opening family as a core weapon in rated play and deepen a side line or two.',
      ...(spotlight ? { spotlight } : {}),
      stats: [
        {
          labelAr: 'نسبة النقاط',
          labelEn: 'Score',
          value: `${Math.round(scorePct)}%`,
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(group.games.length),
        },
        {
          labelAr: 'متوسط الدقة',
          labelEn: 'Avg Acc',
          value: `${formatOneDecimal(avgAcc)}%`,
        },
      ],
      evidenceGameIds: evidenceIds,
      action: {
        kind: 'open_opening',
        eco: '',
        openingName: group.familyName,
        familyName: group.familyName,
        ratedOnly: true,
        color: group.color,
        gameIds: evidenceIds,
        labelAr: 'مراجعة هذه الافتتاحية',
        labelEn: 'Review This Opening',
      },
    };

    bestCandidate = {
      insight,
      rankMetric,
      avgAcc,
      gamesCount: group.games.length,
    };
  }

  return bestCandidate?.insight ?? null;
}

/**
 * Strength Detector 3: Calm Thinking Pays Off.
 * Quantifies accuracy gain on thoughtful non-theory moves (>= 10–15s) vs rushed moves (<= 4s).
 */
export function detectCalmThinkingStrength(
  ratedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let calmMoves = 0;
  let calmAccSum = 0;
  let calmBlunders = 0;
  let fastMoves = 0;
  let fastAccSum = 0;
  let fastBlunders = 0;
  let calmThresholdSum = 0;
  let calmThresholdCount = 0;

  const calmGames = new Set<string>();
  const clockGames = new Set<string>();
  const highlightCandidates: PositiveHighlightCandidate[] = [];

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const derivedSpend = deriveUserMoveSpends(g, spendCache);
    if (derivedSpend.size === 0) continue;

    const initialClock = Number(g.initialClockSeconds);
    const calmThresholdSec =
      Number.isFinite(initialClock) && initialClock > 0
        ? Math.max(10, Math.min(15, Math.round(initialClock * 0.025)))
        : 12;

    let sawClockMove = false;
    for (const m of g.moves) {
      if (!m || !m.isUserMove || m.isTheory) continue;
      const spendSec = derivedSpend.get(m.ply);
      const acc = safeMoveAccuracy(m);
      if (spendSec === undefined || !Number.isFinite(spendSec) || acc === null) {
        continue;
      }
      sawClockMove = true;

      if (spendSec >= calmThresholdSec) {
        calmMoves += 1;
        calmAccSum += acc;
        if (m.classification === 'Blunder') calmBlunders += 1;
        calmGames.add(g.gameId);
        calmThresholdSum += calmThresholdSec;
        calmThresholdCount += 1;
        if (isPositiveHighlightEligibleMove(m)) {
          highlightCandidates.push({
            game: g,
            move: m,
            gameIdx: gIdx,
            spendSec,
            context: 'calm_thinking',
            phase: resolveMovePhase(m),
          });
        }
      } else if (spendSec <= 4) {
        fastMoves += 1;
        fastAccSum += acc;
        if (m.classification === 'Blunder') fastBlunders += 1;
      }
    }

    if (sawClockMove) clockGames.add(g.gameId);
  }

  if (clockGames.size < 4 || calmMoves < 10 || fastMoves < 10) return null;

  const calmAcc = calmAccSum / calmMoves;
  const fastAcc = fastAccSum / fastMoves;
  const accDelta = calmAcc - fastAcc;
  const calmBlunderPct = (calmBlunders / calmMoves) * 100;
  const fastBlunderPct = (fastBlunders / fastMoves) * 100;

  const qualifies =
    (accDelta >= 6 && calmAcc >= 80) ||
    (accDelta >= 4 && calmAcc >= 84 && fastBlunderPct - calmBlunderPct >= 6);

  if (!qualifies) return null;

  const avgThreshold =
    calmThresholdCount > 0 ? Math.round(calmThresholdSum / calmThresholdCount) : 12;
  const deltaStr = `+${formatOneDecimal(accDelta)}%`;
  const spotlight = pickBestHighlightSpotlight(highlightCandidates);
  const evidenceIds = Array.from(calmGames);
  const score = clampScore(
    55 + accDelta * 1.6 + Math.max(0, calmAcc - 80) * 0.7,
    58,
    92
  );

  return {
    detectorId: 'clock_decision',
    strengthKind: 'calm_thinking',
    patternKey: 'strength:calm_thinking',
    severityScore: score,
    severity: 'positive',
    titleAr: 'التفكير الهادئ يرفع دقتك بوضوح',
    titleEn: 'Calm Thinking Clearly Pays Off',
    categoryBadgeAr: 'إدارة الوقت',
    categoryBadgeEn: 'Calm Thinking',
    messageAr: `عندما تمنح النقلة ${avgThreshold} ثانية فأكثر (${calmMoves} نقلة)، تصل دقتك إلى ${formatOneDecimal(calmAcc)}% مقابل ${formatOneDecimal(fastAcc)}% في النقلات السريعة (بفارق ${deltaStr}). تأنّيك يصنع فارقاً ملموساً في جودة قراراتك.`,
    messageEn: `When you spend ${avgThreshold}s or more on a move (${calmMoves} moves), your accuracy jumps to ${formatOneDecimal(calmAcc)}% versus ${formatOneDecimal(fastAcc)}% on rushed moves (${deltaStr} gain). Taking a breath measurably sharpens your play.`,
    prescriptionAr:
      'استثمر هذه الميزة بمنح نفسك 10 إلى 15 ثانية في اللحظات الحرجة بدل الرد السريع.',
    prescriptionEn:
      'Lean into this strength by taking 10–15 seconds at critical moments instead of snapping off quick replies.',
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'دقة التفكير الهادئ',
        labelEn: 'Calm Acc',
        value: `${formatOneDecimal(calmAcc)}%`,
      },
      {
        labelAr: 'دقة النقل السريع',
        labelEn: 'Fast Acc',
        value: `${formatOneDecimal(fastAcc)}%`,
      },
      {
        labelAr: 'الفارق',
        labelEn: 'Gain',
        value: deltaStr,
      },
    ],
    evidenceGameIds: evidenceIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'أفضل مباريات التفكير الهادئ',
      drawerTitleEn: 'Top Calm-Thinking Games',
      gameIds: evidenceIds,
      labelAr: 'مراجعة أفضل اللقطات',
      labelEn: 'Review Highlights',
    },
  };
}

/**
 * Strength Detector 4: Tactical / Accuracy Highlight.
 * Highlights consistently strong recent accuracy / low ACPL or frequent Great (!) tactical finds.
 */
export function detectAccuracyTacticsStrength(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const recent = ratedGames.slice(0, Math.min(10, ratedGames.length));
  const avgAcc =
    recent.reduce((sum, g) => sum + g.userAccuracy, 0) / recent.length;

  const validAcpls = recent
    .map((g) => g.userAcpl)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const avgAcpl =
    validAcpls.length > 0
      ? validAcpls.reduce((s, v) => s + v, 0) / validAcpls.length
      : 40;

  const avgBlunders =
    recent.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / recent.length;

  let greatMovesCount = 0;
  const highlightCandidates: PositiveHighlightCandidate[] = [];
  const tacticalGameIds = new Set<string>();

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves)) continue;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      if (m.classification === 'Great') {
        greatMovesCount += 1;
        tacticalGameIds.add(g.gameId);
      }
      if (isPositiveHighlightEligibleMove(m)) {
        highlightCandidates.push({
          game: g,
          move: m,
          gameIdx: gIdx,
          context: 'great_tactic',
          phase: resolveMovePhase(m),
        });
      }
    }
  }

  const newest5 = recent.slice(0, Math.min(5, recent.length));
  const newest5Acc =
    newest5.reduce((sum, g) => sum + g.userAccuracy, 0) / newest5.length;
  const newest5Acpls = newest5
    .map((g) => g.userAcpl)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const newest5Acpl =
    newest5Acpls.length > 0
      ? newest5Acpls.reduce((s, v) => s + v, 0) / newest5Acpls.length
      : avgAcpl;

  const consistentAccuracy = avgAcc >= 82 && avgAcpl <= 32 && avgBlunders <= 0.8;
  const tacticalBrilliance =
    greatMovesCount >= 3 && avgAcc >= 78 && avgBlunders <= 1.0;
  const sharpRecentStreak = newest5.length >= 5 && newest5Acc >= 84 && newest5Acpl <= 28;

  if (!consistentAccuracy && !tacticalBrilliance && !sharpRecentStreak) {
    return null;
  }

  const isTacticalFocus = tacticalBrilliance && !consistentAccuracy;
  const spotlight = pickBestHighlightSpotlight(highlightCandidates);
  const displayAcc = sharpRecentStreak && !consistentAccuracy ? newest5Acc : avgAcc;
  const displayAcpl = sharpRecentStreak && !consistentAccuracy ? newest5Acpl : avgAcpl;
  const displayWindow =
    sharpRecentStreak && !consistentAccuracy ? newest5 : recent;

  const topGames = [...displayWindow]
    .sort((a, b) => b.userAccuracy - a.userAccuracy)
    .map((g) => g.gameId);
  const evidenceIds =
    isTacticalFocus && tacticalGameIds.size > 0
      ? Array.from(tacticalGameIds)
      : topGames;

  const score = clampScore(
    56 +
      Math.max(0, displayAcc - 80) * 1.5 +
      Math.max(0, 32 - displayAcpl) * 0.5 +
      Math.min(12, greatMovesCount * 3),
    60,
    93
  );

  const titleAr = isTacticalFocus
    ? 'نقلات تكتيكية رائعة وحسم دقيق'
    : 'ثبات واضح في دقة لعبك';
  const titleEn = isTacticalFocus
    ? 'Sharp Tactical Finds & Clean Play'
    : 'Consistently Strong Accuracy';

  const messageAr = isTacticalFocus
    ? `سجّلت ${greatMovesCount} نقلات رائعة (!) في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة مع متوسط دقة ${formatOneDecimal(avgAcc)}% وACPL قدره ${Math.round(avgAcpl)} cp.`
    : `حافظت في آخر ${formatGamesCount(displayWindow.length, 'ar')} مصنفة على دقة قوية بلغت ${formatOneDecimal(displayAcc)}% ومتوسط ACPL منخفض قدره ${Math.round(displayAcpl)} cp${greatMovesCount >= 2 ? ` مع ${greatMovesCount} نقلات رائعة (!)` : ''}.`;

  const messageEn = isTacticalFocus
    ? `You spotted ${greatMovesCount} Great moves (!) across your last ${recent.length} rated games while holding ${formatOneDecimal(avgAcc)}% accuracy and ${Math.round(avgAcpl)} cp ACPL.`
    : `Across your last ${displayWindow.length} rated games, you maintained ${formatOneDecimal(displayAcc)}% accuracy with a low ${Math.round(displayAcpl)} cp ACPL${greatMovesCount >= 2 ? ` and ${greatMovesCount} Great moves (!)` : ''}.`;

  const thirdStat: CoachInsightStat =
    greatMovesCount >= 2
      ? {
          labelAr: 'نقلات رائعة (!)',
          labelEn: 'Great Moves',
          value: String(greatMovesCount),
        }
      : {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(displayWindow.length),
        };

  return {
    detectorId: 'positive',
    strengthKind: 'accuracy_tactics',
    patternKey: 'strength:accuracy_tactics',
    severityScore: score,
    severity: 'positive',
    titleAr,
    titleEn,
    categoryBadgeAr: 'الدقة والتكتيك',
    categoryBadgeEn: 'Accuracy & Tactics',
    messageAr,
    messageEn,
    prescriptionAr:
      'واصل هذا الإيقاع الهادئ والبحث عن أقوى نقلة مرشحة في المواقف الحادة.',
    prescriptionEn:
      'Keep up this disciplined calculation rhythm when sharp candidate moves appear.',
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'متوسط الدقة',
        labelEn: 'Avg Acc',
        value: `${formatOneDecimal(displayAcc)}%`,
      },
      {
        labelAr: 'ACPL',
        labelEn: 'ACPL',
        value: `${Math.round(displayAcpl)} cp`,
      },
      thirdStat,
    ],
    evidenceGameIds: evidenceIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'أفضل المباريات من حيث الدقة والتكتيك',
      drawerTitleEn: 'Top Accuracy & Tactical Highlights',
      gameIds: evidenceIds,
      labelAr: 'مراجعة أفضل اللقطات',
      labelEn: 'Review Highlights',
    },
  };
}

/**
 * Runs all deterministic, data-backed Strengths detectors strictly over analyzed Rated games
 * matching the user's active scope/filters.
 */
export function evaluateCoachStrengths(
  games: readonly AnalyzedGame[],
  spendCache: MoveSpendCache = new WeakMap()
): CoachStrengthsEvaluation {
  const ratedGames = filterAnalyzedRatedGames(games);
  const ratedGamesCount = ratedGames.length;

  if (ratedGamesCount < MIN_RATED_GAMES_FOR_INSIGHTS) {
    return {
      ratedGamesCount,
      minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
      strengths: [],
      activeStrength: null,
    };
  }

  const rawStrengths: Array<CoachInsight | null> = [
    detectBestOpeningStrength(ratedGames),
    detectPhaseOrConversionStrength(ratedGames),
    detectCalmThinkingStrength(ratedGames, spendCache),
    detectAccuracyTacticsStrength(ratedGames),
  ];

  const strengths = rawStrengths.filter((s): s is CoachInsight => s !== null);
  strengths.sort((a, b) => {
    if (b.severityScore !== a.severityScore) {
      return b.severityScore - a.severityScore;
    }
    return a.patternKey.localeCompare(b.patternKey);
  });

  return {
    ratedGamesCount,
    minRatedGamesRequired: MIN_RATED_GAMES_FOR_INSIGHTS,
    strengths,
    activeStrength: strengths[0] ?? null,
  };
}


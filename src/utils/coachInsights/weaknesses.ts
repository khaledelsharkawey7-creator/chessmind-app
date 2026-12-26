import { AnalyzedGame, AnalyzedMove, GamePhase, PlayerColor, TacticalSubTheme } from '../../types/chess';
import {
  PIECE_ARABIC_NAMES,
  PIECE_ENGLISH_NAMES,
  SUBTHEME_ARABIC,
  SUBTHEME_ENGLISH,
} from '../mistakeClassifier';
import { formatGamesCount, formatMistakesCount } from '../i18nHelpers';
import { normalizeFenToPositionKey } from '../openingKnowledge';
import {
  CoachInsight,
  CoachInsightAction,
  CoachInsightStat,
  CoachInsightTrend,
  MIN_OPENING_SAMPLE_GAMES,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  MoveSpendCache,
  RECENT_RATED_WINDOW,
  TILT_SESSION_MAX_GAP_MS,
} from './types';
import {
  buildMoveSpotlight,
  buildTrend,
  clampScore,
  computeAvgScorePct,
  computeClockBlunderThresholds,
  computeLossPct,
  computeMeanOpeningMetrics,
  deriveUserMoveSpends,
  formatMoveLabel,
  formatOneDecimal,
  formatSignedPawns,
  getGameBlundersCount,
  isGenericOpeningName,
  normalizeOpeningSlug,
  PHASE_NAMES_AR,
  PHASE_NAMES_EN,
  pickBestSpotlightFromPairs,
  resolveBestMoveSan,
  resolveMovePhase,
  safeCpLoss,
} from './helpers';

/**
 * Detector 1 — Opening & Variation Weakness (Baseline-Relative).
 * Groups analyzed rated games by (ECO, variation name, color played) and compares
 * against all OTHER rated games so the weak variation never dilutes its own baseline.
 */
export function detectOpeningWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_OPENING_SAMPLE_GAMES * 2) return null;

  type OpeningGroup = {
    eco: string;
    openingName: string;
    color: PlayerColor;
    games: AnalyzedGame[];
  };

  const groups = new Map<string, OpeningGroup>();

  for (const g of ratedGames) {
    const openingName = String(g.openingName || '').trim();
    if (isGenericOpeningName(openingName)) continue;
    const eco = String(g.eco || '').trim().toUpperCase();
    const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    const normName = normalizeOpeningSlug(openingName);
    const key = `${eco}|${normName}|${color}`;

    const existing = groups.get(key);
    if (existing) {
      existing.games.push(g);
    } else {
      groups.set(key, {
        eco: eco || '—',
        openingName,
        color,
        games: [g],
      });
    }
  }

  let bestInsight: CoachInsight | null = null;

  for (const group of groups.values()) {
    if (group.games.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupIds = new Set(group.games.map((g) => g.gameId));
    const otherGames = ratedGames.filter((g) => !groupIds.has(g.gameId));
    if (otherGames.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupScorePct = computeAvgScorePct(group.games);
    const baseScorePct = computeAvgScorePct(otherGames);
    const scoreDrop = baseScorePct - groupScorePct;

    const groupLossPct = computeLossPct(group.games);
    const baseLossPct = computeLossPct(otherGames);

    const groupOpening = computeMeanOpeningMetrics(group.games);
    const baseOpening = computeMeanOpeningMetrics(otherGames);

    const acplExcess =
      groupOpening.avgAcpl12 !== null && baseOpening.avgAcpl12 !== null
        ? groupOpening.avgAcpl12 - baseOpening.avgAcpl12
        : 0;
    const accDrop =
      groupOpening.avgAcc12 !== null && baseOpening.avgAcc12 !== null
        ? baseOpening.avgAcc12 - groupOpening.avgAcc12
        : 0;

    const triggeredByScore = scoreDrop >= 18 && groupLossPct >= 50;
    const triggeredByAcpl =
      groupOpening.avgAcpl12 !== null &&
      baseOpening.avgAcpl12 !== null &&
      acplExcess >= 25 &&
      groupOpening.avgAcpl12 >= 50;
    const triggeredByAcc =
      groupOpening.avgAcc12 !== null &&
      baseOpening.avgAcc12 !== null &&
      accDrop >= 9 &&
      groupOpening.avgAcc12 <= 78 &&
      scoreDrop >= 10;

    if (!triggeredByScore && !triggeredByAcpl && !triggeredByAcc) {
      continue;
    }

    const rawScore =
      36 +
      Math.max(0, scoreDrop) * 0.9 +
      Math.max(0, acplExcess) * 0.45 +
      Math.max(0, accDrop) * 1.1 +
      Math.min(10, (group.games.length - MIN_OPENING_SAMPLE_GAMES) * 2.5);
    const severityScore = clampScore(rawScore, 45, 98);

    const ecoKeyPart =
      group.eco && group.eco !== '—'
        ? group.eco
        : normalizeOpeningSlug(group.openingName).slice(0, 24);
    const patternKey = `opening:${ecoKeyPart}:${group.color}`;

    const colorAr = group.color === 'white' ? 'بالأبيض' : 'بالأسود';
    const colorEn = group.color === 'white' ? 'as White' : 'as Black';
    const displayLabel =
      group.eco && group.eco !== '—'
        ? `${group.eco} — ${group.openingName}`
        : group.openingName;
    const lossRounded = Math.round(groupLossPct);
    const baseLossRounded = Math.round(baseLossPct);
    const acplDisplayAr =
      groupOpening.avgAcpl12 !== null
        ? ` ومتوسط ACPL في أول 12 نقلة هو ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (مقابل ${formatOneDecimal(baseOpening.avgAcpl12)} cp في باقي افتتاحياتك)`
              : ''
          }`
        : '';
    const acplDisplayEn =
      groupOpening.avgAcpl12 !== null
        ? ` and your opening ACPL (first 12 moves) is ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (vs ${formatOneDecimal(baseOpening.avgAcpl12)} cp in your other rated openings)`
              : ''
          }`
        : '';

    const gameIds = group.games.map((g) => g.gameId);

    let trend: CoachInsightTrend | undefined;
    if (group.games.length >= 6) {
      const half = Math.floor(group.games.length / 2);
      const newer = group.games.slice(0, half);
      const older = group.games.slice(half);
      const scoreDelta = computeAvgScorePct(newer) - computeAvgScorePct(older);
      const newerOpening = computeMeanOpeningMetrics(newer);
      const olderOpening = computeMeanOpeningMetrics(older);
      const acplImprovement =
        olderOpening.avgAcpl12 !== null && newerOpening.avgAcpl12 !== null
          ? olderOpening.avgAcpl12 - newerOpening.avgAcpl12
          : null;

      if (scoreDelta >= 15 || (acplImprovement !== null && acplImprovement >= 12)) {
        trend = buildTrend('improving');
      } else if (scoreDelta <= -15 || (acplImprovement !== null && acplImprovement <= -12)) {
        trend = buildTrend('worsening');
      } else {
        trend = buildTrend('stable');
      }
    }

    // Causal Analysis: check if the exact same mistake move from the exact same normalized FEN
    // occurred across >= 2 distinct games in the first 12 moves.
    type RepeatedFenBlunder = {
      key: string;
      moveLabel: string;
      bestSan?: string;
      gameIds: Set<string>;
      cpLossSum: number;
      newestPair: { game: AnalyzedGame; move: AnalyzedMove };
    };
    const repeatedByFenMove = new Map<string, RepeatedFenBlunder>();
    const openingErrorPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }> = [];

    for (const g of group.games) {
      if (!Array.isArray(g.moves)) continue;
      for (const m of g.moves) {
        if (!m || !m.isUserMove) continue;
        const moveNum =
          typeof m.moveNumber === 'number' && m.moveNumber > 0
            ? m.moveNumber
            : Math.ceil((m.ply || 1) / 2);
        if (moveNum > 12) continue;
        const loss = safeCpLoss(m);
        const isClearError =
          loss >= 90 ||
          m.classification === 'Mistake' ||
          m.classification === 'Blunder';
        if (!isClearError) continue;

        openingErrorPairs.push({ game: g, move: m });

        const fenRaw = typeof m.fenBefore === 'string' ? m.fenBefore.trim() : '';
        const sanRaw = typeof m.san === 'string' ? m.san.trim() : '';
        if (fenRaw.length > 0 && sanRaw.length > 0) {
          const normFen = normalizeFenToPositionKey(fenRaw);
          const key = `${normFen}|${sanRaw}`;
          const existing = repeatedByFenMove.get(key);
          const bestSan = resolveBestMoveSan(m);
          if (existing) {
            existing.gameIds.add(g.gameId);
            existing.cpLossSum += loss;
            if (!existing.bestSan && bestSan) {
              existing.bestSan = bestSan;
            }
          } else {
            repeatedByFenMove.set(key, {
              key,
              moveLabel: formatMoveLabel(m, group.color),
              bestSan,
              gameIds: new Set([g.gameId]),
              cpLossSum: loss,
              newestPair: { game: g, move: m },
            });
          }
        }
      }
    }

    let topRepeatedMove: RepeatedFenBlunder | null = null;
    for (const entry of repeatedByFenMove.values()) {
      if (entry.gameIds.size < 2) continue;
      if (
        !topRepeatedMove ||
        entry.gameIds.size > topRepeatedMove.gameIds.size ||
        (entry.gameIds.size === topRepeatedMove.gameIds.size &&
          entry.cpLossSum > topRepeatedMove.cpLossSum)
      ) {
        topRepeatedMove = entry;
      }
    }

    const causalMoveAr = topRepeatedMove
      ? ` السبب المباشر: كرّرت نفس الخطأ (${topRepeatedMove.moveLabel}) من نفس وضع الرقعة بالضبط في ${formatGamesCount(topRepeatedMove.gameIds.size, 'ar')}${
          topRepeatedMove.bestSan ? ` بدلاً من ${topRepeatedMove.bestSan}` : ''
        }.`
      : '';
    const causalMoveEn = topRepeatedMove
      ? ` Root cause: you repeated the exact same mistake (${topRepeatedMove.moveLabel}) from the identical board position in ${topRepeatedMove.gameIds.size} games${
          topRepeatedMove.bestSan ? ` instead of ${topRepeatedMove.bestSan}` : ''
        }.`
      : '';

    const prescriptionAr = topRepeatedMove
      ? topRepeatedMove.bestSan
        ? `ثبّت النقلة الصحيحة ${topRepeatedMove.bestSan} بدلاً من ${topRepeatedMove.moveLabel} في هذا الموقف قبل بدء مباراة مصنفة جديدة.`
        : `توقّف عند موقف النقلة ${topRepeatedMove.moveLabel} في شجرة افتتاحياتك واستبدلها بالنقلة النظرية الأصح.`
      : 'راجع أول 8 نقلات من هذا التفريع قبل بدء مباراة جديدة وحدّد النقلة التي تخرج فيها عن الخطة.';

    const prescriptionEn = topRepeatedMove
      ? topRepeatedMove.bestSan
        ? `Lock in ${topRepeatedMove.bestSan} instead of ${topRepeatedMove.moveLabel} in that exact position before queuing your next rated game.`
        : `Review the exact position before ${topRepeatedMove.moveLabel} in your opening tree and replace it with the sound book move.`
      : 'Review the first 8 moves of this line before queuing and pinpoint where you drift off plan.';

    const spotlight = topRepeatedMove
      ? buildMoveSpotlight(
          topRepeatedMove.newestPair.game,
          topRepeatedMove.newestPair.move,
          {
            noteAr: `تكررت في ${formatGamesCount(topRepeatedMove.gameIds.size, 'ar')}`,
            noteEn: `repeated in ${topRepeatedMove.gameIds.size} games`,
          }
        )
      : pickBestSpotlightFromPairs(openingErrorPairs);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'المباريات',
        labelEn: 'Games',
        value: String(group.games.length),
      },
      {
        labelAr: 'معدل الخسارة',
        labelEn: 'Loss Rate',
        value: `${lossRounded}%`,
      },
    ];
    if (groupOpening.avgAcpl12 !== null) {
      stats.push({
        labelAr: 'ACPL (أول 12)',
        labelEn: 'Opening ACPL',
        value: `${formatOneDecimal(groupOpening.avgAcpl12)} cp`,
      });
    } else if (groupOpening.avgAcc12 !== null) {
      stats.push({
        labelAr: 'دقة الافتتاح',
        labelEn: 'Opening Acc',
        value: `${formatOneDecimal(groupOpening.avgAcc12)}%`,
      });
    }

    const candidate: CoachInsight = {
      detectorId: 'opening',
      patternKey,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تراجع واضح في ${displayLabel} (${colorAr})`,
      titleEn: `Struggling in ${displayLabel} (${colorEn})`,
      categoryBadgeAr: 'افتتاحية',
      categoryBadgeEn: 'Opening',
      messageAr: `خسرت ${lossRounded}% من مبارياتك المصنفة في «${displayLabel}» ${colorAr} (${formatGamesCount(group.games.length, 'ar')}) مقارنةً بمتوسط خسارتك ${baseLossRounded}% في باقي افتتاحياتك${acplDisplayAr}.${causalMoveAr}`,
      messageEn: `You lost ${lossRounded}% of your ${group.games.length} rated games in "${displayLabel}" ${colorEn} compared to your ${baseLossRounded}% loss rate elsewhere${acplDisplayEn}.${causalMoveEn}`,
      prescriptionAr,
      prescriptionEn,
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      ...(topRepeatedMove
        ? {
            repeatedOpeningMoveKey: topRepeatedMove.key,
            repeatedOpeningMoveLabel: topRepeatedMove.moveLabel,
          }
        : {}),
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_opening',
        eco: group.eco === '—' ? '' : group.eco,
        openingName: group.openingName,
        color: group.color,
        gameIds,
        labelAr: 'مراجعة هذه الافتتاحية',
        labelEn: 'Review This Opening',
      },
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 2 — Game Phase Weakness (Opening vs. Middlegame vs. Endgame).
 * Evaluates recent rated games (last 15) and triggers when one phase accounts for a
 * disproportionately high share of blunders/mistakes and ACPL relative to other phases.
 */
export function detectPhaseWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type PhaseBucket = {
    movesCount: number;
    cpLossSum: number;
    blunders: number;
    mistakes: number;
    gameIds: Set<string>;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets: Record<GamePhase, PhaseBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
    middlegame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
    endgame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set(), moveKeys: [], pairs: [] },
  };

  type PhaseHalfBucket = { movesCount: number; cpLossSum: number; severe: number };
  const newerBuckets: Record<GamePhase, PhaseHalfBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, severe: 0 },
    middlegame: { movesCount: 0, cpLossSum: 0, severe: 0 },
    endgame: { movesCount: 0, cpLossSum: 0, severe: 0 },
  };
  const olderBuckets: Record<GamePhase, PhaseHalfBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, severe: 0 },
    middlegame: { movesCount: 0, cpLossSum: 0, severe: 0 },
    endgame: { movesCount: 0, cpLossSum: 0, severe: 0 },
  };

  let gamesWithMoves = 0;

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer = gIdx < 5;
    let sawUserMove = false;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      sawUserMove = true;
      const phase = resolveMovePhase(m);
      const b = buckets[phase];
      const hb = isNewer ? newerBuckets[phase] : olderBuckets[phase];
      const loss = safeCpLoss(m);
      b.movesCount += 1;
      b.cpLossSum += loss;
      hb.movesCount += 1;
      hb.cpLossSum += loss;
      if (m.classification === 'Blunder') {
        b.blunders += 1;
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        hb.severe += 1;
      } else if (m.classification === 'Mistake') {
        b.mistakes += 1;
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        hb.severe += 1;
      }
    }
    if (sawUserMove) gamesWithMoves += 1;
  }

  if (gamesWithMoves < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  const totalBlunders = phases.reduce((sum, p) => sum + buckets[p].blunders, 0);
  const totalSevereErrors = phases.reduce(
    (sum, p) => sum + buckets[p].blunders + buckets[p].mistakes,
    0
  );

  if (totalSevereErrors < 6) return null;

  const PHASE_PRESCRIPTIONS_AR: Record<GamePhase, string> = {
    opening:
      'ركّز على إكمال الانتشار والتبييت المبكر وتجنّب تحريك نفس القطعة مرتين في أول 10 نقلات.',
    middlegame:
      'قبل كل نقلة غير إجبارية، اسأل نفسك: ما تهديد الخصم الآن وما القطعة الأقل حماية في الرقعة؟',
    endgame:
      'فعّل ملكك مبكراً وادفع البيدق السالك، واحسب نقلات نهايات البيادق والرخاخ مرتين قبل التنفيذ.',
  };

  const PHASE_PRESCRIPTIONS_EN: Record<GamePhase, string> = {
    opening:
      'Complete development, castle early, and avoid moving the same piece twice in the first 10 moves.',
    middlegame:
      'Before each quiet move, ask: what is my opponent threatening and which piece is least defended?',
    endgame:
      'Activate your king early, push passed pawns, and double-check king-and-pawn or rook endgame moves.',
  };

  let bestInsight: CoachInsight | null = null;

  for (const phase of phases) {
    const cur = buckets[phase];
    const curSevere = cur.blunders + cur.mistakes;
    if (cur.movesCount < 16 || curSevere < 3 || cur.gameIds.size < 2) {
      continue;
    }

    const otherMoves = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].movesCount, 0);
    if (otherMoves <= 0) continue;

    const otherCpLossSum = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].cpLossSum, 0);
    const otherSevere = totalSevereErrors - curSevere;

    const curAvgCpLoss = cur.cpLossSum / cur.movesCount;
    const otherAvgCpLoss = otherCpLossSum / otherMoves;
    const curSevereRate = (curSevere / cur.movesCount) * 100;
    const otherSevereRate = (otherSevere / otherMoves) * 100;

    const errorSharePct = (curSevere / totalSevereErrors) * 100;
    const blunderSharePct = totalBlunders > 0 ? (cur.blunders / totalBlunders) * 100 : 0;
    const acplDiff = curAvgCpLoss - otherAvgCpLoss;
    const acplRatio = otherAvgCpLoss > 0 ? curAvgCpLoss / otherAvgCpLoss : 2;
    const rateRatio =
      otherSevereRate > 0 ? curSevereRate / otherSevereRate : curSevere >= 4 ? 2.5 : 1;

    const triggeredByShare =
      (errorSharePct >= 52 || blunderSharePct >= 55) &&
      rateRatio >= 1.5 &&
      acplDiff >= 12;
    const triggeredByAcpl =
      acplRatio >= 1.65 && acplDiff >= 25 && curSevere >= 4 && rateRatio >= 1.45;

    if (!triggeredByShare && !triggeredByAcpl) {
      continue;
    }

    const rawScore =
      38 +
      Math.max(0, errorSharePct - 40) * 0.7 +
      Math.max(0, acplDiff) * 0.45 +
      Math.min(14, cur.blunders * 2);
    const severityScore = clampScore(rawScore, 42, 96);

    const phaseAr = PHASE_NAMES_AR[phase];
    const phaseEn = PHASE_NAMES_EN[phase];
    const displayShare = Math.round(Math.max(errorSharePct, blunderSharePct));
    const gameIds = Array.from(cur.gameIds);
    const spotlight = pickBestSpotlightFromPairs(cur.pairs);

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10) {
      const nb = newerBuckets[phase];
      const ob = olderBuckets[phase];
      if (nb.movesCount >= 6 && ob.movesCount >= 6) {
        const newAvgCp = nb.cpLossSum / nb.movesCount;
        const oldAvgCp = ob.cpLossSum / ob.movesCount;
        const newRate = nb.severe / nb.movesCount;
        const oldRate = ob.severe / ob.movesCount;
        if (oldAvgCp - newAvgCp >= 15 || oldRate - newRate >= 0.08) {
          trend = buildTrend('improving');
        } else if (newAvgCp - oldAvgCp >= 15 || newRate - oldRate >= 0.08) {
          trend = buildTrend('worsening');
        } else {
          trend = buildTrend('stable');
        }
      }
    }

    const action: CoachInsightAction =
      phase === 'opening'
        ? {
            kind: 'open_openings_trainer',
            gameIds,
            labelAr: 'تدرّب على الافتتاحيات',
            labelEn: 'Open Openings Trainer',
          }
        : {
            kind: 'open_tactics_phase',
            phase,
            gameIds,
            labelAr:
              phase === 'endgame'
                ? 'تمارين النهايات'
                : 'تمارين وسط الدور',
            labelEn:
              phase === 'endgame'
                ? 'Practice Endgames'
                : 'Practice Middlegame',
          };

    const candidate: CoachInsight = {
      detectorId: 'phase',
      patternKey: `phase:${phase}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تركّز الأخطاء في مرحلة ${phaseAr}`,
      titleEn: `Errors Concentrated in the ${phaseEn}`,
      categoryBadgeAr: phaseAr,
      categoryBadgeEn: phaseEn,
      messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وقعت ${displayShare}% من أخطائك المؤثرة في مرحلة ${phaseAr} (${cur.blunders} خطأ فادح و${cur.mistakes} خطأ متوسط)، بمتوسط ACPL يبلغ ${formatOneDecimal(curAvgCpLoss)} cp مقابل ${formatOneDecimal(otherAvgCpLoss)} cp في باقي المراحل.`,
      messageEn: `Across your last ${recent.length} rated games, ${displayShare}% of your severe errors occurred in the ${phaseEn} (${cur.blunders} blunders, ${cur.mistakes} mistakes), with ${formatOneDecimal(curAvgCpLoss)} cp ACPL vs ${formatOneDecimal(otherAvgCpLoss)} cp in other phases.`,
      prescriptionAr: PHASE_PRESCRIPTIONS_AR[phase],
      prescriptionEn: PHASE_PRESCRIPTIONS_EN[phase],
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: cur.moveKeys,
      stats: [
        {
          labelAr: 'نسبة الأخطاء',
          labelEn: 'Error Share',
          value: `${displayShare}%`,
        },
        {
          labelAr: 'الأخطاء الفادحة',
          labelEn: 'Blunders',
          value: String(cur.blunders),
        },
        {
          labelAr: `ACPL ${phaseAr}`,
          labelEn: `${phaseEn} ACPL`,
          value: `${formatOneDecimal(curAvgCpLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action,
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 3 — Hasty Blunder vs. Unhurried Calculation Detector.
 * Distinguishes quick blunders made with >50% clock remaining from blunders made
 * despite spending substantial clock time (calculation/tactics gap, NOT rushing).
 * Never spams rushing warnings by default.
 */
export function detectClockDecisionPattern(
  ratedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let totalClockBlunders = 0;
  let hastyBlunders = 0;
  let unhurriedBlunders = 0;
  let hastyRemainSum = 0;
  let hastyRemainCount = 0;
  let hastySpendSum = 0;
  let hastySpendCount = 0;
  let unhurriedSpendSum = 0;
  let unhurriedSpendCount = 0;

  const hastyGames = new Set<string>();
  const unhurriedGames = new Set<string>();
  const hastyBlundersByGame = new Map<string, number>();
  const unhurriedBlundersByGame = new Map<string, number>();
  const hastyMoveKeys: string[] = [];
  const unhurriedMoveKeys: string[] = [];
  const hastyPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove; noteAr?: string; noteEn?: string }> = [];
  const unhurriedPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove; noteAr?: string; noteEn?: string }> = [];

  for (const g of recent) {
    const initialClock = Number(g.initialClockSeconds);
    if (!Number.isFinite(initialClock) || initialClock <= 0) continue;
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    const userMoves = g.moves.filter((m) => m && m.isUserMove);
    if (userMoves.length === 0) continue;

    const derivedSpendByPly = deriveUserMoveSpends(g, spendCache);

    const nonBookPositiveSpends = userMoves
      .filter((m) => !m.isTheory)
      .map((m) => derivedSpendByPly.get(m.ply))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);

    const gameAvgThinkSec =
      nonBookPositiveSpends.length > 0
        ? nonBookPositiveSpends.reduce((s, v) => s + v, 0) / nonBookPositiveSpends.length
        : Math.max(8, initialClock * 0.03);

    const { quickThinkMaxSec, substantialThinkSec } = computeClockBlunderThresholds(
      initialClock,
      gameAvgThinkSec
    );

    for (const m of userMoves) {
      if (m.classification !== 'Blunder') continue;
      const hasClock =
        typeof m.clockSeconds === 'number' &&
        Number.isFinite(m.clockSeconds) &&
        m.clockSeconds >= 0;
      const spendSec = derivedSpendByPly.get(m.ply) ?? null;

      if (!hasClock && spendSec === null) continue;

      totalClockBlunders += 1;
      const remainingRatio = hasClock ? (m.clockSeconds as number) / initialClock : null;

      // Mutually exclusive: check unhurried calculation blunder FIRST so thinking deeply
      // early in the game (when >50% clock still remains) is NEVER misclassified as rushing.
      if (spendSec !== null && spendSec >= substantialThinkSec) {
        unhurriedBlunders += 1;
        unhurriedSpendSum += spendSec;
        unhurriedSpendCount += 1;
        unhurriedGames.add(g.gameId);
        unhurriedBlundersByGame.set(
          g.gameId,
          (unhurriedBlundersByGame.get(g.gameId) ?? 0) + 1
        );
        unhurriedMoveKeys.push(`${g.gameId}:${m.ply}`);
        const secRounded = Math.round(spendSec);
        unhurriedPairs.push({
          game: g,
          move: m,
          noteAr: `بعد تفكير ${secRounded}ث`,
          noteEn: `after ${secRounded}s think`,
        });
      } else if (
        remainingRatio !== null &&
        remainingRatio > 0.5 &&
        (spendSec === null || spendSec <= quickThinkMaxSec)
      ) {
        hastyBlunders += 1;
        hastyRemainSum += remainingRatio * 100;
        hastyRemainCount += 1;
        if (spendSec !== null) {
          hastySpendSum += spendSec;
          hastySpendCount += 1;
        }
        hastyGames.add(g.gameId);
        hastyBlundersByGame.set(
          g.gameId,
          (hastyBlundersByGame.get(g.gameId) ?? 0) + 1
        );
        hastyMoveKeys.push(`${g.gameId}:${m.ply}`);
        const secRounded = spendSec !== null ? Math.round(spendSec) : null;
        hastyPairs.push({
          game: g,
          move: m,
          noteAr: secRounded !== null ? `في ${secRounded}ث فقط` : undefined,
          noteEn: secRounded !== null ? `in only ${secRounded}s` : undefined,
        });
      }
    }
  }

  if (totalClockBlunders < 4) return null;

  const isRushDominant =
    hastyBlunders >= 4 &&
    hastyGames.size >= 3 &&
    hastyBlunders / totalClockBlunders >= 0.55 &&
    hastyBlunders >= unhurriedBlunders * 1.5;

  const isCalculationDominant =
    unhurriedBlunders >= 4 &&
    unhurriedGames.size >= 3 &&
    unhurriedBlunders / totalClockBlunders >= 0.45 &&
    unhurriedBlunders > hastyBlunders;

  const computeClockTrend = (countsByGame: Map<string, number>): CoachInsightTrend | undefined => {
    if (recent.length < 10) return undefined;
    const newest5 = recent.slice(0, 5);
    const older = recent.slice(5);
    const newRate = newest5.reduce((s, g) => s + (countsByGame.get(g.gameId) ?? 0), 0) / newest5.length;
    const oldRate = older.reduce((s, g) => s + (countsByGame.get(g.gameId) ?? 0), 0) / older.length;
    if (oldRate - newRate >= 0.25) return buildTrend('improving');
    if (newRate - oldRate >= 0.25) return buildTrend('worsening');
    return buildTrend('stable');
  };

  if (isRushDominant) {
    const sharePct = Math.round((hastyBlunders / totalClockBlunders) * 100);
    const avgRemainPct =
      hastyRemainCount > 0 ? Math.round(hastyRemainSum / hastyRemainCount) : 60;
    const avgQuickSec =
      hastySpendCount > 0 ? Math.round(hastySpendSum / hastySpendCount) : null;
    const severityScore = clampScore(
      42 + (sharePct - 45) * 0.8 + Math.min(18, hastyBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(hastyGames);
    const trend = computeClockTrend(hastyBlundersByGame);
    const spotlight = pickBestSpotlightFromPairs(hastyPairs);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'أخطاء تسرع',
        labelEn: 'Hasty Blunders',
        value: `${hastyBlunders}/${totalClockBlunders}`,
      },
      {
        labelAr: 'متوسط الوقت المتبقي',
        labelEn: 'Avg Clock Left',
        value: `${avgRemainPct}%`,
      },
    ];
    if (avgQuickSec !== null) {
      stats.push({
        labelAr: 'متوسط التفكير',
        labelEn: 'Avg Think',
        value: `${avgQuickSec}s`,
      });
    }

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:rush',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'التسرّع هو سبب أغلب أخطائك الأخيرة',
      titleEn: 'Rushing Is Driving Your Recent Blunders',
      categoryBadgeAr: 'التسرع',
      categoryBadgeEn: 'Rushing',
      messageAr: `${sharePct}% من أخطائك الفادحة الأخيرة (${hastyBlunders} من ${totalClockBlunders} في ${formatGamesCount(hastyGames.size, 'ar')} مصنفة) حدثت وأنت ما زلت تملك بمتوسط ${avgRemainPct}% من وقتك${
        avgQuickSec !== null ? ` بعد تفكير ${avgQuickSec} ثوانٍ فقط` : ''
      }.`,
      messageEn: `${sharePct}% of your recent rated blunders (${hastyBlunders} of ${totalClockBlunders} across ${hastyGames.size} games) happened with an average of ${avgRemainPct}% of your clock still remaining${
        avgQuickSec !== null ? ` after thinking only ${avgQuickSec}s` : ''
      }.`,
      prescriptionAr:
        'طبّق قاعدة التوقف 5 ثوانٍ قبل كل نقلة حاسمة لفحص الكشات والأسر والتهديدات المباشرة.',
      prescriptionEn:
        'Pause for 5 seconds before each critical move to scan checks, captures, and direct threats.',
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: hastyMoveKeys,
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: 'مباريات مصنفة بأخطاء تسرع (وقت متبقٍ > 50%)',
        drawerTitleEn: 'Rated Games With Hasty Blunders (>50% Clock Left)',
        gameIds,
        labelAr: 'مراجعة أخطاء التسرع',
        labelEn: 'Review Hasty Games',
      },
    };
  }

  if (isCalculationDominant) {
    const sharePct = Math.round((unhurriedBlunders / totalClockBlunders) * 100);
    const avgThinkSec =
      unhurriedSpendCount > 0 ? Math.round(unhurriedSpendSum / unhurriedSpendCount) : 0;
    const severityScore = clampScore(
      44 + (sharePct - 40) * 0.8 + Math.min(18, unhurriedBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(unhurriedGames);
    const trend = computeClockTrend(unhurriedBlundersByGame);
    const spotlight = pickBestSpotlightFromPairs(unhurriedPairs);

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:calculation',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'أخطاء تكتيكية رغم التفكير الطويل',
      titleEn: 'Calculation Gaps Despite Taking Your Time',
      categoryBadgeAr: 'الحساب والتكتيك',
      categoryBadgeEn: 'Calculation',
      messageAr: `${unhurriedBlunders} من أصل ${totalClockBlunders} أخطاء فادحة (${sharePct}%) في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة حدثت رغم قضاء متوسط ${avgThinkSec} ثانية في التفكير (${formatGamesCount(unhurriedGames.size, 'ar')}). المشكلة ليست السرعة بل دقة الحساب وتكتيكات الرؤية.`,
      messageEn: `${unhurriedBlunders} of ${totalClockBlunders} recent rated blunders (${sharePct}%) across ${unhurriedGames.size} games occurred even after spending an average of ${avgThinkSec}s thinking. The gap is tactical calculation rather than rushing.`,
      prescriptionAr:
        'في المواقف المعقدة، اختر نقلتين أو ثلاث مرشّحة واحسب أقوى رد إجباري للخصم بنقلتين للأمام.',
      prescriptionEn:
        'In complex spots, narrow down to 2–3 candidate moves and calculate your opponent’s strongest forcing reply 2 plies deep.',
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: unhurriedMoveKeys,
      stats: [
        {
          labelAr: 'أخطاء رغم التفكير',
          labelEn: 'Unhurried Blunders',
          value: `${unhurriedBlunders}/${totalClockBlunders}`,
        },
        {
          labelAr: 'متوسط التفكير',
          labelEn: 'Avg Think',
          value: `${avgThinkSec}s`,
        },
        {
          labelAr: 'المباريات المتأثرة',
          labelEn: 'Games Affected',
          value: String(unhurriedGames.size),
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_tactics_phase',
        phase: 'all',
        gameIds,
        labelAr: 'تدريب التكتيكات والحساب',
        labelEn: 'Train Tactics & Calculation',
      },
    };
  }

  return null;
}

/**
 * Detector 4 — Missed Wins / Conversion Weakness (with Root-Cause Diagnosis).
 * Detects repeated recent rated games where the user reached >= +3.0 evaluation
 * from their perspective and still drew or lost, and pinpoints WHY the win slipped.
 */
export function detectMissedWinConversion(
  ratedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const reachedPlus3Games: Array<{ game: AnalyzedGame; peakCp: number }> = [];
  const missedWins: Array<{ game: AnalyzedGame; peakCp: number }> = [];

  for (const g of recent) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    let peakCp = -Infinity;
    for (const m of g.moves) {
      if (!m) continue;
      if (
        (typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
        (typeof m.mateAfter === 'number' && m.mateAfter > 0)
      ) {
        peakCp = 10000;
        break;
      }
      if (typeof m.cpBefore === 'number' && Number.isFinite(m.cpBefore)) {
        if (m.cpBefore > peakCp) peakCp = m.cpBefore;
      }
      if (typeof m.cpAfter === 'number' && Number.isFinite(m.cpAfter)) {
        if (m.cpAfter > peakCp) peakCp = m.cpAfter;
      }
    }

    if (peakCp >= 300) {
      reachedPlus3Games.push({ game: g, peakCp });
      if (g.result === 'loss' || g.result === 'draw') {
        missedWins.push({ game: g, peakCp });
      }
    }
  }

  if (missedWins.length < 2) return null;
  const conversionFailRate = missedWins.length / Math.max(1, reachedPlus3Games.length);
  if (conversionFailRate < 0.3 && missedWins.length < 3) {
    return null;
  }

  let lossesCount = 0;
  let drawsCount = 0;
  let peakAdvantageSum = 0;
  let fastRelaxThrows = 0;
  let counterKingThrows = 0;
  let badTradeThrows = 0;
  let timeTroubleThrows = 0;
  const throwPairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }> = [];

  for (const item of missedWins) {
    if (item.game.result === 'loss') lossesCount += 1;
    else drawsCount += 1;
    peakAdvantageSum += Math.min(990, item.peakCp);

    // Find the decisive turning-point user move where the winning edge collapsed
    const spends = deriveUserMoveSpends(item.game, spendCache);
    const initClock = Number(item.game.initialClockSeconds);
    let worstThrow: AnalyzedMove | null = null;
    let worstDrop = -Infinity;
    for (const m of item.game.moves) {
      if (!m || !m.isUserMove) continue;
      const wasWinning =
        (typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
        (typeof m.cpBefore === 'number' && m.cpBefore >= 200);
      if (!wasWinning) continue;
      const drop = (m.cpBefore ?? 0) - (m.cpAfter ?? 0);
      if (drop > worstDrop && (drop >= 150 || safeCpLoss(m) >= 150)) {
        worstDrop = drop;
        worstThrow = m;
      }
    }

    if (worstThrow) {
      throwPairs.push({ game: item.game, move: worstThrow });
      const spendSec = spends.get(worstThrow.ply) ?? null;
      const clockSec = worstThrow.clockSeconds;
      const sub = worstThrow.mistakeAnnotation?.subTheme;
      const cat = worstThrow.mistakeAnnotation?.category;

      if (
        worstThrow.mistakeAnnotation?.isTimeTrouble ||
        (typeof clockSec === 'number' && clockSec > 0 && clockSec < 30)
      ) {
        timeTroubleThrows += 1;
      } else if (
        spendSec !== null &&
        spendSec <= 5 &&
        Number.isFinite(initClock) &&
        initClock > 0 &&
        typeof clockSec === 'number' &&
        clockSec / initClock >= 0.4
      ) {
        fastRelaxThrows += 1;
      }

      if (sub === 'king_safety' || sub === 'mate_threat') {
        counterKingThrows += 1;
      } else if (sub === 'bad_trade' || cat === 'bad_simplification') {
        badTradeThrows += 1;
      }
    }
  }

  const avgPeakCp = peakAdvantageSum / missedWins.length;
  const peakText = formatSignedPawns(avgPeakCp);

  const severityScore = clampScore(
    48 + missedWins.length * 10 + conversionFailRate * 22,
    48,
    97
  );
  const gameIds = missedWins.map((m) => m.game.gameId);
  const spotlight = pickBestSpotlightFromPairs(throwPairs);

  const breakdownAr =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} خسارة و${drawsCount} تعادل`
      : lossesCount > 0
      ? `${formatGamesCount(lossesCount, 'ar')} انتهت بالخسارة`
      : `${formatGamesCount(drawsCount, 'ar')} انتهت بالتعادل`;
  const breakdownEn =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} lost, ${drawsCount} drawn`
      : lossesCount > 0
      ? `${lossesCount} lost`
      : `${drawsCount} drawn`;

  const analyzedThrows = Math.max(1, throwPairs.length);
  let rootCauseAr = '';
  let rootCauseEn = '';
  let prescriptionAr =
    'بمجرد وصولك لأفضلية +3.0 أو أكثر، هدّئ اللعب وبدّل القطع النشطة لإلغاء اللعب المضاد بدلاً من المخاطرة.';
  let prescriptionEn =
    'Once you reach +3.0 or better, slow down and trade active pieces to remove counterplay instead of forcing lines.';

  if (throwPairs.length >= 2) {
    if (counterKingThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: إهمال أمان ملكك والسماح بهجوم مضاد مباغت بعد التقدم.';
      rootCauseEn = ' Primary cause: relaxing king safety and allowing sudden counterplay while ahead.';
      prescriptionAr =
        'عند التقدم الكبير، أمّن مربعات ملكك أولاً وأغلق أي وتر أو عمود مفتوح قبل ملاحقة مكاسب إضافية.';
      prescriptionEn =
        'When comfortably ahead, secure your king’s shelter and shut down open files before hunting extra material.';
    } else if (badTradeThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: تكسير قطع غير موفّق أعطى الخصم نهاية متعادلة أو نشاطاً مضاداً.';
      rootCauseEn = ' Primary cause: mistimed piece trades that liquidated your winning pressure.';
      prescriptionAr =
        'لا تبدأ التكسير الآلي وأنت فائز إلا بعد حساب شكل النهاية والتأكد أن بيدقك السالك لا يُوقف.';
      prescriptionEn =
        'Avoid automatic trades when winning unless you have verified the resulting endgame is cleanly won.';
    } else if (fastRelaxThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: التراخي ولعب نقلات آلية سريعة بعد الشعور بحسم المباراة.';
      rootCauseEn = ' Primary cause: relaxing and playing fast reflex moves once the position felt won.';
      prescriptionAr =
        'لحظة الوصول لأفضلية +3.0 هي أخطر لحظة للتراخي — خذ 5 ثوانٍ إضافية واسأل: ما آخر فخ متبقٍ للخصم؟';
      prescriptionEn =
        'Reaching +3.0 is peak relaxation danger — pause 5 extra seconds and ask: what is my opponent’s last trick?';
    } else if (timeTroubleThrows / analyzedThrows >= 0.5) {
      rootCauseAr = ' السبب الأبرز: الدخول في ضغط الوقت (< 30 ثانية) أثناء مرحلة الحسم.';
      rootCauseEn = ' Primary cause: entering severe time trouble (<30s) during the conversion phase.';
      prescriptionAr =
        'عند التفوق مع ضيق الوقت، اختر أبسط نقلات التبسيط الآمنة وتجنّب التفريعات التكتيكية المعقدة.';
      prescriptionEn =
        'When winning low on time, choose simple forcing simplifications rather than deep tactical complications.';
    }
  }

  let trend: CoachInsightTrend | undefined;
  if (recent.length >= 10) {
    const newest5Ids = new Set(recent.slice(0, 5).map((g) => g.gameId));
    const newMissed = missedWins.filter((m) => newest5Ids.has(m.game.gameId)).length;
    const oldMissed = missedWins.length - newMissed;
    const newRate = newMissed / 5;
    const oldRate = oldMissed / (recent.length - 5);
    if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
    else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
    else trend = buildTrend('stable');
  }

  return {
    detectorId: 'conversion',
    patternKey: 'conversion:missed_wins',
    severityScore,
    severity: severityScore >= 70 ? 'high' : 'medium',
    titleAr: 'إهدار مراكز فائزة (+3.0 فأكثر)',
    titleEn: 'Missed Wins From Winning Positions (+3.0+)',
    categoryBadgeAr: 'حسم المباريات',
    categoryBadgeEn: 'Conversion',
    messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وصلت إلى أفضلية حاسمة (+3.0 فأكثر، بمتوسط ذروة ${peakText}) في ${formatGamesCount(missedWins.length, 'ar')} ولم تحسمها (${breakdownAr}).${rootCauseAr}`,
    messageEn: `In your last ${recent.length} rated games, you reached a winning position (+3.0+, avg peak ${peakText}) in ${missedWins.length} games without converting (${breakdownEn}).${rootCauseEn}`,
    prescriptionAr,
    prescriptionEn,
    ...(trend ? { trend } : {}),
    ...(spotlight ? { spotlight } : {}),
    stats: [
      {
        labelAr: 'مباريات مُهدرة',
        labelEn: 'Missed Wins',
        value: `${missedWins.length}/${reachedPlus3Games.length}`,
      },
      {
        labelAr: 'متوسط الذروة',
        labelEn: 'Avg Peak Eval',
        value: peakText,
      },
      {
        labelAr: 'نسبة الإهدار',
        labelEn: 'Fail Rate',
        value: `${Math.round(conversionFailRate * 100)}%`,
      },
    ],
    evidenceGameIds: gameIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'مباريات مصنفة بأفضلية +3.0 لم تُحسم',
      drawerTitleEn: 'Rated Games With Unconverted +3.0 Advantage',
      gameIds,
      labelAr: 'مراجعة المباريات المُهدرة',
      labelEn: 'Review Missed Wins',
    },
  };
}

const CONCRETE_TACTICAL_THEMES: readonly Exclude<
  TacticalSubTheme,
  'none' | 'piece_activity'
>[] = [
  'hanging_piece',
  'fork',
  'pin_skewer',
  'mate_threat',
  'king_safety',
  'bad_trade',
  'endgame_technique',
  'pawn_structure',
];

const CONCRETE_TACTICAL_THEME_SET = new Set<string>(CONCRETE_TACTICAL_THEMES);

const THEME_PRESCRIPTIONS_AR: Record<
  Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
  string
> = {
  hanging_piece:
    'قبل تنفيذ نقلتك، تأكد بنظرة سريعة أن كل قطعك محمية وأن نقلة الخصم القادمة لا تلتقط قطعة بلا مقابل.',
  fork: 'انتبه لانتشار الفرسان والوزير وافحص المربعات التي تهاجم قطعتين غير محميتين في نفس الوقت.',
  pin_skewer:
    'تجنب وضع ملكك أو وزيرك على نفس العمود أو الوتر مع قطع ثقيلة للخصم، وابحث عن فرص الربط المضاد.',
  mate_threat:
    'افحص دائماً كل كش متاح للخصم ونقلات التهديد المباشر بالمات قبل التفكير في أي خطة هجومية.',
  king_safety:
    'لا تفتح الأوتار أو تقدم بيادق غطاء الملك إلا بعد التأكد من عدم وجود هجوم مضاد سريع.',
  bad_trade:
    'قبل أي تكسير، قارن قيمة ونشاط القطعة بعد التبادل ولا تبادل قطعة فعالة بقطعة خاملة.',
  endgame_technique:
    'فعّل ملكك مبكراً وادفع البيدق السالك، واحسب سباق الترقية والمقابلة بدقة.',
  pawn_structure:
    'تجنب خلق بيادق معزولة أو مربعات ضعيفة أمام ملكك إلا إذا حصلت على تعويض تكتيكي واضح.',
};

const THEME_PRESCRIPTIONS_EN: Record<
  Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
  string
> = {
  hanging_piece:
    'Before releasing each move, scan your board once to confirm no piece is left undefended or en prise.',
  fork: 'Watch knight jump squares and queen checks that can attack two undefended targets at once.',
  pin_skewer:
    'Avoid aligning your king or queen on the same file or diagonal as opposing sliders, and scan for counter-pins.',
  mate_threat:
    'Check every opponent forcing check and direct mating threat before committing to your own plan.',
  king_safety:
    'Keep pawns around your king intact unless you have verified your opponent lacks a fast attacking reply.',
  bad_trade:
    'Before trading, compare piece activity after the exchange and avoid giving up active pieces for passive ones.',
  endgame_technique:
    'Activate your king early, push passed pawns, and double-check opposition and pawn races.',
  pawn_structure:
    'Avoid creating isolated pawns or permanent holes in front of your king without clear tactical compensation.',
};

/**
 * Detector 5 — Recurring Tactical Theme Weakness (with Context Correlation).
 * Scans `mistakeAnnotation.subTheme` on Mistake/Blunder moves in the last 15 rated games.
 * Ignores generic `'none'` and catch-all `'piece_activity'` to prevent noisy alerts.
 */
export function detectTacticalThemeWeakness(
  ratedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type ThemeBucket = {
    count: number;
    blunders: number;
    cpLossSum: number;
    gameIds: Set<string>;
    recent5Count: number;
    olderCount: number;
    fastCount: number;
    winningPosCount: number;
    pieceCounts: Map<string, number>;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets = new Map<
    Exclude<TacticalSubTheme, 'none' | 'piece_activity'>,
    ThemeBucket
  >();
  let totalAnnotatedSevere = 0;

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer5 = gIdx < 5;
    const spends = deriveUserMoveSpends(g, spendCache);
    const initClock = Number(g.initialClockSeconds);

    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      if (m.classification !== 'Mistake' && m.classification !== 'Blunder') continue;
      const subTheme = m.mistakeAnnotation?.subTheme;
      if (!subTheme || subTheme === 'none') continue;

      totalAnnotatedSevere += 1;
      if (!CONCRETE_TACTICAL_THEME_SET.has(subTheme)) continue;

      const typedTheme = subTheme as Exclude<
        TacticalSubTheme,
        'none' | 'piece_activity'
      >;
      let b = buckets.get(typedTheme);
      if (!b) {
        b = {
          count: 0,
          blunders: 0,
          cpLossSum: 0,
          gameIds: new Set(),
          recent5Count: 0,
          olderCount: 0,
          fastCount: 0,
          winningPosCount: 0,
          pieceCounts: new Map(),
          moveKeys: [],
          pairs: [],
        };
        buckets.set(typedTheme, b);
      }
      b.count += 1;
      if (m.classification === 'Blunder') b.blunders += 1;
      b.cpLossSum += safeCpLoss(m);
      b.gameIds.add(g.gameId);
      b.moveKeys.push(`${g.gameId}:${m.ply}`);
      b.pairs.push({ game: g, move: m });
      if (isNewer5) b.recent5Count += 1;
      else b.olderCount += 1;

      const spendSec = spends.get(m.ply) ?? null;
      if (
        (m.mistakeAnnotation?.isFastError ||
          (spendSec !== null && spendSec <= 4)) &&
        Number.isFinite(initClock) &&
        initClock > 0 &&
        typeof m.clockSeconds === 'number' &&
        m.clockSeconds / initClock >= 0.4
      ) {
        b.fastCount += 1;
      }
      if (typeof m.cpBefore === 'number' && m.cpBefore >= 180) {
        b.winningPosCount += 1;
      }
      const pKey = String(
        m.mistakeAnnotation?.pieceInvolved || m.pieceInvolved || ''
      ).toLowerCase();
      if (pKey && PIECE_ARABIC_NAMES[pKey]) {
        b.pieceCounts.set(pKey, (b.pieceCounts.get(pKey) ?? 0) + 1);
      }
    }
  }

  if (totalAnnotatedSevere < 5) return null;

  let bestInsight: CoachInsight | null = null;
  const olderGamesCount = recent.length - 5;

  for (const [theme, bucket] of buckets.entries()) {
    const avgCpLoss = bucket.cpLossSum / bucket.count;
    const sharePct = (bucket.count / totalAnnotatedSevere) * 100;
    const meetsThreshold =
      bucket.count >= 4 &&
      bucket.gameIds.size >= 3 &&
      avgCpLoss >= 140 &&
      (sharePct >= 32 || (bucket.blunders >= 3 && sharePct >= 25));

    if (!meetsThreshold) continue;

    const shareRounded = Math.round(sharePct);
    const severityScore = clampScore(
      40 +
        sharePct * 0.55 +
        Math.min(20, bucket.count * 2.5) +
        Math.min(12, bucket.blunders * 3),
      45,
      95
    );
    const themeAr = SUBTHEME_ARABIC[theme];
    const themeEn = SUBTHEME_ENGLISH[theme];
    const gameIds = Array.from(bucket.gameIds);
    const spotlight = pickBestSpotlightFromPairs(bucket.pairs);

    // Causal context correlation: dominant piece, fast move habit, or winning complacency
    let dominantPiece: string | null = null;
    let dominantPieceCount = 0;
    for (const [pk, cnt] of bucket.pieceCounts.entries()) {
      if (cnt > dominantPieceCount) {
        dominantPieceCount = cnt;
        dominantPiece = pk;
      }
    }

    const contextClausesAr: string[] = [];
    const contextClausesEn: string[] = [];
    if (
      dominantPiece &&
      dominantPieceCount >= 3 &&
      dominantPieceCount / bucket.count >= 0.6
    ) {
      contextClausesAr.push(`تتركز أغلبها في تحركات ال${PIECE_ARABIC_NAMES[dominantPiece]}`);
      contextClausesEn.push(
        `mostly involving your ${PIECE_ENGLISH_NAMES[dominantPiece].toLowerCase()}`
      );
    }
    if (bucket.fastCount >= 3 && bucket.fastCount / bucket.count >= 0.6) {
      contextClausesAr.push('تحدث غالباً بعد نقلات سريعة في أقل من 4 ثوانٍ رغم وفرة الوقت');
      contextClausesEn.push('usually played in under 4s with plenty of clock left');
    } else if (
      bucket.winningPosCount >= 3 &&
      bucket.winningPosCount / bucket.count >= 0.6
    ) {
      contextClausesAr.push('تظهر غالباً عندما تكون متقدماً وتستعجل الحسم');
      contextClausesEn.push('often happening while you are already ahead');
    }

    const causalTailAr =
      contextClausesAr.length > 0 ? ` (${contextClausesAr.join('، و')})` : '';
    const causalTailEn =
      contextClausesEn.length > 0 ? ` (${contextClausesEn.join(', ')})` : '';

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10 && olderGamesCount > 0) {
      const newRate = bucket.recent5Count / 5;
      const oldRate = bucket.olderCount / olderGamesCount;
      if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
      else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
      else trend = buildTrend('stable');
    }

    const candidate: CoachInsight = {
      detectorId: 'tactical_theme',
      patternKey: `theme:${theme}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تكرّر أخطاء «${themeAr}» في مبارياتك`,
      titleEn: `Recurring ${themeEn} Errors`,
      categoryBadgeAr: themeAr,
      categoryBadgeEn: themeEn,
      messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، تكرّرت أخطاء «${themeAr}» (${formatMistakesCount(bucket.count, 'ar')} من أصل ${totalAnnotatedSevere}، بنسبة ${shareRounded}%) في ${formatGamesCount(bucket.gameIds.size, 'ar')} بمتوسط خسارة ${formatOneDecimal(avgCpLoss)} cp${causalTailAr}.`,
      messageEn: `In your last ${recent.length} rated games, ${themeEn} accounted for ${bucket.count} of ${totalAnnotatedSevere} annotated severe errors (${shareRounded}%) across ${bucket.gameIds.size} games, averaging ${formatOneDecimal(avgCpLoss)} cp lost${causalTailEn}.`,
      prescriptionAr: THEME_PRESCRIPTIONS_AR[theme],
      prescriptionEn: THEME_PRESCRIPTIONS_EN[theme],
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: bucket.moveKeys,
      stats: [
        {
          labelAr: 'التكرار',
          labelEn: 'Occurrences',
          value: `${bucket.count}/${totalAnnotatedSevere}`,
        },
        {
          labelAr: 'النسبة',
          labelEn: 'Share',
          value: `${shareRounded}%`,
        },
        {
          labelAr: 'متوسط الخسارة',
          labelEn: 'Avg Loss',
          value: `${formatOneDecimal(avgCpLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_tactics_theme',
        theme,
        gameIds,
        labelAr: `تدرّب على ${themeAr}`,
        labelEn: `Practice ${themeEn}`,
      },
    };

    if (
      !bestInsight ||
      candidate.severityScore > bestInsight.severityScore ||
      (candidate.severityScore === bestInsight.severityScore &&
        candidate.patternKey.localeCompare(bestInsight.patternKey) < 0)
    ) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 6 — Tilt Pattern (Consecutive Same-Session Losses).
 * Detects accuracy collapse when requeuing within 30 minutes after 2+ straight losses.
 */
export function detectTiltPattern(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const chronological = [...recent].sort((a, b) => {
    const timeDiff = (a.createdAt || 0) - (b.createdAt || 0);
    if (timeDiff !== 0) return timeDiff;
    return String(a.gameId || '').localeCompare(String(b.gameId || ''));
  });

  const postStreakSet = new Set<string>();
  const postStreakGames: AnalyzedGame[] = [];
  const calmGames: AnalyzedGame[] = [];
  let sessionLossStreak = 0;

  for (let i = 0; i < chronological.length; i++) {
    const g = chronological[i];
    const prev = i > 0 ? chronological[i - 1] : null;
    const gapMs = prev ? (g.createdAt || 0) - (prev.createdAt || 0) : Infinity;
    const sameSession =
      i > 0 && Number.isFinite(gapMs) && gapMs >= 0 && gapMs <= TILT_SESSION_MAX_GAP_MS;

    if (!sameSession) {
      sessionLossStreak = 0;
    }

    if (sameSession && sessionLossStreak >= 2) {
      postStreakGames.push(g);
      postStreakSet.add(g.gameId);
    } else {
      calmGames.push(g);
    }

    sessionLossStreak = g.result === 'loss' ? sessionLossStreak + 1 : 0;
  }

  if (postStreakGames.length < 2 || calmGames.length < 4) return null;

  const tiltAvgAcc =
    postStreakGames.reduce((sum, g) => sum + g.userAccuracy, 0) / postStreakGames.length;
  const calmAvgAcc =
    calmGames.reduce((sum, g) => sum + g.userAccuracy, 0) / calmGames.length;
  const accDrop = calmAvgAcc - tiltAvgAcc;
  const tiltLossPct = computeLossPct(postStreakGames);

  const tiltAvgBlunders =
    postStreakGames.reduce((sum, g) => sum + getGameBlundersCount(g), 0) /
    postStreakGames.length;
  const calmAvgBlunders =
    calmGames.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / calmGames.length;

  const triggered =
    (accDrop >= 7 && tiltLossPct >= 50) ||
    (tiltLossPct >= 75 && postStreakGames.length >= 3 && accDrop >= 4) ||
    (tiltAvgBlunders - calmAvgBlunders >= 1.0 && accDrop >= 5);

  if (!triggered) return null;

  const severityScore = clampScore(
    48 + Math.max(0, accDrop) * 1.8 + Math.min(18, postStreakGames.length * 4),
    48,
    96
  );
  const gameIds = recent
    .filter((g) => postStreakSet.has(g.gameId))
    .map((g) => g.gameId);
  const lossRounded = Math.round(tiltLossPct);

  let trend: CoachInsightTrend | undefined;
  if (recent.length >= 10) {
    const newest5Ids = new Set(recent.slice(0, 5).map((g) => g.gameId));
    const recentCount = gameIds.filter((id) => newest5Ids.has(id)).length;
    if (recentCount === 0) trend = buildTrend('improving');
    else if (recentCount >= 2) trend = buildTrend('worsening');
    else trend = buildTrend('stable');
  }

  return {
    detectorId: 'tilt',
    patternKey: 'psych:tilt',
    severityScore,
    severity: severityScore >= 70 ? 'high' : 'medium',
    titleAr: 'هبوط التركيز بعد خسارتين متتاليتين (Tilt)',
    titleEn: 'Tilt Drop After Consecutive Losses',
    categoryBadgeAr: 'الانضباط النفسي',
    categoryBadgeEn: 'Tilt Control',
    messageAr: `عند اللعب المباشر بعد خسارتين متتاليتين (${formatGamesCount(postStreakGames.length, 'ar')})، انخفضت دقتك إلى ${formatOneDecimal(tiltAvgAcc)}% مقارنةً بـ ${formatOneDecimal(calmAvgAcc)}% في الجلسات الهادئة، مع خسارة ${lossRounded}% منها.`,
    messageEn: `When queuing again within 30 min after 2+ straight losses (${postStreakGames.length} games), your accuracy dropped to ${formatOneDecimal(tiltAvgAcc)}% vs ${formatOneDecimal(calmAvgAcc)}% in calm play, losing ${lossRounded}%.`,
    prescriptionAr:
      'بعد خسارتين متتاليتين، توقّف لـ 15 دقيقة أو انتقل للتمارين قبل بدء مباراة مصنفة جديدة.',
    prescriptionEn:
      'Apply a stop-loss rule: after 2 straight losses, take a 15-minute break or switch to puzzles before queuing another rated game.',
    ...(trend ? { trend } : {}),
    stats: [
      {
        labelAr: 'مباريات بعد خسارتين',
        labelEn: 'Post-Streak',
        value: String(postStreakGames.length),
      },
      {
        labelAr: 'هبوط الدقة',
        labelEn: 'Acc Drop',
        value: `-${formatOneDecimal(Math.max(0, accDrop))}%`,
      },
      {
        labelAr: 'معدل الخسارة',
        labelEn: 'Loss Rate',
        value: `${lossRounded}%`,
      },
    ],
    evidenceGameIds: gameIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'مباريات مصنفة بعد خسارتين متتاليتين',
      drawerTitleEn: 'Rated Games Queued After 2+ Straight Losses',
      gameIds,
      labelAr: 'مراجعة مباريات الـ Tilt',
      labelEn: 'Review Tilt Games',
    },
  };
}

/**
 * Detector 7 — Positive Progress / Clean Form.
 * Highlights clear accuracy jumps (ranked below weaknesses in carousel) or steady clean
 * form when no weakness triggers. Flat average play stays silent (`null`).
 */
export function detectPositiveProgress(
  ratedGames: readonly AnalyzedGame[],
  hasWeaknesses: boolean
): CoachInsight | null {
  if (ratedGames.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const meanAcc = (list: readonly AnalyzedGame[]) =>
    list.length > 0
      ? list.reduce((sum, g) => sum + g.userAccuracy, 0) / list.length
      : 0;
  const meanBlunders = (list: readonly AnalyzedGame[]) =>
    list.length > 0
      ? list.reduce((sum, g) => sum + getGameBlundersCount(g), 0) / list.length
      : 0;

  if (ratedGames.length >= 10) {
    const newest5 = ratedGames.slice(0, 5);
    const prev = ratedGames.slice(5, 15);
    const newestAcc = meanAcc(newest5);
    const prevAcc = meanAcc(prev);
    const accGain = newestAcc - prevAcc;
    const newestBlunders = meanBlunders(newest5);
    const prevBlunders = meanBlunders(prev);

    const jumped =
      (accGain >= 4.0 && newestAcc >= 75) ||
      (prevBlunders >= 1.2 && newestBlunders <= prevBlunders * 0.5 && accGain >= 2.0);

    if (jumped) {
      const gainStr = `+${formatOneDecimal(accGain)}%`;
      const gameIds = newest5.map((g) => g.gameId);
      return {
        detectorId: 'positive',
        patternKey: 'positive:accuracy_gain',
        severityScore: clampScore(30 + accGain, 30, 38),
        severity: 'positive',
        titleAr: 'قفزة واضحة في دقة لعبك',
        titleEn: 'Clear Jump in Your Accuracy',
        categoryBadgeAr: 'تقدّم إيجابي',
        categoryBadgeEn: 'Progress',
        messageAr: `ارتفعت دقتك في آخر ${formatGamesCount(newest5.length, 'ar')} مصنفة إلى ${formatOneDecimal(newestAcc)}% (${gainStr} مقارنةً بالمباريات السابقة) بمتوسط ${formatOneDecimal(newestBlunders)} خطأ فادح لكل مباراة.`,
        messageEn: `Your accuracy over the last ${newest5.length} rated games climbed to ${formatOneDecimal(newestAcc)}% (${gainStr} vs prior games), averaging ${formatOneDecimal(newestBlunders)} blunders per game.`,
        prescriptionAr:
          'حافظ على نفس وتيرة اللعب ومراجعة النقلات المرشّحة قبل التنفيذ.',
        prescriptionEn:
          'Keep the same pacing and candidate-move discipline in your next session.',
        trend: buildTrend('improving', gainStr, gainStr),
        stats: [
          {
            labelAr: 'الدقة الحالية',
            labelEn: 'Recent Acc',
            value: `${formatOneDecimal(newestAcc)}%`,
          },
          {
            labelAr: 'التحسّن',
            labelEn: 'Gain',
            value: gainStr,
          },
          {
            labelAr: 'الأخطاء الفادحة',
            labelEn: 'Blunders/G',
            value: formatOneDecimal(newestBlunders),
          },
        ],
        evidenceGameIds: gameIds,
        action: {
          kind: 'open_games_drawer',
          drawerTitleAr: 'أحدث 5 مباريات مصنفة (تحسّن الدقة)',
          drawerTitleEn: 'Latest 5 Rated Games (Accuracy Gain)',
          gameIds,
          labelAr: 'عرض أحدث المباريات',
          labelEn: 'View Recent Games',
        },
      };
    }
  }

  if (!hasWeaknesses) {
    const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
    const avgAcc = meanAcc(recent);
    const scorePct = computeAvgScorePct(recent);
    const avgBlunders = meanBlunders(recent);

    if (avgAcc >= 80 && scorePct >= 60 && avgBlunders <= 0.6) {
      let trend: CoachInsightTrend;
      if (recent.length >= 10) {
        const diff = meanAcc(recent.slice(0, 5)) - meanAcc(recent.slice(5));
        if (diff >= 1.5) {
          const detail = `+${formatOneDecimal(diff)}%`;
          trend = buildTrend('improving', detail, detail);
        } else {
          trend = buildTrend('stable', undefined, undefined, true);
        }
      } else {
        trend = buildTrend('stable', undefined, undefined, true);
      }

      return {
        detectorId: 'positive',
        patternKey: 'positive:clean_form',
        severityScore: 28,
        severity: 'positive',
        titleAr: 'أداء متّزن ونظيف مؤخراً',
        titleEn: 'Clean, Consistent Form Recently',
        categoryBadgeAr: 'نقطة قوة',
        categoryBadgeEn: 'Strength',
        messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، حافظت على دقة ${formatOneDecimal(avgAcc)}% ومعدل نقاط ${Math.round(scorePct)}% بمتوسط ${formatOneDecimal(avgBlunders)} خطأ فادح فقط دون أي ثغرة متكررة.`,
        messageEn: `Across your last ${recent.length} rated games, you held ${formatOneDecimal(avgAcc)}% accuracy and a ${Math.round(scorePct)}% score with just ${formatOneDecimal(avgBlunders)} blunders per game and no recurring weakness.`,
        prescriptionAr:
          'استثمر هذا الثبات في توسيع ذخيرتك بافتتاحية جديدة أو رفع مستوى صعوبة التمارين.',
        prescriptionEn:
          'Use this steady form to add a new opening line or step up puzzle difficulty.',
        trend,
        stats: [
          {
            labelAr: 'متوسط الدقة',
            labelEn: 'Avg Acc',
            value: `${formatOneDecimal(avgAcc)}%`,
          },
          {
            labelAr: 'معدل النقاط',
            labelEn: 'Score',
            value: `${Math.round(scorePct)}%`,
          },
          {
            labelAr: 'الأخطاء الفادحة',
            labelEn: 'Blunders/G',
            value: formatOneDecimal(avgBlunders),
          },
        ],
        evidenceGameIds: recent.map((g) => g.gameId),
        action: {
          kind: 'open_openings_trainer',
          gameIds: recent.map((g) => g.gameId),
          labelAr: 'تطوير ذخيرة الافتتاحيات',
          labelEn: 'Expand Opening Repertoire',
        },
      };
    }
  }

  return null;
}

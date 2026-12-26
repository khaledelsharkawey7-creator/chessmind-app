import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnalyzedGame,
  AnalyzedMove,
  GamePhase,
  GameResult,
  MistakeAnnotation,
  MoveClassification,
  PlayerColor,
  TacticalSubTheme,
} from '../types/chess';
import {
  acknowledgeCoachMemoryPraise,
  classifyMoveBlindspots,
  clearSnoozedCoachInsights,
  COACH_INSIGHTS_COOLDOWN_STORAGE_KEY,
  COACH_INSIGHTS_HIDDEN_STORAGE_KEY,
  COACH_INSIGHTS_SNOOZE_STORAGE_KEY,
  CoachInsight,
  CoachStorageLike,
  computeMeanEarlyPlayerCp,
  computeMinBestOpeningSampleGames,
  computeOpeningStrengthScore,
  deduplicateOverlappingWeaknesses,
  detectAccuracyTacticsStrength,
  detectBestOpeningStrength,
  detectBoardBlindspot,
  detectCalmThinkingStrength,
  detectClockDecisionPattern,
  detectMissedWinConversion,
  detectOpeningWeakness,
  detectPhaseOrConversionStrength,
  detectPhaseWeakness,
  detectPositiveProgress,
  detectTacticalThemeWeakness,
  detectTiltPattern,
  evaluateCoachInsights,
  evaluateCoachStrengths,
  filterAnalyzedRatedGames,
  getSnoozeRemainingGames,
  hasLegacyDismissedInsights,
  isDubiousOpponentOpening,
  isPatternSnoozed,
  LEGACY_READINESS_DISMISS_STORAGE_KEY,
  loadCoachInsightSnoozeStore,
  loadCoachInsightsHidden,
  loadCoachMemoryStore,
  MAX_ACTIVE_COACH_MEMORY_PATTERNS,
  saveCoachInsightsHidden,
  SNOOZE_RATED_GAMES_DURATION,
  snoozeCoachInsight,
  snoozeCoachInsightPattern,
  syncCoachMemoryStore,
} from './coachInsightsEngine';
import { isolateRtlLtrTokens } from './i18nHelpers';
import { computeComprehensiveAnalytics } from './analyticsEngine';
import { filterOpeningFamilies } from './phase2Helpers';
import { normalizeToPlayerCp } from './lilaFormulas';

const BASE_NOW_MS = new Date(2026, 11, 22, 18, 0, 0).getTime();

function createMockStorage(): CoachStorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

function makeMove(
  overrides: Partial<AnalyzedMove> & {
    ply?: number;
    phase?: GamePhase;
    classification?: MoveClassification;
  } = {}
): AnalyzedMove {
  const ply = overrides.ply ?? 1;
  return {
    ply,
    moveNumber: overrides.moveNumber ?? Math.ceil(ply / 2),
    color: overrides.color ?? 'white',
    isUserMove: overrides.isUserMove ?? true,
    san: overrides.san ?? 'Nf3',
    uci: overrides.uci ?? 'g1f3',
    fenBefore: overrides.fenBefore ?? '',
    fenAfter: overrides.fenAfter ?? '',
    cpBefore: overrides.cpBefore ?? 20,
    cpAfter: overrides.cpAfter ?? 15,
    mateBefore: overrides.mateBefore ?? null,
    mateAfter: overrides.mateAfter ?? null,
    cpLoss: overrides.cpLoss ?? (overrides.classification === 'Blunder' ? 300 : overrides.classification === 'Mistake' ? 140 : 12),
    winBefore: overrides.winBefore ?? 52,
    winAfter: overrides.winAfter ?? 50,
    winLoss: overrides.winLoss ?? 2,
    accuracy: overrides.accuracy ?? (overrides.classification === 'Blunder' ? 18 : overrides.classification === 'Mistake' ? 50 : 92),
    classification: overrides.classification ?? 'Good',
    evalSource: 'Stockfish WASM',
    clockSeconds: overrides.clockSeconds !== undefined ? overrides.clockSeconds : 300,
    timeSpentSeconds: overrides.timeSpentSeconds !== undefined ? overrides.timeSpentSeconds : 8,
    phase: overrides.phase ?? 'middlegame',
    pieceInvolved: overrides.pieceInvolved ?? 'n',
    moveKind: overrides.moveKind ?? 'quiet',
    isForced: false,
    isTheory: overrides.isTheory ?? false,
    ...(overrides.bestMoveUci !== undefined ? { bestMoveUci: overrides.bestMoveUci } : {}),
    ...(overrides.bestMoveSan !== undefined ? { bestMoveSan: overrides.bestMoveSan } : {}),
    ...(overrides.opponentBestResponseUci !== undefined
      ? { opponentBestResponseUci: overrides.opponentBestResponseUci }
      : {}),
    ...(overrides.secondBestWinPct !== undefined
      ? { secondBestWinPct: overrides.secondBestWinPct }
      : {}),
    ...(overrides.secondBestCp !== undefined
      ? { secondBestCp: overrides.secondBestCp }
      : {}),
    ...(overrides.mistakeAnnotation ? { mistakeAnnotation: overrides.mistakeAnnotation } : {}),
  };
}

function makeAnnotation(subTheme: TacticalSubTheme): MistakeAnnotation {
  return {
    category: 'blundered_tactic',
    categoryLabelAr: 'تكتيك وقعتُ فيه',
    categoryLabelEn: 'Allowed Tactic',
    subTheme,
    subThemeLabelAr: subTheme,
    subThemeLabelEn: subTheme,
    positionStateBefore: 'equal',
    positionStateLabelAr: 'متكافئ',
    positionStateLabelEn: 'Equal',
    isTimeTrouble: false,
    isFastError: false,
    timeRemainingSec: 300,
    timeSpentSec: 12,
    pieceInvolved: 'n',
    pieceLabelAr: 'حصان',
    pieceLabelEn: 'Knight',
    moveKind: 'quiet',
    moveKindLabelAr: 'نقلة هادئة',
    moveKindLabelEn: 'Quiet Move',
    explanationAr: 'شرح تجريبي',
    explanationEn: 'Sample annotation',
    isHeuristic: true,
  };
}

function assertCleanInsightFields(insight: CoachInsight): void {
  assert.ok(insight.prescriptionAr.trim().length > 0, `missing prescriptionAr on ${insight.patternKey}`);
  assert.ok(insight.prescriptionEn.trim().length > 0, `missing prescriptionEn on ${insight.patternKey}`);
  const arabicRe = /[\u0600-\u06FF]/;
  assert.ok(!arabicRe.test(insight.titleEn), `Arabic found in titleEn: ${insight.titleEn}`);
  assert.ok(!arabicRe.test(insight.messageEn), `Arabic found in messageEn: ${insight.messageEn}`);
  assert.ok(!arabicRe.test(insight.prescriptionEn), `Arabic found in prescriptionEn: ${insight.prescriptionEn}`);
  assert.ok(!arabicRe.test(insight.categoryBadgeEn), `Arabic found in categoryBadgeEn: ${insight.categoryBadgeEn}`);
  assert.ok(!arabicRe.test(insight.action.labelEn), `Arabic found in action.labelEn: ${insight.action.labelEn}`);
  if (insight.trend) {
    assert.ok(!arabicRe.test(insight.trend.labelEn), `Arabic found in trend.labelEn: ${insight.trend.labelEn}`);
    if (insight.trend.detailEn) {
      assert.ok(!arabicRe.test(insight.trend.detailEn), `Arabic found in trend.detailEn: ${insight.trend.detailEn}`);
    }
  }
  if (insight.spotlight) {
    assert.ok(!arabicRe.test(insight.spotlight.summaryEn), `Arabic found in spotlight.summaryEn: ${insight.spotlight.summaryEn}`);
  }
  if (insight.memoryFollowUp) {
    assert.ok(!arabicRe.test(insight.memoryFollowUp.noteEn), `Arabic found in memoryFollowUp.noteEn: ${insight.memoryFollowUp.noteEn}`);
  }
  if (insight.scopeBadgeEn) {
    assert.ok(!arabicRe.test(insight.scopeBadgeEn), `Arabic found in scopeBadgeEn: ${insight.scopeBadgeEn}`);
  }
}

function makeGame(
  index: number,
  overrides: Partial<AnalyzedGame> & { daysAgo?: number } = {}
): AnalyzedGame {
  const daysAgo = overrides.daysAgo ?? index * 0.2;
  const createdAt = overrides.createdAt ?? BASE_NOW_MS - daysAgo * 86_400_000;
  return {
    gameId: overrides.gameId ?? `g-${index}`,
    platform: overrides.platform ?? 'lichess',
    timeClass: overrides.timeClass ?? 'rapid',
    speed: overrides.speed ?? 'rapid',
    rated: 'rated' in overrides ? overrides.rated : true,
    username: 'Hero',
    userColor: (overrides.userColor ?? 'white') as PlayerColor,
    opponentName: `Opp${index}`,
    userRating: 1650,
    opponentRating: 1640,
    result: (overrides.result ?? 'win') as GameResult,
    termination: 'resign',
    createdAt,
    eco: overrides.eco ?? 'C50',
    openingName: overrides.openingName ?? `Neutral Opening ${index % 4}`,
    initialClockSeconds: overrides.initialClockSeconds ?? 600,
    incrementSeconds: overrides.incrementSeconds ?? 0,
    pgn: overrides.pgn ?? '',
    hasLichessEvals: true,
    evalSource: 'Stockfish WASM',
    userAccuracy: overrides.userAccuracy ?? 84,
    opponentAccuracy: 78,
    userAcpl: overrides.userAcpl ?? 26,
    opponentAcpl: 42,
    openingAccuracy15: overrides.openingAccuracy15 ?? 88,
    firstOutOfBookMove: 6,
    reachedPlus2: overrides.reachedPlus2 ?? false,
    convertedPlus2: overrides.convertedPlus2 ?? false,
    hadEndgame: overrides.hadEndgame ?? false,
    lostEndgame: overrides.lostEndgame ?? false,
    inaccuracies: overrides.inaccuracies ?? 0,
    mistakes: overrides.mistakes ?? 0,
    blunders: overrides.blunders ?? 0,
    moves:
      overrides.moves ?? [
        makeMove({ ply: 1, moveNumber: 1, phase: 'opening', cpLoss: 10, accuracy: 92 }),
        makeMove({ ply: 25, moveNumber: 13, phase: 'middlegame', cpLoss: 15, accuracy: 89 }),
        makeMove({ ply: 51, moveNumber: 26, phase: 'endgame', cpLoss: 12, accuracy: 91 }),
      ],
  };
}

function makeHealthyRatedGames(count: number, startIndex: number = 0): AnalyzedGame[] {
  return Array.from({ length: count }, (_, i) =>
    makeGame(startIndex + i, {
      rated: true,
      result: i % 3 === 0 ? 'draw' : 'win',
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: [
        'Italian Game: Giuoco Piano',
        'Queens Gambit Declined',
        'Kings Indian Defense',
        'English Opening',
      ][i % 4],
      userColor: i % 2 === 0 ? 'white' : 'black',
      userAccuracy: 85,
      userAcpl: 22,
      openingAccuracy15: 90,
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, accuracy: 92, clockSeconds: 580, timeSpentSeconds: 6 }),
        makeMove({ ply: 27, moveNumber: 14, phase: 'middlegame', cpLoss: 14, accuracy: 89, clockSeconds: 420, timeSpentSeconds: 12 }),
        makeMove({ ply: 53, moveNumber: 27, phase: 'endgame', cpLoss: 12, accuracy: 91, clockSeconds: 260, timeSpentSeconds: 14 }),
      ],
    })
  );
}

function makeFlatNeutralRatedGames(count: number, startIndex: number = 0): AnalyzedGame[] {
  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  return Array.from({ length: count }, (_, i) => {
    const blunderPhase = phases[i % 3];
    return makeGame(startIndex + i, {
      daysAgo: i * 1.0,
      rated: true,
      result: i % 2 === 0 ? 'win' : 'loss',
      eco: ['C50', 'D30', 'E60', 'A20', 'B10', 'C00'][i % 6],
      openingName: [
        'Italian Game: Giuoco Piano',
        'Queens Gambit Declined',
        'Kings Indian Defense',
        'English Opening',
        'Caro-Kann Defense',
        'French Defense',
      ][i % 6],
      userColor: i % 2 === 0 ? 'white' : 'black',
      userAccuracy: 73,
      userAcpl: 42,
      openingAccuracy15: 76,
      blunders: 1,
      moves: [
        makeMove({
          ply: 3,
          moveNumber: 2,
          phase: 'opening',
          cpLoss: blunderPhase === 'opening' ? 240 : 28,
          accuracy: blunderPhase === 'opening' ? 30 : 80,
          classification: blunderPhase === 'opening' ? 'Blunder' : 'Good',
          clockSeconds: 200,
          timeSpentSeconds: 18,
        }),
        makeMove({
          ply: 27,
          moveNumber: 14,
          phase: 'middlegame',
          cpLoss: blunderPhase === 'middlegame' ? 240 : 28,
          accuracy: blunderPhase === 'middlegame' ? 30 : 80,
          classification: blunderPhase === 'middlegame' ? 'Blunder' : 'Good',
          clockSeconds: 200,
          timeSpentSeconds: 18,
        }),
        makeMove({
          ply: 53,
          moveNumber: 27,
          phase: 'endgame',
          cpLoss: blunderPhase === 'endgame' ? 240 : 28,
          accuracy: blunderPhase === 'endgame' ? 30 : 80,
          classification: blunderPhase === 'endgame' ? 'Blunder' : 'Good',
          clockSeconds: 200,
          timeSpentSeconds: 18,
        }),
      ],
    });
  });
}

test('Strictly excludes unrated (false) and untagged (undefined) games from all calculations and triggers', () => {
  const healthyRated = makeHealthyRatedGames(10, 0);

  // Add severe unrated games across opening losses, endgame blunders, rushing, and missed wins
  const terribleUnrated = Array.from({ length: 12 }, (_, i) =>
    makeGame(100 + i, {
      rated: i % 2 === 0 ? false : undefined,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 42,
      userAcpl: 135,
      openingAccuracy15: 48,
      moves: [
        makeMove({ ply: 2, moveNumber: 1, phase: 'opening', cpBefore: 420, cpAfter: 20, cpLoss: 120, accuracy: 45, classification: 'Mistake', clockSeconds: 590, timeSpentSeconds: 2 }),
        makeMove({ ply: 50, moveNumber: 25, phase: 'endgame', cpBefore: 350, cpAfter: -400, cpLoss: 450, accuracy: 10, classification: 'Blunder', clockSeconds: 520, timeSpentSeconds: 2 }),
      ],
    })
  );

  const filtered = filterAnalyzedRatedGames([...healthyRated, ...terribleUnrated]);
  assert.equal(filtered.length, 10);
  assert.ok(filtered.every((g) => g.rated === true));

  const evaluation = evaluateCoachInsights([...healthyRated, ...terribleUnrated], {
    nowMs: BASE_NOW_MS,
  });
  assert.equal(evaluation.ratedGamesCount, 10);
  // Zero weakness candidates triggered from terrible unrated games; only positive clean_form from rated games
  const weaknesses = evaluation.allCandidates.filter((c) => c.severity !== 'positive');
  assert.equal(weaknesses.length, 0);
  assert.equal(evaluation.activeInsight?.patternKey, 'positive:clean_form');
  if (evaluation.activeInsight) {
    assertCleanInsightFields(evaluation.activeInsight);
  }
});

test('Returns null (silent by default) when fewer than 8 rated games exist or rated play is flat with no clear pattern', () => {
  const sevenTerribleRated = Array.from({ length: 7 }, (_, i) =>
    makeGame(i, {
      rated: true,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      moves: [
        makeMove({ ply: 6, cpBefore: 450, cpAfter: -300, cpLoss: 400, classification: 'Blunder', clockSeconds: 560, timeSpentSeconds: 2 }),
      ],
    })
  );

  const underSampleEval = evaluateCoachInsights(sevenTerribleRated, { nowMs: BASE_NOW_MS });
  assert.equal(underSampleEval.activeInsight, null);
  assert.equal(underSampleEval.allCandidates.length, 0);

  const flatEval = evaluateCoachInsights(makeFlatNeutralRatedGames(14), { nowMs: BASE_NOW_MS });
  assert.equal(flatEval.allCandidates.length, 0);
  assert.equal(flatEval.activeInsight, null);
});

test('Detector 1 (Opening & Variation) triggers only at >= 4 rated games with baseline-relative drop and exact ECO/name/color', () => {
  const baseline = makeHealthyRatedGames(8, 0);

  // Only 3 games in weak variation -> MUST NOT trigger
  const onlyThreeWeak = Array.from({ length: 3 }, (_, i) =>
    makeGame(50 + i, {
      rated: true,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 60,
      openingAccuracy15: 62,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, phase: 'opening', cpLoss: 85, accuracy: 62 }),
        makeMove({ ply: 8, moveNumber: 4, phase: 'opening', cpLoss: 90, accuracy: 60 }),
      ],
    })
  );
  assert.equal(detectOpeningWeakness([...baseline, ...onlyThreeWeak]), null);

  // 4 games in weak variation -> MUST trigger with exact opening, ECO, color, and real stats
  const fourWeak = [
    ...onlyThreeWeak,
    makeGame(53, {
      rated: true,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 58,
      openingAccuracy15: 60,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, phase: 'opening', cpLoss: 95, accuracy: 58 }),
        makeMove({ ply: 8, moveNumber: 4, phase: 'opening', cpLoss: 88, accuracy: 62 }),
      ],
    }),
  ];
  const insight = detectOpeningWeakness(filterAnalyzedRatedGames([...baseline, ...fourWeak]));
  assert.ok(insight);
  assert.equal(insight.detectorId, 'opening');
  assert.equal(insight.patternKey, 'opening:B23:black');
  assert.ok(insight.messageAr.includes('B23'));
  assert.ok(insight.messageAr.includes('Sicilian Defense: Closed'));
  assert.ok(insight.messageAr.includes('بالأسود'));
  assert.ok(insight.messageAr.includes('100%'));
  assert.ok(insight.messageEn.includes('B23'));
  assert.ok(insight.messageEn.includes('as Black'));
  assert.ok(!/[\u0600-\u06FF]/.test(insight.messageEn));
  assert.equal(insight.action.kind, 'open_opening');
  if (insight.action.kind === 'open_opening') {
    assert.equal(insight.action.eco, 'B23');
    assert.equal(insight.action.color, 'black');
  }
});

test('Detector 2 (Game Phase Weakness) triggers for disproportionate endgame blunders and ACPL', () => {
  const games = Array.from({ length: 10 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: i < 5 ? 'loss' : 'win',
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: ['Italian Game', 'Queens Gambit', 'Kings Indian', 'English'][i % 4],
      userColor: i % 2 === 0 ? 'white' : 'black',
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, classification: 'Good' }),
        makeMove({ ply: 5, moveNumber: 3, phase: 'opening', cpLoss: 12, classification: 'Good' }),
        makeMove({ ply: 23, moveNumber: 12, phase: 'middlegame', cpLoss: 15, classification: 'Good' }),
        makeMove({ ply: 25, moveNumber: 13, phase: 'middlegame', cpLoss: 18, classification: 'Good' }),
        makeMove({
          ply: 51,
          moveNumber: 26,
          phase: 'endgame',
          cpLoss: i < 6 ? 280 : 15,
          classification: i < 6 ? 'Blunder' : 'Good',
        }),
        makeMove({
          ply: 53,
          moveNumber: 27,
          phase: 'endgame',
          cpLoss: i < 4 ? 140 : 12,
          classification: i < 4 ? 'Mistake' : 'Good',
        }),
      ],
    })
  );

  const insight = detectPhaseWeakness(filterAnalyzedRatedGames(games));
  assert.ok(insight);
  assert.equal(insight.detectorId, 'phase');
  assert.equal(insight.patternKey, 'phase:endgame');
  assert.ok(insight.messageAr.includes('النهايات'));
  assert.ok(insight.messageAr.includes('100%'));
  assert.ok(insight.messageEn.includes('Endgame'));
  assert.ok(!/[\u0600-\u06FF]/.test(insight.messageEn));
  assert.equal(insight.action.kind, 'open_tactics_phase');
  if (insight.action.kind === 'open_tactics_phase') {
    assert.equal(insight.action.phase, 'endgame');
  }
});

test('Detector 3 distinguishes Hasty Rushing (time:rush) from Unhurried Calculation (time:calculation) and stays silent when balanced', () => {
  // 3A. Repeated quick blunders with >50% clock remaining -> time:rush
  const hastyGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(i, {
      rated: true,
      initialClockSeconds: 600,
      moves: [
        makeMove({ ply: 5, phase: 'opening', clockSeconds: 560, timeSpentSeconds: 10, classification: 'Good' }),
        makeMove({
          ply: 21,
          phase: 'middlegame',
          clockSeconds: 480,
          timeSpentSeconds: 3,
          classification: i < 5 ? 'Blunder' : 'Good',
          cpLoss: i < 5 ? 320 : 10,
        }),
      ],
    })
  );
  const rushInsight = detectClockDecisionPattern(filterAnalyzedRatedGames(hastyGames));
  assert.ok(rushInsight);
  assert.equal(rushInsight.patternKey, 'time:rush');
  assert.ok(rushInsight.messageAr.includes('5'));
  assert.ok(!/[\u0600-\u06FF]/.test(rushInsight.messageEn));
  assert.equal(rushInsight.action.kind, 'open_games_drawer');

  // 3B. Repeated blunders AFTER spending substantial time (even with >50% clock still remaining!) -> time:calculation
  const unhurriedGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(20 + i, {
      rated: true,
      initialClockSeconds: 600,
      moves: [
        makeMove({ ply: 5, phase: 'opening', clockSeconds: 580, timeSpentSeconds: 10, classification: 'Good' }),
        makeMove({ ply: 17, phase: 'middlegame', clockSeconds: 540, timeSpentSeconds: 12, classification: 'Good' }),
        makeMove({
          ply: 25,
          phase: 'middlegame',
          clockSeconds: 450, // still >50% remaining, but spent 70s!
          timeSpentSeconds: 70,
          classification: i < 5 ? 'Blunder' : 'Good',
          cpLoss: i < 5 ? 330 : 12,
        }),
      ],
    })
  );
  const calcInsight = detectClockDecisionPattern(filterAnalyzedRatedGames(unhurriedGames));
  assert.ok(calcInsight);
  assert.equal(calcInsight.patternKey, 'time:calculation');
  assert.ok(calcInsight.messageAr.includes('70'));
  assert.ok(calcInsight.messageEn.includes('70s'));
  assert.ok(!/[\u0600-\u06FF]/.test(calcInsight.messageEn));
  assert.equal(calcInsight.action.kind, 'open_tactics_phase');

  // 3C. Mixed / balanced blunders (2 hasty + 2 unhurried) -> silent (no rushing spam)
  const mixedGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(40 + i, {
      rated: true,
      initialClockSeconds: 600,
      moves: [
        makeMove({
          ply: 21,
          phase: 'middlegame',
          clockSeconds: 470,
          timeSpentSeconds: i < 2 ? 3 : i < 4 ? 75 : 12,
          classification: i < 4 ? 'Blunder' : 'Good',
        }),
      ],
    })
  );
  assert.equal(detectClockDecisionPattern(filterAnalyzedRatedGames(mixedGames)), null);
});

test('Detector 4 (Missed Wins / Conversion) triggers on >= 2 unconverted +3.0+ rated games', () => {
  // Healthy conversions -> silent
  const convertedGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: i === 0 ? 'draw' : 'win', // only 1 missed win
      moves: [makeMove({ ply: 30, cpBefore: 420, cpAfter: 450 })],
    })
  );
  assert.equal(detectMissedWinConversion(filterAnalyzedRatedGames(convertedGames)), null);

  // 3 unconverted +3.0+ games in last 8 rated -> triggers
  const missedGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(10 + i, {
      rated: true,
      result: i === 0 ? 'loss' : i < 3 ? 'draw' : 'win',
      moves: [
        makeMove({
          ply: 30,
          cpBefore: i < 3 ? 520 : 120,
          cpAfter: i < 3 ? -200 : 140,
        }),
      ],
    })
  );
  const insight = detectMissedWinConversion(filterAnalyzedRatedGames(missedGames));
  assert.ok(insight);
  assert.equal(insight.detectorId, 'conversion');
  assert.equal(insight.patternKey, 'conversion:missed_wins');
  assert.ok(insight.messageAr.includes('+5.2'));
  assert.ok(insight.messageEn.includes('3 games'));
  assert.ok(!/[\u0600-\u06FF]/.test(insight.messageEn));
  assert.equal(insight.evidenceGameIds.length, 3);
  assert.equal(insight.action.kind, 'open_games_drawer');
});

test('Single best insight ranking never auto-hides and supports persistent manual Show/Hide toggle + legacy migration', () => {
  // Construct 12 rated games triggering BOTH Missed Wins (conversion:missed_wins) AND Phase Weakness (phase:endgame)
  const games = Array.from({ length: 12 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: i < 4 ? 'loss' : 'win',
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: ['Italian', 'QGD', 'KID', 'English'][i % 4],
      userColor: i % 2 === 0 ? 'white' : 'black',
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, cpBefore: 10, cpAfter: 10 }),
        makeMove({ ply: 23, moveNumber: 12, phase: 'middlegame', cpLoss: 15, cpBefore: i < 4 ? 500 : 40, cpAfter: i < 4 ? 510 : 50 }),
        makeMove({
          ply: 51,
          moveNumber: 26,
          phase: 'endgame',
          cpLoss: i < 6 ? 300 : 10,
          cpBefore: 100,
          cpAfter: -200,
          classification: i < 6 ? 'Blunder' : 'Good',
        }),
        makeMove({
          ply: 53,
          moveNumber: 27,
          phase: 'endgame',
          cpLoss: i < 5 ? 160 : 10,
          cpBefore: 50,
          cpAfter: -100,
          classification: i < 5 ? 'Mistake' : 'Good',
        }),
      ],
    })
  );

  // 1. Multiple candidates trigger -> returns the SINGLE highest-priority insight consistently
  const firstEval = evaluateCoachInsights(games, { nowMs: BASE_NOW_MS });
  assert.ok(firstEval.allCandidates.length >= 2);
  assert.ok(firstEval.activeInsight);
  assert.equal(firstEval.activeInsight.severityScore, firstEval.allCandidates[0].severityScore);
  // Repeated calls never auto-hide the insight
  for (let i = 0; i < 5; i++) {
    const repeatEval = evaluateCoachInsights(games, { nowMs: BASE_NOW_MS + i * 1000 });
    assert.equal(repeatEval.activeInsight?.patternKey, firstEval.activeInsight.patternKey);
  }

  // 2. Clean storage defaults to visible (not hidden) and persists manual Hide -> Show toggle
  const cleanStorage = createMockStorage();
  assert.equal(loadCoachInsightsHidden(cleanStorage), false);
  saveCoachInsightsHidden(cleanStorage, true);
  assert.equal(cleanStorage.getItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY), 'true');
  assert.equal(loadCoachInsightsHidden(cleanStorage), true);
  saveCoachInsightsHidden(cleanStorage, false);
  assert.equal(cleanStorage.getItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY), 'false');
  assert.equal(loadCoachInsightsHidden(cleanStorage), false);

  // 3. Legacy dismissed cooldown entry in localStorage starts collapsed (showing Show bar) and can be reopened
  const legacyDismissedStorage = createMockStorage();
  legacyDismissedStorage.setItem(
    COACH_INSIGHTS_COOLDOWN_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      entries: {
        'phase:endgame': {
          patternKey: 'phase:endgame',
          detectorId: 'phase',
          showCount: 2,
          lastShownAtMs: BASE_NOW_MS,
          lastShownRatedCount: 12,
          dismissedAtMs: BASE_NOW_MS,
          dismissedRatedCount: 12,
        },
      },
    })
  );
  assert.equal(hasLegacyDismissedInsights(legacyDismissedStorage), true);
  assert.equal(loadCoachInsightsHidden(legacyDismissedStorage), true);
  // Clicking "Show" saves explicit false and overrides legacy dismiss permanently
  saveCoachInsightsHidden(legacyDismissedStorage, false);
  assert.equal(loadCoachInsightsHidden(legacyDismissedStorage), false);

  // 4. Legacy readiness date key also migrates cleanly to collapsed bar until user clicks Show
  const legacyDateStorage = createMockStorage();
  legacyDateStorage.setItem(LEGACY_READINESS_DISMISS_STORAGE_KEY, '2026-12-23');
  assert.equal(hasLegacyDismissedInsights(legacyDateStorage), true);
  assert.equal(loadCoachInsightsHidden(legacyDateStorage), true);
  saveCoachInsightsHidden(legacyDateStorage, false);
  assert.equal(loadCoachInsightsHidden(legacyDateStorage), false);

  // 5. Legacy automatic read/acknowledge entries (no explicit dismiss) do NOT keep the card hidden
  const legacyAutoHiddenStorage = createMockStorage();
  legacyAutoHiddenStorage.setItem(
    COACH_INSIGHTS_COOLDOWN_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      entries: {
        'phase:endgame': {
          patternKey: 'phase:endgame',
          detectorId: 'phase',
          showCount: 5,
          lastShownAtMs: BASE_NOW_MS,
          lastShownRatedCount: 12,
          acknowledgedAtMs: BASE_NOW_MS,
          acknowledgedRatedCount: 12,
        },
      },
    })
  );
  assert.equal(hasLegacyDismissedInsights(legacyAutoHiddenStorage), false);
  assert.equal(loadCoachInsightsHidden(legacyAutoHiddenStorage), false);
});

test('Detector 5 (Tactical Theme) triggers on concrete recurring motifs, ignores none/piece_activity, and routes to open_tactics_theme', () => {
  // Generic piece_activity and none must NOT trigger
  const genericGames = Array.from({ length: 10 }, (_, i) =>
    makeGame(i, {
      rated: true,
      moves: [
        makeMove({
          ply: 21,
          phase: 'middlegame',
          cpLoss: 260,
          classification: 'Blunder',
          mistakeAnnotation: makeAnnotation(i % 5 === 0 ? 'none' : 'piece_activity'),
        }),
      ],
    })
  );
  assert.equal(detectTacticalThemeWeakness(filterAnalyzedRatedGames(genericGames)), null);

  // Repeated hanging_piece across 4 of 10 games (with 2 other motifs) -> MUST trigger
  const hangingGames = Array.from({ length: 10 }, (_, i) =>
    makeGame(20 + i, {
      rated: true,
      moves: [
        makeMove({
          ply: 19,
          phase: 'middlegame',
          cpLoss: i < 4 ? 320 : 180,
          classification: i < 4 ? 'Blunder' : i < 6 ? 'Mistake' : 'Good',
          mistakeAnnotation:
            i < 4
              ? makeAnnotation('hanging_piece')
              : i < 6
              ? makeAnnotation('fork')
              : undefined,
        }),
      ],
    })
  );
  const insight = detectTacticalThemeWeakness(filterAnalyzedRatedGames(hangingGames));
  assert.ok(insight);
  assert.equal(insight.detectorId, 'tactical_theme');
  assert.equal(insight.patternKey, 'theme:hanging_piece');
  assert.equal(insight.action.kind, 'open_tactics_theme');
  if (insight.action.kind === 'open_tactics_theme') {
    assert.equal(insight.action.theme, 'hanging_piece');
  }
  assert.equal(insight.evidenceGameIds.length, 4);
  assertCleanInsightFields(insight);
  // All 4 hanging_piece blunders happened in newest 5 games (indices 0..3) -> worsening trend
  assert.equal(insight.trend?.direction, 'worsening');
});

test('Detector 6 (Tilt Pattern) triggers on same-session requeue drop after 2+ losses and ignores spaced sessions or steady accuracy', () => {
  const MIN = 60_000;
  // Chronological session with 2 straight losses then 2 rapid low-acc losses (10 min apart)
  const buildTiltGames = (gapMinutes: number, tiltAcc: number): AnalyzedGame[] => {
    const start = BASE_NOW_MS - 6 * 3_600_000;
    const specs: Array<{ result: GameResult; acc: number; blunders: number; offsetMin: number }> = [
      { result: 'win', acc: 86, blunders: 0, offsetMin: 0 },
      { result: 'win', acc: 84, blunders: 0, offsetMin: gapMinutes },
      { result: 'loss', acc: 80, blunders: 1, offsetMin: gapMinutes * 2 },
      { result: 'loss', acc: 79, blunders: 1, offsetMin: gapMinutes * 3 },
      { result: 'loss', acc: tiltAcc, blunders: 3, offsetMin: gapMinutes * 4 }, // post-streak #1
      { result: 'loss', acc: tiltAcc - 2, blunders: 3, offsetMin: gapMinutes * 5 }, // post-streak #2
      { result: 'win', acc: 85, blunders: 0, offsetMin: gapMinutes * 6 + 180 }, // new calm session
      { result: 'draw', acc: 82, blunders: 0, offsetMin: gapMinutes * 7 + 180 },
    ];
    return specs.map((s, idx) =>
      makeGame(idx, {
        rated: true,
        result: s.result,
        userAccuracy: s.acc,
        blunders: s.blunders,
        createdAt: start + s.offsetMin * MIN,
        moves: [],
      })
    );
  };

  // 10 min gap + collapsed accuracy -> triggers tilt
  const tiltInsight = detectTiltPattern(filterAnalyzedRatedGames(buildTiltGames(10, 62)));
  assert.ok(tiltInsight);
  assert.equal(tiltInsight.detectorId, 'tilt');
  assert.equal(tiltInsight.patternKey, 'psych:tilt');
  assert.equal(tiltInsight.action.kind, 'open_games_drawer');
  assert.equal(tiltInsight.evidenceGameIds.length, 2);
  assertCleanInsightFields(tiltInsight);

  // 90 min gap (> 30 min session limit) -> silent
  assert.equal(detectTiltPattern(filterAnalyzedRatedGames(buildTiltGames(90, 62))), null);

  // 10 min gap but steady accuracy (no drop) -> silent
  assert.equal(detectTiltPattern(filterAnalyzedRatedGames(buildTiltGames(10, 81))), null);
});

test('Detector 7 (Positive Progress) surfaces accuracy gains below weaknesses, clean form when healthy, and null when flat', () => {
  // 7A. Accuracy jump: newest 5 games at 86% vs prior 7 at 76% -> +10% jump
  const jumpGames = Array.from({ length: 12 }, (_, i) =>
    makeGame(i, {
      rated: true,
      daysAgo: i * 1.0,
      result: i < 5 ? 'win' : 'loss',
      userAccuracy: i < 5 ? 86 : 76,
      blunders: i < 5 ? 0 : 2,
      moves: [],
    })
  );
  const jumpInsight = detectPositiveProgress(filterAnalyzedRatedGames(jumpGames), false);
  assert.ok(jumpInsight);
  assert.equal(jumpInsight.severity, 'positive');
  assert.equal(jumpInsight.patternKey, 'positive:accuracy_gain');
  assert.equal(jumpInsight.trend?.direction, 'improving');
  assert.ok(jumpInsight.trend?.detailEn?.includes('+10%'));
  assertCleanInsightFields(jumpInsight);

  // 7B. Clean form when no weaknesses exist
  const cleanInsight = detectPositiveProgress(filterAnalyzedRatedGames(makeHealthyRatedGames(10)), false);
  assert.ok(cleanInsight);
  assert.equal(cleanInsight.patternKey, 'positive:clean_form');
  assert.equal(cleanInsight.severity, 'positive');
  assertCleanInsightFields(cleanInsight);

  // 7C. When weaknesses exist, clean_form stays suppressed
  assert.equal(detectPositiveProgress(filterAnalyzedRatedGames(makeHealthyRatedGames(10)), true), null);

  // 7D. Flat neutral games stay silent
  assert.equal(detectPositiveProgress(filterAnalyzedRatedGames(makeFlatNeutralRatedGames(12)), false), null);

  // 7E. Accuracy gain ranks BELOW weaknesses in carousel evaluation
  const mixedWithWeakness = Array.from({ length: 12 }, (_, i) =>
    makeGame(50 + i, {
      rated: true,
      daysAgo: i * 1.0,
      result: i < 5 ? 'win' : 'loss',
      userAccuracy: i < 5 ? 87 : 75,
      blunders: i < 5 ? 0 : 2,
      moves: [
        makeMove({
          ply: 25,
          phase: 'middlegame',
          cpBefore: i < 4 ? 500 : 20,
          cpAfter: i < 4 ? -150 : 25,
          cpLoss: i < 5 ? 320 : 12,
          classification: i < 4 ? 'Blunder' : i === 4 ? 'Mistake' : 'Good',
          mistakeAnnotation:
            i < 4
              ? makeAnnotation('fork')
              : i === 4
              ? makeAnnotation('hanging_piece')
              : undefined,
        }),
      ],
    })
  );
  const evalMixed = evaluateCoachInsights(mixedWithWeakness);
  const posIdx = evalMixed.visibleCandidates.findIndex((c) => c.severity === 'positive');
  const weakIdx = evalMixed.visibleCandidates.findIndex((c) => c.severity !== 'positive');
  assert.ok(weakIdx >= 0 && posIdx > weakIdx, 'positive insight should rank after weaknesses');
  for (const c of evalMixed.allCandidates) {
    assertCleanInsightFields(c);
  }
});

test('Trend detection reports improving vs worsening on phase and opening weaknesses', () => {
  // Phase weakness (endgame): ALL severe errors in OLDER games (indices 5..11), clean in newest 5 -> improving
  const improvingPhaseGames = Array.from({ length: 12 }, (_, i) =>
    makeGame(i, {
      rated: true,
      daysAgo: i * 0.5,
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, classification: 'Good' }),
        makeMove({ ply: 5, moveNumber: 3, phase: 'opening', cpLoss: 12, classification: 'Good' }),
        makeMove({ ply: 23, moveNumber: 12, phase: 'middlegame', cpLoss: 12, classification: 'Good' }),
        makeMove({ ply: 25, moveNumber: 13, phase: 'middlegame', cpLoss: 12, classification: 'Good' }),
        makeMove({
          ply: 51,
          moveNumber: 26,
          phase: 'endgame',
          cpLoss: i >= 5 ? 290 : 12,
          classification: i >= 5 ? 'Blunder' : 'Good',
        }),
        makeMove({
          ply: 53,
          moveNumber: 27,
          phase: 'endgame',
          cpLoss: i >= 5 ? 160 : 10,
          classification: i >= 5 ? 'Mistake' : 'Good',
        }),
      ],
    })
  );
  const phaseImp = detectPhaseWeakness(filterAnalyzedRatedGames(improvingPhaseGames));
  assert.ok(phaseImp);
  assert.equal(phaseImp.trend?.direction, 'improving');
  assertCleanInsightFields(phaseImp);

  // Opening weakness with 6 games in weak line: newest 3 won/improved cleanly, older 3 lost badly -> improving
  const baseline = makeHealthyRatedGames(8, 100);
  const openingGroup = Array.from({ length: 6 }, (_, i) =>
    makeGame(i, {
      rated: true,
      daysAgo: i * 0.5,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: i < 2 ? 'win' : 'loss',
      userAccuracy: i < 2 ? 84 : 58,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, phase: 'opening', cpLoss: i < 3 ? 18 : 110, accuracy: i < 3 ? 88 : 54 }),
        makeMove({ ply: 8, moveNumber: 4, phase: 'opening', cpLoss: i < 3 ? 20 : 115, accuracy: i < 3 ? 86 : 52 }),
      ],
    })
  );
  const openingImp = detectOpeningWeakness(filterAnalyzedRatedGames([...baseline, ...openingGroup]));
  assert.ok(openingImp);
  assert.equal(openingImp.trend?.direction, 'improving');
  assertCleanInsightFields(openingImp);
});

test('Snooze lifecycle persists per-pattern, promotes next candidate, auto-expires after 5 rated games, and supports clear/restore', () => {
  const games12 = Array.from({ length: 12 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: i < 4 ? 'loss' : 'win',
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: ['Italian', 'QGD', 'KID', 'English'][i % 4],
      userColor: i % 2 === 0 ? 'white' : 'black',
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, cpBefore: 10, cpAfter: 10 }),
        makeMove({ ply: 23, moveNumber: 12, phase: 'middlegame', cpLoss: 15, cpBefore: i < 4 ? 500 : 40, cpAfter: i < 4 ? 510 : 50 }),
        makeMove({
          ply: 51,
          moveNumber: 26,
          phase: 'endgame',
          cpLoss: i < 6 ? 300 : 10,
          cpBefore: 100,
          cpAfter: -200,
          classification: i < 6 ? 'Blunder' : 'Good',
        }),
        makeMove({
          ply: 53,
          moveNumber: 27,
          phase: 'endgame',
          cpLoss: i < 5 ? 160 : 10,
          cpBefore: 50,
          cpAfter: -100,
          classification: i < 5 ? 'Mistake' : 'Good',
        }),
      ],
    })
  );

  const storage = createMockStorage();
  const baseEval = evaluateCoachInsights(games12);
  assert.ok(baseEval.visibleCandidates.length >= 2);
  const topKey = baseEval.visibleCandidates[0].patternKey;
  const secondKey = baseEval.visibleCandidates[1].patternKey;

  // Snooze top insight at 12 rated games
  const snoozeStore = snoozeCoachInsightPattern(storage, topKey, 12, BASE_NOW_MS);
  assert.ok(storage.getItem(COACH_INSIGHTS_SNOOZE_STORAGE_KEY));
  const reloaded = loadCoachInsightSnoozeStore(storage);
  assert.equal(isPatternSnoozed(reloaded, topKey, 12), true);
  assert.equal(getSnoozeRemainingGames(reloaded, topKey, 12), SNOOZE_RATED_GAMES_DURATION);
  assert.equal(isPatternSnoozed(reloaded, topKey, 16), true);
  assert.equal(getSnoozeRemainingGames(reloaded, topKey, 16), 1);
  assert.equal(isPatternSnoozed(reloaded, topKey, 17), false);
  assert.equal(getSnoozeRemainingGames(reloaded, topKey, 17), 0);

  // Active insight promotes to 2nd candidate while snoozed
  const snoozedEval = evaluateCoachInsights(games12, { snoozeStore });
  assert.equal(snoozedEval.activeInsight?.patternKey, secondKey);
  assert.equal(snoozedEval.snoozedCandidates.length, 1);
  assert.equal(snoozedEval.snoozedCandidates[0].patternKey, topKey);

  // Adding 5 more rated games (total 17) automatically expires the snooze
  const extra5 = makeFlatNeutralRatedGames(5, 200).map((g, idx) => ({
    ...g,
    createdAt: BASE_NOW_MS - (20 + idx) * 86_400_000,
  }));
  const expiredEval = evaluateCoachInsights([...games12, ...extra5], { snoozeStore });
  assert.equal(expiredEval.snoozedCandidates.length, 0);
  assert.ok(expiredEval.visibleCandidates.some((c) => c.patternKey === topKey));

  // Clear restores immediately even at 12 rated games
  const cleared = clearSnoozedCoachInsights(storage);
  const restoredEval = evaluateCoachInsights(games12, { snoozeStore: cleared });
  assert.equal(restoredEval.snoozedCandidates.length, 0);
  assert.equal(restoredEval.activeInsight?.patternKey, topKey);
});

test('Causal Opening Root-Cause & Spotlight: names exact repeated move only when normalized FEN matches across >= 2 games', () => {
  const baseline = makeHealthyRatedGames(8, 0);
  const identicalFen = 'r1bqkb1r/pp2pppp/2np1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 0 6';
  const differentFen = 'rnbqkb1r/pp3ppp/3p1n2/2p1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R b KQkq - 2 6';

  // 4 Sicilian games where Black played 6...h6? from the EXACT same normalized FEN in 3 games
  const repeatedSameFenGames = Array.from({ length: 4 }, (_, i) =>
    makeGame(50 + i, {
      rated: true,
      eco: 'B50',
      openingName: 'Sicilian Defense: Classical',
      userColor: 'black',
      opponentName: `Rival_${i}`,
      result: 'loss',
      userAccuracy: 58,
      moves: [
        makeMove({
          ply: 12,
          moveNumber: 6,
          color: 'black',
          phase: 'opening',
          san: 'h6',
          uci: 'h7h6',
          fenBefore: i < 3 ? identicalFen : differentFen,
          bestMoveUci: 'e7e6',
          bestMoveSan: 'e6',
          cpLoss: 135,
          classification: 'Mistake',
        }),
      ],
    })
  );

  const insight = detectOpeningWeakness(
    filterAnalyzedRatedGames([...baseline, ...repeatedSameFenGames])
  );
  assert.ok(insight);
  assert.equal(insight.repeatedOpeningMoveLabel, '6...h6');
  assert.ok(insight.messageAr.includes('6...h6'));
  assert.ok(insight.messageAr.includes('e6'));
  assert.ok(insight.messageEn.includes('6...h6'));
  assert.ok(insight.prescriptionEn.includes('e6'));
  assert.ok(insight.spotlight);
  assert.equal(insight.spotlight.ply, 12);
  assert.equal(insight.spotlight.playedSan, 'h6');
  assert.equal(insight.spotlight.bestSan, 'e6');
  assertCleanInsightFields(insight);

  // When 6...h6 was played from 4 DIFFERENT positions (no shared normalized FEN), do NOT falsely blame 6...h6 as a repeated position blunder
  const distinctFens = [
    identicalFen,
    differentFen,
    'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    'rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 0 3',
  ];
  const nonMatchingFenGames = Array.from({ length: 4 }, (_, i) =>
    makeGame(70 + i, {
      rated: true,
      eco: 'B50',
      openingName: 'Sicilian Defense: Classical',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 58,
      moves: [
        makeMove({
          ply: 12,
          moveNumber: 6,
          color: 'black',
          phase: 'opening',
          san: 'h6',
          uci: 'h7h6',
          fenBefore: distinctFens[i],
          cpLoss: 135,
          classification: 'Mistake',
        }),
      ],
    })
  );
  const genericOpeningInsight = detectOpeningWeakness(
    filterAnalyzedRatedGames([...baseline, ...nonMatchingFenGames])
  );
  assert.ok(genericOpeningInsight);
  assert.equal(genericOpeningInsight.repeatedOpeningMoveKey, undefined);
});

test('Cross-Detector Overlap Fusion merges >=75% overlapping error buckets into one causal card instead of echoing 3 duplicates', () => {
  // 8 games where the exact same 5 middlegame moves are fast hanging-piece blunders
  const games = Array.from({ length: 8 }, (_, i) =>
    makeGame(i, {
      rated: true,
      initialClockSeconds: 600,
      eco: ['C50', 'D30', 'E60', 'A20', 'B10', 'C00'][i % 6],
      openingName: ['Italian', 'QGD', 'KID', 'English', 'Caro', 'French'][i % 6],
      userColor: i % 2 === 0 ? 'white' : 'black',
      result: i < 5 ? 'loss' : 'win',
      moves: [
        makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, classification: 'Good', clockSeconds: 590, timeSpentSeconds: 5 }),
        makeMove({ ply: 5, moveNumber: 3, phase: 'opening', cpLoss: 10, classification: 'Good', clockSeconds: 580, timeSpentSeconds: 5 }),
        makeMove({
          ply: 25,
          moveNumber: 13,
          phase: 'middlegame',
          cpLoss: i < 5 ? 320 : 12,
          classification: i < 5 ? 'Blunder' : 'Good',
          clockSeconds: 520,
          timeSpentSeconds: i < 5 ? 2 : 12,
          mistakeAnnotation: i < 5 ? makeAnnotation('hanging_piece') : undefined,
        }),
        makeMove({
          ply: 27,
          moveNumber: 14,
          phase: 'middlegame',
          cpLoss: i === 5 ? 160 : 12,
          classification: i === 5 ? 'Mistake' : 'Good',
          clockSeconds: 490,
          timeSpentSeconds: 12,
          mistakeAnnotation: i === 5 ? makeAnnotation('fork') : undefined,
        }),
        makeMove({ ply: 53, moveNumber: 27, phase: 'endgame', cpLoss: 10, classification: 'Good', clockSeconds: 380, timeSpentSeconds: 14 }),
      ],
    })
  );

  const rated = filterAnalyzedRatedGames(games);
  // Individually all 3 detectors fire on those exact 5 blunders:
  const rawTheme = detectTacticalThemeWeakness(rated);
  const rawRush = detectClockDecisionPattern(rated);
  const rawPhase = detectPhaseWeakness(rated);
  assert.ok(rawTheme && rawRush && rawPhase);

  // Deduplication fuses them into 1 primary causal card (theme:hanging_piece) enriched with middlegame & rushing context
  const fused = deduplicateOverlappingWeaknesses([rawTheme, rawRush, rawPhase]);
  assert.equal(fused.length, 1);
  assert.equal(fused[0].patternKey, 'theme:hanging_piece');
  assert.ok(fused[0].messageEn.toLowerCase().includes('rushing') || fused[0].messageEn.includes('under 4s'));
  assertCleanInsightFields(fused[0]);
});

test('Detector 8 (Strict Board Blindspots): triggers on genuine sniper, auto-recapture, and only-move retreat while rejecting all false positives', () => {
  // 1. Long-Range Sniper: Bg7xb2 (distance 5) winning undefended Knight on b2
  const sniperFenBefore = '2rq1rk1/pp2ppbp/6p1/8/8/4P3/1NPP1PPP/2RQKBNR w K - 0 12';
  const sniperFenAfterUndefended = '2rq1rk1/pp2ppbp/6p1/8/8/4P2P/1NPP1PP1/2RQKBNR b K - 0 12';
  const sniperFenAfterDefendedByQc1 = '2rq1rk1/pp2ppbp/6p1/8/8/4P2P/1NPP1PP1/2QK1BNR b - - 0 12';

  const baseGame = makeGame(0, { rated: true, initialClockSeconds: 600 });

  // Guardrail A: Already-lost position (cpBefore = -520) -> rejected!
  assert.deepEqual(
    classifyMoveBlindspots(
      baseGame,
      makeMove({
        ply: 23,
        color: 'white',
        san: 'h3',
        uci: 'h2h3',
        fenBefore: sniperFenBefore,
        fenAfter: sniperFenAfterUndefended,
        cpBefore: -520,
        cpAfter: -850,
        cpLoss: 330,
        opponentBestResponseUci: 'g7b2',
        classification: 'Blunder',
      }),
      null,
      6
    ),
    []
  );

  // Guardrail B: Small quiet drop (cpDrop = 75) -> rejected!
  assert.deepEqual(
    classifyMoveBlindspots(
      baseGame,
      makeMove({
        ply: 23,
        color: 'white',
        san: 'h3',
        uci: 'h2h3',
        fenBefore: sniperFenBefore,
        fenAfter: sniperFenAfterUndefended,
        cpBefore: 40,
        cpAfter: -35,
        cpLoss: 75,
        opponentBestResponseUci: 'g7b2',
        classification: 'Inaccuracy',
      }),
      null,
      6
    ),
    []
  );

  // Guardrail C: Defended square equal trade (b2 defended by Qc1) -> rejected!
  assert.deepEqual(
    classifyMoveBlindspots(
      baseGame,
      makeMove({
        ply: 23,
        color: 'white',
        san: 'h3',
        uci: 'h2h3',
        fenBefore: sniperFenBefore,
        fenAfter: sniperFenAfterDefendedByQc1,
        cpBefore: 40,
        cpAfter: -260,
        cpLoss: 300,
        opponentBestResponseUci: 'g7b2',
        classification: 'Blunder',
      }),
      null,
      6
    ),
    []
  );

  // Guardrail D: 3 occurrences crammed into ONE single game -> must NOT trigger detector!
  const singleGame3Snipers = [
    makeGame(0, {
      rated: true,
      moves: [23, 27, 31].map((ply) =>
        makeMove({
          ply,
          color: 'white',
          san: 'h3',
          uci: 'h2h3',
          fenBefore: sniperFenBefore,
          fenAfter: sniperFenAfterUndefended,
          cpBefore: 30,
          cpAfter: -290,
          cpLoss: 320,
          opponentBestResponseUci: 'g7b2',
          classification: 'Blunder',
        })
      ),
    }),
    ...makeHealthyRatedGames(8, 1),
  ];
  assert.equal(detectBoardBlindspot(filterAnalyzedRatedGames(singleGame3Snipers)), null);

  // Positive 1: 3 sniper occurrences across 3 distinct rated games -> triggers blindspot:long_range_sniper
  const multiGameSnipers = Array.from({ length: 9 }, (_, i) =>
    makeGame(i, {
      rated: true,
      moves:
        i < 3
          ? [
              makeMove({
                ply: 23,
                moveNumber: 12,
                color: 'white',
                san: 'h3',
                uci: 'h2h3',
                fenBefore: sniperFenBefore,
                fenAfter: sniperFenAfterUndefended,
                bestMoveUci: 'a1b1',
                bestMoveSan: 'Rb1',
                cpBefore: 30,
                cpAfter: -290,
                cpLoss: 320,
                opponentBestResponseUci: 'g7b2',
                classification: 'Blunder',
              }),
            ]
          : [],
    })
  );
  const sniperInsight = detectBoardBlindspot(filterAnalyzedRatedGames(multiGameSnipers));
  assert.ok(sniperInsight);
  assert.equal(sniperInsight.patternKey, 'blindspot:long_range_sniper');
  assert.ok(sniperInsight.spotlight);
  assertCleanInsightFields(sniperInsight);

  // 2. Auto-Recapture: Black captured on d4 (c5xd4), White snap-recaptured Nxd4 in 2s instead of winning Queen Nxe5
  const recapFenBefore = 'r1b1kbnr/pppp1ppp/8/4q3/3p4/5N2/PPP1BPPP/RNBQK2R w KQkq - 0 6';
  const oppCaptureMove = makeMove({
    ply: 10,
    moveNumber: 5,
    color: 'black',
    isUserMove: false,
    san: 'cxd4',
    uci: 'c5d4',
    moveKind: 'capture',
  });

  // Guardrail E: Time scramble (<20s left on clock) -> NOT classified as auto_recapture habit
  assert.deepEqual(
    classifyMoveBlindspots(
      baseGame,
      makeMove({
        ply: 11,
        moveNumber: 6,
        color: 'white',
        san: 'Nxd4',
        uci: 'f3d4',
        moveKind: 'capture',
        fenBefore: recapFenBefore,
        bestMoveUci: 'f3e5',
        cpBefore: 250,
        cpAfter: -60,
        cpLoss: 310,
        clockSeconds: 12,
        timeSpentSeconds: 2,
        classification: 'Blunder',
      }),
      oppCaptureMove,
      2
    ),
    []
  );

  // Positive 2: Comfortable clock (420s / 600s) + 2s reflex recapture across 3 games -> triggers blindspot:auto_recapture
  const recapGames = Array.from({ length: 9 }, (_, i) =>
    makeGame(20 + i, {
      rated: true,
      initialClockSeconds: 600,
      moves:
        i < 3
          ? [
              oppCaptureMove,
              makeMove({
                ply: 11,
                moveNumber: 6,
                color: 'white',
                san: 'Nxd4',
                uci: 'f3d4',
                moveKind: 'capture',
                fenBefore: recapFenBefore,
                bestMoveUci: 'f3e5',
                bestMoveSan: 'Nxe5',
                cpBefore: 250,
                cpAfter: -60,
                cpLoss: 310,
                clockSeconds: 420,
                timeSpentSeconds: 2,
                classification: 'Blunder',
              }),
            ]
          : [],
    })
  );
  const recapInsight = detectBoardBlindspot(filterAnalyzedRatedGames(recapGames));
  assert.ok(recapInsight);
  assert.equal(recapInsight.patternKey, 'blindspot:auto_recapture');
  assertCleanInsightFields(recapInsight);

  // 3. Backward Move: Knight on f5 attacked by g6 pawn; only saving retreat is Ng3 (f5g3)
  const retreatFenBefore = '2rq1rk1/pp2ppbp/6p1/5N2/3P4/4P3/PP3PPP/2RQ1RK1 w - - 0 15';

  // Guardrail F: Small MultiPV gap (winBefore 54 vs secondBestWinPct 49 -> not an only-move) -> rejected!
  assert.deepEqual(
    classifyMoveBlindspots(
      baseGame,
      makeMove({
        ply: 29,
        moveNumber: 15,
        color: 'white',
        san: 'h4',
        uci: 'h2h4',
        fenBefore: retreatFenBefore,
        bestMoveUci: 'f5g3',
        cpBefore: 35,
        cpAfter: -275,
        cpLoss: 310,
        winBefore: 54,
        secondBestWinPct: 49,
        classification: 'Blunder',
      }),
      null,
      10
    ),
    []
  );

  // Positive 3: True MultiPV Only-Move retreat (winBefore 54 vs secondBestWinPct 22) across 3 games -> triggers blindspot:backward_move
  const retreatGames = Array.from({ length: 9 }, (_, i) =>
    makeGame(40 + i, {
      rated: true,
      moves:
        i < 3
          ? [
              makeMove({
                ply: 29,
                moveNumber: 15,
                color: 'white',
                san: 'h4',
                uci: 'h2h4',
                fenBefore: retreatFenBefore,
                bestMoveUci: 'f5g3',
                bestMoveSan: 'Ng3',
                cpBefore: 35,
                cpAfter: -275,
                cpLoss: 310,
                winBefore: 54,
                secondBestWinPct: 22,
                classification: 'Blunder',
              }),
            ]
          : [],
    })
  );
  const retreatInsight = detectBoardBlindspot(filterAnalyzedRatedGames(retreatGames));
  assert.ok(retreatInsight);
  assert.equal(retreatInsight.patternKey, 'blindspot:backward_move');
  assertCleanInsightFields(retreatInsight);
});

test('Coach Memory: enforces True Context Exposure (no fake praise), timestamp anchor immunity, 3-pattern cap, 18-game expiry, praise dismissal, and snooze/filter safety', () => {
  const storage = createMockStorage();
  const DAY = 86_400_000;

  // Initial 12 rated games: 8 healthy baseline + 4 terrible B23 Sicilian as Black (oldest..newest up to BASE_NOW_MS)
  const baseline8 = Array.from({ length: 8 }, (_, i) =>
    makeGame(i, {
      rated: true,
      createdAt: BASE_NOW_MS - (12 - i) * DAY,
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: ['Italian', 'QGD', 'KID', 'English'][i % 4],
      userColor: 'white',
      result: 'win',
      userAccuracy: 85,
    })
  );
  const weakSicilian4 = Array.from({ length: 4 }, (_, i) =>
    makeGame(20 + i, {
      rated: true,
      createdAt: BASE_NOW_MS - (4 - i) * DAY, // newest at BASE_NOW_MS - 1*DAY
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 58,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 95, accuracy: 58 }),
        makeMove({ ply: 8, moveNumber: 4, color: 'black', phase: 'opening', cpLoss: 92, accuracy: 58 }),
      ],
    })
  );

  const initial12 = [...baseline8, ...weakSicilian4];
  let memStore = syncCoachMemoryStore(storage, initial12, { nowMs: BASE_NOW_MS });
  assert.ok(memStore.tracked['opening:B23:black']);

  // 1. Play 5 NEWER rated games — ALL as White in C50/D30 (ZERO exposure to B23 as Black!)
  const unrelatedNewer5 = Array.from({ length: 5 }, (_, i) =>
    makeGame(100 + i, {
      rated: true,
      createdAt: BASE_NOW_MS + (i + 1) * DAY,
      eco: i % 2 === 0 ? 'C50' : 'D30',
      openingName: i % 2 === 0 ? 'Italian Game' : 'Queens Gambit',
      userColor: 'white',
      result: 'win',
      userAccuracy: 91,
    })
  );
  const afterUnrelated = [...initial12, ...unrelatedNewer5];
  memStore = syncCoachMemoryStore(storage, afterUnrelated, {
    nowMs: BASE_NOW_MS + 6 * DAY,
  });
  const evalNoExposure = evaluateCoachInsights(afterUnrelated, {
    memoryStore: memStore,
    nowMs: BASE_NOW_MS + 6 * DAY,
  });
  // MUST NOT emit fake praise for opening:B23:black when user didn't play B23 as Black!
  assert.equal(
    evalNoExposure.allCandidates.some(
      (c) => c.patternKey === 'memory:improved:opening:B23:black'
    ),
    false
  );

  // 2. Delete 2 old baseline games (simulating history cleanup) — timestamp anchor stays immune!
  const afterDeletingOld = [...baseline8.slice(2), ...weakSicilian4, ...unrelatedNewer5];
  memStore = syncCoachMemoryStore(storage, afterDeletingOld, {
    nowMs: BASE_NOW_MS + 6 * DAY,
  });
  assert.equal(memStore.tracked['opening:B23:black']?.resolvedAtMs, undefined);

  // 3. Now play 3 NEWER rated games ACTUALLY in B23 Sicilian as Black — and win cleanly!
  const realExposureSicilian3 = Array.from({ length: 3 }, (_, i) =>
    makeGame(200 + i, {
      rated: true,
      createdAt: BASE_NOW_MS + (7 + i) * DAY,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: i === 2 ? 'draw' : 'win',
      userAccuracy: 88,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 12, accuracy: 92 }),
        makeMove({ ply: 8, moveNumber: 4, color: 'black', phase: 'opening', cpLoss: 14, accuracy: 90 }),
      ],
    })
  );
  const withRealExposure = [...afterDeletingOld, ...realExposureSicilian3];
  const praiseTimeMs = BASE_NOW_MS + 10 * DAY;
  memStore = syncCoachMemoryStore(storage, withRealExposure, {
    nowMs: praiseTimeMs,
  });
  assert.equal(typeof memStore.tracked['opening:B23:black']?.resolvedAtMs, 'number');

  // Filter immunity check: even if UI filters `games` to a subset, `allGamesForMemory` preserves verified praise
  const evalWithPraise = evaluateCoachInsights(withRealExposure, {
    memoryStore: memStore,
    allGamesForMemory: withRealExposure,
    nowMs: praiseTimeMs,
  });
  const praiseCard = evalWithPraise.visibleCandidates.find(
    (c) => c.patternKey === 'memory:improved:opening:B23:black'
  );
  assert.ok(praiseCard);
  assert.equal(praiseCard.detectorId, 'coach_memory');
  assert.equal(praiseCard.severity, 'positive');
  assertCleanInsightFields(praiseCard);

  // 4. Respect Snooze: if opening:B23:black is snoozed, memory praise/nag is suppressed
  const snoozeStore = snoozeCoachInsightPattern(
    storage,
    'opening:B23:black',
    filterAnalyzedRatedGames(withRealExposure).length,
    praiseTimeMs
  );
  const evalWhileSnoozed = evaluateCoachInsights(withRealExposure, {
    snoozeStore,
    memoryStore: memStore,
    allGamesForMemory: withRealExposure,
    nowMs: praiseTimeMs,
  });
  assert.equal(
    evalWhileSnoozed.allCandidates.some(
      (c) => c.patternKey === 'memory:improved:opening:B23:black'
    ),
    false
  );

  // 5. Explicit user dismiss ("Got it" / acknowledgeCoachMemoryPraise) removes praise card permanently
  const clearedSnooze = clearSnoozedCoachInsights(storage);
  const afterAck = acknowledgeCoachMemoryPraise(storage, 'opening:B23:black');
  const evalAfterAck = evaluateCoachInsights(withRealExposure, {
    snoozeStore: clearedSnooze,
    memoryStore: afterAck,
    allGamesForMemory: withRealExposure,
    nowMs: praiseTimeMs,
  });
  assert.equal(
    evalAfterAck.allCandidates.some(
      (c) => c.patternKey === 'memory:improved:opening:B23:black'
    ),
    false
  );

  // 6. Cap (MAX_ACTIVE_COACH_MEMORY_PATTERNS = 3) & 18-game auto-expiration
  const storageCap = createMockStorage();
  // Create a dataset triggering 4 distinct detectors simultaneously: opening + conversion + tilt + phase/theme
  const MIN = 60_000;
  const multiDetectorGames = [
    ...Array.from({ length: 4 }, (_, i) =>
      makeGame(300 + i, {
        rated: true,
        createdAt: BASE_NOW_MS - (20 - i) * MIN,
        eco: 'B23',
        openingName: 'Sicilian Defense: Closed',
        userColor: 'black',
        result: 'loss',
        userAccuracy: i >= 2 ? 56 : 78,
        blunders: 3,
        moves: [
          makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 95, cpBefore: 420, cpAfter: -150, classification: 'Blunder', mistakeAnnotation: makeAnnotation('fork') }),
          makeMove({ ply: 52, moveNumber: 26, color: 'black', phase: 'endgame', cpLoss: 300, classification: 'Blunder', mistakeAnnotation: makeAnnotation('fork') }),
        ],
      })
    ),
    ...makeHealthyRatedGames(8, 320).map((g, i) => ({
      ...g,
      createdAt: BASE_NOW_MS - (60 + i * 10) * MIN,
    })),
  ];
  const cappedStore = syncCoachMemoryStore(storageCap, multiDetectorGames, {
    nowMs: BASE_NOW_MS,
  });
  const trackedKeys = Object.keys(cappedStore.tracked);
  assert.ok(trackedKeys.length >= 2 && trackedKeys.length <= MAX_ACTIVE_COACH_MEMORY_PATTERNS);

  // Play 19 newer flat neutral games that never resolve B23 opening -> B23 entry auto-archives!
  const newer19 = makeFlatNeutralRatedGames(19, 500).map((g, idx) => ({
    ...g,
    createdAt: BASE_NOW_MS + (idx + 1) * DAY,
  }));
  const afterExpiry = syncCoachMemoryStore(
    storageCap,
    [...multiDetectorGames, ...newer19],
    { nowMs: BASE_NOW_MS + 25 * DAY }
  );
  assert.equal(afterExpiry.tracked['opening:B23:black'], undefined);
  assert.ok(
    Object.keys(loadCoachMemoryStore(storageCap).tracked).length <=
      MAX_ACTIVE_COACH_MEMORY_PATTERNS
  );
});

test('Snoozing a fused card snoozes all absorbed overlapping patterns so none immediately reappear standalone', () => {
  const storage = createMockStorage();
  // 8 games where the exact same 5 middlegame moves trigger theme:hanging_piece + time:rush + phase:middlegame (>=75% overlap)
  const buildGames = (includeAnnotations: boolean): AnalyzedGame[] =>
    Array.from({ length: 8 }, (_, i) =>
      makeGame(i, {
        rated: true,
        initialClockSeconds: 600,
        eco: ['C50', 'D30', 'E60', 'A20', 'B10', 'C00'][i % 6],
        openingName: ['Italian', 'QGD', 'KID', 'English', 'Caro', 'French'][i % 6],
        userColor: i % 2 === 0 ? 'white' : 'black',
        result: i < 5 ? 'loss' : 'win',
        moves: [
          makeMove({ ply: 3, moveNumber: 2, phase: 'opening', cpLoss: 10, classification: 'Good', clockSeconds: 590, timeSpentSeconds: 5 }),
          makeMove({ ply: 5, moveNumber: 3, phase: 'opening', cpLoss: 10, classification: 'Good', clockSeconds: 580, timeSpentSeconds: 5 }),
          makeMove({
            ply: 25,
            moveNumber: 13,
            phase: 'middlegame',
            cpLoss: i < 5 ? 320 : 12,
            classification: i < 5 ? 'Blunder' : 'Good',
            clockSeconds: 520,
            timeSpentSeconds: i < 5 ? 2 : 12,
            mistakeAnnotation:
              includeAnnotations && i < 5 ? makeAnnotation('hanging_piece') : undefined,
          }),
          makeMove({
            ply: 27,
            moveNumber: 14,
            phase: 'middlegame',
            cpLoss: i === 5 ? 160 : 12,
            classification: i === 5 ? 'Mistake' : 'Good',
            clockSeconds: 490,
            timeSpentSeconds: 12,
            mistakeAnnotation:
              includeAnnotations && i === 5 ? makeAnnotation('fork') : undefined,
          }),
          makeMove({ ply: 53, moveNumber: 27, phase: 'endgame', cpLoss: 10, classification: 'Good', clockSeconds: 380, timeSpentSeconds: 14 }),
        ],
      })
    );

  const overlappingGames = buildGames(true);
  const initialEval = evaluateCoachInsights(overlappingGames);
  const fusedCard = initialEval.visibleCandidates.find(
    (c) => c.patternKey === 'theme:hanging_piece'
  );
  assert.ok(fusedCard);
  assert.ok(Array.isArray(fusedCard.mergedPatternKeys));
  assert.ok(fusedCard.mergedPatternKeys.includes('time:rush'));
  assert.ok(fusedCard.mergedPatternKeys.includes('phase:middlegame'));

  // Clicking Snooze on the fused card writes snooze entries for primary + all mergedPatternKeys
  const snoozeStore = snoozeCoachInsight(
    storage,
    fusedCard,
    initialEval.snoozeRatedCount,
    BASE_NOW_MS
  );
  assert.equal(isPatternSnoozed(snoozeStore, 'theme:hanging_piece', 8), true);
  assert.equal(isPatternSnoozed(snoozeStore, 'time:rush', 8), true);
  assert.equal(isPatternSnoozed(snoozeStore, 'phase:middlegame', 8), true);

  // 1) Re-evaluating the same overlapping games hides the fused card and does NOT expose time:rush or phase:middlegame
  const afterSnoozeEval = evaluateCoachInsights(overlappingGames, { snoozeStore });
  assert.equal(afterSnoozeEval.visibleCandidates.length, 0);
  assert.equal(afterSnoozeEval.snoozedCandidates.length, 1);

  // 2) Even if theme:hanging_piece stops triggering (annotations absent), time:rush & phase:middlegame STILL stay snoozed!
  const gamesWithoutAnnotations = buildGames(false);
  const withoutThemeEval = evaluateCoachInsights(gamesWithoutAnnotations, {
    snoozeStore,
  });
  assert.equal(
    withoutThemeEval.visibleCandidates.some(
      (c) => c.patternKey === 'time:rush' || c.patternKey === 'phase:middlegame'
    ),
    false
  );
  assert.ok(withoutThemeEval.snoozedCandidates.length >= 1);

  // 3) After 5 newer rated games (total 13), all merged snoozes expire together cleanly
  assert.equal(isPatternSnoozed(snoozeStore, 'theme:hanging_piece', 13), false);
  assert.equal(isPatternSnoozed(snoozeStore, 'time:rush', 13), false);
  assert.equal(isPatternSnoozed(snoozeStore, 'phase:middlegame', 13), false);
});

test('Coach Memory badges clearly indicate global rated scope when a narrow UI filter is active and stay clean when unfiltered', () => {
  const storage = createMockStorage();
  const DAY = 86_400_000;

  // Mix of Lichess Rapid and Chess.com Blitz rated games
  const baselineRapid = Array.from({ length: 8 }, (_, i) =>
    makeGame(i, {
      rated: true,
      platform: 'lichess',
      timeClass: 'rapid',
      speed: 'rapid',
      createdAt: BASE_NOW_MS - (15 - i) * DAY,
      eco: ['C50', 'D30', 'E60', 'A20'][i % 4],
      openingName: ['Italian', 'QGD', 'KID', 'English'][i % 4],
      userColor: 'white',
      result: 'win',
      userAccuracy: 85,
    })
  );
  const weakSicilianBlitz = Array.from({ length: 4 }, (_, i) =>
    makeGame(20 + i, {
      rated: true,
      platform: 'chess.com',
      timeClass: 'blitz',
      speed: 'blitz',
      createdAt: BASE_NOW_MS - (4 - i) * DAY,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 58,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 95, accuracy: 58 }),
        makeMove({ ply: 8, moveNumber: 4, color: 'black', phase: 'opening', cpLoss: 92, accuracy: 58 }),
      ],
    })
  );

  // Initial sync tracks opening:B23:black
  const initialGames = [...baselineRapid, ...weakSicilianBlitz];
  syncCoachMemoryStore(storage, initialGames, { nowMs: BASE_NOW_MS });

  // Play 3 newer clean B23 Sicilian Blitz games to earn verified Coach Memory praise
  const resolvedSicilianBlitz = Array.from({ length: 3 }, (_, i) =>
    makeGame(40 + i, {
      rated: true,
      platform: 'chess.com',
      timeClass: 'blitz',
      speed: 'blitz',
      createdAt: BASE_NOW_MS + (i + 1) * DAY,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'win',
      userAccuracy: 89,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 12, accuracy: 92 }),
        makeMove({ ply: 8, moveNumber: 4, color: 'black', phase: 'opening', cpLoss: 14, accuracy: 90 }),
      ],
    })
  );

  const allGames = [...initialGames, ...resolvedSicilianBlitz];
  const praiseNowMs = BASE_NOW_MS + 4 * DAY;
  const memStore = syncCoachMemoryStore(storage, allGames, { nowMs: praiseNowMs });

  // A) Unfiltered view (allGames === scopedGames): NO redundant global scope badge
  const unfilteredEval = evaluateCoachInsights(allGames, {
    memoryStore: memStore,
    allGamesForMemory: allGames,
    isNarrowFilterActive: false,
    nowMs: praiseNowMs,
  });
  const unfilteredPraise = unfilteredEval.visibleCandidates.find(
    (c) => c.patternKey === 'memory:improved:opening:B23:black'
  );
  assert.ok(unfilteredPraise);
  assert.equal(unfilteredPraise.isGlobalRatedScope, undefined);
  assertCleanInsightFields(unfilteredPraise);

  // B) Narrow filter view (e.g. Lichess Rapid only — 8 games out of 15): MUST carry global rated scope badge
  const lichessRapidOnly = allGames.filter(
    (g) => g.platform === 'lichess' && g.timeClass === 'rapid'
  );
  assert.equal(lichessRapidOnly.length, 8);
  const narrowEval = evaluateCoachInsights(lichessRapidOnly, {
    memoryStore: memStore,
    allGamesForMemory: allGames,
    isNarrowFilterActive: true,
    nowMs: praiseNowMs,
  });
  const narrowPraise = narrowEval.visibleCandidates.find(
    (c) => c.patternKey === 'memory:improved:opening:B23:black'
  );
  assert.ok(narrowPraise);
  assert.equal(narrowPraise.isGlobalRatedScope, true);
  assert.equal(narrowPraise.scopeBadgeAr, 'على إجمالي المصنّف');
  assert.equal(narrowPraise.scopeBadgeEn, 'All rated history');
  assertCleanInsightFields(narrowPraise);

  // C) Recurrence follow-up strip ALSO flags isGlobalRatedScope under narrow filter
  const storageRec = createMockStorage();
  syncCoachMemoryStore(storageRec, initialGames, { nowMs: BASE_NOW_MS });
  const recurringLosses = Array.from({ length: 2 }, (_, i) =>
    makeGame(60 + i, {
      rated: true,
      platform: 'chess.com',
      timeClass: 'blitz',
      speed: 'blitz',
      createdAt: BASE_NOW_MS + (i + 1) * DAY,
      eco: 'B23',
      openingName: 'Sicilian Defense: Closed',
      userColor: 'black',
      result: 'loss',
      userAccuracy: 55,
      moves: [
        makeMove({ ply: 4, moveNumber: 2, color: 'black', phase: 'opening', cpLoss: 98, accuracy: 54 }),
        makeMove({ ply: 8, moveNumber: 4, color: 'black', phase: 'opening', cpLoss: 94, accuracy: 56 }),
      ],
    })
  );
  const allRecGames = [...initialGames, ...recurringLosses];
  const recMemStore = syncCoachMemoryStore(storageRec, allRecGames, {
    nowMs: BASE_NOW_MS + 3 * DAY,
  });
  // Narrow scope (e.g. excluding 1 platform or explicitly flagged narrow) still shows recurrence scoped clearly
  const recSubset = allRecGames.slice(1);
  const recNarrowEval = evaluateCoachInsights(recSubset, {
    memoryStore: recMemStore,
    allGamesForMemory: allRecGames,
    isNarrowFilterActive: true,
    nowMs: BASE_NOW_MS + 3 * DAY,
  });
  const openingWithFollowUp = recNarrowEval.visibleCandidates.find(
    (c) => c.patternKey === 'opening:B23:black'
  );
  assert.ok(openingWithFollowUp?.memoryFollowUp);
  assert.equal(openingWithFollowUp.memoryFollowUp.isGlobalRatedScope, true);
  assertCleanInsightFields(openingWithFollowUp);
});

test('Backward-move blindspot safely ignores legacy moves where secondBestWinPct is undefined (White & Black)', () => {
  // White retreat candidate: Knight on f5 attacked by g6 pawn, Ng3 (f5g3) saves the piece
  const whiteRetreatFen = '2rq1rk1/pp2ppbp/6p1/5N2/3P4/4P3/PP3PPP/2RQ1RK1 w - - 0 15';
  // Black retreat candidate: Knight on f4 attacked by g3 pawn, Ng6 (f4g6) saves the piece
  const blackRetreatFen = '2rq1rk1/pp3ppp/4p3/3p4/5n2/6P1/PP2PPBP/2RQ1RK1 b - - 0 15';

  // Legacy White games: secondBestWinPct is undefined (single-PV legacy cache)
  const legacyWhiteGames = Array.from({ length: 9 }, (_, i) =>
    makeGame(i, {
      rated: true,
      userColor: 'white',
      moves:
        i < 4
          ? [
              makeMove({
                ply: 29,
                moveNumber: 15,
                color: 'white',
                san: 'h4',
                uci: 'h2h4',
                fenBefore: whiteRetreatFen,
                bestMoveUci: 'f5g3',
                bestMoveSan: 'Ng3',
                cpBefore: 35,
                cpAfter: -290,
                cpLoss: 325,
                winBefore: 54,
                secondBestWinPct: undefined,
                secondBestCp: undefined,
                classification: 'Blunder',
              }),
            ]
          : [],
    })
  );
  assert.deepEqual(
    classifyMoveBlindspots(legacyWhiteGames[0], legacyWhiteGames[0].moves[0], null, 10),
    []
  );
  assert.equal(detectBoardBlindspot(filterAnalyzedRatedGames(legacyWhiteGames)), null);

  // Legacy Black games: secondBestWinPct is undefined, EVEN if legacy White-perspective secondBestCp (-150) exists
  // (must NOT trigger a false positive from White-vs-Black sign mismatch!)
  const legacyBlackGames = Array.from({ length: 9 }, (_, i) =>
    makeGame(30 + i, {
      rated: true,
      userColor: 'black',
      moves:
        i < 4
          ? [
              makeMove({
                ply: 30,
                moveNumber: 15,
                color: 'black',
                san: 'h5',
                uci: 'h7h5',
                fenBefore: blackRetreatFen,
                bestMoveUci: 'f4g6',
                bestMoveSan: 'Ng6',
                cpBefore: 120, // Black's perspective (+1.2)
                cpAfter: -220,
                cpLoss: 340,
                winBefore: 61,
                secondBestWinPct: undefined,
                secondBestCp: -120, // White's perspective (-1.2, equal to Black's +1.2!)
                classification: 'Blunder',
              }),
            ]
          : [],
    })
  );
  assert.deepEqual(
    classifyMoveBlindspots(legacyBlackGames[0], legacyBlackGames[0].moves[0], null, 10),
    []
  );
  assert.equal(detectBoardBlindspot(filterAnalyzedRatedGames(legacyBlackGames)), null);
});

// ============================================================================
// Coach Strengths Mode ("نقاط القوة" / Strengths) & RTL/LTR Token Isolation Tests
// ============================================================================

test('evaluateCoachStrengths returns empty state when rated games are below threshold or mostly unrated', () => {
  const fewRated = Array.from({ length: 5 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: 'win',
      userAccuracy: 93,
      userAcpl: 15,
      eco: 'C50',
      openingName: 'Italian Game',
    })
  );
  const unratedWins = Array.from({ length: 10 }, (_, i) =>
    makeGame(10 + i, {
      rated: false,
      result: 'win',
      userAccuracy: 96,
      userAcpl: 10,
      eco: 'C50',
      openingName: 'Italian Game',
    })
  );

  const evalFew = evaluateCoachStrengths([...fewRated, ...unratedWins]);
  assert.equal(evalFew.ratedGamesCount, 5);
  assert.equal(evalFew.strengths.length, 0);
  assert.equal(evalFew.activeStrength, null);

  const fullEval = evaluateCoachInsights([...fewRated, ...unratedWins]);
  assert.equal(fullEval.strengths.length, 0);
  assert.equal(fullEval.activeStrength, null);
});

test('detectBestOpeningStrength ignores 1-3 game flukes and surfaces genuine >=4-game top opening with highlight', () => {
  // 2-game 100%-win fluke in Evans Gambit must NOT qualify; 5-game strong Italian (4/5 = 80%) MUST qualify
  const games: AnalyzedGame[] = [
    ...Array.from({ length: 2 }, (_, i) =>
      makeGame(i, {
        rated: true,
        eco: 'C51',
        openingName: 'Evans Gambit',
        userColor: 'white',
        result: 'win',
        userAccuracy: 94,
        userAcpl: 14,
      })
    ),
    ...Array.from({ length: 5 }, (_, i) =>
      makeGame(10 + i, {
        rated: true,
        eco: 'C50',
        openingName: 'Italian Game: Giuoco Piano',
        userColor: 'white',
        result: i < 4 ? 'win' : 'draw',
        userAccuracy: 87,
        userAcpl: 22,
        moves: [
          makeMove({
            ply: 17,
            moveNumber: 9,
            phase: 'middlegame',
            san: 'Nd5',
            uci: 'c3d5',
            cpLoss: 2,
            accuracy: 99,
            classification: i === 0 ? 'Great' : 'Best',
            isTheory: false,
          }),
        ],
      })
    ),
    ...Array.from({ length: 5 }, (_, i) =>
      makeGame(20 + i, {
        rated: true,
        eco: 'B20',
        openingName: 'Sicilian Defense',
        userColor: 'black',
        result: i < 2 ? 'win' : 'loss',
        userAccuracy: 74,
        userAcpl: 45,
      })
    ),
  ];

  // With only the 2-game fluke + 6 weak losses in another opening, no best opening should trigger
  const onlyFlukeGames = [
    ...games.slice(0, 2),
    ...Array.from({ length: 6 }, (_, i) =>
      makeGame(40 + i, {
        rated: true,
        eco: 'D00',
        openingName: `Random Opening ${i}`,
        result: 'loss',
        userAccuracy: 65,
        userAcpl: 68,
      })
    ),
  ];
  assert.equal(detectBestOpeningStrength(filterAnalyzedRatedGames(onlyFlukeGames)), null);

  // Full set triggers Italian Game family with real highlight and exact family open_opening action
  const openingStrength = detectBestOpeningStrength(filterAnalyzedRatedGames(games));
  assert.ok(openingStrength, 'expected best opening strength to trigger');
  assert.equal(openingStrength.strengthKind, 'opening');
  assert.equal(openingStrength.patternKey, 'strength:opening:italian_game:white');
  assert.equal(openingStrength.action.kind, 'open_opening');
  if (openingStrength.action.kind === 'open_opening') {
    assert.equal(openingStrength.action.familyName, 'Italian Game');
    assert.equal(openingStrength.action.ratedOnly, true);
    assert.equal(openingStrength.action.color, 'white');
  }
  assert.ok(openingStrength.spotlight, 'expected real highlight example');
  assert.equal(openingStrength.spotlight.playedSan, 'Nd5');
  assert.equal(openingStrength.spotlight.ply, 17);
  assert.ok(!/الـ[\u0621-\u064A]/.test(openingStrength.messageAr));
  assertCleanInsightFields(openingStrength);
});

test('detectBestOpeningStrength uses chess score (W + 0.5*D) with prior=10 & log2(n) so 20 games @ 72% beats 5/5', () => {
  // Direct mathematical check on the ranking formula
  const score5of5 = computeOpeningStrengthScore(5, 0, 5);
  const score20at72 = computeOpeningStrengthScore(13, 3, 20); // 14.5/20 = 72.5%
  assert.ok(
    score20at72.rankMetric > score5of5.rankMetric,
    `expected 20@72.5% (${score20at72.rankMetric.toFixed(4)}) > 5/5 (${score5of5.rankMetric.toFixed(4)})`
  );
  assert.equal(score20at72.points, 14.5);
  assert.equal(Math.round(score20at72.scorePct), 73);

  // Full detector test: 5/5 Ruy Lopez vs 20 games (13W-3D-4L = 72.5%) across Queen's Gambit sub-variations
  const qgVariations = [
    { eco: 'D06', name: "Queen's Gambit" },
    { eco: 'D20', name: "Queen's Gambit Accepted" },
    { eco: 'D30', name: "Queen's Gambit Declined" },
    { eco: 'D35', name: "Queen's Gambit Declined: Exchange Variation" },
  ];
  const qgGames = Array.from({ length: 20 }, (_, i) => {
    const v = qgVariations[i % qgVariations.length];
    return makeGame(400 + i, {
      rated: true,
      userColor: 'white',
      eco: v.eco,
      openingName: v.name,
      result: i < 13 ? 'win' : i < 16 ? 'draw' : 'loss',
      userAccuracy: 83,
      userAcpl: 26,
      moves: [
        makeMove({ ply: 8, moveNumber: 4, color: 'black', isUserMove: false, cpAfter: 35 }),
        makeMove({
          ply: 19,
          moveNumber: 10,
          color: 'white',
          isUserMove: true,
          san: 'cxd5',
          cpAfter: 65,
          cpLoss: 4,
          accuracy: 98,
          classification: 'Best',
          isTheory: false,
        }),
      ],
    });
  });

  const smallPerfectGames = Array.from({ length: 5 }, (_, i) =>
    makeGame(450 + i, {
      rated: true,
      userColor: 'white',
      eco: 'C65',
      openingName: 'Ruy Lopez: Berlin Defense',
      result: 'win',
      userAccuracy: 91,
      userAcpl: 16,
      moves: [
        makeMove({ ply: 8, moveNumber: 4, color: 'black', isUserMove: false, cpAfter: 25 }),
        makeMove({ ply: 19, moveNumber: 10, san: 'Re1', cpAfter: 40, cpLoss: 2, accuracy: 99, classification: 'Best', isTheory: false }),
      ],
    })
  );

  // Add casual/unrated Queen's Gambit games that MUST NOT be counted in the card or in the rated-filtered Openings view
  const casualQg = Array.from({ length: 2 }, (_, i) =>
    makeGame(490 + i, {
      rated: false,
      userColor: 'white',
      eco: 'D30',
      openingName: "Queen's Gambit Declined",
      result: 'win',
      userAccuracy: 88,
    })
  );

  const otherGames = Array.from({ length: 10 }, (_, i) =>
    makeGame(470 + i, {
      rated: true,
      userColor: 'black',
      eco: 'B20',
      openingName: 'Sicilian Defense',
      result: i < 4 ? 'win' : 'loss',
      userAccuracy: 74,
    })
  );

  const allGames = [...qgGames, ...smallPerfectGames, ...casualQg, ...otherGames];
  const ratedPool = filterAnalyzedRatedGames(allGames);
  const strength = detectBestOpeningStrength(ratedPool);

  assert.ok(strength, 'expected Queen\'s Gambit family strength');
  assert.equal(strength.patternKey, 'strength:opening:queens_gambit:white');
  assert.equal(strength.evidenceGameIds.length, 20);
  assert.equal(strength.action.kind, 'open_opening');
  if (strength.action.kind === 'open_opening') {
    assert.equal(strength.action.familyName, "Queen's Gambit");
    assert.equal(strength.action.ratedOnly, true);

    // Verify clicking "Review This Opening" filters OpeningsAnalyticsView to the EXACT same family & game count!
    const analytics = computeComprehensiveAnalytics(ratedPool, 'en');
    const filteredFamilies = filterOpeningFamilies(
      analytics.whiteOpeningFamilies,
      strength.action.familyName,
      strength.action.familyName
    );
    assert.equal(filteredFamilies.length, 1);
    assert.equal(filteredFamilies[0].familyName, "Queen's Gambit");
    assert.equal(
      filteredFamilies[0].gamesCount,
      strength.evidenceGameIds.length,
      'Openings tab family count must exactly match the Coach card count'
    );
  }
  assertCleanInsightFields(strength);
});

test('detectBestOpeningStrength enforces dynamic sample size and excludes dubious gambits & early +1.2 opponent blunders for both White and Black', () => {
  // Dynamic sample size checks
  assert.equal(computeMinBestOpeningSampleGames(10), 5);
  assert.equal(computeMinBestOpeningSampleGames(104), 7); // ~207 total games (~104 same color)
  assert.equal(computeMinBestOpeningSampleGames(250), 12); // capped at 12

  // Side-aware dubious opponent opening checks
  assert.equal(isDubiousOpponentOpening('Englund Gambit 2.dxe5 Nc6 3.Nf3 Qe7', 'white'), true);
  assert.equal(isDubiousOpponentOpening('Stafford Gambit', 'white'), true);
  assert.equal(isDubiousOpponentOpening('Wayward Queen Attack', 'black'), true);
  assert.equal(isDubiousOpponentOpening("Queen's Gambit", 'white'), false);
  assert.equal(isDubiousOpponentOpening('Sicilian Defense', 'black'), false);

  // 1) White facing Englund Gambit (even 8/8 wins) + small 4-game Italian fluke in a 110-White-game archive -> must NOT surface Englund or 4-game Italian
  const englundGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(500 + i, {
      rated: true,
      userColor: 'white',
      eco: 'A40',
      openingName: 'Englund Gambit 2.dxe5 Nc6 3.Nf3 Qe7',
      result: 'win',
      userAccuracy: 86,
      moves: [
        makeMove({ ply: 6, moveNumber: 3, color: 'black', isUserMove: false, cpAfter: 185 }),
      ],
    })
  );
  const fillerWhite = Array.from({ length: 98 }, (_, i) =>
    makeGame(520 + i, {
      rated: true,
      userColor: 'white',
      eco: 'B00',
      openingName: `Filler Opening ${i % 20}`,
      result: i % 2 === 0 ? 'win' : 'loss',
      userAccuracy: 76,
    })
  );
  const tinyItalian = Array.from({ length: 4 }, (_, i) =>
    makeGame(650 + i, {
      rated: true,
      userColor: 'white',
      eco: 'C50',
      openingName: 'Italian Game',
      result: 'win',
      userAccuracy: 90,
    })
  );
  // 4 games < dynamic min (7 for 110 White games), Englund excluded -> returns null
  assert.equal(
    detectBestOpeningStrength(filterAnalyzedRatedGames([...englundGames, ...fillerWhite, ...tinyItalian])),
    null
  );

  // 2) Early +1.2 pawn opponent-blunder guard for WHITE (non-denylisted opening name, +150 cp by move 4)
  const whiteEarlyGiftGames = Array.from({ length: 6 }, (_, i) =>
    makeGame(700 + i, {
      rated: true,
      userColor: 'white',
      eco: 'C20',
      openingName: 'Custom Center Line',
      result: 'win',
      userAccuracy: 88,
      moves: [
        makeMove({
          ply: 8,
          moveNumber: 4,
          color: 'black',
          isUserMove: false,
          cpAfter: normalizeToPlayerCp(155, null, 'white'), // +155 cp for White
        }),
      ],
    })
  );
  const neutralLosses = Array.from({ length: 6 }, (_, i) =>
    makeGame(720 + i, {
      rated: true,
      userColor: 'white',
      eco: 'D02',
      openingName: 'London System',
      result: 'loss',
      userAccuracy: 72,
    })
  );
  assert.equal(
    detectBestOpeningStrength(filterAnalyzedRatedGames([...whiteEarlyGiftGames, ...neutralLosses])),
    null
  );

  // 3) Early +1.2 pawn opponent-blunder guard for BLACK (player-perspective: White raw -160 cp -> Black normalized +160 cp!)
  const blackEarlyGiftGames = Array.from({ length: 6 }, (_, i) =>
    makeGame(750 + i, {
      rated: true,
      userColor: 'black',
      eco: 'C20',
      openingName: 'Custom Sharp Gambit Refutation',
      result: 'win',
      userAccuracy: 88,
      moves: [
        makeMove({
          ply: 7,
          moveNumber: 4,
          color: 'white',
          isUserMove: false,
          // Raw White eval is -160 (Black is ahead by +1.6); gameParser normalizes to +160 for Black
          cpAfter: normalizeToPlayerCp(-160, null, 'black'),
        }),
      ],
    })
  );
  const earlyCheckBlackGift = computeMeanEarlyPlayerCp(blackEarlyGiftGames);
  assert.equal(earlyCheckBlackGift.meanCp, 160);

  // Meanwhile, a REAL solid Black opening (Caro-Kann) where White has a slight normal opening edge (+35 white -> -35 black) MUST survive and win!
  const solidCaroKannBlack = Array.from({ length: 6 }, (_, i) =>
    makeGame(770 + i, {
      rated: true,
      userColor: 'black',
      eco: 'B12',
      openingName: 'Caro-Kann Defense: Advance Variation',
      result: i < 5 ? 'win' : 'draw',
      userAccuracy: 85,
      moves: [
        makeMove({
          ply: 8,
          moveNumber: 4,
          color: 'black',
          isUserMove: true,
          san: 'Bf5',
          // Normal opening eval: White slightly better (+35 raw White -> -35 for Black)
          cpAfter: normalizeToPlayerCp(35, null, 'black'),
          cpLoss: 5,
          accuracy: 96,
          classification: 'Best',
          isTheory: false,
        }),
      ],
    })
  );
  const earlyCheckCaro = computeMeanEarlyPlayerCp(solidCaroKannBlack);
  assert.equal(earlyCheckCaro.meanCp, -35);

  const blackStrength = detectBestOpeningStrength(
    filterAnalyzedRatedGames([...blackEarlyGiftGames, ...solidCaroKannBlack])
  );
  assert.ok(blackStrength, 'expected solid Caro-Kann as Black to pass while early +1.6 gift line is excluded');
  assert.equal(blackStrength.patternKey, 'strength:opening:caro-kann_defense:black');
  assert.equal(blackStrength.action.kind, 'open_opening');
  if (blackStrength.action.kind === 'open_opening') {
    assert.equal(blackStrength.action.familyName, 'Caro-Kann Defense');
    assert.equal(blackStrength.action.color, 'black');
  }
  assertCleanInsightFields(blackStrength);
});

test('detectPhaseOrConversionStrength detects clinical winning conversion and sharpest endgame phase', () => {
  // 1) Clinical winning conversion: 4/5 converted (+2.0) -> 80%
  const conversionGames = Array.from({ length: 10 }, (_, i) =>
    makeGame(i, {
      rated: true,
      result: i < 4 ? 'win' : i === 4 ? 'draw' : 'loss',
      userAccuracy: i < 4 ? 89 : 74,
      userAcpl: i < 4 ? 20 : 48,
      reachedPlus2: i < 5,
      convertedPlus2: i < 4,
      moves: [
        makeMove({
          ply: 43,
          moveNumber: 22,
          phase: 'endgame',
          san: 'Rf7+',
          uci: 'f1f7',
          moveKind: 'check',
          cpLoss: 0,
          accuracy: 100,
          classification: i === 0 ? 'Great' : 'Best',
          isTheory: false,
        }),
      ],
    })
  );

  const convStrength = detectPhaseOrConversionStrength(
    filterAnalyzedRatedGames(conversionGames)
  );
  assert.ok(convStrength);
  assert.equal(convStrength.strengthKind, 'conversion');
  assert.equal(convStrength.patternKey, 'strength:conversion');
  assert.ok(convStrength.spotlight);
  assert.equal(convStrength.spotlight.playedSan, 'Rf7+');
  assert.equal(convStrength.spotlight.ply, 43);
  assertCleanInsightFields(convStrength);

  // 2) Sharpest Endgame Phase (no reachedPlus2 conversion games, strong endgame accuracy vs weak middlegame)
  const endgamePhaseGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(100 + i, {
      rated: true,
      reachedPlus2: false,
      convertedPlus2: false,
      userAccuracy: 80,
      userAcpl: 34,
      moves: [
        // Middlegame: mediocre (~70%)
        ...Array.from({ length: 4 }, (_, mIdx) =>
          makeMove({
            ply: 15 + mIdx * 2,
            phase: 'middlegame',
            san: 'Be3',
            cpLoss: 75,
            accuracy: 70,
            classification: 'Inaccuracy',
            isTheory: false,
          })
        ),
        // Endgame: sharp (~93%, low ACPL 8)
        ...Array.from({ length: 4 }, (_, eIdx) =>
          makeMove({
            ply: 41 + eIdx * 2,
            phase: 'endgame',
            san: eIdx === 0 ? 'Kf5' : 'Kd4',
            cpLoss: 8,
            accuracy: 94,
            classification: eIdx === 0 && i === 0 ? 'Great' : 'Best',
            isTheory: false,
          })
        ),
      ],
    })
  );

  const phaseStrength = detectPhaseOrConversionStrength(
    filterAnalyzedRatedGames(endgamePhaseGames)
  );
  assert.ok(phaseStrength);
  assert.equal(phaseStrength.strengthKind, 'phase');
  assert.equal(phaseStrength.patternKey, 'strength:phase:endgame');
  assert.ok(phaseStrength.spotlight);
  assert.equal(phaseStrength.spotlight.playedSan, 'Kf5');
  assertCleanInsightFields(phaseStrength);
});

test('detectCalmThinkingStrength quantifies accuracy boost on thoughtful moves vs rushed moves', () => {
  const calmGames = Array.from({ length: 8 }, (_, i) =>
    makeGame(200 + i, {
      rated: true,
      initialClockSeconds: 600,
      userAccuracy: 81,
      userAcpl: 32,
      moves: [
        // 2 calm moves per game (16 total, >= 15s, ~94% acc)
        makeMove({
          ply: 17,
          phase: 'middlegame',
          san: 'Bxf7+',
          moveKind: 'check',
          timeSpentSeconds: 22,
          cpLoss: 0,
          accuracy: 99,
          classification: i === 0 ? 'Great' : 'Best',
          isTheory: false,
        }),
        makeMove({
          ply: 21,
          phase: 'middlegame',
          san: 'Re1',
          timeSpentSeconds: 18,
          cpLoss: 10,
          accuracy: 91,
          classification: 'Best',
          isTheory: false,
        }),
        // 2 rushed moves per game (16 total, <= 4s, ~64% acc)
        makeMove({
          ply: 25,
          phase: 'middlegame',
          san: 'h3',
          timeSpentSeconds: 2,
          cpLoss: 145,
          accuracy: 60,
          classification: 'Mistake',
          isTheory: false,
        }),
        makeMove({
          ply: 29,
          phase: 'middlegame',
          san: 'a3',
          timeSpentSeconds: 3,
          cpLoss: 95,
          accuracy: 68,
          classification: 'Inaccuracy',
          isTheory: false,
        }),
      ],
    })
  );

  const calmStrength = detectCalmThinkingStrength(filterAnalyzedRatedGames(calmGames));
  assert.ok(calmStrength, 'expected calm thinking strength to trigger');
  assert.equal(calmStrength.strengthKind, 'calm_thinking');
  assert.equal(calmStrength.patternKey, 'strength:calm_thinking');
  assert.ok(calmStrength.spotlight);
  assert.equal(calmStrength.spotlight.playedSan, 'Bxf7+');
  assert.ok(calmStrength.spotlight.summaryEn.includes('22s'));
  assert.ok(calmStrength.spotlight.summaryAr.includes('22'));
  assertCleanInsightFields(calmStrength);

  // When calm accuracy is NOT better than fast accuracy, detector stays silent
  const flatClockGames = calmGames.map((g) => ({
    ...g,
    moves: g.moves.map((m) => ({ ...m, accuracy: 82, classification: 'Good' as MoveClassification })),
  }));
  assert.equal(detectCalmThinkingStrength(filterAnalyzedRatedGames(flatClockGames)), null);
});

test('detectAccuracyTacticsStrength highlights Great moves and never picks blunders as positive spotlights', () => {
  const strongGames = Array.from({ length: 10 }, (_, i) =>
    makeGame(300 + i, {
      rated: true,
      result: 'win',
      userAccuracy: 87,
      userAcpl: 21,
      blunders: 0,
      moves: [
        makeMove({
          ply: 15,
          phase: 'middlegame',
          san: 'Qh5',
          cpLoss: 290,
          accuracy: 15,
          classification: 'Blunder',
          isTheory: false,
        }),
        makeMove({
          ply: 23,
          phase: 'middlegame',
          san: 'Rxd7!',
          moveKind: 'capture',
          cpLoss: 0,
          accuracy: 100,
          classification: i < 4 ? 'Great' : 'Best',
          isTheory: false,
        }),
      ],
    })
  );

  const accStrength = detectAccuracyTacticsStrength(filterAnalyzedRatedGames(strongGames));
  assert.ok(accStrength);
  assert.equal(accStrength.strengthKind, 'accuracy_tactics');
  assert.ok(accStrength.spotlight);
  assert.equal(accStrength.spotlight.playedSan, 'Rxd7!');
  assert.notEqual(accStrength.spotlight.playedSan, 'Qh5');
  assertCleanInsightFields(accStrength);

  // Also verify evaluateCoachInsights returns strengths alongside improvements
  const combined = evaluateCoachInsights(strongGames);
  assert.ok(combined.strengths.length >= 1);
  assert.ok(combined.activeStrength);
  for (const s of combined.strengths) {
    assertCleanInsightFields(s);
    assert.ok(!/الـ[\u0621-\u064A]/.test(s.messageAr), `unexpected tatweel in ${s.messageAr}`);
    assert.ok(!/الـ[\u0621-\u064A]/.test(s.titleAr), `unexpected tatweel in ${s.titleAr}`);
  }
});

test('isolateRtlLtrTokens isolates chess moves, units, signs, ratios, and usernames in Arabic without reversing English phrases', () => {
  const sampleAr =
    'تراجع في B90 — Sicilian Defense: Najdorf Variation: خطأ (8.Qd2) بدلاً من 12...Nf6+ ضد Opp_1 بفارق +12.5% ومتوسط 180 cp (4/5) ثم O-O-O ونقلة Qxd5!';
  const isolated = isolateRtlLtrTokens(sampleAr, true);

  assert.ok(isolated.includes('\u20668.Qd2\u2069'));
  assert.ok(isolated.includes('\u206612...Nf6+\u2069'));
  assert.ok(isolated.includes('\u2066Opp_1\u2069'));
  assert.ok(isolated.includes('\u2066+12.5%\u2069'));
  assert.ok(isolated.includes('\u2066180 cp\u2069'));
  assert.ok(isolated.includes('\u20664/5\u2069'));
  assert.ok(isolated.includes('\u2066O-O-O\u2069'));
  assert.ok(isolated.includes('\u2066Qxd5!\u2069'));
  // Multi-word opening title stays intact as a natural LTR phrase
  assert.ok(isolated.includes('B90 — Sicilian Defense: Najdorf Variation'));

  // English mode returns exact untouched string
  assert.equal(isolateRtlLtrTokens(sampleAr, false), sampleAr);
});

test('isolateRtlLtrTokens keeps trailing check, checkmate, promotion, castling, and annotations inside LTR isolates', () => {
  const cases: ReadonlyArray<[string, string]> = [
    ['لعبت Ne7+ ضد الخصم', 'لعبت \u2066Ne7+\u2069 ضد الخصم'],
    ['مات فوري Qh5#!', 'مات فوري \u2066Qh5#!\u2069'],
    ['مات حاسم Qh5# في النهاية', 'مات حاسم \u2066Qh5#\u2069 في النهاية'],
    ['ترقية e8=Q ثم e8=Q+ ثم e8=Q# ثم exd8=N+', 'ترقية \u2066e8=Q\u2069 ثم \u2066e8=Q+\u2069 ثم \u2066e8=Q#\u2069 ثم \u2066exd8=N+\u2069'],
    ['تبييت O-O+ ثم O-O-O# ثم 0-0+ و 0-0-0# و 0-0', 'تبييت \u2066O-O+\u2069 ثم \u2066O-O-O#\u2069 ثم \u20660-0+\u2069 و \u20660-0-0#\u2069 و \u20660-0\u2069'],
    ['النقلة 18.Ne7+ أو 18...Ne7+ أو 18... O-O-O#', 'النقلة \u206618.Ne7+\u2069 أو \u206618...Ne7+\u2069 أو \u206618... O-O-O#\u2069'],
    ['إشارات Ne7+! و Qh5#? و Nxd5!? و Be3?! و Qa4!! و h5??', 'إشارات \u2066Ne7+!\u2069 و \u2066Qh5#?\u2069 و \u2066Nxd5!?\u2069 و \u2066Be3?!\u2069 و \u2066Qa4!!\u2069 و \u2066h5??\u2069'],
    ['مثال (Ne7+) بدلاً من Qd2 و 20.e8=Q#!!', 'مثال (\u2066Ne7+\u2069) بدلاً من \u2066Qd2\u2069 و \u206620.e8=Q#!!\u2069'],
    ['نطاق A40-A45 و A40–A45 ضد papaco_fiji و a1_bob و 10-0-0', 'نطاق \u2066A40-A45\u2069 و \u2066A40–A45\u2069 ضد \u2066papaco_fiji\u2069 و \u2066a1_bob\u2069 و \u206610-0-0\u2069'],
    ['تقييم +2.5 و -1.2 ونسبة +12.5% ومتوسط -120 cp و 22s', 'تقييم \u2066+2.5\u2069 و \u2066-1.2\u2069 ونسبة \u2066+12.5%\u2069 ومتوسط \u2066-120 cp\u2069 و \u206622s\u2069'],
    ['سيطرة على الوسط e4/d5 وربط c4+d5 ومربع d4 مع Ne7+', 'سيطرة على الوسط \u2066e4/d5\u2069 وربط \u2066c4+d5\u2069 ومربع \u2066d4\u2069 مع \u2066Ne7+\u2069'],
    ['الضغط على (a4+b5) أو d4/e5 ضد 4/5', 'الضغط على (\u2066a4+b5\u2069) أو \u2066d4/e5\u2069 ضد \u20664/5\u2069'],
  ];

  for (const [input, expected] of cases) {
    assert.equal(isolateRtlLtrTokens(input, true), expected, `mismatch for: ${input}`);
    assert.equal(isolateRtlLtrTokens(input, false), input);
    // Ensure no check/mate/annotation symbol escapes immediately after an isolate closing marker
    assert.ok(
      !/\u2069[+#!?]/.test(isolateRtlLtrTokens(input, true)),
      `trailing symbol escaped isolate in: ${input}`
    );
  }
});





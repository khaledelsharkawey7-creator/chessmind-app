import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnalyzedGame,
  AnalyzedMove,
  GamePhase,
  GameResult,
  MoveClassification,
  PlayerColor,
} from '../types/chess';
import {
  COACH_INSIGHTS_COOLDOWN_STORAGE_KEY,
  COACH_INSIGHTS_HIDDEN_STORAGE_KEY,
  CoachStorageLike,
  detectClockDecisionPattern,
  detectMissedWinConversion,
  detectOpeningWeakness,
  detectPhaseWeakness,
  evaluateCoachInsights,
  filterAnalyzedRatedGames,
  hasLegacyDismissedInsights,
  LEGACY_READINESS_DISMISS_STORAGE_KEY,
  loadCoachInsightsHidden,
  saveCoachInsightsHidden,
} from './coachInsightsEngine';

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
    pieceInvolved: 'n',
    moveKind: 'quiet',
    isForced: false,
    isTheory: overrides.isTheory ?? false,
  };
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
  assert.equal(evaluation.allCandidates.length, 0);
  assert.equal(evaluation.activeInsight, null);
});

test('Returns null (silent by default) when fewer than 8 rated games exist or no clear pattern triggers', () => {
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

  assert.equal(evaluateCoachInsights(sevenTerribleRated, { nowMs: BASE_NOW_MS }).activeInsight, null);
  assert.equal(evaluateCoachInsights(makeHealthyRatedGames(14), { nowMs: BASE_NOW_MS }).activeInsight, null);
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

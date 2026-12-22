import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecommendationTrainingPuzzles,
  computeInternalContainerScrollTop,
  filterOpeningFamilies,
  formatScopeFilterSummary,
} from './phase2Helpers';
import {
  AnalyzedGame,
  AnalyzedMove,
  TrainingRecommendation,
} from '../types/chess';
import { OpeningFamilyRow } from './analyticsEngine';

function makeMove(overrides: Partial<AnalyzedMove>): AnalyzedMove {
  return {
    ply: 11,
    moveNumber: 6,
    color: 'white',
    san: 'Qh5',
    uci: 'd1h5',
    fenBefore: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    fenAfter: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/5N2/PPPP1PPP/RNB1KB1R b KQkq - 3 3',
    isUserMove: true,
    cpBefore: 40,
    cpAfter: -260,
    mateBefore: null,
    mateAfter: null,
    evalSource: 'Stockfish WASM',
    winBefore: 53,
    winAfter: 20,
    winLoss: 33,
    accuracy: 45,
    cpLoss: 300,
    classification: 'Blunder',
    bestMoveUci: 'f1c4',
    bestMoveSan: 'Bc4',
    phase: 'opening',
    clockSeconds: 180,
    timeSpentSeconds: 2,
    pieceInvolved: 'q',
    moveKind: 'quiet',
    isForced: false,
    isTheory: false,
    mistakeAnnotation: {
      category: 'blundered_tactic',
      categoryLabelAr: 'خطأ تكتيكي',
      subTheme: 'hanging_piece',
      subThemeLabelAr: 'قطعة معلّقة بدون حماية',
      positionStateBefore: 'equal',
      positionStateLabelAr: 'موقف متعادل',
      timeRemainingSec: 180,
      timeSpentSec: 2,
      pieceInvolved: 'q',
      pieceLabelAr: 'الوزير',
      moveKind: 'quiet',
      moveKindLabelAr: 'نقلة هادئة',
      explanationAr: 'تركت قطعة بدون حماية',
      isFastError: true,
      isTimeTrouble: false,
      isHeuristic: true,
    },
    ...overrides,
  };
}

function makeGame(overrides: Partial<AnalyzedGame> = {}): AnalyzedGame {
  return {
    gameId: 'g1',
    platform: 'lichess',
    username: 'me',
    createdAt: 1700000000000,
    speed: 'rapid',
    timeClass: 'rapid',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    eco: 'C50',
    openingName: 'Italian Game: Giuoco Piano',
    userColor: 'white',
    opponentName: 'opp',
    userRating: 1500,
    opponentRating: 1500,
    result: 'loss',
    termination: 'resign',
    userAccuracy: 72,
    opponentAccuracy: 85,
    userAcpl: 68,
    opponentAcpl: 34,
    inaccuracies: 1,
    mistakes: 1,
    blunders: 1,
    openingAccuracy15: 70,
    firstOutOfBookMove: 5,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: true,
    lostEndgame: true,
    moves: [
      makeMove({ ply: 9, moveNumber: 5, phase: 'opening' }),
      makeMove({
        ply: 51,
        moveNumber: 26,
        phase: 'endgame',
        classification: 'Mistake',
        winLoss: 24,
        uci: 'e1d2',
        bestMoveUci: 'e1f2',
        bestMoveSan: 'Kf2',
      }),
    ],
    pgn: '',
    ...overrides,
  };
}

test('formatScopeFilterSummary formats Arabic and English compact scope labels', () => {
  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'all',
      timeClasses: ['bullet', 'blitz', 'rapid', 'classical'],
      filteredCount: 261,
      language: 'ar',
    }),
    'الكل (261) • جميع الأوقات'
  );

  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'lichess',
      timeClasses: ['rapid'],
      filteredCount: 42,
      language: 'ar',
    }),
    'Lichess (42) • سريع'
  );

  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'chess.com',
      timeClasses: ['rapid', 'blitz'],
      filteredCount: 19,
      language: 'en',
    }),
    'Chess.com (19) • Rapid, Blitz'
  );

  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'all',
      timeClasses: ['rapid'],
      ratedFilter: 'all',
      filteredCount: 12,
      language: 'ar',
    }),
    'الكل (12) • سريع'
  );

  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'lichess',
      timeClasses: ['rapid'],
      ratedFilter: 'rated',
      filteredCount: 8,
      language: 'ar',
    }),
    'Lichess (8) • سريع • المصنفة فقط'
  );

  assert.equal(
    formatScopeFilterSummary({
      platformScope: 'chess.com',
      timeClasses: ['rapid', 'blitz', 'bullet', 'classical'],
      ratedFilter: 'unrated',
      filteredCount: 3,
      language: 'en',
    }),
    'Chess.com (3) • All Times • Unrated Only'
  );
});

test('filterOpeningFamilies searches family name, variation name, and ECO code', () => {
  const families: OpeningFamilyRow[] = [
    {
      key: 'white_italian',
      familyName: 'Italian Game',
      color: 'white',
      ecoRange: 'C50–C54',
      gamesCount: 10,
      wins: 6,
      draws: 1,
      losses: 3,
      winPct: 60,
      drawPct: 10,
      lossPct: 30,
      avgAccuracy: 84,
      avgAccuracy15: 84,
      avgOutOfBookMove: 6.5,
      gameIds: ['g1'],
      variations: [
        {
          key: 'v1',
          eco: 'C50',
          openingName: 'Italian Game: Giuoco Piano',
          variationName: 'Giuoco Piano',
          color: 'white',
          gamesCount: 6,
          wins: 4,
          draws: 0,
          losses: 2,
          winPct: 67,
          drawPct: 0,
          lossPct: 33,
          avgAccuracy15: 85,
          avgOutOfBookMove: 7,
          compositeScore: 80,
          gameIds: ['g1'],
        },
        {
          key: 'v2',
          eco: 'C54',
          openingName: 'Italian Game: Evans Gambit',
          variationName: 'Evans Gambit',
          color: 'white',
          gamesCount: 4,
          wins: 2,
          draws: 1,
          losses: 1,
          winPct: 50,
          drawPct: 25,
          lossPct: 25,
          avgAccuracy15: 82,
          avgOutOfBookMove: 6,
          compositeScore: 74,
          gameIds: ['g2'],
        },
      ],
    },
  ];

  assert.equal(filterOpeningFamilies(families, 'italian')[0].variations.length, 2);
  const byVar = filterOpeningFamilies(families, 'evans');
  assert.equal(byVar.length, 1);
  assert.equal(byVar[0].variations.length, 1);
  assert.equal(byVar[0].variations[0].eco, 'C54');

  const byEco = filterOpeningFamilies(families, 'c50');
  assert.equal(byEco.length, 1);
  assert.equal(byEco[0].variations[0].variationName, 'Giuoco Piano');
  assert.equal(filterOpeningFamilies(families, 'sicilian').length, 0);
});

test('buildRecommendationTrainingPuzzles synthesizes real playable positions even when existingPuzzles is empty', () => {
  const game = makeGame();
  const rec: TrainingRecommendation = {
    priority: 1,
    id: 'rec_endgame',
    title: 'إتقان تقنيات النهايات',
    problemDescription: 'أخطاء في النهايات',
    sampleSize: 1,
    isLowSample: true,
    evidenceText: 'خسرت 1 نهاية',
    evidenceMetricLabel: '1 نهاية خاسرة',
    evidenceGameIds: ['g1'],
    suggestedExerciseTitle: 'تمارين النهايات',
    linkedPhase: 'endgame',
    linkedPuzzleIds: [],
    successMetric: 'رفع دقة النهايات',
  };

  const session = buildRecommendationTrainingPuzzles(rec, [game], []);
  assert.equal(session.length, 1);
  assert.equal(session[0].phase, 'endgame');
  assert.equal(session[0].bestMoveUci, 'e1f2');
  assert.equal(session[0].gameId, 'g1');
});

test('computeInternalContainerScrollTop scrolls only when item is outside container bounds', () => {
  // Already visible in the middle -> no scroll needed
  assert.equal(
    computeInternalContainerScrollTop({
      containerScrollTop: 100,
      containerTop: 200,
      containerHeight: 300,
      itemTop: 280,
      itemHeight: 32,
    }),
    null
  );

  // Below visible viewport -> scroll down inside container only
  const scrollDown = computeInternalContainerScrollTop({
    containerScrollTop: 100,
    containerTop: 200,
    containerHeight: 300,
    itemTop: 520,
    itemHeight: 32,
    padding: 8,
  });
  assert.equal(scrollDown, 160);

  // Above visible viewport -> scroll up inside container only
  const scrollUp = computeInternalContainerScrollTop({
    containerScrollTop: 100,
    containerTop: 200,
    containerHeight: 300,
    itemTop: 170,
    itemHeight: 32,
    padding: 8,
  });
  assert.equal(scrollUp, 62);
});

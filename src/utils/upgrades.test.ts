import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEvalBarDisplay } from '../components/EvaluationBar';
import {
  computeComprehensiveAnalytics,
  extractOpeningFamily,
} from './analyticsEngine';
import { buildAnalyzedGame } from './gameParser';

test('computeEvalBarDisplay handles equal, advantage, and forced mate (#N / -#N)', () => {
  const eq = computeEvalBarDisplay(0, null);
  assert.equal(eq.label, '0.0');
  assert.equal(eq.whiteFillPct, 50);
  assert.equal(eq.advantageSide, 'equal');

  const whiteAdv = computeEvalBarDisplay(250, null);
  assert.equal(whiteAdv.label, '+2.5');
  assert.ok(whiteAdv.whiteFillPct > 70 && whiteAdv.whiteFillPct <= 96);
  assert.equal(whiteAdv.advantageSide, 'white');

  const blackAdv = computeEvalBarDisplay(-320, null);
  assert.equal(blackAdv.label, '-3.2');
  assert.ok(blackAdv.whiteFillPct < 30 && blackAdv.whiteFillPct >= 4);
  assert.equal(blackAdv.advantageSide, 'black');

  const whiteMate = computeEvalBarDisplay(10000, 3);
  assert.equal(whiteMate.label, '#3');
  assert.equal(whiteMate.whiteFillPct, 100);
  assert.equal(whiteMate.advantageSide, 'white');

  const blackMate = computeEvalBarDisplay(-10000, -2);
  assert.equal(blackMate.label, '-#2');
  assert.equal(blackMate.whiteFillPct, 0);
  assert.equal(blackMate.advantageSide, 'black');
});

test('extractOpeningFamily groups standard variations and puts unclear openings in أخرى', () => {
  assert.deepEqual(
    extractOpeningFamily('Sicilian Defense: Najdorf Variation', 'B90'),
    { familyName: 'Sicilian Defense', variationName: 'Najdorf Variation' }
  );
  assert.deepEqual(
    extractOpeningFamily('Sicilian Defense: Dragon Variation', 'B70'),
    { familyName: 'Sicilian Defense', variationName: 'Dragon Variation' }
  );
  assert.deepEqual(
    extractOpeningFamily("Queen's Gambit Declined: Orthodox Defense", 'D63'),
    { familyName: "Queen's Gambit", variationName: 'Declined: Orthodox Defense' }
  );
  assert.deepEqual(
    extractOpeningFamily('Italian Game: Giuoco Piano', 'C50'),
    { familyName: 'Italian Game', variationName: 'Giuoco Piano' }
  );
  assert.deepEqual(extractOpeningFamily('Unknown Opening', '?'), {
    familyName: 'أخرى',
    variationName: 'افتتاحية غير مصنفة',
  });
  assert.deepEqual(extractOpeningFamily('Unknown Opening', '?', 'en'), {
    familyName: 'Other',
    variationName: 'Unclassified Opening',
  });
  assert.deepEqual(extractOpeningFamily('', 'B33'), {
    familyName: 'Sicilian Defense',
    variationName: 'B33',
  });
});

test('computeComprehensiveAnalytics groups Opening Families separated by White and Black', () => {
  const g1 = buildAnalyzedGame(
    {
      gameId: 'FamTest1',
      platform: 'lichess',
      timeClass: 'rapid',
      username: 'PlayerOne',
      whiteName: 'PlayerOne',
      blackName: 'OppA',
      whiteRating: 1600,
      blackRating: 1590,
      winner: 'white',
      status: 'resign',
      speed: 'rapid',
      createdAt: 1730000000000,
      eco: 'B90',
      openingName: 'Sicilian Defense: Najdorf Variation',
      initialClockSeconds: 600,
      incrementSeconds: 0,
      pgn: '',
      movesSanOrSpaceSeparated: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    },
    [
      { cp: 20 },
      { cp: 25 },
      { cp: 30 },
      { cp: 25 },
      { cp: 35 },
      { cp: 40 },
      { cp: 35 },
      { cp: 30 },
      { cp: 45 },
      { cp: 50 },
    ],
    'Lichess'
  );

  const g2 = buildAnalyzedGame(
    {
      gameId: 'FamTest2',
      platform: 'chess.com',
      timeClass: 'rapid',
      username: 'PlayerOne',
      whiteName: 'PlayerOne',
      blackName: 'OppB',
      whiteRating: 1610,
      blackRating: 1605,
      winner: 'black',
      status: 'resign',
      speed: 'rapid',
      createdAt: 1730000100000,
      eco: 'B70',
      openingName: 'Sicilian Defense: Dragon Variation',
      initialClockSeconds: 600,
      incrementSeconds: 0,
      pgn: '',
      movesSanOrSpaceSeparated: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
    },
    [
      { cp: 20 },
      { cp: 25 },
      { cp: 30 },
      { cp: 25 },
      { cp: 35 },
      { cp: 40 },
      { cp: 35 },
      { cp: 30 },
      { cp: 45 },
      { cp: 40 },
    ],
    'Lichess'
  );

  const g3 = buildAnalyzedGame(
    {
      gameId: 'FamTest3',
      platform: 'lichess',
      timeClass: 'rapid',
      username: 'PlayerOne',
      whiteName: 'OppC',
      blackName: 'PlayerOne',
      whiteRating: 1620,
      blackRating: 1615,
      winner: 'black',
      status: 'resign',
      speed: 'rapid',
      createdAt: 1730000200000,
      eco: 'C50',
      openingName: 'Italian Game: Giuoco Piano',
      initialClockSeconds: 600,
      incrementSeconds: 0,
      pgn: '',
      movesSanOrSpaceSeparated: 'e4 e5 Nf3 Nc6 Bc4 Bc5',
    },
    [{ cp: 20 }, { cp: 15 }, { cp: 20 }, { cp: 15 }, { cp: 25 }, { cp: 20 }],
    'Lichess'
  );

  const stats = computeComprehensiveAnalytics([g1, g2, g3]);

  assert.equal(stats.whiteOpeningFamilies.length, 1);
  assert.equal(stats.whiteOpeningFamilies[0].familyName, 'Sicilian Defense');
  assert.equal(stats.whiteOpeningFamilies[0].gamesCount, 2);
  assert.equal(stats.whiteOpeningFamilies[0].variations.length, 2);
  assert.equal(stats.whiteOpeningFamilies[0].winPct, 50);
  assert.equal(stats.whiteOpeningFamilies[0].lossPct, 50);

  assert.equal(stats.blackOpeningFamilies.length, 1);
  assert.equal(stats.blackOpeningFamilies[0].familyName, 'Italian Game');
  assert.equal(stats.blackOpeningFamilies[0].gamesCount, 1);
  assert.equal(stats.blackOpeningFamilies[0].variations[0].variationName, 'Giuoco Piano');
});

import {
  APP_DATA_RESET_VERSION,
  APP_DATA_VERSION_STORAGE_KEY,
  checkAndResetDataForNewAppVersion,
} from '../services/db';

test('checkAndResetDataForNewAppVersion wipes all old data on version update and preserves data when version matches', async () => {
  const store = new Map<string, string>([
    [APP_DATA_VERSION_STORAGE_KEY, 'old_version_v1'],
    ['lichess_active_analysis_session_v1', '{"isAnalyzing":true}'],
    ['some_stale_setting', '123'],
  ]);

  let idbCleared = false;
  let cachesCleared = false;
  let sessionCleared = false;

  const mockLocalStorage = {
    get length() {
      return store.size;
    },
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };

  const firstRun = await checkAndResetDataForNewAppVersion({
    localStorageLike: mockLocalStorage,
    sessionStorageLike: {
      clear: () => {
        sessionCleared = true;
      },
    },
    clearIndexedDbFn: async () => {
      idbCleared = true;
    },
    clearCachesFn: async () => {
      cachesCleared = true;
    },
  });

  assert.equal(firstRun.didReset, true);
  assert.equal(firstRun.hadPriorData, true);
  assert.equal(firstRun.previousVersion, 'old_version_v1');
  assert.equal(idbCleared, true);
  assert.equal(cachesCleared, true);
  assert.equal(sessionCleared, true);
  assert.equal(store.has('some_stale_setting'), false);
  assert.equal(store.get(APP_DATA_VERSION_STORAGE_KEY), APP_DATA_RESET_VERSION);

  // Subsequent load on the same version should preserve newly stored data
  store.set('new_game_setting', 'keep_me');
  idbCleared = false;
  const secondRun = await checkAndResetDataForNewAppVersion({
    localStorageLike: mockLocalStorage,
    clearIndexedDbFn: async () => {
      idbCleared = true;
    },
    clearCachesFn: async () => {},
  });

  assert.equal(secondRun.didReset, false);
  assert.equal(idbCleared, false);
  assert.equal(store.get('new_game_setting'), 'keep_me');
});

import {
  applyExplorerMove,
  buildCandidateArrowsFromLines,
  computeTerminalEvalFallback,
  shouldContinueMainLineInGame,
} from './inlineExplorerLogic';

test('applyExplorerMove handles legal moves, promotions, and rejects illegal moves', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const e4 = applyExplorerMove(startFen, 'e2e4');
  assert.ok(e4);
  assert.equal(e4.san, 'e4');
  assert.equal(e4.uci, 'e2e4');
  assert.ok(e4.fen.includes(' b '));

  const illegal = applyExplorerMove(startFen, 'e2e5');
  assert.equal(illegal, null);

  const promoFen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
  const promo = applyExplorerMove(promoFen, 'a7a8q');
  assert.ok(promo);
  assert.equal(promo.san, 'a8=Q+');
  assert.equal(promo.uci, 'a7a8q');
});

test('shouldContinueMainLineInGame matches only exact main-line UCI move at currentPly', () => {
  const moves = [{ uci: 'e2e4' }, { uci: 'c7c5' }];
  assert.equal(shouldContinueMainLineInGame(0, moves, 'e2e4'), true);
  assert.equal(shouldContinueMainLineInGame(0, moves, 'd2d4'), false);
  assert.equal(shouldContinueMainLineInGame(1, moves, 'c7c5'), true);
  assert.equal(shouldContinueMainLineInGame(2, moves, 'g1f3'), false);
});

test('buildCandidateArrowsFromLines assigns strict black/amber/blue arrows with zero green', () => {
  const arrows = buildCandidateArrowsFromLines([
    {
      multipv: 1,
      uci: 'e2e4',
      san: 'e4',
      evalText: '+0.3',
      cp: 30,
      mate: null,
      pvUci: ['e2e4'],
      pvSan: ['e4'],
    },
    {
      multipv: 2,
      uci: 'd2d4',
      san: 'd4',
      evalText: '+0.2',
      cp: 25,
      mate: null,
      pvUci: ['d2d4'],
      pvSan: ['d4'],
    },
    {
      multipv: 3,
      uci: 'c2c4',
      san: 'c4',
      evalText: '+0.2',
      cp: 18,
      mate: null,
      pvUci: ['c2c4'],
      pvSan: ['c4'],
    },
  ]);

  assert.equal(arrows.length, 3);
  const byRank = new Map(arrows.map((a) => [a.rank, a]));
  assert.equal(byRank.get(1)?.color, 'black');
  assert.equal(byRank.get(2)?.color, 'amber');
  assert.equal(byRank.get(3)?.color, 'blue');
});

test('computeTerminalEvalFallback detects White and Black checkmates accurately', () => {
  const foolsMateFen =
    'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
  const blackMatedWhite = computeTerminalEvalFallback(foolsMateFen);
  assert.equal(blackMatedWhite.cp, -10000);
  assert.equal(blackMatedWhite.mate, -1);

  const scholarsMateFen =
    'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4';
  const whiteMatedBlack = computeTerminalEvalFallback(scholarsMateFen);
  assert.equal(whiteMatedBlack.cp, 10000);
  assert.equal(whiteMatedBlack.mate, 1);
});



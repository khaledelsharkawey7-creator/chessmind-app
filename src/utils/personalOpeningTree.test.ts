import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedGame, AnalyzedMove, GameResult, PlayerColor } from '../types/chess';
import {
  buildPersonalOpeningTreeIndex,
  createInitialOpeningTreeNav,
  evaluateSpotToReview,
  formatOpeningTreeEval,
  getNavActiveSteps,
  getNavCurrentFen,
  getOpeningTreePositionView,
  INITIAL_CHESS_FEN,
  jumpNavToPly,
  playMoveOnOpeningTreeNav,
  resolveOpeningBreadcrumbForTrail,
  stepNavBack,
  stepNavForward,
} from './personalOpeningTree';
import { normalizeFenToPositionKey } from './openingKnowledge';

function makeTestGame(params: {
  gameId: string;
  userColor: PlayerColor;
  result: GameResult;
  sanMoves: string[];
  createdAt?: number;
  opponentName?: string;
  cpAfterWhiteByPly?: Record<number, number>;
  classificationByPly?: Record<number, AnalyzedMove['classification']>;
  omitMovesUsePgnOnly?: boolean;
}): AnalyzedGame {
  const chess = new Chess();
  const whiteSign = params.userColor === 'white' ? 1 : -1;
  const moves: AnalyzedMove[] = [];

  for (let i = 0; i < params.sanMoves.length; i++) {
    const fenBefore = chess.fen();
    const m = chess.move(params.sanMoves[i]);
    assert.ok(m, `Invalid test SAN move ${params.sanMoves[i]} at ply ${i + 1}`);
    const fenAfter = chess.fen();
    const ply = i + 1;
    const moveColor: PlayerColor = m.color === 'w' ? 'white' : 'black';
    const whiteCp = params.cpAfterWhiteByPly?.[ply] ?? 20;
    const userCp = whiteCp * whiteSign;
    moves.push({
      ply,
      moveNumber: Math.ceil(ply / 2),
      color: moveColor,
      isUserMove: moveColor === params.userColor,
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion ?? ''}`,
      fenBefore,
      fenAfter,
      cpBefore: 15 * whiteSign,
      cpAfter: userCp,
      mateBefore: null,
      mateAfter: null,
      cpLoss: 0,
      winBefore: 50,
      winAfter: 50,
      winLoss: 0,
      accuracy: 92,
      classification: params.classificationByPly?.[ply] ?? 'Good',
      evalSource: 'Stockfish WASM',
      clockSeconds: 300,
      timeSpentSeconds: 3,
      phase: 'opening',
      pieceInvolved: m.piece,
      moveKind: m.captured ? 'capture' : 'quiet',
      isForced: false,
      isTheory: ply <= 6,
    });
  }

  return {
    gameId: params.gameId,
    platform: 'lichess',
    timeClass: 'rapid',
    username: 'Tester',
    userColor: params.userColor,
    opponentName: params.opponentName ?? `Opp_${params.gameId}`,
    userRating: 1650,
    opponentRating: 1620,
    result: params.result,
    termination: 'normal',
    speed: 'rapid',
    createdAt: params.createdAt ?? 1700000000000,
    eco: 'D10',
    openingName: 'Slav Defense',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: chess.pgn(),
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    userAccuracy: 85,
    opponentAccuracy: 82,
    userAcpl: 28,
    opponentAcpl: 35,
    openingAccuracy15: 88,
    firstOutOfBookMove: 5,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 0,
    mistakes: 0,
    blunders: 0,
    moves: params.omitMovesUsePgnOnly ? [] : moves,
  };
}

describe('Personal Opening Tree — Transposition-Proof Index', () => {
  it('merges transpositions (1. d4 d5 2. c4 c6 === 1. d4 c6 2. c4 d5) into a single position node', () => {
    const g1 = makeTestGame({
      gameId: 'g_order_a',
      userColor: 'white',
      result: 'win',
      sanMoves: ['d4', 'd5', 'c4', 'c6', 'Nc3', 'Nf6'],
      createdAt: 1000,
      cpAfterWhiteByPly: { 5: 30 },
    });
    const g2 = makeTestGame({
      gameId: 'g_order_b',
      userColor: 'white',
      result: 'loss',
      sanMoves: ['d4', 'c6', 'c4', 'd5', 'Nc3', 'e6'],
      createdAt: 2000,
      cpAfterWhiteByPly: { 5: 10 },
    });
    const gBlack = makeTestGame({
      gameId: 'g_black_only',
      userColor: 'black',
      result: 'win',
      sanMoves: ['e4', 'c5'],
    });

    const whiteIndex = buildPersonalOpeningTreeIndex([g1, g2, gBlack], 'white');
    assert.equal(whiteIndex.totalGames, 2);

    // Compute FEN after 1. d4 d5 2. c4 c6
    const probe = new Chess();
    ['d4', 'd5', 'c4', 'c6'].forEach((m) => probe.move(m));
    const slavFen = probe.fen();

    // Also compute FEN after 1. d4 c6 2. c4 d5
    const probeTransposed = new Chess();
    ['d4', 'c6', 'c4', 'd5'].forEach((m) => probeTransposed.move(m));
    assert.equal(
      normalizeFenToPositionKey(slavFen),
      normalizeFenToPositionKey(probeTransposed.fen())
    );

    const view = getOpeningTreePositionView(whiteIndex, slavFen);
    assert.equal(view.totalGamesAtPosition, 2);
    assert.equal(view.isUserTurn, true);
    assert.equal(view.reachingGames.length, 2);
    // Most recent game first
    assert.equal(view.reachingGames[0].gameId, 'g_order_b');
    assert.equal(view.reachingGames[0].ply, 4);
    assert.equal(view.reachingGames[1].gameId, 'g_order_a');
    assert.equal(view.reachingGames[1].ply, 4);

    // Outgoing Nc3 should merge both games with avg eval (30 + 10)/2 = +20cp
    assert.equal(view.allMoves.length, 1);
    const nc3 = view.allMoves[0];
    assert.equal(nc3.san, 'Nc3');
    assert.equal(nc3.gamesCount, 2);
    assert.equal(nc3.sharePct, 100);
    assert.equal(nc3.wins, 1);
    assert.equal(nc3.losses, 1);
    assert.equal(nc3.winPct, 50);
    assert.equal(nc3.avgEvalAfterWhiteCp, 20);
    assert.deepEqual(nc3.gameIds.sort(), ['g_order_a', 'g_order_b']);
  });

  it('supports PGN-only fallback replay and respects the 24-ply cap', () => {
    const longMoves = [
      'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6',
      'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7',
      'h3', 'h6', 'Nbd2', 'Re8', 'Nf1', 'Be6', 'Ng3', 'Qd7',
      // Plies 25 & 26 should NOT be indexed beyond maxPlies=24
      'Nh4', 'Kh7',
    ];
    const g = makeTestGame({
      gameId: 'g_pgn_only',
      userColor: 'white',
      result: 'win',
      sanMoves: longMoves,
      omitMovesUsePgnOnly: true,
    });

    const idx = buildPersonalOpeningTreeIndex([g], 'white', 24);
    const chess = new Chess();
    for (let i = 0; i < 24; i++) chess.move(longMoves[i]);
    const fenAt24 = chess.fen();

    const viewAt24 = getOpeningTreePositionView(idx, fenAt24);
    assert.equal(viewAt24.totalGamesAtPosition, 1);
    // Outgoing ply 25 move (Nh4) should not be indexed
    assert.equal(viewAt24.allMoves.length, 0);
  });

  it('sorts candidates by gamesCount desc, filters by minGames, and detects leak spots', () => {
    const games: AnalyzedGame[] = [
      // 5 games playing e4 (1W 0D 4L => scoreRate 20% <= 38% => leak spot!)
      makeTestGame({ gameId: 'w1', userColor: 'white', result: 'win', sanMoves: ['e4', 'c5'] }),
      makeTestGame({ gameId: 'w2', userColor: 'white', result: 'loss', sanMoves: ['e4', 'c5'] }),
      makeTestGame({ gameId: 'w3', userColor: 'white', result: 'loss', sanMoves: ['e4', 'e5'] }),
      makeTestGame({ gameId: 'w4', userColor: 'white', result: 'loss', sanMoves: ['e4', 'e6'] }),
      makeTestGame({ gameId: 'w5', userColor: 'white', result: 'loss', sanMoves: ['e4', 'c6'] }),
      // 3 games playing d4 (3W 0D 0L => strong!)
      makeTestGame({ gameId: 'w6', userColor: 'white', result: 'win', sanMoves: ['d4', 'd5'] }),
      makeTestGame({ gameId: 'w7', userColor: 'white', result: 'win', sanMoves: ['d4', 'Nf6'] }),
      makeTestGame({ gameId: 'w8', userColor: 'white', result: 'win', sanMoves: ['d4', 'd5'] }),
      // 1 game playing c4
      makeTestGame({ gameId: 'w9', userColor: 'white', result: 'draw', sanMoves: ['c4', 'e5'] }),
    ];

    const idx = buildPersonalOpeningTreeIndex(games, 'white');
    const allView = getOpeningTreePositionView(idx, INITIAL_CHESS_FEN, 1);
    assert.deepEqual(
      allView.filteredMoves.map((m) => [m.san, m.gamesCount]),
      [
        ['e4', 5],
        ['d4', 3],
        ['c4', 1],
      ]
    );
    assert.equal(allView.filteredMoves[0].isSpotToReview, true);
    assert.equal(allView.filteredMoves[0].spotToReviewReason, 'low_win_rate');
    assert.equal(allView.filteredMoves[1].isSpotToReview, false);

    // Filter >= 3
    const min3View = getOpeningTreePositionView(idx, INITIAL_CHESS_FEN, 3);
    assert.deepEqual(
      min3View.filteredMoves.map((m) => m.san),
      ['e4', 'd4']
    );
    assert.equal(min3View.hiddenByFilterCount, 1);

    // Filter >= 5
    const min5View = getOpeningTreePositionView(idx, INITIAL_CHESS_FEN, 5);
    assert.deepEqual(
      min5View.filteredMoves.map((m) => m.san),
      ['e4']
    );
    assert.equal(min5View.hiddenByFilterCount, 2);
  });

  it('flags frequent user mistakes/blunders even when win rate is above 38%', () => {
    const res = evaluateSpotToReview({
      gamesCount: 4,
      scoreRate: 50,
      mistakeBlunderCount: 2,
      isUserTurn: true,
    });
    assert.equal(res.isSpotToReview, true);
    assert.equal(res.reason, 'frequent_mistakes');

    // Does NOT flag when sample < 4
    const smallSample = evaluateSpotToReview({
      gamesCount: 3,
      scoreRate: 0,
      mistakeBlunderCount: 3,
      isUserTurn: true,
    });
    assert.equal(smallSample.isSpotToReview, false);
  });

  it('correctly distinguishes Your Moves vs Opponent Replies for Black repertoire', () => {
    const games = [
      makeTestGame({
        gameId: 'b1',
        userColor: 'black',
        result: 'win',
        sanMoves: ['e4', 'c5', 'Nf3', 'd6'],
        cpAfterWhiteByPly: { 2: -15 },
      }),
    ];
    const blackIdx = buildPersonalOpeningTreeIndex(games, 'black');
    const rootView = getOpeningTreePositionView(blackIdx, INITIAL_CHESS_FEN);
    assert.equal(rootView.isUserTurn, false); // White moves first => Opponent Replies
    assert.equal(rootView.allMoves[0].san, 'e4');

    const afterE4View = getOpeningTreePositionView(
      blackIdx,
      rootView.allMoves[0].fenAfter
    );
    assert.equal(afterE4View.isUserTurn, true); // Black's turn => Your Moves
    assert.equal(afterE4View.allMoves[0].san, 'c5');
    assert.equal(afterE4View.allMoves[0].avgEvalAfterWhiteCp, -15);
  });
});

describe('Personal Opening Tree — Navigation, Breadcrumbs & Formatting', () => {
  it('supports play, step back, step forward, branch overwrite, and jumpToPly', () => {
    let nav = createInitialOpeningTreeNav();
    assert.equal(getNavCurrentFen(nav), INITIAL_CHESS_FEN);

    nav = playMoveOnOpeningTreeNav(nav, { san: 'e4' })!;
    nav = playMoveOnOpeningTreeNav(nav, { san: 'c5' })!;
    nav = playMoveOnOpeningTreeNav(nav, { san: 'Nc3' })!;
    assert.equal(nav.cursor, 3);
    assert.deepEqual(
      getNavActiveSteps(nav).map((s) => s.san),
      ['e4', 'c5', 'Nc3']
    );

    // Step back twice, then step forward preserves Nc3
    nav = stepNavBack(nav);
    nav = stepNavBack(nav);
    assert.equal(nav.cursor, 1);
    nav = stepNavForward(nav);
    assert.equal(nav.cursor, 2);
    assert.equal(nav.steps.length, 3);

    // Jump to ply 1 then play a different move (e5) trims old branch
    nav = jumpNavToPly(nav, 1);
    nav = playMoveOnOpeningTreeNav(nav, { uci: 'e7e5' })!;
    assert.equal(nav.cursor, 2);
    assert.deepEqual(
      getNavActiveSteps(nav).map((s) => s.san),
      ['e4', 'e5']
    );
  });

  it('resolves bilingual Arabic and English opening breadcrumbs cleanly without language leaks', () => {
    let nav = createInitialOpeningTreeNav();
    const startAr = resolveOpeningBreadcrumbForTrail({
      activeSteps: [],
      currentFen: INITIAL_CHESS_FEN,
      language: 'ar',
    });
    assert.equal(startAr.isStartPosition, true);
    assert.equal(startAr.name, 'الوضع الابتدائي');

    const startEn = resolveOpeningBreadcrumbForTrail({
      activeSteps: [],
      currentFen: INITIAL_CHESS_FEN,
      language: 'en',
    });
    assert.equal(startEn.name, 'Starting Position');

    // Play Slav Defense via transposed order 1. d4 c6 2. c4 d5
    nav = playMoveOnOpeningTreeNav(nav, { san: 'd4' })!;
    nav = playMoveOnOpeningTreeNav(nav, { san: 'c6' })!;
    nav = playMoveOnOpeningTreeNav(nav, { san: 'c4' })!;
    nav = playMoveOnOpeningTreeNav(nav, { san: 'd5' })!;

    const slavEn = resolveOpeningBreadcrumbForTrail({
      activeSteps: getNavActiveSteps(nav),
      currentFen: getNavCurrentFen(nav),
      language: 'en',
    });
    assert.match(slavEn.name, /Slav/i);
    assert.equal(/[\u0600-\u06FF]/.test(slavEn.name), false);

    const slavAr = resolveOpeningBreadcrumbForTrail({
      activeSteps: getNavActiveSteps(nav),
      currentFen: getNavCurrentFen(nav),
      language: 'ar',
    });
    assert.ok(slavAr.name.length > 0);
    assert.equal(/[\u0600-\u06FF]/.test(slavAr.name), true);
  });

  it('formats White-perspective eval cleanly', () => {
    assert.equal(formatOpeningTreeEval(null), '—');
    assert.equal(formatOpeningTreeEval(0), '0.0');
    assert.equal(formatOpeningTreeEval(3), '0.0');
    assert.equal(formatOpeningTreeEval(35), '+0.3');
    assert.equal(formatOpeningTreeEval(-124), '-1.2');
  });
});

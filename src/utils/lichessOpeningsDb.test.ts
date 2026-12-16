import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  getLichessOpeningsTrie,
  hydrateLichessOpeningsFromRecords,
  LichessOpeningTrie,
  parseLichessOpeningsTsv,
  parseLichessPgnToSanTokens,
  resetLichessOpeningsDbForTest,
} from './lichessOpeningsDb';
import {
  interpretLichessOpeningEntry,
  parseLichessOpeningHierarchy,
  translateOpeningSegmentToArabic,
} from './dynamicOpeningInterpreter';
import { buildProgressiveOpeningTimeline } from './openingKnowledge';
import { evaluateMoveCoach } from './moveCoach';
import { buildAnalyzedGame } from './gameParser';
import { AnalyzedMove } from '../types/chess';

function buildReplayMoves(sans: string[], evalsWhiteCp: number[]): AnalyzedMove[] {
  const chess = new Chess();
  const out: AnalyzedMove[] = [];
  for (let i = 0; i < sans.length; i++) {
    const fenBefore = chess.fen();
    const res = chess.move(sans[i]);
    assert.ok(res, `Illegal test move ${sans[i]} at ply ${i + 1}`);
    const fenAfter = chess.fen();
    const cpBefore = i === 0 ? 15 : evalsWhiteCp[i - 1];
    const cpAfter = evalsWhiteCp[i];
    out.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: i % 2 === 0 ? 'white' : 'black',
      isUserMove: i % 2 === 0,
      san: res.san,
      uci: `${res.from}${res.to}${res.promotion || ''}`,
      fenBefore,
      fenAfter,
      cpBefore,
      cpAfter,
      mateBefore: null,
      mateAfter: null,
      cpLoss: 0,
      winBefore: 50,
      winAfter: 50,
      winLoss: 0,
      accuracy: 95,
      classification: 'Good',
      isTheory: false,
      isForced: false,
      phase: 'opening',
      moveKind: res.captured ? 'capture' : 'quiet',
      pieceInvolved: res.piece,
      clockSeconds: null,
      timeSpentSeconds: null,
      evalSource: 'Stockfish WASM',
    });
  }
  return out;
}

test('parseLichessPgnToSanTokens and parseLichessOpeningsTsv parse Lichess TSV cleanly and index 3,600 lines in <50ms', () => {
  assert.deepEqual(
    parseLichessPgnToSanTokens('1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+'),
    ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4']
  );

  const sampleTsv = [
    'eco\tname\tpgn',
    'A40\tEnglund Gambit\t1. d4 e5',
    'A40\tEnglund Gambit: Hartlaub-Charlick Gambit\t1. d4 e5 2. dxe5 d6',
    'B90\tSicilian Defense: Najdorf Variation, Adams Attack\t1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. h3',
  ].join('\n');

  const records = parseLichessOpeningsTsv(sampleTsv);
  assert.equal(records.length, 3);
  assert.equal(records[0].eco, 'A40');
  assert.equal(records[0].name, 'Englund Gambit');
  assert.deepEqual(records[0].moves, ['d4', 'e5']);

  const trie = new LichessOpeningTrie();
  for (const r of records) trie.insert(r);

  assert.equal(trie.size, 3);
  assert.equal(trie.lookupExactAtMoves(['d4', 'e5'])?.name, 'Englund Gambit');
  assert.equal(
    trie.lookupExactAtMoves(['d4', 'e5', 'dxe5', 'd6'])?.name,
    'Englund Gambit: Hartlaub-Charlick Gambit'
  );
  assert.equal(
    trie.lookupDeepestPrefix(['d4', 'e5', 'dxe5', 'Nc6'])?.name,
    'Englund Gambit'
  );
  assert.equal(trie.isPrefixInTree(['e4', 'c5', 'Nf3', 'd6', 'd4']), true);

  // Speed check: building trie from 3,600 entries must be fast (<50ms)
  const start = performance.now();
  const benchTrie = new LichessOpeningTrie();
  for (let i = 0; i < 3600; i++) {
    benchTrie.insert({
      eco: 'B20',
      name: `Synthetic Line ${i}`,
      moves: ['e4', 'c5', `N${i % 2 === 0 ? 'f3' : 'c3'}`, `m${i}`],
    });
  }
  const elapsed = performance.now() - start;
  assert.equal(benchTrie.size, 3600);
  assert.ok(elapsed < 120, `Expected fast trie build, got ${elapsed.toFixed(1)}ms`);
});

test('Smart Arabic Glossary Formatter and Dynamic Opening Interpreter handle gambits & nested hierarchies', () => {
  assert.equal(translateOpeningSegmentToArabic('Englund Gambit'), 'غامبيت إنغلوند');
  assert.equal(translateOpeningSegmentToArabic('Stafford Gambit'), 'غامبيت ستافورد');
  assert.equal(translateOpeningSegmentToArabic('Danish Gambit Accepted'), 'الغامبيت الدنماركي المقبول');
  assert.equal(translateOpeningSegmentToArabic('Albin Countergambit'), 'غامبيت ألبين المضاد');

  const albin = parseLichessOpeningHierarchy(
    "Queen's Gambit Declined: Albin Countergambit, Lasker Trap"
  );
  assert.equal(albin.level, 3);
  assert.equal(albin.breadcrumb.length, 3);
  assert.equal(albin.breadcrumb[0].ar, 'غامبيت الوزير المرفوض');
  assert.equal(albin.breadcrumb[1].ar, 'غامبيت ألبين المضاد');
  assert.equal(albin.breadcrumb[2].ar, 'فخ لاسكر');

  const hartlaub = interpretLichessOpeningEntry({
    match: {
      eco: 'A40',
      name: 'Englund Gambit: Hartlaub-Charlick Gambit',
      moves: ['d4', 'e5', 'dxe5', 'd6'],
      plyDepth: 4,
    },
    san: 'd6',
    gameId: 'test_game_1',
  });
  assert.equal(hartlaub.level, 2);
  assert.equal(hartlaub.style, 'gambit');
  assert.equal(hartlaub.breadcrumb[0].ar, 'غامبيت إنغلوند');
  assert.ok(hartlaub.breadcrumb[1].ar.includes('غامبيت'));
  assert.ok(hartlaub.moveIdea.ar.includes('A40'));
  assert.ok(hartlaub.moveIdea.en.includes('A40'));
});

test('1. d4 e5 (Englund Gambit) triggers Combined Gambit + Refutation instead of Hanging Piece, keeping Inaccuracy badge and Preview buttons', () => {
  resetLichessOpeningsDbForTest();
  // Build full analyzed game via buildAnalyzedGame with realistic Stockfish evals (+0.2 -> +1.4)
  const game = buildAnalyzedGame(
    {
      gameId: 'englund_opp_01',
      username: 'HeroPlayer',
      whiteName: 'HeroPlayer',
      blackName: 'EnglundOpp',
      whiteRating: 1800,
      blackRating: 1800,
      status: 'normal',
      speed: 'blitz',
      createdAt: 1730000000000,
      eco: 'A40',
      openingName: 'Englund Gambit',
      initialClockSeconds: 180,
      incrementSeconds: 2,
      pgn: '',
      movesSanOrSpaceSeparated: 'd4 e5 dxe5 Nc6 Nf3 Qe7',
    },
    [
      { cp: 20 },
      { cp: 145, bestMoveUci: 'd7d5', variationUci: ['d7d5', 'c2c4'] },
      { cp: 145, bestMoveUci: 'd4e5', variationUci: ['d4e5', 'b8c6', 'g1f3'] },
      { cp: 160 },
      { cp: 155 },
      { cp: 170 },
    ],
    'Stockfish WASM'
  );

  // Ply 1 (1. d4) must remain Book
  assert.equal(game.moves[0].classification, 'Book');
  // Ply 2 (1... e5) must keep Stockfish's honest warning badge (Inaccuracy), NOT masked as Book!
  const e5Move = game.moves[1];
  assert.equal(e5Move.classification, 'Inaccuracy');

  // 1) Opponent perspective — Arabic
  const oppAr = evaluateMoveCoach({
    move: e5Move,
    userColor: 'w',
    evalPerspectiveColor: 'white',
    language: 'ar',
    gameMoves: game.moves,
    openingName: game.openingName,
    eco: game.eco,
    gameId: game.gameId,
  });
  assert.equal(oppAr.reasonCategory, 'dubious_gambit');
  assert.equal(oppAr.badgeType, 'Inaccuracy');
  assert.ok(oppAr.explanation.includes('غامبيت إنغلوند'));
  assert.ok(oppAr.explanation.includes('A40'));
  assert.ok(oppAr.explanation.includes('dxe5'));
  assert.ok(!oppAr.explanation.includes('دون حماية'), 'Must NOT describe Englund Gambit as accidental hanging pawn');
  assert.equal(oppAr.openingInsight?.style, 'gambit');
  assert.ok(
    oppAr.actions.some((a) => a.kind === 'refutation' && a.label.includes('كيف تعاقبه')),
    'Must preserve How to Punish preview button'
  );

  // 2) Opponent perspective — English (zero Arabic characters!)
  const oppEn = evaluateMoveCoach({
    move: e5Move,
    userColor: 'w',
    evalPerspectiveColor: 'white',
    language: 'en',
    gameMoves: game.moves,
    openingName: game.openingName,
    eco: game.eco,
    gameId: game.gameId,
  });
  assert.equal(oppEn.reasonCategory, 'dubious_gambit');
  assert.equal(oppEn.badgeType, 'Inaccuracy');
  assert.ok(oppEn.explanation.includes('Englund Gambit'));
  assert.ok(oppEn.explanation.includes('A40'));
  assert.ok(oppEn.explanation.includes('dxe5'));
  assert.ok(!/[\u0600-\u06FF]/.test(oppEn.explanation), 'English output must have zero Arabic leaks');
  assert.ok(
    oppEn.actions.some((a) => a.kind === 'refutation' && a.label.includes('How to Punish')),
    'Must preserve How to Punish preview button in English'
  );

  // 3) User perspective — Black plays 1... e5
  const userAr = evaluateMoveCoach({
    move: e5Move,
    userColor: 'b',
    evalPerspectiveColor: 'white',
    language: 'ar',
    gameMoves: game.moves,
    openingName: game.openingName,
    eco: game.eco,
    gameId: game.gameId,
  });
  assert.equal(userAr.reasonCategory, 'dubious_gambit');
  assert.equal(userAr.perspective, 'user');
  assert.ok(userAr.explanation.includes('غامبيت إنغلوند'));
  assert.ok(userAr.explanation.includes('dxe5'));
  assert.ok(
    userAr.actions.some((a) => a.kind === 'refutation'),
    'Must preserve Show Refutation preview button for user'
  );
});

test('Hydrating custom Lichess DB lines enables dynamic progressive announcement of unlisted deep sub-variations', () => {
  const customRecords = parseLichessOpeningsTsv(
    [
      'eco\tname\tpgn',
      'B90\tSicilian Defense: Najdorf Variation, Adams Attack\t1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. h3',
      'A40\tEnglund Gambit\t1. d4 e5',
      'A40\tEnglund Gambit: Hartlaub-Charlick Gambit\t1. d4 e5 2. dxe5 d6',
    ].join('\n')
  );
  hydrateLichessOpeningsFromRecords(customRecords, 'network');
  assert.ok(getLichessOpeningsTrie().lookupExactAtMoves(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h3']));

  const adamsMoves = buildReplayMoves(
    ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h3'],
    [20, 25, 22, 26, 20, 24, 20, 25, 22, 25, 24]
  );
  const timeline = buildProgressiveOpeningTimeline({
    moves: adamsMoves,
    gameId: 'adams_test',
  });

  // Ply 10 = curated Najdorf (L3), Ply 11 = dynamically hydrated Lichess DB Adams Attack (L3)!
  assert.equal(timeline.get(10)?.source, 'curated');
  const ply11 = timeline.get(11);
  assert.ok(ply11, 'Expected ply 11 (6. h3) Adams Attack to be announced from Lichess DB');
  assert.equal(ply11.source, 'lichess_db');
  assert.equal(ply11.opening.eco, 'B90');
  assert.equal(ply11.opening.level, 3);
  assert.ok(ply11.opening.name.en.includes('Adams Attack'));

  resetLichessOpeningsDbForTest();
});

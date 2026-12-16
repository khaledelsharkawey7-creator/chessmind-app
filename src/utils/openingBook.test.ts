import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyBookPliesByPrefix,
  isOpeningBookPrefix,
  OPENING_BOOK_PREFIX_SET,
} from './openingBook';
import { buildAnalyzedGame, parseMultiGamePgnText } from './gameParser';
import { computeEvalBarDisplay } from '../components/EvaluationBar';
import { cpToWinPercentage } from './lilaFormulas';

test('fundamental opening replies (1...c5, e5, e6, c6, d5, Nf6, etc.) are always classified as Book regardless of eval wiggle', () => {
  const e4Replies = ['c5', 'e5', 'e6', 'c6', 'd5', 'Nf6', 'd6', 'g6'];
  for (const reply of e4Replies) {
    assert.equal(
      isOpeningBookPrefix(['e4', reply]),
      true,
      `Expected 1.e4 ${reply} to be in ECO opening theory tree`
    );

    const game = buildAnalyzedGame(
      {
        gameId: `book_e4_${reply}`,
        username: 'BlackPlayer',
        whiteName: 'WhitePlayer',
        blackName: 'BlackPlayer',
        whiteRating: 1600,
        blackRating: 1600,
        status: 'normal',
        speed: 'rapid',
        createdAt: 1730000000000,
        eco: 'B20',
        openingName: 'Test Opening',
        initialClockSeconds: 600,
        incrementSeconds: 0,
        pgn: '',
        movesSanOrSpaceSeparated: `e4 ${reply}`,
      },
      // Deliberately give a 65cp swing that previously broke the old <=35cp heuristic!
      [{ cp: 10 }, { cp: 75 }],
      'Stockfish WASM'
    );

    assert.equal(game.moves[0].isTheory, true, `1.e4 should be theory`);
    assert.equal(game.moves[0].classification, 'Book', `1.e4 should be Book`);
    assert.equal(game.moves[1].isTheory, true, `1...${reply} should be theory`);
    assert.equal(
      game.moves[1].classification,
      'Book',
      `1...${reply} must be classified as Book, not Good`
    );
  }

  const d4Replies = ['d5', 'Nf6', 'e6', 'f5', 'g6', 'c5'];
  for (const reply of d4Replies) {
    assert.equal(
      isOpeningBookPrefix(['d4', reply]),
      true,
      `Expected 1.d4 ${reply} to be in ECO opening theory tree`
    );
  }

  // Also check 1.c4 and 1.Nf3 fundamental replies
  assert.equal(isOpeningBookPrefix(['c4', 'e5']), true);
  assert.equal(isOpeningBookPrefix(['c4', 'c5']), true);
  assert.equal(isOpeningBookPrefix(['Nf3', 'd5']), true);
  assert.equal(isOpeningBookPrefix(['Nf3', 'Nf6']), true);
  assert.ok(OPENING_BOOK_PREFIX_SET.size >= 400);
});

test('classifyBookPliesByPrefix marks every ply Book from ply 1 until first out-of-book move and never re-enters Book afterward', () => {
  // Sicilian Najdorf mainline up to 6.Be3, then early sideline 6...h5? (out-of-book)
  const moves = [
    'e4', 'c5',
    'Nf3', 'd6',
    'd4', 'cxd4',
    'Nxd4', 'Nf6',
    'Nc3', 'a6',
    'Be3', 'h5', // ply 12 deviates
    'f3', 'e5',
  ];
  const flags = classifyBookPliesByPrefix(moves);
  assert.deepEqual(
    flags.slice(0, 11),
    Array(11).fill(true),
    'Plies 1..11 of Sicilian Najdorf should all be Book'
  );
  assert.equal(flags[11], false, 'Ply 12 (6...h5) is the first out-of-book move');
  assert.equal(flags[12], false, 'Ply 13 must stay out-of-book');
  assert.equal(flags[13], false, 'Ply 14 must stay out-of-book');

  // Immediate deviation on ply 2 (1.e4 f6??) stops Book at ply 2
  const earlyDev = classifyBookPliesByPrefix(['e4', 'f6', 'd4', 'g5', 'Qh5#']);
  assert.deepEqual(earlyDev, [true, false, false, false, false]);

  // Check symbols (+ / #) are stripped cleanly during prefix matching (Moscow Sicilian 3.Bb5+)
  const withChecks = classifyBookPliesByPrefix([
    'e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7',
  ]);
  assert.deepEqual(withChecks, Array(8).fill(true));
});

test('buildAnalyzedGame records accurate firstOutOfBookMove and evaluates blunders right after book exit', () => {
  const game = buildAnalyzedGame(
    {
      gameId: 'fried_liver_check',
      username: 'BlackUser',
      whiteName: 'WhiteUser',
      blackName: 'BlackUser',
      whiteRating: 1650,
      blackRating: 1650,
      status: 'normal',
      speed: 'blitz',
      createdAt: 1730000000000,
      eco: 'C57',
      openingName: 'Italian Game: Two Knights Defense',
      initialClockSeconds: 180,
      incrementSeconds: 2,
      pgn: '',
      movesSanOrSpaceSeparated: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5 Nxf7',
    },
    [
      { cp: 25 },
      { cp: 22 },
      { cp: 28 },
      { cp: 30 },
      { cp: 25 },
      { cp: 20 },
      { cp: 10 },
      { cp: 450 },
      { cp: 445 },
    ],
    'Stockfish WASM'
  );

  // Plies 1..7 (1.e4 through 4.Ng5) are Book
  for (let i = 0; i < 7; i++) {
    assert.equal(game.moves[i].classification, 'Book', `Ply ${i + 1} (${game.moves[i].san}) must be Book`);
  }
  // Ply 8 (4...Bc5??) is out-of-book and classified as Blunder
  assert.equal(game.moves[7].isTheory, false);
  assert.equal(game.moves[7].classification, 'Blunder');
  // Ply 9 (5.Nxf7) stays out-of-book
  assert.equal(game.moves[8].isTheory, false);
  assert.equal(game.firstOutOfBookMove, 4);
});

test('Lichess Win% sigmoid curve keeps small opening edges (+0.4 to +0.7) gently in 53.5%-57% (never 65%+)', () => {
  const exactFormula = (cp: number) =>
    50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

  for (const cp of [-70, -40, 0, 40, 50, 70, 100, 300]) {
    const winPct = cpToWinPercentage(cp, null);
    assert.ok(
      Math.abs(winPct - exactFormula(cp)) < 1e-9,
      `cp=${cp} must match exact Lichess Win% sigmoid`
    );
  }

  const plus04 = computeEvalBarDisplay(40, null);
  const plus05 = computeEvalBarDisplay(50, null);
  const plus07 = computeEvalBarDisplay(70, null);

  assert.equal(plus04.label, '+0.4');
  assert.ok(plus04.whiteFillPct >= 53.5 && plus04.whiteFillPct <= 54.5, `Got ${plus04.whiteFillPct}`);

  assert.equal(plus05.label, '+0.5');
  assert.ok(plus05.whiteFillPct >= 54.0 && plus05.whiteFillPct <= 55.0, `Got ${plus05.whiteFillPct}`);

  assert.equal(plus07.label, '+0.7');
  assert.ok(plus07.whiteFillPct >= 56.0 && plus07.whiteFillPct <= 57.0, `Got ${plus07.whiteFillPct}`);
});

test('PGN parser preserves negative mate annotations ([#eval #-N]) without shifting ply indices', () => {
  const pgn = `[Event "Test"]
[White "W"]
[Black "B"]
[Result "0-1"]

1. f3 { [%eval -0.60] } 1... e5 { [%eval -0.55] } 2. g4 { [%eval #-1] } 2... Qh4# { [%eval #-1] } 0-1`;

  const parsed = parseMultiGamePgnText(pgn, 'W');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].lichessPlyEvals?.length, 4);
  assert.equal(parsed[0].lichessPlyEvals?.[0].cp, -60);
  assert.equal(parsed[0].lichessPlyEvals?.[1].cp, -55);
  assert.equal(parsed[0].lichessPlyEvals?.[2].mate, -1);
  assert.equal(parsed[0].lichessPlyEvals?.[3].mate, -1);
});

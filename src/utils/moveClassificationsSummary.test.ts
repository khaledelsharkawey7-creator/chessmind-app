import test from 'node:test';
import assert from 'node:assert/strict';
import { AnalyzedGame, AnalyzedMove, MoveClassification } from '../types/chess';
import {
  computeMoveClassificationsSummary,
  formatClassificationPercentage,
  mapClassificationToSummaryBucket,
} from './moveClassificationsSummary';

function makeMove(
  ply: number,
  classification: MoveClassification,
  isUserMove: boolean,
  color: 'white' | 'black' = isUserMove ? 'white' : 'black'
): AnalyzedMove {
  return {
    ply,
    moveNumber: Math.ceil(ply / 2),
    color,
    isUserMove,
    san: 'e4',
    uci: 'e2e4',
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    cpBefore: 20,
    cpAfter: 20,
    mateBefore: null,
    mateAfter: null,
    cpLoss: 0,
    winBefore: 50,
    winAfter: 50,
    winLoss: 0,
    accuracy: 95,
    classification,
    evalSource: 'Stockfish WASM',
    clockSeconds: null,
    timeSpentSeconds: null,
    phase: 'middlegame',
    pieceInvolved: 'p',
    moveKind: 'quiet',
    isForced: classification === 'Forced',
    isTheory: classification === 'Book',
  };
}

function makeGame(
  gameId: string,
  moves: AnalyzedMove[],
  overrides: Partial<AnalyzedGame> = {}
): AnalyzedGame {
  return {
    gameId,
    platform: overrides.platform ?? 'lichess',
    timeClass: overrides.timeClass ?? 'rapid',
    username: 'tester',
    userColor: overrides.userColor ?? 'white',
    opponentName: 'opponent',
    userRating: 1600,
    opponentRating: 1600,
    result: 'win',
    termination: 'normal',
    speed: overrides.timeClass ?? 'rapid',
    createdAt: overrides.createdAt ?? Date.now(),
    eco: 'C50',
    openingName: 'Italian Game',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '',
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    userAccuracy: 85,
    opponentAccuracy: 80,
    userAcpl: 25,
    opponentAcpl: 35,
    openingAccuracy15: 90,
    firstOutOfBookMove: 4,
    reachedPlus2: true,
    convertedPlus2: true,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 1,
    mistakes: 1,
    blunders: 1,
    moves,
  };
}

test('computeMoveClassificationsSummary returns 6 zeroed buckets for empty input', () => {
  const summary = computeMoveClassificationsSummary([]);
  assert.equal(summary.totalClassifiedMoves, 0);
  assert.equal(summary.totalUserMoves, 0);
  assert.equal(summary.analyzedGamesCount, 0);
  assert.equal(summary.buckets.length, 6);
  assert.deepEqual(
    summary.buckets.map((b) => [b.key, b.count, b.percentage]),
    [
      ['great', 0, 0],
      ['best', 0, 0],
      ['good', 0, 0],
      ['inaccuracy', 0, 0],
      ['mistake', 0, 0],
      ['blunder', 0, 0],
    ]
  );
});

test('aggregates strictly user moves across games, rolls Excellent into Good, and excludes Book/Forced from 6-bucket shares', () => {
  const game1 = makeGame('g1', [
    makeMove(1, 'Book', true),
    makeMove(2, 'Blunder', false), // opponent blunder must be ignored
    makeMove(3, 'Forced', true),
    makeMove(4, 'Great', false), // opponent great move must be ignored
    makeMove(5, 'Great', true),
    makeMove(7, 'Best', true),
    makeMove(9, 'Best', true),
    makeMove(11, 'Excellent', true),
    makeMove(13, 'Good', true),
    makeMove(15, 'Inaccuracy', true),
    makeMove(17, 'Mistake', true),
    makeMove(19, 'Blunder', true),
  ]);

  const game2 = makeGame(
    'g2',
    [
      makeMove(1, 'Best', true),
      makeMove(3, 'Excellent', true),
    ],
    { platform: 'chess.com', timeClass: 'blitz' }
  );

  // Unanalyzed game (no moves) should not increment analyzedGamesCount
  const unanalyzed = makeGame('g3', []);

  const summary = computeMoveClassificationsSummary([game1, game2, unanalyzed]);

  assert.equal(summary.analyzedGamesCount, 2);
  assert.equal(summary.totalUserMoves, 12);
  assert.equal(summary.excludedBookOrForced, 2);
  assert.equal(summary.totalClassifiedMoves, 10);

  assert.deepEqual(summary.counts, {
    great: 1,
    best: 3,
    good: 3, // 2 Excellent + 1 Good
    inaccuracy: 1,
    mistake: 1,
    blunder: 1,
  });

  // Exact percentages out of 10 classified moves
  assert.deepEqual(
    summary.buckets.map((b) => [b.key, b.percentage]),
    [
      ['great', 10],
      ['best', 30],
      ['good', 30],
      ['inaccuracy', 10],
      ['mistake', 10],
      ['blunder', 10],
    ]
  );

  // Filtering to chess.com only immediately reflects 0 Great moves
  const chessComOnly = computeMoveClassificationsSummary([game2]);
  assert.equal(chessComOnly.counts.great, 0);
  assert.equal(chessComOnly.counts.best, 1);
  assert.equal(chessComOnly.counts.good, 1);
  assert.equal(chessComOnly.totalClassifiedMoves, 2);
  assert.equal(chessComOnly.buckets[0].percentage, 0);
  assert.equal(chessComOnly.buckets[1].percentage, 50);
  assert.equal(chessComOnly.buckets[2].percentage, 50);
});

test('mapClassificationToSummaryBucket handles case variations and unknown values safely', () => {
  assert.equal(mapClassificationToSummaryBucket('Great'), 'great');
  assert.equal(mapClassificationToSummaryBucket('great_move'), 'great');
  assert.equal(mapClassificationToSummaryBucket('BEST'), 'best');
  assert.equal(mapClassificationToSummaryBucket('Excellent'), 'good');
  assert.equal(mapClassificationToSummaryBucket('Good'), 'good');
  assert.equal(mapClassificationToSummaryBucket('Inaccuracy'), 'inaccuracy');
  assert.equal(mapClassificationToSummaryBucket('Mistake'), 'mistake');
  assert.equal(mapClassificationToSummaryBucket('Blunder'), 'blunder');
  assert.equal(mapClassificationToSummaryBucket('Book'), null);
  assert.equal(mapClassificationToSummaryBucket('Forced'), null);
  assert.equal(mapClassificationToSummaryBucket(undefined), null);
});

test('formatClassificationPercentage formats zero, tiny, integer, and fractional percentages cleanly', () => {
  assert.equal(formatClassificationPercentage(0), '0%');
  assert.equal(formatClassificationPercentage(-1), '0%');
  assert.equal(formatClassificationPercentage(0.04), '<0.1%');
  assert.equal(formatClassificationPercentage(25), '25%');
  assert.equal(formatClassificationPercentage(24.96), '25%');
  assert.equal(formatClassificationPercentage(14.34), '14.3%');
  assert.equal(formatClassificationPercentage(100), '100%');
});

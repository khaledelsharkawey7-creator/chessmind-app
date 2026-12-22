import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferRatedFromPgn,
  matchesRatedFilter,
} from './ratedFilter';
import {
  buildAnalyzedGame,
  parseLichessNdjsonObject,
  parseMultiGamePgnText,
} from './gameParser';
import { adaptChessComGameObject } from '../services/chessComApi';
import { buildLichessGamesApiUrl } from '../services/lichessApi';
import { normalizeLegacyAnalyzedGame } from '../services/db';

test('buildLichessGamesApiUrl encodes rated parameter according to ratedFilter', () => {
  const defaultUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 20,
    speeds: ['rapid'],
    color: 'all',
    periodDays: 'all',
    stockfishDepth: 14,
  });
  assert.equal(defaultUrl.includes('rated='), false);

  const allUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 20,
    speeds: ['rapid'],
    color: 'all',
    ratedFilter: 'all',
    periodDays: 'all',
    stockfishDepth: 14,
  });
  assert.equal(allUrl.includes('rated='), false);

  const ratedUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 20,
    speeds: ['rapid'],
    color: 'all',
    ratedFilter: 'rated',
    periodDays: 'all',
    stockfishDepth: 14,
  });
  assert.equal(ratedUrl.includes('rated=true'), true);

  const unratedUrl = buildLichessGamesApiUrl({
    username: 'TestUser',
    maxGames: 20,
    speeds: ['rapid'],
    color: 'all',
    ratedFilter: 'unrated',
    periodDays: 'all',
    stockfishDepth: 14,
  });
  assert.equal(unratedUrl.includes('rated=false'), true);
});

test('parseLichessNdjsonObject and buildAnalyzedGame preserve boolean rated flag', () => {
  const ratedRaw = parseLichessNdjsonObject(
    {
      id: 'lich1',
      rated: true,
      speed: 'rapid',
      status: 'resign',
      winner: 'white',
      createdAt: 1730000000000,
      players: {
        white: { user: { name: 'Hero' }, rating: 1600 },
        black: { user: { name: 'Opp' }, rating: 1580 },
      },
      moves: 'e4 e5 Nf3 Nc6',
      clock: { initial: 600, increment: 0 },
    },
    'Hero'
  );
  assert.equal(ratedRaw?.rated, true);

  const unratedRaw = parseLichessNdjsonObject(
    {
      id: 'lich2',
      rated: false,
      speed: 'rapid',
      status: 'resign',
      winner: 'black',
      createdAt: 1730000010000,
      players: {
        white: { user: { name: 'Hero' }, rating: 1600 },
        black: { user: { name: 'Opp' }, rating: 1580 },
      },
      moves: 'e4 e5 Nf3 Nc6',
      clock: { initial: 600, increment: 0 },
    },
    'Hero'
  );
  assert.equal(unratedRaw?.rated, false);

  const analyzedRated = buildAnalyzedGame(ratedRaw!, [], 'Stockfish WASM');
  const analyzedUnrated = buildAnalyzedGame(unratedRaw!, [], 'Stockfish WASM');
  assert.equal(analyzedRated.rated, true);
  assert.equal(analyzedUnrated.rated, false);
});

test('adaptChessComGameObject preserves explicit rated boolean', () => {
  const ratedGame = adaptChessComGameObject(
    {
      url: 'https://www.chess.com/game/live/10001',
      time_class: 'rapid',
      time_control: '600',
      end_time: 1730000000,
      rated: true,
      rules: 'chess',
      white: { username: 'Hero', rating: 1550, result: 'win' },
      black: { username: 'Opp', rating: 1540, result: 'resigned' },
      pgn: '[Event "Live Chess"]\n1. e4 e5 1-0',
    },
    'Hero'
  );
  assert.equal(ratedGame?.rated, true);

  const unratedGame = adaptChessComGameObject(
    {
      url: 'https://www.chess.com/game/live/10002',
      time_class: 'rapid',
      time_control: '600',
      end_time: 1730000100,
      rated: false,
      rules: 'chess',
      white: { username: 'Hero', rating: 1550, result: 'win' },
      black: { username: 'Opp', rating: 1540, result: 'resigned' },
      pgn: '[Event "Live Chess"]\n1. e4 e5 1-0',
    },
    'Hero'
  );
  assert.equal(unratedGame?.rated, false);
});

test('inferRatedFromPgn and parseMultiGamePgnText infer rated accurately and return undefined when ambiguous', () => {
  assert.equal(inferRatedFromPgn('[Event "Rated Rapid game"]\n1. e4 e5 *'), true);
  assert.equal(inferRatedFromPgn('[Event "Casual Blitz game"]\n1. e4 e5 *'), false);
  assert.equal(inferRatedFromPgn('[Event "Live Chess"]\n1. e4 e5 *'), undefined);

  const parsed = parseMultiGamePgnText(
    [
      '[Event "Rated Rapid game"]\n[Site "https://lichess.org/AbCdEf12"]\n[White "Hero"]\n[Black "Opp1"]\n[Result "1-0"]\n[TimeControl "600+0"]\n\n1. e4 e5 1-0',
      '[Event "Casual Blitz game"]\n[Site "https://lichess.org/XyZ12345"]\n[White "Hero"]\n[Black "Opp2"]\n[Result "0-1"]\n[TimeControl "180+0"]\n\n1. d4 d5 0-1',
      '[Event "Live Chess"]\n[Site "https://www.chess.com/game/live/999"]\n[White "Hero"]\n[Black "Opp3"]\n[Result "1-0"]\n[TimeControl "600+0"]\n\n1. c4 e5 1-0',
    ].join('\n\n'),
    'Hero'
  );
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].rated, true);
  assert.equal(parsed[1].rated, false);
  assert.equal(parsed[2].rated, undefined);
});

test('normalizeLegacyAnalyzedGame recovers rated from PGN and preserves undefined safely', () => {
  const baseGame: any = {
    gameId: 'legacy1',
    platform: 'lichess',
    timeClass: 'rapid',
    speed: 'rapid',
    username: 'Hero',
    userColor: 'white',
    opponentName: 'Opp',
    userRating: 1500,
    opponentRating: 1500,
    result: 'win',
    termination: 'resign',
    createdAt: 1730000000000,
    eco: 'C50',
    openingName: 'Italian Game',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '[Event "Rated Rapid game"]\n1. e4 e5 1-0',
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    userAccuracy: 80,
    opponentAccuracy: 70,
    userAcpl: 30,
    opponentAcpl: 50,
    openingAccuracy15: 80,
    firstOutOfBookMove: 5,
    reachedPlus2: true,
    convertedPlus2: true,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 0,
    mistakes: 0,
    blunders: 0,
    moves: [],
  };

  const healed = normalizeLegacyAnalyzedGame(baseGame);
  assert.equal(healed.migrated, true);
  assert.equal(healed.game.rated, true);

  const ambiguous = normalizeLegacyAnalyzedGame({
    ...baseGame,
    gameId: 'legacy2',
    pgn: '[Event "Live Chess"]\n1. e4 e5 1-0',
  });
  assert.equal(ambiguous.migrated, false);
  assert.equal(ambiguous.game.rated, undefined);
});

test('matchesRatedFilter handles true, false, and legacy undefined gracefully', () => {
  assert.equal(matchesRatedFilter(true, 'all'), true);
  assert.equal(matchesRatedFilter(false, 'all'), true);
  assert.equal(matchesRatedFilter(undefined, 'all'), true);
  assert.equal(matchesRatedFilter(undefined, undefined), true);

  assert.equal(matchesRatedFilter(true, 'rated'), true);
  assert.equal(matchesRatedFilter(false, 'rated'), false);
  assert.equal(matchesRatedFilter(undefined, 'rated'), false);

  assert.equal(matchesRatedFilter(false, 'unrated'), true);
  assert.equal(matchesRatedFilter(true, 'unrated'), false);
  assert.equal(matchesRatedFilter(undefined, 'unrated'), false);
});

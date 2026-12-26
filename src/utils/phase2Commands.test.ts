import test from 'node:test';
import assert from 'node:assert/strict';
import { AnalyzedGame } from '../types/chess';
import {
  buildQuickCommands,
  computeAccuracyPulse,
  filterQuickCommands,
  isEditableEventTarget,
  resolveCoachSwipeAction,
} from './phase2Commands';

function makeGame(
  idx: number,
  overrides: Partial<AnalyzedGame> = {}
): AnalyzedGame {
  return {
    gameId: `g-${idx}`,
    platform: 'lichess',
    timeClass: 'blitz',
    username: 'me',
    userColor: 'white',
    opponentName: `Opp_${idx % 3}`,
    userRating: 1500,
    opponentRating: 1500,
    result: idx % 2 === 0 ? 'win' : 'loss',
    termination: 'normal',
    speed: 'blitz',
    rated: true,
    createdAt: 1_700_000_000_000 + idx * 60_000,
    eco: 'C50',
    openingName: 'Italian Game: Giuoco Piano',
    initialClockSeconds: 300,
    incrementSeconds: 0,
    pgn: '',
    hasLichessEvals: true,
    evalSource: 'Stockfish WASM',
    engineBackend: 'stockfish',
    userAccuracy: 75 + (idx % 10),
    opponentAccuracy: 72,
    userAcpl: 35,
    opponentAcpl: 40,
    openingAccuracy15: 80,
    firstOutOfBookMove: 8,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 1,
    mistakes: 1,
    blunders: 0,
    moves: [],
    ...overrides,
  };
}

test('buildQuickCommands includes navigation, filters, actions, top openings, and opponents', () => {
  const games = [
    makeGame(1, { eco: 'C50', openingName: 'Italian Game', opponentName: 'alpha_player' }),
    makeGame(2, { eco: 'B20', openingName: 'Sicilian Defense', opponentName: 'alpha_player' }),
    makeGame(3, { eco: 'C50', openingName: 'Italian Game: Two Knights', opponentName: 'beta_user' }),
  ];

  const items = buildQuickCommands(games);
  assert.ok(items.some((i) => i.id === 'nav:overview' && i.shortcut === '1'));
  assert.ok(items.some((i) => i.id === 'filter:rated'));
  assert.ok(items.some((i) => i.id === 'action:shortcuts' && i.shortcut === '?'));
  assert.ok(items.some((i) => i.category === 'opening' && i.labelEn === 'Italian Game'));
  assert.ok(items.some((i) => i.category === 'opponent' && i.labelEn === 'alpha_player'));

  // Search works in Arabic, English, opening names, and opponent usernames
  const arHits = filterQuickCommands(items, 'تكتيك');
  assert.equal(arHits[0]?.id, 'nav:tactics');

  const oppHits = filterQuickCommands(items, 'alpha_');
  assert.equal(oppHits[0]?.category, 'opponent');
  assert.equal(oppHits[0]?.labelEn, 'alpha_player');

  const openingHits = filterQuickCommands(items, 'sicilian');
  assert.equal(openingHits[0]?.category, 'opening');
  assert.equal(openingHits[0]?.labelEn, 'Sicilian Defense');
});

test('computeAccuracyPulse uses last 15 rated games chronologically and computes deltaAcc and fallbackCount', () => {
  const games: AnalyzedGame[] = [
    // Older 10 rated games: 70% accuracy, all losses
    ...Array.from({ length: 10 }, (_, i) =>
      makeGame(i, { userAccuracy: 70, result: 'loss', rated: true })
    ),
    // Newest 5 rated games: 84% accuracy, all wins
    ...Array.from({ length: 5 }, (_, i) =>
      makeGame(10 + i, {
        userAccuracy: 84,
        result: 'win',
        rated: true,
        engineBackend: i === 0 ? 'fallback' : 'stockfish',
      })
    ),
    // Unrated outlier must NOT pollute rated pulse
    makeGame(99, { userAccuracy: 99, result: 'win', rated: false }),
  ];

  const pulse = computeAccuracyPulse(games, 15, 148, 34);
  assert.ok(pulse);
  assert.equal(pulse.isRatedOnly, true);
  assert.equal(pulse.windowCount, 15);
  assert.equal(pulse.deltaAcc, 14);
  assert.equal(pulse.scorePct, 33); // 5 / 15 = 33%
  assert.equal(pulse.fallbackCount, 1);
  assert.equal(pulse.points.length, 15);
  // Chronological left -> right: oldest (70%) first, newest (84%) last
  assert.equal(pulse.points[0].accuracy, 70);
  assert.equal(pulse.points[14].accuracy, 84);
  assert.ok(pulse.points[0].x < pulse.points[14].x);
  assert.ok(pulse.points[14].y < pulse.points[0].y);
  assert.ok(pulse.polyline.length > 0);
  assert.ok(pulse.areaPath.startsWith('M '));

  assert.equal(computeAccuracyPulse([]), null);
});

test('resolveCoachSwipeAction respects RTL vs LTR and rejects small or vertical drags', () => {
  assert.equal(resolveCoachSwipeAction(-70, 5, false), 'next');
  assert.equal(resolveCoachSwipeAction(70, 5, false), 'prev');
  assert.equal(resolveCoachSwipeAction(70, 5, true), 'next');
  assert.equal(resolveCoachSwipeAction(-70, 5, true), 'prev');
  // Too short or predominantly vertical
  assert.equal(resolveCoachSwipeAction(20, 0, true), null);
  assert.equal(resolveCoachSwipeAction(60, 55, true), null);
});

test('isEditableEventTarget detects form inputs and contentEditable elements', () => {
  assert.equal(isEditableEventTarget({ tagName: 'INPUT' } as unknown as EventTarget), true);
  assert.equal(isEditableEventTarget({ tagName: 'textarea' } as unknown as EventTarget), true);
  assert.equal(isEditableEventTarget({ tagName: 'SELECT' } as unknown as EventTarget), true);
  assert.equal(
    isEditableEventTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget),
    true
  );
  assert.equal(isEditableEventTarget({ tagName: 'BUTTON' } as unknown as EventTarget), false);
  assert.equal(isEditableEventTarget(null), false);
});

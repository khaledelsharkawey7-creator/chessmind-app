import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMaterialAndCaptures,
  computePlyPlayerClocks,
  computeSlideOffsetPercent,
  formatClockDisplay,
  formatTimeSpentMicro,
  getCastlingRookSlide,
  getClockUrgency,
  resolveOnBoardBadgeKind,
  resolveSquareHighlightCss,
  toggleUserBoardArrow,
  toggleUserColoredSquare,
  UserAnnotationColor,
} from './boardPolish';
import { buildGameClockTimeline } from './clockRadar';
import { classifyMoveSoundType, triggerChessHaptic } from './chessSound';
import { AnalyzedGame, AnalyzedMove } from '../types/chess';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('computeMaterialAndCaptures calculates starting position, captures, and net advantage accurately', () => {
  const start = computeMaterialAndCaptures(START_FEN);
  assert.deepEqual(start.capturedByWhite, []);
  assert.deepEqual(start.capturedByBlack, []);
  assert.equal(start.whiteAdvantage, 0);
  assert.equal(start.blackAdvantage, 0);

  // White captured Black's Queen & 1 pawn; Black captured White's Rook -> net +5 for White
  const midFen = 'rnb1kbnr/ppppppp1/8/8/8/8/PPPPPPPP/RNBQKBN1 w Qkq - 0 10';
  const mid = computeMaterialAndCaptures(midFen);
  assert.deepEqual(mid.capturedByWhite, ['q', 'p']);
  assert.deepEqual(mid.capturedByBlack, ['r']);
  assert.equal(mid.whiteAdvantage, 5);
  assert.equal(mid.blackAdvantage, 0);
});

test('computePlyPlayerClocks tracks both clocks, time spent on last mover, and low-time urgency', () => {
  const pgn = `[Event "Clock Test"]
[TimeControl "180+0"]
[White "PlayerOne"]
[Black "Rival"]

1. e4 {[%clk 0:02:56]} e5 {[%clk 0:02:52]} 2. Nf3 {[%clk 0:00:28]} Nc6 {[%clk 0:00:08]} *`;

  const stubMoves: AnalyzedMove[] = [
    { ply: 1, moveNumber: 1, color: 'white', san: 'e4', classification: 'Book' } as AnalyzedMove,
    { ply: 2, moveNumber: 1, color: 'black', san: 'e5', classification: 'Book' } as AnalyzedMove,
    { ply: 3, moveNumber: 2, color: 'white', san: 'Nf3', classification: 'Best' } as AnalyzedMove,
    { ply: 4, moveNumber: 2, color: 'black', san: 'Nc6', classification: 'Best' } as AnalyzedMove,
  ];
  const stubGame = {
    pgn,
    moves: stubMoves,
    initialClockSeconds: 180,
    incrementSeconds: 0,
  };
  const timeline = buildGameClockTimeline(stubGame, 'w');
  assert.equal(timeline.hasClockData, true);

  // Ply 0 -> both at base time 180s
  const ply0 = computePlyPlayerClocks(stubGame, timeline, 0);
  assert.equal(ply0.whiteClockSec, 180);
  assert.equal(ply0.blackClockSec, 180);
  assert.equal(ply0.lastMoverColor, null);

  // Ply 1 -> White moved, clock 176s (move 1 has no prior clock tick -> timeSpent null)
  const ply1 = computePlyPlayerClocks(stubGame, timeline, 1);
  assert.equal(ply1.whiteClockSec, 176);
  assert.equal(ply1.blackClockSec, 180);
  assert.equal(ply1.whiteTimeSpentSec, null);
  assert.equal(ply1.blackTimeSpentSec, null);
  assert.equal(ply1.lastMoverColor, 'white');

  // Ply 3 -> White dropped from 176s to 28s (spent 148s, low urgency <= 30s)
  const ply3 = computePlyPlayerClocks(stubGame, timeline, 3);
  assert.equal(ply3.whiteClockSec, 28);
  assert.equal(ply3.blackClockSec, 172);
  assert.equal(ply3.whiteTimeSpentSec, 148);
  assert.equal(getClockUrgency(ply3.whiteClockSec), 'low');
  assert.equal(getClockUrgency(ply3.blackClockSec), 'normal');

  // Ply 4 -> Black dropped from 172s to 8s (spent 164s, critical urgency <= 10s)
  const ply4 = computePlyPlayerClocks(stubGame, timeline, 4);
  assert.equal(ply4.blackClockSec, 8);
  assert.equal(ply4.blackTimeSpentSec, 164);
  assert.equal(getClockUrgency(ply4.blackClockSec), 'critical');

  // Formatters
  assert.equal(formatClockDisplay(176), '2:56');
  assert.equal(formatClockDisplay(3665), '1:01:05');
  assert.equal(formatTimeSpentMicro(4, 'en'), '4s');
  assert.equal(formatTimeSpentMicro(4, 'ar'), '4ث');
  assert.equal(formatTimeSpentMicro(72, 'en'), '1m12s');
});

test('computeSlideOffsetPercent & getCastlingRookSlide compute exact directional offsets for White & Black orientations', () => {
  // e2 -> e4: moving UP 2 squares for White orientation => starts +2 squares below (+dyPct)
  const whiteE2E4 = computeSlideOffsetPercent('e2', 'e4', 'white');
  assert.ok(whiteE2E4);
  assert.equal(whiteE2E4.dxPct, 0);
  assert.ok(whiteE2E4.dyPct > 200);

  // e2 -> e4 flipped (Black orientation): moving DOWN 2 squares => starts -2 squares above (-dyPct)
  const blackE2E4 = computeSlideOffsetPercent('e2', 'e4', 'black');
  assert.ok(blackE2E4);
  assert.equal(blackE2E4.dxPct, 0);
  assert.ok(blackE2E4.dyPct < -200);

  // Castling rook companion slide
  assert.deepEqual(getCastlingRookSlide('e1', 'g1', 'wK'), { from: 'h1', to: 'f1' });
  assert.deepEqual(getCastlingRookSlide('e8', 'c8', 'bK'), { from: 'a8', to: 'd8' });
  assert.equal(getCastlingRookSlide('e1', 'g1', 'wQ'), null);
});

test('resolveOnBoardBadgeKind enforces strict Anti-Spoiler Guard and maps semantic badges cleanly', () => {
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Best', isAntiSpoilerActive: false }), 'best');
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Good', isBookMove: true, isAntiSpoilerActive: false }), 'book');
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Inaccuracy', isAntiSpoilerActive: false }), 'inaccuracy');
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Mistake', isAntiSpoilerActive: false }), 'mistake');
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Blunder', isAntiSpoilerActive: false }), 'blunder');
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Good', isAntiSpoilerActive: false }), null);

  // Anti-Spoiler Guard must ALWAYS return null when active (Retry Mode, Explorer, Preview, Unsolved Puzzle)
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Blunder', isAntiSpoilerActive: true }), null);
  assert.equal(resolveOnBoardBadgeKind({ classification: 'Best', isBookMove: true, isAntiSpoilerActive: true }), null);
});

test('sound classification and safe haptic no-op in Node', () => {
  assert.equal(classifyMoveSoundType({ san: 'O-O' }), 'castle');
  assert.equal(classifyMoveSoundType({ san: 'Qh5+' }), 'check');
  assert.equal(classifyMoveSoundType({ san: 'Qxf7#' }), 'gameEnd');
  assert.equal(classifyMoveSoundType({ san: 'exd5' }), 'capture');
  assert.equal(classifyMoveSoundType({ san: 'Nf3' }), 'move');
  // Must safely no-op in Node where navigator.vibrate is absent
  assert.doesNotThrow(() => triggerChessHaptic('capture'));
  assert.doesNotThrow(() => triggerChessHaptic('check'));
  assert.doesNotThrow(() => triggerChessHaptic('success'));
});

test('toggleUserBoardArrow deletes duplicate origin->destination arrows and toggleUserColoredSquare persists & toggles square highlights', () => {
  type TestArrow = { from: string; to: string; color: 'black' | 'red' | 'blue' };
  let arrows: TestArrow[] = [];

  // Draw e2 -> e4
  arrows = toggleUserBoardArrow(arrows, { from: 'e2', to: 'e4', color: 'black' });
  assert.equal(arrows.length, 1);
  assert.deepEqual(arrows[0], { from: 'e2', to: 'e4', color: 'black' });

  // Draw g1 -> f3
  arrows = toggleUserBoardArrow(arrows, { from: 'g1', to: 'f3', color: 'blue' });
  assert.equal(arrows.length, 2);

  // Drawing e2 -> e4 again MUST delete/remove it instead of duplicating (even if color changed)
  arrows = toggleUserBoardArrow(arrows, { from: 'e2', to: 'e4', color: 'red' });
  assert.equal(arrows.length, 1);
  assert.deepEqual(arrows[0], { from: 'g1', to: 'f3', color: 'blue' });

  // Zero-length arrow (e4 -> e4) is ignored
  arrows = toggleUserBoardArrow(arrows, { from: 'e4', to: 'e4', color: 'black' });
  assert.equal(arrows.length, 1);

  // Persistent right-click square coloring & toggle off
  let colored: Record<string, UserAnnotationColor> = {};
  colored = toggleUserColoredSquare(colored, 'e4', 'black');
  colored = toggleUserColoredSquare(colored, 'd5', 'blue');
  assert.deepEqual(colored, { e4: 'black', d5: 'blue' });

  // Right-clicking 'e4' again toggles it off while 'd5' persists
  colored = toggleUserColoredSquare(colored, 'e4', 'black');
  assert.deepEqual(colored, { d5: 'blue' });

  // Highlight CSS returns valid translucent tint & inner border
  const redCss = resolveSquareHighlightCss('black');
  assert.ok(redCss.backgroundColor.includes('rgba'));
  assert.ok(redCss.boxShadow.includes('inset'));
});

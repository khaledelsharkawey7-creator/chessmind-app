import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedMove } from '../types/chess';
import { buildAnalyzedGame } from './gameParser';
import { evaluateMoveCoach } from './moveCoach';
import {
  detectOnlySoundGreatMove,
  evaluateGreatMoveQualification,
  getLegalMoveCountFromFen,
  isGreatMovePass2Candidate,
} from './greatMove';
import {
  buildGameClockTimeline,
  evaluateMoveTimeContext,
  isExcludedFromUnhurriedGoodMove,
} from './clockRadar';
import { mapClassificationToSummaryBucket } from './moveClassificationsSummary';
import { resolveOnBoardBadgeKind } from './boardPolish';
import {
  normalizeLegacyAnalyzedGame,
  normalizeStoredMoveClassification,
} from '../services/db';

function makeMove(overrides: Partial<AnalyzedMove>): AnalyzedMove {
  return {
    ply: 50,
    moveNumber: 25,
    color: 'black',
    isUserMove: true,
    san: 'Kg8',
    uci: 'f8g8',
    fenBefore: '5k2/3Npppp/8/8/8/8/5PPP/4R1K1 b - - 0 25',
    fenAfter: '6k1/3Npppp/8/8/8/8/5PPP/4R1K1 w - - 1 26',
    cpBefore: 360,
    cpAfter: 360,
    mateBefore: null,
    mateAfter: null,
    cpLoss: 0,
    winBefore: 79,
    winAfter: 79,
    winLoss: 0,
    accuracy: 100,
    classification: 'Best',
    evalSource: 'Stockfish WASM',
    clockSeconds: 310,
    timeSpentSeconds: 50,
    phase: 'middlegame',
    pieceInvolved: 'k',
    moveKind: 'quiet',
    isForced: false,
    isTheory: false,
    ...overrides,
  };
}

test('Truly Forced move (1 legal move via chess.js) is classified as Forced, gets realistic concise coach copy, and is strictly excluded from Unhurried Good Move', () => {
  // White Re8+ checks Black King on g8; pawns on f7/h7/g6 leave ONLY 1 legal move: Kg7!
  const forcedFenBefore = '4R1k1/5p1p/6p1/8/8/8/5PPP/6K1 b - - 1 25';
  const chess = new Chess(forcedFenBefore);
  assert.equal(chess.moves().length, 1);
  const moved = chess.move('Kg7');
  assert.ok(moved);
  const forcedFenAfter = chess.fen();

  // Even if an older cached record saved classification='Best' & isForced=false with +4.2 winning eval:
  const cachedForcedMove = makeMove({
    san: 'Kg7',
    uci: 'g8g7',
    fenBefore: forcedFenBefore,
    fenAfter: forcedFenAfter,
    cpBefore: 420,
    cpAfter: 420,
    classification: 'Best',
    isForced: false,
    bestMoveUci: 'g8g7',
    bestMoveSan: 'Kg7',
  });

  // 1. MoveCoach overrides badge to Forced & gives calm factual explanation (never "killer move" / "Total command")
  const coachEn = evaluateMoveCoach({
    move: cachedForcedMove,
    userColor: 'b',
    language: 'en',
    evalPerspectiveColor: 'black',
    gameId: 'forced_regression_test',
  });
  assert.equal(coachEn.badgeType, 'Forced');
  assert.equal(coachEn.badgeLabel, 'Forced');
  assert.equal(coachEn.reasonCategory, 'forced');
  assert.ok(coachEn.explanation.toLowerCase().includes('only legal move'));
  assert.ok(!/killer|total command/i.test(coachEn.explanation));

  const coachAr = evaluateMoveCoach({
    move: cachedForcedMove,
    userColor: 'b',
    language: 'ar',
    evalPerspectiveColor: 'black',
    gameId: 'forced_regression_test',
  });
  assert.equal(coachAr.badgeType, 'Forced');
  assert.equal(coachAr.badgeLabel, 'نقلة إجبارية');
  assert.ok(coachAr.explanation.includes('النقلة القانونية الوحيدة'));

  // 2. Strictly excluded from Unhurried Good Move even if 50 seconds were spent
  assert.equal(isExcludedFromUnhurriedGoodMove(cachedForcedMove, null), true);
  const radar = evaluateMoveTimeContext({
    move: cachedForcedMove,
    prevMove: null,
    clockEntry: { ply: 50, color: 'black', clockRemainingSec: 300, timeSpentSec: 50 },
    effectiveBaseTimeSec: 600,
    isUserMove: true,
    language: 'en',
  });
  assert.equal(radar, null);

  // 3. Excluded from Best summary bucket & renders neutral forced on-board badge
  assert.equal(mapClassificationToSummaryBucket('Forced'), null);
  assert.equal(
    resolveOnBoardBadgeKind({ classification: 'Forced', isAntiSpoilerActive: false }),
    'forced'
  );
});

test('Only Sound Move (25... Kg8 vs losing Ke8 in check, even when already winning -3.5) is classified as Great (!), gets calm king-safety copy (no killer move), and is excluded from Unhurried Good Move', () => {
  // Exact 2-legal-move check position for Black:
  // Black King on f8 with own pawns on e7/f7/g7/h7; White Knight on d7 checks f8.
  // Black's ONLY legal moves are Ke8 and Kg8!
  const twoMoveCheckFen = '5k2/3Npppp/8/8/8/8/5PPP/4R1K1 b - - 0 25';
  const c = new Chess(twoMoveCheckFen);
  assert.equal(c.inCheck(), true);
  const legal = c.moves().sort();
  assert.deepEqual(legal, ['Ke8', 'Kg8']);
  assert.equal(getLegalMoveCountFromFen(twoMoveCheckFen), 2);

  c.move('Kg8');
  const fenAfterKg8 = c.fen();

  // Pass-2 MUST include this 2-move check escape (never excluded!)
  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Best',
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 2,
      fenBefore: twoMoveCheckFen,
      playedUci: 'f8g8',
    }),
    true
  );

  // Case A: Already winning -3.5 (+350 mover cp -> 78.4% win), Ke8 collapses to +4.0 (-400 mover cp -> 18%)
  const greatHugeDrop = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 2,
    isTrivialRecapture: false,
    fenBefore: twoMoveCheckFen,
    playedUci: 'f8g8',
    bestMoveUci: 'f8g8',
    secondBestMoveUci: 'f8e8',
    winLoss: 0,
    moverWinBest: 78.4,
    moverWinSecondBest: 18,
    moverBestCp: 350,
    moverSecondBestCp: -400,
  });
  assert.equal(greatHugeDrop.isGreat, true);
  assert.equal(greatHugeDrop.isOnlySoundMove, true);
  assert.equal(greatHugeDrop.onlySoundMoveReason, 'check_escape_only_sound');

  // Case B: Already winning -3.5 (+350 mover cp -> 78.4% win), Ke8 drops by 1.7 pawns to -1.8 (+180 -> 66.1%):
  // Win% gap is only 12.3% (< 18%), YET cpGap is 170 (>= 150 in check) -> MUST STILL qualify as Great (!)
  const greatWinningCpDrop = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 2,
    isTrivialRecapture: false,
    fenBefore: twoMoveCheckFen,
    playedUci: 'f8g8',
    bestMoveUci: 'f8g8',
    secondBestMoveUci: 'f8e8',
    winLoss: 0,
    moverWinBest: 78.4,
    moverWinSecondBest: 66.1,
    moverBestCp: 350,
    moverSecondBestCp: 180,
  });
  assert.equal(greatWinningCpDrop.isGreat, true);
  assert.equal(greatWinningCpDrop.isOnlySoundMove, true);
  assert.equal(greatWinningCpDrop.onlySoundMoveReason, 'check_escape_only_sound');

  // detectOnlySoundGreatMove also detects it cleanly
  const onlySoundCheck = detectOnlySoundGreatMove({
    fenBefore: twoMoveCheckFen,
    playedUci: 'f8g8',
    classification: 'Best',
    moverColor: 'b',
    bestMoveUci: 'f8g8',
    secondBestMoveUci: 'f8e8',
    bestEvalCp: -350, // White -3.5 => Black +3.5
    secondBestCp: 400, // White +4.0 => Black -4.0
    moverCpBefore: 350,
    moverCpAfter: 350,
    winLoss: 0,
  });
  assert.equal(onlySoundCheck.isForced, false);
  assert.equal(onlySoundCheck.isOnlySoundGreat, true);
  assert.equal(onlySoundCheck.reason, 'check_escape_only_sound');

  const kg8Move = makeMove({
    san: 'Kg8',
    uci: 'f8g8',
    fenBefore: twoMoveCheckFen,
    fenAfter: fenAfterKg8,
    cpBefore: 350,
    cpAfter: 350,
    classification: 'Great',
    bestMoveUci: 'f8g8',
    bestMoveSan: 'Kg8',
    secondBestMoveUci: 'f8e8',
    secondBestCp: 400, // White perspective +4.0 => Black -4.0
  });

  // MoveCoach shows Great (!) with calm king-safety/advantage prose (NEVER "Total command / killer move")
  const coachEn = evaluateMoveCoach({
    move: kg8Move,
    userColor: 'b',
    language: 'en',
    evalPerspectiveColor: 'black',
    gameId: 'kg8_test_game',
  });
  assert.equal(coachEn.badgeType, 'Great');
  assert.equal(coachEn.badgeLabel, 'Great Move');
  assert.equal(coachEn.badgeSymbol, '!');
  assert.equal(coachEn.reasonCategory, 'great_only_move');
  assert.ok(coachEn.explanation.toLowerCase().includes('only sound'));
  assert.ok(coachEn.explanation.toLowerCase().includes('king safety'));
  assert.ok(!/killer|total command/i.test(coachEn.explanation));

  const coachAr = evaluateMoveCoach({
    move: kg8Move,
    userColor: 'b',
    language: 'ar',
    evalPerspectiveColor: 'black',
    gameId: 'kg8_test_game',
  });
  assert.equal(coachAr.badgeType, 'Great');
  assert.equal(coachAr.badgeLabel, 'نقلة رائعة');
  assert.equal(coachAr.badgeSymbol, '!');
  assert.ok(coachAr.explanation.includes('النقلة الوحيدة السليمة'));
  assert.ok(coachAr.explanation.includes('التفوق وأمان ملكك'));
  assert.ok(!coachAr.explanation.includes('سيطرة مطلقة'));

  // Maps into Great summary bucket & Great (!) on-board badge
  assert.equal(mapClassificationToSummaryBucket('Great'), 'great');
  assert.equal(
    resolveOnBoardBadgeKind({ classification: 'Great', isAntiSpoilerActive: false }),
    'great'
  );

  // 50 seconds spent on 25... Kg8 MUST STILL NOT count as Unhurried Good Move!
  assert.equal(isExcludedFromUnhurriedGoodMove(kg8Move, null), true);
  const radar = evaluateMoveTimeContext({
    move: kg8Move,
    prevMove: null,
    clockEntry: { ply: 50, color: 'black', clockRemainingSec: 310, timeSpentSec: 50 },
    effectiveBaseTimeSec: 600,
    isUserMove: true,
    language: 'en',
  });
  assert.equal(radar, null);

  // Even WITHOUT MultiPV #2 data (older cached game stored as Best), 25... Kg8 with +3.5 MUST NEVER say "killer move"
  const kg8NoPv2 = makeMove({
    san: 'Kg8',
    uci: 'f8g8',
    fenBefore: twoMoveCheckFen,
    fenAfter: fenAfterKg8,
    cpBefore: 350,
    cpAfter: 350,
    classification: 'Best',
    bestMoveUci: 'f8g8',
    bestMoveSan: 'Kg8',
    secondBestMoveUci: undefined,
    secondBestCp: undefined,
  });
  const coachNoPv2 = evaluateMoveCoach({
    move: kg8NoPv2,
    userColor: 'b',
    language: 'en',
    evalPerspectiveColor: 'black',
    gameId: 'kg8_cached_no_pv2',
  });
  assert.ok(!/killer|total command/i.test(coachNoPv2.explanation));
  assert.equal(isExcludedFromUnhurriedGoodMove(kg8NoPv2, null), true);
});

test('Obvious equal recaptures NEVER become Great (!) and remain excluded from Unhurried Good Move', () => {
  const c = new Chess('3qk3/5ppp/8/3P4/8/8/5PPP/3Q2K1 b - - 0 20');
  c.move({ from: 'd8', to: 'd5' }); // Black Qxd5
  const fenBeforeWhiteRecap = c.fen();
  c.move({ from: 'd1', to: 'd5' }); // White Qxd5
  const fenAfterWhiteRecap = c.fen();

  const res = detectOnlySoundGreatMove({
    fenBefore: fenBeforeWhiteRecap,
    playedUci: 'd1d5',
    classification: 'Best',
    moverColor: 'w',
    bestMoveUci: 'd1d5',
    secondBestMoveUci: 'd1e2',
    bestEvalCp: 10,
    secondBestCp: -900,
    moverCpBefore: 10,
    moverCpAfter: 10,
    winLoss: 0,
    prevMoveUci: 'd8d5',
    prevMoveWasCapture: true,
  });
  assert.equal(res.isOnlySoundGreat, false);

  const recapMove = makeMove({
    ply: 41,
    moveNumber: 21,
    color: 'white',
    isUserMove: true,
    san: 'Qxd5',
    uci: 'd1d5',
    fenBefore: fenBeforeWhiteRecap,
    fenAfter: fenAfterWhiteRecap,
    classification: 'Best',
    moveKind: 'capture',
  });
  const prevBlackMove = makeMove({
    ply: 40,
    moveNumber: 20,
    color: 'black',
    isUserMove: false,
    san: 'Qxd5',
    uci: 'd8d5',
    moveKind: 'capture',
  });
  assert.equal(isExcludedFromUnhurriedGoodMove(recapMove, prevBlackMove), true);
});

test('buildAnalyzedGame assigns Forced (1 legal move) and Great (!) for only-sound check escape accurately', () => {
  // 1) Forced (1 legal move): 1. e4 f6 2. Qh5+ -> Black has ONLY 1 legal move: 2... g6!
  const forcedGame = buildAnalyzedGame(
    {
      gameId: 'forced_parser_test',
      platform: 'lichess',
      timeClass: 'rapid',
      username: 'BlackUser',
      whiteName: 'WhiteOp',
      blackName: 'BlackUser',
      whiteRating: 1500,
      blackRating: 1500,
      status: 'normal',
      speed: 'rapid',
      createdAt: Date.now(),
      eco: 'B00',
      openingName: 'Barnes Defense',
      initialClockSeconds: 600,
      incrementSeconds: 0,
      pgn: `[TimeControl "600+0"]\n\n1. e4 { [%clk 0:09:58] } 1... f6 { [%clk 0:09:55] } 2. Qh5+ { [%clk 0:09:50] } 2... g6 { [%clk 0:09:05] } *`,
      movesSanOrSpaceSeparated: 'e4 f6 Qh5+ g6',
    },
    [
      { cp: 20, bestMoveUci: 'e2e4' },
      { cp: 150, bestMoveUci: 'e7e5' },
      { cp: 150, bestMoveUci: 'd1h5' },
      { cp: 150, bestMoveUci: 'g7g6' },
    ],
    'Stockfish WASM'
  );

  assert.equal(forcedGame.moves[3].san, 'g6');
  assert.equal(forcedGame.moves[3].isForced, true);
  assert.equal(forcedGame.moves[3].classification, 'Forced');

  const clockTimeline = buildGameClockTimeline(forcedGame, 'b');
  assert.equal(clockTimeline.unhurriedGoodCount, 0);
  assert.deepEqual(clockTimeline.unhurriedGoodPlies, []);

  // 2) Only-sound check escape with MultiPV #2 drop while already winning (-3.5) -> Great (!)
  // Sequence: 1. e4 e5 2. Nf3 f6 3. Nxe5 fxe5 4. Qh5+ Ke7? (Wait: 4... g6 vs 4... Ke7 — 2 legal moves!)
  const checkGreatGame = buildAnalyzedGame(
    {
      gameId: 'only_sound_great_parser_test',
      platform: 'lichess',
      timeClass: 'rapid',
      username: 'BlackUser',
      whiteName: 'WhiteOp',
      blackName: 'BlackUser',
      whiteRating: 1600,
      blackRating: 1600,
      status: 'normal',
      speed: 'rapid',
      createdAt: Date.now(),
      eco: 'C40',
      openingName: 'Damiano Defense',
      initialClockSeconds: 600,
      incrementSeconds: 0,
      pgn: '',
      movesSanOrSpaceSeparated: 'e4 e5 Nf3 f6 Nxe5 fxe5 Qh5+ g6',
    },
    [
      { cp: 20, bestMoveUci: 'e2e4' },
      { cp: 20, bestMoveUci: 'e7e5' },
      { cp: 25, bestMoveUci: 'g1f3' },
      { cp: 150, bestMoveUci: 'b8c6' },
      { cp: 180, bestMoveUci: 'f3e5' },
      { cp: 350, bestMoveUci: 'd8e7' },
      { cp: -350, bestMoveUci: 'd1h5' }, // Suppose Black is winning -3.5 here in test scenario
      {
        cp: -350,
        bestMoveUci: 'g7g6',
        bestEvalCp: -350, // Black +3.5
        secondBestMoveUci: 'e8e7',
        secondBestCp: -170, // Black +1.7 -> 1.8 pawn drop (>= 1.5 in check!)
      },
    ],
    'Stockfish WASM'
  );

  // Ply 8 (4... g6): 2 legal moves in check (g6 & Ke7), drops by 1.8 pawns on Ke7 -> Great (!)
  assert.equal(checkGreatGame.moves[7].san, 'g6');
  assert.equal(checkGreatGame.moves[7].isForced, false);
  assert.equal(checkGreatGame.moves[7].classification, 'Great');

  // 3) Legacy IndexedDB / JSON backup compatibility: old 'OnlyMove' classification migrates cleanly to 'Great' without crashing
  const legacyGame = {
    ...checkGreatGame,
    moves: checkGreatGame.moves.map((m, idx) =>
      idx === 7 ? { ...m, classification: 'OnlyMove' as any } : m
    ),
  };
  const { game: migrated, migrated: wasMigrated } = normalizeLegacyAnalyzedGame(legacyGame);
  assert.equal(wasMigrated, true);
  assert.equal(migrated.moves[7].classification, 'Great');
  assert.equal(normalizeStoredMoveClassification('OnlyMove'), 'Great');
  assert.equal(normalizeStoredMoveClassification('unknown_future_label'), 'Good');
  assert.equal(mapClassificationToSummaryBucket('OnlyMove' as any), 'great');
  assert.equal(
    resolveOnBoardBadgeKind({ classification: 'OnlyMove' as any, isAntiSpoilerActive: false }),
    'great'
  );
  // Even calling evaluateMoveCoach directly on an un-migrated legacy 'OnlyMove' move NEVER crashes!
  const legacyCoach = evaluateMoveCoach({
    move: legacyGame.moves[7],
    userColor: 'b',
    language: 'ar',
    evalPerspectiveColor: 'black',
    gameId: 'legacy_onlymove_no_crash',
  });
  assert.equal(legacyCoach.badgeType, 'Great');
  assert.ok(legacyCoach.badgeLabel.length > 0);
});

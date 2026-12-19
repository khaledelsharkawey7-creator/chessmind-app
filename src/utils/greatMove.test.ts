import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  detectGreatMoveSpecialMoment,
  evaluateGreatMoveQualification,
  getGreatMoveSpecialLabel,
  getLegalMoveCountFromFen,
  GREAT_MOVE_MAX_SECOND_BEST_WIN,
  GREAT_MOVE_MIN_WIN_GAP,
  isGreatMovePass2Candidate,
  isTrivialCheckEscape,
  isTrivialEqualRecapture,
  resolvePass2MultiPvDepth,
} from './greatMove';
import { buildAnalyzedGame } from './gameParser';
import { resolveOnBoardBadgeKind } from './boardPolish';

test('isTrivialEqualRecapture filters routine queen, rook, and minor-piece recaptures on square X and allows non-recaptures', () => {
  // 1. Minor piece trade: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 -> dxc6 is an obvious recapture on c6
  const c1 = new Chess();
  c1.move('e4');
  c1.move('e5');
  c1.move('Nf3');
  c1.move('Nc6');
  c1.move('Bb5');
  c1.move('a6');
  const prev = c1.move('Bxc6');
  assert.ok(prev);
  const fenBeforeRecap = c1.fen();

  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: fenBeforeRecap,
      playedUci: 'd7c6',
      prevMoveUci: 'b5c6',
      prevMoveWasCapture: true,
    }),
    true
  );

  // 2. Queen trade: opponent plays Qxd8+, player recaptures Kxd8 or Rxd8 -> obvious recapture on d8
  const qTradeBefore = '3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1';
  const cQ = new Chess(qTradeBefore);
  cQ.move({ from: 'd1', to: 'd8' }); // Qxd8+
  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: cQ.fen(),
      playedUci: 'g8d8',
      prevMoveUci: 'd1d8',
      prevMoveWasCapture: true,
    }),
    false // illegal king move
  );
  // Real queen trade Qxd5 Qxd5:
  const qTrade2 = '4k3/8/8/3q4/8/8/8/3Q2K1 w - - 0 1';
  const cQ2 = new Chess(qTrade2);
  // Make Black play Qxd5 first: put white pawn on d5, black queen on d8, white queen on d1
  const cQ3 = new Chess('3qk3/8/8/3P4/8/8/8/3Q2K1 b - - 0 1');
  cQ3.move({ from: 'd8', to: 'd5' }); // Qxd5
  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: cQ3.fen(),
      playedUci: 'd1d5',
      prevMoveUci: 'd8d5',
      prevMoveWasCapture: true,
    }),
    true
  );

  // 3. Rook trade: Rxe8 Rxe8
  const cR = new Chess('r3r1k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1');
  cR.move({ from: 'e1', to: 'e8' }); // Rxe8+
  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: cR.fen(),
      playedUci: 'a8e8',
      prevMoveUci: 'e1e8',
      prevMoveWasCapture: true,
    }),
    true
  );

  // Non-capture move on a different square is NEVER a trivial recapture
  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: fenBeforeRecap,
      playedUci: 'g8f6',
      prevMoveUci: 'b5c6',
      prevMoveWasCapture: true,
    }),
    false
  );

  // Quiet move to empty square is never a recapture
  const startFen = new Chess().fen();
  assert.equal(
    isTrivialEqualRecapture({
      fenBefore: startFen,
      playedUci: 'e2e4',
      prevMoveUci: null,
    }),
    false
  );
});

test('isTrivialCheckEscape excludes functionally forced King escapes even with 4-5 suicidal blocking moves, while allowing genuine choices', () => {
  // 1. Strictly 1 legal move in check (forced): Re8+ leaves only Kg7
  const oneLegalCheckFen = '6k1/5p1p/6p1/8/8/8/8/4R1K1 w - - 0 1';
  const cOne = new Chess(oneLegalCheckFen);
  cOne.move('Re8+');
  assert.equal(getLegalMoveCountFromFen(cOne.fen()), 1);
  assert.equal(isTrivialCheckEscape({ fenBefore: cOne.fen(), playedUci: 'g8g7' }), true);

  // 2. 5 legal moves total (NO <=2 limit!): White Bc4 checks Black Kg8; White Ba3 covers f8; White Qd1 attacks d5.
  //    Legal moves for Black:
  //    - Kh8 (ONLY legal King move — played!)
  //    - Qf7 (suicidal (a): Bishop=3 < Queen=9)
  //    - Rf7 (suicidal (a): Bishop=3 < Rook=5)
  //    - Be6 (suicidal (b): undefended, defenders===0)
  //    - Nd5 (suicidal (c): defended only by c6 [defenders=1], attacked by Bc4 + Qd1 [attackers=2 > 1])
  const fiveMoveBishopCheckFen = '6k1/q5pp/2p5/8/2B5/B1n4b/5r2/3Q3K b - - 0 1';
  assert.equal(getLegalMoveCountFromFen(fiveMoveBishopCheckFen), 5);
  assert.equal(
    isTrivialCheckEscape({ fenBefore: fiveMoveBishopCheckFen, playedUci: 'g8h8' }),
    true
  );
  assert.equal(
    evaluateGreatMoveQualification({
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 5,
      isTrivialRecapture: false,
      fenBefore: fiveMoveBishopCheckFen,
      playedUci: 'g8h8',
      bestMoveUci: 'g8h8',
      secondBestMoveUci: 'c3d5',
      winLoss: 0,
      moverWinBest: 52,
      moverWinSecondBest: 12,
    }).isGreat,
    false
  );

  // 3. Two legal King moves (Kf8 and Kh8) -> other legal King move counts as non-suicidal -> NOT excluded!
  const twoKingMovesFen = '6k1/6pp/8/8/8/1B6/8/4R1K1 b - - 0 1';
  assert.equal(getLegalMoveCountFromFen(twoKingMovesFen), 2);
  assert.equal(
    isTrivialCheckEscape({ fenBefore: twoKingMovesFen, playedUci: 'g8f8' }),
    false
  );

  // 4. One legal King move (Kh8) + one NON-suicidal defended equal-value block (Be6 defended by d7 pawn: defenders=1, attackers=1, B=3 vs B=3) -> NOT excluded!
  const safeEqualBlockFen = '6k1/3p2pp/8/8/2B5/7b/8/5RK1 b - - 0 1';
  assert.equal(
    isTrivialCheckEscape({ fenBefore: safeEqualBlockFen, playedUci: 'g8h8' }),
    false
  );

  // 5. Played move is NOT a King move (player plays a blocking/capturing move with > 1 legal move) -> NOT excluded!
  assert.equal(
    isTrivialCheckEscape({ fenBefore: safeEqualBlockFen, playedUci: 'h3e6' }),
    false
  );
});

test('isGreatMovePass2Candidate strictly skips Book, Forced, non-Best, trivial recaptures, and trivial check escapes', () => {
  const sharpFen = 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7';

  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Best',
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 32,
      fenBefore: sharpFen,
      playedUci: 'c1g5',
      prevMoveUci: 'e8g8',
      prevMoveWasCapture: false,
    }),
    true
  );

  // Opening Book -> skipped
  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Best',
      isTheory: true,
      isForced: false,
      legalMoveCountBefore: 32,
      fenBefore: sharpFen,
      playedUci: 'c1g5',
    }),
    false
  );

  // Forced (1 legal move) -> skipped even if isForced flag wasn't set
  const oneMoveFen = '4R1k1/5p1p/6p1/8/8/8/8/6K1 b - - 1 1';
  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Best',
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 5, // stale/wrong count still caught by chess.js verification!
      fenBefore: oneMoveFen,
      playedUci: 'g8g7',
    }),
    false
  );

  // Trivial check escape (2 legal moves, alt loses Queen) -> skipped
  const trivialCheckFen = '4R1k1/5p1p/6p1/2q5/8/8/8/6K1 b - - 0 1';
  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Best',
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 2,
      fenBefore: trivialCheckFen,
      playedUci: 'g8g7',
    }),
    false
  );

  // Good / Inaccuracy / Mistake -> skipped
  assert.equal(
    isGreatMovePass2Candidate({
      pass1Classification: 'Good',
      isTheory: false,
      isForced: false,
      legalMoveCountBefore: 32,
      fenBefore: sharpFen,
      playedUci: 'c1g5',
    }),
    false
  );
});

test('evaluateGreatMoveQualification enforces distinct PV2, chess.js legal moves > 1, >= 18% gap, < 90% second-best, and rejects false positives', () => {
  // Classic Great Move: Best gives 78%, 2nd-best drops to 52% (gap 26%)
  const qual = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 24,
    isTrivialRecapture: false,
    playedUci: 'd3h7',
    bestMoveUci: 'd3h7',
    secondBestMoveUci: 'e1g1',
    winLoss: 0,
    moverWinBest: 78,
    moverWinSecondBest: 52,
  });
  assert.equal(qual.isGreat, true);
  assert.equal(qual.winGap, 26);

  // Missing 2nd PV move -> MUST NEVER qualify as Great Move!
  const missingPv2 = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 24,
    isTrivialRecapture: false,
    playedUci: 'd3h7',
    bestMoveUci: 'd3h7',
    secondBestMoveUci: undefined,
    winLoss: 0,
    moverWinBest: 85,
    moverWinSecondBest: 20,
  });
  assert.equal(missingPv2.isGreat, false);

  // Duplicate 2nd PV move (same as bestMoveUci) -> MUST NEVER qualify as Great Move!
  const duplicatePv2 = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 24,
    isTrivialRecapture: false,
    playedUci: 'd3h7',
    bestMoveUci: 'd3h7',
    secondBestMoveUci: 'd3h7',
    winLoss: 0,
    moverWinBest: 85,
    moverWinSecondBest: 20,
  });
  assert.equal(duplicatePv2.isGreat, false);

  // Forced move verified via fenBefore (1 legal move) -> rejected even with large fake gap
  const forcedViaFen = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 2,
    isTrivialRecapture: false,
    fenBefore: '4R1k1/5p1p/6p1/8/8/8/8/6K1 b - - 1 1',
    playedUci: 'g8g7',
    bestMoveUci: 'g8g7',
    secondBestMoveUci: 'g8h7',
    winLoss: 0,
    moverWinBest: 60,
    moverWinSecondBest: 10,
  });
  assert.equal(forcedViaFen.isGreat, false);

  // Trivial check escape verified via fenBefore -> rejected even with large gap
  const trivialCheckViaFen = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 2,
    isTrivialRecapture: false,
    fenBefore: '4R1k1/5p1p/6p1/2q5/8/8/8/6K1 b - - 0 1',
    playedUci: 'g8g7',
    bestMoveUci: 'g8g7',
    secondBestMoveUci: 'c5f8',
    winLoss: 0,
    moverWinBest: 55,
    moverWinSecondBest: 5,
  });
  assert.equal(trivialCheckViaFen.isGreat, false);

  // Only-move clutch defense: Best holds 50%, 2nd-best loses at 22% (gap 28%) -> Great!
  const clutchDef = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 18,
    isTrivialRecapture: false,
    playedUci: 'f6d7',
    bestMoveUci: 'f6d7',
    secondBestMoveUci: 'g8h8',
    winLoss: 0.4,
    moverWinBest: 50,
    moverWinSecondBest: 22,
  });
  assert.equal(clutchDef.isGreat, true);
  assert.equal(clutchDef.winGap, 28);

  // Gap too small (< 18%) -> NOT Great
  const smallGap = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 20,
    isTrivialRecapture: false,
    playedUci: 'c1g5',
    bestMoveUci: 'c1g5',
    secondBestMoveUci: 'c1e3',
    winLoss: 0,
    moverWinBest: 65,
    moverWinSecondBest: 65 - (GREAT_MOVE_MIN_WIN_GAP - 2),
  });
  assert.equal(smallGap.isGreat, false);

  // Already completely won even with 2nd-best (>= 90%) -> NOT Great
  const alreadyWon = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 20,
    isTrivialRecapture: false,
    playedUci: 'd1h5',
    bestMoveUci: 'd1h5',
    secondBestMoveUci: 'd1f3',
    winLoss: 0,
    moverWinBest: 100,
    moverWinSecondBest: GREAT_MOVE_MAX_SECOND_BEST_WIN,
  });
  assert.equal(alreadyWon.isGreat, false);

  // Played the 2nd-best move instead of best -> NOT Great
  const playedSecond = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 20,
    isTrivialRecapture: false,
    playedUci: 'e1g1',
    bestMoveUci: 'd3h7',
    secondBestMoveUci: 'e1g1',
    winLoss: 1.0,
    moverWinBest: 78,
    moverWinSecondBest: 52,
  });
  assert.equal(playedSecond.isGreat, false);

  // Chess.com standard: Only-sound check escape while already winning (-3.5 / +350 mover cp -> 78.4%)
  // where 2nd-best drops >= 1.5 pawns (+180 cp -> 66.1%, winGap 12.3% < 18%) -> STILL Great (!)
  const winningOnlyCheckEscape = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 2,
    isTrivialRecapture: false,
    fenBefore: '5k2/3Npppp/8/8/8/8/5PPP/4R1K1 b - - 0 25',
    playedUci: 'f8g8',
    bestMoveUci: 'f8g8',
    secondBestMoveUci: 'f8e8',
    winLoss: 0,
    moverWinBest: 78.4,
    moverWinSecondBest: 66.1,
    moverBestCp: 350,
    moverSecondBestCp: 180,
  });
  assert.equal(winningOnlyCheckEscape.isGreat, true);
  assert.equal(winningOnlyCheckEscape.isOnlySoundMove, true);
  assert.equal(winningOnlyCheckEscape.onlySoundMoveReason, 'check_escape_only_sound');

  // Critical non-check position while already winning (+350 cp -> 78.4%) where 2nd-best drops >= 2.0 pawns (+130 cp -> 61.8%) -> Great (!)
  const winningCriticalOnlyMove = evaluateGreatMoveQualification({
    isTheory: false,
    isForced: false,
    legalMoveCountBefore: 18,
    isTrivialRecapture: false,
    fenBefore: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7',
    playedUci: 'c1g5',
    bestMoveUci: 'c1g5',
    secondBestMoveUci: 'c1e3',
    winLoss: 0,
    moverWinBest: 78.4,
    moverWinSecondBest: 61.8,
    moverBestCp: 350,
    moverSecondBestCp: 130,
  });
  assert.equal(winningCriticalOnlyMove.isGreat, true);
  assert.equal(winningCriticalOnlyMove.isOnlySoundMove, true);
});

test('detectGreatMoveSpecialMoment detects Greek Gift bishop sacrifice, queen sacrifice, forced mate, and ignores pawn moves', () => {
  // 1. Greek Gift Bxh7+! (Bishop takes pawn on h7, Black King can legally capture Kxh7 for +2 net gain)
  const greekFenBefore = 'rnbq1rk1/ppp2ppp/4pn2/3p4/1b1P4/2NBPN2/PPP2PPP/R1BQK2R w KQ - 0 7';
  const cGreek = new Chess(greekFenBefore);
  cGreek.move({ from: 'd3', to: 'h7' });
  const greekFenAfter = cGreek.fen();

  assert.equal(
    detectGreatMoveSpecialMoment({
      fenBefore: greekFenBefore,
      fenAfter: greekFenAfter,
      playedUci: 'd3h7',
      moverMateAfter: null,
    }),
    'sacrifice'
  );

  // 2. Pawn push onto attacked square MUST NOT trigger sacrifice (pawns excluded)
  const pawnFenBefore = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const cPawn = new Chess(pawnFenBefore);
  cPawn.move({ from: 'd2', to: 'd4' });
  assert.equal(
    detectGreatMoveSpecialMoment({
      fenBefore: pawnFenBefore,
      fenAfter: cPawn.fen(),
      playedUci: 'd2d4',
      moverMateAfter: null,
    }),
    null
  );

  // 3. Quiet/safe move that forces checkmate in 2 -> 'mate'
  const mateSeqFenBefore = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  const cMate = new Chess(mateSeqFenBefore);
  cMate.move({ from: 'd1', to: 'd8' }); // Rd8# checkmate!
  assert.equal(
    detectGreatMoveSpecialMoment({
      fenBefore: mateSeqFenBefore,
      fenAfter: cMate.fen(),
      playedUci: 'd1d8',
      moverMateAfter: 1,
    }),
    'mate'
  );

  // Localized special moment labels (AR & EN)
  assert.equal(getGreatMoveSpecialLabel('sacrifice', 'ar'), 'تضحية حاسمة!');
  assert.equal(getGreatMoveSpecialLabel('sacrifice', 'en'), 'Decisive sacrifice!');
  assert.equal(getGreatMoveSpecialLabel('mate', 'ar'), 'ضربة قاضية — النقلة الوحيدة!');
  assert.equal(getGreatMoveSpecialLabel('mate', 'en'), 'Knockout — the only move!');
});

test('buildAnalyzedGame promotes qualifying MultiPV=2 move to Great (!) for both White and Black perspectives and respects Anti-Spoiler badge guard', () => {
  // Simple tactical sequence ending in a non-book move with MultiPV=2 secondBestCp populated
  const rawGame = {
    gameId: 'great_test_1',
    platform: 'lichess' as const,
    timeClass: 'rapid' as const,
    username: 'BlackHero',
    whiteName: 'WhiteOp',
    blackName: 'BlackHero',
    whiteRating: 1800,
    blackRating: 1820,
    winner: 'black' as const,
    status: 'mate',
    speed: 'rapid' as const,
    createdAt: Date.now(),
    eco: 'C50',
    openingName: 'Italian Game',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '',
    movesSanOrSpaceSeparated: 'e4 e5 Nf3 Nc6 Bc4 Nd4 c3 Nxf3+ Qxf3 Qf6',
  };

  // Plies 1..10: make ply 8 (Nxf3+ by Black) a qualifying Great Move (best = -250 white cp => ~72% for Black, 2nd best = +100 white cp => ~41% for Black => gap ~31%!)
  const plyEvals = [
    { cp: 20, bestMoveUci: 'e2e4' },
    { cp: 20, bestMoveUci: 'e7e5' },
    { cp: 25, bestMoveUci: 'g1f3' },
    { cp: 25, bestMoveUci: 'b8c6' },
    { cp: 20, bestMoveUci: 'f1c4' },
    { cp: 80, bestMoveUci: 'g8f6' }, // 3... Nd4
    { cp: -250, bestMoveUci: 'f3d4' }, // 4. c3 blunder -> Black is winning ONLY with Nxf3+
    {
      cp: -260,
      bestMoveUci: 'd4f3',
      bestEvalCp: -260,
      secondBestCp: 100, // White +1.0 => Black ~41% vs ~72% => gap ~31% >= 18%
      secondBestMoveUci: 'd4c6',
    },
    { cp: -260, bestMoveUci: 'd1f3' },
    { cp: -270, bestMoveUci: 'd8f6' },
  ];

  const analyzed = buildAnalyzedGame(rawGame, plyEvals, 'Stockfish WASM', {
    analysisDepth: 14,
    engineBackend: 'stockfish',
  });

  const blackGreatPly = analyzed.moves[7]; // ply 8: 4... Nxf3+
  assert.equal(blackGreatPly.san, 'Nxf3+');
  assert.equal(blackGreatPly.color, 'black');
  assert.equal(blackGreatPly.classification, 'Great');
  assert.ok((blackGreatPly.greatMoveWinGap ?? 0) >= 25);

  // On-board badge resolves cleanly and respects Anti-Spoiler Guard
  assert.equal(
    resolveOnBoardBadgeKind({
      classification: 'Great',
      greatMoveSpecial: null,
      isAntiSpoilerActive: false,
    }),
    'great'
  );
  assert.equal(
    resolveOnBoardBadgeKind({
      classification: 'Great',
      greatMoveSpecial: 'sacrifice',
      isAntiSpoilerActive: false,
    }),
    'great-special'
  );
  assert.equal(
    resolveOnBoardBadgeKind({
      classification: 'Great',
      greatMoveSpecial: 'sacrifice',
      isAntiSpoilerActive: true,
    }),
    null
  );

  // Pass 2 depth stays fast and lightweight
  assert.equal(resolvePass2MultiPvDepth(16), 12);
  assert.equal(resolvePass2MultiPvDepth(14), 12);
  assert.equal(resolvePass2MultiPvDepth(12), 10);
  assert.equal(resolvePass2MultiPvDepth(10), 10);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedMove } from '../types/chess';
import {
  buildPreviewLineState,
  computeBoardScrollTargetTop,
  detectCentralPawnBreak,
  detectEndgameKingActivation,
  detectFianchettoMove,
  detectKnightOutpost,
  detectRookSeventhOrDoubled,
  detectVerifiedFork,
  detectVerifiedPin,
  evaluateMoveCoach,
  isPassedPawnOnBoard,
  jumpPreviewLine,
  resolveCoachUserColor,
  resolveInitialGameAnalysisPly,
  simulateHorizonSafeMaterialDelta,
  stepPreviewLine,
} from './moveCoach';
import { OPENING_PERSONALITY_DICTIONARY } from './openingPersonality';

function makeMove(overrides: Partial<AnalyzedMove> & { fenBefore: string; uci: string }): AnalyzedMove {
  const chess = new Chess(overrides.fenBefore);
  const from = overrides.uci.slice(0, 2);
  const to = overrides.uci.slice(2, 4);
  const promotion = overrides.uci.length >= 5 ? overrides.uci[4] : undefined;
  const applied = chess.move({ from, to, promotion });
  assert.ok(applied, `Expected legal UCI move ${overrides.uci} on ${overrides.fenBefore}`);

  const moveKind = applied.san.startsWith('O-O')
    ? 'castling'
    : applied.san.includes('=')
    ? 'promotion'
    : applied.san.includes('+') || applied.san.includes('#')
    ? 'check'
    : applied.san.includes('x')
    ? 'capture'
    : 'quiet';

  return {
    ply: overrides.ply ?? 10,
    moveNumber: overrides.moveNumber ?? 5,
    color: applied.color === 'w' ? 'white' : 'black',
    isUserMove: overrides.isUserMove ?? true,
    san: applied.san,
    uci: overrides.uci,
    fenBefore: overrides.fenBefore,
    fenAfter: chess.fen(),
    cpBefore: overrides.cpBefore ?? 0,
    cpAfter: overrides.cpAfter ?? 0,
    mateBefore: overrides.mateBefore ?? null,
    mateAfter: overrides.mateAfter ?? null,
    cpLoss: overrides.cpLoss ?? 0,
    winBefore: overrides.winBefore ?? 50,
    winAfter: overrides.winAfter ?? 50,
    winLoss: overrides.winLoss ?? 0,
    accuracy: overrides.accuracy ?? 95,
    classification: overrides.classification ?? 'Best',
    evalSource: 'Stockfish WASM',
    bestMoveUci: overrides.bestMoveUci,
    bestMoveSan: overrides.bestMoveSan,
    opponentBestResponseUci: overrides.opponentBestResponseUci,
    opponentBestResponseSan: overrides.opponentBestResponseSan,
    pvLineUci: overrides.pvLineUci,
    replyPvLineUci: overrides.replyPvLineUci,
    clockSeconds: null,
    timeSpentSeconds: null,
    phase: overrides.phase ?? 'middlegame',
    pieceInvolved: applied.piece,
    moveKind,
    isForced: overrides.isForced ?? false,
    isTheory: overrides.isTheory ?? false,
  };
}

const ARABIC_REGEX = /[\u0600-\u06FF]/;

test('Priority 1: Checkmate delivered, forced mate, missed mate, and allows mate (AR & EN)', () => {
  // Fool's mate delivery: Qh4#
  const mateMove = makeMove({
    fenBefore: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
    uci: 'd8h4',
    cpBefore: 10000,
    cpAfter: 10000,
    mateBefore: 1,
    mateAfter: 1,
    classification: 'Best',
  });
  const mateAr = evaluateMoveCoach({ move: mateMove, userColor: 'black', language: 'ar' });
  const mateEn = evaluateMoveCoach({ move: mateMove, userColor: 'black', language: 'en' });
  assert.equal(mateAr.reasonCategory, 'checkmate_delivered');
  assert.equal(mateEn.reasonCategory, 'checkmate_delivered');
  assert.ok(!ARABIC_REGEX.test(mateEn.explanation));

  // Blunder allowing mate in 2
  const allowsMate = makeMove({
    fenBefore: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/8/PPPPPP1P/RNBQKBNR w KQkq - 0 2',
    uci: 'f2f3',
    cpBefore: -120,
    cpAfter: -10000,
    mateBefore: null,
    mateAfter: -1,
    classification: 'Blunder',
    bestMoveUci: 'd2d4',
    bestMoveSan: 'd4',
  });
  const amAr = evaluateMoveCoach({ move: allowsMate, userColor: 'white', language: 'ar' });
  const amEn = evaluateMoveCoach({ move: allowsMate, userColor: 'white', language: 'en' });
  assert.equal(amAr.reasonCategory, 'allows_mate');
  assert.equal(amEn.reasonCategory, 'allows_mate');
  assert.ok(amAr.explanation.includes('كش مات'));
  assert.ok(!ARABIC_REGEX.test(amEn.explanation));

  // Missed mate in 2 -> MissedOpportunity badge
  const missedMate = makeMove({
    fenBefore: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    uci: 'd2d3',
    cpBefore: 10000,
    cpAfter: 40,
    mateBefore: 1,
    mateAfter: null,
    classification: 'Blunder',
    bestMoveUci: 'h5f7',
    bestMoveSan: 'Qxf7#',
  });
  const mmAr = evaluateMoveCoach({ move: missedMate, userColor: 'white', language: 'ar' });
  const mmEn = evaluateMoveCoach({ move: missedMate, userColor: 'white', language: 'en' });
  assert.equal(mmAr.reasonCategory, 'missed_mate');
  assert.equal(mmAr.badgeType, 'MissedOpportunity');
  assert.equal(mmEn.badgeLabel, 'Missed Opportunity');
  assert.ok(!ARABIC_REGEX.test(mmEn.explanation));
});

test('Priority 2: Hanging piece names exact piece & square (c6) and requires eval confirmation', () => {
  // Black knight on c6 is attacked by White bishop on b5? Let's make Black move a defender away so c6 knight is truly undefended and captured by White queen/rook.
  // Position: White Ra6? Better: White Queen on c2, Black Knight on c6 defended only by pawn on b7? No, make Black move Qb6->a5 leaving Nc6 completely undefended against Qxc6!
  const fenBefore = '4k3/4pppp/1qn5/8/8/8/2Q2PPP/4K3 b - - 0 1';
  const blunderMove = makeMove({
    fenBefore,
    uci: 'b6a7', // Leaves Nc6 completely undefended against Qxc6+
    cpBefore: 0,
    cpAfter: -420, // User is Black: Black loses 4.2 pawns
    classification: 'Blunder',
    bestMoveUci: 'e7e6',
    bestMoveSan: 'e6',
    replyPvLineUci: ['c2c6', 'e8f8', 'c6c8'],
  });

  const ar = evaluateMoveCoach({ move: blunderMove, userColor: 'black', language: 'ar' });
  const en = evaluateMoveCoach({ move: blunderMove, userColor: 'black', language: 'en' });
  assert.equal(ar.reasonCategory, 'hanging_piece');
  assert.ok(ar.explanation.includes('الحصان') && ar.explanation.includes('c6'));
  assert.equal(en.reasonCategory, 'hanging_piece');
  assert.ok(en.explanation.toLowerCase().includes('knight') && en.explanation.includes('c6'));
  assert.ok(!ARABIC_REGEX.test(en.explanation));

  // Mandatory Eval Cross-Check: if eval swing is tiny (< 2.0 pawns), must NOT claim hanging minor piece!
  const lowEvalMove = { ...blunderMove, cpBefore: 0, cpAfter: -40, classification: 'Inaccuracy' as const };
  const lowRes = evaluateMoveCoach({ move: lowEvalMove, userColor: 'black', language: 'en' });
  assert.notEqual(lowRes.reasonCategory, 'hanging_piece');
});

test('Priority 2: Horizon-safe PV simulation settles odd-ply capture exchanges cleanly', () => {
  // White has Queen on d1 defending Knight on d4? Let's test 1-ply PV ['e5d4'] where White recaptures Qxd4 on next ply!
  const fen = '4k3/8/8/4p3/3N4/8/8/3QK3 b - - 0 1';
  // Black captures Nxd4 with exd4 (odd 1-ply PV), but White has Qxd4!
  const sim = simulateHorizonSafeMaterialDelta(fen, ['e5d4'], 'w', 6);
  // White lost Knight (3) and won Pawn (1), net = -2 (not -3 because Queen recaptured the pawn on d4!)
  assert.equal(sim.netMaterialDelta, -2);

  // Equal trade settled: White bishop on d4 defended by Qd1, Black bishop on g7 captures Bxd4 (1-ply PV) -> Qxd4 settles to 0!
  const equalFen = '4k3/6b1/8/8/3B4/8/8/3QK3 b - - 0 1';
  const equalSim = simulateHorizonSafeMaterialDelta(equalFen, ['g7d4'], 'w', 6);
  assert.equal(equalSim.netMaterialDelta, 0);
});

test('Priority 2: Missed free piece detected when bestMove captures undefended enemy piece', () => {
  // White rook on e1 can take undefended Black knight on e5, but plays a3 instead
  const fenBefore = '4k3/5ppp/8/4n3/8/8/P4PPP/4R1K1 w - - 0 1';
  const move = makeMove({
    fenBefore,
    uci: 'a2a3',
    cpBefore: 350,
    cpAfter: 10,
    classification: 'Blunder',
    bestMoveUci: 'e1e5',
    bestMoveSan: 'Rxe5+',
    pvLineUci: ['e1e5', 'e8d7'],
  });
  const ar = evaluateMoveCoach({ move, userColor: 'white', language: 'ar' });
  const en = evaluateMoveCoach({ move, userColor: 'white', language: 'en' });
  assert.equal(ar.reasonCategory, 'missed_free_piece');
  assert.ok(ar.explanation.includes('e5') && ar.explanation.includes('الحصان'));
  assert.equal(en.reasonCategory, 'missed_free_piece');
  assert.ok(en.explanation.includes('e5') && en.explanation.toLowerCase().includes('knight'));
});

test('Priority 3: Programmatically verified fork rejects immediately capturable false forks', () => {
  // Real safe fork: White Knight jumps to c7 forking Black King on e8 and Rook on a8 (c7 is not attacked!)
  const realForkFen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1';
  const forkMove = makeMove({
    fenBefore: realForkFen,
    uci: 'b5c7',
    cpBefore: 400,
    cpAfter: 500,
    classification: 'Best',
  });
  const resEn = evaluateMoveCoach({ move: forkMove, userColor: 'white', language: 'en' });
  const resAr = evaluateMoveCoach({ move: forkMove, userColor: 'white', language: 'ar' });
  assert.equal(resEn.reasonCategory, 'fork_played');
  assert.equal(resAr.reasonCategory, 'fork_played');
  assert.ok(resAr.explanation.includes('شوكة') && resAr.explanation.includes('c7'));

  // False fork: White Knight on c7 attacks King e8 & Rook a8, BUT Black has a pawn on b6? Wait: pawn on d8? No, Black Rook on c8 or Pawn on b8? Put Black Bishop on e5 or Queen on c6 capturing c7 for free!
  const fakeForkChess = new Chess('r3k3/2N5/2q5/8/8/8/8/4K3 b - - 0 1');
  const fakeCheck = detectVerifiedFork(fakeForkChess, 'c7', 'w');
  assert.equal(fakeCheck.isFork, false);
});

test('Priority 3: Double check, discovered check, and verified passed pawn', () => {
  // Double check: White Rook on e1, White Bishop on e5 moves to g7 exposing Re1 AND checking Ke8? Let's make Bishop on e5 move to d6+ (discovered) or Nf6+ with Re1 (double check)
  // White Knight on e4 moves to f6++ while White Rook on e1 checks Black King on e8!
  const dblFen = '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1';
  const dblMove = makeMove({
    fenBefore: dblFen,
    uci: 'e4f6',
    cpBefore: 500,
    cpAfter: 600,
    classification: 'Best',
  });
  assert.equal(
    evaluateMoveCoach({ move: dblMove, userColor: 'white', language: 'en' }).reasonCategory,
    'double_check'
  );

  // Discovered check: White Knight on e4 moves to c5+ uncovering White Rook on e1 checking Black King on e8
  const discMove = makeMove({
    fenBefore: dblFen,
    uci: 'e4c5',
    cpBefore: 400,
    cpAfter: 450,
    classification: 'Best',
  });
  assert.equal(
    evaluateMoveCoach({ move: discMove, userColor: 'white', language: 'en' }).reasonCategory,
    'discovered_check'
  );

  // Passed pawn verification: White pawn on d5 with no Black pawns on c/d/e ahead
  assert.equal(isPassedPawnOnBoard(new Chess('4k3/p6p/8/3P4/8/8/8/4K3 b - - 0 1'), 'd5', 'w'), true);
  // Blocked by adjacent-file enemy pawn on e6 -> NOT passed!
  assert.equal(isPassedPawnOnBoard(new Chess('4k3/8/4p3/3P4/8/8/8/4K3 b - - 0 1'), 'd5', 'w'), false);
});

test('Priority 4: Castling, opening development, and rook on open file', () => {
  const castleFen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  const castleMove = makeMove({
    fenBefore: castleFen,
    uci: 'e1g1',
    cpBefore: 30,
    cpAfter: 30,
    classification: 'Best',
    phase: 'opening',
    moveNumber: 4,
  });
  const castleAr = evaluateMoveCoach({ move: castleMove, userColor: 'white', language: 'ar' });
  const castleEn = evaluateMoveCoach({ move: castleMove, userColor: 'white', language: 'en' });
  assert.equal(castleAr.reasonCategory, 'castling');
  assert.equal(castleAr.perspective, 'user');
  assert.equal(castleAr.actorLabel, 'نقلتك');
  assert.equal(castleAr.explanation, 'أحسنت — تبييت ممتاز لتأمين ملكك وإدخال الرخ في اللعب.');
  assert.equal(castleEn.actorLabel, 'Your Move');
  assert.equal(castleEn.explanation, 'Great castling to secure your king and activate your rook.');

  // Rook placed on open e-file
  const rookFen = '4k3/ppp2ppp/8/8/8/8/PPP2PPP/3R2K1 w - - 0 15';
  const rookMove = makeMove({
    fenBefore: rookFen,
    uci: 'd1e1',
    cpBefore: 50,
    cpAfter: 60,
    classification: 'Best',
    phase: 'middlegame',
    moveNumber: 15,
  });
  assert.equal(
    evaluateMoveCoach({ move: rookMove, userColor: 'white', language: 'en' }).reasonCategory,
    'rook_open_file'
  );
});

test('Preview actions on cached game without stored PV request on-demand calculation and preview state machine clamps safely', () => {
  const fenBefore = '4k3/4pppp/1qn5/8/8/8/2Q2PPP/4K3 b - - 0 1';
  const cachedBlunderNoPv = makeMove({
    fenBefore,
    uci: 'b6a7',
    cpBefore: 0,
    cpAfter: -400,
    classification: 'Blunder',
    // Explicitly omit pvLineUci & replyPvLineUci to simulate legacy cached IndexedDB game
  });

  const resAr = evaluateMoveCoach({ move: cachedBlunderNoPv, userColor: 'black', language: 'ar' });
  assert.equal(resAr.reasonCategory, 'hanging_piece');
  assert.ok(resAr.explanation.includes('c6'));
  assert.equal(resAr.actions.length, 2);
  assert.equal(resAr.actions[0].kind, 'refutation');
  assert.equal(resAr.actions[0].label, 'لماذا هي خاطئة؟');
  assert.equal(resAr.actions[0].needsOnDemandPv, true);
  assert.equal(resAr.actions[1].kind, 'bestMove');
  assert.equal(resAr.actions[1].label, 'النقلة الأفضل');
  assert.equal(resAr.actions[1].needsOnDemandPv, true);

  const line = buildPreviewLineState({
    kind: 'refutation',
    startFen: cachedBlunderNoPv.fenAfter,
    pvUci: ['c2c6', 'e8f8', 'c6c8'],
  });
  assert.equal(line.steps.length, 4); // step 0 (start) + 3 plies
  assert.equal(line.currentIndex, 1);
  assert.equal(line.steps[1].moveSan, 'Qxc6+');
  assert.equal(stepPreviewLine(line, 1).currentIndex, 2);
  assert.equal(stepPreviewLine(line, 99).currentIndex, 3);
  assert.equal(stepPreviewLine(line, -99).currentIndex, 0);
  assert.equal(jumpPreviewLine(line, 2).currentIndex, 2);
});

test('resolveInitialGameAnalysisPly opens at Ply 0 by default and preserves explicit deep-linked plies', () => {
  assert.equal(resolveInitialGameAnalysisPly(undefined, 80), 0);
  assert.equal(resolveInitialGameAnalysisPly(undefined, 0), 0);
  assert.equal(resolveInitialGameAnalysisPly(0, 80), 0);
  assert.equal(resolveInitialGameAnalysisPly(16, 80), 16);
  assert.equal(resolveInitialGameAnalysisPly(120, 80), 80);
  assert.equal(resolveInitialGameAnalysisPly(-5, 80), 0);
});

test('resolveCoachUserColor detects neutral uploaded PGNs vs owned games', () => {
  assert.equal(
    resolveCoachUserColor({
      gameId: 'lichess_abc123',
      userColor: 'white',
      username: 'AhmadChess',
      linkedUsernames: ['AhmadChess'],
    }),
    'w'
  );
  assert.equal(
    resolveCoachUserColor({
      gameId: 'chesscom_999',
      userColor: 'black',
      username: 'AhmadChess',
      linkedUsernames: ['AhmadChess'],
    }),
    'b'
  );
  // Neutral uploaded PGN with generic or unrelated username -> null
  assert.equal(
    resolveCoachUserColor({
      gameId: 'pgn_1700000000_0',
      userColor: 'white',
      username: 'White',
      linkedUsernames: ['AhmadChess'],
    }),
    null
  );
  assert.equal(
    resolveCoachUserColor({
      gameId: 'pgn_1700000000_1',
      userColor: 'white',
      username: 'MagnusCarlsen',
      linkedUsernames: ['AhmadChess'],
    }),
    null
  );
  // Uploaded PGN matching a linked username -> preserves player color
  assert.equal(
    resolveCoachUserColor({
      gameId: 'pgn_1700000000_2',
      userColor: 'black',
      username: 'ahmadchess',
      linkedUsernames: ['AhmadChess'],
    }),
    'b'
  );
});

test('Move Coach adapts actor tag, phrasing, and preview actions across user, opponent, and neutral perspectives', () => {
  const fenBefore = '4k3/4pppp/1qn5/8/8/8/2Q2PPP/4K3 b - - 0 1';
  const opponentBlunder = makeMove({
    fenBefore,
    uci: 'b6a7', // Black leaves Nc6 undefended against Qxc6+
    isUserMove: false,
    cpBefore: 0,
    cpAfter: 420, // From White (user) perspective, White jumps to +4.2
    classification: 'Blunder',
    bestMoveUci: 'e7e6',
    bestMoveSan: 'e6',
    pvLineUci: ['e7e6', 'e1g1'],
    replyPvLineUci: ['c2c6', 'e8f8', 'c6c8'],
  });

  // 1) User is White ('w'), mover is Black -> Opponent perspective
  const oppAr = evaluateMoveCoach({
    move: opponentBlunder,
    userColor: 'w',
    evalPerspectiveColor: 'white',
    language: 'ar',
  });
  const oppEn = evaluateMoveCoach({
    move: opponentBlunder,
    userColor: 'w',
    evalPerspectiveColor: 'white',
    language: 'en',
  });

  assert.equal(oppAr.perspective, 'opponent');
  assert.equal(oppAr.actorLabel, 'نقلة الخصم');
  assert.equal(oppAr.reasonCategory, 'hanging_piece');
  assert.ok(oppAr.explanation.includes('الخصم') && oppAr.explanation.includes('c6'));
  assert.equal(oppAr.actions.length, 2);
  assert.equal(oppAr.actions[0].kind, 'refutation');
  assert.equal(oppAr.actions[0].label, 'كيف تعاقبه؟');
  assert.equal(oppAr.actions[0].startFen, opponentBlunder.fenAfter);
  assert.equal(oppAr.actions[1].kind, 'bestMove');
  assert.equal(oppAr.actions[1].label, 'أفضل رد للخصم');
  assert.equal(oppAr.actions[1].startFen, opponentBlunder.fenBefore);

  assert.equal(oppEn.perspective, 'opponent');
  assert.equal(oppEn.actorLabel, "Opponent's Move");
  assert.equal(oppEn.reasonCategory, 'hanging_piece');
  assert.ok(oppEn.explanation.toLowerCase().includes('opponent') && oppEn.explanation.includes('c6'));
  assert.ok(!ARABIC_REGEX.test(oppEn.explanation));
  assert.equal(oppEn.actions[0].label, 'How to Punish');
  assert.equal(oppEn.actions[1].label, "Opponent's Best");
  assert.ok(!ARABIC_REGEX.test(oppEn.actions[0].label));
  assert.ok(!ARABIC_REGEX.test(oppEn.actions[1].label));

  // 2) Neutral PGN (userColor === null) -> omits actor tag, refers to White/Black, keeps standard buttons
  const neutralAr = evaluateMoveCoach({
    move: opponentBlunder,
    userColor: null,
    evalPerspectiveColor: 'white',
    language: 'ar',
  });
  const neutralEn = evaluateMoveCoach({
    move: opponentBlunder,
    userColor: null,
    evalPerspectiveColor: 'white',
    language: 'en',
  });

  assert.equal(neutralAr.perspective, 'neutral');
  assert.equal(neutralAr.actorLabel, null);
  assert.equal(neutralAr.reasonCategory, 'hanging_piece');
  assert.ok(neutralAr.explanation.includes('الأسود') && neutralAr.explanation.includes('c6'));
  assert.equal(neutralAr.actions[0].label, 'لماذا هي خاطئة؟');
  assert.equal(neutralAr.actions[1].label, 'النقلة الأفضل');

  assert.equal(neutralEn.perspective, 'neutral');
  assert.equal(neutralEn.actorLabel, null);
  assert.ok(neutralEn.explanation.includes('Black') && neutralEn.explanation.includes('c6'));
  assert.ok(!ARABIC_REGEX.test(neutralEn.explanation));
  assert.equal(neutralEn.actions[0].label, 'Show Refutation');
  assert.equal(neutralEn.actions[1].label, 'Show Best Move');

  // Preview titleLabel preservation
  const punishLine = buildPreviewLineState({
    kind: 'refutation',
    titleLabel: oppAr.actions[0].label,
    startFen: oppAr.actions[0].startFen,
    pvUci: oppAr.actions[0].storedPvUci,
  });
  assert.equal(punishLine.titleLabel, 'كيف تعاقبه؟');
  assert.equal(punishLine.steps[1].moveSan, 'Qxc6+');
});

test('computeBoardScrollTargetTop aligns board cleanly below sticky header with padding', () => {
  // Mobile/short viewport where board starts below a tall wrapped sub-header -> align board top cleanly
  assert.equal(
    computeBoardScrollTargetTop({
      boardRectTop: -350,
      currentScrollY: 1200,
      stickyHeaderHeight: 56,
      padding: 12,
      boardHeight: 420,
      viewportHeight: 844,
    }),
    782
  );
  // Desktop viewport where full board (top=120, height=500 -> bottom=620) already fits inside 900px viewport -> scroll cleanly to 0
  assert.equal(
    computeBoardScrollTargetTop({
      boardRectTop: -880,
      currentScrollY: 1000,
      stickyHeaderHeight: 0,
      padding: 12,
      boardHeight: 500,
      viewportHeight: 900,
    }),
    0
  );
  // Clamps cleanly at 0 when board is already near top
  assert.equal(
    computeBoardScrollTargetTop({
      boardRectTop: 40,
      currentScrollY: 0,
      stickyHeaderHeight: 56,
      padding: 12,
    }),
    0
  );
});

test('Opening Personality Dictionary covers 40+ openings and fires perspective-aware Sicilian & e4 commentary', () => {
  const keys = Object.keys(OPENING_PERSONALITY_DICTIONARY);
  assert.ok(keys.length >= 40, `Expected >= 40 openings, got ${keys.length}`);

  // Verify 100% EN has zero Arabic leakage across every entry
  for (const key of keys) {
    const entry = OPENING_PERSONALITY_DICTIONARY[key];
    assert.ok(!ARABIC_REGEX.test(entry.copy.userEn), `Arabic leak in ${key} userEn`);
    assert.ok(!ARABIC_REGEX.test(entry.copy.opponentEn), `Arabic leak in ${key} opponentEn`);
    assert.ok(!ARABIC_REGEX.test(entry.copy.neutralEn), `Arabic leak in ${key} neutralEn`);
  }

  // 1. e4
  const e4Move = makeMove({
    fenBefore: new Chess().fen(),
    uci: 'e2e4',
    ply: 1,
    moveNumber: 1,
    classification: 'Book',
    phase: 'opening',
  });
  const e4Ar = evaluateMoveCoach({
    move: e4Move,
    userColor: 'w',
    language: 'ar',
    moveHistorySan: ['e4'],
  });
  assert.equal(e4Ar.reasonCategory, 'opening_personality');
  assert.ok(e4Ar.explanation.includes('e4') && e4Ar.explanation.includes('الوسط'));

  // 1... c5 (Sicilian Defense) - User playing Black
  const c5Move = makeMove({
    fenBefore: e4Move.fenAfter,
    uci: 'c7c5',
    ply: 2,
    moveNumber: 1,
    isUserMove: true,
    classification: 'Book',
    phase: 'opening',
  });
  const sicUserAr = evaluateMoveCoach({
    move: c5Move,
    userColor: 'b',
    language: 'ar',
    moveHistorySan: ['e4', 'c5'],
  });
  const sicUserEn = evaluateMoveCoach({
    move: c5Move,
    userColor: 'b',
    language: 'en',
    moveHistorySan: ['e4', 'c5'],
  });
  const sicOppAr = evaluateMoveCoach({
    move: c5Move,
    userColor: 'w',
    language: 'ar',
    moveHistorySan: ['e4', 'c5'],
  });
  assert.equal(sicUserAr.reasonCategory, 'opening_personality');
  assert.ok(sicUserAr.explanation.includes('الدفاع الصقلي (c5)'));
  assert.equal(sicUserEn.reasonCategory, 'opening_personality');
  assert.ok(sicUserEn.explanation.includes('Sicilian Defense (c5)'));
  assert.ok(!ARABIC_REGEX.test(sicUserEn.explanation));
  assert.equal(sicOppAr.perspective, 'opponent');
  assert.ok(sicOppAr.explanation.includes('الخصم') && sicOppAr.explanation.includes('الدفاع الصقلي'));

  // Nimzo-Indian 3... Bb4 should trigger Opening Personality (not be shadowed by generic tactical_pin)
  const nimzo = new Chess();
  for (const san of ['d4', 'Nf6', 'c4', 'e6', 'Nc3']) nimzo.move(san);
  const bb4Move = makeMove({
    fenBefore: nimzo.fen(),
    uci: 'f8b4',
    ply: 6,
    moveNumber: 3,
    classification: 'Book',
    phase: 'opening',
  });
  const nimzoRes = evaluateMoveCoach({
    move: bb4Move,
    userColor: 'b',
    language: 'en',
    moveHistorySan: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
  });
  assert.equal(nimzoRes.reasonCategory, 'opening_personality');
  assert.ok(nimzoRes.explanation.includes('Nimzo-Indian'));
});

test('Verifiable detectors: Pin, Fianchetto, Central Pawn Break, Recapture vs Trade, Rook 7th/Doubled, Knight Outpost, Endgame King', () => {
  // 1. Tactical Pin (absolute pin: Bb5 pinning Nc6 to Ke8 with d7 cleared)
  const pinFen = 'r1bqkbnr/ppp1pppp/2n5/8/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4';
  const pinMove = makeMove({
    fenBefore: pinFen,
    uci: 'f1b5',
    ply: 7,
    moveNumber: 4,
    classification: 'Best',
  });
  const pinCheck = detectVerifiedPin(new Chess(pinMove.fenAfter), 'b5', 'w');
  assert.equal(pinCheck.isPin, true);
  assert.equal(pinCheck.isAbsolute, true);
  assert.equal(pinCheck.pinnedSquare, 'c6');
  const pinAr = evaluateMoveCoach({ move: pinMove, userColor: 'w', language: 'ar' });
  const pinEn = evaluateMoveCoach({ move: pinMove, userColor: 'w', language: 'en' });
  assert.equal(pinAr.reasonCategory, 'tactical_pin');
  assert.ok(pinAr.explanation.includes('ربط تكتيكي') && pinAr.explanation.includes('c6'));
  assert.equal(pinEn.reasonCategory, 'tactical_pin');
  assert.ok(!ARABIC_REGEX.test(pinEn.explanation));

  // 2. Fianchetto setup (g3) & completion (Bg2)
  const fianSetupFen = 'rnbqkbnr/pppppppp/8/8/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 2';
  const g3Move = makeMove({ fenBefore: fianSetupFen, uci: 'g2g3', ply: 5, moveNumber: 3, classification: 'Good' });
  assert.equal(detectFianchettoMove(new Chess(fianSetupFen), new Chess(g3Move.fenAfter), 'g2', 'g3', 'w')?.kind, 'setup');
  const g3Coach = evaluateMoveCoach({ move: g3Move, userColor: 'w', language: 'ar' });
  assert.equal(g3Coach.reasonCategory, 'fianchetto');

  const fianDoneFen = 'rnbqkb1r/pppppppp/5n2/8/3P4/5NP1/PPP1PP1P/RNBQKB1R w KQkq - 0 3';
  const bg2Move = makeMove({ fenBefore: fianDoneFen, uci: 'f1g2', ply: 7, moveNumber: 4, classification: 'Best' });
  assert.equal(detectFianchettoMove(new Chess(fianDoneFen), new Chess(bg2Move.fenAfter), 'f1', 'g2', 'w')?.kind, 'completed');
  const bg2Coach = evaluateMoveCoach({ move: bg2Move, userColor: 'w', language: 'en' });
  assert.equal(bg2Coach.reasonCategory, 'fianchetto');
  assert.ok(bg2Coach.explanation.includes('g2'));

  // 3. Central Pawn Break (c5 challenging White d4 pawn)
  const breakFen = 'rnbqk2r/ppp1bppp/4pn2/8/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 0 6';
  const c5Break = makeMove({ fenBefore: breakFen, uci: 'c7c5', ply: 12, moveNumber: 6, classification: 'Best' });
  assert.equal(detectCentralPawnBreak(new Chess(c5Break.fenAfter), 'c5', 'b')?.attackedCenterSquare, 'd4');
  const breakCoach = evaluateMoveCoach({ move: c5Break, userColor: 'b', language: 'ar' });
  assert.equal(breakCoach.reasonCategory, 'central_pawn_break');
  assert.ok(breakCoach.explanation.includes('d4'));

  // 4. Natural Recapture vs Voluntary Trade
  const recapStart = 'r1bqkbnr/pp1ppppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4';
  const prevCap = makeMove({
    fenBefore: 'r1bqkbnr/pp1ppppp/2n5/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3',
    uci: 'c5d4',
    ply: 6,
    moveNumber: 3,
    isUserMove: false,
    classification: 'Best',
  });
  const nxd4 = makeMove({
    fenBefore: recapStart,
    uci: 'f3d4',
    ply: 7,
    moveNumber: 4,
    cpBefore: 20,
    cpAfter: 25,
    classification: 'Best',
  });
  const recapCoach = evaluateMoveCoach({
    move: nxd4,
    userColor: 'w',
    language: 'ar',
    previousMove: prevCap,
  });
  assert.equal(recapCoach.reasonCategory, 'natural_recapture');
  assert.ok(recapCoach.explanation.includes('استعادة طبيعية للمادة'));

  // 5. Rook 7th rank invasion & Doubled rooks
  const seventhFen = '4k3/ppp2ppp/8/8/8/8/PPP2PPP/3R2K1 w - - 0 20';
  const rd7 = makeMove({ fenBefore: seventhFen, uci: 'd1d7', ply: 39, moveNumber: 20, classification: 'Best' });
  assert.equal(detectRookSeventhOrDoubled(new Chess(rd7.fenAfter), 'd1', 'd7', 'w')?.kind, 'seventh_rank');
  assert.equal(evaluateMoveCoach({ move: rd7, userColor: 'w', language: 'en' }).reasonCategory, 'rook_seventh_rank');

  const dblRookFen = '4k3/ppp2ppp/8/8/8/3R4/PPP2PPP/4R1K1 w - - 0 22';
  const re1d1 = makeMove({ fenBefore: dblRookFen, uci: 'e1d1', ply: 43, moveNumber: 22, classification: 'Best' });
  assert.equal(detectRookSeventhOrDoubled(new Chess(re1d1.fenAfter), 'e1', 'd1', 'w')?.kind, 'doubled_rooks');
  assert.equal(evaluateMoveCoach({ move: re1d1, userColor: 'w', language: 'ar' }).reasonCategory, 'doubled_rooks');

  // 6. Knight Outpost (White knight on d5 supported by c4 pawn, no Black c/e pawns remaining)
  const outpostFen = '4k3/pp3ppp/8/8/2P5/2N5/PP3PPP/4K3 w - - 0 18';
  const nd5 = makeMove({ fenBefore: outpostFen, uci: 'c3d5', ply: 35, moveNumber: 18, classification: 'Best' });
  assert.equal(detectKnightOutpost(new Chess(nd5.fenAfter), 'd5', 'w'), true);
  assert.equal(evaluateMoveCoach({ move: nd5, userColor: 'w', language: 'en' }).reasonCategory, 'knight_outpost');
  // Rejected when Black has an e6 pawn that can kick d5? Wait: e6 is on rank 6 > 5 so Black e6 pawn is ALREADY ahead (actually e6 attacks d5 right now!).
  const kickedOutpost = new Chess('4k3/pp3ppp/4p3/3N4/2P5/8/PP3PPP/4K3 b - - 0 18');
  assert.equal(detectKnightOutpost(kickedOutpost, 'd5', 'w'), false);

  // 7. Endgame King Activation (queens off board, Kg1->f2)
  const egKingFen = '4k3/ppp2ppp/8/8/8/8/PPP3PP/6K1 w - - 0 32';
  const kf2 = makeMove({ fenBefore: egKingFen, uci: 'g1f2', ply: 63, moveNumber: 32, phase: 'endgame', classification: 'Best' });
  assert.equal(detectEndgameKingActivation(new Chess(kf2.fenAfter), 'g1', 'f2', 'w'), true);
  assert.equal(evaluateMoveCoach({ move: kf2, userColor: 'w', language: 'ar' }).reasonCategory, 'endgame_king_activation');
  // Rejected when queens are still on the board!
  const withQueens = new Chess('3qk3/ppp2ppp/8/8/8/8/PPP2KPP/3Q4 b - - 0 20');
  assert.equal(detectEndgameKingActivation(withQueens, 'g1', 'f2', 'w'), false);
});

test('Deterministic varied fallback pool avoids robotic repetition across consecutive Good moves', () => {
  const fen1 = '4k3/ppp2ppp/8/8/8/8/PPP2PPP/4K3 w - - 0 12';
  const m1 = makeMove({ fenBefore: fen1, uci: 'a2a3', ply: 23, moveNumber: 12, classification: 'Good' });
  const m2 = makeMove({ fenBefore: fen1, uci: 'h2h3', ply: 25, moveNumber: 13, classification: 'Good' });
  const m3 = makeMove({ fenBefore: fen1, uci: 'a2a4', ply: 27, moveNumber: 14, classification: 'Good' });

  const r1 = evaluateMoveCoach({ move: m1, userColor: 'w', language: 'ar' });
  const r1Repeat = evaluateMoveCoach({ move: m1, userColor: 'w', language: 'ar' });
  const r2 = evaluateMoveCoach({ move: m2, userColor: 'w', language: 'ar' });
  const r3 = evaluateMoveCoach({ move: m3, userColor: 'w', language: 'ar' });

  // Strict determinism on same move
  assert.equal(r1.explanation, r1Repeat.explanation);
  // Variety across distinct moves
  const uniqueSet = new Set([r1.explanation, r2.explanation, r3.explanation]);
  assert.ok(uniqueSet.size >= 2, 'Expected varied natural phrasings across consecutive fallback moves');
});



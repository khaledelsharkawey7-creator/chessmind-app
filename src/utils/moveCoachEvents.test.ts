import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedMove } from '../types/chess';
import { evaluateMoveCoach } from './moveCoach';
import {
  detectBatteryOrFileSeizure,
  detectEscapeOrCounterplay,
  detectKingShelterPawnStorm,
  detectNarrativeMomentum,
  detectPieceCentralization,
  detectVerifiedNewDirectThreat,
  selectCooldownTemplateIndex,
} from './moveCoachEvents';

const ARABIC_REGEX = /[\u0600-\u06FF]/;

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
    ply: overrides.ply ?? 46,
    moveNumber: overrides.moveNumber ?? 23,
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

test('Board Event 1: King-shelter pawn storm (23... h4 attacking g3 against Kh1 with Qh5)', () => {
  // White king on h1 sheltered by f2, g3, h2; Black queen on h6, Black pawn h5->h4
  const fenBefore = '2r2rk1/pp2ppp1/3p2nq/2pP3p/2P1P3/2N3P1/PP2BP1P/R2Q1R1K b - - 0 23';
  const move = makeMove({
    fenBefore,
    uci: 'h5h4',
    ply: 46,
    moveNumber: 23,
    cpBefore: -140,
    cpAfter: -160,
    classification: 'Best',
    isUserMove: false,
  });

  const before = new Chess(move.fenBefore);
  const after = new Chess(move.fenAfter);
  const detected = detectKingShelterPawnStorm(before, after, 'h5', 'h4', 'b');
  assert.ok(detected, 'Should detect king-shelter pawn storm on h4');
  assert.equal(detected.pawnSquare, 'h4');
  assert.equal(detected.enemyKingSquare, 'h1');
  assert.equal(detected.attackedShelterSquare, 'g3');
  assert.equal(detected.supportingHeavyPiece?.type, 'q');
  assert.equal(detected.supportingHeavyPiece?.file, 'h');

  // When user is White (opponent played 23... h4)
  const oppAr = evaluateMoveCoach({
    move,
    userColor: 'white',
    language: 'ar',
    gameId: 'storm-test-game',
  });
  const oppEn = evaluateMoveCoach({
    move,
    userColor: 'white',
    language: 'en',
    gameId: 'storm-test-game',
  });
  assert.equal(oppAr.reasonCategory, 'king_shelter_pawn_storm');
  assert.equal(oppEn.reasonCategory, 'king_shelter_pawn_storm');
  assert.ok(oppAr.explanation.includes('h4'), `AR should mention h4: ${oppAr.explanation}`);
  assert.ok(oppAr.explanation.includes('h1'), `AR should mention h1: ${oppAr.explanation}`);
  assert.ok(
    oppAr.explanation.includes('وزيره') || oppAr.explanation.includes('عمود h'),
    `AR should mention lurking queen / h-file: ${oppAr.explanation}`
  );
  assert.ok(!ARABIC_REGEX.test(oppEn.explanation), `EN must have no Arabic chars: ${oppEn.explanation}`);
  assert.ok(oppEn.explanation.includes('h4'));
  assert.ok(oppEn.explanation.includes('h1'));
  assert.ok(oppEn.explanation.toLowerCase().includes('queen'));
  assert.ok(oppEn.explanation.includes('h-file'));

  // When user is Black (user played 23... h4)
  const userAr = evaluateMoveCoach({
    move: { ...move, isUserMove: true },
    userColor: 'black',
    language: 'ar',
    gameId: 'storm-test-game',
  });
  assert.equal(userAr.reasonCategory, 'king_shelter_pawn_storm');
  assert.ok(userAr.explanation.includes('h4'));
  assert.ok(userAr.explanation.includes('h1'));
});

test('Board Event 2: Verified new direct threat & discovered threat (zero hallucinations)', () => {
  // White knight jumps from f3 to e5, attacking Black queen on c6 (safe square, e5 protected by d4 pawn)
  const fenDirect = 'r3k2r/pp3ppp/2q1p3/8/3P4/5N2/PP3PPP/R2Q1RK1 w kq - 0 14';
  const directMove = makeMove({
    fenBefore: fenDirect,
    uci: 'f3e5',
    ply: 27,
    moveNumber: 14,
    cpBefore: 40,
    cpAfter: 65,
    classification: 'Best',
  });

  const evDirect = detectVerifiedNewDirectThreat(
    new Chess(directMove.fenBefore),
    new Chess(directMove.fenAfter),
    'f3',
    'e5',
    'w'
  );
  assert.ok(evDirect);
  assert.equal(evDirect.isDiscovered, false);
  assert.equal(evDirect.attackerType, 'n');
  assert.equal(evDirect.attackerSquare, 'e5');
  assert.equal(evDirect.targetType, 'q');
  assert.equal(evDirect.targetSquare, 'c6');

  const coachAr = evaluateMoveCoach({ move: directMove, userColor: 'white', language: 'ar', gameId: 'threat-1' });
  const coachEn = evaluateMoveCoach({ move: directMove, userColor: 'white', language: 'en', gameId: 'threat-1' });
  assert.equal(coachAr.reasonCategory, 'direct_threat');
  assert.ok(coachAr.explanation.includes('e5') && coachAr.explanation.includes('c6'));
  assert.ok(!ARABIC_REGEX.test(coachEn.explanation));
  assert.ok(coachEn.explanation.includes('e5') && coachEn.explanation.includes('c6'));
  assert.ok(coachEn.explanation.toLowerCase().includes('queen'));

  // Discovered threat: White bishop on e3 moves to d2, uncovering White Rook on e1 against undefended Black Queen on e7
  const fenDisc = '4k3/pp2qppp/8/8/8/4B3/PPP2PPP/4R1K1 w - - 0 18';
  const discBefore = new Chess(fenDisc);
  const discAfter = new Chess(fenDisc);
  discAfter.move({ from: 'e3', to: 'd2' });
  const evDisc = detectVerifiedNewDirectThreat(discBefore, discAfter, 'e3', 'd2', 'w');
  assert.ok(evDisc);
  assert.equal(evDisc.isDiscovered, true);
  assert.equal(evDisc.attackerType, 'r');
  assert.equal(evDisc.attackerSquare, 'e1');
  assert.equal(evDisc.targetType, 'q');
  assert.equal(evDisc.targetSquare, 'e7');
});

test('Board Event 3: Heavy-piece battery (Q+R file, Q+B diagonal) & 7th rank seizure', () => {
  // Queen moves from c2 to d2 aligning safely in front of Rook on d1 on the d-file
  const fenQR = 'r5k1/pp3ppp/8/8/8/8/PPQ2PPP/3R2K1 w - - 0 20';
  const qrBefore = new Chess(fenQR);
  const qrAfter = new Chess(fenQR);
  qrAfter.move({ from: 'c2', to: 'd2' });
  const qrEv = detectBatteryOrFileSeizure(qrBefore, qrAfter, 'c2', 'd2', 'w');
  assert.ok(qrEv);
  assert.equal(qrEv.kind, 'qr_battery_file');
  assert.equal(qrEv.file, 'd');

  // Queen aligns diagonally with Bishop on c4 -> Qb3
  const fenQB = 'r4rk1/pp3ppp/8/8/2B5/8/PP3PPP/R2Q2K1 w - - 0 16';
  const qbBefore = new Chess(fenQB);
  const qbAfter = new Chess(fenQB);
  qbAfter.move({ from: 'd1', to: 'b3' });
  const qbEv = detectBatteryOrFileSeizure(qbBefore, qbAfter, 'd1', 'b3', 'w');
  assert.ok(qbEv);
  assert.equal(qbEv.kind, 'qb_battery_diag');
  assert.equal(qbEv.partnerSquare, 'c4');
});

test('Board Event 4: Piece rescue & sharp counter-attack under threat', () => {
  // White Knight on e4 is attacked by Black pawn on d5 and retreats safely to g3
  const fenEscape = '4k3/pp3ppp/8/3p4/4N3/8/PP3PPP/4R1K1 w - - 0 19';
  const escBefore = new Chess(fenEscape);
  const escAfter = new Chess(fenEscape);
  escAfter.move({ from: 'e4', to: 'g3' });
  const escEv = detectEscapeOrCounterplay(escBefore, escAfter, 'e4', 'g3', 'w');
  assert.ok(escEv);
  assert.equal(escEv.kind, 'piece_escaped');
  assert.equal(escEv.fromSquare, 'e4');
  assert.equal(escEv.toSquare, 'g3');

  // White Bishop on c4 is attacked by Black pawn on d5; instead of retreating, White plays Re1-e5 attacking Black Queen on b5? Let's use Ne5 attacking Black Queen on d7 safely
  const fenCounter = '4k3/pp1q1ppp/8/3p4/2B5/5N2/PP3PPP/4R1K1 w - - 0 19';
  const cntBefore = new Chess(fenCounter);
  const cntAfter = new Chess(fenCounter);
  cntAfter.move({ from: 'f3', to: 'e5' });
  const cntEv = detectEscapeOrCounterplay(cntBefore, cntAfter, 'f3', 'e5', 'w');
  assert.ok(cntEv);
  assert.equal(cntEv.kind, 'counterattack');
  assert.equal(cntEv.counterTargetType, 'q');
  assert.equal(cntEv.counterTargetSquare, 'd7');
});

test('Board Event 5: Piece centralization from rim / back rank onto active center', () => {
  // White knight on a3 hops onto d4 (supported by e3 pawn, not hanging)
  const fenCenter = '4k3/pp3ppp/8/8/8/N3P3/PP3PPP/4R1K1 w - - 0 21';
  const before = new Chess(fenCenter);
  const after = new Chess(fenCenter);
  after.move({ from: 'a3', to: 'c4' });
  const ev = detectPieceCentralization(before, after, 'a3', 'c4', 'w');
  assert.ok(ev);
  assert.equal(ev.pieceType, 'n');
  assert.equal(ev.fromSquare, 'a3');
  assert.equal(ev.toSquare, 'c4');
});

test('Narrative Momentum Arcs: turning_point_throw, comeback_punishment, ice_cold_defense, relentless_pressure', () => {
  assert.equal(
    detectNarrativeMomentum({
      classification: 'Blunder',
      moverCpBefore: 320,
      moverCpAfter: -40,
      moverMateBefore: null,
      moverMateAfter: null,
    }),
    'turning_point_throw'
  );

  const prevOppBlunder = makeMove({
    fenBefore: '4k3/pp3ppp/8/8/8/8/PP3PPP/4R1K1 b - - 0 25',
    uci: 'e8f8',
    ply: 50,
    classification: 'Blunder',
    isUserMove: false,
  });
  assert.equal(
    detectNarrativeMomentum({
      classification: 'Best',
      moverCpBefore: 180,
      moverCpAfter: 210,
      moverMateBefore: null,
      moverMateAfter: null,
      previousMove: prevOppBlunder,
    }),
    'comeback_punishment'
  );

  assert.equal(
    detectNarrativeMomentum({
      classification: 'Best',
      moverCpBefore: -240,
      moverCpAfter: -230,
      moverMateBefore: null,
      moverMateAfter: null,
    }),
    'ice_cold_defense'
  );

  assert.equal(
    detectNarrativeMomentum({
      classification: 'Excellent',
      moverCpBefore: 350,
      moverCpAfter: 340,
      moverMateBefore: null,
      moverMateAfter: null,
    }),
    'relentless_pressure'
  );

  // Verify end-to-end through evaluateMoveCoach on a quiet middlegame defensive move under heavy pressure (ice_cold_defense)
  const quietDefense = makeMove({
    fenBefore: '3rq1k1/pp3ppp/8/8/8/6P1/PP2QPKP/3R4 w - - 0 28',
    uci: 'g2g1',
    ply: 55,
    moveNumber: 28,
    cpBefore: -220,
    cpAfter: -215,
    classification: 'Best',
    phase: 'middlegame',
  });
  const defAr = evaluateMoveCoach({ move: quietDefense, userColor: 'white', language: 'ar', gameId: 'mom-1' });
  const defEn = evaluateMoveCoach({ move: quietDefense, userColor: 'white', language: 'en', gameId: 'mom-1' });
  assert.equal(defAr.reasonCategory, 'ice_cold_defense');
  assert.equal(defEn.reasonCategory, 'ice_cold_defense');
  assert.ok(!ARABIC_REGEX.test(defEn.explanation));
});

test('In-Game Rolling Cooldown: ZERO repeats across 8 consecutive plies, 100% deterministic, distinct per game', () => {
  // 1) Pure index property across 20 consecutive plies for an 8-variant pool
  const indices: number[] = [];
  for (let ply = 1; ply <= 20; ply++) {
    indices.push(
      selectCooldownTemplateIndex({
        gameId: 'cooldown-game-A',
        ply,
        poolKey: 'fb_good',
        poolSize: 8,
      })
    );
  }
  for (let start = 0; start <= indices.length - 8; start++) {
    const window8 = indices.slice(start, start + 8);
    assert.equal(
      new Set(window8).size,
      8,
      `Every 8-ply sliding window must have 8 unique template indices, got ${window8.join(',')}`
    );
  }

  // 2) End-to-end through evaluateMoveCoach across 8 consecutive quiet fallback plies
  const quietFen = '4k3/pp3ppp/8/8/8/6P1/PP3PKP/8 w - - 0 24';
  const arTexts: string[] = [];
  const enTexts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const ply = 31 + i;
    const mv = makeMove({
      fenBefore: quietFen,
      uci: 'h2h3',
      ply,
      moveNumber: Math.ceil(ply / 2),
      cpBefore: 10,
      cpAfter: -10,
      cpLoss: 20,
      classification: 'Good',
      phase: 'middlegame',
    });
    const resAr = evaluateMoveCoach({ move: mv, userColor: 'white', language: 'ar', gameId: 'game-alpha' });
    const resEn = evaluateMoveCoach({ move: mv, userColor: 'white', language: 'en', gameId: 'game-alpha' });
    arTexts.push(resAr.explanation);
    enTexts.push(resEn.explanation);
    assert.ok(!ARABIC_REGEX.test(resEn.explanation));
  }

  assert.equal(
    new Set(arTexts).size,
    8,
    `Expected 8 distinct AR coach explanations across 8 consecutive plies, got ${new Set(arTexts).size}`
  );
  assert.equal(
    new Set(enTexts).size,
    8,
    `Expected 8 distinct EN coach explanations across 8 consecutive plies, got ${new Set(enTexts).size}`
  );

  // 3) 100% deterministic stepping backwards/forwards
  for (let i = 7; i >= 0; i--) {
    const ply = 31 + i;
    const mv = makeMove({
      fenBefore: quietFen,
      uci: 'h2h3',
      ply,
      moveNumber: Math.ceil(ply / 2),
      cpBefore: 10,
      cpAfter: -10,
      cpLoss: 20,
      classification: 'Good',
      phase: 'middlegame',
    });
    const replayAr = evaluateMoveCoach({ move: mv, userColor: 'white', language: 'ar', gameId: 'game-alpha' });
    assert.equal(replayAr.explanation, arTexts[i], 'Stepping backwards must produce exact same explanation');
  }

  // 4) Distinct ordering across different games
  const seqA = Array.from({ length: 8 }, (_, i) =>
    selectCooldownTemplateIndex({ gameId: 'game-alpha', ply: i + 1, poolKey: 'fb_good', poolSize: 8 })
  );
  const seqB = Array.from({ length: 8 }, (_, i) =>
    selectCooldownTemplateIndex({ gameId: 'game-beta', ply: i + 1, poolKey: 'fb_good', poolSize: 8 })
  );
  assert.notDeepEqual(seqA, seqB, 'Different games should get distinct phrasing permutations');
});

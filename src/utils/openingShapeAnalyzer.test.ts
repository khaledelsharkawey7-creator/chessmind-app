import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { CLOSED_SICILIAN_COURSE } from '../data/openings';
import {
  analyzeLiveBoardShape,
  analyzeOpeningAndBoardShape,
  getCuratedOpeningIndexDiagnostics,
  resolveOpeningProfile,
} from './openingShapeAnalyzer';

function playMoves(moves: readonly string[]): {
  fenHistory: string[];
  sanHistory: string[];
  currentFen: string;
} {
  const chess = new Chess();
  const fenHistory: string[] = [];
  const sanHistory: string[] = [];
  for (const m of moves) {
    const res = chess.move(m);
    assert.ok(res, `Expected move "${m}" to be legal in sequence [${moves.join(' ')}]`);
    fenHistory.push(chess.fen());
    sanHistory.push(res.san);
  }
  return {
    fenHistory,
    sanHistory,
    currentFen: chess.fen(),
  };
}

test('all curated Sicilian & Anti-Sicilian sample lines parse with zero illegal moves', () => {
  const diag = getCuratedOpeningIndexDiagnostics();
  assert.equal(diag.failedSampleLines, 0);
  assert.ok(diag.indexedPositions >= 60);
});

test('Layer 1: native Closed Sicilian lines report isTransposed=false in Learn and What-If modes', () => {
  // Ply 0 initial board
  const initial = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    courseTitle: CLOSED_SICILIAN_COURSE.title,
    courseEco: CLOSED_SICILIAN_COURSE.eco,
    fenHistory: [],
    sanHistory: [],
    currentFen: new Chess().fen(),
    isWhatIfMode: false,
    language: 'ar',
  });
  assert.equal(initial.canonicalId, 'sicilian_closed');
  assert.equal(initial.isTransposed, false);
  assert.equal(initial.eco, 'B23–B26');
  assert.ok(initial.idea.length > 10);
  assert.ok(initial.trumps.length > 10);

  // Closed Sicilian Fianchetto staying inside Closed Sicilian even in What-If Mode (6. Be3 sideline)
  const fianchettoSideline = playMoves([
    'e4',
    'c5',
    'Nc3',
    'Nc6',
    'g3',
    'g6',
    'Bg2',
    'Bg7',
    'd3',
    'd6',
    'Be3',
  ]);
  const fianchettoProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...fianchettoSideline,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(fianchettoProfile.canonicalId, 'sicilian_closed_fianchetto');
  assert.equal(fianchettoProfile.eco, 'B26');
  assert.equal(fianchettoProfile.isTransposed, false);
  assert.match(fianchettoProfile.name, /الفيانشيتو/);

  // Grand Prix Attack (3. f4)
  const grandPrix = playMoves(['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6']);
  const gpAr = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...grandPrix,
    isWhatIfMode: false,
    language: 'ar',
  });
  const gpEn = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...grandPrix,
    isWhatIfMode: false,
    language: 'en',
  });
  assert.equal(gpAr.canonicalId, 'sicilian_grand_prix');
  assert.equal(gpAr.eco, 'B23');
  assert.equal(gpAr.isTransposed, false);
  assert.match(gpAr.name, /الجائزة الكبرى/);
  assert.match(gpEn.name, /Grand Prix/i);
  assert.ok(gpAr.idea.length > 10 && gpAr.trumps.length > 10);
  assert.ok(gpEn.idea.length > 10 && gpEn.trumps.length > 10);
});

test('Layer 1: What-If Mode detects transpositions into Rossolimo, Alapin, Open Sicilian, Accelerated Dragon, Bowdler, Smith-Morra, Moscow & non-Sicilians', () => {
  // 1. Rossolimo (1.e4 c5 2.Nf3 Nc6 3.Bb5 g6)
  const rossolimo = playMoves(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6']);
  const rosAr = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...rossolimo,
    isWhatIfMode: true,
    language: 'ar',
  });
  const rosEn = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...rossolimo,
    isWhatIfMode: true,
    language: 'en',
  });
  assert.equal(rosAr.canonicalId, 'sicilian_rossolimo');
  assert.equal(rosAr.eco, 'B31');
  assert.equal(rosAr.isTransposed, true);
  assert.match(rosAr.name, /روسوليمو/);
  assert.match(rosAr.trumps, /زوج الفيلة/);
  assert.match(rosAr.trumps, /g7/);
  assert.match(rosEn.name, /Rossolimo/i);
  assert.match(rosEn.trumps, /bishop pair/i);

  // 2. True move-order Rossolimo transposition from Closed Sicilian (1.e4 c5 2.Nc3 Nc6 3.Nf3 g6 4.Bb5)
  const rossolimoTransposed = playMoves([
    'e4',
    'c5',
    'Nc3',
    'Nc6',
    'Nf3',
    'g6',
    'Bb5',
  ]);
  const rosTrans = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...rossolimoTransposed,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(rosTrans.canonicalId, 'sicilian_rossolimo');
  assert.equal(rosTrans.eco, 'B31');
  assert.equal(rosTrans.isTransposed, true);

  // 3. Alapin (1.e4 c5 2.c3)
  const alapin = playMoves(['e4', 'c5', 'c3']);
  const alapinProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...alapin,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(alapinProfile.canonicalId, 'sicilian_alapin');
  assert.equal(alapinProfile.eco, 'B22');
  assert.equal(alapinProfile.isTransposed, true);
  assert.match(alapinProfile.name, /ألابين/);

  // 4. Open Sicilian (1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4)
  const openSicilian = playMoves(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4']);
  const openProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...openSicilian,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(openProfile.canonicalId, 'sicilian_open');
  assert.equal(openProfile.eco, 'B50');
  assert.equal(openProfile.isTransposed, true);
  assert.match(openProfile.name, /المفتوح/);

  // 5. Accelerated Dragon (direct AND move-order transposition from Closed Sicilian!)
  const accDragonDirect = playMoves([
    'e4',
    'c5',
    'Nf3',
    'Nc6',
    'd4',
    'cxd4',
    'Nxd4',
    'g6',
  ]);
  const accDirectProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...accDragonDirect,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(accDirectProfile.canonicalId, 'sicilian_accelerated_dragon');
  assert.equal(accDirectProfile.eco, 'B34');
  assert.equal(accDirectProfile.isTransposed, true);
  assert.match(accDirectProfile.name, /الدراجون المُعجّل/);

  const accDragonTransposed = playMoves([
    'e4',
    'c5',
    'Nc3',
    'Nc6',
    'Nf3',
    'g6',
    'd4',
    'cxd4',
    'Nxd4',
  ]);
  const accTransProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...accDragonTransposed,
    isWhatIfMode: true,
    language: 'en',
  });
  assert.equal(accTransProfile.canonicalId, 'sicilian_accelerated_dragon');
  assert.equal(accTransProfile.isTransposed, true);
  assert.match(accTransProfile.name, /Accelerated Dragon/i);

  // 6. Bowdler Attack (1.e4 c5 2.Bc4)
  const bowdler = playMoves(['e4', 'c5', 'Bc4']);
  const bowdlerProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...bowdler,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(bowdlerProfile.canonicalId, 'sicilian_bowdler');
  assert.equal(bowdlerProfile.eco, 'B20');
  assert.equal(bowdlerProfile.isTransposed, true);
  assert.match(bowdlerProfile.name, /بادلر/);

  // 7. Smith-Morra Gambit & Moscow Variation
  const smithMorra = playMoves(['e4', 'c5', 'd4', 'cxd4', 'c3']);
  const morraProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...smithMorra,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(morraProfile.canonicalId, 'sicilian_smith_morra');
  assert.equal(morraProfile.eco, 'B21');
  assert.equal(morraProfile.isTransposed, true);

  const moscow = playMoves(['e4', 'c5', 'Nf3', 'd6', 'Bb5+']);
  const moscowProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...moscow,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(moscowProfile.canonicalId, 'sicilian_moscow');
  assert.equal(moscowProfile.eco, 'B51');
  assert.equal(moscowProfile.isTransposed, true);

  // 8. Non-Sicilian switches (Ruy Lopez & French Defense)
  const ruyLopez = playMoves(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
  const ruyProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...ruyLopez,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(ruyProfile.isTransposed, true);
  assert.ok(ruyProfile.name.length > 0 && ruyProfile.idea.length > 0);

  const french = playMoves(['e4', 'e6', 'd4', 'd5']);
  const frenchProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...french,
    isWhatIfMode: true,
    language: 'en',
  });
  assert.equal(frenchProfile.isTransposed, true);
  assert.match(frenchProfile.name, /French/i);

  // 9. Deep out-of-book What-If continuation retains the Rossolimo opening identity
  const deepRossolimo = playMoves([
    'e4',
    'c5',
    'Nf3',
    'Nc6',
    'Bb5',
    'g6',
    'O-O',
    'Bg7',
    'Re1',
    'a6',
    'Bf1',
    'd6',
    'h3',
    'b5',
  ]);
  const deepProfile = resolveOpeningProfile({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...deepRossolimo,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(deepProfile.canonicalId, 'sicilian_rossolimo');
  assert.equal(deepProfile.eco, 'B31');
  assert.equal(deepProfile.isTransposed, true);
});

test('Layer 2: Live Board Shape Analyzer detects center nature, pawn structures, piece traits & king safety offline (2-4 badges)', () => {
  // 1. Closed Center + Double Fianchetto (Closed Sicilian e4/d3 vs e5/d6 with Bg2 & Bg7)
  const closedFianchetto = playMoves([
    'e4',
    'c5',
    'Nc3',
    'Nc6',
    'g3',
    'g6',
    'Bg2',
    'Bg7',
    'd3',
    'd6',
    'Nge2',
    'e5',
  ]);
  const cfAr = analyzeLiveBoardShape(closedFianchetto.currentFen, 'ar');
  const cfEn = analyzeLiveBoardShape(closedFianchetto.currentFen, 'en');
  assert.ok(cfAr.length >= 2 && cfAr.length <= 4);
  assert.ok(cfEn.length >= 2 && cfEn.length <= 4);
  assert.equal(cfAr[0].id, 'center_closed');
  assert.equal(cfAr[0].label, 'وسط مغلق');
  assert.ok(cfAr.some((b) => b.id === 'fianchetto_double'));
  assert.ok(cfEn.some((b) => b.label.includes('Double Fianchetto')));

  // 2. Central Tension (1.e4 c5 2.Nf3 d6 3.d4)
  const tension = playMoves(['e4', 'c5', 'Nf3', 'd6', 'd4']);
  const tensionBadges = analyzeLiveBoardShape(tension.currentFen, 'en');
  assert.ok(tensionBadges.length >= 2 && tensionBadges.length <= 4);
  assert.equal(tensionBadges[0].id, 'center_tension');

  // 3. Semi-Open Center (Open Sicilian after cxd4 Nxd4)
  const semiOpen = playMoves(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4']);
  const semiOpenBadges = analyzeLiveBoardShape(semiOpen.currentFen, 'ar');
  assert.ok(semiOpenBadges.length >= 2 && semiOpenBadges.length <= 4);
  assert.equal(semiOpenBadges[0].id, 'center_semi_open');
  assert.equal(semiOpenBadges[0].label, 'وسط شبه مفتوح');

  // 4. Rossolimo 4.Bxc6 bxc6 -> Black Bishop Pair + Black Doubled c-Pawns + Black Fianchetto (g7)
  const rosExchange = playMoves([
    'e4',
    'c5',
    'Nf3',
    'Nc6',
    'Bb5',
    'g6',
    'Bxc6',
    'bxc6',
  ]);
  const rosBadgesAr = analyzeLiveBoardShape(rosExchange.currentFen, 'ar');
  assert.ok(rosBadgesAr.length >= 2 && rosBadgesAr.length <= 4);
  assert.ok(rosBadgesAr.some((b) => b.id === 'bishop_pair_black'));
  assert.ok(rosBadgesAr.some((b) => b.id === 'doubled_pawns_black'));
  assert.ok(rosBadgesAr.some((b) => b.id === 'fianchetto_black'));

  // 5. Maróczy Bind (Accelerated Dragon 5.c4 Bg7)
  const maroczy = playMoves([
    'e4',
    'c5',
    'Nf3',
    'Nc6',
    'd4',
    'cxd4',
    'Nxd4',
    'g6',
    'c4',
    'Bg7',
  ]);
  const maroczyBadges = analyzeLiveBoardShape(maroczy.currentFen, 'ar');
  assert.ok(maroczyBadges.length >= 2 && maroczyBadges.length <= 4);
  assert.equal(maroczyBadges[0].id, 'center_semi_open');
  assert.ok(maroczyBadges.some((b) => b.id === 'maroczy_bind'));
  assert.ok(maroczyBadges.some((b) => b.id === 'fianchetto_black'));

  // 6. Open Center + Isolated Queen's Pawn (Alapin IQP: 1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 cxd4 5.cxd4)
  const alapinIqp = playMoves([
    'e4',
    'c5',
    'c3',
    'd5',
    'exd5',
    'Qxd5',
    'd4',
    'cxd4',
    'cxd4',
  ]);
  const iqpBadges = analyzeLiveBoardShape(alapinIqp.currentFen, 'en');
  assert.ok(iqpBadges.length >= 2 && iqpBadges.length <= 4);
  assert.equal(iqpBadges[0].id, 'center_open');
  assert.ok(iqpBadges.some((b) => b.id === 'isolated_pawn_white_center'));

  // 7. Opposite-Side Castling (White O-O-O vs Black O-O)
  const oppCastlingFen =
    'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R w - - 2 9';
  const oppBadges = analyzeLiveBoardShape(oppCastlingFen, 'ar');
  assert.ok(oppBadges.length >= 2 && oppBadges.length <= 4);
  assert.ok(oppBadges.some((b) => b.id === 'opposite_castling'));

  // 8. Development Lead (>= 2 minor pieces ahead)
  const devLead = playMoves(['e4', 'c5', 'Nf3', 'a6', 'Nc3', 'h6', 'Bc4']);
  const devBadges = analyzeLiveBoardShape(devLead.currentFen, 'en');
  assert.ok(devBadges.length >= 2 && devBadges.length <= 4);
  assert.ok(devBadges.some((b) => b.id === 'dev_lead_white'));

  // 9. Lost Castling Rights
  const lostCastlingFen =
    'rnbq1bnr/ppppkppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQ - 2 3';
  const lostCastlingBadges = analyzeLiveBoardShape(lostCastlingFen, 'ar');
  assert.ok(lostCastlingBadges.length >= 2 && lostCastlingBadges.length <= 4);
  assert.ok(lostCastlingBadges.some((b) => b.id === 'lost_castling_black'));

  // 10. Combined helper works seamlessly for rare out-of-book lines (e.g., 1. h4)
  const rare = playMoves(['h4', 'd5']);
  const combinedRare = analyzeOpeningAndBoardShape({
    courseId: CLOSED_SICILIAN_COURSE.id,
    ...rare,
    isWhatIfMode: true,
    language: 'ar',
  });
  assert.equal(combinedRare.opening.isTransposed, true);
  assert.ok(
    combinedRare.shapeBadges.length >= 2 && combinedRare.shapeBadges.length <= 4
  );
  for (const b of combinedRare.shapeBadges) {
    assert.ok(b.label.trim().length > 0);
  }
});

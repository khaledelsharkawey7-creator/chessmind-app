import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedMove } from '../types/chess';
import {
  OPENING_KNOWLEDGE_ENTRIES,
  OPENING_STYLE_LABELS,
  buildProgressiveOpeningTimeline,
  findDeepestKnownOpeningUpToPly,
  formatOpeningBreadcrumb,
  inferOpeningFromEcoName,
  lookupOpeningKnowledgeByFen,
  normalizeFenToPositionKey,
} from './openingKnowledge';
import { classifyBookPliesByPrefix, isOpeningBookPosition } from './openingBook';
import {
  detectFirstOutOfBookDeparture,
  detectIsolatedQueensPawn,
  detectMaroczyBind,
  detectOppositeSideCastlingPawnStorm,
  evaluateMoveCoach,
} from './moveCoach';

const ARABIC_RE = /[\u0600-\u06FF]/;

function playSequenceToMoves(
  sans: string[],
  overrides?: Partial<Record<number, Partial<AnalyzedMove>>>
): AnalyzedMove[] {
  const chess = new Chess();
  const result: AnalyzedMove[] = [];
  for (let i = 0; i < sans.length; i++) {
    const fenBefore = chess.fen();
    const moveObj = chess.move(sans[i]);
    if (!moveObj) {
      throw new Error(`Illegal test move "${sans[i]}" at index ${i}`);
    }
    const fenAfter = chess.fen();
    const ply = i + 1;
    const base: AnalyzedMove = {
      ply,
      moveNumber: Math.floor(i / 2) + 1,
      color: moveObj.color === 'w' ? 'white' : 'black',
      isUserMove: moveObj.color === 'w',
      san: moveObj.san,
      uci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`,
      fenBefore,
      fenAfter,
      cpBefore: 20,
      cpAfter: 20,
      mateBefore: null,
      mateAfter: null,
      cpLoss: 0,
      winBefore: 52,
      winAfter: 52,
      winLoss: 0,
      accuracy: 98,
      classification: 'Good',
      evalSource: 'Stockfish WASM',
      bestMoveUci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`,
      bestMoveSan: moveObj.san,
      clockSeconds: null,
      timeSpentSeconds: null,
      phase: 'opening',
      pieceInvolved: moveObj.piece,
      moveKind: moveObj.captured ? 'capture' : 'quiet',
      isForced: false,
      isTheory: false,
      ...(overrides?.[ply] ?? {}),
    };
    result.push(base);
  }
  return result;
}

describe('openingKnowledge.ts — Curated 75-Entry Opening Module', () => {
  it('contains 65+ curated entries and every single entry replays cleanly in chess.js', () => {
    assert.ok(
      OPENING_KNOWLEDGE_ENTRIES.length >= 65,
      `Expected >= 65 entries, got ${OPENING_KNOWLEDGE_ENTRIES.length}`
    );

    const seenIds = new Set<string>();
    for (const entry of OPENING_KNOWLEDGE_ENTRIES) {
      assert.ok(!seenIds.has(entry.id), `Duplicate opening id: ${entry.id}`);
      seenIds.add(entry.id);
      assert.ok(entry.moves.length >= 1, `Entry ${entry.id} has empty moves`);

      const chess = new Chess();
      for (const san of entry.moves) {
        const played = chess.move(san);
        assert.ok(played, `Illegal move "${san}" in entry "${entry.id}"`);
      }

      // 100% i18n integrity: no Arabic leakage in English strings, non-empty Arabic
      for (const field of [
        entry.family.en,
        entry.name.en,
        entry.moveIdea.en,
        entry.planWhite.en,
        entry.planBlack.en,
      ]) {
        assert.ok(field.trim().length > 0, `Empty EN string in ${entry.id}`);
        assert.equal(
          ARABIC_RE.test(field),
          false,
          `Arabic character leaked into EN string of ${entry.id}: ${field}`
        );
      }

      for (const field of [
        entry.family.ar,
        entry.name.ar,
        entry.moveIdea.ar,
        entry.planWhite.ar,
        entry.planBlack.ar,
      ]) {
        assert.ok(field.trim().length > 0, `Empty AR string in ${entry.id}`);
      }
    }

    for (const [style, labels] of Object.entries(OPENING_STYLE_LABELS)) {
      assert.ok(labels.ar.trim().length > 0, `Empty AR style label for ${style}`);
      assert.ok(labels.en.trim().length > 0, `Empty EN style label for ${style}`);
      assert.equal(ARABIC_RE.test(labels.en), false);
    }
  });

  it('matches openings transposition-proof across different move orders', () => {
    // Closed Sicilian reached via standard order vs. 2. g3 Nc6 3. Nc3
    const closedStd = new Chess();
    for (const m of ['e4', 'c5', 'Nc3', 'Nc6', 'g3']) closedStd.move(m);
    const closedTransposed = new Chess();
    for (const m of ['e4', 'c5', 'g3', 'Nc6', 'Nc3']) closedTransposed.move(m);

    assert.equal(
      normalizeFenToPositionKey(closedStd.fen()),
      normalizeFenToPositionKey(closedTransposed.fen())
    );
    const closedA = lookupOpeningKnowledgeByFen(closedStd.fen());
    const closedB = lookupOpeningKnowledgeByFen(closedTransposed.fen());
    assert.ok(closedA && closedB);
    assert.equal(closedA.entryId, closedB.entryId);
    assert.equal(closedA.style, 'closed_maneuver');

    // QGD reached via 1. d4 d5 2. c4 e6 3. Nc3 Nf6 vs. 1. d4 Nf6 2. c4 e6 3. Nc3 d5
    const qgdStd = new Chess();
    for (const m of ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']) qgdStd.move(m);
    const qgdTransposed = new Chess();
    for (const m of ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'd5']) qgdTransposed.move(m);

    const qgdA = lookupOpeningKnowledgeByFen(qgdStd.fen());
    const qgdB = lookupOpeningKnowledgeByFen(qgdTransposed.fen());
    assert.ok(qgdA && qgdB);
    assert.equal(qgdA.entryId, qgdB.entryId);
    assert.equal(qgdA.style, 'solid_positional');

    // Transposed positions are also recognized as valid Book prefixes
    const transposedMoves = playSequenceToMoves(['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'd5', 'h4']);
    const bookFlags = classifyBookPliesByPrefix(
      transposedMoves.map((m) => m.san),
      { fensAfter: transposedMoves.map((m) => m.fenAfter), maxPositionPly: 14 }
    );
    assert.deepEqual(bookFlags.slice(0, 6), [true, true, true, true, true, true]);
    assert.equal(bookFlags[6], false);
    assert.equal(isOpeningBookPosition(transposedMoves[5].fenAfter), true);
  });

  it('classifies fundamental opening replies like 1... c5 and deep Najdorf lines as Book', () => {
    const najdorf = playSequenceToMoves([
      'e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h4',
    ]);
    const flags = classifyBookPliesByPrefix(
      najdorf.map((m) => m.san),
      { fensAfter: najdorf.map((m) => m.fenAfter), maxPositionPly: 14 }
    );
    assert.equal(flags[0], true, '1. e4 should be Book');
    assert.equal(flags[1], true, '1... c5 should be Book');
    assert.equal(flags[9], true, '5... a6 (Najdorf) should be Book');
    assert.equal(flags[10], false, '6. h4 should be First Out-of-Book');

    const deepest = findDeepestKnownOpeningUpToPly(
      najdorf.map((m) => m.fenAfter),
      10
    );
    assert.ok(deepest);
    assert.equal(deepest.match.entryId, 'sicilian_najdorf');
  });

  it('infers style, commentary, and plans dynamically via Smart ECO Fallback', () => {
    const harrwitz = inferOpeningFromEcoName("Queen's Gambit Declined: Harrwitz Attack", 7);
    assert.ok(harrwitz);
    assert.equal(harrwitz.isEcoFallback, true);
    assert.equal(harrwitz.style, 'sharp_attack');
    assert.equal(ARABIC_RE.test(harrwitz.name.en), false);
    assert.equal(ARABIC_RE.test(harrwitz.moveIdea.en), false);
    assert.match(harrwitz.name.ar, /غامبيت الوزير المرفوض/);

    const traditional = inferOpeningFromEcoName('Sicilian Defense: Traditional Line', 6);
    assert.ok(traditional);
    assert.equal(traditional.style, 'closed_maneuver');
    assert.equal(ARABIC_RE.test(traditional.moveIdea.en), false);

    const countergambit = inferOpeningFromEcoName("Queen's Gambit: Albin Countergambit", 4);
    assert.ok(countergambit);
    assert.equal(countergambit.style, 'gambit');

    const fianchetto = inferOpeningFromEcoName('King\'s Indian Defense: Fianchetto Variation', 6);
    assert.ok(fianchetto);
    assert.equal(fianchetto.style, 'hypermodern');
  });
});

describe('moveCoach.ts — Opening Intelligence, First Out-of-Book & Structure Bridges', () => {
  it('attaches Opening Sub-Variation, Style Pill, and User-Tailored Plan on Najdorf 5... a6', () => {
    const moves = playSequenceToMoves([
      'e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6',
    ]);
    const a6Move = { ...moves[9], classification: 'Book' as const, isTheory: true };

    const arBlack = evaluateMoveCoach({
      move: a6Move,
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      moveHistorySan: moves.map((m) => m.san),
      gameMoves: moves,
    });
    assert.equal(arBlack.badgeType, 'Book');
    assert.ok(arBlack.openingInsight);
    assert.equal(arBlack.openingInsight.style, 'sharp_attack');
    assert.equal(arBlack.openingInsight.planLabel, 'خطتك:');
    assert.match(arBlack.openingInsight.variationName, /نايدورف/);

    const enWhite = evaluateMoveCoach({
      move: a6Move,
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      moveHistorySan: moves.map((m) => m.san),
      gameMoves: moves,
    });
    assert.ok(enWhite.openingInsight);
    assert.equal(enWhite.openingInsight.planLabel, 'Your plan:');
    assert.match(enWhite.openingInsight.variationName, /Najdorf/i);
    assert.equal(ARABIC_RE.test(enWhite.explanation), false);
    assert.equal(ARABIC_RE.test(enWhite.openingInsight.planText), false);
  });

  it('triggers First Out-of-Book Move callout on playable sideline and early inaccuracy without shadowing blunders', () => {
    const moves = playSequenceToMoves(
      ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h4'],
      {
        11: {
          classification: 'Good',
          cpLoss: 18,
          cpBefore: 30,
          cpAfter: 12,
        },
      }
    );

    const detected = detectFirstOutOfBookDeparture({
      move: moves[10],
      gameMoves: moves,
    });
    assert.ok(detected);
    assert.equal(detected.variation.entryId, 'sicilian_najdorf');
    assert.equal(detected.departurePly, 11);

    const arOutOfBook = evaluateMoveCoach({
      move: moves[10],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'ar',
      moveHistorySan: moves.map((m) => m.san),
      gameMoves: moves,
    });
    assert.equal(arOutOfBook.reasonCategory, 'out_of_book');
    assert.match(arOutOfBook.explanation, /أول خروج عن نظرية/);
    assert.ok(arOutOfBook.openingInsight);

    const enOutOfBook = evaluateMoveCoach({
      move: moves[10],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      moveHistorySan: moves.map((m) => m.san),
      gameMoves: moves,
    });
    assert.equal(enOutOfBook.reasonCategory, 'out_of_book');
    assert.match(enOutOfBook.explanation, /First move out of/i);
    assert.equal(ARABIC_RE.test(enOutOfBook.explanation), false);

    // Early inaccuracy variant
    const inaccurateMove: AnalyzedMove = {
      ...moves[10],
      classification: 'Inaccuracy',
      cpLoss: 95,
      cpBefore: 35,
      cpAfter: -60,
    };
    const enInacc = evaluateMoveCoach({
      move: inaccurateMove,
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      moveHistorySan: moves.map((m) => m.san),
      gameMoves: [...moves.slice(0, 10), inaccurateMove],
    });
    assert.equal(enInacc.reasonCategory, 'out_of_book');
    assert.match(enInacc.explanation, /initiative/i);

    // Blunder allowing hanging piece on first out-of-book move must NOT be shadowed
    const blunderMoves = playSequenceToMoves(
      ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Qg4'],
      {
        11: {
          classification: 'Blunder',
          cpLoss: 850,
          cpBefore: 30,
          cpAfter: -820,
          bestMoveUci: 'f1e2',
          bestMoveSan: 'Be2',
        },
      }
    );
    const blunderCoach = evaluateMoveCoach({
      move: blunderMoves[10],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      moveHistorySan: blunderMoves.map((m) => m.san),
      gameMoves: blunderMoves,
      replyPvUci: ['f6g4'],
    });
    assert.notEqual(blunderCoach.reasonCategory, 'out_of_book');
    assert.equal(blunderCoach.reasonCategory, 'hanging_piece');
  });

  it('detects Maróczy Bind, IQP, and Opposite-Side Castling Pawn Storm accurately', () => {
    // 1) Maróczy Bind: 1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. c4
    const maroczyBefore = new Chess();
    for (const m of ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6']) {
      maroczyBefore.move(m);
    }
    const maroczyAfter = new Chess(maroczyBefore.fen());
    maroczyAfter.move('c4');
    assert.equal(detectMaroczyBind(maroczyBefore, maroczyAfter, 'c4', 'w'), true);

    // Negative check: English / Queen's Gambit where d4 pawn still exists is NOT Maróczy Bind
    const notMaroczyBefore = new Chess();
    for (const m of ['d4', 'd5', 'e4']) notMaroczyBefore.move(m);
    const notMaroczyAfter = new Chess(notMaroczyBefore.fen());
    notMaroczyAfter.move('c6');
    assert.equal(detectMaroczyBind(notMaroczyBefore, notMaroczyAfter, 'c6', 'b'), false);

    // 2) Isolated Queen's Pawn (IQP): White plays cxd5/exd5 leaving an isolated d4 pawn
    const iqpBefore = new Chess('rnbqkbnr/pp2pppp/8/2pp4/3P4/4P3/PP3PPP/RNBQKBNR b KQkq - 0 4');
    const iqpAfter = new Chess(iqpBefore.fen());
    iqpAfter.move('cxd4'); // White will recapture exd4 next -> let's test the recapture itself
    const iqpRecapBefore = new Chess(iqpAfter.fen());
    const iqpRecapAfter = new Chess(iqpRecapBefore.fen());
    iqpRecapAfter.move('exd4'); // White now has an isolated d4 pawn (no c- or e-pawns)
    const iqpDetected = detectIsolatedQueensPawn(iqpRecapBefore, iqpRecapAfter, 'w');
    assert.ok(iqpDetected);
    assert.equal(iqpDetected.kind, 'accepted');
    assert.equal(iqpDetected.square, 'd4');

    // 3) Opposite-Side Castling Pawn Storm: White O-O-O, Black O-O, White pushes g4
    const oppBefore = new Chess('r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R w - - 0 10');
    const oppAfter = new Chess(oppBefore.fen());
    oppAfter.move('g4');
    const storm = detectOppositeSideCastlingPawnStorm(oppAfter, 'g4', 'w');
    assert.ok(storm);
    assert.equal(storm.targetWing, 'kingside');
    assert.equal(storm.square, 'g4');

    // Negative check: Same-side castling must NOT trigger opposite-side pawn storm
    const sameSide = new Chess('r1bq1rk1/pp2ppbp/2np1np1/8/3NP1P1/2N1BP2/PPPQ3P/R4RK1 b - - 0 10');
    assert.equal(detectOppositeSideCastlingPawnStorm(sameSide, 'g4', 'w'), null);
  });
});

describe('Progressive 3-Level Opening Branch Tracking & Breadcrumbs', () => {
  it('ships 115+ curated entries across Levels 1, 2, and 3 with valid bilingual breadcrumbs', () => {
    assert.ok(
      OPENING_KNOWLEDGE_ENTRIES.length >= 115,
      `Expected >= 115 curated entries, got ${OPENING_KNOWLEDGE_ENTRIES.length}`
    );

    const levelCounts = { 1: 0, 2: 0, 3: 0 };
    for (const entry of OPENING_KNOWLEDGE_ENTRIES) {
      assert.ok(
        entry.level === 1 || entry.level === 2 || entry.level === 3,
        `Invalid level on ${entry.id}: ${entry.level}`
      );
      levelCounts[entry.level]++;
      assert.ok(
        entry.breadcrumb && entry.breadcrumb.length >= 1,
        `Missing breadcrumb on ${entry.id}`
      );
      if (entry.level >= 2) {
        assert.ok(
          entry.breadcrumb.length >= 2,
          `Level ${entry.level} entry ${entry.id} should have >= 2 breadcrumb steps`
        );
      }
      for (const step of entry.breadcrumb) {
        assert.ok(step.ar.trim().length > 0, `Empty AR breadcrumb on ${entry.id}`);
        assert.ok(step.en.trim().length > 0, `Empty EN breadcrumb on ${entry.id}`);
        assert.equal(ARABIC_RE.test(step.en), false, `Arabic leak in EN breadcrumb of ${entry.id}`);
      }
    }

    assert.ok(levelCounts[1] >= 12);
    assert.ok(levelCounts[2] >= 35);
    assert.ok(levelCounts[3] >= 50);
  });

  it('progressively announces Caro-Kann Level 1 -> Level 2 Advance -> Level 3 Classical -> Level 3 Tal without being swallowed by positional detectors', () => {
    // 1.e4 c6 2.d4 d5 3.e5 Bf5 4.h4
    const moves = playSequenceToMoves(['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'h4'], {
      // Simulate engine calling 4.h4 an Inaccuracy or Good (not Mistake/Blunder) — must STILL announce Tal Variation!
      5: { classification: 'Good' },
      6: { classification: 'Good' },
      7: { classification: 'Inaccuracy', cpLoss: 55 },
    });

    const timeline = buildProgressiveOpeningTimeline({
      moves,
      openingName: 'Caro-Kann Defense: Advance Variation, Tal Variation',
    });

    assert.equal(timeline.get(2)?.opening.entryId, 'caro_kann_defense');
    assert.equal(timeline.get(2)?.opening.level, 1);
    assert.equal(timeline.get(5)?.opening.entryId, 'caro_kann_advance');
    assert.equal(timeline.get(5)?.opening.level, 2);
    assert.equal(timeline.get(6)?.opening.entryId, 'caro_kann_advance_classical_bf5');
    assert.equal(timeline.get(6)?.opening.level, 3);
    assert.equal(timeline.get(7)?.opening.entryId, 'caro_kann_advance_tal');
    assert.equal(timeline.get(7)?.opening.level, 3);

    // Verify Coach evaluates ply 5 (3.e5), ply 6 (3...Bf5), and ply 7 (4.h4) as opening_personality with crisp breadcrumbs
    const e5Ar = evaluateMoveCoach({
      move: moves[4],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      gameMoves: moves,
      progressiveOpeningTimeline: timeline,
    });
    assert.equal(e5Ar.reasonCategory, 'opening_personality');
    assert.equal(e5Ar.openingInsight?.level, 2);
    assert.match(e5Ar.openingInsight?.breadcrumbText || '', /الكارو-كان ← التفريعة المتقدمة/);

    const bf5En = evaluateMoveCoach({
      move: moves[5],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameMoves: moves,
      progressiveOpeningTimeline: timeline,
    });
    assert.equal(bf5En.reasonCategory, 'opening_personality');
    assert.equal(bf5En.openingInsight?.level, 3);
    assert.match(bf5En.openingInsight?.breadcrumbText || '', /Caro-Kann › Advance › Classical/);
    assert.equal(ARABIC_RE.test(bf5En.explanation), false);

    const h4Ar = evaluateMoveCoach({
      move: moves[6],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      gameMoves: moves,
      progressiveOpeningTimeline: timeline,
    });
    assert.equal(h4Ar.reasonCategory, 'opening_personality');
    assert.equal(h4Ar.openingInsight?.level, 3);
    assert.equal(h4Ar.openingInsight?.style, 'sharp_attack');
    assert.match(h4Ar.openingInsight?.breadcrumbText || '', /الكارو-كان ← التفريعة المتقدمة ← تفريعة تال/);

    // Caro-Kann Exchange (3.exd5 -> 3...cxd5 -> 4.c4 Panov): 3.exd5 announces Exchange, 3...cxd5 does NOT duplicate, 4.c4 announces Panov!
    const exchangeMoves = playSequenceToMoves(['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4'], {
      5: { classification: 'Good', cpAfter: 120 }, // even with positive cpAfter, material_gain must NOT swallow 3.exd5!
    });
    const exTimeline = buildProgressiveOpeningTimeline({ moves: exchangeMoves });
    assert.equal(exTimeline.get(5)?.opening.entryId, 'caro_kann_exchange_exd5');
    assert.equal(exTimeline.has(6), false, '3...cxd5 should not repeat the same Exchange breadcrumb');
    assert.equal(exTimeline.get(7)?.opening.entryId, 'caro_kann_panov');
    const exd5Res = evaluateMoveCoach({
      move: exchangeMoves[4],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      gameMoves: exchangeMoves,
      progressiveOpeningTimeline: exTimeline,
    });
    assert.equal(exd5Res.reasonCategory, 'opening_personality');
    assert.match(exd5Res.openingInsight?.breadcrumbText || '', /Caro-Kann › Exchange/);
  });

  it('progressively announces Sicilian Najdorf -> English Attack and QGD -> Harrwitz Attack across 3 levels', () => {
    // Sicilian: 1...c5 (L1) -> 3.d4 (L2 Open) -> 5...a6 (L3 Najdorf) -> 6.Be3 (L3 English Attack)
    const sicMoves = playSequenceToMoves([
      'e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3',
    ]);
    const sicTimeline = buildProgressiveOpeningTimeline({ moves: sicMoves });
    assert.equal(sicTimeline.get(2)?.opening.entryId, 'sicilian_defense');
    assert.equal(sicTimeline.get(5)?.opening.entryId, 'sicilian_open_d6');
    assert.equal(sicTimeline.get(10)?.opening.entryId, 'sicilian_najdorf');
    assert.equal(sicTimeline.get(11)?.opening.entryId, 'sicilian_najdorf_english');

    const engAttackEn = evaluateMoveCoach({
      move: sicMoves[10],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameMoves: sicMoves,
      progressiveOpeningTimeline: sicTimeline,
    });
    assert.equal(engAttackEn.reasonCategory, 'opening_personality');
    assert.equal(engAttackEn.openingInsight?.style, 'sharp_attack');
    assert.match(engAttackEn.openingInsight?.breadcrumbText || '', /Sicilian › Najdorf › English Attack/);
    assert.equal(ARABIC_RE.test(engAttackEn.explanation), false);

    // QGD: 2.c4 (L1 QG) -> 2...e6 (L2 QGD) -> 3...Nf6 (L3 Orthodox) -> 4.Bf4 (L3 Harrwitz Attack)
    const qgdMoves = playSequenceToMoves(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bf4']);
    const qgdTimeline = buildProgressiveOpeningTimeline({
      moves: qgdMoves,
      openingName: "Queen's Gambit Declined: Harrwitz Attack",
    });
    assert.equal(qgdTimeline.get(3)?.opening.entryId, 'queens_gambit');
    assert.equal(qgdTimeline.get(4)?.opening.entryId, 'qgd');
    assert.equal(qgdTimeline.get(6)?.opening.entryId, 'qgd_main');
    assert.equal(qgdTimeline.get(7)?.opening.entryId, 'qgd_harrwitz');

    const harrwitzAr = evaluateMoveCoach({
      move: qgdMoves[6],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'ar',
      gameMoves: qgdMoves,
      progressiveOpeningTimeline: qgdTimeline,
    });
    assert.equal(harrwitzAr.reasonCategory, 'opening_personality');
    assert.equal(harrwitzAr.openingInsight?.style, 'sharp_attack');
    assert.match(harrwitzAr.openingInsight?.breadcrumbText || '', /غامبيت الوزير ← المرفوض \(QGD\) ← هجوم هارفيتس/);
  });

  it('auto-announces rare ECO sub-variations on their exact defining ply when deeper than curated matches', () => {
    // 1) Bundled offline ECO DB now recognizes "Caro-Kann Defense: Breyer Variation" (1.e4 c6 2.d3) natively on ply 3!
    const breyerMoves = playSequenceToMoves(['e4', 'c6', 'd3', 'd5', 'Nd2', 'e5'], {
      1: { classification: 'Book', isTheory: true },
      2: { classification: 'Book', isTheory: true },
      3: { classification: 'Book', isTheory: true },
      4: { classification: 'Book', isTheory: true },
      5: { classification: 'Good', isTheory: false },
      6: { classification: 'Good', isTheory: false },
    });
    const breyerTimeline = buildProgressiveOpeningTimeline({
      moves: breyerMoves,
      openingName: 'Caro-Kann Defense: Breyer Variation',
    });
    assert.equal(breyerTimeline.get(2)?.opening.entryId, 'caro_kann_defense');
    const breyerHit = breyerTimeline.get(3);
    assert.ok(breyerHit, 'Expected bundled offline ECO DB to announce Breyer Variation on ply 3');
    assert.equal(breyerHit.source, 'lichess_db');
    assert.match(breyerHit.opening.name.en, /Breyer Variation/i);

    // 2) For an uncovered custom/rare sub-variation not in the offline ECO DB, the eco_auto safety net fires on ply 4
    const rareMoves = playSequenceToMoves(['e4', 'c6', 'a3', 'd5', 'Nc3', 'e5'], {
      1: { classification: 'Book', isTheory: true },
      2: { classification: 'Book', isTheory: true },
      3: { classification: 'Book', isTheory: true },
      4: { classification: 'Book', isTheory: true },
      5: { classification: 'Good', isTheory: false },
      6: { classification: 'Good', isTheory: false },
    });
    const timeline = buildProgressiveOpeningTimeline({
      moves: rareMoves,
      openingName: 'Caro-Kann Defense: Rare Club Variation',
    });

    assert.equal(timeline.get(2)?.opening.entryId, 'caro_kann_defense');
    const ecoEntry = timeline.get(4);
    assert.ok(ecoEntry, 'Expected deepest-prefix ECO auto-announcement on ply 4');
    assert.equal(ecoEntry.source, 'eco_auto');
    assert.equal(ecoEntry.opening.isEcoFallback, true);
    assert.match(ecoEntry.opening.name.en, /Rare Club Variation/i);
    assert.equal(
      formatOpeningBreadcrumb(ecoEntry.opening.breadcrumb, 'en'),
      'Caro-Kann Defense › Rare Club Variation'
    );

    const coachEn = evaluateMoveCoach({
      move: rareMoves[3],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameMoves: rareMoves,
      openingName: 'Caro-Kann Defense: Rare Club Variation',
      progressiveOpeningTimeline: timeline,
    });
    assert.equal(coachEn.reasonCategory, 'opening_personality');
    assert.match(coachEn.openingInsight?.breadcrumbText || '', /Caro-Kann Defense › Rare Club Variation/);
    assert.equal(ARABIC_RE.test(coachEn.explanation), false);
  });
});


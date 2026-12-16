import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { AnalyzedMove } from '../types/chess';
import {
  buildGameClockTimeline,
  CLOCK_RADAR_I18N,
  evaluateMoveTimeContext,
  extractPgnClocksByPly,
  formatClockMMSS,
  getNextCyclicPly,
  isEasyOrForcedMoveExcludedFromTimeBars,
  parseClockTimestampToSeconds,
  parseTimeControlHeader,
} from './clockRadar';
import {
  classifyRetryCandidateFast,
  collectUserRetryMistakes,
  evaluateRetryEngineComparison,
  RETRY_I18N,
} from './retryMistakes';

function makeAnalyzedMove(
  overrides: Partial<AnalyzedMove> & { fenBefore: string; uci: string; ply: number }
): AnalyzedMove {
  const chess = new Chess(overrides.fenBefore);
  const mv = chess.move({
    from: overrides.uci.slice(0, 2),
    to: overrides.uci.slice(2, 4),
    promotion: overrides.uci.length >= 5 ? overrides.uci[4] : undefined,
  });
  assert.ok(mv, `Expected legal UCI move ${overrides.uci} on ${overrides.fenBefore}`);

  const color: 'white' | 'black' = mv.color === 'w' ? 'white' : 'black';
  return {
    ply: overrides.ply,
    moveNumber: Math.ceil(overrides.ply / 2),
    color,
    san: mv.san,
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
    accuracy: overrides.accuracy !== undefined ? overrides.accuracy : 95,
    classification: overrides.classification ?? 'Good',
    isUserMove: overrides.isUserMove ?? color === 'white',
    evalSource: 'Stockfish WASM',
    bestMoveUci: overrides.bestMoveUci ?? overrides.uci,
    bestMoveSan: overrides.bestMoveSan ?? mv.san,
    alternativeGoodMovesUci: overrides.alternativeGoodMovesUci ?? [],
    clockSeconds: overrides.clockSeconds !== undefined ? overrides.clockSeconds : null,
    timeSpentSeconds: overrides.timeSpentSeconds !== undefined ? overrides.timeSpentSeconds : null,
    phase: overrides.phase ?? 'opening',
    pieceInvolved: mv.piece,
    moveKind: mv.san.includes('x') ? 'capture' : 'quiet',
    isForced: overrides.isForced ?? false,
    isTheory: overrides.isTheory ?? false,
  };
}

function buildMovesFromSans(
  sans: string[],
  customizer?: (idx: number, base: AnalyzedMove) => Partial<AnalyzedMove>
): AnalyzedMove[] {
  const chess = new Chess();
  const out: AnalyzedMove[] = [];
  for (let i = 0; i < sans.length; i++) {
    const fenBefore = chess.fen();
    const mv = chess.move(sans[i]);
    assert.ok(mv, `Invalid SAN ${sans[i]} at ply ${i + 1}`);
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    const base = makeAnalyzedMove({
      ply: i + 1,
      fenBefore,
      uci,
    });
    const extra = customizer ? customizer(i, base) : {};
    out.push({ ...base, ...extra });
  }
  return out;
}

test('parseClockTimestampToSeconds handles Chess.com fractional, Lichess H:MM:SS, MM:SS, and invalid values', () => {
  assert.equal(parseClockTimestampToSeconds('0:09:58.4'), 598.4);
  assert.equal(parseClockTimestampToSeconds('0:05:00'), 300);
  assert.equal(parseClockTimestampToSeconds('1:02:03.5'), 3723.5);
  assert.equal(parseClockTimestampToSeconds('04:15.2'), 255.2);
  assert.equal(parseClockTimestampToSeconds('0:00:18'), 18);
  assert.equal(parseClockTimestampToSeconds('invalid'), null);
  assert.equal(parseClockTimestampToSeconds('0:65:00'), null);
  assert.equal(parseClockTimestampToSeconds(''), null);
});

test('parseTimeControlHeader parses Rapid, Blitz+Increment, and handles missing/correspondence headers', () => {
  assert.deepEqual(parseTimeControlHeader('[TimeControl "600+0"]'), {
    baseSec: 600,
    incrementSec: 0,
    hasExplicitTimeControl: true,
  });
  assert.deepEqual(parseTimeControlHeader('[TimeControl "180+2"]'), {
    baseSec: 180,
    incrementSec: 2,
    hasExplicitTimeControl: true,
  });
  assert.deepEqual(parseTimeControlHeader('[TimeControl "600"]'), {
    baseSec: 600,
    incrementSec: 0,
    hasExplicitTimeControl: true,
  });
  assert.deepEqual(parseTimeControlHeader('[TimeControl "-"]', 300, 3), {
    baseSec: 300,
    incrementSec: 3,
    hasExplicitTimeControl: true,
  });
  assert.deepEqual(parseTimeControlHeader('[Event "Plain Game"]'), {
    baseSec: 0,
    incrementSec: 0,
    hasExplicitTimeControl: false,
  });
});

test('extractPgnClocksByPly aligns clocks by mainline ply and ignores RAV variations and non-clock comments', () => {
  const pgn = `[Event "Live Chess"]
[TimeControl "600+0"]

1. e4 { [%clk 0:09:59.5] } 1... e5 { Good reply! } { [%clk 0:09:58.0] } 2. Nf3 (2. d4 { [%clk 0:01:00] }) { [%clk 0:09:55.5] } 2... Nc6 { [%clk 0:09:52.0] } *`;

  const clocks = extractPgnClocksByPly(pgn, 4);
  assert.deepEqual(clocks, [599.5, 598, 595.5, 592]);
});

test('buildGameClockTimeline computes increment-adjusted timeSpentSec, skips ply 1-2, and detects Rush, Time-Pressure, and Deep Think', () => {
  const pgn = `[Event "Rapid Match"]
[White "PlayerOne"]
[Black "Opponent"]
[TimeControl "600+2"]

1. e4 { [%clk 0:10:00.0] } 1... e5 { [%clk 0:09:59.0] } 2. Nf3 { [%clk 0:09:59.0] } 2... Nc6 { [%clk 0:09:50.0] } 3. Bb5 { [%clk 0:09:20.0] } 3... a6 { [%clk 0:09:40.0] } 4. Ba4 { [%clk 0:00:22.0] } 4... Nf6 { [%clk 0:09:30.0] } *`;

  const moves = buildMovesFromSans(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'], (i) => {
    // Ply 3 (idx 2, White): 600 - 599 + 2 = 3s spent, 599s left -> Rush Mistake (Rapid threshold <= 5s)
    if (i === 2) {
      return { classification: 'Blunder', bestMoveUci: 'd2d4', bestMoveSan: 'd4' };
    }
    // Ply 5 (idx 4, White): 599 - 560 + 2 = 41s spent -> Deep Think Payoff on Best
    if (i === 4) {
      return { classification: 'Best' };
    }
    // Ply 7 (idx 6, White): 22s left -> Time-Pressure Error on Mistake
    if (i === 6) {
      return { classification: 'Mistake', bestMoveUci: 'b5c6', bestMoveSan: 'Bxc6' };
    }
    return {};
  });

  const timeline = buildGameClockTimeline(
    {
      pgn,
      moves,
      initialClockSeconds: 600,
      incrementSeconds: 2,
    },
    'w'
  );

  assert.equal(timeline.hasClockData, true);
  assert.equal(timeline.baseTimeSec, 600);
  assert.equal(timeline.incrementSec, 2);

  // Ply 1 & 2 skip timeSpentSec when no prior same-color clock exists
  assert.equal(timeline.byPly[1].timeSpentSec, null);
  assert.equal(timeline.byPly[2].timeSpentSec, null);

  // Ply 3 (White): 600 - 599 + 2 = 3s
  assert.equal(timeline.byPly[3].timeSpentSec, 3);
  assert.equal(timeline.byPly[3].clockRemainingSec, 599);

  // Ply 5 (White): 599 - 560 + 2 = 41s
  assert.equal(timeline.byPly[5].timeSpentSec, 41);

  // Summary counts
  assert.equal(timeline.rushCount, 1);
  assert.equal(timeline.timePressureCount, 1);
  assert.equal(timeline.deepThinkCount, 1);

  // Verify AR & EN messages for all 3 time radar kinds
  const rushAr = evaluateMoveTimeContext({
    move: moves[2],
    clockEntry: timeline.byPly[3],
    effectiveBaseTimeSec: timeline.effectiveBaseTimeSec,
    isUserMove: true,
    language: 'ar',
  });
  assert.equal(rushAr?.kind, 'rush_mistake');
  assert.ok(rushAr?.message.includes('غلطة تسرّع'));
  assert.ok(rushAr?.message.includes(formatClockMMSS(599)));
  assert.ok(!rushAr?.message.includes('NaN'));

  const rushEn = evaluateMoveTimeContext({
    move: moves[2],
    clockEntry: timeline.byPly[3],
    effectiveBaseTimeSec: timeline.effectiveBaseTimeSec,
    isUserMove: true,
    language: 'en',
  });
  assert.equal(rushEn?.kind, 'rush_mistake');
  assert.ok(rushEn?.message.includes('Rushed Move'));

  const deepThinkAr = evaluateMoveTimeContext({
    move: moves[4],
    clockEntry: timeline.byPly[5],
    effectiveBaseTimeSec: timeline.effectiveBaseTimeSec,
    isUserMove: true,
    language: 'ar',
  });
  assert.equal(deepThinkAr?.kind, 'deep_think');
  assert.ok(deepThinkAr?.message.includes('تفكير مثمر'));

  const timePressureEn = evaluateMoveTimeContext({
    move: moves[6],
    clockEntry: timeline.byPly[7],
    effectiveBaseTimeSec: timeline.effectiveBaseTimeSec,
    isUserMove: true,
    language: 'en',
  });
  assert.equal(timePressureEn?.kind, 'time_pressure');
  assert.ok(timePressureEn?.message.includes('22 seconds'));

  // Must NOT trigger for opponent moves
  const oppAttempt = evaluateMoveTimeContext({
    move: moves[2],
    clockEntry: timeline.byPly[3],
    effectiveBaseTimeSec: timeline.effectiveBaseTimeSec,
    isUserMove: false,
    language: 'en',
  });
  assert.equal(oppAttempt, null);
});

test('buildGameClockTimeline gracefully handles plain PGN without clock tags (no NaN, hasClockData=false)', () => {
  const plainPgn = `[Event "Casual"]
[White "A"]
[Black "B"]

1. e4 e5 2. Nf3 Nc6 *`;
  const moves = buildMovesFromSans(['e4', 'e5', 'Nf3', 'Nc6']);
  const timeline = buildGameClockTimeline(
    { pgn: plainPgn, moves, initialClockSeconds: 0, incrementSeconds: 0 },
    'w'
  );
  assert.equal(timeline.hasClockData, false);
  assert.equal(timeline.rushCount, 0);
  assert.equal(timeline.timePressureCount, 0);
  assert.equal(timeline.deepThinkCount, 0);
  for (const m of moves) {
    assert.equal(timeline.byPly[m.ply].clockRemainingSec, null);
    assert.equal(timeline.byPly[m.ply].timeSpentSec, null);
  }
});

test('collectUserRetryMistakes selects only chronological user mistakes and skips neutral PGNs', () => {
  const moves = buildMovesFromSans(['e4', 'e5', 'Qh5', 'g6', 'Qxe5', 'Qe7'], (i) => {
    if (i === 2) {
      // White Mistake
      return {
        classification: 'Mistake',
        bestMoveUci: 'g1f3',
        bestMoveSan: 'Nf3',
        alternativeGoodMovesUci: ['b1c3'],
      };
    }
    if (i === 3) {
      // Black Blunder (opponent)
      return {
        classification: 'Blunder',
        bestMoveUci: 'b8c6',
        bestMoveSan: 'Nc6',
      };
    }
    if (i === 4) {
      // White Blunder
      return {
        classification: 'Blunder',
        bestMoveUci: 'h5f3',
        bestMoveSan: 'Qf3',
      };
    }
    return {};
  });

  // Neutral PGN (userColor === null) -> empty
  assert.deepEqual(collectUserRetryMistakes(moves, null), []);

  // White user -> gets ply 3 and ply 5 in order
  const whiteItems = collectUserRetryMistakes(moves, 'w', 'white');
  assert.equal(whiteItems.length, 2);
  assert.equal(whiteItems[0].ply, 3);
  assert.equal(whiteItems[0].bestMoveUci, 'g1f3');
  assert.equal(whiteItems[0].bestMoveSan, 'Nf3');
  assert.equal(whiteItems[0].actualSan, 'Qh5');
  assert.equal(whiteItems[1].ply, 5);
  assert.equal(whiteItems[1].bestMoveUci, 'h5f3');

  // Black user -> gets only ply 4
  const blackItems = collectUserRetryMistakes(moves, 'b', 'black');
  assert.equal(blackItems.length, 1);
  assert.equal(blackItems[0].ply, 4);
  assert.equal(blackItems[0].bestMoveUci, 'b8c6');
});

test('collectUserRetryMistakes matches case-insensitive classification variants and never drops mistakes missing bestMoveUci', () => {
  const moves = buildMovesFromSans(['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6', 'Qxe5+', 'Nxe5', 'd3', 'Nf6'], (i) => {
    if (i === 2) {
      // Lowercase 'mistake' with NO precomputed bestMoveUci (e.g. Lichess cloud eval gap)
      return {
        classification: 'mistake' as unknown as AnalyzedMove['classification'],
        bestMoveUci: undefined,
        bestMoveSan: undefined,
        pvLineUci: undefined,
      };
    }
    if (i === 6) {
      // Symbol '??' variant with bestMoveSan only
      return {
        classification: '??' as unknown as AnalyzedMove['classification'],
        bestMoveUci: undefined,
        bestMoveSan: 'Qf3',
      };
    }
    if (i === 8) {
      // 'missed_opportunity' variant
      return {
        classification: 'missed_opportunity' as unknown as AnalyzedMove['classification'],
        bestMoveUci: undefined,
      };
    }
    return {};
  });

  const whiteItems = collectUserRetryMistakes(moves, 'w', 'white');
  assert.equal(whiteItems.length, 3);
  assert.equal(whiteItems[0].ply, 3);
  assert.equal(whiteItems[0].bestMoveUci, '');
  assert.equal(whiteItems[1].ply, 7);
  assert.equal(whiteItems[1].bestMoveUci, 'h5f3');
  assert.equal(whiteItems[2].ply, 9);
  assert.equal(whiteItems[2].bestMoveUci, '');

  // Missing bestMoveUci must not falsely match 'best' in classifyRetryCandidateFast
  assert.equal(
    classifyRetryCandidateFast({ item: whiteItems[0], candidateUci: 'g1f3' }),
    'needs_engine_eval'
  );
  assert.equal(
    classifyRetryCandidateFast({ item: whiteItems[0], candidateUci: 'd1h5' }),
    'same_mistake'
  );
});

test('classifyRetryCandidateFast and evaluateRetryEngineComparison handle best, same mistake, known alt, and 0.6-pawn threshold', () => {
  const moves = buildMovesFromSans(['e4', 'e5', 'Qh5'], (i) =>
    i === 2
      ? {
          classification: 'Mistake',
          bestMoveUci: 'g1f3',
          bestMoveSan: 'Nf3',
          alternativeGoodMovesUci: ['b1c3'],
        }
      : {}
  );
  const [item] = collectUserRetryMistakes(moves, 'w', 'white');
  assert.ok(item);

  assert.equal(classifyRetryCandidateFast({ item, candidateUci: 'g1f3' }), 'best');
  assert.equal(classifyRetryCandidateFast({ item, candidateUci: 'd1h5' }), 'same_mistake');
  assert.equal(classifyRetryCandidateFast({ item, candidateUci: 'b1c3' }), 'alternative_known');
  assert.equal(classifyRetryCandidateFast({ item, candidateUci: 'f1c4' }), 'needs_engine_eval');

  // Engine comparison (White mover): within 60cp -> good_alternative; > 60cp -> wrong
  assert.equal(
    evaluateRetryEngineComparison({
      moverColor: 'w',
      bestEvalWhiteCp: 120,
      bestMateWhite: null,
      candidateEvalWhiteCp: 70,
      candidateMateWhite: null,
    }),
    'good_alternative'
  );
  assert.equal(
    evaluateRetryEngineComparison({
      moverColor: 'w',
      bestEvalWhiteCp: 120,
      bestMateWhite: null,
      candidateEvalWhiteCp: 40,
      candidateMateWhite: null,
    }),
    'wrong'
  );

  // Engine comparison (Black mover): -150 is better for Black than -110 (loss = 40cp <= 60) -> good_alternative
  assert.equal(
    evaluateRetryEngineComparison({
      moverColor: 'b',
      bestEvalWhiteCp: -150,
      bestMateWhite: null,
      candidateEvalWhiteCp: -110,
      candidateMateWhite: null,
    }),
    'good_alternative'
  );
  // Black blunders from -150 to -50 (loss = 100cp > 60) -> wrong
  assert.equal(
    evaluateRetryEngineComparison({
      moverColor: 'b',
      bestEvalWhiteCp: -150,
      bestMateWhite: null,
      candidateEvalWhiteCp: -50,
      candidateMateWhite: null,
    }),
    'wrong'
  );
});

test('RETRY_I18N provides complete AR and EN strings with zero missing interpolations', () => {
  for (const lang of ['ar', 'en'] as const) {
    const d = RETRY_I18N[lang];
    assert.ok(d.entryButton(3).includes('3'));
    assert.ok(d.progressLabel(1, 3).includes('1') && d.progressLabel(1, 3).includes('3'));
    assert.ok(d.promptText('Qh5').includes('Qh5'));
    assert.ok(d.feedbackBest('Nf3').includes('Nf3'));
    assert.ok(d.feedbackGoodAlternative('Nf3').includes('Nf3'));
    assert.ok(d.completionSummary(2, 3).includes('2') && d.completionSummary(2, 3).includes('3'));
  }
});

test('Split Time-Analysis Bars exclude book, single-legal-move, and obvious equal recaptures, include rushed inaccuracies, and support cyclic ply jumping', () => {
  const pgn = `[Event "Rapid Split Bars"]
[TimeControl "600+0"]

1. d4 { [%clk 0:10:00] } 1... d5 { [%clk 0:10:00] } 2. c4 { [%clk 0:09:40] } 2... dxc4 { [%clk 0:09:50] } 3. Nf3 { [%clk 0:09:38] } 3... Nf6 { [%clk 0:09:45] } 4. e3 { [%clk 0:09:20] } 4... c5 { [%clk 0:09:40] } 5. Bxc4 { [%clk 0:09:00] } 5... cxd4 { [%clk 0:09:35] } 6. exd4 { [%clk 0:08:30] } 6... Nc6 { [%clk 0:09:30] } 7. Nc3 { [%clk 0:08:10] } *`;

  const moves = buildMovesFromSans(
    ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'c5', 'Bxc4', 'cxd4', 'exd4', 'Nc6', 'Nc3'],
    (i) => {
      // Ply 3 (idx 2, White 2. c4): 20s spent, but Book/Theory -> MUST be excluded from unhurried good moves!
      if (i === 2) {
        return { classification: 'Book', isTheory: true };
      }
      // Ply 5 (idx 4, White 3. Nf3): 2s spent, Inaccuracy out-of-book -> MUST be counted in Rushing mistakes!
      if (i === 4) {
        return { classification: 'Inaccuracy', isTheory: false, bestMoveUci: 'e2e4', bestMoveSan: 'e4' };
      }
      // Ply 7 (idx 6, White 4. e3): 18s spent, Forced -> MUST be excluded!
      if (i === 6) {
        return { classification: 'Forced', isForced: true };
      }
      // Ply 9 (idx 8, White 5. Bxc4): 20s spent, genuine Best non-recapture (prev move was 4... c5) -> Unhurried good move #1!
      if (i === 8) {
        return { classification: 'Best' };
      }
      // Ply 11 (idx 10, White 6. exd4): 30s spent, obvious equal pawn recapture on d4 after 5... cxd4 -> MUST be excluded!
      if (i === 10) {
        return { classification: 'Best' };
      }
      // Ply 13 (idx 12, White 7. Nc3): 20s spent, genuine Best developing move -> Unhurried good move #2!
      if (i === 12) {
        return { classification: 'Excellent' };
      }
      return {};
    }
  );

  // Verify direct exclusion predicate
  assert.equal(isEasyOrForcedMoveExcludedFromTimeBars(moves[2], moves[1]), true); // Book
  assert.equal(isEasyOrForcedMoveExcludedFromTimeBars(moves[6], moves[5]), true); // Forced
  assert.equal(isEasyOrForcedMoveExcludedFromTimeBars(moves[10], moves[9]), true); // Obvious equal recapture on d4
  assert.equal(isEasyOrForcedMoveExcludedFromTimeBars(moves[8], moves[7]), false); // Genuine capture on c4 after 4...c5

  // Verify single-legal-move FEN exclusion even if classification was 'Best'
  const loneKingEscapeFen = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'; // Wait: stalemate check vs 1 legal move:
  const singleLegalMoveFen = '7k/8/6K1/5Q2/8/8/8/8 b - - 0 1'; // Black King on h8, White K on g6, Q on f5 -> only Kg8 legal!
  const forcedOnlyMove = makeAnalyzedMove({
    ply: 20,
    fenBefore: singleLegalMoveFen,
    uci: 'h8g8',
    classification: 'Best',
    isForced: false,
    isTheory: false,
  });
  assert.equal(isEasyOrForcedMoveExcludedFromTimeBars(forcedOnlyMove, null), true);

  const timeline = buildGameClockTimeline(
    { pgn, moves, initialClockSeconds: 600, incrementSeconds: 0 },
    'w'
  );

  assert.deepEqual(timeline.rushPlies, [5]);
  assert.equal(timeline.rushCount, 1);
  assert.deepEqual(timeline.unhurriedGoodPlies, [9, 13]);
  assert.equal(timeline.unhurriedGoodCount, 2);

  // Verify cyclic navigation helper cycles cleanly back to first after last
  assert.equal(getNextCyclicPly([], 0), null);
  assert.equal(getNextCyclicPly([9, 13], 0), 9);
  assert.equal(getNextCyclicPly([9, 13], 9), 13);
  assert.equal(getNextCyclicPly([9, 13], 11), 13);
  assert.equal(getNextCyclicPly([9, 13], 13), 9);
  assert.equal(getNextCyclicPly([9, 13], 25), 9);

  // Verify split-bar AR/EN localization
  assert.equal(CLOCK_RADAR_I18N.ar.rushingBarLabel, 'أخطاء تسرع');
  assert.equal(CLOCK_RADAR_I18N.ar.unhurriedBarLabel, 'نقلات مدروسة');
  assert.equal(CLOCK_RADAR_I18N.en.rushingBarLabel, 'Rushing mistakes');
  assert.equal(CLOCK_RADAR_I18N.en.unhurriedBarLabel, 'Unhurried good moves');
});

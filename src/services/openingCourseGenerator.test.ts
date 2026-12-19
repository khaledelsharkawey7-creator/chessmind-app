import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AnalyzedGame, AnalyzedMove } from '../types/chess';
import {
  ECO_DATABASE_COUNT,
  getOfflineEcoDatabase,
} from '../data/openings/ecoDatabase';
import {
  resolveOfflineEcoOpeningKnowledge,
} from '../utils/dynamicOpeningInterpreter';
import { CLOSED_SICILIAN_COURSE } from '../data/openings';
import {
  compileOpeningCourse,
  loadOpeningsProgress,
  markOpeningLineCompleted,
} from '../utils/openingsTrainerLogic';
import {
  classifyOpponentCandidateMove,
  evaluateAdoptVariationEligibility,
  evaluatePersonalReplyInsight,
  fetchLichessExplorerMoves,
  formatPersonalInsightMessage,
  generateAdoptedOpeningCourse,
  resolveRecommendedLichessBracket,
} from './openingCourseGenerator';
import {
  AdoptedCourseStorageAdapter,
  clearActiveAdoptedCourse,
  clearExplorerMemoryCacheForTest,
  loadActiveAdoptedCourse,
  saveActiveAdoptedCourse,
} from './adoptedOpeningStorage';
import { StockfishMultiPvResult } from './stockfishEngine';

function createMemoryAdapter(): AdoptedCourseStorageAdapter & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function replayMoves(sans: string[]): { fenHistory: string[]; sanHistory: string[]; currentFen: string } {
  const c = new Chess();
  const fenHistory: string[] = [];
  const sanHistory: string[] = [];
  for (const s of sans) {
    const m = c.move(s);
    assert.ok(m, `Illegal move ${s}`);
    sanHistory.push(m.san);
    fenHistory.push(c.fen());
  }
  return { fenHistory, sanHistory, currentFen: c.fen() };
}

function buildPersonalGame(params: {
  gameId: string;
  platform: 'chess.com' | 'lichess';
  userColor: 'white' | 'black';
  userRating: number;
  movesSans: string[];
  result?: 'win' | 'draw' | 'loss';
}): AnalyzedGame {
  const chess = new Chess();
  const moves: AnalyzedMove[] = [];
  for (let i = 0; i < params.movesSans.length; i++) {
    const fenBefore = chess.fen();
    const m = chess.move(params.movesSans[i]);
    assert.ok(m);
    const fenAfter = chess.fen();
    const color = m.color === 'w' ? 'white' : 'black';
    moves.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color,
      isUserMove: color === params.userColor,
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion || ''}`,
      fenBefore,
      fenAfter,
      cpBefore: 20,
      cpAfter: 20,
      mateBefore: null,
      mateAfter: null,
      cpLoss: 5,
      winBefore: 50,
      winAfter: 50,
      winLoss: 0,
      accuracy: 95,
      classification: 'Best',
      evalSource: 'Stockfish WASM',
      clockSeconds: null,
      timeSpentSeconds: null,
      phase: 'opening',
      pieceInvolved: m.piece,
      moveKind: m.captured ? 'capture' : 'quiet',
      isForced: false,
      isTheory: true,
    });
  }

  return {
    gameId: params.gameId,
    platform: params.platform,
    timeClass: 'rapid',
    username: 'TestPlayer',
    userColor: params.userColor,
    opponentName: 'Opp',
    userRating: params.userRating,
    opponentRating: params.userRating,
    result: params.result ?? 'win',
    termination: 'normal',
    speed: 'rapid',
    createdAt: Date.now() - Math.floor(Math.random() * 100000),
    eco: 'B30',
    openingName: 'Sicilian Defense: Rossolimo Variation',
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '',
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    userAccuracy: 88,
    opponentAccuracy: 84,
    userAcpl: 25,
    opponentAcpl: 35,
    openingAccuracy15: 90,
    firstOutOfBookMove: 8,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 0,
    mistakes: 0,
    blunders: 0,
    moves,
  };
}

test('Complete Offline ECO Database contains 3,500+ named lines A00–E99 and resolves exact lines & transpositions 100% offline', () => {
  const db = getOfflineEcoDatabase();
  assert.ok(ECO_DATABASE_COUNT >= 3500, `Expected >= 3500 ECO lines, got ${ECO_DATABASE_COUNT}`);
  assert.equal(db.records.length, ECO_DATABASE_COUNT);

  // Exact lookup: Sicilian Defense: Rossolimo Variation (1. e4 c5 2. Nf3 Nc6 3. Bb5 g6)
  const rossolimo = db.lookupDeepestByMoves(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6']);
  assert.ok(rossolimo);
  assert.match(rossolimo.eco, /^B3[01]$/);
  assert.ok(/rossolimo/i.test(rossolimo.name));

  // Transposition lookup via FEN: 1. c4 e6 2. Nc3 d5 3. d4 Nf6 === 1. d4 d5 2. c4 e6 3. Nc3 Nf6 (D35 QGD Normal Defense)
  const qgdTransposed = replayMoves(['c4', 'e6', 'Nc3', 'd5', 'd4', 'Nf6']);
  const byFen = db.lookupByFen(qgdTransposed.currentFen);
  assert.ok(byFen, 'Expected O(1) FEN transposition match in offline ECO DB');
  assert.equal(byFen.eco, 'D35');
  assert.ok(/queen's gambit declined/i.test(byFen.name));

  // Dynamic bilingual interpreter resolves Rossolimo in both AR & EN offline
  const resolved = resolveOfflineEcoOpeningKnowledge({
    movesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
  });
  assert.ok(resolved);
  assert.ok(resolved.name.ar.includes('روسوليمو'));
  assert.ok(/rossolimo/i.test(resolved.name.en));
  assert.ok(resolved.eco && /^B3[01]$/.test(resolved.eco));

  // ECO continuations available offline for course generator fallback
  const conts = db.getEcoContinuations(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'], 5);
  assert.ok(conts.length >= 3);
});

test('evaluateAdoptVariationEligibility triggers after >= 6 plies in What-If when transposed away from current course', () => {
  // Too short (< 6 plies) -> not eligible
  const shortRun = replayMoves(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5']);
  const resShort = evaluateAdoptVariationEligibility({
    courseId: CLOSED_SICILIAN_COURSE.id,
    courseTitle: CLOSED_SICILIAN_COURSE.title,
    courseEco: CLOSED_SICILIAN_COURSE.eco,
    isWhatIfMode: true,
    ...shortRun,
  });
  assert.equal(resShort.eligible, false);

  // Inside native Closed Sicilian (>= 6 plies) -> not eligible (same opening!)
  const nativeClosed = replayMoves(['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7']);
  const resNative = evaluateAdoptVariationEligibility({
    courseId: CLOSED_SICILIAN_COURSE.id,
    courseTitle: CLOSED_SICILIAN_COURSE.title,
    courseEco: CLOSED_SICILIAN_COURSE.eco,
    isWhatIfMode: true,
    ...nativeClosed,
  });
  assert.equal(resNative.eligible, false);

  // Transposed to Sicilian Rossolimo (>= 6 plies in What-If) -> ELIGIBLE with exact ECO & Arabic name!
  const rossolimoRun = replayMoves(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6']);
  const resEligible = evaluateAdoptVariationEligibility({
    courseId: CLOSED_SICILIAN_COURSE.id,
    courseTitle: CLOSED_SICILIAN_COURSE.title,
    courseEco: CLOSED_SICILIAN_COURSE.eco,
    isWhatIfMode: true,
    ...rossolimoRun,
  });
  assert.equal(resEligible.eligible, true);
  assert.match(resEligible.eco, /^B3[01]$/);
  assert.ok(resEligible.openingNameAr.includes('روسوليمو'));
  assert.ok(/rossolimo/i.test(resEligible.openingNameEn));
});

test('resolveRecommendedLichessBracket maps Chess.com ratings upward (+250) to realistic Lichess brackets (1580 Chess.com -> 1800-2000, not 1400)', () => {
  const chessCom1580Games = Array.from({ length: 8 }, (_, idx) =>
    buildPersonalGame({
      gameId: `cc_${idx}`,
      platform: 'chess.com',
      userColor: 'black',
      userRating: 1580,
      movesSans: ['e4', 'c5'],
    })
  );
  const ccRec = resolveRecommendedLichessBracket(chessCom1580Games);
  assert.equal(ccRec.detectedPlatform, 'chess.com');
  assert.equal(ccRec.detectedRating, 1580);
  assert.equal(ccRec.adjustedLichessRating, 1830);
  assert.equal(ccRec.bracket, '1800-2000');
  assert.notEqual(ccRec.bracket, '1400-1600');

  const chessCom1420Games = Array.from({ length: 6 }, (_, idx) =>
    buildPersonalGame({
      gameId: `cc2_${idx}`,
      platform: 'chess.com',
      userColor: 'white',
      userRating: 1420,
      movesSans: ['e4', 'e5'],
    })
  );
  const ccRec2 = resolveRecommendedLichessBracket(chessCom1420Games);
  assert.equal(ccRec2.bracket, '1600-1800');

  const lichess1580Games = Array.from({ length: 6 }, (_, idx) =>
    buildPersonalGame({
      gameId: `li_${idx}`,
      platform: 'lichess',
      userColor: 'black',
      userRating: 1580,
      movesSans: ['e4', 'c5'],
    })
  );
  const liRec = resolveRecommendedLichessBracket(lichess1580Games);
  assert.equal(liRec.detectedPlatform, 'lichess');
  assert.equal(liRec.chessComOffsetApplied, 0);
  assert.equal(liRec.bracket, '1400-1600');
});

test('classifyOpponentCandidateMove detects common human mistakes/traps (>= 1.3 pawns) vs sound main lines', () => {
  // User is Black; opponent (White) drops from +0.3 to -1.4 (170cp loss >= 130cp) -> Trap/Mistake line!
  const trap = classifyOpponentCandidateMove({
    evalBeforeWhite: { cp: 30 },
    evalAfterWhite: { cp: -140 },
    userColor: 'black',
  });
  assert.equal(trap.isTrapOrMistake, true);
  assert.equal(trap.lineKind, 'trap_punishment');
  assert.equal(trap.opponentCpLoss, 170);

  // Sound White move (+0.3 -> +0.2, 10cp loss) -> Main line!
  const main = classifyOpponentCandidateMove({
    evalBeforeWhite: { cp: 30 },
    evalAfterWhite: { cp: 20 },
    userColor: 'black',
  });
  assert.equal(main.isTrapOrMistake, false);
  assert.equal(main.lineKind, 'main');
});

test('fetchLichessExplorerMoves retries on HTTP 429 and falls back silently to offline mode when network fails', async () => {
  clearExplorerMemoryCacheForTest();
  const testFen = 'r1bqkbnr/pp1ppp1p/2n3p1/1Bp5/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4';

  // 1. Retries on 429 then succeeds
  let calls = 0;
  const retryFetch = (async () => {
    calls++;
    if (calls === 1) {
      return new Response('', { status: 429 });
    }
    return new Response(
      JSON.stringify({
        white: 50,
        draws: 10,
        black: 40,
        moves: [{ uci: 'e1g1', san: 'O-O', white: 30, draws: 5, black: 25 }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as unknown as typeof fetch;

  const resOk = await fetchLichessExplorerMoves({
    fen: testFen,
    bracket: '1800-2000',
    fetchFn: retryFetch,
    rateLimitMs: 0,
    skipPersistentCache: true,
  });
  assert.equal(calls, 2);
  assert.equal(resOk.ok, true);
  assert.equal(resOk.offlineFallback, false);
  assert.equal(resOk.moves[0].san, 'O-O');

  // 2. Network error -> silent offline fallback (never throws!)
  const failingFetch = (async () => {
    throw new Error('Network unreachable');
  }) as unknown as typeof fetch;

  const resOffline = await fetchLichessExplorerMoves({
    fen: testFen,
    bracket: '1800-2000',
    fetchFn: failingFetch,
    rateLimitMs: 0,
    skipPersistentCache: true,
  });
  assert.equal(resOffline.ok, false);
  assert.equal(resOffline.offlineFallback, true);
  assert.deepEqual(resOffline.moves, []);
});

test('Personal Reply Soundness & Messaging strictly distinguishes sound (<=0.4p) vs mistake (>=0.8p) and never exaggerates single-game history', () => {
  const pos = replayMoves(['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O']);
  const fenBeforeBlack = pos.currentFen;

  // 1. Sound reply played 4 out of 6 times (gap = 20cp <= 40cp)
  const soundInsight = evaluatePersonalReplyInsight({
    fenBeforeUser: fenBeforeBlack,
    userColor: 'black',
    positionReachedCount: 6,
    opponentMoveFacedCount: 6,
    opponentMoveSan: 'O-O',
    userMostPlayedUci: 'f8g7',
    userMostPlayedSan: 'Bg7',
    userMostPlayedCount: 4,
    bestEngineUci: 'f8g7',
    bestEngineSan: 'Bg7',
    bestEvalWhite: { cp: 30, pvLineUci: ['f8g7'] },
    userMoveEvalWhite: { cp: 30, pvLineUci: ['f8g7'] },
    ply: 8,
  });
  assert.equal(soundInsight.soundness, 'sound');
  const soundAr = formatPersonalInsightMessage(soundInsight, 'ar');
  assert.ok(soundAr.body.includes('4') && soundAr.body.includes('6'));
  assert.ok(soundAr.body.includes('ردّك المعتاد'));

  // 2. Single occurrence (count === 1): MUST NEVER say "ردك المعتاد" / "your usual reply"!
  const onceInsight = evaluatePersonalReplyInsight({
    fenBeforeUser: fenBeforeBlack,
    userColor: 'black',
    positionReachedCount: 1,
    opponentMoveFacedCount: 1,
    opponentMoveSan: 'O-O',
    userMostPlayedUci: 'f8g7',
    userMostPlayedSan: 'Bg7',
    userMostPlayedCount: 1,
    bestEngineUci: 'g8f6',
    bestEngineSan: 'Nf6',
    bestEvalWhite: { cp: 20, pvLineUci: ['g8f6'] },
    userMoveEvalWhite: { cp: 45, pvLineUci: ['c2c3'] }, // 25cp diff <= 40cp -> sound!
    ply: 8,
  });
  assert.equal(onceInsight.soundness, 'sound');
  assert.equal(onceInsight.hasAlternativeStrongOption, true);
  const onceAr = formatPersonalInsightMessage(onceInsight, 'ar');
  const onceEn = formatPersonalInsightMessage(onceInsight, 'en');
  assert.ok(onceAr.body.includes('مرة واحدة'));
  assert.ok(!onceAr.body.includes('المعتاد'), 'Must never say المعتاد when count === 1');
  assert.ok(onceEn.body.toLowerCase().includes('once before'));
  assert.ok(!onceEn.body.toLowerCase().includes('usual reply'), 'Must never say usual reply when count === 1');

  // 3. Recurring Mistake (>= 0.8 pawns worse, e.g., 120cp worse) -> flags mistake with MoveCoach explanation!
  const mistakeInsight = evaluatePersonalReplyInsight({
    fenBeforeUser: fenBeforeBlack,
    userColor: 'black',
    positionReachedCount: 5,
    opponentMoveFacedCount: 5,
    opponentMoveSan: 'O-O',
    userMostPlayedUci: 'f7f5',
    userMostPlayedSan: 'f5',
    userMostPlayedCount: 3,
    bestEngineUci: 'f8g7',
    bestEngineSan: 'Bg7',
    bestEvalWhite: { cp: 25, pvLineUci: ['f8g7', 'f1e1'] },
    userMoveEvalWhite: { cp: 165, pvLineUci: ['e4f5', 'g6f5'] }, // +1.40 worse for Black!
    ply: 8,
  });
  assert.equal(mistakeInsight.soundness, 'mistake');
  assert.ok(mistakeInsight.mistakeExplanation?.ar.length);
  assert.ok(mistakeInsight.mistakeExplanation?.en.length);
  const mistakeAr = formatPersonalInsightMessage(mistakeInsight, 'ar');
  assert.ok(mistakeAr.body.includes('3') && mistakeAr.body.includes('5'));
  assert.ok(mistakeAr.body.includes('Bg7'));
});

test('generateAdoptedOpeningCourse builds valid 3-4 line offline fallback course with trap detection, personal history, and abort support', async () => {
  clearExplorerMemoryCacheForTest();

  // Deterministic lightweight mock Stockfish evaluator returning valid legal moves
  const mockEval = async (fen: string): Promise<StockfishMultiPvResult> => {
    const c = new Chess(fen);
    const legal = c.moves({ verbose: true });
    if (legal.length === 0) {
      return { bestMoveUci: '', cp: 0, pvLineUci: [], alternativeGoodMovesUci: [] };
    }
    const ucis = legal.map((m) => `${m.from}${m.to}${m.promotion || ''}`);
    // Make `h2h3` or `a2a3` or 3rd candidate look like a common opponent trap/mistake (-180cp for White!)
    const boardHasWhiteH3 = c.get('h3')?.type === 'p' && c.get('h3')?.color === 'w';
    const cp = boardHasWhiteH3 ? -180 : 25;
    return {
      bestMoveUci: ucis[0],
      cp,
      pvLineUci: [ucis[0]],
      secondBestMoveUci: ucis[1],
      secondBestCp: 20,
      alternativeGoodMovesUci: ucis.slice(0, 3),
      reachedDepth: 14,
      isFallback: false,
    };
  };

  // 1. Offline fallback mode (fetch fails) + personal game history
  const personalGames = [
    buildPersonalGame({
      gameId: 'pg1',
      platform: 'chess.com',
      userColor: 'black',
      userRating: 1580,
      movesSans: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O', 'Bg7', 'c3', 'Nf6'],
    }),
  ];

  const offlineFetch = (async () => {
    throw new Error('Offline');
  }) as unknown as typeof fetch;

  const progressTicks: number[] = [];
  const generated = await generateAdoptedOpeningCourse({
    trunkMovesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
    userColor: 'black',
    engineMode: 'fast',
    explorerBracket: '1800-2000',
    openingEco: 'B31',
    openingNameAr: 'الدفاع الصقلي: تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
    canonicalOpeningId: 'sicilian_rossolimo',
    personalGames,
    fetchFn: offlineFetch,
    evaluateFenFn: mockEval,
    rateLimitMs: 0,
    skipPersistentExplorerCache: true,
    onProgress: (p) => progressTicks.push(p.percent),
  });

  assert.equal(generated.usedOfflineFallback, true);
  assert.ok(generated.linesCount >= 3, `Expected >= 3 lines, got ${generated.linesCount}`);
  assert.equal(generated.course.isAdoptedCustom, true);
  assert.equal(generated.course.status, 'in_progress');
  assert.ok(progressTicks.includes(100));

  // Verify compiled course has strictly legal moves and ends on user's color (black)
  const compiled = compileOpeningCourse(generated.course);
  assert.ok(compiled.lines.length >= 3);
  for (const line of compiled.lines) {
    const leaf = line.nodesPath[line.nodesPath.length - 1];
    assert.equal(leaf.color, 'black');
  }

  // 2. Online Lichess Explorer with trap move (4. h3 losing -1.8 pawns -> trap punishment line!)
  const trapExplorerFetch = (async () =>
    new Response(
      JSON.stringify({
        white: 100,
        draws: 20,
        black: 80,
        moves: [
          { uci: 'e1g1', san: 'O-O', white: 40, draws: 10, black: 30 },
          { uci: 'b5c6', san: 'Bxc6', white: 30, draws: 5, black: 25 },
          { uci: 'h2h3', san: 'h3', white: 20, draws: 5, black: 25 },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as unknown as typeof fetch;

  const withTrap = await generateAdoptedOpeningCourse({
    trunkMovesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
    userColor: 'black',
    engineMode: 'fast',
    explorerBracket: '1800-2000',
    openingEco: 'B31',
    openingNameAr: 'الدفاع الصقلي: تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
    personalGames: [],
    fetchFn: trapExplorerFetch,
    evaluateFenFn: mockEval,
    rateLimitMs: 0,
    skipPersistentExplorerCache: true,
  });
  assert.equal(withTrap.usedOfflineFallback, false);
  assert.ok(withTrap.trapLinesCount >= 1, 'Expected trap punishment line for 4. h3');
  const trapCompiled = compileOpeningCourse(withTrap.course);
  assert.ok(trapCompiled.lines.some((l) => l.lineKind === 'trap_punishment'));

  // 3. Cancellation via AbortController immediately aborts generation
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    generateAdoptedOpeningCourse({
      trunkMovesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
      userColor: 'black',
      engineMode: 'fast',
      explorerBracket: '1800-2000',
      openingEco: 'B31',
      openingNameAr: 'روسوليمو',
      openingNameEn: 'Rossolimo',
      personalGames: [],
      signal: ac.signal,
      evaluateFenFn: mockEval,
      rateLimitMs: 0,
      skipPersistentExplorerCache: true,
    }),
    (err: any) => err?.name === 'AbortError'
  );
});

test('Single Active Learning Card policy replaces prior adopted course cleanly while preserving Closed Sicilian progress', async () => {
  const storage = createMemoryAdapter();

  // Mark a Closed Sicilian line as completed first
  markOpeningLineCompleted('closed-sicilian', 'cs_g3_e5_line', storage);

  const mockEval = async (fen: string): Promise<StockfishMultiPvResult> => {
    const c = new Chess(fen);
    const legal = c.moves({ verbose: true });
    const ucis = legal.map((m) => `${m.from}${m.to}${m.promotion || ''}`);
    return {
      bestMoveUci: ucis[0] || '',
      cp: 20,
      pvLineUci: ucis[0] ? [ucis[0]] : [],
      secondBestMoveUci: ucis[1],
      secondBestCp: 15,
      alternativeGoodMovesUci: ucis.slice(0, 3),
    };
  };

  const gen1 = await generateAdoptedOpeningCourse({
    trunkMovesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
    userColor: 'black',
    engineMode: 'fast',
    explorerBracket: '1600-1800',
    openingEco: 'B31',
    openingNameAr: 'تفريعة روسوليمو',
    openingNameEn: 'Rossolimo Variation',
    personalGames: [],
    fetchFn: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    evaluateFenFn: mockEval,
    rateLimitMs: 0,
    skipPersistentExplorerCache: true,
  });

  await saveActiveAdoptedCourse(gen1.course, { storageLike: storage });
  const loaded1 = await loadActiveAdoptedCourse(storage);
  assert.equal(loaded1?.id, gen1.course.id);

  // Mark a line completed on adopted course #1
  const firstLineId = compileOpeningCourse(gen1.course).lines[0].lineId;
  markOpeningLineCompleted(gen1.course.id, firstLineId, storage);

  // Adopt a 2nd variation -> MUST strictly replace #1, clear #1's progress, and KEEP Closed Sicilian progress!
  const gen2 = await generateAdoptedOpeningCourse({
    trunkMovesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
    userColor: 'white',
    engineMode: 'fast',
    explorerBracket: '1600-1800',
    openingEco: 'C50',
    openingNameAr: 'الافتتاح الإيطالي',
    openingNameEn: 'Italian Game',
    personalGames: [],
    fetchFn: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    evaluateFenFn: mockEval,
    rateLimitMs: 0,
    skipPersistentExplorerCache: true,
  });

  await saveActiveAdoptedCourse(gen2.course, { storageLike: storage });
  const loaded2 = await loadActiveAdoptedCourse(storage);
  assert.equal(loaded2?.id, gen2.course.id);
  assert.notEqual(loaded2?.id, gen1.course.id);

  const progAfterReplace = loadOpeningsProgress(storage);
  assert.ok(progAfterReplace.completedLines['cs_g3_e5_line'], 'Built-in Closed Sicilian progress must stay intact');
  assert.equal(progAfterReplace.completedLines[firstLineId], undefined, 'Replaced adopted course progress must be cleared');

  // Removing active adopted card clears slot cleanly
  await clearActiveAdoptedCourse({ storageLike: storage, courseIdToClear: gen2.course.id });
  const loadedAfterClear = await loadActiveAdoptedCourse(storage);
  assert.equal(loadedAfterClear, null);
});

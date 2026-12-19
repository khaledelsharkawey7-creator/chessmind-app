import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  buildMatureSpoilerFreeQuizHint,
  containsForbiddenRoboticPhrase,
  createOpeningLineNarrativeState,
  CURRENT_OPENING_NARRATIVE_VERSION,
  narrateOpeningMove,
  needsNarrativeUpgrade,
  upgradeAdoptedCourseNarrative,
} from './openingCoachNarrative';
import {
  generateAdoptedOpeningCourse,
} from '../services/openingCourseGenerator';
import {
  ACTIVE_ADOPTED_COURSE_KEY,
  AdoptedCourseStorageAdapter,
  clearExplorerMemoryCacheForTest,
  loadActiveAdoptedCourseSync,
  saveActiveAdoptedCourse,
} from '../services/adoptedOpeningStorage';
import {
  compileOpeningCourse,
  computeCourseProgress,
  loadOpeningsProgress,
  markOpeningLineCompleted,
} from './openingsTrainerLogic';
import { StockfishMultiPvResult } from '../services/stockfishEngine';

function createMemoryStorage(): AdoptedCourseStorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function replayNarrativeLine(params: {
  movesSan: readonly string[];
  userColor: 'white' | 'black';
  eco: string;
  openingNameAr: string;
  openingNameEn: string;
  canonicalOpeningId?: string;
}) {
  const chess = new Chess();
  const state = createOpeningLineNarrativeState();
  const history: string[] = [];
  const results: Array<{
    ply: number;
    san: string;
    ar: string;
    en: string;
    conceptTag: string;
  }> = [];

  let prevSan: string | undefined;
  let prevUci: string | undefined;

  for (let i = 0; i < params.movesSan.length; i++) {
    const fenBefore = chess.fen();
    const moved = chess.move(params.movesSan[i]);
    assert.ok(moved, `Expected legal move ${params.movesSan[i]}`);
    const uci = `${moved.from}${moved.to}${moved.promotion || ''}`;
    history.push(moved.san);

    const out = narrateOpeningMove({
      fenBefore,
      uci,
      san: moved.san,
      ply: i + 1,
      moverColor: moved.color === 'w' ? 'white' : 'black',
      userColor: params.userColor,
      openingEco: params.eco,
      openingNameAr: params.openingNameAr,
      openingNameEn: params.openingNameEn,
      canonicalOpeningId: params.canonicalOpeningId,
      sanHistoryUpToHere: history,
      prevMoveSan: prevSan,
      prevMoveUci: prevUci,
      state,
    });

    results.push({
      ply: i + 1,
      san: moved.san,
      ar: out.explanation.ar,
      en: out.explanation.en,
      conceptTag: out.conceptTag,
    });
    prevSan = moved.san;
    prevUci = uci;
  }

  return results;
}

test('Line-level continuity prevents repeating the same sentence or generic concept on consecutive moves', () => {
  // 12-ply Rossolimo Fianchetto line
  const rossolimoLine = replayNarrativeLine({
    movesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O', 'Bg7', 'Re1', 'Nf6', 'c3', 'O-O'],
    userColor: 'black',
    eco: 'B31',
    openingNameAr: 'الدفاع الصقلي — هجوم نجمتدينوف-روسوليمو',
    openingNameEn: 'Sicilian Defense: Nyezhmetdinov-Rossolimo Attack, Fianchetto Variation',
    canonicalOpeningId: 'sicilian_rossolimo',
  });

  assert.equal(rossolimoLine.length, 12);
  const seenAr = new Set<string>();
  const seenEn = new Set<string>();

  for (let i = 0; i < rossolimoLine.length; i++) {
    const cur = rossolimoLine[i];
    assert.ok(cur.ar.length >= 25, `Arabic explanation too short on ply ${cur.ply}: ${cur.ar}`);
    assert.ok(cur.en.length >= 25, `English explanation too short on ply ${cur.ply}: ${cur.en}`);

    // Strictly NO duplicate exact explanations within the same line
    assert.equal(seenAr.has(cur.ar), false, `Duplicate AR sentence on ply ${cur.ply}: ${cur.ar}`);
    assert.equal(seenEn.has(cur.en), false, `Duplicate EN sentence on ply ${cur.ply}: ${cur.en}`);
    seenAr.add(cur.ar);
    seenEn.add(cur.en);

    // Strictly NO consecutive concept-tag repetition
    if (i > 0) {
      assert.notEqual(
        cur.conceptTag,
        rossolimoLine[i - 1].conceptTag,
        `Consecutive conceptTag repeat (${cur.conceptTag}) at plies ${i} and ${i + 1}`
      );
    }

    // Strictly ZERO forbidden robotic phrases
    assert.equal(
      containsForbiddenRoboticPhrase(cur.ar, 'ar'),
      false,
      `Forbidden robotic AR phrase found on ply ${cur.ply}: ${cur.ar}`
    );
    assert.equal(
      containsForbiddenRoboticPhrase(cur.en, 'en'),
      false,
      `Forbidden robotic EN phrase found on ply ${cur.ply}: ${cur.en}`
    );
  }
});

test('Opening-Theme Knowledge Layer provides concrete opening-specific ideas for Rossolimo, Italian, and Caro-Kann/French', () => {
  // 1) Sicilian Rossolimo: Bxc6 trade vs dxc6/bxc6 bishop-pair & structure trade-off + Bg7 on d4
  const rossTrade = replayNarrativeLine({
    movesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'Bxc6', 'dxc6'],
    userColor: 'black',
    eco: 'B31',
    openingNameAr: 'الدفاع الصقلي — تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
  });
  const bb5 = rossTrade[4]; // 3. Bb5
  const bxc6 = rossTrade[6]; // 4. Bxc6
  const dxc6 = rossTrade[7]; // 4... dxc6
  assert.ok(bb5.ar.includes('c6') && bb5.ar.includes('Bxc6'));
  assert.ok(bxc6.ar.includes('زوج الفيلة') && bxc6.ar.includes('بيادق مزدوجة'));
  assert.ok(/bishop pair/i.test(bxc6.en) && /doubled c-pawns/i.test(bxc6.en));
  assert.ok(dxc6.ar.includes('زوج الفيلة') && dxc6.ar.includes('عمود d'));
  assert.ok(/bishop pair/i.test(dxc6.en) && /d-file/i.test(dxc6.en));

  // 2) Italian Game: Bc4 targets f7, a6 gives a7 sanctuary
  const italian = replayNarrativeLine({
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'a6'],
    userColor: 'white',
    eco: 'C50',
    openingNameAr: 'الافتتاح الإيطالي',
    openingNameEn: 'Italian Game: Giuoco Pianissimo',
  });
  assert.ok(italian[4].ar.includes('f7'), `Expected Italian Bc4 to mention f7: ${italian[4].ar}`);
  assert.ok(italian[4].en.includes('f7'));
  assert.ok(italian[9].ar.includes('a7'), `Expected Italian a6 to mention a7 retreat: ${italian[9].ar}`);
  assert.ok(italian[9].en.includes('a7'));

  // 3) French Defense: c5 undermines White's d4 chain base
  const french = replayNarrativeLine({
    movesSan: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5'],
    userColor: 'black',
    eco: 'C02',
    openingNameAr: 'الدفاع الفرنسي — التفريعة المتقدمة',
    openingNameEn: 'French Defense: Advance Variation',
  });
  assert.ok(french[5].ar.includes('d4') && french[5].ar.includes('الفرنسي'));
  assert.ok(/d4/i.test(french[5].en) && /pawn chain|French/i.test(french[5].en));
});

test('Trap & Common Opponent Mistake narration calmly explains human temptation + concrete flaw, with zero robotic exaggerations', () => {
  // Position after 1.e4 c5 2.Nf3 Nc6 3.Bb5 g6 -> opponent plays slow/dubious 4. h3 (instead of O-O / c3)
  const chess = new Chess();
  for (const m of ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6']) chess.move(m);
  const fenBeforeH3 = chess.fen();

  const trapOpp = narrateOpeningMove({
    fenBefore: fenBeforeH3,
    uci: 'h2h3',
    san: 'h3',
    ply: 7,
    moverColor: 'white',
    userColor: 'black',
    openingEco: 'B31',
    openingNameAr: 'الدفاع الصقلي — تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
    sanHistoryUpToHere: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'h3'],
    isTrapOpponentMove: true,
    trapOpponentCpLoss: 170,
    punishReplyUci: 'f8g7',
    punishReplySan: 'Bg7',
  });

  // Must explain human temptation + concrete flaw (tempo / uncastled king / d5), NEVER robotic exaggeration
  assert.ok(trapOpp.explanation.ar.includes('مغرية') || trapOpp.explanation.ar.includes('شائعة'));
  assert.ok(trapOpp.explanation.ar.includes('لكنها'));
  assert.ok(/tempting|common/i.test(trapOpp.explanation.en));
  assert.ok(/\bbut\b/i.test(trapOpp.explanation.en));
  assert.equal(containsForbiddenRoboticPhrase(trapOpp.explanation.ar, 'ar'), false);
  assert.equal(containsForbiddenRoboticPhrase(trapOpp.explanation.en, 'en'), false);

  // Punishment reply explains concrete exploitation
  chess.move('h3');
  const fenAfterH3 = chess.fen();
  const punishReply = narrateOpeningMove({
    fenBefore: fenAfterH3,
    uci: 'f8g7',
    san: 'Bg7',
    ply: 8,
    moverColor: 'black',
    userColor: 'black',
    openingEco: 'B31',
    openingNameAr: 'الدفاع الصقلي — تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
    prevMoveSan: 'h3',
    prevMoveUci: 'h2h3',
    isTrapPunishmentReply: true,
  });
  assert.ok(punishReply.explanation.ar.includes('h3'));
  assert.ok(punishReply.explanation.en.includes('h3'));
  assert.equal(containsForbiddenRoboticPhrase(punishReply.explanation.ar, 'ar'), false);
  assert.equal(containsForbiddenRoboticPhrase(punishReply.explanation.en, 'en'), false);

  // Spoiler-free quiz hint MUST NEVER reveal target square (`g7`) or SAN (`Bg7`)
  const hint = buildMatureSpoilerFreeQuizHint({
    fenBefore: fenAfterH3,
    uci: 'f8g7',
    san: 'Bg7',
    isTrapPunishment: false,
  });
  assert.equal(hint.ar.includes('g7'), false);
  assert.equal(hint.ar.includes('Bg7'), false);
  assert.equal(hint.en.toLowerCase().includes('g7'), false);
  assert.equal(hint.en.includes('Bg7'), false);
});

test('Generated courses contain zero forbidden phrases and saved legacy cards upgrade automatically while preserving 100% of user progress', async () => {
  clearExplorerMemoryCacheForTest();
  const storage = createMemoryStorage();

  const mockEval = async (fen: string): Promise<StockfishMultiPvResult> => {
    const c = new Chess(fen);
    const legal = c.moves({ verbose: true });
    const ucis = legal.map((m) => `${m.from}${m.to}${m.promotion || ''}`);
    const hasWhiteH3 = c.get('h3')?.type === 'p' && c.get('h3')?.color === 'w';
    return {
      bestMoveUci: ucis[0] || '',
      cp: hasWhiteH3 ? -170 : 20,
      pvLineUci: ucis[0] ? [ucis[0]] : [],
      secondBestMoveUci: ucis[1],
      secondBestCp: 15,
      alternativeGoodMovesUci: ucis.slice(0, 3),
    };
  };

  const generated = await generateAdoptedOpeningCourse({
    trunkMovesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
    userColor: 'black',
    engineMode: 'fast',
    explorerBracket: '1800-2000',
    openingEco: 'B31',
    openingNameAr: 'الدفاع الصقلي — تفريعة روسوليمو',
    openingNameEn: 'Sicilian Defense: Rossolimo Variation',
    canonicalOpeningId: 'sicilian_rossolimo',
    personalGames: [],
    fetchFn: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    evaluateFenFn: mockEval,
    rateLimitMs: 0,
    skipPersistentExplorerCache: true,
  });

  assert.equal(
    generated.course.adoptedMeta?.narrativeVersion,
    CURRENT_OPENING_NARRATIVE_VERSION
  );

  // Verify EVERY node in EVERY compiled line has zero forbidden robotic phrases and no consecutive identical sentences
  const compiled = compileOpeningCourse(generated.course);
  assert.ok(compiled.lines.length >= 3);
  for (const line of compiled.lines) {
    for (let i = 0; i < line.nodesPath.length; i++) {
      const node = line.nodesPath[i];
      assert.equal(
        containsForbiddenRoboticPhrase(node.explanation.ar, 'ar'),
        false,
        `Robotic AR phrase in generated line ${line.lineId} ply ${node.ply}: ${node.explanation.ar}`
      );
      assert.equal(
        containsForbiddenRoboticPhrase(node.explanation.en, 'en'),
        false,
        `Robotic EN phrase in generated line ${line.lineId} ply ${node.ply}: ${node.explanation.en}`
      );
      if (i > 0) {
        assert.notEqual(
          node.explanation.ar,
          line.nodesPath[i - 1].explanation.ar,
          `Repeated consecutive AR text in line ${line.lineId} at ply ${node.ply}`
        );
        assert.notEqual(
          node.explanation.en,
          line.nodesPath[i - 1].explanation.en,
          `Repeated consecutive EN text in line ${line.lineId} at ply ${node.ply}`
        );
      }
    }
  }

  // Simulate a LEGACY v1 saved adopted course (old robotic text & no narrativeVersion) with completed progress!
  const legacyCourse = JSON.parse(JSON.stringify(generated.course));
  delete legacyCourse.adoptedMeta.narrativeVersion;
  legacyCourse.roots[0].explanation = {
    ar: 'نقلة قوية تطور الفيل إلى g7 وتمنحك تنسيقاً ممتازاً وسيطرة على الوسط.',
    en: 'Strong move that develops the bishop to g7 with amazing coordination.',
  };

  assert.equal(needsNarrativeUpgrade(legacyCourse), true);

  // Persist legacy course directly into storage + record 1 completed line
  storage.setItem(ACTIVE_ADOPTED_COURSE_KEY, JSON.stringify(legacyCourse));
  const completedLineId = compiled.lines[0].lineId;
  markOpeningLineCompleted(legacyCourse.id, completedLineId, storage);

  const progressBefore = computeCourseProgress(
    compiled.lines,
    loadOpeningsProgress(storage)
  );
  assert.equal(progressBefore.completedCount, 1);

  // 1) Loading auto-upgrades the legacy card transparently WITHOUT wiping progress!
  const autoUpgraded = loadActiveAdoptedCourseSync(storage);
  assert.ok(autoUpgraded);
  assert.equal(
    autoUpgraded.adoptedMeta?.narrativeVersion,
    CURRENT_OPENING_NARRATIVE_VERSION
  );
  assert.equal(
    containsForbiddenRoboticPhrase(autoUpgraded.roots[0].explanation.ar, 'ar'),
    false
  );
  assert.equal(
    containsForbiddenRoboticPhrase(autoUpgraded.roots[0].explanation.en, 'en'),
    false
  );

  // 2) Manual refresh button (`upgradeAdoptedCourseNarrative` + `saveActiveAdoptedCourse({ preserveProgress: true })`)
  const manuallyRefreshed = upgradeAdoptedCourseNarrative(autoUpgraded);
  await saveActiveAdoptedCourse(manuallyRefreshed, {
    storageLike: storage,
    preserveProgress: true,
  });

  const compiledAfter = compileOpeningCourse(manuallyRefreshed);
  const progressAfter = computeCourseProgress(
    compiledAfter.lines,
    loadOpeningsProgress(storage)
  );
  assert.equal(
    progressAfter.completedCount,
    progressBefore.completedCount,
    'Completed line count must stay 100% preserved after narrative refresh'
  );
  assert.equal(
    progressAfter.percentage,
    progressBefore.percentage,
    'Progress percentage must stay 100% preserved after narrative refresh'
  );
});

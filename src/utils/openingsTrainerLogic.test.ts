import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { CLOSED_SICILIAN_COURSE, OPENING_COURSES } from '../data/openings';
import {
  buildWhatIfContinuationEvaluation,
  classifyQuizUserMistake,
  classifyWhatIfEngineEvaluation,
  compileOpeningCourse,
  computeCourseProgress,
  isOpeningLineCompleted,
  loadOpeningsProgress,
  lookupTreeReplyMove,
  markOpeningLineCompleted,
  OPENINGS_PROGRESS_STORAGE_KEY,
  QUIZ_MISTAKE_MESSAGES,
  ResolvedOpeningNode,
  resolveNodeQuizHint,
  StorageLike,
} from './openingsTrainerLogic';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test('compileOpeningCourse validates the entire Closed Sicilian tree with chess.js (6 lines, 3 White branches, 3 Black branching points)', () => {
  assert.ok(OPENING_COURSES.length >= 27);
  assert.ok(OPENING_COURSES.some((c) => c.id === 'closed-sicilian'));
  const compiled = compileOpeningCourse(CLOSED_SICILIAN_COURSE);

  assert.equal(compiled.course.id, 'closed-sicilian');
  assert.equal(compiled.course.userColor, 'black');
  assert.equal(compiled.lines.length, 6);

  // Verify every line has 6–10 full moves (12–20 plies) and ends on a Black move
  for (const line of compiled.lines) {
    assert.ok(
      line.fullMoveCount >= 6 && line.fullMoveCount <= 10,
      `Line ${line.lineId} has ${line.fullMoveCount} full moves (expected 6..10)`
    );
    const lastNode = line.nodesPath[line.nodesPath.length - 1];
    assert.equal(
      lastNode.color,
      'black',
      `Line ${line.lineId} must end on a Black move`
    );
    assert.ok(line.title.ar.length > 0 && line.title.en.length > 0);
    assert.ok(line.summary.ar.length > 0 && line.summary.en.length > 0);
  }

  // Verify the trunk 1. e4 c5 2. Nc3 Nc6 branches into White's 3. g3, 3. f4, and 3. Nf3
  const e4 = compiled.roots[0];
  assert.equal(e4.san, 'e4');
  const c5 = e4.children[0];
  assert.equal(c5.san, 'c5');
  const nc3 = c5.children[0];
  assert.equal(nc3.san, 'Nc3');
  const nc6 = nc3.children[0];
  assert.equal(nc6.san, 'Nc6');

  const whiteMove3Sans = nc6.children.map((c) => c.san).sort();
  assert.deepEqual(whiteMove3Sans, ['Nf3', 'f4', 'g3']);

  // Verify all Black branching points and spoiler-free quiz hints across the whole tree
  let blackBranchPoints = 0;
  function walk(nodes: readonly ResolvedOpeningNode[]) {
    for (const node of nodes) {
      assert.ok(node.explanation.ar.trim().length > 0);
      assert.ok(node.explanation.en.trim().length > 0);

      if (node.color === 'black') {
        const hintAr = resolveNodeQuizHint(node, 'ar');
        const hintEn = resolveNodeQuizHint(node, 'en');
        assert.ok(hintAr.length > 5 && hintEn.length > 5);
        // Spoiler guard: hint must NEVER leak the exact destination square or SAN
        assert.ok(
          !hintAr.includes(node.to) && !hintEn.toLowerCase().includes(node.to),
          `Quiz hint on ${node.id} leaked target square "${node.to}"`
        );
        assert.ok(
          !hintAr.includes(node.san) && !hintEn.includes(node.san),
          `Quiz hint on ${node.id} leaked SAN "${node.san}"`
        );
      }

      if (node.color === 'white' && node.children.length >= 2) {
        blackBranchPoints++;
        for (const option of node.children) {
          assert.ok(
            option.branchChoiceSummary &&
              option.branchChoiceSummary.ar.length > 0 &&
              option.branchChoiceSummary.en.length > 0,
            `Branch option ${option.id} missing bilingual branchChoiceSummary`
          );
        }
      }

      walk(node.children);
    }
  }
  walk(compiled.roots);
  assert.equal(blackBranchPoints, 3);
});

test('localStorage progress helpers persist completed lines, compute percentages, and survive corrupted JSON', () => {
  const storage = createMemoryStorage();
  const compiled = compileOpeningCourse(CLOSED_SICILIAN_COURSE);

  // Empty initial state
  const empty = loadOpeningsProgress(storage);
  assert.deepEqual(computeCourseProgress(compiled.lines, empty), {
    completedCount: 0,
    totalCount: 6,
    percentage: 0,
  });

  // Mark 1 line completed
  const after1 = markOpeningLineCompleted(
    compiled.course.id,
    'closed-sicilian-g3-botvinnik',
    storage
  );
  assert.equal(
    isOpeningLineCompleted(after1, 'closed-sicilian-g3-botvinnik'),
    true
  );
  assert.equal(
    isOpeningLineCompleted(after1, 'closed-sicilian-f4-g6'),
    false
  );
  assert.deepEqual(computeCourseProgress(compiled.lines, after1), {
    completedCount: 1,
    totalCount: 6,
    percentage: 17,
  });

  // Reload from storage and verify persistence
  const reloaded = loadOpeningsProgress(storage);
  assert.equal(
    isOpeningLineCompleted(reloaded, 'closed-sicilian-g3-botvinnik'),
    true
  );

  // Mark all 6 completed -> 100%
  let latest = reloaded;
  for (const line of compiled.lines) {
    latest = markOpeningLineCompleted(compiled.course.id, line.lineId, storage);
  }
  assert.deepEqual(computeCourseProgress(compiled.lines, latest), {
    completedCount: 6,
    totalCount: 6,
    percentage: 100,
  });

  // Corrupted JSON recovers cleanly without throwing
  storage.setItem(OPENINGS_PROGRESS_STORAGE_KEY, '{not-valid-json');
  const recovered = loadOpeningsProgress(storage);
  assert.deepEqual(computeCourseProgress(compiled.lines, recovered), {
    completedCount: 0,
    totalCount: 6,
    percentage: 0,
  });
});

test('Auto What-If recognizes known tree moves and distinguishes playable sidelines vs weak (>1.2 pawn) blunders', () => {
  const compiled = compileOpeningCourse(CLOSED_SICILIAN_COURSE);
  const nc6Node = compiled.roots[0].children[0].children[0].children[0];

  // Case 1: Known move in opening data (3. f4 and 3. Nf3)
  assert.equal(lookupTreeReplyMove(nc6Node.children, 'f2f4')?.san, 'f4');
  assert.equal(lookupTreeReplyMove(nc6Node.children, 'g1f3')?.san, 'Nf3');
  assert.equal(lookupTreeReplyMove(nc6Node.children, 'f1c4'), null);

  // Case 2A: Playable sideline outside tree (e.g., 3. Bc4 with eval +10 cp)
  const chessPlayable = new Chess(nc6Node.fenAfter);
  const bc4Move = chessPlayable.move('Bc4');
  assert.ok(bc4Move);
  const playableVerdict = classifyWhatIfEngineEvaluation({
    fenBefore: nc6Node.fenAfter,
    fenAfter: chessPlayable.fen(),
    moveUci: 'f1c4',
    moveSan: 'Bc4',
    ply: 5,
    moveNumber: 3,
    userColor: 'black',
    language: 'ar',
    beforeEval: {
      bestMoveUci: 'g2g3',
      cp: 25,
      pvLineUci: ['g2g3', 'g7g6'],
      alternativeGoodMovesUci: [],
    },
    afterEval: {
      bestMoveUci: 'e7e6',
      cp: 10,
      pvLineUci: ['e7e6', 'g1f3'],
      alternativeGoodMovesUci: [],
    },
  });
  assert.equal(playableVerdict.verdict, 'playable');
  assert.equal(playableVerdict.bestReplyUci, 'e7e6');
  assert.equal(playableVerdict.bestReplySan, 'e6');
  assert.ok(playableVerdict.explanation.includes('ممكنة'));

  // Case 2B: Weak blunder (> 1.2 pawns loss, e.g. 3. Na4 or 3. Qh5? or 3. Ke2? / hanging piece 3. Nd5??)
  const chessBlunder = new Chess(nc6Node.fenAfter);
  const ke2Move = chessBlunder.move('Ke2');
  assert.ok(ke2Move);
  const weakVerdict = classifyWhatIfEngineEvaluation({
    fenBefore: nc6Node.fenAfter,
    fenAfter: chessBlunder.fen(),
    moveUci: 'e1e2',
    moveSan: 'Ke2',
    ply: 5,
    moveNumber: 3,
    userColor: 'black',
    language: 'ar',
    beforeEval: {
      bestMoveUci: 'g2g3',
      cp: 25,
      pvLineUci: ['g2g3', 'g7g6'],
      alternativeGoodMovesUci: [],
    },
    afterEval: {
      bestMoveUci: 'g7g6',
      cp: -190,
      pvLineUci: ['g7g6', 'g1f3', 'f8g7'],
      alternativeGoodMovesUci: [],
    },
  });
  assert.equal(weakVerdict.verdict, 'weak');
  assert.equal(weakVerdict.bestReplyUci, 'g7g6');
  assert.equal(weakVerdict.bestReplySan, 'g6');
  assert.ok(weakVerdict.explanation.length > 10);
});

test('Quiz Mode mistake classifier distinguishes playable alternatives from weak/wrong moves', async () => {
  const compiled = compileOpeningCourse(CLOSED_SICILIAN_COURSE);
  const grandPrixG6Line = compiled.lineById.get('closed-sicilian-f4-g6')!;
  // Ply index 5 (0-based) is 3... g6 (after 1.e4 c5 2.Nc3 Nc6 3.f4)
  const f4Node = grandPrixG6Line.nodesPath[4];
  const expectedG6 = grandPrixG6Line.nodesPath[5];
  assert.equal(f4Node.san, 'f4');
  assert.equal(expectedG6.san, 'g6');

  // 1. Sibling branch move (3... e6) -> instant playable_not_learned!
  const siblingRes = await classifyQuizUserMistake({
    expectedNode: expectedG6,
    siblingNodes: f4Node.children,
    prefixSanBeforeMove: ['e4', 'c5', 'Nc3', 'Nc6', 'f4'],
    playedUci: 'e7e6',
    playedSan: 'e6',
    userColor: 'black',
    language: 'ar',
    evalFn: async () => {
      throw new Error('Should not invoke engine for sibling tree branch!');
    },
  });
  assert.equal(siblingRes.kind, 'playable_not_learned');
  assert.equal(siblingRes.message, QUIZ_MISTAKE_MESSAGES.ar.playableNotLearned);

  // 2. Sound move outside tree (low Stockfish loss <= 85cp) -> playable_not_learned
  const soundOffTree = await classifyQuizUserMistake({
    expectedNode: expectedG6,
    siblingNodes: f4Node.children,
    prefixSanBeforeMove: ['e4', 'c5', 'Nc3', 'Nc6', 'f4'],
    playedUci: 'a7a6',
    playedSan: 'a6',
    userColor: 'black',
    language: 'ar',
    evalFn: async (fen) => {
      if (fen === expectedG6.fenBefore) return { cpWhite: 20, mateWhite: null };
      return { cpWhite: 60, mateWhite: null }; // only 40cp loss for Black
    },
  });
  assert.equal(soundOffTree.kind, 'playable_not_learned');
  assert.equal(
    soundOffTree.message,
    QUIZ_MISTAKE_MESSAGES.ar.playableNotLearned
  );

  // 3. Blunder move (large loss for Black: +260cp for White) -> wrong_weak
  const blunderRes = await classifyQuizUserMistake({
    expectedNode: expectedG6,
    siblingNodes: f4Node.children,
    prefixSanBeforeMove: ['e4', 'c5', 'Nc3', 'Nc6', 'f4'],
    playedUci: 'g7g5',
    playedSan: 'g5',
    userColor: 'black',
    language: 'ar',
    evalFn: async (fen) => {
      if (fen === expectedG6.fenBefore) return { cpWhite: 20, mateWhite: null };
      return { cpWhite: 260, mateWhite: null }; // 240cp loss for Black!
    },
  });
  assert.equal(blunderRes.kind, 'wrong_weak');
  assert.equal(blunderRes.message, QUIZ_MISTAKE_MESSAGES.ar.wrongWeak);
});

test('Multi-move What-If continuation plays Stockfish reply, suggests next Black move, flags user blunders, and handles terminal checkmate', () => {
  // Exact scenario from user feedback: after 1. e4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6 6. f4 e5 7. fxe5 (off-tree!)
  const chess = new Chess();
  for (const san of [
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
    'f4',
    'e5',
    'fxe5',
  ]) {
    assert.ok(chess.move(san));
  }
  const fenBeforeDxe5 = chess.fen();
  const dxe5 = chess.move('dxe5');
  assert.ok(dxe5);
  const fenAfterDxe5 = chess.fen();

  // 1. Sound Black reply (7... dxe5): Stockfish replies 8. Nf3 and suggests 8... Nge7 with blue arrow
  const soundCont = buildWhatIfContinuationEvaluation({
    fenBeforeUser: fenBeforeDxe5,
    fenAfterUser: fenAfterDxe5,
    userMoveUci: 'd6e5',
    userMoveSan: 'dxe5',
    userPly: 14,
    userColor: 'black',
    language: 'ar',
    knownCpBeforeWhite: -10,
    knownBestUserMoveUci: 'd6e5',
    afterUserEval: {
      bestMoveUci: 'g1f3',
      cp: -15,
      pvLineUci: ['g1f3', 'g8e7'],
      alternativeGoodMovesUci: [],
    },
    afterOppReplyEval: {
      bestMoveUci: 'g8e7',
      cp: -12,
      pvLineUci: ['g8e7', 'e1g1'],
      alternativeGoodMovesUci: [],
    },
  });

  assert.equal(soundCont.isGameOver, false);
  assert.equal(soundCont.userMoveWasMistake, false);
  assert.equal(soundCont.opponentReply?.uci, 'g1f3');
  assert.equal(soundCont.opponentReply?.san, 'Nf3');
  assert.equal(soundCont.suggestedUserMoveUci, 'g8e7');
  assert.equal(soundCont.suggestedUserMoveSan, 'Nge7');
  assert.equal(soundCont.evalText, '-0.1');
  assert.equal(soundCont.evalAfterUserText, '-0.1');
  assert.ok(soundCont.afterUserMoveExplanation.includes('dxe5'));
  assert.ok(!soundCont.afterUserMoveExplanation.includes('Nf3'));
  assert.ok(soundCont.afterOpponentReplyExplanation.includes('Nf3'));
  assert.ok(soundCont.afterOpponentReplyExplanation.includes('Nge7'));
  assert.ok(soundCont.coachExplanation.includes('Nf3'));
  assert.ok(soundCont.coachExplanation.includes('Nge7'));

  // 2. Blunder by Black (drops > 1.1 pawns -> flags userMoveWasMistake & runs local MoveCoach)
  const blunderChess = new Chess(fenBeforeDxe5);
  const badMove = blunderChess.move('f5'); // leaves e5 hanging to exf5/Bxc6!
  assert.ok(badMove);
  const blunderCont = buildWhatIfContinuationEvaluation({
    fenBeforeUser: fenBeforeDxe5,
    fenAfterUser: blunderChess.fen(),
    userMoveUci: 'f7f5',
    userMoveSan: 'f5',
    userPly: 14,
    userColor: 'black',
    language: 'ar',
    knownCpBeforeWhite: -10,
    knownBestUserMoveUci: 'd6e5',
    afterUserEval: {
      bestMoveUci: 'e4f5',
      cp: 240,
      pvLineUci: ['e4f5', 'g6f5'],
      alternativeGoodMovesUci: [],
    },
    afterOppReplyEval: {
      bestMoveUci: 'g6f5',
      cp: 235,
      pvLineUci: ['g6f5'],
      alternativeGoodMovesUci: [],
    },
  });

  assert.equal(blunderCont.userMoveWasMistake, true);
  assert.equal(blunderCont.opponentReply?.san, 'exf5');
  assert.equal(blunderCont.suggestedUserMoveSan, 'gxf5');
  assert.ok(blunderCont.coachExplanation.length > 20);

  // 3. Terminal checkmate position after Black's move (Fool's Mate: 1. f3 e5 2. g4 Qh4#)
  const mateChess = new Chess();
  mateChess.move('f3');
  mateChess.move('e5');
  mateChess.move('g4');
  const fenBeforeMate = mateChess.fen();
  mateChess.move('Qh4#');
  const mateCont = buildWhatIfContinuationEvaluation({
    fenBeforeUser: fenBeforeMate,
    fenAfterUser: mateChess.fen(),
    userMoveUci: 'd8h4',
    userMoveSan: 'Qh4#',
    userPly: 4,
    userColor: 'black',
    language: 'ar',
    afterUserEval: {
      bestMoveUci: '',
      cp: -10000,
      mate: -1,
      pvLineUci: [],
      alternativeGoodMovesUci: [],
    },
  });
  assert.equal(mateCont.isGameOver, true);
  assert.equal(mateCont.opponentReply, null);
  assert.equal(mateCont.evalText, '-#1');
});

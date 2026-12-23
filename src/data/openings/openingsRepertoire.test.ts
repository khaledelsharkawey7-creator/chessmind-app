import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  CLOSED_SICILIAN_COURSE,
  computeFamilyProgress,
  getFamiliesForFirstMoveGroup,
  getFamiliesForSide,
  getFamiliesForSideAndGroup,
  getOpeningCourseById,
  getOpeningFamilyById,
  getOpeningFamilyForCourseId,
  OPENING_COURSES,
  OPENING_FAMILIES,
  OPENING_FIRST_MOVE_GROUPS,
} from './index';
import {
  compileOpeningCourse,
  loadOpeningsProgress,
  markOpeningLineCompleted,
  OPENINGS_PROGRESS_STORAGE_KEY,
  ResolvedOpeningNode,
  resolveNodeQuizHint,
  StorageLike,
} from '../../utils/openingsTrainerLogic';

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

const PLACEHOLDER_RE = /\b(todo|tbd|placeholder|lorem ipsum|stub)\b/i;

test('Hierarchy catalog covers Color-First White/Black x e4/d4/flank with 22 families and 52 unique variations', () => {
  assert.deepEqual(
    OPENING_FIRST_MOVE_GROUPS.map((g) => g.id),
    ['e4', 'd4', 'flank']
  );
  assert.equal(OPENING_FAMILIES.length, 22);
  assert.equal(OPENING_COURSES.length, 52);

  // Verify bilingual copy for both White and Black on every group
  for (const group of OPENING_FIRST_MOVE_GROUPS) {
    for (const side of ['white', 'black'] as const) {
      const copy = group[side];
      assert.ok(copy.moveLabel.ar.trim().length > 0 && copy.moveLabel.en.trim().length > 0);
      assert.ok(copy.title.ar.trim().length > 0 && copy.title.en.trim().length > 0);
      assert.ok(copy.description.ar.trim().length > 0 && copy.description.en.trim().length > 0);
    }
  }

  // Unique course IDs
  const courseIds = new Set<string>();
  for (const course of OPENING_COURSES) {
    assert.ok(
      !courseIds.has(course.id),
      `Duplicate course.id detected: "${course.id}"`
    );
    courseIds.add(course.id);
    assert.equal(getOpeningCourseById(course.id)?.id, course.id);
  }

  // Every family maps to valid courses, matches primaryColor === userColor, and every course maps to exactly 1 family
  const seenInFamilies = new Set<string>();
  for (const family of OPENING_FAMILIES) {
    assert.ok(family.title.ar.trim().length > 0 && family.title.en.trim().length > 0);
    assert.ok(family.coreIdea.ar.trim().length > 0 && family.coreIdea.en.trim().length > 0);
    assert.ok(family.ecoRange.trim().length > 0);
    assert.ok(family.startingMoves.trim().length > 0);
    assert.ok(family.variationIds.length >= 2);

    for (const vid of family.variationIds) {
      assert.ok(
        courseIds.has(vid),
        `Family "${family.id}" references missing variation "${vid}"`
      );
      assert.ok(
        !seenInFamilies.has(vid),
        `Variation "${vid}" appears in multiple families`
      );
      seenInFamilies.add(vid);
      assert.equal(getOpeningFamilyForCourseId(vid)?.id, family.id);
      const course = getOpeningCourseById(vid)!;
      assert.equal(
        course.userColor,
        family.primaryColor,
        `Course "${vid}" userColor "${course.userColor}" does not match family "${family.id}" primaryColor "${family.primaryColor}"`
      );
    }
  }

  assert.equal(seenInFamilies.size, OPENING_COURSES.length);

  // None of the 6 Side x Group tabs may be empty — assert exact family/course counts
  const expectedBuckets = [
    { side: 'white' as const, group: 'e4' as const, families: 5, courses: 10 },
    { side: 'white' as const, group: 'd4' as const, families: 3, courses: 6 },
    { side: 'white' as const, group: 'flank' as const, families: 2, courses: 5 },
    { side: 'black' as const, group: 'e4' as const, families: 6, courses: 17 },
    { side: 'black' as const, group: 'd4' as const, families: 5, courses: 12 },
    { side: 'black' as const, group: 'flank' as const, families: 1, courses: 2 },
  ];

  for (const bucket of expectedBuckets) {
    const fams = getFamiliesForSideAndGroup(bucket.side, bucket.group);
    const totalCourses = fams.reduce((n, f) => n + f.variationIds.length, 0);
    assert.ok(fams.length > 0, `Bucket ${bucket.side} x ${bucket.group} must not be empty`);
    assert.equal(fams.length, bucket.families, `Bucket ${bucket.side} x ${bucket.group} families mismatch`);
    assert.equal(totalCourses, bucket.courses, `Bucket ${bucket.side} x ${bucket.group} courses mismatch`);
  }

  assert.equal(getFamiliesForSide('white').length, 10);
  assert.equal(getFamiliesForSide('black').length, 12);
  assert.equal(getFamiliesForFirstMoveGroup('e4').length, 11);
  assert.equal(getFamiliesForFirstMoveGroup('d4').length, 8);
  assert.equal(getFamiliesForFirstMoveGroup('flank').length, 3);
});

test('100% move legality, FEN replay, unique IDs, bilingual quality, spoiler-free hints, and branch summaries across ALL 52 courses', () => {
  const globalLineIds = new Set<string>();
  let totalLinesReplayed = 0;
  let totalPliesReplayed = 0;

  for (const course of OPENING_COURSES) {
    // Course-level bilingual checks
    assert.ok(course.title.ar.trim().length > 0 && course.title.en.trim().length > 0);
    assert.ok(course.subtitle.ar.trim().length > 0 && course.subtitle.en.trim().length > 0);
    assert.ok(
      course.coachWelcome.greeting.ar.trim().length > 0 &&
        course.coachWelcome.greeting.en.trim().length > 0
    );
    assert.ok(
      course.coachWelcome.coreIdea.ar.trim().length > 0 &&
        course.coachWelcome.coreIdea.en.trim().length > 0
    );
    assert.ok(!PLACEHOLDER_RE.test(course.title.en));
    assert.ok(!PLACEHOLDER_RE.test(course.coachWelcome.coreIdea.en));

    const compiled = compileOpeningCourse(course);
    assert.ok(
      compiled.lines.length >= 3,
      `Course "${course.id}" must have at least 3 lines (got ${compiled.lines.length})`
    );

    // 1. Replay every single line from the starting position independently with chess.js
    for (const line of compiled.lines) {
      assert.ok(
        !globalLineIds.has(line.lineId),
        `Duplicate global lineId "${line.lineId}" in course "${course.id}"`
      );
      globalLineIds.add(line.lineId);

      assert.ok(
        line.fullMoveCount >= 6 && line.fullMoveCount <= 12,
        `Line "${line.lineId}" in "${course.id}" has ${line.fullMoveCount} full moves (expected 6..12)`
      );
      assert.ok(line.title.ar.trim().length > 0 && line.title.en.trim().length > 0);
      assert.ok(line.summary.ar.trim().length > 0 && line.summary.en.trim().length > 0);
      assert.ok(
        line.whiteSystemLabel.ar.trim().length > 0 &&
          line.whiteSystemLabel.en.trim().length > 0
      );
      assert.ok(!PLACEHOLDER_RE.test(line.summary.en));

      const lastNode = line.nodesPath[line.nodesPath.length - 1];
      assert.equal(
        lastNode.color,
        course.userColor,
        `Line "${line.lineId}" (${course.id}) must end on userColor "${course.userColor}" so quizzes complete cleanly`
      );

      const chess = new Chess();
      for (const node of line.nodesPath) {
        assert.equal(
          chess.fen(),
          node.fenBefore,
          `fenBefore mismatch in "${line.lineId}" at node "${node.id}"`
        );
        const moved = chess.move(node.san);
        assert.ok(
          moved,
          `Illegal SAN "${node.san}" in "${course.id}" / "${line.lineId}" at ply ${node.ply}`
        );
        const expectedUci = `${moved.from}${moved.to}${moved.promotion ?? ''}`.toLowerCase();
        assert.equal(
          expectedUci,
          node.uci,
          `UCI mismatch in "${line.lineId}" at node "${node.id}"`
        );
        assert.equal(
          moved.san,
          node.san,
          `SAN mismatch in "${line.lineId}" at node "${node.id}"`
        );
        assert.equal(
          chess.fen(),
          node.fenAfter,
          `fenAfter mismatch in "${line.lineId}" at node "${node.id}"`
        );
        totalPliesReplayed += 1;
      }
      totalLinesReplayed += 1;
    }

    // 2. Walk every node checking unique node IDs, bilingual explanations, spoiler-free hints, and branch summaries
    const seenNodeIds = new Set<string>();
    const oppColor = course.userColor === 'black' ? 'white' : 'black';

    if (course.userColor === 'white' && compiled.roots.length >= 2) {
      for (const option of compiled.roots) {
        assert.ok(
          option.branchChoiceSummary &&
            option.branchChoiceSummary.ar.trim().length > 0 &&
            option.branchChoiceSummary.en.trim().length > 0,
          `Root option "${option.id}" (${course.id}) missing bilingual branchChoiceSummary`
        );
      }
    }

    function walk(nodes: readonly ResolvedOpeningNode[]) {
      for (const node of nodes) {
        assert.ok(
          !seenNodeIds.has(node.id),
          `Duplicate node.id "${node.id}" in course "${course.id}"`
        );
        seenNodeIds.add(node.id);

        assert.ok(
          node.explanation.ar.trim().length > 5 &&
            node.explanation.en.trim().length > 5,
          `Missing/short explanation on node "${node.id}" (${course.id})`
        );
        assert.ok(!PLACEHOLDER_RE.test(node.explanation.en));

        if (node.color === course.userColor) {
          const hintAr = resolveNodeQuizHint(node, 'ar');
          const hintEn = resolveNodeQuizHint(node, 'en');
          assert.ok(hintAr.length > 5 && hintEn.length > 5);
          assert.ok(
            !hintAr.includes(node.to) && !hintEn.toLowerCase().includes(node.to),
            `Quiz hint on "${node.id}" (${course.id}) leaked target square "${node.to}": AR="${hintAr}" EN="${hintEn}"`
          );
          assert.ok(
            !hintAr.includes(node.san) && !hintEn.includes(node.san),
            `Quiz hint on "${node.id}" (${course.id}) leaked SAN "${node.san}": AR="${hintAr}" EN="${hintEn}"`
          );
        }

        if (node.color === oppColor && node.children.length >= 2) {
          for (const option of node.children) {
            assert.ok(
              option.branchChoiceSummary &&
                option.branchChoiceSummary.ar.trim().length > 0 &&
                option.branchChoiceSummary.en.trim().length > 0,
              `Branch option "${option.id}" (${course.id}) missing bilingual branchChoiceSummary`
            );
          }
        }

        walk(node.children);
      }
    }
    walk(compiled.roots);
  }

  assert.ok(totalLinesReplayed >= 150, `Expected >= 150 lines, got ${totalLinesReplayed}`);
  assert.ok(totalPliesReplayed >= 2000, `Expected >= 2000 plies, got ${totalPliesReplayed}`);
});

test('Closed Sicilian ID, line IDs, position in Sicilian family, and saved progress remain 100% intact', () => {
  assert.equal(CLOSED_SICILIAN_COURSE.id, 'closed-sicilian');
  const sicilianFamily = getOpeningFamilyById('sicilian-defense');
  assert.ok(sicilianFamily);
  assert.equal(sicilianFamily.variationIds[0], 'closed-sicilian');
  assert.equal(sicilianFamily.variationIds.length, 4);

  const compiledClosed = compileOpeningCourse(CLOSED_SICILIAN_COURSE);
  assert.deepEqual(
    compiledClosed.lines.map((l) => l.lineId).sort(),
    [
      'closed-sicilian-f4-e6-d5',
      'closed-sicilian-f4-g6',
      'closed-sicilian-g3-botvinnik',
      'closed-sicilian-g3-smyslov',
      'closed-sicilian-nf3-e6',
      'closed-sicilian-nf3-g6',
    ]
  );

  // Saved progress persists under OPENINGS_PROGRESS_STORAGE_KEY and rolls up into family progress
  const storage = createMemoryStorage();
  markOpeningLineCompleted(
    'closed-sicilian',
    'closed-sicilian-g3-botvinnik',
    storage
  );
  assert.ok(storage.store.has(OPENINGS_PROGRESS_STORAGE_KEY));

  const reloaded = loadOpeningsProgress(storage);
  const compiledSicilianVars = sicilianFamily.variationIds.map((vid) =>
    compileOpeningCourse(getOpeningCourseById(vid)!)
  );
  const famStats = computeFamilyProgress(compiledSicilianVars, reloaded);
  assert.equal(famStats.variationCount, 4);
  assert.equal(famStats.completedCount, 1);
  assert.ok(famStats.totalCount >= 18);
  assert.equal(famStats.percentage, Math.round((1 / famStats.totalCount) * 100));
});

import { CoachDetectorId, CoachInsight } from './types';
import { clampScore } from './helpers';

// ============================================================================
// Cross-Detector Overlap Deduplication & Causal Fusion
// ============================================================================

const FUSIBLE_DETECTORS = new Set<CoachDetectorId>([
  'blindspot',
  'tactical_theme',
  'clock_decision',
  'phase',
]);

const DETECTOR_SPECIFICITY_RANK: Record<CoachDetectorId, number> = {
  coach_memory: 7,
  blindspot: 6,
  opening: 5,
  conversion: 5,
  tilt: 5,
  tactical_theme: 4,
  clock_decision: 3,
  phase: 2,
  positive: 1,
};

function buildFusionClause(absorbed: CoachInsight): { ar: string; en: string } | null {
  if (absorbed.detectorId === 'phase') {
    return {
      ar: `وتتركز هذه المواقف في مرحلة ${absorbed.categoryBadgeAr}`,
      en: `concentrated in the ${absorbed.categoryBadgeEn}`,
    };
  }
  if (absorbed.patternKey === 'time:rush') {
    return {
      ar: 'ويرتبط أغلبها بالتسرع في النقل رغم وفرة الوقت',
      en: 'largely driven by rushing with plenty of clock remaining',
    };
  }
  if (absorbed.patternKey === 'time:calculation') {
    return {
      ar: 'وتحدث رغم قضاء وقت طويل في الحساب',
      en: 'occurring even after long calculation',
    };
  }
  if (absorbed.detectorId === 'tactical_theme') {
    return {
      ar: `وتتمحور تكتيكياً حول «${absorbed.categoryBadgeAr}»`,
      en: `tactically centered on ${absorbed.categoryBadgeEn}`,
    };
  }
  return null;
}

/**
 * Merges redundant error-bucket insights (`blindspot`, `tactical_theme`, `clock_decision`, `phase`)
 * ONLY when >= 3 exact move occurrences overlap at >= 75% Jaccard (or >= 85% containment),
 * fusing the secondary insight's causal angle into the more specific card instead of repeating 3 cards.
 */
export function deduplicateOverlappingWeaknesses(
  candidates: readonly CoachInsight[]
): CoachInsight[] {
  if (candidates.length <= 1) return [...candidates];

  const ordered = [...candidates].sort((a, b) => {
    const specDiff =
      (DETECTOR_SPECIFICITY_RANK[b.detectorId] ?? 0) -
      (DETECTOR_SPECIFICITY_RANK[a.detectorId] ?? 0);
    if (specDiff !== 0) return specDiff;
    if (b.severityScore !== a.severityScore) return b.severityScore - a.severityScore;
    return a.patternKey.localeCompare(b.patternKey);
  });

  const kept: CoachInsight[] = [];

  for (const cand of ordered) {
    if (
      !FUSIBLE_DETECTORS.has(cand.detectorId) ||
      !cand.evidenceMoveKeys ||
      cand.evidenceMoveKeys.length < 3
    ) {
      kept.push({ ...cand });
      continue;
    }

    const candSet = new Set(cand.evidenceMoveKeys);
    let mergedIntoExisting = false;

    for (let i = 0; i < kept.length; i++) {
      const target = kept[i];
      if (
        !FUSIBLE_DETECTORS.has(target.detectorId) ||
        !target.evidenceMoveKeys ||
        target.evidenceMoveKeys.length < 3
      ) {
        continue;
      }
      const targetSet = new Set(target.evidenceMoveKeys);
      let inter = 0;
      for (const mk of candSet) {
        if (targetSet.has(mk)) inter += 1;
      }
      if (inter < 3) continue;
      const union = targetSet.size + candSet.size - inter;
      const jaccard = union > 0 ? inter / union : 0;
      const containment = inter / Math.min(targetSet.size, candSet.size);

      if (jaccard >= 0.75 || containment >= 0.85) {
        const clause = buildFusionClause(cand);
        let nextMsgAr = target.messageAr;
        let nextMsgEn = target.messageEn;
        if (clause && !nextMsgAr.includes(cand.categoryBadgeAr)) {
          nextMsgAr = `${nextMsgAr.replace(/\.$/, '')} — ${clause.ar}.`;
        }
        if (
          clause &&
          !nextMsgEn.toLowerCase().includes(cand.categoryBadgeEn.toLowerCase())
        ) {
          nextMsgEn = `${nextMsgEn.replace(/\.$/, '')} — ${clause.en}.`;
        }
        const mergedScore = clampScore(
          Math.max(target.severityScore, cand.severityScore) + 2,
          target.severityScore,
          98
        );
        const mergedKeysSet = new Set<string>(target.mergedPatternKeys ?? []);
        mergedKeysSet.add(cand.patternKey);
        if (Array.isArray(cand.mergedPatternKeys)) {
          for (const mk of cand.mergedPatternKeys) {
            if (mk && mk !== target.patternKey) mergedKeysSet.add(mk);
          }
        }
        mergedKeysSet.delete(target.patternKey);
        kept[i] = {
          ...target,
          mergedPatternKeys: Array.from(mergedKeysSet),
          severityScore: mergedScore,
          severity: mergedScore >= 70 ? 'high' : target.severity,
          messageAr: nextMsgAr,
          messageEn: nextMsgEn,
          spotlight: target.spotlight ?? cand.spotlight,
        };
        mergedIntoExisting = true;
        break;
      }
    }

    if (!mergedIntoExisting) {
      kept.push({ ...cand });
    }
  }

  return kept;
}

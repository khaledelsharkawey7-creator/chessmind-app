import {
  COACH_INSIGHTS_COOLDOWN_STORAGE_KEY,
  COACH_INSIGHTS_HIDDEN_STORAGE_KEY,
  COACH_INSIGHTS_SNOOZE_STORAGE_KEY,
  CoachInsight,
  CoachInsightCooldownStore,
  CoachInsightMemoryEntry,
  CoachInsightSnoozeEntry,
  CoachInsightSnoozeStore,
  CoachStorageLike,
  LEGACY_READINESS_DISMISS_STORAGE_KEY,
  SNOOZE_RATED_GAMES_DURATION,
} from './types';

// ============================================================================
// Persistent Manual Show / Hide & Snooze Preferences (`localStorage`)
// ============================================================================

export function loadCoachInsightCooldownStore(
  storage?: CoachStorageLike | null
): CoachInsightCooldownStore {
  const empty: CoachInsightCooldownStore = { version: 1, entries: {} };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(COACH_INSIGHTS_COOLDOWN_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.entries ||
      typeof parsed.entries !== 'object'
    ) {
      return empty;
    }
    return {
      version: 1,
      entries: parsed.entries as Record<string, CoachInsightMemoryEntry>,
    };
  } catch {
    return empty;
  }
}

export function loadCoachInsightSnoozeStore(
  storage?: CoachStorageLike | null
): CoachInsightSnoozeStore {
  const empty: CoachInsightSnoozeStore = { version: 1, entries: {} };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(COACH_INSIGHTS_SNOOZE_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.entries ||
      typeof parsed.entries !== 'object'
    ) {
      return empty;
    }
    return {
      version: 1,
      entries: parsed.entries as Record<string, CoachInsightSnoozeEntry>,
    };
  } catch {
    return empty;
  }
}

export function saveCoachInsightSnoozeStore(
  storage: CoachStorageLike | null | undefined,
  store: CoachInsightSnoozeStore
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_SNOOZE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function isPatternSnoozed(
  store: CoachInsightSnoozeStore | null | undefined,
  patternKey: string,
  currentRatedCount: number
): boolean {
  const entry = store?.entries?.[patternKey];
  if (!entry || typeof entry.resumeAfterRatedCount !== 'number') return false;
  return currentRatedCount < entry.resumeAfterRatedCount;
}

export function getSnoozeRemainingGames(
  store: CoachInsightSnoozeStore | null | undefined,
  patternKey: string,
  currentRatedCount: number
): number {
  const entry = store?.entries?.[patternKey];
  if (!entry || typeof entry.resumeAfterRatedCount !== 'number') return 0;
  return Math.max(0, entry.resumeAfterRatedCount - currentRatedCount);
}

export function getInsightAllPatternKeys(
  insight: Pick<CoachInsight, 'patternKey' | 'mergedPatternKeys'>
): string[] {
  const keys = new Set<string>([insight.patternKey]);
  if (Array.isArray(insight.mergedPatternKeys)) {
    for (const key of insight.mergedPatternKeys) {
      if (typeof key === 'string' && key.trim().length > 0) {
        keys.add(key);
      }
    }
  }
  return Array.from(keys);
}

export function snoozeCoachInsightPattern(
  storage: CoachStorageLike | null | undefined,
  patternKey: string,
  currentRatedCount: number,
  nowMs: number = Date.now(),
  durationGames: number = SNOOZE_RATED_GAMES_DURATION,
  extraPatternKeys?: readonly string[]
): CoachInsightSnoozeStore {
  const existing = loadCoachInsightSnoozeStore(storage);
  const nextEntries: Record<string, CoachInsightSnoozeEntry> = {};

  for (const [key, entry] of Object.entries(existing.entries)) {
    if (
      entry &&
      typeof entry.resumeAfterRatedCount === 'number' &&
      currentRatedCount < entry.resumeAfterRatedCount
    ) {
      nextEntries[key] = entry;
    }
  }

  const safeDuration = Math.max(1, Math.trunc(durationGames));
  const allKeys = new Set<string>([patternKey]);
  if (Array.isArray(extraPatternKeys)) {
    for (const k of extraPatternKeys) {
      if (typeof k === 'string' && k.trim().length > 0) {
        allKeys.add(k);
      }
    }
  }

  for (const key of allKeys) {
    nextEntries[key] = {
      patternKey: key,
      snoozedAtMs: nowMs,
      snoozedAtRatedCount: currentRatedCount,
      resumeAfterRatedCount: currentRatedCount + safeDuration,
    };
  }

  const nextStore: CoachInsightSnoozeStore = {
    version: 1,
    entries: nextEntries,
  };
  saveCoachInsightSnoozeStore(storage, nextStore);
  return nextStore;
}

/**
 * Snoozes an insight along with any secondary overlapping patterns fused into it
 * (`mergedPatternKeys`) so absorbed patterns do not immediately resurface standalone.
 */
export function snoozeCoachInsight(
  storage: CoachStorageLike | null | undefined,
  insight: Pick<CoachInsight, 'patternKey' | 'mergedPatternKeys'>,
  currentRatedCount: number,
  nowMs: number = Date.now(),
  durationGames: number = SNOOZE_RATED_GAMES_DURATION
): CoachInsightSnoozeStore {
  return snoozeCoachInsightPattern(
    storage,
    insight.patternKey,
    currentRatedCount,
    nowMs,
    durationGames,
    insight.mergedPatternKeys
  );
}

export function clearSnoozedCoachInsights(
  storage?: CoachStorageLike | null
): CoachInsightSnoozeStore {
  const empty: CoachInsightSnoozeStore = { version: 1, entries: {} };
  saveCoachInsightSnoozeStore(storage, empty);
  return empty;
}

/**
 * Detects whether the user explicitly dismissed the insights card in an earlier
 * version (stored under legacy `chessmind_coach_insights_cooldown_v1` `dismissedAtMs`
 * or `chessmind_daily_readiness_dismissed_date`). Automatic read/action entries
 * (`showCount` / `acknowledgedAtMs`) do NOT count as hidden.
 */
export function hasLegacyDismissedInsights(
  storage?: CoachStorageLike | null
): boolean {
  if (!storage) return false;
  try {
    const legacyStore = loadCoachInsightCooldownStore(storage);
    const entries = Object.values(legacyStore.entries);
    if (entries.some((entry) => entry && typeof entry.dismissedAtMs === 'number')) {
      return true;
    }
    const legacyDate = storage.getItem(LEGACY_READINESS_DISMISS_STORAGE_KEY);
    if (typeof legacyDate === 'string' && legacyDate.trim().length > 0) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Loads the user's persisted manual Show/Hide state for the Overview insights card.
 * Falls back to legacy dismissed keys on first load after upgrade so previously
 * dismissed cards render the compact "Show Insights" bar instead of disappearing.
 */
export function loadCoachInsightsHidden(
  storage?: CoachStorageLike | null
): boolean {
  if (!storage) return false;
  try {
    const explicit = storage.getItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY);
    if (explicit === 'true' || explicit === '1') return true;
    if (explicit === 'false' || explicit === '0') return false;
  } catch {
    return false;
  }
  return hasLegacyDismissedInsights(storage);
}

/**
 * Persists the user's manual Show/Hide toggle in `localStorage`.
 */
export function saveCoachInsightsHidden(
  storage: CoachStorageLike | null | undefined,
  hidden: boolean
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_HIDDEN_STORAGE_KEY, hidden ? 'true' : 'false');
  } catch {
    // ignore storage quota errors
  }
}


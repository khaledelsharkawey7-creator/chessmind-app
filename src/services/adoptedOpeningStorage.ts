import { OpeningCourse } from '../data/openings/types';
import { getMetaValue, saveMetaValue } from './db';
import {
  clearOpeningCourseProgress,
  compileOpeningCourse,
  StorageLike,
} from '../utils/openingsTrainerLogic';
import {
  needsNarrativeUpgrade,
  upgradeAdoptedCourseNarrative,
} from '../utils/openingCoachNarrative';

export const ACTIVE_ADOPTED_COURSE_KEY = 'chessmind_active_adopted_opening_v1';
export const LICHESS_EXPLORER_CACHE_KEY = 'chessmind_lichess_explorer_cache_v1';

export interface AdoptedCourseStorageAdapter extends StorageLike {
  removeItem?: (key: string) => void;
}

export interface CachedExplorerMove {
  uci: string;
  san: string;
  white: number;
  draws: number;
  black: number;
  total: number;
  averageRating?: number;
}

export interface CachedExplorerEntry {
  moves: CachedExplorerMove[];
  totalGames: number;
  cachedAt: number;
}

const MAX_EXPLORER_CACHE_ENTRIES = 350;
const EXPLORER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getBrowserLocalStorage(): AdoptedCourseStorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // restricted storage
  }
  return null;
}

function isValidAdoptedCourse(raw: unknown): raw is OpeningCourse {
  if (!raw || typeof raw !== 'object') return false;
  const c = raw as Partial<OpeningCourse>;
  if (
    typeof c.id !== 'string' ||
    !c.id.trim() ||
    typeof c.eco !== 'string' ||
    (c.userColor !== 'white' && c.userColor !== 'black') ||
    !c.title ||
    typeof c.title.ar !== 'string' ||
    typeof c.title.en !== 'string' ||
    !Array.isArray(c.roots) ||
    c.roots.length === 0
  ) {
    return false;
  }
  try {
    const compiled = compileOpeningCourse(c as OpeningCourse);
    return compiled.lines.length > 0;
  } catch {
    return false;
  }
}

/**
 * Synchronous load from localStorage mirror (instant initial render before IndexedDB resolves).
 */
export function loadActiveAdoptedCourseSync(
  storageLike?: AdoptedCourseStorageAdapter | null
): OpeningCourse | null {
  const storage =
    storageLike !== undefined ? storageLike : getBrowserLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ACTIVE_ADOPTED_COURSE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidAdoptedCourse(parsed)) return null;
    if (needsNarrativeUpgrade(parsed)) {
      const upgraded = upgradeAdoptedCourseNarrative(parsed);
      try {
        const serialized = JSON.stringify(upgraded);
        if (serialized.length < 1_500_000) {
          storage.setItem(ACTIVE_ADOPTED_COURSE_KEY, serialized);
        }
      } catch {
        // ignore mirror write failure
      }
      return upgraded;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Loads the single active "In Progress" adopted opening course.
 * Prefers IndexedDB (no 5MB quota pressure), falling back to localStorage mirror.
 * Automatically upgrades legacy saved cards to the latest Opening Coach Narrative Engine
 * while preserving 100% of completed-line progress.
 */
export async function loadActiveAdoptedCourse(
  storageLike?: AdoptedCourseStorageAdapter | null
): Promise<OpeningCourse | null> {
  if (storageLike === undefined && typeof indexedDB !== 'undefined') {
    try {
      const fromDb = await getMetaValue<OpeningCourse | null>(
        ACTIVE_ADOPTED_COURSE_KEY,
        null
      );
      if (isValidAdoptedCourse(fromDb)) {
        if (needsNarrativeUpgrade(fromDb)) {
          const upgraded = upgradeAdoptedCourseNarrative(fromDb);
          await saveActiveAdoptedCourse(upgraded, { preserveProgress: true });
          return upgraded;
        }
        return fromDb;
      }
    } catch {
      // fall through to localStorage
    }
  }
  return loadActiveAdoptedCourseSync(storageLike);
}

/**
 * Enforces the Single Active Learning Card policy:
 * Replaces any existing adopted course with `course`, cleans up stale quiz progress
 * for the replaced adopted course (never touching built-in courses like Closed Sicilian),
 * and persists offline in both IndexedDB and localStorage mirror.
 * Pass `preserveProgress: true` when refreshing/upgrading narrative copy on the same card.
 */
export async function saveActiveAdoptedCourse(
  course: OpeningCourse,
  options?: {
    storageLike?: AdoptedCourseStorageAdapter | null;
    previousCourseId?: string | null;
    preserveProgress?: boolean;
  }
): Promise<OpeningCourse> {
  const normalized: OpeningCourse = {
    ...course,
    isAdoptedCustom: true,
    status: 'in_progress',
  };

  // Validate tree strictly before persisting
  compileOpeningCourse(normalized);

  const storage =
    options?.storageLike !== undefined
      ? options.storageLike
      : getBrowserLocalStorage();

  if (!options?.preserveProgress) {
    // Detect any previous adopted course to clean its obsolete progress cleanly
    const existingPrev =
      options?.previousCourseId ?? loadActiveAdoptedCourseSync(storage)?.id ?? null;
    if (existingPrev && existingPrev !== normalized.id) {
      clearOpeningCourseProgress(existingPrev, storage);
    }
    // Always clear progress for the new course ID in case the same variation was re-generated
    clearOpeningCourseProgress(normalized.id, storage);
  }

  if (options?.storageLike === undefined && typeof indexedDB !== 'undefined') {
    try {
      await saveMetaValue(ACTIVE_ADOPTED_COURSE_KEY, normalized);
    } catch {
      // keep localStorage mirror
    }
  }

  if (storage) {
    try {
      const serialized = JSON.stringify(normalized);
      if (serialized.length < 1_500_000) {
        storage.setItem(ACTIVE_ADOPTED_COURSE_KEY, serialized);
      }
    } catch {
      // IndexedDB holds the full course if localStorage is near quota
    }
  }

  return normalized;
}

/**
 * Removes the active adopted opening course and clears its completed-line progress.
 */
export async function clearActiveAdoptedCourse(
  options?: {
    storageLike?: AdoptedCourseStorageAdapter | null;
    courseIdToClear?: string | null;
  }
): Promise<void> {
  const storage =
    options?.storageLike !== undefined
      ? options.storageLike
      : getBrowserLocalStorage();

  const targetId =
    options?.courseIdToClear ?? loadActiveAdoptedCourseSync(storage)?.id ?? null;
  if (targetId) {
    clearOpeningCourseProgress(targetId, storage);
  }

  if (storage) {
    try {
      if (storage.removeItem) {
        storage.removeItem(ACTIVE_ADOPTED_COURSE_KEY);
      } else {
        storage.setItem(ACTIVE_ADOPTED_COURSE_KEY, '');
      }
    } catch {
      // ignore
    }
  }

  if (options?.storageLike === undefined && typeof indexedDB !== 'undefined') {
    try {
      await saveMetaValue(ACTIVE_ADOPTED_COURSE_KEY, null);
    } catch {
      // ignore
    }
  }
}

// ============================================================================
// Persistent Lichess Explorer Cache (keyed by normalized FEN + bracket)
// ============================================================================

const explorerMemoryCache = new Map<string, CachedExplorerEntry>();
let explorerCacheHydrated = false;

export function clearExplorerMemoryCacheForTest(): void {
  explorerMemoryCache.clear();
  explorerCacheHydrated = false;
}

async function ensureExplorerCacheHydrated(): Promise<void> {
  if (explorerCacheHydrated) return;
  explorerCacheHydrated = true;
  if (typeof indexedDB === 'undefined') return;
  try {
    const saved = await getMetaValue<Record<string, CachedExplorerEntry> | null>(
      LICHESS_EXPLORER_CACHE_KEY,
      null
    );
    if (!saved || typeof saved !== 'object') return;
    const now = Date.now();
    for (const [k, v] of Object.entries(saved)) {
      if (
        v &&
        Array.isArray(v.moves) &&
        typeof v.cachedAt === 'number' &&
        now - v.cachedAt <= EXPLORER_CACHE_TTL_MS
      ) {
        explorerMemoryCache.set(k, v);
      }
    }
  } catch {
    // ignore cache hydration error
  }
}

export async function getCachedExplorerResponse(
  cacheKey: string
): Promise<CachedExplorerEntry | null> {
  await ensureExplorerCacheHydrated();
  const hit = explorerMemoryCache.get(cacheKey);
  if (!hit) return null;
  if (Date.now() - hit.cachedAt > EXPLORER_CACHE_TTL_MS) {
    explorerMemoryCache.delete(cacheKey);
    return null;
  }
  return hit;
}

export async function putCachedExplorerResponse(
  cacheKey: string,
  entry: CachedExplorerEntry
): Promise<void> {
  await ensureExplorerCacheHydrated();
  explorerMemoryCache.set(cacheKey, entry);

  // Evict oldest entries if over cap
  if (explorerMemoryCache.size > MAX_EXPLORER_CACHE_ENTRIES) {
    const sorted = Array.from(explorerMemoryCache.entries()).sort(
      (a, b) => a[1].cachedAt - b[1].cachedAt
    );
    const excess = explorerMemoryCache.size - MAX_EXPLORER_CACHE_ENTRIES;
    for (let i = 0; i < excess; i++) {
      explorerMemoryCache.delete(sorted[i][0]);
    }
  }

  if (typeof indexedDB !== 'undefined') {
    const obj: Record<string, CachedExplorerEntry> = {};
    explorerMemoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    void saveMetaValue(LICHESS_EXPLORER_CACHE_KEY, obj);
  }
}

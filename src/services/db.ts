import {
  AnalyzedGame,
  AppLanguage,
  MoveClassification,
  TrainingPuzzle,
} from '../types/chess';
import { inferRatedFromPgn } from '../utils/ratedFilter';
import { sortPuzzlesForActiveQueue } from '../utils/puzzleTrainerState';

const VALID_CLASSIFICATIONS: Readonly<Record<string, MoveClassification>> = {
  book: 'Book',
  forced: 'Forced',
  great: 'Great',
  great_move: 'Great',
  'great move': 'Great',
  // Legacy v1 classification merged into Great (!) per Chess.com standard
  onlymove: 'Great',
  only_move: 'Great',
  'only move': 'Great',
  best: 'Best',
  excellent: 'Excellent',
  good: 'Good',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};

/**
 * Safely normalizes any stored/imported move classification (including legacy `'OnlyMove'`)
 * into a valid `MoveClassification` so UI style maps never encounter `undefined`.
 */
export function normalizeStoredMoveClassification(
  raw: unknown
): MoveClassification {
  if (typeof raw !== 'string') return 'Good';
  const key = raw.trim().toLowerCase();
  return VALID_CLASSIFICATIONS[key] ?? 'Good';
}

export function normalizeLegacyAnalyzedGame(game: AnalyzedGame): {
  game: AnalyzedGame;
  migrated: boolean;
} {
  if (!game || !Array.isArray(game.moves)) {
    return { game, migrated: false };
  }
  let migrated = false;
  const normalizedMoves = game.moves.map((m) => {
    const fixed = normalizeStoredMoveClassification(m?.classification);
    if (m && m.classification !== fixed) {
      migrated = true;
      return { ...m, classification: fixed };
    }
    return m;
  });
  let nextGame: AnalyzedGame = game;
  if (migrated) {
    nextGame = {
      ...nextGame,
      moves: normalizedMoves,
    };
  }
  if (
    typeof nextGame.rated !== 'boolean' &&
    typeof nextGame.pgn === 'string' &&
    nextGame.pgn.trim()
  ) {
    const inferredRated = inferRatedFromPgn(nextGame.pgn);
    if (typeof inferredRated === 'boolean') {
      nextGame = {
        ...nextGame,
        rated: inferredRated,
      };
      migrated = true;
    }
  }
  if (!migrated) {
    return { game, migrated: false };
  }
  return {
    game: nextGame,
    migrated: true,
  };
}

const DB_NAME = 'lichess_personal_analyzer_db';
const DB_VERSION = 2;

export interface CachedPositionEval {
  key: string;
  cp?: number;
  mate?: number;
  bestMoveUci: string;
  pvLineUci: string[];
  secondBestCp?: number;
  secondBestMate?: number;
  secondBestMoveUci?: string;
  alternativeGoodMovesUci: string[];
  updatedAt: number;
}

export interface BackupPayload {
  version: number;
  exportedAt: number;
  username: string;
  games: AnalyzedGame[];
  puzzles: TrainingPuzzle[];
}

export interface ImportSummary {
  valid: boolean;
  error?: string;
  addedGames: number;
  updatedGames: number;
  addedPuzzles: number;
  updatedPuzzles: number;
  totalGamesAfter: number;
  totalPuzzlesAfter: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('games')) {
        db.createObjectStore('games', { keyPath: 'gameId' });
      }
      if (!db.objectStoreNames.contains('puzzles')) {
        db.createObjectStore('puzzles', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('position_cache')) {
        db.createObjectStore('position_cache', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllGamesFromDb(): Promise<AnalyzedGame[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('games', 'readonly');
      const store = tx.objectStore('games');
      const req = store.getAll();
      req.onsuccess = () => {
        const rawList = (req.result || []) as AnalyzedGame[];
        const migratedToPersist: AnalyzedGame[] = [];
        const list = rawList.map((g) => {
          const { game, migrated } = normalizeLegacyAnalyzedGame(g);
          if (migrated) migratedToPersist.push(game);
          return game;
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        // Heal legacy records in IndexedDB silently in the background
        if (migratedToPersist.length > 0) {
          void saveGamesBatchToDb(migratedToPersist).catch(() => {});
        }
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveGameToDb(game: AnalyzedGame): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('games', 'readwrite');
    tx.objectStore('games').put(game);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveGamesBatchToDb(games: AnalyzedGame[]): Promise<void> {
  if (games.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('games', 'readwrite');
    const store = tx.objectStore('games');
    for (const g of games) {
      store.put(g);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPuzzlesFromDb(): Promise<TrainingPuzzle[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('puzzles', 'readonly');
      const store = tx.objectStore('puzzles');
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as TrainingPuzzle[];
        resolve(sortPuzzlesForActiveQueue(list));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function savePuzzlesBatchToDb(puzzles: TrainingPuzzle[]): Promise<void> {
  if (puzzles.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('puzzles', 'readwrite');
    const store = tx.objectStore('puzzles');
    for (const p of puzzles) {
      store.put(p);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveSinglePuzzleToDb(puzzle: TrainingPuzzle): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('puzzles', 'readwrite');
    tx.objectStore('puzzles').put(puzzle);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMetaValue(key: string, value: any): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('meta', 'readwrite');
      tx.objectStore('meta').put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getMetaValue<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction('meta', 'readonly');
      const req = tx.objectStore('meta').get(key);
      req.onsuccess = () => {
        if (req.result && req.result.value !== undefined) {
          resolve(req.result.value as T);
        } else {
          resolve(fallback);
        }
      };
      req.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

export async function getPositionCacheEntry(
  key: string
): Promise<CachedPositionEval | null> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction('position_cache', 'readonly');
      const req = tx.objectStore('position_cache').get(key);
      req.onsuccess = () => {
        resolve((req.result as CachedPositionEval) || null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putPositionCacheEntry(
  entry: CachedPositionEval
): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction('position_cache', 'readwrite');
      tx.objectStore('position_cache').put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore storage errors
  }
}

export async function getPositionCacheCount(): Promise<number> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction('position_cache', 'readonly');
      const req = tx.objectStore('position_cache').count();
      req.onsuccess = () => resolve(typeof req.result === 'number' ? req.result : 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

export async function clearPositionCache(): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('position_cache', 'readwrite');
      tx.objectStore('position_cache').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function clearAllDatabase(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const stores = ['games', 'puzzles', 'meta'];
    if (db.objectStoreNames.contains('position_cache')) {
      stores.push('position_cache');
    }
    const tx = db.transaction(stores, 'readwrite');
    for (const s of stores) {
      tx.objectStore(s).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function exportDatabaseAsJson(username: string): Promise<string> {
  const [games, puzzles] = await Promise.all([
    getAllGamesFromDb(),
    getAllPuzzlesFromDb(),
  ]);
  const payload: BackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    username,
    games,
    puzzles,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Validates and merges a JSON backup payload into existing games and puzzles without duplicates.
 */
export function validateAndMergeBackupData(
  jsonText: string,
  existingGames: AnalyzedGame[],
  existingPuzzles: TrainingPuzzle[],
  language: AppLanguage = 'ar'
): {
  summary: ImportSummary;
  mergedGames: AnalyzedGame[];
  mergedPuzzles: TrainingPuzzle[];
  restoredUsername?: string;
} {
  const isAr = language === 'ar';
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error(isAr ? 'ملف JSON غير صالح.' : 'Invalid JSON file.');
    }
    if (!Array.isArray(parsed.games) || !Array.isArray(parsed.puzzles)) {
      throw new Error(
        isAr
          ? 'الملف لا يحتوي على مصفوفات games و puzzles المطلوبة.'
          : 'The file does not contain the required games and puzzles arrays.'
      );
    }

    const gamesMap = new Map<string, AnalyzedGame>();
    for (const g of existingGames) {
      gamesMap.set(g.gameId, g);
    }

    let addedGames = 0;
    let updatedGames = 0;

    for (const incomingGame of parsed.games) {
      if (
        !incomingGame ||
        typeof incomingGame.gameId !== 'string' ||
        !Array.isArray(incomingGame.moves)
      ) {
        continue;
      }
      if (gamesMap.has(incomingGame.gameId)) {
        updatedGames++;
      } else {
        addedGames++;
      }
      const { game: normalizedIncoming } = normalizeLegacyAnalyzedGame(
        incomingGame as AnalyzedGame
      );
      gamesMap.set(normalizedIncoming.gameId, normalizedIncoming);
    }

    const puzzlesMap = new Map<string, TrainingPuzzle>();
    for (const p of existingPuzzles) {
      puzzlesMap.set(p.id, p);
    }

    let addedPuzzles = 0;
    let updatedPuzzles = 0;

    for (const incomingPuzzle of parsed.puzzles) {
      if (
        !incomingPuzzle ||
        typeof incomingPuzzle.id !== 'string' ||
        typeof incomingPuzzle.fen !== 'string'
      ) {
        continue;
      }
      const existingP = puzzlesMap.get(incomingPuzzle.id);
      if (existingP) {
        updatedPuzzles++;
        // Merge SRS progress intelligently (keep latest attempt, solve, or manual requeue)
        const incomingTs = Math.max(
          incomingPuzzle.lastAttemptAt || 0,
          incomingPuzzle.lastSolvedAt || 0,
          incomingPuzzle.requeuedAt || 0
        );
        const existingTs = Math.max(
          existingP.lastAttemptAt || 0,
          existingP.lastSolvedAt || 0,
          existingP.requeuedAt || 0
        );
        const takeIncoming = incomingTs >= existingTs;
        puzzlesMap.set(
          incomingPuzzle.id,
          takeIncoming ? (incomingPuzzle as TrainingPuzzle) : existingP
        );
      } else {
        addedPuzzles++;
        puzzlesMap.set(incomingPuzzle.id, incomingPuzzle as TrainingPuzzle);
      }
    }

    const mergedGames = Array.from(gamesMap.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    const mergedPuzzles = Array.from(puzzlesMap.values());

    return {
      summary: {
        valid: true,
        addedGames,
        updatedGames,
        addedPuzzles,
        updatedPuzzles,
        totalGamesAfter: mergedGames.length,
        totalPuzzlesAfter: mergedPuzzles.length,
      },
      mergedGames,
      mergedPuzzles,
      restoredUsername:
        typeof parsed.username === 'string' ? parsed.username : undefined,
    };
  } catch (err: any) {
    return {
      summary: {
        valid: false,
        error:
          err?.message ||
          (isAr
            ? 'تعذر قراءة ملف النسخة الاحتياطية JSON.'
            : 'Unable to read the JSON backup file.'),
        addedGames: 0,
        updatedGames: 0,
        addedPuzzles: 0,
        updatedPuzzles: 0,
        totalGamesAfter: existingGames.length,
        totalPuzzlesAfter: existingPuzzles.length,
      },
      mergedGames: existingGames,
      mergedPuzzles: existingPuzzles,
    };
  }
}

export interface ActiveAnalysisSession<TRawGame = any> {
  isAnalyzing: boolean;
  username: string;
  stockfishDepth: number;
  totalInitialGames: number;
  pendingGameIds: string[];
  pendingGames: TRawGame[];
  updatedAt: number;
}

const ACTIVE_SESSION_STORAGE_KEY = 'lichess_active_analysis_session_v1';

export function getSavedAnalysisSession<TRawGame = any>(
  storage?: Pick<Storage, 'getItem'>
): ActiveAnalysisSession<TRawGame> | null {
  try {
    const store =
      storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return null;
    const raw = store.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.pendingGames) ||
      !Array.isArray(parsed.pendingGameIds)
    ) {
      return null;
    }
    return parsed as ActiveAnalysisSession<TRawGame>;
  } catch {
    return null;
  }
}

export function saveAnalysisSession<TRawGame = any>(
  session: ActiveAnalysisSession<TRawGame>,
  storage?: Pick<Storage, 'setItem'>
): void {
  // Always store the complete queue (even 600+ games) safely in IndexedDB first
  if (typeof indexedDB !== 'undefined') {
    saveMetaValue(ACTIVE_SESSION_STORAGE_KEY, session);
  }
  try {
    const store =
      storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (store) {
      const serialized = JSON.stringify(session);
      // Avoid blowing past 5MB localStorage quota on 600+ game archives; IndexedDB holds full queue
      if (serialized.length < 1_800_000) {
        store.setItem(ACTIVE_SESSION_STORAGE_KEY, serialized);
      } else {
        store.setItem(
          ACTIVE_SESSION_STORAGE_KEY,
          JSON.stringify({
            ...session,
            pendingGames: [],
            storedInIndexedDbOnly: true,
          })
        );
      }
    }
  } catch {
    // ignore localStorage quota errors; IndexedDB holds full session
  }
}

export async function saveAnalysisSessionToDb<TRawGame = any>(
  session: ActiveAnalysisSession<TRawGame>
): Promise<void> {
  saveAnalysisSession(session);
  if (typeof indexedDB !== 'undefined') {
    await saveMetaValue(ACTIVE_SESSION_STORAGE_KEY, session);
  }
}

export function removeGameFromAnalysisSessionQueue<
  TRawGame extends { gameId: string } = any
>(
  completedGameId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): ActiveAnalysisSession<TRawGame> | null {
  const current = getSavedAnalysisSession<TRawGame>(storage);
  if (!current) return null;

  const remainingGames = current.pendingGames.filter(
    (g) => g.gameId !== completedGameId
  );
  const remainingIds = remainingGames.map((g) => g.gameId);
  const nextSession: ActiveAnalysisSession<TRawGame> = {
    ...current,
    isAnalyzing: remainingGames.length > 0 ? current.isAnalyzing : false,
    pendingGameIds: remainingIds,
    pendingGames: remainingGames,
    updatedAt: Date.now(),
  };
  saveAnalysisSession(nextSession, storage);
  return nextSession;
}

export function setAnalysisSessionRunningState(
  isAnalyzing: boolean,
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): ActiveAnalysisSession | null {
  const current = getSavedAnalysisSession(storage);
  if (!current) return null;
  const nextSession: ActiveAnalysisSession = {
    ...current,
    isAnalyzing,
    updatedAt: Date.now(),
  };
  saveAnalysisSession(nextSession, storage);
  return nextSession;
}

export function clearAnalysisSession(
  storage?: Pick<Storage, 'removeItem' | 'setItem'>
): void {
  try {
    const store =
      storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (store) {
      store.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  if (typeof indexedDB !== 'undefined') {
    saveMetaValue(ACTIVE_SESSION_STORAGE_KEY, null);
  }
}

export async function loadActiveAnalysisSessionFromDbOrStorage<
  TRawGame = any
>(): Promise<ActiveAnalysisSession<TRawGame> | null> {
  // Prefer IndexedDB because it supports large 600+ game archives without quota truncation
  const fromIdb = await getMetaValue<ActiveAnalysisSession<TRawGame> | null>(
    ACTIVE_SESSION_STORAGE_KEY,
    null
  );
  if (
    fromIdb &&
    typeof fromIdb === 'object' &&
    Array.isArray(fromIdb.pendingGames) &&
    Array.isArray(fromIdb.pendingGameIds)
  ) {
    return fromIdb;
  }

  const fromLocal = getSavedAnalysisSession<TRawGame>();
  if (fromLocal && fromLocal.pendingGames.length > 0) return fromLocal;
  return null;
}

/**
 * Automatic Full Clean Reset on App Update:
 * Bump `APP_DATA_RESET_VERSION` on every future release so the app automatically
 * wipes all previously cached games, puzzles, settings, queues, and PWA caches
 * and starts completely fresh applying every update cleanly.
 */
export const APP_DATA_RESET_VERSION = 'chessmind_clean_reset_2026_12_10_v6';
export const APP_DATA_VERSION_STORAGE_KEY = 'chessmind_app_data_version';

export interface AppResetStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
  clear?: () => void;
  length?: number;
}

export interface FullAppResetOptions {
  targetVersion?: string;
  localStorageLike?: AppResetStorageLike | null;
  sessionStorageLike?: Pick<Storage, 'clear'> | null;
  clearIndexedDbFn?: () => Promise<void>;
  clearCachesFn?: () => Promise<void>;
}

/**
 * Completely wipes all client-side app data (IndexedDB stores, localStorage,
 * sessionStorage, active analysis session, and PWA CacheStorage) and stamps
 * the current `APP_DATA_RESET_VERSION`.
 */
export async function performFullAppReset(
  options?: FullAppResetOptions
): Promise<void> {
  const targetVersion = options?.targetVersion ?? APP_DATA_RESET_VERSION;
  const ls =
    options?.localStorageLike !== undefined
      ? options.localStorageLike
      : typeof localStorage !== 'undefined'
      ? localStorage
      : null;
  const ss =
    options?.sessionStorageLike !== undefined
      ? options.sessionStorageLike
      : typeof sessionStorage !== 'undefined'
      ? sessionStorage
      : null;

  // 1. Wipe IndexedDB stores (games, puzzles, meta)
  try {
    if (options?.clearIndexedDbFn) {
      await options.clearIndexedDbFn();
    } else if (typeof indexedDB !== 'undefined') {
      await clearAllDatabase();
    }
  } catch {
    // ignore if IndexedDB is unavailable or empty
  }

  // 2. Clear localStorage & sessionStorage completely
  try {
    if (ls?.clear) {
      ls.clear();
    } else if (ls?.removeItem) {
      ls.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore
  }

  try {
    ss?.clear?.();
  } catch {
    // ignore
  }

  // 3. Clear any PWA CacheStorage buckets
  try {
    if (options?.clearCachesFn) {
      await options.clearCachesFn();
    } else if (typeof caches !== 'undefined' && caches?.keys) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // ignore
  }

  // 4. Stamp the active app version so subsequent reloads in the same release keep newly fetched games
  try {
    ls?.setItem(APP_DATA_VERSION_STORAGE_KEY, targetVersion);
  } catch {
    // ignore quota errors
  }
}

export interface AppVersionResetResult {
  didReset: boolean;
  hadPriorData: boolean;
  previousVersion: string | null;
  currentVersion: string;
}

/**
 * Runs on startup before reading any stored games or sessions.
 * If the stored `chessmind_app_data_version` does not match `APP_DATA_RESET_VERSION`,
 * wipes all stored data cleanly so every update starts fresh from zero.
 */
export async function checkAndResetDataForNewAppVersion(
  options?: FullAppResetOptions
): Promise<AppVersionResetResult> {
  const targetVersion = options?.targetVersion ?? APP_DATA_RESET_VERSION;
  const ls =
    options?.localStorageLike !== undefined
      ? options.localStorageLike
      : typeof localStorage !== 'undefined'
      ? localStorage
      : null;

  let previousVersion: string | null = null;
  let hadLocalKeys = false;
  try {
    if (ls) {
      previousVersion = ls.getItem(APP_DATA_VERSION_STORAGE_KEY);
      hadLocalKeys = (ls.length ?? 0) > 0;
    }
  } catch {
    previousVersion = null;
  }

  if (previousVersion === targetVersion) {
    return {
      didReset: false,
      hadPriorData: false,
      previousVersion,
      currentVersion: targetVersion,
    };
  }

  let hadIndexedDbGames = false;
  if (!options?.clearIndexedDbFn && typeof indexedDB !== 'undefined') {
    try {
      const existing = await getAllGamesFromDb();
      hadIndexedDbGames = existing.length > 0;
    } catch {
      hadIndexedDbGames = false;
    }
  }

  const hadPriorData =
    previousVersion !== null || hadLocalKeys || hadIndexedDbGames;

  await performFullAppReset({
    ...options,
    targetVersion,
  });

  return {
    didReset: true,
    hadPriorData,
    previousVersion,
    currentVersion: targetVersion,
  };
}



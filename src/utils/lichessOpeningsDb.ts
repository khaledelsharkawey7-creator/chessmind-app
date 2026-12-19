import { getMetaValue, saveMetaValue } from '../services/db';
import { normalizeOpeningSan } from './openingPersonality';
import {
  ECO_DATABASE_COUNT,
  getOfflineEcoDatabase,
} from '../data/openings/ecoDatabase';

export interface LichessOpeningRecord {
  eco: string;
  name: string;
  moves: readonly string[];
}

export interface LichessOpeningMatch {
  eco: string;
  name: string;
  moves: readonly string[];
  plyDepth: number;
}

export interface LichessOpeningsDbStatus {
  ready: boolean;
  source: 'bundled' | 'seed' | 'indexeddb' | 'network';
  count: number;
  version: number;
}

interface PersistedLichessOpeningsCache {
  schemaVersion: number;
  fetchedAt: number;
  count: number;
  /** Compact tuples: [eco, name, spaceSeparatedNormalizedMoves] */
  rows: Array<[string, string, string]>;
}

const LICHESS_DB_CACHE_KEY = 'lichess_openings_db_v1';
const LICHESS_DB_SCHEMA_VERSION = 1;
const MIN_FULL_DB_ROWS = 2500;

export const LICHESS_OPENINGS_TSV_URLS: readonly string[] = [
  'https://raw.githubusercontent.com/lichess-org/chess-openings/master/a.tsv',
  'https://raw.githubusercontent.com/lichess-org/chess-openings/master/b.tsv',
  'https://raw.githubusercontent.com/lichess-org/chess-openings/master/c.tsv',
  'https://raw.githubusercontent.com/lichess-org/chess-openings/master/d.tsv',
  'https://raw.githubusercontent.com/lichess-org/chess-openings/master/e.tsv',
];

/**
 * Built-in instant seed of iconic gambits, traps, and tricky sidelines (CC0 Lichess data)
 * so offline first-runs and unit tests recognize them immediately even before the full
 * ~3,500+ Lichess TSV dataset finishes hydrating from IndexedDB or network.
 */
export const BUILTIN_LICHESS_SEED_ROWS: ReadonlyArray<[string, string, string]> = [
  ['A40', 'Englund Gambit', '1. d4 e5'],
  ['A40', 'Englund Gambit Declined', '1. d4 e5 2. d5'],
  ['A40', 'Englund Gambit Declined: Reversed French', '1. d4 e5 2. e3'],
  ['A40', 'Englund Gambit Declined: Reversed Alekhine', '1. d4 e5 2. Nf3'],
  ['A40', 'Englund Gambit: Hartlaub-Charlick Gambit', '1. d4 e5 2. dxe5 d6'],
  ['A40', 'Englund Gambit: Zilbermints Gambit', '1. d4 e5 2. dxe5 Nc6 3. Nf3 Nge7'],
  ['A40', 'Englund Gambit: Felbecker Gambit', '1. d4 e5 2. dxe5 Nc6 3. Nf3 Bc5'],
  ['A40', 'Englund Gambit Complex: Main Line', '1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7'],
  ['A40', 'Englund Gambit Complex: Stockholm Variation', '1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Nc3'],
  ['A40', 'Englund Gambit: Soller Gambit', '1. d4 e5 2. dxe5 f6'],
  ['A02', "Bird's Opening: From's Gambit", '1. f4 e5'],
  ['A00', 'Grob Opening', '1. g4'],
  ['A00', 'Grob Opening: Spike Attack', '1. g4 d5 2. Bg2'],
  ['A52', 'Budapest Defense', '1. d4 Nf6 2. c4 e5'],
  ['A52', 'Budapest Defense: Adler Variation', '1. d4 Nf6 2. c4 e5 3. dxe5 Ng4 4. Nf3'],
  ['A52', 'Budapest Defense: Fajarowicz Variation', '1. d4 Nf6 2. c4 e5 3. dxe5 Ne4'],
  ['A57', 'Benko Gambit', '1. d4 Nf6 2. c4 c5 3. d5 b5'],
  ['A57', 'Benko Gambit Accepted', '1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 a6'],
  ['B00', 'Borg Defense', '1. e4 g5'],
  ['B01', 'Scandinavian Defense: Icelandic-Palme Gambit', '1. e4 d5 2. exd5 Nf6 3. c4 e6'],
  ['B01', 'Scandinavian Defense: Portuguese Variation', '1. e4 d5 2. exd5 Nf6 3. d4 Bg4'],
  ['B12', 'Caro-Kann Defense: Alien Gambit', '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Ng5 h6 6. Nxf7'],
  ['B20', 'Sicilian Defense: Wing Gambit', '1. e4 c5 2. b4'],
  ['B21', 'Sicilian Defense: Smith-Morra Gambit', '1. e4 c5 2. d4 cxd4 3. c3'],
  ['B21', 'Sicilian Defense: Smith-Morra Gambit Accepted', '1. e4 c5 2. d4 cxd4 3. c3 dxc3'],
  ['C00', 'French Defense: Wing Gambit', '1. e4 e6 2. Nf3 d5 3. e5 c5 4. b4'],
  ['C00', 'French Defense: Orthoschnapp Gambit', '1. e4 e6 2. c4 d5 3. cxd5 exd5 4. Qb3'],
  ['C21', 'Danish Gambit', '1. e4 e5 2. d4 exd4 3. c3'],
  ['C21', 'Danish Gambit Accepted', '1. e4 e5 2. d4 exd4 3. c3 dxc3'],
  ['C23', "Bishop's Opening: Boden-Kieseritzky Gambit", '1. e4 e5 2. Bc4 Nf6 3. Nf3 Nxe4 4. Nc3'],
  ['C25', 'Vienna Game: Frankenstein-Dracula Variation', '1. e4 e5 2. Nc3 Nf6 3. Bc4 Nxe4'],
  ['C26', 'Vienna Game: Vienna Gambit', '1. e4 e5 2. Nc3 Nf6 3. f4'],
  ['C30', "King's Gambit", '1. e4 e5 2. f4'],
  ['C33', "King's Gambit Accepted", '1. e4 e5 2. f4 exf4'],
  ['C36', "King's Gambit Accepted: Abbazia Defense", '1. e4 e5 2. f4 exf4 3. Nf3 d5'],
  ['C40', 'Damiano Defense', '1. e4 e5 2. Nf3 f6'],
  ['C40', 'Elephant Gambit', '1. e4 e5 2. Nf3 d5'],
  ['C40', 'Latvian Gambit', '1. e4 e5 2. Nf3 f5'],
  ['C40', 'Latvian Gambit Accepted', '1. e4 e5 2. Nf3 f5 3. Nxe5'],
  ['C42', "Petrov's Defense: Stafford Gambit", '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6'],
  ['C42', "Petrov's Defense: Cochrane Gambit", '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nxf7'],
  ['C44', 'Scotch Game: Göring Gambit', '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. c3'],
  ['C47', 'Four Knights Game: Halloween Gambit', '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Nxe5'],
  ['C50', 'Italian Game: Blackburne-Kostić Gambit', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4'],
  ['C50', 'Italian Game: Rousseau Gambit', '1. e4 e5 2. Nf3 Nc6 3. Bc4 f5'],
  ['C51', 'Italian Game: Evans Gambit', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4'],
  ['C57', 'Italian Game: Two Knights Defense, Traxler Counterattack', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Bc5'],
  ['C57', 'Italian Game: Two Knights Defense, Fried Liver Attack', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7'],
  ['C63', 'Ruy Lopez: Schliemann Defense', '1. e4 e5 2. Nf3 Nc6 3. Bb5 f5'],
  ['D00', 'Blackmar-Diemer Gambit', '1. d4 d5 2. e4 dxe4 3. Nc3'],
  ['D00', 'Blackmar-Diemer Gambit: Ryder Gambit', '1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3 5. Qxf3'],
  ['D08', "Queen's Gambit Declined: Albin Countergambit", '1. d4 d5 2. c4 e5'],
  ['D08', "Queen's Gambit Declined: Albin Countergambit, Lasker Trap", '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3'],
  ['D10', 'Slav Defense: Winawer Countergambit', '1. d4 d5 2. c4 c6 3. Nc3 e5'],
  ['D20', "Queen's Gambit Accepted", '1. d4 d5 2. c4 dxc4'],
  ['D31', "Queen's Gambit Declined: Noteboom Variation", '1. d4 d5 2. c4 e6 3. Nc3 c6 4. Nf3 dxc4'],
];

/**
 * Strips PGN move numbers (`1.`, `12...`) and annotations (`+`, `#`, `!`, `?`)
 * to produce clean normalized SAN tokens for ultra-fast prefix trie indexing.
 */
export function parseLichessPgnToSanTokens(pgn: string): string[] {
  if (!pgn) return [];
  const rawTokens = pgn.trim().split(/\s+/);
  const moves: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    if (!tok) continue;
    // Skip pure move numbers ("1.", "12.", "1...", "2...")
    if (/^\d+\.+$/.test(tok)) continue;
    // Handle attached move numbers like "1.e4" or "1...c5"
    const stripped = tok.replace(/^\d+\.+/, '');
    if (!stripped) continue;
    // Skip PGN game result markers if ever present
    if (
      stripped === '1-0' ||
      stripped === '0-1' ||
      stripped === '1/2-1/2' ||
      stripped === '*'
    ) {
      continue;
    }
    const normalized = normalizeOpeningSan(stripped);
    if (normalized) {
      moves.push(normalized);
    }
  }
  return moves;
}

/**
 * Parses a Lichess openings TSV file (`eco\tname\tpgn`) into normalized opening records.
 */
export function parseLichessOpeningsTsv(tsvText: string): LichessOpeningRecord[] {
  if (!tsvText) return [];
  const lines = tsvText.split(/\r?\n/);
  const records: LichessOpeningRecord[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const tab1 = line.indexOf('\t');
    if (tab1 === -1) continue;
    const tab2 = line.indexOf('\t', tab1 + 1);
    if (tab2 === -1) continue;

    const eco = line.slice(0, tab1).trim();
    const name = line.slice(tab1 + 1, tab2).trim();
    const pgn = line.slice(tab2 + 1).trim();

    // Skip TSV header row ("eco\tname\tpgn")
    if (eco.toLowerCase() === 'eco' && name.toLowerCase() === 'name') {
      continue;
    }
    if (!eco || !name || !pgn) continue;

    const moves = parseLichessPgnToSanTokens(pgn);
    if (moves.length === 0) continue;

    records.push({ eco, name, moves });
  }
  return records;
}

interface OpeningTrieNode {
  children: Map<string, OpeningTrieNode>;
  entry?: LichessOpeningRecord;
}

/**
 * Lightweight Move-Sequence Prefix Trie capable of indexing all ~3,500+ Lichess
 * chess openings in <30ms with O(ply) lookup time and zero chess.js overhead on startup.
 */
export class LichessOpeningTrie {
  private readonly root: OpeningTrieNode = { children: new Map() };
  private _size = 0;

  get size(): number {
    return this._size;
  }

  insert(record: LichessOpeningRecord): void {
    if (!record.moves || record.moves.length === 0) return;
    let node = this.root;
    for (let i = 0; i < record.moves.length; i++) {
      const san = normalizeOpeningSan(record.moves[i]);
      if (!san) return;
      let next = node.children.get(san);
      if (!next) {
        next = { children: new Map() };
        node.children.set(san, next);
      }
      node = next;
    }
    if (!node.entry) {
      this._size++;
      node.entry = record;
    } else if (record.name.length > node.entry.name.length) {
      // Keep the more descriptive name when two TSV rows share the exact move sequence
      node.entry = record;
    }
  }

  /**
   * Returns an exact named entry AT the final move of `movesSan` (if one exists).
   */
  lookupExactAtMoves(movesSan: readonly string[]): LichessOpeningMatch | null {
    if (!movesSan || movesSan.length === 0) return null;
    let node: OpeningTrieNode | undefined = this.root;
    for (let i = 0; i < movesSan.length; i++) {
      const san = normalizeOpeningSan(movesSan[i] || '');
      if (!san) return null;
      node = node.children.get(san);
      if (!node) return null;
    }
    if (!node.entry) return null;
    return {
      eco: node.entry.eco,
      name: node.entry.name,
      moves: node.entry.moves,
      plyDepth: movesSan.length,
    };
  }

  /**
   * Walks `movesSan` and returns the deepest named opening/variation encountered.
   */
  lookupDeepestPrefix(movesSan: readonly string[]): LichessOpeningMatch | null {
    if (!movesSan || movesSan.length === 0) return null;
    let node: OpeningTrieNode | undefined = this.root;
    let deepest: LichessOpeningMatch | null = null;
    for (let i = 0; i < movesSan.length; i++) {
      const san = normalizeOpeningSan(movesSan[i] || '');
      if (!san) break;
      node = node.children.get(san);
      if (!node) break;
      if (node.entry) {
        deepest = {
          eco: node.entry.eco,
          name: node.entry.name,
          moves: node.entry.moves,
          plyDepth: i + 1,
        };
      }
    }
    return deepest;
  }

  /**
   * Fast O(k) check whether `movesSan` is a valid prefix of any entry in the DB.
   */
  isPrefixInTree(movesSan: readonly string[]): boolean {
    if (!movesSan || movesSan.length === 0) return false;
    let node: OpeningTrieNode | undefined = this.root;
    for (let i = 0; i < movesSan.length; i++) {
      const san = normalizeOpeningSan(movesSan[i] || '');
      if (!san) return false;
      node = node.children.get(san);
      if (!node) return false;
    }
    return true;
  }
}

function buildBundledOfflineTrie(): LichessOpeningTrie {
  const trie = new LichessOpeningTrie();
  const ecoDb = getOfflineEcoDatabase();
  for (let i = 0; i < ecoDb.records.length; i++) {
    const rec = ecoDb.records[i];
    trie.insert({
      eco: rec.eco,
      name: rec.name,
      moves: rec.moves,
    });
  }
  for (const [eco, name, pgn] of BUILTIN_LICHESS_SEED_ROWS) {
    const moves = parseLichessPgnToSanTokens(pgn);
    if (moves.length > 0) {
      trie.insert({ eco, name, moves });
    }
  }
  return trie;
}

function buildSeedTrie(): LichessOpeningTrie {
  return buildBundledOfflineTrie();
}

// Singleton runtime state (lazy-initialized from bundled 3,800+ offline ECO DB)
let activeTrie: LichessOpeningTrie | null = null;
let dbSource: 'bundled' | 'seed' | 'indexeddb' | 'network' = 'bundled';
let dbVersion = 1;
let initPromise: Promise<LichessOpeningsDbStatus> | null = null;
const listeners = new Set<() => void>();

function ensureActiveTrie(): LichessOpeningTrie {
  if (!activeTrie) {
    activeTrie = buildBundledOfflineTrie();
  }
  return activeTrie;
}

function notifyListeners(): void {
  dbVersion++;
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function getLichessOpeningsTrie(): LichessOpeningTrie {
  return ensureActiveTrie();
}

export function getLichessOpeningsDbStatus(): LichessOpeningsDbStatus {
  return {
    ready: true,
    source: dbSource,
    count: activeTrie ? activeTrie.size : ECO_DATABASE_COUNT,
    version: dbVersion,
  };
}

/**
 * Transposition-proof offline ECO lookup combining move-sequence prefix trie AND
 * O(1) precomputed FEN-position hash lookup across all 3,800+ bundled ECO lines.
 */
export function lookupOfflineEcoOpening(params: {
  movesSan?: readonly string[];
  fenHistory?: readonly string[];
  currentFen?: string;
}): LichessOpeningMatch | null {
  const ecoDb = getOfflineEcoDatabase();
  const ecoHit = ecoDb.lookupBestByMovesOrFen(params);
  const trieHit =
    params.movesSan && params.movesSan.length > 0
      ? ensureActiveTrie().lookupDeepestPrefix(params.movesSan)
      : null;

  if (trieHit && (!ecoHit || trieHit.plyDepth > ecoHit.plyDepth)) {
    return trieHit;
  }
  if (ecoHit) {
    return {
      eco: ecoHit.eco,
      name: ecoHit.name,
      moves: ecoHit.moves,
      plyDepth: ecoHit.plyDepth,
    };
  }
  return trieHit;
}

export function subscribeLichessOpeningsDb(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Hydrates the singleton trie from parsed records (used by IndexedDB cache,
 * network loader, and deterministic unit tests).
 */
export function hydrateLichessOpeningsFromRecords(
  records: readonly LichessOpeningRecord[],
  source: 'bundled' | 'seed' | 'indexeddb' | 'network' = 'network'
): LichessOpeningsDbStatus {
  const nextTrie = buildSeedTrie();
  for (let i = 0; i < records.length; i++) {
    nextTrie.insert(records[i]);
  }
  activeTrie = nextTrie;
  dbSource = source;
  notifyListeners();
  return getLichessOpeningsDbStatus();
}

/**
 * Resets the runtime singleton to the built-in bundled offline ECO database (for unit testing).
 */
export function resetLichessOpeningsDbForTest(): void {
  activeTrie = null;
  dbSource = 'bundled';
  initPromise = null;
  notifyListeners();
}

function hydrateFromCompactRows(
  rows: ReadonlyArray<[string, string, string]>,
  source: 'indexeddb' | 'network'
): LichessOpeningsDbStatus {
  const nextTrie = buildSeedTrie();
  for (let i = 0; i < rows.length; i++) {
    const [eco, name, movesStr] = rows[i];
    if (!eco || !name || !movesStr) continue;
    const moves = movesStr.split(' ').filter(Boolean);
    if (moves.length > 0) {
      nextTrie.insert({ eco, name, moves });
    }
  }
  activeTrie = nextTrie;
  dbSource = source;
  notifyListeners();
  return getLichessOpeningsDbStatus();
}

/**
 * Non-blocking Offline-First Lichess Chess Openings Loader (~3,500+ lines):
 * 1. First checks IndexedDB (`meta` store -> `lichess_openings_db_v1`) for instant offline hydration.
 * 2. On first run (cache miss), fetches `a.tsv..e.tsv` in parallel from the CC0 Lichess repo,
 *    indexes them into the prefix trie in <40ms, and persists them permanently in IndexedDB.
 * 3. If offline on the very first run, gracefully keeps the built-in seed without throwing.
 */
export function initLichessOpeningsDb(options?: {
  fetchFn?: typeof fetch;
  urls?: readonly string[];
}): Promise<LichessOpeningsDbStatus> {
  // Bundled complete offline ECO library (3,800+ lines) is always ready immediately with zero network dependency
  if (!options?.fetchFn && !options?.urls) {
    ensureActiveTrie();
    return Promise.resolve(getLichessOpeningsDbStatus());
  }
  if (dbSource === 'network' || dbSource === 'indexeddb') {
    return Promise.resolve(getLichessOpeningsDbStatus());
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      // 1. Try IndexedDB offline cache first (instant reuse across sessions)
      if (typeof indexedDB !== 'undefined') {
        const cached = await getMetaValue<PersistedLichessOpeningsCache | null>(
          LICHESS_DB_CACHE_KEY,
          null
        );
        if (
          cached &&
          cached.schemaVersion === LICHESS_DB_SCHEMA_VERSION &&
          Array.isArray(cached.rows) &&
          cached.rows.length >= MIN_FULL_DB_ROWS
        ) {
          return hydrateFromCompactRows(cached.rows, 'indexeddb');
        }
      }

      // 2. Fetch the 5 official CC0 Lichess TSV files in parallel
      const fetcher =
        options?.fetchFn ?? (typeof fetch === 'function' ? fetch : undefined);
      if (!fetcher) {
        initPromise = null;
        return getLichessOpeningsDbStatus();
      }

      const urls = options?.urls ?? LICHESS_OPENINGS_TSV_URLS;
      const responses = await Promise.all(
        urls.map(async (url) => {
          const res = await fetcher(url, { cache: 'force-cache' });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status} for ${url}`);
          }
          return res.text();
        })
      );

      const compactRows: Array<[string, string, string]> = [];
      for (const tsv of responses) {
        const parsed = parseLichessOpeningsTsv(tsv);
        for (let i = 0; i < parsed.length; i++) {
          const rec = parsed[i];
          compactRows.push([rec.eco, rec.name, rec.moves.join(' ')]);
        }
      }

      if (compactRows.length === 0) {
        initPromise = null;
        return getLichessOpeningsDbStatus();
      }

      const status = hydrateFromCompactRows(compactRows, 'network');

      // 3. Persist permanently in IndexedDB for instant offline reuse
      if (typeof indexedDB !== 'undefined') {
        const payload: PersistedLichessOpeningsCache = {
          schemaVersion: LICHESS_DB_SCHEMA_VERSION,
          fetchedAt: Date.now(),
          count: compactRows.length,
          rows: compactRows,
        };
        // Non-blocking background write
        void saveMetaValue(LICHESS_DB_CACHE_KEY, payload);
      }

      return status;
    } catch {
      // Graceful offline fallback: stay on built-in seed + curated knowledge, allow retry later
      initPromise = null;
      return getLichessOpeningsDbStatus();
    }
  })();

  return initPromise;
}

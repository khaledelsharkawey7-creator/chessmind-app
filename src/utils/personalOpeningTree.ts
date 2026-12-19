import { Chess } from 'chess.js';
import {
  AnalyzedGame,
  AppLanguage,
  GameResult,
  GameSpeed,
  PlayerColor,
} from '../types/chess';
import {
  lookupOpeningKnowledgeByFen,
  normalizeFenToPositionKey,
} from './openingKnowledge';
import {
  getLichessOpeningsTrie,
  lookupOfflineEcoOpening,
} from './lichessOpeningsDb';
import { parseLichessOpeningHierarchy } from './dynamicOpeningInterpreter';

export const INITIAL_CHESS_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const DEFAULT_OPENING_TREE_MAX_PLIES = 24;

export type OpeningTreeMinGamesFilter = 1 | 3 | 5;

export interface OpeningTreeReachingGame {
  gameId: string;
  ply: number;
  opponentName: string;
  opponentRating: number;
  result: GameResult;
  createdAt: number;
  speed: GameSpeed;
  eco: string;
  openingName: string;
  userAccuracy: number;
}

export type SpotToReviewReason =
  | 'low_win_rate'
  | 'frequent_mistakes'
  | 'both'
  | null;

export interface OpeningTreeMoveStat {
  san: string;
  uci: string;
  fenAfter: string;
  nextPositionKey: string;
  gamesCount: number;
  sharePct: number;
  wins: number;
  draws: number;
  losses: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
  /** Pure win percentage (0..100), aligned with the green bar & Openings tab */
  winRate: number;
  /** Chess score percentage: (wins + 0.5 * draws) / games * 100 (0..100) */
  scoreRate: number;
  /** Average evaluation after this move in White-perspective centipawns (clamped per game to [-1000, 1000]) */
  avgEvalAfterWhiteCp: number | null;
  evalSamplesCount: number;
  /** Number of games where this move was classified as Mistake or Blunder */
  mistakeBlunderCount: number;
  isSpotToReview: boolean;
  spotToReviewReason: SpotToReviewReason;
  gameIds: string[];
}

export interface OpeningTreePositionNode {
  positionKey: string;
  sampleFen: string;
  activeColor: PlayerColor;
  isUserTurn: boolean;
  gamesReachedCount: number;
  reachingGames: OpeningTreeReachingGame[];
  moves: OpeningTreeMoveStat[];
}

export interface PersonalOpeningTreeIndex {
  color: PlayerColor;
  totalGames: number;
  totalPositions: number;
  maxPlies: number;
  nodes: Map<string, OpeningTreePositionNode>;
}

export interface OpeningTreeTrailStep {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
}

export interface OpeningTreeNavState {
  steps: OpeningTreeTrailStep[];
  /** Number of plies currently applied (0 = starting position, steps.length = end of trail) */
  cursor: number;
}

export interface OpeningTreePositionView {
  positionKey: string;
  activeColor: PlayerColor;
  isUserTurn: boolean;
  node: OpeningTreePositionNode | null;
  totalGamesAtPosition: number;
  allMoves: OpeningTreeMoveStat[];
  filteredMoves: OpeningTreeMoveStat[];
  hiddenByFilterCount: number;
  reachingGames: OpeningTreeReachingGame[];
}

export interface OpeningTreeBreadcrumbInfo {
  eco: string | null;
  name: string;
  parts: string[];
  isStartPosition: boolean;
}

interface RawStep {
  ply: number;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  whiteCpAfter: number | null;
  isMistakeOrBlunder: boolean;
}

interface MutableMoveAgg {
  san: string;
  uci: string;
  fenAfter: string;
  nextPositionKey: string;
  gamesCount: number;
  wins: number;
  draws: number;
  losses: number;
  evalWhiteCpSum: number;
  evalSamplesCount: number;
  mistakeBlunderCount: number;
  gameIds: string[];
  seenGameIds: Set<string>;
}

interface MutableNodeAgg {
  positionKey: string;
  sampleFen: string;
  activeColor: PlayerColor;
  isUserTurn: boolean;
  reachingGames: OpeningTreeReachingGame[];
  seenReachingGameIds: Set<string>;
  moveMap: Map<string, MutableMoveAgg>;
}

function clampEvalCp(cp: number): number {
  return Math.max(-1000, Math.min(1000, cp));
}

export function getActiveColorFromFen(fen: string): PlayerColor {
  const parts = fen.trim().split(/\s+/);
  return parts[1] === 'b' ? 'black' : 'white';
}

function extractGameOpeningSteps(
  game: AnalyzedGame,
  maxPlies: number
): RawStep[] {
  const whiteSign = game.userColor === 'white' ? 1 : -1;

  // Fast path: reuse already parsed/analyzed moves directly (zero chess.js overhead!)
  if (Array.isArray(game.moves) && game.moves.length > 0) {
    const limit = Math.min(game.moves.length, maxPlies);
    const steps: RawStep[] = [];
    let validFastPath = true;
    for (let i = 0; i < limit; i++) {
      const m = game.moves[i];
      if (!m || !m.fenBefore || !m.fenAfter || !m.san || !m.uci) {
        validFastPath = false;
        break;
      }
      const hasEval =
        Boolean(m.evalSource) && Number.isFinite(m.cpAfter);
      const whiteCpAfter = hasEval
        ? clampEvalCp(m.cpAfter * whiteSign)
        : null;
      const isMistakeOrBlunder =
        m.classification === 'Mistake' || m.classification === 'Blunder';
      steps.push({
        ply: m.ply || i + 1,
        san: m.san,
        uci: m.uci,
        fenBefore: m.fenBefore,
        fenAfter: m.fenAfter,
        whiteCpAfter,
        isMistakeOrBlunder,
      });
    }
    if (validFastPath) {
      return steps;
    }
  }

  // Fallback path: replay PGN up to maxPlies via chess.js
  if (!game.pgn || !game.pgn.trim()) return [];
  try {
    const parser = new Chess();
    parser.loadPgn(game.pgn);
    const history = parser.history({ verbose: true });
    const replay = new Chess();
    const limit = Math.min(history.length, maxPlies);
    const steps: RawStep[] = [];
    for (let i = 0; i < limit; i++) {
      const move = history[i];
      const fenBefore = replay.fen();
      const applied = replay.move(move);
      if (!applied) break;
      const fenAfter = replay.fen();
      const uci = `${applied.from}${applied.to}${applied.promotion ?? ''}`;
      steps.push({
        ply: i + 1,
        san: applied.san,
        uci,
        fenBefore,
        fenAfter,
        whiteCpAfter: null,
        isMistakeOrBlunder: false,
      });
    }
    return steps;
  } catch {
    return [];
  }
}

/**
 * Evaluates whether a candidate move in the user's opening tree should be flagged
 * as a "Spot to Review" (`نقطة تحتاج مراجعة`):
 * Requires at least 4 games AND either a low score/win rate (<= 38%) OR
 * frequent mistakes/blunders on that move (>= 2 and >= 30% of games).
 */
export function evaluateSpotToReview(params: {
  gamesCount: number;
  scoreRate: number;
  mistakeBlunderCount: number;
  isUserTurn: boolean;
}): { isSpotToReview: boolean; reason: SpotToReviewReason } {
  const { gamesCount, scoreRate, mistakeBlunderCount, isUserTurn } = params;
  if (gamesCount < 4) {
    return { isSpotToReview: false, reason: null };
  }

  const hasLowWinRate = scoreRate <= 38;
  const hasFrequentMistakes =
    isUserTurn &&
    mistakeBlunderCount >= 2 &&
    mistakeBlunderCount / gamesCount >= 0.3;

  if (hasLowWinRate && hasFrequentMistakes) {
    return { isSpotToReview: true, reason: 'both' };
  }
  if (hasLowWinRate) {
    return { isSpotToReview: true, reason: 'low_win_rate' };
  }
  if (hasFrequentMistakes) {
    return { isSpotToReview: true, reason: 'frequent_mistakes' };
  }
  return { isSpotToReview: false, reason: null };
}

/**
 * Builds a transposition-proof in-memory Personal Opening Tree index lazily once
 * whenever the selected color or filtered games list changes.
 *
 * Positions are keyed by `piecePlacement + activeColor + castling` (first 3 FEN fields)
 * so transpositions (e.g. `1. d4 d5 2. c4 c6` vs `1. d4 c6 2. c4 d5`) merge into the
 * exact same node with accurate combined stats and exact per-game plies.
 */
export function buildPersonalOpeningTreeIndex(
  games: readonly AnalyzedGame[],
  color: PlayerColor,
  maxPlies: number = DEFAULT_OPENING_TREE_MAX_PLIES
): PersonalOpeningTreeIndex {
  const matchingGames = games.filter((g) => g.userColor === color);
  const mutableNodes = new Map<string, MutableNodeAgg>();

  const getOrCreateNode = (fen: string): MutableNodeAgg => {
    const positionKey = normalizeFenToPositionKey(fen);
    let node = mutableNodes.get(positionKey);
    if (!node) {
      const activeColor = getActiveColorFromFen(fen);
      node = {
        positionKey,
        sampleFen: fen,
        activeColor,
        isUserTurn: activeColor === color,
        reachingGames: [],
        seenReachingGameIds: new Set<string>(),
        moveMap: new Map<string, MutableMoveAgg>(),
      };
      mutableNodes.set(positionKey, node);
    }
    return node;
  };

  const addReachingGame = (
    node: MutableNodeAgg,
    game: AnalyzedGame,
    ply: number
  ) => {
    if (node.seenReachingGameIds.has(game.gameId)) return;
    node.seenReachingGameIds.add(game.gameId);
    node.reachingGames.push({
      gameId: game.gameId,
      ply,
      opponentName: game.opponentName || 'Opponent',
      opponentRating: game.opponentRating || 0,
      result: game.result,
      createdAt: game.createdAt || 0,
      speed: game.speed,
      eco: game.eco || '',
      openingName: game.openingName || '',
      userAccuracy: game.userAccuracy || 0,
    });
  };

  for (let gi = 0; gi < matchingGames.length; gi++) {
    const game = matchingGames[gi];
    const steps = extractGameOpeningSteps(game, maxPlies);

    // Always register starting position (ply 0)
    const rootFen = steps.length > 0 ? steps[0].fenBefore : INITIAL_CHESS_FEN;
    const rootNode = getOrCreateNode(rootFen);
    addReachingGame(rootNode, game, 0);

    for (let si = 0; si < steps.length; si++) {
      const step = steps[si];
      const beforeNode = getOrCreateNode(step.fenBefore);
      addReachingGame(beforeNode, game, step.ply - 1);

      const nextPositionKey = normalizeFenToPositionKey(step.fenAfter);
      let moveAgg = beforeNode.moveMap.get(step.uci);
      if (!moveAgg) {
        moveAgg = {
          san: step.san,
          uci: step.uci,
          fenAfter: step.fenAfter,
          nextPositionKey,
          gamesCount: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          evalWhiteCpSum: 0,
          evalSamplesCount: 0,
          mistakeBlunderCount: 0,
          gameIds: [],
          seenGameIds: new Set<string>(),
        };
        beforeNode.moveMap.set(step.uci, moveAgg);
      }

      if (!moveAgg.seenGameIds.has(game.gameId)) {
        moveAgg.seenGameIds.add(game.gameId);
        moveAgg.gamesCount += 1;
        if (game.result === 'win') moveAgg.wins += 1;
        else if (game.result === 'draw') moveAgg.draws += 1;
        else moveAgg.losses += 1;

        if (step.whiteCpAfter !== null && Number.isFinite(step.whiteCpAfter)) {
          moveAgg.evalWhiteCpSum += step.whiteCpAfter;
          moveAgg.evalSamplesCount += 1;
        }
        if (step.isMistakeOrBlunder) {
          moveAgg.mistakeBlunderCount += 1;
        }
        moveAgg.gameIds.push(game.gameId);
      }

      // Register destination position node so leaf positions also list reaching games
      const afterNode = getOrCreateNode(step.fenAfter);
      addReachingGame(afterNode, game, step.ply);
    }
  }

  // Finalize immutable sorted nodes
  const nodes = new Map<string, OpeningTreePositionNode>();
  mutableNodes.forEach((rawNode, positionKey) => {
    const reachingGames = [...rawNode.reachingGames].sort(
      (a, b) => b.createdAt - a.createdAt
    );

    const rawMoves = Array.from(rawNode.moveMap.values());
    const totalOutgoing = rawMoves.reduce((acc, m) => acc + m.gamesCount, 0);

    const moves: OpeningTreeMoveStat[] = rawMoves
      .map((m) => {
        const cnt = m.gamesCount;
        const winPct = cnt > 0 ? Math.round((m.wins / cnt) * 100) : 0;
        const drawPct = cnt > 0 ? Math.round((m.draws / cnt) * 100) : 0;
        const lossPct = Math.max(0, 100 - winPct - drawPct);
        const scoreRate =
          cnt > 0 ? Math.round(((m.wins + 0.5 * m.draws) / cnt) * 100) : 0;
        const sharePct =
          totalOutgoing > 0 ? Math.round((cnt / totalOutgoing) * 100) : 0;
        const avgEvalAfterWhiteCp =
          m.evalSamplesCount > 0
            ? Math.round(m.evalWhiteCpSum / m.evalSamplesCount)
            : null;
        const spot = evaluateSpotToReview({
          gamesCount: cnt,
          scoreRate,
          mistakeBlunderCount: m.mistakeBlunderCount,
          isUserTurn: rawNode.isUserTurn,
        });

        return {
          san: m.san,
          uci: m.uci,
          fenAfter: m.fenAfter,
          nextPositionKey: m.nextPositionKey,
          gamesCount: cnt,
          sharePct,
          wins: m.wins,
          draws: m.draws,
          losses: m.losses,
          winPct,
          drawPct,
          lossPct,
          winRate: winPct,
          scoreRate,
          avgEvalAfterWhiteCp,
          evalSamplesCount: m.evalSamplesCount,
          mistakeBlunderCount: m.mistakeBlunderCount,
          isSpotToReview: spot.isSpotToReview,
          spotToReviewReason: spot.reason,
          gameIds: m.gameIds,
        };
      })
      .sort((a, b) => {
        if (b.gamesCount !== a.gamesCount) return b.gamesCount - a.gamesCount;
        if (b.scoreRate !== a.scoreRate) return b.scoreRate - a.scoreRate;
        return a.san.localeCompare(b.san);
      });

    nodes.set(positionKey, {
      positionKey,
      sampleFen: rawNode.sampleFen,
      activeColor: rawNode.activeColor,
      isUserTurn: rawNode.isUserTurn,
      gamesReachedCount: reachingGames.length,
      reachingGames,
      moves,
    });
  });

  return {
    color,
    totalGames: matchingGames.length,
    totalPositions: nodes.size,
    maxPlies,
    nodes,
  };
}

/**
 * Looks up the current board position in the prebuilt index in O(1) time
 * and applies the minimum-games filter.
 */
export function getOpeningTreePositionView(
  index: PersonalOpeningTreeIndex,
  fen: string,
  minGames: OpeningTreeMinGamesFilter = 1
): OpeningTreePositionView {
  const positionKey = normalizeFenToPositionKey(fen);
  const activeColor = getActiveColorFromFen(fen);
  const isUserTurn = activeColor === index.color;
  const node = index.nodes.get(positionKey) ?? null;

  if (!node) {
    return {
      positionKey,
      activeColor,
      isUserTurn,
      node: null,
      totalGamesAtPosition: 0,
      allMoves: [],
      filteredMoves: [],
      hiddenByFilterCount: 0,
      reachingGames: [],
    };
  }

  const allMoves = node.moves;
  const filteredMoves =
    minGames <= 1
      ? allMoves
      : allMoves.filter((m) => m.gamesCount >= minGames);

  return {
    positionKey,
    activeColor,
    isUserTurn,
    node,
    totalGamesAtPosition: node.gamesReachedCount,
    allMoves,
    filteredMoves,
    hiddenByFilterCount: Math.max(0, allMoves.length - filteredMoves.length),
    reachingGames: node.reachingGames,
  };
}

// =========================================================================
// MOVE TRAIL & NAVIGATION HELPERS (PURE STATE MACHINE)
// =========================================================================

export function createInitialOpeningTreeNav(): OpeningTreeNavState {
  return { steps: [], cursor: 0 };
}

export function getNavCurrentFen(nav: OpeningTreeNavState): string {
  if (nav.cursor <= 0 || nav.steps.length === 0) return INITIAL_CHESS_FEN;
  const idx = Math.min(nav.cursor, nav.steps.length) - 1;
  return nav.steps[idx].fenAfter;
}

export function getNavActiveSteps(
  nav: OpeningTreeNavState
): OpeningTreeTrailStep[] {
  return nav.steps.slice(0, nav.cursor);
}

export function stepNavBack(nav: OpeningTreeNavState): OpeningTreeNavState {
  if (nav.cursor <= 0) return nav;
  return { ...nav, cursor: nav.cursor - 1 };
}

export function stepNavForward(nav: OpeningTreeNavState): OpeningTreeNavState {
  if (nav.cursor >= nav.steps.length) return nav;
  return { ...nav, cursor: nav.cursor + 1 };
}

export function jumpNavToPly(
  nav: OpeningTreeNavState,
  ply: number
): OpeningTreeNavState {
  const clamped = Math.max(0, Math.min(ply, nav.steps.length));
  if (clamped === nav.cursor) return nav;
  return { ...nav, cursor: clamped };
}

export function playMoveOnOpeningTreeNav(
  nav: OpeningTreeNavState,
  moveInput: { uci?: string; san?: string }
): OpeningTreeNavState | null {
  const currentFen = getNavCurrentFen(nav);
  try {
    const chess = new Chess(currentFen);
    let applied = null;

    if (moveInput.uci && moveInput.uci.length >= 4) {
      const from = moveInput.uci.slice(0, 2);
      const to = moveInput.uci.slice(2, 4);
      const promotion =
        moveInput.uci.length >= 5
          ? (moveInput.uci[4] as 'q' | 'r' | 'b' | 'n')
          : undefined;
      applied = chess.move({ from, to, promotion });
    } else if (moveInput.san) {
      applied = chess.move(moveInput.san);
    }

    if (!applied) return null;

    const uci = `${applied.from}${applied.to}${applied.promotion ?? ''}`;
    const nextStep = nav.steps[nav.cursor];
    // If replaying the exact next move already in forward history, preserve the rest of the trail
    if (nextStep && nextStep.uci === uci) {
      return { ...nav, cursor: nav.cursor + 1 };
    }

    const ply = nav.cursor + 1;
    const step: OpeningTreeTrailStep = {
      ply,
      moveNumber: Math.ceil(ply / 2),
      color: applied.color === 'w' ? 'white' : 'black',
      san: applied.san,
      uci,
      fenBefore: currentFen,
      fenAfter: chess.fen(),
    };

    const nextSteps = [...nav.steps.slice(0, nav.cursor), step];
    return {
      steps: nextSteps,
      cursor: nextSteps.length,
    };
  } catch {
    return null;
  }
}

// =========================================================================
// LIVE OPENING NAME & ECO BREADCRUMB RESOLVER
// =========================================================================

export function resolveOpeningBreadcrumbForTrail(params: {
  activeSteps: readonly OpeningTreeTrailStep[];
  currentFen: string;
  language: AppLanguage;
  fallbackReachingGames?: readonly OpeningTreeReachingGame[];
}): OpeningTreeBreadcrumbInfo {
  const { activeSteps, currentFen, language, fallbackReachingGames } = params;
  const isAr = language === 'ar';

  if (activeSteps.length === 0) {
    return {
      eco: null,
      name: isAr ? 'الوضع الابتدائي' : 'Starting Position',
      parts: [],
      isStartPosition: true,
    };
  }

  const sanMoves = activeSteps.map((s) => s.san);
  const fenHistory = activeSteps.map((s) => s.fenAfter);
  const lichessMatch =
    lookupOfflineEcoOpening({
      movesSan: sanMoves,
      fenHistory,
      currentFen,
    }) ?? getLichessOpeningsTrie().lookupDeepestPrefix(sanMoves);
  const curatedMatch = lookupOpeningKnowledgeByFen(currentFen);

  // Helper to extract the most frequent non-empty ECO from games reaching this exact position
  const getTopReachingEco = (): string | null => {
    if (!fallbackReachingGames || fallbackReachingGames.length === 0) return null;
    const ecoCounts = new Map<string, number>();
    for (const g of fallbackReachingGames) {
      const code = (g.eco || '').trim();
      if (!code) continue;
      ecoCounts.set(code, (ecoCounts.get(code) ?? 0) + 1);
    }
    const topEco = Array.from(ecoCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    return topEco ? topEco[0] : null;
  };

  // Prefer exact transposition-proof curated match when at current FEN and deeper/equal than trie
  if (
    curatedMatch &&
    (!lichessMatch || activeSteps.length > lichessMatch.plyDepth)
  ) {
    const ecoFromExact =
      lichessMatch && lichessMatch.plyDepth === activeSteps.length
        ? lichessMatch.eco
        : curatedMatch.eco ?? getTopReachingEco() ?? null;
    const parts = curatedMatch.breadcrumb.map((b) =>
      isAr ? b.ar : b.en
    );
    return {
      eco: ecoFromExact,
      name: isAr ? curatedMatch.name.ar : curatedMatch.name.en,
      parts,
      isStartPosition: false,
    };
  }

  if (lichessMatch) {
    const hierarchy = parseLichessOpeningHierarchy(lichessMatch.name);
    const parts = hierarchy.breadcrumb.map((b) => (isAr ? b.ar : b.en));
    return {
      eco: lichessMatch.eco,
      name: isAr ? hierarchy.fullName.ar : hierarchy.fullName.en,
      parts,
      isStartPosition: false,
    };
  }

  if (curatedMatch) {
    const parts = curatedMatch.breadcrumb.map((b) =>
      isAr ? b.ar : b.en
    );
    return {
      eco: curatedMatch.eco ?? null,
      name: isAr ? curatedMatch.name.ar : curatedMatch.name.en,
      parts,
      isStartPosition: false,
    };
  }

  // Fallback to most common opening tag in matching games at this position (e.g. uncommon transposition)
  if (fallbackReachingGames && fallbackReachingGames.length > 0) {
    const counts = new Map<string, { eco: string; name: string; n: number }>();
    for (const g of fallbackReachingGames) {
      const cleaned = (g.openingName || '').trim();
      if (!cleaned) continue;
      const key = `${g.eco}|${cleaned}`;
      const prev = counts.get(key);
      if (prev) prev.n += 1;
      else counts.set(key, { eco: g.eco, name: cleaned, n: 1 });
    }
    const top = Array.from(counts.values()).sort((a, b) => b.n - a.n)[0];
    if (top) {
      const hierarchy = parseLichessOpeningHierarchy(top.name);
      return {
        eco: top.eco || null,
        name: isAr ? hierarchy.fullName.ar : hierarchy.fullName.en,
        parts: hierarchy.breadcrumb.map((b) => (isAr ? b.ar : b.en)),
        isStartPosition: false,
      };
    }
  }

  return {
    eco: null,
    name: isAr ? 'تفريع غير مصنّف بعد' : 'Unclassified Line',
    parts: [],
    isStartPosition: false,
  };
}

/**
 * Formats an average White-perspective centipawn evaluation cleanly (`+0.3`, `-1.1`, `0.0`).
 */
export function formatOpeningTreeEval(
  avgEvalAfterWhiteCp: number | null
): string {
  if (avgEvalAfterWhiteCp === null || !Number.isFinite(avgEvalAfterWhiteCp)) {
    return '—';
  }
  const pawns = avgEvalAfterWhiteCp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

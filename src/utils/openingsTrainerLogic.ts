import { Chess, Square } from 'chess.js';
import {
  AnalyzedMove,
  AppLanguage,
  MoveKind,
  PlayerColor,
} from '../types/chess';
import {
  BilingualText,
  OpeningCourse,
  OpeningLineKind,
  OpeningLineMeta,
  OpeningMoveNode,
  OpeningMoveStyle,
  PersonalOpeningPositionInsight,
} from '../data/openings/types';
import { evaluateMoveCoach } from './moveCoach';
import { narrateOpeningMove } from './openingCoachNarrative';
import { cpToWinPercentage } from './lilaFormulas';
import { getLichessOpeningsTrie } from './lichessOpeningsDb';
import {
  computeOnDemandCoachPv,
  evaluateRetryPositionDepth10,
  formatEvalText,
  RetryQuickEvalResult,
  StockfishMultiPvResult,
} from '../services/stockfishEngine';

export const OPENINGS_PROGRESS_STORAGE_KEY =
  'chessmind_openings_trainer_progress_v1';

export const INITIAL_CHESS_FEN = new Chess().fen();

// ============================================================================
// 1. Compiled Tree & Line Types
// ============================================================================

export interface ResolvedOpeningNode {
  id: string;
  uci: string;
  san: string;
  from: string;
  to: string;
  promotion?: string;
  ply: number; // 1-based
  moveNumber: number; // 1-based full move number
  color: PlayerColor;
  fenBefore: string;
  fenAfter: string;
  style: OpeningMoveStyle;
  explanation: BilingualText;
  branchChoiceSummary?: BilingualText;
  quizHint?: BilingualText;
  personalInsight?: PersonalOpeningPositionInsight;
  isPersonalChoiceOption?: boolean;
  isTrapPunishment?: boolean;
  lineMeta?: OpeningLineMeta;
  children: ResolvedOpeningNode[];
  descendantLineIds: string[];
}

export interface ResolvedOpeningLine {
  lineId: string;
  openingId: string;
  title: BilingualText;
  whiteSystemLabel: BilingualText;
  blackStyle: OpeningMoveStyle;
  summary: BilingualText;
  lineKind?: OpeningLineKind;
  trapWarning?: BilingualText;
  opponentMoveFrequencyPct?: number;
  personalFacedCount?: number;
  fullMoveCount: number;
  nodesPath: ResolvedOpeningNode[];
}

export interface CompiledOpeningCourse {
  course: OpeningCourse;
  roots: ResolvedOpeningNode[];
  lines: ResolvedOpeningLine[];
  lineById: Map<string, ResolvedOpeningLine>;
}

const STYLE_LABELS: Record<OpeningMoveStyle, BilingualText> = {
  aggressive: { ar: 'هجومية', en: 'Aggressive' },
  balanced: { ar: 'متوازنة', en: 'Balanced' },
  solid: { ar: 'دفاعية صلبة', en: 'Solid / Defensive' },
  positional: { ar: 'استراتيجية', en: 'Positional' },
  tactical: { ar: 'تكتيكية', en: 'Tactical' },
  flexible: { ar: 'مرنة', en: 'Flexible' },
};

export function getMoveStyleLabel(
  style: OpeningMoveStyle,
  language: AppLanguage
): string {
  return STYLE_LABELS[style]?.[language] ?? STYLE_LABELS.balanced[language];
}

/**
 * Compiles and strictly validates an OpeningCourse tree using `chess.js`.
 * Throws immediately if any node contains an illegal move or mismatched SAN/UCI.
 */
export function compileOpeningCourse(
  course: OpeningCourse
): CompiledOpeningCourse {
  const lines: ResolvedOpeningLine[] = [];
  const lineById = new Map<string, ResolvedOpeningLine>();

  function resolveBranch(
    nodes: readonly OpeningMoveNode[],
    fenBefore: string,
    ply: number,
    ancestors: ResolvedOpeningNode[]
  ): ResolvedOpeningNode[] {
    const resolvedList: ResolvedOpeningNode[] = [];

    for (const node of nodes) {
      const normalizedUci = node.uci.trim().toLowerCase();
      if (normalizedUci.length < 4) {
        throw new Error(
          `Invalid UCI "${node.uci}" on opening node "${node.id}" (${course.id})`
        );
      }

      const from = normalizedUci.slice(0, 2);
      const to = normalizedUci.slice(2, 4);
      const promotion =
        normalizedUci.length >= 5 ? normalizedUci[4] : undefined;

      const chess = new Chess(fenBefore);
      const moved = chess.move({
        from: from as Square,
        to: to as Square,
        promotion,
      });

      if (!moved) {
        throw new Error(
          `Illegal move "${node.san}" (${node.uci}) at ply ${ply} on node "${node.id}" (${course.id})`
        );
      }

      if (moved.san !== node.san) {
        throw new Error(
          `SAN mismatch on node "${node.id}": expected "${node.san}", chess.js produced "${moved.san}"`
        );
      }

      const color: PlayerColor = moved.color === 'w' ? 'white' : 'black';
      const fenAfter = chess.fen();

      const resolvedNode: ResolvedOpeningNode = {
        id: node.id,
        uci: normalizedUci,
        san: moved.san,
        from,
        to,
        promotion,
        ply,
        moveNumber: Math.ceil(ply / 2),
        color,
        fenBefore,
        fenAfter,
        style: node.style,
        explanation: node.explanation,
        branchChoiceSummary: node.branchChoiceSummary,
        quizHint: node.quizHint,
        personalInsight: node.personalInsight,
        isPersonalChoiceOption: node.isPersonalChoiceOption,
        isTrapPunishment: node.isTrapPunishment,
        lineMeta: node.lineMeta,
        children: [],
        descendantLineIds: [],
      };

      const nextAncestors = [...ancestors, resolvedNode];

      if (node.children && node.children.length > 0) {
        resolvedNode.children = resolveBranch(
          node.children,
          fenAfter,
          ply + 1,
          nextAncestors
        );
      }

      const lineIdsSet = new Set<string>();
      if (node.lineMeta) {
        lineIdsSet.add(node.lineMeta.lineId);
        const resolvedLine: ResolvedOpeningLine = {
          lineId: node.lineMeta.lineId,
          openingId: course.id,
          title: node.lineMeta.title,
          whiteSystemLabel: node.lineMeta.whiteSystemLabel,
          blackStyle: node.lineMeta.blackStyle,
          summary: node.lineMeta.summary,
          lineKind: node.lineMeta.lineKind,
          trapWarning: node.lineMeta.trapWarning,
          opponentMoveFrequencyPct: node.lineMeta.opponentMoveFrequencyPct,
          personalFacedCount: node.lineMeta.personalFacedCount,
          fullMoveCount: Math.ceil(nextAncestors.length / 2),
          nodesPath: nextAncestors,
        };
        lines.push(resolvedLine);
        lineById.set(resolvedLine.lineId, resolvedLine);
      }

      for (const child of resolvedNode.children) {
        for (const lid of child.descendantLineIds) {
          lineIdsSet.add(lid);
        }
      }
      resolvedNode.descendantLineIds = Array.from(lineIdsSet);

      resolvedList.push(resolvedNode);
    }

    return resolvedList;
  }

  const roots = resolveBranch(course.roots, INITIAL_CHESS_FEN, 1, []);
  return { course, roots, lines, lineById };
}

/**
 * Returns a spoiler-free conceptual hint for Quiz Mode (never revealing destination square or SAN).
 */
export function resolveNodeQuizHint(
  node: ResolvedOpeningNode,
  language: AppLanguage
): string {
  const custom = node.quizHint?.[language]?.trim();
  if (custom) return custom;

  const isAr = language === 'ar';
  try {
    const chess = new Chess(node.fenBefore);
    const piece = chess.get(node.from as Square);
    if (node.san.startsWith('O-O')) {
      return isAr
        ? 'أمّن ملكك بالتبييت وأشرك الرخ في اللعب.'
        : 'Safeguard your king by castling and activating your rook.';
    }
    if (piece?.type === 'n') {
      return isAr
        ? 'طوّر الحصان المظلّل لتحسين سيطرتك على الوسط.'
        : 'Develop the highlighted knight to increase your central control.';
    }
    if (piece?.type === 'b') {
      return isAr
        ? 'طوّر الفيل المظلّل على وتر نشط ومؤثر.'
        : 'Develop the highlighted bishop onto an active diagonal.';
    }
    if (piece?.type === 'r') {
      return isAr
        ? 'حرّك الرخ المظلّل لدعم خطتك الهجومية أو السيطرة على العمود.'
        : 'Activate the highlighted rook to support your flank or file plan.';
    }
    if (piece?.type === 'p') {
      return isAr
        ? 'ادفع البيدق المظلّل لتدعم هيكل الوسط أو تفتح خطوط قطعك.'
        : 'Advance the highlighted pawn to support your structure or open lines.';
    }
  } catch {
    // fallback below
  }

  return isAr
    ? 'حرّك القطعة المظلّلة لتكملة خطة الافتتاح.'
    : 'Move the highlighted piece to continue the opening plan.';
}

// ============================================================================
// 2. LocalStorage Progress Persistence
// ============================================================================

export interface CompletedLineRecord {
  openingId: string;
  lineId: string;
  completedAt: number;
  passCount: number;
}

export interface OpeningsTrainerProgress {
  version: 1;
  completedLines: Record<string, CompletedLineRecord>;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // ignore restricted storage
  }
  return null;
}

export function createEmptyOpeningsProgress(): OpeningsTrainerProgress {
  return {
    version: 1,
    completedLines: {},
  };
}

export function loadOpeningsProgress(
  storageLike?: StorageLike | null
): OpeningsTrainerProgress {
  const storage =
    storageLike !== undefined ? storageLike : getDefaultStorage();
  if (!storage) return createEmptyOpeningsProgress();

  try {
    const raw = storage.getItem(OPENINGS_PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyOpeningsProgress();
    const parsed = JSON.parse(raw) as Partial<OpeningsTrainerProgress>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.completedLines ||
      typeof parsed.completedLines !== 'object'
    ) {
      return createEmptyOpeningsProgress();
    }

    const sanitized: Record<string, CompletedLineRecord> = {};
    for (const [lineId, rec] of Object.entries(parsed.completedLines)) {
      if (
        rec &&
        typeof rec === 'object' &&
        typeof rec.lineId === 'string' &&
        typeof rec.openingId === 'string'
      ) {
        sanitized[lineId] = {
          openingId: rec.openingId,
          lineId: rec.lineId,
          completedAt:
            typeof rec.completedAt === 'number' && Number.isFinite(rec.completedAt)
              ? rec.completedAt
              : Date.now(),
          passCount:
            typeof rec.passCount === 'number' && rec.passCount > 0
              ? Math.floor(rec.passCount)
              : 1,
        };
      }
    }

    return {
      version: 1,
      completedLines: sanitized,
    };
  } catch {
    return createEmptyOpeningsProgress();
  }
}

export function markOpeningLineCompleted(
  openingId: string,
  lineId: string,
  storageLike?: StorageLike | null
): OpeningsTrainerProgress {
  const storage =
    storageLike !== undefined ? storageLike : getDefaultStorage();
  const current = loadOpeningsProgress(storage);
  const existing = current.completedLines[lineId];
  const next: OpeningsTrainerProgress = {
    version: 1,
    completedLines: {
      ...current.completedLines,
      [lineId]: {
        openingId,
        lineId,
        completedAt: Date.now(),
        passCount: existing ? existing.passCount + 1 : 1,
      },
    },
  };

  try {
    storage?.setItem(OPENINGS_PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

/**
 * Removes completed-line records belonging to a specific opening course ID
 * (used when replacing or deleting the single active adopted course without touching built-in courses).
 */
export function clearOpeningCourseProgress(
  openingId: string,
  storageLike?: StorageLike | null
): OpeningsTrainerProgress {
  const storage =
    storageLike !== undefined ? storageLike : getDefaultStorage();
  const current = loadOpeningsProgress(storage);
  const filtered: Record<string, CompletedLineRecord> = {};
  for (const [lineId, rec] of Object.entries(current.completedLines)) {
    if (rec.openingId !== openingId) {
      filtered[lineId] = rec;
    }
  }
  const next: OpeningsTrainerProgress = {
    version: 1,
    completedLines: filtered,
  };
  try {
    storage?.setItem(OPENINGS_PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function isOpeningLineCompleted(
  progress: OpeningsTrainerProgress,
  lineId: string
): boolean {
  return Boolean(progress.completedLines[lineId]);
}

export function computeCourseProgress(
  lines: readonly ResolvedOpeningLine[],
  progress: OpeningsTrainerProgress
): { completedCount: number; totalCount: number; percentage: number } {
  const totalCount = lines.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  let completedCount = 0;
  for (const line of lines) {
    if (isOpeningLineCompleted(progress, line.lineId)) {
      completedCount++;
    }
  }
  const percentage = Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}

// ============================================================================
// 3. Auto What-If Mode Evaluators (In-Tree + Stockfish + Local MoveCoach)
// ============================================================================

export function lookupTreeReplyMove(
  children: readonly ResolvedOpeningNode[],
  uci: string
): ResolvedOpeningNode | null {
  const normalized = uci.trim().toLowerCase();
  return children.find((c) => c.uci.toLowerCase() === normalized) ?? null;
}

export interface WhatIfEvaluationOutput {
  verdict: 'playable' | 'weak';
  explanation: string;
  bestReplyUci: string;
  bestReplySan: string;
  evalText: string;
  cpAfterWhite: number;
  mateAfterWhite: number | null;
  opponentCpLoss: number;
  isFallbackEngine?: boolean;
}

function uciToSanSafe(fen: string, uci: string): string {
  if (!fen || !uci || uci.length < 4) return uci;
  try {
    const c = new Chess(fen);
    const m = c.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
    return m ? m.san : uci;
  } catch {
    return uci;
  }
}

function detectMoveKindAndPiece(
  fenBefore: string,
  moveUci: string
): { pieceInvolved: string; moveKind: MoveKind } {
  try {
    const c = new Chess(fenBefore);
    const m = c.move({
      from: moveUci.slice(0, 2) as Square,
      to: moveUci.slice(2, 4) as Square,
      promotion: moveUci.length >= 5 ? moveUci[4] : undefined,
    });
    if (m) {
      const moveKind: MoveKind = m.promotion
        ? 'promotion'
        : m.flags.includes('k') || m.flags.includes('q')
        ? 'castling'
        : c.inCheck()
        ? 'check'
        : m.captured
        ? 'capture'
        : 'quiet';
      return { pieceInvolved: m.piece, moveKind };
    }
  } catch {
    // fallback
  }
  return { pieceInvolved: 'p', moveKind: 'quiet' };
}

/**
 * Generates an opening-specific weakness reason when `evaluateMoveCoach` falls back to generic prose
 * (e.g., early King walk, premature Queen sortie, repeated piece move, or weakening flank pawn push).
 */
function buildSpecificWeakOpeningReason(params: {
  fenBefore: string;
  fenAfter: string;
  moveUci: string;
  moveSan: string;
  bestReplySan: string;
  language: AppLanguage;
  fallbackExplanation: string;
}): string {
  const {
    fenBefore,
    fenAfter,
    moveUci,
    moveSan,
    bestReplySan,
    language,
    fallbackExplanation,
  } = params;
  const isAr = language === 'ar';
  const punishClauseAr = bestReplySan
    ? ` ويمكنك معاقبتها فوراً بنقلة ${bestReplySan}.`
    : '.';
  const punishClauseEn = bestReplySan
    ? ` You can punish it right away with ${bestReplySan}.`
    : '.';

  try {
    const beforeChess = new Chess(fenBefore);
    const from = moveUci.slice(0, 2) as Square;
    const to = moveUci.slice(2, 4) as Square;
    const promotion = moveUci.length >= 5 ? moveUci[4] : undefined;
    const moveObj = beforeChess.move({ from, to, promotion });

    if (moveObj) {
      // 1. Immediate loss of castling / early king walk
      if (
        moveObj.piece === 'k' &&
        !moveObj.flags.includes('k') &&
        !moveObj.flags.includes('q')
      ) {
        return isAr
          ? `نقلة ضعيفة (${moveSan}) تُفقد الملك حق التبييت وتُعرّضه للخطر في الوسط${punishClauseAr}`
          : `Weak move (${moveSan}) that forfeits castling rights and leaves the king exposed in the center${punishClauseEn}`;
      }

      // 2. Moved piece can be captured immediately for material gain
      const afterChess = new Chess(fenAfter);
      const immediateCaps = afterChess
        .moves({ verbose: true })
        .filter((m) => m.to === to && Boolean(m.captured));
      if (immediateCaps.length > 0 && bestReplySan.includes('x')) {
        return isAr
          ? `نقلة ضعيفة (${moveSan}) تترك قطعة أو بيدقاً عرضة للكسب المباشر${punishClauseAr}`
          : `Weak move (${moveSan}) that drops material directly${punishClauseEn}`;
      }

      // 3. Premature queen sortie or moving a piece without aiding development
      if (moveObj.piece === 'q') {
        return isAr
          ? `نقلة ضعيفة (${moveSan}) تُخرج الوزير مبكراً وتُسبّب تأخراً في الانتشار وتضييعاً للوقت${punishClauseAr}`
          : `Weak move (${moveSan}) bringing the queen out too early and falling behind in development${punishClauseEn}`;
      }

      // 4. Weakening flank / king-shelter pawn push (f3, g4, h4, b4, a4, etc.)
      if (moveObj.piece === 'p') {
        const file = to[0];
        if (file === 'f' || file === 'g' || file === 'h') {
          return isAr
            ? `نقلة ضعيفة (${moveSan}) تُضعف مربعات مهمة وغطاء الملك دون مساعدة في الانتشار${punishClauseAr}`
            : `Weak move (${moveSan}) that weakens key squares and king safety without aiding development${punishClauseEn}`;
        }
        return isAr
          ? `نقلة ضعيفة (${moveSan}) تُبطئ الانتشار وتُضعف مربعات مهمة في الوسط${punishClauseAr}`
          : `Weak move (${moveSan}) that delays development and weakens important central squares${punishClauseEn}`;
      }

      // 5. Passive or retreating minor/rook move losing tempo
      return isAr
        ? `نقلة ضعيفة (${moveSan}) تُسبّب تأخراً في الانتشار وتمنحك المبادرة في الوسط${punishClauseAr}`
        : `Weak move (${moveSan}) that loses valuable development tempo and hands you the initiative${punishClauseEn}`;
    }
  } catch {
    // use fallback
  }

  return fallbackExplanation;
}

/**
 * Pure classifier for Auto What-If Mode when the opponent plays a move outside the opening data.
 * Delegates weak moves (>1.2 pawns loss or advantage for user) to ChessMind's local `evaluateMoveCoach`.
 */
export function classifyWhatIfEngineEvaluation(params: {
  fenBefore: string;
  fenAfter: string;
  moveUci: string;
  moveSan: string;
  ply: number;
  moveNumber: number;
  userColor: PlayerColor;
  language: AppLanguage;
  beforeEval: StockfishMultiPvResult | null;
  afterEval: StockfishMultiPvResult;
}): WhatIfEvaluationOutput {
  const {
    fenBefore,
    fenAfter,
    moveUci,
    moveSan,
    ply,
    moveNumber,
    userColor,
    language,
    beforeEval,
    afterEval,
  } = params;
  const isAr = language === 'ar';

  const oppColor: PlayerColor = userColor === 'black' ? 'white' : 'black';
  const oppSign = oppColor === 'white' ? 1 : -1;

  const cpBeforeWhite =
    beforeEval?.mate !== undefined && beforeEval.mate !== 0
      ? beforeEval.mate > 0
        ? 10000
        : -10000
      : beforeEval?.cp ?? 25;

  const cpAfterWhite =
    afterEval.mate !== undefined && afterEval.mate !== 0
      ? afterEval.mate > 0
        ? 10000
        : -10000
      : afterEval.cp ?? 0;

  const mateBeforeWhite =
    beforeEval?.mate !== undefined && beforeEval.mate !== 0
      ? beforeEval.mate
      : null;
  const mateAfterWhite =
    afterEval.mate !== undefined && afterEval.mate !== 0
      ? afterEval.mate
      : null;

  const oppCpBefore = cpBeforeWhite * oppSign;
  const oppCpAfter = cpAfterWhite * oppSign;
  const opponentCpLoss = Math.max(0, oppCpBefore - oppCpAfter);

  const isForcedMateForUser =
    mateAfterWhite !== null && mateAfterWhite * oppSign < 0;

  // Weak threshold: > 1.2 pawns advantage for the user (<= -120 cp for opponent)
  // OR > 1.2 pawns evaluation drop by the opponent OR allowing forced mate
  const isWeak =
    isForcedMateForUser || oppCpAfter <= -120 || opponentCpLoss >= 120;

  const bestReplyUci = (
    afterEval.bestMoveUci ||
    afterEval.pvLineUci?.[0] ||
    ''
  )
    .trim()
    .toLowerCase();
  const bestReplySan = bestReplyUci
    ? uciToSanSafe(fenAfter, bestReplyUci)
    : '';
  const evalText = formatEvalText(cpAfterWhite, mateAfterWhite);

  if (!isWeak) {
    const replyIdea =
      bestReplyUci && bestReplySan
        ? narrateOpeningMove({
            fenBefore: fenAfter,
            uci: bestReplyUci,
            san: bestReplySan,
            ply: ply + 1,
            moverColor: userColor,
            userColor,
            prevMoveSan: moveSan,
            prevMoveUci: moveUci,
            pvUci: afterEval.pvLineUci,
          }).explanation[language]
        : '';

    const explanation = isAr
      ? bestReplySan
        ? `نقلة ممكنة خارج خط الدرس (${evalText}). الرد العملي المقترح هو ${bestReplySan}: ${replyIdea}`
        : `نقلة ممكنة خارج خط الدرس (${evalText}).`
      : bestReplySan
      ? `Playable sideline outside the main lesson (${evalText}). A practical reply is ${bestReplySan}: ${replyIdea}`
      : `Playable sideline outside the main lesson (${evalText}).`;

    return {
      verdict: 'playable',
      explanation,
      bestReplyUci,
      bestReplySan,
      evalText,
      cpAfterWhite,
      mateAfterWhite,
      opponentCpLoss,
      isFallbackEngine: afterEval.isFallback,
    };
  }

  // Weak move -> delegate to ChessMind's local MoveCoach logic!
  const { pieceInvolved, moveKind } = detectMoveKindAndPiece(
    fenBefore,
    moveUci
  );
  const winBefore = cpToWinPercentage(oppCpBefore);
  const winAfter = cpToWinPercentage(oppCpAfter);
  const winLoss = Math.max(12, Number((winBefore - winAfter).toFixed(1)));
  const bestWhiteUci = beforeEval?.bestMoveUci || '';
  const bestWhiteSan = bestWhiteUci
    ? uciToSanSafe(fenBefore, bestWhiteUci)
    : undefined;

  const syntheticMove: AnalyzedMove = {
    ply,
    moveNumber,
    color: oppColor,
    isUserMove: false,
    san: moveSan,
    uci: moveUci,
    fenBefore,
    fenAfter,
    cpBefore: cpBeforeWhite,
    cpAfter: cpAfterWhite,
    mateBefore: mateBeforeWhite,
    mateAfter: mateAfterWhite,
    cpLoss: Math.min(1000, Math.max(120, opponentCpLoss)),
    winBefore,
    winAfter,
    winLoss,
    accuracy: 40,
    classification:
      isForcedMateForUser || opponentCpLoss >= 220 || oppCpAfter <= -200
        ? 'Blunder'
        : 'Mistake',
    evalSource: afterEval.isFallback ? 'Fallback Engine' : 'Stockfish WASM',
    bestMoveUci: bestWhiteUci || undefined,
    bestMoveSan: bestWhiteSan,
    opponentBestResponseUci: bestReplyUci || undefined,
    opponentBestResponseSan: bestReplySan || undefined,
    pvLineUci: beforeEval?.pvLineUci,
    replyPvLineUci: afterEval.pvLineUci,
    clockSeconds: null,
    timeSpentSeconds: null,
    phase: 'opening',
    pieceInvolved,
    moveKind,
    isForced: false,
    isTheory: false,
  };

  const coachResult = evaluateMoveCoach({
    move: syntheticMove,
    userColor: userColor === 'black' ? 'b' : 'w',
    language,
    evalPerspectiveColor: 'white',
    replyPvUci: afterEval.pvLineUci,
    bestPvUci: beforeEval?.pvLineUci,
  });

  const explanation =
    coachResult.reasonCategory !== 'fallback'
      ? coachResult.explanation
      : buildSpecificWeakOpeningReason({
          fenBefore,
          fenAfter,
          moveUci,
          moveSan,
          bestReplySan,
          language,
          fallbackExplanation: coachResult.explanation,
        });

  return {
    verdict: 'weak',
    explanation,
    bestReplyUci,
    bestReplySan,
    evalText,
    cpAfterWhite,
    mateAfterWhite,
    opponentCpLoss,
    isFallbackEngine: afterEval.isFallback,
  };
}

function raceWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  fallbackValue: T
): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallbackValue);
      }
    }, timeoutMs);

    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallbackValue);
        }
      });
  });
}

/**
 * Evaluates an off-tree opponent move using the app's offline Stockfish worker
 * with strict mobile-friendly latency bounds (~2-3s max).
 */
export async function evaluateOffTreeWhatIfMove(params: {
  fenBefore: string;
  fenAfter: string;
  moveUci: string;
  moveSan: string;
  ply: number;
  moveNumber: number;
  userColor: PlayerColor;
  language: AppLanguage;
}): Promise<WhatIfEvaluationOutput> {
  const { fenBefore, fenAfter } = params;

  // Evaluate position AFTER opponent's move first (gives both punishment move + score)
  const afterEval = await raceWithTimeout<StockfishMultiPvResult | null>(
    computeOnDemandCoachPv(fenAfter, 11),
    2300,
    null
  );

  // Quick baseline eval BEFORE opponent's move (cached in memory across retries)
  const beforeEval = await raceWithTimeout<StockfishMultiPvResult | null>(
    computeOnDemandCoachPv(fenBefore, 10),
    700,
    null
  );

  let resolvedAfter: StockfishMultiPvResult;
  if (afterEval && (afterEval.bestMoveUci || afterEval.cp !== undefined || afterEval.mate !== undefined)) {
    resolvedAfter = afterEval;
  } else {
    // Lightweight legal fallback if worker timed out on a constrained device
    const c = new Chess(fenAfter);
    const firstLegal = c.moves({ verbose: true })[0];
    const fallbackUci = firstLegal
      ? `${firstLegal.from}${firstLegal.to}${firstLegal.promotion ?? ''}`
      : '';
    resolvedAfter = {
      bestMoveUci: fallbackUci,
      cp: 0,
      pvLineUci: fallbackUci ? [fallbackUci] : [],
      alternativeGoodMovesUci: [],
      isFallback: true,
    };
  }

  return classifyWhatIfEngineEvaluation({
    ...params,
    beforeEval,
    afterEval: resolvedAfter,
  });
}

// ============================================================================
// 3B. Multi-Move Interactive What-If Sandbox Continuation (Unlimited Plies)
// ============================================================================

export interface WhatIfContinuationOutput {
  /** Stockfish's best reply for the opponent (White), or null if the user's move ended the game */
  opponentReply: {
    uci: string;
    san: string;
    fenBefore: string;
    fenAfter: string;
  } | null;
  /** True when the user's own move lost >= 110cp or allowed forced mate */
  userMoveWasMistake: boolean;
  /** Combined concise coach summary */
  coachExplanation: string;
  /** Message shown right after the user's move while waiting for user to press "Next" (or drag a White piece) */
  afterUserMoveExplanation: string;
  /** Message shown AFTER user clicks "Next" and Stockfish plays White's move on the board */
  afterOpponentReplyExplanation: string;
  /** Formatted evaluation right after the user's move (White perspective) */
  evalAfterUserText: string;
  /** Formatted evaluation after opponent's reply (White perspective, e.g. "-1.4", "+0.2", "#2") */
  evalText: string;
  cpAfterWhite: number;
  mateAfterWhite: number | null;
  /** Best suggested next move for the user (Black) after opponent's reply (drawn as blue arrow) */
  suggestedUserMoveUci: string;
  suggestedUserMoveSan: string;
  isGameOver: boolean;
  isFallbackEngine?: boolean;
}

function tryApplyUciOnChess(
  chess: Chess,
  uci: string
): { uci: string; san: string } | null {
  const norm = (uci || '').trim().toLowerCase();
  if (norm.length < 4) return null;
  try {
    const mv = chess.move({
      from: norm.slice(0, 2) as Square,
      to: norm.slice(2, 4) as Square,
      promotion: norm.length >= 5 ? norm[4] : undefined,
    });
    if (!mv) return null;
    return {
      uci: `${mv.from}${mv.to}${mv.promotion || ''}`.toLowerCase(),
      san: mv.san,
    };
  } catch {
    return null;
  }
}

/**
 * Pure deterministic builder for continuing a multi-move What-If exploration after the user
 * plays a move (or asks Stockfish to play the opponent's best move).
 * - Evaluates if the user's move had a clear error (>= 110cp loss or allowed mate) via local `evaluateMoveCoach`.
 * - Plays Stockfish's best opponent move and extracts the next suggested move for the user.
 */
export function buildWhatIfContinuationEvaluation(params: {
  fenBeforeUser?: string;
  fenAfterUser: string;
  userMoveUci?: string;
  userMoveSan?: string;
  userPly: number;
  userColor: PlayerColor;
  language: AppLanguage;
  knownCpBeforeWhite?: number;
  knownMateBeforeWhite?: number | null;
  knownBestUserMoveUci?: string;
  beforeUserEval?: StockfishMultiPvResult | null;
  afterUserEval: StockfishMultiPvResult;
  afterOppReplyEval?: StockfishMultiPvResult | null;
}): WhatIfContinuationOutput {
  const {
    fenBeforeUser,
    fenAfterUser,
    userMoveUci,
    userMoveSan,
    userPly,
    userColor,
    language,
    knownCpBeforeWhite,
    knownMateBeforeWhite,
    knownBestUserMoveUci,
    beforeUserEval,
    afterUserEval,
    afterOppReplyEval,
  } = params;
  const isAr = language === 'ar';

  // 1. Terminal position check immediately after user's move
  const afterUserChess = new Chess(fenAfterUser);
  if (afterUserChess.isGameOver() || afterUserChess.moves().length === 0) {
    const isMate = afterUserChess.isCheckmate();
    const matedTurn = afterUserChess.turn();
    const cpAfterWhite = isMate ? (matedTurn === 'w' ? -10000 : 10000) : 0;
    const mateAfterWhite = isMate ? (matedTurn === 'w' ? -1 : 1) : null;
    const terminalEvalText = formatEvalText(cpAfterWhite, mateAfterWhite);
    const terminalExplanation = isMate
      ? isAr
        ? 'كش مات! انتهى هذا التفريع بفوز حاسم.'
        : 'Checkmate! This variation ends decisively.'
      : isAr
      ? 'انتهى هذا التفريع بالتعادل.'
      : 'This variation ends in a draw.';
    return {
      opponentReply: null,
      userMoveWasMistake: false,
      coachExplanation: terminalExplanation,
      afterUserMoveExplanation: terminalExplanation,
      afterOpponentReplyExplanation: terminalExplanation,
      evalAfterUserText: terminalEvalText,
      evalText: terminalEvalText,
      cpAfterWhite,
      mateAfterWhite,
      suggestedUserMoveUci: '',
      suggestedUserMoveSan: '',
      isGameOver: true,
      isFallbackEngine: afterUserEval.isFallback,
    };
  }

  // 2. Apply Stockfish's best reply for the opponent (White)
  const oppChess = new Chess(fenAfterUser);
  const rawOppCandidate =
    afterUserEval.bestMoveUci || afterUserEval.pvLineUci?.[0] || '';
  let appliedOpp = tryApplyUciOnChess(oppChess, rawOppCandidate);
  if (!appliedOpp) {
    const firstLegal = oppChess.moves({ verbose: true })[0];
    if (firstLegal) {
      oppChess.move(firstLegal);
      appliedOpp = {
        uci: `${firstLegal.from}${firstLegal.to}${firstLegal.promotion || ''}`.toLowerCase(),
        san: firstLegal.san,
      };
    }
  }

  if (!appliedOpp) {
    const noMoveEvalText = formatEvalText(
      afterUserEval.cp ?? 0,
      afterUserEval.mate ?? null
    );
    const noMoveMsg = isAr
      ? 'لا توجد نقلات قانونية إضافية في هذا الموقف.'
      : 'No further legal moves are available in this position.';
    return {
      opponentReply: null,
      userMoveWasMistake: false,
      coachExplanation: noMoveMsg,
      afterUserMoveExplanation: noMoveMsg,
      afterOpponentReplyExplanation: noMoveMsg,
      evalAfterUserText: noMoveEvalText,
      evalText: noMoveEvalText,
      cpAfterWhite: afterUserEval.cp ?? 0,
      mateAfterWhite: afterUserEval.mate ?? null,
      suggestedUserMoveUci: '',
      suggestedUserMoveSan: '',
      isGameOver: true,
      isFallbackEngine: afterUserEval.isFallback,
    };
  }

  const opponentReply = {
    uci: appliedOpp.uci,
    san: appliedOpp.san,
    fenBefore: fenAfterUser,
    fenAfter: oppChess.fen(),
  };

  // 3. Check whether the user's own move had a clear mistake (>= 110cp drop or allowed mate)
  const cpBeforeWhite =
    knownMateBeforeWhite !== undefined &&
    knownMateBeforeWhite !== null &&
    knownMateBeforeWhite !== 0
      ? knownMateBeforeWhite > 0
        ? 10000
        : -10000
      : knownCpBeforeWhite !== undefined
      ? knownCpBeforeWhite
      : beforeUserEval?.mate !== undefined && beforeUserEval.mate !== 0
      ? beforeUserEval.mate > 0
        ? 10000
        : -10000
      : beforeUserEval?.cp ?? 0;

  const mateAfterUserWhite =
    afterUserEval.mate !== undefined && afterUserEval.mate !== 0
      ? afterUserEval.mate
      : null;
  const cpAfterUserWhite =
    mateAfterUserWhite !== null
      ? mateAfterUserWhite > 0
        ? 10000
        : -10000
      : afterUserEval.cp ?? 0;

  const userSign = userColor === 'black' ? -1 : 1;
  const userCpBefore = cpBeforeWhite * userSign;
  const userCpAfter = cpAfterUserWhite * userSign;
  const userCpLoss = userMoveUci ? Math.max(0, userCpBefore - userCpAfter) : 0;
  const userAllowedMate =
    Boolean(userMoveUci) &&
    mateAfterUserWhite !== null &&
    mateAfterUserWhite * userSign < 0;
  const userMoveWasMistake =
    Boolean(userMoveUci) && (userAllowedMate || userCpLoss >= 110);

  let userMistakeExplanation = '';
  if (userMoveWasMistake && fenBeforeUser && userMoveUci && userMoveSan) {
    const { pieceInvolved, moveKind } = detectMoveKindAndPiece(
      fenBeforeUser,
      userMoveUci
    );
    const winBefore = cpToWinPercentage(userCpBefore);
    const winAfter = cpToWinPercentage(userCpAfter);
    const winLoss = Math.max(12, Number((winBefore - winAfter).toFixed(1)));
    const bestUserUci = knownBestUserMoveUci || beforeUserEval?.bestMoveUci || '';
    const bestUserSan = bestUserUci
      ? uciToSanSafe(fenBeforeUser, bestUserUci)
      : undefined;

    const syntheticUserMove: AnalyzedMove = {
      ply: userPly,
      moveNumber: Math.ceil(userPly / 2),
      color: userColor,
      isUserMove: true,
      san: userMoveSan,
      uci: userMoveUci,
      fenBefore: fenBeforeUser,
      fenAfter: fenAfterUser,
      cpBefore: cpBeforeWhite,
      cpAfter: cpAfterUserWhite,
      mateBefore: knownMateBeforeWhite ?? null,
      mateAfter: mateAfterUserWhite,
      cpLoss: Math.min(1000, Math.max(110, userCpLoss)),
      winBefore,
      winAfter,
      winLoss,
      accuracy: 40,
      classification:
        userAllowedMate || userCpLoss >= 220 ? 'Blunder' : 'Mistake',
      evalSource: afterUserEval.isFallback ? 'Fallback Engine' : 'Stockfish WASM',
      bestMoveUci: bestUserUci || undefined,
      bestMoveSan: bestUserSan,
      opponentBestResponseUci: opponentReply.uci,
      opponentBestResponseSan: opponentReply.san,
      pvLineUci: beforeUserEval?.pvLineUci,
      replyPvLineUci: afterUserEval.pvLineUci,
      clockSeconds: null,
      timeSpentSeconds: null,
      phase: userPly <= 18 ? 'opening' : 'middlegame',
      pieceInvolved,
      moveKind,
      isForced: false,
      isTheory: false,
    };

    const coachRes = evaluateMoveCoach({
      move: syntheticUserMove,
      userColor: userColor === 'black' ? 'b' : 'w',
      language,
      evalPerspectiveColor: 'white',
      replyPvUci: afterUserEval.pvLineUci,
      bestPvUci: beforeUserEval?.pvLineUci,
    });
    userMistakeExplanation = coachRes.explanation;
  }

  // 4. Resolve next suggested move for the user (Black) after Stockfish's White reply
  const evalAfterUserText = formatEvalText(
    cpAfterUserWhite,
    mateAfterUserWhite
  );
  const afterUserMoveExplanation = userMoveWasMistake
    ? isAr
      ? `${userMistakeExplanation} اضغط «تقدم / تكملة» ليلعب المحرك رد الأبيض، أو اسحب أي قطعة للأبيض لتجربة نقلة أخرى.`
      : `${userMistakeExplanation} Press "Next" for Stockfish's White reply, or drag any White piece to test another move.`
    : isAr
    ? `${
        userMoveSan ? `لعبت ${userMoveSan} (التقييم: ${evalAfterUserText}) — ` : ''
      }جهّز المحرك رد الأبيض. اضغط «تقدم / تكملة» لتنفيذه، أو حرّك أي قطعة للأبيض بنفسك.`
    : `${
        userMoveSan ? `You played ${userMoveSan} (Eval: ${evalAfterUserText}) — ` : ''
      }Stockfish prepared White's reply. Press "Next" to play it, or move any White piece yourself.`;

  if (oppChess.isGameOver() || oppChess.moves().length === 0) {
    const isMate = oppChess.isCheckmate();
    const matedTurn = oppChess.turn();
    const finalCpWhite = isMate ? (matedTurn === 'w' ? -10000 : 10000) : 0;
    const finalMateWhite = isMate ? (matedTurn === 'w' ? -1 : 1) : null;
    const evalText = formatEvalText(finalCpWhite, finalMateWhite);
    const terminalMsg = isMate
      ? isAr
        ? `لعب المحرك ${opponentReply.san} — كش مات!`
        : `Stockfish played ${opponentReply.san} — checkmate!`
      : isAr
      ? `لعب المحرك ${opponentReply.san} — انتهى الموقف بالتعادل.`
      : `Stockfish played ${opponentReply.san} — draw.`;

    return {
      opponentReply,
      userMoveWasMistake,
      coachExplanation: userMistakeExplanation
        ? `${userMistakeExplanation} ${terminalMsg}`
        : terminalMsg,
      afterUserMoveExplanation,
      afterOpponentReplyExplanation: terminalMsg,
      evalAfterUserText,
      evalText,
      cpAfterWhite: finalCpWhite,
      mateAfterWhite: finalMateWhite,
      suggestedUserMoveUci: '',
      suggestedUserMoveSan: '',
      isGameOver: true,
      isFallbackEngine: afterOppReplyEval?.isFallback ?? afterUserEval.isFallback,
    };
  }

  const nextCandidateUcis = [
    afterOppReplyEval?.bestMoveUci || '',
    afterOppReplyEval?.pvLineUci?.[0] || '',
    afterUserEval.pvLineUci?.[1] || '',
  ].filter(Boolean);

  let suggestedUserMoveUci = '';
  let suggestedUserMoveSan = '';
  for (const cand of nextCandidateUcis) {
    const probe = new Chess(opponentReply.fenAfter);
    const ok = tryApplyUciOnChess(probe, cand);
    if (ok) {
      suggestedUserMoveUci = ok.uci;
      suggestedUserMoveSan = ok.san;
      break;
    }
  }
  if (!suggestedUserMoveUci) {
    const fallbackFirst = oppChess.moves({ verbose: true })[0];
    if (fallbackFirst) {
      suggestedUserMoveUci = `${fallbackFirst.from}${fallbackFirst.to}${fallbackFirst.promotion || ''}`.toLowerCase();
      suggestedUserMoveSan = fallbackFirst.san;
    }
  }

  const hasAfterOppScore =
    afterOppReplyEval !== null &&
    afterOppReplyEval !== undefined &&
    (afterOppReplyEval.cp !== undefined ||
      (afterOppReplyEval.mate !== undefined && afterOppReplyEval.mate !== 0));

  const finalMateWhite = hasAfterOppScore
    ? afterOppReplyEval!.mate !== undefined && afterOppReplyEval!.mate !== 0
      ? afterOppReplyEval!.mate
      : null
    : mateAfterUserWhite;
  const finalCpWhite =
    finalMateWhite !== null
      ? finalMateWhite > 0
        ? 10000
        : -10000
      : hasAfterOppScore
      ? afterOppReplyEval!.cp ?? cpAfterUserWhite
      : cpAfterUserWhite;

  const evalText = formatEvalText(finalCpWhite, finalMateWhite);

  // 5. Compose clear, concise coach explanation
  const coachExplanation = userMoveWasMistake
    ? isAr
      ? `${userMistakeExplanation} ردّ المحرك بنقلة ${opponentReply.san} (${evalText})${
          suggestedUserMoveSan
            ? ` — أفضل متابعة مقترحة لك الآن هي ${suggestedUserMoveSan}.`
            : '.'
        }`
      : `${userMistakeExplanation} Stockfish replied with ${opponentReply.san} (${evalText})${
          suggestedUserMoveSan
            ? ` — your best suggested follow-up now is ${suggestedUserMoveSan}.`
            : '.'
        }`
    : isAr
    ? `${userMoveSan ? `لعبت ${userMoveSan}، و` : ''}ردّ المحرك بأفضل نقلة للأبيض ${opponentReply.san} (التقييم: ${evalText}).${
        suggestedUserMoveSan
          ? ` أفضل رد مقترح لك الآن هو ${suggestedUserMoveSan} (السهم الأزرق).`
          : ''
      }`
    : `${userMoveSan ? `You played ${userMoveSan}, and ` : ''}Stockfish replied with White's best move ${opponentReply.san} (Eval: ${evalText}).${
        suggestedUserMoveSan
          ? ` Your best suggested reply now is ${suggestedUserMoveSan} (blue arrow).`
          : ''
      }`;

  const afterOpponentReplyExplanation = isAr
    ? `لعب المحرك ${opponentReply.san} (التقييم: ${evalText}).${
        suggestedUserMoveSan
          ? ` أفضل رد مقترح للأسود هو ${suggestedUserMoveSan} (السهم الأزرق).`
          : ''
      }`
    : `Stockfish played ${opponentReply.san} (Eval: ${evalText}).${
        suggestedUserMoveSan
          ? ` Best suggested reply for Black is ${suggestedUserMoveSan} (blue arrow).`
          : ''
      }`;

  return {
    opponentReply,
    userMoveWasMistake,
    coachExplanation,
    afterUserMoveExplanation,
    afterOpponentReplyExplanation,
    evalAfterUserText,
    evalText,
    cpAfterWhite: finalCpWhite,
    mateAfterWhite: finalMateWhite,
    suggestedUserMoveUci,
    suggestedUserMoveSan,
    isGameOver: false,
    isFallbackEngine: afterOppReplyEval?.isFallback ?? afterUserEval.isFallback,
  };
}

/**
 * Async Stockfish continuation helper for multi-move interactive What-If Mode.
 * Evaluates the user's move, finds and applies Stockfish's best opponent reply,
 * and computes the next suggested move for the user with fast mobile-friendly timeouts.
 */
export async function continueWhatIfAfterUserMove(params: {
  fenBeforeUser?: string;
  fenAfterUser: string;
  userMoveUci?: string;
  userMoveSan?: string;
  userPly: number;
  userColor: PlayerColor;
  language: AppLanguage;
  knownCpBeforeWhite?: number;
  knownMateBeforeWhite?: number | null;
  knownBestUserMoveUci?: string;
}): Promise<WhatIfContinuationOutput> {
  const { fenBeforeUser, fenAfterUser, knownCpBeforeWhite } = params;

  // Fast exit on terminal positions (checkmate/draw) without spinning up engine
  try {
    const checkTerminal = new Chess(fenAfterUser);
    if (checkTerminal.isGameOver() || checkTerminal.moves().length === 0) {
      return buildWhatIfContinuationEvaluation({
        ...params,
        afterUserEval: {
          bestMoveUci: '',
          cp: 0,
          pvLineUci: [],
          alternativeGoodMovesUci: [],
        },
      });
    }
  } catch {
    // proceed
  }

  // 1. Ask Stockfish for opponent's best reply + evaluation of user's move
  const afterUserRaw = await raceWithTimeout<StockfishMultiPvResult | null>(
    computeOnDemandCoachPv(fenAfterUser, 11),
    1700,
    null
  );

  // 2. Quick baseline eval BEFORE user's move only when not already known from the previous step
  const beforeUserEval =
    knownCpBeforeWhite === undefined && fenBeforeUser && params.userMoveUci
      ? await raceWithTimeout<StockfishMultiPvResult | null>(
          computeOnDemandCoachPv(fenBeforeUser, 10),
          650,
          null
        )
      : null;

  let resolvedAfterUser: StockfishMultiPvResult;
  if (afterUserRaw && (afterUserRaw.bestMoveUci || afterUserRaw.pvLineUci?.length)) {
    resolvedAfterUser = afterUserRaw;
  } else {
    const c = new Chess(fenAfterUser);
    const firstLegal = c.moves({ verbose: true })[0];
    const fallbackUci = firstLegal
      ? `${firstLegal.from}${firstLegal.to}${firstLegal.promotion || ''}`
      : '';
    resolvedAfterUser = {
      bestMoveUci: fallbackUci,
      cp: knownCpBeforeWhite ?? 0,
      pvLineUci: fallbackUci ? [fallbackUci] : [],
      alternativeGoodMovesUci: [],
      isFallback: true,
    };
  }

  // 3. Determine resulting FEN after Stockfish's White reply and compute Black's next best suggested move
  let afterOppReplyEval: StockfishMultiPvResult | null = null;
  try {
    const oppChess = new Chess(fenAfterUser);
    const oppCand =
      resolvedAfterUser.bestMoveUci || resolvedAfterUser.pvLineUci?.[0] || '';
    const applied = tryApplyUciOnChess(oppChess, oppCand);
    if (applied && !oppChess.isGameOver() && oppChess.moves().length > 0) {
      afterOppReplyEval = await raceWithTimeout<StockfishMultiPvResult | null>(
        computeOnDemandCoachPv(oppChess.fen(), 11),
        1400,
        null
      );
    }
  } catch {
    afterOppReplyEval = null;
  }

  return buildWhatIfContinuationEvaluation({
    ...params,
    beforeUserEval,
    afterUserEval: resolvedAfterUser,
    afterOppReplyEval,
  });
}

// ============================================================================
// 4. Smart Quiz Mode Mistake Classification
// ============================================================================

export type QuizMistakeKind = 'playable_not_learned' | 'wrong_weak';

export interface QuizMistakeAssessment {
  kind: QuizMistakeKind;
  message: string;
}

export const QUIZ_MISTAKE_MESSAGES: Record<
  AppLanguage,
  {
    playableNotLearned: string;
    wrongWeak: string;
  }
> = {
  ar: {
    playableNotLearned: 'نقلة ممكنة، لكن مش ده اللي اتعلمته، حاول مجدداً',
    wrongWeak: 'نقلة خاطئة تضعف موقفك في الافتتاح — حاول مجدداً',
  },
  en: {
    playableNotLearned:
      "Playable move, but that's not the line you learned — try again",
    wrongWeak: 'Incorrect move that weakens your position — try again',
  },
};

/**
 * Classifies an unexpected user move during Quiz Mode into either:
 * - `'playable_not_learned'`: sound chess move (another opening branch, Lichess book move, or small Stockfish loss <= 85cp)
 * - `'wrong_weak'`: inaccurate/blunder move causing significant evaluation loss
 */
export async function classifyQuizUserMistake(params: {
  expectedNode: ResolvedOpeningNode;
  siblingNodes: readonly ResolvedOpeningNode[];
  prefixSanBeforeMove: readonly string[];
  playedUci: string;
  playedSan: string;
  userColor: PlayerColor;
  language: AppLanguage;
  evalFn?: (fen: string) => Promise<RetryQuickEvalResult | null>;
}): Promise<QuizMistakeAssessment> {
  const {
    expectedNode,
    siblingNodes,
    prefixSanBeforeMove,
    playedUci,
    playedSan,
    userColor,
    language,
    evalFn = evaluateRetryPositionDepth10,
  } = params;

  const dict = QUIZ_MISTAKE_MESSAGES[language];
  const normalizedPlayed = playedUci.trim().toLowerCase();

  // 1. Fast check: Is it another valid branch inside our opening tree?
  if (
    siblingNodes.some((node) => node.uci.toLowerCase() === normalizedPlayed)
  ) {
    return {
      kind: 'playable_not_learned',
      message: dict.playableNotLearned,
    };
  }

  // 2. Fast check: Is it a known sound opening move in the local Lichess openings trie?
  try {
    const trie = getLichessOpeningsTrie();
    if (
      trie.isPrefixInTree([...prefixSanBeforeMove, playedSan])
    ) {
      return {
        kind: 'playable_not_learned',
        message: dict.playableNotLearned,
      };
    }
  } catch {
    // ignore if trie is not hydrated yet
  }

  // 3. Fast offline Stockfish check (Depth 10, capped at ~2s)
  let fenAfterPlayed = '';
  try {
    const chess = new Chess(expectedNode.fenBefore);
    const moved = chess.move({
      from: normalizedPlayed.slice(0, 2) as Square,
      to: normalizedPlayed.slice(2, 4) as Square,
      promotion:
        normalizedPlayed.length >= 5 ? normalizedPlayed[4] : undefined,
    });
    if (!moved) {
      return { kind: 'wrong_weak', message: dict.wrongWeak };
    }
    fenAfterPlayed = chess.fen();
  } catch {
    return { kind: 'wrong_weak', message: dict.wrongWeak };
  }

  const afterEval = await raceWithTimeout<RetryQuickEvalResult | null>(
    evalFn(fenAfterPlayed),
    1800,
    null
  );
  const beforeEval = await raceWithTimeout<RetryQuickEvalResult | null>(
    evalFn(expectedNode.fenBefore),
    700,
    null
  );

  if (!afterEval) {
    // Conservative fallback if engine failed to respond
    return { kind: 'wrong_weak', message: dict.wrongWeak };
  }

  const userSign = userColor === 'black' ? -1 : 1;
  const userCpBefore = (beforeEval?.cpWhite ?? (userColor === 'black' ? 25 : -25)) * userSign;
  const userCpAfter = afterEval.cpWhite * userSign;
  const userCpLoss = Math.max(0, userCpBefore - userCpAfter);
  const matedAgainstUser =
    afterEval.mateWhite !== null && afterEval.mateWhite * userSign < 0;

  if (!matedAgainstUser && userCpLoss <= 85 && userCpAfter >= -130) {
    return {
      kind: 'playable_not_learned',
      message: dict.playableNotLearned,
    };
  }

  return {
    kind: 'wrong_weak',
    message: dict.wrongWeak,
  };
}

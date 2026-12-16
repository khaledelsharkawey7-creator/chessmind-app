import { Chess } from 'chess.js';
import { AnalyzedMove, AppLanguage } from '../types/chess';

export interface RetryMistakeItem {
  index: number; // 0-based order
  ply: number;
  moveNumber: number;
  color: 'white' | 'black';
  userColor: 'w' | 'b';
  fenBefore: string;
  actualUci: string;
  actualSan: string;
  bestMoveUci: string;
  bestMoveSan: string;
  alternativeGoodMovesUci: string[];
  cpBeforeWhite: number;
  mateBeforeWhite: number | null;
}

export type RetryFastMatchResult =
  | 'best'
  | 'same_mistake'
  | 'alternative_known'
  | 'needs_engine_eval';

export type RetryFeedbackStatus =
  | 'idle'
  | 'checking'
  | 'solved_best'
  | 'solved_alternative'
  | 'revealed_answer'
  | 'same_mistake'
  | 'wrong';

export const RETRY_I18N: Record<
  AppLanguage,
  {
    entryButton: (count: number) => string;
    emptyPill: string;
    entryDisabledTooltip: string;
    bannerTitle: string;
    progressLabel: (current: number, total: number) => string;
    promptText: (actualSan: string) => string;
    checkingMove: string;
    calculatingBestMove: string;
    feedbackBest: (bestSan: string) => string;
    feedbackSameMistake: string;
    feedbackGoodAlternative: (bestSan: string) => string;
    feedbackWrong: string;
    feedbackRevealed: (bestSan: string) => string;
    hintNotice: (fromSquare: string) => string;
    buttons: {
      hint: string;
      showAnswer: string;
      nextMistake: string;
      finish: string;
      exit: string;
      returnToAnalysis: string;
    };
    completionTitle: string;
    completionSummary: (solved: number, total: number) => string;
    completionPerfect: string;
  }
> = {
  ar: {
    entryButton: (count) => `صحّح أخطاءك (${count})`,
    emptyPill: 'لا توجد أخطاء للتصحيح',
    entryDisabledTooltip: 'لا توجد أخطاء للاعب قابلة للتصحيح في هذه المباراة',
    bannerTitle: 'وضع تصحيح الأخطاء التفاعلي',
    progressLabel: (current, total) => `خطأ ${current} من ${total}`,
    promptText: (actualSan) =>
      `أخطأت هنا في المباراة (لعبت ${actualSan}) — حاول إيجاد النقلة الأفضل على الرقعة.`,
    checkingMove: 'جاري تقييم نقلتك...',
    calculatingBestMove: 'جاري حساب أفضل نقلة عبر Stockfish...',
    feedbackBest: (bestSan) =>
      bestSan ? `أحسنت! وجدت النقلة الأفضل (${bestSan}).` : 'أحسنت! وجدت النقلة الأفضل.',
    feedbackSameMistake:
      'هذه نفس النقلة الخاطئة التي لعبتها في المباراة! جرّب نقلة أخرى.',
    feedbackGoodAlternative: (bestSan) =>
      bestSan
        ? `بديل جيد! يحافظ على الموقف (الأفضل كان ${bestSan}).`
        : 'بديل جيد! يحافظ على الموقف.',
    feedbackWrong: 'ليست الدقيقة هنا — حاول مرة أخرى أو استخدم تلميحاً.',
    feedbackRevealed: (bestSan) =>
      bestSan
        ? `الحل الأفضل في هذا الموقف هو ${bestSan}.`
        : 'تم عرض الحل الأفضل في هذا الموقف.',
    hintNotice: (fromSquare) => `تلميح: حرّك القطعة الموجودة في المربع ${fromSquare}.`,
    buttons: {
      hint: 'تلميح',
      showAnswer: 'اعرض الحل',
      nextMistake: 'الخطأ التالي',
      finish: 'عرض النتيجة',
      exit: 'إنهاء',
      returnToAnalysis: 'العودة للتحليل',
    },
    completionTitle: 'اكتملت جلسة التصحيح!',
    completionSummary: (solved, total) =>
      `أكملت تصحيح ${solved} من ${total} أخطاء في هذه المباراة!`,
    completionPerfect: 'أداء ممتاز — وجدت الحل الدقيق في كل المواقف!',
  },
  en: {
    entryButton: (count) => `Retry Mistakes (${count})`,
    emptyPill: 'No mistakes to retry',
    entryDisabledTooltip: 'No player mistakes available to retry in this game',
    bannerTitle: 'Interactive Retry Mistakes Mode',
    progressLabel: (current, total) => `Mistake ${current} of ${total}`,
    promptText: (actualSan) =>
      `You slipped here in the game (played ${actualSan}) — find a better move on the board.`,
    checkingMove: 'Evaluating your move...',
    calculatingBestMove: 'Computing best move with Stockfish...',
    feedbackBest: (bestSan) =>
      bestSan ? `Well done! You found the best move (${bestSan}).` : 'Well done! You found the best move.',
    feedbackSameMistake:
      "That's the same mistake you played in the game! Try another move.",
    feedbackGoodAlternative: (bestSan) =>
      bestSan
        ? `Good alternative! Keeps the position solid (best was ${bestSan}).`
        : 'Good alternative! Keeps the position solid.',
    feedbackWrong: 'Not quite right here — try again or use a hint.',
    feedbackRevealed: (bestSan) =>
      bestSan
        ? `The best move here is ${bestSan}.`
        : 'Shown the best move for this position.',
    hintNotice: (fromSquare) => `Hint: try moving the piece on ${fromSquare}.`,
    buttons: {
      hint: 'Hint',
      showAnswer: 'Show Answer',
      nextMistake: 'Next Mistake',
      finish: 'See Summary',
      exit: 'Exit Retry',
      returnToAnalysis: 'Return to Analysis',
    },
    completionTitle: 'Retry Session Complete!',
    completionSummary: (solved, total) =>
      `You corrected ${solved} of ${total} mistakes in this game!`,
    completionPerfect: 'Flawless session — you solved every single mistake!',
  },
};

function uciToSanSafe(fen: string, uci: string): string {
  if (!fen || !uci || uci.length < 4) return uci;
  try {
    const chess = new Chess(fen);
    const mv = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
    return mv ? mv.san : uci;
  } catch {
    return uci;
  }
}

export function applyUciMoveToFen(fen: string, uci: string): { fenAfter: string; san: string } | null {
  if (!fen || !uci || uci.length < 4) return null;
  try {
    const chess = new Chess(fen);
    const mv = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length >= 5 ? uci[4] : undefined,
    });
    if (!mv) return null;
    return { fenAfter: chess.fen(), san: mv.san };
  } catch {
    return null;
  }
}

function sanToUciSafe(fen: string, san: string): string {
  if (!fen || !san) return '';
  try {
    const chess = new Chess(fen);
    const mv = chess.move(san);
    return mv ? `${mv.from}${mv.to}${mv.promotion ?? ''}`.toLowerCase() : '';
  } catch {
    return '';
  }
}

function isValidFenSafe(fen: string): boolean {
  if (!fen) return false;
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

const RETRYABLE_CLASSIFICATION_KEYS = new Set<string>([
  'mistake',
  'blunder',
  'missed',
  'missed_opportunity',
  'missedopportunity',
  'missed opportunity',
  'missed_win',
  'missedwin',
  'missed win',
  '?',
  '??',
]);

/**
 * Case-insensitively matches all mistake, blunder, and missed-opportunity classification variants.
 */
export function isRetryableMistakeClassification(classification: unknown): boolean {
  if (typeof classification !== 'string') return false;
  const normalized = classification.trim().toLowerCase();
  return RETRYABLE_CLASSIFICATION_KEYS.has(normalized);
}

/**
 * Collects all chronological user Mistake / Blunder / MissedOpportunity plies eligible for Retry Mode.
 * Never drops a user mistake solely because precomputed bestMoveUci is missing — Retry Mode will
 * lazily resolve the best move via Stockfish when needed so N always matches the user's mistake count.
 */
export function collectUserRetryMistakes(
  moves: AnalyzedMove[],
  userColor: 'w' | 'b' | null,
  gameEvalPerspectiveColor: 'white' | 'black' = 'white'
): RetryMistakeItem[] {
  if (userColor === null || !moves || moves.length === 0) return [];

  const whiteSign = gameEvalPerspectiveColor === 'white' ? 1 : -1;
  const items: RetryMistakeItem[] = [];

  for (const move of moves) {
    const moverColor: 'w' | 'b' = move.color === 'white' ? 'w' : 'b';
    const isUsersPly = move.color ? moverColor === userColor : Boolean(move.isUserMove);
    if (!isUsersPly) continue;

    const isMistakeOrBlunder = isRetryableMistakeClassification(move.classification);
    const isMissedOpportunity =
      move.mateBefore !== null &&
      move.mateBefore !== undefined &&
      move.mateBefore > 0 &&
      (move.mateAfter === null || move.mateAfter === undefined || move.mateAfter <= 0) &&
      move.winLoss >= 10;
    if (!isMistakeOrBlunder && !isMissedOpportunity) continue;

    if (!isValidFenSafe(move.fenBefore)) continue;

    const actualUci = (move.uci || '').trim().toLowerCase();
    let bestUci = (move.bestMoveUci || '').trim().toLowerCase();
    if (bestUci.length < 4 && move.pvLineUci && move.pvLineUci.length > 0) {
      bestUci = (move.pvLineUci[0] || '').trim().toLowerCase();
    }
    if (bestUci.length < 4 && move.bestMoveSan) {
      bestUci = sanToUciSafe(move.fenBefore, move.bestMoveSan);
    }

    let resolvedBestUci = '';
    let resolvedBestSan = '';
    if (bestUci.length >= 4 && bestUci !== actualUci) {
      const appliedBest = applyUciMoveToFen(move.fenBefore, bestUci);
      if (appliedBest) {
        resolvedBestUci = bestUci;
        resolvedBestSan =
          move.bestMoveSan || appliedBest.san || uciToSanSafe(move.fenBefore, bestUci);
      }
    }

    const altList = (move.alternativeGoodMovesUci || [])
      .map((u) => u.trim().toLowerCase())
      .filter((u) => u.length >= 4 && u !== actualUci);

    items.push({
      index: items.length,
      ply: move.ply,
      moveNumber: move.moveNumber,
      color: move.color,
      userColor,
      fenBefore: move.fenBefore,
      actualUci,
      actualSan: move.san,
      bestMoveUci: resolvedBestUci,
      bestMoveSan: resolvedBestSan,
      alternativeGoodMovesUci: altList,
      cpBeforeWhite: move.cpBefore * whiteSign,
      mateBeforeWhite:
        move.mateBefore !== null && move.mateBefore !== undefined && move.mateBefore !== 0
          ? move.mateBefore * whiteSign
          : null,
    });
  }

  return items;
}

/**
 * Fast synchronous classification before optionally calling Stockfish Depth 10.
 */
export function classifyRetryCandidateFast(params: {
  item: RetryMistakeItem;
  candidateUci: string;
}): RetryFastMatchResult {
  const candidate = (params.candidateUci || '').trim().toLowerCase();
  if (!candidate || candidate.length < 4) return 'needs_engine_eval';
  if (params.item.bestMoveUci.length >= 4 && candidate === params.item.bestMoveUci) {
    return 'best';
  }
  if (candidate === params.item.actualUci) return 'same_mistake';
  if (params.item.alternativeGoodMovesUci.includes(candidate)) {
    return 'alternative_known';
  }
  return 'needs_engine_eval';
}

/**
 * Compares candidate move evaluation against best move evaluation from the mover's perspective.
 * Accepts candidate if within 0.6 pawns (60 cp) of bestMove and not blundering a forced mate.
 */
export function evaluateRetryEngineComparison(params: {
  moverColor: 'w' | 'b';
  bestEvalWhiteCp: number;
  bestMateWhite: number | null;
  candidateEvalWhiteCp: number;
  candidateMateWhite: number | null;
  toleranceCp?: number;
}): 'good_alternative' | 'wrong' {
  const {
    moverColor,
    bestEvalWhiteCp,
    bestMateWhite,
    candidateEvalWhiteCp,
    candidateMateWhite,
    toleranceCp = 60,
  } = params;
  const sign = moverColor === 'w' ? 1 : -1;

  const bestMateMover =
    bestMateWhite !== null && bestMateWhite !== 0 ? bestMateWhite * sign : null;
  const candMateMover =
    candidateMateWhite !== null && candidateMateWhite !== 0
      ? candidateMateWhite * sign
      : null;

  // Candidate allows opponent forced mate while best did not
  if (candMateMover !== null && candMateMover < 0 && (bestMateMover === null || bestMateMover > 0)) {
    return 'wrong';
  }

  // Both deliver forced mate for mover
  if (bestMateMover !== null && bestMateMover > 0) {
    if (candMateMover !== null && candMateMover > 0) {
      return 'good_alternative';
    }
    return 'wrong';
  }

  // Candidate delivers forced mate for mover
  if (candMateMover !== null && candMateMover > 0) {
    return 'good_alternative';
  }

  // Best escapes opponent mate, candidate also escapes -> compare cp
  const bestMoverCp = bestEvalWhiteCp * sign;
  const candMoverCp = candidateEvalWhiteCp * sign;
  const lossCp = bestMoverCp - candMoverCp;

  return lossCp <= toleranceCp ? 'good_alternative' : 'wrong';
}

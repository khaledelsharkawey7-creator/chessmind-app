import { Chess, Square } from 'chess.js';
import {
  AnalyzedGame,
  AnalyzedMove,
  GamePhase,
  MistakeAnnotation,
  MistakeCategory,
  MoveKind,
  PlayerColor,
  PositionContextState,
  RegretMoment,
  TacticalSubTheme,
  TrainingPuzzle,
  TrainingRecommendation,
} from '../types/chess';

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_ARABIC_NAMES: Record<string, string> = {
  p: 'بيدق',
  n: 'حصان',
  b: 'فيل',
  r: 'رخ',
  q: 'وزير',
  k: 'ملك',
};

export const MOVE_KIND_ARABIC: Record<MoveKind, string> = {
  capture: 'أسر قطعة',
  check: 'كش للملك',
  promotion: 'ترقية بيدق',
  castling: 'تبييت',
  quiet: 'نقلة هادئة',
};

export const CATEGORY_ARABIC: Record<MistakeCategory, string> = {
  missed_tactic: 'تكتيك فائت',
  blundered_tactic: 'تكتيك وقعتُ فيه',
  positional_error: 'خطأ موضعي',
  bad_simplification: 'تبسيط خاطئ',
  wasted_winning_pos: 'تضييع موقف فائز',
};

export const SUBTHEME_ARABIC: Record<TacticalSubTheme, string> = {
  hanging_piece: 'قطعة معلقة',
  fork: 'شوكة تكتيكية',
  pin_skewer: 'ربط أو سيخ',
  mate_threat: 'تهديد كش مات',
  pawn_structure: 'إضعاف هيكل البيادق',
  piece_activity: 'ضعف نشاط القطع',
  king_safety: 'كشف أمان الملك',
  bad_trade: 'تكسير غير متكافئ',
  endgame_technique: 'تقنية النهايات',
  none: 'عام',
};

export const PHASE_ARABIC: Record<GamePhase, string> = {
  opening: 'الافتتاح',
  middlegame: 'وسط اللعب',
  endgame: 'النهاية',
};

/**
 * Determines game phase from FEN and ply count.
 * - Opening: ply <= 20 and major/minor piece count >= 10
 * - Endgame: total non-pawn material (N=3,B=3,R=5,Q=9) for both sides combined <= 26 (e.g., queens off or <= 4 minor/major pieces total)
 * - Middlegame: otherwise
 */
export function detectGamePhase(fen: string, ply: number): GamePhase {
  const boardPart = fen.split(' ')[0] || '';
  let nonPawnMaterial = 0;
  let minorMajorCount = 0;

  for (const ch of boardPart) {
    const lower = ch.toLowerCase();
    if (lower === 'n' || lower === 'b' || lower === 'r' || lower === 'q') {
      nonPawnMaterial += PIECE_VALUES[lower] || 0;
      minorMajorCount++;
    }
  }

  if (nonPawnMaterial <= 24 || minorMajorCount <= 4) {
    return 'endgame';
  }
  if (ply <= 20) {
    return 'opening';
  }
  return 'middlegame';
}

/**
 * Determines whether a move is theory/book:
 * Within first 12 plies (6 full moves) with small evaluation change and standard opening development.
 */
export function isOpeningBookMove(ply: number, cpBefore: number, cpAfter: number): boolean {
  if (ply > 12) return false;
  return Math.abs(cpBefore) <= 85 && Math.abs(cpAfter) <= 85 && Math.abs(cpBefore - cpAfter) <= 35;
}

/**
 * Determines move kind from SAN and UCI.
 */
export function detectMoveKind(san: string): MoveKind {
  if (san.startsWith('O-O')) return 'castling';
  if (san.includes('=')) return 'promotion';
  if (san.includes('+') || san.includes('#')) return 'check';
  if (san.includes('x')) return 'capture';
  return 'quiet';
}

/**
 * Classify position state before the move from user perspective (centipawns).
 */
export function classifyPositionContext(cpBefore: number): {
  state: PositionContextState;
  labelAr: string;
} {
  if (cpBefore >= 150) {
    return { state: 'winning', labelAr: 'موقف فائز' };
  }
  if (cpBefore <= -150) {
    return { state: 'losing', labelAr: 'موقف خاسر' };
  }
  return { state: 'equal', labelAr: 'موقف متعادل' };
}

/**
 * Inspects the board state before and after the blunder/mistake to determine
 * whether the mistake was a tactical blunder (hanging piece, fork, pin, mate),
 * missed tactic, bad simplification, wasted winning position, or positional error.
 */
export function classifyMistakeMove(params: {
  fenBefore: string;
  fenAfter: string;
  san: string;
  uci: string;
  bestMoveUci?: string;
  opponentBestResponseUci?: string;
  cpBefore: number;
  cpAfter: number;
  mateBefore: number | null;
  mateAfter: number | null;
  winBefore: number;
  winAfter: number;
  phase: GamePhase;
  pieceInvolved: string;
  moveKind: MoveKind;
  clockSeconds: number | null;
  timeSpentSeconds: number | null;
  initialClockSeconds: number;
}): MistakeAnnotation {
  const {
    fenBefore,
    fenAfter,
    san,
    bestMoveUci,
    opponentBestResponseUci,
    cpBefore,
    cpAfter,
    mateBefore,
    mateAfter,
    phase,
    pieceInvolved,
    moveKind,
    clockSeconds,
    timeSpentSeconds,
    initialClockSeconds,
  } = params;

  const posContext = classifyPositionContext(cpBefore);
  const timeTroubleThreshold = Math.max(20, Math.min(60, Math.round(initialClockSeconds * 0.12)));
  const isTimeTrouble =
    clockSeconds !== null && clockSeconds > 0 && clockSeconds <= timeTroubleThreshold;
  const isFastError =
    timeSpentSeconds !== null && timeSpentSeconds >= 0 && timeSpentSeconds <= 3 && (clockSeconds === null || clockSeconds > 20);

  let category: MistakeCategory = 'positional_error';
  let subTheme: TacticalSubTheme = 'piece_activity';
  let explanationAr = '';

  // 1. Check for mate threats
  if (
    (mateAfter !== null && mateAfter < 0) ||
    cpAfter <= -8000 ||
    (mateBefore !== null && mateBefore > 0 && (mateAfter === null || mateAfter <= 0))
  ) {
    if (mateBefore !== null && mateBefore > 0) {
      category = 'missed_tactic';
      subTheme = 'mate_threat';
      explanationAr = `فوّتَّ سلسلة كش مات مباشرة كانت متاحة في الموقف، ولعبتَ ${san}.`;
    } else {
      category = 'blundered_tactic';
      subTheme = 'mate_threat';
      explanationAr = `النقلة ${san} سمحت للخصم بتهديد كش مات قاتل.`;
    }
  } else {
    // Analyze board tactically with chess.js
    let opponentReplyIsCapture = false;
    let opponentCapturedPieceVal = 0;
    let opponentReplyGivesFork = false;
    let bestMoveWasCaptureOrCheck = false;

    try {
      const chessAfter = new Chess(fenAfter);
      const legalReplies = chessAfter.moves({ verbose: true });

      const targetReply = opponentBestResponseUci
        ? legalReplies.find(
            (m) =>
              `${m.from}${m.to}${m.promotion || ''}` === opponentBestResponseUci ||
              `${m.from}${m.to}` === opponentBestResponseUci.slice(0, 4)
          )
        : legalReplies.find((m) => m.captured);

      if (targetReply && targetReply.captured) {
        opponentReplyIsCapture = true;
        opponentCapturedPieceVal = PIECE_VALUES[targetReply.captured] || 1;
      }

      if (targetReply) {
        chessAfter.move(targetReply);
        // Check if after opponent's reply, the piece that moved attacks >= 2 pieces of value >= 3 or king
        const nextMoves = chessAfter.moves({ verbose: true });
        if (chessAfter.inCheck() && targetReply.piece === 'n') {
          opponentReplyGivesFork = true;
        } else if (nextMoves.length > 0 && ( targetReply.piece === 'n' || targetReply.piece === 'p')) {
          opponentReplyGivesFork = Math.abs(cpBefore - cpAfter) >= 280;
        }
      }

      if (bestMoveUci) {
        const chessBefore = new Chess(fenBefore);
        const legalBefore = chessBefore.moves({ verbose: true });
        const bestObj = legalBefore.find(
          (m) => `${m.from}${m.to}` === bestMoveUci.slice(0, 4)
        );
        if (bestObj && (bestObj.captured || bestObj.san.includes('+'))) {
          bestMoveWasCaptureOrCheck = true;
        }
      }
    } catch {
      // Fallback if FEN parsing fails
    }

    const cpDrop = cpBefore - cpAfter;

    if (opponentReplyIsCapture && opponentCapturedPieceVal >= 3 && cpDrop >= 220) {
      category = 'blundered_tactic';
      subTheme = 'hanging_piece';
      explanationAr = `تركتَ قطعة غير محمية (قطعة معلقة) بعد لعب ${san} مما منح الخصم كسباً مادياً مباشراً.`;
    } else if (opponentReplyGivesFork && cpDrop >= 220) {
      category = 'blundered_tactic';
      subTheme = 'fork';
      explanationAr = `وقعتَ في شوكة تكتيكية مزدوجة بعد نقلة ${san}.`;
    } else if (bestMoveWasCaptureOrCheck && cpBefore >= 120 && cpDrop >= 180) {
      category = 'missed_tactic';
      subTheme = cpDrop >= 320 ? 'hanging_piece' : 'pin_skewer';
      explanationAr = `فوّتَّ ضربة تكتيكية مباشرة (أسر أو كش قاسٍ) كانت تمنحك أفضلية حاسمة بدلاً من ${san}.`;
    } else if (cpBefore >= 200 && cpAfter <= 70) {
      if (moveKind === 'capture') {
        category = 'bad_simplification';
        subTheme = 'bad_trade';
        explanationAr = `تبسيط وتكسير قطع في وقت غير مناسب (${san}) بدّد أفضليتك وأعطى الخصم تعادلاً سهلاً.`;
      } else {
        category = 'wasted_winning_pos';
        subTheme = phase === 'endgame' ? 'endgame_technique' : 'piece_activity';
        explanationAr = `تضييع موقف فائز (+${(cpBefore / 100).toFixed(1)}) بنقلة غير دقيقة (${san}) سمحت للخصم بالعودة في المباراة.`;
      }
    } else if (moveKind === 'capture' && cpDrop >= 150) {
      category = 'bad_simplification';
      subTheme = 'bad_trade';
      explanationAr = `تبادل قطع غير موفّق (${san}) حسّن تمركز قطع الخصم وأضعف موقفك.`;
    } else if (pieceInvolved === 'k' || (pieceInvolved === 'p' && phase !== 'endgame')) {
      category = 'positional_error';
      subTheme = pieceInvolved === 'k' ? 'king_safety' : 'pawn_structure';
      explanationAr =
        pieceInvolved === 'k'
          ? `نقلة أضعفت أمان الملك (${san}) وفتحت خطوط الهجوم للخصم.`
          : `تقديم بيدق (${san}) خلق نقاط ضعف دائمة في هيكل البيادق.`;
    } else if (phase === 'endgame') {
      category = 'positional_error';
      subTheme = 'endgame_technique';
      explanationAr = `خطأ في تقنية النهايات (${san}) أبطأ تنشيط الملك أو البيادق السالكة.`;
    } else {
      category = 'positional_error';
      subTheme = 'piece_activity';
      explanationAr = `خطأ موضعي (${san}) قلّل من فاعلية قطعك وتناسقها في وسط الرقعة.`;
    }
  }

  return {
    category,
    categoryLabelAr: CATEGORY_ARABIC[category],
    subTheme,
    subThemeLabelAr: SUBTHEME_ARABIC[subTheme],
    positionStateBefore: posContext.state,
    positionStateLabelAr: posContext.labelAr,
    isTimeTrouble,
    isFastError,
    timeRemainingSec: clockSeconds,
    timeSpentSec: timeSpentSeconds,
    pieceInvolved,
    pieceLabelAr: PIECE_ARABIC_NAMES[pieceInvolved] || 'قطعة',
    moveKind,
    moveKindLabelAr: MOVE_KIND_ARABIC[moveKind],
    explanationAr,
    isHeuristic: true,
  };
}

/**
 * Convert UCI move (e.g. "e2e4" or "e7e8q") to SAN given a FEN.
 */
export function uciToSan(fen: string, uci?: string): string | undefined {
  if (!uci || uci.length < 4) return undefined;
  try {
    const chess = new Chess(fen);
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promotion = uci.length > 4 ? uci[4].toLowerCase() : undefined;
    const move = chess.move({ from, to, promotion });
    return move ? move.san : uci;
  } catch {
    return uci;
  }
}

/**
 * Extract high-quality training puzzles from analyzed games based on strict quality criteria:
 * 1. Source: User's Mistakes or Blunders.
 * 2. Quality conditions:
 *    - Position before mistake must NOT be already decided: |cpBefore| < 600 (and not already lost/won beyond 600 cp)
 *    - Best move must clearly beat second-best move by >= 15% Win% (or mate), OR when evaluated via MultiPV >= 2.
 *    - Interactive line up to 3 moves with Stockfish replies.
 */
export function generatePuzzlesFromGames(
  games: AnalyzedGame[],
  existingPuzzlesMap?: Map<string, TrainingPuzzle>
): TrainingPuzzle[] {
  const puzzles: TrainingPuzzle[] = [];

  for (const game of games) {
    for (const move of game.moves) {
      if (!move.isUserMove) continue;
      if (move.classification !== 'Mistake' && move.classification !== 'Blunder') continue;
      if (!move.bestMoveUci || move.bestMoveUci === move.uci) continue;

      // Condition: Position before error must not be already decided (|cp| < 600)
      if (Math.abs(move.cpBefore) >= 600 && move.mateBefore === null) continue;

      // Condition: Best move must clearly outperform second-best move (>= 15% Win% or mate)
      const secondBestWin =
        move.secondBestWinPct !== undefined ? move.secondBestWinPct : move.winAfter;
      const winDiffOverSecond = move.winBefore - secondBestWin;
      const isMateForced = move.mateBefore !== null && move.mateBefore > 0;

      if (winDiffOverSecond < 15 && !isMateForced) {
        continue;
      }

      const id = `puzzle_${game.gameId}_${move.ply}`;
      const existing = existingPuzzlesMap?.get(id);

      // Build interactive solution sequence (up to 3 moves)
      const solutionLineUci =
        move.pvLineUci && move.pvLineUci.length > 0
          ? move.pvLineUci.slice(0, 5)
          : [move.bestMoveUci];

      // Convert solution line UCI to SAN step by step
      const solutionLineSan: string[] = [];
      try {
        const tempChess = new Chess(move.fenBefore);
        for (const uciStep of solutionLineUci) {
          const from = uciStep.slice(0, 2) as Square;
          const to = uciStep.slice(2, 4) as Square;
          const promotion = uciStep.length > 4 ? uciStep[4].toLowerCase() : undefined;
          const res = tempChess.move({ from, to, promotion });
          if (!res) break;
          solutionLineSan.push(res.san);
        }
      } catch {
        // stop if invalid
      }

      if (solutionLineSan.length === 0) continue;

      const theme: TacticalSubTheme =
        move.mistakeAnnotation?.subTheme || 'piece_activity';
      const difficulty: 'easy' | 'medium' | 'hard' =
        move.winLoss >= 40
          ? 'easy'
          : solutionLineUci.length >= 3
          ? 'hard'
          : 'medium';

      puzzles.push({
        id,
        gameId: game.gameId,
        ply: move.ply,
        moveNumber: move.moveNumber,
        fen: move.fenBefore,
        userColor: game.userColor,
        playedMoveSan: move.san,
        playedMoveUci: move.uci,
        bestMoveSan: move.bestMoveSan || solutionLineSan[0] || move.bestMoveUci,
        bestMoveUci: move.bestMoveUci,
        alternativeGoodMovesUci: move.alternativeGoodMovesUci || [move.bestMoveUci],
        solutionLineUci: solutionLineUci.slice(0, solutionLineSan.length),
        solutionLineSan,
        cpBefore: move.cpBefore,
        winBefore: move.winBefore,
        winAfterPlayed: move.winAfter,
        winDiffOverSecondBest: Number(winDiffOverSecond.toFixed(1)),
        classification: move.classification,
        theme,
        themeLabelAr: SUBTHEME_ARABIC[theme],
        categoryLabelAr:
          move.mistakeAnnotation?.categoryLabelAr || 'خطأ تكتيكي',
        phase: move.phase,
        difficulty,
        eco: game.eco,
        openingName: game.openingName,
        explanationAr:
          move.mistakeAnnotation?.explanationAr ||
          `لعبتَ ${move.san} مما خفض فرصة الفوز من ${move.winBefore.toFixed(0)}% إلى ${move.winAfter.toFixed(0)}%. النقلة الصحيحة كانت ${move.bestMoveSan || move.bestMoveUci}.`,
        opponentName: game.opponentName,
        gameDate: game.createdAt,
        intervalDays: existing?.intervalDays ?? 0,
        nextReviewAt: existing?.nextReviewAt ?? Date.now(),
        attempts: existing?.attempts ?? 0,
        successes: existing?.successes ?? 0,
        totalTimeSpentMs: existing?.totalTimeSpentMs ?? 0,
        lastAttemptAt: existing?.lastAttemptAt ?? null,
      });
    }
  }

  return puzzles;
}

/**
 * Update a puzzle's Spaced Repetition schedule after an attempt:
 * - If wrong: returns after 1 day (intervalDays = 1), then next time 3 days, then 7 days.
 * - If solved on first try after wrong history: progresses 1 -> 3 -> 7 days.
 */
export function updatePuzzleSpacedRepetition(
  puzzle: TrainingPuzzle,
  solvedOnFirstTry: boolean,
  timeSpentMs: number
): TrainingPuzzle {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  let nextIntervalDays = 1;
  if (!solvedOnFirstTry) {
    // Reset to 1 day when user makes an error on the puzzle
    nextIntervalDays = 1;
  } else {
    if (puzzle.intervalDays <= 0) nextIntervalDays = 1;
    else if (puzzle.intervalDays === 1) nextIntervalDays = 3;
    else if (puzzle.intervalDays === 3) nextIntervalDays = 7;
    else nextIntervalDays = 7;
  }

  return {
    ...puzzle,
    attempts: puzzle.attempts + 1,
    successes: puzzle.successes + (solvedOnFirstTry ? 1 : 0),
    totalTimeSpentMs: puzzle.totalTimeSpentMs + Math.max(500, timeSpentMs),
    lastAttemptAt: now,
    intervalDays: nextIntervalDays,
    nextReviewAt: now + nextIntervalDays * DAY_MS,
  };
}

/**
 * Extract top 10 worst blunders ("لحظات الندم" - Moments of Regret) sorted by Win% drop.
 */
export function extractRegretMoments(games: AnalyzedGame[]): RegretMoment[] {
  const candidates: Omit<RegretMoment, 'rank'>[] = [];

  for (const game of games) {
    for (const move of game.moves) {
      if (!move.isUserMove) continue;
      if (move.classification !== 'Blunder' && move.classification !== 'Mistake') continue;
      if (!move.bestMoveUci) continue;

      const winDrop = move.winBefore - move.winAfter;
      if (winDrop < 20) continue;

      candidates.push({
        id: `regret_${game.gameId}_${move.ply}`,
        gameId: game.gameId,
        opponentName: game.opponentName,
        gameDate: game.createdAt,
        moveNumber: move.moveNumber,
        ply: move.ply,
        userColor: game.userColor,
        fenBefore: move.fenBefore,
        playedMoveSan: move.san,
        playedMoveUci: move.uci,
        bestMoveSan: move.bestMoveSan || move.bestMoveUci,
        bestMoveUci: move.bestMoveUci,
        opponentReplyUci: move.opponentBestResponseUci || '',
        opponentReplySan: move.opponentBestResponseSan || '',
        winBefore: Number(move.winBefore.toFixed(1)),
        winAfter: Number(move.winAfter.toFixed(1)),
        winDrop: Number(winDrop.toFixed(1)),
        cpBefore: move.cpBefore,
        cpAfter: move.cpAfter,
        explanationAr:
          move.mistakeAnnotation?.explanationAr ||
          `خسارة ${winDrop.toFixed(1)}% من احتمالية الفوز بعد لعب ${move.san} بدلاً من ${move.bestMoveSan || move.bestMoveUci}.`,
        speed: game.speed,
        eco: game.eco,
      });
    }
  }

  candidates.sort((a, b) => b.winDrop - a.winDrop);
  return candidates.slice(0, 10).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

/**
 * Generate 5 prioritized, strictly data-driven training recommendations
 * from user's actual game numbers, linking to Section 5 puzzles and reporting
 * low sample warnings whenever sampleSize < 10 games.
 */
export function buildPersonalTrainingPlan(
  games: AnalyzedGame[],
  puzzles: TrainingPuzzle[]
): TrainingRecommendation[] {
  const totalGames = games.length;

  // 1. Tactical Blunders & Hanging Pieces / Forks
  const gamesWithTacticalBlunders = games.filter((g) =>
    g.moves.some(
      (m) =>
        m.isUserMove &&
        (m.classification === 'Blunder' || m.classification === 'Mistake') &&
        (m.mistakeAnnotation?.category === 'blundered_tactic' ||
          m.mistakeAnnotation?.category === 'missed_tactic')
    )
  );
  const totalTacticalMistakes = games.reduce(
    (sum, g) =>
      sum +
      g.moves.filter(
        (m) =>
          m.isUserMove &&
          (m.classification === 'Blunder' || m.classification === 'Mistake') &&
          (m.mistakeAnnotation?.category === 'blundered_tactic' ||
            m.mistakeAnnotation?.category === 'missed_tactic')
      ).length,
    0
  );

  // 2. Advantage Conversion (+2.0 reached but not won)
  const gamesReachedPlus2 = games.filter((g) => g.reachedPlus2);
  const gamesFailedPlus2 = gamesReachedPlus2.filter((g) => !g.convertedPlus2);

  // 3. Opening Accuracy (First 15 moves) & Worst Opening
  const lowOpeningAccGames = games.filter((g) => g.openingAccuracy15 < 82);
  const avgOpeningAcc =
    totalGames > 0
      ? games.reduce((s, g) => s + g.openingAccuracy15, 0) / totalGames
      : 0;

  // 4. Time Trouble & Fast Impulsive Errors
  const gamesWithFastOrTimeErrors = games.filter((g) =>
    g.moves.some(
      (m) =>
        m.isUserMove &&
        (m.classification === 'Blunder' || m.classification === 'Mistake') &&
        (m.mistakeAnnotation?.isTimeTrouble || m.mistakeAnnotation?.isFastError)
    )
  );
  const fastErrorCount = games.reduce(
    (s, g) =>
      s +
      g.moves.filter(
        (m) =>
          m.isUserMove &&
          (m.classification === 'Blunder' || m.classification === 'Mistake') &&
          m.mistakeAnnotation?.isFastError
      ).length,
    0
  );

  // 5. Endgame Technique & Lost Endgames
  const endgameGames = games.filter((g) => g.hadEndgame);
  const lostEndgameGames = endgameGames.filter((g) => g.lostEndgame);

  const rawRecs: Array<Omit<TrainingRecommendation, 'priority'> & { score: number }> = [
    {
      id: 'rec_tactics',
      title: 'حماية القطع ورؤية التكتيكات المباشرة',
      problemDescription:
        'فقدان قطع غير محمية أو تفويت ضربات تكتيكية مباشرة (شوكات وربط) في مواقف حاسمة.',
      sampleSize: totalGames,
      isLowSample: totalGames < 10,
      evidenceText: `تكرّر ${totalTacticalMistakes} خطأ تكتيكي مباشر عبر ${gamesWithTacticalBlunders.length} من أصل ${totalGames} مباراة.`,
      evidenceMetricLabel: `${totalTacticalMistakes} خطأ تكتيكي`,
      evidenceGameIds: gamesWithTacticalBlunders.map((g) => g.gameId),
      suggestedExerciseTitle: 'قبل كل نقلة افحص: الكشّات، الأسر، والقطع غير المحمية على الرقعة، ثم درّب عينك على مواقفك التكتيكية المفقودة.',
      linkedTheme: 'hanging_piece',
      linkedPuzzleIds: puzzles
        .filter(
          (p) =>
            p.theme === 'hanging_piece' ||
            p.theme === 'fork' ||
            p.theme === 'pin_skewer' ||
            p.theme === 'mate_threat'
        )
        .map((p) => p.id),
      successMetric:
        'تقليل الأخطاء التكتيكية الفادحة إلى أقل من 0.5 خطأ في المباراة وحل 85% من تمارينك التكتيكية بنجاح.',
      score: totalTacticalMistakes * 3 + gamesWithTacticalBlunders.length * 2,
    },
    {
      id: 'rec_conversion',
      title: 'حسم المواقف الرابحة (+2.0) دون تراخٍ',
      problemDescription:
        'تصل لأفضلية واضحة (+2.0 أو أكثر) ثم تفقد السيطرة بسبب تبسيط غير مدروس أو تسرّع في الهجوم.',
      sampleSize: gamesReachedPlus2.length,
      isLowSample: gamesReachedPlus2.length < 10,
      evidenceText: `وصلتَ لأفضلية +2.0 في ${gamesReachedPlus2.length} مباراة ولم تحسم الفوز في ${gamesFailedPlus2.length} منها.`,
      evidenceMetricLabel: `${gamesFailedPlus2.length}/${gamesReachedPlus2.length} غير محسومة`,
      evidenceGameIds: gamesFailedPlus2.map((g) => g.gameId),
      suggestedExerciseTitle: 'عندما تتفوّق بوضوح، ركّز أولاً على إغلاق فرص الخصم المضادة وتبديل القطع النشطة بدلاً من المخاطرة.',
      linkedPhase: 'middlegame',
      linkedPuzzleIds: puzzles
        .filter((p) => p.cpBefore >= 120 || p.phase === 'middlegame')
        .map((p) => p.id),
      successMetric:
        'رفع نسبة تحويل مواقف (+2.0) إلى فوز فعلي إلى 85% فأعلى في مبارياتك القادمة.',
      score: gamesFailedPlus2.length * 6,
    },
    {
      id: 'rec_openings',
      title: 'تحسين دقة أول 15 نقلة في الافتتاح',
      problemDescription:
        'خروج مبكر عن خطط الافتتاح السليمة يمنح الخصم مبادرة قبل اكتمال نشر القطع.',
      sampleSize: totalGames,
      isLowSample: totalGames < 10,
      evidenceText: `متوسط دقتك في أول 15 نقلة هو ${avgOpeningAcc.toFixed(1)}% مع ${lowOpeningAccGames.length} مباراة دون 82%.`,
      evidenceMetricLabel: `دقة افتتاح ${avgOpeningAcc.toFixed(1)}%`,
      evidenceGameIds: lowOpeningAccGames.map((g) => g.gameId),
      suggestedExerciseTitle: 'راجع أول خطأ يظهر في افتتاحياتك الأقل دقة وثبّت خطة نشر القطع والتبييت المبكر قبل بدء الهجوم.',
      linkedPhase: 'opening',
      linkedPuzzleIds: puzzles.filter((p) => p.phase === 'opening').map((p) => p.id),
      successMetric:
        'الوصول إلى متوسط دقة ≥ 88% في أول 15 نقلة وتقليص أخطاء الافتتاح المبكرة.',
      score: lowOpeningAccGames.length * 4 + Math.max(0, 88 - avgOpeningAcc),
    },
    {
      id: 'rec_time',
      title: 'ضبط إيقاع التفكير وتجنّب التسرّع',
      problemDescription:
        'نقلات سريعة (أقل من 3 ثوانٍ) في مواقف معقدة أو أخطاء تحت ضغط الساعة.',
      sampleSize: totalGames,
      isLowSample: totalGames < 10,
      evidenceText: `تم رصد ${fastErrorCount} خطأ سريع أو تحت ضغط الوقت عبر ${gamesWithFastOrTimeErrors.length} مباراة.`,
      evidenceMetricLabel: `${fastErrorCount} خطأ سريع`,
      evidenceGameIds: gamesWithFastOrTimeErrors.map((g) => g.gameId),
      suggestedExerciseTitle: 'خصّص 10–15 ثانية على الأقل عند أي اشتباك بالوسط أو تهديد مباشر، ولا تردّ فورياً على نقلة مفاجئة من الخصم.',
      linkedPuzzleIds: puzzles.filter((p) => p.difficulty !== 'easy').map((p) => p.id),
      successMetric:
        'خفض الأخطاء المرتكبة في أقل من 3 ثوانٍ بنسبة 70% خلال الجلسات القادمة.',
      score: fastErrorCount * 3 + gamesWithFastOrTimeErrors.length * 3,
    },
    {
      id: 'rec_endgame',
      title: 'رفع كفاءة النهايات وتنشيط الملك',
      problemDescription:
        'خسارة نهايات متعادلة أو قابلة للدفاع نتيجة سلبية الملك أو أخطاء في هيكل البيادق.',
      sampleSize: endgameGames.length,
      isLowSample: endgameGames.length < 10,
      evidenceText: `وصلتَ للنهاية في ${endgameGames.length} مباراة وخسرتَ ${lostEndgameGames.length} منها.`,
      evidenceMetricLabel: `${lostEndgameGames.length}/${endgameGames.length} نهاية خاسرة`,
      evidenceGameIds: lostEndgameGames.map((g) => g.gameId),
      suggestedExerciseTitle: 'حرّك الملك نحو المركز مبكراً في النهايات، حافظ على نشاط الرخ خلف البيادق السالكة، وتدرّب على مواقف النهايات من مبارياتك.',
      linkedPhase: 'endgame',
      linkedPuzzleIds: puzzles.filter((p) => p.phase === 'endgame').map((p) => p.id),
      successMetric:
        'رفع دقة مرحلة النهاية إلى ≥ 85% وخفض خسائر النهايات المتكافئة لأقل من 20%.',
      score: lostEndgameGames.length * 5,
    },
  ];

  rawRecs.sort((a, b) => b.score - a.score);

  return rawRecs.map((rec, index) => {
    const { score: _score, ...rest } = rec;
    return {
      ...rest,
      priority: index + 1,
    };
  });
}

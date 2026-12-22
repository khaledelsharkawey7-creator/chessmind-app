import { Chess } from 'chess.js';
import {
  AnalyzedGame,
  AnalyzedMove,
  ChessPlatform,
  EvalSource,
  GameResult,
  GameSpeed,
  PlayerColor,
  TimeClass,
} from '../types/chess';
import {
  calculateGameAcpl,
  calculateGameAccuracy,
  calculateMoveAccuracy,
  calculateMoveCpLoss,
  classifyMoveByWinLoss,
  cpToWinPercentage,
  isValidOpeningBookMove,
  LILA_INITIAL_WHITE_CP,
  LILA_INITIAL_WHITE_WIN_PERCENT,
  normalizeToPlayerCp,
  resolveFinalMoveEvaluation,
} from './lilaFormulas';
import { CURRENT_ENGINE_VERSION } from './uciEvalParser';
import {
  classifyMistakeMove,
  detectGamePhase,
  detectMoveKind,
  uciToSan,
} from './mistakeClassifier';
import { classifyBookPliesByPrefix } from './openingBook';
import {
  detectGreatMoveSpecialMoment,
  evaluateGreatMoveQualification,
  GreatMoveSpecialKind,
  isTrivialEqualRecapture,
} from './greatMove';
import { inferRatedFromPgn, inferRatedFromPgnHeaders } from './ratedFilter';

export interface RawPlyEvaluation {
  /** Centipawns from White's perspective */
  cp?: number;
  /** Mate in N from White's perspective (positive = White mates, negative = Black mates) */
  mate?: number;
  /** Best move in UCI format for the side that was about to move at this ply, or variation */
  bestMoveUci?: string;
  /** Optional PV1 eval from the same MultiPV=2 Pass-2 search (White perspective) for noise-free gap comparison */
  bestEvalCp?: number;
  bestEvalMate?: number;
  variationUci?: string[];
  replyVariationUci?: string[];
  secondBestCp?: number;
  secondBestMate?: number;
  secondBestMoveUci?: string;
  alternativeGoodMovesUci?: string[];
}

export interface RawLichessGameInput {
  gameId: string;
  platform?: ChessPlatform;
  timeClass?: TimeClass;
  username: string;
  whiteName: string;
  blackName: string;
  whiteRating: number;
  blackRating: string | number;
  winner?: 'white' | 'black';
  status: string;
  speed: GameSpeed;
  rated?: boolean;
  createdAt: number;
  eco: string;
  openingName: string;
  initialClockSeconds: number;
  incrementSeconds: number;
  pgn: string;
  movesSanOrSpaceSeparated?: string;
  clocksCentiseconds?: number[];
  /** Evaluations after each ply (index 0 = after ply 1, index 1 = after ply 2, etc.) from White's perspective */
  lichessPlyEvals?: RawPlyEvaluation[];
  lichessWhiteAccuracy?: number;
  lichessBlackAccuracy?: number;
}

/**
 * Builds a complete `AnalyzedGame` from a `RawLichessGameInput` and an array of ply evaluations
 * (either from Lichess `analysis` field or from local Stockfish WASM).
 */
export interface BuildAnalyzedGameOptions {
  analysisDepth?: number;
  engineBackend?: 'stockfish' | 'fallback' | 'lichess';
}

export function buildAnalyzedGame(
  raw: RawLichessGameInput,
  plyEvals: RawPlyEvaluation[],
  evalSource: EvalSource,
  options?: BuildAnalyzedGameOptions
): AnalyzedGame {
  const safeUsername = String(raw.username || 'Player').trim();
  const safeWhiteName = String(raw.whiteName || 'White').trim();
  const safeBlackName = String(raw.blackName || 'Black').trim();
  const normalizedTargetUser = safeUsername.toLowerCase();
  const isBlack =
    safeBlackName.toLowerCase() === normalizedTargetUser &&
    safeWhiteName.toLowerCase() !== normalizedTargetUser;
  const userColor: PlayerColor = isBlack ? 'black' : 'white';
  const opponentName = userColor === 'white' ? safeBlackName : safeWhiteName;
  const userRating = Number(userColor === 'white' ? raw.whiteRating : raw.blackRating) || 1500;
  const opponentRating = Number(userColor === 'white' ? raw.blackRating : raw.whiteRating) || 1500;

  let result: GameResult = 'draw';
  if (raw.winner === userColor) result = 'win';
  else if (raw.winner && raw.winner !== userColor) result = 'loss';

  // Replay game with chess.js to get exact FEN before/after, legal move count (for forced moves), piece, SAN, UCI
  const chess = new Chess();
  const verboseMoves: Array<{
    ply: number;
    moveNumber: number;
    color: PlayerColor;
    san: string;
    uci: string;
    piece: string;
    wasCapture: boolean;
    fenBefore: string;
    fenAfter: string;
    legalMoveCountBefore: number;
    isCheckmateAfter: boolean;
  }> = [];

  if (raw.movesSanOrSpaceSeparated !== undefined) {
    const tokens = raw.movesSanOrSpaceSeparated
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const fenBefore = chess.fen();
      const legalCount = chess.moves().length;
      try {
        const moveObj = chess.move(tokens[i]);
        if (!moveObj) break;
        const fenAfter = chess.fen();
        verboseMoves.push({
          ply: i + 1,
          moveNumber: Math.floor(i / 2) + 1,
          color: moveObj.color === 'w' ? 'white' : 'black',
          san: moveObj.san,
          uci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`,
          piece: moveObj.piece,
          wasCapture: Boolean(moveObj.captured),
          fenBefore,
          fenAfter,
          legalMoveCountBefore: legalCount,
          isCheckmateAfter: chess.isCheckmate(),
        });
      } catch {
        break;
      }
    }
  } else if (raw.pgn) {
    try {
      const pgnChess = new Chess();
      pgnChess.loadPgn(raw.pgn.replace(/\}\s*\{/g, ' '));
      const history = pgnChess.history({ verbose: true });
      const replay = new Chess();
      for (let i = 0; i < history.length; i++) {
        const h = history[i];
        const fenBefore = replay.fen();
        const legalCount = replay.moves().length;
        replay.move(h);
        const fenAfter = replay.fen();
        verboseMoves.push({
          ply: i + 1,
          moveNumber: Math.floor(i / 2) + 1,
          color: h.color === 'w' ? 'white' : 'black',
          san: h.san,
          uci: `${h.from}${h.to}${h.promotion || ''}`,
          piece: h.piece,
          wasCapture: Boolean(h.captured),
          fenBefore,
          fenAfter,
          legalMoveCountBefore: legalCount,
          isCheckmateAfter: replay.isCheckmate(),
        });
      }
    } catch {
      // Fallback empty
    }
  }

  const analyzedMoves: AnalyzedMove[] = [];
  // Official lila AccuracyPercent.scala starts winPlies with WinPercent.fromCentiPawns(Fen.initialEval = 15 cp)
  const allPliesWinPercentagesWhitePerspective: number[] = [
    LILA_INITIAL_WHITE_WIN_PERCENT,
  ];

  // Initial position evaluation from White's perspective (+15 cp per lila Fen.initialEval)
  let prevWhiteCp: number | null = LILA_INITIAL_WHITE_CP;
  let prevWhiteMate: number | null = null;

  let firstOutOfBookMove: number | null = null;
  let reachedPlus2 = false;
  let hadEndgame = false;
  let inaccuracies = 0;
  let mistakes = 0;
  let blunders = 0;

  // Track previous clock for each side to compute timeSpentSeconds
  let prevWhiteClockSec = raw.initialClockSeconds;
  let prevBlackClockSec = raw.initialClockSeconds;

  // Prefix-based & transposition-proof ECO / opening theory tree matching from ply 1 until first out-of-book move
  const bookPlies = classifyBookPliesByPrefix(
    verboseMoves.map((m) => m.san),
    { fensAfter: verboseMoves.map((m) => m.fenAfter), maxPositionPly: 14 }
  );

  for (let i = 0; i < verboseMoves.length; i++) {
    const vm = verboseMoves[i];
    const isUserMove = vm.color === userColor;
    const isLastMove = i === verboseMoves.length - 1;
    const rawEvalAfter = plyEvals[i] || {};

    let afterWhiteCp: number | null = prevWhiteCp;
    let afterWhiteMate: number | null = prevWhiteMate;

    if (rawEvalAfter.mate !== undefined && rawEvalAfter.mate !== null) {
      afterWhiteMate = rawEvalAfter.mate;
      afterWhiteCp = rawEvalAfter.mate > 0 ? 10000 : -10000;
    } else if (rawEvalAfter.cp !== undefined && rawEvalAfter.cp !== null) {
      afterWhiteCp = rawEvalAfter.cp;
      afterWhiteMate = null;
    }

    // Handle final move properly (checkmate)
    if (isLastMove && vm.isCheckmateAfter) {
      afterWhiteMate = vm.color === 'white' ? 1 : -1;
      afterWhiteCp = vm.color === 'white' ? 10000 : -10000;
    }

    // Evaluations from the TRACKED USER's perspective (as required by Section 2.1:
    // "جميع التقييمات من وجهة نظر اللاعب نفسه (اقلب الإشارة عند اللعب بالأسود)")
    const userCpBefore = normalizeToPlayerCp(prevWhiteCp, prevWhiteMate, userColor);
    const rawUserCpAfter = normalizeToPlayerCp(afterWhiteCp, afterWhiteMate, userColor);
    const finalResolved = resolveFinalMoveEvaluation(
      isLastMove && vm.isCheckmateAfter,
      vm.color,
      userColor,
      rawUserCpAfter
    );
    const userCpAfter = finalResolved.cpAfter;

    const userMateBefore =
      prevWhiteMate !== null && prevWhiteMate !== undefined
        ? prevWhiteMate * (userColor === 'white' ? 1 : -1)
        : null;
    const userMateAfter =
      finalResolved.mateAfter !== null
        ? finalResolved.mateAfter
        : afterWhiteMate !== null && afterWhiteMate !== undefined
        ? afterWhiteMate * (userColor === 'white' ? 1 : -1)
        : null;

    // White's Win% before and after this ply (official Lichess WinPercent.scala)
    const whiteWinBefore = allPliesWinPercentagesWhitePerspective[i];
    const whiteWinAfter =
      isLastMove && vm.isCheckmateAfter
        ? vm.color === 'white'
          ? 100
          : 0
        : cpToWinPercentage(afterWhiteCp ?? 0, afterWhiteMate);
    allPliesWinPercentagesWhitePerspective.push(whiteWinAfter);

    // For move accuracy and classification, compute Win% from the MOVER'S perspective
    // (In lila AccuracyPercent.scala: winDiff = if (color.white) prev - next else next - prev)
    const moverCpBefore = normalizeToPlayerCp(prevWhiteCp, prevWhiteMate, vm.color);
    const moverCpAfter =
      isLastMove && vm.isCheckmateAfter
        ? 10000
        : normalizeToPlayerCp(afterWhiteCp, afterWhiteMate, vm.color);

    const moverWinBefore = vm.color === 'white' ? whiteWinBefore : 100 - whiteWinBefore;
    const moverWinAfter = vm.color === 'white' ? whiteWinAfter : 100 - whiteWinAfter;
    const winLoss = Math.max(0, moverWinBefore - moverWinAfter);

    // Also compute Win% from the USER's perspective for display in user tables
    const userWinBefore = userColor === 'white' ? whiteWinBefore : 100 - whiteWinBefore;
    const userWinAfter = userColor === 'white' ? whiteWinAfter : 100 - whiteWinAfter;

    const isForced = vm.legalMoveCountBefore === 1;
    // Keep sound opening theory (plies 1..14) as Book when winLoss < 8%, while allowing
    // objectively dubious gambits (like 1. d4 e5 at winLoss >= 8%) to trigger honest warnings.
    const isTheory = isValidOpeningBookMove(bookPlies[i] === true, vm.ply, winLoss);

    if (isUserMove && !isTheory && firstOutOfBookMove === null) {
      firstOutOfBookMove = vm.moveNumber;
    }

    if (userCpAfter >= 200) {
      reachedPlus2 = true;
    }

    const phase = detectGamePhase(vm.fenBefore, vm.ply);
    if (phase === 'endgame') {
      hadEndgame = true;
    }

    const moveKind = detectMoveKind(vm.san);

    // Best move extraction before classification so played UCI === bestMoveUci guarantees 'Best'
    const bestMoveUci = rawEvalAfter.bestMoveUci || rawEvalAfter.variationUci?.[0];
    const bestMoveSan = bestMoveUci ? uciToSan(vm.fenBefore, bestMoveUci) : undefined;

    const moverSign = vm.color === 'white' ? 1 : -1;
    const moverMateBefore =
      prevWhiteMate !== null && prevWhiteMate !== undefined && prevWhiteMate !== 0
        ? prevWhiteMate * moverSign
        : null;
    const moverMateAfter =
      isLastMove && vm.isCheckmateAfter
        ? 1
        : afterWhiteMate !== null && afterWhiteMate !== undefined && afterWhiteMate !== 0
        ? afterWhiteMate * moverSign
        : null;

    // Official lila AccuracyPercent.scala computes move accuracy for EVERY move (including opening moves)
    const moveAccuracy = Number(
      calculateMoveAccuracy(moverWinBefore, moverWinAfter).toFixed(1)
    );

    const cpLoss = calculateMoveCpLoss(moverCpBefore, moverCpAfter, {
      isForced,
      isTheory,
    });

    // Second-best Win% (from the mover's perspective) — requires an actual distinct PV2 move
    let secondBestWinPct: number | undefined = undefined;
    const hasValidSecondBestMove =
      Boolean(rawEvalAfter.secondBestMoveUci) &&
      rawEvalAfter.secondBestMoveUci!.trim().length >= 4 &&
      rawEvalAfter.secondBestMoveUci!.trim().toLowerCase() !==
        (bestMoveUci || '').trim().toLowerCase();
    if (
      hasValidSecondBestMove &&
      (rawEvalAfter.secondBestCp !== undefined ||
        rawEvalAfter.secondBestMate !== undefined)
    ) {
      const secondWhiteWin = cpToWinPercentage(
        rawEvalAfter.secondBestCp ?? 0,
        rawEvalAfter.secondBestMate
      );
      secondBestWinPct =
        vm.color === 'white' ? secondWhiteWin : 100 - secondWhiteWin;
    }

    let classification = classifyMoveByWinLoss(moverWinBefore, moverWinAfter, {
      isForced,
      isTheory,
      playedUci: vm.uci,
      bestMoveUci,
      moverMateBefore,
      moverMateAfter,
    });

    // Two-Pass Great Move (!) classification (including Only Sound Move check escapes & critical holds)
    let greatMoveWinGap: number | undefined = undefined;
    let greatMoveSpecial: GreatMoveSpecialKind | null = null;
    if (
      classification === 'Best' &&
      !isForced &&
      !isTheory &&
      hasValidSecondBestMove &&
      secondBestWinPct !== undefined
    ) {
      const prevVm = i > 0 ? verboseMoves[i - 1] : null;
      const trivialRecapture = isTrivialEqualRecapture({
        fenBefore: vm.fenBefore,
        playedUci: vm.uci,
        prevMoveUci: prevVm?.uci ?? null,
        prevMoveWasCapture: prevVm?.wasCapture,
      });

      // Prefer PV1 from the same MultiPV=2 search when available so PV1 vs PV2 gap has zero cross-depth noise
      let moverWinBest = moverWinAfter;
      let moverBestCp: number | null = moverCpAfter;
      let moverBestMate: number | null = moverMateAfter;
      if (
        rawEvalAfter.bestEvalCp !== undefined ||
        rawEvalAfter.bestEvalMate !== undefined
      ) {
        const bestWhiteWin = cpToWinPercentage(
          rawEvalAfter.bestEvalCp ?? 0,
          rawEvalAfter.bestEvalMate
        );
        moverWinBest = vm.color === 'white' ? bestWhiteWin : 100 - bestWhiteWin;
        moverBestCp =
          rawEvalAfter.bestEvalCp !== undefined && rawEvalAfter.bestEvalCp !== null
            ? rawEvalAfter.bestEvalCp * moverSign
            : moverCpAfter;
        moverBestMate =
          rawEvalAfter.bestEvalMate !== undefined &&
          rawEvalAfter.bestEvalMate !== null &&
          rawEvalAfter.bestEvalMate !== 0
            ? rawEvalAfter.bestEvalMate * moverSign
            : null;
      }

      const moverSecondBestCp =
        rawEvalAfter.secondBestCp !== undefined && rawEvalAfter.secondBestCp !== null
          ? rawEvalAfter.secondBestCp * moverSign
          : null;
      const moverSecondBestMate =
        rawEvalAfter.secondBestMate !== undefined &&
        rawEvalAfter.secondBestMate !== null &&
        rawEvalAfter.secondBestMate !== 0
          ? rawEvalAfter.secondBestMate * moverSign
          : null;

      const greatCheck = evaluateGreatMoveQualification({
        isTheory,
        isForced,
        legalMoveCountBefore: vm.legalMoveCountBefore,
        isTrivialRecapture: trivialRecapture,
        fenBefore: vm.fenBefore,
        playedUci: vm.uci,
        bestMoveUci,
        secondBestMoveUci: rawEvalAfter.secondBestMoveUci,
        winLoss,
        moverWinBest,
        moverWinSecondBest: secondBestWinPct,
        moverBestCp,
        moverBestMate,
        moverSecondBestCp,
        moverSecondBestMate,
      });

      if (greatCheck.isGreat) {
        classification = 'Great';
        greatMoveWinGap = greatCheck.winGap ?? undefined;
        greatMoveSpecial = detectGreatMoveSpecialMoment({
          fenBefore: vm.fenBefore,
          fenAfter: vm.fenAfter,
          playedUci: vm.uci,
          moverMateAfter,
        });
      }
    }

    if (isUserMove) {
      if (classification === 'Inaccuracy') inaccuracies++;
      else if (classification === 'Mistake') mistakes++;
      else if (classification === 'Blunder') blunders++;
    }

    // Clock extraction
    let clockSeconds: number | null = null;
    let timeSpentSeconds: number | null = null;
    if (raw.clocksCentiseconds && raw.clocksCentiseconds[i] !== undefined) {
      clockSeconds = Math.round(raw.clocksCentiseconds[i] / 100);
      if (vm.color === 'white') {
        timeSpentSeconds = Math.max(
          0,
          prevWhiteClockSec - clockSeconds + (i >= 2 ? raw.incrementSeconds : 0)
        );
        prevWhiteClockSec = clockSeconds;
      } else {
        timeSpentSeconds = Math.max(
          0,
          prevBlackClockSec - clockSeconds + (i >= 2 ? raw.incrementSeconds : 0)
        );
        prevBlackClockSec = clockSeconds;
      }
    }

    // Opponent's strongest response to the user's mistake is the best move at ply i+1 (or variation)
    const nextPlyEval = plyEvals[i + 1];
    let opponentBestResponseUci =
      nextPlyEval?.bestMoveUci ||
      nextPlyEval?.variationUci?.[0] ||
      (i + 1 < verboseMoves.length ? verboseMoves[i + 1].uci : undefined);
    const opponentBestResponseSan = opponentBestResponseUci
      ? uciToSan(vm.fenAfter, opponentBestResponseUci)
      : undefined;

    let mistakeAnnotation = undefined;
    if (
      isUserMove &&
      (classification === 'Inaccuracy' ||
        classification === 'Mistake' ||
        classification === 'Blunder')
    ) {
      mistakeAnnotation = classifyMistakeMove({
        fenBefore: vm.fenBefore,
        fenAfter: vm.fenAfter,
        san: vm.san,
        uci: vm.uci,
        bestMoveUci,
        opponentBestResponseUci,
        cpBefore: userCpBefore,
        cpAfter: userCpAfter,
        mateBefore: userMateBefore,
        mateAfter: userMateAfter,
        winBefore: userWinBefore,
        winAfter: userWinAfter,
        phase,
        pieceInvolved: vm.piece,
        moveKind,
        clockSeconds,
        timeSpentSeconds,
        initialClockSeconds: raw.initialClockSeconds,
      });
    }

    analyzedMoves.push({
      ply: vm.ply,
      moveNumber: vm.moveNumber,
      color: vm.color,
      isUserMove,
      san: vm.san,
      uci: vm.uci,
      fenBefore: vm.fenBefore,
      fenAfter: vm.fenAfter,
      cpBefore: userCpBefore,
      cpAfter: userCpAfter,
      mateBefore: userMateBefore,
      mateAfter: userMateAfter,
      winBefore: Number((isUserMove ? userWinBefore : moverWinBefore).toFixed(1)),
      winAfter: Number((isUserMove ? userWinAfter : moverWinAfter).toFixed(1)),
      winLoss: Number(winLoss.toFixed(1)),
      cpLoss,
      accuracy: moveAccuracy,
      classification,
      evalSource,
      bestMoveUci,
      bestMoveSan,
      opponentBestResponseUci,
      opponentBestResponseSan,
      pvLineUci: rawEvalAfter.variationUci?.slice(0, 6),
      replyPvLineUci: (
        rawEvalAfter.replyVariationUci || nextPlyEval?.variationUci
      )?.slice(0, 6),
      secondBestCp: rawEvalAfter.secondBestCp,
      secondBestMate: rawEvalAfter.secondBestMate ?? null,
      secondBestMoveUci: rawEvalAfter.secondBestMoveUci,
      secondBestWinPct,
      alternativeGoodMovesUci: rawEvalAfter.alternativeGoodMovesUci,
      greatMoveWinGap,
      greatMoveSpecial,
      clockSeconds,
      timeSpentSeconds,
      phase,
      pieceInvolved: vm.piece,
      moveKind,
      isForced,
      isTheory,
      mistakeAnnotation,
    });

    prevWhiteCp = afterWhiteCp;
    prevWhiteMate = afterWhiteMate;
  }

  // Compute game accuracies using official lila AccuracyPercent.scala formula,
  // and prefer official Lichess accuracy value when directly supplied by Lichess API
  const computedUserAccuracy = calculateGameAccuracy(
    allPliesWinPercentagesWhitePerspective,
    analyzedMoves,
    userColor
  );
  const opponentColor: PlayerColor = userColor === 'white' ? 'black' : 'white';
  const computedOpponentAccuracy = calculateGameAccuracy(
    allPliesWinPercentagesWhitePerspective,
    analyzedMoves,
    opponentColor
  );

  const officialUserAcc =
    userColor === 'white' ? raw.lichessWhiteAccuracy : raw.lichessBlackAccuracy;
  const officialOpponentAcc =
    opponentColor === 'white' ? raw.lichessWhiteAccuracy : raw.lichessBlackAccuracy;

  const finalUserAccuracy =
    (evalSource === 'Lichess' || raw.platform === 'chess.com') &&
    typeof officialUserAcc === 'number' &&
    Number.isFinite(officialUserAcc)
      ? Number(officialUserAcc.toFixed(1))
      : computedUserAccuracy;

  const finalOpponentAccuracy =
    (evalSource === 'Lichess' || raw.platform === 'chess.com') &&
    typeof officialOpponentAcc === 'number' &&
    Number.isFinite(officialOpponentAcc)
      ? Number(officialOpponentAcc.toFixed(1))
      : computedOpponentAccuracy;

  const userAcpl = calculateGameAcpl(analyzedMoves, userColor);
  const opponentAcpl = calculateGameAcpl(analyzedMoves, opponentColor);

  // Compute average accuracy in first 15 moves for user
  const first15UserMoves = analyzedMoves.filter(
    (m) => m.isUserMove && m.moveNumber <= 15
  );
  const openingAccuracy15 =
    first15UserMoves.length > 0
      ? Number(
          (
            first15UserMoves.reduce(
              (sum, m) =>
                sum +
                (m.accuracy !== null
                  ? m.accuracy
                  : calculateMoveAccuracy(m.winBefore, m.winAfter)),
              0
            ) / first15UserMoves.length
          ).toFixed(1)
        )
      : finalUserAccuracy;

  const platform: ChessPlatform = raw.platform || 'lichess';
  const timeClass: TimeClass = raw.timeClass || raw.speed || 'rapid';

  const resolvedBackend: 'stockfish' | 'fallback' | 'lichess' =
    options?.engineBackend ||
    (evalSource === 'Lichess'
      ? 'lichess'
      : evalSource === 'Fallback Engine'
      ? 'fallback'
      : 'stockfish');

  const resolvedRated =
    typeof raw.rated === 'boolean'
      ? raw.rated
      : inferRatedFromPgn(raw.pgn || '');

  return {
    gameId: raw.gameId,
    platform,
    timeClass,
    username: raw.username,
    userColor,
    opponentName,
    userRating,
    opponentRating,
    result,
    termination: raw.status || 'normal',
    speed: timeClass,
    ...(typeof resolvedRated === 'boolean' ? { rated: resolvedRated } : {}),
    createdAt: raw.createdAt,
    eco: raw.eco || 'A00',
    openingName: raw.openingName || 'افتتاحية غير مصنفة',
    initialClockSeconds: raw.initialClockSeconds,
    incrementSeconds: raw.incrementSeconds,
    pgn: raw.pgn,
    hasLichessEvals: evalSource === 'Lichess',
    evalSource,
    engineVersion: CURRENT_ENGINE_VERSION,
    analysisDepth: options?.analysisDepth,
    engineBackend: resolvedBackend,
    userAccuracy: finalUserAccuracy,
    opponentAccuracy: finalOpponentAccuracy,
    userAcpl,
    opponentAcpl,
    openingAccuracy15,
    firstOutOfBookMove,
    reachedPlus2,
    convertedPlus2: reachedPlus2 && result === 'win',
    hadEndgame,
    lostEndgame: hadEndgame && result === 'loss',
    inaccuracies,
    mistakes,
    blunders,
    moves: analyzedMoves,
  };
}

/**
 * Recalculates move and game accuracies for an already-saved AnalyzedGame in IndexedDB
 * using the exact official Lichess (`lichess-org/lila` `AccuracyPercent.scala`) formula.
 */
export function recalculateSavedGameAccuracyWithLila(
  game: AnalyzedGame
): AnalyzedGame {
  if (!game || !Array.isArray(game.moves) || game.moves.length === 0) {
    return game;
  }

  const userSign = game.userColor === 'white' ? 1 : -1;
  const winPliesWhite: number[] = [LILA_INITIAL_WHITE_WIN_PERCENT];

  for (const m of game.moves) {
    const whiteCpAfter = m.cpAfter * userSign;
    const whiteMateAfter =
      m.mateAfter !== null && m.mateAfter !== undefined
        ? m.mateAfter * userSign
        : null;
    winPliesWhite.push(cpToWinPercentage(whiteCpAfter, whiteMateAfter));
  }

  const updatedMoves: AnalyzedMove[] = game.moves.map((m, idx) => {
    const whiteBefore = winPliesWhite[idx];
    const whiteAfter = winPliesWhite[idx + 1];
    const moverWinBefore = m.color === 'white' ? whiteBefore : 100 - whiteBefore;
    const moverWinAfter = m.color === 'white' ? whiteAfter : 100 - whiteAfter;
    const userWinBefore =
      game.userColor === 'white' ? whiteBefore : 100 - whiteBefore;
    const userWinAfter =
      game.userColor === 'white' ? whiteAfter : 100 - whiteAfter;
    const winLoss = Math.max(0, moverWinBefore - moverWinAfter);
    const moveAcc = Number(
      calculateMoveAccuracy(moverWinBefore, moverWinAfter).toFixed(1)
    );
    const moverSign = m.color === game.userColor ? 1 : -1;
    const moverCpBefore = m.cpBefore * moverSign;
    const moverCpAfter = m.cpAfter * moverSign;
    const cpLoss =
      typeof m.cpLoss === 'number' && Number.isFinite(m.cpLoss)
        ? m.cpLoss
        : calculateMoveCpLoss(moverCpBefore, moverCpAfter, {
            isForced: m.isForced,
            isTheory: m.isTheory,
          });

    return {
      ...m,
      winBefore: Number((m.isUserMove ? userWinBefore : moverWinBefore).toFixed(1)),
      winAfter: Number((m.isUserMove ? userWinAfter : moverWinAfter).toFixed(1)),
      winLoss: Number(winLoss.toFixed(1)),
      cpLoss,
      accuracy: moveAcc,
    };
  });

  const userAccuracy = calculateGameAccuracy(
    winPliesWhite,
    updatedMoves,
    game.userColor
  );
  const opponentColor: PlayerColor =
    game.userColor === 'white' ? 'black' : 'white';
  const opponentAccuracy = calculateGameAccuracy(
    winPliesWhite,
    updatedMoves,
    opponentColor
  );

  const userAcpl = calculateGameAcpl(updatedMoves, game.userColor);
  const opponentAcpl = calculateGameAcpl(updatedMoves, opponentColor);

  const first15UserMoves = updatedMoves.filter(
    (m) => m.isUserMove && m.moveNumber <= 15
  );
  const openingAccuracy15 =
    first15UserMoves.length > 0
      ? Number(
          (
            first15UserMoves.reduce((sum, m) => sum + (m.accuracy ?? 100), 0) /
            first15UserMoves.length
          ).toFixed(1)
        )
      : userAccuracy;

  const inferredPlatform: ChessPlatform =
    game.platform || (game.gameId?.startsWith('chesscom_') ? 'chess.com' : 'lichess');
  const inferredTimeClass: TimeClass = game.timeClass || game.speed || 'rapid';

  return {
    ...game,
    platform: inferredPlatform,
    timeClass: inferredTimeClass,
    speed: inferredTimeClass,
    userAccuracy,
    opponentAccuracy,
    userAcpl,
    opponentAcpl,
    openingAccuracy15,
    moves: updatedMoves,
  };
}

/**
 * Parse a single Lichess NDJSON game object into `RawLichessGameInput`.
 */
export function parseLichessNdjsonObject(
  obj: any,
  targetUsername: string
): RawLichessGameInput | null {
  if (!obj || !obj.id) return null;
  if (obj.variant && obj.variant !== 'standard') return null;

  const whiteName =
    obj.players?.white?.user?.name ||
    obj.players?.white?.user?.id ||
    (obj.players?.white?.aiLevel ? `Stockfish Lv.${obj.players.white.aiLevel}` : 'White');
  const blackName =
    obj.players?.black?.user?.name ||
    obj.players?.black?.user?.id ||
    (obj.players?.black?.aiLevel ? `Stockfish Lv.${obj.players.black.aiLevel}` : 'Black');

  const rawSpeed = (obj.speed || obj.perf || 'blitz').toLowerCase();
  const speed: GameSpeed =
    rawSpeed === 'bullet' ||
    rawSpeed === 'blitz' ||
    rawSpeed === 'rapid' ||
    rawSpeed === 'classical'
      ? rawSpeed
      : 'rapid';

  let lichessPlyEvals: RawPlyEvaluation[] | undefined = undefined;
  if (Array.isArray(obj.analysis) && obj.analysis.length > 0) {
    lichessPlyEvals = obj.analysis.map((a: any) => {
      const variationTokens =
        typeof a.variation === 'string'
          ? a.variation.trim().split(/\s+/).filter(Boolean)
          : undefined;
      return {
        cp: typeof a.eval === 'number' ? a.eval : undefined,
        mate: typeof a.mate === 'number' ? a.mate : undefined,
        bestMoveUci: a.best || variationTokens?.[0],
        variationUci: variationTokens,
      };
    });
  }

  return {
    gameId: String(obj.id),
    platform: 'lichess',
    timeClass: speed,
    username: targetUsername,
    whiteName,
    blackName,
    whiteRating: Number(obj.players?.white?.rating) || 1500,
    blackRating: Number(obj.players?.black?.rating) || 1500,
    winner: obj.winner,
    status: obj.status || 'normal',
    speed,
    rated:
      typeof obj.rated === 'boolean'
        ? obj.rated
        : inferRatedFromPgn(obj.pgn || '') ?? true,
    createdAt: Number(obj.createdAt) || Date.now(),
    eco: obj.opening?.eco || 'A00',
    openingName: obj.opening?.name || 'Standard Opening',
    initialClockSeconds: Number(obj.clock?.initial) || 300,
    incrementSeconds: Number(obj.clock?.increment) || 0,
    pgn: obj.pgn || '',
    movesSanOrSpaceSeparated: typeof obj.moves === 'string' ? obj.moves : undefined,
    clocksCentiseconds: Array.isArray(obj.clocks) ? obj.clocks : undefined,
    lichessPlyEvals,
    lichessWhiteAccuracy: obj.players?.white?.analysis?.accuracy,
    lichessBlackAccuracy: obj.players?.black?.analysis?.accuracy,
  };
}

/**
 * Parses a multi-game PGN text string (uploaded manually by the user when API/network fails or offline)
 * and extracts headers, moves, embedded `[%eval ...]` and `[%clk ...]` annotations.
 */
export function parseMultiGamePgnText(
  pgnText: string,
  preferredUsername: string
): RawLichessGameInput[] {
  const cleaned = pgnText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  // Split multi-game PGN on `[Event ` headers
  const gameChunks = cleaned
    .split(/\n(?=\[Event\s)/)
    .map((c) => c.trim())
    .filter(Boolean);

  // Auto-detect recurring player across chunks if preferredUsername is empty or not found
  let detectedRecurringUser = preferredUsername.trim();
  if (gameChunks.length > 1) {
    const counts = new Map<string, { original: string; count: number }>();
    for (const chunk of gameChunks) {
      const wM = chunk.match(/^\[White\s+"([^"]+)"\]/m);
      const bM = chunk.match(/^\[Black\s+"([^"]+)"\]/m);
      for (const name of [wM?.[1], bM?.[1]]) {
        if (name) {
          const key = name.toLowerCase();
          const cur = counts.get(key) || { original: name, count: 0 };
          cur.count++;
          counts.set(key, cur);
        }
      }
    }
    const topPlayer = Array.from(counts.values()).sort(
      (a, b) => b.count - a.count
    )[0];
    if (
      topPlayer &&
      (!detectedRecurringUser ||
        !counts.has(detectedRecurringUser.toLowerCase()))
    ) {
      detectedRecurringUser = topPlayer.original;
    }
  }

  const results: RawLichessGameInput[] = [];

  for (let idx = 0; idx < gameChunks.length; idx++) {
    const chunk = gameChunks[idx].replace(/\}\s*\{/g, ' ');
    const headers: Record<string, string> = {};
    const headerRegex = /^\[([A-Za-z0-9_]+)\s+"([^"]*)"\]/gm;
    let match: RegExpExecArray | null;
    while ((match = headerRegex.exec(chunk)) !== null) {
      headers[match[1]] = match[2];
    }

    const whiteName = headers.White || 'White';
    const blackName = headers.Black || 'Black';
    const site = headers.Site || '';
    const siteIdMatch = site.match(/lichess\.org\/([A-Za-z0-9]{8})/);
    const chessComIdMatch = site.match(/chess\.com\/game\/(?:live|daily)\/(\d+)/i);
    const detectedPlatform: ChessPlatform =
      site.toLowerCase().includes('chess.com') || chessComIdMatch
        ? 'chess.com'
        : 'lichess';
    const gameId =
      siteIdMatch?.[1] ||
      (chessComIdMatch ? `chesscom_${chessComIdMatch[1]}` : '') ||
      headers.GameId ||
      `pgn_${Date.now().toString(36)}_${idx + 1}`;

    // Determine username if not explicitly matching
    let username = detectedRecurringUser;
    if (
      !username ||
      (username.toLowerCase() !== whiteName.toLowerCase() &&
        username.toLowerCase() !== blackName.toLowerCase())
    ) {
      username = whiteName;
    }

    const resultHeader = headers.Result || '*';
    const winner: 'white' | 'black' | undefined =
      resultHeader === '1-0'
        ? 'white'
        : resultHeader === '0-1'
        ? 'black'
        : undefined;

    // Parse TimeControl e.g. "180+2" or "600+0" or "600"
    const tc = headers.TimeControl || '300+0';
    const [initStr, incStr] = tc.split('+');
    const initialClockSeconds = Number(initStr) || 300;
    const incrementSeconds = Number(incStr) || 0;
    const estimatedTotalTime = initialClockSeconds + incrementSeconds * 40;
    const speed: GameSpeed =
      estimatedTotalTime < 180
        ? 'bullet'
        : estimatedTotalTime < 480
        ? 'blitz'
        : estimatedTotalTime < 1500
        ? 'rapid'
        : 'classical';

    // Date parsing
    const dateStr = headers.UTCDate || headers.Date || '2025.01.01';
    const timeStr = headers.UTCTime || '12:00:00';
    const isoCandidate = `${dateStr.replace(/\./g, '-')}T${timeStr}Z`;
    const parsedTime = Date.parse(isoCandidate);
    const createdAt = Number.isFinite(parsedTime) ? parsedTime : Date.now() - idx * 3600000;

    // Extract embedded [%eval ...] and [%clk ...] comments per ply if present in PGN.
    // Ignore standalone text comments (such as `{ C50 Italian Game }`) that contain neither [%eval] nor [%clk]
    // so they never shift ply indices.
    const commentRegex = /\{([^}]*)\}/g;
    const extractedEvals: RawPlyEvaluation[] = [];
    const extractedClocksCs: number[] = [];
    let hasAnyEval = false;
    let cMatch: RegExpExecArray | null;
    while ((cMatch = commentRegex.exec(chunk)) !== null) {
      const comment = cMatch[1];
      const evalM = comment.match(/\[%eval\s+(#?[+-]?[0-9.]+)\]/);
      const clkM = comment.match(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);
      if (!evalM && !clkM) {
        continue;
      }

      if (evalM) {
        hasAnyEval = true;
        const val = evalM[1];
        if (val.startsWith('#')) {
          extractedEvals.push({ mate: parseInt(val.slice(1), 10) || 1 });
        } else {
          extractedEvals.push({ cp: Math.round(parseFloat(val) * 100) });
        }
      } else {
        extractedEvals.push({});
      }

      if (clkM) {
        const hrs = parseInt(clkM[1], 10) || 0;
        const mins = parseInt(clkM[2], 10) || 0;
        const secs = parseFloat(clkM[3]) || 0;
        extractedClocksCs.push(Math.round((hrs * 3600 + mins * 60 + secs) * 100));
      }
    }

    const inferredRated = inferRatedFromPgnHeaders(headers);

    results.push({
      gameId,
      platform: detectedPlatform,
      timeClass: speed,
      username,
      whiteName,
      blackName,
      whiteRating: Number(headers.WhiteElo) || 1500,
      blackRating: Number(headers.BlackElo) || 1500,
      winner,
      status: headers.Termination || 'normal',
      speed,
      ...(typeof inferredRated === 'boolean' ? { rated: inferredRated } : {}),
      createdAt,
      eco: headers.ECO || 'B00',
      openingName: headers.Opening || headers.ECOUrl?.split('/').pop()?.replace(/-/g, ' ') || 'افتتاحية PGN',
      initialClockSeconds,
      incrementSeconds,
      pgn: chunk,
      clocksCentiseconds: extractedClocksCs.length > 0 ? extractedClocksCs : undefined,
      lichessPlyEvals: hasAnyEval ? extractedEvals : undefined,
    });
  }

  return results;
}

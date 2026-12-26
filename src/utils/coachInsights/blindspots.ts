import { Chess } from 'chess.js';
import { AnalyzedGame, AnalyzedMove } from '../../types/chess';
import { formatGamesCount } from '../i18nHelpers';
import {
  BlindspotSubKind,
  CoachInsight,
  CoachInsightTrend,
  MIN_RATED_GAMES_FOR_INSIGHTS,
  MoveSpendCache,
  RECENT_RATED_WINDOW,
} from './types';
import {
  buildTrend,
  clampScore,
  deriveUserMoveSpends,
  formatOneDecimal,
  pickBestSpotlightFromPairs,
  PIECE_MAT_VALUES,
  safeCpLoss,
} from './helpers';

/**
 * Strict per-move geometric classifier for Detector 8 (Board Blindspots).
 * Enforces:
 * 1) Live, non-decided position before move: `mateBefore === null` and `|cpBefore| <= 400`.
 * 2) Direct costly error: `cpDrop >= 220` or `cpLoss >= 220` or allowed forced mate.
 * 3) Human-realistic geometric criteria for each sub-kind:
 *    - `long_range_sniper`: 1-move direct opponent slider (`b`/`r`/`q`) from Chebyshev distance >= 4
 *      winning an undefended piece (>=3), winning material exchange (diff >= 2), or giving direct mate/mate-in-2 check.
 *    - `auto_recapture`: opponent just captured on X, user recaptured on X in <= 4s with comfortable clock
 *      (>=180s base, >=20s and >=15% remaining), missing a clear tactical move elsewhere (>=250 cp drop).
 *    - `backward_move`: missed non-pawn/king retreat that was a true MultiPV Only-Move
 *      (`secondBestWinPct` defined & finite, `winBefore - secondBestWinPct >= 18`) and directly tactical/rescuing.
 *      Safely ignores legacy analyzed moves where `secondBestWinPct` is `undefined`.
 */
export function classifyMoveBlindspots(
  game: AnalyzedGame,
  move: AnalyzedMove,
  prevMove: AnalyzedMove | null,
  spendSec: number | null
): BlindspotSubKind[] {
  if (!move || !move.isUserMove) return [];
  const fenBefore = typeof move.fenBefore === 'string' ? move.fenBefore.trim() : '';
  const uci = typeof move.uci === 'string' ? move.uci.trim() : '';
  if (!fenBefore || uci.length < 4) return [];

  // Gate 1: Live position [-4.0, +4.0] (exclude already decided or mate positions)
  if (move.mateBefore !== null) return [];
  if (!Number.isFinite(move.cpBefore) || Math.abs(move.cpBefore) > 400) return [];

  // Gate 2: Direct costly error (>= 220 cp or allowed forced mate)
  const cpDrop = Number.isFinite(move.cpAfter) ? move.cpBefore - move.cpAfter : 0;
  const loss = safeCpLoss(move);
  const allowedMate = typeof move.mateAfter === 'number' && move.mateAfter < 0;
  if (cpDrop < 220 && loss < 220 && !allowedMate) return [];

  const matched: BlindspotSubKind[] = [];

  // A) Long-Range Sniper (`opponentBestResponseUci` direct 1-move punishment from distance >= 4)
  const fenAfter = typeof move.fenAfter === 'string' ? move.fenAfter.trim() : '';
  const oppUci =
    typeof move.opponentBestResponseUci === 'string'
      ? move.opponentBestResponseUci.trim()
      : '';
  if (fenAfter && oppUci.length >= 4) {
    try {
      const chessAfter = new Chess(fenAfter);
      const legalReplies = chessAfter.moves({ verbose: true });
      const reply = legalReplies.find(
        (r) =>
          `${r.from}${r.to}${r.promotion || ''}` === oppUci ||
          `${r.from}${r.to}` === oppUci.slice(0, 4)
      );
      if (reply && (reply.piece === 'b' || reply.piece === 'r' || reply.piece === 'q')) {
        const df = Math.abs(reply.from.charCodeAt(0) - reply.to.charCodeAt(0));
        const dr = Math.abs(Number(reply.from[1]) - Number(reply.to[1]));
        if (Math.max(df, dr) >= 4) {
          const userSide = reply.color === 'w' ? 'b' : 'w';
          chessAfter.move(reply);
          let isDirectPunishment = false;
          if (reply.captured) {
            const capVal = PIECE_MAT_VALUES[reply.captured] ?? 1;
            const attVal = PIECE_MAT_VALUES[reply.piece] ?? 3;
            const undefendedAfter = !chessAfter.isAttacked(reply.to, userSide);
            if ((capVal >= 3 && undefendedAfter) || capVal - attVal >= 2) {
              isDirectPunishment = true;
            }
          }
          if (
            chessAfter.isCheckmate() ||
            (chessAfter.inCheck() &&
              allowedMate &&
              Math.abs(move.mateAfter as number) <= 2)
          ) {
            isDirectPunishment = true;
          }
          if (isDirectPunishment) {
            matched.push('long_range_sniper');
          }
        }
      }
    } catch {
      // ignore malformed FEN
    }
  }

  const bestUci =
    typeof move.bestMoveUci === 'string' ? move.bestMoveUci.trim() : '';
  if (bestUci.length >= 4 && bestUci.slice(0, 4) !== uci.slice(0, 4)) {
    try {
      const chessBefore = new Chess(fenBefore);
      const legalBefore = chessBefore.moves({ verbose: true });
      const bestObj = legalBefore.find(
        (b) =>
          `${b.from}${b.to}${b.promotion || ''}` === bestUci ||
          `${b.from}${b.to}` === bestUci.slice(0, 4)
      );

      if (bestObj) {
        const oppSide = bestObj.color === 'w' ? 'b' : 'w';
        const bestFromWasAttacked = chessBefore.isAttacked(bestObj.from, oppSide);
        chessBefore.move(bestObj);
        const bestGivesCheck = chessBefore.inCheck();
        const bestGivesMate = chessBefore.isCheckmate();
        const bestCapturedVal = bestObj.captured
          ? PIECE_MAT_VALUES[bestObj.captured] ?? 1
          : 0;

        // B) Auto-Recapture Reflex (exclude bullet & <20s / <15% time scrambles)
        const initClock = Number(game.initialClockSeconds);
        const clockSec = move.clockSeconds;
        const comfortableClock =
          Number.isFinite(initClock) &&
          initClock >= 180 &&
          typeof clockSec === 'number' &&
          Number.isFinite(clockSec) &&
          clockSec >= 20 &&
          clockSec / initClock >= 0.15;

        const prevWasOpponentCapture =
          prevMove !== null &&
          !prevMove.isUserMove &&
          typeof prevMove.uci === 'string' &&
          prevMove.uci.length >= 4 &&
          (prevMove.moveKind === 'capture' ||
            (typeof prevMove.san === 'string' && prevMove.san.includes('x')));

        if (
          prevWasOpponentCapture &&
          comfortableClock &&
          spendSec !== null &&
          spendSec <= 4 &&
          (cpDrop >= 250 || loss >= 250 || allowedMate)
        ) {
          const captureSq = (prevMove as AnalyzedMove).uci.slice(2, 4);
          if (uci.slice(2, 4) === captureSq && bestObj.to !== captureSq) {
            const bestIsClearTactic =
              bestGivesCheck || bestGivesMate || bestCapturedVal >= 3;
            if (bestIsClearTactic) {
              matched.push('auto_recapture');
            }
          }
        }

        // C) Backward Move Blindspot (must be MultiPV Only-Move + non-pawn/king retreat + tactical/rescue)
        // Strictly requires mover-perspective `secondBestWinPct` so legacy games without MultiPV=2
        // (where `secondBestWinPct === undefined`) are safely ignored with zero false positives.
        const hasOnlyMoveWinGap =
          typeof move.secondBestWinPct === 'number' &&
          Number.isFinite(move.secondBestWinPct) &&
          typeof move.winBefore === 'number' &&
          Number.isFinite(move.winBefore) &&
          move.winBefore - move.secondBestWinPct >= 18;

        if (
          hasOnlyMoveWinGap &&
          (bestObj.piece === 'n' ||
            bestObj.piece === 'b' ||
            bestObj.piece === 'r' ||
            bestObj.piece === 'q')
        ) {
          const bestFromRank = Number(bestObj.from[1]);
          const bestToRank = Number(bestObj.to[1]);
          const playedFromRank = Number(uci[1]);
          const playedToRank = Number(uci[3]);
          const isWhite =
            move.color === 'white' ||
            (!move.color && game.userColor === 'white');
          const bestIsRetreat = isWhite
            ? bestToRank < bestFromRank
            : bestToRank > bestFromRank;
          const playedWasRetreat = isWhite
            ? playedToRank < playedFromRank
            : playedToRank > playedFromRank;

          const isDirectRescueOrTactic =
            bestGivesCheck ||
            bestGivesMate ||
            bestCapturedVal >= 3 ||
            (bestFromWasAttacked && (cpDrop >= 250 || loss >= 250 || allowedMate));

          if (bestIsRetreat && !playedWasRetreat && isDirectRescueOrTactic) {
            matched.push('backward_move');
          }
        }
      }
    } catch {
      // ignore malformed FEN
    }
  }

  return matched;
}

const BLINDSPOT_COPY: Record<
  BlindspotSubKind,
  {
    titleAr: string;
    titleEn: string;
    badgeAr: string;
    badgeEn: string;
    buildMessageAr: (count: number, gamesCount: number, windowCount: number) => string;
    buildMessageEn: (count: number, gamesCount: number, windowCount: number) => string;
    prescriptionAr: string;
    prescriptionEn: string;
    drawerAr: string;
    drawerEn: string;
  }
> = {
  long_range_sniper: {
    titleAr: 'نقطة عمياء في الأوتار والخطوط البعيدة',
    titleEn: 'Long-Range Diagonal & File Blindspot',
    badgeAr: 'رؤية الرقعة',
    badgeEn: 'Board Vision',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، وقعت ${count} مرات (في ${formatGamesCount(gamesCount, 'ar')}) في فخ قطعة بعيدة للخصم (فيل أو رخ أو وزير على مسافة 4+ مربعات) التقطت قطعة غير محمية أو وجّهت كشاً حاسماً في نقلة واحدة.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `Across your last ${windowCount} rated games, you walked ${count} times (${gamesCount} games) into a direct 1-move strike from a distant slider (4+ squares away) winning undefended material or delivering a decisive check.`,
    prescriptionAr:
      'قبل رفع يدك عن النقلة، تتبّع امتداد أوتار فيلي الخصم ووزيره من أقصى الرقعة إلى أقصاها.',
    prescriptionEn:
      'Before committing to a move, trace your opponent’s bishops, rooks, and queen all the way across long open lines.',
    drawerAr: 'مباريات تأثرت بعمى الأوتار والخطوط الطويلة',
    drawerEn: 'Rated Games With Long-Range Sniper Blindspots',
  },
  auto_recapture: {
    titleAr: 'رد الفعل الآلي في الأسر وإغفال النقلات البينية',
    titleEn: 'Reflex Recaptures Missing Intermediate Tactics',
    badgeAr: 'رد فعل آلي',
    badgeEn: 'Auto-Recapture',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، أعدت الأسر تلقائياً على نفس المربع خلال أقل من 4 ثوانٍ في ${count} مواقف حية (${formatGamesCount(gamesCount, 'ar')}) رغم وفرة وقتك، مفوّتاً كشاً وسيطاً أو ضربة تكتيكية أقوى بكثير.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `In your last ${windowCount} rated games, you snap-recaptured on the same square in under 4s ${count} times (${gamesCount} games) with plenty of clock, missing a much stronger intermediate check or capture.`,
    prescriptionAr:
      'عندما يأسر الخصم قطعة، امنع نفسك من الرد الفوري لـ 4 ثوانٍ وافحص أولاً: هل أملك كشاً وسيطاً أو تهديداً أكبر؟',
    prescriptionEn:
      'Whenever your opponent captures, freeze for 4 seconds before recapturing and check for an intermediate check or bigger threat.',
    drawerAr: 'مباريات ضاعت فيها نقلات بينية بسبب الأسر الآلي',
    drawerEn: 'Rated Games With Missed Intermediate Moves (Auto-Recapture)',
  },
  backward_move: {
    titleAr: 'إغفال النقلات التراجعية المنقذة للقطع',
    titleEn: 'Overlooking Critical Backward Moves',
    badgeAr: 'نقلات تراجعية',
    badgeEn: 'Backward Vision',
    buildMessageAr: (count, gamesCount, windowCount) =>
      `في آخر ${formatGamesCount(windowCount, 'ar')} مصنفة، فاتتك ${count} مرات (${formatGamesCount(gamesCount, 'ar')}) النقلة التراجعية الوحيدة المنقذة للموقف بينما اتجهت بنظرك للأمام فقط.`,
    buildMessageEn: (count, gamesCount, windowCount) =>
      `Across your last ${windowCount} rated games, you missed the only saving or winning backward retreat ${count} times (${gamesCount} games) while looking strictly forward.`,
    prescriptionAr:
      'عند تعرضك لضغط أو البحث عن مخرج تكتيكي، تعمّد فحص مربعات التراجع للخلف لفرسانك وفيلتك ووزيرك.',
    prescriptionEn:
      'Under pressure or in sharp spots, deliberately include backward retreat squares for your knights, bishops, and queen.',
    drawerAr: 'مباريات فاتت فيها نقلة تراجعية حاسمة',
    drawerEn: 'Rated Games With Missed Only-Move Retreats',
  },
};

/**
 * Detector 8 — Strict Board Geometry Blindspots.
 * Triggers ONLY when the exact same geometric blindspot repeats >= 3 times
 * across >= 2 distinct rated games in the recent window.
 */
export function detectBoardBlindspot(
  ratedGames: readonly AnalyzedGame[],
  spendCache?: MoveSpendCache
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type BlindspotBucket = {
    count: number;
    cpLossSum: number;
    gameIds: Set<string>;
    recent5Count: number;
    olderCount: number;
    moveKeys: string[];
    pairs: Array<{ game: AnalyzedGame; move: AnalyzedMove }>;
  };

  const buckets = new Map<BlindspotSubKind, BlindspotBucket>();

  for (let gIdx = 0; gIdx < recent.length; gIdx++) {
    const g = recent[gIdx];
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    const isNewer5 = gIdx < 5;
    const spends = deriveUserMoveSpends(g, spendCache);

    for (let mIdx = 0; mIdx < g.moves.length; mIdx++) {
      const m = g.moves[mIdx];
      if (!m || !m.isUserMove) continue;
      const prevMove = mIdx > 0 ? g.moves[mIdx - 1] ?? null : null;
      const spendSec = spends.get(m.ply) ?? null;
      const kinds = classifyMoveBlindspots(g, m, prevMove, spendSec);
      for (const kind of kinds) {
        let b = buckets.get(kind);
        if (!b) {
          b = {
            count: 0,
            cpLossSum: 0,
            gameIds: new Set(),
            recent5Count: 0,
            olderCount: 0,
            moveKeys: [],
            pairs: [],
          };
          buckets.set(kind, b);
        }
        b.count += 1;
        b.cpLossSum += Math.max(
          safeCpLoss(m),
          Number.isFinite(m.cpAfter) ? Math.max(0, m.cpBefore - m.cpAfter) : 0
        );
        b.gameIds.add(g.gameId);
        b.moveKeys.push(`${g.gameId}:${m.ply}`);
        b.pairs.push({ game: g, move: m });
        if (isNewer5) b.recent5Count += 1;
        else b.olderCount += 1;
      }
    }
  }

  let bestInsight: CoachInsight | null = null;
  const olderGamesCount = recent.length - 5;

  for (const [kind, bucket] of buckets.entries()) {
    // Repetition & multi-game spread gate: >= 3 occurrences across >= 2 distinct rated games
    if (bucket.count < 3 || bucket.gameIds.size < 2) continue;

    const avgLoss = bucket.cpLossSum / bucket.count;
    const severityScore = clampScore(
      52 + bucket.count * 7 + bucket.gameIds.size * 3 + Math.min(12, avgLoss / 35),
      56,
      95
    );
    const copy = BLINDSPOT_COPY[kind];
    const gameIds = Array.from(bucket.gameIds);
    const spotlight = pickBestSpotlightFromPairs(bucket.pairs);

    let trend: CoachInsightTrend | undefined;
    if (recent.length >= 10 && olderGamesCount > 0) {
      const newRate = bucket.recent5Count / 5;
      const oldRate = bucket.olderCount / olderGamesCount;
      if (oldRate - newRate >= 0.15) trend = buildTrend('improving');
      else if (newRate - oldRate >= 0.15) trend = buildTrend('worsening');
      else trend = buildTrend('stable');
    }

    const candidate: CoachInsight = {
      detectorId: 'blindspot',
      patternKey: `blindspot:${kind}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: copy.titleAr,
      titleEn: copy.titleEn,
      categoryBadgeAr: copy.badgeAr,
      categoryBadgeEn: copy.badgeEn,
      messageAr: copy.buildMessageAr(bucket.count, bucket.gameIds.size, recent.length),
      messageEn: copy.buildMessageEn(bucket.count, bucket.gameIds.size, recent.length),
      prescriptionAr: copy.prescriptionAr,
      prescriptionEn: copy.prescriptionEn,
      ...(trend ? { trend } : {}),
      ...(spotlight ? { spotlight } : {}),
      evidenceMoveKeys: bucket.moveKeys,
      stats: [
        {
          labelAr: 'التكرار',
          labelEn: 'Occurrences',
          value: String(bucket.count),
        },
        {
          labelAr: 'المباريات',
          labelEn: 'Games',
          value: String(bucket.gameIds.size),
        },
        {
          labelAr: 'متوسط الخسارة',
          labelEn: 'Avg Loss',
          value: `${formatOneDecimal(avgLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: copy.drawerAr,
        drawerTitleEn: copy.drawerEn,
        gameIds,
        labelAr: 'مراجعة مواقف النقطة العمياء',
        labelEn: 'Review Blindspot Games',
      },
    };

    if (
      !bestInsight ||
      candidate.severityScore > bestInsight.severityScore ||
      (candidate.severityScore === bestInsight.severityScore &&
        candidate.patternKey.localeCompare(bestInsight.patternKey) < 0)
    ) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

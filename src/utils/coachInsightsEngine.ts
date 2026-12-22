import { AnalyzedGame, AnalyzedMove, GamePhase, PlayerColor } from '../types/chess';
import { detectGamePhase } from './mistakeClassifier';
import { formatGamesCount } from './i18nHelpers';

export type CoachDetectorId = 'opening' | 'phase' | 'clock_decision' | 'conversion';
export type CoachInsightSeverity = 'high' | 'medium';

export interface CoachInsightStat {
  labelAr: string;
  labelEn: string;
  value: string;
}

export type CoachInsightAction =
  | {
      kind: 'open_opening';
      eco: string;
      openingName: string;
      color: PlayerColor;
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_openings_trainer';
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_tactics_phase';
      phase: GamePhase | 'all';
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    }
  | {
      kind: 'open_games_drawer';
      drawerTitleAr: string;
      drawerTitleEn: string;
      gameIds: string[];
      labelAr: string;
      labelEn: string;
    };

export interface CoachInsight {
  detectorId: CoachDetectorId;
  patternKey: string;
  severityScore: number; // 0..100
  severity: CoachInsightSeverity;
  titleAr: string;
  titleEn: string;
  categoryBadgeAr: string;
  categoryBadgeEn: string;
  messageAr: string;
  messageEn: string;
  stats: CoachInsightStat[];
  evidenceGameIds: string[];
  action: CoachInsightAction;
}

export interface CoachInsightMemoryEntry {
  patternKey: string;
  detectorId: CoachDetectorId;
  showCount: number;
  lastShownAtMs: number;
  lastShownRatedCount: number;
  acknowledgedAtMs?: number;
  acknowledgedRatedCount?: number;
  dismissedAtMs?: number;
  dismissedRatedCount?: number;
}

export interface CoachInsightCooldownStore {
  version: 1;
  entries: Record<string, CoachInsightMemoryEntry>;
}

export type CoachStorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface EvaluateCoachInsightsOptions {
  storage?: CoachStorageLike | null;
  nowMs?: number;
}

export interface CoachInsightsEvaluation {
  ratedGamesCount: number;
  allCandidates: CoachInsight[];
  activeInsight: CoachInsight | null;
}

export const COACH_INSIGHTS_COOLDOWN_STORAGE_KEY = 'chessmind_coach_insights_cooldown_v1';
export const MIN_RATED_GAMES_FOR_INSIGHTS = 8;
export const RECENT_RATED_WINDOW = 15;
export const MIN_OPENING_SAMPLE_GAMES = 4;
export const DISMISS_COOLDOWN_NEW_RATED_GAMES = 8;
export const DISMISS_COOLDOWN_MS = 5 * 24 * 60 * 60 * 1000; // 5 days
export const REPEATED_SHOW_SUPPRESS_THRESHOLD = 3;

const GENERIC_OPENING_NAMES = new Set([
  '',
  '?',
  'unknown',
  'unknown opening',
  'افتتاحية غير مصنفة',
  'standard opening',
  'chess.com opening',
  'افتتاحية pgn',
]);

function clampScore(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function formatOneDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatSignedPawns(cp: number): string {
  if (!Number.isFinite(cp)) return '+0.0';
  const capped = Math.min(9.9, Math.max(-9.9, cp / 100));
  return `${capped >= 0 ? '+' : ''}${capped.toFixed(1)}`;
}

function safeCpLoss(move: AnalyzedMove): number {
  if (typeof move.cpLoss === 'number' && Number.isFinite(move.cpLoss)) {
    return Math.max(0, Math.min(1000, move.cpLoss));
  }
  return 0;
}

function normalizeOpeningSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\u0600-\u06FF:-]/g, '');
}

function isGenericOpeningName(name: string | undefined): boolean {
  if (!name || typeof name !== 'string') return true;
  return GENERIC_OPENING_NAMES.has(name.trim().toLowerCase());
}

/**
 * Strictly filters to analyzed Rated games (`rated === true`).
 * Unrated (`false`) and untagged legacy (`undefined`) games are completely excluded.
 * Returned sorted newest-first with deterministic `gameId` tie-breaking.
 */
export function filterAnalyzedRatedGames(
  games: readonly AnalyzedGame[]
): AnalyzedGame[] {
  if (!Array.isArray(games) || games.length === 0) return [];

  return games
    .filter((g) => {
      if (!g || g.rated !== true) return false;
      if (
        !Number.isFinite(g.userAccuracy) ||
        g.userAccuracy <= 0 ||
        g.userAccuracy > 100
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(a.gameId || '').localeCompare(String(b.gameId || ''));
    });
}

function getGameOpeningMetrics12(game: AnalyzedGame): {
  acpl12: number | null;
  acc12: number | null;
} {
  const userOpeningMoves = Array.isArray(game.moves)
    ? game.moves.filter(
        (m) => m && m.isUserMove && typeof m.moveNumber === 'number' && m.moveNumber <= 12
      )
    : [];

  if (userOpeningMoves.length > 0) {
    const acpl12 =
      userOpeningMoves.reduce((sum, m) => sum + safeCpLoss(m), 0) /
      userOpeningMoves.length;
    const accMoves = userOpeningMoves.filter(
      (m) => typeof m.accuracy === 'number' && Number.isFinite(m.accuracy)
    );
    const acc12 =
      accMoves.length > 0
        ? accMoves.reduce((sum, m) => sum + (m.accuracy as number), 0) /
          accMoves.length
        : Number.isFinite(game.openingAccuracy15)
        ? game.openingAccuracy15
        : null;
    return { acpl12, acc12 };
  }

  return {
    acpl12: Number.isFinite(game.userAcpl) && game.userAcpl >= 0 ? game.userAcpl : null,
    acc12:
      Number.isFinite(game.openingAccuracy15) && game.openingAccuracy15 > 0
        ? game.openingAccuracy15
        : null,
  };
}

function computeAvgScorePct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let pts = 0;
  for (const g of games) {
    if (g.result === 'win') pts += 1;
    else if (g.result === 'draw') pts += 0.5;
  }
  return (pts / games.length) * 100;
}

function computeLossPct(games: readonly AnalyzedGame[]): number {
  if (games.length === 0) return 0;
  let losses = 0;
  for (const g of games) {
    if (g.result === 'loss') losses += 1;
  }
  return (losses / games.length) * 100;
}

function computeMeanOpeningMetrics(games: readonly AnalyzedGame[]): {
  avgAcpl12: number | null;
  avgAcc12: number | null;
} {
  let acplSum = 0;
  let acplCount = 0;
  let accSum = 0;
  let accCount = 0;

  for (const g of games) {
    const m = getGameOpeningMetrics12(g);
    if (m.acpl12 !== null && Number.isFinite(m.acpl12)) {
      acplSum += m.acpl12;
      acplCount += 1;
    }
    if (m.acc12 !== null && Number.isFinite(m.acc12)) {
      accSum += m.acc12;
      accCount += 1;
    }
  }

  return {
    avgAcpl12: acplCount > 0 ? acplSum / acplCount : null,
    avgAcc12: accCount > 0 ? accSum / accCount : null,
  };
}

/**
 * Detector 1 — Opening & Variation Weakness (Baseline-Relative).
 * Groups analyzed rated games by (ECO, variation name, color played) and compares
 * against all OTHER rated games so the weak variation never dilutes its own baseline.
 */
export function detectOpeningWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  if (ratedGames.length < MIN_OPENING_SAMPLE_GAMES * 2) return null;

  type OpeningGroup = {
    eco: string;
    openingName: string;
    color: PlayerColor;
    games: AnalyzedGame[];
  };

  const groups = new Map<string, OpeningGroup>();

  for (const g of ratedGames) {
    const openingName = String(g.openingName || '').trim();
    if (isGenericOpeningName(openingName)) continue;
    const eco = String(g.eco || '').trim().toUpperCase();
    const color: PlayerColor = g.userColor === 'black' ? 'black' : 'white';
    const normName = normalizeOpeningSlug(openingName);
    const key = `${eco}|${normName}|${color}`;

    const existing = groups.get(key);
    if (existing) {
      existing.games.push(g);
    } else {
      groups.set(key, {
        eco: eco || '—',
        openingName,
        color,
        games: [g],
      });
    }
  }

  let bestInsight: CoachInsight | null = null;

  for (const group of groups.values()) {
    if (group.games.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupIds = new Set(group.games.map((g) => g.gameId));
    const otherGames = ratedGames.filter((g) => !groupIds.has(g.gameId));
    if (otherGames.length < MIN_OPENING_SAMPLE_GAMES) continue;

    const groupScorePct = computeAvgScorePct(group.games);
    const baseScorePct = computeAvgScorePct(otherGames);
    const scoreDrop = baseScorePct - groupScorePct;

    const groupLossPct = computeLossPct(group.games);
    const baseLossPct = computeLossPct(otherGames);

    const groupOpening = computeMeanOpeningMetrics(group.games);
    const baseOpening = computeMeanOpeningMetrics(otherGames);

    const acplExcess =
      groupOpening.avgAcpl12 !== null && baseOpening.avgAcpl12 !== null
        ? groupOpening.avgAcpl12 - baseOpening.avgAcpl12
        : 0;
    const accDrop =
      groupOpening.avgAcc12 !== null && baseOpening.avgAcc12 !== null
        ? baseOpening.avgAcc12 - groupOpening.avgAcc12
        : 0;

    const triggeredByScore = scoreDrop >= 18 && groupLossPct >= 50;
    const triggeredByAcpl =
      groupOpening.avgAcpl12 !== null &&
      baseOpening.avgAcpl12 !== null &&
      acplExcess >= 25 &&
      groupOpening.avgAcpl12 >= 50;
    const triggeredByAcc =
      groupOpening.avgAcc12 !== null &&
      baseOpening.avgAcc12 !== null &&
      accDrop >= 9 &&
      groupOpening.avgAcc12 <= 78 &&
      scoreDrop >= 10;

    if (!triggeredByScore && !triggeredByAcpl && !triggeredByAcc) {
      continue;
    }

    const rawScore =
      36 +
      Math.max(0, scoreDrop) * 0.9 +
      Math.max(0, acplExcess) * 0.45 +
      Math.max(0, accDrop) * 1.1 +
      Math.min(10, (group.games.length - MIN_OPENING_SAMPLE_GAMES) * 2.5);
    const severityScore = clampScore(rawScore, 45, 98);

    const ecoKeyPart =
      group.eco && group.eco !== '—'
        ? group.eco
        : normalizeOpeningSlug(group.openingName).slice(0, 24);
    const patternKey = `opening:${ecoKeyPart}:${group.color}`;

    const colorAr = group.color === 'white' ? 'بالأبيض' : 'بالأسود';
    const colorEn = group.color === 'white' ? 'as White' : 'as Black';
    const displayLabel =
      group.eco && group.eco !== '—'
        ? `${group.eco} — ${group.openingName}`
        : group.openingName;
    const lossRounded = Math.round(groupLossPct);
    const baseLossRounded = Math.round(baseLossPct);
    const acplDisplayAr =
      groupOpening.avgAcpl12 !== null
        ? ` ومتوسط ACPL في أول 12 نقلة هو ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (مقابل ${formatOneDecimal(baseOpening.avgAcpl12)} cp في باقي افتتاحياتك)`
              : ''
          }`
        : '';
    const acplDisplayEn =
      groupOpening.avgAcpl12 !== null
        ? ` and your opening ACPL (first 12 moves) is ${formatOneDecimal(groupOpening.avgAcpl12)} cp${
            baseOpening.avgAcpl12 !== null
              ? ` (vs ${formatOneDecimal(baseOpening.avgAcpl12)} cp in your other rated openings)`
              : ''
          }`
        : '';

    const gameIds = group.games.map((g) => g.gameId);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'المباريات',
        labelEn: 'Games',
        value: String(group.games.length),
      },
      {
        labelAr: 'معدل الخسارة',
        labelEn: 'Loss Rate',
        value: `${lossRounded}%`,
      },
    ];
    if (groupOpening.avgAcpl12 !== null) {
      stats.push({
        labelAr: 'ACPL (أول 12)',
        labelEn: 'Opening ACPL',
        value: `${formatOneDecimal(groupOpening.avgAcpl12)} cp`,
      });
    } else if (groupOpening.avgAcc12 !== null) {
      stats.push({
        labelAr: 'دقة الافتتاح',
        labelEn: 'Opening Acc',
        value: `${formatOneDecimal(groupOpening.avgAcc12)}%`,
      });
    }

    const candidate: CoachInsight = {
      detectorId: 'opening',
      patternKey,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تراجع واضح في ${displayLabel} (${colorAr})`,
      titleEn: `Struggling in ${displayLabel} (${colorEn})`,
      categoryBadgeAr: 'افتتاحية',
      categoryBadgeEn: 'Opening',
      messageAr: `خسرت ${lossRounded}% من مبارياتك المصنفة في «${displayLabel}» ${colorAr} (${formatGamesCount(group.games.length, 'ar')}) مقارنةً بمتوسط خسارتك ${baseLossRounded}% في باقي افتتاحياتك${acplDisplayAr}.`,
      messageEn: `You lost ${lossRounded}% of your ${group.games.length} rated games in "${displayLabel}" ${colorEn} compared to your ${baseLossRounded}% loss rate elsewhere${acplDisplayEn}.`,
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_opening',
        eco: group.eco === '—' ? '' : group.eco,
        openingName: group.openingName,
        color: group.color,
        gameIds,
        labelAr: 'مراجعة هذه الافتتاحية',
        labelEn: 'Review This Opening',
      },
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

function resolveMovePhase(move: AnalyzedMove): GamePhase {
  if (
    move.phase === 'opening' ||
    move.phase === 'middlegame' ||
    move.phase === 'endgame'
  ) {
    return move.phase;
  }
  if (typeof move.fenBefore === 'string' && move.fenBefore.trim().length > 0) {
    return detectGamePhase(move.fenBefore, move.ply || 1);
  }
  const moveNum =
    typeof move.moveNumber === 'number' && move.moveNumber > 0
      ? move.moveNumber
      : Math.ceil((move.ply || 1) / 2);
  if (moveNum <= 12) return 'opening';
  if (moveNum <= 30) return 'middlegame';
  return 'endgame';
}

const PHASE_NAMES_AR: Record<GamePhase, string> = {
  opening: 'الافتتاح',
  middlegame: 'وسط الدور',
  endgame: 'النهايات',
};

const PHASE_NAMES_EN: Record<GamePhase, string> = {
  opening: 'Opening',
  middlegame: 'Middlegame',
  endgame: 'Endgame',
};

/**
 * Detector 2 — Game Phase Weakness (Opening vs. Middlegame vs. Endgame).
 * Evaluates recent rated games (last 15) and triggers when one phase accounts for a
 * disproportionately high share of blunders/mistakes and ACPL relative to other phases.
 */
export function detectPhaseWeakness(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  type PhaseBucket = {
    movesCount: number;
    cpLossSum: number;
    blunders: number;
    mistakes: number;
    gameIds: Set<string>;
  };

  const buckets: Record<GamePhase, PhaseBucket> = {
    opening: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set() },
    middlegame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set() },
    endgame: { movesCount: 0, cpLossSum: 0, blunders: 0, mistakes: 0, gameIds: new Set() },
  };

  let gamesWithMoves = 0;

  for (const g of recent) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;
    let sawUserMove = false;
    for (const m of g.moves) {
      if (!m || !m.isUserMove) continue;
      sawUserMove = true;
      const phase = resolveMovePhase(m);
      const b = buckets[phase];
      b.movesCount += 1;
      b.cpLossSum += safeCpLoss(m);
      if (m.classification === 'Blunder') {
        b.blunders += 1;
        b.gameIds.add(g.gameId);
      } else if (m.classification === 'Mistake') {
        b.mistakes += 1;
        b.gameIds.add(g.gameId);
      }
    }
    if (sawUserMove) gamesWithMoves += 1;
  }

  if (gamesWithMoves < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const phases: GamePhase[] = ['opening', 'middlegame', 'endgame'];
  const totalBlunders = phases.reduce((sum, p) => sum + buckets[p].blunders, 0);
  const totalSevereErrors = phases.reduce(
    (sum, p) => sum + buckets[p].blunders + buckets[p].mistakes,
    0
  );

  if (totalSevereErrors < 6) return null;

  let bestInsight: CoachInsight | null = null;

  for (const phase of phases) {
    const cur = buckets[phase];
    const curSevere = cur.blunders + cur.mistakes;
    if (cur.movesCount < 16 || curSevere < 3 || cur.gameIds.size < 2) {
      continue;
    }

    const otherMoves = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].movesCount, 0);
    if (otherMoves <= 0) continue;

    const otherCpLossSum = phases
      .filter((p) => p !== phase)
      .reduce((sum, p) => sum + buckets[p].cpLossSum, 0);
    const otherSevere = totalSevereErrors - curSevere;

    const curAvgCpLoss = cur.cpLossSum / cur.movesCount;
    const otherAvgCpLoss = otherCpLossSum / otherMoves;
    const curSevereRate = (curSevere / cur.movesCount) * 100;
    const otherSevereRate = (otherSevere / otherMoves) * 100;

    const errorSharePct = (curSevere / totalSevereErrors) * 100;
    const blunderSharePct = totalBlunders > 0 ? (cur.blunders / totalBlunders) * 100 : 0;
    const acplDiff = curAvgCpLoss - otherAvgCpLoss;
    const acplRatio = otherAvgCpLoss > 0 ? curAvgCpLoss / otherAvgCpLoss : 2;
    const rateRatio =
      otherSevereRate > 0 ? curSevereRate / otherSevereRate : curSevere >= 4 ? 2.5 : 1;

    const triggeredByShare =
      (errorSharePct >= 52 || blunderSharePct >= 55) &&
      rateRatio >= 1.5 &&
      acplDiff >= 12;
    const triggeredByAcpl =
      acplRatio >= 1.65 && acplDiff >= 25 && curSevere >= 4 && rateRatio >= 1.45;

    if (!triggeredByShare && !triggeredByAcpl) {
      continue;
    }

    const rawScore =
      38 +
      Math.max(0, errorSharePct - 40) * 0.7 +
      Math.max(0, acplDiff) * 0.45 +
      Math.min(14, cur.blunders * 2);
    const severityScore = clampScore(rawScore, 42, 96);

    const phaseAr = PHASE_NAMES_AR[phase];
    const phaseEn = PHASE_NAMES_EN[phase];
    const displayShare = Math.round(Math.max(errorSharePct, blunderSharePct));
    const gameIds = Array.from(cur.gameIds);

    const action: CoachInsightAction =
      phase === 'opening'
        ? {
            kind: 'open_openings_trainer',
            gameIds,
            labelAr: 'تدرّب على الافتتاحيات',
            labelEn: 'Open Openings Trainer',
          }
        : {
            kind: 'open_tactics_phase',
            phase,
            gameIds,
            labelAr:
              phase === 'endgame'
                ? 'تمارين النهايات'
                : 'تمارين وسط الدور',
            labelEn:
              phase === 'endgame'
                ? 'Practice Endgames'
                : 'Practice Middlegame',
          };

    const candidate: CoachInsight = {
      detectorId: 'phase',
      patternKey: `phase:${phase}`,
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: `تركّز الأخطاء في مرحلة ${phaseAr}`,
      titleEn: `Errors Concentrated in the ${phaseEn}`,
      categoryBadgeAr: phaseAr,
      categoryBadgeEn: phaseEn,
      messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وقعت ${displayShare}% من أخطائك المؤثرة في مرحلة ${phaseAr} (${cur.blunders} خطأ فادح و${cur.mistakes} خطأ متوسط)، بمتوسط ACPL يبلغ ${formatOneDecimal(curAvgCpLoss)} cp مقابل ${formatOneDecimal(otherAvgCpLoss)} cp في باقي المراحل.`,
      messageEn: `Across your last ${recent.length} rated games, ${displayShare}% of your severe errors occurred in the ${phaseEn} (${cur.blunders} blunders, ${cur.mistakes} mistakes), with ${formatOneDecimal(curAvgCpLoss)} cp ACPL vs ${formatOneDecimal(otherAvgCpLoss)} cp in other phases.`,
      stats: [
        {
          labelAr: 'نسبة الأخطاء',
          labelEn: 'Error Share',
          value: `${displayShare}%`,
        },
        {
          labelAr: 'الأخطاء الفادحة',
          labelEn: 'Blunders',
          value: String(cur.blunders),
        },
        {
          labelAr: `ACPL ${phaseAr}`,
          labelEn: `${phaseEn} ACPL`,
          value: `${formatOneDecimal(curAvgCpLoss)} cp`,
        },
      ],
      evidenceGameIds: gameIds,
      action,
    };

    if (!bestInsight || candidate.severityScore > bestInsight.severityScore) {
      bestInsight = candidate;
    }
  }

  return bestInsight;
}

/**
 * Detector 3 — Hasty Blunder vs. Unhurried Calculation Detector.
 * Distinguishes quick blunders made with >50% clock remaining from blunders made
 * despite spending substantial clock time (calculation/tactics gap, NOT rushing).
 * Never spams rushing warnings by default.
 */
export function detectClockDecisionPattern(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  let totalClockBlunders = 0;
  let hastyBlunders = 0;
  let unhurriedBlunders = 0;
  let hastyRemainSum = 0;
  let hastyRemainCount = 0;
  let hastySpendSum = 0;
  let hastySpendCount = 0;
  let unhurriedSpendSum = 0;
  let unhurriedSpendCount = 0;

  const hastyGames = new Set<string>();
  const unhurriedGames = new Set<string>();

  for (const g of recent) {
    const initialClock = Number(g.initialClockSeconds);
    if (!Number.isFinite(initialClock) || initialClock <= 0) continue;
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    const userMoves = g.moves.filter((m) => m && m.isUserMove);
    if (userMoves.length === 0) continue;

    const inc = Number.isFinite(g.incrementSeconds) ? Math.max(0, g.incrementSeconds) : 0;

    // Derive fallback timeSpent per user move if structured timeSpentSeconds is missing
    const derivedSpendByPly = new Map<number, number>();
    let prevClock = initialClock;
    for (let i = 0; i < userMoves.length; i++) {
      const m = userMoves[i];
      const hasExplicitSpend =
        typeof m.timeSpentSeconds === 'number' &&
        Number.isFinite(m.timeSpentSeconds) &&
        m.timeSpentSeconds >= 0;
      const hasClock =
        typeof m.clockSeconds === 'number' &&
        Number.isFinite(m.clockSeconds) &&
        m.clockSeconds >= 0;

      if (hasExplicitSpend) {
        derivedSpendByPly.set(m.ply, m.timeSpentSeconds as number);
      } else if (hasClock) {
        const spend = Math.max(0, prevClock - (m.clockSeconds as number) + (i > 0 ? inc : 0));
        derivedSpendByPly.set(m.ply, spend);
      }
      if (hasClock) {
        prevClock = m.clockSeconds as number;
      }
    }

    const nonBookPositiveSpends = userMoves
      .filter((m) => !m.isTheory)
      .map((m) => derivedSpendByPly.get(m.ply))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);

    const gameAvgThinkSec =
      nonBookPositiveSpends.length > 0
        ? nonBookPositiveSpends.reduce((s, v) => s + v, 0) / nonBookPositiveSpends.length
        : Math.max(8, initialClock * 0.03);

    const substantialThinkSec = Math.max(15, initialClock * 0.05, gameAvgThinkSec * 1.5);
    const quickThinkMaxSec = Math.max(10, Math.min(14, initialClock * 0.025));

    for (const m of userMoves) {
      if (m.classification !== 'Blunder') continue;
      const hasClock =
        typeof m.clockSeconds === 'number' &&
        Number.isFinite(m.clockSeconds) &&
        m.clockSeconds >= 0;
      const spendSec = derivedSpendByPly.get(m.ply) ?? null;

      if (!hasClock && spendSec === null) continue;

      totalClockBlunders += 1;
      const remainingRatio = hasClock ? (m.clockSeconds as number) / initialClock : null;

      // Mutually exclusive: check unhurried calculation blunder FIRST so thinking deeply
      // early in the game (when >50% clock still remains) is NEVER misclassified as rushing.
      if (spendSec !== null && spendSec >= substantialThinkSec) {
        unhurriedBlunders += 1;
        unhurriedSpendSum += spendSec;
        unhurriedSpendCount += 1;
        unhurriedGames.add(g.gameId);
      } else if (
        remainingRatio !== null &&
        remainingRatio > 0.5 &&
        (spendSec === null || spendSec <= quickThinkMaxSec)
      ) {
        hastyBlunders += 1;
        hastyRemainSum += remainingRatio * 100;
        hastyRemainCount += 1;
        if (spendSec !== null) {
          hastySpendSum += spendSec;
          hastySpendCount += 1;
        }
        hastyGames.add(g.gameId);
      }
    }
  }

  if (totalClockBlunders < 4) return null;

  const isRushDominant =
    hastyBlunders >= 4 &&
    hastyGames.size >= 3 &&
    hastyBlunders / totalClockBlunders >= 0.55 &&
    hastyBlunders >= unhurriedBlunders * 1.5;

  const isCalculationDominant =
    unhurriedBlunders >= 4 &&
    unhurriedGames.size >= 3 &&
    unhurriedBlunders / totalClockBlunders >= 0.45 &&
    unhurriedBlunders > hastyBlunders;

  if (isRushDominant) {
    const sharePct = Math.round((hastyBlunders / totalClockBlunders) * 100);
    const avgRemainPct =
      hastyRemainCount > 0 ? Math.round(hastyRemainSum / hastyRemainCount) : 60;
    const avgQuickSec =
      hastySpendCount > 0 ? Math.round(hastySpendSum / hastySpendCount) : null;
    const severityScore = clampScore(
      42 + (sharePct - 45) * 0.8 + Math.min(18, hastyBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(hastyGames);

    const stats: CoachInsightStat[] = [
      {
        labelAr: 'أخطاء تسرع',
        labelEn: 'Hasty Blunders',
        value: `${hastyBlunders}/${totalClockBlunders}`,
      },
      {
        labelAr: 'متوسط الوقت المتبقي',
        labelEn: 'Avg Clock Left',
        value: `${avgRemainPct}%`,
      },
    ];
    if (avgQuickSec !== null) {
      stats.push({
        labelAr: 'متوسط التفكير',
        labelEn: 'Avg Think',
        value: `${avgQuickSec}s`,
      });
    }

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:rush',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'التسرّع هو سبب أغلب أخطائك الأخيرة',
      titleEn: 'Rushing Is Driving Your Recent Blunders',
      categoryBadgeAr: 'التسرع',
      categoryBadgeEn: 'Rushing',
      messageAr: `${sharePct}% من أخطائك الفادحة الأخيرة (${hastyBlunders} من ${totalClockBlunders} في ${formatGamesCount(hastyGames.size, 'ar')} مصنفة) حدثت وأنت ما زلت تملك بمتوسط ${avgRemainPct}% من وقتك${
        avgQuickSec !== null ? ` بعد تفكير ${avgQuickSec} ثوانٍ فقط` : ''
      }. خُد بضع ثوانٍ إضافية لفحص التهديدات قبل النقل.`,
      messageEn: `${sharePct}% of your recent rated blunders (${hastyBlunders} of ${totalClockBlunders} across ${hastyGames.size} games) happened with an average of ${avgRemainPct}% of your clock still remaining${
        avgQuickSec !== null ? ` after thinking only ${avgQuickSec}s` : ''
      }. Pause to check opponent threats before moving.`,
      stats,
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_games_drawer',
        drawerTitleAr: 'مباريات مصنفة بأخطاء تسرع (وقت متبقٍ > 50%)',
        drawerTitleEn: 'Rated Games With Hasty Blunders (>50% Clock Left)',
        gameIds,
        labelAr: 'مراجعة أخطاء التسرع',
        labelEn: 'Review Hasty Games',
      },
    };
  }

  if (isCalculationDominant) {
    const sharePct = Math.round((unhurriedBlunders / totalClockBlunders) * 100);
    const avgThinkSec =
      unhurriedSpendCount > 0 ? Math.round(unhurriedSpendSum / unhurriedSpendCount) : 0;
    const severityScore = clampScore(
      44 + (sharePct - 40) * 0.8 + Math.min(18, unhurriedBlunders * 2.5),
      44,
      94
    );
    const gameIds = Array.from(unhurriedGames);

    return {
      detectorId: 'clock_decision',
      patternKey: 'time:calculation',
      severityScore,
      severity: severityScore >= 70 ? 'high' : 'medium',
      titleAr: 'أخطاء تكتيكية رغم التفكير الطويل',
      titleEn: 'Calculation Gaps Despite Taking Your Time',
      categoryBadgeAr: 'الحساب والتكتيك',
      categoryBadgeEn: 'Calculation',
      messageAr: `${unhurriedBlunders} من أصل ${totalClockBlunders} أخطاء فادحة (${sharePct}%) في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة حدثت رغم قضاء متوسط ${avgThinkSec} ثانية في التفكير (${formatGamesCount(unhurriedGames.size, 'ar')}). المشكلة ليست السرعة بل دقة الحساب وتكتيكات الرؤية.`,
      messageEn: `${unhurriedBlunders} of ${totalClockBlunders} recent rated blunders (${sharePct}%) across ${unhurriedGames.size} games occurred even after spending an average of ${avgThinkSec}s thinking. The gap is tactical calculation rather than rushing.`,
      stats: [
        {
          labelAr: 'أخطاء رغم التفكير',
          labelEn: 'Unhurried Blunders',
          value: `${unhurriedBlunders}/${totalClockBlunders}`,
        },
        {
          labelAr: 'متوسط التفكير',
          labelEn: 'Avg Think',
          value: `${avgThinkSec}s`,
        },
        {
          labelAr: 'المباريات المتأثرة',
          labelEn: 'Games Affected',
          value: String(unhurriedGames.size),
        },
      ],
      evidenceGameIds: gameIds,
      action: {
        kind: 'open_tactics_phase',
        phase: 'all',
        gameIds,
        labelAr: 'تدريب التكتيكات والحساب',
        labelEn: 'Train Tactics & Calculation',
      },
    };
  }

  return null;
}

/**
 * Detector 4 — Missed Wins / Conversion Weakness.
 * Detects repeated recent rated games where the user reached >= +3.0 evaluation
 * from their perspective and still drew or lost.
 */
export function detectMissedWinConversion(
  ratedGames: readonly AnalyzedGame[]
): CoachInsight | null {
  const recent = ratedGames.slice(0, RECENT_RATED_WINDOW);
  if (recent.length < MIN_RATED_GAMES_FOR_INSIGHTS) return null;

  const reachedPlus3Games: Array<{ game: AnalyzedGame; peakCp: number }> = [];
  const missedWins: Array<{ game: AnalyzedGame; peakCp: number }> = [];

  for (const g of recent) {
    if (!Array.isArray(g.moves) || g.moves.length === 0) continue;

    let peakCp = -Infinity;
    for (const m of g.moves) {
      if (!m) continue;
      if (
        (typeof m.mateBefore === 'number' && m.mateBefore > 0) ||
        (typeof m.mateAfter === 'number' && m.mateAfter > 0)
      ) {
        peakCp = 10000;
        break;
      }
      if (typeof m.cpBefore === 'number' && Number.isFinite(m.cpBefore)) {
        if (m.cpBefore > peakCp) peakCp = m.cpBefore;
      }
      if (typeof m.cpAfter === 'number' && Number.isFinite(m.cpAfter)) {
        if (m.cpAfter > peakCp) peakCp = m.cpAfter;
      }
    }

    if (peakCp >= 300) {
      reachedPlus3Games.push({ game: g, peakCp });
      if (g.result === 'loss' || g.result === 'draw') {
        missedWins.push({ game: g, peakCp });
      }
    }
  }

  if (missedWins.length < 2) return null;
  const conversionFailRate = missedWins.length / Math.max(1, reachedPlus3Games.length);
  if (conversionFailRate < 0.3 && missedWins.length < 3) {
    return null;
  }

  let lossesCount = 0;
  let drawsCount = 0;
  let peakAdvantageSum = 0;
  for (const item of missedWins) {
    if (item.game.result === 'loss') lossesCount += 1;
    else drawsCount += 1;
    peakAdvantageSum += Math.min(990, item.peakCp);
  }
  const avgPeakCp = peakAdvantageSum / missedWins.length;
  const peakText = formatSignedPawns(avgPeakCp);

  const severityScore = clampScore(
    48 + missedWins.length * 10 + conversionFailRate * 22,
    48,
    97
  );
  const gameIds = missedWins.map((m) => m.game.gameId);

  const breakdownAr =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} خسارة و${drawsCount} تعادل`
      : lossesCount > 0
      ? `${formatGamesCount(lossesCount, 'ar')} انتهت بالخسارة`
      : `${formatGamesCount(drawsCount, 'ar')} انتهت بالتعادل`;
  const breakdownEn =
    lossesCount > 0 && drawsCount > 0
      ? `${lossesCount} lost, ${drawsCount} drawn`
      : lossesCount > 0
      ? `${lossesCount} lost`
      : `${drawsCount} drawn`;

  return {
    detectorId: 'conversion',
    patternKey: 'conversion:missed_wins',
    severityScore,
    severity: severityScore >= 70 ? 'high' : 'medium',
    titleAr: 'إهدار مراكز فائزة (+3.0 فأكثر)',
    titleEn: 'Missed Wins From Winning Positions (+3.0+)',
    categoryBadgeAr: 'حسم المباريات',
    categoryBadgeEn: 'Conversion',
    messageAr: `في آخر ${formatGamesCount(recent.length, 'ar')} مصنفة، وصلت إلى أفضلية حاسمة (+3.0 فأكثر، بمتوسط ذروة ${peakText}) في ${formatGamesCount(missedWins.length, 'ar')} ولم تحسمها (${breakdownAr}).`,
    messageEn: `In your last ${recent.length} rated games, you reached a winning position (+3.0+, avg peak ${peakText}) in ${missedWins.length} games without converting (${breakdownEn}).`,
    stats: [
      {
        labelAr: 'مباريات مُهدرة',
        labelEn: 'Missed Wins',
        value: `${missedWins.length}/${reachedPlus3Games.length}`,
      },
      {
        labelAr: 'متوسط الذروة',
        labelEn: 'Avg Peak Eval',
        value: peakText,
      },
      {
        labelAr: 'نسبة الإهدار',
        labelEn: 'Fail Rate',
        value: `${Math.round(conversionFailRate * 100)}%`,
      },
    ],
    evidenceGameIds: gameIds,
    action: {
      kind: 'open_games_drawer',
      drawerTitleAr: 'مباريات مصنفة بأفضلية +3.0 لم تُحسم',
      drawerTitleEn: 'Rated Games With Unconverted +3.0 Advantage',
      gameIds,
      labelAr: 'مراجعة المباريات المُهدرة',
      labelEn: 'Review Missed Wins',
    },
  };
}

// ============================================================================
// Persistent Anti-Repetition Cooldown Memory (`localStorage`)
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

export function saveCoachInsightCooldownStore(
  storage: CoachStorageLike | null | undefined,
  store: CoachInsightCooldownStore
): void {
  if (!storage) return;
  try {
    storage.setItem(COACH_INSIGHTS_COOLDOWN_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function isInsightSuppressedByCooldown(
  entry: CoachInsightMemoryEntry | undefined,
  totalRatedGames: number,
  nowMs: number = Date.now()
): boolean {
  if (!entry) return false;

  // 1. Dismissed by user (`×`): mute until >= 8 new rated games OR >= 5 days elapsed
  if (
    typeof entry.dismissedAtMs === 'number' &&
    typeof entry.dismissedRatedCount === 'number'
  ) {
    const newGamesSinceDismiss = totalRatedGames - entry.dismissedRatedCount;
    const elapsedSinceDismiss = nowMs - entry.dismissedAtMs;
    if (
      newGamesSinceDismiss < DISMISS_COOLDOWN_NEW_RATED_GAMES &&
      elapsedSinceDismiss < DISMISS_COOLDOWN_MS
    ) {
      return true;
    }
  }

  // 2. Acknowledged via action button: suppress while no new rated games arrived (within 5 days)
  if (
    typeof entry.acknowledgedAtMs === 'number' &&
    typeof entry.acknowledgedRatedCount === 'number'
  ) {
    const elapsedSinceAck = nowMs - entry.acknowledgedAtMs;
    if (
      totalRatedGames <= entry.acknowledgedRatedCount &&
      elapsedSinceAck < DISMISS_COOLDOWN_MS
    ) {
      return true;
    }
  }

  // 3. Repeatedly shown without any new rated games: allow fresher patterns to surface
  if (
    entry.showCount >= REPEATED_SHOW_SUPPRESS_THRESHOLD &&
    totalRatedGames <= entry.lastShownRatedCount &&
    nowMs - entry.lastShownAtMs < DISMISS_COOLDOWN_MS
  ) {
    return true;
  }

  return false;
}

export function recordCoachInsightShown(
  storage: CoachStorageLike | null | undefined,
  insight: Pick<CoachInsight, 'patternKey' | 'detectorId'>,
  totalRatedGames: number,
  nowMs: number = Date.now()
): CoachInsightCooldownStore {
  const store = loadCoachInsightCooldownStore(storage);
  const existing = store.entries[insight.patternKey];

  const resetCountBecauseNewGames =
    existing && totalRatedGames > existing.lastShownRatedCount;

  store.entries[insight.patternKey] = {
    patternKey: insight.patternKey,
    detectorId: insight.detectorId,
    showCount: existing ? (resetCountBecauseNewGames ? 1 : existing.showCount + 1) : 1,
    lastShownAtMs: nowMs,
    lastShownRatedCount: totalRatedGames,
    ...(existing?.acknowledgedAtMs !== undefined
      ? {
          acknowledgedAtMs: existing.acknowledgedAtMs,
          acknowledgedRatedCount: existing.acknowledgedRatedCount,
        }
      : {}),
    ...(existing?.dismissedAtMs !== undefined
      ? {
          dismissedAtMs: existing.dismissedAtMs,
          dismissedRatedCount: existing.dismissedRatedCount,
        }
      : {}),
  };

  saveCoachInsightCooldownStore(storage, store);
  return store;
}

export function acknowledgeCoachInsight(
  storage: CoachStorageLike | null | undefined,
  insight: Pick<CoachInsight, 'patternKey' | 'detectorId'>,
  totalRatedGames: number,
  nowMs: number = Date.now()
): CoachInsightCooldownStore {
  const store = loadCoachInsightCooldownStore(storage);
  const existing = store.entries[insight.patternKey];

  store.entries[insight.patternKey] = {
    patternKey: insight.patternKey,
    detectorId: insight.detectorId,
    showCount: existing?.showCount ?? 1,
    lastShownAtMs: existing?.lastShownAtMs ?? nowMs,
    lastShownRatedCount: existing?.lastShownRatedCount ?? totalRatedGames,
    acknowledgedAtMs: nowMs,
    acknowledgedRatedCount: totalRatedGames,
    ...(existing?.dismissedAtMs !== undefined
      ? {
          dismissedAtMs: existing.dismissedAtMs,
          dismissedRatedCount: existing.dismissedRatedCount,
        }
      : {}),
  };

  saveCoachInsightCooldownStore(storage, store);
  return store;
}

export function dismissCoachInsight(
  storage: CoachStorageLike | null | undefined,
  insight: Pick<CoachInsight, 'patternKey' | 'detectorId'>,
  totalRatedGames: number,
  nowMs: number = Date.now()
): CoachInsightCooldownStore {
  const store = loadCoachInsightCooldownStore(storage);
  const existing = store.entries[insight.patternKey];

  store.entries[insight.patternKey] = {
    patternKey: insight.patternKey,
    detectorId: insight.detectorId,
    showCount: existing?.showCount ?? 1,
    lastShownAtMs: existing?.lastShownAtMs ?? nowMs,
    lastShownRatedCount: existing?.lastShownRatedCount ?? totalRatedGames,
    dismissedAtMs: nowMs,
    dismissedRatedCount: totalRatedGames,
    ...(existing?.acknowledgedAtMs !== undefined
      ? {
          acknowledgedAtMs: existing.acknowledgedAtMs,
          acknowledgedRatedCount: existing.acknowledgedRatedCount,
        }
      : {}),
  };

  saveCoachInsightCooldownStore(storage, store);
  return store;
}

/**
 * Runs all 4 independent baseline-relative detectors strictly over analyzed Rated games,
 * ranks candidates by severity score (0..100), applies persistent cooldown suppression,
 * and returns ONLY the single best actionable insight (or `null` when silent).
 */
export function evaluateCoachInsights(
  games: readonly AnalyzedGame[],
  options: EvaluateCoachInsightsOptions = {}
): CoachInsightsEvaluation {
  const ratedGames = filterAnalyzedRatedGames(games);
  const ratedGamesCount = ratedGames.length;

  if (ratedGamesCount < MIN_RATED_GAMES_FOR_INSIGHTS) {
    return {
      ratedGamesCount,
      allCandidates: [],
      activeInsight: null,
    };
  }

  const rawCandidates = [
    detectOpeningWeakness(ratedGames),
    detectPhaseWeakness(ratedGames),
    detectClockDecisionPattern(ratedGames),
    detectMissedWinConversion(ratedGames),
  ].filter((c): c is CoachInsight => c !== null);

  rawCandidates.sort((a, b) => {
    if (b.severityScore !== a.severityScore) {
      return b.severityScore - a.severityScore;
    }
    return a.patternKey.localeCompare(b.patternKey);
  });

  const store = loadCoachInsightCooldownStore(options.storage);
  const nowMs = options.nowMs ?? Date.now();

  const activeInsight =
    rawCandidates.find(
      (candidate) =>
        !isInsightSuppressedByCooldown(
          store.entries[candidate.patternKey],
          ratedGamesCount,
          nowMs
        )
    ) ?? null;

  return {
    ratedGamesCount,
    allCandidates: rawCandidates,
    activeInsight,
  };
}

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  ListChecks,
  Play,
  Sparkles,
} from 'lucide-react';
import { Chess } from 'chess.js';
import {
  AnalyzedGame,
  AppLanguage,
  RegretMoment,
  TrainingPuzzle,
  TrainingRecommendation,
} from '../types/chess';
import { buildRecommendationTrainingPuzzles } from '../utils/phase2Helpers';
import { resolveRegretExplanation } from '../utils/mistakeClassifier';
import { formatGamesCount } from '../utils/i18nHelpers';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { EvaluationBar } from './EvaluationBar';
import { InlineExplorerPanel, useInlineExplorer } from './InlineExplorerPanel';

interface TrainingAndRegretViewProps {
  recommendations: TrainingRecommendation[];
  regretMoments: RegretMoment[];
  games?: AnalyzedGame[];
  puzzles?: TrainingPuzzle[];
  language?: AppLanguage;
  analyticsSummary?: {
    totalGames: number;
    avgAccuracy: number;
    avgAcpl: number;
    estimatedLevelLabel: string;
    estimatedEloRange: string;
  };
  isBatchAnalyzing?: boolean;
  onOpenGamesDrawer: (title: string, gameIds: string[]) => void;
  onStartCustomSession: (title: string, sessionPuzzles: TrainingPuzzle[]) => void;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
}

const DEFAULT_FEN = new Chess().fen();

export const TrainingAndRegretView: React.FC<TrainingAndRegretViewProps> = ({
  recommendations,
  regretMoments,
  games = [],
  puzzles = [],
  language = 'ar',
  analyticsSummary,
  isBatchAnalyzing = false,
  onOpenGamesDrawer,
  onStartCustomSession,
  onOpenGameAtPly,
}) => {
  const isAr = language === 'ar';
  const [expandedRecIds, setExpandedRecIds] = useState<Record<string, boolean>>({});
  const [selectedRegretIdx, setSelectedRegretIdx] = useState<number>(0);
  const [showArrows, setShowArrows] = useState<boolean>(true);
  const [triedBestMoveSuccess, setTriedBestMoveSuccess] = useState<boolean>(false);

  const toggleRec = (id: string) => {
    setExpandedRecIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Pre-build real playable training sessions from user's actual mistakes per recommendation
  const recommendationSessions = useMemo(() => {
    const map = new Map<string, TrainingPuzzle[]>();
    for (const rec of recommendations) {
      map.set(
        rec.id,
        buildRecommendationTrainingPuzzles(rec, games, puzzles, 25)
      );
    }
    return map;
  }, [recommendations, games, puzzles]);

  // Fast game lookup for clickable evidence game links inside expanded recommendations
  const gamesById = useMemo(() => {
    const map = new Map<string, AnalyzedGame>();
    for (const g of games) {
      map.set(g.gameId, g);
    }
    return map;
  }, [games]);

  const activeRegret: RegretMoment | null =
    regretMoments[selectedRegretIdx] || regretMoments[0] || null;

  const baseRegretFen = activeRegret?.fenBefore || DEFAULT_FEN;

  const inlineExplorer = useInlineExplorer({
    baseFen: baseRegretFen,
    resetKey: activeRegret?.id || 'none',
    isBatchAnalyzing,
    defaultDepth: 15,
  });

  const regretArrows: BoardArrow[] = useMemo(() => {
    if (!activeRegret) return [];
    const arr: BoardArrow[] = [];
    if (activeRegret.bestMoveUci && activeRegret.bestMoveUci.length >= 4) {
      arr.push({
        from: activeRegret.bestMoveUci.slice(0, 2),
        to: activeRegret.bestMoveUci.slice(2, 4),
        color: 'black',
        label: isAr ? 'أفضل بديل' : 'Best move',
      });
    }
    if (
      activeRegret.opponentReplyUci &&
      activeRegret.opponentReplyUci.length >= 4
    ) {
      arr.push({
        from: activeRegret.opponentReplyUci.slice(0, 2),
        to: activeRegret.opponentReplyUci.slice(2, 4),
        color: 'red',
        label: isAr ? 'رد الخصم القوي' : 'Opponent reply',
      });
    }
    return arr;
  }, [activeRegret, isAr]);

  const handleRegretBoardMove = (uci: string) => {
    if (!activeRegret) return;
    if (!inlineExplorer.isActive) {
      if (uci === activeRegret.bestMoveUci) {
        setTriedBestMoveSuccess(true);
      }
      inlineExplorer.startAtPosition(baseRegretFen, uci);
    } else {
      inlineExplorer.playMove(uci);
    }
  };

  return (
    <div className="space-y-8">
      {/* Personal Training Plan — Compact Summary Header + Collapsible Accordion */}
      <section data-testid="training-plan-section" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[var(--cm-border)]">
          <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-[var(--cm-text)]">
            <ListChecks className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <span>{isAr ? 'خطة التدريب الشخصية' : 'Personal Training Plan'}</span>
          </h2>

          {/* Single Compact Summary Line: Analyzed Games, Avg Accuracy, ACPL, Estimated Level */}
          {analyticsSummary && (
            <div
              data-testid="training-plan-summary-line"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[var(--cm-text-muted)]"
            >
              <span>
                <strong className="text-[var(--cm-text)]">
                  {analyticsSummary.totalGames}
                </strong>{' '}
                {isAr
                  ? analyticsSummary.totalGames >= 3 && analyticsSummary.totalGames <= 10
                    ? 'مباريات'
                    : 'مباراة'
                  : analyticsSummary.totalGames === 1
                  ? 'game'
                  : 'games'}
              </span>
              <span aria-hidden="true">•</span>
              <span>
                {isAr ? 'الدقة' : 'Acc'}{' '}
                <strong className="text-[var(--cm-positive)]">
                  {analyticsSummary.avgAccuracy}%
                </strong>
              </span>
              <span aria-hidden="true">•</span>
              <span>
                ACPL{' '}
                <strong className="text-[var(--cm-text)]">
                  {analyticsSummary.avgAcpl}
                </strong>
              </span>
              <span aria-hidden="true">•</span>
              <span className="font-sans font-semibold text-[var(--cm-text)]">
                {analyticsSummary.estimatedLevelLabel} ({analyticsSummary.estimatedEloRange})
              </span>
            </div>
          )}
        </div>

        {/* Collapsible Priority Recommendation Accordion Cards */}
        <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs divide-y divide-[var(--cm-border)] overflow-hidden">
          {recommendations.map((rec) => {
            const isExpanded = Boolean(expandedRecIds[rec.id]);
            const sessionPuzzles = recommendationSessions.get(rec.id) || [];
            const affectedGames = rec.evidenceGameIds
              .map((id) => gamesById.get(id))
              .filter((g): g is AnalyzedGame => Boolean(g));

            return (
              <div
                key={rec.id}
                data-testid="training-rec-card"
                data-rec-id={rec.id}
                className="transition-colors"
              >
                {/* Collapsed Header Row: Priority #, Concise Title, Single Problem-Size Metric */}
                <button
                  type="button"
                  data-testid="training-rec-toggle"
                  aria-expanded={isExpanded}
                  onClick={() => toggleRec(rec.id)}
                  className="w-full px-3.5 sm:px-4 py-3.5 flex items-center justify-between gap-3 text-start hover:bg-[var(--cm-surface-alt)]/60"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-6 h-6 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      #{rec.priority}
                    </span>
                    <span className="font-bold text-xs sm:text-sm text-[var(--cm-text)] [overflow-wrap:anywhere]">
                      {rec.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      data-testid="training-rec-metric"
                      className="text-xs font-mono font-bold text-[var(--cm-warning)] tabular-nums whitespace-nowrap"
                    >
                      {rec.evidenceMetricLabel}
                    </span>
                    <span className="text-[var(--cm-text-muted)]">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : isAr ? (
                        <ChevronLeft className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Expanded Clean 3-Section Body (No nested heavy boxes) */}
                {isExpanded && (
                  <div
                    data-testid="training-rec-body"
                    className="cm-panel-slide px-4 pb-4 pt-2 border-t border-[var(--cm-border)]/70 bg-[var(--cm-bg)]/40 space-y-3.5 text-xs"
                  >
                    <div className="divide-y divide-[var(--cm-border)]/60">
                      {/* 1. Reason */}
                      <div className="py-2">
                        <div className="font-bold text-[var(--cm-text)] mb-0.5">
                          {isAr ? '1. السبب' : '1. Reason'}
                        </div>
                        <p className="text-[var(--cm-text-muted)] leading-relaxed">
                          {rec.problemDescription} {rec.evidenceText}
                        </p>
                      </div>

                      {/* 2. Action Step */}
                      <div className="py-2">
                        <div className="font-bold text-[var(--cm-text)] mb-0.5">
                          {isAr ? '2. الخطوة العملية' : '2. Action Step'}
                        </div>
                        <p className="text-[var(--cm-text-muted)] leading-relaxed">
                          {rec.suggestedExerciseTitle}
                        </p>
                      </div>

                      {/* 3. Success Metric */}
                      <div className="py-2">
                        <div className="font-bold text-[var(--cm-text)] mb-0.5">
                          {isAr ? '3. مقياس النجاح' : '3. Success Metric'}
                        </div>
                        <p className="text-[var(--cm-text-muted)] leading-relaxed">
                          {rec.successMetric}
                        </p>
                      </div>
                    </div>

                    {/* Action Row: Real Custom Position Session + Clickable Game Links */}
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {sessionPuzzles.length > 0 ? (
                        <button
                          type="button"
                          data-testid="training-rec-practice-btn"
                          onClick={() =>
                            onStartCustomSession(rec.title, sessionPuzzles)
                          }
                          className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 shadow-xs"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>
                            {isAr
                              ? `تدرّب على ${sessionPuzzles.length} ${sessionPuzzles.length === 1 ? 'موقف' : 'مواقف'} من أخطائك`
                              : `Practice ${sessionPuzzles.length} position${sessionPuzzles.length === 1 ? '' : 's'} from your mistakes`}
                          </span>
                        </button>
                      ) : affectedGames.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGamesDrawer(rec.title, rec.evidenceGameIds)
                          }
                          className="cm-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 shadow-xs"
                        >
                          <span>
                            {isAr
                              ? `مراجعة ${formatGamesCount(affectedGames.length, 'ar')} مرتبطة`
                              : `Review ${affectedGames.length} affected ${affectedGames.length === 1 ? 'game' : 'games'}`}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--cm-text-muted)]">
                          {isAr
                            ? 'لا توجد مواقف أخطاء مسجّلة لهذه التوصية في النطاق الحالي.'
                            : 'No mistake positions recorded for this recommendation in the current scope.'}
                        </span>
                      )}

                      {sessionPuzzles.length > 0 && rec.evidenceGameIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGamesDrawer(rec.title, rec.evidenceGameIds)
                          }
                          className="cm-press inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-alt)] text-[var(--cm-text)] tabular-nums"
                        >
                          <span>
                            {isAr
                              ? `عرض المباريات (${rec.evidenceGameIds.length})`
                              : `View Games (${rec.evidenceGameIds.length})`}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Direct Quick Links to Affected Games for Review */}
                    {affectedGames.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] text-[var(--cm-text-muted)]">
                          {isAr ? 'روابط سريعة للمراجعة:' : 'Quick game links:'}
                        </span>
                        {affectedGames.slice(0, 3).map((g) => {
                          const firstErr = g.moves.find(
                            (m) =>
                              m.isUserMove &&
                              (m.classification === 'Blunder' ||
                                m.classification === 'Mistake')
                          );
                          return (
                            <button
                              key={g.gameId}
                              type="button"
                              onClick={() =>
                                onOpenGameAtPly(g.gameId, firstErr?.ply ?? 1)
                              }
                              className="cm-press px-2 py-1 text-[11px] rounded border border-[var(--cm-border)] bg-[var(--cm-surface)] hover:border-[var(--cm-accent)] text-[var(--cm-text)] inline-flex items-center gap-1"
                            >
                              <span>
                                {isAr ? `ضد ${g.opponentName}` : `vs ${g.opponentName}`}
                              </span>
                              {firstErr && (
                                <span
                                  dir="ltr"
                                  className="font-mono text-[var(--cm-danger)] font-bold"
                                >
                                  #{firstErr.moveNumber}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Moments of Regret with In-Place Inline Explorer */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Flame className="w-5 h-5 text-[var(--cm-danger)]" />
              <span>
                {isAr
                  ? 'لحظات الندم (أسوأ 10 أخطاء فادحة في مبارياتك)'
                  : 'Moments of Regret (Top 10 Worst Blunders)'}
              </span>
            </h2>
            <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
              {isAr
                ? 'حرّك أي قطعة على الرقعة لتجربة بدائل مباشرة في مكانك.'
                : 'Move any piece on the board to explore alternatives right here.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRegret && (
              <button
                type="button"
                data-testid="regret-toggle-explorer-btn"
                onClick={() => {
                  if (inlineExplorer.isActive) {
                    inlineExplorer.exitExplorer();
                  } else {
                    inlineExplorer.startAtPosition(baseRegretFen);
                  }
                }}
                className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded border ${
                  inlineExplorer.isActive
                    ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                    : 'bg-[var(--cm-surface)] text-[var(--cm-text)] border-[var(--cm-border-strong)] hover:bg-[var(--cm-surface-hover)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {inlineExplorer.isActive
                    ? isAr
                      ? 'إيقاف المستكشف'
                      : 'Close Explorer'
                    : isAr
                    ? 'وضع المستكشف'
                    : 'Explorer Mode'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowArrows((v) => !v)}
              className={`cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border ${
                showArrows
                  ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                  : 'bg-[var(--cm-surface)] text-[var(--cm-text)] border-[var(--cm-border-strong)]'
              }`}
            >
              {showArrows ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>
                {showArrows
                  ? isAr
                    ? 'إخفاء الأسهم'
                    : 'Hide Arrows'
                  : isAr
                  ? 'إظهار الأسهم'
                  : 'Show Arrows'}
              </span>
            </button>
          </div>
        </div>

        {regretMoments.length === 0 ? (
          <div className="p-8 text-center rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] text-sm text-[var(--cm-text-muted)]">
            {isAr
              ? 'لم يتم رصد أخطاء فادحة (Blunders) في المباريات المحللة حتى الآن.'
              : 'No blunders detected in the analyzed games yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive Board + Evaluation Bar + Inline Explorer */}
            <div className="lg:col-span-6 flex flex-col items-center space-y-3">
              {activeRegret && (
                <>
                  <div className="w-full max-w-[480px]">
                    <ChessBoard
                      fen={
                        inlineExplorer.isActive
                          ? inlineExplorer.activeFen
                          : activeRegret.fenBefore
                      }
                      orientation={activeRegret.userColor}
                      interactive={true}
                      language={language}
                      lastMoveUci={
                        inlineExplorer.isActive
                          ? inlineExplorer.lastMoveUci
                          : undefined
                      }
                      arrows={
                        inlineExplorer.isActive
                          ? inlineExplorer.explorerArrows
                          : regretArrows
                      }
                      showArrows={inlineExplorer.isActive ? true : showArrows}
                      allowUserArrows={true}
                      explorerControl={{
                        active: inlineExplorer.isActive,
                        onToggle: () => {
                          if (inlineExplorer.isActive) {
                            inlineExplorer.exitExplorer();
                          } else {
                            inlineExplorer.startAtPosition(baseRegretFen);
                          }
                        },
                        label: isAr ? 'وضع المستكشف' : 'Explorer Mode',
                        activeLabel: isAr ? 'إغلاق وضع المستكشف' : 'Close Explorer',
                        statusHint: isAr
                          ? 'مفعّل — جرّب أي نقلة حرة حتى التي لم تُلعب'
                          : 'Active — try any move on the board',
                        testId: 'regret-board-explorer-btn',
                      }}
                      evalBar={
                        <EvaluationBar
                          whiteCp={
                            inlineExplorer.isActive
                              ? inlineExplorer.evalWhiteCp
                              : activeRegret.cpBefore *
                                (activeRegret.userColor === 'white' ? 1 : -1)
                          }
                          whiteMate={
                            inlineExplorer.isActive
                              ? inlineExplorer.evalWhiteMate
                              : null
                          }
                          orientation={activeRegret.userColor}
                          isSearching={
                            inlineExplorer.isActive && inlineExplorer.isSearching
                          }
                          language={language}
                        />
                      }
                      onMove={handleRegretBoardMove}
                    />
                  </div>

                  {/* Inline Explorer Panel when user tries moves on Regret Board */}
                  <div className="w-full max-w-[480px]">
                    <InlineExplorerPanel
                      controller={inlineExplorer}
                      isBatchAnalyzing={isBatchAnalyzing}
                      language={language}
                      exitLabelAr={isAr ? 'العودة لموقف الندم' : 'Back to Position'}
                      subtitleAr={
                        isAr
                          ? 'تفرّع مباشر لاكتشاف أفضل ردود في لحظة الندم'
                          : 'Live variation analysis for this key moment'
                      }
                    />
                  </div>

                  <div className="w-full max-w-[480px] p-3.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">
                        #{activeRegret.rank} · {isAr ? 'ضد' : 'vs'} {activeRegret.opponentName} (
                        {isAr ? `النقلة ${activeRegret.moveNumber}` : `Move ${activeRegret.moveNumber}`})
                      </span>
                      <span className="font-mono font-bold text-[var(--cm-danger)]">
                        {isAr ? `-${activeRegret.winDrop}% نسبة فوز` : `-${activeRegret.winDrop}% Win%`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span>
                        {isAr ? 'نقلتك:' : 'Played:'}{' '}
                        <strong
                          dir="ltr"
                          className="font-mono text-[var(--cm-danger)]"
                        >
                          {activeRegret.playedMoveSan} (??)
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        {isAr ? 'أفضل بديل:' : 'Best:'}{' '}
                        <strong
                          dir="ltr"
                          className="font-mono text-[var(--cm-text)]"
                        >
                          {activeRegret.bestMoveSan}
                        </strong>
                      </span>
                      {activeRegret.opponentReplySan && (
                        <>
                          <span>·</span>
                          <span>
                            {isAr ? 'رد الخصم:' : 'Reply:'}{' '}
                            <strong
                              dir="ltr"
                              className="font-mono text-[var(--cm-danger)]"
                            >
                              {activeRegret.opponentReplySan}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-[var(--cm-text-muted)] leading-relaxed">
                      {resolveRegretExplanation(activeRegret, language)}
                    </p>

                    {triedBestMoveSuccess && (
                      <div className="cm-panel-slide p-2 rounded bg-[var(--cm-surface-alt)] border border-[var(--cm-accent)] text-[var(--cm-text)] flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-[var(--cm-positive)] shrink-0" />
                        <span>
                          {isAr
                            ? `نفّذتَ البديل الصحيح (${activeRegret.bestMoveSan}) على الرقعة!`
                            : `You played the best move (${activeRegret.bestMoveSan})!`}
                        </span>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenGameAtPly(activeRegret.gameId, activeRegret.ply)
                        }
                        className="cm-press px-3 py-1.5 text-xs font-semibold rounded bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)]"
                      >
                        {isAr
                          ? 'فتح المباراة كاملة عند هذه اللحظة'
                          : 'Open full game at this move'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* List of Top 10 Worst Blunders */}
            <div className="lg:col-span-6 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] divide-y divide-[var(--cm-border)] overflow-hidden">
              {regretMoments.map((rm, idx) => {
                const isSelected = idx === selectedRegretIdx;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => {
                      setSelectedRegretIdx(idx);
                      setTriedBestMoveSuccess(false);
                    }}
                    className={`cm-press w-full text-start p-3.5 flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[var(--cm-accent-soft)]'
                        : 'hover:bg-[var(--cm-surface-alt)]/60'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold flex items-center gap-2">
                        <span className="font-mono text-[var(--cm-danger)]">
                          #{rm.rank}
                        </span>
                        <span>
                          {isAr ? `ضد ${rm.opponentName}` : `vs ${rm.opponentName}`}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--cm-text-muted)]">
                          ({isAr ? `النقلة ${rm.moveNumber}` : `Move ${rm.moveNumber}`} · {rm.eco})
                        </span>
                      </div>
                      <div className="text-xs text-[var(--cm-text-muted)]">
                        {isAr ? 'لعبتَ' : 'Played'}{' '}
                        <span dir="ltr" className="font-mono font-semibold text-[var(--cm-danger)]">
                          {rm.playedMoveSan}
                        </span>{' '}
                        {isAr ? 'بدلاً من' : 'instead of'}{' '}
                        <span dir="ltr" className="font-mono font-bold text-[var(--cm-text)]">
                          {rm.bestMoveSan}
                        </span>
                      </div>
                    </div>

                    <div className="text-end font-mono shrink-0">
                      <div className="text-xs font-bold text-[var(--cm-danger)] tabular-nums">
                        {isAr ? `-${rm.winDrop}% نسبة فوز` : `-${rm.winDrop}% Win%`}
                      </div>
                      <div className="text-[11px] text-[var(--cm-text-muted)] tabular-nums" dir="ltr">
                        {rm.winBefore}% → {rm.winAfter}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

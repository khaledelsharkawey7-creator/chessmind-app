import React, { useEffect, useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  GamePhase,
  TacticalSubTheme,
  TrainingPuzzle,
} from '../types/chess';
import { PHASE_ARABIC, SUBTHEME_ARABIC } from '../utils/mistakeClassifier';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { EvaluationBar } from './EvaluationBar';
import { InlineExplorerPanel, useInlineExplorer } from './InlineExplorerPanel';
import { playChessMoveSound, triggerChessHaptic } from '../utils/chessSound';

interface PuzzlesTrainerViewProps {
  puzzles: TrainingPuzzle[];
  warmupMode: boolean;
  language?: 'ar' | 'en';
  tacticsDiscoveryRate?: number;
  tacticsStatsContent?: React.ReactNode;
  isBatchAnalyzing?: boolean;
  initialFilterTheme?: TacticalSubTheme | 'all';
  initialFilterPhase?: GamePhase | 'all';
  customSessionPuzzles?: TrainingPuzzle[] | null;
  customSessionTitle?: string | null;
  onClearCustomSession?: () => void;
  onExitWarmup: () => void;
  onAttemptCompleted: (
    puzzle: TrainingPuzzle,
    solvedOnFirstTry: boolean,
    timeSpentMs: number
  ) => void;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
}

export const PuzzlesTrainerView: React.FC<PuzzlesTrainerViewProps> = ({
  puzzles,
  warmupMode,
  language = 'ar',
  tacticsDiscoveryRate = 0,
  tacticsStatsContent,
  isBatchAnalyzing = false,
  initialFilterTheme = 'all',
  initialFilterPhase = 'all',
  customSessionPuzzles = null,
  customSessionTitle = null,
  onClearCustomSession,
  onExitWarmup,
  onAttemptCompleted,
  onOpenGameAtPly,
}) => {
  const isAr = language === 'ar';
  const [filterTheme, setFilterTheme] = useState<string>(initialFilterTheme);
  const [filterPhase, setFilterPhase] = useState<string>(initialFilterPhase);
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterOpening, setFilterOpening] = useState<string>('all');
  const [onlyDueSrs, setOnlyDueSrs] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState<boolean>(false);

  useEffect(() => {
    setFilterTheme(initialFilterTheme);
  }, [initialFilterTheme]);

  useEffect(() => {
    setFilterPhase(initialFilterPhase);
  }, [initialFilterPhase]);

  const uniqueOpenings = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of puzzles) {
      map.set(p.eco, `${p.eco} - ${p.openingName}`);
    }
    return Array.from(map.entries());
  }, [puzzles]);

  const isCustomSessionActive = Boolean(
    customSessionPuzzles && customSessionPuzzles.length > 0
  );

  const activePuzzleList = useMemo(() => {
    if (customSessionPuzzles && customSessionPuzzles.length > 0) {
      return customSessionPuzzles;
    }

    const now = Date.now();
    if (warmupMode) {
      const sorted = [...puzzles].sort((a, b) => {
        const aDue = a.nextReviewAt <= now ? 0 : 1;
        const bDue = b.nextReviewAt <= now ? 0 : 1;
        if (aDue !== bDue) return aDue - bDue;
        const aFailRate =
          a.attempts > 0 ? (a.attempts - a.successes) / a.attempts : 0.5;
        const bFailRate =
          b.attempts > 0 ? (b.attempts - b.successes) / b.attempts : 0.5;
        return bFailRate - aFailRate;
      });
      return sorted.slice(0, 5);
    }

    return puzzles.filter((p) => {
      if (filterTheme !== 'all' && p.theme !== filterTheme) return false;
      if (filterPhase !== 'all' && p.phase !== filterPhase) return false;
      if (filterDifficulty !== 'all' && p.difficulty !== filterDifficulty)
        return false;
      if (filterOpening !== 'all' && p.eco !== filterOpening) return false;
      if (onlyDueSrs && p.nextReviewAt > now) return false;
      return true;
    });
  }, [
    customSessionPuzzles,
    puzzles,
    warmupMode,
    filterTheme,
    filterPhase,
    filterDifficulty,
    filterOpening,
    onlyDueSrs,
  ]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);

  useEffect(() => {
    if (customSessionPuzzles && customSessionPuzzles.length > 0) {
      setCurrentIndex(0);
    }
  }, [customSessionPuzzles]);

  const currentPuzzle: TrainingPuzzle | null =
    activePuzzleList[currentIndex] || activePuzzleList[0] || null;

  // Interactive multi-move state
  const [boardFen, setBoardFen] = useState<string>('');
  const [stepInLine, setStepInLine] = useState<number>(0);
  const [madeWrongTry, setMadeWrongTry] = useState<boolean>(false);
  const [lastWrongMove, setLastWrongMove] = useState<{
    uci: string;
    san: string;
  } | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [status, setStatus] = useState<'playing' | 'wrong_try' | 'solved' | 'revealed'>('playing');
  const [startTimeMs, setStartTimeMs] = useState<number>(Date.now());
  const [lastMoveUci, setLastMoveUci] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!currentPuzzle) return;
    setBoardFen(currentPuzzle.fen);
    setStepInLine(0);
    setMadeWrongTry(false);
    setLastWrongMove(null);
    setShowHint(false);
    setStatus('playing');
    setStartTimeMs(Date.now());
    setLastMoveUci(undefined);
  }, [currentPuzzle?.id]);

  const effectivePuzzleFen = boardFen || currentPuzzle?.fen || new Chess().fen();

  // In-place Inline Explorer controller on the Puzzle board
  const inlineExplorer = useInlineExplorer({
    baseFen: effectivePuzzleFen,
    resetKey: currentPuzzle?.id || 'none',
    isBatchAnalyzing,
    defaultDepth: 15,
  });

  // SRS Statistics
  const srsStats = useMemo(() => {
    const now = Date.now();
    const dueCount = puzzles.filter((p) => p.nextReviewAt <= now).length;
    const totalAttempts = puzzles.reduce((s, p) => s + p.attempts, 0);
    const totalSuccesses = puzzles.reduce((s, p) => s + p.successes, 0);
    const totalTimeMs = puzzles.reduce((s, p) => s + p.totalTimeSpentMs, 0);
    const solveRatePct =
      totalAttempts > 0 ? Math.round((totalSuccesses / totalAttempts) * 100) : 0;
    const avgTimeSec =
      totalAttempts > 0
        ? Number((totalTimeMs / totalAttempts / 1000).toFixed(1))
        : 0;

    const themeStats = new Map<
      TacticalSubTheme,
      { label: string; count: number; attempts: number; successes: number }
    >();
    for (const p of puzzles) {
      const entry = themeStats.get(p.theme) || {
        label: SUBTHEME_ARABIC[p.theme],
        count: 0,
        attempts: 0,
        successes: 0,
      };
      entry.count++;
      entry.attempts += p.attempts;
      entry.successes += p.successes;
      themeStats.set(p.theme, entry);
    }

    const weakestThemes = Array.from(themeStats.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      dueCount,
      solveRatePct,
      avgTimeSec,
      weakestThemes,
    };
  }, [puzzles]);

  const handleUserMove = (uci: string, san: string) => {
    if (!currentPuzzle) return;

    // If Inline Explorer is already active, or puzzle is finished ('solved'/'revealed'), explore right in place!
    if (inlineExplorer.isActive) {
      inlineExplorer.playMove(uci);
      return;
    }

    if (status === 'solved' || status === 'revealed') {
      inlineExplorer.startAtPosition(effectivePuzzleFen, uci);
      return;
    }

    const expectedUci =
      currentPuzzle.solutionLineUci[stepInLine] || currentPuzzle.bestMoveUci;

    const isAcceptedAtFirstStep =
      stepInLine === 0 &&
      (uci === expectedUci ||
        currentPuzzle.alternativeGoodMovesUci.includes(uci));
    const isExactMatch = uci === expectedUci;

    if (isAcceptedAtFirstStep || isExactMatch) {
      try {
        const chess = new Chess(effectivePuzzleFen);
        const from = uci.slice(0, 2) as Square;
        const to = uci.slice(2, 4) as Square;
        const promotion = uci.length > 4 ? uci[4].toLowerCase() : undefined;
        chess.move({ from, to, promotion });
        const nextFen = chess.fen();
        setBoardFen(nextFen);
        setLastMoveUci(uci);
        setLastWrongMove(null);
        triggerChessHaptic('success');

        const nextStep = stepInLine + 1;
        if (
          nextStep < currentPuzzle.solutionLineUci.length &&
          nextStep < 5 &&
          uci === expectedUci
        ) {
          setStatus('playing');
          const engineReplyUci = currentPuzzle.solutionLineUci[nextStep];
          setTimeout(() => {
            try {
              const replyChess = new Chess(nextFen);
              const rFrom = engineReplyUci.slice(0, 2) as Square;
              const rTo = engineReplyUci.slice(2, 4) as Square;
              const rPromo =
                engineReplyUci.length > 4
                  ? engineReplyUci[4].toLowerCase()
                  : undefined;
              const moved = replyChess.move({
                from: rFrom,
                to: rTo,
                promotion: rPromo,
              });
              if (moved && nextStep + 1 < currentPuzzle.solutionLineUci.length) {
                playChessMoveSound({
                  san: moved.san,
                  isCapture: Boolean(moved.captured),
                  isCastle:
                    moved.flags.includes('k') || moved.flags.includes('q'),
                  isCheck: replyChess.inCheck(),
                  isGameOver: replyChess.isGameOver(),
                });
                setBoardFen(replyChess.fen());
                setLastMoveUci(engineReplyUci);
                setStepInLine(nextStep + 1);
              } else {
                setStatus('solved');
                onAttemptCompleted(
                  currentPuzzle,
                  !madeWrongTry,
                  Date.now() - startTimeMs
                );
              }
            } catch {
              setStatus('solved');
              onAttemptCompleted(
                currentPuzzle,
                !madeWrongTry,
                Date.now() - startTimeMs
              );
            }
          }, 260);
        } else {
          setStatus('solved');
          onAttemptCompleted(
            currentPuzzle,
            !madeWrongTry,
            Date.now() - startTimeMs
          );
        }
      } catch {
        // invalid
      }
    } else {
      // Wrong attempt: normal puzzle behavior + instant option to explore why that move fails
      setMadeWrongTry(true);
      setLastWrongMove({ uci, san });
      setShowHint(true);
      setStatus('wrong_try');
    }
  };

  const handleRevealSolution = () => {
    if (!currentPuzzle || status === 'solved' || status === 'revealed') return;
    setMadeWrongTry(true);
    setStatus('revealed');
    onAttemptCompleted(currentPuzzle, false, Date.now() - startTimeMs);
  };

  const exportPuzzlesFile = (format: 'fen' | 'pgn') => {
    if (puzzles.length === 0) return;
    let content = '';
    if (format === 'fen') {
      content = puzzles
        .map(
          (p, i) =>
            `${p.fen} ; Puzzle #${i + 1} | Theme: ${p.theme} | Played: ${p.playedMoveSan} | Best: ${p.bestMoveSan}`
        )
        .join('\n');
    } else {
      content = puzzles
        .map(
          (p, i) => `[Event "Personal Mistake Puzzle #${i + 1}"]
[Site "ChessMind Local Trainer"]
[FEN "${p.fen}"]
[SetUp "1"]
[ECO "${p.eco}"]
[Opening "${p.openingName}"]
[Annotator "ChessMind / Stockfish"]

{ النقلة التي لعبتها: ${p.playedMoveSan} — الحل الأفضل: ${p.bestMoveSan}. ${p.explanationAr} }
1. ${p.solutionLineSan.join(' ')} *
`
        )
        .join('\n\n');
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessmind_personal_puzzles.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const expectedCurrentUci =
    currentPuzzle?.solutionLineUci[stepInLine] || currentPuzzle?.bestMoveUci || '';
  const hintSquare =
    showHint && !inlineExplorer.isActive && expectedCurrentUci.length >= 2
      ? [expectedCurrentUci.slice(0, 2)]
      : [];

  const postSolveArrows: BoardArrow[] = useMemo(() => {
    if (!currentPuzzle || (status !== 'solved' && status !== 'revealed')) return [];
    const arr: BoardArrow[] = [];
    if (currentPuzzle.bestMoveUci.length >= 4) {
      arr.push({
        from: currentPuzzle.bestMoveUci.slice(0, 2),
        to: currentPuzzle.bestMoveUci.slice(2, 4),
        color: 'black',
      });
    }
    if (
      currentPuzzle.playedMoveUci.length >= 4 &&
      currentPuzzle.playedMoveUci !== currentPuzzle.bestMoveUci
    ) {
      arr.push({
        from: currentPuzzle.playedMoveUci.slice(0, 2),
        to: currentPuzzle.playedMoveUci.slice(2, 4),
        color: 'red',
      });
    }
    return arr;
  }, [currentPuzzle, status]);

  const { baseEvalWhiteCp, baseEvalWhiteMate } = useMemo(() => {
    try {
      const checkPos = new Chess(effectivePuzzleFen);
      if (checkPos.isCheckmate()) {
        const whiteMated = checkPos.turn() === 'w';
        return {
          baseEvalWhiteCp: whiteMated ? -10000 : 10000,
          baseEvalWhiteMate: whiteMated ? -1 : 1,
        };
      }
    } catch {
      // ignore invalid fen
    }
    return {
      baseEvalWhiteCp: currentPuzzle
        ? currentPuzzle.cpBefore * (currentPuzzle.userColor === 'white' ? 1 : -1)
        : 0,
      baseEvalWhiteMate: null as number | null,
    };
  }, [effectivePuzzleFen, currentPuzzle]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-hidden">
      {/* Active Custom Session Banner when launched from a Training Plan recommendation */}
      {isCustomSessionActive && (
        <div
          data-testid="custom-training-session-banner"
          className="p-3 rounded-xl border border-[var(--cm-accent)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-2.5 text-xs cm-panel-slide"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="font-bold text-[var(--cm-text)] flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
              <span>جلسة تدريب مخصّصة: {customSessionTitle || 'مواقف من أخطائك'}</span>
            </div>
            <div className="text-[var(--cm-text-muted)] font-mono">
              {activePuzzleList.length} موقف حقيقي مستخرج من مبارياتك
            </div>
          </div>
          {onClearCustomSession && (
            <button
              type="button"
              data-testid="exit-custom-session-btn"
              onClick={onClearCustomSession}
              className="cm-press px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)]"
            >
              عرض كل التمارين
            </button>
          )}
        </div>
      )}

      {/* Warmup Mode Quick Exit Bar (kept reachable when active) */}
      {warmupMode && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onExitWarmup}
            className="cm-press px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] whitespace-nowrap"
          >
            {isAr
              ? 'إنهاء جلسة الإحماء السريع (5 تمارين)'
              : 'Exit Quick Warmup (5 puzzles)'}
          </button>
        </div>
      )}

      {/* Single Collapsible Accordion for All Tactics & Puzzle Stats + PGN/FEN Export (collapsed by default) */}
      <div
        data-testid="tactics-stats-accordion"
        className="shrink-0 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden text-xs"
      >
        <button
          type="button"
          data-testid="tactics-stats-toggle"
          aria-expanded={isStatsOpen}
          onClick={() => setIsStatsOpen((prev) => !prev)}
          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-3.5 h-3.5 text-[var(--cm-accent)] shrink-0" />
            <span
              data-testid="tactics-stats-summary"
              className="font-semibold text-[11px] sm:text-xs truncate"
            >
              {isAr
                ? `إحصائيات التكتيكات والتمارين • اكتشاف ${tacticsDiscoveryRate}% • مستحقة: ${srsStats.dueCount}`
                : `Tactics & Puzzle Stats • ${tacticsDiscoveryRate}% Discovery • Due: ${srsStats.dueCount}`}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[var(--cm-text-muted)] shrink-0 transition-transform duration-200 ${
              isStatsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isStatsOpen && (
          <div
            data-testid="tactics-stats-body"
            className="cm-panel-slide p-3.5 sm:p-4 border-t border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/30 space-y-5 min-w-0 max-h-[34vh] overflow-y-auto"
          >
            {tacticsStatsContent}

            {/* Explicit Notice when high-quality puzzles < 20 (hidden during custom session) */}
            {!isCustomSessionActive && puzzles.length < 20 && (
              <div className="p-3.5 rounded-lg border border-[var(--cm-warning)]/40 bg-[var(--cm-warning)]/10 text-xs text-[var(--cm-text)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--cm-warning)]" />
                <div>
                  <span className="font-bold">تنبيه بنك التمارين: </span>
                  عدد التمارين المتاحة حالياً هو{' '}
                  <span className="font-mono font-bold">{puzzles.length}</span> تمرين.
                  حلّل المزيد من المباريات لزيادة تنوّع المواقف التدريبية.
                </div>
              </div>
            )}

            {/* Spaced Repetition Metrics & PGN/FEN Export Card */}
            <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <div>
                  <span className="text-[var(--cm-text-muted)]">إجمالي التمارين: </span>
                  <span className="font-mono font-bold text-sm tabular-nums text-[var(--cm-text)]">
                    {puzzles.length}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">مستحقة للمراجعة الآن: </span>
                  <span className="font-mono font-bold text-sm text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                    {srsStats.dueCount}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">نسبة الحل الصحيح: </span>
                  <span className="font-mono font-bold text-sm text-[var(--cm-text)] tabular-nums">
                    {srsStats.solveRatePct}%
                  </span>
                </div>
                <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                <div>
                  <span className="text-[var(--cm-text-muted)]">متوسط وقت الحل: </span>
                  <span className="font-mono font-bold text-sm tabular-nums text-[var(--cm-text)]">
                    {srsStats.avgTimeSec} ث
                  </span>
                </div>
                {srsStats.weakestThemes.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[var(--cm-border-strong)]">·</span>
                    <div>
                      <span className="text-[var(--cm-text-muted)]">أضعف المواضيع: </span>
                      <span className="font-semibold text-[var(--cm-text)]">
                        {srsStats.weakestThemes.map((t) => `${t.label} (${t.count})`).join('، ')}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="puzzle-export-fen-btn"
                  onClick={() => exportPuzzlesFile('fen')}
                  className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير FEN</span>
                </button>
                <button
                  type="button"
                  data-testid="puzzle-export-pgn-btn"
                  onClick={() => exportPuzzlesFile('pgn')}
                  className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير PGN</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Filters Accordion (closed by default so board appears near top on mobile) */}
      {!warmupMode && (
        <div
          data-testid="puzzle-filters-accordion"
          className="shrink-0 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden text-xs"
        >
          {(() => {
            const activeParts: string[] = [];
            if (filterTheme !== 'all') {
              activeParts.push(
                SUBTHEME_ARABIC[filterTheme as TacticalSubTheme] || filterTheme
              );
            }
            if (filterPhase !== 'all') {
              activeParts.push(
                PHASE_ARABIC[filterPhase as GamePhase] || filterPhase
              );
            }
            if (filterDifficulty !== 'all') {
              activeParts.push(
                filterDifficulty === 'easy'
                  ? 'سهل'
                  : filterDifficulty === 'medium'
                  ? 'متوسط'
                  : 'صعب'
              );
            }
            if (filterOpening !== 'all') {
              activeParts.push(filterOpening);
            }
            if (onlyDueSrs) {
              activeParts.push('المستحقة فقط');
            }
            const summaryLabel =
              activeParts.length > 0 ? activeParts.join(' · ') : 'الكل';

            return (
              <button
                type="button"
                data-testid="puzzle-filters-toggle"
                aria-expanded={isFiltersOpen}
                onClick={() => setIsFiltersOpen((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Filter className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="font-semibold truncate tabular-nums">
                    فلاتر التمارين • {summaryLabel} ({activePuzzleList.length})
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--cm-text-muted)] shrink-0 transition-transform duration-200 ${
                    isFiltersOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            );
          })()}

          {isFiltersOpen && (
            <div
              data-testid="puzzle-filters-body"
              className="cm-panel-slide grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 border-t border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/40 text-xs max-h-[30vh] overflow-y-auto"
            >
              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  موضوع التمرين (تقديري)
                </label>
                <select
                  value={filterTheme}
                  onChange={(e) => {
                    setFilterTheme(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">جميع المواضيع</option>
                  {Object.entries(SUBTHEME_ARABIC).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  المرحلة
                </label>
                <select
                  value={filterPhase}
                  onChange={(e) => {
                    setFilterPhase(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">جميع المراحل</option>
                  {Object.entries(PHASE_ARABIC).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  الصعوبة
                </label>
                <select
                  value={filterDifficulty}
                  onChange={(e) => {
                    setFilterDifficulty(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">جميع المستويات</option>
                  <option value="easy">سهل (خطأ فادح واضح)</option>
                  <option value="medium">متوسط</option>
                  <option value="hard">صعب (سلسلة نقلات)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--cm-text-muted)] mb-1">
                  الافتتاحية (ECO)
                </label>
                <select
                  value={filterOpening}
                  onChange={(e) => {
                    setFilterOpening(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)]"
                >
                  <option value="all">جميع الافتتاحيات</option>
                  {uniqueOpenings.map(([eco, label]) => (
                    <option key={eco} value={eco}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setOnlyDueSrs((v) => !v);
                    setCurrentIndex(0);
                  }}
                  className={`cm-press w-full py-1.5 px-3 rounded border font-semibold whitespace-nowrap ${
                    onlyDueSrs
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                      : 'bg-[var(--cm-surface)] border-[var(--cm-border-strong)] text-[var(--cm-text)]'
                  }`}
                >
                  {onlyDueSrs ? 'عرض كل التمارين' : 'المستحقة للمراجعة فقط'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Puzzle Area */}
      {!currentPuzzle ? (
        <div className="p-10 text-center rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] text-sm text-[var(--cm-text-muted)]">
          لا توجد تمارين تطابق الفلاتر الحالية. جرّب اختيار "جميع المواضيع" أو حلّل المزيد من المباريات.
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start lg:items-stretch lg:overflow-hidden">
          {/* Interactive Board + Compact Info Strip Above + Reachable Controls Directly Beneath */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center min-h-0 lg:overflow-hidden">
            <div className="w-full max-w-[490px] lg:max-w-[min(100%,440px,calc(100vh-22rem))] space-y-1.5">
              {/* Compact Info Strip Directly Above the Board */}
              <div
                data-testid="puzzle-board-info-strip"
                className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[11px] sm:text-xs shadow-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                      currentPuzzle.userColor === 'white'
                        ? 'bg-white border-[#8C877B]'
                        : 'bg-[#181817] border-[#181817] dark:border-[#C8C4B8]'
                    }`}
                  />
                  <span
                    data-testid="puzzle-header-summary"
                    className="font-bold text-[var(--cm-text)] truncate"
                  >
                    {warmupMode
                      ? `إحماء #${currentIndex + 1} من ${activePuzzleList.length}`
                      : `تمرين #${currentIndex + 1} من ${activePuzzleList.length}`}{' '}
                    •{' '}
                    {currentPuzzle.userColor === 'white'
                      ? 'دورك بالأبيض'
                      : 'دورك بالأسود'}
                  </span>
                </div>

                <button
                  type="button"
                  data-testid="puzzle-board-explorer-btn"
                  onClick={() => {
                    if (inlineExplorer.isActive) {
                      inlineExplorer.exitExplorer();
                    } else {
                      inlineExplorer.startAtPosition(effectivePuzzleFen);
                    }
                  }}
                  className={`cm-press inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                    inlineExplorer.isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                      : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] hover:opacity-90'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>
                    {inlineExplorer.isActive ? 'إغلاق المستكشف' : 'وضع المستكشف'}
                  </span>
                </button>
              </div>

              <ChessBoard
                fen={
                  inlineExplorer.isActive
                    ? inlineExplorer.activeFen
                    : effectivePuzzleFen
                }
                orientation={currentPuzzle.userColor}
                interactive={true}
                onMove={handleUserMove}
                lastMoveUci={
                  inlineExplorer.isActive
                    ? inlineExplorer.lastMoveUci
                    : lastMoveUci
                }
                highlightSquares={hintSquare}
                arrows={
                  inlineExplorer.isActive
                    ? inlineExplorer.explorerArrows
                    : postSolveArrows
                }
                showArrows={
                  inlineExplorer.isActive ||
                  status === 'solved' ||
                  status === 'revealed'
                }
                allowUserArrows={true}
                evalBar={
                  <EvaluationBar
                    whiteCp={
                      inlineExplorer.isActive
                        ? inlineExplorer.evalWhiteCp
                        : baseEvalWhiteCp
                    }
                    whiteMate={
                      inlineExplorer.isActive
                        ? inlineExplorer.evalWhiteMate
                        : baseEvalWhiteMate
                    }
                    orientation={currentPuzzle.userColor}
                    isSearching={
                      inlineExplorer.isActive && inlineExplorer.isSearching
                    }
                  />
                }
              />

              {/* Reachable Explorer History Controls directly beneath the Puzzle Board */}
              {inlineExplorer.isActive && (
                <div
                  data-testid="puzzle-explorer-board-controls"
                  dir="ltr"
                  className="cm-panel-slide flex items-center justify-between gap-1.5 px-0.5 py-1 text-xs"
                >
                  <button
                    type="button"
                    data-testid="puzzle-explorer-back-btn"
                    onClick={inlineExplorer.stepBack}
                    disabled={inlineExplorer.stepIndex === 0}
                    aria-label="رجوع نقلة واحدة"
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>رجوع</span>
                  </button>

                  <span
                    data-testid="puzzle-explorer-move-counter"
                    className="px-2.5 py-1 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] font-mono font-bold text-xs text-[var(--cm-text)] tabular-nums whitespace-nowrap"
                  >
                    {inlineExplorer.stepIndex} / {inlineExplorer.steps.length - 1}
                  </span>

                  <button
                    type="button"
                    data-testid="puzzle-explorer-forward-btn"
                    onClick={inlineExplorer.stepForward}
                    disabled={
                      inlineExplorer.stepIndex >= inlineExplorer.steps.length - 1
                    }
                    aria-label="تقدم نقلة واحدة"
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>تقدم</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-explorer-reset-btn"
                    onClick={inlineExplorer.resetToRoot}
                    disabled={inlineExplorer.stepIndex === 0}
                    aria-label="العودة لبداية التمرين في المستكشف"
                    className="cm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>البداية</span>
                  </button>
                </div>
              )}

              {/* Primary Puzzle Navigation & Helper Controls Directly Beneath the Board */}
              <div
                data-testid="puzzle-primary-controls"
                className="space-y-2 pt-0.5"
              >
                {/* Row 1 (Navigation): Previous + Prominent Next Puzzle */}
                <div className="grid grid-cols-12 gap-2">
                  <button
                    type="button"
                    data-testid="puzzle-prev-btn"
                    onClick={() =>
                      setCurrentIndex((i) =>
                        i > 0 ? i - 1 : activePuzzleList.length - 1
                      )
                    }
                    className="cm-press col-span-5 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] whitespace-nowrap"
                  >
                    <span>السابق</span>
                  </button>
                  <button
                    type="button"
                    data-testid="puzzle-next-btn"
                    onClick={() =>
                      setCurrentIndex((i) => (i + 1) % activePuzzleList.length)
                    }
                    className="cm-press col-span-7 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[var(--accent)] text-[var(--accent-text)] hover:opacity-90 whitespace-nowrap shadow-xs"
                  >
                    <span>التمرين التالي</span>
                    <SkipForward className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>

                {/* Row 2 (Helpers): Retry, Show Solution, Hint */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    data-testid="puzzle-retry-btn"
                    onClick={() => {
                      if (!currentPuzzle) return;
                      inlineExplorer.exitExplorer();
                      setBoardFen(currentPuzzle.fen);
                      setStepInLine(0);
                      setLastWrongMove(null);
                      setStatus('playing');
                      setLastMoveUci(undefined);
                    }}
                    className="cm-press inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>إعادة الموقف</span>
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-reveal-btn"
                    onClick={handleRevealSolution}
                    disabled={status === 'solved' || status === 'revealed'}
                    className="cm-press inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-semibold rounded-lg border border-[#B45309] text-[#B45309] dark:text-[#FBBF24] bg-[var(--cm-surface)] hover:bg-[#B45309]/10 disabled:opacity-40 whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>اعرض الحل</span>
                  </button>

                  <button
                    type="button"
                    data-testid="puzzle-hint-btn"
                    onClick={() => setShowHint(true)}
                    disabled={status === 'solved' || status === 'revealed'}
                    className="cm-press inline-flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] disabled:opacity-40 whitespace-nowrap"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>تلميح</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Puzzle Details, Inline Explorer Panel & Post-Solve Feedback Card */}
          <div
            data-testid="puzzle-details-card"
            className="lg:col-span-6 space-y-3.5 p-4 sm:p-5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] min-h-0 lg:h-full lg:overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold">
                  {warmupMode
                    ? `إحماء سريع: تمرين ${currentIndex + 1} من ${activePuzzleList.length}`
                    : `تفاصيل التمرين #${currentIndex + 1}`}
                </h3>
                <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
                  من مباراتك ضد <span className="font-semibold">{currentPuzzle.opponentName}</span> · النقلة{' '}
                  <span className="font-mono">{currentPuzzle.moveNumber}</span> ·{' '}
                  <span className="font-mono">{currentPuzzle.eco}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cm-text-muted)]">
              <div>
                موضوع تقديري:{' '}
                <span className="font-semibold text-[var(--cm-text)]">
                  {currentPuzzle.themeLabelAr}
                </span>
              </div>
              <div>
                المرحلة: {PHASE_ARABIC[currentPuzzle.phase]} · فاصل المراجعة:{' '}
                {currentPuzzle.intervalDays || 1} يوم
              </div>
            </div>

            {/* Inline Explorer Card when exploring puzzle variations / wrong moves */}
            <InlineExplorerPanel
              controller={inlineExplorer}
              isBatchAnalyzing={isBatchAnalyzing}
              exitLabelAr="العودة للتمرين"
              subtitleAr="استكشاف الموقف أو النقلة البديلة في نفس الرقعة"
            />

            {/* Prompt banner */}
            <div className="p-3.5 rounded-md bg-[var(--cm-surface-alt)] text-sm">
              <div className="font-semibold flex items-center gap-2">
                <Play className="w-4 h-4 text-[var(--cm-accent)]" />
                <span>
                  دورك باللون{' '}
                  {currentPuzzle.userColor === 'white' ? 'الأبيض' : 'الأسود'} —
                  جد أفضل نقلة لتجنب الخطأ الذي وقع في المباراة!
                </span>
              </div>
              <div className="text-xs text-[var(--cm-text-muted)] mt-1">
                التقييم قبل الخطأ: <span dir="ltr" className="font-mono">{(currentPuzzle.cpBefore / 100).toFixed(1)}</span> · تفوق الحل على ثاني خيار: <span dir="ltr" className="font-mono">+{currentPuzzle.winDiffOverSecondBest}% Win%</span>
              </div>
            </div>

            {/* Status Feedback: Wrong Try / Hint + Quick Explore Wrong Move */}
            {status === 'wrong_try' && !inlineExplorer.isActive && (
              <div className="cm-panel-slide p-3.5 rounded-md bg-[#DC2626]/12 border border-[#DC2626]/30 text-xs text-[#991B1B] dark:text-[#FCA5A5] space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>
                    نقلة غير دقيقة
                    {lastWrongMove ? ` (${lastWrongMove.san})` : ''}! حاول مرة أخرى.
                  </span>
                </div>
                {showHint && expectedCurrentUci && (
                  <div className="flex items-center gap-1.5 text-[#78350F] dark:text-[#FDE68A]">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      تلميح: حرّك القطعة الموجودة في المربع{' '}
                      <strong dir="ltr" className="font-mono uppercase">
                        {expectedCurrentUci.slice(0, 2)}
                      </strong>{' '}
                      (المربع المظلل باللون الذهبي على الرقعة).
                    </span>
                  </div>
                )}
                {lastWrongMove && (
                  <button
                    type="button"
                    data-testid="puzzle-explore-wrong-move-btn"
                    onClick={() =>
                      inlineExplorer.startAtPosition(
                        effectivePuzzleFen,
                        lastWrongMove.uci
                      )
                    }
                    className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] text-xs font-bold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      استكشف <span dir="ltr" className="font-mono">{lastWrongMove.san}</span> بالمستكشف (لماذا هي خطأ؟)
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Status Feedback: Solved or Revealed */}
            {(status === 'solved' || status === 'revealed') && (
              <div
                className={`cm-panel-slide p-4 rounded-md border text-xs space-y-2.5 ${
                  status === 'solved'
                    ? 'bg-[var(--cm-surface-alt)] border-[var(--cm-accent)] text-[var(--cm-text)]'
                    : 'bg-[#D97706]/10 border-[#D97706]/35 text-[#78350F] dark:text-[#FDE68A]'
                }`}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  {status === 'solved' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--cm-accent)] shrink-0" />
                      <span>
                        أحسنت! حللتَ التمرين بنجاح — سيعود للمراجعة بعد{' '}
                        {madeWrongTry ? 1 : currentPuzzle.intervalDays <= 1 ? 3 : 7} أيام. (يمكنك لعب أي نقلة الآن للاستكشاف!)
                      </span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="w-4 h-4 shrink-0" />
                      <span>تم عرض الحل — سيعود التمرين للمراجعة بعد يوم واحد. (الرقعة متاحة للاستكشاف!)</span>
                    </>
                  )}
                </div>

                <div className="p-3 rounded bg-[var(--cm-surface)] text-[var(--cm-text)] space-y-1.5 border border-[var(--cm-border)]">
                  <div>
                    <span className="text-[var(--cm-text-muted)]">
                      النقلة التي لعبتها فعلاً في المباراة:{' '}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]"
                    >
                      {currentPuzzle.playedMoveSan} (??)
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--cm-text-muted)]">
                      أفضل سلسلة نقلات (Stockfish):{' '}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono font-bold text-[var(--cm-text)]"
                    >
                      {currentPuzzle.solutionLineSan.join(' → ')}
                    </span>
                  </div>
                  <p className="leading-relaxed pt-1">
                    <strong>لماذا كانت نقلتك خاطئة؟ </strong>
                    {currentPuzzle.explanationAr}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenGameAtPly(currentPuzzle.gameId, currentPuzzle.ply)
                    }
                    className="cm-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)]"
                  >
                    <span>افتح المباراة الأصلية عند النقلة #{currentPuzzle.moveNumber}</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

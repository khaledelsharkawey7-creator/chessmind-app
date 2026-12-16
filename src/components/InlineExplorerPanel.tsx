import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { AppLanguage, ExplorerCandidateLine, PlayerColor } from '../types/chess';
import { explorerStockfishService } from '../services/stockfishEngine';
import type { BoardArrow } from './ChessBoard';
import {
  buildCandidateArrowsFromLines,
  computeTerminalEvalFallback,
  createExplorerHistory,
  InlineExplorerHistoryState,
  InlineExplorerStep,
  jumpExplorerToStep,
  pushExplorerMove,
  resetExplorerToRoot,
  startExplorerHistoryAt,
  stepExplorerBack,
  stepExplorerForward,
} from '../utils/inlineExplorerLogic';
import { playChessMoveSound } from '../utils/chessSound';

export interface UseInlineExplorerOptions {
  baseFen: string;
  resetKey: string;
  isBatchAnalyzing?: boolean;
  defaultDepth?: number;
}

export interface InlineExplorerController {
  isActive: boolean;
  steps: InlineExplorerStep[];
  stepIndex: number;
  activeFen: string;
  lastMoveUci?: string;
  sideToMove: PlayerColor;
  depth: number;
  setDepth: (d: number) => void;
  candidateLines: ExplorerCandidateLine[];
  currentDepthReached: number;
  isSearching: boolean;
  explorerArrows: BoardArrow[];
  evalWhiteCp: number;
  evalWhiteMate: number | null;
  startAtPosition: (fen: string, firstMoveUci?: string) => void;
  playMove: (uci: string) => boolean;
  stepBack: () => void;
  stepForward: () => void;
  jumpToStep: (idx: number) => void;
  resetToRoot: () => void;
  exitExplorer: () => void;
}

export function useInlineExplorer({
  baseFen,
  resetKey,
  isBatchAnalyzing = false,
  defaultDepth = 15,
}: UseInlineExplorerOptions): InlineExplorerController {
  const [history, setHistory] = useState<InlineExplorerHistoryState>(() =>
    createExplorerHistory(baseFen, false)
  );
  const historyRef = useRef<InlineExplorerHistoryState>(history);
  const baseFenRef = useRef<string>(baseFen);
  baseFenRef.current = baseFen;

  const commitHistory = useCallback((next: InlineExplorerHistoryState) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  const [depth, setDepth] = useState<number>(defaultDepth);
  const [candidateLines, setCandidateLines] = useState<ExplorerCandidateLine[]>([]);
  const [currentDepthReached, setCurrentDepthReached] = useState<number>(0);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const searchRequestSeqRef = useRef<number>(0);

  const { isActive, steps, stepIndex } = history;

  // Automatically exit inline variation when underlying context changes (game ply, puzzle id, regret item)
  useEffect(() => {
    commitHistory(createExplorerHistory(baseFenRef.current, false));
    setCandidateLines([]);
    setCurrentDepthReached(0);
    setIsSearching(false);
    explorerStockfishService.stop();
  }, [resetKey, commitHistory]);

  // Terminate worker cleanly on unmount
  useEffect(() => {
    return () => {
      explorerStockfishService.terminate();
    };
  }, []);

  const currentStep = steps[stepIndex] || { fen: baseFen };
  const activeFen = isActive ? currentStep.fen : baseFen;

  const sideToMove: PlayerColor = useMemo(() => {
    return activeFen.split(' ')[1] === 'b' ? 'black' : 'white';
  }, [activeFen]);

  // Run live Stockfish MultiPV=3 whenever Inline Explorer is active or position/step changes
  useEffect(() => {
    const reqSeq = ++searchRequestSeqRef.current;

    if (!isActive) {
      return;
    }
    if (isBatchAnalyzing) {
      explorerStockfishService.terminate();
      setIsSearching(false);
      setCandidateLines([]);
      setCurrentDepthReached(0);
      return;
    }

    let cancelled = false;
    setCandidateLines([]);
    setCurrentDepthReached(0);
    setIsSearching(true);

    explorerStockfishService
      .analyzePositionMultiPv3(activeFen, depth, (partialLines, infoDepth) => {
        if (!cancelled && reqSeq === searchRequestSeqRef.current) {
          setCandidateLines(partialLines);
          setCurrentDepthReached(infoDepth);
        }
      })
      .then((finalLines) => {
        if (!cancelled && reqSeq === searchRequestSeqRef.current) {
          setCandidateLines(finalLines);
          setIsSearching(false);
        }
      })
      .catch(() => {
        if (!cancelled && reqSeq === searchRequestSeqRef.current) {
          setIsSearching(false);
        }
      });

    return () => {
      cancelled = true;
      explorerStockfishService.stop();
    };
  }, [isActive, activeFen, stepIndex, depth, isBatchAnalyzing]);

  const startAtPosition = useCallback(
    (fen: string, firstMoveUci?: string) => {
      const next = startExplorerHistoryAt(fen, firstMoveUci);
      commitHistory(next);
      setCandidateLines([]);
      setCurrentDepthReached(0);
    },
    [commitHistory]
  );

  const playMove = useCallback(
    (uci: string): boolean => {
      const { nextState, moved } = pushExplorerMove(
        historyRef.current,
        uci,
        baseFenRef.current
      );
      if (!moved) return false;
      commitHistory(nextState);
      setCandidateLines([]);
      setCurrentDepthReached(0);
      return true;
    },
    [commitHistory]
  );

  const stepBack = useCallback(() => {
    const { nextState, didMove, step } = stepExplorerBack(historyRef.current);
    if (!didMove) return;
    commitHistory(nextState);
    setCandidateLines([]);
    setCurrentDepthReached(0);
    playChessMoveSound({ san: step?.san || '' });
  }, [commitHistory]);

  const stepForward = useCallback(() => {
    const { nextState, didMove, step } = stepExplorerForward(historyRef.current);
    if (!didMove) return;
    commitHistory(nextState);
    setCandidateLines([]);
    setCurrentDepthReached(0);
    playChessMoveSound({ san: step?.san || '' });
  }, [commitHistory]);

  const jumpToStep = useCallback(
    (idx: number) => {
      const { nextState, didMove, step } = jumpExplorerToStep(
        historyRef.current,
        idx
      );
      if (!didMove) return;
      commitHistory(nextState);
      setCandidateLines([]);
      setCurrentDepthReached(0);
      playChessMoveSound({ san: step?.san || '' });
    },
    [commitHistory]
  );

  const resetToRoot = useCallback(() => {
    const { nextState, didMove } = resetExplorerToRoot(historyRef.current);
    if (!didMove) return;
    commitHistory(nextState);
    setCandidateLines([]);
    setCurrentDepthReached(0);
    playChessMoveSound({ san: '' });
  }, [commitHistory]);

  const exitExplorer = useCallback(() => {
    commitHistory(createExplorerHistory(baseFenRef.current, false));
    setCandidateLines([]);
    setCurrentDepthReached(0);
    setIsSearching(false);
    explorerStockfishService.terminate();
  }, [commitHistory]);

  const explorerArrows = useMemo(() => {
    if (!isActive) return [];
    return buildCandidateArrowsFromLines(candidateLines);
  }, [isActive, candidateLines]);

  const { evalWhiteCp, evalWhiteMate } = useMemo(() => {
    const topLine = candidateLines[0];
    if (topLine) {
      return {
        evalWhiteCp: topLine.cp ?? 0,
        evalWhiteMate: topLine.mate ?? null,
      };
    }
    const fallback = computeTerminalEvalFallback(activeFen);
    return {
      evalWhiteCp: fallback.cp,
      evalWhiteMate: fallback.mate,
    };
  }, [candidateLines, activeFen]);

  return {
    isActive,
    steps,
    stepIndex,
    activeFen,
    lastMoveUci: isActive ? currentStep.uci : undefined,
    sideToMove,
    depth,
    setDepth,
    candidateLines,
    currentDepthReached,
    isSearching,
    explorerArrows,
    evalWhiteCp,
    evalWhiteMate,
    startAtPosition,
    playMove,
    stepBack,
    stepForward,
    jumpToStep,
    resetToRoot,
    exitExplorer,
  };
}

interface InlineExplorerPanelProps {
  controller: InlineExplorerController;
  isBatchAnalyzing?: boolean;
  exitLabelAr?: string;
  subtitleAr?: string;
  language?: AppLanguage;
}

export const InlineExplorerPanel: React.FC<InlineExplorerPanelProps> = ({
  controller,
  isBatchAnalyzing = false,
  exitLabelAr,
  subtitleAr,
  language = 'ar',
}) => {
  if (!controller.isActive) return null;
  const isAr = language === 'ar';
  const resolvedExitLabel =
    exitLabelAr || (isAr ? 'العودة للمسار الأصلي' : 'Return to Game');
  const resolvedSubtitle =
    subtitleAr || (isAr ? 'تفرّع مباشر في مكانك' : 'Explore variations in place');

  return (
    <div
      data-testid="inline-explorer-panel"
      className="cm-panel-slide rounded-xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] p-3.5 space-y-3 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--cm-text)] truncate">
              {isAr ? 'وضع المستكشف التفاعلي' : 'Interactive Explorer'}
            </div>
            <div className="text-[11px] text-[var(--cm-text-muted)] truncate">
              {resolvedSubtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[11px]">
            <Cpu className="w-3 h-3 text-[var(--cm-accent)]" />
            <select
              aria-label={isAr ? 'عمق المستكشف المدمج' : 'Inline explorer depth'}
              value={controller.depth}
              onChange={(e) => controller.setDepth(Number(e.target.value))}
              className="bg-transparent font-mono font-bold focus:outline-none text-[var(--cm-text)]"
            >
              <option value={14}>D14</option>
              <option value={15}>D15</option>
              <option value={16}>D16</option>
              <option value={18}>D18</option>
            </select>
          </div>

          <button
            type="button"
            data-testid="inline-explorer-exit-btn"
            onClick={controller.exitExplorer}
            className="cm-press inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] text-xs font-bold whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>{resolvedExitLabel}</span>
          </button>
        </div>
      </div>

      {/* Variation Navigation & Move Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" dir="ltr">
          <button
            type="button"
            data-testid="inline-explorer-reset-btn"
            onClick={controller.resetToRoot}
            disabled={controller.stepIndex === 0}
            aria-label={isAr ? 'بداية التفرع' : 'Reset variation'}
            className="cm-press p-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="inline-explorer-back-btn"
            onClick={controller.stepBack}
            disabled={controller.stepIndex === 0}
            aria-label={isAr ? 'النقلة السابقة في التفرع' : 'Previous move in variation'}
            className="cm-press p-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span
            data-testid="inline-explorer-counter"
            className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--cm-surface-alt)] rounded border border-[var(--cm-border)] tabular-nums"
          >
            {controller.stepIndex} / {controller.steps.length - 1}
          </span>
          <button
            type="button"
            data-testid="inline-explorer-forward-btn"
            onClick={controller.stepForward}
            disabled={controller.stepIndex >= controller.steps.length - 1}
            aria-label={isAr ? 'النقلة التالية في التفرع' : 'Next move in variation'}
            className="cm-press p-1.5 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
          {controller.isSearching
            ? isAr
              ? `جاري الحساب... عمق ${controller.currentDepthReached}/${controller.depth}`
              : `Analyzing... Depth ${controller.currentDepthReached}/${controller.depth}`
            : isAr
            ? `أفضل 3 خطوط • عمق ${controller.currentDepthReached || controller.depth}`
            : `Top 3 lines • Depth ${controller.currentDepthReached || controller.depth}`}
        </span>
      </div>

      {/* Played Variation Chips */}
      {controller.steps.length > 1 && (
        <div
          dir="ltr"
          data-testid="inline-explorer-steps"
          className="flex flex-wrap items-center gap-1 p-2 rounded-lg bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] max-h-24 overflow-y-auto"
        >
          {controller.steps.slice(1).map((st, idx) => {
            const targetIdx = idx + 1;
            const active = controller.stepIndex === targetIdx;
            return (
              <button
                key={`${targetIdx}-${st.uci}`}
                type="button"
                onClick={() => controller.jumpToStep(targetIdx)}
                className={`cm-press px-2 py-0.5 rounded text-xs font-mono font-semibold ${
                  active
                    ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)]'
                    : 'bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
                }`}
              >
                {st.san}
              </button>
            );
          })}
        </div>
      )}

      {/* Batch lock or Candidate Lines */}
      {isBatchAnalyzing ? (
        <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-600/35 text-xs text-[var(--cm-text)]">
          {isAr
            ? 'التحليل الجماعي يعمل حالياً — أوقفه مؤقتاً لتشغيل محرك المستكشف.'
            : 'Batch analysis is currently running — pause it to run the Explorer engine.'}
        </div>
      ) : controller.candidateLines.length === 0 ? (
        <div className="py-3 text-center text-xs text-[var(--cm-text-muted)]">
          {controller.isSearching
            ? isAr
              ? 'جاري حساب أفضل 3 نقلات...'
              : 'Calculating top 3 moves...'
            : isAr
            ? 'لا توجد نقلات قانونية متاحة في هذا الموقف.'
            : 'No legal moves available in this position.'}
        </div>
      ) : (
        <div className="space-y-1.5">
          {controller.candidateLines.map((line) => {
            const rankBadgeClass =
              line.multipv === 1
                ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                : line.multipv === 2
                ? 'bg-[#B45309] text-white border-[#B45309]'
                : 'bg-[#2563EB] text-white border-[#2563EB]';
            return (
              <button
                key={`${line.multipv}-${line.uci}`}
                type="button"
                data-testid={`inline-explorer-candidate-${line.multipv}`}
                onClick={() => {
                  const ok = controller.playMove(line.uci);
                  if (ok) {
                    playChessMoveSound({ san: line.san });
                  }
                }}
                className="cm-press w-full text-start p-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 hover:border-[var(--cm-accent)] hover:bg-[var(--cm-surface-hover)] flex items-center justify-between gap-2 group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`w-5 h-5 rounded text-[11px] font-mono font-bold flex items-center justify-center shrink-0 border ${rankBadgeClass}`}
                  >
                    #{line.multipv}
                  </span>
                  <span
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded bg-[var(--cm-surface)] font-mono font-bold text-[11px] text-[var(--cm-text)] shrink-0 tabular-nums"
                  >
                    {line.evalText}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono font-bold text-xs text-[var(--cm-text)] shrink-0"
                  >
                    {line.san}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] text-[var(--cm-text-muted)] truncate"
                  >
                    {line.pvSan.slice(1).join(' ')}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[var(--cm-text)] opacity-80 group-hover:opacity-100 inline-flex items-center gap-1 shrink-0">
                  <Play className="w-3 h-3" />
                  <span>{isAr ? 'العبها' : 'Play'}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

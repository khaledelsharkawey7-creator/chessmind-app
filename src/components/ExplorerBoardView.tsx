import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  AnalyzedGame,
  AppLanguage,
  ExplorerCandidateLine,
  PlayerColor,
} from '../types/chess';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { EvaluationBar } from './EvaluationBar';
import { explorerStockfishService } from '../services/stockfishEngine';
import { buildCandidateArrowsFromLines } from '../utils/inlineExplorerLogic';
import { playChessMoveSound } from '../utils/chessSound';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  Eye,
  EyeOff,
  FlipHorizontal,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

interface ExplorerBoardViewProps {
  games: AnalyzedGame[];
  initialGameId?: string | null;
  initialFen?: string | null;
  isBatchAnalyzing: boolean;
  language: AppLanguage;
}

interface HistoryStep {
  fen: string;
  san?: string;
  uci?: string;
}

const INITIAL_FEN = new Chess().fen();

export const ExplorerBoardView: React.FC<ExplorerBoardViewProps> = ({
  games,
  initialGameId,
  initialFen,
  isBatchAnalyzing,
  language,
}) => {
  const isAr = language === 'ar';
  const [selectedGameId, setSelectedGameId] = useState<string>(
    initialGameId || ''
  );
  const [orientation, setOrientation] = useState<PlayerColor>('white');
  const [explorerDepth, setExplorerDepth] = useState<number>(16);
  const [historySteps, setHistorySteps] = useState<HistoryStep[]>([
    { fen: initialFen || INITIAL_FEN },
  ]);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [candidateLines, setCandidateLines] = useState<ExplorerCandidateLine[]>([]);
  const [currentDepthReached, setCurrentDepthReached] = useState<number>(0);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [showEngineArrows, setShowEngineArrows] = useState<boolean>(true);
  const [fenInput, setFenInput] = useState<string>('');
  const [searchTrigger, setSearchTrigger] = useState<number>(0);
  const searchRequestSeqRef = useRef<number>(0);
  const prevStepIndexRef = useRef<number>(0);
  const skipNextStepSoundRef = useRef<boolean>(false);

  const loadGameIntoExplorer = (game: AnalyzedGame) => {
    explorerStockfishService.resetEngineState();
    setCandidateLines([]);
    setCurrentDepthReached(0);
    const steps: HistoryStep[] = [{ fen: INITIAL_FEN }];
    for (const m of game.moves) {
      steps.push({
        fen: m.fenAfter,
        san: m.san,
        uci: m.uci,
      });
    }
    setOrientation(game.userColor);
    setHistorySteps(steps);
    setStepIndex(0);
    setSearchTrigger((n) => n + 1);
  };

  useEffect(() => {
    if (initialFen) {
      setSelectedGameId('');
      setHistorySteps([{ fen: initialFen }]);
      setStepIndex(0);
      return;
    }
    if (initialGameId) {
      const found = games.find((g) => g.gameId === initialGameId);
      if (found) {
        setSelectedGameId(found.gameId);
        loadGameIntoExplorer(found);
      }
    }
  }, [initialGameId, initialFen]);

  useEffect(() => {
    return () => {
      explorerStockfishService.terminate();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) =>
          isAr ? Math.min(historySteps.length - 1, i + 1) : Math.max(0, i - 1)
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStepIndex((i) =>
          isAr ? Math.max(0, i - 1) : Math.min(historySteps.length - 1, i + 1)
        );
      } else if (e.key === 'Home') {
        e.preventDefault();
        setStepIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setStepIndex(historySteps.length - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historySteps.length, isAr]);

  const currentStep = historySteps[stepIndex] || { fen: INITIAL_FEN };
  const currentFen = currentStep.fen;

  useEffect(() => {
    if (prevStepIndexRef.current === stepIndex) return;
    prevStepIndexRef.current = stepIndex;
    if (skipNextStepSoundRef.current) {
      skipNextStepSoundRef.current = false;
      return;
    }
    playChessMoveSound({ san: currentStep.san || '' });
  }, [stepIndex, currentStep.san]);

  const sideToMove: PlayerColor = useMemo(() => {
    const turnPart = currentFen.split(' ')[1];
    return turnPart === 'b' ? 'black' : 'white';
  }, [currentFen]);

  const isPositionGameOver = useMemo(() => {
    try {
      const chess = new Chess(currentFen);
      return chess.isGameOver() || chess.moves().length === 0;
    } catch {
      return false;
    }
  }, [currentFen]);

  useEffect(() => {
    const reqSeq = ++searchRequestSeqRef.current;

    if (isBatchAnalyzing) {
      explorerStockfishService.terminate();
      setEngineError(null);
      setIsSearching(false);
      setCandidateLines([]);
      setCurrentDepthReached(0);
      return;
    }

    if (isPositionGameOver) {
      explorerStockfishService.stop();
      setEngineError(null);
      setIsSearching(false);
      setCandidateLines([]);
      setCurrentDepthReached(0);
      return;
    }

    let cancelled = false;
    setEngineError(null);
    setCandidateLines([]);
    setCurrentDepthReached(0);
    setIsSearching(true);

    const MAX_AUTO_RETRIES = 2;
    const runSearchWithRetries = async () => {
      for (let attempt = 0; attempt <= MAX_AUTO_RETRIES; attempt++) {
        if (cancelled || reqSeq !== searchRequestSeqRef.current) {
          return;
        }
        try {
          const finalLines = await explorerStockfishService.analyzePositionMultiPv3(
            currentFen,
            explorerDepth,
            (partialLines, infoDepth) => {
              if (!cancelled && reqSeq === searchRequestSeqRef.current) {
                setCandidateLines(partialLines);
                setCurrentDepthReached(infoDepth);
              }
            }
          );
          if (cancelled || reqSeq !== searchRequestSeqRef.current) {
            return;
          }
          if (finalLines.length === 0) {
            throw new Error(
              isAr
                ? 'لم يتمكن المحرك من إرجاع نقلات مرشحة لهذه الوضعية.'
                : 'Engine returned no candidate lines for this position.'
            );
          }
          setCandidateLines(finalLines);
          setIsSearching(false);
          return;
        } catch (err) {
          if (cancelled || reqSeq !== searchRequestSeqRef.current) {
            return;
          }
          if (attempt < MAX_AUTO_RETRIES) {
            explorerStockfishService.terminate();
            setCandidateLines([]);
            setCurrentDepthReached(0);
            continue;
          }
          setEngineError(
            err instanceof Error ? err.message : String(err || 'Engine error')
          );
          setIsSearching(false);
        }
      }
    };

    const debounceTimer = setTimeout(() => {
      if (!cancelled && reqSeq === searchRequestSeqRef.current) {
        void runSearchWithRetries();
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(debounceTimer);
      explorerStockfishService.stop();
    };
  }, [currentFen, explorerDepth, isBatchAnalyzing, isPositionGameOver, isAr, searchTrigger]);

  const executeUciMoveOnBoard = (uci: string, fromInteractiveBoard: boolean = false) => {
    if (!uci || uci.length < 4) return;
    try {
      const chess = new Chess(currentFen);
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length >= 5 ? uci[4] : undefined;
      const moveObj = chess.move({ from, to, promotion });
      if (!moveObj) return;

      if (fromInteractiveBoard) {
        skipNextStepSoundRef.current = true;
      }
      const nextSteps = historySteps.slice(0, stepIndex + 1);
      nextSteps.push({
        fen: chess.fen(),
        san: moveObj.san,
        uci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`,
      });
      setHistorySteps(nextSteps);
      setStepIndex(nextSteps.length - 1);
    } catch {
      // ignore invalid move
    }
  };

  // Non-green ranked candidate arrows (#1 Black, #2 Amber, #3 Blue)
  const explorerArrows: BoardArrow[] = useMemo(() => {
    return buildCandidateArrowsFromLines(candidateLines);
  }, [candidateLines]);

  const { evalWhiteCp, evalWhiteMate } = useMemo(() => {
    const topLine = candidateLines[0];
    if (topLine) {
      return {
        evalWhiteCp: topLine.cp ?? 0,
        evalWhiteMate: topLine.mate ?? null,
      };
    }
    try {
      const checkChess = new Chess(currentFen);
      if (checkChess.isCheckmate()) {
        return {
          evalWhiteCp: checkChess.turn() === 'w' ? -10000 : 10000,
          evalWhiteMate: checkChess.turn() === 'w' ? -1 : 1,
        };
      }
    } catch {
      // ignore invalid fen
    }
    return { evalWhiteCp: 0, evalWhiteMate: null as number | null };
  }, [candidateLines, currentFen]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 lg:overflow-hidden">
      {/* Header Bar */}
      <div className="shrink-0 bg-[var(--cm-surface)] border border-[var(--cm-border)] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--cm-text)]">
              {isAr
                ? 'وضع الاستكشاف والرقعة التفاعلية'
                : 'Interactive Explorer & Analysis Board'}
            </h2>
            <p className="text-xs text-[var(--cm-text-muted)]">
              {isAr
                ? 'يعرض أفضل 3 نقلات مقترحة للطرف الذي عليه الدور مع أسهم متدرجة السماكة وتنفيذ مباشر بالنقر'
                : 'Shows top 3 candidate moves for the side to move with ranked arrows & click-to-play'}
            </p>
          </div>
        </div>

        {/* Game selector & Depth selector */}
        <div className="flex flex-wrap items-center gap-2">
          {games.length > 0 && (
            <select
              aria-label={isAr ? 'اختر مباراة للاستكشاف' : 'Select game to explore'}
              value={selectedGameId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedGameId(id);
                if (!id) {
                  explorerStockfishService.resetEngineState();
                  setCandidateLines([]);
                  setCurrentDepthReached(0);
                  setHistorySteps([{ fen: INITIAL_FEN }]);
                  setStepIndex(0);
                  setSearchTrigger((n) => n + 1);
                  return;
                }
                const found = games.find((g) => g.gameId === id);
                if (found) loadGameIntoExplorer(found);
              }}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)] max-w-[210px] truncate"
            >
              <option value="">
                {isAr
                  ? 'رقعة حرة — استيراد مباراة...'
                  : 'Free board — Import a game...'}
              </option>
              {games.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  [{g.platform === 'chess.com' ? 'Chess.com' : 'Lichess'}]{' '}
                  {isAr ? 'ضد' : 'vs'} {g.opponentName} ({g.eco})
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-xs">
            <Cpu className="w-3.5 h-3.5 text-[var(--cm-accent)]" />
            <span>{isAr ? 'العمق:' : 'Depth:'}</span>
            <select
              aria-label={isAr ? 'عمق محرك Stockfish في المستكشف' : 'Explorer Stockfish Depth'}
              value={explorerDepth}
              onChange={(e) => setExplorerDepth(Number(e.target.value))}
              className="bg-transparent font-mono font-bold focus:outline-none"
            >
              <option value={14}>14 ({isAr ? 'سريع' : 'Fast'})</option>
              <option value={16}>16 ({isAr ? 'متوازن' : 'Balanced'})</option>
              <option value={18}>18 ({isAr ? 'عميق' : 'Deep'})</option>
              <option value={19}>19 ({isAr ? 'أقصى دقة' : 'Max'})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mutual exclusion notice if Batch Analysis is running */}
      {isBatchAnalyzing && (
        <div
          data-testid="explorer-batch-locked-banner"
          className="shrink-0 p-3 rounded-xl bg-amber-500/15 border border-amber-600/40 text-xs text-amber-900 dark:text-amber-200 font-medium"
        >
          {isAr
            ? '⚠️ التحليل الجماعي يعمل حالياً. يتم إيقاف محرك الاستكشاف مؤقتاً حتى انتهاء التحليل أو إيقافه.'
            : '⚠️ Batch Analysis is currently running. The Explorer engine is paused until batch analysis finishes or is paused.'}
        </div>
      )}

      {/* Main Responsive Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start lg:items-stretch lg:overflow-hidden">
        {/* Board Column */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center gap-2.5 min-h-0 lg:overflow-hidden">
          <div className="w-full max-w-[468px] lg:max-w-[min(100%,460px,calc(100vh-16.5rem))] mx-auto">
            <ChessBoard
              fen={currentFen}
              orientation={orientation}
              interactive={true}
              language={language}
              onMove={(uci) => executeUciMoveOnBoard(uci, true)}
              lastMoveUci={currentStep.uci}
              arrows={explorerArrows}
              showArrows={showEngineArrows}
              allowUserArrows={true}
              evalBar={
                <EvaluationBar
                  whiteCp={evalWhiteCp}
                  whiteMate={evalWhiteMate}
                  orientation={orientation}
                  isSearching={isSearching}
                  language={language}
                />
              }
            />
          </div>

          {/* Board Navigation Controls */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => setStepIndex(0)}
              disabled={stepIndex === 0}
              className="cm-press p-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] disabled:opacity-40 hover:bg-[var(--cm-surface-hover)]"
              title={isAr ? 'البداية' : 'Start'}
            >
              <ChevronsRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={stepIndex === 0}
              className="cm-press px-3 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] disabled:opacity-40 hover:bg-[var(--cm-surface-hover)] text-xs font-semibold flex items-center gap-1"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              {isAr ? 'تراجع' : 'Back'}
            </button>
            <span className="px-2.5 py-1 text-xs font-mono bg-[var(--cm-surface-alt)] rounded-md border border-[var(--cm-border)] tabular-nums">
              {stepIndex} / {historySteps.length - 1}
            </span>
            <button
              type="button"
              onClick={() =>
                setStepIndex((i) => Math.min(historySteps.length - 1, i + 1))
              }
              disabled={stepIndex >= historySteps.length - 1}
              className="cm-press px-3 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] disabled:opacity-40 hover:bg-[var(--cm-surface-hover)] text-xs font-semibold flex items-center gap-1"
            >
              {isAr ? 'تقدم' : 'Next'}
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setStepIndex(historySteps.length - 1)}
              disabled={stepIndex >= historySteps.length - 1}
              className="cm-press p-2 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] disabled:opacity-40 hover:bg-[var(--cm-surface-hover)]"
              title={isAr ? 'النهاية' : 'End'}
            >
              <ChevronsLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() =>
                setOrientation((o) => (o === 'white' ? 'black' : 'white'))
              }
              className="cm-press px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-xs flex items-center gap-1"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              {isAr ? 'قلب الرقعة' : 'Flip'}
            </button>
            <button
              type="button"
              data-testid="toggle-explorer-arrows-btn"
              onClick={() => setShowEngineArrows((v) => !v)}
              className={`cm-press px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                showEngineArrows
                  ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                  : 'border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
              }`}
            >
              {showEngineArrows ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              {isAr ? 'أسهم المحرك' : 'Engine Arrows'}
            </button>
            <button
              type="button"
              onClick={() => {
                explorerStockfishService.resetEngineState();
                setSelectedGameId('');
                setCandidateLines([]);
                setCurrentDepthReached(0);
                setHistorySteps([{ fen: INITIAL_FEN }]);
                setStepIndex(0);
                setSearchTrigger((n) => n + 1);
              }}
              className="cm-press px-2.5 py-1.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-xs flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isAr ? 'وضع ابتدائي' : 'Reset'}
            </button>
          </div>
        </div>

        {/* Right Column: Top 3 Candidate Moves + Custom FEN Loader + Interactive Move History */}
        <div className="lg:col-span-6 space-y-3 min-h-0 lg:h-full lg:overflow-y-auto pr-0.5">
          {/* Top 3 Candidate Moves Panel */}
          <div
            data-testid="explorer-multipv-panel"
            className="bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] rounded-xl p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full border ${
                    sideToMove === 'white'
                      ? 'bg-white border-neutral-500'
                      : 'bg-[#141414] border-neutral-400'
                  }`}
                />
                <span className="text-xs font-bold text-[var(--cm-text)]">
                  {isAr
                    ? `أفضل 3 نقلات مقترحة (${
                        sideToMove === 'white' ? 'دور الأبيض' : 'دور الأسود'
                      })`
                    : `Top 3 Candidate Moves (${
                        sideToMove === 'white' ? 'White to move' : 'Black to move'
                      })`}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                {isSearching
                  ? isAr
                    ? `جاري التحليل... عمق ${currentDepthReached}/${explorerDepth}`
                    : `Analyzing... Depth ${currentDepthReached}/${explorerDepth}`
                  : isAr
                  ? `أفضل 3 خطوط • عمق ${currentDepthReached || explorerDepth}`
                  : `Top 3 lines • Depth ${currentDepthReached || explorerDepth}`}
              </span>
            </div>

            {candidateLines.length === 0 ? (
              <div className="text-xs text-[var(--cm-text-muted)] py-3 text-center space-y-2">
                {isBatchAnalyzing ? (
                  <p>
                    {isAr
                      ? 'بانتظار انتهاء التحليل الجماعي...'
                      : 'Waiting for batch analysis to finish...'}
                  </p>
                ) : isPositionGameOver ? (
                  <p>
                    {isAr
                      ? 'انتهت المباراة أو لا توجد نقلات قانونية متاحة.'
                      : 'Game over or no legal moves available.'}
                  </p>
                ) : engineError ? (
                  <div className="space-y-2">
                    <p className="text-amber-600 dark:text-amber-400 font-medium">
                      {isAr
                        ? 'تعذر تشغيل محرك التحليل لهذه الوضعية.'
                        : 'Could not evaluate this position with the engine.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        explorerStockfishService.terminate();
                        setEngineError(null);
                        setSearchTrigger((n) => n + 1);
                      }}
                      className="cm-press px-3 py-1 rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] text-xs font-semibold hover:bg-[var(--cm-accent-hover)]"
                    >
                      {isAr ? 'إعادة المحاولة' : 'Retry'}
                    </button>
                  </div>
                ) : (
                  <p>
                    {isAr
                      ? 'جاري حساب أفضل 3 نقلات...'
                      : 'Calculating top 3 candidate moves...'}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {candidateLines.map((line) => {
                  const badgeColors =
                    line.multipv === 1
                      ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] border-[var(--cm-accent)]'
                      : line.multipv === 2
                      ? 'bg-[#B45309] text-white border-[#B45309]'
                      : 'bg-[#2563EB] text-white border-[#2563EB]';

                  return (
                    <button
                      key={`${line.multipv}-${line.uci}`}
                      type="button"
                      data-testid={`explorer-candidate-${line.multipv}`}
                      onClick={() => executeUciMoveOnBoard(line.uci)}
                      className="cm-press w-full text-start p-2.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] hover:border-[var(--cm-accent)] flex items-center justify-between gap-2 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-6 h-6 rounded-md text-xs font-mono font-bold flex items-center justify-center shrink-0 border ${badgeColors}`}
                        >
                          #{line.multipv}
                        </span>
                        <span
                          dir="ltr"
                          className="px-2 py-0.5 rounded bg-[var(--cm-surface-alt)] font-mono font-bold text-xs text-[var(--cm-text)] shrink-0"
                        >
                          {line.evalText}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono font-bold text-sm text-[var(--cm-text)] shrink-0"
                        >
                          {line.san}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-xs text-[var(--cm-text-muted)] truncate"
                        >
                          {line.pvSan.slice(1).join(' ')}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--cm-text)] opacity-80 group-hover:opacity-100 flex items-center gap-1 shrink-0">
                        <Play className="w-3 h-3" />
                        {isAr ? 'العبها' : 'Play'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[var(--cm-surface)] border border-[var(--cm-border)] rounded-xl p-3.5 space-y-2">
            <label className="block text-xs font-bold text-[var(--cm-text)]">
              {isAr
                ? 'تحميل وضعية FEN مخصصة للاستكشاف:'
                : 'Load custom FEN position:'}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                dir="ltr"
                aria-label={isAr ? 'حقل وضعية FEN مخصصة' : 'Custom FEN position input'}
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
                placeholder={currentFen}
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs font-mono rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] text-[var(--cm-text)]"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = fenInput.trim();
                  if (!trimmed) return;
                  try {
                    const c = new Chess(trimmed);
                    explorerStockfishService.resetEngineState();
                    setSelectedGameId('');
                    setCandidateLines([]);
                    setCurrentDepthReached(0);
                    setHistorySteps([{ fen: c.fen() }]);
                    setStepIndex(0);
                    setSearchTrigger((n) => n + 1);
                    setFenInput('');
                  } catch {
                    // invalid fen
                  }
                }}
                className="cm-press px-3 py-1.5 rounded-lg bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] text-xs font-semibold hover:bg-[var(--cm-accent-hover)]"
              >
                {isAr ? 'تطبيق FEN' : 'Apply FEN'}
              </button>
            </div>
          </div>

          <div className="bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--cm-text)]">
                {isAr
                  ? 'سجل النقلات على رقعة الاستكشاف (انقر للانتقال أو فرّع بأي نقلة)'
                  : 'Explorer Move History (Click any ply or play a new branch)'}
              </h3>
              <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                {historySteps.length - 1}{' '}
                {isAr
                  ? historySteps.length - 1 >= 3 && historySteps.length - 1 <= 10
                    ? 'أنصاف نقلات'
                    : 'نصف نقلة'
                  : historySteps.length - 1 === 1
                  ? 'ply'
                  : 'plies'}
              </span>
            </div>

            <div
              dir={historySteps.length > 1 ? 'ltr' : isAr ? 'rtl' : 'ltr'}
              className="max-h-[320px] overflow-y-auto p-2 rounded-lg bg-[var(--cm-surface)] border border-[var(--cm-border)] flex flex-wrap gap-1.5"
            >
              {historySteps.slice(1).map((step, idx) => {
                const ply = idx + 1;
                const moveNum = Math.floor(idx / 2) + 1;
                const isWhite = ply % 2 === 1;
                const isActive = stepIndex === ply;
                return (
                  <button
                    key={`${ply}-${step.san}`}
                    type="button"
                    onClick={() => setStepIndex(ply)}
                    className={`cm-press px-2 py-1 rounded text-xs font-mono ${
                      isActive
                        ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] font-bold'
                        : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
                    }`}
                  >
                    {isWhite ? `${moveNum}. ` : ''}
                    {step.san}
                  </button>
                );
              })}
              {historySteps.length <= 1 && (
                <span className="text-xs text-[var(--cm-text-muted)] p-2">
                  {isAr
                    ? 'حرّك أي قطعة على الرقعة أو انقر على إحدى النقلات الـ 3 المقترحة لبدء التفريع.'
                    : 'Move any piece on the board or click one of the 3 suggested moves to start exploring.'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

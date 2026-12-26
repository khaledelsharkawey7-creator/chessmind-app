import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { resolveMistakeExplanation } from '../../utils/mistakeClassifier';
import { formatGamesCount, formatTimesCount } from '../../utils/i18nHelpers';
import { BoardArrow, ChessBoard } from '../ChessBoard';
import { EvaluationBar } from '../EvaluationBar';
import { InlineExplorerPanel, useInlineExplorer } from '../InlineExplorerPanel';
import {
  DEFAULT_MISTAKE_FEN,
  DistributionCard,
  MistakeBoardItem,
  MistakesAnalyticsProps,
} from './shared';

export const MistakesAnalyticsView: React.FC<MistakesAnalyticsProps> = ({
  analytics,
  games = [],
  language = 'ar',
  isBatchAnalyzing = false,
  onOpenGamesDrawer,
  onOpenGameAtPly,
}) => {
  const isAr = language === 'ar';
  const mistakeItems: MistakeBoardItem[] = useMemo(() => {
    const list: MistakeBoardItem[] = [];
    for (const g of games) {
      for (const m of g.moves) {
        if (!m.isUserMove) continue;
        if (m.classification !== 'Blunder' && m.classification !== 'Mistake') continue;
        list.push({
          id: `${g.gameId}_${m.ply}`,
          gameId: g.gameId,
          opponentName: g.opponentName,
          moveNumber: m.moveNumber,
          ply: m.ply,
          userColor: g.userColor,
          classification: m.classification,
          fenBefore: m.fenBefore,
          fenAfter: m.fenAfter,
          playedMoveSan: m.san,
          playedMoveUci: m.uci,
          bestMoveSan: m.bestMoveSan || m.bestMoveUci || '—',
          bestMoveUci: m.bestMoveUci || '',
          opponentReplyUci: m.opponentBestResponseUci || '',
          cpBefore: m.cpBefore,
          cpAfter: m.cpAfter,
          winDrop: Number(m.winLoss.toFixed(1)),
          explanationAr:
            m.mistakeAnnotation?.explanationAr ||
            `خطأ في النقلة ${m.moveNumber} (${m.san}) تسبّب بخسارة ${m.winLoss.toFixed(1)}% من فرص الفوز.`,
          explanationEn: resolveMistakeExplanation(m.mistakeAnnotation, 'en', {
            san: m.san,
            bestSan: m.bestMoveSan || m.bestMoveUci,
            winDrop: m.winLoss,
          }),
          eco: g.eco,
        });
      }
    }
    return list.sort((a, b) => b.winDrop - a.winDrop).slice(0, 20);
  }, [games]);

  const [selectedMistakeIdx, setSelectedMistakeIdx] = useState<number>(0);
  const activeMistake: MistakeBoardItem | null =
    mistakeItems[selectedMistakeIdx] || mistakeItems[0] || null;

  const baseMistakeFen = activeMistake?.fenBefore || DEFAULT_MISTAKE_FEN;

  const inlineExplorer = useInlineExplorer({
    baseFen: baseMistakeFen,
    resetKey: activeMistake?.id || 'none',
    isBatchAnalyzing,
    defaultDepth: 15,
  });

  const mistakeArrows: BoardArrow[] = useMemo(() => {
    if (!activeMistake) return [];
    const arr: BoardArrow[] = [];
    if (activeMistake.bestMoveUci && activeMistake.bestMoveUci.length >= 4) {
      arr.push({
        from: activeMistake.bestMoveUci.slice(0, 2),
        to: activeMistake.bestMoveUci.slice(2, 4),
        color: 'black',
        label: isAr ? 'أفضل نقلة' : 'Best move',
      });
    }
    if (activeMistake.playedMoveUci && activeMistake.playedMoveUci.length >= 4) {
      arr.push({
        from: activeMistake.playedMoveUci.slice(0, 2),
        to: activeMistake.playedMoveUci.slice(2, 4),
        color: 'red',
        label: isAr ? 'النقلة الخاطئة' : 'Mistake played',
      });
    }
    return arr;
  }, [activeMistake, isAr]);

  const handleMistakeBoardMove = (uci: string) => {
    if (!activeMistake) return;
    if (!inlineExplorer.isActive) {
      inlineExplorer.startAtPosition(baseMistakeFen, uci);
    } else {
      inlineExplorer.playMove(uci);
    }
  };

  return (
    <div className="space-y-6">
      {/* Interactive Mistakes Board with compact Explorer toggle right above the board */}
      {activeMistake && (
        <section
          data-testid="mistakes-board-section"
          className="p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-3">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                <span>
                  {isAr
                    ? 'رقعة مراجعة الأخطاء (مع وضع المستكشف المدمج)'
                    : 'Mistakes Review Board (with Inline Explorer)'}
                </span>
              </h3>
              <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
                {isAr
                  ? 'اضغط «وضع المستكشف» فوق الرقعة أو حرّك أي قطعة لتجربة نقلات بديلة لم تُلعب في المباراة مع تقييم فوري.'
                  : 'Click "Explorer Mode" above the board or move any piece to test alternative lines with instant Stockfish eval.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGameAtPly(activeMistake.gameId, activeMistake.ply)}
              className="cm-press px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)]"
            >
              {isAr
                ? `فتح المباراة عند النقلة #${activeMistake.moveNumber}`
                : `Open game at Move #${activeMistake.moveNumber}`}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 flex flex-col items-center space-y-3">
              <div className="w-full max-w-[480px]">
                <ChessBoard
                  fen={
                    inlineExplorer.isActive
                      ? inlineExplorer.activeFen
                      : activeMistake.fenBefore
                  }
                  orientation={activeMistake.userColor}
                  interactive={true}
                  language={language}
                  lastMoveUci={
                    inlineExplorer.isActive ? inlineExplorer.lastMoveUci : undefined
                  }
                  arrows={
                    inlineExplorer.isActive
                      ? inlineExplorer.explorerArrows
                      : mistakeArrows
                  }
                  showArrows={true}
                  allowUserArrows={true}
                  explorerControl={{
                    active: inlineExplorer.isActive,
                    onToggle: () => {
                      if (inlineExplorer.isActive) {
                        inlineExplorer.exitExplorer();
                      } else {
                        inlineExplorer.startAtPosition(baseMistakeFen);
                      }
                    },
                    label: isAr ? 'وضع المستكشف' : 'Explorer Mode',
                    activeLabel: isAr ? 'إغلاق وضع المستكشف' : 'Close Explorer',
                    statusHint: isAr
                      ? 'مفعّل — جرّب أي نقلة حتى التي لم تُلعب'
                      : 'Active — try any move freely on the board',
                    testId: 'mistakes-board-explorer-btn',
                  }}
                  evalBar={
                    <EvaluationBar
                      whiteCp={
                        inlineExplorer.isActive
                          ? inlineExplorer.evalWhiteCp
                          : activeMistake.cpBefore *
                            (activeMistake.userColor === 'white' ? 1 : -1)
                      }
                      whiteMate={
                        inlineExplorer.isActive ? inlineExplorer.evalWhiteMate : null
                      }
                      orientation={activeMistake.userColor}
                      isSearching={
                        inlineExplorer.isActive && inlineExplorer.isSearching
                      }
                      language={language}
                    />
                  }
                  onMove={handleMistakeBoardMove}
                />
              </div>

              <div className="w-full max-w-[480px]">
                <InlineExplorerPanel
                  controller={inlineExplorer}
                  isBatchAnalyzing={isBatchAnalyzing}
                  language={language}
                  exitLabelAr={isAr ? 'العودة لموقف الخطأ' : 'Back to Mistake'}
                  subtitleAr={
                    isAr
                      ? 'تجربة حرة لأي نقلة بديلة على رقعة الأخطاء'
                      : 'Free exploration of alternative moves on the mistakes board'
                  }
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="p-3.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    {isAr
                      ? `ضد ${activeMistake.opponentName} · النقلة ${activeMistake.moveNumber} (${activeMistake.eco})`
                      : `vs ${activeMistake.opponentName} · Move ${activeMistake.moveNumber} (${activeMistake.eco})`}
                  </span>
                  <span className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]">
                    {isAr ? `-${activeMistake.winDrop}% نسبة فوز` : `-${activeMistake.winDrop}% Win%`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    {isAr ? 'لعبتَ:' : 'Played:'}{' '}
                    <strong dir="ltr" className="font-mono text-[#B91C1C] dark:text-[#F87171]">
                      {activeMistake.playedMoveSan} ({activeMistake.classification === 'Blunder' ? '??' : '?'})
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    {isAr ? 'الأفضل:' : 'Best:'}{' '}
                    <strong dir="ltr" className="font-mono text-[var(--cm-text)]">
                      {activeMistake.bestMoveSan}
                    </strong>
                  </span>
                </div>
                <p className="text-[var(--cm-text-muted)] leading-relaxed">
                  {isAr ? activeMistake.explanationAr : activeMistake.explanationEn}
                </p>
              </div>

              <div className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-bg)]/50 divide-y divide-[var(--cm-border)] max-h-[300px] overflow-y-auto">
                {mistakeItems.map((item, idx) => {
                  const isSel = idx === selectedMistakeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedMistakeIdx(idx)}
                      className={`cm-press w-full text-start px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        isSel
                          ? 'bg-[var(--cm-accent-soft)] font-bold'
                          : 'hover:bg-[var(--cm-surface-alt)]/70'
                      }`}
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono text-[#B91C1C] dark:text-[#F87171] font-bold">
                          #{idx + 1}
                        </span>{' '}
                        <span>
                          {isAr ? `ضد ${item.opponentName}` : `vs ${item.opponentName}`}
                        </span>{' '}
                        <span dir="ltr" className="font-mono text-[var(--cm-text-muted)]">
                          ({item.moveNumber}. {item.playedMoveSan} → {item.bestMoveSan})
                        </span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#B91C1C] dark:text-[#F87171] shrink-0">
                        -{item.winDrop}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Heuristic elements disclosure banner */}
      <div className="p-3.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-xs text-[var(--cm-text)] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[var(--cm-accent)] shrink-0 mt-0.5" />
        <div>
          {isAr ? (
            <>
              <strong>توضيح منهجية التصنيف:</strong> يعتمد تصنيف جودة النقلات (خطأ طفيف، خطأ، خطأ فادح) على مقدار تغيّر فرص الفوز وفق تحليل المحرك، بينما يعتمد تحديد{' '}
              <strong>نوع الخطأ التكتيكي أو الموضعي</strong> (قطعة معلقة، شوكة، ربط، هيكل
              بيادق، تبسيط خاطئ) وتقسيم <strong>مرحلة المباراة</strong> على تحليل مباشر
              لوضعية الرقعة وردّ الخصم الأفضل.
            </>
          ) : (
            <>
              <strong>Classification Methodology:</strong> Move quality labels (Inaccuracy, Mistake, Blunder) are computed from engine Win% drops, while{' '}
              <strong>tactical/positional categories</strong> (hanging piece, fork, pin, pawn structure, bad simplification) and{' '}
              <strong>game phase</strong> splits are derived heuristically from the board position and opponent&apos;s best reply.
            </>
          )}
        </div>
      </div>

      {/* Top 5 Recurring Mistake Patterns with Clickable Real Examples */}
      <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            {isAr
              ? 'أكثر 5 أنماط أخطاء متكررة في مبارياتك (مع أمثلة فعلية قابلة للفتح)'
              : 'Top 5 Recurring Mistake Patterns (with Clickable Real Examples)'}
          </h3>
          <span className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'مرتبة حسب التكرار في الأخطاء المتوسطة والفادحة'
              : 'Sorted by frequency across Mistakes and Blunders'}
          </span>
        </div>

        {analytics.top5Patterns.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'لا توجد أخطاء متكررة كافية في العينة الحالية.'
              : 'Not enough recurring mistakes in the current sample.'}
          </div>
        ) : (
          <div className="space-y-3">
            {analytics.top5Patterns.map((pat, idx) => {
              const patTitle = isAr ? pat.titleAr : pat.titleEn;
              return (
                <div
                  key={pat.id}
                  className="p-3.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm">
                      <span className="font-mono text-[var(--cm-text-muted)]">
                        0{idx + 1}.
                      </span>{' '}
                      {patTitle}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr ? `مباريات النمط: ${patTitle}` : `Pattern Games: ${patTitle}`,
                          pat.gameIds
                        )
                      }
                      className="text-xs font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
                    >
                      <span>
                        {isAr
                          ? `تكرر ${formatTimesCount(pat.count, 'ar')} في ${formatGamesCount(pat.gameIds.length, 'ar')}`
                          : `Repeated ${formatTimesCount(pat.count, 'en')} across ${formatGamesCount(pat.gameIds.length, 'en')}`}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clickable Real Examples */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-[var(--cm-text-muted)]">
                      {isAr ? 'أمثلة فعلية من مبارياتك:' : 'Real examples from your games:'}
                    </span>
                    {pat.examples.map((ex, i) => (
                      <button
                        key={`${ex.gameId}_${ex.ply}_${i}`}
                        type="button"
                        onClick={() => onOpenGameAtPly(ex.gameId, ex.ply)}
                        className="cm-press px-2.5 py-1 text-xs rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:border-[var(--cm-accent)] inline-flex items-center gap-1.5"
                      >
                        <span>
                          {isAr ? `ضد ${ex.opponentName}` : `vs ${ex.opponentName}`}
                        </span>
                        <span dir="ltr" className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]">
                          ({ex.moveNumber}. {ex.san})
                        </span>
                        <span className="text-[11px] text-[var(--cm-text)] font-bold">
                          [{isAr ? 'الأفضل:' : 'Best:'}{' '}
                          <span dir="ltr" className="font-mono">
                            {ex.bestMoveSan}
                          </span>
                          ]
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Distribution Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <DistributionCard
          title={isAr ? 'توزيع الأخطاء حسب المرحلة' : 'Errors by Game Phase'}
          subtitle={
            isAr
              ? 'الافتتاح مقابل وسط الدور والنهاية'
              : 'Opening vs. Middlegame and Endgame'
          }
          buckets={analytics.byPhase}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `أخطاء مرحلة ${b.labelAr}` : `${b.labelEn} Phase Errors`,
              b.gameIds
            )
          }
        />
        <DistributionCard
          title={
            isAr
              ? 'توزيع الأخطاء حسب النوع (تقديري)'
              : 'Errors by Category (Heuristic)'
          }
          subtitle={
            isAr
              ? 'تكتيكية مقابل موضعية وتبسيط خاطئ'
              : 'Tactical vs. Positional and Bad Simplifications'
          }
          buckets={analytics.byCategory}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `أخطاء من نوع: ${b.labelAr}` : `Error Type: ${b.labelEn}`,
              b.gameIds
            )
          }
        />
        <DistributionCard
          title={
            isAr
              ? 'حالة الموقف قبل وقوع الخطأ'
              : 'Position State Before Error'
          }
          subtitle={
            isAr
              ? 'هل تخطئ أكثر في المواقف المتعادلة أم الفائزة؟'
              : 'Do you err more in equal, winning, or losing positions?'
          }
          buckets={analytics.byPositionState}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `أخطاء في ${b.labelAr}` : `Errors in ${b.labelEn}`,
              b.gameIds
            )
          }
        />
        <DistributionCard
          title={isAr ? 'الأخطاء حسب القطعة المتورطة' : 'Errors by Piece Involved'}
          subtitle={
            isAr
              ? 'أي قطعة ترتكب بها أكبر عدد من الأخطاء؟'
              : 'Which piece causes the most mistakes?'
          }
          buckets={analytics.byPiece}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `أخطاء القطعة: ${b.labelAr}` : `Piece Errors: ${b.labelEn}`,
              b.gameIds
            )
          }
        />
        <DistributionCard
          title={isAr ? 'الأخطاء حسب نوع الحركة' : 'Errors by Move Kind'}
          subtitle={
            isAr
              ? 'نقلات هادئة مقابل أسر أو كش'
              : 'Quiet moves vs. captures or checks'
          }
          buckets={analytics.byMoveKind}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `أخطاء نوع الحركة: ${b.labelAr}` : `Move Kind Errors: ${b.labelEn}`,
              b.gameIds
            )
          }
        />
      </div>
    </div>
  );
};


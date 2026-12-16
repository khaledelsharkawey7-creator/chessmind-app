import React, { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  GitBranch,
  Info,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ComprehensiveAnalytics,
  DistributionBucket,
  OpeningFamilyRow,
} from '../utils/analyticsEngine';
import {
  AnalyzedGame,
  AppLanguage,
  GameSpeed,
  PlayerColor,
} from '../types/chess';
import {
  filterOpeningFamilies,
  OpeningColorFilter,
} from '../utils/phase2Helpers';
import { BoardArrow, ChessBoard } from './ChessBoard';
import { EvaluationBar } from './EvaluationBar';
import { InlineExplorerPanel, useInlineExplorer } from './InlineExplorerPanel';
import { PersonalOpeningTreeView } from './PersonalOpeningTreeView';

interface CommonAnalyticsProps {
  analytics: ComprehensiveAnalytics;
  language?: AppLanguage;
  onOpenGamesDrawer: (title: string, gameIds: string[]) => void;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
}

interface OpeningsAnalyticsProps extends CommonAnalyticsProps {
  games?: AnalyzedGame[];
  onOpenFetchPanel?: () => void;
}

interface MistakesAnalyticsProps extends CommonAnalyticsProps {
  games?: AnalyzedGame[];
  isBatchAnalyzing?: boolean;
}

interface MistakeBoardItem {
  id: string;
  gameId: string;
  opponentName: string;
  moveNumber: number;
  ply: number;
  userColor: PlayerColor;
  classification: 'Mistake' | 'Blunder';
  fenBefore: string;
  fenAfter: string;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  opponentReplyUci: string;
  cpBefore: number;
  cpAfter: number;
  winDrop: number;
  explanationAr: string;
  eco: string;
}

const DEFAULT_MISTAKE_FEN = new Chess().fen();

const DistributionCard: React.FC<{
  title: string;
  subtitle?: string;
  buckets: DistributionBucket[];
  onSelectBucket: (b: DistributionBucket) => void;
}> = ({ title, subtitle, buckets, onSelectBucket }) => (
  <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs space-y-3">
    <div>
      <h3 className="text-sm font-bold">{title}</h3>
      {subtitle && (
        <p className="text-[11px] text-[var(--cm-text-muted)] mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
    <div className="space-y-2.5">
      {buckets.map((b) => (
        <div key={b.key} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{b.labelAr}</span>
            <button
              type="button"
              onClick={() => onSelectBucket(b)}
              className="font-mono font-bold text-[var(--cm-text)] hover:text-[var(--accent)] hover:underline inline-flex items-center gap-1 tabular-nums"
              title="اضغط لعرض المباريات المنتجة لهذا الرقم"
            >
              <span>
                {b.count} ({b.percentage}%)
              </span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="w-full h-2 rounded-sm bg-[var(--cm-surface-alt)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${Math.min(100, b.percentage)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const OpeningsAnalyticsView: React.FC<OpeningsAnalyticsProps> = ({
  analytics,
  games = [],
  language = 'ar',
  onOpenGamesDrawer,
  onOpenGameAtPly,
  onOpenFetchPanel,
}) => {
  const isAr = language === 'ar';
  const [openingsSubView, setOpeningsSubView] = useState<'summary' | 'tree'>(
    'summary'
  );
  const [expandedFamilies, setExpandedFamilies] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [colorFilter, setColorFilter] = useState<OpeningColorFilter>('all');

  const toggleFamily = (familyKey: string) => {
    setExpandedFamilies((prev) => ({
      ...prev,
      [familyKey]: !prev[familyKey],
    }));
  };

  const filteredWhiteFamilies = useMemo(
    () => filterOpeningFamilies(analytics.whiteOpeningFamilies, searchQuery),
    [analytics.whiteOpeningFamilies, searchQuery]
  );

  const filteredBlackFamilies = useMemo(
    () => filterOpeningFamilies(analytics.blackOpeningFamilies, searchQuery),
    [analytics.blackOpeningFamilies, searchQuery]
  );

  const hasActiveSearch = searchQuery.trim().length > 0;

  const renderOpeningFamilySection = (
    title: string,
    colorBadge: 'white' | 'black',
    families: OpeningFamilyRow[]
  ) => (
    <div
      data-testid={`openings-families-${colorBadge}`}
      className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
              colorBadge === 'white'
                ? 'bg-[#FFFFFF] border-[#787062]'
                : 'bg-[#141413] border-[#8A8172]'
            }`}
          />
          <h3 className="text-sm font-bold text-[var(--cm-text)]">{title}</h3>
        </div>
        <span className="text-xs text-[var(--cm-text-muted)] font-mono">
          {isAr ? `${families.length} عائلة افتتاح` : `${families.length} families`}
        </span>
      </div>

      {families.length === 0 ? (
        <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
          {hasActiveSearch
            ? isAr
              ? 'لا توجد افتتاحيات مطابقة لبحثك بهذا اللون.'
              : 'No openings match your search for this color.'
            : isAr
            ? 'لا توجد مباريات بهذا اللون في العينة الحالية.'
            : 'No games for this color in the current scope.'}
        </div>
      ) : (
        <div className="divide-y divide-[var(--cm-border)]">
          {families.map((fam) => {
            const isExpanded =
              hasActiveSearch || Boolean(expandedFamilies[fam.key]);
            return (
              <div
                key={fam.key}
                data-testid="opening-family-row"
                data-family-name={fam.familyName}
                className="transition-colors"
              >
                {/* Parent Family Summary Row */}
                <div className="p-3 sm:px-4 sm:py-3 hover:bg-[var(--cm-surface-alt)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      data-testid="opening-family-toggle"
                      aria-expanded={isExpanded}
                      aria-label={`${isExpanded ? (isAr ? 'طي' : 'Collapse') : (isAr ? 'توسيع' : 'Expand')} ${fam.familyName}`}
                      onClick={() => toggleFamily(fam.key)}
                      className="cm-press mt-0.5 sm:mt-0 p-1 rounded-md border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] shrink-0"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : isAr ? (
                        <ChevronLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFamily(fam.key)}
                      className="text-start min-w-0 flex-1"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] shrink-0"
                        >
                          {fam.ecoRange}
                        </span>
                        <span className="font-bold text-xs sm:text-sm text-[var(--cm-text)] [overflow-wrap:anywhere]">
                          {fam.familyName}
                        </span>
                        <span className="text-[11px] text-[var(--cm-text-muted)]">
                          ({fam.variations.length}{' '}
                          {fam.variations.length === 1 ? 'تفريع' : 'تفريعات'})
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Family Aggregate Stats */}
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-1.5 text-xs tabular-nums pr-7 sm:pr-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          `مباريات عائلة ${fam.familyName} (${
                            fam.color === 'white' ? 'أبيض' : 'أسود'
                          })`,
                          fam.gameIds
                        )
                      }
                      className="cm-press font-mono font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{fam.gamesCount} مباراة</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>

                    <div className="font-mono text-[11px] sm:text-xs flex items-center gap-1.5 whitespace-nowrap">
                      <span className="text-[var(--cm-text)] font-bold">
                        {fam.winPct}% فوز
                      </span>
                      <span className="text-[var(--cm-text-muted)]">·</span>
                      <span className="text-[var(--cm-text-muted)]">
                        {fam.drawPct}% تعادل
                      </span>
                      <span className="text-[var(--cm-text-muted)]">·</span>
                      <span className="text-[#B91C1C] dark:text-[#F87171]">
                        {fam.lossPct}% خسارة
                      </span>
                    </div>

                    <div className="font-mono text-[11px] sm:text-xs font-semibold text-[var(--cm-text)] whitespace-nowrap">
                      دقة {fam.avgAccuracy.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Expanded Sub-Variations Actually Played by the User */}
                {isExpanded && (
                  <div
                    data-testid="opening-family-variations"
                    className="cm-panel-slide bg-[var(--cm-bg)]/70 border-t border-[var(--cm-border)] divide-y divide-[var(--cm-border)]/70"
                  >
                    {fam.variations.map((v) => (
                      <div
                        key={v.key}
                        data-testid="opening-variation-row"
                        className="py-2.5 px-3 sm:px-6 pr-8 sm:pr-11 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[var(--cm-surface-alt)]/50"
                      >
                        <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="font-mono text-[11px] font-semibold text-[var(--cm-accent)] shrink-0"
                          >
                            {v.eco}
                          </span>
                          <span className="font-medium text-[var(--cm-text)] [overflow-wrap:anywhere]">
                            {v.variationName}
                          </span>
                          <span className="text-[11px] text-[var(--cm-text-muted)] font-mono">
                            (خروج نظرية #{v.avgOutOfBookMove})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-3.5 gap-y-1 font-mono text-[11px] tabular-nums">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenGamesDrawer(
                                `مباريات ${v.eco} ${v.openingName}`,
                                v.gameIds
                              )
                            }
                            className="cm-press font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
                          >
                            <span>{v.gamesCount} مباراة</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                          <span className="whitespace-nowrap">
                            <span className="text-[var(--cm-text)] font-bold">
                              {v.winPct}%
                            </span>
                            {' / '}
                            <span className="text-[var(--cm-text-muted)]">
                              {v.drawPct}%
                            </span>
                            {' / '}
                            <span className="text-[#B91C1C] dark:text-[#F87171]">
                              {v.lossPct}%
                            </span>
                          </span>
                          <span className="font-semibold text-[var(--cm-text)] whitespace-nowrap">
                            دقة الافتتاح {v.avgAccuracy15.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top View Switcher: Families Summary vs Interactive Personal Opening Tree */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={isAr ? 'عرض الافتتاحيات' : 'Openings View'}
          className="inline-flex items-center rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            data-testid="openings-subview-summary"
            aria-selected={openingsSubView === 'summary'}
            onClick={() => setOpeningsSubView('summary')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cm-press ${
              openingsSubView === 'summary'
                ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'ملخص الافتتاحيات' : 'Openings Summary'}</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="openings-subview-tree"
            aria-selected={openingsSubView === 'tree'}
            onClick={() => setOpeningsSubView('tree')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cm-press ${
              openingsSubView === 'tree'
                ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'شجرة افتتاحياتك' : 'Opening Tree'}</span>
          </button>
        </div>
      </div>

      {openingsSubView === 'tree' ? (
        <PersonalOpeningTreeView
          games={games}
          language={language}
          onOpenGameAtPly={onOpenGameAtPly}
          onOpenFetchPanel={onOpenFetchPanel}
        />
      ) : (
        <div className="space-y-6">
          {/* Top 3 Best & Top 3 Worst Openings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-[var(--cm-text)]">
            <Award className="w-4 h-4 shrink-0" />
            <span>أفضل 3 افتتاحيات أداءً ودقةً</span>
          </h3>
          <div className="divide-y divide-[var(--cm-border)] text-xs">
            {analytics.best3Openings.map((op, i) => (
              <div
                key={op.key}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="font-mono font-bold">0{i + 1}.</span>{' '}
                  <span dir="ltr" className="font-mono font-bold text-[var(--cm-text)]">
                    {op.eco}
                  </span>{' '}
                  <span className="font-semibold [overflow-wrap:anywhere]">{op.openingName}</span>{' '}
                  <span className="text-[var(--cm-text-muted)]">
                    ({op.color === 'white' ? 'أبيض' : 'أسود'})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(`أفضل افتتاحية: ${op.eco} ${op.openingName}`, op.gameIds)
                  }
                  className="cm-press font-mono font-bold text-[var(--cm-text)] hover:underline shrink-0 tabular-nums"
                >
                  {op.winPct}% فوز · دقة {op.avgAccuracy15}% ({op.gamesCount} مباريات)
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-[#B91C1C] dark:text-[#F87171]">
            <TrendingDown className="w-4 h-4 shrink-0" />
            <span>أسوأ 3 افتتاحيات تحتاج إلى مراجعة</span>
          </h3>
          <div className="divide-y divide-[var(--cm-border)] text-xs">
            {analytics.worst3Openings.map((op, i) => (
              <div
                key={op.key}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="font-mono font-bold">0{i + 1}.</span>{' '}
                  <span dir="ltr" className="font-mono font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    {op.eco}
                  </span>{' '}
                  <span className="font-semibold [overflow-wrap:anywhere]">{op.openingName}</span>{' '}
                  <span className="text-[var(--cm-text-muted)]">
                    ({op.color === 'white' ? 'أبيض' : 'أسود'})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(`افتتاحية بحاجة للمراجعة: ${op.eco} ${op.openingName}`, op.gameIds)
                  }
                  className="cm-press font-mono font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline shrink-0 tabular-nums"
                >
                  {op.lossPct}% خسارة · دقة {op.avgAccuracy15}% ({op.gamesCount} مباريات)
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Opening Families Search & Color Filter Toolbar */}
      <div
        data-testid="openings-filter-toolbar"
        className="p-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
      >
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--cm-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            data-testid="openings-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث عن افتتاح أو تفريع أو رمز ECO (مثلاً Sicilian أو C50)...'
                : 'Search opening family, variation, or ECO (e.g. Sicilian, C50)...'
            }
            className="w-full ps-9 pe-8 py-2 text-xs rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-bg)] text-[var(--cm-text)] placeholder:text-[var(--cm-text-muted)] focus:outline-none focus:border-[var(--cm-accent)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="absolute top-1/2 -translate-y-1/2 end-2 p-1 rounded hover:bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'all', labelAr: 'الكل', labelEn: 'All' },
              { id: 'white', labelAr: 'أبيض', labelEn: 'White' },
              { id: 'black', labelAr: 'أسود', labelEn: 'Black' },
            ] as Array<{
              id: OpeningColorFilter;
              labelAr: string;
              labelEn: string;
            }>
          ).map((opt) => {
            const active = colorFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`openings-color-${opt.id}`}
                onClick={() => setColorFilter(opt.id)}
                className={`cm-press px-3 py-1.5 rounded-lg text-xs font-bold ${
                  active
                    ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)]'
                    : 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                }`}
              >
                {isAr ? opt.labelAr : opt.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* White vs Black separated Opening Families Accordion */}
      {(colorFilter === 'all' || colorFilter === 'white') &&
        renderOpeningFamilySection(
          isAr ? 'افتتاحياتك باللون الأبيض' : 'White Repertoire Families',
          'white',
          filteredWhiteFamilies
        )}
      {(colorFilter === 'all' || colorFilter === 'black') &&
        renderOpeningFamilySection(
          isAr ? 'افتتاحياتك باللون الأسود' : 'Black Repertoire Families',
          'black',
          filteredBlackFamilies
        )}
        </div>
      )}
    </div>
  );
};

export const MistakesAnalyticsView: React.FC<MistakesAnalyticsProps> = ({
  analytics,
  games = [],
  isBatchAnalyzing = false,
  onOpenGamesDrawer,
  onOpenGameAtPly,
}) => {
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
        label: 'أفضل نقلة',
      });
    }
    if (activeMistake.playedMoveUci && activeMistake.playedMoveUci.length >= 4) {
      arr.push({
        from: activeMistake.playedMoveUci.slice(0, 2),
        to: activeMistake.playedMoveUci.slice(2, 4),
        color: 'red',
        label: 'النقلة الخاطئة',
      });
    }
    return arr;
  }, [activeMistake]);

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
      {/* Interactive Mistakes Board with compact 'وضع المستكشف' toggle right above the board */}
      {activeMistake && (
        <section
          data-testid="mistakes-board-section"
          className="p-4 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cm-border)] pb-3">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                <span>رقعة مراجعة الأخطاء (مع وضع المستكشف المدمج)</span>
              </h3>
              <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
                اضغط «وضع المستكشف» فوق الرقعة أو حرّك أي قطعة لتجربة نقلات بديلة لم تُلعب في المباراة مع تقييم فوري.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGameAtPly(activeMistake.gameId, activeMistake.ply)}
              className="cm-press px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)]"
            >
              فتح المباراة عند النقلة #{activeMistake.moveNumber}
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
                    label: 'وضع المستكشف',
                    activeLabel: 'إغلاق وضع المستكشف',
                    statusHint: 'مفعّل — جرّب أي نقلة حتى التي لم تُلعب',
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
                    />
                  }
                  onMove={handleMistakeBoardMove}
                />
              </div>

              <div className="w-full max-w-[480px]">
                <InlineExplorerPanel
                  controller={inlineExplorer}
                  isBatchAnalyzing={isBatchAnalyzing}
                  exitLabelAr="العودة لموقف الخطأ"
                  subtitleAr="تجربة حرة لأي نقلة بديلة على رقعة الأخطاء"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="p-3.5 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    ضد {activeMistake.opponentName} · النقلة {activeMistake.moveNumber} ({activeMistake.eco})
                  </span>
                  <span className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]">
                    -{activeMistake.winDrop}% Win%
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    لعبتَ:{' '}
                    <strong dir="ltr" className="font-mono text-[#B91C1C] dark:text-[#F87171]">
                      {activeMistake.playedMoveSan} ({activeMistake.classification === 'Blunder' ? '??' : '?'})
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    الأفضل:{' '}
                    <strong dir="ltr" className="font-mono text-[var(--cm-text)]">
                      {activeMistake.bestMoveSan}
                    </strong>
                  </span>
                </div>
                <p className="text-[var(--cm-text-muted)] leading-relaxed">
                  {activeMistake.explanationAr}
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
                      className={`cm-press w-full text-right px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        isSel
                          ? 'bg-[var(--cm-accent-soft)] font-bold'
                          : 'hover:bg-[var(--cm-surface-alt)]/70'
                      }`}
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono text-[#B91C1C] dark:text-[#F87171] font-bold">
                          #{idx + 1}
                        </span>{' '}
                        <span>ضد {item.opponentName}</span>{' '}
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
          <strong>توضيح منهجية التصنيف:</strong> يعتمد تصنيف جودة النقلات (خطأ طفيف، خطأ، خطأ فادح) على مقدار تغيّر فرص الفوز وفق تحليل المحرك، بينما يعتمد تحديد{' '}
          <strong>نوع الخطأ التكتيكي أو الموضعي</strong> (قطعة معلقة، شوكة، ربط، هيكل
          بيادق، تبسيط خاطئ) وتقسيم <strong>مرحلة المباراة</strong> على تحليل مباشر
          لوضعية الرقعة وردّ الخصم الأفضل.
        </div>
      </div>

      {/* Top 5 Recurring Mistake Patterns with Clickable Real Examples */}
      <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">
            أكثر 5 أنماط أخطاء متكررة في مبارياتك (مع أمثلة فعلية قابلة للفتح)
          </h3>
          <span className="text-xs text-[var(--cm-text-muted)]">
            مرتبة حسب التكرار في الأخطاء المتوسطة والفادحة
          </span>
        </div>

        {analytics.top5Patterns.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
            لا توجد أخطاء متكررة كافية في العينة الحالية.
          </div>
        ) : (
          <div className="space-y-3">
            {analytics.top5Patterns.map((pat, idx) => (
              <div
                key={pat.id}
                className="p-3.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm">
                    <span className="font-mono text-[var(--cm-text-muted)]">
                      0{idx + 1}.
                    </span>{' '}
                    {pat.titleAr}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenGamesDrawer(`مباريات النمط: ${pat.titleAr}`, pat.gameIds)
                    }
                    className="text-xs font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
                  >
                    <span>تكرر {pat.count} مرة في {pat.gameIds.length} مباريات</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Clickable Real Examples */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[var(--cm-text-muted)]">
                    أمثلة فعلية من مبارياتك:
                  </span>
                  {pat.examples.map((ex, i) => (
                    <button
                      key={`${ex.gameId}_${ex.ply}_${i}`}
                      type="button"
                      onClick={() => onOpenGameAtPly(ex.gameId, ex.ply)}
                      className="cm-press px-2.5 py-1 text-xs rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:border-[var(--cm-accent)] inline-flex items-center gap-1.5"
                    >
                      <span>ضد {ex.opponentName}</span>
                      <span dir="ltr" className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171]">
                        ({ex.moveNumber}. {ex.san})
                      </span>
                      <span className="text-[11px] text-[var(--cm-text)] font-bold font-mono" dir="ltr">
                        [الأفضل: {ex.bestMoveSan}]
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Distribution Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <DistributionCard
          title="توزيع الأخطاء حسب المرحلة"
          subtitle="الافتتاح مقابل وسط اللعب والنهاية"
          buckets={analytics.byPhase}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`أخطاء مرحلة ${b.labelAr}`, b.gameIds)
          }
        />
        <DistributionCard
          title="توزيع الأخطاء حسب النوع (تقديري)"
          subtitle="تكتيكية مقابل موضعية وتبسيط خاطئ"
          buckets={analytics.byCategory}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`أخطاء من نوع: ${b.labelAr}`, b.gameIds)
          }
        />
        <DistributionCard
          title="حالة الموقف قبل وقوع الخطأ"
          subtitle="هل تخطئ أكثر في المواقف المتعادلة أم الفائزة؟"
          buckets={analytics.byPositionState}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`أخطاء في ${b.labelAr}`, b.gameIds)
          }
        />
        <DistributionCard
          title="الأخطاء حسب القطعة المتورطة"
          subtitle="أي قطعة ترتكب بها أكبر عدد من الأخطاء؟"
          buckets={analytics.byPiece}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`أخطاء القطعة: ${b.labelAr}`, b.gameIds)
          }
        />
        <DistributionCard
          title="الأخطاء حسب نوع الحركة"
          subtitle="نقلات هادئة مقابل أسر أو كش"
          buckets={analytics.byMoveKind}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`أخطاء نوع الحركة: ${b.labelAr}`, b.gameIds)
          }
        />
      </div>
    </div>
  );
};

export const TacticsAndStrategyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  onOpenGamesDrawer,
}) => {
  return (
    <div className="space-y-6">
      {/* Section 4.2: Tactics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            التكتيكات المنفّذة بنجاح
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                'مباريات التكتيكات المنفّذة بنجاح',
                analytics.executedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.executedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            ضربات حادة وأسر/كش دقيق في مواقف غير محسومة.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            التكتيكات الفائتة أو التي وقعتَ فيها
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                'مباريات الأخطاء التكتيكية الفائتة',
                analytics.missedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.missedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            فرص تكتيكية ضائعة أو قطع معلقة وشوكات.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            نسبة الاكتشاف التكتيكي
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums">
            {analytics.tacticsDiscoveryRate}%
          </div>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            نسبة التكتيكات المكتشفة من إجمالي المواقف التكتيكية.
          </p>
        </div>
      </div>

      {/* Section 4.3: Strategy (Accuracy by Phase, Conversion Rate +2.0, Lost Endgames) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Compass className="w-4 h-4 text-[var(--cm-accent)]" />
            <span>الاستراتيجية: متوسط الدقة حسب المرحلة</span>
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center pt-1">
            {(['opening', 'middlegame', 'endgame'] as const).map((ph) => {
              const item = analytics.phaseAccuracy[ph];
              const label =
                ph === 'opening'
                  ? 'الافتتاح'
                  : ph === 'middlegame'
                  ? 'وسط اللعب'
                  : 'النهاية';
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(`مباريات مرحلة ${label}`, item.gameIds)
                  }
                  className="cm-press p-3 rounded bg-[var(--cm-surface-alt)]/70 hover:bg-[var(--cm-surface-hover)]"
                >
                  <div className="text-xs text-[var(--cm-text-muted)]">
                    {label}
                  </div>
                  <div className="text-lg font-mono font-bold text-[var(--cm-text)] mt-0.5 tabular-nums">
                    {item.avg}%
                  </div>
                  <div className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                    {item.movesCount} نقلة
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--cm-border)] grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                معدل تحويل الأفضلية (+2.0) لفوز
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-mono font-bold text-[var(--cm-text)] tabular-nums">
                  {analytics.conversionRatePct}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      'مباريات وصلت إلى +2.0 ولم تفز بها',
                      analytics.failedPlus2GameIds
                    )
                  }
                  className="cm-press font-mono text-[#B91C1C] dark:text-[#F87171] hover:underline font-semibold"
                >
                  أضعتَ {analytics.failedPlus2Count} من {analytics.reachedPlus2Count} مباراة
                </button>
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                النهايات التي خسرتها
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      'النهايات التي خسرتها',
                      analytics.lostEndgameGameIds
                    )
                  }
                  className="cm-press text-lg font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline tabular-nums"
                >
                  {analytics.lostEndgamesCount} / {analytics.endgameGamesCount}
                </button>
                <span className="text-[11px] text-[var(--cm-text-muted)]">
                  مباراة وصلت للنهاية
                </span>
              </div>
            </div>
          </div>
        </div>

        <DistributionCard
          title="أضعف الأنماط التكتيكية (تقديري)"
          subtitle="المواضيع التكتيكية الأكثر تسبباً في خسارة Win%"
          buckets={analytics.weakestTacticalThemes}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(`نمط تكتيكي ضعيف: ${b.labelAr}`, b.gameIds)
          }
        />
      </div>
    </div>
  );
};

export const TimeAndPsychologyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  onOpenGamesDrawer,
}) => {
  const [selectedTimelineSpeed, setSelectedTimelineSpeed] = useState<GameSpeed>(() => {
    for (const sp of ['blitz', 'rapid', 'bullet', 'classical'] as GameSpeed[]) {
      if (analytics.timelineBySpeed[sp].length > 0) return sp;
    }
    return 'blitz';
  });

  const timelinePoints = analytics.timelineBySpeed[selectedTimelineSpeed] || [];

  return (
    <div className="space-y-6">
      {/* Section 4.4: Time Management & Fast Errors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            الأخطاء السريعة المتسرعة (أقل من 3 ثوانٍ)
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                'مباريات الأخطاء السريعة المتسرعة (< 3 ثوانٍ)',
                analytics.fastErrorGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#C2410C] dark:text-[#FB923C] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.fastErrorsCount} خطأ</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            أخطاء ارتُكبت بسرعة دون وجود ضغط وقت على الساعة.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            أخطاء تحت ضغط الوقت (Time Trouble)
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                'مباريات أخطاء ضغط الوقت',
                analytics.timeTroubleGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.timeTroubleErrorsCount} خطأ</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            أخطاء وقعت عندما انخفضت ساعتك للثلث الأخير الحرج.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            متوسط استهلاك الوقت لكل نقلة حسب المرحلة
          </div>
          <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
            <span>الافتتاح: <strong className="font-mono">{analytics.avgTimePerMoveByPhase.opening}</strong>ث</span>
            <span>·</span>
            <span>الوسط: <strong className="font-mono">{analytics.avgTimePerMoveByPhase.middlegame}</strong>ث</span>
            <span>·</span>
            <span>النهاية: <strong className="font-mono">{analytics.avgTimePerMoveByPhase.endgame}</strong>ث</span>
          </div>
        </div>
      </div>

      {/* Section 4.5: Tilt & Psychology + Time of Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
            <span>الـ Tilt والنفسية: الأداء بعد الخسارة وسلاسل الخسائر</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">الحالة النفسية</th>
                  <th className="py-2 px-3">المباريات</th>
                  <th className="py-2 px-3">نسبة الفوز</th>
                  <th className="py-2 px-3">متوسط الدقة</th>
                  <th className="py-2 px-3">فادحة/مباراة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">
                    الأداء الطبيعي (بعد فوز أو تعادل)
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          'مباريات الأداء الطبيعي',
                          analytics.normalPerformance.gameIds
                        )
                      }
                      className="text-[var(--cm-text)] font-bold hover:underline"
                    >
                      {analytics.normalPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">{analytics.normalPerformance.winPct}%</td>
                  <td className="py-2 px-3">
                    {analytics.normalPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.normalPerformance.blundersPerGame}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">
                    بعد خسارة واحدة مباشرة
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          'مباريات بعد خسارة واحدة',
                          analytics.afterOneLossPerformance.gameIds
                        )
                      }
                      className="text-[#B45309] dark:text-[#FBBF24] font-bold hover:underline"
                    >
                      {analytics.afterOneLossPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.winPct}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterOneLossPerformance.blundersPerGame}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    بعد سلسلة خسائر (≥ خسارتين متتاليتين)
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          'مباريات بعد سلسلة خسائر (Tilt)',
                          analytics.afterStreakLossPerformance.gameIds
                        )
                      }
                      className="text-[#B91C1C] dark:text-[#F87171] font-bold hover:underline"
                    >
                      {analytics.afterStreakLossPerformance.gamesCount}
                    </button>
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.winPct}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.avgAccuracy}%
                  </td>
                  <td className="py-2 px-3">
                    {analytics.afterStreakLossPerformance.blundersPerGame}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--cm-accent)]" />
            <span>الأداء حسب وقت اليوم</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">الفترة</th>
                  <th className="py-2 px-3">المباريات</th>
                  <th className="py-2 px-3">نسبة الفوز</th>
                  <th className="py-2 px-3">متوسط الدقة</th>
                  <th className="py-2 px-3">فادحة/مباراة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                {analytics.byTimeOfDay.map((tod) => (
                  <tr key={tod.periodKey}>
                    <td className="py-2 px-3 font-sans">
                      <span className="font-semibold">{tod.labelAr}</span>{' '}
                      <span className="text-[11px] text-[var(--cm-text-muted)] font-mono" dir="ltr">
                        ({tod.hoursLabel})
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenGamesDrawer(`مباريات فترة ${tod.labelAr}`, tod.gameIds)
                        }
                        className="text-[var(--cm-text)] font-bold hover:underline"
                      >
                        {tod.gamesCount}
                      </button>
                    </td>
                    <td className="py-2 px-3">{tod.winPct}%</td>
                    <td className="py-2 px-3">{tod.avgAccuracy}%</td>
                    <td className="py-2 px-3">{tod.blundersPerGame}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 4.6: Timeline Evolution separated by Platform (Lichess vs Chess.com) and Speed */}
      <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--cm-accent)]" />
              <span>الاتجاه الزمني: تطور التقييم والدقة عبر الزمن (مفصول بين Lichess و Chess.com)</span>
            </h3>
            <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
              يتم فصل منحنى تقييم Lichess عن منحنى تقييم Chess.com لاختلاف مقياس التقييم بين المنصتين.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[var(--cm-surface-alt)]">
            {(['bullet', 'blitz', 'rapid', 'classical'] as GameSpeed[]).map(
              (sp) => {
                const count = analytics.timelineBySpeed[sp].length;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSelectedTimelineSpeed(sp)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      selectedTimelineSpeed === sp
                        ? 'bg-[var(--cm-accent)] text-[var(--cm-accent-fg)]'
                        : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                    }`}
                  >
                    <span className="uppercase font-mono">{sp}</span> ({count})
                  </button>
                );
              }
            )}
          </div>
        </div>

        {timelinePoints.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
            لا توجد مباريات محللة في فئة {selectedTimelineSpeed.toUpperCase()} حتى الآن.
          </div>
        ) : (
          <div className="space-y-4">
            {(
              [
                {
                  platform: 'lichess' as const,
                  label: 'سلسلة تقييم ودقة Lichess',
                  badgeClass:
                    'bg-[var(--cm-accent-soft)] text-[var(--cm-text)] border-[var(--cm-border-strong)]',
                  points: timelinePoints.filter((p) => p.platform === 'lichess'),
                },
                {
                  platform: 'chess.com' as const,
                  label: 'سلسلة تقييم ودقة Chess.com',
                  badgeClass:
                    'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border-strong)]',
                  points: timelinePoints.filter((p) => p.platform === 'chess.com'),
                },
              ] as const
            )
              .filter((series) => series.points.length > 0)
              .map((series) => (
                <div key={series.platform} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${series.badgeClass}`}
                    >
                      {series.label} ({series.points.length} مباراة)
                    </span>
                    <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                      آخر تقييم: {series.points[series.points.length - 1]?.rating}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
                    {series.points.map((pt, idx) => (
                      <button
                        key={`${pt.gameId}_${idx}`}
                        type="button"
                        onClick={() =>
                          onOpenGamesDrawer(
                            `مباراة ${pt.dateLabel} ضد ${pt.opponentName}`,
                            [pt.gameId]
                          )
                        }
                        className="cm-press p-2.5 rounded border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 hover:border-[var(--cm-accent)] text-right space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[var(--cm-text-muted)] font-mono">
                          <span>#{idx + 1}</span>
                          <span>{pt.dateLabel}</span>
                        </div>
                        <div className="font-mono font-bold text-sm text-[var(--cm-text)] tabular-nums">
                          تقييم: {pt.rating}
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-[var(--cm-text)] font-semibold">
                            {pt.accuracy}% · ACPL {pt.acpl}
                          </span>
                          <span
                            className={
                              pt.result === 'win'
                                ? 'text-[var(--cm-text)] font-bold'
                                : pt.result === 'loss'
                                ? 'text-[#B91C1C] dark:text-[#F87171]'
                                : 'text-[var(--cm-text-muted)]'
                            }
                          >
                            {pt.result === 'win'
                              ? 'فوز'
                              : pt.result === 'loss'
                              ? 'خسارة'
                              : 'تعادل'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

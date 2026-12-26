import React, { useEffect, useMemo, useState } from 'react';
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
import { resolveMistakeExplanation } from '../utils/mistakeClassifier';
import {
  formatFamiliesCount,
  formatGamesCount,
  formatMistakesCount,
  formatMovesCount,
  formatTimeClassLabel,
  formatTimesCount,
  formatVariationsCount,
  localizeFallbackOpeningName,
} from '../utils/i18nHelpers';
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
  initialSearchQuery?: string;
  initialExactFamilyName?: string;
  initialColorFilter?: OpeningColorFilter;
  filterRequestNonce?: number;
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
  explanationEn: string;
  eco: string;
}

const DEFAULT_MISTAKE_FEN = new Chess().fen();

const DistributionCard: React.FC<{
  title: string;
  subtitle?: string;
  buckets: DistributionBucket[];
  language?: AppLanguage;
  onSelectBucket: (b: DistributionBucket) => void;
}> = ({ title, subtitle, buckets, language = 'ar', onSelectBucket }) => {
  const isAr = language === 'ar';
  return (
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
              <span className="font-medium">{isAr ? b.labelAr : b.labelEn}</span>
              <button
                type="button"
                onClick={() => onSelectBucket(b)}
                className="font-mono font-bold text-[var(--cm-text)] hover:text-[var(--accent)] hover:underline inline-flex items-center gap-1 tabular-nums"
                title={
                  isAr
                    ? 'اضغط لعرض المباريات المنتجة لهذا الرقم'
                    : 'Click to view the games behind this metric'
                }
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
};

export const OpeningsAnalyticsView: React.FC<OpeningsAnalyticsProps> = ({
  analytics,
  games = [],
  language = 'ar',
  onOpenGamesDrawer,
  onOpenGameAtPly,
  onOpenFetchPanel,
  initialSearchQuery,
  initialExactFamilyName,
  initialColorFilter,
  filterRequestNonce,
}) => {
  const isAr = language === 'ar';
  const [openingsSubView, setOpeningsSubView] = useState<'summary' | 'tree'>(
    'summary'
  );
  const [expandedFamilies, setExpandedFamilies] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery || '');
  const [exactFamilyName, setExactFamilyName] = useState<string>(
    initialExactFamilyName || ''
  );
  const [colorFilter, setColorFilter] = useState<OpeningColorFilter>(
    initialColorFilter || 'all'
  );

  useEffect(() => {
    if (!filterRequestNonce) return;
    setSearchQuery(initialSearchQuery || '');
    setExactFamilyName(initialExactFamilyName || '');
    setColorFilter(initialColorFilter || 'all');
    setOpeningsSubView('summary');
  }, [
    filterRequestNonce,
    initialSearchQuery,
    initialExactFamilyName,
    initialColorFilter,
  ]);

  const toggleFamily = (familyKey: string) => {
    setExpandedFamilies((prev) => ({
      ...prev,
      [familyKey]: !prev[familyKey],
    }));
  };

  const filteredWhiteFamilies = useMemo(
    () =>
      filterOpeningFamilies(
        analytics.whiteOpeningFamilies,
        searchQuery,
        exactFamilyName
      ),
    [analytics.whiteOpeningFamilies, searchQuery, exactFamilyName]
  );

  const filteredBlackFamilies = useMemo(
    () =>
      filterOpeningFamilies(
        analytics.blackOpeningFamilies,
        searchQuery,
        exactFamilyName
      ),
    [analytics.blackOpeningFamilies, searchQuery, exactFamilyName]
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
          {isAr
            ? `${formatFamiliesCount(families.length, 'ar')} افتتاح`
            : formatFamiliesCount(families.length, 'en')}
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
                          {localizeFallbackOpeningName(fam.familyName, language)}
                        </span>
                        <span className="text-[11px] text-[var(--cm-text-muted)]">
                          ({formatVariationsCount(fam.variations.length, language)})
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Family Aggregate Stats */}
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-1.5 text-xs tabular-nums ps-7 sm:ps-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr
                            ? `مباريات عائلة ${localizeFallbackOpeningName(fam.familyName, 'ar')} (${
                                fam.color === 'white' ? 'أبيض' : 'أسود'
                              })`
                            : `${localizeFallbackOpeningName(fam.familyName, 'en')} Games (${
                                fam.color === 'white' ? 'White' : 'Black'
                              })`,
                          fam.gameIds
                        )
                      }
                      className="cm-press font-mono font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{formatGamesCount(fam.gamesCount, language)}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>

                    <div className="font-mono text-[11px] sm:text-xs flex items-center gap-1.5 whitespace-nowrap">
                      <span className="text-[var(--cm-text)] font-bold">
                        {fam.winPct}% {isAr ? 'فوز' : 'Win'}
                      </span>
                      <span className="text-[var(--cm-text-muted)]">·</span>
                      <span className="text-[var(--cm-text-muted)]">
                        {fam.drawPct}% {isAr ? 'تعادل' : 'Draw'}
                      </span>
                      <span className="text-[var(--cm-text-muted)]">·</span>
                      <span className="text-[#B91C1C] dark:text-[#F87171]">
                        {fam.lossPct}% {isAr ? 'خسارة' : 'Loss'}
                      </span>
                    </div>

                    <div className="font-mono text-[11px] sm:text-xs font-semibold text-[var(--cm-text)] whitespace-nowrap">
                      {isAr
                        ? `دقة ${fam.avgAccuracy.toFixed(1)}%`
                        : `Acc ${fam.avgAccuracy.toFixed(1)}%`}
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
                        className="py-2.5 px-3 sm:px-6 ps-8 sm:ps-11 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[var(--cm-surface-alt)]/50"
                      >
                        <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="font-mono text-[11px] font-semibold text-[var(--cm-accent)] shrink-0"
                          >
                            {v.eco}
                          </span>
                          <span className="font-medium text-[var(--cm-text)] [overflow-wrap:anywhere]">
                            {localizeFallbackOpeningName(v.variationName, language)}
                          </span>
                          <span className="text-[11px] text-[var(--cm-text-muted)] font-mono">
                            ({isAr ? `خروج نظرية #${v.avgOutOfBookMove}` : `Out of book #${v.avgOutOfBookMove}`})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-3.5 gap-y-1 font-mono text-[11px] tabular-nums">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenGamesDrawer(
                                isAr
                                  ? `مباريات ${v.eco} ${localizeFallbackOpeningName(v.openingName, 'ar')}`
                                  : `Games: ${v.eco} ${localizeFallbackOpeningName(v.openingName, 'en')}`,
                                v.gameIds
                              )
                            }
                            className="cm-press font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
                          >
                            <span>{formatGamesCount(v.gamesCount, language)}</span>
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
                            {isAr
                              ? `دقة الافتتاح ${v.avgAccuracy15.toFixed(1)}%`
                              : `Opening Acc ${v.avgAccuracy15.toFixed(1)}%`}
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
            <span>
              {isAr
                ? 'أفضل 3 افتتاحيات أداءً ودقةً'
                : 'Top 3 Best Performing Openings'}
            </span>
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
                  <span className="font-semibold [overflow-wrap:anywhere]">
                    {localizeFallbackOpeningName(op.openingName, language)}
                  </span>{' '}
                  <span className="text-[var(--cm-text-muted)]">
                    ({op.color === 'white' ? (isAr ? 'أبيض' : 'White') : isAr ? 'أسود' : 'Black'})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr
                        ? `أفضل افتتاحية: ${op.eco} ${localizeFallbackOpeningName(op.openingName, 'ar')}`
                        : `Top Opening: ${op.eco} ${localizeFallbackOpeningName(op.openingName, 'en')}`,
                      op.gameIds
                    )
                  }
                  className="cm-press font-mono font-bold text-[var(--cm-text)] hover:underline shrink-0 tabular-nums"
                >
                  {isAr
                    ? `${op.winPct}% فوز · دقة ${op.avgAccuracy15}% (${formatGamesCount(op.gamesCount, 'ar')})`
                    : `${op.winPct}% Win · Acc ${op.avgAccuracy15}% (${formatGamesCount(op.gamesCount, 'en')})`}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-[#B91C1C] dark:text-[#F87171]">
            <TrendingDown className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? 'أسوأ 3 افتتاحيات تحتاج إلى مراجعة'
                : '3 Openings Most in Need of Review'}
            </span>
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
                  <span className="font-semibold [overflow-wrap:anywhere]">
                    {localizeFallbackOpeningName(op.openingName, language)}
                  </span>{' '}
                  <span className="text-[var(--cm-text-muted)]">
                    ({op.color === 'white' ? (isAr ? 'أبيض' : 'White') : isAr ? 'أسود' : 'Black'})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr
                        ? `افتتاحية بحاجة للمراجعة: ${op.eco} ${localizeFallbackOpeningName(op.openingName, 'ar')}`
                        : `Opening to Review: ${op.eco} ${localizeFallbackOpeningName(op.openingName, 'en')}`,
                      op.gameIds
                    )
                  }
                  className="cm-press font-mono font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline shrink-0 tabular-nums"
                >
                  {isAr
                    ? `${op.lossPct}% خسارة · دقة ${op.avgAccuracy15}% (${formatGamesCount(op.gamesCount, 'ar')})`
                    : `${op.lossPct}% Loss · Acc ${op.avgAccuracy15}% (${formatGamesCount(op.gamesCount, 'en')})`}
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
            onChange={(e) => {
              setExactFamilyName('');
              setSearchQuery(e.target.value);
            }}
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
              onClick={() => {
                setExactFamilyName('');
                setSearchQuery('');
              }}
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
              ? 'الافتتاح مقابل وسط اللعب والنهاية'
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

export const TacticsAndStrategyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  language = 'ar',
  onOpenGamesDrawer,
}) => {
  const isAr = language === 'ar';
  return (
    <div className="space-y-6">
      {/* Section 4.2: Tactics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'التكتيكات المنفّذة بنجاح' : 'Tactics Executed Successfully'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات التكتيكات المنفّذة بنجاح'
                  : 'Games with Executed Tactics',
                analytics.executedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.executedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'ضربات حادة وأسر/كش دقيق في مواقف غير محسومة.'
              : 'Sharp strikes and accurate captures/checks in contested positions.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'التكتيكات الفائتة أو التي وقعتَ فيها'
              : 'Missed or Allowed Tactics'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات الأخطاء التكتيكية الفائتة'
                  : 'Games with Missed Tactics',
                analytics.missedTacticsGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{analytics.missedTacticsCount}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'فرص تكتيكية ضائعة أو قطع معلقة وشوكات.'
              : 'Missed tactical chances, hanging pieces, and forks.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'نسبة الاكتشاف التكتيكي' : 'Tactical Discovery Rate'}
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-[var(--cm-text)] tabular-nums">
            {analytics.tacticsDiscoveryRate}%
          </div>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'نسبة التكتيكات المكتشفة من إجمالي المواقف التكتيكية.'
              : 'Share of tactical opportunities spotted out of all tactical moments.'}
          </p>
        </div>
      </div>

      {/* Section 4.3: Strategy (Accuracy by Phase, Conversion Rate +2.0, Lost Endgames) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Compass className="w-4 h-4 text-[var(--cm-accent)]" />
            <span>
              {isAr
                ? 'الاستراتيجية: متوسط الدقة حسب المرحلة'
                : 'Strategy: Average Accuracy by Phase'}
            </span>
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center pt-1">
            {(['opening', 'middlegame', 'endgame'] as const).map((ph) => {
              const item = analytics.phaseAccuracy[ph];
              const label =
                ph === 'opening'
                  ? isAr
                    ? 'الافتتاح'
                    : 'Opening'
                  : ph === 'middlegame'
                  ? isAr
                    ? 'وسط اللعب'
                    : 'Middlegame'
                  : isAr
                  ? 'النهاية'
                  : 'Endgame';
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr ? `مباريات مرحلة ${label}` : `${label} Phase Games`,
                      item.gameIds
                    )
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
                    {formatMovesCount(item.movesCount, language)}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--cm-border)] grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                {isAr
                  ? 'معدل تحويل الأفضلية (+2.0) لفوز'
                  : 'Advantage Conversion Rate (+2.0)'}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
                <span className="text-lg font-mono font-bold text-[var(--cm-text)] tabular-nums">
                  {analytics.conversionRatePct}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr
                        ? 'مباريات وصلت إلى +2.0 ولم تفز بها'
                        : 'Games Reaching +2.0 Without Winning',
                      analytics.failedPlus2GameIds
                    )
                  }
                  className="cm-press font-mono text-[#B91C1C] dark:text-[#F87171] hover:underline font-semibold"
                >
                  {isAr
                    ? `أضعتَ ${analytics.failedPlus2Count} من ${formatGamesCount(analytics.reachedPlus2Count, 'ar')}`
                    : `Dropped ${analytics.failedPlus2Count} of ${formatGamesCount(analytics.reachedPlus2Count, 'en')}`}
                </button>
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--cm-surface-alt)]/60">
              <div className="text-[var(--cm-text-muted)]">
                {isAr ? 'النهايات التي خسرتها' : 'Endgames Lost'}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onOpenGamesDrawer(
                      isAr ? 'النهايات التي خسرتها' : 'Lost Endgames',
                      analytics.lostEndgameGameIds
                    )
                  }
                  className="cm-press text-lg font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline tabular-nums"
                >
                  {analytics.lostEndgamesCount} / {analytics.endgameGamesCount}
                </button>
                <span className="text-[11px] text-[var(--cm-text-muted)]">
                  {isAr ? 'مباراة وصلت للنهاية' : 'reached endgame'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <DistributionCard
          title={
            isAr
              ? 'أضعف الأنماط التكتيكية (تقديري)'
              : 'Weakest Tactical Motifs (Heuristic)'
          }
          subtitle={
            isAr
              ? 'المواضيع التكتيكية الأكثر تسبباً في خسارة فرص الفوز'
              : 'Tactical themes causing the largest Win% drops'
          }
          buckets={analytics.weakestTacticalThemes}
          language={language}
          onSelectBucket={(b) =>
            onOpenGamesDrawer(
              isAr ? `نمط تكتيكي ضعيف: ${b.labelAr}` : `Weak Tactical Motif: ${b.labelEn}`,
              b.gameIds
            )
          }
        />
      </div>
    </div>
  );
};

export const TimeAndPsychologyView: React.FC<CommonAnalyticsProps> = ({
  analytics,
  language = 'ar',
  onOpenGamesDrawer,
}) => {
  const isAr = language === 'ar';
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
            {isAr
              ? 'الأخطاء السريعة المتسرعة (أقل من 3 ثوانٍ)'
              : 'Fast Impulsive Errors (< 3s)'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr
                  ? 'مباريات الأخطاء السريعة المتسرعة (< 3 ثوانٍ)'
                  : 'Games with Fast Impulsive Errors (< 3s)',
                analytics.fastErrorGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#C2410C] dark:text-[#FB923C] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{formatMistakesCount(analytics.fastErrorsCount, language)}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'أخطاء ارتُكبت بسرعة دون وجود ضغط وقت على الساعة.'
              : 'Mistakes played impulsively with plenty of time left on the clock.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr ? 'أخطاء تحت ضغط الوقت' : 'Time Trouble Errors'}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenGamesDrawer(
                isAr ? 'مباريات أخطاء ضغط الوقت' : 'Games with Time Trouble Errors',
                analytics.timeTroubleGameIds
              )
            }
            className="cm-press mt-1 text-2xl font-mono font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>{formatMistakesCount(analytics.timeTroubleErrorsCount, language)}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-1">
            {isAr
              ? 'أخطاء وقعت عندما انخفضت ساعتك للثلث الأخير الحرج.'
              : 'Errors made when your clock dropped into the critical low-time zone.'}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)]">
          <div className="text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? 'متوسط استهلاك الوقت لكل نقلة حسب المرحلة'
              : 'Avg Time per Move by Phase'}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
            <span>
              {isAr ? 'الافتتاح:' : 'Opening:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.opening}</strong>
              {isAr ? 'ث' : 's'}
            </span>
            <span>·</span>
            <span>
              {isAr ? 'الوسط:' : 'Mid:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.middlegame}</strong>
              {isAr ? 'ث' : 's'}
            </span>
            <span>·</span>
            <span>
              {isAr ? 'النهاية:' : 'End:'}{' '}
              <strong className="font-mono">{analytics.avgTimePerMoveByPhase.endgame}</strong>
              {isAr ? 'ث' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Section 4.5: Tilt & Psychology + Time of Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
            <span>
              {isAr
                ? 'التأثر بالخسارة والنفسية: الأداء بعد الخسارة وسلاسل الخسائر'
                : 'Tilt & Psychology: Performance After Losses & Streaks'}
            </span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">{isAr ? 'الحالة النفسية' : 'Mental State'}</th>
                  <th className="py-2 px-3">{isAr ? 'المباريات' : 'Games'}</th>
                  <th className="py-2 px-3">{isAr ? 'نسبة الفوز' : 'Win%'}</th>
                  <th className="py-2 px-3">{isAr ? 'متوسط الدقة' : 'Avg Acc'}</th>
                  <th className="py-2 px-3">{isAr ? 'فادحة/مباراة' : 'Blunders/G'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">
                    {isAr
                      ? 'الأداء الطبيعي (بعد فوز أو تعادل)'
                      : 'Baseline (After Win or Draw)'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr ? 'مباريات الأداء الطبيعي' : 'Baseline Performance Games',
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
                    {isAr ? 'بعد خسارة واحدة مباشرة' : 'Immediately After 1 Loss'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr ? 'مباريات بعد خسارة واحدة' : 'Games After 1 Loss',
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
                    {isAr
                      ? 'بعد سلسلة خسائر (≥ خسارتين متتاليتين)'
                      : 'After Losing Streak (≥ 2 Losses in a Row)'}
                  </td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenGamesDrawer(
                          isAr
                            ? 'مباريات بعد سلسلة خسائر'
                            : 'Games After Losing Streak (Tilt)',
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
            <span>{isAr ? 'الأداء حسب وقت اليوم' : 'Performance by Time of Day'}</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse tabular-nums">
              <thead className="bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]">
                <tr>
                  <th className="py-2 px-3">{isAr ? 'الفترة' : 'Period'}</th>
                  <th className="py-2 px-3">{isAr ? 'المباريات' : 'Games'}</th>
                  <th className="py-2 px-3">{isAr ? 'نسبة الفوز' : 'Win%'}</th>
                  <th className="py-2 px-3">{isAr ? 'متوسط الدقة' : 'Avg Acc'}</th>
                  <th className="py-2 px-3">{isAr ? 'فادحة/مباراة' : 'Blunders/G'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)] font-mono">
                {analytics.byTimeOfDay.map((tod) => {
                  const periodLabel = isAr ? tod.labelAr : tod.labelEn;
                  return (
                    <tr key={tod.periodKey}>
                      <td className="py-2 px-3 font-sans">
                        <span className="font-semibold">{periodLabel}</span>{' '}
                        <span className="text-[11px] text-[var(--cm-text-muted)] font-mono" dir="ltr">
                          ({tod.hoursLabel})
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGamesDrawer(
                              isAr ? `مباريات فترة ${periodLabel}` : `${periodLabel} Games`,
                              tod.gameIds
                            )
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
                  );
                })}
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
              <span>
                {isAr
                  ? 'الاتجاه الزمني: تطور التقييم والدقة عبر الزمن (مفصول بين Lichess و Chess.com)'
                  : 'Timeline: Rating & Accuracy Evolution (Lichess vs. Chess.com)'}
              </span>
            </h3>
            <p className="text-xs text-[var(--cm-text-muted)] mt-0.5">
              {isAr
                ? 'يتم فصل منحنى تقييم Lichess عن منحنى تقييم Chess.com لاختلاف مقياس التقييم بين المنصتين.'
                : 'Lichess and Chess.com rating curves are shown separately due to different rating scales.'}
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
                    <span className="font-mono">{formatTimeClassLabel(sp, language)}</span> ({count})
                  </button>
                );
              }
            )}
          </div>
        </div>

        {timelinePoints.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--cm-text-muted)]">
            {isAr
              ? `لا توجد مباريات محللة في فئة ${formatTimeClassLabel(selectedTimelineSpeed, 'ar')} حتى الآن.`
              : `No analyzed ${formatTimeClassLabel(selectedTimelineSpeed, 'en')} games yet.`}
          </div>
        ) : (
          <div className="space-y-4">
            {(
              [
                {
                  platform: 'lichess' as const,
                  label: isAr
                    ? 'سلسلة تقييم ودقة Lichess'
                    : 'Lichess Rating & Accuracy Series',
                  badgeClass:
                    'bg-[var(--cm-accent-soft)] text-[var(--cm-text)] border-[var(--cm-border-strong)]',
                  points: timelinePoints.filter((p) => p.platform === 'lichess'),
                },
                {
                  platform: 'chess.com' as const,
                  label: isAr
                    ? 'سلسلة تقييم ودقة Chess.com'
                    : 'Chess.com Rating & Accuracy Series',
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
                      {series.label} ({formatGamesCount(series.points.length, language)})
                    </span>
                    <span className="text-[11px] font-mono text-[var(--cm-text-muted)]">
                      {isAr ? 'آخر تقييم:' : 'Latest Rating:'}{' '}
                      {series.points[series.points.length - 1]?.rating}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
                    {series.points.map((pt, idx) => (
                      <button
                        key={`${pt.gameId}_${idx}`}
                        type="button"
                        onClick={() =>
                          onOpenGamesDrawer(
                            isAr
                              ? `مباراة ${pt.dateLabel} ضد ${pt.opponentName}`
                              : `Game on ${pt.dateLabel} vs ${pt.opponentName}`,
                            [pt.gameId]
                          )
                        }
                        className="cm-press p-2.5 rounded border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/70 hover:border-[var(--cm-accent)] text-start space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[var(--cm-text-muted)] font-mono">
                          <span>#{idx + 1}</span>
                          <span>{pt.dateLabel}</span>
                        </div>
                        <div className="font-mono font-bold text-sm text-[var(--cm-text)] tabular-nums">
                          {isAr ? `تقييم: ${pt.rating}` : `Rating: ${pt.rating}`}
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
                              ? isAr
                                ? 'فوز'
                                : 'Win'
                              : pt.result === 'loss'
                              ? isAr
                                ? 'خسارة'
                                : 'Loss'
                              : isAr
                              ? 'تعادل'
                              : 'Draw'}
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

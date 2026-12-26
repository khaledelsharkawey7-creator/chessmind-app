import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Search,
  TrendingDown,
  X,
} from 'lucide-react';
import { OpeningFamilyRow } from '../../utils/analyticsEngine';
import { filterOpeningFamilies, OpeningColorFilter } from '../../utils/phase2Helpers';
import {
  formatFamiliesCount,
  formatGamesCount,
  formatVariationsCount,
  localizeFallbackOpeningName,
} from '../../utils/i18nHelpers';
import { PersonalOpeningTreeView } from '../PersonalOpeningTreeView';
import { OpeningsAnalyticsProps } from './shared';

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


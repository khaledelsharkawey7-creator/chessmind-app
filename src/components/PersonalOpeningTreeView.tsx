import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  RotateCcw,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage, PlayerColor } from '../types/chess';
import { ChessBoard } from './ChessBoard';
import { playChessMoveSound } from '../utils/chessSound';
import { subscribeLichessOpeningsDb } from '../utils/lichessOpeningsDb';
import {
  buildPersonalOpeningTreeIndex,
  createInitialOpeningTreeNav,
  formatOpeningTreeEval,
  getNavActiveSteps,
  getNavCurrentFen,
  getOpeningTreePositionView,
  jumpNavToPly,
  OpeningTreeMinGamesFilter,
  OpeningTreeMoveStat,
  OpeningTreeNavState,
  playMoveOnOpeningTreeNav,
  resolveOpeningBreadcrumbForTrail,
  stepNavBack,
  stepNavForward,
} from '../utils/personalOpeningTree';

export interface PersonalOpeningTreeViewProps {
  games: AnalyzedGame[];
  language?: AppLanguage;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
  onOpenFetchPanel?: () => void;
}

const MIN_GAMES_OPTIONS: ReadonlyArray<{
  value: OpeningTreeMinGamesFilter;
  labelAr: string;
  labelEn: string;
}> = [
  { value: 1, labelAr: 'الكل', labelEn: 'All' },
  { value: 3, labelAr: '≥ 3', labelEn: '≥ 3' },
  { value: 5, labelAr: '≥ 5', labelEn: '≥ 5' },
];

const INITIAL_VISIBLE_MATCHING_GAMES = 25;

function formatShortGameDate(ts: number, language: AppLanguage): string {
  if (!ts || !Number.isFinite(ts)) return '—';
  try {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export const PersonalOpeningTreeView: React.FC<PersonalOpeningTreeViewProps> = ({
  games,
  language = 'ar',
  onOpenGameAtPly,
  onOpenFetchPanel,
}) => {
  const isAr = language === 'ar';

  const [selectedColor, setSelectedColor] = useState<PlayerColor>('white');
  const [boardOrientation, setBoardOrientation] =
    useState<PlayerColor>('white');
  const [minGames, setMinGames] = useState<OpeningTreeMinGamesFilter>(1);
  const [nav, setNav] = useState<OpeningTreeNavState>(() =>
    createInitialOpeningTreeNav()
  );
  const [isGamesAccordionOpen, setIsGamesAccordionOpen] =
    useState<boolean>(false);
  const [showAllMatchingGames, setShowAllMatchingGames] =
    useState<boolean>(false);
  const [openingsDbVersion, setOpeningsDbVersion] = useState<number>(0);

  const trailScrollRef = useRef<HTMLDivElement | null>(null);

  // Re-evaluate live breadcrumb if the ~3,500+ Lichess DB finishes loading in the background
  useEffect(() => {
    return subscribeLichessOpeningsDb(() => {
      setOpeningsDbVersion((v) => v + 1);
    });
  }, []);

  // Build transposition-proof repertoire index lazily ONCE per color/games change (never per board move)
  const treeIndex = useMemo(
    () => buildPersonalOpeningTreeIndex(games, selectedColor),
    [games, selectedColor]
  );

  const currentFen = useMemo(() => getNavCurrentFen(nav), [nav]);
  const activeSteps = useMemo(() => getNavActiveSteps(nav), [nav]);
  const lastStep =
    activeSteps.length > 0 ? activeSteps[activeSteps.length - 1] : null;

  const positionView = useMemo(
    () => getOpeningTreePositionView(treeIndex, currentFen, minGames),
    [treeIndex, currentFen, minGames]
  );

  const openingBreadcrumb = useMemo(() => {
    void openingsDbVersion;
    return resolveOpeningBreadcrumbForTrail({
      activeSteps,
      currentFen,
      language,
      fallbackReachingGames: positionView.reachingGames,
    });
  }, [
    activeSteps,
    currentFen,
    language,
    positionView.reachingGames,
    openingsDbVersion,
  ]);

  // Keep active breadcrumb trail scrolled to the latest move
  useEffect(() => {
    const el = trailScrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [nav.cursor, nav.steps.length]);

  // Reset pagination when navigating to a different position
  useEffect(() => {
    setShowAllMatchingGames(false);
  }, [positionView.positionKey]);

  const handleSelectColor = useCallback((nextColor: PlayerColor) => {
    setSelectedColor(nextColor);
    setBoardOrientation(nextColor);
    setNav(createInitialOpeningTreeNav());
    setIsGamesAccordionOpen(false);
  }, []);

  const handleBoardMove = useCallback((uci: string, san: string) => {
    setNav((prev) => playMoveOnOpeningTreeNav(prev, { uci, san }) ?? prev);
  }, []);

  const handleCandidateMoveClick = useCallback((move: OpeningTreeMoveStat) => {
    playChessMoveSound({ san: move.san });
    setNav(
      (prev) =>
        playMoveOnOpeningTreeNav(prev, { uci: move.uci, san: move.san }) ?? prev
    );
  }, []);

  const handleStepBack = useCallback(() => {
    setNav((prev) => stepNavBack(prev));
  }, []);

  const handleStepForward = useCallback(() => {
    setNav((prev) => stepNavForward(prev));
  }, []);

  const handleReset = useCallback(() => {
    setNav(createInitialOpeningTreeNav());
  }, []);

  const handleFlipBoard = useCallback(() => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  }, []);

  // Keyboard shortcuts (Left/Right arrows to step through trail)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setNav((prev) => stepNavBack(prev));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setNav((prev) => stepNavForward(prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const whiteGamesCount = useMemo(
    () => games.filter((g) => g.userColor === 'white').length,
    [games]
  );
  const blackGamesCount = useMemo(
    () => games.filter((g) => g.userColor === 'black').length,
    [games]
  );

  const visibleMatchingGames = showAllMatchingGames
    ? positionView.reachingGames
    : positionView.reachingGames.slice(0, INITIAL_VISIBLE_MATCHING_GAMES);

  const canStepBack = nav.cursor > 0;
  const canStepForward = nav.cursor < nav.steps.length;

  return (
    <section
      data-testid="personal-opening-tree-view"
      className="flex-1 min-h-0 flex flex-col gap-3 w-full min-w-0 lg:overflow-hidden"
    >
      {/* Top Control Bar: Color Toggle + Min-Games Filter + Compact Summary */}
      <div className="shrink-0 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {/* White / Black Color Toggle */}
          <div
            role="group"
            aria-label={isAr ? 'اختر لونك في الشجرة' : 'Select repertoire color'}
            className="inline-flex items-center rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] p-0.5 shrink-0"
          >
            <button
              type="button"
              data-testid="tree-color-white"
              aria-pressed={selectedColor === 'white'}
              onClick={() => handleSelectColor('white')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cm-press ${
                selectedColor === 'white'
                  ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                  : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-[#FFFFFF] border border-[#787062] shrink-0"
              />
              <span>{isAr ? 'أبيض' : 'White'}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({whiteGamesCount})
              </span>
            </button>
            <button
              type="button"
              data-testid="tree-color-black"
              aria-pressed={selectedColor === 'black'}
              onClick={() => handleSelectColor('black')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cm-press ${
                selectedColor === 'black'
                  ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-2xs'
                  : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-[#141413] border border-[#8A8172] shrink-0"
              />
              <span>{isAr ? 'أسود' : 'Black'}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({blackGamesCount})
              </span>
            </button>
          </div>

          {/* Minimum Games Filter */}
          <div
            role="group"
            aria-label={isAr ? 'الحد الأدنى لعدد المباريات' : 'Minimum games filter'}
            className="inline-flex items-center rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] p-0.5 shrink-0"
          >
            {MIN_GAMES_OPTIONS.map((opt) => {
              const active = minGames === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  data-testid={`tree-min-games-${opt.value}`}
                  aria-pressed={active}
                  onClick={() => setMinGames(opt.value)}
                  dir={opt.value > 1 ? 'ltr' : undefined}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors cm-press tabular-nums ${
                    active
                      ? 'bg-[var(--cm-surface)] text-[var(--cm-text)] shadow-2xs'
                      : 'text-[var(--cm-text-muted)] hover:text-[var(--cm-text)]'
                  }`}
                >
                  {isAr ? opt.labelAr : opt.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Unboxed Inline Summary */}
        <div className="flex items-center gap-2 text-xs text-[var(--cm-text-muted)] tabular-nums">
          <GitBranch className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
          <span className="font-medium">
            {isAr
              ? `${treeIndex.totalGames} ${treeIndex.totalGames >= 3 && treeIndex.totalGames <= 10 ? 'مباريات' : 'مباراة'} · ${treeIndex.totalPositions} ${treeIndex.totalPositions >= 3 && treeIndex.totalPositions <= 10 ? 'مواقف مفهرسة' : 'موقف مفهرس'}`
              : `${treeIndex.totalGames} ${treeIndex.totalGames === 1 ? 'game' : 'games'} · ${treeIndex.totalPositions} indexed ${treeIndex.totalPositions === 1 ? 'position' : 'positions'}`}
          </span>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace (Board + Candidate Table & Matching Games) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start lg:items-stretch lg:overflow-hidden">
        {/* LEFT / TOP: Live Opening Breadcrumb + Interactive ChessBoard + Controls + Move Trail */}
        <div className="lg:col-span-5 flex flex-col justify-center gap-2 min-w-0 min-h-0 lg:overflow-hidden">
          {/* Live Opening Name & ECO Breadcrumb */}
          <div
            data-testid="tree-opening-breadcrumb"
            className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 space-y-1"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {openingBreadcrumb.eco && (
                <span
                  dir="ltr"
                  className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] shrink-0"
                >
                  {openingBreadcrumb.eco}
                </span>
              )}
              <h2 className="text-sm font-bold text-[var(--cm-text)] leading-snug [overflow-wrap:anywhere]">
                {openingBreadcrumb.name}
              </h2>
            </div>

            {openingBreadcrumb.parts.length > 1 && (
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-[var(--cm-text-muted)]">
                {openingBreadcrumb.parts.map((part, idx) => (
                  <React.Fragment key={`${part}-${idx}`}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="opacity-60">
                        {isAr ? '‹' : '›'}
                      </span>
                    )}
                    <span
                      className={
                        idx === openingBreadcrumb.parts.length - 1
                          ? 'font-semibold text-[var(--cm-text)]'
                          : ''
                      }
                    >
                      {part}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          {/* Interactive ChessBoard (reuses touch-action: pan-y, anti-inversion, sounds) */}
          <div className="w-full max-w-[410px] lg:max-w-[min(100%,410px,calc(100vh-21.5rem))] mx-auto">
            <ChessBoard
              fen={currentFen}
              orientation={boardOrientation}
              interactive={true}
              allowUserArrows={true}
              language={language}
              lastMoveUci={lastStep?.uci}
              onMove={handleBoardMove}
            />
          </div>

          {/* Compact Board Control Strip */}
          <div className="w-full max-w-[410px] lg:max-w-[min(100%,410px,calc(100vh-21.5rem))] mx-auto flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tree-step-back"
                onClick={handleStepBack}
                disabled={!canStepBack}
                aria-label={isAr ? 'الخطوة السابقة' : 'Step back'}
                title={isAr ? 'الخطوة السابقة' : 'Step back'}
                className="min-h-[38px] px-3 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40 disabled:pointer-events-none text-[var(--cm-text)] inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap cm-press"
              >
                {isAr ? (
                  <ChevronRight className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                )}
                <span>{isAr ? 'السابق' : 'Back'}</span>
              </button>

              <button
                type="button"
                data-testid="tree-step-forward"
                onClick={handleStepForward}
                disabled={!canStepForward}
                aria-label={isAr ? 'الخطوة التالية' : 'Step forward'}
                title={isAr ? 'الخطوة التالية' : 'Step forward'}
                className="min-h-[38px] px-3 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40 disabled:pointer-events-none text-[var(--cm-text)] inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap cm-press"
              >
                <span>{isAr ? 'التالي' : 'Forward'}</span>
                {isAr ? (
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 shrink-0" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tree-reset"
                onClick={handleReset}
                disabled={nav.cursor === 0 && nav.steps.length === 0}
                aria-label={isAr ? 'العودة لبداية الافتتاح' : 'Reset to start'}
                title={isAr ? 'العودة لبداية الافتتاح' : 'Reset to start'}
                className="min-h-[38px] px-2.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-40 disabled:pointer-events-none text-[var(--cm-text)] inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap cm-press"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isAr ? 'بداية' : 'Reset'}
                </span>
              </button>

              <button
                type="button"
                data-testid="tree-flip-board"
                onClick={handleFlipBoard}
                aria-label={isAr ? 'قلب الرقعة' : 'Flip board'}
                title={isAr ? 'قلب الرقعة' : 'Flip board'}
                className="min-h-[38px] px-2.5 rounded-lg border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap cm-press"
              >
                <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isAr ? 'قلب' : 'Flip'}
                </span>
              </button>
            </div>
          </div>

          {/* Scrollable Single-Line Move Breadcrumb Trail */}
          <div
            data-testid="tree-move-trail"
            className="w-full max-w-[410px] lg:max-w-[min(100%,410px,calc(100vh-21.5rem))] mx-auto rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-alt)] px-2.5 py-1.5"
          >
            <div
              ref={trailScrollRef}
              dir="ltr"
              className="flex items-center gap-1 overflow-x-auto whitespace-nowrap text-xs font-mono scrollbar-thin"
            >
              <button
                type="button"
                data-testid="tree-trail-ply-0"
                onClick={() => setNav((prev) => jumpNavToPly(prev, 0))}
                className={`px-2 py-1 rounded text-[11px] font-bold shrink-0 transition-colors ${
                  nav.cursor === 0
                    ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                    : 'text-[var(--cm-text-muted)] hover:bg-[var(--cm-surface)] hover:text-[var(--cm-text)]'
                }`}
              >
                {isAr ? 'البداية' : 'Start'}
              </button>

              {nav.steps.length === 0 ? (
                <span
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="text-[11px] font-sans text-[var(--cm-text-muted)] px-1.5"
                >
                  {isAr
                    ? 'حرّك قطعة على الرقعة أو اختر نقلة من الجدول'
                    : 'Play a move on the board or tap a candidate row'}
                </span>
              ) : (
                nav.steps.map((step) => {
                  const isCurrent = step.ply === nav.cursor;
                  const isFuture = step.ply > nav.cursor;
                  return (
                    <React.Fragment key={`${step.ply}-${step.uci}`}>
                      {step.color === 'white' && (
                        <span className="text-[11px] text-[var(--cm-text-muted)] pl-1 select-none shrink-0">
                          {step.moveNumber}.
                        </span>
                      )}
                      <button
                        type="button"
                        data-testid={`tree-trail-ply-${step.ply}`}
                        onClick={() =>
                          setNav((prev) => jumpNavToPly(prev, step.ply))
                        }
                        className={`px-1.5 py-1 rounded text-xs font-bold shrink-0 transition-colors ${
                          isCurrent
                            ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                            : isFuture
                            ? 'text-[var(--cm-text-muted)] opacity-60 hover:opacity-100 hover:bg-[var(--cm-surface)]'
                            : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface)]'
                        }`}
                      >
                        {step.san}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT / BOTTOM: Candidate Moves Table & Matching Games Accordion */}
        <div className="lg:col-span-7 space-y-3.5 min-w-0 min-h-0 lg:h-full lg:overflow-y-auto pe-0.5">
          {/* Candidate Moves Panel */}
          <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] overflow-hidden">
            {/* Turn Label Header */}
            <div className="px-4 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    positionView.isUserTurn
                      ? 'bg-[var(--accent)]'
                      : 'bg-[var(--cm-text-muted)]'
                  }`}
                />
                <h3
                  data-testid="tree-turn-label"
                  className="text-sm font-bold text-[var(--cm-text)]"
                >
                  {positionView.isUserTurn
                    ? isAr
                      ? 'نقلاتك'
                      : 'Your Moves'
                    : isAr
                    ? 'ردود الخصوم'
                    : 'Opponent Replies'}
                </h3>
                <span className="text-xs text-[var(--cm-text-muted)]">
                  (
                  {positionView.activeColor === 'white'
                    ? isAr
                      ? 'دور الأبيض'
                      : 'White to move'
                    : isAr
                    ? 'دور الأسود'
                    : 'Black to move'}
                  )
                </span>
              </div>

              <span className="text-xs font-medium text-[var(--cm-text-muted)] tabular-nums whitespace-nowrap">
                {isAr
                  ? `${positionView.totalGamesAtPosition} ${positionView.totalGamesAtPosition >= 3 && positionView.totalGamesAtPosition <= 10 ? 'مباريات' : 'مباراة'} في هذا الموقف`
                  : `${positionView.totalGamesAtPosition} ${positionView.totalGamesAtPosition === 1 ? 'game' : 'games'} in position`}
              </span>
            </div>

            {/* Table Column Header (desktop/tablet scannability) */}
            {positionView.filteredMoves.length > 0 && (
              <div className="hidden sm:grid sm:grid-cols-12 items-center gap-2 px-4 py-2 text-[11px] font-semibold text-[var(--cm-text-muted)] border-b border-[var(--cm-border)] bg-[var(--cm-bg)]/50">
                <div className="col-span-2">{isAr ? 'النقلة' : 'Move'}</div>
                <div className="col-span-3">
                  {isAr ? 'الحصة • العدد' : 'Share • Games'}
                </div>
                <div className="col-span-5">
                  {isAr ? 'فوز / تعادل / خسارة' : 'Win / Draw / Loss'}
                </div>
                <div className="col-span-2 text-end">
                  {isAr ? 'متوسط التقييم' : 'Avg Eval'}
                </div>
              </div>
            )}

            {/* Content States */}
            {treeIndex.totalGames === 0 ? (
              <div
                data-testid="tree-empty-no-games"
                className="p-6 text-center space-y-3"
              >
                <p className="text-sm font-semibold text-[var(--cm-text)]">
                  {isAr
                    ? selectedColor === 'white'
                      ? 'لا توجد مباريات لك بالأبيض في النطاق الحالي.'
                      : 'لا توجد مباريات لك بالأسود في النطاق الحالي.'
                    : `No ${selectedColor} games available in the current filter scope.`}
                </p>
                <p className="text-xs text-[var(--cm-text-muted)]">
                  {isAr
                    ? 'اجلب مبارياتك من Lichess أو Chess.com أو ارفع ملف PGN لبناء شجرة افتتاحياتك تلقائياً.'
                    : 'Fetch games from Lichess or Chess.com or import a PGN to build your personal opening tree.'}
                </p>
                {onOpenFetchPanel && (
                  <button
                    type="button"
                    onClick={onOpenFetchPanel}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-text)] cm-press"
                  >
                    {isAr ? 'جلب أو استيراد مباريات' : 'Fetch or Import Games'}
                  </button>
                )}
              </div>
            ) : positionView.totalGamesAtPosition === 0 ? (
              <div
                data-testid="tree-empty-unreached"
                className="p-6 text-center space-y-3"
              >
                <p className="text-sm font-semibold text-[var(--cm-text)]">
                  {isAr
                    ? 'لم تصل إلى هذا الموقف في مبارياتك المسجّلة بعد.'
                    : "You haven't reached this position in your recorded games yet."}
                </p>
                <p className="text-xs text-[var(--cm-text-muted)]">
                  {isAr
                    ? 'يمكنك التراجع نقلة للعودة إلى تفريعاتك المسجّلة أو مواصلة التجربة بحرية على الرقعة.'
                    : 'Step back to return to your recorded lines, or continue exploring freely on the board.'}
                </p>
                {canStepBack && (
                  <button
                    type="button"
                    onClick={handleStepBack}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold border border-[var(--cm-border-strong)] bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text)] cm-press"
                  >
                    {isAr ? 'العودة نقلة للخلف' : 'Step Back One Move'}
                  </button>
                )}
              </div>
            ) : positionView.allMoves.length === 0 ? (
              <div
                data-testid="tree-empty-leaf"
                className="p-6 text-center space-y-2"
              >
                <p className="text-sm font-semibold text-[var(--cm-text)]">
                  {isAr
                    ? 'نهاية التفريع المسجّل في شجرة الافتتاح.'
                    : 'End of recorded opening tree branch.'}
                </p>
                <p className="text-xs text-[var(--cm-text-muted)]">
                  {isAr
                    ? 'لا توجد نقلات تالية مسجّلة من هذا الموقف ضمن أول 24 نصف نقلة. يمكنك فتح المباريات بالأسفل لاستكمال التحليل الكامل.'
                    : 'No further moves recorded from this position within the first 24 plies. Expand the matching games below to inspect the full games.'}
                </p>
              </div>
            ) : positionView.filteredMoves.length === 0 ? (
              <div
                data-testid="tree-empty-filtered"
                className="p-6 text-center space-y-3"
              >
                <p className="text-sm font-semibold text-[var(--cm-text)]">
                  {isAr
                    ? `لا توجد نقلات لعبت ${minGames} مباريات أو أكثر في هذا الموقف.`
                    : `No candidate moves have at least ${minGames} games in this position.`}
                </p>
                <button
                  type="button"
                  onClick={() => setMinGames(1)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-text)] cm-press"
                >
                  {isAr
                    ? `إظهار كل النقلات (${positionView.hiddenByFilterCount})`
                    : `Show All Moves (${positionView.hiddenByFilterCount})`}
                </button>
              </div>
            ) : (
              <div
                data-testid="tree-candidates-list"
                className="divide-y divide-[var(--cm-border)]"
              >
                {positionView.filteredMoves.map((move) => {
                  const evalLabel = formatOpeningTreeEval(
                    move.avgEvalAfterWhiteCp
                  );
                  const hasEval = move.avgEvalAfterWhiteCp !== null;
                  const evalToneClass = !hasEval
                    ? 'text-[var(--cm-text-muted)]'
                    : move.avgEvalAfterWhiteCp! >= 50
                    ? 'text-[var(--sem-good-text)]'
                    : move.avgEvalAfterWhiteCp! <= -50
                    ? 'text-[var(--sem-bad-text)]'
                    : 'text-[var(--cm-text)]';

                  const spotTooltip =
                    move.spotToReviewReason === 'both'
                      ? isAr
                        ? `نسبة فوز منخفضة (${move.winRate}%) مع ${move.mistakeBlunderCount} ${move.mistakeBlunderCount >= 3 && move.mistakeBlunderCount <= 10 ? 'أخطاء مؤثرة' : 'خطأ مؤثر'}`
                        : `Low win rate (${move.winRate}%) with ${move.mistakeBlunderCount} ${move.mistakeBlunderCount === 1 ? 'mistake/blunder' : 'mistakes/blunders'}`
                      : move.spotToReviewReason === 'frequent_mistakes'
                      ? isAr
                        ? `تكرار أخطاء مؤثرة (${move.mistakeBlunderCount} من ${move.gamesCount})`
                        : `Frequent mistakes/blunders (${move.mistakeBlunderCount}/${move.gamesCount})`
                      : isAr
                      ? `نتائج منخفضة في هذه النقلة (${move.winRate}% فوز من ${move.gamesCount} ${move.gamesCount >= 3 && move.gamesCount <= 10 ? 'مباريات' : 'مباراة'})`
                      : `Low scoring rate on this move (${move.winRate}% wins in ${move.gamesCount} ${move.gamesCount === 1 ? 'game' : 'games'})`;

                  return (
                    <button
                      key={move.uci}
                      type="button"
                      data-testid={`tree-candidate-${move.san}`}
                      onClick={() => handleCandidateMoveClick(move)}
                      className="w-full text-start px-3.5 sm:px-4 py-3 min-h-[52px] hover:bg-[var(--cm-surface-alt)]/80 active:bg-[var(--cm-surface-hover)] transition-colors block"
                    >
                      <div className="grid grid-cols-12 items-center gap-x-2 gap-y-2">
                        {/* Move SAN */}
                        <div className="col-span-3 sm:col-span-2 flex items-center gap-1.5 min-w-0">
                          <span
                            dir="ltr"
                            className="font-mono text-sm font-extrabold text-[var(--cm-text)] truncate"
                          >
                            {move.san}
                          </span>
                        </div>

                        {/* Share % • Count */}
                        <div className="col-span-4 sm:col-span-3 min-w-0">
                          <span
                            dir="ltr"
                            className="font-mono text-xs text-[var(--cm-text-muted)] tabular-nums inline-block whitespace-nowrap"
                          >
                            <strong className="text-[var(--cm-text)] font-bold">
                              {move.sharePct}%
                            </strong>{' '}
                            • {move.gamesCount}
                          </span>
                        </div>

                        {/* Mobile Eval on Right of First Line */}
                        <div className="col-span-5 sm:hidden flex items-center justify-end gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--cm-text)] tabular-nums whitespace-nowrap">
                            {isAr
                              ? `${move.winRate}% فوز`
                              : `${move.winRate}% Win`}
                          </span>
                          {hasEval && (
                            <span
                              dir="ltr"
                              className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${evalToneClass}`}
                              title={
                                isAr
                                  ? 'متوسط تقييم المحرك (منظور الأبيض)'
                                  : 'Average engine eval (White perspective)'
                              }
                            >
                              {evalLabel}
                            </span>
                          )}
                        </div>

                        {/* Stacked W/D/L Mini-Bar + Win% (Full width row on mobile, col-span-5 on desktop) */}
                        <div className="col-span-12 sm:col-span-5 flex items-center gap-2.5 min-w-0">
                          <div
                            className="flex-1 h-2.5 rounded-full overflow-hidden flex bg-[var(--cm-surface-alt)] border border-[var(--cm-border)]/70"
                            title={
                              isAr
                                ? `فوز ${move.wins} (${move.winPct}%) · تعادل ${move.draws} (${move.drawPct}%) · خسارة ${move.losses} (${move.lossPct}%)`
                                : `Wins ${move.wins} (${move.winPct}%) · Draws ${move.draws} (${move.drawPct}%) · Losses ${move.losses} (${move.lossPct}%)`
                            }
                          >
                            {move.winPct > 0 && (
                              <div
                                style={{
                                  width: `${move.winPct}%`,
                                  backgroundColor: '#4CAF76',
                                }}
                                className="h-full"
                              />
                            )}
                            {move.drawPct > 0 && (
                              <div
                                style={{
                                  width: `${move.drawPct}%`,
                                  backgroundColor: '#8E8C84',
                                }}
                                className="h-full"
                              />
                            )}
                            {move.lossPct > 0 && (
                              <div
                                style={{
                                  width: `${move.lossPct}%`,
                                  backgroundColor: '#C84B46',
                                }}
                                className="h-full"
                              />
                            )}
                          </div>
                          <span className="hidden sm:inline-block font-mono text-xs font-bold text-[var(--cm-text)] tabular-nums w-10 text-end shrink-0">
                            {move.winRate}%
                          </span>
                        </div>

                        {/* Desktop Avg Eval */}
                        <div className="hidden sm:flex sm:col-span-2 items-center justify-end">
                          <span
                            dir="ltr"
                            className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${evalToneClass}`}
                            title={
                              hasEval
                                ? isAr
                                  ? `متوسط تقييم المحرك من ${move.evalSamplesCount} ${move.evalSamplesCount >= 3 && move.evalSamplesCount <= 10 ? 'مباريات' : 'مباراة'} (منظور الأبيض)`
                                  : `Average eval from ${move.evalSamplesCount} analyzed ${move.evalSamplesCount === 1 ? 'game' : 'games'} (White perspective)`
                                : isAr
                                ? 'لا يوجد تقييم محرك بعد'
                                : 'No engine evals yet'
                            }
                          >
                            {evalLabel}
                          </span>
                        </div>
                      </div>

                      {/* Subtle Leak Detection Warning Row when triggered */}
                      {move.isSpotToReview && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span
                            data-testid={`tree-leak-badge-${move.san}`}
                            title={spotTooltip}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border border-[var(--sem-warn-border)]"
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>
                              {isAr ? 'نقطة تحتاج مراجعة' : 'Spot to Review'}
                            </span>
                          </span>
                          <span className="text-[11px] text-[var(--cm-text-muted)]">
                            {spotTooltip}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Filter Notice Footer when some rows are hidden */}
            {positionView.filteredMoves.length > 0 &&
              positionView.hiddenByFilterCount > 0 && (
                <div className="px-4 py-2 border-t border-[var(--cm-border)] bg-[var(--cm-bg)]/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cm-text-muted)]">
                  <span>
                    {isAr
                      ? `تم إخفاء ${positionView.hiddenByFilterCount} ${positionView.hiddenByFilterCount >= 3 && positionView.hiddenByFilterCount <= 10 ? 'نقلات' : 'نقلة'} بأقل من ${minGames} ${minGames >= 3 && minGames <= 10 ? 'مباريات' : 'مباراة'}.`
                      : `${positionView.hiddenByFilterCount} ${positionView.hiddenByFilterCount === 1 ? 'move' : 'moves'} with fewer than ${minGames} ${minGames === 1 ? 'game' : 'games'} hidden.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMinGames(1)}
                    className="font-bold text-[var(--accent)] hover:underline whitespace-nowrap"
                  >
                    {isAr ? 'إظهار الكل' : 'Show all'}
                  </button>
                </div>
              )}
          </div>

          {/* Collapsible Matching Games Accordion */}
          <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] overflow-hidden">
            <button
              type="button"
              data-testid="tree-matching-games-toggle"
              aria-expanded={isGamesAccordionOpen}
              onClick={() => setIsGamesAccordionOpen((prev) => !prev)}
              className="w-full px-4 py-3 bg-[var(--cm-surface-alt)] hover:bg-[var(--cm-surface-hover)] flex items-center justify-between gap-2 text-start transition-colors"
            >
              <span className="text-xs sm:text-sm font-bold text-[var(--cm-text)]">
                {isAr
                  ? `المباريات التي وصلت لهذا الموقف (${positionView.reachingGames.length})`
                  : `Games Reaching This Position (${positionView.reachingGames.length})`}
              </span>
              {isGamesAccordionOpen ? (
                <ChevronDown className="w-4 h-4 text-[var(--cm-text-muted)] shrink-0" />
              ) : isAr ? (
                <ChevronLeft className="w-4 h-4 text-[var(--cm-text-muted)] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[var(--cm-text-muted)] shrink-0" />
              )}
            </button>

            {isGamesAccordionOpen && (
              <div
                data-testid="tree-matching-games-list"
                className="border-t border-[var(--cm-border)] divide-y divide-[var(--cm-border)]"
              >
                {positionView.reachingGames.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[var(--cm-text-muted)]">
                    {isAr
                      ? 'لا توجد مباريات مطابقة لهذا الموقف.'
                      : 'No matching games reached this position.'}
                  </div>
                ) : (
                  <>
                    {visibleMatchingGames.map((g) => {
                      const resultLabel =
                        g.result === 'win'
                          ? isAr
                            ? 'فوز'
                            : 'Win'
                          : g.result === 'draw'
                          ? isAr
                            ? 'تعادل'
                            : 'Draw'
                          : isAr
                          ? 'خسارة'
                          : 'Loss';
                      const resultColor =
                        g.result === 'win'
                          ? 'text-[#358858] dark:text-[#6EE7A0]'
                          : g.result === 'draw'
                          ? 'text-[var(--cm-text-muted)]'
                          : 'text-[#B93D38] dark:text-[#F87171]';

                      return (
                        <div
                          key={`${g.gameId}-${g.ply}`}
                          data-testid={`tree-matching-game-${g.gameId}`}
                          className="px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[var(--cm-surface-alt)]/50"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className="font-bold text-[var(--cm-text)] truncate max-w-[180px] sm:max-w-[240px]">
                                {isAr ? 'ضد' : 'vs'} {g.opponentName}
                              </span>
                              {g.opponentRating > 0 && (
                                <span className="font-mono text-[11px] text-[var(--cm-text-muted)] tabular-nums">
                                  ({g.opponentRating})
                                </span>
                              )}
                              <span
                                className={`font-bold text-[11px] whitespace-nowrap ${resultColor}`}
                              >
                                {resultLabel}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--cm-text-muted)] tabular-nums">
                              <span>
                                {formatShortGameDate(g.createdAt, language)}
                              </span>
                              <span>·</span>
                              <span className="font-mono">
                                {isAr
                                  ? `نصف نقلة #${g.ply}`
                                  : `Ply ${g.ply}`}
                              </span>
                              {g.eco && (
                                <>
                                  <span>·</span>
                                  <span dir="ltr" className="font-mono">
                                    {g.eco}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={`tree-open-game-${g.gameId}`}
                            onClick={() => onOpenGameAtPly(g.gameId, g.ply)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cm-press"
                          >
                            <span>
                              {isAr ? 'تحليل الموقف' : 'Analyze Ply'}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        </div>
                      );
                    })}

                    {!showAllMatchingGames &&
                      positionView.reachingGames.length >
                        INITIAL_VISIBLE_MATCHING_GAMES && (
                        <div className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => setShowAllMatchingGames(true)}
                            className="text-xs font-bold text-[var(--accent)] hover:underline"
                          >
                            {isAr
                              ? `عرض كل المباريات (${positionView.reachingGames.length})`
                              : `Show all ${positionView.reachingGames.length} games`}
                          </button>
                        </div>
                      )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

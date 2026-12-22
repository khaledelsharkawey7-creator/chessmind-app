export type BackNavTab =
  | 'overview'
  | 'openings_trainer'
  | 'openings'
  | 'opening_tree'
  | 'mistakes'
  | 'tactics'
  | 'time_tilt'
  | 'explorer';

export interface AppBackStateSnapshot {
  hasUpdateModal: boolean;
  isNavDrawerOpen: boolean;
  hasGamesDrawer: boolean;
  hasSelectedGame: boolean;
  isFetchPanelOpen: boolean;
  activeTab: BackNavTab;
  openingsInnerDepth: number;
  isScopeBarExpanded: boolean;
  hasTacticsSubMode: boolean;
}

export type BackActionKind =
  | 'close_update_modal'
  | 'close_nav_drawer'
  | 'close_games_drawer'
  | 'close_game_analysis'
  | 'close_fetch_panel'
  | 'openings_inner_back'
  | 'collapse_scope_bar'
  | 'exit_tactics_submode'
  | 'return_to_overview'
  | 'root_back';

/**
 * Resolves the highest-priority single back-navigation step based on current UI state.
 * Priority:
 * 1. Open modals / drawers / overlays
 * 2. Selected game full-analysis view
 * 3. Account & Fetch panel
 * 4. Nested Openings Trainer views / modals / selected opening
 * 5. Expanded Scope filter bar
 * 6. Active Tactics sub-mode (warmup or custom session)
 * 7. Secondary main tab -> return to Overview
 * 8. Root screen -> exit prompt / exit app
 */
export function resolveBackAction(state: AppBackStateSnapshot): BackActionKind {
  if (state.hasUpdateModal) return 'close_update_modal';
  if (state.isNavDrawerOpen) return 'close_nav_drawer';
  if (state.hasGamesDrawer) return 'close_games_drawer';
  if (state.hasSelectedGame) return 'close_game_analysis';
  if (state.isFetchPanelOpen) return 'close_fetch_panel';
  if (state.activeTab === 'openings_trainer' && state.openingsInnerDepth > 0) {
    return 'openings_inner_back';
  }
  if (state.isScopeBarExpanded) return 'collapse_scope_bar';
  if (state.activeTab === 'tactics' && state.hasTacticsSubMode) {
    return 'exit_tactics_submode';
  }
  if (state.activeTab !== 'overview') return 'return_to_overview';
  return 'root_back';
}

/**
 * Computes the exact number of hardware/browser Back presses needed to reach the root Overview screen.
 * Used to keep the browser history stack synced with in-app depth.
 */
export function computeAppBackDepth(state: AppBackStateSnapshot): number {
  let depth = 0;
  if (state.activeTab !== 'overview') {
    depth += 1;
  }
  if (state.activeTab === 'tactics' && state.hasTacticsSubMode) {
    depth += 1;
  }
  if (state.isScopeBarExpanded) {
    depth += 1;
  }
  if (state.activeTab === 'openings_trainer' && state.openingsInnerDepth > 0) {
    depth += Math.max(0, Math.round(state.openingsInnerDepth));
  }
  if (state.isFetchPanelOpen) {
    depth += 1;
  }
  if (state.hasSelectedGame) {
    depth += 1;
  }
  if (state.hasGamesDrawer) {
    depth += 1;
  }
  if (state.isNavDrawerOpen) {
    depth += 1;
  }
  if (state.hasUpdateModal) {
    depth += 1;
  }
  return depth;
}

export type RootBackPressResult =
  | { action: 'warn'; nextTimestampMs: number }
  | { action: 'exit' };

/**
 * Double-press-back-to-exit guard for the root Overview screen.
 */
export function resolveRootBackPress(params: {
  nowMs: number;
  lastRootBackPressMs: number | null;
  windowMs?: number;
}): RootBackPressResult {
  const windowMs = params.windowMs ?? 2000;
  if (
    params.lastRootBackPressMs !== null &&
    params.nowMs - params.lastRootBackPressMs <= windowMs
  ) {
    return { action: 'exit' };
  }
  return {
    action: 'warn',
    nextTimestampMs: params.nowMs,
  };
}

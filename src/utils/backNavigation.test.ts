import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AppBackStateSnapshot,
  computeAppBackDepth,
  resolveBackAction,
  resolveRootBackPress,
} from './backNavigation';

function makeBaseState(
  overrides: Partial<AppBackStateSnapshot> = {}
): AppBackStateSnapshot {
  return {
    hasUpdateModal: false,
    isNavDrawerOpen: false,
    hasGamesDrawer: false,
    hasSelectedGame: false,
    isFetchPanelOpen: false,
    activeTab: 'overview',
    openingsInnerDepth: 0,
    isScopeBarExpanded: false,
    hasTacticsSubMode: false,
    ...overrides,
  };
}

test('resolveBackAction enforces strict priority order across all 10 layers', () => {
  assert.equal(
    resolveBackAction(
      makeBaseState({
        hasUpdateModal: true,
        isNavDrawerOpen: true,
        hasGamesDrawer: true,
        hasSelectedGame: true,
        isFetchPanelOpen: true,
        activeTab: 'openings_trainer',
        openingsInnerDepth: 2,
        isScopeBarExpanded: true,
      })
    ),
    'close_update_modal'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        isNavDrawerOpen: true,
        hasGamesDrawer: true,
        hasSelectedGame: true,
        isFetchPanelOpen: true,
        activeTab: 'openings_trainer',
        openingsInnerDepth: 2,
      })
    ),
    'close_nav_drawer'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        hasGamesDrawer: true,
        hasSelectedGame: true,
        isFetchPanelOpen: true,
        activeTab: 'openings',
      })
    ),
    'close_games_drawer'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        hasSelectedGame: true,
        isFetchPanelOpen: true,
        activeTab: 'openings',
      })
    ),
    'close_game_analysis'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        isFetchPanelOpen: true,
        activeTab: 'openings_trainer',
        openingsInnerDepth: 2,
      })
    ),
    'close_fetch_panel'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        activeTab: 'openings_trainer',
        openingsInnerDepth: 2,
        isScopeBarExpanded: true,
      })
    ),
    'openings_inner_back'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        activeTab: 'tactics',
        isScopeBarExpanded: true,
        hasTacticsSubMode: true,
      })
    ),
    'collapse_scope_bar'
  );

  assert.equal(
    resolveBackAction(
      makeBaseState({
        activeTab: 'tactics',
        hasTacticsSubMode: true,
      })
    ),
    'exit_tactics_submode'
  );

  assert.equal(
    resolveBackAction(makeBaseState({ activeTab: 'openings' })),
    'return_to_overview'
  );

  assert.equal(resolveBackAction(makeBaseState()), 'root_back');
});

test('computeAppBackDepth decrements by 1 on every back step until reaching root 0', () => {
  let state: AppBackStateSnapshot = makeBaseState({
    hasUpdateModal: true,
    isNavDrawerOpen: true,
    hasGamesDrawer: true,
    hasSelectedGame: true,
    isFetchPanelOpen: true,
    activeTab: 'openings_trainer',
    openingsInnerDepth: 2,
  });

  assert.equal(computeAppBackDepth(state), 8);

  const visited: string[] = [];
  while (true) {
    const action = resolveBackAction(state);
    visited.push(action);
    if (action === 'root_back') {
      assert.equal(computeAppBackDepth(state), 0);
      break;
    }

    const beforeDepth = computeAppBackDepth(state);
    switch (action) {
      case 'close_update_modal':
        state = { ...state, hasUpdateModal: false };
        break;
      case 'close_nav_drawer':
        state = { ...state, isNavDrawerOpen: false };
        break;
      case 'close_games_drawer':
        state = { ...state, hasGamesDrawer: false };
        break;
      case 'close_game_analysis':
        state = { ...state, hasSelectedGame: false };
        break;
      case 'close_fetch_panel':
        state = { ...state, isFetchPanelOpen: false };
        break;
      case 'openings_inner_back':
        state = { ...state, openingsInnerDepth: state.openingsInnerDepth - 1 };
        break;
      case 'collapse_scope_bar':
        state = { ...state, isScopeBarExpanded: false };
        break;
      case 'exit_tactics_submode':
        state = { ...state, hasTacticsSubMode: false };
        break;
      case 'return_to_overview':
        state = { ...state, activeTab: 'overview' };
        break;
    }
    const afterDepth = computeAppBackDepth(state);
    assert.equal(afterDepth, beforeDepth - 1);
  }

  assert.deepEqual(visited, [
    'close_update_modal',
    'close_nav_drawer',
    'close_games_drawer',
    'close_game_analysis',
    'close_fetch_panel',
    'openings_inner_back',
    'openings_inner_back',
    'return_to_overview',
    'root_back',
  ]);
});

test('resolveRootBackPress enforces double-back exit timing window', () => {
  const first = resolveRootBackPress({
    nowMs: 10_000,
    lastRootBackPressMs: null,
    windowMs: 2000,
  });
  assert.deepEqual(first, { action: 'warn', nextTimestampMs: 10_000 });

  const quickSecond = resolveRootBackPress({
    nowMs: 11_800,
    lastRootBackPressMs: 10_000,
    windowMs: 2000,
  });
  assert.deepEqual(quickSecond, { action: 'exit' });

  const slowSecond = resolveRootBackPress({
    nowMs: 12_500,
    lastRootBackPressMs: 10_000,
    windowMs: 2000,
  });
  assert.deepEqual(slowSecond, { action: 'warn', nextTimestampMs: 12_500 });
});

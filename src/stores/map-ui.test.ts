import { beforeEach, describe, expect, it } from '@jest/globals';

import { useMapUiStore } from './map-ui';

const state = () => useMapUiStore.getState();

describe('useMapUiStore', () => {
  beforeEach(() => {
    useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
  });

  it('selects a post and clears any exiting card', () => {
    state().select('a');

    expect(state().selectedId).toBe('a');
    expect(state().exitingId).toBeNull();
  });

  it('moves the selected post into exiting on clear', () => {
    state().select('a');
    state().clear();

    expect(state().selectedId).toBeNull();
    expect(state().exitingId).toBe('a');
  });

  it('keeps the exiting card on repeated clear', () => {
    state().select('a');
    state().clear();
    state().clear();

    expect(state().exitingId).toBe('a');
  });

  it('finishExit clears only the matching card', () => {
    state().select('a');
    state().clear();
    state().finishExit('a');

    expect(state().exitingId).toBeNull();
  });

  it('a stale finishExit cannot clear a newly opened card', () => {
    state().select('a');
    state().clear();
    state().select('b');
    state().finishExit('a');

    expect(state().selectedId).toBe('b');
    expect(state().exitingId).toBeNull();
  });

  it('stores and consumes a map focus request', () => {
    state().requestFocus('p1');

    expect(state().focusPostId).toBe('p1');

    state().consumeFocus();

    expect(state().focusPostId).toBeNull();
  });

  it('a stale finishExit cannot clear a new exiting card', () => {
    state().select('a');
    state().clear();
    state().select('b');
    state().clear();
    state().finishExit('a');

    expect(state().selectedId).toBeNull();
    expect(state().exitingId).toBe('b');
  });
});

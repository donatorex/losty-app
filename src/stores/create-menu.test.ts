import { beforeEach, describe, expect, it } from '@jest/globals';

import { useCreateMenuStore } from './create-menu';
import { useMapUiStore } from './map-ui';

const anchor = { x: 170.5, y: 766, width: 52, height: 52 };

describe('useCreateMenuStore', () => {
  beforeEach(() => {
    useCreateMenuStore.getState().reset();
    useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
  });

  it('starts closed without an anchor', () => {
    const state = useCreateMenuStore.getState();

    expect(state.open).toBe(false);
    expect(state.anchor).toBeNull();
  });

  it('stores the tab-bar slot anchor before opening', () => {
    useCreateMenuStore.getState().setAnchor(anchor);

    const state = useCreateMenuStore.getState();

    expect(state.open).toBe(false);
    expect(state.anchor).toEqual(anchor);
  });

  it('ignores the same slot geometry but updates a changed one', () => {
    useCreateMenuStore.getState().setAnchor(anchor);
    const first = useCreateMenuStore.getState();

    useCreateMenuStore.getState().setAnchor({ ...anchor });
    expect(useCreateMenuStore.getState()).toBe(first);

    const nextAnchor = { ...anchor, y: 750 };
    useCreateMenuStore.getState().setAnchor(nextAnchor);

    expect(useCreateMenuStore.getState()).not.toBe(first);
    expect(useCreateMenuStore.getState().anchor).toEqual(nextAnchor);
  });

  it('opens with the measured FAB anchor', () => {
    useCreateMenuStore.getState().openMenu(anchor);

    const state = useCreateMenuStore.getState();

    expect(state.open).toBe(true);
    expect(state.anchor).toEqual(anchor);
  });

  it('replaces the anchor on repeated opening', () => {
    const nextAnchor = { ...anchor, y: 750 };

    useCreateMenuStore.getState().openMenu(anchor);
    useCreateMenuStore.getState().openMenu(nextAnchor);

    expect(useCreateMenuStore.getState().anchor).toEqual(nextAnchor);
  });

  it('closes but keeps the anchor for exit geometry', () => {
    useCreateMenuStore.getState().openMenu(anchor);
    useCreateMenuStore.getState().closeMenu();

    const state = useCreateMenuStore.getState();

    expect(state.open).toBe(false);
    expect(state.anchor).toEqual(anchor);
  });

  it('resets open state and anchor', () => {
    useCreateMenuStore.getState().openMenu(anchor);
    useCreateMenuStore.getState().reset();

    const state = useCreateMenuStore.getState();

    expect(state.open).toBe(false);
    expect(state.anchor).toBeNull();
  });

  it('starts the selected map card exit when opening instead of hiding it immediately', () => {
    useMapUiStore.setState({ selectedId: 'p1', exitingId: 'p0', focusPostId: null });

    useCreateMenuStore.getState().openMenu(anchor);

    const mapUi = useMapUiStore.getState();

    expect(mapUi.selectedId).toBeNull();
    expect(mapUi.exitingId).toBe('p1');
  });

  it('keeps an already exiting map card when opening with no selection', () => {
    useMapUiStore.setState({ selectedId: null, exitingId: 'p0', focusPostId: null });

    useCreateMenuStore.getState().openMenu(anchor);

    expect(useMapUiStore.getState().exitingId).toBe('p0');
  });
});

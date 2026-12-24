import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo, Dimensions, StyleSheet } from 'react-native';

import { computeGooeyLayout, computePillMotion } from '@/features/create/gooey-layout';
import { useCreateMenuStore } from '@/stores/create-menu';
import { useMapUiStore } from '@/stores/map-ui';
import { setReducedMotionForTest } from '@/test/reanimated-mock';
import { getFabPressStyle, GooeyCreateMenu } from './gooey-create-menu';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const push = router.push as unknown as jest.Mock;

const anchor = { x: 170.5, y: 766, width: 52, height: 52 };

const LOST_LABEL = 'Потерял питомца — добавить объявление о пропаже';
const FOUND_LABEL = 'Нашёл питомца — сообщить о находке';

describe('GooeyCreateMenu', () => {
  beforeEach(() => {
    setReducedMotionForTest(false);
    useCreateMenuStore.getState().reset();
    useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
    jest.clearAllMocks();
    push.mockClear();
  });

  it('renders nothing when closed without an anchor', async () => {
    const view = await render(<GooeyCreateMenu />);

    expect(view.queryByText('Потерял')).toBeNull();
    expect(view.queryByTestId('gooey-create-menu')).toBeNull();
  });

  it('renders two accessible action pills without a blocking backdrop when open', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    expect(screen.getByText('Потерял')).toBeTruthy();
    expect(screen.getByText('Нашёл')).toBeTruthy();
    expect(screen.queryByLabelText('Закрыть меню')).toBeNull();
    expect(screen.getByLabelText(LOST_LABEL)).toBeTruthy();
    expect(screen.getByLabelText(FOUND_LABEL)).toBeTruthy();
  });

  it('marks the overlay as modal, focuses the first action and closes on escape', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    const menu = screen.getByTestId('gooey-create-menu');

    expect(menu.props.accessibilityViewIsModal).toBe(true);
    expect(AccessibilityInfo.sendAccessibilityEvent).toHaveBeenCalledWith(
      expect.anything(),
      'focus',
    );

    await fireEvent(menu, 'accessibilityEscape');

    expect(useCreateMenuStore.getState().open).toBe(false);
  });

  it('closes from the lost action and opens the lost wizard', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    await fireEvent.press(screen.getByLabelText(LOST_LABEL));

    expect(useCreateMenuStore.getState().open).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/create/lost');
    await waitFor(() => {
      expect(screen.queryByTestId('gooey-create-menu')).toBeNull();
    });
  });

  it('closes from the found action and opens the found wizard', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    await fireEvent.press(screen.getByLabelText(FOUND_LABEL));

    expect(useCreateMenuStore.getState().open).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/create/found');
    await waitFor(() => {
      expect(screen.queryByTestId('gooey-create-menu')).toBeNull();
    });
  });

  it('renders no SVG goo layer and keeps each label inside its pill', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    expect(screen.queryByTestId('gooey-goo-layer', { includeHiddenElements: true })).toBeNull();
    expect(within(screen.getByLabelText(LOST_LABEL)).getByText('Потерял')).toBeTruthy();
    expect(within(screen.getByLabelText(FOUND_LABEL)).getByText('Нашёл')).toBeTruthy();
  });

  it('closes from the single FAB and can reopen during exit', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    await fireEvent.press(screen.getByTestId('gooey-fab'));

    expect(useCreateMenuStore.getState().open).toBe(false);
    expect(screen.getByTestId('gooey-create-menu').props.accessibilityViewIsModal).toBe(false);

    await fireEvent.press(screen.getByTestId('gooey-fab'));

    expect(useCreateMenuStore.getState().open).toBe(true);
    expect(screen.getByTestId('gooey-create-menu').props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByTestId('gooey-fab')).toBeTruthy();
  });

  it('keeps the only FAB mounted while closed and opens the menu from it', async () => {
    useCreateMenuStore.getState().setAnchor(anchor);

    await render(<GooeyCreateMenu />);

    expect(screen.getByTestId('gooey-fab-layer')).toBeTruthy();
    expect(screen.getByTestId('gooey-fab')).toBeTruthy();
    expect(screen.queryByTestId('gooey-create-menu')).toBeNull();
    expect(screen.queryByLabelText(LOST_LABEL)).toBeNull();
    expect(screen.getByTestId('gooey-pill-lost', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('gooey-pill-found', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText('Создать').props.accessibilityState).toEqual({ expanded: false });

    await fireEvent.press(screen.getByTestId('gooey-fab'));

    expect(useCreateMenuStore.getState().open).toBe(true);
    expect(screen.getByTestId('gooey-create-menu')).toBeTruthy();
    expect(screen.getByLabelText(LOST_LABEL)).toBeTruthy();
    expect(screen.getByLabelText(FOUND_LABEL)).toBeTruthy();
  });

  it('uses opaque scale feedback on the FAB in normal motion', () => {
    expect(StyleSheet.flatten(getFabPressStyle(true, false))).toEqual({
      transform: [{ scale: 0.97 }],
    });
    expect(getFabPressStyle(false, false)).toBeUndefined();
  });

  it('keeps opacity-only feedback for the FAB in Reduce Motion', () => {
    expect(StyleSheet.flatten(getFabPressStyle(true, true))).toEqual({ opacity: 0.8 });
    expect(getFabPressStyle(false, true)).toBeUndefined();
  });

  it('returns accessibility focus to the same FAB when closed', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);
    jest.clearAllMocks();

    await fireEvent.press(screen.getByTestId('gooey-fab'));

    expect(AccessibilityInfo.sendAccessibilityEvent).toHaveBeenCalledWith(
      expect.anything(),
      'focus',
    );
  });

  it('keeps each pill at its FAB start transform even before animated styles hydrate', async () => {
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    const layout = computeGooeyLayout({ screenWidth: Dimensions.get('window').width, anchor });
    const lostStart = computePillMotion(anchor, layout.lost);
    const foundStart = computePillMotion(anchor, layout.found);
    const lostStyle = StyleSheet.flatten(screen.getByTestId('gooey-pill-lost').props.style);
    const foundStyle = StyleSheet.flatten(screen.getByTestId('gooey-pill-found').props.style);

    expect(lostStyle.transform).toEqual([
      { translateX: lostStart.offsetX },
      { translateY: lostStart.offsetY },
      { scale: lostStart.scale },
    ]);
    expect(foundStyle.transform).toEqual([
      { translateX: foundStart.offsetX },
      { translateY: foundStart.offsetY },
      { scale: foundStart.scale },
    ]);
  });

  it('does not apply start transforms to pills in Reduce Motion', async () => {
    setReducedMotionForTest(true);
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    expect(
      StyleSheet.flatten(screen.getByTestId('gooey-pill-lost').props.style).transform,
    ).toBeUndefined();
    expect(
      StyleSheet.flatten(screen.getByTestId('gooey-pill-found').props.style).transform,
    ).toBeUndefined();
  });

  it('unmounts instantly without goo under Reduce Motion', async () => {
    setReducedMotionForTest(true);
    useCreateMenuStore.setState({ open: true, anchor });

    await render(<GooeyCreateMenu />);

    expect(screen.queryByTestId('gooey-goo-layer', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('gooey-create-menu')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('gooey-fab'));

    expect(screen.queryByTestId('gooey-create-menu')).toBeNull();
  });

  it('starts the selected map card exit when the menu opens', async () => {
    useMapUiStore.setState({ selectedId: 'p1', exitingId: 'p2', focusPostId: null });
    useCreateMenuStore.getState().openMenu(anchor);

    await render(<GooeyCreateMenu />);

    expect(screen.getByTestId('gooey-create-menu')).toBeTruthy();

    const mapUi = useMapUiStore.getState();

    expect(mapUi.selectedId).toBeNull();
    expect(mapUi.exitingId).toBe('p1');
  });
});

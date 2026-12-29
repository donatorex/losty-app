import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DEFAULT_FILTERS } from '@/features/posts/filters';
import { useCreateMenuStore } from '@/stores/create-menu';
import { useMapRadiusStore } from '@/stores/map-radius';
import { useMapSettingsStore } from '@/stores/map-settings';
import { useMapUiStore } from '@/stores/map-ui';
import { useMyPostsStore } from '@/stores/my-posts';
import { usePostFiltersStore } from '@/stores/post-filters';
import {
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  makeMockLocation,
  makePermission,
  requestForegroundPermissionsAsync,
  resetExpoLocationMock,
} from '@/test/expo-location-mock';
import { resetLocalPostsFiles, makeTestRecord } from '@/test/local-posts';
import { getMockMapCamera, mockMapCanvasPropsRef } from '@/test/map-canvas-mock';
import { mockMapLibreCalls, resetMockMapLibreCalls } from '@/test/maplibre-mock';
import { setReducedMotionForTest } from '@/test/reanimated-mock';
import { SAFE_AREA_METRICS } from '@/test/safe-area';

import { COMPASS_MOUNTAINS_HINT, COMPASS_NORTH_HINT } from './components/map-compass';
import { LOCATION_ZOOM } from './my-location';
import { MapScreen } from './map-screen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useIsFocused: () => true,
  useFocusEffect: jest.fn(),
}));

jest.mock('@/features/map/map-canvas', () => jest.requireActual('@/test/map-canvas-mock'));

async function renderMapScreen() {
  return render(
    <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
      <MapScreen />
    </SafeAreaProvider>,
  );
}

function makeViewState(bearing: number, userInteraction = false): ViewStateChangeEvent {
  return {
    center: [76.9, 43.2],
    zoom: 12,
    bearing,
    pitch: 0,
    bounds: [76.8, 43.1, 77.0, 43.3],
    animated: false,
    userInteraction,
  };
}

function compassRoot() {
  return screen.getByTestId('map-compass-root', { includeHiddenElements: true });
}

beforeEach(() => {
  resetExpoLocationMock();
  resetLocalPostsFiles();
  resetMockMapLibreCalls();
  useMyPostsStore.getState().reset();
  useMyPostsStore.setState({ hydrated: true });
  setReducedMotionForTest(true);
  mockMapCanvasPropsRef.current = null;
  useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
  useMapSettingsStore.getState().reset();
  useCreateMenuStore.getState().reset();
  useMapRadiusStore.getState().close();
  usePostFiltersStore.setState({ filters: DEFAULT_FILTERS });
});

afterEach(() => {
  setReducedMotionForTest(false);
});

describe('MapScreen my-location', () => {
  it('disables the button until the map is ready and centers on the current position', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('undetermined'));
    requestForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockResolvedValue(makeMockLocation(76.95, 43.25, 9));

    await renderMapScreen();

    const beforeReady = screen.getByTestId('my-location-button');
    expect(beforeReady.props.accessibilityLabel).toBe('Моё местоположение');
    expect(beforeReady.props.accessibilityState).toEqual({ busy: false, disabled: true });
    expect(screen.queryByTestId('maplibre-source-my-location')).toBeNull();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });

    expect(screen.getByTestId('my-location-button').props.accessibilityState).toEqual({
      busy: false,
      disabled: false,
    });

    await fireEvent.press(screen.getByTestId('my-location-button'));

    await waitFor(() => expect(screen.getByTestId('maplibre-source-my-location')).toBeTruthy());
    const camera = getMockMapCamera();
    expect(camera?.easeTo).toHaveBeenCalledWith({
      center: [76.95, 43.25],
      zoom: LOCATION_ZOOM,
      duration: 0,
      easing: 'ease',
    });
  });

  it('closes the create menu, keeps the mini card and leaves radius state untouched', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockResolvedValue(makeMockLocation(76.96, 43.26));
    useCreateMenuStore.getState().openMenu({ x: 100, y: 700, width: 52, height: 52 });
    useMapUiStore.setState({ selectedId: 'p1' });
    useMapRadiusStore.getState().openFromMap({ lng: 76.9551, lat: 43.2328 });
    const radiusBefore = useMapRadiusStore.getState();

    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await fireEvent.press(screen.getByTestId('my-location-button'));

    await waitFor(() => expect(getMockMapCamera()?.easeTo).toHaveBeenCalledTimes(1));

    expect(useCreateMenuStore.getState().open).toBe(false);
    expect(useMapUiStore.getState().selectedId).toBe('p1');
    expect(useMapRadiusStore.getState().active).toBe(radiusBefore.active);
    expect(useMapRadiusStore.getState().anchor).toEqual(radiusBefore.anchor);
    expect(useMapRadiusStore.getState().radiusM).toBe(radiusBefore.radiusM);
  });

  it('shows local posts with old fixtures and focuses a published post', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('denied'));
    const record = makeTestRecord('local-map-1', { lng: 76.95, lat: 43.25 });
    useMyPostsStore.setState({ records: [record], hydrated: true });
    useMapUiStore.setState({ focusPostId: record.id });

    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });

    await waitFor(() => expect(useMapUiStore.getState().selectedId).toBe(record.id));
    expect(useMapUiStore.getState().focusPostId).toBeNull();
    expect(getMockMapCamera()?.easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: [76.95, 43.25], zoom: 15 }),
    );

    const source = mockMapLibreCalls.find(
      (call) => call.type === 'source' && call.props.id === 'posts-pins',
    );
    const data = source?.props.data as { features?: { id?: string }[] } | undefined;
    const ids = data?.features?.map((feature) => feature.id) ?? [];

    expect(ids).toContain(record.id);
    expect(ids).toContain('p1');
  });
});

describe('MapScreen compass', () => {
  it('starts hidden in the default north orientation', async () => {
    await renderMapScreen();

    expect(mockMapCanvasPropsRef.current?.initialBearing).toBe(0);
    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });

  it('appears when the map is rotated and returns to north on tap', async () => {
    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
    });

    const button = screen.getByTestId('map-compass');
    expect(compassRoot().props.accessibilityElementsHidden).toBe(false);
    expect(button.props.accessibilityHint).toBe(COMPASS_NORTH_HINT);

    await fireEvent.press(button);

    expect(getMockMapCamera()?.setStop).toHaveBeenCalledWith({
      bearing: 0,
      duration: 0,
      easing: 'ease',
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });

  it('uses mountains-up as both initial bearing and reset target', async () => {
    useMapSettingsStore.setState({ orientation: 'mountains', hydrated: true });
    await renderMapScreen();

    expect(mockMapCanvasPropsRef.current?.initialBearing).toBe(180);

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(0, true));
    });

    const button = screen.getByTestId('map-compass');
    expect(button.props.accessibilityHint).toBe(COMPASS_MOUNTAINS_HINT);

    await fireEvent.press(button);

    expect(getMockMapCamera()?.setStop).toHaveBeenCalledWith({
      bearing: 180,
      duration: 0,
      easing: 'ease',
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });

  it('hides the compass once the user rotates back inside the tolerance', async () => {
    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(false);

    await act(() => {
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(1.5, true));
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });

  it('turns the camera to the new default when orientation changes and keeps map state', async () => {
    usePostFiltersStore.getState().setKind('lost');
    useCreateMenuStore.getState().openMenu({ x: 100, y: 700, width: 52, height: 52 });
    useMapUiStore.setState({ selectedId: 'p1' });
    useMapRadiusStore.getState().openFromMap({ lng: 76.9551, lat: 43.2328 });
    const radiusBefore = useMapRadiusStore.getState();
    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await act(() => {
      useMapSettingsStore.getState().setOrientation('mountains');
    });

    expect(getMockMapCamera()?.setStop).toHaveBeenCalledWith({
      bearing: 180,
      duration: 0,
      easing: 'ease',
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
    expect(usePostFiltersStore.getState().filters.kind).toBe('lost');
    expect(useMapUiStore.getState().selectedId).toBe('p1');
    expect(useMapRadiusStore.getState().active).toBe(true);
    expect(useMapRadiusStore.getState().anchor).toEqual(radiusBefore.anchor);
    expect(useMapRadiusStore.getState().radiusM).toBe(radiusBefore.radiusM);
    expect(useCreateMenuStore.getState().open).toBe(true);
    expect(screen.getByTestId('my-location-button')).toBeTruthy();
  });

  it('ignores repeated taps during reset and lets a new gesture cancel it', async () => {
    jest.useFakeTimers();
    setReducedMotionForTest(false);

    try {
      await renderMapScreen();
      await act(() => {
        mockMapCanvasPropsRef.current?.onReady?.();
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
      });

      await fireEvent.press(screen.getByTestId('map-compass'));
      await fireEvent.press(screen.getByTestId('map-compass'));
      expect(getMockMapCamera()?.setStop).toHaveBeenCalledTimes(1);
      expect(getMockMapCamera()?.setStop).toHaveBeenCalledWith({
        bearing: 0,
        duration: 220,
        easing: 'ease',
      });
      expect(compassRoot().props.accessibilityElementsHidden).toBe(false);

      await act(() => {
        mockMapCanvasPropsRef.current?.onUserInteractionStart?.();
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(20, true));
      });
      await act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(compassRoot().props.accessibilityElementsHidden).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });

  it('finishes reset when the map reports the default bearing before the fallback timer', async () => {
    jest.useFakeTimers();
    setReducedMotionForTest(false);

    try {
      await renderMapScreen();
      await act(() => {
        mockMapCanvasPropsRef.current?.onReady?.();
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
      });

      await fireEvent.press(screen.getByTestId('map-compass'));
      expect(compassRoot().props.accessibilityElementsHidden).toBe(false);

      await act(() => {
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(0, false));
      });
      expect(compassRoot().props.accessibilityElementsHidden).toBe(true);

      await act(() => {
        jest.advanceTimersByTime(500);
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(0, false));
      });
      expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('hides reset by fallback when the map never reports completion', async () => {
    jest.useFakeTimers();
    setReducedMotionForTest(false);

    try {
      await renderMapScreen();
      await act(() => {
        mockMapCanvasPropsRef.current?.onReady?.();
        mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
      });

      await fireEvent.press(screen.getByTestId('map-compass'));
      expect(compassRoot().props.accessibilityElementsHidden).toBe(false);

      await act(() => {
        jest.advanceTimersByTime(300);
      });

      expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('settles the reset when the camera throws while starting the animation', async () => {
    await renderMapScreen();
    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
    });

    const setStop = getMockMapCamera()?.setStop as unknown as jest.Mock;
    setStop.mockImplementationOnce(() => {
      throw new Error('camera is not ready');
    });

    await fireEvent.press(screen.getByTestId('map-compass'));

    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });

  it('hides the compass when the map errors', async () => {
    await renderMapScreen();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChanging?.(makeViewState(45, true));
    });
    expect(compassRoot().props.accessibilityElementsHidden).toBe(false);

    await act(() => {
      mockMapCanvasPropsRef.current?.onError?.();
    });

    expect(compassRoot().props.accessibilityElementsHidden).toBe(true);
  });
});

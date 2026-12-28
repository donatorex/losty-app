import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DEFAULT_FILTERS } from '@/features/posts/filters';
import { useCreateMenuStore } from '@/stores/create-menu';
import { useMapRadiusStore } from '@/stores/map-radius';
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

beforeEach(() => {
  resetExpoLocationMock();
  resetLocalPostsFiles();
  resetMockMapLibreCalls();
  useMyPostsStore.getState().reset();
  useMyPostsStore.setState({ hydrated: true });
  setReducedMotionForTest(true);
  mockMapCanvasPropsRef.current = null;
  useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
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

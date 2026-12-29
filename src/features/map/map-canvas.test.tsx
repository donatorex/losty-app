import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { NativeSyntheticEvent } from 'react-native';
import type { ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import { act, render } from '@testing-library/react-native';

import { mockMapLibreCalls, resetMockMapLibreCalls } from '@/test/maplibre-mock';

import { MapCanvas } from './map-canvas';

jest.mock('./config', () => ({
  ...jest.requireActual<typeof import('./config')>('./config'),
  hasMapTilerKey: () => true,
  getMapStyleUrl: () => 'https://example.test/style.json',
}));

function makeViewStateEvent(
  bearing: number,
  userInteraction = false,
): NativeSyntheticEvent<ViewStateChangeEvent> {
  return {
    nativeEvent: {
      center: [76.9, 43.2],
      zoom: 12,
      bearing,
      pitch: 0,
      bounds: [76.8, 43.1, 77.0, 43.3],
      animated: false,
      userInteraction,
    },
  } as NativeSyntheticEvent<ViewStateChangeEvent>;
}

beforeEach(() => {
  resetMockMapLibreCalls();
});

describe('MapCanvas', () => {
  it('keeps the native compass disabled and passes the initial bearing to the camera', async () => {
    await render(<MapCanvas initialBearing={180} />);

    const map = mockMapLibreCalls.find((call) => call.type === 'map');
    expect(map?.props.compass).toBe(false);

    const camera = mockMapLibreCalls.find((call) => call.type === 'camera');
    expect(camera?.props.initialViewState).toEqual(expect.objectContaining({ bearing: 180 }));
  });

  it('forwards continuous view-state updates during a region change', async () => {
    const onViewStateChanging = jest.fn();
    await render(<MapCanvas onViewStateChanging={onViewStateChanging} />);

    const map = mockMapLibreCalls.find((call) => call.type === 'map');
    await act(() => {
      (
        map?.props.onRegionIsChanging as
          ((event: NativeSyntheticEvent<ViewStateChangeEvent>) => void) | undefined
      )?.(makeViewStateEvent(42));
    });

    expect(onViewStateChanging).toHaveBeenCalledWith(expect.objectContaining({ bearing: 42 }));
  });

  it('reports only user-driven region starts as user interaction', async () => {
    const onUserInteractionStart = jest.fn();
    const onInteractionChange = jest.fn();
    await render(
      <MapCanvas
        onInteractionChange={onInteractionChange}
        onUserInteractionStart={onUserInteractionStart}
      />,
    );

    const map = mockMapLibreCalls.find((call) => call.type === 'map');
    const onWillChange = map?.props.onRegionWillChange as
      ((event: NativeSyntheticEvent<ViewStateChangeEvent>) => void) | undefined;

    await act(() => {
      onWillChange?.(makeViewStateEvent(0, false));
    });
    expect(onInteractionChange).toHaveBeenLastCalledWith(true);
    expect(onUserInteractionStart).not.toHaveBeenCalled();

    await act(() => {
      onWillChange?.(makeViewStateEvent(0, true));
    });
    expect(onInteractionChange).toHaveBeenLastCalledWith(true);
    expect(onUserInteractionStart).toHaveBeenCalledTimes(1);
  });

  it('keeps the existing completed-change callback for MapStep', async () => {
    const onViewStateChange = jest.fn();
    const onInteractionChange = jest.fn();
    await render(
      <MapCanvas onInteractionChange={onInteractionChange} onViewStateChange={onViewStateChange} />,
    );

    const map = mockMapLibreCalls.find((call) => call.type === 'map');
    await act(() => {
      (
        map?.props.onRegionDidChange as
          ((event: NativeSyntheticEvent<ViewStateChangeEvent>) => void) | undefined
      )?.(makeViewStateEvent(15, true));
    });

    expect(onViewStateChange).toHaveBeenCalledWith(expect.objectContaining({ bearing: 15 }));
    expect(onInteractionChange).toHaveBeenLastCalledWith(false);
  });
});

import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ViewState } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';

import type { LostFormLocation } from '@/features/create/lost-form';
import { ALMATY_CENTER } from '@/features/map/config';
import { PIN_IMAGES } from '@/features/map/pin-assets';
import type { Species } from '@/features/posts/sample-posts';
import { mockMapCanvasPropsRef } from '@/test/map-canvas-mock';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { MAP_STEP_ZOOM, MapStep } from './map-step';

jest.mock('@/features/map/map-canvas', () => jest.requireActual('@/test/map-canvas-mock'));

function makeViewState(center: [number, number]): ViewState {
  return {
    center,
    zoom: 15,
    bearing: 0,
    pitch: 0,
    bounds: [center[0] - 0.01, center[1] - 0.01, center[0] + 0.01, center[1] + 0.01],
  };
}

type RenderStepOptions = {
  kind?: 'lost' | 'found';
  title?: string;
  subtitle?: string;
  species?: Species | null;
  location?: LostFormLocation | null;
  onConfirm?: (location: LostFormLocation) => void;
};

async function renderStep({
  kind,
  title,
  subtitle,
  species = 'cat',
  location = null,
  onConfirm = jest.fn(),
}: RenderStepOptions = {}) {
  await render(
    <SafeAreaTestProvider>
      <MapStep
        kind={kind}
        location={location}
        onConfirm={onConfirm}
        species={species}
        subtitle={subtitle}
        title={title}
      />
    </SafeAreaTestProvider>,
  );

  return { onConfirm };
}

function pinSource(species: Species) {
  return screen.getByTestId(`map-step-pin-${species}`, { includeHiddenElements: true }).props
    .source;
}

beforeEach(() => {
  mockMapCanvasPropsRef.current = null;
});

describe('MapStep', () => {
  it('renders the sheet copy, a disabled CTA and a decorative pin before ready', async () => {
    const { onConfirm } = await renderStep({ species: 'dog' });

    expect(screen.getByTestId('map-step')).toBeTruthy();
    expect(screen.getByTestId('map-step-map')).toBeTruthy();
    expect(screen.getByText('Где пропал питомец?').props.accessibilityRole).toBe('header');
    expect(
      screen.getByText('Подвиньте карту и поставьте точку там, где вы видели его в последний раз.'),
    ).toBeTruthy();

    const button = screen.getByTestId('map-step-next');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(button);
    expect(onConfirm).not.toHaveBeenCalled();

    expect(mockMapCanvasPropsRef.current?.initialCenter).toEqual(ALMATY_CENTER);
    expect(mockMapCanvasPropsRef.current?.initialZoom).toBe(MAP_STEP_ZOOM);
    expect(mockMapCanvasPropsRef.current?.children).toBeUndefined();

    const pin = screen.getByTestId('map-step-pin', { includeHiddenElements: true });
    expect(pin.props.accessible).toBe(false);
    expect(pin.props.accessibilityElementsHidden).toBe(true);
    expect(pinSource('dog')).toBe(PIN_IMAGES['pin-lost-dog']);
    expect(screen.queryByTestId('map-step-pin-cat', { includeHiddenElements: true })).toBeNull();

    const pinStyle = StyleSheet.flatten(
      screen.getByTestId('map-step-pin-dog', { includeHiddenElements: true }).props.style,
    );
    expect(pinStyle.width).toBe(46);
    expect(pinStyle.height).toBe(46);
  });

  it('stacks the map above the panel in normal flow and centers the pin in the map area', async () => {
    await renderStep();

    const rootStyle = StyleSheet.flatten(screen.getByTestId('map-step').props.style);
    const mapStyle = StyleSheet.flatten(screen.getByTestId('map-step-map').props.style);
    const pinLayerStyle = StyleSheet.flatten(
      screen.getByTestId('map-step-pin', { includeHiddenElements: true }).props.style,
    );
    const panelStyle = StyleSheet.flatten(screen.getByTestId('map-step-panel').props.style);

    expect(rootStyle.flex).toBe(1);
    expect(mapStyle.flex).toBe(1);
    expect(pinLayerStyle.alignItems).toBe('center');
    expect(pinLayerStyle.justifyContent).toBe('center');
    expect(panelStyle.position).toBeUndefined();
    expect(panelStyle.paddingTop).toBe(18);
    expect(panelStyle.paddingHorizontal).toBe(20);
    expect(panelStyle.borderTopLeftRadius).toBe(26);
    expect(panelStyle.borderTopRightRadius).toBe(26);
  });

  it('confirms the initial Almaty center exactly once after ready', async () => {
    const { onConfirm } = await renderStep();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });

    const button = screen.getByTestId('map-step-next');
    expect(button.props.accessibilityState).toEqual({ disabled: false });

    await fireEvent.press(button);
    await fireEvent.press(button);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith({ lng: ALMATY_CENTER[0], lat: ALMATY_CENTER[1] });
  });

  it('confirms the latest center reported by the map', async () => {
    const { onConfirm } = await renderStep();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChange?.(makeViewState([76.95, 43.25]));
    });

    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith({ lng: 76.95, lat: 43.25 });
    expect(screen.getByTestId('map-step-pin', { includeHiddenElements: true })).toBeTruthy();
  });

  it('ignores non-finite centers reported by the map', async () => {
    const { onConfirm } = await renderStep();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChange?.(makeViewState([Number.NaN, 43.25]));
    });

    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(onConfirm).toHaveBeenCalledWith({ lng: ALMATY_CENTER[0], lat: ALMATY_CENTER[1] });
  });

  it('starts from a saved location and confirms it without map movement', async () => {
    const location = { lng: 76.93, lat: 43.24 };
    const { onConfirm } = await renderStep({ location });

    expect(mockMapCanvasPropsRef.current?.initialCenter).toEqual([location.lng, location.lat]);

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });

    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(onConfirm).toHaveBeenCalledWith(location);
  });

  it('does not confirm before ready or after a map error', async () => {
    const { onConfirm } = await renderStep();

    await fireEvent.press(screen.getByTestId('map-step-next'));
    expect(onConfirm).not.toHaveBeenCalled();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await act(() => {
      mockMapCanvasPropsRef.current?.onError?.();
    });

    const button = screen.getByTestId('map-step-next');
    expect(button.props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.press(button);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('falls back to the cat pin when no species is selected', async () => {
    await renderStep({ species: null });

    expect(pinSource('cat')).toBe(PIN_IMAGES['pin-lost-cat']);
    expect(screen.queryByTestId('map-step-pin-dog', { includeHiddenElements: true })).toBeNull();
  });

  it('renders the found copy and purple found pin', async () => {
    await renderStep({
      kind: 'found',
      title: 'Где вы его видели?',
      subtitle: 'Подвиньте карту и поставьте точку там, где вы видели животное в последний раз.',
      species: 'cat',
    });

    expect(screen.getByText('Где вы его видели?')).toBeTruthy();
    expect(
      screen.getByText(
        'Подвиньте карту и поставьте точку там, где вы видели животное в последний раз.',
      ),
    ).toBeTruthy();
    expect(pinSource('cat')).toBe(PIN_IMAGES['pin-found-cat']);
  });
});

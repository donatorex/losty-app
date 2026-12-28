import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { mockMapLibreCalls, resetMockMapLibreCalls } from '@/test/maplibre-mock';
import { palette } from '@/theme/tokens';

import { UserLocationDot } from './user-location-dot';

beforeEach(() => {
  resetMockMapLibreCalls();
});

describe('UserLocationDot', () => {
  it('renders nothing without a position', async () => {
    await render(<UserLocationDot position={null} />);

    expect(screen.queryByTestId('maplibre-source-my-location')).toBeNull();
    expect(mockMapLibreCalls).toHaveLength(0);
  });

  it('renders the halo, white ring and blue core layers above the map', async () => {
    await render(<UserLocationDot position={{ lng: 76.95, lat: 43.25, accuracy: 12 }} />);

    expect(screen.getByTestId('maplibre-source-my-location')).toBeTruthy();
    expect(screen.getByTestId('maplibre-layer-my-location-halo')).toBeTruthy();
    expect(screen.getByTestId('maplibre-layer-my-location-ring')).toBeTruthy();
    expect(screen.getByTestId('maplibre-layer-my-location-dot')).toBeTruthy();

    const source = mockMapLibreCalls.find((call) => call.type === 'source');
    expect(source?.props).toMatchObject({
      id: 'my-location',
      data: {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [76.95, 43.25] },
      },
    });

    const halo = mockMapLibreCalls.find(
      (call) => call.type === 'layer' && call.props.id === 'my-location-halo',
    );
    expect(halo?.props.paint).toEqual({
      'circle-radius': 18,
      'circle-color': palette.map.location,
      'circle-opacity': 0.18,
    });

    const ring = mockMapLibreCalls.find(
      (call) => call.type === 'layer' && call.props.id === 'my-location-ring',
    );
    expect(ring?.props.paint).toEqual({
      'circle-radius': 10,
      'circle-color': palette.paper['0'],
    });

    const core = mockMapLibreCalls.find(
      (call) => call.type === 'layer' && call.props.id === 'my-location-dot',
    );
    expect(core?.props.paint).toEqual({
      'circle-radius': 7,
      'circle-color': palette.map.location,
    });
  });

  it('moves the point when the position updates', async () => {
    const { rerender } = await render(
      <UserLocationDot position={{ lng: 76.95, lat: 43.25, accuracy: 12 }} />,
    );

    await rerender(<UserLocationDot position={{ lng: 77.01, lat: 43.3, accuracy: 6 }} />);

    const sourceCalls = mockMapLibreCalls.filter((call) => call.type === 'source');
    expect(sourceCalls[sourceCalls.length - 1]?.props).toMatchObject({
      data: { geometry: { type: 'Point', coordinates: [77.01, 43.3] } },
    });
  });
});

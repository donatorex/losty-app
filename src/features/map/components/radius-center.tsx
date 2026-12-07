import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type { Feature, Point } from 'geojson';
import { useMemo } from 'react';

import { palette } from '@/theme/tokens';

type Props = {
  point: [number, number];
};

export function RadiusCenter({ point }: Props) {
  const data = useMemo<Feature<Point>>(
    () => ({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: point },
    }),
    [point],
  );

  return (
    <GeoJSONSource id="radius-center" data={data}>
      <Layer
        id="radius-center-halo"
        type="circle"
        source="radius-center"
        paint={{
          'circle-radius': 29,
          'circle-color': 'rgba(246,108,70,.14)',
          'circle-stroke-width': 1,
          'circle-stroke-color': 'rgba(246,108,70,.28)',
        }}
      />
      <Layer
        id="radius-center-dot"
        type="circle"
        source="radius-center"
        paint={{
          'circle-radius': 6,
          'circle-color': palette.brand['500'],
          'circle-stroke-width': 2,
          'circle-stroke-color': palette.paper['0'],
        }}
      />
    </GeoJSONSource>
  );
}

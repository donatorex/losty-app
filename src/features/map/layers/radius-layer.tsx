import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import { palette } from '@/theme/tokens';

import { circlePolygon } from '../radius';

type Props = {
  center: [number, number];
  radiusM: number;
};

export function RadiusLayer({ center, radiusM }: Props) {
  const data = useMemo(() => circlePolygon(center, radiusM), [center, radiusM]);

  return (
    <GeoJSONSource id="radius" data={data}>
      <Layer
        id="radius-fill"
        type="fill"
        source="radius"
        paint={{
          'fill-color': palette.brand['500'],
          'fill-opacity': 0.08,
        }}
      />
      <Layer
        id="radius-line"
        type="line"
        source="radius"
        paint={{
          'line-color': palette.brand['500'],
          'line-width': 2.5,
          'line-dasharray': [2, 2],
        }}
      />
    </GeoJSONSource>
  );
}

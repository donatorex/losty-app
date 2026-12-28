import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type { Feature, Point } from 'geojson';
import { useMemo } from 'react';

import { palette } from '@/theme/tokens';

import type { MyLocationPosition } from '../my-location';

type UserLocationDotProps = {
  position: MyLocationPosition | null;
};

export function UserLocationDot({ position }: UserLocationDotProps) {
  const data = useMemo<Feature<Point> | null>(() => {
    if (!position) return null;
    return {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [position.lng, position.lat] },
    };
  }, [position]);

  if (!data) return null;

  return (
    <GeoJSONSource id="my-location" data={data}>
      <Layer
        id="my-location-halo"
        type="circle"
        source="my-location"
        paint={{
          'circle-radius': 18,
          'circle-color': palette.map.location,
          'circle-opacity': 0.18,
        }}
      />
      <Layer
        id="my-location-ring"
        type="circle"
        source="my-location"
        paint={{
          'circle-radius': 10,
          'circle-color': palette.paper['0'],
        }}
      />
      <Layer
        id="my-location-dot"
        type="circle"
        source="my-location"
        paint={{
          'circle-radius': 7,
          'circle-color': palette.map.location,
        }}
      />
    </GeoJSONSource>
  );
}

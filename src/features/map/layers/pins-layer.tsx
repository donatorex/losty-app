import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type {
  CameraRef,
  FilterSpecification,
  GeoJSONSourceRef,
  PressEventWithFeatures,
} from '@maplibre/maplibre-react-native';
import type { FeatureCollection, Point } from 'geojson';
import { memo, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import type { NativeSyntheticEvent } from 'react-native';

import type { PinProperties } from '@/features/posts/to-features';
import { motion, palette } from '@/theme/tokens';

const CLUSTER_RADIUS = 50;
const CLUSTER_MAX_ZOOM = 14;
const CLUSTER_MIN_POINTS = 2;
const CLUSTER_RADIUS_STEP = [
  'step',
  ['get', 'point_count'],
  13,
  10,
  16,
  50,
  20,
] as unknown as number;

const CLUSTER_FILTER: FilterSpecification = ['has', 'point_count'];
const PIN_FILTER: FilterSpecification = ['!', ['has', 'point_count']];
const ACTIVE_FILTER: FilterSpecification = [
  'all',
  ['!', ['has', 'point_count']],
  ['any', ['==', ['get', 'selected'], true], ['==', ['get', 'highlighted'], true]],
];
const ICON_SIZE = 44 / 132;
const ACTIVE_ICON_SIZE = ICON_SIZE * 1.15;

type Props = {
  data: FeatureCollection<Point, PinProperties>;
  dimmedData?: FeatureCollection<Point, PinProperties> | null;
  cameraRef: RefObject<CameraRef | null>;
  onPinPress: (id: string) => void;
};

export const PinsLayer = memo(function PinsLayer({
  data,
  dimmedData,
  cameraRef,
  onPinPress,
}: Props) {
  const sourceRef = useRef<GeoJSONSourceRef>(null);

  const handlePress = useCallback(
    async (event: NativeSyntheticEvent<PressEventWithFeatures>) => {
      event.stopPropagation();

      const feature = event.nativeEvent.features[0];
      if (!feature) return;

      const properties = feature.properties as {
        cluster?: boolean;
        cluster_id?: number;
        id?: string;
      } | null;

      if (properties?.cluster && typeof properties.cluster_id === 'number') {
        try {
          const zoom = await sourceRef.current?.getClusterExpansionZoom(properties.cluster_id);
          if (typeof zoom === 'number' && feature.geometry.type === 'Point') {
            const [lng, lat] = feature.geometry.coordinates;
            cameraRef.current?.easeTo({ center: [lng, lat], zoom, duration: motion.sheet });
          }
        } catch {
          // Cluster expansion is best-effort; ignore transient native errors.
        }
        return;
      }

      if (typeof properties?.id === 'string') {
        onPinPress(properties.id);
      }
    },
    [cameraRef, onPinPress],
  );

  return (
    <>
      {dimmedData && dimmedData.features.length > 0 ? (
        <GeoJSONSource id="posts-pins-dimmed" data={dimmedData}>
          <Layer
            id="posts-pins-dimmed"
            type="symbol"
            source="posts-pins-dimmed"
            layout={{
              'icon-image': ['concat', 'pin-', ['get', 'kind'], '-', ['get', 'species']],
              'icon-size': ICON_SIZE,
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
              'icon-anchor': 'center',
            }}
            paint={{
              'icon-opacity': 0.32,
            }}
          />
        </GeoJSONSource>
      ) : null}

      <GeoJSONSource
        id="posts-pins"
        ref={sourceRef}
        data={data}
        cluster
        clusterRadius={CLUSTER_RADIUS}
        clusterMaxZoom={CLUSTER_MAX_ZOOM}
        clusterMinPoints={CLUSTER_MIN_POINTS}
        onPress={handlePress}
      >
        <Layer
          id="posts-clusters"
          type="circle"
          source="posts-pins"
          filter={CLUSTER_FILTER}
          paint={{
            'circle-color': palette.ink['600'],
            'circle-opacity': 0.9,
            'circle-radius': CLUSTER_RADIUS_STEP,
            'circle-stroke-width': 2,
            'circle-stroke-color': palette.paper['0'],
          }}
        />

        <Layer
          id="posts-cluster-count"
          type="symbol"
          source="posts-pins"
          filter={CLUSTER_FILTER}
          layout={{
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['Roboto Regular', 'Noto Sans Regular'],
            'text-size': 11,
            'text-allow-overlap': true,
            'text-ignore-placement': true,
          }}
          paint={{
            'text-color': palette.paper['0'],
          }}
        />

        <Layer
          id="posts-selected-shadow"
          type="circle"
          source="posts-pins"
          filter={ACTIVE_FILTER}
          paint={{
            'circle-color': palette.ink['900'],
            'circle-opacity': 0.18,
            'circle-blur': 0.8,
            'circle-radius': 22,
            'circle-translate': [0, 3],
          }}
        />

        <Layer
          id="posts-pins"
          type="symbol"
          source="posts-pins"
          filter={PIN_FILTER}
          layout={{
            'icon-image': ['concat', 'pin-', ['get', 'kind'], '-', ['get', 'species']],
            'icon-size': [
              'case',
              ['any', ['==', ['get', 'selected'], true], ['==', ['get', 'highlighted'], true]],
              ACTIVE_ICON_SIZE,
              ICON_SIZE,
            ],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'icon-anchor': 'center',
            'symbol-sort-key': [
              'case',
              ['any', ['==', ['get', 'selected'], true], ['==', ['get', 'highlighted'], true]],
              1,
              0,
            ],
          }}
        />
      </GeoJSONSource>
    </>
  );
});

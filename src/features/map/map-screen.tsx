import { Images } from '@maplibre/maplibre-react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import type { PostSummary } from '@/features/posts/sample-posts';
import { postsToFeatureCollection } from '@/features/posts/to-features';
import { PinsLayer } from './layers/pins-layer';
import { MapCanvas } from './map-canvas';
import { PIN_IMAGES } from './pin-assets';

const EMPTY_POSTS: PostSummary[] = [];

export function MapScreen() {
  const cameraRef = useRef<CameraRef>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const posts = __DEV__ ? SAMPLE_POSTS : EMPTY_POSTS;
  const data = useMemo(() => postsToFeatureCollection(posts, selectedId), [posts, selectedId]);

  const select = useCallback((id: string) => {
    setSelectedId((current) => (current === id ? null : id));
  }, []);

  const clear = useCallback(() => {
    setSelectedId(null);
  }, []);

  return (
    <MapCanvas cameraRef={cameraRef} onPress={clear}>
      <Images images={PIN_IMAGES} />
      <PinsLayer data={data} cameraRef={cameraRef} onPinPress={select} />
    </MapCanvas>
  );
}

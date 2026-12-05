import { Images } from '@maplibre/maplibre-react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { MiniCard } from '@/features/posts/components/mini-card';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import type { PostSummary } from '@/features/posts/sample-posts';
import { postsToFeatureCollection } from '@/features/posts/to-features';
import { useMapUiStore } from '@/stores/map-ui';
import { PinsLayer } from './layers/pins-layer';
import { MapCanvas } from './map-canvas';
import { PIN_IMAGES } from './pin-assets';

const EMPTY_POSTS: PostSummary[] = [];

export function MapScreen() {
  const cameraRef = useRef<CameraRef>(null);
  const selectedId = useMapUiStore((state) => state.selectedId);
  const exitingId = useMapUiStore((state) => state.exitingId);
  const selectPost = useMapUiStore((state) => state.select);
  const clear = useMapUiStore((state) => state.clear);
  const finishExit = useMapUiStore((state) => state.finishExit);

  const posts = __DEV__ ? SAMPLE_POSTS : EMPTY_POSTS;
  const data = useMemo(() => postsToFeatureCollection(posts, selectedId), [posts, selectedId]);
  const selectedPost = useMemo(
    () => posts.find((post) => post.id === selectedId) ?? null,
    [posts, selectedId],
  );
  const exitingPost = useMemo(
    () => posts.find((post) => post.id === exitingId) ?? null,
    [posts, exitingId],
  );
  const displayedPost = selectedPost ?? exitingPost;
  const open = selectedId !== null;

  const select = useCallback(
    (id: string) => {
      if (useMapUiStore.getState().selectedId === id) {
        clear();
        return;
      }

      if (!posts.some((post) => post.id === id)) return;

      selectPost(id);
    },
    [clear, posts, selectPost],
  );

  const hideCard = useCallback(
    (postId: string) => {
      finishExit(postId);
    },
    [finishExit],
  );

  const openSelected = useCallback(() => undefined, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        clear();
      };
    }, [clear]),
  );

  return (
    <View style={styles.root}>
      <MapCanvas cameraRef={cameraRef} onPress={clear}>
        <Images images={PIN_IMAGES} />
        <PinsLayer data={data} cameraRef={cameraRef} onPinPress={select} />
      </MapCanvas>

      {displayedPost ? (
        <View pointerEvents={open ? 'box-none' : 'none'} style={styles.cardLayer}>
          <MiniCard
            open={open}
            post={displayedPost}
            onDismiss={clear}
            onHidden={hideCard}
            onOpen={openSelected}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  cardLayer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 8,
  },
});

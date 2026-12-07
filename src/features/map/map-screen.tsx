import { Images } from '@maplibre/maplibre-react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MiniCard } from '@/features/posts/components/mini-card';
import { countActiveFilterGroups, filterPosts } from '@/features/posts/filters';
import type { PostFilters } from '@/features/posts/filters';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import type { PostSummary } from '@/features/posts/sample-posts';
import { postsToFeatureCollection } from '@/features/posts/to-features';
import { useMapFiltersStore } from '@/stores/map-filters';
import { useMapUiStore } from '@/stores/map-ui';
import { EmptyFiltersBanner } from './components/empty-filters-banner';
import { FilterBar } from './components/filter-bar';
import { FilterSheet } from './components/filter-sheet';
import { PinsLayer } from './layers/pins-layer';
import { MapCanvas } from './map-canvas';
import { PIN_IMAGES } from './pin-assets';

const EMPTY_POSTS: PostSummary[] = [];
const MemoMapCanvas = memo(MapCanvas);

export function MapScreen() {
  const cameraRef = useRef<CameraRef>(null);
  const selectedId = useMapUiStore((state) => state.selectedId);
  const exitingId = useMapUiStore((state) => state.exitingId);
  const selectPost = useMapUiStore((state) => state.select);
  const clear = useMapUiStore((state) => state.clear);
  const finishExit = useMapUiStore((state) => state.finishExit);

  const filters = useMapFiltersStore((state) => state.filters);
  const setKind = useMapFiltersStore((state) => state.setKind);
  const patch = useMapFiltersStore((state) => state.patch);
  const clearGroup = useMapFiltersStore((state) => state.clearGroup);
  const resetSecondary = useMapFiltersStore((state) => state.resetSecondary);

  const [sheetVisible, setSheetVisible] = useState(false);

  const posts = __DEV__ ? SAMPLE_POSTS : EMPTY_POSTS;
  const filteredPosts = useMemo(() => filterPosts(posts, filters), [filters, posts]);
  const activeGroupCount = useMemo(() => countActiveFilterGroups(filters), [filters]);
  const data = useMemo(
    () => postsToFeatureCollection(filteredPosts, selectedId),
    [filteredPosts, selectedId],
  );

  const selectedPost = useMemo(
    () => filteredPosts.find((post) => post.id === selectedId) ?? null,
    [filteredPosts, selectedId],
  );
  const exitingPost = useMemo(
    () => filteredPosts.find((post) => post.id === exitingId) ?? null,
    [exitingId, filteredPosts],
  );
  const displayedPost = selectedPost ?? exitingPost;
  const open = selectedId !== null;

  useEffect(() => {
    if (selectedId !== null && !filteredPosts.some((post) => post.id === selectedId)) {
      useMapUiStore.getState().clear();
    }
  }, [filteredPosts, selectedId]);

  useEffect(() => {
    if (exitingId !== null && !filteredPosts.some((post) => post.id === exitingId)) {
      useMapUiStore.getState().finishExit(exitingId);
    }
  }, [exitingId, filteredPosts]);

  const select = useCallback(
    (id: string) => {
      if (useMapUiStore.getState().selectedId === id) {
        clear();
        return;
      }

      if (!filteredPosts.some((post) => post.id === id)) return;

      selectPost(id);
    },
    [clear, filteredPosts, selectPost],
  );

  const hideCard = useCallback(
    (postId: string) => {
      finishExit(postId);
    },
    [finishExit],
  );

  const openSelected = useCallback(() => undefined, []);

  const openSheet = useCallback(() => setSheetVisible(true), []);
  const closeSheet = useCallback(() => setSheetVisible(false), []);
  const applyFilters = useCallback(
    (next: PostFilters) => {
      patch(next);
      setSheetVisible(false);
    },
    [patch],
  );
  const resetFilters = useCallback(
    (next: PostFilters) => {
      patch(next);
    },
    [patch],
  );

  const resetEmpty = useCallback(() => {
    if (activeGroupCount === 0 && filters.kind !== 'all') {
      setKind('all');
    }
    resetSecondary();
  }, [activeGroupCount, filters.kind, resetSecondary, setKind]);

  const mapContent = useMemo(
    () => (
      <>
        <Images images={PIN_IMAGES} />
        <PinsLayer data={data} cameraRef={cameraRef} onPinPress={select} />
      </>
    ),
    [data, select],
  );

  useFocusEffect(
    useCallback(() => {
      return () => {
        clear();
      };
    }, [clear]),
  );

  return (
    <View style={styles.root}>
      <MemoMapCanvas cameraRef={cameraRef} onPress={clear}>
        {mapContent}
      </MemoMapCanvas>

      <FilterBar
        activeGroupCount={activeGroupCount}
        filters={filters}
        kind={filters.kind}
        onClearGroup={clearGroup}
        onKindChange={setKind}
        onOpenSheet={openSheet}
      />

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

      {filteredPosts.length === 0 && posts.length > 0 ? (
        <EmptyFiltersBanner onReset={resetEmpty} />
      ) : null}

      <FilterSheet
        filters={filters}
        onApply={applyFilters}
        onClose={closeSheet}
        onReset={resetFilters}
        posts={posts}
        visible={sheetVisible}
      />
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

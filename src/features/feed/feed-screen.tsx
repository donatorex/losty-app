import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ListRenderItemInfo, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '@/features/feed/components/feed-card';
import { FeedEmpty } from '@/features/feed/components/feed-empty';
import { FeedHeader } from '@/features/feed/components/feed-header';
import { FeedSearch } from '@/features/feed/components/feed-search';
import { FeedTile } from '@/features/feed/components/feed-tile';
import { FEED_POSTS } from '@/features/feed/feed-data';
import { filterByQuery, normalizeQuery } from '@/features/feed/feed-search';
import { sortFeed } from '@/features/feed/feed-sort';
import { FilterButton } from '@/features/posts/components/filter-button';
import { FilterSheet } from '@/features/posts/components/filter-sheet';
import { useVisiblePosts } from '@/features/posts/use-visible-posts';
import { PostRemovalToast } from '@/features/profile/components/post-removal-toast';
import { countActiveFilterGroups, filterPosts } from '@/features/posts/filters';
import type { PostFilters } from '@/features/posts/filters';
import type { PostSummary } from '@/features/posts/sample-posts';
import { useFeedUiStore } from '@/stores/feed-ui';
import { usePostFiltersStore } from '@/stores/post-filters';
import { colors, palette, shadows, spacing } from '@/theme/tokens';

const SEARCH_DEBOUNCE_MS = 220;
const GRID_COLUMNS = 3;
const GRID_GAP = 2;

function Separator() {
  return <View style={styles.separator} />;
}

function GridSeparator() {
  return <View style={styles.gridSeparator} />;
}

type FeedScreenProps = {
  posts?: PostSummary[];
  bottomInset?: number;
};

export function FeedScreen({ posts = FEED_POSTS, bottomInset = 0 }: FeedScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const tileWidth = Math.floor((windowWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const sourcePosts = useVisiblePosts(posts);

  const filters = usePostFiltersStore((state) => state.filters);
  const setKind = usePostFiltersStore((state) => state.setKind);
  const patch = usePostFiltersStore((state) => state.patch);
  const clearGroup = usePostFiltersStore((state) => state.clearGroup);
  const resetSecondary = usePostFiltersStore((state) => state.resetSecondary);

  const query = useFeedUiStore((state) => state.query);
  const sort = useFeedUiStore((state) => state.sort);
  const view = useFeedUiStore((state) => state.view);
  const setQuery = useFeedUiStore((state) => state.setQuery);
  const setSort = useFeedUiStore((state) => state.setSort);
  const setView = useFeedUiStore((state) => state.setView);

  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), query ? SEARCH_DEBOUNCE_MS : 0);

    return () => clearTimeout(timer);
  }, [query]);

  const queryFiltered = useMemo(
    () => filterByQuery(sourcePosts, debouncedQuery),
    [debouncedQuery, sourcePosts],
  );
  const visiblePosts = useMemo(
    () => sortFeed(filterPosts(queryFiltered, filters), sort),
    [filters, queryFiltered, sort],
  );
  const activeGroupCount = useMemo(() => countActiveFilterGroups(filters), [filters]);
  const filtered =
    sourcePosts.length > 0 &&
    (normalizeQuery(debouncedQuery).length > 0 || filters.kind !== 'all' || activeGroupCount > 0);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = event.nativeEvent.contentOffset.y > 2;
    setScrolled((previous) => (previous === next ? previous : next));
  }, []);

  const openPost = useCallback((id: string) => {
    router.push({ pathname: '/post/[id]', params: { id } });
  }, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<PostSummary>) => (
      <View style={styles.cardWrap}>
        <FeedCard onPress={() => openPost(item.id)} post={item} />
      </View>
    ),
    [openPost],
  );

  const renderTile = useCallback(
    ({ item }: ListRenderItemInfo<PostSummary>) => (
      <FeedTile onPress={() => openPost(item.id)} post={item} width={tileWidth} />
    ),
    [openPost, tileWidth],
  );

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

  const resetAll = useCallback(() => {
    setQuery('');
    setKind('all');
    resetSecondary();
  }, [resetSecondary, setKind, setQuery]);

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.top,
          { paddingTop: insets.top + spacing.sm },
          scrolled && styles.topScrolled,
        ]}
      >
        <View style={styles.searchRow}>
          <FeedSearch onChangeText={setQuery} onClear={() => setQuery('')} value={query} />
          <FilterButton activeGroupCount={activeGroupCount} onPress={openSheet} />
        </View>
      </View>

      <FlatList
        key={view}
        columnWrapperStyle={view === 'grid' ? styles.gridRow : undefined}
        contentContainerStyle={[
          styles.listContent,
          view === 'grid' && styles.gridContent,
          { paddingBottom: bottomInset + spacing.lg },
        ]}
        data={visiblePosts}
        ItemSeparatorComponent={view === 'grid' ? GridSeparator : Separator}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={(post) => post.id}
        ListEmptyComponent={<FeedEmpty filtered={filtered} onReset={resetAll} />}
        ListHeaderComponent={
          <FeedHeader
            count={visiblePosts.length}
            filters={filters}
            onClearGroup={clearGroup}
            onKindChange={setKind}
            onOpenSheet={openSheet}
            onSortChange={setSort}
            onViewChange={setView}
            sort={sort}
            view={view}
          />
        }
        numColumns={view === 'grid' ? GRID_COLUMNS : 1}
        onScroll={handleScroll}
        renderItem={view === 'grid' ? renderTile : renderItem}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />

      <FilterSheet
        filters={filters}
        onApply={applyFilters}
        onClose={closeSheet}
        onReset={resetFilters}
        posts={queryFiltered}
        visible={sheetVisible}
      />

      <PostRemovalToast />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  top: {
    zIndex: 1,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  topScrolled: {
    borderBottomColor: palette.paper.line,
    ...shadows['1'],
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  list: {
    flex: 1,
  },
  listContent: {},
  cardWrap: {
    paddingHorizontal: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  gridContent: {
    paddingTop: GRID_GAP,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  gridSeparator: {
    height: GRID_GAP,
  },
});

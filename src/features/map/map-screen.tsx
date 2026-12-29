import { Images } from '@maplibre/maplibre-react-native';
import type { CameraRef, MapRef, PressEvent, ViewState } from '@maplibre/maplibre-react-native';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { MiniCard } from '@/features/posts/components/mini-card';
import { countActiveFilterGroups, DEFAULT_FILTERS, filterPosts } from '@/features/posts/filters';
import type { PostFilters } from '@/features/posts/filters';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import type { PostSummary } from '@/features/posts/sample-posts';
import type { Species } from '@/features/posts/reference';
import { postsToFeatureCollection } from '@/features/posts/to-features';
import { useVisiblePosts } from '@/features/posts/use-visible-posts';
import { PostRemovalToast } from '@/features/profile/components/post-removal-toast';
import { useCreateMenuStore } from '@/stores/create-menu';
import { useMapSettingsStore } from '@/stores/map-settings';
import { usePostFiltersStore } from '@/stores/post-filters';
import { useMapRadiusStore } from '@/stores/map-radius';
import { useMapUiStore } from '@/stores/map-ui';
import { easeSheet } from '@/theme/easing';
import { motion } from '@/theme/tokens';
import { RadiusCenter } from './components/radius-center';
import { RadiusCounter } from './components/radius-counter';
import { RadiusHint } from './components/radius-hint';
import { RadiusSlider } from './components/radius-slider';
import { EmptyFiltersBanner } from './components/empty-filters-banner';
import { FilterBar } from './components/filter-bar';
import { MapCompass } from './components/map-compass';
import { MyLocationButton } from './components/my-location-button';
import { FilterSheet } from '@/features/posts/components/filter-sheet';
import { UserLocationDot } from './layers/user-location-dot';
import { PinsLayer } from './layers/pins-layer';
import { RadiusLayer } from './layers/radius-layer';
import { MapCanvas } from './map-canvas';
import {
  COMPASS_BUTTON_SIZE,
  COMPASS_EDGE,
  COMPASS_GAP,
  compassNeedleRotation,
  defaultBearingFor,
  isAtDefaultBearing,
  normalizeBearing,
} from './compass';
import {
  LOCATION_BUTTON_BOTTOM,
  LOCATION_BUTTON_EDGE,
  LOCATION_BUTTON_SIZE,
  LOCATION_ZOOM,
  getLocationButtonLift,
} from './my-location';
import type { MyLocationPosition } from './my-location';
import { PIN_IMAGES } from './pin-assets';
import { counterPoint, filterPostsByRadius, radiusBounds } from './radius';
import { useMyLocation } from './use-my-location';

const EMPTY_POSTS: PostSummary[] = [];
const MemoMapCanvas = memo(MapCanvas);
const COMPASS_BOTTOM = LOCATION_BUTTON_BOTTOM + LOCATION_BUTTON_SIZE + COMPASS_GAP;
const COMPASS_TRANSITION_FALLBACK_MS = motion.base + 80;

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraRef>(null);
  const mapRef = useRef<MapRef>(null);
  const keepSelectionOnBlur = useRef(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFocused = useIsFocused();
  const orientation = useMapSettingsStore((state) => state.orientation);
  const defaultBearing = defaultBearingFor(orientation);
  const [initialBearing] = useState(defaultBearing);
  const defaultBearingRef = useRef(defaultBearing);
  const appliedDefaultBearingRef = useRef(defaultBearing);
  const currentBearingRef = useRef(defaultBearing);
  const compassResetRef = useRef(false);
  const compassProgrammaticRef = useRef(false);
  const compassResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const compassVisibleRef = useRef(false);
  const [compassVisible, setCompassVisible] = useState(false);
  const selectedId = useMapUiStore((state) => state.selectedId);
  const exitingId = useMapUiStore((state) => state.exitingId);
  const focusPostId = useMapUiStore((state) => state.focusPostId);
  const selectPost = useMapUiStore((state) => state.select);
  const clear = useMapUiStore((state) => state.clear);
  const finishExit = useMapUiStore((state) => state.finishExit);
  const consumeFocus = useMapUiStore((state) => state.consumeFocus);

  const filters = usePostFiltersStore((state) => state.filters);
  const setKind = usePostFiltersStore((state) => state.setKind);
  const patch = usePostFiltersStore((state) => state.patch);
  const clearGroup = usePostFiltersStore((state) => state.clearGroup);
  const resetSecondary = usePostFiltersStore((state) => state.resetSecondary);

  const radiusActive = useMapRadiusStore((state) => state.active);
  const radiusAnchor = useMapRadiusStore((state) => state.anchor);
  const radiusM = useMapRadiusStore((state) => state.radiusM);
  const openFromMap = useMapRadiusStore((state) => state.openFromMap);
  const openFromPost = useMapRadiusStore((state) => state.openFromPost);
  const setRadius = useMapRadiusStore((state) => state.setRadius);
  const closeRadius = useMapRadiusStore((state) => state.close);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [cardHeight, setCardHeight] = useState(0);
  const pendingFocusRef = useRef<string | null>(null);
  const reducedMotion = useReducedMotion();
  const cardLift = useSharedValue(0);
  const compassSpin = useSharedValue(compassNeedleRotation(defaultBearing));

  useEffect(() => {
    defaultBearingRef.current = defaultBearing;
  }, [defaultBearing]);

  const setCompassVisibility = useCallback((visible: boolean) => {
    if (compassVisibleRef.current === visible) return;
    compassVisibleRef.current = visible;
    setCompassVisible(visible);
  }, []);

  const finishCompassTransition = useCallback(
    (targetBearing: number) => {
      if (compassResetTimerRef.current) {
        clearTimeout(compassResetTimerRef.current);
        compassResetTimerRef.current = null;
      }
      compassResetRef.current = false;
      compassProgrammaticRef.current = false;
      currentBearingRef.current = targetBearing;
      compassSpin.set(compassNeedleRotation(targetBearing));
      setCompassVisibility(false);
    },
    [compassSpin, setCompassVisibility],
  );

  const animateCameraToBearing = useCallback(
    (bearing: number): boolean => {
      const camera = cameraRef.current;
      if (!camera) return false;
      try {
        void camera
          .setStop({
            bearing,
            duration: reducedMotion ? 0 : motion.base,
            easing: 'ease',
          })
          .catch(() => undefined);
        return true;
      } catch {
        return false;
      }
    },
    [reducedMotion],
  );

  const handleViewStateChange = useCallback(
    (state: ViewState) => {
      if (!Number.isFinite(state.bearing)) return;
      const bearing = normalizeBearing(state.bearing);
      currentBearingRef.current = bearing;
      compassSpin.set(compassNeedleRotation(bearing));
      if (compassResetRef.current || compassProgrammaticRef.current) {
        const target = defaultBearingRef.current;
        if (isAtDefaultBearing(bearing, target)) {
          finishCompassTransition(target);
        }
        return;
      }
      setCompassVisibility(!isAtDefaultBearing(bearing, defaultBearingRef.current));
    },
    [compassSpin, finishCompassTransition, setCompassVisibility],
  );

  const resetCompass = useCallback(() => {
    if (!mapReady || compassResetRef.current || compassProgrammaticRef.current) return;
    const target = defaultBearingRef.current;
    if (isAtDefaultBearing(currentBearingRef.current, target)) {
      setCompassVisibility(false);
      return;
    }
    compassResetRef.current = true;
    if (!animateCameraToBearing(target) || reducedMotion) {
      finishCompassTransition(target);
      return;
    }
    compassResetTimerRef.current = setTimeout(() => {
      compassResetTimerRef.current = null;
      finishCompassTransition(target);
    }, COMPASS_TRANSITION_FALLBACK_MS);
  }, [
    animateCameraToBearing,
    finishCompassTransition,
    mapReady,
    reducedMotion,
    setCompassVisibility,
  ]);

  const handleUserInteractionStart = useCallback(() => {
    if (!compassResetRef.current && !compassProgrammaticRef.current) return;
    if (compassResetTimerRef.current) {
      clearTimeout(compassResetTimerRef.current);
      compassResetTimerRef.current = null;
    }
    compassResetRef.current = false;
    compassProgrammaticRef.current = false;
  }, []);

  useEffect(() => {
    if (!mapReady) return;
    if (appliedDefaultBearingRef.current === defaultBearing) return;
    if (compassResetTimerRef.current) {
      clearTimeout(compassResetTimerRef.current);
      compassResetTimerRef.current = null;
    }
    compassResetRef.current = false;
    compassProgrammaticRef.current = true;
    appliedDefaultBearingRef.current = defaultBearing;
    currentBearingRef.current = defaultBearing;
    compassSpin.set(compassNeedleRotation(defaultBearing));
    setCompassVisibility(false);
    if (!animateCameraToBearing(defaultBearing) || reducedMotion) {
      finishCompassTransition(defaultBearing);
      return;
    }
    compassResetTimerRef.current = setTimeout(() => {
      compassResetTimerRef.current = null;
      finishCompassTransition(defaultBearing);
    }, COMPASS_TRANSITION_FALLBACK_MS);
  }, [
    animateCameraToBearing,
    compassSpin,
    defaultBearing,
    finishCompassTransition,
    mapReady,
    reducedMotion,
    setCompassVisibility,
  ]);

  useEffect(() => {
    return () => {
      if (compassResetTimerRef.current) {
        clearTimeout(compassResetTimerRef.current);
        compassResetTimerRef.current = null;
      }
    };
  }, []);
  const handleLocationFound = useCallback(
    (location: MyLocationPosition) => {
      cameraRef.current?.easeTo({
        center: [location.lng, location.lat],
        zoom: LOCATION_ZOOM,
        duration: reducedMotion ? 0 : motion.sheet,
        easing: 'ease',
      });
    },
    [reducedMotion],
  );
  const {
    position: myLocation,
    busy: locating,
    locate,
  } = useMyLocation({ active: isFocused, ready: mapReady, onLocated: handleLocationFound });
  const locationButtonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -cardLift.get() }],
  }));
  const compassLayerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -cardLift.get() }],
  }));

  const basePosts = __DEV__ ? SAMPLE_POSTS : EMPTY_POSTS;
  const posts = useVisiblePosts(basePosts);
  const filteredPosts = useMemo(() => filterPosts(posts, filters), [filters, posts]);
  const activeGroupCount = useMemo(() => countActiveFilterGroups(filters), [filters]);
  const center = useMemo<[number, number] | null>(
    () => (radiusAnchor ? [radiusAnchor.lng, radiusAnchor.lat] : null),
    [radiusAnchor],
  );
  const insidePosts = useMemo(
    () =>
      radiusActive && center ? filterPostsByRadius(filteredPosts, center, radiusM) : filteredPosts,
    [center, filteredPosts, radiusActive, radiusM],
  );
  const outsidePosts = useMemo(() => {
    if (!radiusActive || !center) return EMPTY_POSTS;
    const insideIds = new Set(insidePosts.map((post) => post.id));
    return filteredPosts.filter((post) => !insideIds.has(post.id));
  }, [center, filteredPosts, insidePosts, radiusActive]);
  const visiblePosts = radiusActive ? insidePosts : filteredPosts;
  const anchorPostVisible =
    radiusAnchor?.source === 'post' && visiblePosts.some((post) => post.id === radiusAnchor.postId);
  const showCenter =
    radiusActive && center !== null && (radiusAnchor?.source === 'map' || !anchorPostVisible);

  const highlightedId =
    radiusActive && radiusAnchor?.source === 'post' ? radiusAnchor.postId : null;
  const data = useMemo(
    () => postsToFeatureCollection(visiblePosts, selectedId, highlightedId),
    [visiblePosts, selectedId, highlightedId],
  );
  const dimmedData = useMemo(
    () => (radiusActive ? postsToFeatureCollection(outsidePosts) : null),
    [outsidePosts, radiusActive],
  );

  const counter = useMemo(
    () => (radiusActive && center ? counterPoint(center, radiusM) : null),
    [center, radiusActive, radiusM],
  );

  const selectedPost = useMemo(
    () => visiblePosts.find((post) => post.id === selectedId) ?? null,
    [visiblePosts, selectedId],
  );
  const exitingPost = useMemo(
    () => visiblePosts.find((post) => post.id === exitingId) ?? null,
    [exitingId, visiblePosts],
  );
  const displayedPost = selectedPost ?? exitingPost;
  const open = selectedId !== null;
  const cardVisible = displayedPost !== null;

  useEffect(() => {
    const target = getLocationButtonLift({ cardVisible, cardHeight, radiusActive });
    cardLift.set(
      reducedMotion ? target : withTiming(target, { duration: motion.sheet, easing: easeSheet }),
    );
  }, [cardHeight, cardVisible, cardLift, radiusActive, reducedMotion]);

  const handleCardLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    setCardHeight((current) => (current === next ? current : next));
  }, []);

  useEffect(() => {
    if (selectedId !== null && !visiblePosts.some((post) => post.id === selectedId)) {
      useMapUiStore.getState().clear();
    }
  }, [selectedId, visiblePosts]);

  useEffect(() => {
    if (exitingId !== null && !visiblePosts.some((post) => post.id === exitingId)) {
      useMapUiStore.getState().finishExit(exitingId);
    }
  }, [exitingId, visiblePosts]);

  const applyFocus = useCallback(
    (post: PostSummary) => {
      usePostFiltersStore.setState({ filters: DEFAULT_FILTERS });
      useMapRadiusStore.getState().close();
      selectPost(post.id);
      cameraRef.current?.easeTo({
        center: [post.lng, post.lat],
        zoom: 15,
        duration: motion.sheet,
        easing: 'ease',
      });
    },
    [selectPost],
  );

  useEffect(() => {
    if (!isFocused || !focusPostId) return;
    const post = posts.find((item) => item.id === focusPostId);
    consumeFocus();
    if (!post) return;
    if (mapReady) {
      applyFocus(post);
      return;
    }
    pendingFocusRef.current = post.id;
  }, [applyFocus, consumeFocus, focusPostId, isFocused, mapReady, posts]);

  useEffect(() => {
    if (!isFocused || !mapReady) return;
    const pendingId = pendingFocusRef.current;
    if (!pendingId) return;
    pendingFocusRef.current = null;
    const post = posts.find((item) => item.id === pendingId);
    if (post) applyFocus(post);
  }, [applyFocus, isFocused, mapReady, posts]);

  const handleMapReady = useCallback(() => setMapReady(true), []);
  const handleMapError = useCallback(() => {
    if (compassResetTimerRef.current) {
      clearTimeout(compassResetTimerRef.current);
      compassResetTimerRef.current = null;
    }
    compassResetRef.current = false;
    compassProgrammaticRef.current = false;
    setMapReady(false);
    setCompassVisibility(false);
  }, [setCompassVisibility]);

  const fitRadius = useCallback(
    (anchor: [number, number], radius: number) => {
      const cardOpen = useMapUiStore.getState().selectedId !== null;
      const topBarHeight = activeGroupCount > 0 ? 104 : 64;
      cameraRef.current?.fitBounds(radiusBounds(anchor, radius), {
        padding: {
          top: insets.top + topBarHeight,
          right: 16,
          bottom: cardOpen ? 148 : 72,
          left: 84,
        },
        duration: motion.sheet,
        easing: 'ease',
      });
    },
    [activeGroupCount, insets.top],
  );

  const commitRadius = useCallback(() => {
    const state = useMapRadiusStore.getState();
    if (state.active && state.anchor) {
      fitRadius([state.anchor.lng, state.anchor.lat], state.radiusM);
    }
  }, [fitRadius]);

  const closeCreateMenu = useCallback(() => {
    const menu = useCreateMenuStore.getState();
    if (menu.open) menu.closeMenu();
  }, []);

  const handleLocationPress = useCallback(() => {
    closeCreateMenu();
    locate();
  }, [closeCreateMenu, locate]);

  const handleLongPress = useCallback(
    async (event: NativeSyntheticEvent<PressEvent>) => {
      closeCreateMenu();

      if (useMapRadiusStore.getState().active) {
        closeRadius();
        return;
      }

      const { lngLat, point } = event.nativeEvent;
      let features: Awaited<ReturnType<MapRef['queryRenderedFeatures']>> | undefined;
      try {
        features = await mapRef.current?.queryRenderedFeatures(point, {
          layers: ['posts-pins'],
        });
      } catch {
        features = undefined;
      }
      const pin = features?.find((feature) => {
        const properties = feature.properties as { id?: unknown } | null;
        return typeof properties?.id === 'string' && feature.geometry.type === 'Point';
      });

      if (pin && pin.geometry.type === 'Point') {
        const [lng, lat] = pin.geometry.coordinates;
        const properties = pin.properties as { id?: string; species?: Species } | null;
        if (properties?.id && (properties.species === 'cat' || properties.species === 'dog')) {
          openFromPost({ lng, lat, postId: properties.id, species: properties.species });
        } else {
          openFromMap({ lng: lngLat[0], lat: lngLat[1] });
        }
      } else {
        openFromMap({ lng: lngLat[0], lat: lngLat[1] });
      }

      clear();
      const next = useMapRadiusStore.getState();
      if (next.anchor) {
        fitRadius([next.anchor.lng, next.anchor.lat], next.radiusM);
      }
    },
    [clear, closeCreateMenu, closeRadius, fitRadius, openFromMap, openFromPost],
  );

  const handleMapPress = useCallback(() => {
    closeCreateMenu();
    clear();
  }, [clear, closeCreateMenu]);

  const handleInteractionChange = useCallback(
    (active: boolean) => {
      if (active) closeCreateMenu();
    },
    [closeCreateMenu],
  );

  const select = useCallback(
    (id: string) => {
      closeCreateMenu();

      if (useMapUiStore.getState().selectedId === id) {
        clear();
        return;
      }

      if (!visiblePosts.some((post) => post.id === id)) return;

      selectPost(id);
    },
    [clear, closeCreateMenu, selectPost, visiblePosts],
  );

  const hideCard = useCallback(
    (postId: string) => {
      finishExit(postId);
    },
    [finishExit],
  );

  const openSelected = useCallback(() => {
    if (!displayedPost) return;

    keepSelectionOnBlur.current = true;
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => {
      keepSelectionOnBlur.current = false;
      blurTimer.current = null;
    }, 3000);
    router.push({ pathname: '/post/[id]', params: { id: displayedPost.id } });
  }, [displayedPost]);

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
        {radiusActive && center ? <RadiusLayer center={center} radiusM={radiusM} /> : null}
        {showCenter && center ? <RadiusCenter point={center} /> : null}
        <PinsLayer data={data} dimmedData={dimmedData} cameraRef={cameraRef} onPinPress={select} />
        {radiusActive && counter ? (
          <RadiusCounter point={counter} count={visiblePosts.length} />
        ) : null}
        <UserLocationDot position={myLocation} />
      </>
    ),
    [
      center,
      counter,
      data,
      dimmedData,
      myLocation,
      radiusActive,
      radiusM,
      select,
      showCenter,
      visiblePosts.length,
    ],
  );

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (keepSelectionOnBlur.current) {
          keepSelectionOnBlur.current = false;
          if (blurTimer.current) {
            clearTimeout(blurTimer.current);
            blurTimer.current = null;
          }
          return;
        }
        clear();
      };
    }, [clear]),
  );

  useEffect(() => {
    return () => {
      if (blurTimer.current) {
        clearTimeout(blurTimer.current);
        blurTimer.current = null;
      }
    };
  }, []);

  return (
    <View style={styles.root}>
      <MemoMapCanvas
        cameraRef={cameraRef}
        mapRef={mapRef}
        initialBearing={initialBearing}
        onError={handleMapError}
        onInteractionChange={handleInteractionChange}
        onLongPress={handleLongPress}
        onPress={handleMapPress}
        onReady={handleMapReady}
        onUserInteractionStart={handleUserInteractionStart}
        onViewStateChange={handleViewStateChange}
        onViewStateChanging={handleViewStateChange}
      >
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

      {radiusActive ? (
        <RadiusSlider radiusM={radiusM} onChange={setRadius} onCommit={commitRadius} />
      ) : null}

      <RadiusHint visible={radiusActive} />

      <Animated.View
        pointerEvents="box-none"
        style={[styles.locationLayer, locationButtonStyle]}
        testID="my-location-layer"
      >
        <MyLocationButton
          busy={locating}
          disabled={!mapReady || !isFocused}
          onPress={handleLocationPress}
        />
      </Animated.View>

      <Animated.View
        pointerEvents="box-none"
        style={[styles.compassLayer, compassLayerStyle]}
        testID="map-compass-layer"
      >
        <MapCompass
          onPress={resetCompass}
          orientation={orientation}
          rotation={compassSpin}
          visible={mapReady && isFocused && compassVisible}
        />
      </Animated.View>

      {displayedPost ? (
        <View
          onLayout={handleCardLayout}
          pointerEvents={open ? 'box-none' : 'none'}
          style={styles.cardLayer}
        >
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

      <PostRemovalToast />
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
    zIndex: 30,
  },
  locationLayer: {
    position: 'absolute',
    right: LOCATION_BUTTON_EDGE,
    bottom: LOCATION_BUTTON_BOTTOM,
    width: LOCATION_BUTTON_SIZE,
    height: LOCATION_BUTTON_SIZE,
    zIndex: 40,
  },
  compassLayer: {
    position: 'absolute',
    right: COMPASS_EDGE,
    bottom: COMPASS_BOTTOM,
    width: COMPASS_BUTTON_SIZE,
    height: COMPASS_BUTTON_SIZE,
    zIndex: 40,
  },
});

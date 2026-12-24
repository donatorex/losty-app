import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { CreateFormPhoto } from '@/features/create/form-model';
import {
  buildPhotoGridEntries,
  getPhotoGridIndexAtPoint,
  getPhotoGridSlotCenter,
  getPhotoGridSlotDelta,
  getPhotoGridTargetIndex,
  getPhotoGridTileSize,
  PHOTO_GRID_COLUMNS,
  PHOTO_GRID_GAP,
} from '@/features/create/photo-reorder';
import type { PhotoGridGeometry } from '@/features/create/photo-reorder';
import { easeOut } from '@/theme/easing';
import { colors, motion, palette, radii, shadows } from '@/theme/tokens';

const DRAG_HOLD_MS = 200;
const TAP_GUARD_MS = 350;
const DRAG_SCALE = 1.04;
const HORIZONTAL_PADDING = 40;
const FALLBACK_GRID_WIDTH = 350;

export const PHOTO_GRID_Z = {
  placeholder: 0,
  tile: 1,
  ghost: 10,
} as const;

type PhotoGridProps = {
  photos: CreateFormPhoto[];
  canAdd: boolean;
  onAddPress: () => void;
  onPhotoPress: (index: number) => void;
  onReorderPhotos: (from: number, to: number) => void;
};

type DragState = {
  id: string;
  from: number;
  target: number;
  order: string[];
};

type PendingDrop = {
  id: string;
  from: number;
  target: number;
};

type PhotoTileProps = {
  photo: CreateFormPhoto;
  index: number;
  tileSize: number;
  reducedMotion: boolean;
  onPress: (index: number) => void;
  isDragging?: boolean;
  dragX?: SharedValue<number>;
  dragY?: SharedValue<number>;
  overlayStyle?: StyleProp<ViewStyle>;
  showMainBadge?: boolean;
  animateLayout?: boolean;
};

function PhotoTile({
  photo,
  index,
  tileSize,
  reducedMotion,
  onPress,
  isDragging = false,
  dragX,
  dragY,
  overlayStyle,
  showMainBadge = index === 0,
  animateLayout = true,
}: PhotoTileProps) {
  const dragStyle = useAnimatedStyle(() => {
    if (!isDragging || !dragX || !dragY) {
      return { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    }

    return {
      transform: [{ translateX: dragX.get() }, { translateY: dragY.get() }, { scale: DRAG_SCALE }],
    };
  });

  return (
    <Animated.View
      accessibilityElementsHidden={isDragging}
      layout={reducedMotion || !animateLayout ? undefined : LinearTransition.duration(motion.base)}
      pointerEvents={isDragging ? 'none' : 'auto'}
      style={[
        styles.tileWrap,
        { width: tileSize, height: tileSize },
        isDragging && styles.dragging,
        isDragging && overlayStyle,
        dragStyle,
      ]}
    >
      <Pressable
        accessibilityLabel={`Фото ${index + 1}`}
        accessibilityRole="button"
        onPress={() => onPress(index)}
        style={({ pressed }) => [styles.tile, pressed && !isDragging && styles.tilePressed]}
        testID={`photo-tile-${index}`}
      >
        <Image resizeMode="cover" source={{ uri: photo.uri }} style={styles.tileImage} />
        {showMainBadge ? (
          <View pointerEvents="none" style={styles.badge} testID="photo-main-badge">
            <Text maxFontSizeMultiplier={1.3} style={styles.badgeText}>
              Главное
            </Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

export function PhotoGrid({
  photos,
  canAdd,
  onAddPress,
  onPhotoPress,
  onReorderPhotos,
}: PhotoGridProps) {
  const { width: windowWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pendingDrop, setPendingDrop] = useState<PendingDrop | null>(null);
  const [suppressLayoutId, setSuppressLayoutId] = useState<string | null>(null);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const activeFrom = useSharedValue(-1);
  const activeTarget = useSharedValue(-1);
  const dragStartX = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const tapGuarded = useSharedValue(false);
  const tapGuardTimer = useSharedValue<ReturnType<typeof setTimeout> | null>(null);

  const fallbackWidth =
    windowWidth > HORIZONTAL_PADDING ? windowWidth - HORIZONTAL_PADDING : FALLBACK_GRID_WIDTH;
  const containerWidth = measuredWidth > 0 ? measuredWidth : fallbackWidth;
  const rawTileSize = getPhotoGridTileSize(containerWidth, PHOTO_GRID_COLUMNS, PHOTO_GRID_GAP);
  const tileSize = Math.max(0, Math.floor(rawTileSize * 100) / 100);

  const geometry = useMemo<PhotoGridGeometry>(
    () => ({
      containerWidth,
      tileSize,
      gap: PHOTO_GRID_GAP,
      columns: PHOTO_GRID_COLUMNS,
      count: photos.length,
    }),
    [containerWidth, photos.length, tileSize],
  );

  const gridEntries = useMemo(
    () =>
      drag
        ? buildPhotoGridEntries(drag.order, drag.id, drag.target)
        : buildPhotoGridEntries(
            photos.map((photo) => photo.id),
            null,
            0,
          ),
    [drag, photos],
  );
  const photoById = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);

  useEffect(
    () => () => {
      const timer = tapGuardTimer.get();
      if (timer) clearTimeout(timer);
    },
    [tapGuardTimer],
  );

  const armTapGuard = useCallback(() => {
    tapGuarded.set(true);
    const previous = tapGuardTimer.get();
    if (previous) clearTimeout(previous);
    tapGuardTimer.set(
      setTimeout(() => {
        tapGuardTimer.set(null);
        tapGuarded.set(false);
      }, TAP_GUARD_MS),
    );
  }, [tapGuardTimer, tapGuarded]);

  const handleGridLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setMeasuredWidth((current) => (Math.abs(current - nextWidth) < 0.5 ? current : nextWidth));
  }, []);

  const handlePhotoPress = useCallback(
    (index: number) => {
      if (tapGuarded.get() || drag !== null || pendingDrop !== null) return;
      onPhotoPress(index);
    },
    [drag, onPhotoPress, pendingDrop, tapGuarded],
  );

  const handleDragStart = useCallback(
    (from: number) => {
      const photo = photos[from];
      if (!photo) return;
      setPendingDrop(null);
      setDrag({
        id: photo.id,
        from,
        target: from,
        order: photos.map((item) => item.id),
      });
      armTapGuard();
    },
    [armTapGuard, photos],
  );

  const handleDragTargetChange = useCallback((target: number) => {
    setDrag((current) =>
      !current || current.target === target ? current : { ...current, target },
    );
  }, []);

  const finishDrag = useCallback(
    (id: string | null) => {
      setPendingDrop(null);
      setDrag(null);
      armTapGuard();
      if (!id) return;
      setSuppressLayoutId(id);
    },
    [armTapGuard],
  );

  const handleDragEnd = useCallback(
    (from: number, target: number) => {
      const id = photos[from]?.id ?? null;
      if (from < 0 || !id) return;
      if (target === from) {
        finishDrag(id);
        return;
      }

      setPendingDrop({ id, from, target });
      onReorderPhotos(from, target);
    },
    [finishDrag, onReorderPhotos, photos],
  );

  const handleDragCancel = useCallback(() => {
    setPendingDrop(null);
    setDrag(null);
    armTapGuard();
  }, [armTapGuard]);

  useEffect(() => {
    if (!pendingDrop) return;
    const index = photos.findIndex((photo) => photo.id === pendingDrop.id);
    if (index === pendingDrop.target) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      finishDrag(pendingDrop.id);
    }
  }, [finishDrag, pendingDrop, photos]);

  useEffect(() => {
    if (!pendingDrop) return;
    const timer = setTimeout(() => finishDrag(pendingDrop.id), 500);
    return () => clearTimeout(timer);
  }, [finishDrag, pendingDrop]);

  useEffect(() => {
    if (!suppressLayoutId) return;
    const timer = setTimeout(() => setSuppressLayoutId(null), 80);
    return () => clearTimeout(timer);
  }, [suppressLayoutId]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(DRAG_HOLD_MS)
        .onStart((event) => {
          if (geometry.count < 2) {
            activeFrom.set(-1);
            return;
          }

          const from = getPhotoGridIndexAtPoint({ x: event.x, y: event.y }, geometry);
          if (from === null) {
            activeFrom.set(-1);
            return;
          }

          dragStartX.set(event.x);
          dragStartY.set(event.y);
          dragX.set(0);
          dragY.set(0);
          activeFrom.set(from);
          activeTarget.set(from);
          runOnJS(handleDragStart)(from);
        })
        .onUpdate((event) => {
          if (activeFrom.get() < 0) return;

          dragX.set(event.translationX);
          dragY.set(event.translationY);

          const target = getPhotoGridTargetIndex(
            {
              x: dragStartX.get() + event.translationX,
              y: dragStartY.get() + event.translationY,
            },
            geometry,
          );

          if (target !== activeTarget.get()) {
            activeTarget.set(target);
            runOnJS(handleDragTargetChange)(target);
          }
        })
        .onEnd(() => {
          const from = activeFrom.get();
          const target = activeTarget.get();
          activeFrom.set(-1);
          activeTarget.set(-1);
          if (from < 0) return;

          const delta = getPhotoGridSlotDelta(from, target, geometry);
          if (reducedMotion) {
            dragX.set(delta.x);
            dragY.set(delta.y);
            runOnJS(handleDragEnd)(from, target);
            return;
          }

          dragX.set(
            withTiming(delta.x, { duration: motion.fast, easing: easeOut }, (finished) => {
              if (finished) runOnJS(handleDragEnd)(from, target);
            }),
          );
          dragY.set(withTiming(delta.y, { duration: motion.fast, easing: easeOut }));
        })
        .onFinalize(() => {
          if (activeFrom.get() < 0) return;
          activeFrom.set(-1);
          activeTarget.set(-1);
          runOnJS(handleDragCancel)();
        }),
    [
      activeFrom,
      activeTarget,
      dragStartX,
      dragStartY,
      dragX,
      dragY,
      geometry,
      handleDragCancel,
      handleDragEnd,
      handleDragStart,
      handleDragTargetChange,
      reducedMotion,
    ],
  );

  const fromCenter = drag ? getPhotoGridSlotCenter(drag.from, geometry) : null;

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} onLayout={handleGridLayout} style={styles.grid} testID="photo-grid">
        {gridEntries.map((entry, index) => {
          if (entry.kind === 'placeholder') {
            return (
              <View
                accessibilityElementsHidden
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                key="drag-placeholder"
                pointerEvents="none"
                style={[styles.placeholder, { width: tileSize, height: tileSize }]}
                testID="photo-drag-placeholder"
              />
            );
          }

          const photo = photoById.get(entry.id);
          if (!photo) return null;

          if (drag?.id === photo.id) {
            if (!fromCenter) return null;
            return (
              <PhotoTile
                dragX={dragX}
                dragY={dragY}
                index={drag.target}
                isDragging
                key={photo.id}
                onPress={handlePhotoPress}
                overlayStyle={{
                  position: 'absolute',
                  left: fromCenter.x - tileSize / 2,
                  top: fromCenter.y - tileSize / 2,
                }}
                animateLayout={false}
                photo={photo}
                reducedMotion={reducedMotion}
                showMainBadge={drag.target === 0}
                tileSize={tileSize}
              />
            );
          }

          return (
            <PhotoTile
              animateLayout={suppressLayoutId !== photo.id}
              index={index}
              key={photo.id}
              onPress={handlePhotoPress}
              photo={photo}
              reducedMotion={reducedMotion}
              tileSize={tileSize}
            />
          );
        })}

        {canAdd ? (
          <Pressable
            accessibilityLabel="Добавить фото"
            accessibilityRole="button"
            onPress={onAddPress}
            style={({ pressed }) => [
              styles.addTile,
              { width: tileSize, height: tileSize },
              pressed && styles.addPressed,
            ]}
            testID="photo-add-tile"
          >
            <Text maxFontSizeMultiplier={1.3} style={styles.addPlus}>
              +
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.addLabel}>
              Ещё
            </Text>
          </Pressable>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  grid: {
    position: 'relative',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: PHOTO_GRID_GAP,
  },
  tileWrap: {
    zIndex: PHOTO_GRID_Z.tile,
    borderRadius: 18,
  },
  dragging: {
    zIndex: PHOTO_GRID_Z.ghost,
    ...shadows['2'],
  },
  placeholder: {
    zIndex: PHOTO_GRID_Z.placeholder,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: palette.paper['100'],
  },
  tile: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: palette.paper['100'],
  },
  tilePressed: {
    opacity: 0.9,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    backgroundColor: palette.glass.bg,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    color: colors.text,
  },
  addTile: {
    zIndex: PHOTO_GRID_Z.tile,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  addPressed: {
    opacity: 0.86,
  },
  addPlus: {
    fontSize: 24,
    lineHeight: 24,
    fontWeight: '400',
    color: palette.ink['600'],
  },
  addLabel: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
    color: palette.ink['600'],
  },
});

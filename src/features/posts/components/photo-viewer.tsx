import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ImageSourcePropType, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { easeOut } from '@/theme/easing';
import { colors, motion, palette, radii, shadows, typography } from '@/theme/tokens';

export type PhotoViewerContentProps = {
  photos: ImageSourcePropType[];
  initialIndex: number;
  title: string;
  onClose: () => void;
  onCrop?: (index: number) => void;
  onDelete?: (index: number) => void;
};

type PhotoViewerProps = PhotoViewerContentProps & {
  visible: boolean;
};

type PhotoPagerProps = {
  photos: ImageSourcePropType[];
  initialIndex: number;
  title: string;
  dragY: SharedValue<number>;
  onClose: () => void;
  onCrop?: (index: number) => void;
  onDelete?: (index: number) => void;
};

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 800;
const BACKDROP_FADE_DISTANCE = 360;

export function shouldDismissPhotoViewer(translationY: number, velocityY: number): boolean {
  'worklet';

  return (
    translationY > DISMISS_DISTANCE ||
    translationY < -DISMISS_DISTANCE ||
    velocityY > DISMISS_VELOCITY ||
    velocityY < -DISMISS_VELOCITY
  );
}

export function clampPhotoIndex(offsetX: number, width: number, count: number): number {
  if (!Number.isFinite(offsetX) || !Number.isFinite(width) || width <= 0 || count <= 0) return 0;

  return Math.max(0, Math.min(count - 1, Math.round(offsetX / width)));
}

function PhotoPager({
  photos,
  initialIndex,
  title,
  dragY,
  onClose,
  onCrop,
  onDelete,
}: PhotoPagerProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(initialIndex);
  const startY = useSharedValue(0);
  const hasMultiple = photos.length > 1;
  const hasDock = Boolean(onCrop || onDelete);

  const syncIndex = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = clampPhotoIndex(event.nativeEvent.contentOffset.x, width, photos.length);
      setIndex((current) => (current === next ? current : next));
    },
    [photos.length, width],
  );

  const scrollGesture = useMemo(() => Gesture.Native(), []);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-12, 12])
        .failOffsetX([-12, 12])
        .onStart(() => {
          cancelAnimation(dragY);
          startY.set(dragY.get());
        })
        .onUpdate((event) => {
          dragY.set(startY.get() + event.translationY);
        })
        .onEnd((event) => {
          if (shouldDismissPhotoViewer(event.translationY, event.velocityY)) {
            const direction = event.translationY === 0 ? event.velocityY : event.translationY;
            const target = direction < 0 ? -height : height;
            dragY.set(
              withSpring(
                target,
                {
                  velocity: event.velocityY,
                  damping: 22,
                  stiffness: 180,
                  mass: 1.1,
                  overshootClamping: true,
                },
                (finished) => {
                  if (finished) runOnJS(onClose)();
                },
              ),
            );
            return;
          }

          dragY.set(reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 240, mass: 0.9 }));
        }),
    [dragY, height, onClose, reducedMotion, startY],
  );

  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.pagerRoot, dragStyle]}>
        <GestureDetector gesture={scrollGesture}>
          <ScrollView
            accessibilityHint="Смахните вверх или вниз, чтобы закрыть"
            contentOffset={{ x: initialIndex * width, y: 0 }}
            decelerationRate="fast"
            horizontal
            onMomentumScrollEnd={syncIndex}
            pagingEnabled
            scrollEnabled={hasMultiple}
            showsHorizontalScrollIndicator={false}
            style={styles.pager}
            testID="photo-pager"
          >
            {photos.map((photo, itemIndex) => (
              <Image
                accessibilityLabel={`Фото ${itemIndex + 1} из ${photos.length}: ${title}`}
                key={itemIndex}
                resizeMode="contain"
                source={photo}
                style={{ width, height }}
              />
            ))}
          </ScrollView>
        </GestureDetector>

        {hasMultiple ? (
          <View pointerEvents="none" style={[styles.counter, { top: insets.top + 12 }]}>
            <Text maxFontSizeMultiplier={1.3} style={styles.counterText}>
              {index + 1} / {photos.length}
            </Text>
          </View>
        ) : null}

        <Pressable
          accessibilityHint="Закрывает просмотр фото"
          accessibilityLabel="Закрыть фото"
          accessibilityRole="button"
          hitSlop={4}
          onPress={onClose}
          style={({ pressed }) => [
            styles.close,
            { top: insets.top + 8 },
            pressed && styles.pressed,
          ]}
        >
          <SymbolView name="xmark" size={19} tintColor={colors.text} weight="semibold" />
        </Pressable>

        {hasDock ? (
          <View style={[styles.dock, { bottom: insets.bottom + 20 }]}>
            {onCrop ? (
              <Pressable
                accessibilityLabel="Обрезать"
                accessibilityRole="button"
                onPress={() => onCrop?.(index)}
                style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
                testID="photo-viewer-crop"
              >
                <SymbolView name="crop" size={18} tintColor={colors.text} weight="semibold" />
                <Text maxFontSizeMultiplier={1.3} style={styles.actionText}>
                  Обрезать
                </Text>
              </Pressable>
            ) : null}

            {onDelete ? (
              <Pressable
                accessibilityLabel="Удалить"
                accessibilityRole="button"
                onPress={() => onDelete?.(index)}
                style={({ pressed }) => [
                  styles.action,
                  styles.actionDanger,
                  pressed && styles.actionDangerPressed,
                ]}
                testID="photo-viewer-delete"
              >
                <SymbolView
                  name="trash"
                  size={18}
                  tintColor={palette.paper['0']}
                  weight="semibold"
                />
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[styles.actionText, styles.actionDangerText]}
                >
                  Удалить
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

export function PhotoViewerContent({
  photos,
  initialIndex,
  title,
  onClose,
  onCrop,
  onDelete,
}: PhotoViewerContentProps) {
  const dragY = useSharedValue(0);
  const initial = Math.max(0, Math.min(Math.max(photos.length - 1, 0), initialIndex));

  const backdropStyle = useAnimatedStyle(() => {
    const raw = dragY.get();
    const distance = raw < 0 ? -raw : raw;
    const t = distance >= BACKDROP_FADE_DISTANCE ? 1 : distance / BACKDROP_FADE_DISTANCE;
    const fade = 1 - t * t;

    return { opacity: fade };
  });

  return (
    <View style={styles.modalRoot} testID="photo-viewer-content">
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
      />
      <View accessibilityViewIsModal style={styles.content}>
        <PhotoPager
          dragY={dragY}
          initialIndex={initial}
          onClose={onClose}
          onCrop={onCrop}
          onDelete={onDelete}
          photos={photos}
          title={title}
        />
      </View>
    </View>
  );
}

export function PhotoViewer({
  photos,
  initialIndex,
  title,
  visible,
  onClose,
  onCrop,
  onDelete,
}: PhotoViewerProps) {
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [session, setSession] = useState(0);
  const progress = useSharedValue(0);
  const initial = Math.max(0, Math.min(Math.max(photos.length - 1, 0), initialIndex));
  const exitDuration = Math.round(motion.base * 0.8);

  const unmount = useCallback(() => setMounted(false), []);

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      setSession((value) => value + 1);
    }
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;

    if (visible) {
      progress.set(reducedMotion ? 1 : withTiming(1, { duration: motion.base, easing: easeOut }));
      return;
    }

    if (reducedMotion) {
      progress.set(0);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }

    progress.set(
      withTiming(0, { duration: exitDuration, easing: easeOut }, (finished) => {
        if (finished) runOnJS(unmount)();
      }),
    );
  }, [exitDuration, mounted, progress, reducedMotion, unmount, visible]);

  const contentStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <>
      {mounted ? <StatusBar style="light" /> : null}
      <Modal
        animationType="none"
        onRequestClose={onClose}
        presentationStyle="overFullScreen"
        statusBarTranslucent
        transparent
        visible={mounted}
      >
        <Animated.View style={[styles.content, contentStyle]}>
          <PhotoViewerContent
            initialIndex={initial}
            key={`${initial}-${photos.length}-${session}`}
            onClose={onClose}
            onCrop={onCrop}
            onDelete={onDelete}
            photos={photos}
            title={title}
          />
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: palette.ink['900'],
  },
  content: {
    flex: 1,
  },
  pagerRoot: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  counter: {
    position: 'absolute',
    right: 0,
    left: 0,
    alignItems: 'center',
  },
  counterText: {
    ...typography.caption1,
    color: palette.ink['900'],
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  close: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows['1'],
  },
  dock: {
    position: 'absolute',
    right: 20,
    left: 20,
    zIndex: 5,
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows['1'],
  },
  actionPressed: {
    opacity: 0.86,
  },
  actionDanger: {
    borderColor: colors.danger,
    backgroundColor: colors.danger,
  },
  actionDangerPressed: {
    opacity: 0.86,
  },
  actionText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.text,
  },
  actionDangerText: {
    color: palette.paper['0'],
  },
  pressed: {
    opacity: 0.8,
  },
});

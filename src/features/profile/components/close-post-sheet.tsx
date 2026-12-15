import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PostSummary } from '@/features/posts/sample-posts';
import { easeSheet } from '@/theme/easing';
import { colors, motion, palette, radii, shadows, typography } from '@/theme/tokens';

const SHEET_ESTIMATE = 390;
const SCRIM_OPACITY = 0.36;
const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 700;

type ClosePostSheetProps = {
  post: PostSummary | null;
  visible: boolean;
  onClose: () => void;
  onResolve: () => void;
  onDelete: () => void;
};

export function ClosePostSheet({
  post,
  visible,
  onClose,
  onResolve,
  onDelete,
}: ClosePostSheetProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [measuredHeight, setMeasuredHeight] = useState(0);

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  const sheetHeight =
    measuredHeight > 0 ? measuredHeight : SHEET_ESTIMATE + Math.max(insets.bottom, 10);
  const exitDuration = Math.round(motion.sheet * 0.8);
  const unmount = useCallback(() => setMounted(false), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;

    if (visible) {
      drag.set(0);
      progress.set(
        reducedMotion ? 1 : withTiming(1, { duration: motion.sheet, easing: easeSheet }),
      );
      return;
    }

    if (reducedMotion) {
      progress.set(0);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }

    progress.set(
      withTiming(0, { duration: exitDuration, easing: easeSheet }, (finished) => {
        if (finished) runOnJS(unmount)();
      }),
    );
  }, [drag, exitDuration, mounted, progress, reducedMotion, unmount, visible]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-8, 8])
        .onUpdate((event) => {
          if (event.translationY > 0) drag.set(event.translationY);
        })
        .onEnd((event) => {
          if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
            runOnJS(onClose)();
            return;
          }

          drag.set(reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 240, mass: 0.9 }));
        }),
    [drag, onClose, reducedMotion],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * sheetHeight + drag.get() }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * SCRIM_OPACITY,
  }));

  const primaryLabel = post?.kind === 'found' ? 'Хозяин нашёлся' : 'Питомец вернулся домой';

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible={mounted}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessibilityLabel="Закрыть окно"
            accessibilityRole="button"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityViewIsModal
            onLayout={(event) => setMeasuredHeight(event.nativeEvent.layout.height)}
            style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 10) + 16 }, sheetStyle]}
          >
            <View style={styles.grabber} />

            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
              Закрыть объявление?
            </Text>

            <Text maxFontSizeMultiplier={1.4} style={styles.note}>
              Если животное вернулось домой, отметьте это —{' '}
              <Text style={styles.noteStrong}>для нас это очень важно</Text>: так мы считаем,
              сколько питомцев находят дом.
            </Text>

            <Pressable
              accessibilityLabel={primaryLabel}
              accessibilityRole="button"
              disabled={!post}
              onPress={onResolve}
              style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
            >
              <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
                {primaryLabel}
              </Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Просто удалить"
              accessibilityRole="button"
              disabled={!post}
              onPress={onDelete}
              style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}
            >
              <Text maxFontSizeMultiplier={1.4} style={styles.deleteText}>
                Просто удалить
              </Text>
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: palette.ink['900'],
  },
  sheet: {
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: colors.background,
    ...shadows['2'],
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    marginBottom: 10,
    borderRadius: radii.pill,
    backgroundColor: palette.paper.line,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.text,
  },
  note: {
    marginTop: 14,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textMuted,
  },
  noteStrong: {
    color: colors.text,
    fontWeight: '700',
  },
  primary: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 16,
    borderRadius: 15,
    backgroundColor: colors.brand,
  },
  primaryPressed: {
    backgroundColor: colors.brandPressed,
  },
  primaryText: {
    ...typography.callout,
    color: colors.text,
    fontWeight: '700',
  },
  delete: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  deletePressed: {
    opacity: 0.6,
  },
  deleteText: {
    ...typography.footnote,
    color: colors.textMuted,
    fontWeight: '600',
  },
});

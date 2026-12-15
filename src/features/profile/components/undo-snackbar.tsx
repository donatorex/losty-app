import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { easeSheet } from '@/theme/easing';
import { colors, motion, radii, typography } from '@/theme/tokens';

const DURATION_MS = 10_000;
const HIDDEN_EXTRA = 32;
const HIDDEN_FALLBACK = 200;
const DISMISS_DISTANCE = 24;
const DISMISS_VELOCITY = 600;

type UndoSnackbarProps = {
  visible: boolean;
  message: string;
  resetKey: string;
  bottomOffset?: number;
  onUndo: () => void;
  onDismiss: () => void;
};

export function UndoSnackbar({
  visible,
  message,
  resetKey,
  bottomOffset = 8,
  onUndo,
  onDismiss,
}: UndoSnackbarProps) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(HIDDEN_FALLBACK);
  const dragY = useSharedValue(0);
  const [height, setHeight] = useState(0);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const hidden = (height > 0 ? height : HIDDEN_FALLBACK) + HIDDEN_EXTRA;
    if (visible) dragY.set(0);

    const target = visible ? 0 : hidden;
    translateY.set(
      reducedMotion ? target : withTiming(target, { duration: motion.sheet, easing: easeSheet }),
    );
  }, [dragY, height, reducedMotion, translateY, visible]);

  useEffect(() => {
    if (!visible) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRemainingMs(DURATION_MS);
    const startedAt = Date.now();
    let expired = false;

    const timer = setInterval(() => {
      const left = Math.max(0, DURATION_MS - (Date.now() - startedAt));
      setRemainingMs(left);

      if (left === 0 && !expired) {
        expired = true;
        clearInterval(timer);
        onDismissRef.current();
      }
    }, 100);

    return () => clearInterval(timer);
  }, [resetKey, visible]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .onUpdate((event) => {
          if (event.translationY > 0) dragY.set(event.translationY);
        })
        .onEnd((event) => {
          if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
            runOnJS(onDismiss)();
            return;
          }

          dragY.set(reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 240, mass: 0.9 }));
        }),
    [dragY, onDismiss, reducedMotion],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() + dragY.get() }],
  }));

  const barWidth = `${Math.max(0, Math.min(100, (remainingMs / DURATION_MS) * 100))}%`;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityLiveRegion="polite"
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        pointerEvents={visible ? 'auto' : 'none'}
        style={[styles.root, { bottom: bottomOffset }, animatedStyle]}
      >
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.title}>
          {message}
        </Text>

        <Pressable
          accessibilityLabel="Отменить удаление"
          accessibilityRole="button"
          hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }}
          onPress={onUndo}
          style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.undoText}>
            Отменить
          </Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Закрыть уведомление"
          accessibilityRole="button"
          hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
          onPress={onDismiss}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <SymbolView
            accessible={false}
            name="xmark"
            size={15}
            tintColor={colors.surface}
            weight="semibold"
          />
        </Pressable>

        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.bar, { width: barWidth }]} />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    right: 12,
    left: 12,
    zIndex: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    paddingRight: 10,
    paddingBottom: 14,
    paddingLeft: 12,
    overflow: 'hidden',
    borderRadius: radii.md,
    backgroundColor: colors.text,
  },
  title: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '400',
    color: colors.surface,
  },
  undo: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  undoText: {
    ...typography.caption1,
    color: colors.surface,
    fontWeight: '800',
  },
  close: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  track: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  bar: {
    height: '100%',
    backgroundColor: colors.brand,
  },
});

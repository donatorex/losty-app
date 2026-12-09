import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { easeSheet } from '@/theme/easing';
import { colors, motion, palette, radii, shadows, typography } from '@/theme/tokens';

const SHEET_ESTIMATE = 300;
const SCRIM_OPACITY = 0.42;

type LoginSheetProps = {
  visible: boolean;
  onClose: () => void;
  onLogin: () => void;
  onRegister: () => void;
};

export function LoginSheet({ visible, onClose, onLogin, onRegister }: LoginSheetProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const progress = useSharedValue(0);

  const sheetHeight =
    measuredHeight > 0 ? measuredHeight : SHEET_ESTIMATE + Math.max(insets.bottom, 10);
  const exitDuration = Math.round(motion.sheet * 0.8);
  const hide = useCallback(() => onClose(), [onClose]);
  const unmount = useCallback(() => setMounted(false), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;

    if (visible) {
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
  }, [exitDuration, mounted, progress, reducedMotion, unmount, visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * sheetHeight }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * SCRIM_OPACITY,
  }));

  return (
    <Modal
      animationType="none"
      onRequestClose={hide}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible={mounted}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessibilityLabel="Закрыть окно входа"
            accessibilityRole="button"
            onPress={hide}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          onLayout={(event) => setMeasuredHeight(event.nativeEvent.layout.height)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 10) + 10 }, sheetStyle]}
        >
          <View style={styles.grabber} />
          <Text maxFontSizeMultiplier={1.3} style={styles.title}>
            Войдите, чтобы написать
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={styles.text}>
            После авторизации вам будет доступен директ, а также вы сможете создавать свои
            объявления.
          </Text>
          <Pressable
            accessibilityLabel="Войти"
            accessibilityRole="button"
            onPress={onLogin}
            style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
          >
            <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
              Войти
            </Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Регистрация"
            accessibilityRole="button"
            onPress={onRegister}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          >
            <Text maxFontSizeMultiplier={1.4} style={styles.secondaryText}>
              Регистрация
            </Text>
          </Pressable>
        </Animated.View>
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
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadows['2'],
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    marginBottom: 16,
    borderRadius: radii.pill,
    backgroundColor: palette.paper.line,
  },
  title: {
    ...typography.title2,
    color: colors.text,
    letterSpacing: -0.2,
  },
  text: {
    ...typography.footnote,
    marginTop: 7,
    marginBottom: 14,
    color: colors.textMuted,
  },
  primary: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    borderRadius: radii.md,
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
  secondary: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  secondaryText: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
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

import { easeSheet } from '@/theme/easing';
import { colors, motion, palette, radii, shadows } from '@/theme/tokens';

const SCRIM_OPACITY = 0.4;
const SHEET_TOP_GAP = 56;
const BOTTOM_GAP = 26;
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 800;
const SPRING_BACK = { damping: 18, stiffness: 240, mass: 0.9 } as const;

export function shouldDismissWizardSheet(translationY: number, velocityY: number): boolean {
  'worklet';

  return translationY > DISMISS_DISTANCE || velocityY > DISMISS_VELOCITY;
}

type WizardSheetProps = {
  visible: boolean;
  onClose?: () => void;
  onHidden?: () => void;
  children: ReactNode;
  testID?: string;
  contentStyle?: StyleProp<ViewStyle>;
};

export function WizardSheet({
  visible,
  onClose,
  onHidden,
  children,
  testID = 'wizard-sheet',
  contentStyle,
}: WizardSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const wasVisibleRef = useRef(visible);
  const hiddenNotifiedRef = useRef(false);

  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dismissing = useSharedValue(false);

  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);
  const unmount = useCallback(() => {
    dragY.set(0);
    setMounted(false);
  }, [dragY]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-8, 8])
        .failOffsetX([-20, 20])
        .onBegin(() => {
          dismissing.set(false);
        })
        .onUpdate((event) => {
          dragY.set(event.translationY > 0 ? event.translationY : 0);
        })
        .onEnd((event) => {
          if (onClose && shouldDismissWizardSheet(event.translationY, event.velocityY)) {
            dismissing.set(true);
            runOnJS(handleClose)();
            return;
          }

          dismissing.set(false);
          dragY.set(reducedMotion ? 0 : withSpring(0, SPRING_BACK));
        })
        .onFinalize(() => {
          if (dismissing.get()) return;
          if (dragY.get() > 0) {
            dragY.set(reducedMotion ? 0 : withSpring(0, SPRING_BACK));
          }
        }),
    [dismissing, dragY, handleClose, onClose, reducedMotion],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (visible) {
      wasVisibleRef.current = true;
      hiddenNotifiedRef.current = false;
      return;
    }

    if (!wasVisibleRef.current || mounted || hiddenNotifiedRef.current) return;

    hiddenNotifiedRef.current = true;
    onHidden?.();
  }, [mounted, onHidden, visible]);

  useEffect(() => {
    if (!mounted) return;

    if (visible) {
      dragY.set(0);
      progress.set(
        reducedMotion ? 1 : withTiming(1, { duration: motion.sheet, easing: easeSheet }),
      );
      return;
    }

    if (reducedMotion) {
      dragY.set(0);
      progress.set(0);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }

    progress.set(
      withTiming(0, { duration: motion.sheet, easing: easeSheet }, (finished) => {
        if (finished) runOnJS(unmount)();
      }),
    );
  }, [dragY, mounted, progress, reducedMotion, unmount, visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * windowHeight + dragY.get() }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * SCRIM_OPACITY,
  }));

  if (!mounted) return null;

  const maxHeight = windowHeight - insets.top - SHEET_TOP_GAP;

  return (
    <Modal
      animationType="none"
      onRequestClose={handleClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      testID={`${testID}-modal`}
      transparent
      visible={mounted}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessible={false}
            onPress={handleClose}
            style={StyleSheet.absoluteFill}
            testID={`${testID}-backdrop`}
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={handleClose}
            style={[styles.sheet, { maxHeight }, sheetStyle]}
            testID={testID}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={styles.grabber}
            />
            <ScrollView
              bounces={false}
              contentContainerStyle={[
                styles.content,
                { paddingBottom: insets.bottom + BOTTOM_GAP },
                contentStyle,
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.scroll}
            >
              {children}
            </ScrollView>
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
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    ...shadows['2'],
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    marginBottom: 14,
    borderRadius: radii.pill,
    backgroundColor: palette.paper.line,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
});

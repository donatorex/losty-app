import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { easeOut } from '@/theme/easing';
import { colors, motion, radii, typography } from '@/theme/tokens';

const TIP_DELAY_MS = 240;
const TIP_OFFSET = 60;

type Props = {
  visible: boolean;
};

export function RadiusHint({ visible }: Props) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(visible ? 1 : 0);
      return;
    }

    progress.set(
      visible
        ? withDelay(TIP_DELAY_MS, withTiming(1, { duration: motion.base, easing: easeOut }))
        : withTiming(0, { duration: motion.fast, easing: easeOut }),
    );
  }, [progress, reducedMotion, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * TIP_OFFSET }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, animatedStyle]}>
      <Text maxFontSizeMultiplier={1.4} style={styles.text}>
        Долгое нажатие на карте — убрать зону поиска
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 12,
    alignItems: 'center',
    zIndex: 24,
  },
  text: {
    ...typography.caption2,
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.textMuted,
    textAlign: 'center',
    backgroundColor: 'rgba(251,250,247,.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.55)',
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
});

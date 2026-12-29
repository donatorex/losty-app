import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { easeOut } from '@/theme/easing';
import { motion, palette, radii, shadows } from '@/theme/tokens';

import { COMPASS_BUTTON_SIZE, COMPASS_ICON_SIZE } from '../compass';
import type { MapOrientation } from '../compass';

export const COMPASS_BUTTON_LABEL = 'Выровнять карту';
export const COMPASS_NORTH_HINT = 'Поворачивает карту так, чтобы север был вверху';
export const COMPASS_MOUNTAINS_HINT = 'Поворачивает карту так, чтобы горы были вверху';

type Props = {
  visible: boolean;
  orientation: MapOrientation;
  rotation: SharedValue<number>;
  onPress: () => void;
};

export function compassHint(orientation: MapOrientation): string {
  return orientation === 'mountains' ? COMPASS_MOUNTAINS_HINT : COMPASS_NORTH_HINT;
}

export function MapCompass({ visible, orientation, rotation, onPress }: Props) {
  const reducedMotion = useReducedMotion();
  const appearance = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    const next = visible ? 1 : 0;
    appearance.set(
      reducedMotion
        ? next
        : withTiming(next, {
            duration: visible ? motion.base : motion.fast,
            easing: easeOut,
          }),
    );
  }, [appearance, reducedMotion, visible]);

  const surfaceStyle = useAnimatedStyle(() => ({
    opacity: appearance.get(),
    transform: [{ scale: 0.92 + 0.08 * appearance.get() }],
  }));
  const needleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <Animated.View
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      pointerEvents={visible ? 'auto' : 'none'}
      style={[styles.root, surfaceStyle]}
      testID="map-compass-root"
    >
      <Pressable
        accessibilityHint={compassHint(orientation)}
        accessibilityLabel={COMPASS_BUTTON_LABEL}
        accessibilityRole="button"
        disabled={!visible}
        hitSlop={4}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && visible && styles.pressed]}
        testID="map-compass"
      >
        <Animated.View style={[styles.icon, needleStyle]}>
          <Svg
            accessible={false}
            height={COMPASS_ICON_SIZE}
            viewBox="0 0 24 24"
            width={COMPASS_ICON_SIZE}
          >
            <Path d="M12 2.8 15.4 12 12 21 8.6 12Z" fill={palette.ink['400']} />
            <Path d="M12 2.8 15.4 12 12 10.4 8.6 12Z" fill={palette.brand['500']} />
            <Path
              d="M12 2.8 15.4 12 12 21 8.6 12Z"
              fill="none"
              stroke={palette.paper['0']}
              strokeLinejoin="round"
              strokeOpacity={0.55}
              strokeWidth={0.8}
            />
            <Circle cx={12} cy={12} fill={palette.paper['0']} r={1.35} />
          </Svg>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: COMPASS_BUTTON_SIZE,
    height: COMPASS_BUTTON_SIZE,
  },
  button: {
    width: COMPASS_BUTTON_SIZE,
    height: COMPASS_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.glass.bg,
    borderWidth: 1,
    borderColor: palette.glass.line,
    ...shadows['1'],
  },
  pressed: {
    opacity: 0.75,
  },
  icon: {
    width: COMPASS_ICON_SIZE,
    height: COMPASS_ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

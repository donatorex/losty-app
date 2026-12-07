import { useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { palette, radii, typography } from '@/theme/tokens';

import { RADIUS_MAX_M, RADIUS_MIN_M } from '../config';
import {
  diameterFromRadius,
  formatDistanceMeters,
  radiusToSliderT,
  sliderTToRadius,
} from '../radius';

const DIAMETER_PRESETS_M = [500, 1000, 3000, 5000] as const;

const TRACK_HEIGHT = 260;
const TRACK_TOP = 20;
const TRACK_LEFT = 12;
const TRACK_WIDTH = 4;
const KNOB_SIZE = 22;
const BUBBLE_HEIGHT = 28;
const GESTURE_WIDTH = 58;
const CONTAINER_WIDTH = 132;
const SLIDER_HEIGHT = TRACK_TOP * 2 + TRACK_HEIGHT;
const ACCESSIBILITY_STEP_T = 0.03;

type Props = {
  radiusM: number;
  onChange: (radiusM: number) => void;
  onCommit: () => void;
};

export function RadiusSlider({ radiusM, onChange, onCommit }: Props) {
  const progress = useSharedValue(radiusToSliderT(radiusM));

  const applyT = useCallback(
    (t: number) => {
      onChange(sliderTToRadius(t));
    },
    [onChange],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((event) => {
          const t = Math.min(1, Math.max(0, 1 - event.y / TRACK_HEIGHT));
          progress.set(t);
          runOnJS(applyT)(t);
        })
        .onUpdate((event) => {
          const t = Math.min(1, Math.max(0, 1 - event.y / TRACK_HEIGHT));
          progress.set(t);
          runOnJS(applyT)(t);
        })
        .onEnd(() => {
          runOnJS(onCommit)();
        }),
    [applyT, onCommit, progress],
  );

  const fillStyle = useAnimatedStyle(() => ({
    height: progress.value * TRACK_HEIGHT,
  }));

  const knobStyle = useAnimatedStyle(() => ({
    top: (1 - progress.value) * TRACK_HEIGHT - KNOB_SIZE / 2,
  }));

  const bubbleStyle = useAnimatedStyle(() => ({
    top: TRACK_TOP + (1 - progress.value) * TRACK_HEIGHT - BUBBLE_HEIGHT / 2,
  }));

  const adjustBy = useCallback(
    (direction: 1 | -1) => {
      const nextT = Math.min(
        1,
        Math.max(0, radiusToSliderT(radiusM) + direction * ACCESSIBILITY_STEP_T),
      );
      progress.set(nextT);
      onChange(sliderTToRadius(nextT));
      onCommit();
    },
    [onChange, onCommit, progress, radiusM],
  );

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === 'increment') adjustBy(1);
      if (event.nativeEvent.actionName === 'decrement') adjustBy(-1);
    },
    [adjustBy],
  );

  const diameterM = diameterFromRadius(radiusM);

  return (
    <View
      accessible
      pointerEvents="box-none"
      accessibilityRole="adjustable"
      accessibilityLabel="Диаметр поиска"
      accessibilityHint="Потяните вверх или вниз, чтобы изменить диаметр"
      accessibilityValue={{
        min: diameterFromRadius(RADIUS_MIN_M),
        max: diameterFromRadius(RADIUS_MAX_M),
        now: Math.round(diameterM),
        text: formatDistanceMeters(diameterM),
      }}
      accessibilityActions={[
        { name: 'increment', label: 'Увеличить диаметр' },
        { name: 'decrement', label: 'Уменьшить диаметр' },
      ]}
      onAccessibilityAction={handleAccessibilityAction}
      style={styles.container}
    >
      <GestureDetector gesture={pan}>
        <View style={styles.gestureArea}>
          <View style={styles.track} />
          <Animated.View style={[styles.fill, fillStyle]} />
          {DIAMETER_PRESETS_M.map((diameterPreset) => (
            <View
              key={diameterPreset}
              style={[styles.tick, { bottom: radiusToSliderT(diameterPreset / 2) * TRACK_HEIGHT }]}
            />
          ))}
          <Animated.View style={[styles.knob, knobStyle]} />
        </View>
      </GestureDetector>

      <Animated.View pointerEvents="none" style={[styles.bubble, bubbleStyle]}>
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.bubbleText}>
          {formatDistanceMeters(diameterM)}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    top: '50%',
    marginTop: -SLIDER_HEIGHT / 2,
    width: CONTAINER_WIDTH,
    height: SLIDER_HEIGHT,
    zIndex: 26,
  },
  gestureArea: {
    position: 'absolute',
    top: TRACK_TOP,
    left: 0,
    width: GESTURE_WIDTH,
    height: TRACK_HEIGHT,
  },
  track: {
    position: 'absolute',
    left: TRACK_LEFT,
    top: 0,
    bottom: 0,
    width: TRACK_WIDTH,
    borderRadius: TRACK_WIDTH / 2,
    backgroundColor: 'rgba(27,26,23,.12)',
  },
  fill: {
    position: 'absolute',
    left: TRACK_LEFT,
    bottom: 0,
    width: TRACK_WIDTH,
    borderRadius: TRACK_WIDTH / 2,
    backgroundColor: palette.brand['500'],
  },
  tick: {
    position: 'absolute',
    left: TRACK_LEFT + TRACK_WIDTH / 2 - 6,
    width: 12,
    height: 1.5,
    backgroundColor: 'rgba(27,26,23,.35)',
  },
  knob: {
    position: 'absolute',
    left: TRACK_LEFT + TRACK_WIDTH / 2 - KNOB_SIZE / 2,
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: palette.paper['0'],
    borderWidth: 3,
    borderColor: palette.brand['500'],
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.26,
    shadowRadius: 8,
    elevation: 6,
  },
  bubble: {
    position: 'absolute',
    left: 30,
    minWidth: 64,
    height: BUBBLE_HEIGHT,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,253,248,.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.8)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  bubbleText: {
    ...typography.caption1,
    fontWeight: '700',
    color: palette.ink['900'],
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
});

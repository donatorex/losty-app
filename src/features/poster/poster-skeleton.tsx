import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { palette } from '@/theme/tokens';

const SHIMMER_DURATION_MS = 1000;

type PosterSkeletonProps = {
  width: number;
  height: number;
  animated?: boolean;
};

export function PosterSkeleton({ width, height, animated = true }: PosterSkeletonProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const shouldAnimate = animated && !reducedMotion;

  useEffect(() => {
    if (!shouldAnimate) {
      progress.set(0);
      return;
    }
    progress.set(
      withRepeat(
        withTiming(1, { duration: SHIMMER_DURATION_MS, easing: Easing.linear }),
        -1,
        false,
      ),
    );
  }, [progress, shouldAnimate]);

  const bandWidth = width * 0.72;
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -bandWidth + progress.get() * (width + bandWidth) }],
  }));

  return (
    <View style={[styles.skeleton, { width, height }]}>
      <View style={[styles.block, styles.logo]} />
      <View style={[styles.block, styles.tagline]} />
      <View style={[styles.block, styles.headline]} />
      <View style={[styles.block, styles.photo]} />
      <View style={[styles.block, styles.factOne]} />
      <View style={[styles.block, styles.factTwo]} />
      <View style={[styles.block, styles.factThree]} />
      <View style={[styles.block, styles.factFour]} />
      <View style={[styles.block, styles.reward]} />
      <View style={[styles.block, styles.map]} />
      <View style={[styles.block, styles.cta]} />
      <View style={[styles.block, styles.contacts]} />
      <View style={[styles.block, styles.telegram]} />

      {shouldAnimate ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.shimmer, { width: bandWidth, height }, shimmerStyle]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.72)', 'rgba(255,255,255,0)']}
            end={{ x: 1, y: 0 }}
            start={{ x: 0, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: palette.paper['100'],
  },
  block: {
    position: 'absolute',
    borderRadius: 2,
    backgroundColor: palette.paper['200'],
  },
  logo: { left: '9%', top: '7%', width: '26%', height: '4%', borderRadius: 3 },
  tagline: { left: '9%', top: '12.5%', width: '44%', height: '2.6%' },
  headline: { left: '9%', top: '18%', width: '80%', height: '8.5%' },
  photo: { left: '9%', top: '29.5%', width: '43%', height: '34%' },
  factOne: { left: '55%', top: '30%', width: '32%', height: '3.6%' },
  factTwo: { left: '55%', top: '35.5%', width: '28%', height: '3.6%' },
  factThree: { left: '55%', top: '41%', width: '34%', height: '3.6%' },
  factFour: { left: '55%', top: '46.5%', width: '30%', height: '3.6%' },
  reward: { left: '55%', top: '53.5%', width: '32%', height: '7%', borderRadius: 3 },
  map: { left: '9%', top: '67%', width: '35%', height: '13%' },
  cta: { left: '47%', top: '67%', width: '44%', height: '13%', borderRadius: 3 },
  contacts: { left: '18%', top: '84%', width: '64%', height: '4%', borderRadius: 4 },
  telegram: { left: '33%', top: '90%', width: '34%', height: '4%', borderRadius: 4 },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
});

import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';

type AnimatedViewProps = ViewProps & {
  layout?: unknown;
  entering?: unknown;
  exiting?: unknown;
};

function AnimatedView({ children, ...props }: PropsWithChildren<AnimatedViewProps>) {
  const { layout: _layout, entering: _entering, exiting: _exiting, ...viewProps } = props;

  return <View {...viewProps}>{children}</View>;
}

export default { View: AnimatedView };

export function useSharedValue<T>(initial: T) {
  const [api] = useState(() => {
    let current = initial;

    return {
      get: () => current,
      set: (next: T) => {
        current = next;
      },
      value: initial,
    };
  });

  return api;
}

let reducedMotionForTest = false;

export function setReducedMotionForTest(value: boolean) {
  reducedMotionForTest = value;
}

export function useAnimatedStyle() {
  return {};
}

export function useReducedMotion() {
  return reducedMotionForTest;
}

export function withSpring<T>(value: T, _config?: unknown, callback?: (finished: boolean) => void) {
  callback?.(true);
  return value;
}

export function withTiming<T>(value: T, _config?: unknown, callback?: (finished: boolean) => void) {
  callback?.(true);
  return value;
}

export function withDelay<T>(_delay: number, value: T): T {
  return value;
}

export function withRepeat<T>(value: T, _numberOfReps?: number, _reverse?: boolean): T {
  return value;
}

export function withSequence<T>(...values: T[]): T {
  return values[values.length - 1] as T;
}

export function runOnJS<T extends (...args: never[]) => unknown>(fn: T) {
  return fn;
}

export function cancelAnimation<T>(value: T) {
  return value;
}

export const Easing = {
  bezier: () => (value: number) => value,
  linear: (value: number) => value,
};

export const FadeIn = {
  duration: () => ({}),
};

const linearTransition = {
  duration: () => linearTransition,
  springify: () => linearTransition,
  damping: () => linearTransition,
  easing: () => linearTransition,
};

export const LinearTransition = linearTransition;

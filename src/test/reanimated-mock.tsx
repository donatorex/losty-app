import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';

function AnimatedView({ children, ...props }: PropsWithChildren<ViewProps>) {
  return <View {...props}>{children}</View>;
}

export default { View: AnimatedView };

export function useSharedValue<T>(initial: T) {
  let value = initial;
  return {
    get: () => value,
    set: (next: T) => {
      value = next;
    },
    value: initial,
  };
}

export function useAnimatedStyle() {
  return {};
}

export function useReducedMotion() {
  return false;
}

export function withSpring<T>(value: T) {
  return value;
}

export function withTiming<T>(value: T) {
  return value;
}

export function runOnJS<T extends (...args: never[]) => unknown>(fn: T) {
  return fn;
}

export function cancelAnimation<T>(value: T) {
  return value;
}

export const Easing = {
  bezier: () => (value: number) => value,
};

import type { PropsWithChildren } from 'react';

export function GestureDetector({ children }: PropsWithChildren) {
  return children;
}

type ChainableGesture = {
  [method: string]: (...args: unknown[]) => ChainableGesture;
};

function createGesture(): ChainableGesture {
  const gesture: ChainableGesture = {};

  for (const method of [
    'activeOffsetX',
    'activeOffsetY',
    'failOffsetX',
    'failOffsetY',
    'activateAfterLongPress',
    'minDistance',
    'minPointers',
    'maxPointers',
    'enabled',
    'runOnJS',
    'onBegin',
    'onStart',
    'onUpdate',
    'onEnd',
    'onFinalize',
  ]) {
    gesture[method] = () => gesture;
  }

  return gesture;
}

export const Gesture = {
  Native: () => ({}),
  Pan: () => createGesture(),
  Pinch: () => createGesture(),
  Simultaneous: (...gestures: unknown[]) => gestures[0] ?? {},
};

import type { PropsWithChildren } from 'react';

export function GestureDetector({ children }: PropsWithChildren) {
  return children;
}

const pan = {
  activeOffsetY: () => pan,
  failOffsetX: () => pan,
  onStart: () => pan,
  onUpdate: () => pan,
  onEnd: () => pan,
};

export const Gesture = {
  Native: () => ({}),
  Pan: () => pan,
};

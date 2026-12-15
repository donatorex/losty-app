import type { PropsWithChildren, ReactNode } from 'react';
import { View } from 'react-native';

export type SwipeableMethods = {
  close: () => void;
  openLeft: () => void;
  openRight: () => void;
  reset: () => void;
};

const methods: SwipeableMethods = {
  close: () => {},
  openLeft: () => {},
  openRight: () => {},
  reset: () => {},
};

const shared = { get: () => 0, set: () => {} };

type ReanimatedSwipeableMockProps = PropsWithChildren<{
  renderRightActions?: (
    progress: typeof shared,
    translation: typeof shared,
    swipeableMethods: SwipeableMethods,
  ) => ReactNode;
}>;

export default function ReanimatedSwipeableMock({
  children,
  renderRightActions,
}: ReanimatedSwipeableMockProps) {
  return (
    <View>
      {renderRightActions?.(shared, shared, methods)}
      {children}
    </View>
  );
}

import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { HostInstance } from 'react-native';

import { useCreateMenuStore } from '@/stores/create-menu';
import type { CreateMenuAnchor } from '@/stores/create-menu';

type MeasurableNode = Pick<HostInstance, 'measureInWindow'>;

export function measureFabSlot(
  node: MeasurableNode | null,
  onMeasured: (anchor: CreateMenuAnchor) => void,
) {
  if (!node) return;

  node.measureInWindow((x, y, width, height) => {
    onMeasured({ x, y, width, height });
  });
}

export function CreateFabSlot() {
  const slotRef = useRef<HostInstance>(null);

  const measure = useCallback(() => {
    measureFabSlot(slotRef.current, (anchor) => {
      useCreateMenuStore.getState().setAnchor(anchor);
    });
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(measure);

    return () => cancelAnimationFrame(frame);
  }, [measure]);

  return (
    <View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.slot}
    >
      <View
        collapsable={false}
        onLayout={measure}
        ref={slotRef}
        style={styles.placeholder}
        testID="create-fab-slot"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    alignSelf: 'center',
    width: 52,
    height: 52,
    marginTop: -12,
  },
});

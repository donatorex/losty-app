import type { PropsWithChildren } from 'react';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCreateMenuStore } from '@/stores/create-menu';

export function MenuDismissArea({ children }: PropsWithChildren) {
  const handleTouchStart = useCallback(() => {
    const menu = useCreateMenuStore.getState();
    if (menu.open) menu.closeMenu();
  }, []);

  return (
    <View onTouchStart={handleTouchStart} style={styles.root} testID="menu-dismiss-area">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, radii, shadows, typography } from '@/theme/tokens';

type FilterButtonProps = {
  activeGroupCount: number;
  onPress: () => void;
};

export function FilterButton({ activeGroupCount, onPress }: FilterButtonProps) {
  const label =
    activeGroupCount > 0 ? `Фильтры, активно ${activeGroupCount}` : 'Фильтры, фильтры не выбраны';

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <SymbolView name="slider.horizontal.3" size={20} tintColor={palette.ink['900']} />
      {activeGroupCount > 0 ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.badge}
        >
          <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.badgeText}>
            {activeGroupCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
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
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.brand['500'],
    borderWidth: 2,
    borderColor: palette.paper['0'],
    ...shadows['1'],
  },
  badgeText: {
    ...typography.caption2,
    color: palette.ink['900'],
    fontWeight: '800',
  },
});

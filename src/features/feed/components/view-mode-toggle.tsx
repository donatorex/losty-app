import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FeedView } from '@/stores/feed-ui';
import { palette, radii, shadows } from '@/theme/tokens';

const OPTIONS = [
  { value: 'list', label: 'Лента', icon: 'list.bullet' },
  { value: 'grid', label: 'Сетка', icon: 'square.grid.2x2' },
] as const;

type ViewModeToggleProps = {
  value: FeedView;
  onChange: (view: FeedView) => void;
};

export function ViewModeToggle({ value, onChange }: ViewModeToggleProps) {
  return (
    <View style={styles.container}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityLabel={option.label}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={2}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              pressed && !selected && styles.pressed,
            ]}
          >
            <SymbolView
              name={option.icon}
              size={17}
              tintColor={selected ? palette.ink['900'] : palette.ink['400']}
              weight="semibold"
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    padding: 2,
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
  },
  option: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  optionSelected: {
    backgroundColor: palette.paper['0'],
    ...shadows['1'],
  },
  pressed: {
    opacity: 0.7,
  },
});

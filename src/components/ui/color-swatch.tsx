import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import type { AnimalColor } from '@/features/posts/reference';
import { palette, radii, typography } from '@/theme/tokens';

type ColorSwatchProps = {
  color: AnimalColor;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ColorSwatch({ color, selected, onPress, style }: ColorSwatchProps) {
  return (
    <Pressable
      accessibilityLabel={color.name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.container, style, pressed && styles.pressed]}
    >
      <View style={[styles.ring, selected && styles.ringSelected]}>
        <View style={[styles.disc, { backgroundColor: color.hex }]} />
      </View>
      <Text
        maxFontSizeMultiplier={1.4}
        numberOfLines={2}
        style={[styles.label, selected && styles.labelSelected]}
      >
        {color.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 6,
    minWidth: 44,
    minHeight: 44,
    paddingVertical: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  ring: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringSelected: {
    borderColor: palette.ink['900'],
  },
  disc: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.paper.line,
  },
  label: {
    ...typography.caption2,
    color: palette.ink['600'],
    textAlign: 'center',
  },
  labelSelected: {
    color: palette.ink['900'],
    fontWeight: '600',
  },
});

import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, radii, shadows, typography } from '@/theme/tokens';

type ChipProps = {
  label: string;
  extra?: string;
  onPress: () => void;
  onRemove: () => void;
  removeAccessibilityLabel: string;
  accessibilityLabel?: string;
  selected?: boolean;
};

export function Chip({
  label,
  extra,
  onPress,
  onRemove,
  removeAccessibilityLabel,
  accessibilityLabel,
  selected = false,
}: ChipProps) {
  return (
    <View style={[styles.container, selected && styles.containerSelected]}>
      <Pressable
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 2 }}
        onPress={onPress}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <Text
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
          style={styles.label}
        >
          {label}
        </Text>
        {extra ? (
          <Text maxFontSizeMultiplier={1.4} style={styles.extra}>
            {extra}
          </Text>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityLabel={removeAccessibilityLabel}
        accessibilityRole="button"
        hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
        onPress={onRemove}
        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
      >
        <SymbolView name="xmark" size={11} tintColor={palette.ink['400']} weight="semibold" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 230,
    height: 32,
    paddingLeft: 11,
    borderRadius: radii.pill,
    backgroundColor: palette.glass.bg,
    borderWidth: 1,
    borderColor: palette.paper.line,
    ...shadows['1'],
  },
  containerSelected: {
    backgroundColor: palette.paper['0'],
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    height: 32,
    gap: 5,
  },
  label: {
    ...typography.footnote,
    flexShrink: 1,
    color: palette.ink['900'],
    fontWeight: '600',
  },
  extra: {
    ...typography.footnote,
    flexShrink: 0,
    color: palette.ink['600'],
    fontWeight: '800',
  },
  remove: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 32,
  },
  pressed: {
    opacity: 0.6,
  },
});

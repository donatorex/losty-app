import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { colors, radii } from '@/theme/tokens';

import { FieldError } from './field-error';

export type PetSex = 'male' | 'female';

const SEX_OPTIONS: readonly { value: PetSex; label: string }[] = [
  { value: 'male', label: 'Мальчик' },
  { value: 'female', label: 'Девочка' },
];

export type SexChipsProps = {
  value: PetSex | null;
  label?: string;
  error?: string;
  highlighted?: boolean;
  allowDeselect?: boolean;
  onChange: (sex: PetSex) => void;
  onDeselect?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  groupStyle?: StyleProp<ViewStyle>;
  groupTestID?: string;
};

export function SexChips({
  value,
  label = 'Пол',
  error,
  highlighted = false,
  allowDeselect = false,
  onChange,
  onDeselect,
  onLayout,
  groupStyle,
  groupTestID,
}: SexChipsProps) {
  const borderColor = (selected: boolean) =>
    error ? colors.danger : highlighted ? colors.brand : selected ? colors.brand : colors.border;

  const handlePress = (next: PetSex) => {
    if (allowDeselect && value === next) {
      onDeselect?.();
      return;
    }
    onChange(next);
  };

  return (
    <View onLayout={onLayout} style={groupStyle} testID={groupTestID}>
      <Text maxFontSizeMultiplier={1.4} style={[styles.label, styles.labelSpaced]}>
        {label}
      </Text>
      <View style={styles.chipRow}>
        {SEX_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityLabel={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              hitSlop={{ top: 2, bottom: 2 }}
              onPress={() => handlePress(option.value)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                { borderColor: borderColor(selected) },
                pressed && styles.pressed,
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.4}
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginLeft: 2,
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.125,
    color: colors.textMuted,
  },
  labelSpaced: {
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.brandTint,
  },
  chipText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextSelected: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});

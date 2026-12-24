import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { colors, palette } from '@/theme/tokens';

import { FieldError } from './field-error';

export type BreedSelectProps = {
  value: string | null;
  placeholder: string;
  label?: string;
  accessibilityLabel?: string;
  error?: string;
  highlighted?: boolean;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  groupStyle?: StyleProp<ViewStyle>;
  groupTestID?: string;
  buttonTestID?: string;
};

export function BreedSelect({
  value,
  placeholder,
  label = 'Порода',
  accessibilityLabel,
  error,
  highlighted = false,
  onPress,
  onLayout,
  groupStyle,
  groupTestID,
  buttonTestID,
}: BreedSelectProps) {
  const borderColor = error ? colors.danger : highlighted ? colors.brand : colors.border;

  return (
    <View onLayout={onLayout} style={groupStyle} testID={groupTestID}>
      <Text maxFontSizeMultiplier={1.4} style={[styles.label, styles.labelSpaced]}>
        {label}
      </Text>
      <Pressable
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityRole="button"
        accessibilityValue={{ text: value ?? placeholder }}
        onPress={onPress}
        style={({ pressed }) => [styles.select, { borderColor }, pressed && styles.pressed]}
        testID={buttonTestID}
      >
        <Text
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
          style={[styles.selectText, !value && styles.selectPlaceholder]}
        >
          {value ?? placeholder}
        </Text>
        <SymbolView
          name="chevron.down"
          size={17}
          tintColor={palette.ink['400']}
          weight="semibold"
        />
      </Pressable>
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
  select: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  selectText: {
    flex: 1,
    minWidth: 0,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.text,
  },
  selectPlaceholder: {
    fontWeight: '400',
    color: palette.ink['400'],
  },
  pressed: {
    opacity: 0.82,
  },
});

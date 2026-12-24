import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { MAX_COLORS } from '@/features/create/form-model';
import { ANIMAL_COLORS } from '@/features/posts/reference';
import { colors, palette, radii } from '@/theme/tokens';

import { FieldError } from './field-error';

const COLOR_LIMIT_MESSAGE_MS = 1900;
const COLOR_LIMIT_MESSAGE = 'Можно выбрать не больше 3 окрасов';

export type ColorChipsProps = {
  colorIds: number[];
  label?: string;
  hint?: string;
  error?: string;
  highlighted?: boolean;
  onToggle: (id: number) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  groupStyle?: StyleProp<ViewStyle>;
  groupTestID?: string;
};

export function ColorChips({
  colorIds,
  label = 'Окрас',
  hint = 'до 3',
  error,
  highlighted = false,
  onToggle,
  onLayout,
  groupStyle,
  groupTestID,
}: ColorChipsProps) {
  const [colorLimitVisible, setColorLimitVisible] = useState(false);
  const colorLimitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (colorLimitTimer.current) clearTimeout(colorLimitTimer.current);
    },
    [],
  );

  const borderColor = (selected: boolean) =>
    error ? colors.danger : highlighted ? colors.brand : selected ? colors.brand : colors.border;

  const handleColorPress = (id: number) => {
    if (colorIds.includes(id)) {
      onToggle(id);
      return;
    }

    if (colorIds.length >= MAX_COLORS) {
      setColorLimitVisible(true);
      if (colorLimitTimer.current) clearTimeout(colorLimitTimer.current);
      colorLimitTimer.current = setTimeout(() => {
        colorLimitTimer.current = null;
        setColorLimitVisible(false);
      }, COLOR_LIMIT_MESSAGE_MS);
      return;
    }

    onToggle(id);
  };

  return (
    <View onLayout={onLayout} style={groupStyle} testID={groupTestID}>
      <View style={styles.labelRow}>
        <Text maxFontSizeMultiplier={1.4} style={styles.label}>
          {label}
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
          {hint}
        </Text>
      </View>
      <View style={styles.colorRow}>
        {ANIMAL_COLORS.filter((color) => color.isActive).map((color) => {
          const selected = colorIds.includes(color.id);
          return (
            <Pressable
              key={color.id}
              accessibilityLabel={color.name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              hitSlop={{ top: 2, bottom: 2 }}
              onPress={() => handleColorPress(color.id)}
              style={({ pressed }) => [
                styles.colorChip,
                selected && styles.colorChipSelected,
                { borderColor: borderColor(selected) },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: color.hex }]} />
              <Text
                maxFontSizeMultiplier={1.4}
                style={[styles.colorChipText, selected && styles.colorChipTextSelected]}
              >
                {color.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {colorLimitVisible ? (
        <View accessibilityRole="alert" style={styles.limitMessage} testID="color-limit-message">
          <Text maxFontSizeMultiplier={1.4} style={styles.limitText}>
            {COLOR_LIMIT_MESSAGE}
          </Text>
        </View>
      ) : null}
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  label: {
    marginLeft: 2,
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.125,
    color: colors.textMuted,
  },
  hint: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    color: palette.ink['400'],
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  colorChip: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  colorChipSelected: {
    backgroundColor: colors.brandTint,
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.paper.line,
  },
  colorChipText: {
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.text,
  },
  colorChipTextSelected: {
    fontWeight: '700',
  },
  limitMessage: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: palette.ink['900'],
  },
  limitText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '600',
    color: palette.paper['0'],
  },
  pressed: {
    opacity: 0.82,
  },
});

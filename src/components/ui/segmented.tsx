import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { palette, radii, shadows, typography } from '@/theme/tokens';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  accessibilityLabel?: string;
  dotColor?: string;
};

type SegmentedProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'glass' | 'flat';
  stretch?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  variant = 'glass',
  stretch = false,
  disabled = false,
  style,
}: SegmentedProps<T>) {
  return (
    <View style={[styles.container, styles[variant], stretch && styles.stretch, style]}>
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            hitSlop={6}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              stretch && styles.segmentStretch,
              selected && styles.segmentSelected,
              pressed && !selected && styles.segmentPressed,
            ]}
          >
            {option.dotColor ? (
              <View style={[styles.dot, { backgroundColor: option.dotColor }]} />
            ) : null}
            <Text
              maxFontSizeMultiplier={1.4}
              numberOfLines={1}
              style={[styles.label, selected && styles.labelSelected]}
            >
              {option.label}
            </Text>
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
    alignSelf: 'flex-start',
    gap: 2,
    padding: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  glass: {
    backgroundColor: palette.glass.bg,
    borderColor: palette.glass.line,
    ...shadows['1'],
  },
  flat: {
    backgroundColor: palette.paper['100'],
  },
  stretch: {
    alignSelf: 'stretch',
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  segmentStretch: {
    flex: 1,
  },
  segmentSelected: {
    backgroundColor: palette.paper['0'],
    ...shadows['1'],
  },
  segmentPressed: {
    opacity: 0.72,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
  },
  label: {
    ...typography.footnote,
    color: palette.ink['600'],
    fontWeight: '600',
  },
  labelSelected: {
    color: palette.ink['900'],
  },
});

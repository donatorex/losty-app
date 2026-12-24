import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import {
  formatEventDate,
  formatEventTime,
  formatHumanEventDate,
} from '@/features/create/date-time';
import { colors, palette } from '@/theme/tokens';

import { DatePickerSheet } from './date-picker-sheet';
import { FieldError } from './field-error';
import { TimePickerSheet } from './time-picker-sheet';

type OpenPicker = 'date' | 'time' | null;

export type DateTimeFieldProps = {
  eventAt: string;
  onChange: (iso: string) => void;
  variant?: 'compact' | 'stacked';
  error?: string;
  highlighted?: boolean;
  onFieldLayout?: (field: 'time', y: number) => void;
  now?: Date;
};

export function DateTimeField({
  eventAt,
  onChange,
  variant = 'compact',
  error,
  highlighted = false,
  onFieldLayout,
  now,
}: DateTimeFieldProps) {
  const [openPicker, setOpenPicker] = useState<OpenPicker>(null);
  const stacked = variant === 'stacked';

  const dateLabel = stacked ? formatHumanEventDate(eventAt, now) : formatEventDate(eventAt);
  const timeLabel = formatEventTime(eventAt);
  const borderColor = error ? colors.danger : highlighted ? colors.brand : colors.border;

  const handleDateApply = useCallback(
    (iso: string) => {
      onChange(iso);
      setOpenPicker(null);
    },
    [onChange],
  );

  const handleTimeApply = useCallback(
    (iso: string) => {
      onChange(iso);
      setOpenPicker(null);
    },
    [onChange],
  );

  const closePicker = useCallback(() => setOpenPicker(null), []);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onFieldLayout?.('time', event.nativeEvent.layout.y);
    },
    [onFieldLayout],
  );

  return (
    <View onLayout={handleLayout} style={styles.root} testID="date-time-field">
      <View style={stacked ? styles.stack : styles.row}>
        <Pressable
          accessibilityLabel="Дата"
          accessibilityRole="button"
          accessibilityValue={{ text: dateLabel }}
          onPress={() => setOpenPicker('date')}
          style={({ pressed }) => [
            stacked ? styles.fieldStacked : styles.field,
            { borderColor },
            pressed && styles.pressed,
          ]}
          testID="date-time-date"
        >
          {stacked ? (
            <View style={styles.iconCircle}>
              <SymbolView
                name="calendar"
                size={19}
                tintColor={palette.ink['600']}
                weight="semibold"
              />
            </View>
          ) : (
            <SymbolView
              name="calendar"
              size={16}
              tintColor={palette.ink['600']}
              weight="semibold"
            />
          )}
          <View style={styles.copy}>
            <Text maxFontSizeMultiplier={1.4} style={styles.caption}>
              Дата
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              numberOfLines={1}
              style={stacked ? styles.valueStacked : styles.value}
            >
              {dateLabel}
            </Text>
          </View>
          <SymbolView
            name="chevron.right"
            size={stacked ? 17 : 14}
            tintColor={palette.ink['400']}
            weight="semibold"
          />
        </Pressable>

        <Pressable
          accessibilityLabel="Время"
          accessibilityRole="button"
          accessibilityValue={{ text: timeLabel }}
          onPress={() => setOpenPicker('time')}
          style={({ pressed }) => [
            stacked ? styles.fieldStacked : styles.field,
            { borderColor },
            pressed && styles.pressed,
          ]}
          testID="date-time-time"
        >
          {stacked ? (
            <View style={styles.iconCircle}>
              <SymbolView name="clock" size={19} tintColor={palette.ink['600']} weight="semibold" />
            </View>
          ) : (
            <SymbolView name="clock" size={16} tintColor={palette.ink['600']} weight="semibold" />
          )}
          <View style={styles.copy}>
            <Text maxFontSizeMultiplier={1.4} style={styles.caption}>
              Время
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              numberOfLines={1}
              style={stacked ? styles.valueStacked : styles.value}
            >
              {timeLabel}
            </Text>
          </View>
          <SymbolView
            name="chevron.right"
            size={stacked ? 17 : 14}
            tintColor={palette.ink['400']}
            weight="semibold"
          />
        </Pressable>
      </View>

      {error ? <FieldError message={error} /> : null}

      <DatePickerSheet
        eventAt={eventAt}
        now={now}
        onApply={handleDateApply}
        onClose={closePicker}
        visible={openPicker === 'date'}
      />
      <TimePickerSheet
        eventAt={eventAt}
        now={now}
        onApply={handleTimeApply}
        onClose={closePicker}
        visible={openPicker === 'time'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  stack: {
    flexDirection: 'column',
    gap: 10,
  },
  field: {
    flex: 1,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  fieldStacked: {
    width: '100%',
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.82,
  },
  iconCircle: {
    width: 40,
    height: 40,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: palette.paper['100'],
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  caption: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  value: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
  valueStacked: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.25,
    color: colors.text,
  },
});

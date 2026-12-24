import DateTimePicker from '@react-native-community/datetimepicker';
import type {
  DateTimePickerChangeEvent,
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  combineLocalDateTime,
  isFutureDateTime,
  localDateValue,
  localTimeValue,
  parseLocalDate,
} from '@/features/create/date-time';
import { colors, radii } from '@/theme/tokens';

import { FieldError } from './field-error';
import { WizardSheet } from './wizard-sheet';

type TimePickerSheetProps = {
  visible: boolean;
  eventAt: string;
  now?: Date;
  onApply: (iso: string) => void;
  onClose: () => void;
};

function resolveLocalDate(value: Date): Date {
  return parseLocalDate(localDateValue(value)) ?? value;
}

function resolveEventDate(eventAt: string, fallback: Date): Date {
  const parsed = new Date(eventAt);
  if (Number.isFinite(parsed.getTime())) return resolveLocalDate(parsed);
  return resolveLocalDate(fallback);
}

function resolveInitialDateTime(eventAt: string, fallback: Date): Date {
  const base = resolveEventDate(eventAt, fallback);
  const parsed = new Date(eventAt);
  const source = Number.isFinite(parsed.getTime()) ? parsed : fallback;
  return (
    combineLocalDateTime(localDateValue(base), localTimeValue(source)) ??
    parseLocalDate(localDateValue(source)) ??
    base
  );
}

export function TimePickerSheet({ visible, eventAt, now, onApply, onClose }: TimePickerSheetProps) {
  const [draftDateTime, setDraftDateTime] = useState<Date>(() =>
    resolveInitialDateTime(eventAt, now ?? new Date()),
  );
  const [pickerError, setPickerError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftDateTime(resolveInitialDateTime(eventAt, now ?? new Date()));
    setPickerError(null);
  }, [eventAt, now, visible]);
  const applyDraftTime = useCallback(
    (date: Date) => {
      const base = resolveEventDate(eventAt, now ?? new Date());
      const next =
        combineLocalDateTime(localDateValue(base), localTimeValue(date)) ?? resolveLocalDate(date);
      setDraftDateTime(next);
      setPickerError(null);
    },
    [eventAt, now],
  );

  const handleValueChange = useCallback(
    (_event: DateTimePickerChangeEvent, date: Date) => {
      applyDraftTime(date);
    },
    [applyDraftTime],
  );

  const handleChange = useCallback(
    (event: DateTimePickerEvent, date?: Date) => {
      if (event.type !== 'set' || !date) return;
      applyDraftTime(date);
    },
    [applyDraftTime],
  );

  const handleApply = useCallback(() => {
    const currentNow = now ?? new Date();
    const base = resolveEventDate(eventAt, currentNow);
    const combined = combineLocalDateTime(localDateValue(base), localTimeValue(draftDateTime));
    if (!combined) return;

    if (isFutureDateTime(combined, currentNow)) {
      setPickerError('Время не может быть в будущем');
      return;
    }

    onApply(combined.toISOString());
  }, [draftDateTime, eventAt, now, onApply]);

  return (
    <WizardSheet onClose={onClose} testID="time-picker-sheet" visible={visible}>
      <View style={styles.picker}>
        <DateTimePicker
          accentColor={colors.brand}
          display="spinner"
          locale="ru-RU"
          mode="time"
          onChange={handleChange}
          onValueChange={handleValueChange}
          themeVariant="light"
          value={draftDateTime}
        />
      </View>
      {pickerError ? <FieldError message={pickerError} /> : null}
      <Pressable
        accessibilityRole="button"
        onPress={handleApply}
        style={({ pressed }) => [styles.apply, pressed && styles.applyPressed]}
        testID="time-picker-done"
      >
        <Text maxFontSizeMultiplier={1.3} style={styles.applyText}>
          Готово
        </Text>
      </Pressable>
    </WizardSheet>
  );
}

const styles = StyleSheet.create({
  picker: {
    marginBottom: 12,
  },
  apply: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  applyPressed: {
    backgroundColor: colors.brandPressed,
  },
  applyText: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text,
  },
});

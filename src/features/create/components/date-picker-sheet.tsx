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

import { WizardSheet } from './wizard-sheet';

type DatePickerSheetProps = {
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

export function DatePickerSheet({ visible, eventAt, now, onApply, onClose }: DatePickerSheetProps) {
  const [draftDate, setDraftDate] = useState<Date>(() =>
    resolveEventDate(eventAt, now ?? new Date()),
  );

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftDate(resolveEventDate(eventAt, now ?? new Date()));
  }, [eventAt, now, visible]);

  const applyDraftDate = useCallback((date: Date) => {
    setDraftDate(resolveLocalDate(date));
  }, []);

  const handleValueChange = useCallback(
    (_event: DateTimePickerChangeEvent, date: Date) => {
      applyDraftDate(date);
    },
    [applyDraftDate],
  );

  const handleChange = useCallback(
    (event: DateTimePickerEvent, date?: Date) => {
      if (event.type !== 'set' || !date) return;
      applyDraftDate(date);
    },
    [applyDraftDate],
  );

  const handleApply = useCallback(() => {
    const currentNow = now ?? new Date();
    const currentEvent = new Date(eventAt);
    const hasTime = Number.isFinite(currentEvent.getTime());
    const time = hasTime ? localTimeValue(currentEvent) : localTimeValue(currentNow);
    const combined = combineLocalDateTime(localDateValue(draftDate), time);
    if (!combined) return;

    let next = combined;
    if (isFutureDateTime(combined, currentNow)) {
      next =
        combineLocalDateTime(localDateValue(currentNow), localTimeValue(currentNow)) ?? currentNow;
    }

    onApply(next.toISOString());
  }, [draftDate, eventAt, now, onApply]);

  return (
    <WizardSheet onClose={onClose} testID="date-picker-sheet" visible={visible}>
      <View style={styles.picker}>
        <DateTimePicker
          accentColor={colors.brand}
          display="inline"
          locale="ru-RU"
          maximumDate={now ?? new Date()}
          mode="date"
          onChange={handleChange}
          onValueChange={handleValueChange}
          themeVariant="light"
          value={draftDate}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={handleApply}
        style={({ pressed }) => [styles.apply, pressed && styles.applyPressed]}
        testID="date-picker-done"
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

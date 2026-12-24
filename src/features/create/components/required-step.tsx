import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_COLORS } from '@/features/create/lost-form';
import type { LostFieldError, LostFieldErrorField } from '@/features/create/validation';
import { BreedPicker } from '@/features/posts/components/breed-picker';
import { ANIMAL_COLORS, getBreedById } from '@/features/posts/reference';
import type { Species } from '@/features/posts/reference';
import { colors, palette, radii } from '@/theme/tokens';

import { DateTimeField } from './date-time-field';
import { FieldError } from './field-error';
import { WizardStepIntro } from './wizard-screen';

const COLOR_LIMIT_MESSAGE_MS = 1900;
const COLOR_LIMIT_MESSAGE = 'Можно выбрать не больше 3 окрасов';

const SEX_OPTIONS: readonly { value: 'male' | 'female'; label: string }[] = [
  { value: 'male', label: 'Мальчик' },
  { value: 'female', label: 'Девочка' },
];

export type RequiredStepProps = {
  species: Species | null;
  breedId: number | null;
  sex: 'male' | 'female' | null;
  colorIds: number[];
  eventAt: string;
  error: LostFieldError | null;
  highlightedField: LostFieldErrorField | null;
  onChangeBreedId: (id: number | null) => void;
  onChangeSex: (sex: 'male' | 'female') => void;
  onToggleColor: (id: number) => void;
  onChangeEventAt: (iso: string) => void;
  onFieldLayout: (field: LostFieldErrorField, y: number) => void;
};

export function RequiredStep({
  species,
  breedId,
  sex,
  colorIds,
  eventAt,
  error,
  highlightedField,
  onChangeBreedId,
  onChangeSex,
  onToggleColor,
  onChangeEventAt,
  onFieldLayout,
}: RequiredStepProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [breedOpen, setBreedOpen] = useState(false);
  const [colorLimitVisible, setColorLimitVisible] = useState(false);
  const colorLimitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (colorLimitTimer.current) clearTimeout(colorLimitTimer.current);
    },
    [],
  );

  const breedError = error?.field === 'breed' ? error.message : undefined;
  const sexError = error?.field === 'sex' ? error.message : undefined;
  const colorsError = error?.field === 'colors' ? error.message : undefined;
  const timeError = error?.field === 'time' ? error.message : undefined;

  const breedName = breedId !== null ? (getBreedById(breedId)?.name ?? null) : null;
  const breedBorderColor = breedError
    ? colors.danger
    : highlightedField === 'breed'
      ? colors.brand
      : colors.border;

  const closeBreed = useCallback(() => setBreedOpen(false), []);

  const handleBreedSelect = useCallback(
    (nextBreedId: number | null) => {
      if (nextBreedId !== null) onChangeBreedId(nextBreedId);
      setBreedOpen(false);
    },
    [onChangeBreedId],
  );

  const handleColorPress = useCallback(
    (id: number) => {
      if (colorIds.includes(id)) {
        onToggleColor(id);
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

      onToggleColor(id);
    },
    [colorIds, onToggleColor],
  );

  const sexBorderColor = (selected: boolean) =>
    sexError
      ? colors.danger
      : highlightedField === 'sex'
        ? colors.brand
        : selected
          ? colors.brand
          : colors.border;

  const colorBorderColor = (selected: boolean) =>
    colorsError
      ? colors.danger
      : highlightedField === 'colors'
        ? colors.brand
        : selected
          ? colors.brand
          : colors.border;

  return (
    <View testID="required-step">
      <WizardStepIntro
        subtitle="Порода, пол, окрас и время пропажи – эта информация поможет быстрее найти вашего питомца"
        title="Расскажите о питомце"
      />

      <View
        onLayout={(event) => onFieldLayout('breed', event.nativeEvent.layout.y)}
        style={styles.group}
        testID="required-field-breed"
      >
        <Text maxFontSizeMultiplier={1.4} style={[styles.label, styles.labelSpaced]}>
          Порода
        </Text>
        <Pressable
          accessibilityLabel="Порода"
          accessibilityRole="button"
          accessibilityValue={{ text: breedName ?? 'Выберите породу' }}
          onPress={() => setBreedOpen(true)}
          style={({ pressed }) => [
            styles.select,
            { borderColor: breedBorderColor },
            pressed && styles.pressed,
          ]}
          testID="required-breed-button"
        >
          <Text
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
            style={[styles.selectText, !breedName && styles.selectPlaceholder]}
          >
            {breedName ?? 'Выберите породу'}
          </Text>
          <SymbolView
            name="chevron.down"
            size={17}
            tintColor={palette.ink['400']}
            weight="semibold"
          />
        </Pressable>
        {breedError ? <FieldError message={breedError} /> : null}
      </View>

      <View
        onLayout={(event) => onFieldLayout('sex', event.nativeEvent.layout.y)}
        style={styles.group}
        testID="required-field-sex"
      >
        <Text maxFontSizeMultiplier={1.4} style={[styles.label, styles.labelSpaced]}>
          Пол
        </Text>
        <View style={styles.chipRow}>
          {SEX_OPTIONS.map((option) => {
            const selected = sex === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                hitSlop={{ top: 2, bottom: 2 }}
                onPress={() => onChangeSex(option.value)}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipSelected,
                  { borderColor: sexBorderColor(selected) },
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
        {sexError ? <FieldError message={sexError} /> : null}
      </View>

      <View
        onLayout={(event) => onFieldLayout('colors', event.nativeEvent.layout.y)}
        style={styles.group}
        testID="required-field-colors"
      >
        <View style={styles.labelRow}>
          <Text maxFontSizeMultiplier={1.4} style={styles.label}>
            Окрас
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
            до 3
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
                  { borderColor: colorBorderColor(selected) },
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
        {colorsError ? <FieldError message={colorsError} /> : null}
      </View>

      <View
        onLayout={(event) => onFieldLayout('time', event.nativeEvent.layout.y)}
        style={styles.timeGroup}
        testID="required-field-time"
      >
        <Text maxFontSizeMultiplier={1.4} style={[styles.label, styles.labelSpaced]}>
          Дата и время пропажи
        </Text>
        <DateTimeField
          error={timeError}
          eventAt={eventAt}
          highlighted={highlightedField === 'time'}
          onChange={onChangeEventAt}
        />
      </View>

      {breedOpen ? (
        <Modal
          animationType={reducedMotion ? 'none' : 'slide'}
          onRequestClose={closeBreed}
          presentationStyle="fullScreen"
          testID="breed-picker-modal"
          visible
        >
          <View
            style={[styles.breedModal, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
          >
            <BreedPicker
              backAccessibilityLabel="Назад"
              onBack={closeBreed}
              onSelect={handleBreedSelect}
              selectedBreedId={breedId}
              showAnyOption={false}
              species={species ?? 'cat'}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: 20,
  },
  timeGroup: {
    marginBottom: 0,
  },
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
  labelSpaced: {
    marginBottom: 6,
  },
  hint: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    color: palette.ink['400'],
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
  breedModal: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

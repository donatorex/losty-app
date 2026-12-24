import { useCallback, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LostFieldError, LostFieldErrorField } from '@/features/create/validation';
import { BreedPicker } from '@/features/posts/components/breed-picker';
import { getBreedById } from '@/features/posts/reference';
import type { Species } from '@/features/posts/reference';
import { colors } from '@/theme/tokens';

import { BreedSelect } from './breed-select';
import { ColorChips } from './color-chips';
import { DateTimeField } from './date-time-field';
import { SexChips } from './sex-chips';
import { WizardStepIntro } from './wizard-screen';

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

  const breedError = error?.field === 'breed' ? error.message : undefined;
  const sexError = error?.field === 'sex' ? error.message : undefined;
  const colorsError = error?.field === 'colors' ? error.message : undefined;
  const timeError = error?.field === 'time' ? error.message : undefined;

  const breedName = breedId !== null ? (getBreedById(breedId)?.name ?? null) : null;

  const closeBreed = useCallback(() => setBreedOpen(false), []);

  const handleBreedSelect = useCallback(
    (nextBreedId: number | null) => {
      if (nextBreedId !== null) onChangeBreedId(nextBreedId);
      setBreedOpen(false);
    },
    [onChangeBreedId],
  );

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
        <BreedSelect
          buttonTestID="required-breed-button"
          error={breedError}
          highlighted={highlightedField === 'breed'}
          onPress={() => setBreedOpen(true)}
          placeholder="Выберите породу"
          value={breedName}
        />
      </View>

      <View
        onLayout={(event) => onFieldLayout('sex', event.nativeEvent.layout.y)}
        style={styles.group}
        testID="required-field-sex"
      >
        <SexChips
          error={sexError}
          highlighted={highlightedField === 'sex'}
          onChange={onChangeSex}
          value={sex}
        />
      </View>

      <View
        onLayout={(event) => onFieldLayout('colors', event.nativeEvent.layout.y)}
        style={styles.group}
        testID="required-field-colors"
      >
        <ColorChips
          colorIds={colorIds}
          error={colorsError}
          highlighted={highlightedField === 'colors'}
          onToggle={onToggleColor}
        />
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
  breedModal: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

import { useCallback, useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_DESCRIPTION, MAX_MARKS, MAX_MICROCHIP } from '@/features/create/form-model';
import { BreedPicker } from '@/features/posts/components/breed-picker';
import { getBreedById } from '@/features/posts/reference';
import type { Species } from '@/features/posts/reference';
import { colors, palette } from '@/theme/tokens';

import { BreedSelect } from './breed-select';
import { ColorChips } from './color-chips';
import { SexChips } from './sex-chips';
import { WizardStepIntro } from './wizard-screen';

type OptionalFieldKey = 'marks' | 'microchip' | 'description';

export type FoundOptionalStepProps = {
  species: Species | null;
  breedId: number | null;
  sex: 'male' | 'female' | null;
  colorIds: number[];
  marks: string;
  microchip: string;
  description: string;
  onChangeBreedId: (id: number | null) => void;
  onToggleSex: (sex: 'male' | 'female') => void;
  onToggleColor: (id: number) => void;
  onChangeMarks: (value: string) => void;
  onChangeMicrochip: (value: string) => void;
  onChangeDescription: (value: string) => void;
};

export function FoundOptionalStep({
  species,
  breedId,
  sex,
  colorIds,
  marks,
  microchip,
  description,
  onChangeBreedId,
  onToggleSex,
  onToggleColor,
  onChangeMarks,
  onChangeMicrochip,
  onChangeDescription,
}: FoundOptionalStepProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [breedOpen, setBreedOpen] = useState(false);
  const [focused, setFocused] = useState<OptionalFieldKey | null>(null);

  const breedName = breedId !== null ? (getBreedById(breedId)?.name ?? null) : null;

  const closeBreed = useCallback(() => setBreedOpen(false), []);

  const handleBreedSelect = useCallback(
    (nextBreedId: number | null) => {
      onChangeBreedId(nextBreedId);
      setBreedOpen(false);
    },
    [onChangeBreedId],
  );

  const handleSexDeselect = useCallback(() => {
    if (sex) onToggleSex(sex);
  }, [onToggleSex, sex]);

  const fieldBorder = (field: OptionalFieldKey) => (focused === field ? styles.inputFocused : null);

  return (
    <View testID="found-optional-step">
      <WizardStepIntro
        subtitle="Любая дополнительная информация поможет быстрее найти хозяина животного"
        title="Добавьте, что знаете"
      />
      <View style={styles.form}>
        <BreedSelect
          buttonTestID="found-optional-breed-button"
          onPress={() => setBreedOpen(true)}
          placeholder="Не знаю"
          value={breedName}
        />

        <SexChips allowDeselect onChange={onToggleSex} onDeselect={handleSexDeselect} value={sex} />

        <ColorChips colorIds={colorIds} onToggle={onToggleColor} />

        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text maxFontSizeMultiplier={1.4} style={styles.label}>
              Особые приметы
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              style={styles.counter}
              testID="found-optional-marks-counter"
            >
              {`${marks.length}/${MAX_MARKS}`}
            </Text>
          </View>
          <TextInput
            accessibilityLabel="Особые приметы"
            rejectResponderTermination={false}
            maxFontSizeMultiplier={1.4}
            maxLength={MAX_MARKS}
            multiline
            onBlur={() => setFocused(null)}
            onChangeText={onChangeMarks}
            onFocus={() => setFocused('marks')}
            placeholder="Ошейник, окрас лап, поведение"
            placeholderTextColor={palette.ink['400']}
            selectionColor={colors.brand}
            style={[styles.input, styles.area, fieldBorder('marks')]}
            testID="found-optional-marks"
            textAlignVertical="top"
            value={marks}
          />
        </View>

        <View style={styles.field}>
          <Text maxFontSizeMultiplier={1.4} style={styles.label}>
            Микрочип
          </Text>
          <TextInput
            accessibilityLabel="Микрочип"
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="numeric"
            keyboardType="number-pad"
            rejectResponderTermination={false}
            maxFontSizeMultiplier={1.4}
            maxLength={MAX_MICROCHIP}
            onBlur={() => setFocused(null)}
            onChangeText={onChangeMicrochip}
            onFocus={() => setFocused('microchip')}
            placeholder="Номер чипа"
            placeholderTextColor={palette.ink['400']}
            selectionColor={colors.brand}
            style={[styles.input, fieldBorder('microchip')]}
            testID="found-optional-microchip"
            value={microchip}
          />
        </View>

        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text maxFontSizeMultiplier={1.4} style={styles.label}>
              Описание
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              style={styles.counter}
              testID="found-optional-description-counter"
            >
              {`${description.length}/${MAX_DESCRIPTION}`}
            </Text>
          </View>
          <TextInput
            accessibilityLabel="Описание"
            rejectResponderTermination={false}
            maxFontSizeMultiplier={1.4}
            maxLength={MAX_DESCRIPTION}
            multiline
            onBlur={() => setFocused(null)}
            onChangeText={onChangeDescription}
            onFocus={() => setFocused('description')}
            placeholder="Что важно знать о животном"
            placeholderTextColor={palette.ink['400']}
            selectionColor={colors.brand}
            style={[styles.input, styles.area, fieldBorder('description')]}
            testID="found-optional-description"
            textAlignVertical="top"
            value={description}
          />
        </View>
      </View>

      {breedOpen ? (
        <Modal
          animationType={reducedMotion ? 'none' : 'slide'}
          onRequestClose={closeBreed}
          presentationStyle="fullScreen"
          testID="found-breed-picker-modal"
          visible
        >
          <View
            style={[styles.breedModal, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
          >
            <BreedPicker
              backAccessibilityLabel="Назад"
              noneOptionLabel="Не указывать"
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
  form: {
    gap: 18,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
  },
  label: {
    marginLeft: 2,
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.125,
    color: colors.textMuted,
  },
  counter: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '400',
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
  input: {
    height: 50,
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.text,
  },
  inputFocused: {
    borderColor: colors.brand,
  },
  area: {
    height: 'auto',
    minHeight: 96,
    paddingTop: 10,
    paddingBottom: 10,
  },
  breedModal: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

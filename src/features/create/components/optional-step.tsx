import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { MAX_DESCRIPTION, MAX_MARKS, MAX_MICROCHIP } from '@/features/create/form-model';
import { formatRewardValue, MAX_REWARD_DIGITS } from '@/features/create/lost-form';
import { colors, palette } from '@/theme/tokens';

import { WizardStepIntro } from './wizard-screen';

type OptionalFieldKey = 'marks' | 'description' | 'microchip' | 'reward';

export type OptionalStepProps = {
  marks: string;
  description: string;
  microchip: string;
  reward: string;
  onChangeMarks: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeMicrochip: (value: string) => void;
  onChangeReward: (value: string) => void;
};

export function OptionalStep({
  marks,
  description,
  microchip,
  reward,
  onChangeMarks,
  onChangeDescription,
  onChangeMicrochip,
  onChangeReward,
}: OptionalStepProps) {
  const [focused, setFocused] = useState<OptionalFieldKey | null>(null);

  const fieldBorder = (field: OptionalFieldKey) => (focused === field ? styles.inputFocused : null);

  return (
    <View testID="optional-step">
      <WizardStepIntro
        title="Добавьте детали"
        subtitle="Укажите опциональные данные или оставьте поля пустыми"
      />
      <View style={styles.form}>
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text maxFontSizeMultiplier={1.4} style={styles.label}>
              Особые приметы
            </Text>
            <Text
              maxFontSizeMultiplier={1.4}
              style={styles.counter}
              testID="optional-marks-counter"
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
            placeholder="Ошейник, необычный окрас, шрамы"
            placeholderTextColor={palette.ink['400']}
            selectionColor={colors.brand}
            style={[styles.input, styles.area, fieldBorder('marks')]}
            testID="optional-marks"
            textAlignVertical="top"
            value={marks}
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
              testID="optional-description-counter"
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
            placeholder="Что важно знать о питомце"
            placeholderTextColor={palette.ink['400']}
            selectionColor={colors.brand}
            style={[styles.input, styles.area, fieldBorder('description')]}
            testID="optional-description"
            textAlignVertical="top"
            value={description}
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
            testID="optional-microchip"
            value={microchip}
          />
        </View>

        <View style={styles.field}>
          <Text maxFontSizeMultiplier={1.4} style={styles.label}>
            Вознаграждение (по желанию)
          </Text>
          <View style={styles.rewardWrap}>
            <TextInput
              accessibilityLabel="Вознаграждение (по желанию)"
              autoCapitalize="none"
              autoCorrect={false}
              inputMode="numeric"
              keyboardType="number-pad"
              rejectResponderTermination={false}
              maxFontSizeMultiplier={1.4}
              maxLength={MAX_REWARD_DIGITS + 2}
              onBlur={() => setFocused(null)}
              onChangeText={onChangeReward}
              onFocus={() => setFocused('reward')}
              placeholder="Например, 50 000"
              placeholderTextColor={palette.ink['400']}
              selectionColor={colors.brand}
              style={[styles.input, styles.rewardInput, fieldBorder('reward')]}
              testID="optional-reward"
              value={formatRewardValue(reward)}
            />
            <View pointerEvents="none" style={styles.rewardSuffix}>
              <Text accessible={false} maxFontSizeMultiplier={1.4} style={styles.rewardCurrency}>
                ₸
              </Text>
            </View>
          </View>
        </View>
      </View>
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
  rewardWrap: {
    position: 'relative',
  },
  rewardInput: {
    paddingRight: 34,
    fontVariant: ['tabular-nums'],
  },
  rewardSuffix: {
    position: 'absolute',
    top: 0,
    right: 13,
    bottom: 0,
    justifyContent: 'center',
  },
  rewardCurrency: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },
});

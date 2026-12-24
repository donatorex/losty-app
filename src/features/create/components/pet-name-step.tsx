import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MAX_PET_NAME } from '@/features/create/lost-form';
import { colors, palette } from '@/theme/tokens';

import { FieldError } from './field-error';
import { WizardStepIntro } from './wizard-screen';

type PetNameStepProps = {
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  highlighted?: boolean;
  onFieldLayout?: (field: 'petName', y: number) => void;
};

export function PetNameStep({
  value,
  onChangeText,
  error,
  highlighted = false,
  onFieldLayout,
}: PetNameStepProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused || highlighted ? colors.brand : colors.border;

  return (
    <View testID="pet-name-step">
      <WizardStepIntro
        title="Как зовут питомца?"
        subtitle="Кличка поможет быстрее узнать его в объявлениях."
      />
      <View
        onLayout={(event) => onFieldLayout?.('petName', event.nativeEvent.layout.y)}
        style={styles.field}
        testID="pet-name-field"
      >
        <TextInput
          accessibilityLabel="Кличка"
          autoCapitalize="words"
          autoComplete="off"
          autoCorrect={false}
          rejectResponderTermination={false}
          maxFontSizeMultiplier={1.4}
          maxLength={MAX_PET_NAME}
          onBlur={() => setFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          placeholder="Например, Бусинка"
          placeholderTextColor={palette.ink['400']}
          selectionColor={colors.brand}
          style={[styles.input, { borderColor }]}
          testID="pet-name-input"
          value={value}
        />
        {error ? <FieldError message={error} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginTop: 6,
  },
  input: {
    height: 64,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: colors.surface,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: -0.3,
    color: colors.text,
  },
});

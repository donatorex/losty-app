import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { CreateFormContacts } from '@/features/create/form-model';
import { colors, palette } from '@/theme/tokens';

import { FieldError } from './field-error';
import { WizardStepIntro } from './wizard-screen';

export type ContactsStepProps = {
  contacts: CreateFormContacts;
  error?: string;
  highlighted?: boolean;
  onChangeContact: (field: keyof CreateFormContacts, value: string) => void;
  onFillFromProfile: () => void;
  onFieldLayout?: (field: 'contacts', y: number) => void;
};

const CONTACT_FIELDS: readonly {
  field: keyof CreateFormContacts;
  label: string;
  placeholder: string;
  type: 'phone' | 'telegram';
}[] = [
  { field: 'phone', label: 'Телефон', placeholder: '+7 (777) 000-00-00', type: 'phone' },
  { field: 'whatsapp', label: 'WhatsApp', placeholder: '+7 (777) 000-00-00', type: 'phone' },
  { field: 'telegram', label: 'Telegram', placeholder: '@username', type: 'telegram' },
];

export function ContactsStep({
  contacts,
  error,
  highlighted = false,
  onChangeContact,
  onFillFromProfile,
  onFieldLayout,
}: ContactsStepProps) {
  const [focusedField, setFocusedField] = useState<keyof CreateFormContacts | null>(null);

  return (
    <View
      onLayout={(event) => onFieldLayout?.('contacts', event.nativeEvent.layout.y)}
      testID="contacts-step"
    >
      <WizardStepIntro
        title="Как с вами связаться?"
        subtitle="Укажите ваши контактные данные. Или оставьте поля пустыми – вам всегда смогут написать в директе"
      />
      <View style={styles.fields}>
        {CONTACT_FIELDS.map(({ field, label, placeholder, type }) => {
          const borderColor = error
            ? colors.danger
            : focusedField === field || highlighted
              ? colors.brand
              : colors.border;
          const isPhone = type === 'phone';

          return (
            <View key={field} style={styles.field}>
              <Text maxFontSizeMultiplier={1.4} style={styles.label}>
                {label}
              </Text>
              <TextInput
                accessibilityLabel={label}
                autoCapitalize={isPhone ? undefined : 'none'}
                autoComplete={isPhone ? 'tel' : 'off'}
                autoCorrect={false}
                inputMode={isPhone ? 'tel' : undefined}
                keyboardType={isPhone ? 'phone-pad' : undefined}
                rejectResponderTermination={false}
                maxFontSizeMultiplier={1.4}
                multiline={false}
                numberOfLines={1}
                onBlur={() => setFocusedField(null)}
                onChangeText={(value) => onChangeContact(field, value)}
                onFocus={() => setFocusedField(field)}
                placeholder={placeholder}
                placeholderTextColor={palette.ink['400']}
                selectionColor={colors.brand}
                style={[
                  styles.input,
                  field === 'telegram' && contacts[field].length > 30 && styles.inputCompact,
                  { borderColor },
                ]}
                testID={`contacts-${field}`}
                value={contacts[field]}
              />
            </View>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onFillFromProfile}
        style={({ pressed }) => [styles.fillButton, pressed && styles.fillButtonPressed]}
        testID="contacts-fill-profile"
      >
        <Text maxFontSizeMultiplier={1.4} style={styles.fillLabel}>
          Заполнить из профиля
        </Text>
      </Pressable>
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    marginLeft: 2,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.12,
    color: colors.textMuted,
  },
  input: {
    height: 50,
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.text,
  },
  inputCompact: {
    fontSize: 13.5,
    lineHeight: 18,
  },
  fillButton: {
    width: '100%',
    height: 44,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  fillButtonPressed: {
    opacity: 0.65,
  },
  fillLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
});

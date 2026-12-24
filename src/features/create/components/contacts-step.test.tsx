import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { LostFormContacts } from '@/features/create/lost-form';
import { colors } from '@/theme/tokens';

import { ContactsStep } from './contacts-step';

const CONTACTS: LostFormContacts = {
  phone: '+7 (777) 123-45-67',
  whatsapp: '+7 (777) 123-45-67',
  telegram: '@aigul_k',
};

type RenderOverrides = Partial<{
  contacts: LostFormContacts;
  error: string;
  highlighted: boolean;
  onChangeContact: (field: keyof LostFormContacts, value: string) => void;
  onFillFromProfile: () => void;
  onFieldLayout: (field: 'contacts', y: number) => void;
}>;

async function renderStep(overrides: RenderOverrides = {}) {
  const props = {
    contacts: CONTACTS,
    onChangeContact: jest.fn(),
    onFillFromProfile: jest.fn(),
    ...overrides,
  };

  await render(<ContactsStep {...props} />);

  return props;
}

describe('ContactsStep', () => {
  it('renders the heading, subtitle, three labelled fields and the fill button', async () => {
    await renderStep();

    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(
      screen.getByText(
        'Укажите ваши контактные данные. Или оставьте поля пустыми – вам всегда смогут написать в директе',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Телефон')).toBeTruthy();
    expect(screen.getByText('WhatsApp')).toBeTruthy();
    expect(screen.getByText('Telegram')).toBeTruthy();

    const phone = screen.getByLabelText('Телефон');
    const whatsapp = screen.getByLabelText('WhatsApp');
    const telegram = screen.getByLabelText('Telegram');

    expect(phone.props.placeholder).toBe('+7 (777) 000-00-00');
    expect(whatsapp.props.placeholder).toBe('+7 (777) 000-00-00');
    expect(telegram.props.placeholder).toBe('@username');

    expect(phone.props.keyboardType).toBe('phone-pad');
    expect(phone.props.inputMode).toBe('tel');
    expect(phone.props.autoComplete).toBe('tel');
    expect(phone.props.autoCorrect).toBe(false);
    expect(whatsapp.props.keyboardType).toBe('phone-pad');
    expect(whatsapp.props.inputMode).toBe('tel');
    expect(whatsapp.props.autoComplete).toBe('tel');
    expect(whatsapp.props.autoCorrect).toBe(false);
    expect(telegram.props.autoCapitalize).toBe('none');
    expect(telegram.props.autoCorrect).toBe(false);
    expect(phone.props.numberOfLines).toBe(1);
    expect(whatsapp.props.numberOfLines).toBe(1);
    expect(telegram.props.numberOfLines).toBe(1);
    expect(phone.props.rejectResponderTermination).toBe(false);
    expect(whatsapp.props.rejectResponderTermination).toBe(false);
    expect(telegram.props.rejectResponderTermination).toBe(false);

    expect(screen.getByRole('button', { name: 'Заполнить из профиля' })).toBeTruthy();
    expect(screen.queryByTestId('field-error')).toBeNull();
  });

  it('shows the controlled values from the parent', async () => {
    await renderStep({
      contacts: {
        phone: '+7 (778) 389-45-82',
        whatsapp: '',
        telegram: '@little_cat',
      },
    });

    expect(screen.getByLabelText('Телефон').props.value).toBe('+7 (778) 389-45-82');
    expect(screen.getByLabelText('WhatsApp').props.value).toBe('');
    expect(screen.getByLabelText('Telegram').props.value).toBe('@little_cat');
  });

  it('does not crash with a long Telegram value in a single-line input', async () => {
    const longTelegram = `@${'a'.repeat(60)}`;
    await renderStep({ contacts: { ...CONTACTS, telegram: longTelegram } });

    const telegram = screen.getByLabelText('Telegram');

    expect(telegram.props.value).toBe(longTelegram);
    expect(telegram.props.numberOfLines).toBe(1);
    expect(telegram.props.rejectResponderTermination).toBe(false);
    expect(StyleSheet.flatten(telegram.props.style).paddingVertical).toBe(0);
  });

  it('routes every input to onChangeContact with the field key and raw value', async () => {
    const { onChangeContact } = await renderStep();

    await fireEvent.changeText(screen.getByLabelText('Телефон'), '87783894582');
    await fireEvent.changeText(screen.getByLabelText('WhatsApp'), '+77771234567');
    await fireEvent.changeText(screen.getByLabelText('Telegram'), 'new_username');

    expect(onChangeContact).toHaveBeenNthCalledWith(1, 'phone', '87783894582');
    expect(onChangeContact).toHaveBeenNthCalledWith(2, 'whatsapp', '+77771234567');
    expect(onChangeContact).toHaveBeenNthCalledWith(3, 'telegram', 'new_username');
  });

  it('calls onFillFromProfile when pressing the fill button', async () => {
    const { onFillFromProfile } = await renderStep();

    await fireEvent.press(screen.getByRole('button', { name: 'Заполнить из профиля' }));

    expect(onFillFromProfile).toHaveBeenCalledTimes(1);
  });

  it('shows the validation error under the block and marks the inputs invalid', async () => {
    await renderStep({ error: 'Введите телефон полностью: +7 (777) 000-00-00' });

    expect(screen.getByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeTruthy();
    expect(screen.getByTestId('field-error').props.accessibilityRole).toBe('alert');

    for (const label of ['Телефон', 'WhatsApp', 'Telegram']) {
      const inputStyle = StyleSheet.flatten(screen.getByLabelText(label).props.style);

      expect(inputStyle.borderColor).toBe(colors.danger);
    }
  });

  it('highlights the inputs in brand color when highlighted without an error', async () => {
    await renderStep({ highlighted: true });

    for (const label of ['Телефон', 'WhatsApp', 'Telegram']) {
      const inputStyle = StyleSheet.flatten(screen.getByLabelText(label).props.style);

      expect(inputStyle.borderColor).toBe(colors.brand);
    }
  });

  it('reports its layout offset for the parent scroll', async () => {
    const onFieldLayout = jest.fn();

    await renderStep({ onFieldLayout });

    await fireEvent(screen.getByTestId('contacts-step'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 123, width: 353, height: 320 } },
    });

    expect(onFieldLayout).toHaveBeenCalledWith('contacts', 123);
  });
});

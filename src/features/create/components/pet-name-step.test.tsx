import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme/tokens';

import { PetNameStep } from './pet-name-step';

describe('PetNameStep', () => {
  it('renders the heading and the accessible pet name input', async () => {
    await render(<PetNameStep onChangeText={jest.fn()} value="" />);

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();
    expect(screen.getByText('Кличка поможет быстрее узнать его в объявлениях.')).toBeTruthy();

    const input = screen.getByLabelText('Кличка');

    expect(input.props.placeholder).toBe('Например, Бусинка');
    expect(input.props.maxLength).toBe(40);
    expect(input.props.rejectResponderTermination).toBe(false);
    expect(input.props.value).toBe('');
    expect(screen.queryByTestId('field-error')).toBeNull();
  });

  it('passes typing to the parent and shows the current value', async () => {
    const onChangeText = jest.fn();

    await render(<PetNameStep onChangeText={onChangeText} value="Бусинка" />);

    const input = screen.getByLabelText('Кличка');

    expect(input.props.value).toBe('Бусинка');

    await fireEvent.changeText(input, 'Муся');

    expect(onChangeText).toHaveBeenCalledWith('Муся');
  });

  it('shows the error under the field and marks the field invalid', async () => {
    await render(<PetNameStep error="Напишите кличку питомца" onChangeText={jest.fn()} value="" />);

    expect(screen.getByText('Напишите кличку питомца')).toBeTruthy();
    expect(screen.getByTestId('field-error')).toBeTruthy();

    const inputStyle = StyleSheet.flatten(screen.getByTestId('pet-name-input').props.style);

    expect(inputStyle.borderColor).toBe(colors.danger);
  });

  it('highlights the field and reports its layout offset', async () => {
    const onFieldLayout = jest.fn();

    await render(
      <PetNameStep highlighted onChangeText={jest.fn()} onFieldLayout={onFieldLayout} value="" />,
    );

    await fireEvent(screen.getByTestId('pet-name-field'), 'layout', {
      nativeEvent: { layout: { x: 20, y: 120, width: 320, height: 64 } },
    });

    expect(onFieldLayout).toHaveBeenCalledWith('petName', 120);

    const inputStyle = StyleSheet.flatten(screen.getByTestId('pet-name-input').props.style);

    expect(inputStyle.borderColor).toBe(colors.brand);
  });
});

import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { FieldError } from './field-error';

describe('FieldError', () => {
  it('renders the message as an alert', async () => {
    await render(<FieldError message="Напишите кличку питомца" />);

    expect(screen.getByText('Напишите кличку питомца')).toBeTruthy();
    expect(screen.getByTestId('field-error').props.accessibilityRole).toBe('alert');
  });
});

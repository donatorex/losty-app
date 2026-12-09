import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { LoginSheet } from './login-sheet';

describe('LoginSheet', () => {
  it('renders the new copy and sends login and register', async () => {
    const onLogin = jest.fn();
    const onRegister = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <LoginSheet onClose={() => {}} onLogin={onLogin} onRegister={onRegister} visible />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Войдите, чтобы написать')).toBeTruthy();
    expect(screen.getByText(/После авторизации вам будет доступен директ/)).toBeTruthy();
    expect(screen.getByText(/сможете создавать свои объявления/)).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Войти'));
    fireEvent.press(screen.getByLabelText('Регистрация'));

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onRegister).toHaveBeenCalledTimes(1);
  });
});

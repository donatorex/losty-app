import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { AuthComingSoonScreen } from './auth-coming-soon-screen';

describe('AuthComingSoonScreen', () => {
  it('renders login mode and returns to the listing', async () => {
    const onBack = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <AuthComingSoonScreen mode="login" onBack={onBack} />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Вход')).toBeTruthy();
    expect(screen.getByText('Авторизация скоро появится.')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Вернуться к объявлению'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders register mode', async () => {
    await render(
      <SafeAreaTestProvider>
        <AuthComingSoonScreen mode="register" onBack={() => {}} />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Регистрация')).toBeTruthy();
  });
});

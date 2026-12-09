import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { AuthorProfileScreen } from './author-profile-screen';

describe('AuthorProfileScreen', () => {
  it('renders the author and returns to the listing', async () => {
    const onBack = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <AuthorProfileScreen initials="АК" name="Айгуль К." onBack={onBack} />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('АК')).toBeTruthy();
    expect(screen.getByText('Айгуль К.')).toBeTruthy();
    expect(screen.getByText('Профиль автора скоро появится.')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Вернуться к объявлению'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic title without author data', async () => {
    await render(
      <SafeAreaTestProvider>
        <AuthorProfileScreen onBack={() => {}} />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('?')).toBeTruthy();
    expect(screen.getByText('Профиль автора')).toBeTruthy();
  });
});

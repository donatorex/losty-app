import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { PostAuthor, PostContacts } from '@/features/posts/post-detail';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { AuthorActionsBar } from './author-actions-bar';

const author: PostAuthor = { id: 'author-1', name: 'Айгуль К.', initials: 'АК' };
const contacts: PostContacts = {
  phone: '+7 700 000 00 01',
  whatsapp: '77000000001',
  telegram: 'losty_demo_1',
};

describe('AuthorActionsBar', () => {
  it('renders the author and all actions', async () => {
    await render(
      <SafeAreaTestProvider>
        <AuthorActionsBar
          author={author}
          contacts={contacts}
          onAuthorPress={() => {}}
          onWrite={() => {}}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Айгуль К.')).toBeTruthy();
    expect(screen.getByLabelText('Открыть профиль автора: Айгуль К.')).toBeTruthy();
    expect(screen.getByLabelText('Написать автору')).toBeTruthy();
    expect(screen.getByLabelText('Позвонить')).toBeTruthy();
    expect(screen.getByLabelText('Написать в WhatsApp')).toBeTruthy();
    expect(screen.getByLabelText('Написать в Telegram')).toBeTruthy();
  });

  it('calls onWrite from the primary action', async () => {
    const onWrite = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <AuthorActionsBar
          author={author}
          contacts={contacts}
          onAuthorPress={() => {}}
          onWrite={onWrite}
        />
      </SafeAreaTestProvider>,
    );

    fireEvent.press(screen.getByLabelText('Написать автору'));

    expect(onWrite).toHaveBeenCalledTimes(1);
  });

  it('calls onAuthorPress from the author row', async () => {
    const onAuthorPress = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <AuthorActionsBar
          author={author}
          contacts={contacts}
          onAuthorPress={onAuthorPress}
          onWrite={() => {}}
        />
      </SafeAreaTestProvider>,
    );

    fireEvent.press(screen.getByLabelText('Открыть профиль автора: Айгуль К.'));

    expect(onAuthorPress).toHaveBeenCalledTimes(1);
  });

  it('hides missing contacts and keeps the primary action', async () => {
    await render(
      <SafeAreaTestProvider>
        <AuthorActionsBar
          author={author}
          contacts={{}}
          onAuthorPress={() => {}}
          onWrite={() => {}}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.queryByLabelText('Позвонить')).toBeNull();
    expect(screen.queryByLabelText('Написать в WhatsApp')).toBeNull();
    expect(screen.queryByLabelText('Написать в Telegram')).toBeNull();
    expect(screen.getByLabelText('Написать автору')).toBeTruthy();
  });
});

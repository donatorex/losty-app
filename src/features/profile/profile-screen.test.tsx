import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { DEMO_ME, DEMO_MY_POSTS } from '@/features/profile/profile-data';
import { useMyPostsStore } from '@/stores/my-posts';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { ProfileScreen } from './profile-screen';
import type { ProfileScreenProps } from './profile-screen';

async function renderProfile(overrides: Partial<ProfileScreenProps> = {}) {
  const props: ProfileScreenProps = {
    profile: DEMO_ME,
    posts: DEMO_MY_POSTS,
    isOwner: true,
    onOpenPost: jest.fn(),
    onOpenSettings: jest.fn(),
    onCreatePost: jest.fn(),
    ...overrides,
  };

  const view = await render(
    <SafeAreaTestProvider>
      <ProfileScreen {...props} />
    </SafeAreaTestProvider>,
  );

  return { props, view };
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    useMyPostsStore.getState().reset();
  });

  it('renders the Journal header and the author posts', async () => {
    const { view } = await renderProfile();

    expect(view.getByText('Айгуль К.')).toBeTruthy();
    expect(view.getByText('Помогаю потеряшкам вернуться домой. Алматы.')).toBeTruthy();
    expect(view.getByText(/На Losty с 11 сентября 2026/)).toBeTruthy();
    expect(view.getByText('5 объявлений')).toBeTruthy();
    expect(view.getByText('Мои объявления')).toBeTruthy();
    expect(view.getAllByText('Пропала кошка')).toHaveLength(2);
    expect(view.getAllByText('Найдена собака')).toHaveLength(2);
    expect(view.getByText('Пропал кот')).toBeTruthy();
  });

  it('opens a post and the settings stub', async () => {
    const { props, view } = await renderProfile();

    await fireEvent.press(view.getByLabelText(/^Пропала кошка, Сфинкс/));
    await fireEvent.press(view.getByLabelText('Настройки'));

    expect(props.onOpenPost).toHaveBeenCalledWith(expect.objectContaining({ id: 'p9' }));
    expect(props.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('opens the close sheet and resolves the post', async () => {
    const { view } = await renderProfile();

    await fireEvent.press(view.getAllByLabelText('Удалить объявление')[0]);

    await waitFor(() => {
      expect(view.getByText('Закрыть объявление?')).toBeTruthy();
    });

    await fireEvent.press(view.getByLabelText('Питомец вернулся домой'));

    expect(useMyPostsStore.getState().posts.some((post) => post.id === 'p9')).toBe(false);
    expect(useMyPostsStore.getState().pending?.removed.post.id).toBe('p9');
    expect(await view.findByText('Объявление удалено')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Отменить удаление'));

    expect(useMyPostsStore.getState().posts.some((post) => post.id === 'p9')).toBe(true);
    expect(useMyPostsStore.getState().pending).toBeNull();
  });

  it('deletes a post without the home mark', async () => {
    const { view } = await renderProfile();

    await fireEvent.press(view.getAllByLabelText('Удалить объявление')[0]);
    await waitFor(() => {
      expect(view.getByText('Закрыть объявление?')).toBeTruthy();
    });

    await fireEvent.press(view.getByLabelText('Просто удалить'));

    expect(useMyPostsStore.getState().posts.some((post) => post.id === 'p9')).toBe(false);
    expect(await view.findByText('Объявление удалено')).toBeTruthy();
  });

  it('renders the public profile without owner actions', async () => {
    const onBack = jest.fn();
    const { view } = await renderProfile({
      isOwner: false,
      onBack,
      onOpenSettings: undefined,
    });

    expect(view.getByText('Автор')).toBeTruthy();
    expect(view.getByText('Объявления')).toBeTruthy();
    expect(view.queryByLabelText('Настройки')).toBeNull();
    expect(view.queryByLabelText('Удалить объявление')).toBeNull();

    await fireEvent.press(view.getByLabelText('Назад'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state with a create CTA for the owner', async () => {
    const { props, view } = await renderProfile({ posts: [] });

    expect(view.getByText('Пока нет объявлений')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Создать объявление'));

    expect(props.onCreatePost).toHaveBeenCalledTimes(1);
  });

  it('hides the create CTA on an empty public profile', async () => {
    const { view } = await renderProfile({ posts: [], isOwner: false });

    expect(view.getByText('У автора пока нет объявлений')).toBeTruthy();
    expect(view.queryByText('Создать объявление')).toBeNull();
  });
});

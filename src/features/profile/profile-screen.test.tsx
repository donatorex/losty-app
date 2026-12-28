import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { DEMO_ME } from '@/features/profile/profile-data';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { makeTestDetail, makeTestRecord, resetLocalPostsFiles } from '@/test/local-posts';
import { useMyPostsStore } from '@/stores/my-posts';
import { ProfileScreen } from './profile-screen';
import type { ProfileScreenProps } from './profile-screen';

const localRecord = makeTestRecord('local-test-1');
const localPost = makeTestDetail(localRecord);

async function renderProfile(overrides: Partial<ProfileScreenProps> = {}) {
  const props: ProfileScreenProps = {
    profile: DEMO_ME,
    posts: [localPost],
    isOwner: true,
    onOpenPost: jest.fn(),
    onOpenSettings: jest.fn(),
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
    resetLocalPostsFiles();
    useMyPostsStore.getState().reset();
    useMyPostsStore.setState({ records: [localRecord], hydrated: true });
  });

  it('renders the Journal header for Роман К. and his local posts', async () => {
    const { view } = await renderProfile();

    expect(view.getByText('Роман К.')).toBeTruthy();
    expect(view.getByText('Помогаю потеряшкам вернуться домой. Алматы.')).toBeTruthy();
    expect(view.getByText(/На Losty с 11 сентября 2026/)).toBeTruthy();
    expect(view.getByText('1 объявление')).toBeTruthy();
    expect(view.getByText('Мои объявления')).toBeTruthy();
    expect(view.getByText('Пропала кошка')).toBeTruthy();
    expect(view.getByText('Сфинкс')).toBeTruthy();
  });

  it('opens a post and the settings stub', async () => {
    const { props, view } = await renderProfile();

    await fireEvent.press(view.getByLabelText(/^Пропала кошка, Сфинкс/));
    await fireEvent.press(view.getByLabelText('Настройки'));

    expect(props.onOpenPost).toHaveBeenCalledWith(expect.objectContaining({ id: localRecord.id }));
    expect(props.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('opens the close sheet and resolves the post', async () => {
    const { view } = await renderProfile();

    await fireEvent.press(view.getAllByLabelText('Удалить объявление')[0]);

    await waitFor(() => {
      expect(view.getByText('Закрыть объявление?')).toBeTruthy();
    });

    await fireEvent.press(view.getByLabelText('Питомец вернулся домой'));

    expect(useMyPostsStore.getState().records.some((record) => record.id === localRecord.id)).toBe(
      false,
    );
    expect(useMyPostsStore.getState().pending?.removed.record.id).toBe(localRecord.id);
    expect(await view.findByText('Объявление удалено')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Отменить удаление'));

    expect(useMyPostsStore.getState().records.some((record) => record.id === localRecord.id)).toBe(
      true,
    );
    expect(useMyPostsStore.getState().pending).toBeNull();
  });

  it('deletes a post without the home mark', async () => {
    const { view } = await renderProfile();

    await fireEvent.press(view.getAllByLabelText('Удалить объявление')[0]);
    await waitFor(() => {
      expect(view.getByText('Закрыть объявление?')).toBeTruthy();
    });

    await fireEvent.press(view.getByLabelText('Просто удалить'));

    expect(useMyPostsStore.getState().records.some((record) => record.id === localRecord.id)).toBe(
      false,
    );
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

  it('shows the empty owner profile for Роман К. with a hint to use the + FAB', async () => {
    const { view } = await renderProfile({ posts: [] });

    expect(view.getByText('Роман К.')).toBeTruthy();
    expect(view.getByText('0 объявлений')).toBeTruthy();
    expect(view.getByText('Пока нет объявлений')).toBeTruthy();
    expect(
      view.getByText(
        'Здесь появятся ваши объявления — пропавшие и найденные животные. Нажмите «+» внизу, чтобы создать объявление.',
      ),
    ).toBeTruthy();
    expect(view.queryByText('Создать объявление')).toBeNull();
    expect(view.queryByLabelText('Создать объявление')).toBeNull();
  });

  it('shows the empty public profile without the owner hint', async () => {
    const { view } = await renderProfile({ posts: [], isOwner: false });

    expect(view.getByText('У автора пока нет объявлений')).toBeTruthy();
    expect(view.getByText('Здесь появятся объявления автора.')).toBeTruthy();
    expect(view.queryByText(/Нажмите «\+»/)).toBeNull();
    expect(view.queryByText('Создать объявление')).toBeNull();
  });
});

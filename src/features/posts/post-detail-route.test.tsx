import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { makeTestRecord, resetLocalPostsFiles } from '@/test/local-posts';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { useMapUiStore } from '@/stores/map-ui';
import { useMyPostsStore } from '@/stores/my-posts';

import PostDetailRoute from '@/features/posts/post-detail-route';

jest.mock('expo-router', () => {
  const router = {
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    replace: jest.fn(),
    push: jest.fn(),
    dismissTo: jest.fn(),
  };

  return {
    useLocalSearchParams: jest.fn(),
    useRouter: () => router,
    router,
  };
});

const localSearchParams = useLocalSearchParams as unknown as jest.Mock;
const canGoBack = router.canGoBack as unknown as jest.Mock;

describe('PostDetailRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLocalPostsFiles();
    useMyPostsStore.getState().reset();
    useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
    canGoBack.mockReturnValue(true);
  });

  it('opens a local post from the store with owner actions', async () => {
    const record = makeTestRecord('local-detail-1', { petName: 'Муся', breed: 'Сфинкс' });
    useMyPostsStore.setState({ records: [record], hydrated: true });
    localSearchParams.mockReturnValue({ id: record.id });

    await render(
      <SafeAreaTestProvider>
        <PostDetailRoute />
      </SafeAreaTestProvider>,
    );

    expect(await screen.findByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText('Сфинкс')).toBeTruthy();
    expect(screen.getByText('Муся')).toBeTruthy();
    expect(screen.getByLabelText('Редактировать объявление')).toBeTruthy();
    expect(screen.getByLabelText('Показать на карте')).toBeTruthy();
    expect(screen.getByLabelText('Удалить объявление')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Показать на карте'));

    expect(useMapUiStore.getState().focusPostId).toBe(record.id);
    expect(router.dismissTo).toHaveBeenCalledWith('/');
  });

  it('shows an old fixture as another author without owner actions', async () => {
    localSearchParams.mockReturnValue({ id: 'p1' });

    await render(
      <SafeAreaTestProvider>
        <PostDetailRoute />
      </SafeAreaTestProvider>,
    );

    expect(await screen.findByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText('Айгуль К.')).toBeTruthy();
    expect(screen.queryByLabelText('Редактировать объявление')).toBeNull();
    expect(screen.queryByLabelText('Удалить объявление')).toBeNull();
  });

  it('shows the not-found state after a local post is removed', async () => {
    const record = makeTestRecord('local-detail-2');
    useMyPostsStore.setState({ records: [record], hydrated: true });
    localSearchParams.mockReturnValue({ id: record.id });

    const view = await render(
      <SafeAreaTestProvider>
        <PostDetailRoute />
      </SafeAreaTestProvider>,
    );

    await screen.findByText('Пропала кошка');
    await act(async () => {
      useMyPostsStore.getState().removeWithUndo(record.id);
    });

    await waitFor(() => {
      expect(view.getByText('Объявление не найдено')).toBeTruthy();
    });
  });
});

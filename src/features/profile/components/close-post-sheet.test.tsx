import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { ClosePostSheet } from './close-post-sheet';

const lostPost = SAMPLE_POSTS.find((post) => post.id === 'p9');
const foundPost = SAMPLE_POSTS.find((post) => post.id === 'p6');
if (!lostPost || !foundPost) throw new Error('missing profile fixtures');

describe('ClosePostSheet', () => {
  it('renders the lost action without cancel or close controls', async () => {
    await render(
      <SafeAreaTestProvider>
        <ClosePostSheet
          onClose={() => {}}
          onDelete={() => {}}
          onResolve={() => {}}
          post={lostPost}
          visible
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Закрыть объявление?')).toBeTruthy();
    expect(screen.getByText('Питомец вернулся домой')).toBeTruthy();
    expect(screen.getByText('Просто удалить')).toBeTruthy();
    expect(screen.queryByText('Пропала кошка')).toBeNull();
    expect(screen.queryByText(/Сфинкс/)).toBeNull();
    expect(screen.queryByText('Отмена')).toBeNull();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
  });

  it('uses the found copy for found posts', async () => {
    await render(
      <SafeAreaTestProvider>
        <ClosePostSheet
          onClose={() => {}}
          onDelete={() => {}}
          onResolve={() => {}}
          post={foundPost}
          visible
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Хозяин нашёлся')).toBeTruthy();
  });

  it('sends resolve and delete actions', async () => {
    const onResolve = jest.fn();
    const onDelete = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <ClosePostSheet
          onClose={() => {}}
          onDelete={onDelete}
          onResolve={onResolve}
          post={lostPost}
          visible
        />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Питомец вернулся домой'));
    await fireEvent.press(screen.getByLabelText('Просто удалить'));

    expect(onResolve).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

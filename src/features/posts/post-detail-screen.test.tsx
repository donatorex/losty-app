import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import type { PostDetail } from './post-detail';
import { getPostDetail } from './post-detail';
import { PostDetailScreen } from './post-detail-screen';

function detail(id: string): PostDetail {
  const post = getPostDetail(id);
  if (!post) throw new Error(`missing fixture ${id}`);
  return post;
}

describe('PostDetailScreen', () => {
  it('renders the lost listing without a status chip or map', async () => {
    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText(/1,2 км/)).toBeTruthy();
    expect(screen.getByText('Британская короткошёрстная')).toBeTruthy();
    expect(screen.getByText('Кличка')).toBeTruthy();
    expect(screen.getByText('Барсик')).toBeTruthy();
    expect(screen.getByText('Девочка')).toBeTruthy();
    expect(screen.getByText('Рыжий')).toBeTruthy();
    expect(screen.getByText('50\u00a0000\u00a0₸')).toBeTruthy();
    expect(screen.getByText('Описание')).toBeTruthy();
    expect(screen.getByText(/Барсик выскользнул из квартиры/)).toBeTruthy();
    expect(screen.getByText('Айгуль К.')).toBeTruthy();
    expect(screen.getByLabelText('Написать автору')).toBeTruthy();

    expect(screen.queryByText('ПРОПАЛ')).toBeNull();
    expect(screen.queryByText('Расположение')).toBeNull();
  });

  it('renders the found listing without pet name, reward or size', async () => {
    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          post={detail('p2')}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('Найдена собака')).toBeTruthy();
    expect(screen.getByText(/850 м/)).toBeTruthy();
    expect(screen.getByText('Беспородная')).toBeTruthy();
    expect(screen.getByText('Не определён')).toBeTruthy();
    expect(screen.getByText('Ержан М.')).toBeTruthy();

    expect(screen.queryByText('Кличка')).toBeNull();
    expect(screen.queryByText('Вознаграждение')).toBeNull();
    expect(screen.queryByText(/средний размер/)).toBeNull();
  });

  it('hides the description section when the description is empty', async () => {
    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          post={{ ...detail('p1'), description: '' }}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.queryByText('Описание')).toBeNull();
  });

  it('opens the full-screen photo viewer from the carousel', async () => {
    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Открыть фото 1: Пропала кошка'));
    });

    await waitFor(() => {
      expect(screen.getByLabelText('Закрыть фото')).toBeTruthy();
    });
    expect(screen.getByLabelText('Фото 1 из 3: Пропала кошка')).toBeTruthy();
  });

  it('opens the author profile from the author row', async () => {
    const onOpenAuthor = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={() => {}}
          onOpenAuthor={onOpenAuthor}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    fireEvent.press(screen.getByLabelText('Открыть профиль автора: Айгуль К.'));

    expect(onOpenAuthor).toHaveBeenCalledWith('author-p1');
  });

  it('opens the login sheet and sends login to auth', async () => {
    const onOpenAuth = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          onBack={() => {}}
          onOpenAuth={onOpenAuth}
          onOpenAuthor={() => {}}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Написать автору'));
    });

    await waitFor(() => {
      expect(screen.getByText('Войдите, чтобы написать')).toBeTruthy();
    });
    expect(screen.getByText(/После авторизации вам будет доступен директ/)).toBeTruthy();
    expect(screen.getByLabelText('Войти')).toBeTruthy();
    expect(screen.getByLabelText('Регистрация')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Войти'));
    });

    expect(onOpenAuth).toHaveBeenCalledWith('login');
  });

  it('shows the owner actions and deletes via the close sheet', async () => {
    const onEdit = jest.fn();
    const onShowOnMap = jest.fn();
    const onRemovePost = jest.fn(() => true);
    const onDeleted = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          isOwner
          onBack={() => {}}
          onDeleted={onDeleted}
          onEdit={onEdit}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          onRemovePost={onRemovePost}
          onShowOnMap={onShowOnMap}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByLabelText('Редактировать объявление')).toBeTruthy();
    expect(screen.getByLabelText('Показать на карте')).toBeTruthy();
    expect(screen.getByLabelText('Удалить объявление')).toBeTruthy();
    expect(screen.queryByLabelText('Написать автору')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Редактировать объявление'));
    await fireEvent.press(screen.getByLabelText('Показать на карте'));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onShowOnMap).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Удалить объявление'));

    await waitFor(() => {
      expect(screen.getByText('Закрыть объявление?')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Питомец вернулся домой'));

    expect(onRemovePost).toHaveBeenCalledTimes(1);
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });

  it('keeps the screen when removing a post reports a persistence failure', async () => {
    const onRemovePost = jest.fn(() => false as const);
    const onDeleted = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostDetailScreen
          isOwner
          onBack={() => {}}
          onDeleted={onDeleted}
          onOpenAuth={() => {}}
          onOpenAuthor={() => {}}
          onRemovePost={onRemovePost}
          post={detail('p1')}
        />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Удалить объявление'));
    await waitFor(() => {
      expect(screen.getByText('Закрыть объявление?')).toBeTruthy();
    });
    await fireEvent.press(screen.getByLabelText('Питомец вернулся домой'));

    expect(onRemovePost).toHaveBeenCalledTimes(1);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(screen.getByText('Пропала кошка')).toBeTruthy();
  });
});

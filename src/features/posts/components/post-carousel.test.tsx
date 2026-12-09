import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { PostCarousel } from './post-carousel';

const photos = [1, 1, 1];

describe('PostCarousel', () => {
  it('shows the counter and dots and opens a photo', async () => {
    const onOpenPhoto = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostCarousel
          onBack={() => {}}
          onOpenPhoto={onOpenPhoto}
          onShare={() => {}}
          photos={photos}
          title="Пропала кошка"
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('1 / 3')).toBeTruthy();
    expect(screen.getByTestId('post-carousel-dots')).toBeTruthy();
    expect(screen.getByLabelText('Открыть фото 1: Пропала кошка')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Открыть фото 1: Пропала кошка'));

    expect(onOpenPhoto).toHaveBeenCalledWith(0);
  });

  it('hides the counter and dots for a single photo', async () => {
    await render(
      <SafeAreaTestProvider>
        <PostCarousel
          onBack={() => {}}
          onOpenPhoto={() => {}}
          onShare={() => {}}
          photos={[1]}
          title="Найден пёс"
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.queryByText('1 / 1')).toBeNull();
    expect(screen.queryByTestId('post-carousel-dots')).toBeNull();
  });

  it('calls back and share actions', async () => {
    const onBack = jest.fn();
    const onShare = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PostCarousel
          onBack={onBack}
          onOpenPhoto={() => {}}
          onShare={onShare}
          photos={photos}
          title="Пропала кошка"
        />
      </SafeAreaTestProvider>,
    );

    fireEvent.press(screen.getByLabelText('Назад'));
    fireEvent.press(screen.getByLabelText('Поделиться'));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onShare).toHaveBeenCalledTimes(1);
  });
});

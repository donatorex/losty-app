import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { clampPhotoIndex, PhotoViewer, shouldDismissPhotoViewer } from './photo-viewer';

const photos = [1, 1, 1];

describe('PhotoViewer', () => {
  it('opens at the selected photo and closes', async () => {
    const onClose = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PhotoViewer
          initialIndex={1}
          onClose={onClose}
          photos={photos}
          title="Пропала кошка"
          visible
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(screen.getByLabelText('Фото 2 из 3: Пропала кошка')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Закрыть фото'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('maps swipe offsets to photo indexes', () => {
    expect(clampPhotoIndex(0, 390, 3)).toBe(0);
    expect(clampPhotoIndex(390, 390, 3)).toBe(1);
    expect(clampPhotoIndex(9999, 390, 3)).toBe(2);
    expect(clampPhotoIndex(-10, 390, 3)).toBe(0);
    expect(clampPhotoIndex(100, 0, 3)).toBe(0);
    expect(clampPhotoIndex(100, 390, 0)).toBe(0);
  });

  it('dismisses on an up or down swipe past the threshold', () => {
    expect(shouldDismissPhotoViewer(130, 0)).toBe(true);
    expect(shouldDismissPhotoViewer(-130, 0)).toBe(true);
    expect(shouldDismissPhotoViewer(0, 900)).toBe(true);
    expect(shouldDismissPhotoViewer(0, -900)).toBe(true);
    expect(shouldDismissPhotoViewer(50, 200)).toBe(false);
  });

  it('hides the counter for a single photo', async () => {
    await render(
      <SafeAreaTestProvider>
        <PhotoViewer initialIndex={0} onClose={() => {}} photos={[1]} title="Найден пёс" visible />
      </SafeAreaTestProvider>,
    );

    expect(screen.queryByText('1 / 1')).toBeNull();
    expect(screen.getByLabelText('Закрыть фото')).toBeTruthy();
  });
});

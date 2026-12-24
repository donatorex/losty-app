import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors, palette } from '@/theme/tokens';
import {
  clampPhotoIndex,
  PhotoViewer,
  PhotoViewerContent,
  shouldDismissPhotoViewer,
} from './photo-viewer';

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
    expect(screen.queryByLabelText('Обрезать')).toBeNull();
    expect(screen.queryByLabelText('Удалить')).toBeNull();

    fireEvent.press(screen.getByLabelText('Закрыть фото'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows action buttons only when callbacks are provided', async () => {
    await render(
      <SafeAreaTestProvider>
        <PhotoViewer
          initialIndex={0}
          onCrop={() => {}}
          onClose={() => {}}
          photos={photos}
          title="Фото"
          visible
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByLabelText('Обрезать')).toBeTruthy();
    expect(screen.queryByLabelText('Удалить')).toBeNull();
  });

  it('calls crop and delete with the current photo index', async () => {
    const onCrop = jest.fn();
    const onDelete = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PhotoViewer
          initialIndex={1}
          onClose={() => {}}
          onCrop={onCrop}
          onDelete={onDelete}
          photos={photos}
          title="Фото питомца"
          visible
        />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await fireEvent.press(screen.getByLabelText('Удалить'));

    expect(onCrop).toHaveBeenCalledTimes(1);
    expect(onCrop).toHaveBeenCalledWith(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(1);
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

  it('renders opaque action and close buttons readable over light photos', async () => {
    await render(
      <SafeAreaTestProvider>
        <PhotoViewer
          initialIndex={0}
          onClose={() => {}}
          onCrop={() => {}}
          onDelete={() => {}}
          photos={photos}
          title="Фото питомца"
          visible
        />
      </SafeAreaTestProvider>,
    );

    const closeStyle = StyleSheet.flatten(screen.getByLabelText('Закрыть фото').props.style);
    expect(closeStyle.backgroundColor).toBe(colors.surface);

    const cropStyle = StyleSheet.flatten(screen.getByTestId('photo-viewer-crop').props.style);
    expect(cropStyle.backgroundColor).toBe(colors.surface);

    const deleteStyle = StyleSheet.flatten(screen.getByTestId('photo-viewer-delete').props.style);
    expect(deleteStyle.backgroundColor).toBe(colors.danger);

    const cropTextStyle = StyleSheet.flatten(screen.getByText('Обрезать').props.style);
    expect(cropTextStyle.color).toBe(colors.text);

    const deleteTextStyle = StyleSheet.flatten(screen.getByText('Удалить').props.style);
    expect(deleteTextStyle.color).toBe(palette.paper['0']);
  });

  it('renders PhotoViewerContent without its own modal', async () => {
    const onClose = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <PhotoViewerContent
          initialIndex={1}
          onClose={onClose}
          photos={photos}
          title="Фото питомца"
        />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByTestId('photo-viewer-content')).toBeTruthy();
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(screen.queryByTestId('photo-media-modal')).toBeNull();

    fireEvent.press(screen.getByLabelText('Закрыть фото'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

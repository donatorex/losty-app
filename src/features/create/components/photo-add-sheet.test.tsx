import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';

import { PhotoAddSheet } from './photo-add-sheet';

type RenderOptions = {
  visible?: boolean;
  onClose?: () => void;
  onTakePhoto?: () => void;
  onPickGallery?: () => void;
  onHidden?: () => void;
};

async function renderSheet(options: RenderOptions = {}) {
  const onClose = options.onClose ?? jest.fn();
  const onTakePhoto = options.onTakePhoto ?? jest.fn();
  const onPickGallery = options.onPickGallery ?? jest.fn();

  const renderResult = await render(
    <SafeAreaTestProvider>
      <PhotoAddSheet
        onClose={onClose}
        onHidden={options.onHidden}
        onPickGallery={onPickGallery}
        onTakePhoto={onTakePhoto}
        visible={options.visible ?? true}
      />
    </SafeAreaTestProvider>,
  );

  return { onClose, onTakePhoto, onPickGallery, renderResult };
}

describe('PhotoAddSheet', () => {
  it('renders only the two action rows without a title or close button', async () => {
    await renderSheet();

    expect(screen.getByLabelText('Сфотографировать')).toBeTruthy();
    expect(screen.getByLabelText('Выбрать из галереи')).toBeTruthy();
    expect(screen.getByText('Сфотографировать')).toBeTruthy();
    expect(screen.getByText('Выбрать из галереи')).toBeTruthy();
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
    expect(screen.queryByText('Добавить фото')).toBeNull();
  });

  it('calls the matching handler for each action row', async () => {
    const onTakePhoto = jest.fn();
    const onPickGallery = jest.fn();
    await renderSheet({ onTakePhoto, onPickGallery });

    await fireEvent.press(screen.getByTestId('photo-add-camera'));
    await fireEvent.press(screen.getByTestId('photo-add-gallery'));

    expect(onTakePhoto).toHaveBeenCalledTimes(1);
    expect(onPickGallery).toHaveBeenCalledTimes(1);
  });

  it('closes from the backdrop and calls onHidden after closing', async () => {
    const onClose = jest.fn();
    const onHidden = jest.fn();
    const { renderResult } = await renderSheet({ onClose, onHidden });

    await fireEvent.press(
      screen.getByTestId('photo-add-sheet-backdrop', { includeHiddenElements: true }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onHidden).not.toHaveBeenCalled();

    await renderResult.rerender(
      <SafeAreaTestProvider>
        <PhotoAddSheet
          onClose={onClose}
          onHidden={onHidden}
          onPickGallery={() => {}}
          onTakePhoto={() => {}}
          visible={false}
        />
      </SafeAreaTestProvider>,
    );

    await waitFor(() => expect(onHidden).toHaveBeenCalledTimes(1));
  });
});

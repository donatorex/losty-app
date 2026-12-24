import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import type { LostFormPhoto } from '@/features/create/lost-form';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors } from '@/theme/tokens';

import { PhotoStep } from './photo-step';
import type { PhotoStepProps } from './photo-step';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: 'jpeg' },
}));

type AsyncPickerMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

const picker = ImagePicker as unknown as {
  requestCameraPermissionsAsync: AsyncPickerMock;
  requestMediaLibraryPermissionsAsync: AsyncPickerMock;
  launchCameraAsync: AsyncPickerMock;
  launchImageLibraryAsync: AsyncPickerMock;
};

type ManipulateResult = { uri: string; width: number; height: number };
type ManipulateMock = jest.Mock<(...args: unknown[]) => Promise<ManipulateResult>>;

const manipulator = ImageManipulator as unknown as {
  manipulateAsync: ManipulateMock;
  SaveFormat: { JPEG: string };
};

let restoreGetSize: (() => void) | null = null;

function mockImageSize(width = 1000, height = 800) {
  const spy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => {
    success(width, height);
  });
  restoreGetSize = () => spy.mockRestore();
  return spy;
}

function makeAsset(uri: string): ImagePicker.ImagePickerAsset {
  return { uri, width: 100, height: 100, type: 'image' };
}

function makePhoto(id: string): LostFormPhoto {
  return {
    id,
    uri: `file:///photo-${id}.jpg`,
    originalUri: `file:///photo-${id}.jpg`,
    cropRatio: 'original',
  };
}

async function renderStep(overrides: Partial<PhotoStepProps> = {}) {
  await render(
    <SafeAreaTestProvider>
      <PhotoStep
        onAddPhotos={jest.fn()}
        onRemovePhoto={jest.fn()}
        onReorderPhotos={jest.fn()}
        onUpdatePhoto={jest.fn()}
        photos={[]}
        {...overrides}
      />
    </SafeAreaTestProvider>,
  );
}

async function openAction(action: 'camera' | 'gallery') {
  await fireEvent.press(screen.getByLabelText('Добавить фото'));
  await fireEvent.press(
    screen.getByTestId(action === 'camera' ? 'photo-add-camera' : 'photo-add-gallery'),
  );
}

function StatefulPhotoStep({
  initialPhotos,
  onUpdatePhoto,
}: {
  initialPhotos: LostFormPhoto[];
  onUpdatePhoto?: PhotoStepProps['onUpdatePhoto'];
}) {
  const [photos, setPhotos] = useState(initialPhotos);

  return (
    <PhotoStep
      onAddPhotos={(added) => setPhotos((prev) => [...prev, ...added].slice(0, 5))}
      onRemovePhoto={(id) => setPhotos((prev) => prev.filter((photo) => photo.id !== id))}
      onUpdatePhoto={(id, patch) => {
        onUpdatePhoto?.(id, patch);
        setPhotos((prev) =>
          prev.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)),
        );
      }}
      onReorderPhotos={(from, to) =>
        setPhotos((prev) => {
          if (from === to || from < 0 || to < 0 || from >= prev.length || to >= prev.length) {
            return prev;
          }
          const next = [...prev];
          const [moved] = next.splice(from, 1);
          if (!moved) return prev;
          next.splice(to, 0, moved);
          return next;
        })
      }
      photos={photos}
    />
  );
}

beforeEach(() => {
  picker.requestCameraPermissionsAsync.mockReset();
  picker.requestMediaLibraryPermissionsAsync.mockReset();
  picker.launchCameraAsync.mockReset();
  picker.launchImageLibraryAsync.mockReset();
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
  manipulator.manipulateAsync.mockReset();
  manipulator.manipulateAsync.mockResolvedValue({
    uri: 'file:///cropped.jpg',
    width: 640,
    height: 800,
  });
});

afterEach(() => {
  restoreGetSize?.();
  restoreGetSize = null;
});

describe('PhotoStep', () => {
  it('renders the empty upload state without a counter or help text', async () => {
    await renderStep();

    expect(screen.getByText('Добавьте фото')).toBeTruthy();
    expect(screen.getByText('Первое станет главным в карточке.')).toBeTruthy();
    expect(screen.getByLabelText('Добавить фото')).toBeTruthy();
    expect(screen.getByText('Добавить фото')).toBeTruthy();
    expect(screen.getByText('Сделать снимок или добавить из галереи')).toBeTruthy();
    expect(screen.queryByText('0 из 5')).toBeNull();
    expect(screen.queryByText('Фото')).toBeNull();
    expect(screen.queryByText('Нажмите на фото, чтобы отредактировать')).toBeNull();
  });

  it('shows the field error under the upload and reports the field layout', async () => {
    const onFieldLayout = jest.fn();
    await renderStep({
      error: 'Добавьте хотя бы одно фото',
      highlighted: true,
      onFieldLayout,
    });

    expect(screen.getByText('Добавьте хотя бы одно фото')).toBeTruthy();
    expect(screen.getByTestId('field-error')).toBeTruthy();

    const upload = screen.getByTestId('photo-upload');
    expect(StyleSheet.flatten(upload.props.style).borderColor).toBe(colors.danger);

    await fireEvent(screen.getByTestId('photo-step'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 42, width: 350, height: 320 } },
    });

    expect(onFieldLayout).toHaveBeenCalledWith('photos', 42);
  });

  it('highlights the upload with the brand border without an error', async () => {
    await renderStep({ highlighted: true });

    const upload = screen.getByTestId('photo-upload');
    expect(StyleSheet.flatten(upload.props.style).borderColor).toBe(colors.brand);
  });

  it('renders the filled grid, the main badge, the help text and the add tile', async () => {
    await renderStep({ photos: [makePhoto('1'), makePhoto('2')] });

    expect(
      screen.getByText('По необходимости, измените порядок, отредактируйте или удалите фотографии'),
    ).toBeTruthy();
    expect(screen.getByText('Фото')).toBeTruthy();
    expect(screen.getByText('2 из 5')).toBeTruthy();
    expect(screen.getAllByText('Главное')).toHaveLength(1);
    expect(screen.getByText('Нажмите на фото, чтобы отредактировать')).toBeTruthy();
    expect(screen.getByLabelText('Фото 1')).toBeTruthy();
    expect(screen.getByLabelText('Фото 2')).toBeTruthy();
    expect(screen.getByLabelText('Добавить фото')).toBeTruthy();
    expect(screen.queryByLabelText('Удалить')).toBeNull();
  });

  it('hides the add tile when five photos are present', async () => {
    await renderStep({ photos: ['1', '2', '3', '4', '5'].map(makePhoto) });

    expect(screen.getByText('5 из 5')).toBeTruthy();
    expect(screen.queryByLabelText('Добавить фото')).toBeNull();
  });

  it('opens the add sheet with two actions and no title or close button', async () => {
    await renderStep();

    await fireEvent.press(screen.getByLabelText('Добавить фото'));

    expect(screen.getByTestId('photo-add-sheet')).toBeTruthy();
    expect(screen.getByLabelText('Сфотографировать')).toBeTruthy();
    expect(screen.getByLabelText('Выбрать из галереи')).toBeTruthy();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
  });

  it('closes the sheet, launches the camera and adds the captured photo', async () => {
    const onAddPhotos = jest.fn();
    const asset = makeAsset('file:///camera.jpg');
    picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [asset] });

    await renderStep({ onAddPhotos });
    await openAction('camera');

    await waitFor(() => expect(picker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(picker.launchCameraAsync).toHaveBeenCalledTimes(1));

    expect(picker.launchCameraAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      quality: 1,
    });

    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('photo-add-sheet')).toBeNull();

    const added = onAddPhotos.mock.calls[0]?.[0] as LostFormPhoto[];
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      uri: 'file:///camera.jpg',
      originalUri: 'file:///camera.jpg',
      cropRatio: 'original',
    });
    expect(typeof added[0]?.id).toBe('string');
  });

  it('launches the gallery with the remaining selection limit and adds selected photos', async () => {
    const onAddPhotos = jest.fn();
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [makeAsset('file:///one.jpg'), makeAsset('file:///two.jpg')],
    });

    await renderStep({ onAddPhotos });
    await openAction('gallery');

    await waitFor(() => expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1));

    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 1,
    });

    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));

    const added = onAddPhotos.mock.calls[0]?.[0] as LostFormPhoto[];
    expect(added).toHaveLength(2);
    expect(added.map((photo) => photo.uri)).toEqual(['file:///one.jpg', 'file:///two.jpg']);
    expect(added.every((photo) => photo.cropRatio === 'original')).toBe(true);
    expect(added.every((photo) => photo.originalUri === photo.uri)).toBe(true);
  });

  it('truncates extra gallery assets to the remaining limit and shows the limit notice', async () => {
    const onAddPhotos = jest.fn();
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [makeAsset('file:///one.jpg'), makeAsset('file:///two.jpg')],
    });

    await renderStep({
      onAddPhotos,
      photos: ['1', '2', '3', '4'].map(makePhoto),
    });
    await openAction('gallery');

    await waitFor(() => expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1));
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsMultipleSelection: true, selectionLimit: 1 }),
    );

    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));

    const added = onAddPhotos.mock.calls[0]?.[0] as LostFormPhoto[];
    expect(added).toHaveLength(1);
    expect(added[0]?.uri).toBe('file:///one.jpg');

    const notice = screen.getByTestId('photo-notice');
    expect(notice.props.accessibilityRole).toBe('alert');
    expect(screen.getByText('Можно добавить не больше 5 фото')).toBeTruthy();
  });

  it('shows a camera permission notice and does not launch the camera when denied', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });

    await renderStep();
    await openAction('camera');

    await waitFor(() =>
      expect(screen.getByText('Разрешите доступ к камере в настройках')).toBeTruthy(),
    );
    expect(screen.getByTestId('photo-notice').props.accessibilityRole).toBe('alert');
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('shows a gallery permission notice and does not launch the library when denied', async () => {
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: false });

    await renderStep();
    await openAction('gallery');

    await waitFor(() =>
      expect(screen.getByText('Разрешите доступ к фото в настройках')).toBeTruthy(),
    );
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('keeps the state unchanged when the picker is canceled', async () => {
    const onAddPhotos = jest.fn();
    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });

    await renderStep({ onAddPhotos });
    await openAction('camera');

    await waitFor(() => expect(picker.launchCameraAsync).toHaveBeenCalledTimes(1));
    await act(async () => {
      await Promise.resolve();
    });

    expect(onAddPhotos).not.toHaveBeenCalled();
    expect(screen.queryByTestId('photo-notice')).toBeNull();
  });

  it('shows an error notice when the picker fails', async () => {
    picker.launchCameraAsync.mockRejectedValue(new Error('camera failed'));

    await renderStep();
    await openAction('camera');

    await waitFor(() =>
      expect(screen.getByText('Не удалось добавить фото. Попробуйте ещё раз.')).toBeTruthy(),
    );
    expect(screen.getByTestId('photo-notice').props.accessibilityRole).toBe('alert');
  });

  it('opens the crop editor from the viewer and returns to the viewer on cancel', async () => {
    mockImageSize();

    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 2'));

    expect(screen.getByText('2 / 2')).toBeTruthy();
    expect(screen.getByLabelText('Обрезать')).toBeTruthy();
    expect(screen.getByLabelText('Удалить')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Обрезать'));

    await waitFor(() => expect(screen.getByText('Обрезка')).toBeTruthy());
    expect(screen.queryByText('2 / 2')).toBeNull();
    expect(screen.queryByLabelText('Закрыть фото')).toBeNull();
    expect(screen.getByLabelText('Отмена')).toBeTruthy();
    expect(screen.getByLabelText('Готово')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Отмена'));

    await waitFor(() => expect(screen.getByText('2 / 2')).toBeTruthy());
    expect(screen.queryByText('Обрезка')).toBeNull();
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
  });

  it('applies crop to the selected photo, updates the form and re-crops from the original', async () => {
    mockImageSize(1000, 800);
    const onUpdatePhoto = jest.fn();
    const initialPhotos: LostFormPhoto[] = [
      {
        id: 'photo-1',
        uri: 'file:///already-cropped.jpg',
        originalUri: 'file:///original.jpg',
        cropRatio: 'original',
      },
    ];

    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={initialPhotos} onUpdatePhoto={onUpdatePhoto} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 1'));
    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByText('Обрезка')).toBeTruthy());

    await fireEvent(screen.getByTestId('crop-viewport'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 500 } },
    });
    await fireEvent.press(screen.getByLabelText('4:5'));
    await fireEvent.press(screen.getByLabelText('Готово'));

    await waitFor(() => expect(onUpdatePhoto).toHaveBeenCalledTimes(1));
    expect(onUpdatePhoto).toHaveBeenCalledWith('photo-1', {
      uri: 'file:///cropped.jpg',
      cropRatio: '4:5',
    });
    expect(onUpdatePhoto.mock.calls[0]?.[1]).not.toHaveProperty('originalUri');
    expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(1);
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith(
      'file:///original.jpg',
      [{ crop: { originX: 180, originY: 0, width: 640, height: 800 } }],
      { compress: 0.9, format: 'jpeg' },
    );

    expect(screen.queryByText('Обрезка')).toBeNull();
    await waitFor(() =>
      expect(screen.getByLabelText('Фото 1 из 1: Фото питомца').props.source).toEqual({
        uri: 'file:///cropped.jpg',
      }),
    );

    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByText('Обрезка')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Готово'));
    await waitFor(() => expect(onUpdatePhoto).toHaveBeenCalledTimes(2));
    expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(2);
    expect(manipulator.manipulateAsync.mock.calls[1]?.[0]).toBe('file:///original.jpg');
  });

  it('deletes photos from the viewer, switches to the neighbor and closes on the last one', async () => {
    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 2'));
    expect(screen.getByText('2 / 2')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Удалить'));

    await waitFor(() => expect(screen.queryByText('2 / 2')).toBeNull());
    expect(screen.getByLabelText('Фото 1 из 1: Фото питомца')).toBeTruthy();
    expect(screen.getByLabelText('Удалить')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Удалить'));

    await waitFor(() => expect(screen.queryByLabelText('Удалить')).toBeNull());
    expect(screen.queryByLabelText('Закрыть фото')).toBeNull();
    expect(screen.getByTestId('photo-upload')).toBeTruthy();
  });

  it('keeps the crop action present on the viewer', async () => {
    await renderStep({ photos: [makePhoto('1')] });

    await fireEvent.press(screen.getByLabelText('Фото 1'));

    expect(screen.getByLabelText('Обрезать')).toBeTruthy();
    expect(screen.getByLabelText('Удалить')).toBeTruthy();
  });

  it('switches viewer and crop inside a single media modal without closing the host', async () => {
    mockImageSize();

    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 1'));

    expect(screen.getAllByTestId('photo-media-modal')).toHaveLength(1);
    expect(screen.getByTestId('photo-viewer-content')).toBeTruthy();
    expect(screen.queryByTestId('crop-editor-modal')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Обрезать'));

    await waitFor(() => expect(screen.getByTestId('crop-editor')).toBeTruthy());
    expect(screen.getAllByTestId('photo-media-modal')).toHaveLength(1);
    expect(screen.queryByTestId('crop-editor-modal')).toBeNull();
    expect(screen.queryByTestId('photo-viewer-content')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Отмена'));

    await waitFor(() => expect(screen.getByTestId('photo-viewer-content')).toBeTruthy());
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.queryByTestId('crop-editor')).toBeNull();
  });

  it('keeps the grid, viewer and add sheet working after a crop round trip', async () => {
    mockImageSize();
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });

    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 1'));
    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByTestId('crop-editor')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('Отмена'));
    await waitFor(() => expect(screen.getByTestId('photo-viewer-content')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Закрыть фото'));
    await waitFor(() => expect(screen.queryByTestId('photo-media-modal')).toBeNull());

    await fireEvent.press(screen.getByLabelText('Добавить фото'));
    expect(screen.getByTestId('photo-add-sheet')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Выбрать из галереи'));
    await waitFor(() => expect(screen.queryByTestId('photo-add-sheet')).toBeNull());

    await fireEvent.press(screen.getByLabelText('Фото 2'));
    expect(screen.getByTestId('photo-viewer-content')).toBeTruthy();
    expect(screen.getByText('2 / 2')).toBeTruthy();
  });

  it('handles request close in the shared media modal for crop and viewer', async () => {
    mockImageSize();

    await render(
      <SafeAreaTestProvider>
        <StatefulPhotoStep initialPhotos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 2'));
    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByTestId('crop-editor')).toBeTruthy());

    await act(async () => {
      screen.getByTestId('photo-media-modal').props.onRequestClose();
    });

    await waitFor(() => expect(screen.getByTestId('photo-viewer-content')).toBeTruthy());
    expect(screen.getByText('2 / 2')).toBeTruthy();

    await act(async () => {
      screen.getByTestId('photo-media-modal').props.onRequestClose();
    });

    await waitFor(() => expect(screen.queryByTestId('photo-media-modal')).toBeNull());
    expect(screen.queryByTestId('photo-viewer-content')).toBeNull();
  });

  it('closes the viewer when the open photo disappears from props', async () => {
    const baseProps = {
      onAddPhotos: jest.fn(),
      onRemovePhoto: jest.fn(),
      onUpdatePhoto: jest.fn(),
      onReorderPhotos: jest.fn(),
    };

    const result = await render(
      <SafeAreaTestProvider>
        <PhotoStep {...baseProps} photos={[makePhoto('1'), makePhoto('2')]} />
      </SafeAreaTestProvider>,
    );

    await fireEvent.press(screen.getByLabelText('Фото 2'));
    expect(screen.getByTestId('photo-viewer-content')).toBeTruthy();

    await result.rerender(
      <SafeAreaTestProvider>
        <PhotoStep {...baseProps} photos={[makePhoto('1')]} />
      </SafeAreaTestProvider>,
    );

    await waitFor(() => expect(screen.queryByTestId('photo-viewer-content')).toBeNull());
    expect(screen.queryByTestId('photo-media-modal')).toBeNull();
  });
});

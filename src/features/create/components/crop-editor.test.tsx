import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image, StyleSheet } from 'react-native';

import type { LostFormPhoto } from '@/features/create/lost-form';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { CropEditor, CropEditorContent } from './crop-editor';
import type { CropEditorProps } from './crop-editor';

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: 'jpeg' },
}));

type ManipulateResult = { uri: string; width: number; height: number };
type ManipulateMock = jest.Mock<(...args: unknown[]) => Promise<ManipulateResult>>;

const manipulator = ImageManipulator as unknown as {
  manipulateAsync: ManipulateMock;
  SaveFormat: { JPEG: string };
};

const photo: LostFormPhoto = {
  id: 'photo-1',
  uri: 'file:///cropped-old.jpg',
  originalUri: 'file:///original.jpg',
  cropRatio: 'original',
};

let restoreGetSize: (() => void) | null = null;

function mockImageSize(width = 1000, height = 800) {
  const spy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => {
    success(width, height);
  });
  restoreGetSize = () => spy.mockRestore();
  return spy;
}

function mockImageSizeError() {
  const spy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, _success, failure) => {
    failure?.(new Error('load failed'));
  });
  restoreGetSize = () => spy.mockRestore();
  return spy;
}

async function renderEditor(overrides: Partial<CropEditorProps> = {}) {
  const onCancel = jest.fn();
  const onApply = jest.fn();
  const props: CropEditorProps = {
    visible: true,
    photo,
    onCancel,
    onApply,
    ...overrides,
  };

  const result = await render(
    <SafeAreaTestProvider>
      <CropEditor {...props} />
    </SafeAreaTestProvider>,
  );

  return { onCancel, onApply, props, result };
}

async function layoutViewport(width = 390, height = 500) {
  await fireEvent(screen.getByTestId('crop-viewport'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
}

beforeEach(() => {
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

describe('CropEditor', () => {
  it('renders controls, hint and the loaded source image with a frame', async () => {
    const getSize = mockImageSize();

    await renderEditor();

    expect(screen.getByText('Обрезка')).toBeTruthy();
    expect(screen.getByLabelText('Отмена')).toBeTruthy();
    expect(screen.getByLabelText('Готово')).toBeTruthy();
    expect(screen.getByLabelText('Оригинал')).toBeTruthy();
    expect(screen.getByLabelText('4:5')).toBeTruthy();
    expect(screen.getByLabelText('5:4')).toBeTruthy();
    expect(screen.getByText('Перетащите фото · масштаб двумя пальцами')).toBeTruthy();
    expect(screen.getByLabelText('Оригинал').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.getByLabelText('4:5').props.accessibilityState).toMatchObject({
      selected: false,
    });

    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());

    expect(screen.getByTestId('crop-image').props.source).toEqual({ uri: 'file:///original.jpg' });
    expect(getSize).toHaveBeenCalledWith(
      'file:///original.jpg',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('shows a loading state and disables apply until the image size is known', async () => {
    let resolveSize: ((width: number, height: number) => void) | null = null;
    const spy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => {
      resolveSize = success;
    });
    restoreGetSize = () => spy.mockRestore();

    const { onApply } = await renderEditor();

    expect(screen.getByText('Загружаем фото…')).toBeTruthy();
    expect(screen.queryByTestId('crop-frame')).toBeNull();
    expect(screen.getByLabelText('Готово').props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(screen.getByLabelText('Готово'));
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();

    await act(async () => {
      resolveSize?.(1000, 800);
    });

    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());
    expect(screen.getByLabelText('Готово').props.accessibilityState).toEqual({ disabled: false });
  });

  it('selects 4:5, updates the frame and resets the view before applying', async () => {
    mockImageSize();
    const { onApply } = await renderEditor();

    await layoutViewport(390, 500);
    await fireEvent.press(screen.getByLabelText('4:5'));

    expect(screen.getByLabelText('4:5').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.getByLabelText('Оригинал').props.accessibilityState).toMatchObject({
      selected: false,
    });

    const frameStyle = StyleSheet.flatten(screen.getByTestId('crop-frame').props.style);
    expect(frameStyle.width).toBe(358);
    expect(frameStyle.height).toBe(447.5);

    await fireEvent.press(screen.getByLabelText('Готово'));
    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));

    const [uri, actions] = manipulator.manipulateAsync.mock.calls[0] as [string, unknown[]];
    expect(uri).toBe('file:///original.jpg');
    expect(actions).toEqual([{ crop: { originX: 180, originY: 0, width: 640, height: 800 } }]);
  });

  it('cancels without manipulating or applying and handles request close', async () => {
    mockImageSize();
    const { onCancel, onApply } = await renderEditor();

    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Отмена'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();

    screen.getByTestId('crop-editor-modal').props.onRequestClose();

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('applies crop from the original uri with the selected ratio and no originalUri in patch', async () => {
    mockImageSize(1000, 800);
    const { onApply } = await renderEditor();

    await layoutViewport(390, 500);
    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('4:5'));
    await fireEvent.press(screen.getByLabelText('Готово'));

    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));

    expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(1);
    const [uri, actions, options] = manipulator.manipulateAsync.mock.calls[0] as [
      string,
      unknown[],
      unknown,
    ];
    expect(uri).toBe('file:///original.jpg');
    expect(actions).toEqual([{ crop: { originX: 180, originY: 0, width: 640, height: 800 } }]);
    expect(options).toEqual({ compress: 0.9, format: 'jpeg' });
    expect(onApply).toHaveBeenCalledWith({ uri: 'file:///cropped.jpg', cropRatio: '4:5' });
    expect(onApply.mock.calls[0]?.[0]).not.toHaveProperty('originalUri');
  });

  it('ignores repeated presses while applying and disables cancel', async () => {
    let resolveCrop: ((result: ManipulateResult) => void) | null = null;
    manipulator.manipulateAsync.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCrop = resolve;
        }),
    );
    mockImageSize();
    const { onApply, onCancel } = await renderEditor();

    await layoutViewport(390, 500);
    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Готово'));
    await waitFor(() => expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(1));

    expect(screen.getByLabelText('Готово').props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByLabelText('Отмена').props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(screen.getByLabelText('Готово'));
    await fireEvent.press(screen.getByLabelText('Отмена'));

    expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();

    await act(async () => {
      resolveCrop?.({ uri: 'file:///cropped.jpg', width: 640, height: 800 });
    });

    await waitFor(() =>
      expect(onApply).toHaveBeenCalledWith({ uri: 'file:///cropped.jpg', cropRatio: 'original' }),
    );
  });

  it('shows an apply error, keeps the editor open and allows retrying', async () => {
    manipulator.manipulateAsync.mockRejectedValue(new Error('crop failed'));
    mockImageSize();
    const { onApply } = await renderEditor();

    await layoutViewport(390, 500);
    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Готово'));

    await waitFor(() => expect(screen.getByText('Не удалось обрезать фото')).toBeTruthy());
    expect(screen.getByText('Не удалось обрезать фото').props.accessibilityRole).toBe('alert');
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText('Обрезка')).toBeTruthy();
    expect(screen.getByLabelText('Готово').props.accessibilityState).toEqual({ disabled: false });

    manipulator.manipulateAsync.mockResolvedValue({
      uri: 'file:///cropped.jpg',
      width: 640,
      height: 800,
    });
    await fireEvent.press(screen.getByLabelText('Готово'));

    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(2);
  });

  it('shows a load error, disables apply and keeps cancel working', async () => {
    mockImageSizeError();
    const { onApply, onCancel } = await renderEditor();

    await waitFor(() => expect(screen.getByText('Не удалось открыть фото')).toBeTruthy());
    expect(screen.getByText('Не удалось открыть фото').props.accessibilityRole).toBe('alert');
    expect(screen.queryByTestId('crop-frame')).toBeNull();
    expect(screen.getByLabelText('Готово').props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(screen.getByLabelText('Готово'));
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('Отмена'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders CropEditorContent without its own modal wrapper', async () => {
    mockImageSize();

    await render(
      <SafeAreaTestProvider>
        <CropEditorContent photo={photo} onApply={jest.fn()} onCancel={jest.fn()} />
      </SafeAreaTestProvider>,
    );

    expect(screen.getByTestId('crop-editor')).toBeTruthy();
    expect(screen.queryByTestId('crop-editor-modal')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());
  });

  it('resets ratio and returns nothing while hidden, then reloads on reopen', async () => {
    mockImageSize();
    const { props, result } = await renderEditor();

    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('5:4'));
    expect(screen.getByLabelText('5:4').props.accessibilityState).toMatchObject({ selected: true });

    await result.rerender(
      <SafeAreaTestProvider>
        <CropEditor {...props} visible={false} />
      </SafeAreaTestProvider>,
    );

    expect(screen.queryByText('Обрезка')).toBeNull();

    await result.rerender(
      <SafeAreaTestProvider>
        <CropEditor {...props} visible />
      </SafeAreaTestProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('crop-frame')).toBeTruthy());
    expect(screen.getByLabelText('Оригинал').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.getByLabelText('5:4').props.accessibilityState).toMatchObject({
      selected: false,
    });
  });
});

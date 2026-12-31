import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Image, StyleSheet } from 'react-native';

import { createInitialLostForm, LOST_DEMO_CONTACTS } from '@/features/create/lost-form';
import type { LostFormState, LostWizardStep } from '@/features/create/lost-form';
import { preparePosterMapSafely } from '@/features/poster/poster-map';
import { mockMapCanvasPropsRef } from '@/test/map-canvas-mock';
import { resetLocalPostsFiles, seedMockPhoto } from '@/test/local-posts';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { useMyPostsStore } from '@/stores/my-posts';
import { colors } from '@/theme/tokens';

import { LostWizard, PUBLISH_DURATION_MS } from './lost-wizard';

jest.mock('@/features/map/map-canvas', () => jest.requireActual('@/test/map-canvas-mock'));

jest.mock('@/features/poster/poster-map', () => ({
  preparePosterMapSafely: jest.fn(),
}));

jest.mock('@/features/poster/poster-success-block', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    PosterSuccessBlock: ({ post }: { post: { id: string } }) =>
      React.createElement(View, { testID: 'mock-success-poster', accessibilityLabel: post.id }),
  };
});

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

const preparePosterMapMock = preparePosterMapSafely as unknown as jest.Mock<
  (location: { lng: number; lat: number }) => Promise<string | null>
>;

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

beforeEach(() => {
  resetLocalPostsFiles();
  useMyPostsStore.getState().reset();
  mockMapCanvasPropsRef.current = null;
  preparePosterMapMock.mockReset();
  preparePosterMapMock.mockResolvedValue('data:image/png;base64,MAP');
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

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const PAST_EVENT_AT = new Date(2025, 0, 1, 12, 0, 0, 0).toISOString();

function makeState(overrides: Partial<LostFormState> = {}): LostFormState {
  return { ...createInitialLostForm(NOW), ...overrides };
}

function makeReadyState(overrides: Partial<LostFormState> = {}): LostFormState {
  const photoUri = seedMockPhoto('lost-photo-1.jpg');
  return makeState({
    species: 'cat',
    photos: [
      {
        id: 'photo-1',
        uri: photoUri,
        originalUri: photoUri,
        cropRatio: 'original',
      },
    ],
    location: { lng: 76.95, lat: 43.25 },
    petName: 'Бусинка',
    breedId: 2,
    sex: 'female',
    colorIds: [5],
    eventAt: PAST_EVENT_AT,
    contacts: { phone: '', whatsapp: '', telegram: '' },
    ...overrides,
  });
}

type RenderWizardProps = {
  initialState?: LostFormState;
  initialStep?: LostWizardStep;
  onGoToMap?: () => void;
  onGoToProfile?: () => void;
  publishDurationMs?: number;
};

async function renderWizard(props: RenderWizardProps = {}) {
  const onClose = jest.fn();

  await render(
    <SafeAreaTestProvider>
      <LostWizard
        initialState={props.initialState}
        initialStep={props.initialStep}
        onClose={onClose}
        onGoToMap={props.onGoToMap}
        onGoToProfile={props.onGoToProfile}
        publishDurationMs={props.publishDurationMs}
      />
    </SafeAreaTestProvider>,
  );

  return { onClose };
}

describe('LostWizard', () => {
  it('renders step 1 without a footer and closes from the header', async () => {
    const { onClose } = await renderWizard();

    expect(screen.getByText('Потерялся питомец')).toBeTruthy();
    expect(screen.getByText('Кто потерялся?')).toBeTruthy();
    expect(screen.getByText('1 / 7')).toBeTruthy();
    expect(screen.getByLabelText('Кошка')).toBeTruthy();
    expect(screen.getByLabelText('Собака')).toBeTruthy();
    expect(screen.queryByLabelText('Назад')).toBeNull();
    expect(screen.queryByText('Далее')).toBeNull();
    expect(screen.queryByTestId('wizard-footer')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Закрыть'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('advances from species to photos and keeps the selected species on back', async () => {
    await renderWizard();

    await fireEvent.press(screen.getByLabelText('Кошка'));

    expect(screen.getByText('Добавьте фото')).toBeTruthy();
    expect(screen.getByText('2 / 7')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();
    expect(screen.getByLabelText('Назад')).toBeTruthy();
    expect(screen.getByLabelText('Закрыть')).toBeTruthy();
    expect(screen.queryByText('Кто потерялся?')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('Кто потерялся?')).toBeTruthy();
    expect(screen.getByText('1 / 7')).toBeTruthy();
    expect(screen.getByLabelText('Кошка').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Собака').props.accessibilityState).toEqual({ selected: false });
  });

  it('shows back, close and next on the photos step and closes from ×', async () => {
    const { onClose } = await renderWizard({ initialStep: 'photos' });

    expect(screen.getByText('Добавьте фото')).toBeTruthy();
    expect(screen.getByLabelText('Назад')).toBeTruthy();
    expect(screen.getByLabelText('Закрыть')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Закрыть'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('blocks the photos step without a photo and shows the field error', async () => {
    await renderWizard({ initialStep: 'photos' });

    expect(screen.getByTestId('photo-step')).toBeTruthy();

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Добавьте хотя бы одно фото')).toBeTruthy();
    expect(screen.getByTestId('field-error')).toBeTruthy();
    expect(screen.getByText('Добавьте фото')).toBeTruthy();
    expect(screen.getByText('2 / 7')).toBeTruthy();
  });

  it('clears the photos error after adding a photo', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
    picker.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///new-photo.jpg', width: 100, height: 100, type: 'image' }],
    });

    await renderWizard({ initialStep: 'photos' });

    await fireEvent.press(screen.getByText('Далее'));
    expect(screen.getByText('Добавьте хотя бы одно фото')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Добавить фото'));
    await fireEvent.press(screen.getByTestId('photo-add-camera'));

    await waitFor(() => expect(screen.getByText('1 из 5')).toBeTruthy());
    expect(screen.queryByText('Добавьте хотя бы одно фото')).toBeNull();
    expect(screen.queryByTestId('field-error')).toBeNull();
    expect(screen.getByLabelText('Фото 1')).toBeTruthy();
  });

  it('advances from photos to the map step', async () => {
    await renderWizard({
      initialState: makeState({
        photos: [
          {
            id: 'photo-1',
            uri: 'file:///photo-1.jpg',
            originalUri: 'file:///photo-1.jpg',
            cropRatio: 'original',
          },
        ],
      }),
      initialStep: 'photos',
    });

    expect(screen.getByText('1 из 5')).toBeTruthy();

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByTestId('map-step')).toBeTruthy();
    expect(screen.getByText('Где пропал питомец?')).toBeTruthy();
    expect(screen.getByText('3 / 7')).toBeTruthy();
    expect(screen.queryByTestId('wizard-footer')).toBeNull();
  });

  it('renders the map step bare and advances to petName after the map is ready', async () => {
    await renderWizard({
      initialState: makeState({ species: 'dog' }),
      initialStep: 'map',
    });

    expect(screen.getByTestId('map-step')).toBeTruthy();
    expect(screen.getByText('3 / 7')).toBeTruthy();
    expect(screen.getByText('Где пропал питомец?')).toBeTruthy();
    expect(screen.queryByTestId('wizard-footer')).toBeNull();
    expect(screen.queryByTestId('wizard-footer-button')).toBeNull();
    expect(screen.queryByTestId('wizard-scroll')).toBeNull();
    expect(screen.getByTestId('map-step-pin-dog', { includeHiddenElements: true })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('map-step-next'));
    expect(screen.getByText('Где пропал питомец?')).toBeTruthy();
    expect(screen.getByText('3 / 7')).toBeTruthy();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChange?.({
        center: [76.95, 43.25],
        zoom: 15,
        bearing: 0,
        pitch: 0,
        bounds: [76.94, 43.24, 76.96, 43.26],
      });
    });

    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();
    expect(screen.getByText('4 / 7')).toBeTruthy();
    expect(screen.getByTestId('wizard-footer')).toBeTruthy();
    expect(screen.queryByTestId('wizard-footer-layer')).toBeNull();
  });

  it('keeps the saved map location when going back from petName to the map', async () => {
    await renderWizard({
      initialState: makeState({ species: 'cat' }),
      initialStep: 'map',
    });

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
      mockMapCanvasPropsRef.current?.onViewStateChange?.({
        center: [76.95, 43.25],
        zoom: 15,
        bearing: 0,
        pitch: 0,
        bounds: [76.94, 43.24, 76.96, 43.26],
      });
    });

    await fireEvent.press(screen.getByTestId('map-step-next'));
    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('Где пропал питомец?')).toBeTruthy();
    expect(screen.getByText('3 / 7')).toBeTruthy();
    expect(mockMapCanvasPropsRef.current?.initialCenter).toEqual([76.95, 43.25]);

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();
    expect(screen.getByText('4 / 7')).toBeTruthy();
  });

  it('opens the map from a saved location and keeps it when confirming unchanged', async () => {
    await renderWizard({
      initialState: makeState({ species: 'cat', location: { lng: 76.91, lat: 43.22 } }),
      initialStep: 'map',
    });

    expect(mockMapCanvasPropsRef.current?.initialCenter).toEqual([76.91, 43.22]);

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));
    expect(mockMapCanvasPropsRef.current?.initialCenter).toEqual([76.91, 43.22]);
  });

  it('updates the photo uri and crop ratio from the crop editor and keeps the original source', async () => {
    mockImageSize(1000, 800);
    manipulator.manipulateAsync.mockResolvedValue({
      uri: 'file:///new-cropped.jpg',
      width: 640,
      height: 800,
    });

    await renderWizard({
      initialState: makeState({
        photos: [
          {
            id: 'photo-1',
            uri: 'file:///old-cropped.jpg',
            originalUri: 'file:///original.jpg',
            cropRatio: 'original',
          },
        ],
      }),
      initialStep: 'photos',
    });

    await fireEvent.press(screen.getByLabelText('Фото 1'));
    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByText('Обрезка')).toBeTruthy());

    await fireEvent(screen.getByTestId('crop-viewport'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 500 } },
    });
    await fireEvent.press(screen.getByLabelText('4:5'));
    await fireEvent.press(screen.getByLabelText('Готово'));

    await waitFor(() =>
      expect(screen.getByLabelText('Фото 1 из 1: Фото питомца').props.source).toEqual({
        uri: 'file:///new-cropped.jpg',
      }),
    );
    expect(screen.queryByText('Обрезка')).toBeNull();
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith(
      'file:///original.jpg',
      [{ crop: { originX: 180, originY: 0, width: 640, height: 800 } }],
      { compress: 0.9, format: 'jpeg' },
    );

    await fireEvent.press(screen.getByLabelText('Обрезать'));
    await waitFor(() => expect(screen.getByText('Обрезка')).toBeTruthy());
    expect(screen.getByLabelText('4:5').props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByLabelText('Готово'));
    await waitFor(() => expect(manipulator.manipulateAsync).toHaveBeenCalledTimes(2));
    expect(manipulator.manipulateAsync.mock.calls[1]?.[0]).toBe('file:///original.jpg');
  });

  it('blocks an empty pet name, highlights the field and clears the error on typing', async () => {
    await renderWizard({ initialState: makeState(), initialStep: 'petName' });

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();
    expect(screen.getByText('4 / 7')).toBeTruthy();

    await fireEvent(screen.getByTestId('pet-name-field'), 'layout', {
      nativeEvent: { layout: { x: 20, y: 220, width: 320, height: 64 } },
    });

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Напишите кличку питомца')).toBeTruthy();
    expect(screen.getByText('4 / 7')).toBeTruthy();
    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();

    const invalidInput = screen.getByLabelText('Кличка');
    const invalidStyle = StyleSheet.flatten(invalidInput.props.style);

    expect(invalidStyle.borderColor).toBe(colors.danger);

    await fireEvent.changeText(invalidInput, 'Бусинка');

    expect(screen.queryByText('Напишите кличку питомца')).toBeNull();
    expect(screen.queryByTestId('field-error')).toBeNull();
    expect(screen.getByLabelText('Кличка').props.value).toBe('Бусинка');

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Расскажите о питомце')).toBeTruthy();
    expect(screen.getByText('5 / 7')).toBeTruthy();
  });

  it('keeps the pet name when going back and forward', async () => {
    await renderWizard({ initialStep: 'petName' });

    await fireEvent.changeText(screen.getByLabelText('Кличка'), 'Муся');
    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Расскажите о питомце')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('Как зовут питомца?')).toBeTruthy();
    expect(screen.getByLabelText('Кличка').props.value).toBe('Муся');
  });

  it('moves from the optional step with empty fields and keeps typed details', async () => {
    await renderWizard({ initialStep: 'optional' });

    expect(screen.getByText('Добавьте детали')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Особые приметы'), 'Белый носок');
    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(screen.getByText('Опубликовать')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('Добавьте детали')).toBeTruthy();
    expect(screen.getByLabelText('Особые приметы').props.value).toBe('Белый носок');
  });

  it('blocks the required step with the breed error and highlights the field', async () => {
    await renderWizard({
      initialState: makeState({ species: 'cat', eventAt: PAST_EVENT_AT }),
      initialStep: 'required',
    });

    expect(screen.getByText('Расскажите о питомце')).toBeTruthy();
    expect(screen.getByText('5 / 7')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getAllByText('Выберите породу')).toHaveLength(2);
    expect(screen.getByTestId('field-error')).toBeTruthy();
    expect(screen.getByText('5 / 7')).toBeTruthy();

    const breedButton = screen.getByTestId('required-breed-button');
    const breedStyle = StyleSheet.flatten(breedButton.props.style);

    expect(breedStyle.borderColor).toBe(colors.danger);
  });

  it('advances through the required step as each field gets filled', async () => {
    await renderWizard({
      initialState: makeState({ species: 'cat', eventAt: PAST_EVENT_AT }),
      initialStep: 'required',
    });

    await fireEvent.press(screen.getByText('Далее'));
    expect(screen.getAllByText('Выберите породу')).toHaveLength(2);

    await fireEvent.press(screen.getByLabelText('Порода'));
    await fireEvent.changeText(screen.getByLabelText('Поиск породы'), 'мейн');
    await fireEvent.press(screen.getByLabelText('Мейн-кун'));

    expect(screen.queryByText('Выберите породу')).toBeNull();

    await fireEvent.press(screen.getByText('Далее'));
    expect(screen.getByText('Укажите пол')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Девочка'));
    expect(screen.queryByText('Укажите пол')).toBeNull();

    await fireEvent.press(screen.getByText('Далее'));
    expect(screen.getByText('Выберите хотя бы один окрас')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Чёрный'));
    expect(screen.queryByText('Выберите хотя бы один окрас')).toBeNull();

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Добавьте детали')).toBeTruthy();
    expect(screen.getByText('6 / 7')).toBeTruthy();
  });

  it('shows the future time error on the required step', async () => {
    await renderWizard({
      initialState: makeState({
        species: 'cat',
        breedId: 4,
        sex: 'male',
        colorIds: [1],
        eventAt: new Date(2099, 0, 1, 12, 0, 0, 0).toISOString(),
      }),
      initialStep: 'required',
    });

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
    expect(screen.getByText('5 / 7')).toBeTruthy();
  });

  it('renders the contacts step and fills the fields from the profile', async () => {
    await renderWizard({
      initialState: makeState(),
      initialStep: 'contacts',
    });

    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(
      screen.getByText(
        'Укажите ваши контактные данные. Или оставьте поля пустыми – вам всегда смогут написать в директе',
      ),
    ).toBeTruthy();
    expect(screen.getByText('7 / 7')).toBeTruthy();
    expect(screen.getByText('Опубликовать')).toBeTruthy();
    expect(screen.getByLabelText('Телефон').props.value).toBe('');
    expect(screen.getByLabelText('WhatsApp').props.value).toBe('');
    expect(screen.getByLabelText('Telegram').props.value).toBe('');

    await fireEvent.press(screen.getByRole('button', { name: 'Заполнить из профиля' }));

    expect(screen.getByLabelText('Телефон').props.value).toBe(LOST_DEMO_CONTACTS.phone);
    expect(screen.getByLabelText('WhatsApp').props.value).toBe(LOST_DEMO_CONTACTS.whatsapp);
    expect(screen.getByLabelText('Telegram').props.value).toBe(LOST_DEMO_CONTACTS.telegram);
  });

  it('formats phone and telegram input through the form reducer', async () => {
    await renderWizard({
      initialState: makeState({ contacts: { phone: '', whatsapp: '', telegram: '' } }),
      initialStep: 'contacts',
    });

    await fireEvent.changeText(screen.getByLabelText('Телефон'), '87783894582');
    await fireEvent.changeText(screen.getByLabelText('Telegram'), ' aigul ');

    expect(screen.getByLabelText('Телефон').props.value).toBe('+7 (778) 389-45-82');
    expect(screen.getByLabelText('Telegram').props.value).toBe('@aigul');
  });

  it('publishes through the publishing state to success and goes to the map', async () => {
    jest.useFakeTimers();

    try {
      const onGoToMap = jest.fn();
      const onGoToProfile = jest.fn();

      await renderWizard({
        initialState: makeReadyState(),
        initialStep: 'contacts',
        onGoToMap,
        onGoToProfile,
      });

      await fireEvent.press(screen.getByText('Опубликовать'));

      expect(screen.getByText('Публикуем объявление…')).toBeTruthy();
      expect(screen.getByTestId('publish-publishing')).toBeTruthy();
      expect(screen.queryByText('На карту')).toBeNull();
      expect(screen.queryByText('В профиль')).toBeNull();
      expect(screen.queryByTestId('wizard-header')).toBeNull();
      expect(screen.queryByTestId('wizard-footer')).toBeNull();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      expect(screen.getByText('Объявление опубликовано')).toBeTruthy();
      expect(screen.getByText('Его уже видно на карте и в вашем профиле.')).toBeTruthy();
      expect(screen.getByTestId('publish-success')).toBeTruthy();
      expect(screen.getByTestId('mock-success-poster')).toBeTruthy();

      const records = useMyPostsStore.getState().records;
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        kind: 'lost',
        species: 'cat',
        petName: 'Бусинка',
        breed: 'Британская короткошёрстная',
        sex: 'female',
        colorIds: [5],
        photoFiles: ['photo-0.jpg'],
      });

      await fireEvent.press(screen.getByText('На карту'));

      expect(onGoToMap).toHaveBeenCalledWith(records[0].id);
      expect(onGoToProfile).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows success without a poster when the map snapshot is unavailable', async () => {
    jest.useFakeTimers();

    try {
      preparePosterMapMock.mockResolvedValue(null);
      const onGoToMap = jest.fn();
      const onGoToProfile = jest.fn();

      await renderWizard({
        initialState: makeReadyState(),
        initialStep: 'contacts',
        onGoToMap,
        onGoToProfile,
      });

      await fireEvent.press(screen.getByText('Опубликовать'));
      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });
      await waitFor(() => {
        expect(screen.getByTestId('publish-success')).toBeTruthy();
      });

      expect(preparePosterMapMock).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('mock-success-poster')).toBeNull();
      expect(screen.queryByText('Не удалось подготовить постер. Попробуйте ещё раз.')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('goes to the profile from the success state', async () => {
    jest.useFakeTimers();

    try {
      const onGoToMap = jest.fn();
      const onGoToProfile = jest.fn();

      await renderWizard({
        initialState: makeReadyState(),
        initialStep: 'contacts',
        onGoToMap,
        onGoToProfile,
      });

      await fireEvent.press(screen.getByText('Опубликовать'));
      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      await fireEvent.press(screen.getByText('В профиль'));

      expect(onGoToProfile).toHaveBeenCalledTimes(1);
      expect(onGoToMap).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('publishes with empty contacts and tolerates missing navigation callbacks', async () => {
    jest.useFakeTimers();

    try {
      await renderWizard({
        initialState: makeReadyState({
          contacts: { phone: '', whatsapp: '', telegram: '' },
        }),
        initialStep: 'contacts',
      });

      await fireEvent.press(screen.getByText('Опубликовать'));

      expect(screen.getByText('Публикуем объявление…')).toBeTruthy();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      expect(screen.getByText('Объявление опубликовано')).toBeTruthy();

      await fireEvent.press(screen.getByText('На карту'));
      await fireEvent.press(screen.getByText('В профиль'));

      expect(screen.getByTestId('publish-success')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('blocks an incomplete phone, shows the field error and clears it on input', async () => {
    jest.useFakeTimers();

    try {
      await renderWizard({
        initialState: makeReadyState({
          contacts: { ...LOST_DEMO_CONTACTS, phone: '+7 (777) 12' },
        }),
        initialStep: 'contacts',
      });

      await fireEvent.press(screen.getByText('Опубликовать'));

      expect(screen.getByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeTruthy();
      expect(screen.getByTestId('field-error')).toBeTruthy();
      expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
      expect(screen.getByText('7 / 7')).toBeTruthy();
      expect(screen.queryByTestId('publish-publishing')).toBeNull();

      const invalidPhone = screen.getByLabelText('Телефон');

      expect(StyleSheet.flatten(invalidPhone.props.style).borderColor).toBe(colors.danger);

      await fireEvent.changeText(invalidPhone, '87771234567');

      expect(screen.queryByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeNull();
      expect(screen.queryByTestId('field-error')).toBeNull();
      expect(screen.getByLabelText('Телефон').props.value).toBe('+7 (777) 123-45-67');

      await fireEvent.press(screen.getByText('Опубликовать'));
      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      expect(screen.getByText('Объявление опубликовано')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('clears the contacts error after filling from the profile', async () => {
    await renderWizard({
      initialState: makeReadyState({
        contacts: { ...LOST_DEMO_CONTACTS, phone: '+7 (777) 12' },
      }),
      initialStep: 'contacts',
    });

    await fireEvent.press(screen.getByText('Опубликовать'));

    expect(screen.getByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Заполнить из профиля' }));

    expect(screen.queryByTestId('field-error')).toBeNull();
    expect(screen.getByLabelText('Телефон').props.value).toBe(LOST_DEMO_CONTACTS.phone);
  });

  it('ignores a repeated publish press and schedules a single publish timer', async () => {
    jest.useFakeTimers();
    const timeoutSpy = jest.spyOn(globalThis, 'setTimeout');

    try {
      await renderWizard({
        initialState: makeReadyState(),
        initialStep: 'contacts',
      });

      const publishButton = screen.getByText('Опубликовать');

      await fireEvent.press(publishButton);
      await fireEvent.press(publishButton);

      expect(screen.getByTestId('publish-publishing')).toBeTruthy();

      const publishTimers = timeoutSpy.mock.calls.filter((call) => call[1] === PUBLISH_DURATION_MS);

      expect(publishTimers).toHaveLength(1);

      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      expect(screen.getByText('Объявление опубликовано')).toBeTruthy();
    } finally {
      timeoutSpy.mockRestore();
      jest.useRealTimers();
    }
  });
});

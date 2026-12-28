import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { StyleSheet } from 'react-native';

import { createInitialFoundForm, FOUND_DEMO_CONTACTS } from '@/features/create/found-form';
import type { FoundFormState, FoundWizardStep } from '@/features/create/found-form';
import { formatEventTime } from '@/features/create/date-time';
import { PUBLISH_ERROR_MESSAGE } from '@/features/create/use-wizard-controller';
import { PIN_IMAGES } from '@/features/map/pin-assets';
import * as localPostsStorage from '@/features/posts/local-posts-storage';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { useMyPostsStore } from '@/stores/my-posts';
import { mockMapCanvasPropsRef } from '@/test/map-canvas-mock';
import { resetLocalPostsFiles, seedMockPhoto } from '@/test/local-posts';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors, palette } from '@/theme/tokens';

import { FoundWizard, PUBLISH_DURATION_MS } from './found-wizard';

jest.mock('@/features/map/map-canvas', () => jest.requireActual('@/test/map-canvas-mock'));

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

type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

const imagePicker = ImagePicker as unknown as {
  requestCameraPermissionsAsync: AsyncMock;
  requestMediaLibraryPermissionsAsync: AsyncMock;
  launchCameraAsync: AsyncMock;
  launchImageLibraryAsync: AsyncMock;
};
const manipulator = ImageManipulator as unknown as { manipulateAsync: AsyncMock };

beforeEach(() => {
  resetLocalPostsFiles();
  useMyPostsStore.getState().reset();
  mockMapCanvasPropsRef.current = null;
  imagePicker.requestCameraPermissionsAsync.mockReset();
  imagePicker.requestMediaLibraryPermissionsAsync.mockReset();
  imagePicker.launchCameraAsync.mockReset();
  imagePicker.launchImageLibraryAsync.mockReset();
  imagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  imagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
  manipulator.manipulateAsync.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const PAST_EVENT_AT = new Date(2026, 11, 22, 11, 30, 0, 0).toISOString();

function makeState(overrides: Partial<FoundFormState> = {}): FoundFormState {
  return { ...createInitialFoundForm(NOW), ...overrides };
}

function makeReadyState(overrides: Partial<FoundFormState> = {}): FoundFormState {
  const photoUri = seedMockPhoto('found-photo-1.jpg');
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
    eventAt: PAST_EVENT_AT,
    contacts: { phone: '', whatsapp: '', telegram: '' },
    ...overrides,
  });
}

type RenderWizardProps = {
  initialState?: FoundFormState;
  initialStep?: FoundWizardStep;
  onGoToMap?: (postId?: string) => void;
  onGoToProfile?: () => void;
  publishDurationMs?: number;
};

async function renderWizard(props: RenderWizardProps = {}) {
  const onClose = jest.fn();

  await render(
    <SafeAreaTestProvider>
      <FoundWizard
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

function segmentColor(index: number) {
  return StyleSheet.flatten(
    screen.getByTestId(`wizard-progress-segment-${index}`, {
      includeHiddenElements: true,
    }).props.style,
  ).backgroundColor;
}

describe('FoundWizard', () => {
  it('renders step 1 with the found title, six segments and no footer', async () => {
    await renderWizard();

    expect(screen.getByText('Нашёл питомца')).toBeTruthy();
    expect(screen.getByText('Кого вы нашли?')).toBeTruthy();
    expect(screen.getByText('Выберите, кто это.')).toBeTruthy();
    expect(screen.getByText('1 / 6')).toBeTruthy();
    expect(screen.queryByText('Далее')).toBeNull();
    expect(screen.getByLabelText('Кошка')).toBeTruthy();
    expect(screen.getByLabelText('Собака')).toBeTruthy();
    expect(
      screen.queryByTestId('wizard-progress-segment-6', { includeHiddenElements: true }),
    ).toBeNull();
    expect(segmentColor(0)).toBe(colors.brand);
    expect(segmentColor(1)).toBe(palette.paper['200']);
  });

  it('auto-advances from species selection to photos and keeps the selected species on back', async () => {
    await renderWizard();

    await fireEvent.press(screen.getByLabelText('Собака'));

    expect(screen.getByText('Добавьте фото')).toBeTruthy();
    expect(screen.getByText('2 / 6')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('Кого вы нашли?')).toBeTruthy();
    expect(screen.getByLabelText('Собака').props.accessibilityState).toEqual({ selected: true });
  });

  it('requires at least one photo before leaving step 2', async () => {
    await renderWizard({
      initialState: makeState({ species: 'cat' }),
      initialStep: 'photos',
    });

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Добавьте хотя бы одно фото')).toBeTruthy();
    expect(screen.getByText('2 / 6')).toBeTruthy();
  });

  it('uses the found map copy and purple found pin, then saves the center', async () => {
    await renderWizard({
      initialState: makeState({ species: 'dog' }),
      initialStep: 'map',
    });

    expect(screen.getByText('Где вы его видели?')).toBeTruthy();
    expect(
      screen.getByText(
        'Подвиньте карту и поставьте точку там, где вы видели животное в последний раз.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByTestId('map-step-pin-dog', { includeHiddenElements: true }).props.source,
    ).toBe(PIN_IMAGES['pin-found-dog']);
    expect(screen.getByText('3 / 6')).toBeTruthy();

    await act(() => {
      mockMapCanvasPropsRef.current?.onReady?.();
    });
    await fireEvent.press(screen.getByTestId('map-step-next'));

    expect(screen.getByText('Когда вы его видели?')).toBeTruthy();
    expect(screen.getByText('4 / 6')).toBeTruthy();
  });

  it('renders the centered time step with stacked date and time fields', async () => {
    await renderWizard({
      initialState: makeReadyState({ eventAt: NOW.toISOString() }),
      initialStep: 'time',
    });

    expect(screen.getByText('Когда вы его видели?')).toBeTruthy();
    expect(screen.getByText('Укажите, когда вы видели животное последний раз')).toBeTruthy();
    expect(screen.getByText('Дата')).toBeTruthy();
    expect(screen.getByText('Время')).toBeTruthy();
    expect(screen.getByText(formatEventTime(NOW.toISOString()))).toBeTruthy();
    expect(screen.getByTestId('wizard-centered')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();
  });

  it('blocks a future event time on step 4', async () => {
    await renderWizard({
      initialState: makeReadyState({
        eventAt: new Date(Date.now() + 60_000).toISOString(),
      }),
      initialStep: 'time',
    });

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
    expect(screen.getByText('4 / 6')).toBeTruthy();
  });

  it('renders step 5 with all optional fields and allows advancing when empty', async () => {
    await renderWizard({
      initialState: makeReadyState(),
      initialStep: 'optional',
    });

    expect(screen.getByText('Добавьте, что знаете')).toBeTruthy();
    expect(
      screen.getByText('Любая дополнительная информация поможет быстрее найти хозяина животного'),
    ).toBeTruthy();
    expect(screen.getByText('Не знаю')).toBeTruthy();
    expect(screen.getByText('5 / 6')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();
    expect(screen.queryByText(/Вознаграждение/)).toBeNull();

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('6 / 6')).toBeTruthy();
    expect(screen.getByText('Опубликовать')).toBeTruthy();
  });

  it('keeps optional values when navigating forward to contacts and back', async () => {
    await renderWizard({
      initialState: makeReadyState(),
      initialStep: 'optional',
    });

    await fireEvent.changeText(screen.getByLabelText('Особые приметы'), 'белое пятно');
    await fireEvent.press(screen.getByLabelText('Мальчик'));
    await fireEvent.press(screen.getByLabelText('Чёрный'));

    await fireEvent.press(screen.getByText('Далее'));

    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(screen.getByText('6 / 6')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(screen.getByText('5 / 6')).toBeTruthy();
    expect(screen.getByDisplayValue('белое пятно')).toBeTruthy();
    expect(screen.getByLabelText('Мальчик').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Чёрный').props.accessibilityState).toEqual({ selected: true });
  });

  it('renders contacts empty initially and fills them from the profile', async () => {
    await renderWizard({
      initialState: makeReadyState({ contacts: { phone: '', whatsapp: '', telegram: '' } }),
      initialStep: 'contacts',
    });

    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(screen.getByText('6 / 6')).toBeTruthy();
    expect(screen.getByLabelText('Телефон').props.value).toBe('');
    expect(screen.getByLabelText('WhatsApp').props.value).toBe('');
    expect(screen.getByLabelText('Telegram').props.value).toBe('');

    await fireEvent.press(screen.getByRole('button', { name: 'Заполнить из профиля' }));

    expect(screen.getByLabelText('Телефон').props.value).toBe(FOUND_DEMO_CONTACTS.phone);
    expect(screen.getByLabelText('WhatsApp').props.value).toBe(FOUND_DEMO_CONTACTS.whatsapp);
    expect(screen.getByLabelText('Telegram').props.value).toBe(FOUND_DEMO_CONTACTS.telegram);
    expect(screen.getByText('Опубликовать')).toBeTruthy();
  });

  it('formats phone and telegram input through the found reducer', async () => {
    await renderWizard({
      initialState: makeReadyState({ contacts: { phone: '', whatsapp: '', telegram: '' } }),
      initialStep: 'contacts',
    });

    await fireEvent.changeText(screen.getByLabelText('Телефон'), '87783894582');
    await fireEvent.changeText(screen.getByLabelText('Telegram'), ' aigul ');

    expect(screen.getByLabelText('Телефон').props.value).toBe('+7 (778) 389-45-82');
    expect(screen.getByLabelText('Telegram').props.value).toBe('@aigul');

    await fireEvent.changeText(screen.getByLabelText('Telegram'), '@айгуль');
    expect(screen.getByLabelText('Telegram').props.value).toBe('@айгуль');

    await fireEvent.changeText(screen.getByLabelText('Telegram'), '@aigul_к');
    expect(screen.getByLabelText('Telegram').props.value).toBe('@aigul_к');
  });

  it('rejects a Telegram username with non-English characters on publish', async () => {
    await renderWizard({
      initialState: makeReadyState({
        contacts: { phone: '', whatsapp: '', telegram: '' },
      }),
      initialStep: 'contacts',
    });

    await fireEvent.changeText(screen.getByLabelText('Telegram'), 'айгуль');
    await fireEvent.press(screen.getByText('Опубликовать'));

    expect(screen.getByText('Некорректный username Telegram')).toBeTruthy();
    expect(screen.getByLabelText('Telegram').props.value).toBe('@айгуль');
    expect(screen.queryByTestId('publish-publishing')).toBeNull();
  });

  it('blocks an incomplete phone and clears the error on input', async () => {
    await renderWizard({
      initialState: makeReadyState({
        contacts: { ...FOUND_DEMO_CONTACTS, phone: '+7 (777) 12' },
      }),
      initialStep: 'contacts',
    });

    await fireEvent.press(screen.getByText('Опубликовать'));

    expect(screen.getByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeTruthy();
    expect(screen.getByTestId('field-error')).toBeTruthy();
    expect(screen.getByText('6 / 6')).toBeTruthy();
    expect(screen.queryByTestId('publish-publishing')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Телефон'), '87771234567');

    expect(screen.queryByText('Введите телефон полностью: +7 (777) 000-00-00')).toBeNull();
    expect(screen.getByLabelText('Телефон').props.value).toBe('+7 (777) 123-45-67');
  });

  it('publishes through publishing to success and navigates to the map or profile', async () => {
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

      const publishLabel = screen.getByText('Опубликовать');

      await fireEvent.press(publishLabel);
      await fireEvent.press(publishLabel);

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

      const records = useMyPostsStore.getState().records;
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        kind: 'found',
        species: 'cat',
        sex: null,
        petName: null,
        breedId: null,
        breed: 'Порода не указана',
        colorIds: [],
        rewardKzt: null,
        contacts: {},
        photoFiles: ['photo-0.jpg'],
      });

      await fireEvent.press(screen.getByText('На карту'));

      expect(onGoToMap).toHaveBeenCalledWith(records[0].id);
      expect(onGoToProfile).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('goes to the profile from success and allows publishing with empty contacts', async () => {
    jest.useFakeTimers();

    try {
      const onGoToProfile = jest.fn();

      await renderWizard({
        initialState: makeReadyState({
          contacts: { phone: '', whatsapp: '', telegram: '' },
        }),
        initialStep: 'contacts',
        onGoToProfile,
      });

      await fireEvent.press(screen.getByText('Опубликовать'));

      expect(screen.getByText('Публикуем объявление…')).toBeTruthy();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      await fireEvent.press(screen.getByText('В профиль'));

      expect(onGoToProfile).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('schedules a single publish timer on repeated publish presses', async () => {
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

      const publishTimers = timeoutSpy.mock.calls.filter((call) => call[1] === PUBLISH_DURATION_MS);

      expect(publishTimers).toHaveLength(1);
      expect(screen.getByTestId('publish-publishing')).toBeTruthy();
    } finally {
      timeoutSpy.mockRestore();
      jest.useRealTimers();
    }
  });

  it('closes from the header on step 1 and loses entered data without a draft', async () => {
    const first = await renderWizard();

    await fireEvent.press(screen.getByLabelText('Закрыть'));
    expect(first.onClose).toHaveBeenCalledTimes(1);

    const later = await renderWizard({
      initialState: makeReadyState(),
      initialStep: 'optional',
    });

    await fireEvent.changeText(screen.getByLabelText('Особые приметы'), 'черновик');
    await fireEvent.press(screen.getByLabelText('Закрыть'));
    expect(later.onClose).toHaveBeenCalledTimes(1);

    await renderWizard({
      initialState: makeReadyState(),
      initialStep: 'optional',
    });

    expect(screen.getByLabelText('Особые приметы').props.value).toBe('');
    expect(screen.queryByText('Черновик сохранён')).toBeNull();
  });

  it('writes the published found post to the local store and keeps fixtures intact', async () => {
    jest.useFakeTimers();

    try {
      const sampleBefore = SAMPLE_POSTS.map((post) => post.id);

      await renderWizard({
        initialState: makeReadyState({
          contacts: { ...FOUND_DEMO_CONTACTS },
        }),
        initialStep: 'contacts',
      });

      await fireEvent.press(screen.getByText('Опубликовать'));
      await act(async () => {
        await jest.advanceTimersByTimeAsync(PUBLISH_DURATION_MS);
      });

      expect(screen.getByTestId('publish-success')).toBeTruthy();

      const records = useMyPostsStore.getState().records;
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        kind: 'found',
        petName: null,
        rewardKzt: null,
        contacts: {
          phone: '+7 (777) 123-45-67',
          whatsapp: '77771234567',
          telegram: 'donatorex',
        },
      });
      expect(SAMPLE_POSTS.map((post) => post.id)).toEqual(sampleBefore);
    } finally {
      jest.useRealTimers();
    }
  });

  it('returns to the contacts step with an error when saving fails and allows retry', async () => {
    const state = makeReadyState({
      photos: [
        {
          id: 'photo-1',
          uri: 'file:///mock/cache/missing-publish.jpg',
          originalUri: 'file:///mock/cache/missing-publish.jpg',
          cropRatio: 'original',
        },
      ],
    });

    await renderWizard({ initialState: state, initialStep: 'contacts' });

    await fireEvent.press(screen.getByText('Опубликовать'));

    await waitFor(() => {
      expect(screen.getByText(PUBLISH_ERROR_MESSAGE)).toBeTruthy();
    });
    expect(screen.queryByTestId('publish-publishing')).toBeNull();
    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
    expect(screen.getByText('6 / 6')).toBeTruthy();
    expect(useMyPostsStore.getState().records).toEqual([]);

    await fireEvent.press(screen.getByText('Опубликовать'));

    await waitFor(() => {
      expect(screen.getByText(PUBLISH_ERROR_MESSAGE)).toBeTruthy();
    });
    expect(screen.getByText('Как с вами связаться?')).toBeTruthy();
  });

  it('publishes successfully on retry after a storage failure', async () => {
    const spy = jest
      .spyOn(localPostsStorage, 'saveLocalPostPhotos')
      .mockRejectedValueOnce(new Error('disk full'));

    try {
      await renderWizard({
        initialState: makeReadyState(),
        initialStep: 'contacts',
        publishDurationMs: 1,
      });

      await fireEvent.press(screen.getByText('Опубликовать'));

      await waitFor(() => {
        expect(screen.getByText(PUBLISH_ERROR_MESSAGE)).toBeTruthy();
      });
      expect(useMyPostsStore.getState().records).toEqual([]);

      await fireEvent.press(screen.getByText('Опубликовать'));

      await waitFor(() => {
        expect(screen.getByTestId('publish-success')).toBeTruthy();
      });
      expect(useMyPostsStore.getState().records).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
  });
});

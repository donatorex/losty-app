import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Alert, AppState, Linking } from 'react-native';
import type { AlertButton, AppStateStatus } from 'react-native';

import { setReducedMotionForTest } from '@/test/reanimated-mock';
import {
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  hasServicesEnabledAsync,
  makeMockLocation,
  makePermission,
  requestForegroundPermissionsAsync,
  resetExpoLocationMock,
  watchPositionAsync,
} from '@/test/expo-location-mock';
import type {
  MockLocationObject,
  MockLocationPermission,
  WatchCallback,
} from '@/test/expo-location-mock';

import { LOCATION_TIMEOUT_MS } from './my-location';
import { useMyLocation } from './use-my-location';

type AlertCall = {
  title: string;
  message: string;
  buttons: AlertButton[];
};

let alerts: AlertCall[] = [];

function spyOnAlert() {
  return jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
    alerts.push({
      title: String(title),
      message: message ? String(message) : '',
      buttons: buttons ?? [],
    });
  });
}

async function pressAlertButton(text: string) {
  const last = alerts[alerts.length - 1];
  if (!last) throw new Error('No alert shown');
  const button = last.buttons.find((item) => item.text === text);
  if (!button?.onPress) throw new Error(`No alert button: ${text}`);
  await act(async () => {
    button.onPress?.();
  });
}

beforeEach(() => {
  resetExpoLocationMock();
  setReducedMotionForTest(true);
  alerts = [];
  spyOnAlert();
  jest.spyOn(Linking, 'openSettings').mockImplementation(async () => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  setReducedMotionForTest(false);
});

describe('useMyLocation', () => {
  it('starts watching silently when permission is already granted and moves the dot', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let callback: WatchCallback | undefined;
    const remove = jest.fn();
    watchPositionAsync.mockImplementation(async (_options, next) => {
      callback = next;
      return { remove };
    });

    const { result, unmount } = await renderHook(() =>
      useMyLocation({ active: true, ready: true }),
    );

    await waitFor(() => expect(watchPositionAsync).toHaveBeenCalledTimes(1));
    expect(watchPositionAsync).toHaveBeenCalledWith(
      { accuracy: 4 },
      expect.any(Function),
      expect.any(Function),
    );
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(result.current.position).toBeNull();

    await act(async () => {
      callback?.(makeMockLocation(76.95, 43.25, 12));
    });
    expect(result.current.position).toEqual({ lng: 76.95, lat: 43.25, accuracy: 12 });

    await act(async () => {
      callback?.(makeMockLocation(37.6173, 55.7558, 20));
    });
    expect(result.current.position).toBeNull();
    expect(Alert.alert).not.toHaveBeenCalled();

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('requests permission once when the map opens and starts watching', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('undetermined'));
    requestForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let callback: WatchCallback | undefined;
    const remove = jest.fn();
    watchPositionAsync.mockImplementation(async (_options, next) => {
      callback = next;
      return { remove };
    });

    const { result, unmount } = await renderHook(() =>
      useMyLocation({ active: true, ready: true }),
    );

    await waitFor(() => expect(requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(watchPositionAsync).toHaveBeenCalledTimes(1));
    expect(Alert.alert).not.toHaveBeenCalled();

    await act(async () => {
      callback?.(makeMockLocation(76.95, 43.25, 9));
    });
    expect(result.current.position).toEqual({ lng: 76.95, lat: 43.25, accuracy: 9 });
    expect(result.current.busy).toBe(false);

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('keeps the permission request alive when the system dialog makes the app inactive', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('undetermined'));
    let resolvePermission: (value: MockLocationPermission) => void = () => undefined;
    requestForegroundPermissionsAsync.mockImplementation(
      () =>
        new Promise<MockLocationPermission>((resolve) => {
          resolvePermission = resolve;
        }),
    );
    let listener: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'change') {
        listener = handler as (state: AppStateStatus) => void;
      }
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });

    await renderHook(() => useMyLocation({ active: true, ready: true }));

    await waitFor(() => expect(requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1));
    await act(async () => {
      listener?.('inactive');
    });
    expect(Alert.alert).not.toHaveBeenCalled();

    await act(async () => {
      resolvePermission(makePermission('granted'));
    });

    await waitFor(() => expect(watchPositionAsync).toHaveBeenCalledTimes(1));
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('does not alert when the initial permission prompt is denied', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('undetermined'));
    requestForegroundPermissionsAsync.mockResolvedValue(makePermission('denied', false));

    const { result } = await renderHook(() => useMyLocation({ active: true, ready: true }));

    await waitFor(() => expect(requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1));
    expect(watchPositionAsync).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(result.current.position).toBeNull();
    expect(result.current.busy).toBe(false);
  });

  it('stops watching and clears the dot when the screen loses focus', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let callback: WatchCallback | undefined;
    const remove = jest.fn();
    watchPositionAsync.mockImplementation(async (_options, next) => {
      callback = next;
      return { remove };
    });

    const { result, rerender } = await renderHook(
      ({ active }: { active: boolean }) => useMyLocation({ active, ready: true }),
      { initialProps: { active: true } },
    );

    await waitFor(() => expect(watchPositionAsync).toHaveBeenCalledTimes(1));
    await act(async () => {
      callback?.(makeMockLocation(76.95, 43.25));
    });
    expect(result.current.position).not.toBeNull();

    await rerender({ active: false });

    await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
    expect(result.current.position).toBeNull();
  });

  it('centers on the current position on tap and ignores duplicate taps', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let resolvePosition: (value: MockLocationObject) => void = () => undefined;
    getCurrentPositionAsync.mockImplementation(
      () =>
        new Promise<MockLocationObject>((resolve) => {
          resolvePosition = resolve;
        }),
    );
    const onLocated = jest.fn();

    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });
    await waitFor(() => expect(result.current.busy).toBe(true));
    expect(getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 4 });

    await act(async () => {
      result.current.locate();
    });
    expect(getCurrentPositionAsync).toHaveBeenCalledTimes(1);
    expect(requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();

    await act(async () => {
      resolvePosition(makeMockLocation(76.95, 43.25, 8));
    });

    await waitFor(() =>
      expect(onLocated).toHaveBeenCalledWith({ lng: 76.95, lat: 43.25, accuracy: 8 }),
    );
    expect(result.current.position).toEqual({ lng: 76.95, lat: 43.25, accuracy: 8 });
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it('holds busy during the camera flight unless Reduce Motion is enabled', async () => {
    setReducedMotionForTest(false);
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockResolvedValue(makeMockLocation(76.95, 43.25));
    const onLocated = jest.fn();

    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });

    await waitFor(() => expect(onLocated).toHaveBeenCalledTimes(1));
    expect(result.current.busy).toBe(true);
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it('shows the access alert when permission is denied and opens Settings', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('denied', false));
    requestForegroundPermissionsAsync.mockResolvedValue(makePermission('denied', false));
    const onLocated = jest.fn();

    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(alerts[0]).toMatchObject({
      title: 'Нет доступа к геолокации',
      message: 'Разрешите Losty доступ к вашему местоположению в Настройках.',
    });
    expect(alerts[0]?.buttons.map((button) => button.text)).toEqual([
      'Отмена',
      'Открыть Настройки',
    ]);
    expect(requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(getCurrentPositionAsync).not.toHaveBeenCalled();
    expect(onLocated).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(true);

    await pressAlertButton('Открыть Настройки');

    expect(Linking.openSettings).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(false);
    expect(result.current.position).toBeNull();
  });

  it('prioritizes disabled location services over the permission request', async () => {
    hasServicesEnabledAsync.mockResolvedValue(false);
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('undetermined'));

    const { result } = await renderHook(() => useMyLocation({ active: true, ready: true }));

    await act(async () => {
      result.current.locate();
    });

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(alerts[0]).toMatchObject({
      title: 'Геолокация выключена',
      message: 'Включите службы геолокации в Настройках, чтобы показать ваше местоположение.',
    });
    expect(requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(getCurrentPositionAsync).not.toHaveBeenCalled();

    await pressAlertButton('Отмена');
    expect(result.current.busy).toBe(false);
  });

  it('shows the outside-Almaty alert and does not move the camera or mark the point', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockResolvedValue(makeMockLocation(37.6173, 55.7558));
    const onLocated = jest.fn();

    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(alerts[0]).toMatchObject({
      title: 'Вы сейчас вне зоны Алматы',
      message:
        'Losty работает в Алматы. Когда вы окажетесь в зоне города, синяя точка появится на карте.',
    });
    expect(onLocated).not.toHaveBeenCalled();
    expect(result.current.position).toBeNull();

    await pressAlertButton('Понятно');
    expect(result.current.busy).toBe(false);
  });

  it('shows the unavailable alert when the position cannot be determined', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockRejectedValue(new Error('no signal'));
    const onLocated = jest.fn();

    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(alerts[0]).toMatchObject({
      title: 'Не удалось определить местоположение',
      message: 'Попробуйте ещё раз чуть позже.',
    });
    expect(onLocated).not.toHaveBeenCalled();

    await pressAlertButton('Понятно');
    expect(result.current.busy).toBe(false);
  });

  it('times out a hanging position request after 10 seconds', async () => {
    jest.useFakeTimers();
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    getCurrentPositionAsync.mockImplementation(
      () => new Promise<MockLocationObject>(() => undefined),
    );

    const { result } = await renderHook(() => useMyLocation({ active: true, ready: true }));

    await act(async () => {
      result.current.locate();
    });
    expect(getCurrentPositionAsync).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(LOCATION_TIMEOUT_MS);
      await Promise.resolve();
    });

    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(alerts[0]?.title).toBe('Не удалось определить местоположение');

    await pressAlertButton('Понятно');
    expect(result.current.busy).toBe(false);
  });

  it('ignores an in-flight locate result after the app goes to background', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let resolvePosition: (value: MockLocationObject) => void = () => undefined;
    getCurrentPositionAsync.mockImplementation(
      () =>
        new Promise<MockLocationObject>((resolve) => {
          resolvePosition = resolve;
        }),
    );
    let listener: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'change') {
        listener = handler as (state: AppStateStatus) => void;
      }
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    const onLocated = jest.fn();
    const { result } = await renderHook(() =>
      useMyLocation({ active: true, ready: true, onLocated }),
    );

    await act(async () => {
      result.current.locate();
    });
    await waitFor(() => expect(getCurrentPositionAsync).toHaveBeenCalledTimes(1));

    await act(async () => {
      listener?.('background');
    });
    await waitFor(() => expect(result.current.busy).toBe(false));

    await act(async () => {
      resolvePosition(makeMockLocation(76.95, 43.25));
    });

    expect(onLocated).not.toHaveBeenCalled();
    expect(result.current.position).toBeNull();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('resets busy and clears the dot when the app goes to background', async () => {
    getForegroundPermissionsAsync.mockResolvedValue(makePermission('granted'));
    let listener: ((state: AppStateStatus) => void) | undefined;
    const removeListener = jest.fn();
    const appStateSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((event, handler) => {
        if (event === 'change') {
          listener = handler as (state: AppStateStatus) => void;
        }
        return { remove: removeListener } as unknown as ReturnType<
          typeof AppState.addEventListener
        >;
      });
    let callback: WatchCallback | undefined;
    const removeWatch = jest.fn();
    watchPositionAsync.mockImplementation(async (_options, next) => {
      callback = next;
      return { remove: removeWatch };
    });

    const { result } = await renderHook(() => useMyLocation({ active: true, ready: true }));

    await waitFor(() => expect(watchPositionAsync).toHaveBeenCalledTimes(1));
    await act(async () => {
      callback?.(makeMockLocation(76.95, 43.25));
    });
    expect(result.current.position).not.toBeNull();

    await act(async () => {
      listener?.('background');
    });

    await waitFor(() => expect(removeWatch).toHaveBeenCalledTimes(1));
    expect(result.current.position).toBeNull();
    expect(result.current.busy).toBe(false);
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(appStateSpy).toHaveBeenCalled();
  });
});

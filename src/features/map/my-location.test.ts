import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Alert, Linking } from 'react-native';
import type { AlertButton } from 'react-native';

import {
  getLocationButtonLift,
  isWithinAlmatyBounds,
  LOCATION_BUTTON_BOTTOM,
  LOCATION_CARD_BOTTOM,
  LOCATION_CARD_GAP,
  LOCATION_RADIUS_HINT_LIFT,
  MY_LOCATION_ALERTS,
  normalizeMyLocationCoords,
  showMyLocationAlert,
} from './my-location';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('my-location helpers', () => {
  it('treats ALMATY_BOUNDS inclusively and rejects non-finite coordinates', () => {
    expect(isWithinAlmatyBounds(76.75, 43.05)).toBe(true);
    expect(isWithinAlmatyBounds(77.15, 43.4)).toBe(true);
    expect(isWithinAlmatyBounds(76.945988, 43.264757)).toBe(true);
    expect(isWithinAlmatyBounds(76.7499, 43.25)).toBe(false);
    expect(isWithinAlmatyBounds(77.1501, 43.25)).toBe(false);
    expect(isWithinAlmatyBounds(76.95, 43.0499)).toBe(false);
    expect(isWithinAlmatyBounds(76.95, 43.4001)).toBe(false);
    expect(isWithinAlmatyBounds(Number.NaN, 43.25)).toBe(false);
    expect(isWithinAlmatyBounds(76.95, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('normalizes valid coordinates and rejects broken ones', () => {
    expect(normalizeMyLocationCoords({ longitude: 76.95, latitude: 43.25, accuracy: 12 })).toEqual({
      lng: 76.95,
      lat: 43.25,
      accuracy: 12,
    });
    expect(normalizeMyLocationCoords({ longitude: 76.95, latitude: 43.25, accuracy: -5 })).toEqual({
      lng: 76.95,
      lat: 43.25,
      accuracy: 0,
    });
    expect(
      normalizeMyLocationCoords({ longitude: 76.95, latitude: 43.25, accuracy: Number.NaN }),
    ).toEqual({ lng: 76.95, lat: 43.25, accuracy: 0 });
    expect(normalizeMyLocationCoords(null)).toBeNull();
    expect(normalizeMyLocationCoords({ longitude: Number.NaN, latitude: 43.25 })).toBeNull();
    expect(normalizeMyLocationCoords({ longitude: 76.95, latitude: null })).toBeNull();
  });

  it('lifts the button above the mini card or the radius hint', () => {
    expect(getLocationButtonLift({ cardVisible: false, cardHeight: 0, radiusActive: false })).toBe(
      0,
    );
    expect(getLocationButtonLift({ cardVisible: false, cardHeight: 0, radiusActive: true })).toBe(
      LOCATION_RADIUS_HINT_LIFT,
    );
    expect(getLocationButtonLift({ cardVisible: true, cardHeight: 0, radiusActive: true })).toBe(
      LOCATION_RADIUS_HINT_LIFT,
    );
    expect(getLocationButtonLift({ cardVisible: true, cardHeight: 120, radiusActive: true })).toBe(
      120 + LOCATION_CARD_BOTTOM + LOCATION_CARD_GAP - LOCATION_BUTTON_BOTTOM,
    );
  });

  it('keeps the approved alert copy for every reason', () => {
    expect(MY_LOCATION_ALERTS['permission-denied']).toMatchObject({
      title: 'Нет доступа к геолокации',
      message: 'Разрешите Losty доступ к вашему местоположению в Настройках.',
      buttons: [{ text: 'Отмена', style: 'cancel' }, { text: 'Открыть Настройки' }],
    });
    expect(MY_LOCATION_ALERTS['services-disabled']).toMatchObject({
      title: 'Геолокация выключена',
      message: 'Включите службы геолокации в Настройках, чтобы показать ваше местоположение.',
      buttons: [{ text: 'Отмена', style: 'cancel' }, { text: 'Открыть Настройки' }],
    });
    expect(MY_LOCATION_ALERTS['outside-bounds']).toMatchObject({
      title: 'Вы сейчас вне зоны Алматы',
      message:
        'Losty работает в Алматы. Когда вы окажетесь в зоне города, синяя точка появится на карте.',
      buttons: [{ text: 'Понятно' }],
    });
    expect(MY_LOCATION_ALERTS.unavailable).toMatchObject({
      title: 'Не удалось определить местоположение',
      message: 'Попробуйте ещё раз чуть позже.',
      buttons: [{ text: 'Понятно' }],
    });
  });

  it('opens system Settings from the alert and resolves when a button is pressed', async () => {
    let buttons: AlertButton[] = [];
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, actions) => {
      buttons = actions ?? [];
    });
    const openSettingsSpy = jest
      .spyOn(Linking, 'openSettings')
      .mockImplementation(async () => undefined);

    const pending = showMyLocationAlert('permission-denied');

    expect(alertSpy).toHaveBeenCalledWith(
      'Нет доступа к геолокации',
      'Разрешите Losty доступ к вашему местоположению в Настройках.',
      expect.any(Array),
      { cancelable: false },
    );

    const settingsButton = buttons.find((button) => button.text === 'Открыть Настройки');
    settingsButton?.onPress?.();
    await pending;

    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
  });
});

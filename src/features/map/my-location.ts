import { Alert, Linking } from 'react-native';

import { ALMATY_BOUNDS } from './config';

export const LOCATION_ZOOM = 15;
export const LOCATION_TIMEOUT_MS = 10_000;
export const LOCATION_BUTTON_EDGE = 16;
export const LOCATION_BUTTON_BOTTOM = 56;
export const LOCATION_BUTTON_SIZE = 44;
export const LOCATION_CARD_BOTTOM = 8;
export const LOCATION_CARD_GAP = 12;
export const LOCATION_RADIUS_HINT_LIFT = 24;

export function getLocationButtonLift({
  cardVisible,
  cardHeight,
  radiusActive,
}: {
  cardVisible: boolean;
  cardHeight: number;
  radiusActive: boolean;
}): number {
  if (cardVisible && cardHeight > 0) {
    return Math.max(
      0,
      cardHeight + LOCATION_CARD_BOTTOM + LOCATION_CARD_GAP - LOCATION_BUTTON_BOTTOM,
    );
  }
  if (radiusActive) return LOCATION_RADIUS_HINT_LIFT;
  return 0;
}

export type MyLocationPosition = {
  lng: number;
  lat: number;
  accuracy: number;
};

export type MyLocationErrorReason =
  'permission-denied' | 'services-disabled' | 'outside-bounds' | 'unavailable';

type MyLocationAlertButton = {
  text: string;
  style?: 'cancel' | 'default';
  action?: 'settings';
};

export type MyLocationAlert = {
  title: string;
  message: string;
  buttons: readonly MyLocationAlertButton[];
};

export const MY_LOCATION_ALERTS: Record<MyLocationErrorReason, MyLocationAlert> = {
  'permission-denied': {
    title: 'Нет доступа к геолокации',
    message: 'Разрешите Losty доступ к вашему местоположению в Настройках.',
    buttons: [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Открыть Настройки', action: 'settings' },
    ],
  },
  'services-disabled': {
    title: 'Геолокация выключена',
    message: 'Включите службы геолокации в Настройках, чтобы показать ваше местоположение.',
    buttons: [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Открыть Настройки', action: 'settings' },
    ],
  },
  'outside-bounds': {
    title: 'Вы сейчас вне зоны Алматы',
    message:
      'Losty работает в Алматы. Когда вы окажетесь в зоне города, синяя точка появится на карте.',
    buttons: [{ text: 'Понятно' }],
  },
  unavailable: {
    title: 'Не удалось определить местоположение',
    message: 'Попробуйте ещё раз чуть позже.',
    buttons: [{ text: 'Понятно' }],
  },
};

export function isWithinAlmatyBounds(lng: number, lat: number): boolean {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  return (
    lng >= ALMATY_BOUNDS.west &&
    lng <= ALMATY_BOUNDS.east &&
    lat >= ALMATY_BOUNDS.south &&
    lat <= ALMATY_BOUNDS.north
  );
}

export function normalizeMyLocationCoords(
  coords:
    | {
        longitude?: number | null;
        latitude?: number | null;
        accuracy?: number | null;
      }
    | null
    | undefined,
): MyLocationPosition | null {
  if (!coords) return null;
  const { longitude, latitude, accuracy } = coords;
  if (typeof longitude !== 'number' || !Number.isFinite(longitude)) return null;
  if (typeof latitude !== 'number' || !Number.isFinite(latitude)) return null;

  return {
    lng: longitude,
    lat: latitude,
    accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) ? Math.max(0, accuracy) : 0,
  };
}

export function showMyLocationAlert(reason: MyLocationErrorReason): Promise<void> {
  const config = MY_LOCATION_ALERTS[reason];

  return new Promise((resolve) => {
    Alert.alert(
      config.title,
      config.message,
      config.buttons.map((button) => ({
        text: button.text,
        style: button.style,
        onPress: () => {
          if (button.action === 'settings') {
            void Linking.openSettings().catch(() => undefined);
          }
          resolve();
        },
      })),
      { cancelable: false },
    );
  });
}

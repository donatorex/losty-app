import { jest } from '@jest/globals';

export const Accuracy = {
  Lowest: 1,
  Low: 2,
  Balanced: 3,
  High: 4,
  Highest: 5,
  BestForNavigation: 6,
} as const;

export type MockPermissionStatus = 'granted' | 'denied' | 'undetermined';

export type MockLocationPermission = {
  status: MockPermissionStatus;
  granted: boolean;
  canAskAgain: boolean;
};

export type MockLocationCoords = {
  longitude: number;
  latitude: number;
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
};

export type MockLocationObject = {
  coords: MockLocationCoords;
  timestamp: number;
};

export type WatchCallback = (location: MockLocationObject) => void;

export function makePermission(
  status: MockPermissionStatus,
  canAskAgain = status !== 'denied',
): MockLocationPermission {
  return { status, granted: status === 'granted', canAskAgain };
}

export function makeMockLocation(
  longitude: number,
  latitude: number,
  accuracy = 10,
): MockLocationObject {
  return {
    coords: {
      longitude,
      latitude,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  };
}

export const hasServicesEnabledAsync = jest.fn(async () => true);

export const getForegroundPermissionsAsync = jest.fn(async () => makePermission('undetermined'));

export const requestForegroundPermissionsAsync = jest.fn(async () => makePermission('granted'));

export const getLastKnownPositionAsync = jest.fn(
  async (_options?: unknown): Promise<MockLocationObject | null> => null,
);

export const getCurrentPositionAsync = jest.fn(async (_options?: unknown) =>
  makeMockLocation(76.945988, 43.264757),
);

export const watchPositionAsync = jest.fn(
  async (
    _options: unknown,
    _callback: WatchCallback,
    _errorHandler?: (error: unknown) => void,
  ) => ({
    remove: jest.fn(),
  }),
);

export function resetExpoLocationMock() {
  hasServicesEnabledAsync.mockReset();
  hasServicesEnabledAsync.mockImplementation(async () => true);

  getForegroundPermissionsAsync.mockReset();
  getForegroundPermissionsAsync.mockImplementation(async () => makePermission('undetermined'));

  requestForegroundPermissionsAsync.mockReset();
  requestForegroundPermissionsAsync.mockImplementation(async () => makePermission('granted'));

  getLastKnownPositionAsync.mockReset();
  getLastKnownPositionAsync.mockImplementation(async () => null);

  getCurrentPositionAsync.mockReset();
  getCurrentPositionAsync.mockImplementation(async (_options?: unknown) =>
    makeMockLocation(76.945988, 43.264757),
  );

  watchPositionAsync.mockReset();
  watchPositionAsync.mockImplementation(
    async (
      _options: unknown,
      _callback: WatchCallback,
      _errorHandler?: (error: unknown) => void,
    ) => ({ remove: jest.fn() }),
  );
}

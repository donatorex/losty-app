import * as Location from 'expo-location';

import { isWithinAlmatyBounds, normalizeMyLocationCoords } from './my-location';
import type { MyLocationPosition } from './my-location';

const LAST_KNOWN_MAX_AGE_MS = 5 * 60_000;
const LAST_KNOWN_REQUIRED_ACCURACY_M = 2_000;
const CURRENT_POSITION_TIMEOUT_MS = 3_000;

function normalizeLocationObject(
  location: Location.LocationObject | null | undefined,
): MyLocationPosition | null {
  if (!location) return null;
  return normalizeMyLocationCoords(location.coords);
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), ms);
  });

  try {
    return await Promise.race([promise, timeout]);
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function getCurrentLocationIfGranted(): Promise<MyLocationPosition | null> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) return null;

    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== 'granted') return null;

    const lastKnown = normalizeLocationObject(
      await Location.getLastKnownPositionAsync({
        maxAge: LAST_KNOWN_MAX_AGE_MS,
        requiredAccuracy: LAST_KNOWN_REQUIRED_ACCURACY_M,
      }),
    );
    if (lastKnown && isWithinAlmatyBounds(lastKnown.lng, lastKnown.lat)) {
      return lastKnown;
    }

    const current = normalizeLocationObject(
      await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        CURRENT_POSITION_TIMEOUT_MS,
      ),
    );
    if (current && isWithinAlmatyBounds(current.lng, current.lat)) {
      return current;
    }
    return null;
  } catch {
    return null;
  }
}

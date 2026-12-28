import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import {
  isWithinAlmatyBounds,
  LOCATION_TIMEOUT_MS,
  normalizeMyLocationCoords,
  showMyLocationAlert,
} from './my-location';
import type { MyLocationPosition } from './my-location';

type UseMyLocationOptions = {
  active: boolean;
  ready: boolean;
  onLocated?: (position: MyLocationPosition) => void;
};

type UseMyLocationResult = {
  position: MyLocationPosition | null;
  busy: boolean;
  locate: () => void;
};

function normalizeLocationObject(location: Location.LocationObject): MyLocationPosition | null {
  return normalizeMyLocationCoords(location.coords);
}

async function getCurrentPosition(): Promise<MyLocationPosition | null> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS);
  });

  try {
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      timeout,
    ]);
    if (!position) return null;
    return normalizeLocationObject(position);
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeAppState(value: string | null | undefined): AppStateStatus {
  if (
    value === 'active' ||
    value === 'background' ||
    value === 'inactive' ||
    value === 'extension' ||
    value === 'unknown'
  ) {
    return value;
  }
  return 'active';
}

export function useMyLocation({
  active,
  ready,
  onLocated,
}: UseMyLocationOptions): UseMyLocationResult {
  const [position, setPosition] = useState<MyLocationPosition | null>(null);
  const [busy, setBusy] = useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(() =>
    normalizeAppState(AppState.currentState),
  );
  const [permissionGranted, setPermissionGranted] = useState(false);

  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const generationRef = useRef(0);
  const onLocatedRef = useRef(onLocated);
  const autoRequestedRef = useRef(false);
  const permissionRequestRef = useRef<ReturnType<
    typeof Location.requestForegroundPermissionsAsync
  > | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    onLocatedRef.current = onLocated;
  }, [onLocated]);

  const requestPermission = useCallback(() => {
    if (!permissionRequestRef.current) {
      permissionRequestRef.current = Location.requestForegroundPermissionsAsync().finally(() => {
        permissionRequestRef.current = null;
      });
    }
    return permissionRequestRef.current;
  }, []);

  const enabled = active && ready && appState !== 'background';

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppState(nextState);
      if (nextState === 'background') {
        generationRef.current += 1;
        busyRef.current = false;
        setBusy(false);
        setPosition(null);
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (enabled) return;
    generationRef.current += 1;
    busyRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(false);
    setPermissionGranted(false);
    setPosition(null);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function checkAccess() {
      try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (cancelled) return;
        if (!servicesEnabled) {
          setPermissionGranted(false);
          return;
        }
        const permission = await Location.getForegroundPermissionsAsync();
        if (cancelled) return;
        if (permission.status === 'granted') {
          setPermissionGranted(true);
          return;
        }
        if (permission.status === 'undetermined' && permission.canAskAgain) {
          if (autoRequestedRef.current) {
            setPermissionGranted(false);
            return;
          }
          autoRequestedRef.current = true;
          const requested = await requestPermission();
          if (cancelled) return;
          setPermissionGranted(requested.status === 'granted');
          return;
        }
        setPermissionGranted(false);
      } catch {
        if (!cancelled) setPermissionGranted(false);
      }
    }

    void checkAccess();

    return () => {
      cancelled = true;
    };
  }, [enabled, requestPermission]);

  useEffect(() => {
    if (!enabled || !permissionGranted) return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    async function startWatch() {
      try {
        const nextSubscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High },
          (location) => {
            if (cancelled) return;
            const next = normalizeLocationObject(location);
            if (!next || !isWithinAlmatyBounds(next.lng, next.lat)) {
              setPosition(null);
              return;
            }
            setPosition(next);
          },
          () => {
            if (!cancelled) setPosition(null);
          },
        );
        if (cancelled) {
          nextSubscription.remove();
          return;
        }
        subscription = nextSubscription;
      } catch {
        if (!cancelled) setPosition(null);
      }
    }

    void startWatch();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled, permissionGranted]);

  const locate = useCallback(() => {
    if (!enabled || busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    const generation = generationRef.current + 1;
    generationRef.current = generation;

    const isStale = () => !mountedRef.current || generationRef.current !== generation || !enabled;

    const finish = () => {
      if (isStale()) return;
      busyRef.current = false;
      setBusy(false);
    };

    async function run() {
      try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (isStale()) return;
        if (!servicesEnabled) {
          await showMyLocationAlert('services-disabled');
          finish();
          return;
        }

        let permission = await Location.getForegroundPermissionsAsync();
        if (isStale()) return;
        if (permission.status !== 'granted') {
          if (permission.canAskAgain) {
            autoRequestedRef.current = true;
            permission = await requestPermission();
            if (isStale()) return;
          }
          if (permission.status !== 'granted') {
            setPermissionGranted(false);
            await showMyLocationAlert('permission-denied');
            finish();
            return;
          }
        }

        setPermissionGranted(true);

        const next = await getCurrentPosition();
        if (isStale()) return;

        if (!next) {
          await showMyLocationAlert('unavailable');
          finish();
          return;
        }

        if (!isWithinAlmatyBounds(next.lng, next.lat)) {
          setPosition(null);
          await showMyLocationAlert('outside-bounds');
          finish();
          return;
        }

        setPosition(next);
        onLocatedRef.current?.(next);

        const holdMs = reducedMotion ? 0 : motion.sheet;
        if (holdMs > 0) await delay(holdMs);
        finish();
      } catch {
        if (isStale()) return;
        await showMyLocationAlert('unavailable');
        finish();
      }
    }

    void run();
  }, [enabled, reducedMotion, requestPermission]);

  return { position, busy, locate };
}

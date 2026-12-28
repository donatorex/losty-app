import type { CameraRef, ViewState } from '@maplibre/maplibre-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapCanvas } from '@/features/map/map-canvas';
import { ALMATY_CENTER } from '@/features/map/config';
import { getCurrentLocationIfGranted } from '@/features/map/current-location';
import { PIN_IMAGES } from '@/features/map/pin-assets';
import type { CreateFormLocation } from '@/features/create/form-model';
import type { PostKind, Species } from '@/features/posts/sample-posts';
import { colors, radii, shadows } from '@/theme/tokens';

export const MAP_STEP_ZOOM = 15;

type MapStepProps = {
  kind?: PostKind;
  title?: string;
  subtitle?: string;
  species: Species | null;
  location: CreateFormLocation | null;
  onConfirm: (location: CreateFormLocation) => void;
};

function isValidCenter(center: CreateFormLocation): boolean {
  return Number.isFinite(center.lng) && Number.isFinite(center.lat);
}

function resolveInitialCenter(location: CreateFormLocation | null): [number, number] {
  if (location && isValidCenter(location)) {
    return [location.lng, location.lat];
  }
  return ALMATY_CENTER;
}

export function MapStep({
  kind = 'lost',
  title = 'Где пропал питомец?',
  subtitle = 'Подвиньте карту и поставьте точку там, где вы видели его в последний раз.',
  species,
  location,
  onConfirm,
}: MapStepProps) {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [center, setCenter] = useState<CreateFormLocation>(() => {
    const initial = resolveInitialCenter(location);
    return { lng: initial[0], lat: initial[1] };
  });
  const centerRef = useRef<CreateFormLocation>(center);
  const cameraRef = useRef<CameraRef>(null);
  const readyRef = useRef(false);
  const pendingCenterRef = useRef<CreateFormLocation | null>(null);
  const userMovedRef = useRef(false);
  const confirmedRef = useRef(false);

  const updateCenter = useCallback((next: CreateFormLocation) => {
    centerRef.current = next;
    setCenter(next);
  }, []);

  const applyCameraCenter = useCallback(
    (next: CreateFormLocation) => {
      updateCenter(next);
      cameraRef.current?.jumpTo({ center: [next.lng, next.lat], zoom: MAP_STEP_ZOOM });
    },
    [updateCenter],
  );

  const hasSavedLocation = location !== null && isValidCenter(location);
  const initialCenter = useMemo<[number, number]>(() => resolveInitialCenter(location), [location]);

  const pinSpecies: Species = species ?? 'cat';
  const pinSource = PIN_IMAGES[`pin-${kind}-${pinSpecies}`];

  useEffect(() => {
    if (hasSavedLocation) return;
    let cancelled = false;

    void getCurrentLocationIfGranted().then((found) => {
      if (cancelled || !found || userMovedRef.current) return;
      const next = { lng: found.lng, lat: found.lat };
      if (readyRef.current) {
        applyCameraCenter(next);
        return;
      }
      pendingCenterRef.current = next;
    });

    return () => {
      cancelled = true;
    };
  }, [applyCameraCenter, hasSavedLocation]);

  const handleReady = useCallback(() => {
    readyRef.current = true;
    setReady(true);
    const pending = pendingCenterRef.current;
    pendingCenterRef.current = null;
    if (pending && !userMovedRef.current) {
      applyCameraCenter(pending);
    }
  }, [applyCameraCenter]);

  const handleInteractionChange = useCallback((active: boolean) => {
    if (active) userMovedRef.current = true;
  }, []);

  const handleError = useCallback(() => {
    readyRef.current = false;
    setReady(false);
  }, []);

  const handleViewStateChange = useCallback(
    (state: ViewState) => {
      const lng = state.center?.[0];
      const lat = state.center?.[1];
      if (
        typeof lng === 'number' &&
        typeof lat === 'number' &&
        Number.isFinite(lng) &&
        Number.isFinite(lat)
      ) {
        updateCenter({ lng, lat });
      }
    },
    [updateCenter],
  );

  const canConfirm = ready && isValidCenter(center);

  const handleConfirm = useCallback(() => {
    const current = centerRef.current;
    if (!canConfirm || confirmedRef.current || !isValidCenter(current)) return;
    confirmedRef.current = true;
    onConfirm({ lng: current.lng, lat: current.lat });
  }, [canConfirm, onConfirm]);

  return (
    <View style={styles.root} testID="map-step">
      <View style={styles.mapContainer} testID="map-step-map">
        <MapCanvas
          cameraRef={cameraRef}
          initialCenter={initialCenter}
          initialZoom={MAP_STEP_ZOOM}
          onError={handleError}
          onInteractionChange={handleInteractionChange}
          onReady={handleReady}
          onViewStateChange={handleViewStateChange}
        />
        <View
          accessibilityElementsHidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.pinLayer}
          testID="map-step-pin"
        >
          <Image
            accessible={false}
            pointerEvents="none"
            source={pinSource}
            style={styles.pin}
            testID={`map-step-pin-${pinSpecies}`}
          />
        </View>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]} testID="map-step-panel">
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={styles.subtitle}>
          {subtitle}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canConfirm }}
          disabled={!canConfirm}
          onPress={handleConfirm}
          style={({ pressed }) => [
            styles.button,
            pressed && canConfirm && styles.buttonPressed,
            !canConfirm && styles.buttonDisabled,
          ]}
          testID="map-step-next"
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.buttonLabel}>
            Далее
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.background,
  },
  mapContainer: {
    flex: 1,
    minHeight: 0,
  },
  pinLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    width: 46,
    height: 46,
    resizeMode: 'contain',
    ...shadows['1'],
  },
  sheet: {
    paddingTop: 18,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    ...shadows['2'],
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.text,
  },
  subtitle: {
    marginTop: 7,
    marginBottom: 16,
    maxWidth: 330,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textMuted,
  },
  button: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  buttonPressed: {
    backgroundColor: colors.brandPressed,
  },
  buttonDisabled: {
    opacity: 0.72,
  },
  buttonLabel: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.16,
    color: colors.text,
  },
});

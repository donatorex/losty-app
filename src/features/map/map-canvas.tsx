import { Camera, Map } from '@maplibre/maplibre-react-native';
import type {
  CameraRef,
  MapRef,
  PressEvent,
  ViewState,
  ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import type { NativeSyntheticEvent } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';

import {
  ALMATY_CENTER,
  ALMATY_MAX_BOUNDS,
  ALMATY_ZOOM,
  getMapStyleUrl,
  hasMapTilerKey,
} from './config';
import { colors, spacing, typography } from '@/theme/tokens';

type Status = 'loading' | 'ready' | 'error';

type MapCanvasProps = {
  children?: ReactNode;
  cameraRef?: Ref<CameraRef>;
  mapRef?: Ref<MapRef>;
  initialCenter?: [number, number];
  initialZoom?: number;
  initialBearing?: number;
  onFrame?: () => void;
  onInteractionChange?: (active: boolean) => void;
  onLongPress?: (event: NativeSyntheticEvent<PressEvent>) => void;
  onPress?: (event: NativeSyntheticEvent<PressEvent>) => void;
  onViewStateChange?: (state: ViewState) => void;
  onViewStateChanging?: (state: ViewStateChangeEvent) => void;
  onUserInteractionStart?: () => void;
  onReady?: () => void;
  onError?: () => void;
};

export function MapCanvas({
  children,
  cameraRef,
  mapRef,
  initialCenter = ALMATY_CENTER,
  initialZoom = ALMATY_ZOOM,
  initialBearing = 0,
  onFrame,
  onInteractionChange,
  onLongPress,
  onPress,
  onViewStateChange,
  onViewStateChanging,
  onUserInteractionStart,
  onReady,
  onError,
}: MapCanvasProps) {
  const [status, setStatus] = useState<Status>('loading');
  const hasKey = hasMapTilerKey();

  useEffect(() => {
    if (!hasKey || status === 'error') {
      onError?.();
    }
  }, [hasKey, onError, status]);

  const handleRegionWillChange = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      onInteractionChange?.(true);
      if (event.nativeEvent.userInteraction) {
        onUserInteractionStart?.();
      }
    },
    [onInteractionChange, onUserInteractionStart],
  );

  const handleRegionChanging = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      onViewStateChanging?.(event.nativeEvent);
    },
    [onViewStateChanging],
  );

  const handleRegionChange = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      onViewStateChange?.(event.nativeEvent);
      onInteractionChange?.(false);
    },
    [onInteractionChange, onViewStateChange],
  );

  if (!hasKey) {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.text}>Нет ключа MapTiler</Text>
          <Text style={styles.mutedText}>
            Добавь EXPO_PUBLIC_MAPTILER_KEY в .env и перезапусти dev-сервер.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Map
        ref={mapRef}
        style={styles.map}
        mapStyle={getMapStyleUrl()}
        attribution
        logo={false}
        compass={false}
        tintColor={colors.text}
        doubleTapZoom={false}
        doubleTapHoldZoom={false}
        onLongPress={onLongPress}
        onPress={onPress}
        onDidFinishLoadingMap={() => {
          setStatus('ready');
          onReady?.();
        }}
        onDidFailLoadingMap={() => setStatus('error')}
        onDidFinishRenderingFrame={onFrame}
        onRegionWillChange={handleRegionWillChange}
        onRegionIsChanging={onViewStateChanging ? handleRegionChanging : undefined}
        onRegionDidChange={handleRegionChange}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{ center: initialCenter, zoom: initialZoom, bearing: initialBearing }}
          maxBounds={ALMATY_MAX_BOUNDS}
          minZoom={9}
          maxZoom={18}
        />
        {children}
      </Map>

      {status === 'loading' ? (
        <View pointerEvents="none" style={styles.center}>
          <Text style={styles.text}>Загружаем карту Алматы…</Text>
        </View>
      ) : null}

      {status === 'error' ? (
        <View style={styles.center}>
          <Text style={styles.text}>
            Не удалось загрузить стиль. Проверь ключ MapTiler и интернет.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  text: {
    ...typography.body,
    color: colors.text,
    textAlign: 'center',
  },
  mutedText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

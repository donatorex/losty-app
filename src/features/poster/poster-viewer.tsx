import { useCallback, useRef, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hexToRgba } from '@/theme/color';
import { colors, palette, radii, typography } from '@/theme/tokens';

import { PosterSkeleton } from './poster-skeleton';
import { PosterSurface } from './poster-surface';
import type { PosterCaptureView } from './poster-surface';
import type { PosterWebViewInstance } from './poster-webview';
import { usePosterExport } from './use-poster-export';

export type PosterViewerProps = {
  cacheKey: string;
  html: string;
  postId: string;
  onClose: () => void;
};

export function PosterViewer({ cacheKey, html, postId, onClose }: PosterViewerProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const webViewRef = useRef<PosterWebViewInstance>(null);
  const captureViewRef = useRef<PosterCaptureView>(null);
  const [ready, setReady] = useState(false);
  const exporter = usePosterExport({
    cacheKey,
    webViewRef,
    captureViewRef,
    ready,
    postId,
  });

  const busy = exporter.active !== null;

  const exportWebErrorHandler = exporter.handleWebError;
  const handleWebError = useCallback(
    (message: string) => {
      setReady(false);
      exportWebErrorHandler(message);
    },
    [exportWebErrorHandler],
  );

  return (
    <Modal
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={() => {
        if (!busy) onClose();
      }}
      presentationStyle="fullScreen"
      visible
    >
      <StatusBar style="light" />
      <View style={styles.root}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Pressable
            accessibilityLabel="Закрыть постер"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            hitSlop={8}
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
            testID="poster-viewer-close"
          >
            <SymbolView name="xmark" size={19} tintColor={palette.paper['0']} weight="semibold" />
          </Pressable>
        </View>

        <View style={styles.body}>
          <PosterSurface
            captureViewRef={captureViewRef}
            html={html}
            onHtml={exporter.handleHtml}
            onReady={() => setReady(true)}
            onWebError={handleWebError}
            placeholder={(size) => (
              <PosterSkeleton animated={false} height={size.height} width={size.width} />
            )}
            style={styles.poster}
            testID="poster-viewer-surface"
            webViewRef={webViewRef}
          />
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {exporter.error ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {exporter.error}
            </Text>
          ) : null}
          <View style={styles.buttons}>
            <Pressable
              accessibilityRole="button"
              disabled={!ready || busy}
              onPress={() => {
                void exporter.exportPoster('pdf');
              }}
              style={({ pressed }) => [
                styles.button,
                styles.primaryButton,
                (!ready || busy) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              testID="poster-export-pdf"
            >
              {exporter.active === 'pdf' ? (
                <ActivityIndicator color={colors.text} size="small" />
              ) : null}
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.buttonLabel}>
                {exporter.active === 'pdf' ? 'Готовим PDF…' : 'Сохранить PDF'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!ready || busy}
              onPress={() => {
                void exporter.exportPoster('jpeg');
              }}
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                (!ready || busy) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              testID="poster-export-jpeg"
            >
              {exporter.active === 'jpeg' ? (
                <ActivityIndicator color={colors.text} size="small" />
              ) : null}
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.buttonLabel}>
                {exporter.active === 'jpeg' ? 'Готовим JPEG…' : 'Сохранить JPEG'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.ink['900'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(palette.paper['0'], 0.14),
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  body: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  poster: {
    flex: 1,
    alignSelf: 'stretch',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  error: {
    ...typography.caption1,
    marginBottom: 8,
    color: palette.brand['100'],
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: radii.md,
  },
  primaryButton: {
    backgroundColor: colors.brand,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
  },
  buttonLabel: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.text,
  },
});

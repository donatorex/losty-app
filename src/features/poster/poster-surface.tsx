import { useCallback, useEffect, useState } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { colors, typography } from '@/theme/tokens';

import { PosterWebView } from './poster-webview';
import type { PosterWebViewInstance } from './poster-webview';

const WEBVIEW_READY_TIMEOUT_MS = 6000;

export const A4_WIDTH = 793.7;
export const A4_HEIGHT = 1122.5;
export const A4_RATIO = A4_WIDTH / A4_HEIGHT;

export type PosterCaptureView = ComponentRef<typeof View>;

export type PosterSurfaceProps = {
  html: string;
  style?: StyleProp<ViewStyle>;
  webViewRef?: RefObject<PosterWebViewInstance | null>;
  captureViewRef?: RefObject<PosterCaptureView | null>;
  placeholder?: (size: { width: number; height: number }) => ReactNode;
  onReady?: () => void;
  onWebError?: (message: string) => void;
  onHtml?: (html: string) => void;
  testID?: string;
};

export function PosterSurface({
  html,
  style,
  webViewRef,
  captureViewRef,
  placeholder,
  onReady,
  onWebError,
  onHtml,
  testID,
}: PosterSurfaceProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [readyHtml, setReadyHtml] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ html: string; message: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const ready = readyHtml === html;
  const webError = errorState?.html === html ? errorState.message : null;

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((previous) =>
      previous && Math.abs(previous.width - width) < 0.5 && Math.abs(previous.height - height) < 0.5
        ? previous
        : { width, height },
    );
  }, []);

  const handleReady = useCallback(() => {
    setReadyHtml(html);
    onReady?.();
  }, [html, onReady]);

  const handleWebError = useCallback(
    (message: string) => {
      setErrorState({ html, message });
      onWebError?.(message);
    },
    [html, onWebError],
  );

  const handleRetry = useCallback(() => {
    setErrorState(null);
    setReadyHtml(null);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (ready || webError) return;
    const timer = setTimeout(() => {
      handleWebError('Poster view timed out');
    }, WEBVIEW_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [handleWebError, ready, reloadKey, webError]);

  const fitScale = size ? Math.min(size.width / A4_WIDTH, size.height / A4_HEIGHT) : 0;
  const displayWidth = size ? A4_WIDTH * fitScale : 0;
  const displayHeight = size ? A4_HEIGHT * fitScale : 0;

  return (
    <View onLayout={handleLayout} style={[styles.frame, style]} testID={testID}>
      {size && fitScale > 0 ? (
        <View style={{ width: displayWidth, height: displayHeight, overflow: 'hidden' }}>
          <View
            ref={captureViewRef}
            collapsable={false}
            style={{
              width: A4_WIDTH,
              height: A4_HEIGHT,
              transform: [{ scale: fitScale }],
              transformOrigin: 'top left',
            }}
          >
            <PosterWebView
              key={reloadKey}
              html={html}
              onHtml={onHtml}
              onReady={handleReady}
              onWebError={handleWebError}
              style={styles.webView}
              webViewRef={webViewRef}
            />
          </View>
        </View>
      ) : null}

      {size && !ready && !webError && placeholder ? (
        <View pointerEvents="none" style={styles.placeholderLayer}>
          <View style={{ width: displayWidth, height: displayHeight }}>
            {placeholder({ width: displayWidth, height: displayHeight })}
          </View>
        </View>
      ) : null}

      {webError ? (
        <View style={styles.errorLayer}>
          <Text style={styles.errorText}>Не удалось отобразить постер</Text>
          <Pressable
            accessibilityRole="button"
            onPress={handleRetry}
            style={({ pressed }) => [styles.retryButton, pressed && styles.retryPressed]}
            testID="poster-surface-retry"
          >
            <Text style={styles.retryText}>Повторить</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  webView: {
    width: A4_WIDTH,
    height: A4_HEIGHT,
    backgroundColor: '#FFFFFF',
  },
  placeholderLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: colors.background,
  },
  errorText: {
    ...typography.footnote,
    color: colors.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryPressed: {
    backgroundColor: colors.brandTint,
  },
  retryText: {
    ...typography.footnote,
    color: colors.text,
    fontWeight: '700',
  },
});

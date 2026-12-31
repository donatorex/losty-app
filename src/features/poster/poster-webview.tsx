import type { RefObject } from 'react';
import { StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';

export type PosterWebViewInstance = WebView<object>;

export type PosterWebMessage =
  | { type: 'ready'; layoutType: number; factsSize: number; contactsSize: number }
  | { type: 'error'; message: string }
  | { type: 'html'; html: string };

export type PosterWebViewProps = {
  html: string;
  webViewRef?: RefObject<PosterWebViewInstance | null>;
  style?: StyleProp<ViewStyle>;
  onReady?: () => void;
  onWebError?: (message: string) => void;
  onHtml?: (html: string) => void;
  testID?: string;
};

function parseMessage(raw: string): PosterWebMessage | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as { type?: unknown };
    if (candidate.type === 'ready') {
      const ready = parsed as {
        layoutType?: unknown;
        factsSize?: unknown;
        contactsSize?: unknown;
      };
      return {
        type: 'ready',
        layoutType: typeof ready.layoutType === 'number' ? ready.layoutType : 0,
        factsSize: typeof ready.factsSize === 'number' ? ready.factsSize : 0,
        contactsSize: typeof ready.contactsSize === 'number' ? ready.contactsSize : 0,
      };
    }
    if (candidate.type === 'error') {
      const error = parsed as { message?: unknown };
      return {
        type: 'error',
        message: typeof error.message === 'string' ? error.message : 'Poster failed',
      };
    }
    if (candidate.type === 'html') {
      const html = parsed as { html?: unknown };
      if (typeof html.html === 'string') return { type: 'html', html: html.html };
    }
    return null;
  } catch {
    return null;
  }
}

export function PosterWebView({
  html,
  webViewRef,
  style,
  onReady,
  onWebError,
  onHtml,
  testID,
}: PosterWebViewProps) {
  const handleMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'ready') onReady?.();
    if (message.type === 'error') onWebError?.(message.message);
    if (message.type === 'html') onHtml?.(message.html);
  };

  return (
    <WebView<object>
      ref={webViewRef}
      bounces={false}
      contentInsetAdjustmentBehavior="never"
      javaScriptEnabled
      onError={(event) => onWebError?.(event.nativeEvent.description)}
      onHttpError={(event) => onWebError?.(`HTTP ${event.nativeEvent.statusCode}`)}
      onMessage={handleMessage}
      onShouldStartLoadWithRequest={(request) => {
        const url = request.url;
        return url === 'about:blank' || url.startsWith('data:') || url.startsWith('file:');
      }}
      originWhitelist={['*']}
      overScrollMode="never"
      scrollEnabled={false}
      setSupportMultipleWindows={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      source={{ html }}
      style={[styles.webView, style]}
      testID={testID}
      textInteractionEnabled={false}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    backgroundColor: '#FFFFFF',
  },
});

import { forwardRef, useImperativeHandle } from 'react';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

export const WebView = forwardRef<unknown, PropsWithChildren<{ testID?: string }>>(
  function WebViewMock({ children, testID }, ref) {
    useImperativeHandle(ref, () => ({
      injectJavaScript: () => {},
      postMessage: () => {},
      goBack: () => {},
      goForward: () => {},
      reload: () => {},
      stopLoading: () => {},
      requestFocus: () => {},
      clearCache: () => {},
    }));
    return <View testID={testID}>{children}</View>;
  },
);

export default WebView;

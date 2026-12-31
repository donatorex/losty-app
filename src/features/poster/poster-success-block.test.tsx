import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { setReducedMotionForTest } from '@/test/reanimated-mock';
import { SafeAreaTestProvider } from '@/test/safe-area';
import { makeLostPost } from '@/test/poster-fixtures';

import type { PosterDocumentState } from './use-poster-document';
import { PosterSuccessBlock } from './poster-success-block';

let mockDocumentState: PosterDocumentState & { retry: jest.Mock<() => void> };

jest.mock('./poster-cache', () => ({
  getPosterCacheKey: () => 'poster-key',
}));

jest.mock('./use-poster-document', () => ({
  usePosterDocument: () => mockDocumentState,
}));

jest.mock('./poster-skeleton', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    PosterSkeleton: ({ animated }: { animated?: boolean }) =>
      React.createElement(View, {
        testID: 'mock-poster-skeleton',
        accessibilityLabel: animated ? 'animated-shimmer' : 'static-skeleton',
      }),
  };
});

jest.mock('./poster-surface', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    A4_RATIO: 793.7 / 1122.5,
    PosterSurface: ({
      html,
      onReady,
      testID,
    }: {
      html: string;
      onReady?: () => void;
      testID?: string;
    }) => {
      React.useEffect(() => {
        if (html === '<html>partial</html>') return;
        onReady?.();
      }, [html, onReady]);
      return React.createElement(View, { testID: testID ?? 'mock-surface' });
    },
  };
});

jest.mock('./poster-viewer', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    PosterViewer: () => React.createElement(Text, { testID: 'mock-poster-viewer' }, 'Вьюер'),
  };
});

const post = makeLostPost();
const MAP_IMAGE = 'data:image/png;base64,MAP';

async function renderBlock() {
  const view = await render(
    <SafeAreaTestProvider>
      <PosterSuccessBlock mapImage={MAP_IMAGE} post={post} />
    </SafeAreaTestProvider>,
  );
  await fireEvent(screen.getByTestId('poster-success-block'), 'layout', {
    nativeEvent: { layout: { width: 320, height: 360 } },
  });
  return view;
}

beforeEach(() => {
  mockDocumentState = {
    status: 'loading',
    html: null,
    fresh: false,
    retry: jest.fn(),
  };
  setReducedMotionForTest(false);
});

afterEach(() => {
  setReducedMotionForTest(false);
});

describe('PosterSuccessBlock', () => {
  it('shows the shimmer skeleton, click caption and disabled poster while generating', async () => {
    await renderBlock();

    expect(screen.getByTestId('mock-poster-skeleton').props.accessibilityLabel).toBe(
      'animated-shimmer',
    );
    expect(screen.getByText('Нажмите, чтобы открыть постер')).toBeTruthy();
    expect(
      screen.queryByText('Распечатайте и расклейте по району — так питомца заметят быстрее.'),
    ).toBeNull();
    expect(screen.getByTestId('poster-open').props.accessibilityState).toEqual({ disabled: true });
    expect(screen.queryByTestId('poster-preview-surface')).toBeNull();
  });

  it('reveals the poster after generation, nudges it and opens the viewer on press', async () => {
    mockDocumentState = {
      status: 'loading',
      html: '<html>poster</html>',
      fresh: false,
      retry: jest.fn(),
    };
    const view = await renderBlock();
    expect(screen.getByTestId('poster-preview-surface')).toBeTruthy();
    expect(screen.getByTestId('mock-poster-skeleton')).toBeTruthy();

    mockDocumentState = {
      ...mockDocumentState,
      status: 'ready',
      fresh: true,
    };
    await view.rerender(
      <SafeAreaTestProvider>
        <PosterSuccessBlock mapImage={MAP_IMAGE} post={post} />
      </SafeAreaTestProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByTestId('mock-poster-skeleton')).toBeNull();
    });
    expect(screen.getByTestId('poster-open').props.accessibilityState).toEqual({ disabled: false });

    await fireEvent.press(screen.getByTestId('poster-open'));
    expect(screen.getByTestId('mock-poster-viewer')).toBeTruthy();
  });

  it('shows a static skeleton without a nudge for a cached poster', async () => {
    mockDocumentState = {
      status: 'ready',
      html: '<html>partial</html>',
      fresh: false,
      retry: jest.fn(),
    };
    await renderBlock();
    expect(screen.getByTestId('poster-preview-surface')).toBeTruthy();
    expect(screen.getByTestId('mock-poster-skeleton').props.accessibilityLabel).toBe(
      'static-skeleton',
    );
  });

  it('hides the poster and notifies the parent when it cannot be prepared', async () => {
    const onUnavailable = jest.fn();
    mockDocumentState = {
      status: 'error',
      html: null,
      fresh: false,
      message: 'Не удалось подготовить постер. Попробуйте ещё раз.',
      retry: jest.fn(),
    };
    await render(
      <SafeAreaTestProvider>
        <PosterSuccessBlock mapImage={MAP_IMAGE} onUnavailable={onUnavailable} post={post} />
      </SafeAreaTestProvider>,
    );

    await waitFor(() => {
      expect(onUnavailable).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByTestId('poster-success-block')).toBeNull();
    expect(screen.queryByTestId('poster-skeleton')).toBeNull();
  });
});

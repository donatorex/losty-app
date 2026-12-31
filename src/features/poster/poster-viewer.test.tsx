import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';

import { PosterViewer } from './poster-viewer';

let mockSurfaceReady = true;
let mockExporterState: { active: 'pdf' | 'jpeg' | null; error: string | null };
let mockExportPoster: jest.Mock<(format: 'pdf' | 'jpeg') => Promise<void>>;

jest.mock('./poster-surface', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    A4_WIDTH: 793.7,
    A4_HEIGHT: 1122.5,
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
        if (mockSurfaceReady) onReady?.();
      }, [html, onReady]);
      return React.createElement(View, { testID: testID ?? 'mock-surface' });
    },
  };
});

jest.mock('./use-poster-export', () => ({
  usePosterExport: () => ({
    active: mockExporterState.active,
    error: mockExporterState.error,
    exportPoster: mockExportPoster,
    handleHtml: jest.fn(),
    handleWebError: jest.fn(),
  }),
}));

const onClose = jest.fn();

async function renderViewer() {
  await render(
    <SafeAreaTestProvider>
      <PosterViewer cacheKey="key" html="<html>poster</html>" onClose={onClose} postId="post-1" />
    </SafeAreaTestProvider>,
  );
}

beforeEach(() => {
  mockSurfaceReady = true;
  mockExporterState = { active: null, error: null };
  mockExportPoster = jest.fn(async () => {});
  onClose.mockReset();
});

describe('PosterViewer', () => {
  it('renders the poster without a title and closes on tap', async () => {
    await renderViewer();

    expect(screen.queryByText('Постер A4')).toBeNull();
    expect(screen.getByTestId('poster-viewer-surface')).toBeTruthy();
    expect(screen.getByTestId('poster-export-pdf')).toBeTruthy();
    expect(screen.getByTestId('poster-export-jpeg')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('poster-viewer-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('enables exports when the poster is ready and calls the exporter', async () => {
    await renderViewer();

    await waitFor(() => {
      expect(screen.getByTestId('poster-export-pdf').props.accessibilityState?.disabled).not.toBe(
        true,
      );
    });

    await fireEvent.press(screen.getByTestId('poster-export-pdf'));
    await fireEvent.press(screen.getByTestId('poster-export-jpeg'));

    expect(mockExportPoster).toHaveBeenNthCalledWith(1, 'pdf');
    expect(mockExportPoster).toHaveBeenNthCalledWith(2, 'jpeg');
  });

  it('keeps exports disabled while the poster is loading', async () => {
    mockSurfaceReady = false;
    await renderViewer();

    expect(screen.getByTestId('poster-export-pdf').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByTestId('poster-export-jpeg').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it('shows progress, error text and disables both exports while exporting', async () => {
    mockExporterState = {
      active: 'pdf',
      error: 'Не удалось сохранить постер. Попробуйте ещё раз.',
    };
    await renderViewer();

    expect(screen.getByText('Готовим PDF…')).toBeTruthy();
    expect(screen.getByText('Не удалось сохранить постер. Попробуйте ещё раз.')).toBeTruthy();
    expect(screen.getByTestId('poster-export-jpeg').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });
});

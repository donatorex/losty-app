import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import type { RefObject } from 'react';

import { getCachedPosterStaticHtml, setCachedPosterStaticHtml } from './poster-cache';
import { generatePosterJpeg, generatePosterPdf, sharePosterFile } from './poster-export';
import type { PosterCaptureView } from './poster-surface';
import type { PosterWebViewInstance } from './poster-webview';
import { usePosterExport } from './use-poster-export';

jest.mock('./poster-cache', () => ({
  getCachedPosterStaticHtml: jest.fn(),
  setCachedPosterStaticHtml: jest.fn(),
}));

jest.mock('./poster-export', () => ({
  generatePosterJpeg: jest.fn(),
  generatePosterPdf: jest.fn(),
  sharePosterFile: jest.fn(),
}));

const getCachedMock = getCachedPosterStaticHtml as unknown as jest.Mock<
  (key: string) => string | undefined
>;
const setCachedMock = setCachedPosterStaticHtml as unknown as jest.Mock<
  (key: string, html: string) => void
>;
const pdfMock = generatePosterPdf as unknown as jest.Mock<
  (html: string, fileName: string) => Promise<string>
>;
const jpegMock = generatePosterJpeg as unknown as jest.Mock<
  (target: unknown, fileName: string) => Promise<string>
>;
const shareMock = sharePosterFile as unknown as jest.Mock<
  (uri: string, format: 'pdf' | 'jpeg') => Promise<void>
>;

function makeRefs() {
  const injectJavaScript = jest.fn();
  const webViewRef = {
    current: { injectJavaScript },
  } as unknown as RefObject<PosterWebViewInstance | null>;
  const captureViewRef = { current: {} } as unknown as RefObject<PosterCaptureView | null>;
  return { injectJavaScript, webViewRef, captureViewRef };
}

async function renderExport(ready = true, cacheKey = 'poster-key') {
  const refs = makeRefs();
  const hook = await renderHook(() =>
    usePosterExport({
      cacheKey,
      webViewRef: refs.webViewRef,
      captureViewRef: refs.captureViewRef,
      ready,
      postId: 'post-1',
    }),
  );
  return { ...refs, ...hook };
}

beforeEach(() => {
  getCachedMock.mockReset();
  setCachedMock.mockReset();
  pdfMock.mockReset();
  jpegMock.mockReset();
  shareMock.mockReset();
  getCachedMock.mockReturnValue(undefined);
  pdfMock.mockResolvedValue('file:///poster.pdf');
  jpegMock.mockResolvedValue('file:///poster.jpg');
  shareMock.mockResolvedValue();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('usePosterExport', () => {
  it('requests static HTML once, caches it and shares the PDF', async () => {
    const { result, injectJavaScript } = await renderExport();

    let pending: Promise<void> | null = null;
    await act(async () => {
      pending = result.current.exportPoster('pdf');
      await Promise.resolve();
    });
    expect(result.current.active).toBe('pdf');
    expect(injectJavaScript).toHaveBeenCalledWith(
      'window.__posterGetHtml && window.__posterGetHtml(); true;',
    );

    await act(async () => {
      result.current.handleHtml('<html>poster</html>');
      await pending;
    });

    expect(setCachedMock).toHaveBeenCalledWith('poster-key', '<html>poster</html>');
    expect(pdfMock).toHaveBeenCalledWith('<html>poster</html>', 'losty-poster-post-1.pdf');
    expect(shareMock).toHaveBeenCalledWith('file:///poster.pdf', 'pdf');
    expect(result.current.active).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('uses cached static HTML and ignores a concurrent second export', async () => {
    getCachedMock.mockReturnValue('<html>cached</html>');
    const { result, injectJavaScript } = await renderExport();

    await act(async () => {
      const first = result.current.exportPoster('pdf');
      const second = result.current.exportPoster('jpeg');
      await Promise.all([first, second]);
    });

    expect(injectJavaScript).not.toHaveBeenCalled();
    expect(pdfMock).toHaveBeenCalledTimes(1);
    expect(jpegMock).not.toHaveBeenCalled();
  });

  it('captures and shares a JPEG', async () => {
    const { result, captureViewRef } = await renderExport();

    await act(async () => {
      await result.current.exportPoster('jpeg');
    });

    expect(jpegMock).toHaveBeenCalledWith(captureViewRef, 'losty-poster-post-1.jpg');
    expect(shareMock).toHaveBeenCalledWith('file:///poster.jpg', 'jpeg');
  });

  it('shows a localized HTML error after the HTML request times out', async () => {
    jest.useFakeTimers();
    const { result } = await renderExport();

    let pending: Promise<void> | null = null;
    await act(async () => {
      pending = result.current.exportPoster('pdf');
      await Promise.resolve();
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5000);
      await pending;
    });

    expect(result.current.error).toBe('Не удалось подготовить PDF. Попробуйте ещё раз.');
    expect(pdfMock).not.toHaveBeenCalled();
    expect(shareMock).not.toHaveBeenCalled();
    expect(result.current.active).toBeNull();
  });

  it('maps export and sharing failures to a localized message', async () => {
    jpegMock.mockRejectedValue(new Error('native capture failure'));
    const first = await renderExport();
    await act(async () => {
      await first.result.current.exportPoster('jpeg');
    });
    expect(first.result.current.error).toBe('Не удалось сохранить постер. Попробуйте ещё раз.');

    jpegMock.mockResolvedValue('file:///poster.jpg');
    shareMock.mockRejectedValue(new Error('share failed'));
    const second = await renderExport();
    await act(async () => {
      await second.result.current.exportPoster('jpeg');
    });
    expect(second.result.current.error).toBe('Не удалось сохранить постер. Попробуйте ещё раз.');
  });

  it('does not export before the poster surface is ready', async () => {
    const { result } = await renderExport(false);

    await act(async () => {
      await result.current.exportPoster('jpeg');
    });

    expect(jpegMock).not.toHaveBeenCalled();
    expect(result.current.active).toBeNull();
  });
});

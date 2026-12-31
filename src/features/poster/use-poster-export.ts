import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { getCachedPosterStaticHtml, setCachedPosterStaticHtml } from './poster-cache';
import { generatePosterJpeg, generatePosterPdf, sharePosterFile } from './poster-export';
import type { PosterExportFormat } from './poster-export';
import type { PosterCaptureView } from './poster-surface';
import type { PosterWebViewInstance } from './poster-webview';

const HTML_TIMEOUT_MS = 5000;
const EXPORT_ERROR = 'Не удалось сохранить постер. Попробуйте ещё раз.';
const HTML_ERROR = 'Не удалось подготовить PDF. Попробуйте ещё раз.';

type Options = {
  cacheKey: string;
  webViewRef: RefObject<PosterWebViewInstance | null>;
  captureViewRef: RefObject<PosterCaptureView | null>;
  ready: boolean;
  postId: string;
};

export function usePosterExport({ cacheKey, webViewRef, captureViewRef, ready, postId }: Options) {
  const [active, setActive] = useState<PosterExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeRef = useRef<PosterExportFormat | null>(null);
  const pendingHtmlRef = useRef<{
    resolve: (html: string) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  const settleHtml = useCallback((html: string) => {
    const pending = pendingHtmlRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingHtmlRef.current = null;
    pending.resolve(html);
  }, []);

  const rejectHtml = useCallback((message: string) => {
    const pending = pendingHtmlRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingHtmlRef.current = null;
    pending.reject(new Error(message));
  }, []);

  useEffect(
    () => () => {
      const pending = pendingHtmlRef.current;
      if (pending) {
        clearTimeout(pending.timer);
        pendingHtmlRef.current = null;
        pending.reject(new Error('Poster export cancelled'));
      }
    },
    [],
  );

  const handleHtml = useCallback(
    (html: string) => {
      setCachedPosterStaticHtml(cacheKey, html);
      settleHtml(html);
    },
    [cacheKey, settleHtml],
  );

  const handleWebError = useCallback(
    (message: string) => {
      rejectHtml(message);
    },
    [rejectHtml],
  );

  const requestHtml = useCallback(() => {
    const cached = getCachedPosterStaticHtml(cacheKey);
    if (cached) return Promise.resolve(cached);

    return new Promise<string>((resolve, reject) => {
      const view = webViewRef.current;
      if (!view) {
        reject(new Error('Poster view is unavailable'));
        return;
      }
      const timer = setTimeout(() => {
        pendingHtmlRef.current = null;
        reject(new Error('Poster HTML request timed out'));
      }, HTML_TIMEOUT_MS);
      pendingHtmlRef.current = { resolve, reject, timer };
      view.injectJavaScript('window.__posterGetHtml && window.__posterGetHtml(); true;');
    });
  }, [cacheKey, webViewRef]);

  const exportPoster = useCallback(
    async (format: PosterExportFormat) => {
      if (activeRef.current || !ready) return;
      activeRef.current = format;
      setActive(format);
      setError(null);
      try {
        let uri: string;
        if (format === 'pdf') {
          let html: string;
          try {
            html = await requestHtml();
          } catch {
            setError(HTML_ERROR);
            return;
          }
          uri = await generatePosterPdf(html, `losty-poster-${postId}.pdf`);
        } else {
          uri = await generatePosterJpeg(captureViewRef, `losty-poster-${postId}.jpg`);
        }
        await sharePosterFile(uri, format);
      } catch {
        setError(EXPORT_ERROR);
      } finally {
        activeRef.current = null;
        setActive(null);
      }
    },
    [captureViewRef, postId, ready, requestHtml],
  );

  return { active, error, exportPoster, handleHtml, handleWebError };
}

import { useCallback, useEffect, useState } from 'react';

import type { PostDetail } from '@/features/posts/post-detail';

import {
  clearPosterCache,
  getCachedPosterDocument,
  getPosterCacheKey,
  loadPosterDocument,
} from './poster-cache';

export const MIN_POSTER_PREP_MS = 2000;
export const POSTER_ERROR_MESSAGE = 'Не удалось подготовить постер. Попробуйте ещё раз.';

export type PosterDocumentState = {
  status: 'loading' | 'ready' | 'error';
  html: string | null;
  fresh: boolean;
  message?: string;
};

function initialState(post: PostDetail | null, mapImage: string | null): PosterDocumentState {
  if (!post || !mapImage) {
    return { status: 'error', html: null, fresh: false, message: POSTER_ERROR_MESSAGE };
  }
  const cached = getCachedPosterDocument(getPosterCacheKey(post, mapImage ?? ''));
  if (cached) {
    return { status: 'ready', html: cached.html, fresh: false };
  }
  return { status: 'loading', html: null, fresh: false };
}

export function usePosterDocument(post: PostDetail | null, mapImage: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<PosterDocumentState>(() => initialState(post, mapImage));

  const retry = useCallback(() => {
    if (post) clearPosterCache(getPosterCacheKey(post, mapImage ?? ''));
    setState({ status: 'loading', html: null, fresh: false });
    setAttempt((value) => value + 1);
  }, [mapImage, post]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (!post || !mapImage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({
        status: 'error',
        html: null,
        fresh: false,
        message: POSTER_ERROR_MESSAGE,
      });
      return () => {
        cancelled = true;
      };
    }

    const key = getPosterCacheKey(post, mapImage);
    const cachedNow = getCachedPosterDocument(key);
    if (cachedNow) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setState({ status: 'ready', html: cachedNow.html, fresh: false });
      });
      return () => {
        cancelled = true;
      };
    }

    const startedAt = Date.now();
    loadPosterDocument(post, key, mapImage)
      .then((document) => {
        if (cancelled) return;
        const remaining = Math.max(0, MIN_POSTER_PREP_MS - (Date.now() - startedAt));
        if (remaining === 0) {
          setState({ status: 'ready', html: document.html, fresh: true });
          return;
        }
        setState({ status: 'loading', html: document.html, fresh: false });
        timer = setTimeout(() => {
          timer = null;
          if (cancelled) return;
          setState({ status: 'ready', html: document.html, fresh: true });
        }, remaining);
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          status: 'error',
          html: null,
          fresh: false,
          message: POSTER_ERROR_MESSAGE,
        });
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [attempt, mapImage, post]);

  return { ...state, retry };
}

import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { makeLostPost } from '@/test/poster-fixtures';

import { clearPosterCache, getCachedPosterDocument, loadPosterDocument } from './poster-cache';
import { MIN_POSTER_PREP_MS, usePosterDocument } from './use-poster-document';

jest.mock('./poster-cache', () => ({
  clearPosterCache: jest.fn(),
  getCachedPosterDocument: jest.fn(),
  getPosterCacheKey: jest.fn(() => 'poster-key'),
  loadPosterDocument: jest.fn(),
}));

const getCachedMock = getCachedPosterDocument as unknown as jest.Mock<
  (key: string) => { html: string; input: unknown } | undefined
>;
const loadMock = loadPosterDocument as unknown as jest.Mock<
  (post: unknown, key: string, mapImage: string) => Promise<{ html: string; input: unknown }>
>;
const clearMock = clearPosterCache as unknown as jest.Mock<(key?: string) => void>;

const post = makeLostPost();
const MAP_IMAGE = 'data:image/png;base64,MAP';
const document = { html: '<html>poster</html>', input: { petName: 'Барсик' } };

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-31T10:00:00.000Z'));
  getCachedMock.mockReset();
  loadMock.mockReset();
  clearMock.mockReset();
  getCachedMock.mockReturnValue(undefined);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('usePosterDocument', () => {
  it('holds the loading state for at least two seconds before revealing a fresh poster', async () => {
    loadMock.mockResolvedValue(document);

    const { result } = await renderHook(() => usePosterDocument(post, MAP_IMAGE));
    expect(result.current.status).toBe('loading');

    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.status).toBe('loading');
    expect(result.current.html).toBe('<html>poster</html>');

    await act(async () => {
      await jest.advanceTimersByTimeAsync(MIN_POSTER_PREP_MS - 1);
    });
    expect(result.current.status).toBe('loading');

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(result.current.status).toBe('ready');
    expect(result.current.fresh).toBe(true);
    expect(loadMock).toHaveBeenCalledWith(post, 'poster-key', MAP_IMAGE);
    expect(result.current.html).toBe('<html>poster</html>');
  });

  it('returns a cached poster immediately without the loading delay or nudge', async () => {
    getCachedMock.mockReturnValue(document);

    const { result } = await renderHook(() => usePosterDocument(post, MAP_IMAGE));

    expect(result.current.status).toBe('ready');
    expect(result.current.fresh).toBe(false);
    expect(result.current.html).toBe('<html>poster</html>');
    expect(loadMock).not.toHaveBeenCalled();
  });

  it('exposes an error and retries after clearing the cache', async () => {
    loadMock.mockRejectedValueOnce(new Error('failed'));

    const { result } = await renderHook(() => usePosterDocument(post, MAP_IMAGE));
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status).toBe('error');
    expect(result.current.message).toBe('Не удалось подготовить постер. Попробуйте ещё раз.');

    loadMock.mockResolvedValueOnce(document);
    await act(async () => {
      result.current.retry();
    });
    expect(clearMock).toHaveBeenCalledWith('poster-key');
    expect(result.current.status).toBe('loading');

    await act(async () => {
      await Promise.resolve();
      await jest.advanceTimersByTimeAsync(MIN_POSTER_PREP_MS);
    });
    expect(result.current.status).toBe('ready');
  });
});

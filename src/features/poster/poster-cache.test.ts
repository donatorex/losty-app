import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { PostDetail } from '@/features/posts/post-detail';
import { makeLostPost } from '@/test/poster-fixtures';

import {
  clearPosterCache,
  getCachedPosterDocument,
  getCachedPosterStaticHtml,
  getPosterCacheKey,
  loadPosterDocument,
  setCachedPosterStaticHtml,
} from './poster-cache';
import { buildPosterHtmlForInput } from './poster-document';
import { buildPosterInput } from './poster-model';
import { preparePosterPhoto } from './poster-photo';

jest.mock('./poster-photo', () => ({
  preparePosterPhoto: jest.fn(),
}));

jest.mock('./poster-document', () => ({
  buildPosterHtmlForInput: jest.fn(),
}));

jest.mock('./poster-model', () => ({
  buildPosterInput: jest.fn(),
}));

const prepareMock = preparePosterPhoto as unknown as jest.Mock<
  (source: unknown) => Promise<{ src: string; width: number; height: number }>
>;
const buildHtmlMock = buildPosterHtmlForInput as unknown as jest.Mock<
  (input: unknown) => Promise<string>
>;
const buildInputMock = buildPosterInput as unknown as jest.Mock<
  (post: PostDetail, photo: unknown, mapImage: string) => unknown
>;

const MAP_IMAGE = 'data:image/png;base64,MAP';

beforeEach(() => {
  clearPosterCache();
  prepareMock.mockReset();
  buildHtmlMock.mockReset();
  buildInputMock.mockReset();
  prepareMock.mockResolvedValue({ src: 'data:image/jpeg;base64,A', width: 800, height: 1000 });
  buildInputMock.mockReturnValue({ petName: 'Барсик' });
  buildHtmlMock.mockResolvedValue('<html>poster</html>');
});

describe('poster-cache', () => {
  it('generates the poster document once per cache key', async () => {
    const post = makeLostPost();
    const key = getPosterCacheKey(post);

    const [first, second] = await Promise.all([
      loadPosterDocument(post, key, MAP_IMAGE),
      loadPosterDocument(post, key, MAP_IMAGE),
    ]);
    const third = await loadPosterDocument(post, key, MAP_IMAGE);

    expect(prepareMock).toHaveBeenCalledTimes(1);
    expect(buildInputMock).toHaveBeenCalledTimes(1);
    expect(buildInputMock).toHaveBeenCalledWith(post, expect.any(Object), MAP_IMAGE);
    expect(buildHtmlMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ html: '<html>poster</html>', input: { petName: 'Барсик' } });
    expect(second).toBe(first);
    expect(third).toBe(first);
    expect(getCachedPosterDocument(key)).toBe(first);
  });

  it('retries after a failed generation', async () => {
    const post = makeLostPost();
    const key = getPosterCacheKey(post);
    prepareMock.mockRejectedValueOnce(new Error('failed'));

    await expect(loadPosterDocument(post, key, MAP_IMAGE)).rejects.toThrow('failed');
    expect(getCachedPosterDocument(key)).toBeUndefined();

    await expect(loadPosterDocument(post, key, MAP_IMAGE)).resolves.toEqual({
      html: '<html>poster</html>',
      input: { petName: 'Барсик' },
    });
    expect(prepareMock).toHaveBeenCalledTimes(2);
  });

  it('changes the key when poster data changes', () => {
    const first = getPosterCacheKey(makeLostPost());
    const second = getPosterCacheKey(makeLostPost({ petName: 'Мурка' }));
    const third = getPosterCacheKey(makeLostPost());
    const moved = getPosterCacheKey(makeLostPost({ lng: 76.95 }));
    const mapChanged = getPosterCacheKey(makeLostPost(), 'data:image/png;base64,OTHER');

    expect(second).not.toBe(first);
    expect(moved).not.toBe(first);
    expect(mapChanged).not.toBe(first);
    expect(third).toBe(first);
  });

  it('evicts the oldest cached documents beyond the cache limit', async () => {
    const keys: string[] = [];
    for (let index = 0; index < 21; index += 1) {
      const post = makeLostPost({ id: `post-cache-${index}` });
      const key = getPosterCacheKey(post);
      keys.push(key);
      await loadPosterDocument(post, key, MAP_IMAGE);
    }

    expect(getCachedPosterDocument(keys[0] ?? '')).toBeUndefined();
    expect(getCachedPosterDocument(keys[20] ?? '')).toBeDefined();
  });

  it('caches static HTML and clears all caches', () => {
    const key = 'poster-key';
    setCachedPosterStaticHtml(key, '<html>print</html>');
    expect(getCachedPosterStaticHtml(key)).toBe('<html>print</html>');

    clearPosterCache(key);
    expect(getCachedPosterStaticHtml(key)).toBeUndefined();
  });
});

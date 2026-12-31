import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { StaticMapImageManager } from '@maplibre/maplibre-react-native';

import { getMapStyleUrl, hasMapTilerKey } from '@/features/map/config';

import {
  POSTER_MAP_SIZE,
  POSTER_MAP_TIMEOUT_MS,
  POSTER_MAP_ZOOM,
  preparePosterMap,
  preparePosterMapSafely,
} from './poster-map';

jest.mock('@maplibre/maplibre-react-native', () => ({
  StaticMapImageManager: {
    createImage: jest.fn(),
  },
}));

jest.mock('@/features/map/config', () => ({
  getMapStyleUrl: jest.fn(() => 'https://example.test/style.json'),
  hasMapTilerKey: jest.fn(() => true),
}));

const createImageMock = StaticMapImageManager.createImage as unknown as jest.Mock<
  (options: unknown) => Promise<string>
>;
const styleUrlMock = getMapStyleUrl as unknown as jest.Mock<() => string>;
const hasKeyMock = hasMapTilerKey as unknown as jest.Mock<() => boolean>;

const location = { lng: 76.945, lat: 43.264 };

beforeEach(() => {
  createImageMock.mockReset();
  styleUrlMock.mockReset();
  styleUrlMock.mockReturnValue('https://example.test/style.json');
  hasKeyMock.mockReset();
  hasKeyMock.mockReturnValue(true);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('preparePosterMap', () => {
  it('requests a high-zoom static snapshot centered on the listing', async () => {
    createImageMock.mockResolvedValue('data:image/png;base64,AA\r\nBB');

    const result = await preparePosterMap(location);

    expect(createImageMock).toHaveBeenCalledWith({
      mapStyle: 'https://example.test/style.json',
      center: [76.945, 43.264],
      zoom: POSTER_MAP_ZOOM,
      width: POSTER_MAP_SIZE,
      height: POSTER_MAP_SIZE,
      output: 'base64',
      logo: false,
    });
    expect(result).toBe('data:image/png;base64,AABB');
  });

  it('prefixes a raw base64 payload with a PNG data URI', async () => {
    createImageMock.mockResolvedValue('QUJD');

    await expect(preparePosterMap(location)).resolves.toBe('data:image/png;base64,QUJD');
  });

  it('rejects when the key is missing or the snapshot fails', async () => {
    hasKeyMock.mockReturnValue(false);
    await expect(preparePosterMap(location)).rejects.toThrow('MapTiler key is missing');

    hasKeyMock.mockReturnValue(true);
    createImageMock.mockRejectedValue(new Error('network'));
    await expect(preparePosterMap(location)).rejects.toThrow('network');
  });

  it('returns null on failure or timeout', async () => {
    jest.useFakeTimers();
    createImageMock.mockReturnValue(new Promise(() => {}));

    const promise = preparePosterMapSafely(location);
    await jest.advanceTimersByTimeAsync(POSTER_MAP_TIMEOUT_MS);
    await expect(promise).resolves.toBeNull();

    createImageMock.mockRejectedValue(new Error('network'));
    await expect(preparePosterMapSafely(location)).resolves.toBeNull();
  });
});

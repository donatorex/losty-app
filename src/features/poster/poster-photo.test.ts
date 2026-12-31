import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Asset } from 'expo-asset';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image } from 'react-native';

import { preparePosterPhoto } from './poster-photo';

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: 'jpeg' },
}));

jest.mock('expo-asset', () => ({
  Asset: { fromModule: jest.fn() },
}));

const manipulateMock = ImageManipulator.manipulateAsync as unknown as jest.Mock<
  (uri: string, actions: unknown, options: unknown) => Promise<unknown>
>;
const assetMock = Asset.fromModule as unknown as jest.Mock<
  (module: number) => { downloadAsync: () => Promise<void>; localUri: string | null; uri: string }
>;

let sizeSpy: ReturnType<typeof jest.spyOn>;

function mockSize(width: number, height: number) {
  sizeSpy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => {
    success(width, height);
  });
}

beforeEach(() => {
  manipulateMock.mockReset();
  assetMock.mockReset();
  mockSize(3000, 2000);
  manipulateMock.mockResolvedValue({
    uri: 'file:///resized.jpg',
    width: 1400,
    height: 933,
    base64: 'JPEGDATA',
  });
});

afterEach(() => {
  sizeSpy.mockRestore();
});

describe('preparePosterPhoto', () => {
  it('downscales a wide photo by width and returns a JPEG data URI', async () => {
    const result = await preparePosterPhoto({ uri: 'file:///photo.jpg' });

    expect(manipulateMock).toHaveBeenCalledWith(
      'file:///photo.jpg',
      [{ resize: { width: 1400 } }],
      { compress: 0.85, format: 'jpeg', base64: true },
    );
    expect(result).toEqual({
      src: 'data:image/jpeg;base64,JPEGDATA',
      width: 1400,
      height: 933,
    });
  });

  it('downscales a tall photo by height', async () => {
    sizeSpy.mockRestore();
    mockSize(2000, 3000);
    manipulateMock.mockResolvedValue({
      uri: 'file:///resized.jpg',
      width: 933,
      height: 1400,
      base64: 'JPEGDATA',
    });

    const result = await preparePosterPhoto({ uri: 'file:///tall.jpg' });

    expect(manipulateMock).toHaveBeenCalledWith(
      'file:///tall.jpg',
      [{ resize: { height: 1400 } }],
      { compress: 0.85, format: 'jpeg', base64: true },
    );
    expect(result.width).toBe(933);
    expect(result.height).toBe(1400);
  });

  it('keeps a small photo without resize actions', async () => {
    sizeSpy.mockRestore();
    mockSize(800, 600);
    manipulateMock.mockResolvedValue({
      uri: 'file:///small.jpg',
      width: 800,
      height: 600,
      base64: 'SMALL',
    });

    const result = await preparePosterPhoto({ uri: 'file:///small.jpg' });

    expect(manipulateMock).toHaveBeenCalledWith('file:///small.jpg', [], {
      compress: 0.85,
      format: 'jpeg',
      base64: true,
    });
    expect(result.src).toBe('data:image/jpeg;base64,SMALL');
  });

  it('resolves an asset module to a local file URI', async () => {
    assetMock.mockReturnValue({
      downloadAsync: async () => {},
      localUri: 'file:///bundle/cat.jpg',
      uri: 'http://localhost/cat.jpg',
    });
    sizeSpy.mockRestore();
    mockSize(800, 600);
    manipulateMock.mockResolvedValue({
      uri: 'file:///small.jpg',
      width: 800,
      height: 600,
      base64: 'ASSET',
    });

    await preparePosterPhoto(42);

    expect(assetMock).toHaveBeenCalledWith(42);
    expect(manipulateMock.mock.calls[0]?.[0]).toBe('file:///bundle/cat.jpg');
  });

  it('rejects when the image size or base64 payload is unavailable', async () => {
    sizeSpy.mockRestore();
    sizeSpy = jest.spyOn(Image, 'getSize').mockImplementation((_uri, _success, failure) => {
      failure?.(new Error('bad image'));
    });
    await expect(preparePosterPhoto({ uri: 'file:///bad.jpg' })).rejects.toThrow(
      'Unable to read poster photo size',
    );

    sizeSpy.mockRestore();
    mockSize(3000, 2000);
    manipulateMock.mockResolvedValue({
      uri: 'file:///resized.jpg',
      width: 1400,
      height: 933,
    });
    await expect(preparePosterPhoto({ uri: 'file:///photo.jpg' })).rejects.toThrow(
      'Unable to encode poster photo',
    );
  });
});

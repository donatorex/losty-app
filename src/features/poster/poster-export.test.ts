import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

import { generatePosterJpeg, generatePosterPdf, sharePosterFile } from './poster-export';

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(),
}));

const printMock = Print.printToFileAsync as unknown as jest.Mock<
  (options: unknown) => Promise<{ uri: string; numberOfPages: number }>
>;
const shareAvailableMock = Sharing.isAvailableAsync as unknown as jest.Mock<() => Promise<boolean>>;
const shareMock = Sharing.shareAsync as unknown as jest.Mock<
  (url: string, options: unknown) => Promise<void>
>;
const captureMock = captureRef as unknown as jest.Mock<
  (target: unknown, options: unknown) => Promise<string>
>;

function writeTempFile(name: string): string {
  const file = new File(Paths.cache, name);
  file.write('data');
  return file.uri;
}

beforeEach(() => {
  printMock.mockReset();
  shareAvailableMock.mockReset();
  shareMock.mockReset();
  captureMock.mockReset();
});

describe('poster-export', () => {
  it('prints a single-page A4 PDF and copies it to cache', async () => {
    const source = writeTempFile('print-source.pdf');
    printMock.mockResolvedValue({ uri: source, numberOfPages: 1 });

    const uri = await generatePosterPdf('<html>print</html>', 'losty-poster-post-1.pdf');

    expect(uri).toMatch(/losty-poster-post-1\.pdf$/);
    expect(printMock).toHaveBeenCalledWith({
      html: '<html>print</html>',
      width: 595.28,
      height: 841.89,
      margins: { top: 0, right: 0, bottom: 0, left: 0 },
    });
  });

  it('rejects a multi-page poster PDF', async () => {
    const source = writeTempFile('print-source-2.pdf');
    printMock.mockResolvedValue({ uri: source, numberOfPages: 2 });

    await expect(generatePosterPdf('<html>print</html>', 'poster.pdf')).rejects.toThrow(
      'Poster PDF must have one page, got 2',
    );
  });

  it('captures the poster view as a JPEG and copies it to cache', async () => {
    const source = writeTempFile('capture-source.jpg');
    captureMock.mockResolvedValue(source);
    const target = { current: null };

    const uri = await generatePosterJpeg(target, 'losty-poster-post-1.jpg');

    expect(uri).toMatch(/losty-poster-post-1\.jpg$/);
    expect(captureMock).toHaveBeenCalledWith(target, {
      format: 'jpg',
      quality: 0.92,
      result: 'tmpfile',
      fileName: 'losty-poster',
    });
  });

  it('shares PDF and JPEG with the right UTI and MIME type', async () => {
    shareAvailableMock.mockResolvedValue(true);

    await sharePosterFile('file:///poster.pdf', 'pdf');
    await sharePosterFile('file:///poster.jpg', 'jpeg');

    expect(shareMock).toHaveBeenNthCalledWith(1, 'file:///poster.pdf', {
      UTI: 'com.adobe.pdf',
      mimeType: 'application/pdf',
    });
    expect(shareMock).toHaveBeenNthCalledWith(2, 'file:///poster.jpg', {
      UTI: 'public.jpeg',
      mimeType: 'image/jpeg',
    });
  });

  it('fails when sharing is unavailable', async () => {
    shareAvailableMock.mockResolvedValue(false);

    await expect(sharePosterFile('file:///poster.pdf', 'pdf')).rejects.toThrow(
      'Sharing is unavailable',
    );
    expect(shareMock).not.toHaveBeenCalled();
  });
});

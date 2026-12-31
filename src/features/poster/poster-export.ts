import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export type PosterExportFormat = 'pdf' | 'jpeg';

export type PosterCaptureTarget = Parameters<typeof captureRef>[0];

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const POSTER_CACHE_DIR = 'poster-exports';

function getExportDirectory(): Directory {
  const directory = new Directory(Paths.cache, POSTER_CACHE_DIR);
  directory.create({ intermediates: true, idempotent: true });
  return directory;
}

async function copyToExportFile(sourceUri: string, fileName: string): Promise<string> {
  const directory = getExportDirectory();
  const destination = new File(directory, fileName);
  const source = new File(sourceUri);
  await source.copy(destination, { overwrite: true });
  return destination.uri;
}

export async function generatePosterPdf(staticHtml: string, fileName: string): Promise<string> {
  const result = await Print.printToFileAsync({
    html: staticHtml,
    width: A4_WIDTH_PT,
    height: A4_HEIGHT_PT,
    margins: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  if (result.numberOfPages !== 1) {
    throw new Error(`Poster PDF must have one page, got ${result.numberOfPages}`);
  }
  return copyToExportFile(result.uri, fileName);
}

export async function generatePosterJpeg(
  target: PosterCaptureTarget,
  fileName: string,
): Promise<string> {
  const tmpUri = await captureRef(target, {
    format: 'jpg',
    quality: 0.92,
    result: 'tmpfile',
    fileName: 'losty-poster',
  });
  return copyToExportFile(tmpUri, fileName);
}

export async function sharePosterFile(uri: string, format: PosterExportFormat): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is unavailable');
  }
  await Sharing.shareAsync(uri, {
    UTI: format === 'pdf' ? 'com.adobe.pdf' : 'public.jpeg',
    mimeType: format === 'pdf' ? 'application/pdf' : 'image/jpeg',
  });
}

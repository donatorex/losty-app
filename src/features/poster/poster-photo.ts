import { Asset } from 'expo-asset';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import type { PosterPhotoSource } from './poster-types';

const MAX_PHOTO_EDGE = 1400;

function isUriSource(source: ImageSourcePropType): source is { uri: string } {
  return (
    typeof source === 'object' &&
    source !== null &&
    'uri' in source &&
    typeof source.uri === 'string'
  );
}

async function resolveUri(source: ImageSourcePropType): Promise<string> {
  if (typeof source === 'number') {
    const asset = Asset.fromModule(source);
    await asset.downloadAsync();
    if (!asset.localUri && !asset.uri) {
      throw new Error('Poster photo asset is unavailable');
    }
    return asset.localUri ?? asset.uri;
  }
  if (Array.isArray(source)) {
    if (source.length === 0) throw new Error('Poster photo is missing');
    return resolveUri(source[0]);
  }
  if (isUriSource(source)) return source.uri;
  throw new Error('Poster photo source is unsupported');
}

function imageSize(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => reject(new Error('Unable to read poster photo size')),
    );
  });
}

export async function preparePosterPhoto(source: ImageSourcePropType): Promise<PosterPhotoSource> {
  const uri = await resolveUri(source);
  const size = await imageSize(uri);
  if (!(size.width > 0) || !(size.height > 0)) {
    throw new Error('Poster photo has invalid dimensions');
  }

  const maxEdge = Math.max(size.width, size.height);
  const actions: ImageManipulator.Action[] = [];
  if (maxEdge > MAX_PHOTO_EDGE) {
    const scale = MAX_PHOTO_EDGE / maxEdge;
    if (size.width >= size.height) {
      actions.push({ resize: { width: Math.round(size.width * scale) } });
    } else {
      actions.push({ resize: { height: Math.round(size.height * scale) } });
    }
  }

  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: 0.85,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });

  if (!result.base64) {
    throw new Error('Unable to encode poster photo');
  }

  return {
    src: `data:image/jpeg;base64,${result.base64}`,
    width: result.width,
    height: result.height,
  };
}

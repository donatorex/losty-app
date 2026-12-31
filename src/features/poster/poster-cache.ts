import type { ImageSourcePropType } from 'react-native';

import type { PostDetail } from '@/features/posts/post-detail';

import { buildPosterHtmlForInput } from './poster-document';
import { buildPosterInput } from './poster-model';
import { preparePosterPhoto } from './poster-photo';
import type { PosterInput } from './poster-types';

export type PosterDocument = {
  html: string;
  input: PosterInput;
};

const documents = new Map<string, PosterDocument>();
const pending = new Map<string, Promise<PosterDocument>>();
const staticHtmlCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 20;

function photoKey(source: ImageSourcePropType | undefined): string {
  if (typeof source === 'number') return `asset:${source}`;
  if (Array.isArray(source)) return source.length > 0 ? photoKey(source[0]) : 'none';
  if (typeof source === 'object' && source !== null && 'uri' in source) {
    const uri = (source as { uri?: unknown }).uri;
    return typeof uri === 'string' ? `uri:${uri}` : 'unknown';
  }
  return 'unknown';
}

function remember<K, V>(map: Map<K, V>, key: K, value: V): void {
  map.set(key, value);
  if (map.size > MAX_CACHE_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined && oldest !== key) map.delete(oldest);
  }
}

let cachedMapImage = '';
let cachedMapHash = '';

function mapFingerprint(mapImage: string): string {
  if (!mapImage) return '';
  if (mapImage === cachedMapImage) return cachedMapHash;
  let hash = 2166136261;
  for (let index = 0; index < mapImage.length; index += 1) {
    hash ^= mapImage.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  cachedMapImage = mapImage;
  cachedMapHash = `${mapImage.length}:${(hash >>> 0).toString(36)}`;
  return cachedMapHash;
}

export function getPosterCacheKey(post: PostDetail, mapImage: string = ''): string {
  const photo = post.photos[0] ?? post.photo;
  const mapHash = mapFingerprint(mapImage);
  return JSON.stringify([
    post.id,
    post.kind,
    post.species,
    post.sex,
    post.petName,
    post.breed,
    post.colorIds,
    post.eventAt,
    post.eventTimezone,
    post.marks,
    post.microchip,
    post.rewardKzt,
    post.contacts,
    post.lng,
    post.lat,
    photoKey(photo),
    mapHash,
  ]);
}

export function getCachedPosterDocument(key: string): PosterDocument | undefined {
  return documents.get(key);
}

export function getCachedPosterStaticHtml(key: string): string | undefined {
  return staticHtmlCache.get(key);
}

export function setCachedPosterStaticHtml(key: string, html: string): void {
  remember(staticHtmlCache, key, html);
}

export function clearPosterCache(key?: string): void {
  if (key) {
    documents.delete(key);
    pending.delete(key);
    staticHtmlCache.delete(key);
    return;
  }
  documents.clear();
  pending.clear();
  staticHtmlCache.clear();
}

export function loadPosterDocument(
  post: PostDetail,
  key: string,
  mapImage: string,
): Promise<PosterDocument> {
  const cached = documents.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = pending.get(key);
  if (existing) return existing;

  const photoSource = post.photos[0] ?? post.photo;
  if (!photoSource) {
    return Promise.reject(new Error('Poster photo is missing'));
  }

  const promise = preparePosterPhoto(photoSource)
    .then(async (preparedPhoto) => {
      const input = buildPosterInput(post, preparedPhoto, mapImage);
      if (!input) {
        throw new Error('Poster input is incomplete');
      }
      const html = await buildPosterHtmlForInput(input);
      return { html, input };
    })
    .then((document) => {
      remember(documents, key, document);
      pending.delete(key);
      return document;
    })
    .catch((error: unknown) => {
      pending.delete(key);
      throw error;
    });

  pending.set(key, promise);
  return promise;
}

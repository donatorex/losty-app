import { StaticMapImageManager } from '@maplibre/maplibre-react-native';

import { getMapStyleUrl, hasMapTilerKey } from '@/features/map/config';

export const POSTER_MAP_ZOOM = 18;
export const POSTER_MAP_SIZE = 448;
export const POSTER_MAP_TIMEOUT_MS = 5000;

export type PosterMapLocation = {
  lng: number;
  lat: number;
};

function normalizeBase64Image(raw: string): string {
  const compact = raw.replace(/\s+/g, '');
  return compact.startsWith('data:') ? compact : `data:image/png;base64,${compact}`;
}

export async function preparePosterMap(location: PosterMapLocation): Promise<string> {
  if (!hasMapTilerKey()) {
    throw new Error('MapTiler key is missing');
  }
  if (!Number.isFinite(location.lng) || !Number.isFinite(location.lat)) {
    throw new Error('Poster location is invalid');
  }

  const raw = await StaticMapImageManager.createImage({
    mapStyle: getMapStyleUrl(),
    center: [location.lng, location.lat],
    zoom: POSTER_MAP_ZOOM,
    width: POSTER_MAP_SIZE,
    height: POSTER_MAP_SIZE,
    output: 'base64',
    logo: false,
  });

  return normalizeBase64Image(raw);
}

export async function preparePosterMapSafely(
  location: PosterMapLocation,
  timeoutMs: number = POSTER_MAP_TIMEOUT_MS,
): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const snapshot = preparePosterMap(location).catch(() => null);
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
    });
    const result = await Promise.race([snapshot, timeout]);
    return result ?? null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

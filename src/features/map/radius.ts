import type { Feature, Polygon } from 'geojson';

import type { Species } from '@/features/posts/reference';
import type { PostSummary } from '@/features/posts/sample-posts';

import { RADIUS_DEFAULT_M, RADIUS_MAX_M, RADIUS_MIN_M } from './config';

const EARTH_RADIUS_M = 6_371_000;
const CIRCLE_STEPS = 64;
const COUNTER_BEARING_DEG = 30;

export const RADIUS_BY_SPECIES: Record<Species, number> = {
  cat: 150,
  dog: 500,
};

export type RadiusAnchor = {
  lng: number;
  lat: number;
  source: 'map' | 'post';
  postId: string | null;
};

export function defaultRadiusForSpecies(species: Species | null): number {
  return species ? RADIUS_BY_SPECIES[species] : RADIUS_DEFAULT_M;
}

export function clampRadius(radiusM: number): number {
  if (!Number.isFinite(radiusM)) return RADIUS_DEFAULT_M;
  return Math.min(RADIUS_MAX_M, Math.max(RADIUS_MIN_M, radiusM));
}

export function destinationPoint(
  center: [number, number],
  distanceM: number,
  bearingDeg: number,
): [number, number] {
  const [lng, lat] = center;
  const angularDistance = distanceM / EARTH_RADIUS_M;
  const bearing = (bearingDeg * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lng1 = (lng * Math.PI) / 180;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
      Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2),
    );

  const normalizedLng = ((lng2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return [(normalizedLng * 180) / Math.PI, (lat2 * 180) / Math.PI];
}

export function circlePolygon(
  center: [number, number],
  radiusM: number,
  steps: number = CIRCLE_STEPS,
): Feature<Polygon> {
  const safeSteps = Math.max(8, Math.trunc(steps));
  const ring: [number, number][] = [];

  for (let index = 0; index <= safeSteps; index += 1) {
    ring.push(destinationPoint(center, radiusM, (360 * index) / safeSteps));
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

export function distanceMeters(a: [number, number], b: [number, number]): number {
  const [lngA, latA] = a;
  const [lngB, latB] = b;
  const dLat = ((latB - latA) * Math.PI) / 180;
  const dLng = ((lngB - lngA) * Math.PI) / 180;
  const lat1 = (latA * Math.PI) / 180;
  const lat2 = (latB * Math.PI) / 180;

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function filterPostsByRadius(
  posts: PostSummary[],
  center: [number, number],
  radiusM: number,
): PostSummary[] {
  return posts.filter((post) => distanceMeters(center, [post.lng, post.lat]) <= radiusM);
}

export function radiusBounds(
  center: [number, number],
  radiusM: number,
): [number, number, number, number] {
  const ring = circlePolygon(center, radiusM).geometry.coordinates[0];
  let west = Number.POSITIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;

  for (const [lng, lat] of ring) {
    west = Math.min(west, lng);
    south = Math.min(south, lat);
    east = Math.max(east, lng);
    north = Math.max(north, lat);
  }

  return [west, south, east, north];
}

export function counterPoint(center: [number, number], radiusM: number): [number, number] {
  return destinationPoint(center, radiusM, COUNTER_BEARING_DEG);
}
export function formatDistanceMeters(meters: number): string {
  const safe = Number.isFinite(meters) ? Math.max(0, meters) : 0;

  if (safe >= 1000) {
    const km = safe / 1000;
    const rounded = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
    return `${text} км`;
  }

  const roundedM = Math.round(safe / 10) * 10;
  return roundedM >= 1000 ? '1 км' : `${roundedM} м`;
}

export function diameterFromRadius(radiusM: number): number {
  return clampRadius(radiusM) * 2;
}
export function sliderTToRadius(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return Math.exp(
    Math.log(RADIUS_MIN_M) + clamped * (Math.log(RADIUS_MAX_M) - Math.log(RADIUS_MIN_M)),
  );
}

export function radiusToSliderT(radiusM: number): number {
  const clamped = clampRadius(radiusM);
  return (
    (Math.log(clamped) - Math.log(RADIUS_MIN_M)) / (Math.log(RADIUS_MAX_M) - Math.log(RADIUS_MIN_M))
  );
}

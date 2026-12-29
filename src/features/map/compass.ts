export type MapOrientation = 'north' | 'mountains';

export const DEFAULT_MAP_ORIENTATION: MapOrientation = 'north';
export const COMPASS_DEFAULT_TOLERANCE_DEG = 2;
export const COMPASS_BUTTON_SIZE = 44;
export const COMPASS_EDGE = 16;
export const COMPASS_GAP = 12;
export const COMPASS_ICON_SIZE = 28;

export function defaultBearingFor(orientation: MapOrientation): number {
  return orientation === 'mountains' ? 180 : 0;
}

export function normalizeBearing(bearing: number): number {
  if (!Number.isFinite(bearing)) return 0;
  return ((bearing % 360) + 360) % 360;
}

export function shortestBearingDelta(a: number, b: number): number {
  const diff = Math.abs(normalizeBearing(a) - normalizeBearing(b));
  return Math.min(diff, 360 - diff);
}

export function isAtDefaultBearing(
  bearing: number,
  defaultBearing: number,
  tolerance: number = COMPASS_DEFAULT_TOLERANCE_DEG,
): boolean {
  return shortestBearingDelta(bearing, defaultBearing) <= tolerance;
}

export function compassNeedleRotation(bearing: number): number {
  const normalized = normalizeBearing(bearing);
  return normalized === 0 ? 0 : -normalized;
}

export function isMapOrientation(value: unknown): value is MapOrientation {
  return value === 'north' || value === 'mountains';
}

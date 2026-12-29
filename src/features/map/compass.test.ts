import { describe, expect, it } from '@jest/globals';

import {
  compassNeedleRotation,
  defaultBearingFor,
  isAtDefaultBearing,
  isMapOrientation,
  normalizeBearing,
  shortestBearingDelta,
} from './compass';

describe('compass helpers', () => {
  it('maps orientation to its default bearing', () => {
    expect(defaultBearingFor('north')).toBe(0);
    expect(defaultBearingFor('mountains')).toBe(180);
  });

  it('normalizes bearings into 0..360', () => {
    expect(normalizeBearing(0)).toBe(0);
    expect(normalizeBearing(360)).toBe(0);
    expect(normalizeBearing(-10)).toBe(350);
    expect(normalizeBearing(370)).toBe(10);
    expect(normalizeBearing(725)).toBe(5);
    expect(normalizeBearing(Number.NaN)).toBe(0);
    expect(normalizeBearing(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('finds the shortest angular delta across the 0/360 seam', () => {
    expect(shortestBearingDelta(359, 1)).toBe(2);
    expect(shortestBearingDelta(1, 359)).toBe(2);
    expect(shortestBearingDelta(0, 180)).toBe(180);
    expect(shortestBearingDelta(270, 90)).toBe(180);
    expect(shortestBearingDelta(350, 10)).toBe(20);
    expect(shortestBearingDelta(-10, 10)).toBe(20);
  });

  it('uses a two-degree tolerance around the default bearing', () => {
    expect(isAtDefaultBearing(0, 0)).toBe(true);
    expect(isAtDefaultBearing(2, 0)).toBe(true);
    expect(isAtDefaultBearing(358, 0)).toBe(true);
    expect(isAtDefaultBearing(2.01, 0)).toBe(false);
    expect(isAtDefaultBearing(357.99, 0)).toBe(false);
    expect(isAtDefaultBearing(180, 180)).toBe(true);
    expect(isAtDefaultBearing(178, 180)).toBe(true);
    expect(isAtDefaultBearing(177.9, 180)).toBe(false);
    expect(isAtDefaultBearing(0, 180)).toBe(false);
  });

  it('rotates the needle opposite to the map bearing', () => {
    expect(compassNeedleRotation(0)).toBe(0);
    expect(compassNeedleRotation(90)).toBe(-90);
    expect(compassNeedleRotation(180)).toBe(-180);
    expect(compassNeedleRotation(270)).toBe(-270);
    expect(compassNeedleRotation(-30)).toBe(-330);
    expect(compassNeedleRotation(390)).toBe(-30);
  });

  it('recognizes known map orientations', () => {
    expect(isMapOrientation('north')).toBe(true);
    expect(isMapOrientation('mountains')).toBe(true);
    expect(isMapOrientation('south')).toBe(false);
    expect(isMapOrientation(null)).toBe(false);
  });
});

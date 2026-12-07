import { describe, expect, it } from '@jest/globals';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';

import { RADIUS_DEFAULT_M } from './config';
import {
  circlePolygon,
  clampRadius,
  counterPoint,
  defaultRadiusForSpecies,
  destinationPoint,
  diameterFromRadius,
  distanceMeters,
  filterPostsByRadius,
  formatDistanceMeters,
  radiusBounds,
  radiusToSliderT,
  sliderTToRadius,
} from './radius';

describe('destinationPoint', () => {
  it('moves east along the equator', () => {
    const [lng, lat] = destinationPoint([0, 0], 1000, 90);

    expect(lat).toBeCloseTo(0, 6);
    expect(lng).toBeCloseTo(0.008993, 5);
  });
});

describe('circlePolygon', () => {
  const center: [number, number] = [76.889709, 43.238949];
  const radiusM = 1200;
  const polygon = circlePolygon(center, radiusM, 64);

  it('returns a closed ring with steps + 1 points', () => {
    const ring = polygon.geometry.coordinates[0];

    expect(ring).toHaveLength(65);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
  });

  it('puts every vertex on the radius', () => {
    for (const vertex of polygon.geometry.coordinates[0]) {
      expect(distanceMeters(center, vertex as [number, number])).toBeCloseTo(radiusM, 0);
    }
  });
});

describe('distanceMeters', () => {
  it('returns zero for the same point', () => {
    expect(distanceMeters([76.9, 43.2], [76.9, 43.2])).toBe(0);
  });

  it('measures one degree of latitude', () => {
    expect(distanceMeters([0, 0], [0, 1])).toBeCloseTo(111194.9, 0);
  });
});

describe('filterPostsByRadius', () => {
  const center: [number, number] = [SAMPLE_POSTS[0].lng, SAMPLE_POSTS[0].lat];

  it('keeps only posts inside the radius', () => {
    expect(filterPostsByRadius(SAMPLE_POSTS, center, 1).map((post) => post.id)).toEqual([
      SAMPLE_POSTS[0].id,
    ]);
  });

  it('keeps everything for a huge radius', () => {
    expect(filterPostsByRadius(SAMPLE_POSTS, center, 100_000)).toHaveLength(SAMPLE_POSTS.length);
  });

  it('returns an empty list when nothing is close', () => {
    expect(filterPostsByRadius(SAMPLE_POSTS, [0, 0], 100)).toHaveLength(0);
  });
});

describe('radiusBounds', () => {
  const center: [number, number] = [76.889709, 43.238949];
  const radiusM = 1200;
  const bounds = radiusBounds(center, radiusM);

  it('returns west < east and south < north', () => {
    const [west, south, east, north] = bounds;

    expect(west).toBeLessThan(east);
    expect(south).toBeLessThan(north);
  });

  it('contains the center and every circle vertex', () => {
    const [west, south, east, north] = bounds;
    const ring = circlePolygon(center, radiusM).geometry.coordinates[0];
    const points = [center, ...ring];

    for (const [lng, lat] of points) {
      expect(lng).toBeGreaterThanOrEqual(west);
      expect(lng).toBeLessThanOrEqual(east);
      expect(lat).toBeGreaterThanOrEqual(south);
      expect(lat).toBeLessThanOrEqual(north);
    }
  });
});

describe('counterPoint', () => {
  it('places the counter 60 degrees above horizontal', () => {
    const center: [number, number] = [0, 0];
    const [lng, lat] = counterPoint(center, 1000);
    const angleFromHorizontal = (Math.atan2(lat, lng) * 180) / Math.PI;

    expect(angleFromHorizontal).toBeCloseTo(60, 0);
  });
});

describe('formatDistanceMeters', () => {
  it.each([
    [50, '50 м'],
    [100, '100 м'],
    [150, '150 м'],
    [300, '300 м'],
    [999, '1 км'],
    [1000, '1 км'],
    [1200, '1,2 км'],
    [5000, '5 км'],
  ])('formats %d as %s', (meters, expected) => {
    expect(formatDistanceMeters(meters)).toBe(expected);
  });
});

describe('slider scale', () => {
  it('maps the range ends', () => {
    expect(sliderTToRadius(0)).toBeCloseTo(50, 6);
    expect(sliderTToRadius(1)).toBeCloseTo(2500, 6);
  });

  it('round-trips through the log scale', () => {
    expect(radiusToSliderT(sliderTToRadius(0.6))).toBeCloseTo(0.6, 6);
  });
});

describe('defaults and clamps', () => {
  it('uses species defaults', () => {
    expect(defaultRadiusForSpecies('cat')).toBe(150);
    expect(defaultRadiusForSpecies('dog')).toBe(500);
    expect(defaultRadiusForSpecies(null)).toBe(RADIUS_DEFAULT_M);
  });

  it('converts radius to diameter', () => {
    expect(diameterFromRadius(150)).toBe(300);
    expect(diameterFromRadius(500)).toBe(1000);
    expect(diameterFromRadius(100_000)).toBe(5000);
  });

  it('clamps to the slider range', () => {
    expect(clampRadius(1)).toBe(50);
    expect(clampRadius(100_000)).toBe(2500);
  });
});

import { describe, expect, it } from '@jest/globals';

import {
  buildPhotoGridEntries,
  clampPhotoTargetIndex,
  getPhotoGridIndexAtPoint,
  getPhotoGridSlotCenter,
  getPhotoGridSlotDelta,
  getPhotoGridTargetIndex,
  getPhotoGridTileSize,
  movePhotoIds,
} from '@/features/create/photo-reorder';
import type { PhotoGridGeometry } from '@/features/create/photo-reorder';

const TILE = getPhotoGridTileSize(350, 3, 8);
const GEOMETRY: PhotoGridGeometry = {
  containerWidth: 350,
  tileSize: TILE,
  gap: 8,
  columns: 3,
  count: 5,
};

describe('photo-reorder geometry', () => {
  it('computes a square tile size for three columns with gaps', () => {
    expect(getPhotoGridTileSize(350, 3, 8)).toBeCloseTo((350 - 16) / 3);
    expect(getPhotoGridTileSize(100, 2, 10)).toBe(45);
    expect(getPhotoGridTileSize(0)).toBe(0);
    expect(getPhotoGridTileSize(-10)).toBe(0);
    expect(getPhotoGridTileSize(350, 0)).toBe(0);
  });

  it('computes slot centers for each column and row', () => {
    expect(getPhotoGridSlotCenter(0, GEOMETRY)).toEqual({ x: TILE / 2, y: TILE / 2 });
    expect(getPhotoGridSlotCenter(1, GEOMETRY)).toEqual({
      x: TILE + 8 + TILE / 2,
      y: TILE / 2,
    });
    expect(getPhotoGridSlotCenter(3, GEOMETRY)).toEqual({
      x: TILE / 2,
      y: TILE + 8 + TILE / 2,
    });
  });

  it('computes the offset between two slots for the snap animation', () => {
    const horizontal = getPhotoGridSlotDelta(0, 1, GEOMETRY);
    const vertical = getPhotoGridSlotDelta(0, 3, GEOMETRY);
    const reverse = getPhotoGridSlotDelta(4, 0, GEOMETRY);
    const same = getPhotoGridSlotDelta(2, 2, GEOMETRY);

    expect(horizontal.x).toBeCloseTo(TILE + 8);
    expect(horizontal.y).toBe(0);
    expect(vertical.x).toBe(0);
    expect(vertical.y).toBeCloseTo(TILE + 8);
    expect(reverse.x).toBeCloseTo(-(TILE + 8));
    expect(reverse.y).toBeCloseTo(-(TILE + 8));
    expect(same).toEqual({ x: 0, y: 0 });
  });

  it('maps pointer coordinates to the nearest photo slot', () => {
    const centers = [0, 1, 2, 3, 4].map((index) => getPhotoGridSlotCenter(index, GEOMETRY));

    centers.forEach((center, index) => {
      expect(getPhotoGridTargetIndex(center, GEOMETRY)).toBe(index);
    });

    expect(getPhotoGridTargetIndex({ x: -40, y: -60 }, GEOMETRY)).toBe(0);
    expect(getPhotoGridTargetIndex({ x: 9999, y: 9999 }, GEOMETRY)).toBe(4);
    expect(getPhotoGridTargetIndex(centers[0]!, { ...GEOMETRY, count: 1 })).toBe(0);
    expect(getPhotoGridTargetIndex({ x: 50, y: 50 }, { ...GEOMETRY, count: 0 })).toBe(0);
  });

  it('supports fewer than three columns', () => {
    const twoColumns: PhotoGridGeometry = {
      containerWidth: 208,
      tileSize: 100,
      gap: 8,
      columns: 2,
      count: 3,
    };

    expect(getPhotoGridTargetIndex(getPhotoGridSlotCenter(2, twoColumns), twoColumns)).toBe(2);
    expect(getPhotoGridTargetIndex({ x: 60, y: 220 }, twoColumns)).toBe(2);
    expect(getPhotoGridTargetIndex({ x: -10, y: -10 }, twoColumns)).toBe(0);
  });

  it('finds the tile at a point and rejects gaps, add tile and outside bounds', () => {
    expect(getPhotoGridIndexAtPoint({ x: 10, y: 10 }, GEOMETRY)).toBe(0);
    expect(getPhotoGridIndexAtPoint(getPhotoGridSlotCenter(4, GEOMETRY), GEOMETRY)).toBe(4);
    expect(getPhotoGridIndexAtPoint({ x: TILE + 4, y: 10 }, GEOMETRY)).toBeNull();
    expect(getPhotoGridIndexAtPoint({ x: 10, y: TILE + 4 }, GEOMETRY)).toBeNull();
    expect(getPhotoGridIndexAtPoint({ x: -1, y: 10 }, GEOMETRY)).toBeNull();
    expect(getPhotoGridIndexAtPoint({ x: 400, y: 10 }, GEOMETRY)).toBeNull();
    expect(getPhotoGridIndexAtPoint({ x: 10, y: 300 }, GEOMETRY)).toBeNull();
    expect(getPhotoGridIndexAtPoint(getPhotoGridSlotCenter(5, GEOMETRY), GEOMETRY)).toBeNull();
  });

  it('clamps target indexes', () => {
    expect(clampPhotoTargetIndex(-4, 5)).toBe(0);
    expect(clampPhotoTargetIndex(99, 5)).toBe(4);
    expect(clampPhotoTargetIndex(2.4, 5)).toBe(2);
    expect(clampPhotoTargetIndex(Number.NaN, 5)).toBe(0);
  });
});

describe('movePhotoIds', () => {
  const ids = ['a', 'b', 'c', 'd'];

  it('moves a photo to the end and to the start', () => {
    expect(movePhotoIds(ids, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(movePhotoIds(ids, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(movePhotoIds(ids, 1, 1)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns the same order for a single tile and invalid indexes', () => {
    expect(movePhotoIds(['only'], 0, 0)).toEqual(['only']);
    expect(movePhotoIds(['only'], 0, 1)).toEqual(['only']);
    expect(movePhotoIds(ids, -1, 2)).toEqual(ids);
    expect(movePhotoIds(ids, 0, 4)).toEqual(ids);
    expect(movePhotoIds(ids, 1.5, 2)).toEqual(ids);
  });

  it('does not mutate the source array', () => {
    const source = [...ids];

    movePhotoIds(source, 0, 3);

    expect(source).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('buildPhotoGridEntries', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];

  it('keeps the active photo in its original child position and inserts the hole at target', () => {
    expect(buildPhotoGridEntries(ids, 'a', 2)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'photo', id: 'b' },
      { kind: 'photo', id: 'c' },
      { kind: 'placeholder' },
      { kind: 'photo', id: 'd' },
      { kind: 'photo', id: 'e' },
    ]);

    expect(buildPhotoGridEntries(ids, 'd', 1)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'placeholder' },
      { kind: 'photo', id: 'b' },
      { kind: 'photo', id: 'c' },
      { kind: 'photo', id: 'd' },
      { kind: 'photo', id: 'e' },
    ]);
  });

  it('places the placeholder at the end when dragging to the last slot', () => {
    expect(buildPhotoGridEntries(ids, 'a', 4)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'photo', id: 'b' },
      { kind: 'photo', id: 'c' },
      { kind: 'photo', id: 'd' },
      { kind: 'photo', id: 'e' },
      { kind: 'placeholder' },
    ]);
  });

  it('clamps invalid targets and returns plain photo entries when inactive', () => {
    expect(buildPhotoGridEntries(['a', 'b'], 'a', -5)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'placeholder' },
      { kind: 'photo', id: 'b' },
    ]);
    expect(buildPhotoGridEntries(['a', 'b'], 'a', 99)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'photo', id: 'b' },
      { kind: 'placeholder' },
    ]);
    expect(buildPhotoGridEntries(['a', 'b'], null, 2)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'photo', id: 'b' },
    ]);
    expect(buildPhotoGridEntries(['a', 'b'], 'missing', 0)).toEqual([
      { kind: 'photo', id: 'a' },
      { kind: 'photo', id: 'b' },
    ]);
  });
});

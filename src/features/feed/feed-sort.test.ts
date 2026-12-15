import { describe, expect, it } from '@jest/globals';

import { ALMATY_CENTER } from '@/features/map/config';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { distanceFromCenter, sortFeed } from './feed-sort';

describe('distanceFromCenter', () => {
  it('is zero at the centre', () => {
    expect(distanceFromCenter({ lng: ALMATY_CENTER[0], lat: ALMATY_CENTER[1] })).toBe(0);
  });

  it('accepts an explicit centre', () => {
    const post = { lng: 76.955988, lat: 43.264757 };

    expect(distanceFromCenter(post, [76.945988, 43.264757])).toBeGreaterThan(0);
  });
});

describe('sortFeed', () => {
  it('sorts newest first by default', () => {
    expect(sortFeed(SAMPLE_POSTS, 'new').map((post) => post.id)).toEqual([
      'p9',
      'p4',
      'p1',
      'p6',
      'p12',
      'p2',
      'p10',
      'p3',
      'p7',
      'p5',
      'p8',
      'p11',
    ]);
  });

  it('sorts by distance ascending', () => {
    const distances = sortFeed(SAMPLE_POSTS, 'distance').map((post) => distanceFromCenter(post));

    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('uses the same distance for sorting and labels', () => {
    const items = sortFeed(SAMPLE_POSTS, 'distance');

    for (let index = 1; index < items.length; index += 1) {
      expect(distanceFromCenter(items[index - 1])).toBeLessThanOrEqual(
        distanceFromCenter(items[index]),
      );
    }
  });

  it('breaks timestamp ties by id', () => {
    const eventAt = '2026-01-01T00:00:00.000Z';
    const a = { ...SAMPLE_POSTS[0], id: 'a', eventAt };
    const b = { ...SAMPLE_POSTS[0], id: 'b', eventAt };

    expect(sortFeed([b, a], 'new').map((post) => post.id)).toEqual(['a', 'b']);
  });

  it('keeps invalid dates at the end', () => {
    const invalid = { ...SAMPLE_POSTS[0], id: 'bad', eventAt: 'not-a-date' };

    expect(sortFeed([invalid, SAMPLE_POSTS[0]], 'new')[0].id).toBe(SAMPLE_POSTS[0].id);
  });

  it('does not mutate the input', () => {
    const input = [...SAMPLE_POSTS];
    const snapshot = input.map((post) => post.id);

    sortFeed(input, 'distance');

    expect(input.map((post) => post.id)).toEqual(snapshot);
  });
});

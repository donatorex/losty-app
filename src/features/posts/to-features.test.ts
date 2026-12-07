import { describe, expect, it } from '@jest/globals';

import { SAMPLE_POSTS } from './sample-posts';
import { postsToFeatureCollection } from './to-features';

describe('postsToFeatureCollection', () => {
  it('maps posts to points with [lng, lat] coordinates', () => {
    const collection = postsToFeatureCollection(SAMPLE_POSTS);

    expect(collection.features).toHaveLength(SAMPLE_POSTS.length);

    const first = collection.features[0];
    expect(first.geometry.coordinates).toEqual([SAMPLE_POSTS[0].lng, SAMPLE_POSTS[0].lat]);
    expect(first.properties?.kind).toBe(SAMPLE_POSTS[0].kind);
    expect(first.properties?.species).toBe(SAMPLE_POSTS[0].species);
  });

  it('marks only the selected post', () => {
    const selectedId = SAMPLE_POSTS[1].id;
    const collection = postsToFeatureCollection(SAMPLE_POSTS, selectedId);
    const selected = collection.features.filter((feature) => feature.properties?.selected);

    expect(selected).toHaveLength(1);
    expect(selected[0].id).toBe(selectedId);
  });

  it('marks only the highlighted post', () => {
    const highlightedId = SAMPLE_POSTS[2].id;
    const collection = postsToFeatureCollection(SAMPLE_POSTS, null, highlightedId);
    const highlighted = collection.features.filter((feature) => feature.properties?.highlighted);

    expect(highlighted).toHaveLength(1);
    expect(highlighted[0].id).toBe(highlightedId);
    expect(highlighted[0].properties?.selected).toBe(false);
  });

  it('returns an empty collection for no posts', () => {
    expect(postsToFeatureCollection([]).features).toHaveLength(0);
  });

  it('drops posts with invalid or out-of-range coordinates', () => {
    const broken = [
      { ...SAMPLE_POSTS[0], id: 'nan', lng: Number.NaN },
      { ...SAMPLE_POSTS[0], id: 'infinity', lat: Number.POSITIVE_INFINITY },
      { ...SAMPLE_POSTS[0], id: 'out-of-range', lng: 200 },
    ];
    const collection = postsToFeatureCollection([...SAMPLE_POSTS, ...broken]);
    const ids = collection.features.map((feature) => feature.id);

    expect(ids).not.toContain('nan');
    expect(ids).not.toContain('infinity');
    expect(ids).not.toContain('out-of-range');
  });
});

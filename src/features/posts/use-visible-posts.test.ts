import { describe, expect, it } from '@jest/globals';

import { SAMPLE_POSTS } from './sample-posts';
import type { PostSummary } from './sample-posts';
import { filterVisiblePosts } from './use-visible-posts';

const localPost: PostSummary = {
  ...SAMPLE_POSTS[0],
  id: 'local-1',
  petName: 'Новый',
};

describe('filterVisiblePosts', () => {
  it('returns base posts unchanged when there are no local posts', () => {
    expect(filterVisiblePosts(SAMPLE_POSTS, [])).toBe(SAMPLE_POSTS);
  });

  it('prepends local posts and keeps every old fixture', () => {
    const visible = filterVisiblePosts(SAMPLE_POSTS, [localPost]);

    expect(visible[0]).toBe(localPost);
    expect(visible.slice(1)).toEqual(SAMPLE_POSTS);
    expect(visible).toHaveLength(SAMPLE_POSTS.length + 1);
  });

  it('does not duplicate a base post with the same id', () => {
    const visible = filterVisiblePosts(SAMPLE_POSTS, [SAMPLE_POSTS[0]]);

    expect(visible).toHaveLength(SAMPLE_POSTS.length);
    expect(visible.filter((post) => post.id === SAMPLE_POSTS[0].id)).toHaveLength(1);
  });
});

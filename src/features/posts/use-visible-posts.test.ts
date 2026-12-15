import { describe, expect, it } from '@jest/globals';

import { DEMO_MY_POSTS } from '@/features/profile/profile-data';
import { SAMPLE_POSTS } from './sample-posts';
import { filterVisiblePosts } from './use-visible-posts';

describe('filterVisiblePosts', () => {
  it('keeps all posts when every own post is present', () => {
    expect(filterVisiblePosts(SAMPLE_POSTS, DEMO_MY_POSTS)).toHaveLength(SAMPLE_POSTS.length);
  });

  it('hides deleted own posts while keeping other authors', () => {
    const myPosts = DEMO_MY_POSTS.filter((post) => post.id !== 'p6');
    const visible = filterVisiblePosts(SAMPLE_POSTS, myPosts);

    expect(visible.some((post) => post.id === 'p6')).toBe(false);
    expect(visible.some((post) => post.id === 'p2')).toBe(true);
    expect(visible).toHaveLength(SAMPLE_POSTS.length - 1);
  });

  it('hides all own posts when the own list is empty', () => {
    const visible = filterVisiblePosts(SAMPLE_POSTS, []);

    expect(visible.some((post) => ['p9', 'p1', 'p6', 'p10', 'p5'].includes(post.id))).toBe(false);
  });
});

import { beforeEach, describe, expect, it } from '@jest/globals';

import { DEMO_MY_POSTS } from '@/features/profile/profile-data';
import { useMyPostsStore } from './my-posts';

describe('useMyPostsStore', () => {
  beforeEach(() => {
    useMyPostsStore.getState().reset();
  });

  it('removes a post and restores it at the original index', () => {
    const removed = useMyPostsStore.getState().remove('p6');

    expect(removed?.index).toBe(2);
    expect(useMyPostsStore.getState().posts.map((post) => post.id)).toEqual([
      'p9',
      'p1',
      'p10',
      'p5',
    ]);

    if (!removed) throw new Error('expected removed post');
    useMyPostsStore.getState().restore(removed);

    expect(useMyPostsStore.getState().posts.map((post) => post.id)).toEqual(
      DEMO_MY_POSTS.map((post) => post.id),
    );
  });

  it('returns null for an unknown post', () => {
    expect(useMyPostsStore.getState().remove('unknown')).toBeNull();
  });

  it('keeps deletions across reads', () => {
    useMyPostsStore.getState().remove('p9');
    useMyPostsStore.getState().remove('p1');

    expect(useMyPostsStore.getState().posts).toHaveLength(3);
  });
});

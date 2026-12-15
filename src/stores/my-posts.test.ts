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

  it('sets pending removal and restores it on undo', () => {
    expect(useMyPostsStore.getState().removeWithUndo('p9')).toBe(true);
    expect(useMyPostsStore.getState().pending?.removed.post.id).toBe('p9');
    expect(useMyPostsStore.getState().posts.some((post) => post.id === 'p9')).toBe(false);

    useMyPostsStore.getState().undoRemoval();

    expect(useMyPostsStore.getState().pending).toBeNull();
    expect(useMyPostsStore.getState().posts.map((post) => post.id)).toEqual(
      DEMO_MY_POSTS.map((post) => post.id),
    );
  });

  it('dismisses a pending removal without restoring the post', () => {
    useMyPostsStore.getState().removeWithUndo('p6');
    useMyPostsStore.getState().dismissRemoval();

    expect(useMyPostsStore.getState().pending).toBeNull();
    expect(useMyPostsStore.getState().posts.some((post) => post.id === 'p6')).toBe(false);
  });

  it('rejects an unknown post in removeWithUndo', () => {
    expect(useMyPostsStore.getState().removeWithUndo('unknown')).toBe(false);
    expect(useMyPostsStore.getState().pending).toBeNull();
  });
});

import { create } from 'zustand';

import { DEMO_MY_POSTS } from '@/features/profile/profile-data';
import type { RemovedPost } from '@/features/profile/profile-data';
import type { PostSummary } from '@/features/posts/sample-posts';

export type PendingRemoval = {
  removed: RemovedPost;
  createdAt: number;
};

type MyPostsState = {
  posts: PostSummary[];
  pending: PendingRemoval | null;
  remove: (id: string) => RemovedPost | null;
  restore: (removed: RemovedPost) => void;
  removeWithUndo: (id: string) => boolean;
  undoRemoval: () => void;
  dismissRemoval: () => void;
  reset: () => void;
};

export const useMyPostsStore = create<MyPostsState>((set, get) => ({
  posts: [...DEMO_MY_POSTS],
  pending: null,
  remove: (id) => {
    const posts = get().posts;
    const index = posts.findIndex((post) => post.id === id);
    if (index < 0) return null;

    const post = posts[index];
    const next = posts.slice();
    next.splice(index, 1);
    set({ posts: next });

    return { post, index };
  },
  restore: ({ post, index }) => {
    const next = get().posts.slice();
    next.splice(Math.min(Math.max(index, 0), next.length), 0, post);
    set({ posts: next });
  },
  removeWithUndo: (id) => {
    const posts = get().posts;
    const index = posts.findIndex((post) => post.id === id);
    if (index < 0) return false;

    const post = posts[index];
    const next = posts.slice();
    next.splice(index, 1);
    set({
      posts: next,
      pending: { removed: { post, index }, createdAt: Date.now() },
    });

    return true;
  },
  undoRemoval: () => {
    const pending = get().pending;
    if (!pending) return;

    const next = get().posts.slice();
    next.splice(Math.min(Math.max(pending.removed.index, 0), next.length), 0, pending.removed.post);
    set({ posts: next, pending: null });
  },
  dismissRemoval: () => set({ pending: null }),
  reset: () => set({ posts: [...DEMO_MY_POSTS], pending: null }),
}));

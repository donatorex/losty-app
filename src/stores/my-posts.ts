import { create } from 'zustand';

import { DEMO_MY_POSTS } from '@/features/profile/profile-data';
import type { RemovedPost } from '@/features/profile/profile-data';
import type { PostSummary } from '@/features/posts/sample-posts';

type MyPostsState = {
  posts: PostSummary[];
  remove: (id: string) => RemovedPost | null;
  restore: (removed: RemovedPost) => void;
  reset: () => void;
};

export const useMyPostsStore = create<MyPostsState>((set, get) => ({
  posts: [...DEMO_MY_POSTS],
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
  reset: () => set({ posts: [...DEMO_MY_POSTS] }),
}));

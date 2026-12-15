import { useMemo } from 'react';

import { isMyPostId } from '@/features/profile/profile-data';
import type { PostSummary } from '@/features/posts/sample-posts';
import { useMyPostsStore } from '@/stores/my-posts';

export function filterVisiblePosts(posts: PostSummary[], myPosts: PostSummary[]): PostSummary[] {
  if (myPosts.length === 0) {
    return posts.filter((post) => !isMyPostId(post.id));
  }

  const myIds = new Set(myPosts.map((post) => post.id));
  return posts.filter((post) => !isMyPostId(post.id) || myIds.has(post.id));
}

export function useVisiblePosts(posts: PostSummary[]): PostSummary[] {
  const myPosts = useMyPostsStore((state) => state.posts);

  return useMemo(() => filterVisiblePosts(posts, myPosts), [myPosts, posts]);
}

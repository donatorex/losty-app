import { useMemo } from 'react';

import type { PostSummary } from '@/features/posts/sample-posts';
import { useMyPosts } from '@/stores/my-posts';

export function filterVisiblePosts(posts: PostSummary[], myPosts: PostSummary[]): PostSummary[] {
  if (myPosts.length === 0) return posts;

  const myIds = new Set(myPosts.map((post) => post.id));
  return [...myPosts, ...posts.filter((post) => !myIds.has(post.id))];
}

export function useVisiblePosts(posts: PostSummary[]): PostSummary[] {
  const myPosts = useMyPosts();

  return useMemo(() => filterVisiblePosts(posts, myPosts), [myPosts, posts]);
}

import type { PostSummary } from '@/features/posts/sample-posts';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { getPostDetail } from '@/features/posts/post-detail';

import { DEMO_ME, DEMO_SINCE } from './demo-user';
import type { ProfileData } from './demo-user';

export { DEMO_ME, DEMO_SINCE } from './demo-user';
export type { ProfileData } from './demo-user';

export function formatMemberSince(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(date)
    .replace(/\s*г\.$/, '');
}

export type PublicProfileOptions = {
  name?: string;
  initials?: string;
  postId?: string;
};

export type PublicProfileResult = {
  profile: ProfileData;
  posts: PostSummary[];
};

export function getDemoPublicProfile(
  authorId: string,
  options: PublicProfileOptions = {},
  myPosts: PostSummary[] = [],
): PublicProfileResult {
  if (authorId === DEMO_ME.id) {
    return { profile: DEMO_ME, posts: myPosts };
  }

  const post = options.postId ? SAMPLE_POSTS.find((item) => item.id === options.postId) : undefined;
  const detail = options.postId ? getPostDetail(options.postId) : null;
  const name = options.name ?? detail?.author.name ?? 'Профиль автора';
  const initials = options.initials ?? detail?.author.initials ?? '?';

  return {
    profile: {
      id: authorId,
      name,
      initials,
      bio: '',
      memberSince: post ? DEMO_SINCE : '',
    },
    posts: post ? [post] : [],
  };
}

import type { PostSummary } from '@/features/posts/sample-posts';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { getPostDetail } from '@/features/posts/post-detail';

export type ProfileData = {
  id: string;
  name: string;
  initials: string;
  bio: string;
  memberSince: string;
};

export type CloseReason = 'home' | 'delete';

export type RemovedPost = {
  post: PostSummary;
  index: number;
};

export const DEMO_SINCE = '2026-09-11';

export const DEMO_ME: ProfileData = {
  id: 'demo-me',
  name: 'Айгуль К.',
  initials: 'АК',
  bio: 'Помогаю потеряшкам вернуться домой. Алматы.',
  memberSince: DEMO_SINCE,
};

export const MY_POST_IDS = ['p9', 'p1', 'p6', 'p10', 'p5'] as const;

const MY_POST_ID_SET = new Set<string>(MY_POST_IDS);
const MY_AUTHOR_IDS = new Set(MY_POST_IDS.map((id) => `author-${id}`));

export function isMyPostId(id: string): boolean {
  return MY_POST_ID_SET.has(id);
}

function newestFirst(a: PostSummary, b: PostSummary): number {
  return new Date(b.eventAt).getTime() - new Date(a.eventAt).getTime();
}

export const DEMO_MY_POSTS: PostSummary[] = SAMPLE_POSTS.filter((post) =>
  MY_POST_ID_SET.has(post.id),
).sort(newestFirst);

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
): PublicProfileResult {
  if (MY_AUTHOR_IDS.has(authorId)) {
    return { profile: DEMO_ME, posts: DEMO_MY_POSTS };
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

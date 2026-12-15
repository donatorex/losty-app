import { getPostTitle } from '@/features/posts/post-format';
import { getColorById } from '@/features/posts/reference';
import type { PostSummary } from '@/features/posts/sample-posts';

export function normalizeQuery(value: string): string {
  return value.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
}

export function getSearchText(post: PostSummary): string {
  const colors = post.colorIds
    .map((id) => getColorById(id)?.name ?? '')
    .filter(Boolean)
    .join(' ');

  return normalizeQuery([post.petName ?? '', post.breed, getPostTitle(post), colors].join(' '));
}

export function filterByQuery(posts: PostSummary[], query: string): PostSummary[] {
  const normalized = normalizeQuery(query);
  if (!normalized) return posts;

  return posts.filter((post) => getSearchText(post).includes(normalized));
}

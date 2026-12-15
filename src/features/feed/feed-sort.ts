import { ALMATY_CENTER } from '@/features/map/config';
import type { PostSummary } from '@/features/posts/sample-posts';

export type FeedSort = 'new' | 'distance';

const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function distanceFromCenter(
  post: Pick<PostSummary, 'lng' | 'lat'>,
  center: [number, number] = ALMATY_CENTER,
): number {
  const [centerLng, centerLat] = center;
  const deltaLat = toRadians(post.lat - centerLat);
  const deltaLng = toRadians(post.lng - centerLng);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(centerLat)) * Math.cos(toRadians(post.lat)) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

function timestamp(eventAt: string): number {
  const value = new Date(eventAt).getTime();
  return Number.isFinite(value) ? value : 0;
}

function byNewest(a: PostSummary, b: PostSummary): number {
  return timestamp(b.eventAt) - timestamp(a.eventAt) || a.id.localeCompare(b.id);
}

export function sortFeed(posts: PostSummary[], sort: FeedSort): PostSummary[] {
  const copy = [...posts];

  if (sort === 'distance') {
    return copy.sort((a, b) => distanceFromCenter(a) - distanceFromCenter(b) || byNewest(a, b));
  }

  return copy.sort(byNewest);
}

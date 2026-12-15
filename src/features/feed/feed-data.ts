import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import type { PostSummary } from '@/features/posts/sample-posts';

export const FEED_POSTS: PostSummary[] = __DEV__ ? SAMPLE_POSTS : [];

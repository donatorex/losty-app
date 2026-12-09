import { describe, expect, it } from '@jest/globals';

import { getPostDetail } from './post-detail';
import { SAMPLE_POSTS } from './sample-posts';

describe('getPostDetail', () => {
  it('builds a detail for every sample post', () => {
    for (const post of SAMPLE_POSTS) {
      const detail = getPostDetail(post.id);

      expect(detail).not.toBeNull();
      expect(detail?.photos.length).toBeGreaterThanOrEqual(1);
      expect(detail?.photos.length).toBeLessThanOrEqual(5);
      expect(detail?.description.length).toBeGreaterThan(0);
      expect(detail?.author.name.length).toBeGreaterThan(0);
      expect(detail?.author.id).toBe(`author-${post.id}`);
      expect(detail?.eventTimezone).toBe('Asia/Almaty');
      expect(detail?.contacts.phone).toBeTruthy();

      if (post.kind === 'lost') {
        expect(detail?.petName).toBeTruthy();
        expect(detail?.rewardKzt).not.toBeNull();
      } else {
        expect(detail?.petName).toBeNull();
        expect(detail?.rewardKzt).toBeNull();
      }
    }
  });

  it('returns null for an unknown id', () => {
    expect(getPostDetail('missing')).toBeNull();
  });
});

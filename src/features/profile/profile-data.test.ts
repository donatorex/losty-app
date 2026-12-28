import { describe, expect, it } from '@jest/globals';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { DEMO_ME, formatMemberSince, getDemoPublicProfile } from './profile-data';

describe('profile-data', () => {
  it('formats the member date in Russian', () => {
    expect(formatMemberSince('2026-09-11')).toBe('11 сентября 2026');
  });

  it('ignores an invalid member date', () => {
    expect(formatMemberSince('')).toBe('');
    expect(formatMemberSince('не дата')).toBe('');
  });

  it('uses Роман К. as the authorized demo user with an empty profile by default', () => {
    expect(DEMO_ME).toMatchObject({
      id: 'demo-me',
      name: 'Роман К.',
      initials: 'РК',
    });

    const result = getDemoPublicProfile(DEMO_ME.id);

    expect(result.profile).toBe(DEMO_ME);
    expect(result.posts).toEqual([]);
  });

  it('returns the demo user with his local posts', () => {
    const myPosts = [SAMPLE_POSTS[0], SAMPLE_POSTS[1]];
    const result = getDemoPublicProfile(DEMO_ME.id, {}, myPosts);

    expect(result.profile).toBe(DEMO_ME);
    expect(result.posts).toBe(myPosts);
  });

  it('falls back to the post author for an old fixture author', () => {
    const result = getDemoPublicProfile('author-p2', { postId: 'p2' });

    expect(result.profile.name).toBe('Ержан М.');
    expect(result.profile.initials).toBe('ЕМ');
    expect(result.posts.map((post) => post.id)).toEqual(['p2']);
  });

  it('does not treat old fixture authors as the demo user', () => {
    const result = getDemoPublicProfile('author-p5', { postId: 'p5' });

    expect(result.profile).not.toBe(DEMO_ME);
    expect(result.profile.name).toBe('Айгуль К.');
    expect(result.posts.map((post) => post.id)).toEqual(['p5']);
  });

  it('returns an empty generic profile without a post', () => {
    const result = getDemoPublicProfile('missing');

    expect(result.profile.name).toBe('Профиль автора');
    expect(result.profile.initials).toBe('?');
    expect(result.posts).toHaveLength(0);
  });
});

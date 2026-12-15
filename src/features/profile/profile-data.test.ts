import { describe, expect, it } from '@jest/globals';

import { DEMO_ME, DEMO_MY_POSTS, formatMemberSince, getDemoPublicProfile } from './profile-data';

describe('profile-data', () => {
  it('formats the member date in Russian', () => {
    expect(formatMemberSince('2026-09-11')).toBe('11 сентября 2026');
  });

  it('ignores an invalid member date', () => {
    expect(formatMemberSince('')).toBe('');
    expect(formatMemberSince('не дата')).toBe('');
  });

  it('returns five demo posts newest first', () => {
    expect(DEMO_MY_POSTS.map((post) => post.id)).toEqual(['p9', 'p1', 'p6', 'p10', 'p5']);
  });

  it('resolves the owner from any of the demo author ids', () => {
    const result = getDemoPublicProfile('author-p5');

    expect(result.profile).toBe(DEMO_ME);
    expect(result.posts).toHaveLength(5);
  });

  it('falls back to the post author for an unknown profile', () => {
    const result = getDemoPublicProfile('author-p2', { postId: 'p2' });

    expect(result.profile.name).toBe('Ержан М.');
    expect(result.profile.initials).toBe('ЕМ');
    expect(result.posts.map((post) => post.id)).toEqual(['p2']);
  });

  it('returns an empty generic profile without a post', () => {
    const result = getDemoPublicProfile('missing');

    expect(result.profile.name).toBe('Профиль автора');
    expect(result.profile.initials).toBe('?');
    expect(result.posts).toHaveLength(0);
  });
});

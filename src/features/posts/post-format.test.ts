import { describe, expect, it } from '@jest/globals';

import { formatDistance, formatPostMeta, formatRelativeTime, getPostTitle } from './post-format';
import type { PostSummary } from './sample-posts';

const NOW = new Date('2026-12-05T12:00:00.000Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
const daysAgo = (days: number) => hoursAgo(days * 24);

describe('getPostTitle', () => {
  const base = { breed: '', eventAt: '', distanceMeters: 0, lng: 0, lat: 0 } as const;

  it.each([
    ['lost', 'cat', 'female', 'Пропала кошка'],
    ['lost', 'cat', 'male', 'Пропал кот'],
    ['lost', 'dog', 'female', 'Пропала собака'],
    ['lost', 'dog', 'male', 'Пропал пёс'],
    ['found', 'cat', null, 'Найден кот'],
    ['found', 'cat', 'female', 'Найдена кошка'],
    ['found', 'dog', null, 'Найден пёс'],
    ['found', 'dog', 'female', 'Найдена собака'],
  ] as const)('%s %s %s', (kind, species, sex, expected) => {
    expect(getPostTitle({ ...base, kind, species, sex })).toBe(expected);
  });
});

describe('formatDistance', () => {
  it.each([
    [450, '450 м'],
    [850, '850 м'],
    [999, '999 м'],
    [1000, '1 км'],
    [1200, '1,2 км'],
    [10200, '10,2 км'],
    [12400, '12,4 км'],
    [123_456_789, '123\u00a0456,8 км'],
  ])('%i м → %s', (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });

  it('returns an empty string for invalid values', () => {
    expect(formatDistance(Number.NaN)).toBe('');
    expect(formatDistance(Number.POSITIVE_INFINITY)).toBe('');
    expect(formatDistance(-10)).toBe('');
  });
});

describe('formatRelativeTime', () => {
  it.each([
    [NOW.toISOString(), 'только что'],
    [minutesAgo(5), '5 мин назад'],
    [hoursAgo(2), '2 ч назад'],
    [hoursAgo(26), '1 дн назад'],
    [daysAgo(8), '1 нед назад'],
    [daysAgo(60), '2 мес назад'],
    [daysAgo(400), '1 г назад'],
  ])('%s → %s', (eventAt, expected) => {
    expect(formatRelativeTime(eventAt, NOW)).toBe(expected);
  });

  it('returns an empty string for invalid dates', () => {
    expect(formatRelativeTime('not-a-date', NOW)).toBe('');
  });

  it('clamps future dates to now', () => {
    expect(formatRelativeTime('2026-12-06T12:00:00.000Z', NOW)).toBe('только что');
  });
});

describe('formatPostMeta', () => {
  const post = {
    eventAt: hoursAgo(2),
    distanceMeters: 1200,
  } satisfies Pick<PostSummary, 'eventAt' | 'distanceMeters'>;

  it('joins time and distance with a middle dot', () => {
    expect(formatPostMeta(post, NOW)).toBe('2 ч назад · 1,2 км');
  });

  it('omits empty parts instead of leaving a dangling dot', () => {
    expect(formatPostMeta({ eventAt: 'not-a-date', distanceMeters: Number.NaN }, NOW)).toBe('');
  });
});

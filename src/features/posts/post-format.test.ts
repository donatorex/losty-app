import { describe, expect, it } from '@jest/globals';

import {
  formatDistance,
  formatEventAt,
  formatKzt,
  formatPostMeta,
  formatRelativeTime,
  getPostTitle,
  getSexLabel,
} from './post-format';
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
    ['found', 'cat', null, 'Найдена кошка'],
    ['found', 'cat', 'female', 'Найдена кошка'],
    ['found', 'cat', 'male', 'Найден кот'],
    ['found', 'dog', null, 'Найдена собака'],
    ['found', 'dog', 'female', 'Найдена собака'],
    ['found', 'dog', 'male', 'Найден пёс'],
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

describe('getSexLabel', () => {
  it.each([
    ['male', 'Мальчик'],
    ['female', 'Девочка'],
    [null, 'Не определён'],
  ] as const)('%s → %s', (sex, expected) => {
    expect(getSexLabel(sex)).toBe(expected);
  });
});

describe('formatKzt', () => {
  it.each([
    [0, '0\u00a0₸'],
    [15000, '15\u00a0000\u00a0₸'],
    [50000, '50\u00a0000\u00a0₸'],
    [1_234_567, '1\u00a0234\u00a0567\u00a0₸'],
  ])('%i → %s', (value, expected) => {
    expect(formatKzt(value)).toBe(expected);
  });

  it('returns an empty string for invalid values', () => {
    expect(formatKzt(Number.NaN)).toBe('');
    expect(formatKzt(Number.POSITIVE_INFINITY)).toBe('');
    expect(formatKzt(-1)).toBe('');
  });
});

describe('formatEventAt', () => {
  it('formats today and yesterday in the event timezone', () => {
    expect(formatEventAt('2026-12-05T12:00:00.000Z', 'Asia/Almaty', NOW)).toBe('сегодня, 17:00');
    expect(formatEventAt('2026-12-04T12:00:00.000Z', 'Asia/Almaty', NOW)).toBe('вчера, 17:00');
  });

  it('formats older dates in the same year and other years', () => {
    expect(formatEventAt('2026-11-20T08:30:00.000Z', 'Asia/Almaty', NOW)).toBe('20 нояб, 13:30');
    expect(formatEventAt('2025-12-20T08:30:00.000Z', 'Asia/Almaty', NOW)).toBe(
      '20 дек 2025, 13:30',
    );
  });

  it('returns an empty string for invalid dates', () => {
    expect(formatEventAt('not-a-date', 'Asia/Almaty', NOW)).toBe('');
  });

  it('falls back to relative time for an invalid timezone', () => {
    expect(formatEventAt(hoursAgo(2), 'Invalid/Zone', NOW)).toBe('2 ч назад');
  });
});

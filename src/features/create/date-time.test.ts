import { describe, expect, it } from '@jest/globals';

import {
  combineLocalDateTime,
  formatEventDate,
  formatEventTime,
  formatHumanEventDate,
  isFutureDate,
  isFutureDateTime,
  localDateValue,
  localTimeValue,
  parseLocalDate,
  validateEventTime,
} from '@/features/create/date-time';

describe('formatEventDate / formatEventTime', () => {
  it('formats local date and time from an ISO string', () => {
    const local = new Date(2026, 11, 22, 14, 35, 0, 0);

    expect(formatEventDate(local.toISOString())).toBe('22.12.2026');
    expect(formatEventTime(local.toISOString())).toBe('14:35');
  });

  it('pads single-digit day, month, hour and minute', () => {
    const local = new Date(2026, 0, 5, 9, 7, 0, 0);

    expect(formatEventDate(local.toISOString())).toBe('05.01.2026');
    expect(formatEventTime(local.toISOString())).toBe('09:07');
  });

  it('returns empty strings for invalid dates', () => {
    expect(formatEventDate('')).toBe('');
    expect(formatEventDate('not-a-date')).toBe('');
    expect(formatEventTime('')).toBe('');
    expect(formatEventTime('not-a-date')).toBe('');
  });

  it('keeps the local calendar date near midnight', () => {
    const local = new Date(2026, 11, 22, 0, 5, 0, 0);
    const iso = local.toISOString();

    expect(formatEventDate(iso)).toBe('22.12.2026');
    expect(formatEventTime(iso)).toBe('00:05');
  });
});

describe('formatHumanEventDate', () => {
  const now = new Date(2026, 11, 22, 12, 0, 0, 0);

  it('formats today and yesterday in human Russian', () => {
    expect(formatHumanEventDate(new Date(2026, 11, 22, 9, 0, 0, 0).toISOString(), now)).toBe(
      'Сегодня, 22 декабря',
    );
    expect(formatHumanEventDate(new Date(2026, 11, 21, 9, 0, 0, 0).toISOString(), now)).toBe(
      'Вчера, 21 декабря',
    );
  });

  it('formats earlier dates in the same and previous year', () => {
    expect(formatHumanEventDate(new Date(2026, 11, 20, 9, 0, 0, 0).toISOString(), now)).toBe(
      '20 декабря',
    );
    expect(formatHumanEventDate(new Date(2025, 0, 5, 9, 0, 0, 0).toISOString(), now)).toBe(
      '5 января 2025',
    );
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatHumanEventDate('', now)).toBe('');
    expect(formatHumanEventDate('not-a-date', now)).toBe('');
  });
});

describe('localDateValue / localTimeValue', () => {
  it('returns local YYYY-MM-DD and HH:MM with padding', () => {
    const date = new Date(2026, 0, 5, 9, 7, 30, 0);

    expect(localDateValue(date)).toBe('2026-01-05');
    expect(localTimeValue(date)).toBe('09:07');
  });

  it('returns empty strings for an invalid date', () => {
    const invalid = new Date('not-a-date');

    expect(localDateValue(invalid)).toBe('');
    expect(localTimeValue(invalid)).toBe('');
  });
});

describe('parseLocalDate', () => {
  it('returns local midnight for a valid YYYY-MM-DD key', () => {
    const date = parseLocalDate('2026-12-22');

    expect(date).not.toBeNull();
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(22);
    expect(date?.getHours()).toBe(0);
    expect(date?.getMinutes()).toBe(0);
    expect(date?.getSeconds()).toBe(0);
    expect(date?.getMilliseconds()).toBe(0);
    expect(date?.getTime()).toBe(new Date(2026, 11, 22, 0, 0, 0, 0).getTime());
  });

  it('accepts a leap day', () => {
    expect(parseLocalDate('2024-02-29')).not.toBeNull();
  });

  it('rejects malformed and non-existent dates', () => {
    expect(parseLocalDate('')).toBeNull();
    expect(parseLocalDate('2026-1-1')).toBeNull();
    expect(parseLocalDate('22.12.2026')).toBeNull();
    expect(parseLocalDate('2026-13-01')).toBeNull();
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('2026-02-29')).toBeNull();
    expect(parseLocalDate('2026-12-32')).toBeNull();
  });
});

describe('combineLocalDateTime', () => {
  it('combines a date key and time into a local Date', () => {
    const date = combineLocalDateTime('2026-12-22', '14:35');

    expect(date).not.toBeNull();
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(22);
    expect(date?.getHours()).toBe(14);
    expect(date?.getMinutes()).toBe(35);
    expect(date?.getSeconds()).toBe(0);
    expect(date?.getMilliseconds()).toBe(0);
    expect(date?.getTime()).toBe(new Date(2026, 11, 22, 14, 35, 0, 0).getTime());
  });

  it('rejects invalid date keys and times', () => {
    expect(combineLocalDateTime('2026-02-30', '14:35')).toBeNull();
    expect(combineLocalDateTime('2026-12-22', '')).toBeNull();
    expect(combineLocalDateTime('2026-12-22', '9:05')).toBeNull();
    expect(combineLocalDateTime('2026-12-22', '24:00')).toBeNull();
    expect(combineLocalDateTime('2026-12-22', '14:60')).toBeNull();
    expect(combineLocalDateTime('2026-12-22', '14:35:00')).toBeNull();
  });
});

describe('isFutureDate', () => {
  const now = new Date(2026, 11, 22, 23, 59, 0, 0);

  it('compares local calendar days', () => {
    expect(isFutureDate('2026-12-23', now)).toBe(true);
    expect(isFutureDate('2026-12-22', now)).toBe(false);
    expect(isFutureDate('2026-12-21', now)).toBe(false);
  });

  it('handles year boundaries and invalid keys', () => {
    expect(isFutureDate('2026-12-31', now)).toBe(true);
    expect(isFutureDate('2027-01-01', now)).toBe(true);
    expect(isFutureDate('not-a-date', now)).toBe(false);
  });
});

describe('isFutureDateTime', () => {
  const now = new Date(2026, 11, 22, 12, 0, 0, 0);

  it('compares timestamps', () => {
    expect(isFutureDateTime(new Date(now.getTime() + 1), now)).toBe(true);
    expect(isFutureDateTime(new Date(now.getTime()), now)).toBe(false);
    expect(isFutureDateTime(new Date(now.getTime() - 1), now)).toBe(false);
  });
});

describe('validateEventTime', () => {
  const now = new Date(2026, 11, 22, 12, 0, 0, 0);

  it('rejects invalid dates', () => {
    expect(validateEventTime('', now)).toBe('Укажите дату и время');
    expect(validateEventTime('not-a-date', now)).toBe('Укажите дату и время');
  });

  it('rejects future timestamps', () => {
    expect(validateEventTime(new Date(now.getTime() + 60_000).toISOString(), now)).toBe(
      'Время не может быть в будущем',
    );
  });

  it('accepts the current and past timestamps', () => {
    expect(validateEventTime(now.toISOString(), now)).toBeNull();
    expect(validateEventTime(new Date(now.getTime() - 60_000).toISOString(), now)).toBeNull();
  });
});

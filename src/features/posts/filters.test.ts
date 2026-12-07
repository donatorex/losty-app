import { describe, expect, it } from '@jest/globals';

import {
  DEFAULT_FILTERS,
  countActiveFilterGroups,
  filterPosts,
  formatColorSummary,
  formatResultsCount,
  pluralizePosts,
  resetSecondaryFilters,
  toggleColor,
} from './filters';
import type { PostFilters } from './filters';
import { SAMPLE_POSTS } from './sample-posts';

const withFilters = (patch: Partial<PostFilters>): PostFilters => ({
  ...DEFAULT_FILTERS,
  ...patch,
});
const ids = (filters: PostFilters) => filterPosts(SAMPLE_POSTS, filters).map((post) => post.id);

describe('filterPosts', () => {
  it('returns every post by default', () => {
    expect(ids(DEFAULT_FILTERS)).toHaveLength(SAMPLE_POSTS.length);
  });

  it('filters by listing kind', () => {
    expect(ids(withFilters({ kind: 'lost' }))).toEqual(['p1', 'p3', 'p5', 'p7', 'p9', 'p11']);
    expect(ids(withFilters({ kind: 'found' }))).toEqual(['p2', 'p4', 'p6', 'p8', 'p10', 'p12']);
  });

  it('filters by species', () => {
    expect(ids(withFilters({ species: 'cat' }))).toEqual(['p1', 'p4', 'p5', 'p8', 'p9', 'p12']);
    expect(ids(withFilters({ species: 'dog' }))).toEqual(['p2', 'p3', 'p6', 'p7', 'p10', 'p11']);
  });

  it('filters by breed id', () => {
    expect(ids(withFilters({ breedId: 2 }))).toEqual(['p1', 'p12']);
    expect(ids(withFilters({ breedId: 999 }))).toEqual([]);
  });

  it('treats colours as "any of"', () => {
    expect(ids(withFilters({ colorIds: [5] }))).toEqual(['p1', 'p6', 'p9', 'p12']);
    expect(ids(withFilters({ colorIds: [1, 8] }))).toEqual(['p3', 'p10', 'p11']);
  });

  it('filters by sex and keeps null sex only for "any"', () => {
    expect(ids(withFilters({ sex: 'female' }))).toEqual(['p1', 'p4', 'p6', 'p7', 'p9', 'p12']);
    expect(ids(withFilters({ sex: 'male' }))).toEqual(['p3', 'p5', 'p11']);
  });

  it('combines groups', () => {
    expect(ids(withFilters({ kind: 'found', species: 'cat', colorIds: [5] }))).toEqual(['p12']);
  });
});

describe('countActiveFilterGroups', () => {
  it('ignores the listing kind', () => {
    expect(countActiveFilterGroups(withFilters({ kind: 'lost' }))).toBe(0);
  });

  it('counts each active secondary group', () => {
    const filters = withFilters({
      kind: 'lost',
      species: 'cat',
      breedId: 2,
      colorIds: [5, 6],
      sex: 'female',
    });

    expect(countActiveFilterGroups(filters)).toBe(4);
  });
});

describe('resetSecondaryFilters', () => {
  it('clears every secondary group but keeps the kind', () => {
    const filters = withFilters({
      kind: 'found',
      species: 'dog',
      breedId: 13,
      colorIds: [7],
      sex: 'male',
    });

    expect(resetSecondaryFilters(filters)).toEqual({ ...DEFAULT_FILTERS, kind: 'found' });
  });
});

describe('toggleColor', () => {
  it('adds and removes ids without mutating the input', () => {
    const initial = [4];

    expect(toggleColor(initial, 7)).toEqual([4, 7]);
    expect(toggleColor(initial, 4)).toEqual([]);
    expect(initial).toEqual([4]);
  });
});

describe('formatColorSummary', () => {
  it('uses the first colour by canonical sort plus +N regardless of tap order', () => {
    expect(formatColorSummary([7, 5, 6])).toBe('Рыжий +2');
    expect(formatColorSummary([5, 6])).toBe('Рыжий +1');
  });

  it('returns a single name with no suffix', () => {
    expect(formatColorSummary([5])).toBe('Рыжий');
  });

  it('returns an empty string for no or unknown colours', () => {
    expect(formatColorSummary([])).toBe('');
    expect(formatColorSummary([999])).toBe('');
  });
});

describe('pluralizePosts', () => {
  it.each([
    [0, '0 объявлений'],
    [1, '1 объявление'],
    [2, '2 объявления'],
    [4, '4 объявления'],
    [5, '5 объявлений'],
    [11, '11 объявлений'],
    [12, '12 объявлений'],
    [14, '14 объявлений'],
    [21, '21 объявление'],
    [22, '22 объявления'],
    [25, '25 объявлений'],
    [101, '101 объявление'],
    [111, '111 объявлений'],
    [1284, '1284 объявления'],
  ])('%i → %s', (count, expected) => {
    expect(pluralizePosts(count)).toBe(expected);
  });

  it('guards invalid and negative counts', () => {
    expect(pluralizePosts(Number.NaN)).toBe('0 объявлений');
    expect(pluralizePosts(-3)).toBe('0 объявлений');
  });
});

describe('formatResultsCount', () => {
  it('builds the CTA label', () => {
    expect(formatResultsCount(1)).toBe('Показать 1 объявление');
    expect(formatResultsCount(0)).toBe('Показать 0 объявлений');
    expect(formatResultsCount(256)).toBe('Показать 256 объявлений');
  });
});

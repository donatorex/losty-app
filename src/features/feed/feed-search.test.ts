import { describe, expect, it } from '@jest/globals';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { filterByQuery, getSearchText, normalizeQuery } from './feed-search';

const ids = (query: string) => filterByQuery(SAMPLE_POSTS, query).map((post) => post.id);

describe('normalizeQuery', () => {
  it('lowercases, trims and replaces ё with е', () => {
    expect(normalizeQuery('  КОРГИ ')).toBe('корги');
    expect(normalizeQuery('Пёс')).toBe('пес');
  });
});

describe('getSearchText', () => {
  it('includes pet name, breed, title and colour names', () => {
    const text = getSearchText(SAMPLE_POSTS[0]);

    expect(text).toContain('барсик');
    expect(text).toContain('британская короткошерстная');
    expect(text).toContain('пропала кошка');
    expect(text).toContain('рыжий');
    expect(text).toContain('бежевый');
  });
});

describe('filterByQuery', () => {
  it('returns every post for an empty query', () => {
    expect(ids('')).toEqual(SAMPLE_POSTS.map((post) => post.id));
    expect(ids('   ')).toEqual(SAMPLE_POSTS.map((post) => post.id));
  });

  it('finds a post by pet name regardless of case', () => {
    expect(ids('барсик')).toEqual(['p1']);
    expect(ids('БАРСИК')).toEqual(['p1']);
  });

  it('finds posts by breed', () => {
    expect(ids('корги')).toEqual(['p6']);
  });

  it('finds posts by colour', () => {
    expect(ids('рыжий')).toEqual(['p1', 'p6', 'p9', 'p12']);
  });

  it('finds posts by title', () => {
    expect(ids('пропала')).toEqual(['p1', 'p7', 'p9']);
  });

  it('returns no results for an unknown query', () => {
    expect(ids('зелёный слон')).toEqual([]);
  });
});

import { describe, expect, it } from '@jest/globals';

import {
  ANIMAL_COLORS,
  BREEDS,
  getAlphabeticalBreedSections,
  getBreedById,
  getBreedsBySpecies,
  getColorById,
  getPopularBreeds,
  normalizeBreedQuery,
  searchBreeds,
} from './reference';
import { SAMPLE_POSTS } from './sample-posts';

describe('reference data', () => {
  it('mirrors migration 0001 counts', () => {
    expect(BREEDS).toHaveLength(23);
    expect(getBreedsBySpecies('cat')).toHaveLength(11);
    expect(getBreedsBySpecies('dog')).toHaveLength(12);
    expect(ANIMAL_COLORS).toHaveLength(8);
  });

  it('keeps every sample post consistent with the reference tables', () => {
    for (const post of SAMPLE_POSTS) {
      if (post.breedId !== null) {
        const breed = getBreedById(post.breedId);
        expect(breed).toBeDefined();
        expect(breed?.species).toBe(post.species);
        expect(breed?.name).toBe(post.breed);
      }

      for (const colorId of post.colorIds) {
        expect(getColorById(colorId)).toBeDefined();
      }
    }
  });

  it('returns popular breeds by canonical sort', () => {
    expect(getPopularBreeds('cat').map((breed) => breed.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(getPopularBreeds('dog').map((breed) => breed.id)).toEqual([12, 13, 14, 15, 16, 17]);
    expect(getPopularBreeds('cat', 3)).toHaveLength(3);
  });

  it('groups all breeds alphabetically with letter headers', () => {
    const sections = getAlphabeticalBreedSections('cat');

    expect(sections.map((section) => section.title)).toEqual([
      'А',
      'Б',
      'Д',
      'М',
      'П',
      'Р',
      'С',
      'Ш',
    ]);
    expect(
      sections.find((section) => section.title === 'Б')?.data.map((breed) => breed.name),
    ).toEqual(['Бенгальская', 'Беспородная', 'Британская короткошёрстная']);
  });

  it('normalizes case and ё in search queries', () => {
    expect(normalizeBreedQuery('  ЁЖИК ')).toBe('ежик');
    expect(searchBreeds('cat', 'БРИТ').map((breed) => breed.name)).toEqual([
      'Британская короткошёрстная',
    ]);
    expect(searchBreeds('cat', 'короткошерстная').map((breed) => breed.id)).toEqual([2]);
    expect(searchBreeds('cat', 'такой-породы-нет')).toEqual([]);
  });
});

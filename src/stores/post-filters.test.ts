import { beforeEach, describe, expect, it } from '@jest/globals';

import { DEFAULT_FILTERS } from '@/features/posts/filters';
import { usePostFiltersStore } from './post-filters';

const state = () => usePostFiltersStore.getState();

describe('usePostFiltersStore', () => {
  beforeEach(() => {
    usePostFiltersStore.setState({ filters: DEFAULT_FILTERS });
  });

  it('starts from the default filters', () => {
    expect(state().filters).toEqual(DEFAULT_FILTERS);
  });

  it('changes the kind without touching secondary filters', () => {
    state().patch({ species: 'cat', colorIds: [4] });
    state().setKind('lost');

    expect(state().filters).toEqual({
      kind: 'lost',
      species: 'cat',
      breedId: null,
      colorIds: [4],
      sex: 'all',
    });
  });

  it('merges partial updates', () => {
    state().patch({ species: 'dog', sex: 'female' });

    expect(state().filters.species).toBe('dog');
    expect(state().filters.sex).toBe('female');
    expect(state().filters.kind).toBe('all');
  });

  it('clears each group independently', () => {
    state().patch({ species: 'cat', breedId: 2, colorIds: [4, 7], sex: 'male' });

    state().clearGroup('species');
    expect(state().filters.species).toBe('all');
    expect(state().filters.breedId).toBeNull();

    state().clearGroup('breed');
    expect(state().filters.breedId).toBeNull();

    state().clearGroup('colors');
    expect(state().filters.colorIds).toEqual([]);

    state().clearGroup('sex');
    expect(state().filters.sex).toBe('all');
  });

  it('resets secondary filters but keeps the kind', () => {
    state().patch({ kind: 'found', species: 'cat', breedId: 2, colorIds: [4], sex: 'male' });
    state().resetSecondary();

    expect(state().filters).toEqual({ ...DEFAULT_FILTERS, kind: 'found' });
  });

  it('toggles a colour on and off', () => {
    state().toggleColor(4);
    expect(state().filters.colorIds).toEqual([4]);

    state().toggleColor(4);
    expect(state().filters.colorIds).toEqual([]);
  });
});

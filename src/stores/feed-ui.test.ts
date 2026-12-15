import { beforeEach, describe, expect, it } from '@jest/globals';

import { useFeedUiStore } from './feed-ui';

const state = () => useFeedUiStore.getState();

describe('useFeedUiStore', () => {
  beforeEach(() => {
    useFeedUiStore.setState({ query: '', sort: 'new', view: 'list' });
  });

  it('starts empty, sorted by newest and in list view', () => {
    expect(state().query).toBe('');
    expect(state().sort).toBe('new');
    expect(state().view).toBe('list');
  });

  it('stores the query independently', () => {
    state().setQuery('корги');

    expect(state().query).toBe('корги');
    expect(state().sort).toBe('new');
  });

  it('changes the sort mode without touching the query', () => {
    state().setQuery('рыжий');
    state().setSort('distance');

    expect(state().query).toBe('рыжий');
    expect(state().sort).toBe('distance');
    expect(state().view).toBe('list');
  });

  it('switches the view without touching query or sort', () => {
    state().setQuery('корги');
    state().setSort('distance');
    state().setView('grid');

    expect(state().view).toBe('grid');
    expect(state().query).toBe('корги');
    expect(state().sort).toBe('distance');
  });
});

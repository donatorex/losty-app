import { beforeEach, describe, expect, it } from '@jest/globals';

import { useFeedUiStore } from './feed-ui';

const state = () => useFeedUiStore.getState();

describe('useFeedUiStore', () => {
  beforeEach(() => {
    useFeedUiStore.setState({ query: '', sort: 'new', view: 'grid' });
  });

  it('starts empty, sorted by newest and in grid view', () => {
    expect(useFeedUiStore.getInitialState().query).toBe('');
    expect(useFeedUiStore.getInitialState().sort).toBe('new');
    expect(useFeedUiStore.getInitialState().view).toBe('grid');
    expect(state().view).toBe('grid');
  });

  it('stores the query independently', () => {
    state().setQuery('корги');

    expect(state().query).toBe('корги');
    expect(state().sort).toBe('new');
    expect(state().view).toBe('grid');
  });

  it('changes the sort mode without touching the query', () => {
    state().setQuery('рыжий');
    state().setSort('distance');

    expect(state().query).toBe('рыжий');
    expect(state().sort).toBe('distance');
    expect(state().view).toBe('grid');
  });

  it('switches the view without touching query or sort', () => {
    state().setQuery('корги');
    state().setSort('distance');
    state().setView('list');

    expect(state().view).toBe('list');
    expect(state().query).toBe('корги');
    expect(state().sort).toBe('distance');

    state().setQuery('рыжий');
    state().setSort('new');

    expect(state().view).toBe('list');
    expect(state().query).toBe('рыжий');
    expect(state().sort).toBe('new');
  });
});

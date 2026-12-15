import { create } from 'zustand';

import type { FeedSort } from '@/features/feed/feed-sort';

export type FeedView = 'list' | 'grid';

type FeedUiState = {
  query: string;
  sort: FeedSort;
  view: FeedView;
  setQuery: (query: string) => void;
  setSort: (sort: FeedSort) => void;
  setView: (view: FeedView) => void;
};

export const useFeedUiStore = create<FeedUiState>((set) => ({
  query: '',
  sort: 'new',
  view: 'list',
  setQuery: (query) => set({ query }),
  setSort: (sort) => set({ sort }),
  setView: (view) => set({ view }),
}));

import { create } from 'zustand';

import {
  DEFAULT_FILTERS,
  resetSecondaryFilters,
  toggleColor as toggleColorId,
} from '@/features/posts/filters';
import type { FilterGroup, PostFilters, PostKindFilter } from '@/features/posts/filters';

type PostFiltersState = {
  filters: PostFilters;
  setKind: (kind: PostKindFilter) => void;
  patch: (patch: Partial<PostFilters>) => void;
  clearGroup: (group: FilterGroup) => void;
  resetSecondary: () => void;
  toggleColor: (id: number) => void;
};

export const usePostFiltersStore = create<PostFiltersState>((set) => ({
  filters: DEFAULT_FILTERS,
  setKind: (kind) => set((state) => ({ filters: { ...state.filters, kind } })),
  patch: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),
  clearGroup: (group) =>
    set((state) => {
      switch (group) {
        case 'species':
          return { filters: { ...state.filters, species: 'all', breedId: null } };
        case 'breed':
          return { filters: { ...state.filters, breedId: null } };
        case 'colors':
          return { filters: { ...state.filters, colorIds: [] } };
        case 'sex':
          return { filters: { ...state.filters, sex: 'all' } };
      }
    }),
  resetSecondary: () => set((state) => ({ filters: resetSecondaryFilters(state.filters) })),
  toggleColor: (id) =>
    set((state) => ({
      filters: { ...state.filters, colorIds: toggleColorId(state.filters.colorIds, id) },
    })),
}));

import { create } from 'zustand';

import { useMapUiStore } from '@/stores/map-ui';

export type CreateMenuAnchor = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type CreateMenuState = {
  open: boolean;
  anchor: CreateMenuAnchor | null;
  setAnchor: (anchor: CreateMenuAnchor) => void;
  openMenu: (anchor: CreateMenuAnchor) => void;
  closeMenu: () => void;
  reset: () => void;
};

function isSameAnchor(a: CreateMenuAnchor | null, b: CreateMenuAnchor): boolean {
  return a !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export const useCreateMenuStore = create<CreateMenuState>((set) => ({
  open: false,
  anchor: null,
  setAnchor: (anchor) => set((state) => (isSameAnchor(state.anchor, anchor) ? state : { anchor })),
  openMenu: (anchor) => {
    useMapUiStore.getState().clear();
    set({ open: true, anchor });
  },
  closeMenu: () => set({ open: false }),
  reset: () => set({ open: false, anchor: null }),
}));

import { create } from 'zustand';

type MapUiState = {
  selectedId: string | null;
  exitingId: string | null;
  focusPostId: string | null;
  select: (id: string) => void;
  clear: () => void;
  finishExit: (id: string) => void;
  requestFocus: (id: string) => void;
  consumeFocus: () => void;
};

export const useMapUiStore = create<MapUiState>((set) => ({
  selectedId: null,
  exitingId: null,
  focusPostId: null,
  select: (id) => set({ selectedId: id, exitingId: null }),
  clear: () =>
    set((state) => ({
      selectedId: null,
      exitingId: state.selectedId ?? state.exitingId,
    })),
  finishExit: (id) => set((state) => (state.exitingId === id ? { exitingId: null } : state)),
  requestFocus: (id) => set({ focusPostId: id }),
  consumeFocus: () => set({ focusPostId: null }),
}));

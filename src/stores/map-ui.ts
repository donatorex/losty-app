import { create } from 'zustand';

type MapUiState = {
  selectedId: string | null;
  exitingId: string | null;
  select: (id: string) => void;
  clear: () => void;
  finishExit: (id: string) => void;
};

export const useMapUiStore = create<MapUiState>((set) => ({
  selectedId: null,
  exitingId: null,
  select: (id) => set({ selectedId: id, exitingId: null }),
  clear: () =>
    set((state) => ({
      selectedId: null,
      exitingId: state.selectedId ?? state.exitingId,
    })),
  finishExit: (id) => set((state) => (state.exitingId === id ? { exitingId: null } : state)),
}));

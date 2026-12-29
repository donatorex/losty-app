import { create } from 'zustand';

import { DEFAULT_MAP_ORIENTATION } from '@/features/map/compass';
import type { MapOrientation } from '@/features/map/compass';
import { loadMapOrientation, saveMapOrientation } from '@/features/settings/settings-storage';

type MapSettingsState = {
  orientation: MapOrientation;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setOrientation: (orientation: MapOrientation) => void;
  setMountainsUp: (value: boolean) => void;
  reset: () => void;
};

export const useMapSettingsStore = create<MapSettingsState>((set, get) => ({
  orientation: DEFAULT_MAP_ORIENTATION,
  hydrated: false,
  hydrate: async () => {
    let orientation: MapOrientation = DEFAULT_MAP_ORIENTATION;
    try {
      orientation = loadMapOrientation();
    } catch {
      orientation = DEFAULT_MAP_ORIENTATION;
    }
    set({ orientation, hydrated: true });
  },
  setOrientation: (orientation) => {
    if (get().orientation === orientation) return;
    set({ orientation });
    try {
      saveMapOrientation(orientation);
    } catch {
      // Keep the in-memory choice for this session; persistence is best-effort.
    }
  },
  setMountainsUp: (value) => {
    get().setOrientation(value ? 'mountains' : 'north');
  },
  reset: () => set({ orientation: DEFAULT_MAP_ORIENTATION, hydrated: false }),
}));

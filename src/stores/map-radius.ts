import { create } from 'zustand';

import { RADIUS_DEFAULT_M } from '@/features/map/config';
import { clampRadius, defaultRadiusForSpecies } from '@/features/map/radius';
import type { RadiusAnchor } from '@/features/map/radius';
import type { Species } from '@/features/posts/reference';

type MapRadiusState = {
  active: boolean;
  anchor: RadiusAnchor | null;
  radiusM: number;
  openFromMap: (point: { lng: number; lat: number }) => void;
  openFromPost: (post: { lng: number; lat: number; postId: string; species: Species }) => void;
  setRadius: (radiusM: number) => void;
  close: () => void;
};

export const useMapRadiusStore = create<MapRadiusState>((set) => ({
  active: false,
  anchor: null,
  radiusM: RADIUS_DEFAULT_M,
  openFromMap: ({ lng, lat }) =>
    set({
      active: true,
      anchor: { lng, lat, source: 'map', postId: null },
      radiusM: RADIUS_DEFAULT_M,
    }),
  openFromPost: ({ lng, lat, postId, species }) =>
    set({
      active: true,
      anchor: { lng, lat, source: 'post', postId },
      radiusM: defaultRadiusForSpecies(species),
    }),
  setRadius: (radiusM) => set({ radiusM: clampRadius(radiusM) }),
  close: () =>
    set({
      active: false,
      anchor: null,
      radiusM: RADIUS_DEFAULT_M,
    }),
}));

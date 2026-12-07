import { beforeEach, describe, expect, it } from '@jest/globals';

import { RADIUS_DEFAULT_M } from '@/features/map/config';

import { useMapRadiusStore } from './map-radius';

const state = () => useMapRadiusStore.getState();

describe('useMapRadiusStore', () => {
  beforeEach(() => {
    useMapRadiusStore.setState({
      active: false,
      anchor: null,
      radiusM: RADIUS_DEFAULT_M,
    });
  });

  it('opens from a map point with the default radius', () => {
    state().openFromMap({ lng: 76.9, lat: 43.2 });

    expect(state().active).toBe(true);
    expect(state().anchor).toEqual({
      lng: 76.9,
      lat: 43.2,
      source: 'map',
      postId: null,
    });
    expect(state().radiusM).toBe(RADIUS_DEFAULT_M);
  });

  it('uses the species default when opening from a post', () => {
    state().openFromPost({ lng: 76.9, lat: 43.2, postId: 'p1', species: 'cat' });

    expect(state().anchor).toEqual({
      lng: 76.9,
      lat: 43.2,
      source: 'post',
      postId: 'p1',
    });
    expect(state().radiusM).toBe(150);
  });

  it('uses 500 m for dogs', () => {
    state().openFromPost({ lng: 76.9, lat: 43.2, postId: 'p2', species: 'dog' });

    expect(state().radiusM).toBe(500);
  });

  it('clamps radius changes to the slider range', () => {
    state().openFromMap({ lng: 76.9, lat: 43.2 });
    state().setRadius(1);
    expect(state().radiusM).toBe(50);

    state().setRadius(100_000);
    expect(state().radiusM).toBe(2500);
  });

  it('closes and resets the default radius', () => {
    state().openFromPost({ lng: 76.9, lat: 43.2, postId: 'p1', species: 'cat' });
    state().setRadius(3000);
    state().close();

    expect(state().active).toBe(false);
    expect(state().anchor).toBeNull();
    expect(state().radiusM).toBe(RADIUS_DEFAULT_M);
  });
});

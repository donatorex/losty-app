import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';

import * as settingsStorage from '@/features/settings/settings-storage';
import { useMapSettingsStore } from './map-settings';

function resetSettingsFiles() {
  const root = new Directory(Paths.document, 'losty');
  if (root.exists) root.delete();
}

describe('useMapSettingsStore', () => {
  beforeEach(() => {
    resetSettingsFiles();
    useMapSettingsStore.getState().reset();
  });

  it('defaults to north before hydration', () => {
    expect(useMapSettingsStore.getState().orientation).toBe('north');
    expect(useMapSettingsStore.getState().hydrated).toBe(false);
  });

  it('hydrates north when the settings file is missing', async () => {
    await useMapSettingsStore.getState().hydrate();

    expect(useMapSettingsStore.getState().orientation).toBe('north');
    expect(useMapSettingsStore.getState().hydrated).toBe(true);
  });

  it('persists mountains-up and restores it after a restart', async () => {
    useMapSettingsStore.getState().setMountainsUp(true);

    expect(useMapSettingsStore.getState().orientation).toBe('mountains');
    const file = new File(Paths.document, 'losty', 'settings.json');
    expect(file.exists).toBe(true);

    useMapSettingsStore.getState().reset();
    expect(useMapSettingsStore.getState().orientation).toBe('north');

    await useMapSettingsStore.getState().hydrate();
    expect(useMapSettingsStore.getState().orientation).toBe('mountains');
  });

  it('turns mountains-up off again and persists north', async () => {
    useMapSettingsStore.getState().setMountainsUp(true);
    useMapSettingsStore.getState().setMountainsUp(false);

    expect(useMapSettingsStore.getState().orientation).toBe('north');

    useMapSettingsStore.getState().reset();
    await useMapSettingsStore.getState().hydrate();
    expect(useMapSettingsStore.getState().orientation).toBe('north');
  });

  it('falls back to north when the settings file is corrupted', async () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const file = new File(root, 'settings.json');
    file.create({ overwrite: true });
    file.writeSync('broken');

    await useMapSettingsStore.getState().hydrate();

    expect(useMapSettingsStore.getState().orientation).toBe('north');
    expect(useMapSettingsStore.getState().hydrated).toBe(true);
  });

  it('keeps the in-memory choice when persisting fails', async () => {
    const spy = jest.spyOn(settingsStorage, 'saveMapOrientation').mockImplementation(() => {
      throw new Error('disk full');
    });

    try {
      expect(() => useMapSettingsStore.getState().setMountainsUp(true)).not.toThrow();
      expect(useMapSettingsStore.getState().orientation).toBe('mountains');
    } finally {
      spy.mockRestore();
    }

    useMapSettingsStore.getState().reset();
    await useMapSettingsStore.getState().hydrate();
    expect(useMapSettingsStore.getState().orientation).toBe('north');
  });

  it('does not rewrite settings when orientation does not change', () => {
    const spy = jest.spyOn(settingsStorage, 'saveMapOrientation');

    try {
      useMapSettingsStore.getState().setOrientation('north');
      expect(spy).not.toHaveBeenCalled();

      useMapSettingsStore.getState().setOrientation('mountains');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('mountains');
    } finally {
      spy.mockRestore();
    }
  });
});

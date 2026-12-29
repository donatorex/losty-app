import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';

import { DEFAULT_MAP_ORIENTATION } from '@/features/map/compass';

import {
  loadMapOrientation,
  parseMapSettings,
  saveMapOrientation,
  serializeMapSettings,
} from './settings-storage';

function resetSettingsFiles() {
  const root = new Directory(Paths.document, 'losty');
  if (root.exists) root.delete();
}

function writeRawSettings(content: string) {
  const root = new Directory(Paths.document, 'losty');
  root.create({ intermediates: true, idempotent: true });
  const file = new File(root, 'settings.json');
  file.create({ overwrite: true });
  file.writeSync(content);
  return { root, file };
}

describe('settings storage', () => {
  beforeEach(() => {
    resetSettingsFiles();
  });

  it('serializes and parses a valid settings file', () => {
    const raw = serializeMapSettings('mountains');

    expect(parseMapSettings(raw)).toBe('mountains');
    expect(parseMapSettings(serializeMapSettings('north'))).toBe('north');
  });

  it('rejects malformed or unknown settings payloads', () => {
    expect(parseMapSettings('broken json')).toBeNull();
    expect(parseMapSettings('null')).toBeNull();
    expect(parseMapSettings('[]')).toBeNull();
    expect(parseMapSettings('{"version":1,"orientation":"south"}')).toBeNull();
    expect(parseMapSettings('{"version":2,"orientation":"mountains"}')).toBeNull();
    expect(parseMapSettings('{"version":1}')).toBeNull();
  });

  it('falls back to north when the file does not exist', () => {
    expect(loadMapOrientation()).toBe(DEFAULT_MAP_ORIENTATION);
    expect(loadMapOrientation()).toBe('north');
  });

  it('falls back to north for a corrupted file without throwing', () => {
    writeRawSettings('not json');

    expect(loadMapOrientation()).toBe('north');
  });

  it('saves and loads the orientation atomically', () => {
    saveMapOrientation('mountains');

    expect(loadMapOrientation()).toBe('mountains');
    expect(new File(Paths.document, 'losty', 'settings.json.tmp').exists).toBe(false);
  });

  it('recovers a valid temporary settings file when settings.json is missing', () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const temp = new File(root, 'settings.json.tmp');
    temp.create({ overwrite: true });
    temp.writeSync(serializeMapSettings('mountains'));

    expect(loadMapOrientation()).toBe('mountains');
    expect(new File(root, 'settings.json').exists).toBe(true);
  });

  it('discards a corrupted temporary settings file when settings.json is missing', () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const temp = new File(root, 'settings.json.tmp');
    temp.create({ overwrite: true });
    temp.writeSync('broken temp');

    expect(loadMapOrientation()).toBe('north');
    expect(temp.exists).toBe(false);
  });

  it('cleans up the temporary file and rethrows when the atomic move fails', () => {
    const spy = jest.spyOn(File.prototype, 'moveSync').mockImplementation(() => {
      throw new Error('move failed');
    });

    try {
      expect(() => saveMapOrientation('mountains')).toThrow('move failed');
      expect(new File(Paths.document, 'losty', 'settings.json.tmp').exists).toBe(false);
      expect(loadMapOrientation()).toBe('north');
    } finally {
      spy.mockRestore();
    }
  });
});

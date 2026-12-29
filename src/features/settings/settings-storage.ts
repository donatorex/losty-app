import { Directory, File, Paths } from 'expo-file-system';

import { DEFAULT_MAP_ORIENTATION, isMapOrientation } from '@/features/map/compass';
import type { MapOrientation } from '@/features/map/compass';

const ROOT_DIR_NAME = 'losty';
const SETTINGS_FILE_NAME = 'settings.json';
const TEMP_SETTINGS_FILE_NAME = 'settings.json.tmp';
const SETTINGS_VERSION = 1;

type MapSettingsFile = {
  version: typeof SETTINGS_VERSION;
  orientation: MapOrientation;
};

function getRootDirectory(): Directory {
  return new Directory(Paths.document, ROOT_DIR_NAME);
}

function getSettingsFile(): File {
  return new File(getRootDirectory(), SETTINGS_FILE_NAME);
}

function getTempSettingsFile(): File {
  return new File(getRootDirectory(), TEMP_SETTINGS_FILE_NAME);
}

export function serializeMapSettings(orientation: MapOrientation): string {
  const payload: MapSettingsFile = { version: SETTINGS_VERSION, orientation };
  return JSON.stringify(payload, null, 2);
}

export function parseMapSettings(raw: string): MapOrientation | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;
  if (record.version !== SETTINGS_VERSION || !isMapOrientation(record.orientation)) {
    return null;
  }
  return record.orientation;
}

export function loadMapOrientation(): MapOrientation {
  try {
    const index = getSettingsFile();
    if (!index.exists) {
      const temp = getTempSettingsFile();
      if (!temp.exists) return DEFAULT_MAP_ORIENTATION;

      const parsedTemp = parseMapSettings(temp.textSync());
      if (parsedTemp === null) {
        try {
          temp.delete();
        } catch {
          // Ignore cleanup errors for a broken temp settings file.
        }
        return DEFAULT_MAP_ORIENTATION;
      }
      try {
        temp.moveSync(index, { overwrite: true });
      } catch {
        // The valid temp file can be recovered again on the next launch.
      }
      return parsedTemp;
    }

    return parseMapSettings(index.textSync()) ?? DEFAULT_MAP_ORIENTATION;
  } catch {
    return DEFAULT_MAP_ORIENTATION;
  }
}

export function saveMapOrientation(orientation: MapOrientation): void {
  getRootDirectory().create({ intermediates: true, idempotent: true });
  const temp = getTempSettingsFile();

  try {
    temp.create({ overwrite: true });
    temp.writeSync(serializeMapSettings(orientation));
    temp.moveSync(getSettingsFile(), { overwrite: true });
  } catch (error) {
    try {
      if (temp.exists) temp.delete();
    } catch {
      // Best-effort cleanup of the temporary settings file after a failed write.
    }
    throw error;
  }
}

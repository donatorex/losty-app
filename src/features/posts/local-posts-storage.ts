import { Directory, File, Paths } from 'expo-file-system';

import { parseLocalPostsFileResult, serializeLocalPostsFile } from './local-posts';
import type { LocalPostRecord } from './local-posts';

const ROOT_DIR_NAME = 'losty';
const POSTS_DIR_NAME = 'posts';
const INDEX_FILE_NAME = 'posts.json';
const TEMP_INDEX_FILE_NAME = 'posts.json.tmp';
const FALLBACK_PHOTO_EXTENSION = '.jpg';
const PHOTO_EXTENSION_PATTERN = /^\.[A-Za-z0-9]{1,8}$/;

function getRootDirectory(): Directory {
  return new Directory(Paths.document, ROOT_DIR_NAME);
}

function getPostsDirectory(): Directory {
  return new Directory(getRootDirectory(), POSTS_DIR_NAME);
}

function getIndexFile(): File {
  return new File(getRootDirectory(), INDEX_FILE_NAME);
}

function getTempIndexFile(): File {
  return new File(getRootDirectory(), TEMP_INDEX_FILE_NAME);
}

function ensurePostsDirectory(): void {
  getRootDirectory().create({ intermediates: true, idempotent: true });
  getPostsDirectory().create({ intermediates: true, idempotent: true });
}

export type LocalPostsLoadResult = {
  records: LocalPostRecord[];
  corrupted: boolean;
};

export function resolveLocalPostPhotoUri(postId: string, fileName: string): string {
  return new File(getPostsDirectory(), postId, fileName).uri;
}

function rewriteLoadedRecords(records: LocalPostRecord[]): void {
  try {
    saveLocalPostRecords(records);
  } catch {
    // Keep the truncated records in memory; the next load retries the rewrite.
  }
}

export function loadLocalPostRecordsWithStatus(): LocalPostsLoadResult {
  const index = getIndexFile();
  if (!index.exists) {
    const temp = getTempIndexFile();
    if (!temp.exists) return { records: [], corrupted: false };

    try {
      const result = parseLocalPostsFileResult(temp.textSync());
      if (result.corrupted) {
        try {
          temp.delete();
        } catch {
          // Ignore a broken temp index; it is not a committed state.
        }
        return { records: [], corrupted: false };
      }
      let moved = false;
      try {
        temp.moveSync(index, { overwrite: true });
        moved = true;
      } catch {
        // The valid temp file can be recovered again on the next launch.
      }
      if (moved && result.truncated) {
        rewriteLoadedRecords(result.records);
      }
      return { records: result.records, corrupted: false };
    } catch {
      try {
        if (temp.exists) temp.delete();
      } catch {
        // Ignore cleanup errors for a broken temp index.
      }
      return { records: [], corrupted: false };
    }
  }

  try {
    const result = parseLocalPostsFileResult(index.textSync());
    if (!result.corrupted && result.truncated) {
      rewriteLoadedRecords(result.records);
    }
    return { records: result.records, corrupted: result.corrupted };
  } catch {
    return { records: [], corrupted: true };
  }
}

export function loadLocalPostRecords(): LocalPostRecord[] {
  return loadLocalPostRecordsWithStatus().records;
}

export function saveLocalPostRecords(records: LocalPostRecord[]): void {
  getRootDirectory().create({ intermediates: true, idempotent: true });
  const root = getRootDirectory();
  const temp = new File(root, TEMP_INDEX_FILE_NAME);

  try {
    temp.create({ overwrite: true });
    temp.writeSync(serializeLocalPostsFile(records));
    temp.moveSync(getIndexFile(), { overwrite: true });
  } catch (error) {
    try {
      if (temp.exists) temp.delete();
    } catch {
      // Best-effort cleanup of the temporary index after a failed write.
    }
    throw error;
  }
}

export async function saveLocalPostPhotos(postId: string, sourceUris: string[]): Promise<string[]> {
  if (sourceUris.length === 0) return [];

  ensurePostsDirectory();
  const postDirectory = new Directory(getPostsDirectory(), postId);
  postDirectory.create({ intermediates: true, idempotent: true });

  const fileNames: string[] = [];
  for (const [index, uri] of sourceUris.entries()) {
    const source = new File(uri);
    const sourceExtension = source.extension;
    const extension = PHOTO_EXTENSION_PATTERN.test(sourceExtension)
      ? sourceExtension
      : FALLBACK_PHOTO_EXTENSION;
    const fileName = `photo-${index}${extension}`;
    const destination = new File(postDirectory, fileName);
    await source.copy(destination, { overwrite: true });
    fileNames.push(fileName);
  }

  return fileNames;
}

export function deleteLocalPostPhotos(postId: string): void {
  const postDirectory = new Directory(getPostsDirectory(), postId);
  if (postDirectory.exists) {
    postDirectory.delete();
  }
}

export function cleanupOrphanLocalPostPhotos(validPostIds: Set<string>): void {
  const postsDirectory = getPostsDirectory();
  if (!postsDirectory.exists) return;

  for (const entry of postsDirectory.list()) {
    if (entry instanceof Directory && !validPostIds.has(entry.name)) {
      entry.delete();
    }
  }
}

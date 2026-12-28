import { beforeEach, describe, expect, it } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';

import { makeTestRecord, resetLocalPostsFiles, seedMockPhoto } from '@/test/local-posts';
import { serializeLocalPostsFile } from './local-posts';
import {
  cleanupOrphanLocalPostPhotos,
  deleteLocalPostPhotos,
  loadLocalPostRecords,
  loadLocalPostRecordsWithStatus,
  resolveLocalPostPhotoUri,
  saveLocalPostPhotos,
  saveLocalPostRecords,
} from './local-posts-storage';

describe('local posts storage', () => {
  beforeEach(() => {
    resetLocalPostsFiles();
  });

  it('returns an empty list when no index exists', () => {
    expect(loadLocalPostRecords()).toEqual([]);
    expect(loadLocalPostRecordsWithStatus()).toEqual({ records: [], corrupted: false });
  });

  it('returns an empty list and marks a corrupted index file', () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const index = new File(root, 'posts.json');
    index.create({ overwrite: true });
    index.writeSync('broken json');

    expect(loadLocalPostRecords()).toEqual([]);
    expect(loadLocalPostRecordsWithStatus()).toEqual({ records: [], corrupted: true });
  });

  it('saves and loads records atomically', () => {
    const records = [makeTestRecord('local-1'), makeTestRecord('local-2')];

    saveLocalPostRecords(records);

    expect(loadLocalPostRecords()).toEqual(records);
    expect(new File(Paths.document, 'losty', 'posts.json.tmp').exists).toBe(false);
  });

  it('recovers a valid temporary index when posts.json is missing', () => {
    const records = [makeTestRecord('local-1')];
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const temp = new File(root, 'posts.json.tmp');
    temp.create({ overwrite: true });
    temp.writeSync(serializeLocalPostsFile(records));

    expect(loadLocalPostRecordsWithStatus()).toEqual({ records, corrupted: false });
    expect(loadLocalPostRecords()).toEqual(records);
    expect(new File(root, 'posts.json').exists).toBe(true);
  });

  it('discards a corrupted temporary index when posts.json is missing', () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const temp = new File(root, 'posts.json.tmp');
    temp.create({ overwrite: true });
    temp.writeSync('broken temp');

    expect(loadLocalPostRecordsWithStatus()).toEqual({ records: [], corrupted: false });
    expect(temp.exists).toBe(false);
  });

  it('copies photos into the document directory and resolves their URI', async () => {
    const first = seedMockPhoto('first.jpg');
    const second = seedMockPhoto('second.png');

    const files = await saveLocalPostPhotos('local-1', [first, second]);

    expect(files).toEqual(['photo-0.jpg', 'photo-1.png']);
    expect(new File(resolveLocalPostPhotoUri('local-1', 'photo-0.jpg')).exists).toBe(true);
    expect(new File(resolveLocalPostPhotoUri('local-1', 'photo-1.png')).exists).toBe(true);
  });

  it('rejects when a source photo is missing', async () => {
    await expect(
      saveLocalPostPhotos('local-1', ['file:///mock/cache/missing.jpg']),
    ).rejects.toThrow();
  });

  it('deletes post photos', async () => {
    const photo = seedMockPhoto();
    await saveLocalPostPhotos('local-1', [photo]);

    deleteLocalPostPhotos('local-1');

    expect(new Directory(Paths.document, 'losty', 'posts', 'local-1').exists).toBe(false);
  });

  it('cleans up orphan post photo directories', async () => {
    const photo = seedMockPhoto();
    await saveLocalPostPhotos('kept', [photo]);
    await saveLocalPostPhotos('orphan', [photo]);

    cleanupOrphanLocalPostPhotos(new Set(['kept']));

    expect(new Directory(Paths.document, 'losty', 'posts', 'kept').exists).toBe(true);
    expect(new Directory(Paths.document, 'losty', 'posts', 'orphan').exists).toBe(false);
  });
});

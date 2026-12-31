import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';

import { makeTestRecord, resetLocalPostsFiles, seedMockPhoto } from '@/test/local-posts';
import { parseLocalPostsFileResult, serializeLocalPostsFile } from './local-posts';
import type { LocalPostRecord } from './local-posts';
import {
  cleanupOrphanLocalPostPhotos,
  deleteLocalPostPhotos,
  loadLocalPostRecords,
  loadLocalPostRecordsWithStatus,
  resolveLocalPostPhotoUri,
  saveLocalPostPhotos,
  saveLocalPostRecords,
} from './local-posts-storage';

function makeLongRecord(): LocalPostRecord {
  return makeTestRecord('local-1', {
    petName: 'п'.repeat(30),
    marks: 'м'.repeat(110),
    description: 'о'.repeat(510),
    contacts: {
      phone: '+7 (777) 123-45-67',
      whatsapp: '77771234567',
      telegram: 't'.repeat(35),
    },
  });
}

function truncateRecord(record: LocalPostRecord): LocalPostRecord {
  return {
    ...record,
    petName: 'п'.repeat(27),
    marks: 'м'.repeat(100),
    description: 'о'.repeat(500),
    contacts: { ...record.contacts, telegram: 't'.repeat(32) },
  };
}

function seedIndexFile(raw: string): File {
  const root = new Directory(Paths.document, 'losty');
  root.create({ intermediates: true, idempotent: true });
  const index = new File(root, 'posts.json');
  index.create({ overwrite: true });
  index.writeSync(raw);
  return index;
}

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

  it('truncates legacy records, rewrites the index and keeps photos', () => {
    const record = makeLongRecord();
    const expected = truncateRecord(record);
    const index = seedIndexFile(serializeLocalPostsFile([record]));
    const postDirectory = new Directory(Paths.document, 'losty', 'posts', record.id);
    postDirectory.create({ intermediates: true, idempotent: true });
    const photo = new File(postDirectory, 'photo-0.jpg');
    photo.create({ overwrite: true });
    photo.writeSync('mock-photo');

    const result = loadLocalPostRecordsWithStatus();

    expect(result).toEqual({ records: [expected], corrupted: false });
    expect(parseLocalPostsFileResult(index.textSync())).toEqual({
      records: [expected],
      corrupted: false,
      truncated: false,
    });
    expect(photo.exists).toBe(true);
    expect(new File(Paths.document, 'losty', 'posts.json.tmp').exists).toBe(false);
  });

  it('is idempotent when loading an already truncated index', () => {
    const record = makeLongRecord();
    const index = seedIndexFile(serializeLocalPostsFile([record]));
    const first = loadLocalPostRecordsWithStatus();
    const persisted = index.textSync();
    const moveSpy = jest.spyOn(File.prototype, 'moveSync');

    try {
      const second = loadLocalPostRecordsWithStatus();

      expect(second).toEqual(first);
      expect(index.textSync()).toBe(persisted);
      expect(moveSpy).not.toHaveBeenCalled();
    } finally {
      moveSpy.mockRestore();
    }
  });

  it('keeps truncated records when rewriting fails and retries on the next load', () => {
    const record = makeLongRecord();
    const expected = truncateRecord(record);
    const index = seedIndexFile(serializeLocalPostsFile([record]));
    const postDirectory = new Directory(Paths.document, 'losty', 'posts', record.id);
    postDirectory.create({ intermediates: true, idempotent: true });
    const photo = new File(postDirectory, 'photo-0.jpg');
    photo.create({ overwrite: true });
    photo.writeSync('mock-photo');
    const temp = new File(Paths.document, 'losty', 'posts.json.tmp');
    const moveSpy = jest.spyOn(File.prototype, 'moveSync').mockImplementation(() => {
      throw new Error('disk full');
    });

    try {
      expect(loadLocalPostRecordsWithStatus()).toEqual({
        records: [expected],
        corrupted: false,
      });
      expect(index.textSync()).toContain('п'.repeat(30));
      expect(photo.exists).toBe(true);
      expect(temp.exists).toBe(false);
    } finally {
      moveSpy.mockRestore();
    }

    expect(loadLocalPostRecordsWithStatus()).toEqual({
      records: [expected],
      corrupted: false,
    });
    expect(parseLocalPostsFileResult(index.textSync())).toEqual({
      records: [expected],
      corrupted: false,
      truncated: false,
    });
  });

  it('truncates and rewrites a valid temporary index recovered on load', () => {
    const record = makeLongRecord();
    const expected = truncateRecord(record);
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const temp = new File(root, 'posts.json.tmp');
    temp.create({ overwrite: true });
    temp.writeSync(serializeLocalPostsFile([record]));

    const result = loadLocalPostRecordsWithStatus();

    expect(result).toEqual({ records: [expected], corrupted: false });
    expect(temp.exists).toBe(false);
    const index = new File(root, 'posts.json');
    expect(index.exists).toBe(true);
    expect(parseLocalPostsFileResult(index.textSync())).toEqual({
      records: [expected],
      corrupted: false,
      truncated: false,
    });
  });

  it('does not rewrite the index when a corrupted payload has truncatable records', () => {
    const record = makeLongRecord();
    const raw = JSON.stringify({
      version: 1,
      posts: [record, { ...record, id: 123 }],
    });
    const index = seedIndexFile(raw);

    const result = loadLocalPostRecordsWithStatus();

    expect(result.corrupted).toBe(true);
    expect(result.records[0]?.petName).toBe('п'.repeat(27));
    expect(index.textSync()).toBe(raw);
    expect(new File(Paths.document, 'losty', 'posts.json.tmp').exists).toBe(false);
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

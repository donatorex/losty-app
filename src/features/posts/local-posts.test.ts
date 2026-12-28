import { beforeEach, describe, expect, it } from '@jest/globals';

import {
  createLocalPostId,
  createLocalPostRecord,
  localPostRecordToDetail,
  parseLocalPostsFile,
  parseLocalPostsFileResult,
  serializeLocalPostsFile,
} from './local-posts';
import { resolveLocalPostPhotoUri } from './local-posts-storage';
import { makeTestDraft, makeTestRecord, resetLocalPostsFiles } from '@/test/local-posts';

describe('local posts domain', () => {
  beforeEach(() => {
    resetLocalPostsFiles();
  });

  it('generates a unique local id', () => {
    const first = createLocalPostId(1000);
    const second = createLocalPostId(1000);

    expect(first).toMatch(/^local-/);
    expect(first).not.toBe(second);
  });

  it('serializes and parses posts file', () => {
    const record = makeTestRecord();
    const parsed = parseLocalPostsFile(serializeLocalPostsFile([record]));

    expect(parsed).toEqual([record]);
  });

  it('returns an empty list for broken or foreign payloads', () => {
    expect(parseLocalPostsFile('not json')).toEqual([]);
    expect(parseLocalPostsFile('{"version":2,"posts":[]}')).toEqual([]);
    expect(parseLocalPostsFile('{"version":1,"posts":[{"id":"broken"}]}')).toEqual([]);
  });

  it('filters out only invalid records and flags the payload as corrupted', () => {
    const record = makeTestRecord();
    const payload = JSON.stringify({
      version: 1,
      posts: [record, { ...record, id: 123 }],
    });

    expect(parseLocalPostsFile(payload)).toEqual([record]);
    expect(parseLocalPostsFileResult(payload)).toEqual({
      records: [record],
      corrupted: true,
    });
  });

  it('builds a detail with author, resolved photos and contacts', () => {
    const record = createLocalPostRecord(makeTestDraft(), {
      id: 'local-1',
      createdAt: '2026-12-28T10:00:00.000Z',
      photoFiles: ['photo-0.jpg', 'photo-1.jpg'],
    });
    const detail = localPostRecordToDetail(record, resolveLocalPostPhotoUri);

    expect(detail).toMatchObject({
      id: 'local-1',
      kind: 'lost',
      petName: 'Бусинка',
      breed: 'Сфинкс',
      rewardKzt: 5000,
      description: 'Описание объявления',
      marks: 'Белое пятно на груди',
      photos: [
        { uri: expect.stringContaining('losty/posts/local-1/photo-0.jpg') },
        { uri: expect.stringContaining('losty/posts/local-1/photo-1.jpg') },
      ],
      author: { id: 'demo-me', name: 'Роман К.', initials: 'РК' },
      contacts: {
        phone: '+7 (777) 123-45-67',
        whatsapp: '77771234567',
        telegram: 'donatorex',
      },
    });
    expect(detail.photo).toEqual(detail.photos[0]);
  });
});

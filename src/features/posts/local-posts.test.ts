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

function makeLongRecord(id = 'local-1') {
  return makeTestRecord(id, {
    petName: 'п'.repeat(30),
    marks: 'м'.repeat(120),
    description: 'о'.repeat(600),
    contacts: {
      phone: '+7 (777) 123-45-67',
      whatsapp: '77771234567',
      telegram: 't'.repeat(35),
    },
  });
}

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
    const raw = serializeLocalPostsFile([record]);

    expect(parseLocalPostsFile(raw)).toEqual([record]);
    expect(parseLocalPostsFileResult(raw)).toEqual({
      records: [record],
      corrupted: false,
      truncated: false,
    });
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
      truncated: false,
    });
  });

  it('truncates legacy values when parsing and reports truncation', () => {
    const record = makeLongRecord();
    const result = parseLocalPostsFileResult(serializeLocalPostsFile([record]));

    expect(result).toEqual({
      records: [
        {
          ...record,
          petName: 'п'.repeat(27),
          marks: 'м'.repeat(100),
          description: 'о'.repeat(500),
          contacts: {
            phone: '+7 (777) 123-45-67',
            whatsapp: '77771234567',
            telegram: 't'.repeat(32),
          },
        },
      ],
      corrupted: false,
      truncated: true,
    });
    expect(result.records[0]?.petName).toBe('п'.repeat(27));
    expect(result.records[0]?.petName).not.toContain('…');
  });

  it('keeps null, empty and missing values unchanged while parsing', () => {
    const nullRecord = makeTestRecord('local-null', {
      petName: null,
      marks: null,
      description: '',
      contacts: { phone: '+7 (777) 123-45-67' },
    });
    const emptyRecord = makeTestRecord('local-empty', {
      petName: '',
      marks: '',
      description: '',
      contacts: { telegram: '' },
    });
    const result = parseLocalPostsFileResult(serializeLocalPostsFile([nullRecord, emptyRecord]));

    expect(result).toEqual({
      records: [nullRecord, emptyRecord],
      corrupted: false,
      truncated: false,
    });
  });

  it('does not truncate values exactly at the limits', () => {
    const record = makeTestRecord('local-boundary', {
      petName: 'п'.repeat(27),
      marks: 'м'.repeat(100),
      description: 'о'.repeat(500),
      contacts: { telegram: 't'.repeat(32) },
    });
    const result = parseLocalPostsFileResult(serializeLocalPostsFile([record]));

    expect(result).toEqual({
      records: [record],
      corrupted: false,
      truncated: false,
    });
  });

  it('keeps corrupted separate from truncation when records are mixed', () => {
    const record = makeLongRecord();
    const payload = JSON.stringify({
      version: 1,
      posts: [record, { ...record, id: 123 }],
    });
    const result = parseLocalPostsFileResult(payload);

    expect(result.corrupted).toBe(true);
    expect(result.truncated).toBe(true);
    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.petName).toBe('п'.repeat(27));
  });

  it('truncates oversized values in new local records', () => {
    const draft = makeTestDraft({
      petName: 'п'.repeat(30),
      marks: 'м'.repeat(120),
      description: 'о'.repeat(600),
      contacts: {
        phone: '+7 (777) 123-45-67',
        whatsapp: '77771234567',
        telegram: 't'.repeat(35),
      },
    });
    const record = createLocalPostRecord(draft, {
      id: 'local-1',
      createdAt: '2026-12-28T10:00:00.000Z',
      photoFiles: ['photo-0.jpg'],
    });

    expect(record).toMatchObject({
      id: 'local-1',
      createdAt: '2026-12-28T10:00:00.000Z',
      photoFiles: ['photo-0.jpg'],
      petName: 'п'.repeat(27),
      marks: 'м'.repeat(100),
      description: 'о'.repeat(500),
      contacts: {
        phone: '+7 (777) 123-45-67',
        whatsapp: '77771234567',
        telegram: 't'.repeat(32),
      },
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

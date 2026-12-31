import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';

import { serializeLocalPostsFile } from '@/features/posts/local-posts';
import * as localPostsStorage from '@/features/posts/local-posts-storage';
import {
  loadLocalPostRecords,
  resolveLocalPostPhotoUri,
} from '@/features/posts/local-posts-storage';
import { makeTestDraft, makeTestRecord, resetLocalPostsFiles } from '@/test/local-posts';
import { useMyPostsStore } from './my-posts';

function postDirectory(id: string): Directory {
  return new Directory(Paths.document, 'losty', 'posts', id);
}

describe('useMyPostsStore', () => {
  beforeEach(() => {
    resetLocalPostsFiles();
    useMyPostsStore.getState().reset();
  });

  it('publishes a draft, copies photos and persists records', async () => {
    const draft = makeTestDraft();
    const published = await useMyPostsStore.getState().publish(draft);

    expect(published.id).toMatch(/^local-/);
    expect(published.author).toEqual({ id: 'demo-me', name: 'Роман К.', initials: 'РК' });
    expect(published.contacts).toEqual(draft.contacts);
    expect(published.photos[0]).toEqual({
      uri: expect.stringContaining(`losty/posts/${published.id}/photo-0.jpg`),
    });
    expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([published.id]);

    const persisted = loadLocalPostRecords();
    expect(persisted).toHaveLength(1);
    expect(persisted[0]).toMatchObject({
      id: published.id,
      kind: 'lost',
      petName: 'Бусинка',
      photoFiles: ['photo-0.jpg'],
    });
    expect(new Directory(Paths.document, 'losty', 'posts', published.id).exists).toBe(true);
  });

  it('hydrates persisted posts after an in-memory reset', async () => {
    const published = await useMyPostsStore.getState().publish(makeTestDraft());
    useMyPostsStore.getState().reset();

    expect(useMyPostsStore.getState().records).toEqual([]);
    expect(useMyPostsStore.getState().hydrated).toBe(false);

    await useMyPostsStore.getState().hydrate();

    expect(useMyPostsStore.getState().hydrated).toBe(true);
    expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([published.id]);
    expect(resolveLocalPostPhotoUri(published.id, 'photo-0.jpg')).toContain(published.id);
  });

  it('rejects and rolls back when a source photo cannot be copied', async () => {
    const draft = makeTestDraft({ photoUris: ['file:///mock/cache/missing.jpg'] });

    await expect(useMyPostsStore.getState().publish(draft)).rejects.toThrow();
    expect(useMyPostsStore.getState().records).toEqual([]);
    expect(loadLocalPostRecords()).toEqual([]);
  });

  it('does not resurrect a post from a temp index when the index write fails', async () => {
    const moveSpy = jest.spyOn(File.prototype, 'moveSync').mockImplementation(() => {
      throw new Error('move failed');
    });

    try {
      await expect(useMyPostsStore.getState().publish(makeTestDraft())).rejects.toThrow();
      expect(useMyPostsStore.getState().records).toEqual([]);
      expect(loadLocalPostRecords()).toEqual([]);
      expect(new File(Paths.document, 'losty', 'posts.json.tmp').exists).toBe(false);

      const postsDirectory = new Directory(Paths.document, 'losty', 'posts');
      if (postsDirectory.exists) {
        expect(postsDirectory.list()).toEqual([]);
      }

      await useMyPostsStore.getState().hydrate();
      expect(useMyPostsStore.getState().records).toEqual([]);
    } finally {
      moveSpy.mockRestore();
    }
  });

  it('removes and restores a post at its original index', async () => {
    const first = await useMyPostsStore.getState().publish(makeTestDraft());
    const second = await useMyPostsStore.getState().publish(makeTestDraft());

    const removed = useMyPostsStore.getState().remove(first.id);

    expect(removed?.index).toBe(1);
    expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([second.id]);

    if (!removed) throw new Error('expected removed record');
    useMyPostsStore.getState().restore(removed);

    expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([
      second.id,
      first.id,
    ]);
  });

  it('returns null for an unknown post', () => {
    expect(useMyPostsStore.getState().remove('unknown')).toBeNull();
    expect(useMyPostsStore.getState().removeWithUndo('unknown')).toBe(false);
    expect(useMyPostsStore.getState().pending).toBeNull();
  });

  it('removes with undo, restores, and deletes photos when the removal is dismissed', async () => {
    const published = await useMyPostsStore.getState().publish(makeTestDraft());
    const id = published.id;

    expect(useMyPostsStore.getState().removeWithUndo(id)).toBe(true);
    expect(useMyPostsStore.getState().pending?.removed.record.id).toBe(id);
    expect(useMyPostsStore.getState().records).toEqual([]);
    expect(loadLocalPostRecords()).toEqual([]);
    expect(postDirectory(id).exists).toBe(true);

    useMyPostsStore.getState().undoRemoval();
    expect(useMyPostsStore.getState().pending).toBeNull();
    expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([id]);
    expect(loadLocalPostRecords()).toHaveLength(1);

    expect(useMyPostsStore.getState().removeWithUndo(id)).toBe(true);
    useMyPostsStore.getState().dismissRemoval();

    expect(useMyPostsStore.getState().pending).toBeNull();
    expect(useMyPostsStore.getState().records).toEqual([]);
    expect(postDirectory(id).exists).toBe(false);
  });

  it('keeps state unchanged when removing a post cannot be persisted', async () => {
    const published = await useMyPostsStore.getState().publish(makeTestDraft());
    const spy = jest.spyOn(localPostsStorage, 'saveLocalPostRecords').mockImplementation(() => {
      throw new Error('disk full');
    });

    try {
      expect(useMyPostsStore.getState().removeWithUndo(published.id)).toBe(false);
      expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([published.id]);
      expect(useMyPostsStore.getState().pending).toBeNull();

      expect(useMyPostsStore.getState().remove(published.id)).toBeNull();
      expect(useMyPostsStore.getState().records.map((record) => record.id)).toEqual([published.id]);
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps pending undo when restoring cannot be persisted', async () => {
    const published = await useMyPostsStore.getState().publish(makeTestDraft());
    expect(useMyPostsStore.getState().removeWithUndo(published.id)).toBe(true);
    const spy = jest.spyOn(localPostsStorage, 'saveLocalPostRecords').mockImplementation(() => {
      throw new Error('disk full');
    });

    try {
      useMyPostsStore.getState().undoRemoval();

      expect(useMyPostsStore.getState().pending?.removed.record.id).toBe(published.id);
      expect(useMyPostsStore.getState().records).toEqual([]);
    } finally {
      spy.mockRestore();
    }
  });

  it('hydrates legacy records truncated and preserves their photos', async () => {
    const record = makeTestRecord('local-1', {
      petName: 'п'.repeat(30),
      marks: 'м'.repeat(110),
      description: 'о'.repeat(510),
      contacts: {
        phone: '+7 (777) 123-45-67',
        whatsapp: '77771234567',
        telegram: 't'.repeat(35),
      },
    });
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const index = new File(root, 'posts.json');
    index.create({ overwrite: true });
    index.writeSync(serializeLocalPostsFile([record]));
    const postDir = postDirectory('local-1');
    postDir.create({ intermediates: true, idempotent: true });
    const photo = new File(postDir, 'photo-0.jpg');
    photo.create({ overwrite: true });
    photo.writeSync('mock-photo');

    await useMyPostsStore.getState().hydrate();

    expect(useMyPostsStore.getState().hydrated).toBe(true);
    expect(useMyPostsStore.getState().records[0]).toMatchObject({
      id: 'local-1',
      petName: 'п'.repeat(27),
      marks: 'м'.repeat(100),
      description: 'о'.repeat(500),
      contacts: { telegram: 't'.repeat(32) },
    });
    expect(photo.exists).toBe(true);
    expect(index.textSync()).not.toContain('п'.repeat(28));
  });

  it('hydrates an empty list but preserves photos when the index is corrupted', async () => {
    const root = new Directory(Paths.document, 'losty');
    root.create({ intermediates: true, idempotent: true });
    const photos = new Directory(root, 'posts');
    photos.create({ intermediates: true, idempotent: true });
    const saved = new Directory(photos, 'saved');
    saved.create({ intermediates: true, idempotent: true });

    const brokenIndex = new File(root, 'posts.json');
    brokenIndex.create({ overwrite: true });
    brokenIndex.writeSync('broken');

    await useMyPostsStore.getState().hydrate();

    expect(useMyPostsStore.getState().hydrated).toBe(true);
    expect(useMyPostsStore.getState().records).toEqual([]);
    expect(postDirectory('saved').exists).toBe(true);
  });
});

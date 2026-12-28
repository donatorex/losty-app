import { useMemo } from 'react';
import { create } from 'zustand';

import {
  createLocalPostId,
  createLocalPostRecord,
  localPostRecordToDetail,
} from '@/features/posts/local-posts';
import type { LocalPostDraft, LocalPostRecord } from '@/features/posts/local-posts';
import {
  cleanupOrphanLocalPostPhotos,
  deleteLocalPostPhotos,
  loadLocalPostRecordsWithStatus,
  resolveLocalPostPhotoUri,
  saveLocalPostPhotos,
  saveLocalPostRecords,
} from '@/features/posts/local-posts-storage';
import type { PostDetail } from '@/features/posts/post-detail';

export type PendingRemoval = {
  removed: RemovedPost;
  createdAt: number;
};

export type RemovedPost = {
  record: LocalPostRecord;
  index: number;
};

type MyPostsState = {
  records: LocalPostRecord[];
  pending: PendingRemoval | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  publish: (draft: LocalPostDraft) => Promise<PostDetail>;
  remove: (id: string) => RemovedPost | null;
  restore: (removed: RemovedPost) => void;
  removeWithUndo: (id: string) => boolean;
  undoRemoval: () => void;
  dismissRemoval: () => void;
  reset: () => void;
};

function recordToDetail(record: LocalPostRecord): PostDetail {
  return localPostRecordToDetail(record, resolveLocalPostPhotoUri);
}

function clampIndex(index: number, length: number): number {
  return Math.min(Math.max(index, 0), length);
}

export const useMyPostsStore = create<MyPostsState>((set, get) => ({
  records: [],
  pending: null,
  hydrated: false,
  hydrate: async () => {
    try {
      const { records, corrupted } = loadLocalPostRecordsWithStatus();
      if (!corrupted) {
        try {
          cleanupOrphanLocalPostPhotos(new Set(records.map((record) => record.id)));
        } catch {
          // Orphan cleanup is best-effort and must not block hydration.
        }
      }
      set({ records, hydrated: true });
    } catch {
      set({ records: [], hydrated: true });
    }
  },
  publish: async (draft) => {
    const id = createLocalPostId();
    const createdAt = new Date().toISOString();

    try {
      const photoFiles = await saveLocalPostPhotos(id, draft.photoUris);
      const record = createLocalPostRecord(draft, { id, createdAt, photoFiles });
      const nextRecords = [record, ...get().records];
      saveLocalPostRecords(nextRecords);
      set({ records: nextRecords });
      return recordToDetail(record);
    } catch (error) {
      try {
        deleteLocalPostPhotos(id);
      } catch {
        // Best-effort rollback of partially copied photos.
      }
      throw error;
    }
  },
  remove: (id) => {
    const records = get().records;
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) return null;

    const record = records[index];
    const next = records.slice();
    next.splice(index, 1);
    try {
      saveLocalPostRecords(next);
    } catch {
      return null;
    }
    set({ records: next });

    return { record, index };
  },
  restore: ({ record, index }) => {
    const next = get().records.slice();
    next.splice(clampIndex(index, next.length), 0, record);
    try {
      saveLocalPostRecords(next);
    } catch {
      return;
    }
    set({ records: next });
  },
  removeWithUndo: (id) => {
    const records = get().records;
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) return false;

    const record = records[index];
    const next = records.slice();
    next.splice(index, 1);
    try {
      saveLocalPostRecords(next);
    } catch {
      return false;
    }

    const previousPending = get().pending;
    set({
      records: next,
      pending: { removed: { record, index }, createdAt: Date.now() },
    });
    if (previousPending) {
      try {
        deleteLocalPostPhotos(previousPending.removed.record.id);
      } catch {
        // Best-effort cleanup of the previous finalized removal.
      }
    }

    return true;
  },
  undoRemoval: () => {
    const pending = get().pending;
    if (!pending) return;

    const next = get().records.slice();
    next.splice(clampIndex(pending.removed.index, next.length), 0, pending.removed.record);
    try {
      saveLocalPostRecords(next);
    } catch {
      return;
    }
    set({ records: next, pending: null });
  },
  dismissRemoval: () => {
    const pending = get().pending;
    if (!pending) return;

    set({ pending: null });
    try {
      deleteLocalPostPhotos(pending.removed.record.id);
    } catch {
      // Best-effort cleanup; orphan directories are removed on next hydration.
    }
  },
  reset: () => set({ records: [], pending: null, hydrated: false }),
}));

export function useMyPosts(): PostDetail[] {
  const records = useMyPostsStore((state) => state.records);

  return useMemo(() => records.map(recordToDetail), [records]);
}

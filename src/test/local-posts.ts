import { Directory, File, Paths } from 'expo-file-system';

import { createLocalPostRecord, localPostRecordToDetail } from '@/features/posts/local-posts';
import type { LocalPostDraft, LocalPostRecord } from '@/features/posts/local-posts';
import { resolveLocalPostPhotoUri } from '@/features/posts/local-posts-storage';
import type { PostDetail } from '@/features/posts/post-detail';

const BASE_DRAFT: LocalPostDraft = {
  kind: 'lost',
  species: 'cat',
  sex: 'female',
  petName: 'Бусинка',
  breedId: 6,
  colorIds: [5],
  breed: 'Сфинкс',
  eventAt: '2026-12-01T10:00:00.000Z',
  lng: 76.95,
  lat: 43.25,
  distanceMeters: 1200,
  description: 'Описание объявления',
  marks: 'Белое пятно на груди',
  microchip: null,
  rewardKzt: 5000,
  eventTimezone: 'Asia/Almaty',
  photoUris: [],
  contacts: {
    phone: '+7 (777) 123-45-67',
    whatsapp: '77771234567',
    telegram: 'donatorex',
  },
};

export function resetLocalPostsFiles(): void {
  const root = new Directory(Paths.document, 'losty');
  if (root.exists) root.delete();
}

export function seedMockPhoto(fileName = 'photo-1.jpg'): string {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.writeSync(`mock-photo:${fileName}`);
  return file.uri;
}

export function makeTestDraft(overrides: Partial<LocalPostDraft> = {}): LocalPostDraft {
  return {
    ...BASE_DRAFT,
    colorIds: [...BASE_DRAFT.colorIds],
    photoUris: overrides.photoUris ?? [seedMockPhoto()],
    contacts: { ...BASE_DRAFT.contacts, ...overrides.contacts },
    ...overrides,
  };
}

export function makeTestRecord(
  id = 'local-test-1',
  overrides: Partial<LocalPostRecord> = {},
): LocalPostRecord {
  const draft = {
    ...BASE_DRAFT,
    colorIds: [...BASE_DRAFT.colorIds],
    contacts: { ...BASE_DRAFT.contacts },
  };
  const record = createLocalPostRecord(draft, {
    id,
    createdAt: '2026-12-28T10:00:00.000Z',
    photoFiles: ['photo-0.jpg'],
  });

  return { ...record, ...overrides };
}

export function makeTestDetail(record: LocalPostRecord = makeTestRecord()): PostDetail {
  return localPostRecordToDetail(record, resolveLocalPostPhotoUri);
}

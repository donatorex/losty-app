import { MAX_DESCRIPTION, MAX_MARKS, MAX_PET_NAME } from '@/features/create/form-model';
import { MAX_TELEGRAM_LENGTH } from '@/features/create/telegram';
import { DEMO_ME } from '@/features/profile/demo-user';

import type { PostContacts, PostDetail } from './post-detail';
import type { PostKind, PostSex, Species } from './sample-posts';

export const UNSPECIFIED_BREED = 'Порода не указана';
export const LOCAL_POST_TIMEZONE = 'Asia/Almaty';
export const LOCAL_POSTS_VERSION = 1;

export type LocalPostDraft = {
  kind: PostKind;
  species: Species;
  sex: PostSex;
  petName: string | null;
  breedId: number | null;
  colorIds: number[];
  breed: string;
  eventAt: string;
  lng: number;
  lat: number;
  distanceMeters: number;
  description: string;
  marks: string | null;
  microchip: string | null;
  rewardKzt: number | null;
  eventTimezone: string;
  photoUris: string[];
  contacts: PostContacts;
};

export type LocalPostRecord = Omit<LocalPostDraft, 'photoUris'> & {
  id: string;
  createdAt: string;
  photoFiles: string[];
};

export type LocalPostsFile = {
  version: typeof LOCAL_POSTS_VERSION;
  posts: LocalPostRecord[];
};

export function createLocalPostId(now: number = Date.now()): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `local-${now.toString(36)}-${random}`;
}

type TruncateResult<T> = {
  value: T;
  truncated: boolean;
};

function truncateString(value: string, maxLength: number): TruncateResult<string> {
  if (value.length > maxLength) {
    return { value: value.slice(0, maxLength), truncated: true };
  }
  return { value, truncated: false };
}

function truncateOptionalString(
  value: string | null,
  maxLength: number,
): TruncateResult<string | null> {
  if (value === null) return { value, truncated: false };
  return truncateString(value, maxLength);
}

function normalizeLocalPostRecord(record: LocalPostRecord): TruncateResult<LocalPostRecord> {
  const petName = truncateOptionalString(record.petName, MAX_PET_NAME);
  const marks = truncateOptionalString(record.marks, MAX_MARKS);
  const description = truncateString(record.description, MAX_DESCRIPTION);
  const telegram =
    record.contacts.telegram === undefined
      ? { value: undefined, truncated: false }
      : truncateString(record.contacts.telegram, MAX_TELEGRAM_LENGTH);

  const truncated =
    petName.truncated || marks.truncated || description.truncated || telegram.truncated;
  if (!truncated) return { value: record, truncated: false };

  return {
    value: {
      ...record,
      petName: petName.value,
      marks: marks.value,
      description: description.value,
      contacts:
        telegram.truncated && telegram.value !== undefined
          ? { ...record.contacts, telegram: telegram.value }
          : record.contacts,
    },
    truncated: true,
  };
}

export function createLocalPostRecord(
  draft: LocalPostDraft,
  meta: { id: string; createdAt: string; photoFiles: string[] },
): LocalPostRecord {
  const { photoUris: _photoUris, ...rest } = draft;
  const record: LocalPostRecord = {
    ...rest,
    id: meta.id,
    createdAt: meta.createdAt,
    photoFiles: meta.photoFiles,
  };
  return normalizeLocalPostRecord(record).value;
}

export function localPostRecordToDetail(
  record: LocalPostRecord,
  resolvePhotoUri: (postId: string, fileName: string) => string,
): PostDetail {
  const photos = record.photoFiles.map((file) => ({
    uri: resolvePhotoUri(record.id, file),
  }));
  const firstPhoto = photos[0];

  return {
    id: record.id,
    kind: record.kind,
    species: record.species,
    sex: record.sex,
    petName: record.petName,
    breedId: record.breedId,
    colorIds: [...record.colorIds],
    breed: record.breed,
    eventAt: record.eventAt,
    distanceMeters: record.distanceMeters,
    ...(firstPhoto ? { photo: firstPhoto } : {}),
    lng: record.lng,
    lat: record.lat,
    description: record.description,
    marks: record.marks,
    microchip: record.microchip,
    rewardKzt: record.rewardKzt,
    eventTimezone: record.eventTimezone,
    photos,
    author: {
      id: DEMO_ME.id,
      name: DEMO_ME.name,
      initials: DEMO_ME.initials,
    },
    contacts: { ...record.contacts },
  };
}

export function serializeLocalPostsFile(records: LocalPostRecord[]): string {
  const payload: LocalPostsFile = { version: LOCAL_POSTS_VERSION, posts: records };
  return JSON.stringify(payload, null, 2);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPostKind(value: unknown): value is PostKind {
  return value === 'lost' || value === 'found';
}

function isSpecies(value: unknown): value is Species {
  return value === 'cat' || value === 'dog';
}

function isPostSex(value: unknown): value is PostSex {
  return value === 'male' || value === 'female' || value === null;
}

function isContacts(value: unknown): value is PostContacts {
  if (!isObject(value)) return false;

  return ['phone', 'whatsapp', 'telegram'].every(
    (key) => value[key] === undefined || typeof value[key] === 'string',
  );
}

function isOptionalString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isSafeId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value);
}

function isSafePhotoFile(value: unknown): value is string {
  return typeof value === 'string' && /^photo-\d+\.[A-Za-z0-9]{1,8}$/.test(value);
}

function parseLocalPostRecord(value: unknown): LocalPostRecord | null {
  if (!isObject(value)) return null;

  const colorIds = value.colorIds;
  const photoFiles = value.photoFiles;
  if (
    !isSafeId(value.id) ||
    typeof value.createdAt !== 'string' ||
    !isPostKind(value.kind) ||
    !isSpecies(value.species) ||
    !isPostSex(value.sex) ||
    !isOptionalString(value.petName) ||
    !(value.breedId === null || isFiniteNumber(value.breedId)) ||
    !Array.isArray(colorIds) ||
    !colorIds.every(isFiniteNumber) ||
    typeof value.breed !== 'string' ||
    typeof value.eventAt !== 'string' ||
    !isFiniteNumber(value.lng) ||
    !isFiniteNumber(value.lat) ||
    !isFiniteNumber(value.distanceMeters) ||
    typeof value.description !== 'string' ||
    !isOptionalString(value.marks) ||
    !isOptionalString(value.microchip) ||
    !(value.rewardKzt === null || isFiniteNumber(value.rewardKzt)) ||
    typeof value.eventTimezone !== 'string' ||
    !Array.isArray(photoFiles) ||
    !photoFiles.every(isSafePhotoFile) ||
    !isContacts(value.contacts)
  ) {
    return null;
  }

  const contacts: PostContacts = {};
  if (typeof value.contacts.phone === 'string') contacts.phone = value.contacts.phone;
  if (typeof value.contacts.whatsapp === 'string') contacts.whatsapp = value.contacts.whatsapp;
  if (typeof value.contacts.telegram === 'string') contacts.telegram = value.contacts.telegram;

  return {
    id: value.id,
    createdAt: value.createdAt,
    kind: value.kind,
    species: value.species,
    sex: value.sex,
    petName: value.petName,
    breedId: value.breedId,
    colorIds: [...colorIds],
    breed: value.breed,
    eventAt: value.eventAt,
    lng: value.lng,
    lat: value.lat,
    distanceMeters: value.distanceMeters,
    description: value.description,
    marks: value.marks,
    microchip: value.microchip,
    rewardKzt: value.rewardKzt,
    eventTimezone: value.eventTimezone,
    photoFiles: [...photoFiles],
    contacts,
  };
}

export type ParseLocalPostsResult = {
  records: LocalPostRecord[];
  corrupted: boolean;
  truncated: boolean;
};

export function parseLocalPostsFileResult(raw: string): ParseLocalPostsResult {
  let data: unknown;

  try {
    data = JSON.parse(raw);
  } catch {
    return { records: [], corrupted: true, truncated: false };
  }

  if (!isObject(data) || data.version !== LOCAL_POSTS_VERSION || !Array.isArray(data.posts)) {
    return { records: [], corrupted: true, truncated: false };
  }

  const records: LocalPostRecord[] = [];
  let skipped = false;
  let truncated = false;
  for (const item of data.posts) {
    const record = parseLocalPostRecord(item);
    if (record) {
      const normalized = normalizeLocalPostRecord(record);
      if (normalized.truncated) truncated = true;
      records.push(normalized.value);
    } else {
      skipped = true;
    }
  }

  return { records, corrupted: skipped, truncated };
}

export function parseLocalPostsFile(raw: string): LocalPostRecord[] {
  return parseLocalPostsFileResult(raw).records;
}

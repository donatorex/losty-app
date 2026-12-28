import { distanceFromCenter } from '@/features/feed/feed-sort';
import type { LocalPostDraft } from '@/features/posts/local-posts';
import { LOCAL_POST_TIMEZONE, UNSPECIFIED_BREED } from '@/features/posts/local-posts';
import { getBreedById } from '@/features/posts/reference';
import type { PostContacts } from '@/features/posts/post-detail';

import type { CreateFormContacts, CreateFormLocation, CreateFormPhoto } from './form-model';
import type { FoundFormState } from './found-form';
import type { LostFormState } from './lost-form';

export function normalizePostContacts(contacts: CreateFormContacts): PostContacts {
  const phone = contacts.phone.trim();
  const whatsapp = contacts.whatsapp.replace(/\D/g, '');
  const telegram = contacts.telegram.trim().replace(/^@+/, '');
  const result: PostContacts = {};

  if (phone) result.phone = phone;
  if (whatsapp) result.whatsapp = whatsapp;
  if (telegram) result.telegram = telegram;

  return result;
}

function normalizeOptionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseReward(value: string): number | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveBreed(breedId: number | null): string {
  if (breedId === null) return UNSPECIFIED_BREED;
  return getBreedById(breedId)?.name ?? UNSPECIFIED_BREED;
}

type DraftBase = {
  kind: LocalPostDraft['kind'];
  species: LocalPostDraft['species'] | null;
  sex: LocalPostDraft['sex'];
  petName: string | null;
  breedId: number | null;
  colorIds: number[];
  eventAt: string;
  location: CreateFormLocation | null;
  description: string;
  marks: string;
  microchip: string;
  rewardKzt: number | null;
  photos: CreateFormPhoto[];
  contacts: CreateFormContacts;
};

function buildDraft(base: DraftBase): LocalPostDraft {
  if (!base.species) {
    throw new Error('Cannot publish a post without a species');
  }
  if (
    !base.location ||
    !Number.isFinite(base.location.lng) ||
    !Number.isFinite(base.location.lat)
  ) {
    throw new Error('Cannot publish a post without a location');
  }

  const { lng, lat } = base.location;

  return {
    kind: base.kind,
    species: base.species,
    sex: base.sex,
    petName: base.petName,
    breedId: base.breedId,
    colorIds: [...base.colorIds],
    breed: resolveBreed(base.breedId),
    eventAt: base.eventAt,
    lng,
    lat,
    distanceMeters: Math.round(distanceFromCenter({ lng, lat })),
    description: base.description.trim(),
    marks: normalizeOptionalText(base.marks),
    microchip: normalizeOptionalText(base.microchip),
    rewardKzt: base.rewardKzt,
    eventTimezone: LOCAL_POST_TIMEZONE,
    photoUris: base.photos.map((photo) => photo.uri),
    contacts: normalizePostContacts(base.contacts),
  };
}

export function buildLostPostDraft(state: LostFormState): LocalPostDraft {
  return buildDraft({
    kind: 'lost',
    species: state.species,
    sex: state.sex,
    petName: state.petName.trim(),
    breedId: state.breedId,
    colorIds: state.colorIds,
    eventAt: state.eventAt,
    location: state.location,
    description: state.description,
    marks: state.marks,
    microchip: state.microchip,
    rewardKzt: parseReward(state.reward),
    photos: state.photos,
    contacts: state.contacts,
  });
}

export function buildFoundPostDraft(state: FoundFormState): LocalPostDraft {
  return buildDraft({
    kind: 'found',
    species: state.species,
    sex: state.sex,
    petName: null,
    breedId: state.breedId,
    colorIds: state.colorIds,
    eventAt: state.eventAt,
    location: state.location,
    description: state.description,
    marks: state.marks,
    microchip: state.microchip,
    rewardKzt: null,
    photos: state.photos,
    contacts: state.contacts,
  });
}

import { formatPhoneInput } from '@/features/create/phone';
import { formatTelegramInput } from '@/features/create/telegram';
import type { Species } from '@/features/posts/sample-posts';
import { getBreedById } from '@/features/posts/reference';

export type CreateFormPhoto = {
  id: string;
  uri: string;
  originalUri: string;
  cropRatio: 'original' | '4:5' | '5:4';
};

export type CreateFormLocation = {
  lng: number;
  lat: number;
};

export type CreateFormContacts = {
  phone: string;
  whatsapp: string;
  telegram: string;
};

export const MAX_PHOTOS = 5;
export const MAX_PET_NAME = 27;
export const MAX_MARKS = 100;
export const MAX_DESCRIPTION = 500;
export const MAX_MICROCHIP = 40;
export const MAX_COLORS = 3;

export const DEMO_CONTACTS = {
  phone: '+7 (777) 123-45-67',
  whatsapp: '+7 (777) 123-45-67',
  telegram: '@donatorex',
} as const;

export function toggleColorId(colorIds: number[], id: number): number[] {
  if (colorIds.includes(id)) {
    return colorIds.filter((colorId) => colorId !== id);
  }
  if (colorIds.length >= MAX_COLORS) {
    return colorIds;
  }
  return [...colorIds, id];
}

export function addPhotosToList(
  photos: CreateFormPhoto[],
  added: CreateFormPhoto[],
): CreateFormPhoto[] {
  return [...photos, ...added].slice(0, MAX_PHOTOS);
}

export function removePhotoFromList(photos: CreateFormPhoto[], id: string): CreateFormPhoto[] {
  return photos.filter((photo) => photo.id !== id);
}

export function reorderPhotoList(
  photos: CreateFormPhoto[],
  from: number,
  to: number,
): CreateFormPhoto[] {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    from >= photos.length ||
    to < 0 ||
    to >= photos.length
  ) {
    return photos;
  }
  const next = [...photos];
  const [moved] = next.splice(from, 1);
  if (!moved) return photos;
  next.splice(to, 0, moved);
  return next;
}

export function updatePhotoInList(
  photos: CreateFormPhoto[],
  id: string,
  patch: Partial<Omit<CreateFormPhoto, 'id'>>,
): CreateFormPhoto[] {
  const { uri, originalUri, cropRatio } = patch;
  return photos.map((photo) =>
    photo.id === id
      ? {
          ...photo,
          uri: uri ?? photo.uri,
          originalUri: originalUri ?? photo.originalUri,
          cropRatio: cropRatio ?? photo.cropRatio,
        }
      : photo,
  );
}

export function resetIncompatibleBreed(breedId: number | null, species: Species): number | null {
  return breedId !== null && getBreedById(breedId)?.species === species ? breedId : null;
}

export function formatContactField(
  field: keyof CreateFormContacts,
  value: string,
  previous: string,
): string {
  let next = field === 'telegram' ? formatTelegramInput(value) : formatPhoneInput(value);
  if (field !== 'telegram' && previous === '+7' && value.trim() === '+') {
    next = '';
  }
  return next;
}

import type { PostDetail } from '@/features/posts/post-detail';
import { getColorById } from '@/features/posts/reference';

import type { PosterInput, PosterPhotoSource } from './poster-types';

const DEFAULT_TIMEZONE = 'Asia/Almaty';
const UNSPECIFIED_BREED = 'Порода не указана';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatPosterDate(eventAt: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const date = new Date(eventAt);
  if (!Number.isFinite(date.getTime())) return '';

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((part) => part.type === 'year')?.value;
    const month = parts.find((part) => part.type === 'month')?.value;
    const day = parts.find((part) => part.type === 'day')?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Fall back to device-local date if the timezone is unavailable.
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatPosterPhone(raw: string | undefined | null): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
  }
  if (digits.length === 10) {
    return `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  }

  return trimmed;
}

function optionalText(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function buildPosterInput(
  post: PostDetail,
  photo: PosterPhotoSource,
  mapImage: string,
): PosterInput | null {
  if (post.kind !== 'lost') return null;
  if (post.sex !== 'male' && post.sex !== 'female') return null;
  if (!post.petName?.trim()) return null;
  if (!mapImage) return null;

  const colors = post.colorIds
    .map((id) => getColorById(id)?.name)
    .filter((name): name is string => Boolean(name));
  if (colors.length === 0) return null;

  const lostDate = formatPosterDate(post.eventAt, post.eventTimezone);
  if (!lostDate) return null;

  const rewardKzt =
    typeof post.rewardKzt === 'number' && Number.isFinite(post.rewardKzt) && post.rewardKzt > 0
      ? Math.trunc(post.rewardKzt)
      : undefined;

  return {
    species: post.species,
    sex: post.sex,
    petName: post.petName.trim(),
    breed: post.breed.trim() || UNSPECIFIED_BREED,
    colors,
    lostDate,
    ...(optionalText(post.marks) ? { marks: optionalText(post.marks) } : {}),
    ...(optionalText(post.microchip) ? { microchip: '1' } : {}),
    ...(rewardKzt !== undefined ? { rewardKzt } : {}),
    ...(formatPosterPhone(post.contacts.phone)
      ? { phone: formatPosterPhone(post.contacts.phone) }
      : {}),
    ...(formatPosterPhone(post.contacts.whatsapp)
      ? { whatsapp: formatPosterPhone(post.contacts.whatsapp) }
      : {}),
    ...(optionalText(post.contacts.telegram)
      ? { telegram: optionalText(post.contacts.telegram) }
      : {}),
    photo: {
      src: photo.src,
      width: photo.width,
      height: photo.height,
      focusX: 50,
    },
    mapImage,
  };
}

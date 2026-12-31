import type { PosterInput } from '@/features/poster/poster-types';
import type { PostDetail } from '@/features/posts/post-detail';

export function makeLostPost(overrides: Partial<PostDetail> = {}): PostDetail {
  const base: PostDetail = {
    id: 'post-test-1',
    kind: 'lost',
    species: 'cat',
    sex: 'female',
    petName: 'Барсик',
    breedId: 2,
    colorIds: [5, 7],
    breed: 'Британская короткошёрстная',
    eventAt: '2026-12-31T09:00:00.000Z',
    distanceMeters: 1200,
    photo: { uri: 'file:///photo.jpg' },
    lng: 76.945,
    lat: 43.264,
    description: 'Описание не попадает на постер',
    marks: 'Белое пятно на груди',
    microchip: '985 112 004 738 221',
    rewardKzt: 50000,
    eventTimezone: 'Asia/Almaty',
    photos: [{ uri: 'file:///photo.jpg' }],
    author: { id: 'author-1', name: 'Айгуль К.', initials: 'АК' },
    contacts: {
      phone: '+7 (777) 123-45-67',
      whatsapp: '7771234567',
      telegram: 'losty_demo',
    },
  };

  return { ...base, ...overrides };
}

export const POSTER_WORST_PHOTO_SIZES = [
  { width: 900, height: 1200 },
  { width: 900, height: 1600 },
  { width: 1000, height: 1000 },
  { width: 1600, height: 1200 },
  { width: 1600, height: 900 },
] as const;

export type PosterWorstContacts = 0 | 1 | 2 | 3;

export function makeWorstCasePosterInput(
  options: {
    contacts?: PosterWorstContacts;
    photo?: { width: number; height: number };
  } = {},
): PosterInput {
  const contacts = options.contacts ?? 3;
  const photo = options.photo ?? POSTER_WORST_PHOTO_SIZES[1];

  return {
    species: 'dog',
    sex: 'male',
    petName: 'Ш'.repeat(27),
    breed: 'Британская короткошёрстная',
    colors: ['Коричневый', 'Голубой', 'Бежевый'],
    lostDate: '2026-12-31',
    marks: 'Ш'.repeat(100),
    microchip: '1',
    rewardKzt: 999999999,
    ...(contacts >= 1 ? { phone: '+7 777 123 45 67' } : {}),
    ...(contacts >= 2 ? { whatsapp: '+7 777 123 45 67' } : {}),
    ...(contacts >= 3 ? { telegram: 'W'.repeat(32) } : {}),
    photo: {
      src: 'data:image/png;base64,PHOTO',
      width: photo.width,
      height: photo.height,
      focusX: 50,
    },
    mapImage: 'data:image/png;base64,MAP',
  };
}

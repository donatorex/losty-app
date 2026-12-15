import type { ImageSourcePropType } from 'react-native';

import { POST_PHOTOS } from './post-photos';
import type { Species } from './reference';

export type { Species } from './reference';

export type PostKind = 'lost' | 'found';
export type PostSex = 'male' | 'female' | null;

export type PostSummary = {
  id: string;
  kind: PostKind;
  species: Species;
  sex: PostSex;
  petName: string | null;
  breedId: number | null;
  colorIds: number[];
  breed: string;
  eventAt: string;
  distanceMeters: number;
  photo?: ImageSourcePropType;
  lng: number;
  lat: number;
};

const NOW = Date.now();
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

export const SAMPLE_POSTS: PostSummary[] = [
  {
    id: 'p1',
    kind: 'lost',
    species: 'cat',
    sex: 'female',
    petName: 'Барсик',
    breedId: 2,
    colorIds: [5, 7],
    breed: 'Британская короткошёрстная',
    eventAt: hoursAgo(2),
    distanceMeters: 1200,
    photo: POST_PHOTOS.cat2,
    lng: 76.9551,
    lat: 43.2328,
  },
  {
    id: 'p2',
    kind: 'found',
    species: 'dog',
    sex: null,
    petName: null,
    breedId: 12,
    colorIds: [6],
    breed: 'Беспородная',
    eventAt: hoursAgo(5),
    distanceMeters: 850,
    photo: POST_PHOTOS.dog3,
    lng: 76.9379,
    lat: 43.2457,
  },
  {
    id: 'p3',
    kind: 'lost',
    species: 'dog',
    sex: 'male',
    petName: 'Рекс',
    breedId: 14,
    colorIds: [1, 6],
    breed: 'Немецкая овчарка',
    eventAt: hoursAgo(8),
    distanceMeters: 3400,
    photo: POST_PHOTOS.dog1,
    lng: 76.9754,
    lat: 43.2351,
  },
  {
    id: 'p4',
    kind: 'found',
    species: 'cat',
    sex: 'female',
    petName: null,
    breedId: 3,
    colorIds: [2, 3],
    breed: 'Шотландская вислоухая',
    eventAt: hoursAgo(1),
    distanceMeters: 600,
    photo: POST_PHOTOS.cat1,
    lng: 76.9284,
    lat: 43.2462,
  },
  {
    id: 'p5',
    kind: 'lost',
    species: 'cat',
    sex: 'male',
    petName: 'Марсик',
    breedId: 4,
    colorIds: [3],
    breed: 'Мейн-кун',
    eventAt: hoursAgo(26),
    distanceMeters: 5000,
    photo: POST_PHOTOS.cat3,
    lng: 76.9152,
    lat: 43.2407,
  },
  {
    id: 'p6',
    kind: 'found',
    species: 'dog',
    sex: 'female',
    petName: null,
    breedId: 16,
    colorIds: [5, 7],
    breed: 'Вельш-корги',
    eventAt: hoursAgo(3),
    distanceMeters: 1500,
    photo: POST_PHOTOS.dog2,
    lng: 76.9001,
    lat: 43.2204,
  },
  {
    id: 'p7',
    kind: 'lost',
    species: 'dog',
    sex: 'female',
    petName: 'Луна',
    breedId: 15,
    colorIds: [2, 3],
    breed: 'Хаски',
    eventAt: hoursAgo(12),
    distanceMeters: 2100,
    photo: POST_PHOTOS.dog3,
    lng: 76.9054,
    lat: 43.2135,
  },
  {
    id: 'p8',
    kind: 'found',
    species: 'cat',
    sex: null,
    petName: null,
    breedId: 1,
    colorIds: [2],
    breed: 'Беспородная',
    eventAt: hoursAgo(48),
    distanceMeters: 4300,
    photo: POST_PHOTOS.cat2,
    lng: 76.8852,
    lat: 43.2556,
  },
  {
    id: 'p9',
    kind: 'lost',
    species: 'cat',
    sex: 'female',
    petName: 'Мурка',
    breedId: 6,
    colorIds: [5],
    breed: 'Сфинкс',
    eventAt: minutesAgo(30),
    distanceMeters: 450,
    photo: POST_PHOTOS.cat1,
    lng: 76.9204,
    lat: 43.2088,
  },
  {
    id: 'p10',
    kind: 'found',
    species: 'dog',
    sex: null,
    petName: null,
    breedId: 13,
    colorIds: [7, 8],
    breed: 'Лабрадор-ретривер',
    eventAt: hoursAgo(7),
    distanceMeters: 7800,
    photo: POST_PHOTOS.dog1,
    lng: 76.9452,
    lat: 43.2651,
  },
  {
    id: 'p11',
    kind: 'lost',
    species: 'dog',
    sex: 'male',
    petName: 'Бублик',
    breedId: 20,
    colorIds: [1],
    breed: 'Мопс',
    eventAt: hoursAgo(72),
    distanceMeters: 10200,
    photo: POST_PHOTOS.dog2,
    lng: 76.9951,
    lat: 43.2702,
  },
  {
    id: 'p12',
    kind: 'found',
    species: 'cat',
    sex: 'female',
    petName: null,
    breedId: 2,
    colorIds: [5, 6],
    breed: 'Британская короткошёрстная',
    eventAt: hoursAgo(4),
    distanceMeters: 980,
    photo: POST_PHOTOS.cat3,
    lng: 76.9754,
    lat: 43.2954,
  },
];

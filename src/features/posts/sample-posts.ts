import type { ImageSourcePropType } from 'react-native';

import { POST_PHOTOS } from './post-photos';

export type PostKind = 'lost' | 'found';
export type Species = 'cat' | 'dog';
export type PostSex = 'male' | 'female' | null;

export type PostSummary = {
  id: string;
  kind: PostKind;
  species: Species;
  sex: PostSex;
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
    breed: 'Дворняга, средний размер',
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
    breed: 'Корги',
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
    breed: 'Лабрадор',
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
    breed: 'Такса',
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
    breed: 'Британская короткошёрстная',
    eventAt: hoursAgo(4),
    distanceMeters: 980,
    photo: POST_PHOTOS.cat3,
    lng: 76.9754,
    lat: 43.2954,
  },
];

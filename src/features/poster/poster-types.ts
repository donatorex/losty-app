import type { Species } from '@/features/posts/reference';

export type PosterSex = 'male' | 'female';

export type PosterPhoto = {
  src: string;
  width: number;
  height: number;
  focusX: number;
};

export type PosterInput = {
  species: Species;
  sex: PosterSex;
  petName: string;
  breed: string;
  colors: string[];
  lostDate: string;
  marks?: string;
  microchip?: string;
  rewardKzt?: number;
  phone?: string;
  whatsapp?: string;
  telegram?: string;
  photo: PosterPhoto;
  mapImage: string;
};

export type PosterPhotoSource = {
  src: string;
  width: number;
  height: number;
};

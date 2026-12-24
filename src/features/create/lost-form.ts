import type { PostSex, Species } from '@/features/posts/sample-posts';
import { getBreedById } from '@/features/posts/reference';
import { formatPhoneInput } from '@/features/create/phone';
import { formatTelegramInput } from '@/features/create/telegram';

export { MAX_TELEGRAM_LENGTH, MIN_TELEGRAM_LENGTH } from '@/features/create/telegram';

export type LostWizardStep =
  'species' | 'photos' | 'map' | 'petName' | 'required' | 'optional' | 'contacts';

export const LOST_WIZARD_STEPS: readonly LostWizardStep[] = [
  'species',
  'photos',
  'map',
  'petName',
  'required',
  'optional',
  'contacts',
];

export const LOST_WIZARD_STEP_COUNT = 7;

export type LostFormPhoto = {
  id: string;
  uri: string;
  originalUri: string;
  cropRatio: 'original' | '4:5' | '5:4';
};

export type LostFormLocation = {
  lng: number;
  lat: number;
};

export type LostFormContacts = {
  phone: string;
  whatsapp: string;
  telegram: string;
};

export type LostFormState = {
  species: Species | null;
  photos: LostFormPhoto[];
  location: LostFormLocation | null;
  petName: string;
  breedId: number | null;
  sex: Exclude<PostSex, null> | null;
  colorIds: number[];
  eventAt: string;
  marks: string;
  description: string;
  microchip: string;
  reward: string;
  contacts: LostFormContacts;
};

export const MAX_PHOTOS = 5;
export const MAX_PET_NAME = 40;
export const MAX_MARKS = 500;
export const MAX_DESCRIPTION = 2000;
export const MAX_MICROCHIP = 40;
export const MAX_REWARD_DIGITS = 9;
export const MAX_COLORS = 3;

export const LOST_DEMO_CONTACTS = {
  phone: '+7 (777) 123-45-67',
  whatsapp: '+7 (777) 123-45-67',
  telegram: '@aigul_k',
} as const;

export type LostFormAction =
  | { type: 'setSpecies'; species: Species }
  | { type: 'addPhotos'; photos: LostFormPhoto[] }
  | { type: 'removePhoto'; id: string }
  | { type: 'reorderPhotos'; from: number; to: number }
  | {
      type: 'updatePhoto';
      id: string;
      uri?: string;
      originalUri?: string;
      cropRatio?: LostFormPhoto['cropRatio'];
    }
  | { type: 'setLocation'; location: LostFormLocation | null }
  | { type: 'setPetName'; value: string }
  | { type: 'setBreedId'; breedId: number | null }
  | { type: 'setSex'; sex: Exclude<PostSex, null> | null }
  | { type: 'toggleColor'; colorId: number }
  | { type: 'setEventAt'; eventAt: string }
  | { type: 'setMarks'; value: string }
  | { type: 'setDescription'; value: string }
  | { type: 'setMicrochip'; value: string }
  | { type: 'setReward'; value: string }
  | { type: 'setContact'; field: 'phone' | 'whatsapp' | 'telegram'; value: string }
  | { type: 'fillContactsFromProfile' };

export function createInitialLostForm(now: Date = new Date()): LostFormState {
  return {
    species: null,
    photos: [],
    location: null,
    petName: '',
    breedId: null,
    sex: null,
    colorIds: [],
    eventAt: now.toISOString(),
    marks: '',
    description: '',
    microchip: '',
    reward: '',
    contacts: { phone: '', whatsapp: '', telegram: '' },
  };
}

export function getRewardDigits(value: string): string {
  const integerPart = value.split(/[.,]/)[0] ?? '';
  return integerPart.replace(/\D/g, '').slice(0, MAX_REWARD_DIGITS);
}

export function formatRewardValue(value: string): string {
  const digits = getRewardDigits(value);
  if (!digits) return '';

  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function toggleColorId(colorIds: number[], id: number): number[] {
  if (colorIds.includes(id)) {
    return colorIds.filter((colorId) => colorId !== id);
  }
  if (colorIds.length >= MAX_COLORS) {
    return colorIds;
  }
  return [...colorIds, id];
}

export function lostFormReducer(state: LostFormState, action: LostFormAction): LostFormState {
  switch (action.type) {
    case 'setSpecies': {
      if (state.species === action.species) return state;
      const breedId =
        state.breedId !== null && getBreedById(state.breedId)?.species === action.species
          ? state.breedId
          : null;
      return { ...state, species: action.species, breedId };
    }
    case 'addPhotos':
      return {
        ...state,
        photos: [...state.photos, ...action.photos].slice(0, MAX_PHOTOS),
      };
    case 'removePhoto':
      return {
        ...state,
        photos: state.photos.filter((photo) => photo.id !== action.id),
      };
    case 'reorderPhotos': {
      const { from, to } = action;
      if (
        !Number.isInteger(from) ||
        !Number.isInteger(to) ||
        from === to ||
        from < 0 ||
        from >= state.photos.length ||
        to < 0 ||
        to >= state.photos.length
      ) {
        return state;
      }
      const photos = [...state.photos];
      const [moved] = photos.splice(from, 1);
      if (!moved) return state;
      photos.splice(to, 0, moved);
      return { ...state, photos };
    }
    case 'updatePhoto': {
      const { id, uri, originalUri, cropRatio } = action;
      return {
        ...state,
        photos: state.photos.map((photo) =>
          photo.id === id
            ? {
                ...photo,
                uri: uri ?? photo.uri,
                originalUri: originalUri ?? photo.originalUri,
                cropRatio: cropRatio ?? photo.cropRatio,
              }
            : photo,
        ),
      };
    }
    case 'setLocation':
      return { ...state, location: action.location };
    case 'setPetName':
      return { ...state, petName: action.value.slice(0, MAX_PET_NAME) };
    case 'setBreedId':
      return { ...state, breedId: action.breedId };
    case 'setSex':
      return { ...state, sex: action.sex };
    case 'toggleColor':
      return { ...state, colorIds: toggleColorId(state.colorIds, action.colorId) };
    case 'setEventAt':
      return { ...state, eventAt: action.eventAt };
    case 'setMarks':
      return { ...state, marks: action.value.slice(0, MAX_MARKS) };
    case 'setDescription':
      return { ...state, description: action.value.slice(0, MAX_DESCRIPTION) };
    case 'setMicrochip':
      return { ...state, microchip: action.value.slice(0, MAX_MICROCHIP) };
    case 'setReward':
      return {
        ...state,
        reward: getRewardDigits(action.value),
      };
    case 'setContact': {
      const previous = state.contacts[action.field];
      let value =
        action.field === 'telegram'
          ? formatTelegramInput(action.value)
          : formatPhoneInput(action.value);
      if (action.field !== 'telegram' && previous === '+7' && action.value.trim() === '+') {
        value = '';
      }
      return {
        ...state,
        contacts: { ...state.contacts, [action.field]: value },
      };
    }
    case 'fillContactsFromProfile':
      return { ...state, contacts: { ...LOST_DEMO_CONTACTS } };
  }
}

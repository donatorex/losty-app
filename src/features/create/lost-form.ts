import type { PostSex, Species } from '@/features/posts/sample-posts';
import {
  addPhotosToList,
  DEMO_CONTACTS,
  formatContactField,
  MAX_COLORS,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
  MAX_PET_NAME,
  MAX_PHOTOS,
  removePhotoFromList,
  reorderPhotoList,
  resetIncompatibleBreed,
  toggleColorId,
  updatePhotoInList,
} from '@/features/create/form-model';
import type {
  CreateFormContacts,
  CreateFormLocation,
  CreateFormPhoto,
} from '@/features/create/form-model';

export { MAX_TELEGRAM_LENGTH, MIN_TELEGRAM_LENGTH } from '@/features/create/telegram';
export {
  MAX_COLORS,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
  MAX_PET_NAME,
  MAX_PHOTOS,
  toggleColorId,
};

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

export type LostFormPhoto = CreateFormPhoto;
export type LostFormLocation = CreateFormLocation;
export type LostFormContacts = CreateFormContacts;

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

export const MAX_REWARD_DIGITS = 9;

export const LOST_DEMO_CONTACTS = DEMO_CONTACTS;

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

export function lostFormReducer(state: LostFormState, action: LostFormAction): LostFormState {
  switch (action.type) {
    case 'setSpecies': {
      if (state.species === action.species) return state;
      const breedId = resetIncompatibleBreed(state.breedId, action.species);
      return { ...state, species: action.species, breedId };
    }
    case 'addPhotos':
      return {
        ...state,
        photos: addPhotosToList(state.photos, action.photos),
      };
    case 'removePhoto':
      return {
        ...state,
        photos: removePhotoFromList(state.photos, action.id),
      };
    case 'reorderPhotos': {
      const photos = reorderPhotoList(state.photos, action.from, action.to);
      return photos === state.photos ? state : { ...state, photos };
    }
    case 'updatePhoto':
      return {
        ...state,
        photos: updatePhotoInList(state.photos, action.id, action),
      };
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
      const value = formatContactField(action.field, action.value, previous);
      return {
        ...state,
        contacts: { ...state.contacts, [action.field]: value },
      };
    }
    case 'fillContactsFromProfile':
      return { ...state, contacts: { ...DEMO_CONTACTS } };
  }
}

import type { PostSex, Species } from '@/features/posts/sample-posts';
import {
  addPhotosToList,
  DEMO_CONTACTS,
  formatContactField,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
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

export {
  MAX_COLORS,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
  MAX_PHOTOS,
  toggleColorId,
} from '@/features/create/form-model';
export { MAX_TELEGRAM_LENGTH, MIN_TELEGRAM_LENGTH } from '@/features/create/telegram';

export type FoundWizardStep = 'species' | 'photos' | 'map' | 'time' | 'optional' | 'contacts';

export const FOUND_WIZARD_STEPS: readonly FoundWizardStep[] = [
  'species',
  'photos',
  'map',
  'time',
  'optional',
  'contacts',
];

export const FOUND_WIZARD_STEP_COUNT = 6;

export type FoundFormPhoto = CreateFormPhoto;
export type FoundFormLocation = CreateFormLocation;
export type FoundFormContacts = CreateFormContacts;

export type FoundFormState = {
  species: Species | null;
  photos: FoundFormPhoto[];
  location: FoundFormLocation | null;
  breedId: number | null;
  sex: Exclude<PostSex, null> | null;
  colorIds: number[];
  eventAt: string;
  marks: string;
  description: string;
  microchip: string;
  contacts: FoundFormContacts;
};

export const FOUND_DEMO_CONTACTS = DEMO_CONTACTS;

export type FoundFormAction =
  | { type: 'setSpecies'; species: Species }
  | { type: 'addPhotos'; photos: FoundFormPhoto[] }
  | { type: 'removePhoto'; id: string }
  | { type: 'reorderPhotos'; from: number; to: number }
  | {
      type: 'updatePhoto';
      id: string;
      uri?: string;
      originalUri?: string;
      cropRatio?: FoundFormPhoto['cropRatio'];
    }
  | { type: 'setLocation'; location: FoundFormLocation | null }
  | { type: 'setBreedId'; breedId: number | null }
  | { type: 'toggleSex'; sex: Exclude<PostSex, null> }
  | { type: 'toggleColor'; colorId: number }
  | { type: 'setEventAt'; eventAt: string }
  | { type: 'setMarks'; value: string }
  | { type: 'setDescription'; value: string }
  | { type: 'setMicrochip'; value: string }
  | { type: 'setContact'; field: keyof FoundFormContacts; value: string }
  | { type: 'fillContactsFromProfile' };

export function createInitialFoundForm(now: Date = new Date()): FoundFormState {
  return {
    species: null,
    photos: [],
    location: null,
    breedId: null,
    sex: null,
    colorIds: [],
    eventAt: now.toISOString(),
    marks: '',
    description: '',
    microchip: '',
    contacts: { phone: '', whatsapp: '', telegram: '' },
  };
}

export function foundFormReducer(state: FoundFormState, action: FoundFormAction): FoundFormState {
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
    case 'setBreedId':
      return { ...state, breedId: action.breedId };
    case 'toggleSex':
      return { ...state, sex: state.sex === action.sex ? null : action.sex };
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

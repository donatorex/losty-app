import { describe, expect, it } from '@jest/globals';

import type { FoundFormAction, FoundFormPhoto, FoundFormState } from '@/features/create/found-form';
import {
  createInitialFoundForm,
  FOUND_DEMO_CONTACTS,
  FOUND_WIZARD_STEP_COUNT,
  FOUND_WIZARD_STEPS,
  foundFormReducer,
  MAX_COLORS,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
  MAX_PHOTOS,
} from '@/features/create/found-form';

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);

function makePhoto(id: string): FoundFormPhoto {
  return {
    id,
    uri: `file://${id}.jpg`,
    originalUri: `file://${id}-original.jpg`,
    cropRatio: 'original',
  };
}

function stateWith(overrides: Partial<FoundFormState>): FoundFormState {
  return { ...createInitialFoundForm(NOW), ...overrides };
}

describe('found wizard constants', () => {
  it('lists the 6 found steps in order', () => {
    expect(FOUND_WIZARD_STEPS).toEqual([
      'species',
      'photos',
      'map',
      'time',
      'optional',
      'contacts',
    ]);
    expect(FOUND_WIZARD_STEP_COUNT).toBe(6);
    expect(FOUND_WIZARD_STEPS).toHaveLength(FOUND_WIZARD_STEP_COUNT);
  });

  it('exposes the shared field limits', () => {
    expect(MAX_PHOTOS).toBe(5);
    expect(MAX_MARKS).toBe(100);
    expect(MAX_DESCRIPTION).toBe(500);
    expect(MAX_MICROCHIP).toBe(40);
    expect(MAX_COLORS).toBe(3);
  });
});

describe('createInitialFoundForm', () => {
  it('starts empty with current event time and no pet name or reward', () => {
    const state = createInitialFoundForm(NOW);

    expect(state).toEqual({
      species: null,
      photos: [],
      location: null,
      breedId: null,
      sex: null,
      colorIds: [],
      eventAt: NOW.toISOString(),
      marks: '',
      description: '',
      microchip: '',
      contacts: {
        phone: '',
        whatsapp: '',
        telegram: '',
      },
    });
    expect('petName' in state).toBe(false);
    expect('reward' in state).toBe(false);
  });

  it('does not share the contacts object between forms', () => {
    const first = createInitialFoundForm(NOW);
    first.contacts.phone = '+7 (700) 000-00-00';
    first.photos.push(makePhoto('a'));

    const second = createInitialFoundForm(NOW);
    expect(second.contacts.phone).toBe('');
    expect(second.photos).toEqual([]);
    expect(second.contacts).not.toBe(first.contacts);
  });
});

describe('foundFormReducer setSpecies', () => {
  it('keeps the breed when the species is unchanged', () => {
    const state = stateWith({ species: 'cat', breedId: 2 });
    const next = foundFormReducer(state, { type: 'setSpecies', species: 'cat' });

    expect(next.species).toBe('cat');
    expect(next.breedId).toBe(2);
  });

  it('resets an incompatible breed when the species changes', () => {
    const cat = stateWith({ species: 'cat', breedId: 2 });
    const dog = foundFormReducer(cat, { type: 'setSpecies', species: 'dog' });

    expect(dog.species).toBe('dog');
    expect(dog.breedId).toBeNull();

    const dogWithBreed = stateWith({ species: 'dog', breedId: 14 });
    const catAfterDog = foundFormReducer(dogWithBreed, { type: 'setSpecies', species: 'cat' });

    expect(catAfterDog.breedId).toBeNull();
  });

  it('keeps null and compatible breeds on species change', () => {
    const empty = createInitialFoundForm(NOW);
    const cat = foundFormReducer(empty, { type: 'setSpecies', species: 'cat' });

    expect(cat.breedId).toBeNull();

    const withCatBreed = stateWith({ species: null, breedId: 2 });
    const switched = foundFormReducer(withCatBreed, { type: 'setSpecies', species: 'cat' });

    expect(switched.breedId).toBe(2);
  });
});

describe('foundFormReducer photos', () => {
  it('appends photos and caps the list at 5 without mutating the input', () => {
    const first = [makePhoto('a'), makePhoto('b'), makePhoto('c')];
    const state = foundFormReducer(createInitialFoundForm(NOW), {
      type: 'addPhotos',
      photos: first,
    });
    const next = foundFormReducer(state, {
      type: 'addPhotos',
      photos: [makePhoto('d'), makePhoto('e'), makePhoto('f')],
    });

    expect(next.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(state.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
    expect(first.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
  });

  it('removes, reorders and updates photos', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b'), makePhoto('c')],
    });

    expect(
      foundFormReducer(state, { type: 'removePhoto', id: 'b' }).photos.map((p) => p.id),
    ).toEqual(['a', 'c']);
    expect(
      foundFormReducer(state, { type: 'reorderPhotos', from: 0, to: 2 }).photos.map((p) => p.id),
    ).toEqual(['b', 'c', 'a']);
    expect(
      foundFormReducer(state, { type: 'reorderPhotos', from: 0, to: 5 }).photos.map((p) => p.id),
    ).toEqual(['a', 'b', 'c']);
    expect(
      foundFormReducer(state, {
        type: 'updatePhoto',
        id: 'a',
        uri: 'file://a-cropped.jpg',
        cropRatio: '4:5',
      }).photos[0],
    ).toEqual({
      id: 'a',
      uri: 'file://a-cropped.jpg',
      originalUri: 'file://a-original.jpg',
      cropRatio: '4:5',
    });
  });
});

describe('foundFormReducer fields', () => {
  it('sets the location, nullable breed and event time', () => {
    let state = createInitialFoundForm(NOW);
    state = foundFormReducer(state, { type: 'setBreedId', breedId: 2 });
    state = foundFormReducer(state, { type: 'setBreedId', breedId: null });
    state = foundFormReducer(state, {
      type: 'setLocation',
      location: { lng: 76.9551, lat: 43.2328 },
    });
    const eventAt = new Date(2026, 11, 20, 9, 15, 0, 0).toISOString();
    state = foundFormReducer(state, { type: 'setEventAt', eventAt });

    expect(state.breedId).toBeNull();
    expect(state.location).toEqual({ lng: 76.9551, lat: 43.2328 });
    expect(state.eventAt).toBe(eventAt);
  });

  it('toggles sex and allows clearing it with a repeat tap', () => {
    let state = createInitialFoundForm(NOW);
    state = foundFormReducer(state, { type: 'toggleSex', sex: 'male' });
    expect(state.sex).toBe('male');

    state = foundFormReducer(state, { type: 'toggleSex', sex: 'female' });
    expect(state.sex).toBe('female');

    state = foundFormReducer(state, { type: 'toggleSex', sex: 'female' });
    expect(state.sex).toBeNull();
  });

  it('toggles 0–3 colors', () => {
    let state = createInitialFoundForm(NOW);
    state = foundFormReducer(state, { type: 'toggleColor', colorId: 1 });
    state = foundFormReducer(state, { type: 'toggleColor', colorId: 2 });
    state = foundFormReducer(state, { type: 'toggleColor', colorId: 3 });
    state = foundFormReducer(state, { type: 'toggleColor', colorId: 4 });
    expect(state.colorIds).toEqual([1, 2, 3]);

    state = foundFormReducer(state, { type: 'toggleColor', colorId: 2 });
    expect(state.colorIds).toEqual([1, 3]);
  });

  it('slices text fields to their limits', () => {
    let state = createInitialFoundForm(NOW);
    state = foundFormReducer(state, { type: 'setMarks', value: 'м'.repeat(110) });
    state = foundFormReducer(state, { type: 'setDescription', value: 'о'.repeat(510) });
    state = foundFormReducer(state, { type: 'setMicrochip', value: '1'.repeat(60) });

    expect(state.marks).toHaveLength(MAX_MARKS);
    expect(state.description).toHaveLength(MAX_DESCRIPTION);
    expect(state.microchip).toHaveLength(MAX_MICROCHIP);
  });

  it('keeps marks and description at the limit and drops one extra character', () => {
    const marks = 'м'.repeat(100);
    const description = 'о'.repeat(500);

    expect(
      foundFormReducer(createInitialFoundForm(NOW), { type: 'setMarks', value: marks }).marks,
    ).toBe(marks);
    expect(
      foundFormReducer(createInitialFoundForm(NOW), { type: 'setMarks', value: `${marks}м` }).marks,
    ).toBe(marks);

    expect(
      foundFormReducer(createInitialFoundForm(NOW), { type: 'setDescription', value: description })
        .description,
    ).toBe(description);
    expect(
      foundFormReducer(createInitialFoundForm(NOW), {
        type: 'setDescription',
        value: `${description}о`,
      }).description,
    ).toBe(description);
  });
});

describe('foundFormReducer contacts', () => {
  it('formats phone, WhatsApp and Telegram', () => {
    let state = createInitialFoundForm(NOW);
    state = foundFormReducer(state, {
      type: 'setContact',
      field: 'phone',
      value: '+77783894582',
    });
    state = foundFormReducer(state, {
      type: 'setContact',
      field: 'whatsapp',
      value: '87783894582',
    });
    state = foundFormReducer(state, {
      type: 'setContact',
      field: 'telegram',
      value: '  @@aigul _k ',
    });

    expect(state.contacts.phone).toBe('+7 (778) 389-45-82');
    expect(state.contacts.whatsapp).toBe('+7 (778) 389-45-82');
    expect(state.contacts.telegram).toBe('@aigul_k');
  });

  it('fills contacts from the demo profile using a fresh copy', () => {
    const state = createInitialFoundForm(NOW);
    expect(state.contacts).toEqual({ phone: '', whatsapp: '', telegram: '' });

    const filled = foundFormReducer(state, { type: 'fillContactsFromProfile' });
    expect(filled.contacts).toEqual(FOUND_DEMO_CONTACTS);
    expect(filled.contacts).not.toBe(FOUND_DEMO_CONTACTS);

    filled.contacts.phone = 'changed';
    expect(FOUND_DEMO_CONTACTS.phone).toBe('+7 (777) 123-45-67');
  });
});

describe('foundFormReducer immutability', () => {
  it('never mutates the previous state', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b')],
      colorIds: [1, 2],
    });
    const snapshot = JSON.stringify(state);
    const actions: FoundFormAction[] = [
      { type: 'addPhotos', photos: [makePhoto('c')] },
      { type: 'removePhoto', id: 'a' },
      { type: 'reorderPhotos', from: 0, to: 1 },
      { type: 'updatePhoto', id: 'a', uri: 'file://changed.jpg' },
      { type: 'toggleColor', colorId: 3 },
      { type: 'toggleSex', sex: 'male' },
      { type: 'setBreedId', breedId: 2 },
      { type: 'setSpecies', species: 'dog' },
      { type: 'setLocation', location: { lng: 76.9, lat: 43.2 } },
      { type: 'setContact', field: 'phone', value: '+77783894582' },
      { type: 'fillContactsFromProfile' },
    ];

    for (const action of actions) {
      foundFormReducer(state, action);
    }

    expect(JSON.stringify(state)).toBe(snapshot);
  });
});

import { describe, expect, it } from '@jest/globals';

import type { LostFormAction, LostFormPhoto, LostFormState } from '@/features/create/lost-form';
import {
  createInitialLostForm,
  formatRewardValue,
  LOST_DEMO_CONTACTS,
  LOST_WIZARD_STEP_COUNT,
  LOST_WIZARD_STEPS,
  lostFormReducer,
  MAX_COLORS,
  MAX_DESCRIPTION,
  MAX_MARKS,
  MAX_MICROCHIP,
  MAX_PET_NAME,
  MAX_PHOTOS,
  MAX_REWARD_DIGITS,
  MAX_TELEGRAM_LENGTH,
  MIN_TELEGRAM_LENGTH,
  toggleColorId,
} from '@/features/create/lost-form';

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);

function makePhoto(id: string): LostFormPhoto {
  return {
    id,
    uri: `file://${id}.jpg`,
    originalUri: `file://${id}-original.jpg`,
    cropRatio: 'original',
  };
}

function stateWith(overrides: Partial<LostFormState>): LostFormState {
  return { ...createInitialLostForm(NOW), ...overrides };
}

describe('lost wizard constants', () => {
  it('lists the 7 lost steps in order', () => {
    expect(LOST_WIZARD_STEPS).toEqual([
      'species',
      'photos',
      'map',
      'petName',
      'required',
      'optional',
      'contacts',
    ]);
    expect(LOST_WIZARD_STEP_COUNT).toBe(7);
    expect(LOST_WIZARD_STEPS).toHaveLength(LOST_WIZARD_STEP_COUNT);
  });

  it('exposes the field limits', () => {
    expect(MAX_PHOTOS).toBe(5);
    expect(MAX_PET_NAME).toBe(27);
    expect(MAX_MARKS).toBe(100);
    expect(MAX_DESCRIPTION).toBe(500);
    expect(MAX_MICROCHIP).toBe(40);
    expect(MAX_REWARD_DIGITS).toBe(9);
    expect(MAX_COLORS).toBe(3);
    expect(MIN_TELEGRAM_LENGTH).toBe(2);
    expect(MAX_TELEGRAM_LENGTH).toBe(32);
  });
});

describe('createInitialLostForm', () => {
  it('starts with empty contacts and the provided event timestamp', () => {
    const state = createInitialLostForm(NOW);

    expect(state).toEqual({
      species: null,
      photos: [],
      location: null,
      petName: '',
      breedId: null,
      sex: null,
      colorIds: [],
      eventAt: NOW.toISOString(),
      marks: '',
      description: '',
      microchip: '',
      reward: '',
      contacts: {
        phone: '',
        whatsapp: '',
        telegram: '',
      },
    });
  });

  it('does not share the contacts object between forms', () => {
    const first = createInitialLostForm(NOW);
    first.contacts.phone = '+7 (700) 000-00-00';
    first.photos.push(makePhoto('a'));

    const second = createInitialLostForm(NOW);
    expect(second.contacts.phone).toBe('');
    expect(second.photos).toEqual([]);
    expect(second.contacts).not.toBe(first.contacts);
  });
});

describe('toggleColorId', () => {
  it('adds colors in order', () => {
    expect(toggleColorId([], 1)).toEqual([1]);
    expect(toggleColorId([1, 2], 3)).toEqual([1, 2, 3]);
  });

  it('removes an already selected color', () => {
    expect(toggleColorId([1, 2, 3], 2)).toEqual([1, 3]);
  });

  it('ignores a fourth color and keeps the input untouched', () => {
    const colors = [1, 2, 3];
    const next = toggleColorId(colors, 4);

    expect(next).toEqual([1, 2, 3]);
    expect(colors).toEqual([1, 2, 3]);

    const start = [1];
    expect(toggleColorId(start, 2)).toEqual([1, 2]);
    expect(start).toEqual([1]);
  });

  it('allows picking another color after freeing a slot', () => {
    const removed = toggleColorId([1, 2, 3], 2);

    expect(toggleColorId(removed, 4)).toEqual([1, 3, 4]);
  });
});

describe('lostFormReducer setSpecies', () => {
  it('keeps the breed when the species is unchanged', () => {
    const state = stateWith({ species: 'cat', breedId: 2 });
    const next = lostFormReducer(state, { type: 'setSpecies', species: 'cat' });

    expect(next.species).toBe('cat');
    expect(next.breedId).toBe(2);
  });

  it('resets an incompatible breed when the species changes', () => {
    const cat = stateWith({ species: 'cat', breedId: 2 });
    const dog = lostFormReducer(cat, { type: 'setSpecies', species: 'dog' });

    expect(dog.species).toBe('dog');
    expect(dog.breedId).toBeNull();

    const dogWithBreed = stateWith({ species: 'dog', breedId: 14 });
    const catAfterDog = lostFormReducer(dogWithBreed, { type: 'setSpecies', species: 'cat' });

    expect(catAfterDog.breedId).toBeNull();
  });

  it('keeps null and compatible breeds on species change', () => {
    const empty = createInitialLostForm(NOW);
    const cat = lostFormReducer(empty, { type: 'setSpecies', species: 'cat' });

    expect(cat.breedId).toBeNull();

    const withCatBreed = stateWith({ species: null, breedId: 2 });
    const switched = lostFormReducer(withCatBreed, { type: 'setSpecies', species: 'cat' });

    expect(switched.breedId).toBe(2);
  });

  it('resets unknown breed ids when the species changes', () => {
    const state = stateWith({ species: 'cat', breedId: 999 });
    const next = lostFormReducer(state, { type: 'setSpecies', species: 'dog' });

    expect(next.breedId).toBeNull();
  });
});

describe('lostFormReducer photos', () => {
  it('appends photos and caps the list at 5 without mutating the input', () => {
    const first = [makePhoto('a'), makePhoto('b'), makePhoto('c')];
    const state = lostFormReducer(createInitialLostForm(NOW), {
      type: 'addPhotos',
      photos: first,
    });
    const next = lostFormReducer(state, {
      type: 'addPhotos',
      photos: [makePhoto('d'), makePhoto('e'), makePhoto('f')],
    });

    expect(next.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(state.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
    expect(first.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
  });

  it('removes a photo by id and leaves the original state untouched', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b'), makePhoto('c')],
    });
    const next = lostFormReducer(state, { type: 'removePhoto', id: 'b' });

    expect(next.photos.map((photo) => photo.id)).toEqual(['a', 'c']);
    expect(state.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
  });

  it('reorders photos by moving one item', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b'), makePhoto('c'), makePhoto('d')],
    });

    expect(
      lostFormReducer(state, { type: 'reorderPhotos', from: 0, to: 3 }).photos.map((p) => p.id),
    ).toEqual(['b', 'c', 'd', 'a']);
    expect(
      lostFormReducer(state, { type: 'reorderPhotos', from: 3, to: 1 }).photos.map((p) => p.id),
    ).toEqual(['a', 'd', 'b', 'c']);
    expect(state.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('ignores invalid reorder operations', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b'), makePhoto('c')],
    });
    const invalid: { from: number; to: number }[] = [
      { from: 1, to: 1 },
      { from: -1, to: 0 },
      { from: 0, to: 3 },
      { from: 3, to: 0 },
      { from: 0, to: -1 },
      { from: 0.5, to: 1 },
    ];

    for (const { from, to } of invalid) {
      const next = lostFormReducer(state, { type: 'reorderPhotos', from, to });
      expect(next.photos.map((photo) => photo.id)).toEqual(['a', 'b', 'c']);
    }
  });

  it('updates fields of an existing photo only', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b')],
    });
    const updated = lostFormReducer(state, {
      type: 'updatePhoto',
      id: 'a',
      uri: 'file://a-cropped.jpg',
      cropRatio: '4:5',
    });

    expect(updated.photos[0]).toEqual({
      id: 'a',
      uri: 'file://a-cropped.jpg',
      originalUri: 'file://a-original.jpg',
      cropRatio: '4:5',
    });
    expect(updated.photos[1]).toEqual(makePhoto('b'));
    expect(state.photos[0]).toEqual(makePhoto('a'));

    const originalUpdated = lostFormReducer(state, {
      type: 'updatePhoto',
      id: 'b',
      originalUri: 'file://b-new-original.jpg',
    });
    expect(originalUpdated.photos[1]).toEqual({
      ...makePhoto('b'),
      originalUri: 'file://b-new-original.jpg',
    });

    const missing = lostFormReducer(state, {
      type: 'updatePhoto',
      id: 'missing',
      cropRatio: '5:4',
    });
    expect(missing.photos).toEqual(state.photos);
  });
});

describe('lostFormReducer fields', () => {
  it('sets and clears the location', () => {
    const withLocation = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setLocation',
      location: { lng: 76.9551, lat: 43.2328 },
    });
    expect(withLocation.location).toEqual({ lng: 76.9551, lat: 43.2328 });

    const cleared = lostFormReducer(withLocation, { type: 'setLocation', location: null });
    expect(cleared.location).toBeNull();
  });

  it('sets breed, sex and event time', () => {
    let state = createInitialLostForm(NOW);
    state = lostFormReducer(state, { type: 'setBreedId', breedId: 2 });
    state = lostFormReducer(state, { type: 'setSex', sex: 'male' });
    const eventAt = new Date(2026, 11, 20, 9, 15, 0, 0).toISOString();
    state = lostFormReducer(state, { type: 'setEventAt', eventAt });

    expect(state.breedId).toBe(2);
    expect(state.sex).toBe('male');
    expect(state.eventAt).toBe(eventAt);

    state = lostFormReducer(state, { type: 'setSex', sex: null });
    expect(state.sex).toBeNull();
  });

  it('toggles colors with the 3-color cap', () => {
    let state = createInitialLostForm(NOW);
    state = lostFormReducer(state, { type: 'toggleColor', colorId: 1 });
    state = lostFormReducer(state, { type: 'toggleColor', colorId: 2 });
    state = lostFormReducer(state, { type: 'toggleColor', colorId: 3 });
    expect(state.colorIds).toEqual([1, 2, 3]);

    state = lostFormReducer(state, { type: 'toggleColor', colorId: 4 });
    expect(state.colorIds).toEqual([1, 2, 3]);

    state = lostFormReducer(state, { type: 'toggleColor', colorId: 2 });
    expect(state.colorIds).toEqual([1, 3]);

    state = lostFormReducer(state, { type: 'toggleColor', colorId: 8 });
    expect(state.colorIds).toEqual([1, 3, 8]);
  });

  it('slices text fields to their limits', () => {
    let state = createInitialLostForm(NOW);
    state = lostFormReducer(state, { type: 'setPetName', value: 'а'.repeat(30) });
    state = lostFormReducer(state, { type: 'setMarks', value: 'м'.repeat(110) });
    state = lostFormReducer(state, { type: 'setDescription', value: 'о'.repeat(510) });
    state = lostFormReducer(state, { type: 'setMicrochip', value: '1'.repeat(60) });

    expect(state.petName).toHaveLength(MAX_PET_NAME);
    expect(state.marks).toHaveLength(MAX_MARKS);
    expect(state.description).toHaveLength(MAX_DESCRIPTION);
    expect(state.microchip).toHaveLength(MAX_MICROCHIP);

    const short = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setPetName',
      value: 'Бусинка',
    });
    expect(short.petName).toBe('Бусинка');
  });

  it('keeps pet name, marks and description at the limit and drops one extra character', () => {
    const petName = 'а'.repeat(27);
    const marks = 'м'.repeat(100);
    const description = 'о'.repeat(500);

    const atLimit = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setPetName',
      value: petName,
    });
    expect(atLimit.petName).toBe(petName);
    expect(
      lostFormReducer(createInitialLostForm(NOW), { type: 'setPetName', value: `${petName}я` })
        .petName,
    ).toBe(petName);

    const marksAtLimit = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setMarks',
      value: marks,
    });
    expect(marksAtLimit.marks).toBe(marks);
    expect(
      lostFormReducer(createInitialLostForm(NOW), { type: 'setMarks', value: `${marks}м` }).marks,
    ).toBe(marks);

    const descriptionAtLimit = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setDescription',
      value: description,
    });
    expect(descriptionAtLimit.description).toBe(description);
    expect(
      lostFormReducer(createInitialLostForm(NOW), {
        type: 'setDescription',
        value: `${description}о`,
      }).description,
    ).toBe(description);
  });

  it('formats reward by thousands groups without decimals', () => {
    expect(formatRewardValue('')).toBe('');
    expect(formatRewardValue('50000')).toBe('50 000');
    expect(formatRewardValue('1234')).toBe('1 234');
    expect(formatRewardValue('999999999')).toBe('999 999 999');
    expect(formatRewardValue('12 345,50')).toBe('12 345');
    expect(formatRewardValue('12,345.50')).toBe('12');
  });

  it('keeps only digits in reward and slices to 9 digits', () => {
    let state = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setReward',
      value: ' 12 345 ₸abc ',
    });
    expect(state.reward).toBe('12345');

    state = lostFormReducer(state, { type: 'setReward', value: '1234567890123' });
    expect(state.reward).toBe('123456789');

    state = lostFormReducer(state, { type: 'setReward', value: 'abc' });
    expect(state.reward).toBe('');

    state = lostFormReducer(state, { type: 'setReward', value: '0' });
    expect(state.reward).toBe('0');
  });
});

describe('lostFormReducer contacts', () => {
  it('formats phone, whatsapp and telegram as the user types', () => {
    let state = createInitialLostForm(NOW);
    state = lostFormReducer(state, {
      type: 'setContact',
      field: 'phone',
      value: '+77783894582',
    });
    expect(state.contacts.phone).toBe('+7 (778) 389-45-82');
    expect(state.contacts.whatsapp).toBe('');

    state = lostFormReducer(state, {
      type: 'setContact',
      field: 'whatsapp',
      value: '87783894582',
    });
    expect(state.contacts.whatsapp).toBe('+7 (778) 389-45-82');

    state = lostFormReducer(state, {
      type: 'setContact',
      field: 'telegram',
      value: '  @@aigul _k ',
    });
    expect(state.contacts.telegram).toBe('@aigul_k');

    state = lostFormReducer(state, {
      type: 'setContact',
      field: 'telegram',
      value: '',
    });
    expect(state.contacts.telegram).toBe('');

    state = lostFormReducer(state, {
      type: 'setContact',
      field: 'phone',
      value: '+',
    });
    expect(state.contacts.phone).toBe('+');
  });

  it('formats all documented phone examples digit by digit', () => {
    const sequences = ['+77783894582', '87783894582', '7783894582'];

    for (const sequence of sequences) {
      let state = createInitialLostForm(NOW);
      state = { ...state, contacts: { ...state.contacts, phone: '' } };

      for (const char of sequence) {
        state = lostFormReducer(state, {
          type: 'setContact',
          field: 'phone',
          value: `${state.contacts.phone}${char}`,
        });
      }

      expect(state.contacts.phone).toBe('+7 (778) 389-45-82');
    }
  });

  it('clears phone and whatsapp back to empty with backspace', () => {
    for (const field of ['phone', 'whatsapp'] as const) {
      let state = createInitialLostForm(NOW);
      state = {
        ...state,
        contacts: { ...state.contacts, [field]: '+7 (778) 389-45-82' },
      };

      while (state.contacts[field]) {
        state = lostFormReducer(state, {
          type: 'setContact',
          field,
          value: state.contacts[field].slice(0, -1),
        });
      }

      expect(state.contacts[field]).toBe('');
    }
  });

  it('clears the prefix once the field is only +7 and the user deletes it', () => {
    let state = createInitialLostForm(NOW);
    state = { ...state, contacts: { ...state.contacts, phone: '' } };
    state = lostFormReducer(state, { type: 'setContact', field: 'phone', value: '+' });
    state = lostFormReducer(state, { type: 'setContact', field: 'phone', value: '+7' });
    expect(state.contacts.phone).toBe('+7');
    state = lostFormReducer(state, { type: 'setContact', field: 'phone', value: '+' });
    expect(state.contacts.phone).toBe('');
  });

  it('formats Telegram without duplicate @ signs', () => {
    const state = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setContact',
      field: 'telegram',
      value: '@aigul@k',
    });

    expect(state.contacts.telegram).toBe('@aigulk');
  });

  it('keeps a long Telegram value so validation can reject it on publish', () => {
    const longTelegram = `@${'a'.repeat(33)}`;
    const state = lostFormReducer(createInitialLostForm(NOW), {
      type: 'setContact',
      field: 'telegram',
      value: longTelegram,
    });

    expect(state.contacts.telegram).toBe(longTelegram);
  });

  it('fills contacts from the demo profile using a fresh copy', () => {
    let state = createInitialLostForm(NOW);
    expect(state.contacts).toEqual({ phone: '', whatsapp: '', telegram: '' });

    const filled = lostFormReducer(state, { type: 'fillContactsFromProfile' });
    expect(filled.contacts).toEqual(LOST_DEMO_CONTACTS);
    expect(filled.contacts).not.toBe(LOST_DEMO_CONTACTS);

    filled.contacts.phone = 'changed';
    expect(LOST_DEMO_CONTACTS.phone).toBe('+7 (777) 123-45-67');
    expect(createInitialLostForm(NOW).contacts.phone).toBe('');
  });
});

describe('lostFormReducer immutability', () => {
  it('never mutates the previous state', () => {
    const state = stateWith({
      photos: [makePhoto('a'), makePhoto('b')],
      colorIds: [1, 2],
    });
    const snapshot = JSON.stringify(state);
    const actions: LostFormAction[] = [
      { type: 'addPhotos', photos: [makePhoto('c')] },
      { type: 'removePhoto', id: 'a' },
      { type: 'reorderPhotos', from: 0, to: 1 },
      { type: 'updatePhoto', id: 'a', uri: 'file://changed.jpg' },
      { type: 'toggleColor', colorId: 3 },
      { type: 'setSpecies', species: 'dog' },
      { type: 'setLocation', location: { lng: 76.9, lat: 43.2 } },
      { type: 'setContact', field: 'phone', value: '+77783894582' },
      { type: 'fillContactsFromProfile' },
    ];

    for (const action of actions) {
      lostFormReducer(state, action);
    }

    expect(JSON.stringify(state)).toBe(snapshot);
  });
});

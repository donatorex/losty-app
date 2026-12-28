import { describe, expect, it } from '@jest/globals';

import type { LostFormState } from '@/features/create/lost-form';
import { createInitialLostForm } from '@/features/create/lost-form';
import type { FoundFormState } from '@/features/create/found-form';
import { createInitialFoundForm } from '@/features/create/found-form';
import { UNSPECIFIED_BREED } from '@/features/posts/local-posts';
import { buildFoundPostDraft, buildLostPostDraft, normalizePostContacts } from './publish-post';

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const PAST = new Date(2026, 11, 21, 10, 30, 0, 0).toISOString();

function lostState(overrides: Partial<LostFormState> = {}): LostFormState {
  return {
    ...createInitialLostForm(NOW),
    species: 'cat',
    photos: [
      {
        id: 'photo-1',
        uri: 'file:///photo-1.jpg',
        originalUri: 'file:///photo-original.jpg',
        cropRatio: '4:5',
      },
    ],
    location: { lng: 76.95, lat: 43.25 },
    petName: '  Бусинка ',
    breedId: 2,
    sex: 'female',
    colorIds: [5, 7],
    eventAt: PAST,
    marks: '  белое пятно ',
    description: '  потерялась у дома  ',
    microchip: '  ',
    reward: '50 000',
    contacts: {
      phone: '+7 (777) 123-45-67',
      whatsapp: '+7 (777) 123-45-67',
      telegram: '@donatorex',
    },
    ...overrides,
  };
}

function foundState(overrides: Partial<FoundFormState> = {}): FoundFormState {
  return {
    ...createInitialFoundForm(NOW),
    species: 'dog',
    photos: [
      {
        id: 'photo-1',
        uri: 'file:///photo-1.jpg',
        originalUri: 'file:///photo-original.jpg',
        cropRatio: 'original',
      },
    ],
    location: { lng: 76.95, lat: 43.25 },
    eventAt: PAST,
    ...overrides,
  };
}

describe('normalizePostContacts', () => {
  it('formats phone, whatsapp digits and telegram username', () => {
    expect(
      normalizePostContacts({
        phone: ' +7 (777) 123-45-67 ',
        whatsapp: '+7 (777) 123-45-67',
        telegram: ' @donatorex ',
      }),
    ).toEqual({
      phone: '+7 (777) 123-45-67',
      whatsapp: '77771234567',
      telegram: 'donatorex',
    });
  });

  it('omits empty contact fields', () => {
    expect(normalizePostContacts({ phone: '', whatsapp: ' ', telegram: '' })).toEqual({});
  });
});

describe('buildLostPostDraft', () => {
  it('maps the lost form into a local post draft', () => {
    const draft = buildLostPostDraft(lostState());

    expect(draft).toMatchObject({
      kind: 'lost',
      species: 'cat',
      sex: 'female',
      petName: 'Бусинка',
      breedId: 2,
      breed: 'Британская короткошёрстная',
      colorIds: [5, 7],
      eventAt: PAST,
      lng: 76.95,
      lat: 43.25,
      description: 'потерялась у дома',
      marks: 'белое пятно',
      microchip: null,
      rewardKzt: 50000,
      eventTimezone: 'Asia/Almaty',
      photoUris: ['file:///photo-1.jpg'],
      contacts: {
        phone: '+7 (777) 123-45-67',
        whatsapp: '77771234567',
        telegram: 'donatorex',
      },
    });
    expect(draft.distanceMeters).toBeGreaterThan(0);
  });

  it('keeps zero reward and empty contacts as empty values', () => {
    const draft = buildLostPostDraft(
      lostState({
        reward: '0',
        contacts: { phone: '', whatsapp: '', telegram: '' },
      }),
    );

    expect(draft.rewardKzt).toBe(0);
    expect(draft.contacts).toEqual({});
  });

  it('rejects a missing location or species', () => {
    expect(() => buildLostPostDraft(lostState({ location: null }))).toThrow('location');
    expect(() => buildLostPostDraft(lostState({ species: null }))).toThrow('species');
  });
});

describe('buildFoundPostDraft', () => {
  it('maps the found form without pet name, reward or optional fields', () => {
    const draft = buildFoundPostDraft(foundState());

    expect(draft).toMatchObject({
      kind: 'found',
      species: 'dog',
      sex: null,
      petName: null,
      breedId: null,
      breed: UNSPECIFIED_BREED,
      colorIds: [],
      description: '',
      marks: null,
      microchip: null,
      rewardKzt: null,
      contacts: {},
      eventTimezone: 'Asia/Almaty',
    });
  });

  it('keeps optional breed, sex, colors and contacts when provided', () => {
    const draft = buildFoundPostDraft(
      foundState({
        breedId: 14,
        sex: 'male',
        colorIds: [1, 6],
        contacts: { phone: '', whatsapp: '', telegram: 'donatorex' },
      }),
    );

    expect(draft.breed).toBe('Немецкая овчарка');
    expect(draft.sex).toBe('male');
    expect(draft.colorIds).toEqual([1, 6]);
    expect(draft.contacts).toEqual({ telegram: 'donatorex' });
  });
});

import { describe, expect, it } from '@jest/globals';

import type { LostFormContacts, LostFormState } from '@/features/create/lost-form';
import { createInitialLostForm } from '@/features/create/lost-form';
import { validateContacts, validateStep } from '@/features/create/validation';

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const PAST = new Date(2026, 11, 22, 11, 30, 0, 0).toISOString();
const FUTURE = new Date(2026, 11, 22, 12, 30, 0, 0).toISOString();

const EMPTY_CONTACTS: LostFormContacts = { phone: '', whatsapp: '', telegram: '' };

const photo = {
  id: 'p1',
  uri: 'file://p1.jpg',
  originalUri: 'file://p1-original.jpg',
  cropRatio: 'original' as const,
};

function makeState(overrides: Partial<LostFormState> = {}): LostFormState {
  return { ...createInitialLostForm(NOW), ...overrides };
}

function requiredState(overrides: Partial<LostFormState> = {}): LostFormState {
  return makeState({
    species: 'cat',
    breedId: 2,
    sex: 'female',
    colorIds: [1],
    eventAt: PAST,
    contacts: EMPTY_CONTACTS,
    ...overrides,
  });
}

describe('validateStep', () => {
  it('requires a species', () => {
    expect(validateStep('species', makeState(), NOW)).toEqual({
      field: 'species',
      message: 'Выберите, кто потерялся',
    });
    expect(validateStep('species', makeState({ species: 'cat' }), NOW)).toBeNull();
  });

  it('requires at least one photo', () => {
    expect(validateStep('photos', makeState(), NOW)).toEqual({
      field: 'photos',
      message: 'Добавьте хотя бы одно фото',
    });
    expect(validateStep('photos', makeState({ photos: [photo] }), NOW)).toBeNull();
  });

  it('does not require a saved location on the map step', () => {
    expect(validateStep('map', makeState(), NOW)).toBeNull();
  });

  it('requires a non-empty pet name', () => {
    const error = { field: 'petName', message: 'Напишите кличку питомца' };

    expect(validateStep('petName', makeState(), NOW)).toEqual(error);
    expect(validateStep('petName', makeState({ petName: '   ' }), NOW)).toEqual(error);
    expect(validateStep('petName', makeState({ petName: 'Бусинка' }), NOW)).toBeNull();
  });

  it('checks required fields in order: breed, sex, colors, time', () => {
    const breed = { field: 'breed', message: 'Выберите породу' };
    const sex = { field: 'sex', message: 'Укажите пол' };
    const colors = { field: 'colors', message: 'Выберите хотя бы один окрас' };

    expect(validateStep('required', requiredState({ breedId: null }), NOW)).toEqual(breed);
    expect(validateStep('required', requiredState({ breedId: null, sex: null }), NOW)).toEqual(
      breed,
    );
    expect(validateStep('required', requiredState({ sex: null }), NOW)).toEqual(sex);
    expect(validateStep('required', requiredState({ sex: null, colorIds: [] }), NOW)).toEqual(sex);
    expect(validateStep('required', requiredState({ colorIds: [] }), NOW)).toEqual(colors);
    expect(validateStep('required', requiredState({ colorIds: [], eventAt: FUTURE }), NOW)).toEqual(
      colors,
    );
  });

  it('validates the event time after the other required fields', () => {
    expect(validateStep('required', requiredState({ eventAt: '' }), NOW)).toEqual({
      field: 'time',
      message: 'Укажите дату и время',
    });
    expect(validateStep('required', requiredState({ eventAt: FUTURE }), NOW)).toEqual({
      field: 'time',
      message: 'Время не может быть в будущем',
    });
    expect(validateStep('required', requiredState(), NOW)).toBeNull();
    expect(validateStep('required', requiredState({ eventAt: NOW.toISOString() }), NOW)).toBeNull();
  });

  it('allows empty optional details', () => {
    expect(validateStep('optional', makeState(), NOW)).toBeNull();
  });

  it('validates contacts on the last step', () => {
    expect(
      validateStep(
        'contacts',
        makeState({ contacts: { phone: '+7 (777) 123-45', whatsapp: '', telegram: '' } }),
        NOW,
      ),
    ).toEqual({
      field: 'contacts',
      message: 'Введите телефон полностью: +7 (777) 000-00-00',
    });
    expect(validateStep('contacts', makeState({ contacts: EMPTY_CONTACTS }), NOW)).toBeNull();
  });
});

describe('validateContacts', () => {
  const valid: LostFormContacts = {
    phone: '+7 (777) 123-45-67',
    whatsapp: '87783894582',
    telegram: '@aigul_k',
  };

  it('allows all contacts to be empty', () => {
    expect(validateContacts(EMPTY_CONTACTS)).toBeNull();
    expect(validateContacts({ phone: '   ', whatsapp: ' ', telegram: '  ' })).toBeNull();
  });

  it('accepts valid contacts', () => {
    expect(validateContacts(valid)).toBeNull();
    expect(validateContacts({ phone: '', whatsapp: '7783894582', telegram: '' })).toBeNull();
    expect(validateContacts({ phone: '', whatsapp: '', telegram: '@ab' })).toBeNull();
    expect(validateContacts({ phone: '', whatsapp: '', telegram: 'aigul_k' })).toBeNull();
  });

  it('rejects an incomplete phone', () => {
    expect(validateContacts({ ...valid, phone: '+7 (777) 123-45' })).toEqual({
      field: 'contacts',
      message: 'Введите телефон полностью: +7 (777) 000-00-00',
    });
    expect(validateContacts({ ...valid, phone: '+' })).toEqual({
      field: 'contacts',
      message: 'Введите телефон полностью: +7 (777) 000-00-00',
    });
  });

  it('rejects an incomplete WhatsApp number', () => {
    expect(validateContacts({ ...valid, whatsapp: '+7 (777) 123-45' })).toEqual({
      field: 'contacts',
      message: 'Введите номер WhatsApp полностью: +7 (777) 000-00-00',
    });
  });

  it('rejects a Telegram username outside 2–32 characters excluding @', () => {
    const lengthError = {
      field: 'contacts',
      message: 'Проверьте Telegram: нужно от 2 до 32 символов',
    };

    expect(validateContacts({ ...valid, telegram: '@' })).toEqual(lengthError);
    expect(validateContacts({ ...valid, telegram: '@a' })).toEqual(lengthError);
    expect(validateContacts({ ...valid, telegram: 'a' })).toEqual(lengthError);
    expect(validateContacts({ ...valid, telegram: `@${'a'.repeat(33)}` })).toEqual(lengthError);
    expect(validateContacts({ ...valid, telegram: 'a'.repeat(33) })).toEqual(lengthError);
  });

  it('rejects a Telegram username with non-English characters', () => {
    for (const telegram of ['@айгуль', '@aigul_к', '@aigul-k', '@aigul😺']) {
      expect(validateContacts({ ...valid, telegram })).toEqual({
        field: 'contacts',
        message: 'Некорректный username Telegram',
      });
    }
  });

  it('accepts the Telegram length boundaries', () => {
    expect(validateContacts({ ...valid, telegram: '@ab' })).toBeNull();
    expect(validateContacts({ ...valid, telegram: `@${'a'.repeat(32)}` })).toBeNull();
    expect(validateContacts({ ...valid, telegram: 'a'.repeat(32) })).toBeNull();
    expect(validateContacts({ ...valid, telegram: '@aigul_2026' })).toBeNull();
  });

  it('prioritizes phone, then WhatsApp, then Telegram', () => {
    const badPhone = '+7 (777) 123-45';
    const badWhatsapp = '+7 (777) 123-45';
    const badTelegram = '@';

    expect(
      validateContacts({ phone: badPhone, whatsapp: badWhatsapp, telegram: badTelegram }),
    ).toEqual({
      field: 'contacts',
      message: 'Введите телефон полностью: +7 (777) 000-00-00',
    });
    expect(
      validateContacts({ phone: valid.phone, whatsapp: badWhatsapp, telegram: badTelegram }),
    ).toEqual({
      field: 'contacts',
      message: 'Введите номер WhatsApp полностью: +7 (777) 000-00-00',
    });
    expect(
      validateContacts({ phone: valid.phone, whatsapp: valid.whatsapp, telegram: badTelegram }),
    ).toEqual({
      field: 'contacts',
      message: 'Проверьте Telegram: нужно от 2 до 32 символов',
    });
  });
});

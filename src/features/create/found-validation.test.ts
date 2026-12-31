import { describe, expect, it } from '@jest/globals';

import type { FoundFormContacts, FoundFormState } from '@/features/create/found-form';
import { createInitialFoundForm } from '@/features/create/found-form';
import { validateFoundStep } from '@/features/create/found-validation';

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const PAST = new Date(2026, 11, 22, 11, 30, 0, 0).toISOString();
const FUTURE = new Date(2026, 11, 22, 12, 30, 0, 0).toISOString();

const EMPTY_CONTACTS: FoundFormContacts = { phone: '', whatsapp: '', telegram: '' };

const photo = {
  id: 'p1',
  uri: 'file://p1.jpg',
  originalUri: 'file://p1-original.jpg',
  cropRatio: 'original' as const,
};

function makeState(overrides: Partial<FoundFormState> = {}): FoundFormState {
  return { ...createInitialFoundForm(NOW), ...overrides };
}

describe('validateFoundStep', () => {
  it('requires a species with the found message', () => {
    expect(validateFoundStep('species', makeState(), NOW)).toEqual({
      field: 'species',
      message: 'Выберите, кого вы нашли',
    });
    expect(validateFoundStep('species', makeState({ species: 'dog' }), NOW)).toBeNull();
  });

  it('requires at least one photo', () => {
    expect(validateFoundStep('photos', makeState(), NOW)).toEqual({
      field: 'photos',
      message: 'Добавьте хотя бы одно фото',
    });
    expect(validateFoundStep('photos', makeState({ photos: [photo] }), NOW)).toBeNull();
  });

  it('does not require a saved location on the map step', () => {
    expect(validateFoundStep('map', makeState(), NOW)).toBeNull();
  });

  it('validates the event time and rejects the future', () => {
    expect(validateFoundStep('time', makeState({ eventAt: '' }), NOW)).toEqual({
      field: 'time',
      message: 'Укажите дату и время',
    });
    expect(validateFoundStep('time', makeState({ eventAt: FUTURE }), NOW)).toEqual({
      field: 'time',
      message: 'Время не может быть в будущем',
    });
    expect(validateFoundStep('time', makeState({ eventAt: PAST }), NOW)).toBeNull();
    expect(validateFoundStep('time', makeState({ eventAt: NOW.toISOString() }), NOW)).toBeNull();
  });

  it('always allows the optional step, even when everything is empty', () => {
    expect(validateFoundStep('optional', makeState(), NOW)).toBeNull();
    expect(
      validateFoundStep('optional', makeState({ species: 'cat', breedId: null, sex: null }), NOW),
    ).toBeNull();
  });

  it('validates contacts on the last step', () => {
    expect(
      validateFoundStep(
        'contacts',
        makeState({ contacts: { phone: '+7 (777) 123-45', whatsapp: '', telegram: '' } }),
        NOW,
      ),
    ).toEqual({
      field: 'contacts',
      message: 'Введите телефон полностью: +7 (777) 000-00-00',
    });
    expect(
      validateFoundStep(
        'contacts',
        makeState({ contacts: { phone: '', whatsapp: '', telegram: '@' } }),
        NOW,
      ),
    ).toEqual({
      field: 'contacts',
      message: 'Проверьте Telegram: нужно от 2 до 32 символов',
    });
    expect(
      validateFoundStep(
        'contacts',
        makeState({ contacts: { phone: '', whatsapp: '', telegram: `@${'a'.repeat(32)}` } }),
        NOW,
      ),
    ).toBeNull();
    expect(
      validateFoundStep(
        'contacts',
        makeState({ contacts: { phone: '', whatsapp: '', telegram: `@${'a'.repeat(33)}` } }),
        NOW,
      ),
    ).toEqual({
      field: 'contacts',
      message: 'Проверьте Telegram: нужно от 2 до 32 символов',
    });
    expect(
      validateFoundStep(
        'contacts',
        makeState({ contacts: { phone: '', whatsapp: '', telegram: '@айгуль' } }),
        NOW,
      ),
    ).toEqual({
      field: 'contacts',
      message: 'Некорректный username Telegram',
    });
    expect(validateFoundStep('contacts', makeState({ contacts: EMPTY_CONTACTS }), NOW)).toBeNull();
  });
});

import type { LostFormContacts, LostFormState, LostWizardStep } from '@/features/create/lost-form';
import { validateEventTime } from '@/features/create/date-time';
import { isCompletePhone } from '@/features/create/phone';
import {
  MAX_TELEGRAM_LENGTH,
  MIN_TELEGRAM_LENGTH,
  validateTelegram,
} from '@/features/create/telegram';

export type LostFieldErrorField =
  'species' | 'photos' | 'petName' | 'breed' | 'sex' | 'colors' | 'time' | 'contacts';

export type LostFieldError = {
  field: LostFieldErrorField;
  message: string;
};

const MESSAGES = {
  species: 'Выберите, кто потерялся',
  photos: 'Добавьте хотя бы одно фото',
  petName: 'Напишите кличку питомца',
  breed: 'Выберите породу',
  sex: 'Укажите пол',
  colors: 'Выберите хотя бы один окрас',
  phone: 'Введите телефон полностью: +7 (777) 000-00-00',
  whatsapp: 'Введите номер WhatsApp полностью: +7 (777) 000-00-00',
  telegram: `Проверьте Telegram: нужно от ${MIN_TELEGRAM_LENGTH} до ${MAX_TELEGRAM_LENGTH} символов`,
  telegramInvalid: 'Некорректный username Telegram',
} as const;

export function validateContacts(contacts: LostFormContacts): LostFieldError | null {
  const phone = contacts.phone.trim();
  const whatsapp = contacts.whatsapp.trim();
  const telegramError = validateTelegram(contacts.telegram);

  if (phone && !isCompletePhone(phone)) {
    return { field: 'contacts', message: MESSAGES.phone };
  }
  if (whatsapp && !isCompletePhone(whatsapp)) {
    return { field: 'contacts', message: MESSAGES.whatsapp };
  }
  if (telegramError === 'charset') {
    return { field: 'contacts', message: MESSAGES.telegramInvalid };
  }
  if (telegramError === 'length') {
    return { field: 'contacts', message: MESSAGES.telegram };
  }
  return null;
}

export function validateStep(
  step: LostWizardStep,
  state: LostFormState,
  now: Date = new Date(),
): LostFieldError | null {
  switch (step) {
    case 'species':
      return state.species === null ? { field: 'species', message: MESSAGES.species } : null;
    case 'photos':
      return state.photos.length === 0 ? { field: 'photos', message: MESSAGES.photos } : null;
    case 'petName':
      return state.petName.trim() === '' ? { field: 'petName', message: MESSAGES.petName } : null;
    case 'required': {
      if (state.breedId === null) {
        return { field: 'breed', message: MESSAGES.breed };
      }
      if (state.sex === null) {
        return { field: 'sex', message: MESSAGES.sex };
      }
      if (state.colorIds.length === 0) {
        return { field: 'colors', message: MESSAGES.colors };
      }
      const timeError = validateEventTime(state.eventAt, now);
      if (timeError) {
        return { field: 'time', message: timeError };
      }
      return null;
    }
    case 'contacts':
      return validateContacts(state.contacts);
    case 'map':
    case 'optional':
      return null;
  }
}

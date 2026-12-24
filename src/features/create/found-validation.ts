import type { FoundFormState, FoundWizardStep } from '@/features/create/found-form';
import { validateEventTime } from '@/features/create/date-time';
import { validateContacts } from '@/features/create/validation';
import type { LostFieldError } from '@/features/create/validation';

const MESSAGES = {
  species: 'Выберите, кого вы нашли',
  photos: 'Добавьте хотя бы одно фото',
} as const;

export function validateFoundStep(
  step: FoundWizardStep,
  state: FoundFormState,
  now: Date = new Date(),
): LostFieldError | null {
  switch (step) {
    case 'species':
      return state.species === null ? { field: 'species', message: MESSAGES.species } : null;
    case 'photos':
      return state.photos.length === 0 ? { field: 'photos', message: MESSAGES.photos } : null;
    case 'time': {
      const timeError = validateEventTime(state.eventAt, now);
      return timeError ? { field: 'time', message: timeError } : null;
    }
    case 'contacts':
      return validateContacts(state.contacts);
    case 'map':
    case 'optional':
      return null;
  }
}

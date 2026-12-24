export const MIN_TELEGRAM_LENGTH = 2;
export const MAX_TELEGRAM_LENGTH = 40;

const TELEGRAM_USERNAME_PATTERN = /^[A-Za-z0-9_]+$/;

export type TelegramValidationError = 'charset' | 'length';

export function formatTelegramInput(raw: string | null | undefined): string {
  const str = String(raw ?? '')
    .replace(/\s+/g, '')
    .replace(/^@+/, '');
  if (!str) return '';
  return `@${str.replace(/@/g, '')}`;
}

export function validateTelegram(value: string): TelegramValidationError | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const username = trimmed.replace(/^@+/, '');
  if (username.length > 0 && !TELEGRAM_USERNAME_PATTERN.test(username)) return 'charset';
  if (username.length < MIN_TELEGRAM_LENGTH || username.length > MAX_TELEGRAM_LENGTH) {
    return 'length';
  }
  return null;
}

export function isValidTelegram(value: string): boolean {
  return validateTelegram(value) === null;
}

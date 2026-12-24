export const MIN_TELEGRAM_LENGTH = 2;
export const MAX_TELEGRAM_LENGTH = 40;

export function formatTelegramInput(raw: string | null | undefined): string {
  const str = String(raw ?? '')
    .replace(/\s+/g, '')
    .replace(/^@+/, '');
  if (!str) return '';
  return `@${str.replace(/@/g, '')}`;
}

export function isValidTelegram(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const username = trimmed.replace(/^@+/, '');
  return username.length >= MIN_TELEGRAM_LENGTH && username.length <= MAX_TELEGRAM_LENGTH;
}

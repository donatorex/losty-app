const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function isValidDate(date: Date): boolean {
  return Number.isFinite(date.getTime());
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (!isValidDate(date)) return '';
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function formatEventTime(iso: string): string {
  const date = new Date(iso);
  if (!isValidDate(date)) return '';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export function formatHumanEventDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (!isValidDate(date)) return '';
  const todayKey = localDateValue(now);
  const key = localDateValue(date);
  const monthName = MONTHS_GEN[date.getMonth()] ?? '';
  if (key === todayKey) return `Сегодня, ${date.getDate()} ${monthName}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (key === localDateValue(yesterday)) return `Вчера, ${date.getDate()} ${monthName}`;
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${monthName}${year}`;
}

export function localDateValue(date: Date): string {
  if (!isValidDate(date)) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function localTimeValue(date: Date): string {
  if (!isValidDate(date)) return '';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseLocalDate(dateKey: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function combineLocalDateTime(dateKey: string, time: string): Date | null {
  const date = parseLocalDate(dateKey);
  if (!date) return null;

  const match = TIME_PATTERN.exec(time);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function isFutureDate(dateKey: string, now: Date = new Date()): boolean {
  const date = parseLocalDate(dateKey);
  if (!date) return false;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return date.getTime() > today.getTime();
}

export function isFutureDateTime(date: Date, now: Date = new Date()): boolean {
  return date.getTime() > now.getTime();
}

export function validateEventTime(eventAt: string, now: Date = new Date()): string | null {
  const date = new Date(eventAt);
  if (!isValidDate(date)) return 'Укажите дату и время';
  if (isFutureDateTime(date, now)) return 'Время не может быть в будущем';
  return null;
}

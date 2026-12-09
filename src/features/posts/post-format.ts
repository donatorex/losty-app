import type { PostSex, PostSummary } from './sample-posts';

type TitleInput = Pick<PostSummary, 'kind' | 'species' | 'sex'>;
type MetaInput = Pick<PostSummary, 'eventAt' | 'distanceMeters'>;

const DAY_MS = 86_400_000;

export function getPostTitle(post: TitleInput): string {
  const { kind, species, sex } = post;

  if (kind === 'lost') {
    if (species === 'cat') return sex === 'male' ? 'Пропал кот' : 'Пропала кошка';
    return sex === 'male' ? 'Пропал пёс' : 'Пропала собака';
  }

  if (species === 'cat') return sex === 'male' ? 'Найден кот' : 'Найдена кошка';
  return sex === 'male' ? 'Найден пёс' : 'Найдена собака';
}

export function formatRelativeTime(eventAt: string, now: Date = new Date()): string {
  const time = new Date(eventAt).getTime();
  if (!Number.isFinite(time)) return '';

  const diffMs = Math.max(0, now.getTime() - time);
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} дн назад`;

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} нед назад`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} мес назад`;

  return `${Math.floor(days / 365)} г назад`;
}
const kilometersFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '';

  const roundedMeters = Math.round(meters);
  if (roundedMeters < 1000) return `${roundedMeters} м`;

  return `${kilometersFormat.format(roundedMeters / 1000)} км`;
}
export function formatPostMeta(post: MetaInput, now: Date = new Date()): string {
  return [formatRelativeTime(post.eventAt, now), formatDistance(post.distanceMeters)]
    .filter(Boolean)
    .join(' · ');
}

export function getSexLabel(sex: PostSex): string {
  if (sex === 'male') return 'Мальчик';
  if (sex === 'female') return 'Девочка';
  return 'Не определён';
}

const kztFormat = new Intl.NumberFormat('ru-RU');

export function formatKzt(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '';

  return `${kztFormat.format(Math.round(value))}\u00a0₸`;
}

function dateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';

  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function formatEventAt(
  eventAt: string,
  timeZone = 'Asia/Almaty',
  now: Date = new Date(),
): string {
  const time = new Date(eventAt).getTime();
  if (!Number.isFinite(time)) return '';

  const date = new Date(time);

  try {
    const eventKey = dateKey(date, timeZone);
    const nowKey = dateKey(now, timeZone);
    const yesterdayKey = dateKey(new Date(now.getTime() - DAY_MS), timeZone);
    const clock = new Intl.DateTimeFormat('ru-RU', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

    if (eventKey === nowKey) return `сегодня, ${clock}`;
    if (eventKey === yesterdayKey) return `вчера, ${clock}`;

    const sameYear = eventKey.slice(0, 4) === nowKey.slice(0, 4);
    const parts = new Intl.DateTimeFormat('ru-RU', {
      timeZone,
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' }),
    }).formatToParts(date);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const dayMonth = [pick('day'), pick('month').replace(/\.$/, ''), pick('year')]
      .filter(Boolean)
      .join(' ');

    return `${dayMonth}, ${clock}`;
  } catch {
    return formatRelativeTime(eventAt, now);
  }
}

import type { PostSummary } from './sample-posts';

type TitleInput = Pick<PostSummary, 'kind' | 'species' | 'sex'>;
type MetaInput = Pick<PostSummary, 'eventAt' | 'distanceMeters'>;

export function getPostTitle(post: TitleInput): string {
  const { kind, species, sex } = post;

  if (kind === 'lost') {
    if (species === 'cat') return sex === 'male' ? 'Пропал кот' : 'Пропала кошка';
    return sex === 'male' ? 'Пропал пёс' : 'Пропала собака';
  }

  if (species === 'cat') return sex === 'female' ? 'Найдена кошка' : 'Найден кот';
  return sex === 'female' ? 'Найдена собака' : 'Найден пёс';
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

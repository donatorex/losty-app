import type { PostDetail } from './post-detail';
import { formatEventAt, formatKzt, getSexLabel } from './post-format';

export type PostFact = {
  key: string;
  label: string;
  value?: string;
  colorIds?: number[];
  mono?: boolean;
  accent?: boolean;
};

export function buildPostFacts(post: PostDetail): PostFact[] {
  const facts: PostFact[] = [];

  if (post.kind === 'lost' && post.petName?.trim()) {
    facts.push({ key: 'pet', label: 'Кличка', value: post.petName.trim() });
  }

  facts.push({ key: 'sex', label: 'Пол', value: getSexLabel(post.sex) });

  if (post.colorIds.length > 0) {
    facts.push({ key: 'colors', label: 'Окрас', colorIds: post.colorIds });
  }

  if (post.marks?.trim()) {
    facts.push({ key: 'marks', label: 'Приметы', value: post.marks.trim() });
  }

  if (post.microchip?.trim()) {
    facts.push({ key: 'chip', label: 'Микрочип', value: post.microchip.trim(), mono: true });
  }

  if (post.kind === 'lost' && post.rewardKzt !== null && post.rewardKzt > 0) {
    const reward = formatKzt(post.rewardKzt);
    if (reward) {
      facts.push({ key: 'reward', label: 'Вознаграждение', value: reward, accent: true });
    }
  }

  const event = formatEventAt(post.eventAt, post.eventTimezone);
  if (event) {
    facts.push({ key: 'event', label: 'Событие', value: event });
  }

  return facts;
}

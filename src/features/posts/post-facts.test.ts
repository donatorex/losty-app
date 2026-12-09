import { describe, expect, it } from '@jest/globals';

import type { PostDetail } from './post-detail';
import { getPostDetail } from './post-detail';
import { buildPostFacts } from './post-facts';

function detail(id: string): PostDetail {
  const post = getPostDetail(id);
  if (!post) throw new Error(`missing fixture ${id}`);
  return post;
}

describe('buildPostFacts', () => {
  it('puts the pet name first for lost posts', () => {
    const facts = buildPostFacts(detail('p1'));

    expect(facts.map((fact) => fact.key)).toEqual([
      'pet',
      'sex',
      'colors',
      'marks',
      'reward',
      'event',
    ]);
    expect(facts[0]).toMatchObject({ label: 'Кличка', value: 'Барсик' });
    expect(facts.find((fact) => fact.key === 'sex')?.value).toBe('Девочка');
    expect(facts.find((fact) => fact.key === 'colors')?.colorIds).toEqual([5, 7]);
    expect(facts.find((fact) => fact.key === 'reward')).toMatchObject({
      label: 'Вознаграждение',
      accent: true,
    });
  });

  it('omits pet name and reward for found posts', () => {
    const facts = buildPostFacts(detail('p2'));
    const keys = facts.map((fact) => fact.key);

    expect(keys).not.toContain('pet');
    expect(keys).not.toContain('reward');
    expect(keys).toEqual(['sex', 'colors', 'marks', 'event']);
    expect(facts.find((fact) => fact.key === 'sex')?.value).toBe('Не определён');
  });

  it('hides a zero reward', () => {
    const facts = buildPostFacts({ ...detail('p1'), rewardKzt: 0 });

    expect(facts.some((fact) => fact.key === 'reward')).toBe(false);
  });

  it('shows a monospaced microchip when present', () => {
    const facts = buildPostFacts(detail('p3'));
    const chip = facts.find((fact) => fact.key === 'chip');

    expect(chip).toMatchObject({
      label: 'Микрочип',
      value: '985 112 004 738 221',
      mono: true,
    });
  });

  it('hides optional rows when the data is missing', () => {
    const facts = buildPostFacts({
      ...detail('p1'),
      petName: null,
      marks: null,
      microchip: null,
      rewardKzt: null,
      colorIds: [],
    });

    expect(facts.map((fact) => fact.key)).toEqual(['sex', 'event']);
  });

  it('always includes the event row', () => {
    for (const id of ['p1', 'p2', 'p3', 'p12']) {
      const facts = buildPostFacts(detail(id));
      expect(facts.some((fact) => fact.key === 'event')).toBe(true);
    }
  });
});

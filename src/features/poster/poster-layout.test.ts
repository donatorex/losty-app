import { describe, expect, it } from '@jest/globals';

import { makeWorstCasePosterInput, POSTER_WORST_PHOTO_SIZES } from '@/test/poster-fixtures';

import { POSTER_LAYOUT_JS } from './poster-generated';

type PosterLayoutResult = {
  type: number;
  title: string;
  facts: { size: number; rows: unknown[] };
  contacts: { h: number; items: unknown[] };
};

type PosterLayoutApi = {
  layout: (
    data: unknown,
    measure: (text: string, size: number, weight: number) => number,
  ) => PosterLayoutResult;
};

function loadLayout(): PosterLayoutApi {
  const scope: Record<string, unknown> = {};
  const factory = new Function(
    'globalThis',
    `${POSTER_LAYOUT_JS}\nreturn globalThis.PosterLayout;`,
  );
  return factory(scope) as PosterLayoutApi;
}

const layout = loadLayout();
const measure = (text: string, size: number, weight: number): number =>
  Array.from(text).length * size * (weight >= 600 ? 0.58 : 0.54);

describe('poster layout worst cases', () => {
  it('fits all allowed limits for every photo orientation and contact count', () => {
    for (const photo of POSTER_WORST_PHOTO_SIZES) {
      for (const contacts of [0, 1, 2, 3] as const) {
        const input = makeWorstCasePosterInput({ contacts, photo });
        const result = layout.layout(input, measure);

        expect(result.type).toBeGreaterThanOrEqual(1);
        expect(result.type).toBeLessThanOrEqual(3);
        expect(result.title).toBe('ПРОПАЛ ПЁС');
        expect(result.facts.size).toBeGreaterThanOrEqual(15);
        expect(result.facts.size).toBeLessThanOrEqual(44);
        expect(result.contacts.items).toHaveLength(contacts);
        if (contacts === 0) expect(result.contacts.h).toBe(0);
        if (contacts > 0) expect(result.contacts.h).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the required longest titles', () => {
    const cases = [
      { species: 'cat', sex: 'female', title: 'ПРОПАЛА КОШКА' },
      { species: 'cat', sex: 'male', title: 'ПРОПАЛ КОТ' },
      { species: 'dog', sex: 'female', title: 'ПРОПАЛА СОБАКА' },
      { species: 'dog', sex: 'male', title: 'ПРОПАЛ ПЁС' },
    ] as const;

    for (const item of cases) {
      const input = { ...makeWorstCasePosterInput(), species: item.species, sex: item.sex };
      expect(layout.layout(input, measure).title).toBe(item.title);
    }
  });
});

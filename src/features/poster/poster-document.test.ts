import { describe, expect, it } from '@jest/globals';

import { buildPosterHtml } from './poster-document';
import type { PosterInput } from './poster-types';

const input: PosterInput = {
  species: 'dog',
  sex: 'male',
  petName: 'Рекс </script><script>alert(1)</script>',
  breed: 'Немецкая овчарка',
  colors: ['Чёрный', 'Коричневый'],
  lostDate: '2026-12-31',
  marks: 'Белый кончик хвоста',
  microchip: '1',
  rewardKzt: 30000,
  phone: '+7 777 123 45 67',
  telegram: 'losty_demo',
  photo: { src: 'data:image/jpeg;base64,PHOTO', width: 800, height: 1000, focusX: 50 },
  mapImage: 'data:image/png;base64,MAP',
};

describe('buildPosterHtml', () => {
  it('builds a self-contained offline poster document', () => {
    const html = buildPosterHtml(input, 'FONTBASE64');

    expect(html).toContain('data:font/ttf;base64,FONTBASE64');
    expect(html).toContain('data:image/jpeg;base64,PHOTO');
    expect(html).toContain('data:image/png;base64,MAP');
    expect(html).toContain('Откройте объявление');
    expect(html).toContain('MapTiler');
    expect(html).toContain('F66C46');
    expect(html).not.toContain('76.945');
    expect(html).toContain('"microchip":"1"');
    expect(html).not.toContain('МЕСТО ПРОПАЖИ');
    expect(html).toContain('window.__POSTER_DATA__=');
    expect(html).toContain('PosterLayout');
    expect(html).toContain('id="posterTitle"');
    expect(html).toContain('id="posterContent"');
    expect(html).not.toMatch(/src="https?:\/\//i);
    expect(html).not.toMatch(/url\(["']?https?:\/\//i);
  });

  it('escapes user data before embedding it into the script', () => {
    const html = buildPosterHtml(input, 'FONTBASE64');

    expect(html).not.toContain('</script><script>alert(1)');
    expect(html).toContain('\\u003c/script>\\u003cscript>alert(1)');
  });
});

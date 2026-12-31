import { describe, expect, it } from '@jest/globals';

import { makeLostPost } from '@/test/poster-fixtures';

import { buildPosterInput, formatPosterDate, formatPosterPhone } from './poster-model';

const photo = { src: 'data:image/jpeg;base64,AAAA', width: 800, height: 1000 };
const mapImage = 'data:image/png;base64,MAP';

describe('formatPosterDate', () => {
  it('returns the calendar date in the post timezone without a day shift', () => {
    expect(formatPosterDate('2026-12-31T18:59:00.000Z', 'Asia/Almaty')).toBe('2026-12-31');
    expect(formatPosterDate('2026-12-31T19:00:00.000Z', 'Asia/Almaty')).toBe('2027-01-01');
    expect(formatPosterDate('invalid', 'Asia/Almaty')).toBe('');
  });
});

describe('formatPosterPhone', () => {
  it('formats KZ phone numbers consistently', () => {
    expect(formatPosterPhone('77771234567')).toBe('+7 777 123 45 67');
    expect(formatPosterPhone('+7 (777) 123-45-67')).toBe('+7 777 123 45 67');
    expect(formatPosterPhone('7771234567')).toBe('+7 777 123 45 67');
    expect(formatPosterPhone('  ')).toBeUndefined();
    expect(formatPosterPhone('+1 555 000')).toBe('+1 555 000');
  });
});

describe('buildPosterInput', () => {
  it('maps a lost post to the poster contract', () => {
    const post = makeLostPost();
    const input = buildPosterInput(post, photo, mapImage);

    expect(input).toEqual({
      species: 'cat',
      sex: 'female',
      petName: 'Барсик',
      breed: 'Британская короткошёрстная',
      colors: ['Рыжий', 'Бежевый'],
      lostDate: '2026-12-31',
      marks: 'Белое пятно на груди',
      microchip: '1',
      rewardKzt: 50000,
      phone: '+7 777 123 45 67',
      whatsapp: '+7 777 123 45 67',
      telegram: 'losty_demo',
      photo: { src: photo.src, width: 800, height: 1000, focusX: 50 },
      mapImage,
    });
    expect(JSON.stringify(input)).not.toContain('Описание');
    expect(JSON.stringify(input)).not.toContain('985');
  });

  it('omits empty optional fields and zero reward', () => {
    const post = makeLostPost({
      marks: null,
      microchip: '  ',
      rewardKzt: 0,
      contacts: {},
    });
    const input = buildPosterInput(post, photo, mapImage);

    expect(input).not.toBeNull();
    expect(input?.marks).toBeUndefined();
    expect(input?.microchip).toBeUndefined();
    expect(input?.rewardKzt).toBeUndefined();
    expect(input?.phone).toBeUndefined();
    expect(input?.whatsapp).toBeUndefined();
    expect(input?.telegram).toBeUndefined();
  });

  it('returns null for found posts and incomplete lost posts', () => {
    expect(buildPosterInput(makeLostPost(), photo, '')).toBeNull();
    expect(buildPosterInput(makeLostPost({ kind: 'found' }), photo, mapImage)).toBeNull();
    expect(buildPosterInput(makeLostPost({ sex: null }), photo, mapImage)).toBeNull();
    expect(buildPosterInput(makeLostPost({ petName: '  ' }), photo, mapImage)).toBeNull();
    expect(buildPosterInput(makeLostPost({ colorIds: [] }), photo, mapImage)).toBeNull();
  });
});

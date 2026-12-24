import { describe, expect, it } from '@jest/globals';

import { formatPhoneInput, isCompletePhone, nationalPhoneDigits } from '@/features/create/phone';

describe('formatPhoneInput', () => {
  it('formats the documented full phone examples', () => {
    expect(formatPhoneInput('+77783894582')).toBe('+7 (778) 389-45-82');
    expect(formatPhoneInput('87783894582')).toBe('+7 (778) 389-45-82');
    expect(formatPhoneInput('7783894582')).toBe('+7 (778) 389-45-82');
    expect(formatPhoneInput('77783894582')).toBe('+7 (778) 389-45-82');
    expect(formatPhoneInput('+7 (778) 389-45-82')).toBe('+7 (778) 389-45-82');
  });

  it('keeps the phone prefix while typing or deleting, not national digits', () => {
    expect(formatPhoneInput('')).toBe('');
    expect(formatPhoneInput('   ')).toBe('');
    expect(formatPhoneInput('abc')).toBe('');
    expect(formatPhoneInput('+')).toBe('+');
    expect(formatPhoneInput('+7')).toBe('+7');
    expect(formatPhoneInput('+7 (')).toBe('+7');
    expect(formatPhoneInput('8')).toBe('+7');
  });

  it('keeps partial input editable while deleting digits', () => {
    expect(formatPhoneInput('+7 (778) 389-45-8')).toBe('+7 (778) 389-45-8');
    expect(formatPhoneInput('+7 (778) 389-45-')).toBe('+7 (778) 389-45');
    expect(formatPhoneInput('+7 (778) 389-')).toBe('+7 (778) 389');
    expect(formatPhoneInput('+7 (77')).toBe('+7 (77');
    expect(formatPhoneInput('+7 (7')).toBe('+7 (7');
  });

  it('formats partial input as the user types', () => {
    expect(formatPhoneInput('877')).toBe('+7 (77');
    expect(formatPhoneInput('778')).toBe('+7 (778');
    expect(formatPhoneInput('7783')).toBe('+7 (778) 3');
    expect(formatPhoneInput('778389')).toBe('+7 (778) 389');
    expect(formatPhoneInput('7783894')).toBe('+7 (778) 389-4');
    expect(formatPhoneInput('77838945')).toBe('+7 (778) 389-45');
    expect(formatPhoneInput('778389458')).toBe('+7 (778) 389-45-8');
    expect(formatPhoneInput('8 778 389 45 82')).toBe('+7 (778) 389-45-82');
  });

  it('drops extra digits beyond 10 national digits', () => {
    expect(formatPhoneInput('+77783894582999')).toBe('+7 (778) 389-45-82');
    expect(formatPhoneInput('87783894582999')).toBe('+7 (778) 389-45-82');
  });
});

describe('nationalPhoneDigits', () => {
  it('extracts 10 national digits from common inputs', () => {
    expect(nationalPhoneDigits('+77783894582')).toBe('7783894582');
    expect(nationalPhoneDigits('87783894582')).toBe('7783894582');
    expect(nationalPhoneDigits('7783894582')).toBe('7783894582');
    expect(nationalPhoneDigits('77783894582')).toBe('7783894582');
    expect(nationalPhoneDigits('+7 (778) 389-45-82')).toBe('7783894582');
  });

  it('truncates extra digits to 10', () => {
    expect(nationalPhoneDigits('+77783894582999')).toBe('7783894582');
    expect(nationalPhoneDigits('87783894582999')).toBe('7783894582');
  });

  it('returns empty for empty or non-digit input', () => {
    expect(nationalPhoneDigits('')).toBe('');
    expect(nationalPhoneDigits('abc')).toBe('');
    expect(nationalPhoneDigits('+')).toBe('');
  });
});

describe('isCompletePhone', () => {
  it('is true only for 10 national digits', () => {
    expect(isCompletePhone('+7 (778) 389-45-82')).toBe(true);
    expect(isCompletePhone('+77783894582')).toBe(true);
    expect(isCompletePhone('87783894582')).toBe(true);
    expect(isCompletePhone('7783894582')).toBe(true);
  });

  it('is false for partial, empty and non-digit input', () => {
    expect(isCompletePhone('+7 (778) 389-45-8')).toBe(false);
    expect(isCompletePhone('+7 (778) 389')).toBe(false);
    expect(isCompletePhone('8778389458')).toBe(false);
    expect(isCompletePhone('')).toBe(false);
    expect(isCompletePhone('+')).toBe(false);
    expect(isCompletePhone('abc')).toBe(false);
  });
});

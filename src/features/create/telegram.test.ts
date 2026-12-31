import { describe, expect, it } from '@jest/globals';

import { formatTelegramInput, isValidTelegram, validateTelegram } from '@/features/create/telegram';

describe('formatTelegramInput', () => {
  it('returns empty for empty input or only @ signs', () => {
    expect(formatTelegramInput('')).toBe('');
    expect(formatTelegramInput('   ')).toBe('');
    expect(formatTelegramInput('@')).toBe('');
    expect(formatTelegramInput('@@@')).toBe('');
  });

  it('adds a single leading @ and removes whitespace', () => {
    expect(formatTelegramInput('aigul_k')).toBe('@aigul_k');
    expect(formatTelegramInput('@aigul_k')).toBe('@aigul_k');
    expect(formatTelegramInput('@@@aigul_k')).toBe('@aigul_k');
    expect(formatTelegramInput('  @aigul _k ')).toBe('@aigul_k');
  });

  it('removes repeated @ signs inside the username', () => {
    expect(formatTelegramInput('aigul@k')).toBe('@aigulk');
    expect(formatTelegramInput('@a@i@g@u@l')).toBe('@aigul');
  });

  it('keeps typed characters instead of silently removing them', () => {
    expect(formatTelegramInput('aigul_2026')).toBe('@aigul_2026');
    expect(formatTelegramInput('@Aigul_K')).toBe('@Aigul_K');
    expect(formatTelegramInput('@айгуль')).toBe('@айгуль');
    expect(formatTelegramInput('айгуль')).toBe('@айгуль');
    expect(formatTelegramInput('@aigul_к')).toBe('@aigul_к');
    expect(formatTelegramInput('@aigul-k!')).toBe('@aigul-k!');
    expect(formatTelegramInput('@aigul😺')).toBe('@aigul😺');
  });
});

describe('validateTelegram', () => {
  it('returns null for empty and valid usernames', () => {
    expect(validateTelegram('')).toBeNull();
    expect(validateTelegram('   ')).toBeNull();
    expect(validateTelegram('@ab')).toBeNull();
    expect(validateTelegram('@aigul_2026')).toBeNull();
  });

  it('reports charset errors for non-English usernames', () => {
    expect(validateTelegram('@айгуль')).toBe('charset');
    expect(validateTelegram('@aigul_к')).toBe('charset');
    expect(validateTelegram('@aigul-k')).toBe('charset');
    expect(validateTelegram('@aigul.k')).toBe('charset');
    expect(validateTelegram('@aigul😺')).toBe('charset');
  });

  it('reports length errors for empty or too long usernames', () => {
    expect(validateTelegram('@')).toBe('length');
    expect(validateTelegram('@@@')).toBe('length');
    expect(validateTelegram('@a')).toBe('length');
    expect(validateTelegram(`@${'a'.repeat(33)}`)).toBe('length');
  });

  it('enforces a 2 to 32 character username without counting @', () => {
    expect(validateTelegram('')).toBeNull();
    expect(validateTelegram('a')).toBe('length');
    expect(validateTelegram('@a')).toBe('length');
    expect(validateTelegram('ab')).toBeNull();
    expect(validateTelegram('@ab')).toBeNull();
    expect(validateTelegram('a'.repeat(32))).toBeNull();
    expect(validateTelegram(`@${'a'.repeat(32)}`)).toBeNull();
    expect(validateTelegram('a'.repeat(33))).toBe('length');
    expect(validateTelegram(`@${'a'.repeat(33)}`)).toBe('length');
  });
});

describe('isValidTelegram', () => {
  it('accepts empty values', () => {
    expect(isValidTelegram('')).toBe(true);
    expect(isValidTelegram('   ')).toBe(true);
  });

  it('requires a 2 to 32 character username without a leading @ for non-empty values', () => {
    expect(isValidTelegram('@')).toBe(false);
    expect(isValidTelegram('@@@')).toBe(false);
    expect(isValidTelegram('a')).toBe(false);
    expect(isValidTelegram('@a')).toBe(false);
    expect(isValidTelegram('@ab')).toBe(true);
    expect(isValidTelegram('aigul_k')).toBe(true);
    expect(isValidTelegram('@aigul_k')).toBe(true);
    expect(isValidTelegram(' @a ')).toBe(false);
    expect(isValidTelegram(' @ab ')).toBe(true);
    expect(isValidTelegram(`@${'a'.repeat(32)}`)).toBe(true);
    expect(isValidTelegram(`@${'a'.repeat(33)}`)).toBe(false);
    expect(isValidTelegram('a'.repeat(32))).toBe(true);
    expect(isValidTelegram('a'.repeat(33))).toBe(false);
  });

  it('accepts only English letters, digits and underscore', () => {
    expect(isValidTelegram('@aigul_2026')).toBe(true);
    expect(isValidTelegram('@Aigul_K')).toBe(true);
    expect(isValidTelegram('@айгуль')).toBe(false);
    expect(isValidTelegram('@aigul_к')).toBe(false);
    expect(isValidTelegram('@aigul-k')).toBe(false);
    expect(isValidTelegram('@aigul.k')).toBe(false);
    expect(isValidTelegram('@aigul k')).toBe(false);
    expect(isValidTelegram('@aigul😺')).toBe(false);
  });
});

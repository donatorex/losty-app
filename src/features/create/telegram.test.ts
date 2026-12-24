import { describe, expect, it } from '@jest/globals';

import { formatTelegramInput, isValidTelegram } from '@/features/create/telegram';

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
});

describe('isValidTelegram', () => {
  it('accepts empty values', () => {
    expect(isValidTelegram('')).toBe(true);
    expect(isValidTelegram('   ')).toBe(true);
  });

  it('requires a 2 to 40 character username without a leading @ for non-empty values', () => {
    expect(isValidTelegram('@')).toBe(false);
    expect(isValidTelegram('@@@')).toBe(false);
    expect(isValidTelegram('a')).toBe(false);
    expect(isValidTelegram('@a')).toBe(false);
    expect(isValidTelegram('@ab')).toBe(true);
    expect(isValidTelegram('aigul_k')).toBe(true);
    expect(isValidTelegram('@aigul_k')).toBe(true);
    expect(isValidTelegram(' @a ')).toBe(false);
    expect(isValidTelegram(' @ab ')).toBe(true);
    expect(isValidTelegram(`@${'a'.repeat(40)}`)).toBe(true);
    expect(isValidTelegram(`@${'a'.repeat(41)}`)).toBe(false);
    expect(isValidTelegram('a'.repeat(40))).toBe(true);
    expect(isValidTelegram('a'.repeat(41))).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import { validateIsbn13CheckDigit } from '../../src/utils/isbn.js';

describe('ISBN-13 validation', () => {
  it('accepts valid ISBN-13', () => {
    expect(validateIsbn13CheckDigit('9780060883287')).toBe(true);
    expect(validateIsbn13CheckDigit('9780140449136')).toBe(true);
    expect(validateIsbn13CheckDigit('9780316769488')).toBe(true);
  });

  it('rejects invalid check digit', () => {
    expect(validateIsbn13CheckDigit('9780060883286')).toBe(false);
    expect(validateIsbn13CheckDigit('9780060883280')).toBe(false);
  });

  it('rejects non-13-digit strings', () => {
    expect(validateIsbn13CheckDigit('978006088328')).toBe(false);
    expect(validateIsbn13CheckDigit('97800608832871')).toBe(false);
    expect(validateIsbn13CheckDigit('')).toBe(false);
  });

  it('rejects non-numeric strings', () => {
    expect(validateIsbn13CheckDigit('978006088328a')).toBe(false);
    expect(validateIsbn13CheckDigit('abcdefghijklm')).toBe(false);
  });

  it('handles ISBN starting with 0', () => {
    expect(validateIsbn13CheckDigit('0000000000000')).toBe(true);
  });
});

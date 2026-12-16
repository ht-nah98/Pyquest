import { describe, expect, it } from 'vitest';
import { cleanPassword, isPassword } from './password';

describe('student password rule', () => {
  it('accepts 6–20 lower-case letters or digits, old 6-digit PINs included', () => {
    expect(isPassword('minh2015')).toBe(true);
    expect(isPassword('123456')).toBe(true);
    expect(isPassword('a'.repeat(20))).toBe(true);
  });

  it('rejects too short, too long, accents and capitals', () => {
    expect(isPassword('12345')).toBe(false);
    expect(isPassword('a'.repeat(21))).toBe(false);
    expect(isPassword('mình20')).toBe(false);
    expect(isPassword('Minh2015')).toBe(false);
  });

  it('cleans what a child types on an iPad keyboard', () => {
    expect(cleanPassword(' Minh 2015!')).toBe('minh2015');
    expect(cleanPassword('x'.repeat(30))).toHaveLength(20);
  });
});

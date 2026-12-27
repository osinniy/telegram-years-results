import { describe, expect, it } from 'vitest';
import { resolveInitialLocale } from '../i18n/locale';

describe('resolveInitialLocale', () => {
  it('prefers a valid stored locale', () => {
    expect(resolveInitialLocale('en', ['ru-RU'])).toBe('en');
    expect(resolveInitialLocale('ru', ['en-US'])).toBe('ru');
  });
  it('ignores an invalid stored value and falls through to browser languages', () => {
    expect(resolveInitialLocale('de', ['en-US'])).toBe('en');
    expect(resolveInitialLocale(null, ['en-GB', 'ru'])).toBe('en');
  });
  it('maps ru* to ru and en* to en', () => {
    expect(resolveInitialLocale(null, ['ru-RU'])).toBe('ru');
    expect(resolveInitialLocale(null, ['en'])).toBe('en');
  });
  it('falls back to ru for other languages and empty input', () => {
    expect(resolveInitialLocale(null, ['de-DE'])).toBe('ru');
    expect(resolveInitialLocale(null, [])).toBe('ru');
    expect(resolveInitialLocale(undefined, [])).toBe('ru');
  });
});

import { describe, expect, it } from 'vitest';
import { resolveInitialLocale } from '../i18n/locale';
import ru from '../i18n/locales/ru.json';
import en from '../i18n/locales/en.json';

const PLURAL_SUFFIX = /_(one|few|many|other)$/;

function flatten(
  obj: Record<string, unknown>,
  prefix = '',
  out = new Set<string>(),
): Set<string> {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') flatten(v as Record<string, unknown>, key, out);
    else out.add(key.replace(PLURAL_SUFFIX, ''));
  }
  return out;
}

function flattenRaw(
  obj: Record<string, unknown>,
  prefix = '',
  out = new Set<string>(),
): Set<string> {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') flattenRaw(v as Record<string, unknown>, key, out);
    else out.add(key);
  }
  return out;
}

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

describe('locale catalog parity', () => {
  const ruKeys = flatten(ru as Record<string, unknown>);
  const enKeys = flatten(en as Record<string, unknown>);

  it('catalogs contain the full key set, not the Task 1 skeleton', () => {
    expect(ruKeys.has('slides.total.eyebrow')).toBe(true);
    expect(enKeys.has('slides.total.eyebrow')).toBe(true);
  });

  it('en has exactly the ru keys (plural families collapsed)', () => {
    expect([...enKeys].filter((k) => !ruKeys.has(k))).toEqual([]);
    expect([...ruKeys].filter((k) => !enKeys.has(k))).toEqual([]);
  });

  it('every plural family has an _other form in the same catalog', () => {
    for (const catalog of [ru, en]) {
      const raw = flattenRaw(catalog as Record<string, unknown>);
      for (const key of raw) {
        if (key.endsWith('_one') || key.endsWith('_few') || key.endsWith('_many')) {
          expect(raw.has(`${key.replace(PLURAL_SUFFIX, '')}_other`)).toBe(true);
        }
      }
    }
  });
});

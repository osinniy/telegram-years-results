import i18next from 'i18next';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import appI18n, { applyLocale } from '../i18n/config';
import { resolveInitialLocale, resolveSupportedLocale } from '../i18n/locale';
import ru from '../i18n/locales/ru.json';
import en from '../i18n/locales/en.json';
import uk from '../i18n/locales/uk.json';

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
  it('maps uk-UA to uk and prefers a stored uk', () => {
    expect(resolveInitialLocale(null, ['uk-UA'])).toBe('uk');
    expect(resolveInitialLocale(null, ['uk'])).toBe('uk');
    expect(resolveInitialLocale('uk', ['en-US'])).toBe('uk');
    expect(resolveInitialLocale('uk', ['ru-RU'])).toBe('uk');
  });
  it('falls through an invalid stored value to a uk browser language', () => {
    expect(resolveInitialLocale('de', ['uk-UA'])).toBe('uk');
    expect(resolveInitialLocale('xx', ['en-GB', 'uk'])).toBe('en');
  });
  it('falls back to ru for other languages and empty input', () => {
    expect(resolveInitialLocale(null, ['de-DE'])).toBe('ru');
    expect(resolveInitialLocale(null, [])).toBe('ru');
    expect(resolveInitialLocale(undefined, [])).toBe('ru');
  });
});

describe('resolveSupportedLocale', () => {
  it('normalizes runtime language tags by primary subtag', () => {
    expect(resolveSupportedLocale('uk')).toBe('uk');
    expect(resolveSupportedLocale('uk-UA')).toBe('uk');
    expect(resolveSupportedLocale('UK-ua')).toBe('uk');
    expect(resolveSupportedLocale('en-US')).toBe('en');
    expect(resolveSupportedLocale('ru-RU')).toBe('ru');
  });
  it('falls back to ru for unsupported or empty values', () => {
    expect(resolveSupportedLocale('de-DE')).toBe('ru');
    expect(resolveSupportedLocale('fr')).toBe('ru');
    expect(resolveSupportedLocale('')).toBe('ru');
    expect(resolveSupportedLocale(null)).toBe('ru');
    expect(resolveSupportedLocale(undefined)).toBe('ru');
  });
});

describe('locale catalog parity', () => {
  const ruKeys = flatten(ru as Record<string, unknown>);
  const enKeys = flatten(en as Record<string, unknown>);
  const ukKeys = flatten(uk as Record<string, unknown>);

  it('catalogs contain the full key set, not the Task 1 skeleton', () => {
    expect(ruKeys.has('slides.total.eyebrow')).toBe(true);
    expect(enKeys.has('slides.total.eyebrow')).toBe(true);
    expect(ukKeys.has('slides.total.eyebrow')).toBe(true);
    expect(ukKeys.has('books.old_man_and_sea.label')).toBe(true);
    expect(ukKeys.has('meta.title')).toBe(true);
  });

  it('en has exactly the ru keys (plural families collapsed)', () => {
    expect([...enKeys].filter((k) => !ruKeys.has(k))).toEqual([]);
    expect([...ruKeys].filter((k) => !enKeys.has(k))).toEqual([]);
  });

  it('uk has exactly the ru keys (plural families collapsed)', () => {
    expect([...ukKeys].filter((k) => !ruKeys.has(k))).toEqual([]);
    expect([...ruKeys].filter((k) => !ukKeys.has(k))).toEqual([]);
  });

  it('every plural family has an _other form in the same catalog', () => {
    for (const catalog of [ru, en, uk]) {
      const raw = flattenRaw(catalog as Record<string, unknown>);
      for (const key of raw) {
        if (key.endsWith('_one') || key.endsWith('_few') || key.endsWith('_many')) {
          expect(raw.has(`${key.replace(PLURAL_SUFFIX, '')}_other`)).toBe(true);
        }
      }
    }
  });
});

describe('Ukrainian plural forms (CLDR uk via i18next)', () => {
  const ukI18n = i18next.createInstance();

  beforeAll(async () => {
    await ukI18n.init({
      lng: 'uk',
      fallbackLng: 'ru',
      resources: {
        uk: { translation: uk },
        ru: { translation: ru },
        en: { translation: en },
      },
      interpolation: { escapeValue: false },
      returnNull: false,
    });
  });

  it('selects one/few/many/other for words at 1/2/5/21/22/25 and a fraction', () => {
    const t = ukI18n.t.bind(ukI18n);
    expect(t('units.words', { count: 1 })).toBe('слово');
    expect(t('units.words', { count: 2 })).toBe('слова');
    expect(t('units.words', { count: 5 })).toBe('слів');
    expect(t('units.words', { count: 21 })).toBe('слово');
    expect(t('units.words', { count: 22 })).toBe('слова');
    expect(t('units.words', { count: 25 })).toBe('слів');
    expect(t('units.words', { count: 1.5 })).toBe('слова');
    expect(t('units.words', { count: 11 })).toBe('слів');
  });

  it('selects Ukrainian message forms (paucal equals nominative plural)', () => {
    const t = ukI18n.t.bind(ukI18n);
    expect(t('units.messages', { count: 1 })).toBe('повідомлення');
    expect(t('units.messages', { count: 3 })).toBe('повідомлення');
    expect(t('units.messages', { count: 7 })).toBe('повідомлень');
    expect(t('units.messages', { count: 101 })).toBe('повідомлення');
    expect(t('units.messages', { count: 111 })).toBe('повідомлень');
    expect(t('units.messages', { count: 1.5 })).toBe('повідомлення');
    expect(t('units.reactions', { count: 1 })).toBe('реакція');
    expect(t('units.reactions', { count: 4 })).toBe('реакції');
    expect(t('units.reactions', { count: 12 })).toBe('реакцій');
  });

  it('interpolates full plural sentences with uk word order', () => {
    const t = ukI18n.t.bind(ukI18n);
    expect(t('setup.metaMessages', { count: 1, formattedCount: '1', year: 2026 })).toBe(
      '1 повідомлення за 2026 рік',
    );
    expect(t('setup.metaMessages', { count: 5, formattedCount: '5', year: 2026 })).toBe(
      '5 повідомлень за 2026 рік',
    );
    expect(t('setup.metaAccounts', { count: 2, formattedCount: '2' })).toBe('2 акаунти');
    expect(t('setup.metaAccounts', { count: 1.5, formattedCount: '1,5' })).toBe('1,5 акаунта');
  });
});

describe('applyLocale on an i18n instance missing a bundle (#9 regression: UK click fell back to RU)', () => {
  afterAll(() => {
    // Leave the shared singleton in its default ru state with all bundles present.
    applyLocale('ru', false);
  });

  it('restores the uk catalog instead of resolving to the ru fallback', async () => {
    await vi.waitFor(() => expect(appI18n.isInitialized).toBe(true));
    appI18n.removeResourceBundle('uk', 'translation');
    expect(appI18n.hasResourceBundle('uk', 'translation')).toBe(false);

    applyLocale('uk', false);

    await vi.waitFor(() => {
      expect(appI18n.language).toBe('uk');
      expect(appI18n.resolvedLanguage).toBe('uk');
      expect(appI18n.t('upload.titleLine1')).toBe('Підсумки року');
    });
  });

  it('still switches ru/en normally', async () => {
    applyLocale('ru', false);
    await vi.waitFor(() => {
      expect(appI18n.resolvedLanguage).toBe('ru');
      expect(appI18n.t('upload.titleLine1')).toBe('Итоги года');
    });

    applyLocale('en', false);
    await vi.waitFor(() => {
      expect(appI18n.resolvedLanguage).toBe('en');
      expect(appI18n.t('upload.titleLine1')).toBe('Your year in');
    });
  });
});

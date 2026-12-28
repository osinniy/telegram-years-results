import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ru from './locales/ru.json';
import uk from './locales/uk.json';
import {
  detectInitialLocale,
  persistLocale,
  type SupportedLocale,
} from './locale';

// Keep catalog references separate from the init resources object: i18next
// aliases that object as its store, so a removed bundle would delete the
// very entry applyLocale needs to restore it.
const catalogs = { ru, en, uk };
const resources = {
  ru: { translation: ru },
  en: { translation: en },
  uk: { translation: uk },
};

const initialLocale = detectInitialLocale();

void i18next.use(initReactI18next).init({
  lng: initialLocale,
  fallbackLng: 'ru',
  resources,
  interpolation: { escapeValue: false },
  returnNull: false,
}).then(() => applyLocale(initialLocale, false));

export function applyLocale(locale: SupportedLocale, persist = true): void {
  if (persist) persistLocale(locale);
  // A stale/mixed i18n instance (e.g. HMR or a cached module graph from before
  // uk resources were added) makes changeLanguage('uk') silently resolve to
  // the ru fallback. Ensure the bundled catalog is present before switching.
  if (!i18next.hasResourceBundle(locale, 'translation')) {
    i18next.addResourceBundle(locale, 'translation', catalogs[locale], true, true);
  }
  void i18next.changeLanguage(locale).then(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.title = i18next.t('meta.title');
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute('content', i18next.t('meta.description'));
  });
}

// Initial document lang/title/meta are applied by the init().then(...) above.

export default i18next;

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

const initialLocale = detectInitialLocale();

void i18next.use(initReactI18next).init({
  lng: initialLocale,
  fallbackLng: 'ru',
  resources: {
    ru: { translation: ru },
    en: { translation: en },
    uk: { translation: uk },
  },
  interpolation: { escapeValue: false },
  returnNull: false,
}).then(() => applyLocale(initialLocale, false));

export function applyLocale(locale: SupportedLocale, persist = true): void {
  if (persist) persistLocale(locale);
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

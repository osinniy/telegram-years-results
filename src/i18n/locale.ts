export type SupportedLocale = 'ru' | 'en' | 'uk';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['ru', 'en', 'uk'];
export const DEFAULT_LOCALE: SupportedLocale = 'ru';
export const LOCALE_STORAGE_KEY = 'tg-wrapped-locale';

export function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return value === 'ru' || value === 'en' || value === 'uk';
}

/** Normalize any runtime language tag (e.g. i18next's `uk-UA`) to a supported locale. */
export function resolveSupportedLocale(value: string | null | undefined): SupportedLocale {
  if (!value) return DEFAULT_LOCALE;
  const primary = value.toLowerCase().split('-')[0];
  return isSupportedLocale(primary) ? primary : DEFAULT_LOCALE;
}

export function resolveInitialLocale(
  stored: string | null | undefined,
  navigatorLanguages: readonly string[],
): SupportedLocale {
  if (isSupportedLocale(stored)) return stored;
  for (const lang of navigatorLanguages) {
    const primary = lang.toLowerCase().split('-')[0];
    if (isSupportedLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

export function readStoredLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function persistLocale(locale: SupportedLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage unavailable (private mode etc.) — locale still applies this session.
  }
}

export function detectInitialLocale(): SupportedLocale {
  const languages =
    typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : [navigator.language]
      : [];
  return resolveInitialLocale(readStoredLocale(), languages);
}

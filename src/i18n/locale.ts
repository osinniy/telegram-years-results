export type SupportedLocale = 'ru' | 'en';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['ru', 'en'];
export const DEFAULT_LOCALE: SupportedLocale = 'ru';
export const LOCALE_STORAGE_KEY = 'tg-wrapped-locale';

export function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return value === 'ru' || value === 'en';
}

export function resolveInitialLocale(
  stored: string | null | undefined,
  navigatorLanguages: readonly string[],
): SupportedLocale {
  if (isSupportedLocale(stored)) return stored;
  for (const lang of navigatorLanguages) {
    const primary = lang.toLowerCase().split('-')[0];
    if (primary === 'ru' || primary === 'en') return primary;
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

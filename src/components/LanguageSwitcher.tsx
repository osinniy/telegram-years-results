import { useTranslation } from 'react-i18next';
import { applyLocale } from '../i18n/config';
import { SUPPORTED_LOCALES, resolveSupportedLocale, type SupportedLocale } from '../i18n/locale';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current: SupportedLocale = resolveSupportedLocale(i18n.language);
  return (
    <div className="lang-switcher" role="group" aria-label={t('common.language')}>
      {SUPPORTED_LOCALES.map((lng) => (
        <button
          key={lng}
          type="button"
          aria-pressed={current === lng}
          className={current === lng ? 'lang-btn active' : 'lang-btn'}
          onClick={() => applyLocale(lng)}
        >
          {lng.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

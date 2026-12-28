import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

interface SafeNameProps {
  name: string;
  blur?: boolean;
  className?: string;
  style?: CSSProperties;
}

const REDACT_CHARS = '████████████';

/**
 * Displays a participant name or chat name.
 * When blur is enabled, replaces actual readable glyphs with a smooth blurred
 * bar of matching visual width so the privacy mask cannot be undone in screenshots or PNGs.
 */
export function SafeName({ name, blur = false, className, style }: SafeNameProps) {
  const { t } = useTranslation();
  if (!blur) {
    return (
      <span className={className} style={style}>
        {name}
      </span>
    );
  }

  const len = Math.max(3, Math.min(12, Array.from(name).length));
  const masked = REDACT_CHARS.slice(0, len);

  return (
    <span
      className={`safe-name-blurred ${className ?? ''}`}
      style={style}
      aria-label={t('safeName.hidden')}
    >
      {masked}
    </span>
  );
}

import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../i18n/locale';
import { formatDecimal, formatInt } from '../utils/format';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  staticMode?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  duration = 0.95,
  decimals = 0,
  suffix = '',
  prefix = '',
  staticMode = false,
  className,
}: AnimatedNumberProps) {
  const { i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const [display, setDisplay] = useState(staticMode ? value : 0);

  useEffect(() => {
    if (staticMode) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        setDisplay(latest);
      },
    });
    return () => controls.stop();
  }, [value, duration, staticMode]);

  const formatted = decimals > 0 ? formatDecimal(display, decimals, locale) : formatInt(display, locale);

  return (
    <span className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

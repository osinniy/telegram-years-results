import type { Award } from '../../types/stats';
import type { SupportedLocale } from '../../i18n/locale';
import { formatDecimal, formatDuration, formatInt } from '../../utils/format';

/** Pinned translate signature for this module — do not widen to i18next's TFunction. */
export type TranslateFn = (key: string, opts?: Record<string, unknown>) => string;

export function awardCopy(
  award: Award,
  t: TranslateFn,
  locale: SupportedLocale,
): { title: string; subtitle: string } {
  const p = award.params;
  const base = `awards.${award.id}`;
  const title = t(`${base}.title`);
  switch (award.id) {
    case 'voice_lord':
      return { title, subtitle: t(`${base}.subtitle`, { duration: formatDuration(p.totalSeconds, locale) }) };
    case 'circle_director':
      return { title, subtitle: t(`${base}.subtitle`, {
        count: p.count, formattedCount: formatInt(p.count, locale),
        duration: formatDuration(p.totalSeconds, locale) }) };
    case 'ignored':
      return { title, subtitle: t(`${base}.subtitle`, {
        ignoredPct: p.ignoredPct,
        formattedIgnored: formatInt(p.ignored, locale),
        formattedEligible: formatInt(p.eligible, locale) }) };
    case 'essayist':
    case 'laconic': {
      const rounded = Math.round(p.avgWords);
      return { title, subtitle: t(`${base}.subtitle`, {
        count: rounded, formattedAvg: formatDecimal(p.avgWords, 1, locale) }) };
    }
    case 'reaction_magnet':
      return { title, subtitle: t(`${base}.subtitle`, {
        count: p.count, formattedCount: formatInt(p.count, locale),
        formattedAvg: formatDecimal(p.avgPerMsg, 1, locale) }) };
    case 'reviver':
      return { title, subtitle: t(`${base}.subtitle`, {
        count: p.count, formattedCount: formatInt(p.count, locale), threshold: p.threshold }) };
    case 'night_owl':
    case 'early_bird':
      return { title, subtitle: t(`${base}.subtitle`, {
        count: p.count, formattedCount: formatInt(p.count, locale), sharePct: p.sharePct }) };
    case 'forwarder':
      return { title, subtitle: t(`${base}.subtitle`, { formattedCount: formatInt(p.count, locale) }) };
    default: // monopolist, sticker_king — count only (+ sharePct handled above via night/early)
      return { title, subtitle: t(`${base}.subtitle`, {
        count: p.count, formattedCount: formatInt(p.count, locale),
        ...(p.sharePct !== undefined ? { sharePct: p.sharePct } : {}) }) };
  }
}

import type { BookComparison, BookId } from '../types/stats';

export const PARTICIPANT_COLORS = [
  '#FF4D6D', // coral rose
  '#00E5A3', // neon mint
  '#FFB703', // electric amber
  '#8B5CF6', // vivid violet
  '#00BBF9', // cyber cyan
  '#FF7B00', // tangerine
  '#C0FF38', // acid lime
  '#F472B6', // hot pink
  '#38BDF8', // sky pulse
  '#FACC15', // solar yellow
] as const;

export function formatInt(n: number, locale: string): string {
  return Math.round(n).toLocaleString(locale);
}

export function formatDecimal(n: number, digits = 1, locale: string): string {
  return n.toLocaleString(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatUnit(value: number, locale: string, unit: 'hour' | 'minute' | 'second'): string {
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value);
}

export function formatDuration(totalSeconds: number, locale: string): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hours > 0) {
    return `${formatUnit(hours, locale, 'hour')} ${formatUnit(mins, locale, 'minute')}`;
  }
  if (mins > 0) {
    return remSec > 0
      ? `${formatUnit(mins, locale, 'minute')} ${formatUnit(remSec, locale, 'second')}`
      : formatUnit(mins, locale, 'minute');
  }
  return formatUnit(remSec, locale, 'second');
}

export function formatMinutesCompact(totalSeconds: number, locale: string): string {
  const mins = totalSeconds / 60;
  if (mins >= 100) return formatUnit(Math.round(mins), locale, 'minute');
  if (mins >= 1) {
    return new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'short',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(mins);
  }
  return formatUnit(Math.round(totalSeconds), locale, 'second');
}

export function formatDate(dateKey: string, locale: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (!Number.isFinite(y) || m < 0 || m > 11 || !Number.isFinite(d)) return dateKey;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m, d)));
}

export function formatMonthShort(monthIndex0Based: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2026, monthIndex0Based, 1)),
  );
}

export function formatFileSize(bytes: number, locale: string): string {
  const nf = (v: number, unit: 'byte' | 'kilobyte' | 'megabyte') =>
    new Intl.NumberFormat(locale, {
      style: 'unit', unit, unitDisplay: 'short',
      minimumFractionDigits: 1, maximumFractionDigits: 1,
    }).format(v);
  if (bytes < 1024) return new Intl.NumberFormat(locale, { style: 'unit', unit: 'byte', unitDisplay: 'short' }).format(bytes);
  if (bytes < 1024 * 1024) return nf(bytes / 1024, 'kilobyte');
  return nf(bytes / (1024 * 1024), 'megabyte');
}

export function isLikelyBot(fromId: string, names: string[]): boolean {
  if (/bot$/i.test(fromId)) return true;
  return names.some((n) => {
    const trimmed = n.trim().toLowerCase();
    return (
      trimmed.endsWith('bot') ||
      trimmed.endsWith('бот') ||
      /\bbot\b/.test(trimmed) ||
      /\bбот\b/.test(trimmed)
    );
  });
}

export function getBookComparisons(totalWords: number, totalChars: number): { pagesEquivalent: number; comparison: BookComparison } {
  // Approximate word counts of well-known books (English editions)
  const pagesEquivalent = Math.max(1, Math.round(totalChars / 1800));
  const books: Array<{ id: BookId; words: number }> = [
    { id: 'old_man_and_sea', words: 27000 },
    { id: 'great_gatsby', words: 47000 },
    { id: 'nineteen_eighty_four', words: 88000 },
    { id: 'pride_and_prejudice', words: 123000 },
    { id: 'jane_eyre', words: 184000 },
    { id: 'count_of_monte_cristo', words: 464000 },
  ];

  if (totalWords < 1500) {
    return {
      pagesEquivalent,
      comparison: { bookId: 'pages', count: pagesEquivalent, unit: 'pages' as const },
    };
  }

  // Pick the book whose ratio is closest to 1.1x (ratios >= 0.15) so the comparison feels vivid
  const ranked = books
    .map((b) => ({ book: b, ratio: totalWords / b.words }))
    .filter((x) => x.ratio >= 0.15)
    .sort((a, b) => Math.abs(Math.log(a.ratio) - Math.log(1.1)) - Math.abs(Math.log(b.ratio) - Math.log(1.1)));

  const best = ranked[0] ?? { book: books[0], ratio: totalWords / books[0].words };
  const ratioRounded = best.ratio >= 10 ? Math.round(best.ratio) : Math.round(best.ratio * 10) / 10;

  return {
    pagesEquivalent,
    comparison: { bookId: best.book.id, count: ratioRounded, unit: 'times' as const },
  };
}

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

export function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(n)) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function formatInt(n: number, locale = 'ru'): string {
  return Math.round(n).toLocaleString(locale);
}

export function formatDecimal(n: number, digits = 1, locale = 'ru'): string {
  return n.toLocaleString(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatUnit(value: number, locale: string, unit: 'hour' | 'minute' | 'second'): string {
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value);
}

export function formatDuration(totalSeconds: number, locale = 'ru'): string {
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

export function formatDurationRu(totalSeconds: number): string {
  return formatDuration(totalSeconds, 'ru');
}

export function formatMinutesCompact(totalSeconds: number, locale = 'ru'): string {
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

export const MONTHS_SHORT = [
  'янв', 'фев', 'мар', 'апр', 'май', 'июн',
  'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];

export function formatDate(dateKey: string, locale = 'ru'): string {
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

export function formatDateRu(dateKey: string): string {
  return formatDate(dateKey, 'ru');
}

export function formatMonthShort(monthIndex0Based: number, locale = 'ru'): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2026, monthIndex0Based, 1)),
  );
}

export function formatFileSize(bytes: number, locale = 'ru'): string {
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

export function getBookComparisons(totalWords: number, totalChars: number) {
  // Real word/char counts of well-known Russian books
  const pagesEquivalent = Math.max(1, Math.round(totalChars / 1800));
  const books = [
    { label: '«Евгений Онегин»', author: 'А. С. Пушкин', words: 22000 },
    { label: '«Собачье сердце»', author: 'М. А. Булгаков', words: 31000 },
    { label: '«Маленький принц»', author: 'А. де Сент-Экзюпери', words: 16500 },
    { label: '«Мастер и Маргарита»', author: 'М. А. Булгаков', words: 130000 },
    { label: '«Война и мир»', author: 'Л. Н. Толстой', words: 460000 },
  ];

  if (totalWords < 1500) {
    return {
      pagesEquivalent,
      comparison: {
        label: 'страниц печатной книги',
        author: 'по 1 800 знаков на страницу',
        count: pagesEquivalent,
        unit: 'pages' as const,
        explanation: `${formatInt(pagesEquivalent)} ${pluralizeRu(pagesEquivalent, 'страница', 'страницы', 'страниц')} — отличный старт для рассказа.`,
      },
      secondaryComparison: null,
    };
  }

  // Pick the book with ratio closest to 0.5–3.0x so the comparison feels vivid
  const ranked = books
    .map((b) => ({ book: b, ratio: totalWords / b.words }))
    .filter((x) => x.ratio >= 0.15)
    .sort((a, b) => Math.abs(Math.log(a.ratio) - Math.log(1.1)) - Math.abs(Math.log(b.ratio) - Math.log(1.1)));

  const best = ranked[0] ?? { book: books[2], ratio: totalWords / books[2].words };
  const ratioRounded = best.ratio >= 10 ? Math.round(best.ratio) : Math.round(best.ratio * 10) / 10;

  return {
    pagesEquivalent,
    comparison: {
      label: best.book.label,
      author: best.book.author,
      count: ratioRounded,
      unit: 'times' as const,
      explanation: `Как ${formatDecimal(ratioRounded, ratioRounded >= 10 ? 0 : 1)}× ${best.book.label} (~${formatInt(pagesEquivalent)} ${pluralizeRu(pagesEquivalent, 'страница', 'страницы', 'страниц')}).`,
    },
    secondaryComparison: {
      label: 'страниц книги',
      author: 'стандарт A5',
      count: pagesEquivalent,
      unit: 'pages' as const,
      explanation: `Примерно ${formatInt(pagesEquivalent)} ${pluralizeRu(pagesEquivalent, 'страница', 'страницы', 'страниц')} плотного текста.`,
    },
  };
}

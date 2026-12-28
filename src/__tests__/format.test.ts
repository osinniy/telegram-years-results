import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDecimal,
  formatDuration,
  formatFileSize,
  formatInt,
  formatMinutesCompact,
  formatMonthShort,
  getBookComparisons,
} from '../utils/format';

const int = (n: number, l: string) => new Intl.NumberFormat(l).format(Math.round(n));
const dec = (n: number, d: number, l: string) =>
  new Intl.NumberFormat(l, { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const dur = (n: number, l: string, unit: 'hour' | 'minute' | 'second') =>
  new Intl.NumberFormat(l, { style: 'unit', unit, unitDisplay: 'short' }).format(n);

describe('locale formatting', () => {
  it('groups integers per locale', () => {
    expect(formatInt(1234567, 'en')).toBe(int(1234567, 'en'));
    expect(formatInt(1234567, 'ru')).toBe(int(1234567, 'ru'));
    expect(formatInt(1234567, 'uk')).toBe(int(1234567, 'uk'));
    expect(formatInt(1234567, 'en')).not.toBe(formatInt(1234567, 'ru'));
  });
  it('formats decimals per locale', () => {
    expect(formatDecimal(1.5, 1, 'en')).toBe(dec(1.5, 1, 'en'));
    expect(formatDecimal(1.5, 1, 'ru')).toBe(dec(1.5, 1, 'ru'));
  });
  it('durations use localized units with preserved part selection', () => {
    expect(formatDuration(3720, 'en')).toBe(`${dur(1, 'en', 'hour')} ${dur(2, 'en', 'minute')}`);
    expect(formatDuration(90, 'ru')).toBe(`${dur(1, 'ru', 'minute')} ${dur(30, 'ru', 'second')}`);
    expect(formatDuration(45, 'en')).toBe(dur(45, 'en', 'second'));
    expect(formatMinutesCompact(6000, 'en')).toBe(dur(100, 'en', 'minute'));
    expect(formatMinutesCompact(90, 'en')).toBe(
      new Intl.NumberFormat('en', { style: 'unit', unit: 'minute', unitDisplay: 'short', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(1.5),
    );
    expect(formatMinutesCompact(45, 'ru')).toBe(dur(45, 'ru', 'second'));
  });
  it('formats dates and short months per locale', () => {
    const long = (l: string) =>
      new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2026, 7, 14)),
      );
    expect(formatDate('2026-08-14', 'en')).toBe(long('en'));
    expect(formatDate('2026-08-14', 'ru')).toBe(long('ru'));
    expect(
      formatMonthShort(7, 'en'),
    ).toBe(new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 7, 1))));
    expect(formatDate('not-a-date', 'en')).toBe('not-a-date');
    expect(formatDate('2026-08-14', 'uk')).toBe(long('uk'));
    expect(formatMonthShort(7, 'uk')).toBe(
      new Intl.DateTimeFormat('uk', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 7, 1))),
    );
  });
  it('formats durations and decimals in Ukrainian', () => {
    expect(formatDuration(3720, 'uk')).toBe(`${dur(1, 'uk', 'hour')} ${dur(2, 'uk', 'minute')}`);
    expect(formatDecimal(1.5, 1, 'uk')).toBe(dec(1.5, 1, 'uk'));
  });
  it('formats file sizes per locale', () => {
    expect(formatFileSize(1536, 'en')).toBe(
      new Intl.NumberFormat('en', { style: 'unit', unit: 'kilobyte', unitDisplay: 'short', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(1.5),
    );
  });
});

describe('getBookComparisons (#8)', () => {
  it('keeps the pages fallback for totalWords < 1500', () => {
    const { pagesEquivalent, comparison } = getBookComparisons(1499, 18000);
    expect(pagesEquivalent).toBe(10);
    expect(comparison).toEqual({ bookId: 'pages', count: 10, unit: 'pages' });
    expect(getBookComparisons(0, 0).comparison).toEqual({ bookId: 'pages', count: 1, unit: 'pages' });
  });

  it('falls back to the smallest book when no ratio reaches 0.15', () => {
    // 1500 <= totalWords < 0.15*27000=4050: ranked is empty, so books[0] is used.
    expect(getBookComparisons(1500, 0).comparison).toEqual({ bookId: 'old_man_and_sea', count: 0.1, unit: 'times' });
    expect(getBookComparisons(4000, 0).comparison).toEqual({ bookId: 'old_man_and_sea', count: 0.1, unit: 'times' });
    expect(getBookComparisons(4049, 0).comparison).toEqual({ bookId: 'old_man_and_sea', count: 0.1, unit: 'times' });
    // At 4050 the ratio reaches 0.15 and the ranked path takes over (0.15 -> 0.2).
    expect(getBookComparisons(4050, 0).comparison).toEqual({ bookId: 'old_man_and_sea', count: 0.2, unit: 'times' });
  });

  it('picks the expected book across the small-to-large ladder', () => {
    const cases: Array<[number, string, number]> = [
      [27000, 'old_man_and_sea', 1],
      [30000, 'old_man_and_sea', 1.1],
      [47000, 'great_gatsby', 1],
      [88000, 'nineteen_eighty_four', 1],
      [123000, 'pride_and_prejudice', 1],
      [184000, 'jane_eyre', 1],
      [464000, 'count_of_monte_cristo', 1],
      [1000000, 'count_of_monte_cristo', 2.2],
      // Just below/above the old_man_and_sea -> great_gatsby crossover (~39,185 words)
      [39000, 'old_man_and_sea', 1.4],
      [39500, 'great_gatsby', 0.8],
      // ratio >= 10 uses integer rounding
      [5000000, 'count_of_monte_cristo', 11],
    ];
    for (const [totalWords, bookId, count] of cases) {
      expect(getBookComparisons(totalWords, 0).comparison).toEqual({ bookId, count, unit: 'times' });
    }
  });
});

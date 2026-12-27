import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDecimal,
  formatDuration,
  formatFileSize,
  formatInt,
  formatMinutesCompact,
  formatMonthShort,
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
  });
  it('formats file sizes per locale', () => {
    expect(formatFileSize(1536, 'en')).toBe(
      new Intl.NumberFormat('en', { style: 'unit', unit: 'kilobyte', unitDisplay: 'short', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(1.5),
    );
  });
});

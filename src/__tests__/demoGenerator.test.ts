import { describe, expect, it } from 'vitest';
import { generateDemoChatExport, generateDemoChatJson } from '../parser/demoGenerator';
import { parseTelegramJsonString } from '../parser/streamParser';
import type { ParsedMessage } from '../types/telegram';

describe('demoGenerator', () => {
  it('generates deterministic valid Telegram Desktop JSON with rich feature coverage', () => {
    const a = generateDemoChatJson(20260401);
    const b = generateDemoChatJson(20260401);
    expect(a).toBe(b);

    const parsed: ParsedMessage[] = [];
    const res = parseTelegramJsonString(a, {
      onMessage: (m) => parsed.push(m),
    });

    expect(res.name).toBe('Трое в лодке, не считая дедлайна');
    expect(res.serviceSkipped).toBeGreaterThan(5);
    expect(res.corruptSkipped).toBe(0);

    const msgs2026 = parsed.filter((m) => m.year === 2026);
    const msgs2025 = parsed.filter((m) => m.year === 2025);
    expect(msgs2026.length).toBeGreaterThan(2000);
    expect(msgs2025.length).toBe(3);

    // Covers duplicate names with different from_id
    const raw = generateDemoChatExport(20260401);
    const dimaIds = new Set(
      raw.messages?.filter((m) => m.from === 'Дима').map((m) => m.from_id)
    );
    expect(dimaIds.size).toBe(2);

    // Covers bot, voice, video_message, sticker, photo, forwarded, reactions, replies
    expect(msgs2026.some((m) => m.fromName === 'НапоминалкаBot')).toBe(true);
    expect(msgs2026.some((m) => m.mediaType === 'voice_message')).toBe(true);
    expect(msgs2026.some((m) => m.mediaType === 'video_message')).toBe(true);
    expect(msgs2026.some((m) => m.mediaType === 'sticker')).toBe(true);
    expect(msgs2026.some((m) => m.hasPhoto)).toBe(true);
    expect(msgs2026.some((m) => m.isForwarded)).toBe(true);
    expect(msgs2026.some((m) => m.reactions.length > 0)).toBe(true);
    expect(msgs2026.some((m) => m.replyToId > 0)).toBe(true);
  });

  it('generates an English demo fixture on request', () => {
    const en = generateDemoChatExport(20260401, 'en');
    expect(en.name).toBe('Three in a Boat, Not Counting the Deadline');
    const fromNames = en.messages?.map((m) => m.from).filter((n): n is string => Boolean(n)) ?? [];
    const expected = new Set(['Anna', 'Dima', 'Katya', 'Max', 'Olga', 'Sasha', 'ReminderBot']);
    for (const name of fromNames) expect(expected.has(name)).toBe(true);
    expect(fromNames.some((n) => /[А-Яа-яЁё]/.test(n))).toBe(false);
    const dimaIds = new Set(en.messages?.filter((m) => m.from === 'Dima').map((m) => m.from_id));
    expect(dimaIds.size).toBe(2);
    expect(generateDemoChatJson(20260401, 'en')).not.toContain('Трое в лодке');
    expect(generateDemoChatJson(20260401, 'en')).not.toMatch(/[А-Яа-яЁё]/);
  });

  it('generates a Ukrainian demo fixture on request', () => {
    const uk = generateDemoChatExport(20260401, 'uk');
    expect(uk.name).toBe('Троє в човні, не рахуючи дедлайну');
    const fromNames = uk.messages?.map((m) => m.from).filter((n): n is string => Boolean(n)) ?? [];
    const expected = new Set(['Аня', 'Діма', 'Катя', 'Макс', 'Оля', 'Саша', 'НагадувалкаBot']);
    for (const name of fromNames) expect(expected.has(name)).toBe(true);
    // Ukrainian-specific letters present, Russian-only letters absent.
    expect(fromNames.some((n) => n.includes('і'))).toBe(true);
    expect(generateDemoChatJson(20260401, 'uk')).not.toMatch(/[ыэёъЫЭЁЪ]/);
    expect(generateDemoChatJson(20260401, 'uk')).not.toContain('Трое в лодке');
    expect(generateDemoChatJson(20260401, 'uk')).not.toContain('НапоминалкаBot');
    const dimaIds = new Set(uk.messages?.filter((m) => m.from === 'Діма').map((m) => m.from_id));
    expect(dimaIds.size).toBe(2);
  });
});

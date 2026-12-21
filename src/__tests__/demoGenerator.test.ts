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
});

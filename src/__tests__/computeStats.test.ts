import { describe, expect, it } from 'vitest';
import { generateDemoChatJson } from '../parser/demoGenerator';
import { parseTelegramJsonString } from '../parser/streamParser';
import { computeStatsFromMessages } from '../stats/computeStats';
import { createDefaultSettings } from '../types/settings';
import type { ParsedMessage } from '../types/telegram';

function makeMsg(overrides: Partial<ParsedMessage> & { id: number; fromId: string; unixSec: number }): ParsedMessage {
  const d = new Date(overrides.unixSec * 1000);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return {
    fromName: overrides.fromId,
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    dateKey: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    isForwarded: false,
    replyToId: -1,
    mediaType: null,
    hasPhoto: false,
    stickerEmoji: null,
    durationSeconds: 0,
    reactions: [],
    plainText: 'привет',
    charCount: 6,
    wordCount: 1,
    wordTokens: [],
    emojis: [],
    ...overrides,
  };
}

describe('computeStatsFromMessages', () => {
  it('skips slides without data for minimal chats (no invented numbers)', () => {
    const msgs = [
      makeMsg({ id: 1, fromId: 'u1', fromName: 'Одиночка', unixSec: Date.UTC(2026, 0, 1, 12) / 1000 }),
    ];
    const stats = computeStatsFromMessages(
      msgs,
      { chatName: '', chatType: 'saved_messages', totalRawObjects: 1, totalServiceSkipped: 0 },
      createDefaultSettings(2026)
    );

    expect(stats.totals.totalMessages).toBe(1);
    expect(stats.chatName).toBe('');
    expect(['one_onegin', 'heart_of_a_dog', 'little_prince', 'master_and_margarita', 'war_and_peace', 'pages']).toContain(stats.totals.comparison.bookId);
    expect(['times', 'pages']).toContain(stats.totals.comparison.unit);
    expect(stats.availableSlides).toEqual(['total', 'summary']);
    expect(stats.voice).toBeNull();
    expect(stats.media).toBeNull();
    expect(stats.replies).toBeNull();
    expect(stats.reviverIgnored).toBeNull();
    expect(stats.hours).toBeNull();
    expect(stats.awards).toEqual([]);
  });

  it('merges duplicate from_ids, hides bots, and applies nicknames accurately', () => {
    const base = Date.UTC(2026, 2, 10, 12, 0, 0) / 1000;
    const msgs = [
      makeMsg({ id: 1, fromId: 'dima_new', fromName: 'Дима', unixSec: base, wordCount: 4, wordTokens: ['докер', 'прод'] }),
      makeMsg({ id: 2, fromId: 'dima_old', fromName: 'Дима', unixSec: base + 60, wordCount: 3, wordTokens: ['докер', 'релиз'] }),
      makeMsg({ id: 3, fromId: 'anna', fromName: 'Аня', unixSec: base + 120, replyToId: 2, wordCount: 5, wordTokens: ['фигма', 'макет'] }),
      makeMsg({ id: 4, fromId: 'bot1', fromName: 'HelperBot', unixSec: base + 180, wordCount: 20, wordTokens: ['спамбот'] }),
      // Forwarded message must NOT count in words
      makeMsg({ id: 5, fromId: 'anna', fromName: 'Аня', unixSec: base + 240, isForwarded: true, wordCount: 0, charCount: 0, wordTokens: [] }),
    ];

    const stats = computeStatsFromMessages(
      msgs,
      { chatName: 'Тест', chatType: 'private_group', totalRawObjects: 5, totalServiceSkipped: 0 },
      {
        year: 2026,
        mergeMap: { dima_old: 'dima_new' },
        hiddenIds: ['bot1'],
        nicknames: { dima_new: 'Димон', anna: 'Анюта' },
        blurNames: false,
      }
    );

    expect(stats.participants.map((p) => p.displayName).sort()).toEqual(['Анюта', 'Димон']);
    expect(stats.totals.totalMessages).toBe(4);
    expect(stats.totals.forwardedMessages).toBe(1);
    expect(stats.totals.totalWords).toBe(12); // 4 + 3 + 5, bot hidden & forward excluded
    const dima = stats.participants.find((p) => p.id === 'dima_new')!;
    expect(dima.messageCount).toBe(2);
    expect(dima.repliesReceived).toBe(1);
  });

  it('tracks silence revivers and burst-ending ignored counts accurately', () => {
    const t0 = Date.UTC(2026, 4, 1, 10, 0, 0) / 1000;
    const h = 3600;
    const msgs: ParsedMessage[] = [];
    let id = 1;
    // Build 6 quiet cycles so both participants cross the eligible >= 10 threshold.
    // Sasha sends a 2-msg burst before each 8h silence and Katya revives each gap.
    for (let cycle = 0; cycle < 6; cycle++) {
      const start = t0 + cycle * 24 * h;
      msgs.push(makeMsg({ id: id++, fromId: 'sasha', fromName: 'Саша', unixSec: start }));
      msgs.push(makeMsg({ id: id++, fromId: 'sasha', fromName: 'Саша', unixSec: start + 60 }));
      // 8 hour silence
      msgs.push(makeMsg({ id: id++, fromId: 'katya', fromName: 'Катя', unixSec: start + 8 * h }));
      msgs.push(makeMsg({ id: id++, fromId: 'sasha', fromName: 'Саша', unixSec: start + 8 * h + 120 }));
      msgs.push(makeMsg({ id: id++, fromId: 'katya', fromName: 'Катя', unixSec: start + 8 * h + 240 }));
    }

    const stats = computeStatsFromMessages(
      msgs,
      { chatName: 'Тишина', chatType: 'private_group', totalRawObjects: msgs.length, totalServiceSkipped: 0 },
      createDefaultSettings(2026)
    );

    expect(stats.reviverIgnored).not.toBeNull();
    expect(stats.reviverIgnored!.revivers[0].id).toBe('katya');
    expect(stats.reviverIgnored!.revivers[0].revivals).toBe(6);
    expect(stats.reviverIgnored!.ignored[0].id).toBe('sasha');
    expect(stats.reviverIgnored!.ignored[0].ignoredCount).toBe(6);
  });

  it('computes all 11 slides cleanly on demo chat with forwarded spam excluded from signature words', () => {
    const json = generateDemoChatJson(20260401);
    const msgs: ParsedMessage[] = [];
    const res = parseTelegramJsonString(json, { onMessage: (m) => msgs.push(m) });

    const stats = computeStatsFromMessages(
      msgs,
      {
        chatName: res.name,
        chatType: res.type,
        totalRawObjects: res.messagesScanned,
        totalServiceSkipped: res.serviceSkipped,
      },
      {
        year: 2026,
        mergeMap: { user1002_old: 'user1002' },
        hiddenIds: ['user9999'],
        nicknames: {},
        blurNames: false,
      }
    );

    expect(stats.availableSlides).toEqual([
      'total',
      'top',
      'calendar',
      'hours',
      'words',
      'media',
      'voice',
      'replies',
      'reviver',
      'awards',
      'summary',
    ]);

    expect(stats.calendar?.craziestDay.dateKey).toBe('2026-08-14');
    expect(stats.hours?.nightOwl?.name).toBe('Дима');
    expect(stats.hours?.earlyBird?.name).toBe('Аня');
    expect(stats.voice?.longestClip?.authorName).toBe('Дима');

    // Forwarded spam words must NEVER appear as anyone's signature word
    const allSigWords = stats.signatureWords.flatMap((p) => p.words.map((w) => w.word));
    expect(allSigWords).not.toContain('криптовалюта');
    expect(allSigWords).not.toContain('блокчейн');
    expect(allSigWords).not.toContain('дивиденды');
  });
});

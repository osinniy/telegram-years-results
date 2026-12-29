import { describe, expect, it } from 'vitest';
import { generateDemoChatJson } from '../parser/demoGenerator';
import { parseTelegramJsonString } from '../parser/streamParser';
import { computeStatsFromMessages, computeWrappedStats } from '../stats/computeStats';
import { YearAccumulator } from '../stats/yearAccumulator';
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

function makeReactedMsg(
  id: number,
  fromId: string,
  unixSec: number,
  reactionsCount: number,
  plainText: string,
): ParsedMessage {
  return makeMsg({
    id,
    fromId,
    unixSec,
    plainText,
    reactions: [{ emoji: '🔥', count: reactionsCount, isCustom: false }],
  });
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
    expect(['old_man_and_sea', 'great_gatsby', 'nineteen_eighty_four', 'pride_and_prejudice', 'jane_eyre', 'count_of_monte_cristo', 'pages']).toContain(stats.totals.comparison.bookId);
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

    // Elite gating on the demo (6 participants -> top-3 pool): awards
    // collapse to 3 people x 2. Pin this deliberately — share-tuning
    // changes to the demo cast should fail here on purpose.
    expect(stats.awards.map((a) => [a.id, a.participantName])).toEqual([
      ['monopolist', 'Катя'],
      ['voice_lord', 'Дима'],
      ['early_bird', 'Аня'],
      ['night_owl', 'Дима'],
      ['reviver', 'Аня'],
      ['sticker_king', 'Катя'],
    ]);
  });
});

describe('mostReactedMessage retention (#6)', () => {
  const base = Date.UTC(2026, 0, 5, 12, 0, 0) / 1000;

  // B's early 54 is followed by >48 reacted candidates: 30 from A (102..131,
  // which would fill a global top-24 pool) and 30 residue 2s from C.
  function buildStarvationMessages(): ParsedMessage[] {
    const msgs: ParsedMessage[] = [];
    let id = 1;
    let t = base;
    msgs.push(makeReactedMsg(id++, 'b', t, 54, 'b-best'));
    t += 60;
    for (let i = 0; i < 30; i++) {
      msgs.push(makeReactedMsg(id++, 'a', t, 102 + i, `a-${i}`));
      t += 60;
    }
    for (let i = 0; i < 30; i++) {
      msgs.push(makeReactedMsg(id++, 'c', t, 2, `c-${i}`));
      t += 60;
    }
    return msgs;
  }

  function metaFor(count: number) {
    return {
      chatName: 'Тест',
      chatType: 'private_group',
      totalRawObjects: count,
      totalServiceSkipped: 0,
      availableYears: [{ year: 2026, count }],
    };
  }

  function statsFor(msgs: ParsedMessage[], hiddenIds: string[]) {
    return computeStatsFromMessages(
      msgs,
      {
        chatName: 'Тест',
        chatType: 'private_group',
        totalRawObjects: msgs.length,
        totalServiceSkipped: 0,
      },
      { ...createDefaultSettings(2026), hiddenIds },
    );
  }

  it('hidden author with >24 high-reaction messages cannot starve visible author B', () => {
    const stats = statsFor(buildStarvationMessages(), ['a']);
    expect(stats.media?.mostReactedMessage).toMatchObject({
      id: 1,
      authorId: 'b',
      reactionsCount: 54,
    });
    expect(stats.media?.mostReactedMessage?.reactionsCount).not.toBe(2);
    expect(stats.media?.mostReactedMessage?.snippet).toEqual({ kind: 'text', text: 'b-best' });
  });

  it('global maximum still wins when nobody is hidden', () => {
    const stats = statsFor(buildStarvationMessages(), []);
    expect(stats.media?.mostReactedMessage).toMatchObject({
      id: 31,
      authorId: 'a',
      reactionsCount: 131,
    });
    expect(stats.media?.mostReactedMessage?.snippet).toEqual({ kind: 'text', text: 'a-29' });
  });

  it('excludes a hidden/auto-hidden bot author, and yields no bubble when all hidden', () => {
    const msgs = [
      makeReactedMsg(1, 'helper_bot', base, 99, 'bot-best'),
      makeReactedMsg(2, 'anna', base + 60, 7, 'anna-best'),
      makeReactedMsg(3, 'anna', base + 120, 3, 'anna-low'),
    ];
    const stats = statsFor(msgs, ['helper_bot']);
    expect(stats.media?.mostReactedMessage).toMatchObject({
      id: 2,
      authorId: 'anna',
      reactionsCount: 7,
    });

    const allHidden = statsFor(msgs, ['helper_bot', 'anna']);
    expect(allHidden.media).toBeNull();
  });

  it('early high-count message survives pruning with >48 later candidates', () => {
    const msgs: ParsedMessage[] = [makeReactedMsg(1, 'early', base, 57, 'early-best')];
    let id = 2;
    let t = base + 60;
    for (let i = 0; i < 60; i++) {
      msgs.push(makeReactedMsg(id++, 'other', t, 2, `other-${i}`));
      t += 60;
      msgs.push(makeReactedMsg(id++, 'early', t, 1, `early-low-${i}`));
      t += 60;
    }
    const stats = statsFor(msgs, []);
    expect(stats.media?.mostReactedMessage).toMatchObject({
      id: 1,
      authorId: 'early',
      reactionsCount: 57,
    });
    expect(stats.media?.mostReactedMessage?.snippet).toEqual({
      kind: 'text',
      text: 'early-best',
    });
  });

  it('retains exactly one best candidate per author (bounded, earliest on ties)', () => {
    const acc = new YearAccumulator(2026);
    let t = base;
    const feed = (fromId: string, count: number, text: string) => {
      acc.add(makeReactedMsg(acc.events.length + 1, fromId, t, count, text));
      t += 60;
    };
    feed('b', 10, 'b-10');
    feed('b', 54, 'b-54');
    feed('b', 20, 'b-20');
    feed('b', 54, 'b-54-tie');
    feed('a', 85, 'a-85');
    feed('a', 131, 'a-131');
    feed('a', 100, 'a-100');
    for (let i = 0; i < 100; i++) feed('a', 1, `a-low-${i}`);

    expect(acc.topReacted).toHaveLength(2);
    const idxByRawId = new Map(acc.rawAuthors.map((a, i) => [a.rawId, i]));
    const bBest = acc.topReacted.find((c) => c.authorIdx === idxByRawId.get('b'));
    const aBest = acc.topReacted.find((c) => c.authorIdx === idxByRawId.get('a'));
    expect(bBest).toMatchObject({ reactionsCount: 54 });
    expect(bBest?.snippet).toEqual({ kind: 'text', text: 'b-54' });
    expect(aBest).toMatchObject({ reactionsCount: 131 });
    expect(aBest?.snippet).toEqual({ kind: 'text', text: 'a-131' });
  });

  it('same cached accumulator (worker reuse) stays correct as the hidden set flips', () => {
    const msgs = buildStarvationMessages();
    const acc = new YearAccumulator(2026);
    for (const m of msgs) acc.add(m);
    const meta = metaFor(msgs.length);
    const withHidden = (hiddenIds: string[]) =>
      computeWrappedStats(acc, meta, { ...createDefaultSettings(2026), hiddenIds });

    expect(withHidden(['a']).media?.mostReactedMessage).toMatchObject({
      id: 1,
      authorId: 'b',
      reactionsCount: 54,
      snippet: { kind: 'text', text: 'b-best' },
    });
    expect(withHidden([]).media?.mostReactedMessage).toMatchObject({
      id: 31,
      authorId: 'a',
      reactionsCount: 131,
      snippet: { kind: 'text', text: 'a-29' },
    });
    // Flipping back must not have been corrupted by the previous computations.
    expect(withHidden(['a']).media?.mostReactedMessage).toMatchObject({
      authorId: 'b',
      reactionsCount: 54,
    });
    expect(acc.topReacted).toHaveLength(3);
  });

  it('merged raw authors and hidden-by-canonical resolve to the right best', () => {
    const msgs = [
      makeReactedMsg(1, 'dima_old', base, 80, 'old-best'),
      makeReactedMsg(2, 'anna', base + 60, 60, 'anna-best'),
      makeReactedMsg(3, 'dima_new', base + 120, 54, 'new-best'),
    ];
    const acc = new YearAccumulator(2026);
    for (const m of msgs) acc.add(m);
    const meta = metaFor(msgs.length);
    const mergeMap = { dima_old: 'dima_new' };

    // Merged: canonical best is the max across its raw authors (80, on dima_old).
    const merged = computeWrappedStats(acc, meta, { ...createDefaultSettings(2026), mergeMap });
    expect(merged.media?.mostReactedMessage).toMatchObject({
      authorId: 'dima_new',
      reactionsCount: 80,
    });
    expect(merged.media?.mostReactedMessage?.snippet).toEqual({ kind: 'text', text: 'old-best' });

    // Hiding only the raw author carrying the 80: that candidate is excluded.
    const hideRaw = computeWrappedStats(acc, meta, {
      ...createDefaultSettings(2026),
      mergeMap,
      hiddenIds: ['dima_old'],
    });
    expect(hideRaw.media?.mostReactedMessage).toMatchObject({
      authorId: 'anna',
      reactionsCount: 60,
    });

    // Hiding the canonical id excludes both merged raw authors.
    const hideCanon = computeWrappedStats(acc, meta, {
      ...createDefaultSettings(2026),
      mergeMap,
      hiddenIds: ['dima_new'],
    });
    expect(hideCanon.media?.mostReactedMessage).toMatchObject({
      authorId: 'anna',
      reactionsCount: 60,
    });
  });
});

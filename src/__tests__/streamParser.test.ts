import { describe, expect, it } from 'vitest';
import {
  CodedParseError,
  normalizeTelegramMessage,
  parseTelegramJsonString,
  parseTelegramStream,
} from '../parser/streamParser';
import type { ParsedMessage } from '../types/telegram';

function makeChunkedByteStream(input: string, chunkBytes: number): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(input);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.slice(offset, Math.min(offset + chunkBytes, bytes.byteLength)));
      offset += chunkBytes;
    },
  });
}

describe('normalizeTelegramMessage', () => {
  it('skips service messages and non-message entries', () => {
    expect(normalizeTelegramMessage({ id: 1, type: 'service', action: 'pin_message' }).kind).toBe(
      'service'
    );
    expect(normalizeTelegramMessage({ id: 2, type: 'other' }).kind).toBe('skipped');
  });

  it('distinguishes participants by from_id even when names match', () => {
    const a = normalizeTelegramMessage({
      id: 10,
      type: 'message',
      date: '2026-05-01T10:00:00',
      date_unixtime: '1777629600',
      from: 'Дима',
      from_id: 'user100',
      text: 'привет',
    });
    const b = normalizeTelegramMessage({
      id: 11,
      type: 'message',
      date: '2026-05-01T10:01:00',
      date_unixtime: '1777629660',
      from: 'Дима',
      from_id: 'user200',
      text: 'привет',
    });
    expect(a.message?.fromId).toBe('user100');
    expect(b.message?.fromId).toBe('user200');
    expect(a.message?.fromId).not.toBe(b.message?.fromId);
  });

  it('parses wall-clock date hour without timezone shifting', () => {
    const res = normalizeTelegramMessage({
      id: 12,
      type: 'message',
      date: '2026-03-14T23:41:09',
      date_unixtime: '1773513669',
      from: 'Аня',
      from_id: 'user1',
      text: 'поздний тест',
    });
    expect(res.message?.year).toBe(2026);
    expect(res.message?.dateKey).toBe('2026-03-14');
    expect(res.message?.hour).toBe(23);
  });
});

describe('TelegramStreamParser', () => {
  it('parses UTF-8 emojis, escaped braces/quotes, and metadata after messages across tiny 13-byte chunks', async () => {
    const fixture =
      '\uFEFF' +
      JSON.stringify({
        extra: { messages: [{ fake: true }], note: 'escaped } ] "' },
        messages: [
          {
            id: 1,
            type: 'service',
            date: '2026-01-01T00:00:00',
            date_unixtime: '1767225600',
            action: 'create_group',
          },
          {
            id: 2,
            type: 'message',
            date: '2026-02-10T01:15:00',
            date_unixtime: '1770686100',
            from: 'Катя',
            from_id: 'user3',
            text: ['Строка со "скобками" } ] и эмодзи ', { type: 'bold', text: 'шаурма 🔥🚀' }],
            reactions: [
              { type: 'emoji', count: 3, emoji: '❤️' },
              { type: 'custom_emoji', count: 2, document_id: '999' },
            ],
          },
          {
            id: 3,
            type: 'message',
            date: '2026-02-10T01:16:00',
            date_unixtime: '1770686160',
            from: 'Дима',
            from_id: 'user2',
            forwarded_from: 'Канал',
            text: 'эксклюзив инфляция криптовалюта',
          },
          {
            id: 4,
            type: 'message',
            date: '2026-02-10T01:17:00',
            date_unixtime: '1770686220',
            from: 'Дима',
            from_id: 'user2',
            media_type: 'voice_message',
            duration_seconds: 45,
            reply_to_message_id: 2,
          },
        ],
        type: 'private_supergroup',
        name: 'Чат "Проверка" 🔥',
      });

    const collected: ParsedMessage[] = [];
    const result = await parseTelegramStream(makeChunkedByteStream(fixture, 13), {
      totalBytes: new TextEncoder().encode(fixture).byteLength,
      onMessage: (m) => collected.push(m),
      progressIntervalMs: 0,
    });

    expect(result.name).toBe('Чат "Проверка" 🔥');
    expect(result.type).toBe('private_supergroup');
    expect(result.messagesScanned).toBe(4);
    expect(result.serviceSkipped).toBe(1);
    expect(result.messagesKept).toBe(3);
    expect(result.corruptSkipped).toBe(0);

    expect(collected[0].wordTokens).toContain('шаурма');
    expect(collected[0].reactions).toEqual([
      { emoji: '❤️', count: 3, isCustom: false },
      { emoji: '✨', count: 2, isCustom: true },
    ]);
    expect(collected[1].isForwarded).toBe(true);
    expect(collected[1].wordTokens).toEqual([]);
    expect(collected[2].mediaType).toBe('voice_message');
    expect(collected[2].durationSeconds).toBe(45);
    expect(collected[2].replyToId).toBe(2);
  });

  it('rejects files without a messages array', () => {
    try {
      parseTelegramJsonString('{"name": "oops", "items": []}', { onMessage: () => {} });
      expect.unreachable('should throw');
    } catch (e) {
      expect(e).toBeInstanceOf(CodedParseError);
      expect((e as CodedParseError).code).toBe('missingMessagesArray');
    }
  });

  it('skips corrupt single message object without crashing stream', () => {
    const raw =
      '{"name":"X","type":"group","messages":[{"id":1,"type":"message","date":"2026-01-01T10:00:00","date_unixtime":"1767261600","from":"A","from_id":"u1","text":"ok"},{bad json},{"id":2,"type":"message","date":"2026-01-01T11:00:00","date_unixtime":"1767265200","from":"B","from_id":"u2","text":"fine"}]}';
    const collected: ParsedMessage[] = [];
    const res = parseTelegramJsonString(raw, { onMessage: (m) => collected.push(m) }, 19);
    expect(res.corruptSkipped).toBe(1);
    expect(collected.map((m) => m.id)).toEqual([1, 2]);
  });
});

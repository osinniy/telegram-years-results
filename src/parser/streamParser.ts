import type {
  NormalizedMediaType,
  ParsedMessage,
  ParsedReaction,
  RawTelegramMessage,
} from '../types/telegram';
import { extractTelegramText, normalizeEmoji } from './textExtractor';
import type { ParseErrorCode } from '../worker/protocol';

export class CodedParseError extends Error {
  readonly code: ParseErrorCode;
  constructor(code: ParseErrorCode) {
    super(code);
    this.name = 'CodedParseError';
    this.code = code;
  }
}

export interface StreamParseMeta {
  name: string;
  type: string;
}

export interface StreamParseProgress {
  bytesRead: number;
  totalBytes: number;
  messagesScanned: number;
  messagesKept: number;
}

export interface StreamParseResult {
  name: string;
  type: string;
  messagesScanned: number;
  messagesKept: number;
  serviceSkipped: number;
  corruptSkipped: number;
}

export interface StreamParseOptions {
  totalBytes?: number;
  signal?: AbortSignal;
  onMeta?: (meta: StreamParseMeta) => void;
  onMessage: (msg: ParsedMessage) => void;
  onProgress?: (progress: StreamParseProgress) => void;
  progressIntervalMs?: number;
}

const KNOWN_MEDIA_TYPES = new Set<NormalizedMediaType>([
  'voice_message',
  'video_message',
  'sticker',
  'animation',
  'video_file',
  'audio_file',
]);

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/;

function parseNumberSafe(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const num = Number(value);
    if (Number.isFinite(num)) return num;
  }
  return null;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function normalizeMediaType(raw: unknown): NormalizedMediaType {
  if (typeof raw !== 'string' || !raw) return null;
  if (KNOWN_MEDIA_TYPES.has(raw as NormalizedMediaType)) {
    return raw as NormalizedMediaType;
  }
  return 'other';
}

function normalizeReactions(raw: unknown): ParsedReaction[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const result: ParsedReaction[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as {
      type?: unknown;
      count?: unknown;
      emoji?: unknown;
      recent?: unknown;
    };
    const countRaw = parseNumberSafe(rec.count);
    const recentLen = Array.isArray(rec.recent) ? rec.recent.length : 0;
    const count = Math.max(0, Math.round(countRaw ?? (recentLen || 1)));
    if (count === 0) continue;

    if (rec.type === 'custom_emoji') {
      result.push({ emoji: '✨', count, isCustom: true });
    } else if (rec.type === 'paid') {
      result.push({ emoji: '⭐', count, isCustom: true });
    } else if (typeof rec.emoji === 'string' && rec.emoji.trim()) {
      result.push({ emoji: normalizeEmoji(rec.emoji), count, isCustom: false });
    }
  }
  return result;
}

export function normalizeTelegramMessage(raw: unknown): {
  kind: 'message' | 'service' | 'skipped';
  message?: ParsedMessage;
} {
  if (!raw || typeof raw !== 'object') {
    return { kind: 'skipped' };
  }
  const obj = raw as RawTelegramMessage;
  if (obj.type === 'service') {
    return { kind: 'service' };
  }
  if (obj.type !== 'message') {
    return { kind: 'skipped' };
  }

  // Parse wall-clock date components from Telegram's local ISO string when present,
  // while keeping exact UTC epoch seconds from date_unixtime for silence gap calculations.
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let dateKey = '';
  let unixSec = parseNumberSafe(obj.date_unixtime);

  if (typeof obj.date === 'string') {
    const m = ISO_DATE_RE.exec(obj.date.trim());
    if (m) {
      year = Number(m[1]);
      month = Number(m[2]);
      day = Number(m[3]);
      hour = m[4] ? Number(m[4]) : 0;
      const min = m[5] ? Number(m[5]) : 0;
      const sec = m[6] ? Number(m[6]) : 0;
      dateKey = `${m[1]}-${m[2]}-${m[3]}`;
      if (unixSec == null) {
        const parsed = Date.parse(obj.date);
        unixSec = Number.isFinite(parsed)
          ? Math.floor(parsed / 1000)
          : Math.floor(Date.UTC(year, month - 1, day, hour, min, sec) / 1000);
      }
    }
  }

  if (year === 0 && unixSec != null) {
    const d = new Date(unixSec * 1000);
    if (!Number.isNaN(d.getTime())) {
      year = d.getFullYear();
      month = d.getMonth() + 1;
      day = d.getDate();
      hour = d.getHours();
      dateKey = `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

  if (year === 0 || unixSec == null || month < 1 || month > 12 || day < 1 || day > 31) {
    return { kind: 'skipped' };
  }

  const rawFromName = typeof obj.from === 'string' && obj.from.trim() ? obj.from.trim() : '';
  const rawFromId =
    typeof obj.from_id === 'string' && obj.from_id.trim() ? obj.from_id.trim() : '';
  // Strictly distinguish participants by from_id when available.
  const fromId = rawFromId || (rawFromName ? `name:${rawFromName}` : 'unknown');
  const fromName = rawFromName || fromId;

  const isForwarded =
    typeof obj.forwarded_from === 'string' && obj.forwarded_from.trim().length > 0;

  const extracted = extractTelegramText(obj.text, isForwarded);

  const idNum = parseNumberSafe(obj.id);
  const replyNum = parseNumberSafe(obj.reply_to_message_id);
  const durationNum = parseNumberSafe(obj.duration_seconds);

  const mediaType = normalizeMediaType(obj.media_type);
  const stickerEmoji =
    typeof obj.sticker_emoji === 'string' && obj.sticker_emoji.trim()
      ? normalizeEmoji(obj.sticker_emoji)
      : null;

  return {
    kind: 'message',
    message: {
      id: idNum != null ? Math.trunc(idNum) : -1,
      fromId,
      fromName,
      year,
      month,
      day,
      hour: Math.max(0, Math.min(23, hour)),
      dateKey,
      unixSec: Math.trunc(unixSec),
      isForwarded,
      replyToId: replyNum != null ? Math.trunc(replyNum) : -1,
      mediaType,
      hasPhoto: Boolean(obj.photo),
      stickerEmoji,
      durationSeconds: durationNum != null && durationNum > 0 ? Math.min(durationNum, 86400) : 0,
      reactions: normalizeReactions(obj.reactions),
      plainText: extracted.plainText,
      charCount: extracted.charCount,
      wordCount: extracted.wordCount,
      wordTokens: extracted.wordTokens,
      emojis: extracted.emojis,
    },
  };
}

/**
 * O(N) streaming JSON parser tailored for Telegram Desktop result.json exports.
 * Reads arbitrarily chunked UTF-8 streams without holding the entire JSON AST in memory.
 */
export class TelegramStreamParser {
  private name = '';
  private type = '';
  private sawRootObject = false;
  private sawMessagesArray = false;

  // Root-level JSON navigation state
  private depth = 0; // 0 outside root, 1 inside root object
  private inString = false;
  private escaped = false;

  // Tracking root keys & scalar string values for "name" and "type"
  private rootState:
    | 'expect_key'
    | 'reading_key'
    | 'expect_colon'
    | 'expect_value'
    | 'reading_string_value'
    | 'skipping_value'
    | 'in_messages_array' = 'expect_key';
  private pendingKey = '';
  private keyParts: string[] = [];
  private valueParts: string[] = [];
  private skipDepth = 0; // relative depth while skipping an unrelated root value

  // Inside root.messages[]
  private msgObjDepth = 0; // 0 between items, >=1 inside a message object
  private msgParts: string[] = [];
  private inMsgArrayIgnoreDepth = 0; // in case non-object element appears

  private messagesScanned = 0;
  private messagesKept = 0;
  private serviceSkipped = 0;
  private corruptSkipped = 0;

  private readonly onMeta?: (meta: StreamParseMeta) => void;
  private readonly onMessage: (msg: ParsedMessage) => void;

  constructor(options: Pick<StreamParseOptions, 'onMeta' | 'onMessage'>) {
    this.onMeta = options.onMeta;
    this.onMessage = options.onMessage;
  }

  private emitMeta(): void {
    this.onMeta?.({ name: this.name, type: this.type });
  }

  private finalizeMessageObject(): void {
    const rawJson = this.msgParts.join('');
    this.msgParts = [];
    this.messagesScanned++;
    try {
      const parsed = JSON.parse(rawJson);
      const res = normalizeTelegramMessage(parsed);
      if (res.kind === 'message' && res.message) {
        this.messagesKept++;
        this.onMessage(res.message);
      } else if (res.kind === 'service') {
        this.serviceSkipped++;
      }
    } catch {
      this.corruptSkipped++;
    }
  }

  feed(chunk: string): void {
    if (!chunk) return;
    let i = 0;
    const len = chunk.length;

    // Strip leading UTF-8 BOM if present before root object.
    if (!this.sawRootObject && this.depth === 0 && chunk.charCodeAt(0) === 0xfeff) {
      i = 1;
    }

    let msgSliceStart = this.msgObjDepth > 0 ? 0 : -1;
    let keySliceStart = this.rootState === 'reading_key' ? 0 : -1;
    let valSliceStart = this.rootState === 'reading_string_value' ? 0 : -1;

    while (i < len) {
      const ch = chunk.charCodeAt(i);

      // Fast path: inside a message object string literal
      if (this.rootState === 'in_messages_array' && this.msgObjDepth > 0) {
        if (this.inString) {
          if (this.escaped) {
            this.escaped = false;
            i++;
            continue;
          }
          if (ch === 92 /* \ */) {
            this.escaped = true;
            i++;
            continue;
          }
          if (ch === 34 /* " */) {
            this.inString = false;
            i++;
            continue;
          }
          // Skip forward quickly to next " or \
          const nextQuote = chunk.indexOf('"', i);
          const nextSlash = chunk.indexOf('\\', i);
          if (nextQuote === -1 && nextSlash === -1) {
            i = len;
            break;
          }
          if (nextSlash === -1 || (nextQuote !== -1 && nextQuote < nextSlash)) {
            i = nextQuote;
          } else {
            i = nextSlash;
          }
          continue;
        }

        if (ch === 34 /* " */) {
          this.inString = true;
          i++;
          continue;
        }
        if (ch === 123 /* { */ || ch === 91 /* [ */) {
          this.msgObjDepth++;
          i++;
          continue;
        }
        if (ch === 125 /* } */ || ch === 93 /* ] */) {
          this.msgObjDepth--;
          if (this.msgObjDepth === 0) {
            // End of this message object (inclusive of '}')
            this.msgParts.push(chunk.slice(msgSliceStart, i + 1));
            msgSliceStart = -1;
            this.finalizeMessageObject();
          }
          i++;
          continue;
        }
        i++;
        continue;
      }

      // Between items in messages[]
      if (this.rootState === 'in_messages_array') {
        if (this.inMsgArrayIgnoreDepth > 0) {
          if (this.inString) {
            if (this.escaped) {
              this.escaped = false;
            } else if (ch === 92) {
              this.escaped = true;
            } else if (ch === 34) {
              this.inString = false;
            }
          } else if (ch === 34) {
            this.inString = true;
          } else if (ch === 123 || ch === 91) {
            this.inMsgArrayIgnoreDepth++;
          } else if (ch === 125 || ch === 93) {
            this.inMsgArrayIgnoreDepth--;
          }
          i++;
          continue;
        }

        if (ch === 123 /* { */) {
          this.msgObjDepth = 1;
          msgSliceStart = i;
          i++;
          continue;
        }
        if (ch === 91 /* [ */) {
          this.inMsgArrayIgnoreDepth = 1;
          i++;
          continue;
        }
        if (ch === 93 /* ] */) {
          // End of root.messages array
          this.rootState = 'expect_key';
          this.pendingKey = '';
          i++;
          continue;
        }
        i++;
        continue;
      }

      // Outside root object
      if (!this.sawRootObject) {
        if (ch === 32 || ch === 9 || ch === 10 || ch === 13) {
          i++;
          continue;
        }
        if (ch === 123 /* { */) {
          this.sawRootObject = true;
          this.depth = 1;
          this.rootState = 'expect_key';
          i++;
          continue;
        }
        throw new CodedParseError('notTelegramExport');
      }

      // Already exited root object
      if (this.depth === 0) {
        i++;
        continue;
      }

      // Reading a root property key string
      if (this.rootState === 'reading_key') {
        if (this.escaped) {
          this.escaped = false;
          i++;
          continue;
        }
        if (ch === 92 /* \ */) {
          this.escaped = true;
          i++;
          continue;
        }
        if (ch === 34 /* " */) {
          this.keyParts.push(chunk.slice(keySliceStart, i + 1));
          keySliceStart = -1;
          try {
            this.pendingKey = JSON.parse(this.keyParts.join(''));
          } catch {
            this.pendingKey = '';
          }
          this.keyParts = [];
          this.rootState = 'expect_colon';
          i++;
          continue;
        }
        i++;
        continue;
      }

      // Reading root "name" or "type" string value
      if (this.rootState === 'reading_string_value') {
        if (this.escaped) {
          this.escaped = false;
          i++;
          continue;
        }
        if (ch === 92 /* \ */) {
          this.escaped = true;
          i++;
          continue;
        }
        if (ch === 34 /* " */) {
          this.valueParts.push(chunk.slice(valSliceStart, i + 1));
          valSliceStart = -1;
          try {
            const val = JSON.parse(this.valueParts.join(''));
            if (typeof val === 'string') {
              if (this.pendingKey === 'name') {
                this.name = val;
                this.emitMeta();
              } else if (this.pendingKey === 'type') {
                this.type = val;
                this.emitMeta();
              }
            }
          } catch {
            // ignore malformed scalar
          }
          this.valueParts = [];
          this.pendingKey = '';
          this.rootState = 'expect_key';
          i++;
          continue;
        }
        i++;
        continue;
      }

      // Skipping an unrelated root property value (number, bool, null, string, nested obj/array)
      if (this.rootState === 'skipping_value') {
        if (this.inString) {
          if (this.escaped) {
            this.escaped = false;
          } else if (ch === 92) {
            this.escaped = true;
          } else if (ch === 34) {
            this.inString = false;
          }
          i++;
          continue;
        }
        if (ch === 34 /* " */) {
          this.inString = true;
          i++;
          continue;
        }
        if (ch === 123 /* { */ || ch === 91 /* [ */) {
          this.skipDepth++;
          i++;
          continue;
        }
        if (ch === 125 /* } */ || ch === 93 /* ] */) {
          if (this.skipDepth > 0) {
            this.skipDepth--;
            i++;
            continue;
          }
          if (ch === 125 /* } */) {
            this.depth = 0;
          }
          this.pendingKey = '';
          this.rootState = 'expect_key';
          i++;
          continue;
        }
        if (ch === 44 /* , */ && this.skipDepth === 0) {
          this.pendingKey = '';
          this.rootState = 'expect_key';
          i++;
          continue;
        }
        i++;
        continue;
      }

      // Whitespace or comma while navigating root object
      if (ch === 32 || ch === 9 || ch === 10 || ch === 13 || ch === 44 /* , */) {
        i++;
        continue;
      }

      if (this.rootState === 'expect_key') {
        if (ch === 34 /* " */) {
          this.keyParts = ['"'];
          keySliceStart = i + 1;
          this.escaped = false;
          this.rootState = 'reading_key';
          i++;
          continue;
        }
        if (ch === 125 /* } */) {
          this.depth = 0;
          i++;
          continue;
        }
        i++;
        continue;
      }

      if (this.rootState === 'expect_colon') {
        if (ch === 58 /* : */) {
          this.rootState = 'expect_value';
        }
        i++;
        continue;
      }

      if (this.rootState === 'expect_value') {
        if (this.pendingKey === 'messages' && ch === 91 /* [ */) {
          this.sawMessagesArray = true;
          this.rootState = 'in_messages_array';
          this.msgObjDepth = 0;
          this.msgParts = [];
          this.inString = false;
          this.escaped = false;
          i++;
          continue;
        }
        if (
          (this.pendingKey === 'name' || this.pendingKey === 'type') &&
          ch === 34 /* " */
        ) {
          this.valueParts = ['"'];
          valSliceStart = i + 1;
          this.escaped = false;
          this.rootState = 'reading_string_value';
          i++;
          continue;
        }
        // Any other value
        this.skipDepth = ch === 123 || ch === 91 ? 1 : 0;
        this.inString = ch === 34;
        this.escaped = false;
        this.rootState = 'skipping_value';
        i++;
        continue;
      }

      i++;
    }

    // Persist active slice tails across chunk boundaries
    if (this.rootState === 'in_messages_array' && this.msgObjDepth > 0 && msgSliceStart >= 0) {
      this.msgParts.push(chunk.slice(msgSliceStart));
    } else if (this.rootState === 'reading_key' && keySliceStart >= 0) {
      this.keyParts.push(chunk.slice(keySliceStart));
    } else if (this.rootState === 'reading_string_value' && valSliceStart >= 0) {
      this.valueParts.push(chunk.slice(valSliceStart));
    }
  }

  getCounts(): { messagesScanned: number; messagesKept: number } {
    return {
      messagesScanned: this.messagesScanned,
      messagesKept: this.messagesKept,
    };
  }

  finish(): StreamParseResult {
    if (!this.sawRootObject) {
      throw new CodedParseError('emptyOrInvalidJson');
    }
    if (!this.sawMessagesArray) {
      throw new CodedParseError('missingMessagesArray');
    }
    this.emitMeta();
    return {
      name: this.name,
      type: this.type || 'group',
      messagesScanned: this.messagesScanned,
      messagesKept: this.messagesKept,
      serviceSkipped: this.serviceSkipped,
      corruptSkipped: this.corruptSkipped,
    };
  }
}

export async function parseTelegramStream(
  stream: ReadableStream<Uint8Array>,
  options: StreamParseOptions
): Promise<StreamParseResult> {
  const parser = new TelegramStreamParser({
    onMeta: options.onMeta,
    onMessage: options.onMessage,
  });

  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const totalBytes = options.totalBytes ?? 0;
  const intervalMs = options.progressIntervalMs ?? 60;

  let bytesRead = 0;
  let lastProgressAt = 0;

  const report = (force = false) => {
    if (!options.onProgress) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - lastProgressAt < intervalMs) return;
    lastProgressAt = now;
    const counts = parser.getCounts();
    options.onProgress({
      bytesRead,
      totalBytes,
      messagesScanned: counts.messagesScanned,
      messagesKept: counts.messagesKept,
    });
  };

  try {
    while (true) {
      if (options.signal?.aborted) {
        await reader.cancel();
        throw new DOMException('Parsing cancelled', 'AbortError');
      }
      const { value, done } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      const text = decoder.decode(value, { stream: true });
      parser.feed(text);
      report(false);
    }

    const tail = decoder.decode();
    if (tail) {
      parser.feed(tail);
    }
    const result = parser.finish();
    report(true);
    return result;
  } finally {
    reader.releaseLock();
  }
}

export async function parseTelegramBlob(
  blob: Blob,
  options: Omit<StreamParseOptions, 'totalBytes'>
): Promise<StreamParseResult> {
  if (typeof blob.stream === 'function') {
    return parseTelegramStream(blob.stream(), {
      ...options,
      totalBytes: blob.size,
    });
  }

  // Fallback for environments without Blob.stream()
  const chunkSize = 2 * 1024 * 1024; // 2 MB
  const totalBytes = blob.size;
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (offset >= totalBytes) {
        controller.close();
        return;
      }
      const slice = blob.slice(offset, Math.min(offset + chunkSize, totalBytes));
      offset += slice.size;
      const buf = await slice.arrayBuffer();
      controller.enqueue(new Uint8Array(buf));
    },
  });

  return parseTelegramStream(stream, {
    ...options,
    totalBytes,
  });
}

export function parseTelegramJsonString(
  json: string,
  options: Pick<StreamParseOptions, 'onMeta' | 'onMessage' | 'onProgress'>,
  chunkSize = 64 * 1024
): StreamParseResult {
  const parser = new TelegramStreamParser({
    onMeta: options.onMeta,
    onMessage: options.onMessage,
  });

  for (let i = 0; i < json.length; i += chunkSize) {
    parser.feed(json.slice(i, i + chunkSize));
  }
  const result = parser.finish();
  options.onProgress?.({
    bytesRead: json.length,
    totalBytes: json.length,
    messagesScanned: result.messagesScanned,
    messagesKept: result.messagesKept,
  });
  return result;
}

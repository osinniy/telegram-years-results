import type { ParsedMessage } from '../types/telegram';
import type { MediaSnippet } from '../types/stats';
import { isLikelyBot } from '../utils/format';

export const FLAG_FORWARDED = 1;
export const FLAG_PHOTO = 2;
export const FLAG_VOICE = 4;
export const FLAG_VIDEO_NOTE = 8;
export const FLAG_STICKER = 16;
export const FLAG_GIF = 32;

const MAX_WORDS_PER_AUTHOR = 25_000;
const PRUNE_TARGET_PER_AUTHOR = 10_000;

export interface AuthorRawBucket {
  rawId: string;
  names: Map<string, number>;
  messageCount: number;
  forwardedCount: number;
  wordCount: number;
  charCount: number;
  totalWordTokens: number;
  wordCounts: Map<string, number>;
  textEmojiCounts: Map<string, number>;
  stickerEmojiCounts: Map<string, number>;
  reactionEmojiCounts: Map<string, number>;
  totalCustomReactions: number;
  totalEmojiReactions: number;
}

export interface CompactEvent {
  msgId: number;
  replyToId: number;
  unixSec: number;
  dayOfYear: number; // 1..366
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  authorIdx: number;
  wordCount: number;
  charCount: number;
  durationSec: number;
  flags: number;
  reactionsCount: number;
}

export interface TopReactedCandidate {
  id: number;
  authorIdx: number;
  dateKey: string;
  reactionsCount: number;
  snippet: MediaSnippet;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

const MONTH_OFFSETS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

export function dateToDayOfYear(year: number, month: number, day: number): number {
  let doy = MONTH_OFFSETS[month - 1] + day;
  if (month > 2 && isLeapYear(year)) doy += 1;
  return doy;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function dayOfYearToDateKey(year: number, doy: number): string {
  const d = new Date(Date.UTC(year, 0, doy));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function pruneMap(map: Map<string, number>, targetSize: number): void {
  // First drop count=1 rare typos to free memory rapidly while preserving heavy hitters.
  for (const [k, v] of map) {
    if (v <= 1) map.delete(k);
  }
  if (map.size <= targetSize) return;
  const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, targetSize);
  map.clear();
  for (const [k, v] of sorted) {
    map.set(k, v);
  }
}

/**
 * Memory-bounded accumulator that ingests ParsedMessage objects one by one during streaming
 * so 200+ MB Telegram exports stay compact in Web Worker memory and support instant re-aggregation
 * when merging duplicates, hiding bots, or renaming participants.
 */
export class YearAccumulator {
  readonly year: number;
  readonly rawAuthors: AuthorRawBucket[] = [];
  private readonly authorIndex = new Map<string, number>();

  // Growable plain typed-buffer arrays (chunked or dynamic arrays)
  readonly events: CompactEvent[] = [];
  // For reply lookup across the same year
  readonly msgIdToAuthorIdx = new Map<number, number>();
  // One best candidate per raw author (first encountered on ties), bounded by the
  // author count. Retention is setting-agnostic because the accumulator is
  // cached in the worker and reused across hidden/merge settings changes:
  // a single prolific author must not starve visible authors' best messages.
  readonly topReacted: TopReactedCandidate[] = [];
  private readonly topReactedIdxByAuthor = new Map<number, number>();

  constructor(year: number) {
    this.year = year;
  }

  private getOrCreateAuthorIdx(rawId: string): number {
    const existing = this.authorIndex.get(rawId);
    if (existing !== undefined) return existing;
    const idx = this.rawAuthors.length;
    this.authorIndex.set(rawId, idx);
    this.rawAuthors.push({
      rawId,
      names: new Map(),
      messageCount: 0,
      forwardedCount: 0,
      wordCount: 0,
      charCount: 0,
      totalWordTokens: 0,
      wordCounts: new Map(),
      textEmojiCounts: new Map(),
      stickerEmojiCounts: new Map(),
      reactionEmojiCounts: new Map(),
      totalCustomReactions: 0,
      totalEmojiReactions: 0,
    });
    return idx;
  }

  add(msg: ParsedMessage): void {
    if (msg.year !== this.year) return;

    const authorIdx = this.getOrCreateAuthorIdx(msg.fromId);
    const bucket = this.rawAuthors[authorIdx];

    bucket.messageCount++;
    bucket.names.set(msg.fromName, (bucket.names.get(msg.fromName) ?? 0) + 1);

    let flags = 0;
    if (msg.isForwarded) {
      flags |= FLAG_FORWARDED;
      bucket.forwardedCount++;
    } else {
      bucket.wordCount += msg.wordCount;
      bucket.charCount += msg.charCount;
      for (const token of msg.wordTokens) {
        bucket.totalWordTokens++;
        bucket.wordCounts.set(token, (bucket.wordCounts.get(token) ?? 0) + 1);
      }
      if (bucket.wordCounts.size > MAX_WORDS_PER_AUTHOR) {
        pruneMap(bucket.wordCounts, PRUNE_TARGET_PER_AUTHOR);
      }
      for (const emoji of msg.emojis) {
        bucket.textEmojiCounts.set(emoji, (bucket.textEmojiCounts.get(emoji) ?? 0) + 1);
      }
    }

    if (msg.hasPhoto) flags |= FLAG_PHOTO;
    if (msg.mediaType === 'voice_message') flags |= FLAG_VOICE;
    else if (msg.mediaType === 'video_message') flags |= FLAG_VIDEO_NOTE;
    else if (msg.mediaType === 'sticker') {
      flags |= FLAG_STICKER;
      if (msg.stickerEmoji) {
        bucket.stickerEmojiCounts.set(
          msg.stickerEmoji,
          (bucket.stickerEmojiCounts.get(msg.stickerEmoji) ?? 0) + 1
        );
      }
    } else if (msg.mediaType === 'animation') {
      flags |= FLAG_GIF;
    }

    let reactionsCount = 0;
    for (const r of msg.reactions) {
      reactionsCount += r.count;
      if (r.isCustom) {
        bucket.totalCustomReactions += r.count;
      } else {
        bucket.totalEmojiReactions += r.count;
        bucket.reactionEmojiCounts.set(
          r.emoji,
          (bucket.reactionEmojiCounts.get(r.emoji) ?? 0) + r.count
        );
      }
    }

    if (msg.id > 0) {
      this.msgIdToAuthorIdx.set(msg.id, authorIdx);
    }

    if (reactionsCount > 0) {
      const existingIdx = this.topReactedIdxByAuthor.get(authorIdx);
      // Keep the author's earlier best on ties; only a strictly higher
      // count replaces it (with that message's own snippet/dateKey).
      if (existingIdx === undefined || reactionsCount > this.topReacted[existingIdx].reactionsCount) {
        const snippet: TopReactedCandidate['snippet'] = msg.plainText
          ? { kind: 'text', text: msg.plainText.slice(0, 120) }
          : msg.mediaType === 'voice_message'
            ? { kind: 'voiceMessage' }
            : msg.mediaType === 'video_message'
              ? { kind: 'videoNote' }
              : msg.mediaType === 'sticker'
                ? { kind: 'sticker', emoji: msg.stickerEmoji ?? '' }
                : msg.hasPhoto
                  ? { kind: 'photo' }
                  : { kind: 'message' };
        const candidate: TopReactedCandidate = {
          id: msg.id,
          authorIdx,
          dateKey: msg.dateKey,
          reactionsCount,
          snippet,
        };
        if (existingIdx === undefined) {
          this.topReactedIdxByAuthor.set(authorIdx, this.topReacted.length);
          this.topReacted.push(candidate);
        } else {
          this.topReacted[existingIdx] = candidate;
        }
      }
    }

    this.events.push({
      msgId: msg.id,
      replyToId: msg.replyToId,
      unixSec: msg.unixSec,
      dayOfYear: dateToDayOfYear(msg.year, msg.month, msg.day),
      month: msg.month,
      day: msg.day,
      hour: msg.hour,
      authorIdx,
      wordCount: msg.wordCount,
      charCount: msg.charCount,
      durationSec: msg.durationSeconds,
      flags,
      reactionsCount,
    });
  }

  getParticipantMetas() {
    return this.rawAuthors
      .map((a) => {
        const sortedNames = Array.from(a.names.entries()).sort((x, y) => y[1] - x[1]);
        const names = sortedNames.map(([n]) => n);
        const primaryName = names[0] ?? a.rawId;
        return {
          fromId: a.rawId,
          names,
          primaryName,
          messageCount: a.messageCount,
          isLikelyBot: isLikelyBot(a.rawId, names),
        };
      })
      .sort((a, b) => b.messageCount - a.messageCount);
  }
}

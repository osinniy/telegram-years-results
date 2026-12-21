export interface TelegramTextEntity {
  type?: string;
  text?: string;
  href?: string;
  [key: string]: unknown;
}

export type TelegramText = string | Array<string | TelegramTextEntity>;

export interface TelegramReactionRecent {
  date?: string;
  from?: string;
  from_id?: string;
}

export interface TelegramReaction {
  type?: string;
  count?: number;
  emoji?: string;
  document_id?: string;
  recent?: TelegramReactionRecent[];
}

export interface RawTelegramMessage {
  id?: number | string;
  type?: string;
  date?: string;
  date_unixtime?: string | number;
  from?: string;
  from_id?: string;
  text?: TelegramText;
  media_type?: string;
  sticker_emoji?: string;
  duration_seconds?: number | string;
  reply_to_message_id?: number | string;
  reactions?: TelegramReaction[];
  forwarded_from?: string | null;
  photo?: string | null;
  [key: string]: unknown;
}

export interface RawTelegramExport {
  name?: string;
  type?: string;
  id?: number;
  messages?: RawTelegramMessage[];
}

export type NormalizedMediaType =
  | 'voice_message'
  | 'video_message'
  | 'sticker'
  | 'animation'
  | 'video_file'
  | 'audio_file'
  | 'other'
  | null;

export interface ParsedReaction {
  emoji: string;
  count: number;
  isCustom: boolean;
}

export interface ParsedMessage {
  id: number;
  fromId: string;
  fromName: string;
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  dateKey: string; // YYYY-MM-DD
  unixSec: number;
  isForwarded: boolean;
  replyToId: number; // -1 if none
  mediaType: NormalizedMediaType;
  hasPhoto: boolean;
  stickerEmoji: string | null;
  durationSeconds: number;
  reactions: ParsedReaction[];
  plainText: string;
  charCount: number; // non-forwarded only if used for word/book stats, raw length stored here
  wordCount: number; // non-forwarded word count (all words >= 1 letter/digit)
  wordTokens: string[]; // cleaned non-forwarded tokens for signature word detection
  emojis: string[]; // emojis extracted from non-forwarded text
}

export interface ParticipantMeta {
  fromId: string;
  names: string[];
  primaryName: string;
  messageCount: number;
  isLikelyBot: boolean;
}

export interface ParseProgress {
  bytesRead: number;
  totalBytes: number;
  messagesScanned: number;
  messagesKept: number;
  phase: 'parsing' | 'computing' | 'done';
}

export interface ChatMetadata {
  name: string;
  type: string;
  totalRawObjects: number;
  totalServiceSkipped: number;
  totalMessagesAllYears: number;
  availableYears: Array<{ year: number; count: number }>;
  selectedYear: number;
  participants: ParticipantMeta[];
}

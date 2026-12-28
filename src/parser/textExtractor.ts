import { STOPWORDS } from '../stats/stopwords';
import type { TelegramText } from '../types/telegram';

const SKIP_TOKEN_ENTITY_TYPES = new Set([
  'link',
  'text_link',
  'email',
  'phone',
  'mention',
  'mention_name',
  'bot_command',
  'cashtag',
  'pre',
  'code',
]);

const URL_REGEX = /https?:\/\/\S+|www\.\S+/gi;
const MENTION_OR_CMD_REGEX = /(?:^|\s)[@/][a-zA-Zа-яА-ЯёЁіїєґІЇЄҐ0-9_]+/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Handles flag pairs, variation selectors, skin tones, and ZWJ sequences.
const EMOJI_REGEX =
  /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;

// Matches Unicode words (Cyrillic + Latin), preserving internal hyphens/apostrophes.
const WORD_REGEX = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu;
const HAS_LETTER_REGEX = /\p{L}/u;
const PURE_LAUGH_REGEX = /^(?:а?ха+х*[ах]*|х[аи]+х[аи]*|лол+|lol+|lmao+|kek+|хе+х+)$/iu;

export interface ExtractedText {
  plainText: string;
  charCount: number;
  wordCount: number;
  wordTokens: string[];
  emojis: string[];
}

export function extractEmojis(input: string): string[] {
  if (!input) return [];
  const matches = input.match(EMOJI_REGEX);
  if (!matches) return [];
  return matches.filter((m) => m !== '©' && m !== '®' && m !== '™');
}

export function normalizeEmoji(emoji: string): string {
  return emoji.trim();
}

export function tokenizeWordsForSignature(text: string): string[] {
  if (!text) return [];
  const cleaned = text
    .replace(URL_REGEX, ' ')
    .replace(EMAIL_REGEX, ' ')
    .replace(MENTION_OR_CMD_REGEX, ' ');

  const matches = cleaned.match(WORD_REGEX);
  if (!matches) return [];

  const tokens: string[] = [];
  for (const raw of matches) {
    const word = raw.toLowerCase().replace(/^[-'’]+|[-'’]+$/g, '');
    if (word.length < 3 || word.length > 32) continue;
    if (!HAS_LETTER_REGEX.test(word)) continue;
    // Skip words with excessive repeated chars like "ааааа" or "оооооо"
    if (/^(.)\1{2,}$/u.test(word)) continue;
    if (PURE_LAUGH_REGEX.test(word)) continue;
    if (STOPWORDS.has(word)) continue;
    // Skip bare numbers mixed with short unit like "12px" or "2026г"
    if (/^\d/.test(word)) continue;
    tokens.push(word);
  }
  return tokens;
}

export function countAllWords(text: string): number {
  if (!text) return 0;
  const cleaned = text
    .replace(URL_REGEX, ' ')
    .replace(EMAIL_REGEX, ' ');
  const matches = cleaned.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

export function extractTelegramText(
  rawText: TelegramText | undefined | null,
  isForwarded: boolean
): ExtractedText {
  if (rawText == null) {
    return { plainText: '', charCount: 0, wordCount: 0, wordTokens: [], emojis: [] };
  }

  let plainParts: string[] = [];
  let tokenParts: string[] = [];

  if (typeof rawText === 'string') {
    plainParts = [rawText];
    tokenParts = [rawText];
  } else if (Array.isArray(rawText)) {
    for (const part of rawText) {
      if (typeof part === 'string') {
        plainParts.push(part);
        tokenParts.push(part);
      } else if (part && typeof part === 'object' && typeof part.text === 'string') {
        const entityType = typeof part.type === 'string' ? part.type : '';
        if (entityType !== 'link' && entityType !== 'text_link') {
          plainParts.push(part.text);
        }
        if (!SKIP_TOKEN_ENTITY_TYPES.has(entityType)) {
          tokenParts.push(part.text);
        }
      }
    }
  }

  const plainText = plainParts.join('').trim();
  if (isForwarded) {
    // Forwarded messages are explicitly excluded from word statistics.
    return {
      plainText,
      charCount: 0,
      wordCount: 0,
      wordTokens: [],
      emojis: [],
    };
  }

  const tokenText = tokenParts.join(' ');
  const textWithoutUrls = plainText.replace(URL_REGEX, '').trim();

  return {
    plainText,
    charCount: Array.from(textWithoutUrls).length,
    wordCount: countAllWords(tokenText),
    wordTokens: tokenizeWordsForSignature(tokenText),
    emojis: extractEmojis(plainText),
  };
}

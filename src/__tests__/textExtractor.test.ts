import { describe, expect, it } from 'vitest';
import { extractEmojis, extractTelegramText, tokenizeWordsForSignature } from '../parser/textExtractor';

describe('extractTelegramText', () => {
  it('extracts plain string text, counts words and emojis', () => {
    const res = extractTelegramText('Ура, новая типографика и латте! 🔥😂', false);
    expect(res.plainText).toBe('Ура, новая типографика и латте! 🔥😂');
    expect(res.wordCount).toBe(5);
    expect(res.wordTokens).toEqual(['ура', 'новая', 'типографика', 'латте']);
    expect(res.emojis).toEqual(['🔥', '😂']);
  });

  it('handles Telegram array text with mixed strings and entity objects', () => {
    const res = extractTelegramText(
      [
        'Смотри ',
        { type: 'bold', text: 'важный макет' },
        ' тут: ',
        { type: 'link', text: 'https://example.com/design' },
        ' ',
        { type: 'mention', text: '@anna_design' },
        ' ',
        { type: 'code', text: 'const x = 1;' },
      ],
      false
    );
    expect(res.plainText).toContain('важный макет');
    expect(res.wordTokens).toContain('смотри');
    expect(res.wordTokens).toContain('важный');
    expect(res.wordTokens).toContain('макет');
    expect(res.wordTokens).not.toContain('https');
    expect(res.wordTokens).not.toContain('example');
    expect(res.wordTokens).not.toContain('anna_design');
    expect(res.wordTokens).not.toContain('const');
  });

  it('excludes forwarded messages from word statistics', () => {
    const res = extractTelegramText('Срочный эксклюзив про инвестиции и криптовалюту 🚀', true);
    expect(res.wordCount).toBe(0);
    expect(res.charCount).toBe(0);
    expect(res.wordTokens).toEqual([]);
    expect(res.emojis).toEqual([]);
  });

  it('handles null/undefined text safely', () => {
    expect(extractTelegramText(undefined, false)).toEqual({
      plainText: '',
      charCount: 0,
      wordCount: 0,
      wordTokens: [],
      emojis: [],
    });
  });
});

describe('tokenizeWordsForSignature', () => {
  it('filters stopwords, URLs, mentions, commands, pure digits, and laughs', () => {
    const tokens = tokenizeWordsForSignature(
      'это просто ахахаха /start @bot https://t.me/test 12345 шаурма в докер'
    );
    expect(tokens).toEqual(['шаурма', 'докер']);
  });
});

describe('extractEmojis', () => {
  it('preserves flags and variation selectors', () => {
    expect(extractEmojis('Привет ❤️🔥 🇷🇺')).toEqual(['❤️', '🔥', '🇷🇺']);
  });
});

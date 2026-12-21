import { describe, expect, it } from 'vitest';
import { computeSignatureWords } from '../stats/signatureWords';

describe('computeSignatureWords', () => {
  it('identifies distinctive words per participant via smoothed log-odds', () => {
    const aliceWords = new Map<string, number>([
      ['фигма', 18],
      ['макеты', 14],
      ['кофе', 20],
      ['давайте', 10],
    ]);
    const bobWords = new Map<string, number>([
      ['докер', 19],
      ['хотфикс', 15],
      ['кофе', 18],
      ['давайте', 9],
    ]);

    const res = computeSignatureWords([
      { id: 'u1', name: 'Аня', color: '#f00', totalTokens: 120, counts: aliceWords },
      { id: 'u2', name: 'Дима', color: '#0f0', totalTokens: 120, counts: bobWords },
    ]);

    expect(res).toHaveLength(2);
    const alice = res.find((r) => r.id === 'u1')!;
    const bob = res.find((r) => r.id === 'u2')!;

    expect(alice.words.map((w) => w.word)).toEqual(expect.arrayContaining(['фигма', 'макеты']));
    expect(alice.words.map((w) => w.word)).not.toContain('кофе');

    expect(bob.words.map((w) => w.word)).toEqual(expect.arrayContaining(['докер', 'хотфикс']));
    expect(bob.words.map((w) => w.word)).not.toContain('кофе');
  });

  it('returns empty array when participants have no distinctive words', () => {
    const same = new Map<string, number>([
      ['пицца', 5],
      ['кино', 5],
    ]);
    const res = computeSignatureWords([
      { id: 'u1', name: 'A', color: '#f00', totalTokens: 50, counts: same },
      { id: 'u2', name: 'B', color: '#0f0', totalTokens: 50, counts: same },
    ]);
    expect(res).toEqual([]);
  });
});

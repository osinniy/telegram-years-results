import type { ParticipantSignatureWords, SignatureWordItem } from '../types/stats';

export interface AuthorTokenData {
  id: string;
  name: string;
  color: string;
  totalTokens: number;
  counts: Map<string, number>;
}

/**
 * Computes distinctive signature words per participant using Monroe et al. (2008)
 * smoothed log-odds ratio with an informative Dirichlet prior.
 */
export function computeSignatureWords(
  authors: AuthorTokenData[],
  maxPerAuthor = 5,
  maxParticipants = 8
): ParticipantSignatureWords[] {
  const activeAuthors = authors.filter((a) => a.totalTokens > 0 && a.counts.size > 0);
  if (activeAuthors.length < 2) {
    // For a single-participant chat (e.g. Saved Messages), surface most frequent meaningful words.
    if (activeAuthors.length === 1) {
      const solo = activeAuthors[0];
      const top = Array.from(solo.counts.entries())
        .filter(([, c]) => c >= 3)
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxPerAuthor)
        .map(([word, count]) => ({
          word,
          count,
          score: count,
          ratePerThousand: (count / Math.max(1, solo.totalTokens)) * 1000,
          othersRatePerThousand: 0,
        }));
      return top.length >= 2
        ? [{ id: solo.id, name: solo.name, color: solo.color, words: top }]
        : [];
    }
    return [];
  }

  // Global token frequencies across all non-hidden participants
  const globalCounts = new Map<string, number>();
  let globalTotal = 0;
  for (const author of activeAuthors) {
    globalTotal += author.totalTokens;
    for (const [word, count] of author.counts) {
      globalCounts.set(word, (globalCounts.get(word) ?? 0) + count);
    }
  }

  const vocabSize = globalCounts.size;
  if (vocabSize === 0 || globalTotal < 20) return [];

  const priorTotal = 25;
  const minCount = globalTotal < 300 ? 2 : 3;
  const results: ParticipantSignatureWords[] = [];

  for (const author of activeAuthors) {
    const nI = author.totalTokens;
    const nOther = globalTotal - nI;
    if (nI < 8 || nOther < 8) continue;

    const scored: SignatureWordItem[] = [];
    for (const [word, yI] of author.counts) {
      if (yI < minCount) continue;
      const yGlobal = globalCounts.get(word) ?? yI;
      const yOther = yGlobal - yI;

      const rate = (yI / nI) * 1000;
      const othersRate = (yOther / nOther) * 1000;
      if (rate <= othersRate * 1.35) continue;

      const alphaW = ((yGlobal + 0.5) / (globalTotal + 0.5 * vocabSize)) * priorTotal;

      const p1 = (yI + alphaW) / Math.max(1e-6, nI + priorTotal - yI - alphaW);
      const p2 = (yOther + alphaW) / Math.max(1e-6, nOther + priorTotal - yOther - alphaW);
      if (p1 <= 0 || p2 <= 0) continue;

      const delta = Math.log(p1) - Math.log(p2);
      const variance = 1 / (yI + alphaW) + 1 / (yOther + alphaW);
      const z = delta / Math.sqrt(variance);

      if (z >= 0.7) {
        scored.push({
          word,
          count: yI,
          score: Math.round(z * 100) / 100,
          ratePerThousand: Math.round(rate * 10) / 10,
          othersRatePerThousand: Math.round(othersRate * 10) / 10,
        });
      }
    }

    scored.sort((a, b) => b.score - a.score || b.count - a.count);
    const words = scored.slice(0, maxPerAuthor);
    if (words.length >= 2) {
      results.push({
        id: author.id,
        name: author.name,
        color: author.color,
        words,
      });
    }
  }

  // Sort participants by message/token presence descending
  const tokenMap = new Map(activeAuthors.map((a) => [a.id, a.totalTokens]));
  results.sort((a, b) => (tokenMap.get(b.id) ?? 0) - (tokenMap.get(a.id) ?? 0));
  return results.slice(0, maxParticipants);
}

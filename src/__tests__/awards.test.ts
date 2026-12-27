import { describe, expect, it } from 'vitest';
import { computeAwards } from '../stats/awards';
import type { ParticipantSummary } from '../types/stats';

function makeP(overrides: Partial<ParticipantSummary> & { id: string; displayName: string }): ParticipantSummary {
  return {
    rawIds: [overrides.id],
    originalName: overrides.displayName,
    messageCount: 100,
    share: 0.5,
    wordCount: 500,
    charCount: 3000,
    avgWordsPerMsg: 5,
    nightCount: 0,
    morningCount: 0,
    stickerCount: 0,
    photoCount: 0,
    voiceCount: 0,
    voiceSeconds: 0,
    videoNoteCount: 0,
    videoNoteSeconds: 0,
    reactionsReceived: 0,
    repliesSent: 0,
    repliesReceived: 0,
    revivals: 0,
    ignoredCount: 0,
    eligibleForIgnored: 20,
    ignoredRate: 0,
    activeDays: 10,
    color: '#FF4D6D',
    ...overrides,
  };
}

describe('computeAwards', () => {
  it('assigns only qualifying awards backed by real metrics', () => {
    const p1 = makeP({ id: 'u1', displayName: 'Аня', messageCount: 200, share: 0.67, avgWordsPerMsg: 12, wordCount: 2400 });
    const p2 = makeP({ id: 'u2', displayName: 'Дима', messageCount: 100, share: 0.33, avgWordsPerMsg: 3, wordCount: 300, videoNoteCount: 5, videoNoteSeconds: 150 });

    const awards = computeAwards({
      participants: [p1, p2],
      hours: null,
      media: null,
      voice: null,
      reviverIgnored: null,
      forwardedByAuthor: new Map(),
    });

    expect(awards.length).toBeGreaterThanOrEqual(2);
    expect(awards.some((a) => a.id === 'monopolist' && a.participantId === 'u1')).toBe(true);
    expect(awards.some((a) => a.id === 'circle_director' && a.participantId === 'u2')).toBe(true);
    // Must not invent voice_lord or sticker_king without data
    expect(awards.some((a) => a.id === 'voice_lord')).toBe(false);
    expect(awards.some((a) => a.id === 'sticker_king')).toBe(false);
    const mono = awards.find((a) => a.id === 'monopolist');
    expect(mono?.params).toMatchObject({ count: 200, sharePct: 67 });
  });

  it('returns empty awards when chat has no qualifying thresholds', () => {
    const p = makeP({ id: 'u1', displayName: 'Соло', messageCount: 3, share: 1, wordCount: 10 });
    const awards = computeAwards({
      participants: [p],
      hours: null,
      media: null,
      voice: null,
      reviverIgnored: null,
      forwardedByAuthor: new Map(),
    });
    expect(awards).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { computeAwards } from '../stats/awards';
import { getEliteParticipantIds } from '../stats/eliteParticipants';
import type { ParticipantSummary, ReviverIgnoredStats, VoiceStats } from '../types/stats';

function makeP(overrides: Partial<ParticipantSummary> & { id: string; displayName?: string }): ParticipantSummary {
  return {
    rawIds: [overrides.id],
    originalName: overrides.displayName ?? overrides.id,
    displayName: overrides.displayName ?? overrides.id,
    messageCount: 100,
    share: 0.01,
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
    color: '#fff',
    ...overrides,
  };
}

function descending(n: number): ParticipantSummary[] {
  return Array.from({ length: n }, (_, i) => makeP({ id: `u${i}`, messageCount: 10000 - i * 100 }));
}

describe('getEliteParticipantIds pool sizing', () => {
  it('sizes: max(5% rounded up, 3) capped at N', () => {
    const cases: Array<[number, number]> = [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [6, 3],
      [20, 3],
      [60, 3],
      [61, 4],
      [100, 5],
    ];
    for (const [n, expected] of cases) {
      expect(getEliteParticipantIds(descending(n)).size).toBe(expected);
    }
    expect([...getEliteParticipantIds(descending(100))].sort()).toEqual(['u0', 'u1', 'u2', 'u3', 'u4']);
  });

  it('hard-caps ties at the cutoff instead of expanding the pool', () => {
    // 96 participants tied at 12 messages: pool must stay at 5, not explode.
    const tied = [
      makeP({ id: 'u0', messageCount: 1000 }),
      makeP({ id: 'u1', messageCount: 900 }),
      makeP({ id: 'u2', messageCount: 800 }),
      makeP({ id: 'u3', messageCount: 700 }),
      ...Array.from({ length: 96 }, (_, i) => makeP({ id: `t${i}`, messageCount: 12 })),
    ];
    const elite = getEliteParticipantIds(tied);
    expect(elite.size).toBe(5);
    expect(elite.has('t0')).toBe(true);
    expect(elite.has('t1')).toBe(false);
  });

  it('does not blow up when almost everyone has exactly 1 message', () => {
    const mostlyOne = [
      makeP({ id: 'a', messageCount: 50 }),
      makeP({ id: 'b', messageCount: 40 }),
      makeP({ id: 'c', messageCount: 30 }),
      ...Array.from({ length: 97 }, (_, i) => makeP({ id: `o${i}`, messageCount: 1 })),
    ];
    expect(getEliteParticipantIds(mostlyOne).size).toBe(5);
  });

  it('handles unsorted input', () => {
    const reversed = [...descending(100)].reverse();
    expect([...getEliteParticipantIds(reversed)].sort()).toEqual(['u0', 'u1', 'u2', 'u3', 'u4']);
  });
});

describe('computeAwards in a huge chat', () => {
  it('10-message lurker sweeping every metric wins nothing; elite runner-ups win', () => {
    const elite = [
      makeP({ id: 'e0', displayName: 'E0', messageCount: 500 }),
      makeP({ id: 'e1', displayName: 'E1', messageCount: 400, stickerCount: 20 }),
      makeP({ id: 'e2', displayName: 'E2', messageCount: 300, videoNoteCount: 7, videoNoteSeconds: 70 }),
      makeP({ id: 'e3', displayName: 'E3', messageCount: 200, reactionsReceived: 40, avgWordsPerMsg: 12, wordCount: 2400 }),
      makeP({ id: 'e4', displayName: 'E4', messageCount: 100, avgWordsPerMsg: 3, wordCount: 300 }),
    ];
    const lurker = makeP({
      id: 'lurker', displayName: 'Lurker', messageCount: 10, stickerCount: 99,
      videoNoteCount: 9, videoNoteSeconds: 90, reactionsReceived: 99, nightCount: 10,
    });
    const rest = Array.from({ length: 94 }, (_, i) =>
      makeP({ id: `r${i}`, displayName: `R${i}`, messageCount: 90 - i }),
    );
    const participants = [...elite, lurker, ...rest];
    expect(participants.length).toBe(100);

    const voice: VoiceStats = {
      totalVoiceCount: 2,
      totalVoiceSeconds: 1119,
      totalVideoNoteCount: 0,
      totalVideoNoteSeconds: 0,
      totalSeconds: 1119,
      participants: [
        { id: 'lurker', name: 'Lurker', color: '#fff', voiceCount: 1, voiceSeconds: 999, videoNoteCount: 0, videoNoteSeconds: 0, totalCount: 1, totalSeconds: 999 },
        { id: 'e1', name: 'E1', color: '#fff', voiceCount: 1, voiceSeconds: 120, videoNoteCount: 0, videoNoteSeconds: 0, totalCount: 1, totalSeconds: 120 },
      ],
      longestClip: null,
    };

    const awards = computeAwards({
      participants,
      hours: {
        countsByHour: Array(24).fill(0), peakHour: 12, quietestHour: 4,
        nightShare: 0.1, morningShare: 0.1, dayShare: 0.4, eveningShare: 0.4,
        nightOwl: { id: 'lurker', name: 'Lurker', nightCount: 10, nightShare: 1, color: '#fff' },
        earlyBird: null,
      },
      voice,
      reviverIgnored: null,
      forwardedByAuthor: new Map([['lurker', 99], ['e4', 6]]),
    });

    expect(awards.some((a) => a.participantId === 'lurker')).toBe(false);
    expect(awards.find((a) => a.id === 'voice_lord')?.participantId).toBe('e1');
    expect(awards.find((a) => a.id === 'sticker_king')?.participantId).toBe('e1');
    expect(awards.find((a) => a.id === 'circle_director')?.participantId).toBe('e2');
    expect(awards.find((a) => a.id === 'reaction_magnet')?.participantId).toBe('e3');
    expect(awards.find((a) => a.id === 'forwarder')?.participantId).toBe('e4');
    expect(awards.some((a) => a.id === 'night_owl')).toBe(false);
    expect(awards.every((a) => ['e0', 'e1', 'e2', 'e3', 'e4'].includes(a.participantId))).toBe(true);
    // Reaction magnet params still carry rounded avg-per-message.
    expect(awards.find((a) => a.id === 'reaction_magnet')?.params).toMatchObject({ count: 40, avgPerMsg: 0.2 });
  });

  it('reviver award reaches the elite reviver at position 5 of the list', () => {
    const participants = [
      makeP({ id: 'a', displayName: 'A', messageCount: 500 }),
      makeP({ id: 'b', displayName: 'B', messageCount: 400 }),
      makeP({ id: 'c', displayName: 'C', messageCount: 300, revivals: 3 }),
      makeP({ id: 'x1', displayName: 'X1', messageCount: 50 }),
      makeP({ id: 'x2', displayName: 'X2', messageCount: 40 }),
      makeP({ id: 'x3', displayName: 'X3', messageCount: 30 }),
      makeP({ id: 'x4', displayName: 'X4', messageCount: 20 }),
    ];
    const reviverIgnored: ReviverIgnoredStats = {
      silenceThresholdHours: 6,
      totalSilences: 30,
      revivers: [
        { id: 'x1', name: 'X1', color: '#fff', revivals: 10, longestGapHours: 20 },
        { id: 'x2', name: 'X2', color: '#fff', revivals: 9, longestGapHours: 20 },
        { id: 'x3', name: 'X3', color: '#fff', revivals: 8, longestGapHours: 20 },
        { id: 'x4', name: 'X4', color: '#fff', revivals: 7, longestGapHours: 20 },
        { id: 'c', name: 'C', color: '#fff', revivals: 3, longestGapHours: 12 },
      ],
      ignored: [],
    };
    const awards = computeAwards({
      participants,
      hours: null,
      voice: null,
      reviverIgnored,
      forwardedByAuthor: new Map(),
    });
    expect(awards.find((a) => a.id === 'reviver')?.participantId).toBe('c');
  });
});

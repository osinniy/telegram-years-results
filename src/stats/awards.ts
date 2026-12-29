import type {
  Award,
  AwardId,
  AwardParams,
  HoursStats,
  ParticipantSummary,
  ReviverIgnoredStats,
  VoiceStats,
} from '../types/stats';
import { getEliteParticipantIds } from './eliteParticipants';

interface AwardCandidate {
  id: AwardId;
  params: AwardParams;
  emoji: string;
  participantId: string;
  participantName: string;
  color: string;
  accent: string;
  priority: number;
}

export function computeAwards(params: {
  participants: ParticipantSummary[];
  hours: HoursStats | null;
  voice: VoiceStats | null;
  reviverIgnored: ReviverIgnoredStats | null;
  forwardedByAuthor: Map<string, number>;
}): Award[] {
  const { participants, hours, voice, reviverIgnored, forwardedByAuthor } = params;
  if (participants.length === 0) return [];

  const byId = new Map(participants.map((p) => [p.id, p]));
  // Only elite participants (see eliteParticipants) can be nominated —
  // no awards for 10-message lurkers in a huge chat. Sticker/reaction
  // leaders are re-derived from participants so an elite runner-up wins
  // when the overall leader is out.
  const eliteIds = getEliteParticipantIds(participants);
  const isElite = (id: string) => eliteIds.has(id);
  const candidates: AwardCandidate[] = [];

  // 1. Monopolist (top message count; max by count, not trusted sort order)
  if (participants.length >= 2) {
    const top = participants.reduce((best, p) => (p.messageCount > best.messageCount ? p : best));
    if (top.messageCount >= 20) {
      candidates.push({
        id: 'monopolist',
        params: { count: top.messageCount, sharePct: Math.round(top.share * 100) },
        emoji: '👑',
        participantId: top.id,
        participantName: top.displayName,
        color: top.color,
        accent: '#FFD166',
        priority: 100,
      });
    }
  }

  // 2. Voice podcaster
  const voiceTop = voice?.participants.find((p) => isElite(p.id) && p.totalSeconds >= 60);
  if (voiceTop) {
    const top = voiceTop;
    candidates.push({
      id: 'voice_lord',
      params: { totalSeconds: top.totalSeconds },
      emoji: '🎙️',
      participantId: top.id,
      participantName: top.name,
      color: top.color,
      accent: '#00E5A3',
      priority: 95,
    });
  }

  // 3. Circle director (video notes leader)
  const circleLeaders = [...participants]
    .filter((p) => isElite(p.id) && p.videoNoteCount >= 3)
    .sort((a, b) => b.videoNoteCount - a.videoNoteCount || b.videoNoteSeconds - a.videoNoteSeconds);
  if (circleLeaders.length > 0) {
    const top = circleLeaders[0];
    candidates.push({
      id: 'circle_director',
      params: { count: top.videoNoteCount, totalSeconds: top.videoNoteSeconds },
      emoji: '🎬',
      participantId: top.id,
      participantName: top.displayName,
      color: top.color,
      accent: '#00BBF9',
      priority: 82,
    });
  }

  // 4. Night owl
  if (hours?.nightOwl && isElite(hours.nightOwl.id)) {
    const owl = hours.nightOwl;
    candidates.push({
      id: 'night_owl',
      params: { count: owl.nightCount, sharePct: Math.round(owl.nightShare * 100) },
      emoji: '🦉',
      participantId: owl.id,
      participantName: owl.name,
      color: owl.color,
      accent: '#A78BFA',
      priority: 92,
    });
  }

  // 5. Early bird
  if (hours?.earlyBird && isElite(hours.earlyBird.id)) {
    const bird = hours.earlyBird;
    candidates.push({
      id: 'early_bird',
      params: { count: bird.morningCount, sharePct: Math.round(bird.morningShare * 100) },
      emoji: '🌅',
      participantId: bird.id,
      participantName: bird.name,
      color: bird.color,
      accent: '#FFB703',
      priority: 90,
    });
  }

  // 6. Sticker king
  const stickerLeader = participants
    .filter((p) => isElite(p.id) && p.stickerCount >= 5)
    .sort((a, b) => b.stickerCount - a.stickerCount)[0];
  if (stickerLeader) {
    candidates.push({
      id: 'sticker_king',
      params: { count: stickerLeader.stickerCount },
      emoji: '🎭',
      participantId: stickerLeader.id,
      participantName: stickerLeader.displayName,
      color: stickerLeader.color,
      accent: '#FF4D6D',
      priority: 85,
    });
  }

  // 7. Chat reviver
  const reviver = reviverIgnored?.revivers.find((r) => isElite(r.id) && r.revivals >= 3);
  if (reviverIgnored && reviver) {
    const rev = reviver;
    candidates.push({
      id: 'reviver',
      params: { count: rev.revivals, threshold: reviverIgnored.silenceThresholdHours },
      emoji: '⚡',
      participantId: rev.id,
      participantName: rev.name,
      color: rev.color,
      accent: '#C0FF38',
      priority: 88,
    });
  }

  // 8. Most ignored
  const ignoredTop = reviverIgnored?.ignored.find((r) => isElite(r.id) && r.ignoredCount >= 3);
  if (reviverIgnored && ignoredTop) {
    const ig = ignoredTop;
    candidates.push({
      id: 'ignored',
      params: { ignoredPct: Math.round(ig.ignoredRate * 100), ignored: ig.ignoredCount, eligible: ig.eligibleCount },
      emoji: '🫥',
      participantId: ig.id,
      participantName: ig.name,
      color: ig.color,
      accent: '#94A3B8',
      priority: 80,
    });
  }

  // 9. Essayist (longest avg words per message)
  const wordParticipants = participants.filter(
    (p) => isElite(p.id) && p.messageCount >= 20 && p.wordCount >= 40,
  );
  if (wordParticipants.length >= 2) {
    const byAvgDesc = [...wordParticipants].sort((a, b) => b.avgWordsPerMsg - a.avgWordsPerMsg);
    const essayist = byAvgDesc[0];
    if (essayist.avgWordsPerMsg >= 8) {
      candidates.push({
        id: 'essayist',
        params: { avgWords: essayist.avgWordsPerMsg },
        emoji: '📜',
        participantId: essayist.id,
        participantName: essayist.displayName,
        color: essayist.color,
        accent: '#38BDF8',
        priority: 78,
      });
    }

    const laconic = byAvgDesc[byAvgDesc.length - 1];
    if (laconic.id !== essayist.id && laconic.avgWordsPerMsg < essayist.avgWordsPerMsg * 0.75) {
      candidates.push({
        id: 'laconic',
        params: { avgWords: laconic.avgWordsPerMsg },
        emoji: '🎯',
        participantId: laconic.id,
        participantName: laconic.displayName,
        color: laconic.color,
        accent: '#F472B6',
        priority: 74,
      });
    }
  }

  // 10. Forwarder
  let bestFwdId: string | null = null;
  let bestFwdCount = 0;
  for (const [id, count] of forwardedByAuthor) {
    if (!isElite(id)) continue;
    if (count > bestFwdCount) {
      bestFwdCount = count;
      bestFwdId = id;
    }
  }
  if (bestFwdId && bestFwdCount >= 5) {
    const p = byId.get(bestFwdId);
    if (p) {
      candidates.push({
        id: 'forwarder',
        params: { count: bestFwdCount },
        emoji: '📨',
        participantId: p.id,
        participantName: p.displayName,
        color: p.color,
        accent: '#FB923C',
        priority: 70,
      });
    }
  }

  // 11. Reaction magnet
  const reactionLeader = participants
    .filter((p) => isElite(p.id) && p.messageCount >= 10 && p.reactionsReceived >= 10)
    .sort(
      (a, b) =>
        b.reactionsReceived / Math.max(1, b.messageCount) -
          a.reactionsReceived / Math.max(1, a.messageCount) ||
        b.reactionsReceived - a.reactionsReceived,
    )[0];
  if (reactionLeader) {
    candidates.push({
      id: 'reaction_magnet',
      params: {
        count: reactionLeader.reactionsReceived,
        avgPerMsg:
          Math.round((reactionLeader.reactionsReceived / Math.max(1, reactionLeader.messageCount)) * 10) / 10,
      },
      emoji: '🧲',
      participantId: reactionLeader.id,
      participantName: reactionLeader.displayName,
      color: reactionLeader.color,
      accent: '#FF4D6D',
      priority: 76,
    });
  }

  // Safety net: no candidate may slip through without elite eligibility.
  const eligibleCandidates = candidates.filter((c) => eliteIds.has(c.participantId));

  // Pass 1: give one top-priority award to distinct participants so the slide celebrates the whole chat
  eligibleCandidates.sort((a, b) => b.priority - a.priority);
  const selected: Award[] = [];
  const usedParticipants = new Set<string>();
  const usedIds = new Set<string>();
  const countPerParticipant = new Map<string, number>();

  for (const c of eligibleCandidates) {
    if (usedParticipants.has(c.participantId)) continue;
    selected.push({
      id: c.id,
      params: c.params,
      emoji: c.emoji,
      participantId: c.participantId,
      participantName: c.participantName,
      color: c.color,
      accent: c.accent,
    });
    usedParticipants.add(c.participantId);
    usedIds.add(c.id);
    countPerParticipant.set(c.participantId, 1);
    if (selected.length >= 8) break;
  }

  // Pass 2: fill remaining slots allowing at most 2 awards per participant,
  // so the target never exceeds what the elite pool can reach (2 per person).
  const targetCount = Math.min(8, Math.max(eliteIds.size * 2, 4));
  if (selected.length < targetCount) {
    for (const c of eligibleCandidates) {
      if (usedIds.has(c.id)) continue;
      if ((countPerParticipant.get(c.participantId) ?? 0) >= 2) continue;
      selected.push({
        id: c.id,
        params: c.params,
        emoji: c.emoji,
        participantId: c.participantId,
        participantName: c.participantName,
        color: c.color,
        accent: c.accent,
      });
      usedIds.add(c.id);
      countPerParticipant.set(
        c.participantId,
        (countPerParticipant.get(c.participantId) ?? 0) + 1
      );
      if (selected.length >= targetCount) break;
    }
  }

  return selected;
}

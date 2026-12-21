import type {
  Award,
  HoursStats,
  MediaEmojiStats,
  ParticipantSummary,
  ReviverIgnoredStats,
  VoiceStats,
} from '../types/stats';
import {
  formatDecimal,
  formatDurationRu,
  formatInt,
  pluralizeRu,
} from '../utils/format';

interface AwardCandidate {
  id: string;
  title: string;
  subtitle: string;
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
  media: MediaEmojiStats | null;
  voice: VoiceStats | null;
  reviverIgnored: ReviverIgnoredStats | null;
  forwardedByAuthor: Map<string, number>;
}): Award[] {
  const { participants, hours, media, voice, reviverIgnored, forwardedByAuthor } = params;
  if (participants.length === 0) return [];

  const byId = new Map(participants.map((p) => [p.id, p]));
  const candidates: AwardCandidate[] = [];

  // 1. Monopolist (top message count)
  if (participants.length >= 2) {
    const top = participants[0];
    if (top.messageCount >= 20) {
      candidates.push({
        id: 'monopolist',
        title: 'Монополист эфира',
        subtitle: `${formatInt(top.messageCount)} ${pluralizeRu(top.messageCount, 'сообщение', 'сообщения', 'сообщений')} — ${Math.round(top.share * 100)}% всего чата`,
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
  if (voice && voice.participants.length > 0 && voice.participants[0].totalSeconds >= 60) {
    const top = voice.participants[0];
    candidates.push({
      id: 'voice_lord',
      title: 'Подкастер года',
      subtitle: `Наговорил ${formatDurationRu(top.totalSeconds)} в голосовых и кружках`,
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
    .filter((p) => p.videoNoteCount >= 3)
    .sort((a, b) => b.videoNoteCount - a.videoNoteCount || b.videoNoteSeconds - a.videoNoteSeconds);
  if (circleLeaders.length > 0) {
    const top = circleLeaders[0];
    candidates.push({
      id: 'circle_director',
      title: 'Режиссёр кружков',
      subtitle: `${formatInt(top.videoNoteCount)} ${pluralizeRu(top.videoNoteCount, 'кружок', 'кружка', 'кружков')} на ${formatDurationRu(top.videoNoteSeconds)}`,
      emoji: '🎬',
      participantId: top.id,
      participantName: top.displayName,
      color: top.color,
      accent: '#00BBF9',
      priority: 82,
    });
  }

  // 4. Night owl
  if (hours?.nightOwl) {
    const owl = hours.nightOwl;
    candidates.push({
      id: 'night_owl',
      title: 'Ночной философ',
      subtitle: `${formatInt(owl.nightCount)} ${pluralizeRu(owl.nightCount, 'сообщение', 'сообщения', 'сообщений')} с 00:00 до 06:00 (${Math.round(owl.nightShare * 100)}%)`,
      emoji: '🦉',
      participantId: owl.id,
      participantName: owl.name,
      color: owl.color,
      accent: '#A78BFA',
      priority: 92,
    });
  }

  // 5. Early bird
  if (hours?.earlyBird) {
    const bird = hours.earlyBird;
    candidates.push({
      id: 'early_bird',
      title: 'Амбассадор утра',
      subtitle: `${formatInt(bird.morningCount)} ${pluralizeRu(bird.morningCount, 'сообщение', 'сообщения', 'сообщений')} с 06:00 до 11:00 (${Math.round(bird.morningShare * 100)}%)`,
      emoji: '🌅',
      participantId: bird.id,
      participantName: bird.name,
      color: bird.color,
      accent: '#FFB703',
      priority: 90,
    });
  }

  // 6. Sticker king
  if (media?.stickerKing && media.stickerKing.count >= 5) {
    const sk = media.stickerKing;
    candidates.push({
      id: 'sticker_king',
      title: 'Повелитель стикеров',
      subtitle: `Отправил ${formatInt(sk.count)} ${pluralizeRu(sk.count, 'стикер', 'стикера', 'стикеров')} за год`,
      emoji: '🎭',
      participantId: sk.id,
      participantName: sk.name,
      color: sk.color,
      accent: '#FF4D6D',
      priority: 85,
    });
  }

  // 7. Chat reviver
  if (reviverIgnored && reviverIgnored.revivers.length > 0 && reviverIgnored.revivers[0].revivals >= 3) {
    const rev = reviverIgnored.revivers[0];
    candidates.push({
      id: 'reviver',
      title: 'Реаниматор тишины',
      subtitle: `${formatInt(rev.revivals)} ${pluralizeRu(rev.revivals, 'раз', 'раза', 'раз')} оживлял чат после ${reviverIgnored.silenceThresholdHours}+ ч тишины`,
      emoji: '⚡',
      participantId: rev.id,
      participantName: rev.name,
      color: rev.color,
      accent: '#C0FF38',
      priority: 88,
    });
  }

  // 8. Most ignored
  if (reviverIgnored && reviverIgnored.ignored.length > 0 && reviverIgnored.ignored[0].ignoredCount >= 3) {
    const ig = reviverIgnored.ignored[0];
    candidates.push({
      id: 'ignored',
      title: 'Голос в пустоту',
      subtitle: `${Math.round(ig.ignoredRate * 100)}% его сообщений остались без ответа (${formatInt(ig.ignoredCount)} из ${formatInt(ig.eligibleCount)})`,
      emoji: '🫥',
      participantId: ig.id,
      participantName: ig.name,
      color: ig.color,
      accent: '#94A3B8',
      priority: 80,
    });
  }

  // 9. Essayist (longest avg words per message)
  const wordParticipants = participants.filter((p) => p.messageCount >= 20 && p.wordCount >= 40);
  if (wordParticipants.length >= 2) {
    const byAvgDesc = [...wordParticipants].sort((a, b) => b.avgWordsPerMsg - a.avgWordsPerMsg);
    const essayist = byAvgDesc[0];
    if (essayist.avgWordsPerMsg >= 8) {
      candidates.push({
        id: 'essayist',
        title: 'Автор лонгридов',
        subtitle: `В среднем ${formatDecimal(essayist.avgWordsPerMsg, 1)} ${pluralizeRu(Math.round(essayist.avgWordsPerMsg), 'слово', 'слова', 'слов')} в одном сообщении`,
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
        title: 'Снайпер лаконичности',
        subtitle: `Всего ${formatDecimal(laconic.avgWordsPerMsg, 1)} слова на сообщение — только по делу`,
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
        title: 'Главный репостер',
        subtitle: `Переслал ${formatInt(bestFwdCount)} ${pluralizeRu(bestFwdCount, 'пост', 'поста', 'постов')} и новостей`,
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
  if (media?.reactionMagnet && media.reactionMagnet.received >= 10) {
    const rm = media.reactionMagnet;
    candidates.push({
      id: 'reaction_magnet',
      title: 'Душа реакций',
      subtitle: `Собрал ${formatInt(rm.received)} ${pluralizeRu(rm.received, 'реакцию', 'реакции', 'реакций')} (${formatDecimal(rm.avgPerMsg, 1)} на сообщение)`,
      emoji: '🧲',
      participantId: rm.id,
      participantName: rm.name,
      color: rm.color,
      accent: '#FF4D6D',
      priority: 76,
    });
  }

  // Pass 1: give one top-priority award to distinct participants so the slide celebrates the whole chat
  candidates.sort((a, b) => b.priority - a.priority);
  const selected: Award[] = [];
  const usedParticipants = new Set<string>();
  const usedIds = new Set<string>();
  const countPerParticipant = new Map<string, number>();

  for (const c of candidates) {
    if (usedParticipants.has(c.participantId)) continue;
    selected.push({
      id: c.id,
      title: c.title,
      subtitle: c.subtitle,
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

  // Pass 2: fill remaining slots (up to 6 total if few people) allowing at most 2 awards per participant
  const targetCount = Math.min(8, Math.max(participants.length, 4));
  if (selected.length < targetCount) {
    for (const c of candidates) {
      if (usedIds.has(c.id)) continue;
      if ((countPerParticipant.get(c.participantId) ?? 0) >= 2) continue;
      selected.push({
        id: c.id,
        title: c.title,
        subtitle: c.subtitle,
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

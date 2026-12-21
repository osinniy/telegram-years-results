import type { ChatSettings } from '../types/settings';
import type {
  CalendarDay,
  CalendarStats,
  EmojiCount,
  HoursStats,
  MediaEmojiStats,
  ParticipantSummary,
  ReplyEdge,
  ReplyGraphStats,
  ReviverIgnoredStats,
  SlideId,
  VoiceStats,
  WrappedStats,
} from '../types/stats';
import type { ParsedMessage } from '../types/telegram';
import { getBookComparisons, PARTICIPANT_COLORS } from '../utils/format';
import { computeAwards } from './awards';
import { computeSignatureWords } from './signatureWords';
import {
  dayOfYearToDateKey,
  FLAG_FORWARDED,
  FLAG_GIF,
  FLAG_PHOTO,
  FLAG_STICKER,
  FLAG_VIDEO_NOTE,
  FLAG_VOICE,
  getDaysInYear,
  YearAccumulator,
} from './yearAccumulator';

export const SILENCE_THRESHOLD_SEC = 6 * 3600; // 6 hours

function resolveCanonicalId(rawId: string, mergeMap: Record<string, string>): string {
  let curr = rawId;
  const visited = new Set<string>();
  while (mergeMap[curr] && mergeMap[curr] !== curr && !visited.has(curr)) {
    visited.add(curr);
    curr = mergeMap[curr];
  }
  return curr;
}

function mergeMaps(target: Map<string, number>, source: Map<string, number>): void {
  for (const [k, v] of source) {
    target.set(k, (target.get(k) ?? 0) + v);
  }
}

function topEmojis(map: Map<string, number>, limit: number): EmojiCount[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([emoji, count]) => ({ emoji, count }));
}

export interface ComputeMetaInput {
  chatName: string;
  chatType: string;
  totalRawObjects: number;
  totalServiceSkipped: number;
  availableYears: Array<{ year: number; count: number }>;
}

export function computeWrappedStats(
  acc: YearAccumulator,
  meta: ComputeMetaInput,
  settings: ChatSettings
): WrappedStats {
  const hiddenSet = new Set(settings.hiddenIds);

  // Build mapping from rawAuthorIdx -> canonicalId (or null if hidden)
  const rawIdxToCanonical: Array<string | null> = [];
  const canonicalRawIds = new Map<string, string[]>();
  const canonicalNameVotes = new Map<string, Map<string, number>>();
  const canonicalForwarded = new Map<string, number>();

  for (let i = 0; i < acc.rawAuthors.length; i++) {
    const raw = acc.rawAuthors[i];
    if (hiddenSet.has(raw.rawId)) {
      rawIdxToCanonical.push(null);
      continue;
    }
    const canon = resolveCanonicalId(raw.rawId, settings.mergeMap);
    if (hiddenSet.has(canon)) {
      rawIdxToCanonical.push(null);
      continue;
    }
    rawIdxToCanonical.push(canon);
    const list = canonicalRawIds.get(canon) ?? [];
    list.push(raw.rawId);
    canonicalRawIds.set(canon, list);

    const votes = canonicalNameVotes.get(canon) ?? new Map<string, number>();
    mergeMaps(votes, raw.names);
    canonicalNameVotes.set(canon, votes);

    canonicalForwarded.set(canon, (canonicalForwarded.get(canon) ?? 0) + raw.forwardedCount);
  }

  // Filter active events and sort chronologically for silence/reviver/ignored & streaks
  const activeEvents = acc.events
    .filter((ev) => rawIdxToCanonical[ev.authorIdx] !== null)
    .sort((a, b) => a.unixSec - b.unixSec || a.msgId - b.msgId);

  const daysInYear = getDaysInYear(acc.year);

  // Precompute original & display names
  const originalNameByCanon = new Map<string, string>();
  const displayNameByCanon = new Map<string, string>();
  for (const [canon, votes] of canonicalNameVotes) {
    const sorted = Array.from(votes.entries()).sort((a, b) => b[1] - a[1]);
    const original = sorted[0]?.[0] ?? canon;
    originalNameByCanon.set(canon, original);
    const nick = settings.nicknames[canon]?.trim();
    displayNameByCanon.set(canon, nick || original);
  }

  // Per-participant mutable stats
  interface MutableP {
    id: string;
    messageCount: number;
    wordCount: number;
    charCount: number;
    nightCount: number;
    morningCount: number;
    stickerCount: number;
    photoCount: number;
    gifCount: number;
    voiceCount: number;
    voiceSeconds: number;
    videoNoteCount: number;
    videoNoteSeconds: number;
    reactionsReceived: number;
    repliesSent: number;
    repliesReceived: number;
    revivals: number;
    longestGapHours: number;
    ignoredCount: number;
    eligibleForIgnored: number;
    daysSet: Set<number>;
  }

  const pMap = new Map<string, MutableP>();
  const getMutable = (canon: string): MutableP => {
    let entry = pMap.get(canon);
    if (!entry) {
      entry = {
        id: canon,
        messageCount: 0,
        wordCount: 0,
        charCount: 0,
        nightCount: 0,
        morningCount: 0,
        stickerCount: 0,
        photoCount: 0,
        gifCount: 0,
        voiceCount: 0,
        voiceSeconds: 0,
        videoNoteCount: 0,
        videoNoteSeconds: 0,
        reactionsReceived: 0,
        repliesSent: 0,
        repliesReceived: 0,
        revivals: 0,
        longestGapHours: 0,
        ignoredCount: 0,
        eligibleForIgnored: 0,
        daysSet: new Set(),
      };
      pMap.set(canon, entry);
    }
    return entry;
  };

  // Global accumulators
  let totalMessages = 0;
  let forwardedMessages = 0;
  let totalWords = 0;
  let totalChars = 0;
  let totalPhotos = 0;
  let totalGifs = 0;
  let totalStickers = 0;
  let totalVoiceCount = 0;
  let totalVoiceSeconds = 0;
  let totalVideoNoteCount = 0;
  let totalVideoNoteSeconds = 0;

  const countsByDay = new Int32Array(daysInYear + 1); // 1-indexed
  const topAuthorByDay = new Map<number, Map<string, number>>();
  const countsByHour = new Array<number>(24).fill(0);

  let longestClip: VoiceStats['longestClip'] = null;
  const replyMatrix = new Map<string, number>(); // `${fromId}\0${toId}` -> count
  let totalCrossReplies = 0;
  let totalSilences = 0;

  for (let i = 0; i < activeEvents.length; i++) {
    const ev = activeEvents[i];
    const canon = rawIdxToCanonical[ev.authorIdx]!;
    const p = getMutable(canon);

    totalMessages++;
    p.messageCount++;
    p.daysSet.add(ev.dayOfYear);

    if (ev.dayOfYear >= 1 && ev.dayOfYear <= daysInYear) {
      countsByDay[ev.dayOfYear]++;
      let dayAuthors = topAuthorByDay.get(ev.dayOfYear);
      if (!dayAuthors) {
        dayAuthors = new Map();
        topAuthorByDay.set(ev.dayOfYear, dayAuthors);
      }
      dayAuthors.set(canon, (dayAuthors.get(canon) ?? 0) + 1);
    }

    countsByHour[ev.hour]++;
    if (ev.hour >= 0 && ev.hour <= 5) p.nightCount++;
    if (ev.hour >= 6 && ev.hour <= 10) p.morningCount++;

    if ((ev.flags & FLAG_FORWARDED) !== 0) {
      forwardedMessages++;
    } else {
      totalWords += ev.wordCount;
      totalChars += ev.charCount;
      p.wordCount += ev.wordCount;
      p.charCount += ev.charCount;
    }

    if ((ev.flags & FLAG_PHOTO) !== 0) {
      totalPhotos++;
      p.photoCount++;
    }
    if ((ev.flags & FLAG_GIF) !== 0) {
      totalGifs++;
      p.gifCount++;
    }
    if ((ev.flags & FLAG_STICKER) !== 0) {
      totalStickers++;
      p.stickerCount++;
    }
    if ((ev.flags & FLAG_VOICE) !== 0) {
      totalVoiceCount++;
      totalVoiceSeconds += ev.durationSec;
      p.voiceCount++;
      p.voiceSeconds += ev.durationSec;
      if (!longestClip || ev.durationSec > longestClip.durationSeconds) {
        longestClip = {
          authorId: canon,
          authorName: displayNameByCanon.get(canon) ?? canon,
          mediaType: 'voice_message',
          durationSeconds: ev.durationSec,
          dateKey: dayOfYearToDateKey(acc.year, ev.dayOfYear),
        };
      }
    }
    if ((ev.flags & FLAG_VIDEO_NOTE) !== 0) {
      totalVideoNoteCount++;
      totalVideoNoteSeconds += ev.durationSec;
      p.videoNoteCount++;
      p.videoNoteSeconds += ev.durationSec;
      if (!longestClip || ev.durationSec > longestClip.durationSeconds) {
        longestClip = {
          authorId: canon,
          authorName: displayNameByCanon.get(canon) ?? canon,
          mediaType: 'video_message',
          durationSeconds: ev.durationSec,
          dateKey: dayOfYearToDateKey(acc.year, ev.dayOfYear),
        };
      }
    }

    if (ev.reactionsCount > 0) {
      p.reactionsReceived += ev.reactionsCount;
    }

    // Cross-author replies
    if (ev.replyToId > 0) {
      const targetRawIdx = acc.msgIdToAuthorIdx.get(ev.replyToId);
      if (targetRawIdx !== undefined) {
        const targetCanon = rawIdxToCanonical[targetRawIdx];
        if (targetCanon && targetCanon !== canon) {
          totalCrossReplies++;
          p.repliesSent++;
          getMutable(targetCanon).repliesReceived++;
          const key = `${canon}\0${targetCanon}`;
          replyMatrix.set(key, (replyMatrix.get(key) ?? 0) + 1);
        }
      }
    }

    // Reviver: first message after >= 6h silence
    if (i > 0) {
      const prev = activeEvents[i - 1];
      const gap = ev.unixSec - prev.unixSec;
      if (gap >= SILENCE_THRESHOLD_SEC) {
        totalSilences++;
        p.revivals++;
        const gapHours = gap / 3600;
        if (gapHours > p.longestGapHours) p.longestGapHours = gapHours;
      }
    }

    // Ignored: evaluate burst-ending messages followed by another event (not the very last message of year)
    if (i < activeEvents.length - 1) {
      const next = activeEvents[i + 1];
      const nextCanon = rawIdxToCanonical[next.authorIdx]!;
      const gapAfter = next.unixSec - ev.unixSec;
      const endsBurst = nextCanon !== canon || gapAfter >= SILENCE_THRESHOLD_SEC;
      if (endsBurst) {
        p.eligibleForIgnored++;
        if (gapAfter >= SILENCE_THRESHOLD_SEC) {
          p.ignoredCount++;
        }
      }
    }
  }

  // Sort participants descending by messageCount and assign stable vivid colors
  const sortedMutable = Array.from(pMap.values()).sort((a, b) => b.messageCount - a.messageCount);
  const colorByCanon = new Map<string, string>();
  const participants: ParticipantSummary[] = sortedMutable.map((p, idx) => {
    const color = PARTICIPANT_COLORS[idx % PARTICIPANT_COLORS.length];
    colorByCanon.set(p.id, color);
    const nonFwdCount = Math.max(0, p.messageCount - (canonicalForwarded.get(p.id) ?? 0));
    return {
      id: p.id,
      rawIds: canonicalRawIds.get(p.id) ?? [p.id],
      originalName: originalNameByCanon.get(p.id) ?? p.id,
      displayName: displayNameByCanon.get(p.id) ?? p.id,
      messageCount: p.messageCount,
      share: totalMessages > 0 ? p.messageCount / totalMessages : 0,
      wordCount: p.wordCount,
      charCount: p.charCount,
      avgWordsPerMsg: nonFwdCount > 0 ? p.wordCount / nonFwdCount : 0,
      nightCount: p.nightCount,
      morningCount: p.morningCount,
      stickerCount: p.stickerCount,
      photoCount: p.photoCount,
      voiceCount: p.voiceCount,
      voiceSeconds: p.voiceSeconds,
      videoNoteCount: p.videoNoteCount,
      videoNoteSeconds: p.videoNoteSeconds,
      reactionsReceived: p.reactionsReceived,
      repliesSent: p.repliesSent,
      repliesReceived: p.repliesReceived,
      revivals: p.revivals,
      ignoredCount: p.ignoredCount,
      eligibleForIgnored: p.eligibleForIgnored,
      ignoredRate: p.eligibleForIgnored > 0 ? p.ignoredCount / p.eligibleForIgnored : 0,
      activeDays: p.daysSet.size,
      color,
    };
  });

  // Calendar stats
  let activeDays = 0;
  let maxDayCount = 0;
  let maxDayIdx = 1;
  let longestStreak = 0;
  let streakStartIdx = 0;
  let streakEndIdx = 0;
  let currStreak = 0;
  let currStart = 1;

  const calendarDays: CalendarDay[] = [];
  for (let d = 1; d <= daysInYear; d++) {
    const count = countsByDay[d];
    const dateKey = dayOfYearToDateKey(acc.year, d);
    const parts = dateKey.split('-');
    calendarDays.push({
      dateKey,
      month: Number(parts[1]),
      day: Number(parts[2]),
      count,
    });
    if (count > 0) {
      activeDays++;
      if (count > maxDayCount) {
        maxDayCount = count;
        maxDayIdx = d;
      }
      if (currStreak === 0) currStart = d;
      currStreak++;
      if (currStreak > longestStreak) {
        longestStreak = currStreak;
        streakStartIdx = currStart;
        streakEndIdx = d;
      }
    } else {
      currStreak = 0;
    }
  }

  let calendar: CalendarStats | null = null;
  if (totalMessages >= 3 && activeDays >= 1) {
    const dayAuthors = topAuthorByDay.get(maxDayIdx);
    let topAId: string | null = null;
    let topACount = 0;
    if (dayAuthors) {
      for (const [id, c] of dayAuthors) {
        if (c > topACount) {
          topACount = c;
          topAId = id;
        }
      }
    }
    const avgDaily = totalMessages / Math.max(1, activeDays);
    calendar = {
      year: acc.year,
      days: calendarDays,
      maxCount: maxDayCount,
      longestStreakDays: longestStreak,
      streakStart: longestStreak > 0 ? dayOfYearToDateKey(acc.year, streakStartIdx) : null,
      streakEnd: longestStreak > 0 ? dayOfYearToDateKey(acc.year, streakEndIdx) : null,
      craziestDay: {
        dateKey: dayOfYearToDateKey(acc.year, maxDayIdx),
        count: maxDayCount,
        avgDaily: Math.round(avgDaily * 10) / 10,
        multiplier: Math.round((maxDayCount / Math.max(1, avgDaily)) * 10) / 10,
        topAuthorId: topAId,
        topAuthorName: topAId ? (displayNameByCanon.get(topAId) ?? topAId) : null,
        topAuthorCount: topACount,
      },
    };
  }

  // Hours stats (require >= 10 messages so clock is meaningful)
  let hours: HoursStats | null = null;
  if (totalMessages >= 10) {
    let peakHour = 0;
    let quietestHour = 0;
    let nightSum = 0;
    let morningSum = 0;
    let daySum = 0;
    let eveningSum = 0;

    for (let h = 0; h < 24; h++) {
      const c = countsByHour[h];
      if (c > countsByHour[peakHour]) peakHour = h;
      if (c < countsByHour[quietestHour]) quietestHour = h;
      if (h <= 5) nightSum += c;
      else if (h <= 10) morningSum += c;
      else if (h <= 17) daySum += c;
      else eveningSum += c;
    }

    const owlCandidates = participants
      .filter((p) => p.nightCount >= 10)
      .sort(
        (a, b) =>
          b.nightCount / Math.max(1, b.messageCount) - a.nightCount / Math.max(1, a.messageCount) ||
          b.nightCount - a.nightCount
      );
    const birdCandidates = participants
      .filter((p) => p.morningCount >= 10)
      .sort(
        (a, b) =>
          b.morningCount / Math.max(1, b.messageCount) -
            a.morningCount / Math.max(1, a.messageCount) || b.morningCount - a.morningCount
      );

    const owl = owlCandidates[0] ?? null;
    const bird = birdCandidates.find((b) => !owl || b.id !== owl.id) ?? birdCandidates[0] ?? null;

    hours = {
      countsByHour,
      peakHour,
      quietestHour,
      nightShare: nightSum / totalMessages,
      morningShare: morningSum / totalMessages,
      dayShare: daySum / totalMessages,
      eveningShare: eveningSum / totalMessages,
      nightOwl: owl
        ? {
            id: owl.id,
            name: owl.displayName,
            nightCount: owl.nightCount,
            nightShare: owl.nightCount / Math.max(1, owl.messageCount),
            color: owl.color,
          }
        : null,
      earlyBird: bird
        ? {
            id: bird.id,
            name: bird.displayName,
            morningCount: bird.morningCount,
            morningShare: bird.morningCount / Math.max(1, bird.messageCount),
            color: bird.color,
          }
        : null,
    };
  }

  // Merge per-canonical word / emoji / sticker / reaction maps
  const wordCountsByCanon = new Map<string, Map<string, number>>();
  const totalTokensByCanon = new Map<string, number>();
  const globalTextEmojis = new Map<string, number>();
  const globalStickers = new Map<string, number>();
  const globalReactions = new Map<string, number>();
  let totalCustomReactions = 0;
  let totalEmojiReactions = 0;

  for (let i = 0; i < acc.rawAuthors.length; i++) {
    const canon = rawIdxToCanonical[i];
    if (!canon) continue;
    const raw = acc.rawAuthors[i];

    let wc = wordCountsByCanon.get(canon);
    if (!wc) {
      wc = new Map();
      wordCountsByCanon.set(canon, wc);
    }
    mergeMaps(wc, raw.wordCounts);
    totalTokensByCanon.set(canon, (totalTokensByCanon.get(canon) ?? 0) + raw.totalWordTokens);

    mergeMaps(globalTextEmojis, raw.textEmojiCounts);
    mergeMaps(globalStickers, raw.stickerEmojiCounts);
    mergeMaps(globalReactions, raw.reactionEmojiCounts);
    totalCustomReactions += raw.totalCustomReactions;
    totalEmojiReactions += raw.totalEmojiReactions;
  }

  const signatureWords = computeSignatureWords(
    participants.map((p) => ({
      id: p.id,
      name: p.displayName,
      color: p.color,
      totalTokens: totalTokensByCanon.get(p.id) ?? 0,
      counts: wordCountsByCanon.get(p.id) ?? new Map(),
    }))
  );

  // Media & Emoji stats
  const totalTextEmojis = Array.from(globalTextEmojis.values()).reduce((a, b) => a + b, 0);
  const totalReactions = totalEmojiReactions + totalCustomReactions;
  let media: MediaEmojiStats | null = null;
  if (totalStickers > 0 || totalReactions > 0 || totalTextEmojis > 0) {
    const stickerLeaders = [...participants]
      .filter((p) => p.stickerCount > 0)
      .sort((a, b) => b.stickerCount - a.stickerCount);
    const reactionLeaders = [...participants]
      .filter((p) => p.reactionsReceived > 0 && p.messageCount >= 10)
      .sort(
        (a, b) =>
          b.reactionsReceived / Math.max(1, b.messageCount) -
            a.reactionsReceived / Math.max(1, a.messageCount) ||
          b.reactionsReceived - a.reactionsReceived
      );

    const bestMsgCandidate = acc.topReacted
      .filter((c) => rawIdxToCanonical[c.authorIdx] !== null)
      .sort((a, b) => b.reactionsCount - a.reactionsCount)[0];

    media = {
      totalStickers,
      totalCustomReactions,
      totalEmojiReactions,
      totalReactions,
      totalTextEmojis,
      totalPhotos,
      totalGifs,
      topStickers: topEmojis(globalStickers, 8),
      topTextEmojis: topEmojis(globalTextEmojis, 8),
      topReactions: topEmojis(globalReactions, 8),
      stickerKing: stickerLeaders[0]
        ? {
            id: stickerLeaders[0].id,
            name: stickerLeaders[0].displayName,
            count: stickerLeaders[0].stickerCount,
            color: stickerLeaders[0].color,
          }
        : null,
      reactionMagnet: reactionLeaders[0]
        ? {
            id: reactionLeaders[0].id,
            name: reactionLeaders[0].displayName,
            received: reactionLeaders[0].reactionsReceived,
            avgPerMsg:
              Math.round(
                (reactionLeaders[0].reactionsReceived /
                  Math.max(1, reactionLeaders[0].messageCount)) *
                  10
              ) / 10,
            color: reactionLeaders[0].color,
          }
        : null,
      mostReactedMessage: bestMsgCandidate
        ? {
            id: bestMsgCandidate.id,
            authorId: rawIdxToCanonical[bestMsgCandidate.authorIdx]!,
            authorName:
              displayNameByCanon.get(rawIdxToCanonical[bestMsgCandidate.authorIdx]!) ?? '',
            dateKey: bestMsgCandidate.dateKey,
            reactionsCount: bestMsgCandidate.reactionsCount,
            snippet: bestMsgCandidate.snippet,
          }
        : null,
    };
  }

  // Voice & video notes stats
  let voice: VoiceStats | null = null;
  const totalVoiceAllSec = totalVoiceSeconds + totalVideoNoteSeconds;
  if ((totalVoiceCount > 0 || totalVideoNoteCount > 0) && totalVoiceAllSec > 0) {
    const voiceParticipants = participants
      .filter((p) => p.voiceCount > 0 || p.videoNoteCount > 0)
      .map((p) => ({
        id: p.id,
        name: p.displayName,
        color: p.color,
        voiceCount: p.voiceCount,
        voiceSeconds: p.voiceSeconds,
        videoNoteCount: p.videoNoteCount,
        videoNoteSeconds: p.videoNoteSeconds,
        totalCount: p.voiceCount + p.videoNoteCount,
        totalSeconds: p.voiceSeconds + p.videoNoteSeconds,
      }))
      .sort((a, b) => b.totalSeconds - a.totalSeconds || b.totalCount - a.totalCount);

    voice = {
      totalVoiceCount,
      totalVoiceSeconds,
      totalVideoNoteCount,
      totalVideoNoteSeconds,
      totalSeconds: totalVoiceAllSec,
      participants: voiceParticipants,
      longestClip,
    };
  }

  // Reply graph stats
  let replies: ReplyGraphStats | null = null;
  if (participants.length >= 2 && totalCrossReplies >= 3) {
    const edges: ReplyEdge[] = Array.from(replyMatrix.entries())
      .map(([key, count]) => {
        const [fromId, toId] = key.split('\0');
        return {
          fromId,
          toId,
          fromName: displayNameByCanon.get(fromId) ?? fromId,
          toName: displayNameByCanon.get(toId) ?? toId,
          count,
        };
      })
      .sort((a, b) => b.count - a.count);

    // Top nodes participating in replies (cap at 8 for crisp circular graph)
    const nodes = participants
      .map((p) => ({
        id: p.id,
        name: p.displayName,
        color: p.color,
        sent: p.repliesSent,
        received: p.repliesReceived,
        total: p.repliesSent + p.repliesReceived,
      }))
      .filter((n) => n.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const nodeIdSet = new Set(nodes.map((n) => n.id));
    const filteredEdges = edges.filter((e) => nodeIdSet.has(e.fromId) && nodeIdSet.has(e.toId));

    // Find mutual strongest duo
    const pairTotals = new Map<string, { a: string; b: string; aToB: number; bToA: number }>();
    for (const e of edges) {
      const [a, b] = e.fromId < e.toId ? [e.fromId, e.toId] : [e.toId, e.fromId];
      const pk = `${a}\0${b}`;
      let entry = pairTotals.get(pk);
      if (!entry) {
        entry = { a, b, aToB: 0, bToA: 0 };
        pairTotals.set(pk, entry);
      }
      if (e.fromId === a) entry.aToB += e.count;
      else entry.bToA += e.count;
    }

    const bestPair = Array.from(pairTotals.values()).sort(
      (x, y) => y.aToB + y.bToA - (x.aToB + x.bToA)
    )[0];

    replies = {
      totalCrossReplies,
      nodes,
      edges: filteredEdges.slice(0, 18),
      topDuo: bestPair
        ? {
            aId: bestPair.a,
            bId: bestPair.b,
            aName: displayNameByCanon.get(bestPair.a) ?? bestPair.a,
            bName: displayNameByCanon.get(bestPair.b) ?? bestPair.b,
            aToB: bestPair.aToB,
            bToA: bestPair.bToA,
            total: bestPair.aToB + bestPair.bToA,
          }
        : null,
    };
  }

  // Reviver & Ignored stats
  let reviverIgnored: ReviverIgnoredStats | null = null;
  if (participants.length >= 2 && totalSilences >= 3) {
    const revivers = sortedMutable
      .filter((p) => p.revivals > 0)
      .sort((a, b) => b.revivals - a.revivals || b.longestGapHours - a.longestGapHours)
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        name: displayNameByCanon.get(p.id) ?? p.id,
        color: colorByCanon.get(p.id) ?? '#fff',
        revivals: p.revivals,
        longestGapHours: Math.round(p.longestGapHours),
      }));

    const ignored = sortedMutable
      .filter((p) => p.eligibleForIgnored >= 10 && p.ignoredCount >= 2)
      .sort(
        (a, b) =>
          b.ignoredCount / b.eligibleForIgnored - a.ignoredCount / a.eligibleForIgnored ||
          b.ignoredCount - a.ignoredCount
      )
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        name: displayNameByCanon.get(p.id) ?? p.id,
        color: colorByCanon.get(p.id) ?? '#fff',
        ignoredCount: p.ignoredCount,
        eligibleCount: p.eligibleForIgnored,
        ignoredRate: p.ignoredCount / p.eligibleForIgnored,
      }));

    if (revivers.length > 0 || ignored.length > 0) {
      reviverIgnored = {
        silenceThresholdHours: SILENCE_THRESHOLD_SEC / 3600,
        totalSilences,
        revivers,
        ignored,
      };
    }
  }

  // Awards
  const awards = computeAwards({
    participants,
    hours,
    media,
    voice,
    reviverIgnored,
    forwardedByAuthor: canonicalForwarded,
  });

  // Totals & comparisons
  const { pagesEquivalent, comparison, secondaryComparison } = getBookComparisons(
    totalWords,
    totalChars
  );

  // Ordered slides strictly skipping any slide without real data
  const availableSlides: SlideId[] = [];
  if (totalMessages > 0) availableSlides.push('total');
  if (participants.length >= 2) availableSlides.push('top');
  if (calendar) availableSlides.push('calendar');
  if (hours) availableSlides.push('hours');
  if (signatureWords.length > 0) availableSlides.push('words');
  if (media) availableSlides.push('media');
  if (voice) availableSlides.push('voice');
  if (replies) availableSlides.push('replies');
  if (reviverIgnored) availableSlides.push('reviver');
  if (awards.length > 0) availableSlides.push('awards');
  if (totalMessages > 0) availableSlides.push('summary');

  return {
    chatName: meta.chatName || 'Чат Telegram',
    chatType: meta.chatType || 'group',
    year: acc.year,
    totalRawObjects: meta.totalRawObjects,
    totalServiceSkipped: meta.totalServiceSkipped,
    availableYears: meta.availableYears,
    participants,
    totals: {
      totalMessages,
      forwardedMessages,
      nonForwardedMessages: totalMessages - forwardedMessages,
      totalWords,
      totalChars,
      activeDays,
      totalDaysInYear: daysInYear,
      avgPerActiveDay: activeDays > 0 ? Math.round((totalMessages / activeDays) * 10) / 10 : 0,
      peakMessagesPerMinuteOrDay: maxDayCount,
      pagesEquivalent,
      comparison,
      secondaryComparison,
    },
    calendar,
    hours,
    signatureWords,
    media,
    voice,
    replies,
    reviverIgnored,
    awards,
    availableSlides,
  };
}

/** Convenience helper for unit tests and small arrays. */
export function computeStatsFromMessages(
  messages: ParsedMessage[],
  meta: Omit<ComputeMetaInput, 'availableYears'>,
  settings: ChatSettings
): WrappedStats {
  const yearCounts = new Map<number, number>();
  const acc = new YearAccumulator(settings.year);
  for (const m of messages) {
    yearCounts.set(m.year, (yearCounts.get(m.year) ?? 0) + 1);
    acc.add(m);
  }
  const availableYears = Array.from(yearCounts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);
  return computeWrappedStats(acc, { ...meta, availableYears }, settings);
}

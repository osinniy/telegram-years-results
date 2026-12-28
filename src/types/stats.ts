export interface ParticipantSummary {
  id: string; // canonical fromId
  rawIds: string[];
  originalName: string;
  displayName: string; // nickname if set, else originalName
  messageCount: number;
  share: number; // 0..1
  wordCount: number; // non-forwarded
  charCount: number; // non-forwarded
  avgWordsPerMsg: number;
  nightCount: number; // 00:00-05:59
  morningCount: number; // 06:00-10:59
  stickerCount: number;
  photoCount: number;
  voiceCount: number;
  voiceSeconds: number;
  videoNoteCount: number;
  videoNoteSeconds: number;
  reactionsReceived: number;
  repliesSent: number;
  repliesReceived: number;
  revivals: number; // messages after >= silenceThresholdSec
  ignoredCount: number; // messages followed by >= silenceThresholdSec with no reply
  eligibleForIgnored: number; // messages considered (not end of year window)
  ignoredRate: number; // ignoredCount / eligibleForIgnored
  activeDays: number;
  color: string;
}

export type BookId = 'old_man_and_sea' | 'great_gatsby' | 'nineteen_eighty_four' | 'pride_and_prejudice' | 'jane_eyre' | 'count_of_monte_cristo' | 'pages';

export interface BookComparison {
  bookId: BookId;
  count: number; // ratio for 'times', pagesEquivalent for 'pages'
  unit: 'times' | 'pages';
}

export type MediaSnippet =
  | { kind: 'text'; text: string }
  | { kind: 'voiceMessage' | 'videoNote' | 'photo' | 'message' }
  | { kind: 'sticker'; emoji: string };

export interface TotalStats {
  totalMessages: number;
  forwardedMessages: number;
  nonForwardedMessages: number;
  totalWords: number; // excludes forwarded
  totalChars: number; // excludes forwarded
  activeDays: number;
  totalDaysInYear: number;
  avgPerActiveDay: number;
  peakMessagesPerMinuteOrDay: number;
  pagesEquivalent: number;
  comparison: BookComparison;
}

export interface CalendarDay {
  dateKey: string; // YYYY-MM-DD
  month: number; // 1..12
  day: number; // 1..31
  count: number;
}

export interface CraziestDay {
  dateKey: string;
  count: number;
  avgDaily: number;
  multiplier: number;
  topAuthorId: string | null;
  topAuthorName: string | null;
  topAuthorCount: number;
}

export interface CalendarStats {
  year: number;
  days: CalendarDay[];
  maxCount: number;
  longestStreakDays: number;
  streakStart: string | null;
  streakEnd: string | null;
  craziestDay: CraziestDay;
}

export interface HoursStats {
  countsByHour: number[]; // length 24
  peakHour: number;
  quietestHour: number;
  nightShare: number; // 00-05
  morningShare: number; // 06-10
  dayShare: number; // 11-17
  eveningShare: number; // 18-23
  nightOwl: {
    id: string;
    name: string;
    nightCount: number;
    nightShare: number; // share of that participant's msgs in 00-05
    color: string;
  } | null;
  earlyBird: {
    id: string;
    name: string;
    morningCount: number;
    morningShare: number;
    color: string;
  } | null;
}

export interface SignatureWordItem {
  word: string;
  count: number;
  score: number; // smoothed log-odds z-score
  ratePerThousand: number;
  othersRatePerThousand: number;
}

export interface ParticipantSignatureWords {
  id: string;
  name: string;
  color: string;
  words: SignatureWordItem[];
}

export interface EmojiCount {
  emoji: string;
  count: number;
}

export interface MediaEmojiStats {
  totalStickers: number;
  totalCustomReactions: number;
  totalEmojiReactions: number;
  totalReactions: number;
  totalTextEmojis: number;
  totalPhotos: number;
  totalGifs: number;
  topStickers: EmojiCount[];
  topTextEmojis: EmojiCount[];
  topReactions: EmojiCount[];
  stickerKing: {
    id: string;
    name: string;
    count: number;
    color: string;
  } | null;
  reactionMagnet: {
    id: string;
    name: string;
    received: number;
    avgPerMsg: number;
    color: string;
  } | null;
  mostReactedMessage: {
    id: number;
    authorId: string;
    authorName: string;
    dateKey: string;
    reactionsCount: number;
    snippet: MediaSnippet;
  } | null;
}

export interface VoiceParticipant {
  id: string;
  name: string;
  color: string;
  voiceCount: number;
  voiceSeconds: number;
  videoNoteCount: number;
  videoNoteSeconds: number;
  totalCount: number;
  totalSeconds: number;
}

export interface VoiceStats {
  totalVoiceCount: number;
  totalVoiceSeconds: number;
  totalVideoNoteCount: number;
  totalVideoNoteSeconds: number;
  totalSeconds: number;
  participants: VoiceParticipant[];
  longestClip: {
    authorId: string;
    authorName: string;
    mediaType: 'voice_message' | 'video_message';
    durationSeconds: number;
    dateKey: string;
  } | null;
}

export interface ReplyEdge {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  count: number;
}

export interface ReplyGraphStats {
  totalCrossReplies: number;
  nodes: Array<{
    id: string;
    name: string;
    color: string;
    sent: number;
    received: number;
    total: number;
  }>;
  edges: ReplyEdge[]; // directed edges sorted desc
  topDuo: {
    aId: string;
    bId: string;
    aName: string;
    bName: string;
    aToB: number;
    bToA: number;
    total: number;
  } | null;
}

export interface ReviverIgnoredStats {
  silenceThresholdHours: number;
  totalSilences: number;
  revivers: Array<{
    id: string;
    name: string;
    color: string;
    revivals: number;
    longestGapHours: number;
  }>;
  ignored: Array<{
    id: string;
    name: string;
    color: string;
    ignoredCount: number;
    eligibleCount: number;
    ignoredRate: number;
  }>;
}

export type AwardParams = Record<string, number>;
export type AwardId = 'monopolist' | 'voice_lord' | 'circle_director' | 'night_owl' | 'early_bird' | 'sticker_king' | 'reviver' | 'ignored' | 'essayist' | 'laconic' | 'forwarder' | 'reaction_magnet';
export interface Award {
  id: AwardId;
  params: AwardParams;
  emoji: string;
  participantId: string;
  participantName: string;
  color: string;
  accent: string;
}

export type SlideId =
  | 'total'
  | 'top'
  | 'calendar'
  | 'hours'
  | 'words'
  | 'media'
  | 'voice'
  | 'replies'
  | 'reviver'
  | 'awards'
  | 'summary';

export interface WrappedStats {
  chatName: string;
  chatType: string;
  year: number;
  totalRawObjects: number;
  totalServiceSkipped: number;
  availableYears: Array<{ year: number; count: number }>;
  participants: ParticipantSummary[];
  totals: TotalStats;
  calendar: CalendarStats | null;
  hours: HoursStats | null;
  signatureWords: ParticipantSignatureWords[];
  media: MediaEmojiStats | null;
  voice: VoiceStats | null;
  replies: ReplyGraphStats | null;
  reviverIgnored: ReviverIgnoredStats | null;
  awards: Award[];
  availableSlides: SlideId[];
}

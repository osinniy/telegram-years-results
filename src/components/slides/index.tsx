import type { ComponentType } from 'react';
import type { SlideId } from '../../types/stats';
import { AwardsSlide } from './AwardsSlide';
import { CalendarSlide } from './CalendarSlide';
import { HoursSlide } from './HoursSlide';
import { MediaEmojiSlide } from './MediaEmojiSlide';
import { ReplyGraphSlide } from './ReplyGraphSlide';
import { ReviverIgnoredSlide } from './ReviverIgnoredSlide';
import { SignatureWordsSlide } from './SignatureWordsSlide';
import { SummarySlide } from './SummarySlide';
import { TopParticipantsSlide } from './TopParticipantsSlide';
import { TotalSlide, type SlideProps } from './TotalSlide';
import { VoiceSlide } from './VoiceSlide';

export const SLIDE_COMPONENTS: Record<SlideId, ComponentType<SlideProps>> = {
  total: TotalSlide,
  top: TopParticipantsSlide,
  calendar: CalendarSlide,
  hours: HoursSlide,
  words: SignatureWordsSlide,
  media: MediaEmojiSlide,
  voice: VoiceSlide,
  replies: ReplyGraphSlide,
  reviver: ReviverIgnoredSlide,
  awards: AwardsSlide,
  summary: SummarySlide,
};

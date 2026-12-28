import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import {
  formatDate,
  formatDuration,
  formatInt,
  formatMinutesCompact,
} from '../../utils/format';
import type { TranslateFn } from './awardCopy';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

// Organic multi-peak symmetrical waveform inspired by reference #2 (37 crisp thin bars)
const WAVE_BARS: Array<{ h: number; color: string }> = [
  { h: 12, color: '#1EE39A' },
  { h: 24, color: '#1EE0A4' },
  { h: 52, color: '#1FDCAE' },
  { h: 86, color: '#22D6B8' },
  { h: 38, color: '#26D0C5' },
  { h: 66, color: '#2BC9D4' },
  { h: 42, color: '#31C2E2' },
  { h: 22, color: '#38B9EF' },
  { h: 36, color: '#42AEF4' },
  { h: 56, color: '#4EA0F6' },
  { h: 30, color: '#5D92F6' },
  { h: 64, color: '#6E83F4' },
  { h: 92, color: '#8074F0' },
  { h: 58, color: '#9166EA' },
  { h: 84, color: '#9F5BE4' },
  { h: 46, color: '#AA54DD' },
  { h: 28, color: '#B550D6' },
  { h: 16, color: '#BF4CCE' },
  { h: 26, color: '#C84AC5' },
  { h: 48, color: '#D148B9' },
  { h: 74, color: '#D949AD' },
  { h: 96, color: '#E04AA0' },
  { h: 68, color: '#E64C94' },
  { h: 52, color: '#EC508A' },
  { h: 34, color: '#F05681' },
  { h: 20, color: '#F45D7B' },
  { h: 32, color: '#F66477' },
  { h: 58, color: '#F86B74' },
  { h: 88, color: '#FA7273' },
  { h: 62, color: '#FB7973' },
  { h: 44, color: '#FC8074' },
  { h: 28, color: '#FD8676' },
  { h: 16, color: '#FD8B78' },
];

const RANK_COLORS = ['#FBBF24', '#FB7185', '#38BDF8', '#A78BFA'];
const RANK_GRADIENTS = [
  'linear-gradient(90deg, #F59E0B 0%, #FDE68A 100%)',
  'linear-gradient(90deg, #E11D48 0%, #FDA4AF 100%)',
  'linear-gradient(90deg, #0284C7 0%, #7DD3FC 100%)',
  'linear-gradient(90deg, #7C3AED 0%, #C4B5FD 100%)',
];

function buildVoiceCommentary(totalSeconds: number, t: TranslateFn, locale: SupportedLocale): string {
  const mins = totalSeconds / 60;
  if (mins >= 510) {
    return t('slides.voice.commentaryPodcastSeason', { duration: formatDuration(totalSeconds, locale) });
  }
  if (mins >= 120) {
    const hrs = Math.round(mins / 60);
    return t('slides.voice.commentaryAlmostHours', { count: hrs, formattedCount: formatInt(hrs, locale) });
  }
  if (mins >= 60) {
    return t('slides.voice.commentaryLiveVoice', { duration: formatDuration(totalSeconds, locale) });
  }
  return t('slides.voice.commentaryShort', { duration: formatDuration(totalSeconds, locale) });
}

export function VoiceSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const voice = stats.voice;
  if (!voice) return null;

  const totalMinutes = voice.totalSeconds / 60;
  const showSeconds = totalMinutes < 1;
  const heroValue = showSeconds
    ? Math.round(voice.totalSeconds)
    : totalMinutes >= 10
      ? Math.round(totalMinutes)
      : totalMinutes;
  const heroUnit = t(showSeconds ? 'slides.voice.heroSeconds' : 'slides.voice.heroMinutes', {
    count: showSeconds ? Math.round(voice.totalSeconds) : totalMinutes >= 10 ? Math.round(totalMinutes) : totalMinutes,
  });

  const maxPersonSec = voice.participants[0]?.totalSeconds ?? 1;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="ed-slide ed-voice">
      <motion.header className="ed-voice-header" {...anim(0.02)}>
        <div className="ed-voice-num">
          <AnimatedNumber
            value={heroValue}
            decimals={!showSeconds && totalMinutes < 10 ? 1 : 0}
            staticMode={staticMode}
            duration={1.1}
          />
        </div>
        <div className="ed-voice-unit">{heroUnit}</div>
        <p className="ed-voice-caption">{buildVoiceCommentary(voice.totalSeconds, (key, opts) => t(key, opts as never) as unknown as string, locale)}</p>
      </motion.header>

      <div className="ed-wave-block">
        <div className="ed-waveform ed-waveform-fine" aria-hidden="true">
          {WAVE_BARS.map((bar, i) => (
            <motion.span
              key={i}
              className="ed-wave-bar-fine"
              style={{
                background: bar.color,
                height: `${bar.h}%`,
                transformOrigin: 'center',
                boxShadow: `0 0 12px ${bar.color}55`,
              }}
              initial={staticMode ? { scaleY: 1, opacity: 1 } : { scaleY: 0.14, opacity: 0.35 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: 0.06 + i * 0.012,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
        </div>

        <motion.div className="ed-voice-breakdown" {...anim(0.24)}>
          <span>
            {t('slides.voice.breakdownVoice', { formattedCount: formatInt(voice.totalVoiceCount, locale), duration: formatMinutesCompact(voice.totalVoiceSeconds, locale) })}
          </span>
          <span className="ed-word-dot">·</span>
          <span>
            {t('slides.voice.breakdownVideoNotes', { formattedCount: formatInt(voice.totalVideoNoteCount, locale), duration: formatMinutesCompact(voice.totalVideoNoteSeconds, locale) })}
          </span>
        </motion.div>
      </div>

      {/* Inline bar + colored duration on the right (matching reference #2) */}
      <div className="ed-voice-list-ref">
        {voice.participants.slice(0, 4).map((p, idx) => {
          const widthPct = Math.max(6, (p.totalSeconds / maxPersonSec) * 100);
          return (
            <motion.div className="ed-voice-row-ref" key={p.id} {...anim(0.28 + idx * 0.06)}>
              <div className="ed-voice-name-ref">
                <SafeName name={p.name} blur={blurNames} />
              </div>
              <div className="ed-voice-bar-grid">
                <div className="ed-voice-track-ref">
                  <motion.div
                    className="ed-voice-fill-ref"
                    style={{
                      background: RANK_GRADIENTS[idx % RANK_GRADIENTS.length],
                      boxShadow: `0 0 10px ${RANK_COLORS[idx % RANK_COLORS.length]}52`,
                    }}
                    initial={staticMode ? { width: `${widthPct}%` } : { width: 0 }}
                    animate={{ width: `${widthPct}%` }}
                    transition={{
                      duration: 0.85,
                      delay: 0.34 + idx * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  />
                </div>
                <span
                  className="ed-voice-dur-ref"
                  style={{ color: RANK_COLORS[idx % RANK_COLORS.length] }}
                >
                  {formatMinutesCompact(p.totalSeconds, locale)}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {voice.longestClip && (
        <motion.div className="ed-footnote" {...anim(0.56)}>
          {t(voice.longestClip.mediaType === 'video_message' ? 'slides.voice.longestVideoNoteLabel' : 'slides.voice.longestVoiceLabel')}{' '}
          <SafeName name={voice.longestClip.authorName} blur={blurNames} /> —{' '}
          {formatDuration(voice.longestClip.durationSeconds, locale)} · {formatDate(voice.longestClip.dateKey, locale)}
        </motion.div>
      )}
    </div>
  );
}

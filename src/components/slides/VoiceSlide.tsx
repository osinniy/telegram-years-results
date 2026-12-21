import { motion } from 'framer-motion';
import {
  formatDateRu,
  formatDurationRu,
  formatInt,
  formatMinutesCompact,
  pluralizeRu,
} from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

// Symmetrical expressive audio waveform envelope matching the mockup (25 bars)
const WAVE_BARS: Array<{ h: number; color: string }> = [
  { h: 18, color: '#22E3A1' },
  { h: 42, color: '#20DCA8' },
  { h: 66, color: '#24D6B8' },
  { h: 28, color: '#2CD0C8' },
  { h: 52, color: '#32C8DA' },
  { h: 32, color: '#38BDF8' },
  { h: 74, color: '#3EAFF8' },
  { h: 90, color: '#4B9BF6' },
  { h: 58, color: '#5A89F4' },
  { h: 72, color: '#6A77F2' },
  { h: 44, color: '#7968EE' },
  { h: 22, color: '#865CE9' },
  { h: 36, color: '#9155E4' },
  { h: 86, color: '#9C51DF' },
  { h: 96, color: '#A84FD8' },
  { h: 70, color: '#B64DCE' },
  { h: 48, color: '#C54CC1' },
  { h: 64, color: '#D34CB2' },
  { h: 28, color: '#E04DA0' },
  { h: 56, color: '#E95090' },
  { h: 78, color: '#F05684' },
  { h: 42, color: '#F55F7C' },
  { h: 62, color: '#F96B78' },
  { h: 30, color: '#FB7478' },
  { h: 18, color: '#FC7D7C' },
];

const RANK_BAR_GRADIENTS = [
  'linear-gradient(90deg, #F59E0B 0%, #FDE68A 100%)',
  'linear-gradient(90deg, #EC4899 0%, #FDA4AF 100%)',
  'linear-gradient(90deg, #0EA5E9 0%, #7DD3FC 100%)',
  'linear-gradient(90deg, #7C3AED 0%, #C4B5FD 100%)',
];

function buildVoiceCommentary(totalSeconds: number): string {
  const mins = totalSeconds / 60;
  if (mins >= 420 && mins < 510) {
    return `Почти ${Math.round(mins / 60)} часов. Можно было написать.`;
  }
  if (mins >= 510) {
    return `${formatDurationRu(totalSeconds)} — уже полноценный подкаст-сезон.`;
  }
  if (mins >= 120) {
    const hrs = Math.round(mins / 60);
    return `Почти ${hrs} ${pluralizeRu(hrs, 'час', 'часа', 'часов')}. Можно было написать.`;
  }
  if (mins >= 60) {
    return `${formatDurationRu(totalSeconds)} живого голоса.`;
  }
  return `${formatDurationRu(totalSeconds)} — коротко и без воды.`;
}

export function VoiceSlide({ stats, blurNames, staticMode }: SlideProps) {
  const voice = stats.voice;
  if (!voice) return null;

  const totalMinutes = voice.totalSeconds / 60;
  const showSeconds = totalMinutes < 1;
  const heroValue = showSeconds
    ? Math.round(voice.totalSeconds)
    : totalMinutes >= 10
      ? Math.round(totalMinutes)
      : totalMinutes;
  const heroUnit = showSeconds
    ? `${pluralizeRu(Math.round(voice.totalSeconds), 'секунда', 'секунды', 'секунд')} голосом`
    : `${pluralizeRu(Math.round(totalMinutes), 'минута', 'минуты', 'минут')} голосом`;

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
        <p className="ed-voice-caption">{buildVoiceCommentary(voice.totalSeconds)}</p>
      </motion.header>

      {/* Multi-color vertical spectrum waveform */}
      <div className="ed-wave-block">
        <div className="ed-waveform" aria-hidden="true">
          {WAVE_BARS.map((bar, i) => (
            <motion.span
              key={i}
              className="ed-wave-bar"
              style={{
                background: bar.color,
                height: `${bar.h}%`,
                transformOrigin: 'center',
              }}
              initial={staticMode ? { scaleY: 1, opacity: 1 } : { scaleY: 0.14, opacity: 0.35 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: 0.08 + i * 0.015,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
        </div>

        <motion.div className="ed-voice-breakdown" {...anim(0.24)}>
          <span>
            Голосовые {formatInt(voice.totalVoiceCount)} · {formatMinutesCompact(voice.totalVoiceSeconds)}
          </span>
          <span className="ed-word-dot">·</span>
          <span>
            Кружки {formatInt(voice.totalVideoNoteCount)} · {formatMinutesCompact(voice.totalVideoNoteSeconds)}
          </span>
        </motion.div>
      </div>

      {/* Slim editorial speaker bars */}
      <div className="ed-voice-list">
        {voice.participants.slice(0, 4).map((p, idx) => {
          const widthPct = Math.max(6, (p.totalSeconds / maxPersonSec) * 100);
          return (
            <motion.div className="ed-voice-row" key={p.id} {...anim(0.28 + idx * 0.06)}>
              <div className="ed-voice-row-head">
                <span className="ed-voice-name">
                  <SafeName name={p.name} blur={blurNames} />
                </span>
                <span className="ed-voice-dur">{formatMinutesCompact(p.totalSeconds)}</span>
              </div>
              <div className="ed-voice-track">
                <motion.div
                  className="ed-voice-fill"
                  style={{ background: RANK_BAR_GRADIENTS[idx % RANK_BAR_GRADIENTS.length] }}
                  initial={staticMode ? { width: `${widthPct}%` } : { width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={{
                    duration: 0.85,
                    delay: 0.34 + idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {voice.longestClip && (
        <motion.div className="ed-footnote" {...anim(0.56)}>
          Самый длинный {voice.longestClip.mediaType === 'video_message' ? 'кружок' : 'подкаст'}:{' '}
          <SafeName name={voice.longestClip.authorName} blur={blurNames} /> —{' '}
          {formatDurationRu(voice.longestClip.durationSeconds)} ·{' '}
          {formatDateRu(voice.longestClip.dateKey)}
        </motion.div>
      )}
    </div>
  );
}

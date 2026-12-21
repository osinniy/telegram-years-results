import { motion } from 'framer-motion';
import { Mic, Video } from 'lucide-react';
import { formatDateRu, formatDurationRu, formatInt, formatMinutesCompact } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

const WAVE_HEIGHTS = [22, 40, 66, 35, 84, 52, 92, 60, 74, 38, 88, 56, 46, 78, 34, 68, 94, 48, 62, 28, 54, 40, 70, 32];

export function VoiceSlide({ stats, blurNames, staticMode }: SlideProps) {
  const voice = stats.voice;
  if (!voice) return null;

  const totalMinutes = voice.totalSeconds / 60;
  const voiceShare = voice.totalSeconds > 0 ? voice.totalVoiceSeconds / voice.totalSeconds : 0;
  const maxPersonSec = voice.participants[0]?.totalSeconds ?? 1;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-voice">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-teal">АУДИО</span>
        <span className="slide-kicker-text">Голосовые и кружки</span>
      </motion.div>

      <motion.div className="voice-hero" {...anim(0.08)}>
        <div className="voice-big-num">
          <AnimatedNumber
            value={totalMinutes >= 10 ? Math.round(totalMinutes) : totalMinutes}
            decimals={totalMinutes >= 10 ? 0 : 1}
            staticMode={staticMode}
            duration={1.15}
          />
          <span className="voice-big-unit">мин</span>
        </div>
        <div className="voice-sub">
          {formatDurationRu(voice.totalSeconds)} живого голоса
        </div>
      </motion.div>

      {/* Expressive Equalizer Waveform */}
      <div className="voice-waveform" aria-hidden="true">
        {WAVE_HEIGHTS.map((h, i) => (
          <motion.span
            key={i}
            className="wave-bar"
            initial={staticMode ? { height: `${h}%` } : { height: '14%' }}
            animate={{ height: `${h}%` }}
            transition={{ duration: 0.7, delay: 0.08 + i * 0.018, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </div>

      {/* Split bar: voice vs video notes */}
      <motion.div className="voice-split" {...anim(0.24)}>
        <div className="voice-split-bar">
          <div className="split-voice" style={{ width: `${Math.round(voiceShare * 100)}%` }} />
          <div className="split-circle" style={{ width: `${100 - Math.round(voiceShare * 100)}%` }} />
        </div>
        <div className="voice-split-labels">
          <span>
            <Mic /> Голосовые: {formatInt(voice.totalVoiceCount)} ({formatMinutesCompact(voice.totalVoiceSeconds)})
          </span>
          <span>
            <Video /> Кружки: {formatInt(voice.totalVideoNoteCount)} ({formatMinutesCompact(voice.totalVideoNoteSeconds)})
          </span>
        </div>
      </motion.div>

      {/* Speaker leaderboard */}
      <div className="voice-list">
        {voice.participants.slice(0, 4).map((p, idx) => (
          <motion.div className="voice-row" key={p.id} {...anim(0.32 + idx * 0.06)}>
            <span className="voice-rank">#{idx + 1}</span>
            <div className="voice-row-body">
              <div className="voice-row-head">
                <span className="voice-name">
                  <SafeName name={p.name} blur={blurNames} />
                </span>
                <span className="voice-dur">{formatMinutesCompact(p.totalSeconds)}</span>
              </div>
              <div className="voice-bar-track">
                <motion.div
                  className="voice-bar-fill"
                  style={{ background: p.color }}
                  initial={
                    staticMode
                      ? { width: `${Math.max(8, (p.totalSeconds / maxPersonSec) * 100)}%` }
                      : { width: 0 }
                  }
                  animate={{ width: `${Math.max(8, (p.totalSeconds / maxPersonSec) * 100)}%` }}
                  transition={{ duration: 0.85, delay: 0.36 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {voice.longestClip && (
        <motion.div className="longest-clip-pill" {...anim(0.6)}>
          Самый длинный {voice.longestClip.mediaType === 'video_message' ? 'кружок' : 'подкаст'}:{' '}
          <strong>
            <SafeName name={voice.longestClip.authorName} blur={blurNames} />
          </strong>{' '}
          — {formatDurationRu(voice.longestClip.durationSeconds)} ({formatDateRu(voice.longestClip.dateKey)})
        </motion.div>
      )}
    </div>
  );
}

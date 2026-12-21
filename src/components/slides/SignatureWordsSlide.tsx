import { motion } from 'framer-motion';
import { formatInt } from '../../utils/format';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

// Vivid editorial accent sequence matching the mockup harmony
const WORD_ACCENTS = [
  '#F5B942', // warm amber
  '#38D996', // emerald mint
  '#FB6E88', // coral rose
  '#38BDF8', // sky cyan
  '#A78BFA', // soft violet
  '#FB923C', // tangerine
];

export function SignatureWordsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const groups = stats.signatureWords.slice(0, 6);
  if (groups.length === 0) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="ed-slide ed-words">
      <motion.header className="ed-words-header" {...anim(0.02)}>
        <h2 className="ed-words-title">Фирменные слова</h2>
        <p className="ed-words-subtitle">Словарь, который вас выдаёт</p>
      </motion.header>

      <div className="ed-words-list">
        {groups.map((person, idx) => {
          const accent = WORD_ACCENTS[idx % WORD_ACCENTS.length];
          const primary = person.words[0];
          const secondary = person.words.slice(1, 3);
          const isLongPrimary = (primary?.word.length ?? 0) >= 12;

          return (
            <motion.div
              className={`ed-word-row ${idx < groups.length - 1 ? 'has-divider' : ''}`}
              key={person.id}
              {...anim(0.1 + idx * 0.06)}
            >
              <div className="ed-word-author">
                <SafeName name={person.name} blur={blurNames} />
              </div>

              {primary && (
                <div className="ed-word-primary-line">
                  <span
                    className={`ed-word-primary ${isLongPrimary ? 'is-long' : ''}`}
                    style={{ color: accent }}
                  >
                    {primary.word}
                  </span>
                  <span className="ed-word-primary-count">{formatInt(primary.count)}</span>
                </div>
              )}

              {secondary.length > 0 && (
                <div className="ed-word-secondary">
                  {secondary.map((w, wi) => (
                    <span key={w.word} className="ed-word-sec-item">
                      {wi > 0 && <span className="ed-word-dot"> · </span>}
                      <span className="ed-word-sec-text">{w.word}</span>{' '}
                      <span className="ed-word-sec-count">{formatInt(w.count)}</span>
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <motion.div className="ed-footnote" {...anim(0.5)}>
        Без пересланных · слова, которые участник пишет заметно чаще остальных
      </motion.div>
    </div>
  );
}

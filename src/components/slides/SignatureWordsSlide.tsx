import { motion } from 'framer-motion';
import { formatInt } from '../../utils/format';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function SignatureWordsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const groups = stats.signatureWords.slice(0, 6);
  if (groups.length === 0) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="ed-slide ed-words-alt">
      {/* Header WITHOUT "СЛОВАРЬ" badge */}
      <motion.header className="ed-words-alt-header" {...anim(0.02)}>
        <h2 className="ed-words-alt-title">
          Фирменные
          <br />
          слова года
        </h2>
        <p className="ed-words-alt-sub">Только свои словечки</p>
      </motion.header>

      <div className="ed-words-alt-list">
        {groups.map((person, idx) => {
          const isLeft = idx % 2 === 0;
          const primary = person.words[0];
          const secondary = person.words.slice(1, 3);
          const isLong = (primary?.word.length ?? 0) >= 12;

          return (
            <motion.div
              key={person.id}
              className={`ed-words-alt-band ${isLeft ? 'align-left' : 'align-right'}`}
              {...anim(0.1 + idx * 0.06)}
            >
              <div className="ed-words-alt-name" style={{ color: person.color }}>
                <SafeName name={person.name} blur={blurNames} />
              </div>

              <div className="ed-words-alt-line">
                {primary && (
                  <span
                    className={`ed-word-pill-hero ${isLong ? 'is-long' : ''}`}
                    style={{ background: person.color, color: '#07070d' }}
                  >
                    <span className="ed-word-pill-text">{primary.word}</span>
                    <em className="ed-word-pill-count">{formatInt(primary.count)}</em>
                  </span>
                )}

                {secondary.length > 0 && (
                  <span className="ed-words-alt-rest">
                    {secondary.map((w, wi) => (
                      <span key={w.word} className="ed-words-alt-plain">
                        {wi > 0 && <span className="ed-words-alt-dot"> · </span>}
                        <span className="ed-words-alt-plain-word">{w.word}</span>{' '}
                        <span className="ed-words-alt-plain-num">{formatInt(w.count)}</span>
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.div className="ed-footnote" {...anim(0.5)}>
        Слова, которые участник пишет заметно чаще остальных · без пересланных
      </motion.div>
    </div>
  );
}

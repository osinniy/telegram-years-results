import { motion } from 'framer-motion';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function SignatureWordsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const groups = stats.signatureWords.slice(0, 6);
  if (groups.length === 0) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, x: -16 },
          animate: { opacity: 1, x: 0 },
          transition: { duration: 0.52, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-words">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-cyan">СЛОВАРЬ</span>
        <span className="slide-kicker-text">Только свои словечки</span>
      </motion.div>

      <motion.h2 className="slide-headline" {...anim(0.08)}>
        Фирменные
        <br />
        слова года
      </motion.h2>

      <div className="words-poster">
        {groups.map((person, idx) => (
          <motion.div
            className="words-person-band"
            key={person.id}
            {...anim(0.16 + idx * 0.065)}
            style={{
              alignSelf: idx % 2 === 0 ? 'flex-start' : 'flex-end',
              textAlign: idx % 2 === 0 ? 'left' : 'right',
            }}
          >
            <div className="words-person-name" style={{ color: person.color }}>
              <SafeName name={person.name} blur={blurNames} />
            </div>
            <div
              className="words-tokens"
              style={{ justifyContent: idx % 2 === 0 ? 'flex-start' : 'flex-end' }}
            >
              {person.words.slice(0, 3).map((w, wi) => (
                <span
                  key={w.word}
                  className={wi === 0 ? 'word-chip hero' : 'word-chip'}
                  style={
                    wi === 0
                      ? { background: person.color, color: '#07070d' }
                      : { borderColor: `${person.color}55` }
                  }
                >
                  {w.word}
                  <em className="word-count">{w.count}</em>
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div className="slide-footnote" {...anim(0.62)}>
        Слова, которые участник пишет заметно чаще остальных · без пересланных
      </motion.div>
    </div>
  );
}

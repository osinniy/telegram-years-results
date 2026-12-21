import { motion } from 'framer-motion';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function AwardsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const awards = stats.awards.slice(0, 7);
  if (awards.length === 0) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, x: -16 },
          animate: { opacity: 1, x: 0 },
          transition: { duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-awards">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-gold">НОМИНАЦИИ</span>
        <span className="slide-kicker-text">Звания {stats.year}</span>
      </motion.div>

      <motion.h2 className="slide-headline" {...anim(0.08)}>
        Кто кем стал
        <br />в этом чате
      </motion.h2>

      <div className="awards-ribbon-list">
        {awards.map((award, idx) => (
          <motion.div className="award-ribbon" key={award.id} {...anim(0.14 + idx * 0.055)}>
            <div
              className="award-medal"
              style={{ background: `${award.accent}22`, borderColor: `${award.accent}66` }}
            >
              <span>{award.emoji}</span>
            </div>
            <div className="award-content">
              <div className="award-top-line">
                <span className="award-title">{award.title}</span>
                <span className="award-winner" style={{ color: award.color }}>
                  <SafeName name={award.participantName} blur={blurNames} />
                </span>
              </div>
              <div className="award-reason">{award.subtitle}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

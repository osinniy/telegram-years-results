import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatInt } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function TopParticipantsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const top = stats.participants.slice(0, 6);
  const leader = top[0];
  const rest = top.slice(1);
  const maxCount = leader?.messageCount ?? 1;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-top">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-coral">{t('slides.top.pill', { formattedCount: formatInt(top.length, locale) })}</span>
        <span className="slide-kicker-text">{t('slides.top.kicker')}</span>
      </motion.div>

      {leader && (
        <motion.div className="top-leader" {...anim(0.1)}>
          <div className="top-leader-badge">
            <Crown />
            <span>№1</span>
          </div>
          <div className="top-leader-name">
            <SafeName name={leader.displayName} blur={blurNames} />
          </div>
          <div className="top-leader-stats">
            <span className="top-leader-pct">
              <AnimatedNumber
                value={Math.round(leader.share * 100)}
                suffix="%"
                staticMode={staticMode}
                duration={1}
              />
            </span>
            <span className="top-leader-count">
              <AnimatedNumber value={leader.messageCount} staticMode={staticMode} duration={1} />{' '}
              {t('units.messages', { count: leader.messageCount })}
            </span>
          </div>
          <div className="top-leader-bar-track">
            <motion.div
              className="top-leader-bar-fill"
              style={{ background: leader.color }}
              initial={staticMode ? { width: '100%' } : { width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </motion.div>
      )}

      <div className="top-list">
        {rest.map((p, idx) => {
          const pctWidth = Math.max(8, (p.messageCount / maxCount) * 100);
          return (
            <motion.div className="top-row" key={p.id} {...anim(0.22 + idx * 0.06)}>
              <div className="top-row-head">
                <span className="top-rank">0{idx + 2}</span>
                <span className="top-name">
                  <SafeName name={p.displayName} blur={blurNames} />
                </span>
                <span className="top-num">{formatInt(p.messageCount, locale)}</span>
                <span className="top-pct">{Math.round(p.share * 100)}%</span>
              </div>
              <div className="top-bar-track">
                <motion.div
                  className="top-bar-fill"
                  style={{ background: p.color }}
                  initial={staticMode ? { width: `${pctWidth}%` } : { width: 0 }}
                  animate={{ width: `${pctWidth}%` }}
                  transition={{
                    duration: 0.85,
                    delay: 0.3 + idx * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {stats.participants.length > top.length && (
        <motion.div className="slide-footnote" {...anim(0.65)}>
          {t('slides.top.andMore', { count: stats.participants.length - top.length, formattedCount: formatInt(stats.participants.length - top.length, locale) })}
        </motion.div>
      )}
    </div>
  );
}

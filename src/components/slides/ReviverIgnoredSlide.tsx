import { motion } from 'framer-motion';
import { Ghost, Zap } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatInt } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function ReviverIgnoredSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const data = stats.reviverIgnored;
  if (!data) return null;

  const topReviver = data.revivers[0] ?? null;
  const topIgnored = data.ignored[0] ?? null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-reviver">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-lime">{t('slides.reviver.pill')}</span>
        <span className="slide-kicker-text">{t('slides.reviver.kicker', { hours: data.silenceThresholdHours })}</span>
      </motion.div>

      <div className="duel-stack">
        {topReviver && (
          <motion.div className="duel-panel revive" {...anim(0.1)}>
            <div className="duel-tag">
              <Zap /> {t('slides.reviver.reviverTag')}
            </div>
            <div className="duel-name">
              <SafeName name={topReviver.name} blur={blurNames} />
            </div>
            <div className="duel-number">
              <AnimatedNumber value={topReviver.revivals} staticMode={staticMode} duration={1.0} />
              <span>
                {t('slides.reviver.revivalsUnit', { count: topReviver.revivals })}
              </span>
            </div>
            <div className="duel-sub">
              <Trans i18nKey="slides.reviver.gapRecord" parent={null} components={{ strong: <strong /> }} values={{ formattedHours: formatInt(topReviver.longestGapHours, locale) }} />
            </div>
            {data.revivers.length > 1 && (
              <div className="duel-runners">
                {data.revivers.slice(1, 3).map((r) => (
                  <span className="duel-runner-chip" key={r.id}>
                    <SafeName name={r.name} blur={blurNames} /> · {formatInt(r.revivals, locale)}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}

        <div className="duel-divider">
          <span>VS</span>
        </div>

        {topIgnored && (
          <motion.div className="duel-panel ignore" {...anim(0.28)}>
            <div className="duel-tag">
              <Ghost /> {t('slides.reviver.ignoredTag')}
            </div>
            <div className="duel-name">
              <SafeName name={topIgnored.name} blur={blurNames} />
            </div>
            <div className="duel-number">
              <AnimatedNumber
                value={Math.round(topIgnored.ignoredRate * 100)}
                suffix="%"
                staticMode={staticMode}
                duration={1.0}
              />
              <span>
                {t('slides.reviver.ignoredStat', { formattedIgnored: formatInt(topIgnored.ignoredCount, locale), formattedEligible: formatInt(topIgnored.eligibleCount, locale) })}
              </span>
            </div>
            {data.ignored.length > 1 && (
              <div className="duel-runners">
                {data.ignored.slice(1, 3).map((r) => (
                  <span className="duel-runner-chip muted" key={r.id}>
                    <SafeName name={r.name} blur={blurNames} /> · {Math.round(r.ignoredRate * 100)}%
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <motion.div className="slide-footnote" {...anim(0.46)}>
        {t('slides.reviver.footnote', { formattedTotal: formatInt(data.totalSilences, locale), threshold: data.silenceThresholdHours })}
      </motion.div>
    </div>
  );
}

import { motion } from 'framer-motion';
import { Ghost, Zap } from 'lucide-react';
import { formatInt, pluralizeRu } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function ReviverIgnoredSlide({ stats, blurNames, staticMode }: SlideProps) {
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
        <span className="slide-pill accent-lime">ТИШИНА</span>
        <span className="slide-kicker-text">Паузы от {data.silenceThresholdHours} часов</span>
      </motion.div>

      <div className="duel-stack">
        {topReviver && (
          <motion.div className="duel-panel revive" {...anim(0.1)}>
            <div className="duel-tag">
              <Zap /> Оживляет чат
            </div>
            <div className="duel-name">
              <SafeName name={topReviver.name} blur={blurNames} />
            </div>
            <div className="duel-number">
              <AnimatedNumber value={topReviver.revivals} staticMode={staticMode} duration={1.0} />
              <span>
                {pluralizeRu(
                  topReviver.revivals,
                  'выход из тишины',
                  'выхода из тишины',
                  'выходов из тишины'
                )}
              </span>
            </div>
            <div className="duel-sub">
              Рекорд паузы: <strong>{formatInt(topReviver.longestGapHours)} ч</strong> молчания
            </div>
            {data.revivers.length > 1 && (
              <div className="duel-runners">
                {data.revivers.slice(1, 3).map((r) => (
                  <span className="duel-runner-chip" key={r.id}>
                    <SafeName name={r.name} blur={blurNames} /> · {r.revivals}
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
              <Ghost /> Чаще всех игнорят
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
                сообщений остались в тишине ({formatInt(topIgnored.ignoredCount)} из{' '}
                {formatInt(topIgnored.eligibleCount)})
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
        Всего {formatInt(data.totalSilences)} длинных пауз ({data.silenceThresholdHours}+ ч без сообщений)
      </motion.div>
    </div>
  );
}

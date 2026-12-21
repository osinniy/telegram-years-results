import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import type { WrappedStats } from '../../types/stats';
import { formatInt, pluralizeRu } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';

export interface SlideProps {
  stats: WrappedStats;
  blurNames: boolean;
  staticMode?: boolean;
}

export function TotalSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { totals, chatName, year } = stats;
  const wordLabel = pluralizeRu(totals.totalWords, 'слово', 'слова', 'слов');
  const msgLabel = pluralizeRu(totals.totalMessages, 'сообщение', 'сообщения', 'сообщений');

  const fade = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-total">
      {/* Decorative orbital arcs */}
      <svg className="total-orbit" viewBox="0 0 400 400" aria-hidden="true">
        <circle cx="310" cy="110" r="145" fill="none" stroke="rgba(0,229,163,0.16)" strokeWidth="1.2" />
        <circle cx="310" cy="110" r="205" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="1" strokeDasharray="6 10" />
        <circle cx="70" cy="340" r="130" fill="none" stroke="rgba(0,229,163,0.10)" strokeWidth="1" />
      </svg>

      <motion.div className="slide-kicker" {...fade(0.02)}>
        <span className="slide-pill accent-emerald">{year}</span>
        <span className="slide-chat-label">
          <SafeName name={chatName} blur={blurNames} />
        </span>
      </motion.div>

      <div className="total-hero">
        <motion.p className="slide-eyebrow" {...fade(0.08)}>
          За этот год вы написали
        </motion.p>
        <motion.div className="total-big-number" {...fade(0.14)}>
          <AnimatedNumber value={totals.totalMessages} staticMode={staticMode} duration={1.15} />
        </motion.div>
        <motion.div className="total-unit" {...fade(0.22)}>
          {msgLabel}
        </motion.div>
      </div>

      <motion.div className="total-metrics-strip" {...fade(0.32)}>
        <div className="total-metric">
          <span className="total-metric-val">
            <AnimatedNumber value={totals.totalWords} staticMode={staticMode} duration={1.0} />
          </span>
          <span className="total-metric-lbl">{wordLabel}</span>
        </div>
        <div className="total-metric-divider" />
        <div className="total-metric">
          <span className="total-metric-val">
            <AnimatedNumber value={totals.activeDays} staticMode={staticMode} duration={0.9} />
            <span className="total-metric-sub">/{totals.totalDaysInYear}</span>
          </span>
          <span className="total-metric-lbl">дней в эфире</span>
        </div>
        <div className="total-metric-divider" />
        <div className="total-metric">
          <span className="total-metric-val">
            <AnimatedNumber
              value={totals.avgPerActiveDay}
              decimals={totals.avgPerActiveDay >= 100 ? 0 : 1}
              staticMode={staticMode}
              duration={0.9}
            />
          </span>
          <span className="total-metric-lbl">в среднем/день</span>
        </div>
      </motion.div>

      <motion.div className="total-comparison-banner" {...fade(0.42)}>
        <div className="comparison-icon">
          <BookOpen strokeWidth={2.2} />
        </div>
        <div className="comparison-body">
          <div className="comparison-lead">
            {totals.comparison.unit === 'times' ? (
              <>
                Это как <strong>{totals.comparison.count.toLocaleString('ru-RU')}×</strong>{' '}
                {totals.comparison.label}
              </>
            ) : (
              <>
                Примерно <strong>{formatInt(totals.comparison.count)}</strong>{' '}
                {totals.comparison.label}
              </>
            )}
          </div>
          <div className="comparison-sub">
            {totals.comparison.author} · ~{formatInt(totals.pagesEquivalent)}{' '}
            {pluralizeRu(totals.pagesEquivalent, 'страница', 'страницы', 'страниц')}
          </div>
        </div>
      </motion.div>

      {totals.forwardedMessages > 0 && (
        <motion.div className="slide-footnote" {...fade(0.5)}>
          {formatInt(totals.forwardedMessages)}{' '}
          {pluralizeRu(totals.forwardedMessages, 'пересланное', 'пересланных', 'пересланных')}{' '}
          не учтено в статистике слов
        </motion.div>
      )}
    </div>
  );
}

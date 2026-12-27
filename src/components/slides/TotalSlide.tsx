import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import type { WrappedStats } from '../../types/stats';
import { useTranslation } from 'react-i18next';
import type { SupportedLocale } from '../../i18n/locale';
import { formatInt, pluralizeRu } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';

export interface SlideProps {
  stats: WrappedStats;
  blurNames: boolean;
  staticMode?: boolean;
}

export function TotalSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = i18n.language === 'en' ? 'en' : 'ru';
  const { totals, chatName, year } = stats;
  const book = totals.comparison.bookId;
  const bookLabel = t(`books.${book}.label`);
  const bookAuthor = t(`books.${book}.author`);
  const wordLabel = pluralizeRu(totals.totalWords, 'слово', 'слова', 'слов');
  const msgLabel = pluralizeRu(totals.totalMessages, 'сообщение', 'сообщения', 'сообщений');

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="ed-slide ed-total">
      {/* Subtle orbital arcs from reference */}
      <svg className="ed-total-orbit" viewBox="0 0 400 710" aria-hidden="true">
        <circle cx="320" cy="180" r="155" fill="none" stroke="rgba(52,211,153,0.09)" strokeWidth="1" />
        <circle cx="320" cy="180" r="220" fill="none" stroke="rgba(56,189,248,0.07)" strokeWidth="1" strokeDasharray="5 9" />
        <circle cx="80" cy="520" r="150" fill="none" stroke="rgba(52,211,153,0.07)" strokeWidth="1" />
      </svg>

      {/* Clean header without pill badge */}
      <motion.header className="ed-total-header" {...anim(0.02)}>
        <span className="ed-total-year">{year}</span>
        <span className="ed-total-chat">
          <SafeName name={chatName} blur={blurNames} />
        </span>
      </motion.header>

      <div className="ed-total-hero">
        <motion.p className="ed-eyebrow" {...anim(0.08)}>
          За этот год вы написали
        </motion.p>
        <motion.div className="ed-total-num" {...anim(0.14)}>
          <AnimatedNumber value={totals.totalMessages} staticMode={staticMode} duration={1.1} />
        </motion.div>
        <motion.div className="ed-total-unit" {...anim(0.2)}>
          {msgLabel}
        </motion.div>
      </div>

      <div className="ed-total-footer">
        <motion.div className="ed-metrics-row" {...anim(0.3)}>
          <div className="ed-metric">
            <span className="ed-metric-val">
              <AnimatedNumber value={totals.totalWords} staticMode={staticMode} duration={0.95} />
            </span>
            <span className="ed-metric-lbl">{wordLabel}</span>
          </div>
          <div className="ed-metric-vdiv" aria-hidden="true" />
          <div className="ed-metric">
            <span className="ed-metric-val">
              <AnimatedNumber value={totals.activeDays} staticMode={staticMode} duration={0.85} />
              <span className="ed-metric-sub">/{totals.totalDaysInYear}</span>
            </span>
            <span className="ed-metric-lbl">дней в эфире</span>
          </div>
          <div className="ed-metric-vdiv" aria-hidden="true" />
          <div className="ed-metric">
            <span className="ed-metric-val">
              <AnimatedNumber
                value={totals.avgPerActiveDay}
                decimals={totals.avgPerActiveDay >= 100 ? 0 : 1}
                staticMode={staticMode}
                duration={0.85}
              />
            </span>
            <span className="ed-metric-lbl">в среднем/день</span>
          </div>
        </motion.div>

        <motion.div className="ed-comparison-inline" {...anim(0.4)}>
          <BookOpen className="ed-comparison-book" strokeWidth={1.9} />
          <div className="ed-comparison">
            <div className="ed-comparison-lead">
              {totals.comparison.unit === 'times' ? (
                <>{t('slides.total.comparisonTimes', { formattedRatio: totals.comparison.count.toLocaleString(locale), book: bookLabel })}</>
              ) : (
                <>{t('slides.total.comparisonPagesSentence', { count: totals.comparison.count, formattedCount: formatInt(totals.comparison.count, locale) })}</>
              )}
            </div>
            <div className="ed-comparison-sub">
              {t('slides.total.pagesEquivalentLine', { count: totals.pagesEquivalent, author: bookAuthor, formattedPages: formatInt(totals.pagesEquivalent, locale) })}
            </div>
          </div>
        </motion.div>

        {totals.forwardedMessages > 0 && (
          <motion.div className="ed-footnote" {...anim(0.48)}>
            {formatInt(totals.forwardedMessages)}{' '}
            {pluralizeRu(totals.forwardedMessages, 'пересланное', 'пересланных', 'пересланных')}{' '}
            не учтено в статистике слов
          </motion.div>
        )}
      </div>
    </div>
  );
}

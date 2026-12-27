import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { SupportedLocale } from '../../i18n/locale';
import { formatDateRu, formatInt, formatMinutesCompact, MONTHS_SHORT, pluralizeRu } from '../../utils/format';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function SummarySlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = i18n.language === 'en' ? 'en' : 'ru';
  const { totals, chatName, year, participants, calendar, voice, media, hours } = stats;
  const book = totals.comparison.bookId;
  const bookLabel = t(`books.${book}.label`);
  const top3 = participants.slice(0, 3);

  // 12-month sparkline bars computed strictly from real calendar days
  const monthTotals = new Array<number>(12).fill(0);
  if (calendar) {
    for (const d of calendar.days) monthTotals[d.month - 1] += d.count;
  }
  const maxMonth = Math.max(1, ...monthTotals);

  const highlights: Array<{ label: string; value: string; blur?: boolean }> = [];
  if (calendar) {
    highlights.push({
      label: 'Безумный день',
      value: `${formatDateRu(calendar.craziestDay.dateKey)} · ${formatInt(calendar.craziestDay.count)}`,
    });
  }
  if (voice) {
    highlights.push({
      label: 'Голосом и кружками',
      value: formatMinutesCompact(voice.totalSeconds),
    });
  }
  if (media && media.topReactions.length > 0) {
    highlights.push({
      label: 'Главная реакция',
      value: `${media.topReactions[0].emoji} ${formatInt(media.topReactions[0].count)}`,
    });
  }
  if (hours?.nightOwl) {
    highlights.push({
      label: 'Полуночник',
      value: hours.nightOwl.name,
      blur: blurNames,
    });
  }

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-summary">
      <motion.div className="summary-top-bar" {...anim(0.02)}>
        <span className="summary-year-stamp">WRAPPED {year}</span>
        <span className="summary-local-badge">100% ЛОКАЛЬНО</span>
      </motion.div>

      <motion.h2 className="summary-chat-title" {...anim(0.08)}>
        <SafeName name={chatName} blur={blurNames} />
      </motion.h2>

      <motion.div className="summary-hero-card" {...anim(0.14)}>
        <div className="summary-hero-num">{formatInt(totals.totalMessages)}</div>
        <div className="summary-hero-caption">
          {pluralizeRu(totals.totalMessages, 'сообщение', 'сообщения', 'сообщений')} ·{' '}
          {formatInt(totals.totalWords)} {pluralizeRu(totals.totalWords, 'слово', 'слова', 'слов')} ·{' '}
          {formatInt(totals.activeDays)} дн.
        </div>

        {calendar && (
          <div className="summary-sparkline" aria-hidden="true">
            {monthTotals.map((val, i) => (
              <div className="spark-col" key={i}>
                <div className="spark-bar-wrap">
                  <div
                    className="spark-bar"
                    style={{ height: `${Math.max(8, (val / maxMonth) * 100)}%` }}
                  />
                </div>
                <span className="spark-label">{MONTHS_SHORT[i][0].toUpperCase()}</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {top3.length > 0 && (
        <motion.div className="summary-top3" {...anim(0.24)}>
          <div className="summary-section-label">ТОП УЧАСТНИКОВ</div>
          <div className="summary-podium-list">
            {top3.map((p, idx) => (
              <div className="summary-podium-row" key={p.id}>
                <span className="summary-rank" style={{ color: p.color }}>
                  0{idx + 1}
                </span>
                <span className="summary-name">
                  <SafeName name={p.displayName} blur={blurNames} />
                </span>
                <span className="summary-count">{formatInt(p.messageCount)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {highlights.length > 0 && (
        <motion.div className="summary-highlights" {...anim(0.32)}>
          {highlights.slice(0, 4).map((h) => (
            <div className="summary-hl-item" key={h.label}>
              <span className="summary-hl-label">{h.label}</span>
              <span className="summary-hl-val">
                {h.blur ? <SafeName name={h.value} blur={true} /> : h.value}
              </span>
            </div>
          ))}
        </motion.div>
      )}

      <motion.div className="summary-footer" {...anim(0.4)}>
        <span>Итоги года чата · {year}</span>
        <span>
          {totals.comparison.unit === 'times'
            ? t('slides.summary.footerComparisonTimes', { formattedRatio: totals.comparison.count.toLocaleString(locale), book: bookLabel })
            : t('slides.summary.footerPagesAbbr', { formattedPages: formatInt(totals.pagesEquivalent, locale) })}
        </span>
      </motion.div>
    </div>
  );
}

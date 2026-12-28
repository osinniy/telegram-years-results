import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatDate, formatInt, formatMonthShort } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

function getHeatColor(count: number, max: number): string {
  if (count <= 0) return 'rgba(255, 255, 255, 0.07)';
  const ratio = count / Math.max(1, max);
  if (ratio >= 0.72) return '#FACC15';
  if (ratio >= 0.42) return '#C0FF38';
  if (ratio >= 0.2) return '#7CE83A';
  if (ratio >= 0.08) return '#3E9B2E';
  return '#1F4F24';
}

export function CalendarSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const cal = stats.calendar;
  if (!cal) return null;

  // Build 12 monthly rows or classic 7-row × 53-week horizontal grid (super crisp on 9:16!)
  const firstDate = new Date(Date.UTC(cal.year, 0, 1));
  const startDow = (firstDate.getUTCDay() + 6) % 7; // Mon=0..Sun=6
  const cells: Array<{ x: number; y: number; count: number; isPeak: boolean; dateKey: string }> = [];
  const monthCols: Array<{ col: number; label: string }> = [];
  let prevMonth = -1;

  for (let i = 0; i < cal.days.length; i++) {
    const day = cal.days[i];
    const absIdx = startDow + i;
    const col = Math.floor(absIdx / 7);
    const row = absIdx % 7;
    if (day.month !== prevMonth) {
      monthCols.push({ col, label: formatMonthShort(day.month - 1, locale) });
      prevMonth = day.month;
    }
    cells.push({
      x: col,
      y: row,
      count: day.count,
      isPeak: day.dateKey === cal.craziestDay.dateKey,
      dateKey: day.dateKey,
    });
  }

  // Group into 12 months × up to 31 compact vertical dot bars? Actually 26x14 (two halves) OR classic 53x7 is super legible!
  // Let's check width: 53 cols * 6 + 52 * 1.2 = 380px -> ultra crisp inside SVG viewBox 380x88!
  const cellSize = 5.4;
  const gap = 1.6;
  const colsCount = Math.ceil((startDow + cal.days.length) / 7);
  const svgW = colsCount * (cellSize + gap);
  const svgH = 7 * (cellSize + gap) + 18;

  // Also calculate monthly totals for a crisp seasonal insight!
  const monthTotals = new Array<number>(12).fill(0);
  for (const d of cal.days) monthTotals[d.month - 1] += d.count;
  let peakMonthIdx = 0;
  for (let m = 1; m < 12; m++) {
    if (monthTotals[m] > monthTotals[peakMonthIdx]) peakMonthIdx = m;
  }

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  // Scale non-peak colors against 95th percentile so one crazy spike doesn't flatten the whole year!
  const nonZero = cal.days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const p95 = nonZero[Math.floor(nonZero.length * 0.95)] ?? cal.maxCount;

  return (
    <div className="slide slide-calendar">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-lime">{t('slides.calendar.pill', { year: cal.year })}</span>
        <span className="slide-kicker-text">{t('slides.calendar.kicker')}</span>
      </motion.div>

      <motion.h2 className="slide-headline" {...anim(0.08)}>
        {t('slides.calendar.headlineLine1')}
        <br />
        {t('slides.calendar.headlineLine2')}
      </motion.h2>

      <motion.div className="crazy-day-card" {...anim(0.16)}>
        <div className="crazy-day-date">
          <Flame className="crazy-flame" />
          <span>{formatDate(cal.craziestDay.dateKey, locale)}</span>
        </div>
        <div className="crazy-day-num">
          <AnimatedNumber value={cal.craziestDay.count} staticMode={staticMode} duration={1.1} />
          <span className="crazy-day-unit">
            {t('units.messages', { count: cal.craziestDay.count })}
          </span>
        </div>
        <div className="crazy-day-meta">
          <Trans
            i18nKey="slides.calendar.crazyDayMeta"
            parent={null}
            components={{ strong: <strong /> }}
            values={{ formattedMultiplier: cal.craziestDay.multiplier.toLocaleString(locale) }}
          />
          {cal.craziestDay.topAuthorName && (
            <>
              {' · '}{t('slides.calendar.crazyDayTopAuthorLabel')}{' '}
              <strong>
                <SafeName name={cal.craziestDay.topAuthorName} blur={blurNames} />
              </strong>{' '}
              ({formatInt(cal.craziestDay.topAuthorCount, locale)})
            </>
          )}
        </div>
      </motion.div>

      <motion.div className="heatmap-wrap" {...anim(0.28)}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="heatmap-svg" role="img" aria-label={t('slides.calendar.heatmapAria')}>
          {monthCols.map((m, idx) =>
            idx % 2 === 0 ? (
              <text
                key={`${m.label}-${m.col}`}
                x={m.col * (cellSize + gap)}
                y={10}
                fill="rgba(255,255,255,0.58)"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                {m.label}
              </text>
            ) : null
          )}
          {cells.map((c) => (
            <rect
              key={c.dateKey}
              x={c.x * (cellSize + gap)}
              y={16 + c.y * (cellSize + gap)}
              width={cellSize}
              height={cellSize}
              rx={1.3}
              fill={c.isPeak ? '#FFFFFF' : getHeatColor(c.count, Math.max(1, p95))}
              stroke={c.isPeak ? '#FACC15' : 'none'}
              strokeWidth={c.isPeak ? 1.2 : 0}
            />
          ))}
        </svg>
      </motion.div>

      <motion.div className="calendar-footer-row" {...anim(0.4)}>
        <div className="calendar-stat-pill">
          <span className="calendar-stat-val">
            <AnimatedNumber value={cal.longestStreakDays} staticMode={staticMode} duration={0.85} />
          </span>
          <span className="calendar-stat-lbl">
            {t('slides.calendar.streakUnit', { count: cal.longestStreakDays })}
            {cal.streakStart && cal.streakEnd ? ` · ${formatDate(cal.streakStart, locale)}` : ''}
          </span>
        </div>
        <div className="calendar-stat-pill">
          <span className="calendar-stat-val">{formatMonthShort(peakMonthIdx, locale).toUpperCase()}</span>
          <span className="calendar-stat-lbl">
            {t('slides.calendar.peakYear', { formattedCount: formatInt(monthTotals[peakMonthIdx], locale) })}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatInt } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

function padHour(h: number): string {
  return `${h < 10 ? '0' : ''}${h}:00`;
}

export function HoursSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const hours = stats.hours;
  if (!hours) return null;

  const maxH = Math.max(1, ...hours.countsByHour);
  const cx = 160;
  const cy = 160;
  const innerR = 52;
  const maxBar = 82;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-hours">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-violet">{t('slides.hours.pill')}</span>
        <span className="slide-kicker-text">{t('slides.hours.kicker')}</span>
      </motion.div>

      <motion.div className="hours-headline-row" {...anim(0.08)}>
        <div>
          <p className="slide-eyebrow">{t('slides.hours.peakHourLabel')}</p>
          <div className="hours-peak-time">
            {padHour(hours.peakHour)}
          </div>
        </div>
        <div className="hours-peak-count">
          <AnimatedNumber value={hours.countsByHour[hours.peakHour]} staticMode={staticMode} />
          <span>{t('slides.hours.peakCountAbbr')}</span>
        </div>
      </motion.div>

      {/* 24-hour Polar Radial Clock */}
      <motion.div className="hours-clock-wrap" {...anim(0.16)}>
        <svg viewBox="0 0 320 320" className="hours-clock-svg" role="img" aria-label={t('slides.hours.clockAria')}>
          {/* Concentric rings */}
          <circle cx={cx} cy={cy} r={innerR} fill="rgba(167,139,250,0.08)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={innerR + maxBar * 0.5} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx={cx} cy={cy} r={innerR + maxBar} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          {hours.countsByHour.map((count, h) => {
            const angleDeg = h * 15 - 90;
            const angleRad = (angleDeg * Math.PI) / 180;
            const len = Math.max(6, (count / maxH) * maxBar);
            const x1 = cx + Math.cos(angleRad) * (innerR + 4);
            const y1 = cy + Math.sin(angleRad) * (innerR + 4);
            const x2 = cx + Math.cos(angleRad) * (innerR + 4 + len);
            const y2 = cy + Math.sin(angleRad) * (innerR + 4 + len);
            const isPeak = h === hours.peakHour;
            const isNight = h <= 5;
            const isMorning = h >= 6 && h <= 10;
            const color = isPeak
              ? '#FFFFFF'
              : isNight
                ? '#A78BFA'
                : isMorning
                  ? '#FFB703'
                  : '#38BDF8';

            return (
              <line
                key={h}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={isPeak ? 10 : 7.5}
                strokeLinecap="round"
                opacity={isPeak ? 1 : 0.82}
              />
            );
          })}

          {/* Clock labels */}
          {[
            { h: '00', x: cx, y: 15 },
            { h: '06', x: 304, y: cy + 5 },
            { h: '12', x: cx, y: 313 },
            { h: '18', x: 16, y: cy + 5 },
          ].map((lbl) => (
            <text
              key={lbl.h}
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              fill="rgba(255,255,255,0.65)"
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {lbl.h}
            </text>
          ))}

          {/* Center readout */}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontFamily="Unbounded, sans-serif"
            fontWeight="800"
          >
            {Math.round((hours.nightShare + hours.eveningShare) * 100)}%
          </text>
          <text
            x={cx}
            y={cy + 15}
            textAnchor="middle"
            fill="rgba(255,255,255,0.62)"
            fontSize="9.5"
            fontFamily="Manrope, sans-serif"
            fontWeight="600"
          >
            {t('slides.hours.after18')}
          </text>
        </svg>
      </motion.div>

      <motion.div className="hours-duo" {...anim(0.32)}>
        {hours.nightOwl && (
          <div className="chrono-pill owl">
            <div className="chrono-icon">
              <Moon />
            </div>
            <div className="chrono-body">
              <div className="chrono-tag">{t('slides.hours.nightOwlTag')}</div>
              <div className="chrono-name">
                <SafeName name={hours.nightOwl.name} blur={blurNames} />
              </div>
              <div className="chrono-stat">
                {t('slides.hours.nightOwlStat', { formattedCount: formatInt(hours.nightOwl.nightCount, locale), pct: Math.round(hours.nightOwl.nightShare * 100) })}
              </div>
            </div>
          </div>
        )}
        {hours.earlyBird && (
          <div className="chrono-pill bird">
            <div className="chrono-icon">
              <Sun />
            </div>
            <div className="chrono-body">
              <div className="chrono-tag">{t('slides.hours.earlyBirdTag')}</div>
              <div className="chrono-name">
                <SafeName name={hours.earlyBird.name} blur={blurNames} />
              </div>
              <div className="chrono-stat">
                {t('slides.hours.earlyBirdStat', { formattedCount: formatInt(hours.earlyBird.morningCount, locale), pct: Math.round(hours.earlyBird.morningShare * 100) })}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

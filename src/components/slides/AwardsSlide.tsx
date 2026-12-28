import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import {
  Award as AwardFallbackIcon,
  Clapperboard,
  Crosshair,
  Crown,
  Ghost,
  Magnet,
  Mic,
  Moon,
  ScrollText,
  Send,
  Sticker,
  Sunrise,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { SafeName } from '../SafeName';
import { awardCopy } from './awardCopy';
import type { SlideProps } from './TotalSlide';

interface LinearIconProps {
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

/** Complete mapping of flat thin linear vector SVG icons for every possible award ID in awards.ts. */
const AWARD_ICON_MAP: Record<string, ComponentType<LinearIconProps>> = {
  monopolist: Crown,
  voice_lord: Mic,
  circle_director: Clapperboard,
  night_owl: Moon,
  early_bird: Sunrise,
  sticker_king: Sticker,
  reviver: Zap,
  ignored: Ghost,
  essayist: ScrollText,
  laconic: Crosshair,
  forwarder: Send,
  reaction_magnet: Magnet,
};

export function AwardsSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const awards = stats.awards.slice(0, 8);
  if (awards.length === 0) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="ed-slide ed-awards">
      <motion.header className="ed-awards-header" {...anim(0.02)}>
        <span className="ed-awards-kicker">{t('slides.awards.kicker', { year: stats.year })}</span>
        <h2 className="ed-awards-title">
          {t('slides.awards.titleLine1')}
          <br />
          {t('slides.awards.titleLine2')}
        </h2>
      </motion.header>

      <div className="ed-awards-list">
        {awards.map((award, idx) => {
          const IconComponent = AWARD_ICON_MAP[award.id] ?? AwardFallbackIcon;
          const copy = awardCopy(award, (key, opts) => t(key, opts as never) as unknown as string, locale);
          return (
            <motion.div
              className={`ed-award-row ${idx < awards.length - 1 ? 'has-divider' : ''}`}
              key={award.id}
              {...anim(0.1 + idx * 0.055)}
            >
              <IconComponent
                className="ed-award-icon"
                strokeWidth={1.5}
                style={{ color: award.color }}
              />
              <div className="ed-award-copy">
                <div className="ed-award-title">{copy.title}</div>
                <div className="ed-award-reason">{copy.subtitle}</div>
              </div>
              <div className="ed-award-winner" style={{ color: award.color }}>
                <SafeName name={award.participantName} blur={blurNames} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

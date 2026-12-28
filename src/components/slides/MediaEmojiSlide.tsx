import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatDate, formatInt } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import type { SlideProps } from './TotalSlide';

export function MediaEmojiSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const media = stats.media;
  if (!media) return null;

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  const heroTotal = media.totalStickers + media.totalReactions + media.totalTextEmojis;
  const snippet = media.mostReactedMessage?.snippet;
  const snippetText = !snippet
    ? ''
    : snippet.kind === 'text'
      ? snippet.text
      : snippet.kind === 'sticker'
        ? t('mediaSnippets.sticker', { emoji: snippet.emoji })
        : t(`mediaSnippets.${snippet.kind}`);

  return (
    <div className="slide slide-media">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-pink">{t('slides.media.pill')}</span>
        <span className="slide-kicker-text">{t('slides.media.kicker')}</span>
      </motion.div>

      <motion.div className="media-hero" {...anim(0.1)}>
        <div className="media-big-num">
          <AnimatedNumber value={heroTotal} staticMode={staticMode} duration={1.1} />
        </div>
        <div className="media-sub">{t('slides.media.heroSub')}</div>
      </motion.div>

      {/* Three distinct horizontal shelves */}
      <motion.div className="media-shelves" {...anim(0.2)}>
        {media.topReactions.length > 0 && (
          <div className="media-shelf">
            <div className="media-shelf-head">
              <span>{t('slides.media.topReactions')}</span>
              <strong>{formatInt(media.totalReactions, locale)}</strong>
            </div>
            <div className="emoji-row">
              {media.topReactions.slice(0, 5).map((item) => (
                <div className="emoji-pill" key={`r-${item.emoji}`}>
                  <span className="emoji-glyph">{item.emoji}</span>
                  <span className="emoji-num">{formatInt(item.count, locale)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {media.topStickers.length > 0 && (
          <div className="media-shelf">
            <div className="media-shelf-head">
              <span>{t('slides.media.favoriteStickers')}</span>
              <strong>{formatInt(media.totalStickers, locale)}</strong>
            </div>
            <div className="emoji-row">
              {media.topStickers.slice(0, 5).map((item) => (
                <div className="emoji-pill sticker" key={`s-${item.emoji}`}>
                  <span className="emoji-glyph">{item.emoji}</span>
                  <span className="emoji-num">{formatInt(item.count, locale)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {media.topTextEmojis.length > 0 && (
          <div className="media-shelf">
            <div className="media-shelf-head">
              <span>{t('slides.media.textEmojis')}</span>
              <strong>{formatInt(media.totalTextEmojis, locale)}</strong>
            </div>
            <div className="emoji-row">
              {media.topTextEmojis.slice(0, 5).map((item) => (
                <div className="emoji-pill text" key={`t-${item.emoji}`}>
                  <span className="emoji-glyph">{item.emoji}</span>
                  <span className="emoji-num">{formatInt(item.count, locale)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      <div className="media-bottom-stack">
        {media.stickerKing && (
          <motion.div className="sticker-king-chip" {...anim(0.36)}>
            <span className="king-emoji">🎭</span>
            <span>
              {t('slides.media.stickerMasterLabel')}{' '}
              <strong>
                <SafeName name={media.stickerKing.name} blur={blurNames} />
              </strong>{' '}
              ({formatInt(media.stickerKing.count, locale)})
            </span>
          </motion.div>
        )}

        {media.mostReactedMessage && media.mostReactedMessage.reactionsCount >= 2 && (
          <motion.div className="tg-quote-bubble" {...anim(0.44)}>
            <div className="tg-quote-label">{t('slides.media.mostReactedLabel')}</div>
            <div className="tg-quote-meta">
              <strong style={{ color: '#FFD166' }}>
                <SafeName name={media.mostReactedMessage.authorName} blur={blurNames} />
              </strong>
              <span>{formatDate(media.mostReactedMessage.dateKey, locale)}</span>
            </div>
            <p className="tg-quote-text">{snippetText}</p>
            <div className="tg-quote-badge">
              🔥 {formatInt(media.mostReactedMessage.reactionsCount, locale)} {t('units.reactions', { count: media.mostReactedMessage.reactionsCount })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

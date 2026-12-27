import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSlideExport } from '../hooks/useSlideExport';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { WrappedStats } from '../types/stats';
import { SlideBackdrop } from './SlideBackdrop';
import { ExportStage } from './ExportStage';
import { SLIDE_COMPONENTS } from './slides';
import { SLIDE_THEMES } from './slides/theme';

interface StoryViewerProps {
  stats: WrappedStats;
  blurNames: boolean;
  onToggleBlur: () => void;
  onBackToSetup: () => void;
}

export function StoryViewer({
  stats,
  blurNames,
  onToggleBlur,
  onBackToSetup,
}: StoryViewerProps) {
  const { t, i18n } = useTranslation();
  const slides = stats.availableSlides;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);

  const safeIndex = Math.min(index, Math.max(0, slides.length - 1));
  const currentSlideId = slides[safeIndex];
  const theme = SLIDE_THEMES[currentSlideId];
  const slideLabel = t('slideLabels.' + currentSlideId);
  const SlideComponent = SLIDE_COMPONENTS[currentSlideId];

  const { stageRef, isExporting, exportErrorCode, downloadSlidePng } = useSlideExport(stats.year);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, next));
      if (clamped === safeIndex) return;
      setDirection(clamped > safeIndex ? 1 : -1);
      setIndex(clamped);
    },
    [safeIndex, slides.length]
  );

  const goNext = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex]);
  const goPrev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        onBackToSetup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onBackToSetup]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Don't start swipe/tap from toolbar buttons
    if ((e.target as HTMLElement).closest('button')) return;
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    if ((e.target as HTMLElement).closest('button')) {
      pointerStartX.current = null;
      pointerStartY.current = null;
      return;
    }
    const dx = e.clientX - pointerStartX.current;
    const dy = e.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    // Tap left 32% / right 68%
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.32) goPrev();
      else goNext();
    }
  };

  return (
    <div
      className="story-backdrop"
      style={{ '--ambient': theme.ambientGlow } as React.CSSProperties}
    >
      <div className="story-ambient-glow" aria-hidden="true" />

      <div className="story-layout">
        <button
          type="button"
          className="story-side-btn"
          disabled={safeIndex === 0}
          onClick={goPrev}
          aria-label={t('story.previousSlide')}
        >
          <ChevronLeft size={28} />
        </button>

        <div
          className={`story-frame ${theme.isEditorial ? 'is-editorial' : ''}`}
          style={{ background: theme.isEditorial ? theme.baseBg : theme.gradient }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          <SlideBackdrop theme={theme} />

          {/* Top progress bar & controls */}
          <div className="story-chrome">
            <div className="story-progress-bars" role="tablist" aria-label={t('story.slidesAria')}>
              {slides.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={i === safeIndex}
                  aria-label={t('story.slideAria', { index: i + 1, label: t('slideLabels.' + id) })}
                  className={`progress-seg ${i < safeIndex ? 'done' : i === safeIndex ? 'active' : ''}`}
                  onClick={() => goTo(i)}
                >
                  <span className="progress-seg-fill" />
                </button>
              ))}
            </div>

            <div className="story-toolbar">
              <button
                type="button"
                className="story-tool-btn"
                onClick={onBackToSetup}
                title={t('story.participantSettings')}
                aria-label={t('story.participantSettings')}
              >
                <SlidersHorizontal size={17} />
              </button>

              <span className="story-counter">
                {safeIndex + 1} / {slides.length} · {slideLabel}
              </span>

              <div className="story-toolbar-right">
                <LanguageSwitcher />
                <button
                  type="button"
                  className={`story-tool-btn ${blurNames ? 'active' : ''}`}
                  onClick={onToggleBlur}
                  title={blurNames ? t('story.showNames') : t('story.blurNames')}
                  aria-label={blurNames ? t('story.showNames') : t('story.blurNames')}
                >
                  {blurNames ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
                <button
                  type="button"
                  className="story-tool-btn primary"
                  disabled={isExporting}
                  onClick={() => downloadSlidePng(currentSlideId)}
                  title={t('story.saveSlidePng')}
                  aria-label={t('story.saveSlidePng')}
                >
                  {isExporting ? (
                    <Loader2 size={17} className="spin" />
                  ) : (
                    <Download size={17} />
                  )}
                </button>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={currentSlideId}
              className="story-slide-slot"
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 36 : -36, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction > 0 ? -36 : 36, scale: 0.985 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            >
              <SlideComponent stats={stats} blurNames={blurNames} />
            </motion.div>
          </AnimatePresence>

          {exportErrorCode && <div className="story-toast-error">{i18n.exists(`errors.${exportErrorCode}`) ? t(`errors.${exportErrorCode}`) : t('errors.pngExportFailed')}</div>}
        </div>

        <button
          type="button"
          className="story-side-btn"
          disabled={safeIndex === slides.length - 1}
          onClick={goNext}
          aria-label={t('story.nextSlide')}
        >
          <ChevronRight size={28} />
        </button>
      </div>

      {/* Bottom quick bar for desktop/mobile accessibility */}
      <div className="story-bottom-hint">
        <span>{t('story.bottomHint')}</span>
        <button
          type="button"
          className="hint-export-btn"
          disabled={isExporting}
          onClick={() => downloadSlidePng(currentSlideId)}
        >
          <Download size={14} />
          {isExporting ? t('story.exporting') : t('story.exportPng')}
        </button>
      </div>

      <ExportStage
        stats={stats}
        slideId={currentSlideId}
        blurNames={blurNames}
        stageRef={stageRef}
      />
    </div>
  );
}

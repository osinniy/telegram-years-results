import { SlideBackdrop } from './SlideBackdrop';
import { SLIDE_COMPONENTS } from './slides';
import { SLIDE_THEMES } from './slides/theme';
import type { SlideId, WrappedStats } from '../types/stats';

interface ExportStageProps {
  stats: WrappedStats;
  slideId: SlideId;
  blurNames: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Offscreen exact 1080×1920 render target used by html-to-image to generate
 * razor-sharp story PNGs with final count-up numbers and identical proportional layout.
 */
export function ExportStage({ stats, slideId, blurNames, stageRef }: ExportStageProps) {
  const SlideComponent = SLIDE_COMPONENTS[slideId];
  const theme = SLIDE_THEMES[slideId];

  return (
    <div className="export-stage-host" aria-hidden="true">
      <div
        ref={stageRef}
        className={`export-stage-canvas ${theme.isEditorial ? 'is-editorial' : ''}`}
        style={{ background: theme.isEditorial ? theme.baseBg : theme.gradient }}
      >
        <SlideBackdrop theme={theme} staticMode={true} />
        <SlideComponent stats={stats} blurNames={blurNames} staticMode={true} />
      </div>
    </div>
  );
}

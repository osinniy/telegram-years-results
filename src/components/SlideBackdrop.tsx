import type { SlideTheme } from './slides/theme';

interface SlideBackdropProps {
  theme: SlideTheme;
  staticMode?: boolean;
}

/**
 * Deep obsidian backdrop with 1–2 localized soft radial-gradient light spots
 * that slowly breathe/drift in live view and freeze cleanly for crisp 1080×1920 PNG export.
 * Uses pure radial-gradient (zero giant filter: blur) to avoid export clipping or banding.
 */
export function SlideBackdrop({ theme, staticMode = false }: SlideBackdropProps) {
  if (!theme.isEditorial || !theme.lightSpots) {
    return <div className="slide-noise" aria-hidden="true" />;
  }

  return (
    <div
      className={`ed-backdrop ${staticMode ? 'is-static' : ''}`}
      style={{ backgroundColor: theme.baseBg ?? '#06070B' }}
      aria-hidden="true"
    >
      {theme.lightSpots.map((spot, idx) => (
        <div
          key={idx}
          className={`ed-light-spot ed-drift-${idx}`}
          style={{ background: spot }}
        />
      ))}
      <div className="ed-film-grain" />
    </div>
  );
}

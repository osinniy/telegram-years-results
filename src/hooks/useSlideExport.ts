import { useCallback, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import type { SlideId } from '../types/stats';

// Bundled families/weights shipped by the @fontsource imports in
// src/main.tsx (declared-but-unshipped weights used in CSS resolve to these
// faces via font matching). Export preloads page fonts so the offscreen
// stage layout — whose computed px widths html-to-image copies into the
// SVG <foreignObject> clone — is measured with the intended fonts even if
// export is hit before the preview finishes loading them. Note html-to-image
// embeds @font-face data URLs itself by fetching the font files; if that
// fetch fails the clone falls back to system fonts, which the export-stage
// nowrap rules in index.css defend against (#7).
const EXPORT_FONT_LOADS = [
  '500 16px Unbounded',
  '700 16px Unbounded',
  '900 16px Unbounded',
  '400 16px Manrope',
  '500 16px Manrope',
  '600 16px Manrope',
  '700 16px Manrope',
  '800 16px Manrope',
  '500 16px "JetBrains Mono"',
  '700 16px "JetBrains Mono"',
] as const;
// Probe text spanning the bundled subset unicode-ranges (latin, latin-ext,
// cyrillic, cyrillic-ext, greek, vietnamese) plus symbols used on slides.
const EXPORT_FONT_TEXT = 'AaBbCcEeKkMmXx\u0030\u0031\u0032\u0033\u2116\u00b7%\u00d7\u010d\u0103\u03a9\u0490\u0491\u0460\u04ae\u0410\u0430\u0411\u0431\u0412\u0432\u0401\u0451\u0454\u0456\u0457 .,\u2014';

async function ensureExportFontsLoaded(): Promise<void> {
  const fonts = document.fonts;
  if (!fonts) return;
  const loads = Promise.allSettled(
    EXPORT_FONT_LOADS.map((font) => fonts.load(font, EXPORT_FONT_TEXT))
  ).then(() => fonts.ready);
  // Never stall the export on a hanging font load (historically buggy
  // FontFaceSet subset selection in some browsers); the export-stage CSS
  // defensively keeps one-line rows unwrapped even with fallback fonts.
  await Promise.race([
    loads,
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
}

export function useSlideExport(year: number) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportErrorCode, setExportErrorCode] = useState<'pngExportFailed' | null>(null);

  const downloadSlidePng = useCallback(
    async (slideId: SlideId) => {
      const node = stageRef.current;
      if (!node || isExporting) return;

      setIsExporting(true);
      setExportErrorCode(null);
      try {
        if (typeof document !== 'undefined' && document.fonts) {
          await ensureExportFontsLoaded();
        }
        // Let the offscreen stage flush styles/SVG layout
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const dataUrl = await toPng(node, {
          width: 1080,
          height: 1920,
          pixelRatio: 1,
          cacheBust: false,
          backgroundColor: '#07070d',
        });

        const link = document.createElement('a');
        link.download = `chat-wrapped-${year}-${slideId}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error('PNG export failed:', err);
        setExportErrorCode('pngExportFailed');
      } finally {
        setIsExporting(false);
      }
    },
    [isExporting, year]
  );

  return {
    stageRef,
    isExporting,
    exportErrorCode,
    downloadSlidePng,
  };
}

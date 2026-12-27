import { useCallback, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import type { SlideId } from '../types/stats';

export function useSlideExport(year: number) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportErrorCode, setExportErrorCode] = useState<string | null>(null);

  const downloadSlidePng = useCallback(
    async (slideId: SlideId) => {
      const node = stageRef.current;
      if (!node || isExporting) return;

      setIsExporting(true);
      setExportError(null);
      setExportErrorCode(null);
      try {
        if (typeof document !== 'undefined' && document.fonts?.ready) {
          await document.fonts.ready;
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
        setExportError(null);
      } finally {
        setIsExporting(false);
      }
    },
    [isExporting, year]
  );

  return {
    stageRef,
    isExporting,
    exportError,
    exportErrorCode,
    downloadSlidePng,
  };
}

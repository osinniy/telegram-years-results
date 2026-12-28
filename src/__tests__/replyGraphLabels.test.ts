import { describe, expect, it } from 'vitest';
import {
  BLUR_LABEL,
  estimateTextWidth,
  layoutReplyLabels,
  truncateNameToWidth,
  type ReplyGraphLabelNode,
} from '../components/slides/replyGraphLabels';

const CX = 180;
const RING = 114;
const HALO_EXTRA = 4;
const CLEARANCE = 5;

function ringNodes(names: string[], r = 23): ReplyGraphLabelNode[] {
  return names.map((name, idx) => {
    const angle = (idx / names.length) * Math.PI * 2 - Math.PI / 2;
    return {
      id: `n${idx}`,
      name,
      x: CX + Math.cos(angle) * RING,
      y: CX + Math.sin(angle) * RING,
      angle,
      r,
    };
  });
}

function singleNode(name: string, angle: number, r = 23): ReplyGraphLabelNode {
  return {
    id: 'solo',
    name,
    x: CX + Math.cos(angle) * RING,
    y: CX + Math.sin(angle) * RING,
    angle,
    r,
  };
}

/** Distance from a circle centre to the closest point of a rect (0 if inside). */
function rectCircleDistance(
  rect: { x0: number; y0: number; x1: number; y1: number },
  cx: number,
  cy: number,
): number {
  const dx = Math.max(rect.x0 - cx, 0, cx - rect.x1);
  const dy = Math.max(rect.y0 - cy, 0, cy - rect.y1);
  return Math.hypot(dx, dy);
}

function rectsOverlap(
  a: { x0: number; y0: number; x1: number; y1: number },
  b: { x0: number; y0: number; x1: number; y1: number },
): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

describe('estimateTextWidth', () => {
  it('is zero for empty text and grows with length', () => {
    expect(estimateTextWidth('')).toBe(0);
    expect(estimateTextWidth('Anna')).toBeGreaterThan(estimateTextWidth('An'));
    expect(estimateTextWidth('Anna')).toBeLessThan(estimateTextWidth('Annabelle'));
  });

  it('rates wide glyphs wider than narrow ones, incl. Cyrillic', () => {
    expect(estimateTextWidth('Ш')).toBeGreaterThan(estimateTextWidth('i'));
    expect(estimateTextWidth('WW')).toBeGreaterThan(estimateTextWidth('ii'));
    expect(estimateTextWidth('Александра')).toBeGreaterThan(estimateTextWidth('Al') * 2);
  });

  it('never underestimates single glyphs measured in Chromium', () => {
    // Measured advances at 11.5px: emoji 14px, CJK 11.5px (1em),
    // W ~11.2px, # ~11px, Ы ~10px. Estimates must stay at/above these.
    expect(estimateTextWidth('⚡')).toBeGreaterThanOrEqual(14);
    expect(estimateTextWidth('⭐')).toBeGreaterThanOrEqual(14);
    expect(estimateTextWidth('😀')).toBeGreaterThanOrEqual(14);
    expect(estimateTextWidth('王')).toBeGreaterThanOrEqual(11);
    expect(estimateTextWidth('田中')).toBeGreaterThanOrEqual(22);
    expect(estimateTextWidth('W')).toBeGreaterThanOrEqual(11);
    expect(estimateTextWidth('#')).toBeGreaterThanOrEqual(11);
    expect(estimateTextWidth('Ы')).toBeGreaterThanOrEqual(10);
    expect(estimateTextWidth('•')).toBeGreaterThanOrEqual(8);
    // Concentrated obscure-glyph strings (measured in Chromium):
    // arrows are 1em, Greek lowercase ~0.78em, Ыы×12 measures 109px.
    expect(estimateTextWidth('→')).toBeGreaterThanOrEqual(11);
    expect(estimateTextWidth('ω')).toBeGreaterThanOrEqual(9);
    expect(estimateTextWidth('Ыыыыыыыыыыыы')).toBeGreaterThanOrEqual(105);
    expect(estimateTextWidth('▶▶')).toBeGreaterThanOrEqual(24);
    expect(estimateTextWidth('ℹ')).toBeGreaterThanOrEqual(14);
    expect(estimateTextWidth('©')).toBeGreaterThanOrEqual(10);
    expect(estimateTextWidth('М')).toBeGreaterThanOrEqual(11);
    expect(estimateTextWidth('œœ')).toBeGreaterThanOrEqual(22);
  });
});

describe('truncateNameToWidth', () => {
  it('leaves short names untouched', () => {
    expect(truncateNameToWidth('Serega', 500)).toBe('Serega');
    expect(truncateNameToWidth('Аня', 500)).toBe('Аня');
  });

  it('truncates only genuine overflows and keeps the ellipsis', () => {
    const name = 'Serega Mironov';
    const out = truncateNameToWidth(name, 80);
    expect(out.endsWith('…')).toBe(true);
    expect(estimateTextWidth(out)).toBeLessThanOrEqual(80);
    expect(out.length).toBeGreaterThan(9);
  });

  it('trims a trailing space before the ellipsis', () => {
    const out = truncateNameToWidth('Alexander The Great', 75);
    expect(out).not.toContain(' …');
  });

  it('returns an empty string when not even the ellipsis fits', () => {
    expect(truncateNameToWidth('LongName', 0)).toBe('');
  });
});

describe('layoutReplyLabels anchor selection', () => {
  it('anchors start on the right and end on the left for short names', () => {
    const right = layoutReplyLabels([singleNode('Al', 0)], false).get('solo')!;
    expect(right.anchor).toBe('start');
    expect(right.text).toBe('Al');
    expect(right.x).toBeGreaterThan(294);

    const left = layoutReplyLabels([singleNode('Al', Math.PI)], false).get('solo')!;
    expect(left.anchor).toBe('end');
    expect(left.text).toBe('Al');
    expect(left.x).toBeLessThan(66);
  });

  it('anchors middle at the top and bottom', () => {
    const top = layoutReplyLabels([singleNode('Al', -Math.PI / 2)], false).get('solo')!;
    expect(top.anchor).toBe('middle');
    expect(top.x).toBeCloseTo(180);
    expect(top.y).toBeLessThan(66);

    const bottom = layoutReplyLabels([singleNode('Al', Math.PI / 2)], false).get('solo')!;
    expect(bottom.anchor).toBe('middle');
    expect(bottom.y).toBeGreaterThan(294);
  });

  it('anchors by cos sign on diagonals', () => {
    const br = layoutReplyLabels([singleNode('Al', Math.PI / 4)], false).get('solo')!;
    expect(br.anchor).toBe('start');

    const tl = layoutReplyLabels([singleNode('Al', (-3 * Math.PI) / 4)], false).get('solo')!;
    expect(tl.anchor).toBe('end');
  });

  it('shows materially more than the old 8-char cap where space allows (top)', () => {
    const name = 'AlexanderTheGreatLongName';
    const layout = layoutReplyLabels([singleNode(name, -Math.PI / 2)], false).get('solo')!;
    expect(layout.text).toBe(name);
  });

  it('keeps a moderately long name whole on a diagonal (Serega case)', () => {
    const layout = layoutReplyLabels([singleNode('Serega Mironov', Math.PI / 4)], false).get('solo')!;
    expect(layout.text).toBe('Serega Mironov');
  });
});

describe('layoutReplyLabels with long names at all 8 angles', () => {
  const longNames = [
    'AlexanderTheGreatLongName', // top
    'BenjaminaConstantinople', // top-right
    'ChristopherWallace', // right
    'DaisyTheodoraLovelace', // bottom-right
    'EvgeniaVasilievnaPetrova', // bottom
    'FranklinDelanoRoosevelt', // bottom-left
    'GabriellaMontevideo', // left
    'HenriettaLongbottom', // top-left
  ];

  it('never overlaps a halo, the viewBox edge, or another label', () => {
    const nodes = ringNodes(longNames);
    const layouts = layoutReplyLabels(nodes, false);
    const rects = nodes.map((n) => layouts.get(n.id)!.rect);

    nodes.forEach((node) => {
      const layout = layouts.get(node.id)!;
      expect(layout.width).toBeGreaterThan(0);
      // Clear of every halo (own and neighbours') by the clearance gap.
      for (const other of nodes) {
        const dist = rectCircleDistance(layout.rect, other.x, other.y);
        expect(dist).toBeGreaterThanOrEqual(other.r + HALO_EXTRA + CLEARANCE - 1e-6);
      }
      // Inside the viewBox with margin.
      expect(layout.rect.x0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
      expect(layout.rect.y0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.y1).toBeLessThanOrEqual(356 + 1e-6);
    });

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
  });

  it('shows materially more characters at side and diagonal angles', () => {
    const nodes = ringNodes(longNames);
    const layouts = layoutReplyLabels(nodes, false);
    // top (0) and bottom (4) have the whole width: full names survive.
    expect(layouts.get('n0')!.text).toBe(longNames[0]);
    expect(layouts.get('n4')!.text).toBe(longNames[4]);
    // right (2) / left (6) go tangential: well past the old 8-char cap.
    expect(layouts.get('n2')!.text.length).toBeGreaterThan(12);
    expect(layouts.get('n6')!.text.length).toBeGreaterThan(12);
    // diagonals: also well past the old cap (9 glyphs incl. ellipsis).
    for (const idx of [1, 3, 5, 7]) {
      expect(layouts.get(`n${idx}`)!.text.length).toBeGreaterThan(12);
    }
  });

  it('places side-node long labels tangentially (above/below the node)', () => {
    const nodes = ringNodes(longNames);
    const layouts = layoutReplyLabels(nodes, false);
    const right = layouts.get('n2')!;
    expect(right.anchor).toBe('middle');
    expect(right.y).toBeLessThan(nodes[2].y); // above the rightmost node
    const left = layouts.get('n6')!;
    expect(left.anchor).toBe('middle');
    expect(left.y).toBeGreaterThan(nodes[6].y); // below the leftmost node
  });

  it('shows materially more at upper-sector angles on a 7-node ring', () => {
    // Angles step by ~51.4° here; the node at -38.6° is the sector where
    // purely radial/tangential budgets collapse to ~55 units.
    const nodes = ringNodes([
      'AlexanderTheGreatLongName',
      'BenjaminaConstantinople',
      'ChristopherWallace',
      'DaisyTheodoraLovelace',
      'EvgeniaVasilievnaPetrova',
      'FranklinDelanoRoosevelt',
      'GabriellaMontevideo',
    ]);
    const layouts = layoutReplyLabels(nodes, false);
    const upper = layouts.get('n1')!;
    expect(upper.text.length).toBeGreaterThan(10);
    expect(rectCircleDistance(upper.rect, nodes[1].x, nodes[1].y)).toBeGreaterThanOrEqual(
      nodes[1].r + HALO_EXTRA + CLEARANCE - 1e-6,
    );
    expect(layouts.get('n6')!.text.length).toBeGreaterThan(10);
  });

  it('keeps short names untouched at every angle', () => {
    const nodes = ringNodes(['Anna', 'Bob', 'Cleo', 'Dora', 'Emma', 'Fred', 'Gina', 'Hugo']);
    const layouts = layoutReplyLabels(nodes, false);
    nodes.forEach((node) => {
      expect(layouts.get(node.id)!.text).toBe(node.name);
    });
  });

  it('keeps Cyrillic long names inside the viewBox without halo overlap', () => {
    const nodes = ringNodes([
      'АлександраВеликая',
      'БенджаминКонстантинополь',
      'КристоферУоллес',
      'ДейзиТеодора',
      'ЕвгенияВасильевнаПетрова',
      'ФранклинДелано',
      'ГабриэллаМонтевидео',
      'ГенриеттаЛонгботтом',
    ]);
    const layouts = layoutReplyLabels(nodes, false);
    for (const node of nodes) {
      const layout = layouts.get(node.id)!;
      expect(layout.rect.x0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
      for (const other of nodes) {
        expect(rectCircleDistance(layout.rect, other.x, other.y)).toBeGreaterThanOrEqual(
          other.r + HALO_EXTRA + CLEARANCE - 1e-6,
        );
      }
    }
    const rects = nodes.map((n) => layouts.get(n.id)!.rect);
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
    expect(layouts.get('n0')!.text).toBe('АлександраВеликая');
  });
});

describe('layoutReplyLabels with emoji, CJK and wide glyphs', () => {
  it('keeps emoji/CJK names inside the viewBox and clear of halos', () => {
    const nodes = ringNodes([
      'Kira⭐⭐⭐',
      'John⚡⚡⚡⚡',
      '王小明王小明',
      '田中太郎です',
      'Anna😀😀😀😀',
      '🔥🔥🔥🔥🔥🔥',
      'Sasha❤️❤️❤️',
      'ОляШЩЖЮЫ',
    ]);
    const layouts = layoutReplyLabels(nodes, false);
    const rects = nodes.map((n) => layouts.get(n.id)!.rect);
    for (const node of nodes) {
      const layout = layouts.get(node.id)!;
      expect(layout.text.length).toBeGreaterThan(0);
      expect(layout.rect.x0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
      expect(layout.rect.y0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.y1).toBeLessThanOrEqual(356 + 1e-6);
      for (const other of nodes) {
        expect(rectCircleDistance(layout.rect, other.x, other.y)).toBeGreaterThanOrEqual(
          other.r + HALO_EXTRA + CLEARANCE - 1e-6,
        );
      }
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
  });

  it('fits CJK at the rightmost node without clipping', () => {
    const layout = layoutReplyLabels([singleNode('王小明', 0)], false).get('solo')!;
    expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
    expect(layout.text).toBe('王小明');
  });

  it('holds geometry for every node count from 2 to 8', () => {
    const all = [
      'AlexanderTheGreatLongName',
      'BenjaminaConstantinople',
      'ChristopherWallace',
      'DaisyTheodoraLovelace',
      'EvgeniaVasilievnaPetrova',
      'FranklinDelanoRoosevelt',
      'GabriellaMontevideo',
      'HenriettaLongbottom',
    ];
    for (let n = 2; n <= 8; n++) {
      const nodes = ringNodes(all.slice(0, n));
      const layouts = layoutReplyLabels(nodes, false);
      const rects = nodes.map((nd) => layouts.get(nd.id)!.rect);
      for (const node of nodes) {
        const layout = layouts.get(node.id)!;
        expect(layout.rect.x0).toBeGreaterThanOrEqual(4 - 1e-6);
        expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
        expect(layout.rect.y0).toBeGreaterThanOrEqual(4 - 1e-6);
        expect(layout.rect.y1).toBeLessThanOrEqual(356 + 1e-6);
        for (const other of nodes) {
          expect(rectCircleDistance(layout.rect, other.x, other.y)).toBeGreaterThanOrEqual(
            other.r + HALO_EXTRA + CLEARANCE - 1e-6,
          );
        }
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          expect(rectsOverlap(rects[i], rects[j])).toBe(false);
        }
      }
    }
  });
});

describe('layoutReplyLabels blur mode', () => {
  it('shows the blur placeholder everywhere, still clear of halos', () => {
    const nodes = ringNodes([
      'AlexanderTheGreatLongName',
      'BenjaminaConstantinople',
      'ChristopherWallace',
      'DaisyTheodoraLovelace',
      'EvgeniaVasilievnaPetrova',
      'FranklinDelanoRoosevelt',
      'GabriellaMontevideo',
      'HenriettaLongbottom',
    ]);
    const layouts = layoutReplyLabels(nodes, true);
    for (const node of nodes) {
      const layout = layouts.get(node.id)!;
      expect(layout.text).toBe(BLUR_LABEL);
      expect(rectCircleDistance(layout.rect, node.x, node.y)).toBeGreaterThanOrEqual(
        node.r + HALO_EXTRA + CLEARANCE - 1e-6,
      );
      expect(layout.rect.x0).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(layout.rect.x1).toBeLessThanOrEqual(356 + 1e-6);
    }
  });
});

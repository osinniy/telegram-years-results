// Label placement for the ReplyGraph slide (issues #4/#5).
//
// One coherent system, computed per node in ring order:
// 1. Candidate anchors are tried in preference order — radial outward
//    (start/end by cos(angle), middle near top/bottom), then vertically
//    above/below the node, then tangential (clockwise, then
//    counter-clockwise), then a pushed-out radial middle anchor.
// 2. Each candidate gets a width budget: the largest text width whose
//    glyph box stays inside the viewBox, clears every node halo by
//    CLEARANCE, and does not collide with labels placed earlier.
// 3. The first candidate that fits the full name wins; otherwise the
//    widest candidate is used and the name is truncated to its budget.

const REPLY_GRAPH_VIEW_SIZE = 360;
export const REPLY_GRAPH_CENTER = 180;
export const REPLY_GRAPH_RING_RADIUS = 114;

export const BLUR_LABEL = '•••••';

const FONT_SIZE = 11.5;
const ASCENT = 9.5;
const DESCENT = 3;
const HALF_HEIGHT = (ASCENT + DESCENT) / 2;
// Radial labels keep the existing +4 optical baseline lift.
const BASELINE_LIFT = 4;
const EDGE_MARGIN = 4;
const HALO_EXTRA = 4;
const CLEARANCE = 5;
// Radial distance beyond the halo edge (was: r + 15, i.e. 11 past the halo).
// 13 keeps even the largest top/bottom node's glyph box CLEARANCE clear
// of its halo.
const RADIAL_GAP = 13;
const PUSHED_RADIAL_GAP = 29;
const LABEL_PAD = 2;
const ANCHOR_COS_THRESHOLD = 0.35;
// Safety factor over the per-glyph estimates below, so the truncation
// budget errs on the side of showing slightly less rather than overflowing.
// Calibrated against rendered widths (Chromium getBBox/measureText):
// single-glyph classes below are tabled at or above measured advances,
// and mixed Latin/Cyrillic strings measure 4-20% under budget. The glyph
// box height model (ASCENT 9.5 + DESCENT 3) sits inside the real em box
// (baseline-12/+3); CLEARANCE absorbs the difference.
const WIDTH_SAFETY = 1.05;
const WIDTH_SLACK = 1.5;

export interface ReplyGraphLabelNode {
  id: string;
  name: string;
  x: number;
  y: number;
  angle: number;
  /** Node circle radius, without halo. */
  r: number;
}

export type ReplyLabelAnchor = 'start' | 'middle' | 'end';

export interface ReplyLabelRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ReplyLabelLayout {
  /** SVG x of the text anchor point. */
  x: number;
  /** SVG y baseline of the text. */
  y: number;
  anchor: ReplyLabelAnchor;
  text: string;
  /** Estimated rendered width of `text`. */
  width: number;
  rect: ReplyLabelRect;
}

const NARROW = new Set(Array.from("iljI.,:;'`!()[]{}|\""));
const WIDE_CAPS = new Set(Array.from('MШЩЖЮЫÆŒ'));
const WIDE_LOWER = new Set(Array.from('mwшщжюыфмæœ'));

/** Emoji-presentation codepoints (measured ~1.22em advance in Chromium). */
function isEmojiPresentation(cp: number): boolean {
  return (
    (cp >= 0x1f000 && cp <= 0x1faff) ||
    (cp >= 0x2300 && cp <= 0x23ff) ||
    (cp >= 0x2600 && cp <= 0x27bf) ||
    (cp >= 0x2b00 && cp <= 0x2bff) ||
    (cp >= 0x2194 && cp <= 0x2199) ||
    cp === 0x21a9 ||
    cp === 0x21aa ||
    (cp >= 0x2934 && cp <= 0x2935) ||
    cp === 0x3030 ||
    cp === 0x303d ||
    cp === 0x3297 ||
    cp === 0x3299 ||
    cp === 0x203c ||
    cp === 0x2049 ||
    cp === 0x2139 ||
    (cp >= 0x25aa && cp <= 0x25ab) ||
    cp === 0x25b6 ||
    cp === 0x25c0
  );
}

/** East Asian wide/fullwidth codepoints (1em advance). */
function isWideCjk(cp: number): boolean {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0x303e) ||
    (cp >= 0x3040 && cp <= 0x33ff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xa000 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x20000 && cp <= 0x2fa1f) ||
    (cp >= 0x30000 && cp <= 0x3134f)
  );
}

function charWidthEm(ch: string): number {
  if (ch === ' ') return 0.3;
  if (ch === '…') return 0.9;
  if (ch === '•') return 0.7;
  const cp = ch.codePointAt(0) ?? 0;
  // Variation selector / ZWJ add no advance of their own.
  if (cp === 0xfe0f || cp === 0x200d) return 0.15;
  if (isEmojiPresentation(cp)) return 1.24;
  if (cp > 0xffff) return isWideCjk(cp) ? 1.0 : 1.05;
  if (isWideCjk(cp)) return 1.0;
  if (cp >= 0x2190 && cp <= 0x2193) return 1.0; // ← ↑ → ↓
  if (cp >= 0x391 && cp <= 0x3ab) return 0.92; // Greek capitals
  if (cp >= 0x3ac && cp <= 0x3cb) return 0.8; // Greek lowercase
  if (cp === 0xbc || cp === 0xbd || cp === 0xbe) return 1.05; // ¼ ½ ¾
  if (NARROW.has(ch)) return 0.34;
  if (ch === '-' || ch === '/' || ch === '\\') return 0.46;
  if (ch === '@' || ch === '%') return 0.95;
  if (ch === '#') return 1.0;
  if (cp === 0x2014) return 1.0; // em dash
  if (cp === 0x2122) return 1.0; // ™
  if (cp === 0x2116) return 1.15; // №
  if (cp === 0xa9) return 0.9; // ©
  if (cp === 0x41c) return 0.95; // Cyrillic М (looks like Latin M)
  if (ch === 'W') return 0.98;
  if (ch === 'œ') return 1.02;
  if (WIDE_CAPS.has(ch)) return 0.95;
  if (WIDE_LOWER.has(ch)) return 0.84;
  if (ch >= '0' && ch <= '9') return 0.62;
  if (ch.toUpperCase() === ch && ch.toLowerCase() !== ch) return 0.74;
  return 0.58;
}

/** Estimated rendered width of `text` at the label font (Manrope 700, 11.5px). */
export function estimateTextWidth(text: string): number {
  if (!text) return 0;
  let em = 0;
  for (const ch of text) em += charWidthEm(ch);
  return em * FONT_SIZE * WIDTH_SAFETY + WIDTH_SLACK;
}

/** Truncate `name` to `maxWidth`, adding a trailing ellipsis only on overflow. */
export function truncateNameToWidth(name: string, maxWidth: number): string {
  if (estimateTextWidth(name) <= maxWidth) return name;
  const ellipsis = '…';
  const ellipsisWidth = estimateTextWidth(ellipsis);
  if (maxWidth < ellipsisWidth) return '';
  let prefix = '';
  let used = ellipsisWidth;
  for (const ch of name) {
    const w = charWidthEm(ch) * FONT_SIZE * WIDTH_SAFETY;
    if (used + w > maxWidth) break;
    prefix += ch;
    used += w;
  }
  prefix = prefix.replace(/\s+$/u, '');
  return prefix ? prefix + ellipsis : ellipsis;
}

interface Candidate {
  x: number;
  baseline: number;
  anchor: ReplyLabelAnchor;
}

function candidatesFor(node: ReplyGraphLabelNode): Candidate[] {
  const halo = node.r + HALO_EXTRA;
  const cos = Math.cos(node.angle);
  const sin = Math.sin(node.angle);
  const radialAnchor: ReplyLabelAnchor =
    cos > ANCHOR_COS_THRESHOLD ? 'start' : cos < -ANCHOR_COS_THRESHOLD ? 'end' : 'middle';
  const radial = (gap: number, anchor: ReplyLabelAnchor): Candidate => {
    const dist = REPLY_GRAPH_RING_RADIUS + halo + gap;
    return {
      x: REPLY_GRAPH_CENTER + cos * dist,
      baseline: REPLY_GRAPH_CENTER + sin * dist + BASELINE_LIFT,
      anchor,
    };
  };
  const tangential = (clockwise: boolean): Candidate => {
    // Clockwise tangent in screen coords (y down): (sin, -cos); CCW negates it.
    const tx = clockwise ? sin : -sin;
    const ty = clockwise ? -cos : cos;
    const offset = halo + CLEARANCE + HALF_HEIGHT + 1.5;
    return {
      x: node.x + tx * offset,
      baseline: node.y + ty * offset + (ASCENT - DESCENT) / 2,
      anchor: 'middle',
    };
  };
  const vertical = (): Candidate => {
    // Above the node in the top hemisphere, below in the bottom one;
    // exactly on the horizontal axis, match the clockwise tangent side.
    const dir = sin < -0.001 ? -1 : sin > 0.001 ? 1 : cos >= 0 ? -1 : 1;
    const offset = halo + CLEARANCE + HALF_HEIGHT + 1.5;
    return {
      x: node.x,
      baseline: node.y + dir * offset + (ASCENT - DESCENT) / 2,
      anchor: 'middle',
    };
  };
  return [
    radial(RADIAL_GAP, radialAnchor),
    vertical(),
    tangential(true),
    tangential(false),
    radial(PUSHED_RADIAL_GAP, 'middle'),
  ];
}

/** Max interval width extending from `anchorX` that avoids forbidden [lo, hi]. */
function maxWidthAvoidingInterval(anchorX: number, anchor: ReplyLabelAnchor, lo: number, hi: number): number {
  if (anchor === 'start') {
    if (anchorX >= hi) return Infinity;
    return anchorX <= lo ? lo - anchorX : 0;
  }
  if (anchor === 'end') {
    if (anchorX <= lo) return Infinity;
    return anchorX >= hi ? anchorX - hi : 0;
  }
  if (anchorX >= hi) return 2 * (anchorX - hi);
  return anchorX <= lo ? 2 * (lo - anchorX) : 0;
}

function maxWidthVsCircle(
  anchorX: number,
  anchor: ReplyLabelAnchor,
  rectY0: number,
  rectY1: number,
  cx: number,
  cy: number,
  radius: number,
): number {
  const dy = cy < rectY0 ? rectY0 - cy : cy > rectY1 ? cy - rectY1 : 0;
  if (dy >= radius) return Infinity;
  const halfChord = Math.sqrt(radius * radius - dy * dy);
  return maxWidthAvoidingInterval(anchorX, anchor, cx - halfChord, cx + halfChord);
}

function candidateMaxWidth(
  candidate: Candidate,
  nodes: ReplyGraphLabelNode[],
  placedRects: ReplyLabelRect[],
): number {
  const rectY0 = candidate.baseline - ASCENT;
  const rectY1 = candidate.baseline + DESCENT;
  if (rectY0 < EDGE_MARGIN || rectY1 > REPLY_GRAPH_VIEW_SIZE - EDGE_MARGIN) return 0;

  const rightEdge = REPLY_GRAPH_VIEW_SIZE - EDGE_MARGIN;
  let maxWidth =
    candidate.anchor === 'start'
      ? rightEdge - candidate.x
      : candidate.anchor === 'end'
        ? candidate.x - EDGE_MARGIN
        : 2 * Math.min(candidate.x - EDGE_MARGIN, rightEdge - candidate.x);

  for (const node of nodes) {
    const radius = node.r + HALO_EXTRA + CLEARANCE;
    maxWidth = Math.min(
      maxWidth,
      maxWidthVsCircle(candidate.x, candidate.anchor, rectY0, rectY1, node.x, node.y, radius),
    );
    if (maxWidth <= 0) return 0;
  }

  for (const rect of placedRects) {
    if (rectY0 < rect.y1 + LABEL_PAD && rect.y0 - LABEL_PAD < rectY1) {
      maxWidth = Math.min(
        maxWidth,
        maxWidthAvoidingInterval(candidate.x, candidate.anchor, rect.x0 - LABEL_PAD, rect.x1 + LABEL_PAD),
      );
      if (maxWidth <= 0) return 0;
    }
  }

  return Math.max(0, maxWidth);
}

function rectFor(x: number, baseline: number, anchor: ReplyLabelAnchor, width: number): ReplyLabelRect {
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
  return { x0, y0: baseline - ASCENT, x1: x0 + width, y1: baseline + DESCENT };
}

/**
 * Lay out every node's label. Nodes are processed in the given order;
 * later labels avoid the rects of earlier ones.
 */
export function layoutReplyLabels(
  nodes: ReplyGraphLabelNode[],
  blurNames: boolean,
): Map<string, ReplyLabelLayout> {
  const result = new Map<string, ReplyLabelLayout>();
  const placedRects: ReplyLabelRect[] = [];

  for (const node of nodes) {
    const displayName = blurNames ? BLUR_LABEL : node.name;
    const fullWidth = estimateTextWidth(displayName);
    const candidates = candidatesFor(node).map((candidate) => ({
      ...candidate,
      maxWidth: candidateMaxWidth(candidate, nodes, placedRects),
    }));
    const chosen =
      candidates.find((c) => c.maxWidth >= fullWidth) ??
      candidates.reduce((best, c) => (c.maxWidth > best.maxWidth ? c : best), candidates[0]);

    const text = truncateNameToWidth(displayName, chosen.maxWidth);
    const width = estimateTextWidth(text);
    const rect = rectFor(chosen.x, chosen.baseline, chosen.anchor, width);
    placedRects.push(rect);
    result.set(node.id, {
      x: chosen.x,
      y: chosen.baseline,
      anchor: chosen.anchor,
      text,
      width,
      rect,
    });
  }

  return result;
}

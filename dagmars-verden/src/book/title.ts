// The name on the cover, and how it becomes the title. Pure: positions in cover tern (spine at x = 0).
import { clamp } from '../core/math';
import type { Stroke } from '../core/types';
import { pathLength, penWidth } from '../ink/strokes';
import { PAGE_H, PAGE_W } from './space';

/** Danish genitive: only an apostrophe after s, x and z. */
export const genitive = (name: string) => (/[sxz]$/i.test(name) ? '’' : 's');
export const cleanName = (typed: string) => typed.replace(/[\p{Cc}<>:"/\\|?*]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Dagmar';
export const bookTitle = (name: string) => `${name}${genitive(name)} verden`;

type Box = { x0: number; y0: number; x1: number; y1: number };
export type TitleLayout = {
  /** The handwriting: cover = p * k + (dx, dy). */
  k: number; dx: number; dy: number;
  /** Line width times this, so that small and large writing end up equally bold. */
  swell: number;
  /** Baseline start of the genitive ending, and centre of the word below it. */
  end: { x: number; y: number; size: number }; world: { x: number; y: number; size: number };
};

const box = (pts: readonly { x: number; y: number }[]): Box => pts.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), y0: Math.min(b.y0, p.y), x1: Math.max(b.x1, p.x), y1: Math.max(b.y1, p.y) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });

/** Free part of the cover: between the leather and the worn edge. */
const LEFT = 3.1, RIGHT = PAGE_W - 0.9, TOP = 2.4, LOW = PAGE_H * 0.62;
const MIDDLE = (LEFT + RIGHT) / 2;

/** More than a stray touch. */
export const isWriting = (strokes: readonly Stroke[]) => strokes.reduce((n, s) => n + pathLength(s.pts), 0) > 1.2;

/** Without strokes: where a name set in type goes. */
export function layoutTitle(strokes: readonly Stroke[]): TitleLayout {
  const all = strokes.flatMap((s) => s.pts);
  if (!all.length) return { k: 1, dx: 0, dy: 0, swell: 1, end: { x: MIDDLE, y: 8.6, size: 3.1 }, world: { x: MIDDLE, y: 12, size: 2.9 } };
  const b = box(all), w = Math.max(0.5, b.x1 - b.x0), h = Math.max(0.5, b.y1 - b.y0), room = RIGHT - LEFT - 0.5;
  // The last letter decides where the ending stands and how tall it is; if it hangs below the line, the others know where the line is.
  const last = box(all.filter((p) => p.x > b.x1 - Math.max(0.35 * h, w * 0.15))), small = Math.min(Math.max(0.6, last.y1 - last.y0), h * 0.75);
  const feet = strokes.map((s) => box(s.pts)).filter((q) => q.y1 - q.y0 > h * 0.25).map((q) => q.y1).sort((p, q) => p - q), line = feet[Math.floor((feet.length - 1) / 2)] ?? b.y1;
  // Huge writing shrinks to fit, tiny writing grows until it can be read.
  let k = Math.min(Math.max(1, Math.min(2.6, 2.5 / h)), 6.2 / h, (room - 1.4) / w);
  const size = clamp(small * k / 0.46, 2.3, 4.6), endW = size * 0.55;
  k = Math.min(k, (room - endW) / w);
  const heft = all.reduce((n, p) => n + penWidth(p.p), 0) / all.length * k, dx = LEFT + (RIGHT - LEFT - w * k - endW) / 2 - b.x0 * k;
  // At the height where it was written, as far as the cover allows.
  const y0 = b.y0 * k, want = (b.y0 + b.y1) / 2 * (1 - k), dy = Math.min(Math.max(want, TOP - y0), LOW - 2.4 - (y0 + h * k));
  const base = (last.y1 > line + 0.22 * h ? line : last.y1) * k + dy, word = clamp(size * 0.95, 2.4, 3.3);
  return { k, dx, dy, swell: clamp(heft, 0.27, 0.40) / heft, end: { x: b.x1 * k + dx + 0.1, y: base, size }, world: { x: MIDDLE, y: b.y1 * k + dy + word * 1.12, size: word } };
}

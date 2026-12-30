// The name on the cover, and how it becomes the title. Pure: positions in cover tern (spine at x = 0).
import type { Stroke } from '../core/types';
import { PAGE_H, PAGE_W } from './space';

/** Danish genitive: only an apostrophe after s, x and z. */
export const genitive = (name: string) => (/[sxz]$/i.test(name) ? '’' : 's');
export const cleanName = (typed: string) => typed.replace(/[\p{Cc}<>:"/\\|?*]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Dagmar';
export const bookTitle = (name: string) => `${name}${genitive(name)} verden`;

type Box = { x0: number; y0: number; x1: number; y1: number };
export type TitleLayout = {
  /** The handwriting: cover = p * k + (dx, dy). */
  k: number; dx: number; dy: number;
  /** Baseline start of the genitive ending, and centre of the word below it. */
  end: { x: number; y: number; size: number }; world: { x: number; y: number; size: number };
};

const box = (pts: readonly { x: number; y: number }[]): Box => pts.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), y0: Math.min(b.y0, p.y), x1: Math.max(b.x1, p.x), y1: Math.max(b.y1, p.y) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });

/** Free part of the cover: between the leather and the worn edge. */
const LEFT = 3.1, RIGHT = PAGE_W - 0.9, TOP = 2.4, LOW = PAGE_H * 0.62;
const MIDDLE = (LEFT + RIGHT) / 2;

export function layoutTitle(strokes: readonly Stroke[]): TitleLayout {
  const all = strokes.flatMap((s) => s.pts), b = all.length ? box(all) : { x0: 5, y0: 8, x1: 12, y1: 10 };
  const w = Math.max(0.5, b.x1 - b.x0), h = Math.max(0.5, b.y1 - b.y0);
  // The last letter decides where the ending stands and how tall it is.
  const last = box(all.filter((p) => p.x > b.x1 - Math.max(1.2, w * 0.2))), lh = all.length ? Math.max(0.6, last.y1 - last.y0) : h;
  const small = Math.min(lh, h * 0.75), size = Math.min(4.6, Math.max(1.9, small / 0.46));
  const k = Math.min(1, (RIGHT - LEFT - 0.5) / (w + size * 0.55), 6.2 / h);
  const endW = size * k * 0.55, cx = (b.x0 + b.x1) / 2 * k + endW / 2;
  const half = (w * k + endW) / 2, want = MIDDLE - cx;
  // Keep it where it was written as far as the cover allows; only ever nudge it to the middle.
  const lo = LEFT - (b.x0 * k), hi = RIGHT - half * 2 - b.x0 * k;
  const dx = Math.min(Math.max(want, Math.min(lo, hi)), Math.max(lo, hi));
  const y0 = b.y0 * k, dy = Math.min(Math.max(0, TOP - y0), LOW - 2.4 - (y0 + h * k));
  const base = (all.length ? last.y1 : b.y1) * k + dy, floor = b.y1 * k + dy;
  const word = Math.min(3.3, Math.max(2.3, size * k * 0.95));
  return { k, dx, dy, end: { x: b.x1 * k + dx + 0.08, y: base, size: size * k }, world: { x: MIDDLE, y: floor + word * 1.12, size: word } };
}

// Where everybody stands in the picture on the back of the book: rows as in an old school photograph, and nobody hidden. Pure; lengths in tern of that sheet, y down.
import type { Stroke, Tern } from '../core/types';
import { strokeWidth } from '../ink/strokes';
import { HEAD } from './animals/viskeren';
import { lerp } from '../core/math';
import { rng } from '../core/rng';
import { layoutTitle } from './title';

export type Box = { x0: Tern; y0: Tern; x1: Tern; y1: Tern };
/** k: picture tern to one of its own. x, y: where the corner of its own sheet lies. row: 0 is in front. */
export type Seat = { k: number; x: Tern; y: Tern; row: number };

/** The sheet on the back; the line the first row stands on; and Viskeren behind them all: size of its drawing, and where the corner of that lies. */
export const SHEET = { w: 11.8, h: 16.85, floor: 13.5 }, GIANT = { k: 0.305, x: SHEET.w / 2 - HEAD.x * 0.305, y: 13.35 - 44 * 0.305 };
const CX = SHEET.w / 2, ROOM = SHEET.w - 0.7, CHIN = GIANT.y + (HEAD.y + 5.9) * GIANT.k, CHEEK = 4.9 * GIANT.k;
/** Alone or nearly, one square of somebody's own sheet is this large. */
const LARGEST = 0.56, ROWS = 14;

/** What a drawing covers, its lines included. */
export function extent(strokes: readonly Stroke[]): Box {
  const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (const s of strokes) for (const p of s.pts) { const r = strokeWidth(s.tool, p.p) / 2; b.x0 = Math.min(b.x0, p.x - r); b.x1 = Math.max(b.x1, p.x + r); b.y0 = Math.min(b.y0, p.y - r); b.y1 = Math.max(b.y1, p.y + r); }
  return b;
}

type One = { i: number; w: number; h: number };
type Stood = { i: number; x: number; y: number; w: number; h: number; row: number };

/** boxes: oldest first. */
export function seat(boxes: readonly Box[]): Seat[] {
  const n = boxes.length;
  if (!n) return [];
  // A giraffe stays taller than a beetle, but in a crowd the beetle must still be found.
  const even = n < 4 ? 0.14 : lerp(0.2, 0.36, Math.min(1, n / 40));
  const all = boxes.map((b, i): One => { const w = b.x1 - b.x0, h = b.y1 - b.y0, k = (Math.max(h, w * 0.7, 0.8) / 5) ** -even; return { i, w: w * k, h: h * k }; }).sort((a, b) => a.h - b.h || a.i - b.i);
  let best: Stood[] = [], size = 0, had = 1;
  // One more row must be worth it: a few stand side by side, and only a crowd is stacked.
  const worth = n < 4 ? 9 : n < 7 ? 1.45 : lerp(1.32, 1.06, Math.min(1, (n - 7) / 18));
  for (let rows = 1; rows <= Math.min(n, ROWS); rows++) for (const rise of [0.45, 0.55, 0.66, 0.8, 0.95]) {
    if (rows === 1 && rise > 0.45) break;
    let lo = size * Math.max(1.02, worth ** (rows - had)), hi = LARGEST, found = stand(all, lo || 0.01, rows, rise);
    if (lo > LARGEST || !found) continue;
    for (let q = 0; q < 8; q++) { const k = q ? (lo + hi) / 2 : hi, s = stand(all, k, rows, rise); if (s) { found = s; lo = k; if (!q) break; } else hi = k; }
    best = found; size = lo; had = rows;
  }
  const out: Seat[] = [];
  for (const s of best) { const b = boxes[s.i]!, k = s.w / (b.x1 - b.x0); out[s.i] = { k, x: s.x - b.x0 * k, y: s.y - b.y1 * k, row: s.row }; }
  return out;
}

/** Everybody at this size in so many rows, each raised by `rise` of the one before it; null when somebody does not fit or cannot be seen. */
function stand(all: readonly One[], k: number, rows: number, rise: number): Stood[] | null {
  const out: Stood[] = [], wide = all.reduce((a, o) => a + o.w, 0);
  let y = SHEET.floor, i = 0, gone = 0;
  for (let row = 0; row < rows; row++) {
    const line: One[] = [];
    while (i < all.length && (row === rows - 1 || !line.length || (gone + all[i]!.w / 2) / wide < (row + 1) / rows)) { gone += all[i]!.w; line.push(all[i++]!); }
    if (!line.length) return null;
    const high = line[Math.floor((line.length - 1) * 0.7)]!.h * k, placed = row && row === rows - 1 ? last(line, k, y, row, out) : shuffled(line, k, y, row, out);
    if (!placed) return null;
    out.push(...placed);
    y -= Math.max(0.3, high * rise);
  }
  return out;
}
/** In the order they were drawn, if everybody can be seen like that; or else in another. */
function shuffled(line: One[], k: number, y: number, row: number, before: readonly Stood[]): Stood[] | null {
  const r = rng(row + 5);
  line.sort((a, b) => a.i - b.i);
  for (let q = 0; q < (row ? TRIES : 1); q++) {
    if (q > 2) for (let j = line.length - 1; j > 0; j--) { const m = Math.floor(r() * (j + 1)), o = line[j]!; line[j] = line[m]!; line[m] = o; }
    const s = lined(line, k, y, row, before, (q % 3) - 1);
    if (s) return s;
  }
  return null;
}
/** The tallest stand outside, and leave the middle to the face behind them. */
function last(line: readonly One[], k: number, y: number, row: number, before: readonly Stood[]): Stood[] | null {
  const tall = line.slice().reverse();
  for (let q = 0; q < TRIES; q++) {
    const s = lined([...tall.filter((_, j) => (j + (q >> 1)) % 2 === q % 2), ...tall.filter((_, j) => (j + (q >> 1)) % 2 !== q % 2).reverse()], k, y, row, before, (q % 3) - 1);
    if (s) return s;
  }
  return null;
}
const TRIES = 9;

/** One row, shoulder to shoulder. to: -1, 0, 1, half a step to one side. */
function lined(line: readonly One[], k: number, y: number, row: number, before: readonly Stood[], to: number): Stood[] | null {
  const n = line.length, sum = line.reduce((a, o) => a + o.w * k, 0), slack = ROOM - sum;
  if (slack < -0.03 * sum) return null;
  const gap = n > 1 ? Math.min(slack / (n - 1), 0.08 + 0.26 * sum / n) : 0, span = sum + gap * (n - 1), out: Stood[] = [];
  let x = CX - span / 2 + (row || before.length ? to : 0) * Math.min((ROOM - span) / 2, 0.5 * span / n);
  for (const o of line) {
    const s = { i: o.i, x, y, w: o.w * k, h: o.h * k, row }, top = y - s.h;
    if (top < (Math.abs(x + s.w / 2 - CX) > CHEEK + s.w * 0.42 ? 0.45 : CHIN + 0.1) || !seen(s, before)) return null;
    out.push(s);
    x += s.w + gap;
  }
  return out;
}

/** More than half of it, and nearly all of its upper part, is not behind anybody. Boxes are not full, so this is on the safe side. */
export function seen(a: Omit<Stood, 'i'>, before: readonly Omit<Stood, 'i'>[]): boolean {
  const front = before.filter((b) => b.row < a.row && b.x < a.x + a.w && b.x + b.w > a.x && b.y - b.h < a.y);
  if (!front.length) return true;
  let free = 0, head = 0;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) {
    const x = a.x + a.w * (i + 0.5) / 5, y = a.y - a.h * (1 - (j + 0.5) / 6);
    if (front.some((b) => x > b.x + b.w * 0.06 && x < b.x + b.w * 0.94 && y > b.y - b.h * 0.94 && y < b.y)) continue;
    free++; if (j < 3) head++;
  }
  return free >= 18 && head >= 13;
}

/** Seconds the pen takes for each of so many. Quicker, the more there are: a crowd is never more than some twenty seconds. */
export const paceOf = (n: number) => Math.min(2.6 / n ** 0.55, 16 / n);

/** A name written by hand, as it stands on the cover, on one line with what follows it in type. wide: how wide that is at size 1. k, x, y: how the strokes are laid, y from the line. rest: the type. */
export function signature(strokes: readonly Stroke[], wide: number): { k: number; x: Tern; y: Tern; rest: { x: Tern; w: Tern; size: Tern } } {
  const l = layoutTitle(strokes), b = extent(strokes), base = (l.end.y - l.dy) / l.k, name = (b.x1 - b.x0) * l.k, room = SHEET.w - 1;
  // Neither into the feet of those above nor into the date.
  let q = Math.min(1.22 / l.end.size, 1.35 / Math.max(0.1, (base - b.y0) * l.k), 0.42 / Math.max(0.1, (b.y1 - base) * l.k)), size = Math.max(0.9, l.end.size * q);
  const over = Math.max(1, (name * q + 0.06 + wide * size) / room);
  q /= over; size /= over;
  const k = l.k * q, w = wide * size, x = (SHEET.w - name * q - 0.06 - w) / 2;
  return { k, x: x - b.x0 * k, y: -base * k, rest: { x: x + name * q + 0.06, w, size } };
}

const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
/** 1. januar 2027 */
export function dateLine(iso: string | undefined): string {
  const d = new Date(iso ?? Date.now()), t = Number.isNaN(d.getTime()) ? new Date() : d;
  return `${t.getDate()}. ${MONTHS[t.getMonth()]} ${t.getFullYear()}`;
}

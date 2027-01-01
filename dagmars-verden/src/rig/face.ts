// What somebody drew as a face: where the eyes are, so that they can blink and look.
import { clamp } from '../core/math';
import type { Stroke, Tern } from '../core/types';

type Round = { x: Tern; y: Tern; rx: Tern; ry: Tern };
export type Eye = Round & { /** What it looks with: the dark inside a ring, or all of it. */ pupil: { x: Tern; y: Tern; r: Tern; /** Dark all through. */ full: boolean }; /** A ring with something in it, or with nothing. */ hollow: boolean; /** Every stroke that belongs to it. */ of: number[] };
export type Face = { eyes: Eye[]; mouth: Round | null; box: { x0: Tern; y0: Tern; x1: Tern; y1: Tern } };

/** Half the width of an ordinary line, and the eyes there is room for. */
const LINE = 0.12, MOST = 8;
type Mark = Round & { i: number; pen: boolean; len: number; /** Closed, or scribbled full: something round. */ round: boolean; full: boolean };

function mark(s: Stroke, i: number): Mark {
  const p = s.pts.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, len = 0;
  p.forEach((q, k) => { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); if (k) len += Math.hypot(q.x - p[k - 1]!.x, q.y - p[k - 1]!.y); });
  if (!p.length) return { i, x: 0, y: 0, rx: 0, ry: 0, pen: false, len: 0, round: false, full: false };
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = (x1 - x0) / 2, h = (y1 - y0) / 2, rx = w + LINE, ry = h + LINE, around = Math.PI * (w + h), a = p[0]!, b = p[p.length - 1]!;
  const dot = Math.max(w, h) < 0.24, full = dot || len > 1.75 * around, closed = Math.hypot(a.x - b.x, a.y - b.y) < 0.35 * (w + h) + 0.12 && len > 0.72 * around;
  // A ring keeps its distance to the middle; a letter or a zigzag does not.
  let off = 0; for (const q of p) off += Math.abs(Math.hypot((q.x - x) / rx, (q.y - y) / ry) - 0.9);
  const even = off / p.length < 0.2, shape = rx / ry;
  return { i, x, y, rx, ry, pen: s.tool === 'pen', len, full, round: shape > 0.36 && shape < 2.8 && (dot || full || closed && even) };
}
const within = (a: Round, b: Round) => a !== b && Math.hypot((a.x - b.x) / b.rx, (a.y - b.y) / b.ry) < 0.8 && a.rx < b.rx * 0.9 && a.ry < b.ry * 0.9;
const size = (a: Round) => Math.sqrt(a.rx * a.ry);

/** Never refuses anything. Without eyes in it the drawing is to blink as a whole. */
export function readFace(strokes: readonly Stroke[]): Face {
  const all = strokes.map(mark).filter((m) => m.rx > 0);
  if (!all.length) return { eyes: [], mouth: null, box: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  const box = all.reduce((b, m) => ({ x0: Math.min(b.x0, m.x - m.rx), y0: Math.min(b.y0, m.y - m.ry), x1: Math.max(b.x1, m.x + m.rx), y1: Math.max(b.y1, m.y + m.ry) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
  const wide = Math.max(box.x1 - box.x0, 1), high = Math.max(box.y1 - box.y0, 1), few = all.length < 3;
  // Too big for an eye in this face, unless there is nothing but eyes.
  const rounds = all.filter((m) => m.round && m.rx < 2.9 && m.ry < 2.9 && (few || m.rx < 0.34 * wide && (m.ry < 0.45 * high || m.rx < 0.29 * wide)));
  // What has two things side by side in it, or a whole eye, is a head or a pair of glasses.
  const inside = new Map(rounds.map((m) => [m, rounds.filter((q) => within(q, m))])), frame = (m: Mark) => { const own = inside.get(m)!; return own.some((a) => own.some((b) => Math.abs(a.x - b.x) > a.rx + b.rx) || !a.full && inside.get(a)!.length > 0); };
  const shells = rounds.filter((m) => !frame(m)), found = shells.filter((m) => !shells.some((q) => within(m, q)));
  const eye = (m: Mark): Eye => {
    const own = inside.get(m)!, dark = own.filter((q) => q.pen).sort((a, b) => Number(b.full) - Number(a.full) || size(b) - size(a))[0];
    const of = all.filter((q) => q === m || Math.abs(q.x - m.x) + q.rx <= m.rx + 0.1 && Math.abs(q.y - m.y) + q.ry <= m.ry + 0.1).map((q) => q.i), hollow = !m.full && m.pen, at = dark && hollow ? dark : m;
    return { x: m.x, y: m.y, rx: m.rx, ry: m.ry, hollow, of, pupil: { x: at.x, y: at.y, r: hollow && !dark ? 0.45 * Math.min(m.rx, m.ry) : Math.min(at.rx, at.ry), full: at.full } };
  };
  // Two alike beside each other, the higher the better; then whatever else is like them, and not below them.
  const up = (m: Round) => (m.y - box.y0) / high, rich = (m: Mark) => (inside.get(m)!.length ? 0.35 : 0) + (m.pen ? 0.2 : 0);
  let best: [Mark, Mark] | null = null, most = -0.25;
  const some = found.sort((a, b) => size(b) - size(a)).slice(0, 60);
  some.forEach((a, i) => { for (const b of some.slice(i + 1)) {
    const apart = Math.abs(a.x - b.x), s = size(b) / size(a), lean = Math.abs(a.y - b.y) / Math.max(apart, 0.1);
    if (s < 0.45 || lean > 0.55 || apart < (a.rx + b.rx) * 0.9) continue;
    const v = s - 1.4 * lean - 1.6 * Math.max(0, up(a) - 0.25) + rich(a) + rich(b) + 0.35 * Math.min(1, size(a)) - 0.9 * Math.abs((a.x + b.x) / 2 - (box.x0 + box.x1) / 2) / wide;
    if (v > most) { most = v; best = [a, b]; }
  } });
  let chosen: Mark[] = [];
  if (best) { const [a, b] = best as [Mark, Mark], y = (a.y + b.y) / 2; chosen = [a, b, ...some.filter((m) => m !== a && m !== b && size(m) > 0.62 * size(b) && size(m) < 1.6 * size(a) && m.y < y + 1.2 * size(a) && rich(m) >= Math.min(rich(a), rich(b)))].slice(0, MOST); }
  else if (some.length) { const one = [...some].sort((a, b) => rich(b) - up(b) - rich(a) + up(a))[0]!; if (few || up(one) < 0.6 || inside.get(one)!.length) chosen = [one]; }
  // A stroke belongs to one eye only.
  const taken = new Set<number>(), eyes = chosen.map(eye).filter((e) => { e.of = e.of.filter((i) => !taken.has(i)); e.of.forEach((i) => taken.add(i)); return e.of.length > 0; });
  // Under the eyes, across: the widest of it.
  const ex = eyes.length ? eyes.reduce((s, e) => s + e.x, 0) / eyes.length : 0, ey = eyes.length ? Math.max(...eyes.map((e) => e.y + e.ry)) : 1e9;
  const lips = all.filter((m) => m.pen && !taken.has(m.i) && m.y > ey && m.rx > 1.15 * m.ry && m.rx < 0.45 * wide + 1 && Math.abs(m.x - ex) < 0.28 * wide).sort((a, b) => b.rx - a.rx)[0];
  return { eyes, mouth: lips ? { x: lips.x, y: lips.y, rx: clamp(lips.rx, 0.3, 4), ry: clamp(lips.ry, 0.3, 2) } : null, box };
}

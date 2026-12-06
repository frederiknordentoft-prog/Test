import { AIR, EARTH, SKILL_COUNT, STEEL } from './constants';

type Op = { op?: 'add' | 'cut'; m?: 'earth' | 'steel'; r?: number; f?: number };
export type Shape =
  | (Op & { k: 'rect'; x: number; y: number; w: number; h: number })
  | (Op & { k: 'ell'; x: number; y: number; rx: number; ry: number })
  | (Op & { k: 'poly'; p: number[] });

export interface Spot {
  x: number;
  y: number;
}
export interface Hazard {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'lava' | 'water';
}
/** One recorded skill assignment: [tick, walker id, skill]. */
export type Move = [number, number, number];
/**
 * A step of a level's reference solution: give walker `w` skill `s` once it has
 * passed x (in its walking direction), is at or below y, and the clock is at least t.
 */
export interface PlanStep {
  w: number;
  s: number;
  x?: number;
  y?: number;
  t?: number;
}

export interface LevelDef {
  id: string;
  name: string;
  world: 0 | 1 | 2 | 3;
  /** Also unlocked once this level has a star (lets a world open before the levels listed before it). */
  unlockAfter?: string;
  hint: string;
  w: number;
  h: number;
  seed: number;
  total: number; // walkers released
  need: number; // to pass (1 star)
  good: number; // 2 stars
  best: number; // 3 stars (proven reachable by the stored solution)
  rate: number; // ticks between releases
  skills: number[]; // uses per skill, in skill-bar order
  start: (Spot & { dir?: 1 | -1 })[];
  exits: Spot[];
  hazards?: Hazard[];
  lamps?: (Spot & { c?: number })[];
  shapes: Shape[];
  solution?: PlanStep[];
}

// ---------- deterministic value noise (also used by the renderer for decor) ----------
function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h & 0xffff) / 0xffff;
}

export function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s);
  const b = hash(xi + 1, yi, s);
  const c = hash(xi, yi + 1, s);
  const d = hash(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

function fbm(x: number, y: number, s: number): number {
  return noise(x, y, s) * 0.7 + noise(x * 2.3, y * 2.3, s + 7) * 0.3;
}

// ---------- rasterizer ----------
function insidePoly(p: number[], x: number, y: number): boolean {
  let inside = false;
  const n = p.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2];
    const yi = p[i * 2 + 1];
    const xj = p[j * 2];
    const yj = p[j * 2 + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function bounds(s: Shape): [number, number, number, number] {
  if (s.k === 'rect') return [s.x, s.y, s.x + s.w, s.y + s.h];
  if (s.k === 'ell') return [s.x - s.rx, s.y - s.ry, s.x + s.rx, s.y + s.ry];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < s.p.length; i += 2) {
    x0 = Math.min(x0, s.p[i]);
    x1 = Math.max(x1, s.p[i]);
    y0 = Math.min(y0, s.p[i + 1]);
    y1 = Math.max(y1, s.p[i + 1]);
  }
  return [x0, y0, x1, y1];
}

function inside(s: Shape, x: number, y: number): boolean {
  if (s.k === 'rect') return x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h;
  if (s.k === 'ell') {
    const dx = (x - s.x) / s.rx;
    const dy = (y - s.y) / s.ry;
    return dx * dx + dy * dy <= 1;
  }
  return insidePoly(s.p, x, y);
}

/** Rasterizes a level's shapes into a terrain mask. Pure and deterministic. */
export function buildMask(def: LevelDef): Uint8Array {
  const { w, h } = def;
  const mask = new Uint8Array(w * h);
  def.shapes.forEach((s, si) => {
    const r = s.r ?? (s.m === 'steel' ? 0 : 3);
    const f = s.f ?? 1 / 14;
    const val = s.op === 'cut' ? AIR : s.m === 'steel' ? STEEL : EARTH;
    const [bx0, by0, bx1, by1] = bounds(s);
    const x0 = Math.max(0, Math.floor(bx0 - r - 1));
    const y0 = Math.max(0, Math.floor(by0 - r - 1));
    const x1 = Math.min(w - 1, Math.ceil(bx1 + r + 1));
    const y1 = Math.min(h - 1, Math.ceil(by1 + r + 1));
    const seed = def.seed * 31 + si * 7;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        let px = x + 0.5;
        let py = y + 0.5;
        if (r > 0) {
          px += r * fbm(x * f, y * f, seed);
          py += r * fbm(x * f + 31.7, y * f + 17.3, seed + 3);
        }
        if (inside(s, px, py)) mask[y * w + x] = val;
      }
    }
  });
  // Every portal stands on a flat stone pad with clear air above it.
  for (const e of def.exits) {
    for (let y = e.y - 16; y <= e.y + 4; y++) {
      for (let x = e.x - 12; x <= e.x + 12; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        if (y <= e.y && Math.abs(x - e.x) <= 10) mask[y * w + x] = AIR;
        else if (y > e.y) mask[y * w + x] = mask[y * w + x] === STEEL ? STEEL : EARTH;
      }
    }
  }
  return mask;
}

export function skillsOf(def: LevelDef): number[] {
  const out = new Array(SKILL_COUNT).fill(0);
  def.skills.forEach((n, i) => (out[i] = n));
  return out;
}

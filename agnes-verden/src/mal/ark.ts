import type { G } from '../engine/scene';
import { TAU, clamp } from '../engine/util';
import type { Page } from '../art/pages';

export const laerred = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const pen = (c: HTMLCanvasElement) => c.getContext('2d')!;
export type Boks = [number, number, number, number];
const FLISE = 256, LOFT = 7.5e6;
/** Én handling, som kan fortrydes: kun de fliser, den har rørt, er gemt. null = flisen var tom. */
export interface Op { f: Map<number, HTMLCanvasElement | null>; doed?: boolean; /** Lægger det tilbage, der ikke er på lærredet. */ tilbage?: () => void }

/**
 * Tegnearket: ét gennemsigtigt lærred. Alt tegnes med (0, 0) midt på arket.
 * Fortryd gemmer kun de rørte fliser, så en lang streg fylder lidt og der aldrig ligger et ekstra ark i fuld størrelse.
 */
export class Ark {
  c: HTMLCanvasElement; g: G; ops: Op[] = []; nu: Op | null = null;
  private nx: number; private ny: number; private brugt = new Set<number>(); private fri: HTMLCanvasElement[] = [];
  constructor(public w: number, public h: number, public q: number) { this.c = laerred(w * q, h * q); this.g = pen(this.c); this.nx = Math.ceil(this.c.width / FLISE); this.ny = Math.ceil(this.c.height / FLISE); }
  begynd(): Op { return (this.nu ??= { f: new Map() }); }
  slut() { const o = this.nu; this.nu = null; if (!o || (!o.f.size && !o.tilbage)) return; this.ops.push(o); this.trim(); }
  private trim() { let sum = 0; for (let i = this.ops.length - 1; i >= 0; i--) { for (const c of this.ops[i].f.values()) if (c) sum += FLISE * FLISE; if ((sum > LOFT && i < this.ops.length - 1) || this.ops.length - i > 40) { for (const o of this.ops.splice(0, i + 1)) this.glem(o); break; } } }
  private glem(o: Op) { for (const c of o.f.values()) if (c) { if (this.fri.length < 8) this.fri.push(c); else c.width = 0; } o.f.clear(); }
  /** Gemmer fliserne under et område, før der tegnes. */
  roer(o: Op, x0: number, y0: number, x1: number, y1: number) {
    if (o.doed) return; const { q } = this, W = this.w / 2, H = this.h / 2, a = Math.max(0, Math.floor(((x0 + W) * q - 2) / FLISE)), b = Math.min(this.nx - 1, Math.floor(((x1 + W) * q + 2) / FLISE)), c = Math.max(0, Math.floor(((y0 + H) * q - 2) / FLISE)), d = Math.min(this.ny - 1, Math.floor(((y1 + H) * q + 2) / FLISE));
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const k = y * this.nx + x; if (o.f.has(k)) continue; let m: HTMLCanvasElement | null = null;
      if (this.brugt.has(k)) { m = this.fri.pop() ?? laerred(FLISE, FLISE); const g = pen(m); g.globalCompositeOperation = 'copy'; g.drawImage(this.c, x * FLISE, y * FLISE, FLISE, FLISE, 0, 0, FLISE, FLISE); } this.brugt.add(k); o.f.set(k, m); }
  }
  /** Er flisen under punktet allerede gemt i handlingen? */
  har(o: Op, x: number, y: number) { return o.f.has(Math.floor(((y + this.h / 2) * this.q) / FLISE) * this.nx + Math.floor(((x + this.w / 2) * this.q) / FLISE)); }
  /** Tegner i arkets mål med origo midt på arket. */
  paa(f: (g: G) => void) { const { g, q } = this; g.save(); g.setTransform(q, 0, 0, q, this.c.width / 2, this.c.height / 2); f(g); g.restore(); }
  fortryd(): Op | null {
    this.slut(); const o = this.ops.pop(); if (!o) return null; const { g } = this; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (const [k, c] of o.f) { const x = (k % this.nx) * FLISE, y = Math.floor(k / this.nx) * FLISE; g.clearRect(x, y, FLISE, FLISE); if (c) g.drawImage(c, x, y); else this.brugt.delete(k); }
    g.restore(); o.doed = true; this.glem(o); o.tilbage?.(); return o;
  }
  /** Tømmer arket. Kan fortrydes. */
  ryd() { const o = this.begynd(); this.roer(o, -this.w / 2, -this.h / 2, this.w / 2, this.h / 2); for (const [k, c] of o.f) if (!c) this.brugt.delete(k); this.brugt.clear(); const { g } = this; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.restore(); return o; }
  /** Er der slet intet på arket? Måles på et lillebitte billede. */
  tomt() { if (!this.brugt.size) return true; const c = laerred(80, 60), g = pen(c); g.drawImage(this.c, 0, 0, 80, 60); const d = g.getImageData(0, 0, 80, 60).data; c.width = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 6) return false; return true; }
  /** Alt slippes, når stedet forlades: Safari frigiver først lærreder, når de er tomme. */
  slip() { for (const o of this.ops) for (const c of o.f.values()) if (c) c.width = 0; for (const c of this.fri) c.width = 0; this.ops = []; this.fri = []; this.c.width = 0; }
}

/** Afstand til nærmeste udfyldte punkt (Felzenszwalb), i billedpunkter. */
export function afstande(on: (i: number) => boolean, w: number, h: number) {
  const D = new Float32Array(w * h), m = Math.max(w, h), f = new Float32Array(m), v = new Int32Array(m), z = new Float32Array(m + 1), BIG = 1e10;
  for (let i = 0; i < D.length; i++) D[i] = on(i) ? 0 : BIG;
  const pass = (n: number, o: number, s: number) => {
    for (let i = 0; i < n; i++) f[i] = D[o + i * s];
    let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
    for (let q = 1; q < n; q++) { let r = 0; do { const p = v[k]; r = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (r <= z[k] && --k > -1); k++; v[k] = q; z[k] = r; z[k + 1] = BIG; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; D[o + q * s] = Math.min(BIG, (q - p) ** 2 + f[p]); }
  };
  for (let x = 0; x < w; x++) pass(h, x, w);
  for (let y = 0; y < h; y++) pass(w, y * w, 1);
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]);
  return D;
}
/** Alt, der hænger sammen med startpunkterne. */
export function oversvoem(w: number, h: number, fri: (i: number) => boolean, start: number[]) {
  const m = new Uint8Array(w * h), st: number[] = []; for (const s of start) if (!m[s] && fri(s)) { m[s] = 1; st.push(s); }
  while (st.length) { const i = st.pop()!, x = i % w; const go = (j: number) => { if (!m[j] && fri(j)) { m[j] = 1; st.push(j); } }; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
  return m;
}
export const kanter = (w: number, h: number) => { const e: number[] = []; for (let x = 0; x < w; x++) e.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) e.push(y * w, y * w + w - 1); return e; };

/** Hvor hvert område i et motiv ligger (motivets egne mål). Måles én gang på et lillebitte lærred. */
const maalt = new WeakMap<Page, Boks[]>();
export function kasser(p: Page): Boks[] {
  let r = maalt.get(p); if (r) return r; const S = 8, W = 100, H = 80, c = laerred(W, H), g = c.getContext('2d', { willReadFrequently: true })!; r = [];
  for (const d of p.parts) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(1 / S, 0, 0, 1 / S, W / 2, H / 2); g.fill(d); g.lineWidth = 8; g.stroke(d);
    const a = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < W * H; i++) if (a[i * 4 + 3]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    r.push([(x0 - W / 2 - 1) * S, (y0 - H / 2 - 1) * S, (x1 - W / 2 + 2) * S, (y1 - H / 2 + 2) * S]);
  }
  c.width = 0; maalt.set(p, r); return r;
}
/** Klip til område i, uden det, der ligger ovenpå. i = -1: alt det, der ikke er et område. selv = false: kun det ovenpå klippes væk. */
export function klip(g: G, p: Page, i: number, selv = true) {
  const K = kasser(p), a = K[i]; if (i >= 0 && selv) g.clip(p.parts[i]);
  for (let j = i + 1; j < p.parts.length; j++) { const b = K[j]; if (a && (b[0] > a[2] || b[2] < a[0] || b[1] > a[3] || b[3] < a[1])) continue; const o = new Path2D(); o.rect(-2000, -2000, 4000, 4000); o.addPath(p.parts[j]); g.clip(o, 'evenodd'); }
}

/** Spejlinger om n akser gennem midten: 2n kopier. 0 = ingen spejling. */
export type Matrix = [number, number, number, number];
export function spejlinger(n: number): Matrix[] {
  if (!n) return [[1, 0, 0, 1]]; const l: Matrix[] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, c = Math.cos(a), s = Math.sin(a); l.push([c, s, -s, c], [-c, -s, -s, c]); }
  return l;
}
export const flyt = ([a, b, c, d]: Matrix, x: number, y: number) => [a * x + c * y, b * x + d * y] as const;
export const indenfor = (v: number, m: number) => clamp(v, -m, m);

/**
 * Lærreder med loft over. iPad Safari lukker sider, der bruger for mange billedpunkter,
 * så Legelandets billeder ligger i et lager, der selv smider det ud, ingen har kigget på længe.
 */
import type { G } from '../engine/scene';
import { quality } from '../art/kit';

interface Pic { c: HTMLCanvasElement; q: number; used: number }
const pics = new Map<string, Pic>();
let sum = 0, timer = 0;
/** Loftet over de gemte billeder, i billedpunkter, og hvor længe (ms) et billede må ligge ubrugt. */
const MAX = 9e6, KEEP = 9000;
const now = () => performance.now();
const area = (c: HTMLCanvasElement) => c.width * c.height;
const free = (c: HTMLCanvasElement) => { c.width = c.height = 0; }; // Safari frigiver først lærreder, når de er tomme
function drop(k: string) { const p = pics.get(k)!; sum -= area(p.c); free(p.c); pics.delete(k); }
/** Som sprite() i kit.ts, men med loft: tegner fn én gang omkring (0,0) og genbruger billedet. */
export function billede(g: G, key: string, w: number, h: number, fn: (g: G) => void, zoom = 1) {
  const q = quality * zoom; let p = pics.get(key);
  if (!p || p.q !== q) {
    if (p) drop(key);
    const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const m = c.getContext('2d')!;
    m.scale(q, q); m.translate(w / 2, h / 2); fn(m); p = { c, q, used: now() }; pics.set(key, p); sum += area(c); if (sum > MAX) ryd(); timer ||= window.setInterval(ryd, 1500);
  }
  p.used = now(); g.drawImage(p.c, -w / 2, -h / 2, w, h);
}
/** Som billede(), men med origo i øverste venstre hjørne. */
export function flade(g: G, k: string, w: number, h: number, f: (q: G) => void, zoom = 1) { g.save(); g.translate(w / 2, h / 2); billede(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }, zoom); g.restore(); }
/** Rydder det, ingen har set længe, og mere, hvis der er for meget. Uret stopper selv, når lageret er tomt. */
function ryd() {
  const t = now(); for (const [k, p] of pics) if (t - p.used > KEEP) drop(k);
  if (sum > MAX) for (const [k, p] of [...pics].sort((a, b) => a[1].used - b[1].used)) { if (sum <= MAX * 0.8 || t - p.used < 250) break; drop(k); }
  if (!pics.size) { clearInterval(timer); timer = 0; }
}
export function tomLager() { for (const k of [...pics.keys()]) drop(k); }

/** Baggrunden i fliser på en halv skærm. Kun de fliser, man kan se (og naboen i den retning, man er på vej), er i live. */
export class Fliser {
  private m = new Map<string, { c: HTMLCanvasElement; key: string; i: number }>(); private q = 0; private dir = 1; private was = 0;
  /** paint tegner hele verdenen; fliserne er udsnit af den. */
  constructor(private w: number, private h: number, private W: number, private paint: (g: G, key: string, x0: number, x1: number) => void) {}
  private get T() { return Math.ceil((this.w / 2) * quality) / quality; }
  private make(key: string, i: number) {
    const T = this.T, c = document.createElement('canvas'); c.width = Math.round(T * quality); c.height = Math.ceil(this.h * quality);
    const g = c.getContext('2d', { alpha: false })!; g.setTransform(quality, 0, 0, quality, -i * c.width, 0); g.save(); this.paint(g, key, i * T, (i + 1) * T); g.restore();
    const t = { c, key, i }; this.m.set(key + i, t); return t;
  }
  private span(cam: number) { const n = Math.ceil(this.W / this.T - 0.01), a = Math.max(0, Math.floor(cam / this.T)), b = Math.min(n - 1, Math.floor((cam + this.w - 0.5) / this.T)); return [a, b, n]; }
  /** Er alle synlige fliser klar? Laver højst én pr. kald, så overgangen ikke hakker. */
  ready(key: string, cam: number) { const [a, b] = this.span(cam); for (let i = a; i <= b; i++) if (!this.m.has(key + i)) { this.make(key, i); return false; } return true; }
  draw(g: G, key: string, cam: number) { const [a, b] = this.span(cam), T = this.T; for (let i = a; i <= b; i++) { const t = this.m.get(key + i) ?? this.make(key, i); g.drawImage(t.c, i * T, 0, T, t.c.height / quality); } }
  /** Rydder op, og gør den næste flise klar, mens man panorerer. */
  step(keys: string[], cam: number, calm: boolean) {
    if (this.q !== quality) { this.clear(); this.q = quality; }
    if (Math.abs(cam - this.was) > 0.5) this.dir = Math.sign(cam - this.was); this.was = cam;
    const [a, b, n] = this.span(cam), next = this.dir > 0 ? b + 1 : a - 1;
    for (const [k, t] of this.m) if (!keys.includes(t.key) || t.i < a - 1 || t.i > b + 1 || ((t.i < a || t.i > b) && (t.i !== next || keys.length > 1))) { free(t.c); this.m.delete(k); }
    if (calm && keys.length === 1 && b - a < 2 && next >= 0 && next < n && !this.m.has(keys[0] + next)) this.make(keys[0], next);
  }
  clear() { for (const t of this.m.values()) free(t.c); this.m.clear(); }
}

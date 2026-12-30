/**
 * Lærreder med loft over. iPad Safari lukker sider, der bruger for mange billedpunkter,
 * så Legelandets billeder ligger i et lager, der selv smider det ud, ingen har kigget på længe.
 */
import type { G } from '../engine/scene';
import { quality } from '../art/kit';

interface Pic { c: HTMLCanvasElement; want: number; used: number }
const pics = new Map<string, Pic>();
let sum = 0, timer = 0, trin = 1;
/** Loftet over de gemte billeder, i billedpunkter, og hvor længe (ms) et billede må ligge ubrugt. */
const MAX = 9e6, KEEP = 9000;
/** Så mange billedpunkter må ét billede eller én levende figur højst fylde. */
export const LOFT = 1e6;
const now = () => performance.now();
const area = (c: HTMLCanvasElement) => c.width * c.height;
const free = (c: HTMLCanvasElement) => { c.width = c.height = 0; }; // Safari frigiver først lærreder, når de er tomme
function drop(k: string) { const p = pics.get(k)!; sum -= area(p.c); free(p.c); pics.delete(k); }
/** Som sprite() i kit.ts, men med loft: tegner fn én gang omkring (0,0) og genbruger billedet. */
export function billede(g: G, key: string, w: number, h: number, fn: (g: G) => void, zoom = 1) {
  if (zoom !== 1) key += '@' + zoom; const want = quality * zoom; let p = pics.get(key);
  if (!p || p.want !== want) {
    if (p) drop(key);
    // Er der trængsel, bliver de forstørrede billeder lidt mindre skarpe, aldrig de almindelige
    const q = Math.min(zoom > 1 ? Math.max(quality, want * trin) : want, Math.sqrt(LOFT / (w * h)));
    const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const m = c.getContext('2d'); if (!m) { tomLager(); return; }
    m.scale(q, q); m.translate(w / 2, h / 2); fn(m); p = { c, want, used: now() }; pics.set(key, p); sum += area(c); if (sum > MAX) ryd(); timer ||= window.setInterval(ryd, 1500);
  }
  p.used = now(); g.drawImage(p.c, -w / 2, -h / 2, w, h);
}
/** Som billede(), men med origo i øverste venstre hjørne. */
export function flade(g: G, k: string, w: number, h: number, f: (q: G) => void, zoom = 1) { g.save(); g.translate(w / 2, h / 2); billede(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }, zoom); g.restore(); }
/** Rydder det, ingen har set længe, og mere, hvis der er for meget. Uret stopper selv, når lageret er tomt. */
function ryd() {
  const t = now(); for (const [k, p] of pics) if (t - p.used > KEEP) drop(k);
  if (sum > MAX) for (const [k, p] of [...pics].sort((a, b) => a[1].used - b[1].used)) { if (sum <= MAX * 0.8 || t - p.used < 250) break; drop(k); }
  if (sum > MAX && trin > 0.5) { trin -= 0.18; for (const [k, p] of [...pics]) if (p.want > quality * 1.01) drop(k); }
  if (!pics.size) { clearInterval(timer); timer = 0; }
}
/** Når vejret er skiftet: det gamle vejrs udgaver af tingene er dem, ingen har tegnet i det sidste øjeblik. */
export function smidGammelt() { const t = now(); for (const [k, p] of [...pics]) if (t - p.used > 200 && /^(py|st)/.test(k)) drop(k); }
export function tomLager() { for (const k of [...pics.keys()]) drop(k); trin = 1; }

/** Baggrunden i fliser på en tredjedel skærm. Kun de fliser, man kan se (og naboen i den retning, man er på vej), er i live. */
export class Fliser {
  private m = new Map<string, { c: HTMLCanvasElement; key: string; i: number }>(); private q = 0; private dir = 1; private was = 0;
  /** paint tegner hele verdenen; fliserne er udsnit af den. */
  constructor(private w: number, private h: number, private W: number, private paint: (g: G, key: string, x0: number, x1: number) => void) {}
  private get T() { return Math.ceil((this.w / 3) * quality) / quality; }
  private make(key: string, i: number) {
    // Bagtæppet nøjes med lidt under fuld opløsning: det er blødt i forvejen, og det sparer en fjerdedel, især mens to slags vejr mødes
    const T = this.T, q = Math.min(quality, Math.max(1.7, quality * 0.86)), c = document.createElement('canvas'); c.width = Math.round(T * q); c.height = Math.ceil(this.h * q);
    const k = c.width / T, g = c.getContext('2d', { alpha: false })!; g.setTransform(k, 0, 0, c.height / this.h, -i * c.width, 0); g.save(); this.paint(g, key, i * T, (i + 1) * T); g.restore();
    const t = { c, key, i }; this.m.set(key + i, t); return t;
  }
  private span(cam: number) { const n = Math.ceil(this.W / this.T - 0.01), a = Math.max(0, Math.floor(cam / this.T)), b = Math.min(n - 1, Math.floor((cam + this.w - 0.5) / this.T)); return [a, b, n]; }
  /** Er alle synlige fliser klar? Laver højst én pr. kald, så overgangen ikke hakker. */
  ready(key: string, cam: number) { const [a, b] = this.span(cam); for (let i = a; i <= b; i++) if (!this.m.has(key + i)) { this.make(key, i); return false; } return true; }
  draw(g: G, key: string, cam: number) { const [a, b] = this.span(cam), T = this.T; for (let i = a; i <= b; i++) { const t = this.m.get(key + i) ?? this.make(key, i); g.drawImage(t.c, i * T, 0, T, this.h); } }
  /** Strækker barnet ud over rummets ende, spejles kanten, så der aldrig er et hul. */
  kant(g: G, key: string, venstre: boolean) { const [, , n] = this.span(0), T = this.T, i = venstre ? 0 : n - 1, t = this.m.get(key + i); if (!t) return; const e = venstre ? 0 : this.W; g.save(); g.translate(e * 2, 0); g.scale(-1, 1); g.beginPath(); g.rect(venstre ? 0 : e - 90, 0, 90, this.h); g.clip(); g.drawImage(t.c, i * T, 0, T, this.h); g.restore(); }
  /** Rydder op, og gør den næste flise klar, mens man panorerer. */
  step(keys: string[], cam: number, calm: boolean) {
    if (this.q !== quality) { this.clear(); this.q = quality; }
    if (Math.abs(cam - this.was) > 0.5) this.dir = Math.sign(cam - this.was); this.was = cam;
    const [a, b, n] = this.span(cam), next = this.dir > 0 ? b + 1 : a - 1;
    for (const [k, t] of this.m) if (!keys.includes(t.key) || t.i < a - 1 || t.i > b + 1 || ((t.i < a || t.i > b) && (t.i !== next || keys.length > 1))) { free(t.c); this.m.delete(k); }
    if (calm && keys.length === 1 && b - a < 4 && next >= 0 && next < n && !this.m.has(keys[0] + next)) this.make(keys[0], next);
  }
  clear() { for (const t of this.m.values()) free(t.c); this.m.clear(); }
}

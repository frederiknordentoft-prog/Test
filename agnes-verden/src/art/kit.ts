import type { G } from '../engine/scene';
import { TAU, alpha, dark, light } from '../engine/util';

export const INK = '#3b2f4a';
export const PAL = { red: '#ff6258', orange: '#ff9a3d', yellow: '#ffcb3a', green: '#4fbf63', blue: '#3f9cf0', purple: '#9b6bdf', pink: '#ff8fba', brown: '#a9714b', cream: '#fff6e6', ink: INK };
export type Color = keyof typeof PAL;

export type Shape = (p: Path2D) => void;
export const path = (f: Shape) => { const p = new Path2D(); f(p); return p; };
export const circle = (x: number, y: number, r: number) => path((p) => p.arc(x, y, r, 0, TAU));
export const oval = (x: number, y: number, rx: number, ry: number, rot = 0) => path((p) => p.ellipse(x, y, rx, ry, rot, 0, TAU));
export const box = (x: number, y: number, w: number, h: number, r: number | number[] = 12) => path((p) => p.roundRect(x, y, w, h, r));
export const poly = (...pts: number[]) => path((p) => { for (let i = 0; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); });

/**
 * Modellervoks-look: lodret gradient, mørk kant forneden og lys kant foroven.
 * Uden blur og filter (Safari har ikke ctx.filter). y0/y1 er formens top og bund.
 */
export function clay(g: G, p: Path2D, color: string, y0: number, y1: number, depth = Math.min(9, (y1 - y0) * 0.09)) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, light(color, 0.2)); gr.addColorStop(0.55, color); gr.addColorStop(1, dark(color, 0.1));
  g.fillStyle = gr; g.fill(p);
  if (depth < 1) return;
  g.save(); g.clip(p);
  const rim = (dx: number, dy: number, style: string) => {
    const r = new Path2D(); r.rect(-3000, -3000, 6000, 6000);
    r.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
    g.fillStyle = style; g.fill(r, 'evenodd');
  };
  rim(-depth * 0.45, -depth, alpha(dark(color, 0.45), 0.24));
  rim(depth * 0.3, depth * 0.55, 'rgba(255,255,255,0.34)');
  g.restore();
}
export function fill(g: G, p: Path2D, c: string) { g.fillStyle = c; g.fill(p); }
export function line(g: G, c: string, w: number, f: (g: G) => void) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); f(g); g.stroke();
}
/** Blød kontaktskygge på jorden. */
export function shadow(g: G, x: number, y: number, rx: number, a = 0.2) {
  // Ét fælles billede til alle skygger: langt billigere end en ny gradient pr. figur pr. billede
  if (!blob) {
    blob = document.createElement('canvas'); blob.width = blob.height = 160; const b = blob.getContext('2d')!, gr = b.createRadialGradient(80, 80, 0, 80, 80, 80);
    gr.addColorStop(0, 'rgba(46,31,71,1)'); gr.addColorStop(0.6, 'rgba(46,31,71,.6)'); gr.addColorStop(1, 'rgba(46,31,71,0)'); b.fillStyle = gr; b.fillRect(0, 0, 160, 160);
  }
  const was = g.globalAlpha; g.globalAlpha = was * a; g.drawImage(blob, x - rx, y - rx * 0.26, rx * 2, rx * 0.52); g.globalAlpha = was;
}
let blob: HTMLCanvasElement | null = null;
export function gloss(g: G, x: number, y: number, rx: number, ry: number, rot = -0.5, a = 0.55) {
  g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
}

export interface Face { look?: { x: number; y: number }; blink?: number; happy?: boolean }
/** Et øjenpar med liv: blik, blink og glade buer. */
export function eyes(g: G, x: number, y: number, gap: number, r: number, f: Face = {}, white = false) {
  const lx = f.look?.x ?? 0, ly = f.look?.y ?? 0, b = f.blink ?? 0;
  for (const s of [-1, 1]) {
    const ex = x + (s * gap) / 2;
    if (f.happy || b > 0.85) {
      line(g, INK, r * 0.42, (c) => { if (f.happy) c.arc(ex, y + r * 0.45, r * 0.85, Math.PI * 1.12, Math.PI * 1.88); else { c.moveTo(ex - r * 0.8, y + r * 0.2); c.quadraticCurveTo(ex, y + r * 0.65, ex + r * 0.8, y + r * 0.2); } });
      continue;
    }
    g.save(); g.translate(ex, y); g.scale(1, 1 - b);
    if (white) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 1.62, 0, 0, TAU); g.fill(); }
    const m = white ? 0.55 : 0.22;
    g.translate(lx * r * m, ly * r * m);
    g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 1.08, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * 0.28, -r * 0.4, r * 0.36, 0, TAU); g.fill();
    g.globalAlpha *= 0.7; g.beginPath(); g.arc(r * 0.32, r * 0.42, r * 0.17, 0, TAU); g.fill();
    g.restore();
  }
}
export function cheeks(g: G, x: number, y: number, gap: number, r: number, c = '#ff7f8f', a = 0.42) {
  for (const s of [-1, 1]) {
    const cx = x + (s * gap) / 2, gr = g.createRadialGradient(cx, y, 0, cx, y, r);
    gr.addColorStop(0, alpha(c, a)); gr.addColorStop(1, alpha(c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(cx, y, r, 0, TAU); g.fill();
  }
}
/** Mund: open 0 = smil, 1 = helt åben. */
export function mouth(g: G, x: number, y: number, w: number, open: number) {
  if (open < 0.08) { line(g, INK, Math.max(2.5, w * 0.13), (c) => { c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + w * 0.5, x + w / 2, y); }); return; }
  const h = w * (0.35 + open * 0.6);
  const p = path((q) => { q.moveTo(x - w / 2, y - 1); q.quadraticCurveTo(x, y + w * 0.1, x + w / 2, y - 1); q.bezierCurveTo(x + w * 0.5, y + h, x - w * 0.5, y + h, x - w / 2, y - 1); });
  fill(g, p, '#8c2f45');
  g.save(); g.clip(p); fill(g, oval(x, y + h * 0.82, w * 0.34, h * 0.36), '#ff7f8f'); g.restore();
}

/** Blink og blik for alle figurer. seed forskyder, så de ikke blinker i takt. */
export function blinkAt(t: number, seed = 0) {
  const p = (t + seed * 1.37) % 3.7;
  return p < 0.16 ? Math.sin((p / 0.16) * Math.PI) : 0;
}

// ---- Forhåndstegnede sprites ----
/** Safari på iPad lukker siden, hvis lærrederne fylder for meget. Derfor et loft: det, der er længst siden blev brugt, ryger først. */
const LIMIT = 20e6;
/** Ét lærred på en iPad må højst have 4096 × 4096 billedpunkter. Er det større, bliver det bare tomt. */
const STOERST = 16e6;
interface Sprite { c: HTMLCanvasElement; q: number; at: number; /** Billedet, hvor den sidst blev tegnet (kun live). */ drawn?: number }
const cache = new Map<string, Sprite>();
let held = 0, frame = 0;
/** Kaldes én gang pr. billede. Det, der blev vist for ganske nylig, bliver aldrig smidt ud. */
export const nextFrame = () => { frame++; };
const drop = (k: string, e: Sprite) => { held -= e.c.width * e.c.height; e.c.width = e.c.height = 0; cache.delete(k); }; // Safari frigiver først lærreder, når de er tomme
export let quality = 2;
export function setQuality(q: number) { if (Math.abs(q - quality) > 0.01) { quality = q; clearSprites(); } }
/** Smider alle billeder ud, hvis nøgle begynder med prefix. */
export function dropSprites(prefix: string) { for (const [k, e] of [...cache]) if (k.startsWith(prefix)) drop(k, e); }
/** Tegner fn én gang i skærmens opløsning. fn tegner omkring (0,0); w/h er hele fladen. */
export function sprite(g: G, key: string, w: number, h: number, fn: (g: G) => void, zoom = 1) {
  const q = Math.min(quality * zoom, Math.sqrt(STOERST / (w * h))); if (zoom !== 1) key += '@' + zoom.toFixed(3);
  let e = cache.get(key);
  if (!e || e.q !== q) {
    if (e) drop(key, e);
    const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
    let cg = c.getContext('2d'); if (!cg) { for (const [k, o] of [...cache]) drop(k, o); cg = c.getContext('2d'); } // Safari sagde nej: ryd op, og prøv igen
    if (!cg) return;
    cg.scale(q, q); cg.translate(w / 2, h / 2); fn(cg);
    e = { c, q, at: frame }; cache.set(key, e); held += c.width * c.height;
    if (held > LIMIT) for (const [k, o] of [...cache].sort((a, b) => a[1].at - b[1].at)) { if (held <= LIMIT * 0.8 || frame - o.at < 3) break; drop(k, o); }
  }
  e.at = frame;
  g.drawImage(e.c, -w / 2, -h / 2, e.c.width / q, e.c.height / q); // billedpunkt for billedpunkt, så det står skarpt
}
/** Skifter de levende figurer langsommere, når iPad'en er presset (sættes af app.ts). */
let calmly = 2;
export const setPace = (n: number) => { calmly = n; };
/**
 * En levende figur, der er dyr at tegne: fornyes på hvert andet billede (30 gange i sekundet), mens flytning, hop og størrelse kører i fuld fart.
 * Kald den med samme nøgle hver gang. Som sprite() tegner fn omkring (0,0) midt på fladen.
 */
export function live(g: G, key: string, w: number, h: number, fn: (g: G) => void, zoom = 1) {
  const k = zoom === 1 ? key : key + '@' + zoom.toFixed(3), e = cache.get(k);
  if (e && e.q === quality * zoom) {
    if (e.drawn === undefined) e.drawn = frame - (cache.size % 2); // naboer fornyes ikke på samme billede
    else if (frame - e.drawn >= calmly) { e.drawn = frame; const m = e.c.getContext('2d')!; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, e.c.width, e.c.height); m.setTransform(e.q, 0, 0, e.q, (w / 2) * e.q, (h / 2) * e.q); fn(m); m.restore(); }
  }
  sprite(g, key, w, h, fn, zoom);
}
export function clearSprites() {
  for (const [k, e] of [...cache]) drop(k, e);
}

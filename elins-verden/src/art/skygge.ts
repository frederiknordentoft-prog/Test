import type { G } from '../engine/scene';
import type { Life } from './critters';
import { FIGS, type FigId } from './figures';
import { sprite } from './kit';

/** Det, tegningen virkelig fylder, i figurens egne enheder: ører, gevir og vinger med. `h` er kun kroppens højde. */
interface Fylde { x0: number; y0: number; x1: number; y1: number }
const maalt = new Map<string, Fylde>();
export function fylde(key: string, h: number, draw: (g: G, l: Life) => void): Fylde {
  let r = maalt.get(key); if (r) return r;
  const S = 220, k = 100 / h, ox = S / 2, oy = 176, c = document.createElement('canvas'); c.width = c.height = S;
  const q = c.getContext('2d', { willReadFrequently: true })!; q.translate(ox, oy); q.scale(k, k); draw(q, { t: 0.6 });
  const d = q.getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0;
  // Kun tydelige billedpunkter tæller, så en blød skygge på jorden ikke gør figuren bredere
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 150) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  c.width = c.height = 0; r = x1 > x0 ? { x0: (x0 - ox) / k, y0: (y0 - oy) / k, x1: (x1 + 1 - ox) / k, y1: (y1 + 1 - oy) / k } : { x0: -h / 2, y0: -h, x1: h / 2, y1: 0 };
  maalt.set(key, r); return r;
}
/** Ensfarvet skygge, der altid er hel: højst size høj og 1,35 × size bred (mid: 1,12), og fødderne står ved y = size / 2. To farver = forløb oppefra. mid = midt i feltet. */
export function skygge(g: G, key: string, h: number, draw: (g: G, l: Life) => void, size: number, color: string | readonly [string, string], mid = false) {
  sprite(g, `sil${key}${size}${color}${mid}`, size * 1.5, size * 1.25, (q) => {
    const r = fylde(key, h, draw), s = Math.min(size / (r.y1 - r.y0), (size * (mid ? 1.12 : 1.35)) / (r.x1 - r.x0));
    q.save(); q.translate(0, mid ? (s * (r.y1 - r.y0)) / 2 : size * 0.5); q.scale(s, s); q.translate(-(r.x0 + r.x1) / 2, -r.y1); draw(q, { t: 0.6 }); q.restore();
    // Gennemsigtige dele (vinger, is, spøgelset) lægges én gang oven i sig selv, så skyggen er tæt
    { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(q.canvas, 0, 0); q.restore(); }
    q.globalCompositeOperation = 'source-in'; let c: string | CanvasGradient; if (typeof color === 'string') c = color; else { c = q.createLinearGradient(0, -size * 0.45, 0, size * 0.45); color.forEach((k, i) => (c as CanvasGradient).addColorStop(i, k)); }
    q.fillStyle = c; q.fillRect(-size, -size, size * 2, size * 2); q.globalCompositeOperation = 'source-over';
  });
}
/** Figuren som ensfarvet skygge (til gaver, ønsker og samlebog). */
export const silhouette = (g: G, f: FigId, size: number, color = '#5a4a7a') => skygge(g, f, FIGS[f].h, FIGS[f].draw, size, color);

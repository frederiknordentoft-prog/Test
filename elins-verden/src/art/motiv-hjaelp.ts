/** Værktøjet til motiverne på Puslebordet: en stille baggrund, der gemmes, og levende figurer ovenpå. */
import type { G } from '../engine/scene';
import type { Env, Room } from '../store';
import type { WordId } from '../words';
import type { Life } from './critters';
import { TAU, clamp, dark, light } from '../engine/util';
import { heartPath } from '../engine/particles';
import { FIGS, type FigId } from './figures';
import { icon } from './icons';
import { envBack } from './envs';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, quality, sprite } from './kit';

export const MW = 720, MH = 540;
/** svaer: 1 = store, tydelige farver og figurer alle vegne, 3 = mange ens flader og små ting. */
export interface Motiv { id: string; svaer: 1 | 2 | 3; tegn: (g: G, t: number) => void }

const TRIN = [0.16, 0.25, 0.4, 0.6, 0.8, 1, 1.25];
/** Inde i f gemmes baggrunden ikke: billedet skal kun tegnes denne ene gang. */
export function enGang(f: () => void) { const foer = en; en = true; try { f(); } finally { en = foer; } }
let en = false;
/** Det stillestående lag. Gemmes i den størrelse, der er brug for lige nu: et lille billede på en hylde må ikke koste en hel skærm. */
export function lag(g: G, key: string, f: (q: G) => void) {
  if (en) { g.save(); f(g); g.restore(); return; }
  const m = g.getTransform(), k = Math.hypot(m.a, m.b) / quality, z = TRIN.find((s) => s >= k * 0.95) ?? 1.25;
  g.save(); g.translate(MW / 2, MH / 2); sprite(g, 'motiv' + key, MW, MH, (q) => { q.translate(-MW / 2, -MH / 2); f(q); }, z); g.restore();
}
/** Fugerne mellem n × m brikker, hen over et billede på w × h. Tappene peger frem og tilbage, som var de skåret ud. */
export const fuger = (n: number, m: number, w: number, h: number) => path((p) => {
  const bw = w / n, bh = h / m, k = Math.min(bw, bh) * 0.2;
  // En kant fra (0,0) og L hen ad aksen; d er siden, tappen går ud til
  const kant = (x: number, y: number, L: number, op: boolean, d: number) => { const q = (a: number, b: number): [number, number] => (op ? [x + b * d, y + a] : [x + a, y + b * d]), c = L / 2; p.moveTo(x, y); p.lineTo(...q(c - k * 0.5, 0)); p.bezierCurveTo(...q(c - k * 0.1, -k * 0.1), ...q(c - k * 1.15, k * 0.75), ...q(c - k * 0.55, k * 1.15)); p.bezierCurveTo(...q(c - k * 0.25, k * 1.4), ...q(c + k * 0.25, k * 1.4), ...q(c + k * 0.55, k * 1.15)); p.bezierCurveTo(...q(c + k * 1.15, k * 0.75), ...q(c + k * 0.1, -k * 0.1), ...q(c + k * 0.5, 0)); p.lineTo(...q(L, 0)); };
  for (let j = 0; j < m; j++) for (let i = 1; i < n; i++) kant(i * bw, j * bh, bh, true, (i + j) % 2 ? 1 : -1);
  for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) kant(i * bw, j * bh, bw, false, (i + j) % 2 ? -1 : 1);
});
/** Én puslebrik, halv side r, midt i (0, 0). sider: oven, højre, neden, venstre; 1 = tap, -1 = hak, 0 = lige kant. */
export const brik = (r: number, sider: readonly number[]) => path((p) => {
  p.moveTo(-r, -r); sider.forEach((d, i) => {
    const c = [1, 0, -1, 0][i], s = [0, 1, 0, -1][i], q = (a: number, b: number): [number, number] => [a * c - (-r - b * d) * s, a * s + (-r - b * d) * c];
    if (d) { const k = r * 0.44; p.lineTo(...q(-k * 0.5, 0)); p.bezierCurveTo(...q(-k * 0.1, -k * 0.1), ...q(-k * 1.15, k * 0.75), ...q(-k * 0.55, k * 1.15)); p.bezierCurveTo(...q(-k * 0.25, k * 1.4), ...q(k * 0.25, k * 1.4), ...q(k * 0.55, k * 1.15)); p.bezierCurveTo(...q(k * 1.15, k * 0.75), ...q(k * 0.1, -k * 0.1), ...q(k * 0.5, 0)); } p.lineTo(...q(r, 0));
  }); p.closePath();
});
/** Et motiv: baggrund, det levende og evt. en stille forgrund, som figurerne står bag. */
export const motiv = (id: string, svaer: Motiv['svaer'], bag: (g: G) => void, liv: (g: G, t: number) => void, for_?: (g: G) => void, top?: (g: G, t: number) => void): Motiv =>
  ({ id, svaer, tegn: (g, t) => { lag(g, id, bag); liv(g, t); if (for_) lag(g, id + 'F', for_); top?.(g, t); } });

export const at = (g: G, x: number, y: number, s: number, f: (g: G) => void, rot = 0, flip = false) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(flip ? -s : s, s); f(g); g.restore(); };
/** En figur med fødderne i (x, y). i forskyder, så de ikke gør det samme på samme tid. */
export const fig = (g: G, id: FigId, x: number, y: number, s: number, t: number, i: number, l: Partial<Life> = {}, flip = false) => at(g, x, y, s, () => FIGS[id].draw(g, { t: t + i * 1.3, happy: glad(t, i), ...l }), 0, flip);
/** Figurerne griner på skift. Ved t = 1 er netop hver tredje glad. */
export const glad = (t: number, i: number) => Math.sin(t * 0.9 - 0.9 + (i * TAU) / 3 + 1.57) > 0.6;
export const hop = (t: number, i: number, h: number, fart = 3) => -Math.abs(Math.sin(t * fart + i * 1.1)) * h;
export const ik = (g: G, w: WordId, x: number, y: number, s: number, rot = 0, flip = false) => at(g, x, y, s, () => icon(g, w), rot, flip);
/** Et udsnit af et af Legelandets steder: (x, y) er udsnittets øverste venstre hjørne, k er størrelsen. */
export const kulisse = (g: G, e: Env, x: number, y: number, k: number, nat = false, w = 1180, h = 820, weather: Room['weather'] = 'sol', x0 = x, x1 = x + MW / k) => { g.save(); g.scale(k, k); g.translate(-x, -y); envBack(g, e, w, h, nat ? 'nat' : 'dag', { weather, x0, x1 }); g.restore(); };
/** Lys, der trækker øjet ind, og en smule dybde i kanten. */
export const straaler = (g: G, x: number, y: number, n: number, c: string) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = a + TAU / n / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 1000, y + Math.sin(a) * 1000); g.lineTo(x + Math.cos(b) * 1000, y + Math.sin(b) * 1000); g.fill(); } };
export const hjerte = (g: G, x: number, y: number, r: number, c: string) => { const p = new Path2D(); heartPath(p, r); at(g, x, y, 1, () => { clay(g, p, c, -r, r, r > 14 ? 3 : 0); if (r > 14) gloss(g, -r * 0.45, -r * 0.4, r * 0.2, r * 0.14); }); };
export const ballon = (g: G, x: number, y: number, s: number, c: string, t: number, snor = 90) => at(g, x + Math.sin(t * 1.3 + x) * 4, y + Math.sin(t * 1.7 + x) * 5, s, () => {
  line(g, 'rgba(255,255,255,.9)', 3, (q) => { q.moveTo(0, 44); q.quadraticCurveTo(12, 44 + snor / 2, 0, 44 + snor); });
  sprite(g, 'mtballon' + c, 110, 130, (q) => { clay(q, path((p) => { p.moveTo(-8, 52); p.lineTo(0, 40); p.lineTo(8, 52); p.closePath(); }), dark(c, 0.1), 40, 52, 1); clay(q, path((p) => { p.moveTo(0, 44); p.bezierCurveTo(-26, 30, -46, 10, -46, -14); p.bezierCurveTo(-46, -42, -24, -58, 0, -58); p.bezierCurveTo(24, -58, 46, -42, 46, -14); p.bezierCurveTo(46, 10, 26, 30, 0, 44); }), c, -58, 44, 6); gloss(q, -20, -32, 7, 13, 0.5, 0.65); }, 1.2);
}, Math.sin(t * 1.3 + x) * 0.05);
/** En fisk, der ser mod højre. */
export const fisk = (g: G, x: number, y: number, s: number, c: string, c2: string, t: number, flip = false) => at(g, x, y, s, () => {
  const v = Math.sin(t * 7 + x) * 0.16; g.save(); g.translate(-30, 0); g.transform(1 - Math.abs(v), v * 0.4, 0, 1, 0, 0); clay(g, path((p) => { p.moveTo(4, 0); p.bezierCurveTo(-16, -10, -24, -30, -36, -27); p.quadraticCurveTo(-27, 0, -36, 27); p.bezierCurveTo(-24, 30, -16, 10, 4, 0); }), c2, -28, 28, 3); g.restore();
  clay(g, path((p) => { p.moveTo(-14, -22); p.quadraticCurveTo(4, -50, 22, -24); p.closePath(); }), c2, -44, -20, 2);
  const p = path((q) => { q.moveTo(-38, 0); q.bezierCurveTo(-22, -38, 30, -38, 46, 0); q.bezierCurveTo(30, 36, -22, 36, -38, 0); }); clay(g, p, c, -30, 30, 5); g.save(); g.clip(p); for (const a of [-18, 2]) line(g, light(c2, 0.2), 8, (q) => { q.moveTo(a, -34); q.quadraticCurveTo(a + 9, 0, a, 34); }); g.restore();
  clay(g, path((q) => { q.moveTo(-4, 6); q.quadraticCurveTo(-20, 12, -18, 24); q.quadraticCurveTo(-4, 24, 6, 12); q.closePath(); }), c2, 4, 24, 2);
  fill(g, circle(27, -6, 9), '#ffffff'); fill(g, circle(29, -5, 6), '#3b2f4a'); fill(g, circle(27, -8, 2.2), '#ffffff'); line(g, '#3b2f4a', 2.6, (q) => { q.moveTo(34, 9); q.quadraticCurveTo(40, 11, 43, 5); });
}, 0, flip);
/** Halmhat, kurvebund eller andet flettet. */
export const flet = (g: G, p: Path2D, x0: number, x1: number, y0: number, y1: number, c: string) => { clay(g, p, c, y0, y1, 6); g.save(); g.clip(p); for (let y = y0, r = 0; y < y1; y += 16, r++) for (let x = x0 + (r % 2) * 11; x < x1; x += 22) line(g, r % 2 ? dark(c, 0.16) : light(c, 0.35), 6, (q) => { q.moveTo(x, y + 8); q.quadraticCurveTo(x + 8, y + 13, x + 16, y + 8); }); g.restore(); };
/** Krydstern, der glimter. */
export const glimt = (g: G, x: number, y: number, r: number, k: number, c = '#ffffff') => { const a = 0.35 + 0.65 * Math.max(0, Math.sin(k)); g.save(); g.globalAlpha *= a; g.translate(x, y); g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const v = (i * Math.PI) / 4, q = i % 2 ? r * 0.24 : r * (0.7 + a * 0.3); g.lineTo(Math.cos(v) * q, Math.sin(v) * q); } g.fill(); g.restore(); };
/** Noget, der drysser ned i ro og begynder forfra: sne, blade, konfetti. */
export const drys = (g: G, t: number, n: number, fart: number, f: (g: G, i: number) => void, h = MH) => { for (let i = 0; i < n; i++) { const a = (i * 0.618) % 1, y = ((i * 0.377 + (t * fart * (0.7 + a * 0.6)) / h) % 1) * (h + 40) - 20, x = a * MW + Math.sin(t * 0.8 + i * 2) * 18; g.save(); g.translate(x, y); g.rotate(t * (i % 2 ? 1 : -1) + i); f(g, i); g.restore(); } };
export const tekst = (g: G, s: string, x: number, y: number, px: number, c: string) => { g.font = `700 ${px}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
export const FARVER = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple, PAL.pink];
/** Drage i snor, der vugger i vinden. */
export const vinddrage = (g: G, x: number, y: number, s: number, t: number) => at(g, x + Math.sin(t * 0.9) * 9, y + Math.cos(t * 1.3) * 7, s, () => {
  const h = (k: number): [number, number] => [-8 - k * 46 + Math.sin(k * 5 + t * 2) * 10, 62 + k * 74]; line(g, '#fffaf0', 3, (q) => { for (let k = 0; k <= 1; k += 0.1) q.lineTo(...h(k)); });
  [0.25, 0.55, 0.85].forEach((k, i) => { const [a, b] = h(k); for (const d of [-1, 1]) fill(g, path((p) => { p.moveTo(a, b); p.lineTo(a + d * 13, b - 8); p.lineTo(a + d * 13, b + 8); p.closePath(); }), FARVER[i * 2 + 1]); });
  const r = (pts: number[], c: string) => fill(g, path((p) => { for (let i = 0; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); }), c); clay(g, path((p) => { p.moveTo(0, -64); p.lineTo(46, -8); p.lineTo(0, 64); p.lineTo(-46, -8); p.closePath(); }), PAL.red, -64, 64, 5); r([0, -58, 0, -8, -40, -8], '#ffcb3a'); r([0, -8, 40, -8, 0, 57], '#4fb4f0'); line(g, 'rgba(255,255,255,.8)', 3, (q) => { q.moveTo(0, -60); q.lineTo(0, 60); q.moveTo(-42, -8); q.lineTo(42, -8); });
}, 0.32 + Math.sin(t * 1.1) * 0.08);
/** Kartonhat med tofs; origo ved hattens kant. */
export const festhat = (g: G, x: number, y: number, s: number, c: string, c2: string, rot = 0) => at(g, x, y, s, () => { const p = path((q) => { q.moveTo(-30, 0); q.quadraticCurveTo(0, 12, 30, 0); q.lineTo(3, -72); q.lineTo(-3, -72); q.closePath(); }); clay(g, p, c, -72, 8, 4); g.save(); g.clip(p); for (const [a, b] of [[-14, -14], [8, -20], [-4, -40], [18, -6], [2, -4]]) fill(g, circle(a, b, 5), c2); g.restore(); clay(g, circle(0, -74, 11), c2, -85, -63, 2); }, rot);
export { PAL, TAU, box, circle, clamp, clay, dark, fill, gloss, light, line, oval, path };

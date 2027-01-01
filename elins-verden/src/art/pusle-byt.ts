import type { G } from '../engine/scene';
import { TAU, clamp, dark, ease, lerp, seeded } from '../engine/util';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, quality, shadow, sprite, type Face } from './kit';
import { appleTree, at, lily, lin, puff, sunflower, tufts } from './envs';
import { butterfly } from './things';
import { FIGS, type FigId } from './figures';
import { MW } from './motiv';

/** Et udsnit af et billede på 720 × 540. */
export interface Udsnit { x: number; y: number; w: number; h: number }

/** Ét lærred pr. levende billede: billedet tegnes én gang, og alle brikkerne klippes ud af det. */
export class Kilde {
  c = document.createElement('canvas'); k: number;
  constructor(private tegn: (g: G, t: number) => void, public u: Udsnit, bredde: number) {
    this.k = Math.min((bredde / u.w) * quality, Math.sqrt(1.25e6 / (u.w * u.h))); this.c.width = Math.round(u.w * this.k); this.c.height = Math.round(u.h * this.k);
  }
  nyt(t: number) { const g = this.c.getContext('2d'); if (!g || !this.c.width) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.scale(this.k, this.k); g.translate(-this.u.x, -this.u.y); this.tegn(g, t); g.restore(); }
  /** Safari frigiver først lærredet, når det er tomt. */
  slip() { this.c.width = this.c.height = 0; }
}

// ---- Ens felter ----
const P = 24, TIDER = [0.4, 1.5, 2.9];
/** Hvert felt i en lille prøve på tre tidspunkter. */
export function felter(tegn: (g: G, t: number) => void, u: Udsnit, n: number, m: number): Uint8ClampedArray[] {
  const a = document.createElement('canvas'), b = document.createElement('canvas'), N = n * m; a.width = Math.round(u.w * 0.4); a.height = Math.round(u.h * 0.4); b.width = P * N; b.height = P * TIDER.length;
  const g = a.getContext('2d', { willReadFrequently: true })!, q = b.getContext('2d', { willReadFrequently: true })!;
  TIDER.forEach((t, j) => { g.save(); g.clearRect(0, 0, a.width, a.height); g.scale(0.4, 0.4); g.translate(-u.x, -u.y); tegn(g, t); g.restore(); for (let i = 0; i < N; i++) q.drawImage(a, ((i % n) * a.width) / n, (Math.floor(i / n) * a.height) / m, a.width / n, a.height / m, i * P, j * P, P, P); });
  const ud = Array.from({ length: N }, (_, i) => q.getImageData(i * P, 0, P, P * TIDER.length).data); a.width = b.width = 0; return ud;
}
/** Hvor forskellige to felter ser ud (0–255), når det andet er drejet rot kvarte omgange. En tydelig lille ting, fx en vinge i hjørnet, tæller også: de fire mest forskellige ud af 36 ruder. */
export function forskel(a: Uint8ClampedArray, b: Uint8ClampedArray, rot = 0): number {
  let top = 0;
  for (let j = 0; j < TIDER.length; j++) { let s = 0; const R = new Float64Array(36); for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const [u, v] = rot === 0 ? [x, y] : rot === 1 ? [y, P - 1 - x] : rot === 2 ? [P - 1 - x, P - 1 - y] : [P - 1 - y, x], i = ((j * P + y) * P + x) * 4, k = ((j * P + v) * P + u) * 4; const v0 = Math.max(Math.abs(a[i] - b[k]), Math.abs(a[i + 1] - b[k + 1]), Math.abs(a[i + 2] - b[k + 2])); s += v0; R[(y >> 2) * 6 + (x >> 2)] += v0 / 16; } R.sort(); top = Math.max(top, s / (P * P), (R[35] + R[34] + R[33] + R[32]) / 8); }
  return top;
}
/** Herunder kan en femårig ikke med rimelighed se forskel på to brikker. */
export const ENS = 20;
/** Felter, der ligner et andet (eller sig selv, når de drejes): de sidder fast fra starten, så intet rigtigt svar nogensinde bliver dømt forkert. */
export function laas(f: Uint8ClampedArray[], rot: number[] = [], byt = true): boolean[] {
  const ud = f.map((a) => rot.some((r) => forskel(a, a, r) < ENS)); if (!byt) return ud;
  for (;;) { const fri = ud.flatMap((v, i) => (v ? [] : [i])), n = fri.map((i) => fri.filter((j) => j !== i && [0, ...rot].some((r) => forskel(f[i], f[j], r) < ENS)).length), m = Math.max(0, ...n); if (!m) return ud; ud[fri[n.indexOf(m)]] = true; }
}

// ---- Brikken ----
/** fuge: top, højre, bund, venstre. 1 = brikken står alene til den side, 0 = smeltet sammen med naboen. */
export function brik(g: G, c: HTMLCanvasElement, s: [number, number, number, number], w: number, h: number, fuge: number[], o: { rot?: number; gul?: number; loeft?: number } = {}) {
  const G0 = 3.5, [t, r, b, l] = fuge.map((v) => v * G0 - (1 - v) * 0.6), x0 = -w / 2 + l, y0 = -h / 2 + t, x1 = w / 2 - r, y1 = h / 2 - b, R = (p: number, q: number) => 15 * Math.min(fuge[p], fuge[q]), rad = [R(0, 3), R(0, 1), R(2, 1), R(2, 3)];
  if (o.rot) g.rotate((o.rot * TAU) / 4);
  if (fuge[2] > 0.05 && !o.rot) { g.globalAlpha *= fuge[2]; fill(g, box(x0 + 1, y0 + 20, x1 - x0 - 2, y1 - y0 - 14, rad), 'rgba(30,20,50,.34)'); g.globalAlpha /= fuge[2]; }
  const p = box(x0, y0, x1 - x0, y1 - y0, rad), kx = s[2] / w, ky = s[3] / h; if (!c.width) return;
  g.save(); if (Math.max(...rad) > 0.8) g.clip(p); const a = Math.max(0, x0 + w / 2), d = Math.max(0, y0 + h / 2), e = Math.min(w, x1 + w / 2), f = Math.min(h, y1 + h / 2); g.drawImage(c, s[0] + a * kx, s[1] + d * ky, (e - a) * kx, (f - d) * ky, x0, y0, x1 - x0, y1 - y0);
  // Blød modellervokskant, kun hvor brikken stadig har en kant
  const kant = (i: number, st: string, bw: number) => { if (fuge[i] < 0.04) return; g.globalAlpha = al * fuge[i]; line(g, st, bw, (q) => { if (i === 0) { q.moveTo(x0, y0 + 2); q.lineTo(x1, y0 + 2); } else if (i === 1) { q.moveTo(x1 - 2, y0); q.lineTo(x1 - 2, y1); } else if (i === 2) { q.moveTo(x0, y1 - 2); q.lineTo(x1, y1 - 2); } else { q.moveTo(x0 + 2, y0); q.lineTo(x0 + 2, y1); } }); }, al = g.globalAlpha;
  const v = Math.round(o.rot ?? 0) % 4, lys = (i: number) => (i + v) % 4 === 0 || (i + v) % 4 === 3; for (let i = 0; i < 4; i++) kant(i, lys(i) ? 'rgba(255,255,255,.55)' : 'rgba(46,31,71,.26)', 4); g.globalAlpha = al; g.restore();
  if (o.gul) { g.save(); g.globalAlpha *= o.gul; line(g, '#ffcb3a', 9, (q) => { const k = 0.06; if (fuge[0] > k) { q.moveTo(x0 + rad[0], y0); q.lineTo(x1 - rad[1], y0); } if (fuge[1] > k) { q.moveTo(x1, y0 + rad[1]); q.lineTo(x1, y1 - rad[2]); } if (fuge[2] > k) { q.moveTo(x1 - rad[2], y1); q.lineTo(x0 + rad[3], y1); } if (fuge[3] > k) { q.moveTo(x0, y1 - rad[3]); q.lineTo(x0, y0 + rad[0]); } for (const [i, x, y, v0] of [[0, x0, y0, 2], [1, x1, y0, 3], [2, x1, y1, 0], [3, x0, y1, 1]]) if (rad[i] > 2) { const cx = x + (i === 0 || i === 3 ? rad[i] : -rad[i]), cy = y + (i < 2 ? rad[i] : -rad[i]); q.moveTo(cx + Math.cos((v0 * TAU) / 4) * rad[i], cy + Math.sin((v0 * TAU) / 4) * rad[i]); q.arc(cx, cy, rad[i], (v0 * TAU) / 4, ((v0 + 1) * TAU) / 4); } }); g.restore(); }
}
/** Et søm med rundt hoved: denne brik sidder fast. */
export const soem = (g: G, x: number, y: number) => { g.save(); g.translate(x, y); sprite(g, 'byt-soem', 40, 40, (q) => { fill(q, oval(1, 5, 12, 9), 'rgba(46,31,71,.3)'); clay(q, circle(0, 0, 11), '#ffcb3a', -11, 11, 3); gloss(q, -3, -4, 4, 2.6); }); g.restore(); };
/** Hele billedet som gelé: bølgen løber ud fra det sted, hun trykkede. */
export function gele(g: G, c: HTMLCanvasElement, w: number, h: number, amp: number, t: number, px = 0) {
  if (!c.width) return; if (amp < 0.3) { g.drawImage(c, -w / 2, -h / 2, w, h); return; }
  const n = 30, b = w / n, s = c.width / n; for (let i = 0; i < n; i++) { const x = -w / 2 + i * b, d = Math.abs(x + b / 2 - px) / w, y = Math.sin(t * 15 - d * 13) * amp * (1 - d * 0.6), k = 1 + y / h; g.drawImage(c, i * s, 0, s, c.height, x, h / 2 - h * k, b + 0.6, h * k); }
}

/** Trærammen med den mørke bund, brikkerne ligger i. w, h er billedets mål. */
export function ramme(g: G, w: number, h: number, c = '#e0a463', levende = false) {
  const f = (q: G) => {
    shadow(q, 0, h / 2 + 24, w * 0.55, 0.3); clay(q, box(-w / 2 - 17, -h / 2 - 17, w + 34, h + 34, 30), c, -h / 2 - 17, h / 2 + 17, 8);
    const r = seeded(7); q.save(); q.clip(box(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 27)); q.globalAlpha = 0.3; for (let i = 0; i < 14; i++) { const s = r() < 0.5 ? -1 : 1, x = (r() - 0.5) * w; line(q, dark(c, 0.22), 2, (v) => { v.moveTo(x, s * (h / 2 + 8 + r() * 4)); v.lineTo(x + 30 + r() * 60, s * (h / 2 + 9)); }); } q.restore();
    fill(q, box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 18), dark(c, 0.55)); fill(q, box(-w / 2 - 1, -h / 2 + 2, w + 2, h + 1, 16), '#6a5578');
  };
  if (levende) f(g); else sprite(g, `byt-ramme${Math.round(w)}x${Math.round(h)}${c}`, w + 90, h + 90, f);
}
/** Det lille billede, der viser, hvordan det skal blive. aaben 0–1: gardinet foran. */
export function kig(g: G, c: HTMLCanvasElement | null, aaben: number, t: number) {
  const w = 156, h = 117; sprite(g, 'byt-kig', w + 60, h + 70, (q) => { shadow(q, 0, h / 2 + 16, 86, 0.25); clay(q, box(-w / 2 - 11, -h / 2 - 11, w + 22, h + 22, 22), '#ffcb3a', -h / 2 - 11, h / 2 + 11, 6); fill(q, box(-w / 2, -h / 2, w, h, 12), '#6a5578'); });
  g.save(); g.clip(box(-w / 2, -h / 2, w, h, 12)); if (c?.width) { const k = Math.min(w / c.width, h / c.height); g.drawImage(c, (-c.width * k) / 2, (-c.height * k) / 2, c.width * k, c.height * k); }
  if (aaben < 0.99) for (const s of [-1, 1]) { g.save(); g.translate((s * w) / 2, 0); g.scale(-s * (1 - aaben * 0.9), 1); sprite(g, 'byt-gardin', w, h + 8, (q) => { q.translate(-w / 2, 0); const p = box(w / 2, -h / 2 - 2, w / 2 + 2, h + 4, 2); q.save(); q.clip(p); q.fillStyle = lin(q, -h / 2, h / 2, '#ff7f74', '#e0524f'); q.fillRect(0, -h, w + 9, h * 2); for (let i = 0; i < 4; i++) fill(q, box(w / 2 + 7 + i * 20, -h, 8, h * 2, 4), 'rgba(140,30,50,.22)'); q.restore(); }); g.restore(); }
  g.restore();
  if (aaben < 0.5) { g.save(); g.globalAlpha *= 1 - aaben * 2; const b = (t * 0.27) % 1 > 0.94 ? 1 : 0; fill(g, circle(0, 0, 30), 'rgba(255,250,240,.94)'); g.scale(1, b ? 0.2 : 1); fill(g, oval(0, 0, 20, 13), '#ffffff'); fill(g, circle(Math.sin(t * 1.3) * 4, 0, 9.5), '#3b2f4a'); fill(g, circle(Math.sin(t * 1.3) * 4 - 3, -3, 3), '#ffffff'); g.scale(1, b ? 5 : 1); line(g, '#3b2f4a', 4, (q) => { q.moveTo(-22, 0); q.quadraticCurveTo(0, -19, 22, 0); q.quadraticCurveTo(0, 19, -22, 0); }); g.restore(); }
}

// ---- Tossedyr: figurer, der kan klippes over ved hals og hofte ----
/** Kortets mål i figurens enheder, og de tre bånd: hoved, krop og ben. */
export const TW = 184, BAAND = [150, 62, 62], TH = 274;
/** Skala, hals og hofte i figurens egne mål, så alle halse og hofter mødes samme sted. */
export const SNIT: Partial<Record<FigId, [s: number, hals: number, hofte: number]>> = {
  elin: [0.84, 139, 62], guli: [1.28, 72, 24], kanin: [1.1, 74, 24], killing: [1.28, 72, 24], hund: [1.26, 72, 24], prins: [1, 112, 48], dronning: [0.96, 114, 46], konge: [1, 112, 48], ridder: [0.97, 112, 48], prinsesse: [1, 112, 46], rim: [1, 112, 46], sol: [1, 112, 46],
  drage: [1.24, 70, 24], isbjoern: [1.28, 70, 24], rensdyr: [1.1, 70, 24], raev: [1.2, 70, 24], egern: [1.16, 70, 24], superkat: [1.24, 70, 24], superkanin: [1.1, 72, 24], superbamse: [1.28, 72, 24], robot: [1.18, 84, 24], rumvaesen: [1.16, 70, 24], superpige: [0.98, 112, 48], superdreng: [1, 112, 48], blomsterfe: [1.2, 92, 42], stjernefe: [1.18, 92, 42],
};
export const TOSSER = Object.keys(SNIT) as FigId[];
/** Halespidser, der stikker op ved siden af hovedet: uden deres egen krop ville de svæve. */
const HALE: Partial<Record<FigId, [number, number]>> = { killing: [162, 126], raev: [158, 122], superkat: [166, 118] };
let kladde: HTMLCanvasElement | null = null;
/** Tegner figuren på sit kort: (0, 0) er øverste venstre hjørne. Båndene strækkes en anelse, så snittene passer hos alle. */
export function tosse(g: G, f: FigId, t: number, o: { glad?: boolean; walk?: number; k: number; kun?: number; bag?: boolean; udenHale?: boolean }) {
  const [s, hals, hofte] = SNIT[f]!, k = o.k, W = Math.ceil(TW * k), H = Math.ceil((TH + 44) * k); kladde ??= document.createElement('canvas'); if (kladde.width < W || kladde.height < H) { kladde.width = Math.max(W, kladde.width); kladde.height = Math.max(H, kladde.height); }
  if (o.bag !== false) { g.fillStyle = lin(g, 0, TH, '#dff2fb', '#fdf0da'); g.fillRect(0, 0, TW, TH); g.fillStyle = '#f0cf9f'; g.fillRect(0, TH - 34, TW, 34); g.fillStyle = 'rgba(160,100,60,.25)'; g.fillRect(0, TH - 34, TW, 4); }
  const q = kladde.getContext('2d')!; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.save(); q.beginPath(); q.rect(0, 0, W, H); q.clip(); q.setTransform(k, 0, 0, k, 0, 0); q.translate(TW / 2, 290); q.scale(s, s); FIGS[f].draw(q, { t, happy: o.glad, walk: o.walk ?? 0, seed: 0 }); q.restore();
  const ha = o.kun === 0 && o.udenHale && HALE[f]; if (ha) q.clearRect(ha[0] * k, (290 - hals * s - BAAND[0] + ha[1]) * k, W, H);
  const Y = [290 - hals * s - BAAND[0], 290 - hals * s, 290 - hofte * s, 312], D = [0, 150, 212, TH]; for (let i = 0; i < 3; i++) { if (o.kun !== undefined && o.kun !== i) continue; const y = Math.max(0, Y[i]), fra = D[i] + (y - Y[i]); g.drawImage(kladde, 0, y * k, W, (Y[i + 1] - y) * k, 0, fra, TW, D[i + 1] - fra); }
}
export const slipKladde = () => { if (kladde) kladde.width = kladde.height = 0; kladde = null; };

// ---- Historier i fire strimler ----
export const HISTORIER = ['blomst', 'aeg', 'larve', 'snemand', 'kage', 'froe', 'trae'] as const;
export type HistId = (typeof HISTORIER)[number];
/** En strimmel er 180 bred. Origo er jorden midt i strimlen. */
type Strimmel = (g: G, i: number, t: number, glad: boolean) => void;
const ansigt = (g: G, x: number, y: number, gap: number, r: number, t: number, f: Face = {}) => { eyes(g, x, y, gap, r, { look: { x: Math.sin(t * 0.9) * 0.5, y: 0 }, ...f }); mouth(g, x, y + r * 1.3, gap * 0.62, f.happy ? 0.6 : 0); };
const aeg = () => path((p) => { p.moveTo(0, -104); p.bezierCurveTo(44, -104, 52, -12, 0, -4); p.bezierCurveTo(-52, -12, -44, -104, 0, -104); });
const larve = (g: G, n: number, r: number, t: number) => { for (let i = n - 1; i >= 0; i--) { const x = (i - (n - 1) / 2) * r * 1.25, y = -r - Math.abs(Math.sin(t * 2.6 - i * 0.8)) * r * 0.5; clay(g, circle(x, y, r), i % 2 ? '#7fd06a' : '#a6dd6c', y - r, y + r, 4); if (!i) { line(g, '#5a8f4c', 4, (q) => { q.moveTo(x - 8, y - r + 3); q.lineTo(x - 16, y - r - 16); q.moveTo(x + 6, y - r + 3); q.lineTo(x + 10, y - r - 17); }); fill(g, circle(x - 16, y - r - 17, 5), '#ff8fba'); fill(g, circle(x + 10, y - r - 18, 5), '#ff8fba'); ansigt(g, x - 2, y - 3, r * 0.8, r * 0.2, t); } } };
const kugle = (g: G, y: number, r: number) => { clay(g, circle(0, y, r), '#f4f9ff', y - r, y + r, 6); gloss(g, -r * 0.35, -r * 0.45 + y, r * 0.2, r * 0.13); };
const lag = (g: G, y: number, w: number, h: number, c: string) => clay(g, box(-w / 2, y - h, w, h, 14), c, y - h, y, 5);
const bord = (g: G) => { clay(g, box(-90, -6, 180, 15, 0), '#c98a55', -6, 9, 3); fill(g, oval(0, -5, 74, 11), '#fffaf0'); fill(g, oval(0, -6, 60, 7), '#e6ddf2'); };
const hale = (g: G, t: number, ben: boolean) => { const v = Math.sin(t * 7) * 12; line(g, '#4f9f5f', 16, (q) => { q.moveTo(18, 0); q.quadraticCurveTo(44, v, 72, -v * 0.8); }); if (ben) for (const s of [-1, 1]) line(g, '#5fb868', 9, (q) => { q.moveTo(12, s * 14); q.quadraticCurveTo(24, s * 34, 38, s * 28 + v * 0.3); }); clay(g, oval(-8, 0, 40, 31), '#63c06c', -31, 31, 5); ansigt(g, -18, -5, 30, 7, t); };
const SCENER: Record<HistId, Strimmel> = {
  blomst(g, i, t) {
    clay(g, path((p) => { p.moveTo(-66, 8); p.quadraticCurveTo(-46, -30, 0, -30); p.quadraticCurveTo(46, -30, 66, 8); p.closePath(); }), '#a9714b', -30, 8, 5);
    if (i === 0) { clay(g, oval(-8, -32, 15, 11, -0.4), '#f3d9a2', -43, -21, 3); ansigt(g, -8, -35, 12, 2.6, t); at(g, 38, -128, 1, () => { g.rotate(-0.5 + Math.sin(t * 2) * 0.05); line(g, '#2f86d8', 8, (q) => { q.moveTo(20, -14); q.bezierCurveTo(54, -30, 50, 26, 22, 18); }); clay(g, path((p) => { p.moveTo(-22, 0); p.lineTo(-58, -26); p.lineTo(-64, -16); p.lineTo(-22, 20); }), '#3f9cf0', -26, 20, 3); clay(g, box(-26, -26, 52, 54, 12), '#3f9cf0', -26, 28, 5); }); for (let k = 0; k < 6; k++) { const u = (t * 1.1 + k / 6) % 1; fill(g, oval(-26 + Math.sin(k * 2.1) * 11 - u * 5, -124 + u * 88, 3.6, 6.5), '#6cc4ef'); } return; }
    const v = Math.sin(t * 1.8) * 0.06, hj = [0, 52, 112, 0][i]; if (i === 3) { at(g, 0, -20, 1.14, () => { g.rotate(v * 0.5); sunflower(g, 0, 0, 1.25); }); at(g, 48 + Math.sin(t * 1.3) * 12, -186 + Math.cos(t * 1.7) * 12, 0.9, () => butterfly(g, t, '#ff8fba')); return; }
    g.save(); g.translate(0, -24); g.rotate(v); line(g, '#4fa84f', 9, (q) => { q.moveTo(0, 4); q.quadraticCurveTo(7, -hj / 2, 0, -hj); }); for (const s of [-1, 1]) { g.save(); g.translate(0, i === 1 ? -hj : -hj * 0.45); g.scale(s, 1); g.rotate(-0.35 + Math.sin(t * 2.4) * 0.07); clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(16, -24, 42, -12); p.quadraticCurveTo(28, 10, 0, 0); }), '#63c05c', -22, 6, 3); g.restore(); } if (i === 2) { clay(g, path((p) => { p.moveTo(0, -hj - 50); p.bezierCurveTo(28, -hj - 30, 24, -hj + 8, 0, -hj + 6); p.bezierCurveTo(-24, -hj + 8, -28, -hj - 30, 0, -hj - 50); }), '#ffcb3a', -hj - 50, -hj + 6, 5); clay(g, path((p) => { p.moveTo(-24, -hj - 16); p.quadraticCurveTo(-12, -hj - 6, 0, -hj - 22); p.quadraticCurveTo(12, -hj - 6, 24, -hj - 16); p.quadraticCurveTo(20, -hj + 12, 0, -hj + 10); p.quadraticCurveTo(-20, -hj + 12, -24, -hj - 16); }), '#5fb856', -hj - 20, -hj + 10, 3); } g.restore();
  },
  aeg(g, i, t, glad) {
    const rede = () => { clay(g, path((p) => { p.moveTo(-74, -24); p.quadraticCurveTo(-58, 14, 0, 14); p.quadraticCurveTo(58, 14, 74, -24); p.quadraticCurveTo(0, 0, -74, -24); }), '#b98352', -24, 14, 5); const r = seeded(4); for (let k = 0; k < 12; k++) { const x = -58 + r() * 116; line(g, k % 2 ? '#8f6238' : '#d9a66c', 4, (q) => { q.moveTo(x - 14, -6 + r() * 12); q.lineTo(x + 14, -10 + r() * 14); }); } }, skal = '#fff0c8', pl = (p: Path2D) => { clay(g, p, skal, -104, -4, 7); g.save(); g.clip(p); for (const [x, y, r] of [[-20, -70, 9], [16, -84, 7], [22, -44, 11], [-14, -32, 8]]) fill(g, circle(x, y, r), '#63c9a8'); g.restore(); };
    shadow(g, 0, 12, 78, 0.2);
    if (i < 2) { g.save(); g.rotate(i ? Math.sin(t * 17) * 0.07 * (Math.sin(t * 2.2) > -0.2 ? 1 : 0) : Math.sin(t * 1.6) * 0.03); pl(aeg()); if (i) line(g, '#8a6a4a', 5, (q) => { q.moveTo(-38, -62); for (const [x, y] of [[-22, -50], [-10, -68], [6, -50], [18, -66], [38, -54]]) q.lineTo(x, y); }); g.restore(); rede(); return; }
    if (i === 2) { const op = Math.sin(t * 2.2) * 5; g.save(); g.beginPath(); g.rect(-90, -230, 180, 168); g.rect(-90, -64, 146, 32); g.clip(); at(g, 0, 12 - op, 0.86, () => FIGS.drage.draw(g, { t, seed: 1, sit: true })); g.restore(); const zig = (y: number) => { const p = new Path2D(); p.moveTo(-43, y); for (let k = 1; k < 7; k++) p.lineTo(-43 + k * 14.3, y + (k % 2 ? 12 : -4)); p.bezierCurveTo(44, -12, 24, -2, 0, -2); p.bezierCurveTo(-24, -2, -44, -12, -43, y); return p; }; pl(zig(-44)); rede(); at(g, 0, -138 - op, 0.62, () => { g.rotate(Math.sin(t * 2) * 0.1); const p = new Path2D(); p.moveTo(-42, 0); p.bezierCurveTo(-42, -60, 42, -60, 42, 0); for (let k = 1; k < 6; k++) p.lineTo(42 - k * 14, k % 2 ? 10 : -4); p.closePath(); clay(g, p, skal, -46, 10, 5); }); return; }
    at(g, 4, -2, 0.98, () => FIGS.drage.draw(g, { t, happy: glad, walk: glad ? 0 : 0.35, seed: 1 })); at(g, -58, 14, 0.5, () => { const p = new Path2D(); p.moveTo(-42, -30); for (let k = 1; k < 6; k++) p.lineTo(-42 + k * 16.8, k % 2 ? -18 : -34); p.bezierCurveTo(40, 2, -40, 2, -42, -30); clay(g, p, skal, -34, 0, 5); }); at(g, 62, 4, 0.34, rede);
  },
  larve(g, i, t) {
    const gren = () => { clay(g, path((p) => { p.moveTo(-76, -178); p.quadraticCurveTo(0, -194, 72, -176); p.quadraticCurveTo(82, -166, 70, -162); p.quadraticCurveTo(0, -178, -74, -163); p.quadraticCurveTo(-86, -168, -76, -178); }), '#a9714b', -190, -158, 4); for (const [x, r] of [[-62, -0.5], [56, 0.6]]) { g.save(); g.translate(x, -180); g.rotate(r); clay(g, path((p) => { p.moveTo(0, 4); p.quadraticCurveTo(-18, -14, 0, -32); p.quadraticCurveTo(18, -14, 0, 4); }), '#63c05c', -32, 4, 3); g.restore(); } }, blad = (hul: boolean) => { const p = path((q) => { q.moveTo(-82, 2); q.bezierCurveTo(-50, -34, 42, -38, 84, -4); q.bezierCurveTo(40, 22, -40, 24, -82, 2); if (hul) for (const [x, y, r] of [[44, -12, 13], [64, 0, 9], [-58, -6, 9]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU, true); } }); g.save(); clay(g, p, '#4fb35a', -34, 20, 5); g.restore(); if (!hul) line(g, '#3d8f49', 3, (q) => { q.moveTo(-76, 2); q.quadraticCurveTo(0, -14, 78, -4); }); };
    if (i === 0) { at(g, 0, -6, 1, () => blad(false)); at(g, 0, -20, 1, () => larve(g, 3, 13, t)); return; }
    if (i === 1) { at(g, 0, -6, 1, () => blad(true)); at(g, -2, -18, 1, () => larve(g, 5, 23, t)); return; }
    if (i === 2) { gren(); g.save(); g.translate(0, -174); g.rotate(Math.sin(t * 1.8) * 0.12); line(g, '#fffaf0', 4, (q) => { q.moveTo(0, 0); q.lineTo(0, 20); }); const p = path((q) => { q.moveTo(0, 12); q.bezierCurveTo(44, 26, 38, 96, 0, 128); q.bezierCurveTo(-38, 96, -44, 26, 0, 12); }); clay(g, p, '#c9a86a', 12, 128, 6); g.save(); g.clip(p); for (let k = 0; k < 6; k++) line(g, '#a5824a', 4, (q) => { q.moveTo(-40, 32 + k * 17); q.quadraticCurveTo(0, 46 + k * 17, 40, 32 + k * 17); }); g.restore(); eyes(g, 0, 52, 24, 5, { blink: 1 }); g.restore(); return; }
    at(g, Math.sin(t * 1.4) * 12, -112 + Math.sin(t * 2.3) * 12, 2.35, () => { g.rotate(Math.sin(t * 1.4) * 0.14); butterfly(g, t * 0.62, '#ff9a3d'); ansigt(g, 0, -12, 7, 1.7, t); }); at(g, -52, 4, 0.8, () => flowerlille(g, t)); at(g, 54, 6, 0.7, () => flowerlille(g, t + 1));
  },
  snemand(g, i, t, glad) {
    shadow(g, 0, 4, 66, 0.2); if (i === 3) { at(g, 0, 4, 0.98, () => FIGS.dryp.draw(g, { t, happy: glad, seed: 0 })); return; }
    if (i === 0) { const x = Math.sin(t * 1.1) * 30; line(g, '#cfe0f4', 9, (q) => { q.moveTo(-84, 3); q.lineTo(x - 8, 3); }); at(g, x, 0, 1, () => { kugle(g, -32, 34); g.save(); g.translate(0, -32); g.rotate(x / 34); for (const a of [0, 2, 4]) fill(g, oval(Math.cos(a) * 18, Math.sin(a) * 18, 7, 4, a), '#d5e5f7'); g.restore(); }); return; }
    kugle(g, -52, 56); kugle(g, -140, 42); if (i === 1) return; for (const s of [-1, 1]) line(g, '#8f6238', 7, (q) => { q.moveTo(s * 46, -66); q.lineTo(s * 76, -98 - Math.sin(t * 2 + s) * 7); q.moveTo(s * 64, -85); q.lineTo(s * 82, -80); });
    for (const y of [-74, -48, -24]) clay(g, circle(0, y, 7), y === -48 ? '#ff9a3d' : '#3f9cf0', y - 7, y + 7, 2); at(g, 0, -168, 1, () => { g.rotate(Math.sin(t * 2) * 0.05); clay(g, path((p) => { p.moveTo(-36, 0); p.bezierCurveTo(-34, -50, 34, -50, 36, 0); p.closePath(); }), '#9b6bdf', -40, 0, 5); clay(g, box(-42, -9, 84, 18, 9), '#2fb3a4', -9, 9, 3); clay(g, circle(0, -42, 11), '#ffcb3a', -53, -31, 3); });
  },
  kage(g, i, t) {
    bord(g); at(g, 0, -10, 1, () => {
      if (i === 0) { line(g, '#c9c2d8', 7, (q) => { const a = t * 3.4, x = Math.cos(a) * 15; q.moveTo(x, -66); q.lineTo(x + 30, -142); }); fill(g, oval(0, -66, 54, 14), '#f7d9a0'); fill(g, oval(Math.cos(t * 3.4) * 15, -65, 17, 5), '#fff0cc'); clay(g, path((p) => { p.moveTo(-60, -68); p.quadraticCurveTo(0, -46, 60, -68); p.bezierCurveTo(54, -12, 30, 0, 0, 0); p.bezierCurveTo(-30, 0, -54, -12, -60, -68); }), '#6cc4ef', -68, 0, 6); return; }
      if (i === 1) { clay(g, path((p) => { p.moveTo(-54, -50); p.bezierCurveTo(-60, -104, 60, -104, 54, -50); p.closePath(); }), '#f0b866', -92, -50, 6); for (const [x, y] of [[-24, -72], [6, -80], [28, -68]]) fill(g, oval(x, y, 7, 3.5, 0.2), '#d9964a'); clay(g, path((p) => { p.moveTo(-62, -56); p.lineTo(62, -56); p.lineTo(52, 0); p.lineTo(-52, 0); p.closePath(); }), '#7f8fdc', -56, 0, 6); clay(g, box(-68, -62, 136, 14, 7), '#9aa8ea', -62, -48, 3); for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; g.save(); g.globalAlpha *= Math.sin(u * Math.PI) * 0.7; line(g, '#ffffff', 7, (q) => { const x = (k - 1) * 30; q.moveTo(x + Math.sin(u * 7) * 6, -96 - u * 50); q.quadraticCurveTo(x + 9, -108 - u * 50, x, -120 - u * 50); }); g.restore(); } return; } if (i === 3) fill(g, circle(0, -112, 84), 'rgba(255,248,200,.85)'); lag(g, 0, 118, 48, '#e8b06a'); lag(g, -46, 104, 40, '#f0c07c');
      const gl = path((p) => { p.moveTo(-56, -84); p.quadraticCurveTo(-56, -100, -40, -100); p.lineTo(40, -100); p.quadraticCurveTo(56, -100, 56, -84); p.lineTo(56, -66); for (let k = 0; k < 5; k++) p.quadraticCurveTo(45 - k * 22.4, -44 - (k % 2) * 9, 33.6 - k * 22.4, -66); p.closePath(); }); clay(g, gl, '#ff9cc4', -100, -46, 5); for (const [x, y, c] of [[-42, -24, '#fffaf0'], [-14, -18, '#ffcb3a'], [14, -24, '#fffaf0'], [42, -18, '#ffcb3a']] as const) fill(g, circle(x, y, 6), c);
      if (i === 3) { for (const [k, c] of [[-34, PAL.blue], [0, PAL.yellow], [34, PAL.green]] as const) { clay(g, box(k - 7, -134, 14, 36, 5), c, -134, -98, 2); const u = 1 + Math.sin(t * 9 + k) * 0.13; g.save(); g.translate(k, -134); g.scale(1, u); fill(g, path((p) => { p.moveTo(0, -28); p.quadraticCurveTo(13, -7, 0, -2); p.quadraticCurveTo(-13, -7, 0, -28); }), '#ff9a3d'); fill(g, oval(0, -8, 4, 7), '#fff0a8'); g.restore(); } for (const x of [-17, 17]) { clay(g, circle(x, -107, 10), '#ff5b5b', -117, -97, 2.5); } }
    });
  },
  froe(g, i, t, glad) {
    if (i === 3) { at(g, 0, -4, 1.62, () => lily(g, 0, 0, 1.3)); at(g, 0, -8, 0.98, () => FIGS.froe.draw(g, { t, happy: glad, seed: 2 })); return; }
    for (let k = 0; k < 3; k++) { const u = (t * 0.3 + k / 3) % 1; g.save(); g.globalAlpha *= 0.6 * Math.sin(u * Math.PI); line(g, '#ffffff', 3, (q) => q.arc(-58 + k * 56, -20 - u * 130, 6 + k * 2, 0, TAU)); g.restore(); }
    if (i === 0) { for (const [x, y] of [[-30, -60], [4, -72], [34, -56], [-14, -36], [20, -32], [-40, -28], [46, -28]]) { const a = Math.sin(t * 2 + x) * 2; fill(g, circle(x, y + a, 21), 'rgba(232,250,240,.85)'); line(g, 'rgba(120,190,170,.7)', 2.5, (q) => q.arc(x, y + a, 21, 0, TAU)); fill(g, circle(x + 1, y + a + 1, 8.5), '#3f6b50'); gloss(g, x - 7, y + a - 8, 5, 3); } return; }
    at(g, -6 + Math.sin(t * 1.2) * 8, -78 + Math.sin(t * 1.9) * 9, i === 1 ? 0.84 : 1.2, () => hale(g, t, i === 2));
  },
  trae(g, i, t) {
    shadow(g, 4, 2, [26, 50, 64, 66][i], 0.2); const v = Math.sin(t * 1.5) * 0.02;
    if (i === 0) { clay(g, path((p) => { p.moveTo(-46, 8); p.quadraticCurveTo(-32, -14, 0, -14); p.quadraticCurveTo(32, -14, 46, 8); p.closePath(); }), '#a9714b', -14, 8, 3); g.save(); g.rotate(v * 2); line(g, '#a9714b', 8, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(-3, -24, 0, -52); }); for (const [x, y, s, r] of [[0, -46, 1, -0.5], [0, -46, -1, -0.5], [0, -54, 1, -1.2]] as const) { g.save(); g.translate(x, y); g.scale(s, 1); g.rotate(r); clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(14, -18, 34, -4); p.quadraticCurveTo(16, 10, 0, 0); }), '#7fd06a', -14, 6, 2.5); g.restore(); } g.restore(); return; }
    if (i === 3) { at(g, 0, 4, 0.66, () => { g.rotate(v); appleTree(g); }); const u = (t * 0.45) % 2; if (u < 1) at(g, 24, -Math.abs(Math.cos(u * 4.7)) * 46 * (1 - u) - 10, 1, () => { clay(g, circle(0, 0, 11), '#ff5b5b', -11, 11, 3); }); else at(g, 24, -10, 1, () => clay(g, circle(0, 0, 11), '#ff5b5b', -11, 11, 3)); return; }
    at(g, 0, 4, i === 1 ? 0.5 : 0.66, () => { g.rotate(v); appleTree(g, false); if (i === 2) { const r = seeded(9); for (let k = 0; k < 15; k++) { const a = k * 2.4, d = 24 + r() * 82, x = Math.cos(a) * d * 1.08, y = -196 + Math.sin(a) * d * 0.72; for (let p = 0; p < 5; p++) fill(g, circle(x + Math.cos((p / 5) * TAU + k) * 8, y + Math.sin((p / 5) * TAU + k) * 8, 7.5), '#ffe3ef'); fill(g, circle(x, y, 5), '#ff8fba'); } } });
    if (i === 2) { const u = (t * 0.5) % 1; at(g, 40 + Math.sin(t * 2) * 10, -130 + u * 120, 1, () => { g.globalAlpha *= 1 - u; fill(g, oval(0, 0, 7, 4, t * 2), '#ffd3e3'); }); }
  },
};
const flowerlille = (g: G, t: number) => { g.rotate(Math.sin(t * 1.7) * 0.08); line(g, '#4fa84f', 5, (q) => { q.moveTo(0, 0); q.lineTo(0, -34); }); for (let i = 0; i < 6; i++) fill(g, circle(Math.cos((i / 6) * TAU) * 11, -38 + Math.sin((i / 6) * TAU) * 11, 8), i % 2 ? '#c9a3f5' : '#b48aee'); fill(g, circle(0, -38, 7), '#ffe27a'); };
/** himmel: lyset går fra morgen til aften hen over de fire strimler. Uden den må hun se på det, der sker. */
export function historie(g: G, id: HistId, H: number, t: number, himmel: boolean, glad = false) {
  const J = H - 44, vinter = id === 'snemand', soe = id === 'froe', inde = id === 'kage';
  g.save(); g.translate(MW / 2, H / 2); sprite(g, `byt-hist-${id}-${H}-${himmel}`, MW, H, (q) => {
    q.translate(-MW / 2, -H / 2); const gr = q.createLinearGradient(0, 0, MW, 0), F = soe ? ['#9be3e0', '#5cc3dd', '#4fa9d8', '#5a86cf'] : inde ? ['#ffe9c9', '#ffdcc2', '#ffc9c4', '#e9b6e0'] : ['#ffdcb8', '#a6ddf5', '#8fcff5', '#a892e0']; F.forEach((c, i) => gr.addColorStop(i / 3, himmel ? c : F[1])); q.fillStyle = gr; q.fillRect(0, 0, MW, H);
    q.fillStyle = lin(q, 0, H, 'rgba(255,255,255,0)', 'rgba(255,255,255,.55)'); q.fillRect(0, 0, MW, H);
    if (himmel && !soe && !inde) { const b = [[64, H * 0.42], [250, H * 0.15], [440, H * 0.16]]; b.forEach(([x, y], i) => { const r = 23; fill(q, circle(x, y, r + 12), 'rgba(255,236,150,.35)'); clay(q, circle(x, y, r), i ? '#ffd23f' : '#ffb25e', y - r, y + r, 3); }); q.save(); q.translate(664, H * 0.2); clay(q, path((p) => { p.arc(0, 0, 24, 0.5, 5.2); p.quadraticCurveTo(-8, -2, 21, 11.5); p.closePath(); }), '#fff0b5', -24, 24, 3); q.restore(); const r = seeded(5); for (let i = 0; i < 9; i++) fill(q, circle(560 + r() * 150, 12 + r() * H * 0.4, 1.6 + r() * 1.8), '#fffbe0'); }
    if (inde) { for (let i = 0; i < 9; i++) for (let k = 0; k < H / 60; k++) fill(q, circle(i * 90 + (k % 2) * 45, 26 + k * 60, 7), 'rgba(255,255,255,.45)'); q.fillStyle = '#c98a55'; q.fillRect(0, J - 6, MW, 15); q.fillStyle = '#b5774a'; q.fillRect(0, J + 9, MW, 60); return; }
    if (soe) { for (const [x, s] of [[40, 1], [214, 0.8], [392, 1.1], [690, 0.9]]) for (let i = -1; i < 2; i++) line(q, '#4fa98a', 9, (v) => { v.moveTo(x + i * 14, H); v.quadraticCurveTo(x + i * 26, J - 60 * s, x + i * 9, J - 100 * s + Math.abs(i) * 30); }); q.fillStyle = '#e9d29a'; q.beginPath(); q.moveTo(0, H); q.lineTo(0, J + 10); for (let x = 0; x <= MW; x += 60) q.quadraticCurveTo(x - 30, J + (x % 120 ? 0 : 14), x, J + 8); q.lineTo(MW, H); q.fill(); return; }
    if (!vinter) for (const [x, y, s] of [[150, 50, 0.5], [350, 40, 0.55], [545, 60, 0.45]]) puff(q, x, y, s);
    const bak = (y: number, a: number, ph: number, c: string) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= MW; x += 12) q.lineTo(x, y + Math.sin(x * 0.0125 + ph) * a + Math.sin(x * 0.029 + ph) * a * 0.3); q.lineTo(MW, H); q.fill(); };
    bak(J - 42, 22, 0.6, vinter ? '#dbe8f8' : '#a5dc9a'); bak(J - 8, 9, 2.5, vinter ? '#f3f8ff' : '#7fca74'); if (!vinter) tufts(q, MW, J + 8, H - 4, '#5fae5c', 30, 3);
  }); g.restore();
  for (let i = 0; i < 4; i++) { g.save(); g.beginPath(); g.rect(i * 180, 0, 180, H); g.clip(); g.translate(i * 180 + 90, J); g.save(); if (J < 236) g.scale(J / 236, J / 236); SCENER[id](g, i, t + i * 0.7, glad); g.restore(); if (vinter) for (let k = 0; k < 5; k++) { const u = (t * 0.2 + k * 0.23 + i * 0.1) % 1; fill(g, circle(-80 + ((k * 47) % 160) + Math.sin(t + k) * 8, -J + u * J, 3 + (k % 2)), '#ffffff'); } g.restore(); }
}

// ---- Scenen ----
/** Værkstedet: tapet med puslebrikker, lys fra vinduet og et gulv af brædder. */
export function vaerksted(g: G, w: number, h: number) {
  g.fillStyle = lin(g, 0, h, '#8fd8d6', '#c9efe4'); g.fillRect(0, 0, w, h); const r = seeded(21), B = (x: number, y: number, s: number, c: string, rot: number) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); fill(g, path((p) => { p.moveTo(-30, -30); p.lineTo(-10, -30); p.bezierCurveTo(-16, -52, 16, -52, 10, -30); p.lineTo(30, -30); p.lineTo(30, -10); p.bezierCurveTo(52, -16, 52, 16, 30, 10); p.lineTo(30, 30); p.lineTo(10, 30); p.bezierCurveTo(16, 10, -16, 10, -10, 30); p.lineTo(-30, 30); p.lineTo(-30, 10); p.bezierCurveTo(-10, 16, -10, -16, -30, -10); p.closePath(); }), c); g.restore(); };
  for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) B(x * 132 + (y % 2) * 66, y * 118 + 30, 0.72, r() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(40,150,160,.1)', Math.floor(r() * 4) * (Math.PI / 2) + 0.15);
  g.save(); g.globalAlpha = 0.35; fill(g, path((p) => { p.moveTo(w * 0.3, 0); p.lineTo(w * 0.62, 0); p.lineTo(w * 0.2, h); p.lineTo(-w * 0.16, h); p.closePath(); }), '#fff8d8'); g.restore();
  const G0 = h - 92; fill(g, box(-10, G0 - 20, w + 20, 26, 6), '#fffaf0'); fill(g, box(-10, G0 + 2, w + 20, 6, 0), 'rgba(60,40,80,.14)'); g.fillStyle = lin(g, G0 + 6, h, '#d9a066', '#eec18b'); g.fillRect(0, G0 + 6, w, h); for (let i = 0; i < 3; i++) { const y = G0 + 30 + i * 26; line(g, 'rgba(140,85,45,.3)', 2.5, (q) => { q.moveTo(0, y); q.lineTo(w, y); }); for (let k = 0; k < 5; k++) { const x = ((k + (i % 2) * 0.5) * w) / 4.5; line(g, 'rgba(140,85,45,.3)', 2.5, (q) => { q.moveTo(x, y - 26); q.lineTo(x, y); }); } }
}

/** Kortet i vælgeren: fire brikker bytter plads, smelter sammen, og dyret hopper. */
export function kort(g: G, t: number) {
  const u = t % 6, B = 240, h = B / 2, e1 = ease.inOut(clamp((u - 0.9) / 0.6)), e2 = ease.inOut(clamp((u - 2.3) / 0.6)), samlet = u > 2.9, f = samlet ? Math.max(0, 1 - (u - 2.9) * 4) : 1;
  fill(g, box(-135, -135, 270, 270, 30), '#35b5c9'); fill(g, box(-B / 2 - 3, -B / 2 - 3, B + 6, B + 6, 24), '#5b4a6e'); g.clip(box(-B / 2, -B / 2, B, B, 21));
  const H = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  H.forEach((q, i) => {
    const e = i < 2 ? e1 : e2, x = lerp(-q[0], q[0], e), y = q[1], loeft = Math.sin(e * Math.PI); // først bytter de øverste, så de nederste
    g.save(); g.translate((x * h) / 2, (y * h) / 2 - loeft * 10 * (i % 2 ? 1 : -1)); g.scale(1 + loeft * 0.07, 1 + loeft * 0.07); const z = 3.3 * f - 0.8; g.clip(box(-h / 2 + z, -h / 2 + z, h - z * 2, h - z * 2, 13 * f)); g.translate((-q[0] * h) / 2, (-q[1] * h) / 2);
    g.fillStyle = lin(g, -B / 2, B / 2, '#ffe08a', '#ff9f8a'); g.fillRect(-B / 2, -B / 2, B, B); fill(g, circle(66, -66, 27), '#fffaf0'); fill(g, oval(0, 126, 150, 52), '#6cc46a'); g.translate(0, 102 - (samlet ? Math.abs(Math.sin(t * 5)) * 12 : 0)); g.scale(1.02, 1.02); FIGS.raev.draw(g, { t, happy: samlet }); g.restore();
  });
}

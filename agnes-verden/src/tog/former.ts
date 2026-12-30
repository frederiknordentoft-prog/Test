import type { G } from '../engine/scene';
import { TAU, dark, light } from '../engine/util';
import { INK, PAL, cheeks, clay, eyes, fill, line, mouth, path, circle, type Shape } from '../art/kit';
import { SHAPE_COLOR, shapePath, type ShapeKey } from '../art/things';

/** Togets former. De seks gamle kommer fra things.ts; resten er nye. Alle fylder feltet -1..1 og strækkes til den ønskede størrelse. */
export type Form = ShapeKey | 'oval' | 'rektangel' | 'halvcirkel' | 'kryds' | 'draabe' | 'femkant' | 'rombe' | 'blomst';
export const FORMER: Form[] = ['cirkel', 'firkant', 'trekant', 'stjerne', 'hjerte', 'maane', 'oval', 'rektangel', 'halvcirkel', 'kryds', 'draabe', 'femkant', 'rombe', 'blomst'];
export const FORM_FARVE: Record<Form, string> = { ...SHAPE_COLOR, oval: PAL.green, rektangel: PAL.blue, halvcirkel: PAL.orange, kryds: PAL.green, draabe: '#4fb8e8', femkant: PAL.purple, rombe: PAL.red, blomst: PAL.yellow };
/** Bredde og højde i forhold til en almindelig klods. */
const MAAL: Partial<Record<Form, [number, number]>> = { oval: [1, 0.66], rektangel: [1.04, 0.58], halvcirkel: [1.08, 0.62], rombe: [0.7, 1.06], draabe: [0.8, 1.04] };
/** Efter hvor mange ottendedele af en omgang formen ligner sig selv igen (8 = først efter en hel omgang, 0 = altid). */
export const ENS: Record<Form, number> = { cirkel: 0, blomst: 0, firkant: 2, kryds: 2, oval: 4, rektangel: 4, rombe: 4, trekant: 8, halvcirkel: 8, maane: 8, draabe: 8, hjerte: 8, stjerne: 8, femkant: 8 };
export const vender = (f: Form, a: number, b: number) => !ENS[f] || (((a - b) % ENS[f]) + ENS[f]) % ENS[f] === 0;
/** Former, der er sjove at dreje: man kan se på dem, hvad der er op og ned. */
export const DREJER: Form[] = ['trekant', 'halvcirkel', 'maane', 'draabe', 'hjerte', 'rektangel', 'oval', 'rombe'];
/** Former, der ligner hinanden: valgt sammen skal hun kigge godt efter. */
export const LIGNER: Form[][] = [['cirkel', 'oval', 'halvcirkel', 'draabe'], ['firkant', 'rektangel', 'rombe', 'femkant'], ['stjerne', 'blomst', 'kryds', 'femkant'], ['hjerte', 'draabe', 'blomst', 'maane'], ['trekant', 'rombe', 'halvcirkel', 'firkant'], ['maane', 'halvcirkel', 'oval', 'hjerte']];

const NY: Partial<Record<Form, Shape>> = {
  oval: (p) => p.arc(0, 0, 1, 0, TAU),
  halvcirkel: (p) => { p.moveTo(-1, 0.86); p.bezierCurveTo(-1, -1.5, 1, -1.5, 1, 0.86); p.quadraticCurveTo(1, 1, 0.9, 1); p.lineTo(-0.9, 1); p.quadraticCurveTo(-1, 1, -1, 0.86); p.closePath(); },
  kryds: (p) => { const a = 0.36, r = 0.14; const P = [[-a, -1], [a, -1], [a, -a], [1, -a], [1, a], [a, a], [a, 1], [-a, 1], [-a, a], [-1, a], [-1, -a], [-a, -a]]; P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % 12]; if (!i) p.moveTo(x + r, y); p.arcTo(u, v, P[(i + 2) % 12][0], P[(i + 2) % 12][1], r); }); p.closePath(); },
  draabe: (p) => { p.moveTo(-0.08, -0.96); p.quadraticCurveTo(0, -1.06, 0.08, -0.96); p.bezierCurveTo(0.5, -0.4, 0.98, -0.1, 0.98, 0.34); p.bezierCurveTo(0.98, 1.22, -0.98, 1.22, -0.98, 0.34); p.bezierCurveTo(-0.98, -0.1, -0.5, -0.4, -0.08, -0.96); p.closePath(); },
  femkant: (p) => { const P = [0, 1, 2, 3, 4].map((i) => [Math.cos((i / 5) * TAU - Math.PI / 2) * 1.05, Math.sin((i / 5) * TAU - Math.PI / 2) * 1.05 + 0.06]); p.moveTo((P[4][0] + P[0][0]) / 2, (P[4][1] + P[0][1]) / 2); P.forEach(([x, y], i) => p.arcTo(x, y, P[(i + 1) % 5][0], P[(i + 1) % 5][1], 0.13)); p.closePath(); },
  rombe: (p) => { const P = [[0, -1.08], [1.08, 0], [0, 1.08], [-1.08, 0]]; p.moveTo(-0.54, -0.54); P.forEach(([x, y], i) => p.arcTo(x, y, P[(i + 1) % 4][0], P[(i + 1) % 4][1], 0.13)); p.closePath(); },
  blomst: (p) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.arc(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.43, a - 1.264, a + 1.264); } p.closePath(); },
};
const saet = new Map<string, Path2D>();
/** Formen som omrids, w × h, centreret. */
export function formSti(k: Form, w: number, h: number): Path2D {
  const id = k + w.toFixed(1) + 'x' + h.toFixed(1); let p = saet.get(id); if (p) return p;
  if (k === 'firkant' || k === 'rektangel') p = path((q) => q.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.12));
  else { p = new Path2D(); p.addPath(NY[k] ? path(NY[k]!) : shapePath(k as ShapeKey, 1), new DOMMatrix([w / 2, 0, 0, h / 2, 0, 0])); }
  if (saet.size > 300) saet.clear(); saet.set(id, p); return p;
}
/** En klods' rigtige mål, når den er r stor. */
export const maal = (k: Form, r: number): [number, number] => { const [a, b] = MAAL[k] ?? [1, 1]; return k === 'firkant' ? [r * 1.72, r * 1.72] : [a * r * 2, b * r * 2]; };

export type Moenster = 'glat' | 'stribet' | 'prikket';
export function moenstret(g: G, p: Path2D, m: Moenster, c: string, r: number) {
  if (m === 'glat') return; g.save(); g.clip(p);
  if (m === 'stribet') for (let x = -r * 2; x < r * 2; x += r * 0.44) line(g, light(c, 0.62), r * 0.17, (q) => { q.moveTo(x - r * 0.5, r * 1.2); q.lineTo(x + r * 0.5, -r * 1.2); });
  else for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) fill(g, circle((x + (y % 2 ? 0.5 : 0)) * r * 0.5, y * r * 0.45, r * 0.125), light(c, 0.68));
  g.restore();
}
/** En klods med ansigt. drej i ottendedele af en omgang. */
export function klods(g: G, k: Form, r: number, c = FORM_FARVE[k], o: { m?: Moenster; ansigt?: boolean; glad?: boolean } = {}) {
  const [w, h] = maal(k, r), p = formSti(k, w, h); clay(g, p, c, -h / 2, h / 2, r * 0.12); moenstret(g, p, o.m ?? 'glat', c, r);
  if (o.ansigt === false) return;
  const [x, y, s] = k === 'maane' ? [-r * 0.46, 0, 0.78] : k === 'trekant' ? [0, r * 0.3, 1] : k === 'stjerne' || k === 'femkant' ? [0, r * 0.1, 0.9] : k === 'draabe' ? [0, r * 0.32, 0.95] : k === 'halvcirkel' ? [0, r * 0.12, 1] : k === 'rektangel' ? [0, -r * 0.04, 0.95] : [0, 0, 1];
  if (o.m && o.m !== 'glat') { g.save(); g.globalAlpha *= 0.9; fill(g, path((q) => q.ellipse(x, y + r * 0.03, r * 0.42 * s, r * 0.3 * s, 0, 0, TAU)), c); g.restore(); }
  eyes(g, x, y - r * 0.08, r * 0.42 * s, r * 0.105 * s, { happy: o.glad }); mouth(g, x, y + r * 0.14, r * 0.26 * s, o.glad ? 0.6 : 0); if (k !== 'maane') cheeks(g, x, y + r * 0.12, r * 0.8 * s, r * 0.14);
}
/** Et hul med dybde. farve: kun når farven også skal passe. */
export function hul(g: G, k: Form, r: number, o: { farve?: string; naer?: boolean } = {}) {
  const [w, h] = maal(k, r), p = formSti(k, w, h), rand = o.farve ?? '#fffaf0';
  g.lineJoin = 'round'; g.strokeStyle = rand; g.lineWidth = r * (o.farve ? 0.42 : 0.32); g.stroke(p); if (o.farve) { g.strokeStyle = 'rgba(255,250,240,.85)'; g.lineWidth = r * 0.12; g.stroke(p); }
  fill(g, p, o.farve ? dark(o.farve, 0.5) : o.naer ? '#7a6a86' : '#5a4a63');
  g.save(); g.clip(p); const q = new Path2D(); q.rect(-400, -400, 800, 800); q.addPath(p, new DOMMatrix([1, 0, 0, 1, 0, r * 0.16])); g.fillStyle = 'rgba(20,10,35,.35)'; g.fill(q, 'evenodd'); g.restore();
}
/** En tom omrids-streg, til skilte. */
export const omrids = (g: G, k: Form, r: number, c = INK, w = 5) => { const [a, b] = maal(k, r); g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.stroke(formSti(k, a, b)); };

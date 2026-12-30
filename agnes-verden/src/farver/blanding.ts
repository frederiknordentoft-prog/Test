/** Maling blandes som maling, ikke som lys: gul og blå giver grøn, og alle tre giver mudder. */
import type { Line } from '../engine/audio';

/** De fem flasker: rød, gul, blå, hvid og sort. */
export type Del = 'r' | 'y' | 'b' | 'w' | 'k';
export const DELE: Del[] = ['r', 'y', 'b', 'w', 'k'];
export type Blanding = Record<Del, number>;
type V = [number, number, number];
export const tom = (): Blanding => ({ r: 0, y: 0, b: 0, w: 0, k: 0 });
export const af = (d: Partial<Blanding>): Blanding => ({ ...tom(), ...d });
export const antal = (b: Blanding) => b.r + b.y + b.b + b.w + b.k;
export const plus = (a: Blanding, b: Partial<Blanding>) => { const c = { ...a }; for (const d of DELE) c[d] += b[d] ?? 0; return c; };

// Farveterningens hjørner: ren rød, gul og blå, de tre blandinger og mudderet i midten
const R: V = [240, 66, 58], Y: V = [255, 210, 46], B: V = [44, 124, 232], O: V = [255, 140, 34], P: V = [136, 74, 198], G: V = [58, 172, 80], M: V = [120, 78, 50], HVID: V = [254, 251, 246], ROSA: V = [255, 226, 241], SORT: V = [38, 31, 50];
const mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export function rgb(b: Blanding): V {
  const n = Math.max(b.r, b.y, b.b); let c: V = HVID, vaegt = 0;
  if (n) {
    const r = b.r / n, y = b.y / n, l = b.b / n; c = [0, 0, 0]; vaegt = b.r + b.y + b.b;
    for (const [v, k] of [[R, r * (1 - y) * (1 - l)], [Y, y * (1 - r) * (1 - l)], [B, l * (1 - r) * (1 - y)], [O, r * y * (1 - l)], [P, r * l * (1 - y)], [G, y * l * (1 - r)], [M, r * y * l]] as [V, number][]) for (let i = 0; i < 3; i++) c[i] += v[i] * k;
    // Hvid gør lysere (rød bliver lyserød, ikke laksefarvet)
    if (b.w) c = mix(c, mix(HVID, ROSA, r * (1 - y)), b.w / (b.w + vaegt * 0.6));
  }
  if (b.k) c = b.k === antal(b) ? SORT : mix(c, SORT, b.k / (b.k + (vaegt + b.w) * 0.75));
  return c;
}
export const css = (c: V) => `rgb(${c.map(Math.round).join(',')})`;
export const farve = (b: Blanding) => '#' + rgb(b).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** Hvor forskellige to farver ser ud (OKLab). Under 0,04 kan man næsten ikke se forskel. */
export function afstand(a: V, b: V) {
  const lab = (c: V) => { const [r, g, l] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), x = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * l), y = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * l), z = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * l); return [0.2105 * x + 0.7936 * y - 0.0041 * z, 1.978 * x - 2.4286 * y + 0.4506 * z, 0.0259 * x + 0.7828 * y - 0.8087 * z]; }, p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
export const ens = (a: Blanding, b: Blanding) => antal(a) > 0 && afstand(rgb(a), rgb(b)) < 0.03;

export type Motiv = 'gulerod' | 'blad' | 'druer' | 'gris' | 'himmel' | 'elefant' | 'kirsebaer' | 'nat' | 'gran' | 'aert' | 'syren' | 'fersken' | 'choko' | 'paere' | 'hav' | 'honning' | 'ild' | 'hindbaer' | 'blaabaer';
export interface Maal { id: string; d: Partial<Blanding>; motiv: Motiv; navn: Line; vil: Line }
const m = (id: string, d: Partial<Blanding>, motiv: Motiv, navn = `farver.n.${id}`): Maal => ({ id, d, motiv, navn: navn as Line, vil: `farver.vil.${id}` as Line });
/** Alt det, en kunde kan bede om. */
export const MAAL = {
  orange: m('orange', { r: 1, y: 1 }, 'gulerod', 'farve.orange'), groen: m('groen', { y: 1, b: 1 }, 'blad', 'farve.green'), lilla: m('lilla', { r: 1, b: 1 }, 'druer', 'farve.purple'),
  lyseroed: m('lyseroed', { r: 1, w: 1 }, 'gris', 'farve.pink'), lyseblaa: m('lyseblaa', { b: 1, w: 1 }, 'himmel'), graa: m('graa', { w: 1, k: 1 }, 'elefant'),
  moerkeroed: m('moerkeroed', { r: 1, k: 1 }, 'kirsebaer'), moerkeblaa: m('moerkeblaa', { b: 1, k: 1 }, 'nat'),
  brun: m('brun', { r: 1, y: 1, b: 1 }, 'choko', 'farve.brown'), lysegroen: m('lysegroen', { y: 1, b: 1, w: 1 }, 'aert'), moerkegroen: m('moerkegroen', { y: 1, b: 1, k: 1 }, 'gran'), lyselilla: m('lyselilla', { r: 1, b: 1, w: 1 }, 'syren'), fersken: m('fersken', { r: 1, y: 1, w: 1 }, 'fersken'),
  gulgroen: m('gulgroen', { y: 2, b: 1 }, 'paere'), turkis: m('turkis', { y: 1, b: 2 }, 'hav'), gylden: m('gylden', { y: 2, r: 1 }, 'honning'), ildroed: m('ildroed', { r: 2, y: 1 }, 'ild'), hindbaer: m('hindbaer', { r: 2, b: 1 }, 'hindbaer'), blaabaer: m('blaabaer', { r: 1, b: 2 }, 'blaabaer'),
};
export type MaalId = keyof typeof MAAL;
/** Hvad er der egentlig kommet ud af det? */
export const kendt = (b: Blanding): Maal | null => { let bedst: Maal | null = null, d = 0.05; const c = rgb(b); for (const q of Object.values(MAAL)) { const e = afstand(c, rgb(af(q.d))); if (e < d) { d = e; bedst = q; } } return bedst; };

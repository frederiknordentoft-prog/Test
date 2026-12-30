import type { Line } from '../engine/audio';
import type { Akkord, Stil } from './lyd';

/**
 * Sange, hvis melodi er fri: folkemelodier og komponister døde for længe siden (Bellman 1795, Beethoven 1827,
 * Pierpont 1893, Brahms 1897, Lyte 1913, Mildred Hill 1916, Patty Hill 1946). Kun melodierne bruges, ingen tekster.
 * m = fraser af [trin, længde]; trin 0 = c. a = akkord pr. takt. lav = den dybeste tangent (sange med toner under c).
 */
export interface Sang { id: string; navn: Line; stil: Stil; /** Sekunder pr. længde-enhed. */ u: number; /** Enheder pr. takt, og hvor mange der er før første et-slag. */ takt: number; op?: number; lav?: number; let: 1 | 2 | 3; a: Akkord[]; m: [number, number][][] }
/** "c1 d1 e2 | …" bliver til fraser. , = under, ' = over. */
const N = 'cdefgab';
const les = (t: string): [number, number][][] => t.split('|').map((f) => f.trim().split(/\s+/).map((n) => { const [, b, o, l] = /^([a-g])([,']?)([\d.]+)$/.exec(n)!; return [N.indexOf(b) + (o === ',' ? -7 : o === "'" ? 7 : 0), +l]; }));

export const SANGE: Sang[] = [
  { id: 'lam', navn: 'musik.sang.lam', stil: 'pop', u: 0.5, takt: 4, let: 1, a: [0, 0, 4, 0, 0, 0, 4, 0], m: les('e1 d1 c1 d1 e1 e1 e2 | d1 d1 d2 e1 g1 g2 | e1 d1 c1 d1 e1 e1 e1 e1 | d1 d1 e1 d1 c4') },
  { id: 'jakob', navn: 'musik.sang.jakob', stil: 'pop', u: 0.5, takt: 4, let: 1, a: [0, 0, 0, 0, 0, 0, 0, 0], m: les('c1 d1 e1 c1 c1 d1 e1 c1 | e1 f1 g2 e1 f1 g2 | g.5 a.5 g.5 f.5 e1 c1 g.5 a.5 g.5 f.5 e1 c1 | c1 g1 c2 c1 g1 c2') },
  { id: 'stjerne', navn: 'musik.sang.stjerne', stil: 'rolig', u: 0.55, takt: 4, let: 1, a: [0, [3, 0], [3, 0], [4, 0], [0, 3], [0, 4], 0, [3, 0], [3, 0], [4, 0]], m: les('c1 c1 g1 g1 a1 a1 g2 | f1 f1 e1 e1 d1 d1 c2 | g1 g1 f1 f1 e1 e1 d2 | c1 c1 g1 g1 a1 a1 g2 | f1 f1 e1 e1 d1 d1 c2') },
  { id: 'bjoern', navn: 'musik.sang.bjoern', stil: 'pop', u: 0.48, takt: 4, let: 2, a: [0, 4, [0, 4], 0, 0, 4, 4, [4, 0], 0, 4, [0, 4], 0], m: les('c1 c1 c1 e1 d1 d1 d1 f1 | e1 e1 d1 d1 c4 | e1 e1 e1 e1 g2 f2 | d1 d1 d1 d1 f2 e2 | c1 c1 c1 e1 d1 d1 d1 f1 | e1 e1 d1 d1 c4') },
  { id: 'jens', navn: 'musik.sang.jens', stil: 'pop', u: 0.48, takt: 4, lav: -3, let: 2, a: [0, [3, 0], [0, 4], 0, 0, [3, 0], [0, 4], 0], m: les('c1 c1 c1 g,1 a,1 a,1 g,2 | e1 e1 d1 d1 c4 | c1 c1 c1 g,1 a,1 a,1 g,2 | e1 e1 d1 d1 c4') },
  { id: 'baad', navn: 'musik.sang.baad', stil: 'seks', u: 0.24, takt: 6, let: 2, a: [0, 0, 0, 0, 0, 0, 4, 0], m: les("c3 c3 c2 d1 e3 | e2 d1 e2 f1 g6 | c'1 c'1 c'1 g1 g1 g1 e1 e1 e1 c1 c1 c1 | g2 f1 e2 d1 c6") },
  { id: 'bjaelde', navn: 'musik.sang.bjaelde', stil: 'samba', u: 0.46, takt: 4, let: 2, a: [0, 0, 0, 0, 3, 0, 1, 4, 0, 0, 0, 0, 3, 0, 4, 0], m: les('e1 e1 e2 e1 e1 e2 | e1 g1 c1.5 d.5 e4 | f1 f1 f1.5 f.5 f1 e1 e2 | e1 d1 d1 e1 d2 g2 | e1 e1 e2 e1 e1 e2 | e1 g1 c1.5 d.5 e4 | f1 f1 f1 f1 f1 e1 e2 | g1 g1 f1 d1 c4') },
  { id: 'peter', navn: 'musik.sang.peter', stil: 'seks', u: 0.21, takt: 6, op: 1, lav: -3, let: 3, a: [0, 0, 4, 0, 0, 4, 4, 0, 0, 0, 4, 0, 0, 0, 4, 0], m: les('g,1 c2 c1 c2 d1 e3 e2 e1 | d2 c1 d2 e1 c6 | e3 e2 f1 g5 g1 | f2 e1 f2 g1 e6 | c3 c2 d1 e5 e1 | d2 c1 d2 e1 c5 | g,1 c2 c1 c2 d1 e3 e2 e1 | d2 c1 d2 e1 c5') },
  { id: 'foedsel', navn: 'musik.sang.foedsel', stil: 'vals', u: 0.5, takt: 3, op: 1, lav: -3, let: 3, a: [0, 4, 4, 0, 0, 3, 0, 0], m: les('g,.5 g,.5 a,1 g,1 c1 b,2 | g,.5 g,.5 a,1 g,1 d1 c2 | g,.5 g,.5 g1 e1 c1 b,1 a,1 | f.5 f.5 e1 c1 d1 c2') },
  { id: 'glad', navn: 'musik.sang.glad', stil: 'pop', u: 0.5, takt: 4, let: 3, a: [0, 4, 0, 4, 0, 4, 0, [4, 0]], m: les('e1 e1 f1 g1 g1 f1 e1 d1 | c1 c1 d1 e1 e1.5 d.5 d2 | e1 e1 f1 g1 g1 f1 e1 d1 | c1 c1 d1 e1 d1.5 c.5 c2') },
  { id: 'vugge', navn: 'musik.sang.vugge', stil: 'vals', u: 0.58, takt: 3, op: 1, let: 3, a: [0, 0, 0, 0, 4, 4, 4, 0, 3, 0, 4, 0, 3, 0, 4, 0], m: les("e.5 e.5 g2 e.5 e.5 g2 | e.5 g.5 c'1 b1 a1 a1 g1 | d.5 e.5 f1 d1 d.5 e.5 f2 | d.5 f.5 b.5 a.5 g1 b1 c'2 | c.5 c.5 c'2 a.5 f.5 g2 | e.5 c.5 f1 g1 a1 g2 | c.5 c.5 c'2 a.5 f.5 g2 | e.5 c.5 f1 e1 d1 c2") },
];
/** Små melodier til "slut melodien": en tydelig vej, der peger på den sidste tone. svaer = fra hvilket trin. */
export const STUMPER: { svaer: number; m: number[] }[] = [
  { svaer: 1, m: [0, 1, 2, 3, 4] }, { svaer: 1, m: [4, 3, 2, 1, 0] }, { svaer: 1, m: [0, 2, 0, 2, 0] }, { svaer: 2, m: [7, 6, 5, 4, 3] }, { svaer: 3, m: [0, 0, 1, 1, 2, 2, 3, 3] }, { svaer: 3, m: [0, 2, 4, 0, 2, 4] }, { svaer: 3, m: [4, 2, 4, 2, 0] },
  { svaer: 4, m: [0, 2, 1, 3, 2, 4] }, { svaer: 4, m: [0, 4, 1, 5, 2, 6] }, { svaer: 4, m: [0, 1, 2, 0, 1, 2, 3, 1, 2, 3, 4, 2] }, { svaer: 5, m: [4, 3, 2, 3, 2, 1, 2, 1, 0] }, { svaer: 5, m: [0, 7, 1, 6, 2, 5] }, { svaer: 6, m: [0, 2, 4, 1, 3, 5, 2, 4, 6] },
];
/** Lægger en melodis akkorder: den af de fem gode akkorder, der har flest af taktens toner. */
export function findAkkorder(n: { at: number; trin: number }[], takter: number, prTakt: number): number[] {
  return Array.from({ length: takter }, (_, b) => {
    const i = n.filter((q) => Math.floor(q.at / prTakt) === b); if (!i.length || b === 0 || b === takter - 1) return b === takter - 1 && i.length && !i.some((q) => [0, 2, 4].includes(((Math.floor(q.trin) % 7) + 7) % 7)) ? 4 : 0;
    let bedst = 0, top = -1; for (const r of [0, 3, 4, 5, 1]) { const p = i.reduce((s, q) => s + ([0, 2, 4].includes((((Math.floor(q.trin) - r) % 7) + 7) % 7) ? (q.at % prTakt < 0.01 ? 2 : 1) : 0), 0); if (p > top) { top = p; bedst = r; } } return bedst;
  });
}

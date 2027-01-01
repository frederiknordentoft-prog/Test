/**
 * Formernes regnestykke, helt uden tegning. Alle klodser ligger i et af to net, og i hvert net er fladen delt i små felter:
 * kvadratnettet ('k') har fire trekanter i hver tern, mønsternettet ('s') er ligesidede trekanter. En figur er en mængde felter,
 * og den er løst, når felterne er dækket. Derfor er enhver lovlig måde at lægge klodserne på rigtig.
 */
import { shuffle } from '../engine/util';

export type Net = 'k' | 's';
/** En klods på plads: slags, drejning i trin (90° eller 60°) og øverste venstre hjørne i nettet. */
export interface Lag { k: string; r: number; x: number; y: number }
type P = [x: number, y: number];
/** En klods i én drejning. cx, cy = tyngdepunktet; par = hjørnernes lige/ulige i mønsternettet. */
export interface Form { p: P[]; felt: P[]; cx: number; cy: number; w: number; h: number; par: number }

const bue = (cx: number, cy: number, a: number, b: number) => Array.from({ length: 13 }, (_, i): P => { const v = ((a + ((b - a) * i) / 12) * Math.PI) / 180; return [cx + Math.cos(v), cy + Math.sin(v)]; });
const pkt = (...n: number[]) => n.reduce<P[]>((l, v, i) => (i % 2 ? l[l.length - 1].push(v) : l.push([v] as unknown as P), l), []);
/**
 * Klodserne. Hjørnerne er i nettets mål (i mønsternettet er x halve sider og y rækker).
 * Bundne stykker af en cirkel har deres egne felter: et for hver kvarte cirkel.
 */
const SLAGS: Record<string, { net: Net; p: P[]; kvart?: P[]; c: string }> = {
  t: { net: 'k', p: pkt(0, 0, 1, 1, 0, 1), c: '#ff9a3d' },            // lille trekant
  m: { net: 'k', p: pkt(0, 1, 1, 0, 2, 1), c: '#ff8fba' },            // mellemstor trekant med den lange side ned
  T: { net: 'k', p: pkt(0, 0, 2, 2, 0, 2), c: '#4fbf63' },            // stor trekant
  M: { net: 'k', p: pkt(0, 2, 2, 0, 4, 2), c: '#35b5c9' },            // kæmpe trekant
  k: { net: 'k', p: pkt(0, 0, 1, 0, 1, 1, 0, 1), c: '#ffcb3a' },      // lille firkant
  K: { net: 'k', p: pkt(0, 0, 2, 0, 2, 2, 0, 2), c: '#3f9cf0' },      // stor firkant
  r: { net: 'k', p: pkt(0, 0, 2, 0, 2, 1, 0, 1), c: '#ff6258' },      // rektangel
  p: { net: 'k', p: pkt(0, 0, 1, 0, 2, 1, 1, 1), c: '#9b6bdf' },      // skæv firkant …
  q: { net: 'k', p: pkt(1, 0, 2, 0, 1, 1, 0, 1), c: '#c07be0' },      // … og dens spejlbillede
  d: { net: 'k', p: pkt(1, 0, 2, 1, 1, 2, 0, 1), c: '#35c3b4' },      // firkant på spidsen
  z: { net: 'k', p: pkt(1, 0, 2, 0, 3, 1, 0, 1), c: '#a7cf3f' },      // trapez
  h: { net: 'k', p: bue(1, 1, 180, 360), kvart: [[4, 4], [8, 4]], c: '#ff7f6b' },               // halv cirkel
  c: { net: 'k', p: [[0, 1] as P, ...bue(0, 1, 270, 360)], kvart: [[2, 4]], c: '#ffb04a' },     // kvart cirkel
  a: { net: 's', p: pkt(1, 0, 2, 1, 0, 1), c: '#4fbf63' },            // mønsterklodser: trekant
  b: { net: 's', p: pkt(1, 0, 3, 0, 2, 1, 0, 1), c: '#3f9cf0' },      // rude
  e: { net: 's', p: pkt(1, 0, 3, 0, 4, 1, 0, 1), c: '#ff6258' },      // trapez
  x: { net: 's', p: pkt(1, 0, 3, 0, 4, 1, 3, 2, 1, 2, 0, 1), c: '#ffcb3a' }, // sekskant
  A: { net: 's', p: pkt(2, 0, 4, 2, 0, 2), c: '#9b6bdf' },            // stor trekant
};
export const KLODSER = Object.keys(SLAGS), netOf = (k: string): Net => SLAGS[k].net, farve = (k: string) => SLAGS[k].c;
/** Delene af et helt felt i nettets mål: alt regnes i hele tal. */
const E = { k: 6, s: 3 }, drejet = ([x, y]: P, n: Net): P => (n === 'k' ? [-y, x] : [(x - 3 * y) / 2, (x + y) / 2]), R1 = (v: number) => Math.round(v * 1e6) / 1e6;
const noegle = (x: number, y: number) => (x + 900) * 4000 + y + 900;
export const sted = (n: number): P => [Math.floor(n / 4000) - 900, (n % 4000) - 900];
const inde = (q: P[], x: number, y: number) => { let n = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) n = !n; return n; };
export const indeI = inde;

function former(k: string): Form[] {
  const s = SLAGS[k], e = E[s.net], ud: Form[] = [], set = new Set<string>(); let p = s.p, felt: P[] = s.kvart ? [...s.kvart] : [];
  if (!s.kvart) for (let x = 0; x < 4; x++) for (let y = 0; y < 2 + +(s.net === 'k'); y++) for (const c of (s.net === 'k' ? [[3, 1], [5, 3], [3, 5], [1, 3]] : [[3, 1], [3, 2]]) as P[]) {
    const f: P = [x * e + c[0], y * e + c[1]]; if (s.net === 's' && (x + y + (c[1] === 2 ? 1 : 0) - s.p[0][0] - s.p[0][1]) % 2) continue; if (inde(s.p, f[0] / e, f[1] / e)) felt.push(f);
  }
  for (let i = 0; i < 6; i++) {
    const x0 = Math.min(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), P2 = p.map(([x, y]): P => [R1(x - x0), R1(y - y0)]), F = felt.map(([x, y]): P => [Math.round(x - x0 * e), Math.round(y - y0 * e)]), id = F.map((f) => f.join()).sort().join(' ');
    if (set.has(id)) break; set.add(id); let A = 0, cx = 0, cy = 0; P2.forEach(([x, y], j) => { const [u, v] = P2[(j + 1) % P2.length], a = x * v - u * y; A += a; cx += (x + u) * a; cy += (y + v) * a; });
    const hj = P2.find(([x, y]) => x === Math.round(x) && y === Math.round(y))!;
    ud.push({ p: P2, felt: F, cx: cx / 3 / A, cy: cy / 3 / A, w: Math.round(Math.max(...P2.map((q) => q[0]))), h: Math.round(Math.max(...P2.map((q) => q[1]))), par: Math.abs(hj[0] + hj[1]) % 2 });
    p = p.map((q) => drejet(q, s.net)); felt = felt.map((q) => drejet(q, s.net));
  }
  return ud;
}
/** Hver klods i alle de drejninger, der er forskellige. En firkant har kun én, en trekant har fire. */
export const FORM: Record<string, Form[]> = Object.fromEntries(KLODSER.map((k) => [k, former(k)]));
export const trin = (k: string) => FORM[k].length, flade = (k: string) => FORM[k][0].felt.length * (SLAGS[k].kvart ? 3 : 1);
/** Vinklen for et trin. */ export const vinkel = (k: string) => (netOf(k) === 'k' ? 90 : 60);

/** Felterne, en klods dækker. */
export const daek = (l: Lag) => { const e = E[netOf(l.k)]; return FORM[l.k][l.r].felt.map(([x, y]) => noegle(x + l.x * e, y + l.y * e)); };
export const daekAlt = (l: readonly Lag[]) => new Set(l.flatMap(daek));
/** Ligger klodsen i nettet? */
export const iNet = (l: Lag) => netOf(l.k) === 'k' || (l.x + l.y + FORM[l.k][l.r].par) % 2 === 0;
/** Ternen, som et felt ligger i, og om feltet er en kvart cirkel. En kvart cirkel og en trekant kan aldrig dele tern. */
const tern = (n: number) => { const [x, y] = sted(n); return noegle(Math.floor(x / 6), Math.floor(y / 6)); }, rund = (n: number) => { const [x, y] = sted(n); return !(x % 2) && !(y % 2); };
/** Kan klodsen ligge her? omraade = de felter, der må bruges (ellers et helt bræt på w × h), optaget = det, der ligger der allerede. */
export function plads(l: Lag, optaget: Set<number>, w: number, h: number, omraade?: Set<number> | null) {
  const f = FORM[l.k][l.r]; if (l.x < 0 || l.y < 0 || l.x + f.w > w || l.y + f.h > h || !iNet(l)) return false;
  const d = daek(l); if (d.some((n) => optaget.has(n) || (omraade && !omraade.has(n)))) return false;
  if (omraade || netOf(l.k) === 's') return true;
  const t = new Set(d.map(tern)), r = d.some(rund); for (const n of optaget) if (t.has(tern(n)) && (r || rund(n))) return false; return true;
}
/** Alle steder, klodsen kan ligge i den drejning. */
export function pladser(k: string, r: number, optaget: Set<number>, w: number, h: number, omraade?: Set<number> | null): Lag[] {
  const f = FORM[k][r], ud: Lag[] = []; for (let y = 0; y + f.h <= h; y++) for (let x = 0; x + f.w <= w; x++) { const l = { k, r, x, y }; if (plads(l, optaget, w, h, omraade)) ud.push(l); } return ud;
}

// ---- Løseren ----
export type Lager = Record<string, number>;
export const tael = (l: readonly { k: string }[]): Lager => { const u: Lager = {}; for (const q of l) u[q.k] = (u[q.k] ?? 0) + 1; return u; };
/** Hvert sted, en klods kan dække feltet n, når det er det første udækkede. */
function* daekker(k: string, n: number, fri: Set<number>): Generator<Lag> {
  const e = E[netOf(k)], [X, Y] = sted(n);
  for (let r = 0; r < FORM[k].length; r++) for (const [fx, fy] of FORM[k][r].felt) { if ((X - fx) % e || (Y - fy) % e) continue; const l = { k, r, x: (X - fx) / e, y: (Y - fy) / e }; if (daek(l).every((m) => fri.has(m))) yield l; }
}
export const talt = { knuder: 0 };
/**
 * Lægger klodser fra lageret, så alle felter er dækket netop én gang. Klodser må gerne blive til overs.
 * besoeg kaldes for hver løsning og svarer, om der skal ledes videre. orden vælger rækkefølgen af slags (fx tilfældig).
 */
export function loes(felter: Set<number>, lager: Lager, besoeg: (l: Lag[]) => boolean, o: { maks?: number; orden?: (k: string[]) => string[]; hoejst?: number } = {}) {
  const fri = new Set(felter), lagt: Lag[] = [], rest = { ...lager }, maks = o.maks ?? 60000, slags = Object.keys(lager).sort((a, b) => flade(b) - flade(a)), stoerst = Math.max(1, ...slags.map((k) => FORM[k][0].felt.length)); let knuder = 0, stop = false;
  const gaa = () => {
    if (!fri.size) { stop = !besoeg([...lagt]); return; } if (++knuder > maks) { stop = true; return; }
    if (o.hoejst !== undefined && lagt.length + Math.ceil(fri.size / stoerst) > o.hoejst) return;
    let n = Infinity; for (const m of fri) { const [x, y] = sted(m), v = y * 10000 + x; if (v < n) n = v; } const foerst = noegle(((n + 5000) % 10000) - 5000, Math.round((n - (((n + 5000) % 10000) - 5000)) / 10000));
    for (const k of o.orden ? o.orden(slags) : slags) { if (!rest[k]) continue; const l = [...daekker(k, foerst, fri)]; for (const v of o.orden ? shuffle(l) : l) { const d = daek(v); rest[k]--; lagt.push(v); for (const m of d) fri.delete(m); gaa(); for (const m of d) fri.add(m); lagt.pop(); rest[k]++; if (stop) return; } }
  };
  gaa(); talt.knuder = knuder; return knuder <= maks;
}
/** Den første løsning, eller null. */
export function loesning(felter: Set<number>, lager: Lager, o: Parameters<typeof loes>[3] = {}): Lag[] | null { let u: Lag[] | null = null; loes(felter, lager, (l) => { u = l; return false; }, o); return u; }
export const felterUden = (a: Set<number>, b: Iterable<number>) => { const u = new Set(a); for (const n of b) u.delete(n); return u; };
/**
 * Vejen videre fra det, hun har lagt: hvilke klodser kan blive liggende, og hvor skal resten hen? Kan det ikke gå op, tages så få som muligt væk, de sidst lagte først.
 * vaek = numrene på dem, der må flyttes.
 */
export function videre(felter: Set<number>, lagt: readonly Lag[], rest: readonly { k: string }[], hoejst?: number): { vaek: number[]; resten: Lag[] } | null {
  const gode = lagt.map((l) => daek(l).every((n) => felter.has(n)));
  const proev = (vaek: number[]) => { const bliver = lagt.filter((_, i) => !vaek.includes(i)), s = loesning(felterUden(felter, bliver.flatMap(daek)), tael([...rest, ...vaek.map((i) => lagt[i])]), { maks: 6000, hoejst: hoejst === undefined ? undefined : hoejst - bliver.length }); return s && { vaek, resten: s }; };
  const maa = lagt.flatMap((_, i) => (gode[i] ? [] : [i])), fri = lagt.flatMap((_, i) => (gode[i] ? [i] : [])).reverse();
  for (let m = 0; m <= fri.length; m++) for (const v of udvalg(fri, m)) { const s = proev([...maa, ...v]); if (s) return s; }
  return null;
}
function udvalg(l: number[], m: number): number[][] { if (!m) return [[]]; return l.flatMap((v, i) => udvalg(l.slice(i + 1), m - 1).map((r) => [v, ...r])); }

/** Spejler en klods om midten af en figur, der er w bred. */
export function spejl(l: Lag, w: number): Lag {
  const f = FORM[l.k][l.r], e = E[netOf(l.k)], id = (q: P[]) => q.map((v) => v.join()).sort().join(' '), m = id(f.felt.map(([x, y]) => [f.w * e - x, y] as P));
  for (const k of l.k === 'p' ? ['q'] : l.k === 'q' ? ['p'] : [l.k]) for (let r = 0; r < FORM[k].length; r++) if (id(FORM[k][r].felt) === m) return { k, r, x: w - l.x - f.w, y: l.y };
  throw new Error('kan ikke spejles: ' + l.k);
}
export const skriv = (l: readonly Lag[]) => l.map((q) => `${q.k}${q.r}.${q.x}.${q.y}`).join(' ');
export const laes = (s: string): Lag[] => s.split(' ').filter(Boolean).map((q) => { const [a, x, y] = q.split('.'); return { k: a[0], r: +a.slice(1), x: +x, y: +y }; });

/** Deler et område på en ny, tilfældig måde med mellem fra og til klodser. Højst tre af samme slags små. */
export function del(felter: Set<number>, net: Net, fra: number, til: number, uden = ''): Lag[] | null {
  const runde = [...felter].some((n) => net === 'k' && rund(n)), slags = KLODSER.filter((k) => netOf(k) === net && !uden.includes(k) && (runde || !SLAGS[k].kvart)), lager = Object.fromEntries(slags.map((k) => [k, FORM[k][0].felt.length > 7 ? 3 : 4]));
  for (let i = 0; i < 60; i++) { const s = loesning(felter, lager, { maks: 160, hoejst: til, orden: (l) => { const v = Object.fromEntries(l.map((k) => [k, Math.random() * (k === 't' || k === 'a' || k === 'c' ? 0.75 : 1)])); return [...l].sort((a, b) => v[b] - v[a]); } }); if (s && s.length >= fra) return s; }
  return null;
}
/** Den måde, der bruger færrest klodser. */
export function faerrest(felter: Set<number>, net: Net): Lag[] | null {
  const lager = Object.fromEntries(KLODSER.filter((k) => netOf(k) === net).map((k) => [k, 4]));
  for (let n = 1; n < 12; n++) { const s = loesning(felter, lager, { hoejst: n, maks: 4000 }); if (s) return s; } return null;
}

// ---- Figurerne ----
/** Hver figur er bygget af klodser, så den altid kan løses. ens = de to sider er hinandens spejlbillede. */
const DELE = {
  hus: ['M0.0.0 k0.3.0 t2.3.1 K0.0.2 r1.2.2 k0.3.2 k0.3.3'],
  kat: ['t0.0.0 t3.1.0 K0.0.1 K0.0.3 T0.2.3 p1.4.3'],
  hund: ['K0.1.0 k0.0.1 t1.3.0 r0.1.2 r0.3.2 t3.4.1 k0.1.3 k0.4.3'],
  fisk: ['T3.0.0 T0.2.0 T2.0.2 T1.2.2 m3.4.1'],
  baad: ['T3.0.2 M1.2.0 t2.0.4 r0.1.4 k0.3.4 t1.4.4'],
  raket: ['m0.1.0 K0.1.1 r0.1.3 r0.1.4 t3.0.3 k0.0.4 t0.3.3 k0.3.4', 1],
  robot: ['r1.1.0 K0.2.0 r1.0.2 K0.1.2 r1.3.2 r1.4.2 k0.1.4 k0.3.4'],
  and: ['h0.1.0 r0.1.1 t2.0.1 r0.1.2 r0.3.2 t3.4.1 c2.1.3 r0.2.3 c1.4.3'],
  sommerfugl: ['h3.0.0 r1.1.0 r1.3.0 h1.4.0 r1.2.0 r1.2.2 h3.1.2 h1.3.2', 1],
  gran: ['T3.0.0 T0.2.0 T3.0.2 T0.2.2 r0.1.4', 1],
  krone: ['T0.0.0 T3.2.0 d0.1.0 r0.0.2 r0.2.2', 1],
  hjerte: ['h0.0.0 h0.2.0 T2.0.1 T1.2.1', 1],
  is: ['h0.1.0 c3.0.1 r0.1.1 c0.3.1 T2.0.2 T1.2.2', 1],
  bil: ['z0.1.1 r0.0.2 k0.2.2 r0.3.2 h2.0.3 h2.3.3'],
  tog: ['k0.0.0 K0.0.1 r1.2.1 K0.3.0 r0.3.2 h2.0.3 h2.3.3'],
  elefant: ['K0.0.0 r1.0.2 K0.2.1 r1.4.1 k0.2.3 k0.4.3'],
  kanin: ['r1.0.0 r1.2.0 r0.0.2 k0.2.2 c2.0.3 k0.1.3 c1.2.3', 1],
  skildpadde: ['c3.0.1 c3.1.0 r0.2.0 c0.4.0 r0.1.1 r0.3.1 t1.1.2 t2.4.2'],
  hval: ['c3.0.1 r0.1.1 t0.3.1 c2.0.2 r0.1.2 k0.3.2 p1.4.1 t2.4.0'],
  pingvin: ['h0.1.0 K0.1.1 t3.0.2 t0.3.2 r0.1.3 h0.0.4 h0.2.4', 1],
  ugle: ['t0.0.0 t3.3.0 r0.0.1 r0.2.1 K0.0.2 K0.2.2 c2.0.4 r0.1.4 c1.3.4', 1],
  slot: ['m0.0.0 m0.3.0 K0.0.1 K0.3.1 r0.0.3 r0.3.3 r1.2.2', 1],
  svamp: ['c3.0.0 r0.1.0 c0.3.0 r0.0.1 r0.2.1 K0.1.2', 1],
  giraf: ['r0.0.0 r1.1.1 t0.2.2 r0.1.3 k0.3.3 k0.1.4 k0.3.4 t1.4.3'],
  snegl: ['r1.0.1 h0.2.0 r0.2.1 r0.1.2 k0.3.2 t0.4.2'],
  dino: ['k0.0.1 K0.1.1 m0.1.0 r1.3.1 t0.3.0 t0.4.2 k0.1.3 k0.3.3'],
  prinsesse: ['h0.1.0 r0.1.1 t3.0.2 r0.1.2 t0.3.2 r0.0.3 r0.2.3', 1],
  enhjoerning: ['t0.1.0 r0.0.1 k0.1.2 t0.2.2 r0.1.3 r0.3.3 k0.1.4 k0.4.4'],
  stjerne: ['x0.2.1 a0.3.0 a1.3.3 a1.1.1 a0.1.2 a1.5.1 a0.5.2', 1],
  aedelsten: ['e0.1.0 b1.4.0 e3.1.1 b0.4.1 A1.2.2'],
  raev: ['a0.1.0 a0.5.0 e3.1.1 b0.4.1 A1.2.2'],
  ufo: ['e0.3.0 e3.1.1 b0.4.1 b0.6.1 a1.2.2 a1.6.2'],
  tulipan: ['a0.1.0 a0.3.0 a0.5.0 e3.1.1 b0.4.1 e3.2.2 b0.2.3 b1.2.4'],
  krabbe: ['x0.4.1 b0.2.1 b1.7.1 a0.3.0 a0.7.0 a1.2.2 a1.8.2', 1],
} satisfies Record<string, [string, 1?]>;
export type FigurId = keyof typeof DELE;
export interface Figur { id: FigurId; net: Net; dele: Lag[]; /** Brættets mål i nettet. */ w: number; h: number; x0: number; ens: boolean }
export const maal = (l: readonly Lag[]) => ({ x0: Math.min(...l.map((q) => q.x)), y0: Math.min(...l.map((q) => q.y)), x1: Math.max(...l.map((q) => q.x + FORM[q.k][q.r].w)), y1: Math.max(...l.map((q) => q.y + FORM[q.k][q.r].h)) });
export const FIGUR = Object.fromEntries((Object.entries(DELE) as [FigurId, [string, 1?]][]).map(([id, [s, ens]]) => { const dele = laes(s), m = maal(dele); return [id, { id, net: netOf(dele[0].k), dele, w: m.x1, h: m.y1, x0: m.x0, ens: !!ens }]; })) as Record<FigurId, Figur>;
export const FIGURER = Object.keys(DELE) as FigurId[];

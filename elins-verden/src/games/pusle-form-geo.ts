/**
 * Formernes regnestykke, helt uden tegning. Alle klodser ligger i et af to net, og i hvert net er fladen delt i små felter:
 * kvadratnettet ('k') har fire trekanter i hver tern, mønsternettet ('s') er ligesidede trekanter. En figur er en mængde felter,
 * og den er løst, når felterne er dækket. Derfor er enhver lovlig måde at lægge klodserne på rigtig.
 */
import { pick, sample, shuffle } from '../engine/util';

export type Net = 'k' | 's';
/** En klods på plads: slags, drejning i trin (90° eller 60°) og øverste venstre hjørne i nettet. */
export interface Lag { k: string; r: number; x: number; y: number }
type P = [x: number, y: number];
/** En klods i én drejning. cx, cy = tyngdepunktet; par = hjørnernes lige/ulige i mønsternettet. */
export interface Form { p: P[]; felt: P[]; cx: number; cy: number; w: number; h: number; par: number }

const bue = (cx: number, cy: number, a: number, b: number) => Array.from({ length: 19 }, (_, i): P => { const v = ((a + ((b - a) * i) / 18) * Math.PI) / 180; return [cx + Math.cos(v), cy + Math.sin(v)]; });
const pkt = (...n: number[]) => n.reduce<P[]>((l, v, i) => (i % 2 ? l[l.length - 1].push(v) : l.push([v] as unknown as P), l), []);
/**
 * Klodserne. Hjørnerne er i nettets mål (i mønsternettet er x halve sider og y rækker).
 * Bundne stykker af en cirkel har deres egne felter: et for hver kvarte cirkel.
 */
const SLAGS: Record<string, { net: Net; p: P[]; kvart?: P[]; c: string }> = {
  t: { net: 'k', p: pkt(0, 0, 1, 1, 0, 1), c: '#ff9a3d' },            // lille trekant
  m: { net: 'k', p: pkt(0, 1, 1, 0, 2, 1), c: '#e2589c' },            // mellemstor trekant med den lange side ned
  T: { net: 'k', p: pkt(0, 0, 2, 2, 0, 2), c: '#4fbf63' },            // stor trekant
  k: { net: 'k', p: pkt(0, 0, 1, 0, 1, 1, 0, 1), c: '#ffcb3a' },      // lille firkant
  K: { net: 'k', p: pkt(0, 0, 2, 0, 2, 2, 0, 2), c: '#3f9cf0' },      // stor firkant
  r: { net: 'k', p: pkt(0, 0, 2, 0, 2, 1, 0, 1), c: '#ff6258' },      // rektangel
  p: { net: 'k', p: pkt(0, 0, 1, 0, 2, 1, 1, 1), c: '#9b6bdf' },      // skæv firkant …
  q: { net: 'k', p: pkt(1, 0, 2, 0, 1, 1, 0, 1), c: '#c07be0' },      // … og dens spejlbillede
  d: { net: 'k', p: pkt(1, 0, 2, 1, 1, 2, 0, 1), c: '#35c3b4' },      // firkant på spidsen
  z: { net: 'k', p: pkt(1, 0, 2, 0, 3, 1, 0, 1), c: '#a7cf3f' },      // trapez
  h: { net: 'k', p: bue(1, 1, 180, 360), kvart: [[4, 4], [8, 4]], c: '#ff9cc4' },               // halv cirkel
  c: { net: 'k', p: [[0, 1] as P, ...bue(0, 1, 270, 360)], kvart: [[2, 4]], c: '#8ed4f5' },     // kvart cirkel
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
    if (o.hoejst !== undefined && lagt.length + Math.ceil(fri.size / stoerst) > o.hoejst) return;
    if (!fri.size) { stop = !besoeg([...lagt]); return; } if (++knuder > maks) { stop = true; return; }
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
  for (let m = 0; m <= Math.min(3, fri.length); m++) for (const v of udvalg(fri, m)) { const s = proev([...maa, ...v]); if (s) return s; }
  return null; // der skal mere til: så viser spillet sin egen løsning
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
  for (let i = 0; i < 14; i++) { const s = loesning(felter, lager, { maks: 90, hoejst: til, orden: (l) => { const v = Object.fromEntries(l.map((k) => [k, Math.random() * (k === 't' || k === 'a' || k === 'c' ? 0.75 : 1)])); return [...l].sort((a, b) => v[b] - v[a]); } }); if (s && s.length >= fra) return s; }
  return null;
}
/** Den måde, der bruger færrest klodser. */
export function faerrest(felter: Set<number>, net: Net): Lag[] | null {
  const lager = Object.fromEntries(KLODSER.filter((k) => netOf(k) === net).map((k) => [k, 4]));
  for (let n = 1; n < 12; n++) { const s = loesning(felter, lager, { hoejst: n, maks: 1500 }); if (s) return s; } return null;
}

// ---- Figurerne ----
/** Hver figur er bygget af klodser, så den altid kan løses. ens = de to sider er hinandens spejlbillede. */
const DELE = {
  hus: ['T3.0.0 T0.2.0 k0.3.0 t2.3.1 K0.0.2 r1.2.2 k0.3.2 k0.3.3'],
  kat: ['t0.0.0 t3.1.0 K0.0.1 K0.0.3 T0.2.3 p1.4.3'],
  hund: ['K0.1.0 k0.0.1 t1.3.0 r0.1.2 r0.3.2 t3.4.1 k0.1.3 k0.4.3'],
  fisk: ['T3.0.0 T0.2.0 T2.0.2 T1.2.2 m3.4.1'],
  baad: ['T0.2.0 t3.1.1 t2.0.2 r0.1.2 k0.3.2 t1.4.2'],
  raket: ['m0.1.0 K0.1.1 r0.1.3 r0.1.4 t3.0.3 k0.0.4 t0.3.3 k0.3.4', 1],
  robot: ['r1.1.0 K0.2.0 r1.0.2 K0.1.2 r1.3.2 r1.4.2 k0.1.4 k0.3.4'],
  and: ['h0.1.0 r0.1.1 t2.0.1 r0.1.2 r0.3.2 t3.4.1 c2.1.3 r0.2.3 c1.4.3'],
  sommerfugl: ['h0.0.0 h0.3.0 T2.0.1 T1.3.1 r1.2.1 k0.2.3 c2.1.3 c1.3.3', 1],
  gran: ['T3.0.0 T0.2.0 T3.0.2 T0.2.2 r0.1.4', 1],
  krone: ['T0.0.0 T3.2.0 d0.1.0 r0.0.2 r0.2.2', 1],
  hjerte: ['h0.0.0 h0.2.0 T2.0.1 T1.2.1', 1],
  is: ['h0.1.0 c3.0.1 r0.1.1 c0.3.1 T2.0.2 T1.2.2', 1],
  bil: ['z0.1.1 r0.0.2 k0.2.2 r0.3.2 h2.0.3 h2.3.3'],
  tog: ['k0.0.0 K0.0.1 r1.2.1 K0.3.0 r0.3.2 h2.0.3 h2.3.3'],
  elefant: ['K0.0.0 r1.0.2 K0.2.1 r1.4.1 k0.2.3 k0.4.3'],
  kanin: ['k0.0.0 k0.3.0 p0.0.1 q0.2.1 h3.0.2 K0.1.2 h1.3.2', 1],
  skildpadde: ['c3.0.1 c3.1.0 r0.2.0 c0.4.0 r0.1.1 r0.3.1 k0.1.2 k0.4.2'],
  hval: ['c3.0.1 r0.1.1 t0.3.1 c2.0.2 r0.1.2 k0.3.2 p1.4.1 t2.4.0'],
  pingvin: ['h0.1.0 K0.1.1 t3.0.2 t0.3.2 r0.1.3 h0.0.4 h0.2.4', 1],
  ugle: ['t0.0.0 t3.3.0 r0.0.1 r0.2.1 K0.0.2 K0.2.2 c2.0.4 r0.1.4 c1.3.4', 1],
  slot: ['m0.0.0 m0.3.0 K0.0.1 K0.3.1 r0.0.3 r0.3.3 r1.2.2', 1],
  svamp: ['c3.0.0 r0.1.0 c0.3.0 r0.0.1 r0.2.1 K0.1.2', 1],
  giraf: ['r0.0.0 r1.1.1 t0.2.2 r0.1.3 k0.3.3 k0.1.4 k0.3.4 t1.4.3'],
  snegl: ['r1.0.1 h0.2.0 r0.2.1 r0.1.2 k0.3.2 t0.4.2'],
  dino: ['k0.0.0 r1.1.0 t0.2.1 K0.1.2 T0.3.2 k0.1.4 k0.3.4'],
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

// ---- Opgaverne ----
/** Opgavetyperne og de niveauer, de hører til. fri kommer af sig selv sidst i hvert andet besøg. */
export const TYPER = { hul: [1, 3], streger: [1, 3], drej: [2, 4], to: [1, 5], nogle: [3, 5], tom: [4, 8], andre: [4, 8], ekstra: [5, 8], spejl: [5, 8], faerre: [6, 8] } as const;
export type Type = keyof typeof TYPER | 'fri';
export interface Stk { k: string; r: number }
export interface Opgave {
  type: Type; fig: FigurId | null; net: Net; w: number; h: number; x0: number;
  /** Hele formen, der skal fyldes (silhuetten), og det, der ligger der i forvejen. */ maal: Lag[]; fast: Lag[];
  /** Klodser, der er tegnet streger for, og om de er tonet i klodsernes farver. */ streger: Lag[]; tone: boolean;
  /** Klodserne i bakken, og én måde at gøre det på (kun til hjælpen: alle måder er rigtige). */ lager: Stk[]; facit: Lag[];
  /** spejl: silhuetten vises ikke, og spejlets plads. */ skjult: boolean; akse: number;
  /** andre og faerre: figuren, som Dryp byggede den, og hvor få klodser der skal til. */ model: Lag[]; hoejst: number;
}
/** Felterne, der mangler at blive dækket. */
export const mangler = (o: Opgave) => felterUden(daekAlt(o.maal), o.fast.flatMap(daek));
const andenVej = (l: Stk): Stk => ({ k: l.k, r: trin(l.k) < 2 ? 0 : pick(Array.from({ length: trin(l.k) }, (_, i) => i).filter((r) => r !== l.r)) }), tilfaeldig = (l: Stk): Stk => ({ k: l.k, r: Math.floor(Math.random() * trin(l.k)) });
const ens = (a: Lager, b: Lager) => Object.keys({ ...a, ...b }).every((k) => (a[k] ?? 0) === (b[k] ?? 0)), faelles = (a: Lager, b: Lager) => Object.keys(a).reduce((n, k) => n + Math.min(a[k], b[k] ?? 0), 0);
const MANGE: Partial<Record<Type, Record<number, [number, number]>>> = {
  streger: { 1: [4, 6], 2: [5, 7], 3: [6, 8] }, nogle: { 3: [4, 6], 4: [5, 7], 5: [6, 9] }, tom: { 4: [4, 6], 5: [5, 7], 6: [6, 7], 7: [7, 8], 8: [8, 9] },
  andre: { 4: [4, 6], 5: [5, 7], 6: [6, 8], 7: [7, 9], 8: [8, 9] }, ekstra: { 5: [5, 6], 6: [6, 7], 7: [6, 7], 8: [7, 8] },
};
/** Figurerne, der kan bruges til opgaven på det niveau. */
export function egnede(type: Type, lv: number): FigurId[] {
  const m = MANGE[type]?.[lv]; return FIGURER.filter((id) => { const f = FIGUR[id], n = f.dele.length, drej = f.dele.filter((l) => trin(l.k) > 1).length;
    if (type === 'drej') return drej >= 3 && drej <= 6; if (type === 'hul') return n > 3; if (type === 'spejl') return f.ens && (lv < 7 ? flader(halvdel(f, false)) > 7 : f.net === 'k' && (f.x0 + f.w) % 2 === 0 && flader(halvdel(f, true)) > 15);
    if (type === 'streger' || type === 'nogle' || (type === 'tom' && lv < 6)) return n >= m![0] && n <= m![1]; if (type === 'faerre') return daekAlt(f.dele).size > (f.net === 'k' ? 20 : 8); const s = daekAlt(f.dele).size / (f.net === 'k' ? 1 : 0.42); return s / m![0] > 4.2 && s / m![1] < 10; });
}
/** Den venstre side af en ens figur. hel = figuren deles midt over; ellers bliver klodserne på midten liggende hele. */
const halvdel = (f: Figur, hel: boolean) => { const S = f.x0 + f.w; return hel ? new Set([...daekAlt(f.dele)].filter((n) => sted(n)[0] < S * 3)) : daekAlt(f.dele.filter((l) => (l.x + FORM[l.k][l.r].w) * 2 <= S)); };
/** Hvor meget et område fylder: fire for en hel tern. */
const flader = (s: Set<number>) => [...s].reduce((n, m) => n + (rund(m) ? 3 : 1), 0);
export function lav(type: Type, lv: number, vaelg: <T extends string>(l: readonly T[]) => T = pick): Opgave {
  const figs = type === 'to' || type === 'fri' ? [] : egnede(type, lv), fig = figs.length ? vaelg(figs) : null;
  for (let i = 0; i < 40; i++) { const o = type === 'to' ? lavTo(lv, i < 3 ? vaelg : pick) : forsoeg(type, lv, i < 3 || !fig ? fig : pick(figs)); if (o) return o; }
  return forsoeg('streger', 1, 'hjerte')!;
}
/** Regnes kun ud én gang for hver figur: det er den tungeste udregning. */
const FAERREST: Partial<Record<FigurId, Lag[] | null>> = {};
function forsoeg(type: Type, lv: number, fig: FigurId | null): Opgave | null {
  if (type === 'fri') { const net: Net = Math.random() < 0.72 ? 'k' : 's'; return { type, fig: null, net, w: net === 'k' ? 5 : 9, h: 5, x0: 0, maal: [], fast: [], streger: [], tone: false, lager: shuffle((net === 'k' ? pick(['KrktthTcm', 'KTTrkthht', 'KrrkkttmTd', 'zKTthhkrp']) : pick(['xeebbaaaA', 'xxebbaaa', 'AAeebbaa'])).split('').map((k) => ({ k, r: 0 }))), facit: [], skjult: false, akse: 0, model: [], hoejst: 0 }; }
  const f = FIGUR[fig!], alt = daekAlt(f.dele), o: Opgave = { type, fig, net: f.net, w: f.w, h: f.h, x0: f.x0, maal: f.dele, fast: [], streger: [], tone: false, lager: [], facit: f.dele, skjult: false, akse: 0, model: [], hoejst: 0 }, m = MANGE[type]?.[lv];
  const kort = (l: Lag[]) => { o.facit = l; o.lager = shuffle(l.map((q) => (trin(q.k) > 1 && Math.random() < 0.75 ? andenVej(q) : { k: q.k, r: q.r }))); };
  switch (type) {
    case 'hul': {
      const n = lv < 3 ? 1 : 2, h = sample(f.dele, n); if (n > 1 && h[0].k === h[1].k) return null; o.facit = h; o.fast = f.dele.filter((l) => !h.includes(l));
      const falske = sample(KLODSER.filter((k) => netOf(k) === f.net && !h.some((l) => l.k === k) && !(k === 'p' && h[0].k === 'q') && !(k === 'q' && h[0].k === 'p')), lv < 3 ? lv + 1 : 2); o.lager = shuffle([...h.map((l) => (lv < 2 ? { k: l.k, r: l.r } : tilfaeldig(l))), ...falske.map((k) => tilfaeldig({ k, r: 0 }))]); return o;
    }
    case 'streger': o.lager = shuffle(f.dele.map((l) => (lv > 2 && Math.random() < 0.5 ? andenVej(l) : { k: l.k, r: l.r }))); o.streger = f.dele; o.tone = lv < 2; return o;
    case 'drej': o.fast = f.dele.filter((l) => trin(l.k) < 2); o.facit = f.dele.filter((l) => trin(l.k) > 1); o.lager = shuffle(o.facit.map(andenVej)); o.streger = o.facit; o.tone = lv < 3; return o;
    case 'nogle': kort(f.dele); o.streger = sample(f.dele, Math.max(1, Math.round(f.dele.length * (lv < 4 ? 0.6 : lv < 5 ? 0.45 : 0.3)))); return o;
    case 'tom': { const d = lv < 6 ? f.dele : del(alt, f.net, m![0], m![1]); if (!d) return null; kort(d); return o; }
    case 'andre': { const d = del(alt, f.net, m![0], m![1]); if (!d) return null; const a = tael(d), b = tael(f.dele); if (ens(a, b) || faelles(a, b) > d.length * 0.6) return null; kort(d); o.model = f.dele; return o; }
    case 'ekstra': { const d = lv < 6 && f.dele.length <= m![1] ? f.dele : del(alt, f.net, m![0], m![1]); if (!d) return null; kort(d); const s = KLODSER.filter((k) => netOf(k) === f.net && FORM[k][0].felt.length < 12 && ((k !== 'h' && k !== 'c') || d.some((l) => l.k === 'h' || l.k === 'c'))); o.lager = shuffle([...o.lager, ...sample(s, lv < 7 ? 1 : 2).map((k) => tilfaeldig({ k, r: 0 }))]); return o; }
    case 'spejl': {
      const S = f.x0 + f.w, over = lv > 6 ? [] : f.dele.filter((l) => l.x * 2 < S && (l.x + FORM[l.k][l.r].w) * 2 > S), halvt = halvdel(f, lv > 6); const d = del(halvt, f.net, Math.max(3, lv - 3), Math.max(4, lv - 2)); if (!d) return null;
      o.fast = [...over, ...d]; kort(d.map((l) => spejl(l, S))); o.akse = S / 2; o.skjult = lv > 6; o.maal = [...o.fast, ...o.facit]; return o;
    }
    case 'faerre': {
      const b = (FAERREST[f.id] ??= faerrest(alt, f.net)); if (!b || b.length < 3 || b.length > 7) return null; const d = del(alt, f.net, b.length + 2, 10, f.net === 'k' ? 'K' : 'x'); if (!d) return null; const t = tael(b), smaa = d.filter((l) => FORM[l.k][0].felt.length < 9 && !t[l.k]);
      kort(b); o.lager = shuffle([...o.lager, ...sample(smaa.length ? smaa : d, Math.min(smaa.length || d.length, lv < 7 ? 2 : 3, 10 - b.length)).map(tilfaeldig)]); o.model = d; o.hoejst = b.length; return o;
    }
  }
  return null;
}
/** Former, som to klodser kan blive til, fra de nemme til de svære. */
const TO: [fra: number, til: number, form: string][] = [[1, 3, 'K0.0.0'], [1, 3, 'h0.0.0 h2.0.1'], [1, 4, 'T3.0.0 T0.2.0'], [1, 4, 'x0.1.0'], [2, 4, 'r0.0.0 r0.0.1 k0.2.0 k0.2.1'], [3, 5, 'd0.0.0'], [3, 5, 'T0.0.0'], [3, 5, 'z0.0.0'], [3, 5, 'b0.1.0'], [3, 5, 'e0.1.0'], [3, 5, 'h0.0.0 r0.0.1'], [4, 5, 'A0.0.0'], [4, 5, 'r0.0.0 k0.2.0 m0.0.1'], [4, 5, 'm0.0.0 r0.0.1'], [4, 5, 'K0.0.0 t0.2.0 t1.2.1'], [4, 5, 'T0.0.0 T1.0.2'], [4, 5, 'K0.0.0 T0.2.0'], [4, 5, 'e0.1.0 a1.1.1 a1.3.1'], [4, 5, 'e0.1.0 b1.4.0'], [5, 5, 'd0.0.0 t1.1.1'], [5, 5, 'p0.0.0 k0.2.0 t0.1.0']];
export const TOFORMER = TO.map(([a, b, s]) => ({ fra: a, til: b, maal: laes(s) }));
/** Alle måder at dække et område på med de klodser, der er (op til en grænse). */
export function alle(felter: Set<number>, lager: Lager, hoejst = 9, graense = 300) { const u: Lag[][] = []; loes(felter, lager, (l) => { u.push(l); return u.length < graense; }, { hoejst }); return u; }
function lavTo(lv: number, vaelg: (l: readonly string[]) => string): Opgave | null {
  const d = laes(vaelg(TO.filter(([a, b]) => lv >= a && lv <= b).map((q) => q[2]))), net = netOf(d[0].k), m = maal(d), felter = new Set<number>(); let n = 0; for (const l of d) for (const q of daek(l)) { felter.add(q); n++; } if (n !== felter.size) return null;
  const slags = KLODSER.filter((k) => netOf(k) === net), par = alle(felter, Object.fromEntries(slags.map((k) => [k, 2])), 2).filter((l) => l.length === 2); if (!par.length) return null; const ret = pick(par), falske = shuffle(slags.filter((k) => !ret.some((l) => l.k === k))).slice(0, lv < 3 ? 1 : lv < 4 ? 2 : 3), lager = [...ret.map((l) => l.k), ...falske];
  if (alle(felter, tael(lager.map((k) => ({ k })))).some((l) => l.length !== 2)) return null; // netop to klodser skal kunne fylde den
  return { type: 'to', fig: null, net, w: m.x1, h: m.y1, x0: m.x0, maal: d, fast: [], streger: [], tone: false, lager: shuffle([...ret.map((l) => (lv < 3 ? { k: l.k, r: l.r } : tilfaeldig(l))), ...falske.map((k) => tilfaeldig({ k, r: 0 }))]), facit: ret, skjult: false, akse: 0, model: [], hoejst: 0 };
}

/** Er opgaven løst? Alle felter dækket og intet udenfor; hvilke klodser, der ligger hvor, er lige meget. */
export const fyldt = (o: Opgave, lagt: readonly Lag[], felter = mangler(o)) => { const d = lagt.flatMap(daek); return d.length === felter.size && d.every((n) => felter.has(n)) && (!o.hoejst || lagt.length <= o.hoejst); };
/** Må klodsen ligge her lige nu? Alt inde i silhuetten er tilladt, også det, der ikke fører til målet. */
export const maaLigge = (o: Opgave, k: string, r: number, lagt: readonly Lag[], felter = mangler(o)) => pladser(k, r, new Set([...o.fast, ...lagt].flatMap(daek)), o.w, o.h, o.type === 'fri' || o.skjult ? null : felter).filter((l) => !o.skjult || l.x >= o.akse - 0.5);
/** Vejen videre: hvad skal væk, og hvad skal hvorhen? Svaret findes altid, for facit kan altid lægges. */
export function plan(o: Opgave, lagt: readonly Lag[], rest: readonly { k: string }[], felter = mangler(o)): { vaek: number[]; resten: Lag[] } {
  const v = videre(felter, lagt, rest, o.hoejst || undefined); if (v) return v; const l = [...o.facit], vaek: number[] = [];
  lagt.forEach((q, i) => { const j = l.findIndex((f) => f.k === q.k && f.r === q.r && f.x === q.x && f.y === q.y); if (j < 0) vaek.push(i); else l.splice(j, 1); }); return { vaek, resten: l };
}

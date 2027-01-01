import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, say, sfx, speaking, type Line } from '../engine/audio';
import { clamp, dist, ease, lerp, pick, rand, sample, shuffle } from '../engine/util';
import { PAL, box, clay, fill } from '../art/kit';
import { sprite2 } from '../art/places';
import { MH, MOTIVER, MW, egne, klar, slipMotiv, tegnMotiv } from '../art/motiv';
import { FIGS, type FigId } from '../art/figures';
import { BAAND, ENS, HISTORIER, Kilde, TH, TOSSER, TW, brik, felter, forskel, gele, historie, kig, laas, ramme, slipKladde, soem, tosse, vaerksted, type HistId, type Udsnit } from '../art/pusle-byt';
import { nyt, opgave, type Typer } from '../store';
import { WORDS, type WordId } from '../words';
import { DrypTur } from './dryptur';
import { nod, quiet } from './rim';

// ---- Opgaven (ren logik, prøvet af i tests/pusle-byt-bevis.mjs) ----
export type BType = 'strimler' | 'vendt' | 'tosse' | 'frit' | 'byt' | 'historie' | 'drej' | 'bunke' | 'begge' | 'skub';
export const TYPER: Typer<BType> = { strimler: [1, 5], vendt: [1, 4], tosse: [1, 8], frit: [1, 8], byt: [2, 8], historie: [3, 8], drej: [3, 8], bunke: [4, 8], begge: [6, 8], skub: [6, 8] };
/** Typer, hvor billedet er et af de fælles motiver og kan hænge i Legelandet bagefter. */
const MED_MOTIV: BType[] = ['strimler', 'vendt', 'byt', 'drej', 'bunke', 'begge', 'skub'];
const HELE: Udsnit = { x: 0, y: 0, w: MW, h: MH }, KVADRAT: Udsnit = { x: 90, y: 0, w: 540, h: 540 }, BRED: Udsnit = { x: 0, y: 44, w: 720, h: 480 }, HOEJ: Udsnit = { x: 135, y: 0, w: 450, h: 540 };
/** Fire figurer får lidt smallere kort, så benene stadig er store nok at tage fat i. */
const kortB = (n: number) => (n > 3 ? 154 : TW);
/** n × m brikker på hvert af hold brætter. */
export interface Gitter { n: number; m: number; hold: number; u: Udsnit; /** Højst så mange brikker vendt eller drejet. */ antal?: number }
/** En runde kan være samme billede klippet ud igen på en ny måde. */
export function gitre(type: BType, lv: number): Gitter[] {
  const g = (n: number, m: number, u = HELE, hold = 1, antal?: number): Gitter => ({ n, m, u, hold, antal });
  switch (type) {
    case 'strimler': return lv < 2 ? [g(3, 1), g(1, 3)] : lv < 3 ? [g(4, 1), g(1, 3)] : lv < 4 ? [pick([g(5, 1), g(1, 4)])] : lv < 5 ? [pick([g(6, 1), g(1, 5)])] : [pick([g(7, 1), g(1, 6)])];
    case 'vendt': return lv < 2 ? [g(2, 2, HELE, 1, 1), g(3, 2, HELE, 1, 1), g(4, 3, HELE, 1, 1)] : lv < 3 ? [g(3, 2, HELE, 1, 1), g(4, 3, HELE, 1, 2)] : lv < 4 ? [g(3, 3, HELE, 1, 2), g(4, 3, HELE, 1, 3)] : [g(4, 3, HELE, 1, 3), g(4, 4, HELE, 1, 5)];
    case 'byt': return [lv < 3 ? g(2, 2) : lv < 4 ? g(3, 2) : lv < 5 ? pick([g(3, 2), g(2, 3)]) : lv < 6 ? g(3, 3) : lv < 7 ? pick([g(4, 3), g(3, 3)]) : lv < 8 ? g(4, 3) : pick([g(4, 4), g(5, 3)])];
    case 'drej': return [lv < 4 ? g(2, 2, KVADRAT) : lv < 6 ? g(3, 2, BRED) : lv < 7 ? g(3, 3, KVADRAT) : g(4, 3)];
    case 'begge': return [lv < 7 ? g(2, 2, KVADRAT) : lv < 8 ? g(3, 2, BRED) : pick([g(3, 2, BRED), g(3, 3, KVADRAT)])];
    case 'bunke': return [lv < 6 ? g(2, 2, HOEJ, 2) : lv < 7 ? g(2, 3, HOEJ, 2) : pick([g(3, 2, HOEJ, 2), g(2, 3, HOEJ, 2)])];
    case 'skub': return [lv < 8 ? pick([g(3, 2), g(2, 3)]) : g(3, 3)];
    case 'historie': return [g(4, lv < 6 ? 1 : 2, { x: 0, y: 0, w: MW, h: lv < 6 ? 330 : 500 })];
    case 'tosse': { const [n, r] = lv < 2 ? [3, 2] : lv < 4 ? [3, 3] : lv < 6 ? pick([[3, 3], [4, 2]]) : [4, 3]; return [g(n, r, { x: 0, y: 0, w: kortB(n) * n, h: TH })]; }
    default: return [g(1, 3, { x: 0, y: 0, w: TW, h: TH })];
  }
}
/** Brikkerne har nummer efter det sted, de hører til. plads[p] = brikken, der ligger på plads p. */
export interface Stand { type: BType; n: number; m: number; hold: number; plads: number[]; /** Kvarte omgange, brikken er drejet. */ rot: number[]; /** Brikker, der sidder fast fra starten. */ fast: boolean[]; /** Kun skub: brikker, der ser ens ud, har samme nummer og må bytte plads. */ ens?: number[] }
const NN = (s: Stand) => s.n * s.m, naboer = (s: Stand, p: number): [number, number][] => { const b = Math.floor(p / NN(s)), q = p % NN(s), x = q % s.n, y = Math.floor(q / s.n), o = b * NN(s); return [[0, y ? o + q - s.n : -1], [1, x < s.n - 1 ? o + q + 1 : -1], [2, y < s.m - 1 ? o + q + s.n : -1], [3, x ? o + q - 1 : -1]]; };
/** Hører de to naboer sammen, som de ligger nu? side: 0 = over, 1 = højre, 2 = under, 3 = venstre. */
export function passerSammen(s: Stand, p: number, side: number, q: number): boolean {
  if (q < 0) return false; const a = s.plads[p], b = s.plads[q]; if (s.rot[a] || s.rot[b]) return false;
  if (s.type === 'tosse') return side % 2 === 0 && a % s.n === b % s.n;
  if (s.type === 'historie' && side % 2 === 0) return false; // to historier under hinanden hænger ikke sammen
  if (s.type === 'skub') { const H = s.plads.length - 1; const e = (i: number) => s.ens?.[i] ?? i; return a !== H && b !== H && e(a) === e(p) && e(b) === e(q); }
  return naboer(s, a)[side][1] === b;
}
/** Alle pladser, der hænger sammen med p. */
export function gruppe(s: Stand, p: number): number[] { const ud = [p]; if (s.type === 'skub') return ud; for (const a of ud) for (const [side, q] of naboer(s, a)) if (!ud.includes(q) && passerSammen(s, a, side, q)) ud.push(q); return ud; }
const laast = (s: Stand, p: number) => gruppe(s, p).some((q) => s.fast[s.plads[q]]);
const perm = (n: number): number[][] => (n < 2 ? [[0]] : perm(n - 1).flatMap((l) => Array.from({ length: n }, (_, i) => [...l.slice(0, i), n - 1, ...l.slice(i)])));
const bytninger = (hen: number[]) => { let r = hen.length; const set = new Set<number>(); hen.forEach((_, i) => { if (set.has(i)) return; r--; for (let j = i; !set.has(j); j = hen[j]) set.add(j); }); return r; };
/** Tossedyr må stå i den søjle, det passer bedst: søjlen for hver figur, så der er færrest bytninger. */
export function soejler(s: Stand): { hvor: number[]; rest: number } { let bedst = { hvor: [] as number[], rest: Infinity }; for (const hvor of perm(s.n)) { let rest = 0; for (let r = 0; r < s.m; r++) rest += bytninger(Array.from({ length: s.n }, (_, x) => hvor[s.plads[r * s.n + x] % s.n])); if (rest < bedst.rest) bedst = { hvor, rest }; } return bedst; }
/** Det færreste antal bytninger, drej eller skub, der er tilbage. */
export function rest(s: Stand): number {
  if (s.type === 'skub') return skubbeTabel(s.n, s.m, s.ens)[nummer(s.plads)];
  const drej = s.rot.reduce((q, r) => q + (s.type === 'vendt' ? (r ? 1 : 0) : (4 - r) % 4), 0); return drej + (s.type === 'tosse' ? soejler(s).rest : bytninger(s.plads));
}
/** Hvor brikken på plads p hører hjemme. */
const hjem = (s: Stand, p: number) => (s.type === 'tosse' ? p - (p % s.n) + soejler(s).hvor[s.plads[p] % s.n] : s.plads[p]);
/** Flytter brikken på plads p (og alt, der er smeltet sammen med den) hen på q. Det, der lå der, rykker ud på de tomme pladser. null = kan ikke. */
export function flyt(s: Stand, p: number, q: number): number[] | null {
  if (p === q || laast(s, p) || (s.type === 'tosse' && Math.floor(p / s.n) !== Math.floor(q / s.n))) return null;
  const N = NN(s), K = (a: number) => [Math.floor(a / N), (a % N) % s.n, Math.floor((a % N) / s.n)], til = (c: number[]) => (c[0] < 0 || c[0] >= s.hold || c[1] < 0 || c[1] >= s.n || c[2] < 0 || c[2] >= s.m ? -1 : c[0] * N + c[2] * s.n + c[1]), G = gruppe(s, p); if (G.includes(q)) return null;
  const proev = (P: number[], fra: number) => {
    const A = K(fra), B = K(q), d = [0, 1, 2].map((i) => B[i] - A[i]), T = P.map((a) => til(K(a).map((v, i) => v + d[i]))); if (T.some((t, i) => t < 0 || (!P.includes(t) && laast(s, t)) || (s.type === 'tosse' && Math.floor(t / s.n) !== Math.floor(P[i] / s.n)))) return null;
    const ny = [...s.plads]; P.forEach((a, i) => (ny[T[i]] = s.plads[a])); for (const t of T) if (!P.includes(t)) { let c = K(t); do c = c.map((v, i) => v - d[i]); while (T.includes(til(c))); ny[til(c)] = s.plads[t]; } return ny;
  };
  // Går den samlede klump ud over kanten, tages den i et andet hjørne; ellers slipper brikken sine naboer
  const A = K(p), andre = G.filter((a) => a !== p).sort((a, b) => dist(K(a)[1], K(a)[2], A[1], A[2]) - dist(K(b)[1], K(b)[2], A[1], A[2])); for (const f of [p, ...andre]) { const r = proev(G, f); if (r) return r; } return proev([p], p);
}
export const loest = (s: Stand) => rest(s) === 0;

// Skubbespillet: afstanden til målet fra alle stillinger, regnet baglæns ud fra det færdige billede
const nummer = (a: number[]) => { let r = 0; for (let i = 0; i < a.length; i++) { let c = 0; for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) c++; r = r * (a.length - i) + c; } return r; }, tabeller = new Map<string, Uint8Array>();
/** De brikker, der kan glide ind i hullet fra plads h. */
const vedHul = (n: number, m: number, h: number) => { const x = h % n, y = Math.floor(h / n); return [y ? h - n : -1, x < n - 1 ? h + 1 : -1, y < m - 1 ? h + n : -1, x ? h - 1 : -1].filter((q) => q >= 0); };
export function skubbeTabel(n: number, m: number, ens?: number[]): Uint8Array {
  const k = `${n}x${m}:${ens ?? ''}`; let t = tabeller.get(k); if (t) return t; const N = n * m; let fak = 1; for (let i = 2; i <= N; i++) fak *= i; t = new Uint8Array(fak).fill(255); 
  // Er nogle af brikkerne ens, er der flere færdige billeder, og de ligger alle i bunden af tabellen
  const kl = ens ?? Array.from({ length: N }, (_, i) => i); let lag: number[][] = [[]]; for (let p = 0; p < N; p++) lag = lag.flatMap((a) => kl.flatMap((c, b) => (c === kl[p] && !a.includes(b) ? [[...a, b]] : []))); for (const a of lag) t[nummer(a)] = 0;

  for (let d = 1; lag.length; d++) { const ny: number[][] = []; for (const a of lag) { const h = a.indexOf(N - 1); for (const q of vedHul(n, m, h)) { const b = [...a]; b[h] = b[q]; b[q] = N - 1; const r = nummer(b); if (t[r] === 255) { t[r] = d; ny.push(b); } } } lag = ny; }
  if (tabeller.size > 3) tabeller.clear(); tabeller.set(k, t); return t;
}
/** Pladsen med den brik, der bør skubbes nu. */
export function bedsteSkub(s: Stand): number { const h = s.plads.indexOf(s.plads.length - 1), t = skubbeTabel(s.n, s.m, s.ens), d = t[nummer(s.plads)]; return vedHul(s.n, s.m, h).find((q) => { const b = [...s.plads]; b[h] = b[q]; b[q] = s.plads.length - 1; return t[nummer(b)] < d; }) ?? -1; }

/** Blander brikkerne: aldrig løst, så få som muligt, der allerede passer sammen, og et antal skridt, der passer til niveauet. */
export function bland(type: BType, lv: number, g: Gitter, fast: boolean[], ens?: number[]): Stand {
  const N = g.n * g.m * g.hold, id = Array.from({ length: N }, (_, i) => i), s: Stand = { type, n: g.n, m: g.m, hold: g.hold, plads: [...id], rot: id.map(() => 0), fast: [...fast], ens }, fri = id.filter((i) => !fast[i]);
  if (type === 'skub') { const [a, b] = lv < 7 ? [5, 7] : lv < 8 ? [9, 13] : [9, 14]; s.fast = id.map(() => false); const maal = a + Math.floor(Math.random() * (b - a + 1)); for (;;) { let h = N - 1, foer = -1; s.plads = [...id]; for (let i = 0; i < b + 9; i++) { const q = pick(vedHul(g.n, g.m, h).filter((v) => v !== foer)); s.plads[h] = s.plads[q]; s.plads[q] = N - 1; foer = h; h = q; const r = rest(s); if (r === maal) return s; } } }
  if (type === 'vendt') { for (const i of sample(fri, g.antal ?? 1)) s.rot[i] = 2; return s; }
  const sammen = (t: Stand) => id.reduce((q, p) => q + naboer(t, p).filter(([side, v]) => passerSammen(t, p, side, v) && !(t.fast[t.plads[p]] && t.fast[t.plads[v]])).length, 0) / 2;
  if (type === 'drej' || type === 'begge') { const k = type === 'begge' ? 0.5 : fri.length < 5 || lv > 6 ? 1 : 0.85; for (const i of fri) s.rot[i] = Math.random() < k ? pick(lv < 5 ? [2, 3, 3] : [1, 2, 3]) : 0; for (const i of fri.slice(0, 2)) if (s.rot.filter(Boolean).length < 2) s.rot[i] = 3; if (type === 'drej') return s; }
  let bedst = s, point = Infinity;
  for (let i = 0; i < 240 && point > 0; i++) {
    const t: Stand = { ...s, plads: [...id] }, puls = type === 'tosse' ? Array.from({ length: g.m }, (_, r) => r).slice(lv < 2 ? 1 : 0) : [-1];
    for (const r of puls) { const P = r < 0 ? fri : fri.filter((p) => Math.floor(p / g.n) === r), ny = shuffle(P); P.forEach((p, j) => (t.plads[p] = ny[j])); }
    if (!bytninger(t.plads) || (type === 'tosse' && !rest(t))) continue; if (fri.length < 4 && type !== 'tosse') return t; // så få brikker, at alle blandinger skal med
    const maal = type === 'tosse' ? (lv < 2 ? 2 : lv < 4 ? 3 : lv < 6 ? 4 : lv < 7 ? 5 : 6) : 99, v = sammen({ ...t, rot: id.map(() => 0) }) * 2 + (type === 'tosse' ? Math.abs(rest(t) - maal) : fri.filter((p) => t.plads[p] === p).length); if (v < point) { point = v; bedst = t; }
  }
  if (bedst === s && fri.length > 1) { const [a, b] = type === 'tosse' ? [g.n, g.n + 1] : fri; s.plads[a] = b; s.plads[b] = a; } return bedst;
}
/** Brugte hun mange flere skridt end nødvendigt, tæller det nænsomt: 0–1 er godt, 3 gør næste opgave lettere. */
export const skridtFejl = (brugt: number, faerrest: number) => (brugt <= faerrest * 1.6 + 2 ? 0 : brugt <= faerrest * 2.6 + 4 ? 1 : brugt <= faerrest * 4 + 7 ? 2 : 3);
/** Skubbespil kan ikke have søm i. I stedet må brikker, der ligner hinanden, bytte plads. null = for mange er ens. */
export function klasser(f: Uint8ClampedArray[]): number[] | null {
  const N = f.length, e = f.map((_, i) => i); for (let i = 0; i < N - 1; i++) for (let j = 0; j < i; j++) if (forskel(f[i], f[j]) < ENS) { const a = e[i], b = e[j]; e.forEach((v, k) => { if (v === a) e[k] = b; }); }
  const antal = e.map((v) => e.filter((w) => w === v).length); return Math.max(...antal) > 3 || new Set(e).size < Math.ceil(N * 0.6) ? null : e;
}
/** Måler et billede: hvilke felter skal sidde fast, for at hver fri brik har netop én rigtig plads? */
export function maalFast(type: BType, prøver: Uint8ClampedArray[]): boolean[] { return type === 'vendt' ? laas(prøver, [2], false) : type === 'drej' ? laas(prøver, [1, 2, 3], false) : type === 'begge' ? laas(prøver, [1, 2, 3]) : type === 'historie' || type === 'skub' ? prøver.map(() => false) : laas(prøver); }

interface Frit { f: FigId[][]; i: number[]; dx: number[]; n: Node[]; ok: Node | null; byttet: number }
interface Brik { id: number; n: Node; /** Vist drejning, i kvarte omgange. */ v: { r: number }; fuge: number[]; kilde: number; sx: number; sy: number }
interface Braet { x: number; y: number; w: number; h: number; u: Udsnit; motiv: string; kilde: number; amp: number; px: number; hop: number }
interface Gemt { leg: string; at: number; done: number; making: Game['making']; s: Stand | null; type: BType; ids: string[]; skridt: number }
/** Det, hun var i gang med, hvis scenen må bygges om efter en fejl. */
let gemt: Gemt | null = null;

/** Byttepuslespillet: billedet lever, mens det er i stykker. */
export class Byt extends Game {
  id = 'pusle' as const; maxLevel = 8; canTurn = true;
  s!: Stand; type: BType = 'strimler';
  private ids: string[] = []; private kilder: Kilde[] = []; private brikker: Brik[] = []; private braet: Braet[] = []; private maal: Target[] = []; private mine: Node[] = [];
  private cw = 0; private ch = 0; private busy = true; private klar: (() => void) | null = null; private valgt: Brik | null = null; private leder: Brik | null = null; private mt = 0; private ur = 0; private naeste = 0; private fart = 0;
  private samlet = { k: 0 }; private ingenFuge = false; private skridt = 0; private faerrest = 0; private uden = 0; private bedst = 0; private lyser: Brik[] = []; private tur: DrypTur | null = null; private glad = false; private smeltet = false; private gardin = { k: 1, til: 0 }; private aaben = false; private himmel = true; private frit: Frit | null = null; private sluttet = false; private igen: Gemt | null = null;

  setup() {
    this.rounds = this.level > 4 ? 4 : 5; this.add((g) => this.tegnSkygge(g), { z: 999 });
    if (gemt && gemt.leg === this.leg && Date.now() - gemt.at < 60000) { this.done = gemt.done; this.making = gemt.making; this.igen = gemt; } gemt = null;
  }
  bevar() { gemt = { leg: this.leg, at: Date.now(), done: this.done, making: this.making, s: this.klar && this.brikker.length ? this.s : null, type: this.type, ids: this.ids, skridt: this.skridt }; }
  leave() { this.slip(); slipKladde(); slipMotiv(); }
  private slip() { for (const k of this.kilder) k.slip(); this.kilder = []; }
  drawBack(g: G) { sprite2(g, 'byt-bag', this.w, this.h, (q) => vaerksted(q, this.w, this.h)); }

  // ---- Opgaven ----
  async round(i: number) {
    const lv = this.level, igen = this.igen; this.igen = null; let type = igen?.type ?? (this.turn ? 'byt' : opgave('pusle.byt', TYPER, lv));
    // Hun skal altid have et rigtigt billede med hjem
    if (!igen && i === this.rounds - 1 && !this.making && !MED_MOTIV.includes(type)) type = lv < 3 ? 'strimler' : lv < 6 ? 'byt' : 'drej';
    this.skridt = 0; this.uden = 0; this.valgt = this.leder = null; this.lyser = []; this.glad = false; this.sluttet = false; this.mt = rand(3); this.himmel = lv < 5;
    this.hint = () => { const m = this.bot(); return m && ('tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null); };
    this.prompt = [];
    if (type === 'frit') { this.type = type; await this.fritValg(); return; }
    for (const id of igen?.ids ?? []) if (id.includes(':')) await this.after(klar(id).catch(() => false));
    let G = this.turn ? [{ n: lv < 5 ? 2 : 3, m: 2, hold: 1, u: HELE } as Gitter] : gitre(type, lv); let skridt = igen?.skridt ?? 0, faerrest = 0;
    for (let j = 0; j < G.length; j++) {
      let g = G[j], fast: boolean[];
      if (igen?.s && !j) { this.ids = igen.ids; g = { ...g, n: igen.s.n, m: igen.s.m, hold: igen.s.hold }; fast = igen.s.fast; }
      else if (!j) { const v = await this.vaelg(type, g, lv); this.ids = v.ids; fast = v.fast; if (v.type !== type) { type = v.type; g = gitre('byt', 3)[0]; G = [g]; } const ids = v.ids, t = type; G = [g, ...G.slice(1).filter((q) => this.fastFor(t, q, ids).filter((f) => !f).length > Math.max(2, q.antal ?? 0))]; } else fast = this.fastFor(type, g, this.ids);
      this.type = type; this.s = igen?.s && !j ? igen.s : bland(type, lv, g, fast, type === 'skub' ? this.ens : undefined); if (this.turn) this.forTur(); this.faerrest = this.bedst = rest(this.s); faerrest += this.faerrest; this.skridt = 0;
      const done = new Promise<void>((r) => (this.klar = r)); this.byg(g); if (j) await this.wait(0.35); else { if (this.turn) void this.ask('tur.nu'); else if (type === 'historie') void this.ask('byt.historie'); await this.visHelt(!i && !igen); }
      if (!this.turn) await this.spred(); if (this.turn) await this.dryps(); else { this.busy = false; if (j || type !== 'historie') void this.ask(this.navn(type, g)); }
      if (!loest(this.s)) await done; this.klar = null; this.busy = true; this.valgt = null; this.lyser = []; skridt += this.skridt;
      if (j < G.length - 1) { this.right(this.braet[0].x, this.braet[0].y, '#ffd75e', j); await this.wait(0.7); this.ryd(true); }
    }
    if (type !== 'vendt') this.mistakes = Math.max(this.mistakes, skridtFejl(skridt, faerrest)); this.hint = null;
    if (MED_MOTIV.includes(type)) { const g = G[G.length - 1]; this.making = { k: 'puslespil', motiv: this.ids[0], n: g.n, m: g.m }; if ((WORDS as string[]).includes(this.ids[0])) this.treat = this.ids[0] as WordId; }
    await this.slutning(); this.ryd();
  }
  private navn(type: BType, g: Gitter): Line { return type === 'vendt' ? ((g.antal ?? 1) > 1 ? 'byt.vendt2' : 'byt.vendt') : (`byt.${type}` as Line); }

  // ---- Billedet: et motiv, hvor brikkerne kan kendes fra hinanden ----
  private tegner(type: BType, ids: string[], j: number): (g: G, t: number) => void {
    if (type === 'historie') { const H = this.hH; return (g, t) => { ids.forEach((id, r) => { g.save(); g.translate(0, r * H); historie(g, id as HistId, H, t, this.himmel, this.glad); g.restore(); }); }; }
    if (type === 'tosse') return (g, t) => tosse(g, ids[j] as FigId, t + j * 0.9, { k: this.kilder[j]?.k ?? 0.5, glad: this.glad });
    return (g, t) => tegnMotiv(g, ids[j], t);
  }
  private hH = 330; private ens: number[] | undefined;
  private fastFor(type: BType, g: Gitter, ids: string[]): boolean[] {
    try {
      if (type === 'tosse') return Array(g.n * g.m).fill(false);
      const f = Array.from({ length: type === 'historie' ? 1 : g.hold }, (_, j) => felter(this.tegner(type, ids, j), g.u, g.n, g.m)).flat(), ud = maalFast(type, f);
      // To billeder i én bunke (eller to historier): én brik fra hvert sidder fast, så man ved, hvilket der er hvilket
      if (type === 'bunke') for (let b = 0; b < 2; b++) { const a = b * g.n * g.m, l = Array.from({ length: g.n * g.m }, (_, i) => a + i); if (!l.some((i) => ud[i])) ud[pick(l)] = true; }
      if (type === 'historie' && g.m > 1) ud[0] = ud[g.n] = true; return ud;
    } catch { return Array(g.n * g.m * g.hold).fill(false); }
  }
  private async vaelg(type: BType, g: Gitter, lv: number): Promise<{ type: BType; ids: string[]; fast: boolean[] }> {
    if (type === 'historie') { this.hH = g.u.h / g.m; const ids: string[] = []; while (ids.length < g.m) { const h = nyt('pusle.byt.hist', HISTORIER, 4); if (!ids.includes(h)) ids.push(h); } return { type, ids, fast: this.fastFor(type, g, ids) }; }
    if (type === 'tosse') return { type, ids: this.vaelgFigurer(g.n), fast: Array(g.n * g.m).fill(false) };
    const N = g.n * g.m * g.hold, mine = (await this.after(egne().catch(() => [] as string[]))), top = lv < 4 ? 1 : lv < 7 ? 2 : 3, liste = MOTIVER.filter((m) => m.svaer <= top).map((m) => m.id), proevet: string[] = []; let bedst: { ids: string[]; fast: boolean[]; fri: number } | null = null;
    for (let k = 0; k < 7; k++) {
      const ids: string[] = []; for (let b = 0; b < g.hold; b++) { const egen = mine.length && Math.random() < 0.35, l = (egen ? mine : liste).filter((m) => !ids.includes(m)); ids.push(nyt(egen ? 'pusle.byt.egne' : 'pusle.byt.motiv', l.length ? l : liste)); }
      if (proevet.includes(ids.join()) && k < 6) continue; proevet.push(ids.join()); let ok = true; for (const id of ids) ok = (await this.after(klar(id).catch(() => false))) && ok; if (!ok) continue;
      if (type === 'skub') { const e = this.skubEns(g, ids[0]); if (!e) continue; this.ens = e; return { type, ids, fast: Array(N).fill(false) }; }
      const fast = this.fastFor(type, g, ids), fri = fast.filter((f) => !f).length; if (!bedst || fri > bedst.fri) bedst = { ids, fast, fri }; if (fri >= Math.max(3, N * (type === 'vendt' ? 0.4 : 0.6))) break;
    }
    // Er der ingen billeder, der egner sig til at skubbe, bliver det et byttespil i stedet
    if (type === 'skub') { const q = gitre('byt', 3)[0]; const id = pick(liste); await this.after(klar(id).catch(() => false)); const fast = this.fastFor('byt', q, [id]); return { type: 'byt', ids: [id], fast: fast.filter((f) => !f).length > 1 ? fast : fast.map(() => false) }; }
    if (!bedst) bedst = { ids: liste.slice(0, g.hold), fast: [], fri: 0 }; return { type, ids: bedst.ids, fast: bedst.fri < 2 ? Array(N).fill(false) : bedst.fast };
  }
  private skubEns(g: Gitter, id: string): number[] | null { try { return klasser(felter((q, t) => tegnMotiv(q, id, t), g.u, g.n, g.m)); } catch { return null; } }
  /** Figurer, hvis hoveder, kroppe og ben er til at kende fra hinanden. */
  private vaelgFigurer(n: number): string[] { let l: FigId[] = []; for (let k = 0; k < 12; k++) { l = []; while (l.length < n) { const f = nyt('pusle.byt.fig', TOSSER, 12); if (!l.includes(f)) l.push(f); } if (tydelige(l)) break; } return l; }

  // ---- Brættet ----
  private omraade() { const x0 = 206, x1 = this.w - 24, y0 = 80, y1 = this.h - (this.turn ? 196 : 30); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 - 34, h: y1 - y0 - 34 }; }
  private byg(g: Gitter) {
    const o = this.omraade(), { s } = this, mel = 52, k = Math.min((o.w - (g.hold - 1) * mel) / g.hold / g.u.w, o.h / g.u.h), W = g.u.w * k, H = g.u.h * k; this.slip(); this.cw = W / s.n; this.ch = H / s.m; this.samlet.k = 0; this.brikker = []; this.ingenFuge = this.turn;
    if (this.type === 'historie') this.hH = g.u.h / g.m;
    const tos = this.type === 'tosse', antal = tos ? s.n : g.hold; for (let j = 0; j < antal; j++) this.kilder.push(new Kilde(this.tegner(this.type, this.ids, j), tos ? { x: (TW - kortB(s.n)) / 2, y: 0, w: kortB(s.n), h: TH } : g.u, tos ? this.cw : W)); this.ur = 9; for (const q of this.kilder) q.nyt(this.mt);
    this.braet = Array.from({ length: g.hold }, (_, j) => ({ x: o.x + (j - (g.hold - 1) / 2) * (W + mel), y: o.y, w: W, h: H, u: g.u, motiv: this.ids[j], kilde: j, amp: 0, px: 0, hop: 0 }));
    for (const b of this.braet) this.own(this.add((q) => ramme(q, b.w, b.h, this.braet.length > 1 ? (b.kilde ? '#9b6bdf' : '#ff9a3d') : undefined, this.samlet.k > 0 && this.samlet.k < 1), { x: b.x, y: b.y, z: 10 }));
    for (const b of this.braet) { const n = this.own(this.add((q) => this.tegnSamlet(q, b), { x: b.x, y: b.y, z: 60, alpha: 0, hitW: b.w, hitH: b.h, tag: 'billede:' + b.kilde })); n.enabled = false; n.onDown = () => this.kilder.length && this.reager(b); n.update = () => { n.x = b.x; n.y = b.y; n.hitW = b.w; n.hitH = b.h; }; }
    const y2 = tos ? (s.m < 3 ? [0, 150, TH] : [0, BAAND[0], BAAND[0] + BAAND[1], TH]) : []; this.raekker = tos ? y2.map((y) => y * k - H / 2) : Array.from({ length: s.m + 1 }, (_, y) => y * this.ch - H / 2);
    this.maal = s.plads.map((_, p) => { const q = this.sted(p), h = this.hoejde(p); return { x: q.x, y: q.y, r: Math.min(190, Math.hypot(this.cw, h) * 0.5) }; });
    s.plads.forEach((id, p) => { if (this.type === 'skub' && id === s.plads.length - 1) { this.brikker[id] = this.nyBrik(id, p); this.brikker[id].n.alpha = 0; return; } this.brikker[id] = this.nyBrik(id, p); });
    if (['strimler', 'byt', 'drej', 'begge', 'skub'].includes(this.type) && !this.turn) {
      const aaben = (this.aaben = this.level < 4 || (this.type === 'skub' && this.level < 7)); this.gardin = { k: aaben ? 1 : 0, til: 0 }; const n = this.own(this.add((q) => kig(q, this.kilder[0]?.c ?? null, this.gardin.k, this.t), { x: 104, y: 224, z: 20, hitW: 176, hitH: 138, tag: 'kig' }));
      n.onDown = () => { sfx.slide(); this.gardin.til = this.t + (aaben ? 0 : 3.2); };
    }
    if (this.type === 'skub') skubbeTabel(s.n, s.m, s.ens);
  }
  private raekker: number[] = [];
  private raekke(p: number) { return Math.floor((p % NN(this.s)) / this.s.n); }
  private hoejde(p: number) { const r = this.raekke(p); return this.raekker[r + 1] - this.raekker[r]; }
  /** Midten af plads p. */
  private sted(p: number): Pt { const { s } = this, b = this.braet[Math.floor(p / NN(s))], r = this.raekke(p); return { x: b.x - b.w / 2 + ((p % s.n) + 0.5) * this.cw, y: b.y + (this.raekker[r] + this.raekker[r + 1]) / 2 }; }
  private own(n: Node) { this.mine.push(n); return n; }
  private nyBrik(id: number, p: number): Brik {
    const { s } = this, tos = this.type === 'tosse', q = this.sted(p), h = this.hoejde(p), N = NN(s), r = this.raekke(id), c = id % s.n, y0 = (this.raekker[r] - this.raekker[0]) / (this.raekker[s.m] - this.raekker[0]);
    const b: Brik = { id, v: { r: s.rot[id] }, fuge: [1, 1, 1, 1], kilde: tos ? c : this.type === 'historie' ? 0 : Math.floor(id / N), sx: tos ? 0 : c / s.n, sy: y0, n: null! };
    b.n = this.own(this.add((g) => this.tegnBrik(g, b), { x: q.x, y: q.y, z: 20 + id * 0.01, hitW: this.cw, hitH: h, tag: 'brik:' + id }));
    b.n.drag = { home: { x: q.x, y: q.y, scale: 1 }, targets: () => (this.busy || this.bytter ? this.maal.filter((_, t) => s.plads[t] !== b.id && !this.busy && flyt(s, s.plads.indexOf(b.id), t)) : []), accepts: () => true, onPick: () => this.tager(b), onAccept: (t) => this.byt(b, this.maal.indexOf(t)) };
    return b;
  }
  private get bytter() { return ['strimler', 'byt', 'begge', 'bunke', 'historie', 'tosse'].includes(this.type); }
  private tegnBrik(g: G, b: Brik) {
    const k = this.kilder[b.kilde]; if (!k || this.samlet.k >= 1) return; const c = k.c, { s } = this, h = b.n.hitH, tos = this.type === 'tosse';
    const lys = this.lyser.includes(b) && !this.busy, gul = this.valgt === b || (this.valgt && !this.busy && this.iGruppe(this.valgt, b)) ? 0.75 + Math.sin(this.t * 6) * 0.25 : lys ? 0.45 + Math.sin(this.t * 5) * 0.45 : this.maal[this.s.plads.indexOf(b.id)]?.near ? 0.8 : 0; // den, hun bytter med, lyser op
    if (lys) { const u = 1 + Math.sin(this.t * 5) * 0.02; g.scale(u, u); }
    brik(g, c, [b.sx * c.width, b.sy * c.height, tos ? c.width : c.width / s.n, (h / (this.raekker[s.m] - this.raekker[0])) * c.height], this.cw, h, b.fuge, { rot: b.v.r, gul });
    if (s.fast[b.id] && this.samlet.k < 0.5 && b.v.r === 0) soem(g, -this.cw / 2 + 22, -h / 2 + 22);
  }
  private iGruppe(a: Brik, b: Brik) { const { s } = this; return gruppe(s, s.plads.indexOf(a.id)).includes(s.plads.indexOf(b.id)); }
  private tegnSkygge(g: G) { const l = this.leder; if (!l || this.samlet.k > 0) return; const { s } = this, p = s.plads.indexOf(l.id); g.fillStyle = 'rgba(30,20,50,.28)'; for (const q of gruppe(s, p)) { const b = this.brikker[s.plads[q]], k = clamp((b.n.scale - 1) * 9); g.save(); g.translate(b.n.x + 6 * k, b.n.y + 20 * k); g.rotate(b.n.rot); g.beginPath(); g.roundRect((-this.cw / 2) * b.n.scale, (-b.n.hitH / 2) * b.n.scale, this.cw * b.n.scale, b.n.hitH * b.n.scale, [[0, 3], [0, 1], [2, 1], [2, 3]].map(([u, v]) => 14 * Math.min(b.fuge[u], b.fuge[v]))); g.fill(); g.restore(); } }

  // ---- Åbningen: først er billedet helt, så går det i stykker ----
  private async visHelt(foerste: boolean) {
    if (this.type === 'historie' || this.turn) { for (const [p, id] of this.s.plads.entries()) { const b = this.brikker[id]; b.n.scale = 0; void this.tween(b.n, { scale: 1 }, 0.4, ease.back, p * 0.07); } sfx.whoosh(); await this.wait(0.8); return; }
    const tos = this.type === 'tosse'; for (const b of this.brikker) { const q = this.sted(b.id); b.n.x = q.x; b.n.y = q.y; b.v.r = 0; b.n.alpha = 1; b.fuge = naboer(this.s, b.id).map(([side, v]) => (v < 0 || (tos && side % 2) ? 1 : 0)); } this.vises = true; for (const b of this.braet) b.amp = 0;
    sfx.magic(); if (foerste) void say('byt.velkommen'); await this.wait(this.type === 'vendt' ? 1 : 1.7); await quiet(this, 3);
  }
  private vises = false;
  private async spred() {
    const { s } = this; this.vises = false; sfx.chop(); for (const b of this.brikker) { b.n.poke(4); if (this.type !== 'historie' && !this.s.fast[b.id]) fx.emit({ x: b.n.x, y: b.n.y, vx: rand(120, -120), vy: rand(-60, -200), g: 500, life: 0.6, size: 9, color: '#fffaf0', kind: 'dot' }); } await this.wait(0.32);
    if (this.type === 'skub') { const hul = this.brikker[s.plads.length - 1]; await this.tween(hul.n, { scale: 1.1, y: hul.n.y + 30, alpha: 0 }, 0.35, ease.in); }
    sfx.whoosh(); let i = 0; const ven: Promise<void>[] = []; for (const b of this.brikker) { const q = this.sted(s.plads.indexOf(b.id)); b.n.drag!.home = { ...q, scale: 1 }; if (s.rot[b.id]) ven.push(this.tween(b.v, { r: s.rot[b.id] }, 0.5, ease.inOut, i * 0.03)); if (b.n.x !== q.x || b.n.y !== q.y) ven.push(this.tween(b.n, { x: q.x, y: q.y }, 0.55, ease.inOut, i++ * 0.03)); }
    await Promise.all(ven); sfx.snap(); this.maalte();
  }

  // ---- Fingre ----
  /** Brikken under fingeren, hvis der ikke ligger noget andet øverst. */
  private ramt(x: number, y: number): Brik | undefined { for (const pad of [0, 22]) { const n = this.rammer(x, y, pad); if (n) return this.brikker.find((b) => b.n === n); } }
  private rammer(x: number, y: number, pad = 0): Node | undefined { for (let i = this.nodes.length - 1; i >= 0; i--) { const n = this.nodes[i]; if (n.enabled && !n.dead && (n.onDown || n.onTap || n.drag) && n.hits(x, y, pad)) return n; } }
  /** Brikken, hun har fat i, og hvor på den. Den beholder grebet, så en høj strimmel ikke hopper op eller ned under fingeren. */
  private greb: { id: number; n: Node; x: number; y: number; ox: number; oy: number } | null = null;
  /** Det, hun nåede at gøre, mens brikkerne gled på plads. Det sker, så snart de ligger stille. */
  private koe: { id: number; x0: number; y0: number; x: number; y: number; oppe: boolean } | null = null; private glider = false;
  private saaNu() { const k = this.koe; this.koe = null; if (!k) return; this.taend(); this.down(k.id, k.x0, k.y0); if (dist(k.x, k.y, k.x0, k.y0) > 1) this.move(k.id, k.x, k.y); if (k.oppe) this.up(k.id, k.x, k.y); }
  move(id: number, x: number, y: number) { const k = this.koe, g = this.greb; if (k?.id === id && !k.oppe) Object.assign(k, { x, y }); if (g?.id === id) Object.assign(g, { x, y }); super.move(id, x, y); }
  step(dt: number) { for (const d of this.drags.values()) if (this.greb?.n === d.node && Math.max(d.node.hitW, d.node.hitH) > 170) d.t = 0; super.step(dt); }
  /** Målet er det felt, brikkens midte er over, og ikke bare det nærmeste: lægger hun den tilbage, sker der ingenting. */
  closest(n: Node, x: number, y: number, extra = 0): Target | undefined {
    const g = this.greb; if (g?.n !== n) return super.closest(n, x, y, extra); const X = g.x + g.ox, Y = g.y + g.oy;
    const p = this.maal.findIndex((_, i) => { const b = this.braet[Math.floor(i / NN(this.s))], m = this.sted(i), cx = clamp(X, b.x - b.w / 2 + 1, b.x + b.w / 2 - 1), cy = clamp(Y, b.y - b.h / 2 + 1, b.y + b.h / 2 - 1); return Math.abs(cx - X) < 70 && Math.abs(cy - Y) < 90 && Math.abs(cx - m.x) <= this.cw / 2 && Math.abs(cy - m.y) <= this.hoejde(i) / 2; });
    return p < 0 ? undefined : n.drag?.targets().find((t) => t === this.maal[p]);
  }
  down(id: number, x: number, y: number) {
    this.taend(); // to fingre kan lande i samme billede: en brik, der er på vej, må ikke gribes, for så kom den aldrig frem
    const b = this.ramt(x, y);
    if (!b && this.glider && !this.koe && !this.rammer(x, y) && this.brikker.some((q) => q.n.alpha > 0.9 && q.n.hits(x, y, 10))) { this.koe = { id, x0: x, y0: y, x, y, oppe: false }; this.idle = 0; this.finger = { x, y, t: this.t }; return; }
    if (!b) return super.down(id, x, y); if (this.drags.size) return;
    // Kun brikker, der kan flyttes, følger fingeren; resten svarer med det samme på trykket
    const p = this.s.plads.indexOf(b.id); if (!this.bytter || laast(this.s, p)) { this.idle = 0; this.finger = { x, y, t: this.t }; if (!this.busy) this.tryk(b); return; } super.down(id, x, y); if (this.drags.has(id)) this.greb = { id, n: b.n, x, y, ox: b.n.x - x, oy: b.n.y - y };
  }
  up(id: number, x: number, y: number, cancelled = false) {
    const d = this.drags.get(id), b = d && this.brikker.find((q) => q?.n === d.node), k = this.koe; if (k?.id === id && !k.oppe) { if (cancelled) this.koe = null; else Object.assign(k, { x, y, oppe: true }); } if (this.greb?.id === id && !cancelled) Object.assign(this.greb, { x, y });
    if (d && b && !d.far) { // et tryk: drej, skub eller vælg
      this.drags.delete(id); this.greb = null; d.node.z -= 1000; void this.sendHome(d.node, 0.15); this.idle = 0; if (!cancelled && !this.busy) this.tryk(b); return;
    }
    super.up(id, x, y, cancelled); if (this.greb?.id === id) this.greb = null; if (b && this.leder === b && d!.far) void this.sendHome(b.n, 0.4);
  }
  private tryk(b: Brik) {
    const { s } = this, p = s.plads.indexOf(b.id); this.lyser = [];
    if (this.type === 'skub') return this.skub(p);
    if (this.type === 'vendt') { if (!s.rot[b.id]) { b.n.poke(7); void this.tween(b.v, { r: b.v.r + 4 }, 0.6, ease.inOut).then(() => (b.v.r = 0)); this.wrong('byt.rolig'); return; } this.drejer(b, 2); return; }
    if (this.type === 'drej' || (this.type === 'begge' && !this.valgt && s.rot[b.id])) { if (s.fast[b.id] || (this.type === 'drej' && laast(s, p) && !s.rot[b.id])) return this.sidder(b); if (this.ret?.b === b && this.t - this.ret.t < 0.45) { b.n.poke(5); return; } this.drejer(b, 1); return; }
    const v = this.valgt; if (v === b) { this.valgt = null; sfx.tick(); return; } if (v && flyt(s, s.plads.indexOf(v.id), p)) { this.valgt = null; this.byt(v, p); return; }
    if (laast(s, p)) return this.sidder(b); this.valgt = b; sfx.pop(); for (const q of gruppe(s, p)) this.brikker[s.plads[q]].n.poke(4);
  }
  /** Hun tager en brik: alt, der er smeltet sammen med den, følger med. Var en anden klump på vej hjem, skynder den sig. */
  private tager(b: Brik) { this.leder = b; for (const q of this.brikker) if (q !== b && !this.iGruppe(b, q)) { const h = q.n.drag!.home; if (dist(q.n.x, q.n.y, h.x, h.y) > 0.5 || Math.abs(q.n.scale - 1) > 0.01) void this.sendHome(q.n, 0.2); q.n.z = 20 + q.id * 0.01; } }
  private sidder(b: Brik) { sfx.tick(); b.n.poke(5); fx.sparkle(b.n.x - this.cw / 2 + 22, b.n.y - b.n.hitH / 2 + 22, '#ffcb3a', 5, 120); }
  /** Den, der lige er kommet til at vende rigtigt: hamrer hun videre et øjeblik, drejer den ikke forbi. */
  private ret: { b: Brik; t: number } | null = null;
  /** Drejer et kvart (eller et halvt) hak med uret. */
  private drejer(b: Brik, k: number) {
    const { s } = this; s.rot[b.id] = (s.rot[b.id] + k) % 4; const til = Math.round(b.v.r) + k; sfx.pick(); bell(392 + til * 60, 0.2, 0.02, 0.4); b.n.poke(5); this.busy = this.glider = true; b.fuge = [1, 1, 1, 1];
    void this.tween(b.v, { r: til }, k > 1 ? 0.42 : 0.24, ease.back).then(() => { b.v.r = s.rot[b.id]; if (!b.v.r) { this.koe = null; this.ret = { b, t: this.t }; } this.efter(); });
  }
  private byt(b: Brik, til: number) {
    const { s } = this, ny = til >= 0 && !this.busy ? flyt(s, s.plads.indexOf(b.id), til) : null; b.n.enabled = true; if (!ny) { void this.sendHome(b.n); return; }
    this.busy = this.glider = true; this.valgt = null; this.lyser = []; const med = gruppe(s, s.plads.indexOf(b.id)).map((p) => s.plads[p]), foer = [...s.plads]; s.plads = ny; sfx.whoosh(); void this.flytHjem(foer, med).then(() => this.efter());
  }
  /** Alle brikker, der har fået ny plads, glider derhen. med: dem, hun selv flytter. */
  private async flytHjem(foer: number[], med: number[]) {
    const { s } = this, ven: Promise<void>[] = []; this.leder = null;
    s.plads.forEach((id, p) => { const b = this.brikker[id], q = this.sted(p), m = med.includes(id); b.n.drag!.home = { ...q, scale: 1 }; if (foer[p] === id && !m) return; if (!m) { b.n.z = 500 + id * 0.01; b.fuge = [1, 1, 1, 1]; } ven.push(this.tween(b.n, { x: q.x, y: q.y, rot: 0, scale: 1 }, m ? 0.2 : 0.36, m ? ease.out : ease.inOut)); });
    await Promise.all(ven); for (const b of this.brikker) b.n.z = 20 + b.id * 0.01;
  }
  /** Brikken glider, og ligger der flere mellem den og hullet, skubber den dem foran sig. */
  private skub(p: number) {
    const { s } = this, H = s.plads.length - 1, h = s.plads.indexOf(H), x = p % s.n, y = Math.floor(p / s.n), hx = h % s.n, hy = Math.floor(h / s.n), b = this.brikker[s.plads[p]];
    if (x !== hx && y !== hy) { sfx.tick(); b.n.poke(7); for (const q of vedHul(s.n, s.m, h)) this.brikker[s.plads[q]].n.poke(3); return; }
    const d = x === hx ? Math.sign(y - hy) * s.n : Math.sign(x - hx), foer = [...s.plads]; let q = h; while (q !== p) { s.plads[q] = s.plads[q + d]; q += d; this.skridt++; } this.skridt--; s.plads[p] = H; this.busy = this.glider = true; sfx.slide(d < 0); void this.flytHjem(foer, s.plads.filter((_, i) => foer[i] !== s.plads[i])).then(() => this.efter());
  }
  /** Hvad sker der, når brikkerne ligger stille igen? */
  private efter() {
    const { s } = this, foer = this.brikker.map((b) => b.fuge.map((f, i) => this.mf.get(b)?.[i] ?? f)); this.skridt++; this.idle = 0; this.glider = false; this.maalte(); let nye = 0;
    this.brikker.forEach((b, i) => this.mf.get(b)!.forEach((f, side) => { if (!f && foer[i]?.[side] && (side === 1 || side === 2)) { nye++; const x = b.n.x + (side === 1 ? this.cw / 2 : 0), y = b.n.y + (side === 2 ? b.n.hitH / 2 : 0); for (let j = -2; j <= 2; j++) fx.emit({ x: x + (side === 2 ? j * this.cw * 0.18 : 0), y: y + (side === 1 ? j * b.n.hitH * 0.18 : 0), vx: rand(70, -70), vy: rand(20, -120), g: 200, life: rand(0.8, 0.4), size: rand(14, 8), color: '#fff3b8', kind: 'star' }); } }));
    const r = rest(s); if (nye) { sfx.snap(); bell([523, 587, 659, 784, 880, 1046][Math.min(5, Math.max(0, this.faerrest - r - 1))], 0.34, 0.04, 0.8); if (this.bytter && !this.smeltet && r && !speaking) { this.smeltet = true; void say('byt.smelt'); } } else sfx.plop();
    if (r === 0) { this.koe = null; this.busy = true; void this.wait(0.25).then(() => this.klar?.()); return; }
    if (r < this.bedst) { this.bedst = r; this.uden = 0; } else if (++this.uden >= (this.type === 'skub' ? 9 : 5)) { this.uden = 0; this.lyser = this.parret(); void say(this.hints++ > 0 || !['strimler', 'byt', 'bunke', 'begge'].includes(this.type) ? 'byt.lyser' : 'byt.kant'); }
    this.busy = false; this.saaNu();
  }
  /** De brikker, der hjælper lige nu. */
  private parret(): Brik[] { const p = this.naesteTraek(); return p ? [...new Set(p)].map((q) => this.brikker[this.s.plads[q]]).filter((b) => b.n.alpha > 0) : []; }
  private mf = new Map<Brik, number[]>();
  private maalte() { const { s } = this; s.plads.forEach((id, p) => this.mf.set(this.brikker[id], naboer(s, p).map(([side, q]) => (!this.ingenFuge && passerSammen(s, p, side, q) ? 0 : 1)))); }

  /** Hvilke brikker tager imod en finger lige nu? */
  private taend() { const traek = this.drags.size > 0; for (const b of this.brikker) b.n.enabled = b.n.alpha > 0.9 && !this.busy && this.samlet.k === 0 && !(this.type === 'skub' && b.id === this.s.plads.length - 1) && (!traek || [...this.drags.values()].some((d) => d.node === b.n)); }
  /** Før hun er kommet i gang (og når hun går i stå), smutter brikkerne ved hullet et lille stykke hen mod det: dem kan man skubbe. */
  private lokke = 0;
  private lok(dt: number) {
    if (this.busy || (this.skridt && this.idle < 5)) { this.lokke = 1.3; return; } if ((this.lokke -= dt) > 0) return; this.lokke = 2.4;
    const { s } = this, h = s.plads.indexOf(s.plads.length - 1), H = this.sted(h); vedHul(s.n, s.m, h).forEach((p, i) => { const n = this.brikker[s.plads[p]].n, q = this.sted(p), d = dist(q.x, q.y, H.x, H.y), x = q.x + ((H.x - q.x) / d) * 20, y = q.y + ((H.y - q.y) / d) * 20; void this.tween(n, { x, y }, 0.18, ease.out, i * 0.16).then(() => { const o = n.drag!.home; if (!n.dead) void this.tween(n, { x: o.x, y: o.y }, 0.4, ease.bounce); }); });
  }
  update(dt: number) {
    const p = this.fart > 0 ? 1 + this.fart * 2.4 : 1; this.fart = Math.max(0, this.fart - dt * 0.9); this.mt += dt * p; this.ur += dt;
    // De levende billeder fornyes på skift, i alt ca. 25 gange i sekundet hver
    if (this.kilder.length && this.ur > 0.04 / this.kilder.length) { this.ur = 0; this.naeste = (this.naeste + 1) % this.kilder.length; const k = this.kilder[this.naeste]; k.nyt(this.mt); }
    this.gardin.k += ((this.aaben || this.t < this.gardin.til || this.sluttet ? 1 : 0) - this.gardin.k) * (1 - Math.exp(-7 * dt)); for (const b of this.braet) { b.amp *= Math.exp(-2.2 * dt); b.hop = Math.max(0, b.hop - dt * 1.6); }
    if (!this.brikker.length) return; const e = 1 - Math.exp(-13 * dt), l = this.leder;
    this.taend(); if (this.type === 'skub') this.lok(dt); for (const b of this.brikker) { if (!this.vises && !this.busy) { const m = this.mf.get(b); if (m) b.fuge = b.fuge.map((f, i) => f + (m[i] - f) * e); } }
    if (this.busy && !this.vises && !l && this.samlet.k === 0 && this.sluttet) for (const b of this.brikker) { const m = this.mf.get(b); if (m) b.fuge = b.fuge.map((f, i) => f + (m[i] - f) * e); }
    // Det, der er smeltet sammen med brikken i hånden, følger med
    if (l) {
      const { s } = this, hj = l.n.drag!.home, p0 = s.plads.indexOf(l.id), holdt = [...this.drags.values()].some((d) => d.node === l.n), G = gruppe(s, p0), co = Math.cos(l.n.rot), si = Math.sin(l.n.rot), k = l.n.scale;
      for (const q of G) { if (q === p0) continue; const b = this.brikker[s.plads[q]], a = b.n.drag!.home, dx = (a.x - hj.x) * k, dy = (a.y - hj.y) * k; Object.assign(b.n, { x: l.n.x + dx * co - dy * si, y: l.n.y + dx * si + dy * co, rot: l.n.rot, scale: k, z: 1000 + b.id * 0.01 }); }
      if (!holdt && dist(l.n.x, l.n.y, hj.x, hj.y) < 1 && Math.abs(k - 1) < 0.01) { for (const q of G) { const b = this.brikker[s.plads[q]], a = b.n.drag!.home; Object.assign(b.n, { x: a.x, y: a.y, rot: 0, scale: 1, z: 20 + b.id * 0.01 }); } this.leder = null; }
    }
  }

  // ---- Slutningen ----
  private async slutning() {
    this.sluttet = true; this.maalte(); sfx.snap(); sfx.yes(); this.dryp.react('cheer', 2.5); const midt = this.braet[0]; this.glad = true; await this.wait(0.45);
    if (this.type === 'tosse') return this.dansefest(); if (this.type === 'historie') return this.film();
    const nodes = this.mine.filter((n) => n.tag.startsWith('billede:')); sfx.grow(); for (const b of this.braet) this.kant(b);
    // Ét beskåret billede får resten af sit motiv med: rammen vokser
    if (this.braet.length === 1 && midt.u.w * midt.u.h < MW * MH) {
      const k = new Kilde(this.tegner('byt', this.ids, 0), HELE, this.omraade().w); k.nyt(this.mt); const gl = this.kilder[0], o = this.omraade(), K = Math.min(o.w / MW, o.h / MH), fra = { ...midt }, u = { ...midt.u }; this.kilder = [k]; gl.slip(); nodes[0].alpha = 1; this.samlet.k = 0.001; for (const b of this.brikker) b.n.alpha = 0;
      const q = { k: 0 }, tr = this.add(() => {}, { z: -1 }); tr.update = () => { midt.w = lerp(fra.w, MW * K, q.k); midt.h = lerp(fra.h, MH * K, q.k); midt.u = { x: lerp(u.x, 0, q.k), y: lerp(u.y, 0, q.k), w: lerp(u.w, MW, q.k), h: lerp(u.h, MH, q.k) }; this.samlet.k = clamp(q.k, 0.001, 0.999); }; await this.tween(q, { k: 1 }, 0.7, ease.inOut); tr.update(0); tr.dead = true; this.samlet.k = 1;
    } else { for (const n of nodes) n.alpha = 1; this.samlet.k = 1; for (const b of this.brikker) b.n.alpha = 0; }
    for (const b of this.braet) { b.amp = 9; b.px = 0; b.hop = 1; } this.fart = 1; for (const n of nodes) n.enabled = true; fx.sparkle(midt.x, midt.y, '#ffd75e', 26, 620);
    if (!this.fortalt && this.braet.length < 2) { this.fortalt = true; void say('byt.faerdig'); } else void this.cheer(); await this.nyd(this.done === this.rounds - 1 ? 4.6 : 3.4); for (const n of nodes) n.enabled = false;
  }
  private fortalt = false;
  /** Bliver der trykket, varer festen lidt længere. */
  private async nyd(s: number) { const t0 = this.t; this.sidst = -9; while (this.t - t0 < s || (this.t - this.sidst < 1.6 && this.t - t0 < 11)) await this.wait(0.1); }
  private sidst = -9;
  /** Lyset løber rammen rundt. */
  private kant(b: Braet) { for (let i = 0; i < 26; i++) { const a = i / 26, L = 2 * (b.w + b.h), d = a * L, [x, y] = d < b.w ? [d, 0] : d < b.w + b.h ? [b.w, d - b.w] : d < 2 * b.w + b.h ? [b.w - (d - b.w - b.h), b.h] : [0, L - d]; void this.wait(a * 0.5).then(() => fx.emit({ x: b.x - b.w / 2 + x, y: b.y - b.h / 2 + y, vx: rand(60, -60), vy: rand(0, -90), g: 120, life: 0.8, size: rand(20, 12), color: i % 2 ? '#ffd75e' : '#fff6d8', kind: 'star' })); } }
  /** Hun trykker på det færdige billede: det gynger som gelé, og figuren bliver ellevild. */
  private reager(b: Braet) {
    const p = this.finger ?? { x: b.x, y: b.y }; b.px = p.x - b.x; b.amp = 15; b.hop = 1; this.fart = 1; this.sidst = this.t; this.dryp.react('cheer', 1); fx.hearts(p.x, p.y, 4); fx.sparkle(p.x, p.y, pick(['#ffd75e', '#ff8fba', '#8fd0ff']), 8, 220);
    const f = FIGS[b.motiv as FigId]; if (f) f.tap(); else if (b.motiv.startsWith('pony:')) sfx.neigh(); else pick([sfx.giggle, sfx.boing, sfx.magic])();
  }
  private tegnSamlet(g: G, b: Braet) {
    const k = this.kilder[b.kilde]; if (!k || this.samlet.k <= 0) return; g.save(); g.clip(box(-b.w / 2, -b.h / 2, b.w, b.h, 15)); const sk = b.w / b.u.w, kx = k.u.x + k.u.w / 2 - (b.u.x + b.u.w / 2), ky = k.u.y + k.u.h / 2 - (b.u.y + b.u.h / 2), h = Math.sin((1 - b.hop) * Math.PI * 3) * b.hop * 0.03; g.translate(kx * sk, ky * sk); g.translate(0, (k.u.h * sk) / 2); g.scale(1.0 + Math.abs(h), 1 + Math.abs(h) * 1.6); g.translate(0, (-k.u.h * sk) / 2); gele(g, k.c, k.u.w * sk, k.u.h * sk, b.amp, this.t, b.px); g.restore();
  }
  /** Tossedyrene er blevet sig selv igen og danser. */
  private async dansefest() {
    void this.cheer(); const { s } = this; this.fart = 0.6; for (let x = 0; x < s.n; x++) { const f = s.plads[x] % s.n, l = s.plads.filter((_, p) => p % s.n === x).map((id) => this.brikker[id]), y0 = l.map((b) => b.n.y), v = { k: 1 }; l.forEach((b, i) => { b.n.onDown = undefined; b.n.update = () => { const d = Math.abs(Math.sin(this.t * 5 + x * 1.2)) * 10 * v.k + this.hopper[x] * 34; b.n.y = y0[i] - d; }; });
      const n = this.own(this.add(() => {}, { x: l[0].n.x, y: this.braet[0].y, z: 70, hitW: this.cw, hitH: this.braet[0].h, tag: 'figur:' + x })); n.onDown = () => { this.sidst = this.t; FIGS[this.ids[f] as FigId].tap(); fx.hearts(n.x, n.y - 60, 4); const o = { k: 0 }, tr = this.own(this.add(() => {}, { z: -1 })); tr.update = () => { this.hopper[x] = Math.sin(o.k * Math.PI); }; void this.tween(o, { k: 1 }, 0.5, ease.lin).then(() => { this.hopper[x] = 0; tr.dead = true; }); }; fx.sparkle(n.x, n.y, '#ffd75e', 10, 300); }
    sfx.grow(); await this.nyd(3.6);
  }
  private hopper = [0, 0, 0, 0];
  /** Historien bliver fortalt: strimlerne hopper frem, én efter én. */
  private async film() {
    const { s } = this; this.fart = 0; for (let r = 0; r < s.m; r++) for (let i = 0; i < 4; i++) { const b = this.brikker[r * 4 + i], f = this.mf.get(b)!; this.mf.set(b, [1, 1, 1, 1]); b.n.z = 40; bell([523, 659, 784, 1046][i], 0.4, 0, 1); fx.sparkle(b.n.x, b.n.y, '#ffd75e', 7, 220); await this.tween(b.n, { scale: 1.1 }, 0.22, ease.back); await this.wait(0.38); void this.tween(b.n, { scale: 1 }, 0.3, ease.out).then(() => { b.n.z = 20; this.mf.set(b, f); }); }
    await this.wait(0.3); const b = this.braet[0], n = this.mine.find((q) => q.tag === 'billede:0')!; this.samlet.k = 1; n.alpha = 1; for (const q of this.brikker) q.n.alpha = 0; n.enabled = true; b.amp = 8; b.hop = 1; this.kant(b); sfx.grow(); void this.cheer(); await this.nyd(2.8); n.enabled = false;
  }
  private ryd(beholdKilde = false) { for (const n of this.mine) { n.enabled = false; if (beholdKilde) n.dead = true; else void this.tween(n, { alpha: 0 }, 0.25).then(() => (n.dead = true)); } this.mine = []; this.leder = this.valgt = null; this.mf.clear(); }

  // ---- Dryps tur: han bytter to brikker. Er billedet så helt? ----
  private forTur() { const { s } = this, fri = s.plads.map((_, p) => p).filter((p) => !s.fast[p]); s.plads = s.plads.map((_, p) => p); const [a, b] = sample(fri.length > 1 ? fri : s.plads, 2); s.plads[a] = b; s.plads[b] = a; }
  private async dryps() {
    const { s } = this; this.maalte(); await quiet(this, 4); const A = s.plads.map((id, p) => (id !== p ? p : -1)).filter((p) => p >= 0), andre = s.plads.map((_, p) => p).filter((p) => !A.includes(p) && !s.fast[p]), ok = Math.random() < 0.5 || !andre.length, [a, b] = ok ? A : [A[0], pick(andre)];
    this.dryp.react('point', 2); this.valgt = this.brikker[s.plads[a]]; sfx.pick(); await this.wait(0.6); const foer = [...s.plads], med = [s.plads[a]]; [s.plads[a], s.plads[b]] = [s.plads[b], s.plads[a]]; this.valgt = null; sfx.whoosh(); await this.flytHjem(foer, med); sfx.plop();
    const d = (this.tur = new DrypTur(this, loest(s))), h = this.hint; this.hint = nod(d); await d.judge(this.omraade().x, this.h - 96); this.tur = null; this.hint = h; this.ingenFuge = false; this.maalte(); this.bedst = rest(s); this.busy = false; if (!loest(s)) void this.ask('byt.byt'); else this.busy = true;
  }

  // ---- Frit: hun laver selv et tossedyr ----
  private async fritValg() {
    this.hints = 2; // det er leg: runden tæller hverken for eller imod
    const o = this.omraade(), H = Math.min(o.h, 620), k = H / TH, W = TW * k, l = sample(TOSSER, 9), F = [l.slice(0, 6), shuffle(l.slice(2, 8)), shuffle(l.slice(3, 9))]; this.slip(); const cx = o.x - 40, top = o.y - H / 2, fr: Frit = (this.frit = { f: F, i: [0, 1, 2].map((r) => Math.floor(rand(F[r].length))), dx: [0, 0, 0], n: [], ok: null, byttet: 0 }); if (new Set(fr.i.map((v, r) => F[r][v])).size < 2) fr.i[0] = (fr.i[0] + 1) % 6;
    let dans = false;
    this.kilder = [0, 1, 2].map((r) => new Kilde((g, m) => { tosse(g, fr.f[r][fr.i[r]], m, { k: this.kilder[r].k, glad: false, walk: dans ? 1 : 0, kun: r, bag: false, udenHale: fr.f[0][fr.i[0]] !== fr.f[1][fr.i[1]] }); }, { x: 0, y: 0, w: TW, h: TH }, W)); this.own(this.add((g) => scene(g, W, H), { x: cx, y: o.y, z: 10 }));
    const Y = [0, BAAND[0], BAAND[0] + BAAND[1], TH]; [0, 1, 2].forEach((r) => {
      const y0 = Y[r] * k, h = (Y[r + 1] - Y[r]) * k, n = this.own(this.add((g) => {
        const c = this.kilder[r]?.c; if (!c?.width) return; const sv = dans ? [Math.sin(this.t * 6) * 16, Math.sin(this.t * 6 - 0.9) * 9, 0][r] : 0, hop = dans ? -Math.abs(Math.sin(this.t * 6)) * 20 : 0, kl = dans ? 0 : 1; g.save(); if (kl) g.clip(box(-W / 2 + 6, -h / 2, W - 12, h, 8)); g.translate(fr.dx[r] * W + sv, hop); if (dans && r === 0) { g.translate(0, h / 2); g.rotate(Math.sin(this.t * 6) * 0.1); g.translate(0, -h / 2); } g.drawImage(c, 0, (Y[r] / TH) * c.height, c.width, ((Y[r + 1] - Y[r]) / TH) * c.height, -W / 2, -h / 2 - 0.5, W, h + 1); g.restore();
        if (!dans) for (const d of [-1, 1]) { g.save(); g.translate(d * (W / 2 - 26), 0); g.globalAlpha *= 0.9; const u = 1 + Math.sin(this.t * 3 + r) * 0.06; g.scale(d * u, u); fill(g, pil, '#fffaf0'); fill(g, pil2, ['#ff8fba', '#35b5c9', '#ff9a3d'][r]); g.restore(); }
      }, { x: cx, y: top + y0 + h / 2, z: 22 - r, hitW: W, hitH: h, tag: 'baand:' + r }));
      n.onDown = () => { const ret = (this.finger?.x ?? cx) < cx - W * 0.1 ? -1 : 1; if (fr.dx[r] || this.busy) return; fr.byttet++; sfx.pick(); const D = { v: 0 }, tr = this.own(this.add(() => {}, { z: -1 })); tr.update = () => { fr.dx[r] = D.v; }; void this.tween(D, { v: ret }, 0.14, ease.in).then(() => { fr.i[r] = (fr.i[r] + ret + fr.f[r].length) % fr.f[r].length; this.kilder[r]?.nyt(this.mt); D.v = -ret; return this.tween(D, { v: 0 }, 0.24, ease.back); }).then(() => { fr.dx[r] = 0; tr.dead = true; n.poke(3); bell([784, 659, 523][r], 0.25); if (fr.byttet > 1) klarKnap(); }); };
      fr.n.push(n);
    });
    const klarKnap = () => { if (fr.ok || !this.frit) return; const ok = (fr.ok = this.own(this.button('check', PAL.green, Math.min(this.w - 74, cx + W / 2 + 92), o.y + H / 2 - 74, () => { if (!this.busy) this.klar?.(); }, 1.15))); ok.scale = 0; void this.tween(ok, { scale: 1.15 }, 0.4, ease.back); };
    void this.ask('byt.frit'); const faerdig = new Promise<void>((r) => (this.klar = r)); this.busy = false; await faerdig; this.klar = null; this.busy = true; this.hint = null; if (fr.ok) { fr.ok.enabled = false; void this.tween(fr.ok, { scale: 0 }, 0.3, ease.in); } for (const n of fr.n) n.enabled = false;
    dans = true; sfx.fanfare(); this.dryp.react('cheer', 3); void say('byt.danser'); fx.sparkle(cx, o.y, '#ffd75e', 24, 560); const n = this.own(this.add(() => {}, { x: cx, y: o.y, z: 70, hitW: W, hitH: H, tag: 'figur' })); n.onDown = () => { this.sidst = this.t; this.fart = 1; FIGS[fr.f[0][fr.i[0]]].tap(); fx.hearts(n.x, n.y - 160, 5); }; void this.toner(); await this.nyd(4.6); this.frit = null; this.ryd();
  }
  private async toner() { for (const [f, d] of [[523, 0.22], [659, 0.22], [784, 0.22], [659, 0.22], [880, 0.3], [784, 0.45], [698, 0.22], [880, 0.22], [784, 0.22], [587, 0.22], [523, 0.5]]) { bell(f, 0.3, 0, 0.5); await this.wait(d); } }

  // ---- Robotten og hjælpen ----
  /** Næste gode træk som pladser: [fra, til], eller [plads] for et tryk. */
  private naesteTraek(): number[] | null {
    const { s } = this; if (s.type === 'skub') { const p = bedsteSkub(s); return p < 0 ? null : [p]; } const d = s.plads.findIndex((id) => s.rot[id]); if (d >= 0) return [d];
    let bedst: number[] | null = null, n = 0; s.plads.forEach((_, p) => { const h = hjem(s, p); if (h === p) return; const g = gruppe(s, p).length; if (g > n && flyt(s, p, h)) { n = g; bedst = [p, h]; } }); return bedst;
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const fr = this.frit;
    if (fr) { if (this.busy || fr.dx.some(Boolean)) return null; if (fr.byttet > 2 && fr.ok && fr.ok.scale > 1) return { tap: { x: fr.ok.x, y: fr.ok.y } }; const n = fr.n[fr.byttet % 3]; return { tap: { x: n.x + 60, y: n.y } }; }
    if (this.busy || this.leder || !this.klar || !this.brikker.length) return null; const t = this.naesteTraek(), { s } = this; if (!t) return null; const P = (p: number) => { const b = this.brikker[s.plads[p]].n; return { x: b.x, y: b.y }; };
    if (t.length < 2) { const r = s.type === 'vendt' ? s.plads.findIndex((id) => !s.rot[id]) : -1; return { tap: P(t[0]), ...(r >= 0 && { wrong: { tap: P(r) } }) }; }
    const r0 = rest(s); let w: [number, number] | null = null; for (const p of shuffle(s.plads.map((_, i) => i))) { for (const q of shuffle(s.plads.map((_, i) => i))) { const ny = flyt(s, p, q); if (ny && rest({ ...s, plads: ny }) >= r0) { w = [p, q]; break; } } if (w) break; }
    return { drag: [P(t[0]), this.maalPunkt(t[1])], ...(w && { wrong: { drag: [P(w[0]), this.maalPunkt(w[1])] as [Pt, Pt] } }) };
  }
  private maalPunkt(p: number): Pt { return this.sted(p); }
}
/** Et podie med gardin til hendes eget tossedyr. */
const scene = (g: G, W: number, H: number) => { g.save(); ramme(g, W + 6, H - 6, '#9b6bdf'); const p = box(-W / 2, -H / 2, W, H, 16); g.clip(p); const s = g.createLinearGradient(0, -H / 2, 0, H / 2); s.addColorStop(0, '#dff2fb'); s.addColorStop(1, '#fdf0da'); g.fillStyle = s; g.fill(p); clay(g, box(-W / 2 - 20, H / 2 - 76, W + 40, 120, 0), '#f0cf9f', H / 2 - 76, H / 2 + 44, 5); g.restore(); };
const pil = new Path2D('M-20 -26 Q-22 -34 -12 -32 L22 -6 Q28 0 22 6 L-12 32 Q-22 34 -20 26 Z'), pil2 = new Path2D('M-13 -19 L14 0 L-13 19 Z');
const ligner = new Map<string, boolean>();
let kort: Map<FigId, Uint8ClampedArray[]> | null = null;
/** Kan alle hoveder, alle kroppe og alle ben i rækken kendes fra hinanden? */
export function tydelige(l: FigId[]): boolean { return l.every((a, i) => l.slice(i + 1).every((b) => { const n = [a, b].sort().join(); let v = ligner.get(n); if (v === undefined) ligner.set(n, (v = forskelFig(a, b) >= ENS * 0.9)); return v; })); }
export function forskelFig(a: FigId, b: FigId): number { kort ??= new Map(); const F = (f: FigId) => { let v = kort!.get(f); if (!v) kort!.set(f, (v = felter((g, t) => tosse(g, f, t, { k: 0.5 }), { x: 0, y: 0, w: TW, h: TH }, 1, 9))); return v; }, A = F(a), B = F(b), m = (x: number, y: number) => { let s = 0; for (let i = x; i < y; i++) s += forskel(A[i], B[i]); return s / (y - x); }; return Math.min(m(0, 5), m(5, 7), m(7, 9)); }

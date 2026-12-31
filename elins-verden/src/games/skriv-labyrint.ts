import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, dropSprites, eyes, blinkAt, cheeks, fill, gloss, line, live, oval, path, shadow, sprite, mouth } from '../art/kit';
import { bloom, crown, fern, glow, lin, toadstool, tufts } from '../art/envs';
import { sprite2 } from '../art/places';
import { icon } from '../art/icons';
import { FIGURER, tegnFigur } from '../art/skriv';
import { say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, alpha, dist, ease, lerp, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { spell, word, type WordId } from '../words';
import { quiet } from './rim';

export type Slags = 'spor' | 'blomst' | 'have' | 'hvem' | 'noegle' | 'moerke';
export const TYPER: Typer<Slags> = { spor: [1, 5], blomst: [1, 6], have: [2, 8], hvem: [3, 8], noegle: [5, 8], moerke: [6, 8] };

// ---- Labyrinten (ren regning, prøvet af i tests) ----
/** Et gitter, hvor hver celle kan nås ad præcis én vej: gange er et træ. */
export interface Have { c: number; r: number; gang: number[][]; start: number; maal: number; /** Celler, der skal besøges først. */ ting: number[]; laase: { noegle: number; a: number; b: number }[] }
const MAAL: Record<Exclude<Slags, 'spor' | 'hvem'>, [number, number][]> = {
  blomst: [[3, 2], [4, 3], [5, 3], [5, 4], [6, 4], [7, 4], [7, 5], [7, 5]], have: [[4, 3], [4, 3], [5, 3], [6, 4], [7, 4], [7, 5], [8, 5], [8, 5]],
  noegle: [[5, 3], [5, 3], [5, 3], [5, 3], [5, 4], [6, 4], [7, 4], [7, 5]], moerke: [[4, 3], [4, 3], [4, 3], [4, 3], [4, 3], [4, 3], [5, 3], [5, 4]],
};
/** Vejen fra a til b i træet. */
export function vej(gang: number[][], a: number, b: number): number[] { const fra = new Map<number, number>([[a, a]]), k = [a]; for (const x of k) { if (x === b) break; for (const y of gang[x]) if (!fra.has(y)) { fra.set(y, x); k.push(y); } } const r = [b]; if (!fra.has(b)) return []; while (r[0] !== a) r.unshift(fra.get(r[0])!); return r; }
export function lavHave(slags: Exclude<Slags, 'spor' | 'hvem'>, lv: number): Have {
  const [c, r] = MAAL[slags][lv - 1], N = c * r, nab = (i: number) => { const x = i % c, y = Math.floor(i / c), n: number[] = []; if (x) n.push(i - 1); if (x < c - 1) n.push(i + 1); if (y) n.push(i - c); if (y < r - 1) n.push(i + c); return n; };
  let bedst: Have | null = null, bv = -1;
  for (let f = 0; f < 14; f++) {
    // Lange snørklede gange på de høje niveauer, korte sideveje på de lave
    const gang: number[][] = Array.from({ length: N }, () => []), set = new Set([0]), liste = [0], dyb = lv > 3 ? 0.86 : 0.45; { const s = Math.floor(Math.random() * N); set.clear(); set.add(s); liste[0] = s; }
    while (liste.length) { const j = Math.random() < dyb ? liste.length - 1 : Math.floor(Math.random() * liste.length), i = liste[j], v = nab(i).filter((q) => !set.has(q)); if (!v.length) { liste.splice(j, 1); continue; } const q = pick(v); gang[i].push(q); gang[q].push(i); set.add(q); liste.push(q); }
    const blinde = gang.flatMap((g, i) => (g.length === 1 ? [i] : [])), start = c * Math.floor(Math.random() * r), hoejre = [...blinde, ...Array.from({ length: r }, (_, y) => y * c + c - 1)].filter((i) => i % c >= c - 2 && i !== start); if (!hoejre.length) continue;
    const maal = hoejre.sort((a, b) => vej(gang, start, b).length - vej(gang, start, a).length)[0], V = vej(gang, start, maal), h: Have = { c, r, gang, start, maal, ting: [], laase: [] };
    if (slags === 'blomst') { const n = [2, 3, 3, 4, 5, 6, 6, 6][lv - 1], ude = shuffle(blinde.filter((i) => i !== start && i !== maal)); h.ting = [...ude, ...shuffle(Array.from({ length: N }, (_, i) => i).filter((i) => i !== start && i !== maal && !ude.includes(i)))].slice(0, n); }
    if (slags === 'noegle') {
      // Lågen står på vejen, og nøglen ligger i en sidegang på den side, hun kommer fra. Med to låger skal den ene nøgle hentes først.
      const to = lv > 6, side = (p: number, q: number) => { const s = new Set([p]), k = [p]; for (const x of k) for (const y of gang[x]) if (!s.has(y) && !(x === p && y === q) && !(x === q && y === p)) { s.add(y); k.push(y); } return s; };
      const oe = (e: number) => side(V[e], V[e + 1]), ledig = (s: Set<number>, ikke: Set<number>) => shuffle([...s].filter((i) => !ikke.has(i) && !V.includes(i) && gang[i].length === 1)), a = to ? Math.floor(V.length * 0.35) : Math.floor(V.length * 0.55), S1 = oe(a), n1 = ledig(S1, new Set())[0]; if (n1 === undefined || a < 1) continue; h.laase.push({ noegle: n1, a: V[a], b: V[a + 1] });
      if (to) { const b = Math.max(a + 2, Math.floor(V.length * 0.75)); if (b + 1 >= V.length) continue; const n2 = ledig(oe(b), S1)[0]; if (n2 === undefined) continue; h.laase.push({ noegle: n2, a: V[b], b: V[b + 1] }); }
    }
    const v = V.length + blinde.length * 0.5 - (slags === 'moerke' && lv < 8 ? Math.abs(V.length - 8) * 2 : 0); if (v > bv) { bv = v; bedst = h; }
  }
  return bedst ?? lavHave(slags, lv);
}
/** Tråde, der bytter plads ned gennem kolonnerne. raekke[k] = hvor tråd k ligger i hver kolonne. */
export function lavTraade(n: number, byt: number): number[][] {
  for (;;) {
    let nu = Array.from({ length: n }, (_, i) => i); const rk = nu.map((i) => [i]); let sidst = -1;
    for (let b = 0; b < byt; b++) { const a = pick(Array.from({ length: n - 1 }, (_, i) => i).filter((i) => i !== sidst || n < 3)); sidst = a; nu = nu.map((v) => (v === a ? a + 1 : v === a + 1 ? a : v)); nu.forEach((v, k) => rk[k].push(v)); }
    if (rk.filter((r) => r[0] !== r[byt]).length >= Math.min(n, 3) - 1) return rk;
  }
}

// ---- Stierne at skrive efter: de former, hånden skal kende, når den skal skrive bogstaver ----
const SPOR = ['boelge', 'bakker', 'zigzag', 'loekker', 'mur', 'spiral', 'otte', 'slange'] as const; type Spor = (typeof SPOR)[number];
const SPORLV: Record<Spor, [number, number]> = { boelge: [1, 3], bakker: [1, 4], zigzag: [1, 4], mur: [2, 5], loekker: [2, 5], spiral: [3, 5], otte: [3, 5], slange: [4, 5] };
function sporKurve(k: Spor, W: number, H: number, lv: number, bred: number): Pt[] {
  const r: Pt[] = [], P = (x: number, y: number) => r.push({ x, y }), n = lv < 3 ? 2 : 3, B = lv > 3 ? 1 : 0;
  if (k === 'boelge') for (let i = 0; i <= 200; i++) P((i / 200) * W, H / 2 - Math.sin((i / 200) * TAU * (n > 2 ? 2.5 : 2)) * H * 0.34);
  if (k === 'bakker') for (let j = 0; j < n + B; j++) for (let i = 0; i <= 50; i++) { const a = Math.PI * (1 - i / 50), w = W / (n + B); P(w * (j + 0.5) + Math.cos(a) * w * 0.5, H * 0.82 - Math.sin(a) * H * 0.62); }
  if (k === 'zigzag') for (let j = 0; j <= n * 2 + B; j++) P((j / (n * 2 + B)) * W, j % 2 ? H * 0.14 : H * 0.86);
  if (k === 'mur') { const m = Math.min(n + B, Math.floor(W / (bred + 40) / 2)), w = W / (m * 2); let y = H * 0.82; P(0, y); for (let j = 0; j < m * 2; j++) { const z = j % 2 ? H * 0.82 : H * 0.18; P(w * j + w * 0.12, y); P(w * j + w * 0.12, z); y = z; P(w * (j + 1), y); } }
  if (k === 'loekker') { const m = Math.max(2, Math.min(n, Math.floor(W / (bred * 2.7)))), w = W / m; for (let i = 0; i <= m * 60; i++) { const u = i / 60, a = u * TAU; P(w * 0.16 + u * w * 0.8 + Math.sin(a) * w * 0.4, H * 0.5 + Math.cos(a) * H * 0.36); } }
  if (k === 'spiral') { const om = 1.85, R = Math.min(H * 0.5, W * 0.36); for (let i = 0; i <= 260; i++) { const u = i / 260, a = -Math.PI / 2 - u * om * TAU, q = R * (1 - u * 0.86); P(W / 2 + Math.cos(a) * q * 1.25, H / 2 + Math.sin(a) * q); } }
  if (k === 'otte') for (let i = 0; i <= 220; i++) { const a = TAU * (0.31 + (i / 220) * 0.88); P(W / 2 + Math.sin(a) * W * 0.44, H / 2 - Math.sin(a * 2) * H * 0.42); }
  if (k === 'slange') { for (let i = 0; i <= 110; i++) P((i / 110) * W * 0.86, H * 0.2 - Math.sin((i / 110) * TAU * 3) * H * 0.14); for (let i = 1; i < 30; i++) { const a = -Math.PI / 2 + (i / 30) * Math.PI; P(W * 0.86 + Math.cos(a) * W * 0.12, H * 0.5 + Math.sin(a) * H * 0.3); } for (let j = 0; j <= 8; j++) P(W * 0.86 * (1 - j / 8), H * 0.8 + (j && j < 8 ? (j % 2 ? 1 : -1) * H * 0.15 : 0)); }
  return r;
}

const TRIN = 9; // punkter pr. så mange enheder langs stien
const SKATTE: WordId[] = ['krone', 'ring', 'gave', 'skat', 'aeble', 'banan', 'hjerte', 'ballon', 'bog', 'is', 'kugle', 'stjerne', 'sko', 'hat', 'dukke', 'lampe'], SNYD: WordId[] = ['sok', 'pande', 'krukke', 'stol', 'spande', 'bus'], DYR = ['snegl', 'skildpadde', 'pindsvin', 'kanin', 'kat', 'raev', 'ugle'], LAAS = ['#ff7a8a', '#5fb8ff'];
interface Ting { i: number; art: 'blomst' | 'noegle'; c: string; tag: boolean; k: number; nr: number }
interface Laas { i: number; c: string; aaben: number; nr: number; rot: number }
interface Traad { p: Pt[]; dyr: string; ende: WordId; godt: boolean; k: number; gaar: boolean }

/** Ildfluens vej: følg stien med fingeren. Slipper hun, venter ildfluen bare dér. */
export class Labyrint extends Game {
  id = 'skriv' as const; rounds = 4; maxLevel = 8; need = 3;
  private slags: Slags = 'spor'; private P: Pt[] = []; private nabo: number[][] = []; private nu = 0; private maal = 0; private bred = 90; private nr = 0;
  private ting: Ting[] = []; private laase: Laas[] = []; private skat: WordId = 'skat'; private skatK = 0; private skatOp = 0;
  private flue = { x: 0, y: 0, k: 0, glad: 0, trist: 0 }; private hold: number | null = null; private finger2: Pt = { x: 0, y: 0 }; private klar = false; private slut: (() => void) | null = null;
  private set: Set<number> = new Set(); private lys = new Path2D(); private blomster: { x: number; y: number; k: number; c: string; s: number }[] = []; private slip = 0; private sagt = 0; private toner = 0; private blinde = new Set<number>();
  private moerke = 0; private venter = false; private traade: Traad[] = []; private omvendt = false; private noder: Node[] = []; private raekke = 0; private fest = 0; private kryds: [number, number][] = [];
  private get F() { return { x: 236, y: 92, w: this.w - 236 - 48, h: this.h - 92 - 48 }; }

  setup() { this.add((g) => this.sti(g), { z: 5 }); this.add((g) => this.levende(g), { z: 30 }); this.add((g) => this.nat(g), { z: 25 }); }

  async round(i: number) {
    const lv = this.level, s = (this.slags = opgave('skriv.labyrint', TYPER, lv)); dropSprites('lab:'); this.nr++; this.klar = false; this.hold = null; this.slip = 0; this.moerke = 0; this.venter = false; this.fest = 0; this.skatOp = 0; this.skatK = 0; this.toner = 0; this.lys = new Path2D(); this.set = new Set(); this.blomster = []; this.ting = []; this.laase = []; this.traade = []; this.blinde = new Set(); this.kryds = []; for (const n of this.noder) n.dead = true; this.noder = [];
    this.skat = nyt('skriv.labyrint.skat', SKATTE); this.treat = this.skat; this.making = { k: 'skilt', text: spell(this.skat).toUpperCase() };
    const done = new Promise<void>((r) => (this.slut = r));
    if (s === 'hvem') { this.filtret(lv); await this.tween(this, { skatK: 1 } as Partial<Record<keyof this, number>>, 0.4); this.klar = true; void this.ask(this.omvendt ? 'skriv.l.hvor' : 'skriv.l.hvem'); await done; this.hint = null; await this.wait(0.3); return; }
    if (s === 'spor') this.skriveSti(lv); else this.lavHaven(s, lv);
    const a = this.P[this.nu]; Object.assign(this.flue, { x: a.x - 30, y: a.y - 240, k: 0, glad: 0.8 }); void this.tween(this.flue, { x: a.x, y: a.y, k: 1 }, 0.9, ease.inOut); void this.tween(this, { skatK: 1 } as Partial<Record<keyof this, number>>, 0.5, ease.back, 0.4);
    this.hint = () => { if (!this.klar) return null; const v = this.rute(), n = v[Math.min(v.length - 1, 16)]; return { from: this.P[this.nu], to: this.P[n ?? this.nu] }; };
    if (s === 'moerke') { this.venter = true; void say('skriv.l.moerke'); this.dryp.react('point', 2); await this.wait(lv > 7 ? 4.6 : 4); await quiet(this, 2); sfx.night(); await this.tween(this, { moerke: 1 } as Partial<Record<keyof this, number>>, 1.1, ease.inOut); this.venter = false; }
    else await this.wait(0.6);
    this.klar = true; void this.ask(...this.sig(i)); await done; this.hint = null; await this.fundet();
  }
  private sig(i: number): Line[] { const ny = !i && (store.plays['skriv.labyrint'] ?? 1) <= 2; switch (this.slags) { case 'spor': return ny ? ['skriv.l.hej', 'skriv.l.spor'] : ['skriv.l.spor']; case 'blomst': return ['skriv.l.blomst']; case 'have': return ['skriv.l.have']; case 'noegle': return [this.laase.length > 1 ? 'skriv.l.noegler' : 'skriv.l.noegle']; default: return ['skriv.l.husk']; } }

  // ---- Banerne ----
  private skriveSti(lv: number) {
    const F = this.F, k = nyt('skriv.labyrint.spor', SPOR.filter((q) => lv >= SPORLV[q][0] && lv <= SPORLV[q][1]), 2), raa = sporKurve(k, F.w - 150, F.h - 150, lv, (this.bred = lv < 3 ? 112 : lv < 5 ? 96 : 86)), spejl = Math.random() < 0.35 && k !== 'spiral'; this.raekke = 0;
    const p = raa.map((q) => ({ x: F.x + 75 + q.x, y: F.y + 75 + (spejl ? F.h - 150 - q.y : q.y) })); this.P = this.jaevn(p); this.nabo = this.P.map((_, i) => [i - 1, i + 1].filter((j) => j >= 0 && j < this.P.length)); this.nu = 0; this.maal = this.P.length - 1;
    // Hvor stien går over sig selv, tegnes den som en bro
    for (let i = 0; i < this.P.length; i += 2) for (let j = i + 30; j < this.P.length; j += 2) if (dist(this.P[i].x, this.P[i].y, this.P[j].x, this.P[j].y) < 10 && !this.kryds.some((q) => Math.abs(q[1] - j) < 16)) this.kryds.push([i, j]);
  }
  private jaevn(p: Pt[]): Pt[] { const r = [p[0]]; let rest = TRIN; for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let d = dist(a.x, a.y, b.x, b.y); while (d >= rest && d > 0) { a = { x: lerp(a.x, b.x, rest / d), y: lerp(a.y, b.y, rest / d) }; r.push(a); d = dist(a.x, a.y, b.x, b.y); rest = TRIN; } rest -= d; } const e = p[p.length - 1], l = r[r.length - 1]; if (r.length > 1 && dist(l.x, l.y, e.x, e.y) < TRIN / 2) r.pop(); r.push(e); return r; } // aldrig et sidste skridt, der er for lille til at gå
  private lavHaven(s: Exclude<Slags, 'spor' | 'hvem'>, lv: number) {
    const F = this.F, H = lavHave(s, lv), C = Math.min(F.w / H.c, F.h / H.r, 176), x0 = F.x + (F.w - C * H.c) / 2 + C / 2, y0 = F.y + (F.h - C * H.r) / 2 + C / 2, at = (i: number) => ({ x: x0 + (i % H.c) * C, y: y0 + Math.floor(i / H.c) * C }); this.raekke = C; this.bred = Math.min(108, C * 0.66);
    this.P = Array.from({ length: H.c * H.r }, (_, i) => at(i)); this.nabo = this.P.map(() => []); const n = Math.round(C / TRIN); let lM: Laas[] = [];
    H.gang.forEach((g, a) => g.forEach((b) => { if (b < a) return; let f = a; const mid = Math.round(n / 2); for (let j = 1; j < n; j++) { const i = this.P.push({ x: lerp(at(a).x, at(b).x, j / n), y: lerp(at(a).y, at(b).y, j / n) }) - 1; this.nabo.push([f]); this.nabo[f].push(i); f = i; if (j === mid) H.laase.forEach((l, nr) => { if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) lM.push({ i, c: LAAS[nr], aaben: 0, nr, rot: Math.abs(b - a) === 1 ? 0 : 1 }); }); } this.nabo[f].push(b); this.nabo[b].push(f); }));
    this.laase = lM; this.nu = H.start; this.maal = H.maal; H.gang.forEach((g, i) => { if (g.length === 1 && i !== H.start && i !== H.maal && !H.ting.includes(i) && !H.laase.some((l) => l.noegle === i)) this.blinde.add(i); });
    const cs = ['#ff8fba', '#ffd24a', '#c9a4ff', '#ff9a5a', '#8fd8ff', '#fffaf0']; this.ting = [...H.ting.map((i, j) => ({ i, art: 'blomst' as const, c: cs[j % 6], tag: false, k: 0, nr: j })), ...H.laase.map((l, nr) => ({ i: l.noegle, art: 'noegle' as const, c: LAAS[nr], tag: false, k: 0, nr }))]; for (const [j, t] of this.ting.entries()) void this.tween(t, { k: 1 }, 0.5, ease.back, 0.4 + j * 0.12);
  }
  /** Tre til fem filtrede tråde. Enten: hvilket dyr når skatten? Eller: hvor ender ildfluen? */
  private filtret(lv: number) {
    const F = this.F, n = lv < 5 ? 3 : lv < 8 ? 4 : 5, byt = [2, 2, 2, 3, 4, 5, 6, 7][lv - 1], rk = lavTraade(n, byt), x0 = F.x + 76, x1 = F.x + F.w - 74, dy = Math.min(150, (F.h - 40) / n), y0 = F.y + F.h / 2 - ((n - 1) * dy) / 2, kol = (x1 - x0 - 110) / byt; this.bred = 26; this.omvendt = nyt('skriv.labyrint.vej', ['hvem', 'hvor']) === 'hvor'; this.raekke = 0;
    const dyr = sample(DYR, n), gode = Math.floor(Math.random() * n), snyd = sample(SNYD, n); let sn = 0;
    this.traade = rk.map((r, k) => { const p: Pt[] = [{ x: x0, y: y0 + r[0] * dy }, { x: x0 + 55, y: y0 + r[0] * dy }]; for (let c = 0; c < byt; c++) for (let j = 1; j <= 24; j++) { const u = j / 24, e = u * u * (3 - 2 * u); p.push({ x: x0 + 55 + (c + u) * kol, y: y0 + lerp(r[c], r[c + 1], e) * dy }); } p.push({ x: x1, y: y0 + r[byt] * dy }); return { p: this.jaevn(p), dyr: dyr[k], ende: k === gode ? this.skat : snyd[sn++], godt: k === gode, k: 0, gaar: false }; });
    this.traade.forEach((t, k) => {
      const e = t.p[t.p.length - 1], q = this.omvendt ? e : t.p[0]; if (this.omvendt) { Object.assign(this.flue, { x: this.traade[gode].p[0].x, y: this.traade[gode].p[0].y, k: 1 }); this.nu = 0; }
      const n0 = this.add((g) => { g.save(); if (!this.omvendt) { const s = t.gaar ? 1.1 : 1; g.scale(-s, s); live(g, 'labdyr' + t.dyr, 700, 560, (v) => tegnFigur(v, FIGURER.find((f) => f.id === t.dyr)!, t.gaar ? this.t : this.t * 0.4, 1), 0.3); } else { sprite(g, 'labplade', 150, 150, plade); icon(g, t.ende); } g.restore(); }, { ...q, z: 34, scale: 0, hitW: this.omvendt ? 124 : 660, hitH: this.omvendt ? 124 : 520, tag: 'vej:' + k });
      void this.tween(n0, { scale: this.omvendt ? 0.95 : 0.185 }, 0.4, ease.back, 0.1 * k); n0.onDown = () => void this.vaelg(k, n0); this.noder.push(n0);
      if (!this.omvendt) { const m = this.add((g) => { if (t.godt) { g.save(); g.rotate(this.t * 0.4); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); fill(g, straale, `rgba(255,226,122,${0.5 + Math.sin(this.t * 3 + i) * 0.2})`); } g.restore(); glow(g, 0, 0, 120, '#ffe27a', 0.8); sprite(g, 'labplade', 150, 150, plade); } else sprite(g, 'labsten', 150, 150, sten); icon(g, t.ende); }, { ...e, z: 33, scale: 0, tag: '' }); void this.tween(m, { scale: t.godt ? 0.98 : 0.74 }, 0.4, ease.back, 0.2 + 0.1 * k); this.noder.push(m); }
    });
    this.hint = () => { const k = this.traade.findIndex((t) => t.godt), v = this.noder.find((q) => q.tag === 'vej:' + k); return v && this.klar ? { from: v } : null; };
  }
  private async vaelg(k: number, n: Node) {
    if (!this.klar) return; this.klar = false; const t = this.traade[k], valgt = this.omvendt ? this.traade.find((q) => q.godt)! : t; sfx.pick(); fx.sparkle(n.x, n.y, '#ffe27a', 8, 160);
    if (this.omvendt && !t.godt) { // vis vejen baglæns fra det, hun pegede på
      t.gaar = true; await this.tween(t, { k: 1 }, 1.1, ease.inOut); this.wrong('skriv.l.anden'); await this.wait(0.8); t.gaar = false; t.k = 0; this.klar = true; if (this.mistakes > 1) this.faerre(); return; }
    valgt.gaar = true; const hjem = { x: n.x, y: n.y }; if (!this.omvendt) n.z = 60; const lyd = async () => { for (let i = 0; valgt.k < 1 && this.alive; i++) { tone(440 * 2 ** ([0, 2, 4, 7, 9, 12, 14][i % 7] / 12), { dur: 0.14, vol: 0.1 }); await this.wait(0.16); } }; void lyd();
    const op = () => { const p = valgt.p[Math.min(valgt.p.length - 1, Math.floor(valgt.k * (valgt.p.length - 1)))]; if (this.omvendt) { this.flue.x = p.x; this.flue.y = p.y - 26; } else { n.x = Math.min(p.x, valgt.p[valgt.p.length - 1].x - 96); n.y = p.y - 8; } }; n.update = op; this.toner = 1;
    await this.tween(valgt, { k: 1 }, this.omvendt ? 1.7 : 2, ease.inOut); op(); n.update = undefined; const e = valgt.p[valgt.p.length - 1];
    if (t.godt) { this.right(e.x, e.y); fx.hearts(e.x - 40, e.y, 8); this.flue.glad = 3; if (!this.omvendt) FIGURER.find((f) => f.id === t.dyr)!.lyd(); await this.after(say('skriv.l.fandt', word(this.skat))); await this.wait(0.3); this.slut?.(); return; }
    this.wrong('skriv.l.forkert'); await this.wait(0.7); await this.tween(n, hjem, 0.6, ease.inOut); t.gaar = false; t.k = 0; n.z = 34; if (this.mistakes > 1) this.faerre(); this.klar = true;
  }
  /** Efter to forkerte falder en af de andre fra. */
  private faerre() { const k = this.traade.findIndex((t, i) => !t.godt && this.noder.some((n) => n.tag === 'vej:' + i && n.enabled)); const n = this.noder.find((q) => q.tag === 'vej:' + k); if (n && this.noder.filter((q) => q.tag && q.enabled).length > 2) { n.enabled = false; void this.tween(n, { alpha: 0.25 }, 0.4); } if (this.mistakes > 2) this.idle = 8; }

  // ---- Fingeren ----
  private spaerret(i: number) { return this.laase.some((l) => l.i === i && l.aaben < 0.5); }
  /** Vejen herfra til det næste, hun mangler. */
  private rute(): number[] {
    const find = (m: (i: number) => boolean) => { const fra = new Map<number, number>([[this.nu, -1]]), k = [this.nu]; for (const x of k) { if (m(x)) { const r = [x]; while (fra.get(r[0])! >= 0) r.unshift(fra.get(r[0])!); return r; } for (const y of this.nabo[x]) if (!fra.has(y) && !this.spaerret(y)) { fra.set(y, x); k.push(y); } } return []; };
    const t = this.ting.filter((q) => !q.tag).map((q) => q.i), hjem = this.ting.every((q) => q.tag || q.art !== 'blomst') ? find((i) => i === this.maal) : []; return hjem.length ? hjem : find((i) => t.includes(i));
  }
  rawDown(id: number, x: number, y: number) {
    if (!this.klar || this.slags === 'hvem') return true; this.finger2 = { x, y }; const a = this.P[this.nu];
    if (dist(x, y, a.x, a.y) < 84) { this.hold = id; this.flue.glad = 0.5; sfx.pick(); this.foelg(x, y); } else { this.flue.trist = 1; sfx.tick(); if (!speaking && this.t - this.sagt > 5) { this.sagt = this.t; void say('skriv.l.slip'); } }
    return true;
  }
  rawMove(id: number, x: number, y: number) {
    if (!this.klar || this.slags === 'hvem') return; const a = this.P[this.nu], f = this.finger2;
    if (this.hold === null) { this.finger2 = { x, y }; if (dist(x, y, a.x, a.y) < 58) { this.hold = id; sfx.pick(); } return; }
    if (this.hold !== id) return; const n = Math.max(1, Math.ceil(dist(x, y, f.x, f.y) / 11)), x0 = f.x, y0 = f.y; for (let i = 1; i <= n && this.hold === id && this.klar; i++) this.foelg(lerp(x0, x, i / n), lerp(y0, y, i / n)); this.finger2 = { x, y };
  }
  rawUp(id: number) { if (this.hold === id) this.hold = null; }
  /** Ildfluen går hen ad stien mod fingeren, men kun ad gange, der hænger sammen. */
  private foelg(x: number, y: number) {
    const fra = new Map<number, number>([[this.nu, -1]]); let k = [this.nu], b = this.nu, bd = dist(x, y, this.P[b].x, this.P[b].y), laas: Laas | null = null;
    for (let d = 0; d < 9 && k.length; d++) { const n: number[] = []; for (const i of k) for (const j of this.nabo[i]) { if (fra.has(j)) continue; if (this.spaerret(j)) { laas = this.laase.find((l) => l.i === j)!; continue; } fra.set(j, i); n.push(j); const v = dist(x, y, this.P[j].x, this.P[j].y); if (v < bd - 0.5) { bd = v; b = j; } } k = n; }
    if (b !== this.nu) { const v = [b]; while (fra.get(v[0])! >= 0) v.unshift(fra.get(v[0])!); for (let i = 1; i < v.length; i++) { this.besoeg(v[i - 1], v[i]); if (!this.klar) return; } }
    if (laas && dist(x, y, this.P[laas.i].x, this.P[laas.i].y) < 46) this.bank(laas);
    if (bd > this.bred / 2 + 30) { this.hold = null; this.slip++; this.flue.trist = 1.4; tone(420, { to: 300, dur: 0.16, vol: 0.12 }); if (this.slip === 4) this.mistakes = Math.max(1, this.mistakes); if (!speaking && this.t - this.sagt > 6) { this.sagt = this.t; void say('skriv.l.slip'); } }
  }
  private besoeg(a: number, b: number) {
    this.nu = b; this.idle = 0; const p = this.P[b], q = this.P[a];
    if (!this.set.has(b)) {
      this.set.add(b); this.lys.moveTo(q.x, q.y); this.lys.lineTo(p.x, p.y); const n = this.set.size;
      if (n % 7 === 0) { const st = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2]; tone(523 * 2 ** (st[(n / 7) % 10] / 12), { dur: 0.2, vol: 0.1 }); }
      if (n % 9 === 4) { const s = n % 2 ? 1 : -1, dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, f = { x: p.x - (dy / d) * s * this.bred * 0.46, y: p.y + (dx / d) * s * this.bred * 0.46, k: 0, c: pick(['#ff9fc4', '#fff3b0', '#c9b0ff', '#ffc08a', '#ffffff']), s: rand(1.15, 0.75) }; this.blomster.push(f); void this.tween(f, { k: 1 }, 0.5, ease.back); }
      if (Math.random() < 0.4) fx.emit({ x: p.x + rand(12, -12), y: p.y + rand(12, -12), vx: rand(30, -30), vy: rand(-10, -50), life: 0.8, size: rand(14, 7), color: '#fff0a0', kind: 'star' });
      if (this.blinde.has(b) && !speaking && this.t - this.sagt > 7) { this.sagt = this.t; void say('skriv.l.blind'); }
    }
    for (const t of this.ting) if (!t.tag && t.i === b) { t.tag = true; this.flue.glad = 1.2; sfx.yes(t.nr * 2); fx.sparkle(p.x, p.y, t.c, 14, 260); if (t.art === 'noegle') { void this.tween(t, { k: 0 }, 0.5); const l = this.laase.find((o) => o.nr === t.nr)!, m = this.P[l.i]; void say('skriv.l.aaben'); void this.wait(0.35).then(() => { sfx.creak(); fx.sparkle(m.x, m.y, l.c, 16, 280); return this.tween(l, { aaben: 1 }, 0.6, ease.back); }); } else if (this.ting.every((o) => o.tag)) { sfx.magic(); this.toner++; } }
    if (b === this.maal) { if (this.ting.some((t) => t.art === 'blomst' && !t.tag)) { if (this.t - this.sagt > 4) { this.sagt = this.t; void say('skriv.l.mere'); for (const t of this.ting) if (!t.tag) { t.k = 0.4; void this.tween(t, { k: 1 }, 0.6, ease.elastic); } } } else { this.klar = false; this.hold = null; this.slut?.(); } }
  }
  /** Låst: lågen ryster, og nøglen vinker. */
  private bank(l: Laas) { if (this.t - this.sagt < 3.5) return; this.sagt = this.t; sfx.no(); const t = this.ting.find((q) => q.art === 'noegle' && q.nr === l.nr)!; t.k = 0.3; void this.tween(t, { k: 1 }, 0.8, ease.elastic); void say('skriv.l.laast'); l.aaben = 0.12; void this.tween(l, { aaben: 0 }, 0.5, ease.elastic); }
  private async fundet() {
    const m = this.P[this.maal]; this.right(m.x, m.y); this.flue.glad = 4; void this.tween(this, { fest: 1, moerke: 0 } as Partial<Record<keyof this, number>>, 0.7, ease.out); void this.tween(this, { skatOp: 1 } as Partial<Record<keyof this, number>>, 0.6, ease.back); sfx.grow();
    for (let i = 0; i < 16; i++) { const p = this.P[Math.floor((i / 16) * this.P.length)]; void this.wait(i * 0.04).then(() => { fx.sparkle(p.x, p.y, pick(['#ffe27a', '#ff9fc4', '#9fe8ff']), 4, 150); }); }
    await Promise.all([this.after(say('skriv.l.fandt', word(this.skat))), this.wait(1.7)]); await this.wait(0.2);
  }

  update(dt: number) {
    const f = this.flue, a = this.P[this.nu]; f.glad = Math.max(0, f.glad - dt); f.trist = Math.max(0, f.trist - dt); if (this.venter) this.idle = 0;
    if (a && this.slags !== 'hvem' && (this.klar || this.fest)) { const k = 1 - Math.exp(-22 * dt), m = this.P[this.maal], fe = this.fest, ty = a.y - (this.hold !== null ? 36 : 0); f.x = lerp(f.x, fe ? m.x + Math.cos(this.t * 3.4) * 92 : a.x, fe ? k * 0.3 : k); f.y = lerp(f.y, fe ? m.y - 34 + Math.sin(this.t * 3.4) * 52 : ty, fe ? k * 0.3 : k); }
  }

  // ---- Tegning ----
  drawBack(g: G) { sprite2(g, 'labbag', this.w, this.h, (q) => haven(q, this.w, this.h)); }
  private net(q: Pick<G, 'moveTo' | 'lineTo'>, fra = 0, til = this.P.length) { if (this.raekke) this.nabo.forEach((n, i) => { for (const j of n) if (j > i) { q.moveTo(this.P[i].x, this.P[i].y); q.lineTo(this.P[j].x, this.P[j].y); } }); else for (let i = Math.max(0, fra); i < Math.min(til, this.P.length); i++) i === fra ? q.moveTo(this.P[i].x, this.P[i].y) : q.lineTo(this.P[i].x, this.P[i].y); }
  private sti(g: G) {
    if (this.slags === 'hvem') return this.tegnTraade(g); if (!this.P.length) return; const B = this.bred;
    sprite2(g, 'lab:' + this.nr, this.w, this.h, (q) => {
      q.lineCap = q.lineJoin = 'round'; const alt = new Path2D(); this.net(alt);
      if (this.raekke) haek(q, this.P, this.raekke, this.nr);
      const lag = (p: Path2D, cap: CanvasLineCap) => { q.lineCap = cap; q.save(); q.translate(0, 4); q.strokeStyle = 'rgba(8,30,40,.45)'; q.lineWidth = B + 20; q.stroke(p); q.restore(); q.strokeStyle = '#2f7a68'; q.lineWidth = B + 10; q.stroke(p); q.strokeStyle = '#58a884'; q.lineWidth = B; q.stroke(p); q.save(); q.translate(0, 4); q.strokeStyle = '#7cc79a'; q.lineWidth = B - 11; q.stroke(p); q.restore(); };
      lag(alt, 'round'); for (const [, j] of this.kryds) { const o = new Path2D(), n = Math.ceil((B * 0.72) / TRIN); this.net(o, Math.max(0, j - n), j + n); lag(o, 'butt'); }
      // Mos og småsten, så stien ikke er flad
      const r = seeded(this.nr); for (let i = 0; i < this.P.length; i += 2) { const p = this.P[i], a = r() * TAU, d = r() * B * 0.38; q.globalAlpha = 0.5; fill(q, oval(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 3 + r() * 5, 2 + r() * 3), r() > 0.5 ? '#9fdcae' : '#61b088'); } q.globalAlpha = 1;
      if (!this.raekke) { q.setLineDash([1, 26]); q.strokeStyle = 'rgba(255,252,220,.75)'; q.lineWidth = 7; q.lineCap = 'round'; q.stroke(alt); q.setLineDash([]); }
    });
    g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[B * 0.62, 'rgba(255,226,122,.34)'], [B * 0.3, 'rgba(255,236,150,.75)'], [B * 0.1, 'rgba(255,255,240,.95)']] as const) { g.strokeStyle = c; g.lineWidth = w; g.stroke(this.lys); }
    for (const b of this.blomster) { g.save(); g.translate(b.x, b.y); g.scale(b.k * b.s, b.k * b.s); g.rotate(Math.sin(this.t * 2 + b.x) * 0.15); sprite(g, 'labbl' + b.c, 60, 60, (q) => bloom(q, 0, 0, 20, b.c, '#ffcf4a')); g.restore(); }
    this.skatten(g, this.P[this.maal]); for (const l of this.laase) this.laage(g, l);
    for (const t of this.ting) if (t.k > 0.01) { const p = this.P[t.i]; g.save(); g.translate(p.x, p.y + Math.sin(this.t * 2.4 + t.nr) * 3); g.scale(t.k, t.k); glow(g, 0, 0, 56, t.c, 0.55); if (t.art === 'noegle') { g.rotate(-0.5 + Math.sin(this.t * 2) * 0.1); sprite(g, 'labn' + t.c, 110, 110, (q) => noegle(q, t.c)); } else { g.rotate(Math.sin(this.t * 1.6 + t.nr) * 0.12); g.scale(t.tag ? 1.25 : 1, t.tag ? 1.25 : 1); sprite(g, 'labb' + t.c + t.tag, 90, 90, (q) => { shadow(q, 0, 26, 30, 0.3); if (t.tag) { bloom(q, 0, 0, 33, t.c, '#ffcf4a'); fill(q, circle(-4, -1, 2.6), '#3b2f4a'); fill(q, circle(5, -1, 2.6), '#3b2f4a'); } else { clay(q, oval(0, 4, 17, 24), t.c, -20, 28, 4); for (const s of [-1, 1]) clay(q, oval(s * 11, 18, 9, 17, s * 0.5), '#5fb56a', 2, 34, 3); } }); } g.restore(); }
  }
  /** Skatten i sin lanterne ved vejs ende. */
  private skatten(g: G, p: Pt) {
    const k = this.skatK, o = this.skatOp, vent = this.ting.some((t) => t.art === 'blomst' && !t.tag); if (k < 0.01) return; g.save(); g.translate(p.x, p.y); g.scale(k, k);
    glow(g, 0, -6, (vent ? 60 : 112) + Math.sin(this.t * 3) * 8 + o * 120, '#ffd76a', vent ? 0.4 : 0.85); const s = Math.min(1, this.bred / 96); g.scale(s, s); g.save(); g.translate(0, -o * 46); g.scale(1 + o * 0.7, 1 + o * 0.7); sprite(g, 'labplade', 150, 150, plade); if (vent) g.globalAlpha = 0.55; g.rotate(Math.sin(this.t * 2) * 0.08); g.scale(0.92, 0.92); icon(g, this.skat); g.restore(); g.restore();
  }
  private laage(g: G, l: Laas) {
    const p = this.P[l.i], B = this.bred + 14, a = l.aaben; g.save(); g.translate(p.x, p.y); if (l.rot) g.rotate(Math.PI / 2);
    for (const s of [-1, 1]) { g.save(); g.translate(0, (s * B) / 2); g.rotate(s * a * 1.35); sprite(g, 'laba' + l.c + s + Math.round(B), 80, B + 40, (q) => { clay(q, box(-11, s > 0 ? -B / 2 + 1 : 0, 22, B / 2 - 1, 7), l.c, -B / 2, B / 2, 4); for (const y of [0.18, 0.55, 0.85]) fill(q, box(-15, -s * B * 0.5 * y - 4, 30, 8, 4), '#fffaf0'); }); clay(g, circle(0, 0, 15), '#fff0c4', -15, 15, 3); g.restore(); }
    if (a < 0.9) { g.globalAlpha *= 1 - a; if (l.rot) g.rotate(-Math.PI / 2); sprite(g, 'labh' + l.c, 80, 80, (q) => { line(q, '#fffaf0', 8, (v) => v.arc(0, -10, 14, Math.PI, 0)); clay(q, box(-23, -10, 46, 36, 11), '#ffd45e', -10, 26, 4); fill(q, circle(0, 4, 6), '#7a4d10'); fill(q, box(-3, 5, 6, 12, 2), '#7a4d10'); }); }
    g.restore();
  }
  private tegnTraade(g: G) {
    const n = this.traade; if (!n.length) return; sprite2(g, 'lab:t' + this.nr, this.w, this.h, (q) => {
      q.lineJoin = 'round'; const tr = (t: Traad, a: number, b: number, cap: CanvasLineCap) => { const p = path((o) => { for (let i = Math.max(0, a); i < Math.min(b, t.p.length); i++) o.lineTo(t.p[i].x, t.p[i].y); }); q.lineCap = cap; q.strokeStyle = '#174a4c'; q.lineWidth = 42; q.stroke(p); q.strokeStyle = '#e7c98d'; q.lineWidth = 27; q.stroke(p); q.strokeStyle = '#fbe9bd'; q.lineWidth = 15; q.save(); q.translate(-1, -3); q.stroke(p); q.restore(); };
      n.forEach((t) => tr(t, 0, 9999, 'round')); // over og under, så man kan se, hvem der er hvem i krydset
      const M = Math.max(...n.map((t) => t.p.length)); let skift = 0; for (let a = 0; a < n.length; a++) for (let b = a + 1; b < n.length; b++) { let sidst = -99; for (let i = 0; i < M; i++) for (let j = Math.max(0, i - 14); j < i + 14; j++) { const u = n[a].p[i], v = n[b].p[j]; if (u && v && i - sidst > 14 && dist(u.x, u.y, v.x, v.y) < 6) { sidst = i; const o = skift++ % 2 ? [n[a], i] as const : [n[b], j] as const; tr(o[0], o[1] - 7, o[1] + 8, 'butt'); } } }
    });
    for (const t of n) if (t.gaar && t.k > 0) { const m = t.p.length, p = this.omvendt && !t.godt ? t.p.slice(Math.floor(m * (1 - t.k))) : t.p.slice(0, Math.ceil(m * t.k)); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[30, 'rgba(255,226,122,.5)'], [12, '#fffbe0']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach((q) => g.lineTo(q.x, q.y)); g.stroke(); } }
  }
  private levende(g: G) {
    const f = this.flue; if (f.k < 0.02 || (this.slags === 'hvem' && !this.omvendt)) return; const h = this.hold !== null, a = this.P[this.nu];
    if (this.klar && !h && a && this.slags !== 'hvem') { const k = (this.t * 0.8) % 1; g.strokeStyle = alpha('#fff3b0', 0.9 - k * 0.9); g.lineWidth = 6; g.beginPath(); g.arc(a.x, a.y, 34 + k * 34, 0, TAU); g.stroke(); }
    g.save(); g.translate(f.x, f.y + Math.sin(this.t * 5) * 4); g.scale(f.k, f.k); glow(g, 0, 8, 100 + Math.sin(this.t * 6) * 8, '#ffe98a', 0.8); g.scale(0.92, 0.92); live(g, 'labflue', 190, 170, (q) => ildflue(q, this.t, f.glad > 0, f.trist > 0, h)); g.restore();
  }
  /** Mørket: kun ildfluens eget lys og lanternen ved målet er tilbage. */
  private nat(g: G) {
    if (this.moerke < 0.01) return; const f = this.flue, m = this.P[this.maal]; if (!this.sort) { this.sort = document.createElement('canvas'); } const c = this.sort, s = 0.25, W = Math.ceil(this.w * s), H = Math.ceil(this.h * s); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const q = c.getContext('2d') as G; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H); q.fillStyle = '#0c1a36'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out'; q.scale(s, s);
    for (const [x, y, r] of [[f.x, f.y, 195], [m.x, m.y, 96], [104, this.h - 160, 190]] as const) { const gr = q.createRadialGradient(x, y, r * 0.35, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x - r, y - r, r * 2, r * 2); }
    g.save(); g.globalAlpha = this.moerke * 0.95; g.drawImage(c, 0, 0, this.w, this.h); g.restore();
  }
  private sort: HTMLCanvasElement | null = null;
  leave() { if (this.sort) this.sort.width = this.sort.height = 0; }

  bot(): BotMove | null {
    if (!this.klar || this.finished) return null;
    if (this.slags === 'hvem') { const L = this.noder.filter((n) => n.tag && n.enabled), k = this.traade.findIndex((t) => t.godt), a = L.find((n) => n.tag === 'vej:' + k), b = L.find((n) => n !== a); return a && a.scale > 0.1 ? { tap: { x: a.x, y: a.y }, ...(b && { wrong: { tap: { x: b.x, y: b.y } } }) } : null; }
    const v = this.rute(); if (!v.length || this.flue.k < 1) return null; const r = v.filter((_, i) => i % 3 === 0 && i < 240).map((i) => ({ x: this.P[i].x, y: this.P[i].y })); if (v.length < 240) r.push({ ...this.P[v[v.length - 1]] }); return { path: r };
  }
}

// ---- Kunst ----
const plade = (q: G) => { shadow(q, 0, 56, 60, 0.35); clay(q, circle(0, 0, 60), '#ffd45e', -60, 60, 7); fill(q, circle(0, 0, 50), '#fffaf0'); };
const straale = path((p) => { p.moveTo(0, 0); p.lineTo(-17, -104); p.quadraticCurveTo(0, -112, 17, -104); p.closePath(); });
const sten = (q: G) => { shadow(q, 0, 56, 60, 0.35); clay(q, circle(0, 0, 60), '#7d92a8', -60, 60, 7); fill(q, circle(0, 0, 50), '#cfd9e4'); };
function noegle(q: G, c: string) { line(q, 'rgba(20,20,50,.3)', 20, (v) => { v.arc(-20, 6, 17, 0, TAU); v.moveTo(-2, 6); v.lineTo(38, 6); }); line(q, c, 15, (v) => { v.arc(-20, 0, 17, 0, TAU); v.moveTo(-2, 0); v.lineTo(38, 0); v.moveTo(24, 0); v.lineTo(24, 15); v.moveTo(38, 0); v.lineTo(38, 17); }); line(q, 'rgba(255,255,255,.6)', 5, (v) => { v.arc(-21, -2, 17, Math.PI, Math.PI * 1.6); v.moveTo(2, -4); v.lineTo(34, -4); }); }
/** Ildfluen: store øjne, blafrende vinger og en lygte bagi. */
export function ildflue(g: G, t: number, glad: boolean, trist: boolean, holdt = false) {
  const v = Math.sin(t * 34) * 0.35; for (const s of [-1, 1]) { g.save(); g.translate(-4, -16); g.rotate(-0.9 + s * 0.42 + v * s); g.globalAlpha *= 0.82; clay(g, oval(0, -28, 14, 31), '#dff4ff', -59, 3, 3); g.restore(); }
  const p = 1 + Math.sin(t * 6) * 0.06; g.save(); g.translate(-34, 14); g.rotate(0.5); g.scale(p, p); glow(g, -8, 0, 46, '#fff27a', 1); clay(g, oval(-6, 0, 27, 21), '#ffe34f', -21, 21, 5); for (const x of [-16, -2]) line(g, 'rgba(230,150,20,.55)', 4, (q) => { q.moveTo(x, -16); q.quadraticCurveTo(x + 5, 0, x, 16); }); g.restore();
  clay(g, oval(-8, 4, 25, 20, 0.2), '#7a5bb8', -18, 26, 4); for (const s of [-1, 1]) { line(g, '#5a4390', 5, (q) => { q.moveTo(24 + s * 8, -30); q.quadraticCurveTo(24 + s * 14, -52, 30 + s * 22, -56 + Math.sin(t * 5 + s) * 3); }); fill(g, circle(30 + s * 22, -56 + Math.sin(t * 5 + s) * 3, 6), '#ffe34f'); }
  clay(g, circle(24, -6, 31), '#9a78d8', -37, 25, 5); eyes(g, 28, -9, 27, 9.5, { blink: blinkAt(t), happy: glad, look: { x: trist ? 0 : 0.5, y: trist ? 0.6 : 0 } }, true); cheeks(g, 28, 7, 48, 10); if (trist && !glad) line(g, '#3b2f4a', 4, (q) => { q.moveTo(22, 14); q.quadraticCurveTo(28, 9, 34, 14); }); else mouth(g, 28, 8, 15, holdt || glad ? 0.7 : 0); gloss(g, 8, -26, 7, 4);
}
/** Hækken, som gangene er klippet ud af. */
function haek(q: G, P: Pt[], C: number, nr: number) {
  const xs = P.map((p) => p.x), ys = P.map((p) => p.y), a = Math.min(...xs) - C * 0.5 - 10, b = Math.max(...xs) + C * 0.5 + 10, c = Math.min(...ys) - C * 0.5 - 8, d = Math.max(...ys) + C * 0.5 + 8, r = seeded(nr * 7 + 3); shadow(q, (a + b) / 2, d + 6, (b - a) * 0.56, 0.4); const p = box(a, c, b - a, d - c, 46); clay(q, p, '#256a5c', c, d, 14); q.save(); q.clip(p);
  for (let i = 0; i < ((b - a) * (d - c)) / 620; i++) { const x = a + r() * (b - a), y = c + r() * (d - c), s = 7 + r() * 9; q.globalAlpha = 0.75; fill(q, oval(x, y, s, s * 0.55, r() * 3), ['#1d584f', '#2f7d66', '#3b8f70', '#1a4d4a'][Math.floor(r() * 4)]); } q.globalAlpha = 1; q.restore();
}
/** Haven ved nat set oppefra: græs, bregner, svampe og blomster langs kanten. */
function haven(g: G, w: number, h: number) {
  g.fillStyle = lin(g, 0, h, '#1d3f63', '#1f5663', '#27705f'); g.fillRect(0, 0, w, h); const r = seeded(21); for (const [x, y, R, c] of [[0.25, 0.2, 0.4, '#5a6fd0'], [0.8, 0.35, 0.45, '#2f9a8a'], [0.5, 0.95, 0.5, '#58b070']] as const) glow(g, w * x, h * y, w * R, c, 0.34, 0.8);
  tufts(g, w, 30, h, '#4a9a80', 330, 4); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h; g.globalAlpha = 0.5; bloom(g, x, y, 5 + r() * 4, ['#ffd0e4', '#fff1b8', '#cfd4ff'][i % 3]); } g.globalAlpha = 1;
  for (const [x, y, rx, ry, c, s] of [[-20, h * 0.3, 90, 74, '#2f8068', 1], [26, h * 0.5, 74, 60, '#3a9276', 2], [w + 14, h * 0.14, 84, 74, '#2f8068', 3], [w + 26, h * 0.62, 74, 90, '#3a9276', 4], [w * 0.3, -26, 130, 56, '#2b7663', 5], [w * 0.74, -30, 150, 58, '#348a70', 6], [w * 0.62, h + 34, 190, 58, '#2f8068', 7], [w + 6, h + 6, 104, 74, '#3f9c7c', 8], [w * 0.3, h + 40, 120, 60, '#3a9276', 9]] as const) crown(g, x, y, rx, ry, c, s, 5);
  toadstool(g, 170, h * 0.44, 0.8, '#ff7a8a'); toadstool(g, 206, h * 0.47, 0.5, '#ffb36b'); toadstool(g, w - 40, h - 60, 0.85, '#c78bff'); for (const [x, y, s] of [[60, h * 0.61, 0.8], [w - 30, h * 0.36, 0.7]] as const) fern(g, x, y, s, '#4fae86');
  for (let i = 0; i < 30; i++) { g.save(); g.globalAlpha = 0.3 + r() * 0.5; g.translate(r() * w, r() * h); starPath(g, 5, 0.25, 4); g.fillStyle = '#fff6c0'; g.fill(); g.restore(); }
}

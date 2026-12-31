import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, say, sfx, type Line } from '../engine/audio';
import { INK, PAL, box, circle, clay, fill, line, shadow, sprite } from '../art/kit';
import { sprite2 } from '../art/places';
import { GODT, TAEPPE, fad, godt, have, laag, pude, sok, tallerken, type Godt } from '../art/killing';
import { icon } from '../art/icons';
import { food } from '../art/things';
import { clamp, dark, ease, pick, rand, sample, shuffle } from '../engine/util';
import { nyt, opgave, type Typer } from '../store';
import { num } from '../words';
import { Hopper, digits, fives, quiet, treatOf } from './tal';
import { FUR, mjav } from './killing';
import { Brikker, Taeller, bud, stykke, vaek } from './tal-ting';
import { hop, mis, type Mis } from './killing-mis';
import { DrypTur } from './dryptur';

// ---- Opgaverne ----
export type Slags = 'en' | 'fair' | 'dobbelt' | 'gaet' | 'rest' | 'ialt' | 'sokker' | 'flyt';
export const TYPER: Typer<Slags> = { en: [1, 3], fair: [1, 5], dobbelt: [2, 6], gaet: [3, 6], rest: [4, 7], ialt: [5, 8], sokker: [5, 8], flyt: [6, 8] };
export interface Opg { k: Slags; n: number; q: number; /** Hvad hver har fra begyndelsen. */ start: number[]; /** Hvad der ligger på fadet. */ fad: number; ret: number; valg: number[]; form: '' | 'halv' | 'dobbelt' | 'par'; maks: number }
const heltal = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)), sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** Færrest mulige flytninger, før alle har lige mange. */
export const flytninger = (l: number[]) => { const q = sum(l) / l.length; return sum(l.map((v) => Math.max(0, v - q))); };
export function lav(k: Slags, lv: number): Opg {
  const o: Opg = { k, n: 2, q: 1, start: [], fad: 0, ret: 0, valg: [], form: '', maks: 0 };
  for (;;) {
    o.start = []; o.form = '';
    if (k === 'en') { o.n = lv < 2 ? 2 : lv < 3 ? heltal(2, 3) : heltal(3, 4); o.q = heltal(lv < 2 ? 1 : 2, lv < 2 ? 4 : lv < 3 ? 4 : o.n > 3 ? 3 : 4); o.start = Array(o.n).fill(0); o.fad = o.n * o.q; }
    else if (k === 'fair') {
      o.n = lv < 3 ? 2 : lv < 4 ? heltal(2, 3) : heltal(3, 4); o.q = heltal(2, lv < 2 ? 3 : 4); o.start = Array(o.n).fill(o.q); o.fad = 0;
      if (Math.random() < 0.7) for (let i = 0; i < (lv < 4 ? 1 : 2); i++) { const a = heltal(0, o.n - 1), b = heltal(0, o.n - 1); if (a !== b && o.start[a] > 1 && o.start[b] < 5) { o.start[a]--; o.start[b]++; } }
      o.ret = +(flytninger(o.start) === 0);
    } else if (k === 'dobbelt') { o.form = pick(['halv', 'dobbelt'] as const); o.q = heltal(1, lv < 3 ? 3 : lv < 5 ? 5 : 10); if (lv > 4 && o.q < 5) continue; o.start = o.form === 'halv' ? [0, 0] : [o.q, 0]; o.fad = o.form === 'halv' ? o.q * 2 : 0; o.ret = o.form === 'halv' ? o.q : o.q * 2; o.valg = bud(o.ret, o.form === 'halv' ? [o.q * 2, o.q + 1] : [o.q, o.q * 2 + 1], lv < 3 ? 3 : 4, 20); }
    else if (k === 'gaet') { o.n = heltal(2, lv < 4 ? 3 : 4); o.q = heltal(2, lv < 5 ? 4 : 5); if (o.n * o.q > (lv < 4 ? 9 : lv < 5 ? 12 : 20) || (lv > 4 && o.n * o.q < 9)) continue; o.start = Array(o.n).fill(0); o.fad = o.n * o.q; o.ret = o.q; o.valg = bud(o.q, [o.q + 1, o.q - 1, o.n], 4, 10); }
    else if (k === 'rest') { o.n = heltal(2, lv < 5 ? 3 : 4); o.q = heltal(lv < 6 ? 1 : 2, lv < 6 ? 3 : 4); const r = heltal(1, o.n - 1); if (lv > 5 && o.n < 3) continue; o.start = Array(o.n).fill(0); o.fad = o.n * o.q + r; o.ret = r; o.valg = bud(r, [o.q, o.n], 4, 9); }
    else if (k === 'ialt') { o.n = heltal(2, lv < 6 ? 3 : lv < 7 ? 4 : 5); o.q = heltal(2, lv < 6 ? 5 : lv < 7 ? 6 : 10); if (o.n * o.q > (lv < 6 ? 12 : 20) || (lv > 6 && o.n * o.q < 9)) continue; o.start = Array(o.n).fill(o.q); o.ret = o.n * o.q; o.valg = bud(o.ret, [o.n + o.q, o.ret - o.q, o.ret + o.q, o.ret + 1], 4, 25).filter((v) => v <= 20); if (o.valg.length < 3) continue; }
    else if (k === 'sokker') { o.form = lv > 6 && Math.random() < 0.7 ? 'par' : ''; o.n = heltal(lv < 6 ? 1 : 2, lv < 7 ? 2 : 3); o.start = Array.from({ length: o.n }, () => (o.form ? 2 * heltal(0, 1) + (lv > 7 ? heltal(0, 1) : 0) : heltal(0, 3))); const m = 4 * o.n - sum(o.start); if (m < 2 || (o.form && m % 2) || (lv > 5 && !o.form && m < 4)) continue; o.ret = o.form ? m / 2 : m; o.valg = bud(o.ret, o.form ? [m, o.ret + 1, sum(o.start)] : [sum(o.start), m + 1, m - 1], 4, 12); }
    else { o.n = lv < 7 ? 3 : heltal(3, 4); o.q = heltal(2, 4); o.start = Array.from({ length: o.n }, () => heltal(0, 5)); if (sum(o.start) !== o.n * o.q) continue; o.maks = flytninger(o.start); if (o.maks !== (lv < 7 ? 2 : lv < 8 ? 3 : 4)) continue; }
    const id = o.k + o.form + o.n + ':' + o.q + ':' + o.ret; if (nyt('del.' + k, [id, 'x1', 'x2']) !== id && Math.random() < 0.8) continue; return o;
  }
}

/** En ting, der kan deles. hos: −1 = på fadet, ellers killingens nummer. */
class Ting extends Hopper { hos = -1; travl = false; k: Godt = 'fisk'; nr = 0 }
const POTER: [number, number, number][] = [[-42, -76, -0.7], [42, -76, 0.7], [-22, -4, 0.5], [22, -4, -0.5]], SOK = ['#ff8fba', '#7fc3f7', '#ffb347', '#a78be8'];
/** Skovtur i haven: del, så alle får lige mange. Division, det dobbelte og halve, rester og par med ting, man kan flytte. */
export class Del extends Game {
  id = 'killing' as const; rounds = 5; maxLevel = 8; canTurn = true;
  private lv = 1; private o!: Opg; private kis: Mis[] = []; private tal: Node[] = []; private ting: Ting[] = []; private hvad: Godt = 'fisk'; private brik = new Brikker(this); private taeller = new Taeller(this); private tur: DrypTur | null = null; private tilstand: 'ro' | 'del' | 'flyt' | 'rest' = 'ro'; private wake: ((v: number) => void) | null = null;
  private ekstra: Node[] = []; private hej: Line[] = []; private c = TAEPPE[0]; private visTal = false; private sokker: number[][] = []; private laage: { k: number }[] = []; private brugt = 0; private fadNode: Node | null = null; private valgene: Node[] = [];
  private get X() { return (this.w + 190) / 2; } /** Uden fad rykker selskabet ned på tæppet. */ private off = 0; private get Yk() { return this.h * (0.575 + this.off); } private get Yt() { return this.h * (0.66 + this.off); } private get Yf() { return this.h * 0.885; }

  setup() { this.rounds = this.level > 5 ? 4 : 5; this.c = TAEPPE[+nyt('del.taeppe', ['0', '1', '2'])]; }
  drawBack(g: G) { sprite2(g, 'bg-have' + this.c, this.w, this.h, (q) => have(q, this.w, this.h, this.c)); }
  private bredde(n: number) { return Math.min(290, (this.w - 250) / n); }
  private kx(i: number) { const n = this.kis.length || this.o.n; return this.X + (i - (n - 1) / 2) * this.bredde(n); }

  // ---- Bordet ----
  private daek(n: number, sokker = false) {
    this.kis = []; const furs = sample(FUR.map((_, i) => i), n);
    for (let i = 0; i < n; i++) {
      const x = this.X + (i - (n - 1) / 2) * this.bredde(n), k = mis(this, furs[i], { x: this.w + 90 + i * 50, y: this.Yk }, sokker ? 1.22 : n < 4 ? 1.1 : 0.98, sokker ? (g) => this.sokker[i].forEach((f, j) => { if (f) sok(g, POTER[j][0], POTER[j][1], POTER[j][2], SOK[f - 1]); }) : undefined); this.kis.push(k); k.z = 20;
      const tap = k.onDown!; k.onDown = () => { if (!this.giv(i)) tap(); }; void hop(this, k, { x, y: sokker ? this.h * 0.68 : this.Yk }, i * 0.08).then(() => { k.z = 20; });
      if (sokker) { const p = this.add((g) => pude(g, ['#a78be8', '#7fc3f7', '#ffb347'][i % 3]), { x, y: this.h * 0.69, z: 15, scale: 0 }); void this.tween(p, { scale: 1.1 }, 0.3, ease.back, i * 0.08); this.ekstra.push(p); continue; }
      const W = Math.round(Math.min(256, this.bredde(n) - 14)), t = this.add((g) => { tallerken(g, W); if (this.visTal) { const v = this.hos(i).length; g.save(); g.translate(0, 58); clay(g, box(-62, -24, 124, 58, 24), PAL.orange, -24, 34, 5); fill(g, box(-53, -17, 106, 42, 17), '#fffaf0'); digits(g, v, -29, 5, 36); fives(g, v, 18, 4, 4.4, PAL.orange); g.restore(); } }, { x, y: this.Yt, z: 24, scale: 0, hitW: W, hitH: 100, tag: 'tallerken' + i }); t.onDown = () => { if (!this.giv(i)) sfx.ding(); }; void this.tween(t, { scale: 1 }, 0.3, ease.back, 0.1 + i * 0.08); this.tal.push(t);
    }
  }
  private hos(i: number) { return this.ting.filter((t) => t.hos === i && !t.dead); }
  /** Hvor ting nummer j af n ligger: femmere på tallerkenen, tiere på fadet. */
  private sted(hos: number, j: number, n: number): Pt & { s: number } {
    if (hos >= 0) { const W = this.bredde(this.kis.length), r = Math.ceil(n / 5), m = Math.min(5, n - Math.floor(j / 5) * 5), d = Math.min(46, (W - 44) / Math.min(5, Math.max(3, n))); return { x: this.kx(hos) + ((j % 5) - (m - 1) / 2) * d, y: this.Yt - 4 + (Math.floor(j / 5) - (r - 1) / 2) * 32, s: Math.min(0.5, d / 88) }; }
    const r = Math.ceil(n / 10), m = Math.min(10, n - Math.floor(j / 10) * 10), k = n <= 10 && n > 5 || n > 10, d = 50; return { x: this.X + ((j % 10) - (m - 1) / 2) * d + (k ? (j % 10 < 5 ? -7 : 7) : 0), y: this.Yf - 6 + (Math.floor(j / 10) - (r - 1) / 2) * 42, s: r > 1 ? 0.42 : 0.5 };
  }
  private ryk(hos: number, dur = 0.2) { this.hos(hos).forEach((t, j, l) => { t.z = 30 + j * 0.01; if (t.travl || this.held(t) || this.grebet(t)) return; const p = this.sted(hos, j, l.length); void this.tween(t as Node, { x: p.x, y: p.y, scale: p.s }, dur); if (t.drag) t.drag.home = { x: p.x, y: p.y, scale: p.s }; }); }
  private grebet(t: Ting) { return [...this.drags.values()].some((d) => d.node === t); }
  private ny(hos: number, fra: Pt) { const nr = this.ting.length, t: Ting = new Ting((g) => { shadow(g, 0, 34 + t.lift / 0.4, 40, 0.2); sprite(g, 'del-' + t.k + (t.k === 'garn' ? t.nr % 5 : ''), 150, 140, (q) => godt(q, t.k, t.nr), 0.7); }, { x: fra.x, y: fra.y, z: 30, scale: 0.42, hitW: 200, hitH: 200, tag: 'godt' }); t.hos = hos; t.k = this.hvad; t.nr = nr; t.enabled = false; this.nodes.push(t); this.ting.push(t); return t; }
  private async flyv(t: Ting, hos: number, dur = 0.34, h = 90) { const fra = t.hos; t.hos = hos; t.travl = true; t.drag = undefined; if (fra !== hos) this.ryk(fra); const l = this.hos(hos), p = this.sted(hos, l.indexOf(t), l.length); this.ryk(hos); void this.tween(t as Node, { scale: p.s, rot: 0 }, dur); await t.leap(this, p.x, p.y, dur, h, true); if (t.dead) return; t.travl = false; if (hos >= 0) { const k = this.kis[hos]; if (k) { k.glad = this.t + 0.7; } this.tal[hos]?.poke(3); } sfx.snap(); this.ryk(hos, 0.12); this.klar(t); }
  private laegFad(n: number) { const W = Math.max(280, Math.min(10, n) * 50 + 70), f = (this.fadNode = this.add((g) => fad(g, W), { x: this.X, y: this.Yf + 220, z: 26 })); void this.tween(f, { y: this.Yf }, 0.45, ease.back); this.ekstra.push(f); for (let j = 0; j < n; j++) { const t = this.ny(-1, { x: this.X + rand(260, -260), y: this.h + 150 }); void this.wait(0.12 + j * 0.03).then(() => this.flyv(t, -1, 0.4, 130)); } }
  /** Kan flyttes: træk den, tryk på den og så på en tallerken, eller tryk på en killing, så får den én fra fadet. */
  private klar(t: Ting) {
    const fri = this.tilstand === 'del' || this.tilstand === 'flyt' || (this.tilstand === 'rest' && t.hos < 0); t.enabled = fri; if (!fri) { t.drag = undefined; return; } const l = this.hos(t.hos), p = this.sted(t.hos, l.indexOf(t), l.length);
    t.drag = { home: { x: p.x, y: p.y, scale: p.s }, targets: () => [...this.kis.map((_, i) => ({ x: this.kx(i), y: this.Yt - 40, r: Math.min(150, this.bredde(this.kis.length) * 0.6), open: () => t.hos !== i, i })), ...(this.tilstand === 'del' ? [{ x: this.X, y: this.Yf, r: 150, open: () => t.hos !== -1, i: -1 }] : [])], accepts: (m) => this.maa((m as unknown as { i: number }).i), onAccept: (m) => this.flyt(t, (m as unknown as { i: number }).i) };
  }
  private maa(i: number) { return (this.tilstand === 'del' || this.tilstand === 'flyt') && (i < 0 || this.hos(i).length < 10); }
  private flyt(t: Ting, i: number) { if (!this.maa(i) || t.hos === i) return; this.idle = 0; this.selected = null; if (this.o.k === 'flyt') { this.brugt++; bell(700 - this.brugt * 60, 0.16, 0, 0.4); } void this.flyv(t, i, 0.2, 24).then(() => this.wake?.(0)); }
  private giv(i: number) { const t = this.tilstand === 'del' && this.hos(-1).filter((q) => !q.travl && !this.grebet(q)).at(-1); if (!t || !this.maa(i)) return false; this.idle = 0; this.selected = null; mjav(rand(1.3, 0.9), 0.1); void this.flyv(t, i, 0.32, 110).then(() => this.wake?.(0)); return true; }
  /** Er en ting valgt, gælder et tryk på en anden tallerken, også når der ligger noget på den. */
  down(id: number, x: number, y: number) { const s = this.selected as Ting | null; if (s?.drag && this.ting.includes(s)) { const m = this.closest(s, x, y) as unknown as { i: number } | undefined; if (m && this.maa(m.i)) { this.selected = null; this.finger = { x, y, t: this.t }; this.flyt(s, m.i); return; } } super.down(id, x, y); }
  private frigiv(til: typeof this.tilstand) { this.tilstand = til; for (const t of this.ting) if (!t.travl) this.klar(t); this.idle = 0; }
  private get ens() { const l = this.kis.map((_, i) => this.hos(i).length); return l.every((v) => v === l[0]); }
  private tael(hos: number, hurtig = false) { return this.taeller.op(this.hos(hos).map((t) => ({ p: () => ({ x: t.x, y: t.y - 6 }), ved: () => t.poke(8) })), { hurtig, s: 0.5 }); }

  // ---- Runderne ----
  async intro() { this.hej = ['del.velkommen']; }
  private stiller(...l: Line[]) { void this.ask(...this.hej, ...l); this.hej = []; this.prompt = l; }
  async round(_i: number) {
    this.lv = this.level; this.hint = () => { const m = this.bot(); return !m ? null : 'tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null; };
    await quiet(this); const k: Slags = this.turn ? 'fair' : opgave('killing.del', TYPER, this.lv), o = (this.o = lav(k, this.turn ? clamp(this.lv, 1, 5) : this.lv)); this.hvad = nyt('del.godt', [...GODT]) as Godt; this.treat = treatOf(['fisk', 'kat', 'sok', 'skaal', 'aeble']); this.brugt = 0; this.visTal = false; this.sokker = o.start.map((v) => { const l = shuffle([0, 1, 2, 3]).slice(0, v); return [0, 1, 2, 3].map((j) => (l.includes(j) ? 1 + ((j + v) % 4) : 0)); });
    this.off = o.fad || k === 'sokker' ? 0 : 0.1; this.daek(o.n, k === 'sokker'); if (k !== 'sokker') { if (o.fad) this.laegFad(o.fad); o.start.forEach((v, i) => { for (let j = 0; j < v; j++) { const t = this.ny(i, { x: this.kx(i) + rand(60, -60), y: this.h + 120 }); void this.wait(0.3 + i * 0.1 + j * 0.04).then(() => this.flyv(t, i, 0.45, 140)); } }); }
    if (k === 'en') await this.en(o); else if (k === 'fair') await this.fair(o); else if (k === 'flyt') await this.lige(o); else if (k === 'sokker') await this.soksok(o); else await this.regn(o);
    this.making = { k: 'kurv', furs: this.kis.map((q) => q.f) }; for (const q of this.kis) q.glad = this.t + 3; if (k !== 'sokker') await this.spis(); void this.cheer(); this.kis.forEach((q, i) => void this.wait(i * 0.07 + 0.001).then(() => q.leap(this, q.x, q.y + q.lift, 0.34, 60))); await this.wait(0.9); await quiet(this); this.ryd(); await this.wait(0.35);
  }
  private get spoerg(): Parameters<Brikker['spoerg']>[2] { return { x: this.X, y: 152, s: 0.92, dx: 156, snor: true, prik: this.lv < 6, fejl: () => ['killing.var'] }; }
  /** Del ud, til fadet er tomt og alle har lige mange. Går det skævt, siges det, og man flytter bare om. */
  private async en(o: Opg) {
    this.stiller('del.en'); await this.wait(0.7 + o.fad * 0.03); this.frigiv('del'); await this.tilLige('del.skaevt'); this.right(this.X, this.Yt); await this.taelAlle(o);
  }
  private async tilLige(fejl: Line) {
    let sagt = ''; for (;;) { await new Promise<void>((r) => { this.wake = () => r(); }); this.wake = null; await this.wait(0.25); while (this.ting.some((t) => t.travl)) await this.wait(0.05); if (this.drags.size || this.hos(-1).length) continue; if (this.ens) break; const nu = this.kis.map((_, i) => this.hos(i).length).join(); if (nu === sagt) continue; if (!sagt) { this.wrong(fejl); this.prompt = [fejl]; } sagt = nu; this.visTal = true; const l = this.kis.map((_, i) => this.hos(i).length), i = l.indexOf(Math.min(...l)); this.kis[i].gab = this.t + 1; mjav(1.3, 0.16); }
    this.frigiv('ro');
  }
  private async taelAlle(o: Opg) { this.visTal = true; for (let i = 0; i < o.n; i++) { await this.tael(i, i > 0 || this.lv > 2); if (i || this.lv > 2) { bell(523 * 1.12 ** i, 0.2); } } this.taeller.ryd(); await this.regnestykke(o.n, o.q); }
  /** Alle bunkerne lagt sammen: 3 + 3 + 3 = 9. */
  private async regnestykke(n: number, q: number, rest = 0) {
    const dele: (number | string)[] = Array.from({ length: n }, () => q).flatMap((v, i) => (i ? ['+', v] : [v])); if (rest) dele.push('+', rest); dele.push('=', n * q + rest); const W = dele.reduce<number>((a, d) => a + (typeof d === 'number' ? 96 : 58), 44); this.ekstra.push(stykke(this, dele, this.X, 150, { k: Math.min(1, (this.w - 340) / W) })); await this.wait(0.4 + dele.length * 0.2); await quiet(this); await this.after(rest ? say(num(n * q + rest)) : say('del.lige'));
  }
  /** Dryp har delt. Er det retfærdigt? Hvis ikke, retter barnet det. */
  private async fair(o: Opg) {
    this.stiller(...(this.turn ? (['tur.nu', 'del.dryp'] as Line[]) : (['del.dryp'] as Line[]))); this.dryp.react('point', 1.4); await this.wait(1.1); await quiet(this);
    if (this.lv > 2) for (let i = 0; i < o.n; i++) { const v = this.hos(i).length; if (v < 5) this.hos(i).forEach((t, j) => { const p = this.sted(i, j, v), d = v > 1 ? (j / (v - 1) - 0.5) * (this.bredde(o.n) - 80) * (v < o.q ? 1 : 0.62) : 0; void this.tween(t as Node, { x: this.kx(i) + d }, 0.3); void p; }); } // få ting kan fylde mest
    this.tur = new DrypTur(this, !!o.ret); const godt_ = await this.tur.judge(this.X, 156); this.tur = null; if (!godt_ && !this.turn) this.mistakes++; for (let i = 0; i < o.n; i++) this.ryk(i); this.visTal = true;
    if (!o.ret) { this.stiller('del.fiks'); this.frigiv('flyt'); await this.tilLige('del.fiks'); this.right(this.X, this.Yt); }
    await this.taelAlle(o);
  }
  /** Gæt først, og del bagefter ud, så man kan se, om det passede. */
  private async regn(o: Opg) {
    const { k } = o; if (k === 'ialt') { this.laage = o.start.map(() => ({ k: 0 })); await this.wait(0.8); if (this.lv > 5) o.start.forEach((_, i) => { const l = this.laage[i], c = SOK[i % 4], W = Math.min(1.12, (this.bredde(o.n) - 20) / 180), n = this.add((g) => { g.scale(W, W); g.translate(0, -l.k * 60); g.rotate(-l.k * 0.5); laag(g, c); clay(g, circle(0, -4, 25), '#fffaf0', -29, 21, 3); digits(g, o.q, 0, -8, 34); fives(g, o.q, 0, 11, 2.7, dark(c, 0.2)); }, { x: this.kx(i), y: -120, z: 40, hitW: 180, hitH: 110, tag: 'laag' }); n.onDown = () => { sfx.ding(); n.poke(7); }; this.ekstra.push(n); void this.tween(n, { y: this.Yt - 20 }, 0.4, ease.bounce, i * 0.08); void this.wait(0.35 + i * 0.08).then(() => sfx.ding()); l.k = 0; }); }
    const sp: Line = k === 'gaet' ? 'del.hver' : k === 'rest' ? 'del.rest' : k === 'ialt' ? 'del.ialt' : o.form === 'halv' ? 'del.halv' : 'del.dobbelt'; await quiet(this); this.stiller(sp); await this.wait(0.7);
    let vist = false; const vis = async (faerdig: boolean) => {
      if (k === 'ialt') { this.loeft(); await this.wait(0.3); if (this.mistakes) await this.taeller.op(this.kis.flatMap((_, i) => this.hos(i)).map((t) => ({ p: () => ({ x: t.x, y: t.y - 6 }), ved: () => t.poke(8) })), { s: 0.5, hurtig: vist }); else await this.taeller.op(this.kis.map((_, i) => ({ p: () => ({ x: this.kx(i), y: this.Yt + 58 }), v: o.q, ved: () => this.hos(i).forEach((t) => t.poke(8)) })), { s: 0.95 }); }
      else if (o.form === 'dobbelt') { if (!vist) for (let j = 0; j < o.q; j++) { const t = this.ny(1, { x: this.kx(0), y: this.Yt }); this.hos(0)[j]?.poke(8); bell(523 * 1.06 ** j, 0.16, 0, 0.4); void this.flyv(t, 1, 0.4, 110); await this.wait(0.16); } await this.wait(0.45); await this.taeller.op([...this.hos(0), ...this.hos(1)].map((t) => ({ p: () => ({ x: t.x, y: t.y - 6 }), ved: () => t.poke(8) })), { s: 0.5, hurtig: faerdig && o.ret > 5 }); }
      else { if (!vist) for (let r = 0; r < o.q; r++) { for (let i = 0; i < o.n; i++) { const t = this.hos(-1).filter((q) => !q.travl).at(-1); if (t) void this.flyv(t, i, 0.36, 120); await this.wait(0.13); } await this.wait(0.12); } await this.wait(0.35); this.visTal = k === 'rest'; if (k === 'rest') await this.tael(-1); else await this.tael(0); }
      vist = true;
    };
    await this.brik.spoerg(o.ret, o.valg, { ...this.spoerg, vis: () => vis(false) }); if (!vist || (k === 'ialt' && !this.mistakes)) await vis(true); this.taeller.ryd(); this.visTal = true; this.brik.vaek();
    if (k === 'rest') { await this.regnestykke(o.n, o.q, o.ret); await this.resten(); } else await this.regnestykke(o.n, o.q);
  }
  private loeft() { this.laage.forEach((l) => { if (l.k) return; void this.tween(l, { k: 1 }, 0.35, ease.out); }); this.ekstra.filter((n) => n.tag === 'laag').forEach((n) => { n.enabled = false; sfx.pop(); void this.tween(n, { y: this.Yt - 200, alpha: 0 }, 0.45, ease.out); }); }
  /** Resten: der er ikke ét rigtigt svar. Musen kan få den, Dryp kan få den, eller den kan deles i små stykker. */
  private async resten() {
    const garn = this.hvad === 'garn', valg = garn ? (['mus', 'dryp'] as const) : (['mus', 'dryp', 'del'] as const), y = 156; for (const n of this.ekstra.filter((q) => q !== this.fadNode)) vaek(this, n); this.ekstra = this.fadNode ? [this.fadNode] : []; this.stiller('del.hvad');
    const v = await new Promise<(typeof valg)[number]>((r) => { this.valgene = valg.map((k, i) => { const n = this.add((g) => { shadow(g, 0, 74, 66, 0.2); clay(g, box(-72, -72, 144, 144, 42), [PAL.pink, PAL.blue, PAL.green][i], -72, 72, 7); fill(g, box(-59, -60, 118, 118, 32), '#fffaf0'); g.save(); if (k === 'mus') { g.scale(0.85, 0.85); icon(g, 'mus'); } else if (k === 'dryp') { clay(g, circle(0, 8, 36), '#ffffff', -28, 44, 5); for (const s of [-1, 1]) fill(g, circle(s * 13, 2, 5), INK); fill(g, circle(0, 13, 5.5), PAL.orange); line(g, INK, 3.5, (q) => q.arc(0, 14, 14, 0.5, 2.6)); clay(g, box(-34, -34, 68, 18, 9), '#7a55c8', -34, -16, 3); clay(g, circle(0, -42, 9), PAL.yellow, -51, -33, 2); } else for (const [x, u, s] of [[-24, -20, 0.36], [24, -16, 0.36], [0, 24, 0.36]]) { g.save(); g.translate(x, u); g.scale(s, s); food(g, 'jordbaer'); g.restore(); } g.restore(); }, { x: this.X + (i - (valg.length - 1) / 2) * 180, y, z: 60, scale: 0, hitW: 150, hitH: 150, tag: 'rest:' + k }); void this.tween(n, { scale: 1 }, 0.3, ease.back, i * 0.08); n.onDown = () => { if (this.valgene.length) { this.valgene.forEach((q) => vaek(this, q)); this.valgene = []; sfx.pick(); r(k); } }; return n; }); });
    const l = this.hos(-1);
    if (v === 'mus') { const m = this.add((g) => { shadow(g, 0, 40, 40, 0.24); icon(g, 'mus'); }, { x: this.w + 80, y: this.Yf + 10, z: 60, scale: 0.95 }); this.ekstra.push(m); sfx.squeak(); await this.tween(m, { x: this.X + 190 }, 0.6, ease.out); for (const t of l) { void this.tween(t as Node, { x: m.x - 30, y: m.y - 20, scale: 0.3 }, 0.3); } await this.wait(0.35); sfx.squeak(); fx.hearts(m.x, m.y - 40, 4); await this.after(say('del.mus')); l.forEach((t) => { t.hos = -2; void this.tween(t as Node, { x: this.w + 100 }, 0.7, ease.in); }); await this.tween(m, { x: this.w + 130 }, 0.7, ease.in); }
    else if (v === 'dryp') { for (const t of l) { t.hos = -2; t.z = 80; void t.leap(this, this.host.x + 20, this.host.y - 130, 0.55, 150, true).then(() => { if (this.hvad === 'garn') sfx.boing(); else sfx.munch(); void this.tween(t as Node, { scale: 0 }, 0.25); }); } this.dryp.react('dance', 2.4); await this.wait(0.6); fx.hearts(this.host.x, this.host.y - 200, 4); await this.after(say('del.drypfik')); }
    else { sfx.chop(); for (const t of l) { t.hos = -2; fx.sparkle(t.x, t.y, '#ffd75e', 8, 170); for (let i = 0; i < this.kis.length; i++) { const s = this.ny(i, { x: t.x, y: t.y }); s.hos = -2; s.scale = 0.2; void s.leap(this, this.kx(i) + rand(20, -20), this.Yt - 6, 0.45, 130, true).then(() => { this.kis[i].glad = this.t + 1; sfx.pop(); }); } void this.tween(t as Node, { scale: 0 }, 0.15); await this.wait(0.3); } await this.after(say('del.stykker')); }
    this.prompt = [];
  }
  /** Gør det lige med præcis så få flytninger, som der er poter. Går det op i hat og briller, lægges alt tilbage. */
  private async lige(o: Opg) {
    const n = this.add((g) => { const W = o.maks * 78 + 44; clay(g, box(-W / 2, -48, W, 100, 40), '#fffaf0', -48, 52, 6); for (let i = 0; i < o.maks; i++) { const b = i >= o.maks - this.brugt; g.save(); g.translate((i - (o.maks - 1) / 2) * 78, 4); const c = b ? 'rgba(59,47,74,.14)' : PAL.pink; fill(g, circle(0, 10, 17), c); for (const [x, y] of [[-20, -7], [-7, -19], [7, -19], [20, -7]]) fill(g, circle(x, y, 7.5), c); g.restore(); } }, { x: this.X, y: -80, z: 60, tag: 'poter' }); void this.tween(n, { y: 150 }, 0.45, ease.back); this.ekstra.push(n); this.visTal = true; this.stiller('del.flyt'); await this.wait(1.1); this.frigiv('flyt');
    for (;;) {
      await new Promise<void>((r) => { this.wake = () => r(); }); this.wake = null; while (this.ting.some((t) => t.travl)) await this.wait(0.05); if (this.ens) break; if (this.brugt < o.maks) continue;
      this.frigiv('ro'); this.wrong('del.igen'); await quiet(this); const mangler = o.start.map((v, i) => v - this.hos(i).length), over = this.kis.flatMap((_, i) => (mangler[i] < 0 ? this.hos(i).slice(mangler[i]) : [])); await Promise.all(over.map((t) => { const i = mangler.findIndex((v) => v > 0); mangler[i]--; return this.flyv(t, i, 0.45, 120); })); this.brugt = 0; if (this.mistakes > 1) this.stiller('del.flyt'); this.frigiv('flyt');
    }
    this.frigiv('ro'); this.right(this.X, this.Yt); await this.wait(0.4); vaek(this, n); await this.taelAlle(o);
  }
  private poten(i: number, j: number): Pt { const k = this.kis[i]; return { x: k.x + POTER[j][0] * k.scale, y: k.y + POTER[j][1] * k.scale }; }
  /** Fire poter hver. Hvor mange sokker, eller hvor mange par, mangler der? */
  private async soksok(o: Opg) {
    await this.wait(0.4); while (this.kis.some((k) => k.update)) await this.wait(0.05); await this.wait(0.05); for (const k of this.kis) { k.update = () => { k.lift = 15 + Math.sin(this.t * 2 + k.seed) * 0.8; }; } this.stiller(o.form ? 'del.par' : 'del.sokker'); const tomme = () => this.kis.flatMap((_, i) => [0, 1, 2, 3].filter((j) => !this.sokker[i][j]).map((j) => ({ i, j }))), t0 = tomme();
    const vis = (hurtig: boolean) => this.taeller.op((o.form ? t0.filter((_, k) => k % 2) : t0).map((q, k) => ({ p: () => { const a = this.poten(q.i, q.j), b = o.form ? this.poten(t0[k * 2].i, t0[k * 2].j) : a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } })), { s: o.form ? 0.9 : 0.72, hurtig });
    await this.brik.spoerg(o.ret, o.valg, { ...this.spoerg, vis: () => vis(false) }); this.brik.vaek(); this.taeller.ryd();
    for (const [k, q] of t0.entries()) { const c = 1 + (Math.floor(k / 2) % 4), p = this.poten(q.i, q.j), n = this.add((g) => sok(g, 0, 0, 0, SOK[c - 1], 1.22), { x: p.x + rand(160, -160), y: this.h + 60, z: 80 }); void this.tween(n, { x: p.x, y: p.y, rot: POTER[q.j][2] }, 0.45, ease.out).then(() => { n.dead = true; this.sokker[q.i][q.j] = c; sfx.snap(); this.kis[q.i].glad = this.t + 1; this.kis[q.i].poke(5); if (!o.form || k % 2) bell(523 * 1.06 ** k, 0.16, 0, 0.4); }); await this.wait(o.form && !(k % 2) ? 0.05 : 0.24); } await this.wait(0.5);
    if (!this.mistakes) await vis(o.ret > 5); await quiet(this); if (!this.mistakes && o.ret > 5) await this.after(say(num(o.ret))); this.taeller.ryd(); const har = sum(o.start); this.ekstra.push(stykke(this, o.form ? [...Array.from({ length: Math.min(6, o.ret) }, () => 2).flatMap((v, i) => (i ? ['+', v] : [v])), '=', o.ret * 2] : har ? [har, '+', o.ret, '=', o.n * 4] : [...Array(o.n).fill(4).flatMap((v, i) => (i ? ['+', v] : [v])), '=', o.n * 4], this.X, 150, { k: o.form && o.ret > 3 ? 0.72 : 1 })); await this.wait(1.4); for (const k of this.kis) { k.update = undefined; k.lift = 0; }
  }
  /** Fisk og kiks bliver spist, og garnet leges der med. */
  private async spis() { await this.wait(0.3); const garn = this.hvad === 'garn'; this.visTal = false; for (const t of this.ting) { t.enabled = false; t.drag = undefined; if (t.hos < 0) continue; const k = this.kis[t.hos], p = rand(0.35); void this.wait(p).then(async () => { if (garn) { await t.leap(this, t.x + rand(30, -30), t.y, 0.4, 120); return; } await t.leap(this, k.x, k.y - 78, 0.3, 40); k.gab = this.t + 0.5; void this.tween(t as Node, { scale: 0 }, 0.12); }); } if (garn) sfx.boing(); else void this.wait(0.35).then(() => sfx.munch()); await this.wait(0.95); fx.hearts(this.X, this.Yk - 120, 4); }
  private ryd() {
    this.tilstand = 'ro'; this.wake = null; this.taeller.ryd(); this.brik.vaek(); this.laage = []; for (const t of this.ting) { t.enabled = false; t.drag = undefined; void this.tween(t as Node, { scale: 0 }, 0.2).then(() => { t.dead = true; }); } this.ting = []; for (const n of [...this.tal, ...this.ekstra]) vaek(this, n); this.tal = []; this.ekstra = []; this.fadNode = null;
    for (const [i, k] of this.kis.entries()) { k.enabled = false; k.tag = ''; void hop(this, k, { x: this.w + 140, y: k.y }, i * 0.05).then(() => { k.dead = true; }); } this.kis = [];
  }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const b = this.brik.bot(); if (b) return b; if (this.valgene.length) { const n = this.valgene[0]; return n.scale > 0.9 ? { tap: { x: n.x, y: n.y } } : null; }
    if ((this.tilstand !== 'del' && this.tilstand !== 'flyt') || this.ting.some((t) => t.travl)) return null; const q = this.o.q, l = this.kis.map((_, i) => this.hos(i).length), T = (i: number): Pt => ({ x: this.kx(i), y: this.Yt - 40 }), til = l.findIndex((v) => v < q), fra = l.findIndex((v) => v > q), f = this.hos(-1).at(-1);
    if (f?.drag && til >= 0) return { drag: [{ x: f.x, y: f.y }, T(til)], wrong: { drag: [{ x: f.x, y: f.y }, T(l.indexOf(Math.max(...l)))] } };
    const t = fra >= 0 ? this.hos(fra).at(-1) : null; return t?.drag && til >= 0 ? { drag: [{ x: t.x, y: t.y }, T(til)] } : null;
  }
}

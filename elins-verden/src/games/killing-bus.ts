import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, tone, type Line } from '../engine/audio';
import { PAL, blinkAt, box, circle, clay, eyes, fill, line, shadow, sprite } from '../art/kit';
import { FIGS } from '../art/figures';
import { BUS, BUSFARVER, LANGS, busDoer, busHimmel, busHjul, busInde, busKrop, busTag, busVej, gardin, klokke, langs, lastbil, rude, stopskilt } from '../art/killing';
import { clamp, ease, pick, rand, sample, shuffle } from '../engine/util';
import { lin } from '../art/envs';
import { icon } from '../art/icons';
import { nyt, opgave, type Typer } from '../store';
import { num, type WordId } from '../words';
import { digits, fives, plate, quiet, treatOf } from './tal';
import { FUR, kitten, mjav } from './killing';
import { Brikker, Taeller, bud, frisk, stykke, vaek } from './tal-ting';
import { hop, kig, mis, type Mis } from './killing-mis';
import { DrypTur } from './dryptur';

// ---- Opgaverne ----
export type Slags = 'paa' | 'af' | 'fyld' | 'skift' | 'tostop' | 'skjult' | 'styr' | 'foer' | 'trestop';
export const TYPER: Typer<Slags> = { paa: [1, 3], af: [1, 4], fyld: [1, 5], skift: [3, 6], tostop: [4, 7], skjult: [4, 8], styr: [5, 8], foer: [6, 8], trestop: [7, 8] };
/** trin: hvert stop har en eller to ændringer, fx [[-2, 3], [1]]. valg er tom, når barnet selv fylder bussen. */
export interface Opg { k: Slags; start: number; trin: number[][]; slut: number; ret: number; valg: number[]; maal: number }
const heltal = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)), fortegn = () => (Math.random() < 0.5 ? 1 : -1);
export function lav(k: Slags, lv: number): Opg {
  const top = lv < 2 ? 5 : lv < 3 ? 8 : 10, m = lv < 2 ? 2 : lv < 4 ? 3 : lv < 7 ? 4 : 5, valg = (ret: number, l: number[]) => bud(ret, l, lv < 3 ? 3 : 4, 10);
  if (k === 'fyld') { const maal = lv < 3 ? 5 : 10, start = frisk('bus.fyld', lv < 2 ? 2 : lv < 3 ? 1 : lv < 4 ? 5 : 2, maal - (lv < 2 ? 1 : 2)), ret = maal - start; return { k, start, trin: [[ret]], slut: maal, ret, maal, valg: lv < 3 ? [] : valg(ret, [ret + 1, ret - 1, start]) }; }
  if (k === 'styr') for (;;) { const maal = frisk('bus.styr', 4, 10), foer = lv < 7 ? [] : [[fortegn() * heltal(1, 3)]], start = heltal(2, 9), nu = start + (foer[0]?.[0] ?? 0), d = maal - nu; if (nu < 1 || nu > 10 || !d || Math.abs(d) > (lv < 6 ? 3 : 4) || (lv < 6 && d < 0) || start === maal) continue; return { k, start, trin: foer, slut: maal, ret: maal, valg: [], maal }; }
  for (;;) {
    const s = k === 'af' ? heltal(lv < 2 ? 3 : 5, top) : heltal(lv < 2 ? 1 : k === 'paa' ? 3 : 2, top - 1), n = () => heltal(1, m);
    let trin: number[][];
    if (k === 'paa') trin = [[n()]]; else if (k === 'af') trin = [[-n()]]; else if (k === 'skift') trin = [[-n(), n()]]; else if (k === 'skjult') trin = [[(lv > 5 ? fortegn() : 1) * heltal(2, m + 1)]];
    else if (k === 'foer') trin = lv > 7 ? [[-n(), n()]] : [[fortegn() * n()]]; else if (k === 'tostop') trin = lv < 6 ? [[fortegn() * n()], [fortegn() * n()]] : shuffle([[fortegn() * n()], [-n(), n()]]); else trin = lv > 7 ? shuffle([[-n(), n()], [fortegn() * n()], [fortegn() * n()]]) : [[fortegn() * n()], [fortegn() * n()], [fortegn() * n()]];
    let nu = s; const alle = trin.flat(), midt = alle.map((d) => (nu += d)); if (midt.some((v) => v < 0 || v > top) || nu < 1 || nu === s || (k !== 'paa' && k !== 'af' && midt.some((v) => v < 1))) continue;
    if (alle.length > 1 && alle.some((d, i) => i && d === -alle[i - 1])) continue; // to, der ophæver hinanden, er for nemt
    const ret = k === 'skjult' ? Math.abs(alle[0]) : k === 'foer' ? s : nu, sidst = alle[alle.length - 1]; if (nyt('bus.' + k, [0, 1, 2].map((i) => (i ? 'x' + i : ret + ':' + s))) !== ret + ':' + s && Math.random() < 0.8) continue;
    return { k, start: s, trin, slut: nu, ret, maal: 0, valg: valg(ret, k === 'skjult' ? [nu, s, ret + 1] : k === 'foer' ? [nu, nu + sidst, s + 1] : [nu - sidst, nu - 2 * sidst, s, nu + 1].filter((v) => v !== nu)) };
  }
}

interface Pl { f: number; t0: number; glad: number; seed: number }
const MAAL: WordId[] = ['sol', 'fisk', 'blomst', 'is', 'hus', 'ballon', 'sko', 'aeble', 'gris', 'krone'];
/** Killingebussen: hovedregning i led. Ruderne er en tier, gardinerne går ned, og til sidst ryger taget af, så der kan tælles. */
export class Bus extends Game {
  id = 'killing' as const; rounds = 5; maxLevel = 8; canTurn = true;
  private lv = 1; private o!: Opg; private pl: (Pl | null)[] = Array(10).fill(null); private g = { k: 0 }; private nede = { k: 0 }; private tag = { k: 0 }; private doer = { k: 0 }; private dx = { v: -1400 }; private sx = { v: 0 }; private fart = 0; private fx0 = 0; private himmel = 0; private stop = 0;
  private c = BUSFARVER[0]; private skilt: number | '?' | null = null; private brik = new Brikker(this); private taeller = new Taeller(this); private tur: DrypTur | null = null; private furs: number[] = []; private node!: Node; private svup = 0;
  private flok: Mis[] = []; private styrer = false; private wake: (() => void) | null = null; private check: Node | null = null; private ring: Node | null = null; private ekstra: Node[] = []; private hej: Line[] = []; private maal: WordId[] = []; private auto = 0;
  private get S() { return Math.min(1.06, (this.w - 286) / 790); } private get P(): Pt { return { x: (this.w + 208) / 2, y: this.h * 0.845 }; }
  private b(x: number, y: number): Pt { return { x: this.P.x + x * this.S, y: this.P.y + y * this.S }; }
  private plads(i: number) { const r = rude(i); return this.b(r.x, r.y + 62); }
  private get inde() { return this.pl.filter(Boolean).length; }
  private get fortov() { return this.h * 0.968; }

  setup() {
    this.rounds = this.level > 5 ? 4 : 5; this.c = BUSFARVER[+nyt('bus.farve', ['0', '1', '2', '3', '4'])]; this.maal = shuffle(MAAL);
    this.add((g) => this.verden(g), { z: 2 });
    this.node = this.add((g) => this.tegnBus(g), { x: 0, y: 0, z: 10, hitW: 780, hitH: 380, tag: 'bus' }); this.node.bag = true; this.node.update = () => { this.node.x = this.P.x + this.dx.v; this.node.y = this.P.y; this.node.hitY = -200; };
    this.node.onDown = () => { const f = this.finger!, x = (f.x - this.P.x) / this.S, y = (f.y - this.P.y) / this.S; if (x > 300) { sfx.toot(); this.node.poke(5); return; } const i = this.pl.findIndex((_, j) => Math.abs(rude(j).x - x) < 56 && Math.abs(rude(j).y - y) < 56); if (i < 0) { this.svup = this.t + 0.4; sfx.boing(); return; } if (this.g.k > 0.5) { mjav(rand(1.5, 1.1), 0.12); this.node.poke(3); return; } const q = this.pl[i]; if (q) { q.glad = this.t + 0.9; mjav(rand(1.3, 0.85), 0.16); fx.sparkle(f.x, f.y - 20, '#ffcb3a', 5, 150); } };
  }
  drawBack(g: G) { const a = Math.floor(this.himmel), f = this.himmel - a, S = (k: number) => { g.save(); g.translate(this.w / 2, this.h / 2); sprite(g, 'bus-himmel' + k, this.w, this.h, (q) => { q.translate(-this.w / 2, -this.h / 2); busHimmel(q, this.w, this.h, k); }, 0.6); g.restore(); }; S(a); if (f > 0.01) { g.save(); g.globalAlpha *= f; S(a + 1); g.restore(); } }
  /** Bakker, huse og stoppested ruller forbi i hver sin fart. */
  private verden(g: G) {
    const { w, h } = this, y = this.P.y, sx = this.sx.v; for (const [k, c, yy, r] of [[0.18, '#b9dcd0', 220, 330], [0.34, '#9fd6a4', 168, 260]] as const) { const D = r * 1.5; for (let j = Math.floor((sx * k) / D) - 1; j * D - sx * k < w + r; j++) { g.save(); g.translate(j * D - sx * k, y - yy + 120); sprite(g, 'bus-bakke' + c, r * 2 + 20, 300, (q) => { q.beginPath(); q.ellipse(0, 40, r, 130 + (r % 7) * 6, 0, 0, 7); q.fillStyle = c; q.fill(); }, 0.5); g.restore(); } }
    g.save(); g.translate(0, h * 0.75); sprite(g, 'bus-tom', 2, 2, () => {}); g.restore(); g.save(); g.translate(w / 2, h / 2); sprite(g, 'bus-vej', w, h, (q) => { q.translate(-w / 2, -h / 2); busVej(q, w, h, y); }); g.restore();
    const D = 300, k = 0.72; for (let j = Math.floor((sx * k) / D) - 1; j * D - sx * k < w + 200; j++) { g.save(); g.translate(j * D - sx * k + 60, y - 88 - (((j * 7) % 3) + 3) % 3 * 6 - 0); g.translate(0, -20); g.scale(0.92, 0.92); langs(g, ((j * 5) % LANGS + LANGS) % LANGS); g.restore(); }
    for (let x = -(sx % 150); x < w; x += 150) { fill(g, box(x, y - 2, 74, 8, 4), 'rgba(255,250,240,.75)'); line(g, 'rgba(120,100,130,.22)', 3, (q) => { q.moveTo(x + 40, y + 48); q.lineTo(x + 20, h); }); }
    const s0 = Math.round(sx / 1300); for (const s of [s0 - 1, s0, s0 + 1]) { const x = this.b(BUS.w / 2 + 4, 0).x + s * 1300 - sx; if (x < -100 || x > w + 100) continue; const m = this.maal[((s % this.maal.length) + this.maal.length) % this.maal.length]; g.save(); g.translate(x, y - 38); stopskilt(g, (q) => icon(q, m), m); g.restore(); }
    if (this.himmel > 3) { g.save(); g.globalAlpha *= (this.himmel - 3) * 0.34; g.fillStyle = lin(g, h * 0.36, h, 'rgba(43,37,96,0)', '#2b2560', '#2b2560', '#2b2560', '#2b2560'); g.fillRect(0, h * 0.36, w, h); g.restore(); }
  }
  private tegnBus(g: G) {
    const S = this.S, sv = this.svup > this.t ? Math.sin((this.svup - this.t) * 26) * 6 * (this.svup - this.t) * 2.5 : 0, bob = Math.abs(this.fart) > 40 ? Math.sin(this.t * 21) * 2.2 : Math.sin(this.t * 3) * 0.7; g.scale(S, S); shadow(g, 0, 0, 400, 0.3); g.save(); g.translate(0, bob + sv); g.save(); g.translate(0, -194); busInde(g); g.restore();
    this.pl.forEach((q, i) => { const { x, y } = rude(i); if (q && this.g.k < 0.98) { const e = ease.back(clamp((this.t - q.t0) / 0.28)); g.save(); g.beginPath(); g.rect(x - 48, y - 60 - (this.tag.k > 0.5 && i < 5 ? 40 : 0), 96, 108 + (this.tag.k > 0.5 && i < 5 ? 40 : 0)); g.clip(); g.translate(x, y + 62 + (1 - e) * 70 - (q.glad > this.t ? Math.abs(Math.sin((q.glad - this.t) * 8)) * 7 : 0)); g.scale(0.62, 0.62); const p = this.plads(i); kitten(g, q.f, { t: this.t, seed: q.seed, look: kig(this, { x: p.x, y: p.y, seed: q.seed }), happy: q.glad > this.t, open: clamp((q.glad - this.t) * 2) }); g.restore(); } gardin(g, i, clamp(this.g.k * 1.5 - (i % 5) * 0.1) || (i > 4 ? this.nede.k : 0)); });
    // Chaufføren
    g.save(); g.beginPath(); g.rect(322, -196, 60, 74); g.clip(); g.translate(346, -74); g.scale(0.62, 0.62); FIGS.hund.draw(g, { t: this.t, seed: 3, sit: true, look: { x: 0.8, y: 0.2 } } as never); g.restore();
    g.save(); g.translate(0, -190); busKrop(g, this.c); g.restore(); busDoer(g, this.c, this.doer.k);
    // Skiltet med tallet
    g.save(); g.translate(272, -288); clay(g, box(-54, -48, 108, 98, 20), '#51466b', -48, 50, 5); fill(g, box(-44, -39, 88, 80, 13), '#fffaf0'); const v = this.skilt; if (typeof v === 'number') { digits(g, v, 0, -12, 46); fives(g, v, 0, 22, v > 5 ? 5 : 6, PAL.orange); } else if (v) digits(g, '?', 0, 0, 58 + Math.sin(this.t * 4) * 3, PAL.orange); else { g.translate(0, 8); g.scale(0.5, 0.5); const p = FUR[(this.furs[0] ?? 0) % 12]; fill(g, circle(0, 0, 40), p.c); eyes(g, 0, -4, 40, 9, { blink: blinkAt(this.t) }); } g.restore();
    const u = this.tag.k; if (u < 0.99) { g.save(); g.translate(-20 + u * 60, -356 - u * 330); g.rotate(-u * 0.5); g.globalAlpha *= clamp((1 - u) * 3); busTag(g, this.c); g.restore(); }
    g.restore(); for (const x of [-236, 160]) busHjul(g, x, (this.sx.v + this.dx.v) / 48);
  }

  update(dt: number) { const x = this.sx.v + this.dx.v; this.fart = (x - this.fx0) / Math.max(dt, 0.001); this.fx0 = x; if (Math.abs(this.fart) > 120 && Math.random() < dt * 9) { const p = this.b(-400, -50); fx.puff(p.x + this.dx.v, p.y, '#f5effa', 1); hiss(300, { dur: 0.07, vol: 0.08 }); tone(rand(82, 70), { type: 'triangle', dur: 0.09, vol: 0.14 }); } if (this.auto && this.styrer && this.inde === this.auto && !this.drags.size) this.wake?.(); }
  // ---- Bussen ----
  private async rul(k: number, dur = 0.35) { if (Math.abs(this.g.k - k) < 0.01) return; tone(k ? 700 : 300, { to: k ? 300 : 900, dur, vol: 0.14 }); await this.tween(this.g, { k }, dur, ease.inOut); }
  private async taget(k: number) { if (Math.abs(this.tag.k - k) < 0.01) return; if (k) { sfx.pop(); sfx.whoosh(); this.svup = this.t + 0.4; } await this.tween(this.tag, { k }, 0.45, k ? ease.out : ease.in); if (!k) { sfx.snap(); this.svup = this.t + 0.3; } }
  private aabnDoer(k: number) { if (Math.abs(this.doer.k - k) < 0.01) return Promise.resolve(); hiss(k ? 2400 : 1500, { to: k ? 900 : 2600, dur: 0.22, vol: 0.18 }); return this.tween(this.doer, { k }, 0.22, ease.out); }
  private async koer() { this.stop++; sfx.toot(); for (const k of this.flok) void hop(this, k, { x: -120, y: k.y }); await this.tween(this.sx, { v: this.stop * 1300 }, 1.7, ease.inOut); sfx.creak(); this.svup = this.t + 0.3; }
  private pels() { const brugt = [...this.pl.filter(Boolean).map((p) => p!.f), ...this.flok.map((k) => k.f)]; return pick(FUR.map((_, i) => i).filter((i) => !brugt.includes(i))) ?? 0; }
  private saet(i: number, f: number) { this.pl[i] = { f, t0: this.t, glad: this.t + 0.4, seed: rand(9) }; }
  private fri() { return this.pl.findIndex((p) => !p); }
  /** Fra fortovet op gennem det åbne tag og ned på en plads. */
  private async ned(k: Mis, i: number, dur = 0.5) { k.enabled = false; k.drag = undefined; k.tag = ''; const p = this.plads(i); k.z = 30; const s = k as Node; void this.tween(s, { scale: 0.62 * this.S }, dur); await k.leap(this, p.x, p.y, dur, 150, true); k.dead = true; this.saet(i, k.f); this.node.poke(3); sfx.snap(); }
  /** Én hopper ud på fortovet. top = gennem taget, ellers gennem døren. */
  private springUd(i: number, top: boolean) { const q = this.pl[i]!, p = top ? this.plads(i) : this.b(BUS.doer - 2, -52); this.pl[i] = null; const k = mis(this, q.f, p, (top ? 0.62 : 0.56) * this.S); k.z = 30; return k; }
  private async stigAf(n: number, tempo: number) {
    await this.aabnDoer(1); for (let j = 0; j < n; j++) { let i = 9; while (i >= 0 && !this.pl[i]) i--; if (i < 0) break; const k = this.springUd(i, false); k.enabled = false; void this.tween(k as Node, { scale: 0.66 }, 0.3); bell(784 * 0.94 ** j, 0.14, 0, 0.4); mjav(rand(1.2, 0.9), 0.1); void k.leap(this, this.b(BUS.doer - 60 + rand(30, -30), 0).x, this.fortov, 0.34, 60).then(() => hop(this, k, { x: this.w + 120, y: this.fortov })).then(() => { k.dead = true; }); await this.wait(tempo); }
    await this.wait(0.35); void this.aabnDoer(0);
  }
  /** n killinger venter på fortovet, så barnet kan se dem, før de stiger på. */
  private stil(n: number, x1 = this.b(BUS.doer - 60, 0).x) { const d = Math.min(92, (x1 - 262) / Math.max(1, n - 1)), l = Array.from({ length: n }, (_, j) => { const k = mis(this, this.pels(), { x: this.w + 80 + j * 30, y: this.fortov }, 0.66); k.enabled = false; this.flok.push(k); void hop(this, k, (k.hjem = { x: x1 - j * d, y: this.fortov }), j * 0.05).then(() => { k.enabled = true; }); return k; }); return l; }
  private async stigPaa(l: Mis[], tempo: number) {
    await this.aabnDoer(1); for (const [j, k] of l.entries()) { this.flok = this.flok.filter((q) => q !== k); void this.indAdDoeren(k); bell(784 * 1.06 ** j, 0.14, 0, 0.4); await this.wait(tempo); } await this.wait(0.45); void this.aabnDoer(0);
  }
  private async indAdDoeren(k: Mis) { k.enabled = false; k.drag = undefined; k.tag = ''; const i = this.fri(); if (i >= 0) { this.saet(i, k.f); this.pl[i]!.t0 = this.t + 0.4; } const p = this.b(BUS.doer - 2, -54); k.z = 30; void this.tween(k as Node, { scale: 0.56 * this.S }, 0.36); await k.leap(this, p.x, p.y, 0.36, 60); this.node.poke(3); await this.tween(k as Node, { alpha: 0 }, 0.12); k.dead = true; }
  private async fyldOp(n: number) { await this.taget(1); await Promise.all(Array.from({ length: n }, async (_, i) => { await this.wait(0.02 + i * 0.09); const f = this.furs[i], k = mis(this, f, { x: this.plads(i).x + rand(120, -120), y: this.h + 130 }, 0.66); await this.ned(k, i, 0.55); })); }
  private taelPladser(l: number[], hurtig = false) { return this.taeller.op(l.map((i) => ({ p: () => { const p = this.plads(i); return { x: p.x, y: p.y - 14 }; }, ved: () => { const q = this.pl[i]; if (q) { q.glad = this.t + 0.6; q.t0 = Math.min(q.t0, this.t - 1); } } })), { hurtig, s: 0.62 }); }
  private get optaget() { return this.pl.flatMap((p, i) => (p ? [i] : [])); }

  // ---- Runderne ----
  async intro() { this.hej = ['bus.velkommen']; }
  private stiller(...l: Line[]) { void this.ask(...this.hej, ...l); this.hej = []; this.prompt = l; }
  private aften(i: number) { void this.tween(this as unknown as { himmel: number }, { himmel: Math.min(4, Math.round((i * 4) / (this.rounds - 1))) }, 1.6); }
  async round(i: number) {
    this.lv = this.level; this.treat = treatOf(['bus', 'kat', 'fisk', 'sol', 'blomst', 'is', 'ballon']); this.hint = () => { const m = this.bot(); return !m ? null : 'tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null; };
    this.aften(i); await quiet(this); const k: Slags = this.turn ? (this.lv < 3 ? 'paa' : 'skift') : opgave('killing.bus', TYPER, this.lv), o = (this.o = lav(k, this.turn ? clamp(this.lv, 1, 6) : this.lv)), hemmelig = k === 'foer'; this.furs = sample(FUR.map((_, j) => j), 10); this.skilt = hemmelig ? '?' : null;
    if (hemmelig) { await Promise.all([this.taget(0), this.rul(1)]); for (let j = 0; j < o.start; j++) this.saet(j, this.furs[j]); }
    if (this.dx.v) { sfx.toot(); await this.tween(this.dx, { v: 0 }, 1.5, ease.out); this.svup = this.t + 0.3; } else if (i) await this.koer();
    if (!hemmelig) { await this.fyldOp(o.start); this.skilt = o.start; }
    const tempo = this.lv < 3 ? 0.55 : this.lv < 6 ? 0.42 : 0.34;
    void this.tween(this.nede, { k: o.maal === 5 && k === 'fyld' ? 1 : 0 }, 0.4); if (!o.valg.length) await this.styr(o, tempo);
    else {
      if (k !== 'fyld') { this.stiller(...(hemmelig ? [] : ([num(o.start), 'killing.alle'] as Line[]))); if (!hemmelig) { await this.wait(0.7); await quiet(this); await this.taget(0); await this.rul(1); } }
      else if (this.lv > 3) { this.stiller(num(o.start), 'killing.alle'); await this.wait(0.9); await quiet(this); await this.taget(0); await this.rul(1); }
      if (k === 'skjult') await this.bagLastbilen(o); else if (k !== 'fyld') for (const [j, trin] of o.trin.entries()) { if (j) await this.koer(); await this.etStop(trin, tempo, j); }
      const sp: Line = k === 'fyld' ? 'bus.mangler' : k === 'skjult' ? (o.trin[0][0] > 0 ? 'bus.stegpaa' : 'bus.stegaf') : hemmelig ? 'bus.foer' : 'bus.nu'; if (k !== 'skjult' && k !== 'fyld' && !hemmelig) this.skilt = '?'; else if (hemmelig) { await quiet(this); this.skilt = o.slut; await Promise.all([this.rul(0), this.taget(1)]); await this.wait(0.2); await this.taelPladser(this.optaget, true); this.taeller.ryd(); }
      if (this.turn) await this.dryps(o); else { await quiet(this); this.stiller(...(k === 'skjult' ? ([num(o.slut), 'killing.alle', sp] as Line[]) : [sp])); await this.brik.spoerg(o.ret, o.valg, { x: (this.w + 190) / 2, y: 166, s: 0.92, dx: 156, snor: true, prik: this.lv < 6, fejl: () => ['killing.var'], vis: () => this.vis(o) }); }
      await this.vis(o, true);
    }
    await this.slut(o); await this.wait(0.35);
  }
  /** Ét stop: nogle af, nogle på. De, der skal på, står og venter fra begyndelsen. */
  private async etStop(trin: number[], tempo: number, nr: number) {
    const paa = trin.find((d) => d > 0) ?? 0, l = paa ? this.stil(paa) : []; let foerst = true; if (paa) await this.wait(0.45);
    for (const d of trin) { await quiet(this); void say(d > 0 ? (foerst && !nr ? 'bus.paa' : 'bus.flere') : foerst && !nr ? 'bus.af' : 'bus.nogleaf'); foerst = false; await this.wait(0.35); if (d > 0) await this.stigPaa(l, tempo); else await this.stigAf(-d, tempo); await this.wait(0.2); }
  }
  /** En lastbil holder foran døren imens, så man skal regne ud, hvor mange det var. Lyden røber det heller ikke. */
  private async bagLastbilen(o: Opg) {
    const P = this.b(BUS.doer - 10, 74), b = { x: this.w + 320 }, n = this.add((g) => { g.scale(this.S * 1.05, this.S * 1.05); lastbil(g, b.x / 40); }, { x: b.x, y: P.y, z: 45, hitW: 330, hitH: 260, hitY: -140, tag: 'lastbil' }); n.update = () => { n.x = b.x; }; n.onDown = () => { sfx.toot(); n.poke(7); }; this.ekstra.push(n);
    const d = o.trin[0][0]; if (d > 0) { const l = this.stil(3, this.w + 200); void l; } await this.tween(b, { x: P.x }, 1.0, ease.out); void say(d > 0 ? 'bus.paa' : 'bus.af'); for (const k of this.flok) k.dead = true; this.flok = []; await this.aabnDoer(1);
    for (let j = 0; j < 4; j++) { mjav(rand(1.4, 0.9), 0.14); n.poke(4); fx.puff(P.x + rand(90, -90), P.y - 250 * this.S, '#fff6e6', 2); await this.wait(0.3); }
    if (d > 0) for (let j = 0; j < d; j++) this.saet(this.fri(), this.pels()); else for (let j = 0; j < -d; j++) this.pl[this.optaget.at(-1)!] = null; void this.aabnDoer(0); this.skilt = o.slut; bell(1046, 0.25); await quiet(this); sfx.toot(); void this.tween(b, { x: -400 }, 1.3, ease.in).then(() => { n.dead = true; }); await this.wait(0.9);
  }
  /** Gardinerne op og taget af. Ved første fejl tælles der efter, og det bliver stående, så barnet kan se det. */
  private async vis(o: Opg, faerdig = false) {
    if (faerdig && this.mistakes && o.k !== 'fyld') { this.taeller.ryd(); return; }
    await Promise.all([this.rul(0, 0.45), this.taget(1)]); const l = this.optaget;
    if (o.k === 'fyld') { const tomme = Array.from({ length: 10 }, (_, i) => i).filter((i) => !this.pl[i]); if (!faerdig) { await this.taelPladser(tomme); return; } this.taeller.ryd(); const n = tomme.length; await Promise.all(tomme.map(async (i, j) => { await this.wait(0.02 + j * 0.1); const k = mis(this, this.pels(), { x: this.plads(i).x + rand(100, -100), y: this.h + 130 }, 0.66); await this.ned(k, i, 0.5); })); void n; this.skilt = 10; return; }
    if (o.k === 'skjult') { const d = o.trin[0][0]; await this.taelPladser(d > 0 ? l.slice(o.start) : Array.from({ length: -d }, (_, j) => o.slut + j), faerdig && Math.abs(d) > 4); if (faerdig) this.taeller.ryd(); return; }
    if (o.k === 'foer') { // Spol tilbage: de sidste ud igen, og de, der gik, kommer ind igen
      for (const d of o.trin.flat().reverse()) if (d > 0) { for (let j = 0; j < d; j++) { const i = this.optaget.at(-1)!, k = this.springUd(i, true); k.enabled = false; void this.tween(k as Node, { scale: 0.66 }, 0.4); void k.leap(this, this.w - 60 - j * 80, this.fortov, 0.5, 130, true).then(() => { k.glad = this.t + 2; }); this.flok.push(k); await this.wait(0.14); } await this.wait(0.4); } else await Promise.all(Array.from({ length: -d }, async (_, j) => { await this.wait(0.02 + j * 0.12); const i = this.fri(); this.pl[i] = null; const k = mis(this, this.pels(), { x: this.w + 60, y: this.fortov }, 0.66), maal = this.inde + j; await this.ned(k, Math.min(9, maal), 0.5); }));
      this.skilt = this.inde; await this.taelPladser(this.optaget, faerdig && o.start > 5); if (faerdig) this.taeller.ryd(); return; }
    this.skilt = o.slut; await this.taelPladser(l, faerdig && l.length > 5);
  }
  private async slut(o: Opg) {
    this.brik.vaek(); const led = o.k === 'styr' ? [...o.trin.flat(), o.slut - o.start - o.trin.flat().reduce((a, c) => a + c, 0)] : o.trin.flat(), dele: (number | string)[] = [o.start]; for (const d of led) if (d) dele.push(d > 0 ? '+' : '−', Math.abs(d)); dele.push('=', o.slut);
    const W = dele.reduce<number>((a, d) => a + (typeof d === 'number' ? 96 : 58), 44); this.making = { k: 'kurv', furs: this.pl.flatMap((p) => (p ? [p.f] : [])) }; this.ekstra.push(stykke(this, dele, (this.w + 190) / 2, 150, { k: Math.min(1, (this.w - 340) / W) })); for (const q of this.pl) if (q) q.glad = this.t + 2.6; await this.wait(0.4 + dele.length * 0.2); await quiet(this);
    if (dele.length === 5 && dele[1] === '+') await this.after(say(num(o.start), 'tal.og', num(led[0]), 'tal.er', num(o.slut))); else await this.after(say(num(o.k === 'foer' ? o.start : o.slut), 'killing.alle')); this.taeller.ryd(); sfx.toot(); void this.cheer(); await this.wait(0.5);
    // Alle ud: de popper op gennem taget og smutter
    for (const i of this.optaget) { const k = this.springUd(i, true); k.enabled = false; k.glad = this.t + 3; void this.tween(k as Node, { scale: 0.66 }, 0.4); void k.leap(this, clamp(k.x + rand(130, -90), 250, this.w - 40), this.fortov, 0.55, 170, true).then(() => hop(this, k, { x: this.w + 130, y: this.fortov })).then(() => { k.dead = true; }); if (i % 2) sfx.pop(); await this.wait(0.06); }
    for (const k of this.flok) { k.enabled = false; k.drag = undefined; void hop(this, k, { x: this.w + 130, y: this.fortov }).then(() => { k.dead = true; }); } this.flok = []; this.pl = Array(10).fill(null); for (const n of this.ekstra) vaek(this, n); this.ekstra = []; await quiet(this); this.skilt = null;
  }
  /** Dryp siger et tal, og barnet dømmer. Bagefter tælles der under alle omstændigheder. */
  private async dryps(o: Opg) {
    await quiet(this); this.hej = []; this.prompt = ['tur.nu']; await this.after(say('tur.nu')); this.dryp.react('point', 1.6); const ok = Math.random() < 0.34, v = ok ? o.ret : pick(o.valg.filter((q) => q !== o.ret)), x = (this.w + 190) / 2, n = this.add((g) => plate(g, v, PAL.blue, true), { x: x - 215, y: 152, z: 60, scale: 0 }); this.ekstra.push(n); void this.tween(n, { scale: 1 }, 0.3, ease.back); await this.after(say(num(v)));
    this.tur = new DrypTur(this, ok); await this.tur.judge(x + 90, 152); this.tur = null; this.stiller('bus.nu'); vaek(this, n); this.ekstra = this.ekstra.filter((q) => q !== n);
  }

  // ---- Barnet bestemmer, hvem der skal på og af ----
  private async styr(o: Opg, tempo: number) {
    const fyld = o.k === 'fyld'; if (!fyld) { this.stiller(num(o.start), 'killing.alle'); await this.wait(0.9); await quiet(this); if (this.lv > 5) { await this.taget(0); await this.rul(1); } for (const t of o.trin) await this.etStop(t, tempo, 0); }
    const n = Math.min(6, Math.max(2, o.maal - this.inde) + (fyld ? 1 : 2)); this.stil(n, this.w - 150); this.auto = fyld ? o.maal : 0; this.stiller(...((fyld ? ['bus.fyld'] : this.lv > 5 ? ['bus.styr', 'bus.klokke'] : ['bus.styr']) as Line[])); if (!fyld) this.skilt = this.lv > 5 ? '?' : null; const x = (this.w + 190) / 2;
    if (!fyld) {
      const m = this.add((g) => { line(g, '#c98a55', 4, (q) => { q.moveTo(-34, -66); q.lineTo(0, -106); q.lineTo(34, -66); }); plate(g, o.maal, PAL.orange, true); }, { x, y: -140, z: 60, tag: 'maal' }); void this.tween(m, { y: 152 }, 0.45, ease.back); this.ekstra.push(m);
      const c = (this.check = this.button('check', PAL.green, x + 170, 152, () => { if (this.styrer) this.wake?.(); }, 1.15)); c.scale = 0; void this.tween(c, { scale: 1.15 }, 0.35, ease.back, 0.3);
      const r = (this.ring = this.add((g) => { g.rotate(Math.sin(this.t * 2) * 0.04); klokke(g); }, { x: x - 170, y: 152, z: 60, scale: 0, hitW: 124, hitH: 124, tag: 'klokke' })); void this.tween(r, { scale: 1 }, 0.35, ease.back, 0.2); r.onDown = () => { sfx.ding(); r.poke(9); void this.ringAf(); };
    }
    await this.wait(0.7); for (const k of this.flok) this.vent(k); this.styrer = true; this.idle = 0;
    for (;;) {
      await new Promise<void>((r) => { this.wake = r; }); this.wake = null; if (this.flok.some((k) => k.lift > 4)) await this.wait(0.4); this.styrer = false; if (fyld) await this.wait(0.55); const d = this.inde - o.maal; if (!d) break;
      if (fyld) { this.styrer = true; continue; }
      this.wrong(d > 0 ? 'bus.formange' : 'bus.forfaa'); await Promise.all([this.rul(0, 0.45), this.taget(1)]); await quiet(this); await this.taelPladser(this.optaget); this.skilt = this.inde; if (this.mistakes > 1) { void say(num(o.maal)); } this.stiller('bus.styr'); this.styrer = true; this.idle = 0; void this.wait(1.2).then(() => this.taeller.ryd());
    }
    this.auto = 0; for (const k of this.flok) k.drag = undefined; const p = this.check ? { x: this.check.x, y: this.check.y } : this.b(0, -230); this.right(p.x, p.y); await Promise.all([this.rul(0, 0.45), this.taget(1)]); this.skilt = o.maal; if (this.check) vaek(this, this.check); if (this.ring) vaek(this, this.ring); this.check = this.ring = null; for (const e of this.ekstra) vaek(this, e); this.ekstra = []; await this.taelPladser(this.optaget, o.maal > 5);
  }
  private vent(k: Mis) { k.enabled = true; k.drag = { home: { ...k.hjem, scale: 0.66 }, targets: () => { const p = this.b(0, -200); return [{ x: p.x, y: p.y, r: 330 }]; }, accepts: () => this.styrer && this.inde < (this.auto || 10), onPick: () => { k.gab = this.t + 0.5; mjav(1.1, 0.14); }, onAccept: () => this.op2(k) }; }
  private op2(k: Mis) {
    if (!this.styrer || !this.flok.includes(k)) return; const i = this.auto && this.inde >= this.auto ? -1 : this.fri(); if (i < 0) { mjav(0.8, 0.1); return; } this.selected = null; this.idle = 0; this.flok = this.flok.filter((q) => q !== k); this.taeller.ryd(); if (this.g.k < 0.5 && this.tag.k < 0.5) void this.taget(1); if (typeof this.skilt === 'number' && !this.auto) this.skilt = null;
    if (this.g.k > 0.5) { void this.aabnDoer(1); void this.indAdDoeren(k).then(() => { if (this.styrer) void this.aabnDoer(0); }); } else { this.pl[i] = { f: k.f, t0: this.t + 9, glad: 0, seed: 0 }; void this.ned(k, i, 0.42); }
    this.fyldFlok();
  }
  /** Der er altid nogen at tage af. */
  private fyldFlok() { if (this.auto || this.flok.length > 1 || !this.styrer) return; for (const x of [this.w - 150, this.w - 250]) { if (this.flok.some((k) => Math.abs(k.hjem.x - x) < 60)) continue; const k = mis(this, this.pels(), { x: this.w + 80, y: this.fortov }, 0.66); k.enabled = false; k.hjem = { x, y: this.fortov }; this.flok.push(k); void hop(this, k, k.hjem).then(() => { if (this.flok.includes(k)) this.vent(k); }); } }
  private async ringAf() {
    if (!this.styrer) return; const i = this.optaget.filter((j) => this.pl[j]!.t0 <= this.t + 0.5).at(-1); if (i === undefined || this.inde < 2) { mjav(0.8, 0.1); return; } this.taeller.ryd(); this.idle = 0; if (typeof this.skilt === 'number') this.skilt = null; const top = this.g.k < 0.5; if (!top) void this.aabnDoer(1); const k = this.springUd(i, top); k.enabled = false; void this.tween(k as Node, { scale: 0.66 }, 0.35); mjav(1, 0.12);
    const fri = Array.from({ length: 8 }, (_, j) => this.w - 150 - j * 92).filter((x) => x > 250 && !this.flok.some((q) => Math.abs(q.hjem.x - x) < 70))[0]; if (!top) void this.wait(0.35).then(() => { if (this.styrer) void this.aabnDoer(0); }); if (fri === undefined) { await k.leap(this, this.b(BUS.doer - 60, 0).x, this.fortov, 0.36, 70); await hop(this, k, { x: this.w + 120, y: this.fortov }); k.dead = true; return; }
    k.hjem = { x: fri, y: this.fortov }; this.flok.push(k); await k.leap(this, clamp(k.x, fri - 200, fri + 200), this.fortov, 0.36, 90, top); await hop(this, k, k.hjem); if (this.flok.includes(k) && !k.dead) this.vent(k);
  }
  up(id: number, x: number, y: number, c = false) { const d = this.drags.get(id), n = d && !d.far && !c ? (d.node as Mis) : null; super.up(id, x, y, c); if (n && this.flok.includes(n)) this.op2(n); }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const b = this.brik.bot(); if (b) return b; if (!this.styrer || this.flok.some((k) => k.lift > 1)) return null; const n = this.inde, m = this.o.maal, c = this.check && this.check.scale > 1 ? { x: this.check.x, y: this.check.y } : null, r = this.ring; if (!this.auto && !c) return null;
    if (n === m) return c && { tap: c }; if (n > m) return r && { tap: { x: r.x, y: r.y }, wrong: { tap: c! } }; const k = this.flok.find((q) => q.drag && q.enabled); if (!k) return null; const p = this.b(0, -200); return { drag: [{ x: k.x, y: k.y - 54 }, p], wrong: c ? { tap: c } : undefined };
  }
}

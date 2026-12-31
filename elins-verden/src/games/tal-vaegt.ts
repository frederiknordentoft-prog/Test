import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { hiss, say, sfx, tone, type Line } from '../engine/audio';
import { INK, PAL, box, circle, clay, fill, live, path, shadow } from '../art/kit';
import { FIGS, type FigId } from '../art/figures';
import { sprite2 } from '../art/places';
import { VIPPE, fjer, legeplads, mus, pakke, pind, planke, skildpadde, sten, stub, type Hat } from '../art/tal';
import { clamp, ease, pick, rand, sample, shuffle } from '../engine/util';
import { nyt, opgave, type Typer } from '../store';
import { num } from '../words';
import { Hopper, digits, fives, plate, quiet, treatOf } from './tal';
import { Brikker, Taeller, bud, frisk, stykke, vaek } from './tal-ting';
import { DrypTur } from './dryptur';

// ---- Opgaverne ----
export type Slags = 'flest' | 'lige' | 'mangler' | 'raekke' | 'byg' | 'dyr' | 'gaver';
export const TYPER: Typer<Slags> = { flest: [1, 3], lige: [1, 3], mangler: [2, 8], raekke: [2, 5], byg: [3, 8], dyr: [4, 8], gaver: [5, 8] };
export type Opg =
  | { k: 'flest'; a: number; b: number; let_: boolean; trick: 'spredt' | 'hatte' | '' }
  | { k: 'lige'; n: number; har: number }
  | { k: 'mangler'; venstre: number[]; hoejre: number[]; ret: number; valg: number[] }
  | { k: 'raekke'; tal: number[] }
  | { k: 'byg'; n: number; klodser: number[]; antal: number }
  | { k: 'dyr'; dyr: FigId; antal: number; med: number[]; mod: number[]; kendt?: { dyr: FigId; v: number }; ret: number; valg: number[] }
  | { k: 'gaver'; vaegt: number[] };
const heltal = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)), sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** Alle måder at vælge k forskellige klodser, der tilsammen vejer n. */
export function valg(l: number[], k: number, n: number): number[][] { if (!k) return n ? [] : [[]]; return l.flatMap((v, i) => (v <= n ? valg(l.slice(i + 1), k - 1, n - v).map((r) => [v, ...r]) : [])); }
const DYR: FigId[] = ['gris', 'faar', 'hund', 'kanin', 'raev', 'pindsvin', 'froe', 'killing', 'egern', 'isbjoern'];
export function lav(k: Slags, lv: number): Opg {
  if (k === 'flest') { const [m, d] = lv < 2 ? [6, heltal(2, 3)] : lv < 3 ? [8, heltal(1, 2)] : [10, 1], st = frisk('vaegt.flest', lv < 2 ? 4 : lv < 3 ? 5 : 6, m), lille = Math.max(1, st - d), om = Math.random() < 0.5; return { k, a: om ? st : lille, b: om ? lille : st, let_: lv > 2 && Math.random() < 0.5, trick: lv < 2 ? '' : pick(['spredt', 'hatte'] as const) }; }
  if (k === 'lige') { const n = frisk('vaegt.lige', ...((lv < 2 ? [2, 5] : lv < 3 ? [4, 8] : [7, 10]) as [number, number])); return { k, n, har: heltal(lv < 2 ? 0 : 1, Math.max(lv < 2 ? 0 : 1, n - 2)) }; }
  if (k === 'mangler') {
    for (;;) {
      const N = frisk('vaegt.mangler', ...((lv < 3 ? [3, 6] : lv < 4 ? [5, 8] : lv < 6 ? [7, 10] : lv < 7 ? [8, 12] : [9, 14]) as [number, number])), ret = heltal(1, Math.min(9, N - 1)), rest = N - ret, venstre = lv > 6 ? del(N) : [N], hoejre = lv > 5 && rest > 1 && (lv > 7 || Math.random() < 0.6) ? del(rest) : [rest];
      if (venstre.includes(ret) || hoejre.some((v) => v > 10)) continue; return { k, venstre, hoejre, ret, valg: bud(ret, [N, ret + 1, ret - 1].filter((v) => v <= 10), lv < 3 ? 3 : 4, 10) };
    }
  }
  if (k === 'raekke') { const top = lv < 3 ? 6 : lv < 5 ? 10 : 20, bund = lv < 5 ? 1 : 9, n = lv < 4 ? 3 : 4; let l: number[]; do l = shuffle(sample(Array.from({ length: top - bund + 1 }, (_, i) => bund + i), n)); while (l.every((v, i) => !i || v > l[i - 1])); return { k, tal: l }; }
  if (k === 'byg') {
    const antal = lv > 7 ? 3 : 2, n = frisk('vaegt.byg', ...((lv < 5 ? [5, 7] : lv < 7 ? [7, 10] : lv < 8 ? [9, 13] : [9, 14]) as [number, number]));
    for (;;) { const l = sample(Array.from({ length: Math.min(9, n - 1) }, (_, i) => i + 1), Math.min(n - 1, lv < 5 ? 5 : 6)), m = valg(l, antal, n); if (m.length > 1 && m.length < 4) return { k, n, klodser: shuffle(l), antal }; }
  }
  if (k === 'dyr') {
    const dyr = nyt('vaegt.dyr', DYR), form = lv < 5 ? 'to' : lv < 6 ? 'plus' : lv < 7 ? pick(['par', 'plus']) : lv < 8 ? pick(['parplus', 'kendt']) : pick(['parplus', 'tre', 'kendt']); let ret: number, antal = 1, med: number[] = [], mod: number[], kendt: { dyr: FigId; v: number } | undefined;
    if (form === 'to') { ret = frisk('vaegt.x', 3, 9); mod = del(ret); } else if (form === 'plus') { ret = frisk('vaegt.x', 2, lv < 6 ? 7 : 8); med = [heltal(1, Math.min(5, 10 - ret))]; mod = [ret + med[0]]; }
    else if (form === 'par') { ret = frisk('vaegt.x2', 2, 5); antal = 2; mod = [ret * 2]; } else if (form === 'parplus') { ret = frisk('vaegt.x2', 2, 5); antal = 2; med = [heltal(1, 3)]; mod = del(ret * 2 + med[0], 10); }
    else if (form === 'tre') { ret = frisk('vaegt.x2', 2, 5); antal = 3; mod = ret * 3 > 10 ? del(ret * 3, 10) : [ret * 3]; } else { ret = frisk('vaegt.x', 2, 8); kendt = { dyr: pick(DYR.filter((d) => d !== dyr)), v: heltal(2, 5) }; med = []; mod = ret + kendt.v > 10 ? del(ret + kendt.v, 10) : [ret + kendt.v]; }
    return { k, dyr, antal, med, mod, kendt, ret, valg: bud(ret, [sum(mod), ...med.map((m) => ret + m), ret + 1, ret - 1].filter((v) => v <= 10 && v > 0), 4, 10) };
  }
  return { k, vaegt: shuffle(sample([1, 2, 3, 4, 5, 6, 7, 8, 9], lv > 7 ? 4 : 3)) };
}
/** Deler et tal i to forskellige klodser på højst m. */
function del(n: number, m = 10) { const l = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((v) => v <= m && n - v <= m && (v !== n - v || n < 3)), a = pick(l.length ? l : [Math.floor(n / 2)]); return [a, n - a]; }

/** Noget med vægt. side: −1 og 1 = på vippen, 0 = andre steder. */
class Last extends Hopper { v = 1; side = 0; u = 0; op = 0; paa = false; travl = false; hjem: Pt = { x: 0, y: 0 }; hs = 1; plads = -1; glad = 0; no = 0; aaben = 0 }
const FARVE = ['#ff8fba', '#ff9a5c', '#f2c02e', '#4fbf63', '#48b9d6', '#5b9cf0', '#9b6bdf', '#e56fb0', '#f07a5e', '#3fae8f'];

/** Vippen: en rigtig vippe med tyngde og fjeder. Alt, hvad der står på den, kan mærkes, så barnet kan prøve sig frem og bagefter regne ud. */
export class Vaegt extends Game {
  id = 'tal' as const; rounds = 5; maxLevel = 8; canTurn = true;
  private lv = 1; private o!: Opg; private ting: Last[] = []; private th = 0; private vth = 0; private laast = true; private pinde = { k: 0 }; private rolig = 0; private glad = 0;
  private tilstand: 'ro' | 'side' | 'mus' | 'klods' | 'byg' | 'stil' = 'ro'; private wake: ((v: number) => void) | null = null; private brik = new Brikker(this); private taeller = new Taeller(this); private tur: DrypTur | null = null;
  private ekstra: Node[] = []; private stubbe: { x: number; y: number; n: Node }[] = []; private hul: { side: number; u: number } | null = null; private rokT = 0;
  /** Den første måde i "byg", så den anden bliver en anden. */
  private foerst = '';
  private get P(): Pt { return { x: (this.w + 190) / 2, y: this.h * VIPPE.jord - VIPPE.hoej }; }
  private get L() { return Math.min(382, this.w - 34 - this.P.x, this.P.x - 212); }
  /** Midten af en skål: u langs vippen, op = højde over den. */
  private paaVippen(u: number, op: number): Pt { const { x, y } = this.P, c = Math.cos(this.th), s = Math.sin(this.th); return { x: x + u * c + op * s, y: y + u * s - op * c }; }
  private get U() { return this.L - 138; }

  setup() {
    this.rounds = this.level > 5 ? 4 : 5; const j = this.h * VIPPE.jord, { x } = this.P;
    const sk = this.add((g) => skildpadde(g, this.t, this.th, this.t < this.glad), { x, y: j + 4, z: 8, hitW: 200, hitH: 90, hitY: -40, tag: 'skildpadde' }); sk.onDown = () => { this.glad = this.t + 1; sfx.coo(); if (!this.laast) this.vth += rand(1.2, -1.2); };
    this.add((g) => { for (const s of [-1, 1]) { const k = this.pinde.k; if (k < 0.02) continue; g.save(); g.translate(x + s * (this.L - 26), j + 8); g.rotate(s * (1 - k) * 1.5); g.globalAlpha *= clamp(k * 2); g.translate(0, -(VIPPE.hoej - 6) / 2); pind(g, VIPPE.hoej - 14); g.restore(); } }, { z: 9 });
    this.add((g) => { g.translate(this.P.x, this.P.y); g.rotate(this.th); planke(g, this.L); if (this.hul) { const { side, u } = this.hul; g.translate(side * (this.U + u), -88); g.setLineDash([11, 10]); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke(box(-44, -48, 88, 98, 24)); g.setLineDash([]); g.globalAlpha *= 0.3; fill(g, box(-44, -48, 88, 98, 24), '#ffffff'); g.globalAlpha /= 0.3; digits(g, '?', 0, 0, 54, INK); } }, { z: 12 });
    // Skålene: tryk og mærk vippen gynge
    for (const s of [-1, 1]) { const n = this.add(() => {}, { z: 13, hitW: 276, hitH: 220, hitY: -70, tag: 'side:' + s }); n.bag = true; n.update = () => { const p = this.paaVippen(s * this.U, 10); n.x = p.x; n.y = p.y; }; n.onDown = () => { if (this.tilstand === 'side') { this.wake?.(s); return; } if (!this.laast) { this.vth += s * 1.3; sfx.creak(); } }; }
  }
  drawBack(g: G) { sprite2(g, 'bg-legeplads', this.w, this.h, (q) => legeplads(q, this.w, this.h)); }

  // ---- Fysikken ----
  update(dt: number) {
    const st = this.ting.filter((t) => t.paa), d = st.reduce((n, t) => n + t.side * t.v, 0), top = Math.asin(clamp((VIPPE.hoej - 8) / this.L, 0, 0.9)) * 0.94;
    const maal = this.laast ? 0 : clamp(d ? Math.sign(d) * (0.055 + Math.abs(d) * 0.035) : 0, -top, top), k = this.laast ? 90 : 17, brems = this.laast ? 14 : 2.5;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 90) { const e = Math.min(left, 1 / 90); this.vth += ((maal - this.th) * k - this.vth * brems) * e; this.th += this.vth * e; if (Math.abs(this.th) > top) { this.th = Math.sign(this.th) * top; if (Math.abs(this.vth) > 0.5) { tone(120, { to: 70, dur: 0.1, vol: 0.3 }); fx.puff(this.P.x + Math.sign(this.th) * this.L, this.h * VIPPE.jord, '#fbe3b0', 4); for (const t of st) if (Math.sign(t.side) !== Math.sign(this.th)) t.poke(5); } this.vth *= -0.34; } }
    this.rolig = Math.abs(maal - this.th) < 0.012 && Math.abs(this.vth) < 0.05 ? this.rolig + dt : 0;
    for (const t of st) { if (this.held(t) || t.travl) continue; const p = this.paaVippen(t.u, t.op + 10); t.x = p.x; t.y = p.y; t.rot = this.th; }
    if (!this.laast && Math.abs(this.vth) > 0.55 && this.t - this.rokT > 0.5) { this.rokT = this.t; sfx.creak(); }
  }
  private laas(paa: boolean) { this.laast = paa; void this.tween(this.pinde, { k: paa ? 1 : 0 }, paa ? 0.3 : 0.4, ease.out); if (!paa) { sfx.chop(); this.rolig = 0; } }
  private async staaStille(max = 2.4) { this.rolig = 0; const t0 = this.t; while (this.rolig < 0.3 && this.t - t0 < max) await this.wait(0.05); }

  // ---- Ting på vippen ----
  private ny(tegn: (g: G, t: Last) => void, v: number, p: Pt, o: Partial<Last> = {}) { const t: Last = new Last((g) => tegn(g, t), { x: p.x, y: p.y, z: 20, scale: 0 }); t.v = v; t.hjem = p; Object.assign(t, o); this.nodes.push(t); this.ting.push(t); void this.tween(t as Node, { scale: t.hs }, 0.3, ease.back); return t; }
  private klods(v: number, p: Pt, hs = 0.8) { return this.ny((g) => { g.translate(0, -58); plate(g, v, FARVE[(v - 1) % 10], true); }, v, p, { hs, hitW: 128, hitH: 140, hitY: -58, tag: 'klods:' + v }); }
  private mus(i: number, p: Pt, hat: Hat = '') { const t = this.ny((g, n) => { if (!n.paa) shadow(g, 0, 2, 24, 0.24); mus(g, i, hat, this.t + i * 0.3, this.t < n.glad); }, 1, p, { hs: 1, hitW: 74, hitH: 92, hitY: -26, tag: 'mus' }); return t; }
  private dyret(id: FigId, v: number, p: Pt, skilt = 0) {
    const F = FIGS[id]; return this.ny((g, n) => { if (!n.paa) shadow(g, 0, 2, 40, 0.24); g.save(); g.scale(0.7, 0.7); g.translate(0, -90); live(g, 'vaegt-dyr' + id, 250, 250, (q) => { q.translate(0, 90); F.draw(q, { t: this.t, seed: v, happy: this.t < n.glad, sit: true, look: { x: clamp(-n.x / 900 + 0.5, -1, 1), y: 0.3 } }); }); g.restore(); if (skilt) { g.translate(0, -8); clay(g, circle(0, 0, 25), '#ffcb3a', -25, 25, 3); fill(g, circle(0, 0, 19), '#fffaf0'); digits(g, skilt, 0, -4, 24); fives(g, skilt, 0, 11, 2.4, INK); } }, v, p, { hs: 1, hitW: 110, hitH: 130, hitY: -50, tag: 'dyr' });
  }
  private paa(side: number) { return this.ting.filter((t) => t.side === side && !t.dead); }
  /** Fordeler det, der står på en side: mus i rækker à fem, klodser og dyr ved siden af hinanden. */
  private plads(side: number) {
    const l = this.paa(side), smaa = l.every((t) => t.tag === 'mus'); l.forEach((t, i) => { let u: number, op = 0; if (smaa) { const r = Math.floor(i / 5), n = Math.min(5, l.length - r * 5); u = ((i % 5) - (n - 1) / 2) * 53; op = r * 46; t.z = 20 - r; } else { const b = Math.min(94, 210 / l.length + 14); u = (i - (l.length - 1) / 2) * b; t.z = 20 + i * 0.1; }
      const m = side * this.U + u; if (t.paa && !t.travl) void this.tween(t, { u: m, op }, 0.2); else { t.u = m; t.op = op; } });
  }
  /** Tingen hopper op på vippen, som gynger, når den lander. */
  private async op_(t: Last, side: number, hop = 90, dur = 0.34) {
    t.side = side; t.travl = true; t.drag = undefined; this.plads(side); const p = this.paaVippen(t.u, t.op + 10); void this.tween(t as Node, { scale: t.tag === 'mus' ? 1 : t.tag.startsWith('dyr') ? 0.92 : 0.74 }, dur); await t.leap(this, p.x, p.y, dur, hop, true);
    if (t.side !== side || t.dead) return; t.travl = false; t.paa = true; if (!this.laast) this.vth += side * Math.min(1.4, 0.35 + t.v * 0.12); sfx.snap(); this.idle = 0;
  }
  private async hjem(t: Last, dur = 0.4) { t.side = 0; t.paa = false; t.travl = true; t.onDown = undefined; t.rot = 0; void this.tween(t as Node, { scale: t.hs, rot: 0 }, dur); await t.leap(this, t.hjem.x, t.hjem.y, dur, 80); t.travl = false; t.enabled = true; }
  private skilt(side: number, n: number) { const x = this.P.x + side * this.U, m = this.add((g) => { fill(g, box(-56, -50, 112, 108, 28), 'rgba(46,31,71,.12)'); clay(g, box(-56, -56, 112, 108, 28), '#fffaf0', -56, 52, 5); digits(g, n, 0, -16, 56); fives(g, n, 0, 28, n > 5 ? 5.4 : 6.5, side < 0 ? PAL.blue : PAL.pink); }, { x, y: this.h * 0.2, z: 60, scale: 0 }); void this.tween(m, { scale: 1 }, 0.3, ease.back); this.ekstra.push(m); return m; }
  private taelSide(side: number, hurtig = false) { return this.taeller.op(this.paa(side).map((t) => ({ p: () => ({ x: t.x, y: t.y - 42 }), ved: () => { t.glad = this.t + 0.5; t.poke(8); } })), { hurtig, s: 0.62 }); }
  private ryd() {
    this.tilstand = 'ro'; this.taeller.ryd(); this.brik.vaek(); this.hul = null; const l = this.ting; this.ting = []; for (const t of l) { t.enabled = false; t.drag = undefined; t.paa = false; t.tag = ''; void t.leap(this, t.x + rand(80, -80), this.h + 160, 0.45, 160).then(() => { t.dead = true; }); }
    for (const n of [...this.ekstra, ...this.stubbe.map((s) => s.n)]) vaek(this, n); this.ekstra = []; this.stubbe = [];
  }
  /** Nederste række: pladser til n ting på græsset. */
  private raekke(n: number, y = this.h * 0.965, dx = 158): Pt[] { const x0 = 226, x1 = this.w - 34, d = Math.min(dx, (x1 - x0) / n); return Array.from({ length: n }, (_, i) => ({ x: (x0 + x1) / 2 + (i - (n - 1) / 2) * d, y })); }

  // ---- Runderne ----
  private hej: Line[] = [];
  async intro() { this.hej = ['vaegt.velkommen']; }
  /** Stiller opgaven. Velkomsten siges foran den første og gentages ikke. */
  private stiller(...l: Line[]) { void this.ask(...this.hej, ...l); this.hej = []; this.prompt = l; }
  async round(_i: number) {
    this.lv = this.level; this.treat = treatOf(['mus', 'gave', 'kugle', 'krone', 'gris', 'kanin', 'raev', 'egern', 'ballon']); this.hint = () => { const m = this.bot(); return !m ? null : 'tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null; };
    await quiet(this); const slags = this.turn ? 'mangler' : opgave('tal.vaegt', TYPER, this.lv), o = (this.o = lav(slags, this.turn ? clamp(this.lv, 2, 5) : this.lv));
    if (o.k === 'flest') await this.flest(o); else if (o.k === 'lige') await this.lige(o); else if (o.k === 'mangler') await this.mangler(o); else if (o.k === 'raekke') await this.stil(o.tal, false); else if (o.k === 'byg') await this.byg(o); else if (o.k === 'dyr') await this.dyr(o); else await this.stil(o.vaegt, true);
    this.glad = this.t + 2; await quiet(this); await this.wait(0.5); this.ryd(); await this.wait(0.35); this.laas(true); await this.wait(0.2);
  }
  private jubel() { for (const t of this.ting) { t.glad = this.t + 2.5; } this.glad = this.t + 2.5; void this.cheer(); }

  /** Hvilken side er tungest? Musene kan stå spredt eller have store hatte på, men de vejer det samme. */
  private async flest(o: Extract<Opg, { k: 'flest' }>) {
    this.laas(true); this.making = { k: 'sten', n: Math.max(o.a, o.b) }; const faa = o.a < o.b ? -1 : 1, hatte: Hat[] = ['ballon', 'paraply', 'hat', 'krone']; let nr = 0;
    for (const [s, n] of [[-1, o.a], [1, o.b]] as const) for (let i = 0; i < n; i++) void this.op_(this.mus(nr++, { x: this.P.x + s * 330 + rand(50, -50), y: this.h * 0.8 }, o.trick === 'hatte' && s === faa ? hatte[i % 4] : ''), s, 120, 0.4 + i * 0.04);
    this.stiller('vaegt.mus', o.let_ ? 'vaegt.lettest' : 'vaegt.tungest'); await this.wait(0.9);
    // Den lille flok breder sig ud, så den fylder mest
    if (o.trick === 'spredt') { const l = this.paa(faa); l.forEach((t, i) => void this.tween(t, { u: faa * this.U + (l.length > 1 ? (i / (l.length - 1) - 0.5) * 236 : 0), op: 0 }, 0.4)); const m = this.paa(-faa); m.forEach((t, i) => { const r = Math.floor(i / 5); void this.tween(t, { u: -faa * this.U + ((i % 5) - (Math.min(5, m.length - r * 5) - 1) / 2) * 40, op: r * 40 }, 0.4); }); }
    this.tilstand = 'side'; this.idle = 0; const ret = o.let_ ? faa : -faa, s = await new Promise<number>((r) => { this.wake = r; }); this.wake = null; this.tilstand = 'ro'; const p = this.paaVippen(s * this.U, 120), pil = this.add((g) => { const v = Math.sin(this.t * 6) * 5; clay(g, box(-4, -96, 8, 120, 4), '#fffaf0', -96, 24, 2); clay(g, path((q) => { q.moveTo(3, -96); q.quadraticCurveTo(34, -102 + v, 66, -72 + v); q.quadraticCurveTo(30, -58 + v, 3, -46); q.closePath(); }), PAL.pink, -98, -46, 5); clay(g, circle(0, -98, 8), PAL.yellow, -106, -90, 2); }, { x: p.x, y: p.y - 10, z: 70, scale: 0 }); this.ekstra.push(pil); void this.tween(pil, { scale: 1 }, 0.25, ease.back); sfx.pick(); await this.wait(0.45);
    this.laas(false); this.vth += -faa * 0.6; await this.staaStille(); if (s === ret) this.right(p.x, p.y); else { this.wrong('vaegt.se'); } vaek(this, pil); await quiet(this);
    for (const t of [-1, 1]) { const n = t < 0 ? o.a : o.b; await this.taelSide(t, !this.mistakes && n > 5); this.skilt(t, n); if (!this.mistakes && n > 5) await this.after(say(num(n))); } this.taeller.ryd(); this.jubel(); await this.wait(1.1);
  }

  /** Sæt mus op, til vippen står helt lige. Vippen svarer selv. */
  private async lige(o: Extract<Opg, { k: 'lige' }>) {
    this.laas(false); this.making = { k: 'sten', n: o.n }; let nr = 0; for (const [s, n] of [[-1, o.n], [1, o.har]] as const) for (let i = 0; i < n; i++) void this.op_(this.mus(nr++, { x: this.P.x + s * 330, y: this.h * 0.8 }), s, 110, 0.4 + i * 0.05);
    this.stiller('vaegt.lige'); await this.wait(0.8); if (this.lv < 3) this.skilt(-1, o.n); const n = o.n - o.har + 2 + (this.lv > 1 ? 1 : 0), dx = Math.min(92, (this.w - 300) / Math.min(n, 9)), flok = this.raekke(n, this.h * 0.94, dx).map((p, i) => this.mus(nr + i, p));
    this.tilstand = 'mus'; this.idle = 0; for (const t of flok) this.loes(t);
    for (;;) { await this.wait(0.1); const h = this.paa(1); if (h.length > o.n + 1 && !this.mistakes) this.mistakes++; if (h.length === o.n && h.every((t) => t.paa) && this.rolig > 0.45 && !this.drags.size) break; }
    this.tilstand = 'ro'; this.right(this.P.x, this.P.y - 60); if (this.lv > 2) this.skilt(-1, o.n); this.skilt(1, o.n); await this.taelSide(1, o.n > 6); if (o.n > 6) await this.after(say(num(o.n))); this.taeller.ryd(); this.jubel(); await this.wait(1);
  }
  /** Kan trækkes (eller trykkes) op på højre side, og et tryk får den ned igen. */
  private loes(t: Last) {
    t.enabled = true; t.onDown = undefined; t.drag = { home: { ...t.hjem, scale: t.hs }, targets: () => { const p = this.paaVippen(this.U, 40); return [{ x: p.x, y: p.y, r: 165 }]; }, accepts: () => this.kan(), onAccept: () => this.op2(t) };
  }
  private kan() { const o = this.o, n = this.paa(1).length; return this.tilstand === 'mus' ? n < 10 : this.tilstand === 'byg' ? o.k === 'byg' && n < o.antal : this.tilstand === 'klods'; }
  private op2(t: Last) {
    t.enabled = true; this.selected = null; if (this.tilstand === 'klods') { this.tilstand = 'ro'; void this.op_(t, 1, 26, 0.2).then(() => this.wake?.(t.v)); return; }
    void this.op_(t, 1, 26, 0.2).then(() => { if (this.tilstand === 'mus' || this.tilstand === 'byg') t.onDown = () => this.ned(t); });
  }
  private ned(t: Last) { if ((this.tilstand !== 'mus' && this.tilstand !== 'byg') || t.travl) return; sfx.pop(); void this.hjem(t, 0.32).then(() => { if (!t.dead) this.loes(t); }); this.plads(1); this.vth -= 0.4; }
  up(id: number, x: number, y: number, c = false) { // et tryk er nok
    const d = this.drags.get(id), n = d && !d.far && !c ? (d.node as Last) : null; super.up(id, x, y, c); if (!n?.drag || !n.enabled || !this.ting.includes(n)) return;
    if (this.tilstand === 'stil') { const s = this.stubbe.findIndex((_, i) => !this.paaStub(i)); if (s >= 0) { this.selected = null; this.stub(n, s); } } else if (this.kan()) { this.selected = null; this.op2(n); }
  }

  /** N = a + ? Barnet vælger klodsen, og vippen viser, om den var for let eller for tung. */
  private async mangler(o: Extract<Opg, { k: 'mangler' }>) {
    this.laas(this.turn); this.making = { k: 'sten', n: o.ret }; const op = (v: number, s: number, i: number) => void this.op_(this.klods(v, { x: this.P.x + s * 340, y: this.h * 0.86 }), s, 140, 0.45 + i * 0.12);
    o.venstre.forEach((v, i) => op(v, -1, i)); o.hoejre.forEach((v, i) => op(v, 1, i)); await this.wait(0.75); this.hul = { side: 1, u: this.pladsTil(o.hoejre.length) }; this.rykTil(o.hoejre.length + 1);
    const ps = this.raekke(o.valg.length, this.h * 0.965), kl = shuffle(o.valg).map((v, i) => this.klods(v, ps[i], 1));
    if (this.turn) await this.drypVaelger(o, kl); else this.stiller('vaegt.mangler');
    for (const t of kl) if (!t.side) this.loes(t);
    for (;;) {
      if (kl.some((t) => t.side && t.v === o.ret)) break;
      this.hul = { side: 1, u: this.pladsTil(o.hoejre.length) }; this.rykTil(o.hoejre.length + 1); this.tilstand = 'klods'; this.idle = 0; const v = await new Promise<number>((r) => { this.wake = r; }); this.wake = null; this.hul = null; await this.staaStille(1.7); if (v === o.ret) break;
      const t = kl.find((k) => k.side && k.v === v)!; this.wrong(v > o.ret ? 'vaegt.tung' : 'vaegt.let'); await this.wait(0.8); await quiet(this); await this.hjem(t); t.enabled = false; void this.tween(t as Node, { alpha: 0.4, scale: 0.86 }, 0.3); if (this.mistakes > 1) { const g = kl.find((k) => k.v === o.ret)!; g.update = () => { g.rot = Math.sin(this.t * 8) * 0.06; }; }
    }
    const g = kl.find((k) => k.v === o.ret)!; g.rot = 0; this.tilstand = 'ro'; this.hul = null; for (const t of kl) { t.drag = undefined; t.onDown = undefined; if (!t.side) vaek(this, t); } await this.staaStille(2); this.right(g.x, g.y - 60); const led = [...o.hoejre, o.ret], v = o.venstre;
    this.ekstra.push(stykke(this, [...v.flatMap((q, i) => (i ? ['+', q] : [q])), '=', ...led.flatMap((q, i) => (i ? ['+', q] : [q]))], this.P.x, this.h * 0.2)); this.jubel(); await this.wait(0.5); await quiet(this); await this.after(say(...led.flatMap((q, i) => [...(i ? ['tal.og' as const] : []), num(q)]), 'tal.er', num(sum(led)))); await this.wait(0.4);
  }
  /** Rummet til den manglende klods holdes frit. */
  private pladsTil(n: number) { const b = Math.min(94, 210 / (n + 1) + 14); return (n / 2) * b; }
  private rykTil(n: number) { const b = Math.min(94, 210 / n + 14); this.paa(1).forEach((t, i) => void this.tween(t, { u: this.U + (i - (n - 1) / 2) * b }, 0.2)); }
  private async drypVaelger(o: Extract<Opg, { k: 'mangler' }>, kl: Last[]) {
    this.prompt = ['tur.nu']; this.hej = []; await this.after(say('tur.nu')); this.dryp.react('point', 1.6); const ret = Math.random() < 0.34, t = kl.find((k) => (ret ? k.v === o.ret : k.v !== o.ret))!; this.hul = null; await this.op_(t, 1, 120, 0.5); await this.after(say(num(t.v)));
    for (const k of kl) if (!k.side) k.alpha = 0; this.tur = new DrypTur(this, ret); await this.tur.judge(this.P.x, this.h * 0.87); this.tur = null; this.laas(false); await this.staaStille(2); await this.wait(0.3); if (!ret) await this.hjem(t); for (const k of kl) { k.alpha = 1; k.poke(6); } this.prompt = ['vaegt.mangler'];
  }

  /** Byg tallet af klodser, og så på en anden måde. */
  private async byg(o: Extract<Opg, { k: 'byg' }>) {
    this.laas(false); this.making = { k: 'sten', n: o.n }; void this.op_(this.klods(o.n, { x: this.P.x - 340, y: this.h * 0.86 }), -1, 140, 0.45);
    const ps = this.raekke(o.klodser.length, this.h * 0.965, 146), kl = [...o.klodser].sort((a, b) => a - b).map((v, i) => this.klods(v, ps[i], 0.94)), fundet: string[] = []; for (const t of kl) this.loes(t); this.stiller('vaegt.byg', o.antal > 2 ? 'vaegt.tre' : 'vaegt.to');
    for (let r = 0; r < 2; r++) {
      let klaget = '';
      for (;;) {
        this.tilstand = 'byg'; await this.wait(0.1); const l = this.paa(1), nu = l.map((t) => t.v).sort((a, b) => a - b).join(); if (l.length < o.antal || l.some((t) => !t.paa) || this.rolig < 0.4 || this.drags.size || nu === klaget) continue;
        const d = sum(l.map((t) => t.v)) - o.n; if (!d && !fundet.includes(nu)) { fundet.push(nu); this.foerst = nu; break; }
        klaget = nu; if (!d) { sfx.no(); this.dryp.react('think', 1.4); void say('vaegt.samme'); } else this.wrong(d > 0 ? 'vaegt.tung' : 'vaegt.let');
        if (this.mistakes > 1) { const v = valg(o.klodser, o.antal, o.n).find((q) => !fundet.includes([...q].sort((a, b) => a - b).join()))!; for (const k of kl) k.update = v.includes(k.v) ? () => { if (!k.side) k.rot = Math.sin(this.t * 8) * 0.06; } : undefined; }
      }
      this.tilstand = 'ro'; const l = this.paa(1); this.right(this.P.x + this.U, this.P.y - 60, '#ffd75e', r * 3); const v = l.map((t) => t.v); for (const k of kl) { k.update = undefined; if (!k.side) k.rot = 0; } this.ekstra.push(stykke(this, [o.n, '=', ...v.flatMap((q, i) => (i ? ['+', q] : [q]))], this.P.x + (r ? 1 : -1) * Math.min(215, this.w * 0.19), this.h * 0.2, { k: o.antal > 2 ? 0.72 : 0.88 }));
      await this.after(say(...v.flatMap((q, i) => [...(i ? ['tal.og' as const] : []), num(q)]), 'tal.er', num(o.n))); if (r) break; for (const t of l) t.onDown = undefined; await Promise.all(l.map((t) => this.hjem(t))); for (const t of l) this.loes(t); this.stiller('vaegt.anden'); this.idle = 0;
    }
    for (const t of kl) { t.drag = undefined; t.onDown = undefined; } this.jubel(); await this.wait(1);
  }

  /** Hvad vejer dyret? Svaret prøves på vippen: klodsen hopper op i stedet for dyret. */
  private async dyr(o: Extract<Opg, { k: 'dyr' }>) {
    this.laas(false); this.making = { k: 'sten', n: o.ret }; const start = (s: number, i: number) => ({ x: this.P.x + s * 340, y: this.h * 0.86 + i }); o.mod.forEach((v, i) => void this.op_(this.klods(v, start(1, i)), 1, 140, 0.5 + i * 0.1));
    const dy = Array.from({ length: o.antal }, (_, i) => this.dyret(o.dyr, o.ret, start(-1, i))); if (o.kendt) void this.op_(this.dyret(o.kendt.dyr, o.kendt.v, start(-1, 4), o.kendt.v), -1, 140, 0.45); dy.forEach((t, i) => void this.op_(t, -1, 140, 0.55 + i * 0.1)); o.med.forEach((v) => void this.op_(this.klods(v, start(-1, 5)), -1, 140, 0.8)); for (const t of dy) t.onDown = () => { t.glad = this.t + 0.8; FIGS[o.dyr].tap(); };
    await this.wait(1.1); this.stiller('vaegt.staar', o.kendt ? 'vaegt.kendt' : o.antal > 1 ? 'vaegt.ens' : 'vaegt.dyr');
    const proev = async (v: number) => { const kl: Last[] = []; for (const t of dy) { t.hjem = { x: 250 + dy.indexOf(t) * 84, y: this.h * 0.8 }; void this.hjem(t, 0.4); } await this.wait(0.3); for (let i = 0; i < o.antal; i++) { const k = this.klods(v, { x: this.P.x - 80, y: this.h * 0.86 }); kl.push(k); void this.op_(k, -1, 150, 0.4 + i * 0.1); } await this.wait(0.6); await this.staaStille(1.8); return kl; };
    await this.brik.spoerg(o.ret, o.valg, { x: (this.w + 200) / 2, y: this.h * 0.885, dx: 150, fejl: () => ['vaegt.proev'], vis: async (v) => { const kl = await proev(v); await this.after(say(v > o.ret ? 'vaegt.tung' : 'vaegt.let')); for (const k of kl) { k.side = 0; k.paa = false; vaek(this, k); } this.ting = this.ting.filter((t) => !kl.includes(t)); await Promise.all(dy.map((t) => this.op_(t, -1, 120, 0.4))); } });
    const kl = await proev(o.ret); for (const k of kl) fx.sparkle(k.x, k.y - 60, '#ffd75e', 8, 200); const led: number[] = [...(o.kendt ? [o.kendt.v] : []), ...Array(o.antal).fill(o.ret), ...o.med], N = sum(led); this.brik.vaek(); this.ekstra.push(stykke(this, [...led.flatMap((q, i) => (i ? ['+', q] : [q])), '=', N], this.P.x, this.h * 0.2, { k: led.length > 2 ? 0.86 : 1 }));
    this.jubel(); await this.wait(0.5); await quiet(this); await this.after(say(...led.flatMap((q, i) => [...(i ? ['tal.og' as const] : []), num(q)]), 'tal.er', num(N))); await this.wait(0.4);
  }

  // ---- Stil i rækkefølge: talklodser, eller gaver med hemmelig vægt ----
  private paaStub(i: number) { return this.ting.find((t) => t.plads === i); }
  private stub(t: Last, i: number) { t.plads = i; t.side = 0; t.paa = false; t.enabled = true; const s = this.stubbe[i]; sfx.snap(); t.rot = 0; void this.tween(t as Node, { x: s.x, y: s.y, scale: t.hs * 0.94, rot: 0 }, 0.22, ease.back).then(() => { s.n.poke(5); if (this.tilstand === 'stil' && this.stubbe.every((_, j) => this.paaStub(j))) this.wake?.(0); }); this.idle = 0; }
  private async stil(tal: number[], hemmelig: boolean) {
    const n = tal.length, ret = [...tal].sort((a, b) => a - b); this.making = { k: 'sten', n: ret[n - 1] }; this.laas(false);
    this.stubbe = this.raekke(n, 0, 172).map((p, i) => { const H = 30 + i * 13, y = this.h - 8, m = this.add((g) => { g.translate(0, -H / 2); stub(g, H); }, { x: p.x, y, z: 16, scale: 0 }); void this.tween(m, { scale: 1 }, 0.35, ease.back, i * 0.07); return { x: p.x, y: y - H, n: m }; });
    const a = this.stubbe[0], b = this.stubbe[n - 1]; this.ekstra.push(this.add((g) => fjer(g), { x: a.x - 88, y: this.h - 30, z: 17, scale: 0.8 }), this.add((g) => sten(g), { x: Math.min(this.w - 40, b.x + 104), y: this.h - 26, z: 15, scale: 0.86 }));
    const t = tal.map((v, i) => { const p = hemmelig ? { x: this.P.x + (i - (n - 1) / 2) * 150, y: this.h * 0.845 } : { x: this.P.x, y: this.h * 0.86 }, q = hemmelig ? this.ny((g, k) => { g.translate(0, -48); if (k.aaben > 0) { g.save(); g.scale(k.aaben, k.aaben); plate(g, v, FARVE[(v - 1) % 10], true); g.restore(); } if (k.aaben < 1) { g.save(); g.globalAlpha *= 1 - k.aaben; g.scale(1 - k.aaben * 0.4, 1 - k.aaben * 0.4); pakke(g, i); g.restore(); } }, v, p, { hs: 0.95, hitW: 104, hitH: 112, hitY: -48, tag: 'gave' + i }) : this.klods(v, p, 0.84); if (!hemmelig) void this.op_(q, i % 2 ? 1 : -1, 140, 0.45 + i * 0.1); return q; });
    this.stiller(hemmelig ? 'vaegt.gaver' : 'vaegt.raekke'); await this.wait(hemmelig ? 0.5 : 0.9); for (const q of t) this.flyt(q, hemmelig);
    for (;;) {
      this.tilstand = 'stil'; this.idle = 0; await new Promise<void>((r) => { this.wake = () => r(); }); this.wake = null; this.tilstand = 'ro'; const galt = this.stubbe.findIndex((_, i) => i < n - 1 && this.paaStub(i)!.v > this.paaStub(i + 1)!.v); if (galt < 0) break;
      // De to, der står forkert, vejes mod hinanden, så hun kan se det
      const x = this.paaStub(galt)!, y = this.paaStub(galt + 1)!; this.wrong('vaegt.vejer'); for (const q of t) q.drag = undefined; for (const q of t.filter((k) => k.side)) await this.hjem(q, 0.25); await this.wait(0.3); x.plads = y.plads = -1; void this.op_(x, -1, 170, 0.5); await this.op_(y, 1, 170, 0.5); await this.staaStille(2.2); await quiet(this); await this.after(say('vaegt.se')); await this.wait(0.5);
      if (this.mistakes > 1 && hemmelig) for (const q of [x, y]) { void this.tween(q, { aaben: 1 }, 0.4, ease.back); sfx.pop(); }
      for (const q of t) this.flyt(q, hemmelig);
    }
    this.tilstand = 'ro'; for (const q of t) { q.drag = undefined; q.onDown = undefined; } this.right(this.P.x, this.h * 0.85);
    for (let i = 0; i < n; i++) { const q = this.paaStub(i)!; if (hemmelig) { void this.tween(q, { aaben: 1 }, 0.35, ease.back); fx.sparkle(q.x, q.y - 50, '#ffd75e', 8, 180); sfx.pop(); } q.poke(9); await Promise.all([this.after(say(num(q.v))), this.wait(0.55)]); }
    await this.katapult(this.paaStub(0)!, this.paaStub(n - 1)!); this.jubel(); await this.wait(0.8);
  }
  /** Kan stilles på en stub eller, hvis det er gaver, på vippen for at blive vejet. */
  private flyt(t: Last, vej: boolean) {
    t.enabled = true; const hj = () => (t.plads >= 0 ? this.stubbe[t.plads] : t.hjem);
    if (!vej && t.side) t.hjem = { x: this.P.x + t.side * 190 + rand(30, -30), y: this.h * 0.83 };
    t.drag = { home: { ...hj(), scale: t.hs }, targets: () => [...this.stubbe.map((s, i) => ({ x: s.x, y: s.y - 40, r: 88, open: () => !this.paaStub(i) || this.paaStub(i) === t, i })), ...(vej ? [-1, 1].map((s) => { const p = this.paaVippen(s * this.U, 50); return { x: p.x, y: p.y, r: 130, open: () => !this.paa(s).some((q) => q !== t), side: s }; }) : [])], accepts: () => this.tilstand === 'stil',
      onPick: () => { if (t.side) { t.side = 0; t.paa = false; } t.plads = -1; t.drag!.home = { ...t.hjem, scale: t.hs }; },
      onAccept: (m) => { const q = m as unknown as { i?: number; side?: number }; if (q.side) { t.enabled = true; const d = t.drag; void this.op_(t, q.side, 30, 0.22).then(() => { if (this.tilstand === 'stil') t.drag = d; }); } else this.stub(t, q.i!); } };
  }
  /** Den tungeste lander på den ene ende, og den letteste flyver til vejrs og lander på sin stub igen. */
  private async katapult(let_: Last, tung: Last) {
    const h1 = { x: let_.x, y: let_.y }; await this.op_(let_, -1, 120, 0.4); await this.wait(0.15); await this.op_(tung, 1, 230, 0.55); this.vth += 1.6; hiss(300, { to: 2400, dur: 0.5, vol: 0.3 }); sfx.boing(); let_.side = 0; let_.paa = false; let_.z = 70; const r = let_ as Node; void this.tween(r, { rot: Math.PI * 4 }, 1.0, ease.out).then(() => { r.rot = 0; }); await let_.leap(this, h1.x, h1.y, 1.0, 330); fx.puff(h1.x, h1.y, '#fff6e6', 5); sfx.snap();
  }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const b = this.brik.bot(); if (b) return b; const o = this.o, v = (s: number, op = 50) => this.paaVippen(s * this.U, op), i_luften = this.ting.some((t) => t.travl); if (i_luften) return null; const mid = (t: Last): Pt => ({ x: t.x, y: t.y + t.hitY * t.scale });
    const hjemme = (t: Last) => Math.hypot(t.x - t.hjem.x, t.y - t.hjem.y) < 5;
    if (this.tilstand === 'side' && o.k === 'flest') { const faa = o.a < o.b ? -1 : 1, r = o.let_ ? faa : -faa; return { tap: v(r), wrong: { tap: v(-r) } }; }
    if (this.tilstand === 'mus' && o.k === 'lige') { const h = this.paa(1); if (h.length > o.n) { const t = h.find((q) => q.onDown); return t ? { tap: mid(t) } : null; } const t = this.ting.find((q) => !q.side && q.drag && hjemme(q)); return h.length < o.n && t ? { drag: [mid(t), v(1)] } : null; }
    if (this.tilstand === 'klods' && o.k === 'mangler') { const k = this.ting.filter((t) => !t.side && t.drag && t.enabled && hjemme(t)), r = k.find((t) => t.v === o.ret), f = k.find((t) => t.v !== o.ret); return r ? { drag: [mid(r), v(1)], wrong: f && { drag: [mid(f), v(1)] } } : null; }
    if (this.tilstand === 'byg' && o.k === 'byg') { const h = this.paa(1).map((t) => t.v), gjort = this.ekstra.length ? 1 : 0, alle = valg(o.klodser, o.antal, o.n), m = alle.filter((q) => !gjort || [...q].sort((a, c) => a - c).join() !== this.foerst), god = m.find((q) => h.every((k) => q.includes(k))); if (!god) { const t = this.paa(1).find((q) => q.onDown); return t ? { tap: mid(t) } : null; } const n = god.find((k) => !h.includes(k)), t = this.ting.find((q) => !q.side && q.drag && q.v === n && hjemme(q)), f = this.ting.find((q) => !q.side && q.drag && !god.includes(q.v) && hjemme(q)); return n && t ? { drag: [mid(t), v(1)], wrong: f && { drag: [mid(f), v(1)] } } : null; }
    if (this.tilstand === 'stil') { const l = this.ting, r = [...l].sort((a, c) => a.v - c.v), i = r.findIndex((t, j) => t.plads !== j && !this.paaStub(j)); if (i < 0 || !r[i].drag) return null; const f = r.find((t, j) => t.plads < 0 && j !== i && t.drag), s = (j: number) => ({ x: this.stubbe[j].x, y: this.stubbe[j].y - 40 }); return { drag: [mid(r[i]), s(i)], wrong: f && { drag: [mid(f), s(i)] } }; }
    return null;
  }
}

import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, live, oval, path, poly, shadow, sprite } from '../art/kit';
import { glow, wash } from '../art/envs';
import { icon } from '../art/icons';
import { sprite2 } from '../art/places';
import { hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, rand, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { firstOf, num, word, type WordId } from '../words';
import { cardRow, hop, nod, quiet, spare, wordCard } from './rim';
import { dragon } from './lyd';
import { DrypTur } from './dryptur';

/** Kun ord, hvor man ikke kan være i tvivl om antallet, når de siges tydeligt på dansk. */
export const STAVELSER: Partial<Record<WordId, number>> = Object.fromEntries([
  'kat hat hus mus bus is gris sol stol ko sko fisk bil ost hest kok sok ring bro', 'banan ballon kanin delfin robot krone hane svane lampe dukke krukke pande spande rose pose gave mave maane svampe slange stjerne rosin', 'elefant paraply appelsin telefon sommerfugl lanterne', 'krokodille helikopter',
].flatMap((l, i) => l.split(' ').map((w) => [w, i + 1])));
const ORD = Object.keys(STAVELSER) as WordId[], n = (w: WordId) => STAVELSER[w]!, med = (k: number) => ORD.filter((w) => n(w) === k);
/** slaa = slå selv ordet. laengst/kortest = hvilket ord. dryp = Dryp slår, og hun dømmer. rytme = hvilket ord passer til dragens slag. kurv = læg ordene på den rigtige tromme. sum = to ord, der tilsammen har så mange slag. */
export const TYPER = { slaa: [1, 6], laengst: [1, 5], dryp: [2, 7], kortest: [3, 7], rytme: [3, 8], kurv: [4, 8], sum: [6, 8] } satisfies Typer<string>;
export type Slags = keyof typeof TYPER;
export interface Opg { ord: WordId | null; cards: WordId[]; /** Antal slag: ordets, rytmens eller summen. */ slag: number; /** Trommerne ved kurv. */ trommer: number[] }
/** Laver en opgave. Ren, så tests/opgaver.mjs kan prøve tusinder. */
export function lavKlap(type: Slags, lv: number, vaelg: (l: WordId[]) => WordId = pick): Opg {
  const o: Opg = { ord: null, cards: [], slag: 0, trommer: [] }, en = (k: number) => vaelg(med(k));
  if (type === 'slaa' || type === 'dryp') { const k = pick(lv < 2 ? [1, 2] : lv < 3 ? [1, 2, 2, 3] : lv < 5 ? [1, 2, 3, 3, 4] : [2, 3, 3, 4, 4]); o.ord = en(k); o.slag = k; return o; }
  if (type === 'laengst' || type === 'kortest') {
    // Let: to ord, der er langt fra hinanden. Svært: fire, hvor to næsten er lige lange
    const l = lv < 2 ? [1, 3] : lv < 3 ? shuffle([[1, 3], [2, 4], [1, 2]])[0] : lv < 5 ? [1, 2, 3] : [2, 3, 4, 1], rest = l.map((k) => en(k)), svar = type === 'laengst' ? Math.max(...l) : Math.min(...l); o.cards = shuffle(rest); o.slag = svar; return o;
  }
  if (type === 'rytme') { const l = shuffle([1, 2, 3, 4]).slice(0, lv < 5 ? 3 : 4); o.slag = pick(l); o.cards = l.map((k) => en(k)); return o; }
  if (type === 'kurv') { o.trommer = lv < 7 ? [1, 2, 3] : [1, 2, 3, 4]; const l = [...o.trommer]; while (l.length < (lv < 6 ? 4 : 5)) l.push(pick([1, 2, 3])); for (const k of l) { const w = shuffle(med(k)).find((x) => !o.cards.includes(x))!; o.cards.push(w); } o.cards = shuffle(o.cards); o.slag = o.cards.length; return o; }
  const a = pick([1, 2, 3, 4]), b = pick(lv < 7 ? [1, 2] : [2, 3]), l = [a, b]; while (l.length < (lv < 8 ? 4 : 5)) l.push(pick([1, 2, 3, 4])); o.slag = a + b; for (const k of l) { const w = shuffle(med(k)).find((x) => !o.cards.includes(x)); o.cards.push(w ?? shuffle(ORD).find((x) => !o.cards.includes(x))!); } o.cards = shuffle(o.cards); return o;
}
/** Kan ordet indgå i en sum? Så må det godt lægges først. */
export const gaarOp = (w: WordId, andre: WordId[], sum: number) => andre.some((x) => x !== w && n(x) + n(w) === sum);

interface Kort { w: WordId; n: Node }
interface Ild { x: number; y: number; t: number; hjem: Pt }
interface Tromme { n: Node; slag: number; t: Target; x: number; y: number; s: number; lagt: WordId[] }

/** Dragetrommen: ét slag for hver stavelse, og dragen spyr en ildkugle hver gang. */
export class LydKlap extends Game {
  id = 'lyd' as const;
  maxLevel = 8; need = 2;
  private type: Slags = 'slaa'; private o!: Opg; private busy = true; private cards: Kort[] = []; private trommer: Tromme[] = []; private ild: Ild[] = []; private lygter = 0;
  private slag = 0; private pause = 0; private miss = 0; private chat = 0; private loest: () => void = () => {}; private tur: DrypTur | null = null; private valgt: WordId[] = [];
  private d = { open: 0, belly: 0, chew: 0, happy: 0, yuck: 0, burp: 0 }; private tavle!: Node; private tv = { k: 0, prik: 0 }; private drage!: Node;
  private get dx() { return this.w * 0.66; }
  private get dy() { return this.h * 0.7; }
  private get mund(): Pt { return { x: this.dx - 4, y: this.dy - 236 * 0.72 }; }
  private get stort() { return this.type === 'slaa' || this.type === 'dryp'; }

  setup() {
    this.drage = this.add((g) => { g.translate(0, -230 * 0.72); live(g, 'klap-drage', 520, 440, (q) => { q.scale(0.72, 0.72); q.translate(0, 230); dragon(q, { t: this.t, ...this.d, look: { x: clamp(((this.finger?.x ?? this.w / 2) - this.dx) / 400, -1, 1), y: 0.5 } }); }); }, { x: this.dx, y: this.dy, z: 4, hitW: 210, hitH: 270, hitY: -150, tag: 'drage' });
    this.drage.onDown = () => { this.d.happy = 1; sfx.giggle(); if (!this.busy) this.repeat(); };
    this.tavle = this.add((g) => this.tegnTavle(g), { x: Math.min(this.w * 0.315, this.w / 2 - 225), y: this.h * 0.36, z: 5, hitW: 220, hitH: 230, tag: 'ord' });
    this.tavle.onDown = () => { if (this.o?.ord && this.stort) void say(word(this.o.ord)); };
    this.add((g) => this.ild.forEach((f, i) => { const k = ease.out(clamp(f.t / 0.45)), b = Math.sin(this.t * 4 + i) * 4; g.save(); g.translate(lerp(this.mund.x, f.hjem.x, k), lerp(this.mund.y, f.hjem.y, k) - Math.sin(k * Math.PI) * 40 + b); const s = lerp(0.3, 1, ease.back(k)); g.scale(s, s); ildkugle(g, this.t + i); g.restore(); }), { z: 40 });
  }
  /** Ildkuglernes plads på himlen over dragen. */
  private plads(i: number, ialt = Math.max(i + 1, this.lygter)): Pt { const p = Math.min(82, (this.w - 480) / Math.max(1, ialt)); return { x: clamp(this.dx + (i - (ialt - 1) / 2) * p, 400, this.w - 50), y: this.h * 0.185 }; }

  async round(i: number) {
    const lv = this.level, plays = store.plays['lyd.klap'] ?? 1; this.type = !i && plays <= 1 ? 'slaa' : opgave('lyd.klap', TYPER, lv); const o = (this.o = lavKlap(this.type, lv, (l) => nyt('lyd.klap.' + n(l[0]), l)));
    this.ryd(); this.valgt = []; this.slag = 0; this.pause = 0; this.miss = 0; this.busy = true; this.tv.prik = 0; const T = this.type, W = o.ord ? [o.ord] : T === 'kurv' || T === 'sum' ? o.cards : o.cards.filter((w) => n(w) === o.slag); this.treat = W.find((w) => !store.stickers.includes(w)) ?? W[0]; this.making = { k: 'ballon', letter: firstOf(W[0]) };
    const done = new Promise<void>((r) => (this.loest = r));
    if (this.stort) this.tromme(this.w * 0.475, this.h - 172, 1, o.slag); else if (T === 'kurv') o.trommer.forEach((k, j) => this.tromme(this.w * 0.565 + (j - (o.trommer.length - 1) / 2) * Math.min(214, (this.w - 260) / o.trommer.length), this.h * 0.655, 0.6, k)); else this.tromme(this.w * 0.4, this.h * 0.6, 0.82, o.slag);
    if (this.stort) { void this.tween(this.tv, { k: 1 }, 0.5, ease.back); sfx.pop(); }
    if (!i && plays <= 1) { this.d.happy = 1; await this.after(say('klap.velkommen')); await this.vis(o.ord!); await this.wait(0.7); this.slukIld(); this.tv.prik = 0; }
    if (T === 'dryp') { await this.dryps(o); if (this.valgt.length) { await this.fest(); return; } }
    else if (T === 'slaa') { this.aaben(); void this.ask(...this.spoerg()); }
    else {
      this.deal(o.cards); if (T === 'rytme') { void this.ask('klap.rytme'); await this.wait(0.3); await quiet(this, 5); await this.trom(o.slag); this.prompt = ['klap.rytme']; } if (T === 'sum') this.lygter = o.slag; this.aaben(); const me = ++this.chat; if (T !== 'rytme') await this.ask(...this.spoerg()); if (me === this.chat && !speaking) void this.laes(me);
    }
    await done; await this.fest();
  }
  private spoerg(): Line[] { const o = this.o, T = this.type; return T === 'slaa' || T === 'dryp' ? ['klap.slaa', word(o.ord!)] : T === 'sum' ? ['klap.sum', num(o.slag)] : [`klap.${T}`]; }
  private aaben() { this.busy = false; this.hint = () => { const m = this.next(); return m && { from: m[0], to: m[1] }; }; }
  private async laes(me: number) { for (const c of [...this.cards]) { if (speaking || me !== this.chat || this.busy || !c.n.enabled) return; hop(this, c.n); await this.after(say(word(c.w))); } }
  private ryd() { for (const t of this.trommer) { t.n.enabled = false; void this.tween(t.n, { alpha: 0, scale: t.s * 0.6 }, 0.25, ease.in).then(() => (t.n.dead = true)); } for (const c of this.cards) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (c.n.dead = true)); } this.trommer = []; this.cards = []; this.slukIld(); this.lygter = 0; this.tv.k = 0; }
  private slukIld() { for (const f of this.ild) fx.puff(f.hjem.x, f.hjem.y, '#ffd9a0', 2); this.ild = []; }

  // ---- Trommen ----
  private tromme(x: number, y: number, s: number, slag: number) {
    const t: Tromme = { slag, x, y, s, lagt: [], t: null!, n: this.add((g) => this.tegnTromme(g, t), { x, y, z: 12, scale: 0.4, hitW: 320, hitH: 230, hitY: 46, tag: 'tromme' + slag }) }; t.t = { x, y: y - 8, r: this.type === 'kurv' ? 104 : 165, node: t.n };
    t.n.onDown = () => this.slaaet(t); void this.tween(t.n, { scale: s }, 0.45, ease.back); this.trommer.push(t); return t;
  }
  private dunk(k = 1) { tone(118, { to: 52, dur: 0.3, vol: 0.6 * k }); tone(236, { to: 104, dur: 0.12, vol: 0.2 * k }); hiss(900, { to: 300, dur: 0.06, vol: 0.28 * k }); }
  /** Dragen svarer på hvert slag med en ildkugle. */
  private spy() { const i = this.ild.length, p = this.plads(i); this.ild.push({ x: 0, y: 0, t: 0, hjem: p }); this.d.burp = 1; this.drage.poke(-3); hiss(700, { to: 2200, dur: 0.22, vol: 0.18 }); for (let k = 0; k < 6; k++) fx.emit({ x: this.mund.x, y: this.mund.y, vx: rand(120, -120), vy: rand(-60, -260), life: 0.45, size: rand(16, 7), color: pick(['#ffb02e', '#ff7a2e', '#ffe38a']), kind: 'dot' }); if (this.ild.length > Math.max(1, this.lygter)) this.ild.forEach((f, j) => (f.hjem = this.plads(j, this.ild.length))); }
  private slaaet(t: Tromme) {
    t.n.poke(10); this.dunk(); for (let k = 0; k < 5; k++) fx.emit({ x: t.x + rand(110, -110) * t.s, y: t.y - 10, vx: rand(90, -90), vy: rand(-120, -240), g: 500, life: 0.6, size: rand(12, 6), color: '#ffe38a', kind: 'star' });
    if (this.busy) return; if (this.type === 'rytme') { void this.trom(this.o.slag); return; } if (this.type !== 'slaa' && this.type !== 'dryp') return;
    if (!this.slag) { this.slukIld(); this.chat++; this.tv.prik = 0; } if (this.slag >= 7) return; this.slag++; this.pause = 0; this.idle = 0; this.tavle.poke(3); this.spy();
  }
  /** Dragen trommer selv. */
  private async trom(k: number, d = 0.46) { const me = ++this.chat; this.slukIld(); for (let i = 0; i < k; i++) { if (this.type === 'rytme' && !this.busy && me !== this.chat) return; this.trommer[0]?.n.poke(9); this.dunk(0.9); this.spy(); await this.wait(d); } }
  /** Ordet vist langsomt: ét hop, ét slag og én prik ad gangen. */
  private async vis(w: WordId) { this.slukIld(); this.tv.prik = 0; await this.after(say(word(w))); for (let i = 0; i < n(w); i++) { this.tv.prik = i + 1; this.tavle.poke(7); this.trommer[0]?.n.poke(9); this.dunk(); this.spy(); await this.wait(0.62); } }
  /** Hun har holdt en lille pause: talte det? */
  private faerdig() {
    const s = this.slag, w = this.o.ord!; this.slag = 0; if (s === n(w)) { this.busy = true; this.valgt = [w]; this.right(this.dx, this.plads(0).y, '#ffb84d'); this.loest(); return; }
    this.miss++; this.busy = true; void (async () => {
      this.d.yuck = 0; if (this.miss < 2) { this.wrong('klap.duslog', num(Math.min(20, s)), 'klap.langsomt', word(w)); await quiet(this, 7); } else { this.wrong('klap.jegviser'); await quiet(this, 4); await this.vis(w); await this.wait(0.5); this.wrongLet(); await quiet(this, 3); }
      this.slukIld(); this.busy = false; this.idle = 0;
    })();
  }
  private wrongLet() { void say('klap.dintur', word(this.o.ord!)); }
  private async dryps(o: Opg) {
    const ret = Math.random() < 0.4, k = ret ? o.slag : o.slag === 1 ? 2 : o.slag + (Math.random() < 0.6 ? -1 : 1); await this.after(say('klap.dryp', word(o.ord!))); this.dryp.react('cheer', 2); this.lygter = 0; await this.trom(k, 0.5); await this.wait(0.3);
    const d = (this.tur = new DrypTur(this, ret)); for (const t of this.trommer) t.n.enabled = false; void this.tween(this.trommer[0].n, { y: this.h + 200 }, 0.3, ease.in); this.hint = nod(d); const dom = d.judge(this.w * 0.5, this.h * 0.86); void this.ask(word(o.ord!), 'klap.talte', num(k), 'tur.rigtigt'); const good = await dom; this.tur = this.hint = null; if (!good) this.mistakes++;
    if (ret) { this.valgt = [o.ord!]; return; } const t = this.trommer[0]; t.n.enabled = true; void this.tween(t.n, { y: t.y }, 0.4, ease.back); this.slukIld(); this.aaben(); void this.ask(...this.spoerg());
  }

  // ---- Kortene ----
  private deal(ws: WordId[]) {
    const { s, y, x: at } = cardRow(this.w, this.h, this.w / 2 + 60, ws.length);
    this.cards = ws.map((w, k) => {
      const x = at(k), c: Kort = { w, n: this.add((g) => wordCard(g, w, s, '#ffb07a'), { x, y: this.h + 130, z: 30 + k, hitW: Math.max(110, s), hitH: s + 14, tag: 'kort:' + w }) };
      c.n.drag = { home: { x, y }, targets: () => (this.busy ? [] : this.trommer.map((t) => t.t)), accepts: (t) => this.passer(c, t), onPick: () => { this.chat++; this.card(word(w)); }, onAccept: (t) => void this.tag(c, this.trommer.find((q) => q.t.x === t.x)!), onReject: (t) => void this.nej(c, this.trommer.find((q) => q.t.x === t.x)!) };
      void this.tween(c.n, { y }, 0.5, ease.back, 0.1 + k * 0.08).then(() => sfx.tick()); return c;
    });
  }
  private passer(c: Kort, t: Target) { const o = this.o, T = this.type; if (T === 'kurv') return this.trommer.find((q) => q.t.x === t.x)?.slag === n(c.w); if (T !== 'sum') return n(c.w) === o.slag; return this.valgt.length ? n(this.valgt[0]) + n(c.w) === o.slag : gaarOp(c.w, this.cards.map((k) => k.w), o.slag); }
  /** Ordet lægges på trommen, og dragen slår det, så hun kan se og høre, om det passer. */
  private async tag(c: Kort, t: Tromme) {
    this.chat++; const T = this.type; this.cards = this.cards.filter((k) => k !== c); t.lagt.push(c.w); this.valgt.push(c.w); c.n.enabled = false; c.n.z = 14; t.n.poke(6); void this.tween(c.n, { x: t.x + (T === 'kurv' ? (t.lagt.length - 1) * 26 - 10 : T === 'sum' ? (this.valgt.length - 1.5) * 120 : 0), y: t.y - (T === 'kurv' ? 26 + (t.lagt.length - 1) * 10 : 62), scale: T === 'kurv' ? 0.5 : 0.72, rot: T === 'kurv' ? 0.06 * t.lagt.length : 0 }, 0.25);
    const slut = T === 'kurv' ? !this.cards.length : T === 'sum' ? this.valgt.length > 1 : true; if (slut) this.busy = true; else sfx.yes(5); this.lagt.push(c.n);
    if (T === 'kurv') { if (!slut) void quiet(this, 0.7).then(() => { if (!this.busy) void say(word(c.w), num(n(c.w))); }); for (let i = 0; i < n(c.w); i++) { t.n.poke(7); this.dunk(0.7); await this.wait(0.24); } if (!slut) return; }
    else if (T === 'sum') { for (let i = 0; i < n(c.w); i++) { t.n.poke(7); this.dunk(0.9); this.spy(); await this.wait(0.36); } if (!slut) { void say('klap.mangler', num(this.o.slag - n(c.w))); return; } }
    else { await quiet(this, 0.6); this.lygter = 0; void this.after(say(word(c.w))); await this.wait(0.35); await this.trom(n(c.w), 0.4); }
    this.right(this.dx, this.plads(0).y, '#ffb84d'); this.loest();
  }
  private lagt: Node[] = [];
  private async nej(c: Kort, t: Tromme) {
    const me = ++this.chat, T = this.type, ok = (k: Kort) => T === 'kurv' || this.passer(k, t.t), out = T === 'kurv' || T === 'sum' ? [] : spare(this.cards, c, ok, ++this.miss); if (T === 'kurv' || T === 'sum') this.miss++; c.n.rot = 0.5; this.busy = true;
    // Dragen slår det ord, hun lagde: så kan hun selv se, hvorfor det ikke passede
    await quiet(this, 0.6); const gemt = T === 'sum' ? this.ild.length : 0; if (T !== 'sum') this.slukIld(); for (let i = 0; i < n(c.w); i++) { t.n.poke(7); c.n.poke(4); this.dunk(0.7); if (T !== 'kurv') this.spy(); await this.wait(0.3); }
    if (me === this.chat) this.wrong(word(c.w), 'klap.har', num(n(c.w)), ...((T === 'kurv' ? ['klap.findtromme'] : T === 'sum' ? ['klap.sum', num(this.o.slag)] : T === 'rytme' ? ['klap.hoerigen'] : this.spoerg()) as Line[])); else this.mistakes++; await this.wait(0.7); this.ild.length = Math.min(this.ild.length, gemt); if (gemt) this.ild.forEach((f, j) => (f.hjem = this.plads(j)));
    if (out.length) { this.cards = this.cards.filter((k) => !out.includes(k)); for (const k of out) { k.n.enabled = false; void this.tween(k.n, { y: this.h + 150, rot: 0.5 }, 0.4, ease.in).then(() => (k.n.dead = true)); } sfx.whoosh(); }
    if (T === 'rytme') { await quiet(this, 6); await this.trom(this.o.slag); } this.busy = false; this.idle = 0;
  }
  /** Alle ildkugler springer som fyrværkeri, og ordet siges til sidst med sit antal. */
  private async fest() {
    this.busy = true; this.hint = null; const T = this.type, w = this.valgt[0]; await quiet(this, 1.5); this.d.happy = 2.2; this.d.belly = Math.min(1, this.d.belly + 0.12); if (this.o.ord) this.tv.prik = n(w);
    const talt = this.after(say(...(T === 'sum' ? [word(this.valgt[0]), word(this.valgt[1]), 'klap.tilsammen', num(this.o.slag)] : T === 'kurv' ? ['klap.sorteret'] : [word(w), 'klap.har', num(n(w))]) as Line[])); if (T === 'kurv') for (let i = 0; i < 4; i++) this.spy();
    await this.wait(0.7); for (const f of this.ild) { fx.sparkle(f.hjem.x, f.hjem.y, pick(['#ffb02e', '#ff8fba', '#7fe0ff', '#b9f08a']), 16, 330); sfx.pop(); f.t = 0.45; this.trommer[0]?.n.poke(6); await this.wait(0.2); } this.ild = []; await talt; for (const k of this.lagt) void this.tween(k, { scale: 0 }, 0.25, ease.in).then(() => (k.dead = true)); this.lagt = []; await this.wait(0.2);
  }

  private next(): [Pt, Pt?] | null {
    if (this.busy) return null; if (this.stort) { if (this.slag >= this.o.slag) return null; const t = this.trommer[0]; return [{ x: t.x, y: t.y }]; }
    for (const c of this.cards) if (c.n.enabled) for (const t of this.trommer) if (this.passer(c, t.t)) return [{ x: c.n.x, y: c.n.y }, { x: t.t.x, y: t.t.y }]; return null;
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const m = this.next(); if (!m || this.finished || !this.cards.every((c) => c.n.y < this.h)) return null; if (!m[1]) return { tap: m[0] };
    for (const c of this.cards) for (const t of this.trommer) if (c.n.enabled && !this.passer(c, t.t)) return { drag: [m[0], m[1]], wrong: { drag: [{ x: c.n.x, y: c.n.y }, { x: t.t.x, y: t.t.y }] } }; return { drag: [m[0], m[1]] };
  }
  update(dt: number) {
    const d = this.d; d.happy = Math.max(0, d.happy - dt); d.burp = Math.max(0, d.burp - dt * 2.6); const want = d.burp > 0.2 ? 0.9 : this.trommer.some((t) => t.t.near) ? 0.5 : 0; d.open += (want - d.open) * Math.min(1, dt * 18); for (const f of this.ild) f.t += dt;
    if (this.slag && !this.busy) { this.pause += dt; if (this.pause > 1.8) this.faerdig(); }
  }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t } = this; sprite2(g, 'klap-bag', w, h, (q) => bjerg(q, w, h)); const vx = w * 0.2, vy = h * 0.4;
    for (let i = 0; i < 7; i++) { const k = (t * 0.12 + i / 7) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.35; fill(g, circle(vx + Math.sin(k * 5 + i) * 26 + k * 50, vy - k * 200, 18 + k * 42), '#7a5f9e'); } for (let i = 0; i < 8; i++) { const k = (t * 0.5 + i / 8) % 1; g.globalAlpha = 1 - k; fill(g, circle(vx + (i - 3.5) * 14 * (0.5 + k), vy - Math.sin(k * 2.2) * 90, 4.5), i % 2 ? '#ffb02e' : '#ff7a3d'); } g.globalAlpha = 1;
    // Tomme lygter viser, hvor mange slag der skal være i alt
    for (let i = 0; i < this.lygter; i++) { const p = this.plads(i, this.lygter); g.save(); g.translate(p.x, p.y + Math.sin(t * 4 + i) * 4); sprite(g, 'klap-tom', 90, 90, (q) => { fill(q, circle(0, 0, 32), 'rgba(255,240,210,.14)'); q.strokeStyle = 'rgba(255,240,210,.8)'; q.lineWidth = 4.5; q.lineCap = 'round'; q.setLineDash([10, 11]); q.beginPath(); q.arc(0, 0, 32, 0, TAU); q.stroke(); }); g.restore(); }
  }
  private tegnTavle(g: G) {
    const k = this.tv.k, o = this.o; if (!o?.ord || k < 0.02) return; g.rotate(Math.sin(this.t * 1.4) * 0.015); g.scale(k, k); for (const s of [-1, 1]) for (let y = -150; y > -this.h * 0.36 - 30; y -= 21) { g.strokeStyle = '#ffcb3a'; g.lineWidth = 5; g.beginPath(); g.ellipse(s * 78, y, (y / 21) & 1 ? 6 : 2.5, 11, 0, 0, TAU); g.stroke(); }
    sprite(g, 'klap-tavle', 300, 330, (q) => { clay(q, path((p) => { p.moveTo(-122, 128); p.lineTo(-114, -96); p.quadraticCurveTo(-108, -132, -70, -132); p.lineTo(76, -128); p.quadraticCurveTo(112, -126, 116, -88); p.lineTo(124, 128); p.quadraticCurveTo(0, 146, -122, 128); }), '#a98bc9', -132, 140, 9); clay(q, box(-96, -114, 192, 188, 30), '#fffaf0', -114, 74, 3); for (const [x, y] of [[-106, 96], [106, 88]]) { q.save(); q.translate(x, y); starPath(q, 9); q.fillStyle = '#ffd75e'; q.fill(); q.restore(); } });
    g.save(); g.translate(0, -20); g.scale(1.34, 1.34); sprite(g, 'lord' + o.ord, 134, 134, (z) => icon(z, o.ord!), 1.4); g.restore();
    for (let i = 0; i < this.tv.prik; i++) { g.save(); g.translate((i - (this.tv.prik - 1) / 2) * 42, 103); g.scale(0.42, 0.42); ildkugle(g, this.t + i); g.restore(); }
  }
  private tegnTromme(g: G, t: Tromme) {
    if (t.t.near) glow(g, 0, 20, 240, '#ffe38a', 0.7); sprite(g, 'klap-tromme', 400, 330, tromme); if (this.type !== 'kurv') return;
    for (let i = 0; i < t.slag; i++) { g.save(); g.translate((i - (t.slag - 1) / 2) * 68, 84); g.scale(0.9, 0.9); ildkugle(g, this.t + i); g.restore(); }
  }
}


/** Dragens store tromme. Skindets midte i (0,0), ca. 310 bred og 170 høj. */
function tromme(g: G) {
  shadow(g, 0, 146, 176, 0.34); const c = '#d9433f'; for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 84, 108); p.lineTo(s * 128, 152); p.lineTo(s * 98, 154); p.lineTo(s * 58, 122); }), '#7a4a35', 108, 154, 4);
  const k = path((p) => { p.moveTo(-148, 0); p.bezierCurveTo(-172, 50, -166, 96, -122, 124); p.quadraticCurveTo(0, 152, 122, 124); p.bezierCurveTo(166, 96, 172, 50, 148, 0); p.closePath(); }); clay(g, k, c, 0, 140, 10); g.save(); g.clip(k); for (const [y, h] of [[8, 20], [108, 20]]) line(g, '#ffcb3a', h, (q) => { q.moveTo(-190, y - 4); q.quadraticCurveTo(0, y + 58, 190, y - 4); }); for (let i = -4; i < 5; i++) fill(g, circle(i * 34, 37 - i * i * 1.9, 5.5), '#fff3c4'); g.restore();
  for (const s of [-1, 1]) { g.strokeStyle = '#ffcb3a'; g.lineWidth = 8; g.beginPath(); g.arc(s * 166, 62, 17, 0, TAU); g.stroke(); }
  clay(g, oval(0, 0, 154, 48), '#ffcb3a', -48, 48, 6); clay(g, oval(0, -3, 138, 40), '#fff3dc', -43, 37, 3); fill(g, oval(0, -1, 76, 21), 'rgba(222,150,90,.24)');
  g.save(); g.scale(1, 0.32); for (const [x, y, r] of [[0, 14, 25], [-30, -18, 11], [-10, -34, 12], [13, -34, 12], [32, -16, 11]]) fill(g, circle(x, y - 4, r), 'rgba(217,67,63,.6)'); g.restore(); gloss(g, -92, -18, 26, 6, -0.18, 0.7);
}
/** En lille, glad ildkugle. Radius ca. 34. */
export function ildkugle(g: G, t: number) {
  const f = Math.floor((t * 9) % 4); sprite(g, 'klap-ild' + f, 120, 130, (q) => {
    const gl = q.createRadialGradient(0, 0, 14, 0, 0, 58); gl.addColorStop(0, 'rgba(255,190,70,.7)'); gl.addColorStop(1, 'rgba(255,150,50,0)'); q.fillStyle = gl; q.beginPath(); q.arc(0, 0, 58, 0, TAU); q.fill();
    const a = (f / 4) * TAU, w = (s: number) => path((p) => { p.moveTo(-26 * s, 6 * s); p.bezierCurveTo(-34 * s, -18 * s, (-20 + Math.sin(a) * 6) * s, -28 * s, (-15 + Math.sin(a) * 5) * s, -45 * s); p.quadraticCurveTo(-7 * s, -36 * s, -5 * s, -30 * s); p.quadraticCurveTo((2 + Math.cos(a) * 5) * s, -46 * s, (7 + Math.cos(a) * 7) * s, -56 * s); p.quadraticCurveTo(14 * s, -42 * s, 15 * s, -32 * s); p.quadraticCurveTo(22 * s, -36 * s, (24 - Math.sin(a) * 5) * s, -43 * s); p.bezierCurveTo(28 * s, -24 * s, 34 * s, -14 * s, 27 * s, 6 * s); p.bezierCurveTo(24 * s, 34 * s, -22 * s, 34 * s, -26 * s, 6 * s); });
    fill(q, w(1), '#f4552b'); q.translate(0, 4); fill(q, w(0.76), '#ff9a2e'); fill(q, w(0.48), '#ffe27a'); for (const s of [-1, 1]) fill(q, oval(s * 9, 0, 3.4, 4.6), '#6b2a2a'); line(q, '#6b2a2a', 2.8, (z) => { z.moveTo(-6, 10); z.quadraticCurveTo(0, 16, 6, 10); });
  }, 1.1);
}
/** Vulkanerne i solnedgang og klippescenen med fakler. */
function bjerg(g: G, w: number, h: number) {
  wash(g, w, 0, h * 0.72, '#2b2a66', '#6b478f', '#d86c86', '#ffb27d'); const r = seeded(8); for (let i = 0; i < 50; i++) { g.globalAlpha = 0.4 + r() * 0.5; fill(g, circle(r() * w, r() * h * 0.3, 1.2 + r() * 1.8), '#fff3d0'); } g.globalAlpha = 1; glow(g, w * 0.66, h * 0.56, 420, '#ffd08a', 0.75);
  const vulkan = (x: number, y: number, b: number, c: string, lava: boolean) => { const top = h * y, p = path((q) => { q.moveTo(x - b, h * 0.74); q.quadraticCurveTo(x - b * 0.34, h * 0.62, x - b * 0.17, top); q.quadraticCurveTo(x, top + 14, x + b * 0.17, top); q.quadraticCurveTo(x + b * 0.34, h * 0.62, x + b, h * 0.74); q.closePath(); }); clay(g, p, c, top, h * 0.74, 7); if (!lava) return; glow(g, x, top, 130, '#ff8a3d', 0.8); g.save(); g.clip(p); for (const [a, l] of [[-0.09, 74], [0.01, 128], [0.1, 58]]) line(g, '#ff8a3d', 17, (q) => { q.moveTo(x + a * b, top); q.quadraticCurveTo(x + a * b * 1.7, top + l * 0.5, x + a * b * 2, top + l); }); g.restore(); fill(g, oval(x, top + 4, b * 0.165, 9), '#ffd15c'); };
  vulkan(w * 0.92, 0.44, 300, '#7a5596', false); vulkan(w * 0.2, 0.41, 290, '#694b8d', true); vulkan(w * 0.5, 0.56, 260, '#8a5f9e', false);
  clay(g, path((p) => { p.moveTo(-20, h * 0.7); p.quadraticCurveTo(w * 0.3, h * 0.64, w * 0.6, h * 0.665); p.quadraticCurveTo(w * 0.85, h * 0.68, w + 20, h * 0.65); p.lineTo(w + 20, h + 20); p.lineTo(-20, h + 20); p.closePath(); }), '#8f5f78', h * 0.65, h, 8);
  clay(g, oval(w * 0.6, h * 0.745, w * 0.36, h * 0.062), '#c58a8f', h * 0.68, h * 0.81, 6); fill(g, oval(w * 0.6, h * 0.738, w * 0.32, h * 0.045), '#dba79f'); for (let i = 0; i < 22; i++) { const x = r() * w, y = h * 0.83 + r() * h * 0.16; g.globalAlpha = 0.35; fill(g, oval(x, y, 26 + r() * 30, 8 + r() * 5), i % 2 ? '#7a4d6b' : '#a87288'); } g.globalAlpha = 1;
  for (const [x, y] of [[w - 34, h * 0.7], [w * 0.945 - 60, h * 0.655]]) { clay(g, poly(x - 9, y, x + 9, y, x + 6, y - 74, x - 6, y - 74), '#6b4a5f', y - 74, y, 3); clay(g, path((p) => { p.moveTo(x - 24, y - 92); p.quadraticCurveTo(x, y - 60, x + 24, y - 92); p.closePath(); }), '#ffcb3a', y - 92, y - 72, 3); glow(g, x, y - 112, 90, '#ffb54d', 0.7); fill(g, path((p) => { p.moveTo(x - 17, y - 92); p.bezierCurveTo(x - 26, y - 118, x - 4, y - 122, x, y - 148); p.bezierCurveTo(x + 8, y - 122, x + 25, y - 116, x + 17, y - 92); p.closePath(); }), '#ff8a3d'); fill(g, path((p) => { p.moveTo(x - 9, y - 92); p.quadraticCurveTo(x - 8, y - 112, x, y - 124); p.quadraticCurveTo(x + 10, y - 110, x + 9, y - 92); p.closePath(); }), '#ffe27a'); }
}
/** Kortet i vælgeren: trommen slås tre gange, og tre ildkugler springer op. */
export function kortKlap(g: G, t: number) {
  const u = t % 4, sl = [0.6, 1.05, 1.5], k = sl.filter((s) => u > s).length, p = sl.reduce((m, s) => (u > s ? Math.max(m, 1 - (u - s) * 5) : m), 0); sprite(g, 'klap-k', 280, 280, (q) => { const gr = q.createLinearGradient(0, -140, 0, 140); gr.addColorStop(0, '#3b3478'); gr.addColorStop(0.6, '#c2607f'); gr.addColorStop(1, '#ffb27d'); q.fillStyle = gr; q.fillRect(-140, -140, 280, 280); });
  for (let i = 0; i < k; i++) { const a = ease.back(clamp((u - sl[i]) / 0.35)); g.save(); g.translate((i - 1) * 72, lerp(40, -74, a) + Math.sin(t * 4 + i) * 3 - (i === 1 ? 14 : 0)); g.scale(0.92, 0.92); ildkugle(g, t + i); g.restore(); } g.save(); g.translate(0, 40); g.scale(0.7 * (1 + p * 0.06), 0.7 * (1 - p * 0.1)); sprite(g, 'klap-tromme', 400, 330, tromme); g.restore();
}

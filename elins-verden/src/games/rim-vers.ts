import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, live, oval, path, poly, shadow, sprite } from '../art/kit';
import { glow, wash } from '../art/envs';
import { FIGS } from '../art/figures';
import { sprite2 } from '../art/places';
import { TOSSEBAG, TOSSET, VERSENE, ordbillede, tosse, udsigt, vers, versLinje, type Bag, type Q, type Tosset, type VersId } from '../art/vers';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { WORDS, firstOf, word, type WordId } from '../words';
import { FAMS, cardRow, clash, fam, hop, nod, quiet, spare, wordCard } from './rim';
import { DrypTur } from './dryptur';

/**
 * slut = vælg slutordet. passer = to rimer, men kun ét passer til historien. dryp = Dryp gætter, og hun dømmer.
 * to = to vers på én gang. tosse = hun vælger selv to rimord, og så sker det.
 */
export const TYPER = { slut: [1, 5], tosse: [1, 8], dryp: [2, 7], passer: [3, 8], to: [5, 8] } satisfies Typer<string>;
export type Slags = keyof typeof TYPER;
/** Kortene på bordet til et eller to vers. Ren, så tests/opgaver.mjs kan prøve tusinder. */
export function lavVers(type: Slags, lv: number, vaelg: (navn: string, l: VersId[]) => VersId = (_, l) => pick(l)): { vers: VersId[]; cards: WordId[] } {
  const med = VERSENE.filter((v) => vers(v).naer), v1 = vaelg(type === 'passer' ? 'rim.vers.passer' : 'rim.vers', type === 'passer' ? med : VERSENE), valgt = [v1];
  if (type === 'to') valgt.push(vaelg('rim.vers', VERSENE.filter((v) => !clash(vers(v).b, vers(v1).b) && !clash(vers(v).a, vers(v1).a))));
  const cards = valgt.map((v) => vers(v).b), forbudt = (w: WordId) => valgt.some((v) => { const o = vers(v); return clash(w, o.b) || clash(w, o.a) || w === o.a; }) || cards.some((c) => c === w || clash(c, w));
  const til = (l: WordId[], n: number) => { for (const w of shuffle(l)) if (n > 0 && !forbudt(w)) { cards.push(w); n--; } };
  if (type === 'passer') cards.push(pick(vers(v1).naer!));
  // Fra niveau 3 ligger der et ord, som passer til historien, men ikke rimer, og fra niveau 5 ét, der begynder ens
  if (lv >= 3) for (const v of valgt) til(vers(v).snyd ?? [], 1);
  if (lv >= 5) til(WORDS.filter((w) => firstOf(w) === firstOf(vers(v1).b)), 1);
  const n = type === 'to' ? 5 : type === 'passer' ? (lv < 5 ? 3 : 4) : lv === 1 ? 2 : lv < 4 ? 3 : 4; til(lv < 3 ? WORDS.filter((w) => !valgt.some((v) => vers(v).snyd?.includes(w))) : WORDS, n - cards.length);
  return { vers: valgt, cards: shuffle(cards.slice(0, n)) };
}
/** Tosserim: først en flok at vælge en helt fra, så et rim til ham. */
export function lavTosse(lv: number, vaelg: (l: string[]) => string = pick) {
  const f = [vaelg(Object.keys(FAMS).filter((k) => FAMS[k].length > 1))]; for (const k of shuffle(Object.keys(FAMS))) if (f.length < 3 && FAMS[k].length > 1 && !f.some((x) => clash(FAMS[x][0], FAMS[k][0]))) f.push(k);
  return { helte: f.map((k) => pick(FAMS[k])), rim: (a: WordId) => { const good = sample(FAMS[fam(a)].filter((w) => w !== a), lv < 4 ? 1 : 2), x: WordId[] = []; for (const w of shuffle(WORDS)) if (x.length < (lv < 3 ? 1 : lv < 6 ? 2 : 3) && !clash(w, a) && !x.some((y) => clash(y, w))) x.push(w); return { good, cards: shuffle([...good, ...x]) }; } };
}

/** En snekugle med et vers i. */
interface Kugle { v: VersId | null; x: number; y: number; k: number; /** Tid, siden ordet faldt på plads. */ s: number; ok: boolean; b?: WordId; /** Et forkert ord, som hænger og dingler lidt. */ fejl?: WordId; vild: number; /** Tosserimets helt er ikke valgt endnu. */ tom?: boolean; mode?: { a: WordId; b?: WordId; k: Tosset }; ud: number; node: Node; t: Target }
interface Kort { w: WordId; n: Node }
const R = 200;

/** Rimeren: verset mangler sit sidste ord, og når det er fundet, sker verset inde i snekuglen. */
export class RimVers extends Game {
  id = 'rim' as const;
  maxLevel = 8; need = 2;
  private kugler: Kugle[] = []; private cards: Kort[] = []; private hylde: { a: WordId; b: WordId; bag: Bag; k: number; x0: number; y0: number }[] = [];
  private busy = true; private chat = 0; private miss = 0; private loest: () => void = () => {};
  private type: Slags = 'slut'; private tur: DrypTur | null = null; private rim: Node | null = null;
  private helt: ((w: Kort) => void) | null = null; private godt: WordId[] = []; private glad = 0; private sne: { a: number; r: number; v: number; z: number }[] = []; private hoert = new Set<Slags>();
  private get cx() { return this.w / 2 + 6; }
  private get cy() { return this.h * 0.375; }

  setup() {
    const r = seeded(12); this.sne = Array.from({ length: 46 }, () => ({ a: r() * TAU, r: 30 + r() * 160, v: 0.5 + r(), z: r() }));
    const x = Math.min(this.w - 96, this.cx + 356); this.rim = this.add((g) => { g.translate(0, -150); live(g, 'vers-rim', 320, 400, (k) => { k.translate(0, 150); FIGS.rim.draw(k, { t: this.t, seed: 1, happy: this.glad > 0, look: { x: -0.7, y: 0.1 } }); }); }, { x, y: this.h * 0.735, z: 6, hitW: 130, hitH: 230, hitY: -115, tag: 'rim' });
    this.rim.onDown = () => { this.glad = 1.4; FIGS.rim.tap(); sfx.ice(); this.kugler.forEach((k) => (k.vild = 1)); };
  }
  private ny(v: VersId | null, i = 0, n = 1): Kugle {
    const x = this.cx + (n > 1 ? (i ? 152 : -156) : 0), y = this.cy + (n > 1 ? 34 : 0), k = n > 1 ? 0.71 : 1.02;
    const o: Kugle = { v, x, y, k, s: 0, ok: false, vild: 1, ud: 0, node: null!, t: { x, y, r: 0 } }; o.node = this.add((g) => this.tegn(g, o), { x, y, z: 5, scale: 0.3, alpha: 0, hitW: 380, hitH: 400, tag: 'kugle' + i });
    o.t = { x, y, r: R * k + 34, node: o.node, open: () => !o.ok && !o.fejl }; o.node.onDown = () => { o.vild = 1; hiss(5200, { to: 7600, dur: 0.4, vol: 0.07 }); if (!this.busy && this.type !== 'tosse') this.repeat(); };
    void this.tween(o.node, { scale: k, alpha: 1 }, 0.55, ease.back); sfx.magic(); return o;
  }
  private rens() { for (const k of this.kugler) void this.tween(k.node, { alpha: 0, scale: k.k * 0.7 }, 0.3, ease.in).then(() => (k.node.dead = true)); this.kugler = []; for (const c of this.cards) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (c.n.dead = true)); } this.cards = []; }

  async round(i: number) {
    const lv = this.level, plays = store.plays['rim.vers'] ?? 1; this.godt = []; this.type = !i && plays <= 1 ? 'slut' : opgave('rim.vers', TYPER, lv); this.rens(); this.miss = 0; this.busy = true;
    if (!i && plays <= 2) { this.glad = 2; await this.after(say('vers.velkommen')); }
    if (this.type === 'tosse') await this.tossen(lv); else await this.verset(lv);
    this.hint = null; await this.wait(0.25);
  }

  // ---- Et vers ----
  private async verset(lv: number) {
    const o = lavVers(this.type, lv, (n, l) => nyt(n, l)), to = o.vers.length > 1, done = new Promise<void>((r) => (this.loest = r));
    this.kugler = o.vers.map((v, i) => this.ny(v, i, o.vers.length)); this.godt = o.vers.map((v) => vers(v).b); this.treat = this.godt.find((w) => !store.stickers.includes(w)) ?? this.godt[0];
    const l = o.vers.map(versLinje);
    if (this.type === 'dryp') { this.prompt = l; await this.dryps(o.vers[0], o.cards); if (this.kugler[0].ok) { await this.slut(); return; } }
    else { this.deal(o.cards); this.aaben(); void this.fortael(l, to); }
    await done; this.hint = null; await this.slut();
  }
  private aaben() { this.busy = false; this.hint = () => { const m = this.next(); return m && { from: { x: m[0].x, y: m[0].y }, to: m[1] }; }; }
  /** Første gang siges reglen for den slags opgave først. */
  private async fortael(l: Line[], to: boolean) {
    const me = ++this.chat, regel: Line[] = this.hoert.has(this.type) ? [] : to ? ['vers.to'] : this.type === 'passer' ? ['vers.passer'] : []; this.hoert.add(this.type); this.prompt = l;
    await this.ask(...regel, ...l); this.prompt = l; if (this.level < 6) await this.laes(me);
  }
  private async laes(me: number) { for (const c of [...this.cards]) { if (speaking || me !== this.chat || this.busy || !c.n.enabled) return; hop(this, c.n); await this.after(say(word(c.w))); } }
  private deal(ws: WordId[], tag = 'kort:') {
    const { s, y, x: at } = cardRow(this.w, this.h, this.cx, ws.length);
    this.cards = ws.map((w, k) => {
      const x = at(k), c: Kort = { w, n: this.add((g) => wordCard(g, w, s, '#c3b0f2'), { x, y: this.h + 130, z: 30 + k, hitW: Math.max(110, s), hitH: s + 14, tag: tag + w }) };
      c.n.drag = { home: { x, y }, targets: () => (this.busy ? [] : this.kugler.map((q) => q.t)), accepts: (t) => this.passer(c, t), onPick: () => { this.chat++; this.card(word(w)); }, onAccept: (t) => this.tag(c, this.kugler.find((q) => q.t.x === t.x)!), onReject: (t) => void this.nej(c, this.kugler.find((q) => q.t.x === t.x)!) };
      void this.tween(c.n, { y }, 0.5, ease.back, 0.1 + k * 0.08).then(() => sfx.tick()); return c;
    });
  }
  private passer(c: Kort, t: Target) { if (this.type === 'tosse') return this.helt !== null || this.godt.includes(c.w); const k = this.kugler.find((q) => q.t.x === t.x); return !!k?.v && vers(k.v).b === c.w; }
  private tag(c: Kort, k: Kugle) {
    this.chat++; this.cards = this.cards.filter((q) => q !== c); c.n.dead = true; k.vild = 1; if (this.helt) { this.helt(c); return; }
    this.saet(k, c.w); const last = this.kugler.every((q) => q.ok); this.right(k.x, k.y, '#ffe38a', last ? 0 : 5); if (last) { this.busy = true; this.loest(); }
    else { const n = this.kugler.find((q) => !q.ok)!; this.prompt = [versLinje(n.v!)]; void quiet(this, 0.7).then(() => { if (!this.busy) void say(versLinje(k.v!), word(c.w)); }); }
  }
  private saet(k: Kugle, w: WordId) { k.ok = true; k.b = w; k.s = 0.01; k.fejl = undefined; k.node.poke(5); this.glad = 3; sfx.magic(); if (this.making?.k !== 'is' || Math.random() < 0.6) this.making = { k: 'is', words: [k.mode ? k.mode.a : vers(k.v!).a, w] }; }
  /** Hele verset siges, mens det sker inde i kuglen. */
  private async slut() {
    await quiet(this, 0.8); for (const k of this.kugler) { k.vild = 0.5; await this.after(say(versLinje(k.v!), word(k.b!))); if (this.kugler.length > 1) await this.wait(0.2); }
    const t = this.kugler[0]; if (t.s < 5.2) await this.wait(Math.min(1.8, 5.2 - t.s)); if (Math.random() < 0.5) void say(pick(['vers.sjov1', 'vers.sjov2', 'vers.sjov3'] as const)); await quiet(this, 2.5); this.gem();
    await this.wait(0.5);
  }
  /** Kuglen bliver lille og flyver op på hylden til de andre. */
  private gem() { for (const k of this.kugler) if (this.hylde.length < 7) { const h = { a: k.mode?.a ?? vers(k.v!).a, b: k.b!, bag: k.mode ? TOSSEBAG[k.mode.k] : vers(k.v!).bag, k: 0, x0: k.x, y0: k.y }; this.hylde.push(h); void this.tween(h, { k: 1 }, 0.8, ease.inOut).then(() => bell(1318 + this.hylde.length * 90, 0.2)); } sfx.whoosh(); this.rens(); }

  /** Forklaringen skifter: rimer det, og passer det? Så færre kort, og til sidst svaret. */
  private async nej(c: Kort, k: Kugle) {
    const me = ++this.chat, tos = this.type === 'tosse', a = tos ? k.mode!.a : vers(k.v!).a, rimer = fam(c.w) === fam(a), ok = (q: Kort) => this.godt.includes(q.w), out = spare(this.cards, c, ok, ++this.miss); k.vild = 0.8; c.n.rot = 0.5;
    const anden = this.kugler.find((q) => q !== k && q.v && vers(q.v).b === c.w), svar = this.cards.find((q) => (tos ? ok(q) : vers(k.v!).b === q.w));
    if (out.length) { this.cards = this.cards.filter((q) => !out.includes(q)); for (const q of out) { q.n.enabled = false; void this.wait(0.6).then(() => { sfx.whoosh(); return this.tween(q.n, { y: this.h + 150, rot: 0.5 }, 0.4, ease.in); }).then(() => (q.n.dead = true)); } }
    await quiet(this, 0.7); if (me !== this.chat) { this.mistakes++; return; }
    if (this.miss > 1 && !out.length && svar) { hop(this, svar.n); this.wrong(word(a), word(svar.w), 'rim.passer'); }
    else this.wrong(...((anden ? ['vers.anden'] : rimer ? ['vers.meningen', ...this.prompt] : this.miss > 1 ? [...this.prompt] : [word(a), word(c.w), 'rim.ikke']) as Line[]));
  }
  /** Dryp gætter på slutordet og hænger det op i kuglen. Hun dømmer. */
  private async dryps(v: VersId, cards: WordId[]) {
    const k = this.kugler[0], ret = Math.random() < 0.4, o = vers(v), forkert = cards.filter((w) => w !== o.b), gaet = ret ? o.b : (this.level > 3 && o.naer ? pick(o.naer) : forkert.find((w) => o.snyd?.includes(w)) ?? pick(forkert));
    this.dryp.react('think', 3); await this.after(say(...(this.hoert.has('dryp') ? [] : ['vers.dryp' as Line]), versLinje(v), word(gaet))); this.hoert.add('dryp'); k.fejl = gaet; k.vild = 1; sfx.plop(); await this.wait(0.35);
    const d = (this.tur = new DrypTur(this, ret)); this.hint = nod(d); const dom = d.judge(this.cx, this.h * 0.86); void this.ask(versLinje(v), word(gaet), 'tur.rigtigt'); const good = await dom; this.tur = this.hint = null;
    if (!good) this.mistakes++; if (ret) { this.saet(k, o.b); this.right(k.x, k.y, '#ffe38a'); return; }
    k.fejl = undefined; k.vild = 1; sfx.pop(); this.prompt = [versLinje(v)]; this.deal(cards.length > 2 ? cards : shuffle([o.b, gaet])); this.aaben(); const me = ++this.chat; void this.ask(versLinje(v)).then(() => this.laes(me));
  }

  // ---- Tosserim ----
  private async tossen(lv: number) {
    const o = lavTosse(lv, (l) => nyt('rim.vers.tosse', l)), slags = nyt('rim.vers.leg', TOSSET), k = this.ny(null); this.kugler = [k]; k.mode = { a: o.helte[0], k: slags }; k.tom = true;
    const helt = new Promise<WordId>((r) => (this.helt = (c) => r(c.w))); this.deal(o.helte, 'helt:'); this.aaben(); const me = ++this.chat; void this.ask('vers.tosse').then(() => this.laes(me));
    const a = await helt; this.helt = null; this.busy = true; k.mode.a = a; k.tom = false; sfx.snap(); fx.sparkle(k.x, k.y, '#ffe38a', 10, 260); for (const c of this.cards) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (c.n.dead = true)); } this.cards = []; await this.wait(0.45);
    const r = o.rim(a), done = new Promise<void>((q) => (this.loest = q)); this.godt = r.good; this.treat = [a, ...r.good].find((w) => !store.stickers.includes(w)) ?? a; this.miss = 0; this.deal(r.cards); this.aaben(); const m2 = ++this.chat; void this.ask('rim.hvad', word(a)).then(() => this.laes(m2));
    await done; this.hint = null; k.mode.b = k.b; await quiet(this, 0.8); await this.after(say(word(a), `vers.t.${slags}`, word(k.b!))); if (k.s < 5) await this.wait(5 - k.s); await this.after(say(pick(['vers.sjov1', 'vers.sjov2', 'vers.sjov3'] as const))); this.gem(); await this.wait(0.5);
  }

  private next(): [Node, Pt] | null { if (this.busy) return null; for (const c of this.cards) if (c.n.enabled) for (const k of this.kugler) if ((!k.ok || this.helt) && this.passer(c, k.t)) return [c.n, { x: k.x, y: k.y }]; return null; }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const n = this.next(); if (!n || this.finished || !this.cards.every((c) => c.n.y < this.h)) return null;
    const p = (q: Node): Pt => ({ x: q.x, y: q.y }), k = this.kugler.find((q) => q.x === n[1].x)!, bad = this.cards.find((c) => c.n.enabled && !this.passer(c, k.t)); return { drag: [p(n[0]), n[1]], ...(bad && { wrong: { drag: [p(bad.n), n[1]] as [Pt, Pt] } }) };
  }
  update(dt: number) {
    this.glad = Math.max(0, this.glad - dt);
    for (const k of this.kugler) { k.vild = Math.max(0, k.vild - dt * 0.42); k.ud += dt; if (k.ok) { const foer = k.s; k.s += dt; if (Math.floor(foer * 1.4) !== Math.floor(k.s * 1.4) && k.s < 6) tone(rand(700, 500), { to: 900, dur: 0.06, vol: 0.06 }); } }
  }

  // ---- Tegning ----
  drawBack(g: G) {
    sprite2(g, 'vers-bag', this.w, this.h, (q) => rum(q, this.w, this.h, this.cx));
    this.hylde.forEach((h, i) => { const [x, y] = plads(i, this.w, this.h), k = h.k, s = lerp(1, 0.21, k); g.save(); g.translate(lerp(h.x0, x, k), lerp(h.y0, y, k) - Math.sin(k * Math.PI) * 60); g.scale(s, s); lille(g, h.a, h.b, h.bag); g.restore(); });
  }
  private tegn(g: G, k: Kugle) {
    const { t } = this, tom = k.tom, v = k.v ? vers(k.v) : null, near = k.t.near;
    g.save(); g.translate(0, 230); sprite(g, 'vers-fod', 440, 200, (q) => { q.translate(0, -230); fod(q); }); g.restore();
    if (near) glow(g, 0, 0, 290, '#fff2b0', 0.8);
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); udsigt(g, v ? v.bag : TOSSEBAG[k.mode!.k]);
    const q: Q = { g, t, s: k.ok ? k.s : 0, ic: (w, x, y, s = 1, r = 0, f = false) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(f ? -s : s, s); ordbillede(g, w); g.restore(); } };
    const hul = v ? v.hul : tom ? [0, 20] as const : [78, 40] as const;
    if (v) v.tegn(q); else if (k.ok) tosse(q, k.mode!.a, k.b!, k.mode!.k); else if (!tom) q.ic(k.mode!.a, -66, 40, 1.15, Math.sin(t * 3) * 0.06);
    if (!k.ok) {
      const p = 1 + Math.sin(t * 4) * 0.06 + (near ? 0.15 : 0), [x, y] = hul; g.save(); g.translate(x, y); g.scale(p, p);
      if (k.fejl) { g.rotate(Math.sin(t * 3) * 0.14); fill(g, circle(0, 0, 62), 'rgba(255,255,255,.82)'); g.scale(0.82, 0.82); ordbillede(g, k.fejl); }
      else { fill(g, circle(0, 0, 45), 'rgba(255,255,255,.72)'); g.rotate(t * 0.4); g.strokeStyle = '#8f6fe0'; g.lineWidth = 5.5; g.lineCap = 'round'; g.setLineDash([13, 15]); g.beginPath(); g.arc(0, 0, 45, 0, TAU); g.stroke(); g.setLineDash([]); g.rotate(-t * 0.4); starPath(g, 17); g.fillStyle = '#8f6fe0'; g.fill(); }
      g.restore();
    }
    // Sneen: lægger sig, og hvirvler op, når kuglen bliver rystet
    g.fillStyle = '#ffffff'; for (const f of this.sne) { const u = k.vild, x = Math.cos(f.a + t * (0.25 + u * 4) * f.v) * f.r, y = lerp(((f.z * 400 + t * 34 * f.v) % 400) - 200, Math.sin(f.a + t * (0.3 + u * 4) * f.v) * f.r, clamp(u * 1.6)); g.globalAlpha = 0.45 + u * 0.5; g.beginPath(); g.arc(x, y, 2.6 + f.v * 2.4, 0, TAU); g.fill(); }
    g.restore();
    sprite(g, 'vers-glas', 440, 440, glas);
  }
}

/** Hylderne: fire kugler til venstre, tre til højre over prinsessen. */
const plads = (i: number, w: number, h: number): [number, number] => ([[212, h * 0.275], [w - 218, h * 0.275], [212, h * 0.485], [w - 134, h * 0.275], [w - 50, h * 0.275], [300, h * 0.275], [300, h * 0.485]] as [number, number][])[i];
const lille = (g: G, a: WordId, b: WordId, bag: Bag) => sprite(g, `vers-lille${a}${b}${bag}`, 440, 480, (q) => {
  q.translate(0, -20); q.save(); q.translate(0, 0); fod(q); q.save(); q.beginPath(); q.arc(0, 0, R, 0, TAU); q.clip(); udsigt(q, bag); q.restore();
  for (const [w, x, y] of [[a, -72, 14], [b, 72, 34]] as const) { q.save(); q.translate(x, y); q.scale(1.2, 1.2); ordbillede(q, w); q.restore(); } glas(q); q.restore();
}, 0.4);
/** Foden af udskåret træ med en guldstjerne. */
function fod(g: G) {
  shadow(g, 0, 262, 200, 0.3); const c = '#8a5bd0'; clay(g, path((p) => { p.moveTo(-128, 160); p.quadraticCurveTo(-120, 214, -164, 244); p.quadraticCurveTo(-170, 262, -150, 264); p.lineTo(150, 264); p.quadraticCurveTo(170, 262, 164, 244); p.quadraticCurveTo(120, 214, 128, 160); p.closePath(); }), c, 160, 264, 8);
  clay(g, box(-172, 238, 344, 28, 14), light(c, 0.12), 238, 266, 5); for (const s of [-1, 1]) line(g, '#ffd75e', 5, (q) => { q.moveTo(s * 44, 222); q.quadraticCurveTo(s * 84, 236, s * 112, 214); }); g.save(); g.translate(0, 220); starPath(g, 21); g.fillStyle = dark('#ffcb3a', 0.2); g.fill(); g.translate(0, -2.5); starPath(g, 19); g.fillStyle = '#ffd75e'; g.fill(); g.restore();
}
function glas(g: G) {
  const gr = g.createRadialGradient(-40, -60, 60, 0, 0, R + 4); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.78, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,130,220,.42)'); g.fillStyle = gr; g.fill(circle(0, 0, R + 2));
  g.strokeStyle = '#eaf6ff'; g.lineWidth = 9; g.stroke(circle(0, 0, R + 2)); g.strokeStyle = 'rgba(120,130,210,.35)'; g.lineWidth = 3; g.stroke(circle(0, 0, R + 7));
  g.globalAlpha = 0.75; line(g, '#ffffff', 15, (q) => q.arc(0, 0, R - 22, Math.PI * 1.08, Math.PI * 1.32)); line(g, '#ffffff', 11, (q) => q.arc(0, 0, R - 22, Math.PI * 1.38, Math.PI * 1.42)); g.globalAlpha = 0.3; line(g, '#ffffff', 9, (q) => q.arc(0, 0, R - 18, 0.2, 0.75)); g.globalAlpha = 1;
}
/** Tårnkammeret om aftenen: rundt vindue, hylder af is og et lunt tæppe. */
function rum(g: G, w: number, h: number, cx: number) {
  wash(g, w, 0, h, '#4b479f', '#7467c4', '#a593df'); for (let y = 0, r = 0; y < h * 0.78; y += 54, r++) for (let x = (r % 2) * -60; x < w; x += 120) { g.save(); g.globalAlpha = 0.07 + ((x * 7 + y) % 5) * 0.012; fill(g, box(x + 4, y + 4, 112, 46, 13), '#ffffff'); g.restore(); }
  glow(g, cx, h * 0.38, 430, '#c9bcff', 0.65);
  // Vindue mod nordlyset bag prinsessen
  const vx = w - 70, vy = h * 0.5; clay(g, circle(vx, vy, 92), '#cfc4fa', vy - 92, vy + 92, 7); const p = circle(vx, vy, 74); g.save(); g.clip(p); wash(g, w, vy - 80, vy + 80, '#262a70', '#5560b8', '#8fa0ea'); glow(g, vx - 30, vy - 20, 84, '#7ff0d0', 0.6, 0.45); for (let i = 0; i < 12; i++) fill(g, circle(vx - 66 + ((i * 53) % 134), vy - 66 + ((i * 31) % 90), 1.8), '#fff3c9'); fill(g, poly(vx - 90, vy + 80, vx - 40, vy + 22, vx, vy + 50, vx + 44, vy + 14, vx + 90, vy + 80), '#dfe9ff'); g.restore();
  // Hylder
  for (const [x, y, b] of [[166, h * 0.275 + 58, 200], [166, h * 0.485 + 58, 200], [w - 262, h * 0.275 + 58, 250]]) { g.save(); g.globalAlpha = 0.18; fill(g, box(x + 6, y + 14, b, 16, 8), '#1f1a55'); g.restore(); clay(g, box(x, y, b, 18, 9), '#d9ecff', y, y + 18, 4); for (let i = 0; i < b / 26; i++) fill(g, poly(x + 10 + i * 25, y + 16, x + 24 + i * 25, y + 16, x + 17 + i * 25, y + 26 + ((i * 7) % 4) * 4), '#e9f6ff'); }
  // Gulv og tæppe
  const gy = h * 0.71; wash(g, w, gy, h, '#7d62c8', '#5b47a6'); for (let i = 0; i < 9; i++) line(g, 'rgba(255,255,255,.08)', 4, (q) => { q.moveTo(cx + (i - 4) * 110, gy); q.lineTo(cx + (i - 4) * 210, h); }); clay(g, box(-10, gy - 10, w + 20, 18, 6), '#cfc4fa', gy - 10, gy + 8, 4);
  clay(g, oval(cx + 20, h * 0.79, w * 0.41, h * 0.078), '#ff8fba', h * 0.71, h * 0.87, 6); fill(g, oval(cx + 20, h * 0.788, w * 0.37, h * 0.062), '#ffb8d3'); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; fill(g, circle(cx + 20 + Math.cos(a) * w * 0.34, h * 0.788 + Math.sin(a) * h * 0.05, 5), '#fff6e6'); }
  // Lygte og guirlande i loftet
  for (const s of [0, 1]) { const x = s ? w * 0.86 : w * 0.17; line(g, '#cfc4fa', 4, (q) => { q.moveTo(x, 0); q.lineTo(x, 34); }); glow(g, x, 58, 120, '#ffd27a', 0.7); clay(g, box(x - 19, 34, 38, 46, 10), '#ffc25a', 34, 80, 4); fill(g, box(x - 11, 42, 22, 30, 7), '#fff6d0'); }
}
/** Et vers til kortet i vælgeren. */
export function kortVers(g: G, t: number) {
  const u = t % 7, s = u > 1.6 ? u - 1.6 : 0; fill(g, box(-140, -140, 280, 280, 0), '#6d61bd'); glow(g, 0, -10, 150, '#cfc4ff', 0.8); g.save(); g.translate(0, -24); g.scale(0.5, 0.5); fod(g); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); udsigt(g, 'stue');
  vers('hat').tegn({ g, t, s, ic: (w, x, y, k = 1, r = 0, f = false) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(f ? -k : k, k); ordbillede(g, w); g.restore(); } });
  g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) { g.globalAlpha = 0.8; g.beginPath(); g.arc(Math.sin(i * 7.3 + t * 0.7) * 180, ((i * 71 + t * 46) % 400) - 200, 6, 0, TAU); g.fill(); } g.globalAlpha = 1; g.restore(); glas(g); g.restore(); gloss(g, 0, 0, 0, 0);
}

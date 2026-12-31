import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, oval, path, poly, shadow, sprite, live } from '../art/kit';
import { icon } from '../art/icons';
import { drawElin } from '../art/elin';
import { hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { WORDS, firstOf, letter, rhymeOf, spell, word, type WordId } from '../words';
import { GLYPHS, glyph, upper, walk } from './skriv';
import { brings, cardRow, hop, nod, quiet, spare, wordCard } from './rim';
import { DrypTur } from './dryptur';
import { motif } from '../art/made';

// ---- Forlyde ----
/** H'et i hjerte og hjul er stumt, og en drage spiser ikke en drage. */
const ALL = WORDS.filter((w) => w !== 'hjerte' && w !== 'hjul' && w !== 'drage');
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'y', 'ae', 'oe', 'aa'];
/** Ord med én tydelig konsonant forrest (sol, ikke stol). */
const CLEAR = ALL.filter((w) => !VOWELS.includes(firstOf(w)) && /^.[aeiouyæøå]/.test(spell(w)));
/** Lyde, der er svære at høre forskel på. Aldrig sammen på niveau 1–2. */
const ALIKE = ['bp', 'bd', 'dt', 'gk', 'mn', 'vf', 'sf', 'bv', 'pt', 'kt'];
const alike = (a: string, b: string) => ALIKE.some((p) => p.includes(a) && p.includes(b));
/** Vokaler, hvor navn og lyd løber sammen. */
const BLUR = [['aa', 'o'], ['ae', 'e'], ['u', 'o'], ['oe', 'e'], ['i', 'e'], ['a', 'ae']];
const blur = (a: string, b: string) => BLUR.some((p) => p.includes(a) && p.includes(b));
const TILES = ['a', 'b', 'd', 'e', 'f', 'g', 'h', 'i', 'k', 'l', 'm', 'n', 'o', 'r', 's', 't', 'u', 'v', 'ae', 'oe', 'aa', 'p'];
export const TILE_C = [PAL.pink, PAL.blue, PAL.orange, PAL.purple, PAL.green, PAL.red];

/** Ét kort: et ord eller (niveau 5) et bogstav. */
type Bite = { w: WordId; l?: undefined } | { l: string; w?: undefined };
/** Forbilledet er et ord eller barnets eget navn. */
type Model = WordId | 'elin';
/**
 * ligesom/som/to = lyden høres i et ord (som og to viser også bogstavet), hvilket/med = bogstavets navn. uden = den, der IKKE begynder sådan.
 * makker = find selv to, der begynder ens. slut = den sidste lyd. spis = dragen æder den første lyd: hvad er der tilbage?
 */
export const TYPER = { ligesom: [1, 3], som: [2, 5], uden: [2, 6], to: [3, 6], hvilket: [4, 8], med: [4, 8], makker: [5, 8], slut: [6, 8], spis: [7, 8] } satisfies Typer<string>;
export type Mode = keyof typeof TYPER;
/** Uden den første lyd bliver ordet til et andet ord. */
const SPIS: [WordId, WordId][] = [['baal', 'aal'], ['kost', 'ost'], ['mand', 'and'], ['vand', 'and'], ['tand', 'and']];
/** Den sidste lyd er tydelig og skrives, som den lyder. */
const SLUT: Record<string, WordId[]> = { s: ['hus', 'mus', 'bus', 'is', 'gris'], l: ['sol', 'stol', 'bil', 'pil', 'aal', 'baal', 'skaal'], n: ['kanin', 'delfin', 'banan', 'ballon', 'rosin', 'appelsin', 'telefon'], k: ['sok', 'kok', 'fisk'] };
const TYDELIG: WordId[] = [...Object.values(SLUT).flat(), 'ko', 'sko', 'bro', 'fe', 'te', 'ske', 'kat', 'hat', 'skat', 'hest', 'vest', 'fest', 'ost', 'elefant', 'lampe', 'dukke', 'krone', 'svane', 'rose', 'pose', 'loeve', 'maane'];
const ender = (w: WordId) => spell(w).at(-1)!;
interface Task { mode: Mode; l: string; model: Model | null; good: Bite[]; cards: Bite[] }
const said = (m: Model) => word(m as WordId), nameOf = (b: Bite) => (b.w ? word(b.w) : letter(b.l!));
/** Bogstaver, hvis navn begynder med lyden æ. */
const AE = 'flmnrs';
interface Card { b: Bite; n: Node; lit: { k: number } }
const same = (a: Bite, b: Bite) => a.w === b.w && a.l === b.l;

/** Laver en opgave. Ren, så tests/opgaver.mjs kan løse tusinder af dem. */
export function lavLyd(mode: Mode, lv: number, i = 0, elin = false, vaelg: (l: string[]) => string = pick): Task {
  const by = (p: WordId[], l: string) => p.filter((w) => firstOf(w) === l), firsts = (p: WordId[], n: number) => [...new Set(p.map(firstOf))].filter((l) => by(p, l).length >= n), bites = (w: WordId[]): Bite[] => w.map((x) => ({ w: x }));
  /** n ord med hver sin forlyd, alle forskellige fra l. */
  const others = (p: WordId[], l: string, n: number, ok: (w: WordId) => boolean) => { const r: WordId[] = []; for (const w of shuffle(p)) if (r.length < n && firstOf(w) !== l && !r.some((x) => firstOf(x) === firstOf(w)) && ok(w)) r.push(w); return r; };
  if (mode === 'uden') { // tre, der begynder ens, og én, der ikke gør
    const pool = lv < 5 ? CLEAR : ALL, n = lv < 4 ? 2 : 3, l = vaelg(firsts(pool, n)), ens = sample(by(pool, l), n), [x] = others(pool, l, 1, (w) => !(lv < 5 ? alike : blur)(firstOf(w), l) && !blur(firstOf(w), l));
    return { mode, l, model: null, good: bites([x]), cards: shuffle(bites([...ens, x])) };
  }
  if (mode === 'makker') { const l = vaelg(firsts(CLEAR, 2)), par = sample(by(CLEAR, l), 2), x = others(ALL, l, lv > 6 ? 3 : 2, (w) => !alike(firstOf(w), l)); return { mode, l, model: null, good: bites(par), cards: shuffle(bites([...par, ...x])) }; }
  if (mode === 'slut') { const l = vaelg(Object.keys(SLUT)), [model, g] = sample(SLUT[l], 2), x = shuffle(WORDS).filter((w) => TYDELIG.includes(w) && ender(w) !== l).slice(0, lv > 7 ? 3 : 2); return { mode, l, model, good: bites([g]), cards: shuffle(bites([g, ...x])) }; }
  if (mode === 'spis') {
    const f = vaelg(SPIS.map((p) => p[0])), [model, g] = SPIS.find((p) => p[0] === f)!, ens = by(CLEAR, firstOf(model)).filter((w) => w !== model), rim = WORDS.filter((w) => rhymeOf(w) === rhymeOf(model) && w !== model && w !== g);
    return { mode, l: firstOf(model), model, good: bites([g]), cards: shuffle(bites([g, ...sample(rim, 1), ...sample(ens.filter((w) => rhymeOf(w) !== rhymeOf(model)), lv > 7 ? 2 : 1)])) };
  }
  if (mode === 'ligesom' || mode === 'som' || mode === 'to') {
    const pool = lv < 3 ? CLEAR : ALL, k = mode === 'to' ? 2 : 1, n = lv > 2 ? 4 - k : lv + (i > 1 ? 1 : 0), l = elin ? 'e' : vaelg(firsts(pool, k + 1)), all = by(ALL, l);
    // Forbilledet har helst en ren forlyd (sol, ikke stol), så den er let at høre
    const model: Model = elin ? 'elin' : pick(by(CLEAR, l).length ? by(CLEAR, l) : all), good = sample((lv < 3 && !elin ? by(CLEAR, l) : all).filter((w) => w !== model), k);
    return { mode, l, model, good: bites(good), cards: shuffle(bites([...good, ...others(pool, l, n, (w) => (lv < 3 ? !alike(firstOf(w), l) && (elin || rhymeOf(w) !== rhymeOf(model as WordId)) : true) && !blur(firstOf(w), l))])) };
  }
  if (mode === 'med') { const l = vaelg(firsts(ALL, 1)), good = sample(by(ALL, l), 1); return { mode, l, model: null, good: bites(good), cards: shuffle(bites([...good, ...others(ALL, l, 3, (w) => !blur(firstOf(w), l) && !(AE.includes(l) && firstOf(w) === 'ae'))])) }; }
  const l = elin ? 'e' : vaelg(firsts(ALL, 1)), model: Model = elin ? 'elin' : pick(by(ALL, l)), n = lv < 6 ? 2 : 3, ok = shuffle(TILES).filter((x) => x !== l && !blur(x, l) && !(x === 'ae' && AE.includes(l)));
  // Lokkebrikker: en lyd, der ligner, og et bogstav inde fra ordet
  const lure = [ok.find((x) => alike(x, l)), ok.find((x) => spell(model as WordId).slice(1).toUpperCase().includes(upper(x)))].filter((x): x is string => !!x), bad = [...new Set([...lure, ...ok])].slice(0, n);
  return { mode, l, model, good: [{ l }], cards: shuffle<Bite>([{ l }, ...bad.map((x) => ({ l: x }))]) };
}

/** Bogstavdragen: sulten efter ord, der begynder med den rigtige lyd. */
export class Lyd extends Game {
  id = 'lyd' as const;
  maxLevel = 8;
  need = 3;
  private task!: Task;
  private cards: Card[] = [];
  private mouth!: Target; private beast!: Node;
  private busy = true; private fresh = false;
  private solved: () => void = () => {};
  canTurn = true; private tur: DrypTur | null = null;
  private miss = 0; private chat = 0;
  private d = { open: 0, belly: 0, chew: 0, happy: 0, talk: false, yuck: 0, burp: 0 };
  private b = { k: 0, lit: 0 };
  private eaten: WordId[] = [];
  private flames: { l: string; t: number; i: number }[] = [];
  private get dx() { return this.w / 2 + 40; }
  private get dy() { return this.h * 0.715; }
  private get mx() { return { x: this.dx, y: this.dy - 236 }; }
  private get bx() { return { x: Math.max(288, this.dx - 304), y: this.h * 0.36 }; }

  setup() {
    this.beast = this.add((g, n) => { const q = n.squash; g.scale((1 + q * 0.5) / (1 + q), (1 - q * 0.5) / (1 - q)); g.translate(0, -230); live(g, 'lyd-drage', 700, 600, (q2) => { q2.translate(0, 230); dragon(q2, { t: this.t, ...this.d, look: this.eye(n) }); }); }, { x: this.dx, y: this.dy, z: 5, hitW: 300, hitH: 400, hitY: -200, tag: 'drage' });
    this.beast.onDown = () => { if (this.busy) return; this.d.happy = 1; sfx.giggle(); this.repeat(); };
    this.add((g) => this.fires(g), { z: 100 });
    this.mouth = { ...this.mx, r: 175, node: this.beast };
    this.add((g) => this.thought(g), { ...this.bx, z: 6, hitW: 230, hitH: 230, tag: 'tanke' }).onDown = () => { const t = this.task; if (!t) return; if (t.model) void say(said(t.model)); else if (t.mode === 'med') void say(letter(t.l)); else this.repeat(); };
  }
  private eye(n: Node) { const f = this.finger, on = f && this.t - f.t < 2.5; return { x: clamp(((on ? f.x : n.x) - n.x) / 300, -1, 1), y: clamp(((on ? f.y : this.h * 0.8) - n.y + 330) / 330, -1, 1) }; }

  // ---- Opgaverne ----
  private make(i: number): Task {
    const lv = this.turn && this.level > 3 ? 3 : this.level, foerste = !i && (store.plays.lyd ?? 1) <= 1 && lv === 1;
    const type = foerste ? 'ligesom' : this.turn ? (lv < 3 ? 'ligesom' : 'som') : (opgave('lyd', TYPER, lv) as Mode);
    // Hver anden gang handler én opgave om Elins eget bogstav
    const elin = !this.turn && !this.elin && i > 0 && (store.plays.lyd ?? 1) % 2 === 1 && ['ligesom', 'som', 'to', 'hvilket'].includes(type); if (elin) this.elin = true;
    return lavLyd(type, lv, i, elin, (l) => nyt('lyd.bogstav', l));
  }
  private elin = false;
  private fits(b: Bite) { return this.task.good.some((g) => same(g, b)); }
  /** Opgaver, der handler om begyndelsen på ordet, viser bogstavet på kortet bagefter. */
  private get forrest() { return this.task.mode !== 'slut' && this.task.mode !== 'spis'; }

  async round(i: number) {
    const t = (this.task = this.make(i)), ws = [...t.good.map((b) => b.w), t.model].filter((w): w is WordId => !!w && w !== 'elin');
    this.eaten = []; this.v.spist = 0; this.b.lit = 0; this.b.k = 0; void this.tween(this.b, { k: 1 }, 0.5, ease.back, this.fresh ? 0.7 : 0);
    this.treat = ws.find((w) => !store.stickers.includes(w)) ?? ws[0]; this.fresh = !store.stickers.includes(this.treat);
    this.miss = 0; this.deal(t); const done = new Promise<void>((r) => (this.solved = r));
    if (this.turn) await this.dryps(t); else { this.open(); void this.present(t, i); }
    await done;
    this.hint = null; await this.burp(i);
  }
  /** Nu er det barnets tur. */
  private open() { this.busy = false; this.hint = () => { const m = this.next(); return m && { from: { x: m.x, y: m.y }, to: this.mouth }; }; }
  private question(t: Task): Line[] { return t.mode === 'uden' ? ['lyd.uden'] : t.mode === 'makker' ? ['lyd.makker'] : t.mode === 'slut' ? ['lyd.slut', said(t.model!)] : t.mode === 'spis' ? [said(t.model!), 'lyd.spis'] : t.mode === 'ligesom' ? [said(t.model!), 'lyd.ligesom', said(t.model!)] : t.mode === 'som' ? ['lyd.som', said(t.model!)] : t.mode === 'to' ? ['lyd.to', said(t.model!)] : t.mode === 'med' ? ['lyd.med', letter(t.l)] : [said(t.model!), 'lyd.hvilket']; }
  /** Svaret sagt højt: "Sol. Sok. De begynder ens." */
  private claim(t: Task, b: Bite): Line[] { return t.mode === 'uden' ? [word(b.w!), 'lyd.anden'] : t.mode === 'makker' ? [...t.good.map((x) => word(x.w!)), 'lyd.ens'] : t.mode === 'slut' ? [said(t.model!), word(b.w!), 'lyd.slutens'] : t.mode === 'spis' ? [said(t.model!), 'lyd.tilbage', word(b.w!)] : t.mode === 'hvilket' ? [said(t.model!), 'lyd.begynder', letter(b.l!)] : t.mode === 'med' ? [word(b.w!), 'lyd.begynder', letter(t.l)] : [said(t.model!), word(b.w!), 'lyd.ens']; }
  /** Dryp fodrer dragen. Når han tager fejl, er det helst med et ord, der rimer på det rigtige. */
  private async dryps(t: Task) {
    const ok = Math.random() < 0.34, bad = this.cards.filter((k) => !this.fits(k.b)), rime = t.model && t.model !== 'elin' ? rhymeOf(t.model) : null, c = ok ? this.cards.find((k) => this.fits(k.b))! : bad.find((k) => rime && k.b.w && rhymeOf(k.b.w) === rime) ?? pick(bad), rest = this.cards.filter((k) => k !== c);
    for (const k of this.cards) k.n.enabled = false; this.host.enabled = false; await this.wait(0.6);
    await this.after(say('tur.nu')); await Promise.all([this.after(say(...this.question(t))), this.wait(1).then(() => brings(this, c.n, { x: this.dx, y: this.dy - 128 }))]); void this.tween(c.n, { scale: 0.92 }, 0.2); c.n.poke(6); sfx.snap(); this.host.enabled = true;
    for (const k of rest) void this.tween(k.n, { y: this.h + 140 }, 0.35, ease.in);
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); const dom = d.judge(this.dx, this.h * 0.86); void this.ask(...this.claim(t, c.b), 'tur.rigtigt');
    const good = await dom; this.tur = this.hint = null;
    if (ok) { void this.eat(c); return; }
    this.ugh(c); void this.sendHome(c.n, 0.55); if (!good) await this.after(say('lyd.nej', ...(t.model ? [said(t.model)] : []), nameOf(c.b)));
    for (const k of this.cards) { k.n.enabled = true; if (k !== c) void this.sendHome(k.n, 0.5); } this.open(); void this.ask(...this.question(t));
  }
  private deal(t: Task) {
    const { s, y, x: at } = cardRow(this.w, this.h, this.dx, t.cards.length);
    this.cards = t.cards.map((b, k) => {
      const lit = { k: 0 }, x = at(k), c: Card = { b, lit, n: this.add((g) => { if (b.w) { wordCard(g, b.w, s, '#ffd08a'); if (lit.k > 0.01) { g.translate(-s * 0.36, -s * 0.36); g.scale(lit.k, lit.k); badge(g, this.task.mode === 'slut' ? ender(b.w) : firstOf(b.w), 38); } } else tile(g, b.l!, s, TILE_C[k % 6]); }, { x, y: this.h + 130, z: 30 + k, hitW: Math.max(110, s), hitH: s + 14, tag: 'kort:' + (b.w ?? b.l) }) };
      c.n.drag = { home: { x, y }, targets: () => (this.busy ? [] : [this.mouth]), accepts: () => this.fits(b), onPick: () => { this.chat++; this.d.talk = false; this.card(nameOf(b)); }, onAccept: () => void this.eat(c), onReject: () => this.spit(c) };
      void this.tween(c.n, { y }, 0.5, ease.back, 0.1 + k * 0.08).then(() => sfx.tick());
      return c;
    });
  }
  private async present(t: Task, i: number) {
    const l = this.question(t), me = ++this.chat; this.prompt = l;
    if (!i && (store.plays.lyd ?? 1) <= 2) { this.d.talk = true; await this.after(say('lyd.velkommen')); this.d.talk = false; if (speaking) return; }
    await this.ask(...l);
    if (t.mode !== 'hvilket') await this.read(me);
  }
  /** Siger kortene ét for ét, mens de hopper. Barnet må altid afbryde. */
  private async read(me: number) { for (const c of [...this.cards]) { if (speaking || me !== this.chat || this.busy || !c.n.enabled) return; hop(this, c.n); await this.after(say(nameOf(c.b))); } }
  private next() { return this.busy ? null : this.cards.find((c) => c.n.enabled && this.fits(c.b))?.n ?? null; }

  /** Dragen spytter noget ud. */
  private ugh(c: Card) {
    const { x, y } = this.mx; this.d.yuck = 0.9; this.d.chew = 0; c.n.rot = TAU * (c.n.drag!.home.x < x ? -1 : 1); fx.puff(x, y + 20, '#d8f5c0', 7); hiss(900, { to: 400, dur: 0.22, vol: 0.3 });
    if (c.b.w) void this.tween(c.lit, { k: 1 }, 0.4, ease.back, 0.35); if (this.task.model) void this.tween(this.b, { lit: 1 }, 0.4, ease.back, 0.35);
  }
  /** Forklaringen skifter for hver fejl: først de to lyde, så færre kort og kortene læst op, til sidst svaret sagt højt. */
  private async spit(c: Card) {
    const t = this.task, ok = (k: Card) => this.fits(k.b), me = ++this.chat, out = spare(this.cards, c, ok, ++this.miss); this.ugh(c);
    if (this.miss < 2) {
      this.d.talk = true; void this.wait(1.6).then(() => (this.d.talk = false));
      await this.no(me, ...(t.mode === 'spis' ? [said(t.model!), 'lyd.spisnej'] as Line[] : t.mode === 'slut' ? [word(c.b.w!), 'lyd.slutnej'] as Line[] : t.mode === 'uden' ? [word(c.b.w!), 'lyd.udennej'] as Line[] : ['lyd.nej'] as Line[]), ...(!this.forrest || t.mode === 'uden' ? [] : t.mode === 'makker' ? [word(c.b.w!)] : t.mode === 'med' ? [word(c.b.w!), 'lyd.begynder', letter(firstOf(c.b.w!))] as Line[] : [said(t.model!), ...(c.b.w ? [word(c.b.w)] : [])])); return;
    }
    if (!out.length) { const g = this.cards.find(ok)!; void this.wait(0.8).then(() => hop(this, g.n)); await this.no(me, ...this.claim(t, g.b)); return; }
    this.cards = this.cards.filter((k) => !out.includes(k));
    for (const k of out) { k.n.enabled = false; void this.wait(0.6).then(() => { sfx.whoosh(); return this.tween(k.n, { y: this.h + 150, rot: 0.5 }, 0.4, ease.in); }).then(() => (k.n.dead = true)); }
    await this.no(me, ...this.question(t)); await quiet(this, 7); void this.read(me);
  }
  private async no(me: number, ...l: Line[]) { await quiet(this, 0.7); if (me === this.chat) this.wrong(...l); else this.mistakes++; }
  /** Bogstavet lyser op, og så er bidden væk. */
  private async eat(c: Card) {
    const t = this.task, { x, y } = this.mx, last = t.good.every((g) => same(g, c.b) || !this.cards.some((k) => same(k.b, g))), w = c.b.w ?? t.model!;
    this.chat++; this.cards = this.cards.filter((k) => k !== c); c.n.z = 60; if (last) this.busy = true; this.right(x, y, '#ffb84d', last ? 0 : 5); this.idle = 0;
    void this.tween(c.lit, { k: 1.5 }, 0.35, ease.back); void this.tween(this.b, { lit: 1 }, 0.4, ease.back); this.d.happy = 1; this.hold = 0.55;
    void this.tween(c.n, { x, y: y + 6, scale: 0.86, rot: 0 }, 0.16);
    const me = this.chat, l: Line[] = t.mode === 'makker' && last || t.mode === 'uden' || !this.forrest ? this.claim(t, c.b) : [said(w), 'lyd.begynder', ...(last ? [] : [letter(t.l)])];
    if (t.mode === 'spis') void this.tween(this.v, { spist: 1 }, 0.5, ease.inOut);
    const talk = quiet(this, 0.7).then(() => (me === this.chat ? this.after(say(...l)) : undefined));
    await this.wait(0.55); void this.tween(c.n, { scale: 0.12, y: y + 34 }, 0.22, ease.in).then(() => { c.n.dead = true; }); await this.wait(0.16);
    this.d.chew = 0.85; sfx.munch(); if (c.b.w) this.eaten.push(c.b.w); void this.wait(0.75).then(() => { sfx.gulp(); void this.tween(this.d, { belly: Math.min(1, this.d.belly + (last ? 0.2 : 0.06)) }, 0.5, ease.elastic); this.beast.poke(4); });
    if (!last) return;
    await Promise.all([talk, this.wait(0.95)]); this.solved();
  }
  private hold = 0; private v = { spist: 0 };
  private async burp(i: number) {
    await quiet(this, 1.2); const { x, y } = this.mx, t = this.task, ild = t.mode === 'uden' ? firstOf(t.good[0].w!) : t.l; this.d.burp = 1; this.making = { k: 'ballon', letter: ild }; tone(105, { to: 58, type: 'sawtooth', dur: 0.42, vol: 0.16, attack: 0.03 }); sfx.blow(); this.flames.push({ l: ild, t: 0, i }); this.beast.poke(-6);
    for (let k = 0; k < 16; k++) fx.emit({ x, y: y + 10, vx: rand(620, 200), vy: rand(-40, -300), life: rand(0.7, 0.3), size: rand(24, 10), color: pick(['#ffb02e', '#ff7a2e', '#ffe38a']), kind: 'dot', drag: 0.05 });
    for (const [k, c] of this.cards.entries()) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 140, rot: rand(0.4, -0.4) }, 0.35, ease.in, k * 0.05).then(() => (c.n.dead = true)); }
    await this.after(say(letter(ild)));
    if (i === this.rounds - 1) { this.d.happy = 4; this.d.talk = true; void this.tween(this.d, { belly: 1.15 }, 0.6, ease.elastic); await this.after(say('lyd.maet')); this.d.talk = false; }
    else { await this.wait(0.35); if (i === 1) { this.d.talk = true; await this.after(say('lyd.mums')); this.d.talk = false; } }
    void this.tween(this.b, { k: 0 }, 0.25, ease.in);
  }

  update(dt: number) {
    const d = this.d; d.happy = Math.max(0, d.happy - dt); d.yuck = Math.max(0, d.yuck - dt); d.chew = Math.max(0, d.chew - dt); d.burp = Math.max(0, d.burp - dt * 1.4); this.hold = Math.max(0, this.hold - dt);
    const want = this.hold > 0 || this.mouth.near ? 1 : d.burp > 0.2 ? 0.75 : d.chew > 0 ? 0.12 + Math.abs(Math.sin(this.t * 11)) * 0.22 : d.yuck > 0.55 ? 0.6 : d.talk && speaking ? 0.18 + Math.abs(Math.sin(this.t * 12)) * 0.34 : this.drags.size ? 0.45 : 0;
    d.open += (want - d.open) * Math.min(1, dt * 14);
    for (const f of this.flames) { f.t += dt; if (f.t < 1.6 && Math.random() < 0.5) { const p = this.flameAt(f); fx.emit({ x: p.x + rand(70, -70), y: p.y + rand(60, -80), vy: rand(-60, -160), vx: rand(30, -30), life: 0.7, size: rand(12, 5), color: pick(['#ffb02e', '#ffe38a']), kind: 'dot' }); } }
  }
  /** Ildskyen flyver ud af munden, bliver stor og ender som en lille lygte i rækken øverst til højre. */
  private flameAt(f: { t: number; i: number }) {
    const a = ease.out(clamp(f.t / 0.55)), b = ease.inOut(clamp((f.t - 1.75) / 0.7)), m = this.mx, X = Math.min(this.w - 150, this.dx + 300), Y = this.h * 0.35;
    return { x: lerp(lerp(m.x + 40, X, a), this.w - 54 - (this.rounds - 1 - f.i) * 74, b), y: lerp(lerp(m.y, Y, a), 116, b), s: lerp(lerp(0.2, 2.25, a), 0.4, b), b };
  }

  // ---- Tegning ----
  drawBack(g: G) { super.drawBack(g); g.save(); g.translate(this.dx, this.dy + 40); sprite(g, 'lklippe', 820, 240, (q) => rock(q, 0, -40, this.h * 0.12 - 40)); g.restore(); }
  private thought(g: G) {
    const t = this.task, k = this.b.k, tt = this.t; if (!t || k < 0.01) return; g.scale(k, k);
    for (const [x, y, r] of [[128, 62, 17], [160, 84, 10]]) { g.save(); g.translate(x, y + Math.sin(tt * 2 + x) * 3); sprite(g, 'lprik' + r, r * 2 + 8, r * 2 + 8, (q) => clay(q, circle(0, 0, r), '#fffdf8', -r, r, 3)); g.restore(); }
    g.translate(0, Math.sin(tt * 1.6) * 4); sprite(g, 'ltanke', 290, 280, (q) => { const p = path((z) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; z.moveTo(Math.cos(a) * 78 + 44, Math.sin(a) * 74); z.arc(Math.cos(a) * 78, Math.sin(a) * 74, 44, 0, TAU); } z.moveTo(90, 0); z.arc(0, 0, 90, 0, TAU); }); q.save(); q.globalAlpha = 0.13; q.translate(4, 12); fill(q, p, '#2e1f47'); q.restore(); fill(q, p, '#fffdf8'); q.save(); q.clip(p); q.globalAlpha = 0.5; fill(q, oval(0, 112, 130, 44), '#dcd3f3'); q.restore(); });
    const p0 = t.mode;
    if (p0 === 'uden' || p0 === 'makker') { this.maerker(g, p0); return; }
    const two = t.mode === 'to', both = two || t.mode === 'som', who = (s: number) => { if (t.model === 'elin') { g.translate(0, 82 * s); g.scale(0.72 * s, 0.72 * s); drawElin(g, { t: tt, happy: true }); } else { g.scale(1.36 * s, 1.36 * s); sprite(g, 'lord' + t.model, 134, 134, (z) => icon(z, t.model as WordId), 1.4); } };
    if (t.model && !both) { g.save(); g.translate(0, -2); const sp = this.v.spist, ny = t.good[0].w; if (sp > 0.5 && ny) { const k2 = 1.36 * (0.7 + 0.3 * ease.back(sp * 2 - 1)); g.scale(k2, k2); sprite(g, 'lord' + ny, 134, 134, (z) => icon(z, ny), 1.4); } else who(1 - sp * 0.6); g.restore(); const l = this.b.lit; if (p0 === 'spis') { const b = this.v.spist, x = -74 + Math.sin(tt * 22) * 3 * (1 - b); g.save(); g.translate(x + b * 230, -62 + b * 30); g.scale(1 - b, 1 - b); g.rotate(b * 5); badge(g, t.l, 38); g.restore(); if (b < 0.02) { g.save(); g.translate(-26, -76); g.rotate(-0.5); sprite(g, 'lbid', 60, 60, (q) => { for (const s of [-1, 1]) line(q, PAL.orange, 7, (z) => { z.moveTo(-14, s * 18); z.quadraticCurveTo(-2, s * 6, 18, s * 4); }); }); g.restore(); } return; }
      if (p0 === 'slut') { g.translate(70, 62); sprite(g, 'lslut', 100, 60, (q) => { for (const [x, r] of [[-26, 6], [-6, 8], [22, 15]]) clay(q, circle(x, 0, r), r > 10 ? PAL.purple : '#d6c7f2', -r, r, 2); }); if (l > 0.01) { g.translate(22, 0); g.scale(l, l); badge(g, t.l, 40); } return; }
      if (l > 0.01) { g.translate(-76, -66); g.scale(l, l); badge(g, t.l, 40); } return; }
    // Bogstavet står ved siden af et ord, der begynder med det
    const p = 1 + this.b.lit * 0.12 + Math.sin(tt * 3) * 0.02; g.save(); g.translate(both ? -44 : 0, two ? -32 : 0); g.scale(p, p); big(g, t.l, two ? 78 : both ? 88 : 136, PAL.purple); g.restore();
    if (both) { g.save(); g.translate(46, two ? -32 : 0); who(0.57); g.restore(); }
    if (two) for (const s of [0, 1]) { g.save(); g.translate(s ? 44 : -44, 66); fill(g, circle(0, 0, 33), 'rgba(155,107,223,.14)'); g.strokeStyle = 'rgba(155,107,223,.55)'; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([8, 10]); g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.stroke(); g.setLineDash([]); const w = this.eaten[s]; if (w) { g.scale(0.5, 0.5); sprite(g, 'lord' + w, 134, 134, (z) => icon(z, w), 1.4); } g.restore(); }
  }
  /** Ens og forskellig, vist med mærker: tre ens og én, der stikker ud, eller to, der hører sammen. */
  private maerker(g: G, m: 'uden' | 'makker') {
    const t = this.t; if (m === 'uden') for (let i = 0; i < 4; i++) { const an = i === 2, s = 1 + (an ? Math.sin(t * 4) * 0.1 : 0); g.save(); g.translate(i % 2 ? 46 : -46, i < 2 ? -46 : 42); g.scale(s, s); if (an) g.rotate(Math.sin(t * 4) * 0.12); sprite(g, 'lens' + an, 100, 100, (q) => (an ? clay(q, box(-33, -33, 66, 66, 15), PAL.orange, -33, 33, 6) : clay(q, circle(0, 0, 34), '#cdbdf0', -34, 34, 6))); g.restore(); }
    else for (const s of [-1, 1]) { const w = this.eaten[s < 0 ? 0 : 1]; g.save(); g.translate(s * (48 - Math.sin(t * 2.4) * 5), 0); sprite(g, 'lmak', 110, 110, (q) => { fill(q, circle(0, 0, 44), 'rgba(155,107,223,.14)'); q.strokeStyle = 'rgba(155,107,223,.6)'; q.lineWidth = 5; q.lineCap = 'round'; q.setLineDash([10, 12]); q.beginPath(); q.arc(0, 0, 44, 0, TAU); q.stroke(); }); if (w) { g.scale(0.62, 0.62); sprite(g, 'lord' + w, 134, 134, (z) => icon(z, w), 1.4); } g.restore(); }
  }
  private fires(g: G) { for (const f of this.flames) { const p = this.flameAt(f); g.save(); g.translate(p.x, p.y); if (p.b > 0.5) { g.save(); g.globalAlpha = p.b * 2 - 1; sprite(g, 'llygte', 90, 90, (q) => { clay(q, circle(0, 0, 36), '#ffc25a', -36, 36, 4); fill(q, circle(0, 0, 30), '#6b3550'); }); g.restore(); } g.scale(p.s, p.s); if (p.b < 1) fire(g, f.l, this.t); else { const k = 1 + Math.sin(this.t * 6 + f.i * 2) * 0.03; g.scale(k, k); sprite(g, 'lild' + f.l, 200, 230, (q) => fire(q, f.l, f.i), 0.6); } g.restore(); } }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    const n = this.next(); if (!n || this.finished || !this.cards.every((c) => c.n.y < this.h)) return null;
    const p = (q: Node): Pt => ({ x: q.x, y: q.y }), to = { x: this.mouth.x, y: this.mouth.y }, bad = this.cards.find((c) => c.n.enabled && !this.fits(c.b));
    return { drag: [p(n), to], ...(bad && { wrong: { drag: [p(bad.n), to] as [Pt, Pt] } }) };
  }
}

// ---- Bogstaver ----
/** Stort bogstav med samme streger som i Tryllestaven, så barnet møder den samme form. h = højde. */
export function big(g: G, l: string, h: number, c: string) {
  const ch = upper(l), G0 = GLYPHS[ch], s = h / 100; sprite(g, `lstor${l}${h}${c}`, (G0.w + 50) * s, 150 * s, (q) => {
    q.scale(s, s); q.translate(-G0.w / 2, -50); q.lineCap = q.lineJoin = 'round'; const p = glyph(ch);
    q.save(); q.translate(1.5, 3.5); q.strokeStyle = 'rgba(46,31,71,.16)'; q.lineWidth = 19; q.stroke(p); q.restore();
    q.strokeStyle = dark(c, 0.14); q.lineWidth = 19; q.stroke(p); q.translate(0, -1.6); q.strokeStyle = c; q.lineWidth = 16; q.stroke(p); q.translate(-2, -2.4); q.strokeStyle = light(c, 0.5); q.lineWidth = 4; q.stroke(p);
  });
}
motif.letter = (g, l, h, c) => big(g, l, h, c); motif.wide = (l) => GLYPHS[upper(l)].w;
/** Forbogstavet, der lyser op på et kort. */
function badge(g: G, l: string, r: number) {
  sprite(g, `lmaerke${l}${r}`, r * 3.4, r * 3.4, (q) => { const gl = q.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.65); gl.addColorStop(0, 'rgba(255,226,110,.95)'); gl.addColorStop(1, 'rgba(255,226,110,0)'); q.fillStyle = gl; q.beginPath(); q.arc(0, 0, r * 1.65, 0, TAU); q.fill(); clay(q, circle(0, 0, r), '#ffcb3a', -r, r, 4); fill(q, circle(0, 0, r - 6), '#fffdf2'); big(q, l, r * 1.05, PAL.purple); });
}
export function tile(g: G, l: string, s: number, c: string) {
  sprite(g, `lbrik${l}${s}${c}`, s + 24, s + 30, (q) => { q.save(); q.globalAlpha = 0.16; fill(q, box(-s / 2 + 4, -s / 2 + 10, s - 8, s, s * 0.24), '#2e1f47'); q.restore(); clay(q, box(-s / 2, -s / 2, s, s, s * 0.25), c, -s / 2, s / 2, 9); clay(q, box(-s / 2 + 12, -s / 2 + 10, s - 24, s - 26, s * 0.18), '#fffdf8', -s / 2, s / 2, 2); q.translate(0, -3); big(q, l, s * 0.52, c); });
}
/** Bogstavet som ild: små flammetunger langs stregerne og en lys kerne, så det stadig kan læses. */
const pts = new Map<string, Pt[]>();
function fire(g: G, l: string, t: number) {
  const ch = upper(l), G0 = GLYPHS[ch]; let p = pts.get(ch); if (!p) pts.set(ch, (p = G0.s.flatMap((s) => walk(s, 7))));
  g.save(); const gl = g.createRadialGradient(0, 0, 10, 0, 0, 96); gl.addColorStop(0, 'rgba(255,190,70,.5)'); gl.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 96, 0, TAU); g.fill(); g.translate(-G0.w / 2, -50);
  for (const [r, len, c] of [[11, 31, '#f4552b'], [9, 23, '#ff8a2b'], [6.5, 15, '#ffc53d']] as const) fill(g, path((q) => p!.forEach((v, i) => { const h = len * (0.62 + 0.38 * Math.sin(t * 13 + i * 1.7) * Math.sin(t * 7.3 + i * 0.9)), sw = Math.sin(t * 9 + i) * 3; q.moveTo(v.x - r, v.y); q.quadraticCurveTo(v.x - r * 0.9, v.y - h * 0.5, v.x + sw, v.y - h); q.quadraticCurveTo(v.x + r * 0.9, v.y - h * 0.5, v.x + r, v.y); q.arc(v.x, v.y, r, 0, Math.PI); })), c);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff6cf'; g.lineWidth = 8; g.stroke(glyph(ch)); g.restore();
}

// ---- Dragen ----
/** Klippen med guld, dragen sidder på. */
function rock(g: G, x: number, y: number, end: number) {
  fill(g, oval(x, end, 390, 26), 'rgba(90,40,50,.2)');
  clay(g, path((p) => { p.moveTo(x - 356, end); p.bezierCurveTo(x - 372, y + 26, x - 330, y - 8, x - 262, y - 20); p.lineTo(x + 262, y - 20); p.bezierCurveTo(x + 330, y - 8, x + 372, y + 26, x + 356, end); p.closePath(); }), '#c48a7b', y - 20, end, 9);
  clay(g, oval(x, y - 2, 300, 34), '#e3b39d', y - 36, y + 32, 5);
  for (const [a, b, r] of [[-300, 62, 26], [-190, 74, 34], [150, 78, 30], [286, 58, 24]]) fill(g, oval(x + a, y + b, r, r * 0.42, 0.1), 'rgba(120,64,70,.16)');
  const coin = (a: number, b: number, k: number) => clay(g, oval(x + a, y + b, 15, 9, Math.sin(k * 5) * 0.4), k % 3 ? '#ffcb3a' : '#ffdf73', y + b - 9, y + b + 9, 2.5);
  for (const s of [-1, 1]) for (let i = 0; i < 19; i++) { const row = i < 8 ? 0 : i < 14 ? 1 : i < 17 ? 2 : 3, n = [8, 6, 3, 2][row], j = i - [0, 8, 14, 17][row]; coin(s * 236 + (j - (n - 1) / 2) * 21 + Math.sin(i * 3) * 4, 20 - row * 11, i); }
}
export interface Beast { t: number; open: number; belly: number; chew: number; happy: number; yuck: number; burp: number; look: { x: number; y: number } }
const GREEN = '#6fcf9a', DEEP = '#52b581', WING = '#ff9a5a', WINGS = '#b58cf0', CREAM = '#fff0c9';
/** Den store, sultne drage. Origo ved fødderne, ca. 430 høj. open 0–1 åbner gabet. */
export function dragon(g: G, d: Beast) {
  const { t, open: o, belly: b } = d, br = Math.sin(t * 2.1) * 3, joy = d.happy > 0, bob = (joy ? -Math.abs(Math.sin(t * 9)) * 9 : 0) + Math.sin(d.chew > 0 ? t * 11 : t * 2.1) * (d.chew > 0 ? 5 : 2.5);
  shadow(g, 0, 2, 215, 0.26);
  // Hale
  const w = Math.sin(t * (joy ? 7 : 2)) * 14; const tail = (q: G) => { q.moveTo(70, -52); q.bezierCurveTo(190, -8, 236, -40, 214 + w, -128); };
  line(g, DEEP, 50, tail); line(g, GREEN, 38, tail); g.save(); g.globalAlpha *= 0.35; g.translate(-3, -7); line(g, '#eaffdf', 9, tail); g.restore();
  g.save(); g.translate(214 + w, -134); g.rotate(w * 0.012 - 0.12); clay(g, path((p) => { p.moveTo(-34, 6); p.quadraticCurveTo(-20, -28, 0, -58); p.quadraticCurveTo(20, -28, 34, 6); p.quadraticCurveTo(0, -10, -34, 6); }), WING, -58, 6, 5); g.restore();
  // Vinger
  const fl = Math.sin(t * (joy ? 15 : 2.6)) * (joy ? 0.24 : 0.07);
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(92, -206); g.rotate(-0.1 + fl); sprite(g, 'ldvinge', 340, 340, (q) => { const p = path((z) => { z.moveTo(-10, 26); z.quadraticCurveTo(30, -96, 134, -112); z.quadraticCurveTo(120, -66, 146, -26); z.quadraticCurveTo(106, -30, 104, 10); z.quadraticCurveTo(66, -4, 56, 42); z.quadraticCurveTo(24, 26, -10, 26); }); clay(q, p, WINGS, -112, 42, 7); line(q, 'rgba(196,92,30,.45)', 5, (z) => { z.moveTo(4, 14); z.quadraticCurveTo(50, -70, 126, -102); z.moveTo(6, 16); z.quadraticCurveTo(60, -38, 134, -26); z.moveTo(8, 20); z.quadraticCurveTo(60, -10, 98, 6); }); }); g.restore(); }
  // Krop og mave
  const rx = 116 + b * 46, ry = 124 + b * 7 + br * 0.5, body = oval(0, -124, rx, ry); clay(g, body, GREEN, -248, 0, 10);
  g.save(); g.clip(body); const m = oval(0, -106, 78 + b * 44, 104); clay(g, m, CREAM, -210, -2, 5); g.clip(m); for (let i = 0; i < 5; i++) line(g, 'rgba(222,176,96,.4)', 6, (q) => { const y = -172 + i * 38; q.moveTo(-140, y - 8); q.quadraticCurveTo(0, y + 18 + b * 8, 140, y - 8); }); g.restore();
  if (b > 0.5) gloss(g, -38 - b * 20, -150, 13, 24, 0.5, 0.35);
  for (const s of [-1, 1]) { clay(g, oval(s * (72 + b * 8), -14, 50, 27), DEEP, -41, 13, 6); for (const x of [-26, 0, 26]) clay(g, oval(s * (72 + b * 8) + x, 2, 9, 10), CREAM, -8, 12, 2); }
  // Arme: klapper maven, når noget smager
  for (const s of [-1, 1]) { g.save(); g.translate(s * (rx - 12), -178); g.rotate(s * (joy ? -2.1 + Math.sin(t * 13) * 0.25 : d.chew > 0 || b > 0.95 ? 0.72 + Math.sin(t * 8 + s) * 0.12 : 0.25 + Math.sin(t * 2) * 0.04)); clay(g, oval(0, 36, 24, 48), DEEP, -12, 84, 6); for (const x of [-11, 0, 11]) clay(g, oval(x, 80, 6, 8), CREAM, 72, 88, 1); g.restore(); }
  // Hoved
  g.save(); g.translate(Math.sin(t * 1.1) * 3, -268 + bob - o * 8 - b * 4); g.rotate(Math.sin(t * 1.3) * 0.02 + d.look.x * 0.03 + (d.yuck > 0 ? Math.sin(t * 30) * 0.05 : 0));
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1); g.translate(118, -58); g.rotate(-0.15 + fl * 0.6); clay(g, path((p) => { p.moveTo(-14, 22); p.quadraticCurveTo(24, -44, 72, -40); p.quadraticCurveTo(56, -16, 64, 6); p.quadraticCurveTo(38, 2, 32, 26); p.quadraticCurveTo(8, 18, -14, 22); }), WING, -44, 26, 4); g.restore();
    clay(g, path((p) => { p.moveTo(s * 40, -128); p.quadraticCurveTo(s * 52, -176, s * 92, -178); p.quadraticCurveTo(s * 88, -140, s * 82, -112); p.closePath(); }), CREAM, -178, -112, 5); line(g, 'rgba(222,176,96,.5)', 4, (q) => { q.moveTo(s * 58, -146); q.lineTo(s * 85, -138); });
  }
  for (const [x, h] of [[0, 38], [-26, 26], [26, 26]]) clay(g, poly(x - 15, -134, x, -138 - h, x + 15, -134), WING, -138 - h, -130, 3);
  // Underkæbe og gab
  const jaw = 22 + o * 74, ch = d.chew > 0 ? Math.sin(t * 11) * 7 : 0;
  g.save(); g.translate(ch, 0); clay(g, path((p) => { p.moveTo(-104, -6); p.bezierCurveTo(-112, jaw + 40, -58, jaw + 58, 0, jaw + 58); p.bezierCurveTo(58, jaw + 58, 112, jaw + 40, 104, -6); p.closePath(); }), DEEP, 0, jaw + 58, 8); fill(g, oval(0, jaw + 38, 44, 13), 'rgba(255,240,201,.5)');
  if (o > 0.03) {
    const hole = path((p) => { p.moveTo(-90, 2); p.bezierCurveTo(-94, jaw + 24, -46, jaw + 36, 0, jaw + 36); p.bezierCurveTo(46, jaw + 36, 94, jaw + 24, 90, 2); p.closePath(); });
    const gr = g.createLinearGradient(0, 0, 0, jaw + 36); gr.addColorStop(0, '#6e1f3a'); gr.addColorStop(1, '#a8324f'); g.fillStyle = gr; g.fill(hole); g.save(); g.clip(hole); clay(g, oval(0, jaw + 34, 56, 34), '#ff8a9a', jaw, jaw + 68, 4); line(g, 'rgba(190,60,90,.5)', 4, (q) => { q.moveTo(0, jaw + 8); q.lineTo(0, jaw + 40); }); if (d.burp > 0.2) { const f = g.createRadialGradient(0, jaw, 4, 0, jaw, 80); f.addColorStop(0, 'rgba(255,220,100,.95)'); f.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = f; g.fillRect(-100, 0, 200, 200); } g.restore();
    for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 40, jaw + 32); p.quadraticCurveTo(s * 50, jaw + 6, s * 62, jaw + 24); p.closePath(); }), '#ffffff', jaw + 6, jaw + 32, 2);
  }
  g.restore();
  // Overhoved og snude
  clay(g, path((p) => { p.moveTo(0, -146); p.bezierCurveTo(92, -146, 140, -96, 134, -40); p.bezierCurveTo(130, 14, 84, 34, 0, 34); p.bezierCurveTo(-84, 34, -130, 14, -134, -40); p.bezierCurveTo(-140, -96, -92, -146, 0, -146); }), GREEN, -146, 34, 10);
  if (o > 0.1) for (const s of [-1, 1]) for (const x of [30, 62]) { const y = 34 - x * 0.09; clay(g, path((p) => { p.moveTo(s * (x - 13), y - 8); p.lineTo(s * x, y + 16 * clamp(o * 2)); p.lineTo(s * (x + 13), y - 9); p.closePath(); }), '#ffffff', y - 8, y + 16, 1); }
  clay(g, oval(0, -6, 98, 42), light(GREEN, 0.2), -48, 36, 6); for (const s of [-1, 1]) { fill(g, oval(s * 27, -26, 8, 6, s * 0.3), '#2f8a4c'); for (const [x, y, r] of [[104, -92, 7], [90, -112, 5], [116, -72, 4]]) fill(g, circle(s * x, y, r), 'rgba(47,138,76,.28)'); }
  if (o <= 0.1) line(g, '#2f7d48', 6, (q) => { if (d.yuck > 0) { q.moveTo(-40, 8); q.quadraticCurveTo(-20, -4, 0, 8); q.quadraticCurveTo(20, 20, 40, 8); } else { q.moveTo(-62, -2); q.quadraticCurveTo(ch, 32, 62, -2); } });
  cheeks(g, 0, -34, 196, 30, '#ff8f7f', d.chew > 0 ? 0.75 : 0.5);
  if (d.yuck > 0) for (const s of [-1, 1]) line(g, '#3b2f4a', 8, (q) => { q.moveTo(s * 72, -96); q.lineTo(s * 42, -84); q.lineTo(s * 72, -72); });
  else { for (const s of [-1, 1]) clay(g, circle(s * 54, -96, 37), light(GREEN, 0.08), -133, -59, 4); eyes(g, 0, -92, 108, 19, { look: d.look, blink: blinkAt(t, 2), happy: joy || d.chew > 0 }, !(joy || d.chew > 0)); }
  g.restore();
}

/** Kortet i vælgeren: dragen får et ord i gabet og smasker. */
export function kortLyd(g: G, t: number) {
  const u = t % 4.4, k = ease.inOut(clamp((u - 0.7) / 0.6)), spist = u > 1.35, o = u < 1.4 ? clamp((u - 0.3) * 4) : 0; sprite(g, 'lk-bag', 280, 280, (q) => { const gr = q.createRadialGradient(0, -20, 20, 0, 0, 190); gr.addColorStop(0, '#fff0d2'); gr.addColorStop(1, '#ffbf8a'); q.fillStyle = gr; q.fillRect(-140, -140, 280, 280); });
  g.save(); g.translate(8, 212); g.scale(0.74, 0.74); dragon(g, { t, open: o, belly: 0.2, chew: spist && u < 2.9 ? 0.5 : 0, happy: u > 2.9 ? 1 : 0, yuck: 0, burp: 0, look: { x: -0.4, y: 0.7 } }); g.restore();
  if (!spist) { g.save(); g.translate(lerp(-78, 8, k), lerp(86, 38, k)); const s = lerp(0.62, 0.36, k); g.scale(s, s); wordCard(g, 'sol', 150, '#ffd08a'); g.translate(-54, -54); badge(g, 's', 38); g.restore(); }
}

import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Scene, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, line, oval, path, poly, shadow, sprite, live } from '../art/kit';
import { icon } from '../art/icons';
import { FIGS } from '../art/figures';
import { sun } from '../art/things';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { RHYMES, WORDS, firstOf, rhymeOf, spell, word, type WordId } from '../words';
import { DrypTur } from './dryptur';
import { motif } from '../art/made';

// ---- Hvad der rimer ----
/** Bus har kort u og rimer ikke rent på hus og mus, og sommerfugl er bare fugl en gang til. De er derfor deres egne her. */
export const fam = (w: WordId): string => (w === 'bus' || w === 'sommerfugl' ? w : rhymeOf(w) ?? w);
export const FAMS = Object.fromEntries(Object.entries(RHYMES).map(([k, v]) => [k, (v as readonly WordId[]).filter((w) => fam(w) === k)])) as Record<string, WordId[]>;
/** Familier og ord, der lyder næsten ens, når man siger dem højt på dansk. De må aldrig stå sammen, for så er "forkert" til diskussion. */
const NEAR = [
  ['og', 'o', 'ol', 'aal', 'ok', 'ul'], ['il', 'ol', 'aal', 'ul', 'ejl', 'sommerfugl'],      // tog/ko/sol/bål, bil/sol
  ['at', 'and', 'ane', 'ande', 'ave', 'ampe', 'banan', 'drage', 'slange', 'elefant'], // kat/vand, hane/pande, gave/drage (d'et i and er stumt)
  ['ane', 'maane', 'krone', 'telefon', 'in'], ['ave', 'loeve'], ['is', 'in', 'il', 'fisk'], ['us', 'bus'], ['ost', 'est', 'ok', 'us'],
  ['erne', 'oern', 'oed', 'hjerte', 'egern'], ['ugle', 'noegle', 'aeble', 'ukke', 'ul', 'sommerfugl'], ['noegle', 'ejl'], ['e', 'y', 'oed'], ['aeg', 'raev', 'aeble', 'e'], ['ose', 'krone', 'o'], ['krokodille', 'il'],
];
export const clash = (a: WordId, b: WordId) => { const x = fam(a), y = fam(b); return x === y || NEAR.some((n) => n.includes(x) && n.includes(y)); };

/** Ordkort. s er sidelængden. */
export function wordCard(g: G, w: WordId, s: number, c = '#a9dcf7') {
  sprite(g, `ordkort${w}${s}${c}`, s + 24, s + 30, (q) => {
    q.save(); q.globalAlpha = 0.16; fill(q, box(-s / 2 + 4, -s / 2 + 10, s - 8, s, s * 0.24), '#2e1f47'); q.restore();
    clay(q, box(-s / 2, -s / 2, s, s, s * 0.25), c, -s / 2, s / 2, 7); clay(q, box(-s / 2 + 9, -s / 2 + 8, s - 18, s - 19, s * 0.19), '#fffdf8', -s / 2, s / 2, 2);
    q.translate(0, -1); const k = (s - 26) / 124; q.scale(k, k); icon(q, w);
  });
}

/** Kortrækken nederst: fri af Dryp til venstre, midt på cx når der er plads. */
export function cardRow(w: number, h: number, cx: number, n: number) {
  const x0 = 212, x1 = w - 22, pitch = Math.min(200, (x1 - x0) / n), s = Math.min(164, Math.floor(pitch - 9)), mid = clamp(cx, x0 + (pitch * n) / 2, x1 - (pitch * n) / 2);
  return { s, y: h - s / 2 - 20, x: (k: number) => mid + (k - (n - 1) / 2) * pitch };
}

/** Venter, til den, der taler, er færdig, så ingen replik klipper den forrige. Barnet kan handle imens. */
export async function quiet(s: Scene, max = 2.5) { for (const t0 = s.t; speaking && s.t - t0 < max;) await s.wait(0.04); }
/** Et kort hopper, når det bliver nævnt. */
export function hop(s: Scene, n: Node) { n.poke(5); if (!s.drags.size) void s.tween(n, { y: n.drag!.home.y - 26 }, 0.14).then(() => s.tween(n, { y: n.drag!.home.y }, 0.22, ease.bounce)); }
/** Hjælpen skifter: ved 2. fejl falder det forkerte kort væk, ved 3. er der to kort tilbage. Returnerer dem, der skal væk; ingen = der er kun ét forkert, så vis svaret i stedet. */
export function spare<C>(cards: C[], bad: C, fits: (c: C) => boolean, miss: number): C[] {
  const wrong = cards.filter((c) => !fits(c)); if (miss < 2 || wrong.length < 2) return [];
  return miss === 2 ? [fits(bad) ? wrong[0] : bad] : // et rigtigt kort på det forkerte sted må aldrig forsvinde
    wrong.filter((c) => c !== wrong.find((k) => k !== bad));
}
/** Dryps tur: han hopper hen til en ting, tager den på hovedet, kaster den hen til målet og hopper hjem igen. */
export async function brings(s: Game, n: Node, to: Pt) {
  const h = s.host, home = h.x, y = h.y, z = n.z;
  const go = async (x: number) => { const a = h.x, k = Math.max(1, Math.round(Math.abs(x - a) / 190)); for (let i = 1; i <= k; i++) { void s.tween(h, { x: lerp(a, x, i / k) }, 0.25, ease.lin); sfx.tap(); await s.tween(h, { y: y - 52 }, 0.125, ease.out); await s.tween(h, { y }, 0.125, ease.in); h.poke(4); } };
  await go(Math.max(home + 40, n.x - 150)); s.dryp.react('cheer', 1.1); n.z = 60; sfx.pick();
  await s.tween(n, { x: h.x + 6, y: h.y - 296, rot: -0.12 }, 0.32, ease.back); await s.wait(0.3);
  h.poke(9); sfx.whoosh(); void s.tween(n, { x: to.x, rot: 0 }, 0.5, ease.lin); await s.tween(n, { y: Math.min(n.y, to.y) - 70 }, 0.24, ease.out); await s.tween(n, { y: to.y }, 0.26, ease.in); n.z = z; void go(home);
}
/** Hjælpehånden, mens barnet dømmer. */
export const nod = (d: DrypTur) => () => { const m = d.bot(); return m && 'tap' in m ? { from: m.tap } : null; };

/** en/to = det, der rimer. ud = det, der ikke gør. par = find selv, hvad der hører sammen. begge = ét til hvert af to ord (husk: de sner til). dob = rimer på det ene OG begynder ligesom det andet. */
type Mode = 'en' | 'to' | 'ud' | 'par' | 'begge' | 'dob';
export const TYPER = { en: [1, 4], par: [1, 8], ud: [2, 7], to: [3, 6], begge: [4, 6], dob: [5, 8], husk: [6, 8] } satisfies Typer<string>;
interface Task { mode: Mode; target: WordId | null; /** Det andet ord, når der er to i krystallen. */ two?: WordId; good: WordId[]; cards: WordId[]; skjul?: boolean }
/** Alle konsonanterne forrest: 'st' i stol. Vokaler er deres egen forlyd. */
const onset = (w: WordId) => /^[^aeiouyæøå]+/.exec(spell(w))?.[0] ?? firstOf(w);
/** Laver en opgave. Ren, så tests/opgaver.mjs kan løse tusinder af dem. */
export function lavRim(type: keyof typeof TYPER, lv: number, vaelg: (l: string[]) => string = pick): Task {
  const big = (n: number) => Object.keys(FAMS).filter((k) => FAMS[k].length >= n), first = (w: WordId) => firstOf(w);
  /** n ord, der hverken rimer på ordene i mod eller på hinanden. */
  const fremmed = (mod: WordId[], n: number, ok: (w: WordId) => boolean = () => true) => { const r: WordId[] = []; for (const w of shuffle(WORDS)) if (r.length < n && ok(w) && !mod.some((m) => clash(m, w)) && !r.some((b) => clash(b, w))) r.push(w); return r; };
  if (type === 'par') {
    const n = lv < 4 ? 2 : lv < 7 ? 3 : 2, lok = lv > 6 ? 2 : 0;
    for (;;) { const p = sample(big(2), n).map((k) => sample(FAMS[k], 2)); if (p.some((a, x) => p.some((b, y) => x !== y && clash(a[0], b[0])))) continue; const x = fremmed(p.flat(), lok); if (x.length === lok) return { mode: 'par', target: null, good: p.map((a) => a[0]), cards: shuffle([...p.flat(), ...x]) }; }
  }
  if (type === 'begge' || type === 'husk') for (;;) {
    const a = vaelg(big(2)), b = pick(big(2)); if (clash(FAMS[a][0], FAMS[b][0])) continue; const [t, g] = sample(FAMS[a], 2), [u, h] = sample(FAMS[b], 2), x = fremmed([t, u], lv > 6 ? 3 : 2);
    return { mode: 'begge', target: t, two: u, good: [g, h], cards: shuffle([g, h, ...x]), skjul: type === 'husk' };
  }
  if (type === 'dob') for (;;) {
    const f = FAMS[vaelg(big(2))], [t, g] = sample(f, 2), two = shuffle(WORDS).find((w) => onset(w) === onset(g) && !clash(w, t)); if (!two || onset(g) === onset(t)) continue;
    // Lokkekortene opfylder hver især den ene regel, men ikke den anden
    const rim = f.filter((w) => w !== t && w !== g && first(w) !== first(g)).slice(0, 1), lyd = fremmed([t, two], lv > 6 ? 2 : 1, (w) => first(w) === first(g)); if (!lyd.length) continue;
    return { mode: 'dob', target: t, two, good: [g], cards: shuffle([g, ...rim, ...lyd, ...fremmed([t, two, ...lyd], 4 - 1 - rim.length - lyd.length, (w) => first(w) !== first(g))]) };
  }
  if (type === 'ud') { const n = lv < 4 ? 2 : 3, all = sample(FAMS[vaelg(big(n))], n), x = fremmed(all, lv > 5 ? 2 : 1); return { mode: 'ud', target: null, good: x, cards: shuffle([...all, ...x]) }; }
  const min = type === 'en' ? 2 : 3, keys = lv === 1 ? ['at', 'us', 'is', 'ol', 'est', 'and', 'o', 'og', 'il', 'e', 'ose'] : big(min); // første niveau: korte, kendte ord
  for (let tries = 0; ; tries++) {
    const [t, ...good] = sample(FAMS[vaelg(keys)], min), same = (w: WordId) => first(w) === first(t), lyd = lv >= 3 ? fremmed([t], 1, same) : [];
    // Fra niveau 3 begynder ét kort ligesom målet: øret skal høre enden af ordet, ikke begyndelsen
    if (lv >= 3 && !lyd.length && tries < 40) continue;
    return { mode: type, target: t, good, cards: shuffle([...good, ...lyd, ...fremmed([t, ...lyd], lv === 1 ? 1 : 2, (w) => !same(w))]) };
  }
}
/** Et ord inde i krystallen. */
interface Item { /** Plads i krystallen, når der er fire. */ p?: number; w: WordId; x: number; y: number; s: number; hop: number; wait?: number }
interface Card { w: WordId; n: Node }
interface Tower { x: number; top: number; k: number; groups: { words: WordId[]; k: number }[] }
/** Pladser i krystallen: ét stort ord, et par eller tre. */
const SPOTS: [number, number, number][][] = [[[0, 0, 1.34]], [[-57, 0, 0.9], [57, 0, 0.9]], [[0, -58, 0.76], [-54, 46, 0.76], [54, 46, 0.76]], [[-43, -42, 0.66], [43, -42, 0.66], [-43, 48, 0.66], [43, 48, 0.66]]];

/** Prinsesse Rims isslot: alt, hun fryser, skal rime. */
export class Rim extends Game {
  id = 'rim' as const;
  maxLevel = 8;
  need = 3;
  private task!: Task;
  private items: Item[] = [];
  private cards: Card[] = [];
  private towers: Tower[] = [];
  private solved: () => void = () => {};
  private busy = true;
  private v = { sun: 0, glow: 0, white: 0, beam: 0, sne: 0 };
  /** Så længe hun kigger ind gennem sneen. */ private kig = 0;
  private fresh = false;
  private who: 'rim' | 'sol' | null = null;
  private joy = { rim: 0, sol: 0 };
  private slot!: Target; private gem!: Node;
  canTurn = true; private tur: DrypTur | null = null;
  /** Fejl i denne delopgave, kort, der er faldet væk, og hvem der har ordet (tæller op, hver gang nogen begynder). */
  private miss = 0; private aside: Card[] = []; private chat = 0;
  private get cx() { return this.w / 2 + 24; }
  private get cy() { return this.h * 0.455; }
  private get ground() { return this.h * 0.695; }

  setup() {
    const { cx, cy, ground: gy } = this;
    this.gem = this.add((g) => this.drawGem(g), { x: cx, y: cy, z: 5, hitW: 250, hitH: 310, tag: 'krystal' });
    this.gem.onDown = () => { if (this.busy) return; const t = this.items[0]; if (this.task.skjul) { this.kig = 2.2; sfx.ice(); this.snow(cx, cy, 12); } if (t && this.v.sun < 0.5) { this.items.forEach((q) => (q.hop = 1)); void say(...this.items.map((q) => word(q.w))); } else this.repeat(); };
    this.slot = { x: cx, y: cy, r: 165, node: this.gem };
    const lady = (id: 'rim' | 'sol', x: number) => {
      const n = this.add((g, q) => { g.translate(0, -150); live(g, 'rim-' + id, 320, 400, (k) => { k.translate(0, 150); FIGS[id].draw(k, { t: this.t, seed: id === 'rim' ? 1 : 4, happy: this.joy[id] > 0, open: this.who === id && speaking ? 0.3 + Math.abs(Math.sin(this.t * 12)) * 0.6 : 0, look: this.eye(q) }); }, 1.12); }, { x, y: gy, z: 6, scale: 1.12, hitW: 130, hitH: 240, hitY: -120, tag: id });
      n.onDown = () => { this.joy[id] = 1.2; FIGS[id].tap(); if (id === 'rim') { sfx.ice(); this.snow(x, gy - 200, 10); } else fx.sparkle(x, gy - 210, '#ffb84d', 10, 220); };
    };
    lady('rim', cx - 226); lady('sol', cx + 226);
  }
  private eye(n: Node) { const f = this.finger, on = f && this.t - f.t < 2.5; return { x: clamp(((on ? f.x : this.cx) - n.x) / 260, -1, 1), y: clamp(((on ? f.y : this.h * 0.6) - n.y + 190) / 300, -1, 1) }; }
  private snow(x: number, y: number, n: number) { for (let i = 0; i < n; i++) fx.emit({ x: x + rand(50, -50), y: y + rand(30, -30), vx: rand(60, -60), vy: rand(20, -70), g: 80, life: rand(1.4, 0.7), size: rand(14, 6), kind: i % 3 ? 'snow' : 'star', color: '#ffffff', drag: 0.4 }); }

  // ---- Opgaverne ----
  private make(i: number): Task {
    const lv = this.turn ? Math.min(3, this.level) : this.level, foerste = !i && (store.plays.rim ?? 1) <= 1 && lv === 1;
    return lavRim(this.turn || foerste ? 'en' : (opgave('rim', TYPER, lv) as keyof typeof TYPER), lv, (l) => nyt('rim.fam', l));
  }

  async round(i: number) {
    const t = (this.task = this.make(i)), mine = t.mode === 'ud' ? t.good : t.mode === 'par' ? t.cards : t.mode === 'dob' ? [...t.good, t.target!] : [t.target!, ...t.good];
    this.treat = mine.find((w) => !store.stickers.includes(w)) ?? mine[0];
    // Et nyt klistermærke popper op midt på skærmen: vent med billedet, til det er fløjet
    this.items = t.target ? [{ w: t.target, x: 0, y: 0, s: 0.01, hop: 0, wait: this.fresh ? 0.75 : 0 }] : []; if (t.two) this.items.push({ ...this.items[0], w: t.two, p: 1 }); this.v.sne = 0; this.kig = 0; this.fresh = !store.stickers.includes(this.treat);
    void this.tween(this.v, { sun: t.mode === 'ud' ? 1 : 0 }, 0.5, ease.inOut);
    if (t.target) { sfx.ice(); this.snow(this.cx, this.cy, 8); }
    this.miss = 0; this.aside = []; this.deal(t); const done = new Promise<void>((r) => (this.solved = r));
    if (this.turn) await this.dryps(t); else { this.open(); void this.present(t, i); }
    await done;
    this.hint = null; await this.finale(i);
  }
  /** Nu er det barnets tur. */
  private open() { this.busy = false; this.hint = () => { const m = this.next(); return m && { from: { x: m.x, y: m.y }, to: this.slot }; }; }
  /** Dryp lægger selv et kort og påstår, at det rimer. Når han tager fejl, er det helst med et ord, der begynder ens. */
  private async dryps(t: Task) {
    const a = t.target!, ok = Math.random() < 0.34, bad = this.cards.filter((k) => !this.fits(k.w)), c = ok ? this.cards.find((k) => this.fits(k.w))! : bad.find((k) => firstOf(k.w) === firstOf(a)) ?? pick(bad), rest = this.cards.filter((k) => k !== c);
    for (const k of this.cards) k.n.enabled = false; this.host.enabled = false; await this.wait(0.6);
    await this.after(say('tur.nu')); await Promise.all([this.after(say('rim.hvad', word(a))), this.wait(0.7).then(() => brings(this, c.n, this.slot))]);
    c.n.alpha = 0; this.items.push({ w: c.w, x: 0, y: 0, s: 0.9, hop: 0 }); sfx.ice(); this.snow(this.cx, this.cy, 10); this.gem.poke(5); this.host.enabled = true;
    for (const k of rest) void this.tween(k.n, { y: this.h + 140 }, 0.35, ease.in);
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); const said = d.judge(this.cx, this.h * 0.85); void this.ask(word(a), word(c.w), 'rim.passer', 'tur.rigtigt');
    const good = await said; this.tur = this.hint = null;
    if (ok) { c.n.dead = true; this.cards = rest; this.solved(); return; }
    if (!good) { this.items.forEach((q) => (q.hop = 1)); await this.after(say(word(a), word(c.w), 'rim.ikke')); }
    this.items.pop(); c.n.alpha = 1; for (const k of this.cards) { k.n.enabled = true; void this.sendHome(k.n, 0.5); } sfx.whoosh(); this.open(); void this.ask('rim.hvad', word(a));
  }
  private deal(t: Task) {
    const { s, y, x: at } = cardRow(this.w, this.h, this.cx, t.cards.length);
    this.cards = t.cards.map((w, k) => {
      const x = at(k), c = { w, n: this.add((g) => { wordCard(g, w, s, t.mode === 'ud' ? '#8fd0f5' : '#a9dcf7'); if (t.mode === 'ud') frost(g, s); }, { x, y: this.h + 130, z: 30 + k, hitW: Math.max(110, s), hitH: s + 14, tag: 'kort:' + w }) };
      c.n.drag = { home: { x, y }, targets: () => (this.busy ? [] : [this.slot]), accepts: () => this.fits(w), onPick: () => { this.chat++; this.who = null; this.card(word(w)); }, onAccept: () => this.take(c), onReject: () => this.nope(c) };
      void this.tween(c.n, { y }, 0.5, ease.back, 0.1 + k * 0.08).then(() => sfx.tick());
      return c;
    });
  }
  private fits(w: WordId) { const t = this.task; return t.mode !== 'par' ? t.good.includes(w) : this.items.length ? fam(w) === fam(this.items[0].w) : this.mage(w); }
  /** Har kortet en makker blandt kortene? */
  private mage(w: WordId) { return this.cards.some((k) => k.w !== w && fam(k.w) === fam(w)); }
  private sporg(t: Task): Line[] { return t.mode === 'ud' ? [t.good.length > 1 ? 'rim.udto' : 'rim.ud'] : t.mode === 'par' ? ['rim.par'] : t.mode === 'begge' ? [t.skjul ? 'rim.husk' : 'rim.begge', word(t.target!), word(t.two!)] : t.mode === 'dob' ? ['rim.hvad', word(t.target!), 'rim.dob', word(t.two!)] : [t.mode === 'to' ? 'rim.tre' : 'rim.hvad', word(t.target!)]; }
  /** Opgaven, og på de første niveauer hvert kort ét for ét, mens det hopper. Alt må afbrydes af barnet. */
  private async present(t: Task, i: number) {
    const l = this.sporg(t), me = ++this.chat; this.prompt = l;
    if (!i && (store.plays.rim ?? 1) <= 2) {
      for (const [w, k] of [['rim', 'rim.velkommen'], ['sol', 'rim.sol']] as const) { this.who = w; this.joy[w] = 1.8; await this.after(say(k)); this.who = null; if (speaking) return; }
    }
    await this.ask(...l); if (t.skjul && this.task === t && !this.busy) { void this.tween(this.v, { sne: 1 }, 0.7); this.snow(this.cx, this.cy, 16); sfx.ice(); this.prompt = ['rim.sne']; if (!speaking) void say('rim.sne'); return; }
    if (t.mode === 'par' || t.mode === 'to') return;
    await this.read(me);
  }
  /** Siger kortene ét for ét, mens de hopper. Barnet må altid afbryde. */
  private async read(me: number) { for (const c of [...this.cards]) { if (speaking || me !== this.chat || this.busy || !c.n.enabled) return; hop(this, c.n); await this.after(say(word(c.w))); } }
  private next() { const t = this.task; if (this.busy) return null; const c = this.cards.filter((k) => k.n.enabled); return (t.mode === 'par' ? c.find((k) => this.fits(k.w)) : c.find((k) => t.good.includes(k.w)))?.n ?? null; }

  /** Forklaringen skifter for hver fejl: først de to ord, så færre kort og kortene læst op, til sidst svaret sagt højt. */
  private async nope(c: Card) {
    const t = this.task, ud = t.mode === 'ud', a = this.items[0], ok = (k: Card) => this.fits(k.w), me = ++this.chat, alene = t.mode === 'par' && !a, out = alene ? [] : spare(this.cards, c, ok, ++this.miss); c.n.rot = 0.5;
    if (alene) { this.miss++; await this.no(me, word(c.w), 'rim.alene'); return; }
    if (t.two && this.miss < 2) { // to regler: sig, hvilken der ikke holdt
      this.items.forEach((q) => (q.hop = 1)); this.kig = 2; void this.wait(0.8).then(() => c.n.poke(9));
      await this.no(me, word(c.w), t.mode === 'begge' ? 'rim.ingen' : fam(c.w) === fam(t.target!) ? 'rim.kunrim' : 'rim.kunlyd'); return;
    }
    if (this.miss < 2 || !out.length) {
      const help = this.miss > 1, good = this.cards.find(ok)!, b = t.mode === 'begge' ? this.items.find((q) => fam(q.w) === fam(good.w)) ?? a : a, mate = ud ? this.aside[0] ?? this.cards.find((k) => k !== c && !ok(k))! : c;
      void this.wait(0.8).then(() => (help ? hop(this, good.n) : mate.n.poke(9)));
      if (a) a.hop = 1; await this.no(me, ...(ud ? [word(c.w), word(mate.w), 'rim.sammen', ...this.sporg(t)] : [word(b.w), word(help ? good.w : c.w), help ? 'rim.passer' : 'rim.ikke']) as Line[]); return;
    }
    this.cards = this.cards.filter((k) => !out.includes(k)); for (const k of out) void this.drop(k);
    if (a) a.hop = 1; await this.no(me, ...(t.two || ud ? this.sporg(t) : ['rim.hvad', word(a.w)]) as Line[]); await quiet(this, 6); void this.read(me);
  }
  /** Taler, når kortets eget navn er sagt færdig, medmindre barnet er kommet videre imens. */
  private async tell(me: number, ...l: Line[]) { await quiet(this, 0.7); if (me === this.chat) void say(...l); }
  private async no(me: number, ...l: Line[]) { await quiet(this, 0.7); if (me === this.chat) this.wrong(...l); else this.mistakes++; }
  /** Et kort falder væk. De, der hører sammen, stiller Rim op ved siden af solen, så de kan ses. */
  private async drop(c: Card) {
    const j = this.aside.push(c) - 1; c.n.enabled = false; await this.wait(0.6);
    if (this.task.mode === 'ud') { c.n.z = 8 + j; this.joy.rim = 1; sfx.ice(); void this.tween(c.n, { x: this.cx - 142, y: this.ground + 4 - j * 84, scale: 0.52, rot: j ? 0.07 : -0.05 }, 0.45, ease.inOut); }
    else { sfx.whoosh(); void this.tween(c.n, { y: this.h + 150, rot: 0.5 }, 0.4, ease.in); }
  }
  /** Kortet lander i krystallen (eller i solen). */
  private take(c: Card) {
    const t = this.task, { cx, cy } = this; this.chat++; this.cards = this.cards.filter((k) => k !== c);
    if (t.mode === 'ud') { const last = !this.cards.some((k) => t.good.includes(k.w)); if (last) this.busy = true; this.right(cx, cy, '#ffb84d', last ? 0 : 5); this.melt(c); if (last) this.solved(); return; }
    c.n.dead = true; this.items.push({ w: c.w, x: c.n.x - cx, y: c.n.y - cy, s: 1, hop: 0, p: t.mode !== 'begge' ? undefined : fam(c.w) === fam(t.target!) ? 2 : 3 }); sfx.ice();
    if (t.mode === 'dob') { this.busy = true; this.right(cx, cy, '#bfeaff'); this.solved(); return; }
    if (t.mode === 'par') {
      if (this.items.length === 1) { sfx.snap(); this.snow(cx, cy, 8); void this.tell(this.chat, 'rim.hvad', word(c.w)); return; }
      this.busy = true; this.right(cx, cy, '#bfeaff'); void this.pair(); return;
    }
    const found = this.items.map((q) => q.w); const last = t.good.every((w) => found.includes(w)); this.right(cx, cy, '#bfeaff', last ? 5 : 0);
    if (last) { this.busy = true; this.solved(); return; }
    const til = this.items.find((q) => fam(q.w) === fam(c.w))!; til.hop = 1; void this.tell(this.chat, word(til.w), word(c.w), 'rim.passer');
  }
  /** Solen tør kortet op: damp, dråber og et hop væk. */
  private melt(c: Card) {
    const { cx, cy } = this; sfx.splash(); hiss(5200, { to: 2400, dur: 0.7, vol: 0.12 }); this.joy.sol = 2;
    for (let k = 0; k < 14; k++) { fx.emit({ x: cx + rand(70, -70), y: cy + rand(40, -40), vx: rand(110, -110), vy: rand(-40, -260), g: 620, life: 0.9, size: rand(26, 14), color: '#8fd9ff', kind: 'drop' }); if (k % 2) fx.puff(cx + rand(60, -60), cy - 40, '#ffffff', 1); }
    void this.tween(c.n, { y: cy - 60, scale: 1.05, rot: 0.2 }, 0.3, ease.back).then(() => this.wait(0.7)).then(() => { sfx.pop(); return this.tween(c.n, { y: cy - 40, scale: 0 }, 0.35, ease.in); }).then(() => (c.n.dead = true));
  }
  /** Rap: ordene siges i takt, og hvert billede hopper på sit ord. */
  private async rap(...w: WordId[]) {
    await quiet(this, 0.7);
    for (const at of [0, 0.5, 1, 1.5]) { tone(125, { to: 46, dur: 0.14, vol: 0.42, at }); hiss(6500, { dur: 0.05, vol: 0.12, at: at + 0.25 }); }
    for (const k of w) { const q = this.items.find((z) => z.w === k); if (q) q.hop = 1; await this.after(say(word(k))); }
    this.joy.rim = 1.6; void say('rim.passer');
  }
  private async pair() {
    const [a, b] = this.items.map((q) => q.w); await this.rap(a, b); this.freeze([a, b], this.done);
    if (![...this.cards, ...this.aside].some((c, _, l) => l.some((k) => k !== c && fam(k.w) === fam(c.w)))) { this.items = []; this.solved(); return; }
    await this.wait(0.35); this.items = []; this.busy = false; this.idle = 0; this.miss = 0;
    for (const c of this.aside) { this.cards.push(c); c.n.enabled = true; void this.sendHome(c.n, 0.5); } this.aside = [];
  }
  private async finale(i: number) {
    const t = this.task, left = t.mode === 'ud' ? [...this.aside, ...this.cards] : this.cards;
    if (t.mode === 'par') { for (const c of [...left, ...this.aside]) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 150 }, 0.35, ease.in).then(() => (c.n.dead = true)); } await this.wait(1); return; }
    void this.tween(this.v, { sne: 0 }, 0.3); if (t.mode === 'dob') this.items = this.items.filter((q) => q.p !== 1);
    if (t.mode !== 'ud') for (const [k, c] of left.entries()) { c.n.enabled = false; void this.tween(c.n, { y: this.h + 140, rot: rand(0.4, -0.4) }, 0.35, ease.in, k * 0.05).then(() => (c.n.dead = true)); }
    else {
      // De tre, der rimer, flyver op og fryser sammen
      await quiet(this, 0.9); await this.after(say('rim.udja')); void this.tween(this.v, { sun: 0 }, 0.4, ease.inOut);
      for (const c of left) { c.n.dead = true; this.items.push({ w: c.w, x: c.n.x - this.cx, y: c.n.y - this.cy, s: c.n.scale, hop: 0 }); } sfx.whoosh(); await this.wait(0.3);
    }
    if (t.mode === 'begge') { for (const w of [t.target!, t.two!]) { const l = this.items.filter((q) => fam(q.w) === fam(w)), rest = this.items.filter((q) => !l.includes(q)); await this.rap(...l.map((q) => q.w)); this.freeze(l.map((q) => q.w), i); this.items = rest; await this.wait(0.3); } }
    else { const ws = this.items.map((q) => q.w); await this.rap(...ws); this.freeze(ws, i); } await this.wait(0.95); await quiet(this, 1.5); this.items = []; for (const c of this.aside) c.n.dead = true;
    if (i === this.rounds - 1) { this.who = 'rim'; this.joy.rim = 2; await this.after(say('rim.flot')); this.who = null; }
  }
  /** Isen gror til en skulptur, som flyver op på sit eget tårn. Slottet vokser. */
  private freeze(words: WordId[], i: number) {
    const { cx, cy } = this, lx = cx - 290, rx = cx + 290, W = this.w;
    let t = this.towers[i];
    if (!t) { const [x, top] = ([[lerp(rx, W - 10, 0.36), 0.5], [Math.max(212, lx - 62), 0.5], [cx + 196, 0.29], [cx - 196, 0.29], [lerp(rx, W - 10, 0.8), 0.37]] as const)[i % 5]; t = this.towers[i] = { x, top: this.h * top, k: 0, groups: [] }; void this.tween(t, { k: 1 }, 0.9, ease.back); }
    if (this.making?.k !== 'is' || words.length >= this.making.words.length) this.making = { k: 'is', words };
    const s = { words, k: 0 }; t.groups.push(s); this.v.white = 1; void this.tween(this.v, { white: 0 }, 0.6); this.v.beam = 0.6;
    sfx.ice(); sfx.grow(); fx.sparkle(cx, cy, '#bfeaff', 24, 460); this.snow(cx, cy, 14); this.items.forEach((q) => (q.s = 0)); this.items = [];
    void this.tween(s, { k: 1 }, 0.85, ease.inOut).then(() => { bell(1568, 0.2); fx.sparkle(t.x, t.top - 60, '#ffffff', 10, 220); });
  }

  update(dt: number) {
    for (const k of ['rim', 'sol'] as const) this.joy[k] = Math.max(0, this.joy[k] - dt);
    this.v.glow += ((this.slot.near ? 1 : 0) - this.v.glow) * Math.min(1, dt * 10);
    const m = this.task?.mode, n = m === 'begge' ? 4 : m === 'to' ? 3 : m === 'par' ? 2 : Math.max(1, this.items.length), sp = SPOTS[Math.min(4, n) - 1], k = 1 - Math.exp(-9 * dt);
    this.items.forEach((q, i) => { if ((q.wait ?? 0) > 0) { q.wait! -= dt; return; } const [x, y, s] = sp[Math.min(m === 'begge' ? q.p ?? 0 : i, sp.length - 1)]; q.x = lerp(q.x, x, k); q.y = lerp(q.y, y, k); q.s = lerp(q.s, s, k); q.hop = Math.max(0, q.hop - dt * 2.4); });
    this.kig = Math.max(0, this.kig - dt); const slet = clamp(this.kig * 3); this.sne += ((this.v.sne * (1 - slet)) - this.sne) * Math.min(1, dt * 7);
    if (this.v.beam > 0) { this.v.beam -= dt; const x0 = this.cx - 170, y0 = this.ground - 190, u = Math.random(); fx.emit({ x: lerp(x0, this.cx - 60, u), y: lerp(y0, this.cy, u) + rand(20, -20), vx: 160, vy: -20, life: 0.5, size: rand(18, 8), color: '#ffffff', kind: Math.random() < 0.5 ? 'star' : 'snow' }); }
  }

  private sne = 0;

  // ---- Tegning ----
  drawBack(g: G) {
    super.drawBack(g); const gy = this.ground; const sh = this.h * 0.4; g.save(); g.translate(this.w / 2, this.h - sh / 2); sprite(g, 'rscene', this.w, sh, (q) => { q.translate(-this.w / 2, sh / 2 - this.h); stage(q, this.w, this.h, gy); }); g.restore();
    this.towers.forEach((t, i) => {
      if (!t) return; const H = gy - 20 - t.top, off = (1 - t.k) * (H + 40);
      g.save(); g.beginPath(); g.rect(t.x - 90, 0, 180, gy - 12); g.clip(); g.translate(t.x, t.top + off); sprite(g, `rtaarn${i}${Math.round(H)}`, 150, H * 2 + 60, (q) => tower(q, H, i)); g.restore();
      g.save(); g.translate(t.x, gy - 14); g.globalAlpha = clamp(t.k * 2); sprite(g, 'rsne', 170, 60, (q) => { for (const [x, r] of [[-44, 17], [-14, 24], [20, 22], [48, 15]]) clay(q, oval(x, 6, r * 1.3, r * 0.8), '#f4fbff', -14, 22, 3); }); g.restore();
      t.groups.forEach((s, j) => {
        const n = t.groups.length, k = s.k, tx = t.x + (n > 1 ? (j - (n - 1) / 2) * 46 : 0), ty = t.top + 4 + (n > 1 && j === 1 ? -6 : 0), S = lerp(1.5, n > 1 || this.task?.mode === 'par' || this.task?.mode === 'begge' ? 0.56 : 0.86, k);
        g.save(); g.translate(lerp(this.cx, tx, k), lerp(this.cy + 110, ty, k) - Math.sin(k * Math.PI) * 90); g.scale(S, S); sculpture(g, s.words); g.restore();
        const a = Math.sin(this.t * 1.8 + i * 2 + j); if (k === 1 && a > 0.6) { g.save(); g.globalAlpha = (a - 0.6) * 2.4; g.translate(tx + 24 * Math.sin(i * 7 + j), ty - 70); g.rotate(this.t); starPath(g, 13, 0.22, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); }
      });
    });
  }
  private drawGem(g: G) {
    const v = this.v, t = this.t, ice = 1 - v.sun; shadow(g, 0, this.ground - this.cy - 4, 170, 0.24);
    if (ice > 0.01) {
      g.save(); g.globalAlpha *= clamp(ice * 1.6); g.scale(lerp(0.6, 1, ice), lerp(0.6, 1, ice));
      if (v.glow > 0.02) { g.save(); g.globalAlpha *= v.glow * 0.8; const q = g.createRadialGradient(0, 0, 90, 0, 0, 220); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(190,235,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 220, 0, TAU); g.fill(); g.restore(); }
      g.save(); g.translate(0, 14); sprite(g, 'rkrystal', 420, 420, crystal); g.restore();
      const md = this.task?.mode, sp = md === 'begge' ? 4 : md === 'to' ? 3 : md === 'par' ? 2 : 0;
      for (let i = 0; i < sp; i++) { if (md === 'begge' ? this.items.some((q) => (q.p ?? 0) === i) || !this.items.length : i < this.items.length) continue; const [x, y, s] = SPOTS[sp - 1][i]; g.save(); g.translate(x, y); g.scale(1 + Math.sin(t * 3 + i) * 0.03, 1 + Math.sin(t * 3 + i) * 0.03); fill(g, circle(0, 0, 58 * s), 'rgba(255,255,255,.4)'); g.strokeStyle = 'rgba(70,130,190,.55)'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([11, 13]); g.beginPath(); g.arc(0, 0, 58 * s, 0, TAU); g.stroke(); g.setLineDash([]); g.restore(); }
      for (const q of this.items) { const h = Math.sin(clamp(q.hop) * Math.PI); g.save(); g.translate(q.x, q.y - h * 26); g.scale(q.s * (1 + h * 0.16), q.s * (1 + h * 0.16)); sprite(g, 'rord' + q.w, 134, 134, (z) => icon(z, q.w), 1.4); if (md === 'dob' && q.p === 1) { g.translate(-46, -50); sprite(g, 'rforlyd' + firstOf(q.w), 90, 90, (z) => { clay(z, circle(0, 0, 36), '#ffcb3a', -36, 36, 4); fill(z, circle(0, 0, 30), '#fffdf2'); motif.letter(z, firstOf(q.w), 38, '#9b6bdf'); }); } g.restore(); }
      if (this.sne > 0.01) { g.save(); g.globalAlpha *= clamp(this.sne); sprite(g, 'rsneet', 300, 320, sneet); g.restore(); }
      g.save(); g.translate(0, 14); sprite(g, 'rkrystal2', 420, 420, glare); g.restore();
      for (let i = 0; i < 5; i++) { const a = Math.sin(t * 1.6 + i * 1.9); if (a < 0.4) continue; g.save(); g.globalAlpha *= (a - 0.4) * 1.6; g.translate([-96, 88, 104, -70, 30][i], [-70, -104, 60, 96, -132][i]); g.rotate(t * 0.6); starPath(g, 15, 0.2, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); }
      if (v.white > 0) { g.globalAlpha *= v.white; g.translate(0, 14); fill(g, GEM, '#ffffff'); }
      g.restore();
    }
    if (v.sun > 0.01) {
      g.save(); g.translate(0, lerp(150, 0, v.sun)); g.scale(v.sun, v.sun); const p = 1 + v.glow * 0.1 + Math.sin(t * 3) * 0.015; g.save(); g.translate(0, -8 + Math.sin(t * 1.8) * 5); g.scale(1.5 * p, 1.5 * p); sun(g, t * 3, v.glow > 0.4 || this.busy); g.restore();
      g.translate(0, 120); sprite(g, 'rskaal', 260, 150, bowl); g.restore();
    }
  }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    const n = this.next(); if (!n || this.finished || !this.cards.every((c) => c.n.y < this.h)) return null;
    const p = (q: Node): Pt => ({ x: q.x, y: q.y }), to = { x: this.slot.x, y: this.slot.y }, bad = this.cards.find((c) => c.n.enabled && !this.fits(c.w));
    return { drag: [p(n), to], ...(bad && { wrong: { drag: [p(bad.n), to] as [Pt, Pt] } }) };
  }
}

// ---- Is ----
/** En forhøjning af is og sne, som søstrene og tårnene står på. */
function stage(g: G, w: number, h: number, gy: number) {
  const x = 176, top = gy - 44, lip = gy + 30, end = h * 0.815;
  fill(g, oval(w * 0.55, end + 6, w * 0.42, 22), 'rgba(60,90,160,.16)');
  clay(g, box(x, top + 20, w, end - top - 20, [40, 0, 0, 34]), '#a3cff3', top, end, 8);
  for (let i = 0; i < 12; i++) { const a = x + 40 + i * 92; fill(g, poly(a, lip, a + 44, lip, a + 26, end - 4, a - 10, end - 4), i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(80,140,210,.1)'); }
  clay(g, box(x - 10, top, w, lip - top, [44, 0, 0, 34]), '#e9f6ff', top, lip, 6); fill(g, oval(w * 0.56, gy - 6, w * 0.34, 24), 'rgba(255,255,255,.6)');
  for (let i = 0; i < 40; i++) { const a = x + 24 + i * 29, l = 12 + ((i * 7) % 5) * 7; fill(g, poly(a - 10, lip - 4, a + 10, lip - 4, a + 1, lip + l), '#f6fcff'); }
  for (const [px, py, pw, ph, r, c] of [[w - 22, h * 0.95, 70, 226, 0.05, '#9fdcf5'], [w - 74, h * 0.96, 50, 146, -0.12, '#bdb4f4'], [w - 112, h * 0.97, 36, 84, -0.24, '#f0b8e0']] as const) shard(g, px, py, pw, ph, r, c);
  clay(g, oval(w - 30, h * 0.99, 130, 32), '#f6fcff', h * 0.95, h, 4);
}
const GEM = poly(0, -152, 80, -128, 126, -58, 126, 66, 86, 128, -86, 128, -126, 66, -126, -58, -80, -128);
const INNER = [0, -112, 58, -94, 92, -42, 92, 50, 62, 96, -62, 96, -92, 50, -92, -42, -58, -94], OUTER = [0, -152, 80, -128, 126, -58, 126, 66, 86, 128, -86, 128, -126, 66, -126, -58, -80, -128];
/** Spids istap. */
const shard = (g: G, x: number, y: number, w: number, h: number, r: number, c: string) => {
  g.save(); g.translate(x, y); g.rotate(r); clay(g, poly(-w / 2, 0, -w / 2, -h * 0.72, 0, -h, w / 2, -h * 0.72, w / 2, 0), c, -h, 0, 3);
  fill(g, poly(-w / 2, 0, -w / 2, -h * 0.72, 0, -h, -w * 0.12, -h * 0.66, -w * 0.12, 0), 'rgba(255,255,255,.5)'); g.restore();
};
function crystal(g: G) {
  for (const [x, w, h, r] of [[-118, 44, 120, -0.42], [118, 46, 130, 0.42], [-86, 40, 96, -0.7], [92, 38, 90, 0.72]]) shard(g, x, 136, w, h, r, '#9fd6f7');
  const gr = g.createLinearGradient(0, -152, 0, 128); gr.addColorStop(0, '#effaff'); gr.addColorStop(0.5, '#c3e8fb'); gr.addColorStop(1, '#8fcbf2'); g.fillStyle = gr; g.fill(GEM);
  // Facetterne: hver side får sit eget lys
  const tone = [0.5, 0.18, -0.06, -0.16, -0.2, -0.1, 0.12, 0.45, 0.65];
  for (let i = 0; i < 9; i++) { const j = (i + 1) % 9, p = poly(OUTER[i * 2], OUTER[i * 2 + 1], OUTER[j * 2], OUTER[j * 2 + 1], INNER[j * 2], INNER[j * 2 + 1], INNER[i * 2], INNER[i * 2 + 1]), a = tone[i]; fill(g, p, a > 0 ? `rgba(255,255,255,${a})` : `rgba(52,120,190,${-a})`); }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.lineJoin = 'round'; const q = poly(...INNER); fill(g, q, 'rgba(244,252,255,.78)'); g.stroke(q); g.stroke(GEM);
  for (const [x, w, h, r] of [[-104, 34, 78, -0.2], [104, 36, 84, 0.24], [-132, 30, 52, -0.5], [136, 28, 50, 0.5]]) shard(g, x, 140, w, h, r, '#bfe6fb');
  for (const [x, rx] of [[-120, 40], [-70, 44], [-10, 56], [54, 48], [112, 44]]) clay(g, oval(x, 138, rx, 21), '#f6fcff', 117, 159, 4);
}
/** Lyset oven på billedet, så det sidder inde i isen. */
function glare(g: G) {
  g.save(); g.clip(poly(...INNER)); g.globalAlpha = 0.3; fill(g, poly(-92, 10, -30, -120, 8, -120, -78, 70), '#fff'); fill(g, poly(-56, 100, 40, -120, 54, -120, -40, 100), '#fff'); g.restore();
  g.save(); g.globalAlpha = 0.85; for (const s of [-1, 1]) line(g, '#fff', 4, (q) => { q.moveTo(s * 119, 40); q.lineTo(s * 119, 58); }); line(g, '#fff', 7, (q) => { q.moveTo(-112, -52); q.lineTo(-74, -112); }); g.restore();
}
/** Krystallen er sneet til: kun hukommelsen kan se, hvad der er derinde. */
function sneet(g: G) {
  g.save(); g.clip(poly(...INNER)); fill(g, box(-100, -120, 200, 230, 0), 'rgba(236,247,255,.97)'); const r = seeded(9);
  for (let i = 0; i < 26; i++) clay(g, circle((r() - 0.5) * 190, (r() - 0.5) * 220, 14 + r() * 20), i % 3 ? '#f7fcff' : '#dcefff', -120, 110, 1.5);
  for (const [x, y, k] of [[-34, -40, 26], [38, 4, 32], [-26, 56, 22]]) for (let i = 0; i < 3; i++) line(g, '#a9d6f5', 5, (q) => { const a = (i * Math.PI) / 3; q.moveTo(x - Math.cos(a) * k, y - Math.sin(a) * k); q.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); });
  g.restore();
}
function bowl(g: G) {
  clay(g, path((p) => { p.moveTo(-104, -34); p.quadraticCurveTo(-88, 34, -30, 36); p.lineTo(-40, 60); p.lineTo(40, 60); p.lineTo(30, 36); p.quadraticCurveTo(88, 34, 104, -34); p.quadraticCurveTo(0, 6, -104, -34); }), '#ffb84d', -34, 60, 7);
  for (const x of [-52, 0, 52]) { g.save(); g.translate(x, 14 - Math.abs(x) * 0.12); starPath(g, 11); g.fillStyle = '#fff3c4'; g.fill(); g.restore(); }
}
const frost = (g: G, s: number) => sprite(g, 'rfrost' + s, s + 24, s + 24, (q) => {
  const r = seeded(5); q.save(); q.clip(box(-s / 2, -s / 2, s, s, s * 0.25)); q.globalAlpha = 0.8;
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 6; i++) { const a = r() * 1.6, l = s * (0.1 + r() * 0.17); line(q, '#ffffff', 5 - i * 0.5, (z) => { z.moveTo((x * s) / 2, (y * s) / 2); z.lineTo((x * s) / 2 - x * Math.cos(a) * l * 1.6, (y * s) / 2 - y * Math.sin(a) * l * 1.6); }); }
  q.restore();
});
/** Istårn: toppen i (0,0), H højt. */
function tower(g: G, H: number, i: number) {
  const c = ['#a8daf8', '#b9d2fb', '#a5e0f2', '#c3cffa', '#aad6fb'][i % 5], w = 74;
  clay(g, path((p) => { p.moveTo(-w / 2, 20); p.lineTo(w / 2, 20); p.lineTo(w / 2 + 10, H + 40); p.lineTo(-w / 2 - 10, H + 40); p.closePath(); }), c, 0, H + 40, 6);
  fill(g, poly(-w / 2 + 6, 20, -w / 2 + 22, 20, -w / 2 + 18, H + 40, -w / 2 - 4, H + 40), 'rgba(255,255,255,.4)');
  for (let y = 78; y < H - 10; y += 76) { fill(g, path((p) => { p.moveTo(-11, y + 34); p.lineTo(-11, y + 8); p.quadraticCurveTo(0, y - 14, 11, y + 8); p.lineTo(11, y + 34); p.closePath(); }), dark(c, 0.26)); fill(g, path((p) => { p.moveTo(-7, y + 34); p.lineTo(-7, y + 10); p.quadraticCurveTo(0, y - 6, 7, y + 10); p.lineTo(7, y + 34); p.closePath(); }), '#ffeeb0'); }
  for (const x of [-34, -17, 0, 17, 34]) { const l = 20 + Math.abs(Math.sin(x * 3 + i)) * 22; fill(g, poly(x - 8, 26, x + 8, 26, x, 26 + l), light(c, 0.6)); }
  clay(g, box(-w / 2 - 12, 0, w + 24, 30, 13), light(c, 0.35), 0, 30, 5); clay(g, oval(0, 2, w / 2 + 8, 10), '#ffffff', -8, 12, 2);
}
/** Tingene, der rimede, som én isskulptur. Origo i bunden, ca. 150 høj. */
function sculpture(g: G, words: WordId[]) {
  g.save(); g.translate(0, -90); sprite(g, 'rskulp' + words.join(), 230, 220, (q) => {
    const put: [number, number, number][] = words.length > 2 ? [[-40, 42, 0.66], [40, 42, 0.66], [0, -26, 0.66]] : [[0, 32, 0.92], [0, -46, 0.7]];
    const all = (dx = 0, dy = 0) => words.slice(0, 3).forEach((w, i) => { const [x, y, s] = put[i]; q.save(); q.translate(x + dx, y + dy); q.scale(s, s); icon(q, w); q.restore(); });
    for (let i = 0; i < 10; i++) all(Math.cos((i / 10) * TAU) * 4.5, Math.sin((i / 10) * TAU) * 4.5);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f2fbff'; q.fillRect(-140, -140, 280, 280); q.globalCompositeOperation = 'source-over'; all();
    // Farverne bliver til is: mørkt → dyb blå, lyst → hvidt
    const im = q.getImageData(0, 0, q.canvas.width, q.canvas.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const m = clamp((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255), e = m * m * (3 - 2 * m); d[i] = 58 + 190 * e; d[i + 1] = 136 + 117 * e; d[i + 2] = 205 + 50 * e; }
    q.putImageData(im, 0, 0); q.globalCompositeOperation = 'source-atop';
    q.globalAlpha = 0.4; fill(q, poly(-90, 60, -10, -110, 14, -110, -62, 90), '#fff'); fill(q, poly(-20, 100, 62, -70, 70, -70, -8, 100), '#fff'); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  }, 1.4); g.restore();
}
motif.sculpture = sculpture;
/** Kortet i vælgeren: et ord flyver ind til det, der rimer, og fryser fast. */
export function kortRim(g: G, t: number) {
  const u = t % 5, k = ease.inOut(clamp((u - 0.9) / 0.7)), ind = k >= 1, h = ind ? Math.abs(Math.sin(t * 5)) * 8 : 0, hv = 1 - clamp((u - 1.6) / 0.5); sprite(g, 'rk-bag', 280, 280, (q) => { const gr = q.createLinearGradient(0, -140, 0, 140); gr.addColorStop(0, '#b9d8fb'); gr.addColorStop(1, '#f1e9ff'); q.fillStyle = gr; q.fillRect(-140, -140, 280, 280); clay(q, oval(0, 132, 170, 46), '#f4faff', 86, 170, 4); });
  g.save(); g.translate(0, -6); g.scale(0.78, 0.78); sprite(g, 'rkrystal', 420, 420, (q) => { q.translate(0, 0); crystal(q); }); for (const [w, x, y] of [['kat', -46, -h], ['hat', lerp(-10, 46, k), lerp(190, -h, k)]] as [WordId, number, number][]) { if (w === 'hat' && u < 0.3) continue; g.save(); g.translate(x, y - 14); const s = w === 'hat' ? lerp(1.25, 0.74, k) : 0.74; g.scale(s, s); if (w === 'hat' && !ind) wordCard(g, w, 128); else sprite(g, 'rord' + w, 134, 134, (z) => icon(z, w), 1.4); g.restore(); }
  if (ind && hv > 0) { g.globalAlpha = hv; fill(g, GEM, '#ffffff'); g.globalAlpha = 1; } g.restore();
}

import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, line, live, oval, path, shadow, sprite } from '../art/kit';
import { BH, BW, STILL, billede, stille, type HistId } from '../art/venner-film';
import { dyr } from '../art/dyr';
import type { Life } from '../art/critters';
import { sprite2 } from '../art/places';
import { nyt, opgave, type Typer } from '../store';
import type { WordId } from '../words';
import { DrypTur } from './dryptur';
import { quiet } from './tal';

/**
 * Det, man skal vide om hver historie, så opgaverne altid har ét svar. tre/fire: de udsnit, hvor rækkefølgen kan ses på billederne alene
 * (grisen er ren både før og efter badet, så de to må ikke stå uden det, der sker imellem). slut: billederne før et valg af slutning. ligner: historier med de samme figurer.
 */
interface Fakta { tre?: string; fire?: string; fem?: false; slut?: string; ligner: HistId[]; treat: WordId }
const TRE = '012 123 234 023 013 134 024 124', FIRE = '0123 1234 0134 0234 0124';
export const FAKTA: Record<HistId, Fakta> = {
  snemand: { slut: '123', ligner: ['gave', 'solsikke'], treat: 'hat' }, taarn: { slut: '123', ligner: ['pandekage', 'kage'], treat: 'stjerne' },
  kage: { tre: '012 123 234 023 013 134', fire: '0123 1234 0234 0134', slut: '123', ligner: ['taarn', 'pandekage'], treat: 'fest' }, skole: { ligner: ['solsikke', 'gave'], treat: 'bog' },
  froe: { ligner: ['is', 'solsikke'], treat: 'hjerte' }, aeg: { ligner: ['pandekage', 'raket'], treat: 'drage' }, solsikke: { ligner: ['skole', 'ballon'], treat: 'blomst' },
  gris: { tre: '012 123 234 134 124', fire: '1234', fem: false, ligner: ['is', 'kage'], treat: 'gris' }, ballon: { slut: '012', ligner: ['solsikke', 'gris'], treat: 'ballon' },
  gave: { ligner: ['snemand', 'skole'], treat: 'gave' }, is: { slut: '123', ligner: ['gris', 'gave'], treat: 'is' }, raket: { slut: '123', ligner: ['aeg', 'solsikke'], treat: 'robot' }, pandekage: { ligner: ['taarn', 'kage'], treat: 'pande' },
};
const ALLE = Object.keys(FAKTA) as HistId[];
export type HType = 'tre' | 'midt' | 'saa' | 'fire' | 'forkert' | 'fem' | 'byt' | 'bland' | 'to';
export const TYPER: Typer<HType> = { tre: [1, 3], saa: [1, 8], midt: [2, 6], fire: [3, 5], forkert: [3, 6], byt: [4, 8], fem: [5, 8], bland: [6, 8], to: [6, 8] };
export interface Kig { h: HistId; i: number }
/** raekke: det rigtige i hver plads. fast: pladser, der er lagt fra start. bunke: kortene, hun vælger mellem. */
export interface Plan { type: HType; h: HistId; raekke: Kig[]; fast: number[]; bunke: Kig[]; /** Pladser, der er byttet om, eller pladsen med det forkerte billede. */ fejl: number[]; /** Den gæst, der hører til i en anden historie. */ gaest?: Kig }
const tal = (s: string) => [...s].map(Number), alle = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Laver én opgave. Uden for klassen, så prøven kan lave tusindvis. */
export function lav(type: HType, niveau: number, vaelg = (l: readonly HistId[]) => pick(l)): Plan {
  const F = FAKTA, brug = (type === 'saa' ? ALLE.filter((h) => F[h].slut) : ['fem', 'to'].includes(type) ? ALLE.filter((h) => F[h].fem !== false) : ALLE), h = vaelg(brug), f = F[h], K = (i: number): Kig => ({ h, i });
  const gaest = (): Kig => { const o = niveau >= 5 ? pick(f.ligner) : pick(ALLE.filter((x) => x !== h && !f.ligner.includes(x))); return { h: o, i: Math.floor(Math.random() * 5) }; };
  const tre = () => tal(pick((f.tre ?? TRE).split(' '))), fire = () => tal(pick((f.fire ?? FIRE).split(' '))), fem = () => alle(5);
  if (type === 'midt') { const a = pick([0, 1, 2]), andre = alle(5).filter((i) => i < a || i > a + 2); return { type, h, raekke: [K(a), K(a + 1), K(a + 2)], fast: [0, 2], fejl: [], bunke: shuffle([K(a + 1), ...sample(andre, niveau >= 4 ? 2 : 1).map(K)]) }; }
  if (type === 'saa') { const foer = tal(f.slut!), g = niveau < 3 ? null : foer[0] > 0 ? K(0) : gaest(); return { type, h, raekke: [...foer.map(K), K(4)], fast: [0, 1, 2], fejl: [], bunke: shuffle([K(4), K(5), ...(g ? [g] : [])]) }; }
  if (type === 'to') { const hul = pick([[1, 3], [1, 2], [2, 3], [0, 2], [2, 4]]), g = gaest(); return { type, h, raekke: fem().map(K), fast: alle(5).filter((i) => !hul.includes(i)), fejl: [], bunke: shuffle([...hul.map(K), g]), gaest: g }; }
  const l = type === 'tre' ? tre() : type === 'fem' ? fem() : type === 'fire' ? fire() : (type === 'byt' || type === 'forkert') && niveau >= 6 && f.fem !== false ? fem() : type === 'bland' && niveau >= 8 && f.fem !== false ? fem() : fire(), raekke = l.map(K), n = l.length;
  if (type === 'byt') { const a = Math.floor(Math.random() * (n - 1)), b = niveau >= 6 ? pick(alle(n).filter((i) => i !== a)) : a + 1; return { type, h, raekke, fast: [], fejl: [a, b].sort(), bunke: [] }; }
  if (type === 'forkert') { const g = gaest(); return { type, h, raekke, fast: [], fejl: [1 + Math.floor(Math.random() * (n - 1))], bunke: [], gaest: g }; }
  const g = type === 'bland' ? gaest() : undefined; let bunke: Kig[]; do bunke = shuffle([...raekke, ...(g ? [g] : [])]); while (bunke.every((k, i) => k === raekke[i]));
  return { type, h, raekke, fast: [], fejl: [], bunke, gaest: g };
}
const ens = (a: Kig, b: Kig) => a.h === b.h && a.i === b.i;
/** Passer kortet i pladsen? Slutningerne er begge gode. */
export const passer = (p: Plan, i: number, k: Kig) => ens(p.raekke[i], k) || (p.type === 'saa' && k.h === p.h && i === p.raekke.length - 1 && k.i >= 4);

const B = 0.72;
interface Kort extends Kig { n: Node; plads: Plads | null; hx: number; hy: number; hs: number; last: boolean; ned: number; /** Skævheden i bunken; retter sig op på snoren. */ skaev: number }
interface Plads { x: number; y: number; s: number; kort: Kort | null; nr: number; n: Node; laast: boolean }

/** Billedhistorien: læg billederne på snoren, som det skete, og se dem som film. */
export class Historie extends Game {
  id = 'venner' as const;
  maxLevel = 8; rounds = 4; canTurn = true;
  plan!: Plan;
  private kort: Kort[] = []; private pladser: Plads[] = []; private busy = true; private klar: (() => void) | null = null; private tur: DrypTur | null = null;
  private snor = { a: 0, y: 118 }; private lys = { k: 0 }; private film: { ids: Kig[]; nr: number; k: number; skift: number; poke: number } | null = null;
  private slut: Kig | null = null; private publikum: Node[] = [];

  setup() {
    this.add((g) => this.tegnSnor(g), { z: 6 });
    this.add((g) => { if (this.lys.k > 0) { g.globalAlpha *= this.lys.k; g.fillStyle = 'rgba(24,18,58,.78)'; g.fillRect(0, 0, this.w, this.h); this.tegnStraale(g); } }, { z: 760 });
    const s = this.laerred(); const n = this.add((g) => this.tegnFilm(g), { x: s.x, y: s.y, z: 800, hitW: s.w, hitH: s.h, tag: 'laerred' }); n.enabled = false; this.skaerm = n;
    n.onDown = () => { const f = this.film, p = this.finger; if (!f || !p) return; f.poke = 1; sfx.boing(); fx.sparkle(p.x, p.y, pick(['#ffd75e', '#ff8fba', '#8fd0ff']), 8, 200); };
  }
  private skaerm!: Node;
  private laerred() { const h = Math.min(this.h * 0.76, (this.w - 330) * 0.75), w = h * BW / BH; return { x: Math.max(this.w / 2, 190 + w / 2), y: this.h * 0.52, w, h }; }

  async round(i: number) {
    const lv = this.level, type: HType = this.turn ? 'byt' : opgave(this.leg, TYPER, lv);
    const p = this.plan = lav(type, lv, (l) => nyt('venner.historie.h', l)); this.busy = true; this.slut = null; this.treat = FAKTA[p.h].treat; this.hint = () => this.vis();
    let ret = false; if (this.turn && Math.random() < 0.4) { ret = true; p.fejl = []; }
    this.saetOp(p); void this.tween(this.snor, { a: 1 }, 0.4, ease.out); await this.wait(0.15);
    const sp: Line = type === 'saa' ? 'historie.saa' : type === 'midt' || type === 'to' ? 'historie.midt' : type === 'forkert' ? 'historie.forkert' : type === 'byt' ? 'historie.byt' : type === 'bland' ? 'historie.bland' : 'historie.raekke';
    if (this.turn) {
      void this.ask('tur.nu'); this.dryp.react('dance', 2); await quiet(this); await this.haengOp(0.35); this.tur = new DrypTur(this, ret); await this.tur.judge(this.w / 2 + 60, this.h * 0.76); this.tur = null;
      if (ret) { await this.vaerSaaGod(p); return; }
    } else { void this.ask(sp); this.prompt = [sp]; void this.haengOp(0.09); await this.wait(0.5); }
    if (this.turn) void this.ask(sp);
    const loest = new Promise<void>((r) => (this.klar = r)); this.busy = false; void i; await loest; this.klar = null; this.hint = null; await this.vaerSaaGod(p);
  }
  /** Ros, film og oprydning. */
  private async vaerSaaGod(p: Plan) {
    this.busy = true; for (const k of this.kort) { k.n.drag = undefined; k.n.enabled = false; }
    const ud = this.kort.filter((k) => !k.plads); for (const k of ud) void this.tween(k.n, { y: this.h + 160, rot: 0.4 }, 0.45, ease.in).then(() => { k.n.dead = true; }); this.kort = this.kort.filter((k) => k.plads);
    for (const [j, k] of [...this.kort].sort((a, b) => a.plads!.nr - b.plads!.nr).entries()) { void this.wait(j * 0.1).then(() => { k.n.poke(7); sfx.count(j + 1); fx.sparkle(k.n.x, k.n.y - 60 * k.n.scale, '#ffd75e', 6, 160); }); }
    if (!this.turn) await this.cheer(); else await this.wait(0.6);
    const s = this.slut ?? p.raekke[p.raekke.length - 1], alt = s.i === 5; this.making = { k: 'foto', who: `film:${p.h}:${s.i === 5 ? 5 : 4}` };
    await this.koer(p.h, alt); this.ryd();
  }
  private ryd() { for (const k of this.kort) k.n.dead = true; for (const q of this.pladser) q.n.dead = true; for (const n of this.publikum) { n.enabled = false; void this.tween(n, { y: this.h + 280 }, 0.4, ease.in).then(() => { n.dead = true; }); } this.kort = []; this.pladser = []; this.publikum = []; void this.tween(this.snor, { a: 0 }, 0.2); }

  // ---- Opstilling ----
  private saetOp(p: Plan) {
    const n = p.raekke.length, sw = Math.min((this.w - 56) / n - 20, 318, (this.h * 0.37) * BW / BH), s = sw / (BW * B), dx = Math.min((this.w - 56) / n, sw + 46), y = this.snor.y + (BH * B * s) / 2 + 4;
    this.pladser = p.raekke.map((_, i) => {
      const q: Plads = { x: this.w / 2 + (i - (n - 1) / 2) * dx, y: y + this.bug(this.w / 2 + (i - (n - 1) / 2) * dx), s, kort: null, nr: i, laast: false, n: null! as Node };
      q.n = this.add((g) => this.tegnPlads(g, q), { x: q.x, y: q.y, z: 8, scale: s, alpha: 0, tag: '' }); void this.tween(q.n, { alpha: 1 }, 0.3, ease.out, i * 0.06); return q;
    });
    const paa = (k: Kig, i: number, laast: boolean) => { const c = this.nytKort(k, this.w + 200 + i * 60, -120); this.saet(c, this.pladser[i]); c.last = laast; this.pladser[i].laast = laast; };
    if (p.type === 'byt' || p.type === 'forkert') { const l = [...p.raekke]; if (p.type === 'forkert') l[p.fejl[0]] = p.gaest!; else if (p.fejl.length) { const [a, b] = p.fejl;[l[a], l[b]] = [l[b], l[a]]; } l.forEach((k, i) => paa(k, i, false)); }
    else for (const i of p.fast) paa(p.raekke[i], i, true);
    if (!p.bunke.length && !this.turn) this.kald();
    // Bunken: hulter til bulter under snoren, i to rækker, når der er mange
    const m = p.bunke.length, x0 = 214, W = this.w - x0 - 16, top = y + (BH * B * s) / 2 + 34, H = this.h - top - 12, rk = m > 3 ? 2 : 1, kol = Math.ceil(m / rk), cs = Math.min((W / kol - 34) / (BW * B + 18), (H / rk - 20) / (BH * B + 18), 1.24);
    p.bunke.forEach((k, j) => {
      const r = Math.floor(j / kol), ant = r === rk - 1 ? m - r * kol : kol, cw = (BW * B + 18) * cs + 26, x = x0 + W / 2 + (j - r * kol - (ant - 1) / 2) * cw, yy = top + (r + 0.5) * (H / rk), c = this.nytKort(k, x, this.h + 200);
      c.hx = x; c.hy = yy; c.hs = cs; this.hjem(c);
    });
  }
  /** Ligger der ingen kort på tæppet, sidder vennerne der og kigger med. */
  private kald() {
    const x0 = 214, W = this.w - x0 - 30; for (const [i, id] of sample(['kanin', 'gris', 'pindsvin', 'hund', 'raev', 'pingvin', 'egern', 'guli'] as const, 4).entries()) {
      const s = id === 'pindsvin' ? 1.35 : 1.12, l: Life = { t: 0, seed: i * 1.7 }; let hop = 0;
      const n = this.add((g) => { l.t = this.t; l.happy = this.t < hop; const f = this.finger; l.look = f && this.t - f.t < 3 ? { x: clamp((f.x - n.x) / 300, -1, 1), y: clamp((f.y - n.y) / 300, -1, 1) } : { x: (this.w / 2 - n.x) / 700, y: -0.9 }; g.translate(0, -110); live(g, 'vhpub' + i, 300, 320, (q) => { q.translate(0, 110); dyr(q, id, l); }); }, { x: x0 + (i + 0.5) * W / 4, y: this.h + 260, z: 20 + (i % 2), scale: s, hitW: 130, hitH: 170, hitY: -85, tag: 'publikum' });
      n.onDown = () => { hop = this.t + 1.2; sfx.boing(); fx.hearts(n.x, n.y - 170, 3); }; void this.tween(n, { y: this.h - (i % 2 ? 52 : 92) }, 0.6, ease.back, 0.2 + i * 0.12); this.publikum.push(n);
    }
  }
  private nytKort(k: Kig, x: number, y: number) {
    const c: Kort = { ...k, n: null! as Node, plads: null, hx: x, hy: y, hs: 1, last: false, ned: 0, skaev: rand(0.055, 0.02) * (this.kort.length % 2 ? 1 : -1) };
    c.n = this.add((g) => this.tegnKort(g, c), { x, y, z: 30, hitW: BW * B + 14, hitH: BH * B + 14, tag: `kort:${k.h}${k.i}` });
    this.kort.push(c);
    if (this.plan.type === 'forkert') { c.n.onDown = () => { sfx.pick(); c.ned = 1.6; }; c.n.onTap = () => void this.peg(c); }
    else c.n.drag = { home: { x, y }, targets: () => this.pladser.filter((q) => !q.laast && q !== c.plads).map((q) => ({ x: q.x, y: q.y, r: Math.max(110, BW * B * q.s * 0.55), node: q.kort?.n ?? q.n }) as Target), accepts: (t) => !this.busy && !this.pladser.find((q) => q.x === t.x)?.laast, onPick: () => { c.ned = 1e9; }, onAccept: (t) => this.lagt(c, this.pladser.find((q) => q.x === t.x)!) };
    c.n.update = (dt) => {
      const holdt = this.holder(c); if (holdt) c.ned = Math.max(c.ned, 1); else if (c.ned > 0) c.ned = c.ned > 100 ? 1.4 : c.ned - dt;
      if (c.plads && !holdt && this.selected !== c.n) c.n.rot = Math.sin(this.t * 1.4 + c.plads.nr * 1.1) * 0.02; if (c.last) c.n.enabled = false;
    };
    return c;
  }
  private holder(c: Kort) { for (const d of this.drags.values()) if (d.node === c.n) return true; return false; }
  /** Snoren hænger lidt på midten. */
  private bug(x: number) { const u = x / this.w; return 4 * u * (1 - u) * 20; }
  private hjem(c: Kort) { const q = c.plads, h = q ? { x: q.x, y: q.y, scale: q.s } : { x: c.hx, y: c.hy, scale: c.hs }; if (c.n.drag) c.n.drag.home = h; c.n.enabled = !c.last; return h; }
  private saet(c: Kort, q: Plads | null) { if (c.plads?.kort === c) c.plads.kort = null; c.plads = q; if (q) q.kort = c; }
  private async haengOp(d: number) {
    for (const [j, c] of this.kort.entries()) { const h = this.hjem(c); c.n.scale = h.scale * 0.8; void this.tween(c.n, h, 0.5, ease.back, j * d).then(() => sfx.tick()); }
    await this.wait(this.kort.length * d + 0.35);
  }

  // ---- Svar ----
  private lagt(c: Kort, q: Plads) {
    const fra = c.plads, var_ = q.kort; this.saet(c, null); if (var_ && var_ !== c) { this.saet(var_, null); if (fra) this.saet(var_, fra); this.hjem(var_); if (!this.holder(var_)) void this.sendHome(var_.n); }
    this.saet(c, q); this.hjem(c); void this.sendHome(c.n, 0.25); sfx.snap(); c.n.poke(6); c.ned = 1.4;
    if (this.plan.type === 'byt') { this.busy = true; void this.wait(0.45).then(() => this.byttet(c, fra!)); return; }
    if (this.pladser.every((p) => p.kort)) { this.busy = true; void this.wait(0.5).then(() => this.tjek()); }
  }
  /** Kortet bliver hængende for altid. Uden drag slipper en finger, der stadig holder det. */
  private laas(c: Kort, q: Plads, s: number) { q.laast = c.last = true; c.n.drag = undefined; c.n.enabled = false; return this.tween(c.n, { x: q.x, y: q.y, scale: q.s }, s, ease.back); }
  private rigtig(q: Plads) { return !!q.kort && passer(this.plan, q.nr, q.kort); }
  private async tjek() {
    const galt = this.pladser.filter((q) => !this.rigtig(q));
    if (!galt.length) { const c = this.pladser[this.pladser.length - 1].kort!; this.slut = { h: c.h, i: c.i }; this.right(c.n.x, c.n.y); this.klar?.(); return; }
    // De kort, der ikke passer, ryster på hovedet og falder ned igen; resten bliver hængende
    const ene = this.plan.type === 'midt' || this.plan.type === 'saa', fremmed = galt.find((q) => q.kort!.h !== this.plan.h)?.kort;
    this.wrong(fremmed ? 'historie.gaest' : ene ? 'historie.imellem' : this.mistakes % 2 ? 'historie.foerst' : 'historie.endnu');
    // Hun kan gribe kortet midt i det hele, og så er bevægelsen væk: derfor ventes der på uret og ikke på kortene
    for (const q of galt) { const c = q.kort!; c.n.enabled = false; void this.tween(c.n, { rot: 0.12 }, 0.09).then(() => this.tween(c.n, { rot: -0.1 }, 0.09)).then(() => this.tween(c.n, { rot: 0 }, 0.09)); }
    await this.wait(0.32); for (const q of galt) { const c = q.kort!; this.saet(c, null); this.hjem(c); void this.sendHome(c.n, 0.4); } await this.wait(0.42);
    if (!this.klar) return;
    for (const q of this.pladser) if (q.kort && !q.laast) void this.laas(q.kort, q, 0.25);
    // Anden gang: billederne, der ikke skal med, går hjem. Tredje gang: det næste rigtige lægger sig selv
    if (this.mistakes >= 2) for (const c of this.kort.filter((k) => !k.plads && (k.h !== this.plan.h || !this.plan.raekke.some((_, i) => passer(this.plan, i, k)))).slice(0, ene && this.mistakes < 3 ? 1 : 9)) { c.n.drag = undefined; c.n.enabled = false; this.kort = this.kort.filter((k) => k !== c); void this.tween(c.n, { y: this.h + 200, rot: 0.5 }, 0.5, ease.in).then(() => { c.n.dead = true; }); }
    const tomme = this.pladser.filter((q) => !q.kort); this.busy = false;
    if (this.mistakes >= 3 && tomme.length > 1) { const q = tomme[0], c = this.kort.find((k) => !k.plads && passer(this.plan, q.nr, k)); if (c && !this.holder(c)) { this.saet(c, q); void this.laas(c, q, 0.6).then(() => { sfx.snap(); fx.sparkle(c.n.x, c.n.y, '#ffffff', 6, 140); }); } }
  }
  /** Dryp har byttet om på to: kun det bytte, der retter det, bliver hængende. */
  private async byttet(c: Kort, fra: Plads) {
    if (this.pladser.every((q) => this.rigtig(q))) { this.right(c.n.x, c.n.y); this.klar?.(); return; }
    this.wrong(this.mistakes % 2 ? 'historie.foerst' : 'historie.endnu'); await this.wait(0.6); const o = fra.kort, q = c.plads!;
    this.saet(c, null); if (o) this.saet(o, null); this.saet(c, fra); if (o) this.saet(o, q); for (const k of [c, o]) if (k) { this.hjem(k); if (!this.holder(k)) void this.sendHome(k.n); }
    await this.wait(0.4); if (this.mistakes >= 2) for (const i of this.plan.fejl) this.pladser[i].kort!.n.poke(9); this.busy = false;
  }
  private async peg(c: Kort) {
    if (this.busy || !c.plads) return; const p = this.plan;
    if (c.plads.nr !== p.fejl[0]) { this.wrong('historie.hoerer'); c.n.poke(5); if (this.mistakes >= 2) { const v = this.kort.filter((k) => k !== c && k.plads!.nr !== p.fejl[0] && k.n.alpha === 1)[0]; for (const k of [c, v]) if (k) { k.n.enabled = false; void this.tween(k.n, { alpha: 0.55 }, 0.3); k.n.update = undefined; } } return; }
    this.busy = true; const q = c.plads; this.right(c.n.x, c.n.y); this.saet(c, null); c.n.enabled = false; c.n.update = undefined; c.n.z = 60; sfx.slide(false);
    await this.tween(c.n, { y: c.n.y + 40, rot: 0.5 }, 0.2, ease.out); void this.tween(c.n, { y: this.h + 220, rot: 2 }, 0.6, ease.in).then(() => { c.n.dead = true; });
    for (const k of this.kort) void this.tween(k.n, { alpha: 1 }, 0.2); this.kort = this.kort.filter((k) => k !== c);
    const n = this.nytKort(p.raekke[q.nr], 130, this.h - 200); n.n.scale = 0.2; n.n.enabled = false; n.last = true; this.saet(n, q); this.dryp.react('point', 1.2); await this.tween(n.n, { x: q.x, y: q.y, scale: q.s }, 0.6, ease.back); sfx.snap(); this.klar?.();
  }
  /** Næste rigtige træk: kortet og pladsen. */
  private naeste(): { c: Kort; q: Plads } | null {
    const p = this.plan; if (p.type === 'forkert') { const q = this.pladser[p.fejl[0]]; return q?.kort ? { c: q.kort, q } : null; }
    for (const q of this.pladser) if (!this.rigtig(q)) { const c = this.kort.find((k) => !k.last && k.plads !== q && passer(p, q.nr, k) && !(k.plads && this.rigtig(k.plads))); if (c) return { c, q }; } return null;
  }
  private vis(): { from: Pt; to?: Pt } | null { if (this.busy) return null; const m = this.naeste(); return m && { from: { x: m.c.n.x, y: m.c.n.y }, to: this.plan.type === 'forkert' ? undefined : { x: m.q.x, y: m.q.y } }; }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); if (this.busy || !this.klar) return null; const m = this.naeste(); if (!m || !m.c.n.enabled) return null; const at = (o: Pt) => ({ x: o.x, y: o.y }), a = at(m.c.n);
    if (this.plan.type === 'forkert') { const f = this.kort.find((k) => k !== m.c && k.n.enabled); return { tap: a, wrong: f && { tap: at(f.n) } }; }
    const f = this.kort.find((k) => k !== m.c && !k.last && !passer(this.plan, m.q.nr, k)); return { drag: [a, at(m.q)], wrong: f && this.plan.type !== 'byt' ? { drag: [at(f.n), at(m.q)] } : f && f.plads !== m.q ? { drag: [at(f.n), at(m.q)] } : undefined };
  }

  // ---- Filmen ----
  private async koer(h: HistId, alt: boolean) {
    const s = this.laerred(), f = this.film = { ids: [0, 1, 2, 3, alt ? 5 : 4].map((i) => ({ h, i })), nr: 0, k: 0, skift: 1, poke: 0 }; if (h === 'ballon' && alt) f.ids.splice(3, 1);
    for (const [j, k] of this.kort.sort((a, b) => (a.plads?.nr ?? 0) - (b.plads?.nr ?? 0)).entries()) { k.n.update = undefined; k.n.z = 790 + j; void this.tween(k.n, { x: s.x, y: s.y, scale: s.w / (BW * B) * 0.9, alpha: 0 }, 0.5, ease.inOut, j * 0.07); }
    this.host.z = 770; sfx.whoosh(); this.skaerm.scale = 0; void this.tween(this.skaerm, { scale: 1 }, 0.5, ease.back, 0.25); await this.tween(this.lys, { k: 1 }, 0.55); this.skaerm.enabled = true; for (let i = 0; i < 5; i++) tone(1900, { dur: 0.02, vol: 0.06, at: i * 0.09 });
    // Første linje dækker billederne indtil vendepunktet, anden linje resten. Billedet lever videre, hvis fortælleren ikke er færdig
    const vend = f.ids.length - 2, spil = async (a: number, b: number) => { for (let i = a; i < b; i++) { if (i) { f.nr = i; f.k = 0; f.skift = 0; sfx.tick(); void this.tween(f, { skift: 1 }, 0.4, ease.inOut); } await this.tween(f, { k: 1 }, i === f.ids.length - 1 ? 3 : 2.3, ease.lin); } };
    this.prompt = []; const en = this.after(say(`historie.${h}.a` as Line)); await spil(0, vend); await en; const to = this.after(say(`historie.${h}.${alt ? 'c' : 'b'}` as Line)); await spil(vend, f.ids.length); await to; this.dryp.react('cheer', 1.6); fx.hearts(s.x, s.y - s.h * 0.3, 8); await this.wait(0.5);
    this.skaerm.enabled = false; void this.tween(this.lys, { k: 0 }, 0.45); await this.tween(this.skaerm, { scale: 0 }, 0.4, ease.in); this.film = null; this.host.z = 50;
  }
  update(dt: number) { const f = this.film; if (f) { f.poke = Math.max(0, f.poke - dt * 2.4); this.idle = 0; } else if (this.busy) this.idle = 0; }

  // ---- Tegning ----
  private tegnKort(g: G, c: Kort) {
    if (!c.plads && !this.holder(c)) g.rotate(c.skaev); const w = BW * B, h = BH * B, liv = c.ned > 0 && c.ned < 1e8 || this.holder(c), z = Math.min(1.9, Math.max(c.hs, c.plads?.s ?? 0, 0.9));
    sprite(g, 'vhramme', w + 60, h + 70, (q) => { shadow(q, 0, h / 2 + 14, w * 0.48, 0.22); clay(q, box(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 20), '#fffaf0', -h / 2 - 9, h / 2 + 9, 4); }, z > 1.2 ? 1.5 : 1);
    const f = (q: G) => { q.beginPath(); q.roundRect(-w / 2, -h / 2, w, h, 13); q.clip(); q.scale(B, B); };
    // Billedet vågner, mens hun holder det
    if (liv) { const s0 = STILL[c.h]?.[c.i] ?? 0.6, k = (this.t * 0.42 + s0) % 1.25; live(g, 'vhliv' + this.kort.indexOf(c), w + 2, h + 2, (q) => { q.save(); f(q); billede(q, c.h, c.i, Math.min(1, k), this.t, B * z); q.restore(); }, z); }
    else sprite(g, `vhk${c.h}${c.i}`, w + 2, h + 2, (q) => { q.save(); f(q); stille(q, c.h, c.i, B * z); q.restore(); }, z);
    if (c.plads) { g.save(); g.scale(1 / c.n.scale, 1 / c.n.scale); g.translate(0, -(h / 2 + 8) * c.n.scale); for (const s of [-1, 1]) { g.save(); g.translate(s * w * 0.34 * c.n.scale, 0); klemme(g, c.last ? PAL.yellow : PAL.pink); g.restore(); } g.restore(); }
  }
  private tegnPlads(g: G, q: Plads) {
    const w = BW * B, h = BH * B, p = q.kort ? 0 : 0.5 + Math.sin(this.t * 3 - q.nr * 0.7) * 0.5;
    if (!q.kort) { g.save(); g.setLineDash([12, 13]); line(g, `rgba(255,250,240,${0.6 + p * 0.35})`, 5, (c) => c.roundRect(-w / 2, -h / 2, w, h, 18)); g.restore(); fill(g, box(-w / 2, -h / 2, w, h, 18), 'rgba(255,250,240,.13)'); }
    if (!q.kort) { g.save(); const k = 1 / q.s; g.scale(k, k); sprite(g, 'vhnr' + q.nr, 90, 90, (c) => { clay(c, circle(0, 0, 32), '#ffcb3a', -32, 32, 4); c.font = '700 42px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#5a3f55'; c.fillText('' + (q.nr + 1), 0, 2); }); g.restore(); }
  }
  private tegnSnor(g: G) { const y = this.snor.y, W = this.w; line(g, '#e8d3a6', 6, (q) => { q.moveTo(24, y - 22); q.quadraticCurveTo(W / 2, y + 42 - 22, W - 24, y - 22); }); line(g, 'rgba(120,80,40,.25)', 2, (q) => { q.moveTo(24, y - 19); q.quadraticCurveTo(W / 2, y + 45 - 22, W - 24, y - 19); }); }
  private tegnStraale(g: G) { const s = this.laerred(), x = 178, y = this.h - 150, a = 0.2 + Math.sin(this.t * 23) * 0.02; const gr = g.createLinearGradient(x, y, s.x, s.y); gr.addColorStop(0, `rgba(255,244,200,${a * 1.7})`); gr.addColorStop(1, `rgba(255,244,200,${a * 0.4})`); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(s.x - s.w / 2, s.y - s.h / 2); g.lineTo(s.x + s.w / 2, s.y + s.h / 2); g.lineTo(x, y + 8); g.fill(); }
  private tegnFilm(g: G) {
    const f = this.film; if (!f) return; const s = this.laerred(), k = s.w / BW, b = Math.sin(f.poke * Math.PI) * 0.03;
    sprite(g, 'vhlaerred', s.w + 80, s.h + 80, (q) => { clay(q, box(-s.w / 2 - 20, -s.h / 2 - 20, s.w + 40, s.h + 40, 34), '#fffaf0', -s.h / 2 - 20, s.h / 2 + 20, 8); });
    g.save(); g.scale(1 + b, 1 - b); live(g, 'vhfilm', s.w + 2, s.h + 2, (q) => {
      q.save(); q.beginPath(); q.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 20); q.clip(); q.scale(k, k); const u = f.skift;
      if (u < 1 && f.nr) { q.save(); q.translate(-u * (BW + 12), 0); billede(q, f.ids[f.nr - 1].h, f.ids[f.nr - 1].i, 1, this.t, k); q.restore(); q.translate((1 - u) * (BW + 12), 0); q.beginPath(); q.rect(-BW / 2, -BH / 2, BW, BH); q.clip(); }
      billede(q, f.ids[f.nr].h, f.ids[f.nr].i, f.k, this.t, k); q.restore();
    }); g.restore();
    // Filmstrimlens huller tæller med, hvor langt vi er
    f.ids.forEach((_, i) => { const on = i <= f.nr; fill(g, circle((i - (f.ids.length - 1) / 2) * 26, s.h / 2 + 10, on ? 6.5 : 5), on ? '#ffb52e' : 'rgba(90,63,85,.25)'); });
  }
  drawBack(g: G) { sprite2(g, 'bgvennerhist', this.w, this.h, (q) => bio(q, this.w, this.h)); }
}

const klemme = (g: G, c: string) => sprite(g, 'vhklem' + c, 30, 50, (q) => { for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(s * 1, -18); p.quadraticCurveTo(s * 9, -18, s * 8, -4); p.lineTo(s * 6, 18); p.lineTo(s * 1, 18); p.closePath(); }), c, -18, 18, 2); fill(q, box(-7, -5, 14, 4, 2), 'rgba(90,63,85,.45)'); });

/** En lille biograf i skoven ved aftenstid: stammer at sidde på, lyskæder og et tæppe til billederne. */
function bio(g: G, w: number, h: number) {
  const gr = g.createLinearGradient(0, 0, 0, h * 0.7); gr.addColorStop(0, '#5a63c0'); gr.addColorStop(0.55, '#a58fdc'); gr.addColorStop(1, '#ffc9b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = seeded(12); for (let i = 0; i < 46; i++) fill(g, circle(r() * w, r() * h * 0.34, 1.2 + r() * 2), `rgba(255,250,225,${0.35 + r() * 0.5})`);
  clay(g, circle(w * 0.86, h * 0.13, 38), '#fff3c4', h * 0.13 - 38, h * 0.13 + 38, 4);
  const gran = (x: number, y: number, s: number, c: string) => fill(g, path((p) => { p.moveTo(x, y - 190 * s); for (const [a, b] of [[34, -120], [20, -120], [54, -62], [32, -62], [74, 0]]) p.lineTo(x + a * s, y + b * s); for (const [a, b] of [[74, 0], [32, -62], [54, -62], [20, -120], [34, -120]]) p.lineTo(x - a * s, y + b * s); p.closePath(); }), c);
  for (let i = 0; i < 13; i++) gran((i + 0.4) * w / 12, h * 0.56 + r() * 10, 0.85 + r() * 0.5, '#7d74c4'); for (let i = 0; i < 9; i++) gran((i + 0.1) * w / 8, h * 0.6 + r() * 12, 1 + r() * 0.6, '#5f62ac');
  const bak = (y: number, c: string, a: number) => { const q = g.createLinearGradient(0, y - 40, 0, h); q.addColorStop(0, c); q.addColorStop(1, '#3f8a7c'); g.fillStyle = q; g.fill(path((p) => { p.moveTo(0, y); p.bezierCurveTo(w * 0.3, y - a, w * 0.7, y - a, w, y + 6); p.lineTo(w, h); p.lineTo(0, h); p.closePath(); })); }; bak(h * 0.565, '#7cc79a', 34);
  // Stolperne, snoren hænger i
  for (const s of [0, 1]) { const x = s ? w - 22 : 22; clay(g, box(x - 15, 60, 30, h * 0.6, 10), '#b97a4a', 60, 60 + h * 0.6, 5); clay(g, circle(x, 58, 21), '#ffcb3a', 37, 79, 4); line(g, 'rgba(90,50,25,.25)', 3, (q) => { for (let y = 120; y < h * 0.6; y += 70) { q.moveTo(x - 6, y); q.quadraticCurveTo(x, y + 8, x + 7, y + 2); } }); }
  // Tæppet, som billederne ligger på
  const y0 = h * 0.6; g.save(); g.translate(0, 0); const t = path((p) => { p.moveTo(214, y0 + 8); p.lineTo(w - 26, y0); p.lineTo(w + 20, h + 30); p.lineTo(168, h + 30); p.closePath(); }); fill(g, path((p) => { p.moveTo(212, y0 + 20); p.lineTo(w - 24, y0 + 12); p.lineTo(w + 26, h + 40); p.lineTo(160, h + 40); p.closePath(); }), 'rgba(35,30,80,.22)'); clay(g, t, '#ffe6bd', y0, h + 30, 6); g.save(); g.clip(t); for (let x = 150; x < w + 60; x += 92) line(g, 'rgba(255,143,120,.34)', 20, (q) => { q.moveTo(x + 24, y0 - 10); q.lineTo(x - (w / 2 - x) * 0.05, h + 30); }); for (let y = y0 + 34; y < h + 20; y += 78) fill(g, box(140, y, w, 15, 0), 'rgba(255,143,120,.24)'); g.restore(); g.restore();
  for (const [x, c] of [[0.075, '#ff8fba'], [0.115, '#ffcb3a'], [0.985, '#ff8fba']] as const) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; fill(g, circle(w * x + Math.cos(a) * 8, h * 0.585 + Math.sin(a) * 8, 6.5), c); }
  // Lyskæden øverst
  line(g, 'rgba(60,45,90,.55)', 3, (q) => { q.moveTo(0, 14); q.quadraticCurveTo(w / 4, 74, w / 2, 10); q.quadraticCurveTo(w * 0.75, 74, w, 14); }); for (let i = 1; i < 18; i++) { const u = (i % 9 || 0.01) / 9, y = i < 9 ? lerp(lerp(14, 74, u), lerp(74, 10, u), u) : lerp(lerp(10, 74, u), lerp(74, 14, u), u), x = i * w / 18, c = [PAL.yellow, PAL.pink, '#8fe0d0', PAL.orange][i % 4], q = g.createRadialGradient(x, y + 10, 0, x, y + 10, 34); q.addColorStop(0, c + 'aa'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - 34, y - 24, 68, 68); fill(g, oval(x, y + 10, 7, 10), c); }
}

/** Kortet i vælgeren: to billeder hænger på snoren, og det tredje er på vej op. */
export function kortHistorie(g: G, t: number) {
  sprite(g, 'vkhist', 280, 280, (q) => { q.save(); q.scale(0.37, 0.37); q.translate(-590, -385); bio(q, 1180, 820); q.restore(); fill(q, box(-140, 60, 280, 90, 0), 'rgba(255,230,189,.0)'); });
  line(g, '#e8d3a6', 5, (q) => { q.moveTo(-140, -104); q.quadraticCurveTo(0, -82, 140, -104); });
  const u = (t * 0.28) % 1, op = ease.inOut(clamp(u / 0.35)) * (1 - ease.inOut(clamp((u - 0.86) / 0.14)));
  const K = (i: number, x: number, y: number, r: number, s: number, paa: boolean) => { g.save(); g.translate(x, y); g.rotate(r + Math.sin(t * 1.6 + i) * 0.03); g.scale(s, s); clay(g, box(-BW / 2 - 14, -BH / 2 - 14, BW + 28, BH + 28, 30), '#fffaf0', -134, 134, 6); g.save(); g.beginPath(); g.roundRect(-BW / 2, -BH / 2, BW, BH, 20); g.clip(); billede(g, 'snemand', i, u > 0.4 ? clamp((u - 0.4) * 2.4) : 0.5, t, 0.4); g.restore(); if (paa) { g.translate(0, -BH / 2 - 14); g.scale(2.2, 2.2); klemme(g, PAL.pink); } g.restore(); };
  K(0, -82, -38, 0, 0.23, true); K(2, 0, -30, 0, 0.23, true);
  if (op < 0.98) { g.save(); g.setLineDash([7, 7]); line(g, 'rgba(255,250,240,.8)', 3.5, (q) => q.roundRect(45, -64, 74, 56, 8)); g.restore(); }
  K(4, lerp(6, 82, op), lerp(76, -38, op), lerp(-0.14, 0, op), lerp(0.46, 0.23, op), op > 0.98);
  if (op > 0.98) { for (const [x, y, o] of [[-60, 60, 0], [0, 84, 2], [62, 58, 4]]) { g.save(); g.translate(x, y); const a = 0.7 + Math.sin(t * 6 + o) * 0.3; g.scale(a, a); g.beginPath(); starPath(g, 22, 0.52); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); } }
}

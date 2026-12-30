import { Game, type BotMove, type Pt } from '../scenes/game';
import { Node, type G, type Target } from '../engine/scene';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { fx } from '../engine/particles';
import { TAU, clamp, dist, ease, lerp, light, pick, rand } from '../engine/util';
import { PAL, box, circle, clay, dropSprites, fill, line, live, oval, path, shadow, sprite } from '../art/kit';
import { flower } from '../art/things';
import * as L from '../liv';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import { memory } from '../nav';
import { nyt, save, store } from '../store';
import { timeUp } from '../app';
import { sprite2 } from '../scenes/title';
import { Gaest } from '../koekken/gaest';
import { GAESTER, portraet, type GaestId } from '../koekken/gaester';
import { glid, mimik, type Udtryk } from '../koekken/ansigt';
import { SOVSE, TING, blandet, del, erRegnbue, form, hoejde, krumme, ret, sovsfarve, tegnDel, tegnRet, type MadId, type Ret, type SovsId } from '../koekken/mad';
import { GANE, OENSKER, erBraendt, smag, type Grad, type Oenske } from '../koekken/smag';
import * as R from '../koekken/redskaber';

/** Gæster, der ringer på, når hun har serveret nok gange i alt. Resten er gaver. */
const RINGER: [GaestId, number][] = [['trold', 3], ['mus', 9], ['snemand', 16]];
const GAVEGAEST: GaestId[] = ['drage', 'robot', 'pirat'];
/** Båndets rækkefølge: godt blandet, så der altid er noget pænt og noget klamt at se. */
const BAAND: MadId[] = ['gulerod', 'jordbaer', 'poelse', 'ostetaa', 'aeble', 'bolle', 'fisk', 'orm', 'kage', 'loeg', 'aeg', 'sok', 'banan', 'boef', 'graes', 'majs', 'slimklat', 'citron', 'is', 'tomat', 'fiskehoved', 'ost', 'broccoli', 'sodavand', 'mudderkage', 'vandmelon', 'boenner', 'kartoffel', 'svamp', 'agurk'];
type Sted = 'baand' | 'bord' | 'braet' | 'pande' | 'gryde' | 'blender' | 'tallerken' | 'luft';
interface Maal extends Target { navn: 'gaest' | 'agnes' | 'kat' | 'braet' | 'pande' | 'gryde' | 'blender' | 'tallerken' | 'vask' | 'bord' | 'mad'; gaest?: Gaest; mad?: Mad }
/** En ting at spise: på båndet, på bordet, på panden … ret husker alt, hvad der er sket med den. */
export class Mad extends Node { ret: Ret = ret(); sted: Sted = 'bord'; nr = -1; /** Er på farten og følger ikke båndet. */ fri = false; plads = 0; kast = 0; bordet: Maal = { navn: 'bord', x: 0, y: 0, r: -99 }; }
class Flaske extends Node { id: SovsId = 'ketchup'; vip = 0; haeld = 0; auto = 0; over = 0; maal: Mad | null = null; }
interface Finger { x0: number; y0: number; x: number; y: number; t: number; len: number; braet: boolean; hak: number; /** Saven: hvor strøget begyndte, og hvor langt det nåede. */ ax: number; ay: number; max: number; skar: boolean; gaest: Gaest | null; brugt: boolean }
interface Eget { inde: GaestId[]; ring: number; ialt: number }

/** Køkkenet: skær, steg, kog, hæld sovs på og giv det til dem, du vil. Hygge uden rigtigt og forkert. */
export class Koekken extends Game {
  id = 'koekken' as const;
  rounds = 0;
  plan!: R.Plan; gaester: Gaest[] = []; private eget!: Eget;
  private p!: Record<'braet' | 'tallerken' | 'pande' | 'gryde' | 'blender' | 'vask' | 'kat', Pt>; private maal!: Record<'agnes' | 'kat' | 'braet' | 'pande' | 'gryde' | 'blender' | 'tallerken' | 'vask', Maal>;
  private off = 0; private fart = 0; private rul = 0; private rk: MadId[] = []; private rulFinger = -1; private rulX = 0; private rulMad: Mad | null = null;
  private flasker: Flaske[] = []; private kniv!: Node; private fingre = new Map<number, Finger>(); private slipper = false;
  private suppe!: Mad; private smoothie!: Mad; private blend = 0; private laag = 0; private trykB = 0; private trykBT = -9;
  private varme = [0, 0]; private skrue = [1, 1]; private sydT = 0; private bobT = 0;
  private kat = { m: mimik('ro'), t: 0, blik: { x: 0, y: 0 }, op: 0.62, tyg: 0, mave: 0, pote: 0, blink: 0, u: 'ro' as Udtryk, til: 0, vil: 0.62, spist: 0 };
  private oenske: { o: Oenske; g: Gaest; til: number; node: Node } | null = null; private naesteOenske = 26;
  antal = 0; private graense = 8; private fester = false; private sent = 0; private ringer: GaestId | null = null; private rammer = new Map<GaestId, Node>(); private lys = new Map<GaestId, number>(); private vand = 0; private koel = { v: 0, hvem: '' }; private kor = 0;

  enter() {
    this.name = this.id; this.tapTwice = true; const w = this.w, h = this.h, cy = Math.round(h * 0.508), by = h - 118;
    this.plan = { w, h, cy, by, bx0: 142, bx1: w - 118 };
    const v = store.eget.koekken as Eget | undefined; this.eget = { inde: ['monster', 'prinsesse', 'enhjoerning'], ring: 0, ialt: 0, ...v }; store.eget.koekken = this.eget;
    // Agnes står i kokkehue bag disken ude til venstre: hun ser på, men fylder ikke i legen
    const K = 0.64; this.agnesNode = this.add((g) => { g.beginPath(); g.rect(-260, -600, 520, 600 - 44 / K); g.clip(); g.translate(0, -170); live(g, 'agnes', 360, 460, (q) => { q.translate(0, 170); this.agnes.draw(q); const a = this.agnes as unknown as { hop: number; tilt: number }; q.translate(0, -148 - a.hop); q.rotate(a.tilt); q.translate(0, -112); R.kokkehue(q); }, K); }, { x: 92, y: cy + 44, z: 8, scale: K, hitW: 200, hitH: 300, hitY: -190, tag: 'host' });
    this.agnesNode.onDown = () => { this.agnes.react(pick(['wave', 'cheer'] as const), 1.4); sfx.giggle(); if (!speaking) void say(pick(['koekken.agnes1', 'koekken.agnes2'] as const)); for (const g of this.gaester) if (!g.optaget) g.vink(); };
    this.button('home', PAL.pink, 66, 62, () => this.exit());
    store.plays[this.id] = (store.plays[this.id] ?? 0) + 1; save();
    this.setup(); this.kulisse(); void this.run();
  }
  exit() { this.eget.inde = this.gaester.map((g) => g.id); save(); super.exit(); }
  drawBack(g: G) { sprite2(g, 'bgkoekken', this.w, this.h, (q) => R.rum(q, this.plan)); }

  // ---- Opstilling ----
  setup() {
    const { w, h, cy, by } = this.plan, fy = by - 88, k = Math.min(1, w / 1150);
    this.p = { braet: { x: w * 0.128, y: fy + 6 }, tallerken: { x: w * 0.362, y: fy + 24 }, pande: { x: w * 0.601, y: fy + 6 }, gryde: { x: w * 0.79, y: fy - 14 }, blender: { x: 178 + ((w - 182) * 2) / 3, y: cy + 92 }, vask: { x: w * 0.85, y: cy + 42 }, kat: { x: 72, y: h - 58 } };
    const p = this.p, M = (navn: Maal['navn'], q: Pt, r: number, open?: () => boolean): Maal => ({ navn, x: q.x, y: q.y, r, open });
    this.maal = { agnes: M('agnes', { x: 92, y: cy - 58 }, 74, () => !this.agnesTygger), kat: M('kat', { x: p.kat.x, y: p.kat.y - 6 }, 78, () => !this.kat.tyg), braet: M('braet', { x: p.braet.x - 10, y: p.braet.y - 14 }, 108), pande: M('pande', { x: p.pande.x, y: p.pande.y - 18 }, 92, () => this.paa('pande').length < 3), gryde: M('gryde', { x: p.gryde.x, y: p.gryde.y - 34 }, 88, () => this.suppe.ret.dele.length < 4), blender: M('blender', { x: p.blender.x, y: p.blender.y - 80 }, 66, () => this.smoothie.ret.dele.length < 4 && !this.blend), tallerken: M('tallerken', { x: p.tallerken.x, y: p.tallerken.y - 14 }, 112), vask: M('vask', { x: p.vask.x, y: p.vask.y + 18 }, 58) };
    // Båndet
    this.rk = [...BAAND, ...(har('koekken.regnbue') ? ['regnbuegulerod' as const] : []), ...(har('koekken.tyggegummi') ? ['tyggegummi' as const] : [])]; for (const [id, at] of [['regnbuegulerod', 3], ['tyggegummi', 8]] as const) if (this.rk.includes(id)) { this.rk.splice(this.rk.indexOf(id), 1); this.rk.splice(at, 0, id); }
    this.add((g) => R.baand(g, this.plan, this.off), { z: 18 }); this.rk.forEach((_, i) => this.paaBaand(i));
    this.add((g) => R.kattehule(g), { x: p.kat.x, y: p.kat.y - 10, z: 27 });
    // Redskaberne
    this.add((g) => R.braet(g), { x: p.braet.x, y: p.braet.y, z: 21 });
    this.kniv = this.add((g) => R.kniv(g), { x: p.braet.x + 92, y: p.braet.y - 24, z: 46, rot: 0.12, hitW: 84, hitH: 170, bag: true, tag: 'kniv' }); this.kniv.onDown = () => this.hak(this.p.braet.x);
    this.add((g) => R.tallerken(g), { x: p.tallerken.x, y: p.tallerken.y, z: 21, scale: k });
    this.add((g) => { R.komfur(g); for (const [i, q] of [p.pande, p.gryde].entries()) { g.save(); g.translate(q.x - (p.pande.x + p.gryde.x) / 2 - 2, 2 + (i ? 4 : 0)); R.plade(g, 90, this.varme[i], this.t); g.restore(); } }, { x: (p.pande.x + p.gryde.x) / 2 + 2, y: fy + 4, z: 20 });
    const pan = this.add((g) => R.pande(g), { x: p.pande.x, y: p.pande.y, z: 23, scale: 0.94, hitW: 270, hitH: 120, tag: 'pande' }); pan.onDown = () => this.kastAlle();
    this.add((g) => this.tegnGryde(g), { x: p.gryde.x, y: p.gryde.y, z: 24, scale: 0.87, hitW: 210, hitH: 160, hitY: 6, tag: 'gryde' }).onDown = () => this.roer();
    this.add((g) => { R.blender(g, { klar: this.klar, on: this.blend, fyld: clamp(this.smoothie.ret.dele.length / 4), c: blandet(this.smoothie.ret.dele), t: this.t, laag: this.laag, dele: this.hjemme(this.smoothie) ? this.smoothie.ret.dele : [] }); if (this.hjemme(this.smoothie) && !this.blend && !this.klar) this.smoothie.ret.dele.forEach((d, i) => { g.save(); g.translate([-12, 13, -8, 10][i], -58 - i * 21); g.scale(0.44, 0.44); tegnDel(g, d); g.restore(); }); }, { x: p.blender.x, y: p.blender.y, z: 22, scale: 0.96, hitW: 110, hitH: 190, hitY: -58, tag: 'blender' }).onDown = () => this.blendNu();
    this.suppe = this.beholder('gryde', 'skaal'); this.smoothie = this.beholder('blender', 'glas');
    // Sovs og drys
    const S = SOVSE.filter((s) => s !== 'stjernedrys' || har('koekken.stjernedrys')), st = Math.min(84, (w * 0.6 - 60) / S.length); S.forEach((id, i) => this.flaske(id, 48 + i * st, cy + 56, Math.max(74, st - 2)));
    // Gæsterne og deres portrætter
    const gk = Math.min(1.02, (w / 1150) * 0.96), x0 = 178, sp = (w - x0 - 4) / 3; this.eget.inde = [...new Set([...this.eget.inde.filter((g) => this.kender(g)), 'monster', 'prinsesse', 'enhjoerning'] as GaestId[])].slice(0, 3);
    this.eget.inde.forEach((id, i) => { const g = new Gaest(this, id, i, x0 + sp * (i + 0.5), cy, gk); this.gaester[i] = g; });
    GAESTER.forEach((id, i) => this.ramme(id, 160 + ((w - 232) / GAESTER.length) * (i + 0.5), 50, Math.min(1, (w - 232) / GAESTER.length / 98)));
    this.hint = () => this.vejviser(); this.hints = this.eget.ialt > 25 ? 4 : 1; // en øvet kok skal ikke have hjælp
  }
  private kender(g: GaestId) { const r = RINGER.findIndex(([q]) => q === g); return r >= 0 ? r < this.eget.ring : GAVEGAEST.includes(g) ? store.ting.includes('koekken.' + g) : true; }
  private paa(s: Sted) { return this.nodes.filter((n): n is Mad => n instanceof Mad && n.sted === s && !n.dead); }
  private get maden() { return this.nodes.filter((n): n is Mad => n instanceof Mad && !n.dead); }
  private holdt(n: Node) { for (const d of this.drags.values()) if (d.node === n) return d; return null; }

  private nyMad(r: Ret, sted: Sted, o: Partial<Node>): Mad {
    const n = new Mad((g) => this.tegnMad(g, n), { hitW: 118, hitH: 112, z: 30, tag: 'mad', ...o }); n.ret = r; n.sted = sted; this.nodes.push(n);
    n.drag = { home: { x: n.x, y: n.y, scale: n.scale }, targets: () => this.maalFor(n), accepts: (t) => !t.open || t.open(), onPick: () => { n.fri = true; if (n.sted === 'pande') sfx.plop(); }, onAccept: (t) => this.laeg(n, t as Maal) }; return n;
  }
  private paaBaand(i: number, pop = false) {
    const n = this.nyMad(ret(del(this.rk[i])), 'baand', { x: -200, y: this.plan.by + 52, z: 19, scale: pop ? 0 : 0.84, tag: 'baand:' + this.rk[i] }); n.nr = i; n.drag!.home.scale = 0.84; n.hitH = 118; n.enabled = false; if (pop) { n.fri = true; n.x = this.baandX(i); void this.tween(n, { scale: 0.84 }, 0.35, ease.back).then(() => { n.fri = !!this.holdt(n); }); } return n;
  }
  private get sp() { return 106; }
  private baandX(i: number) { const { bx0 } = this.plan, l = this.rk.length * this.sp; return bx0 - 60 + ((((i * this.sp - this.off) % l) + l) % l); }
  /** Suppen i gryden og smoothien i blenderen er usynlige, til hun tager dem op. */
  private beholder(sted: 'gryde' | 'blender', i: 'skaal' | 'glas'): Mad { const q = this.maal[sted], n = this.nyMad({ dele: [], sovs: {}, i }, sted, { x: q.x, y: q.y, z: 25, tag: sted === 'gryde' ? 'suppe' : 'smoothie', hitW: sted === 'gryde' ? 180 : 100, hitH: sted === 'gryde' ? 130 : 100 }); n.enabled = false; return n; }
  private hjemme(n: Mad) { const h = n.drag!.home; return dist(n.x, n.y, h.x, h.y) < 34 && !this.holdt(n)?.far; }

  /** Alt, maden kan lægges på eller gives til. Skål og glas kan ikke skæres eller steges. */
  private maalFor(n: Mad): Maal[] {
    const m = this.maal, l: Maal[] = this.gaester.filter((g) => !g.vaek).map((g) => { const q = g.mund; return Object.assign(this.mundmaal[g.plads] ??= { navn: 'gaest', x: 0, y: 0, r: 0 }, { x: q.x, y: q.y - 12, r: 128, gaest: g, node: undefined, open: () => !g.optaget && !g.vaek }); });
    l.push(m.agnes, m.kat); if (!n.ret.i) l.push(m.braet, m.pande, m.gryde, m.blender, m.vask); if (!n.ret.i || !this.paa('tallerken').some((q) => q !== n)) l.push(m.tallerken); l.push(n.bordet); return l;
  }
  private mundmaal: Maal[] = [];
  closest(n: Node, x: number, y: number, extra = 0): Target | undefined {
    const t = super.closest(n, x, y, extra); if (t || !(n instanceof Mad)) return t;
    if (this.slipper) { const u = super.closest(n, n.x, n.y); if (u) return u; } else if (!extra || y < this.plan.cy || y > this.plan.by) return undefined;
    return Object.assign(n.bordet, { x: this.slipper ? n.x : x, y: this.slipper ? n.y : y });
  }
  sendHome(n: Node, dur = 0.45) { const p = super.sendHome(n, dur); if (n instanceof Mad) void p.then(() => { if (!this.holdt(n)) n.fri = false; }); return p; }

  // ---- Tegning af mad ----
  private tegnMad(g: G, n: Mad) {
    if ((n.sted === 'gryde' || n.sted === 'blender') && this.hjemme(n)) return;
    const s = n.sted; if (s === 'bord' || s === 'braet' || s === 'tallerken' || s === 'baand') shadow(g, 0, 42, 48, this.holdt(n) ? 0 : 0.2); if (s === 'pande' && !this.holdt(n)) { const d = n.ret.dele[0]; if (d && d.steg < 2.6) { g.translate(Math.sin(this.t * 31 + n.plads) * 0.8, 0); } }
    if (n.sted === 'tallerken' && n.ret.dele.length > 3) g.rotate(Math.sin(this.t * 2.3) * 0.006 * n.ret.dele.length);
    tegnRet(g, n.ret, this.t);
  }
  private tegnGryde(g: G) {
    const r = this.suppe.ret, inde = this.hjemme(this.suppe) ? r.dele : [], kog = inde.length ? this.varme[1] : 0; R.grydeBag(g); R.suppe(g, inde, blandet(inde), kog, this.t);
    g.save(); g.clip(path((p) => { p.rect(-90, -90, 180, 92); p.ellipse(0, 2, 82, 26, 0, 0, Math.PI); })); inde.forEach((d, i) => { g.save(); g.translate([-40, 34, -4, 6][i] + Math.sin(this.t * 1.7 + i) * 4, [2, 0, -8, 12][i] + Math.sin(this.t * 3 + i * 2) * 3); g.rotate(Math.sin(this.t * 1.3 + i) * 0.25); g.scale(0.5, 0.5); tegnDel(g, d); g.restore(); }); g.restore();
    if (inde.length) { g.save(); g.globalAlpha *= 0.42; fill(g, oval(0, 15, 78, 13), erRegnbue(inde) ? '#ff9a3d' : light(blandet(inde), 0.1)); g.restore(); } g.translate(0, 40); R.grydeFor(g);
  }

  // ---- Lægge maden et sted ----
  private laeg(n: Mad, t: Maal) {
    const fra = n.sted, beh = n === this.suppe || n === this.smoothie; n.enabled = true;
    if (t.navn === fra && (fra !== 'pande' || beh)) { if (beh) { void this.sendHome(n, 0.25); return; } if (fra === 'braet' || fra === 'tallerken') { void this.sendHome(n, 0.25); return; } }
    if (fra === 'baand' && n.nr >= 0) { const i = n.nr; n.nr = -1; n.tag = 'mad'; void this.wait(0.55).then(() => { if (this.rk[i]) this.paaBaand(i, true); }); }
    if (beh) { const ny = this.beholder(fra as 'gryde' | 'blender', n.ret.i as 'skaal' | 'glas'); if (fra === 'gryde') this.suppe = ny; else { this.smoothie = ny; this.klar = false; } n.hitW = 118; n.hitH = 112; n.tag = 'mad'; }
    n.fri = false; n.sted = 'luft'; const hjem = (x: number, y: number, scale: number, z: number, sted: Sted, dur = 0.22) => { n.sted = sted; n.drag!.home = { x, y, scale }; n.z = z; return this.tween(n, { x, y, scale, rot: 0 }, dur, ease.out); };
    switch (t.navn) {
      case 'gaest': return this.giv(n, t.gaest!);
      case 'agnes': n.enabled = false; this.agnesTygger = true; void this.tween(n, { x: t.x, y: t.y + 6, scale: 0.3 }, 0.17, ease.in).then(() => { n.dead = true; void this.agnesSmager(n.ret); }); return;
      case 'kat': n.enabled = false; void this.tween(n, { x: t.x, y: t.y + 8, scale: 0.4 }, 0.16).then(() => { n.dead = true; this.katSpiser(n.ret); }); return;
      case 'braet': for (const q of this.paa('braet')) if (q !== n) this.tilBord(q, this.p.braet.x + 20, this.plan.cy + 118); void hjem(t.x - 16, t.y - 4, 0.95, 31, 'braet'); sfx.snap(); return;
      case 'pande': { const op = this.paa('pande').filter((q) => q !== n).map((q) => q.plads), i = [0, 1, 2].find((q) => !op.includes(q)) ?? 0; n.plads = i; void hjem(t.x + [-4, -42, 40][i], t.y + [0, 6, 8][i], op.length || i ? 0.66 : 0.8, 25 + i * 0.1, 'pande'); sfx.sizzle(); fx.puff(t.x, t.y - 10, '#ffffff', 5); this.varme[0] = Math.max(this.varme[0], 0.5); return; }
      case 'gryde': n.enabled = false; void this.tween(n, { x: t.x, y: t.y - 4, scale: 0.55 }, 0.16).then(() => { n.dead = true; const r = this.suppe.ret; r.dele.push(...n.ret.dele.slice(0, 4 - r.dele.length)); for (const s of SOVSE) if (n.ret.sovs[s]) r.sovs[s] = Math.min(1, (r.sovs[s] ?? 0) + n.ret.sovs[s]!); this.suppe.enabled = true; sfx.splash(); this.plask(t.x, t.y, blandet(r.dele)); this.varme[1] = Math.max(this.varme[1], 0.4); if (r.dele.length > 1 && erRegnbue(r.dele)) { sfx.magic(); fx.sparkle(t.x, t.y - 20, '#ffd75e', 18, 360); fund(this, 'koekken.regnbuesuppe', t.x, t.y - 30); } }); return;
      case 'blender': n.enabled = false; void this.tween(n, { x: t.x, y: t.y - 40, scale: 0.4 }, 0.16).then(() => this.tween(n, { y: t.y + 10 }, 0.14, ease.in)).then(() => { n.dead = true; const r = this.smoothie.ret; if (this.klar) this.klar = false; r.dele.push(...n.ret.dele.slice(0, 4 - r.dele.length)); for (const s of SOVSE) if (n.ret.sovs[s]) r.sovs[s] = 1; this.smoothie.enabled = true; sfx.plop(); this.laag = 0.5; void this.tween(this as unknown as { laag: number }, { laag: 0 }, 0.35, ease.bounce); }); return;
      case 'tallerken': { const paa = this.paa('tallerken').find((q) => q !== n); if (!paa) { void hjem(t.x, t.y - 8, 1, 32, 'tallerken'); this.stabelMaal(n); sfx.ding(); return; } n.enabled = false; void this.tween(n, { x: t.x, y: t.y - 14 - hoejde(paa.ret), scale: 1, rot: 0 }, 0.14).then(() => { n.dead = true; if (n.ret.i || paa.ret.i) { if (paa.ret.i && !n.ret.i) paa.ret.dele.push(...n.ret.dele); } else paa.ret.dele.push(...n.ret.dele); for (const s of SOVSE) if (n.ret.sovs[s]) paa.ret.sovs[s] = Math.min(1, (paa.ret.sovs[s] ?? 0) + n.ret.sovs[s]!); paa.poke(9); this.stabelMaal(paa); sfx.snap(); bell(392 * 2 ** (Math.min(12, paa.ret.dele.length * 2) / 12), 0.2); fx.puff(t.x, t.y, '#fff6e2', 4); if (paa.ret.dele.length >= 7 && !paa.ret.i) { fx.sparkle(t.x, t.y - 120, '#ffd75e', 20, 380); this.naboer(null, 'overrasket', 'stirre'); fund(this, 'koekken.taarn', t.x, t.y - 90); } }); return; }
      case 'vask': n.enabled = false; void this.tween(n, { x: t.x - 6, y: t.y, scale: 0.7 }, 0.18).then(async () => { this.vand = 1.4; hiss(1900, { to: 2600, dur: 1.2, vol: 0.2 }); for (let i = 0; i < 10; i++) void this.wait(i * 0.1).then(() => fx.emit({ x: t.x + rand(30, -30), y: t.y, vx: rand(120, -120), vy: rand(-60, -170), g: 500, life: 0.6, size: 13, kind: i % 2 ? 'drop' : 'dot', color: i % 2 ? '#8fd6fb' : '#ffffff' })); await this.wait(1.1); n.ret.sovs = {}; for (const d of n.ret.dele) if (d.steg > 2.5) d.steg = 2; fx.sparkle(t.x, t.y - 20, '#ffffff', 10, 220); sfx.ice(); n.enabled = true; this.tilBord(n, t.x - 70, this.plan.cy + 104); }); return;
      default: this.tilBord(n, n.x, n.y);
    }
  }
  /** Løst på bordet. Slippes noget i luften, falder det ned og hopper. */
  private tilBord(n: Mad, x: number, y: number) {
    // Ikke stå og svæve over komfuret, ikke foran køleskabet, og helst ikke oven i noget andet
    const { w, h, cy, by } = this.plan, v = this.p.pande.x - 126, hs = this.p.gryde.x + 124, komfur = (q: number) => y > cy + 100 && q > v && q < hs; if (komfur(x)) x = x < this.p.gryde.x ? v : hs;
    const Y = clamp(y, cy + 52, x > hs - 20 ? h - 246 : by - 52), fuldt = (q: number) => q < 54 || q > w - 54 || komfur(q) || this.paa('bord').some((o) => o !== n && Math.abs(o.drag!.home.x - q) < 54 && Math.abs(o.drag!.home.y - Y) < 40);
    x = clamp(x, 54, w - 54); x += [0, -60, 60, -120, 120, -180].find((d) => !fuldt(x + d)) ?? 0; n.sted = 'bord'; n.enabled = true; n.z = 30 + Y * 0.004; n.drag!.home = { x, y: Y, scale: 0.92 }; const hoejt = Y - y > 40;
    void this.tween(n, { x, rot: 0, scale: 0.92 }, 0.25); void this.tween(n, { y: Y }, hoejt ? 0.5 : 0.18, hoejt ? ease.bounce : ease.out).then(() => { if (n.sted === 'bord') n.poke(5); }); void this.wait(hoejt ? 0.17 : 0.1).then(() => tone(170, { to: 95, dur: 0.1, vol: 0.32 }));
    const l = this.paa('bord'); if (l.length > 9) { const g = l[0]; g.sted = 'luft'; g.enabled = false; void this.bue(g, this.maal.kat.x, this.maal.kat.y, 0.7, 180).then(() => { g.dead = true; this.katSpiser(g.ret); }); }
  }
  private stabelMaal(n: Mad) { const h = hoejde(n.ret); n.hitH = 112 + h; n.hitY = -h / 2; }
  /** Flyver i en bue. */
  private bue(n: Node, x: number, y: number, dur: number, op: number, drej = 6) { const st = { u: 0 }, x0 = n.x, y0 = n.y, r0 = n.rot, u0 = n.update; n.update = (dt) => { u0?.(dt); n.x = lerp(x0, x, st.u); n.y = lerp(y0, y, st.u) - Math.sin(st.u * Math.PI) * op; n.rot = r0 + st.u * drej; }; return this.tween(st, { u: 1 }, dur, ease.lin).then(() => { n.update = u0; }); }
  private plask(x: number, y: number, c: string, n = 9) { for (let i = 0; i < n; i++) fx.emit({ x: x + rand(30, -30), y, vx: rand(150, -150), vy: rand(-120, -300), g: 900, life: 0.6, size: rand(18, 9), kind: 'drop', color: c }); }

  // ---- Skære ----
  private hakT = -9;
  /** Et hak med kniven: hver gang bliver stykkerne mindre. */
  private hak(x: number) {
    if (this.t - this.hakT < 0.11) return; this.hakT = this.t; const n = this.paa('braet').find((q) => !this.holdt(q)?.far && !this.fjern(q)), k = this.kniv, b = this.p.braet, mx = n ? clamp(x, n.x - 40, n.x + 44) : clamp(x, b.x - 90, b.x + 70);
    void this.tween(k, { x: mx + 6, y: b.y - 74, rot: 0.04 }, 0.05, ease.out).then(() => this.tween(k, { y: b.y - 26 }, 0.06, ease.in)).then(() => { if (this.t - this.hakT < 0.3) return this.wait(0.35).then(() => { if (this.t - this.hakT > 0.33) void this.tween(k, { x: b.x + 92, y: b.y - 24, rot: 0.12 }, 0.3, ease.back); }); });
    if (!n) { sfx.chop(); return; } if (n.ret.dele.every((d) => TING[d.id].haard)) { // klonk
      bell(1500, 0.3); tone(900, { dur: 0.05, vol: 0.3 }); n.poke(-8); void this.wait(0.12).then(() => { sfx.pop(); for (let i = 0; i < 26; i++) void this.wait(i * 0.03).then(() => fx.emit({ x: n.x, y: n.y - 50, vx: rand(130, -130), vy: rand(-260, -520), g: 800, life: 1, size: rand(16, 7), color: i % 2 ? '#ffd9b0' : '#ffffff' })); hiss(2600, { to: 4200, dur: 0.8, vol: 0.25 }); this.naboer(null, 'overrasket', 'stirre'); }); return; }
    const foer = Math.max(...n.ret.dele.map((d) => d.snit)); void this.wait(0.09).then(() => {
      sfx.chop(); n.ret.dele.forEach((d) => { if (!TING[d.id].haard && d.snit < 4) d.snit++; }); n.poke(foer < 4 ? 10 : 5); const c = n.ret.dele.map(krumme); hiss(1200, { to: 500, dur: 0.08, vol: 0.2, q: 2 });
      for (let i = 0; i < 9; i++) fx.emit({ x: mx + rand(16, -16), y: n.y, vx: rand(240, -240), vy: rand(-90, -300), g: 1000, life: 0.55, size: rand(14, 6), color: pick(c), kind: i % 3 ? 'dot' : 'drop' });
      if (foer === 3) { bell(1046, 0.18); fx.sparkle(n.x, n.y, '#fff3c4', 7, 180); } if (n.ret.dele.some((d) => d.id === 'loeg' && d.steg < 0.6) && foer === 1) { const g = pick(this.gaester); if (!g.optaget) { g.graedTil = this.t + 2.2; g.vis('graad', 2, 'graed'); } }
    });
  }
  private fjern(n: Mad) { return dist(n.x, n.y, n.drag!.home.x, n.drag!.home.y) > 60; }

  // ---- Stege ----
  private kastT = -9; private kastN = 0;
  /** Maden vender sig i luften. Fem kast i træk, og den sidder i loftet. */
  private kast(l: Mad[]) {
    l = l.filter((n) => !this.holdt(n) && !n.kast); if (!l.length) return; this.kastN = this.t - this.kastT < 2.2 ? this.kastN + 1 : 1; this.kastT = this.t; if (this.kastN >= 5) { this.kastN = 0; this.loftet(l[0]); l = l.slice(1); }
    hiss(600, { to: 1500, dur: 0.18, vol: 0.25 }); for (const n of l) { n.kast = 1; const h = n.drag!.home, op = 90 + this.kastN * 26; void this.tween(n, { y: h.y - op, rot: Math.PI }, 0.26, ease.out).then(() => this.tween(n, { y: h.y, rot: TAU }, 0.24, ease.in)).then(() => { n.rot = 0; n.kast = 0; n.poke(9); sfx.sizzle(); fx.puff(n.x, n.y, '#ffffff', 3); }); }
  }
  private kastAlle() { const l = this.paa('pande'); if (l.length) return this.kast(l); tone(420, { to: 380, dur: 0.4, vol: 0.2 }); tone(1260, { dur: 0.25, vol: 0.08 }); this.varme[0] = 0.6; }
  private loftet(n: Mad) {
    n.kast = 1; n.enabled = false; n.sted = 'luft'; n.z = 60; sfx.slide(); const g = pick(this.gaester.filter((q) => !q.optaget && !q.vaek)) ?? this.gaester[1];
    void this.tween(n, { y: 34, rot: TAU * 1.5 }, 0.5, ease.out).then(() => { hiss(400, { to: 200, dur: 0.12, vol: 0.5 }); sfx.plop(); n.poke(-14); fx.puff(n.x, 40, '#fff6e2', 7); this.naboer(null, 'overrasket', 'stirre'); fund(this, 'koekken.loft', n.x, 90); return this.wait(1.7); }).then(() => { sfx.slide(false); return this.bue(n, g.node.x, g.node.y - 300 * g.k, 0.55, 40, 0); }).then(() => { n.rot = 0.15; sfx.plop(); g.vis('overrasket', 1.3, 'stirre'); return this.wait(1.2); }).then(() => { sfx.giggle(); if (!g.optaget) g.vis('griner', 1, 'hoved'); n.kast = 0; this.tilBord(n, g.node.x + 40, n.y); });
  }
  private steg(dt: number) {
    const l = this.paa('pande'), i = l.some((n) => !this.holdt(n)); this.varme[0] = lerp(this.varme[0], i ? this.skrue[0] * 0.5 + 0.3 : 0, 1 - Math.exp(-3 * dt)); if (!i) return;
    for (const n of l) if (!this.holdt(n) && !n.kast) for (const d of n.ret.dele) {
      const a = d.steg, f = form(d); if (a < 3) d.steg = Math.min(3, a + dt * (a > 1.7 ? 0.09 : 0.18) * (this.skrue[0] === 2 ? 1.8 : 1)); const b = d.steg, naar = (v: number) => a < v && b >= v;
      if (naar(1)) { sfx.ding(); fx.sparkle(n.x, n.y - 20, '#ffd75e', 8, 200); } if (naar(2)) fx.puff(n.x, n.y - 10, '#e8e0da', 4); if (naar(2.46)) { hiss(900, { to: 200, dur: 0.5, vol: 0.35 }); fx.puff(n.x, n.y - 10, '#5a5460', 9); if (!speaking) this.agnes.react('think', 1.2); }
      const ny = form(d); if (ny !== f) { n.poke(12); if (ny === 'popcorn') for (let j = 0; j < 16; j++) void this.wait(j * 0.08).then(() => { sfx.pop(); fx.emit({ x: n.x + rand(30, -30), y: n.y, vx: rand(260, -260), vy: rand(-260, -560), g: 900, life: 1, size: 20, color: j % 2 ? '#fffbe8' : '#ffe9a8', drag: 0.8 }); }); else if (ny === 'spejlaeg') { sfx.chop(); sfx.plop(); this.plask(n.x, n.y, '#fffdf5', 5); } else sfx.plop(); }
      if (Math.random() < dt * (b > 2.45 ? 7 : 3.2)) fx.emit({ x: n.x + rand(34, -34), y: n.y - 14, vx: rand(14, -14), vy: rand(-50, -90), life: rand(1.3, 0.7), size: rand(26, 12), kind: 'smoke', color: b > 2.45 ? '#6a6470' : '#ffffff', drag: 0.7 });
      if (b < 2.6 && Math.random() < dt * 5) fx.emit({ x: n.x + rand(44, -44), y: n.y + 12, vx: rand(70, -70), vy: rand(-60, -150), g: 700, life: 0.35, size: 6, color: '#fff3c0' });
    }
    if ((this.sydT -= dt) < 0) { this.sydT = 0.62; hiss(4300, { to: 5600, dur: 0.75, vol: 0.07 * this.skrue[0] + 0.02, q: 0.6 }); for (let j = 0; j < 3; j++) hiss(rand(6200, 3000), { dur: 0.03, vol: 0.09, at: rand(0.6) }); }
  }
  private kog(dt: number) {
    const r = this.suppe.ret, i = r.dele.length > 0 && this.hjemme(this.suppe); this.varme[1] = lerp(this.varme[1], i ? this.skrue[1] * 0.4 + 0.4 : 0, 1 - Math.exp(-1.6 * dt)); if (!i) return;
    for (const d of r.dele) { const a = d.kog; d.kog = Math.min(1, a + dt * 0.2 * this.skrue[1]); if (a < 0.4 && d.kog >= 0.4) { sfx.ding(); fx.sparkle(this.p.gryde.x, this.p.gryde.y - 50, '#ffd75e', 8, 200); } }
    if (Math.random() < dt * 4) fx.emit({ x: this.p.gryde.x + rand(56, -56), y: this.p.gryde.y - 24, vx: rand(12, -12), vy: rand(-46, -80), life: rand(1.6, 0.9), size: rand(30, 14), kind: 'smoke', color: '#ffffff', drag: 0.7 }); if ((this.bobT -= dt) < 0) { this.bobT = rand(0.6, 0.25); tone(rand(240, 130), { to: rand(420, 300), dur: 0.08, vol: 0.09 }); }
  }
  private roer() { const p = this.p.gryde; this.plask(p.x, p.y - 34, this.suppe.ret.dele.length ? blandet(this.suppe.ret.dele) : '#9fdcf6', 6); for (let i = 0; i < 3; i++) tone(rand(300, 200), { to: 480, dur: 0.09, vol: 0.2, at: i * 0.1 }); this.varme[1] = Math.max(this.varme[1], 0.5); for (const n of this.nodes) if (n.tag === 'gryde') n.poke(7); if (!this.suppe.ret.dele.length && Math.random() < 0.3) L.titut(this, p.x, p.y - 24, 'froe', { s: 0.42, z: 24.5, op: 70, sek: 1.2 }); }

  // ---- Blende ----
  private klar = false;
  private blendNu() {
    const p = this.p.blender, r = this.smoothie.ret; this.trykB = this.t - this.trykBT < 1.6 ? this.trykB + 1 : 1; this.trykBT = this.t;
    if (this.trykB >= 5) { this.trykB = 0; this.blend = 0; sfx.pop(); hiss(500, { to: 1800, dur: 0.4, vol: 0.5 }); const c = r.dele.length ? blandet(r.dele) : '#9fdcf6'; void this.tween(this as unknown as { laag: number }, { laag: 1.4 }, 0.4, ease.out).then(() => this.wait(0.7)).then(() => this.tween(this as unknown as { laag: number }, { laag: 0 }, 0.5, ease.bounce)); for (let i = 0; i < 34; i++) fx.emit({ x: p.x, y: p.y - 140, vx: rand(560, -560), vy: rand(-160, -560), g: 700, life: 1, size: rand(26, 10), kind: i % 2 ? 'drop' : 'dot', color: i % 4 ? c : light(c, 0.4) }); void this.wait(0.35).then(() => { for (const g of this.gaester) g.klat(c, 3); sfx.splash(); this.agnes.react('cheer', 1.5); fund(this, 'koekken.blender', p.x, p.y - 170); }); return; }
    if (this.blend) return; this.blend = 1; const dur = r.dele.length ? 1.5 : 0.5; tone(150, { to: 330, type: 'sawtooth', dur, vol: 0.07 }); hiss(900, { to: 1800, dur, vol: 0.2, q: 0.8 }); void this.wait(dur).then(() => { this.blend = 0; if (r.dele.length) { this.klar = true; r.sovs = { ...r.sovs }; sfx.ding(); fx.sparkle(p.x, p.y - 100, blandet(r.dele), 10, 240); } });
  }

  // ---- Sovs og drys ----
  private flaske(id: SovsId, x: number, y: number, hw: number, pop = false) {
    const f = new Flaske((g) => { g.rotate(f.vip); R.flaske(g, id); }, { x, y, z: 24, scale: pop ? 0 : 0.92, hitW: hw / 0.92, hitH: 118, tag: 'sovs:' + id }); f.id = id; this.nodes.push(f); this.flasker.push(f); if (pop) void this.tween(f, { scale: 0.92 }, 0.5, ease.back);
    f.drag = { home: { x, y, scale: 0.92 }, targets: () => this.maden.filter((n) => n.sted !== 'baand' && n.sted !== 'luft' && n.ret.dele.length > 0).map((n): Maal => ({ navn: 'mad', x: n.x - 34, y: n.y - 66 - hoejde(n.ret) * (n.sted === 'tallerken' ? 1 : 0.5), r: 74, mad: n })), accepts: () => true, onPick: () => { f.haeld = 0; },
      onAccept: () => { f.z += 1000; f.auto = f.haeld > 0.3 ? 0.01 : 0.75; } };
    f.update = (dt) => {
      const d = this.holdt(f), aktiv = (d && (d.far || d.t > 0.25)) || f.auto > 0; let m: Mad | null = null, bd = 100, g: Gaest | null = null;
      if (aktiv) { for (const n of this.maden) { if (n.sted === 'baand' || !n.ret.dele.length || this.holdt(n)) continue; const top = n.y - (n.ret.i ? 20 : hoejde(n.ret)), dx = Math.abs(n.x - f.x - 34), dy = top - f.y; if (dx < 76 && dy > -10 && dy < 175 && dx < bd) { bd = dx; m = n; } } if (!m && d) g = this.gaester.find((q) => q.rammer(f.x + 34, f.y + 60, -20)) ?? null; }
      f.over = m || g ? f.over + dt : 0; const vil = f.over > 0.14 ? 2.45 : 0; // kun forbi er ikke at hælde
      f.vip = lerp(f.vip, vil + (vil && R.drys(id) ? Math.sin(this.t * 30) * 0.16 : 0), 1 - Math.exp(-14 * dt));
      if (f.auto > 0) { f.auto -= dt; if (f.auto <= 0) { f.auto = 0; f.z -= 1000; f.enabled = true; void this.sendHome(f); } }
      if (!(f.vip > 1.9)) { f.maal = null; return; } const mx = f.x + Math.sin(f.vip) * 52, my = f.y - Math.cos(f.vip) * 52; f.haeld += dt; this.haeldT -= dt;
      if (m) { f.maal = m; const v = m.ret.sovs[id] ?? 0; m.ret.sovs[id] = Math.min(1, v + dt * 0.95); if (v < 1 && Math.floor(v * 4) !== Math.floor((v + dt * 0.95) * 4)) m.poke(4); }
      if (R.drys(id)) { if (Math.random() < dt * 60) fx.emit({ x: mx + rand(14, -14), y: my, vx: rand(26, -26), vy: 160, g: 500, life: g ? 0.5 : 0.32, size: 12, kind: id === 'stjernedrys' ? 'star' : 'confetti', color: id === 'krymmel' ? pick(['#ff6258', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf']) : sovsfarve[id], drag: 1 }); if (this.haeldT < 0) { this.haeldT = 0.11; hiss(rand(6500, 5000), { dur: 0.05, vol: 0.13, q: 2 }); if (id === 'stjernedrys') bell(rand(2400, 1500), 0.06); } }
      else { if (this.haeldT < 0) { this.haeldT = 0.16; if (id === 'ketchup' && Math.random() < 0.35) tone(rand(190, 140), { to: 90, type: 'square', dur: 0.09, vol: 0.06 }); else hiss(500, { to: 800, dur: 0.15, vol: 0.13, q: 2.5 }); } }
      if (g && f.haeld > 0.4) { f.haeld = 0; const v = GANE[g.id].sovs[id] ?? 0; if (R.drys(id)) { g.vis(v > 0 ? 'griner' : 'overrasket', 1, 'hoved'); fx.sparkle(g.node.x, g.node.y - 280 * g.k, sovsfarve[id], 8, 200); } else { g.klat(sovsfarve[id], 1, { x: clamp((mx - g.node.x) / g.k, -80, 80), y: clamp((my + 40 - g.node.y) / g.k, -250, -90) }); sfx.plop(); } }
    };
    return f;
  }
  private haeldT = 0;
  /** Strålerne ligger foran alt andet. */
  drawFront(g: G) {
    for (const f of this.flasker) { if (!f.maal || f.vip < 1.9 || R.drys(f.id)) continue; const m = f.maal, x = f.x + Math.sin(f.vip) * 50, y = f.y - Math.cos(f.vip) * 50, y1 = m.y - (m.ret.i ? 14 : hoejde(m.ret)) - 6, w = Math.sin(this.t * 22) * 4; if (y1 < y) continue; line(g, sovsfarve[f.id], f.id === 'slim' ? 15 : 11, (q) => { q.moveTo(x, y); q.quadraticCurveTo(x + 5 + w, (y + y1) / 2, x + 2, y1); }); line(g, 'rgba(255,255,255,.4)', 3, (q) => { q.moveTo(x - 2, y + 4); q.quadraticCurveTo(x + 3 + w, (y + y1) / 2, x, y1 - 4); }); }
  }

  // ---- Give mad ----
  private giv(n: Mad, g: Gaest) {
    n.enabled = false; const oe = !!this.oenske && this.oenske.g === g && this.oenske.o.ok(n.ret); g.optaget = true; g.vis('vil', 0.4, null); const q = g.mund;
    void this.tween(n, { x: q.x, y: q.y + 8, scale: 0.46 * g.k, rot: 0 }, 0.17, ease.in).then(() => { n.dead = true; if (oe) this.sletOenske(); void g.spis(n.ret, oe); });
  }
  private agnesTygger = false; private smagt = 0;
  /** Agnes vil selvfølgelig også smage. Hun kan lide det samme som prinsessen, og resten får katten. */
  private async agnesSmager(r: Ret) {
    const a = this.agnes, { x, y } = this.maal.agnes, D = smag('prinsesse', r), nr = this.smagt++;
    for (let i = 0; i < 4; i++) { if (i % 2 === 0) sfx.munch(); a.gab = 0.75; for (let j = 0; j < 3; j++) fx.emit({ x: x + rand(14, -14), y: y + 8, vx: rand(110, -110), vy: rand(-40, -150), g: 800, size: rand(10, 6), life: 0.5, color: r.dele.length ? krumme(pick(r.dele)) : '#fff' }); await this.wait(0.13); a.gab = 0.08; await this.wait(0.13); }
    a.gab = 0; sfx.gulp(); await this.wait(0.3);
    if (D.grad === 'elsker' || D.grad === 'god') { a.react('cheer', 1.8); fx.hearts(x, y - 70, 6); sfx.yes(nr % 5); void say(nr % 2 ? 'koekken.agnes.ja2' : 'koekken.agnes.ja1'); this.naboer(null, 'griner', 'stirre'); }
    else if (D.grad === 'braek') { a.gab = 1; a.react('think', 1.6); sfx.splash(); this.plask(x, y + 4, blandet(r.dele)); void say(nr % 2 ? 'koekken.agnes.nej2' : 'koekken.agnes.nej1'); for (const g of this.gaester) if (!g.optaget && !g.vaek) g.vis('griner', 1.4, 'mave'); const st: Ret = { ...r, dele: r.dele.slice(0, 2), i: '' }, n = this.add((g) => tegnRet(g, st, this.t), { x, y, z: 58, scale: 0.34 }); this.kat.vil = 1; void this.bue(n, this.maal.kat.x, this.maal.kat.y, 0.8, 120, 8).then(() => { n.dead = true; this.katSpiser(st); }); await this.wait(0.35); a.gab = 0; }
    else { a.react('think', 1.2); void say('koekken.agnes.sjov'); }
    await this.wait(0.6); this.agnesTygger = false;
  }
  /** Båndet ruller frem, til varen er midt på skærmen. */
  private hent(id: MadId) { const i = this.rk.indexOf(id), l = this.rk.length * this.sp; if (i < 0 || this.drags.size || this.rulFinger >= 0) return; const x = this.baandX(i), til = this.w * 0.46; if (x > this.w * 0.24 && x < this.w * 0.7) return; this.rul = (((x - til) % l) + l) % l; this.fart = 0; sfx.slide(); }
  /** Kaldes af gæsten, når dommen falder. */
  serveret(g: Gaest, grad: Grad) {
    this.antal++; this.eget.ialt++; if (grad === 'elsker' || grad === 'god') this.agnes.react('cheer', 1.5);
    for (const q of this.gaester) if (q !== g && !q.optaget && !q.vaek) { if (grad === 'braek') q.vis('griner', 1.3); else if (grad === 'elsker' && Math.random() < 0.5) q.vis('vil', 0.9, 'nik'); }
    const nr = this.eget.ring, R0 = RINGER[nr]; if (R0 && this.eget.ialt >= R0[1] && !this.ringer) { this.eget.ring++; this.ringer = R0[0]; void this.wait(3.4).then(() => this.ring(R0[0])); } save();
    if (this.antal >= this.graense && !this.fester) { this.fester = true; void this.wait(3.6).then(() => this.fest()); }
  }
  /** Mætte og glade: en blomst fra gæsterne og en gave. Legen går videre hele tiden. */
  private async fest() {
    const nok = this.antal > 2; this.antal = 0; this.graense = 11; for (let i = 0; i < 30 && this.gaester.some((g) => g.optaget); i++) await this.wait(0.2);
    const g = pick(this.gaester); for (const q of this.gaester) if (!q.optaget) q.vis('griner', 3, pick(['kram', 'dans', 'mave'] as const)); void g.siger('koekken.maet'); sfx.fanfare(); fx.confetti(this.w, 90); store.flowers++; memory.bloom = true; save();
    const f = this.add((q) => { q.translate(0, 30); flower(q, 2, PAL.pink, 1.6); }, { x: g.node.x, y: g.node.y - 60, z: 60, scale: 0 }); void this.tween(f, { scale: 1 }, 0.4, ease.back); await this.wait(0.9); await this.bue(f, this.agnesNode.x + 10, this.plan.cy - 40, 0.8, 160, TAU); fx.sparkle(f.x, f.y, '#ff8fba', 16, 320); this.agnes.react('cheer', 3); sfx.magic(); await this.wait(1.6); void this.tween(f, { scale: 0 }, 0.3).then(() => { f.dead = true; });
    const foer = store.ting.length; if (nok) await this.gave(); this.fester = false; const ny = store.ting[foer]; if (ny?.startsWith('koekken.')) this.nyGave(ny.slice(8)); if (timeUp()) { await this.wait(1.5); this.exit(); }
  }
  /** Gaver til køkkenet kan bruges med det samme. */
  private nyGave(id: string) {
    if (GAVEGAEST.includes(id as GaestId)) { this.ring(id as GaestId); return; }
    if (id === 'stjernedrys') { this.flaske('stjernedrys', Math.min(this.p.blender.x - 90, 48 + 6 * 84), this.plan.cy + 56, 76, true); return; }
    const m: MadId = id === 'regnbue' ? 'regnbuegulerod' : 'tyggegummi'; if (this.rk.includes(m)) return; for (const n of this.maden) if (n.sted === 'baand' && !this.holdt(n)) n.dead = true; const i = Math.ceil((this.off + 60 + this.w * 0.35) / this.sp) % this.rk.length; this.rk.splice(i, 0, m); this.nodes = this.nodes.filter((n) => !(n instanceof Mad && n.dead)); this.rk.forEach((_, j) => this.paaBaand(j)); const n = this.maden.find((q) => q.tag === 'baand:' + m); void this.wait(0.2).then(() => n && fx.sparkle(n.x, n.y, '#ffd75e', 20, 340));
  }
  /** Udspyttet mad: monstret snupper den i luften, hvis det kan lide den. Ellers får katten den. */
  spyttet(fra: Gaest, r: Ret) {
    const st: Ret = { ...r, dele: r.dele.slice(0, 2), i: '' }; if (!st.dele.length) return; const m = this.gaester.find((g) => g.id === 'monster' && g !== fra && !g.optaget && !g.vaek && smag('monster', r).grad !== 'braek'), q = fra.mund; const n = this.add((g) => tegnRet(g, st, this.t), { x: q.x, y: q.y, z: 58, scale: 0.42 });
    if (m) { m.optaget = true; m.vis('vil', 1); void this.bue(n, m.mund.x, m.mund.y, 0.62, 150, 9).then(async () => { n.dead = true; m.vis('tyg', 0.9, 'tyg'); sfx.munch(); await this.wait(0.8); m.vis('griner', 1.5, 'mave'); sfx.burp(); fx.hearts(m.node.x, m.node.y - 260 * m.k, 5); m.optaget = false; if (!speaking) void m.siger('koekken.monster.ja2'); }); }
    else { this.kat.vil = 1; this.kat.u = 'vil'; this.kat.til = this.t + 1; void this.bue(n, this.maal.kat.x, this.maal.kat.y, 0.8, 190, 8).then(() => { n.dead = true; this.katSpiser(st); }); }
  }

  // ---- Naboer, rystelser og musik ----
  naboer(fra: Gaest | null, u: Udtryk, b: 'stirre' | 'aad') { for (const g of this.gaester) if (g !== fra && !g.optaget && !g.vaek) g.vis(u, 1.3, b); }
  bump() { for (const n of this.maden) if (n.sted === 'bord' || n.sted === 'tallerken' || n.sted === 'braet') n.poke(rand(9, 5)); for (const f of this.flasker) f.poke(rand(7, 3)); }
  ryk(x: number) { this.bump(); for (const n of this.paa('bord')) if (Math.abs(n.x - x) < 200) this.skub(n, Math.sign(n.x - x || 1) * 40); }
  pust(x: number) { for (const n of this.paa('bord')) if (Math.abs(n.x - x) < 260) this.skub(n, Math.sign(n.x - x || 1) * rand(120, 60)); for (const f of this.flasker) f.poke(6); }
  private skub(n: Mad, d: number) { if (this.holdt(n)) return; const x = clamp(n.drag!.home.x + d, 54, this.w - 54); n.drag!.home.x = x; void this.tween(n, { x }, 0.5, ease.out); }
  dragesteg() { void this.wait(0.5).then(() => { for (const n of [...this.paa('tallerken'), ...this.paa('braet'), ...this.paa('bord')]) if (!n.ret.i && !this.holdt(n)) { for (const d of n.ret.dele) d.steg = Math.min(3, d.steg + 1.2); fx.puff(n.x, n.y - 20, '#d8d2dc', 5); n.poke(8); } sfx.sizzle(); }); }
  radio() { const m = pick([[1, 1, 5, 5, 4, 4, 3], [5, 3, 5, 3, 1, 2, 4, 1], [1, 2, 3, 1, 3, 4, 5]]); m.forEach((v, i) => void this.wait(i * 0.22).then(() => { sfx.count(v); if (i % 2 === 0) L.flok(this, rand(this.w - 200, 200), this.plan.cy - 200, 'node', 1, 30); })); for (const g of this.gaester) if (!g.optaget && !g.vaek) g.vis('griner', 1.7, 'dans'); this.agnes.react('cheer', 1.7); }

  // ---- Gæster ind og ud ----
  private ramme(id: GaestId, x: number, y: number, k: number) {
    const n = this.add((g) => {
      const kendt = this.kender(id), inde = this.gaester.some((q) => q.id === id && !q.vaek), l = this.lys.get(id) ?? 0; g.rotate(Math.sin(this.t * 1.1 + x) * 0.012 + Math.sin(this.t * 13) * 0.12 * l); if (l > 0.05) { g.save(); g.globalAlpha *= l * 0.8; fill(g, circle(0, 0, 58 + Math.sin(this.t * 8) * 4), '#fff3b0'); g.restore(); }
      sprite(g, `koekramme${id}${kendt ? 1 : 0}${inde ? 1 : 0}`, 100, 100, (q) => {
        clay(q, box(-44, -43, 88, 86, 13), inde ? '#c79a6a' : '#ffc25a', -43, 43, 5); const b = box(-35, -34, 70, 68, 8); fill(q, b, kendt ? (inde ? '#7fb7b1' : { monster: '#d9f2a8', prinsesse: '#ffd9e8', enhjoerning: '#cfe6ff', trold: '#e8dcb8', snemand: '#bfe3fb', mus: '#ffe7b0', drage: '#ffd2b8', robot: '#e3d6ff', pirat: '#bfeadf' }[id]) : '#a5a1d3'); q.save(); q.clip(b);
        if (!inde) { q.translate(0, 38); q.scale(kendt ? 0.27 : 0.225, kendt ? 0.27 : 0.225); if (!kendt) { const c = document.createElement('canvas'); c.width = 400; c.height = 460; const p = c.getContext('2d')!; p.translate(200, 400); portraet(p, id); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#4b4778'; p.fillRect(-200, -400, 400, 460); q.drawImage(c, -200, -400); c.width = c.height = 0; } else portraet(q, id, { m: mimik('glad') }); } else { fill(q, oval(0, 36, 30, 10), 'rgba(40,80,90,.25)'); } q.restore();
        if (!kendt && GAVEGAEST.includes(id)) { q.save(); q.translate(30, -30); for (const s of [-1, 1]) { q.save(); q.rotate(s * 0.7); clay(q, oval(0, -11, 7, 11), PAL.pink, -22, 0, 2); q.restore(); } clay(q, circle(0, 0, 6), PAL.yellow, -6, 6, 1); q.restore(); }
      });
      if (!kendt && (this.t + x) % 5 < 4.8) { for (const s of [-1, 1]) { fill(g, circle(s * 7.5, -5, 4.6), '#fffaf0'); fill(g, circle(s * 7.5 + Math.sin(this.t * 0.9 + x) * 1.8, -4, 2.4), '#2b2038'); } }
    }, { x, y, z: 2, scale: k, hitW: 92, hitH: 90, tag: 'ramme:' + id });
    const naa = n.hits.bind(n); n.hits = (px, py, pad) => naa(px, py, pad) && !this.gaester.some((q) => q.paaTing(px, py)); n.onDown = () => this.kald(id); this.rammer.set(id, n);
  }
  /** Et tryk på et portræt: gæsten træder ud af rammen og ind ved bordet. */
  kald(id: GaestId) {
    const n = this.rammer.get(id)!; n.poke(8); const inde = this.gaester.find((g) => g.id === id && !g.vaek);
    if (!this.kender(id)) { sfx.giggle(); this.lys.set(id, 0.6); fx.sparkle(n.x, n.y, '#fff3c4', 5, 140); return; } if (inde) { inde.vink(); if (!speaking) void inde.siger(`koekken.${id}.hej` as Line); return; }
    // Den, der har fået mest og ikke er i gang med noget, giver sin plads
    const fri = this.gaester.filter((g) => !g.optaget && !g.vaek && this.t - g.ind > 0.6); if (!fri.length) { sfx.no(); return; } const ud = [...fri].sort((a, b) => (this.t - a.sidst < 7 ? 1 : 0) - (this.t - b.sidst < 7 ? 1 : 0) || b.spist - a.spist || a.ind - b.ind)[0], i = ud.plads;
    if (this.oenske?.g === ud) this.sletOenske(); ud.gaa(); this.lys.set(id, 0); if (this.ringer === id) this.ringer = null; fx.sparkle(n.x, n.y, '#ffd75e', 14, 260); sfx.magic(); const g = new Gaest(this, id, i, ud.node.x, this.plan.cy, ud.k); this.gaester[i] = g; dropSprites('koekgaest' + i); this.eget.inde = this.gaester.map((q) => q.id); save();
    const h = this.add((q) => { q.scale(0.27, 0.27); q.translate(0, 150); sprite(q, 'koekspring' + id, 400, 460, (c) => { c.translate(0, 170); portraet(c, id, { m: mimik('griner'), armL: 1, armR: 1 }); }, 0.5); }, { x: n.x, y: n.y, z: 12 }); void this.tween(h, { scale: 2.6 }, 0.45, ease.out); void this.bue(h, g.node.x, this.plan.cy - 30, 0.45, 60, 0).then(() => { h.dead = true; sfx.boing(); g.node.poke(10); g.vink(); void this.wait(0.35).then(() => { if (!speaking && !g.vaek) void g.siger(`koekken.${id}.hej` as Line); }); });
  }
  private ring(id: GaestId) { this.ringer = id; this.lys.set(id, 1); sfx.dingdong(); void this.wait(1).then(sfx.dingdong); this.agnes.react('point', 2); for (const g of this.gaester) if (!g.optaget && !g.vaek) g.vis('overrasket', 1, null); void this.wait(1.2).then(async () => { for (let i = 0; i < 60 && speaking; i++) await this.wait(0.1); if (!speaking && this.ringer === id) void say('koekken.ringer'); }); void this.wait(40).then(() => { if (this.ringer === id) this.ringer = null; }); }

  // ---- Ønsker ----
  private nytOenske() {
    const l = this.gaester.filter((g) => !g.optaget && !g.vaek && !g.salig), o = l.flatMap((g) => OENSKER.filter((q) => q.hvem.includes(g.id)).map((q) => ({ q, g }))); if (!o.length) { this.naesteOenske = 5; return; }
    const id = nyt('koekken.oenske', [...new Set(o.map((v) => v.q.id))]), { q, g } = pick(o.filter((v) => v.q.id === id)), d = g.plads === 2 ? -1 : 1, X = g.node.x + d * 156 * g.k, Y = this.plan.cy - 268 * g.k;
    const n = this.add((c) => { c.rotate(Math.sin(this.t * 1.7) * 0.02); sprite(c, 'koekboble' + d, 190, 180, (p) => { const b = path((s) => { for (const [x, y, r] of [[-34, -10, 40], [34, -10, 40], [0, -26, 44], [-22, 18, 36], [24, 18, 36], [0, 8, 44]]) { s.moveTo(x + r, y); s.arc(x, y, r, 0, TAU); } }); p.save(); p.translate(0, 5); fill(p, b, 'rgba(40,70,90,.16)'); p.restore(); fill(p, b, '#ffffff'); fill(p, circle(-d * 52, 50, 11), '#ffffff'); fill(p, circle(-d * 64, 69, 6.5), '#ffffff'); }); c.scale(0.72, 0.72); c.translate(0, q.vis.dele.length > 2 ? 14 : -4); tegnRet(c, q.vis, this.t); }, { x: X, y: Y, z: 40, scale: 0, hitW: 130, hitH: 110, tag: 'oenske' });
    n.onDown = () => { sfx.pop(); void g.siger(q.line); g.vis('vil', 1.2, 'nik'); this.hent(q.vis.dele[0].id); }; void this.wait(1.6).then(() => { if (this.oenske?.node === n) this.hent(q.vis.dele[0].id); }); void this.tween(n, { scale: 1 }, 0.5, ease.back); sfx.plop(); g.vis('vil', 1.6, 'skraa'); void g.siger(q.line); this.oenske = { o: q, g, til: this.t + 45, node: n };
  }
  private sletOenske() { const o = this.oenske; if (!o) return; this.oenske = null; this.naesteOenske = rand(34, 20); void this.tween(o.node, { scale: 0 }, 0.25, ease.in).then(() => { o.node.dead = true; }); }

  // ---- Katten ----
  private katSpiser(r: Ret) {
    const k = this.kat, p = this.maal.kat; k.vil = 1; k.tyg = 1; k.u = 'tyg'; k.til = this.t + 9; k.spist++; sfx.munch(); for (let i = 0; i < 8; i++) fx.emit({ x: p.x + rand(20, -20), y: p.y + 14, vx: rand(120, -120), vy: rand(-60, -180), g: 800, life: 0.6, size: 10, color: r.dele.length ? krumme(pick(r.dele)) : '#fff' });
    const god = r.dele.some((d) => ['fisk', 'fiskehoved', 'poelse', 'boef', 'ost', 'ostetaa', 'aeg', 'is'].includes(d.id) && !erBraendt(d)), sur = r.dele.some((d) => ['citron', 'loeg'].includes(d.id)) || (r.sovs.chili ?? 0) > 0.2;
    void this.wait(0.9).then(() => { k.tyg = 0; if (god) { k.u = 'elsker'; k.til = this.t + 2; sfx.purr(); fx.hearts(p.x, p.y - 50, 6); } else if (sur) { k.u = 'sur'; k.til = this.t + 1.6; sfx.meow(); } else if (r.dele.some((d) => ['kage', 'bolle', 'majs'].includes(d.id))) { k.u = 'glad'; k.til = this.t + 1.5; sfx.meow(); } else { k.u = 'braek'; k.til = this.t + 1.4; sfx.meow(); k.pote = 1; void this.wait(1).then(() => { k.pote = 0; }); } if (k.spist % 5 === 0) void this.wait(1.4).then(() => { sfx.burp(); k.u = 'griner'; k.til = this.t + 1.4; }); return this.wait(2.4); }).then(() => { if (!k.tyg) k.vil = 0.62; });
  }

  // ---- Levende kulisser ----
  kulisse() {
    const { w, h, cy } = this.plan, p = this.p, S = this.gaester.map((g) => g.node.x), hul = [(S[0] + S[1]) / 2, (S[1] + S[2]) / 2];
    L.vindue(this, 96, 176, 0.56); L.ur(this, w - 36, 62, 0.42);
    // Køkkengrej på krog: hver sin tone
    const grej = L.liv(this, 'grej', (g, l) => { line(g, '#c98a55', 9, (q) => { q.moveTo(-46, 0); q.lineTo(46, 0); }); [-30, 2, 33].forEach((x, i) => { g.save(); g.translate(x, 3); g.rotate(Math.sin(l.t * 1.3 + i) * 0.03 + Math.sin(l.t * 15 + i) * 0.22 * l.glad); if (i === 0) { clay(g, box(-3.5, 0, 7, 62, 3), '#b9c6da', 0, 62, 1); clay(g, path((q) => { q.arc(0, 62, 15, 0, Math.PI); q.closePath(); }), '#dfe7f2', 62, 78, 2); } else if (i === 1) { clay(g, box(-4, 0, 8, 40, 3), '#ff7a4d', 0, 40, 1); g.strokeStyle = '#b9c6da'; g.lineWidth = 2.6; for (const r of [4, 9, 14]) { g.beginPath(); g.ellipse(0, 64, r, 26, 0, 0, TAU); g.stroke(); } } else { clay(g, box(-3.5, 0, 7, 56, 3), '#c98a55', 0, 56, 1); clay(g, oval(0, 68, 12, 17), '#d99a62', 51, 85, 2); } g.restore(); }); }, { x: hul[0], y: 124, z: 4, w: 110, h: 100, hy: 40 }, [(_, q) => { [1, 3, 5].forEach((v, i) => void q.wait(i * 0.13).then(() => sfx.count(v))); L.flok(q, grej.x, 200, 'node', 2, 20); }, () => { [5, 4, 3, 2, 1].forEach((v, i) => bell(523 * 2 ** (v / 6), 0.2, i * 0.09)); }, (_, q) => { L.fald(q, grej.x, 200, cy + 60, (g) => { clay(g, box(-5, -30, 10, 44, 4), '#c98a55', -30, 14, 2); clay(g, oval(0, 24, 14, 18), '#d99a62', 6, 42, 3); }, sfx.boing); sfx.slide(false); }], () => this.radio());
    // Hvidløgsranken: her sover en flagermus
    const loeg = L.liv(this, 'hvidloeg', (g, l) => { g.rotate(Math.sin(l.t * 1.1) * 0.03 + Math.sin(l.t * 14) * 0.12 * l.glad); line(g, '#b98a4e', 6, (q) => { q.moveTo(0, -8); q.lineTo(0, 92); }); [[-13, 16], [14, 30], [-14, 48], [13, 64], [0, 88]].forEach(([x, y], i) => { clay(g, path((q) => { q.moveTo(x, y - 18); q.bezierCurveTo(x + 6, y - 8, x + 17, y - 4, x + 14, y + 7); q.quadraticCurveTo(x, y + 17, x - 14, y + 7); q.bezierCurveTo(x - 17, y - 4, x - 6, y - 8, x, y - 18); }), i % 2 ? '#fffaf4' : '#f3e4f4', y - 18, y + 14, 2); if (l.on && i === 4) { for (const s of [-1, 1]) fill(g, circle(x + s * 5, y, 2.4), '#3b2f4a'); line(g, '#3b2f4a', 2.2, (q) => q.arc(x, y + 4, 4, 0.2, Math.PI - 0.2)); } }); }, { x: hul[1], y: 116, z: 4, w: 80, h: 120, hy: 44 }, [(_, q) => { sfx.squeak(); L.flok(q, loeg.x, 170, 'flagermus', 2, 10); }, (l, q) => { l.on = 1; sfx.giggle(); void q.wait(2.4).then(() => { l.on = 0; }); }, (_, q) => { sfx.plop(); L.fald(q, loeg.x, 190, cy + 60, (g) => { clay(g, circle(0, 0, 17), '#fffaf4', -17, 17, 3); line(g, '#d8c2dc', 2.4, (c) => { c.moveTo(-6, -14); c.quadraticCurveTo(-9, 0, -4, 15); c.moveTo(6, -14); c.quadraticCurveTo(9, 0, 4, 15); }); }, () => { sfx.munch(); this.naboer(null, 'snus', 'aad'); }); }]);
    // Vasken
    const st = { r: 0 }; L.liv(this, 'vandhane', (g) => R.vask(g, clamp(this.vand), this.t, st.r), { x: p.vask.x, y: p.vask.y + 20, s: 0.94, z: 20.5, w: 150, h: 130, hy: -8 }, [
      (_, q) => { this.vand = 2; hiss(1900, { to: 2600, dur: 1.6, vol: 0.2 }); void q.tween(st, { r: st.r + Math.PI }, 0.4, ease.back); }, (_, q) => { this.vand = 1.2; hiss(1900, { to: 2600, dur: 1, vol: 0.2 }); L.flok(q, p.vask.x, p.vask.y, 'boble', 6, 40); }, (_, q) => { for (let i = 0; i < 6; i++) void q.wait(i * 0.22).then(() => { bell([523, 659, 784, 659, 880, 1046][i], 0.24); fx.emit({ x: p.vask.x - 8, y: p.vask.y - 18, vy: 120, g: 800, life: 0.4, size: 16, kind: 'drop', color: '#6cc4ef' }); }); },
      (_, q) => { this.vand = 1; sfx.quack(); const d = q.add((g) => { fill(g, oval(0, 8, 23, 14), '#ffcb3a'); clay(g, oval(0, 6, 23, 15), '#ffcb3a', -9, 21, 3); clay(g, circle(10, -12, 13), '#ffcb3a', -25, 1, 3); clay(g, path((c) => { c.moveTo(20, -14); c.lineTo(35, -10); c.lineTo(20, -5); c.closePath(); }), '#ff8a3d', -14, -5, 1); fill(g, circle(13, -15, 2.6), '#3b2f4a'); }, { x: p.vask.x - 16, y: p.vask.y + 60, z: 20.7, scale: 0, hitW: 70, hitH: 60, bag: true }); d.onDown = () => { sfx.quack(); d.poke(12); }; void q.tween(d, { scale: 1, y: p.vask.y + 34 }, 0.4, ease.back).then(() => q.wait(3.5)).then(() => q.tween(d, { scale: 0 }, 0.3)).then(() => { d.dead = true; }); },
    ]);
    // Krukken: en kanin er vild med gulerødderne
    const kr = L.liv(this, 'krukke', (g, l) => { g.rotate(Math.sin(l.t * 20) * 0.07 * l.glad); R.krukke(g, 0); }, { x: w - 44, y: cy + 62, z: 21.5, s: 0.92, w: 84, h: 110, hy: -6 }, [(_, q) => { L.titut(q, kr.x, kr.y - 14, 'kanin', { s: 0.42, z: 21.4, op: 92 }); }, (_, q) => { const n = this.nyMad(ret(del('gulerod')), 'luft', { x: kr.x, y: kr.y - 40, z: 40, scale: 0.4 }); n.enabled = false; sfx.pop(); void q.tween(n, { scale: 0.92 }, 0.4); void this.bue(n, kr.x - 120, cy + 96, 0.5, 120, -TAU).then(() => this.tilBord(n, n.x, n.y)); }, () => { [0, 1, 2].forEach((i) => tone(700 + i * 180, { dur: 0.08, vol: 0.2, at: i * 0.1 })); fx.sparkle(kr.x, kr.y - 40, '#ff9a3d', 8, 200); }]);
    // Komfurknapper: op, ned og fuld fart
    [p.pande.x, p.gryde.x].forEach((x, i) => { const a = { v: -0.8 }; L.liv(this, 'knap', (g) => R.knap(g, a.v, this.varme[i] > 0.2), { x: x + (i ? 88 : -84), y: p.pande.y + 62, z: 23.5, w: 60, h: 48 }, [0, 1, 2].map((): L.Svar => (_, q) => { this.skrue[i] = this.skrue[i] === 1 ? 2 : 1; this.varme[i] = 1; sfx.tap(); hiss(300, { to: 900, dur: 0.35, vol: 0.25 }); void q.tween(a, { v: this.skrue[i] === 2 ? 0.8 : -0.8 }, 0.25, ease.back); for (let j = 0; j < 7; j++) fx.emit({ x: x + rand(60, -60), y: p.pande.y + 16, vy: rand(-50, -130), life: 0.45, size: rand(24, 12), kind: 'smoke', color: pick(['#6cc4ff', '#ffb02e', '#ff7a2e']) }); if (i && this.skrue[1] === 2 && !this.suppe.ret.dele.length) this.roer(); })); });
    // Køleskabet leverer mere mad til båndet
    const kx = w - 60, ky = h - 104, koel = (hvem = '', sek = 1.7) => { this.koel.hvem = hvem; this.rul = 5.4 * this.sp; sfx.creak(); sfx.chug(); void this.tween(this.koel, { v: 1 }, 0.25, ease.back).then(() => this.wait(sek)).then(() => this.tween(this.koel, { v: 0 }, 0.2)).then(() => tone(110, { to: 60, dur: 0.12, vol: 0.4 })); };
    L.liv(this, 'koeleskab', (g) => R.koeleskab(g, this.koel.v, this.t, (q) => { if (this.koel.hvem) { q.save(); q.translate(0, 100 + (1 - this.koel.v) * 90); q.scale(0.74, 0.74); L.dyret(q, 'koekk' + this.koel.hvem, this.koel.hvem as 'pingvin', { t: this.t, happy: true, open: 0.5 }, 0.6); q.restore(); } }), { x: kx, y: ky, z: 28, s: 0.92, w: 136, h: 216 }, [() => koel(), () => koel('pingvin'), () => { koel(); for (let i = 0; i < 14; i++) fx.emit({ x: kx + rand(40, -40), y: ky + rand(60, -80), vx: rand(-20, -120), vy: rand(20, -60), life: 1.3, size: 13, kind: 'snow', color: '#ffffff', drag: 0.6 }); sfx.ice(); }, () => koel('isbjoern')], () => { koel('', 3); this.pingvin(); });
    // Katten i hulen under bordet
    const k = this.kat; L.liv(this, 'kat', (g) => { g.save(); g.beginPath(); g.rect(-90, -140, 180, 196); g.clip(); k.blink = 0; R.kat(g, k); g.restore(); }, { x: p.kat.x, y: p.kat.y + 2, z: 28, w: 132, h: 118 }, [
      () => { sfx.meow(); k.vil = 1; k.u = 'glad'; k.til = this.t + 1.6; void this.wait(1.8).then(() => { k.vil = 0.62; }); }, () => { sfx.purr(); k.vil = 0.8; k.u = 'nyder'; k.til = this.t + 2; fx.hearts(p.kat.x, p.kat.y - 40, 4); void this.wait(2).then(() => { k.vil = 0.62; }); },
      () => { const n = this.paa('baand').filter((q) => q.enabled && !q.fri).sort((a, b) => a.x - b.x)[0]; k.vil = 1; k.pote = 1; sfx.squeak(); void this.wait(0.35).then(() => { k.pote = 0; if (!n || n.dead || n.nr < 0 || n.sted !== 'baand' || n.fri || this.holdt(n)) return; const i = n.nr; n.nr = -1; n.fri = true; n.enabled = false; n.sted = 'luft'; n.z = 29; void this.bue(n, p.kat.x, p.kat.y, 0.35, 50, -3).then(() => { n.dead = true; this.katSpiser(n.ret); this.paaBaand(i, true); }); }); },
      () => { k.vil = 1; k.u = 'drille'; k.til = this.t + 1.4; k.pote = 1; sfx.meow(); void this.wait(1.4).then(() => { k.pote = 0; k.vil = 0.62; }); },
    ]);
  }
  /** Fem tryk på køleskabet: pingvinen kommer ud og går en tur på båndet. */
  private pingvin() {
    if (this.nodes.some((n) => n.tag === 'titut:pingvin' && !n.dead)) return;
    const { by, bx0, bx1 } = this.plan, n = this.add((g) => { g.scale(-1, 1); g.rotate(Math.sin(this.t * 9) * 0.09); L.dyret(g, 'koekpingvin', 'pingvin', { t: this.t, happy: true, walk: 1, open: 0.3 }, 0.6); }, { x: bx1 + 10, y: by + 86, z: 26, scale: 0.62, hitW: 170, hitH: 220, hitY: -110, bag: true, tag: 'titut:pingvin' }); n.onDown = () => { sfx.quack(); fx.hearts(n.x, n.y - 100, 4); n.poke(12); };
    fund(this, 'koekken.pingvin', n.x - 60, n.y - 90); for (let i = 0; i < 12; i++) void this.wait(i * 0.45).then(() => sfx.tick()); void this.tween(n, { x: bx0 + 30 }, 5.4, ease.lin).then(() => { sfx.plop(); return this.tween(n, { scale: 0 }, 0.3); }).then(() => { n.dead = true; });
  }

  // ---- Tiden går ----
  async run() { await this.wait(1.1); for (let i = 0; i < 20 && speaking; i++) await this.wait(0.1); const g = pick(this.gaester); g.vink(); await this.after(g.siger(`koekken.${g.id}.hej` as Line)); }
  async round() {}
  update(dt: number) {
    // Båndet triller roligt, men venter, når en finger er i gang ved det
    const i = this.maden.some((n) => n.sted === 'baand' && n.fri && n.scale > 0.5) || this.rulFinger >= 0; if (this.rul > 0) { const v = Math.min(this.rul, dt * Math.max(640, this.rul * 1.6)); this.rul -= v; this.off += v; if (Math.random() < dt * 9) sfx.chug(); } else if (Math.abs(this.fart) > 6) { this.off += this.fart * dt; this.fart *= 0.06 ** dt; } else if (!i) this.off += dt * 9;
    const { bx0, bx1, by } = this.plan; for (const n of this.maden) if (n.sted === 'baand') { const x = this.baandX(n.nr), ind = clamp(Math.min(x - bx0 - 12, bx1 - 6 - x) / 40), h = n.drag!.home; h.x = x; h.y = by + 50; if (n.fri) continue; n.x = x; n.y = h.y; n.scale = 0.84 * ease.out(ind); h.scale = 0.84; n.enabled = ind > 0.7; n.alpha = ind > 0 ? 1 : 0; }
    this.steg(dt); this.kog(dt); this.vand = Math.max(0, this.vand - dt); for (const [k, v] of this.lys) this.lys.set(k, this.ringer === k ? 1 : Math.max(0, v - dt));
    // Gæsterne holder øje med den mad, der er tættest på
    for (const g of this.gaester) { g.mad = null; if (g.vaek) continue; let bd = 420; const q = g.mund; for (const d of this.drags.values()) if (d.node instanceof Mad && d.far && d.node.ret.dele.length) { const a = dist(d.node.x, d.node.y, q.x, q.y); if (a < bd) { bd = a; g.mad = { x: d.node.x, y: d.node.y, d: a, dom: smag(g.id, d.node.ret) }; } } }
    // Agnes gaber, når maden er på vej hen til hende
    if (!this.agnesTygger) { const q = this.maal.agnes, d = [...this.drags.values()].find((o) => o.far && o.node instanceof Mad && o.node.ret.dele.length && dist(o.node.x, o.node.y, q.x, q.y) < 170); this.agnes.gab = d ? 0.8 : 0; }
    // Katten
    const k = this.kat, f = this.finger, kp = this.p.kat; k.t += dt; if (this.t > k.til) k.u = 'ro'; const naer = [...this.drags.values()].find((d) => d.node instanceof Mad && dist(d.node.x, d.node.y, kp.x, kp.y) < 230); if (naer && !k.tyg) { k.u = 'vil'; k.vil = 1; k.til = this.t + 0.3; } else if (this.t > k.til && k.vil === 1 && !k.tyg && !k.pote) k.vil = 0.62;
    k.op = lerp(k.op, k.vil, 1 - Math.exp(-9 * dt)); glid(k.m, mimik(k.u), dt); const kx = naer ? naer.node.x : f && this.t - f.t < 3 ? f.x : kp.x + 200, ky = naer ? naer.node.y : f && this.t - f.t < 3 ? f.y : kp.y - 100, l = Math.hypot(kx - kp.x, ky - kp.y) || 1; k.blik.x = lerp(k.blik.x, (kx - kp.x) / l, 0.2); k.blik.y = lerp(k.blik.y, (ky - kp.y) / l, 0.2);
    for (const d of this.drags.values()) if (d.node instanceof Mad && d.node.sted === 'braet' && !d.far) d.t = 0; // den bliver liggende under kniven
    if (timeUp() && !this.fester && !this.drags.size && (this.sent += dt) > 25) { this.fester = true; void this.fest(); } // legetiden er gået: gæsterne siger tak for mad, og så går det hjem
    // Ønsker
    if (this.oenske) { if (this.t > this.oenske.til || this.oenske.g.vaek) this.sletOenske(); } else if (!this.fester && (this.naesteOenske -= dt) < 0 && !speaking && !this.drags.size) this.nytOenske();
  }

  // ---- Fingre ----
  /** Motorens egne felter, som køkkenet er nødt til at kunne nå, fordi maden kan skifte hånd undervejs. */
  private get indre() { return this as unknown as { selected: Node | null; tweens: { target: object }[]; resolve(n: Node, t: Target, fly: number): void }; }
  down(id: number, x: number, y: number) {
    const s = this.indre.selected, over = this.nodes.filter((n) => n.enabled && !n.dead && n.hits(x, y) && n !== s);
    // Noget er valgt med et tryk, og nu peger hun på et sted, hvor der allerede ligger mad: læg det til
    if (s?.drag && over.some((n) => n instanceof Mad && n.sted !== 'baand')) { const t = super.closest(s, x, y, 40); if (t && (!t.open || t.open())) { this.indre.selected = null; this.idle = 0; this.finger = { x, y, t: this.t }; this.indre.resolve(s, t, 0.35); return; } }
    const b = this.p.braet, br = Math.abs(x - b.x) < 128 && Math.abs(y - b.y) < 84; this.fingre.set(id, { x0: x, y0: y, x, y, t: this.t, len: 0, braet: br, hak: 0, ax: x, ay: y, max: 0, skar: false, gaest: null, brugt: !!s });
    super.down(id, x, y); if (this.drags.has(id)) return; const q = this.fingre.get(id)!; if (!q.brugt && !over.some((n) => !n.bag && !n.tag.startsWith('gaest') && (n.onDown || n.onTap))) q.gaest = this.gaester.find((g) => !g.vaek && g.rammer(x, y)) ?? null;
  }
  rawDown(id: number, x: number, y: number) {
    const { cy, by, bx0, bx1 } = this.plan; if (y > by && x > bx0 && x < bx1) { this.rulFinger = id; this.rulX = x; this.rulMad = null; this.fart = 0; this.rul = 0; sfx.tick(); return true; }
    if (Math.abs(x - this.p.braet.x) < 126 && Math.abs(y - this.p.braet.y) < 80) { this.hak(x); return true; } if (y > cy) { tone(150, { to: 90, dur: 0.1, vol: 0.35 }); this.bump(); fx.puff(x, y, '#fff1dc', 3); return true; } return super.rawDown(id, x, y);
  }
  move(id: number, x: number, y: number) {
    // Et vandret strøg hen over båndet ruller det, også når fingeren begyndte på en ting
    const d = this.drags.get(id), n = d?.node; if (d && n instanceof Mad && n.sted === 'baand' && y > this.plan.by - 6 && Math.abs(x - d.sx) > 26 && Math.abs(x - d.sx) > 2.1 * Math.abs(y - d.sy)) { this.drags.delete(id); n.z -= 1000; if (d.near) d.near.near = false; void this.sendHome(n, 0.12); this.rulFinger = id; this.rulX = d.sx; this.rulMad = n; this.fart = 0; this.rul = 0; }
    // Fingeren saver frem og tilbage på brættet: hver vending er et hak. Først når den forlader brættet, følger maden med
    const f = this.fingre.get(id), b = this.p.braet; if (d && f && n instanceof Mad && n.sted === 'braet' && !d.far && Math.abs(x - b.x) < 132 && Math.abs(y - b.y) < 98) { const l = dist(f.ax, f.ay, x, y); if (l > f.max) f.max = l; else if (f.max > 34 && l < f.max - 18) { this.hak(x); f.skar = true; f.ax = x; f.ay = y; f.max = 0; } this.idle = 0; this.finger = { x, y, t: this.t }; return; }
    super.move(id, x, y);
  }
  rawMove(id: number, x: number, y: number) {
    if (id === this.rulFinger && (y < this.plan.by - 14 || (this.rulMad && x < this.plan.bx0 - 8))) { // fingeren forlader båndet opad eller hen til katten: så skal maden med
      const n = this.rulMad && !this.rulMad.dead && this.rulMad.sted === 'baand' ? this.rulMad : this.paa('baand').filter((q) => q.enabled && !q.fri && Math.abs(q.x - x) < 64).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; this.rulFinger = -1; this.fart = 0; if (!n || this.holdt(n)) return;
      this.indre.tweens = this.indre.tweens.filter((w) => w.target !== n); n.fri = true; n.enabled = true; n.alpha = 1; n.z += 1000; this.drags.set(id, { node: n, px: x, py: y, ox: n.x - x, oy: n.y - y, sx: x, sy: y + 60, t: 0, far: true, again: false, idle: 0 }); sfx.pick(); return;
    }
    if (id === this.rulFinger) { const dx = x - this.rulX; this.rulX = x; this.off -= dx; if (dx) this.fart = lerp(this.fart, clamp(-dx * 60, -1500, 1500), 0.4); return; }
    const f = this.fingre.get(id); if (!f || this.drags.has(id)) return; const l = dist(f.x, f.y, x, y); if (!l) return; f.x = x; f.y = y; f.len += l;
    const b = this.p.braet; if (f.braet && Math.abs(x - b.x) < 140 && Math.abs(y - b.y) < 100) { f.hak += l; if (f.hak > 72) { f.hak = 0; this.hak(x); } return; } if (f.brugt || f.len < 26) return;
    const g = this.gaester.find((q) => q.rammer(x, y)); if (g && y < this.plan.cy) { if (g.ae(l)) { this.kor = this.t; if (this.gaester.every((q) => q.salig > 0)) void this.koret(); } }
  }
  up(id: number, x: number, y: number, cancelled = false) {
    if (id === this.rulFinger) this.rulFinger = -1; const f = this.fingre.get(id); this.fingre.delete(id); const d = this.drags.get(id), n = d?.node;
    // På brættet er et tryk eller et strøg hen over maden et hak
    if (d && n instanceof Mad && !cancelled && n.sted === 'braet' && !d.far) { this.drags.delete(id); n.z -= 1000; void this.sendHome(n, 0.1); if (!f?.skar || f.max > 34) this.hak(x); return; }
    const tryk = d && !d.far && !cancelled; this.slipper = true; super.up(id, x, y, cancelled); this.slipper = false;
    if (tryk && n instanceof Mad) { if (n.sted === 'pande') { this.indre.selected = null; this.kast([n]); } else if (n === this.suppe) this.roer(); else if (n === this.smoothie) { if (!this.klar || this.t - this.trykBT < 1.6) { this.indre.selected = null; this.blendNu(); } } }
    if (f?.gaest && !f.brugt && !cancelled && f.len < 26 && this.t - f.t < 0.8 && !f.gaest.vaek) f.gaest.prik(f.x0, f.y0);
  }
  /** Alle tre er helt salige på én gang: de synger sammen. */
  private async koret() { if (this.t - this.kor > 0.5) return; const m = [1, 3, 5, 3, 4, 2, 3, 1]; fund(this, 'koekken.kor', this.w / 2, this.plan.cy - 200); for (const g of this.gaester) g.salig = 7; for (const [i, v] of m.entries()) { for (const [j, g] of this.gaester.entries()) { const f = 262 * 2 ** ([0, 2, 4, 5, 7][v - 1] / 12); void this.wait(j * 0.02).then(() => tone(f * [0.5, 1.25, 1.5][j], { type: 'triangle', dur: 0.42, vol: 0.13, attack: 0.05 })); g.s.m.mund = 0.6; } L.flok(this, this.gaester[i % 3].node.x, this.plan.cy - 230, 'node', 1, 20); await this.wait(0.42); } fx.hearts(this.w / 2, this.plan.cy - 180, 14); }

  // ---- Hjælp og robot ----
  private synlig() { return this.paa('baand').filter((n) => n.enabled && !n.fri && Math.abs(n.x - this.w * 0.5) < this.w * 0.32); }
  /** De første gange, hun tøver, viser hånden, hvad man kan: først give mad, så skære, så ae. */
  private vejviser(): { from: Pt; to?: Pt } | null {
    const pakke = this.nodes.find((n) => n.tag === 'gave' && !n.dead); if (pakke) return { from: pakke };
    const g = this.gaester.find((q) => !q.optaget && !q.vaek), b = this.paa('braet')[0], n = this.synlig()[0]; if (!g) return null; if (b?.ret.dele[0]?.snit === 0) return { from: b };
    if (this.hints >= 4) { const h = g.hovede; return { from: { x: h.x - 76, y: h.y }, to: { x: h.x + 76, y: h.y } }; }
    return n ? { from: n, to: this.hints === 3 && !b ? this.maal.braet : g.mund } : null;
  }
  private botN = 0;
  bot(): BotMove | null { const n = this.synlig()[this.botN % 3], g = this.gaester[this.botN % 3]; if (!n || g.optaget || g.vaek) { this.botN++; return null; } this.botN++; return { drag: [{ x: n.x, y: n.y }, { x: g.mund.x, y: g.mund.y + 20 }] }; }
}

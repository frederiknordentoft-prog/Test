import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, path, quality, shadow } from '../art/kit';
import { flame, flower, hand } from '../art/things';
import { seat as saddle } from '../art/pony';
import { button } from '../art/places';
import { ENV_GROUND, MOAT, WIDE, envBack, envFront, envLedges, envLife, isWater, type Ledge } from '../art/envs';
import { FIGS, type FigId } from '../art/figures';
import type { Life } from '../art/critters';
import { bell, hiss, say, sfx, speaking, tone, unlock } from '../engine/audio';
import { recorder } from '../engine/rec';
import { TAU, clamp, dark, dist, ease, lerp, light, pick, rand, seeded } from '../engine/util';
import { ENVS, drawings, save, store, type Drawing, type Env, type Film, type Placed, type Room } from '../store';
import { WORDS, spell, word, type WordId } from '../words';
import { go } from '../app';
import { nav } from '../nav';
import { Fliser, LOFT, billede, smidGammelt, tomLager } from './lager';
import { bubble, freeTemp, parachute, sticker, swing, weathered, type Look, type PyntId, type Vejr } from './pynt';
import { FOOD, HATS, HUM, Ting, sunket, cutout, mini, type Act, type Beat, type Paper } from './ting';
import { stederI } from './steder';
import { CELL, Skuffe } from './skuffe';
import { hylde, kamera, klode, skilt, sky } from './himmel';
import { Kino, Reol } from './kino';
import { Oensker } from './oensker';
import { nyDag } from './dag';

export { Live, dieCut, sticker } from './pynt';
export { Ting, sunket, bodyHeight, cutout, mini, type Paper } from './ting';

interface Grip { id: number; a: Ting; /** Fingeren i verdenen og på skærmen. */ px: number; py: number; qx: number; ox: number; oy: number; sx: number; sy: number; t: number; far: boolean; vx: number; vy: number; lx: number; ly: number; fresh: boolean; kant: number }
interface Pinch { a: Ting; d: number; ang: number; s: number }
interface Pan { id: number; sx: number; sy: number; x: number; lx: number; from: number; v: number; far: boolean; /** Et sted under fingeren. */ s: Ting | null }
interface Skilt { n: Node; e: Env; d: number; aab: number }
type Seat = { h: Ting; i: number; x: number; y: number };
type Maal = Seat | Ting;
type Vejrlig = { time: Room['time']; weather: Room['weather'] };
const TINT: Record<Env, string> = { gaard: '#a9dfa0', slot: '#f3c1dc', is: '#bfe6fb', skov: '#7fcf95', by: '#b9a3f0' };
/** Så mange billedpunkter må de levende figurer på skærmen fylde tilsammen. */
const LEVENDE = 8.5e6;
/** Hvor i hvert rum barnet sidst var. */
const sidst: Partial<Record<Env, number>> = {};
const ens = (a: Vejrlig, b: Vejrlig) => a.time === b.time && a.weather === b.weather;

export class Rum extends Play {
  id = 'leg' as const;
  ting: Ting[] = [];
  time: Room['time'] = 'dag'; weather: Room['weather'] = 'sol';
  papers = new Map<string, Paper>(); private raw = new Map<string, Drawing>(); private paperT = new Map<string, number>();
  /** Verdenens bredde. */
  readonly W: number;
  view: Env;
  // Vejret glider fra ét billede til et andet. m er, hvor langt det er nået
  private fra: Vejrlig = { time: 'dag', weather: 'sol' }; private til: Vejrlig = this.fra; private m = 0; private v: Vejr = { a: { nat: false, sne: false }, b: { nat: false, sne: false }, m: 0 }; private skiftet = 0;
  private night = 0; private sne = 0; private fliser!: Fliser;
  private flakes = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: rand(5, 2), v: rand(1.2, 0.7), p: rand(TAU) }));
  // Kameraet
  private cam = 0; private camV = 0; private goal: number | null = null; private pan: Pan | null = null; private follow: Ting | null = null; private followT = 0; private skub = 0;
  skuffe = new Skuffe(this);
  // Fingre. Hver ting, der holdes, har sit eget mål, så to fingre aldrig blandes sammen
  private grips = new Map<number, Grip>(); private pinch: Pinch | null = null; private maal = new Map<Ting, Maal>();
  sel: Ting | null = null; private selT = 0; private tools: Node[] = [];
  private scan = 0; private beatT = 0; private bar = 0;
  private sprout: { x: number; y: number; k: number; c: string; t: number; s: number }[] = [];
  private ice = { r: 0, on: false, x: 0, y: 0, m: null as HTMLCanvasElement | null };
  // Film
  rec: { film: Film; t: number; next: number; list: Ting[]; last: string[]; voice: boolean; kam: number } | null = null;
  kino: Kino | null = null; reol = new Reol(this);
  private hudn: [Node, number][] = []; private ui: Node[] = []; private recBtn!: Node; private skyBtn!: Node; private solBtn!: Node; private solOff = 0; private sol: { id: number | null; y0: number; far: boolean } | null = null; private ned = 0; private pop = 0; private skilte: Skilt[] = [];
  modal: Node[] = []; count = 0; private clap = -1; private asked = false; private ghost = -1; private vist = 0; private saveT = 0; oensker = new Oensker(this);
  private ledges: Ledge[];

  constructor(w: number, h: number, public env: Env, public ref?: string) { super(w, h); this.W = w * WIDE; this.view = env; this.ledges = envLedges(env, w, h); }
  get gy() { return this.h * ENV_GROUND[this.view]; }
  get optager() { return !!this.rec || !!this.count; }
  get nat() { return this.night > 0.5; }
  private get live() { return !this.kino; }
  /** Tage, borde og balkoner i miljøet: en afsats lige her, eller den første nedenunder. */
  private ledge(x: number, y: number, tol = 30) { return this.ledges.find((l) => x > l.x0 - 14 && x < l.x1 + 14 && Math.abs(l.y - y) < tol); }
  private below(x: number, y: number) { let b: Ledge | undefined; for (const l of this.ledges) if (x > l.x0 && x < l.x1 && l.y > y - 20 && (!b || l.y < b.y)) b = l; return b; }
  private aloft(x: number, y: number) { return y < this.gy - 4 && !this.ledge(x, y, 5); }
  /** Størrelse efter dybde: langt væk er lille. */
  depth(y: number) { return lerp(0.6, 0.9, clamp((y - this.gy) / (this.h - this.gy))); }
  size(a: Ting) { return a.S ? 1 : this.depth(a.y) * a.s; }
  wet(x: number, y: number) { return y > this.gy - 30 && !(this.ice.r > 0.5) && isWater(this.view, x, y, this.w, this.h) && !(this.view === 'slot' && Math.abs(x - this.w * MOAT.x) < 110 && Math.abs(y - this.h * MOAT.bro) < 44 && !this.has('sted:bro')?.lit); }
  private seen(x: number, r = 330) { return x > this.camX - r && x < this.camX + this.w + r; }

  // ---- Ind og ud ----
  setup() {
    this.fliser = new Fliser(this.w, this.h, this.W, (g, key, x0, x1) => { const [e, time, weather] = key.split('|') as [Env, Room['time'], Room['weather']]; envBack(g, e, this.w, this.h, time, { weather, bare: true, x0, x1 }); });
    const r = store.rooms[this.env]; if (r) { this.time = r.time; this.weather = r.weather; } this.stilVejr();
    const c = sidst[this.env]; this.cam = c ?? 0; if (c === undefined && !this.ref) { this.cam = this.w * 0.2; this.goal = 0; } this.camX = this.cam;
    this.byg(r?.steder); for (const p of r?.items ?? []) if (Ting.ok(p.ref)) this.put(p);
    this.settle(!!r && !r.steder); nyDag(this, r);
    this.knapper(); document.addEventListener('visibilitychange', this.hide);
    void drawings.all().then(async (all) => {
      if (!this.alive || !drawings.ok) return; // lageret svarede ikke: tegningerne beholder deres pladser i rummet
      for (const { key, v } of all) this.raw.set('' + key, v); const need = this.ting.filter((a) => a.kind === 'tegn'); for (const a of need) await this.hent(a.id); if (!this.alive) return;
      for (const a of need) { const p = this.papers.get(a.id); if (p) { a.paper = p; a.w = p.w; a.h = p.h; } else if (!this.raw.has(a.id)) this.drop(a); }
      if (this.ref?.startsWith('tegn:')) { await this.hent(this.ref.slice(5)); if (this.alive) this.arrive(this.ref); }
    });
    void this.reol.hent();
    // Resten af det, hun har lavet og vundet siden sidst, kommer én for én
    const ind = (store.rooms[this.env]?.ind ?? []).filter((x) => x !== this.ref); ind.forEach((x, i) => void this.wait((this.ref ? 2 : 0.6) + i * 0.8).then(() => { this.arrive(x); this.rydOp(x); }));
    if (this.ref && !this.ref.startsWith('tegn:')) this.arrive(this.ref);
    else if (!this.ref) void this.wait(0.9).then(() => { const l = this.ting.filter((a) => a.alive); if (ind.length) return; if (!l.length) void say(store.plays.leg === 1 ? 'leg.start' : 'leg.tom'); else for (const a of l.filter((o) => !o.busy && this.seen(o.x, 0)).slice(0, 3)) this.do(a, 'vink'); });
  }
  /** Stederne i kulissen, som barnet sidst efterlod dem. */
  private byg(gemt: Record<string, number> = {}) { for (const id of stederI(this.view)) this.sted(id, gemt[id]); }
  sted(id: string, v?: number) { const a = this.put({ ref: 'sted:' + id, x: 0, y: 0, s: 1, flip: false }); if (v !== undefined) { a.lit = !!(v & 1); a.n = v >> 1; a.v = a.lit ? 1 : 0; } return a; }
  /** Lægges iPad'en væk midt i en leg, står alt der endnu bagefter. */
  private hide = () => { if (document.hidden) { this.persist(); if (this.rec) this.stopFilm(true); } };
  leave() {
    document.removeEventListener('visibilitychange', this.hide); this.kino?.stop(); this.persist(); sidst[this.env] = clamp(this.cam, 0, this.W - this.w); if (this.rec || this.count) recorder.close(); this.reol.free();
    for (const a of this.ting) a.live?.free(); for (const p of this.papers.values()) p.c.width = p.c.height = 0; this.papers.clear(); if (this.ice.m) this.ice.m.width = this.ice.m.height = 0; this.fliser?.clear(); tomLager(); freeTemp();
  }
  persist() {
    if (!this.live) return; const steder: Record<string, number> = {}; for (const a of this.ting) if (a.S && !a.S.dag) steder[a.id] = (a.lit && a.onT <= 0 ? 1 : 0) | (Math.max(0, a.n) << 1);
    store.rooms[this.env] = { ...store.rooms[this.env], items: this.ting.filter((a) => !a.S).map((a) => this.place(a)), time: this.time, weather: this.weather, steder }; save();
  }
  /** Gem om lidt: mange små ændringer bliver til én gemning. */
  gem() { if (this.saveT <= 0) this.saveT = 0.4; }

  // ---- Tegningerne klippes først ud, når nogen skal se dem ----
  tegninger() { return [...this.raw.keys()].map((k) => 'tegn:' + k); }
  tegning(k: string) { this.paperT.set(k, this.t); if (!this.papers.has(k)) void this.hent(k); }
  private henter = new Set<string>();
  private async hent(k: string) { const d = this.raw.get(k); if (!d || this.henter.has(k) || this.papers.has(k)) return; this.henter.add(k); const p = await cutout(d); this.henter.delete(k); if (p) { if (this.alive) { this.papers.set(k, p); this.paperT.set(k, this.t); } else p.c.width = p.c.height = 0; } }
  private ryd() { for (const [k, p] of this.papers) if (this.t - (this.paperT.get(k) ?? 0) > 8 && !this.has('tegn:' + k)) { p.c.width = p.c.height = 0; this.papers.delete(k); } }

  /** Stil en ting i rummet uden videre (genåbning, film). */
  put(p: Placed): Ting {
    const a = new Ting(p.ref, this.papers);
    if (a.S) { const [x, y] = a.S.at(this.w, this.h); a.x = a.hx = a.tx = a.px = x; a.y = a.hy = a.ty = y; a.lit = !!a.S.lit; a.n = a.S.n ?? 0; a.v = a.lit ? 1 : 0; a.S.step?.(this, a, 0); }
    else { a.x = a.hx = a.tx = clamp(p.x, 0, this.W); a.y = a.hy = a.ty = clamp(p.y, 20, this.h); a.s = a.ts = p.s; a.flip = p.flip; a.fly = a.alive && this.aloft(a.x, a.y); }
    this.ting.push(a);
    a.node = this.add((g) => this.paint(g, a), { x: a.x, y: a.y, tag: a.S ? '' : a.ref });
    if (a.S?.over) a.front = this.add((g) => { if (!this.seen(a.x)) return; g.save(); if (a.flip) g.scale(-1, 1); a.S!.over!(g, a, this.look(a)); g.restore(); });
    this.pose(a);
    return a;
  }
  /** Finder ud af, hvem der sad på hvad, ud fra hvor de står. I gamle rum var alle lidt større, så der må der ledes længere væk. */
  settle(gammel = false) {
    const tol = gammel ? 38 : 5;
    for (const pass of [0, 1]) for (const a of this.ting) {
      if (a.on || a.S || (a.P && !a.is('kage')) || (pass && a.alive)) continue; let best: Seat | null = null, bd = tol;
      for (const h of this.ting) { if (h === a || h.on === a || (gammel && h.S)) continue; h.slots.forEach((s, i) => { if (h.load[i] || !a.fits(s.k) || (h.S && !a.alive)) return; const p = this.seat(h, i, true), d = dist(p.x, p.y, a.x, a.y); if (d < bd) { bd = d; best = { h, i, x: p.x, y: p.y }; } }); }
      if (best) { const { h, i } = best as Seat; this.mount(a, h, i); }
    }
    for (const a of this.ting) if (a.alive && !a.on) { a.water = this.wet(a.x, a.y); if (a.fly && !a.wings && !this.lifted(a)) { a.fly = false; a.y = a.hy = this.below(a.x, a.y)?.y ?? this.gy + 40 + (a.seed % 5) * 12; a.water = this.wet(a.x, a.y); } }
  }
  private lifted(a: Ting) { return a.load.some((r) => r?.id === 'ballon' || r?.M?.k === 'ballon'); }
  /** Hvor en ting står, når alt er i ro. Det er dét, der gemmes, så gynger og hop ikke flytter nogen. */
  private rest(a: Ting): { x: number; y: number; k: number } {
    if (!a.on) return { x: a.hx, y: a.hy, k: a.S ? 1 : this.depth(a.hy) * a.s };
    const r = this.rest(a.on), s = a.on.slots[a.slot]; return { x: r.x + s.x * r.k * (a.on.flip && !a.on.S ? -1 : 1), y: r.y + s.y * r.k, k: a.s * (a.on.S ? this.fit(a) : r.k * this.fit(a)) };
  }
  /** Hvor meget mindre man er, når man sidder på noget. I kulissens steder er størrelsen fast. */
  private fit(a: Ting) { const h = a.on!; if (h.S) return h.S.seats![a.slot].k; const k = h.slots[a.slot]?.k; return (k === 'ryg' ? 0.8 : k === 'hoved' ? HATS[a.id as WordId] ?? 0.6 : k === 'snor' ? 0.9 : k === 'hals' ? 1 : 0.92) * (h.s > 1.2 && k !== 'hals' ? 0.9 : 1); }
  place(a: Ting): Placed { const r = this.rest(a); return { ref: a.ref, x: Math.round(r.x), y: Math.round(r.y), s: +a.s.toFixed(3), flip: a.flip }; }
  seat(h: Ting, i: number, still = false) {
    const s = h.slots[i], f = h.flip ? -1 : 1;
    if (h.S) { if (still) return { x: h.hx + s.x, y: h.hy + s.y, rot: 0 }; const p = h.S.seatAt?.(h, i, this.t) ?? { x: s.x, y: s.y, rot: 0 }, c = Math.cos(h.node.rot), n = Math.sin(h.node.rot), x = p.x * f; return { x: h.node.x + x * c - p.y * n, y: h.node.y + x * n + p.y * c, rot: p.rot * f + h.node.rot }; }
    if (still) { const r = this.rest(h); return { x: r.x + s.x * r.k * f, y: r.y + s.y * r.k, rot: 0 }; }
    const k = h.on ? h.node.scale : this.size(h); let x = s.x * f, y = s.y, rot = 0;
    if (i === 0 && h.pony) { const p = saddle(h.last); x = p.x * f; y = p.y; rot = p.rot * f; }
    if (h.id === 'gynge') { const r = swing(this.t + h.seed, h.wob); x = -Math.sin(r) * 150; y = -210 + Math.cos(r) * 152; rot = r; }
    if (h.water) y += h.folk ? 72 : 40;
    const c = Math.cos(h.node.rot), n = Math.sin(h.node.rot);
    return { x: h.node.x + (x * c - y * n) * k, y: h.node.y + (x * n + y * c) * k, rot: rot + h.node.rot };
  }
  mount(a: Ting, h: Ting, i: number) { if (a.on) this.unmount(a); a.on = h; a.slot = i; h.load[i] = a; a.fly = a.water = a.glid = false; a.rail = []; a.fall = ''; a.lift = 0; a.asleep = false; a.route = []; a.tour = false; }
  private unmount(a: Ting) { if (a.on && a.on.load[a.slot] === a) a.on.load[a.slot] = null; a.on = null; }
  drop(a: Ting) { if (!this.ting.includes(a)) return; for (const r of a.load) if (r) { this.unmount(r); if (!this.kino) this.land(r); } this.gone(a); if (this.sel === a) this.select(null); if (this.rec) this.log(this.rec.list.indexOf(a), { gone: true }); this.gem(); }
  has(ref: string) { return this.ting.find((a) => a.ref === ref); }
  antal(ref: string) { return this.ting.filter((a) => a.ref === ref).length; }
  /** Noget nyt fra et sted i kulissen falder ned på jorden i højden to. */
  ny(ref: string, x: number, y: number, s: number, to: number) { const b = this.put({ ref, x: clamp(x, 30, this.W - 30), y, s, flip: false }); this.enter_(b); b.fly = false; b.fall = 'plop'; b.vy = 0; b.to = b.hy = Math.min(this.h - 20, to); b.hx = b.x; this.gem(); return b; }
  /** Af stedet og over til (x, y). */
  flyt(b: Ting, x: number, y: number) { this.unmount(b); b.x = b.hx = b.node.x = x; b.y = b.hy = b.node.y = y; b.lift = 0; b.fall = ''; this.land(b); this.gem(); }
  /** Glider langs punkterne, eller hopper i en bue fra det første til det andet. */
  glid(b: Ting, pts: { x: number; y: number }[], bue = 0, end: (() => void) | null = null) { this.unmount(b); b.route = []; b.tour = false; b.fall = ''; b.fly = b.water = false; b.act = ''; b.rail = [...pts]; b.bue = bue; b.px = 0; b.rv = 90; b.railEnd = end; b.glid = true; b.lift = 0; b.x = b.node.x = pts[0].x; b.y = b.node.y = pts[0].y; }
  private rul(a: Ting, dt: number) {
    const slut = () => { const e = a.railEnd; a.glid = false; a.rail = []; a.railEnd = null; a.lift = a.rot = 0; a.hx = a.x; a.hy = a.y; if (!a.bue) this.land(a); e?.(); if (a.bue && !a.on && !a.held && this.ting.includes(a)) this.land(a); this.gem(); };
    if (a.bue) { const [p, q] = a.rail; a.px = clamp(a.px + dt / 0.5); a.x = lerp(p.x, q.x, a.px); a.y = lerp(p.y, q.y, a.px); a.lift = Math.sin(a.px * Math.PI) * a.bue; if (a.px >= 1) slut(); return; }
    a.rv = Math.min(700, a.rv + 640 * dt); a.happy = 1; let left = a.rv * dt;
    while (left > 0) { const q = a.rail[0]; if (!q) return slut(); const d = dist(a.x, a.y, q.x, q.y); if (d <= left) { a.x = q.x; a.y = q.y; a.rail.shift(); left -= d; } else { const v = Math.atan2(q.y - a.y, q.x - a.x), r = Math.abs(v) > Math.PI / 2 ? v - Math.sign(v) * Math.PI : v; a.rot = lerp(a.rot, clamp(r * 0.55, -0.6, 0.6), 1 - Math.exp(-9 * dt)); a.x += Math.cos(v) * left; a.y += Math.sin(v) * left; left = 0; } }
  }
  /** Et køretøj (eller kanen) tager en tur, og kameraet følger med, hvis barnet ikke er i gang med noget andet. */
  koer(a: Ting, pts: { x: number; y: number }[], fart: number, flyv = false) { a.back = a.flip; a.route = pts; a.pace = fart; a.walk = 0; a.fly = flyv; a.vx = 0; a.vl = 0; if (!this.grips.size && !this.pan) { this.follow = a; this.followT = 0; this.goal = null; } }
  private turen(a: Ting, dt: number) {
    const to = a.route[0]; if (!to) return; a.walk = Math.min(1, a.walk + dt * 0.9); const d = dist(a.x, a.y, to.x, to.y) || 1, sidste = a.route.length === 1, sp = Math.min(a.pace * a.walk, sidste ? 46 + d * 2.2 : 1e4);
    if (a.fly) { const e = 1 - Math.exp(-(sidste ? 5 : 2.4) * dt); a.vx = lerp(a.vx, ((to.x - a.x) / d) * sp, e); a.vl = lerp(a.vl, ((to.y - a.y) / d) * sp, e); a.x += a.vx * dt; a.y += a.vl * dt; if (Math.abs(a.vx) > 26) a.flip = a.vx < 0; a.rot = lerp(a.rot, clamp((a.vl / Math.max(120, Math.abs(a.vx))) * 0.5, -0.45, 0.45) * (a.flip ? -1 : 1), 1 - Math.exp(-4 * dt)); }
    else { const vx = Math.sign(to.x - a.x), st = Math.min(d, sp * dt); a.x += ((to.x - a.x) / d) * st; a.y += ((to.y - a.y) / d) * st; if (Math.abs(to.x - a.x) > 3 && vx < 0 !== a.flip) { a.flip = vx < 0; a.node.poke(5); a.front?.poke(5); a.walk = 0.15; } }
    if (d < (sidste ? (a.fly ? 9 : 2) : a.fly ? 70 : 3)) { a.route.shift(); if (!a.route.length) { a.x = to.x; a.y = to.y; a.flip = a.back; a.rot = 0; if (a.fly) { a.fly = false; fx.puff(a.x, a.y, '#ffffff', 6); } a.node.poke(4); a.front?.poke(4); sfx.snap(); for (const b of a.load) if (b) this.do(b, 'hop'); } }
  }
  /** Kameraet kigger hen til x. */
  se(x: number) { this.follow = null; this.goal = clamp(x - this.w / 2, 0, this.W - this.w); }
  /** Krone på, hvis hovedet er frit. */
  krone(f: Ting) { const i = f.slots.findIndex((s) => s.k === 'hoved'); if (i < 0 || f.load[i]) return; const s = this.seat(f, i), k = this.put({ ref: 'ord:krone', x: s.x, y: s.y, s: 1, flip: false }); this.enter_(k); this.mount(k, f, i); this.do(f, 'glimt'); this.gem(); }

  /** En ny ven kommer ind: flyvende, i faldskærm eller i en sæbeboble. Er den her allerede, springer den frem. */
  private arrive(ref: string) {
    const r = store.rooms[this.env]; if (r?.ind) r.ind = r.ind.filter((x) => x !== ref);
    if (!Ting.ok(ref) || (ref.startsWith('tegn:') && !this.papers.has(ref.slice(5)))) return;
    const old = this.has(ref); if (old) { if (!this.seen(old.x, -120)) this.se(old.x); void this.wait(0.7).then(() => { this.do(old, 'tap:hop'); fx.sparkle(old.x, old.y - 100); }); return; }
    const spot = this.free(ref), a = this.put({ ref, x: spot.x, y: -40, s: 1, flip: false }), v0 = this.camX; if (this.ting.filter((o) => !o.S).length > 1) this.skuffe.open = false; this.skuffe.dr = this.skuffe.open ? 1 : 0;
    this.enter_(a); a.fly = false; a.hy = a.floats && a.kind === 'lavet' ? this.gy * 0.72 : spot.y; a.hx = spot.x; a.happy = 6;
    // De, der kan flyve, kommer selv; resten daler ned
    if (a.wings) { const l = spot.x > v0 + this.w / 2 ? -1 : 1; a.x = a.node.x = l < 0 ? v0 + this.w + 130 : v0 - 130; a.y = a.node.y = this.gy * 0.55; a.fly = a.tour = true; a.pace = 420; a.route = [{ x: v0 + this.w / 2 + l * 60, y: this.gy * 0.62 }, { x: spot.x - l * 60, y: this.gy * 0.8 }, spot]; }
    else { a.fall = a.pony || a.folk ? 'skaerm' : 'boble'; a.to = a.hy; a.vy = 190; }
    void this.wait(0.3).then(() => { sfx.magic(); });
    // De første gange: når vennen er landet, viser hånden, at man kan trække flere op af skuffen
    if ((store.plays.leg ?? 0) <= 4) void this.wait(3.4).then(() => this.hjaelp());
  }
  /** Højst tre af samme slags af det, hun har lavet, på gulvet: den ældste, der ikke er i brug, smutter op i skuffen til de andre. */
  private rydOp(ref: string) {
    const slags = (a: Ting) => (a.kind === 'lavet' ? store.made.find((m) => 'lavet:' + m.id === a.ref)?.k : undefined), ny = this.has(ref), k = ny && slags(ny); if (!k) return;
    const l = this.ting.filter((a) => a !== ny && slags(a) === k && !a.on && !a.held && !a.load.some(Boolean)); if (l.length < 3) return; const a = l[0]; fx.sparkle(a.x, a.y - 60, '#ffd75e', 14, 260); sfx.whoosh(); this.drop(a);
  }
  /** En replik og hånden, der trækker en ven op af skuffen. Springes over, hvis barnet er i gang. */
  private hjaelp() { if (this.grips.size || this.modal.length || this.optager || this.kino || this.vist > 1) return; const i = this.skuffe.list(0).findIndex((r) => !this.taken(r)); if (i < 0) return; this.vist++; this.skuffe.tab = 0; this.skuffe.roll[0] = Math.max(0, i * CELL - this.w * 0.3); this.skuffe.open = true; void this.after(say('leg.hvem')); void this.wait(0.7).then(() => { if (!this.grips.size) this.ghost = 0; }); }
  private enter_(a: Ting) { if (this.rec) { this.rec.list.push(a); this.rec.last.push(''); this.log(this.rec.list.length - 1, { add: a.ref }); } }
  /** Et ledigt sted på jorden, helst midt i det, man ser: ikke bag skuffen, ikke oven i nogen, og ikke foran legetøjet i kulissen. */
  free(ref: string) {
    const swim = FIGS[ref.slice(4) as FigId]?.mode === 'svoem', w2 = new Ting(ref, this.papers).w * 0.4, c = clamp(this.goal ?? this.cam, 0, this.W - this.w); let best = { x: c + this.w / 2, y: this.gy + 90 }, bs = -1e9;
    for (let i = 0; i < 60; i++) {
      const x = c + rand(this.w - 170, 170), y = rand(this.skuffe.fri - 6, this.gy + 50), near = Math.min(300, ...this.ting.filter((o) => !o.S && !o.on).map((o) => Math.hypot(Math.max(0, Math.abs(o.hx - x) - (o.w * 0.4 + w2) * 0.75) * 1.6, (o.hy - y) * 2.2))), z = this.ting.some((o) => { const q = o.S?.hit; return !!q && o.node.z > -200 && x > o.x + q[0] - 20 && x < o.x + q[2] + 20 && y > o.y + q[1] * 0.4 && y < o.y + q[3] + 110; });
      const s = near - Math.abs(x - c - this.w / 2) * 0.12 - (this.wet(x, y) !== swim ? 260 : 0) - (z ? 120 : 0) - (this.view === 'by' && y < this.h * 0.7 ? 160 : 0) - (this.ledge(x, y) ? 80 : 0); if (s > bs) { bs = s; best = { x, y }; }
    }
    return best;
  }

  // ---- Knapper ----
  /** Noden står fast på skærmen, når rummet ruller. */
  fast(n: Node) { this.hudn.push([n, n.x]); n.x += this.camX; return n; }
  knap(...a: Parameters<Play['button']>) { return this.fast(this.button(...a)); }
  private knapper() {
    const { w } = this, U = (n: Node) => { this.ui.push(n); return n; };
    this.fast(this.add((g) => { if (this.live) this.front(g); }, { z: 490 })); this.fast(this.add((g) => { if (this.live) this.skuffe.draw(g); }, { z: 500 })); this.fast(this.add((g) => { if (this.live) this.skuffe.drawBox(g); }, { z: 510 }));
    for (const n of this.nodes) if (n.tag === 'btn-home') U(this.fast(n));
    const ny = U(this.knap('new', PAL.pink, 190, 62, () => this.askNew(), 0.7)); ny.hitW = ny.hitH = 146;
    this.solBtn = this.fast(this.add((g) => { if (this.live) klode(g, this.t, this.m > 0.5 && !this.sol?.far ? +(this.til.time === 'nat') : +(this.fra.time === 'nat'), this.ned); }, { x: w - 84, y: 84, z: -950, hitW: 128, hitH: 128, tag: 'btn-moon' }));
    this.solBtn.onDown = () => { sfx.pick(); this.sol = { id: null, y0: 0, far: false }; }; this.solBtn.onTap = () => this.sky(this.time === 'nat' ? 'dag' : 'nat');
    this.skyBtn = this.fast(this.add((g) => { if (this.live) sky(g, this.t, this.weather, this.nat, this.pop); }, { x: w - 238, y: 82, z: -940, hitW: 150, hitH: 128, tag: 'btn-snow' }));
    this.skyBtn.onDown = () => { sfx.boing(); this.pop = 1; }; this.skyBtn.onTap = () => this.sky(this.weather === 'sol' ? 'sne' : this.weather === 'sne' ? 'regnbue' : 'sol');
    this.recBtn = this.fast(this.add((g) => { if (this.live) kamera(g, this.t, !!this.rec, this.rec ? recorder.level() : 0); }, { x: w / 2 - 20, y: 78, z: 900, hitW: 132, hitH: 128, tag: 'btn-rec' }));
    this.recBtn.onDown = () => sfx.tap(); this.recBtn.onTap = () => { if (this.rec) this.stopFilm(); else if (!this.count) this.startFilm(); };
    const f = U(this.fast(this.add((g) => { if (this.live) hylde(g, this.reol.l.length); }, { x: w / 2 + 112, y: 72, z: 900, hitW: 120, hitH: 120, tag: 'btn-films' }))); f.onDown = () => { if (this.reol.l.length) sfx.tap(); }; f.onTap = () => { if (this.reol.l.length) this.reol.vis(); };
    // Skilte til de næste miljøer for enden af rummet
    const at = ENVS.indexOf(this.env);
    ([[-1, 74], [1, this.W - 74]] as const).forEach(([d, x]) => {
      const e = ENVS[(at + d + ENVS.length) % ENVS.length], s: Skilt = { e, d, aab: 0, n: this.add((g) => { if (this.live) skilt(g, e, d, s.aab, this.t); }, { x, y: this.h * 0.4, z: 300, hitW: 130, hitH: 136, tag: d < 0 ? 'btn-left' : 'btn-right' }) };
      s.n.onDown = () => sfx.tap(); s.n.onTap = () => this.rejs(s); this.skilte.push(s); U(s.n);
    });
    // Små knapper ved den valgte
    (['small', 'flip', 'big'] as const).forEach((k, i) => {
      const n = this.add((g) => billede(g, 'tl' + k, 110, 110, (q) => { q.scale(0.86, 0.86); button(q, k, [PAL.blue, PAL.green, PAL.blue][i]); }), { z: 950, hitW: 100, hitH: 112, alpha: 0, enabled: false, tag: 'btn-' + k });
      n.onDown = () => { const a = this.sel; if (!a) return; this.selT = 4; sfx.pop(); a.node.poke(7); if (k === 'flip') a.flip = !a.flip; else void this.tween(a, { s: clamp(a.s * (k === 'big' ? 1.22 : 1 / 1.22), 0.5, 2) }, 0.25, ease.back).then(() => this.gem()); this.gem(); };
      this.tools.push(n);
    });
  }
  private select(a: Ting | null) { this.sel = a; this.selT = a ? 3.6 : 0; }
  private stepTools(dt: number) {
    this.selT -= dt; const a = this.sel, on = !!a && this.selT > 0 && !this.grips.size && !this.kino && !this.modal.length && !a.route.length && !a.glid && !a.on?.S; if (a && this.selT <= -0.4) this.sel = null;
    this.tools.forEach((n, i) => {
      n.alpha = lerp(n.alpha, on ? 1 : 0, 1 - Math.exp(-14 * dt)); n.enabled = on && n.alpha > 0.3; if (!a) return;
      const k = this.size(a), top = a.node.y - (a.h + 70) * k, y = top - 20 < 150 ? Math.min(this.h - 60, a.node.y + 62) : top - 14, x = clamp(a.x, this.camX + 165, this.camX + this.w - 165) + (i - 1) * 104;
      n.x = x; n.y = y; n.scale = lerp(n.scale, on ? 1 : 0.5, 1 - Math.exp(-16 * dt));
    });
  }

  // ---- Himlen ----
  sky(v: Room['time'] | Room['weather'], quiet = false) {
    if (this.rec) this.log(-1, { ev: 'himmel:' + v });
    if (v === 'dag' || v === 'nat') { this.time = v; if (!quiet) { if (v === 'nat') sfx.night(); else { sfx.magic(); if (this.has('fig:hane')) void this.wait(0.5).then(() => sfx.crow()); } } for (const a of this.ting) { a.calm = 0; if (v === 'dag' && a.asleep) { a.asleep = false; a.happy = 1.5; } } }
    else { this.weather = v; if (!quiet) { if (v === 'sne') sfx.ice(); else if (v === 'regnbue') sfx.grow(); else sfx.tap(); } for (const a of this.ting) if (a.alive) a.happy = Math.max(a.happy, 1.2); }
    if (this.live) this.gem();
  }
  /** Himmelknappen, som et ønske handler om, vinker. */
  vinkHimmel(klode_: boolean) { const n = klode_ ? this.solBtn : this.skyBtn; n.poke(9); for (let i = 0; i < 3; i++) void this.wait(i * 0.3).then(() => { n.poke(5); fx.sparkle(n.x, n.y, '#ffd75e', 9, 200); }); }
  /** Vejret uden overgang (når rummet åbnes, og når en film begynder). */
  private stilVejr() { this.fra = this.til = { time: this.time, weather: this.weather }; this.m = this.ned = 0; this.stepSky(0); }
  private vkey(v: Vejrlig) { return [this.view, v.time, this.view === 'is' && v.weather === 'sne' ? 'sol' : v.weather].join('|'); }
  private stepSky(dt: number) {
    const want: Vejrlig = { time: this.time, weather: this.weather }, far = !!this.sol?.far, cam = clamp(this.camX, 0, this.W - this.w);
    if (far) { // Barnet trækker solen ned: dagen følger fingeren
      const other = this.time === 'nat' ? 'dag' : 'nat'; if (this.til.time !== other) { if (this.m > 0.5) this.fra = this.til; this.til = { ...this.fra, time: other }; this.m = 0; } if (this.fliser.ready(this.vkey(this.til), cam)) this.m = lerp(this.m, this.ned * 0.9, 1 - Math.exp(-10 * dt));
    } else {
      if (!ens(this.til, want)) { if (ens(this.fra, want)) { [this.fra, this.til] = [this.til, this.fra]; this.m = 1 - this.m; } else if (this.m <= 0 || this.m < 0.02) this.til = want; }
      if (!ens(this.fra, this.til) && dt > 0 && this.fliser.ready(this.vkey(this.til), cam)) { this.m = Math.min(1, this.m + dt * (this.til.weather !== this.fra.weather ? 0.62 : 0.95)); if (this.m >= 1) { this.fra = this.til; this.m = 0; this.skiftet = 0.35; } }
      this.ned = lerp(this.ned, this.fra.time !== this.til.time ? Math.sin(this.m * Math.PI) * 0.96 : 0, 1 - Math.exp(-14 * dt)); if (this.ned < 0.004) this.ned = 0;
    }
    if (this.skiftet > 0 && (this.skiftet -= dt) <= 0) smidGammelt();
    const f = (v: Vejrlig) => ({ nat: v.time === 'nat', sne: v.weather === 'sne' }); this.v = { a: f(this.fra), b: f(this.til), m: this.m }; const { a, b } = this.v; this.night = lerp(+a.nat, +b.nat, this.m); this.sne = lerp(+a.sne, +b.sne, this.m);
    this.ice.r = clamp(this.ice.r + (this.ice.on ? 0.8 : -0.7) * dt); this.pop = Math.max(0, this.pop - dt * 2.4);
  }

  // ---- Det, der sker: lyd, reaktion og drys. Alt går herigennem, så en film kan vise det igen ----
  private frydT = 0;
  do(a: Ting, ev: string) {
    if (!this.ting.includes(a)) return;
    if (this.rec) this.log(this.rec.list.indexOf(a), ev.startsWith('tap') ? { tap: true, ev } : { ev });
    const [k, v] = ev.split(':'); if (a.S) return a.S.ev?.(this, a, k, v ?? '');
    const s = this.size(a), top = a.node.y - a.h * s, mid = a.node.y - a.h * s * 0.5;
    if (k === 'tap') { this.voice(a); return this.anim(a, v as Act); }
    if (k === 'vink') { a.happy = 1.6; this.anim(a, 'vink'); }
    else if (k === 'fryd') { a.happy = 2.2; a.node.poke(4); if (this.t - this.frydT > 0.7) { this.frydT = this.t; sfx.giggle(); } }
    else if (k === 'bonk') { a.happy = 1; this.anim(a, 'gys'); tone(240, { to: 130, dur: 0.12, vol: 0.4 }); fx.sparkle(a.x, top, '#ffd75e', 6, 170); }
    else if (k === 'hjerte') { a.happy = 1.8; fx.hearts(a.x, top + 20, 4); this.anim(a, 'hop'); sfx.giggle(); }
    else if (k === 'hop' || k === 'dans' || k === 'snur' || k === 'gys' || k === 'salto') this.anim(a, k);
    else if (k === 'spis') this.eat(a, v);
    else if (k === 'land') { a.node.poke(6); fx.puff(a.x, a.y, this.sne > 0.5 ? '#ffffff' : '#fff3df', 4); sfx.snap(); }
    else if (k === 'plask') { sfx.splash(); for (let i = 0; i < 12; i++) fx.emit({ x: a.x + rand(40, -40), y: a.y, vx: rand(130, -130), vy: rand(-140, -330), g: 800, life: 0.7, kind: 'drop', size: rand(16, 9), color: '#bfeaff', drag: 0.9 }); }
    else if (k === 'pop') { sfx.pop(); fx.puff(a.x, mid, '#ffffff', 7); }
    else if (k === 'splat') { sfx.snap(); hiss(1400, { dur: 0.12, vol: 0.3 }); for (let i = 0; i < 9; i++) fx.emit({ x: a.x, y: mid, vx: rand(200, -200), vy: rand(60, -220), g: 600, life: 0.6, kind: 'snow', size: rand(16, 8), color: '#ffffff' }); }
    else if (k === 'knaek') { a.lit = true; a.wobV = 9; tone(1700, { to: 900, dur: 0.05, vol: 0.2 }); tone(2300, { to: 2800, dur: 0.09, vol: 0.12, at: 0.2 }); }
    else if (k === 'klaek') { sfx.pop(); fx.sparkle(a.x, mid, '#fff1dc', 14, 240); for (const at of [0.15, 0.32, 0.5]) tone(2300, { to: 2900, dur: 0.08, vol: 0.13, at }); }
    else if (k === 'pip') { a.vl = 260; a.wobV = 6; for (const at of [0, 0.14]) tone(rand(2600, 2200), { to: 3000, dur: 0.07, vol: 0.12, at }); }
    else if (k === 'rid') { sfx.neigh(); fx.hearts(a.x, top, 4); a.happy = 3; }
    else if (k === 'trin') sfx.clop();
    else if (k === 'fart') { sfx.whoosh(); a.happy = 2.5; }
    else if (k === 'gro') { sfx.grow(); for (let i = 0; i < 7; i++) { const an = (i / 7) * TAU + rand(0.5); this.sprout.push({ x: clamp(a.x + Math.cos(an) * rand(130, 60), 30, this.W - 30), y: clamp(a.y + Math.sin(an) * 44, this.gy + 12, this.h - 8), k: i, c: pick([PAL.pink, PAL.red, PAL.yellow, PAL.purple, PAL.orange]), t: -i * 0.09, s: rand(1.2, 0.85) }); } fx.sparkle(a.x, mid, '#ffb3d9', 16, 240); this.anim(a, 'snur'); }
    else if (k === 'taend') { a.lit = true; sfx.strike(); sfx.blow(); fx.sparkle(a.x, top, '#ffb03a', 14, 220); }
    else if (k === 'sluk') { a.lit = false; sfx.blow(); fx.puff(a.x, top, '#efe9f7', 6); if (a.is('kage')) { sfx.fanfare(); this.konfetti(50); } }
    else if (k === 'smelt') { this.anim(a, 'smelt'); for (let i = 0; i < 9; i++) fx.emit({ x: a.x + rand(34, -34) * s, y: mid + rand(30, -50), vy: rand(60, 10), g: 500, life: rand(1, 0.5), kind: 'drop', size: rand(17, 10), color: '#aee0fb', drag: 1 }); if (v) void say('dryp.4'); else sfx.gulp(); }
    else if (k === 'kys') { fx.hearts(a.x, top, 9); sfx.magic(); fx.sparkle(a.x, mid, '#ffd75e', 22, 320); this.anim(a, 'salto'); }
    else if (k === 'oenske') { a.happy = 4; sfx.grow(); sfx.magic(); fx.hearts(a.x, top, 10); fx.sparkle(a.x, mid, '#ffd75e', 26, 380); for (let i = 0; i < 26; i++) fx.emit({ x: a.x + rand(160, -160), y: top - rand(160), vy: rand(120, 40), vx: rand(40, -40), g: 60, life: 2.2, size: rand(16, 9), vr: rand(9, -9), color: pick([PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple]), kind: 'confetti' }); this.anim(a, a.on ? 'hop' : 'salto'); }
    else if (k === 'frys') { this.freeze(a.x, a.y); }
    else if (k === 'toe') { this.ice.on = false; sfx.splash(); }
    else if (k === 'musik') { a.lit = !a.lit; a.onT = a.lit ? 11 : 0; if (a.lit) { this.bar = 0; this.beatT = 0; } sfx.tap(); }
    else if (k === 'skift') { a.lit = !a.lit; sfx.tap(); }
    else if (k === 'lys') { a.lit = !a.lit; a.onT = 0; sfx.magic(); fx.sparkle(a.x, mid, '#ffe58a', 14, 260); }
    else if (k === 'glad') { a.lit = true; a.onT = 1.6; if (v) HUM[v as WordId]?.(); }
    else if (k === 'regn') { a.lit = true; a.onT = 2.4; sfx.splash(); }
    else if (k === 'rasl') { a.wobV = 9; hiss(2400, { dur: 0.18, vol: 0.2 }); hiss(1800, { dur: 0.14, vol: 0.16, at: 0.14 }); }
    else if (k === 'spark') { a.vx = +v; a.vl = 420; sfx.boing(); }
    else if (k === 'glimt') { sfx.magic(); fx.sparkle(a.x, mid, '#ffd75e', 14, 260); }
    else if (k === 'ryst') { a.wobV = 7; sfx.tap(); }
    else if (k === 'bump') { a.wobV = 5; sfx.boing(); }
  }
  konfetti(n: number) { const l = fx.list.length; fx.confetti(this.w, n); for (const p of fx.list.slice(l)) p.x += this.camX; }
  /** Lyden eller replikken. */
  private voice(a: Ting) {
    if (a.F) a.F.tap(); else if (a.kind === 'pony') sfx.neigh(); else if (a.kind === 'tegn') { bell(660 + (a.seed % 5) * 90, 0.3); sfx.giggle(); }
    else if (a.kind === 'ord') { HUM[a.id as WordId]?.(); void this.wait(HUM[a.id as WordId] ? 0.35 : 0).then(() => void say(word(a.id as WordId))); }
  }
  private anim(a: Ting, k: Act) {
    const d = { '': 0, hop: 0.75, snur: 0.8, dans: 2.2, vink: 1, gys: 0.6, salto: 0.85, smelt: 1.6, vip: 0.6 }[k]; if (!k) return;
    a.react(k, d); a.happy = Math.max(a.happy, d + 0.5); if (k === 'dans') { fx.emit({ x: a.x + 40, y: a.node.y - a.h * 0.7, vy: -70, vx: 20, life: 1.2, kind: 'note', size: 20, color: pick([PAL.pink, PAL.purple, PAL.blue]), rot: 0 }); }
  }

  // ---- Tryk ----
  private tap(a: Ting) {
    a.calm = 0; a.wait = rand(10, 5); if (a.on?.asleep) { a.on.asleep = false; a.on.calm = 0; }
    if (a.asleep) { a.asleep = false; a.happy = 2; sfx.boing(); return this.do(a, 'vink'); }
    if (a.fall === 'boble') { a.fall = 'plop'; a.vy = 60; return this.do(a, 'pop'); }
    if (this.oensker.tap(a)) return;
    this.select(a); const S = a.on?.S;
    if (a.alive) {
      const rider = a.pony ? a.load[0] : null, host = a.on;
      // Et tryk på en gæst er også et tryk på det, den sidder på
      if (S && host) { if (host.route.length) { this.voice(a); this.do(a, 'fryd'); } else if (S.doer || host.is('boks', 'stang')) this.do(a, 'tap:hop'); else { this.do(a, 'fryd'); S.tap(this, host, S.seats![a.slot].x, S.seats![a.slot].y); } return; }
      if (rider && !a.route.length) { this.voice(a); return this.ride(a); }
      if (host?.is('gynge')) { host.wobV = 6; }
      if ((a.hero || a.is('superpige', 'superdreng', 'superkat', 'superkanin', 'superbamse', 'superpony')) && !host && !a.route.length && Math.random() < 0.6) { this.voice(a); return this.loop(a); }
      if (a.is('sol')) { if (this.weather === 'sne') { void this.wait(0.8).then(() => this.sky('sol')); } const o = this.naer(a, 260, (b) => b.alive); if (o) { o.happy = 2.5; fx.sparkle(o.x, o.node.y - o.h * 0.4, '#ffd75e', 12, 200); } }
      if (a.is('prins')) { const o = this.naer(a, 240, (b) => b.folk && !b.busy); if (o) this.do(o, 'dans'); return this.do(a, 'tap:dans'); }
      if (a.is('robot')) return this.do(a, 'tap:dans');
      const acts: Act[] = a.on ? ['vink', 'hop'] : ['hop', 'hop', 'snur', 'dans', 'vink', ...(a.is('froe', 'kanin', 'killing', 'egern') ? ['salto' as Act] : [])];
      this.do(a, 'tap:' + pick(acts.filter((x) => x !== a.act)));
      if (Math.random() < 0.35) void this.wait(0.3).then(() => fx.hearts(a.x, a.node.y - a.h * 0.8, 3));
      return;
    }
    if (a.kind === 'ord') {
      this.do(a, 'tap:vip');
      if (a.is('sol') && this.time === 'nat') this.sky('dag'); else if (a.is('maane') && this.time === 'dag') this.sky('nat');
      else if (a.is('baal')) this.do(a, 'skift');
      else if (a.is('ballon') && a.on) { const h = a.on; this.do(a, 'pop'); this.drop(a); this.land(h); }
      else if (a.is('tog', 'bus') && !a.route.length) { a.pace = 260; const x = a.hx, d = a.flip ? -1 : 1, far = clamp(x + d * 330, 90, this.W - 90); a.route = [{ x: far, y: a.hy }, { x, y: a.hy }]; a.tour = true; }
      return;
    }
    if (a.M) return this.tapMade(a);
    const p = a.id as PyntId;
    if (p === 'musik') this.do(a, 'musik'); else if (p === 'lampe') this.do(a, 'skift'); else if (p === 'sky') this.do(a, 'regn');
    else if (p === 'kage') this.do(a, a.lit ? 'sluk' : 'taend');
    else if (p === 'boble') { this.do(a, 'pop'); this.drop(a); }
    else if (p === 'bold' || p === 'snebold') this.do(a, 'spark:' + Math.round((this.finger && this.finger.x > a.x ? -1 : 1) * rand(330, 200)));
    else if (p === 'aeg') { if (!a.lit) this.do(a, 'knaek'); else { this.do(a, 'klaek'); const { x, y } = a; this.drop(a); const b = this.put({ ref: 'pynt:kylling', x, y, s: 0.9, flip: false }); this.enter_(b); this.do(b, 'pip'); this.gem(); } }
    else if (p === 'kylling') this.do(a, 'pip');
    else if (p === 'busk') { this.do(a, 'rasl'); a.lit = true; a.onT = 1.6; }
    else if (p === 'trae') { this.do(a, 'rasl'); if (this.antal('ord:aeble') < 4) { const s = this.size(a); this.ny('ord:aeble', a.x + rand(80, -80) * s, a.y - 150 * s, 0.62, a.y + 14 * s); } }
    else if (p === 'gynge') { a.wobV = 6; sfx.whoosh(); } else if (p === 'trampolin') { this.do(a, 'bump'); for (const r of a.load) if (r) this.do(r, 'salto'); }
    else if (p === 'blomster') this.do(a, 'gro'); else if (p === 'lys') this.do(a, 'glimt'); else this.do(a, 'ryst');
  }
  /** Det, hun selv har lavet, svarer hver på sin måde. */
  private tapMade(a: Ting) {
    const m = a.M!, w = m.k === 'skilt' ? WORDS.find((x) => spell(x).toUpperCase() === m.text) : undefined;
    if (m.k === 'glas' || m.k === 'signal') { this.do(a, 'lys'); if (m.k === 'signal' && a.lit && !this.nat) { const o = this.naer(a, 500, (b) => b.alive && !b.busy); if (o) void this.wait(0.6).then(() => this.do(o, 'vink')); } }
    else if (m.k === 'sten') { this.do(a, 'glad'); this.do(a, 'bump'); for (const b of a.load) if (b) this.do(b, 'salto'); } else if (m.k === 'ballon' && a.on) { this.do(a, 'glad'); a.wobV = 6; sfx.boing(); }
    else { this.do(a, 'glad:' + (m.k === 'kurv' ? 'kat' : m.k === 'is' ? 'is' : m.k === 'ballon' ? 'ballon' : 'stjerne')); a.node.poke(6); if (w) void this.wait(0.3).then(() => void say(word(w))); if (m.k === 'foto') fx.hearts(a.x, a.node.y - a.h * this.size(a), 5); }
  }
  naer(a: Ting, r: number, ok: (b: Ting) => boolean) { let best: Ting | null = null, bd = r; for (const b of this.ting) if (b !== a && !b.S && !b.held && !this.gemt(b) && ok(b)) { const d = Math.hypot(b.x - a.x, (b.y - a.y) * 1.3); if (d < bd) { bd = d; best = b; } } return best; }
  /** Rytteren er oppe: en lille tur og hjem igen. Med vinger går turen gennem luften. */
  private ride(p: Ting) {
    if (p.on) return this.do(p, 'hop'); const { x, y } = { x: p.hx, y: p.hy }, d = x > this.camX + this.w / 2 ? -1 : 1, X = (v: number) => clamp(v, 130, this.W - 130), L = this.h - 30; p.back = p.flip; p.tour = true;
    this.do(p, 'rid');
    if (p.wings || p.spec?.wings) { p.pace = 330; p.route = [{ x: X(x + d * 170), y: this.gy * 0.86 }, { x: X(x + d * 420), y: this.high(p, 0.6) }, { x: X(x + d * 250), y: this.high(p, 0.46) }, { x: X(x - d * 140), y: this.high(p, 0.62) }, { x: X(x - d * 100), y: this.gy }, { x, y }]; this.do(p, 'fart'); }
    else { p.pace = 215; p.route = [{ x: X(x + d * 250), y: clamp(y - 26, this.gy + 26, L) }, { x: X(x + d * 330), y: clamp(y + 22, this.gy + 26, L) }, { x: X(x - d * 90), y: clamp(y + 12, this.gy + 26, L) }, { x, y }]; }
  }
  /** Flyvehøjde som andel af horisonten, men aldrig højere, end at hovedet (og rytterens) er med i billedet. */
  private high(a: Ting, f: number) { return Math.max(this.gy * f, (a.h + (a.load[0] ? 105 : 0)) * a.s * this.depth(this.gy) + 12); }
  /** Superhelteloop. */
  loop(a: Ting) { const { hx: x, hy: y } = a, X = (v: number) => clamp(v, 110, this.W - 110), d = x > this.camX + this.w / 2 ? -1 : 1; a.back = a.flip; a.tour = true; a.pace = 520; a.route = [{ x: X(x + d * 120), y: this.gy * 0.8 }, { x: X(x + d * 330), y: this.high(a, 0.4) }, { x: X(x + d * 120), y: this.high(a, 0.34) }, { x: X(x - d * 60), y: Math.min(y, this.gy * 0.9) }, { x, y }]; this.do(a, 'fart'); }

  // ---- Mad ----
  mouthAt(a: Ting) { const k = a.on ? a.node.scale : this.size(a); return { x: a.x + (a.pony ? 78 * (a.flip ? -1 : 1) * k : 0), y: a.node.y - a.h * k * 0.54 }; }
  private eat(a: Ting, food: string) {
    const m = this.mouthAt(a), py = food === 'kage' || food === 'gulerod'; a.yum = 1.1; a.happy = 2.8; sfx.munch(); this.oensker.spist(a, food);
    let bites = 0; const bite: [number, number][] = [[44, -30], [-40, -34], [38, 34], [-34, 38]];
    const n = this.add((g) => { g.save(); g.beginPath(); g.rect(-80, -80, 160, 160); for (let i = 0; i < bites; i++) { g.moveTo(...bite[i]); g.arc(bite[i][0], bite[i][1], 34, 0, TAU, true); } g.clip('evenodd'); if (py) { g.translate(0, 62); mini(g, 'pynt:' + food, 120); } else sticker(g, food as WordId); g.restore(); }, { x: m.x, y: m.y + 8, z: 690, scale: 0.5 });
    const crumbs = () => { for (let i = 0; i < 5; i++) fx.emit({ x: m.x + rand(26, -26), y: m.y + 14, vx: rand(70, -70), vy: rand(-30, -130), g: 600, life: 0.6, size: rand(11, 6), color: food === 'kage' ? '#ffb3cc' : food === 'gulerod' ? '#ff9a4d' : pick(['#ffe2ad', '#fff6e6']), kind: 'dot' }); };
    void (async () => { for (let i = 0; i < 3; i++) { await this.wait(0.2); bites++; n.poke(4); crumbs(); } await this.tween(n, { scale: 0 }, 0.16); n.dead = true; sfx.gulp(); fx.hearts(a.x, a.node.y - a.h * a.node.scale, 3); })();
  }

  // ---- Hemmelige samspil ----
  /** Når noget slippes, ser det sig om efter naboer, det kan lave noget sjovt med. */
  private meet(a: Ting) {
    const R = 190 * Math.max(0.8, this.depth(a.y)), all = this.ting.filter((b) => b !== a && !b.S && !b.on && Math.hypot(b.x - a.x, (b.y - a.y) * 1.25) < R).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y));
    const pair = (p: string[], q: string[]): [Ting, Ting] | null => { for (const b of all) { if (p.includes(a.ref) && q.includes(b.ref)) return [a, b]; if (q.includes(a.ref) && p.includes(b.ref)) return [b, a]; } return null; }; let m: [Ting, Ting] | null;
    if ((m = pair(['fig:blomsterfe', 'fig:stjernefe'], ['ord:blomst', 'pynt:busk', 'pynt:blomster', 'pynt:trae', 'ord:krukke']))) return this.do(m[0], 'gro');
    if ((m = pair(['fig:drage'], ['ord:baal', 'pynt:kage', 'ord:lanterne'])) && !m[1].lit) { this.do(m[0], 'tap:hop'); const b = m[1]; void this.wait(0.35).then(() => this.do(b, 'taend')); return; }
    if ((m = pair(['fig:prinsesse', 'fig:prins', 'fig:elin'], ['fig:froe']))) { const [p, f] = m; this.do(p, 'hjerte'); void this.wait(0.5).then(() => { this.do(f, 'kys'); if (!f.on) this.krone(f); }); return; }
    if ((m = pair(['fig:superpige', 'fig:superdreng', 'fig:superkat', 'fig:superkanin', 'fig:superbamse', 'fig:superpony'], ['ord:hus', 'pynt:telt', 'pynt:trae', 'ord:bro'])) && !m[0].on) return this.loop(m[0]);
    if ((m = pair(['fig:spoegelse'], all.concat(a).filter((b) => b.folk && b.id !== 'dryp').map((b) => b.ref)))) { const o = m[1]; this.do(m[0], 'tap:vink'); void this.wait(0.7).then(() => this.do(o, 'gys')); return; }
    if ((m = pair(['fig:hund', 'fig:killing', 'fig:superkat', 'fig:elin', 'fig:sael'], ['pynt:bold']))) { const [d, b] = m; this.do(d, 'hop'); void this.wait(0.35).then(() => this.do(b, 'spark:' + (b.x > d.x ? 1 : -1) * 360)); return; }
    if ((m = pair(['fig:elin'], ['fig:guli', 'fig:pony']))) { this.do(m[0], 'hjerte'); this.do(m[1], 'hjerte'); return; }
    if (a.alive) { const b = all.find((o) => o.alive && !o.busy); if (b) this.greet(a, b); }
  }
  private greet(a: Ting, b: Ting) { a.mate = b; b.mate = a; a.mateT = b.mateT = 3; const love = Math.random() < 0.5; void this.wait(0.15).then(() => this.do(a, love ? 'hjerte' : 'vink')); void this.wait(0.5).then(() => { if (!b.held) this.do(b, love ? 'hop' : 'vink'); }); }
  private freeze(x: number, y: number) {
    const c = this.ice; c.on = true; c.x = x; c.y = y; sfx.ice(); sfx.magic(); if (c.m) return;
    const m = (c.m = document.createElement('canvas')), k = 2.5; m.width = Math.ceil(this.W / k); m.height = Math.ceil(this.h / k); const g = m.getContext('2d')!; g.fillStyle = '#eef8ff';
    for (let j = Math.floor((this.gy - 30) / k); j < m.height; j++) for (let i = 0, on = -1; i <= m.width; i++) { const v = i < m.width && isWater(this.view, i * k, j * k, this.w, this.h); if (v && on < 0) on = i; else if (!v && on >= 0) { g.fillRect(on, j, i - on, 1); on = -1; } }
    // Blanke striber og fine revner, så det ligner is
    g.globalCompositeOperation = 'source-atop'; const r = seeded(6); for (let i = 0; i < 90; i++) { const px = r() * m.width, py = r() * m.height, l = 10 + r() * 26; line(g, i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(140,190,235,.55)', i % 3 ? 2.5 : 1, (q) => { q.moveTo(px, py); q.lineTo(px + l, py - l * 0.35); }); }
  }
  /** Vedvarende samspil, der ses efter et par gange i sekundet. */
  private look_() {
    const dryp = this.has('fig:dryp'), sun = this.has('ord:sol');
    if (dryp && !dryp.busy && sun && dist(sun.x, sun.y - 60, dryp.x, dryp.node.y - 100) < 230) { const first = !dryp.yum && dryp.calm < 900; this.do(dryp, 'smelt' + (first && !speaking ? ':1' : '')); dryp.calm = 1000; }
    const rim = this.has('fig:rim') ?? this.has('fig:ispony'), cold = !!rim && !rim.held && !rim.fall && !rim.glid && !rim.on?.S && [[0, 0], [-90, 0], [90, 0], [0, 50], [0, -40]].some(([x, y]) => isWater(this.view, rim.x + x, rim.y + y, this.w, this.h));
    if (cold && !this.ice.on) this.do(rim!, 'frys'); else if (!cold && this.ice.on) { const a = rim ?? this.ting.find((o) => !o.S); if (a) this.do(a, 'toe'); else this.ice.on = false; }
    for (const a of this.ting) if (a.alive && !a.on && !a.held && !a.fall && !a.fly && !a.glid && !a.route.length) { const v = this.wet(a.x, a.y); if (v !== a.water) { a.water = v; if (v) this.do(a, 'plask'); else this.do(a, 'land'); } }
    this.ryd();
  }

  // ---- Fingre ----
  /** Er tingen skjult bag en lukket dør? */
  private gemt(a: Ting) { const h = a.on; return !!h?.S && !!h.S.seats![a.slot]?.inde && !!h.S.doer && h.v < 0.5; }
  private hit(x: number, y: number, pad: number) {
    const l = this.ting.filter((a) => !a.S && !this.gemt(a)).sort((a, b) => b.node.z - a.node.z); let best: Ting | null = null, bd = pad;
    for (const a of l) {
      const k = a.on ? a.node.scale : this.size(a), w = (a.w / 2) * k, t = a.node.y - a.h * k, dx = Math.max(0, Math.abs(x - a.node.x) - w), dy = Math.max(0, t - y, y - a.node.y - 6), d = Math.hypot(dx, dy);
      if (d === 0 && pad === 0) return a; if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  /** Er (x, y) i stedets trykfelt med m ekstra hele vejen rundt? */
  private felt(a: Ting, x: number, y: number, m = 0) { const q = a.S?.hit; if (!q) return false; const [sx, sy] = a.S!.skred?.(a) ?? [0, 0], dx = (x - a.node.x) * (a.flip ? -1 : 1) - sx, dy = y - a.node.y - sy; return dx > q[0] - m && dx < q[2] + m && dy > q[1] - m && dy < q[3] + m; }
  /** Stedet i kulissen under fingeren. */
  private stedVed(x: number, y: number) { let best: Ting | null = null; for (const a of this.ting) if (this.felt(a, x, y) && (!best || a.node.z > best.node.z)) best = a; return best; }
  rawDown(id: number, x: number, y: number) {
    if (this.kino || this.modal.length || this.count) return true;
    if (this.skuffe.down(id, x - this.camX, y)) return true;
    let a = this.hit(x, y, 0);
    // Finger nummer to på (eller lige ved) en ting, der holdes: stræk, gør mindre, eller drej om
    if (!this.pinch) for (const g of this.grips.values()) { const k = g.a.node.scale; if (a === g.a || ((!a || a.on === g.a) && dist(x, y, g.a.x, g.a.node.y - g.a.h * k * 0.5) < 130 + g.a.h * k * 0.5)) { this.hold(id, g.a, x, y); this.pinch = { a: g.a, d: Math.max(50, dist(x, y, g.px, g.py)), ang: Math.atan2(y - g.py, x - g.px), s: g.a.s }; g.far = true; return true; } }
    a ??= this.hit(x, y, 16); const s = a ? null : this.stedVed(x, y); if (!a && !s) a = this.hit(x, y, 34);
    if (a && !a.held && !a.glid) { this.hold(id, a, x, y); return true; }
    const f = s && s.S!.grab ? s.S!.grab(this, s, (x - s.node.x) * (s.flip ? -1 : 1), y - s.node.y) : null; if (f) { this.pull(id, f, x, y); return true; }
    if (this.pan) { if (s) this.trykSted(s, x, y); else this.poke(x, y); return true; }
    const sx = x - this.camX; this.pan = { id, sx, sy: y, x: sx, lx: sx, from: this.cam, v: 0, far: false, s }; if (!s || s !== this.follow) this.follow = null; this.goal = null; this.camV = 0; if (s?.S!.rub) { s.slot = -1; this.trykSted(s, x, y); }
    return true;
  }
  private trykSted(s: Ting, x: number, y: number) { this.select(null); s.S!.tap(this, s, (x - s.node.x) * (s.flip ? -1 : 1), y - s.node.y); this.gem(); }
  private hold(id: number, a: Ting, x: number, y: number, fresh = false) {
    const k = a.node.scale || 1; this.grips.set(id, { id, a, px: x, py: y, qx: x - this.camX, ox: (a.node.x - x) / k, oy: (a.node.y - y) / k, sx: x, sy: y, t: 0, far: fresh, vx: 0, vy: 0, lx: x, ly: y, fresh, kant: 0 });
    this.follow = null; a.node.poke(-2); a.calm = 0; if (fresh) sfx.pick();
  }
  private poke(x: number, y: number) {
    this.select(null);
    if (y > this.gy) { if (this.wet(x, y)) { sfx.splash(); for (let i = 0; i < 5; i++) fx.emit({ x, y, vx: rand(80, -80), vy: rand(-90, -200), g: 700, life: 0.5, kind: 'drop', size: 11, color: '#dff5ff' }); } else { sfx.tick(); fx.puff(x, y, this.sne > 0.4 ? '#ffffff' : light('#cfe8a8', 0.3), 3); } }
    else { sfx.tick(); fx.sparkle(x, y, this.nat ? '#fff3b0' : '#ffffff', 5, 130); }
  }
  rawMove(id: number, x: number, y: number) {
    const sx = x - this.camX; if (this.skuffe.move(id, sx, y)) return;
    const p = this.pan; if (p?.id === id) {
      p.x = sx; if (p.s?.S!.rub) { const q = p.s.S!.hit!, dx = x - p.s.node.x, dy = y - p.s.node.y; if (dx > q[0] - 20 && dx < q[2] + 20 && dy > q[1] - 20 && dy < q[3] + 20) p.s.S!.rub(this, p.s, dx, dy); p.far = true; return; }
      if (!p.far && Math.abs(sx - p.sx) > 14) { p.far = true; p.from += sx - p.sx; } return;
    }
    const g = this.grips.get(id); if (g) { g.px = x; g.qx = sx; g.py = y; if (!g.far && Math.hypot(x - g.sx, y - g.sy) > 16) { g.far = true; this.picked(g.a); } return; }
    const s = this.sol; if (s && (s.id ?? id) === id) { if (s.id === null) { s.id = id; s.y0 = y; } if (Math.abs(y - s.y0) > 18) s.far = true; if (s.far) this.ned = clamp((y - s.y0) / (this.gy - 130)); }
  }
  private picked(a: Ting) { a.held = true; this.select(null); a.route = []; a.tour = false; a.glid = false; a.rail = []; a.railEnd = null; a.asleep = false; a.fall = ''; a.vx = 0; a.act = ''; if (a.on) { const h = a.on; this.unmount(a); if ((a.id === 'ballon' || a.M?.k === 'ballon') && h.fly && !h.wings) this.land(h); } this.oensker.loeftet(a); sfx.pick(); }
  rawUp(id: number) {
    if (this.skuffe.up(id)) return;
    const p = this.pan; if (p?.id === id) { this.pan = null; if (!p.far) { const x = p.sx + this.camX; if (p.s) { if (!p.s.S!.rub) this.trykSted(p.s, x, p.sy); } else this.poke(x, p.sy); } else if (!p.s?.S!.rub) this.camV = clamp(p.v, -2600, 2600); return; }
    const s = this.sol; if (s && (s.id === id || s.id === null)) { this.sol = null; if (s.far) { if (this.ned > 0.42) this.sky(this.time === 'nat' ? 'dag' : 'nat'); this.solBtn.enabled = false; this.solOff = this.t + 0.08; } } // slippet efter et træk er ikke også et tryk
    const g = this.grips.get(id); if (!g) return; this.grips.delete(id); const a = g.a;
    if (this.pinch?.a === a) { this.pinch = null; for (const o of this.grips.values()) if (o.a === a) { const k = a.node.scale; o.ox = (a.node.x - o.px) / k; o.oy = (a.node.y - o.py) / k; o.far = true; } this.gem(); return; }
    if (!this.ting.includes(a)) return;
    if (!g.far && !g.fresh) { if (g.t < 0.6) this.tap(a); return; }
    this.slip(a, g);
  }
  /** Sluppet. Målet regnes ud for netop denne ting og finger. */
  private slip(a: Ting, g: Grip) {
    const maal = !g.fresh || g.t > 0.12 ? this.target(a, g) : null; a.held = false; this.maal.delete(a);
    // Tilbage i skuffen
    if (this.skuffe.inBox(g.qx, g.py)) { this.skuffe.jaw = 1.4; this.skuffe.jawY = 1; sfx.munch(); this.do(a, 'pop'); this.drop(a); return; }
    // Kun et skilt, der er helt åbent, tager imod. Ellers lander vennen bare
    const s = this.skilte.find((o) => o.aab >= 1 && this.over(o, a, g)); if (s && !this.rec) return this.rejs(s, a);
    if (maal instanceof Ting) { this.do(maal, 'spis:' + a.id); this.drop(a); return; }
    if (maal && !maal.h.load[maal.i]) { this.mount(a, maal.h, maal.i); this.pose(a); this.seated(a, maal.h, maal.i); this.gem(); return; }
    a.x = clamp(a.x, 24, this.W - 24); a.y = Math.min(a.y, this.h - 8); this.uncover(a); a.hx = a.x;
    if (a.is('bold', 'snebold')) { a.vx = clamp(g.vx, -900, 900); a.vl = clamp(-g.vy, -200, 700); }
    this.land(a); this.gem();
    // Dækkede skuffen for tingen, bliver den nede, så barnet kan se, hvor den står
    if (this.skuffe.open && a.y > this.skuffe.fri + 40) this.skuffe.open = false;
  }
  /** Intet må ende gemt bag skiltene eller knapperne foroven, for så kan det ikke gribes igen. */
  private uncover(a: Ting) {
    const half = a.h * this.size(a) * 0.5; if (a.floats) a.y = Math.max(a.y, 158 + half);
    for (const { n, d } of this.skilte) if (Math.abs(a.x - n.x) < 84 && Math.abs(a.y - half - n.y) < 90) a.x = n.x - d * 116;
  }
  /** Find et sted at lande ud fra, hvor den er. */
  land(a: Ting) {
    a.hx = a.x; a.hy = a.y;
    if (a.y < this.gy - 4) {
      if (a.floats) { a.lift = 0; return this.meet(a); }
      const l = this.ledge(a.x, a.y); if (l) { a.y = a.hy = l.y; a.fly = a.water = false; a.lift = 0; this.do(a, 'land'); return this.meet(a); }
      if (a.wings || this.lifted(a)) { a.y = a.hy = Math.max(a.y, 120 + a.h * this.size(a) * 0.5); a.fly = true; a.lift = 0; sfx.whoosh(); return this.meet(a); }
      a.fly = false; const u = clamp(1 - a.y / this.gy); a.to = this.below(a.x, a.y)?.y ?? Math.min(this.gy + 34 + u * 70 + (a.seed % 5) * 9, this.skuffe.fri); a.fall = a.alive ? (a.pony || a.folk ? 'skaerm' : 'boble') : 'plop'; a.vy = a.alive ? 60 : 0; a.lift = 0; a.hy = a.to;
      if (a.alive) sfx.whoosh(); return;
    }
    a.fly = false; const v = a.alive && this.wet(a.x, a.y); a.water = v;
    if (v) { a.lift = 0; this.do(a, 'plask'); } else if (a.floats && a.kind === 'ord') { a.lift = 0; a.node.poke(4); sfx.snap(); } else if (a.lift < 4) this.do(a, 'land');
    this.meet(a);
  }
  private seated(a: Ting, h: Ting, i: number) {
    a.happy = 3; if (h.S) { sfx.snap(); this.oensker.sat(a, h); return h.S.seated?.(this, h, a, i); }
    const k = h.slots[i].k;
    if (k === 'ryg') { sfx.snap(); void this.wait(0.35).then(() => { if (a.on === h && !h.route.length && !h.held) this.ride(h); }); }
    else if (k === 'hoved' || k === 'hals') { this.do(h, 'glimt'); h.happy = 3; this.oensker.sat(a, h); void this.wait(0.2).then(() => this.do(h, 'snur')); }
    else if (k === 'snor') { this.do(h, 'fart'); if (h.on) return; h.fly = true; h.water = false; const y = this.gy * 0.92 - (h.seed % 4) * 14; if (h.y > this.gy - 20) { h.tour = false; h.pace = 150; h.route = [{ x: h.x, y }]; h.hy = y; } else h.hy = h.y; }
    else if (h.is('gynge')) { h.wobV = 7; sfx.giggle(); } else if (h.is('trampolin')) this.do(h, 'bump'); else { this.do(a, 'hop'); if (h.M) this.do(h, 'glad'); }
  }

  // ---- Skiltene til naboerne ----
  private over(s: Skilt, a: Ting, g: Grip) { const m = this.maal.get(a); if (m && !(m instanceof Ting) && m.h.S && s.aab <= 0) return dist(g.px, g.py, s.n.x, s.n.y) < 52; /* et sæde lige ved siden af går forud */ return dist(g.px, g.py, s.n.x, s.n.y) < 104 || dist(a.node.x, a.node.y - a.h * a.node.scale * 0.5, s.n.x, s.n.y) < 84; }
  /** Vennen skal holdes over skiltet, mens det vokser og åbner sig. Bare at komme forbi er ikke nok. */
  private stepSkilte(dt: number) {
    for (const s of this.skilte) {
      const g = this.rec ? undefined : [...this.grips.values()].find((o) => o.far && (o.a.alive || !!o.a.M) && this.over(s, o.a, o)), v = s.aab; s.aab = clamp(s.aab + (g ? dt / 0.6 : -dt * 3.4)); s.n.z = s.aab > 0 ? 560 : 300;
      if (v < 1 && s.aab >= 1) { sfx.magic(); s.n.poke(6); g!.a.happy = 3; } else if (g && v < 1 && Math.floor(v * 4) !== Math.floor(s.aab * 4)) tone(440 + s.aab * 500, { dur: 0.09, vol: 0.14 });
    }
  }
  private rejs(s: Skilt, a?: Ting) {
    const r = store.rooms[s.e]; sidst[s.e] = s.d > 0 ? 0 : this.W - this.w; s.n.poke(9);
    if (a) { sfx.magic(); this.drop(a); if (r) r.items = r.items.filter((i) => i.ref !== a.ref); this.persist(); }
    go(nav.room(s.e, a?.ref), s.n.x - this.camX, s.n.y, TINT[s.e]);
  }

  /** Hvor ville tingen lande lige nu? En plads (rytter, hat, ballon, gynge, kulissens steder) eller en sulten mund. */
  private target(a: Ting, g: Grip): Maal | null {
    const k = a.node.scale, cx = a.node.x, cy = a.node.y - a.h * k * 0.5; let best: Maal | null = null, bd = Infinity;
    const food = (a.kind === 'ord' && a.id in FOOD) || a.is('kage', 'gulerod');
    for (const h of this.ting) {
      if (h === a || h.held || h.on === a || h.fall || h.glid || this.gemt(h)) continue;
      if (food && h.alive && !(a.is('kage') && h.pony)) { const m = this.mouthAt(h), d = dist(cx, cy, m.x, m.y); if (d < 96 * Math.max(0.8, h.node.scale) && d < bd) { bd = d; best = h; } if (d < 240) h.glow = 1; continue; }
      if (h.S) {
        const s0 = h.S.seats?.[0], op = !!s0?.staa && !s0.inde; // står man oven på noget, er det fødderne, der sigter
        if (!a.alive || !s0 || !(this.felt(h, g.px, g.py, 26) || this.felt(h, cx, cy, 10) || (op && this.felt(h, cx, a.node.y, 10)))) continue; h.glow = 1;
        if (h.S.doer) { if (!h.lit) { this.do(h, 'aabn'); continue; } if (h.v < 0.5) continue; }
      }
      h.slots.forEach((s, i) => { if (h.load[i] || !a.fits(s.k) || (h.on && s.k !== 'hoved' && s.k !== 'hals')) return; const p = this.seat(h, i), d = Math.min(dist(cx, a.node.y, p.x, p.y), dist(cx, cy, p.x, p.y)), r = h.S ? 1e4 : (s.k === 'ryg' || s.k === 'sæde' ? 86 : 74) * Math.max(0.8, h.node.scale), e = h.S ? d + 40 : d; if (d < r && e < bd) { bd = e; best = { h, i, x: p.x, y: p.y }; } });
    }
    return best;
  }
  private stepGrips(dt: number) {
    let any = false, inBox = false, skub = 0;
    if (this.pinch) {
      const [p, q] = [...this.grips.values()].filter((g) => g.a === this.pinch!.a);
      if (p && q) {
        const P = this.pinch, a = P.a, d = dist(p.px, p.py, q.px, q.py), ang = Math.atan2(q.py - p.py, q.px - p.px); a.s = clamp((P.s * d) / P.d, 0.5, 2);
        if (Math.cos(ang - P.ang) < -0.25) { P.ang = ang; a.flip = !a.flip; a.node.poke(6); sfx.whoosh(); }
        a.wobV = 0;
      } else this.pinch = null;
    }
    const seen = new Set<Ting>();
    for (const g of [...this.grips.values()]) {
      const a = g.a; if (!this.ting.includes(a)) { this.grips.delete(g.id); this.maal.delete(a); continue; }
      g.px = g.qx + this.camX; g.t += dt; const kv = 1 - Math.exp(-18 * dt); g.vx = lerp(g.vx, (g.px - g.lx) / Math.max(dt, 0.004), kv); g.vy = lerp(g.vy, (g.py - g.ly) / Math.max(dt, 0.004), kv); g.lx = g.px; g.ly = g.py;
      if (!g.far || seen.has(a)) continue; seen.add(a); any = true; a.held = true;
      const two = this.pinch?.a === a ? [...this.grips.values()].filter((o) => o.a === a) : [g], px = two.reduce((s, o) => s + o.px, 0) / two.length, py = two.reduce((s, o) => s + o.py, 0) / two.length;
      // Ved skærmens kant ruller rummet videre, så vennen kan bæres over i den anden ende
      const e0 = g.qx < 104 ? g.qx - 104 : g.qx > this.w - 104 ? g.qx - this.w + 104 : 0, boks = this.skuffe.inBox(g.qx, g.py) || (g.qx > this.w - 220 && g.py > this.h - 170); g.kant = e0 && !boks && two.length < 2 ? g.kant + dt : 0; if (g.kant > 0.22) skub = clamp(e0 / 90, -1, 1);
      const k = this.size(a), up = 26, soft = Math.exp(-7 * g.t), ox = g.fresh || two.length > 1 ? 0 : g.ox, oy = g.fresh || two.length > 1 ? a.h * 0.45 : g.oy;
      let tx = px + ox * k, ty = py + oy * k - 16 * (1 - soft);
      const t = !g.fresh || g.t > 0.12 ? this.target(a, g) : null, was = this.maal.get(a), to = t instanceof Ting ? t : t?.h, fra = was instanceof Ting ? was : was?.h;
      if (t) { this.maal.set(a, t); if (!(t instanceof Ting)) { const m = t.h.S ? 0.3 : 0.45; tx = lerp(tx, t.x, m); ty = lerp(ty, t.y, m); } if (to !== fra) { if (!to!.S) to!.node.poke(4); sfx.tick(); } } else this.maal.delete(a);
      const e = 1 - Math.exp(-28 * dt), vx = (tx - a.x) * e; a.x += vx; const fy = a.y - a.lift + (ty - (a.y - a.lift)) * e; a.lift = fy + up > this.gy && !a.floats ? up : 0; a.y = fy + a.lift;
      a.rot = lerp(a.rot, clamp(vx * 0.014, -0.35, 0.35), 1 - Math.exp(-10 * dt)); a.calm = 0; a.vl = 0; a.fly = a.alive && a.y < this.gy; a.water = false;
      if (this.skuffe.inBox(g.qx, g.py)) inBox = true;
      if (a.is('blomsterfe', 'stjernefe', 'enhjoerning', 'stjerne') && Math.hypot(vx, g.vy * dt) > 3 && Math.random() < 0.5) fx.emit({ x: a.x + rand(30, -30), y: a.node.y - a.h * 0.4, vy: 40, g: 90, life: 0.8, kind: 'star', size: rand(16, 8), color: pick(['#ffe27a', '#ffb3d9', '#c9b8ff']) });
      if (a.is('rim', 'ispony') && Math.random() < 0.25) fx.emit({ x: a.x + rand(40, -40), y: a.node.y - rand(a.h * 0.7), vy: 50, life: 1, kind: 'snow', size: rand(10, 5), color: '#ffffff' });
    }
    this.skub = lerp(this.skub, skub * 560, 1 - Math.exp(-7 * dt)); this.skuffe.step(dt, any, inBox);
  }

  // ---- Kameraet ----
  private stepCam(dt: number) {
    const max = this.W - this.w, p = this.pan, soft = (v: number) => (v < 0 ? -64 * (1 - Math.exp(v / 180)) : v > max ? max + 64 * (1 - Math.exp((max - v) / 180)) : v);
    if (p) { p.v = lerp(p.v, (p.lx - p.x) / Math.max(dt, 0.004), 1 - Math.exp(-16 * dt)); p.lx = p.x; }
    const f = this.follow; if (f) { if (f.route.length || f.glid) this.followT = 0; else if ((this.followT += dt) > 1) this.follow = null; this.goal = clamp(f.x + (f.flip ? -1 : 1) * this.w * 0.06 - this.w / 2, 0, max); }
    if (p?.far && !p.s?.S!.rub) { this.cam = soft(p.from - (p.x - p.sx)); this.camV = 0; this.goal = null; }
    else if (Math.abs(this.skub) > 4) { this.cam = clamp(this.cam + this.skub * dt, 0, max); this.goal = null; this.camV = 0; }
    else {
      const ude = this.cam < 0 || this.cam > max, out = this.cam < 0 ? 0 : this.cam > max ? max : this.goal;
      if (out !== null) { const w = ude ? 14 : f ? 3.4 : 4.6; for (let left = dt; left > 0; left -= 1 / 90) { const d = Math.min(left, 1 / 90); this.camV += ((out - this.cam) * w * w - this.camV * 2 * w) * d; this.cam += this.camV * d; } if (!f && Math.abs(out - this.cam) < 0.4 && Math.abs(this.camV) < 6) { this.cam = out; this.camV = 0; this.goal = null; } }
      else if (this.camV) { this.cam += this.camV * dt; this.camV *= Math.exp(-3.2 * dt); if (Math.abs(this.camV) < 8) this.camV = 0; }
    }
    this.setCam(this.cam);
  }
  /** Hele billedpunkter, så billedet står skarpt. */
  setCam(v: number) { this.cam = v; this.camX = Math.round(v * quality) / quality; for (const [n, x] of this.hudn) n.x = this.camX + x; }

  // ---- Skuffen ----
  /** Er vennen allerede i rummet? Hver ven (og hver ting, hun selv har lavet) findes kun én gang. */
  taken(ref: string) { return !/^(ord|pynt)/.test(ref) && !!this.has(ref); }
  /** Op af skuffen (eller af jorden) og lige op i hånden. x er i verdenen. */
  pull(id: number, ref: string, x: number, y: number) {
    if (this.taken(ref)) return this.here(ref);
    if (this.ting.length >= 78) { sfx.no(); return; }
    const a = this.put({ ref, x, y: y + 60, s: 1, flip: false }); this.enter_(a); a.held = true; a.node.scale = 0.5; this.hold(id, a, x, y, true); a.happy = 1.2; this.ghost = -1;
    if (store.fresh.includes(a.id as FigId)) { store.fresh = store.fresh.filter((f) => f !== a.id); }
  }
  private here(ref: string) { const a = this.has(ref)!; if (!this.seen(a.x, -90)) this.se(a.x); if (a.on?.S?.doer && !a.on.lit) this.do(a.on, 'aabn'); if (a.asleep) a.asleep = false; this.do(a, 'tap:hop'); fx.sparkle(a.x, a.node.y - a.h * 0.6, '#ffd75e', 10, 200); }
  /** Et tryk i skuffen: vennen hopper selv op i billedet. */
  hopOp(ref: string, sx: number) {
    if (this.taken(ref)) return this.here(ref); if (this.ting.length >= 78) { sfx.no(); return; } this.ghost = -1;
    const spot = this.free(ref), a = this.put({ ref, x: sx + this.camX, y: this.h - 20, s: 1, flip: false }); this.enter_(a); sfx.boing();
    const y = a.P?.sky || a.M?.k === 'ballon' ? rand(this.gy * 0.72, 220) : spot.y; a.held = true;
    const o = { p: 0 }, x0 = a.x, y0 = a.y; void this.tween(o, { p: 1 }, 0.55, ease.inOut).then(() => { a.node.update = undefined; if (!this.ting.includes(a)) return; a.held = false; a.x = spot.x; a.y = y; a.lift = 0; this.land(a); this.gem(); });
    a.node.update = () => { a.x = lerp(x0, spot.x, o.p); a.y = lerp(y0, y, o.p); a.lift = Math.sin(o.p * Math.PI) * 170; };
  }

  // ---- Livet i rummet ----
  update(dt: number) {
    this.pressed = lerp(this.pressed, dt, 0.04);
    if (this.kino) { this.kino.step(dt); this.stepSky(dt); this.fliser.step(this.keys(), clamp(this.camX, 0, this.W - this.w), false); return; }
    this.stepCam(dt); this.stepGrips(dt); this.stepSkilte(dt); this.stepSky(dt); this.fliser.step(this.keys(), clamp(this.camX, 0, this.W - this.w), Math.abs(this.camV) < 900);
    if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.persist();
    this.band(dt); this.ambient(dt); this.reol.step();
    if ((this.scan -= dt) < 0) { this.scan = 0.5; if (!this.count) this.look_(); }
    for (const a of [...this.ting]) if (this.ting.includes(a)) this.live_(a, dt);
    for (const a of this.ting) if (!a.on) this.pose(a); for (const a of this.ting) if (a.on && !a.on.on) this.pose(a); for (const a of this.ting) if (a.on?.on) this.pose(a);
    for (const s of this.sprout) s.t += dt; if (this.sprout.length && this.sprout[0].t > 26) this.sprout.shift();
    this.oensker.step(dt); this.stepTools(dt); this.stepRec(dt); this.stepUi(dt);
  }
  private keys() { return ens(this.fra, this.til) ? [this.vkey(this.fra)] : [this.vkey(this.fra), this.vkey(this.til)]; }
  private stepUi(dt: number) {
    const hide = this.optager; for (const n of this.ui) { n.alpha = lerp(n.alpha, hide ? 0 : 1, 1 - Math.exp(-10 * dt)); n.enabled = !hide; }
    this.solBtn.enabled = !this.count && this.t > this.solOff; this.solBtn.y = 84 + this.ned * (this.gy - 130);
    this.recBtn.enabled = this.skyBtn.enabled = !this.count; this.recBtn.scale = this.rec ? 1.1 : this.asked && this.idle < 30 ? 1 + Math.sin(this.t * 4) * 0.05 : 1;
    if (this.hudn.some(([n]) => n.dead)) this.hudn = this.hudn.filter(([n]) => !n.dead);
    // Tomt rum: hånden viser, hvordan man trækker en ven ind. Senere en venlig invitation til at lave film.
    if (!this.ting.some((a) => !a.S) && this.idle > 5 && this.ghost < 0 && this.skuffe.open && !this.modal.length) { this.ghost = 0; this.idle = 0; } if (this.ghost >= 0) { this.ghost += dt / 2.2; if (this.ghost > 1 || this.grips.size) this.ghost = -1; }
    if (!this.asked && !this.reol.l.length && this.t > 40 && this.idle > 7 && this.ting.filter((a) => a.alive).length > 1 && !this.modal.length && !this.rec && !this.oensker.er) { this.asked = true; void say('leg.film'); }
  }
  /** Stedets egne små lyde, langt væk og sjældent. Aldrig under en optagelse. */
  private hum = 5;
  private ambient(dt: number) {
    if ((this.hum -= dt) > 0 || this.rec || this.count || speaking) return; this.hum = rand(13, 6); const n = this.time === 'nat', e = this.env, v = 0.045;
    if (n && e !== 'by' && Math.random() < 0.5) { for (let i = 0; i < 6; i++) tone(4300, { dur: 0.03, vol: v * 0.7, at: i * 0.055 }); return; }
    if (e === 'gaard' || e === 'skov') { const f = rand(2900, 2100); for (let i = 0; i < 3 + Math.floor(rand(3)); i++) tone(f * rand(1.15, 0.9), { to: f * rand(1.4, 1.05), dur: 0.09, vol: v, at: i * 0.13 }); }
    else if (e === 'is') { hiss(500, { to: 900, dur: 2.2, vol: v * 0.9, q: 2 }); bell(1568, v * 0.6, 0.6); bell(2093, v * 0.5, 0.85); }
    else if (e === 'slot') [0, 4, 7, 12, 7].forEach((k, i) => bell(1046 * 2 ** (k / 12), v * 0.7, i * 0.24, 0.8)); else hiss(260, { to: 420, dur: 1.8, vol: v * 1.4, q: 1.2 });
  }
  /** Musikken fra ghettoblasteren: én takt ad gangen, og alle danser. */
  band(dt: number) {
    const m = this.ting.find((a) => a.is('musik') && a.lit); if (!m) return;
    if ((this.beatT -= dt) <= 0) {
      this.beatT += 1.92; const c = [0, 5, 7, 3][this.bar++ % 4], f = (n: number) => 261.63 * 2 ** ((n + c) / 12);
      for (let i = 0; i < 8; i++) { const at = i * 0.24; if (i % 2 === 0) tone(110, { to: 48, dur: 0.14, vol: 0.4, at }); else hiss(5200, { dur: 0.05, vol: 0.13, at }); if (i % 4 === 2) hiss(1800, { dur: 0.12, vol: 0.22, at }); tone(f([-12, -12, 0, -12, -5, -12, 0, -5][i]), { type: 'triangle', dur: 0.2, vol: 0.2, at }); }
      const mel = [[12, 0], [16, 0.24], [19, 0.48], [16, 0.96], [24, 1.2], [19, 1.44]]; for (const [n, at] of mel) bell(f(n - 5), 0.13, at, 0.4);
    }
    for (const a of this.ting) if (a.alive && !a.held && !a.fall && !a.glid && (!a.act || (a.act === 'dans' && a.at > 1.9))) { a.asleep = false; a.route = a.tour ? a.route : []; this.anim(a, 'dans'); if (a.act === 'dans') a.at = 0; }
  }
  private live_(a: Ting, dt: number) {
    if (a.S) { this.turen(a, dt); a.S.step?.(this, a, dt); a.S.live?.(this, a, dt); return; }
    a.calm += dt; a.happy -= dt; a.yum -= dt; a.mateT -= dt; if (a.live) { a.live.age++; if (!this.seen(a.node.x, 200)) { if ((a.off += dt) > (this.trangt ? 0.12 : 1.5)) a.live.free(); } else a.off = 0; }
    a.wobV += (-a.wob * 60 - a.wobV * (a.is('gynge') ? 0.7 : 5)) * dt; a.wob = clamp(a.wob + a.wobV * dt, -1.4, 1.4);
    if (a.onT > 0 && (a.onT -= dt) <= 0) a.lit = false;
    if (a.act) { a.at += dt; if (a.at >= a.ad) a.act = ''; }
    a.open = lerp(a.open, a.yum > 0 ? 0.35 + Math.abs(Math.sin(this.t * 15)) * 0.5 : this.vil(a) ? 1 : a.glow > 0 ? 0.45 : a.act === 'dans' || a.act === 'salto' || (a.glid && !a.bue) ? 0.5 : 0, 1 - Math.exp(-14 * dt)); a.glow = Math.max(0, a.glow - dt * 3);
    if (a.is('sky') && a.lit && Math.random() < 0.7) { const s = a.node.scale; fx.emit({ x: a.x + rand(80, -80) * s, y: a.y - 10, vy: 260, g: 500, life: 1, kind: 'drop', size: 14, color: '#6cc4ef', drag: 1 }); }
    if (a.held) return; if (a.glid) return this.rul(a, dt);
    if (a.on) {
      a.x = a.node.x; a.y = a.node.y; if (a.on.is('trampolin') && !a.on.held && !a.asleep) { a.happy = 1; const p = (this.t * 1.15 + a.slot * 0.5) % 1; a.lift = Math.sin(p * Math.PI) * 95; if (p < dt * 1.3) { a.on.node.poke(2); if (this.selT > 0) sfx.tick(); } } else a.lift = 0;
      if (a.alive && a.on.S?.doer && !a.on.lit && this.time === 'nat' && a.calm > 12) a.asleep = true; return;
    }
    // Fald
    if (a.fall) {
      const soft = a.fall !== 'plop'; a.vy = soft ? lerp(a.vy, a.fall === 'boble' ? 120 : 165, 1 - Math.exp(-3 * dt)) : a.vy + 1900 * dt; a.y += a.vy * dt; if (soft) { a.x = clamp(a.hx + Math.sin(this.t * 1.7 + a.seed) * 16, 20, this.W - 20); a.rot = Math.sin(this.t * 1.7 + a.seed) * 0.08; } else if (a.vx) a.x = clamp(a.x + a.vx * dt, 30, this.W - 30);
      if (a.y >= a.to) { const hard = !soft && a.vy > 420; a.y = a.to; a.hx = a.x; a.hy = a.y; const f = a.fall; a.fall = ''; a.rot = 0; if (!a.is('bold', 'snebold', 'aeg')) a.vx = 0; if (hard) a.vl = a.vy * 0.28; if (f === 'boble' || (f === 'skaerm' && a.folk)) this.do(a, 'pop'); this.land(a); this.gem(); }
      return;
    }
    a.rot = lerp(a.rot, 0, 1 - Math.exp(-9 * dt));
    // Tyngdekraft for det, der er løftet eller hopper
    if (a.lift > 0 || a.vl > 0) { a.vl -= 1900 * dt; a.lift += a.vl * dt; if (a.lift <= 0) { a.lift = 0; const b = a.is('bold') ? 0.72 : 0.22; if (-a.vl > 170) { a.vl *= -b; a.node.poke(a.is('bold') ? 5 : 4); if (a.is('bold')) tone(180, { to: 120, dur: 0.07, vol: 0.25 }); } else a.vl = 0; } }
    if (a.is('bold', 'snebold', 'aeg')) {
      a.x += a.vx * dt; a.spin += (a.vx / 40) * dt; a.vx *= Math.exp(-(a.lift > 1 ? 0.2 : a.is('aeg') ? 2.4 : 1.1) * dt); if (a.x < 40 || a.x > this.W - 40) { a.x = clamp(a.x, 40, this.W - 40); a.vx *= -0.8; sfx.tick(); } if (Math.abs(a.vx) < 6) a.vx = 0; else { a.hx = a.x; this.gem(); }
      if (Math.abs(a.vx) > 90 && a.lift < (a.is('snebold') ? 130 : 60)) { const o = this.naer(a, 74, (b) => b.alive && !b.on && !b.busy); if (o && Math.sign(o.x - a.x) === Math.sign(a.vx)) { if (a.is('snebold')) { this.do(a, 'splat'); this.do(o, 'gys'); void this.wait(0.4).then(() => this.do(o, 'fryd')); return this.drop(a); } if (a.is('bold')) { this.do(o, 'hop'); this.do(a, 'spark:' + Math.round(-Math.sign(a.vx) * Math.min(420, Math.abs(a.vx) + 120))); } } }
      if (a.is('snebold') && a.vx === 0 && a.lift === 0 && a.calm > 25) { this.do(a, 'splat'); this.drop(a); }
      return;
    }
    // Rute: en tur, en flyvetur eller et par skridt
    const to = a.route[0];
    if (to) {
      const d = dist(a.x, a.y, to.x, to.y), sp = Math.min(a.pace, 60 + d * 5) * (a.tour ? 1 : this.depth(a.y)), st = sp * dt; if (d <= st + 1.5) { a.x = to.x; a.y = to.y; a.route.shift(); if (!a.route.length) { a.flip = a.tour || a.pony ? a.back : a.flip; a.tour = false; a.hx = a.x; a.hy = a.y; if (a.fly && !this.aloft(a.x, a.y)) { a.fly = false; this.do(a, 'land'); } } }
      else { const vx = ((to.x - a.x) / d) * st; a.x += vx; a.y += ((to.y - a.y) / d) * st; if ((a.pony || a.is('tog', 'bus')) && Math.abs(vx) > 0.2 * st) a.flip = vx < 0; if (a.tour && a.fly) a.rot = lerp(a.rot, clamp((vx / st) * 0.28, -0.4, 0.4), 1 - Math.exp(-5 * dt)); }
      if (a.tour && a.alive) { a.fly = this.aloft(a.x, a.y); a.happy = 1; if (!a.fly && (a.rest -= dt) < 0) { a.rest = 0.62; this.do(a, 'trin'); } if (a.fly && Math.random() < 0.4) fx.emit({ x: a.x, y: a.node.y - 60, vx: rand(30, -30), vy: 30, g: 60, life: 0.8, kind: 'star', size: rand(15, 8), color: pick(['#ffe27a', '#ffb3d9', '#c9b8ff']) }); }
      if (a.is('tog') && Math.random() < 0.2) fx.puff(a.x, a.node.y - 100, '#ffffff', 1);
      a.walk = lerp(a.walk, a.alive && !a.fly ? 1 : 0, 1 - Math.exp(-12 * dt)); return;
    }
    a.walk = lerp(a.walk, 0, 1 - Math.exp(-12 * dt));
    if (a.fly) a.lift = Math.sin(this.t * 1.9 + a.seed) * 9; else if (a.P?.sky || a.M?.k === 'ballon' || (a.kind === 'ord' && a.y < this.gy - 4 && !this.ledge(a.x, a.y, 5))) a.lift = Math.sin(this.t * 1.1 + a.seed) * 4;
    if (a.is('kylling') && !this.optager && (a.wait -= dt) < 0) { a.wait = rand(9, 4); a.vl = 170; a.flip = !a.flip; if (Math.random() < 0.4) this.do(a, 'pip'); }
    if (!a.alive || this.rec || this.count || this.modal.length) return;
    // Egne idéer: vinke til naboen, gå et par skridt, sove om natten
    if (this.time === 'nat' && a.calm > 9 + (a.seed % 7) * 2 && !a.asleep && !a.act && !a.fly && !a.water && a.seed % 4 !== 0 && this.oensker.er !== a) { a.asleep = true; return; }
    if (a.asleep || a.act || this.sel === a || this.oensker.er === a) return;
    if ((a.wait -= dt) < 0) {
      a.wait = rand(15, 6); const b = this.naer(a, 210, (o) => o.alive && !o.busy), r = Math.random();
      if (b && r < 0.4) this.greet(a, b);
      else if (r < 0.75 && !a.water && !a.load.some(Boolean)) { a.back = a.flip; a.pace = a.fly ? 40 : 62; const d = rand(80, 40) * (Math.random() < 0.5 ? -1 : 1), l = a.y < this.gy - 4 ? this.ledge(a.x, a.y, 5) : undefined, x = l ? clamp(a.hx + d, l.x0 + 6, l.x1 - 6) : clamp(a.hx + d, 70, this.W - 70), y = l ? a.hy : a.fly ? clamp(a.hy + rand(24, -24), 130, this.gy - 20) : clamp(a.hy + rand(14, -14), this.gy + 14, this.h - 16); if (!this.wet(x, y)) a.route = [{ x, y }, { x: x + rand(6, -6), y }, { x: a.hx, y: a.hy }]; }
      else this.anim(a, r < 0.88 ? 'vink' : 'hop');
    }
  }
  /** Er der mad på vej hen til munden? */
  private vil(a: Ting) { for (const m of this.maal.values()) if (m === a) return true; return false; }
  /** Fører tingens tilstand over på dens node. */
  pose(a: Ting) {
    const n = a.node; if (a.S) { n.x = a.x; n.y = a.y; n.rot = a.rot; n.z = a.fly ? 470 : (a.y + (a.S.z ?? 0)) * 0.5; const f = a.front; if (f) { f.x = n.x; f.y = n.y; f.rot = n.rot; f.z = n.z + 0.4; } return; }
    const k = this.size(a); let sc = k;
    if (a.on) { const h = a.on, p = this.seat(h, a.slot), sk = h.slots[a.slot]?.k; sc = (h.S ? 1 : h.node.scale) * a.s * this.fit(a); n.x = p.x; n.y = p.y - a.lift; n.rot = p.rot * (h.S ? 1 : 0.7) + (sk === 'snor' ? Math.sin(this.t * 1.5) * 0.08 : 0); if (sk === 'hoved') n.y += 26 * sc; n.z = h.node.z + 0.1 + a.slot * 0.01; }
    else { n.x = a.x; n.y = a.y - a.lift; n.rot = a.rot; n.z = a.held ? 600 + a.y * 0.01 : a.P?.flat ? a.y * 0.001 : a.glid && !a.bue ? 440 : a.y * 0.5; }
    const p = a.act ? a.at / a.ad : 0, L = a.on?.S ? 0.42 : 1; // inde i en kurv eller en bus hopper man ikke så højt
    if (a.act === 'hop') n.y -= Math.abs(Math.sin(p * TAU)) * 62 * k * (1 - p * 0.35) * L; else if (a.act === 'snur' || a.act === 'salto') { n.y -= Math.sin(p * Math.PI) * 74 * k * L; if (a.act === 'salto') n.rot += ease.inOut(p) * TAU * (a.flip ? -1 : 1); }
    else if (a.act === 'dans') { const q = Math.sin(a.at * 6.545 * 2); n.rot += q * 0.1; n.y -= Math.abs(q) * 13 * k; } else if (a.act === 'vink') n.rot += Math.sin(p * TAU * 1.5) * 0.09; else if (a.act === 'gys') { n.x += Math.sin(p * 60) * 6; n.y -= Math.sin(p * Math.PI) * 36 * k; } else if (a.act === 'vip') n.rot += Math.sin(p * TAU * 2) * 0.16 * (1 - p);
    if (a.alive && a.walk > 0.3 && !a.pony) n.rot += Math.sin(this.t * 10) * 0.045;
    if (a.kind === 'tegn' && !a.act) n.rot += Math.sin(this.t * 1.7 + a.seed) * 0.025;
    n.scale = this.t < 0.02 || this.fast_ ? sc : lerp(n.scale, sc * (a.held && !a.on ? 1.08 : 1), 0.35); n.hitW = Math.max(60, a.w); n.hitH = a.h; n.hitY = -a.h / 2;
  }
  private look(a: Ting): Look { return { t: a.S ? this.t : a.is('bold') ? a.spin : this.t + a.seed, on: a.lit, zoom: a.s > 1.25 ? 2 : 1, nat: this.nat, wob: a.wob, v: this.v }; }
  /** Klipper en gæst til åbningen i det sted, den er inde i. */
  private klip(g: G, n: Node, h: Ting) { const sx = n.scale * (1 + n.squash), sy = n.scale * (1 - n.squash), f = h.flip ? -1 : 1; g.scale(1 / sx, 1 / sy); g.rotate(-n.rot); g.translate(h.node.x - n.x, h.node.y - n.y); g.rotate(h.node.rot); g.scale(f, 1); g.clip(h.S!.hul!); g.scale(f, 1); g.rotate(-h.node.rot); g.translate(n.x - h.node.x, n.y - h.node.y); g.rotate(n.rot); g.scale(sx, sy); }
  /** Tegner en ting. Levende figurer fra deres eget lærred; de mest aktive først i køen til at blive fornyet. */
  private paint(g: G, a: Ting) {
    if (!this.seen(a.node.x)) return; const n = a.node, o = this.look(a);
    if (a.S) { g.save(); if (a.flip) g.scale(-1, 1); a.S.draw(g, a, o); g.restore(); return; }
    const h = a.on, se = h?.S?.seats?.[a.slot]; if (se?.inde) { if (h!.S!.doer && h!.v < 0.04) return; if (h!.S!.hul) this.klip(g, n, h!); }
    const k = n.scale, up = a.y - n.y, rides = !!h, sit = (!!h && !['hoved', 'hals'].includes(h.slots[a.slot]?.k) && !h.is('trampolin', 'kasse') && !h.M && !se?.staa) || (a.glid && !a.bue), air = a.fly || !!a.fall || (up > 5 && !a.glid) || a.held; if (a.live) a.ned = sunket(a, { sit: sit && (rides || a.id === 'dryp'), asleep: a.asleep });
    if (!rides && !a.fly && !a.fall && up > 5 && a.y > this.gy - 4) { g.save(); g.rotate(-n.rot); g.translate(0, up / k); shadow(g, 0, 0, a.w * 0.5, 0.24 * clamp(1.15 - up / 260, 0.35, 1)); g.restore(); }
    if (a.fall === 'skaerm' && !a.folk) { g.save(); g.translate(0, -a.h * 0.86); g.scale(1.05, 1.05); parachute(g, this.t); g.restore(); }
    g.save(); let sx = a.flip && !a.M ? -1 : 1; if (a.act === 'snur') sx *= Math.cos((a.at / a.ad) * TAU) || 0.01; if (a.act === 'smelt') { const m = Math.sin((a.at / a.ad) * Math.PI); g.scale(1 + m * 0.22, 1 - m * 0.26); } g.scale(sx, 1);
    if (a.live) {
      if (a.live.age > 900 || this.due.has(a)) a.live.paint(quality * a.kv * this.skarp, (m, q) => { const l = this.life(a, sit, air, rides); if (l.sit && !rides && a.id !== 'dryp') m.translate(0, -41); a.body(m, l, o); weathered(m, q, this.sne * (a.held || se?.inde ? 0 : clamp(a.calm / 4)), this.night, 11); });
      if (a.water) this.swim(g, a); a.live.show(g); if (a.water) this.swim(g, a, true);
    } else {
      if (a.kind === 'tegn' && a.water) { g.translate(0, a.h * 0.26 + Math.sin(this.t * 2 + a.seed) * 3); g.beginPath(); g.rect(-200, -400, 400, 400 - a.h * 0.26); g.clip(); } a.body(g, { t: this.t }, o);
      if (a.lit && a.kind === 'ord' && a.is('baal', 'lanterne')) for (const [x, y, s] of a.is('baal') ? [[-19, 14, 1.35], [20, 14, 1.4], [0, 18, 2]] : [[0, 12, 0.9]]) { g.save(); g.translate(x, y); flame(g, this.t + x, s); g.restore(); }
    }
    g.restore();
    if (a.fall === 'boble') { g.save(); g.translate(0, -a.h * 0.5); bubble(g, a.h * 0.72, this.t); g.restore(); }
    if (a.asleep) for (let i = 0; i < 3; i++) { const p = (this.t * 0.35 + i / 3 + a.seed) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.translate(a.w * 0.3 + p * 34, -a.h * 0.92 - p * 60); g.scale(0.5 + p * 0.5, 0.5 + p * 0.5); line(g, '#fffaf0', 7, (q) => { q.moveTo(-10, -12); q.lineTo(10, -12); q.lineTo(-10, 12); q.lineTo(10, 12); }); g.restore(); }
  }
  /** Pladsen, som vennen er på vej ned på, blinker. */
  private plads(g: G) { for (const s of this.maal.values()) { if (s instanceof Ting) continue; g.save(); g.globalAlpha *= 0.55 + Math.sin(this.t * 9) * 0.25; g.translate(s.x, s.y - (s.h.S ? 20 : 0)); const k = s.h.S ? 0.8 : s.h.node.scale; g.scale(k, k); g.beginPath(); starPath(g, 27); g.fillStyle = '#fff3b0'; g.fill(); line(g, '#ffffff', 4, (q) => starPath(q, 27)); g.restore(); } }
  private life(a: Ting, sit: boolean, air: boolean, rides: boolean): Life {
    const f = this.finger, m = a.mateT > 0 ? a.mate : null, fresh = f && this.t - f.t < 2.6 && this.live; let lx = Math.sin(this.t * 0.5 + a.seed) * 0.5, ly = 0.1; const ey = a.node.y - a.h * a.node.scale * 0.7;
    if (this.oensker.er === a && !fresh) { lx = 0.5; ly = -0.9; } else if (fresh) { lx = (f.x - a.node.x) / 170; ly = (f.y - ey) / 170; } else if (m) { lx = (m.node.x - a.node.x) / 80; ly = (m.node.y - m.h * m.node.scale * 0.7 - ey) / 120; }
    lx = clamp(lx * (a.flip ? -1 : 1), -1, 1); ly = clamp(ly, -1, 1); a.look.x = lerp(a.look.x, lx, 0.35); a.look.y = lerp(a.look.y, ly, 0.35);
    // Folk uden vinger får en ballon i hånden, når de er 'air'. Løftes de blot, dingler benene i stedet, som når de sidder.
    const dangle = air && a.folk && !a.wings && !a.fall;
    return (a.last = { t: this.t + a.seed * 0.73, seed: a.seed, look: a.look, happy: a.happy > 0, open: a.open, walk: a.walk > 0.05 ? a.walk : a.act === 'dans' ? 0.6 : 0, air: air && !rides && !dangle && !(a.held && !a.wings), sit: sit || dangle, water: a.water, asleep: a.asleep });
  }
  /** I vandet. Figurerne tegner selv vandlinjen; dyr og ponyer, der ikke kan svømme, får en badering om maven. */
  private swim(g: G, a: Ting, front = false) {
    if (a.folk) return; if (!front) g.translate(0, 40 + Math.sin(this.t * 2 + a.seed) * 2.5); if (a.swims) return;
    const r = a.pony ? 92 : 72, x = a.pony ? -8 : 0, c = [PAL.red, PAL.yellow, PAL.green, PAL.purple, PAL.orange][a.seed % 5], k = front ? 0 : Math.PI;
    g.save(); g.translate(x, -46); billede(g, `ring${r}${c}${front}`, r * 3, r * 1.6, (q) => { const e = (w: number, col: string, d = 0) => { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'butt'; q.beginPath(); q.ellipse(0, d, r, r * 0.24, 0, k, k + Math.PI); q.stroke(); }; e(30, dark(c, 0.16), 3); e(25, c); for (let i = 0; i < 3; i++) { const m = k + ((i + 0.5) / 3) * Math.PI; q.strokeStyle = '#fffaf0'; q.lineWidth = 25; q.beginPath(); q.ellipse(0, 0, r, r * 0.24, 0, m - 0.17, m + 0.17); q.stroke(); } q.lineCap = 'round'; q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = 6; q.beginPath(); q.ellipse(-1, -7, r, r * 0.24, 0, k + 0.25, k + Math.PI - 0.25); q.stroke(); }); g.restore();
  }
  private due = new Set<Ting>(); private pressed = 0.016; private skarp = 1; /** Mere levende lærred, end der er råd til: dem uden for skærmen ryger straks. */ private trangt = false; /** Et stille billede: alt står straks på plads. */ private fast_ = false;
  /** Højst fire figurer fornyes pr. billede (tre, hvis iPad'en er presset): de aktive først, så de ældste. Er der mange på skærmen, tegnes de alle lidt mindre skarpt. */
  private queue() {
    if (this.fast_) return; this.due.clear(); const f = this.finger, l = this.ting.filter((o) => o.live && this.seen(o.node.x, 160) && !this.gemt(o)), fylder: number[] = []; this.trangt = this.ting.reduce((n, a) => n + (a.live?.area ?? 0), 0) > LEVENDE;
    for (const a of l) { const k = a.node.scale, kv = k < 0.5 ? 0.54 : k < 0.62 ? 0.66 : k < 0.78 ? 0.8 : k < 1 ? 1 : k < 1.35 ? 1.35 : 1.8; if (kv > a.kv || kv < a.kv * 0.75) a.kv = kv; fylder.push(a.live!.W * a.live!.H * (quality * a.kv) ** 2); }
    let s = 1; while (s > 0.42 && fylder.reduce((n, v) => n + Math.min(LOFT, v * s * s), 0) > LEVENDE) s -= 0.05; if (s < this.skarp - 0.001 || s > this.skarp + 0.12) this.skarp = s;
    const hot = (a: Ting) => (a.held || a.act || a.glid || a.yum > 0 || a.walk > 0.1 ? 3 : f && this.t - f.t < 0.6 && dist(f.x, f.y, a.x, a.node.y - 80) < 220 ? 2 : 0) + a.live!.age / 3;
    for (const a of l.sort((p, q) => hot(q) - hot(p)).slice(0, this.pressed > 0.024 ? 3 : 4)) this.due.add(a);
  }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t, view, camX: cx } = this, max = this.W - w, c = clamp(cx, 0, max); this.queue(); this.fliser.draw(g, this.vkey(this.fra), c);
    if (this.m > 0) { g.save(); const bue = this.til.weather === 'regnbue' && this.fra.weather === 'sol' && this.fra.time === this.til.time; if (bue) { g.beginPath(); g.rect(cx, 0, w * ease.inOut(this.m), h); g.clip(); } else g.globalAlpha *= this.m; this.fliser.draw(g, this.vkey(this.til), c); g.restore(); }
    if (cx < 0 || cx > max) this.fliser.kant(g, this.vkey(this.m > 0.5 ? this.til : this.fra), cx < 0);
    envLife(g, view, w, h, t, this.nat ? 'nat' : 'dag', { bare: true, snow: this.sne > 0.5 });
    const i = this.ice; if (i.r > 0 && i.m) { g.save(); g.beginPath(); g.arc(i.x, i.y, ease.out(i.r) * w, 0, TAU); g.clip(); g.globalAlpha *= 0.86; g.imageSmoothingEnabled = true; g.drawImage(i.m, 0, 0, i.m.width * 2.5, i.m.height * 2.5); g.restore(); }
    for (const s of this.sprout) if (s.t > 0 && this.seen(s.x, 40)) { const k = ease.elastic(clamp(s.t / 0.8)) * clamp((26 - s.t) / 1.2) * s.s * this.depth(s.y); g.save(); g.translate(s.x, s.y); g.rotate(Math.sin(t * 1.6 + s.x) * 0.07); flower(g, s.k, s.c, k); g.restore(); }
  }
  drawFront(g: G) { if (this.kino) return; this.plads(g); g.save(); g.translate(this.camX, 0); this.hud(g); g.restore(); }
  /** Det forreste af scenen: forgrund og sne. Origo er skærmens hjørne. */
  front(g: G) {
    const { w, h, t, camX: cx } = this; g.save(); g.translate(-cx, 0); envFront(g, this.view, w, h, t, this.nat ? 'nat' : 'dag', cx, this.sne > 0.5 || this.view === 'is'); g.restore();
    if (this.weather === 'sne' || this.sne > 0.05) { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); const n = Math.round(80 * (this.weather === 'sne' ? clamp(this.sne * 3 + 0.3) : this.sne)); for (let i = 0; i < n; i++) { const f = this.flakes[i], y = ((f.y * h + t * 62 * f.v) % (h + 20)) - 10, x = (((f.x * w + Math.sin(t * 0.9 + f.p) * 30 + t * 9 - cx * (0.8 + f.v * 0.3)) % (w + 20)) + w + 20) % (w + 20) - 10; g.moveTo(x + f.r, y); g.arc(x, y, f.r, 0, TAU); } g.fill(); }
  }
  private hud(g: G) {
    const { w, h } = this;
    if (this.ghost >= 0) { const l = this.skuffe.list(0), i = Math.max(0, l.findIndex((r) => !this.taken(r))), p = this.ghost, k = ease.inOut(clamp((p - 0.2) / 0.5)), a = clamp(Math.min(p * 6, (1 - p) * 6)); g.save(); g.globalAlpha = a; const x = lerp(20 + i * CELL + CELL / 2 - this.skuffe.roll[0], w * 0.42, k), y = lerp(h - 90, h * 0.6, k); if (p > 0.16) { g.save(); g.translate(x, y + 40); mini(g, l[i], 130, this.papers); g.restore(); } g.translate(x + 6, y); billede(g, 'hand', 200, 260, hand); g.restore(); }
    if (this.count) this.drawCount(g);
    if (this.rec) {
      const p = this.rec.t / 60; g.save(); g.globalAlpha = 0.75 + Math.sin(this.t * 4) * 0.2; g.strokeStyle = PAL.red; g.lineWidth = 12; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 26); g.stroke(); g.globalAlpha = 1;
      fill(g, box(26, 12, w - 52, 16, 8), 'rgba(46,31,71,.28)'); clay(g, box(26, 12, Math.max(16, (w - 52) * p), 16, 8), PAL.red, 12, 28, 3); g.translate(26 + Math.max(16, (w - 52) * p), 20); g.rotate(this.t * 2); g.beginPath(); starPath(g, 19); g.fillStyle = '#ffcb3a'; g.fill(); line(g, '#fffaf0', 3, (q) => starPath(q, 19)); g.restore();
    }
  }

  // ---- Vinduer oven på rummet ----
  veil(close?: () => void) {
    const n = this.fast(this.add((g) => fill(g, path((p) => p.rect(-9, -9, this.w + 18, this.h + 18)), 'rgba(46,31,71,.5)'), { x: 0, y: 0, z: 1400, alpha: 0, hitW: 9999, hitH: 9999, tag: '' })); void this.tween(n, { alpha: 1 }, 0.25); n.onDown = () => {}; if (close) n.onTap = close; this.modal.push(n); this.select(null); this.camV = 0; this.goal = this.follow = null; return n;
  }
  closeModal() { const m = this.modal; this.modal = []; for (const n of m) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.18).then(() => (n.dead = true)); } }
  card(c: () => HTMLCanvasElement | null, W: number, H: number, x: number, y: number, tag: string, f: () => void, badge?: (g: G) => void, i = 0) {
    const n = this.fast(this.add((g) => {
      billede(g, `kort${W}`, W + 60, H + 60, (q) => { q.shadowColor = 'rgba(30,18,50,.45)'; q.shadowBlur = 18; q.shadowOffsetY = 8; fill(q, box(-W / 2 - 12, -H / 2 - 12, W + 24, H + 24, 28), '#fffaf0'); });
      const im = c(); g.save(); g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, 18); g.clip(); if (im?.width) g.drawImage(im, -W / 2, -H / 2, W, H); else { g.fillStyle = '#d9cfee'; g.fillRect(-W / 2, -H / 2, W, H); } g.restore(); badge?.(g);
    }, { x, y, z: 1450 + i, scale: 0, hitW: W + 20, hitH: H + 20, tag }));
    n.onDown = () => sfx.tap(); n.onTap = f; void this.tween(n, { scale: 1 }, 0.4, ease.back, i * 0.05); this.modal.push(n); return n;
  }
  /** Et lille billede af det, der er på scenen lige nu, set fra kameraet. Barnets eget lærred, der skal frigives af den, der bruger det. */
  foto(W: number, H: number) {
    const c = document.createElement('canvas'), q = quality; c.width = Math.ceil(W * q); c.height = Math.ceil(H * q); const g = c.getContext('2d')!, k = Math.max(W / this.w, H / this.h), x = clamp(this.camX, 0, this.W - this.w), was = [this.skarp, this.camX] as const, nat = this.nat ? 'nat' as const : 'dag' as const;
    g.scale(q * k, q * k); g.translate((W / k - this.w) / 2 - x, H / k - this.h); this.camX = x; g.save(); envBack(g, this.view, this.w, this.h, nat, { weather: this.weather, bare: true, x0: x - 4, x1: x + this.w + 4 }); g.restore(); g.save(); envLife(g, this.view, this.w, this.h, 1, nat, { bare: true, snow: this.sne > 0.5 }); g.restore();
    this.fast_ = true; this.skarp = 0.6; for (const a of this.ting) this.pose(a); for (const a of this.ting) if (a.on) this.pose(a); for (const a of this.ting) if (a.live && this.seen(a.node.x, 160)) this.due.add(a);
    for (const n of this.ting.flatMap((a) => (a.front ? [a.node, a.front] : [a.node])).sort((a, b) => a.z - b.z)) this.node(g, n);
    this.fast_ = false; this.due.clear(); [this.skarp, this.camX] = was; return c;
  }
  private askNew() {
    if (!this.ting.some((a) => !a.S)) { void say('leg.tom'); return; }
    const W = 370, H = 257, y = this.h * 0.48, now = this.foto(W, H), cam = this.cam, off = this.stage(this.env, 'dag', 'sol'); for (const id of stederI(this.env)) this.sted(id); this.setCam(cam); const empty = this.foto(W, H); off();
    const luk = () => { this.closeModal(); void this.wait(0.3).then(() => { now.width = empty.width = 0; }); }, mark = (k: 'check' | 'new', c: string) => (g: G) => { g.translate(0, H / 2 + 6); billede(g, 'mrk' + k, 140, 140, (q) => button(q, k, c)); };
    this.veil(luk); void say('leg.ny');
    this.card(() => now, W, H, this.w / 2 - 215, y, 'behold', () => { sfx.yes(); luk(); }, mark('check', PAL.green));
    this.card(() => empty, W, H, this.w / 2 + 215, y, 'frisk', () => { luk(); this.clear(); }, mark('new', PAL.pink), 1);
  }
  private clear() {
    sfx.grow(); const all = this.ting.filter((a) => !a.S).sort((a, b) => a.x - b.x); this.sky('dag', true); this.sky('sol', true); this.oensker.vaek();
    for (const a of this.ting) if (a.S) { a.lit = !!a.S.lit; a.n = a.S.n ?? 0; }
    all.forEach((a, i) => void this.wait(i * 0.05).then(() => { if (!this.ting.includes(a)) return; fx.puff(a.node.x, a.node.y - 50, '#ffffff', 5); sfx.tick(); this.drop(a); }));
    void this.wait(all.length * 0.05 + 0.5).then(() => { this.skuffe.open = true; this.persist(); if (!this.ting.some((a) => !a.S)) void say('leg.tom'); });
  }

  // ---- Filmen ----
  private startFilm() {
    // Skal kaldes direkte fra trykket, ellers spørger iPadOS ikke om mikrofonen
    const mic = store.mic ? recorder.open() : Promise.resolve(false); this.count = 0.01; this.select(null); this.skuffe.open = false; this.asked = false; this.oensker.vaek();
    void Promise.all([this.after(mic.catch(() => false)), this.wait(0.05)]).then(async ([voice]) => {
      void say('leg.optager');
      for (let i = 0; i < 3; i++) { this.count = 1 + i; bell(520, 0.35, 0, 0.3); await this.wait(0.72); }
      this.count = 4; this.clap = 0; await this.wait(0.28); tone(900, { to: 300, dur: 0.05, vol: 0.5 }); hiss(2200, { dur: 0.08, vol: 0.5 }); await this.wait(0.42); this.count = 0; this.clap = -1;
      for (const a of this.ting) { a.asleep = false; a.calm = 0; }
      const start = this.ting.map((a) => this.place(a));
      this.rec = { film: { env: this.env, time: this.time, weather: this.weather, start, moves: [], dur: 0, voice: null }, t: 0, next: 0, list: [...this.ting], last: this.ting.map((a) => (a.S ? '' : this.mark(a))), voice, kam: NaN }; if (voice) recorder.start(); this.stepRec(0);
    });
  }
  private mark(a: Ting) { return [Math.round(a.x), Math.round(a.y), a.s.toFixed(2), a.flip ? 1 : 0, a.bits, a.on ? this.ting.indexOf(a.on) : -1, a.slot, Math.round(a.lift / 3), a.S ? a.n : 0].join(); }
  private log(i: number, m: Partial<Beat>) { const r = this.rec; if (!r || (i < 0 && !/^(himmel|kam)/.test(m.ev ?? ''))) return; const a = r.list[i]; r.film.moves.push({ t: +r.t.toFixed(2), i, x: Math.round(a?.x ?? 0), y: Math.round(a?.y ?? 0), s: +(a?.s ?? 1).toFixed(2), flip: !!a?.flip, ...m } as Beat); }
  private stepRec(dt: number) {
    const r = this.rec; if (!r) return; r.t += dt; if (r.t >= 60) return this.stopFilm(true); if (r.t < r.next) return; r.next = r.t + 0.05;
    if (!(Math.abs(this.camX - r.kam) < 5)) { r.kam = this.camX; this.log(-1, { ev: 'kam:' + Math.round(this.camX) }); }
    r.list.forEach((a, i) => { if (!this.ting.includes(a)) return; const k = this.mark(a); if (k === r.last[i]) return; r.last[i] = k; this.log(i, { p: a.bits, on: a.on ? r.list.indexOf(a.on) : -1, slot: a.slot, l: Math.round(a.lift), ...(a.S && { n: a.n }) }); });
  }
  private stopFilm(auto = false) {
    const r = this.rec!; this.rec = null; r.film.dur = r.t; const v = r.voice ? recorder.stop() : null; r.film.voice = v; this.persist();
    // Mikrofonen ændrer lydvejen på iPadOS. Lydmotoren bygges om med det samme, mens vi stadig er inde i trykket; ellers ville næste tryk klippe filmens lyd over.
    if (r.voice) { recorder.close(); if (!auto) unlock(); } sfx.strike();
    // Et smut forbi knappen er ikke en film: under fire sekunder, og ingen er blevet rørt
    if (r.t < 4 && !r.film.moves.some((m) => m.i >= 0 && m.t > 0.06 && (m.tap || m.add || (m as Beat).ev || ((m as Beat).p ?? 0) & 64))) return;
    this.reol.gem(r.film); this.show(r.film, auto ? 'vent' : 'ny');
  }
  private drawCount(g: G) {
    const { w, h } = this, n = Math.floor(this.count); g.fillStyle = 'rgba(46,31,71,.42)'; g.fillRect(0, 0, w, h); if (n < 1) return; g.save(); g.translate(w / 2, h * 0.46);
    if (n < 4) { const p = 1 + Math.sin(this.t * 14) * 0.02; g.scale(p, p); clay(g, circle(0, 0, 150), '#fffaf0', -150, 150, 10); line(g, 'rgba(59,47,74,.16)', 5, (q) => { q.arc(0, 0, 118, 0, TAU); q.moveTo(-146, 0); q.lineTo(146, 0); q.moveTo(0, -146); q.lineTo(0, 146); }); g.font = '700 190px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = [PAL.red, PAL.orange, PAL.green][n - 1]; g.fillText('' + (4 - n), 0, 14); }
    else { this.clap += 0.06; const a = -0.5 * (1 - clamp(this.clap * 1.1 - 0.2)); g.translate(0, 40); clay(g, box(-150, -60, 300, 190, 18), '#4a3d63', -60, 130, 8); for (const y of [0, 50, 96]) line(g, 'rgba(255,250,240,.25)', 4, (q) => { q.moveTo(-130, y); q.lineTo(130, y); }); g.save(); g.translate(0, 26); g.beginPath(); starPath(g, 40); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); const bar = () => { const b = box(0, -26, 300, 40, 8); fill(g, b, '#fffaf0'); g.save(); g.clip(b); for (let i = 0; i < 6; i++) fill(g, path((p) => { p.moveTo(i * 60 + 8, 14); p.lineTo(i * 60 + 34, 14); p.lineTo(i * 60 + 54, -26); p.lineTo(i * 60 + 28, -26); p.closePath(); }), '#3b2f4a'); g.restore(); }; g.translate(-150, -72); bar(); g.translate(0, -42); g.rotate(a); bar(); }
    g.restore();
  }
  show(f: Film, how: 'ny' | 'vent' | '' = '') { if (this.kino) return; this.persist(); const k = new Kino(this, f); this.kino = k; k.begin(how); }
  /** Filmen har sit eget rum imens; barnets rum står urørt bagved. Kald det, der kommer tilbage, for at få det frem igen. */
  stage(env: Env, time: Room['time'], weather: Room['weather']) {
    const old = { ting: this.ting, view: this.view, time: this.time, weather: this.weather, ice: { ...this.ice }, sprout: this.sprout, cam: this.cam }, ud = new Set(old.ting.flatMap((a) => [a.node, a.front])); this.nodes = this.nodes.filter((n) => !ud.has(n)); for (const a of old.ting) a.live?.free();
    const set = (v: typeof old) => { this.ting = v.ting; this.view = v.view; this.ledges = envLedges(v.view, this.w, this.h); this.time = v.time; this.weather = v.weather; this.ice = v.ice; this.sprout = v.sprout; this.goal = this.follow = null; this.camV = 0; this.setCam(v.cam); this.stilVejr(); };
    set({ ting: [], view: env, time, weather, ice: { r: 0, on: false, x: 0, y: 0, m: null }, sprout: [], cam: 0 });
    return () => { for (const a of [...this.ting]) this.gone(a); if (this.ice.m) this.ice.m.width = this.ice.m.height = 0; set(old); for (const a of old.ting) { this.nodes.push(a.node); if (a.front) this.nodes.push(a.front); } };
  }
  attach(a: Ting, h: Ting | null, i: number) { if (a.on === h && a.slot === i) return; if (h) this.mount(a, h, i); else this.unmount(a); }
  gone(a: Ting) { this.unmount(a); a.node.dead = true; if (a.front) a.front.dead = true; a.live?.free(); this.ting = this.ting.filter((o) => o !== a); }

  render(g: G) {
    if (!this.kino) return super.render(g); const cx = this.camX;
    this.kino.render(g, (q) => { q.translate(-cx, 0); this.drawBack(q); for (const n of this.nodes) if (n.z < 700 && n.z > -900) this.node(q, n); q.save(); q.translate(cx, 0); this.front(q); q.restore(); fx.render(q); });
    g.save(); g.translate(-cx, 0); for (const n of this.nodes) if (n.z >= 1399) this.node(g, n); g.restore();
    this.held_ = fx.list; fx.list = []; // drysset er tegnet inde på lærredet; app.ts skal ikke tegne det igen
  }
  private held_: typeof fx.list | null = null;
  step(dt: number) { if (this.held_) { fx.list = this.held_; this.held_ = null; } super.step(dt); }
  private node(g: G, n: Node) { if (n.alpha <= 0.001 || n.scale === 0 || n.dead) return; g.save(); g.globalAlpha *= n.alpha; g.translate(n.x, n.y); g.rotate(n.rot); g.scale(n.scale * (1 + n.squash), n.scale * (1 - n.squash)); n.draw(g, n); g.restore(); }
}

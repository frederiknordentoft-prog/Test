import { Scene, type G, type Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, path, quality, shadow, sprite, type Color } from '../art/kit';
import { Elin } from '../art/elin';
import { Dryp, type DrypPose } from '../art/dryp';
import { dyr } from '../art/dyr';
import { PONIES, pony, type PonyId } from '../art/pony';
import type { FigId } from '../art/figures';
import { balloonRide, butterfly, cloud, flower, food, moon, sun } from '../art/things';
import { BRIDGE, DEPTH, FALL, HOME, SPOTS, Stamp, TREES, bridgeY, cast, button, dayPart, hubBack, hubSky, landmark, sprite2 } from '../art/places';
import { music, say, sfx, type Line } from '../engine/audio';
import { TAU, clamp, dark, dist, ease, light, pick, rand, seeded, shuffle } from '../engine/util';
import { ENVS, GAMES, PLAYS, besoeg, save, store, type Env, type GameId, type PlaceId, type PonySpec } from '../store';
import { go, sleepIfTired } from '../app';
import { gear } from '../parent';
import { memory, nav } from '../nav';
import { gamesFor, silhouette } from './game';

type Place = Exclude<PlaceId, 'leg'> | Env;
type Pt = { x: number; y: number };
const isGame = (p: string): p is GameId => (GAMES as readonly string[]).includes(p), isEnv = (p: string): p is Env => (ENVS as readonly string[]).includes(p);
const LEFT = GAMES as readonly Place[], RIGHT: Place[] = [...ENVS, 'papir', 'pony', 'rap', 'bog'], ALL = [...LEFT, ...RIGHT];
const COL: Color[] = ['pink', 'red', 'yellow', 'purple', 'orange', 'blue'];
/** Farven på overgangen ind til hvert sted. */
const TINT: Record<Place, string> = { rim: '#cfeaff', lyd: '#f7dcae', skriv: '#b79bf0', tal: '#a9dfa0', killing: '#ffc48a', perler: '#ffc3da', vej: '#bfe6fb', helt: '#8fb8f5', venner: '#a9dfa0', pusle: '#ffd9a0', gaard: '#8fd6f5', slot: '#ffc3dd', is: '#cfe4ff', skov: '#a5dcae', by: '#b3a6ee', papir: '#fff6e6', pony: '#ffd3e3', rap: '#7a65c4', bog: '#ffd3e3' };
/** Buske, der kan rystes, og som en pony kan gemme sig bag. side: hvor halen stikker ud. */
const BUSHES: { x: number; y: number; side: -1 | 1 }[] = [{ x: 0.565, y: 0.6, side: 1 }, { x: 0.222, y: 0.795, side: 1 }, { x: 0.43, y: 0.79, side: 1 }, { x: 0.9, y: 0.765, side: 1 }, { x: 1.43, y: 0.575, side: 1 }, { x: 1.765, y: 0.6, side: -1 }, { x: 1.525, y: 0.775, side: 1 }, { x: 1.765, y: 0.785, side: -1 }];
/** Engen til højre for Puslebordet og ind under broen. Her er der plads til tre ponyer i den halvdel, resten går på den anden side. */
const MEADOW = { x0: 0.885, x1: 1.27, y0: 0.8, y1: 0.97 };

/** Hvad der allerede er sagt og vist, siden spillet blev åbnet. */
export const once = { hello: false, bro: false, lege: false, wish: null as FigId | null, games: -1, jokes: [] as number[], lost: null as { who: number; bush: number; told: boolean } | null };

/** Følger en rute med fast fart, fx over broen. */
class Walker {
  route: Pt[] = []; speed = 400;
  constructor(public n: Node) {}
  get busy() { return this.route.length > 0; }
  go(route: Pt[], time?: number) { this.route = route; if (time) { let d = 0, p: Pt = this.n; for (const q of route) { d += dist(p.x, p.y, q.x, q.y); p = q; } this.speed = Math.max(120, d / time); } }
  step(dt: number) {
    let left = this.speed * dt;
    while (left > 0 && this.route.length) { const p = this.route[0], d = dist(this.n.x, this.n.y, p.x, p.y); if (d <= left) { this.n.x = p.x; this.n.y = p.y; this.route.shift(); left -= d; } else { this.n.x += ((p.x - this.n.x) / d) * left; this.n.y += ((p.y - this.n.y) / d) * left; left = 0; } }
    this.n.z = this.n.y;
  }
}
interface Horse { n: Node; w: Walker; spec: PonySpec; mood: 'staa' | 'gaa' | 'graes' | 'rul' | 'glad' | 'galop'; left: number; face: number; roll: number; dip: number; hop: number }

export class Hub extends Scene {
  name = 'hub';
  private part = dayPart();
  private a = new Elin(); private d = new Dryp();
  private elin!: Walker; private dryp!: Walker;
  private tick = 0;
  private stamps: Stamp[] = [];
  private marks = new Map<Place, Node>();
  private herd: Horse[] = [];
  private beds: { x: number; y: number }[] = [];
  grow = 1;
  private leaving = false;
  private sunHappy = 0;
  private asked = 0;
  private lost: { h: Horse; bush: number; prints: Pt[]; t: number } | null = null;
  // Kameraet: en fjeder mod `goal`, som fingeren kan tage over når som helst
  private cam = 0; private vel = 0; private goal = 0; private soft = 70;
  private pan: { id: number; x: number; y: number; cam: number; on: boolean; hist: { x: number; t: number }[] } | null = null;
  private moved = new Set<number>();
  private touched = 0; private lag = 0;
  /** Halvdelen, barnet er i: 0 = Eventyrlandet, 1 = Legelandet. */
  private side = 0;

  enter() {
    music.play();
    this.side = memory.camX > this.w * 0.5 ? 1 : 0; this.cam = this.goal = this.camX = this.side * this.w;
    this.sky(); this.places(); this.garden(); this.lake(); this.people(); this.flock(); this.buttons();
    if (sleepIfTired()) return;
    void this.greet();
  }
  leave() { memory.camX = this.side * this.w; for (const s of this.stamps) s.free(); cast.clear(); }
  private stamp(w: number, h: number, foot: number, zoom: number, every: () => number, f: (g: G) => void) { const s = new Stamp(w, h, foot, zoom, every, f); this.stamps.push(s); return (g: G) => s.draw(g, this.tick); }
  private seen(x: number, pad = 150) { return x > this.camX - pad && x < this.camX + this.w + pad; }

  // ---- Steder ----
  private places() {
    const { w, h } = this, wish = store.wish ? gamesFor(store.wish) : [];
    ALL.forEach((id, i) => {
      const [fx0, fy] = SPOTS[id], seed = i * 1.31, img = this.stamp(280, 320, 44, 1.02, () => 3, (g) => landmark(g, id, this.t + seed)), n: Node = this.add((g) => { if (this.seen(n.x)) img(g); }, { x: fx0 * w, y: fy * h, z: fy * h, hitW: 196, hitH: 200, hitY: -84, scale: 0, tag: id });
      void this.tween(n, { scale: 1 }, 0.55, ease.back, 0.05 + (i % 9) * 0.04);
      n.onDown = () => sfx.tap(); n.onTap = () => this.visit(id, n);
      this.marks.set(id, n);
      if (isGame(id) && wish.includes(id)) this.dream(n, i);
    });
  }
  /** Ønsket fra samlebogen: en tankeboble med skyggen over de spil, der kan give den. */
  private dream(at: Node, i: number) {
    const f = store.wish!, dx = at.x < this.w * 0.2 || at.tag === 'pusle' ? 66 : -62; // ved Puslebordet til højre, fri af tårnet
    const n = this.add((g) => {
      sprite(g, 'hdream' + dx, 170, 190, (q) => { q.shadowColor = 'rgba(46,31,71,.22)'; q.shadowBlur = 10; q.shadowOffsetY = 5; const s = dx > 0 ? -1 : 1; fill(q, path((p) => { for (const [x, y, r] of [[0, -20, 48], [-34, -8, 30], [34, -10, 30], [0, 10, 34], [s * 28, 48, 10], [s * 40, 66, 6]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } }), '#ffffff'); });
      g.translate(0, -14); silhouette(g, f, 74, '#7a65b8');
      g.save(); g.translate(30, -30); g.rotate(Math.sin(this.t * 3) * 0.2); starPath(g, 13); g.fillStyle = PAL.yellow; g.fill(); g.restore();
    }, { x: at.x + dx, y: at.y - 190, z: 870, scale: 0, tag: 'oenske:' + at.tag, hitW: 120, hitH: 120, hitY: -10 });
    void this.tween(n, { scale: 1 }, 0.6, ease.back, 0.9 + i * 0.05);
    let hop = 1 + i * 0.6;
    n.update = (dt) => { n.y = Math.max(96, at.y - 190) + Math.sin(this.t * 2 + i) * 6; if ((hop -= dt) < 0) { hop = 3.4; at.poke(4.5); } };
    n.onDown = () => sfx.tap(); n.onTap = () => this.visit(at.tag as Place, at);
  }
  private visit(id: Place, n: Node) {
    if (this.leaving) return; this.leaving = true;
    n.poke(9); sfx.yes(); music.pause(); fx.sparkle(n.x, n.y - 90);
    memory.last = id; this.goal = this.cam; this.vel = 0;
    if (isEnv(id)) { if (!store.rooms[id]?.items.length && !store.rooms[id]?.ind?.length) void say('leg.tom'); } else void say(`g.${id}` as Line);
    // Elin løber derhen og ind
    const e = this.elin.n; this.elin.route = []; this.a.react('walk', 2); this.d.react('cheer', 1.5);
    this.face = n.x < e.x ? -1 : 1; e.z = 890;
    void this.tween(e, { x: n.x, y: n.y + 8 }, 0.42, ease.inOut).then(() => { sfx.pop(); void this.tween(e, { scale: 0.3, alpha: 0 }, 0.16, ease.in); });
    void this.wait(0.55).then(() => go(isGame(id) ? nav.valg(id) : isEnv(id) ? nav.room(id) : nav.play(id), n.x - this.camX, n.y - 90, TINT[id]));
  }

  // ---- Elin og Dryp ----
  private face = 1;
  private spot(who: 'elin' | 'dryp', side: number): Pt { return who === 'elin' ? { x: HOME[side][0] * this.w, y: HOME[side][1] * this.h } : { x: this.w * (side ? 1.17 : 0.283), y: this.h * (side ? 0.765 : 0.715) }; }
  private people() {
    const last = memory.last as Place | null, from = last && SPOTS[last] && (SPOTS[last][0] > 1 ? 1 : 0) === this.side ? { x: SPOTS[last][0] * this.w, y: SPOTS[last][1] * this.h + 16 } : null, home = this.spot('elin', this.side), d = this.spot('dryp', this.side);
    const ei = this.stamp(330, 430, 40, 0.68, () => (this.elin.busy ? 2 : 3), (g) => this.a.draw(g)), di = this.stamp(400, 420, 40, 0.64, () => 3, (g) => this.d.draw(g));
    const e = this.add((g) => { g.scale(this.elin.busy && this.face < 0 ? -1 : 1, 1); ei(g); }, { ...(from ?? home), scale: 0.64, hitW: 150, hitH: 320, hitY: -150, tag: 'elin' });
    this.elin = new Walker(e); if (from) this.elin.go([home], 0.9);
    e.onTap = () => { this.a.react(pick(['wave', 'cheer', 'dance'] as const), 1.8); sfx.giggle(); fx.hearts(e.x, e.y - 200, 4); };
    const s: Node = this.add((g) => { if (this.seen(s.x)) di(g); }, { ...d, scale: 0.6, hitW: 190, hitH: 300, hitY: -135, tag: 'dryp' });
    this.dryp = new Walker(s); s.onTap = () => this.joke();
  }
  /** Dryps vittigheder i blandet rækkefølge, uden gentagelser. */
  private joke() {
    if (!once.jokes.length) once.jokes = shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    const k = once.jokes.pop()!, pose: Record<number, DrypPose> = { 1: 'wave', 2: 'nose', 3: 'head', 4: 'point', 5: 'dance', 6: 'dance', 7: 'think', 8: 'cheer' };
    this.d.react(pose[k], k === 2 || k === 3 ? 3.4 : 2.6); fx.emit({ x: this.dryp.n.x + rand(20, -20), y: this.dryp.n.y - 150, vy: 60, g: 300, kind: 'drop', size: 11, color: '#8fd0f5', life: 0.6 });
    void this.after(say(`dryp.${k}` as Line)).then(() => k === 8 && fx.hearts(this.dryp.n.x, this.dryp.n.y - 170, 5));
  }
  /** Vejen fra den ene halvdel til den anden går over regnbuebroen. */
  private cross(side: number) {
    const W = this.w, r = BRIDGE.r - 14, s = side ? 1 : -1;
    [this.elin, this.dryp].forEach((k, i) => {
      const to = this.spot(i ? 'dryp' : 'elin', side), way: Pt[] = [];
      for (let j = 0; j <= 10; j++) { const dx = -s * r + (s * 2 * r * j) / 10; way.push({ x: W + dx, y: bridgeY(dx, this.h) - 22 }); }
      // Stien går foran tårnet og ponysalonen. I Legelandet står Dryp lige ved broen
      if (!i || !side || k.n.x < W * 0.6) { const a = { x: W * 0.7, y: this.h * 0.775 }, b = { x: W * 1.305, y: this.h * 0.775 }; if (!i || side) way.unshift(side ? a : b); if (!i || !side) way.push(side ? b : a); }
      k.go([...way.filter((p) => (p.x - k.n.x) * s > 0), to], i ? 2 : 1.6);
    });
    this.face = s; this.a.react('walk', 1.6);
  }

  // ---- Ponyflokken ----
  private flock() {
    const specs: PonySpec[] = [...store.ponies.slice(-6), ...(Object.keys(PONIES) as PonyId[]).filter((p) => store.figs.includes(p)).map((p) => PONIES[p])].slice(0, 8), z = specs.length > 6 ? 0.42 : 0.47;
    specs.forEach((spec, i) => {
      const h: Horse = { spec, mood: 'staa', left: rand(2.5, 0.3), face: i % 2 ? 1 : -1, roll: 0, dip: 0, hop: 0 } as Horse;
      const p = this.grass(i % 2 ? 1 : 0), img = this.stamp(290, 290, 40, z * 1.1, () => (h.mood === 'staa' || h.mood === 'graes' ? 8 : 3) + (specs.length > 7 ? 2 : 0), (g) => pony(g, { t: this.t + i * 1.7, seed: i, walk: h.mood === 'gaa' ? 0.7 : h.mood === 'galop' ? 1 : 0, happy: h.mood === 'glad' || h.mood === 'rul' || h.mood === 'galop', open: h.mood === 'graes' ? 0.3 + Math.sin(this.t * 9) * 0.3 : h.mood === 'glad' ? 0.6 : 0 }, spec));
      h.n = this.add((g) => {
        if (!this.seen(h.n.x, 70)) return;
        if (h.hop > 0) shadow(g, 0, h.hop / z, 70, 0.16);
        g.scale(h.face, 1);
        // Trille: rundt om kroppens midte. Græsse: snuden ned.
        g.translate(0, -70 + h.roll * 34); g.rotate(Math.sin(h.roll * Math.PI * 0.5) * 2.7 + (h.roll > 0.9 ? Math.sin(this.t * 11) * 0.16 : 0)); g.translate(0, 70); g.rotate(h.dip * 0.2); img(g);
      }, { ...p, z: p.y, scale: z, hitW: 104 / z, hitH: 104 / z, hitY: -92, tag: 'flok:' + i });
      h.w = new Walker(h.n); h.n.onTap = () => this.pet(h);
      this.herd.push(h);
    });
    // En gang imellem er én af dem blevet væk
    if (store.games >= store.hideAt + 2 && this.herd.length) {
      const L = (once.lost ??= { who: Math.floor(rand(this.herd.length)), bush: Math.floor(rand(BUSHES.length)), told: false }), h = this.herd[L.who % this.herd.length], b = BUSHES[L.bush];
      const B = { x: b.x * this.w, y: b.y * this.h }, from = { x: this.w * (b.x > 1 ? 1.2 : 0.93), y: this.h * 0.87 }, n = Math.round(dist(from.x, from.y, B.x, B.y) / 40), prints: Pt[] = [];
      for (let i = 1; i < n; i++) { const u = i / n, yy = from.y + (B.y + 14 - from.y) * u + Math.sin(u * Math.PI) * 26; prints.push({ x: from.x + (B.x + b.side * 60 - from.x) * u, y: yy + (i % 2 ? 7 : -7) }); }
      this.lost = { h, bush: L.bush, prints, t: 0 };
      Object.assign(h.n, { x: B.x + b.side * 32, y: B.y - 6, z: B.y - 8, enabled: false }); h.face = -b.side; h.mood = 'staa'; h.left = 1e9;
      const c = this.add(() => {}, { x: B.x + b.side * 30, y: B.y, z: 880, hitW: 124, hitH: 106, hitY: -56, tag: 'gemt' }); c.onDown = () => sfx.tap(); c.onTap = () => { c.dead = true; void this.found(h, B); };
    }
  }
  /** Et ledigt sted på engen, helst i den halvdel, man kan se, men højst fire ad gangen, så de ikke står oven i hinanden. */
  private grass(side = Math.random() < 0.78 ? this.side : 1 - this.side, me?: Horse): Pt {
    const there = (k: number) => this.herd.filter((h) => h !== me && ((h.w.route.at(-1) ?? h.n).x > this.w ? 1 : 0) === k).length; if (there(side) >= (side ? 5 : 3)) side = 1 - side;
    const a = side ? 1.03 : MEADOW.x0, b = side ? MEADOW.x1 : 0.985; const free = (p: Pt) => Math.min(...this.herd.filter((h) => h !== me).map((h) => { const q = h.w.route.at(-1) ?? h.n; return dist(q.x, q.y * 2, p.x, p.y * 2); }), 999); return Array.from({ length: 14 }, () => ({ x: rand(b, a) * this.w, y: rand(MEADOW.y1, MEADOW.y0) * this.h })).sort((p, q) => free(q) - free(p))[0]; }
  private pet(h: Horse) { if (h.mood === 'galop') return; h.w.route = []; h.mood = 'glad'; h.left = 1.5; sfx.neigh(); fx.hearts(h.n.x, h.n.y - 90, 4); }
  private async found(h: Horse, b: Pt) {
    const n = h.n; this.lost = null; once.lost = null; store.hideAt = store.games; save();
    fx.puff(b.x, b.y - 30, '#8fd08a', 9); sfx.pop(); n.z = 880; h.mood = 'galop'; h.left = 1e9;
    void this.tween(n, { x: n.x + h.face * -76, y: b.y + 34 }, 0.5, ease.out);
    void this.tween(h, { hop: 96 }, 0.26, ease.out).then(() => this.tween(h, { hop: 0 }, 0.28, ease.in));
    await this.wait(0.5); sfx.neigh(); fx.hearts(n.x, n.y - 100, 9); fx.sparkle(n.x, n.y - 60); this.d.react('cheer', 2); void say('fundet');
    await this.wait(0.9); h.face = this.w > n.x ? 1 : -1; sfx.clop();
    const to = this.grass(n.x > this.w ? 1 : 0); h.face = to.x > n.x ? 1 : -1; h.w.go([{ x: (n.x + to.x) / 2, y: Math.max(n.y, this.h * 0.8) }, to], clamp(dist(n.x, n.y, to.x, to.y) / 520, 0.7, 1.9));
    h.left = 0; n.enabled = true;
    // De andre hopper af glæde, når den er hjemme
    await this.wait(1.6); sfx.clop(); for (const o of this.herd) if (o !== h) { o.w.route = []; o.mood = 'glad'; o.left = 1.2; }
  }
  private stepHerd(dt: number) {
    for (const h of this.herd) {
      const n = h.n, was = h.w.busy, px = n.x; if (this.lost?.h === h) continue;
      if (h.left < 1e8) h.w.step(dt);
      if (Math.abs(n.x - px) > 0.05) h.face = n.x > px ? 1 : -1;
      if (h.mood === 'galop' && was) { h.hop = Math.abs(Math.sin(this.t * 13)) * 16; if (Math.random() < dt * 14) fx.puff(n.x - h.face * 30, n.y - 4, '#fff3dc', 1); }
      h.left -= dt;
      const to = (k: 'roll' | 'dip', v: number, s: number) => (h[k] += clamp(v - h[k], -s * dt, s * dt)); to('roll', h.mood === 'rul' ? 1 : 0, 2.4); to('dip', h.mood === 'graes' ? 1 : 0, 3);
      if (h.mood === 'glad') h.hop = Math.abs(Math.sin(h.left * 6.3)) * 26;
      if (was && !h.w.busy || (h.left <= 0 && !h.w.busy)) {
        h.hop = 0; const r = Math.random(), next = h.mood === 'staa' || h.mood === 'graes' ? r < 0.5 ? 'gaa' : r < 0.86 ? 'graes' : 'rul' : r < 0.65 ? 'graes' : 'staa';
        h.mood = next; h.left = next === 'graes' ? rand(5, 2.5) : next === 'rul' ? 2.6 : rand(2.4, 0.8);
        if (next === 'gaa') { h.w.speed = 62; h.w.go([this.grass(undefined, h)]); h.left = 30; } if (next === 'rul') fx.puff(n.x, n.y - 10, '#bfe6a8', 4);
      }
      // Giv hinanden plads
      for (const o of this.herd) if (o !== h && Math.abs(o.n.x - n.x) < 74 && Math.abs(o.n.y - n.y) < 24) { const s = n.x >= o.n.x ? 1 : -1; n.x = clamp(n.x + s * 26 * dt, this.w * MEADOW.x0, this.w * MEADOW.x1); }
      n.z = n.y;
    }
  }

  // ---- Himmel, have og sø ----
  /** En ting på himlen: x regnes i himlens egne koordinater, som kun følger lidt med kameraet. */
  private float(n: Node, x: () => number) { const f = n.update; n.update = (dt) => { f?.(dt); n.x = x() + this.camX * (1 - DEPTH); }; return n; }
  private sky() {
    const { w, h } = this, night = this.part === 'nat', W = w * (1 + DEPTH);
    const s = this.add((g) => (night ? moon(g) : sun(g, this.t * (this.sunHappy > 0 ? 7 : 1), this.sunHappy > 0)), { y: h * 0.115, z: 1, scale: 0.78, hitW: 170, hitH: 170, tag: 'sol!' });
    this.float(s, () => w * 0.755); s.onDown = () => { this.sunHappy = 2.2; if (night) sfx.night(); else sfx.giggle(); fx.sparkle(s.x, s.y, night ? '#fff3c4' : '#ffd75e'); };
    [[0.1, 0.09, 0.85], [0.42, 0.06, 0.62], [0.66, 0.135, 0.5], [1.12, 0.085, 0.8]].forEach(([x, y, k], i) => {
      let rain = 0, px = x * w; const c = this.add((g) => sprite(g, 'hsky' + this.part + (rain > 0), 230, 130, (q) => cloud(q, 1.15, night ? '#8d88cf' : rain > 0 ? '#c3d2e8' : '#ffffff')), { y: y * h, z: 1.5 + i * 0.1, scale: k, hitW: 210, hitH: 130, alpha: 0.95 });
      c.onDown = () => { rain = 1.7; sfx.splash(); };
      c.update = (dt) => { px += (5 + i * 2) * dt; if (px > W + 150) px = -150; if ((rain -= dt) > 0 && Math.random() < 30 * dt) fx.emit({ x: c.x + rand(60, -60) * k, y: c.y + 24, vy: 260, g: 500, life: 0.8, kind: 'drop', size: 14, color: '#6cc4ef', drag: 1 }); };
      this.float(c, () => px);
    });
    if (store.games >= 6) { let up = 0; const b = this.add((g) => sprite(g, 'hball', 170, 240, (q) => { q.translate(0, -18); balloonRide(q); }), { z: 1.9, scale: 0.72, hitW: 170, hitH: 230, tag: 'ballon' }); b.update = (dt) => { up = Math.max(0, up - dt * 14); b.y = h * 0.16 + Math.sin(this.t * 0.6) * 12 - up; }; this.float(b, () => ((this.t * 7 + w * 0.3) % (W + 200)) - 100); b.onDown = () => { up = Math.min(70, up + 45); sfx.blow(); }; }
  }
  private garden() {
    const { w, h } = this, r = seeded(21);
    for (let i = 0; i < 9000 && this.beds.length < 84; i++) {
      const x = (0.02 + r() * 1.96) * w, y = h * (0.46 + r() * 0.52);
      if (Object.values(SPOTS).some(([a, b]) => Math.abs(x - a * w) < 124 && y - b * h > -215 && y - b * h < 44)) continue;
      if ([...HOME, [0.283, 0.715]].some(([a, b]) => Math.abs(x - a * w) < 120 && Math.abs(y - b * h + 40) < 100) || (Math.abs(x - w) < 250 && y < h * 0.8)) continue;
      if (BUSHES.some((b) => Math.abs(x - b.x * w) < 74 && Math.abs(y - b.y * h + 24) < 44) || this.beds.some((o) => dist(o.x, o.y, x, y) < 46)) continue;
      this.beds.push({ x, y });
    }
    for (let i = 0; i < Math.min(6, Math.floor(store.games / 2)); i++) {
      const c = PAL[COL[(i * 2 + 1) % 6]], b = this.add((g) => butterfly(g, this.t + i, c), { z: 860, scale: 0.85 }); let sidst = -1;
      b.update = () => { const t = this.t * 0.3 + i * 9; b.x = w * ((i % 2 ? 1.5 : 0.5) + 0.42 * Math.sin(t * 1.1 + i * 2)); b.y = h * (0.6 + 0.26 * Math.sin(t * 1.7 + i)); b.rot = Math.sin(t * 3) * 0.3;
        // Den fniser, når man rører den, men trykket går videre til det, der er bagved
        const f = this.finger; if (f && f.t !== sidst && this.t - f.t < 0.1) { sidst = f.t; if (dist(f.x, f.y, b.x, b.y) < 70) { sfx.giggle(); fx.sparkle(b.x, b.y, c, 8, 200); } } };
    }
    // Træerne taber blade (eller slikdrys), når man rusker dem
    for (const [x, y, s, pine] of TREES) { const n = this.add(() => {}, { x: x * w, y: y * h, z: 2, hitW: 96 * s, hitH: 130 * s, hitY: -66 * s }), c = x > 1 ? ['#ff9cc0', '#7fd3cf', '#ffcb3a'] : pine ? ['#3f9e63', '#5cb865'] : ['#5cb865', '#8ed481', '#ff6258']; n.onDown = () => { sfx.blow(); for (let i = 0; i < 8; i++) fx.emit({ x: n.x + rand(34, -34) * s, y: n.y - rand(120, 70) * s, vx: rand(40, -40), vy: rand(40, -20), g: 130, life: rand(1.3, 0.8), size: rand(17, 10), color: pick(c), drag: 0.4 }); }; }
    BUSHES.forEach((b, i) => {
      const x = b.x * w, y = b.y * h, right = b.x > 1; let peek = 0, who = 0, big = this.lost?.bush === i ? 1.16 : 0.78;
      const n = this.add((g) => {
        if (peek > 0) { g.save(); g.beginPath(); g.rect(-90, -190, 180, 190 - 18); g.clip(); g.translate(0, -12 + (1 - Math.min(1, Math.sin(Math.min(peek, 1.5) / 1.5 * Math.PI) * 1.6)) * 90); g.scale(0.5, 0.5); dyr(g, (['kanin', 'egern', 'pindsvin'] as const)[who], { t: this.t, happy: true }); g.restore(); }
        g.scale(big, big); g.translate(0, -46); sprite(g, 'hbush' + right + this.part, 190, 130, (q) => bush(q, right ? (this.part === 'nat' ? '#7d6bb8' : '#b9a2f0') : this.part === 'nat' ? '#3a7a74' : '#54b266', right));
      }, { x, y, z: y, hitW: 140, hitH: 104, hitY: -36, tag: 'busk:' + i });
      n.update = (dt) => { peek -= dt; big += ((this.lost?.bush === i ? 1.16 : 0.78) - big) * Math.min(1, dt * 5); };
      n.onDown = () => { sfx.blow(); fx.puff(x, y - 40, right ? '#d9c8fa' : '#8fd08a', 4); if (peek <= 0 && Math.random() < 0.6) { peek = 1.5; who = Math.floor(rand(3)); sfx.giggle(); } };
    });
  }
  private lake() {
    const { w, h } = this; let jump = 3, p = 1, dir = 1, x0 = w;
    const f = this.add((g) => { if (p >= 1) return; g.scale(-dir, 1); g.rotate((p - 0.5) * 2.2 * -1); g.scale(0.42, 0.42); sprite(g, 'hfisk', 150, 100, (q) => food(q, 'fisk')); }, { z: h * 0.6 });
    const go_ = () => { if (p < 1) return; p = 0; dir = Math.random() < 0.5 ? 1 : -1; x0 = w + (this.side ? 90 : -90) + rand(30, -30) - dir * 34; this.splash(x0); };
    f.update = (dt) => { if (p < 1) { p += dt / 0.85; f.x = x0 + dir * 70 * p; f.y = h * 0.63 - Math.sin(clamp(p) * Math.PI) * 92; if (p >= 1) { this.splash(f.x); jump = rand(8, 4); } } else if ((jump -= dt) < 0) go_(); };
    const n = this.add(() => {}, { x: w, y: h * 0.61, z: h * 0.5, hitW: 330, hitH: 100, tag: 'soe' }); n.onDown = () => { this.splash(this.finger?.x ?? w); sfx.splash(); go_(); };
  }
  private splash(x: number) { for (let i = 0; i < 8; i++) fx.emit({ x, y: this.h * 0.63, vx: rand(90, -90), vy: rand(-120, -230), g: 620, life: 0.6, kind: 'drop', size: rand(14, 8), color: '#d3f1fd', drag: 0.8 }); }

  // ---- Knapper, der følger skærmen ----
  private buttons() {
    const stick = (n: Node, x: number) => { const f = n.update; n.update = (dt) => { f?.(dt); n.x = this.camX + x; }; n.x = this.camX + x; return n; };
    gear(this); const cog = this.nodes.at(-1)!; stick(cog, this.w - 44);
    const b = this.add((g) => {
      sprite(g, 'hbook', 140, 140, bookButton);
      if (store.fresh.length) { const s = 1 + Math.sin(this.t * 5) * 0.12; g.save(); g.translate(36, -36); g.scale(s, s); fill(g, circle(0, 0, 21), '#fffaf0'); fill(g, circle(0, 0, 16), '#ff4d4d'); starPath(g, 9.5); g.fillStyle = '#fffaf0'; g.fill(); g.restore(); }
    }, { y: 58, z: 940, scale: 0.94, hitW: 122, hitH: 122, tag: 'btn-book' });
    stick(b, this.w - 138); b.onDown = () => sfx.tap();
    b.onTap = () => { if (this.leaving) return; this.leaving = true; memory.last = null; music.pause(); void say('g.bog'); go(nav.play('bog'), b.x - this.camX, b.y, TINT.bog); };
    for (const s of [0, 1]) {
      const n = this.add((g) => { const hint = this.idle > 6 || (this.lost && (BUSHES[this.lost.bush].x > 1 ? 1 : 0) === s && this.idle > 2); g.translate((s ? 1 : -1) * (hint ? Math.abs(Math.sin(this.t * 4)) * 9 : Math.sin(this.t * 2) * 3), 0); sprite(g, 'harr' + s, 140, 140, (q) => button(q, s ? 'right' : 'left', s ? '#ff8fba' : '#4fbf63'), 1.2); }, { y: this.h * 0.42, z: 930, scale: 1.12, hitW: 120, hitH: 130, tag: s ? 'btn-right' : 'btn-left' });
      stick(n, s ? this.w - 66 : 66); const f = n.update!;
      n.update = (dt) => { f(dt); const on = this.side !== s; n.enabled = on && !this.leaving; n.alpha = clamp(n.alpha + (on ? 4 : -7) * dt); };
      n.alpha = this.side !== s ? 1 : 0; n.onDown = () => sfx.tap(); n.onTap = () => { sfx.whoosh(); this.to(s); };
    }
  }

  // ---- Kamera ----
  private to(side: number, soft = 46) {
    this.goal = side * this.w; this.soft = soft; if (side === this.side) return;
    this.side = side; this.cross(side);
    if (side && !once.lege && !PLAYS.some((p) => store.plays[p])) { once.lege = true; void this.wait(0.7).then(() => { if (!this.leaving) void say('legeland'); }); }
  }
  down(id: number, x: number, y: number) {
    this.touched++; const sx = x - this.camX, fixed = this.nodes.some((n) => n.z > 900 && n.enabled && n.hits(x, y, 6));
    // Ruller verdenen, rammer fingeren det, der var dér et øjeblik før
    this.lag = fixed || Math.abs(this.vel) < 120 ? 0 : clamp(this.vel * 0.11, -100, 100);
    if (!this.pan && !fixed) { this.pan = { id, x: sx, y, cam: this.cam, on: false, hist: [{ x: sx, t: this.t }] }; this.vel = 0; }
    super.down(id, x - this.lag, y);
  }
  move(id: number, x: number, y: number) {
    super.move(id, x, y); const p = this.pan; if (!p || p.id !== id || this.leaving) return;
    const sx = x - this.camX, d = sx - p.x;
    // Små fingre ryster: først over 22 enheder er det et træk og ikke et tryk
    if (!p.on) { if (Math.abs(d) < 22 && Math.abs(y - p.y) < 70) return; this.moved.add(id); if (Math.abs(d) < 22) return; p.on = true; p.x = sx; p.cam = this.cam; }
    const raw = p.cam - (sx - p.x), over = raw < 0 ? raw : raw > this.w ? raw - this.w : 0;
    this.cam = raw - over + Math.sign(over) * 130 * (1 - Math.exp(-Math.abs(over) / 260)); // gummikant
    p.hist.push({ x: sx, t: this.t }); while (p.hist.length > 2 && this.t - p.hist[0].t > 0.09) p.hist.shift();
  }
  up(id: number, x: number, y: number, cancelled = false) {
    const p = this.pan, hit = this.nodes.some((n) => n.enabled && (n.onDown || n.onTap) && n.hits(x, y, 22)), sx = x - this.camX;
    const dragged = this.moved.delete(id);
    if (dragged) super.up(id, -9999, -9999, true); else super.up(id, x - this.lag, y, cancelled);
    if (p?.id !== id) return; this.pan = null;
    if (p.on) {
      const a = p.hist[0], b = p.hist.at(-1)!, v = this.t - b.t > 0.08 || cancelled ? 0 : -(b.x - a.x) / Math.max(0.016, b.t - a.t);
      this.vel = clamp(v, -4200, 4200); const from = this.side * this.w, gone = this.cam + this.vel * 0.22 - from;
      this.to(Math.abs(gone) > this.w * 0.2 ? (gone > 0 ? 1 : 0) : from ? 1 : 0, 52);
    } else { this.soft = 52; this.goal = this.side * this.w; if (!dragged && !cancelled && !hit && !this.leaving) this.stroll(sx + this.camX, y); }
  }
  /** Tryk på engen: Elin går derhen. */
  private stroll(x: number, y: number) {
    if (y < this.h * 0.44 || (Math.abs(x - this.w) < 230 && y < this.h * 0.72)) return;
    fx.sparkle(x, y - 6, '#ffffff', 7, 130); sfx.tap(); const e = this.elin; if ((e.n.x > this.w) !== (x > this.w)) return;
    this.face = x < e.n.x ? -1 : 1; e.go([{ x, y: clamp(y, this.h * 0.47, this.h * 0.97) }], clamp(dist(x, y, e.n.x, e.n.y) / 330, 0.3, 2)); this.a.react('walk', 2.2);
  }
  private stepCam(dt: number) {
    if (!this.pan && !this.leaving) { // kritisk dæmpet fjeder, stabil ved alle billedhastigheder
      const o = Math.sqrt(this.soft || 52), d = this.cam - this.goal, e = Math.exp(-o * dt), k = (this.vel + o * d) * dt; this.cam = this.goal + (d + k) * e; this.vel = (this.vel - o * k) * e;
      if (Math.abs(this.cam - this.goal) < 0.3 && Math.abs(this.vel) < 4) { this.cam = this.goal; this.vel = 0; }
    }
    this.camX = Math.round(this.cam * quality) / quality; // hele billedpunkter, så verdenen står skarpt
  }
  step(dt: number) { this.stepCam(dt); super.step(dt); }

  // ---- Fortælling ----
  private async greet() {
    const g = store.games, news = once.games >= 0 && g > once.games, first = !g && !once.hello && !Object.keys(store.plays).length; once.games = g;
    const L = once.lost, wish = store.wish && store.wish !== once.wish;
    if (news) { this.grow = 0; void this.wait(0.7).then(() => { sfx.grow(); return this.tween(this as Hub, { grow: 1 }, 0.9, ease.elastic); }); }
    await this.wait(news ? 1.3 : 0.6);
    if (this.leaving) return;
    if (first) { once.hello = true; this.a.react('wave', 2.4); this.d.react('wave', 3.4); await this.after(say('hello2')); if (!this.leaving) void say('hvor'); return; }
    once.hello = true;
    if (g === 1 && !once.bro && !this.side && !PLAYS.some((p) => store.plays[p])) return this.peek();
    if (wish) { once.wish = store.wish; if (!this.side) { this.d.react('point', 2.5); void say('oensker'); return; } }
    if (L && !L.told) { L.told = true; this.d.react('think', 3); void say('gemt'); return; }
    this.d.react('wave', 1.6); void say('hvor');
  }
  /** Efter det første spil: kig kort over broen til Legelandet. Barnets finger afbryder altid. */
  private async peek() {
    once.bro = true; const n = this.touched, free = () => this.touched === n && !this.leaving; this.d.react('point', 4); void say('bro');
    await this.wait(0.5); if (!free()) return; this.soft = 9; this.goal = this.w * 0.62;
    await this.wait(2.5); if (!free()) return; this.soft = 11; this.goal = 0;
  }

  update(dt: number) {
    this.tick++; cast.on = true; cast.tick = this.tick; cast.left = 2; this.a.step(dt); this.d.step(dt); this.sunHappy -= dt; const e = this.elin.n, s = this.dryp.n;
    const walking = this.elin.busy; if (!this.leaving) { const px = e.x; this.elin.step(dt); if (Math.abs(e.x - px) > 0.1) this.face = e.x > px ? 1 : -1; if (walking && !this.elin.busy) this.a.react('idle', 0.1); }
    if (this.dryp.busy) { this.dryp.step(dt); s.rot = Math.sin(this.t * 11) * 0.07; if (Math.random() < dt * 5) fx.emit({ x: s.x, y: s.y, vx: rand(30, -30), vy: -14, life: 0.5, size: 8, color: '#ffffff', kind: 'smoke' }); } else { s.rot = 0; s.z = s.y; }
    const f = this.finger; if (f && this.t - f.t < 3) { this.a.lookAt(f.x - e.x, f.y - e.y + 150); this.d.lookAt(f.x - s.x, f.y - s.y + 130); } else { this.a.lookAt(Math.sin(this.t * 0.5) * 90, 10); this.d.lookAt(e.x - s.x, -10); }
    this.stepHerd(dt);
    if (this.lost) { this.lost.t += dt; const L = this.lost, b = BUSHES[L.bush]; L.h.n.rot = Math.sin(this.t * 3) * 0.03; L.h.n.y = b.y * this.h - 6 - Math.max(0, Math.sin(this.t * 1.3)) ** 3 * 22; if (L.t > 14 && this.idle > 3) { L.t = 6; sfx.neigh(); this.nodes.find((n) => n.tag === 'busk:' + L.bush)?.poke(6); this.d.react('point', 1.6); } }
    // Indbydelse: et af de mindst besøgte steder på skærmen hopper lidt. Kun ét ad gangen
    if (this.idle > 6 && this.t - this.asked > 4.5 && !this.leaving) { this.asked = this.t; const L = this.side ? RIGHT : LEFT, key = (p: Place) => (isEnv(p) ? store.rooms[p]?.items.length ?? 0 : besoeg(p)); this.marks.get(pick([...L].sort((x, y) => key(x) - key(y)).slice(0, 3)))!.poke(5); }
  }

  // ---- Billede ----
  drawBack(g: G) {
    const { w, h, t, part, camX } = this, sw = w * (1 + DEPTH) + 4;
    g.save(); g.translate(camX * (1 - DEPTH) - 2, 0); if (camX < 0) g.translate(camX * DEPTH, 0); else if (camX > w) g.translate((camX - w) * DEPTH, 0); sprite2(g, 'hhim' + part, sw, h * 0.46, (q) => hubSky(q, sw, h, part)); g.restore();
    // Landet i to halvdele, der overlapper lidt, så der ingen søm er
    for (const i of [0, 1]) { const x = i * w - (i ? 2 : 140), ww = w + 142; if (x > camX + w || x + ww < camX) continue; g.save(); g.translate(x, h * 0.1); sprite2(g, 'hland' + i + part, ww, h * 0.9 + 2, (q) => { q.translate(-x, -h * 0.1); hubBack(q, w * 2, h, part); }); g.restore(); }
    if (Math.abs(camX + w / 2 - w) < w / 2 + 230) this.water(g);
    const n = Math.min(store.games * 3, this.beds.length), fresh = n - 3;
    for (let i = 0; i < n; i++) { const b = this.beds[i], s = (i >= fresh ? this.grow : 1) * (0.66 + (i % 4) * 0.07); if (s <= 0 || b.x < camX - 30 || b.x > camX + w + 30) continue; g.save(); g.translate(b.x, b.y); g.rotate(Math.sin(t * 1.4 + i) * 0.06); g.scale(s, s); g.translate(0, -28); sprite(g, 'hfl' + (i % 6) + (i % 3), 70, 80, (q) => { q.translate(0, 28); flower(q, i, PAL[COL[i % 6]]); }); g.restore(); }
    if (this.lost) this.prints(g);
  }
  /** Vandfald, glimt i søen og lyskæden på broen. */
  private water(g: G) {
    const { w, h, t } = this, top = h * FALL + 6, H = h * 0.435 - top; g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath();
    for (let i = 0; i < 7; i++) { const x = w - 24 + i * 8, p = (t * 0.55 + i * 0.37) % 1, y = top + 8 + p * (H - 50); g.moveTo(x, y); g.lineTo(x + (i - 3) * 0.8, y + 34); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (let i = 0; i < 8; i++) { const x = w - 42 + i * 12, y = h * 0.44 + (i % 2) * 5, r = 7 + Math.sin(t * 4 + i * 1.7) * 3; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 9; i++) { const x = w - 96 + ((i * 71) % 192), y = h * (0.632 + ((i * 29) % 100) / 2300), l = 11 + Math.sin(t * 1.6 + i * 2) * 9; g.moveTo(x - l, y); g.lineTo(x + l, y); } g.stroke();
    // Én lampe mere på broen for hvert spil
    const n = Math.min(14, store.games), cs = ['#ff6258', '#ffcb3a', '#6cc4ef', '#ff8fba', '#8bd48f'];
    for (let i = 0; i < n; i++) { const dx = -BRIDGE.r + 20 + (i / 13) * (BRIDGE.r * 2 - 40), y = bridgeY(dx, h) - 47 + Math.sin((i * Math.PI) / 1.5) * 3, a = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.3); g.save(); g.translate(w + dx, y); g.globalAlpha = 0.45 * a; sprite(g, 'hglow' + (i % 5), 60, 60, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 28); gr.addColorStop(0, cs[i % 5]); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(-30, -30, 60, 60); }); g.globalAlpha = 1; sprite(g, 'hbulb' + (i % 5), 24, 28, (q) => { clay(q, circle(0, 3, 8), cs[i % 5], -5, 11, 2); fill(q, box(-4, -10, 8, 7, 2), '#fff3dc'); }); g.restore(); }
  }
  /** Hovspor, der lyser op ét efter ét hen mod gemmestedet. */
  private prints(g: G) {
    const L = this.lost!, P = L.prints, k = (this.t * 6) % (P.length + 8), night = this.part === 'nat';
    P.forEach((p, i) => { const on = clamp(1 - Math.abs(k - i) / 2.2); g.save(); g.translate(p.x, p.y); g.scale(1 + on * 0.35, 1 + on * 0.35); g.globalAlpha = 0.55 + on * 0.45; sprite(g, 'hhoof' + night, 30, 26, (q) => { q.scale(1, 0.8); line(q, night ? '#e8dcff' : '#8a5a3b', 6, (c) => c.arc(0, 0, 8, Math.PI * 0.75, Math.PI * 2.25)); }); g.restore(); });
  }
  drawFront(g: G) {
    if (this.part === 'dag') return;
    const { w, h, t, camX } = this, night = this.part === 'nat';
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = night ? '#bdb6ee' : '#ffe0cc'; g.fillRect(camX, 0, w, h); g.restore();
    // Varmt lys fra husene og broens lygter
    const glow = (x: number, y: number, r: number, a: number) => { if (x < camX - r || x > camX + w + r) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.translate(x, y); g.scale(r / 60, r / 60); sprite(g, 'hwarm', 120, 120, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 60); gr.addColorStop(0, 'rgba(255,206,110,.9)'); gr.addColorStop(0.4, 'rgba(255,180,90,.35)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); q.fillStyle = gr; q.fillRect(-60, -60, 120, 120); }, 0.6); g.restore(); };
    const k = night ? 0.6 : 0.28; for (const s of [-1, 1]) glow(w + s * (BRIDGE.r + 10), h * BRIDGE.y - 76, 74, k * 1.3);
    for (const id of ALL) { const n = this.marks.get(id)!; glow(n.x, n.y - (isEnv(id) ? 110 : 52), isEnv(id) ? 104 : 66, k * (0.62 + Math.sin(t * 2 + n.x) * 0.06)); }
    if (night) for (let i = 0; i < 18; i++) { const x = camX + w * (0.5 + 0.48 * Math.sin(i * 7.3 + t * 0.11)), y = h * (0.66 + 0.28 * Math.sin(i * 3.1 + t * 0.17)); glow(x, y, 15, clamp(0.5 + Math.sin(t * 2 + i * 2) * 0.5)); }
  }
}
/** Samlebogen som knap: åben bog med klistermærker. */
function bookButton(q: G) {
  shadow(q, 0, 50, 52, 0.22); clay(q, circle(0, 0, 48), '#ff6fa3', -48, 48, 7);
  q.translate(0, 3); clay(q, path((p) => { p.moveTo(-35, 21); p.lineTo(-33, -18); p.quadraticCurveTo(-16, -26, 0, -17); p.quadraticCurveTo(16, -26, 33, -18); p.lineTo(35, 21); p.quadraticCurveTo(16, 16, 0, 27); p.quadraticCurveTo(-16, 16, -35, 21); }), '#9b6bdf', -26, 27, 2);
  for (const s of [-1, 1]) fill(q, path((p) => { p.moveTo(0, 19); p.quadraticCurveTo(s * 15, 8, s * 30, 14); p.lineTo(s * 28, -22); p.quadraticCurveTo(s * 14, -29, 0, -20); p.closePath(); }), s < 0 ? '#fffdf6' : '#fff3dc');
  q.save(); q.translate(-15, -5); starPath(q, 10); q.fillStyle = '#ffcb3a'; q.fill(); q.translate(30, 0); q.beginPath(); heartPath(q, 7.5); q.fillStyle = '#ff6b8e'; q.fill(); q.restore(); line(q, 'rgba(120,80,60,.25)', 2.5, (c) => { c.moveTo(0, -19); c.lineTo(0, 18); });
}
function bush(q: G, c: string, right: boolean) {
  q.translate(0, 46); shadow(q, 0, 0, 84, 0.22);
  for (const [x, y, r] of [[-48, -20, 25], [48, -21, 26], [-22, -36, 30], [24, -38, 31], [0, -24, 32]]) clay(q, circle(x, y, r), y < -30 ? light(c, 0.07) : c, y - r, y + r, 4);
  fill(q, box(-66, -12, 132, 14, 7), dark(c, 0.08));
  for (const [x, y] of [[-46, -26], [-18, -46], [20, -30], [46, -34], [2, -12]]) { if (right) { fill(q, circle(x, y, 6), '#fffaf0'); fill(q, circle(x, y, 3), '#ff8fba'); } else fill(q, circle(x, y, 5), '#ff6b8e'); }
}

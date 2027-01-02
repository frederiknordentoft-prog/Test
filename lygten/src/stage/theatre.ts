// The camera, the walk from station to station, the colour that runs out into the pencil, and the paper ahead that is not drawn yet.
import { makeFrame, type Frame } from '../core/frame';
import { createGL, Target, type GL } from '../core/gl';
import { clamp, easeInOut, easeOut, lerp, smooth, stroll } from '../core/math';
import { LAMP } from '../core/palette';
import { profileAt } from '../paper/ground';
import { makeKit, type Kit } from '../paper/kit';
import { Post, type PageBox } from '../paper/post';
import { LayerBuilder, Mat } from '../paper/builder';
import { NAT, moveNat } from '../cast/nat';
import { SIF, moveSif } from '../cast/sif';
import { bakePuppet, Puppet } from './puppet';
import { CAM_Y, Show, TALL, type BakedSet, type CatPose, type Pose, type SetDef, type Station } from './set';
import { World } from './world';

/** Everything that matters fits in this width, whatever the shape of the screen. */
const WIDE = 15.2;
/** And never more than this is seen: a very wide picture is cut above and below instead. */
const WIDEST = 28;
/** The colour stops here, so far right of the middle; further on it is still pencil. */
const STOP = 13.2;
/** Right of a station the paper is bare from here on. */
const DRAWN = 19;
export type View = { /** The picture, in css px. */ x: number; y: number; w: number; h: number; bleed: [number, number, number, number] };
/** She jogs, tern/s; her steps are made for it. */
const PACE = 8;
/** Coming in from the side: quick at first, then she stops. */
const arrive = (t: number) => 1 - (1 - t) ** 2;
type Walk = { from: number; to: number; t: number; dur: number };

export class Theatre {
  readonly gl: GL; private kit: Kit; private post: Post; private target: Target | null = null;
  readonly f: Frame = makeFrame();
  private sif: Puppet; private nat: Puppet; private blob: Puppet;
  world: World | null = null; private def: SetDef | null = null;
  /** Which station, and seconds since it began to happen (-1 while it waits). */
  at = 0; t = -1; private walk: Walk | null = null;
  /** 0..1: how far this landscape has been drawn for the first time. */
  private opening = 1; private closing = 0;
  /** What burned, and how warm the picture was, when she walked on: it goes over into the next page while she walks, never from one picture to the next. */
  private was = { lamps: [] as Show['lamps'], lantern: { r: 1, k: 1 }, life: 0 }; private is: { lamps: Show['lamps']; lantern: { r: number; k: number } } = { lamps: [], lantern: { r: 1, k: 1 } };
  /** How far right the colour got at each station, and where the camera had gone when she walked on. */
  private edge: number[] = []; private left = { x: 0, y: 0, zoom: 1 }; private cam = { x: 0, y: 0, zoom: 1 };
  private now = 0; private snap = true; private last = { sif: 0, nat: 0, t: -1 };
  page: [number, number, number] = [0.957, 0.933, 0.875]; dim = 0; dpr = 1;
  view: View = { x: 0, y: 0, w: 100, h: 100, bleed: [0, 0, 0, 0] };
  /** 1 speeds nothing up; reading aloud never needs more. */
  onCue: (name: string, gain: number, pan: number) => void = () => {};
  onStep: (who: 'sif' | 'nat', kind: string) => void = () => {};
  private steps = { sif: 0, nat: 0 };

  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = createGL(canvas); this.kit = makeKit(this.gl); this.post = new Post(this.gl, this.kit);
    this.sif = new Puppet(this.gl, 'sif', SIF, bakePuppet(SIF)); this.nat = new Puppet(this.gl, 'nat', NAT, bakePuppet(NAT)); this.nat.order = -1; this.nat.setPlane('plan', -1); this.sif.setPlane('plan', 1);
    const blob = { parts: [{ name: 'skygge', at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { l.strip([[-1.25, 0], [0, 0.02], [1.25, 0]], (t) => 0.2 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, t))) + 0.01, { paint: '#0000FF', mat: Mat.shadow, shade: null, step: 0.1 }); } }] };
    this.blob = new Puppet(this.gl, 'skygge', blob, bakePuppet(blob));
  }
  resize(w: number, h: number, dpr: number) { this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }

  /** Put up a landscape and stand at one of its stations. */
  open(def: SetDef, baked: BakedSet, station = 0, done = false, draw = true) {
    this.close();
    this.def = def; this.world = new World(this.gl, this.kit, def, baked, [this.sif, this.nat]);
    this.edge = []; this.at = station; this.t = done ? def.stations[station]!.dur : -1; this.walk = null; this.opening = draw ? 0 : 1; this.closing = 0; this.snap = true;
  }
  close() { this.world?.dispose(); this.world = null; this.def = null; }
  get station(): Station | null { return this.def?.stations[this.at] ?? null; }
  get stations(): readonly Station[] { return this.def?.stations ?? []; }
  get walking() { return !!this.walk || this.opening < 1 || this.closing > 0; }
  get progress() { return this.walk ? this.walk.t : 1; }
  get happening() { const s = this.station; return !!s && this.t >= 0 && this.t < s.dur; }
  get done() { const s = this.station; return !!s && this.t >= s.dur; }
  /** What was read comes true. */
  happen() { if (this.t < 0) this.t = 0; }
  /** Straight to how it looks when it has happened. */
  finish() { const s = this.station; if (s) { this.t = s.dur; this.snap = true; } }
  /** Exactly how station i looks t seconds after it began (below 0: waiting, far beyond its end: long after). */
  seek(i: number, t: number) {
    const s = this.def?.stations[i]; if (!s) return;
    this.at = i; this.walk = null; this.opening = 1; this.closing = 0; this.after = 0; this.snap = true;
    // A short run-up, so that what follows after (steps, scarf, tail) has something to follow.
    const from = t < 0 ? 0 : Math.max(0, t - 0.6), n = 18;
    for (let k = 0; k <= n; k++) { const q = t < 0 ? -1 : from + ((t - from) * k) / n; this.now = 20 + i * 3 + (t < 0 ? k / 30 : q); this.f.time = this.now; this.t = Math.min(q, s.dur); this.after = Math.max(0, q - s.dur); this.pose(k ? 1 / 30 : 0); }
  }
  /** Walk on to the next station, or back. Backwards one is simply there. */
  go(i: number, done = false) {
    const d = this.def; if (!d || !d.stations[i]) return;
    const a = d.stations[this.at]!, b = d.stations[i]!;
    if (i === this.at + 1) { this.left = { ...this.cam }; this.was = { ...this.is, life: this.life }; if (this.t < a.dur) this.t = a.dur; const from = a.sifEnd ?? a.sif, far = Math.max(Math.abs(b.x - a.x), from && b.sif ? Math.abs(b.sif.x - from.x) : 0); this.walk = { from: this.at, to: i, t: 0, dur: clamp(far / (PACE * 0.78), 1.5, 4.6) + (b.gang ?? 0) }; this.at = i; this.t = -1; }
    else { this.at = i; this.walk = null; this.snap = true; this.t = -1; }
    if (done) { this.t = b.dur; }
  }
  /** She leaves the landscape for good: resolves when it has been rubbed out. */
  leave(): Promise<void> { this.closing = 1e-4; return new Promise((r) => { this.onLeft = r; }); }
  private onLeft: () => void = () => {};

  private ground(x: number) { return profileAt(this.def!.ground, x); }

  update(dt: number) {
    this.now += dt; this.f.time = this.now; this.f.dt = dt;
    const s = this.station; if (!s || !this.world) return;
    if (this.opening < 1) this.opening = Math.min(1, this.opening + dt / 2.1);
    else if (this.walk) { this.walk.t += dt / this.walk.dur; if (this.walk.t >= 1) this.walk = null; }
    else if (this.t >= 0 && this.t < s.dur) this.t = Math.min(s.dur, this.t + dt);
    if (this.closing > 0) { this.closing += dt / 1.2; if (this.closing >= 1) { this.closing = 1; const f = this.onLeft; this.onLeft = () => {}; f(); } }
    this.pose(dt);
  }

  /** Everything in the picture, from the clock alone. */
  private pose(dt: number) {
    const d = this.def!, w = this.world!, { f } = this, cur = d.stations[this.at]!, walk = this.walk, k = walk ? stroll(clamp(walk.t, 0, 1)) : 1;
    for (const p of w.puppets.values()) { p.reset(); p.def.idle?.(p, this.now); }
    w.night.clear(); w.bits.clear();
    const { sif, nat } = this, sp = cur.sif, prev = walk ? d.stations[walk.from]! : null;
    const show = new Show(w.puppets), over = walk ? smooth(0, 0.8, walk.t) : 1; show.now = this.now;
    // All stations hold their own things: what is behind has happened, what is ahead waits. Only the one in the picture, last, has a say over Sif, Nat and the lantern.
    const on = (i: number, live: boolean) => { const q = d.stations[i]!; show.t = i < this.at ? q.dur : i > this.at ? -1 : this.t; show.live = live && !walk; q.play?.(show); };
    show.sif = sif; show.nat = nat; show.say = { pose: 'staa', cat: 'staa' };
    for (let i = 0; i < d.stations.length; i++) if (i !== this.at) on(i, false);
    show.calm(); sif.reset(); nat.reset();
    // Who stands where, before anybody says otherwise.
    const place = (p: Puppet, now: { x: number; y?: number; flip?: 1 | -1 } | null | undefined, end: { x: number; y?: number; flip?: 1 | -1 } | undefined, was: { x: number; y?: number } | null | undefined) => {
      p.shown = !!now; if (!now) return;
      const q = this.t >= 0 && end ? end : now, along = this.t >= 0 && end ? easeInOut(clamp(this.t / Math.max(0.6, cur.dur * 0.8), 0, 1)) : 1;
      let x = this.t >= 0 && end ? lerp(now.x, end.x, along) : now.x, lift = lerp(now.y ?? 0, q.y ?? 0, along);
      p.flip = (along > 0.02 ? q.flip : now.flip) ?? now.flip ?? 1;
      if (this.t >= 0 && end && along < 0.98 && Math.abs(end.x - now.x) > 0.3) p.flip = end.x > now.x ? 1 : -1;
      if (walk && was) { const t = stroll(clamp(walk.t * 1.06 - (p === nat ? 0.06 : 0), 0, 1)); x = lerp(was.x, now.x, t); lift = lerp(was.y ?? 0, now.y ?? 0, t); if (t < 0.985) p.flip = now.x > was.x ? 1 : -1; }
      else if (walk) { x = lerp(now.x - 9, now.x, arrive(clamp(walk.t, 0, 1))); p.flip = 1; }
      if (this.opening < 1) { x = lerp(now.x - 9, now.x, arrive(clamp(this.opening * 1.1, 0, 1))); p.flip = 1; }
      if (this.closing > 0) { x += 8 * this.closing ** 1.5; p.flip = 1; }
      p.x = x; p.y = this.ground(x) + lift; p.mem.ground = this.ground(x);
    };
    place(sif, sp, cur.sifEnd, prev && (prev.sifEnd ?? prev.sif)); place(nat, cur.nat, cur.natEnd, prev && (prev.natEnd ?? prev.nat));
    const pose = (this.t >= cur.dur * 0.8 && cur.sifEnd?.pose) || sp?.pose || 'staa', cat = (this.t >= cur.dur * 0.8 && cur.natEnd?.pose) || cur.nat?.pose || 'staa';
    const say: { pose: Pose; cat: CatPose } = { pose: walk || this.opening < 1 ? 'staa' : pose, cat: walk || this.opening < 1 ? 'staa' : cat };
    show.say = say; on(this.at, true);
    // Steps and joints follow from where they ended up.
    const vs = this.snap ? 0 : clamp((sif.x - this.last.sif) / Math.max(dt, 1e-3), -14, 14), vn = this.snap ? 0 : clamp((nat.x - this.last.nat) / Math.max(dt, 1e-3), -14, 14);
    moveSif(sif, { pose: say.pose, now: this.now, dt, speed: vs * sif.flip, snap: this.snap, lit: show.lantern.k, sko: show.sko, hals: show.hals, graa: show.graa }); moveNat(nat, { pose: say.cat, now: this.now, dt, speed: vn * nat.flip, snap: this.snap });
    // Whoever turns round does it like a sheet of paper, edge on for a moment, unless the page has its own way of showing it.
    for (const p of [sif, nat]) {
      const v = p.mem.vend = this.snap || Math.abs(p.sx) < 0.99 || p.mem.vend === undefined ? p.flip : p.mem.vend + clamp(p.flip - p.mem.vend, -8 * dt, 8 * dt);
      if (v !== p.flip) { p.flip = v < 0 ? -1 : 1; p.sx *= Math.max(0.12, Math.sin(Math.abs(v) * Math.PI / 2)); }
    }
    sif.solve(); nat.solve(); for (const g of show.after) g();
    if (!this.snap) { this.pace('sif', sif, d.step ?? 'grus'); this.pace('nat', nat, 'pote'); }
    this.last.sif = sif.x; this.last.nat = nat.x;
    sif.solve(); w.walkers([{ x: sif.x, y: sif.y, vx: vs, w: 0.5 }, { x: nat.x, y: nat.y, vx: vn, w: 0.5 }]);
    // Light. The lantern burns a little unevenly.
    sif.joint('lygte').a *= show.lantern.r > 0 ? 1 : 0;
    if (walk) { const a = this.was.lantern, b = show.lantern; show.lantern = { r: lerp(a.r, b.r, over), k: lerp(a.k, b.k, over) }; }
    let lamps = show.lamps;
    if (walk) { // a lamp that burns on both pages just goes on burning
      const old = [...this.was.lamps];
      lamps = lamps.map((l) => { const i = old.findIndex((o) => Math.abs(o.x - l.x) + Math.abs(o.y - l.y) < 0.8), o = i < 0 ? null : old.splice(i, 1)[0]!; return o ? { ...l, r: lerp(o.r, l.r, over), k: lerp(o.k, l.k, over) } : { ...l, k: l.k * over }; });
      lamps.push(...old.map((l) => ({ ...l, k: l.k * (1 - over) })));
    }
    this.is = { lamps, lantern: show.lantern };
    const lit = show.lantern.k * (sif.shown ? 1 : 0), flame = 1 + 0.03 * Math.sin(this.now * 7.1) + 0.02 * Math.sin(this.now * 11.7), at = sif.point('lygte', 0, 0.56), reach = d.lygte ?? { r: 7.5, k: 1 };
    if (lit > 0.01) w.night.put({ x: at.x, y: at.y, r: reach.r * show.lantern.r * flame * (0.5 + 0.5 * lit), k: reach.k * lit, c: LAMP });
    for (const l of [...lamps, ...(d.lamps ?? [])].filter((l) => l.k > 0.01 && Math.abs(l.x - f.camX) < 24).sort((a, b) => Math.abs(a.x - f.camX) - Math.abs(b.x - f.camX))) w.night.put(l);
    for (const b of show.bursts) w.bits.burst(b, this.t + this.after);
    for (const c of show.cues) if (this.t >= c.at && this.last.t < c.at && this.t - c.at < 0.4 && !walk) this.onCue(c.name, c.gain, 0);
    this.last.t = this.t;
    // Camera.
    const c = this.cam = walk ? { x: lerp(this.left.x, show.cam.x, k), y: lerp(this.left.y, show.cam.y, k), zoom: lerp(this.left.zoom, show.cam.zoom, k) } : show.cam;
    const a = prev ?? cur, zoom = lerp(a.zoom ?? 1, cur.zoom ?? 1, k), quake = f.reducedMotion ? 0 : show.quake;
    f.camX = lerp(a.x, cur.x, k) + quake * 0.4 * Math.sin(this.now * 31) + c.x; this.camY = lerp(a.y ?? 0, cur.y ?? 0, k) + CAM_Y + quake * Math.sin(this.now * 38 + 1) + c.y; this.zoom = zoom * c.zoom; this.lens();
    for (const x of d.weather ?? []) w.bits.weather(x, f, this.now, this.zoom);
    // Colour behind her, pencil where she stands, bare paper ahead.
    const half = this.view.w > 0 ? Math.min(WIDEST, Math.max(WIDE, (TALL * this.view.w) / this.view.h)) / 2 / this.zoom : 0, edge = (i: number, x = 0) => (this.edge[i] = Math.max(this.edge[i] ?? 0, d.stations[i]!.x + Math.max(STOP, half + x + 0.8)));
    const first = this.at === 0 || !d.stations[this.at - 1], start = cur.farve ?? 0, run = this.t - start, from = cur.fra ?? { x: at.x, y: at.y };
    f.doneX = first ? -1e6 : 0; if (!first) { const e = edge(this.at - 1, -9); f.doneX = lerp(e, Math.min(e, cur.x - 7.5), k); } f.stopX = d.stations[this.at + 1] ? edge(this.at, walk ? -9 : c.x) : 1e6; f.revealX = from.x; f.revealY = from.y; f.revealR = this.t < 0 || run < 0 ? 0 : 2 + 3.4 * run + 4.2 * run * run; if (this.t < 0 || run < 0) f.revealR = 0.0;
    if (this.t >= cur.dur && this.snap && !this.after) f.revealR = 200;
    if (this.t >= cur.dur) this.after += dt; else this.after = 0;
    if (this.after > 0) { const q = run + this.after; f.revealR = Math.max(f.revealR, 2 + 3.4 * q + 4.2 * q * q); }
    const ahead = d.stations[this.at + 1] ? Math.max(cur.x + DRAWN, this.edge[this.at]! + 3) : cur.x + 40; f.drawnX = walk ? lerp(Math.max(d.stations[walk.from]!.x + DRAWN, this.edge[walk.from]! + 3), ahead, easeOut(clamp(walk.t * 1.15, 0, 1))) : ahead;
    if (this.opening < 1) f.drawnX = lerp(cur.x - 20, ahead, easeInOut(this.opening));
    this.life = walk ? this.was.life * (1 - over) : clamp((f.revealR - 5) / 14, 0, 1); this.snap = false;
  }
  private zoom = 1; private camY = CAM_Y; private life = 0; private after = 0;
  /** A sound each time a foot is put down. */
  private pace(who: 'sif' | 'nat', p: Puppet, kind: string) { const n = Math.floor((p.mem.fase ?? 0) / Math.PI); if (n !== this.steps[who]) { this.steps[who] = n; if (p.shown) this.onStep(who, kind); } }

  /** How much is seen, and how large. Painting twice from the same clock has to give the same picture, so nothing here builds on what was there. */
  private lens(): [number, number] {
    const { f, view: v, dpr } = this, scale = f.quality === 2 ? 1 : f.quality === 1 ? 0.85 : 0.7, W = Math.max(16, Math.round(v.w * dpr * scale)), H = Math.max(16, Math.round(v.h * dpr * scale));
    f.resX = W; f.resY = H; f.dpr = dpr; f.ppt = Math.max(Math.min(H / TALL, W / WIDE), W / WIDEST) * this.zoom;
    // In a tall picture the ground keeps its place from below.
    f.camY = this.camY - (H / f.ppt - TALL / this.zoom) * 0.22; return [W, H];
  }
  render() {
    const { gl, f, view: v, dpr, world } = this;
    const unit = Math.max(1, Math.min(this.canvas.width, this.canvas.height) / 820), [W, H] = this.lens();
    if (!this.target || this.target.w !== W || this.target.h !== H) { this.target?.dispose(); this.target = new Target(gl, W, H, { depth: true }); }
    this.target.bind([1, 1, 1, 1]);
    if (world) world.draw(f, this.blob);
    const box: PageBox = { x: v.x * dpr, y: v.y * dpr, w: v.w * dpr, h: v.h * dpr, bleed: v.bleed };
    this.post.draw(this.target, f, box, this.page, world?.grade ?? { warm: [1, 1, 1], cool: [1, 1, 1], sun: [0.5, 0.5] }, this.life, world ? 1 - smooth(0.1, 1, this.closing) : 0, unit * (dpr > 1 ? 1 : 1), this.dim);
  }
}

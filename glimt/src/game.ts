import type { AudioEngine } from './audio/audio';
import { S_BASH, S_BUILD, S_DIG, S_MINE, S_SPLAT, SKILL_COUNT, TICK_HZ } from './sim/constants';
import { buildMask, type LevelDef, type PlanStep } from './sim/level';
import { planTick } from './sim/plan';
import { previewPath, type PathPreview } from './sim/preview';
import { START_DELAY, Sim, type Walker } from './sim/sim';
import { Renderer, type View } from './render/renderer';
import { skillRGB, THEMES } from './render/theme';

export type Phase = 'demo' | 'intro' | 'play' | 'over';

export interface Result {
  saved: number;
  total: number;
  need: number;
  stars: number;
  won: boolean;
}

const DT = 1 / TICK_HZ;
const PATH_EVERY = 2; // ticks between look-ahead refreshes at fast-forward
const masks = new Map<string, Uint8Array>();
const maskOf = (def: LevelDef) => {
  let m = masks.get(def.id);
  if (!m) {
    m = buildMask(def);
    masks.set(def.id, m);
  }
  return m;
};

interface Ptr {
  x: number;
  y: number;
  sx: number;
  sy: number;
  type: string;
}

export class Game {
  sim!: Sim;
  def!: LevelDef;
  phase: Phase = 'demo';
  view: View = { x: 0, y: 0, scale: 2 };
  selected = 0;
  /** Player setting: show the look-ahead path for the aimed walker. */
  showPath = true;
  speed = 1;
  paused = false;
  rewinding = false;
  onEnd: ((r: Result) => void) | null = null;
  onDeny: ((skill: number) => void) | null = null;
  onAssign: ((skill: number) => void) | null = null;
  insets = { top: 76, bottom: 108, left: 12, right: 12 };

  private acc = 0;
  private time = 0;
  private rwTime = 0;
  private endTimer = -1;
  private flash = new Map<number, number>();
  private exitPulse: number[] = [];
  private combo = 0;
  private lastSave = -9;
  private intensityT = 0;
  private demoPlan: PlanStep[] = [];
  private demoEnd = -1;
  private ptrs = new Map<number, Ptr>();
  private mode: 'none' | 'aim' | 'pan' | 'pinch' = 'none';
  private aimId = -1;
  private hoverId = -1;
  private path: PathPreview | null = null;
  private pathKey = '';
  private panStart = { x: 0, y: 0, vx: 0, vy: 0 };
  private pinch = { d: 1, mx: 0, my: 0, scale: 1, wx: 0, wy: 0 };
  private cssW = 1;
  private cssH = 1;
  private fade = 1;
  private fadeTo = 0;
  private frameTimes: number[] = [];
  private goodFrames = 0;

  constructor(readonly renderer: Renderer, readonly audio: AudioEngine) {}

  // ---------------- level lifecycle ----------------

  load(def: LevelDef, phase: Phase): void {
    this.def = def;
    this.sim = new Sim(def, maskOf(def));
    this.renderer.setLevel(this.sim, THEMES[def.world]);
    this.phase = phase;
    this.paused = false;
    this.rewinding = false;
    this.speed = 1;
    this.acc = 0;
    this.endTimer = -1;
    this.flash.clear();
    this.exitPulse = def.exits.map(() => 0);
    this.combo = 0;
    this.selected = this.firstSkill();
    this.demoPlan = phase === 'demo' ? (def.solution ?? []).slice() : [];
    this.demoEnd = -1;
    this.ptrs.clear();
    this.mode = 'none';
    this.aimId = -1;
    this.hoverId = -1;
    this.pathKey = '';
    this.fade = 1;
    this.fadeTo = 0;
    this.fitCamera(true);
    this.audio.setRewinding(false);
    this.audio.setPaused(false);
    this.audio.setSpeed(1);
  }

  restart(): void {
    this.load(this.def, this.phase === 'demo' ? 'demo' : 'play');
    if (this.phase === 'play') this.audio.sfx('portal');
  }

  start(): void {
    this.phase = 'play';
    this.audio.sfx('portal');
  }

  firstSkill(): number {
    for (let i = 0; i < SKILL_COUNT; i++) if ((this.sim?.skills[i] ?? 0) > 0) return i;
    return 0;
  }

  select(i: number): void {
    if (this.sim.skills[i] <= 0) {
      this.audio.sfx('deny');
      this.onDeny?.(i);
      return;
    }
    this.selected = i;
    this.audio.sfx('select', { pitch: i });
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.audio.setPaused(this.paused);
    this.audio.sfx('ui');
  }

  toggleSpeed(): void {
    this.speed = this.speed === 1 ? 3 : 1;
    this.audio.setSpeed(this.speed);
    this.audio.sfx('ui');
  }

  endNow(): void {
    if (this.phase !== 'play') return;
    this.finish();
  }

  rewindStart(): void {
    if (this.phase === 'demo' || this.phase === 'intro' || this.rewinding) return;
    if (this.sim.tick <= this.sim.minTick) return;
    this.rewinding = true;
    this.rwTime = 0;
    this.pathKey = '';
    this.endTimer = -1;
    if (this.phase === 'over') this.phase = 'play';
    this.renderer.particles.n = 0;
    this.audio.sfx('rewind');
    this.audio.setRewinding(true);
  }

  rewindEnd(): void {
    if (!this.rewinding) return;
    this.rewinding = false;
    this.sim.commitRewind();
    this.audio.setRewinding(false);
  }

  /** Jumps back a fixed time (used from the result card). */
  rewindBy(seconds: number): void {
    this.sim.rewindTo(Math.max(this.sim.minTick, this.sim.tick - Math.round(seconds * TICK_HZ)));
    this.sim.commitRewind();
    this.pathKey = '';
    this.phase = 'play';
    this.endTimer = -1;
    this.paused = true;
    this.audio.setPaused(true);
    this.audio.sfx('rewind');
  }

  get rewindSeconds(): number {
    return this.sim ? this.sim.tick / TICK_HZ : 0;
  }

  private finish(): void {
    if (this.phase !== 'play') return;
    this.phase = 'over';
    this.rewindEnd();
    const s = this.sim;
    const r: Result = { saved: s.saved, total: s.def.total, need: s.def.need, stars: s.stars(), won: s.saved >= s.def.need };
    this.audio.sfx(r.won ? 'win' : 'lose');
    this.onEnd?.(r);
  }

  // ---------------- camera ----------------

  resize(w: number, h: number): void {
    this.cssW = w;
    this.cssH = h;
    if (this.def) this.fitCamera(false);
  }

  private fitScale(): number {
    const d = this.def;
    const aw = this.cssW - this.insets.left - this.insets.right;
    const ah = this.cssH - this.insets.top - this.insets.bottom;
    return Math.min(aw / d.w, ah / d.h);
  }

  private minScale(): number {
    return Math.min(this.fitScale(), 1.6) * 0.92;
  }

  fitCamera(reset: boolean): void {
    if (!this.def) return;
    const fit = this.fitScale();
    if (reset || this.view.scale < this.minScale()) {
      this.view.scale = Math.max(fit, Math.min(1.7, this.cssH / 260));
      if (this.phase === 'demo') this.view.scale = Math.max(this.cssH / this.def.h, this.cssW / this.def.w) * 1.02;
      const s = this.def.start[0];
      const visH = (this.cssH - this.insets.top - this.insets.bottom) / this.view.scale;
      this.view.x = s.x - this.cssW / this.view.scale / 2;
      this.view.y = this.phase === 'demo' ? 0 : s.y + 50 - visH / 2 - this.insets.top / this.view.scale;
    }
    this.clampView();
  }

  private clampView(): void {
    const d = this.def;
    const v = this.view;
    const visW = this.cssW / v.scale;
    const top = this.phase === 'demo' ? 0 : this.insets.top / v.scale;
    const bot = this.phase === 'demo' ? 0 : this.insets.bottom / v.scale;
    const visH = this.cssH / v.scale;
    const playH = visH - top - bot;
    if (visW >= d.w) v.x = (d.w - visW) / 2;
    else v.x = Math.max(-40 / v.scale, Math.min(d.w - visW + 40 / v.scale, v.x));
    if (playH >= d.h) v.y = (d.h - playH) / 2 - top;
    else v.y = Math.max(-top - 20 / v.scale, Math.min(d.h - visH + bot + 20 / v.scale, v.y));
  }

  zoomAt(sx: number, sy: number, k: number): void {
    const v = this.view;
    const wx = v.x + sx / v.scale;
    const wy = v.y + sy / v.scale;
    v.scale = Math.max(this.minScale(), Math.min(5, v.scale * k));
    v.x = wx - sx / v.scale;
    v.y = wy - sy / v.scale;
    this.clampView();
  }

  pan(dx: number, dy: number): void {
    this.view.x += dx / this.view.scale;
    this.view.y += dy / this.view.scale;
    this.clampView();
  }

  // ---------------- input ----------------

  private pick(sx: number, sy: number, touch: boolean): Walker | null {
    const v = this.view;
    const r = touch ? 38 : 22;
    let best: Walker | null = null;
    let bestD = Infinity;
    for (const w of this.sim.walkers) {
      if (w.st >= S_SPLAT) continue;
      const px = (w.x - v.x) * v.scale;
      const py = (w.y - 6 - v.y) * v.scale;
      const d = Math.hypot(px - sx, py - sy);
      if (d > r + 4 * v.scale) continue;
      // Prefer glimts that can take the skill; among those, prefer one that is not already digging or
      // building, so a tap near a busy worker doesn't cut its job short by accident. A worker alone in
      // range can still be retasked on purpose.
      const busy = w.st === S_BUILD || w.st === S_BASH || w.st === S_MINE || w.st === S_DIG;
      const score = d - (this.sim.canAssign(w, this.selected) ? (busy ? 500 : 1000) : 0);
      if (score < bestD) {
        bestD = score;
        best = w;
      }
    }
    return best;
  }

  private canTouchWorld(): boolean {
    return this.phase === 'play' && !this.rewinding;
  }

  pointerDown(id: number, x: number, y: number, type: string, button: number): void {
    this.audio.unlock();
    this.ptrs.set(id, { x, y, sx: x, sy: y, type });
    if (this.ptrs.size === 1) {
      const cand = this.canTouchWorld() && button === 0 ? this.pick(x, y, type !== 'mouse') : null;
      if (cand) {
        this.mode = 'aim';
        this.aimId = cand.id;
      } else {
        this.mode = 'pan';
        this.panStart = { x, y, vx: this.view.x, vy: this.view.y };
      }
    } else if (this.ptrs.size === 2) {
      const [a, b] = [...this.ptrs.values()];
      this.mode = 'pinch';
      this.aimId = -1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      this.pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), mx, my, scale: this.view.scale, wx: this.view.x + mx / this.view.scale, wy: this.view.y + my / this.view.scale };
    }
  }

  pointerMove(id: number, x: number, y: number, type: string, buttons: number): void {
    const p = this.ptrs.get(id);
    if (!p) {
      if (type === 'mouse' && buttons === 0 && this.canTouchWorld()) this.hoverId = this.pick(x, y, false)?.id ?? -1;
      return;
    }
    p.x = x;
    p.y = y;
    if (this.mode === 'aim') {
      const c = this.pick(x, y, p.type !== 'mouse');
      this.aimId = c ? c.id : -1;
      if (!c && Math.hypot(x - p.sx, y - p.sy) > 30) {
        this.mode = 'pan';
        this.panStart = { x, y, vx: this.view.x, vy: this.view.y };
      }
    } else if (this.mode === 'pan') {
      this.view.x = this.panStart.vx - (x - this.panStart.x) / this.view.scale;
      this.view.y = this.panStart.vy - (y - this.panStart.y) / this.view.scale;
      this.clampView();
    } else if (this.mode === 'pinch' && this.ptrs.size >= 2) {
      const [a, b] = [...this.ptrs.values()];
      const d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const v = this.view;
      v.scale = Math.max(this.minScale(), Math.min(5, (this.pinch.scale * d) / this.pinch.d));
      v.x = this.pinch.wx - mx / v.scale;
      v.y = this.pinch.wy - my / v.scale;
      this.clampView();
    }
  }

  pointerUp(id: number): void {
    const p = this.ptrs.get(id);
    if (!p) return;
    this.ptrs.delete(id);
    if (this.mode === 'aim' && this.aimId >= 0 && this.canTouchWorld()) {
      const w = this.sim.walkers[this.aimId];
      if (w) this.tryAssign(w);
    }
    if (this.ptrs.size === 0) {
      this.mode = 'none';
      this.aimId = -1;
    } else if (this.ptrs.size === 1) {
      const q = [...this.ptrs.values()][0];
      this.mode = 'pan';
      this.panStart = { x: q.x, y: q.y, vx: this.view.x, vy: this.view.y };
    }
  }

  pointerCancel(id: number): void {
    this.ptrs.delete(id);
    if (this.ptrs.size === 0) {
      this.mode = 'none';
      this.aimId = -1;
    }
  }

  pointerLeave(): void {
    this.hoverId = -1;
  }

  private tryAssign(w: Walker): void {
    const sk = this.selected;
    if (this.sim.assign(w, sk)) {
      this.onAssign?.(sk);
      if (this.sim.skills[sk] <= 0) {
        // Out of this skill: move the selection to the next one that is left.
        for (let k = 1; k <= SKILL_COUNT; k++) {
          const j = (sk + k) % SKILL_COUNT;
          if (this.sim.skills[j] > 0) {
            this.selected = j;
            break;
          }
        }
      }
    } else {
      this.audio.sfx('deny');
      this.onDeny?.(sk);
    }
  }

  // ---------------- frame ----------------

  private pan2(x: number): number {
    const v = this.view;
    const cx = v.x + this.cssW / v.scale / 2;
    return Math.max(-1, Math.min(1, ((x - cx) / (this.cssW / v.scale / 2)) * 0.8));
  }

  private handleEvents(): void {
    const ev = this.sim.events;
    const P = this.renderer.particles;
    const th = THEMES[this.def.world];
    for (const e of ev) {
      const pan = this.pan2(e.x);
      switch (e.k) {
        case 'spawn':
          P.burst(e.x, e.y - 4, 14, 40, 0.6, 2.2, th.entrance, 0, 0, 10);
          this.renderer.addLight(e.x, e.y, 60, th.entrance, 1.2, 0.4);
          this.audio.sfx('spawn', { pan });
          break;
        case 'assign': {
          const c = skillRGB(e.a);
          P.burst(e.x, e.y - 6, 22, 70, 0.55, 1.8, c, 0, 0, 0);
          this.renderer.ring(e.x, e.y - 6, 22, c, 0.5);
          this.renderer.addLight(e.x, e.y - 6, 60, c, 1.4, 0.35);
          this.flash.set(e.id, 1);
          this.audio.sfx('assign', { pitch: e.a, pan });
          break;
        }
        case 'dig': {
          const n = Math.min(10, 2 + (e.a >> 3));
          for (let i = 0; i < n; i++) {
            const c = Math.random() < 0.5 ? th.earthC : th.earthB;
            P.add(e.x + (Math.random() - 0.5) * 8, e.y + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 60, -20 - Math.random() * 50, 0.7 + Math.random() * 0.5, 1 + Math.random() * 1.2, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, 1, 220);
          }
          P.burst(e.x, e.y, 3, 25, 0.8, 3.5, th.fog, 0, -10, 0);
          if (th.veinAmt > 0.5) P.burst(e.x, e.y, 2, 50, 0.4, 1, th.vein, 0, 0, 0);
          this.audio.sfx('dig', { pan, vol: 0.8 });
          break;
        }
        case 'build':
          P.burst(e.x, e.y, 8, 30, 0.5, 1.5, th.brick, 0, -30, 0);
          this.renderer.addLight(e.x, e.y, 34, th.brick, 1, 0.3);
          this.audio.sfx('build', { pitch: e.a, pan });
          break;
        case 'buildEnd':
          this.audio.sfx('buildEnd', { pan });
          break;
        case 'jump':
          P.burst(e.x, e.y, 8, 30, 0.4, 2.5, th.fog, 0, 0, 0);
          this.audio.sfx('jump', { pan });
          break;
        case 'land':
          P.burst(e.x, e.y, 5, 22, 0.4, 2.5, th.fog, 0, 0, 0);
          this.audio.sfx('land', { pan, vol: Math.min(1, e.a / 40) });
          break;
        case 'float':
          P.burst(e.x, e.y - 12, 10, 26, 0.6, 1.5, [0.5, 1, 0.8], 0, 0, 0);
          this.audio.sfx('float', { pan });
          break;
        case 'block':
          this.renderer.ring(e.x, e.y - 6, 28, [1, 0.45, 0.4], 0.6);
          this.audio.sfx('block', { pan });
          break;
        case 'splat':
          P.burst(e.x, e.y - 4, 34, 90, 0.9, 1.8, [1, 0.8, 0.45], 0, 80, 20);
          for (let i = 0; i < 5; i++) P.add(e.x + (Math.random() - 0.5) * 6, e.y - 6, (Math.random() - 0.5) * 10, -18 - Math.random() * 14, 1.6, 2.4, 1, 0.9, 0.6, 0, -6);
          this.renderer.addLight(e.x, e.y - 4, 90, [1, 0.7, 0.4], 2.2, 0.5);
          this.audio.sfx('splat', { pan });
          break;
        case 'burn':
          P.burst(e.x, e.y - 4, 24, 70, 0.9, 2, [1, 0.5, 0.15], 0, -60, 30);
          P.burst(e.x, e.y - 4, 8, 20, 1.4, 5, [0.5, 0.5, 0.55], 0.25, -30, 20);
          this.audio.sfx('burn', { pan });
          break;
        case 'lost':
          this.audio.sfx('splat', { pan, vol: 0.4 });
          break;
        case 'exit': {
          const i = this.def.exits.findIndex((x) => x.x === e.x && x.y === e.y);
          if (i >= 0) this.exitPulse[i] = 1;
          P.burst(e.x, e.y - 12, 26, 80, 0.8, 1.8, th.portalRim, 0, 0, 20);
          this.renderer.addLight(e.x, e.y - 14, 140, th.portalRim, 2.2, 0.6);
          this.renderer.ring(e.x, e.y - 13, 34, th.portalRim, 0.7);
          this.combo = this.time - this.lastSave < 1.4 ? this.combo + 1 : 0;
          this.lastSave = this.time;
          this.audio.sfx('saved', { pitch: this.combo, pan });
          break;
        }
        case 'clang':
          P.burst(e.x, e.y, 14, 90, 0.35, 1.2, th.steelEdge, 0, 120, 10);
          this.audio.sfx('deny', { pan, vol: 0.6 });
          break;
      }
    }
    ev.length = 0;
  }

  /** Advances the game by real time dt (seconds) and draws. */
  frame(dt: number): void {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    const sim = this.sim;
    if (!sim) return;

    if (this.rewinding) {
      this.rwTime += dt;
      const rate = TICK_HZ * (2 + Math.min(this.rwTime, 1.6) * 4);
      const target = Math.max(sim.minTick, Math.floor(sim.tick - rate * dt));
      if (target < sim.tick) sim.rewindTo(target);
      if (sim.tick <= sim.minTick) this.rewindEnd();
    } else if (this.phase === 'demo' || (this.phase === 'play' && !this.paused)) {
      this.acc += dt * this.speed;
      let steps = 0;
      while (this.acc >= DT && steps < 12) {
        if (this.phase === 'demo') planTick(sim, this.demoPlan);
        sim.step();
        this.acc -= DT;
        steps++;
        if (this.phase === 'play' && sim.done && this.endTimer < 0) this.endTimer = 1.1;
      }
      if (steps === 12) this.acc = 0;
    }
    this.handleEvents();

    if (this.endTimer > 0 && this.phase === 'play' && !this.rewinding) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finish();
    }
    if (this.phase === 'demo') {
      if (sim.done && this.demoEnd < 0) this.demoEnd = this.time + 2.5;
      if (this.demoEnd > 0 && this.time > this.demoEnd) this.fadeTo = 1;
      if (this.fadeTo === 1 && this.fade > 0.98) this.load(this.def, 'demo');
      // slow drift across the scene
      this.view.x += Math.sin(this.time * 0.07) * dt * 4;
      this.clampView();
    }

    this.intensityT -= dt;
    if (this.intensityT <= 0) {
      this.intensityT = 0.5;
      this.audio.setIntensity(this.def.total ? sim.moving / this.def.total : 0);
    }
    for (const [id, f] of this.flash) {
      const n = f - dt * 3;
      if (n <= 0) this.flash.delete(id);
      else this.flash.set(id, n);
    }
    this.exitPulse = this.exitPulse.map((p) => Math.max(0, p - dt * 2.2));
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 3.5);

    const alpha = this.paused || this.phase !== 'play' ? (this.phase === 'demo' ? this.acc / DT : 1) : this.acc / DT;
    const aimW = this.aimId >= 0 ? sim.walkers[this.aimId] : this.hoverId >= 0 ? sim.walkers[this.hoverId] : null;
    let aim = null;
    if (aimW && aimW.st < S_SPLAT && this.canTouchWorld()) {
      const ok = sim.canAssign(aimW, this.selected);
      const a = Math.min(1, alpha);
      aim = {
        x: aimW.px + (aimW.x - aimW.px) * a,
        y: aimW.py + (aimW.y - aimW.py) * a,
        color: ok ? skillRGB(this.selected) : [1, 0.35, 0.3],
        strength: ok ? 1 : 0.7,
        path: ok && this.showPath ? this.aimPath(aimW) : null,
      };
    }
    const open = Math.min(1, Math.max(0, (sim.tick - 4) / (START_DELAY - 8)));
    this.renderer.frame(
      {
        sim,
        alpha: Math.min(1, alpha),
        time: this.time,
        view: this.view,
        aim,
        rewind: this.rewinding ? 1 : 0,
        fade: this.fade,
        exitPulse: this.exitPulse,
        entranceOpen: this.phase === 'intro' ? 0.15 : sim.spawned >= this.def.total ? 0.2 : open,
        flash: this.flash,
      },
      dt,
    );
    this.adaptResolution(dt);
  }

  /** Look-ahead for the aimed walker, refreshed only when target, skill, moment or inputs change. */
  private aimPath(w: Walker): PathPreview | null {
    const s = this.sim;
    const tick = this.speed > 1 && !this.paused ? s.tick - (s.tick % PATH_EVERY) : s.tick;
    const key = `${w.id}:${this.selected}:${tick}:${s.inputs.length}`;
    if (key !== this.pathKey) {
      this.pathKey = key;
      this.path = previewPath(s, w, this.selected);
    }
    return this.path;
  }

  private adaptResolution(dt: number): void {
    const ft = this.frameTimes;
    ft.push(dt);
    if (ft.length < 45) return;
    const avg = ft.reduce((a, b) => a + b, 0) / ft.length;
    ft.length = 0;
    const r = this.renderer;
    if (avg > 0.021 && r.renderScale > 0.55) {
      r.resize(this.cssW, this.cssH, r.dpr, Math.max(0.55, r.renderScale - 0.12));
      this.goodFrames = 0;
    } else if (avg < 0.0135) {
      this.goodFrames++;
      if (this.goodFrames > 5 && r.renderScale < 1) {
        r.resize(this.cssW, this.cssH, r.dpr, Math.min(1, r.renderScale + 0.08));
        this.goodFrames = 0;
      }
    }
  }
}

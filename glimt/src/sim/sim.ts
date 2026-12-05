import {
  BASH_PERIOD, BASH_SEARCH, BLOCK_REACH, BODY_H, BRICK, BRICKS, BUILD_PERIOD, BURN_TICKS, DIG_PERIOD, EXIT_TICKS, FALL_SPEED,
  FLOAT_OPEN, HOIST_TICKS, JUMP_VX, JUMP_VY, KEYFRAME_EVERY, MAX_FALL, MINE_PERIOD, SHRUG_TICKS, SK_BASH, SK_BLOCK,
  SK_BUILD, SK_CLIMB, SK_DIG, SK_FLOAT, SK_JUMP, SK_MINE, SPLAT_TICKS, STEP_DOWN, STEP_UP, S_BASH, S_BLOCK, S_BUILD,
  S_BURN, S_CLIMB, S_DEAD, S_DIG, S_EXIT, S_FALL, S_FLOAT, S_HOIST, S_JUMP, S_MINE, S_SAVED, S_SHRUG, S_SPLAT, S_WALK,
} from './constants';
import { buildMask, skillsOf, type LevelDef, type Move } from './level';
import { Terrain } from './terrain';

export const START_DELAY = 45;

export class Walker {
  id = 0;
  x = 0;
  y = 0;
  px = 0; // position at the start of the tick, for render interpolation
  py = 0;
  dir = 1;
  st = S_FALL;
  t = 0; // ticks in current state
  fall = 0;
  jt = 0;
  bricks = 0;
  climber = false;
  floater = false;
  age = 0;

  copy(o: Walker): this {
    this.id = o.id;
    this.x = o.x;
    this.y = o.y;
    this.px = o.px;
    this.py = o.py;
    this.dir = o.dir;
    this.st = o.st;
    this.t = o.t;
    this.fall = o.fall;
    this.jt = o.jt;
    this.bricks = o.bricks;
    this.climber = o.climber;
    this.floater = o.floater;
    this.age = o.age;
    return this;
  }
}

export type EvKind =
  | 'spawn' | 'assign' | 'dig' | 'build' | 'buildEnd' | 'jump' | 'land' | 'float' | 'block' | 'splat' | 'burn'
  | 'lost' | 'exit' | 'clang';
export interface SimEvent {
  k: EvKind;
  x: number;
  y: number;
  a: number; // kind-specific: skill, brick index, fall distance, cleared pixels...
  id: number;
}

interface Keyframe {
  tick: number;
  walkers: Walker[];
  spawned: number;
  saved: number;
  lost: number;
  skills: number[];
  logLen: number;
  inputPtr: number;
}

const LIVE_END = S_SPLAT; // states >= this are no longer controllable
const isLive = (w: Walker) => w.st < LIVE_END;

export class Sim {
  readonly def: LevelDef;
  readonly terrain: Terrain;
  walkers: Walker[] = [];
  tick = 0;
  spawned = 0;
  saved = 0;
  lost = 0;
  skills: number[];
  inputs: Move[] = [];
  inputPtr = 0;
  events: SimEvent[] = [];
  silent = false;
  private keys: Keyframe[] = [];
  private history = true; // keyframes for rewind; a look-ahead copy goes without

  constructor(def: LevelDef, baseMask?: Uint8Array) {
    this.def = def;
    const mask = baseMask ? baseMask.slice() : buildMask(def);
    this.terrain = new Terrain(def.w, def.h, mask);
    this.skills = skillsOf(def);
  }

  // ---------------- public API ----------------

  /** Walkers still in play (not saved, not lost). */
  get active(): number {
    let n = 0;
    for (const w of this.walkers) if (isLive(w)) n++;
    return n + (this.def.total - this.spawned);
  }

  /** Walkers in play that are not blockers. */
  get moving(): number {
    let n = 0;
    for (const w of this.walkers) if (isLive(w) && w.st !== S_BLOCK) n++;
    return n + (this.def.total - this.spawned);
  }

  /** Nothing left to happen: everyone released, and nobody but blockers still in play. */
  get done(): boolean {
    if (this.spawned < this.def.total) return false;
    for (const w of this.walkers) if (w.st !== S_DEAD && w.st !== S_SAVED && w.st !== S_BLOCK) return false;
    return true;
  }

  stars(): number {
    const d = this.def;
    if (this.saved >= d.best) return 3;
    if (this.saved >= d.good) return 2;
    if (this.saved >= d.need) return 1;
    return 0;
  }

  canAssign(w: Walker, sk: number): boolean {
    if (!isLive(w) || this.skills[sk] <= 0) return false;
    const st = w.st;
    const grounded = this.terrain.solid(w.x, w.y + 1);
    const onFoot = st === S_WALK || st === S_SHRUG || st === S_BLOCK;
    const working = st === S_BUILD || st === S_BASH || st === S_MINE || st === S_DIG;
    switch (sk) {
      case SK_CLIMB:
        return !w.climber;
      case SK_FLOAT:
        return !w.floater;
      case SK_JUMP:
        return onFoot && grounded;
      case SK_BLOCK:
        return (onFoot || working) && st !== S_BLOCK && grounded;
      case SK_BUILD:
        return ((onFoot || working) && st !== S_BUILD && grounded) || (st === S_BUILD && w.bricks <= 3);
      case SK_BASH:
        return (onFoot || working) && st !== S_BASH && grounded;
      case SK_MINE:
        return (onFoot || working) && st !== S_MINE && grounded;
      case SK_DIG:
        return (onFoot || working) && st !== S_DIG && grounded;
    }
    return false;
  }

  /** Player action: assigns a skill now and records it for rewind and replays. */
  assign(w: Walker, sk: number): boolean {
    if (!this.canAssign(w, sk)) return false;
    this.commitRewind();
    this.inputs.push([this.tick, w.id, sk]);
    this.inputPtr = this.inputs.length;
    this.apply(w, sk);
    return true;
  }

  step(): void {
    if (this.history && this.tick % KEYFRAME_EVERY === 0) {
      const last = this.keys[this.keys.length - 1];
      if (!last || last.tick < this.tick) this.keys.push(this.snapshot());
    }
    while (this.inputPtr < this.inputs.length && this.inputs[this.inputPtr][0] <= this.tick) {
      const [, id, sk] = this.inputs[this.inputPtr++];
      const w = this.walkers[id];
      if (w && this.canAssign(w, sk)) this.apply(w, sk);
    }
    this.spawn();
    for (const w of this.walkers) {
      w.px = w.x;
      w.py = w.y;
      if (w.st === S_DEAD || w.st === S_SAVED) continue;
      w.age++;
      this.update(w);
      if (isLive(w)) this.checks(w);
    }
    this.tick++;
  }

  /** Earliest tick that rewind can reach. */
  get minTick(): number {
    return this.keys.length ? this.keys[0].tick : 0;
  }

  /** Restores the exact state at `target` (an earlier tick). Silent: emits no events. */
  rewindTo(target: number): void {
    target = Math.max(0, Math.min(target, this.tick));
    let k = this.keys[0];
    for (let i = this.keys.length - 1; i >= 0; i--) {
      if (this.keys[i].tick <= target) {
        k = this.keys[i];
        break;
      }
    }
    if (!k) return;
    this.restore(k);
    const was = this.silent;
    this.silent = true;
    while (this.tick < target) this.step();
    this.silent = was;
  }

  /** Forgets the future after a rewind so new play starts a new timeline. */
  commitRewind(): void {
    if (this.inputs.length > this.inputPtr) this.inputs.length = this.inputPtr;
    while (this.keys.length && this.keys[this.keys.length - 1].tick > this.tick) this.keys.pop();
  }

  /** Becomes an independent copy of `o` at its current tick, without history or pending inputs, and keeps none. For look-ahead. */
  copyFrom(o: Sim): this {
    if (o.def !== this.def) throw new Error('copyFrom: different level');
    this.terrain.mask.set(o.terrain.mask);
    this.terrain.logLen = 0;
    this.terrain.clearDirty();
    this.walkers = o.walkers.map((w) => new Walker().copy(w));
    this.tick = o.tick;
    this.spawned = o.spawned;
    this.saved = o.saved;
    this.lost = o.lost;
    this.skills = o.skills.slice();
    this.inputs = [];
    this.inputPtr = 0;
    this.events.length = 0;
    this.keys = [];
    this.history = false;
    return this;
  }

  /** FNV-1a over terrain and walkers; equal hashes mean equal states. */
  hash(): number {
    let h = 0x811c9dc5;
    const m = this.terrain.mask;
    for (let i = 0; i < m.length; i++) h = Math.imul(h ^ m[i], 16777619);
    for (const w of this.walkers) {
      for (const v of [w.x, w.y, w.dir, w.st, w.t, w.fall, w.jt, w.bricks, +w.climber, +w.floater]) {
        h = Math.imul(h ^ (v & 0xffff), 16777619);
      }
    }
    h = Math.imul(h ^ this.saved, 16777619);
    h = Math.imul(h ^ this.lost, 16777619);
    for (const s of this.skills) h = Math.imul(h ^ s, 16777619);
    return h >>> 0;
  }

  // ---------------- internals ----------------

  private emit(k: EvKind, x: number, y: number, a = 0, id = -1): void {
    if (!this.silent) this.events.push({ k, x, y, a, id });
  }

  private snapshot(): Keyframe {
    return {
      tick: this.tick,
      walkers: this.walkers.map((w) => new Walker().copy(w)),
      spawned: this.spawned,
      saved: this.saved,
      lost: this.lost,
      skills: this.skills.slice(),
      logLen: this.terrain.logLen,
      inputPtr: this.inputPtr,
    };
  }

  private restore(k: Keyframe): void {
    this.terrain.undoTo(k.logLen);
    this.tick = k.tick;
    this.walkers = k.walkers.map((w) => new Walker().copy(w));
    this.spawned = k.spawned;
    this.saved = k.saved;
    this.lost = k.lost;
    this.skills = k.skills.slice();
    this.inputPtr = k.inputPtr;
  }

  private apply(w: Walker, sk: number): void {
    this.skills[sk]--;
    switch (sk) {
      case SK_CLIMB:
        w.climber = true;
        break;
      case SK_FLOAT:
        w.floater = true;
        break;
      case SK_JUMP:
        this.setState(w, S_JUMP);
        w.jt = 0;
        w.fall = 0;
        break;
      case SK_BLOCK:
        this.setState(w, S_BLOCK);
        this.emit('block', w.x, w.y, 0, w.id);
        break;
      case SK_BUILD:
        this.setState(w, S_BUILD);
        w.bricks = BRICKS;
        break;
      case SK_BASH:
        this.setState(w, S_BASH);
        break;
      case SK_MINE:
        this.setState(w, S_MINE);
        break;
      case SK_DIG:
        this.setState(w, S_DIG);
        break;
    }
    this.emit('assign', w.x, w.y, sk, w.id);
  }

  private setState(w: Walker, st: number): void {
    w.st = st;
    w.t = 0;
  }

  private spawn(): void {
    const d = this.def;
    if (this.spawned >= d.total) return;
    if (this.tick < START_DELAY + this.spawned * d.rate) return;
    const s = d.start[this.spawned % d.start.length];
    const w = new Walker();
    w.id = this.spawned;
    w.x = w.px = s.x;
    w.y = w.py = s.y;
    w.dir = s.dir ?? 1;
    w.st = S_FALL;
    this.walkers.push(w);
    this.spawned++;
    this.emit('spawn', s.x, s.y, 0, w.id);
  }

  private startFall(w: Walker, fall = 0): void {
    this.setState(w, S_FALL);
    w.fall = fall;
  }

  private land(w: Walker): void {
    const hard = w.st === S_FALL || w.st === S_JUMP;
    if (hard && w.fall > MAX_FALL) {
      this.setState(w, S_SPLAT);
      this.lost++;
      this.emit('splat', w.x, w.y, w.fall, w.id);
      return;
    }
    if (w.fall > 10 || w.st === S_FLOAT) this.emit('land', w.x, w.y, w.fall, w.id);
    this.setState(w, S_WALK);
    w.fall = 0;
  }

  private turn(w: Walker): void {
    w.dir = -w.dir;
    this.setState(w, S_WALK);
  }

  private blockedAhead(w: Walker): boolean {
    for (const b of this.walkers) {
      if (b.st !== S_BLOCK || b === w) continue;
      if (Math.abs(b.y - w.y) > 8) continue;
      const d = (b.x - w.x) * w.dir;
      if (d > 0 && d <= BLOCK_REACH + 1) return true;
    }
    return false;
  }

  private checks(w: Walker): void {
    const d = this.def;
    if (w.x < 0 || w.x >= d.w || w.y >= d.h + 4) {
      this.setState(w, S_DEAD);
      this.lost++;
      this.emit('lost', w.x, w.y, 0, w.id);
      return;
    }
    if (d.hazards) {
      for (const z of d.hazards) {
        if (w.x >= z.x && w.x < z.x + z.w && w.y >= z.y && w.y < z.y + z.h) {
          this.setState(w, S_BURN);
          this.lost++;
          this.emit('burn', w.x, w.y, z.kind === 'lava' ? 1 : 0, w.id);
          return;
        }
      }
    }
    if (w.st === S_BLOCK) return;
    for (const e of d.exits) {
      if (Math.abs(w.x - e.x) <= 5 && w.y >= e.y - 9 && w.y <= e.y + 3) {
        this.setState(w, S_EXIT);
        this.saved++;
        this.emit('exit', e.x, e.y, this.saved, w.id);
        return;
      }
    }
  }

  private update(w: Walker): void {
    const T = this.terrain;
    w.t++;
    switch (w.st) {
      case S_WALK: {
        if (this.blockedAhead(w)) {
          w.dir = -w.dir;
          return;
        }
        const nx = w.x + w.dir;
        if (T.solid(nx, w.y)) {
          let up = 1;
          while (up <= STEP_UP && T.solid(nx, w.y - up)) up++;
          if (up > STEP_UP) {
            if (w.climber) this.setState(w, S_CLIMB);
            else w.dir = -w.dir;
            return;
          }
          w.x = nx;
          w.y -= up;
          return;
        }
        let dn = 0;
        while (dn < STEP_DOWN && !T.solid(nx, w.y + 1 + dn)) dn++;
        w.x = nx;
        w.y += dn;
        if (!T.solid(nx, w.y + 1)) this.startFall(w, dn);
        return;
      }
      case S_FALL: {
        for (let i = 0; i < FALL_SPEED; i++) {
          if (T.solid(w.x, w.y + 1)) {
            this.land(w);
            return;
          }
          w.y++;
          w.fall++;
          if (w.floater && w.fall >= FLOAT_OPEN) {
            this.setState(w, S_FLOAT);
            this.emit('float', w.x, w.y, 0, w.id);
            return;
          }
        }
        return;
      }
      case S_FLOAT: {
        if (T.solid(w.x, w.y + 1)) this.land(w);
        else w.y++;
        return;
      }
      case S_CLIMB: {
        if (T.solid(w.x, w.y - BODY_H)) {
          w.dir = -w.dir;
          this.startFall(w);
          return;
        }
        if (w.t % 3 === 0) return; // climbing is slower than walking
        w.y--;
        if (!T.solid(w.x + w.dir, w.y)) this.setState(w, S_HOIST);
        return;
      }
      case S_HOIST: {
        if (w.t >= HOIST_TICKS) {
          w.x += w.dir;
          this.setState(w, S_WALK);
        }
        return;
      }
      case S_BLOCK: {
        if (!T.solid(w.x, w.y + 1)) this.startFall(w);
        return;
      }
      case S_SHRUG: {
        if (!T.solid(w.x, w.y + 1)) this.startFall(w);
        else if (w.t >= SHRUG_TICKS) this.setState(w, S_WALK);
        return;
      }
      case S_BUILD: {
        const ph = (w.t - 1) % BUILD_PERIOD;
        if (ph === 0) {
          if (w.bricks <= 0) {
            this.setState(w, S_SHRUG);
            this.emit('buildEnd', w.x, w.y, 0, w.id);
            return;
          }
          const x0 = w.dir > 0 ? w.x : w.x - 5;
          T.fillRect(x0, w.y - 1, x0 + 5, w.y, BRICK);
          w.bricks--;
          this.emit('build', w.x + w.dir * 3, w.y, BRICKS - w.bricks - 1, w.id);
          w.y -= 2;
          return;
        }
        if (!T.solid(w.x, w.y + 1)) {
          this.startFall(w);
          return;
        }
        if (ph === 3 || ph === 6 || ph === 9 || ph === 12) {
          const nx = w.x + w.dir;
          if (T.solid(nx, w.y) || T.solid(nx, w.y - 6) || T.solid(nx, w.y - BODY_H + 1)) {
            this.turn(w);
            return;
          }
          w.x = nx;
        }
        return;
      }
      case S_BASH: {
        if (!T.solid(w.x, w.y + 1)) {
          this.startFall(w);
          return;
        }
        const ph = (w.t - 1) % BASH_PERIOD;
        const top = w.y - BODY_H + 1;
        if (ph === 0) {
          const x0 = w.dir > 0 ? w.x + 1 : w.x - 6;
          if (T.hasSteel(x0, top, x0 + 5, w.y)) {
            this.emit('clang', w.x + w.dir * 4, w.y - 6, 0, w.id);
            this.turn(w);
            return;
          }
          const l0 = w.dir > 0 ? w.x + 1 : w.x - 14;
          if (!T.hasSoft(l0, top, l0 + 13, w.y)) {
            // Nothing to bore yet: keep looking for a short while (forgiving on touch), then give up.
            if (w.t > BASH_SEARCH) {
              this.setState(w, S_WALK);
              return;
            }
          } else {
            w.t = Math.min(w.t, 1) + BASH_SEARCH; // found work: from now on, stop as soon as it runs out
            const n = T.clearRect(x0, top, x0 + 5, w.y);
            if (n) this.emit('dig', w.x + w.dir * 4, w.y - 5, n, w.id);
          }
        }
        const nx = w.x + w.dir;
        if (T.solid(nx, w.y)) {
          let up = 1;
          while (up <= 2 && T.solid(nx, w.y - up)) up++;
          if (up <= 2) {
            w.x = nx;
            w.y -= up;
          }
          return;
        }
        let dn = 0;
        while (dn < STEP_DOWN && !T.solid(nx, w.y + 1 + dn)) dn++;
        w.x = nx;
        w.y += dn;
        if (!T.solid(nx, w.y + 1)) this.startFall(w, dn);
        return;
      }
      case S_MINE: {
        const ph = (w.t - 1) % MINE_PERIOD;
        if (ph === 0) {
          if (!T.solid(w.x, w.y + 1)) {
            this.startFall(w);
            return;
          }
          const x0 = w.dir > 0 ? w.x : w.x - 5;
          const top = w.y - BODY_H + 1;
          if (T.hasSteel(x0, top, x0 + 5, w.y + 2)) {
            this.emit('clang', w.x + w.dir * 4, w.y, 0, w.id);
            this.turn(w);
            return;
          }
          const n = T.clearRect(x0, top, x0 + 5, w.y + 2);
          if (n) this.emit('dig', w.x + w.dir * 3, w.y, n, w.id);
          return;
        }
        if (ph === 1 || ph === 3 || ph === 5) w.x += w.dir;
        else w.y++;
        if (ph === 5 && !T.solid(w.x, w.y + 1)) this.startFall(w);
        return;
      }
      case S_DIG: {
        const ph = (w.t - 1) % DIG_PERIOD;
        if (ph === 0) {
          if (T.hasSteel(w.x - 4, w.y + 1, w.x + 4, w.y + 2)) {
            this.emit('clang', w.x, w.y + 2, 0, w.id);
            this.setState(w, S_WALK);
            return;
          }
          if (!T.hasSoft(w.x - 4, w.y + 1, w.x + 4, w.y + 2)) {
            this.startFall(w);
            return;
          }
          const n = T.clearRect(w.x - 4, w.y + 1, w.x + 4, w.y + 2);
          this.emit('dig', w.x, w.y + 2, n, w.id);
          return;
        }
        if (ph === 1 || ph === 3) w.y++;
        if (ph === 3 && !T.solid(w.x, w.y + 1)) this.startFall(w);
        return;
      }
      case S_JUMP: {
        if (w.t === 1) this.emit('jump', w.x, w.y, 0, w.id);
        const vy = w.jt < JUMP_VY.length ? JUMP_VY[w.jt] : FALL_SPEED;
        w.jt++;
        for (let i = 0; i < JUMP_VX; i++) {
          if (T.solid(w.x + w.dir, w.y) || T.solid(w.x + w.dir, w.y - BODY_H + 2)) {
            this.startFall(w, w.fall);
            return;
          }
          w.x += w.dir;
        }
        if (vy < 0) {
          for (let i = 0; i < -vy; i++) {
            if (T.solid(w.x, w.y - BODY_H)) {
              w.jt = Math.max(w.jt, 10);
              break;
            }
            w.y--;
          }
        } else {
          for (let i = 0; i < vy; i++) {
            if (T.solid(w.x, w.y + 1)) {
              this.land(w);
              return;
            }
            w.y++;
            w.fall++;
          }
          if (w.floater && w.fall >= FLOAT_OPEN) {
            this.setState(w, S_FLOAT);
            this.emit('float', w.x, w.y, 0, w.id);
            return;
          }
        }
        return;
      }
      case S_SPLAT:
        if (w.t >= SPLAT_TICKS) this.setState(w, S_DEAD);
        return;
      case S_BURN:
        if (w.t >= BURN_TICKS) this.setState(w, S_DEAD);
        return;
      case S_EXIT:
        if (w.t >= EXIT_TICKS) this.setState(w, S_SAVED);
        return;
    }
  }
}

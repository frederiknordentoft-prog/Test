import type { Frame } from '../core/frame';
import type { GL, Mesh, Program } from '../core/gl';
import { rng } from '../core/rng';
import { FLYING, STANDING } from './resources';
import type { Bird } from './scene';
import type { Actor } from './world';

type State = Bird & { px: number; py: number; vx: number; vy: number; face: number; away: boolean; flap: number; phase: number };

/** A few gulls. Some circle far out, some stand on the sand until somebody comes too close. */
export class Flock {
  private birds: State[];
  private at = new Float32Array(4); private lift = Float32Array.of(0.05, 0.08); private none = new Float32Array(2);
  constructor(defs: readonly Bird[]) {
    const r = rng(41);
    this.birds = defs.map((d) => ({ ...d, px: d.x, py: d.y, vx: 0, vy: 0, face: r() < 0.5 ? -1 : 1, away: false, flap: 0, phase: r() * 60 }));
  }
  update(f: Frame, actors: readonly Actor[]) {
    for (const b of this.birds) {
      const t = f.time * 0.16 + b.phase;
      if (b.fly > 0) {
        const nx = b.x + Math.sin(t) * b.fly, ny = b.y + Math.sin(t * 1.7 + 1) * b.fly * 0.16;
        b.face = Math.cos(t) >= 0 ? 1 : -1;
        b.px = nx; b.py = ny;
        // Long glides, and now and then a few beats.
        const beat = Math.max(0, Math.sin(t * 2.3 + b.phase));
        b.flap = 0.35 + 0.12 * Math.sin(t * 5) + beat * beat * 0.55 * Math.sin(f.time * 9 + b.phase);
        continue;
      }
      if (!b.away) for (const a of actors) if (Math.abs(a.x - b.px) < a.w / 2 + 3.2 && Math.abs(a.y - b.py) < a.h + 3) { b.away = true; b.face = a.x < b.px ? 1 : -1; b.vx = b.face * (3 + (b.phase % 2)); b.vy = -3.4; }
      if (b.away) {
        b.vx += b.face * 1.6 * f.dt; b.vy = Math.max(b.vy - 0.6 * f.dt, -3.6);
        b.px += b.vx * f.dt; b.py += b.vy * f.dt;
        b.flap = 0.25 + 0.6 * Math.sin(f.time * 15 + b.phase);
      } else if (Math.sin(f.time * 0.5 + b.phase) > 0.995) b.face = -b.face;
    }
  }
  /** Program in use, frame set. */
  draw(gl: GL, p: Program, mesh: Mesh, far: boolean) {
    for (const b of this.birds) {
      if ((b.par < 1) !== far || b.py < -60) continue;
      this.at[0] = b.px; this.at[1] = b.py; this.at[2] = b.size; this.at[3] = b.face;
      const flies = b.fly > 0 || b.away, pose = flies ? FLYING : STANDING;
      p.set('uBird', this.at).set('uLift', flies ? b.flap : 0).set('uPar', b.par);
      if (!far) { p.set('uGhost', 0.22).set('uShift', this.lift); mesh.draw(gl.TRIANGLES, pose.count, pose.first); }
      p.set('uGhost', 0).set('uShift', this.none); mesh.draw(gl.TRIANGLES, pose.count, pose.first);
    }
  }
}

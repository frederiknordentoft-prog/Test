// What the hand rubs out of a body: crumbs of white and short pieces of the drawn line, on their way to it. And the same pieces on their way home.
import { Mesh, type GL } from '../core/gl';
import { clamp, lerp, smooth } from '../core/math';
import { rng } from '../core/rng';
import type { Drawing, Rig, Tern } from '../core/types';
import { strokeWidth } from '../ink/strokes';
import type { Shed } from './animator';
import { STRIDE } from './skeleton';

const MAX = 110, LINES = 44, FLOATS = 6;
/** Tern/s at which the hand draws them in, and how soon they give in to it. */
const PULL = 13, YIELD = 2.4;

/** home: the vertex it belongs to, or -1 when it flies away. len 0: a crumb. */
type Bit = { x: Tern; y: Tern; vx: number; vy: number; angle: number; spin: number; len: Tern; wide: Tern; wait: number; age: number; life: number; home: number; ox: Tern; oy: Tern; side: number };

export class Crumbs {
  private bits: Bit[] = Array.from({ length: MAX }, () => ({ x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, len: 0, wide: 0, wait: 0, age: 0, life: 0, home: -1, ox: 0, oy: 0, side: 0 })); private next = 0; private left = 0;
  private mesh: Mesh; private v = new Float32Array(MAX * 6 * FLOATS); private r = rng(41);
  constructor(gl: GL) { this.mesh = new Mesh(gl, [2, 2, 2], undefined, undefined, true); }
  get flying(): boolean { return this.left > 0; }

  /** A limb has begun to go, or to come back from around x, y. hand: which way round the sheet is seen. */
  burst(d: Drawing, rig: Rig, shed: Shed, verts: Float32Array, hand: number, x: Tern, y: Tern): void {
    const { r } = this, { pos } = rig.mesh, mine: number[] = [], away = shed.way > 0;
    for (let v = 0; v < shed.share.length; v++) if (shed.share[v]! > 0.5) mine.push(v);
    if (!mine.length) return;
    const pens = d.strokes.filter((s) => s.tool === 'pen'), at: { x: Tern; y: Tern; a: number; w: Tern; v: number }[] = [];
    for (const s of pens) for (let i = 1, gone = 0.4; i < s.pts.length; i++) {
      const p = s.pts[i - 1]!, q = s.pts[i]!;
      gone += Math.hypot(q.x - p.x, q.y - p.y);
      if (gone < 0.34) continue;
      let best = -1, near = 0.16;
      for (const v of mine) { const l = (pos[2 * v]! - q.x) ** 2 + (pos[2 * v + 1]! - q.y) ** 2; if (l < near) { near = l; best = v; } }
      if (best < 0) continue;
      gone = 0; at.push({ x: q.x, y: q.y, a: Math.atan2(q.y - p.y, q.x - p.x), w: strokeWidth('pen', q.p), v: best });
    }
    const place = (px: Tern, py: Tern, v: number) => { const o = v * STRIDE, ex = px - verts[o + 2]!, ey = (py - verts[o + 3]!) * hand, ax = verts[o + 4]!, ay = verts[o + 5]!; return [verts[o]! + ex * ax - ey * ay, verts[o + 1]! + ex * ay + ey * ax] as const; };
    for (let i = 0, n = Math.min(LINES, at.length); i < n; i++) {
      const q = at[Math.floor((i * at.length) / n)]!, o = q.v * STRIDE, [px, py] = place(q.x, q.y, q.v), out = shed.out[q.v]!;
      const turn = Math.atan2(Math.sin(q.a) * hand, Math.cos(q.a)) + Math.atan2(verts[o + 5]!, verts[o + 4]!);
      if (away) this.add({ x: px, y: py, vx: 2.4 * (r() - 0.5), vy: -2.2 * r() - 0.4, angle: turn, spin: (r() - 0.5) * 16, len: 0.2 + 0.2 * r(), wide: 0.6 * Math.max(0.05, q.w), wait: 0.18 * (1 - out) + 0.05 * r(), life: shed.seconds * (0.75 + 0.5 * r()), home: -1 });
      else this.add({ x: x - 2 * r(), y: y - 3 * (r() - 0.4), vx: 0, vy: 0, angle: 0, spin: 0, len: 0.2 + 0.2 * r(), wide: 0.5 * Math.max(0.05, q.w), wait: shed.seconds * (0.02 + 0.34 * out + 0.06 * r()), life: shed.seconds * (0.42 + 0.14 * r()), home: q.v });
    }
    if (away) for (let i = 0; i < MAX - LINES; i++) {
      const v = mine[Math.floor(r() * mine.length)]!, o = v * STRIDE;
      this.add({ x: verts[o]!, y: verts[o + 1]!, vx: 3.4 * (r() - 0.5), vy: -2.6 * r(), angle: 6.28 * r(), spin: (r() - 0.5) * 20, len: 0, wide: 0.05 + 0.1 * r() * r(), wait: 0.2 * (1 - shed.out[v]!) + 0.06 * r(), life: shed.seconds * (0.5 + 0.7 * r()), home: -1 });
    }
  }
  private add(b: Omit<Bit, 'age' | 'ox' | 'oy' | 'side'>): void { const q = this.bits[this.next]!; this.next = (this.next + 1) % MAX; Object.assign(q, b); q.age = 0; q.ox = b.x; q.oy = b.y; q.side = this.r() - 0.5; this.left = Math.max(this.left, b.wait + b.life + 0.1); }

  /** hx, hy: where the hand is. Returns how many triangles' corners there are to draw. */
  step(dt: number, verts: Float32Array, hx: Tern, hy: Tern): number {
    this.left -= dt;
    let n = 0;
    for (const b of this.bits) {
      if (b.age >= b.life || b.life === 0) continue;
      if (b.wait > 0) { b.wait -= dt; if (b.home < 0) continue; }
      else b.age += dt;
      const u = clamp(b.age / b.life, 0, 1);
      let alpha = 1, long = b.len;
      if (b.home < 0) {
        const dx = hx - 1.5 - b.x, dy = hy - b.y, l = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-YIELD * smooth(0.05, 0.45, u) * 2 * dt);
        b.vx += (PULL * (dx / l) - b.vx) * k; b.vy += (PULL * (dy / l) + 5 * Math.sin(b.angle) - b.vy) * k;
        b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.spin * dt * (1 - 0.6 * u);
        alpha = smooth(1, 0.72, u) * smooth(0.2, 1.4, l);
      } else {
        // Low over the ground, then up into its own place, drawn out along its way.
        const o = b.home * STRIDE, e = u * u * (3 - 2 * u), tx = verts[o]!, ty = verts[o + 1]!, x = lerp(b.ox, tx, e), y = lerp(b.oy, ty, e) + 1.3 * b.side * Math.sin(Math.PI * e);
        const sx = x - b.x, sy = y - b.y, v = Math.hypot(sx, sy) / Math.max(dt, 1e-3);
        if (v > 0.5 && b.age > dt * 1.5) b.angle = Math.atan2(sy, sx);
        b.x = x; b.y = y; long = b.len * (1 + Math.min(2.2, 0.09 * v)) * (0.4 + 0.6 * smooth(1, 0.8, u)); alpha = smooth(0, 0.1, u) * smooth(1, 0.94, u);
      }
      const line = long > 0, c = Math.cos(b.angle), s = Math.sin(b.angle), hl = (line ? long : b.wide) + 0.03, hw = b.wide + 0.03;
      for (let q = 0; q < 6; q++) {
        const ex = q === 1 || q === 2 || q === 4 ? 1 : -1, ey = q === 2 || q === 4 || q === 5 ? 1 : -1, { v } = this, o = n++ * FLOATS;
        v[o] = b.x + ex * hl * c - ey * hw * s; v[o + 1] = b.y + ex * hl * s + ey * hw * c; v[o + 2] = ex; v[o + 3] = ey; v[o + 4] = alpha; v[o + 5] = line ? 1 : 0;
      }
    }
    return n;
  }
  draw(n: number): void { this.mesh.setVerts(this.v, n * FLOATS); this.mesh.draw(this.mesh.gl.TRIANGLES, n); }
  dispose(): void { this.mesh.dispose(); }
}

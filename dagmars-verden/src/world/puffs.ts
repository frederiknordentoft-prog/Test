import { Mesh, type GL } from '../core/gl';
import { rng } from '../core/rng';

const N = 64;
/** Sand kicked up by feet, spray, bubbles, drops: a fixed pool, oldest first. */
export class Puffs {
  private s = new Float32Array(N * 7); // x, y, vx, vy, size, life, pull
  private v = new Float32Array(N * 4);
  private next = 0; private live = 0;
  private r = rng(17);
  readonly mesh: Mesh;
  /** line: height of the water, or of the ground: drops that pass it are gone. */
  constructor(gl: GL, private line = NaN) { this.mesh = new Mesh(gl, [4], this.v, undefined, true); }
  kick(x: number, y: number, n: number, power: number, vx: number, pull = 0) {
    for (let i = 0; i < n; i++) {
      const k = this.next * 7, r = this.r;
      this.next = (this.next + 1) % N;
      this.s[k] = x + (r() - 0.5) * 0.7; this.s[k + 1] = y - 0.05;
      this.s[k + 2] = (r() - 0.5) * 2.2 * power - vx * 0.18; this.s[k + 3] = -(0.5 + r() * 1.7) * power;
      this.s[k + 4] = 0.06 + r() * r() * 0.32 * power; this.s[k + 5] = 1; this.s[k + 6] = pull;
      if (pull) { this.s[k + 4] = 0.09 + r() * 0.11; this.s[k + 5] = 2; if (pull > 0) this.s[k + 3]! *= 2.6; }
    }
    this.live = Math.max(this.live, pull < 0 ? 6 : 2.4);
  }
  get active() { return this.live > 0; }
  update(dt: number) {
    if (this.live <= 0) return;
    this.live -= dt;
    const s = this.s, v = this.v;
    for (let i = 0; i < N; i++) {
      const k = i * 7, j = i * 4, pull = s[k + 6]!;
      if (s[k + 5]! > 0 && pull) { // a drop falls, a bubble rises to the surface
        s[k + 5]! -= dt * (pull > 0 ? 0.8 : 0.35); s[k + 3]! += (pull - (pull > 0 ? 0 : s[k + 3]! * 4)) * dt; s[k + 2]! *= 1 - 1.4 * dt;
        s[k]! += s[k + 2]! * dt; s[k + 1]! += s[k + 3]! * dt;
        if (pull > 0 ? s[k + 1]! > this.line && s[k + 3]! > 0 : s[k + 1]! < this.line) s[k + 5] = 0;
      } else if (s[k + 5]! > 0) {
        s[k + 5]! -= dt * 1.1; s[k + 2]! *= 1 - 2.2 * dt; s[k + 3]! += (2.6 - s[k + 3]! * 1.5) * dt;
        s[k]! += s[k + 2]! * dt; s[k + 1]! += s[k + 3]! * dt; s[k + 4]! += dt * 0.10;
      }
      v[j] = s[k]!; v[j + 1] = s[k + 1]!; v[j + 2] = s[k + 4]!; v[j + 3] = Math.min(1, Math.max(0, s[k + 5]!)) * (pull ? 0.95 : 0.5) + (pull > 0 ? 2 : 0);
    }
    this.mesh.setVerts(v);
  }
  dispose() { this.mesh.dispose(); }
}

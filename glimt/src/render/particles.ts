// Visual-only particle pool. Never touches the simulation, so it may use Math.random.

export const MAXP = 3000;
const F = 12; // x, y, vx, vy, life, max, size, r, g, b, a, grav

export class Particles {
  readonly d = new Float32Array(MAXP * F);
  n = 0;

  /** a = 0 draws additively (light); a > 0 draws as matter (dust, debris). */
  add(x: number, y: number, vx: number, vy: number, life: number, size: number, r: number, g: number, b: number, a: number, grav: number): void {
    if (this.n >= MAXP) return;
    const o = this.n++ * F;
    const d = this.d;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = vx;
    d[o + 3] = vy;
    d[o + 4] = life;
    d[o + 5] = life;
    d[o + 6] = size;
    d[o + 7] = r;
    d[o + 8] = g;
    d[o + 9] = b;
    d[o + 10] = a;
    d[o + 11] = grav;
  }

  burst(x: number, y: number, n: number, speed: number, life: number, size: number, c: number[], a = 0, grav = 0, up = 0): void {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.add(x, y, Math.cos(ang) * s, Math.sin(ang) * s - up, life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.7), c[0], c[1], c[2], a, grav);
    }
  }

  update(dt: number): void {
    const d = this.d;
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * F;
      const life = d[o + 4] - dt;
      if (life <= 0) continue;
      const drag = Math.pow(0.12, dt);
      d[o + 2] *= drag;
      d[o + 3] = d[o + 3] * drag + d[o + 11] * dt;
      d[o] += d[o + 2] * dt;
      d[o + 1] += d[o + 3] * dt;
      d[o + 4] = life;
      if (w !== i) d.copyWithin(w * F, o, o + F);
      w++;
    }
    this.n = w;
  }

  /** Writes instances (x, y, radius, r, g, b, a premultiplied) into a batch array. Returns count. */
  write(out: Float32Array, max: number): number {
    const d = this.d;
    const n = Math.min(this.n, max);
    for (let i = 0; i < n; i++) {
      const o = i * F;
      const t = d[o + 4] / d[o + 5];
      const fade = t < 0.3 ? t / 0.3 : 1;
      const q = i * 7;
      const a = d[o + 10];
      out[q] = d[o];
      out[q + 1] = d[o + 1];
      out[q + 2] = d[o + 6] * (0.6 + 0.4 * t);
      const k = a > 0 ? a * fade : fade;
      out[q + 3] = d[o + 7] * k;
      out[q + 4] = d[o + 8] * k;
      out[q + 5] = d[o + 9] * k;
      out[q + 6] = a * fade;
    }
    return n;
  }
}

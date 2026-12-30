import type { G } from './scene';
import { TAU, pick, rand } from './util';

interface P { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; rot: number; vr: number; color: string; kind: Kind; drag: number }
export type Kind = 'dot' | 'star' | 'confetti' | 'heart' | 'drop' | 'smoke' | 'note' | 'snow';
const PARTY = ['#ff6b5e', '#ffc93c', '#3e9bef', '#4dbb5f', '#9b6bdf', '#ff8fb8'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function starPath(g: G, r: number, inner = 0.48, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * inner : r;
    g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.closePath();
}
export function heartPath(g: G | Path2D, r: number) {
  g.moveTo(0, r * 0.95);
  g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.85, -r * 1.15, 0, -r * 0.4);
  g.bezierCurveTo(r * 0.85, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.95);
  g.closePath();
}

class Particles {
  list: P[] = [];
  clear() { this.list = []; }
  emit(o: Partial<P> & { x: number; y: number }) {
    if (this.list.length > 420) this.list.shift();
    const life = o.life ?? 0.9;
    this.list.push({ vx: 0, vy: 0, g: 0, size: 10, rot: rand(TAU), vr: rand(6, -6), color: '#fff', kind: 'dot', drag: 0.9, ...o, life, max: life });
  }
  /** Lille stjernedrys: bruges kun, når noget er rigtigt. */
  sparkle(x: number, y: number, color = '#ffd75e', n = 16, power = 330) {
    if (calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(0.4), v = rand(power, power * 0.45);
      this.emit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 420, life: rand(0.9, 0.5), size: rand(17, 8), color: i % 3 ? color : '#fff6d8', kind: i % 2 ? 'star' : 'dot', drag: 0.06 });
    }
  }
  puff(x: number, y: number, color = '#ffffff', n = 8) {
    for (let i = 0; i < n; i++) this.emit({ x: x + rand(20, -20), y, vx: rand(90, -90), vy: rand(-20, -80), life: rand(0.8, 0.4), size: rand(26, 12), color, kind: 'smoke', drag: 0.2 });
  }
  hearts(x: number, y: number, n = 6) {
    for (let i = 0; i < n; i++) this.emit({ x: x + rand(40, -40), y, vx: rand(50, -50), vy: rand(-90, -190), life: rand(1.4, 0.9), size: rand(17, 11), rot: rand(0.4, -0.4), vr: rand(1, -1), color: pick(['#ff6b8e', '#ff8fb8', '#ff6b5e']), kind: 'heart', drag: 0.5 });
  }
  confetti(w: number, n = 130) {
    if (calm) n = 30;
    for (let i = 0; i < n; i++) this.emit({ x: rand(w), y: rand(-20, -420), vx: rand(60, -60), vy: rand(260, 120), g: 60, life: rand(4.2, 2.6), size: rand(17, 10), vr: rand(9, -9), color: pick(PARTY), kind: 'confetti', drag: 0.8 });
  }
  step(dt: number) {
    for (const p of this.list) {
      p.life -= dt; p.vy += p.g * dt;
      const k = p.drag ** dt;
      p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.life > 0 && p.y < 1100);
  }
  render(g: G) {
    for (const p of this.list) {
      const a = Math.min(1, (p.life / p.max) * 2.4);
      g.save();
      g.globalAlpha = p.kind === 'smoke' ? a * 0.6 : a;
      g.translate(p.x, p.y);
      g.fillStyle = p.color;
      if (p.kind === 'smoke' || p.kind === 'dot' || p.kind === 'snow') {
        const s = p.kind === 'smoke' ? p.size * (1.7 - p.life / p.max) : p.size * 0.5;
        g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill();
      } else if (p.kind === 'confetti') {
        g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 1.7));
        g.beginPath(); g.roundRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66, 3); g.fill();
      } else if (p.kind === 'star') { g.rotate(p.rot); starPath(g, p.size * 0.7); g.fill(); }
      else if (p.kind === 'heart') { g.rotate(p.rot); g.beginPath(); heartPath(g, p.size * 0.7); g.fill(); }
      else if (p.kind === 'drop') { g.beginPath(); g.ellipse(0, 0, p.size * 0.35, p.size * 0.6, 0, 0, TAU); g.fill(); }
      else {
        g.rotate(Math.sin(p.rot) * 0.3);
        const s = p.size;
        g.beginPath(); g.ellipse(-s * 0.3, s * 0.5, s * 0.36, s * 0.27, -0.4, 0, TAU); g.fill();
        g.fillRect(-0.02 * s, -s * 0.7, s * 0.13, s * 1.2);
        g.beginPath(); g.moveTo(0, -s * 0.7); g.quadraticCurveTo(s * 0.55, -s * 0.5, s * 0.4, 0); g.quadraticCurveTo(s * 0.4, -s * 0.32, 0, -s * 0.3); g.fill();
      }
      g.restore();
    }
  }
}
export const fx = new Particles();

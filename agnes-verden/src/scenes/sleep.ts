import { Scene, type G } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, line } from '../art/kit';
import { Agnes } from '../art/agnes';
import { moon } from '../art/things';
import { grad } from '../art/places';
import { music, say, sfx } from '../engine/audio';
import { ease, seeded } from '../engine/util';
import { save, store } from '../store';
import { gear } from '../parent';

/** Legetiden er slut: Agnes sover, og der er roligt. Vækkes af de voksne eller efter en time. */
export class Sleep extends Scene {
  name = 'sleep';
  private a = new Agnes();
  private z = 0;
  constructor(w: number, h: number, private wake: () => void) { super(w, h); }
  enter() {
    if (!store.asleepAt) { store.asleepAt = Date.now(); save(); }
    music.pause(); this.a.pose = 'sleep'; gear(this);
    const n = this.add((g) => this.a.draw(g), { x: this.w / 2 + 74, y: this.h * 0.685, rot: -1.35, scale: 1.05, z: 2, hitW: 1100, hitH: 700 });
    // Himlen svarer stille: et tryk deroppe giver et langsomt stjerneskud, og et tryk på Agnes giver hjerter
    n.onDown = () => { const f = this.finger; sfx.night(); if (!f || f.y > this.h * 0.36) { fx.hearts(this.w / 2 - 60, this.h * 0.45, 2); return; } const s = this.add((g) => { starPath(g, 15); g.fillStyle = '#ffe9a8'; g.fill(); }, { x: f.x, y: f.y, z: 1 }); s.update = (dt) => { s.rot += dt; if (Math.random() < 0.3) fx.emit({ x: s.x, y: s.y, vx: 0, vy: 0, life: 1, size: 8, color: '#fff0c0', kind: 'star' }); }; void this.tween(s, { x: f.x - 230, y: f.y + 110, alpha: 0 }, 2.4, ease.inOut).then(() => { s.dead = true; }); };
    this.add((g) => {
      clay(g, box(-168, -20, 498, 215, 40), '#9b6bdf', -20, 170, 10);
      for (const [x, y] of [[-110, 90], [-20, 36], [90, 100], [180, 40], [270, 95]]) fill(g, circle(x, y, 15), 'rgba(255,250,240,.35)');
      clay(g, box(-178, -34, 512, 46, 23), '#fffaf0', -34, 12, 4);
    }, { x: this.w / 2 + 110, y: this.h * 0.655, z: 3 });
    void this.wait(0.6).then(() => { sfx.night(); return this.after(say('sleepy')); });
  }
  drawBack(g: G) {
    const { w, h, t } = this; grad(g, w, h, '#1f1d4d', '#3d3a86', '#6a5fb0'); const r = seeded(3);
    for (let i = 0; i < 90; i++) { g.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)); fill(g, circle(r() * w, r() * h * 0.6, 1 + r() * 2.5), '#fff8dc'); } g.globalAlpha = 1;
    g.save(); g.translate(w * 0.82, h * 0.2); g.scale(1.3, 1.3); moon(g); g.restore();
    fill(g, box(-10, h * 0.84, w + 20, h * 0.2, 0), '#2d2a66');
    clay(g, box(w / 2 - 300, h * 0.42, 60, h * 0.47, 24), '#c98a55', h * 0.42, h * 0.89, 6); clay(g, box(w / 2 - 280, h * 0.7, 730, h * 0.14, 26), '#c98a55', h * 0.7, h * 0.84, 8);
    clay(g, box(w / 2 - 246, h * 0.55, 190, h * 0.16, 44), '#fffaf0', h * 0.55, h * 0.71, 7);
  }
  drawFront(g: G) {
    for (let i = 0; i < 3; i++) { const p = (this.t * 0.22 + i / 3) % 1; g.save(); g.globalAlpha = Math.sin(p * Math.PI) * 0.9; g.translate(this.w / 2 + 10 + p * 90 + i * 8, this.h * 0.46 - p * 170); g.scale(0.7 + p, 0.7 + p); line(g, '#fffaf0', 7, (q) => { q.moveTo(-13, -15); q.lineTo(13, -15); q.lineTo(-13, 15); q.lineTo(13, 15); }); g.restore(); }
  }
  update(dt: number) {
    this.a.step(dt);
    if ((this.z += dt) > 1) { this.z = 0; if (!store.asleepAt || Date.now() - store.asleepAt > 60 * 60e3) this.wake(); }
  }
}

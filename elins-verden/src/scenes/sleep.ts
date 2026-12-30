import { Scene, type G } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, oval, path, shadow, sprite } from '../art/kit';
import { Dryp } from '../art/dryp';
import { dyr } from '../art/dyr';
import { moon } from '../art/things';
import { grad, hill, sprite2, tree } from '../art/places';
import { hush, music, say, sfx } from '../engine/audio';
import { TAU, seeded } from '../engine/util';
import { save, store } from '../store';
import { gear } from '../parent';

/** Legetiden er slut: Dryp sover i sin fryser, for en snemand skal have det koldt. Vækkes af de voksne eller efter en time. */
export class Sleep extends Scene {
  name = 'sleep';
  private a = new Dryp();
  private z = 0;
  constructor(w: number, h: number, private wake: () => void) { super(w, h); }
  enter() {
    if (!store.asleepAt) { store.asleepAt = Date.now(); save(); }
    music.pause(); hush(); this.a.react('sleep', 1e9); gear(this);
    const x = this.w / 2, y = this.h * 0.6;
    const n = this.add((g) => this.a.draw(g), { x: x - 100, y: y + 78, rot: -0.2, scale: 1.12, z: 2, hitW: 460, hitH: 330, hitY: -120 });
    n.onDown = () => { sfx.night(); fx.hearts(x - 100, y - 170, 2); };
    const b = this.add((g) => dyr(g, 'guli', { t: this.t * 0.6, asleep: true }), { x: x + 118, y: y + 12, rot: 0.14, scale: 0.92, z: 2.1, hitW: 170, hitH: 190, hitY: -90 });
    b.onDown = () => { sfx.night(); fx.hearts(b.x, b.y - 130, 2); };
    // Fryserens front og dynen ligger foran de sovende og ånder med
    this.add((g) => { g.translate(-x, -y); sprite2(g, 'slfront', this.w, this.h, (q) => this.freezer(q, x, y)); g.translate(x, y); this.quilt(g); }, { x, y, z: 3 });
    void this.wait(0.6).then(() => { sfx.night(); return this.after(say('soevnig')); });
  }
  private quilt(g: G) {
    const b = Math.sin(this.t * 1.1) * 5, p = path((q) => { q.moveTo(-214, -2); q.bezierCurveTo(-170, -34 - b, -70, -42 - b, 10, -28 - b * 0.6); q.bezierCurveTo(70, -20, 130, -30 - b * 0.5, 212, -2); q.lineTo(206, 78); for (let i = 0; i < 8; i++) q.quadraticCurveTo(180 - i * 52, 104, 154 - i * 52, 78); q.closePath(); });
    clay(g, p, '#8f7ce6', -56, 100, 9); g.save(); g.clip(p);
    for (const [x, y, r] of [[-160, 10, 15], [-104, -18, 12], [-88, 48, 16], [-30, 12, 14], [30, 52, 12], [52, -8, 16], [116, 24, 13], [168, 46, 15], [150, -16, 11]]) { g.save(); g.translate(x, y); g.rotate(x); starPath(g, r); g.fillStyle = '#fff3b0'; g.fill(); g.restore(); }
    line(g, 'rgba(255,255,255,.75)', 20, (q) => { q.moveTo(-222, 8); q.bezierCurveTo(-170, -26 - b, -70, -34 - b, 10, -20 - b * 0.6); q.bezierCurveTo(70, -12, 130, -22 - b * 0.5, 220, 8); }); g.restore();
  }
  private freezer(g: G, x: number, y: number) {
    const c = '#bfe3f7'; clay(g, box(x - 268, y - 6, 536, 178, [22, 22, 30, 30]), c, y - 6, y + 172, 11);
    clay(g, box(x - 282, y - 22, 564, 34, 17), '#e9f7ff', y - 22, y + 12, 5); for (const s of [-1, 1]) clay(g, box(x + s * 214 - 18, y + 166, 36, 26, 8), '#7f8fc4', y + 166, y + 192, 3);
    // Magneter og sneflokke som på et rigtigt køleskab
    for (const [dx, dy, k] of [[-226, 60, '#ff8fba'], [228, 58, '#ffcb3a'], [-206, 128, '#6cc4ef'], [214, 126, '#8bd48f']] as const) clay(g, circle(x + dx, y + dy, 13), k, y + dy - 13, y + dy + 13, 3);
    for (const [dx, dy, r] of [[-128, 136, 17], [0, 142, 20], [128, 136, 17]]) for (let i = 0; i < 3; i++) line(g, 'rgba(255,255,255,.9)', 5, (q) => { const a = (i * Math.PI) / 3 + 0.3; q.moveTo(x + dx + Math.cos(a) * r, y + dy + Math.sin(a) * r); q.lineTo(x + dx - Math.cos(a) * r, y + dy - Math.sin(a) * r); });
    // Istapper langs kanten
    for (let i = 0; i < 17; i++) { const px = x - 262 + i * 33, l = 14 + ((i * 7) % 4) * 6; if (Math.abs(px - x) < 200) continue; fill(g, path((p) => { p.moveTo(px - 7, y + 9); p.lineTo(px + 7, y + 9); p.quadraticCurveTo(px + 2, y + 9 + l * 0.6, px, y + 9 + l); p.quadraticCurveTo(px - 2, y + 9 + l * 0.6, px - 7, y + 9); }), '#ffffff'); }
  }
  drawBack(g: G) {
    const { w, h, t } = this, x = w / 2, y = h * 0.6;
    sprite2(g, 'slback', w, h, (q) => {
      grad(q, w, h, '#191a48', '#383a8c', '#7d74c8'); hill(q, w, h, h * 0.66, 26, 2.4, 0.5, '#6f74c0'); const r = seeded(6);
      for (let i = 0; i < 9; i++) { const px = (i + r()) * (w / 9); if (Math.abs(px - x) > 300) tree(q, px, h * (0.68 + r() * 0.05), 0.8 + r() * 0.5, '#4c5aa8', true); }
      hill(q, w, h, h * 0.77, 12, 2, 2, '#a9b2ea'); hill(q, w, h, h * 0.9, 8, 1.5, 0.4, '#c3cbf5');
      shadow(q, x, y + 194, 360, 0.4);
      // Låget står åbent som sengegavl, og fryserens lampe lyser blødt
      clay(q, box(x - 274, y - 336, 548, 330, [40, 40, 10, 10]), '#a5d3ee', y - 336, y - 6, 10); fill(q, box(x - 246, y - 310, 492, 310, [28, 28, 0, 0]), '#d9f0fc');
      const gl = q.createRadialGradient(x, y - 262, 0, x, y - 262, 330); gl.addColorStop(0, 'rgba(255,240,180,.95)'); gl.addColorStop(0.35, 'rgba(255,236,190,.45)'); gl.addColorStop(1, 'rgba(255,240,200,0)'); q.save(); q.clip(box(x - 246, y - 310, 492, 310, [28, 28, 0, 0])); q.fillStyle = gl; q.fillRect(x - 300, y - 320, 600, 330);
      for (let i = 0; i < 26; i++) fill(q, circle(x - 240 + r() * 480, y - 300 + r() * 250, 2 + r() * 3.5), 'rgba(255,255,255,.85)'); q.restore();
      clay(q, box(x - 34, y - 304, 68, 26, 13), '#fff3b8', y - 304, y - 278, 3);
      // Snehovedpuden
      for (const [dx, dy, a] of [[-190, -34, 60], [-120, -52, 66], [-40, -36, 60], [40, -30, 62], [120, -42, 62], [196, -30, 56]]) clay(q, oval(x + dx, y + dy, a, 48), '#ffffff', y + dy - 48, y + dy + 48, 6);
      gloss(q, x - 214, y - 250, 9, 34, 0.1, 0.5);
    });
    const r = seeded(3); g.fillStyle = '#fff8dc';
    for (let i = 0; i < 60; i++) { const px = r() * w, py = r() * h * 0.5, s = 1 + r() * 2.4; if (Math.abs(px - x) < 285 && py > y - 340) continue; g.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)); g.beginPath(); g.arc(px, py, s, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.save(); g.translate(w * 0.88, h * 0.24); g.scale(1.25, 1.25); moon(g); g.restore();
  }
  drawFront(g: G) {
    const { w, h, t } = this, x = w / 2, y = h * 0.6;
    // Kulden driver ned over kanten, og sneen falder stille
    for (let i = 0; i < 7; i++) { const p = (t * 0.09 + i / 7) % 1; g.save(); g.globalAlpha = Math.sin(p * Math.PI) * 0.5; g.translate(x - 230 + ((i * 173) % 460) + Math.sin(t * 0.5 + i) * 14, y + 12 + p * 110); g.scale(1 - p * 0.2, 0.34); sprite(g, 'slfog', 160, 160, (q) => { const m = q.createRadialGradient(0, 0, 0, 0, 0, 80); m.addColorStop(0, 'rgba(255,255,255,.9)'); m.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = m; q.fillRect(-80, -80, 160, 160); }, 0.5); g.restore(); }
    g.fillStyle = '#ffffff'; for (let i = 0; i < 34; i++) { const p = (t * (0.035 + (i % 5) * 0.006) + i * 0.137) % 1; g.globalAlpha = 0.65; g.beginPath(); g.arc(((i * 97) % w) + Math.sin(t * 0.7 + i) * 18, p * h * 1.04 - 10, 2 + (i % 3) * 1.1, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const p = (t * 0.2 + i / 3) % 1; g.save(); g.globalAlpha = Math.sin(p * Math.PI) * 0.95; g.translate(x - 20 + p * 100 + i * 8, y - 190 - p * 150); g.rotate(Math.sin(t + i) * 0.15); g.scale(0.7 + p, 0.7 + p); line(g, '#fffaf0', 7, (q) => { q.moveTo(-13, -15); q.lineTo(13, -15); q.lineTo(-13, 15); q.lineTo(13, 15); }); g.restore(); }
  }
  update(dt: number) {
    this.a.step(dt);
    if ((this.z += dt) > 1) { this.z = 0; if (!store.asleepAt || Date.now() - store.asleepAt > 60 * 60e3) this.wake(); }
  }
}

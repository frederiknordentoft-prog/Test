import { Scene, type G } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, clay, fill, path, sprite, type Color } from '../art/kit';
import { Agnes } from '../art/agnes';
import { cloud, flower, moon, sun, butterfly } from '../art/things';
import { dayPart, hubBack } from '../art/places';
import { music, say, sfx } from '../engine/audio';
import { ease, seeded } from '../engine/util';
import { go } from '../app';
import { gear } from '../parent';

const COLORS: Color[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];

export class Title extends Scene {
  name = 'title';
  a = new Agnes();
  private leaving = false;
  constructor(w: number, h: number, private next: () => Scene) { super(w, h); }
  enter() {
    music.play();
    const { w, h } = this;
    this.add((g) => this.a.draw(g), { x: w / 2, y: h * 0.94, scale: 1.25, z: 5 });
    this.a.react('wave', 3);
    this.word('Agnes', h * 0.2, 150, 0); this.word('Verden', h * 0.375, 128, 5);
    gear(this);
  }
  private word(s: string, y: number, px: number, off: number) {
    const m = document.createElement('canvas').getContext('2d')!; m.font = `700 ${px}px Fredoka`;
    const ws = [...s].map((c) => m.measureText(c).width + px * 0.035), tot = ws.reduce((a, b) => a + b, 0);
    let x = this.w / 2 - tot / 2;
    [...s].forEach((ch, i) => {
      const c = PAL[COLORS[(i + off) % 7]], size = px * 1.9;
      const n = this.add((g) => sprite(g, `ttl${i + off}`, size, size, (q) => {
        q.font = `700 ${px}px Fredoka`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
        q.shadowColor = 'rgba(46,31,71,.28)'; q.shadowBlur = 14; q.shadowOffsetY = 8;
        q.strokeStyle = '#fffaf0'; q.lineWidth = px * 0.2; q.strokeText(ch, 0, 0); q.shadowColor = 'transparent';
        const gr = q.createLinearGradient(0, -px * 0.4, 0, px * 0.4); gr.addColorStop(0, c); gr.addColorStop(1, c); q.fillStyle = gr; q.fillText(ch, 0, 0);
        // Lys top på bogstavet
        q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,255,.16)'; q.fillRect(-size / 2, -px * 0.6, size, px * 0.56);
      }), { x: x + ws[i] / 2, y: y - 400, z: 4, hitW: ws[i], hitH: px, onDown: () => { sfx.count(1 + ((i + off) % 5)); fx.sparkle(n.x, n.y, c, 8); } });
      this.tween(n, { y }, 0.9, ease.bounce, 0.15 + (i + off) * 0.07);
      n.update = () => { n.rot = Math.sin(this.t * 1.8 + i * 0.7) * 0.035; };
      n.onDown = ((o) => () => { o!(); this.begin(); })(n.onDown);
      x += ws[i];
    });
  }
  drawBack(g: G) {
    const { w, h, t } = this, part = dayPart();
    sprite2(g, 'ttlb', w, h, (q) => {
      q.save(); q.translate(0, -h * 0.02); q.scale(1, 1); hubBack2(q, w, h);
      q.restore();
    });
    g.save(); g.translate(w * 0.87, h * 0.17); if (part === 'nat') moon(g); else sun(g, t); g.restore();
    for (const [i, x, y, s] of [[0, 0.12, 0.15, 1], [1, 0.68, 0.07, 0.7], [2, 0.3, 0.06, 0.55]]) { g.save(); g.globalAlpha = 0.92; g.translate(((x * w + t * (7 + i * 3) + 150) % (w + 300)) - 150, y * h); cloud(g, s, part === 'nat' ? '#8d88cf' : '#ffffff'); g.restore(); }
    const r = seeded(11);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.74 + r() * 0.24), k = Math.abs(x - w / 2) < 150 || Math.hypot(x - w * 0.76, y - h * 0.72) < 135; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + i) * 0.06); if (!k) flower(g, i, PAL[COLORS[i % 7]], 0.8 + r() * 0.5); else r(); g.restore(); }
    for (let i = 0; i < 3; i++) { g.save(); g.translate(w * (0.2 + i * 0.3) + Math.sin(t * 0.7 + i * 2) * 90, h * 0.6 + Math.sin(t * 1.3 + i) * 50); g.rotate(Math.sin(t + i) * 0.3); butterfly(g, t + i, PAL[COLORS[(i * 3 + 5) % 7]]); g.restore(); }
  }
  drawFront(g: G) {
    // Afspil-knap: det eneste, der pulserer
    const s = 1 + Math.sin(this.t * 3) * 0.05; g.save(); g.translate(this.w * 0.76, this.h * 0.72); g.scale(s * 1.35, s * 1.35);
    sprite(g, 'play', 150, 150, (q) => { const c = path((p) => p.arc(0, 0, 58, 0, 7)); q.shadowColor = 'rgba(46,31,71,.3)'; q.shadowBlur = 14; q.shadowOffsetY = 7; fill(q, c, '#4fbf63'); q.shadowColor = 'transparent'; clay(q, c, '#4fbf63', -58, 58, 9); q.lineJoin = 'round'; q.lineWidth = 14; q.strokeStyle = q.fillStyle = '#fffaf0'; const t = path((p) => { p.moveTo(-14, -24); p.lineTo(26, 0); p.lineTo(-14, 24); p.closePath(); }); q.fill(t); q.stroke(t); }, 1.35);
    g.restore();
  }
  step(dt: number) {
    this.a.step(dt);
    if (this.finger) this.a.lookAt(this.finger.x - this.w / 2, this.finger.y - this.h * 0.7);
    super.step(dt);
    if (this.idle > 7 && !this.leaving) { this.idle = 0; this.a.react('wave', 2.4); }
  }
  /** Første berøring åbner for lyden, så sangen og velkomsten kan høres, før verdenen kommer. */
  rawDown() { this.begin(); return true; }
  begin() {
    if (this.leaving) return; this.leaving = true;
    this.a.react('cheer', 4); fx.hearts(this.w / 2, this.h * 0.55, 8);
    void this.wait(0.35).then(() => this.after(say('hello'))).then(() => this.wait(0.2)).then(() => go(this.next, this.w / 2, this.h * 0.7));
  }
}
function sprite2(g: G, k: string, w: number, h: number, f: (q: G) => void) { g.save(); g.translate(w / 2, h / 2); sprite(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }); g.restore(); }
function hubBack2(q: G, w: number, h: number) { q.save(); q.beginPath(); q.rect(0, -50, w, h + 100); q.clip(); hubBack(q, w, h * 1.06, dayPart(), false); q.restore(); }
export { sprite2 };

import { Scene, type G } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, path, sprite, type Color } from '../art/kit';
import { Elin } from '../art/elin';
import { Dryp } from '../art/dryp';
import { PONIES, pony, type PonyId } from '../art/pony';
import { cloud, flower, moon, sun, butterfly } from '../art/things';
import { Stamp, dayPart, hill, hubSky, sprite2, tree } from '../art/places';
import { music, say, sfx } from '../engine/audio';
import { ease, light, seeded } from '../engine/util';
import { go } from '../app';
import { gear } from '../parent';
import { DATO, VERSION, skift, tjek, udgave, type Stand } from '../version';

const COLORS: Color[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
const HILLS = { dag: ['#b5e2ae', '#9ddb93', '#84cc78'], aften: ['#c9c795', '#b3c684', '#97b873'], nat: ['#56809a', '#4c7788', '#426c78'] };

export class Title extends Scene {
  name = 'title';
  a = new Elin();
  private d = new Dryp();
  private part = dayPart();
  private herd: Stamp[] = [];
  private tick = 0;
  private leaving = false;
  constructor(w: number, h: number, private next: () => Scene) { super(w, h); }
  enter() {
    music.play();
    const { w, h } = this;
    // Flokken galopperer forbi bag Elin, igen og igen
    (Object.keys(PONIES) as PonyId[]).forEach((id, i) => {
      const s = 0.62 + (i % 3) * 0.05, st = new Stamp(290, 290, 40, s, () => 3, (g) => pony(g, { t: this.t * 1.25 + i * 1.7, seed: i, walk: 1, happy: i % 2 === 0 }, PONIES[id])); this.herd.push(st);
      const n = this.add((g) => { for (let j = 0; j < 3; j++) { const p = (this.t * 1.9 + j / 3 + i * 0.2) % 1; g.save(); g.globalAlpha *= (1 - p) * 0.55; fill(g, circle(-62 - p * 70, -8 - p * 20, 8 + p * 15), '#fff6e0'); g.restore(); } st.draw(g, this.tick); }, { z: 2 + (i % 3) * 0.1, scale: s });
      n.update = () => {
        const len = w + 1500, p = (this.t * 235 + 330 - i * 172 + len * 9) % len; n.x = p - 230;
        const g0 = h * (0.7 + (i % 3) * 0.016), hop = Math.abs(Math.sin(this.t * 7 + i * 1.1)); n.y = g0 - hop * 15; n.rot = Math.cos(this.t * 7 + i * 1.1) * 0.045;
      };
    });
    // Aften- og nattelys ligger over landskabet, men ikke over dem, der vinker
    if (this.part !== 'dag') this.add((g) => { g.globalCompositeOperation = 'multiply'; g.fillStyle = this.part === 'nat' ? '#cbc5f4' : '#ffe6d6'; g.fillRect(0, 0, w, h); }, { z: 3 });
    this.add((g) => this.a.draw(g), { x: w / 2 - 20, y: h * 0.955, scale: 1.2, z: 6 });
    this.add((g) => this.d.draw(g), { x: w / 2 + 170, y: h * 0.945, scale: 0.98, z: 5 });
    this.a.react('wave', 3); this.d.react('wave', 3.4);
    this.word('Elins', h * 0.185, 146, 0); this.word('Verden', h * 0.36, 124, 5);
    gear(this); this.version();
  }
  /** Til de voksne: udgaven, og om den er den nyeste. Er en ny hentet, tager et tryk den i brug. */
  private version() {
    const TEKST: Record<Stand, string> = { ukendt: 'Ser efter ny version …', net: 'Uden net: kan ikke se efter ny version', nyeste: 'Nyeste version', henter: '', klar: 'Ny version er klar. Tryk her' };
    const B = 330, H = 66, n = this.add((g) => {
      const s = udgave.stand, klar = s === 'klar'; if (klar) g.scale(1 + Math.sin(this.t * 4) * 0.02, 1 + Math.sin(this.t * 4) * 0.02);
      sprite(g, 'ttlver' + s + udgave.ny, B + 20, H + 20, (q) => {
        fill(q, box(-B / 2, -H / 2, B, H, 22), klar ? '#4fbf63' : 'rgba(255,250,240,.86)'); q.textBaseline = 'middle'; q.fillStyle = klar ? '#fffaf0' : '#3b2f4a';
        q.font = '700 21px Fredoka'; q.fillText(`Version ${VERSION}`, -B / 2 + 20, -13); const b = q.measureText(`Version ${VERSION}`).width; q.font = '500 17px Fredoka'; q.fillText(DATO, -B / 2 + 32 + b, -12);
        q.fillText(s === 'henter' ? `Version ${udgave.ny} hentes …` : TEKST[s], -B / 2 + (s === 'nyeste' ? 44 : 20), 14); if (s === 'nyeste') line(q, '#3a9d4e', 5, (c) => { c.moveTo(-B / 2 + 21, 13); c.lineTo(-B / 2 + 27, 19); c.lineTo(-B / 2 + 37, 6); });
      });
    }, { x: B / 2 + 16, y: H / 2 + 14, z: 940, hitW: B, hitH: H + 10, tag: 'version' });
    n.onDown = () => sfx.tap(); n.onTap = () => { if (!skift()) void tjek(); };
  }
  leave() { for (const s of this.herd) s.free(); }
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
        const gr = q.createLinearGradient(0, -px * 0.42, 0, px * 0.4); gr.addColorStop(0, light(c, 0.34)); gr.addColorStop(0.55, c); gr.addColorStop(1, c); q.fillStyle = gr; q.fillText(ch, 0, 0);
      }), { x: x + ws[i] / 2, y: y - 400, z: 4, hitW: ws[i], hitH: px });
      void this.tween(n, { y }, 0.9, ease.bounce, 0.15 + (i + off) * 0.07);
      n.update = () => { n.rot = Math.sin(this.t * 1.8 + i * 0.7) * 0.035; };
      n.onDown = () => { sfx.count(1 + ((i + off) % 5)); fx.sparkle(n.x, n.y, c, 8); this.begin(); };
      x += ws[i];
    });
  }
  drawBack(g: G) {
    const { w, h, t, part } = this, L = HILLS[part];
    sprite2(g, 'ttlb' + part, w, h, (q) => {
      hubSky(q, w, h, part);
      if (part !== 'nat') { q.save(); q.globalAlpha = 0.62; ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(q, c, 21, (o) => o.arc(w / 2, h * 0.76, Math.min(w * 0.47, h * 0.73) - i * 20, Math.PI, 0))); q.restore(); }
      hill(q, w, h, h * 0.34, 16, 3.2, 0.6, L[0]); hill(q, w, h, h * 0.46, 22, 2.2, 2.4, L[1]);
      const r = seeded(5); for (let i = 0; i < 11; i++) { const x = (i + 0.2 + r() * 0.6) * (w / 11); if (Math.abs(x - w / 2) > 190) tree(q, x, h * (0.44 + r() * 0.06), 0.5 + r() * 0.3, i % 2 ? '#5cb865' : '#4aa870', i % 3 === 0); }
      hill(q, w, h, h * 0.62, 9, 1.4, 0.4, L[2]);
    });
    g.save(); g.translate(w * 0.87, h * 0.19); if (part === 'nat') moon(g); else sun(g, t); g.restore();
    for (const [i, x, y, s] of [[0, 0.1, 0.13, 1], [1, 0.7, 0.06, 0.62], [2, 0.3, 0.05, 0.5]]) { g.save(); g.globalAlpha = 0.92; g.translate(((x * w + t * (7 + i * 3) + 150) % (w + 300)) - 150, y * h); sprite(g, 'tsky' + part, 230, 130, (q) => cloud(q, 1.15, part === 'nat' ? '#8d88cf' : '#ffffff')); g.scale(s, s); g.restore(); }
  }
  drawFront(g: G) {
    const { w, h, t } = this;
    for (let i = 0; i < 3; i++) { g.save(); g.translate(w * (0.14 + i * 0.34) + Math.sin(t * 0.7 + i * 2) * 90, h * 0.6 + Math.sin(t * 1.3 + i) * 50); g.rotate(Math.sin(t + i) * 0.3); butterfly(g, t + i, PAL[COLORS[(i * 3 + 5) % 7]]); g.restore(); }
    const r = seeded(11);
    for (let i = 0; i < 26; i++) { const x = (i + r()) * (w / 26), y = h * (0.86 + r() * 0.13), s = 0.7 + r() * 0.35; if (x > w / 2 - 130 && x < w / 2 + 270 && y < h * 0.95) continue; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + i) * 0.06); g.scale(s, s); g.translate(0, -28); sprite(g, 'tfl' + (i % 21), 70, 80, (q) => { q.translate(0, 28); flower(q, i, PAL[COLORS[i % 7]]); }); g.restore(); }
    // Afspil-knap: det eneste, der pulserer
    const s = 1 + Math.sin(t * 3) * 0.05; g.save(); g.translate(w * 0.87, h * 0.79); g.scale(s * 1.35, s * 1.35);
    sprite(g, 'play', 150, 150, (q) => { const c = path((p) => p.arc(0, 0, 58, 0, 7)); q.shadowColor = 'rgba(46,31,71,.3)'; q.shadowBlur = 14; q.shadowOffsetY = 7; fill(q, c, '#4fbf63'); q.shadowColor = 'transparent'; clay(q, c, '#4fbf63', -58, 58, 9); q.lineJoin = 'round'; q.lineWidth = 14; q.strokeStyle = q.fillStyle = '#fffaf0'; const p2 = path((p) => { p.moveTo(-14, -24); p.lineTo(26, 0); p.lineTo(-14, 24); p.closePath(); }); q.fill(p2); q.stroke(p2); }, 1.35);
    g.restore();
  }
  step(dt: number) {
    this.tick++; this.a.step(dt); this.d.step(dt);
    if (this.finger) { this.a.lookAt(this.finger.x - this.w / 2, this.finger.y - this.h * 0.7); this.d.lookAt(this.finger.x - this.w / 2 - 178, this.finger.y - this.h * 0.7); }
    super.step(dt);
    if (this.idle > 7 && !this.leaving) { this.idle = 0; this.a.react('wave', 2.4); this.d.react('cheer', 2); }
  }
  /** Første berøring åbner for lyden, så sangen og velkomsten kan høres, før verdenen kommer. */
  rawDown() { this.begin(); return true; }
  begin() {
    if (this.leaving) { if (this.t - this.since > 0.5) this.onward(); return; } this.leaving = true; this.since = this.t; // et tryk mere: videre med det samme
    this.a.react('cheer', 4); this.d.react('cheer', 4); fx.hearts(this.w / 2, this.h * 0.55, 8);
    void this.wait(0.35).then(() => this.after(say('hello'))).then(() => this.wait(0.2)).then(() => this.onward());
  }
  private since = 0;
  private onward() { go(this.next, this.w / 2, this.h * 0.7); }
}

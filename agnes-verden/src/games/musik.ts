import { Game } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, shadow, sprite } from '../art/kit';
import { animal, type Animal } from '../art/critters';
import { bell, say } from '../engine/audio';
import { dark, ease, pick, rand } from '../engine/util';

const TONES = [0, 2, 4, 5, 7, 9, 11, 12].map((n) => 523.25 * 2 ** (n / 12));
const COLORS = [PAL.red, PAL.orange, PAL.yellow, PAL.green, '#35bfc4', PAL.blue, PAL.purple, PAL.pink];
/** Gamle, frie melodier. */
const SONGS = [
  { name: 'musik.stjerne' as const, notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { name: 'musik.jakob' as const, notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4] },
];
/** Musik: leg frit, og følg så stjernen. Alle toner er rigtige toner. */
export class Musik extends Game {
  id = 'musik' as const;
  rounds = 2;
  private bars: Node[] = [];
  private lit = COLORS.map(() => 0);
  private band: { k: Animal; hop: number }[] = [];
  private touch = new Map<number, number>();
  private free = 0;
  next = -1;
  private star = { x: 0, y: -100 };
  private got: ((i: number) => void) | null = null;
  setup() {
    const x0 = 208, bw = (this.w - x0 - 24) / 8, cy = this.h * 0.68;
    (['kat', 'and', 'fro', 'gris'] as Animal[]).forEach((k, i) => { const b = { k, hop: 0 }; this.band.push(b); this.add((g) => animal(g, k, { t: this.t, seed: i, happy: b.hop > 0, open: b.hop > 0 ? 0.8 : 0 }), { x: x0 + (this.w - x0 - 24) * ((i + 0.5) / 4), y: this.h * 0.41, z: 3, scale: 0.92 }).update = function (this: Node, dt: number) { b.hop -= dt; }; });
    this.add((g) => { for (const y of [-118, 118]) clay(g, box(-(this.w - x0) / 2 + 6, y - 14, this.w - x0 - 12, 28, 14), '#c98a55', y - 14, y + 14, 5); }, { x: x0 + (this.w - x0 - 24) / 2, y: cy, z: 9 });
    TONES.forEach((_, i) => {
      const hh = 420 - i * 22, n = this.add((g) => {
        if (this.lit[i] > 0) { g.save(); g.globalAlpha *= this.lit[i]; fill(g, box(-bw / 2 - 5, -hh / 2 - 9, bw + 10, hh + 18, 30), '#fff6c8'); g.restore(); }
        sprite(g, 'bar' + i, bw, hh + 20, (q) => { shadow(q, 0, hh / 2, bw / 2); clay(q, box(-bw / 2 + 7, -hh / 2, bw - 14, hh, 24), COLORS[i], -hh / 2, hh / 2, 9); for (const s of [-1, 1]) { fill(q, circle(0, s * 118, 11), dark(COLORS[i], 0.25)); fill(q, circle(0, s * 118 - 1.5, 8), '#fffaf0'); } });
      }, { x: x0 + bw * (i + 0.5), y: cy, z: 10 });
      n.tag = 'bar:' + i; this.bars.push(n); n.update = (dt) => { this.lit[i] = Math.max(0, this.lit[i] - dt * 2.6); };
    });
    this.add((g) => this.drawStar(g), { z: 40 });
    this.hint = () => (this.next >= 0 ? { from: { x: this.bars[this.next].x, y: cy } } : { from: { x: this.bars[2].x, y: cy } });
  }
  private drawStar(g: G) { if (this.next < 0) return; g.translate(this.star.x, this.star.y + Math.abs(Math.sin(this.t * 5)) * -26); g.rotate(Math.sin(this.t * 3) * 0.15); sprite(g, 'star', 130, 130, (q) => { q.shadowColor = 'rgba(255,220,90,.95)'; q.shadowBlur = 20; q.beginPath(); starPath(q, 42, 0.52); q.lineJoin = 'round'; q.lineWidth = 12; q.strokeStyle = q.fillStyle = '#ffd23f'; q.stroke(); q.shadowColor = 'transparent'; q.fill(); }); }
  intro() { this.agnes.react('wave'); void this.ask('musik.intro'); return Promise.resolve(); }

  private barAt(x: number, y: number) { const bw = this.bars[1].x - this.bars[0].x, i = Math.floor((x - this.bars[0].x) / bw + 0.5); return i >= 0 && i < 8 && Math.abs(y - this.bars[i].y) < 235 ? i : -1; }
  private hit(i: number) {
    bell(TONES[i], 0.6, 0, 1.4); this.lit[i] = 1; this.bars[i].poke(-3); const b = this.bars[i], a = this.band[Math.floor(i / 2)]; a.hop = 0.5;
    fx.emit({ x: b.x, y: b.y - 190, vx: rand(50, -50), vy: rand(-150, -230), life: 1.3, size: 34, color: COLORS[i], kind: 'note', drag: 0.5 });
    this.free++; this.got?.(i);
  }
  rawDown(id: number, x: number, y: number) { const i = this.barAt(x, y); this.touch.set(id, i); if (i >= 0) this.hit(i); return true; }
  rawMove(id: number, x: number, y: number) { if (!this.touch.has(id)) return; const i = this.barAt(x, y); if (i !== this.touch.get(id)) { this.touch.set(id, i); if (i >= 0) this.hit(i); } }
  rawUp(id: number) { this.touch.delete(id); }

  async round(r: number) {
    this.next = -1; this.free = 0;
    while (this.free < (r ? 8 : 12)) await this.wait(0.15);
    const song = SONGS[r % 2];
    await this.wait(0.7); void this.ask('musik.follow');
    const p = song.notes; this.star = { x: this.bars[p[0]].x, y: -80 };
    for (let k = 0; k < p.length; k++) {
      this.next = p[k]; const b = this.bars[p[k]]; const same = k > 0 && p[k - 1] === p[k];
      void this.tween(this.star, { x: b.x, y: b.y - 175 }, same ? 0.12 : 0.28, ease.back);
      this.lit[p[k]] = 0.6;
      await new Promise<void>((done) => { this.got = (i) => { if (i === this.next) { this.got = null; done(); } }; });
      fx.sparkle(b.x, b.y - 175, '#ffd75e', 6, 170);
    }
    this.next = -1; await this.wait(0.6);
    // Bandet spiller hele melodien tilbage, så barnet hører, hvad det lavede
    for (const i of p) { this.lit[i] = 1; bell(TONES[i], 0.42, 0, 0.9); this.band[Math.floor(i / 2)].hop = 0.4; this.bars[i].poke(-3); await this.wait(0.33); }
    for (const b of this.band) b.hop = 2; this.agnes.react('cheer', 2);
    await this.after(say(song.name, pick(['yes1', 'yes2', 'yes6'] as const)));
  }
}

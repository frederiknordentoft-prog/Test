import { Game } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, fill, sprite } from '../art/kit';
import { cake, candle, flame } from '../art/things';
import { say, sfx, type Line } from '../engine/audio';
import { ease, rand, shuffle } from '../engine/util';

const CC = [PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.orange, PAL.red, PAL.pink];
/** Antal: sæt n lys på kagen. Ét lys, ét talord. Tal, prikker og lys vises sammen. */
export class Kage extends Game {
  id = 'kage' as const;
  need = 4; // man kan næsten ikke fejle på de lette niveauer, så her går det langsommere
  private want = 0; private count = 0;
  private lit = 0; // hvor mange er tændt
  private out: number[] = [];
  private cakeNode!: Node;
  private tavle!: Node;
  private last = 0;
  private get cx() { return this.w * 0.56; }
  setup() {
    this.cakeNode = this.add((g) => sprite(g, 'cake', 580, 330, (q) => { q.translate(0, 125); cake(q); }), { x: this.cx, y: this.h - 175, z: 5, hitW: 460, hitH: 260 });
    this.cakeNode.onDown = () => { if (this.lit) this.blow(); else sfx.boing(); };
    this.tavle = this.add((g) => this.tegnTavle(g), { x: 118, y: this.h * 0.4, z: 6, scale: 0, hitW: 170, hitH: 190 });
    this.tavle.onDown = () => this.repeat();
  }
  private slot(i: number, n = this.want) { const gap = Math.min(92, 330 / Math.max(1, n)); return { x: this.cx + (i - (n - 1) / 2) * gap, y: this.h - 293 + Math.abs(i - (n - 1) / 2) * -5 }; }
  private tegnTavle(g: G) {
    clay(g, box(-82, -92, 164, 184, 26), '#fffaf0', -92, 92, 6);
    this.numeral(g, this.want, -26, 104, this.count);
  }
  private numeral(g: G, n: number, y: number, px: number, on: number) {
    g.fillStyle = PAL.pink; g.font = `700 ${px}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, y);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 28; fill(g, circle(x, 58, 11), i < on ? PAL.yellow : 'rgba(59,47,74,.16)'); }
  }
  async round(i: number) {
    const max = [2, 3, 4, 5][this.level - 1], pool = shuffle(Array.from({ length: max }, (_, k) => k + 1)).filter((n) => n !== this.last);
    this.want = i === 0 && this.level === 1 ? 1 : pool[0]; this.last = this.want; this.count = 0; this.lit = 0; this.out = [];
    void this.tween(this.tavle, { scale: 1 }, 0.5, ease.back);
    const n = `kage.ask${this.want}` as Line;
    void this.ask(...(i ? [] : ['kage.intro' as Line]), n);
    const spare = Math.min(6, this.want + (this.level > 1 ? 2 : 1)), items: Node[] = [], placed: Node[] = [];
    // Hele toppen af kagen fanger lyset; pladsen vælger spillet selv
    const top: Target = { x: this.cx, y: this.h - 290, r: 235, node: this.cakeNode, open: () => this.count < this.want };
    const marks = this.level <= 2 ? this.add((g) => { for (let k = this.count; k < this.want; k++) { const s = this.slot(k); g.globalAlpha = 0.5 + Math.sin(this.t * 4 + k) * 0.2; fill(g, circle(s.x, s.y + 48, 13), k === this.count ? '#ffcb3a' : '#fffaf0'); } }, { z: 6 }) : null;
    await new Promise<void>((done) => {
      const cs = shuffle(CC);
      for (let k = 0; k < spare; k++) {
        const x = this.cx + (k - (spare - 1) / 2) * 122, y = 268, c = cs[k % cs.length];
        const it = this.add((g) => sprite(g, 'candle' + c, 60, 140, (q) => candle(q, c)), { x, y: -100, z: 20 + k, scale: 1.15, hitW: 104, hitH: 150, tag: 'candle' });
        items.push(it);
        it.drag = {
          home: { x, y, scale: 1.15 }, targets: () => [top], accepts: () => true,
          onAccept: async () => {
            const n = ++this.count, s = this.slot(n - 1); placed.push(it); items.splice(items.indexOf(it), 1); it.z = 7 + n;
            await this.tween(it, { ...s, rot: 0, scale: 1 }, 0.18);
            sfx.snap(); sfx.count(n); fx.sparkle(s.x, s.y + 40, '#ffd75e', 9, 200); this.cakeNode.poke(3); this.tavle.poke(5);
            const said = this.after(say(`count${n}` as Line));
            if (n === this.want) { await said; done(); }
          },
        };
        void this.tween(it, { y }, 0.5, ease.back, 0.2 + k * 0.07);
      }
      this.hint = () => (items[0] && this.count < this.want ? { from: items[0], to: { x: this.cx, y: top.y } } : null);
    });
    this.hint = null;
    if (marks) marks.dead = true;
    for (const it of items) { it.enabled = false; void this.tween(it, { y: -120 }, 0.5, ease.in).then(() => (it.dead = true)); }
    this.right(this.cx, this.h - 330);
    if (this.level >= 3) await this.howMany();
    // Tænd ét ad gangen
    const flames = this.add((g) => { for (let k = 0; k < this.lit; k++) if (!this.out.includes(k)) { const s = this.slot(k); g.save(); g.translate(s.x, s.y - 58); flame(g, this.t + k * 3); g.restore(); } }, { z: 30 });
    for (let k = 1; k <= this.want; k++) { sfx.strike(); this.lit = k; await this.wait(0.16); }
    this.hint = () => { const k = [...Array(this.want).keys()].find((q) => !this.out.includes(q)); return k === undefined ? null : { from: { x: this.slot(k).x, y: this.slot(k).y - 60 } }; };
    await this.ask('kage.blow');
    while (this.out.length < this.want) await this.wait(0.12);
    this.hint = null;
    await this.wait(0.3); this.agnes.react('cheer', 1.6); sfx.yes(5);
    await this.ask('kage.hurra');
    flames.dead = true; this.lit = 0;
    for (const p of placed) void this.tween(p, { alpha: 0, y: p.y - 60 }, 0.4).then(() => (p.dead = true));
    await this.tween(this.tavle, { scale: 0 }, 0.3, ease.in);
  }
  /** Et tryk hvor som helst på kagen puster det nærmeste lys ud. */
  private blow(x = this.finger?.x ?? this.cx) {
    if (this.lit < this.want) return;
    const k = [...Array(this.want).keys()].filter((q) => !this.out.includes(q)).sort((a, b) => Math.abs(this.slot(a).x - x) - Math.abs(this.slot(b).x - x))[0];
    if (k === undefined) return;
    this.out.push(k); sfx.blow(); const s = this.slot(k); for (let i = 0; i < 6; i++) fx.emit({ x: s.x, y: s.y - 70, vx: rand(40, -40), vy: rand(-50, -120), life: rand(1, 0.6), size: rand(18, 9), color: '#e8e4f0', kind: 'smoke', drag: 0.4 });
  }
  rawDown(_i: number, x: number, y: number) { if (this.lit && y > this.h - 480 && Math.abs(x - this.cx) < 260) this.blow(x); return true; }
  private async howMany() {
    this.idle = 0;
    const n = this.want, near = shuffle([n - 1, n + 1, n + 2, n - 2].filter((v) => v >= 1 && v <= 5)).slice(0, 2), opts = shuffle([n, ...near]), nodes: Node[] = [];
    await this.tween(this.tavle, { scale: 0 }, 0.25, ease.in);
    await new Promise<void>((done) => {
      opts.forEach((v, k) => {
        const c = this.add((g) => { clay(g, box(-82, -92, 164, 184, 26), '#fffaf0', -92, 92, 6); this.numeral(g, v, -26, 104, v); }, { x: this.cx + (k - 1) * 200, y: 226, z: 40, scale: 0, hitW: 176, hitH: 196, tag: v === n ? 'answer' : 'other' });
        nodes.push(c); void this.tween(c, { scale: 1 }, 0.4, ease.back, k * 0.1);
        c.onDown = () => {
          if (v === n) { for (const q of nodes) q.enabled = false; this.right(c.x, c.y); void this.after(say(`count${n}` as Line)).then(() => { for (const q of nodes) void this.tween(q, { scale: 0 }, 0.3, ease.in).then(() => (q.dead = true)); done(); }); }
          else { this.wrong(`count${v}` as Line); void this.tween(c, { alpha: 0.35 }, 0.3); c.enabled = false; }
        };
      });
      this.hint = () => { const a = nodes.find((q) => q.tag === 'answer'); return a ? { from: a } : null; };
      void this.ask('kage.howmany');
    });
    this.hint = null;
  }
}

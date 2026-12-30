import { Game } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, oval, shadow, sprite } from '../art/kit';
import { SLOT, drawWear, type Wear } from '../art/agnes';
import { cloud, sun } from '../art/things';
import { grad, tree } from '../art/places';
import { say, sfx, type Line } from '../engine/audio';
import { ease, rand, sample, seeded, shuffle } from '../engine/util';

type Vejr = 'Regn' | 'Sol' | 'Sne';
const SET: Record<Vejr, Wear[]> = { Regn: ['regnjakke', 'gummistovler', 'regnhat'], Sol: ['sommerkjole', 'solhat', 'solbriller', 'sandaler'], Sne: ['vinterjakke', 'hue', 'vinterstovler', 'halstorklaede'] };

/** Vejr og tøj: se ud ad vinduet, og klæd Agnes på. Bagefter går hun ud i vejret. */
export class Toj extends Game {
  id = 'toj' as const;
  rounds = 3;
  private order: Vejr[] = shuffle(['Regn', 'Sol', 'Sne']);
  private v: Vejr = 'Regn';
  private outside = { a: 0 };
  setup() {
    const a = this.agnesNode; a.x = this.w * 0.43; a.y = this.h - 42; a.scale = 1.42; a.z = 10; a.hitW = 150;
    this.agnes.underwear = true;
    const win = this.add((g) => this.window(g), { x: 185, y: 330, z: 1, hitW: 260, hitH: 270 });
    win.onDown = () => { sfx.tap(); this.repeat(); };
  }
  private window(g: G) {
    const { t, v } = this;
    clay(g, box(-138, -142, 276, 284, 26), '#fffaf0', -142, 142, 7);
    g.save(); g.beginPath(); g.roundRect(-116, -120, 232, 240, 14); g.clip(); g.translate(-116, -120);
    this.weather(g, 232, 240, v, t, 0.62); g.restore();
    clay(g, box(-7, -122, 14, 244, 4), '#fffaf0', -122, 122, 2); clay(g, box(-118, -7, 236, 14, 4), '#fffaf0', -7, 7, 2);
    clay(g, box(-154, 132, 308, 26, 10), '#fffaf0', 132, 158, 4);
  }
  /** Samme vejr i vinduet og udenfor. */
  private weather(g: G, w: number, h: number, v: Vejr, t: number, s: number) {
    if (v === 'Sol') { grad(g, w, h, '#7fd0f7', '#d8f3fb'); g.save(); g.translate(w * 0.72, h * 0.27); g.scale(s, s); sun(g, t, true); g.restore(); fill(g, oval(w * 0.5, h * 1.02, w * 0.8, h * 0.3), '#ffe0a0'); fill(g, box(-9, h * 0.66, w + 18, h * 0.09, 0), '#5fc0ee'); fill(g, oval(w * 0.4, h * 1.05, w * 0.9, h * 0.29), '#ffe6b0'); }
    else {
      const rain = v === 'Regn'; if (rain) grad(g, w, h, '#8ea3c4', '#c5d3e0'); else grad(g, w, h, '#a9c4e8', '#eaf2fb');
      for (const [x, y, q] of [[0.25, 0.14, 1], [0.75, 0.2, 1.15], [0.5, 0.08, 1.3]]) { g.save(); g.translate(w * x, h * y); g.scale(s * q, s * q); cloud(g, 1, rain ? '#7485a8' : '#f4f8ff'); g.restore(); }
      fill(g, oval(w * 0.5, h * 1.02, w * 0.85, h * 0.3), rain ? '#7db573' : '#ffffff'); g.save(); g.translate(w * 0.2, h * 0.86); g.scale(s * 1.2, s * 1.2); tree(g, 0, 0, 1, rain ? '#4f9e62' : '#dfeaf5', true); g.restore();
      const r = seeded(4), n = Math.round((w * h) / 2600) + 14;
      for (let i = 0; i < Math.min(n, 190); i++) { const x0 = r() * w, sp = 0.7 + r() * 0.6, p = (r() + t * (rain ? 1.35 : 0.16) * sp) % 1; if (rain) line(g, 'rgba(225,240,255,.8)', 3, (q) => { q.moveTo(x0, p * h * 1.1 - 20); q.lineTo(x0 - 4, p * h * 1.1); }); else fill(g, circle(x0 + Math.sin(t + i) * 12, p * h * 1.1 - 10, 2.5 + r() * 4), '#ffffff'); }
      if (rain && s > 0.8) for (const [x, y, q] of [[0.3, 0.93, 1], [0.72, 0.9, 1.3], [0.52, 0.97, 1.5]]) { fill(g, oval(w * x, h * y, 80 * q, 17 * q), '#8fc3e6'); const k = (t * 1.3 + x * 7) % 1; g.globalAlpha = 1 - k; line(g, '#dff1fb', 3, (c) => c.ellipse(w * x, h * y, 60 * q * k, 12 * q * k, 0, 0, 7)); g.globalAlpha = 1; }
      if (!rain && s > 0.8) { g.save(); g.translate(w * 0.8, h * 0.9); shadow(g, 0, 0, 80); for (const [y, q] of [[-46, 56], [-122, 42], [-186, 31]]) clay(g, circle(0, y, q), '#ffffff', y - q, y + q, 6); for (const x of [-10, 10]) fill(g, circle(x, -194, 4.5), PAL.ink); fill(g, box(0, -186, 36, 9, 4), PAL.orange); for (const y of [-130, -106]) fill(g, circle(0, y, 5), PAL.ink); g.restore(); }
    }
  }
  async round(i: number) {
    const v = (this.v = this.order[i % 3]), l = this.level, a = this.agnes, A = this.agnesNode;
    a.outfit = {}; a.underwear = true; this.outside.a = 0;
    const good = l === 1 ? [SET[v][0], ...sample(SET[v].slice(1), 1)] : l === 2 ? [SET[v][0], ...sample(SET[v].slice(1), 2)] : SET[v];
    const bad = sample((Object.keys(SET) as Vejr[]).filter((q) => q !== v).flatMap((q) => SET[q]), [1, 1, 2, 2][l - 1]);
    void this.ask(`toj.${v.toLowerCase()}` as Line);
    const items = shuffle([...good, ...bad]), left = new Map<Node, Wear>();
    const t: Target = { x: A.x, y: this.h - 260, r: 210, node: A };
    await new Promise<void>((done) => {
      items.forEach((w, j) => {
        // Skabet: 2 kolonner × 3 hylder
        const x = this.w - 292 + (j % 2) * 162, y = 212 + Math.floor(j / 2) * (this.h * 0.265), s = 0.92;
        const n = this.add((g) => sprite(g, 'w' + w, 210, 190, (q) => drawWear(q, w), 1.3), { x, y, z: 20 + j, scale: 0, hitW: 158, hitH: 170, tag: (good.includes(w) ? 'good:' : 'bad:') + w });
        if (good.includes(w)) left.set(n, w);
        n.drag = {
          home: { x, y, scale: s }, targets: () => [t], accepts: () => good.includes(w),
          onPick: () => void say(`wear.${w}` as Line),
          onAccept: async () => {
            left.delete(n);
            const dy = { torso: -100, head: -285, feet: -20, neck: -145, eyes: -195 }[SLOT[w]] * A.scale;
            await this.tween(n, { x: A.x, y: A.y + dy, rot: 0, scale: 1.2 }, 0.16);
            n.dead = true; a.outfit = { ...a.outfit, [SLOT[w]]: w }; A.poke(5); this.right(A.x, A.y + dy);
            if (!left.size) { await this.wait(0.9); done(); }
          },
          onReject: () => { const q = (Object.keys(SET) as Vejr[]).find((k) => SET[k].includes(w))!; this.wrong(`toj.for${q}` as Line); A.poke(-3); },
        };
        void this.tween(n, { scale: s }, 0.4, ease.back, 0.2 + j * 0.08);
      });
      this.hint = () => { const e = [...left][0]; return e ? { from: e[0], to: t } : null; };
    });
    this.hint = null;
    for (const n of this.nodes) if (n.tag.startsWith('bad:')) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.3, ease.in).then(() => (n.dead = true)); }
    // Ud i vejret
    await this.tween(this.outside, { a: 1 }, 0.6);
    a.react('cheer', 3.4);
    const said = this.after(say(`toj.klar${v}` as Line));
    for (let k = 0; k < 6; k++) { await this.wait(0.48); if (v === 'Regn') { sfx.splash(); for (let q = 0; q < 14; q++) fx.emit({ x: A.x + rand(60, -60), y: A.y, vx: rand(260, -260), vy: rand(-160, -420), g: 900, life: 0.8, size: 17, color: '#8fd0f5', kind: 'drop', drag: 0.8 }); } else if (v === 'Sne') { fx.puff(A.x, A.y - 5, '#ffffff', 7); sfx.boing(); } else { sfx.count(1 + (k % 5)); fx.sparkle(A.x + rand(200, -200), A.y - rand(400, 100), '#ffd75e', 6, 160); } }
    await said; await this.wait(0.3);
    if (i < this.rounds - 1) { a.outfit = {}; await this.tween(this.outside, { a: 0 }, 0.4); }
  }
  /** Udendørs-billedet ligger over stuen, men bag Agnes. */
  render(g: G) {
    if (this.outside.a > 0 && !this.back) this.back = this.add((q) => { q.globalAlpha *= this.outside.a; this.weather(q, this.w, this.h, this.v, this.t, 1); }, { z: 9 });
    super.render(g);
  }
  private back?: Node;
}

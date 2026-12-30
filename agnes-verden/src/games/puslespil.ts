import { Game } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { PAL, box, clay, fill, sprite, quality } from '../art/kit';
import { Agnes } from '../art/agnes';
import { animal } from '../art/critters';
import { cake, candle, cloud, flame, flower, loco, sun } from '../art/things';
import { grad, jig, tree } from '../art/places';
import { say, type Line } from '../engine/audio';
import { ease, sample, shuffle } from '../engine/util';

type Pic = 'agnes' | 'kat' | 'tog' | 'gris' | 'kage' | 'and';
const PW = 540, PH = 420;
/** Motivet i 540 × 420 med origo øverst til venstre. Store, forskellige farveflader gør brikkerne til at kende. */
function picture(g: G, k: Pic) {
  const at = (x: number, y: number, s: number, f: () => void) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
  if (k === 'kage') { grad(g, PW, PH, '#bfe6fb', '#fde2ef'); at(270, 392, 1, () => { cake(g); for (const x of [-100, 0, 100]) at(x, -245, 1, () => { candle(g, x ? PAL.blue : PAL.green); g.translate(0, -56); flame(g, x); }); }); return; }
  grad(g, PW, PH, '#8fd6f5', '#dff3ee'); at(455, 80, 0.8, () => sun(g, 1)); at(110, 75, 0.8, () => cloud(g));
  fill(g, box(-20, 270, PW + 40, 200, 0), '#8ed481'); at(80, 300, 1.1, () => tree(g, 0, 0, 1, '#5cb865')); at(480, 300, 0.9, () => tree(g, 0, 0, 1, '#4fae6a', true));
  for (const [x, y, i] of [[60, 390, 0], [130, 360, 1], [430, 370, 2], [490, 400, 0]]) at(x, y, 1.1, () => flower(g, i, [PAL.red, PAL.purple, PAL.pink][i]));
  if (k === 'agnes') { const a = new Agnes(); a.pose = 'cheer'; a.t = 0.05; for (let i = 0; i < 40; i++) a.step(0.0001 + 1 / 60); a.pose = 'wave'; a.t = 1; at(270, 408, 1.2, () => a.draw(g)); }
  else if (k === 'tog') at(275, 380, 1.45, () => loco(g, 0.3, true));
  else at(270, 400, 1.75, () => animal(g, k as 'kat' | 'gris' | 'and', { t: 1, open: 0.5 }));
}
const GRID: [number, number][] = [[2, 1], [3, 1], [2, 2], [3, 2]];

/** Rumforståelse: få, store brikker og et svagt forlæg. */
export class Puslespil extends Game {
  id = 'puslespil' as const;
  rounds = 3;
  private pics: Pic[] = sample(['agnes', 'kat', 'tog', 'gris', 'kage', 'and'] as Pic[], 3);
  async round(i: number) {
    const [nx, ny] = GRID[this.level - 1], pic = this.pics[i], bx = 212 + PW / 2, by = this.h / 2 + 46, pw = PW / nx, ph = PH / ny, k = Math.min(pw, ph) * 0.15;
    let ghost = 0.22, whole = 0;
    const board = this.add((g) => {
      sprite(g, 'frame', PW + 80, PH + 80, (q) => { clay(q, box(-PW / 2 - 22, -PH / 2 - 22, PW + 44, PH + 44, 26), '#d9a066', -PH / 2 - 22, PH / 2 + 22, 7); fill(q, box(-PW / 2, -PH / 2, PW, PH, 8), '#fffaf0'); });
      const a = g.globalAlpha; g.globalAlpha = a * ghost; this.pic(g, pic); g.globalAlpha = a * whole; if (whole) this.pic(g, pic); g.globalAlpha = a;
    }, { x: bx, y: by + 700, z: 3 });
    await this.tween(board, { y: by }, 0.6, ease.back);
    void this.ask('puslespil.intro');
    // Tapper: +1/-1 på indre kanter
    const v = Array.from({ length: ny }, () => Array.from({ length: nx - 1 }, () => (Math.random() < 0.5 ? 1 : -1))), hz = Array.from({ length: ny - 1 }, () => Array.from({ length: nx }, () => (Math.random() < 0.5 ? 1 : -1)));
    const cells = shuffle(Array.from({ length: nx * ny }, (_, q) => q)), left = new Map<Node, Target>(), used = new Set<Target>(), slots: Target[] = [];
    for (let q = 0; q < nx * ny; q++) { const t: Target = { x: bx - PW / 2 + ((q % nx) + 0.5) * pw, y: by - PH / 2 + (Math.floor(q / nx) + 0.5) * ph, r: Math.min(130, Math.max(pw, ph) * 0.55) }; t.open = () => !used.has(t); slots.push(t); }
    const tx0 = bx + PW / 2 + 40, tw = this.w - tx0 - 16, cols = cells.length > 3 ? 2 : 1, rows = Math.ceil(cells.length / cols), th = this.h - 130, s = Math.min(0.92, (tw / cols - 8) / (pw + k * 1.2), (th / rows - 8) / (ph + k * 1.2));
    await new Promise<void>((done) => {
      cells.forEach((q, j) => {
        const cx = q % nx, cy = Math.floor(q / nx), t = slots[q], x = tx0 + tw * (((j % cols) + 0.5) / cols), y = 112 + th * ((Math.floor(j / cols) + 0.5) / rows);
        const shape = jig(pw, ph, cy ? -hz[cy - 1][cx] : 0, cx < nx - 1 ? v[cy][cx] : 0, cy < ny - 1 ? hz[cy][cx] : 0, cx ? -v[cy][cx - 1] : 0, k), W = pw + k * 4, H = ph + k * 4;
        const n = this.add((g) => sprite(g, `pz${pic}${nx}${ny}${q}${i}`, W, H, (c) => {
          c.save(); c.clip(shape); c.translate(-(cx + 0.5) * pw, -(cy + 0.5) * ph); picture(c, pic); c.restore();
          c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.save(); c.clip(shape); c.stroke(shape); c.restore(); c.strokeStyle = 'rgba(59,47,74,.35)'; c.lineWidth = 1.6; c.stroke(shape);
        }), { x: this.w + 200, y, z: 20 + j, scale: s, hitW: pw + k, hitH: ph + k, tag: 'piece' });
        left.set(n, t);
        n.drag = {
          home: { x, y, scale: s }, targets: () => slots, accepts: (o) => o === t,
          onAccept: async () => {
            left.delete(n); used.add(t); n.z = 5;
            await this.tween(n, { x: t.x, y: t.y, scale: 1, rot: 0 }, 0.15);
            this.right(t.x, t.y);
            if (!left.size) done();
          },
          onReject: () => { this.mistakes++; void this.wrongPlace(); },
        };
        void this.tween(n, { x }, 0.55, ease.back, 0.1 + j * 0.1);
      });
      this.hint = () => { const e = [...left][0]; return e ? { from: e[0], to: e[1] } : null; };
    });
    this.hint = null; ghost = 0;
    const o = { v: 0 }; board.z = 6; board.update = () => { whole = o.v; };
    await this.tween(o, { v: 1 }, 0.4); // samlingerne forsvinder, og billedet bliver helt
    board.poke(5); await this.after(say(`pic.${pic}` as Line)); await this.cheer();
    for (const n of this.nodes) if (n.tag === 'piece') n.dead = true;
    await this.tween(board, { y: this.h + 400 }, 0.5, ease.in); board.dead = true;
  }
  private wrongPlace() { this.mistakes--; this.wrong(...(this.mistakes % 2 ? (['retry1'] as Line[]) : [])); }
  private pic(g: G, k: Pic) { sprite(g, 'pic' + k + quality, PW, PH, (q) => { q.translate(-PW / 2, -PH / 2); picture(q, k); }); }
}

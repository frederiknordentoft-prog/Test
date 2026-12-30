import { Game } from '../scenes/game';
import type { Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { sprite, type Color } from '../art/kit';
import { monster } from '../art/critters';
import { food, type Food } from '../art/things';
import { say, sfx, type Line } from '../engine/audio';
import { clamp, ease, lerp, sample, shuffle } from '../engine/util';

type C = 'red' | 'blue' | 'yellow' | 'green';
const FOODS: Record<C, Food[]> = { red: ['aeble', 'jordbaer'], blue: ['blaabaer', 'fisk'], yellow: ['banan', 'citron'], green: ['paere', 'agurk'] };
interface Mon { c: C; n: Node; t: Target; open: number; happy: number }

/** Farver: hvert monster spiser kun sin egen farve. */
export class Farver extends Game {
  id = 'farver' as const;
  private mons: Mon[] = [];
  async intro() { void this.ask('farver.intro'); }

  private setMonsters(n: number) {
    if (this.mons.length === n) return;
    for (const m of this.mons) this.tween(m.n, { y: this.h + 260 }, 0.5, ease.in).then(() => (m.n.dead = true));
    const x0 = 230, span = this.w - x0 - 20, s = n === 4 ? 0.88 : n === 3 ? 1.02 : 1.15;
    this.mons = sample(['red', 'blue', 'yellow', 'green'] as C[], n).map((c, i) => {
      const x = x0 + span * ((i + 0.5) / n), y = this.h - 128;
      const m: Mon = { c, open: 0, happy: 0, t: { x, y: y - 6, r: Math.min(150, span / n / 2 + 24) }, n: null! };
      m.n = this.add((g) => monster(g, c as Color, { t: this.t, seed: i * 2, open: m.open, happy: m.happy > 0.25, look: this.lookFrom(x, y) }), { x, y: this.h + 260, z: 10, scale: s, hitW: 200, hitH: 200 });
      m.n.onDown = () => { m.happy = 0.8; sfx.giggle(); void say(`only.${c}` as Line); };
      m.n.update = (dt) => { m.happy -= dt; m.open = lerp(m.open, m.t.near ? 1 : 0, 1 - Math.exp(-14 * dt)); };
      m.t.node = m.n;
      this.tween(m.n, { y }, 0.7, ease.back, 0.1 + i * 0.12);
      return m;
    });
  }
  private lookFrom(x: number, y: number) { const f = this.finger; if (!f || this.t - f.t > 2) return { x: 0, y: -0.2 }; const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }

  async round() {
    const l = this.level, n = Math.min(4, l + 1);
    this.setMonsters(n);
    const count = [2, 3, 4, 5][l - 1], cs = this.mons.map((m) => m.c);
    const list = shuffle([...cs, ...shuffle(cs)].slice(0, count).map((c, i) => ({ c, f: FOODS[c][i >= cs.length ? 1 : Math.random() < 0.5 ? 0 : 1] })));
    // Samme madvare to gange er i orden; samme farve to gange får de to forskellige varer
    for (const a of list) for (const b of list) if (a !== b && a.c === b.c && a.f === b.f) b.f = FOODS[b.c].find((f) => f !== a.f)!;
    const left = new Map<Node, C>();
    await new Promise<void>((done) => {
      list.forEach(({ c, f }, i) => {
        const x = this.w * 0.17 + this.w * 0.72 * ((i + 0.5) / list.length), y = 246;
        const it = this.add((g) => sprite(g, 'food' + f, 150, 150, (q) => food(q, f), 1.2), { x, y: -100, z: 20 + i, hitW: 140, hitH: 140, tag: 'food:' + c });
        left.set(it, c);
        it.drag = {
          home: { x, y }, targets: () => this.mons.map((m) => m.t), accepts: (t) => this.mons.find((m) => m.t === t)!.c === c,
          onPick: () => void say(`food.${f}` as Line),
          onAccept: async (t) => {
            const m = this.mons.find((q) => q.t === t)!; left.delete(it); m.open = 1;
            void this.tween(it, { x: t.x, y: t.y + 24, scale: 0.15, rot: 1.5 }, 0.22, ease.in).then(() => { it.dead = true; });
            await this.wait(0.2);
            sfx.munch(); this.right(t.x, t.y - 40); m.happy = 1.5; m.n.poke(9); fx.hearts(t.x, t.y - 110, 5);
            if (!left.size) { await this.wait(0.6); await this.after(Math.random() < 0.5 ? say('farver.yum') : this.cheer()); done(); }
          },
          onReject: (t) => { const m = this.mons.find((q) => q.t === t)!; this.wrong(`only.${m.c}` as Line); this.shake(m.n); },
        };
        void this.tween(it, { y }, 0.6, ease.bounce, 0.3 + i * 0.1);
      });
      this.hint = () => { const e = [...left][0]; if (!e) return null; const m = this.mons.find((q) => q.c === e[1])!; return { from: e[0], to: m.t }; };
      this.idle = 0;
    });
  }
  private shake(n: Node) { const x = n.x; let k = 0.5; const old = n.update; n.update = (dt) => { old?.(dt); k -= dt; n.x = x + Math.sin(k * 40) * 9 * clamp(k * 2); if (k <= 0) { n.x = x; n.update = old; } }; }
}

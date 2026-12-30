import { Game } from '../scenes/game';
import type { Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, sprite } from '../art/kit';
import { SHAPES, SHAPE_COLOR, cloud, loco, shapeBlock, wagon, type ShapeKey } from '../art/things';
import { say, sfx, type Line } from '../engine/audio';
import { ease, rand, sample, shuffle } from '../engine/util';

/** Former: hver vogn har et hul. Toget kører først, når alle er med. */
export class Tog extends Game {
  id = 'tog' as const;
  setup() { this.agnesNode.y = this.h * 0.67; this.agnesNode.scale = 0.66; this.agnesNode.x = 96; this.agnesNode.z = 2; }
  async intro() { void this.ask('tog.intro'); }
  async round(i: number) {
    const n = [2, 3, 3, 4][this.level - 1], keys = i === 0 && this.level === 1 ? (['cirkel', 'firkant'] as ShapeKey[]) : sample(SHAPES, n);
    const s = Math.min(1, (this.w - 60) / (262 + n * 216)), y = this.h - 60;
    // Hele toget flytter sig med én værdi, så vogne, former og røg følges ad
    const train = { x: -this.w * 1.15 }, total = 262 + n * 216, left0 = (this.w - total * s) / 2 + 14;
    let speed = 0, prev = train.x, puff = 0, happy = false, a = 0;
    const px = (k: number) => left0 + (k * 216 + 104) * s;
    const lx = left0 + (n * 216 + 134) * s;
    const L = this.add((g) => loco(g, a, happy), { y, z: 10, scale: s, hitW: 262, hitH: 230, hitY: -115 });
    L.onDown = () => sfx.toot();
    L.update = (dt) => {
      speed = (train.x - prev) / Math.max(dt, 0.001); prev = train.x; a += (speed * dt) / (28 * s); L.x = lx + train.x;
      if (Math.abs(speed) > 30 && (puff -= dt) < 0) { puff = 0.17; sfx.chug(); fx.emit({ x: L.x + 78 * s, y: y - 225 * s, vx: -speed * 0.25 + rand(20, -20), vy: -90, life: 1.2, size: 30, color: '#ffffff', kind: 'smoke', drag: 0.4 }); }
    };
    const cars = keys.map((k, j) => {
      const t: Target = { x: px(j), y: y - 122 * s, r: 118 }, c = [PAL.green, PAL.yellow, PAL.purple, PAL.pink][(j + i) % 4]; let full = false;
      const node = this.add((g) => { wagon(g, k, c, a, !!t.near, this.level <= 2); if (full) { g.save(); g.translate(0, -122); sprite(g, 'sb' + k, 150, 150, (q) => shapeBlock(q, k, 56)); g.restore(); } }, { y, z: 9 - j, scale: s });
      node.update = () => { node.x = px(j) + train.x; }; t.node = node; t.open = () => !full;
      return { k, t, node, fill: () => { full = true; } };
    });
    await this.tween(train, { x: 0 }, 1.7, ease.out); sfx.toot();
    if (i > 0) void this.ask('tog.intro');
    const left = new Map<Node, ShapeKey>(), clouds: Node[] = [];
    let mixed = shuffle(keys); if (mixed.every((k, j) => k === keys[j])) mixed = mixed.reverse();
    await new Promise<void>((done) => {
      mixed.forEach((k, j) => {
        const x = this.w * 0.56 + (j - (n - 1) / 2) * Math.min(200, (this.w * 0.76) / n), yy = 250;
        const it = this.add((g) => sprite(g, 'sb' + k, 150, 150, (q) => shapeBlock(q, k, 56), 1.2), { x, y: -90, z: 30 + j, hitW: 150, hitH: 150, tag: 'shape:' + k });
        left.set(it, k);
        const c0 = this.add((g) => cloud(g, 0.95), { x, y: -30, z: 4, alpha: 0.95 }); clouds.push(c0); void this.tween(c0, { y: yy + 62 }, 0.6, ease.bounce, j * 0.1);
        it.drag = {
          home: { x, y: yy }, targets: () => cars.map((c) => c.t), accepts: (t) => cars.find((c) => c.t === t)!.k === k,
          onPick: () => void say(`shape.${k}` as Line),
          onAccept: async (t) => {
            const c = cars.find((q) => q.t === t)!; left.delete(it);
            await this.tween(it, { x: t.x, y: t.y, scale: s, rot: 0 }, 0.14);
            it.dead = true; c.fill(); c.node.poke(5); this.right(t.x, t.y, SHAPE_COLOR[k]);
            if (!left.size) { await this.wait(0.8); done(); }
          },
          onReject: (t) => { t.node?.poke(-4); this.wrong('shape.no'); },
        };
        void this.tween(it, { y: yy }, 0.6, ease.bounce, j * 0.1);
      });
      this.hint = () => { const e = [...left][0]; if (!e) return null; return { from: e[0], to: cars.find((c) => c.k === e[1])!.t }; };
    });
    this.hint = null; happy = true; for (const c of clouds) void this.tween(c, { y: -120 }, 0.7, ease.in).then(() => (c.dead = true)); sfx.toot(); this.agnes.react('wave', 2.4);
    const said = this.after(say('tog.go'));
    await this.wait(0.5);
    await this.tween(train, { x: this.w * 1.2 }, 2.3, ease.in);
    await said;
    L.dead = true; for (const c of cars) c.node.dead = true;
  }
}

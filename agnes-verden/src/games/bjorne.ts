import { Game } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { bear, type Size } from '../art/critters';
import { bearThing, type BearThing } from '../art/things';
import { PAL, sprite } from '../art/kit';
import { say, sfx, type Line } from '../engine/audio';
import { ease, shuffle } from '../engine/util';

const S: Record<Size, number> = { lille: 0.6, mellem: 0.88, stor: 1.2 };
const FUR: Record<Size, string> = { lille: '#e0ae7c', mellem: '#c98a5a', stor: '#a9714b' };
/** Hvor tingen sidder på bjørnen (bjørnens egne mål) og hvor stor den er dér. */
const AT: Record<BearThing, [number, number, number]> = { hat: [0, -254, 1], skaal: [0, -62, 0.95], ballon: [92, -230, 1], bold: [0, -62, 0.95] };
interface B { s: Size; n: Node; t: Target; happy: number; has: boolean }

/** Størrelser: stor, mellem og lille. Samme form og farve, så kun størrelsen kan være svaret. */
export class Bjorne extends Game {
  id = 'bjorne' as const;
  maxLevel = 3;
  private bears: B[] = [];
  private thing: BearThing = 'hat';
  private color: string = PAL.blue;
  private order: BearThing[] = shuffle(['hat', 'skaal', 'ballon', 'bold']);
  private setBears(sizes: Size[]) {
    if (this.bears.length === sizes.length) return;
    for (const b of this.bears) b.n.dead = true;
    const x0 = 240, span = this.w - x0 - 30, ws = sizes.map((s) => 0.5 + S[s]), tot = ws.reduce((a, b) => a + b, 0); let acc = 0;
    this.bears = sizes.map((s, i) => {
      const x = x0 + span * ((acc + ws[i] / 2) / tot); acc += ws[i];
      const b: B = { s, happy: 0, has: false, t: { x, y: 0, r: 0 }, n: null! };
      b.n = this.add((g) => {
        bear(g, { t: this.t, seed: i * 1.7, happy: b.happy > 0, open: b.happy > 0 ? 0.6 : 0, look: this.agnes.look }, FUR[s], (q) => { if (b.has && this.thing === 'hat') this.put(q, b); });
        if (b.has && this.thing !== 'hat') this.put(g, b);
      }, { x, y: this.h + 380, z: 10, scale: S[s], hitW: 170, hitH: 250, hitY: -120 });
      b.n.onDown = () => { b.happy = 0.8; sfx.boing(); };
      b.n.update = (dt) => { b.happy -= dt; };
      b.t.node = b.n;
      void this.tween(b.n, { y: this.h - 34 }, 0.7, ease.back, i * 0.12);
      return b;
    });
  }
  private put(g: G, b: B) { const [x, y, k] = AT[this.thing]; g.save(); g.translate(x, y); g.scale(k, k); if (this.thing === 'ballon') g.rotate(Math.sin(this.t * 2 + b.t.x) * 0.08); this.piece(g); g.restore(); }
  private piece(g: G) { const { thing, color } = this; sprite(g, thing + color, 150, 170, (q) => bearThing(q, thing, color), 1.3); }

  async round(i: number) {
    const sizes: Size[] = this.level === 1 ? ['lille', 'stor'] : ['lille', 'mellem', 'stor'];
    this.setBears(this.level >= 3 ? shuffle(sizes) : sizes);
    this.thing = this.order[i % 4]; this.color = [PAL.blue, PAL.red, PAL.purple, PAL.green][i % 4];
    const [ax, ay] = AT[this.thing];
    for (const b of this.bears) { b.has = false; b.t.x = b.n.x + ax * S[b.s] * 0.5; b.t.y = this.h - 34 + (ay * 0.5 - 75) * S[b.s]; b.t.r = 95 + 55 * S[b.s]; b.t.open = () => !b.has; }
    const asked = this.ask(`bjorne.${this.thing}` as Line);
    const left = new Map<Node, Size>();
    await new Promise<void>((done) => {
      const mixed = shuffle(sizes); if (sizes.length > 1 && mixed.every((s, k) => s === this.bears[k].s)) mixed.reverse();
      mixed.forEach((s, k) => {
        const x = this.w * 0.17 + this.w * 0.72 * ((k + 0.5) / sizes.length), y = 310 - 50 * S[s] - (this.thing === 'ballon' ? 14 * S[s] : 0), hit = 124 / S[s];
        const it = this.add((g) => this.piece(g), { x, y: -120, z: 20 + k, scale: S[s], hitW: Math.max(130, hit), hitH: Math.max(140, hit), tag: 'size:' + s });
        left.set(it, s);
        it.drag = {
          home: { x, y, scale: S[s] }, targets: () => this.bears.map((b) => b.t), accepts: (t) => this.bears.find((b) => b.t === t)!.s === s,
          onPick: () => void say(`size.${s}` as Line),
          onAccept: async (t) => {
            const b = this.bears.find((q) => q.t === t)!, [bx, by, k2] = AT[this.thing]; left.delete(it);
            await this.tween(it, { x: b.n.x + bx * S[s], y: b.n.y + by * S[s], scale: S[s] * k2, rot: 0 }, 0.16);
            it.dead = true; b.has = true; b.happy = 1.6; b.n.poke(8); this.right(b.n.x, b.n.y - 150 * S[s]);
            const spoken = this.after(say(`size.ok.${s}` as Line));
            if (!left.size) { await spoken; for (const q of this.bears) { q.happy = 1.6; q.n.poke(8); } sfx.boing(); await this.cheer(); await this.wait(0.3); done(); }
          },
          onReject: (t) => { const b = this.bears.find((q) => q.t === t)!; b.n.poke(-5); this.wrong(S[s] > S[b.s] ? 'size.tooBig' : 'size.tooSmall'); },
        };
        void this.tween(it, { y }, 0.6, ease.bounce, 0.3 + k * 0.12);
      });
      this.hint = () => { const e = [...left][0]; if (!e) return null; return { from: e[0], to: this.bears.find((b) => b.s === e[1])!.t }; };
    });
    void asked;
  }
}

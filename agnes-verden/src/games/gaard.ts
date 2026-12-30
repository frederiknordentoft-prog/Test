import { Game } from '../scenes/game';
import type { Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { ANIMALS, animal, type Animal } from '../art/critters';
import { say, sfx, type Line } from '../engine/audio';
import { ease, sample, shuffle } from '../engine/util';

/** Lytte og ordforråd: "Find koen" og senere "Hvem siger muh?". Kun tryk, ingen træk. */
export class Gaard extends Game {
  id = 'gaard' as const;
  rounds = 5;
  private used: Animal[] = [];
  async round(i: number) {
    const n = Math.min(4, this.level + 1), sound = this.level >= 2 && i % 2 === 1;
    let fresh = ANIMALS.filter((a) => !this.used.includes(a)); if (!fresh.length) fresh = ANIMALS;
    const want = sample(fresh, 1)[0]; this.used.push(want);
    const show = shuffle([want, ...sample(ANIMALS.filter((a) => a !== want), n - 1)]);
    const x0 = 230, span = this.w - x0 - 30, s = n === 4 ? 1.12 : 1.35, y = this.h - 96, nodes: Node[] = [];
    const state = show.map(() => ({ happy: 0, talk: 0 }));
    const ask = (first = false) => this.ask(...(first ? ['gaard.intro' as Line] : []), (sound ? `who.${want}` : `find.${want}`) as Line);
    show.forEach((k, j) => {
      const st = state[j], tx = x0 + span * ((j + 0.5) / n), side = j < n / 2 ? -150 : this.w + 150;
      const node = this.add((g) => { g.translate(0, -Math.abs(Math.sin(this.t * 9)) * (st.happy > 0 ? 34 : walking ? 14 : 0)); animal(g, k, { t: this.t, seed: j * 1.9, happy: st.happy > 0, open: st.talk > 0 ? Math.abs(Math.sin(this.t * 12)) : 0, look: { x: 0, y: 0 } }); }, { x: side, y: y - (j % 2) * 34, z: 20 - (j % 2), scale: s, hitW: 176, hitH: 215, hitY: -98, tag: k === want ? 'answer' : 'other' });
      let walking = true; node.update = (dt) => { st.happy -= dt; st.talk -= dt; };
      node.enabled = false; nodes.push(node);
      void this.tween(node, { x: tx }, 0.9, ease.out, j * 0.12).then(() => { walking = false; node.enabled = true; });
    });
    await this.wait(0.8);
    await new Promise<void>((done) => {
      show.forEach((k, j) => {
        nodes[j].onDown = () => {
          const st = state[j]; st.talk = 1.7;
          if (k === want) {
            for (const q of nodes) q.onDown = undefined;
            this.hint = null; st.happy = 2.6; this.right(nodes[j].x, y - 130 * s); fx.hearts(nodes[j].x, y - 230 * s, 5);
            void this.after(say(`says.${k}` as Line)).then(() => this.cheer()).then(done);
          } else {
            // Dyret fortæller selv, hvem det er. Så er et forkert tryk også læring.
            this.wrong(); sfx.boing(); const m = this.mistakes;
            void this.after(say(`says.${k}` as Line)).then(() => { if (this.mistakes === m) void ask(); });
          }
        };
      });
      this.hint = () => { const j = show.indexOf(want); return { from: { x: nodes[j].x, y: nodes[j].y - 90 * s } }; };
      this.idle = 0; void ask(i === 0);
    });
    await Promise.all(nodes.map((q, j) => { q.enabled = false; return this.tween(q, { x: j < n / 2 ? -200 : this.w + 200 }, 0.6, ease.in, j * 0.05); }));
    for (const q of nodes) q.dead = true;
  }
}

import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { sfx } from '../engine/audio';
import { ease, rand } from '../engine/util';
import type { Game } from '../scenes/game';
import { har } from '../gaver';
import { LOK, lokomotiv } from './tegn';

export const ROEG = ['#ff8f8a', '#ffb76b', '#ffe07a', '#9adf9a', '#8fcaf6', '#c3a4f0'];
/** Røgen fra skorstenen. Med gaven bliver den til en regnbue. */
export function roeg(x: number, y: number, vx: number, nr: number, s = 1) { fx.emit({ x, y, vx: vx + rand(20, -20), vy: -90 * s, life: 1.2, size: 30 * s, color: har('tog.regnbueroeg') ? ROEG[nr % 6] : '#ffffff', kind: 'smoke', drag: 0.4 }); }

/** Et tog på stationen: vogne til venstre, lokomotivet til højre. Alt følger tallet x, så vogne, last og røg hænger sammen. */
export class Stamme {
  /** Forskydning fra hvilepladsen. */ x: number;
  /** Ekstra hjulfart, når det er verden, der ruller. */ rul = 0;
  a = 0; glad = false; ild = 0; skala: number; lok: Node; vogne: Node[]; private x0: number; private midt: number[];
  constructor(private s: Game, private T: number, private bredder: number[], tegn: (g: G, j: number, a: number) => void, tryk?: (j: number) => void) {
    const sum = LOK + (har('tog.dragelok') ? 56 : 0) + bredder.reduce((a, b) => a + b + 20, 0); this.skala = Math.min(1, (s.w - 36) / sum); this.x = -s.w * 1.15; const k = this.skala; this.x0 = (s.w - sum * k) / 2 + 12;
    let at = 0; this.midt = bredder.map((b) => { const m = at + b / 2; at += b + 20; return m; });
    this.lok = s.add((g) => lokomotiv(g, { a: this.a, glad: this.glad, t: s.t, drage: har('tog.dragelok'), ild: this.ild }), { y: T, z: 12, scale: k, hitW: 250, hitH: 220, hitY: -112 });
    this.lok.onDown = () => this.dyt();
    this.vogne = bredder.map((b, j) => { const n = s.add((g) => tegn(g, j, this.a), { y: T, z: 11 - j * 0.1, scale: k, hitW: b, hitH: 180, hitY: -112 }); n.onDown = () => { if (tryk) tryk(j); else { sfx.tap(); n.poke(5); } }; return n; });
    let foer = this.x, pust = 0, nr = 0;
    this.lok.update = (dt) => {
      const v = (this.x - foer) / Math.max(dt, 0.001) + this.rul; foer = this.x; this.a += (v * dt) / (28 * k); this.ild = Math.max(0, this.ild - dt);
      this.lok.x = this.lokx + this.x; this.vogne.forEach((n, j) => { n.x = this.px(j) + this.x; });
      if (Math.abs(v) > 30 && (pust -= dt) < 0) { pust = 0.17; sfx.chug(); roeg(this.lok.x + 78 * k, T - 225 * k, -v * 0.25, nr++, k); }
    };
    this.lok.update(0.016);
  }
  private get lokx() { return this.x0 + (this.bredder.reduce((a, b) => a + b + 20, 0) + 134) * this.skala; }
  /** Midten af vogn j, når toget holder stille. */
  px(j: number) { return this.x0 + this.midt[j] * this.skala; }
  dyt() { if (har('tog.dragelok') && this.ild <= 0) { this.ild = 1; sfx.whoosh(); } sfx.toot(); this.lok.poke(4); for (let i = 0; i < 4; i++) roeg(this.lok.x + 78 * this.skala, this.T - 230 * this.skala, 0, i, this.skala); }
  async ind() { await this.s.tween(this as Stamme, { x: 0 }, 1.6, ease.out); this.dyt(); }
  async ud() { this.glad = true; this.dyt(); await this.s.wait(0.35); await this.s.tween(this as Stamme, { x: this.s.w * 1.2 }, 2.1, ease.in); this.vaek(); }
  vaek() { this.lok.dead = true; for (const n of this.vogne) n.dead = true; }
  /** Alle vogne hopper efter tur. */
  async bolge(f?: (j: number) => void) { for (let j = 0; j < this.vogne.length; j++) { this.vogne[j].poke(8); f?.(j); await this.s.wait(0.16); } }
}

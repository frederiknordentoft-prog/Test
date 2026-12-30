/** "Dryps tur": Dryp svarer selv, tager tit fejl, og barnet er dommeren. Runden tæller hverken for eller imod. */
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, clay, fill, line, oval, path, shadow, sprite } from '../art/kit';
import { say, sfx } from '../engine/audio';
import { ease } from '../engine/util';
import type { BotMove, Game } from '../scenes/game';

const face = (g: G, yes: boolean) => sprite(g, 'tur' + yes, 200, 200, (q) => {
  shadow(q, 0, 78, 70, 0.22); clay(q, box(-76, -76, 152, 152, 46), yes ? PAL.green : PAL.orange, -76, 76, 8);
  fill(q, oval(0, 4, 54, 52), '#fffaf0'); for (const s of [-1, 1]) fill(q, oval(s * 19, -8, 7, 10), '#3b2f4a');
  if (yes) { fill(q, path((p) => { p.moveTo(-26, 14); p.quadraticCurveTo(0, 50, 26, 14); p.quadraticCurveTo(0, 22, -26, 14); }), '#d8485f'); }
  else line(q, '#3b2f4a', 6, (p) => { p.moveTo(-14, 30); p.quadraticCurveTo(0, 20, 14, 30); });
});
/** To store knapper med et nik og et ryst på hovedet. truth = havde Dryp ret? Resolver med true, når barnet dømte rigtigt. */
export class DrypTur {
  private yes!: Node; private no!: Node; open = false;
  constructor(private s: Game, private truth: boolean) {}
  /** x, y = midten mellem knapperne. */
  async judge(x = this.s.w / 2, y = this.s.h * 0.83): Promise<boolean> {
    const { s } = this; void s.ask('tur.rigtigt'); s.dryp.react('think', 3);
    const make = (v: boolean, dx: number) => { const n = s.add((g) => { g.save(); if (v) g.translate(0, Math.sin(s.t * 5) * 6); else g.rotate(Math.sin(s.t * 6) * 0.09); face(g, v); g.restore(); }, { x: x + dx, y, z: 700, scale: 0, hitW: 170, hitH: 170, tag: v ? 'ja' : 'nej' }); void s.tween(n, { scale: 1 }, 0.4, ease.back, v ? 0 : 0.08); return n; };
    this.yes = make(true, -115); this.no = make(false, 115); this.open = true;
    const said = await new Promise<boolean>((res) => { for (const [n, v] of [[this.yes, true], [this.no, false]] as const) n.onDown = () => { if (!this.open) return; this.open = false; sfx.pick(); res(v); }; });
    const good = said === this.truth, n = said ? this.yes : this.no;
    for (const k of [this.yes, this.no]) { k.enabled = false; void s.tween(k, { scale: 0 }, 0.3, ease.in, k === n ? 0.35 : 0).then(() => { k.dead = true; }); }
    if (good) { sfx.yes(); fx.sparkle(n.x, n.y, '#ffd75e'); }
    s.dryp.react(this.truth ? 'cheer' : 'think', 1.6);
    await s.after(say(this.truth ? (good ? 'tur.jaret' : 'tur.jo') : good ? 'tur.fejl' : 'tur.snyd'));
    return good;
  }
  bot(): BotMove | null { if (!this.open) return null; const a = this.truth ? this.yes : this.no, b = this.truth ? this.no : this.yes; return { tap: { x: a.x, y: a.y }, wrong: { tap: { x: b.x, y: b.y } } }; }
}

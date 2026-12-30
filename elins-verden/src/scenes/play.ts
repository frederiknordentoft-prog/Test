import { Scene, type G, type Node } from '../engine/scene';
import { PAL, sprite } from '../art/kit';
import { button, sprite2, type Icon } from '../art/places';
import { gameBack } from '../art/backs';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { save, store, type PlayId } from '../store';
import { go } from '../app';
import { nav } from '../nav';

/** Fælles ramme for de kreative steder: ingen opgaver, ingen point, intet forkert. */
export abstract class Play extends Scene {
  abstract id: PlayId;
  enter() {
    this.name = this.id;
    this.button('home', PAL.purple, 72, 72, () => this.exit());
    store.plays[this.id] = (store.plays[this.id] ?? 0) + 1; save();
    this.setup();
  }
  setup() {}
  exit() { go(nav.hub, 72, 72); }
  /** Startreplikken venter, til hubben har talt ud, og springes over, hvis barnet er i gang. */
  protected async hils(l: Line, ok = () => true) { await this.wait(0.2); for (let i = 0; i < 30 && speaking; i++) await this.wait(0.1); if (!speaking && !this.finger && ok()) void say(l); }
  /** Går hun i stå: hvad kan hun gøre nu? En replik og en knap, der hopper. */
  protected nudge(): { say?: Line; n?: Node } | null { return null; }
  private nudged = 0; private roert = -1;
  step(dt: number) {
    super.step(dt); const f = this.finger?.t ?? -1; if (f !== this.roert) { this.roert = f; this.nudged = 0; }
    if (this.idle < 11 || this.nudged > 1 || speaking) return; const q = this.nudge(); if (!q) return;
    this.idle = 0; this.nudged++; if (q.say) void say(q.say); if (q.n) { const n = q.n; for (const s of [0, 0.5, 1]) void this.wait(s).then(() => n.poke(9)); }
  }
  button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon + color, 140, 140, (q) => button(q, icon, color), s), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f;
    return n;
  }
  drawBack(g: G) { sprite2(g, 'bg' + this.id, this.w, this.h, (q) => gameBack(q, this.id, this.w, this.h)); }
}

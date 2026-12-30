import { Scene, type G } from '../engine/scene';
import { PAL, sprite } from '../art/kit';
import { button, sprite2, type Icon } from '../art/places';
import { gameBack } from '../art/backs';
import { sfx } from '../engine/audio';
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
  button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon + color, 140, 140, (q) => button(q, icon, color), s), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f;
    return n;
  }
  drawBack(g: G) { sprite2(g, 'bg' + this.id, this.w, this.h, (q) => gameBack(q, this.id, this.w, this.h)); }
}

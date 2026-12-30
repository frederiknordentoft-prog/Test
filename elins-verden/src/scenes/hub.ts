import { Scene, type G } from '../engine/scene';
import { ENVS, GAMES, type Env } from '../store';
import { landmark, hubBack } from '../art/places';
import { music, say } from '../engine/audio';
import { go, sleepIfTired } from '../app';
import { gear } from '../parent';
import { nav } from '../nav';

/** Midlertidig hub. */
export class Hub extends Scene {
  name = 'hub';
  enter() {
    music.play(); gear(this); if (sleepIfTired()) return; void say('hvor');
    [...GAMES, ...ENVS, 'papir', 'pony', 'rap', 'bog'].forEach((id, i) => {
      const n = this.add((g) => landmark(g, id as never, this.t), { x: 130 + (i % 6) * 180, y: 260 + Math.floor(i / 6) * 230, hitW: 160, hitH: 170, hitY: -70, tag: id });
      n.onTap = () => { music.pause(); go(GAMES.includes(id as never) ? nav.game(id as never) : ENVS.includes(id as Env) ? nav.room(id as Env) : nav.play(id as never), n.x, n.y); };
    });
  }
  drawBack(g: G) { hubBack(g, this.w, this.h, 'dag'); }
}

import { Game, type BotMove } from '../scenes/game';
import { circle, fill } from '../art/kit';

/** Under opbygning. */
export class Puslespil extends Game {
  id = 'pusle' as const; maxLevel = 8; rounds = 3; private loes: (() => void) | null = null;
  async round() {
    const n = this.add((g) => fill(g, circle(0, 0, 70), '#35b5c9'), { x: this.w / 2, y: this.h / 2, z: 10, hitW: 160, hitH: 160, tag: 'brik' });
    await new Promise<void>((r) => { n.onDown = () => r(); this.loes = r; }); this.loes = null; n.dead = true; this.right(n.x, n.y); this.making = { k: 'puslespil', motiv: 'kanin', n: 2, m: 2 };
  }
  bot(): BotMove | null { return this.loes ? { tap: { x: this.w / 2, y: this.h / 2 } } : null; }
}

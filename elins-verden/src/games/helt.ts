import { Game } from '../scenes/game';
export class Helt extends Game {
  id = 'helt' as const;
  async round() { await this.wait(1); this.right(this.w / 2, this.h / 2); }
  bot() { return null; }
}

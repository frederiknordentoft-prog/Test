import { Game } from '../scenes/game';
export class Killing extends Game {
  id = 'killing' as const;
  async round() { await this.wait(1); this.right(this.w / 2, this.h / 2); }
  bot() { return null; }
}

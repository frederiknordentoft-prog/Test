import { Play } from '../scenes/play';
import type { Env } from '../store';
export class Rum extends Play {
  id = 'leg' as const;
  constructor(w: number, h: number, public env: Env, public ref?: string) { super(w, h); }
}

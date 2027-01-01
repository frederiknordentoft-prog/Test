import type { PageId } from '../core/types';
import type { PageDef } from '../sim/page';
import type { Baked } from './builder';
import { sculptGiant, type GiantCut } from './giant';
import { sculpt, type Cut } from './hand';
import { chasm } from './pages/chasm';
import { crevice } from './pages/crevice';
import { gale } from './pages/gale';
import { lever } from './pages/lever';
import { pond } from './pages/pond';
import { shore } from './pages/shore';
import { sleeper } from './pages/sleeper';
import { trunk } from './pages/trunk';
import { dark } from './pages/dark';
import { deep } from './pages/deep';
import { thread } from './pages/thread';
import { hand } from './pages/hand';
import { white } from './pages/white';
import type { Grade } from './post';
import type { LayerDef, Light, Mover, Scene } from './scene';

export type Place = { light: Light; grade: Grade; build: (page: PageDef) => Scene };
export const PLACES: Record<PageId, Place> = { shore, chasm, crevice, gale, pond, lever, trunk, sleeper, dark, deep, thread, hand, white };

/** A layer whose paper has been cut: plain numbers, ready for the graphics card. */
export type Sheets = Omit<LayerDef, 'paper'> & { baked: Baked };
export type MoverSheets = Omit<Mover, 'paper'> & Sheets;
export type Composed = Omit<Scene, 'far' | 'ground' | 'near' | 'over' | 'front' | 'movers'> & { far: Sheets[]; ground: Sheets; near: Sheets[]; over: Sheets; front: Sheets[]; movers: MoverSheets[]; /** Viskeren's hand, where it comes. */ hand?: Cut; /** And all of it, where it sits. */ giant?: GiantCut };

/** Cut all the paper of a page. The heavy part of opening one, and free of anything a worker does not have. */
export function compose(page: PageDef): Composed {
  const s = PLACES[page.id].build(page), cut = <T extends LayerDef>({ paper, ...d }: T) => ({ ...d, baked: paper.bake() });
  return { ...s, far: s.far.map(cut), ground: cut(s.ground), near: s.near.map(cut), over: cut(s.over), front: s.front.map(cut), movers: (s.movers ?? []).map(cut), hand: page.chase && sculpt(), giant: page.giant && sculptGiant() };
}

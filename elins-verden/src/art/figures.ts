import type { G } from '../engine/scene';
import { sfx, say, type Line } from '../engine/audio';
import type { Env } from '../store';
import type { Life } from './critters';
import { PONIES, pony, type PonyId } from './pony';
import { folk, type FolkId } from './folk';
import { dyr, type DyrId } from './dyr';
import { drawElin } from './elin';
import { drawDryp } from './dryp';

export type FigId = 'elin' | 'dryp' | PonyId | FolkId | DyrId;
export interface Fig {
  /** Hvor figuren hører hjemme. Elin, Guli-bas og Dryp er med fra start. */
  env: Env;
  /** Hvad den kan ud over at gå. */
  mode: 'gaa' | 'flyv' | 'svoem';
  kind: 'pony' | 'folk' | 'dyr';
  /** Højde i figurens egne enheder. */
  h: number;
  draw: (g: G, l: Life) => void;
  /** Lyd eller replik, når man trykker. */
  tap: () => void;
}
const P = (id: PonyId, env: Env, mode: Fig['mode'] = 'gaa'): Fig => ({ env, mode, kind: 'pony', h: 200, draw: (g, l) => pony(g, l, PONIES[id]), tap: () => sfx.neigh() });
const F = (id: FolkId, env: Env, mode: Fig['mode'] = 'gaa'): Fig => ({ env, mode, kind: 'folk', h: 240, draw: (g, l) => folk(g, id, l), tap: () => void say(`s.${id}` as Line) });
const D = (id: DyrId, env: Env, tap: () => void, mode: Fig['mode'] = 'gaa', h = 170): Fig => ({ env, mode, kind: 'dyr', h, draw: (g, l) => dyr(g, id, l), tap });
const S = (id: string) => () => void say(`s.${id}` as Line);

export const FIGS: Record<FigId, Fig> = {
  elin: { env: 'gaard', mode: 'gaa', kind: 'folk', h: 240, draw: drawElin, tap: () => sfx.giggle() },
  guli: D('guli', 'gaard', S('guli')), dryp: { env: 'is', mode: 'gaa', kind: 'folk', h: 220, draw: drawDryp, tap: () => void say(`dryp.${1 + Math.floor(Math.random() * 8)}` as Line) },
  pony: P('pony', 'gaard'), ko: D('ko', 'gaard', () => sfx.moo()), gris: D('gris', 'gaard', () => sfx.oink()), faar: D('faar', 'gaard', () => sfx.baa()), hane: D('hane', 'gaard', () => sfx.crow()),
  kanin: D('kanin', 'gaard', () => sfx.boing()), killing: D('killing', 'gaard', () => sfx.meow()), hund: D('hund', 'gaard', () => sfx.woof()),
  prinsesse: F('prinsesse', 'slot'), prins: F('prins', 'slot'), dronning: F('dronning', 'slot'), konge: F('konge', 'slot'), ridder: F('ridder', 'slot'),
  drage: D('drage', 'slot', S('drage'), 'flyv'), spoegelse: D('spoegelse', 'slot', S('spoegelse'), 'flyv'), svane: D('svane', 'slot', () => sfx.quack(), 'svoem'), festpony: P('festpony', 'slot'),
  rim: F('rim', 'is'), sol: F('sol', 'is'), pingvin: D('pingvin', 'is', () => sfx.quack(), 'svoem'), isbjoern: D('isbjoern', 'is', () => sfx.boing()), sael: D('sael', 'is', () => sfx.woof(), 'svoem'),
  rensdyr: D('rensdyr', 'is', () => sfx.clop()), sneugle: D('sneugle', 'is', () => sfx.hoot(), 'flyv'), ispony: P('ispony', 'is'),
  enhjoerning: P('enhjoerning', 'skov'), pegasus: P('pegasus', 'skov', 'flyv'), blomsterfe: F('blomsterfe', 'skov', 'flyv'), stjernefe: F('stjernefe', 'skov', 'flyv'),
  raev: D('raev', 'skov', () => sfx.woof()), pindsvin: D('pindsvin', 'skov', () => sfx.giggle(), 'gaa', 120), egern: D('egern', 'skov', () => sfx.giggle()), froe: D('froe', 'skov', () => sfx.gulp(), 'svoem'),
  superpige: F('superpige', 'by', 'flyv'), superdreng: F('superdreng', 'by', 'flyv'), superkat: D('superkat', 'by', () => sfx.meow(), 'flyv'), superkanin: D('superkanin', 'by', () => sfx.boing(), 'flyv'), superpony: P('superpony', 'by', 'flyv'),
  robot: D('robot', 'by', S('robot')), rumvaesen: D('rumvaesen', 'by', S('rumvaesen'), 'flyv'), superbamse: D('superbamse', 'by', S('superbamse'), 'flyv'),
};
export const FIG_IDS = Object.keys(FIGS) as FigId[];
export const START: FigId[] = ['elin', 'guli', 'dryp', 'pony'];
/** Figurer, der skal findes i Eventyrlandet. */
export const FINDS = FIG_IDS.filter((f) => !START.includes(f));
export const figName = (f: FigId) => `f.${f}` as Line;

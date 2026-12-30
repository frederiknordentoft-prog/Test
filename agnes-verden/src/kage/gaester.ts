/** Fødselsdagsbørn, gæster og kunder: figurer fra hele verdenen i samme størrelse og med egen stemme. */
import type { G } from '../engine/scene';
import { live } from '../art/kit';
import { monster, type Life } from '../art/critters';
import { dyr, type DyrId } from '../art/dyr';
import { folk, type FolkId } from '../art/folk';
import { PONIES, pony } from '../art/pony';

export type Gaest = 'killing' | 'pingvin' | 'raev' | 'drage' | 'robot' | 'prinsesse' | 'ridder' | 'enhjoerning' | 'monster' | 'froe' | 'isbjoern' | 'kanin' | 'pindsvin' | 'konge' | 'rumvaesen' | 'spoegelse' | 'gris' | 'hund';
/** s = skala, så alle er ca. 200 høje; m = mundens højde over fødderne ved skala 1. */
const MAAL: Record<Gaest, { s: number; m: number; slags: 'dyr' | 'folk' | 'monster' | 'pony'; som: string }> = {
  killing: { s: 1.12, m: 92, slags: 'dyr', som: 'mus' }, pingvin: { s: 1.05, m: 95, slags: 'dyr', som: 'nisse' }, raev: { s: 1.02, m: 90, slags: 'dyr', som: 'nisse' }, drage: { s: 1.05, m: 84, slags: 'dyr', som: 'drage' }, robot: { s: 1, m: 100, slags: 'dyr', som: 'robot' },
  prinsesse: { s: 0.84, m: 140, slags: 'folk', som: 'prinsesse' }, ridder: { s: 0.8, m: 140, slags: 'folk', som: 'pirat' }, konge: { s: 0.82, m: 140, slags: 'folk', som: 'trold' }, enhjoerning: { s: 0.92, m: 120, slags: 'pony', som: 'enhjoerning' }, monster: { s: 0.92, m: 74, slags: 'monster', som: 'monster' },
  froe: { s: 1.08, m: 98, slags: 'dyr', som: 'trold' }, isbjoern: { s: 1.1, m: 88, slags: 'dyr', som: 'drage' }, kanin: { s: 0.98, m: 88, slags: 'dyr', som: 'mus' }, pindsvin: { s: 1.28, m: 50, slags: 'dyr', som: 'mus' }, rumvaesen: { s: 1.02, m: 86, slags: 'dyr', som: 'robot' }, spoegelse: { s: 1.08, m: 104, slags: 'dyr', som: 'enhjoerning' }, gris: { s: 1.05, m: 96, slags: 'dyr', som: 'trold' }, hund: { s: 1.12, m: 92, slags: 'dyr', som: 'pirat' },
};
export const GAESTER = Object.keys(MAAL) as Gaest[];
export const stemme = (k: Gaest) => MAAL[k].som;
/** Mundens højde, som figuren tegnes. */
export const mundhoejde = (k: Gaest) => MAAL[k].m * MAAL[k].s;
/** Origo ved fødderne, ca. 200 høj. noegle skal være ens for den samme plads på skærmen. */
export function gaest(g: G, noegle: string, k: Gaest, l: Life, zoom = 1) {
  const q = MAAL[k]; g.save(); g.translate(0, -118);
  live(g, `${noegle}${k}`, 270, 300, (c) => {
    c.translate(0, 118); c.scale(q.s, q.s);
    if (q.slags === 'dyr') dyr(c, k as DyrId, l); else if (q.slags === 'folk') folk(c, k as FolkId, l);
    else if (q.slags === 'pony') { c.scale(-1, 1); pony(c, l, PONIES.enhjoerning); } else { c.translate(0, -98); monster(c, 'red', l); }
  }, zoom); g.restore();
}

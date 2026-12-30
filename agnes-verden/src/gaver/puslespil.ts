import type { Gave } from '../gaver';
import type { G } from '../engine/scene';
import { PAL, box, clay, sprite } from '../art/kit';
import { tegnStille } from '../puslespil/billede';
import { motiv } from '../puslespil/motiver';

/** En æske med et nyt puslespil. Motivet kommer med i bunken, når den er pakket ud. */
const aeske = (id: string, c: string) => (g: G, t: number) => { g.rotate(Math.sin(t * 1.6) * 0.04); sprite(g, 'puslespil-gave' + id, 200, 180, (q) => { clay(q, box(-84, -66, 168, 142, 14), c, -66, 76, 6); q.save(); q.clip(box(-74, -56, 148, 122, 8)); const s = 0.21; q.translate(-(720 * s) / 2, -(600 * s) / 2 + 4); q.scale(s, s); tegnStille(q, motiv(id)); q.restore(); }); };
export default [
  { id: 'puslespil.slik', sted: 'puslespil', tegn: aeske('slik', PAL.pink), line: 'puslespil.g.slik' },
  { id: 'puslespil.ballon', sted: 'puslespil', tegn: aeske('ballon', PAL.orange), line: 'puslespil.g.ballon' },
  { id: 'puslespil.svampe', sted: 'puslespil', tegn: aeske('svampe', PAL.green), line: 'puslespil.g.svampe' },
  { id: 'puslespil.hule', sted: 'puslespil', tegn: aeske('hule', PAL.purple), line: 'puslespil.g.hule' },
] satisfies Gave[];

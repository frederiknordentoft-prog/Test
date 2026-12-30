import type { Gave } from '../gaver';
import { sprite } from '../art/kit';
import { mimik } from '../koekken/ansigt';
import { portraet, type GaestId } from '../koekken/gaester';
import { del, tegnDel } from '../koekken/mad';
import { flaske } from '../koekken/redskaber';

/** Tre gæster, to slags mad og et drys. De kan bruges i køkkenet, så snart de er pakket ud. */
const gaest = (id: GaestId): Gave => ({ id: 'koekken.' + id, sted: 'koekken', line: `koekken.gave.${id}` as Gave['line'], tegn: (g) => { g.save(); g.scale(0.5, 0.5); g.translate(0, 0); sprite(g, 'koekgave' + id, 400, 420, (q) => { q.translate(0, 170); portraet(q, id, { m: mimik('griner'), armL: 1, armR: 1 }); }); g.restore(); } });
export default [
  gaest('drage'), gaest('robot'), gaest('pirat'),
  { id: 'koekken.regnbue', sted: 'koekken', line: 'koekken.gave.regnbue', tegn: (g) => { g.save(); g.scale(1.35, 1.35); tegnDel(g, del('regnbuegulerod')); g.restore(); } },
  { id: 'koekken.tyggegummi', sted: 'koekken', line: 'koekken.gave.tyggegummi', tegn: (g) => { g.save(); g.scale(1.35, 1.35); tegnDel(g, del('tyggegummi')); g.restore(); } },
  { id: 'koekken.stjernedrys', sted: 'koekken', line: 'koekken.gave.stjernedrys', tegn: (g) => { g.save(); g.scale(1.4, 1.4); flaske(g, 'stjernedrys'); g.restore(); } },
] satisfies Gave[];

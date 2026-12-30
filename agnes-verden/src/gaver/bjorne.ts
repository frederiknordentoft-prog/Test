import type { Gave } from '../gaver';
import { papegoejen, trommen } from '../bjorne/hytte';
import { bamse, tingen } from '../bjorne/bamser';
import { trampolin } from '../bjorne/historier';
import { PAL } from '../art/kit';

export default [
  // Bor i hytten og synger melodier, der kan huskes
  { id: 'bjorne.papegoeje', sted: 'bjorne', line: 'bjorne.gave.papegoeje', tegn: (g, t) => { g.save(); g.translate(0, 0); papegoejen(g, t, 0.5 + Math.sin(t * 3) * 0.5); g.restore(); } },
  // En ny afslutning på besøget
  { id: 'bjorne.trampolin', sted: 'bjorne', line: 'bjorne.gave.trampolin', tegn: (g, t) => { const u = Math.abs(Math.sin(t * 3)); g.save(); g.translate(0, 36); trampolin(g, 76, 1 - u); g.translate(0, -10 - u * 34); g.scale(0.34, 0.34); bamse(g, 'bitte', { t, happy: true, open: 0.6 }); g.restore(); } },
  // En ny ting at dele ud
  { id: 'bjorne.krone', sted: 'bjorne', line: 'bjorne.gave.krone', tegn: (g) => { for (const [x, y, s, c] of [[0, 34, 1.2, PAL.red], [-42, -28, 0.72, PAL.blue], [40, -34, 0.5, PAL.green]] as const) { g.save(); g.translate(x, y); g.scale(s, s); tingen(g, 'krone', { c }); g.restore(); } } },
  { id: 'bjorne.tromme', sted: 'bjorne', line: 'bjorne.gave.tromme', tegn: (g, t) => { g.save(); g.translate(0, 56); g.scale(1.25, 1.25 - Math.abs(Math.sin(t * 6)) * 0.05); trommen(g); g.restore(); } },
] satisfies Gave[];

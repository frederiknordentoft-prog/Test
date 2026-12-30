import type { Gave } from '../gaver';
import type { G } from '../engine/scene';
import { tegnToej } from '../toj/dukke';

/** Nyt tøj til klædeskabet. To eller tre stykker på en gang, så de kan bruges sammen til karneval. */
const toj = (...l: [string, number, number, number][]) => (g: G, t: number) => l.forEach(([id, x, y, s], i) => { g.save(); g.translate(x, y + Math.sin(t * 2 + i) * 3); g.scale(s, s); tegnToej(g, id, 1); g.restore(); });
export default [
  { id: 'toj.fe', sted: 'toj', tegn: toj(['fevinger', 0, -14, 1.05], ['tryllestav', 46, 34, 0.62], ['blomsterkrans', -30, 52, 0.6]), line: 'toj.g.fe' },
  { id: 'toj.dino', sted: 'toj', tegn: toj(['dinodragt', 26, 26, 0.8], ['dinohaette', -34, -26, 0.72]), line: 'toj.g.dino' },
  { id: 'toj.havfrue', sted: 'toj', tegn: toj(['havfruehale', 0, 22, 0.9], ['muslingetop', -4, -48, 0.55], ['perlekaede', 50, -44, 0.4]), line: 'toj.g.havfrue' },
  { id: 'toj.robot', sted: 'toj', tegn: toj(['robotdragt', 28, 26, 0.8], ['robothoved', -32, -24, 0.7]), line: 'toj.g.robot' },
  { id: 'toj.regnbue', sted: 'toj', tegn: toj(['regnbuetroeje', 0, 24, 0.85], ['propelhat', -30, -52, 0.6], ['regnbuestroemper', 48, -38, 0.5]), line: 'toj.g.regnbue' },
] satisfies Gave[];

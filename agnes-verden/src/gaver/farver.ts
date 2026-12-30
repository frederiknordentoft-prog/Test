import type { Gave } from '../gaver';
import { gaest } from '../kage/gaester';
import { kolbe } from '../farver/kunst';
import { billedet } from '../farver/maleri';
import { REGN, uroen } from '../farver/taarn';
import { drys } from '../games/farver';
import { PAL, line } from '../art/kit';

export default [
  // Drysses i gryden, så farven glimter, også på kunden
  { id: 'farver.glimmer', sted: 'farver', line: 'farver.gave.glimmer', tegn: (g) => { g.save(); g.scale(1.25, 1.25); drys(g); g.restore(); } },
  // En ny kunde
  { id: 'farver.enhjoerning', sted: 'farver', line: 'farver.gave.enhjoerning', tegn: (g, t) => { g.save(); g.translate(0, 70); g.scale(0.72, 0.72); gaest(g, 'farver-gave', 'enhjoerning', { t, happy: true }, 0.8); g.restore(); } },
  // En ny virkning
  { id: 'farver.regnbue', sted: 'farver', line: 'farver.gave.regnbue', tegn: (g, t) => { REGN.forEach((c, i) => line(g, c, 9, (q) => q.arc(0, 26, 82 - i * 9, Math.PI, 0))); g.save(); g.translate(0, 26); kolbe(g, REGN[Math.floor(t * 3) % 6], t, true); g.restore(); } },
  // Et nyt billede at male
  { id: 'farver.slot', sted: 'farver', line: 'farver.gave.slot', tegn: (g, t) => { g.save(); g.scale(0.36, 0.36); billedet(g, 'slot', [PAL.pink, '#ffe3a8', PAL.pink, PAL.purple, PAL.brown, PAL.red], t, 1); g.restore(); } },
  // Bor i værkstedet
  { id: 'farver.uro', sted: 'farver', line: 'farver.gave.uro', tegn: (g, t) => { g.save(); g.translate(0, -52); uroen(g, t, 0.5); g.restore(); } },
] satisfies Gave[];

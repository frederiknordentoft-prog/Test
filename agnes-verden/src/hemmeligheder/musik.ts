import type { Hem } from '../hemmeligheder';
import { PAL, box, circle, clay, fill, line, path } from '../art/kit';
import { dyr } from '../art/dyr';
import { fugl } from '../liv';
import { FARVER, nodetegn } from '../musik/instrumenter';

export default [
  /** Alle otte tangenter i rækkefølge, fx ét langt stryg fra venstre til højre i frit spil. */
  { id: 'musik.trappe', sted: 'musik', tegn: (g) => { FARVER.slice(0, 6).forEach((c, i) => clay(g, box(-62 + i * 21, 46 - (i + 1) * 16, 19, (i + 1) * 16, 4), c, 46 - (i + 1) * 16, 46, 2)); FARVER.slice(0, 6).forEach((c, i) => line(g, c, 5, (q) => q.arc(0, 0, 62 - i * 5, Math.PI * 1.02, Math.PI * 1.5))); nodetegn(g, 40, -48, PAL.purple); } },
  /** Hele bandet vågent på én gang. */
  { id: 'musik.orkester', sted: 'musik', tegn: (g, t) => { for (const [x, y, s, id] of [[-40, 34, 0.42, 'raev'], [40, 34, 0.42, 'gris'], [0, 58, 0.48, 'froe']] as const) { g.save(); g.translate(x, y); g.scale(s, s); dyr(g, id, { t, happy: true, open: 0.7, sit: true }); g.restore(); } nodetegn(g, -44, -56, PAL.pink); nodetegn(g, 4, -64, PAL.blue); nodetegn(g, 46, -54, PAL.orange); } },
  /** Fem hurtige tryk på den samme gæst i salen. */
  { id: 'musik.fan', sted: 'musik', tegn: (g, t) => { fill(g, path((p) => { p.moveTo(-14, -78); p.lineTo(14, -78); p.lineTo(62, 62); p.lineTo(-62, 62); p.closePath(); }), 'rgba(255,224,138,.55)'); clay(g, box(-66, 50, 132, 16, 7), '#c9743f', 50, 66, 3); g.save(); g.translate(0, 52); g.scale(0.62, 0.62); g.rotate(Math.sin(t * 6) * 0.1); dyr(g, 'kanin', { t, happy: true, open: 0.6, sit: true }); g.restore(); } },
  /** Fem hurtige ryk i tovet. */
  { id: 'musik.sandsaek', sted: 'musik', tegn: (g, t) => { g.rotate(Math.sin(t * 2) * 0.08); line(g, '#c98a55', 7, (q) => { q.moveTo(0, -84); q.lineTo(0, -10); }); clay(g, path((p) => { p.moveTo(-14, -14); p.bezierCurveTo(-60, 6, -56, 66, 0, 68); p.bezierCurveTo(56, 66, 60, 6, 14, -14); p.closePath(); }), '#d9b98a', -14, 68, 6); clay(g, box(-16, -20, 32, 12, 5), '#e0525f', -20, -8, 2); g.save(); g.translate(0, -12); g.scale(0.36, 0.36); dyr(g, 'pindsvin', { t, happy: true, sit: true }); g.restore(); } },
  /** Hun spiller selv begyndelsen af en rigtig sang i frit spil. Den svære. */
  { id: 'musik.nattergal', sted: 'musik', tegn: (g, t) => { clay(g, box(-70, 30, 140, 15, 7), '#a9714b', 30, 45, 3); g.save(); g.translate(-6, 8); g.scale(1.75, 1.75); fugl(g, t, '#c98a55', false); g.restore(); nodetegn(g, 48, -40, PAL.pink); nodetegn(g, 18, -58, PAL.yellow); fill(g, circle(-50, 44, 10), '#74c47e'); } },
] satisfies Hem[];

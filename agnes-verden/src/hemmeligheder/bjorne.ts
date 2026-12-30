import type { Hem } from '../hemmeligheder';
import { bi } from '../liv';
import { dyr, type DyrId } from '../art/dyr';
import { FAMILIE, STR, bamse } from '../bjorne/bamser';
import { box, clay, fill, line, oval, path } from '../art/kit';

export default [
  // Skub til honningkrukken fem gange
  { id: 'bjorne.honning', sted: 'bjorne', tegn: (g) => { clay(g, path((p) => { p.moveTo(-40, -8); p.lineTo(-12, -8); p.quadraticCurveTo(-8, 40, -14, 62); p.quadraticCurveTo(-26, 78, -38, 62); p.quadraticCurveTo(-46, 30, -40, -8); }), '#ffb52e', -8, 74, 4); g.save(); g.translate(12, -14); g.rotate(-1.35); clay(g, path((p) => { p.moveTo(-26, -30); p.bezierCurveTo(-52, -10, -38, 42, -22, 42); p.lineTo(22, 42); p.bezierCurveTo(38, 42, 52, -10, 26, -30); p.closePath(); }), '#c96a3a', -30, 42, 6); clay(g, box(-30, -44, 60, 16, 7), '#e08a50', -44, -28, 3); fill(g, oval(0, -42, 24, 5), '#ffb52e'); g.restore(); g.save(); g.translate(48, 46); bi(g, 1); g.restore(); } },
  // Luk lemmen i gulvet op fire gange: til sidst kommer hele orkestret
  { id: 'bjorne.lem', sted: 'bjorne', tegn: (g, t) => { fill(g, oval(0, 44, 74, 24), '#4a3040'); (['froe', 'pindsvin', 'kanin'] as DyrId[]).forEach((id, i) => { g.save(); g.translate((i - 1) * 44, 44); g.scale(0.4, 0.4); dyr(g, id, { t: t + i, happy: true, open: 0.6 }); g.restore(); }); clay(g, path((p) => { p.ellipse(0, 46, 78, 25, 0, 0, Math.PI); p.ellipse(0, 46, 66, 16, 0, Math.PI, 0, true); p.closePath(); }), '#c98a55', 46, 71, 3); } },
  // Den svære: tryk på bjørnene fra den mindste til den største
  { id: 'bjorne.trappe', sted: 'bjorne', tegn: (g) => { FAMILIE.forEach((k, i) => { const x = -56 + i * 28, h = 14 + i * 14; clay(g, box(x - 14, 66 - h, 28, h, 4), ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0'][i], 66 - h, 66, 2); g.save(); g.translate(x, 66 - h); g.scale(STR[k] * 0.3, STR[k] * 0.3); bamse(g, k, { t: 1, happy: true }); g.restore(); }); line(g, '#fffaf0', 3, (q) => { q.moveTo(-70, 68); q.lineTo(70, 68); }); } },
] satisfies Hem[];

import type { Hem } from '../hemmeligheder';
import { PAL, box, circle, clay, eyes, fill, line, mouth, oval, path } from '../art/kit';
import { loebesok, spejlfjaes } from '../toj/rum';
import { tegnToej } from '../toj/dukke';

export default [
  // Fang strømpen, der løber hen over gulvet, tre gange
  { id: 'toj.sok', sted: 'toj', tegn: (g, t) => { g.translate(0, 38); g.scale(1.5, 1.5); loebesok(g, t, 1, 1); } },
  // Tryk på spejlet på væggen fem gange i træk
  { id: 'toj.spejl', sted: 'toj', tegn: (g, t) => { g.scale(0.86, 0.86); g.rotate(Math.sin(t * 4) * 0.06); spejlfjaes(g, t, 1); } },
  // Tag både badering og ridderhjelm på til karneval
  { id: 'toj.skoert', sted: 'toj', tegn: (g, t) => { g.rotate(Math.sin(t * 3) * 0.06); g.save(); g.translate(0, -26); g.scale(0.66, 0.66); tegnToej(g, 'ridderhjelm', 1); g.restore(); g.save(); g.translate(0, 38); g.scale(0.8, 0.8); tegnToej(g, 'badering', 1); g.restore(); } },
  // Tryk tre gange på lampen: møllet kommer og danser om lyset
  { id: 'toj.moel', sted: 'toj', tegn: (g, t) => { fill(g, circle(0, -8, 58), 'rgba(255,224,130,.5)'); line(g, '#8a6fae', 4, (q) => { q.moveTo(0, -72); q.lineTo(0, -40); }); clay(g, path((p) => { p.moveTo(-18, -42); p.lineTo(18, -42); p.lineTo(36, -8); p.lineTo(-36, -8); p.closePath(); }), PAL.pink, -42, -8, 4); clay(g, circle(0, -4, 10), '#fff3a0', -14, 6, 2); g.translate(Math.cos(t * 4) * 34, 30 + Math.sin(t * 4) * 10); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(Math.sin(t * 16) * 0.4 - 0.2); clay(g, oval(20, -10, 19, 13, -0.4), '#d9cbe8', -26, 6, 3); g.restore(); } clay(g, oval(0, 0, 7, 15), '#a98fc8', -15, 15, 2); eyes(g, 0, -8, 9, 3, { happy: true }, true); } },
  // Åbn den samme skuffe fem gange i træk
  { id: 'toj.skuffe', sted: 'toj', tegn: (g, t) => { const v = 6 + Math.sin(t * 3) * 8; clay(g, box(-62, 8, 124, 54, 9), '#c98a55', 8, 62, 5); clay(g, oval(0, -6 - v, 34, 34), PAL.green, -44, 30, 5); for (const s of [-1, 1]) clay(g, circle(s * 18, -36 - v, 12), PAL.green, -50, -20, 3); eyes(g, 0, -36 - v, 36, 6, {}, true); mouth(g, 0, -10 - v, 28, 0.6); clay(g, box(-66, 14, 132, 50, 9), '#e8b27c', 14, 64, 6); clay(g, box(-20, 32, 40, 14, 7), '#ffcb3a', 32, 46, 2); } },
] satisfies Hem[];

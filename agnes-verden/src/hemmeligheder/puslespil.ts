import type { Hem } from '../hemmeligheder';
import { PAL, box, circle, clay, eyes, fill, line, mouth, oval, poly } from '../art/kit';
import { jig } from '../art/places';
import { brikven, sovekat } from '../puslespil/rum';

export default [
  // Tryk tre gange på det lille væsen, der titter op bag rammen
  { id: 'puslespil.brik', sted: 'puslespil', tegn: (g, t) => { g.translate(0, 12); g.scale(1.35, 1.35); brikven(g, t, PAL.green, 0.5 + Math.sin(t * 3) * 0.5); } },
  // Vælt den første dominobrik: kuglen triller, og katten vågner
  { id: 'puslespil.domino', sted: 'puslespil', tegn: (g, t) => { for (let i = 0; i < 3; i++) { g.save(); g.translate(-58 + i * 20, 40); g.rotate(0.25 + i * 0.22); clay(g, box(-7, -44, 14, 44, 4), [PAL.red, PAL.yellow, PAL.blue][i], -44, 0, 3); g.restore(); } g.translate(32, 42); g.scale(0.72, 0.72); sovekat(g, t, 1, 0.6); } },
  // Spil de fem flag fra venstre mod højre
  { id: 'puslespil.flag', sted: 'puslespil', tegn: (g, t) => { line(g, '#c98a55', 4, (q) => { q.moveTo(-70, -34); q.quadraticCurveTo(0, -10, 70, -34); }); [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue].forEach((c, i) => { g.save(); g.translate(-52 + i * 26, -26 + (i % 4 ? 4 : 0) + (i === 2 ? 3 : 0)); g.rotate(Math.sin(t * 4 + i) * 0.12); clay(g, poly(-13, 0, 13, 0, 0, 34), c, 0, 34, 3); g.restore(); }); for (const [x, y, c] of [[-24, 40, PAL.purple], [26, 34, PAL.pink]] as const) { fill(g, oval(x, y, 11, 8, -0.4), c); fill(g, box(x + 7, y - 36, 4, 36, 2), c); } } },
  // Læg en puslespilsbrik på Agneses hoved
  { id: 'puslespil.hat', sted: 'puslespil', tegn: (g, t) => { clay(g, circle(0, 26, 38), '#ffd9bd', -12, 64, 5); eyes(g, 0, 22, 32, 6.5, { happy: true }); mouth(g, 0, 36, 20, 0.6); g.save(); g.translate(0, -26); g.rotate(Math.sin(t * 5) * 0.14); clay(g, jig(58, 46, 1, 1, 0, -1, 10), PAL.yellow, -32, 23, 5); g.restore(); } },
  // Sluk lampen, og tryk på edderkoppen, der lyser i mørket
  { id: 'puslespil.nat', sted: 'puslespil', tegn: (g, t) => { fill(g, circle(0, 0, 72), '#2f2a63'); for (const [x, y] of [[-40, -30], [38, -38], [46, 22], [-34, 40]]) fill(g, circle(x, y, 2.6), '#fff3c4'); line(g, 'rgba(255,255,255,.7)', 2.5, (q) => { q.moveTo(0, -70); q.lineTo(0, -10); }); g.save(); g.globalAlpha = 0.35 + Math.sin(t * 4) * 0.1; fill(g, circle(0, 8, 42), '#b8f06a'); g.restore(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(g, '#8fc84a', 5, (q) => { q.moveTo(s * 12, 8); q.quadraticCurveTo(s * 32, -10 + i * 12, s * 38, 10 + i * 10); }); clay(g, circle(0, 8, 24), '#b8f06a', -16, 32, 4); eyes(g, 0, 4, 18, 6, { happy: true }, true); mouth(g, 0, 16, 12, 0.5); } },
] satisfies Hem[];

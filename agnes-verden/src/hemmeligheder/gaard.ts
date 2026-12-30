import type { Hem } from '../hemmeligheder';
import { TAU } from '../engine/util';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path } from '../art/kit';
import { gdyr } from '../gaard/dyr';
import { moellekrop, moellevinger } from '../gaard/landskab';

export default [
  // Hønsehuset fem gange: så kommer der et æg af guld
  { id: 'gaard.guldaeg', sted: 'gaard', tegn: (g, t) => { g.save(); g.rotate(t * 0.4); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); fill(g, path((p) => { p.moveTo(0, -40); p.lineTo(-8, -74); p.lineTo(8, -74); p.closePath(); }), 'rgba(255,214,80,.45)'); } g.restore(); g.rotate(Math.sin(t * 3) * 0.08); clay(g, path((p) => { p.moveTo(0, -54); p.bezierCurveTo(32, -54, 46, 46, 0, 48); p.bezierCurveTo(-46, 46, -32, -54, 0, -54); }), '#ffcb3a', -54, 48, 7); gloss(g, -14, -20, 7, 14, 0.3, 0.8); eyes(g, 0, 6, 28, 6.5); mouth(g, 0, 20, 16, 0.4); } },
  // Skub til møllen, til den letter
  { id: 'gaard.moelle', sted: 'gaard', tegn: (g, t) => { for (const x of [-44, 0, 44]) clay(g, circle(x, 54, x ? 15 : 21), '#ffffff', 34, 74, 3); g.translate(0, 44 + Math.sin(t * 2) * 6); g.rotate(Math.sin(t * 1.4) * 0.08); g.scale(0.92, 0.92); moellekrop(g); g.translate(0, -88); g.rotate(t * 5); g.scale(0.86, 0.86); moellevinger(g); } },
  // Ladeporten fem gange: koen holder fest
  { id: 'gaard.kodisko', sted: 'gaard', tegn: (g, t) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(Math.sin(t * 1.5 + i) * 0.4 - 0.6 + i * 0.4); fill(g, path((p) => { p.moveTo(0, -74); p.lineTo(-20, 74); p.lineTo(20, 74); p.closePath(); }), ['rgba(255,120,160,.4)', 'rgba(120,190,255,.4)', 'rgba(255,225,110,.4)', 'rgba(150,235,160,.4)'][i]); g.restore(); } g.translate(Math.sin(t * 6) * 5, 66 - Math.abs(Math.sin(t * 6)) * 8); g.scale(0.68, 0.68); gdyr(g, 'ko', { t, happy: true, sit: true }); for (const d of [-1, 1]) clay(g, box(d * 19 - 17, -132, 34, 22, 8), '#3b2f4a', -132, -110, 3); line(g, '#3b2f4a', 5, (q) => { q.moveTo(-6, -124); q.lineTo(6, -124); }); } },
  // Noget glimter i høet en gang imellem. Vær hurtig
  { id: 'gaard.naal', sted: 'gaard', tegn: (g, t) => { for (let i = 0; i < 16; i++) line(g, i % 2 ? '#ffe28a' : '#e0ab3f', 7, (q) => { const a = i * 1.9; q.moveTo(Math.cos(a) * 58, 34 + Math.sin(a) * 26); q.lineTo(Math.cos(a + 2.4) * 40, 34 + Math.sin(a + 2.4) * 22); }); g.rotate(0.5); line(g, '#aeb7d2', 9, (q) => { q.moveTo(0, -56); q.lineTo(0, 48); }); line(g, '#ffffff', 3, (q) => { q.moveTo(-1.5, -46); q.lineTo(-1.5, 40); }); g.lineWidth = 5; g.strokeStyle = '#aeb7d2'; g.stroke(oval(0, -58, 6, 11)); line(g, PAL.red, 4.5, (q) => { q.moveTo(0, -60); q.bezierCurveTo(44, -80, 20, -10, 62, -34 + Math.sin(t * 3) * 6); }); } },
  // Otte forskellige dyr på tyve sekunder: så bliver det til et orkester
  { id: 'gaard.orkester', sted: 'gaard', tegn: (g, t) => { for (const [k, x, y] of [['ko', -36, 26], ['aesel', 36, 26], ['faar', -40, 70], ['hane', 40, 70], ['froe', 0, 76]] as const) { g.save(); g.translate(x, y); g.scale(0.38, 0.38); gdyr(g, k, { t, open: 0.3 + Math.abs(Math.sin(t * 6 + x)) * 0.6, sit: true }); g.restore(); } for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.globalAlpha = 1 - u; clay(g, oval(-40 + i * 40, -36 - u * 34, 8, 6, -0.4), PAL.purple, -44 - u * 34, -28 - u * 34, 2); line(g, PAL.purple, 3.5, (q) => { q.moveTo(-33 + i * 40, -38 - u * 34); q.lineTo(-33 + i * 40, -62 - u * 34); }); } } },
] satisfies Hem[];

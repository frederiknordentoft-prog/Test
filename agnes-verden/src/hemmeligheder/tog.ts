import type { Hem } from '../hemmeligheder';
import { PAL, box, circle, clay, fill, line, oval, path } from '../art/kit';
import { dyr } from '../art/dyr';
import { dyret } from '../liv';
import { giraf } from '../tog/ting';

export default [
  // Bliv ved med at trykke på den store kuffert på perronen
  { id: 'tog.giraf', sted: 'tog', tegn: (g, t) => { g.translate(0, 70); g.scale(0.42, 0.42); giraf(g, t); } },
  // Tryk på koen ved banen, til den ikke kan holde sig på jorden
  { id: 'tog.flyveko', sted: 'tog', tegn: (g, t) => { g.translate(0, 58 + Math.sin(t * 3) * 6); for (const d of [-1, 1]) { g.save(); g.translate(d * 38, -52); g.rotate(d * (0.2 + Math.sin(t * 9) * 0.35)); clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(d * 14, -46, d * 62, -42, d * 52, -14); p.bezierCurveTo(d * 56, 4, d * 26, 14, 0, 0); p.closePath(); }), '#ffffff', -42, 12, 4); g.restore(); } g.scale(0.64, 0.64); dyr(g, 'ko', { t, happy: true, open: 0.4 }); } },
  // Fem fugle på ledningen, fra venstre mod højre
  { id: 'tog.fuglekor', sted: 'tog', tegn: (g, t) => { line(g, '#5a4a63', 4, (q) => { q.moveTo(-72, 18); q.quadraticCurveTo(0, 34, 72, 18); }); [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue].forEach((c, i) => { const x = -56 + i * 28, y = 14 - Math.abs(Math.sin(t * 3 + i)) * 12 + (1 - (x / 72) ** 2) * 9; clay(g, oval(x, y, 13, 15), c, y - 15, y + 15, 3); fill(g, circle(x - 4, y - 5, 2.3), '#3b2f4a'); fill(g, circle(x + 4, y - 5, 2.3), '#3b2f4a'); fill(g, path((p) => { p.moveTo(x - 4, y); p.lineTo(x + 4, y); p.lineTo(x, y + 6); }), '#ff9a3c'); }); for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1, x = -40 + i * 40, y = -20 - u * 34; g.globalAlpha = 1 - u; fill(g, oval(x, y, 7, 5.5), '#6b5a8a'); line(g, '#6b5a8a', 3, (q) => { q.moveTo(x + 6, y); q.lineTo(x + 6, y - 19); }); } } },
  // Fløjt tre gange inde i tunnelens mørke
  { id: 'tog.rum', sted: 'tog', tegn: (g, t) => { fill(g, circle(0, 0, 70), '#3a2f6b'); for (let i = 0; i < 9; i++) { const a = i * 2.4; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i); fill(g, circle(Math.cos(a) * (22 + i * 4.6), Math.sin(a) * (22 + i * 4.6), 2.4), '#fff6d8'); } g.globalAlpha = 1; clay(g, circle(6, 10, 26), PAL.orange, -16, 36, 5); g.save(); g.translate(6, 10); g.rotate(-0.35); g.strokeStyle = '#ffe0a8'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 45, 12, 0, -0.35, Math.PI + 0.35); g.stroke(); const a = t % (Math.PI * 2); g.translate(Math.cos(a) * 45, Math.sin(a) * 12 - 7); clay(g, box(-11, -8, 22, 14, 4), PAL.red, -8, 6, 2); fill(g, box(3, -15, 5, 8, 1), '#5a4a63'); g.restore(); } },
  // Find alle øjnene i samme tunnel
  { id: 'tog.spoegelse', sted: 'tog', tegn: (g, t) => { g.globalAlpha = 0.85; g.translate(0, 50 + Math.sin(t * 2) * 6); g.scale(0.56, 0.56); dyret(g, 'hem.sp', 'spoegelse', { t, happy: true, open: 0.6 }, 0.6); clay(g, box(-86, -44, 172, 52, 18), '#c3b6ff', -44, 8, 6); for (const d of [-46, 46]) { clay(g, circle(d, 12, 20), '#a392ec', -8, 32, 4); fill(g, circle(d, 12, 7), '#efe9ff'); } } },
] satisfies Hem[];

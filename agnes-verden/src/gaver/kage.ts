import type { Gave } from '../gaver';
import { kage, pynt } from '../kage/kunst';
import { PAL, box, clay, fill, line, oval, path, poly } from '../art/kit';
import { dyr } from '../art/dyr';
import { starPath } from '../engine/particles';

const REGN = ['#9b6bdf', '#3f9cf0', '#4fbf63', '#ffcb3a', '#ff9a3d', '#ff6258'];
export default [
  { id: 'kage.stjerne', sted: 'kage', line: 'kage.gave.stjerne', tegn: (g) => { const s = (r: number) => path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.56 : r; p.lineTo(Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); }); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#a9b8cf'; g.stroke(s(70)); clay(g, s(70), '#d3deee', -70, 60, 7); fill(g, s(52), '#8c9cba'); g.save(); g.translate(-22, -22); g.rotate(-0.3); starPath(g, 10); g.fillStyle = '#ffffff'; g.fill(); g.restore(); } },
  { id: 'kage.regnbue', sted: 'kage', line: 'kage.gave.regnbue', tegn: (g) => { g.save(); g.translate(0, 52); g.scale(0.4, 0.4); kage(g, { form: 'rund', lag: REGN, creme: '#fffaf0', glasur: '#fff0f6', moenster: 'prikker', pynt: PAL.pink, bar: true }, 7, 2); g.restore(); } },
  { id: 'kage.vingummi', sted: 'kage', line: 'kage.gave.vingummi', tegn: (g) => { for (const [x, y, s, r] of [[-38, 40, 1.5, -0.2], [38, 40, 1.5, 0.2], [0, 62, 2, 0]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); pynt(g, 'vingummi'); g.restore(); } } },
  { id: 'kage.stjernekaster', sted: 'kage', line: 'kage.gave.stjernekaster', tegn: (g, t) => { for (const [x, r] of [[-26, -0.3], [26, 0.3]]) { g.save(); g.translate(x * 0.6, 70); g.rotate(r); line(g, '#a9a3b8', 6, (q) => { q.moveTo(0, 0); q.lineTo(0, -92); }); g.translate(0, -100); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28 + t * 2, d = 22 + ((i * 7 + Math.floor(t * 12)) % 5) * 7; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); starPath(g, 7); g.fillStyle = i % 2 ? '#ffe27a' : '#ffffff'; g.fill(); g.restore(); } fill(g, oval(0, 0, 11, 11), '#fff6d0'); g.restore(); } } },
  { id: 'kage.rumvaesen', sted: 'kage', line: 'kage.gave.rumvaesen', tegn: (g, t) => { clay(g, box(-74, -18, 148, 92, 12), '#fffaf0', -18, 74, 6); fill(g, poly(-74, -10, 0, 40, 74, -10, 74, -16, -74, -16), '#ffd0df'); g.save(); g.translate(0, 26); g.scale(0.62, 0.62); dyr(g, 'rumvaesen', { t, happy: true, open: 0.5 }); g.restore(); clay(g, path((p) => { p.moveTo(-74, 0); p.lineTo(0, 46); p.lineTo(74, 0); p.lineTo(74, 62); p.quadraticCurveTo(74, 74, 62, 74); p.lineTo(-62, 74); p.quadraticCurveTo(-74, 74, -74, 62); p.closePath(); }), '#ffb3cc', 0, 74, 5); } },
] satisfies Gave[];

import type { Gave } from '../gaver';
import { starPath } from '../engine/particles';
import { PAL, circle, clay, fill, gloss, line, poly } from '../art/kit';
import { TAU } from '../engine/util';
import { dyr } from '../art/dyr';
import { ikon } from '../musik/instrumenter';

const stort = (k: 'harpe' | 'robot'): Gave['tegn'] => (g) => { g.save(); g.scale(1.2, 1.2); ikon(g, k); g.restore(); };
export default [
  { id: 'musik.harpe', sted: 'musik', tegn: stort('harpe'), line: 'musik.gave.harpe' },
  { id: 'musik.robot', sted: 'musik', tegn: stort('robot'), line: 'musik.gave.robot' },
  { id: 'musik.disko', sted: 'musik', tegn: (g, t) => { line(g, '#cfd6f2', 5, (q) => { q.moveTo(0, -84); q.lineTo(0, -56); }); clay(g, circle(0, 0, 58), '#cfd6f2', -58, 58, 7); g.save(); g.clip(circle(0, 0, 58)); for (let r = -3; r <= 3; r++) for (let i = -4; i < 5; i++) { const a = (i / 9) * Math.PI + (((t * 0.6) % 1) * Math.PI) / 9, y = r * 17, b = Math.sqrt(Math.max(0, 3364 - y * y)), x = Math.sin(a) * b; g.fillStyle = `hsla(${(i * 53 + r * 71 + 720 + t * 40) % 360},85%,${74 + ((i * i + r) % 3) * 8}%,.75)`; g.fillRect(x - Math.cos(a) * 8, y - 7, Math.cos(a) * 16, 14); } g.restore(); gloss(g, -20, -24, 13, 8, -0.6, 0.8); for (const [x, y, a] of [[-70, -40, 0], [72, -30, 1], [58, 58, 2]]) { const k = Math.abs(Math.sin(t * 3 + a)); g.save(); g.translate(x, y); g.scale(k, k); starPath(g, 13, 0.3, 4); g.fillStyle = '#ffe08a'; g.fill(); g.restore(); } }, line: 'musik.gave.disko' },
  { id: 'musik.svaev', sted: 'musik', tegn: (g, t) => { g.save(); g.translate(0, 74); g.scale(0.78, 0.78); dyr(g, 'rumvaesen', { t, happy: true, open: 0.5, sit: true }); g.restore(); line(g, '#a8f0a0', 6, (q) => { for (let i = 0; i <= 10; i++) q.lineTo(-76 + i * 3, -30 + i * 6 + Math.sin(i - t * 12) * 7); }); }, line: 'musik.gave.svaev' },
  { id: 'musik.hatte', sted: 'musik', tegn: (g) => { for (const [x, y, r, s, c] of [[-40, 22, -0.3, 1, PAL.pink], [42, 24, 0.3, 1, PAL.blue], [0, 6, 0, 1.25, PAL.yellow]] as const) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); clay(g, poly(-32, 38, 0, -44, 32, 38), c, -44, 38, 5); for (const [a, b] of [[-10, 22], [10, 10], [-2, -8]]) fill(g, circle(a, b, 5.5), '#fffaf0'); g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.lineTo(Math.cos(a) * (i % 2 ? 8 : 15), -46 + Math.sin(a) * (i % 2 ? 8 : 15)); } g.closePath(); g.fillStyle = '#ff6258'; g.fill(); g.restore(); } }, line: 'musik.gave.hatte' },
] satisfies Gave[];

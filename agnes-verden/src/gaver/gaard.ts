import type { Gave } from '../gaver';
import type { G } from '../engine/scene';
import { TAU } from '../engine/util';
import { PAL, clay, fill, line, oval, path } from '../art/kit';
import { gdyr, type GK } from '../gaard/dyr';
import { HJUL, traktor, traktorhjul } from '../gaard/landskab';

const dyr = (g: G, k: GK, t: number, m: number) => { g.translate(0, 68); g.scale(m, m); gdyr(g, k, { t, happy: Math.sin(t * 1.5) > 0.3, open: 0, sit: true }); };
export default [
  { id: 'gaard.alpaka', sted: 'gaard', line: 'gaard.gave.alpaka', tegn: (g, t) => dyr(g, 'alpaka', t, 0.68) },
  { id: 'gaard.paafugl', sted: 'gaard', line: 'gaard.gave.paafugl', tegn: (g, t) => dyr(g, 'paafugl', t, 0.64) },
  { id: 'gaard.trampolin', sted: 'gaard', line: 'gaard.gave.trampolin', tegn: (g, t) => { const h = Math.abs(Math.sin(t * 3)), ned = Math.max(0, 1 - h * 5); g.save(); g.translate(0, 26 - h * 46 + ned * 6); g.scale(0.42, 0.42); gdyr(g, 'gris', { t, happy: h > 0.4, sit: true }); g.restore(); for (const x of [-50, -17, 17, 50]) line(g, '#8d86a8', 6, (q) => { q.moveTo(x, 40); q.lineTo(x * 1.1, 68); }); g.translate(0, 38); clay(g, path((p) => { p.ellipse(0, 0, 70, 17, 0, 0, TAU); p.ellipse(0, 0, 54, 10, 0, 0, TAU, true); }), PAL.pink, -17, 17, 4); if (ned > 0) fill(g, oval(0, ned * 6, 36, 6), 'rgba(80,60,110,.35)'); } },
  { id: 'gaard.mudderbad', sted: 'gaard', line: 'gaard.gave.mudderbad', tegn: (g, t) => { g.save(); g.beginPath(); g.rect(-90, -90, 180, 128); g.clip(); g.translate(0, 72 + Math.sin(t * 2) * 5); g.scale(0.66, 0.66); gdyr(g, 'gris', { t, happy: true, sit: true }); g.restore(); g.translate(0, 44); clay(g, oval(0, 4, 74, 22), '#8a5a3b', -18, 26, 4); fill(g, oval(-20, -1, 28, 6), 'rgba(255,230,190,.3)'); for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; g.globalAlpha = 1 - u; fill(g, oval(-44 + i * 44, 2 - u * 10, 4 + u * 5, 4 + u * 5), '#a9754e'); } } },
  { id: 'gaard.regnbuetraktor', sted: 'gaard', line: 'gaard.gave.regnbuetraktor', tegn: (g, t) => { g.translate(-4, 58); g.scale(0.64, 0.64); traktor(g, ['#ff6f7d', '#ffb04d', '#ffd84d', '#6fd08c', '#5bb8f0', '#b18cf0'][Math.floor(t * 1.5) % 6], false); for (const [x, r] of HJUL) traktorhjul(g, x, r, t * 2); } },
] satisfies Gave[];

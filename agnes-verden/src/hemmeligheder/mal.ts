import type { Hem } from '../hemmeligheder';
import { PAL, box, circle, clay, fill, line, oval } from '../art/kit';
import { dyr } from '../art/dyr';
import { REGNBUE, fodspor } from '../mal/pensler';
import { klatten, sneglen } from '../mal/hylde';

export default [
  /** Fem hurtige tryk på killingen på hylden. */
  { id: 'mal.kat', sted: 'mal', tegn: (g, t) => { REGNBUE.slice(0, 6).forEach((c, i) => { g.save(); g.translate(-62 + i * 25, 52 + (i % 2) * 12); g.rotate(1.2); g.scale(0.55, 0.55); fodspor(g, 'kat', i % 2 ? 1 : -1, c); g.restore(); }); g.save(); g.translate(0, 40); g.scale(0.58, 0.58); dyr(g, 'killing', { t, happy: true, open: 0.5, sit: true }); g.restore(); } },
  /** Fem hurtige tryk på sneglen. */
  { id: 'mal.snegl', sted: 'mal', tegn: (g, t) => { g.save(); g.translate(0, 40); g.scale(1.7, 1.7); sneglen(g, t, 1, 0); g.restore(); } },
  /** Fem hurtige tryk på farveklatten: den bliver til en hel familie. */
  { id: 'mal.klat', sted: 'mal', tegn: (g, t) => { for (const [x, y, s, c] of [[-46, 44, 0.75, PAL.pink], [46, 46, 0.7, PAL.yellow], [0, 56, 0.6, PAL.green], [0, 14, 1.25, PAL.blue]] as const) { g.save(); g.translate(x, y); g.scale(s, s); klatten(g, t + x, c, 1); g.restore(); } } },
  /** Otte forskellige farver på det samme stykke papir. */
  { id: 'mal.regnbue', sted: 'mal', tegn: (g) => { clay(g, box(-64, -4, 128, 72, 8), '#fffdf8', -4, 68, 4); REGNBUE.forEach((c, i) => line(g, c, 8, (q) => q.arc(0, 28, 74 - i * 8, Math.PI, Math.PI * 2))); REGNBUE.forEach((c, i) => fill(g, circle(-45 + i * 15, 50, 6.5), c)); } },
  /** En levende tegning kastes så højt op, at den kommer ned i faldskærm. */
  { id: 'mal.skaerm', sted: 'mal', tegn: (g, t) => { g.rotate(Math.sin(t * 1.7) * 0.12); for (const x of [-52, 52]) line(g, '#cbbfe0', 3, (q) => { q.moveTo(x, -16); q.lineTo(x * 0.25, 34); }); REGNBUE.slice(0, 5).forEach((c, i) => { const a = -60 + i * 24; g.beginPath(); g.moveTo(0, -76); g.quadraticCurveTo(a * 1.05, -66, a, -14); g.quadraticCurveTo(a + 12, -24, a + 24, -14); g.quadraticCurveTo((a + 24) * 1.05, -66, 0, -76); g.fillStyle = c; g.fill(); }); fill(g, oval(0, 48, 27, 25), '#fffdf8'); clay(g, oval(0, 48, 22, 20), PAL.orange, 28, 68, 3); for (const s of [-1, 1]) { fill(g, circle(s * 8, 44, 6.5), '#fff'); fill(g, circle(s * 8 + 1, 45, 3.4), '#3b2f4a'); } } },
] satisfies Hem[];

import type { Hem } from '../hemmeligheder';
import { dyret } from '../liv';
import { clay, fill, line, poly } from '../art/kit';
import { flaske, slurp } from '../farver/kunst';
import { REGN } from '../farver/taarn';
import { mudder } from '../games/farver';

export default [
  // Drej prismet i loftet fire gange i træk
  { id: 'farver.prisme', sted: 'farver', tegn: (g) => { line(g, '#ffffff', 7, (q) => { q.moveTo(-72, -8); q.lineTo(-20, 4); }); REGN.forEach((c, i) => fill(g, poly(10, 4, 74, -34 + i * 15, 74, -19 + i * 15), c)); clay(g, poly(-6, -46, 42, 44, -52, 44), '#d4ecff', -46, 44, 6); fill(g, poly(-6, -30, 14, 34, -16, 34), 'rgba(255,255,255,.7)'); } },
  // Lad Slurp drikke tre forskellige farver
  { id: 'farver.slurp', sted: 'farver', tegn: (g, t) => { REGN.forEach((c, i) => line(g, c, 7, (q) => q.arc(26, 40, 74 - i * 7, Math.PI * 1.05, Math.PI * 1.75))); g.save(); g.translate(-12, 66); g.scale(0.72, 0.72); slurp(g, { t, suger: 0, til: [0, 0], mave: ['#f0423a', '#ffd22e', '#2c7ce8'], glad: 1 }); g.restore(); } },
  // Hæld alle fem farver i gryden
  { id: 'farver.mudder', sted: 'farver', tegn: (g, t) => { g.save(); g.translate(0, 58); g.scale(0.86, 0.86); mudder(g, t); g.restore(); } },
  // Den svære: fem gange hvid og ikke andet
  { id: 'farver.spoegelse', sted: 'farver', tegn: (g, t) => { g.save(); g.translate(16, 62); g.scale(0.62, 0.62); dyret(g, 'farver-hemspoeg', 'spoegelse', { t, happy: true }, 0.6); g.restore(); g.save(); g.translate(-46, 34); g.scale(0.5, 0.5); flaske(g, 'w'); g.restore(); } },
] satisfies Hem[];

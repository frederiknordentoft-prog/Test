import type { Hem } from '../hemmeligheder';
import { PAL, box, clay, line, oval } from '../art/kit';
import { mariehoene } from '../liv';
import { katmus, pinataBillede } from '../kage/stue';

export default [
  // Tryk på piñataen fem gange
  { id: 'kage.pinata', sted: 'kage', tegn: (g) => { g.save(); g.scale(0.86, 0.86); pinataBillede(g); g.restore(); } },
  // Pak gaverne ud til den mindste
  { id: 'kage.gaver', sted: 'kage', tegn: (g) => { [[0, 58, 100, 50, PAL.purple], [-6, 10, 76, 46, PAL.blue], [6, -32, 52, 40, PAL.green]].forEach(([x, y, w, h, c]) => { const [X, Y, W, H] = [x, y, w, h] as number[]; clay(g, box(X - W / 2, Y - H, W, H, 8), c as string, Y - H, Y, 4); clay(g, box(X - 6, Y - H, 12, H, 0), PAL.yellow, Y - H, Y, 1); }); g.save(); g.translate(4, -84); g.scale(1.1, 1.1); mariehoene(g); g.restore(); } },
  // Væk katten, mens musen er ude (eller lok musen ud, mens katten er vågen)
  { id: 'kage.kat', sted: 'kage', tegn: katmus },
  // Den svære: tryk på vimplerne i regnbuens rækkefølge
  { id: 'kage.regnbue', sted: 'kage', tegn: (g) => { [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple].forEach((c, i) => line(g, c, 12, (q) => q.arc(0, 38, 78 - i * 11, Math.PI, 0))); for (const s of [-1, 1]) for (const [x, y, r] of [[50, 40, 17], [68, 44, 14], [36, 46, 12]]) clay(g, oval(s * x, y, r, r), '#ffffff', y - r, y + r, 2); } },
] satisfies Hem[];

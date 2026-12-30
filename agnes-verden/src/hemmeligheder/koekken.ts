import type { Hem } from '../hemmeligheder';
import type { G } from '../engine/scene';
import { PAL, box, circle, clay, fill, line, oval, path, shadow, sprite } from '../art/kit';
import { heartPath, starPath } from '../engine/particles';
import { dyret } from '../liv';
import { del, tegnDel, tegnRet } from '../koekken/mad';
import { blender } from '../koekken/redskaber';

const s = (g: G, x: number, y: number, k: number, f: () => void) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
/**
 * loft: kast maden på panden fem gange i træk · blender: tryk fem gange hurtigt på blenderen · pingvin: fem tryk på køleskabet
 * regnbuesuppe: fire farver i gryden · taarn: stabl syv ting på tallerkenen · kor: gør alle tre gæster helt salige på én gang
 */
export default [
  { id: 'koekken.loft', sted: 'koekken', tegn: (g, t) => { clay(g, box(-70, -72, 140, 26, 8), '#fff1dc', -72, -46, 3); s(g, 0, -24, 0.78, () => { g.rotate(3.14); tegnDel(g, del('aeg', { steg: 0.7 })); }); fill(g, oval(-20, 6 + ((t * 40) % 46), 6, 9), '#ffb52e'); clay(g, oval(0, 60, 46, 15), '#474e6e', 45, 75, 3); } },
  { id: 'koekken.blender', sted: 'koekken', tegn: (g, t) => { s(g, 0, 54, 0.72, () => blender(g, { on: 0, fyld: 0.7, c: '#ff8fba', t, laag: 0.32 + Math.sin(t * 4) * 0.04, dele: [] })); for (const [x, y, r, c] of [[-46, -44, 11, PAL.pink], [44, -52, 13, PAL.pink], [-58, -4, 8, '#ffb3d0'], [58, 2, 8, '#ffb3d0'], [20, -66, 7, PAL.yellow]] as const) clay(g, circle(x, y, r), c, y - r, y + r, 2); } },
  { id: 'koekken.pingvin', sted: 'koekken', tegn: (g, t) => { clay(g, box(-66, 40, 132, 24, 11), '#5e6a86', 40, 64, 3); s(g, 0, 46, 0.62, () => { g.rotate(Math.sin(t * 6) * 0.08); dyret(g, 'koekhempingvin', 'pingvin', { t, happy: true, walk: 1 }, 0.5); }); } },
  { id: 'koekken.regnbuesuppe', sted: 'koekken', tegn: (g, t) => { s(g, 0, 16, 1.02, () => tegnRet(g, { dele: [del('tomat'), del('gulerod'), del('citron'), del('agurk')], sovs: {}, i: 'skaal' }, t)); } },
  { id: 'koekken.taarn', sted: 'koekken', tegn: (g) => { shadow(g, 0, 66, 56, 0.2); s(g, 0, 40, 0.68, () => tegnRet(g, { dele: [del('bolle', { snit: 1 }), del('boef', { steg: 1.5 }), del('ost', { steg: 1 }), del('tomat', { snit: 2 }), del('agurk', { snit: 2 }), del('aeg', { steg: 0.5 })], sovs: {}, i: '' })); } },
  { id: 'koekken.kor', sted: 'koekken', tegn: (g, t) => { sprite(g, 'koekhemkor', 150, 150, (q) => { clay(q, path((p) => heartPath(p, 58)), '#ff6b8e', -46, 56, 7); }); [[-26, '#9a6fd6'], [0, '#ffd1e4'], [26, '#fffaf4']].forEach(([x, c], i) => { const y = Math.sin(t * 3 + i) * 4; clay(g, circle(x as number, y, 15), c as string, y - 15, y + 15, 2); line(g, '#3b2f4a', 2.6, (q) => { const X = x as number; q.arc(X - 5, y - 2, 3, 0.2, 2.9); q.moveTo(X + 8, y - 1.4); q.arc(X + 5, y - 2, 3, 0.2, 2.9); }); fill(g, oval(x as number, y + 6, 3, 3.6), '#8c2f45'); }); for (const [x, y] of [[-48, -52], [50, -48]]) { g.save(); g.translate(x, y); g.beginPath(); starPath(g, 11); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); } } },
] satisfies Hem[];

import type { Gave } from '../gaver';
import { PAL, box, circle, clay, fill, line, path } from '../art/kit';
import { PAGES, omrids } from '../art/pages';
import { PRIK } from '../mal/prik';
import { baggrund } from '../mal/baggrunde';
import { KLISTRE, STEMPLER } from '../mal/stempler';
import type { G } from '../engine/scene';

const blad = (g: G, w: number, h: number, f: () => void) => { g.save(); g.rotate(-0.08); clay(g, box(-w / 2, -h / 2, w, h, 9), '#fffdf8', -h / 2, h / 2, 3); g.beginPath(); g.rect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); g.clip(); f(); g.restore(); };
export default [
  { id: 'mal.drage', sted: 'mal', tegn: (g) => blad(g, 168, 140, () => { g.scale(0.21, 0.21); omrids(g, PAGES.find((p) => p.id === 'drage')!, 13); }), line: 'mal.gave.drage' },
  { id: 'mal.slik', sted: 'mal', tegn: (g) => blad(g, 168, 140, () => { g.translate(-84, -70); g.scale(0.21, 0.24); baggrund('slik').tegn(g, 800, 590); }), line: 'mal.gave.slik' },
  { id: 'mal.dino', sted: 'mal', tegn: (g, t) => blad(g, 168, 140, () => { const p = PRIK.find((q) => q.id === 'dino')!.prik, n = Math.floor(t * 5) % (p.length + 6); line(g, PAL.green, 5, (q) => { p.slice(0, n).forEach(([x, y]) => q.lineTo(x * 0.21, y * 0.21)); }); for (const [x, y] of p) fill(g, circle(x * 0.21, y * 0.21, 4.4), '#4a3f5c'); }), line: 'mal.gave.dino' },
  { id: 'mal.enhjoerning', sted: 'mal', tegn: (g) => { clay(g, box(-60, 22, 120, 34, 10), '#c98a55', 22, 56, 4); clay(g, path((p) => { p.moveTo(-14, 24); p.bezierCurveTo(-6, 4, -28, -8, -20, -28); p.bezierCurveTo(-12, -50, 12, -50, 20, -28); p.bezierCurveTo(28, -8, 6, 4, 14, 24); p.closePath(); }), PAL.purple, -44, 24, 5); g.save(); g.translate(0, -14); g.scale(1.05, 1.05); STEMPLER.find((s) => s.id === 'enhjoerning')!.tegn(g, ''); g.restore(); }, line: 'mal.gave.enhjoerning' },
  { id: 'mal.antenner', sted: 'mal', tegn: (g, t) => { g.save(); g.translate(0, -8); g.rotate(Math.sin(t * 5) * 0.06); g.scale(1.35, 1.35); KLISTRE.find((s) => s.id === 'antenner')!.tegn(g, ''); g.restore(); }, line: 'mal.gave.antenner' },
] satisfies Gave[];

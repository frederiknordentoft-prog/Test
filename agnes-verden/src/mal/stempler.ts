import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { INK, PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow } from '../art/kit';
import { dyr, type DyrId } from '../art/dyr';
import { folk, type FolkId } from '../art/folk';
import { PONIES, pony, type PonyId } from '../art/pony';
import { cloud, flower } from '../art/things';
import { TAU, light } from '../engine/util';
import { REGNBUE } from './pensler';

/** Tegnes omkring (0, 0), ca. 120 × 120. c er den valgte farve. */
export interface Billede { id: string; tegn: (g: G, c: string) => void; gave?: string }
const LIV = { t: 1, open: 0.5 };
const D = (id: DyrId, s = 0.56): Billede => ({ id, tegn: (g) => { g.translate(0, 58); g.scale(s, s); dyr(g, id, { ...LIV, sit: true }); } });
const F = (id: FolkId, s = 0.47): Billede => ({ id, tegn: (g) => { g.translate(0, 60); g.scale(s, s); folk(g, id, LIV); } });
const P = (id: PonyId, gave?: string): Billede => ({ id, gave, tegn: (g) => { g.translate(-4, 58); g.scale(0.48, 0.48); pony(g, LIV, PONIES[id]); } });
export const STEMPLER: Billede[] = [
  { id: 'stjerne', tegn: (g, c) => { g.beginPath(); starPath(g, 46, 0.52); g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); gloss(g, -13, -16, 9, 5, -0.6, 0.45); } },
  { id: 'hjerte', tegn: (g, c) => { g.beginPath(); heartPath(g, 46); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); gloss(g, -22, -21, 10, 6, -0.6, 0.5); } },
  { id: 'blomst', tegn: (g, c) => { g.translate(0, 56); flower(g, 0, c, 2.3); } },
  D('killing'), D('hund'), D('kanin', 0.5), D('froe'), D('ko', 0.52), D('gris'), D('pingvin'), D('raev'), D('sneugle'),
  F('prinsesse'), F('ridder'), F('blomsterfe'), F('superpige'), F('superdreng'), F('konge'), D('drage', 0.5), D('robot'), D('rumvaesen'), D('spoegelse'), P('pony'), P('enhjoerning', 'mal.enhjoerning'),
];

/** Klistermærkerne har en hvid kant, så de kan ses på alt. */
const kant = (g: G, p: Path2D, w = 9) => { g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = '#fffdf8'; g.stroke(p); };
export function oejepar(g: G) { for (const s of [-1, 1]) oeje(g, s * 24, 0, 1); }
export function oeje(g: G, x: number, y: number, k: number) { g.save(); g.translate(x, y); g.scale(k, k); fill(g, oval(0, 0, 23, 27), '#cfc6df'); fill(g, oval(0, -1, 20.5, 24.5), '#ffffff'); fill(g, circle(-2, 3, 12.5), INK); fill(g, circle(-6, -2, 4.8), '#fff'); fill(g, circle(3, 9, 2.3), 'rgba(255,255,255,.8)'); g.restore(); }
const M = (id: string, tegn: Billede['tegn'], gave?: string): Billede => ({ id, tegn, gave });
export const KLISTRE: Billede[] = [
  M('oejne', (g) => oejepar(g)),
  M('oeje', (g) => oeje(g, 0, 0, 1.7)),
  M('smil', (g) => { line(g, INK, 8, (q) => { q.moveTo(-36, -8); q.quadraticCurveTo(0, 30, 36, -8); }); for (const s of [-1, 1]) line(g, INK, 6, (q) => { q.moveTo(s * 42, -14); q.quadraticCurveTo(s * 38, -5, s * 29, -5); }); }),
  M('grin', (g) => { const p = path((q) => { q.moveTo(-42, -18); q.quadraticCurveTo(0, 0, 42, -18); q.bezierCurveTo(40, 36, -40, 36, -42, -18); }); fill(g, p, '#8c2f45'); g.save(); g.clip(p); fill(g, oval(3, 25, 24, 15), '#ff7f8f'); fill(g, box(-17, -20, 34, 15, 4), '#fffaf0'); g.restore(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(p); }),
  M('tunge', (g) => { line(g, INK, 7, (q) => { q.moveTo(-34, -14); q.quadraticCurveTo(0, 8, 34, -14); }); const p = path((q) => { q.moveTo(-13, -3); q.quadraticCurveTo(-15, 32, 1, 33); q.quadraticCurveTo(18, 32, 15, -4); q.quadraticCurveTo(0, 2, -13, -3); }); clay(g, p, '#ff7f8f', -4, 33, 3); line(g, 'rgba(160,40,70,.45)', 3, (q) => { q.moveTo(1, 5); q.lineTo(1, 20); }); }),
  M('naese', (g) => { shadow(g, 0, 30, 30, 0.2); clay(g, circle(0, 0, 31), PAL.red, -31, 31, 6); gloss(g, -11, -13, 9, 6, -0.6, 0.75); }),
  M('briller', (g, c) => { for (const s of [-1, 1]) { fill(g, circle(s * 31, 0, 23), 'rgba(170,220,255,.5)'); line(g, c, 8, (q) => { q.moveTo(s * 31 + 24, 0); q.arc(s * 31, 0, 24, 0, TAU); }); gloss(g, s * 31 - 8, -9, 7, 4, -0.6, 0.8); } line(g, c, 8, (q) => { q.moveTo(-8, -3); q.quadraticCurveTo(0, -11, 8, -3); }); }),
  M('skaeg', (g) => { const p = path((q) => { q.moveTo(0, -9); q.bezierCurveTo(-13, -26, -34, -14, -40, 2); q.quadraticCurveTo(-45, 13, -58, 5); q.bezierCurveTo(-46, 34, -12, 27, 0, 8); q.bezierCurveTo(12, 27, 46, 34, 58, 5); q.quadraticCurveTo(45, 13, 40, 2); q.bezierCurveTo(34, -14, 13, -26, 0, -9); }); clay(g, p, '#6b4a3a', -20, 26, 4); }),
  M('hat', (g, c) => { const p = path((q) => { q.addPath(box(-32, -50, 64, 74, [12, 12, 4, 4])); q.addPath(oval(0, 26, 55, 13)); }); kant(g, p); clay(g, oval(0, 26, 55, 13), c, 13, 39, 3); clay(g, box(-32, -50, 64, 74, [12, 12, 4, 4]), c, -50, 24, 6); fill(g, box(-32, 2, 64, 15, 0), '#fffaf0'); gloss(g, -17, -30, 5, 11, 0.1, 0.35); }),
  M('krone', (g) => { const p = poly(-48, 34, -54, -26, -26, -2, 0, -42, 26, -2, 54, -26, 48, 34); kant(g, p); clay(g, p, PAL.yellow, -42, 34, 6); for (const [x, y, c] of [[-54, -28, PAL.pink], [0, -44, PAL.red], [54, -28, PAL.blue]] as const) clay(g, circle(x, y, 8), c, y - 8, y + 8, 2); for (const [x, c] of [[-26, PAL.blue], [0, PAL.green], [26, PAL.pink]] as const) fill(g, circle(x, 18, 7), c); }),
  M('sloejfe', (g, c) => { const p = path((q) => { for (const s of [-1, 1]) { q.moveTo(0, 0); q.bezierCurveTo(s * 20, -38, s * 58, -40, s * 54, 0); q.bezierCurveTo(s * 58, 38, s * 20, 34, 0, 0); } }); kant(g, p); clay(g, p, c, -34, 34, 6); clay(g, circle(0, 0, 14), light(c, 0.25), -14, 14, 3); }),
  M('antenner', (g) => { for (const s of [-1, 1]) { line(g, '#6fcf6a', 7, (q) => { q.moveTo(s * 14, 44); q.quadraticCurveTo(s * 10, 0, s * 34, -26); }); clay(g, circle(s * 36, -34, 16), PAL.pink, -50, -18, 4); gloss(g, s * 36 - 5, -40, 5, 3, -0.6, 0.8); } }, 'mal.antenner'),
  M('vinger', (g) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); const p = path((q) => { q.moveTo(8, 12); q.bezierCurveTo(14, -30, 42, -48, 62, -38); q.bezierCurveTo(66, -26, 60, -16, 54, -12); q.bezierCurveTo(62, -4, 56, 8, 46, 10); q.bezierCurveTo(48, 22, 38, 28, 28, 25); q.bezierCurveTo(20, 32, 8, 26, 8, 12); }); clay(g, p, '#dcefff', -46, 32, 5); line(g, '#9ec4ea', 3.5, (q) => { q.moveTo(20, 2); q.quadraticCurveTo(34, -14, 52, -13); q.moveTo(20, 14); q.quadraticCurveTo(32, 6, 44, 9); }); g.restore(); } }),
  M('hjul', (g) => { clay(g, circle(0, 0, 44), '#4a4358', -44, 44, 7); clay(g, circle(0, 0, 27), '#d7deea', -27, 27, 4); for (let i = 0; i < 6; i++) line(g, '#97a3b8', 5, (q) => { q.moveTo(0, 0); q.lineTo(Math.cos(i * 1.047) * 23, Math.sin(i * 1.047) * 23); }); clay(g, circle(0, 0, 9), PAL.yellow, -9, 9, 2); }),
  M('vindue', (g, c) => { kant(g, box(-40, -44, 80, 88, 12)); clay(g, box(-40, -44, 80, 88, 12), c, -44, 44, 5); for (const x of [-30, 4]) for (const y of [-34, 4]) { fill(g, box(x, y, 26, 30, 5), '#bfe6ff'); fill(g, poly(x + 4, y + 18, x + 16, y + 4, x + 22, y + 4, x + 4, y + 25), 'rgba(255,255,255,.7)'); } }),
  M('doer', (g, c) => { const p = box(-32, -52, 64, 104, [32, 32, 4, 4]); kant(g, p); clay(g, p, c, -52, 52, 6); fill(g, circle(0, -20, 14), '#ffe9a8'); fill(g, circle(19, 12, 5.5), PAL.yellow); }),
  M('sol', (g) => { for (let i = 0; i < 10; i++) { g.save(); g.rotate((i / 10) * TAU); clay(g, poly(-9, -34, 0, -57, 9, -34), PAL.orange, -57, -34, 1); g.restore(); } clay(g, circle(0, 0, 36), PAL.yellow, -36, 36, 6); for (const s of [-1, 1]) line(g, INK, 4.5, (q) => q.arc(s * 13, -2, 6, Math.PI * 1.1, Math.PI * 1.9)); line(g, INK, 4, (q) => q.arc(0, 5, 11, 0.3, Math.PI - 0.3)); }),
  M('sky', (g) => { g.translate(0, 10); cloud(g, 0.8, '#e8f4ff'); }),
  M('regnbue', (g) => { REGNBUE.slice(0, 6).forEach((c, i) => line(g, c, 8.5, (q) => q.arc(0, 30, 54 - i * 7.6, Math.PI, TAU))); for (const s of [-1, 1]) { g.save(); g.translate(s * 36, 34); cloud(g, 0.34, '#fffdf8'); g.restore(); } }),
  M('ballon', (g, c) => { line(g, '#b9a7c9', 3.5, (q) => { q.moveTo(0, 22); q.quadraticCurveTo(9, 38, -2, 58); }); clay(g, oval(0, -20, 33, 39), c, -59, 19, 7); fill(g, poly(-6, 25, 0, 16, 6, 25), c); gloss(g, -12, -34, 7, 11, 0.4, 0.6); }),
  M('flag', (g, c) => { clay(g, box(-40, -52, 8, 108, 4), '#a9714b', -52, 56, 1); const p = path((q) => { q.moveTo(-32, -48); q.bezierCurveTo(-8, -62, 14, -34, 46, -46); q.lineTo(46, 0); q.bezierCurveTo(14, 12, -8, -16, -32, -2); q.closePath(); }); clay(g, p, c, -56, 6, 4); g.save(); g.translate(7, -24); starPath(g, 13); g.fillStyle = '#fffaf0'; g.fill(); g.restore(); }),
  M('medalje', (g) => { for (const s of [-1, 1]) clay(g, poly(s * 4, 8, s * 28, 54, s * 16, 50, s * 6, 60), s < 0 ? PAL.blue : PAL.red, 8, 60, 2); const p = path((q) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 34 : 41; q.lineTo(Math.cos(a) * r, -14 + Math.sin(a) * r); } q.closePath(); }); clay(g, p, PAL.yellow, -55, 27, 5); fill(g, circle(0, -14, 24), '#fff3b8'); g.save(); g.translate(0, -13); starPath(g, 16); g.fillStyle = PAL.orange; g.fill(); g.restore(); }),
  M('jordbaer', (g) => { const p = path((q) => { q.moveTo(0, 48); q.bezierCurveTo(-44, 20, -46, -28, -16, -28); q.quadraticCurveTo(0, -24, 16, -28); q.bezierCurveTo(46, -28, 44, 20, 0, 48); }); clay(g, p, '#ff5a5f', -28, 48, 6); for (const [x, y] of [[-20, -8], [0, -12], [20, -8], [-12, 8], [11, 8], [0, 26]]) fill(g, oval(x, y, 2.8, 4.4), '#ffe08a'); for (let i = 0; i < 5; i++) { g.save(); g.translate(0, -28); g.rotate((i - 2) * 0.62); clay(g, oval(0, -9, 6, 14), PAL.green, -23, 5, 2); g.restore(); } }),
  M('lyn', (g) => { const p = poly(10, -56, -30, 8, -4, 8, -14, 56, 32, -14, 4, -14, 22, -56); kant(g, p, 11); clay(g, p, PAL.yellow, -56, 56, 6); }),
];
export const antal = 12;

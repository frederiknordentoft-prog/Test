import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { TAU, dark, light } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow } from '../art/kit';

/** Bogen med hemmeligheder som knap. */
export function bogknap(g: G) {
  shadow(g, 0, 56, 56, 0.24); g.rotate(-0.06);
  clay(g, box(-46, -50, 96, 104, [8, 14, 14, 8]), '#7a4fc0', -50, 54, 6); fill(g, box(-38, 38, 86, 11, 4), '#fff6e6'); line(g, 'rgba(120,90,60,.3)', 2, (q) => { q.moveTo(-36, 43); q.lineTo(46, 43); });
  clay(g, box(-46, -52, 92, 92, [8, 14, 14, 8]), '#9b6bdf', -52, 40, 6); clay(g, box(-46, -52, 18, 92, [8, 0, 0, 8]), '#7a4fc0', -52, 40, 3);
  for (const [x, y, s] of [[34, -40, 1], [34, 28, -1]]) fill(g, path((p) => { p.moveTo(x + 12, y - 12 * s); p.lineTo(x + 12, y + 14 * s); p.quadraticCurveTo(x + 8, y - 6 * s, x - 14, y - 12 * s); p.closePath(); }), '#ffcb3a');
  g.save(); g.translate(10, -8); starPath(g, 31, 0.52); g.fillStyle = '#ffcb3a'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#ffcb3a'; g.stroke(); g.fill(); gloss(g, -8, -13, 8, 4, -0.5, 0.5);
  for (const s of [-1, 1]) { fill(g, oval(s * 9, -1, 4, 5.4), '#4a3560'); fill(g, circle(s * 9 - 1.2, -3, 1.5), '#fff'); } line(g, '#4a3560', 2.8, (q) => { q.moveTo(-5, 8); q.quadraticCurveTo(0, 13, 5, 8); }); g.restore();
}
/** Kronen fra bogen. Origo midt i bunden. */
export function krone(g: G, k = 1) {
  g.save(); g.scale(k, k); clay(g, path((p) => { p.moveTo(-34, 6); p.lineTo(-40, -30); p.lineTo(-20, -14); p.lineTo(0, -42); p.lineTo(20, -14); p.lineTo(40, -30); p.lineTo(34, 6); p.quadraticCurveTo(0, 16, -34, 6); }), '#ffcb3a', -42, 12, 4);
  for (const [x, y, c] of [[-40, -32, PAL.pink], [0, -45, PAL.blue], [40, -32, PAL.pink]] as const) clay(g, circle(x, y, 6), c, y - 6, y + 6, 1.5); g.save(); g.translate(0, -7); g.beginPath(); heartPath(g, 7); g.fillStyle = PAL.red; g.fill(); g.restore(); for (const x of [-20, 20]) fill(g, circle(x, -3, 4), PAL.green); g.restore();
}
/** Fevinger på ryggen af Agnes. */
export function vinger(g: G, t: number) {
  for (const s of [-1, 1]) { g.save(); g.translate(s * 16, -104); g.scale(s * (0.86 + Math.sin(t * 7) * 0.14), 1); g.globalAlpha *= 0.92; clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(24, -86, 128, -92, 112, -22); p.bezierCurveTo(104, 14, 40, 18, 0, 0); }), '#bfeaff', -80, 14, 3); clay(g, path((p) => { p.moveTo(0, 4); p.bezierCurveTo(50, 10, 98, 28, 78, 62); p.bezierCurveTo(56, 88, 12, 48, 0, 4); }), '#ffc9e4', 4, 74, 3); for (const [x, y, r] of [[74, -46, 9], [48, -22, 6], [54, 42, 7]]) fill(g, circle(x, y, r), 'rgba(255,255,255,.75)'); g.restore(); }
}
export { TAU, dark, light, poly };

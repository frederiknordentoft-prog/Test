import type { G } from '../engine/scene';
import type { Line } from '../lines';
import { box, circle, fill, oval } from '../art/kit';
import { TAU } from '../engine/util';
import type { Page } from '../art/pages';

/** Prik til prik: tallene følger omridset. Bagefter er det en side i malebogen. */
export interface Motiv { id: string; navn: Line; prik: [number, number][]; side: Page; gave?: string }
const p = (d: string) => new Path2D(d);
const lav = (id: string, tal: number[], parts: Path2D[], ink: Path2D[], oje?: Page['oje'], gave?: string): Motiv => {
  const prik: [number, number][] = []; for (let i = 0; i < tal.length; i += 2) prik.push([tal[i], tal[i + 1]]);
  const krop = new Path2D(); prik.forEach(([x, y], i) => (i ? krop.lineTo(x, y) : krop.moveTo(x, y))); krop.closePath();
  return { id, navn: ('mal.p.' + id) as Line, prik, side: { id: 'prik-' + id, parts: [krop, ...parts], ink, bag: [], oje }, gave };
};
const oj = (x: number, y: number, r = 10) => circle(x, y, r);
export const PRIK: Motiv[] = [
  lav('krone', [-220, 170, -260, -110, -120, 10, 0, -210, 120, 10, 260, -110, 220, 170], [box(-222, 110, 444, 62, 8), circle(-258, -122, 26), circle(0, -224, 30), circle(258, -122, 26), circle(-140, 141, 20), circle(-70, 141, 20), circle(0, 141, 20), circle(70, 141, 20), circle(140, 141, 20), p('M0 -10L44 50L0 96L-44 50Z')], [], [0, 24, 0.8, 190]),
  lav('hus', [-190, 220, -190, -20, -270, -20, 0, -240, 270, -20, 190, -20, 190, 220], [p('M-270-20L0-240L270-20Z'), box(-44, 70, 88, 150, [44, 44, 0, 0]), box(-150, 30, 80, 80, 8), box(70, 30, 80, 80, 8), circle(0, -110, 36)], [oj(24, 150, 6), p('M-110 30V110M-150 70H-70M110 30V110M70 70H150M0-146V-74M-36-110H36')], [0, 70, 1, 220]),
  lav('stjerne', [0, -250, 72, -98, 238, -78, 116, 38, 148, 202, 0, 122, -148, 202, -116, 38, -238, -78, -72, -98], [circle(0, 10, 92), circle(0, -180, 18), circle(168, -52, 18), circle(104, 140, 18), circle(-104, 140, 18), circle(-168, -52, 18)], [oj(-32, -6, 12), oj(32, -6, 12), p('M-34 34Q0 70 34 34')]),
  lav('baad', [-270, 90, -170, 220, 170, 220, 270, 90, 40, 90, 210, 30, 0, -250, -210, 30, -40, 90], [p('M-270 90H270L236 134H-236Z'), p('M0-250L210 30L40 90L0 84Z'), p('M0-250L-210 30L-40 90L0 84Z'), p('M0-250L-90-130H0Z'), p('M0-60H142L188 0H0Z'), circle(-110, 176, 24), circle(0, 176, 24), circle(110, 176, 24)], [], [0, 176, 0.8, 220]),
  lav('kat', [-215, -50, -200, -245, -85, -165, 85, -165, 200, -245, 215, -50, 225, 70, 140, 185, 0, 225, -140, 185, -225, 70], [p('M-180-90L-178-196L-112-150Z'), p('M180-90L178-196L112-150Z'), circle(-88, -20, 42), circle(88, -20, 42), oval(0, 100, 86, 62), p('M-24 62H24L0 92Z'), p('M-34-165H34L16-92L0-76L-16-92Z')], [oj(-88, -16, 18), oj(88, -16, 18), p('M-40 112Q-18 138 0 96Q18 138 40 112M-104 86L-250 60M-104 106L-254 112M104 86L250 60M104 106L254 112')]),
  lav('fisk', [-280, 0, -170, -120, -20, -160, 100, -105, 180, -30, 300, -140, 262, 0, 300, 140, 180, 40, 100, 115, -20, 160, -170, 120], [p('M-170-120L-20-160L100-105Q40-60-60-70Q-130-80-170-120Z'), p('M-170 120L-20 160L100 115Q40 64-60 72Q-130 80-170 120Z'), p('M180-30L300-140L262 0L300 140L180 40Z'), circle(-168, -30, 34), circle(-40, 0, 26), circle(30, 0, 22), circle(92, 4, 18)], [oj(-168, -28, 15), p('M-240 40Q-200 74-160 48')]),
  lav('raket', [0, -265, 85, -140, 95, 20, 175, 110, 185, 225, 85, 160, 0, 250, -85, 160, -185, 225, -175, 110, -95, 20, -85, -140], [p('M0-265L85-140H-85Z'), p('M95 20L175 110L185 225L85 160Z'), p('M-95 20L-175 110L-185 225L-85 160Z'), p('M-85 160L0 250L85 160L80 130H-80Z'), circle(0, -50, 52), circle(0, -50, 36), box(-60, 60, 120, 34, 12)], [oj(-13, -54, 6), oj(13, -54, 6), p('M-14-38Q0-24 14-38')]),
  lav('hval', [-300, 50, -270, -70, -170, -150, -30, -160, 100, -110, 190, -20, 215, -120, 130, -200, 225, -205, 308, -235, 304, -110, 286, 60, 190, 165, 20, 205, -170, 185], [p('M-300 50Q-150 110 40 90Q210 70 286 60L190 165L20 205L-170 185Z'), p('M-60 90Q-20 200 60 190Q60 120 20 80Z'), circle(-190, -10, 26), circle(60, -40, 18), circle(110, 10, 14), circle(10, -70, 14)], [oj(-190, -8, 12), p('M-296 56Q-240 96-180 60M-190 130H-130M-180 158H-110M-60-190Q-90-250-130-226M-60-190Q-40-262 6-236')]),
  lav('gran', [0, -265, 115, -130, 45, -125, 175, 20, 75, 25, 235, 165, 55, 170, 50, 250, -50, 250, -55, 170, -235, 165, -75, 25, -175, 20, -45, -125, -115, -130], [p('M-50 250V170H50V250Z'), circle(0, -262, 26), circle(-40, -160, 17), circle(44, -150, 17), circle(-90, 0, 18), circle(0, -60, 18), circle(94, -10, 18), circle(-150, 138, 19), circle(-52, 104, 19), circle(54, 112, 19), circle(150, 134, 19)], [p('M-110-130Q0-90 110-130M-170 20Q0 70 170 20')], [0, 34, 0.95]),
  lav('and', [-310, -75, -205, -125, -170, -220, -75, -250, 10, -195, 15, -100, 95, -25, 205, -35, 315, -115, 295, 60, 190, 185, 20, 220, -140, 185, -200, 65, -120, -35, -205, -60], [p('M-310-75L-205-125L-190-90L-205-60Z'), p('M-20 20C60-20 200 20 220 40C210 130 80 160 10 120C-30 96-40 60-20 20Z'), p('M20 60C80 40 150 50 190 60C160 110 90 120 44 100Z'), p('M-130-14C-80 20-20-20 10-60L16-90C-30-40-90-24-122-36Z'), circle(-100, -170, 24)], [oj(-104, -168, 11)]),
  lav('sommerfugl', [0, -90, 80, -200, 225, -245, 310, -130, 215, -10, 115, 25, 235, 100, 200, 220, 85, 225, 0, 110, -85, 225, -200, 220, -235, 100, -115, 25, -215, -10, -310, -130, -225, -245, -80, -200], [circle(180, -140, 50), circle(-180, -140, 50), circle(180, -140, 24), circle(-180, -140, 24), circle(150, 140, 38), circle(-150, 140, 38), circle(92, -80, 20), circle(-92, -80, 20), box(-24, -90, 48, 210, 24), circle(0, -112, 42)], [oj(-14, -118, 7), oj(14, -118, 7), p('M-14-98Q0-86 14-98M-16-150Q-26-200-60-216M16-150Q26-200 60-216')]),
  lav('dino', [-310, -150, -235, -235, -135, -205, -105, -90, -40, -10, 60, -60, 160, -45, 240, 35, 280, 135, 345, 225, 220, 205, 165, 140, 150, 235, 65, 235, 40, 145, -45, 145, -60, 235, -145, 235, -165, 80, -205, -80], [p('M-205-80L-165 80L-150 145H40Q-40 130-80 60Q-110-10-135-100Z'), circle(-10, 50, 26), circle(80, 10, 30), circle(150, 60, 22), circle(80, 90, 20), circle(210, 110, 16)], [oj(-238, -170, 12), p('M-290-132Q-262-112-230-124M-124 212V228M-100 212V228M86 212V228M110 212V228')], undefined, 'mal.dino'),
];

const RAD = 27;
/** Prikkerne og stregen indtil nu. naest er nummeret på den næste prik, finger er den strakte streg. */
export function tegnPrik(g: G, m: Motiv, naest: number, t: number, sk: number, farve: string, moerk: boolean, finger: { x: number; y: number } | null, hop: number[]) {
  const n = m.prik.length, X = (i: number) => m.prik[i % n][0] * sk, Y = (i: number) => m.prik[i % n][1] * sk, cx = m.prik.reduce((s, q) => s + q[0], 0) / n * sk, cy = m.prik.reduce((s, q) => s + q[1], 0) / n * sk;
  if (naest > 0) { g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[17, moerk ? 'rgba(20,14,50,.5)' : 'rgba(255,253,248,.9)'], [11, farve]] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(X(0), Y(0)); for (let i = 1; i < naest; i++) g.lineTo(X(i), Y(i)); if (finger) g.lineTo(finger.x, finger.y); g.stroke(); } }
  for (let i = 0; i < n; i++) {
    const klar = i < naest, nu = i === naest, x = X(i), y = Y(i), a = Math.atan2(y - cy, x - cx), kx = 336 * sk, puls = nu ? 1 + Math.sin(t * 5) * 0.12 : 1, h = hop[i] ?? 0; g.save(); g.translate(x, y); g.scale(puls + h * 0.4, puls + h * 0.4);
    if (nu) { g.globalAlpha = 0.4; g.strokeStyle = '#ffb52e'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 17 + ((t * 0.9) % 1) * 20, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    fill(g, circle(0, 0, nu ? 15 : 11), '#fffdf8'); fill(g, circle(0, 0, nu ? 12 : 8.5), klar ? farve : nu ? '#ff9a3d' : '#4a3f5c'); g.restore();
    if (klar && i) continue; g.save(); g.translate(Math.max(-kx, Math.min(kx, x + Math.cos(a) * RAD)), y + Math.sin(a) * RAD * 1.1); g.font = `700 ${nu ? 38 : 31}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = moerk ? '#241d52' : '#fffdf8'; g.strokeText(String(i + 1), 0, 2); g.fillStyle = nu ? '#f0701a' : moerk ? '#fff3c0' : '#4a3f5c'; g.fillText(String(i + 1), 0, 2); g.restore();
  }
}

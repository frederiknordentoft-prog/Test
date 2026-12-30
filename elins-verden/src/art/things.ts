import type { G } from '../engine/scene';
import { TAU, dark, light, mix } from '../engine/util';
import { heartPath } from '../engine/particles';
import { PAL, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from './kit';

export type Food = 'aeble' | 'jordbaer' | 'blaabaer' | 'fisk' | 'banan' | 'citron' | 'paere' | 'agurk';
const leaf = (g: G, x: number, y: number, r: number, s = 1, c = PAL.green) => { g.save(); g.translate(x, y); g.rotate(r); clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(14 * s, -17 * s, 36 * s, -4 * s); p.quadraticCurveTo(18 * s, 12 * s, 0, 0); }), c, -12, 6, 2); g.restore(); };

/** Mad, centreret, ca. 110 stor. */
export function food(g: G, k: Food) {
  if (k === 'aeble') {
    line(g, '#8a5a3b', 7, (c) => { c.moveTo(0, -36); c.quadraticCurveTo(2, -52, 11, -58); }); leaf(g, 4, -44, -0.2, 1);
    clay(g, path((p) => { p.moveTo(0, -36); p.bezierCurveTo(-20, -52, -58, -40, -52, 6); p.bezierCurveTo(-46, 52, -18, 56, 0, 46); p.bezierCurveTo(18, 56, 46, 52, 52, 6); p.bezierCurveTo(58, -40, 20, -52, 0, -36); }), '#f04a45', -46, 54, 8); gloss(g, -28, -14, 8, 15, 0.4);
  } else if (k === 'jordbaer') {
    clay(g, path((p) => { p.moveTo(0, 56); p.bezierCurveTo(-34, 40, -62, -4, -44, -28); p.bezierCurveTo(-30, -44, 30, -44, 44, -28); p.bezierCurveTo(62, -4, 34, 40, 0, 56); }), '#f04a55', -40, 56, 8);
    for (const [x, y] of [[-24, -8], [0, -12], [24, -8], [-14, 12], [12, 12], [0, 32]]) fill(g, oval(x, y, 3.4, 5), '#ffd98a');
    for (const a of [-1.15, -0.55, 0, 0.55, 1.15]) { g.save(); g.translate(0, -34); g.rotate(a); clay(g, oval(0, -10, 8, 19), PAL.green, -28, 8, 2); g.restore(); }
  } else if (k === 'blaabaer') {
    clay(g, circle(0, 4, 50), '#4a7fe6', -46, 54, 9);
    fill(g, path((p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 11 : 24; p.lineTo(Math.cos(a) * r, -24 + Math.sin(a) * r * 0.55); } p.closePath(); }), '#2f57b8'); gloss(g, -27, 0, 8, 14, 0.4);
  } else if (k === 'fisk') {
    clay(g, path((p) => { p.moveTo(30, 0); p.lineTo(66, -32); p.quadraticCurveTo(54, 0, 66, 32); p.closePath(); }), '#2f86dd', -32, 32, 4);
    clay(g, oval(-8, -26, 24, 16, 0.2), '#2f86dd', -42, -10, 3);
    clay(g, oval(-10, 0, 54, 36), '#4fa9f7', -36, 36, 7);
    for (const [x, y] of [[8, -10], [8, 12], [24, 1]]) line(g, 'rgba(255,255,255,.55)', 4, (c) => c.arc(x, y, 9, -1.1, 1.1));
    eyes(g, -36, -7, 0.5, 9, {}, true); mouth(g, -46, 11, 13, 0);
  } else if (k === 'banan') {
    clay(g, path((p) => { p.moveTo(-50, -34); p.bezierCurveTo(-44, 22, 6, 46, 54, 20); p.bezierCurveTo(60, 14, 56, 4, 48, 4); p.bezierCurveTo(14, 6, -14, -10, -28, -42); p.bezierCurveTo(-32, -52, -52, -48, -50, -34); }), '#ffd23f', -48, 36, 7);
    clay(g, box(-50, -56, 19, 20, 6), '#8a6a3b', -56, -36, 2); fill(g, oval(53, 12, 6, 8), '#8a6a3b');
    line(g, 'rgba(255,255,255,.5)', 6, (c) => { c.moveTo(-34, -18); c.quadraticCurveTo(-16, 14, 22, 18); });
  } else if (k === 'citron') {
    clay(g, path((p) => { p.moveTo(-62, 0); p.quadraticCurveTo(-50, -10, -44, -18); p.bezierCurveTo(-20, -50, 20, -50, 44, -18); p.quadraticCurveTo(50, -10, 62, 0); p.quadraticCurveTo(50, 10, 44, 18); p.bezierCurveTo(20, 50, -20, 50, -44, 18); p.quadraticCurveTo(-50, 10, -62, 0); }), '#ffe14a', -42, 42, 8); leaf(g, 40, -22, -0.7, 0.9); gloss(g, -20, -18, 15, 7, -0.4);
  } else if (k === 'paere') {
    line(g, '#8a5a3b', 7, (c) => { c.moveTo(0, -46); c.quadraticCurveTo(2, -58, 9, -64); }); leaf(g, 3, -52, -0.1, 0.9, '#3fa653');
    clay(g, path((p) => { p.moveTo(0, -50); p.bezierCurveTo(-26, -50, -20, -18, -40, 4); p.bezierCurveTo(-62, 34, -34, 58, 0, 56); p.bezierCurveTo(34, 58, 62, 34, 40, 4); p.bezierCurveTo(20, -18, 26, -50, 0, -50); }), '#83cf4e', -50, 58, 8); gloss(g, -26, 18, 8, 15, 0.4);
  } else {
    g.rotate(-0.5);
    clay(g, box(-64, -23, 128, 46, 23), '#3fa653', -23, 23, 6);
    for (const y of [-10, 2, 13]) line(g, 'rgba(214,245,198,.5)', 3.5, (c) => { c.moveTo(-42, y); c.lineTo(44, y); }); gloss(g, -34, -12, 14, 4, 0);
  }
}

export type ShapeKey = 'cirkel' | 'firkant' | 'trekant' | 'stjerne' | 'hjerte' | 'maane';
export const SHAPES: ShapeKey[] = ['cirkel', 'firkant', 'trekant', 'stjerne', 'hjerte', 'maane'];
export const SHAPE_COLOR: Record<ShapeKey, string> = { cirkel: PAL.red, firkant: PAL.blue, trekant: PAL.yellow, stjerne: PAL.orange, hjerte: PAL.pink, maane: PAL.purple };
export const shapePath = (k: ShapeKey, r: number) => path((p) => {
  if (k === 'cirkel') p.arc(0, 0, r * 0.94, 0, TAU);
  else if (k === 'firkant') p.roundRect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72, r * 0.16);
  else if (k === 'trekant') { const a = r * 0.12; p.moveTo(-a, -r * 0.93); p.quadraticCurveTo(0, -r * 1.08, a, -r * 0.93); p.lineTo(r * 1.02, r * 0.66); p.quadraticCurveTo(r * 1.08, r * 0.84, r * 0.9, r * 0.84); p.lineTo(-r * 0.9, r * 0.84); p.quadraticCurveTo(-r * 1.08, r * 0.84, -r * 1.02, r * 0.66); p.closePath(); }
  else if (k === 'stjerne') { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.52 : r * 1.06; p.lineTo(Math.cos(a) * q, Math.sin(a) * q + r * 0.05); } p.closePath(); }
  else if (k === 'hjerte') heartPath(p, r * 0.98);
  else { p.moveTo(r * 0.42, -r * 0.92); p.bezierCurveTo(-r * 1.35, -r * 1.25, -r * 1.35, r * 1.25, r * 0.42, r * 0.92); p.quadraticCurveTo(r * 0.62, r * 0.84, r * 0.5, r * 0.7); p.bezierCurveTo(-r * 0.12, r * 0.38, -r * 0.12, -r * 0.38, r * 0.5, -r * 0.7); p.quadraticCurveTo(r * 0.62, -r * 0.84, r * 0.42, -r * 0.92); p.closePath(); }
});
/** Klods med ansigt. */
export function shapeBlock(g: G, k: ShapeKey, r: number, color = SHAPE_COLOR[k], face = true) {
  clay(g, shapePath(k, r), color, -r, r, r * 0.12);
  if (!face) return;
  const [x, y, s] = k === 'maane' ? [-r * 0.46, 0, 0.78] : k === 'trekant' ? [0, r * 0.3, 1] : k === 'stjerne' ? [0, r * 0.1, 0.85] : [0, 0, 1];
  eyes(g, x, y - r * 0.08, r * 0.42 * s, r * 0.105 * s); mouth(g, x, y + r * 0.14, r * 0.26 * s, 0); if (k !== 'maane') cheeks(g, x, y + r * 0.12, r * 0.8 * s, r * 0.14);
}

/** Ting til bjørnene. Centreret, ca. 100 stor ved scale 1. */
export type BearThing = 'hat' | 'skaal' | 'ballon' | 'bold';
export function bearThing(g: G, k: BearThing, c: string) {
  if (k === 'hat') {
    clay(g, path((p) => { p.moveTo(-38, 26); p.quadraticCurveTo(-14, -30, 0, -52); p.quadraticCurveTo(14, -30, 38, 26); p.quadraticCurveTo(0, 42, -38, 26); }), c, -52, 36, 6);
    for (const [x, y] of [[-14, 12], [12, 16], [2, -10]]) fill(g, circle(x, y, 6), light(c, 0.6));
    clay(g, circle(0, -54, 13), '#fff6e6', -67, -41, 3);
  } else if (k === 'skaal') {
    fill(g, oval(0, -10, 47, 14), dark(c, 0.25)); clay(g, oval(0, -13, 40, 12), '#f6d9a0', -25, -1, 2);
    clay(g, path((p) => { p.moveTo(-50, -10); p.bezierCurveTo(-46, 44, 46, 44, 50, -10); p.bezierCurveTo(30, 6, -30, 6, -50, -10); }), c, -10, 36, 5);
    g.save(); g.translate(0, 18); g.beginPath(); heartPath(g, 9); g.fillStyle = light(c, 0.65); g.fill(); g.restore();
  } else if (k === 'ballon') {
    line(g, 'rgba(59,47,74,.5)', 3, (q) => { q.moveTo(0, 38); q.quadraticCurveTo(8, 52, 0, 66); });
    clay(g, oval(0, -8, 41, 47), c, -55, 39, 7); clay(g, poly(-8, 45, 8, 45, 0, 34), c, 34, 45, 1); gloss(g, -16, -26, 7, 14, 0.4);
  } else {
    const p = circle(0, 0, 45); clay(g, p, c, -45, 45, 7); g.save(); g.clip(p);
    line(g, '#fff6e6', 10, (q) => { q.moveTo(-60, 4); q.quadraticCurveTo(0, 24, 60, 4); }); g.restore(); gloss(g, -18, -20, 11, 7);
  }
}

export function flame(g: G, t: number, s = 1) {
  const w = Math.sin(t * 17) * 2 + Math.sin(t * 11) * 1.5;
  g.save(); g.scale(s, s);
  const gl = g.createRadialGradient(0, -14, 0, 0, -14, 44); gl.addColorStop(0, 'rgba(255,214,102,.65)'); gl.addColorStop(1, 'rgba(255,214,102,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(0, -14, 44, 0, TAU); g.fill();
  fill(g, path((p) => { p.moveTo(0, 6); p.bezierCurveTo(-17, 0, -12, -20, w, -38); p.bezierCurveTo(12, -20, 17, 0, 0, 6); }), '#ff9a3d');
  fill(g, path((p) => { p.moveTo(0, 5); p.bezierCurveTo(-9, 0, -6, -12, w * 0.5, -22); p.bezierCurveTo(6, -12, 9, 0, 0, 5); }), '#fff0a8');
  g.restore();
}
/** Lys, origo midt i lyset, 110 højt. */
export function candle(g: G, c: string) {
  line(g, INKY, 4, (q) => { q.moveTo(0, -48); q.lineTo(0, -60); });
  const p = box(-15, -48, 30, 98, 9); clay(g, p, c, -48, 50, 4);
  g.save(); g.clip(p); for (let y = -60; y < 60; y += 24) line(g, 'rgba(255,255,255,.75)', 8, (q) => { q.moveTo(-22, y + 16); q.lineTo(22, y); }); g.restore();
}
const INKY = '#5a4a55';
/** Lagkage, origo ved fadets bund; ca. 460 × 250. */
export function cake(g: G) {
  shadow(g, 0, 4, 270, 0.25);
  clay(g, oval(0, -8, 256, 30), '#cfe6f7', -38, 22, 6);
  clay(g, path((p) => { p.moveTo(-205, -196); p.lineTo(-205, -36); p.bezierCurveTo(-205, 8, 205, 8, 205, -36); p.lineTo(205, -196); p.closePath(); }), '#f7cf93', -196, 0, 0);
  g.save(); g.clip(path((p) => { p.moveTo(-205, -196); p.lineTo(-205, -36); p.bezierCurveTo(-205, 8, 205, 8, 205, -36); p.lineTo(205, -196); p.closePath(); }));
  for (const [y, c] of [[-78, '#ff8fa8'], [-122, '#fffaf0']] as const) line(g, c, 17, (q) => { q.moveTo(-215, y); q.bezierCurveTo(-180, y + 40, 180, y + 40, 215, y); });
  g.restore();
  clay(g, path((p) => {
    p.moveTo(-210, -198); p.lineTo(-210, -150);
    let x = -210; const d = [26, 44, 20, 52, 30, 40, 22, 48, 28, 38];
    for (const h of d) { p.bezierCurveTo(x, -150 + h, x + 42, -150 + h, x + 42, -142); x += 42; }
    p.lineTo(210, -198); p.closePath();
  }), '#ffb3cc', -198, -95, 6);
  clay(g, oval(0, -198, 210, 44), '#ffd0df', -242, -154, 5);
  for (const [x, y] of [[-172, -196], [-140, -174], [172, -196], [140, -174], [-60, -162], [60, -162], [0, -160]]) { g.save(); g.translate(x, y); g.scale(0.36, 0.36); food(g, 'jordbaer'); g.restore(); }
}

// ---- Tog ----
export function wheel(g: G, x: number, y: number, r: number, a: number) {
  g.save(); g.translate(x, y); g.rotate(a); const k = r / 29; g.scale(k, k);
  sprite(g, 'wheel', 66, 66, (q) => { clay(q, circle(0, 0, 29), '#5a4a63', -29, 29, 0); fill(q, circle(0, 0, 19), '#ffcb3a'); for (let i = 0; i < 4; i++) { q.rotate(TAU / 4); fill(q, box(-2.5, 0, 5, 18, 2), '#e09a1c'); } fill(q, circle(0, 0, 6.4), '#fff6e6'); });
  g.restore();
}
/** Lokomotiv, origo ved skinnerne midt under, ca. 250 bredt; snuden peger mod højre. */
export function loco(g: G, a: number, happy = false) {
  g.save(); g.translate(0, -110);
  sprite(g, 'loco' + happy, 320, 290, (q) => {
    q.translate(0, 110); shadow(q, 0, 4, 150);
    clay(q, box(62, -206, 34, 62, [6, 6, 4, 4]), '#5a4a63', -206, -144, 3); clay(q, box(52, -222, 54, 24, 10), '#ffcb3a', -222, -198, 3);
    clay(q, box(-30, -156, 152, 108, [22, 54, 54, 16]), '#e2504e', -156, -48, 7);
    clay(q, box(-124, -216, 112, 168, [18, 18, 8, 14]), '#3f9cf0', -216, -48, 7); clay(q, box(-138, -234, 140, 28, 14), '#ffcb3a', -234, -206, 4);
    fill(q, box(-104, -190, 72, 62, 14), '#d8f1fb'); fill(q, poly(-96, -132, -70, -186, -52, -186, -78, -132), 'rgba(255,255,255,.55)');
    clay(q, box(-130, -58, 262, 26, 10), '#5a4a63', -58, -32, 3);
    eyes(q, 74, -112, 48, 11, { blink: 0, happy }, true); mouth(q, 74, -88, 28, happy ? 0.7 : 0); cheeks(q, 74, -90, 76, 12);
  });
  g.restore();
  for (const x of [-84, 8, 88]) wheel(g, x, -26, 29, a);
}
/** Vogn med formhul. filled 0..1 = formens "ansigt" tændt. */
export function wagon(g: G, k: ShapeKey, color: string, a: number, near: boolean, hint: boolean) {
  g.save(); g.translate(0, -90);
  sprite(g, `wag${k}${color}${near}${hint}`, 270, 240, (g) => {
  g.translate(0, 90); shadow(g, 0, 4, 110); line(g, '#5a4a63', 10, (q) => { q.moveTo(96, -46); q.lineTo(124, -46); });
  clay(g, box(-98, -196, 196, 150, 24), color, -196, -46, 8);
  const r = 56 * (near ? 1.06 : 1);
  g.save(); g.translate(0, -122);
  fill(g, shapePath(k, r + 9), 'rgba(255,250,240,.9)');
  const p = shapePath(k, r); fill(g, p, hint ? mix(SHAPE_COLOR[k], '#3b2f4a', 0.45) : '#5a4a63');
  g.save(); g.clip(p); const q = new Path2D(); q.rect(-200, -200, 400, 400); q.addPath(p, new DOMMatrix([1, 0, 0, 1, 0, 9])); g.fillStyle = 'rgba(20,10,35,.35)'; g.fill(q, 'evenodd'); g.restore();
  g.restore();
  clay(g, box(-104, -58, 208, 22, 9), '#5a4a63', -58, -36, 3);
  });
  g.restore();
  for (const x of [-56, 56]) wheel(g, x, -26, 27, a);
}

export function cloud(g: G, s = 1, c = '#ffffff') {
  g.save(); g.scale(s, s);
  const p = path((q) => { for (const [x, y, r] of [[-52, 6, 30], [-20, -14, 38], [24, -10, 34], [56, 8, 26], [0, 14, 34]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU); } });
  fill(g, p, c); g.restore();
}
export function sun(g: G, t: number, happy = false) {
  const gl = g.createRadialGradient(0, 0, 30, 0, 0, 150); gl.addColorStop(0, 'rgba(255,224,120,.75)'); gl.addColorStop(1, 'rgba(255,224,120,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill();
  g.save(); g.rotate(t * 0.12); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); fill(g, path((p) => { p.moveTo(-11, -58); p.quadraticCurveTo(0, -92 - Math.sin(t * 2 + i * 2) * 5, 11, -58); }), '#ffd75e'); } g.restore();
  clay(g, circle(0, 0, 52), '#ffcf45', -52, 52, 5); cheeks(g, 0, 10, 58, 13, '#ff8a5e', 0.6); eyes(g, 0, -6, 38, 7.5, { blink: 0, happy }); mouth(g, 0, 8, 22, happy ? 0.7 : 0);
}
export function moon(g: G) {
  const gl = g.createRadialGradient(0, 0, 30, 0, 0, 140); gl.addColorStop(0, 'rgba(255,246,200,.5)'); gl.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 140, 0, TAU); g.fill();
  clay(g, circle(0, 0, 50), '#fff3c4', -50, 50, 5); for (const [x, y, r] of [[-20, -22, 8], [24, 22, 10], [28, -18, 5]]) fill(g, circle(x, y, r), 'rgba(214,190,120,.4)');
  eyes(g, 0, -2, 36, 7, { blink: 1 }); mouth(g, 0, 12, 18, 0); cheeks(g, 0, 10, 58, 12);
}
export function flower(g: G, kind: number, c: string, s = 1) {
  g.save(); g.scale(s, s);
  line(g, '#3f9e52', 5, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(4, -16, 0, -32); }); leaf(g, 1, -8, -0.4, 0.5, '#4fbf63'); g.save(); g.scale(-1, 1); leaf(g, 0, -13, -0.4, 0.45, '#4fbf63'); g.restore();
  g.translate(0, -38);
  if (kind % 3 === 0) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; fill(g, circle(Math.cos(a) * 11, Math.sin(a) * 11, 8.5), i % 2 ? c : light(c, 0.14)); } fill(g, circle(0, 0, 7.5), '#fff0a8'); }
  else if (kind % 3 === 1) { clay(g, path((p) => { p.moveTo(-14, -16); p.lineTo(-7, -7); p.lineTo(0, -19); p.lineTo(7, -7); p.lineTo(14, -16); p.bezierCurveTo(19, 13, -19, 13, -14, -16); }), c, -18, 10, 2); }
  else { for (let i = 0; i < 10; i++) { g.save(); g.rotate((i / 10) * TAU); fill(g, oval(0, -13, 4, 9), '#fffaf0'); g.restore(); } fill(g, circle(0, 0, 8), '#ffcb3a'); }
  g.restore();
}
export function butterfly(g: G, t: number, c: string) {
  const f = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65;
  for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); fill(g, oval(15, -9, 15, 13, -0.4), c); fill(g, oval(12, 10, 10, 9, 0.4), light(c, 0.35)); fill(g, circle(17, -9, 5), light(c, 0.6)); g.restore(); }
  fill(g, box(-3, -14, 6, 29, 3), '#5a4a63');
}
export function balloonRide(g: G) {
  line(g, '#8a6a4a', 3, (q) => { for (const x of [-17, 17]) { q.moveTo(x, 58); q.lineTo(x * 0.8, 88); } });
  clay(g, box(-19, 86, 38, 28, 7), '#c98a55', 86, 114, 3);
  const p = path((q) => { q.moveTo(-20, 62); q.bezierCurveTo(-96, 4, -66, -80, 0, -80); q.bezierCurveTo(66, -80, 96, 4, 20, 62); q.closePath(); });
  clay(g, p, PAL.red, -80, 62, 7);
  g.save(); g.clip(p); g.globalAlpha *= 0.92;
  fill(g, oval(0, -8, 47, 78), PAL.yellow); fill(g, oval(0, -8, 17, 78), PAL.red); g.restore();
  gloss(g, -34, -40, 8, 18, 0.45);
}
export function hand(g: G) {
  g.save(); g.rotate(-0.35);
  const p = path((q) => { q.moveTo(-9, 4); q.quadraticCurveTo(-10, -10, 0, -10); q.quadraticCurveTo(10, -10, 10, 4); q.lineTo(10, 40); q.bezierCurveTo(24, 34, 48, 40, 50, 56); q.bezierCurveTo(54, 92, 38, 112, 12, 112); q.bezierCurveTo(-18, 112, -28, 84, -42, 62); q.bezierCurveTo(-46, 48, -28, 44, -9, 64); q.closePath(); });
  g.shadowColor = 'rgba(46,31,71,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 6; fill(g, p, '#ffffff'); g.shadowColor = 'transparent'; g.strokeStyle = '#5a4a63'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(p); g.restore();
}
export { leaf };

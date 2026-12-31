import type { G } from '../engine/scene';
import { heartPath } from '../engine/particles';
import { TAU, dark, light } from '../engine/util';
import type { WordId } from '../words';
import { INK, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly } from './kit';
import { food, leaf, shapePath } from './things';

type P2 = [number, number];
const WHITE = '#eef2fd', KANT = '#bcc6e4', GULD = '#ffc531', VAND = '#5cbcf2', BLAD = '#4fbf63';
const two = (f: (s: number) => void) => { f(-1); f(1); };
/** Tynd farvet kant bag hvide ting, så de også kan ses på et hvidt kort. */
const kant = (g: G, p: Path2D, c = KANT, w = 4) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(p); };
const hvid = (g: G, p: Path2D, y0: number, y1: number, d?: number, c = WHITE) => { kant(g, p); clay(g, p, c, y0, y1, d); };
const inde = (g: G, p: Path2D, f: () => void) => { g.save(); g.clip(p); f(); g.restore(); };
const at = (g: G, x: number, y: number, r: number, s: number, f: () => void) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };
const kurve = (a: number, b: number, c: number, d: number, e: number, f: number, h: number, i: number) => (t: number): P2 => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [a * k[0] + c * k[1] + e * k[2] + h * k[3], b * k[0] + d * k[1] + f * k[2] + i * k[3]]; };
/** Blød pølse langs en kurve (ål, slange, hale, hals). w(t) er den halve tykkelse. */
const tube = (f: (t: number) => P2, w: (t: number) => number, n = 60) => path((p) => {
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = f(t), [a, b] = f(Math.max(0, t - 0.01)), [c, d] = f(Math.min(1, t + 0.01)), q = w(t) / (Math.hypot(c - a, d - b) || 1); L.push([x - (d - b) * q, y + (c - a) * q]); R.unshift([x + (d - b) * q, y - (c - a) * q]); }
  for (const [x, y] of [...L, ...R]) p.lineTo(x, y); p.closePath();
});
const glimt = (g: G, x: number, y: number, r: number, c = '#ffffff') => fill(g, path((p) => { p.moveTo(x, y - r); p.quadraticCurveTo(x, y, x + r, y); p.quadraticCurveTo(x, y, x, y + r); p.quadraticCurveTo(x, y, x - r, y); p.quadraticCurveTo(x, y, x, y - r); }), c);
const snude = (g: G, x: number, y: number, w: number) => line(g, INK, 2.6, (c) => { c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.4, y + w * 0.75, x, y); c.quadraticCurveTo(x + w * 0.4, y + w * 0.75, x + w, y); });
const boelger = (g: G, y: number, x0: number, x1: number, c: string, w = 4, n = 4) => line(g, c, w, (q) => { const d = (x1 - x0) / n; q.moveTo(x0, y); for (let i = 0; i < n; i++) q.quadraticCurveTo(x0 + d * (i + 0.5), y + (i % 2 ? 6 : -6), x0 + d * (i + 1), y); });
/** Bølget krans uden overlap (manke). */
const krans = (n: number, R: number, k: number, d = 0) => path((p) => { const f = Math.PI / 2 - Math.acos((R * Math.sin(Math.PI / n)) / k) + Math.PI / n; for (let i = 0; i < n; i++) { const a = ((i + d) / n) * TAU; p.arc(Math.cos(a) * R, Math.sin(a) * R, k, a - f, a + f); } p.closePath(); });
const damp = (g: G, x: number, y: number, h: number) => line(g, 'rgba(176,188,220,.75)', 4.5, (c) => { c.moveTo(x, y); c.bezierCurveTo(x - 9, y - h * 0.35, x + 9, y - h * 0.6, x, y - h); });
const spand = (g: G, x: number, y: number, c: string, s = 1) => at(g, x, y, 0, s, () => {
  line(g, '#8f8aa8', 3.6, (q) => q.ellipse(0, -18, 24, 25, 0, Math.PI, TAU));
  clay(g, path((p) => { p.moveTo(-27, -18); p.lineTo(-20, 22); p.quadraticCurveTo(0, 32, 20, 22); p.lineTo(27, -18); }), c, -18, 28, 4);
  clay(g, oval(0, -18, 28, 9), light(c, 0.35), -27, -9, 1.5); fill(g, oval(0, -17.5, 22, 6), dark(c, 0.42)); fill(g, circle(-25, -16, 3.4), '#fffaf0'); fill(g, circle(25, -16, 3.4), '#fffaf0');
});
const svamp = (g: G, x: number, y: number, s: number, c: string, r = 0) => at(g, x, y, r, s, () => {
  clay(g, path((p) => { p.moveTo(-10, -30); p.quadraticCurveTo(-8, -8, -15, 0); p.quadraticCurveTo(0, 7, 15, 0); p.quadraticCurveTo(8, -8, 10, -30); }), '#fbe6c8', -30, 4, 3);
  const h = path((p) => { p.moveTo(-37, -28); p.bezierCurveTo(-38, -74, 38, -74, 37, -28); p.quadraticCurveTo(0, -15, -37, -28); }); clay(g, h, c, -63, -21, 5);
  inde(g, h, () => { for (const [a, b, q] of [[-2, -51, 8], [-22, -37, 6.5], [20, -40, 7], [2, -28, 4.5]]) fill(g, oval(a, b, q, q * 0.86), '#fffaf0'); });
});
const ballon = (g: G, x: number, y: number, r: number, c: string) => { clay(g, poly(x - 5, y + r * 1.27, x + 5, y + r * 1.27, x, y + r * 1.05), c, y + r, y + r * 1.27, 0); clay(g, path((p) => { p.moveTo(x, y + r * 1.15); p.bezierCurveTo(x - r * 1.35, y + r * 0.3, x - r * 1.1, y - r, x, y - r); p.bezierCurveTo(x + r * 1.1, y - r, x + r * 1.35, y + r * 0.3, x, y + r * 1.15); }), c, y - r, y + r * 1.15, r * 0.13); gloss(g, x - r * 0.4, y - r * 0.42, r * 0.17, r * 0.31, 0.5, 0.6); };
const flamme = (g: G, x: number, y: number, s: number, c: string) => fill(g, path((p) => { p.moveTo(x, y); p.bezierCurveTo(x - 30 * s, y - 2 * s, x - 26 * s, y - 34 * s, x - 13 * s, y - 46 * s); p.bezierCurveTo(x - 12 * s, y - 38 * s, x - 8 * s, y - 35 * s, x - 5 * s, y - 35 * s); p.bezierCurveTo(x - 9 * s, y - 52 * s, x, y - 66 * s, x + 9 * s, y - 74 * s); p.bezierCurveTo(x + 5 * s, y - 54 * s, x + 32 * s, y - 38 * s, x + 26 * s, y - 16 * s); p.quadraticCurveTo(x + 22 * s, y, x, y); }), c);

/** Hvert ord: finjustering (dx, dy, skala) og tegning. */
const I: Record<WordId, [number, number, number, (g: G) => void]> = {
  // -at
  kat: [0.1, -0.4, 0.93, (g) => {
    two((s) => { const o = path((p) => { p.moveTo(s * 6, -26); p.lineTo(s * 33, -51); p.quadraticCurveTo(s * 43, -58, s * 45, -45); p.lineTo(s * 48, -4); }); clay(g, o, '#ffa552', -54, 4, 4); fill(g, path((p) => { p.moveTo(s * 20, -28); p.lineTo(s * 36, -43); p.quadraticCurveTo(s * 41, -28, s * 43, -10); }), '#ff9db0'); });
    const h = path((p) => { p.moveTo(0, -38); p.bezierCurveTo(32, -38, 53, -18, 53, 12); p.bezierCurveTo(53, 40, 28, 53, 0, 53); p.bezierCurveTo(-28, 53, -53, 40, -53, 12); p.bezierCurveTo(-53, -18, -32, -38, 0, -38); }); clay(g, h, '#ffa552', -38, 53, 6);
    inde(g, h, () => { for (const x of [-14, 0, 14]) line(g, '#e07b2c', 6.5, (c) => { c.moveTo(x, -42); c.lineTo(x * 0.8, -20 + Math.abs(x) * -0.25); }); two((s) => { for (const y of [4, 16]) line(g, '#e07b2c', 5, (c) => { c.moveTo(s * 56, y); c.lineTo(s * 43, y + 1); }); }); });
    fill(g, oval(-11, 26, 15, 12), '#fff1dc'); fill(g, oval(11, 26, 15, 12), '#fff1dc'); fill(g, oval(0, 34, 12, 9), '#fff1dc');
    eyes(g, 0, 3, 50, 9.5); fill(g, path((p) => { p.moveTo(-7, 15); p.lineTo(7, 15); p.quadraticCurveTo(0, 26, -7, 15); }), '#ff7f8f'); snude(g, 0, 24, 11);
    two((s) => { for (const y of [-3, 5]) line(g, 'rgba(59,47,74,.4)', 2.4, (c) => { c.moveTo(s * 28, 22 + y * 0.5); c.lineTo(s * 57, 20 + y * 1.5); }); });
  }],
  hat: [0.1, 0.8, 1, (g) => {
    const c = '#3d63b8'; clay(g, oval(0, 34, 54, 16), c, 18, 50, 5); fill(g, oval(0, 29, 37, 9), dark(c, 0.3));
    const k = path((p) => { p.moveTo(-38, -42); p.quadraticCurveTo(-27, -8, -32, 27); p.quadraticCurveTo(0, 41, 32, 27); p.quadraticCurveTo(27, -8, 38, -42); }); clay(g, k, c, -42, 36, 6);
    inde(g, k, () => { line(g, '#ff6258', 17, (q) => { q.moveTo(-42, 15); q.quadraticCurveTo(0, 32, 42, 15); }); line(g, 'rgba(255,255,255,.28)', 9, (q) => { q.moveTo(-23, -40); q.quadraticCurveTo(-15, -10, -19, 40); }); });
    clay(g, box(-10, 13, 20, 20, 5), GULD, 13, 33, 2); fill(g, box(-4.5, 18.5, 9, 9, 2), '#ff6258');
    clay(g, oval(0, -42, 38, 11), light(c, 0.22), -53, -31, 2);
  }],
  skat: [0.1, -0.8, 1, (g) => {
    const c = '#a9653c';
    clay(g, path((p) => { p.moveTo(-50, -8); p.lineTo(-46, -34); p.quadraticCurveTo(-42, -52, -22, -52); p.lineTo(22, -52); p.quadraticCurveTo(42, -52, 46, -34); p.lineTo(50, -8); }), c, -52, -8, 5);
    fill(g, path((p) => { p.moveTo(-41, -6); p.lineTo(-38, -30); p.quadraticCurveTo(-34, -42, -20, -42); p.lineTo(20, -42); p.quadraticCurveTo(34, -42, 38, -30); p.lineTo(41, -6); }), '#5b3428');
    clay(g, path((p) => { p.moveTo(-44, 10); p.quadraticCurveTo(-40, -14, -18, -20); p.quadraticCurveTo(2, -34, 20, -20); p.quadraticCurveTo(42, -14, 44, 10); }), GULD, -28, 8, 3);
    for (const [x, y, r] of [[-24, -14, 10], [2, -21, 11], [27, -12, 10], [-6, -4, 9]]) { clay(g, circle(x, y, r), '#ffd75e', y - r, y + r, 2); line(g, '#e09a1c', 2, (q) => q.arc(x, y, r * 0.58, 0, TAU)); }
    clay(g, poly(6, -8, 13, -14, 21, -8, 13.5, 3), '#ff5d7c', -14, 3, 1); clay(g, circle(-36, -1, 6.5), '#4aa9f5', -8, 5, 1);
    clay(g, box(-52, 2, 104, 50, [6, 6, 13, 13]), c, 2, 52, 6);
    line(g, 'rgba(70,35,30,.28)', 2.5, (q) => { q.moveTo(-50, 19); q.lineTo(50, 19); q.moveTo(-50, 36); q.lineTo(50, 36); });
    two((s) => { clay(g, box(s * 36 - 6, 1, 12, 52, 4), GULD, 1, 53, 2); }); clay(g, box(-53, -1, 106, 9, 4), GULD, -1, 8, 2); clay(g, box(-12, 1, 24, 25, 7), '#ffd75e', 1, 26, 3); fill(g, circle(0, 11, 4), INK); fill(g, box(-2, 11, 4, 9, 2), INK);
    glimt(g, 40, -34, 11, '#fff6c9'); glimt(g, -14, -36, 8, '#fff6c9');
  }],
  nat: [0.1, 0.1, 1, (g) => {
    const p = box(-53, -53, 106, 106, 28); clay(g, p, '#35398f', -53, 53, 0);
    inde(g, p, () => {
      const gr = g.createLinearGradient(0, -53, 0, 40); gr.addColorStop(0, '#1f2263'); gr.addColorStop(1, '#6a5fc4'); g.fillStyle = gr; g.fillRect(-53, -53, 106, 106);
      for (const [x, y, r] of [[-32, -31, 10], [-8, -36, 6.5], [-21, -10, 6.5], [6, -14, 8], [38, -3, 6]]) at(g, x, y, 0.2, 1, () => fill(g, shapePath('stjerne', r), '#ffe78a'));
      for (const [x, y] of [[-20, -42], [-5, -22], [11, -40], [-38, -14], [22, -4]]) fill(g, circle(x, y, 1.7), '#fff');
      at(g, 31, -30, -0.35, 1, () => fill(g, shapePath('maane', 15), '#fff3b8'));
      fill(g, path((q) => { q.moveTo(-60, 60); q.lineTo(-60, 22); q.quadraticCurveTo(-30, 2, 0, 20); q.quadraticCurveTo(34, 0, 60, 18); q.lineTo(60, 60); }), '#33408f');
      for (const [x, y, s] of [[-38, 22, 1], [-24, 25, 0.72], [42, 24, 0.9]]) fill(g, poly(x - 9 * s, y, x, y - 28 * s, x + 9 * s, y), '#1f2a66');
      fill(g, box(2, 8, 25, 20, 2), '#1d2459'); fill(g, poly(-2, 9, 14, -5, 31, 9), '#151a47'); fill(g, box(10, 14, 9, 9, 2), '#ffd75e');
      fill(g, path((q) => { q.moveTo(-60, 60); q.lineTo(-60, 34); q.quadraticCurveTo(0, 14, 60, 34); q.lineTo(60, 60); }), '#253070');
    });
    g.strokeStyle = '#8f86d8'; g.lineWidth = 6; g.stroke(box(-51, -51, 102, 102, 26));
  }],
  // -us
  hus: [-0.2, -2.4, 0.98, (g) => {
    clay(g, box(21, -50, 15, 34, 3), '#c65b45', -50, -16, 2); clay(g, box(18, -54, 21, 9, 3), '#8d4a45', -54, -45, 1);
    clay(g, box(-40, -14, 80, 66, 5), '#ffdc8c', -14, 52, 5);
    clay(g, path((p) => { p.moveTo(-6, -50); p.quadraticCurveTo(0, -55, 6, -50); p.lineTo(53, -10); p.quadraticCurveTo(57, -3, 48, -2); p.lineTo(-48, -2); p.quadraticCurveTo(-57, -3, -53, -10); }), '#ec5148', -54, -2, 5);
    clay(g, box(-12, 15, 24, 37, [12, 12, 2, 2]), '#3f8fe0', 15, 52, 3); fill(g, circle(6, 35, 2.8), GULD);
    two((s) => { const v = box(s * 26 - 9, 11, 18, 19, 4); fill(g, v, '#fffaf0'); fill(g, box(s * 26 - 6.5, 13.5, 13, 14, 2), '#8fd4f7'); line(g, '#fffaf0', 2.4, (c) => { c.moveTo(s * 26, 13); c.lineTo(s * 26, 28); c.moveTo(s * 26 - 7, 20.5); c.lineTo(s * 26 + 7, 20.5); }); });
    clay(g, circle(0, -26, 9.5), '#fffaf0', -36, -16, 1.5); fill(g, circle(0, -26, 6.5), '#8fd4f7');
    line(g, BLAD, 7, (c) => { c.moveTo(-50, 53); c.lineTo(50, 53); });
  }],
  mus: [0.9, -3.1, 0.89, (g) => {
    const c = '#b3a6c4';
    line(g, '#f2a0b0', 6, (q) => { q.moveTo(34, 34); q.bezierCurveTo(66, 40, 60, 4, 44, 0); q.bezierCurveTo(28, -4, 34, -28, 52, -30); });
    clay(g, circle(8, -26, 17), dark(c, 0.12), -43, -9, 3);
    clay(g, path((p) => { p.moveTo(-54, 24); p.bezierCurveTo(-44, -2, -20, -24, 6, -22); p.bezierCurveTo(38, -20, 52, 42, 26, 44); p.lineTo(-34, 44); p.bezierCurveTo(-48, 44, -60, 36, -54, 24); }), c, -22, 44, 6);
    clay(g, circle(-14, -24, 22), c, -46, -2, 4); fill(g, circle(-13, -22, 14.5), '#ffb3bd');
    for (const x of [-26, 14]) clay(g, oval(x, 45, 13, 6), '#f2a0b0', 39, 51, 1.5);
    eyes(g, -26, 14, 0.5, 7); clay(g, circle(-54, 25, 7), '#ff7f98', 18, 32, 1.5); cheeks(g, -20, 30, 1, 9);
    line(g, INK, 2.5, (q) => { q.moveTo(-46, 35); q.quadraticCurveTo(-38, 40, -32, 34); });
    for (const [a, b] of [[-26, 20], [-20, 28], [-26, 36]]) line(g, 'rgba(59,47,74,.45)', 2, (q) => { q.moveTo(-40, 27); q.lineTo(a, b); });
  }],
  bus: [-0.3, -5.3, 0.97, (g) => {
    const p = box(-55, -36, 110, 70, [16, 20, 10, 10]); clay(g, p, '#ffc02e', -36, 34, 5); inde(g, p, () => fill(g, box(-60, 12, 120, 9, 0), '#e9503f'));
    for (const x of [-48, -23]) fill(g, box(x, -26, 21, 25, 5), '#c8ecfb'); fill(g, path((q) => q.roundRect(32, -26, 23, 27, [5, 14, 2, 5])), '#c8ecfb');
    for (const [x, c, h] of [[-38, '#fbd2b0', '#8a5a3b'], [-12, '#c98a5a', INK]] as const) { fill(g, circle(x, -9, 7.5), c); fill(g, path((q) => q.arc(x, -10, 8, Math.PI, TAU)), h); fill(g, box(x - 9, -1, 18, 5, 0), '#ffc02e'); }
    fill(g, box(4, -26, 23, 56, 5), '#e79a1c'); for (const x of [6.5, 16.5]) fill(g, box(x, -23, 8, 49, 3), '#c8ecfb');
    for (const x of [-32, 36]) { fill(g, path((q) => q.arc(x, 34, 17, Math.PI, TAU)), '#8a5a1c'); clay(g, circle(x, 35, 14), '#4d4260', 21, 49, 3); fill(g, circle(x, 35, 6), '#e6e3f2'); }
    fill(g, oval(52, 10, 4, 6), '#fff6c9'); line(g, 'rgba(255,255,255,.7)', 4, (c) => { c.moveTo(-40, -31); c.lineTo(30, -31); });
  }],
  // -is
  is: [-0.3, 1.1, 1, (g) => {
    const v = path((p) => { p.moveTo(-27, 0); p.lineTo(-4, 52); p.quadraticCurveTo(0, 59, 4, 52); p.lineTo(27, 0); }); clay(g, v, '#f3b25d', 0, 57, 4);
    inde(g, v, () => line(g, 'rgba(160,90,35,.45)', 2.6, (c) => { for (let i = -60; i < 80; i += 12) { c.moveTo(i, -4); c.lineTo(i + 36, 60); c.moveTo(i, -4); c.lineTo(i - 36, 60); } }));
    const k = (x: number, y: number, c: string, r = 23) => clay(g, path((p) => { p.moveTo(x - r - 2, y + 9); p.bezierCurveTo(x - r - 3, y - r * 1.25, x + r + 3, y - r * 1.25, x + r + 2, y + 9); p.quadraticCurveTo(x + r + 2, y + 17, x + r * 0.72, y + 14); p.quadraticCurveTo(x + r * 0.45, y + 22, x + r * 0.12, y + 15); p.quadraticCurveTo(x - r * 0.15, y + 21, x - r * 0.42, y + 14); p.quadraticCurveTo(x - r * 0.7, y + 20, x - r - 2, y + 9); }), c, y - 24, y + 19, 4);
    k(18, -11, '#ffe58f'); k(-17, -11, '#ff8fb0'); k(0, -33, '#8d5a43', 24);
    for (const [x, y, r, c] of [[-12, -44, 0.5, '#ff6258'], [5, -49, -0.4, '#ffcb3a'], [14, -36, 0.9, '#6cc4ef'], [-1, -37, 1.7, '#fffaf0'], [-15, -30, 0.1, '#4fbf63'], [5, -27, 0.4, '#ff8fba']] as const) at(g, x, y, r, 1, () => fill(g, box(-4.5, -1.8, 9, 3.6, 1.8), c));
    gloss(g, -32, -14, 3.5, 6, 0.4);
  }],
  gris: [0.1, 0.8, 1, (g) => {
    two((s) => clay(g, path((p) => { p.moveTo(s * 10, -34); p.quadraticCurveTo(s * 40, -64, s * 50, -44); p.quadraticCurveTo(s * 56, -26, s * 46, -6); }), '#f58fa3', -54, -8, 4));
    clay(g, oval(0, 5, 53, 46), '#ffabba', -41, 51, 6); two((s) => fill(g, path((p) => { p.moveTo(s * 22, -38); p.quadraticCurveTo(s * 42, -48, s * 46, -36); p.quadraticCurveTo(s * 44, -18, s * 34, -14); p.quadraticCurveTo(s * 34, -30, s * 22, -38); }), '#ef7f96'));
    cheeks(g, 0, 20, 78, 14); eyes(g, 0, -7, 52, 8.5); clay(g, oval(0, 14, 23, 17), '#f58fa3', -3, 31, 3); two((s) => fill(g, oval(s * 8, 14, 4, 6.5), '#b1506a')); mouth(g, 0, 37, 20, 0);
  }],
  // -and
  and: [-1.7, 2.6, 0.92, (g) => {
    for (const x of [-14, 10]) { line(g, '#f58a26', 6, (c) => { c.moveTo(x, 34); c.lineTo(x, 49); }); fill(g, path((p) => { p.moveTo(x - 5, 45); p.quadraticCurveTo(x + 14, 45, x + 18, 52); p.quadraticCurveTo(x + 12, 52, x + 11, 55); p.quadraticCurveTo(x + 6, 52, x + 3, 55); p.quadraticCurveTo(x - 2, 52, x - 6, 54); }), '#f58a26'); }
    clay(g, path((p) => { p.moveTo(-54, -10); p.quadraticCurveTo(-42, 2, -28, 0); p.quadraticCurveTo(-10, -4, -2, -18); p.lineTo(34, -18); p.bezierCurveTo(48, 16, 28, 42, -2, 42); p.bezierCurveTo(-36, 42, -54, 18, -54, -10); }), '#ffd23f', -18, 42, 6);
    line(g, '#e6a412', 4, (c) => { c.moveTo(2, -50); c.quadraticCurveTo(-2, -58, -9, -57); c.moveTo(7, -51); c.quadraticCurveTo(5, -58, 0, -61); });
    clay(g, circle(10, -30, 23), '#ffd23f', -53, -7, 5); fill(g, oval(12, -10, 19, 9), '#ffd23f');
    clay(g, path((p) => { p.moveTo(26, -25); p.quadraticCurveTo(38, -18, 50, -20); p.quadraticCurveTo(52, -14, 40, -12); p.quadraticCurveTo(28, -11, 24, -16); }), '#e67316', -26, -10, 1); clay(g, path((p) => { p.moveTo(26, -38); p.quadraticCurveTo(34, -40, 40, -31); p.quadraticCurveTo(46, -26, 56, -28); p.quadraticCurveTo(60, -21, 50, -18); p.quadraticCurveTo(34, -15, 25, -21); }), '#ff8f2e', -38, -17, 2.5); fill(g, oval(37, -29, 2.2, 1.5, 0.6), '#b9560f');
    clay(g, path((p) => { p.moveTo(12, 6); p.bezierCurveTo(10, 32, -26, 34, -38, 10); p.bezierCurveTo(-24, 12, -22, -4, 12, 6); }), '#f5b81f', 2, 30, 3);
    eyes(g, 15, -35, 0.5, 6.5); cheeks(g, 12, -19, 1, 9, '#ff8a5e', 0.6);
  }],
  mand: [0.1, -4.2, 1, (g) => {
    clay(g, path((p) => { p.moveTo(-50, 54); p.bezierCurveTo(-50, 32, -30, 28, 0, 28); p.bezierCurveTo(30, 28, 50, 32, 50, 54); }), '#3f8fe0', 28, 54, 4); fill(g, poly(-15, 28, 0, 46, 15, 28), '#fffaf0'); fill(g, poly(-5, 38, 5, 38, 7, 55, -7, 55), '#e9503f');
    two((s) => clay(g, circle(s * 35, -8, 9), '#f6c199', -17, 1, 2)); clay(g, box(-34, -46, 68, 82, 33), '#fbd2b0', -46, 36, 5);
    clay(g, path((p) => { p.moveTo(-36, -10); p.bezierCurveTo(-44, -60, 44, -62, 36, -10); p.quadraticCurveTo(32, -26, 26, -31); p.quadraticCurveTo(0, -24, -18, -36); p.quadraticCurveTo(-31, -28, -36, -10); }), '#6b4430', -54, -12, 4);
    two((s) => line(g, '#6b4430', 5, (c) => { c.moveTo(s * 9, -20); c.quadraticCurveTo(s * 16, -25, s * 24, -20); })); eyes(g, 0, -9, 32, 6); clay(g, oval(0, 3, 9, 8), '#f3b58b', -5, 11, 2);
    fill(g, oval(0, 23, 8, 6), '#c24a5a');
    clay(g, path((p) => { p.moveTo(0, 9); p.bezierCurveTo(8, 4, 20, 8, 25, 14); p.quadraticCurveTo(32, 20, 40, 12); p.bezierCurveTo(38, 28, 14, 30, 0, 19); p.bezierCurveTo(-14, 30, -38, 28, -40, 12); p.quadraticCurveTo(-32, 20, -25, 14); p.bezierCurveTo(-20, 8, -8, 4, 0, 9); }), '#6b4430', 6, 28, 3);
  }],
  tand: [-1.1, 0.7, 1, (g) => {
    hvid(g, path((p) => { p.moveTo(0, -42); p.bezierCurveTo(20, -58, 50, -52, 47, -18); p.bezierCurveTo(45, 6, 36, 16, 33, 38); p.bezierCurveTo(30, 58, 15, 58, 12, 38); p.bezierCurveTo(10, 22, -10, 22, -12, 38); p.bezierCurveTo(-15, 58, -30, 58, -33, 38); p.bezierCurveTo(-36, 16, -45, 6, -47, -18); p.bezierCurveTo(-50, -52, -20, -58, 0, -42); }), -52, 54, 7);
    gloss(g, -31, -28, 6, 13, 0.35, 0.95); eyes(g, 0, -12, 34, 7.5); cheeks(g, 0, 2, 58, 11); mouth(g, 0, 0, 20, 0.6); glimt(g, 41, -42, 13, '#8fd8ff');
  }],
  vand: [0.1, 1.8, 0.96, (g) => {
    const gl = path((p) => { p.moveTo(-37, -50); p.lineTo(-28, 44); p.quadraticCurveTo(-27, 52, -18, 52); p.lineTo(18, 52); p.quadraticCurveTo(27, 52, 28, 44); p.lineTo(37, -50); p.closePath(); });
    kant(g, gl, '#8db9dc', 6); fill(g, gl, '#e9f6fd');
    inde(g, gl, () => { const gr = g.createLinearGradient(0, -24, 0, 46); gr.addColorStop(0, '#6ecbf8'); gr.addColorStop(1, '#2f8fe2'); g.fillStyle = gr; g.fillRect(-40, -22, 80, 68); fill(g, oval(0, 46, 27, 5), '#2f8fe2'); fill(g, oval(0, -22, 33, 7), '#a9e3fd'); for (const [x, y, r] of [[8, 18, 4], [15, 2, 3], [-4, 32, 3], [2, -4, 2.5]]) fill(g, circle(x, y, r), 'rgba(255,255,255,.6)'); });
    line(g, 'rgba(255,255,255,.85)', 6, (c) => { c.moveTo(-26, -36); c.lineTo(-20, 28); }); line(g, '#8db9dc', 3, (c) => c.ellipse(0, -50, 37, 6, 0, 0, TAU));
  }],
  // -ol, -og, -ane
  sol: [0.1, 0.1, 0.97, (g) => {
    for (let i = 0; i < 12; i++) at(g, 0, 0, (i / 12) * TAU, 1, () => fill(g, path((p) => { p.moveTo(-9, -36); p.quadraticCurveTo(-3, -46, 0, i % 2 ? -51 : -56); p.quadraticCurveTo(3, -46, 9, -36); }), i % 2 ? '#ffb52e' : '#ff9f2e'));
    clay(g, circle(0, 0, 38), '#ffcf3f', -38, 38, 5); cheeks(g, 0, 9, 46, 11, '#ff7a4e', 0.6); eyes(g, 0, -5, 30, 6.5); mouth(g, 0, 7, 20, 0.6);
  }],
  stol: [0.1, 0.3, 1, (g) => {
    const c = '#e58a45'; two((s) => clay(g, box(s * 27 - 5, 18, 10, 30, 4), dark(c, 0.3), 18, 48, 1));
    two((s) => clay(g, box(s * 32 - 6, -54, 12, 68, 6), c, -54, 14, 3)); clay(g, box(-32, -48, 64, 18, 7), c, -48, -30, 3); clay(g, box(-30, -21, 60, 11, 5), c, -21, -10, 2);
    two((s) => clay(g, box(s * 38 - 6, 20, 12, 34, 5), c, 20, 54, 2));
    clay(g, path((p) => { p.moveTo(-33, 2); p.lineTo(33, 2); p.quadraticCurveTo(46, 16, 47, 20); p.lineTo(-47, 20); p.quadraticCurveTo(-46, 16, -33, 2); }), light(c, 0.24), 2, 20, 1); clay(g, box(-48, 17, 96, 11, 5), c, 17, 28, 2);
  }],
  tog: [0.5, -0.2, 0.94, (g) => {
    for (const [x, y, r, a] of [[20, -42, 9, 1], [6, -49, 7, 0.9], [-7, -52, 5, 0.8]]) { fill(g, circle(x, y, r), `rgba(196,204,228,${a})`); fill(g, circle(x - 1.5, y - 2, r * 0.7), '#eef2fd'); }
    line(g, '#8f8aa8', 5, (c) => { c.moveTo(-54, 52); c.lineTo(54, 52); }); clay(g, box(24, -32, 15, 26, 3), '#4d4260', -32, -6, 2); clay(g, box(20, -37, 23, 10, 4), GULD, -37, -27, 1.5);
    clay(g, box(-12, -12, 64, 44, [8, 22, 22, 6]), '#e9503f', -12, 32, 5); clay(g, box(-52, -38, 45, 70, [6, 6, 4, 6]), '#3f8fe0', -38, 32, 4); clay(g, box(-57, -45, 55, 12, 6), GULD, -45, -33, 2);
    fill(g, box(-43, -27, 27, 25, 5), '#d8f1fb'); fill(g, box(-54, 24, 107, 9, 4), '#4d4260'); fill(g, poly(46, 28, 58, 45, 42, 45), '#4d4260');
    for (const [x, r] of [[-34, 15], [4, 12], [32, 12]]) { clay(g, circle(x, 50 - r, r), '#4d4260', 50 - r * 2, 50, 2); fill(g, circle(x, 50 - r, r * 0.6), GULD); fill(g, circle(x, 50 - r, r * 0.25), '#fffaf0'); }
    line(g, '#b9b3cc', 4.5, (c) => { c.moveTo(-34, 35); c.lineTo(32, 38); }); fill(g, circle(48, 0, 6), '#fff6c9'); line(g, 'rgba(255,255,255,.55)', 5, (c) => { c.moveTo(4, -5); c.lineTo(16, -5); });
  }],
  bog: [0.1, 0.7, 1, (g) => {
    clay(g, box(-54, -32, 108, 72, 8), '#e9503f', -32, 40, 4);
    two((s) => { clay(g, path((p) => { p.moveTo(0, -30); p.bezierCurveTo(s * 12, -44, s * 34, -44, s * 49, -38); p.lineTo(s * 49, 30); p.bezierCurveTo(s * 34, 24, s * 12, 24, 0, 36); }), '#fff3dc', -42, 36, 3); fill(g, path((p) => { p.moveTo(0, -30); p.quadraticCurveTo(s * 5, -36, s * 10, -38); p.lineTo(s * 9, 28); p.quadraticCurveTo(s * 4, 30, 0, 36); }), 'rgba(120,80,60,.16)'); });
    const b = path((p) => { p.moveTo(-42, -30); p.bezierCurveTo(-32, -34, -20, -33, -11, -28); p.lineTo(-11, 4); p.bezierCurveTo(-20, -1, -32, -1, -42, 2); p.closePath(); }); fill(g, b, '#a9dff7'); inde(g, b, () => { fill(g, circle(-19, -21, 6), GULD); fill(g, oval(-34, 4, 20, 13), BLAD); fill(g, oval(-12, 6, 16, 11), '#7ad07f'); });
    for (const [y, w] of [[11, 30], [19, 22]]) line(g, '#a69db8', 3.6, (c) => { c.moveTo(-42, y + 1); c.quadraticCurveTo(-42 + w / 2, y - 3, -42 + w, y); });
    for (const [y, w] of [[-28, 30], [-19, 30], [-10, 24], [-1, 30], [8, 27], [17, 16]]) line(g, '#a69db8', 3.6, (c) => { c.moveTo(12, y); c.quadraticCurveTo(12 + w / 2, y - 5, 12 + w, y); });
  }],
  hane: [-2.8, 2, 0.91, (g) => {
    for (const [c, a, b, d, e] of [['#2f6fd0', 60, -46, 55, -8], ['#2f9e8a', 58, -28, 52, 8], ['#4fbf63', 50, -10, 46, 20]] as const) line(g, c, 12, (q) => { q.moveTo(16, 14); q.quadraticCurveTo(a - 30, b, a - 12, b + 3); q.quadraticCurveTo(a, b + 6, d - 2, e); });
    line(g, '#f58a26', 5, (c) => { for (const x of [-8, 12]) { c.moveTo(x, 34); c.lineTo(x, 50); c.moveTo(x - 10, 53); c.lineTo(x, 49); c.lineTo(x + 8, 53); } });
    for (const [x, y, r] of [[-34, -44, 7], [-23, -50, 8.5], [-12, -44, 7]]) clay(g, circle(x, y, r), '#e2404a', y - r, y + r, 1.5);
    clay(g, path((p) => { p.moveTo(-40, -30); p.bezierCurveTo(-38, -48, -8, -48, -6, -28); p.bezierCurveTo(0, -4, 20, -6, 34, 2); p.bezierCurveTo(38, 30, 18, 42, 0, 42); p.bezierCurveTo(-26, 42, -42, 20, -40, -30); }), '#d97a3a', -44, 42, 5);
    fill(g, path((p) => { p.moveTo(-40, -30); p.bezierCurveTo(-38, -46, -8, -46, -6, -28); p.lineTo(2, -2); p.lineTo(-7, -4); p.lineTo(-9, 7); p.lineTo(-18, 0); p.lineTo(-24, 9); p.lineTo(-29, -1); p.lineTo(-38, 3); p.closePath(); }), '#ffc64a');
    clay(g, path((p) => { p.moveTo(26, 10); p.bezierCurveTo(24, 32, -4, 34, -12, 12); p.quadraticCurveTo(6, 14, 26, 10); }), '#a94f2c', 8, 30, 3);
    fill(g, poly(-39, -36, -57, -34, -39, -29), '#ff9a3d'); fill(g, poly(-39, -28, -53, -23, -38, -23), '#e07b22'); clay(g, oval(-35, -13, 6, 10), '#e2404a', -23, -3, 1.5); eyes(g, -27, -33, 0.5, 5);
  }],
  svane: [-0.9, 0.7, 0.95, (g) => {
    const hals = kurve(-18, 26, -62, 14, 2, -30, -24, -44), n = tube(hals, (t) => 11.5 - t * 3.6), h = path((p) => { p.moveTo(-16, -44); p.bezierCurveTo(-16, -58, -36, -58, -41, -44); p.quadraticCurveTo(-42, -34, -32, -34); p.quadraticCurveTo(-18, -34, -16, -44); });
    const krop = path((p) => { p.moveTo(-34, 20); p.bezierCurveTo(-22, 0, -4, -8, 12, -30); p.quadraticCurveTo(20, -26, 21, -18); p.quadraticCurveTo(28, -28, 38, -31); p.quadraticCurveTo(43, -22, 40, -14); p.quadraticCurveTo(48, -18, 56, -16); p.bezierCurveTo(58, 26, 36, 42, 4, 42); p.bezierCurveTo(-26, 42, -40, 36, -34, 20); });
    kant(g, krop); clay(g, krop, WHITE, -30, 42, 6); line(g, '#c3cde8', 3.5, (c) => { c.moveTo(-8, 14); c.bezierCurveTo(8, 28, 32, 22, 42, -2); c.moveTo(2, 5); c.bezierCurveTo(14, 14, 26, 8, 32, -8); });
    kant(g, n); kant(g, h); clay(g, n, WHITE, -50, 60, 2.5); clay(g, h, WHITE, -55, -34, 1.5); fill(g, tube((t) => hals(0.82 + t * 0.18), () => 6.4), WHITE);
    clay(g, path((p) => { p.moveTo(-37, -48); p.quadraticCurveTo(-48, -42, -56, -28); p.quadraticCurveTo(-46, -28, -34, -35); }), '#ff7f2e', -48, -28, 2); fill(g, path((p) => { p.moveTo(-31, -46); p.lineTo(-38, -51); p.quadraticCurveTo(-46, -46, -46, -41); p.quadraticCurveTo(-40, -44, -37, -34); p.lineTo(-33, -35); }), INK); eyes(g, -28, -46, 0.5, 3.4);
    clay(g, path((p) => { p.moveTo(-55, 36); for (let i = 0; i < 5; i++) p.quadraticCurveTo(-44 + i * 22, i % 2 ? 42 : 30, -33 + i * 22, 36); p.bezierCurveTo(48, 56, -48, 56, -55, 36); }), VAND, 32, 52, 2); line(g, 'rgba(255,255,255,.7)', 3, (c) => { c.moveTo(-22, 45); c.lineTo(-4, 45); c.moveTo(10, 47); c.lineTo(20, 47); });
  }],
  // -est
  hest: [-1, -0.3, 0.96, (g) => {
    const c = '#a5683f', m = '#4a2f2a';
    clay(g, path((p) => { p.moveTo(8, -40); p.bezierCurveTo(44, -44, 62, 0, 52, 55); p.lineTo(20, 55); p.quadraticCurveTo(36, 0, 8, -28); }), m, -44, 55, 3);
    clay(g, path((p) => { p.moveTo(8, -34); p.lineTo(16, -56); p.quadraticCurveTo(28, -44, 22, -28); }), dark(c, 0.12), -56, -28, 2);
    const h = path((p) => { p.moveTo(-10, 55); p.bezierCurveTo(2, 40, 6, 30, -2, 24); p.bezierCurveTo(-14, 26, -22, 34, -32, 38); p.bezierCurveTo(-48, 44, -60, 32, -54, 16); p.bezierCurveTo(-46, 2, -30, -22, -14, -38); p.bezierCurveTo(4, -52, 24, -42, 30, -22); p.bezierCurveTo(40, 6, 42, 30, 42, 55); p.closePath(); }); clay(g, h, c, -44, 55, 6);
    inde(g, h, () => { fill(g, oval(-50, 30, 18, 20, -0.6), '#d8a583'); fill(g, path((p) => { p.moveTo(-16, -44); p.quadraticCurveTo(-18, -22, -50, 12); p.lineTo(-62, 4); p.lineTo(-30, -44); }), '#f2d3ad'); });
    clay(g, path((p) => { p.moveTo(-6, -40); p.lineTo(-1, -58); p.quadraticCurveTo(13, -48, 10, -32); }), c, -58, -32, 2.5); fill(g, path((p) => { p.moveTo(-1, -40); p.lineTo(1, -51); p.quadraticCurveTo(8, -45, 6, -36); }), '#d8a583');
    clay(g, path((p) => { p.moveTo(4, -44); p.bezierCurveTo(-18, -48, -26, -32, -24, -16); p.quadraticCurveTo(-16, -24, -10, -22); p.quadraticCurveTo(-2, -32, 6, -34); }), m, -46, -18, 2);
    eyes(g, -6, -9, 0.5, 6.6); fill(g, oval(-48, 24, 3.4, 5, 0.5), '#7a4a35'); line(g, '#7a4a35', 2.8, (q) => { q.moveTo(-44, 38); q.quadraticCurveTo(-36, 34, -30, 28); });
    line(g, '#e9503f', 5.5, (q) => { q.moveTo(-36, -6); q.quadraticCurveTo(-24, 6, -20, 30); q.moveTo(-23, 14); q.quadraticCurveTo(4, 12, 24, -20); }); fill(g, circle(-23, 14, 5), GULD);
  }],
  fest: [0.3, 1.2, 0.92, (g) => {
    line(g, '#a69db8', 2.4, (c) => { for (const x of [-42, -24, -30]) { c.moveTo(x, -10); c.quadraticCurveTo(-34, 10, -30, 32); } }); ballon(g, -40, -26, 15, '#3f9cf0'); ballon(g, -14, -34, 16, '#ffcb3a'); ballon(g, -28, -12, 15, '#ec5148');
    at(g, 30, -14, 0.28, 1, () => { const h = path((p) => { p.moveTo(-24, 14); p.lineTo(0, -36); p.lineTo(24, 14); p.quadraticCurveTo(0, 24, -24, 14); }); clay(g, h, '#9b6bdf', -36, 20, 4); inde(g, h, () => { for (const y of [-14, 2]) line(g, '#ffd75e', 5, (c) => { c.moveTo(-26, y + 2); c.quadraticCurveTo(0, y + 12, 26, y + 2); }); }); clay(g, circle(0, -37, 9), '#ff8fba', -46, -28, 2); });
    clay(g, box(-32, 20, 64, 33, [10, 10, 8, 8]), '#f7cf93', 20, 53, 3); clay(g, path((p) => { p.moveTo(-34, 24); p.quadraticCurveTo(-34, 15, -24, 15); p.lineTo(24, 15); p.quadraticCurveTo(34, 15, 34, 24); p.bezierCurveTo(34, 38, 22, 38, 20, 29); p.bezierCurveTo(17, 42, 4, 42, 2, 30); p.bezierCurveTo(-2, 38, -12, 38, -14, 29); p.bezierCurveTo(-18, 40, -34, 38, -34, 24); }), '#ff9cc0', 15, 38, 2.5);
    for (const [x, c] of [[-16, '#3f9cf0'], [0, '#4fbf63'], [16, '#ff9a3d']] as const) { fill(g, box(x - 2.8, 2, 5.6, 14, 2), c); fill(g, oval(x, -3, 3, 5), '#ffb52e'); }
    for (const [x, y, r, c] of [[-52, 8, 0.4, '#ff8fba'], [-44, 30, 1, '#4fbf63'], [48, 32, 0.6, '#ffcb3a'], [54, 12, 1.2, '#3f9cf0'], [10, -52, 0.3, '#ec5148'], [54, -34, 0.9, '#4fbf63'], [44, -50, 0.2, '#ff9a3d'], [-54, 46, 0.2, '#9b6bdf'], [46, 50, 1.4, '#ff8fba'], [4, -20, 1, '#3f9cf0']] as const) at(g, x, y, r, 1, () => fill(g, box(-4.5, -2.6, 9, 5.2, 1.5), c));
  }],
  vest: [0.1, -2, 1, (g) => {
    const c = '#2fa58e'; fill(g, path((p) => { p.moveTo(-26, -48); p.quadraticCurveTo(0, -40, 26, -48); p.lineTo(4, 16); p.lineTo(-4, 16); }), dark(c, 0.42));
    two((s) => { const v = path((p) => { p.moveTo(s * -1, 14); p.quadraticCurveTo(s * 10, -14, s * 17, -52); p.lineTo(s * 37, -47); p.bezierCurveTo(s * 30, -22, s * 36, -10, s * 50, -4); p.lineTo(s * 47, 42); p.lineTo(s * 20, 55); p.lineTo(s * -1, 40); }); clay(g, v, c, -52, 54, 5);
      inde(g, v, () => { for (let x = -60; x < 60; x += 14) line(g, 'rgba(255,255,255,.17)', 4, (q) => { q.moveTo(x, -60); q.lineTo(x, 60); }); line(g, '#ffd75e', 4, (q) => { q.moveTo(s * 17, -52); q.quadraticCurveTo(s * 10, -14, 0, 14); }); }); clay(g, box(s * 30 - 11, 20, 22, 8, 3), dark(c, 0.2), 20, 28, 1); });
    line(g, dark(c, 0.35), 2.4, (q) => { q.moveTo(1, 14); q.lineTo(1, 41); }); for (const [x, y] of [[-6, 18], [-6, 29], [-6, 40]]) { clay(g, circle(x + 1, y - 1, 4.6), '#ffd75e', y - 6, y + 4, 1); }
  }],
  // -aal
  baal: [0.1, -6.3, 0.93, (g) => {
    const gl = g.createRadialGradient(0, 0, 10, 0, 0, 58); gl.addColorStop(0, 'rgba(255,190,80,.6)'); gl.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gl; g.fill(circle(0, 0, 58));
    flamme(g, 0, 40, 1.26, '#f2542d'); flamme(g, 1, 40, 0.94, '#ff9a2e'); flamme(g, 1, 40, 0.58, '#ffe066');
    for (const [r, x] of [[0.33, 0], [-0.33, 0]]) at(g, x, 40, r, 1, () => { clay(g, box(-50, -9, 100, 18, 9), '#9a5f3a', -9, 9, 3); line(g, 'rgba(70,35,30,.3)', 2.2, (c) => { c.moveTo(-28, -1); c.lineTo(-4, -1); c.moveTo(8, 3); c.lineTo(26, 3); }); two((s) => { fill(g, oval(s * 45, 0, 6, 8.5), '#efc48f'); line(g, '#b9764a', 1.8, (c) => c.ellipse(s * 45, 0, 2.5, 4, 0, 0, TAU)); }); });
    for (const [x, y, r] of [[-34, -24, 3.4], [35, -28, 3], [30, -48, 2.4], [-22, -46, 2.6]]) fill(g, circle(x, y, r), '#ff9a2e');
  }],
  skaal: [0.1, -1.3, 1, (g) => {
    const c = '#3f9cf0'; clay(g, box(-20, 28, 40, 13, 5), dark(c, 0.15), 28, 41, 2);
    const p = path((q) => { q.moveTo(-54, -18); q.bezierCurveTo(-50, 50, 50, 50, 54, -18); }); clay(g, p, c, -18, 34, 6);
    inde(g, p, () => { for (const [x, y] of [[-36, 6], [-14, 14], [12, 14], [35, 6]]) fill(g, circle(x, y, 6), '#fffaf0'); });
    clay(g, oval(0, -18, 54, 18), light(c, 0.4), -36, 0, 2); const gr = g.createLinearGradient(0, -31, 0, -3); gr.addColorStop(0, dark(c, 0.42)); gr.addColorStop(1, light(c, 0.12)); g.fillStyle = gr; g.fill(oval(0, -17, 47, 13.5));
  }],
  aal: [0.2, -2.6, 0.95, (g) => {
    // Kurven er en flodslynge (retningen svinger i en sinus), så buerne bliver runde og ikke spidse
    const K: P2[] = [[-45, -10]]; for (let i = 0; i < 160; i++) { const a = 1.05 * Math.sin((i / 160) * 10.4 + 0.7) - 0.05, [x, y] = K[i]; K.push([x + 0.8 * Math.cos(a), y + 0.8 * Math.sin(a)]); }
    const f = (t: number): P2 => K[Math.max(0, Math.min(160, Math.round(t * 160)))], w = (t: number) => (t < 0.1 ? 10.5 * Math.sqrt(1 - (1 - t / 0.1) ** 2) : 10.5 * (1 - 0.9 * ((t - 0.1) / 0.9) ** 2.2)), c = '#4f4b3e';
    const top = (p: Path2D) => { p.moveTo(-57, -36); for (let i = 0; i < 6; i++) p.quadraticCurveTo(-47.5 + i * 19, i % 2 ? -30 : -44, -38 + i * 19, -36); }, v = path((p) => { top(p); p.lineTo(57, 22); p.bezierCurveTo(57, 54, -57, 54, -57, 22); }), gr = g.createLinearGradient(0, -42, 0, 48); gr.addColorStop(0, '#d8f4fe'); gr.addColorStop(1, '#8accf4'); g.fillStyle = gr; g.fill(v);
    inde(g, v, () => { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke(path(top)); for (const [x, h] of [[-36, 10], [-28, 16], [22, 11], [30, 18]]) line(g, '#3fae7a', 4.5, (q) => { q.moveTo(x, 50); q.quadraticCurveTo(x - 6, 46 - h * 0.5, x + 1, 44 - h); }); });
    fill(g, tube((t) => f(0.26 + t * 0.74), (t) => 15 * Math.min(1, t * 4) * (1 - t ** 5), 120), '#7d7a4e'); const k = tube(f, w, 160); clay(g, k, c, -24, 28, 2.5);
    inde(g, k, () => fill(g, tube((t) => { const [x, y] = f(t), [a, b] = f(t - 0.02), [c, d] = f(t + 0.02), q = w(t) * 0.92 / (Math.hypot(c - a, d - b) || 1); return [x - (d - b) * q, y + (c - a) * q]; }, (t) => w(t) * 0.5, 160), '#f4e6a6')); clay(g, path((p) => { p.moveTo(-23, 5); p.quadraticCurveTo(-26, 16, -15, 20); p.quadraticCurveTo(-9, 15, -13, 8); }), '#a5a070', 5, 20, 1);
    eyes(g, -36, -8, 0.5, 4.4, {}, true); line(g, INK, 2.3, (q) => { q.moveTo(-44, 0); q.quadraticCurveTo(-39, 5, -33, 3); }); for (const [x, y, r] of [[-50, -14, 3], [-52, -22, 2.4], [-47, -27, 2]]) line(g, '#ffffff', 2.2, (q) => q.arc(x, y, r, 0, TAU));
  }],
  // -erne
  stjerne: [0.1, 1.4, 1, (g) => { clay(g, shapePath('stjerne', 52), '#ffc82e', -55, 48, 7); eyes(g, 0, -4, 28, 6.8); cheeks(g, 0, 8, 46, 10, '#ff7a4e', 0.55); mouth(g, 0, 8, 18, 0.5); gloss(g, -7, -30, 3.4, 8, 0.32, 0.5); }],
  lanterne: [0.1, -1.3, 0.98, (g) => {
    const c = '#3b5a86'; line(g, c, 5, (q) => q.ellipse(0, -39, 13, 15, 0, 0, TAU));
    const r = path((p) => { p.moveTo(-26, -16); p.lineTo(26, -16); p.quadraticCurveTo(34, 12, 29, 36); p.lineTo(-29, 36); p.quadraticCurveTo(-34, 12, -26, -16); }); fill(g, r, '#ffeaa0'); const gl = g.createRadialGradient(0, 8, 2, 0, 10, 34); gl.addColorStop(0, '#fffbe0'); gl.addColorStop(1, '#ffc046'); g.fillStyle = gl; g.fill(r);
    clay(g, box(-9, 14, 18, 23, 3), '#fffaf0', 14, 37, 2); line(g, INK, 2.4, (q) => { q.moveTo(0, 14); q.lineTo(0, 9); }); fill(g, path((p) => { p.moveTo(0, 12); p.bezierCurveTo(-11, 8, -8, -4, 1, -13); p.bezierCurveTo(8, -4, 11, 8, 0, 12); }), '#ff8a2e'); fill(g, oval(0, 6, 3, 5), '#fff0a8');
    line(g, c, 4.5, (q) => { two((s) => { q.moveTo(s * 26, -16); q.quadraticCurveTo(s * 34, 12, s * 29, 36); }); }); line(g, 'rgba(255,255,255,.75)', 4, (q) => { q.moveTo(-20, -6); q.quadraticCurveTo(-25, 10, -22, 24); });
    clay(g, path((p) => { p.moveTo(-13, -32); p.quadraticCurveTo(0, -38, 13, -32); p.quadraticCurveTo(20, -22, 35, -18); p.quadraticCurveTo(36, -12, 32, -11); p.lineTo(-32, -11); p.quadraticCurveTo(-36, -12, -35, -18); p.quadraticCurveTo(-20, -22, -13, -32); }), c, -36, -11, 3); clay(g, box(-35, 34, 70, 11, 5), c, 34, 45, 2); clay(g, box(-29, 43, 58, 11, 5), c, 43, 54, 2);
  }],
  // -ugle
  ugle: [0.1, -1.4, 1, (g) => {
    const c = '#a8714d'; line(g, '#7a4f38', 9, (q) => { q.moveTo(-48, 48); q.quadraticCurveTo(0, 54, 48, 46); });
    clay(g, path((p) => { p.moveTo(-38, -54); p.quadraticCurveTo(-24, -42, 0, -43); p.quadraticCurveTo(24, -42, 38, -54); p.bezierCurveTo(44, -40, 44, -26, 42, -14); p.bezierCurveTo(50, 28, 30, 48, 0, 48); p.bezierCurveTo(-30, 48, -50, 28, -42, -14); p.bezierCurveTo(-44, -26, -44, -40, -38, -54); }), c, -54, 48, 6);
    const m = oval(0, 24, 25, 22); fill(g, m, '#f6dcb4'); inde(g, m, () => { for (const [x, y] of [[-14, 14], [0, 14], [14, 14], [-7, 24], [7, 24], [0, 34], [-14, 34], [14, 34]]) line(g, '#c99160', 3, (q) => q.arc(x, y, 5, 0.3, Math.PI - 0.3)); });
    two((s) => { clay(g, path((p) => { p.moveTo(s * 40, 0); p.bezierCurveTo(s * 54, 16, s * 46, 38, s * 28, 42); p.bezierCurveTo(s * 26, 26, s * 28, 10, s * 40, 0); }), dark(c, 0.2), 0, 42, 3); clay(g, circle(s * 18, -16, 19.5), '#fff1dc', -36, 4, 2.5); });
    two((s) => { fill(g, circle(s * 17, -16, 13), '#ffb52e'); }); eyes(g, 0, -16, 34, 9); clay(g, path((p) => { p.moveTo(-7, -7); p.quadraticCurveTo(0, -13, 7, -7); p.quadraticCurveTo(4, 4, 0, 8); p.quadraticCurveTo(-4, 4, -7, -7); }), '#ff9a2e', -11, 8, 1.5);
    two((s) => line(g, '#ff9a2e', 5, (q) => { for (const d of [-5, 0, 5]) { q.moveTo(s * 13 + d, 45); q.lineTo(s * 13 + d, 52); } }));
  }],
  kugle: [0.1, 0.1, 1, (g) => {
    const p = circle(0, 0, 52), gr = g.createRadialGradient(-10, -14, 4, 0, 0, 53); gr.addColorStop(0, '#dcf6ff'); gr.addColorStop(0.55, '#93d9f7'); gr.addColorStop(0.86, '#459fdf'); gr.addColorStop(1, '#2a6fb8'); g.fillStyle = gr; g.fill(p);
    inde(g, p, () => {
      at(g, 1, 3, -0.7, 1, () => { for (const [c, a, b] of [['#ff5d6c', -36, -20], ['#ff8f3d', -20, -7], ['#ffd23f', -7, 7], ['#4fbf63', 7, 20], ['#6a55d8', 20, 36]] as const) { const gs = g.createLinearGradient(-42, 0, 42, 0); gs.addColorStop(0, dark(c, 0.22)); gs.addColorStop(0.45, light(c, 0.12)); gs.addColorStop(1, dark(c, 0.12)); g.fillStyle = gs; g.fill(path((q) => { q.moveTo(-43, 0); q.bezierCurveTo(-20, a - 14, 12, a + 22, 43, 0); q.bezierCurveTo(12, b + 22, -20, b - 14, -43, 0); })); } });
      const k = g.createRadialGradient(8, 20, 6, 0, 2, 55); k.addColorStop(0, 'rgba(255,255,255,.3)'); k.addColorStop(0.62, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(24,50,120,.42)'); g.fillStyle = k; g.fillRect(-60, -60, 120, 120);
    });
    gloss(g, -21, -29, 16, 9, -0.7, 0.92); fill(g, circle(-39, -8, 4), 'rgba(255,255,255,.85)'); line(g, 'rgba(255,255,255,.7)', 4.5, (c) => c.arc(0, 0, 44, 0.45, 1.25));
  }],
  // -oern
  bjoern: [0.1, 0.5, 1, (g) => {
    const c = '#9a6440'; two((s) => { clay(g, circle(s * 36, -33, 18), c, -51, -15, 4); fill(g, circle(s * 36, -32, 10), '#e3a987'); }); clay(g, oval(0, 5, 52, 46), c, -41, 51, 7); clay(g, oval(0, 23, 26, 20), '#f0cfa6', 3, 43, 3);
    eyes(g, 0, -6, 46, 7.8); cheeks(g, 0, 14, 76, 13); clay(g, oval(0, 12, 12, 8.5), '#42303a', 4, 21, 2); gloss(g, -4, 9, 4, 2); line(g, INK, 2.6, (q) => { q.moveTo(0, 20); q.lineTo(0, 27); }); snude(g, 0, 27, 10);
  }],
  oern: [0.1, -0.1, 0.96, (g) => {
    const c = '#7a4d34'; clay(g, path((p) => { p.moveTo(-10, 24); p.lineTo(-20, 48); p.quadraticCurveTo(-13, 50, -8, 46); p.quadraticCurveTo(0, 54, 8, 46); p.quadraticCurveTo(13, 50, 20, 48); p.lineTo(10, 24); }), WHITE, 24, 50, 2);
    two((s) => { const v = path((p) => { p.moveTo(s * 4, -14); p.bezierCurveTo(s * 20, -18, s * 28, -44, s * 54, -46); p.quadraticCurveTo(s * 60, -36, s * 52, -26); p.quadraticCurveTo(s * 59, -18, s * 49, -10); p.quadraticCurveTo(s * 54, 0, s * 42, 5); p.quadraticCurveTo(s * 44, 16, s * 31, 17); p.quadraticCurveTo(s * 28, 27, s * 6, 24); }); clay(g, v, c, -46, 26, 4); inde(g, v, () => { fill(g, path((p) => { p.moveTo(s * 4, -20); p.bezierCurveTo(s * 20, -18, s * 28, -46, s * 56, -50); p.bezierCurveTo(s * 42, -26, s * 34, -2, s * 6, 6); }), '#a06a46'); line(g, 'rgba(50,25,25,.35)', 2.4, (q) => { for (const [x, y] of [[52, -26], [49, -10], [42, 5], [31, 17]]) { q.moveTo(s * x, y); q.lineTo(s * (x - 16), y - 6); } }); }); });
    line(g, '#ffb52e', 5, (q) => two((s) => { q.moveTo(s * 7, 30); q.lineTo(s * 8, 38); q.moveTo(s * 3, 41); q.lineTo(s * 8, 37); q.lineTo(s * 13, 41); }));
    clay(g, path((p) => { p.moveTo(-16, -18); p.bezierCurveTo(-22, 20, -10, 34, 0, 34); p.bezierCurveTo(10, 34, 22, 20, 16, -18); }), c, -18, 34, 4);
    hvid(g, path((p) => { p.moveTo(-17, -22); p.bezierCurveTo(-18, -46, 18, -46, 17, -22); p.lineTo(20, -4); p.lineTo(11, -8); p.lineTo(6, 1); p.lineTo(0, -6); p.lineTo(-6, 1); p.lineTo(-11, -8); p.lineTo(-20, -4); }), -42, 0, 3);
    eyes(g, 0, -22, 19, 4.4); two((s) => line(g, INK, 3, (q) => { q.moveTo(s * 4, -27); q.lineTo(s * 15, -30); })); clay(g, path((p) => { p.moveTo(-7.5, -19); p.quadraticCurveTo(0, -25, 7.5, -19); p.quadraticCurveTo(7, -9, 0, -2); p.quadraticCurveTo(-7, -9, -7.5, -19); }), '#ffb52e', -23, -2, 2);
  }],
  // -in
  kanin: [0.1, -0.3, 0.96, (g) => {
    const c = '#e3d3c8'; two((s) => at(g, s * 17, -12, s * 0.16, 1, () => { const o = path((p) => { p.moveTo(-11, 6); p.bezierCurveTo(-18, -26, -10, -44, 0, -44); p.bezierCurveTo(10, -44, 18, -26, 11, 6); }); kant(g, o, '#c7b3a8', 3); clay(g, o, c, -44, 6, 3); fill(g, oval(0, -17, 6, 20), '#ffb0bf'); }));
    const h = path((p) => { p.moveTo(0, -20); p.bezierCurveTo(26, -20, 46, 0, 44, 24); p.bezierCurveTo(42, 46, 20, 54, 0, 54); p.bezierCurveTo(-20, 54, -42, 46, -44, 24); p.bezierCurveTo(-46, 0, -26, -20, 0, -20); }); kant(g, h, '#c7b3a8', 3); clay(g, h, c, -20, 54, 5);
    fill(g, box(-6.5, 37, 13, 12, 3), '#ffffff'); line(g, '#c7b3a8', 1.6, (q) => { q.moveTo(0, 38); q.lineTo(0, 48); }); two((s) => fill(g, oval(s * 10, 32, 13, 9.5), '#fffaf4')); eyes(g, 0, 11, 44, 8); cheeks(g, 0, 28, 68, 12); fill(g, path((p) => { p.moveTo(-7, 22); p.quadraticCurveTo(0, 18, 7, 22); p.quadraticCurveTo(0, 33, -7, 22); }), '#ff7f98'); snude(g, 0, 32, 10);
    two((s) => { for (const y of [-3, 5]) line(g, 'rgba(59,47,74,.35)', 2, (q) => { q.moveTo(s * 24, 32 + y * 0.5); q.lineTo(s * 50, 31 + y * 1.5); }); });
  }],
  delfin: [1.5, -0.8, 0.91, (g) => {
    const c = '#4f9fe0', d = dark(c, 0.1);
    clay(g, path((p) => { p.moveTo(-46, 22); p.bezierCurveTo(-58, 24, -60, 36, -57, 44); p.quadraticCurveTo(-46, 36, -39, 36); p.quadraticCurveTo(-28, 38, -19, 46); p.bezierCurveTo(-18, 34, -24, 24, -36, 22); }), d, 20, 46, 2); clay(g, path((p) => { p.moveTo(-26, -36); p.quadraticCurveTo(-26, -52, -36, -59); p.quadraticCurveTo(-8, -62, 8, -40); }), d, -60, -36, 3);
    const k = path((p) => { p.moveTo(57, 19); p.quadraticCurveTo(53, 9, 43, 4); p.bezierCurveTo(38, -28, 8, -48, -18, -40); p.bezierCurveTo(-44, -31, -52, 0, -47, 30); p.lineTo(-35, 30); p.bezierCurveTo(-33, 12, -20, 4, -4, 8); p.bezierCurveTo(10, 12, 20, 24, 36, 26); p.quadraticCurveTo(50, 29, 57, 19); }); clay(g, k, c, -42, 30, 5);
    inde(g, k, () => fill(g, path((p) => { p.moveTo(60, 20); p.quadraticCurveTo(44, 21, 36, 13); p.bezierCurveTo(24, 2, 6, -12, -14, -10); p.bezierCurveTo(-34, -8, -40, 14, -38, 36); p.lineTo(60, 40); }), '#e2f2fd')); line(g, dark(c, 0.4), 2.4, (q) => { q.moveTo(54, 20); q.quadraticCurveTo(44, 21, 36, 13); });
    clay(g, path((p) => { p.moveTo(4, -4); p.bezierCurveTo(8, 12, 2, 28, -12, 34); p.quadraticCurveTo(-18, 14, -10, -4); p.quadraticCurveTo(-3, -9, 4, -4); }), d, -6, 34, 2); eyes(g, 29, -5, 0.5, 5.6);
    clay(g, path((p) => { p.moveTo(-57, 50); p.quadraticCurveTo(-44, 38, -32, 46); p.quadraticCurveTo(-20, 54, -8, 46); p.quadraticCurveTo(4, 38, 18, 46); p.quadraticCurveTo(32, 54, 42, 45); p.quadraticCurveTo(52, 40, 57, 50); p.quadraticCurveTo(0, 68, -57, 50); }), '#7fd3f7', 40, 58, 2);
    for (const [x, y, r] of [[-10, 40, 3], [14, 36, 3.6], [46, 36, 3.2]]) fill(g, circle(x, y, r), '#7fd3f7');
  }],
  rosin: [-2, -1.1, 0.94, (g) => {
    const r = (x: number, y: number, a: number, s = 1) => at(g, x, y, a, s, () => { clay(g, path((p) => { p.moveTo(-14, 0); p.bezierCurveTo(-14, -11, -4, -10, 2, -10); p.bezierCurveTo(12, -11, 15, -4, 14, 2); p.bezierCurveTo(12, 10, 2, 9, -4, 9); p.bezierCurveTo(-12, 10, -14, 6, -14, 0); }), '#6a3350', -10, 10, 2.5); line(g, 'rgba(40,12,35,.5)', 2, (c) => { c.moveTo(-8, 1); c.quadraticCurveTo(-3, -4, 2, 0); c.moveTo(1, 5); c.quadraticCurveTo(6, 1, 10, 4); }); gloss(g, -4, -6, 4, 1.6, -0.1, 0.5); });
    clay(g, box(-25, -57, 62, 22, [9, 9, 0, 0]), light('#e5383b', 0.12), -57, -35, 2); fill(g, poly(-36, -34, -25, -43, 37, -43, 25, -34), '#7d1f2c'); r(-17, -39, 0.2, 0.7); r(20, -40, -0.3, 0.7); r(1, -41, 0.3, 0.75);
    clay(g, poly(23, -34, 37, -43, 37, 34, 23, 46), dark('#e5383b', 0.24), -43, 46, 0); clay(g, box(-36, -34, 61, 80, [3, 3, 6, 6]), '#e5383b', -34, 46, 5);
    fill(g, circle(-6, -2, 24), '#ffe08a'); for (const [x, y] of [[-15, -8], [-6, -8], [3, -8], [-10.5, 0], [-1.5, 0], [-6, 8]]) { fill(g, circle(x, y, 6), '#7a4bb0'); fill(g, circle(x - 1.6, y - 2, 1.7), '#d3b7f2'); } leaf(g, -6, -15, -0.2, 0.45);
    r(-38, 44, 0.2); r(-10, 47, -0.15, 1.05); r(19, 44, 0.3); r(44, 47, -0.4, 0.95); r(6, 36, 0.6, 0.9);
  }],
  // -o
  ko: [-0.8, 2.1, 0.89, (g) => {
    const br = '#5a4a5e'; two((s) => { clay(g, path((p) => { p.moveTo(s * 18, -34); p.quadraticCurveTo(s * 36, -38, s * 32, -55); p.quadraticCurveTo(s * 16, -52, s * 10, -38); }), '#dcb173', -55, -34, 2); const o = oval(s * 44, -20, 16, 10, s * 0.35); if (s > 0) hvid(g, o, -31, -9, 2); else clay(g, o, br, -31, -9, 2); });
    const h = path((p) => p.roundRect(-36, -42, 72, 84, 34)); hvid(g, h, -42, 42, 5); inde(g, h, () => { fill(g, oval(-26, -20, 22, 26, 0.2), br); fill(g, oval(36, -40, 14, 16), br); }); fill(g, oval(-17, -13, 10, 12), '#f6f4fd');
    eyes(g, 0, -13, 34, 7); clay(g, oval(0, 26, 40, 24), '#ffb0bd', 2, 50, 4); two((s) => fill(g, oval(s * 15, 19, 4.6, 6.5), '#cf6f84')); mouth(g, 0, 32, 24, 0); fill(g, path((p) => { p.moveTo(-9, -44); p.quadraticCurveTo(-4, -30, 0, -34); p.quadraticCurveTo(6, -28, 10, -43); }), br);
  }],
  sko: [1, -0.7, 0.96, (g) => {
    const c = '#e9503f'; clay(g, path((p) => { p.moveTo(-22, -28); p.quadraticCurveTo(-10, -46, 4, -38); p.lineTo(16, -14); p.lineTo(-14, -4); }), dark(c, 0.25), -42, -4, 2);
    const o = path((p) => { p.moveTo(-50, 24); p.bezierCurveTo(-52, 4, -48, -14, -50, -30); p.quadraticCurveTo(-44, -38, -34, -33); p.quadraticCurveTo(-24, -22, -10, -28); p.quadraticCurveTo(2, -12, 24, -6); p.bezierCurveTo(46, -2, 55, 8, 53, 26); p.closePath(); }); clay(g, o, c, -36, 26, 5);
    inde(g, o, () => { clay(g, circle(52, 26, 25), WHITE, 0, 40, 2); fill(g, box(-60, -20, 19, 60, 8), '#ffcb3a'); line(g, WHITE, 6, (q) => { q.moveTo(-26, 24); q.quadraticCurveTo(-18, 6, -4, 0); }); });
    for (const [x, y] of [[-8, -20], [2, -12], [13, -6]]) line(g, '#ffffff', 5, (q) => { q.moveTo(x - 9, y + 9); q.lineTo(x + 5, y - 3); }); line(g, '#ffffff', 4, (q) => { q.moveTo(-3, -27); q.bezierCurveTo(-22, -52, -28, -26, -4, -27); q.bezierCurveTo(16, -52, 24, -30, -2, -27); });
    hvid(g, box(-54, 20, 109, 17, [5, 5, 9, 9]), 20, 37, 3); line(g, '#9fb0dc', 2.6, (q) => { q.moveTo(-46, 28.5); q.lineTo(47, 28.5); });
  }],
  bro: [0.1, -6.5, 0.93, (g) => {
    const c = '#d9773f', dk = (x: number) => -8 + (x * x) / 190; const v = path((p) => { p.moveTo(-38, 14); p.lineTo(38, 14); p.lineTo(46, 46); p.quadraticCurveTo(0, 54, -46, 46); }); clay(g, v, VAND, 14, 50, 0); boelger(g, 30, -26, 26, 'rgba(255,255,255,.8)', 3.5); boelger(g, 42, -34, 18, 'rgba(255,255,255,.6)', 3.5);
    two((s) => clay(g, path((p) => { p.moveTo(s * 58, 8); p.quadraticCurveTo(s * 36, 4, s * 32, 18); p.quadraticCurveTo(s * 44, 30, s * 38, 48); p.quadraticCurveTo(s * 54, 52, s * 58, 44); }), BLAD, 6, 50, 3));
    line(g, dark(c, 0.12), 6, (q) => { for (const x of [-46, -28, -10, 10, 28, 46]) { q.moveTo(x, dk(x) + 2); q.lineTo(x, dk(x) - 24); } }); line(g, light(c, 0.18), 7.5, (q) => { q.moveTo(-54, -22); q.quadraticCurveTo(0, -49, 54, -22); });
    clay(g, path((p) => { p.moveTo(-57, 4); p.quadraticCurveTo(0, -24, 57, 4); p.lineTo(57, 20); p.lineTo(42, 24); p.quadraticCurveTo(0, -12, -42, 24); p.lineTo(-57, 20); p.closePath(); }), c, -14, 24, 3); line(g, 'rgba(80,35,25,.35)', 2.2, (q) => { for (let x = -45; x <= 45; x += 15) { q.moveTo(x, dk(x) + 1); q.lineTo(x * 0.96, dk(x) + 12); } });
  }],
  // -oed
  broed: [-0.1, -2.2, 0.98, (g) => {
    const s = '#c97f3f'; clay(g, path((p) => { p.moveTo(-34, 38); p.bezierCurveTo(-46, 6, -36, -34, 0, -42); p.bezierCurveTo(34, -48, 58, -22, 55, 10); p.quadraticCurveTo(54, 34, 40, 38); }), s, -46, 38, 7);
    for (const [x, y] of [[-2, -30], [17, -33], [35, -28]]) at(g, x, y, 0.5, 1, () => fill(g, oval(0, 8, 5, 14), '#f4cf96'));
    const b = path((p) => { p.moveTo(-46, 46); p.quadraticCurveTo(-52, 46, -52, 38); p.lineTo(-50, 12); p.bezierCurveTo(-62, 2, -52, -16, -36, -16); p.lineTo(4, -16); p.bezierCurveTo(20, -16, 28, 2, 16, 12); p.lineTo(18, 38); p.quadraticCurveTo(18, 46, 12, 46); p.closePath(); }); clay(g, b, '#b56a30', -16, 46, 3);
    at(g, -17, 15.5, 0, 0.84, () => { g.translate(17, -15); fill(g, b, '#ffe5b8'); }); for (const [x, y, r] of [[-36, 2, 3], [-18, 10, 2.4], [-2, 0, 2.8], [-32, 24, 2.6], [-6, 26, 3], [-20, 34, 2.2], [4, 14, 2]]) fill(g, oval(x, y, r * 1.3, r), '#eec78c');
  }],
  groed: [0.1, 0.6, 1, (g) => {
    clay(g, path((p) => { p.moveTo(-52, 14); p.bezierCurveTo(-46, 58, 46, 58, 52, 14); }), '#6fb4ee', 14, 48, 4); clay(g, oval(0, 12, 55, 24), '#cfe4fa', -12, 36, 3); fill(g, oval(0, 12, 46, 18.5), '#7ba7d6');
    clay(g, path((p) => { p.moveTo(-44, 13); p.bezierCurveTo(-38, -6, -16, -10, 0, -9); p.bezierCurveTo(18, -11, 40, -4, 44, 13); p.bezierCurveTo(38, 32, -38, 32, -44, 13); }), '#fbecc8', -10, 28, 3);
    for (const [x, y] of [[-32, 8], [-26, 17], [-30, 13], [-20, 2], [-14, 21], [-19, 9], [22, 2], [27, 9], [33, 13], [16, 21], [22, 16], [-4, 24], [6, 24], [30, 5], [-9, -3], [10, -3]]) fill(g, oval(x, y, 2.5, 1.7), '#b3662f');
    fill(g, oval(0, 11, 20, 9), '#ffd23f'); clay(g, path((p) => { p.moveTo(-11, 4); p.lineTo(3, -2); p.lineTo(13, 4); p.lineTo(13, 11); p.lineTo(-1, 17); p.lineTo(-11, 10); p.closePath(); }), '#ffe262', -2, 17, 1); line(g, 'rgba(200,140,20,.5)', 1.8, (q) => { q.moveTo(-11, 4); q.lineTo(-1, 9.5); q.lineTo(13, 4); q.moveTo(-1, 9.5); q.lineTo(-1, 16); });
    damp(g, -20, -16, 28); damp(g, 1, -18, 36); damp(g, 21, -16, 28);
  }],
  // -ave
  gave: [0.1, 0.2, 1, (g) => {
    const c = '#f0578f', b = '#ffcb3a'; clay(g, box(-42, -6, 84, 58, 8), c, -6, 52, 5); clay(g, box(-10, -6, 20, 58, 0), b, -6, 52, 2);
    clay(g, box(-49, -24, 98, 24, 8), light(c, 0.14), -24, 0, 3); clay(g, box(-11, -24, 22, 24, 0), b, -24, 0, 2);
    two((s) => { clay(g, path((p) => { p.moveTo(0, -24); p.bezierCurveTo(s * 10, -56, s * 40, -62, s * 42, -42); p.bezierCurveTo(s * 43, -26, s * 20, -22, 0, -24); }), b, -56, -22, 3); fill(g, path((p) => { p.moveTo(s * 9, -28); p.bezierCurveTo(s * 16, -44, s * 32, -49, s * 33, -40); p.bezierCurveTo(s * 33, -31, s * 20, -28, s * 9, -28); }), '#e29a17'); });
    clay(g, box(-9, -34, 18, 16, 7), light(b, 0.2), -34, -18, 2);
    for (const [x, y] of [[-28, 14], [-28, 36], [28, 14], [28, 36]]) fill(g, circle(x, y, 4), light(c, 0.4));
  }],
  mave: [0.1, -1, 0.97, (g) => {
    const h = '#fbd2b0', t = '#ff7f6e'; clay(g, circle(0, -33, 22), h, -55, -11, 3); two((s) => clay(g, circle(s * 21, -31, 6), h, -37, -25, 1));
    clay(g, path((p) => { p.moveTo(-23, -32); p.bezierCurveTo(-26, -64, 26, -64, 23, -32); p.quadraticCurveTo(14, -46, 2, -44); p.quadraticCurveTo(-14, -42, -23, -32); }), '#8a5a3b', -56, -32, 2);
    eyes(g, 0, -31, 18, 4.2, { look: { x: 0, y: 2 } }); cheeks(g, 0, -23, 28, 7); mouth(g, 0, -23, 11, 0.7);
    clay(g, box(-32, 38, 64, 17, [4, 4, 8, 8]), '#3f8fe0', 38, 55, 2); const m = path((p) => { p.moveTo(-28, -8); p.bezierCurveTo(-44, 14, -40, 46, 0, 47); p.bezierCurveTo(40, 46, 44, 14, 28, -8); }); clay(g, m, h, -8, 47, 5); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(oval(-9, 12, 14, 9, -0.3)); fill(g, oval(0, 25, 4.6, 5.6), '#c98262'); fill(g, oval(0, 27, 3, 3), '#e6a884');
    const b = path((p) => { p.moveTo(-14, -13); p.bezierCurveTo(-34, -12, -38, 2, -36, 10); p.quadraticCurveTo(0, -4, 36, 10); p.bezierCurveTo(38, 2, 34, -12, 14, -13); p.quadraticCurveTo(0, -9, -14, -13); }); clay(g, b, t, -14, 10, 2); inde(g, b, () => line(g, '#fffaf0', 3.6, (q) => { q.moveTo(-40, 1); q.quadraticCurveTo(0, -11, 40, 1); }));
    two((s) => { line(g, t, 13, (q) => { q.moveTo(s * 33, -3); q.quadraticCurveTo(s * 50, 6, s * 49, 14); }); line(g, h, 10, (q) => { q.moveTo(s * 49, 16); q.quadraticCurveTo(s * 48, 22, s * 38, 12); }); clay(g, circle(s * 34, 8, 7.5), h, 0, 16, 1.5); });
  }],
  // -ampe
  lampe: [0.1, -1.1, 1, (g) => {
    fill(g, poly(-36, 6, 36, 6, 50, 48, -50, 48), 'rgba(255,214,90,.38)'); clay(g, box(-5, 0, 10, 46, 4), '#4a86c8', 0, 46, 2); clay(g, path((p) => { p.moveTo(-28, 52); p.bezierCurveTo(-28, 38, -12, 40, 0, 40); p.bezierCurveTo(12, 40, 28, 38, 28, 52); p.quadraticCurveTo(0, 57, -28, 52); }), '#4a86c8', 40, 55, 3);
    line(g, '#8f8aa8', 2.4, (q) => { q.moveTo(20, 6); q.lineTo(20, 20); }); fill(g, circle(20, 23, 4), GULD); fill(g, oval(0, 7, 24, 8), '#fff6c0');
    const s = path((p) => { p.moveTo(-23, -52); p.quadraticCurveTo(0, -56, 23, -52); p.lineTo(46, 2); p.quadraticCurveTo(0, 14, -46, 2); p.closePath(); }); clay(g, s, '#ff8a5e', -54, 8, 5); inde(g, s, () => { const gr = g.createRadialGradient(0, 4, 4, 0, 0, 46); gr.addColorStop(0, 'rgba(255,240,160,.75)'); gr.addColorStop(1, 'rgba(255,240,160,0)'); g.fillStyle = gr; g.fillRect(-60, -60, 120, 80); line(g, '#fffaf0', 5, (q) => { q.moveTo(-48, -5); q.quadraticCurveTo(0, 8, 48, -5); }); });
  }],
  svampe: [0.5, -7.8, 0.87, (g) => { fill(g, oval(0, 47, 55, 7), BLAD); svamp(g, 31, 46, 0.78, '#c98242', 0.1); svamp(g, -11, 47, 1.34, '#e93f3f', -0.04); svamp(g, 31, 50, 0.46, '#ffb52e', 0.05); line(g, '#3f9e52', 4, (c) => { for (const x of [-48, -40, 8, 51]) { c.moveTo(x, 51); c.quadraticCurveTo(x - 1, 43, x - 4, 38); } }); }],
  // -ukke
  dukke: [0.1, 0, 0.96, (g) => {
    const h = '#ffe0c4', haar = '#ff9a3d', kj = '#5fb6ee', syn = 'rgba(200,120,80,.75)';
    two((s) => { const b = box(s * 12 - 6.5, 24, 13, 28, 5); clay(g, b, '#fffaf0', 24, 52, 1); inde(g, b, () => { for (const y of [31, 39, 47]) line(g, '#ff6258', 4, (q) => { q.moveTo(-40, y); q.lineTo(40, y); }); }); clay(g, oval(s * 15, 51, 10, 6), '#d63f45', 45, 57, 1); line(g, '#e6bd9c', 13, (q) => { q.moveTo(s * 17, 4); q.lineTo(s * 40, 13); }); line(g, h, 11, (q) => { q.moveTo(s * 17, 3.5); q.lineTo(s * 40, 12.5); }); line(g, syn, 2, (q) => { q.moveTo(s * 34, 5.5); q.lineTo(s * 31, 14); }); });
    clay(g, path((p) => { p.moveTo(-12, -4); p.lineTo(12, -4); p.lineTo(31, 27); p.quadraticCurveTo(0, 37, -31, 27); p.closePath(); }), kj, -4, 32, 4); two((s) => clay(g, circle(s * 16, 2, 9), kj, -7, 11, 2)); clay(g, path((p) => { p.moveTo(-9, 5); p.lineTo(9, 5); p.lineTo(16, 26); p.quadraticCurveTo(0, 31, -16, 26); p.closePath(); }), '#fffaf0', 5, 29, 1.5); g.save(); g.translate(0, 18); g.beginPath(); heartPath(g, 6); g.fillStyle = '#ff6258'; g.fill(); g.restore();
    two((s) => { for (const [x, y, r] of [[31, -19, 7], [36, -9, 6.5], [38, 0, 5.5]]) { fill(g, circle(s * x, y, r), dark(haar, 0.2)); fill(g, circle(s * x - 0.8, y - 1.2, r - 1.3), light(haar, 0.08)); } fill(g, circle(s * 38, 6.5, 4), '#ff5d9c'); line(g, haar, 3.5, (q) => { q.moveTo(s * 38, 9); q.lineTo(s * 36, 14); q.moveTo(s * 38, 9); q.lineTo(s * 41, 14); }); });
    clay(g, circle(0, -26, 27), h, -53, 1, 4); clay(g, path((p) => { p.moveTo(-29, -18); p.bezierCurveTo(-36, -68, 36, -68, 29, -18); p.quadraticCurveTo(26, -34, 17, -37); p.quadraticCurveTo(12, -31, 6, -38); p.quadraticCurveTo(0, -31, -6, -38); p.quadraticCurveTo(-12, -31, -17, -37); p.quadraticCurveTo(-26, -34, -29, -18); }), haar, -56, -18, 3); line(g, dark(haar, 0.18), 2, (q) => { for (const x of [-18, -7, 7, 18]) { q.moveTo(x * 0.45, -54); q.quadraticCurveTo(x * 0.9, -48, x, -41); } });
    two((s) => { clay(g, circle(s * 11, -22, 6.6), '#5a4a8c', -29, -15, 1.5); fill(g, circle(s * 11 - 2, -22, 1.4), '#fffaf0'); fill(g, circle(s * 11 + 2, -22, 1.4), '#fffaf0'); }); cheeks(g, 0, -12, 36, 8, '#ff5d6c', 0.65); fill(g, poly(-3, -16, 3, -16, 0, -11.5), '#ff7a4e'); line(g, '#c2404f', 2.6, (q) => { q.moveTo(-8, -9); q.quadraticCurveTo(0, -2, 8, -9); }); line(g, syn, 2, (q) => { for (const x of [-8.5, 8.5]) { q.moveTo(x - 2, -9 - 1.5); q.lineTo(x + 2, -9 + 1.5); } });
  }],
  krukke: [0.1, 0, 1, (g) => {
    const c = '#d5764a'; two((s) => line(g, dark(c, 0.14), 9, (q) => { q.moveTo(s * 22, -30); q.bezierCurveTo(s * 52, -36, s * 54, -6, s * 38, 2); }));
    const p = path((q) => { q.moveTo(-20, -40); q.quadraticCurveTo(-16, -28, -24, -22); q.bezierCurveTo(-58, 0, -46, 42, -22, 52); q.lineTo(22, 52); q.bezierCurveTo(46, 42, 58, 0, 24, -22); q.quadraticCurveTo(16, -28, 20, -40); }); clay(g, p, c, -40, 52, 7);
    inde(g, p, () => { line(g, '#ffe3b8', 5, (q) => { q.moveTo(-60, -5); q.lineTo(60, -5); q.moveTo(-60, 27); q.lineTo(60, 27); }); line(g, '#ffe3b8', 5, (q) => { q.moveTo(-54, 18); for (let i = 0; i < 9; i++) q.lineTo(-54 + (i + 0.5) * 12, i % 2 ? 18 : 4); }); line(g, 'rgba(120,45,30,.16)', 10, (q) => { q.moveTo(-60, 46); q.lineTo(60, 46); }); });
    clay(g, oval(0, -43, 27, 10), light(c, 0.12), -53, -33, 2); fill(g, oval(0, -44, 19, 5.5), dark(c, 0.55)); gloss(g, -27, 1, 4, 10, 0.45, 0.35);
  }],
  // -ande
  pande: [6.2, -6.8, 1, (g) => {
    at(g, -14, 12, -0.72, 1, () => { clay(g, box(30, -7, 48, 14, 7), '#b9764a', -7, 7, 3); clay(g, box(26, -8, 16, 16, 4), '#8f8aa8', -8, 8, 2); fill(g, circle(71, 0, 3), '#5b3428'); });
    clay(g, oval(-14, 15, 42, 39), '#3d3a4e', -24, 54, 4); clay(g, oval(-14, 11, 42, 39), '#6d6a84', -28, 50, 3); clay(g, oval(-14, 12, 34.5, 32), '#474458', -20, 44, 0); fill(g, oval(-14, 14, 32, 29), '#53506a');
    line(g, 'rgba(255,255,255,.4)', 5.5, (c) => c.ellipse(-14, 13, 24, 22, 0, 3.4, 4.6)); line(g, 'rgba(255,255,255,.25)', 5, (c) => c.ellipse(-14, 13, 24, 22, 0, 0.5, 1.1));
  }],
  spande: [0.1, 3.8, 0.97, (g) => { spand(g, 0, -20, '#ffc531', 0.95); spand(g, -27, 22, '#ec5148', 1); spand(g, 27, 22, '#3f9cf0', 1); }],
  // de andre
  fisk: [-0.8, 1.2, 1, (g) => {
    clay(g, path((p) => { p.moveTo(22, 0); p.quadraticCurveTo(44, -34, 56, -28); p.quadraticCurveTo(48, 0, 56, 28); p.quadraticCurveTo(44, 34, 22, 0); }), '#ff7a2e', -30, 30, 4); clay(g, path((p) => { p.moveTo(-26, -24); p.quadraticCurveTo(-6, -50, 20, -40); p.quadraticCurveTo(14, -28, 20, -16); }), '#ff7a2e', -44, -16, 3); clay(g, path((p) => { p.moveTo(-10, 24); p.quadraticCurveTo(0, 44, 16, 40); p.lineTo(14, 18); }), '#ff7a2e', 18, 42, 2);
    const k = path((p) => { p.moveTo(-54, 2); p.bezierCurveTo(-44, -40, 12, -44, 36, 0); p.bezierCurveTo(12, 44, -44, 40, -54, 2); }); clay(g, k, '#ffa03c', -32, 32, 6); inde(g, k, () => { fill(g, oval(-14, 34, 40, 18), '#ffe08a'); for (const [x, y] of [[-2, -12], [-2, 6], [13, -3], [11, 14], [-6, 22], [12, -20]]) line(g, 'rgba(255,240,200,.85)', 3.4, (c) => c.arc(x - 5, y, 8, -1, 1)); });
    line(g, '#e0702a', 3, (c) => { c.moveTo(-20, -18); c.quadraticCurveTo(-12, 0, -20, 18); }); clay(g, path((p) => { p.moveTo(-12, 4); p.quadraticCurveTo(8, 0, 10, 14); p.quadraticCurveTo(-4, 18, -12, 4); }), '#ff7a2e', 2, 16, 1.5); eyes(g, -33, -6, 0.5, 7, {}, true); line(g, INK, 2.6, (c) => { c.moveTo(-50, 11); c.quadraticCurveTo(-43, 17, -35, 12); });
  }],
  maane: [4.2, 0.2, 1, (g) => {
    clay(g, shapePath('maane', 54), '#ffd23f', -56, 56, 7); for (const [x, y, r] of [[-14, -38, 5], [-37, -20, 4], [-8, 40, 6], [-34, 24, 4.5]]) fill(g, circle(x, y, r), 'rgba(220,150,30,.35)');
    eyes(g, -27, -2, 17, 5, { blink: 1 }); line(g, INK, 2.6, (c) => { c.moveTo(-31, 8); c.quadraticCurveTo(-25, 13, -19, 8); }); cheeks(g, -26, 7, 26, 7); for (const [x, y, r] of [[34, -14, 11], [22, 14, 6]]) at(g, x, y, 0.2, 1, () => fill(g, shapePath('stjerne', r), '#ffd23f'));
  }],
  noegle: [-4.2, -1.3, 1, (g) => at(g, 0, 0, -0.72, 1, () => {
    clay(g, path((p) => { p.moveTo(-10, -6.5); p.lineTo(56, -6.5); p.quadraticCurveTo(62, -6.5, 62, 0); p.lineTo(62, 18); p.quadraticCurveTo(62, 21, 59, 21); p.lineTo(52, 21); p.quadraticCurveTo(49, 21, 49, 18); p.lineTo(49, 7); p.lineTo(42, 7); p.lineTo(42, 22); p.quadraticCurveTo(42, 25, 39, 25); p.lineTo(32, 25); p.quadraticCurveTo(29, 25, 29, 22); p.lineTo(29, 7); p.lineTo(-10, 7); p.closePath(); }), GULD, -8, 25, 3); clay(g, box(-12, -11, 9, 22, 4), '#ffd75e', -11, 11, 2); clay(g, box(2, -9.5, 7, 19, 3), '#ffd75e', -10, 10, 1.5);
    const h = path((p) => { p.moveTo(-14, 0); p.bezierCurveTo(-14, 22, -30, 30, -42, 24); p.bezierCurveTo(-54, 18, -56, 7, -48, 0); p.bezierCurveTo(-56, -7, -54, -18, -42, -24); p.bezierCurveTo(-30, -30, -14, -22, -14, 0); p.closePath(); p.moveTo(-24, 0); p.bezierCurveTo(-24, -12, -32, -17, -39, -14); p.bezierCurveTo(-45, -11, -44, -4, -36, 0); p.bezierCurveTo(-44, 4, -45, 11, -39, 14); p.bezierCurveTo(-32, 17, -24, 12, -24, 0); p.closePath(); }); clay(g, h, GULD, -26, 26, 4);
    line(g, 'rgba(255,255,255,.65)', 3.4, (c) => { c.moveTo(14, -2.5); c.lineTo(52, -2.5); });
  })],
  aeble: [-0.1, 4.1, 0.97, (g) => food(g, 'aeble')],
  banan: [-2.2, 7.2, 1, (g) => {
    const y = '#ffd23f'; clay(g, path((p) => { p.moveTo(-42, -40); p.bezierCurveTo(-52, 14, -4, 54, 48, 32); p.bezierCurveTo(54, 28, 54, 20, 48, 17); p.bezierCurveTo(16, 18, -14, -6, -26, -42); p.closePath(); }), y, -44, 40, 7);
    line(g, 'rgba(210,140,20,.4)', 3, (c) => { c.moveTo(-34, -38); c.bezierCurveTo(-36, 6, 4, 36, 46, 25); }); clay(g, path((p) => { p.moveTo(-44, -38); p.lineTo(-41, -56); p.quadraticCurveTo(-34, -60, -28, -56); p.lineTo(-25, -40); p.quadraticCurveTo(-34, -34, -44, -38); }), '#a8b53a', -58, -36, 2); fill(g, oval(-34.5, -56, 6.6, 3), '#6b4a2a'); fill(g, oval(50, 25, 4.5, 8, 0.2), '#6b4a2a');
    for (const [a, b] of [[-26, -4], [-10, 18], [14, 27], [-20, 9], [28, 24]]) fill(g, oval(a, b, 2.6, 1.7, 0.8), '#b87a1e'); line(g, 'rgba(255,255,255,.6)', 4.5, (c) => { c.moveTo(-24, -24); c.quadraticCurveTo(-12, 4, 18, 15); });
  }],
  ballon: [0.1, 3.3, 0.95, (g) => { line(g, '#8f8aa8', 3.2, (c) => { c.moveTo(0, 26); c.bezierCurveTo(12, 36, -12, 42, 2, 56); }); ballon(g, 0, -18, 38, '#ec4a4a'); }],
  loeve: [0.1, 0.1, 0.97, (g) => {
    const m = '#b8622a'; clay(g, krans(14, 43, 13), dark(m, 0.18), -56, 56, 5); clay(g, krans(13, 35, 11.5, 0.5), light(m, 0.1), -47, 47, 3);
    two((s) => { clay(g, circle(s * 27, -25, 11), '#ffc04a', -36, -14, 2); fill(g, circle(s * 27, -24, 6), '#e98f5a'); }); clay(g, oval(0, 3, 37, 35), '#ffc04a', -32, 38, 4); two((s) => fill(g, oval(s * 9, 18, 12, 10), '#fff1dc'));
    eyes(g, 0, -4, 34, 6.6); fill(g, path((p) => { p.moveTo(-8, 7); p.quadraticCurveTo(0, 4, 8, 7); p.quadraticCurveTo(0, 19, -8, 7); }), '#7a3f2e'); snude(g, 0, 17, 9); cheeks(g, 0, 12, 54, 9);
  }],
  raev: [0, -0.6, 0.97, (g) => {
    const c = '#f06a2c'; const h = path((p) => { p.moveTo(8, 50); p.bezierCurveTo(50, 60, 66, 16, 46, -22); p.bezierCurveTo(24, -4, 24, 20, 8, 32); }); clay(g, h, c, -22, 52, 4); inde(g, h, () => fill(g, path((p) => { p.moveTo(28, -30); p.lineTo(34, -4); p.lineTo(42, -10); p.lineTo(46, 0); p.lineTo(53, -5); p.lineTo(66, 0); p.lineTo(60, -30); }), '#fff6e6'));
    clay(g, path((p) => { p.moveTo(-32, 0); p.bezierCurveTo(-44, 40, -36, 53, -12, 53); p.bezierCurveTo(16, 53, 22, 38, 8, 0); }), c, 0, 53, 4); fill(g, oval(-12, 28, 12, 18), '#fff6e6'); for (const x of [-23, -2]) clay(g, oval(x, 50, 9, 5.5), '#4a3040', 44, 56, 1);
    two((s) => { const x = -12; clay(g, path((p) => { p.moveTo(x + s * 8, -30); p.lineTo(x + s * 32, -56); p.quadraticCurveTo(x + s * 40, -52, x + s * 37, -14); }), c, -56, -14, 3); fill(g, path((p) => { p.moveTo(x + s * 24, -47); p.lineTo(x + s * 32, -56); p.quadraticCurveTo(x + s * 39, -53, x + s * 38.6, -40); }), '#4a3040'); });
    const k = path((p) => { p.moveTo(-12, -40); p.bezierCurveTo(12, -40, 28, -26, 30, -4); p.quadraticCurveTo(8, 2, -6, 20); p.quadraticCurveTo(-12, 24, -18, 20); p.quadraticCurveTo(-32, 2, -54, -4); p.bezierCurveTo(-52, -26, -36, -40, -12, -40); }); clay(g, k, c, -40, 22, 4); inde(g, k, () => two((s) => fill(g, path((p) => { p.moveTo(-12, 30); p.quadraticCurveTo(-12 + s * 2, -6, -12 + s * 22, -10); p.quadraticCurveTo(-12 + s * 34, -12, -12 + s * 50, -8); p.lineTo(-12 + s * 40, 26); }), '#fff6e6'))); eyes(g, -12, -13, 32, 5.8); clay(g, oval(-12, 17, 6.5, 5.5), '#4a3040', 11, 23, 1);
  }],
  slange: [-0.2, -4.3, 0.94, (g) => {
    const c = '#5cc25a', prik = (f: (t: number) => P2, a: number, b: number, n: number, r: number) => { for (let i = 0; i <= n; i++) { const [x, y] = f(a + ((b - a) * i) / n); fill(g, circle(x, y, r), i % 2 ? '#ff8a3d' : '#ffe14a'); } };
    fill(g, oval(0, 48, 56, 7), 'rgba(217,166,102,.55)'); clay(g, tube(kurve(24, 40, 46, 46, 60, 40, 54, 22), (t) => 7 * (1 - t) + 1.5), c, 22, 48, 1);
    for (const [y, rx, ry] of [[34, 44, 15], [18, 35, 13], [4, 26, 11]]) { const o = oval(0, y, rx, ry); clay(g, o, c, y - ry, y + ry, 4); inde(g, o, () => prik((t) => [(t - 0.5) * rx * 2, y + 3 - (t - 0.5) ** 2 * 8], 0.06, 0.94, ry > 14 ? 6 : 4, 5)); }
    const n = kurve(10, 0, 26, -22, 4, -22, -10, -34); clay(g, tube(n, () => 10), c, -44, 4, 3); prik(n, 0.3, 0.75, 1, 4);
    line(g, '#e9304a', 3.4, (q) => { q.moveTo(-34, -26); q.quadraticCurveTo(-42, -22, -46, -24); q.lineTo(-55, -28); q.moveTo(-46, -24); q.lineTo(-54, -17); }); clay(g, path((p) => { p.moveTo(-38, -28); p.bezierCurveTo(-40, -48, -10, -58, 6, -44); p.bezierCurveTo(16, -32, 4, -18, -14, -18); p.bezierCurveTo(-28, -18, -38, -20, -38, -28); }), c, -52, -18, 3); fill(g, oval(0, -45, 6, 4, 0.5), '#ffe14a'); eyes(g, -15, -36, 0.5, 5.4, {}, true); line(g, INK, 2.4, (q) => { q.moveTo(-34, -27); q.quadraticCurveTo(-22, -21, -12, -26); });
  }],
  blomst: [0.1, 1.3, 0.94, (g) => {
    line(g, '#3f9e52', 7, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(4, 30, 0, 55); }); two((s) => { g.save(); g.scale(s, 1); leaf(g, 2, s > 0 ? 46 : 38, -0.35, 1, BLAD); g.restore(); });
    for (let i = 0; i < 7; i++) at(g, 0, -17, (i / 7) * TAU, 1, () => clay(g, oval(0, -24, 13.5, 16), i % 2 ? '#ff7fae' : '#ff96be', -40, -8, 2)); clay(g, circle(0, -17, 16), '#ffcb3a', -33, -1, 3); eyes(g, 0, -20, 13, 3.4); mouth(g, 0, -13.5, 9, 0);
  }],
  fe: [-2.4, 2, 0.95, (g) => {
    const h = '#fbd2b0'; two((s) => { for (const [x, y, a, b, r] of [[31, -14, 24, 16, -0.62], [27, 14, 17, 12, 0.5]]) { const v = oval(s * x, y, a, b, s * r); kant(g, v, '#8f9be8', 3); fill(g, v, '#cfe3ff'); fill(g, oval(s * x * 1.05, y, a * 0.55, b * 0.5, s * r), '#f1ddff'); } });
    two((s) => { line(g, h, 6.5, (q) => { q.moveTo(s * 5, 32); q.lineTo(s * 6, 48); }); clay(g, oval(s * 7, 50, 6.5, 4.5), '#ff6fa0', 45, 55, 1); }); line(g, h, 7, (q) => { q.moveTo(-9, 4); q.quadraticCurveTo(-20, 12, -20, 20); q.moveTo(9, 4); q.quadraticCurveTo(24, 6, 32, -8); });
    clay(g, path((p) => { p.moveTo(-9, -2); p.lineTo(9, -2); p.bezierCurveTo(12, 14, 22, 22, 25, 32); p.quadraticCurveTo(18, 40, 12, 34); p.quadraticCurveTo(6, 43, 0, 35); p.quadraticCurveTo(-6, 43, -12, 34); p.quadraticCurveTo(-18, 40, -25, 32); p.bezierCurveTo(-22, 22, -12, 14, -9, -2); }), '#ff8fba', -2, 40, 3);
    clay(g, circle(0, -48, 9), '#ffc531', -57, -39, 2); clay(g, circle(0, -23, 20), h, -43, -3, 3); clay(g, path((p) => { p.moveTo(-22, -18); p.bezierCurveTo(-27, -54, 27, -54, 22, -18); p.quadraticCurveTo(16, -33, 2, -34); p.quadraticCurveTo(-14, -32, -22, -18); }), '#ffc531', -46, -18, 2); for (const x of [-9, 0, 9]) fill(g, circle(x, -40 + Math.abs(x) * 0.15, 3.6), x ? '#ff8fba' : '#fffaf0');
    eyes(g, 0, -20, 17, 4.4); cheeks(g, 0, -12, 26, 6); mouth(g, 0, -13, 9, 0.5); line(g, '#a9714b', 3.6, (q) => { q.moveTo(28, 2); q.lineTo(42, -30); }); fill(g, circle(32, -9, 5), h); at(g, 44, -38, 0.3, 1, () => { kant(g, shapePath('stjerne', 13), '#f0a01e', 2.5); fill(g, shapePath('stjerne', 13), '#ffd93f'); }); for (const [x, y, r] of [[56, -18, 5], [28, -52, 5.5], [-46, 42, 5]]) glimt(g, x, y, r, '#ffb52e');
  }],
  robot: [0.1, -0.1, 1, (g) => {
    const c = '#8fb4d9'; line(g, '#6f7fa8', 4, (q) => { q.moveTo(0, -38); q.lineTo(0, -48); }); clay(g, circle(0, -50, 6), '#ff6258', -56, -44, 1.5); two((s) => { clay(g, box(s * 14 - 7, 36, 14, 18, 4), '#6f7fa8', 36, 54, 2); line(g, '#6f7fa8', 7, (q) => { q.moveTo(s * 28, 12); q.quadraticCurveTo(s * 44, 12, s * 43, 24); }); line(g, '#ff9a3d', 6, (q) => q.arc(s * 43, 33, 7, -0.9 - Math.PI / 2 + 1.7, Math.PI * 1.5 - 0.8)); clay(g, box(s * 34 - 5, -26, 10, 16, 4), '#ff9a3d', -26, -10, 1.5); });
    clay(g, box(-29, 4, 58, 38, 10), c, 4, 42, 4); clay(g, box(-34, -40, 68, 46, 14), c, -40, 6, 4); fill(g, box(-26, -32, 52, 30, 9), '#2f3b63'); two((s) => { fill(g, circle(s * 12, -20, 6.5), '#7ff0e0'); fill(g, circle(s * 12 - 2, -22, 2.2), '#ffffff'); }); line(g, '#7ff0e0', 3, (q) => { q.moveTo(-8, -9); q.quadraticCurveTo(0, -4, 8, -9); });
    fill(g, box(-20, 12, 40, 21, 5), '#e4eefb'); for (const [x, k] of [[-11, '#ff6258'], [0, '#ffcb3a'], [11, '#4fbf63']] as const) clay(g, circle(x, 22.5, 4.6), k, 18, 27, 1);
  }],
  drage: [-1.1, -0.2, 0.95, (g) => {
    const c = '#57bf6a', v = '#ff9a3d'; two((s) => { const q = path((p) => { p.moveTo(s * 12, 8); p.quadraticCurveTo(s * 26, -30, s * 54, -34); p.quadraticCurveTo(s * 58, -14, s * 52, 6); p.quadraticCurveTo(s * 44, 0, s * 38, 10); p.quadraticCurveTo(s * 30, 6, s * 20, 22); }); clay(g, q, v, -34, 22, 3); line(g, dark(v, 0.2), 2.5, (k) => { k.moveTo(s * 16, 8); k.lineTo(s * 50, -28); k.moveTo(s * 18, 10); k.lineTo(s * 39, 5); }); });
    clay(g, tube(kurve(10, 40, 34, 56, 56, 48, 48, 26), (t) => 9 * (1 - t) + 2), c, 26, 54, 2); fill(g, poly(38, 28, 49, 14, 57, 29), v);
    for (const [x, y, r] of [[0, -54, 0]]) at(g, x, y, r, 1, () => fill(g, poly(-6, 12, 0, -3, 6, 12), v)); two((s) => clay(g, path((p) => { p.moveTo(s * 12, -36); p.quadraticCurveTo(s * 14, -52, s * 26, -55); p.quadraticCurveTo(s * 30, -42, s * 24, -32); }), '#f0cd94', -55, -32, 2));
    clay(g, oval(0, 28, 26, 25), c, 3, 53, 4); const m = oval(0, 31, 16, 20); fill(g, m, '#ffe9a8'); inde(g, m, () => line(g, '#e8c260', 2.6, (q) => { for (const y of [22, 31, 40]) { q.moveTo(-20, y); q.quadraticCurveTo(0, y + 4, 20, y); } })); two((s) => clay(g, oval(s * 16, 50, 12, 6.5), c, 43, 57, 1.5));
    clay(g, path((p) => { p.moveTo(0, -44); p.bezierCurveTo(24, -44, 30, -26, 29, -14); p.bezierCurveTo(34, 8, 16, 14, 0, 14); p.bezierCurveTo(-16, 14, -34, 8, -29, -14); p.bezierCurveTo(-30, -26, -24, -44, 0, -44); }), c, -44, 14, 4); fill(g, oval(0, 1, 22, 11), light(c, 0.3)); two((s) => fill(g, oval(s * 9, -3, 3, 4), '#2f7a45')); eyes(g, 0, -20, 30, 6.8, {}, true); mouth(g, 0, 4, 18, 0);
  }],
  krone: [0.1, 0.9, 0.92, (g) => {
    fill(g, oval(0, -4, 38, 14), '#b83348'); clay(g, path((p) => { p.moveTo(-46, 36); p.lineTo(-53, -22); p.lineTo(-27, 4); p.lineTo(0, -40); p.lineTo(27, 4); p.lineTo(53, -22); p.lineTo(46, 36); p.quadraticCurveTo(0, 48, -46, 36); }), GULD, -40, 42, 6);
    for (const [x, y, r] of [[-52, -26, 7], [0, -44, 8.5], [52, -26, 7]]) clay(g, circle(x, y, r), '#ffd75e', y - r, y + r, 1.5); const b = path((p) => { p.moveTo(-47, 22); p.quadraticCurveTo(0, 34, 47, 22); p.lineTo(45, 39); p.quadraticCurveTo(0, 51, -45, 39); }); clay(g, b, '#ffd75e', 22, 46, 2);
    for (const [x, y, k] of [[-28, 32, '#3f9cf0'], [28, 32, '#3f9cf0'], [0, 36, '#4fbf63']] as const) clay(g, circle(x, y, 5.5), k, y - 6, y + 6, 1); clay(g, oval(0, 6, 9, 11), '#ec4a5a', -5, 17, 2); gloss(g, -3, 1, 2.4, 4, 0.4, 0.7); two((s) => fill(g, circle(s * 28, 14, 3.4), '#fff0b0'));
  }],
  ring: [0.9, 3.8, 0.94, (g) => {
    clay(g, path((p) => { p.arc(0, 20, 35, 0, TAU); p.moveTo(24, 20); p.arc(0, 20, 24, 0, TAU, true); }), GULD, -15, 55, 5); clay(g, path((p) => { p.moveTo(-17, -24); p.lineTo(17, -24); p.lineTo(12, -8); p.quadraticCurveTo(0, -13, -12, -8); }), '#ffd75e', -24, -8, 2);
    const d = path((p) => { p.moveTo(-17, -55); p.lineTo(17, -55); p.lineTo(31, -41); p.lineTo(0, -12); p.lineTo(-31, -41); p.closePath(); }); kant(g, d, '#3fa7e0', 3); clay(g, d, '#7fdcff', -55, -12, 0); fill(g, poly(-17, -55, -11, -41, -31, -41), '#c4f1ff'); fill(g, poly(-17, -55, 17, -55, 11, -41, -11, -41), '#e9fbff'); fill(g, poly(17, -55, 31, -41, 11, -41), '#9fe5ff'); fill(g, poly(-11, -41, 11, -41, 0, -12), '#a9ebff'); fill(g, poly(11, -41, 31, -41, 0, -12), '#4fbcec'); glimt(g, 32, -52, 9, '#9fdcf7'); glimt(g, -36, -28, 7, '#9fdcf7');
  }],
  hjerte: [0.1, -6.3, 1.05, (g) => { clay(g, path((p) => heartPath(p, 54)), '#ee3f56', -42, 51, 8); gloss(g, -27, -18, 8, 13, 0.6, 0.6); }],
  sok: [9.2, 0.7, 1, (g) => {
    const p = path((q) => { q.moveTo(-18, -40); q.lineTo(22, -40); q.lineTo(22, 6); q.bezierCurveTo(22, 40, -2, 40, -18, 50); q.bezierCurveTo(-38, 60, -56, 40, -42, 26); q.bezierCurveTo(-32, 16, -18, 14, -18, -2); q.closePath(); }); clay(g, p, '#4fb3e8', -40, 54, 6);
    inde(g, p, () => { for (const y of [-26, -10, 6]) line(g, y === -10 ? '#fffaf0' : '#ffd23f', 7.5, (q) => { q.moveTo(-30, y); q.lineTo(34, y); }); clay(g, circle(26, 26, 17), '#ff7a5e', 9, 43, 2); clay(g, circle(-46, 42, 21), '#ff7a5e', 20, 62, 2); line(g, '#fffaf0', 6, (q) => { q.moveTo(-20, 14); q.lineTo(-4, 50); }); });
    clay(g, box(-22, -54, 48, 19, 6), '#ff7a5e', -54, -35, 3); line(g, 'rgba(120,40,30,.22)', 2.4, (q) => { for (let x = -13; x < 24; x += 8) { q.moveTo(x, -50); q.lineTo(x, -39); } });
  }],
  // Elins bogstav
  elefant: [0.1, 0.4, 0.97, (g) => {
    const c = '#8eaede', d = '#7596cc';
    two((s) => { const o = path((p) => { p.moveTo(s * 18, -34); p.bezierCurveTo(s * 34, -56, s * 57, -44, s * 56, -14); p.bezierCurveTo(s * 55, 12, s * 40, 30, s * 26, 16); p.quadraticCurveTo(s * 18, 6, s * 18, -34); }); clay(g, o, d, -50, 24, 4); fill(g, path((p) => { p.moveTo(s * 25, -30); p.bezierCurveTo(s * 36, -44, s * 49, -34, s * 48, -13); p.bezierCurveTo(s * 47, 6, s * 38, 18, s * 30, 9); p.quadraticCurveTo(s * 24, 0, s * 25, -30); }), '#ffb7c6'); });
    two((s) => { const o = path((p) => { p.moveTo(s * 12, 14); p.quadraticCurveTo(s * 22, 24, s * 27, 38); p.quadraticCurveTo(s * 11, 38, s * 4, 22); }); kant(g, o, '#d9c9a4', 3); fill(g, o, '#fff6dd'); });
    clay(g, path((p) => { p.moveTo(0, -46); p.bezierCurveTo(27, -46, 36, -24, 34, -4); p.bezierCurveTo(32, 18, 17, 25, 0, 25); p.bezierCurveTo(-17, 25, -32, 18, -34, -4); p.bezierCurveTo(-36, -24, -27, -46, 0, -46); }), c, -46, 25, 6);
    const f = kurve(0, 0, -2, 42, 10, 62, 27, 40), r = tube(f, (t) => 13.5 * Math.sqrt(Math.min(1, t * 9)) - t * 6); clay(g, r, light(c, 0.07), 0, 54, 3); inde(g, r, () => { for (const t of [0.24, 0.4, 0.56, 0.72]) { const [x, y] = f(t), k = (t - 0.2) * 1.5; line(g, 'rgba(58,84,140,.34)', 2.6, (q) => { q.moveTo(x - 15 * Math.cos(k), y + 13 * Math.sin(k)); q.quadraticCurveTo(x + 2, y + 4, x + 15 * Math.cos(k), y - 13 * Math.sin(k)); }); } });
    clay(g, oval(28.5, 38, 9, 6, 0.55), light(c, 0.22), 32, 44, 1.5); fill(g, oval(29, 37, 4.6, 2.4, 0.55), '#4b659c');
    line(g, d, 4.5, (q) => { q.moveTo(-3, -45); q.quadraticCurveTo(-6, -53, -11, -54); q.moveTo(2, -45); q.quadraticCurveTo(3, -54, 9, -56); });
    eyes(g, 0, -13, 38, 7.4); cheeks(g, 0, 4, 48, 10);
  }],
  egern: [0.4, 0.2, 0.98, (g) => {
    const c = '#d2683a', b = '#fff0d8', h = '#8a4a2c', t = path((p) => { p.moveTo(6, 52); p.bezierCurveTo(44, 58, 60, 30, 48, 4); p.bezierCurveTo(42, -10, 46, -18, 52, -24); p.bezierCurveTo(60, -40, 42, -58, 24, -52); p.bezierCurveTo(8, -46, 6, -26, 14, -8); p.bezierCurveTo(22, 14, 18, 26, 6, 32); });
    clay(g, t, '#e07f46', -54, 54, 6); inde(g, t, () => { line(g, '#f6b07c', 9, (q) => { q.moveTo(20, 50); q.bezierCurveTo(46, 40, 36, 10, 30, -6); q.bezierCurveTo(24, -26, 26, -36, 38, -38); }); for (const [x, y, k] of [[45, 28, 0.5], [47, -34, -0.4], [15, -36, 0.8]]) at(g, x, y, k, 1, () => line(g, 'rgba(138,62,30,.3)', 2.6, (q) => { q.moveTo(-6, -4); q.quadraticCurveTo(0, 0, -4, 8); })); });
    clay(g, path((p) => { p.moveTo(-34, 4); p.bezierCurveTo(-46, 38, -40, 54, -13, 54); p.bezierCurveTo(16, 54, 24, 38, 10, 4); }), c, 0, 54, 5); fill(g, oval(-13, 33, 15, 18), b); for (const x of [-26, 1]) clay(g, oval(x, 51, 12, 5.5), h, 45, 57, 1.5);
    two((s) => { const x = -13; fill(g, path((p) => { p.moveTo(x + s * 13, -40); p.quadraticCurveTo(x + s * 20, -50, x + s * 32, -57); p.quadraticCurveTo(x + s * 33, -46, x + s * 29, -34); }), h); clay(g, path((p) => { p.moveTo(x + s * 6, -30); p.quadraticCurveTo(x + s * 18, -54, x + s * 28, -44); p.quadraticCurveTo(x + s * 33, -34, x + s * 27, -16); }), c, -50, -16, 3); fill(g, path((p) => { p.moveTo(x + s * 15, -31); p.quadraticCurveTo(x + s * 21, -44, x + s * 25, -38); p.quadraticCurveTo(x + s * 27, -32, x + s * 24, -23); }), '#ffb79a'); });
    const k = oval(-13, -9, 34, 27); clay(g, k, c, -36, 18, 5); inde(g, k, () => { two((s) => fill(g, oval(-13 + s * 11, 9, 16, 14), b)); }); eyes(g, -13, -11, 36, 7.2); cheeks(g, -13, 5, 48, 9);
    fill(g, box(-17, 9, 8, 8, 2), '#ffffff'); line(g, 'rgba(59,47,74,.35)', 1.4, (q) => { q.moveTo(-13, 10); q.lineTo(-13, 16); }); clay(g, oval(-13, 0, 5.5, 4.4), '#5a2f34', -5, 5, 1); snude(g, -13, 7, 8);
    // Agernet i poterne
    clay(g, path((p) => { p.moveTo(-24, 30); p.quadraticCurveTo(-24, 46, -13, 50); p.quadraticCurveTo(-2, 46, -2, 30); }), '#d9a04c', 28, 50, 3); clay(g, path((p) => { p.moveTo(-28, 31); p.quadraticCurveTo(-26, 20, -13, 20); p.quadraticCurveTo(0, 20, 2, 31); p.quadraticCurveTo(-13, 36, -28, 31); }), h, 20, 34, 2.5); line(g, h, 4, (q) => { q.moveTo(-13, 21); q.lineTo(-11, 15); });
    two((s) => clay(g, oval(-13 + s * 14, 36, 8, 6, s * 0.5), c, 30, 42, 2));
  }],
  // -il, -ost, -e
  bil: [0, -3, 1, (g) => {
    const c = '#ec5148'; clay(g, path((p) => { p.moveTo(-34, -6); p.quadraticCurveTo(-26, -40, -8, -40); p.lineTo(12, -40); p.quadraticCurveTo(28, -40, 36, -6); }), light(c, 0.12), -40, -4, 3);
    fill(g, path((p) => { p.moveTo(-26, -7); p.quadraticCurveTo(-20, -32, -8, -32); p.lineTo(-1, -32); p.lineTo(-1, -7); }), '#c8ecfb'); fill(g, path((p) => { p.moveTo(6, -7); p.lineTo(6, -32); p.lineTo(12, -32); p.quadraticCurveTo(22, -32, 28, -7); }), '#c8ecfb');
    clay(g, path((p) => { p.moveTo(-55, 24); p.lineTo(-55, 8); p.quadraticCurveTo(-54, -8, -36, -9); p.lineTo(38, -9); p.quadraticCurveTo(56, -6, 56, 10); p.lineTo(56, 24); p.quadraticCurveTo(56, 30, 50, 30); p.lineTo(-49, 30); p.quadraticCurveTo(-55, 30, -55, 24); }), c, -9, 30, 5);
    fill(g, oval(51, 6, 5, 7), '#fff6c9'); fill(g, oval(-52, 6, 3.5, 6), '#ffb52e'); fill(g, box(8, -1, 13, 4.5, 2), dark(c, 0.3)); line(g, dark(c, 0.22), 2.4, (q) => { q.moveTo(2, -6); q.lineTo(2, 22); }); line(g, 'rgba(255,255,255,.55)', 4, (q) => { q.moveTo(-42, 0); q.lineTo(-14, 0); });
    for (const x of [-30, 32]) { fill(g, circle(x, 28, 18.5), dark(c, 0.35)); clay(g, circle(x, 31, 16), '#4d4260', 15, 47, 3); clay(g, circle(x, 31, 8), '#e6e3f2', 23, 39, 1.5); }
  }],
  pil: [0, 0, 1, (g) => at(g, 0, 0, -0.72, 1, () => {
    clay(g, box(-46, -5, 82, 10, 5), '#c98a4e', -5, 5, 2); clay(g, path((p) => { p.moveTo(30, -21); p.quadraticCurveTo(52, -12, 68, 0); p.quadraticCurveTo(52, 12, 30, 21); p.quadraticCurveTo(38, 0, 30, -21); }), '#9aa3bd', -21, 21, 4);
    two((s) => { for (const [x, c] of [[-60, '#ec5148'], [-46, '#ffcb3a'], [-32, '#ec5148']] as const) clay(g, path((p) => { p.moveTo(x + 14, 0); p.lineTo(x, s * 20); p.lineTo(x + 15, s * 20); p.lineTo(x + 28, 0); }), c, s < 0 ? -20 : 0, s < 0 ? 0 : 20, 1.5); });
  })],
  ost: [0, 0, 1, (g) => {
    const c = '#ffc93a', s = path((p) => { p.moveTo(-54, 2); p.lineTo(54, -4); p.lineTo(54, 34); p.quadraticCurveTo(54, 40, 47, 40); p.lineTo(-47, 42); p.quadraticCurveTo(-54, 42, -54, 36); });
    clay(g, path((p) => { p.moveTo(-55, 4); p.quadraticCurveTo(-54, -2, -46, -6); p.lineTo(26, -42); p.quadraticCurveTo(48, -36, 55, -3); p.closePath(); }), light(c, 0.42), -42, 4, 3); clay(g, s, c, -4, 42, 6);
    inde(g, s, () => { for (const [x, y, r] of [[-30, 20, 9], [2, 30, 7], [26, 12, 11], [-4, 6, 6], [50, 34, 7]]) { fill(g, circle(x, y, r), '#e09a1c'); fill(g, oval(x + 1, y + 2, r * 0.82, r * 0.76), '#f2b02a'); } });
    for (const [x, y, a, b] of [[14, -22, 9, 5], [-14, -10, 7, 3.6], [34, -14, 5, 3]]) { fill(g, oval(x, y, a, b, -0.3), '#f0bb45'); }
  }],
  kost: [0, 0, 1, (g) => at(g, 0, 0, 0.5, 1, () => {
    clay(g, box(-5, -66, 10, 82, 5), '#c98a4e', -66, 16, 2); fill(g, circle(0, -61, 2.4), '#7a4a35');
    const b = path((p) => { p.moveTo(-15, 12); p.bezierCurveTo(-19, 28, -30, 40, -34, 58); p.quadraticCurveTo(0, 68, 34, 58); p.bezierCurveTo(30, 40, 19, 28, 15, 12); p.closePath(); }); clay(g, b, '#f0b84a', 12, 64, 5);
    inde(g, b, () => { for (const x of [-22, -11, 0, 11, 22]) line(g, 'rgba(160,100,30,.45)', 2.8, (q) => { q.moveTo(x * 0.5, 24); q.quadraticCurveTo(x * 0.8, 40, x * 1.25, 66); }); }); clay(g, box(-18, 8, 36, 12, 6), '#ec5148', 8, 20, 2.5); line(g, '#ffd75e', 3, (q) => { q.moveTo(-14, 25); q.lineTo(14, 25); });
  })],
  ske: [0, 0, 1, (g) => at(g, 0, 0, 0.66, 1, () => {
    const c = '#aab4cf'; clay(g, path((p) => { p.moveTo(-4.5, -20); p.quadraticCurveTo(-3, 20, -8, 56); p.quadraticCurveTo(-8, 66, 0, 66); p.quadraticCurveTo(8, 66, 8, 56); p.quadraticCurveTo(3, 20, 4.5, -20); }), c, -20, 66, 3);
    clay(g, oval(0, -38, 21, 28), c, -66, -10, 4); fill(g, oval(0, -38, 15, 21.5), dark(c, 0.16)); fill(g, oval(1.5, -34, 13, 17), light(c, 0.28)); gloss(g, -7, -47, 4, 8, 0.3, 0.95); line(g, 'rgba(255,255,255,.75)', 2.6, (q) => { q.moveTo(-2, 22); q.quadraticCurveTo(-2.4, 40, -3.6, 54); });
  })],
  te: [-2, -1, 1, (g) => {
    damp(g, -20, -18, 26); damp(g, 2, -22, 28); damp(g, 24, -18, 24); const c = '#35b6a4';
    fill(g, oval(0, 48, 52, 8), '#d5dcf0'); clay(g, oval(0, 45, 52, 8), WHITE, 37, 53, 2); kant(g, oval(0, 45, 52, 8), '#cfd8ee', 2);
    line(g, dark(c, 0.12), 9, (q) => { q.moveTo(36, 2); q.bezierCurveTo(62, -4, 60, 28, 28, 28); });
    const k = path((p) => { p.moveTo(-42, -10); p.bezierCurveTo(-42, 26, -30, 43, 0, 43); p.bezierCurveTo(30, 43, 42, 26, 42, -10); }); clay(g, k, c, -10, 43, 6); inde(g, k, () => { for (const x of [-26, 26]) at(g, x, 14, 0, 1, () => fill(g, shapePath('hjerte', 7), '#fffaf0')); });
    clay(g, oval(0, -10, 42, 10), '#fffaf0', -20, 0, 1.5); fill(g, oval(0, -9, 36, 7.4), '#b8682c'); fill(g, oval(-10, -10, 13, 2.8), '#d98a48');
    line(g, '#fffaf0', 2.6, (q) => { q.moveTo(-4, -6); q.quadraticCurveTo(-3, 4, 0, 10); }); clay(g, box(-10, 9, 21, 24, 4), '#ffe9a8', 9, 33, 2); at(g, 0.5, 22, 0, 1, () => fill(g, shapePath('hjerte', 5.6), '#ec5148'));
  }],
  // -ose, -ok (sok), -y
  rose: [0, 0, 1, (g) => {
    const c = '#e2364c'; line(g, '#3f9e55', 7, (q) => { q.moveTo(2, 10); q.quadraticCurveTo(-4, 34, 3, 58); }); leaf(g, 0, 40, 0.1, 1.15, '#4fbf63'); at(g, -2, 48, 0, 1, () => { g.scale(-1, 1); leaf(g, 0, 0, -0.1, 1.1, '#4fbf63'); });
    for (const a of [-0.9, 0, 0.9]) at(g, 0, 8, a, 1, () => fill(g, poly(-6, 0, 0, 20, 6, 0), '#3f9e55'));
    two((s) => clay(g, path((p) => { p.moveTo(0, 14); p.bezierCurveTo(s * 34, 16, s * 48, -10, s * 38, -34); p.quadraticCurveTo(s * 14, -34, 0, -8); }), c, -36, 16, 4)); clay(g, path((p) => { p.moveTo(-28, -34); p.bezierCurveTo(-34, -2, -20, 16, 0, 16); p.bezierCurveTo(20, 16, 34, -2, 28, -34); p.quadraticCurveTo(0, -22, -28, -34); }), light(c, 0.1), -34, 16, 5);
    clay(g, oval(0, -36, 27, 18), dark(c, 0.14), -54, -18, 3); clay(g, oval(1, -38, 18, 12), light(c, 0.1), -50, -26, 2); line(g, dark(c, 0.34), 3.6, (q) => { q.moveTo(10, -38); q.bezierCurveTo(8, -48, -10, -46, -10, -37); q.bezierCurveTo(-10, -28, 14, -27, 20, -38); }); gloss(g, -18, -10, 4, 9, 0.2, 0.4);
  }],
  pose: [0, 1, 1, (g) => {
    const c = '#d9a066'; two((s) => line(g, s < 0 ? '#a9714b' : '#c98a4e', 6, (q) => { q.moveTo(-17, -24 + s * 2); q.bezierCurveTo(-18, -62 + s * 3, 18, -62 + s * 3, 17, -24 + s * 2); }));
    fill(g, poly(-36, -26, 36, -26, 32, -18, -32, -18), dark(c, 0.4)); const p = path((q) => { q.moveTo(-40, -22); q.lineTo(-34, 48); q.quadraticCurveTo(-34, 55, -27, 55); q.lineTo(27, 55); q.quadraticCurveTo(34, 55, 34, 48); q.lineTo(40, -22); for (let i = 0; i < 8; i++) q.lineTo(35 - i * 10, i % 2 ? -22 : -15); q.closePath(); }); clay(g, p, c, -22, 55, 6);
    inde(g, p, () => { line(g, 'rgba(110,65,35,.22)', 3, (q) => { q.moveTo(23, -20); q.lineTo(19, 34); q.lineTo(36, 56); q.moveTo(19, 34); q.lineTo(-36, 34); }); }); at(g, -5, 12, -0.08, 1, () => fill(g, shapePath('stjerne', 17), '#ffe07a'));
  }],
  kok: [0, 1, 0.98, (g) => {
    hvid(g, path((p) => { p.moveTo(-46, 54); p.bezierCurveTo(-46, 38, -28, 32, 0, 32); p.bezierCurveTo(28, 32, 46, 38, 46, 54); }), 32, 54, 3); clay(g, path((p) => { p.moveTo(-22, 32); p.quadraticCurveTo(0, 44, 22, 32); p.lineTo(8, 50); p.lineTo(0, 42); p.lineTo(-8, 50); }), '#ec5148', 32, 50, 2);
    two((s) => clay(g, circle(s * 32, 6, 8), '#f6c199', -2, 14, 2)); clay(g, box(-31, -20, 62, 62, 28), '#fbd2b0', -20, 42, 5); two((s) => fill(g, box(s * 28 - 5, -14, 10, 17, 4), '#8a5a3b'));
    hvid(g, path((p) => { p.moveTo(-28, -14); p.lineTo(-30, -26); p.bezierCurveTo(-56, -30, -48, -58, -26, -50); p.bezierCurveTo(-18, -66, 18, -66, 26, -50); p.bezierCurveTo(48, -58, 56, -30, 30, -26); p.lineTo(28, -14); p.quadraticCurveTo(0, -7, -28, -14); }), -62, -8, 5); line(g, KANT, 3, (q) => { q.moveTo(-29, -24); q.quadraticCurveTo(0, -17, 29, -24); q.moveTo(-12, -28); q.lineTo(-13, -42); q.moveTo(12, -28); q.lineTo(13, -42); });
    eyes(g, 0, 6, 28, 6); cheeks(g, 0, 18, 44, 9); clay(g, oval(0, 15, 6.5, 6), '#f3b58b', 9, 21, 1.5); mouth(g, 0, 27, 17, 0.4); two((s) => fill(g, path((p) => { p.moveTo(0, 21); p.quadraticCurveTo(s * 9, 16, s * 20, 21); p.quadraticCurveTo(s * 10, 28, 0, 24); }), '#8a5a3b'));
  }],
  sky: [0, 2, 1, (g) => {
    const p = path((q) => { q.moveTo(-34, 32); q.bezierCurveTo(-60, 32, -62, -2, -38, -4); q.bezierCurveTo(-40, -30, -14, -40, 0, -26); q.bezierCurveTo(14, -46, 44, -32, 38, -8); q.bezierCurveTo(62, -8, 62, 32, 36, 32); q.closePath(); }); kant(g, p, '#a9bfe6', 5); clay(g, p, '#dbe8fb', -40, 32, 8); inde(g, p, () => { fill(g, oval(-14, -18, 20, 9, -0.4), 'rgba(255,255,255,.85)'); fill(g, oval(26, -20, 10, 6, 0.3), 'rgba(255,255,255,.75)'); }); eyes(g, 0, 4, 30, 6); cheeks(g, 0, 14, 48, 10); mouth(g, 0, 14, 14, 0);
  }],
  paraply: [0, 0, 1, (g) => {
    line(g, '#8d5a3a', 6.5, (q) => { q.moveTo(0, -46); q.lineTo(0, 42); q.bezierCurveTo(0, 58, 20, 58, 20, 42); }); fill(g, box(-2.6, -58, 5.2, 14, 2.6), '#8d5a3a');
    const top = (a: number, b: number, c: string) => { const p = path((q) => { q.moveTo(a, 6); q.bezierCurveTo(a * 0.98, -30, a * 0.4, -48, 0, -49); q.bezierCurveTo(b * 0.4, -48, b * 0.98, -30, b, 6); const m = (a + b) / 2; q.quadraticCurveTo(m, -8, a, 6); }); clay(g, p, c, -49, 6, 3); }; top(-56, 56, '#ff8fba'); top(-56, -30, '#ffcb3a'); top(-30, 0, '#ec5148'); top(0, 30, '#3f9cf0'); top(30, 56, '#4fbf63'); gloss(g, -30, -26, 5, 10, 0.8, 0.45);
  }],
  // -ul, -ejl
  fugl: [0, 0, 1, (g) => {
    const c = '#3f9cf0'; for (const x of [-4, 10]) line(g, '#f58a26', 4.5, (q) => { q.moveTo(x, 40); q.lineTo(x, 53); q.moveTo(x - 7, 55); q.lineTo(x, 52); q.lineTo(x + 7, 55); });
    clay(g, path((p) => { p.moveTo(26, 10); p.lineTo(58, -8); p.lineTo(56, 8); p.lineTo(60, 20); p.lineTo(30, 30); }), dark(c, 0.14), -8, 30, 3); clay(g, path((p) => { p.moveTo(-42, -16); p.bezierCurveTo(-42, -54, 8, -56, 14, -22); p.bezierCurveTo(20, 0, 46, 0, 42, 18); p.bezierCurveTo(36, 48, -14, 52, -32, 28); p.bezierCurveTo(-42, 12, -42, 0, -42, -16); }), c, -50, 46, 7);
    fill(g, oval(-14, 24, 21, 18, 0.2), '#ffe7bd'); clay(g, path((p) => { p.moveTo(-4, 2); p.bezierCurveTo(14, -10, 34, 6, 48, 8); p.bezierCurveTo(36, 32, 4, 34, -4, 2); }), dark(c, 0.2), 0, 30, 3); clay(g, poly(-38, -24, -59, -17, -38, -11), '#ff9a3d', -26, -10, 2);
    line(g, dark(c, 0.15), 4.5, (q) => { q.moveTo(-12, -44); q.quadraticCurveTo(-12, -54, -4, -57); q.moveTo(-8, -45); q.quadraticCurveTo(-4, -52, 4, -52); }); eyes(g, -20, -22, 0.5, 7); cheeks(g, -12, -8, 1, 9, '#ff7f8f', 0.55);
  }],
  hjul: [0, 0, 1, (g) => {
    const c = '#4d4260'; clay(g, circle(0, 0, 54), c, -54, 54, 6); for (let i = 0; i < 16; i++) at(g, 0, 0, (i / 16) * TAU, 1, () => fill(g, box(-3.5, -56, 7, 8, 2), dark(c, 0.35))); fill(g, circle(0, 0, 39), '#ffcb3a'); clay(g, circle(0, 0, 36), '#cfe6f7', -36, 36, 2);
    for (let i = 0; i < 8; i++) at(g, 0, 0, (i / 8) * TAU, 1, () => line(g, '#8f9bbb', 4, (q) => { q.moveTo(0, -8); q.lineTo(0, -35); })); g.strokeStyle = '#ffb52e'; g.lineWidth = 6; g.stroke(circle(0, 0, 36)); clay(g, circle(0, 0, 11), '#ec5148', -11, 11, 2.5); line(g, 'rgba(255,255,255,.35)', 5, (q) => q.arc(0, 0, 47, 3.5, 4.6));
  }],
  snegl: [0, 3, 1, (g) => {
    const b = '#f2c39a'; for (const [x, y] of [[-46, -34], [-28, -38]]) { line(g, b, 5.5, (q) => { q.moveTo(-36, -6); q.lineTo(x, y); }); clay(g, circle(x, y, 7), light(b, 0.3), y - 7, y + 7, 1.5); fill(g, circle(x - 1, y, 3.6), INK); fill(g, circle(x - 2.2, y - 1.4, 1.3), '#fff'); }
    clay(g, path((p) => { p.moveTo(-54, 6); p.bezierCurveTo(-54, -18, -22, -18, -22, 6); p.quadraticCurveTo(-18, 26, 4, 26); p.lineTo(40, 28); p.quadraticCurveTo(54, 32, 60, 44); p.lineTo(-26, 44); p.bezierCurveTo(-48, 44, -54, 26, -54, 6); }), b, -14, 44, 5);
    const s = circle(12, 0, 35); clay(g, s, '#b56bd6', -35, 35, 6); line(g, '#ffd6f2', 6, (q) => { for (let i = 0; i < 60; i++) { const a = i * 0.22 + 0.6, r = 27 - i * 0.44; q.lineTo(12 + Math.cos(a) * r, Math.sin(a) * r); } }); gloss(g, -6, -22, 5, 9, 0.8, 0.5); cheeks(g, -40, 12, 1, 8); line(g, INK, 2.8, (q) => { q.moveTo(-51, 12); q.quadraticCurveTo(-46, 19, -39, 15); });
  }],
  spejl: [0, 0, 1, (g) => {
    const c = '#ff8fba'; clay(g, box(-8, 22, 16, 38, 8), c, 22, 60, 3); clay(g, circle(0, -16, 41), c, -57, 25, 5); clay(g, circle(0, -16, 32), GULD, -48, 16, 2); const v = circle(0, -16, 28.5); fill(g, v, '#bfe6f8'); inde(g, v, () => { fill(g, poly(-30, 6, 8, -48, 24, -48, -22, 18), 'rgba(255,255,255,.75)'); fill(g, poly(-8, 16, 26, -34, 32, -28, 0, 20), 'rgba(255,255,255,.6)'); });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; fill(g, circle(Math.cos(a) * 36.5, -16 + Math.sin(a) * 36.5, 2.4), '#fffaf0'); } at(g, 0, 25, 0, 1, () => fill(g, shapePath('hjerte', 8), '#ec5148')); glimt(g, 40, -48, 12, '#8fd8ff');
  }],
  // lange ord og et kort
  appelsin: [0, 0, 1, (g) => {
    const c = '#ff9a2e'; at(g, -9, 0, 0, 1, () => { clay(g, circle(0, 4, 43), c, -39, 47, 7); for (const [x, y] of [[-24, 8], [-12, 24], [6, 30], [-26, -10], [-8, 10], [10, 12], [20, -4]]) fill(g, circle(x, y, 1.9), '#e67c14'); line(g, '#7a5a3b', 5, (q) => { q.moveTo(0, -37); q.lineTo(2, -46); }); leaf(g, 2, -40, -0.25, 1.05); gloss(g, -22, -16, 6, 11, 0.6); });
    clay(g, circle(31, 27, 29), c, -2, 56, 4); fill(g, circle(31, 27, 24.5), '#fff0cf'); for (let i = 0; i < 8; i++) at(g, 31, 27, (i / 8) * TAU, 1, () => fill(g, path((p) => { p.moveTo(0, -3.5); p.quadraticCurveTo(-9, -15, -6.4, -20.5); p.quadraticCurveTo(0, -24, 6.4, -20.5); p.quadraticCurveTo(9, -15, 0, -3.5); }), '#ffab3d'));
  }],
  telefon: [0, 0, 1, (g) => {
    const c = '#ec5148'; line(g, dark(c, 0.25), 4, (q) => { q.moveTo(-40, 40); for (let i = 0; i < 5; i++) q.quadraticCurveTo(-58, 34 - i * 14, -46, 28 - i * 14); });
    clay(g, path((p) => { p.moveTo(-24, -22); p.lineTo(24, -22); p.bezierCurveTo(30, 6, 46, 18, 48, 42); p.quadraticCurveTo(48, 52, 38, 52); p.lineTo(-38, 52); p.quadraticCurveTo(-48, 52, -48, 42); p.bezierCurveTo(-46, 18, -30, 6, -24, -22); }), c, -22, 52, 6); clay(g, circle(0, 22, 23), '#fffaf0', -1, 45, 3); for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.6; fill(g, circle(Math.cos(a) * 15.5, 22 + Math.sin(a) * 15.5, 3.4), '#5a4a7a'); } clay(g, circle(0, 22, 7), GULD, 15, 29, 1.5);
    two((s) => fill(g, box(s * 14 - 4, -32, 8, 14, 3), dark(c, 0.25))); clay(g, path((p) => { p.moveTo(-56, -22); p.bezierCurveTo(-58, -62, 58, -62, 56, -22); p.quadraticCurveTo(56, -16, 49, -16); p.lineTo(35, -16); p.quadraticCurveTo(29, -16, 29, -24); p.quadraticCurveTo(28, -35, 14, -35); p.lineTo(-14, -35); p.quadraticCurveTo(-28, -35, -29, -24); p.quadraticCurveTo(-29, -16, -35, -16); p.lineTo(-49, -16); p.quadraticCurveTo(-56, -16, -56, -22); }), c, -52, -16, 5);
  }],
  krokodille: [0, 0, 1, (g) => {
    const c = '#5cb860', d = '#3f9550'; line(g, d, 16, (q) => { q.moveTo(30, 26); q.quadraticCurveTo(58, 26, 52, -14); }); for (const [x, y] of [[56, 8], [58, -4]]) fill(g, poly(x - 4, y + 7, x + 7, y, x - 2, y - 6), d);
    for (const x of [-2, 34]) clay(g, box(x, 30, 16, 22, 7), d, 30, 52, 3); clay(g, path((p) => { p.moveTo(-8, -2); p.bezierCurveTo(20, -12, 54, 2, 50, 28); p.quadraticCurveTo(48, 44, 24, 44); p.lineTo(-12, 44); p.closePath(); }), c, -8, 44, 5); for (const x of [10, 24, 38]) clay(g, poly(x - 8, 1 + (x - 10) * 0.12, x, -13 + (x - 10) * 0.16, x + 8, 3 + (x - 10) * 0.16), '#ffcb3a', -13, 4, 1); fill(g, path((p) => { p.moveTo(-10, 34); p.lineTo(44, 36); p.quadraticCurveTo(36, 44, 24, 44); p.lineTo(-10, 44); }), '#e6f0a8');
    clay(g, path((p) => { p.moveTo(8, 18); p.lineTo(-48, 22); p.quadraticCurveTo(-60, 26, -56, 36); p.quadraticCurveTo(-52, 42, -42, 42); p.lineTo(4, 42); }), d, 18, 42, 3); fill(g, path((p) => { p.moveTo(6, 20); p.lineTo(-50, 22); p.lineTo(-50, 4); p.lineTo(6, 8); }), '#c4384f'); for (let i = 0; i < 6; i++) { const x = -48 + i * 9; fill(g, poly(x - 4, 23, x, 14, x + 4, 23), '#fff'); fill(g, poly(x, 3, x + 4, 13, x + 8, 4), '#fff'); }
    clay(g, path((p) => { p.moveTo(12, 14); p.lineTo(-44, 8); p.bezierCurveTo(-62, 6, -62, -14, -46, -14); p.quadraticCurveTo(-30, -14, -18, -18); p.bezierCurveTo(-16, -42, 14, -40, 18, -16); p.quadraticCurveTo(22, 4, 12, 14); }), c, -36, 14, 5); fill(g, oval(-49, -7, 3, 2.6), '#2f6b3c'); clay(g, circle(-1, -23, 13), light(c, 0.2), -36, -10, 2); fill(g, circle(-2, -23, 9.5), '#fffdf6'); eyes(g, -3, -22, 0.5, 5.6); cheeks(g, 2, 0, 1, 9);
  }],
  sommerfugl: [0, 0, 1, (g) => {
    two((s) => { clay(g, path((p) => { p.moveTo(s * 4, 2); p.bezierCurveTo(s * 14, 10, s * 50, 8, s * 44, 34); p.bezierCurveTo(s * 38, 58, s * 10, 46, s * 4, 14); }), '#ff8a3d', 4, 52, 4); clay(g, path((p) => { p.moveTo(s * 4, 4); p.bezierCurveTo(s * 6, -30, s * 30, -58, s * 50, -46); p.bezierCurveTo(s * 66, -34, s * 56, 6, s * 34, 10); p.quadraticCurveTo(s * 16, 14, s * 4, 4); }), '#9b6bdf', -50, 12, 6);
      clay(g, circle(s * 38, -24, 11), '#ffcb3a', -35, -13, 2); fill(g, circle(s * 38, -24, 5), '#ec5148'); fill(g, circle(s * 20, -10, 5), '#ffd6f2'); clay(g, circle(s * 27, 28, 8), '#ffe07a', 20, 36, 1.5); line(g, '#4d3a5e', 3, (q) => { q.moveTo(s * 2, -28); q.quadraticCurveTo(s * 6, -46, s * 16, -50); }); fill(g, circle(s * 17, -50, 4), '#4d3a5e'); });
    clay(g, oval(0, 10, 7.5, 32), '#6b5080', -22, 42, 3); clay(g, circle(0, -22, 12.5), '#7a5c92', -35, -9, 3); eyes(g, 0, -23, 11, 3.2); mouth(g, 0, -18, 7, 0);
  }],
  helikopter: [0, 0, 1, (g) => {
    const c = '#3f9cf0'; clay(g, box(12, -8, 40, 13, 6), dark(c, 0.12), -8, 5, 3); clay(g, path((p) => { p.moveTo(42, -4); p.lineTo(48, -26); p.lineTo(59, -26); p.lineTo(56, 4); }), '#ffcb3a', -26, 4, 2); fill(g, circle(52, -6, 5), '#fffaf0');
    line(g, '#7a7392', 5, (q) => { q.moveTo(-38, 50); q.lineTo(24, 50); q.quadraticCurveTo(30, 50, 32, 45); q.moveTo(-22, 34); q.lineTo(-26, 50); q.moveTo(8, 34); q.lineTo(12, 50); }); clay(g, path((p) => { p.moveTo(-8, -28); p.bezierCurveTo(-42, -28, -56, -4, -54, 14); p.bezierCurveTo(-52, 34, -36, 38, -16, 38); p.lineTo(6, 38); p.bezierCurveTo(32, 38, 34, 10, 30, -6); p.bezierCurveTo(26, -22, 12, -28, -8, -28); }), c, -28, 38, 7);
    fill(g, path((p) => { p.moveTo(-12, -20); p.bezierCurveTo(-36, -20, -46, -4, -46, 8); p.lineTo(-12, 10); p.closePath(); }), '#d6f1fd'); line(g, 'rgba(255,255,255,.9)', 4, (q) => { q.moveTo(-38, 0); q.quadraticCurveTo(-34, -10, -26, -13); }); fill(g, box(-4, -18, 21, 22, 6), '#d6f1fd'); line(g, '#ffcb3a', 6, (q) => { q.moveTo(-48, 24); q.quadraticCurveTo(-20, 28, 27, 22); });
    clay(g, box(-9, -42, 10, 16, 4), '#7a7392', -42, -26, 2); clay(g, box(-58, -49, 110, 9, 4.5), '#ec5148', -49, -40, 2); clay(g, circle(-4, -45, 7), GULD, -52, -38, 2);
  }],
  aeg: [0, -2, 1, (g) => {
    const e = path((p) => { p.moveTo(0, -48); p.bezierCurveTo(24, -48, 40, -8, 40, 14); p.bezierCurveTo(40, 38, 22, 50, 0, 50); p.bezierCurveTo(-22, 50, -40, 38, -40, 14); p.bezierCurveTo(-40, -8, -24, -48, 0, -48); }); kant(g, e, '#d9a774', 4); clay(g, e, '#ffe6cb', -48, 50, 8); gloss(g, -17, -14, 7, 15, 0.35, 0.8);
    clay(g, path((p) => { p.moveTo(-41, 24); p.lineTo(41, 24); p.bezierCurveTo(40, 44, 24, 52, 14, 52); p.lineTo(20, 60); p.lineTo(-20, 60); p.lineTo(-14, 52); p.bezierCurveTo(-24, 52, -40, 44, -41, 24); }), '#3f9cf0', 24, 60, 4); for (const x of [-24, 0, 24]) fill(g, circle(x, 37, 4.4), '#fffaf0');
  }],
};
/** Billedet af et ord. Origo i midten, holder sig inden for 120 × 120. */
export function icon(g: G, w: WordId) { const [x, y, s, f] = I[w]; g.save(); g.translate(x, y); g.scale(s, s); f(g); g.restore(); }

/** Tegninger til Enhjørningens skov: tingene i stalden og vandrenderne ved bækken. */
import type { G } from '../engine/scene';
import { TAU, dark, seeded } from '../engine/util';
import { box, circle, clay, eyes, fill, gloss, line, oval, path } from './kit';

// ---- Stalden ----
export type Slags = 'halm' | 'aebler' | 'toender' | 'roer' | 'vogn' | 'trug';
const rund = (g: G, x: number, y: number, r: number, c: string) => { clay(g, circle(x, y, r), c, y - r, y + r, r * 0.2); gloss(g, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.17, -0.6, 0.6); };
/** En ting på w × h set skråt oppefra, origo i midten. lod = den kører op og ned. */
export function klods(g: G, k: Slags, w: number, h: number, lod: boolean) {
  const x = -w / 2, y = -h / 2 - 6, r = seeded(Math.round(w * 3 + h)), front = 15; if (k !== 'toender') fill(g, box(x + 5, y + 14, w, h, 22), 'rgba(80,45,20,.26)');
  const blok = (c: string, rad = 18, f = dark(c, 0.24)) => { fill(g, box(x, y + front, w, h - 2, rad), f); clay(g, box(x, y, w, h, rad), c, y, y + h, 7); };
  /** Tingene ligger på række langs den lange led. */
  const raek = (n: number, f: (cx: number, cy: number, i: number) => void) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; f(lod ? 0 : x + 14 + t * (w - 28), lod ? y + 14 + t * (h - 28) : y + h / 2, i); } };
  if (k === 'halm') {
    blok('#f3c74e', 20); g.save(); g.clip(box(x, y, w, h, 20)); for (let i = 0; i < (w * h) / 320; i++) { const a = x + r() * w, b = y + r() * h, z = (lod ? 1.57 : 0) + (r() - 0.5) * 0.9, l = 7 + r() * 12; line(g, i % 2 ? 'rgba(255,240,170,.8)' : 'rgba(196,138,34,.42)', 3, (q) => { q.moveTo(a - Math.cos(z) * l, b - Math.sin(z) * l); q.lineTo(a + Math.cos(z) * l, b + Math.sin(z) * l); }); } g.restore();
    for (const t of [0.3, 0.7]) line(g, '#c2553f', 7, (q) => { if (lod) { q.moveTo(x + 1, y + h * t); q.lineTo(x + w - 1, y + h * t); } else { q.moveTo(x + w * t, y + 1); q.lineTo(x + w * t, y + h + front - 6); } });
  } else if (k === 'aebler' || k === 'roer') {
    blok('#c98a52', 16); const i0 = box(x + 13, y + 12, w - 26, h - 26, 11); fill(g, i0, '#7f4c2a'); g.save(); g.clip(i0); const s = Math.min(w, h), L = Math.max(w, h);
    if (k === 'aebler') for (const o of [-0.17, 0.17]) raek(Math.round(L / 34), (cx, cy, i) => { const a = cx + (lod ? o * s + (i % 2 ? 6 : -6) : 0), b = cy + (lod ? 0 : o * s + (i % 2 ? 5 : -5)); rund(g, a, b, s * 0.19, i % 3 ? '#f0504a' : '#8fcf4e'); line(g, '#6b4a2a', 4, (q) => { q.moveTo(a, b - s * 0.14); q.lineTo(a + 3, b - s * 0.22); }); });
    else raek(Math.round(L / (s * 0.6)), (a, b, i) => { const R = s * 0.31, c = i % 2 ? '#ff9a3d' : '#f9862c'; clay(g, oval(a, b + 3, R * 1.08, R), c, b - R, b + R + 3, 5); for (const e of [-0.62, -0.22, 0.22, 0.62]) line(g, 'rgba(170,76,10,.32)', 3.5, (q) => { q.moveTo(a + e * R * 0.6, b - R * 0.8); q.quadraticCurveTo(a + e * R * 1.6, b + 3, a + e * R * 0.6, b + R * 0.86); }); clay(g, box(a - 5, b - R - 7, 10, 15, 4), '#6aa84c', b - R - 7, b - R + 8, 1); gloss(g, a - R * 0.4, b - R * 0.4, R * 0.18, R * 0.12, -0.6, 0.5); });
    g.restore();
    for (const [a, b] of [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]) fill(g, circle(a, b, 3.5), '#6b3d1e');
  } else if (k === 'toender') {
    const s = Math.min(w, h) * 0.47; raek(2, (cx, cy) => { fill(g, circle(cx, cy + front, s), '#7b4522'); clay(g, circle(cx, cy, s), '#b9733d', cy - s, cy + s, 6); clay(g, circle(cx, cy, s * 0.8), '#d9995c', cy - s, cy + s, 3); g.save(); g.clip(circle(cx, cy, s * 0.78)); for (const o of [-0.4, 0, 0.4]) line(g, 'rgba(110,60,26,.35)', 3, (q) => { q.moveTo(cx + o * s, cy - s); q.lineTo(cx + o * s, cy + s); }); g.restore(); line(g, '#8d94a8', 6, (q) => q.arc(cx, cy, s * 0.9, 0, TAU)); });
    line(g, '#e9d3a6', 8, (q) => { if (lod) { q.moveTo(-12, y + h / 2); q.lineTo(12, y + h / 2); } else { q.moveTo(0, y + h / 2 - 12); q.lineTo(0, y + h / 2 + 12); } });
  } else if (k === 'vogn') {
    for (const t of [0.2, 0.8]) for (const s of [0, 1]) { const [a, b, c, d] = lod ? [s ? x + w - 12 : x - 4, y + h * t - 22, 17, 46] : [x + w * t - 22, s ? y + h - 4 : y - 4, 46, 17]; clay(g, box(a, b, c, d, 8), '#5a4a63', b, b + d, 3); }
    const [a, b, c, d] = lod ? [x + 7, y, w - 14, h] : [x, y + 5, w, h - 12]; fill(g, box(a, b + front, c, d - 4, 20), '#256bb0'); clay(g, box(a, b, c, d, 20), '#4aa3f2', b, b + d, 7); const i0 = box(a + 13, b + 12, c - 26, d - 26, 12); fill(g, i0, '#2b62a0'); g.save(); g.clip(i0);
    clay(g, box(a + 9, b + 8, c - 18, d - 18, 16), '#f0c044', b, b + d, 5); for (let i = 0; i < 60; i++) { const u = a + r() * c, v = b + r() * d, z = r() * 3.1; line(g, i % 2 ? '#fdeaa0' : 'rgba(190,130,30,.5)', 3, (q) => { q.moveTo(u - Math.cos(z) * 13, v - Math.sin(z) * 13); q.lineTo(u + Math.cos(z) * 13, v + Math.sin(z) * 13); }); } g.restore();
  } else {
    blok('#a9b4c8', 26); const i0 = box(x + 13, y + 12, w - 26, h - 26, 18); clay(g, i0, '#5fc0f0', y, y + h, 5); g.save(); g.clip(i0); raek(4, (cx, cy, i) => line(g, 'rgba(255,255,255,.65)', 4, (q) => { q.moveTo(cx - 12, cy + (i % 2 ? 14 : -14)); q.quadraticCurveTo(cx, cy + (i % 2 ? 8 : -20), cx + 12, cy + (i % 2 ? 14 : -14)); })); g.restore();
    clay(g, oval(4, y + h / 2 + 5, 25, 17), '#ffd23f', y + h / 2 - 12, y + h / 2 + 22, 4); clay(g, circle(-8, y + h / 2 - 12, 15), '#ffd23f', y + h / 2 - 27, y + h / 2 + 3, 3); clay(g, oval(-23, y + h / 2 - 9, 8, 4.5), '#ff8a3a', y + h / 2 - 13, y + h / 2 - 5, 1); eyes(g, -10, y + h / 2 - 15, 12, 3); // en badeand
  }
}
export function gulerod(g: G) {
  for (const a of [-0.5, 0, 0.5]) { g.save(); g.translate(0, -34); g.rotate(a); clay(g, oval(0, -16, 8, 20), '#5fbf55', -36, 4, 2); g.restore(); }
  clay(g, path((p) => { p.moveTo(-19, -34); p.quadraticCurveTo(0, -46, 19, -34); p.bezierCurveTo(22, -4, 10, 34, 0, 50); p.bezierCurveTo(-10, 34, -22, -4, -19, -34); }), '#ff8a2e', -42, 50, 5); for (const [y, s] of [[-18, 1], [0, -1], [16, 1]]) line(g, 'rgba(160,70,10,.4)', 3.5, (q) => { q.moveTo(s * 13 * (1 - (y + 18) / 80), y); q.lineTo(s * 2, y + 2); }); gloss(g, -8, -26, 4, 9, 0.2, 0.5);
}

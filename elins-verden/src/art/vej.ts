/** Tegninger til Enhjørningens skov: tingene i stalden og vandrenderne ved bækken. */
import type { G } from '../engine/scene';
import { TAU, dark, seeded } from '../engine/util';
import { box, circle, clay, eyes, fill, gloss, line, oval, path, shadow, sprite } from './kit';
import { animal } from './critters';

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

// ---- Bækken ----
/** Kant, vand og glimt for blåt og rødt vand. */
export const VAND = [['#2f8fd6', '#5cc3f7', '#dff5ff'], ['#c9304f', '#fb6078', '#ffdfe4']] as const;
/** Trærenden på en k × k plade, åben mod kanterne: I = op og ned, L = op og højre, T = op, højre og ned, X = lodret under en bro. */
export function rende(g: G, f: 'I' | 'L' | 'T' | 'X', k: number) {
  const R = k / 2 + 1, vej = (q: G) => { if (f === 'L') { q.moveTo(0, -R); q.quadraticCurveTo(0, 0, R, 0); } else { q.moveTo(0, -R); q.lineTo(0, R); if (f === 'T' || f === 'X') { q.moveTo(f === 'X' ? -R : 0, 0); q.lineTo(R, 0); } } };
  g.lineCap = 'butt'; g.lineJoin = 'round'; for (const [c, w] of [['#8a5a3b', 0.44], ['#c98d55', 0.4], ['#e2ab72', 0.34], ['#6d452b', 0.25]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); vej(g); g.stroke(); }
}
export type Maalslags = 'moelle' | 'blomster' | 'dam' | 'gris';
/** Den, der venter på vandet: ca. 180 × 180, origo i midten. k = hvor meget vand der er kommet, sur = ryster på hovedet ad den forkerte farve. */
export function maalet(g: G, s: Maalslags, k: number, t: number, farve: 0 | 1, sur = 0) {
  g.rotate(Math.sin(t * 20) * 0.05 * sur); const [mork, c, lys] = VAND[farve];
  if (s === 'moelle') {
    sprite(g, 'maal-moelle', 210, 220, (q) => { shadow(q, 10, 74, 84, 0.3); clay(q, path((p) => { p.moveTo(-18, 72); p.lineTo(-10, -30); p.lineTo(72, -30); p.lineTo(80, 72); p.quadraticCurveTo(30, 82, -18, 72); }), '#fff0d6', -30, 78, 6); clay(q, path((p) => { p.moveTo(-28, -24); p.quadraticCurveTo(-24, -34, 30, -84); p.quadraticCurveTo(84, -34, 90, -24); p.quadraticCurveTo(30, -12, -28, -24); }), '#e2574c', -84, -16, 6); clay(q, box(36, 26, 28, 46, [14, 14, 3, 3]), '#4fa887', 26, 72, 3); clay(q, circle(32, -6, 13), '#8a5a3b', -19, 7, 2); fill(q, circle(32, -6, 9), '#bfe8fb'); });
    g.save(); g.translate(-30, 26); g.rotate(-t * 2.6 * k); sprite(g, 'maal-hjul', 130, 130, (q) => { for (let i = 0; i < 8; i++) { q.save(); q.rotate((i * TAU) / 8); clay(q, box(-4, -52, 8, 52, 2), '#a9714b', -52, 0, 1); clay(q, box(-15, -58, 30, 13, 4), '#d99a5c', -58, -45, 2); q.restore(); } line(q, '#8a5a3b', 8, (o) => o.arc(0, 0, 38, 0, TAU)); line(q, '#c98d55', 4, (o) => o.arc(0, 0, 38, 0, TAU)); clay(q, circle(0, 0, 11), '#ffcb3a', -11, 11, 2); }); g.restore();
    if (k > 0.05) { g.save(); g.globalAlpha *= k; line(g, c, 12, (q) => { q.moveTo(-84, -20); q.quadraticCurveTo(-74, 20, -72, 66); }); line(g, lys, 3.5, (q) => { q.moveTo(-85, -16); q.quadraticCurveTo(-76, 20, -74, 60); }); fill(g, oval(-56, 76, 40, 10), c); g.restore(); }
  } else if (s === 'blomster') {
    const f = farve ? ['#f5455c', '#ff8492', '#d92f49'] : ['#4f9df2', '#7cc0fb', '#3f7fe0']; sprite(g, 'maal-bed', 200, 110, (q) => { shadow(q, 0, 30, 88, 0.3); clay(q, box(-84, -14, 168, 50, 18), '#c98a52', -14, 36, 6); clay(q, oval(0, -12, 78, 17), '#7b4a2c', -29, 5, 3); }); void mork;
    [-48, 0, 48].forEach((x, i) => { const u = Math.min(1, Math.max(0, k * 1.5 - i * 0.22)), h = 34 + u * 48 + (i === 1 ? 14 : 0), sv = Math.sin(t * 1.8 + i) * 4 * (0.4 + u), haeng = (1 - u) * 17; g.save(); g.translate(x, 34 - 42); line(g, '#3f9e52', 7, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(-6, -h * 0.6, sv + haeng, -h + haeng); }); for (const e of [-1, 1]) { g.save(); g.translate(-2, -10); g.rotate(e * (0.9 - u * 0.25)); clay(g, oval(0, -14, 7, 16), '#57b862', -30, 2, 2); g.restore(); }
      g.translate(sv + haeng, -h + haeng); g.rotate((1 - u) * 1.1); const R = 11 + u * 14; if (u < 0.25) { clay(g, oval(0, -7, 12, 16), f[0], -23, 9, 3); clay(g, path((p) => { p.moveTo(-12, -4); p.quadraticCurveTo(0, 16, 12, -4); p.quadraticCurveTo(0, 6, -12, -4); }), '#57b862', -4, 10, 1); } else { for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + t * 0.1; clay(g, circle(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, R * 0.56), f[j % 2], Math.sin(a) * R - R * 0.5, Math.sin(a) * R + R * 0.5, 2); } clay(g, circle(0, 0, R * 0.62), '#ffd45e', -R * 0.6, R * 0.6, 2); eyes(g, 0, -1, R * 0.52, R * 0.12, { happy: u > 0.95 }); } g.restore(); });
  } else if (s === 'dam') {
    sprite(g, 'maal-dam', 220, 150, (q) => { q.translate(0, -24); shadow(q, 0, 36, 96, 0.22); clay(q, oval(0, 30, 92, 40), '#a98a5c', -10, 70, 5); clay(q, oval(0, 30, 80, 32), '#cbb07c', -2, 62, 4); for (const [x, y] of [[-24, 26], [12, 40], [34, 24]]) line(q, 'rgba(120,90,50,.4)', 3, (o) => { o.moveTo(x - 9, y); o.lineTo(x, y + 4); o.lineTo(x + 8, y - 1); }); });
    if (k > 0) { g.save(); g.translate(0, 6); const u = Math.sqrt(k); clay(g, oval(0, 0, 78 * u, 30 * u), c, -30 * u, 30 * u, 4); g.globalAlpha *= 0.7; for (const [x, y] of [[-30, 10], [28, 14], [38, -8]]) line(g, lys, 3.5, (q) => { q.moveTo((x - 9) * u, y * u); q.quadraticCurveTo(x * u, (y - 6) * u, (x + 9) * u, y * u); }); g.restore(); }
    g.save(); g.translate(Math.sin(t * 1.1) * 12 * k, 22 - k * 2); g.scale(0.62, 0.62); animal(g, 'and', { t, happy: k > 0.95, open: k > 0.95 ? 0.6 : 0, look: { x: -0.6, y: 0.2 } }); g.restore(); if (k > 0.3) { g.save(); g.globalAlpha *= k; g.translate(Math.sin(t * 1.1) * 12 * k, 0); clay(g, path((p) => { p.moveTo(-50, 12); p.quadraticCurveTo(0, 24, 50, 12); p.quadraticCurveTo(44, 34, 0, 36); p.quadraticCurveTo(-44, 34, -50, 12); }), c, 12, 36, 1); line(g, lys, 3.5, (q) => { q.moveTo(-44, 15); q.quadraticCurveTo(0, 27, 44, 15); }); g.restore(); }
  } else {
    g.save(); g.translate(0, 42 + Math.sin(t * 2) * 2 * k); g.scale(0.74, 0.74); animal(g, 'gris', { t, happy: k > 0.95, open: k > 0.95 ? 0.7 : 0, look: { x: -0.6, y: 0.3 } }); g.restore();
    sprite(g, 'maal-kar', 220, 140, (q) => { shadow(q, 0, 62, 88, 0.3); for (const x of [-56, 56]) clay(q, circle(x, 58, 10), '#ffcb3a', 48, 68, 3); clay(q, path((p) => { p.moveTo(-88, 2); p.bezierCurveTo(-84, 60, -56, 62, 0, 62); p.bezierCurveTo(56, 62, 84, 60, 88, 2); p.closePath(); }), '#fffaf4', 2, 62, 7); clay(q, box(-94, -8, 188, 17, 8), '#ffe3ec', -8, 9, 3); });
    // Skum og bobler
    const n = 9; for (let i = 0; i < n; i++) { const u = clamp01(k * 1.6 - i * 0.07), x = (i - (n - 1) / 2) * 19, r = (13 + (i % 3) * 4) * u; if (r > 1) { clay(g, circle(x, -6 - (i % 2) * 6, r), '#ffffff', -6 - r, r, 3); } } if (k > 0.4) for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i * 0.25) % 1; g.save(); g.globalAlpha *= Math.sin(u * Math.PI) * 0.9; g.translate([-62, 50, -20, 74][i] + Math.sin(t * 2 + i) * 6, -20 - u * 78); line(g, '#9fdcff', 3, (q) => q.arc(0, 0, 9 + i * 2, 0, TAU)); fill(g, circle(-3, -4, 3), '#ffffff'); g.restore(); }
  }
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

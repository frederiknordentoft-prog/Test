import type { G } from '../engine/scene';
import { TAU, alpha, dark, light, seeded } from '../engine/util';
import { box, circle, clay, fill, gloss, line, oval, path, poly, shadow } from '../art/kit';

/**
 * Byggeklodser til de store billeder: træer, huse, bjerge, vand. Alt er stillestående og tegnes én gang.
 * Inde i nat(…) lyser lamper og ruder.
 */
let moerkt = false;
export const nat = (f: () => void) => { moerkt = true; try { f(); } finally { moerkt = false; } };
const lit = (_g: G, f: () => void) => { if (moerkt) f(); };
/** Inde i f er alt målt fra (x, y), så udsnittet kan ikke bruges til at springe noget over. */
export const at = (g: G, x: number, y: number, s: number, f: () => void, flip = false) => { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); f(); g.restore(); };
export const lin = (g: G, y0: number, y1: number, ...c: string[]) => { const gr = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => gr.addColorStop(c.length > 1 ? i / (c.length - 1) : 0, v)); return gr; };
export const wash = (g: G, w: number, y0: number, y1: number, ...c: string[]) => { g.fillStyle = lin(g, y0, y1, ...c); g.fillRect(-2, y0, w + 4, y1 - y0); };
export function glow(g: G, x: number, y: number, r: number, c: string, a: number, flat = 1) {
  g.save(); g.translate(x, y); g.scale(1, flat); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, alpha(c, a)); gr.addColorStop(0.45, alpha(c, a * 0.4)); gr.addColorStop(1, alpha(c, 0)); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
/** Mange cirkler (x, y, r, …) som én form. */
export const blobs = (...c: number[]) => path((p) => { for (let i = 0; i < c.length; i += 3) { p.moveTo(c[i] + c[i + 2], c[i + 1]); p.arc(c[i], c[i + 1], c[i + 2], 0, TAU); } });
const shift = (p: Path2D, x: number, y: number) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };
/** Som clay(), men tåler former, der overlapper sig selv (løv, skyer, tag af strå). */
export function lump(g: G, p: Path2D, c: string, y0: number, y1: number, d = 5) {
  g.save(); g.fillStyle = lin(g, y0, y1, dark(c, 0.1), dark(c, 0.2)); g.fill(p); g.clip(p);
  const a = shift(p, -d * 0.45, -d); g.fillStyle = light(c, 0.42); g.fill(a); g.clip(a);
  g.fillStyle = lin(g, y0, y1, light(c, 0.18), c, dark(c, 0.06)); g.fill(shift(p, d * 0.3, d * 0.5)); g.restore();
}
/** Trækrone af flere lag: mørk bagest nederst, lys forrest øverst til venstre. */
export function crown(g: G, x: number, y: number, rx: number, ry: number, c: string, seed = 1, d = 5) {
  const r = seeded(seed);
  for (const [ox, oy, s, col] of [[0.08, 0.2, 1, dark(c, 0.18)], [0.02, 0, 0.86, c], [-0.14, -0.26, 0.6, light(c, 0.16)]] as const) {
    const n = Math.round(6 + s * 5), k = Math.min(rx, ry) * 0.44 * s, q: number[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.3; q.push(x + ox * rx + Math.cos(a) * (rx * s - k), y + oy * ry + Math.sin(a) * (ry * s - k), k * (0.86 + r() * 0.3)); }
    const p = blobs(...q); p.addPath(oval(x + ox * rx, y + oy * ry, rx * s - k * 0.8, ry * s - k * 0.8)); lump(g, p, col, y + oy * ry - ry * s, y + oy * ry + ry * s, d);
  }
  const m = Math.min(rx, ry); if (m < 40) return;
  g.save(); g.globalAlpha *= 0.38; for (let i = 0; i < 14; i++) { const a = r() * TAU, b = 0.25 + r() * 0.5, px = x + Math.cos(a) * rx * b, py = y - ry * 0.1 + Math.sin(a) * ry * b, k = m * 0.08 + r() * 5; line(g, i % 3 ? light(c, 0.5) : dark(c, 0.3), 3, (q) => q.arc(px, py, k, Math.PI * 1.1, Math.PI * 1.75)); } g.restore();
}
export function puff(g: G, x: number, y: number, s: number, c = '#ffffff', under = '#cfdcf2') {
  at(g, x, y, s, () => { const p = blobs(-62, 8, 26, -30, -10, 36, 14, -22, 42, 54, -2, 32, 84, 14, 20); p.addPath(box(-86, 4, 186, 30, 15));
    g.save(); g.clip(p); g.fillStyle = lin(g, -60, 36, c, c, under); g.fillRect(-120, -80, 260, 130); g.globalAlpha = 0.5; fill(g, blobs(-22, -4, 26, 24, -12, 30), c); g.restore(); });
}
/** Jord med bølget kant, lys top og et blødt skyggefald ned mod betragteren. */
export function land(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string, c2 = dark(c, 0.08)) {
  const f = (x: number) => y + Math.sin((x / w) * Math.PI * n + ph) * amp, p = path((q) => { q.moveTo(-4, h + 4); for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x)); q.lineTo(w + 24, h + 4); q.closePath(); });
  g.fillStyle = lin(g, y - amp, h, light(c, 0.2), c, c2); g.fill(p); line(g, alpha(light(c, 0.55), 0.6), 3, (q) => { for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x) + 1.5); });
  return p;
}
/** Græstotter, der bliver større tættere på. */
export function tufts(g: G, w: number, y0: number, y1: number, c: string, n: number, seed: number, no?: (x: number, y: number) => boolean) {
  const r = seeded(seed); g.save(); for (let i = 0; i < n; i++) { const x = r() * w, y = y0 + (y1 - y0) * r(), s = 0.55 + ((y - y0) / (y1 - y0)) * 0.7, a = 0.3 + r() * 0.35; if (no?.(x, y)) continue; g.globalAlpha = a; line(g, i % 4 ? dark(c, 0.2) : light(c, 0.5), 3.2 * s, (q) => { q.moveTo(x - 7 * s, y - 9 * s); q.quadraticCurveTo(x - 3 * s, y - 3 * s, x, y); q.quadraticCurveTo(x + s, y - 7 * s, x + 1 * s, y - 13 * s); q.moveTo(x, y); q.quadraticCurveTo(x + 3 * s, y - 5 * s, x + 8 * s, y - 9 * s); }); } g.restore();
}
export function bloom(g: G, x: number, y: number, r: number, c: string, mid = '#fff0a8') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.3; fill(g, circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * 0.46), i % 2 ? c : light(c, 0.2)); } fill(g, circle(x, y, r * 0.36), mid); }
export function sprinkle(g: G, w: number, y0: number, y1: number, cs: string[], n: number, seed: number, no?: (x: number, y: number) => boolean) {
  const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = y0 + (y1 - y0) * r(), s = 5 + ((y - y0) / (y1 - y0)) * 5 + r() * 2, c = cs[i % cs.length]; if (!no?.(x, y)) bloom(g, x, y, s, c); }
}
export function rock(g: G, x: number, y: number, s: number, c = '#b9b4c9') { at(g, x, y, s, () => { shadow(g, 4, 0, 40, 0.18); lump(g, path((p) => { p.moveTo(-32, 0); p.bezierCurveTo(-40, -26, -14, -36, 4, -32); p.bezierCurveTo(28, -34, 40, -12, 32, 0); p.quadraticCurveTo(0, 8, -32, 0); }), c, -34, 4, 4); }); }
export function trunk(g: G, x: number, y: number, tw: number, th: number, c = '#a9714b') {
  clay(g, path((p) => { p.moveTo(x - tw * 0.95, y + 3); p.bezierCurveTo(x - tw * 0.45, y - 6, x - tw * 0.5, y - th * 0.4, x - tw * 0.42, y - th); p.lineTo(x + tw * 0.42, y - th); p.bezierCurveTo(x + tw * 0.5, y - th * 0.4, x + tw * 0.45, y - 6, x + tw * 0.95, y + 3); p.quadraticCurveTo(x, y + tw * 0.28, x - tw * 0.95, y + 3); }), c, y - th, y + 6, Math.min(6, tw * 0.14));
}
export const softTree = (g: G, x: number, y: number, s: number, c: string, seed = 1) => at(g, x, y, s, () => { shadow(g, 6, 0, 70, 0.2); trunk(g, 0, 0, 24, 70); crown(g, 0, -108, 66, 62, c, seed, 4); });
export function star(g: G, x: number, y: number, r: number, c: string, rot = 0) { fill(g, path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2 + rot, q = i % 2 ? r * 0.5 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); }), c); }
/** Rude: himmelspejl om dagen, varmt lys om natten. bars tegner sprosserne. */
export function pane(g: G, p: Path2D, x: number, y: number, r: number, bars?: () => void, warm = '#ffc861') {
  g.fillStyle = lin(g, y - r, y + r, '#9fd8f3', '#e4f7ff'); g.fill(p); g.save(); g.clip(p); fill(g, poly(x - r, y + r * 0.7, x + r * 0.3, y - r * 1.2, x + r * 0.7, y - r * 1.2, x - r * 0.5, y + r * 1.2), 'rgba(255,255,255,.45)'); g.restore(); bars?.();
  lit(g, () => { glow(g, x, y, r * 3, warm, 0.5); g.fillStyle = lin(g, y - r, y + r, '#fff4b8', warm); g.fill(p); bars?.(); });
}
export function lantern(g: G, x: number, y: number, s = 1) {
  at(g, x, y, s, () => { line(g, '#6b5566', 4, (q) => q.arc(0, -2, 9, Math.PI, 0)); clay(g, box(-13, 2, 26, 8, 4), '#6b5566', 2, 10, 1); fill(g, box(-10, 9, 20, 24, 5), '#ffe7a0'); clay(g, box(-13, 31, 26, 7, 3), '#6b5566', 31, 38, 1); lit(g, () => { glow(g, 0, 20, 95, '#ffc861', 0.65); fill(g, box(-10, 9, 20, 24, 5), '#fff6c8'); }); });
}
export function barn(g: G) {
  shadow(g, 14, 4, 215, 0.28);
  const wall = path((p) => { p.moveTo(-160, 0); p.lineTo(-160, -176); p.lineTo(-118, -266); p.lineTo(0, -330); p.lineTo(118, -266); p.lineTo(160, -176); p.lineTo(160, 0); p.closePath(); });
  clay(g, wall, '#e2504e', -330, 0, 6); g.save(); g.clip(wall); for (let x = -140; x < 160; x += 28) line(g, 'rgba(120,20,40,.16)', 3, (q) => { q.moveTo(x, -330); q.lineTo(x, 0); }); g.fillStyle = lin(g, -200, -140, 'rgba(90,20,50,.28)', 'rgba(90,20,50,0)'); g.fillRect(-160, -200, 320, 60); g.restore();
  // Port med dybde: gulv af halm, hø og varmt lys
  const gate = box(-84, -168, 168, 170, [26, 26, 0, 0]); fill(g, gate, '#5a3b46');
  g.save(); g.clip(gate); g.fillStyle = lin(g, -168, 0, '#4a3040', '#7a5148'); g.fillRect(-90, -170, 180, 172); fill(g, poly(-54, -140, 54, -140, 54, -34, -54, -34), '#83584b'); for (let x = -36; x < 54; x += 18) line(g, 'rgba(60,30,40,.3)', 2.5, (q) => { q.moveTo(x, -140); q.lineTo(x, -34); }); fill(g, poly(-54, -34, 54, -34, 90, 4, -90, 4), '#dcae62');
  lump(g, blobs(26, -44, 24, 52, -40, 26, 38, -62, 20, 68, -30, 20), '#f3c552', -80, -10, 4); for (let i = 0; i < 9; i++) line(g, 'rgba(255,240,180,.8)', 2.5, (q) => { q.moveTo(18 + i * 7, -58 + (i % 3) * 14); q.lineTo(26 + i * 7, -66 + (i % 4) * 14); });
  line(g, '#4a3040', 3, (q) => { q.moveTo(-26, -170); q.lineTo(-26, -130); }); lantern(g, -26, -128, 0.9); lit(g, () => { g.save(); g.clip(gate); glow(g, -20, -100, 150, '#ffb54d', 0.75); g.restore(); glow(g, 0, 10, 160, '#ffc861', 0.35, 0.3); }); g.restore();
  line(g, '#fff6e6', 9, (q) => { q.moveTo(-88, 0); q.lineTo(-88, -146); q.quadraticCurveTo(-88, -172, -60, -172); q.lineTo(60, -172); q.quadraticCurveTo(88, -172, 88, -146); q.lineTo(88, 0); });
  for (const d of [-1, 1]) { const x = d * 126; clay(g, box(x - 32, -162, 64, 162, 5), '#fff6e6', -162, 0, 3); fill(g, box(x - 24, -153, 48, 144, 3), '#d9443f'); line(g, '#fff6e6', 8, (q) => { q.moveTo(x - 22, -151); q.lineTo(x + 22, -11); q.moveTo(x + 22, -151); q.lineTo(x - 22, -11); q.moveTo(x - 24, -82); q.lineTo(x + 24, -82); }); }
  // Høloftet
  clay(g, circle(0, -238, 34), '#fff6e6', -272, -204, 4); fill(g, circle(0, -238, 26), '#5a3b46'); g.save(); g.clip(circle(0, -238, 26)); lump(g, blobs(-14, -216, 16, 8, -222, 18, 24, -214, 14), '#f3c552', -240, -200, 3); g.restore(); lit(g, () => { g.save(); g.clip(circle(0, -238, 26)); glow(g, 0, -236, 50, '#ffb54d', 0.7); g.restore(); });
  // Tag
  for (const d of [-1, 1]) { const rf = poly(0, -352, d * 134, -280, d * 184, -170, d * 166, -160, d * 120, -262, 0, -326); clay(g, rf, '#7d5f78', -352, -160, 5); for (const [a, b, c, e] of [[36, -333, 32, -310], [80, -309, 74, -287], [148, -249, 131, -238], [165, -212, 149, -200]]) line(g, 'rgba(50,30,60,.22)', 3, (q) => { q.moveTo(d * a, b); q.lineTo(d * c, e); }); }
  clay(g, box(-13, -366, 26, 22, 8), '#ffcb3a', -366, -344, 3);
}
export function tractor(g: G) {
  shadow(g, 6, 4, 130, 0.28);
  clay(g, box(-30, -86, 112, 56, [14, 26, 12, 10]), '#4a9fe8', -86, -30, 5); clay(g, box(70, -76, 16, 38, 6), '#fff6e6', -76, -38, 2); for (const y of [-70, -60, -50]) line(g, 'rgba(59,47,74,.25)', 3, (q) => { q.moveTo(74, y); q.lineTo(82, y); });
  clay(g, box(38, -132, 11, 50, 5), '#6b5566', -132, -82, 2); clay(g, box(33, -138, 21, 11, 5), '#6b5566', -138, -127, 2);
  for (const x of [-78, -8]) clay(g, box(x, -148, 9, 80, 4), '#4a9fe8', -148, -68, 2); pane(g, box(-69, -138, 61, 56, 6), -40, -112, 26, undefined, '#ffe08a'); clay(g, box(-90, -160, 104, 17, 8), '#ffcb3a', -160, -143, 4);
  clay(g, path((p) => { p.moveTo(-104, -52); p.bezierCurveTo(-100, -104, -20, -104, -14, -48); p.lineTo(-14, -30); p.lineTo(-104, -30); p.closePath(); }), '#3a88d4', -96, -30, 4);
  for (const [x, r] of [[-58, 46], [58, 30]]) { clay(g, circle(x, -r, r), '#5a4a63', -2 * r, 0, 4); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line(g, '#463850', r * 0.13, (q) => { q.moveTo(x + Math.cos(a) * r * 0.8, -r + Math.sin(a) * r * 0.8); q.lineTo(x + Math.cos(a) * r * 0.92, -r + Math.sin(a) * r * 0.92); }); } clay(g, circle(x, -r, r * 0.58), '#ffcb3a', -r * 1.58, -r * 0.42, 3); fill(g, circle(x, -r, r * 0.2), '#fff6e6'); }
  gloss(g, 14, -78, 26, 4, 0, 0.4); lit(g, () => { glow(g, 88, -62, 90, '#ffe08a', 0.55); fill(g, circle(84, -62, 6), '#fffbe0'); });
}
export function bales(g: G) {
  shadow(g, 4, 4, 86, 0.24); const c = '#f3c552';
  for (const [x, y] of [[-34, -29], [34, -29], [0, -80]]) { clay(g, circle(x, y, 31), c, y - 31, y + 31, 4); for (const r of [22, 14, 6]) line(g, 'rgba(160,105,30,.35)', 3, (q) => q.arc(x, y, r, 0.5, 5.6)); }
}
export function fence(g: G, x0: number, x1: number, y: number, s = 1) { for (let x = x0; x <= x1; x += 58 * s) clay(g, box(x, y - 62 * s, 15 * s, 66 * s, [7 * s, 7 * s, 2, 2]), '#fff6e6', y - 62 * s, y + 4 * s, 2 * s); for (const d of [-48, -24]) clay(g, box(x0 - 14 * s, y + d * s, x1 - x0 + 34 * s, 11 * s, 5 * s), '#fff6e6', y + d * s, y + (d + 11) * s, 2 * s); }
export const APPLES: [number, number][] = [[-74, -192], [-32, -240], [22, -196], [70, -226], [84, -166], [-20, -148], [-92, -146], [34, -262], [44, -132]];
export function appleTree(g: G, fruit = true) {
  shadow(g, 16, 2, 130, 0.26); trunk(g, 0, 0, 44, 130); line(g, '#a9714b', 20, (q) => { q.moveTo(8, -84); q.quadraticCurveTo(38, -108, 52, -140); });
  crown(g, 0, -196, 128, 102, '#62bd62', 3, 6); if (!fruit) return;
  for (const [x, y] of APPLES) { line(g, '#7a5138', 3, (q) => { q.moveTo(x, y - 9); q.lineTo(x + 3, y - 17); }); clay(g, circle(x, y, 12), '#f04a45', y - 12, y + 12, 3); gloss(g, x - 4, y - 5, 3, 4, 0.4, 0.7); } for (const [x, y] of [[-66, 6], [58, 12], [86, -2]]) { shadow(g, x, y + 8, 15); clay(g, circle(x, y, 11), '#f04a45', y - 11, y + 11, 3); }
}
export function lily(g: G, x: number, y: number, s: number, c?: string) { at(g, x, y, s, () => { fill(g, oval(3, 4, 27, 11), 'rgba(30,60,110,.18)'); clay(g, path((p) => { p.moveTo(0, 0); p.ellipse(0, 0, 27, 11, 0, 0.35, TAU - 0.15); p.closePath(); }), '#6cc96a', -11, 11, 2); if (c) { for (const a of [-1, -0.5, 0, 0.5, 1]) { g.save(); g.translate(-4, -2); g.rotate(a * 0.9); clay(g, oval(0, -11, 6, 13), c, -24, 2, 2); g.restore(); } } }); }
/** Lille hus med tegltag, dør og to vinduer. Origo ved foden. */
export function cottage(g: G, wall = '#fff3dc', roof = '#e0705a', door = '#4fa887') {
  shadow(g, 10, 4, 132, 0.24); clay(g, box(-92, -112, 184, 114, 7), wall, -112, 2, 5); clay(g, box(44, -204, 24, 60, 4), '#c98a70', -204, -144, 3); clay(g, box(39, -210, 34, 12, 4), '#e0a58a', -210, -198, 2);
  const rf = path((p) => { p.moveTo(-116, -100); p.quadraticCurveTo(-96, -128, -72, -178); p.quadraticCurveTo(0, -190, 72, -178); p.quadraticCurveTo(96, -128, 116, -100); p.quadraticCurveTo(0, -88, -116, -100); }); clay(g, rf, roof, -186, -92, 6); g.save(); g.clip(rf); g.globalAlpha = 0.3; for (let y = 0; y < 4; y++) for (let i = -6; i < 7; i++) line(g, dark(roof, 0.35), 3, (q) => q.arc(i * 20 + (y % 2) * 10, -168 + y * 20, 10, 0.2, Math.PI - 0.2)); g.restore(); 
  clay(g, arch(-6, 2, 52, 84), '#fff6e6', -82, 2, 2); clay(g, arch(-6, 2, 40, 76), door, -74, 2, 3); fill(g, circle(8, -32, 3.5), '#ffcb3a'); for (const x of [-60, 52]) { clay(g, box(x - 20, -80, 40, 42, 6), '#fff6e6', -80, -38, 2); pane(g, box(x - 14, -74, 28, 30, 4), x, -59, 18, () => line(g, '#fff6e6', 3, (q) => { q.moveTo(x, -74); q.lineTo(x, -44); q.moveTo(x - 14, -59); q.lineTo(x + 14, -59); })); clay(g, box(x - 22, -38, 44, 9, 4), '#a9714b', -38, -29, 2); for (const d of [-12, 0, 12]) bloom(g, x + d, -40, 6, d ? '#ff8fba' : '#ffcb3a'); }
}
export function sunflower(g: G, x: number, y: number, s: number, lean = 0) { at(g, x, y, s, () => { const q = g; q.rotate(lean); line(q, '#5a9f55', 7, (c) => { c.moveTo(0, 0); c.quadraticCurveTo(-6, -50, 0, -96); }); for (const d of [-1, 1]) clay(q, path((p) => { p.moveTo(0, -40 + d * 8); p.quadraticCurveTo(d * 20, -64, d * 34, -52 + d * 4); p.quadraticCurveTo(d * 20, -34, 0, -40 + d * 8); }), '#6cc96a', -64, -34, 2); for (let i = 0; i < 12; i++) { q.save(); q.translate(0, -104); q.rotate((i / 12) * TAU); fill(q, oval(0, -22, 7, 13), i % 2 ? '#ffcb3a' : '#ffb52e'); q.restore(); } clay(q, circle(0, -104, 15), '#8a5a3b', -119, -89, 3); }); }
export function spire(g: G, x: number, y: number, r: number, hh: number, c: string) {
  clay(g, path((p) => { p.moveTo(x - r, y); p.quadraticCurveTo(x - r * 0.38, y - hh * 0.4, x, y - hh); p.quadraticCurveTo(x + r * 0.38, y - hh * 0.4, x + r, y); p.quadraticCurveTo(x, y + r * 0.28, x - r, y); }), c, y - hh, y + r * 0.15, 5);
  g.save(); g.globalAlpha = 0.22; for (const k of [0.3, 0.52, 0.74]) { const yy = y - hh * (1 - k), ww = r * k * 0.86; line(g, dark(c, 0.5), 3, (q) => { q.moveTo(x - ww, yy); q.quadraticCurveTo(x, yy + ww * 0.3, x + ww, yy); }); } g.restore(); clay(g, circle(x, y - hh, 7), '#ffcb3a', y - hh - 7, y - hh + 7, 2);
}
/** Murkrone med tinder. */
export function crenel(g: G, x0: number, x1: number, y: number, c: string, s = 1) { const n = Math.max(2, Math.round((x1 - x0) / (34 * s))), k = (x1 - x0) / n; for (let i = 0; i < n; i++) clay(g, box(x0 + i * k + k * 0.16, y - 20 * s, k * 0.68, 28 * s, 5 * s), c, y - 20 * s, y + 8 * s, 2 * s); clay(g, box(x0 - 6 * s, y, x1 - x0 + 12 * s, 16 * s, 7 * s), light(c, 0.3), y, y + 16 * s, 3 * s); }
export function bricks(g: G, p: Path2D, x0: number, x1: number, y0: number, y1: number, c: string, n: number, seed: number) { const r = seeded(seed); g.save(); g.clip(p); g.globalAlpha = 0.5; for (let i = 0; i < n; i++) { const y = y0 + Math.floor(r() * ((y1 - y0) / 20)) * 20, x = x0 + r() * (x1 - x0); fill(g, box(x, y, 24 + r() * 10, 12, 5), i % 2 ? dark(c, 0.09) : light(c, 0.5)); } g.restore(); }
export const arch = (x: number, y: number, w: number, h: number) => path((p) => { p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h + w / 2); p.arc(x, y - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, y); p.closePath(); });
export function archWin(g: G, x: number, y: number, w: number, h: number, frame = '#fff6e6') { clay(g, arch(x, y + 5, w + 14, h + 12), frame, y - h, y + 6, 3); pane(g, arch(x, y, w, h), x, y - h * 0.5, h * 0.5, () => line(g, frame, 4, (q) => { q.moveTo(x, y); q.lineTo(x, y - h); q.moveTo(x - w / 2, y - h * 0.48); q.lineTo(x + w / 2, y - h * 0.48); })); clay(g, box(x - w / 2 - 12, y, w + 24, 11, 5), frame, y, y + 11, 2); }
export function rose(g: G, x: number, y: number, r: number, c: string) { clay(g, circle(x, y, r), c, y - r, y + r, r * 0.22); line(g, dark(c, 0.25), Math.max(1.6, r * 0.16), (q) => { q.arc(x, y, r * 0.55, 0.4, 3.6); q.moveTo(x + r * 0.2, y); q.arc(x, y, r * 0.24, 0, 4); }); }
/** Rosenbusk; roserne ligger som perler i løvet. */
export function roseBush(g: G, x: number, y: number, rx: number, ry: number, cs: string[], seed: number, n = 9) { shadow(g, x + 6, y + ry * 0.9, rx * 1.1, 0.2); crown(g, x, y, rx, ry, '#5fb56a', seed, 4); const r = seeded(seed + 40); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(), k = 0.35 + r() * 0.42; rose(g, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, 7.5 + r() * 3, cs[i % cs.length]); } }
/** Bjergtinde med lys side, skyggeside og sne på toppen. */
export function peak(g: G, x: number, y: number, w: number, h: number, c: string) {
  const L = poly(x - w * 0.5, y, x - w * 0.3, y - h * 0.42, x - w * 0.2, y - h * 0.5, x, y - h, x + w * 0.16, y - h * 0.62, x + w * 0.27, y - h * 0.52, x + w * 0.5, y); g.fillStyle = lin(g, y - h, y, light(c, 0.35), c); g.fill(L);
  g.save(); g.clip(L); g.fillStyle = lin(g, y - h, y, dark(c, 0.16), alpha(dark(c, 0.1), 0)); g.fill(poly(x, y - h, x + w * 0.05, y - h * 0.62, x - w * 0.03, y - h * 0.34, x + w * 0.1, y, x + w * 0.6, y, x + w * 0.6, y - h)); fill(g, poly(x - w * 0.4, y - h * 1.02, x + w * 0.4, y - h * 1.02, x + w * 0.19, y - h * 0.6, x + w * 0.1, y - h * 0.68, x + w * 0.05, y - h * 0.55, x - w * 0.02, y - h * 0.68, x - w * 0.09, y - h * 0.56, x - w * 0.13, y - h * 0.66, x - w * 0.3, y - h * 0.44), 'rgba(255,255,255,.85)'); g.restore();
}
/** Iskrystal med tre facetter og spids. Origo ved foden. */
export function crystal(g: G, x: number, y: number, w: number, h: number, c: string, lean = 0) {
  at(g, x, y, 1, () => {
    g.rotate(lean); const s = w / 2, a = -h + w * 0.95, b = -s * 0.3, d = s * 0.42;
    for (const [p, l, k] of [[poly(-s, 0, b, 7, b, a + 9, -s, a), 0.5, 0.05], [poly(b, 7, d, 7, d, a + 9, b, a + 9), 0.22, 0], [poly(d, 7, s, 0, s, a, d, a + 9), 0, 0.14]] as const) { g.fillStyle = lin(g, a, 0, light(dark(c, k), l), dark(c, k), light(dark(c, k), 0.45)); g.fill(p); }
    fill(g, poly(-s, a, b, a + 9, 0, -h), light(c, 0.75)); fill(g, poly(b, a + 9, d, a + 9, 0, -h), light(c, 0.45)); fill(g, poly(d, a + 9, s, a, 0, -h), dark(c, 0.08));
    line(g, 'rgba(255,255,255,.75)', 2.5, (q) => { q.moveTo(-s + 1, 0); q.lineTo(-s + 1, a); q.lineTo(0, -h); q.moveTo(b, a + 12); q.lineTo(b, -h * 0.2); q.moveTo(-s, a); q.lineTo(b, a + 9); q.lineTo(d, a + 9); q.lineTo(s, a); }); fill(g, poly(b + s * 0.14, a + 24, d - s * 0.18, a + 24 - s * 0.2, d - s * 0.18, a + h * 0.2, b + s * 0.14, a + h * 0.3), 'rgba(255,255,255,.35)');
  });
}
export const mound = (g: G, x: number, y: number, rx: number, ry: number) => clay(g, path((p) => { p.moveTo(x - rx, y); p.bezierCurveTo(x - rx * 0.8, y - ry * 1.3, x - rx * 0.1, y - ry * 1.2, x + rx * 0.2, y - ry * 0.8); p.bezierCurveTo(x + rx * 0.5, y - ry, x + rx * 0.9, y - ry * 0.4, x + rx, y); p.quadraticCurveTo(x, y + ry * 0.4, x - rx, y); }), '#f1f6ff', y - ry * 1.1, y + ry * 0.2, 4);
export function snowPine(g: G, x: number, y: number, s: number, c = '#4fa596') {
  at(g, x, y, s, () => { shadow(g, 6, 0, 56, 0.2); clay(g, box(-9, -30, 18, 32, 5), '#a9714b', -30, 2, 2);
    for (const [yy, r] of [[-22, 56], [-62, 46], [-100, 35], [-134, 24]]) { const p = path((q) => { q.moveTo(-r, yy); q.quadraticCurveTo(-r * 0.28, yy - 26, 0, yy - 62); q.quadraticCurveTo(r * 0.28, yy - 26, r, yy); q.quadraticCurveTo(0, yy + 15, -r, yy); }); clay(g, p, c, yy - 62, yy + 9, 4); g.save(); g.clip(p); fill(g, path((q) => { q.moveTo(-r * 1.1, yy - 4); q.quadraticCurveTo(-r * 0.6, yy - 6, -r * 0.42, yy - 15); q.quadraticCurveTo(-r * 0.2, yy - 4, 0, yy - 18); q.quadraticCurveTo(r * 0.2, yy - 8, r * 0.38, yy - 20); q.lineTo(r * 0.1, yy - 70); q.lineTo(-r * 0.6, yy - 70); q.closePath(); }), '#f6faff'); g.restore(); } });
}
export function palace(g: G) {
  shadow(g, 14, 8, 250, 0.22); const A = '#9fdcf5', L = '#bdb4f4', P = '#f0b8e0';
  for (const [x, hh, ww, c, r] of [[-172, 176, 44, L, -0.1], [176, 190, 46, A, 0.1], [-128, 262, 54, A, -0.05], [134, 276, 56, L, 0.05], [-72, 344, 62, L, -0.02], [76, 330, 60, A, 0.02], [0, 414, 82, A, 0]] as const) crystal(g, x, 0, ww, hh, c, r);
  star(g, 0, -352, 17, '#ffffff'); lit(g, () => { for (const [x, y, r] of [[0, -340, 130], [-72, -270, 80], [76, -260, 80]]) glow(g, x, y, r, '#bfe9ff', 0.55); });
  // Facade med port, trappe og balkon
  const F = poly(-150, 6, -150, -138, -112, -176, -44, -190, 44, -190, 112, -176, 150, -138, 150, 6); g.fillStyle = lin(g, -190, 6, '#e8f8ff', '#b5e2f8', '#cfd6fb'); g.fill(F); g.save(); g.clip(F); for (const [q, c] of [[[-150, 6, -150, -138, -112, -176, -98, 6], 'rgba(255,255,255,.4)'], [[150, 6, 150, -138, 112, -176, 98, 6], 'rgba(120,130,220,.24)'], [[-98, -80, -44, -190, 0, -150, -60, -60], 'rgba(255,255,255,.35)'], [[60, -60, 44, -190, 112, -176, 98, -70], 'rgba(150,150,230,.16)']] as [number[], string][]) fill(g, poly(...q), c); g.restore();
  line(g, 'rgba(255,255,255,.9)', 4, (q) => { q.moveTo(-150, 0); q.lineTo(-150, -138); q.lineTo(-112, -176); q.lineTo(-44, -190); q.lineTo(44, -190); q.lineTo(112, -176); q.lineTo(150, -138); });
  for (const x of [-112, 112]) { pane(g, poly(x - 14, -44, x - 14, -94, x, -114, x + 14, -94, x + 14, -44), x, -78, 34, () => line(g, '#f4fbff', 3.5, (q) => { q.moveTo(x, -44); q.lineTo(x, -112); q.moveTo(x - 14, -72); q.lineTo(x + 14, -72); }), '#ffd98a'); }
  const gate = (k: number) => path((p) => { p.moveTo(-52 - k, 6); p.lineTo(-52 - k, -78); p.quadraticCurveTo(-48 - k, -126, 0, -146 - k); p.quadraticCurveTo(48 + k, -126, 52 + k, -78); p.lineTo(52 + k, 6); p.closePath(); }); clay(g, gate(13), '#f0f9ff', -160, 6, 4); g.fillStyle = lin(g, -146, 6, '#6f8fe0', '#8fc4f2', '#d9f3ff'); g.fill(gate(0)); g.save(); g.clip(gate(0)); for (const [x, hh, c] of [[-40, 80, L], [42, 88, L], [-18, 50, A], [22, 44, P]] as const) crystal(g, x, -6, 24, hh, c); fill(g, poly(-22, -6, 22, -6, 60, 8, -60, 8), '#ffffff'); g.restore(); lit(g, () => { g.save(); g.clip(gate(0)); glow(g, 0, -40, 120, '#ffe2a0', 0.85); g.restore(); glow(g, 0, 16, 190, '#ffe2a0', 0.4, 0.3); });
  clay(g, box(-84, -186, 168, 17, 7), '#f6fbff', -186, -169, 3); for (let i = 0; i < 9; i++) fill(g, poly(-78 + i * 18, -170, -66 + i * 18, -170, -72 + i * 18, -154 + (i % 3) * 7 - 7), '#d9f1fc'); for (const x of [-78, 78]) { crystal(g, x, -182, 15, 46, P); }
  for (const [k, y] of [[104, 20], [84, 7]]) clay(g, box(-k, y - 6, k * 2, 17, 7), '#eaf6ff', y - 6, y + 11, 3); mound(g, -168, 14, 74, 34); mound(g, 172, 16, 82, 36); crystal(g, -128, 14, 24, 62, P, -0.14); crystal(g, 134, 16, 26, 70, P, 0.16); crystal(g, 156, 18, 18, 44, A, 0.3);
}
export function igloo(g: G) {
  shadow(g, 10, 4, 138, 0.22); const d = path((p) => { p.moveTo(-112, 4); p.bezierCurveTo(-112, -148, 112, -148, 112, 4); p.quadraticCurveTo(0, 20, -112, 4); }); clay(g, d, '#e6f1ff', -110, 10, 6); g.save(); g.clip(d); for (const [y, n] of [[-26, 0], [-54, 1], [-80, 0]]) { line(g, 'rgba(120,150,215,.34)', 3, (q) => { q.moveTo(-120, y + 8); q.quadraticCurveTo(0, y - 10, 120, y + 8); }); for (let i = -3; i < 4; i++) line(g, 'rgba(120,150,215,.34)', 3, (q) => { const x = i * 38 + n * 19; q.moveTo(x, y); q.lineTo(x * 0.92, y - 26); }); } g.restore();
  clay(g, arch(30, 12, 106, 92), '#f4f9ff', -80, 12, 5); fill(g, arch(30, 12, 74, 72), '#5f7fc4'); g.save(); g.clip(arch(30, 12, 74, 72)); g.fillStyle = lin(g, -60, 12, '#4a64ad', '#9fbce8'); g.fillRect(-20, -70, 110, 90); lit(g, () => { g.save(); g.clip(arch(30, 12, 74, 72)); glow(g, 30, -14, 86, '#ffb54d', 0.95); g.restore(); glow(g, 34, 16, 110, '#ffc861', 0.4, 0.3); }); g.restore(); mound(g, -92, 14, 44, 18);
}
/** Træstammer i disen: jo længere væk, jo lysere. */
export function woods(g: G, w: number, y: number, c: string, n: number, seed: number, tw: number) {
  const r = seeded(seed); for (let i = 0; i < n; i++) { const x = ((i + 0.2 + r() * 0.6) * w) / n, k = tw * (0.7 + r() * 0.6); g.fillStyle = lin(g, 0, y, dark(c, 0.06), c); g.fill(path((p) => { p.moveTo(x - k, y + 10); p.quadraticCurveTo(x - k * 0.5, y - 40, x - k * 0.45, -10); p.lineTo(x + k * 0.45, -10); p.quadraticCurveTo(x + k * 0.5, y - 40, x + k, y + 10); p.closePath(); })); if (i % 2) line(g, c, k * 0.4, (q) => { q.moveTo(x, y * 0.42); q.quadraticCurveTo(x + k * 1.5, y * 0.3, x + k * 2.6, y * 0.04); }); }
  const q: number[] = []; for (let i = 0; i < n * 2.4; i++) q.push(((i + r()) * w) / (n * 2.4), 6 + r() * 34, 46 + r() * 30); fill(g, blobs(...q), dark(c, 0.03));
}
export function round(g: G, x: number, y: number, r: number, frame = '#e0a566') { clay(g, circle(x, y, r + 7), frame, y - r - 7, y + r + 7, 3); pane(g, circle(x, y, r), x, y, r, () => line(g, frame, 4, (q) => { q.moveTo(x, y - r); q.lineTo(x, y + r); q.moveTo(x - r, y); q.lineTo(x + r, y); })); }
export function toadstool(g: G, x: number, y: number, s: number, c: string) { at(g, x, y, s, () => { shadow(g, 2, 2, 26, 0.2); clay(g, path((p) => { p.moveTo(-9, 2); p.quadraticCurveTo(-5, -16, -8, -30); p.lineTo(8, -30); p.quadraticCurveTo(5, -16, 9, 2); p.closePath(); }), '#fff3e0', -30, 2, 2); clay(g, path((p) => { p.moveTo(-28, -26); p.bezierCurveTo(-26, -62, 26, -62, 28, -26); p.quadraticCurveTo(0, -17, -28, -26); }), c, -54, -20, 3); for (const [a, b, r] of [[-13, -34, 4], [3, -43, 5], [15, -32, 3.5]]) fill(g, circle(a, b, r), 'rgba(255,250,240,.9)'); }); }
/** Svampehus med dør, vindue og skorsten. */
export function shroom(g: G, c: string, door: string) {
  shadow(g, 10, 6, 112, 0.26); clay(g, box(48, -196, 24, 48, 5), '#c98a70', -196, -148, 3); clay(g, box(43, -202, 34, 12, 5), '#e0a58a', -202, -190, 2);
  clay(g, path((p) => { p.moveTo(-74, 2); p.bezierCurveTo(-52, -40, -62, -80, -54, -118); p.lineTo(54, -118); p.bezierCurveTo(62, -80, 52, -40, 74, 2); p.quadraticCurveTo(0, 20, -74, 2); }), '#fff0da', -118, 10, 6); g.save(); g.globalAlpha = 0.5; for (const x of [-42, 44]) line(g, '#e8c9a0', 3, (q) => { q.moveTo(x, -8); q.quadraticCurveTo(x * 0.9, -30, x * 0.95, -50); }); g.restore();
  clay(g, arch(-14, 9, 60, 88), '#e0a566', -79, 9, 3); clay(g, arch(-14, 9, 46, 80), door, -71, 9, 3); fill(g, circle(0, -26, 4), '#ffcb3a'); g.save(); g.translate(-14, -48); g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-18, -5, -7, -15, 0, -5); g.bezierCurveTo(7, -15, 18, -5, 0, 9); g.fillStyle = '#ffe7a0'; g.fill(); lit(g, () => { glow(g, 0, 0, 46, '#ffc861', 0.6); g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-18, -5, -7, -15, 0, -5); g.bezierCurveTo(7, -15, 18, -5, 0, 9); g.fillStyle = '#fff4b8'; g.fill(); }); g.restore(); round(g, 38, -56, 13);
  const cap = path((p) => { p.moveTo(-122, -104); p.bezierCurveTo(-118, -218, 118, -218, 122, -104); p.quadraticCurveTo(0, -72, -122, -104); }); fill(g, path((p) => { p.moveTo(-116, -104); p.quadraticCurveTo(0, -56, 116, -104); p.quadraticCurveTo(0, -120, -116, -104); }), '#f3d6b4'); clay(g, cap, c, -196, -86, 8); g.save(); g.clip(cap); for (const [x, y, r] of [[-72, -126, 16], [-28, -164, 19], [30, -134, 15], [72, -158, 13], [98, -116, 11], [-104, -106, 9], [4, -104, 9]]) { fill(g, oval(x, y + 2, r, r * 0.86), dark(c, 0.12)); fill(g, oval(x, y, r, r * 0.86), '#fff6e6'); } g.restore(); gloss(g, -60, -162, 26, 8, -0.7, 0.4);
}
/** Klokkeblomst, der lyser om natten. */
export function bell(g: G, x: number, y: number, s: number, c: string, flip = false) { at(g, x, y, s, () => { line(g, '#4f9f68', 5, (q) => { q.moveTo(0, 0); q.bezierCurveTo(-4, -34, 0, -64, 24, -66); }); clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(-22, -10, -28, -32); p.quadraticCurveTo(-6, -24, 0, 0); }), '#5fb87a', -32, 0, 2); const b = path((p) => { p.moveTo(24, -70); p.bezierCurveTo(46, -66, 40, -46, 50, -34); p.lineTo(39, -37); p.lineTo(31, -29); p.lineTo(21, -36); p.lineTo(9, -31); p.bezierCurveTo(14, -48, 6, -64, 24, -70); }); clay(g, b, c, -70, -30, 3); lit(g, () => { glow(g, 28, -44, 74, c, 0.75); g.globalAlpha = 0.85; clay(g, b, light(c, 0.35), -70, -30, 2); g.globalAlpha = 1; }); }, flip); }
export const fern = (g: G, x: number, y: number, s: number, c: string) => at(g, x, y, s, () => { for (const a of [-1.1, -0.65, -0.2, 0.25, 0.7, 1.15]) { g.save(); g.rotate(a); clay(g, path((p) => { p.moveTo(0, 2); p.quadraticCurveTo(-13, -34, 0, -70); p.quadraticCurveTo(13, -34, 0, 2); }), a > 0 ? c : light(c, 0.14), -70, 2, 2); line(g, 'rgba(255,255,255,.3)', 2, (q) => { q.moveTo(0, -4); q.lineTo(0, -56); }); g.restore(); } });


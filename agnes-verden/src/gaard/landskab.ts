import type { G } from '../engine/scene';
import { TAU, alpha, dark, light, mix, seeded } from '../engine/util';
import { box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../art/kit';

/** Gården: marker, bygninger og alt det, man kan gemme sig ved. Alt er tegnet med foden i (0, 0). */
const at = (g: G, x: number, y: number, s: number, f: () => void) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
const arch = (x: number, y: number, w: number, h: number) => path((p) => { p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h + w / 2); p.arc(x, y - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, y); p.closePath(); });
function rude(g: G, p: Path2D, x: number, y: number, r: number) { g.fillStyle = lin(g, y - r, y + r, '#9fd8f3', '#e4f7ff'); g.fill(p); g.save(); g.clip(p); fill(g, poly(x - r, y + r * 0.7, x + r * 0.3, y - r * 1.2, x + r * 0.7, y - r * 1.2, x - r * 0.5, y + r * 1.2), 'rgba(255,255,255,.45)'); g.restore(); }
export const lin = (g: G, y0: number, y1: number, ...c: string[]) => { const gr = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => gr.addColorStop(c.length > 1 ? i / (c.length - 1) : 0, v)); return gr; };
export const wash = (g: G, w: number, y0: number, y1: number, ...c: string[]) => { g.fillStyle = lin(g, y0, y1, ...c); g.fillRect(-2, y0, w + 4, y1 - y0); };
export function glow(g: G, x: number, y: number, r: number, c: string, a: number, flat = 1) {
  g.save(); g.translate(x, y); g.scale(1, flat); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, alpha(c, a)); gr.addColorStop(0.45, alpha(c, a * 0.4)); gr.addColorStop(1, alpha(c, 0)); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
export const blobs = (...c: number[]) => path((p) => { for (let i = 0; i < c.length; i += 3) { p.moveTo(c[i] + c[i + 2], c[i + 1]); p.arc(c[i], c[i + 1], c[i + 2], 0, TAU); } });
const shift = (p: Path2D, x: number, y: number) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };
/** Som clay(), men tåler former, der overlapper sig selv (løv, skyer, tag af strå). */
export function lump(g: G, p: Path2D, c: string, y0: number, y1: number, d = 5) {
  g.save(); g.fillStyle = lin(g, y0, y1, dark(c, 0.1), dark(c, 0.2)); g.fill(p); g.clip(p);
  const a = shift(p, -d * 0.45, -d); g.fillStyle = light(c, 0.42); g.fill(a); g.clip(a);
  g.fillStyle = lin(g, y0, y1, light(c, 0.18), c, dark(c, 0.06)); g.fill(shift(p, d * 0.3, d * 0.5)); g.restore();
}
/** Som clay(), men tåler former, der overlapper sig selv (løv, skyer, tag af strå). */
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
export function land(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string, c2 = dark(c, 0.08)) {
  const f = (x: number) => y + Math.sin((x / w) * Math.PI * n + ph) * amp, p = path((q) => { q.moveTo(-4, h + 4); for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x)); q.lineTo(w + 24, h + 4); q.closePath(); });
  g.fillStyle = lin(g, y - amp, h, light(c, 0.2), c, c2); g.fill(p); line(g, alpha(light(c, 0.55), 0.6), 3, (q) => { for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x) + 1.5); });
  return p;
}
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
export function dam(g: G, W: [number, number, number, number][], bank: string, top: string, low: string, edge = 14) {
  const P = (k: number, dy = 0) => path((p) => { for (const [x, y, rx, ry] of W) { p.moveTo(x + rx + k, y + dy); p.ellipse(x, y + dy, rx + k, ry + k * 0.62, 0, 0, TAU); } });
  const y0 = Math.min(...W.map(([, y, , r]) => y - r)), y1 = Math.max(...W.map(([, y, , r]) => y + r));
  fill(g, P(edge + 5, 5), alpha(dark(bank, 0.5), 0.35)); g.fillStyle = lin(g, y0 - 10, y1 + 10, dark(bank, 0.06), light(bank, 0.25)); g.fill(P(edge)); const p = P(0); fill(g, p, dark(low, 0.3));
  g.save(); g.clip(p); g.fillStyle = lin(g, y0, y1, top, low); g.fill(P(0, 8)); g.globalAlpha = 0.35; for (const [x, y, rx, ry] of W) fill(g, oval(x - rx * 0.1, y + ry * 0.35, rx * 0.66, ry * 0.3), light(top, 0.5)); g.restore();
}
export function lade(g: G) {
  shadow(g, 14, 4, 215, 0.28);
  const wall = path((p) => { p.moveTo(-160, 0); p.lineTo(-160, -176); p.lineTo(-118, -266); p.lineTo(0, -330); p.lineTo(118, -266); p.lineTo(160, -176); p.lineTo(160, 0); p.closePath(); });
  clay(g, wall, '#e2504e', -330, 0, 6); g.save(); g.clip(wall); for (let x = -140; x < 160; x += 28) line(g, 'rgba(120,20,40,.16)', 3, (q) => { q.moveTo(x, -330); q.lineTo(x, 0); }); g.fillStyle = lin(g, -200, -140, 'rgba(90,20,50,.28)', 'rgba(90,20,50,0)'); g.fillRect(-160, -200, 320, 60); g.restore();
  // Port med dybde: gulv af halm, hø og varmt lys
  const gate = box(-84, -168, 168, 170, [26, 26, 0, 0]); fill(g, gate, '#5a3b46');
  g.save(); g.clip(gate); g.fillStyle = lin(g, -168, 0, '#4a3040', '#7a5148'); g.fillRect(-90, -170, 180, 172); fill(g, poly(-54, -140, 54, -140, 54, -34, -54, -34), '#83584b'); for (let x = -36; x < 54; x += 18) line(g, 'rgba(60,30,40,.3)', 2.5, (q) => { q.moveTo(x, -140); q.lineTo(x, -34); }); fill(g, poly(-54, -34, 54, -34, 90, 4, -90, 4), '#dcae62');
  lump(g, blobs(26, -44, 24, 52, -40, 26, 38, -62, 20, 68, -30, 20), '#f3c552', -80, -10, 4); for (let i = 0; i < 9; i++) line(g, 'rgba(255,240,180,.8)', 2.5, (q) => { q.moveTo(18 + i * 7, -58 + (i % 3) * 14); q.lineTo(26 + i * 7, -66 + (i % 4) * 14); });
  line(g, '#4a3040', 3, (q) => { q.moveTo(-26, -170); q.lineTo(-26, -130); }); g.restore();
  line(g, '#fff6e6', 9, (q) => { q.moveTo(-88, 0); q.lineTo(-88, -146); q.quadraticCurveTo(-88, -172, -60, -172); q.lineTo(60, -172); q.quadraticCurveTo(88, -172, 88, -146); q.lineTo(88, 0); });
  // Høloftet
  clay(g, circle(0, -238, 34), '#fff6e6', -272, -204, 4); fill(g, circle(0, -238, 26), '#5a3b46'); g.save(); g.clip(circle(0, -238, 26)); lump(g, blobs(-14, -216, 16, 8, -222, 18, 24, -214, 14), '#f3c552', -240, -200, 3); g.restore(); 
  // Tag
  for (const d of [-1, 1]) { const rf = poly(0, -352, d * 134, -280, d * 184, -170, d * 166, -160, d * 120, -262, 0, -326); clay(g, rf, '#7d5f78', -352, -160, 5); for (const [a, b, c, e] of [[36, -333, 32, -310], [80, -309, 74, -287], [148, -249, 131, -238], [165, -212, 149, -200]]) line(g, 'rgba(50,30,60,.22)', 3, (q) => { q.moveTo(d * a, b); q.lineTo(d * c, e); }); }
  clay(g, box(-13, -366, 26, 22, 8), '#ffcb3a', -366, -344, 3);
}
export function stald(g: G) {
  shadow(g, 10, 4, 150, 0.25);
  clay(g, box(-112, -132, 224, 132, 6), '#fff3dc', -132, 0, 4); const beam = (q: Path2D, y0: number, y1: number) => clay(g, q, '#a65a48', y0, y1, 2);
  beam(box(-114, -12, 228, 14, 4), -12, 2); for (const x of [-112, -8, 98]) beam(box(x, -130, 15, 130, 3), -130, 0);
  for (const x of [-96, 8]) {
    fill(g, box(x, -112, 90, 112, [12, 12, 0, 0]), '#5a3b46'); g.save(); g.clip(box(x, -112, 90, 112, [12, 12, 0, 0])); fill(g, box(x, -40, 90, 40, 0), '#7a5148'); lump(g, blobs(x + 22, -62, 14, x + 45, -66, 17, x + 68, -62, 14), '#f3c552', -82, -46, 3); g.restore();
  }
  // Stråtag med kragetræer
  const roof = path((p) => { p.moveTo(-142, -118); p.quadraticCurveTo(-126, -170, -98, -222); p.quadraticCurveTo(0, -234, 98, -222); p.quadraticCurveTo(126, -170, 142, -118); p.quadraticCurveTo(110, -106, 72, -114); p.quadraticCurveTo(0, -104, -72, -114); p.quadraticCurveTo(-110, -106, -142, -118); });
  clay(g, roof, '#dfb45e', -232, -104, 7); g.save(); g.clip(roof); const r = seeded(4); for (let i = 0; i < 74; i++) { const x = -138 + r() * 276, y = -214 + r() * 100, k = x * 0.16; line(g, i % 3 ? 'rgba(140,90,40,.24)' : 'rgba(255,240,190,.5)', 2.6, (q) => { q.moveTo(x, y); q.lineTo(x + k * 0.5, y + 20); }); } g.restore();
  clay(g, box(-108, -234, 216, 22, 11), '#c4934a', -234, -212, 3); for (let x = -92; x <= 92; x += 30.6) for (const d of [-1, 1]) line(g, '#8f6238', 5, (q) => { q.moveTo(x - d * 9, -214); q.lineTo(x + d * 7, -240); });
  // Hestesko
  line(g, '#8d8798', 6, (q) => q.arc(0, -84, 9, Math.PI * 0.85, Math.PI * 2.15)); 
}
/** Staldens halvdøre, som dyrene kigger ud over. */
export function stalddoere(g: G) { for (const x of [-96, 8]) {
    clay(g, box(x - 3, -56, 96, 56, 5), '#4fa887', -56, 0, 3); line(g, '#fff6e6', 6, (q) => { q.moveTo(x + 6, -48); q.lineTo(x + 84, -8); q.moveTo(x + 84, -48); q.lineTo(x + 6, -8); }); clay(g, box(x - 6, -62, 102, 11, 5), '#fff6e6', -62, -51, 2);
} }
export function traktor(g: G, c = '#4a9fe8', hjul = true) {
  shadow(g, 6, 4, 130, 0.28);
  clay(g, box(-30, -86, 112, 56, [14, 26, 12, 10]), c, -86, -30, 5); clay(g, box(70, -76, 16, 38, 6), '#fff6e6', -76, -38, 2); for (const y of [-70, -60, -50]) line(g, 'rgba(59,47,74,.25)', 3, (q) => { q.moveTo(74, y); q.lineTo(82, y); });
  clay(g, box(38, -132, 11, 50, 5), '#6b5566', -132, -82, 2); clay(g, box(33, -138, 21, 11, 5), '#6b5566', -138, -127, 2);
  for (const x of [-78, -8]) clay(g, box(x, -148, 9, 80, 4), c, -148, -68, 2); rude(g, box(-69, -138, 61, 56, 6), -40, -112, 26); clay(g, box(-90, -160, 104, 17, 8), '#ffcb3a', -160, -143, 4);
  clay(g, path((p) => { p.moveTo(-104, -52); p.bezierCurveTo(-100, -104, -20, -104, -14, -48); p.lineTo(-14, -30); p.lineTo(-104, -30); p.closePath(); }), dark(c, 0.12), -96, -30, 4);
  if (hjul) for (const [x, r] of HJUL) traktorhjul(g, x, r, 0);
  gloss(g, 14, -78, 26, 4, 0, 0.4);
}
export const HJUL = [[-58, 46], [58, 30]] as const;
export const traktorhjul = (g: G, X: number, r: number, a0: number) => { g.save(); g.translate(X, 0); const x = 0; clay(g, circle(x, -r, r), '#5a4a63', -2 * r, 0, 4); for (let i = 0; i < 12; i++) { const a = a0 + (i / 12) * TAU; line(g, '#463850', r * 0.13, (q) => { q.moveTo(x + Math.cos(a) * r * 0.8, -r + Math.sin(a) * r * 0.8); q.lineTo(x + Math.cos(a) * r * 0.92, -r + Math.sin(a) * r * 0.92); }); } clay(g, circle(x, -r, r * 0.58), '#ffcb3a', -r * 1.58, -r * 0.42, 3); for (let i = 0; i < 4; i++) { const a = a0 + (i / 4) * TAU; fill(g, circle(x + Math.cos(a) * r * 0.38, -r + Math.sin(a) * r * 0.38, r * 0.07), '#c98f1a'); } fill(g, circle(x, -r, r * 0.2), '#fff6e6'); g.restore(); };
export function baller(g: G) {
  shadow(g, 4, 4, 86, 0.24); const c = '#f3c552';
  for (const [x, y] of [[-34, -29], [34, -29], [0, -80]]) { clay(g, circle(x, y, 31), c, y - 31, y + 31, 4); for (const r of [22, 14, 6]) line(g, 'rgba(160,105,30,.35)', 3, (q) => q.arc(x, y, r, 0.5, 5.6)); }
}
export function stakit(g: G, x0: number, x1: number, y: number, s = 1) { for (let x = x0; x <= x1; x += 58 * s) clay(g, box(x, y - 62 * s, 15 * s, 66 * s, [7 * s, 7 * s, 2, 2]), '#fff6e6', y - 62 * s, y + 4 * s, 2 * s); for (const d of [-48, -24]) clay(g, box(x0 - 14 * s, y + d * s, x1 - x0 + 34 * s, 11 * s, 5 * s), '#fff6e6', y + d * s, y + (d + 11) * s, 2 * s); }
export const APPLES: [number, number][] = [[-74, -192], [-32, -240], [22, -196], [70, -226], [84, -166], [-20, -148], [-92, -146], [34, -262], [44, -132]];
export function appleTree(g: G, fruit = true) {
  shadow(g, 16, 2, 130, 0.26); trunk(g, 0, 0, 44, 130); line(g, '#a9714b', 20, (q) => { q.moveTo(8, -84); q.quadraticCurveTo(38, -108, 52, -140); });
  crown(g, 0, -196, 128, 102, '#62bd62', 3, 6); if (!fruit) return;
  for (const [x, y] of APPLES) { line(g, '#7a5138', 3, (q) => { q.moveTo(x, y - 9); q.lineTo(x + 3, y - 17); }); clay(g, circle(x, y, 12), '#f04a45', y - 12, y + 12, 3); gloss(g, x - 4, y - 5, 3, 4, 0.4, 0.7); } for (const [x, y] of [[-66, 6], [58, 12], [86, -2]]) { shadow(g, x, y + 8, 15); clay(g, circle(x, y, 11), '#f04a45', y - 11, y + 11, 3); }
}
export function siv(g: G, x: number, y: number, s: number) { at(g, x, y, s, () => { for (const [a, b, k] of [[-18, -0.16, 74], [-4, 0.03, 96], [12, 0.18, 70]]) { line(g, '#5fae5c', 5, (q) => { q.moveTo(a, 0); q.quadraticCurveTo(a, -k * 0.5, a + b * k, -k); }); clay(g, box(a + b * k - 6, -k - 18, 12, 32, 6), '#a9714b', -k - 18, -k + 14, 2); } for (const d of [-1, 1]) line(g, '#79c46b', 6, (q) => { q.moveTo(d * 5, 0); q.quadraticCurveTo(d * 14, -32, d * 34, -44); }); }); }
export function lily(g: G, x: number, y: number, s: number, c?: string) { at(g, x, y, s, () => { fill(g, oval(3, 4, 27, 11), 'rgba(30,60,110,.18)'); clay(g, path((p) => { p.moveTo(0, 0); p.ellipse(0, 0, 27, 11, 0, 0.35, TAU - 0.15); p.closePath(); }), '#6cc96a', -11, 11, 2); if (c) { for (const a of [-1, -0.5, 0, 0.5, 1]) { g.save(); g.translate(-4, -2); g.rotate(a * 0.9); clay(g, oval(0, -11, 6, 13), c, -24, 2, 2); g.restore(); } } }); }
export function hoensehus(g: G) {
  shadow(g, 6, 4, 130, 0.24); for (const x of [-86, 78]) clay(g, box(x, -56, 14, 60, 4), '#a9714b', -56, 4, 2); clay(g, box(-104, -164, 208, 114, 7), '#ffd98a', -164, -50, 5); for (let y = -146; y < -56; y += 18) line(g, 'rgba(160,105,30,.25)', 3, (q) => { q.moveTo(-100, y); q.lineTo(100, y); });
  fill(g, arch(-34, -52, 56, 74), '#5a3b46'); line(g, '#fff6e6', 7, (q) => { q.moveTo(-64, -52); q.lineTo(-64, -98); q.arc(-34, -98, 30, Math.PI, 0); q.lineTo(-4, -52); }); rude(g, circle(56, -108, 20), 56, -108, 20); line(g, '#fff6e6', 6, (q) => { q.arc(56, -108, 21, 0, TAU); q.moveTo(36, -108); q.lineTo(76, -108); q.moveTo(56, -128); q.lineTo(56, -88); });
  clay(g, path((p) => { p.moveTo(-128, -150); p.lineTo(-10, -244); p.quadraticCurveTo(0, -252, 10, -244); p.lineTo(128, -150); p.lineTo(114, -140); p.lineTo(0, -226); p.lineTo(-114, -140); p.closePath(); }), '#e2504e', -248, -140, 5); clay(g, poly(-92, -160, 0, -230, 92, -160), '#ffe3a6', -230, -160, 2); fill(g, path((p) => { p.moveTo(0, -172); p.bezierCurveTo(-22, -188, -10, -204, 0, -192); p.bezierCurveTo(10, -204, 22, -188, 0, -172); }), '#ff8fba');
  clay(g, poly(-58, -54, -12, -54, -34, 6, -84, 6), '#d9a066', -54, 6, 3); for (let i = 1; i < 5; i++) line(g, '#a9714b', 4, (q) => { q.moveTo(-60 - i * 5, -54 + i * 12); q.lineTo(-14 - i * 4.4, -54 + i * 12); });
}
// ---- Placeringer ----
export interface Sted { x: number; y: number; s: number }
/** Hvor tingene står på en skærm på w × h. Opgaverne foregår på engen foran, under 0.66 h. */
export function steder(w: number, h: number) {
  const G0 = Math.round(h * 0.45);
  return { G0, lade: { x: w * 0.195, y: G0 + 30, s: 0.78 }, stald: { x: w * 0.41, y: G0 + 22, s: 0.72 }, moelle: { x: w * 0.592, y: G0 - 4, s: 1.12 }, trae: { x: w * 0.735, y: G0 + 32, s: 0.84 }, hoensehus: { x: w * 0.915, y: G0 + 30, s: 0.68 },
    traktor: { x: w * 0.565, y: G0 + 88, s: 0.72 }, hoestak: { x: w * 0.335, y: G0 + 66, s: 0.7 }, have: { x: w * 0.245, y: G0 + 142, s: 0.66 }, broend: { x: w * 0.43, y: G0 + 136, s: 0.74 }, dam: { x: w * 0.85, y: h * 0.605, s: 1 }, klokke: { x: w * 0.503, y: G0 + 12, s: 0.82 }, hegn: { x: w * 0.655, y: G0 + 14, s: 0.8 } } satisfies Record<string, number | Sted>;
}
export type Steder = ReturnType<typeof steder>;
/** Himmel, bakker, marker, eng og sti. Tegnes én gang. */
export function bagland(g: G, w: number, h: number) {
  const { G0, lade, dam: D } = steder(w, h); g.fillStyle = lin(g, 0, h * 0.46, '#6fc4f2', '#b9e6f8', '#fff3d6'); g.fillRect(-2, -2, w + 4, h + 4); glow(g, w * 0.55, h * 0.1, 420, '#fffdf0', 0.8);
  land(g, w, h, h * 0.31, 16, 2.6, 0.7, '#bfe0cf'); const L2 = land(g, w, h, h * 0.355, 14, 2.3, 2.3, '#a5dba0');
  g.save(); g.clip(L2); for (const [x, c, d] of [[0.5, '#8fd08a', 1], [0.8, '#ffe066', 1], [1, '#f2d08a', -1], [0.06, '#ffe066', -1]] as const) { const f = poly(x * w - 130, h * 0.48, x * w - 60 + d * 30, h * 0.32, x * w + 70 + d * 30, h * 0.32, x * w + 120, h * 0.48); fill(g, f, c); g.save(); g.clip(f); for (let i = -8; i < 9; i++) line(g, alpha(dark(c, 0.3), 0.22), 3, (q) => { q.moveTo(x * w + d * 30 + i * 9, h * 0.32); q.lineTo(x * w + i * 24, h * 0.49); }); g.restore(); } g.restore();
  for (let i = 0; i < 17; i++) crown(g, w * (0.02 + i * 0.062), h * 0.372 - (i % 3) * 3, 22, 17, mix('#6fbf7a', '#a5dba0', 0.35), i, 2);
  const L3 = land(g, w, h, G0 - 8, 5, 3, 0.4, '#93d980', '#74bf68'), px = lade.x, P1 = '#d9b981', P2 = '#f3ddab';
  g.save(); g.clip(L3); for (const [k, c] of [[8, P1], [0, P2]] as const) { fill(g, path((p) => { p.moveTo(px - 58 - k, G0 + 18); p.bezierCurveTo(px - 50 - k, G0 + 100, px + 70 - k, h * 0.68, px + 60 - k * 2, h + 10); p.lineTo(px + 250 + k * 2, h + 10); p.bezierCurveTo(px + 210 + k, h * 0.7, px + 80 + k, G0 + 90, px + 62 + k, G0 + 18); p.closePath(); }), c); line(g, c, 54 + k * 2, (q) => { q.moveTo(px + 150, h * 0.9); q.bezierCurveTo(w * 0.6, h * 0.97, w * 0.7, h * 0.86, w + 30, h * 0.9); }); } g.restore();
  const r = seeded(6); g.globalAlpha = 0.5; for (let i = 0; i < 24; i++) { const y = G0 + 40 + r() * (h - G0 - 50), x = px + 10 + ((y - G0) / (h - G0)) * 130 + (r() - 0.5) * 100; fill(g, oval(x, y, 4 + r() * 5, 2.5 + r() * 2), i % 2 ? P1 : light(P2, 0.4)); } g.globalAlpha = 1;
  const no = (x: number, y: number) => ((x - D.x) / (w * 0.14)) ** 2 + ((y - D.y) / (h * 0.07)) ** 2 < 1 || (x > px - 60 && x < px + 250 && y < h) || (x > px && Math.abs(y - h * 0.925) < 56);
  tufts(g, w, G0 + 26, h - 10, '#7cc86d', 130, 5, no); sprinkle(g, w, G0 + 40, h - 16, ['#ffffff', '#ffe066', '#ff9fc0'], 40, 8, no); stakit(g, w * 0.8, w + 20, G0 + 12, 0.8);
}
/** Dammens ellipser, så ænderne kan svømme i dem. */
export const damform = (w: number, h: number): [number, number, number, number][] => { const D = steder(w, h).dam; return [[D.x, D.y, w * 0.115, h * 0.048], [D.x - w * 0.05, D.y + h * 0.012, w * 0.075, h * 0.034], [D.x + w * 0.06, D.y - h * 0.012, w * 0.07, h * 0.034]]; };

// ---- Ting på gården ----
export function moellekrop(g: G) { shadow(g, 4, 0, 36, 0.2); clay(g, poly(-19, -86, 19, -86, 30, 0, -30, 0), '#fff6e6', -86, 0, 4); clay(g, path((p) => { p.moveTo(-25, -83); p.quadraticCurveTo(-20, -116, 0, -118); p.quadraticCurveTo(20, -116, 25, -83); p.closePath(); }), '#c96a5a', -118, -83, 3); fill(g, box(-8, -26, 16, 26, [8, 8, 0, 0]), '#7a5148'); rude(g, box(-7, -58, 14, 15, 4), 0, -50, 8); }
export function moellevinger(g: G) { for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); clay(g, box(-2.5, -58, 5, 58, 2), '#a9714b', -58, 0, 1); clay(g, box(2, -56, 14, 42, 3), '#fffaf0', -56, -14, 2); for (let k = 0; k < 4; k++) line(g, '#d9c2a0', 1.6, (q) => { q.moveTo(3, -49 + k * 10); q.lineTo(15, -49 + k * 10); }); g.restore(); } clay(g, circle(0, 0, 7), '#ffcb3a', -7, 7, 1.5); }
export function broendbag(g: G) { shadow(g, 4, 2, 66, 0.26); for (const x of [-46, 40]) clay(g, box(x, -122, 9, 96, 3), '#a9714b', -122, -26, 2); fill(g, oval(0, -46, 46, 15), '#4a3d63'); fill(g, oval(0, -40, 36, 9), '#6fb8e8'); }
export function broendfor(g: G) {
  const p = path((q) => { q.moveTo(-54, -46); q.quadraticCurveTo(-54, 6, 0, 6); q.quadraticCurveTo(54, 6, 54, -46); q.ellipse(0, -46, 54, 18, 0, 0, Math.PI); q.closePath(); }); clay(g, p, '#b9b4c9', -46, 8, 5); g.save(); g.clip(p); for (const [y, o] of [[-22, 0], [-4, 16]]) for (let i = -2; i < 3; i++) { g.strokeStyle = 'rgba(80,70,110,.22)'; g.lineWidth = 3; g.stroke(box(i * 34 - 17 + o, y - 14 + Math.abs(i) * -4, 34, 17, 6)); } g.restore(); line(g, '#d9d5e4', 7, (q) => q.ellipse(0, -46, 51, 16, 0, 0, Math.PI));
  clay(g, path((q) => { q.moveTo(-68, -112); q.lineTo(-6, -154); q.quadraticCurveTo(0, -158, 6, -154); q.lineTo(68, -112); q.lineTo(60, -102); q.lineTo(-60, -102); q.closePath(); }), '#e2705a', -156, -102, 4); for (let i = 0; i < 4; i++) line(g, 'rgba(120,40,40,.2)', 3, (q) => { q.moveTo(-42 + i * 28, -124 + Math.abs(i - 1.5) * 8); q.lineTo(-46 + i * 30, -106); });
}
export function spand(g: G) { line(g, '#8d86a8', 3, (q) => q.arc(0, -20, 15, Math.PI, 0)); clay(g, poly(-17, -20, 17, -20, 13, 8, -13, 8), '#8fa9c9', -20, 8, 3); clay(g, box(-18, -23, 36, 6, 3), '#c3d2e4', -23, -17, 1); }
/** Køkkenhavens bede; grøntsagerne tegnes for sig, så de kan trækkes op. */
export function bede(g: G) { for (let r = 0; r < 2; r++) { const y = r * 44, k = 112 + r * 12; clay(g, box(-k, y - 14, k * 2, 32, 15), '#a87452', y - 14, y + 18, 4); g.globalAlpha = 0.25; for (let x = -k + 22; x < k - 10; x += 26) fill(g, oval(x + (r % 2) * 9, y + 4, 5, 3), '#6b4432'); g.globalAlpha = 1; } for (let i = 0; i < 4; i++) { const x = -92 + i * 62, y = 44; for (const d of [-13, 13, 0]) clay(g, oval(x + d, y - 4, d ? 13 : 14, 17), '#ff9a3d', y - 21, y + 13, 3); line(g, '#4f9a52', 5, (q) => { q.moveTo(x, y - 19); q.quadraticCurveTo(x + 2, y - 30, x + 10, y - 31); }); } }
export function guleroden(g: G, hel = false) { if (hel) clay(g, path((p) => { p.moveTo(-13, -14); p.quadraticCurveTo(0, -24, 13, -14); p.quadraticCurveTo(12, 14, 0, 40); p.quadraticCurveTo(-12, 14, -13, -14); }), '#ff8f3d', -20, 40, 4); else clay(g, path((p) => { p.moveTo(-10, -8); p.quadraticCurveTo(0, -17, 10, -8); p.lineTo(7, 4); p.lineTo(-7, 4); p.closePath(); }), '#ff8f3d', -14, 4, 2); const y = hel ? -18 : -9; for (const a of [-0.7, -0.2, 0.3, 0.75]) line(g, a > 0 ? '#4fae5c' : '#6cc96a', 5, (q) => { q.moveTo(0, y); q.quadraticCurveTo(a * 9, y - 16, a * 20, y - 27 + Math.abs(a) * 8); }); }
export function klokkepael(g: G) { shadow(g, 2, 0, 26, 0.24); clay(g, box(-7, -148, 14, 150, 4), '#a9714b', -148, 2, 3); clay(g, box(-7, -150, 70, 12, 5), '#a9714b', -150, -138, 2); line(g, '#8f5d3c', 6, (q) => { q.moveTo(2, -112); q.lineTo(30, -140); }); }
export function klokken(g: G) { line(g, '#8d86a8', 4, (q) => { q.moveTo(0, 0); q.lineTo(0, 10); }); clay(g, circle(0, 52, 8), '#c98f1a', 44, 60, 2); clay(g, path((p) => { p.moveTo(0, 8); p.bezierCurveTo(18, 8, 17, 28, 22, 40); p.quadraticCurveTo(25, 47, 32, 49); p.lineTo(-32, 49); p.quadraticCurveTo(-25, 47, -22, 40); p.bezierCurveTo(-17, 28, -18, 8, 0, 8); }), '#ffcb3a', 8, 49, 4); gloss(g, -9, 24, 4, 9, 0.2, 0.5); }
/** En stor høvogn til "oven på, under, i, bag og ved siden af". Bag og for, så dyr kan sidde imellem. */
export function vognbag(g: G) { shadow(g, 0, 8, 214, 0.26); clay(g, box(-150, -240, 300, 92, 12), '#c98a55', -240, -148, 5); for (const x of [-100, -50, 0, 50, 100]) line(g, 'rgba(90,50,30,.28)', 4, (q) => { q.moveTo(x, -236); q.lineTo(x, -152); }); }
export function vognfor(g: G) {
  clay(g, box(-160, -162, 320, 56, 10), '#e0a062', -162, -106, 6); line(g, 'rgba(90,50,30,.28)', 4, (q) => { q.moveTo(-150, -134); q.lineTo(150, -134); }); for (const x of [-156, 142]) clay(g, box(x, -250, 14, 146, 5), '#a9714b', -250, -104, 3);
  for (const x of [-138, 138]) { clay(g, circle(x, -56, 62), '#a9714b', -118, 6, 6); fill(g, circle(x, -56, 46), '#7fbf6e'); g.save(); g.translate(x, -56); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); clay(g, box(-5, -50, 10, 48, 4), '#a9714b', -50, 0, 1.5); } clay(g, circle(0, 0, 14), '#ffcb3a', -14, 14, 3); g.restore(); }
}
/** Taget over vognen: her kan man sidde oven på. */
export function vogntag(g: G) { for (const x of [-146, 134]) clay(g, box(x, -344, 12, 110, 4), '#a9714b', -344, -234, 2); clay(g, box(-172, -360, 344, 26, 12), '#e2504e', -360, -334, 5); for (let i = 0; i < 9; i++) clay(g, path((p) => { p.moveTo(-171 + i * 38, -336); p.lineTo(-133 + i * 38, -336); p.quadraticCurveTo(-134 + i * 38, -312, -152 + i * 38, -310); p.quadraticCurveTo(-170 + i * 38, -312, -171 + i * 38, -336); }), i % 2 ? '#fffaf0' : '#e2504e', -336, -310, 2); }
/** En lille bås med to lemme. op = 0 er lukket. */
export function baasbag(g: G, c: string) { shadow(g, 0, 6, 86, 0.26); clay(g, box(-80, -172, 160, 176, [18, 18, 6, 6]), dark(c, 0.12), -172, 4, 5); fill(g, box(-66, -152, 132, 150, 10), '#5b4763'); fill(g, oval(0, -8, 62, 12), '#f3c552'); }
export function baaslem(g: G, c: string) { clay(g, box(-33, -150, 66, 148, 6), light(c, 0.12), -150, -2, 4); line(g, '#fff6e6', 7, (q) => { q.moveTo(-24, -140); q.lineTo(24, -12); q.moveTo(24, -140); q.lineTo(-24, -12); }); }
export function baastag(g: G, c: string) { clay(g, poly(-98, -160, -60, -206, 60, -206, 98, -160), c, -206, -160, 5); clay(g, box(-100, -166, 200, 14, 6), '#fff6e6', -166, -152, 3); for (const x of [-78, 78]) clay(g, box(x - 8, -156, 16, 160, 3), c, -156, 4, 3); }

export function hoeballe(g: G) { shadow(g, 3, 3, 74, 0.26); clay(g, box(-70, -92, 140, 94, 16), '#f3c552', -92, 2, 7); for (const x of [-34, 34]) line(g, '#c98a3a', 6, (q) => { q.moveTo(x, -90); q.quadraticCurveTo(x + 5, -45, x, 0); }); const r = seeded(9); for (let i = 0; i < 22; i++) { const x = -60 + r() * 120, y = -82 + r() * 74; line(g, i % 2 ? 'rgba(160,105,30,.35)' : 'rgba(255,245,200,.7)', 3, (q) => { q.moveTo(x, y); q.lineTo(x + 14, y - 5 + r() * 9); }); } for (const [x, a] of [[-66, -0.6], [-30, -0.1], [26, 0.2], [64, 0.7]]) line(g, '#ffe28a', 5, (q) => { q.moveTo(x, -88); q.lineTo(x + Math.sin(a) * 24, -88 - Math.cos(a) * 18); }); }
/** En halmseng i en trækasse med farvet tæppe. */
export function sengbag(g: G, c: string) { shadow(g, 0, 6, 84, 0.26); clay(g, box(-80, -104, 160, 108, [26, 26, 10, 10]), dark(c, 0.06), -104, 4, 6); fill(g, box(-66, -88, 132, 84, 16), alpha('#fffaf0', 0.45)); clay(g, oval(0, -30, 70, 24), '#f3c552', -54, -6, 4); for (let i = 0; i < 12; i++) line(g, i % 2 ? '#ffe28a' : '#d9a63a', 4, (q) => { const x = -62 + i * 11; q.moveTo(x, -30); q.lineTo(x + (i % 3) * 6 - 6, -48 - (i % 4) * 3); }); }
export function sengfor(g: G, c: string) { clay(g, box(-82, -26, 164, 34, 10), c, -26, 8, 5); for (const x of [-60, 60]) fill(g, circle(x, -9, 5), alpha('#fffaf0', 0.8)); }
export function taeppe(g: G, c: string) { const p = path((q) => { q.moveTo(-60, -46); q.quadraticCurveTo(0, -66, 60, -46); q.lineTo(70, -8); q.quadraticCurveTo(0, 4, -70, -8); q.closePath(); }); clay(g, p, light(c, 0.25), -60, 0, 4); g.save(); g.clip(p); for (const [x, y] of [[-40, -34], [-12, -44], [18, -40], [44, -30], [-28, -14], [2, -20], [32, -12]]) fill(g, circle(x, y, 5), alpha('#fffaf0', 0.75)); g.restore(); }
/** Sol eller måne med ansigt til skiltet. */
export function ansigt(g: G, x: number, y: number, s: number, glad = true) { at(g, x, y, s, () => { eyes(g, 0, 0, 30, 7, { happy: glad }); mouth(g, 0, 12, 18, 0.4); }); }

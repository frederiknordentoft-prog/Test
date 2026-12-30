import type { G } from '../engine/scene';
import { TAU, dark, light, seeded } from '../engine/util';
import type { Env, PlaceId } from '../store';
import { PAL, box, circle, clay, fill, gloss, line, path, poly, shadow, sprite } from './kit';

export type Part = 'dag' | 'aften' | 'nat';
export function dayPart(h = new Date().getHours()): Part { return h >= 20 || h < 6 ? 'nat' : h >= 17 ? 'aften' : 'dag'; }

export const sky: Record<Part, [string, string, string]> = { dag: ['#8fd6f5', '#cdeef7', '#fdf3dc'], aften: ['#8f86d8', '#ffb79a', '#ffe3b0'], nat: ['#25235c', '#4a4796', '#8a7fc4'] };
export function grad(g: G, w: number, h: number, ...c: string[]) {
  const gr = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => gr.addColorStop(i / (c.length - 1), v)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
export function hill(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string) {
  const p = path((q) => { q.moveTo(0, h); q.lineTo(0, y); for (let x = 0; x <= w + 20; x += 20) q.lineTo(x, y + Math.sin((x / w) * Math.PI * n + ph) * amp); q.lineTo(w, h); q.closePath(); });
  const gr = g.createLinearGradient(0, y - amp, 0, h); gr.addColorStop(0, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.05)); g.fillStyle = gr; g.fill(p);
}
export function tree(g: G, x: number, y: number, s: number, c: string, pine = false) {
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 0, 0, 46, 0.18);
  clay(g, box(-8, -42, 16, 44, 5), '#a9714b', -42, 2, 2);
  if (pine) for (const [yy, r] of [[-34, 42], [-66, 34], [-96, 25]]) clay(g, path((p) => { p.moveTo(-r, yy); p.quadraticCurveTo(-r * 0.3, yy - 24, 0, yy - 52); p.quadraticCurveTo(r * 0.3, yy - 24, r, yy); p.quadraticCurveTo(0, yy + 13, -r, yy); }), c, yy - 52, yy + 8, 4);
  else { clay(g, circle(-20, -62, 28), c, -90, -34, 4); clay(g, circle(22, -60, 27), c, -87, -33, 4); clay(g, circle(0, -84, 34), light(c, 0.08), -118, -50, 5); }
  g.restore();
}

/** Hubbens verden. w er hele verdenens bredde. */
export function hubBack(g: G, w: number, h: number, part: Part) { grad(g, w, h, ...sky[part]); hill(g, w, h, h * 0.4, 20, 4, 0, '#a9dfa0'); }
/** Tegner en hel baggrund én gang i skærmens opløsning. */
export function sprite2(g: G, k: string, w: number, h: number, f: (q: G) => void) { g.save(); g.translate(w / 2, h / 2); sprite(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }); g.restore(); }

/** Vartegn på kortet, origo ved jorden, ca. 200 × 190. */
export function landmark(g: G, id: PlaceId | Env, t: number) { shadow(g, 0, 0, 90); clay(g, box(-70, -120, 140, 120, 30), PAL.pink, -120, 0, 6); g.fillStyle = '#fff'; g.font = '700 30px Fredoka'; g.textAlign = 'center'; g.fillText(id, 0, -50 + Math.sin(t * 2) * 3); }

// ---- Byggesten ----
export const dots = (g: G, w: number, h: number, c: string, n = 60) => { const r = seeded(3); g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r() * w, r() * h, 5 + r() * 12, 0, TAU); g.fill(); } };
export function floor(g: G, w: number, h: number, y: number, c: string) {
  const gr = g.createLinearGradient(0, y, 0, h); gr.addColorStop(0, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.08)); g.fillStyle = gr; g.fillRect(0, y, w, h - y);
  g.globalAlpha = 0.1; for (let i = 0; i < 5; i++) { const yy = y + (h - y) * ((i + 1) / 5.5); line(g, dark(c, 0.6), 3, (q) => { q.moveTo(0, yy); q.lineTo(w, yy); }); } g.globalAlpha = 1;
}
export function shelf(g: G, x: number, y: number, w: number, c = '#d9a066') {
  g.save(); g.globalAlpha *= 0.1; fill(g, box(x + 10, y + 16, w - 20, 26, 13), '#2e1f47'); g.restore(); for (const f of [0.12, 0.88]) clay(g, box(x + w * f - 9, y + 10, 18, 34, 6), dark(c, 0.15), y, y + 44, 2);
  clay(g, box(x, y, w, 22, 11), c, y, y + 22, 4);
}
export function bunting(g: G, w: number, y: number) {
  const n = Math.round(w / 74), cs = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple], yy = (x: number) => y + Math.sin((x / w) * Math.PI * 3) ** 2 * 30;
  line(g, '#fffaf0', 4, (q) => { q.moveTo(0, yy(0)); for (let x = 0; x <= w; x += 12) q.lineTo(x, yy(x)); });
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * (w / n); g.save(); g.translate(x, yy(x)); clay(g, poly(-23, 0, 23, 0, 0, 42), cs[i % 6], 0, 42, 3); g.restore(); }
}
export type Icon = 'home' | 'again' | 'check' | 'gear' | 'pages' | 'new' | 'stop' | 'play' | 'rec' | 'left' | 'right' | 'undo' | 'magic' | 'moon' | 'snow' | 'rainbow' | 'book' | 'trash' | 'big' | 'small' | 'flip';
/** Rund knap, 96 i diameter ved scale 1. */
export function button(g: G, k: Icon, c: string) {
  shadow(g, 0, 50, 52, 0.22); clay(g, circle(0, 0, 48), c, -48, 48, 7); const W = '#fffaf0';
  if (k === 'home') { fill(g, poly(-31, 0, 0, -30, 31, 0), W); line(g, W, 7, (q) => { q.moveTo(-28, -1); q.lineTo(0, -27); q.lineTo(28, -1); }); fill(g, box(-20, -4, 40, 28, 5), W); fill(g, box(-7, 7, 14, 17, [6, 6, 0, 0]), c); }
  else if (k === 'again') { line(g, W, 10, (q) => q.arc(0, 1, 22, -0.4, 4.6)); fill(g, poly(-6, -36, 18, -21, -6, -7), W); }
  else if (k === 'check') line(g, W, 12, (q) => { q.moveTo(-21, 2); q.lineTo(-5, 18); q.lineTo(23, -15); });
  else if (k === 'pages') { for (const [x, y, r] of [[-7, -5, -0.14], [6, 4, 0.08]]) { g.save(); g.translate(x, y); g.rotate(r); fill(g, box(-19, -23, 38, 46, 5), W); g.strokeStyle = c; g.lineWidth = 2.5; g.stroke(box(-19, -23, 38, 46, 5)); g.restore(); } g.save(); g.translate(8, 4); for (let i = 0; i < 5; i++) fill(g, circle(Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 5.5), PAL.pink); fill(g, circle(0, 0, 4.5), PAL.yellow); g.restore(); }
  else if (k === 'new') { fill(g, path((p) => { p.moveTo(-21, -28); p.lineTo(10, -28); p.lineTo(22, -15); p.lineTo(22, 28); p.lineTo(-21, 28); p.closePath(); }), W); line(g, c, 7, (q) => { q.moveTo(-10, 5); q.lineTo(11, 5); q.moveTo(0, -5); q.lineTo(0, 16); }); }
  else if (k === 'play') { g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = W; const t = poly(-12, -20, 22, 0, -12, 20); g.fill(t); g.stroke(t); }
  else if (k === 'rec') fill(g, circle(0, 0, 22), W);
  else if (k === 'stop') fill(g, box(-19, -19, 38, 38, 8), W);
  else if (k === 'left' || k === 'right') { const s = k === 'left' ? -1 : 1; line(g, W, 12, (q) => { q.moveTo(-s * 9, -20); q.lineTo(s * 13, 0); q.lineTo(-s * 9, 20); }); }
  else if (k === 'undo') { line(g, W, 10, (q) => { q.moveTo(-18, -6); q.bezierCurveTo(4, -24, 30, -6, 20, 20); }); fill(g, poly(-30, -4, -8, -24, -6, 8), W); }
  else if (k === 'magic') { line(g, W, 9, (q) => { q.moveTo(-20, 22); q.lineTo(6, -6); }); g.save(); g.translate(12, -13); g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 8 : 18; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fillStyle = W; g.fill(); g.restore(); }
  else if (k === 'moon') fill(g, path((p) => { p.arc(0, 0, 25, 0.9, 5.2); p.quadraticCurveTo(-10, 0, 15.5, 19.6); }), W);
  else if (k === 'snow') { for (let i = 0; i < 3; i++) line(g, W, 6, (q) => { const a = (i * Math.PI) / 3; q.moveTo(Math.cos(a) * -25, Math.sin(a) * -25); q.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); }); }
  else if (k === 'rainbow') { [W, 'rgba(255,250,240,.65)', W].forEach((v, i) => line(g, v, 7, (q) => q.arc(0, 14, 29 - i * 9, Math.PI, 0))); }
  else if (k === 'book') { clay(g, box(-28, -22, 27, 44, 5), W, -22, 22, 2); clay(g, box(1, -22, 27, 44, 5), W, -22, 22, 2); }
  else if (k === 'trash') { fill(g, path((p) => { p.moveTo(-17, -12); p.lineTo(17, -12); p.lineTo(13, 25); p.lineTo(-13, 25); p.closePath(); }), W); line(g, W, 7, (q) => { q.moveTo(-22, -19); q.lineTo(22, -19); q.moveTo(-6, -26); q.lineTo(6, -26); }); }
  else if (k === 'big' || k === 'small') line(g, W, 11, (q) => { q.moveTo(-20, 0); q.lineTo(20, 0); if (k === 'big') { q.moveTo(0, -20); q.lineTo(0, 20); } });
  else if (k === 'flip') { fill(g, poly(-6, -20, -6, 20, -30, 14), W); fill(g, poly(6, -20, 6, 20, 30, 14), W); }
  gloss(g, -18, -31, 13, 5, -0.4, 0.35);
}

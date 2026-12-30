/** Troldmandens farveværksted: gryden af glas, flaskerne, Slurp, troldmanden og kamæleonen. */
import type { G } from '../engine/scene';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, shadow, sprite, type Face } from '../art/kit';
import { heartPath, starPath } from '../engine/particles';
import { TAU, clamp, dark, light } from '../engine/util';
import { DELE, af, farve, type Del, type Motiv } from './blanding';

export const DELF = Object.fromEntries(DELE.map((d) => [d, farve(af({ [d]: 1 }))])) as Record<Del, string>;
const stjerne = (g: G, x: number, y: number, r: number, c: string, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); starPath(g, r); g.fillStyle = c; g.fill(); g.restore(); };

export function vaerksted(g: G, w: number, h: number, fy: number) {
  // Tårnets runde stenvæg: lys og næsten uden farve, så malingen kan ses
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c9bfe0'); gr.addColorStop(0.45, '#ebe5f5'); gr.addColorStop(1, '#c4b9dd'); g.fillStyle = gr; g.fillRect(0, 0, w, fy + 4);
  for (let r = 0, y = 24; y < fy; y += 54, r++) for (let k = -1; k < w / 96 + 1; k++) { const n = (k * 7 + r * 13 + 40) % 10, x = k * 96 + (r % 2) * 48 + (n % 3) * 4; if (n > 5) continue; const p = box(x, y, 84 - (n % 3) * 6, 42, 14); fill(g, p, n % 2 ? 'rgba(255,255,255,.3)' : 'rgba(120,96,170,.1)'); line(g, 'rgba(110,88,160,.14)', 3, (q) => { q.moveTo(x + 10, y + 43); q.lineTo(x + 66, y + 43); }); }
  const f = g.createLinearGradient(0, fy, 0, h); f.addColorStop(0, '#c99b77'); f.addColorStop(1, '#a87350'); g.fillStyle = f; g.fillRect(0, fy, w, h - fy);
  for (let i = 0; i < 7; i++) { const y = fy + (h - fy) * (i / 7) ** 1.25 + 5; line(g, 'rgba(80,45,40,.2)', 3 + i * 0.4, (q) => { q.moveTo(0, y); q.lineTo(w, y); }); }
  // Rundt tæppe med måner og stjerner
  const X = w * 0.5, Y = h - 176; fill(g, oval(X, Y, w * 0.38, 86), '#4d4a94'); fill(g, oval(X, Y, w * 0.355, 77), '#ffd98a'); fill(g, oval(X, Y, w * 0.345, 73), '#5d59ab'); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.save(); g.translate(X + Math.cos(a) * w * 0.3, Y + Math.sin(a) * 60); g.scale(1, 0.55); starPath(g, i % 2 ? 9 : 15); g.fillStyle = '#ffd98a'; g.fill(); g.restore(); }
  clay(g, box(-20, fy - 16, w + 40, 22, 6), '#9a7bb8', fy - 16, fy + 6, 4); clay(g, box(-20, -14, w + 40, 34, 8), '#8d6a55', -14, 20, 5);
}
/** Arbejdsbordet forrest, fyldt med malingpletter. */
export function disk(g: G, w: number, h: number) {
  shadow(g, 0, h / 2, w * 0.5, 0.25); clay(g, box(-w / 2, -h / 2, w, h, 26), '#d9a878', -h / 2, h / 2, 9); clay(g, box(-w / 2, -h / 2, w, 24, 12), '#edc79b', -h / 2, -h / 2 + 24, 4);
  for (let i = 0; i < 15; i++) { const x = -w / 2 + 40 + ((i * 197) % (w - 80)), y = -h / 2 + 40 + ((i * 53) % (h - 56)), c = [PAL.pink, PAL.blue, PAL.yellow, PAL.green, PAL.purple][i % 5]; g.globalAlpha = 0.28; fill(g, circle(x, y, 9 + (i % 4) * 3), c); fill(g, circle(x + 16, y + 5, 4), c); g.globalAlpha = 1; }
}

// ---- Tegnene på flaskerne, så farverne også kan kendes på formen ----
export function tegn(g: G, d: Del, r: number, c = DELF[d]) {
  g.fillStyle = c; g.beginPath();
  if (d === 'r') heartPath(g, r); else if (d === 'y') starPath(g, r * 1.12, 0.72, 9); else if (d === 'b') { g.moveTo(0, -r * 1.15); g.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.86, -r * 0.1, r * 0.8, r * 0.36); g.arc(0, r * 0.3, r * 0.8, 0, Math.PI); g.bezierCurveTo(-r * 0.86, -r * 0.1, -r * 0.3, -r * 0.5, 0, -r * 1.15); }
  else if (d === 'w') { g.arc(-r * 0.5, r * 0.2, r * 0.5, 0, TAU); g.arc(0, -r * 0.2, r * 0.62, 0, TAU); g.moveTo(r * 1.05, r * 0.25); g.arc(r * 0.55, r * 0.25, r * 0.48, 0, TAU); g.rect(-r * 0.5, r * 0.1, r, r * 0.6); }
  else { g.arc(0, 0, r * 0.95, 0.5, TAU - 0.9); g.bezierCurveTo(-r * 0.1, -r * 0.5, -r * 0.1, r * 0.2, r * 0.82, r * 0.46); }
  g.fill();
}
/** En rund brik med tegnet: én del af den farve. */
export function brik(g: G, d: Del, x = 0, y = 0, r = 20) { g.save(); g.translate(x, y); sprite(g, `farver-brik${d}${r}`, r * 2.6, r * 2.6, (q) => { clay(q, circle(0, 0, r), DELF[d], -r, r, 2.5); fill(q, circle(0, 0, r * 0.7), d === 'w' ? '#a9c4e4' : '#fffaf0'); tegn(q, d, r * 0.42, d === 'w' ? '#ffffff' : d === 'k' ? DELF.k : DELF[d]); }, 1.3); g.restore(); }
const FORM: Record<Del, () => Path2D> = {
  r: () => path((p) => { p.moveTo(-13, -34); p.bezierCurveTo(-30, -52, -66, -26, -46, 14); p.bezierCurveTo(-34, 38, -10, 50, 0, 60); p.bezierCurveTo(10, 50, 34, 38, 46, 14); p.bezierCurveTo(66, -26, 30, -52, 13, -34); p.closePath(); }),
  y: () => circle(0, 10, 50), b: () => path((p) => { p.moveTo(-13, -40); p.bezierCurveTo(-20, -6, -56, 10, -50, 38); p.quadraticCurveTo(-46, 60, 0, 60); p.quadraticCurveTo(46, 60, 50, 38); p.bezierCurveTo(56, 10, 20, -6, 13, -40); p.closePath(); }),
  w: () => path((p) => { p.arc(-28, 30, 28, 0.6, Math.PI * 1.35); p.arc(0, -4, 34, Math.PI * 1.05, Math.PI * 1.95); p.arc(28, 30, 28, Math.PI * 1.65, Math.PI * 0.8); p.closePath(); }), k: () => box(-46, -34, 92, 94, 18),
};
/** En farveflaske, centreret, ca. 100 × 140. Hver farve har sin egen facon. */
export function flaske(g: G, d: Del) {
  sprite(g, 'farver-fl' + d, 150, 190, (q) => {
    shadow(q, 0, 62, 50, 0.22); const p = FORM[d](), c = DELF[d]; fill(q, box(-13, -62, 26, 34, 5), 'rgba(255,255,255,.75)'); fill(q, p, '#ffffff'); q.save(); q.clip(p); clay(q, box(-70, -22, 140, 90, 0), c, -22, 62, 0); fill(q, oval(0, -22, 60, 9), light(c, 0.35)); q.restore();
    q.save(); q.globalAlpha = 0.35; clay(q, p, c, -40, 60, 7); q.restore(); q.lineWidth = 4; q.strokeStyle = d === 'w' ? '#b8c8e2' : 'rgba(255,255,255,.75)'; q.stroke(p); clay(q, box(-17, -66, 34, 11, 5), '#fffaf0', -66, -55, 2); clay(q, box(-12, -82, 24, 20, 6), '#c98f5e', -82, -62, 3);
    fill(q, circle(0, 18, 26), '#fffaf0'); q.save(); q.translate(0, 18); tegn(q, d, 16, d === 'w' ? '#9dbbe0' : c); q.restore(); gloss(q, -26, -8, 6, 14, 0.5, 0.7);
  }, 1.1);
}
export const BRED = (y: number) => (y < -120 ? 100 + ((-120 - y) / 34) * 2 : 128 * Math.sqrt(Math.max(0, 1 - ((y + 78) / 80) ** 2)));
/** Overfladens højde, når der er n dele i (0–8). */
export const STAND = (n: number) => -16 - 112 * (Math.min(n, 9) / 8) ** 0.75;
export interface Streng { c: string; k: number; f: number }
export interface Gryde { n: number; c: string; t: number; boelge: number; strenge: Streng[]; laag?: number; glimmer?: boolean; varm: number }
const krop = () => path((p) => { p.moveTo(-102, -154); p.bezierCurveTo(-104, -126, -132, -112, -130, -74); p.bezierCurveTo(-128, -26, -76, 0, 0, 0); p.bezierCurveTo(76, 0, 128, -26, 130, -74); p.bezierCurveTo(132, -112, 104, -126, 102, -154); p.closePath(); });
/** Gryden af glas. Origo midt under bunden. Den nye farve snor sig ind i den gamle, til de er blandet. */
export function gryde(g: G, q: Gryde) {
  sprite(g, 'farver-fod', 330, 120, (c) => { shadow(c, 0, 34, 140, 0.3); for (const x of [-84, 84]) clay(c, path((p) => { p.moveTo(x - 16, -30); p.quadraticCurveTo(x * 1.25, 10, x * 1.2 - 10, 34); p.lineTo(x * 1.2 + 14, 34); p.quadraticCurveTo(x * 1.35, 6, x + 18, -30); p.closePath(); }), '#e0a63c', -30, 34, 4); });
  const b = krop(); fill(g, b, 'rgba(240,246,255,.55)');
  if (q.n > 0.02) {
    const y = STAND(q.n), rx = BRED(y) - 5, ry = 25 * (rx / 100); g.save(); g.clip(b); const v = q.boelge; g.beginPath(); g.moveTo(-140, 10); for (let x = -140; x <= 140; x += 14) g.lineTo(x, y + Math.sin(x * 0.05 + q.t * 7) * v * 7); g.lineTo(140, 10); g.closePath(); const gr = g.createLinearGradient(0, y, 0, 0); gr.addColorStop(0, q.c); gr.addColorStop(1, dark(q.c, 0.16)); g.fillStyle = gr; g.fill(); g.save(); g.clip();
    for (const s of q.strenge) { g.globalAlpha = clamp(s.k * 1.6); for (let i = 0; i < 4; i++) line(g, s.c, 7 + s.k * 17, (c) => { const x0 = -78 + i * 50 + s.f * 9; for (let u = 0; u <= 1.01; u += 0.1) c.lineTo(x0 + Math.sin(u * 5 + q.t * 3 + i * 1.7 + s.f) * 30 * (1.2 - s.k * 0.5), y + (6 - y) * u * (1.15 - s.k * 0.55)); }); }
    g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const u = (q.t * (0.18 + q.varm * 0.4) + i * 0.17) % 1; fill(g, circle(-80 + ((i * 61) % 160) + Math.sin(u * 9) * 5, -6 + (y + 8) * u, 3 + (i % 3) * 2), 'rgba(255,255,255,.3)'); } if (q.glimmer) for (let i = 0; i < 14; i++) stjerne(g, -96 + ((i * 47) % 192), y * ((i * 0.37 + 0.12) % 0.94), 4 + Math.abs(Math.sin(q.t * 3 + i)) * 4, 'rgba(255,255,255,.9)', i); g.restore(); g.restore();
    const o = oval(0, y, rx, ry); clay(g, o, light(q.c, 0.14), y - ry, y + ry, 0); g.save(); g.clip(o); for (const s of q.strenge) { g.globalAlpha = clamp(s.k * 1.8); line(g, s.c, 4 + s.k * 9, (c) => { for (let u = 0; u < 1; u += 0.03) { const a = u * 11 + q.t * 4 + s.f, r = u * rx * 1.02; c.lineTo(Math.cos(a) * r, y + Math.sin(a) * r * (ry / rx)); } }); } g.globalAlpha = 1; line(g, 'rgba(255,255,255,.4)', 4, (c) => c.ellipse(-rx * 0.1, y - ry * 0.05, rx * 0.72, ry * 0.62, 0, 3.4, 4.6)); g.restore();
  }
  g.save(); g.translate(0, -90); sprite(g, 'farver-glas', 330, 220, (c) => { c.translate(0, 90); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(krop()); c.lineWidth = 2; c.strokeStyle = 'rgba(110,100,160,.35)'; c.stroke(krop()); gloss(c, -98, -84, 9, 34, 0.12, 0.75); gloss(c, -84, -36, 6, 11, -0.6, 0.6); gloss(c, 102, -76, 5, 24, -0.1, 0.4); c.lineWidth = 13; c.strokeStyle = '#e0a63c'; c.stroke(oval(0, -154, 103, 24)); c.lineWidth = 5; c.strokeStyle = '#ffdc8a'; c.stroke(oval(0, -157, 103, 24)); for (const s of [-1, 1]) { c.lineWidth = 9; c.strokeStyle = '#e0a63c'; c.beginPath(); c.arc(s * 126, -112, 19, 0, TAU); c.stroke(); } }); g.restore();
  if (q.laag) { g.save(); g.translate(0, -156 + (1 - q.laag) * -220); g.globalAlpha *= clamp(q.laag * 2); clay(g, path((p) => { p.moveTo(-110, 6); p.bezierCurveTo(-96, -62, 96, -62, 110, 6); p.quadraticCurveTo(0, 38, -110, 6); }), '#7d6ac0', -50, 28, 7); stjerne(g, 0, -10, 17, '#ffd98a'); clay(g, circle(0, -52, 14), PAL.yellow, -66, -38, 3); g.restore(); }
}
/** Kolben, som farven afleveres i. */
export function kolbe(g: G, c: string, t = 0, glimmer = false) {
  const p = path((q) => { q.moveTo(-15, -58); q.lineTo(-15, -26); q.bezierCurveTo(-60, -12, -60, 58, 0, 58); q.bezierCurveTo(60, 58, 60, -12, 15, -26); q.lineTo(15, -58); q.closePath(); });
  shadow(g, 0, 58, 44, 0.2); fill(g, p, 'rgba(255,255,255,.8)'); g.save(); g.clip(p); clay(g, box(-60, -10, 120, 70, 0), c, -10, 58, 0); fill(g, oval(0, -9, 44, 7), light(c, 0.3)); for (let i = 0; i < 4; i++) { const u = (t * 0.4 + i / 4) % 1; fill(g, circle(-20 + i * 13, 52 - u * 56, 3 + (i % 2) * 2), 'rgba(255,255,255,.45)'); } if (glimmer) for (let i = 0; i < 7; i++) stjerne(g, -34 + i * 12, 6 + ((i * 29) % 44), 4 + Math.abs(Math.sin(t * 4 + i)) * 3, '#ffffff', i); g.restore();
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(p); g.lineWidth = 2; g.strokeStyle = 'rgba(90,80,140,.4)'; g.stroke(p); clay(g, box(-19, -62, 38, 11, 5), '#fffaf0', -62, -51, 2); clay(g, box(-12, -78, 24, 19, 6), '#c98f5e', -78, -59, 3); gloss(g, -24, 10, 6, 13, 0.4, 0.75);
}
/** Et højt glas, hvor farverne lægger sig i lag. Origo midt under bunden, 210 højt. */
export function lagglas(g: G, lag: string[], af_: number, H = 196, B = 74) {
  shadow(g, 0, 2, B * 0.8, 0.25); const p = path((q) => { q.moveTo(-B, -H); q.lineTo(-B * 0.74, -12); q.quadraticCurveTo(-B * 0.7, 0, -B * 0.5, 0); q.lineTo(B * 0.5, 0); q.quadraticCurveTo(B * 0.7, 0, B * 0.74, -12); q.lineTo(B, -H); q.closePath(); }); fill(g, p, 'rgba(240,246,255,.6)'); g.save(); g.clip(p); const h = (H - 26) / af_;
  lag.forEach((c, i) => { const y = -6 - i * h; clay(g, box(-B, y - h, B * 2, h + 6, 0), c, y - h, y, 0); }); lag.forEach((c, i) => { if (i < lag.length - 1) return; const y = -6 - (i + 1) * h; fill(g, oval(0, y, B * (0.74 + (0.26 * -y) / H), 8), light(c, 0.3)); }); g.restore();
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(p); g.lineWidth = 2; g.strokeStyle = 'rgba(90,80,140,.4)'; g.stroke(p); gloss(g, -B * 0.62, -H * 0.55, 5, H * 0.2, 0.08, 0.7);
}

/** Slurp drikker alt det, der ikke skal bruges. Maven viser, hvad han har drukket. */
export function slurp(g: G, l: { t: number; suger: number; til: [number, number]; mave: string[]; glad: number; look?: Face['look'] }) {
  const c = '#b79af0', b = Math.sin(l.t * 2.2) * 2, d = l.suger; shadow(g, 0, 0, 60, 0.25); for (const s of [-1, 1]) clay(g, oval(s * 26, -7, 22, 12), dark(c, 0.12), -19, 5, 3);
  for (const s of [-1, 1]) { line(g, dark(c, 0.1), 8, (q) => { q.moveTo(s * 22, -112); q.quadraticCurveTo(s * 34, -134, s * 30 + Math.sin(l.t * 3 + s) * 4, -146); }); clay(g, circle(s * 30 + Math.sin(l.t * 3 + s) * 4, -148, 9), PAL.pink, -157, -139, 2); }
  clay(g, path((p) => { for (let i = 0; i <= 26; i++) { const a = (i / 26) * TAU, r = i % 2 ? 1 : 0.94; p.lineTo(Math.cos(a) * (60 + b + d * 6) * r, -64 + Math.sin(a) * (58 - b) * r); } p.closePath(); }), c, -122, -4, 8);
  const m = circle(0, -44, 32); fill(g, m, '#f3ecff'); if (l.mave.length) { g.save(); g.clip(m); l.mave.forEach((k, i) => { const h = 58 / Math.max(2, l.mave.length); fill(g, box(-40, -14 - (i + 1) * h + Math.sin(l.t * 3 + i) * 2, 80, h + 6, 0), k); }); g.restore(); } g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(m); gloss(g, -14, -58, 5, 9, 0.6);
  eyes(g, -2, -92, 36, 7.5, { look: l.look, happy: l.glad > 0.2, blink: blinkAt(l.t, 2) }, true); cheeks(g, 0, -78, 66, 10);
  // Sugerøret: rullet sammen, når han venter, og langt og krumt, når han drikker
  const [X, Y] = l.til, x1 = 70 + (X - 70) * d, y1 = -106 + (Y + 106) * d, bue = (q: G) => { q.moveTo(8, -78); q.bezierCurveTo(46, -76 - d * 60, x1 - 10 * (1 - d) - 30 * d, y1 - 70 * d + 20 * (1 - d), x1, y1 + Math.sin(l.t * 3) * 4 * (1 - d)); }; line(g, dark(PAL.pink, 0.1), 21, bue); line(g, PAL.pink, 15, bue); g.save(); g.setLineDash([9, 13]); g.lineDashOffset = d > 0.5 ? l.t * 90 : 0; g.lineCap = 'butt'; g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 14; g.beginPath(); bue(g); g.stroke(); g.restore();
}
/** Troldmanden. Skægget tager farve efter det, der koger i gryden. */
export function troldmand(g: G, l: { t: number; skaeg: string; glad: number; hat: number; nys: number; stav: number; look?: Face['look'] }, kanin?: (g: G) => void) {
  const b = Math.sin(l.t * 1.8) * 2, k = '#5b62c4'; shadow(g, 0, 0, 78, 0.25); for (const s of [-1, 1]) clay(g, oval(s * 24, -6, 25, 11), '#c96a3a', -17, 5, 3);
  clay(g, path((p) => { p.moveTo(-38, -150); p.bezierCurveTo(-54, -100, -76, -40, -72, -14); p.quadraticCurveTo(0, 6, 72, -14); p.bezierCurveTo(76, -40, 54, -100, 38, -150); p.closePath(); }), k, -150, 0, 8); for (const [x, y, r] of [[-46, -34, 10], [44, -52, 9], [-34, -84, 7], [22, -20, 8], [52, -24, 6]]) stjerne(g, x, y, r, '#ffd98a', x);
  const arm = (s: number, a: number) => { g.save(); g.translate(s * 40, -138); g.rotate(-s * a); clay(g, path((p) => { p.moveTo(-13, -6); p.lineTo(-19, 56); p.quadraticCurveTo(0, 66, 19, 56); p.lineTo(13, -6); p.quadraticCurveTo(0, -16, -13, -6); }), light(k, 0.08), -10, 60, 4); clay(g, circle(0, 64, 12), '#ffd3b6', 52, 76, 2.5); if (s < 0) { line(g, '#8d5a3c', 7, (q) => { q.moveTo(0, 52); q.lineTo(-6, 118); }); stjerne(g, -7, 124, 15 + l.stav * 9, '#ffe27a', l.t * (1 + l.stav * 6)); } g.restore(); };
  arm(1, 0.35 + l.glad * 0.8 + Math.sin(l.t * 9) * 0.12 * l.glad); arm(-1, 0.6 + l.stav * 1.9 + Math.sin(l.t * 12) * 0.2 * l.stav);
  g.save(); g.translate(0, b); g.translate(0, -160); g.rotate(-l.nys * 0.25 + Math.sin(l.t * 0.9) * 0.02); g.translate(0, 160); clay(g, oval(0, -178, 40, 38), '#ffd3b6', -216, -140, 5); for (const s of [-1, 1]) clay(g, oval(s * 41, -176, 9, 12), '#ffd3b6', -188, -164, 2);
  clay(g, path((p) => { p.moveTo(-39, -178); p.bezierCurveTo(-54, -130, -34, -78, -4 + Math.sin(l.t * 1.5) * 4, -64); p.bezierCurveTo(30, -78, 54, -130, 39, -178); p.quadraticCurveTo(0, -142, -39, -178); }), l.skaeg, -178, -64, 6); for (const x of [-15, 4, 20]) line(g, 'rgba(80,60,110,.16)', 3.5, (q) => { q.moveTo(x, -138); q.quadraticCurveTo(x * 0.8 + 3, -112, x * 0.5, -90); });
  for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(0, -164); p.quadraticCurveTo(s * 22, -172, s * 32, -156); p.quadraticCurveTo(s * 18, -148, 0, -156); }), light(l.skaeg, 0.25), -170, -148, 2); mouth(g, 0, -152, 13, clamp(l.glad + l.nys)); clay(g, oval(0, -170, 10, 8), '#ffb9a0', -178, -162, 2);
  eyes(g, 0, -186, 34, 5.4, { look: l.look, happy: l.glad > 0.3 && !l.nys, blink: l.nys > 0.3 ? 1 : blinkAt(l.t, 5) }); for (const s of [-1, 1]) { line(g, light(l.skaeg, 0.25), 7, (q) => { q.moveTo(s * 9, -199); q.quadraticCurveTo(s * 19, -205, s * 28, -198); }); } cheeks(g, 0, -170, 58, 10);
  g.save(); g.translate(0, -l.hat * 62); if (l.hat > 0.05 && kanin) { g.save(); g.beginPath(); g.rect(-60, -330, 120, 140); g.clip(); g.translate(0, -196 + (1 - l.hat) * 40 + l.hat * 62); kanin(g); g.restore(); }
  clay(g, path((p) => { p.moveTo(-46, -204); p.bezierCurveTo(-28, -250, -18, -296, 26 + Math.sin(l.t * 1.3) * 5, -318); p.quadraticCurveTo(22, -290, 34, -262); p.quadraticCurveTo(38, -232, 46, -204); p.closePath(); }), k, -318, -200, 6); stjerne(g, -8, -236, 13, '#ffd98a', 0.2); stjerne(g, 17, -262, 8, '#ffd98a', 0.5); clay(g, oval(0, -204, 72, 15), dark(k, 0.1), -219, -189, 4); clay(g, circle(27 + Math.sin(l.t * 1.3) * 5, -318, 9), PAL.yellow, -327, -309, 2); g.restore(); g.restore();
}
/** Kamæleonen kan få alle farver. Origo ved fødderne, ca. 200 × 170, kigger mod venstre. */
export function kamaeleon(g: G, c: string, l: { t: number; seed?: number; glad?: number; tunge?: number; look?: Face['look'] }) {
  const b = Math.sin(l.t * 2 + (l.seed ?? 0)) * 2, d = dark(c, 0.14), gl = l.glad ?? 0; shadow(g, 6, 0, 88, 0.2);
  line(g, d, 21, (q) => { q.moveTo(62, -52); q.bezierCurveTo(108, -46, 122, -92, 92, -102); q.bezierCurveTo(66, -106, 66, -74, 86, -76); }); line(g, c, 14, (q) => { q.moveTo(62, -54); q.bezierCurveTo(106, -48, 120, -92, 92, -101); q.bezierCurveTo(68, -104, 68, -76, 86, -77); });
  for (const [x, f] of [[-34, 0], [36, 1]]) clay(g, path((p) => { p.moveTo(x - 13, -44); p.lineTo(x - 18, -6); p.quadraticCurveTo(x - 24, 4, x - 8, 4); p.lineTo(x + 14, 4); p.quadraticCurveTo(x + 20, -4, x + 8, -10); p.lineTo(x + 15, -44); p.closePath(); }), f ? d : c, -44, 4, 3);
  clay(g, path((p) => { p.moveTo(-58, -56 + b); p.bezierCurveTo(-50, -112, 10, -126 + b, 46, -98); p.bezierCurveTo(78, -78, 82, -36, 44, -26); p.bezierCurveTo(10, -14, -46, -18, -58, -56 + b); }), c, -120, -18, 7);
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.4; line(g, light(c, 0.55), 8, (q) => { const x = -26 + i * 24; q.moveTo(x, -96 - Math.sin(i) * 6); q.quadraticCurveTo(x + 9, -70, x, -46); }); g.globalAlpha = 1; } for (let i = 0; i < 6; i++) fill(g, circle(-30 + i * 14, -110 - Math.sin((i / 5) * Math.PI) * 8 + b, 5), d);
  g.save(); g.translate(-56, -78 + b); g.rotate(gl * 0.12 * Math.sin(l.t * 11)); if (l.tunge) { line(g, '#ff6f8f', 9, (q) => { q.moveTo(-36, 12); q.lineTo(-36 - l.tunge! * 190, -30 * l.tunge!); }); clay(g, circle(-36 - l.tunge * 190, -30 * l.tunge, 11), '#ff6f8f', -40, 0, 2); }
  clay(g, path((p) => { p.moveTo(34, 26); p.bezierCurveTo(10, 40, -44, 34, -50, 12); p.bezierCurveTo(-54, -8, -30, -24, -10, -36); p.bezierCurveTo(6, -62, 34, -66, 44, -56); p.bezierCurveTo(40, -20, 46, 10, 34, 26); }), c, -62, 34, 6); line(g, dark(c, 0.4), 4, (q) => { q.moveTo(-46, 12); q.quadraticCurveTo(-22, 26 + gl * 5, 6, 14 - gl * 4); });
  clay(g, circle(-10, -14, 21), light(c, 0.25), -35, 7, 4); g.save(); g.translate(-10, -14); const e = blinkAt(l.t, l.seed); if (gl > 0.3) line(g, '#3b2f4a', 4.5, (q) => q.arc(0, 3, 9, Math.PI * 1.1, Math.PI * 1.9)); else { g.scale(1, 1 - e); fill(g, circle(0, 0, 12), '#ffffff'); fill(g, circle((l.look?.x ?? Math.sin(l.t * 0.8) * 0.7) * 4, (l.look?.y ?? 0) * 4, 7), '#3b2f4a'); fill(g, circle((l.look?.x ?? 0) * 4 - 2.5, -3, 2.4), '#ffffff'); } g.restore(); cheeks(g, 14, 10, 1, 11); g.restore();
}
/** Kålormen: hvert led har en farve, og et led kan mangle. */
export function larve(g: G, led: (string | null)[], l: { t: number; glad: number }, d = 62) {
  const n = led.length, x = (i: number) => (i - n / 2) * d + 10, y = (i: number) => -44 - Math.abs(Math.sin(i * 0.9 + l.t * (l.glad > 0 ? 7 : 1.6))) * (10 + l.glad * 16);
  for (let i = n - 1; i >= 0; i--) { const c = led[i], X = x(i + 1), Y = y(i + 1); for (const s of [-1, 1]) line(g, '#8d6a55', 7, (q) => { q.moveTo(X + s * 13, Y + 28); q.lineTo(X + s * 15, Y + 42); }); if (c) { clay(g, circle(X, Y, 37), c, Y - 37, Y + 37, 5); gloss(g, X - 12, Y - 16, 7, 5); } else { fill(g, circle(X, Y, 36), 'rgba(255,255,255,.85)'); g.setLineDash([9, 8]); line(g, '#8d86a8', 5, (q) => q.arc(X, Y, 35, 0, TAU)); g.setLineDash([]); g.fillStyle = '#6b6184'; g.font = '700 44px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', X, Y + 2); } }
  const X = x(0) - 4, Y = y(0) - 12; for (const s of [-1, 1]) { line(g, '#8d6a55', 5, (q) => { q.moveTo(X + s * 12, Y - 30); q.quadraticCurveTo(X + s * 22, Y - 52, X + s * 26, Y - 58); }); fill(g, circle(X + s * 26, Y - 60, 7), PAL.pink); } clay(g, circle(X, Y, 43), '#ffe3a8', Y - 43, Y + 43, 6); eyes(g, X - 3, Y - 4, 32, 7, { happy: l.glad > 0, blink: blinkAt(l.t, 3) }); cheeks(g, X - 3, Y + 10, 54, 11); mouth(g, X - 3, Y + 13, 17, l.glad > 0 ? 0.7 : 0);
}
/** Taleboblen over kunden. */
export function boble(g: G, r = 1) { g.save(); g.scale(r, r); sprite(g, 'farver-boble', 300, 330, (q) => { q.translate(0, -30); const p = path((c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; c.moveTo(Math.cos(a) * 74 + 50, Math.sin(a) * 66); c.arc(Math.cos(a) * 74, Math.sin(a) * 66, 50, 0, TAU); } c.ellipse(0, 0, 90, 80, 0, 0, TAU); }); shadow(q, 0, 120, 90, 0.14); fill(q, p, '#ffffff'); fill(q, circle(44, 134, 17), '#ffffff'); fill(q, circle(62, 164, 10), '#ffffff'); }); g.restore(); }

// ---- Det, der har den farve, kunden vil have ----
const baer = (g: G, c: string, pts: number[][], r: number) => { for (const [x, y] of pts) { clay(g, circle(x, y, r), c, y - r, y + r, 3); gloss(g, x - r * 0.3, y - r * 0.4, r * 0.24, r * 0.16); } };
const blad = (g: G, x: number, y: number, s: number, rot: number, c = '#5fae5a') => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(18, -22, 46, -22, 66, 0); p.bezierCurveTo(46, 22, 18, 22, 0, 0); }), c, -18, 18, 3); g.restore(); };
const M: Record<Motiv, (g: G, c: string) => void> = {
  gulerod: (g, c) => { for (const a of [-2.1, -1.57, -1.05]) blad(g, 0, -30, 0.55, a); clay(g, path((p) => { p.moveTo(-26, -24); p.quadraticCurveTo(0, -40, 26, -24); p.quadraticCurveTo(22, 24, 0, 54); p.quadraticCurveTo(-22, 24, -26, -24); }), c, -34, 54, 5); for (const [x, y, d] of [[-20, -6, 16], [4, 10, 12], [-12, 26, 10]]) line(g, dark(c, 0.16), 4, (q) => { q.moveTo(x, y); q.lineTo(x + d, y + 2); }); },
  blad: (g, c) => { clay(g, path((p) => { p.moveTo(-44, 44); p.bezierCurveTo(-62, -14, -10, -56, 48, -48); p.bezierCurveTo(56, 10, 14, 58, -44, 44); }), c, -50, 48, 6); line(g, light(c, 0.45), 5, (q) => { q.moveTo(-54, 54); q.quadraticCurveTo(-14, 8, 32, -34); q.moveTo(-20, 18); q.lineTo(-20, -10); q.moveTo(-4, 4); q.lineTo(26, 8); }); },
  druer: (g, c) => { line(g, '#8d6a55', 7, (q) => { q.moveTo(0, -30); q.quadraticCurveTo(2, -48, 14, -56); }); blad(g, 4, -40, 0.62, 0.2); baer(g, c, [[0, 44], [-15, 22], [15, 22], [-28, 0], [0, 0], [28, 0], [-30, -24], [0, -24], [28, -24]], 17); },
  gris: (g, c) => { for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 18, -40); p.lineTo(s * 48, -56); p.lineTo(s * 44, -18); p.closePath(); }), dark(c, 0.06), -56, -18, 3); clay(g, circle(0, 0, 48), c, -48, 48, 6); clay(g, oval(0, 12, 23, 16), dark(c, 0.1), -4, 28, 3); for (const s of [-1, 1]) fill(g, oval(s * 8, 12, 4, 6), dark(c, 0.4)); eyes(g, 0, -12, 42, 6); mouth(g, 0, 33, 14, 0); },
  himmel: (g, c) => { const p = box(-52, -52, 104, 104, 22); clay(g, p, c, -52, 52, 4); for (const [x, y, s] of [[-16, 12, 1], [22, -18, 0.7]]) for (const [a, b, r] of [[-14, 3, 11], [0, -4, 15], [15, 3, 12]]) fill(g, circle(x + a * s, y + b * s, r * s), '#ffffff'); },
  elefant: (g, c) => { for (const s of [-1, 1]) clay(g, oval(s * 40, -10, 24, 32), light(c, 0.1), -42, 22, 4); clay(g, circle(0, -8, 38), c, -46, 30, 5); clay(g, path((p) => { p.moveTo(-13, 0); p.lineTo(13, 0); p.bezierCurveTo(16, 34, 22, 42, 34, 40); p.quadraticCurveTo(38, 56, 22, 57); p.bezierCurveTo(-8, 56, -12, 30, -13, 0); }), c, 0, 57, 4); eyes(g, 0, -14, 36, 5.4); cheeks(g, 0, 0, 52, 9); },
  kirsebaer: (g, c) => { line(g, '#6b8f4a', 5, (q) => { q.moveTo(-24, 14); q.quadraticCurveTo(-12, -30, 12, -50); q.quadraticCurveTo(22, -16, 26, 20); }); blad(g, 10, -46, 0.6, 0.3); baer(g, c, [[-24, 26], [26, 30]], 25); },
  nat: (g, c) => { clay(g, box(-52, -52, 104, 104, 22), c, -52, 52, 4); clay(g, path((p) => { p.arc(4, 0, 27, 0.6, TAU - 1.1); p.bezierCurveTo(0, -14, 0, 8, 27, 15); }), '#ffe9a0', -27, 27, 3); for (const [x, y, r] of [[-34, -30, 7], [34, -34, 5], [36, 32, 7]]) stjerne(g, x, y, r, '#fff6d0', x); },
  gran: (g, c) => { clay(g, box(-8, 34, 16, 20, 4), '#a9714b', 34, 54, 2); for (const [y, b] of [[38, 46], [8, 37], [-20, 26]]) clay(g, path((p) => { p.moveTo(0, y - 44); p.quadraticCurveTo(b * 0.5, y - 14, b, y); p.quadraticCurveTo(0, y + 10, -b, y); p.quadraticCurveTo(-b * 0.5, y - 14, 0, y - 44); }), c, y - 44, y + 6, 3); },
  aert: (g, c) => { g.save(); g.rotate(-0.5); clay(g, path((p) => { p.moveTo(-60, 0); p.bezierCurveTo(-30, 34, 30, 34, 60, 0); p.bezierCurveTo(30, 14, -30, 14, -60, 0); }), dark(c, 0.14), 0, 28, 3); baer(g, c, [[-32, -2], [0, 2], [32, -2]], 18); g.restore(); },
  syren: (g, c) => { line(g, '#6b8f4a', 6, (q) => { q.moveTo(0, 56); q.lineTo(0, 10); }); blad(g, 0, 44, 0.6, -0.5); blad(g, 0, 44, 0.6, Math.PI + 0.5); for (const [x, y] of [[-22, 12], [0, 18], [22, 12], [-28, -8], [-9, -4], [11, -4], [28, -8], [-18, -26], [2, -24], [20, -26], [-6, -44], [10, -44]]) { for (let i = 0; i < 4; i++) { const a = i * 1.57 + x; fill(g, circle(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6.5), i % 2 ? c : light(c, 0.12)); } fill(g, circle(x, y, 3.5), '#fff3b8'); } },
  fersken: (g, c) => { clay(g, circle(0, 6, 44), c, -38, 50, 6); line(g, dark(c, 0.14), 4, (q) => { q.moveTo(2, -36); q.quadraticCurveTo(-24, 6, -4, 46); }); blad(g, 0, -34, 0.68, -0.4); },
  choko: (g, c) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i + j < 4) { clay(g, box(-49 + i * 34, -49 + j * 34, 31, 31, 6), c, -49 + j * 34, -18 + j * 34, 4); fill(g, box(-42 + i * 34, -42 + j * 34, 17, 17, 4), dark(c, 0.12)); } fill(g, path((p) => { p.moveTo(20, 50); p.lineTo(52, 20); p.lineTo(56, 54); p.closePath(); }), '#ffd98a'); },
  paere: (g, c) => { line(g, '#8d6a55', 6, (q) => { q.moveTo(0, -40); q.quadraticCurveTo(2, -52, 10, -58); }); blad(g, 4, -46, 0.5, 0.1); clay(g, path((p) => { p.moveTo(0, -44); p.bezierCurveTo(24, -44, 18, -10, 32, 6); p.bezierCurveTo(50, 32, 28, 56, 0, 54); p.bezierCurveTo(-28, 56, -50, 32, -32, 6); p.bezierCurveTo(-18, -10, -24, -44, 0, -44); }), c, -44, 55, 6); gloss(g, -18, 14, 6, 11, 0.4); },
  hav: (g, c) => { const p = box(-52, -52, 104, 104, 22); fill(g, p, '#fff3d6'); g.save(); g.clip(p); for (const [y, k] of [[-14, 0.2], [10, 0.08], [32, 0]]) { g.fillStyle = light(c, k); g.beginPath(); g.moveTo(-60, 60); for (let x = -60; x <= 60; x += 6) g.lineTo(x, y - Math.abs(Math.sin((x + y) * 0.055)) * 15); g.lineTo(60, 60); g.fill(); } g.restore(); },
  honning: (g, c) => { clay(g, path((p) => { p.moveTo(-34, -24); p.bezierCurveTo(-54, 0, -46, 50, -26, 50); p.lineTo(26, 50); p.bezierCurveTo(46, 50, 54, 0, 34, -24); p.closePath(); }), c, -24, 50, 5); clay(g, box(-38, -42, 76, 20, 8), '#fffaf0', -42, -22, 3); clay(g, box(-32, -54, 64, 14, 7), PAL.red, -54, -40, 2); fill(g, box(-26, 0, 52, 26, 8), 'rgba(255,250,240,.85)'); g.save(); g.translate(0, 13); starPath(g, 9); g.fillStyle = c; g.fill(); g.restore(); gloss(g, -34, 6, 4, 13, 0.1); },
  ild: (g, c) => { clay(g, path((p) => { p.moveTo(2, -56); p.bezierCurveTo(8, -26, 44, -12, 40, 20); p.bezierCurveTo(38, 48, 18, 56, 0, 56); p.bezierCurveTo(-22, 56, -42, 44, -40, 14); p.bezierCurveTo(-38, -4, -26, -10, -24, -28); p.bezierCurveTo(-12, -24, -4, -36, 2, -56); }), c, -56, 56, 6); fill(g, path((p) => { p.moveTo(2, -8); p.bezierCurveTo(8, 8, 22, 14, 20, 32); p.bezierCurveTo(16, 50, -16, 50, -20, 32); p.bezierCurveTo(-20, 16, -4, 14, 2, -8); }), '#ffdf7a'); },
  hindbaer: (g, c) => { baer(g, c, [[0, 46], [-15, 34], [15, 34], [-26, 16], [0, 20], [26, 16], [-32, -4], [-11, 0], [11, 0], [32, -4], [-22, -22], [0, -20], [22, -22]], 13); for (const a of [-2.6, -1.57, -0.5]) blad(g, 0, -30, 0.45, a); },
  blaabaer: (g, c) => { blad(g, 6, -26, 0.7, -0.5); for (const [x, y, r] of [[-20, 18, 29], [24, 26, 25], [8, -16, 25]]) { clay(g, circle(x, y, r), c, y - r, y + r, 4); g.save(); g.translate(x, y - r * 0.4); starPath(g, 9); g.fillStyle = dark(c, 0.35); g.fill(); g.restore(); } },
};
/** Tingen i den rigtige farve, centreret, ca. 110 stor. */
export const motiv = (g: G, k: Motiv, c: string, zoom = 1) => sprite(g, `farver-m-${k}${c}`, 140, 140, (q) => M[k](q, c), zoom);
/** En klat maling. */
export function klat(g: G, c: string, r = 40, seed = 0) { clay(g, path((p) => { const n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed, k = 1 + 0.26 * Math.sin(i * 2.4 + seed * 3), a2 = a + TAU / n / 2; if (!i) p.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k * 0.92); const b = ((i + 1) / n) * TAU + seed, k2 = 1 + 0.26 * Math.sin(((i + 1) % n) * 2.4 + seed * 3); p.quadraticCurveTo(Math.cos(a2) * r * 1.22, Math.sin(a2) * r * 1.12, Math.cos(b) * r * k2, Math.sin(b) * r * k2 * 0.92); } p.closePath(); }), c, -r, r, 5); gloss(g, -r * 0.35, -r * 0.4, r * 0.16, r * 0.1); }

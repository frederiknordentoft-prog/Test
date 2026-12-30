import type { G } from '../engine/scene';
import type { Env, Room } from '../store';
import { TAU, alpha, clamp, dark, light, mix, seeded } from '../engine/util';
import { INK, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from './kit';
import { balloonRide, butterfly } from './things';
import { billede } from '../play/lager';

type Time = Room['time'];
/** Et rum er to skærme bredt. Den første halvdel er vartegnet, den anden er nyt land. w er altid skærmens bredde. */
export const WIDE = 2;
/** Hvad der skal med: vejret, om legetøjet i kulissen tegnes for sig (bart), og hvilket udsnit af verdenen, der er brug for. */
export interface EnvOpt { weather?: Room['weather']; bare?: boolean; x0?: number; x1?: number }
let night = false, lamps: [DOMMatrix, () => void][] = [];
let snow = false, bow = false, bare = false, cx0 = -1e9, cx1 = 1e9, off = [0, 0];
const seen = (x0: number, x1: number) => x1 > cx0 - 30 && x0 < cx1 + 30;
/** Farver under sne. */
const cold = (c: string, k = 0.88, to = '#edf4fe') => (snow ? mix(c, to, k) : c);
/** Et miljø i Legelandet. Statisk del. Jorden begynder ved ENV_GROUND × h; legebakken dækker de nederste 150, så vandet ligger over den. */
export const ENV_GROUND: Record<Env, number> = { gaard: 0.52, slot: 0.55, is: 0.52, skov: 0.5, by: 0.52 };

// ---- Vand: samme ellipser bruges til at tegne og til at svømme i ----
type Pool = [number, number, number, number][];
const WATER: Record<Env, (w: number, h: number) => Pool> = {
  gaard: (w, h) => [[w * 0.7, h * 0.745, w * 0.15, h * 0.069], [w * 0.8, h * 0.722, w * 0.11, h * 0.053], [w * 0.61, h * 0.755, w * 0.085, h * 0.044]],
  slot: (w, h) => [[w * 0.845, h * 0.735, w * 0.125, h * 0.056]],
  is: (w, h) => [[w * 0.6, h * 0.762, w * 0.1, h * 0.056], [w * 0.68, h * 0.748, w * 0.085, h * 0.048]],
  skov: (w, h) => [[w * 0.83, h * 0.742, w * 0.135, h * 0.076], [w * 0.69, h * 0.76, w * 0.085, h * 0.045]],
  by: (w, h) => [[w * 0.79, h * 0.775, w * 0.12, h * 0.047]],
};
/** Voldgraven ved slottet: midten og den halve bredde i højden y. Broen går over den ved MOAT.bro. */
export const MOAT = { x: 1.47, bro: 0.665, half: (y: number, h: number) => { const G0 = h * ENV_GROUND.slot; return 48 + 84 * clamp((y - G0) / (h - G0)); } };
/** Er punktet vand? Så svømmer figurerne. */
export function isWater(e: Env, x: number, y: number, w: number, h: number) { if (e === 'slot' && x > w) return y > h * ENV_GROUND.slot + 16 && Math.abs(x - w * MOAT.x) < MOAT.half(y, h) - 8; return WATER[e](w, h).some(([a, b, rx, ry]) => ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 < 1); }

// ---- Værktøj til scenerne (bruges også af backs.ts) ----
/** Inde i f er alt målt fra (x, y), så udsnittet kan ikke bruges til at springe noget over. */
export const at = (g: G, x: number, y: number, s: number, f: () => void, flip = false) => { const a = cx0, b = cx1; cx0 = -1e9; cx1 = 1e9; g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); f(); g.restore(); cx0 = a; cx1 = b; };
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
  if (!seen(x - rx * 1.3, x + rx * 1.3)) return;
  for (const [ox, oy, s, col] of [[0.08, 0.2, 1, dark(c, 0.18)], [0.02, 0, 0.86, cold(c, 0.16)], [-0.14, -0.26, 0.6, cold(light(c, 0.16), 0.93, '#f6faff')]] as const) {
    const n = Math.round(6 + s * 5), k = Math.min(rx, ry) * 0.44 * s, q: number[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.3; q.push(x + ox * rx + Math.cos(a) * (rx * s - k), y + oy * ry + Math.sin(a) * (ry * s - k), k * (0.86 + r() * 0.3)); }
    const p = blobs(...q); p.addPath(oval(x + ox * rx, y + oy * ry, rx * s - k * 0.8, ry * s - k * 0.8)); lump(g, p, col, y + oy * ry - ry * s, y + oy * ry + ry * s, d);
  }
  const m = Math.min(rx, ry); if (m < 40 || snow) return;
  g.save(); g.globalAlpha *= 0.38; for (let i = 0; i < 14; i++) { const a = r() * TAU, b = 0.25 + r() * 0.5, px = x + Math.cos(a) * rx * b, py = y - ry * 0.1 + Math.sin(a) * ry * b, k = m * 0.08 + r() * 5; line(g, i % 3 ? light(c, 0.5) : dark(c, 0.3), 3, (q) => q.arc(px, py, k, Math.PI * 1.1, Math.PI * 1.75)); } g.restore();
}
export function puff(g: G, x: number, y: number, s: number, c = '#ffffff', under = '#cfdcf2') {
  at(g, x, y, s, () => { const p = blobs(-62, 8, 26, -30, -10, 36, 14, -22, 42, 54, -2, 32, 84, 14, 20); p.addPath(box(-86, 4, 186, 30, 15));
    g.save(); g.clip(p); g.fillStyle = lin(g, -60, 36, c, c, under); g.fillRect(-120, -80, 260, 130); g.globalAlpha = 0.5; fill(g, blobs(-22, -4, 26, 24, -12, 30), c); g.restore(); });
}
/** Jord med bølget kant, lys top og et blødt skyggefald ned mod betragteren. */
export function land(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string, c2 = dark(c, 0.08)) {
  if (snow) { c = cold(c, 0.965, '#f3f7ff'); c2 = cold(c2, 0.94, '#d2dff6'); }
  const f = (x: number) => y + Math.sin((x / w) * Math.PI * n + ph) * amp, p = path((q) => { q.moveTo(-4, h + 4); for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x)); q.lineTo(w + 24, h + 4); q.closePath(); });
  g.fillStyle = lin(g, y - amp, h, light(c, 0.2), c, c2); g.fill(p); line(g, alpha(light(c, 0.55), 0.6), 3, (q) => { for (let x = -4; x <= w + 24; x += 14) q.lineTo(x, f(x) + 1.5); });
  return p;
}
/** Græstotter, der bliver større tættere på. */
export function tufts(g: G, w: number, y0: number, y1: number, c: string, n: number, seed: number, no?: (x: number, y: number) => boolean) {
  if (snow) { n *= 0.3; c = '#a9b48f'; } const r = seeded(seed); g.save(); for (let i = 0; i < n; i++) { const x = r() * w, y = y0 + (y1 - y0) * r(), s = 0.55 + ((y - y0) / (y1 - y0)) * 0.7, a = 0.3 + r() * 0.35; if (no?.(x, y)) continue; g.globalAlpha = a; line(g, i % 4 ? dark(c, 0.2) : light(c, 0.5), 3.2 * s, (q) => { q.moveTo(x - 7 * s, y - 9 * s); q.quadraticCurveTo(x - 3 * s, y - 3 * s, x, y); q.quadraticCurveTo(x + s, y - 7 * s, x + 1 * s, y - 13 * s); q.moveTo(x, y); q.quadraticCurveTo(x + 3 * s, y - 5 * s, x + 8 * s, y - 9 * s); }); } g.restore();
}
export function bloom(g: G, x: number, y: number, r: number, c: string, mid = '#fff0a8') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.3; fill(g, circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * 0.46), i % 2 ? c : light(c, 0.2)); } fill(g, circle(x, y, r * 0.36), mid); }
export function sprinkle(g: G, w: number, y0: number, y1: number, cs: string[], n: number, seed: number, no?: (x: number, y: number) => boolean) {
  if (snow) return; const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = y0 + (y1 - y0) * r(), s = 5 + ((y - y0) / (y1 - y0)) * 5 + r() * 2, c = cs[i % cs.length]; if (!no?.(x, y)) bloom(g, x, y, s, c); }
}
export function rock(g: G, x: number, y: number, s: number, c = '#b9b4c9') { at(g, x, y, s, () => { shadow(g, 4, 0, 40, 0.18); lump(g, path((p) => { p.moveTo(-32, 0); p.bezierCurveTo(-40, -26, -14, -36, 4, -32); p.bezierCurveTo(28, -34, 40, -12, 32, 0); p.quadraticCurveTo(0, 8, -32, 0); }), c, -34, 4, 4); }); }
export function trunk(g: G, x: number, y: number, tw: number, th: number, c = '#a9714b') {
  clay(g, path((p) => { p.moveTo(x - tw * 0.95, y + 3); p.bezierCurveTo(x - tw * 0.45, y - 6, x - tw * 0.5, y - th * 0.4, x - tw * 0.42, y - th); p.lineTo(x + tw * 0.42, y - th); p.bezierCurveTo(x + tw * 0.5, y - th * 0.4, x + tw * 0.45, y - 6, x + tw * 0.95, y + 3); p.quadraticCurveTo(x, y + tw * 0.28, x - tw * 0.95, y + 3); }), c, y - th, y + 6, Math.min(6, tw * 0.14));
}
export const softTree = (g: G, x: number, y: number, s: number, c: string, seed = 1) => seen(x - 90 * s, x + 90 * s) && at(g, x, y, s, () => { shadow(g, 6, 0, 70, 0.2); trunk(g, 0, 0, 24, 70); crown(g, 0, -108, 66, 62, c, seed, 4); });
export function star(g: G, x: number, y: number, r: number, c: string, rot = 0) { fill(g, path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2 + rot, q = i % 2 ? r * 0.5 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); }), c); }

// ---- Dag og nat ----
/** Om natten lægges et blåt slør over scenen; lamper og ruder tegnes bagefter, så de lyser op. */
const lit = (g: G, f: () => void) => { if (night) { const m = g.getTransform(); m.e += off[0]; m.f += off[1]; lamps.push([m, f]); } };
/** En ting i kulissen: springes over, når den er uden for udsnittet, og får et rigtigt snelag på alt, der vender opad. b = venstre, top, højre, bund ud fra foden. */
function ob(g: G, x: number, y: number, s: number, b: [number, number, number, number], f: (q: G) => void, d = 13, flip = false, sent = false) {
  if (!seen(x + b[0] * s, x + b[2] * s)) return; if (!snow) return at(g, x, y, s, () => f(g), flip);
  const m = g.getTransform(), k = m.a * s, ox = Math.round(m.a * (x + b[0] * s) + m.e), oy = Math.round(m.d * (y + b[1] * s) + m.f), c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = t.width = Math.ceil((b[2] - b[0]) * k); c.height = t.height = Math.ceil((b[3] - b[1]) * k);
  const q = c.getContext('2d')!, r = t.getContext('2d')!; q.setTransform(flip ? -k : k, 0, 0, k, (flip ? b[2] : -b[0]) * k, -b[1] * k); off = [ox, oy]; const n0 = lamps.length, sidst: (() => void)[] = []; efter = sent ? sidst : null; f(q); efter = null; off = [0, 0]; q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1;
  for (const [n, col] of [[1.4, '#bccdea'], [1, '#f9fcff']] as const) { r.globalCompositeOperation = 'copy'; r.drawImage(c, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = col; r.fillRect(0, 0, t.width, t.height); r.globalCompositeOperation = 'destination-out'; for (const e of [0, 0.5, -0.5]) r.drawImage(c, e * d * m.a, d * n * m.a); q.globalCompositeOperation = 'source-atop'; q.drawImage(t, 0, 0); }
  q.globalCompositeOperation = 'source-over'; for (const l of sidst) l();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, ox, oy); g.restore(); t.width = 0; const mine = lamps.splice(n0); if (!mine.length) { c.width = 0; return; }
  // Tingens lamper tegner på dens eget lærred: saml lyset der, og læg det over sløret bagefter
  const P = Math.round(70 * k); c.width += 2 * P; c.height += 2 * P; for (const [a, l] of mine) { q.save(); q.setTransform(a.a, a.b, a.c, a.d, a.e - ox + P, a.f - oy + P); l(); q.restore(); }
  lamps.push([new DOMMatrix(), () => { g.drawImage(c, ox - P, oy - P); c.width = 0; }]);
}
/** Sne langs en kant midt i en ting: vindueskarme, gelændere og trapper. */
const drys = (g: G, w: number, f: (q: G) => void) => { if (!snow) return; g.save(); g.translate(0, w * 0.2); line(g, '#bccdea', w, f); g.translate(0, -w * 0.4); line(g, '#f9fcff', w, f); g.restore(); };
/** Et tykt snelag på et tag: alt i formen over en bølget kant ved y. */
let efter: (() => void)[] | null = null; // hyttens tagsne lægges oven på snelaget, ellers ses lagets skygge som et hak i taget
function tagsne(g: G, roof: Path2D, x0: number, x1: number, y: number) {
  if (!snow) return; if (efter) { const m = g.getTransform(), l = efter; l.push(() => { g.save(); g.setTransform(m); tagsne(g, roof, x0, x1, y); g.restore(); }); return; } g.save(); g.clip(roof); for (const [d, c] of [[7, '#bccdea'], [0, '#f9fcff']] as const) fill(g, path((p) => { p.moveTo(x0, -999); p.lineTo(x0, y + d); const n = Math.round((x1 - x0) / 34), k = (x1 - x0) / n; for (let i = 0; i < n; i++) p.quadraticCurveTo(x0 + (i + 0.5) * k, y + d + 10 + ((i * 7) % 4) * 7, x0 + (i + 1) * k, y + d + (i % 2) * 5); p.lineTo(x1, -999); p.closePath(); }), c); g.restore();
}
/** Regnbuen bag de nære ting. Den går over hele verdenen, og enderne forsvinder i disen. */
function rainbow(g: G, w: number, h: number, y: number) {
  if (!bow) return; const x = w * WIDE * 0.5, rx = w * 0.7, ry = y - h * 0.1; g.save(); g.beginPath(); g.rect(-9, 0, w * WIDE + 18, y + 2); g.clip();
  ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => { const gr = g.createLinearGradient(0, y - ry, 0, y), a = night ? 0.4 : 0.62; gr.addColorStop(0, alpha(c, a)); gr.addColorStop(0.45, alpha(c, a * 0.9)); gr.addColorStop(0.8, alpha(c, a * 0.35)); gr.addColorStop(0.97, alpha(c, 0)); g.strokeStyle = gr; g.lineWidth = 16; g.beginPath(); g.ellipse(x, y, rx - i * 15, ry - i * 15, 0, Math.PI, TAU); g.stroke(); });
  g.restore();
}
function veil(g: G, w: number, h: number, top = '#8b95ea', bottom = '#a3a8f2') {
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = lin(g, 0, h, top, bottom); g.fillRect(-2, -2, w + 4, h + 4); g.restore();
  for (const [m, f] of lamps) { g.save(); g.setTransform(m); f(); g.restore(); } lamps = [];
}
function sky(g: G, w: number, h: number, day: string[], nat = ['#3c3d78', '#6e66b8', '#c6aee0']) {
  wash(g, w, -2, h, ...(night ? nat : day)); if (!night) return; const r = seeded(11);
  for (let i = 0; i < 110; i++) { const x = r() * w, y = r() ** 1.3 * h * 0.8; g.globalAlpha = 0.3 + r() * 0.7; fill(g, circle(x, y, 0.9 + r() * 2), '#fffbe6'); } g.globalAlpha = 1;
}
/** Rude: himmelspejl om dagen, varmt lys om natten. bars tegner sprosserne. */
export function pane(g: G, p: Path2D, x: number, y: number, r: number, bars?: () => void, warm = '#ffc861') {
  g.fillStyle = lin(g, y - r, y + r, '#9fd8f3', '#e4f7ff'); g.fill(p); g.save(); g.clip(p); fill(g, poly(x - r, y + r * 0.7, x + r * 0.3, y - r * 1.2, x + r * 0.7, y - r * 1.2, x - r * 0.5, y + r * 1.2), 'rgba(255,255,255,.45)'); g.restore(); bars?.();
  lit(g, () => { glow(g, x, y, r * 3, warm, 0.5); g.fillStyle = lin(g, y - r, y + r, '#fff4b8', warm); g.fill(p); bars?.(); });
}
export function lantern(g: G, x: number, y: number, s = 1) {
  at(g, x, y, s, () => { line(g, '#6b5566', 4, (q) => q.arc(0, -2, 9, Math.PI, 0)); clay(g, box(-13, 2, 26, 8, 4), '#6b5566', 2, 10, 1); fill(g, box(-10, 9, 20, 24, 5), '#ffe7a0'); clay(g, box(-13, 31, 26, 7, 3), '#6b5566', 31, 38, 1); lit(g, () => { glow(g, 0, 20, 95, '#ffc861', 0.65); fill(g, box(-10, 9, 20, 24, 5), '#fff6c8'); }); });
}
/** Vand med bred, sandet eller stenet kant. */
function pond(g: G, W: Pool, bank: string, top: string, low: string, edge = 14) {
  bank = cold(bank);
  const P = (k: number, dy = 0) => path((p) => { for (const [x, y, rx, ry] of W) { p.moveTo(x + rx + k, y + dy); p.ellipse(x, y + dy, rx + k, ry + k * 0.62, 0, 0, TAU); } });
  const y0 = Math.min(...W.map(([, y, , r]) => y - r)), y1 = Math.max(...W.map(([, y, , r]) => y + r));
  fill(g, P(edge + 5, 5), alpha(dark(bank, 0.5), 0.35)); g.fillStyle = lin(g, y0 - 10, y1 + 10, dark(bank, 0.06), light(bank, 0.25)); g.fill(P(edge)); const p = P(0); fill(g, p, dark(low, 0.3));
  g.save(); g.clip(p); g.fillStyle = lin(g, y0, y1, top, low); g.fill(P(0, 8)); g.globalAlpha = 0.35; for (const [x, y, rx, ry] of W) fill(g, oval(x - rx * 0.1, y + ry * 0.35, rx * 0.66, ry * 0.3), light(top, 0.5)); g.restore();
}

// ---- Bondegården ----
function barn(g: G) {
  shadow(g, 14, 4, 215, 0.28);
  const wall = path((p) => { p.moveTo(-160, 0); p.lineTo(-160, -176); p.lineTo(-118, -266); p.lineTo(0, -330); p.lineTo(118, -266); p.lineTo(160, -176); p.lineTo(160, 0); p.closePath(); });
  clay(g, wall, '#e2504e', -330, 0, 6); g.save(); g.clip(wall); for (let x = -140; x < 160; x += 28) line(g, 'rgba(120,20,40,.16)', 3, (q) => { q.moveTo(x, -330); q.lineTo(x, 0); }); g.fillStyle = lin(g, -200, -140, 'rgba(90,20,50,.28)', 'rgba(90,20,50,0)'); g.fillRect(-160, -200, 320, 60); g.restore();
  // Port med dybde: gulv af halm, hø og varmt lys
  const gate = box(-84, -168, 168, 170, [26, 26, 0, 0]); fill(g, gate, '#5a3b46');
  g.save(); g.clip(gate); g.fillStyle = lin(g, -168, 0, '#4a3040', '#7a5148'); g.fillRect(-90, -170, 180, 172); fill(g, poly(-54, -140, 54, -140, 54, -34, -54, -34), '#83584b'); for (let x = -36; x < 54; x += 18) line(g, 'rgba(60,30,40,.3)', 2.5, (q) => { q.moveTo(x, -140); q.lineTo(x, -34); }); fill(g, poly(-54, -34, 54, -34, 90, 4, -90, 4), '#dcae62');
  lump(g, blobs(26, -44, 24, 52, -40, 26, 38, -62, 20, 68, -30, 20), '#f3c552', -80, -10, 4); for (let i = 0; i < 9; i++) line(g, 'rgba(255,240,180,.8)', 2.5, (q) => { q.moveTo(18 + i * 7, -58 + (i % 3) * 14); q.lineTo(26 + i * 7, -66 + (i % 4) * 14); });
  line(g, '#4a3040', 3, (q) => { q.moveTo(-26, -170); q.lineTo(-26, -130); }); lantern(g, -26, -128, 0.9); lit(g, () => { g.save(); g.clip(gate); glow(g, -20, -100, 150, '#ffb54d', 0.75); g.restore(); glow(g, 0, 10, 160, '#ffc861', 0.35, 0.3); }); g.restore();
  line(g, '#fff6e6', 9, (q) => { q.moveTo(-88, 0); q.lineTo(-88, -146); q.quadraticCurveTo(-88, -172, -60, -172); q.lineTo(60, -172); q.quadraticCurveTo(88, -172, 88, -146); q.lineTo(88, 0); });
  if (!bare) for (const d of [-1, 1]) { const x = d * 126; clay(g, box(x - 32, -162, 64, 162, 5), '#fff6e6', -162, 0, 3); fill(g, box(x - 24, -153, 48, 144, 3), '#d9443f'); line(g, '#fff6e6', 8, (q) => { q.moveTo(x - 22, -151); q.lineTo(x + 22, -11); q.moveTo(x + 22, -151); q.lineTo(x - 22, -11); q.moveTo(x - 24, -82); q.lineTo(x + 24, -82); }); }
  // Høloftet
  clay(g, circle(0, -238, 34), '#fff6e6', -272, -204, 4); fill(g, circle(0, -238, 26), '#5a3b46'); g.save(); g.clip(circle(0, -238, 26)); lump(g, blobs(-14, -216, 16, 8, -222, 18, 24, -214, 14), '#f3c552', -240, -200, 3); g.restore(); lit(g, () => { g.save(); g.clip(circle(0, -238, 26)); glow(g, 0, -236, 50, '#ffb54d', 0.7); g.restore(); });
  // Tag
  for (const d of [-1, 1]) { const rf = poly(0, -352, d * 134, -280, d * 184, -170, d * 166, -160, d * 120, -262, 0, -326); clay(g, rf, '#7d5f78', -352, -160, 5); for (const [a, b, c, e] of [[36, -333, 32, -310], [80, -309, 74, -287], [148, -249, 131, -238], [165, -212, 149, -200]]) line(g, 'rgba(50,30,60,.22)', 3, (q) => { q.moveTo(d * a, b); q.lineTo(d * c, e); }); }
  clay(g, box(-13, -366, 26, 22, 8), '#ffcb3a', -366, -344, 3);
}
function stable(g: G) {
  shadow(g, 10, 4, 150, 0.25);
  clay(g, box(-112, -132, 224, 132, 6), '#fff3dc', -132, 0, 4); const beam = (q: Path2D, y0: number, y1: number) => clay(g, q, '#a65a48', y0, y1, 2);
  beam(box(-114, -12, 228, 14, 4), -12, 2); for (const x of [-112, -8, 98]) beam(box(x, -130, 15, 130, 3), -130, 0);
  for (const x of [-96, 8]) {
    fill(g, box(x, -112, 90, 112, [12, 12, 0, 0]), '#5a3b46'); g.save(); g.clip(box(x, -112, 90, 112, [12, 12, 0, 0])); fill(g, box(x, -40, 90, 40, 0), '#7a5148'); lump(g, blobs(x + 22, -62, 14, x + 45, -66, 17, x + 68, -62, 14), '#f3c552', -82, -46, 3); lit(g, () => { g.save(); g.clip(box(x, -112, 90, 112, [12, 12, 0, 0])); glow(g, x + 45, -84, 78, '#ffb54d', 0.75); g.restore(); }); g.restore();
    clay(g, box(x - 3, -56, 96, 56, 5), '#4fa887', -56, 0, 3); line(g, '#fff6e6', 6, (q) => { q.moveTo(x + 6, -48); q.lineTo(x + 84, -8); q.moveTo(x + 84, -48); q.lineTo(x + 6, -8); }); clay(g, box(x - 6, -62, 102, 11, 5), '#fff6e6', -62, -51, 2);
  }
  // Stråtag med kragetræer
  const roof = path((p) => { p.moveTo(-142, -118); p.quadraticCurveTo(-126, -170, -98, -222); p.quadraticCurveTo(0, -234, 98, -222); p.quadraticCurveTo(126, -170, 142, -118); p.quadraticCurveTo(110, -106, 72, -114); p.quadraticCurveTo(0, -104, -72, -114); p.quadraticCurveTo(-110, -106, -142, -118); });
  clay(g, roof, '#dfb45e', -232, -104, 7); tagsne(g, roof, -150, 150, -168); g.save(); g.clip(roof); const r = seeded(4); for (let i = 0; i < 74; i++) { const x = -138 + r() * 276, y = -214 + r() * 100, k = x * 0.16; line(g, i % 3 ? 'rgba(140,90,40,.24)' : 'rgba(255,240,190,.5)', 2.6, (q) => { q.moveTo(x, y); q.lineTo(x + k * 0.5, y + 20); }); } g.restore();
  if (!snow) clay(g, box(-108, -234, 216, 22, 11), '#c4934a', -234, -212, 3); if (!snow) for (let x = -92; x <= 92; x += 30.6) for (const d of [-1, 1]) line(g, '#8f6238', 5, (q) => { q.moveTo(x - d * 9, -214); q.lineTo(x + d * 7, -240); });
  // Hestesko
  line(g, '#8d8798', 6, (q) => q.arc(0, -84, 9, Math.PI * 0.85, Math.PI * 2.15)); lantern(g, 0, -66, 0.75);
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
function bales(g: G) {
  shadow(g, 4, 4, 86, 0.24); const c = '#f3c552';
  for (const [x, y] of [[-34, -29], [34, -29], [0, -80]]) { clay(g, circle(x, y, 31), c, y - 31, y + 31, 4); for (const r of [22, 14, 6]) line(g, 'rgba(160,105,30,.35)', 3, (q) => q.arc(x, y, r, 0.5, 5.6)); }
}
function fence(g: G, x0: number, x1: number, y: number, s = 1) { for (let x = x0; x <= x1; x += 58 * s) clay(g, box(x, y - 62 * s, 15 * s, 66 * s, [7 * s, 7 * s, 2, 2]), '#fff6e6', y - 62 * s, y + 4 * s, 2 * s); for (const d of [-48, -24]) clay(g, box(x0 - 14 * s, y + d * s, x1 - x0 + 34 * s, 11 * s, 5 * s), '#fff6e6', y + d * s, y + (d + 11) * s, 2 * s); drys(g, 8 * s, (q) => { for (const d of [-49, -25]) { q.moveTo(x0 - 8 * s, y + d * s); q.lineTo(x1 + 14 * s, y + d * s); } for (let x = x0; x <= x1; x += 58 * s) { q.moveTo(x + 4 * s, y - 62 * s); q.lineTo(x + 11 * s, y - 62 * s); } }); }
export const APPLES: [number, number][] = [[-74, -192], [-32, -240], [22, -196], [70, -226], [84, -166], [-20, -148], [-92, -146], [34, -262], [44, -132]];
export function appleTree(g: G, fruit = true) {
  shadow(g, 16, 2, 130, 0.26); trunk(g, 0, 0, 44, 130); line(g, '#a9714b', 20, (q) => { q.moveTo(8, -84); q.quadraticCurveTo(38, -108, 52, -140); });
  crown(g, 0, -196, 128, 102, '#62bd62', 3, 6); if (!fruit) return;
  for (const [x, y] of APPLES) { line(g, '#7a5138', 3, (q) => { q.moveTo(x, y - 9); q.lineTo(x + 3, y - 17); }); clay(g, circle(x, y, 12), '#f04a45', y - 12, y + 12, 3); gloss(g, x - 4, y - 5, 3, 4, 0.4, 0.7); } for (const [x, y] of [[-66, 6], [58, 12], [86, -2]]) { shadow(g, x, y + 8, 15); clay(g, circle(x, y, 11), '#f04a45', y - 11, y + 11, 3); }
}
function garden(g: G) {
  for (let r = 0; r < 3; r++) { const y = r * 40, k = 112 + r * 12; clay(g, box(-k, y - 14, k * 2, 30, 15), '#a87452', y - 14, y + 16, 4); drys(g, 11, (q) => { q.moveTo(-k + 10, y - 9); q.lineTo(k - 10, y - 9); }); g.globalAlpha = 0.25; for (let x = -k + 22; x < k - 10; x += 26) fill(g, oval(x + (r % 2) * 9, y + 3, 5, 3), '#6b4432'); g.globalAlpha = 1; }
  if (!bare) for (let i = 0; i < 6; i++) { const x = -90 + i * 36; clay(g, path((p) => { p.moveTo(x - 9, -8); p.quadraticCurveTo(x, -16, x + 9, -8); p.lineTo(x + 6, 4); p.lineTo(x - 6, 4); p.closePath(); }), '#ff8f3d', -14, 4, 2); for (const a of [-0.7, -0.2, 0.3, 0.75]) line(g, a > 0 ? '#4fae5c' : '#6cc96a', 4.5, (q) => { q.moveTo(x, -9); q.quadraticCurveTo(x + a * 8, -24, x + a * 18, -34 + Math.abs(a) * 8); }); }
  for (let i = 0; i < 5; i++) { const x = -92 + i * 46, y = 30; lump(g, blobs(x - 13, y + 1, 12, x + 13, y + 1, 12, x - 7, y - 9, 12, x + 8, y - 9, 12), '#7ecb74', y - 22, y + 12, 3); clay(g, circle(x, y - 3, 11), '#b6e39a', y - 14, y + 8, 3); drys(g, 9, (q) => { q.moveTo(x - 10, y - 15); q.lineTo(x + 10, y - 15); }); }
  for (let i = 0; i < 4; i++) { const x = -96 + i * 62, y = 72; for (const d of [-13, 13, 0]) clay(g, oval(x + d, y, d ? 13 : 14, 17), '#ff9a3d', y - 17, y + 17, 3); line(g, '#4f9a52', 5, (q) => { q.moveTo(x, y - 15); q.quadraticCurveTo(x + 2, y - 26, x + 10, y - 27); }); drys(g, 9, (q) => { q.moveTo(x - 14, y - 14); q.lineTo(x + 14, y - 14); }); }
}
function reeds(g: G, x: number, y: number, s: number) { at(g, x, y, s, () => { for (const [a, b, k] of [[-18, -0.16, 74], [-4, 0.03, 96], [12, 0.18, 70]]) { line(g, '#5fae5c', 5, (q) => { q.moveTo(a, 0); q.quadraticCurveTo(a, -k * 0.5, a + b * k, -k); }); clay(g, box(a + b * k - 6, -k - 18, 12, 32, 6), '#a9714b', -k - 18, -k + 14, 2); } for (const d of [-1, 1]) line(g, '#79c46b', 6, (q) => { q.moveTo(d * 5, 0); q.quadraticCurveTo(d * 14, -32, d * 34, -44); }); }); }
export function lily(g: G, x: number, y: number, s: number, c?: string) { at(g, x, y, s, () => { fill(g, oval(3, 4, 27, 11), 'rgba(30,60,110,.18)'); clay(g, path((p) => { p.moveTo(0, 0); p.ellipse(0, 0, 27, 11, 0, 0.35, TAU - 0.15); p.closePath(); }), '#6cc96a', -11, 11, 2); if (c) { for (const a of [-1, -0.5, 0, 0.5, 1]) { g.save(); g.translate(-4, -2); g.rotate(a * 0.9); clay(g, oval(0, -11, 6, 13), c, -24, 2, 2); g.restore(); } } }); }
const mill = (w: number, h: number) => [w * 0.85, h * 0.28] as const;
/** Lille hus med tegltag, dør og to vinduer. Origo ved foden. */
export function cottage(g: G, wall = '#fff3dc', roof = '#e0705a', door = '#4fa887') {
  shadow(g, 10, 4, 132, 0.24); clay(g, box(-92, -112, 184, 114, 7), wall, -112, 2, 5); clay(g, box(44, -204, 24, 60, 4), '#c98a70', -204, -144, 3); clay(g, box(39, -210, 34, 12, 4), '#e0a58a', -210, -198, 2);
  const rf = path((p) => { p.moveTo(-116, -100); p.quadraticCurveTo(-96, -128, -72, -178); p.quadraticCurveTo(0, -190, 72, -178); p.quadraticCurveTo(96, -128, 116, -100); p.quadraticCurveTo(0, -88, -116, -100); }); clay(g, rf, roof, -186, -92, 6); g.save(); g.clip(rf); g.globalAlpha = 0.3; for (let y = 0; y < 4; y++) for (let i = -6; i < 7; i++) line(g, dark(roof, 0.35), 3, (q) => q.arc(i * 20 + (y % 2) * 10, -168 + y * 20, 10, 0.2, Math.PI - 0.2)); g.restore(); tagsne(g, rf, -120, 120, -134);
  clay(g, arch(-6, 2, 52, 84), '#fff6e6', -82, 2, 2); clay(g, arch(-6, 2, 40, 76), door, -74, 2, 3); fill(g, circle(8, -32, 3.5), '#ffcb3a'); for (const x of [-60, 52]) { clay(g, box(x - 20, -80, 40, 42, 6), '#fff6e6', -80, -38, 2); pane(g, box(x - 14, -74, 28, 30, 4), x, -59, 18, () => line(g, '#fff6e6', 3, (q) => { q.moveTo(x, -74); q.lineTo(x, -44); q.moveTo(x - 14, -59); q.lineTo(x + 14, -59); })); clay(g, box(x - 22, -38, 44, 9, 4), '#a9714b', -38, -29, 2); if (!snow) for (const d of [-12, 0, 12]) bloom(g, x + d, -40, 6, d ? '#ff8fba' : '#ffcb3a'); }
}
export function sunflower(g: G, x: number, y: number, s: number, lean = 0) { ob(g, x, y, s, [-40, -140, 40, 10], (q) => { q.rotate(lean); line(q, '#5a9f55', 7, (c) => { c.moveTo(0, 0); c.quadraticCurveTo(-6, -50, 0, -96); }); for (const d of [-1, 1]) clay(q, path((p) => { p.moveTo(0, -40 + d * 8); p.quadraticCurveTo(d * 20, -64, d * 34, -52 + d * 4); p.quadraticCurveTo(d * 20, -34, 0, -40 + d * 8); }), '#6cc96a', -64, -34, 2); for (let i = 0; i < 12; i++) { q.save(); q.translate(0, -104); q.rotate((i / 12) * TAU); fill(q, oval(0, -22, 7, 13), i % 2 ? '#ffcb3a' : '#ffb52e'); q.restore(); } clay(q, circle(0, -104, 15), '#8a5a3b', -119, -89, 3); }, 7); }
/** Fugleskræmsel med stråhat. */
function gaard(g: G, w: number, h: number) {
  const G0 = h * ENV_GROUND.gaard, B = w * WIDE, W = WATER.gaard(w, h), wet = (x: number, y: number) => W.some(([a, b, rx, ry]) => ((x - a) / (rx + 26)) ** 2 + ((y - b) / (ry + 20)) ** 2 < 1) || (x < w * 0.27 && y > h * 0.63 && y < h * 0.83);
  sky(g, B, h * 0.5, ['#76c8f2', '#bfe9f8', '#fff3d6']); if (!night) glow(g, w * 0.55, h * 0.1, 420, '#fffdf0', 0.8);
  for (const [x, y, s] of [[0.33, 0.07, 0.62], [0.81, 0.19, 0.75], [0.96, 0.09, 0.7], [0.5, 0.25, 0.45], [1.2, 0.2, 0.6], [1.55, 0.12, 0.7], [1.9, 0.22, 0.55]]) puff(g, x * w, y * h, s);
  land(g, B, h, h * 0.355, 20, 4.6, 0.7, '#bfe0cf'); rainbow(g, w, h, h * 0.42);
  const L2 = land(g, B, h, h * 0.4, 20, 4.2, 2.3, '#a5dba0');
  // Marker i striber: raps og korn
  g.save(); g.clip(L2); for (const [x, c0, d] of [[0.72, '#ffe066', 1], [0.96, '#f2d08a', -1], [0.44, '#8fd08a', 1], [1.3, '#ffe066', -1], [1.56, '#8fd08a', 1], [1.82, '#f2d08a', 1]] as const) { if (!seen(x * w - 200, x * w + 200)) continue; const c = cold(c0, 0.75), f = poly(x * w - 130, h * 0.53, x * w - 60 + d * 30, h * 0.36, x * w + 70 + d * 30, h * 0.36, x * w + 120, h * 0.53); fill(g, f, c); g.save(); g.clip(f); for (let i = -8; i < 9; i++) line(g, alpha(dark(c, 0.3), 0.22), 3, (q) => { q.moveTo(x * w + d * 30 + i * 9, h * 0.36); q.lineTo(x * w + i * 24, h * 0.54); }); g.restore(); } g.restore();
  for (let i = 0; i < 25; i++) crown(g, w * (0.5 + i * 0.062), h * 0.425 - (i % 3) * 3, 22, 17, mix('#6fbf7a', '#a5dba0', 0.35), i, 2);
  if (!bare) { const [mx, my] = mill(w, h); at(g, mx, my, 1, () => { clay(g, poly(-17, 6, 17, 6, 27, 92, -27, 92), '#fff6e6', 6, 92, 4); clay(g, path((p) => { p.moveTo(-22, 8); p.quadraticCurveTo(-18, -22, 0, -24); p.quadraticCurveTo(18, -22, 22, 8); p.closePath(); }), '#c96a5a', -24, 8, 3); fill(g, box(-7, 66, 14, 26, [7, 7, 0, 0]), '#7a5148'); pane(g, box(-6, 34, 12, 14, 4), 0, 41, 8); }); }
  const L3 = land(g, B, h, G0 - 8, 6, 4, 0.4, '#8fd67d', '#74bf68');
  fence(g, w * 0.6, B + 20, G0 + 8); if (!bare) at(g, w * 0.7, G0 + 22, 1, () => appleTree(g));
  // Sti fra porten, og en til hønsene
  const px = w * 0.25, P1 = cold('#d9b981', 0.7), P2 = cold('#f3ddab', 0.82); g.save(); g.clip(L3); for (const [k, c] of [[8, P1], [0, P2]] as const) { fill(g, path((p) => { p.moveTo(px - 74 - k, G0 + 14); p.bezierCurveTo(px - 60 - k, G0 + 100, px + 60 - k, h * 0.7, px + 20 - k * 2, h + 10); p.lineTo(px + 260 + k * 2, h + 10); p.bezierCurveTo(px + 220 + k, h * 0.72, px + 80 + k, G0 + 90, px + 78 + k, G0 + 14); p.closePath(); }), c); line(g, c, 62 + k * 2, (q) => { q.moveTo(px + 190, h * 0.93); q.bezierCurveTo(w * 0.8, h * 0.93, w * 1.12, h * 0.79, w * 1.42, h * 0.82); q.bezierCurveTo(w * 1.62, h * 0.84, w * 1.8, h * 0.76, B + 40, h * 0.8); }); } g.restore();
  g.globalAlpha = 0.5; const r = seeded(6); for (let i = 0; i < 26; i++) { const y = G0 + 40 + r() * (h - G0 - 50), x = px + 10 + ((y - G0) / (h - G0)) * 120 + (r() - 0.5) * 120; fill(g, oval(x, y, 4 + r() * 5, 2.5 + r() * 2), i % 2 ? P1 : light(P2, 0.4)); } g.globalAlpha = 1;
  const vej = (x: number, y: number) => x > px && Math.abs(y - h * (x < w ? 0.925 - ((x / w) - 0.4) * 0.12 : 0.81)) < 48;
  tufts(g, B, G0 + 26, h - 10, '#7cc86d', 220, 5, (x, y) => wet(x, y) || vej(x, y) || (x > px - 60 && x < px + 230)); sprinkle(g, B, G0 + 40, h - 16, ['#ffffff', '#ffe066', '#ff9fc0'], 68, 8, (x, y) => wet(x, y) || vej(x, y) || (x > px - 70 && x < px + 250));
  ob(g, px + 255, G0 + 16, 1, [-170, -250, 180, 46], (q) => stable(q)); ob(g, px, G0 + 24, 1, [-215, -372, 240, 62], (q) => barn(q), 15);
  ob(g, px + 172, G0 + 46, 0.8, [-95, -118, 95, 30], (q) => bales(q)); if (!bare) at(g, w * 0.91, G0 + 62, 1, () => tractor(g));
  if (seen(0, w * 0.26)) at(g, w * 0.125, h * 0.685, 1, () => { fence(g, -118, 100, -20, 0.62); garden(g); });
  // Den anden skærm: et lille hus, solsikker og et fugleskræmsel i kornet
  ob(g, w * 1.19, G0 + 14, 0.94, [-130, -214, 150, 40], (q) => cottage(q), 13, false, true); crown(g, w * 1.07, G0 + 4, 40, 34, '#5fb56a', 12, 4); crown(g, w * 1.3, G0 + 8, 34, 28, '#6fc06f', 16, 4);
  if (!snow) for (const [i, x] of [1.55, 1.585, 1.625].entries()) sunflower(g, w * x, G0 + 22 + (i % 2) * 8, 0.86 + (i % 2) * 0.12, (i - 1) * 0.06); if (!snow) for (const x of [1.84, 1.965]) sunflower(g, w * x, G0 + 18, 0.74, x < 1.9 ? -0.08 : 0.08);
  if (seen(w * 1.64, w * 1.84)) ob(g, w * 1.735, G0 + 26, 0.8, [-140, -260, 140, 40], (q) => henhouse(q));
  if (seen(w * 0.5, w)) { pond(g, W, '#ecd6a0', '#7fd3f0', '#4fb2e4'); for (const [x, y, s] of [[0.555, 0.732, 0.8], [0.915, 0.722, 0.9], [0.9, 0.746, 0.7]]) reeds(g, x * w, y * h, s);
    if (!snow) { lily(g, w * 0.63, h * 0.77, 1, '#ffb3cc'); lily(g, w * 0.855, h * 0.702, 0.85); lily(g, w * 0.83, h * 0.745, 1, '#fff6e6'); } rock(g, w * 0.575, h * 0.804, 0.6); rock(g, w * 0.86, h * 0.795, 0.75); }
}
/** Hønsehuset på stolper med lem og stige. */
function henhouse(g: G) {
  shadow(g, 6, 4, 130, 0.24); for (const x of [-86, 78]) clay(g, box(x, -56, 14, 60, 4), '#a9714b', -56, 4, 2); clay(g, box(-104, -164, 208, 114, 7), '#ffd98a', -164, -50, 5); for (let y = -146; y < -56; y += 18) line(g, 'rgba(160,105,30,.25)', 3, (q) => { q.moveTo(-100, y); q.lineTo(100, y); });
  fill(g, arch(-34, -52, 56, 74), '#5a3b46'); line(g, '#fff6e6', 7, (q) => { q.moveTo(-64, -52); q.lineTo(-64, -98); q.arc(-34, -98, 30, Math.PI, 0); q.lineTo(-4, -52); }); pane(g, circle(56, -108, 20), 56, -108, 20, () => line(g, '#fff6e6', 6, (q) => { q.arc(56, -108, 21, 0, TAU); q.moveTo(36, -108); q.lineTo(76, -108); q.moveTo(56, -128); q.lineTo(56, -88); }));
  clay(g, path((p) => { p.moveTo(-128, -150); p.lineTo(-10, -244); p.quadraticCurveTo(0, -252, 10, -244); p.lineTo(128, -150); p.lineTo(114, -140); p.lineTo(0, -226); p.lineTo(-114, -140); p.closePath(); }), '#e2504e', -248, -140, 5); clay(g, poly(-92, -160, 0, -230, 92, -160), '#ffe3a6', -230, -160, 2); fill(g, path((p) => { p.moveTo(0, -172); p.bezierCurveTo(-22, -188, -10, -204, 0, -192); p.bezierCurveTo(10, -204, 22, -188, 0, -172); }), '#ff8fba');
  clay(g, poly(-58, -54, -12, -54, -34, 6, -84, 6), '#d9a066', -54, 6, 3); for (let i = 1; i < 5; i++) line(g, '#a9714b', 4, (q) => { q.moveTo(-60 - i * 5, -54 + i * 12); q.lineTo(-14 - i * 4.4, -54 + i * 12); });
}

// ---- Prinsesseslottet, åbnet som et dukkehus ----
const SL = (w: number, h: number) => { const a = w * 0.125, b = w * 0.625, G0 = h * ENV_GROUND.slot; return { a, b, G0, o: G0 - 451, top: G0 - 296, tower: w * 0.695, throne: a + (b - a) * 0.52, table: a + 128, fx: WATER.slot(w, h)[0][0], fy: WATER.slot(w, h)[0][1] }; };
function spire(g: G, x: number, y: number, r: number, hh: number, c: string) {
  clay(g, path((p) => { p.moveTo(x - r, y); p.quadraticCurveTo(x - r * 0.38, y - hh * 0.4, x, y - hh); p.quadraticCurveTo(x + r * 0.38, y - hh * 0.4, x + r, y); p.quadraticCurveTo(x, y + r * 0.28, x - r, y); }), c, y - hh, y + r * 0.15, 5);
  if (snow) { const c0 = (k: number, col: string, d: number) => fill(g, path((p) => { const Y = y - hh * (1 - k), X = r * k * 0.8; p.moveTo(x, y - hh); p.quadraticCurveTo(x - X * 0.35, y - hh * 0.62, x - X, Y + d); for (let i = 0; i < 5; i++) p.quadraticCurveTo(x - X + (i + 0.5) * X * 0.4, Y + d + (i % 2 ? 20 : 9) * (r / 60), x - X + (i + 1) * X * 0.4, Y + d); p.quadraticCurveTo(x + X * 0.35, y - hh * 0.62, x, y - hh); }), col); c0(0.62, '#bccdea', 4); c0(0.62, '#f9fcff', 0); }
  g.save(); g.globalAlpha = snow ? 0.08 : 0.22; for (const k of [0.3, 0.52, 0.74]) { const yy = y - hh * (1 - k), ww = r * k * 0.86; line(g, dark(c, 0.5), 3, (q) => { q.moveTo(x - ww, yy); q.quadraticCurveTo(x, yy + ww * 0.3, x + ww, yy); }); } g.restore(); clay(g, circle(x, y - hh, 7), '#ffcb3a', y - hh - 7, y - hh + 7, 2);
}
/** Murkrone med tinder. */
function crenel(g: G, x0: number, x1: number, y: number, c: string, s = 1) { const n = Math.max(2, Math.round((x1 - x0) / (34 * s))), k = (x1 - x0) / n; for (let i = 0; i < n; i++) clay(g, box(x0 + i * k + k * 0.16, y - 20 * s, k * 0.68, 28 * s, 5 * s), c, y - 20 * s, y + 8 * s, 2 * s); clay(g, box(x0 - 6 * s, y, x1 - x0 + 12 * s, 16 * s, 7 * s), light(c, 0.3), y, y + 16 * s, 3 * s); drys(g, 9 * s, (q) => { for (let i = 0; i < n; i++) { q.moveTo(x0 + i * k + k * 0.24, y - 20 * s); q.lineTo(x0 + i * k + k * 0.76, y - 20 * s); q.moveTo(x0 + i * k + k * 0.9, y); q.lineTo(x0 + i * k + k * 1.1, y); } }); }
export function bricks(g: G, p: Path2D, x0: number, x1: number, y0: number, y1: number, c: string, n: number, seed: number) { const r = seeded(seed); g.save(); g.clip(p); g.globalAlpha = 0.5; for (let i = 0; i < n; i++) { const y = y0 + Math.floor(r() * ((y1 - y0) / 20)) * 20, x = x0 + r() * (x1 - x0); fill(g, box(x, y, 24 + r() * 10, 12, 5), i % 2 ? dark(c, 0.09) : light(c, 0.5)); } g.restore(); }
export const arch = (x: number, y: number, w: number, h: number) => path((p) => { p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h + w / 2); p.arc(x, y - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, y); p.closePath(); });
export function archWin(g: G, x: number, y: number, w: number, h: number, frame = '#fff6e6') { clay(g, arch(x, y + 5, w + 14, h + 12), frame, y - h, y + 6, 3); pane(g, arch(x, y, w, h), x, y - h * 0.5, h * 0.5, () => line(g, frame, 4, (q) => { q.moveTo(x, y); q.lineTo(x, y - h); q.moveTo(x - w / 2, y - h * 0.48); q.lineTo(x + w / 2, y - h * 0.48); })); clay(g, box(x - w / 2 - 12, y, w + 24, 11, 5), frame, y, y + 11, 2); drys(g, 6, (q) => { q.moveTo(x - w / 2 - 8, y - 1); q.lineTo(x + w / 2 + 8, y - 1); }); }
export function rose(g: G, x: number, y: number, r: number, c: string) { clay(g, circle(x, y, r), c, y - r, y + r, r * 0.22); line(g, dark(c, 0.25), Math.max(1.6, r * 0.16), (q) => { q.arc(x, y, r * 0.55, 0.4, 3.6); q.moveTo(x + r * 0.2, y); q.arc(x, y, r * 0.24, 0, 4); }); }
/** Rosenbusk; roserne ligger som perler i løvet. */
export function roseBush(g: G, x: number, y: number, rx: number, ry: number, cs: string[], seed: number, n = 9) { shadow(g, x + 6, y + ry * 0.9, rx * 1.1, 0.2); crown(g, x, y, rx, ry, '#5fb56a', seed, 4); const r = seeded(seed + 40); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(), k = 0.35 + r() * 0.42; rose(g, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, 7.5 + r() * 3, cs[i % cs.length]); } }
export function throne(g: G) {
  // Himmel over tronen
  clay(g, path((p) => { p.moveTo(-88, -214); p.quadraticCurveTo(-70, -120, -96, -8); p.lineTo(-56, -8); p.quadraticCurveTo(-46, -130, -40, -214); p.closePath(); }), '#9b6bdf', -214, -8, 5); at(g, 0, 0, 1, () => clay(g, path((p) => { p.moveTo(-88, -214); p.quadraticCurveTo(-70, -120, -96, -8); p.lineTo(-56, -8); p.quadraticCurveTo(-46, -130, -40, -214); p.closePath(); }), '#9b6bdf', -214, -8, 5), true);
  fill(g, box(-52, -214, 104, 206, 0), 'rgba(110,70,170,.22)'); for (let i = 0; i < 6; i++) clay(g, path((p) => { const x = -96 + i * 32; p.moveTo(x, -226); p.lineTo(x + 32, -226); p.lineTo(x + 32, -196); p.quadraticCurveTo(x + 16, -174, x, -196); p.closePath(); }), i % 2 ? '#b48aec' : '#9b6bdf', -226, -182, 3); clay(g, box(-102, -238, 204, 17, 8), '#ffcb3a', -238, -221, 3); clay(g, circle(0, -240, 13), '#ff8fba', -253, -227, 3);
  for (const [k, y] of [[98, 0], [76, -15]]) clay(g, box(-k, y - 1, k * 2, 18, 7), '#fff6e6', y - 1, y + 17, 3);
  clay(g, path((p) => { p.moveTo(-44, -16); p.lineTo(-46, -124); p.bezierCurveTo(-44, -160, -18, -150, 0, -176); p.bezierCurveTo(18, -150, 44, -160, 46, -124); p.lineTo(44, -16); p.closePath(); }), '#ffcb3a', -176, -16, 5); clay(g, path((p) => { p.moveTo(-31, -60); p.lineTo(-32, -118); p.quadraticCurveTo(0, -156, 32, -118); p.lineTo(31, -60); p.closePath(); }), '#ff7fae', -146, -60, 4); for (const [x, y] of [[-14, -112], [14, -112], [0, -90]]) fill(g, circle(x, y, 3.5), '#ffd2e2');
  clay(g, box(-40, -66, 80, 26, 11), '#ff7fae', -66, -40, 4); for (const d of [-1, 1]) { clay(g, box(d * 46 - 9, -84, 18, 70, 8), '#f2b52c', -84, -14, 3); clay(g, circle(d * 46, -86, 12), '#ffcb3a', -98, -74, 3); } clay(g, box(-40, -42, 80, 27, 5), '#f2b52c', -42, -15, 3); clay(g, circle(0, -178, 10), '#ff6258', -188, -168, 3);
}
export function banquet(g: G) {
  shadow(g, 0, 4, 128, 0.24); for (const x of [-92, 92]) clay(g, box(x - 7, -40, 14, 42, 5), '#a9714b', -40, 2, 2);
  clay(g, path((p) => { p.moveTo(-110, -70); p.lineTo(110, -70); p.lineTo(114, -30); for (let i = 0; i < 6; i++) p.quadraticCurveTo(114 - i * 38 - 19, -8, 114 - (i + 1) * 38, -30); p.closePath(); }), '#ffffff', -70, -14, 3); for (let i = 0; i < 6; i++) fill(g, circle(-95 + i * 38, -34, 4.5), '#ff9fc0'); clay(g, box(-118, -80, 236, 17, 8), '#fff6e6', -80, -63, 3);
  // Lagkage
  clay(g, oval(0, -82, 52, 8), '#cfe6f7', -90, -74, 2); for (const [y, k, c, d] of [[-120, 41, '#ffd0df', '#ff8fba'], [-152, 29, '#fff6e6', '#ffb3cc'], [-178, 18, '#ffd0df', '#ff8fba']] as const) { clay(g, box(-k, y, k * 2, 36, 7), c, y, y + 36, 3); clay(g, path((p) => { p.moveTo(-k - 2, y + 2); p.lineTo(k + 2, y + 2); const n = Math.round(k / 7); let x = k + 2; const s = (2 * k + 4) / n; p.lineTo(x, y + 10); for (let i = 0; i < n; i++) { p.quadraticCurveTo(x - s / 2, y + (i % 2 ? 26 : 19), x - s, y + 10); x -= s; } p.closePath(); }), d, y, y + 22, 2); } clay(g, circle(0, -184, 9), '#f04a45', -193, -175, 2);
  for (const [x, c] of [[-84, '#7fd3f0'], [76, '#b48aec']] as const) { clay(g, path((p) => { p.moveTo(x - 13, -108); p.lineTo(x + 13, -108); p.quadraticCurveTo(x + 11, -90, x, -90); p.quadraticCurveTo(x - 11, -90, x - 13, -108); }), c, -108, -90, 2); line(g, c, 4, (q) => { q.moveTo(x, -92); q.lineTo(x, -82); q.moveTo(x - 8, -81); q.lineTo(x + 8, -81); }); } for (const [x, c] of [[-60, '#ffcb3a'], [54, '#7ecb74'], [98, '#ff9a3d']] as const) { clay(g, circle(x, -88, 9), c, -97, -79, 2); }
}
function stairs(g: G, x: number, y: number) { for (let i = 0; i < 7; i++) { const k = 7 - i; clay(g, box(x + i * 23, y - (i + 1) * 17, k * 23 + 60, 17 * (i + 1) + 2, [5, 0, 0, 0]), '#fff6e6', y - (i + 1) * 17, y - (i + 1) * 17 + 34, 0); fill(g, box(x + i * 23, y - (i + 1) * 17, 26, 7, 3), '#ff8fba'); line(g, 'rgba(120,80,140,.18)', 2.5, (q) => { q.moveTo(x + i * 23, y - i * 17); q.lineTo(x + i * 23, y - (i + 1) * 17 + 6); }); } }
function slot(g: G, w: number, h: number) {
  const { a, b, G0, o, top, tower, throne: tx, table, fx, fy } = SL(w, h), W = WATER.slot(w, h), M = '#ffdbe8', K = '#fff3ea', B = w * WIDE;
  sky(g, B, h * 0.56, ['#9fc4fb', '#dccffb', '#ffe2ea', '#fff0dc'], ['#3f3a7c', '#7a68ba', '#d8b0dc']); if (!night) glow(g, w * 0.84, h * 0.13, 380, '#fff4e0', 0.85);
  for (const [x, y, s] of [[0.87, 0.375, 0.55], [0.97, 0.1, 0.62], [0.05, 0.3, 0.6], [0.77, 0.06, 0.45], [1.18, 0.16, 0.66], [1.6, 0.24, 0.5], [1.94, 0.13, 0.62]]) puff(g, x * w, y * h, s, '#ffffff', '#e3cdee');
  land(g, B, h, h * 0.42, 22, 4.4, 1.4, '#c5dcd8'); rainbow(g, w, h, h * 0.47); land(g, B, h, h * 0.46, 14, 5.2, 3, '#a9dcae'); for (let i = 0; i < 29; i++) crown(g, w * (0.76 + i * 0.043), h * 0.475 + (i % 2) * 5, 24, 21, '#86c79a', i + 3, 3); for (let i = 0; i < 3; i++) crown(g, w * i * 0.05, h * 0.48, 30, 25, '#86c79a', i + 9, 3);
  // Bagtårne
  for (const [x, r, y0, hh, c] of [[a + (b - a) * 0.3, 38, 118 + o, 84, '#ff8fba'], [a + (b - a) * 0.74, 46, 116 + o, 88, '#9b8bea']] as const) { const p = box(x - r, y0, r * 2, top - y0 + 20, 6); clay(g, p, light(M, 0.1), y0, top + 20, 4); bricks(g, p, x - r, x + r, y0 + 30, top, M, 5, r); archWin(g, x, y0 + 44, 17, 30); spire(g, x, y0 + 4, r + 13, hh, c); }
  // Salen: bagvæg, paneler, vinduer
  fill(g, box(a - 24, top - 24, b - a + 48, G0 - top + 30, 10), 'rgba(110,70,140,.12)'); clay(g, box(a - 22, top - 22, b - a + 44, G0 - top + 26, 8), M, top - 22, G0, 5); crenel(g, a - 24, b + 20, top - 26, M);
  g.save(); g.clip(path((p) => p.rect(a, top, b - a, G0 - top))); wash(g, w, top, G0, '#d6b6ea', '#f7cfe2', '#ffe3e6'); g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = a + ((i + (j % 2) / 2) * (b - a)) / 8, y = top + 26 + j * 48; fill(g, blobs(x - 4, y, 4.5, x + 4, y, 4.5, x, y - 7, 4.5), '#fff0f6'); fill(g, circle(x, y - 2.5, 2.4), '#ffcfe0'); } g.globalAlpha = 1;
  g.fillStyle = lin(g, top, top + 70, 'rgba(110,60,140,.32)', 'rgba(110,60,140,0)'); g.fillRect(a, top, b - a, 70); fill(g, box(a, G0 - 64, b - a, 64, 0), '#fff0ea'); clay(g, box(a - 5, G0 - 70, b - a + 10, 11, 4), '#ffcb3a', G0 - 70, G0 - 59, 2); for (let x = a + 12; x < b - 20; x += 62) { line(g, 'rgba(190,130,160,.35)', 3, (q) => q.roundRect(x, G0 - 48, 50, 38, 6)); } g.restore();
  archWin(g, table - 52, G0 - 112, 46, 104); archWin(g, table + 48, G0 - 112, 46, 104); if (!bare) at(g, tx, G0 + 4, 1, () => throne(g));
  // Trappe og dør til tårnet
  stairs(g, b - 218, G0 + 3); const lx = b - 36, ly = G0 - 116; clay(g, arch(lx, ly, 62, 112), '#ffcb3a', ly - 112, ly, 3); fill(g, arch(lx, ly, 48, 104), '#7a5aa6'); g.save(); g.clip(arch(lx, ly, 48, 104)); fill(g, box(lx - 24, ly - 104, 14, 104, 0), 'rgba(255,255,255,.12)'); g.restore(); fill(g, circle(lx - 14, ly - 46, 4), '#ffcb3a'); lit(g, () => { fill(g, arch(lx, ly, 48, 104), '#ffcf7a'); glow(g, lx, ly - 50, 110, '#ffc861', 0.5); });
  { const mx = b - 58; clay(g, arch(mx, G0 + 2, 46, 62), '#ffcb3a', G0 - 60, G0, 2); fill(g, arch(mx, G0 + 2, 34, 54), '#8a63b8'); fill(g, circle(mx + 9, G0 - 22, 3), '#ffcb3a'); }
  line(g, '#ffcb3a', 6, (q) => { q.moveTo(b - 224, G0 - 62); q.lineTo(b - 66, G0 - 180); }); for (let i = 0; i < 7; i++) line(g, '#ffcb3a', 4, (q) => { q.moveTo(b - 214 + i * 23, G0 - 14 - i * 17); q.lineTo(b - 214 + i * 23, G0 - 68 - i * 17); });
  // Lysekrone
  const cx = table - 2, cy = top + 62; line(g, '#e0a52a', 4, (q) => { q.moveTo(cx, top); q.lineTo(cx, cy); }); line(g, '#ffcb3a', 7, (q) => { q.moveTo(cx - 48, cy - 6); q.quadraticCurveTo(cx - 40, cy + 20, cx, cy + 18); q.quadraticCurveTo(cx + 40, cy + 20, cx + 48, cy - 6); }); clay(g, circle(cx, cy + 14, 10), '#ff8fba', cy + 4, cy + 24, 2);
  for (const d of [-48, -17, 17, 48]) { const y = cy - (Math.abs(d) > 30 ? 8 : -12); clay(g, box(cx + d - 5, y - 18, 10, 18, 3), '#fff6e6', y - 18, y, 1); fill(g, oval(cx + d, y - 25, 4, 8), '#ffc861'); lit(g, () => { glow(g, cx + d, y - 24, 90, '#ffc861', 0.42); fill(g, oval(cx + d, y - 25, 4.5, 9), '#fff6c8'); }); }
  lit(g, () => { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,214,140,.75)'; g.fillRect(a, top, b - a, G0 - 208 - top); g.fillRect(a + 20, G0 - 208, b - a - 20, 208); g.fillStyle = lin(g, G0, G0 + 130, 'rgba(255,214,140,.75)', 'rgba(255,214,140,0)'); g.fill(poly(a + 20, G0, b, G0, b + 80, G0 + 130, a - 70, G0 + 130)); });
  // Gulvet: gård i brosten, sal i skaktern
  const L = land(g, B, h, G0, 0, 1, 0, '#9ed98e', '#7cc472'); const fl = path((p) => { p.moveTo(a - 22, G0); p.lineTo(b + 60, G0); p.lineTo(b + 96, h * 0.8); p.quadraticCurveTo(b + 100, h * 0.84, b + 60, h * 0.845); p.lineTo(a - 116, h * 0.845); p.quadraticCurveTo(a - 150, h * 0.84, a - 140, h * 0.8); p.closePath(); });
  g.save(); g.translate(0, 26); fill(g, fl, 'rgba(60,40,90,.16)'); g.translate(0, -8); fill(g, fl, '#d9b7d4'); g.restore(); fill(g, fl, '#fff3ee'); g.save(); g.clip(fl);
  const vx = (a + b) / 2, rows = [0, 0.09, 0.2, 0.34, 0.51, 0.73, 1.02].map((k) => G0 + k * (h * 0.845 - G0)); for (let j = 0; j < 6; j++) for (let i = -9; i < 10; i++) if ((i + j) & 1) { const X = (n: number, y: number) => vx + n * 66 * (1 + (y - G0) / 640); fill(g, poly(X(i, rows[j]), rows[j], X(i + 1, rows[j]), rows[j], X(i + 1, rows[j + 1]), rows[j + 1], X(i, rows[j + 1]), rows[j + 1]), '#f3cfe4'); }
  g.fillStyle = lin(g, G0, G0 + 50, 'rgba(120,70,150,.26)', 'rgba(120,70,150,0)'); g.fillRect(0, G0, w, 50); g.restore(); line(g, 'rgba(255,255,255,.8)', 4, (q) => { q.moveTo(a - 138, h * 0.82); q.quadraticCurveTo(a - 138, h * 0.841, a - 108, h * 0.842); q.lineTo(b + 60, h * 0.842); });
  // Løber fra tronen
  const run = (k: number) => path((p) => { p.moveTo(tx - 48 - k, G0 + 16); p.lineTo(tx + 48 + k, G0 + 16); p.bezierCurveTo(tx + 60 + k, h * 0.68, tx + 80 + k, h * 0.76, tx + 86 + k, h * 0.875); p.lineTo(tx - 86 - k, h * 0.875); p.bezierCurveTo(tx - 80 - k, h * 0.76, tx - 60 - k, h * 0.68, tx - 48 - k, G0 + 16); }); fill(g, run(7), '#ffcb3a'); g.fillStyle = lin(g, G0, h * 0.875, '#e0527e', '#ff7fa6'); g.fill(run(0)); at(g, tx, G0 + 4, 1, () => { clay(g, box(-98, -1, 196, 18, 7), '#fff6e6', -1, 17, 3); });
  lit(g, () => glow(g, (a + b) / 2, G0 + 60, 330, '#ffc861', 0.3, 0.42)); if (!bare) at(g, table, G0 + 42, 1, () => banquet(g));
  if (seen(w * 0.9, B)) castlePath(g, w, h);
  // Brosten rundt om springvandet
  g.save(); g.clip(L); const R = seeded(12), cob = oval(fx, fy, W[0][2] + 74, W[0][3] + 56); fill(g, cob, cold('#e9dfee', 0.5)); g.clip(cob); for (let i = 0; i < 90; i++) { const an = R() * TAU, k = Math.sqrt(R()); fill(g, oval(fx + Math.cos(an) * (W[0][2] + 70) * k, fy + Math.sin(an) * (W[0][3] + 52) * k, 13, 7), i % 2 ? '#dccfe4' : '#f7f0f8'); } g.restore();
  // Hovedtårnet med balkon
  const T = box(tower - 74, 184 + o, 148, G0 - 158 - o, 8); shadow(g, tower + 14, G0 + 26, 112, 0.28); clay(g, T, M, 184 + o, G0 + 26, 6); bricks(g, T, tower - 74, tower + 60, 200, G0, M, 16, 7); clay(g, box(tower - 48, 108 + o, 96, 84, 6), light(M, 0.15), 108 + o, 192 + o, 5); archWin(g, tower, 168 + o, 24, 40); spire(g, tower, 112 + o, 66, 78, '#ff8fba'); crenel(g, tower - 80, tower + 80, 186 + o, M);
  clay(g, arch(tower, G0 + 26, 82, 118), '#fff6e6', G0 - 92, G0 + 26, 4); if (bare) { fill(g, arch(tower, G0 + 26, 66, 108), '#4a3868'); g.save(); g.clip(arch(tower, G0 + 26, 66, 108)); fill(g, poly(tower - 40, G0 + 30, tower - 22, G0 + 4, tower + 22, G0 + 4, tower + 40, G0 + 30), '#8a6fae'); g.fillStyle = lin(g, G0 - 82, G0, 'rgba(255,214,140,.0)', 'rgba(255,214,140,.34)'); g.fillRect(tower - 40, G0 - 82, 80, 86); g.restore(); } else { clay(g, arch(tower, G0 + 26, 66, 108), '#a9714b', G0 - 82, G0 + 26, 3); line(g, 'rgba(90,50,40,.35)', 3, (q) => { q.moveTo(tower, G0 - 80); q.lineTo(tower, G0 + 24); }); for (const d of [-9, 9]) fill(g, circle(tower + d, G0 - 26, 4.5), '#ffcb3a'); } for (const d of [-60, 60]) lantern(g, tower + d, G0 - 74, 0.8);
  const by = ledgeY.slot(h); archWin(g, tower, by, 52, 84); for (const d of [-60, 60]) clay(g, path((p) => { p.moveTo(tower + d - 9, by + 12); p.lineTo(tower + d + 9, by + 12); p.quadraticCurveTo(tower + d * 0.95, by + 30, tower + d * 0.86, by + 42); p.closePath(); }), K, by + 12, by + 42, 2);
  clay(g, box(tower - 94, by, 188, 18, 8), K, by, by + 18, 4); drys(g, 9, (q) => { q.moveTo(tower - 88, by); q.lineTo(tower + 88, by); }); for (const d of [-86, 86]) { clay(g, box(tower + d - 7, by - 34, 14, 38, 5), K, by - 34, by + 4, 2); clay(g, circle(tower + d, by - 40, 9), '#ffcb3a', by - 49, by - 31, 2); }
  // Roser op ad tårnet
  line(g, '#5a9a5c', 6, (q) => { q.moveTo(tower + 70, G0 + 22); q.bezierCurveTo(tower + 40, G0 - 50, tower + 92, G0 - 90, tower + 60, by + 26); }); const RR = seeded(5); for (let i = 0; i < 16; i++) { const k = i / 15, x = tower + 66 + Math.sin(k * 6) * 14 - k * 4, y = G0 + 14 - k * (G0 - by - 20); fill(g, oval(x + (RR() - 0.5) * 30, y + (RR() - 0.5) * 12, 11, 7, RR() * 3), i % 2 ? '#5fb56a' : '#7fcb7c'); if (i % 2) rose(g, x + (RR() - 0.5) * 16, y, 8, ['#ff6f9c', '#ff9fc0', '#fff0f3'][i % 3]); }
  // Lille tårn til venstre
  { const x = a - 20, p = box(x - 38, 236 + o, 76, G0 - 210 - o, 7); shadow(g, x + 8, G0 + 24, 60, 0.24); clay(g, p, M, 236 + o, G0 + 26, 5); bricks(g, p, x - 38, x + 30, 260 + o, G0, M, 7, 3); archWin(g, x, 312 + o, 24, 42); archWin(g, x, 410 + o, 24, 42); crenel(g, x - 42, x + 42, 240 + o, M, 0.8); spire(g, x, 228 + o, 42, 66, '#9b8bea'); }
  tufts(g, B, G0 + 20, h - 8, '#82cc74', 150, 3, (x, y) => isWater('slot', x, y, w, h) || isWater('slot', x - 30, y, w, h) || isWater('slot', x + 30, y, w, h) || (x > a - 160 && x < b + 120 && y < h * 0.9) || ((x - fx) / 260) ** 2 + ((y - fy) / 110) ** 2 < 1);
  sprinkle(g, B, h * 0.88, h - 14, ['#ffffff', '#ff9fc0', '#d9b8ff', '#ffe066'], 56, 4, (x, y) => isWater('slot', x + 20, y, w, h) || isWater('slot', x - 20, y, w, h)); roseBush(g, w * 0.955, G0 + 34, 62, 46, ['#ff6f9c', '#ff9fc0', '#fff0f3'], 2, 11); roseBush(g, w * 0.825, G0 + 14, 46, 34, ['#ffd86b', '#fff0f3', '#ffb37a'], 6, 8); roseBush(g, w * 0.02, G0 + 40, 46, 38, ['#ff6f9c', '#fff0f3'], 8, 8);
  // Springvandet; strålerne er levende
  if (!bare) fountain(g, W[0], '#f3e7f5', '#8fdcf2', '#5cbbe8');
  if (seen(w * 0.98, B)) castleGarden(g, w, h, M, K);
}
/** Stien fra slottet over broen til klokkerne. */
function castlePath(g: G, w: number, h: number) {
  const mx = w * MOAT.x, by = h * MOAT.bro, P1 = cold('#e6d2e4', 0.6), P2 = cold('#fbeef4', 0.8);
  for (const [k, c] of [[8, P1], [0, P2]] as const) line(g, c, 64 + k * 2, (q) => { q.moveTo(w * 0.99, h * 0.79); q.bezierCurveTo(w * 1.16, h * 0.8, w * 1.2, by + 6, mx - 70, by + 6); q.moveTo(mx + 80, by + 6); q.bezierCurveTo(w * 1.68, by + 4, w * 1.7, h * 0.72, w * 1.82, h * 0.7); q.quadraticCurveTo(w * 1.94, h * 0.69, w * 2.04, h * 0.72); });
}
/** Slottets anden skærm: rosenhave, voldgrav med porttårn og klokketårn. */
function castleGarden(g: G, w: number, h: number, M: string, K: string) {
  const G0 = h * ENV_GROUND.slot, mx = w * MOAT.x, by = h * MOAT.bro;
  // Voldgraven løber ned mod os
  const edge = (k: number) => path((p) => { const n = 12; for (let i = 0; i <= n; i++) { const y = G0 + 6 + ((h + 20 - G0) * i) / n, X = mx - MOAT.half(y, h) - k + Math.sin(i * 1.7) * 5; if (i) p.lineTo(X, y); else p.moveTo(X, y); } for (let i = n; i >= 0; i--) { const y = G0 + 6 + ((h + 20 - G0) * i) / n; p.lineTo(mx + MOAT.half(y, h) + k + Math.sin(i * 1.3 + 2) * 5, y); } p.closePath(); });
  fill(g, edge(20), alpha('#5a3f78', 0.16)); clay(g, edge(15), cold('#e9dcf0', 0.6), G0, h, 5); const wt = edge(0); fill(g, wt, '#3f8fc4'); g.save(); g.clip(wt); g.translate(0, 9); g.fillStyle = lin(g, G0, h, '#8fdcf2', '#4fb0e4', '#58bdec'); g.fill(wt); g.translate(0, -9); g.globalAlpha = 0.4; for (let i = 0; i < 9; i++) { const y = G0 + 26 + i * 42, q = MOAT.half(y, h); fill(g, oval(mx + Math.sin(i * 2.2) * q * 0.4, y, q * 0.34, 4), '#ffffff'); } g.restore();
  clay(g, box(mx - 78, G0 - 22, 156, 42, [12, 12, 4, 4]), cold('#e9dcf0', 0.3), G0 - 22, G0 + 20, 4); fill(g, path((p) => { p.moveTo(mx - 46, G0 + 20); p.quadraticCurveTo(mx - 44, G0 - 10, mx, G0 - 10); p.quadraticCurveTo(mx + 44, G0 - 10, mx + 46, G0 + 20); p.closePath(); }), '#4a6f9e'); drys(g, 10, (q) => { q.moveTo(mx - 72, G0 - 22); q.lineTo(mx + 72, G0 - 22); });
  // Porttårnet med kæde til broen
  ob(g, mx - 168, by + 4, 1, [-90, -300, 90, 30], (q) => { shadow(q, 8, 2, 92, 0.26); const T = box(-58, -196, 116, 200, 8); clay(q, T, M, -196, 4, 6); bricks(q, T, -58, 46, -180, 0, M, 13, 21); clay(q, arch(0, 4, 74, 128), '#fff6e6', -124, 4, 4); fill(q, arch(0, 4, 56, 116), '#6a4f94'); lit(q, () => { fill(q, arch(0, 4, 56, 116), '#ffcf7a'); glow(q, 0, -50, 120, '#ffc861', 0.45); }); archWin(q, 0, -138, 20, 32); crenel(q, -64, 64, -200, M); spire(q, 0, -206, 50, 78, '#9b8bea'); clay(q, box(48, -186, 26, 16, 6), '#8d7bb5', -186, -170, 3); fill(q, circle(66, -178, 5), '#5a4a7a'); }, 11);
  // Klokketårnet; klokkerne og rebene er levende
  ob(g, w * 1.69, G0 + 34, 1, [-140, -400, 140, 36], (q) => { shadow(q, 10, 2, 120, 0.26); const T = box(-58, -166, 116, 170, 6); clay(q, T, M, -166, 4, 6); bricks(q, T, -58, 46, -150, 0, M, 12, 33); clay(q, arch(0, 4, 62, 98), '#fff6e6', -94, 4, 4); clay(q, arch(0, 4, 48, 88), '#a9714b', -84, 4, 3); fill(q, circle(13, -36, 4), '#ffcb3a');
    fill(q, box(-104, -268, 208, 96, 4), '#8a72b4'); q.fillStyle = lin(q, -268, -180, 'rgba(60,40,100,.4)', 'rgba(60,40,100,0)'); q.fillRect(-104, -268, 208, 60); lit(q, () => { q.save(); q.clip(box(-104, -268, 208, 96, 4)); glow(q, 0, -210, 140, '#ffc861', 0.6); q.restore(); }); for (const x of [-104, -36, 36, 104]) clay(q, box(x - 8, -270, 16, 102, 5), K, -270, -168, 3);
    clay(q, box(-122, -178, 244, 20, 8), K, -178, -158, 4); clay(q, box(-120, -284, 240, 20, 8), K, -284, -264, 4); spire(q, 0, -282, 122, 100, '#ff8fba'); }, 13);
  roseBush(g, w * 1.12, G0 + 26, 58, 42, ['#ff6f9c', '#ff9fc0', '#fff0f3'], 12, 10); roseBush(g, w * 1.2, G0 + 16, 42, 32, ['#ffd86b', '#fff0f3', '#ffb37a'], 16, 7); roseBush(g, w * 1.61, G0 + 20, 50, 36, ['#ff9fc0', '#fff0f3'], 22, 8); roseBush(g, w * 1.95, G0 + 26, 54, 40, ['#b48aec', '#ff9fc0', '#fff0f3'], 26, 9);
  for (const [x, y] of [[1.045, 0.7], [1.58, 0.76]]) ob(g, w * x, h * y, 1, [-60, -176, 60, 12], (q) => { shadow(q, 0, 0, 44, 0.2); clay(q, box(-7, -34, 14, 36, 4), '#a9714b', -34, 2, 2); clay(q, box(-26, -30, 52, 32, [6, 6, 12, 12]), '#e0a5c0', -30, 2, 3); clay(q, circle(0, -62, 36), cold('#6cbf78', 0.2), -98, -26, 5); clay(q, circle(0, -120, 25), cold('#7bcd84', 0.3), -145, -95, 4); clay(q, circle(0, -156, 13), '#ffcb3a', -169, -143, 3); }, 9);
}
const ledgeY = { slot: (h: number) => h * ENV_GROUND.slot - 150 };
export function fountain(g: G, [x, y, rx, ry]: [number, number, number, number], stone: string, top: string, low: string) {
  shadow(g, x + 10, y + 30, rx * 1.2, 0.26); clay(g, path((p) => { p.moveTo(x - rx - 18, y); p.lineTo(x - rx - 12, y + 24); p.bezierCurveTo(x - rx * 0.7, y + ry + 46, x + rx * 0.7, y + ry + 46, x + rx + 12, y + 24); p.lineTo(x + rx + 18, y); p.closePath(); }), dark(stone, 0.08), y, y + ry + 34, 5);
  clay(g, oval(x, y, rx + 20, ry + 14), stone, y - ry - 14, y + ry + 14, 5); fill(g, oval(x, y, rx, ry), dark(low, 0.3)); g.save(); g.clip(oval(x, y, rx, ry)); g.fillStyle = lin(g, y - ry, y + ry, top, low); g.fill(oval(x, y + 8, rx, ry)); g.globalAlpha = 0.4; fill(g, oval(x - rx * 0.1, y + ry * 0.4, rx * 0.6, ry * 0.28), light(top, 0.6)); g.restore();
  const b = y - ry * 0.35; fill(g, oval(x, b + 4, 44, 11), 'rgba(255,255,255,.5)'); clay(g, path((p) => { p.moveTo(x - 24, b + 4); p.quadraticCurveTo(x - 8, b - 16, x - 10, b - 52); p.lineTo(x + 10, b - 52); p.quadraticCurveTo(x + 8, b - 16, x + 24, b + 4); p.quadraticCurveTo(x, b + 12, x - 24, b + 4); }), stone, b - 52, b + 8, 3); clay(g, path((p) => { p.moveTo(x - 56, b - 66); p.bezierCurveTo(x - 46, b - 38, x + 46, b - 38, x + 56, b - 66); p.closePath(); }), stone, b - 66, b - 44, 3); clay(g, oval(x, b - 66, 56, 11), light(top, 0.2), b - 77, b - 55, 2); clay(g, box(x - 7, b - 108, 14, 42, 6), stone, b - 108, b - 66, 2); clay(g, circle(x, b - 112, 13), '#ffcb3a', b - 125, b - 99, 3);
}

// ---- Isslottet ----
const IS = (w: number, h: number) => ({ G0: h * ENV_GROUND.is, px: w * 0.32, top: [w * 0.875, h * ENV_GROUND.is - 118] as const });
/** Bjergtinde med lys side, skyggeside og sne på toppen. */
function peak(g: G, x: number, y: number, w: number, h: number, c: string) {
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
function iceLantern(g: G, x: number, y: number, s = 1) { at(g, x, y, s, () => { shadow(g, 2, 2, 28, 0.18); clay(g, box(-19, -38, 38, 40, 9), '#bfeaf8', -38, 2, 4); fill(g, box(-9, -28, 18, 24, 7), '#fff3c9'); lit(g, () => { glow(g, 0, -18, 95, '#ffd27a', 0.6); fill(g, box(-9, -28, 18, 24, 7), '#fff7d0'); }); }); }
function palace(g: G) {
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
/** Rutsjebanen er hugget i en snebanke: kurven er rendens bund. */
export const slideCurve = (q: CanvasPath, x: number, y: number, ex: number, ey: number) => { const d = ey - y; q.bezierCurveTo(x - 62, y, x - 74, y + d * 0.38, x - 112, y + d * 0.66); q.bezierCurveTo(x - 142, ey - d * 0.1, ex + 70, ey, ex, ey - 2); };
export function slide(g: G, x: number, y: number, ex: number, ey: number, by: number) {
  const x0 = x - 40, run = (dy: number) => path((p) => { p.moveTo(x + 40, y + dy); p.lineTo(x0, y + dy); slideCurve(p, x0, y + dy, ex, ey + dy); });
  shadow(g, x - 10, by + 40, 210, 0.2); const m = path((p) => { p.moveTo(x + 92, y + 4); p.lineTo(x0, y + 4); slideCurve(p, x0, y + 4, ex, ey + 4); p.quadraticCurveTo(ex + 40, ey + 30, x - 60, by + 52); p.quadraticCurveTo(x + 70, by + 58, x + 156, by + 30); p.bezierCurveTo(x + 110, by - 20, x + 104, y + 70, x + 92, y + 4); }); clay(g, m, '#e6f0ff', y, by + 50, 7);
  g.save(); g.clip(m); for (const [bx, yy, s, c] of [[x - 16, by + 40, 1.1, '#a9dcf6'], [x + 24, by + 44, 1.5, '#bdb4f4'], [x + 62, by + 40, 1, '#a9dcf6']] as const) crystal(g, bx, yy, 34 * s, 74 * s, c); g.restore(); mound(g, x + 10, by + 54, 82, 24);
  // Stige bagpå
  for (const dx of [96, 134]) line(g, '#a9714b', 9, (q) => { q.moveTo(x + dx - 16, y - 2); q.lineTo(x + dx + 18, by + 36); }); for (let i = 1; i < 7; i++) { const k = i / 7; line(g, '#d09a62', 9, (q) => { q.moveTo(x + 80 + 34 * k, y + (by + 36 - y) * k); q.lineTo(x + 118 + 34 * k, y + (by + 36 - y) * k); }); }
  // Renden: bagkant, bund, blank stribe og forkant
  g.lineCap = 'round'; for (const [dy, c, ww] of [[-22, '#c3e6fa', 20], [-6, '#7cc6ee', 30], [-9, '#a5e0f8', 22], [-13, '#dcf6ff', 6], [10, '#f7fcff', 17]] as const) { g.strokeStyle = c; g.lineWidth = ww; g.stroke(run(dy)); }
  clay(g, box(x - 46, y - 8, 146, 20, 9), '#f7fbff', y - 8, y + 12, 4); for (const dx of [-38, 90]) crystal(g, x + dx, y - 4, 17, 56, '#f0b8e0');
}
function is(g: G, w: number, h: number) {
  const { G0, px, top } = IS(w, h), B = w * WIDE, W = WATER.is(w, h), lx = w * 0.62, ly = h * 0.76, lrx = w * 0.29, lry = h * 0.118, ice = path((p) => { p.ellipse(lx, ly, lrx, lry, 0, 0, TAU); });
  sky(g, B, h * 0.54, ['#7db8f5', '#b9dcff', '#ecd9f8', '#ffe6ee'], ['#2a3a78', '#4668ae', '#9fd0e8']); if (!night) glow(g, w * 0.62, h * 0.3, 420, '#fff3e6', 0.7);
  for (const [x, y, s] of [[0.445, 0.13, 0.6], [0.71, 0.29, 0.5], [1.3, 0.16, 0.6], [1.78, 0.24, 0.55]]) puff(g, x * w, y * h, s, '#ffffff', '#d5d6f5');
  for (const [x, y, ww, hh, c] of [[0.5, 0.55, 420, 250, '#cdd6f8'], [0.96, 0.55, 460, 270, '#cdd6f8'], [0.02, 0.55, 400, 220, '#cdd6f8'], [0.7, 0.57, 380, 210, '#b0c3f0'], [0.2, 0.57, 420, 190, '#b0c3f0'], [1.06, 0.58, 320, 170, '#b0c3f0'], [1.36, 0.55, 480, 290, '#cdd6f8'], [1.7, 0.55, 420, 230, '#cdd6f8'], [2.0, 0.56, 460, 270, '#cdd6f8'], [1.2, 0.58, 330, 180, '#b0c3f0'], [1.54, 0.58, 400, 190, '#b0c3f0'], [1.86, 0.58, 360, 170, '#b0c3f0']] as const) if (seen(x * w - ww / 2, x * w + ww / 2)) peak(g, x * w, y * h, ww, hh, c);
  rainbow(g, w, h, G0 - 20);
  land(g, B, h, G0 - 22, 12, 4.8, 1, '#dbe6fa', '#c5d6f5'); for (let i = 0; i < 26; i++) if (i < 9 || i % 5) snowPine(g, w * (0.5 + i * 0.058), G0 - 6 + (i % 3) * 5, 0.34 + (i % 2) * 0.1, '#7fb9bd'); for (let i = 0; i < 3; i++) snowPine(g, w * (0.02 + i * 0.05), G0 - 2, 0.4, '#7fb9bd');
  land(g, B, h, G0, 7, 4, 0.2, '#eef4ff', '#cbdaf6'); g.save(); g.globalAlpha = 0.6; for (const [x, y, rx, ry] of [[0.12, 0.9, 260, 60], [0.5, 0.64, 300, 40], [0.9, 0.95, 280, 56], [1.3, 0.92, 300, 60], [1.7, 0.66, 300, 44], [1.86, 0.93, 260, 50]]) glow(g, x * w, y * h, rx, '#ffffff', 0.9, ry / rx); g.restore();
  line(g, 'rgba(130,160,225,.22)', 5, (q) => { for (const [x, y, k] of [[0.06, 0.8, 150], [0.3, 0.93, 200], [0.74, 0.94, 220], [0.92, 0.72, 90], [0.44, 0.62, 80], [1.08, 0.9, 200], [1.4, 0.68, 120], [1.62, 0.93, 220], [1.84, 0.8, 150]]) { q.moveTo(x * w, y * h); q.quadraticCurveTo(x * w + k * 0.5, y * h - 16, x * w + k, y * h - 2); } });
  snowPine(g, w * 0.525, G0 + 26, 0.95); snowPine(g, w * 0.59, G0 + 12, 0.7); snowPine(g, w * 0.975, G0 + 22, 1.05); at(g, px, G0 + 26, 1, () => palace(g));
  // Isflager som trædesten ned mod søen
  for (const [dx, y, k] of [[0, 0.603, 44], [26, 0.65, 47], [10, 0.7, 50]]) { fill(g, oval(px + dx, h * y + 5, k, k * 0.32), 'rgba(110,140,220,.3)'); clay(g, oval(px + dx, h * y, k, k * 0.32), '#cfeefb', h * y - k * 0.32, h * y + k * 0.32, 4); }
  // Den frosne sø
  g.save(); g.translate(0, 7); line(g, 'rgba(100,130,210,.25)', 22, (q) => q.ellipse(lx, ly, lrx, lry, 0, 0, TAU)); g.restore(); line(g, '#ffffff', 22, (q) => q.ellipse(lx, ly, lrx, lry, 0, 0, TAU)); g.fillStyle = lin(g, ly - lry, ly + lry, '#d9f4ff', '#a5dcf6', '#bfe4fb'); g.fill(ice);
  g.save(); g.clip(ice); g.fillStyle = 'rgba(90,150,215,.28)'; g.fill(path((p) => { p.rect(0, 0, w, h); p.ellipse(lx, ly + 10, lrx, lry, 0, 0, TAU, true); })); for (const [x, k] of [[-0.62, 70], [-0.2, 34], [0.52, 90], [0.72, 30]]) { const X = lx + x * lrx; fill(g, poly(X, ly - lry, X + k, ly - lry, X + k - 90, ly + lry, X - 90, ly + lry), 'rgba(255,255,255,.3)'); }
  line(g, 'rgba(255,255,255,.75)', 3, (q) => { for (const [x, y, s] of [[-0.7, 0.1, 1], [0.66, 0.36, 0.9], [-0.42, 0.62, 0.8], [0.4, -0.62, 0.7]]) { const X = lx + x * lrx, Y = ly + y * lry; q.moveTo(X - 50 * s, Y); q.lineTo(X, Y + 6 * s); q.lineTo(X + 40 * s, Y - 8 * s); q.moveTo(X, Y + 6 * s); q.lineTo(X + 14 * s, Y + 22 * s); } }); g.restore();
  // Vågen
  pond(g, W, '#eefaff', '#4fb0e6', '#2f86cf', 12); for (const [x, y, rx] of [[0.565, 0.747, 22], [0.7, 0.767, 26]]) { fill(g, oval(x * w, y * h + 4, rx, rx * 0.4), 'rgba(20,70,140,.3)'); clay(g, oval(x * w, y * h, rx, rx * 0.4), '#f1fbff', y * h - rx * 0.4, y * h + rx * 0.4, 3); }
  if (!bare) slide(g, top[0], top[1], Math.min(w * 0.665, top[0] - 250), h * 0.67, G0 + 22);
  at(g, w * 0.1, h * 0.65, 1, () => igloo(g)); for (const [x, y] of [[px - 118, G0 + 66], [px + 118, G0 + 66], [px + 104, h * 0.685]]) iceLantern(g, x, y, 0.95);
  // Snebolde og kælk
  if (!bare) at(g, w * 0.235, h * 0.765, 1, () => { shadow(g, 0, 3, 54, 0.2); for (const [x, y] of [[-32, -14], [0, -14], [32, -14], [-16, -38], [16, -38], [0, -61]]) clay(g, circle(x, y, 17), '#f4f9ff', y - 17, y + 17, 4); });
  if (!bare) at(g, w * 0.925, h * 0.815, 1, () => { shadow(g, 0, 4, 78, 0.2); line(g, '#d9443f', 8, (q) => { q.moveTo(-70, -30); q.quadraticCurveTo(-88, -4, -58, 0); q.lineTo(70, 0); }); for (const x of [-38, 36]) line(g, '#a9714b', 8, (q) => { q.moveTo(x, -2); q.lineTo(x, -22); }); for (const y of [-38, -28]) clay(g, box(-64, y, 130, 12, 5), y < -30 ? '#ff7a70' : '#e2504e', y, y + 12, 2); line(g, '#8a5a3b', 4, (q) => { q.moveTo(-68, -30); q.quadraticCurveTo(-110, -40, -116, -8); }); });
  // Den anden skærm: en varm hytte, krystaller og en have af istapper
  at(g, w * 1.52, G0 + 26, 1, () => { snow = true; try { ob(g, 0, 0, 1, [-140, -214, 150, 40], (q) => cottage(q, '#e0a566', '#c9706a', '#5b8df0'), 15, false, true); } finally { snow = false; } }); for (const [x, y, s] of [[1.4, 24, 0.95], [1.645, 18, 0.8], [1.7, 34, 1.05], [2.0, 30, 1.1], [1.33, 8, 0.62]]) if (seen(x * w - 70, x * w + 70)) snowPine(g, w * x, G0 + y, s);
  for (const [x, y] of [[w * 1.6, G0 + 56], [w * 1.44, G0 + 58]]) iceLantern(g, x, y, 0.95); if (seen(w * 1.76, w * 1.92)) at(g, w * 1.84, G0 + 44, 1, () => { mound(g, 0, 8, 96, 40); crystal(g, -44, 0, 30, 88, '#bdb4f4', -0.14); crystal(g, 0, -4, 40, 134, '#9fdcf5', 0.02); crystal(g, 42, 0, 30, 96, '#f0b8e0', 0.16); mound(g, 6, 16, 104, 24); });
  const r = seeded(3); for (let i = 0; i < 92; i++) { const x = r() * B, y = G0 + 40 + r() * (h - G0 - 50); star(g, x, y, 2 + r() * 3.5, 'rgba(255,255,255,.95)'); }
}

// ---- Feskoven ----
const SK = (w: number, h: number) => { const G0 = h * ENV_GROUND.skov, tx = w * 0.3; return { G0, tx, ty: G0 + 34, fall: w * 0.865, cliff: h * 0.235, lip: w * 0.745, bal: G0 + 34 - 150, swing: w * 0.18 }; };
/** Træstammer i disen: jo længere væk, jo lysere. */
export function woods(g: G, w: number, y: number, c: string, n: number, seed: number, tw: number) {
  const r = seeded(seed); for (let i = 0; i < n; i++) { const x = ((i + 0.2 + r() * 0.6) * w) / n, k = tw * (0.7 + r() * 0.6); g.fillStyle = lin(g, 0, y, dark(c, 0.06), c); g.fill(path((p) => { p.moveTo(x - k, y + 10); p.quadraticCurveTo(x - k * 0.5, y - 40, x - k * 0.45, -10); p.lineTo(x + k * 0.45, -10); p.quadraticCurveTo(x + k * 0.5, y - 40, x + k, y + 10); p.closePath(); })); if (i % 2) line(g, c, k * 0.4, (q) => { q.moveTo(x, y * 0.42); q.quadraticCurveTo(x + k * 1.5, y * 0.3, x + k * 2.6, y * 0.04); }); }
  const q: number[] = []; for (let i = 0; i < n * 2.4; i++) q.push(((i + r()) * w) / (n * 2.4), 6 + r() * 34, 46 + r() * 30); fill(g, blobs(...q), dark(c, 0.03));
}
function round(g: G, x: number, y: number, r: number, frame = '#e0a566') { clay(g, circle(x, y, r + 7), frame, y - r - 7, y + r + 7, 3); pane(g, circle(x, y, r), x, y, r, () => line(g, frame, 4, (q) => { q.moveTo(x, y - r); q.lineTo(x, y + r); q.moveTo(x - r, y); q.lineTo(x + r, y); })); }
export function toadstool(g: G, x: number, y: number, s: number, c: string) { at(g, x, y, s, () => { shadow(g, 2, 2, 26, 0.2); clay(g, path((p) => { p.moveTo(-9, 2); p.quadraticCurveTo(-5, -16, -8, -30); p.lineTo(8, -30); p.quadraticCurveTo(5, -16, 9, 2); p.closePath(); }), '#fff3e0', -30, 2, 2); clay(g, path((p) => { p.moveTo(-28, -26); p.bezierCurveTo(-26, -62, 26, -62, 28, -26); p.quadraticCurveTo(0, -17, -28, -26); }), c, -54, -20, 3); for (const [a, b, r] of [[-13, -34, 4], [3, -43, 5], [15, -32, 3.5]]) fill(g, circle(a, b, r), 'rgba(255,250,240,.9)'); }); }
/** Svampehus med dør, vindue og skorsten. */
function shroom(g: G, c: string, door: string) {
  shadow(g, 10, 6, 112, 0.26); clay(g, box(48, -196, 24, 48, 5), '#c98a70', -196, -148, 3); clay(g, box(43, -202, 34, 12, 5), '#e0a58a', -202, -190, 2);
  clay(g, path((p) => { p.moveTo(-74, 2); p.bezierCurveTo(-52, -40, -62, -80, -54, -118); p.lineTo(54, -118); p.bezierCurveTo(62, -80, 52, -40, 74, 2); p.quadraticCurveTo(0, 20, -74, 2); }), '#fff0da', -118, 10, 6); g.save(); g.globalAlpha = 0.5; for (const x of [-42, 44]) line(g, '#e8c9a0', 3, (q) => { q.moveTo(x, -8); q.quadraticCurveTo(x * 0.9, -30, x * 0.95, -50); }); g.restore();
  clay(g, arch(-14, 9, 60, 88), '#e0a566', -79, 9, 3); clay(g, arch(-14, 9, 46, 80), door, -71, 9, 3); fill(g, circle(0, -26, 4), '#ffcb3a'); g.save(); g.translate(-14, -48); g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-18, -5, -7, -15, 0, -5); g.bezierCurveTo(7, -15, 18, -5, 0, 9); g.fillStyle = '#ffe7a0'; g.fill(); lit(g, () => { glow(g, 0, 0, 46, '#ffc861', 0.6); g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-18, -5, -7, -15, 0, -5); g.bezierCurveTo(7, -15, 18, -5, 0, 9); g.fillStyle = '#fff4b8'; g.fill(); }); g.restore(); round(g, 38, -56, 13);
  const cap = path((p) => { p.moveTo(-122, -104); p.bezierCurveTo(-118, -218, 118, -218, 122, -104); p.quadraticCurveTo(0, -72, -122, -104); }); fill(g, path((p) => { p.moveTo(-116, -104); p.quadraticCurveTo(0, -56, 116, -104); p.quadraticCurveTo(0, -120, -116, -104); }), '#f3d6b4'); clay(g, cap, c, -196, -86, 8); g.save(); g.clip(cap); for (const [x, y, r] of [[-72, -126, 16], [-28, -164, 19], [30, -134, 15], [72, -158, 13], [98, -116, 11], [-104, -106, 9], [4, -104, 9]]) { fill(g, oval(x, y + 2, r, r * 0.86), dark(c, 0.12)); fill(g, oval(x, y, r, r * 0.86), '#fff6e6'); } g.restore(); gloss(g, -60, -162, 26, 8, -0.7, 0.4);
}
function bigTree(g: G, bal: number) {
  shadow(g, 20, 6, 250, 0.3); const c = '#a87652';
  const T = path((p) => { p.moveTo(-214, 14); p.bezierCurveTo(-140, 4, -112, -34, -104, -120); p.bezierCurveTo(-98, -210, -120, -270, -196, -330); p.lineTo(-120, -350); p.bezierCurveTo(-70, -310, -40, -300, 0, -300); p.bezierCurveTo(50, -300, 80, -320, 130, -356); p.lineTo(204, -330); p.bezierCurveTo(130, -270, 98, -210, 104, -120); p.bezierCurveTo(110, -40, 146, 2, 224, 16); p.quadraticCurveTo(160, 30, 104, 16); p.quadraticCurveTo(60, 36, 20, 18); p.quadraticCurveTo(-60, 34, -112, 14); p.quadraticCurveTo(-160, 30, -214, 14); });
  clay(g, T, c, -340, 24, 9); g.save(); g.clip(T); const r = seeded(8); for (let i = 0; i < 30; i++) { const x = -110 + r() * 220, y = -300 + r() * 260, k = 22 + r() * 34; line(g, i % 3 ? 'rgba(90,50,40,.2)' : 'rgba(255,230,190,.28)', 4, (q) => { q.moveTo(x, y); q.bezierCurveTo(x + 8, y + k * 0.3, x - 8, y + k * 0.7, x + 3, y + k); }); } g.fillStyle = lin(g, -310, -170, 'rgba(60,40,70,.4)', 'rgba(60,40,70,0)'); g.fillRect(-230, -350, 460, 180); g.restore();
  // Dør med trin, lygter og runde vinduer
  clay(g, arch(-6, 14, 108, 158), '#e0a566', -144, 14, 5); clay(g, arch(-6, 14, 86, 144), '#ef7b6b', -130, 14, 4); g.save(); g.clip(arch(-6, 14, 86, 144)); for (const x of [-28, -6, 16]) line(g, 'rgba(120,30,40,.2)', 3, (q) => { q.moveTo(x, -140); q.lineTo(x, 14); }); g.restore(); fill(g, circle(24, -54, 6), '#ffcb3a'); round(g, -6, -88, 17); clay(g, oval(-6, 20, 74, 13), '#cfc6d8', 7, 33, 4); lantern(g, 66, -124, 0.9); lantern(g, -78, -124, 0.9);
  round(g, -54, -204, 21); round(g, 22, -232, 18); clay(g, box(-84, -176, 60, 14, 6), '#c98a55', -176, -162, 3); for (const [x, col] of [[-74, '#ff8fba'], [-58, '#ffcb3a'], [-42, '#ff8fba'], [-32, '#b48aec']] as const) bloom(g, x, -180, 9, col);
  // Balkon med rebstige
  const y = bal; clay(g, arch(100, y, 48, 76), '#e0a566', y - 76, y, 3); fill(g, arch(100, y, 36, 68), '#6b4a4a'); lit(g, () => { fill(g, arch(100, y, 36, 68), '#ffcf7a'); glow(g, 100, y - 34, 90, '#ffc861', 0.55); }); clay(g, path((p) => { p.moveTo(84, y + 14); p.lineTo(150, y + 14); p.lineTo(98, y + 58); p.closePath(); }), dark(c, 0.1), y + 14, y + 58, 3); clay(g, box(62, y, 148, 17, 7), '#d9a066', y, y + 17, 4); drys(g, 9, (q) => { q.moveTo(68, y); q.lineTo(204, y); });
  if (!bare) for (const x of [158, 190]) line(g, '#f0d9ae', 5, (q) => { q.moveTo(x, y + 14); q.quadraticCurveTo(x - 4, y + 80, x + 2, 4); }); if (!bare) for (let i = 0; i < 6; i++) line(g, '#c98a55', 8, (q) => { q.moveTo(155, y + 34 + i * 19); q.lineTo(192, y + 34 + i * 19); });
}
const SAG = 24, ropeY = (k: number, y0: number, y1: number, sag: number) => y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag;
function ropeBridge(g: G, x0: number, y0: number, x1: number, y1: number, sag: number) {
  const n = Math.round((x1 - x0) / 21), Y = (k: number, d = 0) => ropeY(k, y0, y1, sag) + d; line(g, '#d9b98a', 4, (q) => { for (let i = 0; i <= n; i++) q.lineTo(x0 + ((x1 - x0) * i) / n, Y(i / n, -44)); });
  for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k; if (i % 2 === 0) line(g, '#d9b98a', 3, (q) => { q.moveTo(x, Y(k, -44)); q.lineTo(x, Y(k)); }); }
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; at(g, x0 + (x1 - x0) * k, Y(k), 1, () => { g.rotate(Math.atan2(Y((i + 1) / n) - Y(i / n), (x1 - x0) / n)); clay(g, box(-9.5, -2, 19, 13, 4), cold(i % 3 ? '#d09a62' : '#c08850', 0.6, '#f9fcff'), -2, 11, 2); }); }
  for (const [x, y] of [[x0, y0], [x1, y1]]) { clay(g, box(x - 6, y - 56, 12, 62, 5), '#a9714b', y - 56, y + 6, 2); clay(g, circle(x, y - 60, 8), '#ffcb3a', y - 68, y - 52, 2); }
}
function cliffs(g: G, w: number, h: number) {
  const { fall, cliff: y, lip: x, G0 } = SK(w, h), b = h * 0.72, c = '#b3a8cc'; const p = path((q) => { q.moveTo(x + 6, y); q.bezierCurveTo(x - 16, y + 60, x + 22, y + 90, x + 4, G0 - 10); q.bezierCurveTo(x - 10, G0 + 50, x - 26, b - 30, x - 34, b); q.lineTo(w * 1.02, b + 2); q.bezierCurveTo(w * 1.12, b - 4, w * 1.24, b - 20, w * 1.285, G0 + 62); q.bezierCurveTo(w * 1.25, G0 - 40, w * 1.2, G0 - 100, w * 1.13, G0 - 110); q.bezierCurveTo(w * 1.1, y + 20, w * 1.07, y - 26, w * 1.0, y - 36); q.lineTo(fall + 60, y - 12); q.lineTo(fall - 56, y + 4); q.closePath(); });
  clay(g, p, c, y - 30, b, 8); g.save(); g.clip(p); const r = seeded(21); for (let i = 0; i < 46; i++) { const xx = x + r() * (w * 1.28 - x), yy = y + r() * (b - y), k = 24 + r() * 40; const s = path((q) => { q.moveTo(xx - k, yy); q.quadraticCurveTo(xx - k * 0.6, yy - k * 0.6, xx, yy - k * 0.5); q.quadraticCurveTo(xx + k * 0.8, yy - k * 0.5, xx + k, yy); q.quadraticCurveTo(xx, yy + 10, xx - k, yy); }); clay(g, s, i % 2 ? light(c, 0.12) : dark(c, 0.06), yy - k * 0.6, yy + 8, 4); } g.fillStyle = lin(g, G0, b, 'rgba(80,60,130,0)', 'rgba(80,60,130,.3)'); g.fillRect(x - 60, G0, w, b - G0 + 20); g.restore();
  // Mos og græs på toppen
  const top = path((q) => { q.moveTo(x - 12, y + 6); q.quadraticCurveTo(x + 30, y - 22, fall - 54, y - 8); q.lineTo(fall - 48, y + 12); q.quadraticCurveTo(x + 60, y + 34, x + 26, y + 22); q.quadraticCurveTo(x + 6, y + 40, x - 12, y + 6); }); const MOS = cold('#7fcf78', 0.95, '#f4f9ff'); clay(g, top, MOS, y - 20, y + 34, 5); clay(g, path((q) => { q.moveTo(fall + 50, y - 10); q.quadraticCurveTo(fall + 90, y - 44, w * 1.0, y - 48); q.bezierCurveTo(w * 1.08, y - 40, w * 1.12, y + 40, w * 1.14, G0 - 122); q.bezierCurveTo(w * 1.21, G0 - 118, w * 1.27, G0 - 30, w * 1.3, G0 + 58); q.bezierCurveTo(w * 1.25, G0 + 20, w * 1.22, G0 - 60, w * 1.13, G0 - 82); q.bezierCurveTo(w * 1.09, y + 70, w * 1.06, y + 16, w * 0.99, y + 6); q.quadraticCurveTo(fall + 100, y + 24, fall + 48, y + 8); q.closePath(); }), MOS, y - 48, G0 + 50, 5);
  // Vandfaldets faste del
  const f = path((q) => { q.moveTo(fall - 50, y - 6); q.quadraticCurveTo(fall, y - 20, fall + 52, y - 8); q.bezierCurveTo(fall + 62, y + 60, fall + 56, G0, fall + 66, b - 28); q.lineTo(fall - 64, b - 28); q.bezierCurveTo(fall - 54, G0, fall - 60, y + 60, fall - 50, y - 6); }); g.fillStyle = lin(g, y, b, '#c9f3fb', '#7fd6f2', '#a9e6f8'); g.fill(f); g.save(); g.clip(f); for (let i = 0; i < 7; i++) line(g, i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(70,160,215,.28)', 8, (q) => { const xx = fall - 48 + i * 16; q.moveTo(xx, y - 10); q.quadraticCurveTo(xx - 6 + i * 2, G0 - 40, xx - 8 + i * 2.6, b); }); g.restore();
}
/** Klokkeblomst, der lyser om natten. */
export function bell(g: G, x: number, y: number, s: number, c: string, flip = false) { at(g, x, y, s, () => { line(g, '#4f9f68', 5, (q) => { q.moveTo(0, 0); q.bezierCurveTo(-4, -34, 0, -64, 24, -66); }); clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(-22, -10, -28, -32); p.quadraticCurveTo(-6, -24, 0, 0); }), '#5fb87a', -32, 0, 2); const b = path((p) => { p.moveTo(24, -70); p.bezierCurveTo(46, -66, 40, -46, 50, -34); p.lineTo(39, -37); p.lineTo(31, -29); p.lineTo(21, -36); p.lineTo(9, -31); p.bezierCurveTo(14, -48, 6, -64, 24, -70); }); clay(g, b, c, -70, -30, 3); lit(g, () => { glow(g, 28, -44, 74, c, 0.75); g.globalAlpha = 0.85; clay(g, b, light(c, 0.35), -70, -30, 2); g.globalAlpha = 1; }); }, flip); }
export const fern = (g: G, x: number, y: number, s: number, c: string) => at(g, x, y, s, () => { for (const a of [-1.1, -0.65, -0.2, 0.25, 0.7, 1.15]) { g.save(); g.rotate(a); clay(g, path((p) => { p.moveTo(0, 2); p.quadraticCurveTo(-13, -34, 0, -70); p.quadraticCurveTo(13, -34, 0, 2); }), a > 0 ? c : light(c, 0.14), -70, 2, 2); line(g, 'rgba(255,255,255,.3)', 2, (q) => { q.moveTo(0, -4); q.lineTo(0, -56); }); g.restore(); } });
function skov(g: G, w: number, h: number) {
  const { G0, tx, ty, fall, cliff, lip, bal } = SK(w, h), W = WATER.skov(w, h), wet = (x: number, y: number) => (x > lip - 50 && y < h * 0.74) || W.some(([a, b, rx, ry]) => ((x - a) / (rx + 26)) ** 2 + ((y - b) / (ry + 18)) ** 2 < 1);
  const B = w * WIDE; sky(g, B, h * 0.56, ['#8fd9d0', '#c4eed0', '#f6fbd6'], ['#33507e', '#4a86a0', '#a6dcc4']); glow(g, w * 0.6, h * 0.24, 460, '#fffbd8', night ? 0.3 : 0.95);
  woods(g, B, G0 + 6, cold('#b5dfc4', 0.35), 22, 3, 13); rainbow(g, w, h, G0 - 10); woods(g, B, G0 + 10, cold('#93cdae', 0.3), 16, 14, 20); for (let i = 0; i < 24; i++) crown(g, (i / 23) * B, G0 - 4, 56, 32, '#86cda0', i + 2, 3);
  // Lysstråler
  g.save(); g.globalAlpha = night ? 0.22 : 0.4; for (const [x, k, d] of [[0.47, 70, -110], [0.57, 44, -90], [0.66, 90, -120], [1.42, 80, -110], [1.56, 46, -90], [1.68, 84, -120]]) { g.fillStyle = lin(g, 0, h * 0.62, 'rgba(255,253,220,.95)', 'rgba(255,253,220,0)'); g.fill(poly(x * w, -4, x * w + k * 0.6, -4, x * w + k + d, h * 0.62, x * w - k + d, h * 0.62)); } g.restore();
  land(g, B, h, G0, 8, 4.4, 0.6, '#8fd47e', '#62b06a'); g.save(); for (const [x, y, r] of [[0.48, 0.62, 260], [0.2, 0.86, 300], [0.62, 0.92, 280], [1.5, 0.64, 300], [1.2, 0.92, 280], [1.8, 0.86, 300]]) if (!snow) glow(g, x * w, y * h, r, '#d8f59a', 0.5, 0.26); g.restore();
  if (seen(lip - 70, w * 1.34)) cliffs(g, w, h); lit(g, () => { glow(g, fall, h * 0.66, 240, '#cfe4ff', 0.42, 0.7); glow(g, w * 0.8, h * 0.76, 230, '#9fd0ff', 0.35, 0.36); }); for (const [x, s, k] of [[0.79, 0.62, 4], [0.965, 0.72, 5]]) softTree(g, x * w, cliff + (x > 0.9 ? -14 : 4), s, '#66bf8a', k);
  // Kæmpetræet
  if (seen(-1e6, w * 0.8)) { g.save(); g.globalAlpha = 0.9; crown(g, tx, ty - 372, w * 0.33, 116, '#4faa74', 6, 7); g.restore(); at(g, tx, ty, 1, () => bigTree(g, bal - ty)); crown(g, tx - w * 0.15, ty - 366, w * 0.17, 82, '#62c07c', 9, 6); crown(g, tx + w * 0.14, ty - 376, w * 0.18, 86, '#62c07c', 12, 6); crown(g, tx - 6, ty - 404, w * 0.17, 76, '#74cd84', 15, 6);
  const r = seeded(17); if (!snow) for (let i = 0; i < 26; i++) bloom(g, tx + (r() - 0.5) * w * 0.56, ty - 440 + r() * 130, 8 + r() * 4, ['#ffc4dc', '#fff0f6', '#ffdf8f'][i % 3]);
  ropeBridge(g, tx + 196, bal, lip + 16, cliff + 2, SAG);
  // Lianer og reb til gyngen
  for (const [x, k] of snow ? [] : [[tx - w * 0.23, 66], [tx - w * 0.13, 46], [tx + w * 0.2, 70], [tx + w * 0.27, 50]]) { const y = ty - 306; line(g, '#5fae6a', 4, (q) => { q.moveTo(x, y); q.quadraticCurveTo(x + 9, y + k * 0.5, x, y + k); }); for (let i = 1; i < 4; i++) fill(g, oval(x + (i % 2 ? 9 : -5), y + (k * i) / 3.4, 9, 5, i % 2 ? 0.5 : -0.5), i % 2 ? '#7fcf78' : '#66bf72'); }
  }
  // Svampehuse, sti og blomster
  g.save(); g.fillStyle = lin(g, G0 + 40, h, cold('#efe0b0', 0.8), cold('#e6cf98', 0.7)); g.globalAlpha = 0.92; g.fill(path((p) => { p.moveTo(tx - 56, ty + 24); p.bezierCurveTo(tx - 40, h * 0.68, tx + 110, h * 0.76, tx + 60, h + 6); p.lineTo(tx + 250, h + 6); p.bezierCurveTo(tx + 270, h * 0.76, tx + 80, h * 0.66, tx + 46, ty + 24); p.closePath(); })); g.globalAlpha = 1; line(g, cold('#e8d39d', 0.76), 58, (q) => { q.moveTo(tx + 150, h * 0.94); q.bezierCurveTo(w * 0.75, h * 0.95, w * 1.05, h * 0.95, w * 1.24, h * 0.86); q.bezierCurveTo(w * 1.5, h * 0.76, w * 1.72, h * 0.86, B + 40, h * 0.8); }); g.restore();
  const klip = (x: number, y: number) => x < w && wet(x, y) || x > w && x < w * 1.24 && y < G0 + 110 || x > w * 1.05 && Math.abs(y - h * 0.83) < 50; tufts(g, B, G0 + 30, h - 8, '#74bf6c', 200, 9, klip); sprinkle(g, B, G0 + 50, h - 16, ['#ffffff', '#ffc4dc', '#d9c2ff'], 60, 14, klip);
  ob(g, w * 0.565, G0 + 72, 0.9, [-130, -214, 130, 34], (q) => shroom(q, '#ff6f61', '#6fb7e8')); ob(g, w * 0.06, G0 + 118, 0.86, [-130, -214, 130, 34], (q) => shroom(q, '#a07be6', '#ff9d5c'));
  pond(g, W, '#a9d98a', '#8fe0ee', '#4fb6dc', 14); const f2 = h * 0.72, foam: number[] = []; for (let i = 0; i < 9; i++) foam.push(fall - 66 + i * 16.5, f2 - 26 + (i % 2) * 6, 13 + (i % 3) * 3); lump(g, blobs(...foam), '#eefaff', f2 - 44, f2 - 4, 4);
  crown(g, w * 0.99, h * 0.715, 46, 34, '#5fb87a', 3, 4); crown(g, lip - 48, h * 0.675, 34, 24, '#66bf72', 5, 4); for (const [x, y, s] of [[0.665, 0.675, 0.7], [0.6, 0.82, 0.75], [0.985, 0.785, 1.1], [0.94, 0.845, 0.6]]) rock(g, x * w, y * h, s, '#b3a8cc'); if (!bare) { lily(g, w * 0.665, h * 0.77, 1, '#ffb3cc'); lily(g, w * 0.76, h * 0.8, 1.05, '#fff6e6'); lily(g, w * 0.635, h * 0.742, 0.8); }
  for (const [x, y, s, c, f] of [[0.02, 0.8, 1.05, '#7fd0ff', 0], [0.055, 0.83, 0.8, '#ff9fd0', 0], [0.44, G0 / h + 0.07, 0.8, '#ffd86b', 0], [0.655, G0 / h + 0.075, 0.85, '#7fd0ff', 1], [0.985, 0.9, 1.05, '#c9a0ff', 1], [0.945, 0.93, 0.8, '#7fd0ff', 1], [1.33, G0 / h + 0.08, 0.95, '#ff9fd0', 0], [1.36, G0 / h + 0.1, 0.7, '#7fd0ff', 0], [1.72, G0 / h + 0.07, 0.9, '#c9a0ff', 1], [1.95, 0.9, 1, '#ffd86b', 1]] as const) if (seen(x * w - 70, x * w + 70)) bell(g, x * w, y * h, s, c, !!f);
  for (const [x, y, s, c] of [[0.165, 0.6, 0.8, '#ff8f7d'], [0.19, 0.615, 0.55, '#ffb37a'], [0.45, 0.615, 0.6, '#c9a0ff'], [0.545, 0.88, 0.75, '#ff8f7d'], [0.565, 0.895, 0.5, '#ffb37a'], [1.27, 0.7, 0.6, '#ff8f7d'], [1.98, 0.7, 0.7, '#c9a0ff']] as const) if (seen(x * w - 50, x * w + 50)) toadstool(g, x * w, y * h, s, c); if (!snow) for (const [x, y, s] of [[0.41, 30, 0.7], [0.7, 34, 0.7], [1.38, 26, 0.7], [1.67, 24, 0.75], [1.93, 60, 0.8]]) fern(g, w * x, G0 + y, s, '#5fb87a');
  // Den anden skærm: et mosbegroet lanternetræ og en stub med te til to
  if (seen(w * 1.6, B + 100)) { const X = w * 1.765, Y = G0 + 40; shadow(g, X + 12, Y + 4, 150, 0.28); trunk(g, X, Y, 78, 270, '#a07052'); for (const d of [-1, 1]) line(g, '#a07052', 26, (q) => { q.moveTo(X + d * 14, Y - 214); q.quadraticCurveTo(X + d * 60, Y - 236, X + d * 96, Y - 290); }); crown(g, X, Y - 350, 190, 96, '#55b076', 31, 7); crown(g, X - 96, Y - 326, 104, 66, '#66c280', 33, 6); crown(g, X + 100, Y - 334, 108, 68, '#66c280', 35, 6); for (const [dx, y0, l] of [[-122, -262, 60], [-66, -256, 92], [70, -262, 84], [128, -266, 52]]) { line(g, '#7a5a48', 3.5, (q) => { q.moveTo(X + dx, Y + y0); q.lineTo(X + dx, Y + y0 + l); }); lantern(g, X + dx, Y + y0 + l + 6, 1); } if (!snow) { const R = seeded(44); for (let i = 0; i < 16; i++) bloom(g, X + (R() - 0.5) * 330, Y - 410 + R() * 110, 8 + R() * 4, ['#fff0f6', '#ffc4dc', '#ffdf8f'][i % 3]); } }
  ob(g, w * 1.57, G0 + 44, 1, [-90, -84, 90, 20], (q) => { shadow(q, 4, 2, 74, 0.24); clay(q, path((p) => { p.moveTo(-62, 4); p.quadraticCurveTo(-46, -10, -44, -44); p.lineTo(44, -44); p.quadraticCurveTo(46, -10, 62, 4); p.quadraticCurveTo(0, 16, -62, 4); }), '#a9714b', -44, 8, 5); clay(q, oval(0, -46, 48, 15), '#e8c79a', -61, -31, 3); for (const r of [34, 22, 10]) line(q, 'rgba(150,100,60,.4)', 2.5, (c) => c.ellipse(0, -46, r, r * 0.31, 0, 0, TAU)); for (const [x, c] of [[-20, '#ff9fc0'], [20, '#7fd0ff']] as const) { clay(q, path((p) => { p.moveTo(x - 10, -64); p.lineTo(x + 10, -64); p.quadraticCurveTo(x + 9, -50, x, -50); p.quadraticCurveTo(x - 9, -50, x - 10, -64); }), c, -64, -50, 2); line(q, c, 3, (l) => l.arc(x + 11, -59, 4, -1.4, 1.4)); } }, 8);
}

// ---- Superhelte-byen ----
const BY = (w: number, h: number) => { const G0 = h * ENV_GROUND.by; return { G0, hq: w * 0.365, crane: w * 0.925, road: [h * 0.566, h * 0.668] as const, curb: h * 0.552 }; };
const HOUSES = [[0.0, 118, 196, '#4fc2b4'], [0.128, 134, 262, '#ff8a76'], [0.548, 128, 232, '#ffc84a'], [0.67, 124, 304, '#a98bea'], [0.785, 128, 186, '#6fc0f2'], [1.34, 126, 238, '#ff9fbe'], [1.455, 120, 176, '#7ecb8f'], [1.57, 150, 128, '#ffb66b'], [1.71, 124, 262, '#7fb0f5'], [1.83, 130, 206, '#f48fb1'], [1.955, 124, 280, '#4fc2b4']] as const;
function awning(g: G, x: number, y: number, w: number, c: string) { const n = Math.round(w / 18), k = w / n; for (let i = 0; i < n; i++) clay(g, path((p) => { p.moveTo(x + i * k + 3, y); p.lineTo(x + (i + 1) * k + 3 - (i === n - 1 ? 6 : 0), y); p.lineTo(x + (i + 1) * k, y + 24); p.quadraticCurveTo(x + (i + 0.5) * k, y + 36, x + i * k, y + 24); p.closePath(); }), i % 2 ? '#fffaf0' : c, y, y + 31, 2); }
/** Hus med fladt tag. Origo nederst til venstre. */
function house(g: G, w: number, h: number, c: string, k: number) {
  shadow(g, w / 2 + 14, 4, w * 0.66, 0.26); const p = box(0, -h, w, h, [8, 8, 0, 0]); clay(g, p, c, -h, 0, 6); g.save(); g.clip(p); g.fillStyle = lin(g, -h, -h + 40, alpha(dark(c, 0.5), 0.26), alpha(dark(c, 0.5), 0)); g.fillRect(0, -h, w, 40); g.fillStyle = alpha(dark(c, 0.4), 0.13); g.fillRect(w * 0.8, -h, w * 0.2, h); g.restore();
  const n = 3, fw = 24, gap = (w - n * fw) / (n + 1); for (let y = -h + 32; y < -108; y += 50) for (let i = 0; i < n; i++) { const x = gap + i * (fw + gap); clay(g, box(x - 4, y - 4, fw + 8, 38, 7), '#fffaf0', y - 4, y + 34, 2); if (night && (i * 7 + k * 3 + Math.round(y / 50)) % 4 === 0) fill(g, box(x, y, fw, 30, 4), '#8fb4d8'); else pane(g, box(x, y, fw, 30, 4), x + fw / 2, y + 15, 14); }
  // Butik i stuen
  clay(g, box(8, -86, w - 16, 86, [8, 8, 0, 0]), '#fffaf0', -86, 0, 3); pane(g, box(16, -52, w - 70, 40, 6), (w - 38) / 2, -32, 24); clay(g, box(w - 46, -58, 30, 58, [8, 8, 0, 0]), dark(c, 0.3), -58, 0, 3); fill(g, circle(w - 23, -28, 3), '#ffcb3a');
  const sx = 16 + (w - 70) / 2; if (k % 5 === 1) for (const x of [-16, 0, 16]) clay(g, path((q) => { q.moveTo(sx + x - 9, -13); q.bezierCurveTo(sx + x - 10, -28, sx + x + 10, -28, sx + x + 9, -13); q.closePath(); }), '#e0a04f', -25, -13, 2); else if (k % 5 === 2) for (const [x, cc] of [[-14, '#ff6258'], [4, '#4fbf63'], [18, '#9b6bdf']] as const) clay(g, circle(sx + x, -20, 8), cc, -28, -12, 2); else if (k % 5 === 3) star(g, sx, -30, 13, '#ff8fba'); else for (const [x, cc] of [[-12, '#ff8fba'], [10, '#ffcb3a']] as const) bloom(g, sx + x, -26, 11, cc);
  awning(g, 6, -92, w - 12, ['#ff6258', '#3f9cf0', '#4fbf63', '#ff8fba', '#ff9a3d'][k % 5]);
  // Fladt tag med kant
  clay(g, box(-8, -h - 14, w + 16, 20, 7), light(c, 0.4), -h - 14, -h + 6, 4); drys(g, 9, (q) => { q.moveTo(-4, -h - 13); q.lineTo(w + 4, -h - 13); }); drys(g, 7, (q) => { q.moveTo(8, -92); q.lineTo(w - 8, -92); });
  if (k === 0) { clay(g, box(16, -h - 52, 34, 40, 6), '#d9a066', -h - 52, -h - 12, 3); clay(g, poly(12, -h - 50, 33, -h - 70, 54, -h - 50), '#e2504e', -h - 70, -h - 50, 2); } else if (k === 2 || k === 6) { for (const x of [14, 40]) { clay(g, box(x, -h - 34, 20, 20, 4), '#e08a55', -h - 34, -h - 14, 2); lump(g, blobs(x + 4, -h - 40, 9, x + 16, -h - 40, 9, x + 10, -h - 49, 10), '#6cc96a', -h - 58, -h - 32, 2); } } else if (k === 4 || k === 9) { line(g, '#8d8798', 5, (q) => { q.moveTo(w - 30, -h - 12); q.lineTo(w - 30, -h - 44); }); clay(g, path((q) => { q.moveTo(w - 54, -h - 62); q.quadraticCurveTo(w - 40, -h - 26, w - 12, -h - 40); q.closePath(); }), '#fffaf0', -h - 62, -h - 34, 3); }
}
function hq(g: G) {
  shadow(g, 10, 2, 176, 0.22); const c = '#5b8df0';
  for (const d of [-1, 1]) { clay(g, box(d < 0 ? -150 : 90, -190, 60, 192, [14, 14, 0, 0]), '#f4f2ff', -190, 2, 5); for (let y = -168; y < -40; y += 42) pane(g, box(d * 120 - 13, y, 26, 26, 8), d * 120, y + 13, 14, undefined, '#ffd98a'); clay(g, box(d < 0 ? -156 : 84, -202, 72, 18, 8), '#ff6f8f', -202, -184, 4); }
  const m = path((p) => { p.moveTo(-104, 2); p.lineTo(-104, -270); p.quadraticCurveTo(-104, -300, -74, -300); p.lineTo(74, -300); p.quadraticCurveTo(104, -300, 104, -270); p.lineTo(104, 2); p.closePath(); }); clay(g, m, c, -300, 2, 7); g.save(); g.clip(m); for (const x of [-70, 70]) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x - 9, -300, 18, 300); } g.restore();
  clay(g, box(-116, -312, 232, 22, 10), '#fffaf0', -312, -290, 4); clay(g, box(-54, -336, 108, 26, [12, 12, 0, 0]), '#ff6f8f', -336, -310, 4); clay(g, box(-62, -344, 124, 14, 7), '#ffcb3a', -344, -330, 3);
  // Det store stjernemærke
  lit(g, () => glow(g, 0, -214, 170, '#ffe27a', 0.6)); const st = (k: number) => path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, a2 = a + Math.PI / 5, q = (i % 2 ? 36 : 68) * k, q2 = (i % 2 ? 68 : 36) * k, x = Math.cos(a) * q, y = -210 + Math.sin(a) * q, x2 = Math.cos(a2) * q2, y2 = -210 + Math.sin(a2) * q2; if (i % 2) { p.lineTo(x, y); } else { p.lineTo(x - (x - x2) * 0.12, y - (y - y2) * 0.12); } } p.closePath(); }); clay(g, st(1.2), '#fffaf0', -292, -140, 4); clay(g, st(1), '#ffcb3a', -278, -152, 7); lit(g, () => { clay(g, st(1.2), '#fff6dc', -292, -140, 0); clay(g, st(1), '#ffd95e', -278, -152, 7); }); gloss(g, -18, -238, 14, 6, -0.6, 0.6);
  // Port til heltebilen
  clay(g, arch(0, 2, 134, 126), '#fffaf0', -124, 2, 5); const dr = arch(0, 2, 110, 112); clay(g, dr, '#ff6f8f', -110, 2, 4); g.save(); g.clip(dr); for (let y = -90; y < 0; y += 22) line(g, 'rgba(140,20,70,.22)', 3, (q) => { q.moveTo(-60, y); q.lineTo(60, y); }); g.restore(); star(g, 0, -52, 24, '#fffaf0'); for (const x of [-84, 84]) lantern(g, x, -112, 0.8);
}
function crane(g: G, x: number, y: number, top: number, jib: number) {
  const c = '#ffb52e'; shadow(g, x + 8, y + 4, 70, 0.26); clay(g, box(x - 44, y - 20, 88, 24, 7), '#b9b4c9', y - 20, y + 4, 4); for (const d of [-16, 16]) clay(g, box(x + d - 5, top, 10, y - top - 16, 3), c, top, y, 2); line(g, c, 5, (q) => { for (let yy = top + 10; yy < y - 40; yy += 32) { q.moveTo(x - 14, yy); q.lineTo(x + 14, yy + 32); q.moveTo(x + 14, yy); q.lineTo(x - 14, yy + 32); } });
  line(g, '#8d8798', 3, (q) => { q.moveTo(x, top - 62); q.lineTo(jib + 30, top - 12); q.moveTo(x, top - 62); q.lineTo(x + 78, top - 12); }); clay(g, poly(x - 9, top, x, top - 66, x + 9, top), c, top - 66, top, 2);
  clay(g, box(jib, top - 14, x + 90 - jib, 11, 4), c, top - 14, top - 3, 2); clay(g, box(jib + 6, top + 12, x - jib, 9, 4), c, top + 12, top + 21, 2); line(g, c, 4, (q) => { for (let xx = jib + 10; xx < x - 20; xx += 22) { q.moveTo(xx, top + 14); q.lineTo(xx + 11, top - 6); q.lineTo(xx + 22, top + 14); } }); clay(g, box(x + 52, top - 6, 36, 40, 6), '#8d8798', top - 6, top + 34, 4); clay(g, box(x - 24, top - 2, 48, 44, 9), '#ff6f8f', top - 2, top + 42, 4); pane(g, box(x - 18, top + 6, 26, 22, 5), x - 6, top + 17, 13);
}
/** Brandstationen: port med bilen og en åben skakt, hvor stangen står. Stangen og klokken er levende. */
function station(g: G) {
  shadow(g, 8, 2, 190, 0.24); const c = '#e2504e'; const p = box(-168, -214, 336, 216, [10, 10, 0, 0]); clay(g, p, c, -214, 2, 7); bricks(g, p, -168, 160, -200, 0, c, 26, 41);
  clay(g, box(-178, -228, 356, 22, 8), '#fffaf0', -228, -206, 4); clay(g, box(86, -306, 66, 84, [10, 10, 0, 0]), dark(c, 0.06), -306, -222, 4); clay(g, box(78, -318, 82, 18, 8), '#fffaf0', -318, -300, 3);
  // Porten med brandbilens glade snude
  clay(g, arch(-76, 2, 158, 146), '#fffaf0', -144, 2, 4); fill(g, arch(-76, 2, 136, 134), '#5a3b56'); g.save(); g.clip(arch(-76, 2, 136, 134)); lit(g, () => { g.save(); g.clip(arch(-76, 2, 136, 134)); glow(g, -76, -40, 120, '#ffc861', 0.6); g.restore(); }); g.translate(-76, 0); clay(g, box(-54, -92, 108, 84, [18, 18, 10, 10]), '#ff6258', -92, -8, 5); clay(g, box(-42, -82, 84, 34, 9), '#dff4ff', -82, -48, 2); clay(g, box(-20, -104, 40, 14, 6), '#5fc8f0', -104, -90, 2); for (const x of [-38, 38]) { clay(g, circle(x, -30, 11), '#fff3b0', -41, -19, 2); clay(g, circle(x * 1.02, -4, 15), '#4d4160', -19, 11, 2); } clay(g, box(-24, -34, 48, 13, 6), '#fffaf0', -34, -21, 2); g.restore();
  // Skakten med etage
  clay(g, box(22, -196, 128, 200, [14, 14, 0, 0]), '#fffaf0', -196, 2, 4); fill(g, box(32, -186, 108, 188, [8, 8, 0, 0]), '#7a5a86'); g.save(); g.clip(box(32, -186, 108, 188, [8, 8, 0, 0])); g.fillStyle = lin(g, -186, -110, 'rgba(50,30,70,.45)', 'rgba(50,30,70,0)'); g.fillRect(32, -186, 108, 90); lit(g, () => { g.save(); g.clip(box(32, -186, 108, 188, [8, 8, 0, 0])); glow(g, 86, -80, 150, '#ffc861', 0.55); g.restore(); }); fill(g, poly(32, 2, 46, -14, 126, -14, 140, 2), '#a98bb0'); g.restore(); clay(g, box(28, -108, 62, 13, 4), '#d9a066', -108, -95, 3);
  star(g, -76, -176, 20, '#ffcb3a'); for (const x of [-154, 2]) lantern(g, x, -150, 0.75);
}
function by(g: G, w: number, h: number) {
  const { G0, hq: hx, crane: cx, road, curb } = BY(w, h), W = WATER.by(w, h), kw = w / 1180, B = w * WIDE;
  sky(g, B, h * 0.57, ['#69bff5', '#b8e6fc', '#fff1cc'], ['#3a3d7e', '#6f63b4', '#d3a5cf']); if (!night) glow(g, hx, h * 0.3, 520, '#fffbe6', 0.8);
  g.save(); g.globalAlpha = night ? 0.07 : 0.24; g.translate(hx, h * 0.36); const st = g.createRadialGradient(0, 0, 0, 0, 0, 1250); st.addColorStop(0, '#ffffff'); st.addColorStop(0.4, 'rgba(255,255,255,.9)'); st.addColorStop(1, 'rgba(255,255,255,0)'); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = st; g.fill(poly(0, 0, -110, -1400, 110, -1400)); } g.restore();
  for (const [x, y, s] of [[0.2, 0.09, 0.6], [0.72, 0.07, 0.62], [0.98, 0.3, 0.6], [0.52, 0.27, 0.45], [1.24, 0.13, 0.62], [1.52, 0.23, 0.5], [1.8, 0.1, 0.66]]) puff(g, x * w, y * h, s); rainbow(g, w, h, G0 - 10);
  // Fjern skyline i dis; tændte ruder kun, hvor husene ikke dækker
  const hid = (x: number, y: number) => (Math.abs(x - hx) < 172 && y > G0 - 330) || (Math.abs(x - w * 1.175) < 192 && y > G0 - 320) || HOUSES.some(([a, ww, hh]) => x > a * w - 22 && x < a * w + ww * kw + 14 && y > G0 - hh - 16);
  for (const [c, seed, n, m] of [['#b4d5f2', 5, 30, 190], ['#94bdea', 9, 26, 130]] as const) { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = (i / n) * B * 1.02 - 14, hh = m * (0.5 + r() * 0.8), ww = B / n + 6; g.fillStyle = lin(g, G0 - hh, G0, c, light(c, 0.35)); g.fill(box(x, G0 - hh, ww, hh + 10, [6, 6, 0, 0])); if (i % 4 === 1) { fill(g, box(x + ww / 2 - 3, G0 - hh - 34, 6, 36, 3), c); } if (i % 4 === 3) fill(g, path((p) => p.arc(x + ww / 2, G0 - hh + 2, ww * 0.36, Math.PI, 0)), c); for (let yy = G0 - hh + 16; yy < G0 - 60; yy += 24) for (const k of [0.24, 0.6]) if (r() > 0.35) { const b = box(x + ww * k, yy, 11, 12, 3); fill(g, b, light(c, 0.45)); if (r() > 0.4 && !hid(x + ww * k + 5, yy)) lit(g, () => fill(g, b, 'rgba(255,220,130,.75)')); } } }
  // Fortov, vej og park
  wash(g, B, G0 - 4, curb, cold('#efe8f4', 0.6), cold('#ded4e8', 0.6)); line(g, 'rgba(120,100,150,.18)', 3, (q) => { for (let x = -20; x < B + 60; x += 62) { q.moveTo(x + 14, G0 + 6); q.lineTo(x, curb); } }); clay(g, box(-20, curb - 2, B + 40, road[0] - curb + 4, 4), '#fbf7fd', curb - 2, road[0] + 2, 3);
  wash(g, B, road[0], road[1], cold('#8f86b0', 0.18), cold('#9c93bc', 0.18)); g.fillStyle = 'rgba(60,40,90,.16)'; g.fillRect(0, road[0], B, 7); for (let x = 20; x < B; x += 92) if (Math.abs(x + 26 - w * 0.5) > 92 && Math.abs(x + 26 - w * 1.46) > 92) fill(g, box(x, (road[0] + road[1]) / 2 - 4, 52, 9, 4), '#fff3c9'); for (const X of [w * 0.5, w * 1.46]) for (let i = 0; i < 6; i++) fill(g, poly(X - 78 + i * 27, road[0] + 8, X - 62 + i * 27, road[0] + 8, X - 60 + i * 29, road[1] - 8, X - 80 + i * 29, road[1] - 8), '#fffaf0'); if (snow) for (const y of [road[0] + 5, road[1] - 5]) line(g, '#f4f8ff', 13, (q) => { for (let x = 0; x < B + 40; x += 40) q.lineTo(x, y + Math.sin(x * 0.03) * 4); });
  clay(g, box(-20, road[1] - 2, B + 40, 15, 4), '#fbf7fd', road[1] - 2, road[1] + 13, 4); wash(g, B, road[1] + 12, h + 4, cold('#a6df92', 0.97), cold('#86cc7c', 0.92, '#dbe7f8')); const P0 = road[1] + 13;
  g.save(); g.beginPath(); g.rect(0, P0, B, h); g.clip(); for (const [k, c0] of [[7, '#d9c596'], [0, '#f6e6bd']] as const) { const c = cold(c0, 0.72, '#dfe6f2'); line(g, c, 56 + k * 2, (q) => { q.moveTo(-20, h * 0.9); q.bezierCurveTo(w * 0.24, h * 0.94, w * 0.44, h * 0.76, w * 0.68, h * 0.79); q.moveTo(w * 0.86, h * 0.8); q.bezierCurveTo(w * 1.1, h * 0.94, w * 1.3, h * 0.83, w * 1.5, h * 0.84); q.bezierCurveTo(w * 1.7, h * 0.85, w * 1.8, h * 0.76, B + 40, h * 0.78); }); fill(g, oval(W[0][0], W[0][1], W[0][2] + 66 + k, W[0][3] + 50 + k * 0.6), c); } g.restore();
  // Husene, hovedkvarteret og kranen
  crane(g, cx, G0 + 12, h * 0.17, w * 0.735); HOUSES.forEach(([x, ww, hh, c], k) => { if (seen(x * w - 30, x * w + ww * kw + 60)) at(g, x * w - (k ? 0 : 6), G0 + 14, 1, () => house(g, ww * kw, hh, c, k)); }); ob(g, hx, G0 + 20, 1, [-190, -356, 200, 50], (q) => hq(q)); if (seen(w * 1, w * 1.36)) ob(g, w * 1.175, G0 + 18, 1, [-190, -330, 200, 54], (q) => station(q));
  // Lygtepæle og træer ved fortovet
  for (const x of [0.115, 0.5, 0.905, 1.315, 1.69]) if (seen(x * w - 60, x * w + 60)) at(g, x * w, curb - 2, 1, () => { shadow(g, 0, 0, 20); clay(g, box(-5, -118, 10, 118, 4), '#6b5f8c', -118, 0, 2); lantern(g, 0, -156, 1.05); });
  const dry = (x: number, y: number) => { if (x > w * 0.86) return Math.abs(y - h * (x < w * 1.6 ? 0.855 : 0.8)) < 62; const k = x / (w * 0.68), m = 1 - k, py = h * (0.9 * m ** 3 + 2.82 * m * m * k + 2.28 * m * k * k + 0.79 * k ** 3); return (k < 1 && Math.abs(y - py) < 46) || ((x - W[0][0]) / 270) ** 2 + ((y - W[0][1]) / 110) ** 2 < 1; };
  // Parken: bænk, blomster og træer i kanten
  tufts(g, B, P0 + 12, h - 6, '#7cc872', 130, 2, dry); sprinkle(g, B, P0 + 16, h - 12, ['#ffffff', '#ffe066', '#ff9fc0'], 66, 7, dry);
  softTree(g, w * 1.62, h * 0.735, 1, '#62bd62', 4); softTree(g, w * 1.99, h * 0.76, 1.1, '#6cc56c', 6); if (seen(w * 1.7, w * 1.86)) at(g, w * 1.78, h * 0.745, 1, () => roseBush(g, 0, 0, 54, 34, ['#ff8fba', '#fffaf0', '#b48aec'], 9, 8)); if (!bare) at(g, w * 0.475, h * 0.75, 1, () => { shadow(g, 0, 4, 78, 0.22); for (const x of [-50, 50]) clay(g, box(x - 6, -36, 12, 40, 4), '#6b5f8c', -36, 4, 2); for (const y of [-68, -52]) clay(g, box(-68, y, 136, 13, 6), '#e0a05f', y, y + 13, 3); clay(g, box(-72, -34, 144, 15, 6), '#d08f4f', -34, -19, 3); });
  at(g, w * 0.055, h * 0.745, 1, () => roseBush(g, 0, 0, 54, 34, ['#ffcb3a', '#ff8fba', '#fffaf0'], 5, 8)); if (!bare) fountain(g, W[0], '#efe9fa', '#8fdcf2', '#5cbbe8');
}

const SCENE: Record<Env, (g: G, w: number, h: number) => void> = { gaard, slot, is, skov, by };
/** Statisk del. Kalderen cacher billedet. */
export function envBack(g: G, e: Env, w: number, h: number, time: Time, o: EnvOpt = {}) {
  night = time === 'nat'; snow = o.weather === 'sne'; bow = o.weather === 'regnbue'; bare = !!o.bare; cx0 = o.x0 ?? 0; cx1 = o.x1 ?? w; lamps = []; off = [0, 0];
  try { SCENE[e](g, w, h); if (night) veil(g, w * WIDE, h); } finally { night = snow = bow = bare = false; cx0 = -1e9; cx1 = 1e9; }
}

// ---- Det levende ----
export const glint = (g: G, x: number, y: number, k: number, a: number) => { if (a <= 0.02) return; g.globalAlpha = clamp(a); line(g, '#ffffff', 3.5, (q) => { q.moveTo(x - k, y); q.quadraticCurveTo(x, y + 3, x + k, y); }); g.globalAlpha = 1; };
function ripple(g: G, W: Pool, t: number, dim: number) { W.forEach(([x, y, rx, ry], j) => { for (let i = 0; i < 4; i++) { const s = t * 0.5 + i * 1.7 + j; glint(g, x + Math.sin(s * 0.6 + i * 2) * rx * 0.55, y + Math.sin(i * 2.4 + j) * ry * 0.6, 12 + Math.sin(s) * 5, (0.35 + Math.sin(s * 1.6) * 0.35) * dim); } }); }
/** Tegner et sprite og toner det blåt om natten, så det passer til sløret. */
export function nite(g: G, key: string, nat: boolean, w: number, h: number, f: (q: G) => void, k = 0.46) { billede(g, 'py' + key + (nat ? 'n' : ''), w, h, (q) => { q.save(); f(q); q.restore(); if (nat) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(36,46,176,${k})`; q.fillRect(-w / 2, -h / 2, w, h); q.globalCompositeOperation = 'source-over'; } }); }
/** Lysplet som sprite: billigere end en ny gradient i hvert billede. */
export const spot = (g: G, x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.02) return; g.save(); g.globalAlpha = clamp(a); g.translate(x, y); g.scale(r / 50, r / 50); sprite(g, 'spot' + c, 100, 100, (q) => glow(q, 0, 0, 50, c, 1)); g.restore(); };
/** Ildfluer om natten, lyse støvfnug om dagen. */
export function flies(g: G, w: number, y0: number, y1: number, t: number, n: number, nat: boolean, c = '#fff08a') { const r = seeded(31); for (let i = 0; i < n; i++) { const a = r() * w, b = y0 + r() * (y1 - y0), p = r() * 9, x = a + Math.sin(t * 0.4 + p) * 46 + Math.sin(t * 0.9 + p * 2) * 14, y = b + Math.cos(t * 0.5 + p * 1.7) * 26, k = 0.5 + Math.sin(t * 1.9 + p * 3) * 0.5; spot(g, x, y, nat ? 15 + k * 7 : 6, nat ? c : '#ffffff', nat ? 0.25 + k * 0.75 : 0.25 + k * 0.45); } }
/** Fnug, blade og kronblade, der daler. */
function drift(g: G, w: number, y0: number, y1: number, t: number, cs: string[], nat: boolean) { cs.forEach((c, i) => { const k = (t * 0.045 + i * 0.37) % 1, x = ((i * 0.61 + 0.13) % 1) * w + Math.sin(t * 0.8 + i * 2) * 34 - k * 60, y = y0 + (y1 - y0) * k; g.save(); g.globalAlpha = Math.min(1, k * 8, (1 - k) * 6) * 0.9; g.translate(x, y); g.rotate(Math.sin(t * 1.3 + i) * 0.9); g.scale(1, 0.5 + Math.abs(Math.sin(t * 1.1 + i)) * 0.5); fill(g, oval(0, 0, 8, 5), nat ? mix(c, '#4a4ea8', 0.4) : c); g.restore(); }); }
function moths(g: G, w: number, h: number, t: number, P: [number, number, string][]) { P.forEach(([x, y, c], i) => { const a = t * 0.5 + i * 2.6; at(g, x * w + Math.sin(a) * 60 + Math.sin(a * 2.3) * 18, y * h + Math.cos(a * 1.4) * 26, 0.62, () => { g.rotate(Math.cos(a) * 0.35); butterfly(g, t + i * 0.7, c); }); }); }
function birds(g: G, w: number, h: number, t: number, n: number) { for (let i = 0; i < n; i++) { const k = ((t * 0.022 + i * 0.045) % 1.3) - 0.15, x = k * w, y = h * (0.13 + i * 0.026) + Math.sin(t * 0.7 + i) * 12, f = Math.sin(t * 7 + i * 1.3) * 7; line(g, 'rgba(90,80,130,.7)', 4, (q) => { q.moveTo(x - 13, y - f); q.quadraticCurveTo(x - 5, y - 5, x, y + 2); q.quadraticCurveTo(x + 5, y - 5, x + 13, y - f); }); } }
export function pennant(g: G, x: number, y: number, c: string, t: number, nat: boolean, s = 1) { const v = (k: number) => Math.sin(t * 4 - k * 4.4 + x) * 4 * k * s; line(g, nat ? '#8f8ac8' : '#fff6e6', 4 * s, (q) => { q.moveTo(x, y); q.lineTo(x, y - 34 * s); }); fill(g, path((p) => { p.moveTo(x, y - 34 * s); p.quadraticCurveTo(x + 20 * s, y - 34 * s + v(0.5), x + 40 * s, y - 24 * s + v(1)); p.quadraticCurveTo(x + 20 * s, y - 14 * s + v(0.5), x, y - 13 * s); p.closePath(); }), nat ? mix(c, '#4a4ea8', 0.45) : c); }
export function smoke(g: G, x: number, y: number, t: number, nat: boolean, s = 1) { for (let i = 0; i < 3; i++) { const k = (t * 0.26 + i / 3) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.55; fill(g, circle(x + Math.sin(k * 5 + i) * 7 + k * 16, y - k * 62 * s, (6 + k * 12) * s), nat ? '#aab0ee' : '#ffffff'); } g.globalAlpha = 1; }
/** Stiplede linjer, der løber: vandstråler og vandfald. */
function flow(g: G, c: string, lw: number, d: number[], off: number, f: (q: G) => void) { g.setLineDash(d); g.lineDashOffset = off; line(g, c, lw, f); g.setLineDash([]); }
/** Springvandets stråler. up = hvor højt de står (1 = som altid). */
export function jets(g: G, [x, y, , ry]: [number, number, number, number], t: number, nat: boolean, up = 1) {
  const b = y - ry * 0.35, c = nat ? 'rgba(190,220,255,.85)' : 'rgba(255,255,255,.92)', soft = nat ? 'rgba(130,170,250,.5)' : 'rgba(150,222,248,.75)';
  for (const [col, lw, d] of [[soft, 7, []], [c, 3.5, [12, 13]]] as [string, number, number[]][]) flow(g, col, lw, d, -t * 95, (q) => { for (const s of [-1, 1]) { q.moveTo(x + s * 5, b - 122); q.bezierCurveTo(x + s * 14, b - 122 - 28 * up, x + s * 34, b - 90 - 30 * up, x + s * 36, b - 70); q.moveTo(x + s * 53, b - 62); q.bezierCurveTo(x + s * 68, b - 58, x + s * 76, b - 26, x + s * 78, b + 14); q.moveTo(x + s * 30, b - 54); q.quadraticCurveTo(x + s * 40, b - 30, x + s * 42, b + 24); } });
  for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; g.globalAlpha = (1 - k) * 0.7; line(g, '#ffffff', 3, (q) => { for (const s of [-1, 1]) { q.moveTo(x + s * 78 + 8 + k * 26, b + 16); q.ellipse(x + s * 78, b + 16, 8 + k * 26, 3 + k * 8, 0, 0, TAU); } }); } g.globalAlpha = 1;
}
/** Et bånd af nordlys: tynde, bløde søjler langs en bølge. Tungt, så det tegnes én gang som sprite (800 × 260). */
export function curtain(q: G, c: string, c2: string, seed: number) {
  for (let i = 0; i < 260; i++) { const k = i / 259, x = -390 + k * 780, y = 62 + Math.sin(k * 8 + seed) * 30 + Math.sin(k * 17 + seed * 2) * 9, hh = 120 + Math.sin(k * 21 + seed) * 26 + Math.sin(k * 53 + seed * 3) * 16, a = Math.sin(Math.PI * k) ** 1.4 * (0.62 + Math.sin(k * 37 + seed) * 0.2), gr = q.createLinearGradient(0, y - hh, 0, y + 26);
    gr.addColorStop(0, alpha(c2, 0)); gr.addColorStop(0.45, alpha(c2, a * 0.3)); gr.addColorStop(0.8, alpha(c, a * 0.75)); gr.addColorStop(1, alpha(c, 0)); q.fillStyle = gr; q.fillRect(x, y - hh, 3.02, hh + 26); }
}
export const AURORA = [['#5ff0c0', '#7fb8ff', 1], ['#6fe0ff', '#b48aff', 3.4], ['#f09af0', '#8f9bff', 5.2]] as const;
/** Nordlyset bølger i den fri himmel til højre for slottet, foran bjergene. */
function aurora(g: G, w: number, h: number, t: number, nat: boolean) {
  const W0 = w * 0.56; g.save(); if (nat) g.globalCompositeOperation = 'lighter';
  AURORA.forEach(([c, c2, sd], i) => { g.save(); g.globalAlpha = (nat ? 0.62 : 0.42) + Math.sin(t * 0.5 + i * 2.1) * 0.16; g.translate(w * 0.745 + Math.sin(t * 0.13 + i * 2) * 14, h * (0.155 - i * 0.045) + Math.sin(t * 0.31 + i) * 5); g.transform((W0 / 800) * (1 + Math.sin(t * 0.17 + i) * 0.03), 0, Math.sin(t * 0.23 + i * 1.7) * 0.22, 0.72 + Math.sin(t * 0.41 + i * 2.3) * 0.1, 0, 0); sprite(g, 'nordlys' + i, 800, 260, (q) => curtain(q, c, c2, sd), 0.5); g.restore(); }); g.restore();
}
export const twinkle = (g: G, x: number, y: number, r: number, k: number) => { const a = Math.max(0, Math.sin(k)); if (a < 0.1) return; g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 8; i++) { const v = (i * Math.PI) / 4, q = i % 2 ? r * 0.22 : r * (0.6 + a * 0.5); g.lineTo(x + Math.cos(v) * q, y + Math.sin(v) * q); } g.fill(); g.globalAlpha = 1; };
/** En fisk springer nu og da i dammen. */
function leap(g: G, W: Pool, t: number, nat: boolean) { const T = 7, k = (t % T) / 1.1, [x, y, rx] = W[Math.floor(t / T) % 2], fx = x + Math.sin(Math.floor(t / T) * 2.7) * rx * 0.4; if (k > 1.9) return; if (k < 1) at(g, fx - 34 + k * 68, y - Math.sin(k * Math.PI) * 58 + 4, 0.52, () => { g.rotate((k - 0.5) * 2.3); nite(g, 'spring', nat, 100, 60, (q) => { clay(q, path((p) => { p.moveTo(-20, 0); p.quadraticCurveTo(-44, -22, -42, 0); p.quadraticCurveTo(-44, 22, -20, 0); }), '#ff8a3d', -16, 16, 2); clay(q, oval(6, 0, 32, 17), '#ffa04d', -17, 17, 4); fill(q, circle(22, -4, 4), INK); }, 0.3); }); for (const [d, s] of [[-34, k], [34, k - 0.9]]) if (s > 0 && s < 1) { g.globalAlpha = (1 - s) * 0.8; line(g, '#ffffff', 3.5, (q) => q.ellipse(fx + d, y + 5, 8 + s * 30, 3 + s * 10, 0, 0, TAU)); g.globalAlpha = 1; } }
/** Bil i byen; kører bag figurerne. */
function car(g: G, x: number, y: number, c: string, t: number, dir: number, nat: boolean) {
  at(g, x, y, 1, () => { at(g, 0, -34 + Math.sin(t * 9) * 0.8, 1, () => nite(g, 'bil' + c, nat, 190, 100, (q) => { q.translate(0, 34); shadow(q, 0, 2, 78, 0.3); clay(q, path((p) => { p.moveTo(-40, -36); p.quadraticCurveTo(-32, -72, -4, -72); p.quadraticCurveTo(28, -72, 40, -36); p.closePath(); }), light(c, 0.2), -72, -36, 3); fill(q, path((p) => { p.moveTo(-31, -38); p.quadraticCurveTo(-24, -64, -5, -64); p.lineTo(-5, -38); p.closePath(); }), '#dff4ff'); fill(q, path((p) => { p.moveTo(3, -38); p.lineTo(3, -64); p.quadraticCurveTo(22, -63, 31, -38); p.closePath(); }), '#dff4ff'); clay(q, box(-68, -42, 138, 34, [16, 20, 12, 12]), c, -42, -8, 5); fill(q, circle(62, -28, 6), '#fff6c8'); for (const d of [-38, 40]) { fill(q, circle(d, -10, 15), '#4d4160'); fill(q, circle(d, -10, 7), '#fff6e6'); } }, 0.4)); if (nat) spot(g, 74, -28, 34, '#ffe9a0', 0.8); }, dir < 0);
}
/** Levende del af miljøet (vand, lys, blade), tegnes hver gang bag figurerne. */
export function envLife(g: G, e: Env, w: number, h: number, t: number, time: Time, o: { bare?: boolean; snow?: boolean } = {}) {
  const nat = time === 'nat', B = o.bare ? w * WIDE : w, k2 = o.bare ? 2 : 1, vinter = o.snow, W = WATER[e](w, h), G0 = h * ENV_GROUND[e], puls = (i: number) => 0.34 + Math.sin(t * 3.1 + i * 2) * 0.05 + Math.sin(t * 7.3 + i) * 0.04;
  g.save(); ripple(g, W, t, nat ? 0.7 : 1);
  if (e === 'gaard') {
    if (!o.bare) { const [x, y] = mill(w, h); g.save(); g.translate(x, y); g.rotate(t * 0.35); nite(g, 'mv', nat, 150, 150, (q) => { for (let i = 0; i < 4; i++) { q.rotate(TAU / 4); fill(q, box(3, -68, 15, 54, 3), '#fffaf0'); line(q, 'rgba(169,113,75,.5)', 1.6, (p) => { for (let j = 0; j < 5; j++) { p.moveTo(3, -64 + j * 11); p.lineTo(18, -64 + j * 11); } }); line(q, '#a9714b', 4, (p) => { p.moveTo(0, 0); p.lineTo(0, -70); }); } fill(q, circle(0, 0, 7), '#a9714b'); }); g.restore(); }
    leap(g, W, t, nat); if (!vinter) drift(g, B, h * 0.3, h * 0.62, t, ['#8fd07a', '#ffb3cc', '#8fd07a'].slice(0, k2 + 1), nat); if (nat) { if (!vinter) flies(g, B, h * 0.42, h * 0.92, t, 16 * k2, true); spot(g, w * 0.25 - 24, G0 - 82, 120, '#ffc861', puls(0)); spot(g, w * 0.25 + 255, G0 - 34, 90, '#ffc861', puls(1)); } else { birds(g, B, h, t, 3); if (!vinter) moths(g, w, h, t, [[0.2, 0.62, '#ff9fc0'], [0.82, 0.68, '#ffcb3a'], [1.6, 0.66, '#7fd0ff']]); } if (o.bare) smoke(g, w * 1.19 + 53, G0 + 14 - 196, t, nat, 1);
  } else if (e === 'slot') {
    const { a, b, tower, table, top, o: o_ } = SL(w, h); for (const [x, y, c, s] of [[tower, 34, '#ffcb3a', 0.85], [a + (b - a) * 0.3, 38, '#9b8bea', 0.85], [a + (b - a) * 0.74, 34, '#ff8fba', 0.85], [a - 20, 160, '#ff8fba', 0.8], ...(o.bare ? [[w * MOAT.x - 168, h * MOAT.bro + 4 - 284 - o_, '#ffcb3a', 0.85], [w * 1.8, G0 + 34 - 382 - o_, '#9b8bea', 1]] as const : [])] as const) pennant(g, x, y + o_, c, t, nat, s);
    if (!o.bare) jets(g, W[0], t, nat); else for (let i = 0; i < 6; i++) { const y = G0 + 40 + ((t * 26 + i * 66) % (h - G0)), q = MOAT.half(y, h); glint(g, w * MOAT.x + Math.sin(i * 2.4 + t * 0.3) * q * 0.6, y, 10 + q * 0.06, (0.4 + Math.sin(t * 1.4 + i * 2) * 0.3) * (nat ? 0.7 : 1)); } [-48, -17, 17, 48].forEach((d, i) => { const y = top + 62 - (Math.abs(d) > 30 ? 8 : -12) - 26; spot(g, table - 2 + d, y, nat ? 46 : 20, '#ffd98a', nat ? puls(i) + 0.25 : 0.55 + Math.sin(t * 8 + i * 2) * 0.2); });
    if (!vinter) drift(g, B, h * 0.3, h * 0.9, t, ['#ff9fc0', '#ffd2e2', '#fff0f3', '#ff8fba', '#ffd2e2', '#ff9fc0', '#fff0f3'], nat); [[table, G0 - 146], [tower, G0 - 290], [W[0][0], W[0][1] - 134], [a + (b - a) * 0.52, G0 - 176]].forEach(([x, y], i) => twinkle(g, x + 9, y - 6, 13, t * 1.7 + i * 1.6)); if (vinter) { /* ingen sommerfugle i sne */ } else if (nat) flies(g, B, h * 0.5, h * 0.9, t, 9 * k2, true, '#ffd6f0'); else moths(g, w, h, t, [[0.9, 0.6, '#b48aec'], [1.15, 0.62, '#ff9fc0'], [1.66, 0.7, '#ffcb3a']]);
  } else if (e === 'is') {
    const { px, top } = IS(w, h); if (!o.bare) { aurora(g, w, h, t, nat); pennant(g, top[0] + 26, top[1] - 6, '#ff6f8f', t, nat, 1.5); } else smoke(g, w * 1.52 + 56, G0 + 26 - 210, t, nat, 1.1); const r = seeded(9);
    for (let i = 0; i < 12 * k2; i++) twinkle(g, r() * B, G0 + 30 + r() * (h * 0.4), 8 + r() * 7, t * (0.9 + r() * 0.8) + r() * 6); for (const [dx, y, i] of [[0, -320, 0], [-72, -270, 1], [76, -250, 2], [130, -190, 3], [-128, -180, 4]]) twinkle(g, px + dx + 8, G0 + y, 17, t * 1.3 + i * 1.7);
    if (nat) [[px - 118, G0 + 48], [px + 118, G0 + 48], [px + 104, h * 0.685 - 18], [w * 0.1 + 30, h * 0.65 - 14], [w * 1.6, G0 + 38], [w * 1.44, G0 + 40]].forEach(([x, y], i) => spot(g, x, y, 84, '#ffd27a', puls(i)));
  } else if (e === 'skov') {
    const { fall, cliff, ty, tx, bal, lip, swing } = SK(w, h), b = h * 0.72; flow(g, nat ? 'rgba(200,215,255,.55)' : 'rgba(255,255,255,.8)', 7, [46, 60], -t * 230, (q) => { for (const i of [0, 2, 4]) { const x = fall - 38 + i * 19; q.moveTo(x, cliff - 4); q.quadraticCurveTo(x - 4 + i, G0, x - 6 + i * 2.4, b - 40); } }); flow(g, nat ? 'rgba(170,195,255,.5)' : 'rgba(255,255,255,.6)', 5, [28, 74], -t * 280, (q) => { for (const i of [1, 3]) { const x = fall - 38 + i * 19; q.moveTo(x, cliff - 4); q.quadraticCurveTo(x - 4 + i, G0, x - 6 + i * 2.4, b - 40); } });
    for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i / 5) % 1; g.globalAlpha = Math.sin(k * Math.PI) * (nat ? 0.4 : 0.75); fill(g, circle(fall - 58 + i * 29 + Math.sin(t + i) * 4, b - 24 - k * 26, 12 + k * 10), nat ? '#c8d2ff' : '#ffffff'); } g.globalAlpha = 1;
    // Gyngen i lianerne
    if (!o.bare) { const sw = Math.sin(t * 1.25) * 0.11, sy = ty - 276, L = G0 + 2 - sy; at(g, swing, sy, 1, () => { g.rotate(sw); line(g, nat ? '#4a8a86' : '#6fbf6c', 5, (q) => { for (const d of [-32, 32]) { q.moveTo(d * 0.9, -4); q.quadraticCurveTo(d * 1.12, L / 2, d, L); } }); nite(g, 'gyngeloev', nat, 110, 50, (q) => lump(q, blobs(-34, -4, 13, -16, 2, 12, 4, -3, 13, 22, 2, 12, 38, -4, 12), '#5fb87a', -16, 14, 4)); g.translate(0, L); nite(g, 'gynge', nat, 110, 60, (q) => { clay(q, box(-44, -4, 88, 15, 7), '#e0a05f', -4, 11, 3); for (const d of [-32, 32]) { bloom(q, d, -4, 10, '#ff9fc0'); } }); }); }
    smoke(g, w * 0.565 + 54, G0 + 72 - 180, t, nat); smoke(g, w * 0.06 + 52, G0 + 118 - 172, t + 1.3, nat, 0.9); if (!vinter) drift(g, B * 0.8, h * 0.2, h * 0.6, t, ['#ffc4dc', '#8fd07a', '#ffdf8f', '#ffc4dc', '#8fd07a'], nat);
    if (nat) { flies(g, B, h * 0.3, h * 0.92, t, 18 * k2, true); if (o.bare) for (const [dx, y] of [[-122, -196], [-66, -158], [70, -172], [128, -208]]) spot(g, w * 1.765 + dx, G0 + 40 + y + 20, 84, '#ffc861', puls(dx)); for (let i = 1; i < 9; i++) { const k = i / 9; spot(g, tx + 196 + (lip + 16 - tx - 196) * k, ropeY(k, bal, cliff + 2, SAG) - 40, 26, ['#ffd86b', '#ff9fd0', '#7fd0ff'][i % 3], 0.7 + Math.sin(t * 2 + i * 1.4) * 0.3); } } else { flies(g, B, h * 0.25, h * 0.8, t, 9 * k2, false); if (!vinter) moths(g, w, h, t, [[0.46, 0.68, '#b48aec'], [0.7, 0.62, '#7fd0ff'], [1.45, 0.62, '#ffcb3a']]); }
  } else {
    const { hq: hx, crane: cx, road } = BY(w, h), hy = h * 0.17 + 20, hk = w * 0.735 + 62 + Math.sin(t * 0.22) * 34, a = Math.sin(t * 0.9) * 0.05;
    // Lyskegler og stjerne om natten
    if (nat) { g.save(); g.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { g.save(); g.translate(hx + d * 34, G0 - 318); g.rotate(d * 0.42 + Math.sin(t * 0.4 + d) * 0.24); sprite(g, 'kegle', 190, 700, (q) => { for (const k of [1, 0.8, 0.6, 0.4]) { q.fillStyle = lin(q, 0, -350, 'rgba(255,240,170,.13)', 'rgba(255,240,170,0)'); q.fill(poly(-7, 0, 7, 0, 92 * k, -350, -92 * k, -350)); } }); g.restore(); } g.restore(); spot(g, hx, G0 - 194, 150, '#ffe27a', 0.3 + Math.sin(t * 1.6) * 0.14); spot(g, cx, h * 0.17 - 66, 26, '#ff6f8f', Math.sin(t * 2.6) > 0 ? 1 : 0.15); }
    else { birds(g, B, h, t + 20, 4); at(g, w * 0.62 + Math.sin(t * 0.12) * 26, h * 0.13 + Math.sin(t * 0.5) * 7, 0.62, () => sprite(g, 'ballonfart', 170, 230, (q) => { q.translate(0, -16); balloonRide(q); })); }
    pennant(g, hx, G0 - 322, '#ff6f8f', t, nat, 1.15);
    if (!o.bare) at(g, hk, hy, 1, () => { g.rotate(a); line(g, nat ? '#7a76b8' : '#8d8798', 3.5, (q) => { q.moveTo(0, 0); q.lineTo(0, 66); }); g.translate(0, 92); nite(g, 'last', nat, 80, 70, (q) => { line(q, '#8d8798', 3.5, (p) => { p.moveTo(-20, -6); p.lineTo(0, -28); p.lineTo(20, -6); }); clay(q, box(-27, -8, 54, 36, 6), '#e0a05f', -8, 28, 4); star(q, 0, 10, 12, '#fff6e6'); }); });
    const L = B + 260; car(g, ((t * 62) % (L * 1.3)) - 130, (road[0] + road[1]) / 2 - 14, '#ff7a70', t, 1, nat); if (o.bare) car(g, ((t * 74 + 1100) % (L * 1.4)) - 130, (road[0] + road[1]) / 2 - 14, '#ffcb3a', t, 1, nat); else car(g, w + 130 - ((t * 48 + 500) % (L * 1.7)), road[1] - 9, '#4fc2b4', t + 1, -1, nat);
    if (!o.bare) jets(g, W[0], t, nat); if (!vinter) { if (nat) flies(g, B, h * 0.72, h * 0.96, t, 6 * k2, true); else moths(g, w, h, t, [[0.3, 0.8, '#ff9fc0'], [1.3, 0.8, '#b48aec']]); }
  }
  g.restore();
}
// ---- Forgrund ----
type Tuft = [number, number, string, number];
/** Hvad der står langs kanten: x (andel af bredden), størrelse, slags. Tættest i hjørnerne, så midten er fri. */
const FRONT: Record<Env, Tuft[]> = {
  gaard: [[0.015, 1.1, 'gb', 1], [0.075, 0.85, 'g', 2], [0.16, 0.6, 'gv', 3], [0.33, 0.5, 'g', 4], [0.55, 0.5, 'gv', 5], [0.72, 0.55, 'g', 6], [0.86, 0.75, 'gb', 7], [0.94, 0.95, 'gv', 8], [0.99, 1.1, 'g', 9]],
  slot: [[0.02, 1.1, 'gr', 1], [0.085, 0.8, 'g', 2], [0.17, 0.6, 'gr', 3], [0.36, 0.48, 'g', 4], [0.58, 0.48, 'gv', 5], [0.76, 0.55, 'g', 6], [0.87, 0.75, 'gr', 7], [0.95, 0.95, 'g', 8], [0.995, 1.05, 'gr', 9]],
  is: [[0.02, 1.1, 's', 1], [0.1, 0.8, 'sb', 2], [0.24, 0.55, 's', 3], [0.62, 0.5, 's', 4], [0.82, 0.7, 's', 5], [0.91, 0.9, 'sb', 6], [0.985, 1.1, 's', 7]],
  skov: [[0.015, 1.1, 'f', 1], [0.08, 0.8, 'gm', 2], [0.16, 0.6, 'f', 3], [0.34, 0.5, 'gv', 4], [0.6, 0.5, 'g', 5], [0.77, 0.55, 'gm', 6], [0.87, 0.75, 'f', 7], [0.945, 0.9, 'gm', 8], [0.99, 1.1, 'f', 9]],
  by: [[0.015, 1.05, 'gt', 1], [0.08, 0.8, 'g', 2], [0.17, 0.55, 'gt', 3], [0.4, 0.45, 'g', 4], [0.6, 0.45, 'gv', 5], [0.88, 0.7, 'g', 7], [0.95, 0.9, 'gt', 8], [0.995, 1.05, 'g', 9]],
};
function tuft(g: G, k: string, seed: number) {
  const r = seeded(seed * 13), kind = k[1];
  if (k[0] === 's') { clay(g, path((p) => { p.moveTo(-92, 34); p.bezierCurveTo(-74, -6, -30, -16, 0, -10); p.bezierCurveTo(34, -22, 72, 0, 94, 34); p.closePath(); }), '#f3f8ff', -16, 34, 5); if (kind) { for (const [a, b] of [[-26, -34], [-8, -46], [14, -38], [34, -26]]) { line(g, '#8a6a5a', 4, (q) => { q.moveTo(a * 0.3, 2); q.quadraticCurveTo(a * 0.4, b * 0.6, a, b); }); clay(g, circle(a, b, 7), '#f04a55', b - 7, b + 7, 2); } } return; }
  if (k[0] === 'f') { g.translate(0, 34); fern(g, 0, 0, 0.86, '#4fae6c'); return; }
  const c = ['#5fb95c', '#7ccf6c', '#4fa858']; for (let i = 0; i < 13; i++) { const x = -56 + i * 9.4 + r() * 6, hh = 30 + r() * 30 - Math.abs(i - 6) * 2, b = (r() - 0.5) * 30 + (i - 6) * 2.5; fill(g, path((p) => { p.moveTo(x - 6, 36); p.quadraticCurveTo(x - 2, 30 - hh * 0.6, x + b, 34 - hh); p.quadraticCurveTo(x + 6, 30 - hh * 0.4, x + 7, 36); p.closePath(); }), c[i % 3]); }
  const F = (x: number, y: number, f: () => void) => { line(g, '#4f9f55', 4, (q) => { q.moveTo(x * 0.8, 34); q.quadraticCurveTo(x * 0.8, y * 0.4, x, y); }); g.save(); g.translate(x, y); f(); g.restore(); };
  if (kind === 'b') for (const [x, y, z] of [[-30, -10, '#6f9bf5'], [6, -20, '#ff7a70'], [36, -6, '#6f9bf5']] as const) F(x, y, () => bloom(g, 0, 0, 13, z)); else if (kind === 'v') for (const [x, y] of [[-20, -8], [18, -16]]) F(x, y, () => { for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); fill(g, oval(0, -9, 3.6, 7), '#fffaf0'); } fill(g, circle(0, 0, 6), '#ffcb3a'); });
  else if (kind === 'r') for (const [x, y, z] of [[-32, -6, '#ff9fc0'], [2, -18, '#ff6f9c'], [34, -4, '#fff0f3']] as const) F(x, y, () => rose(g, 0, 0, 12, z)); else if (kind === 't') for (const [x, y, z] of [[-30, -8, '#ff6f8f'], [0, -20, '#ffcb3a'], [30, -10, '#b48aec']] as const) F(x, y, () => clay(g, path((p) => { p.moveTo(-10, -12); p.lineTo(-4, -5); p.lineTo(0, -14); p.lineTo(4, -5); p.lineTo(10, -12); p.bezierCurveTo(14, 10, -14, 10, -10, -12); }), z, -14, 8, 2));
  else if (kind === 'm') { toadstool(g, -18, 34, 0.85, '#ff8f7d'); toadstool(g, 20, 36, 0.62, '#c9a0ff'); }
}
/** Forgrund foran figurerne: lav og let, så den aldrig dækker nogen. */
export function envFront(g: G, e: Env, w: number, h: number, t: number, time: Time, cam = 0, vinter = false) {
  const nat = time === 'nat'; for (let side = 0; side < WIDE; side++) FRONT[e].forEach(([x0, s, k, i]) => { const x = side ? 2 - x0 : x0; if (side && x0 > 0.97 || x * w < cam - 140 || x * w > cam + w + 140 || e === 'slot' && Math.abs(x - MOAT.x) < 0.17) return; g.save(); g.translate(x * w, h + 2); g.scale(s, s); if (k[0] !== 's') g.transform(1, 0, Math.sin(t * 1.1 + i * 1.9) * 0.06, 1, 0, 0); g.translate(0, -26); nite(g, 'for' + e + i + (vinter ? 's' : ''), nat, 220, 130, (q) => { if (vinter) { q.save(); q.translate(0, 6); q.scale(0.8, 0.66); tuft(q, 's0', i); q.restore(); } else tuft(q, k, i); }, k[0] === 's' ? 0.6 : 0.46); g.restore(); });
}
export interface Ledge { x0: number; x1: number; y: number }
/** Flader over jorden, man kan stå på: tage, balkoner, borde, hængebro. */
export function envLedges(e: Env, w: number, h: number): Ledge[] {
  const G0 = h * ENV_GROUND[e], L = (x: number, r: number, y: number): Ledge => ({ x0: x - r, x1: x + r, y });
  if (e === 'gaard') return [L(w * 0.25 + 255, 100, G0 - 218), L(w * 0.25 + 172, 26, G0 - 42), L(w * 1.19, 62, G0 - 156)];
  if (e === 'slot') { const { a, b, tower, table, top } = SL(w, h); return [L(tower, 78, G0 - 150), L(table, 108, G0 - 38), L(b - 58, 32, G0 - 116), { x0: a + 20, x1: b - 10, y: top - 26 }]; }
  if (e === 'is') { const { px } = IS(w, h); return [L(px, 66, G0 - 160), L(w * 0.1, 44, h * 0.65 - 104), L(w * 1.52, 66, G0 - 154)]; }
  if (e === 'skov') { const { tx, bal, lip, cliff } = SK(w, h), x0 = tx + 196, x1 = lip + 16, n = 8; return [{ x0: tx + 70, x1: x0 - 12, y: bal }, ...Array.from({ length: n }, (_, i) => ({ x0: x0 + ((x1 - x0) * i) / n, x1: x0 + ((x1 - x0) * (i + 1)) / n, y: ropeY((i + 0.5) / n, bal, cliff + 2, SAG) - 2 })), L(w * 0.565, 44, G0 + 72 - 170), L(w * 0.06, 38, G0 - 46), L(w * 1.57, 30, G0 - 4)]; }
  const { hq } = BY(w, h), k = w / 1180; return [L(hq, 104, G0 - 292), L(w * 1.175 - 60, 104, G0 - 210), ...HOUSES.filter((_, i) => i !== 7).map(([x, ww, hh]) => ({ x0: x * w + 6, x1: x * w + ww * k - 6, y: G0 - hh }))];
}
/** Faste punkter, som legetøjet i kulissen stilles op efter (verdenskoordinater). */
export function envSpots(w: number, h: number) {
  const g0 = (e: Env) => h * ENV_GROUND[e], sl = SL(w, h), s = SK(w, h), i = IS(w, h), b = BY(w, h);
  return { gaard: { lade: [w * 0.25, g0('gaard') + 24], trae: [w * 0.7, g0('gaard') + 22], bed: [w * 0.125, h * 0.685] }, slot: { trone: [sl.throne, sl.G0 + 4], bord: [sl.table, sl.G0 + 42], taarn: [sl.tower, sl.G0 + 26], vand: WATER.slot(w, h)[0], bro: [w * MOAT.x, h * MOAT.bro], klokker: [w * 1.69, sl.G0 + 34] }, is: { top: i.top, fod: [Math.min(w * 0.665, i.top[0] - 250), h * 0.67], by: i.G0 + 22, iglo: [w * 0.1, h * 0.65], vaage: WATER.is(w, h) }, skov: { gynge: [s.swing, s.ty - 276], kurv: [s.tx + 174, s.bal, s.G0 + 40], dam: WATER.skov(w, h), hule: [w * 1.18, s.G0 + 78] }, by: { vand: WATER.by(w, h)[0], stang: [w * 1.175 + 104, b.G0 + 18], vej: b.road, kran: [w * 0.735, h * 0.17 + 20, b.curb], tag: [w * 1.57 + (150 * w) / 1180 / 2, b.G0 + 14 - 142] } } as const;
}

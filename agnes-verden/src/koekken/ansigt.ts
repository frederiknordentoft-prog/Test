import type { G } from '../engine/scene';
import { TAU, alpha, clamp, dark, lerp, light } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { INK, box, circle, clay, fill, gloss, line, oval, path } from '../art/kit';

/**
 * Ansigterne i køkkenet. Alle gæster deler de samme muskler (Mimik), men har hver sine øjne, tænder og næser.
 * Tallene glider mod deres mål, så et udtryk altid vokser frem i stedet for at springe.
 */
export interface Mimik {
  /** Øjne: 0 lukket, 1 normal, 1.4 opspilet. */ aaben: number;
  /** Glade øjne: 0 til 1 (buer). */ smil: number;
  /** Bryn: højde og hældning (minus = bekymret, plus = væmmes). */ bryn: number; haeld: number;
  /** Mund: hvor åben, kurve (-1 til 1) og bredde (0.3 = trutmund). */ mund: number; kurve: number; bred: number;
  tunge: number; /** Mad i kinderne. */ kind: number; roed: number; /** Rynket næse. */ rynk: number; /** Bølget mund. */ boelge: number;
  groen: number; hot: number; kold: number; savl: number; taarer: number; /** Sod om munden. */ sod: number;
}
export type Oeje = 'norm' | 'hjerte' | 'stjerne' | 'snurre' | 'kryds';
export const RO: Mimik = { aaben: 1, smil: 0, bryn: 0, haeld: 0, mund: 0, kurve: 0.6, bred: 1, tunge: 0, kind: 0, roed: 0.35, rynk: 0, boelge: 0, groen: 0, hot: 0, kold: 0, savl: 0, taarer: 0, sod: 0 };
/** De faste udtryk. Reaktionerne blander dem. */
export const UDTRYK = {
  ro: {},
  vil: { aaben: 1.22, bryn: 0.6, mund: 0.95, kurve: 0.5, bred: 1.08, savl: 0.7, roed: 0.5 },
  snus: { aaben: 0.75, bryn: 0.1, haeld: 0.5, mund: 0.35, kurve: -0.3, bred: 0.8, rynk: 1 },
  tyg: { aaben: 0.8, bryn: 0.2, mund: 0, kurve: 0.3, bred: 0.6, kind: 1, roed: 0.45 },
  hm: { aaben: 1.05, bryn: 0.7, haeld: -0.3, mund: 0, kurve: 0.05, bred: 0.55 },
  elsker: { aaben: 1.15, smil: 0, bryn: 0.8, mund: 0.85, kurve: 1, bred: 1.15, roed: 1 },
  glad: { smil: 1, bryn: 0.5, mund: 0.45, kurve: 1, bred: 1.05, roed: 0.8 },
  overrasket: { aaben: 1.42, bryn: 1, mund: 0.5, kurve: 0, bred: 0.5 },
  tvivl: { aaben: 0.8, bryn: 0.4, haeld: -0.7, mund: 0, kurve: -0.25, bred: 0.8, boelge: 0.5, rynk: 0.3 },
  braek: { aaben: 0.42, bryn: -0.3, haeld: 1, mund: 0.75, kurve: -0.9, bred: 0.95, tunge: 1, rynk: 1, groen: 0.75, roed: 0 },
  puf: { aaben: 1.1, bryn: 0.5, haeld: -0.5, mund: 0, kurve: -0.5, bred: 0.5, kind: 1.3, groen: 0.9, roed: 0, boelge: 1 },
  sur: { aaben: 0.18, bryn: -0.5, haeld: 0.7, mund: 0.12, kurve: -0.2, bred: 0.28, rynk: 1, kind: -0.4, roed: 0.7 },
  hot: { aaben: 1.4, bryn: 1, haeld: -0.4, mund: 0.6, kurve: -0.4, bred: 0.7, hot: 1, kind: 0.4 },
  kold: { aaben: 1.25, bryn: 0.6, haeld: -0.9, mund: 0.3, kurve: -0.5, bred: 1, boelge: 0.7, kold: 1, roed: 0 },
  graad: { aaben: 0.7, bryn: 0.7, haeld: -1, mund: 0.2, kurve: -0.5, bred: 0.8, taarer: 1, boelge: 0.4 },
  salig: { aaben: 0, smil: 0, bryn: 0.7, haeld: -0.3, mund: 0.12, kurve: 1, bred: 0.9, roed: 1.2 },
  nyder: { aaben: 0.45, bryn: 0.5, haeld: -0.2, mund: 0.06, kurve: 1, roed: 0.8 },
  griner: { smil: 1, bryn: 0.8, mund: 0.9, kurve: 1, bred: 1.1, roed: 0.9 },
  aah: { aaben: 0.6, bryn: 0.4, mund: 0.5, kurve: 0.2, bred: 0.6 },
  drille: { aaben: 0.9, smil: 0.3, bryn: 0.5, mund: 0.3, kurve: 0.8, tunge: 0.9 },
} satisfies Record<string, Partial<Mimik>>;
export type Udtryk = keyof typeof UDTRYK;
export const mimik = (u: Udtryk): Mimik => ({ ...RO, ...UDTRYK[u] });
export function glid(m: Mimik, til: Mimik, dt: number, fart = 11) { const k = 1 - Math.exp(-fart * dt); for (const n in m) { const q = n as keyof Mimik; m[q] = lerp(m[q], til[q], k); } }

export type Taender = 'ingen' | 'boern' | 'monster' | 'hugtand' | 'hest' | 'mus' | 'guld' | 'kul' | 'trold';
export interface Fjaes {
  /** Øjne: plads, størrelse og evt. klap (0 = venstre). */ oejne: { x: number; y: number; r: number }[]; iris: string; laag: string; vipper?: boolean; bryn: string; brynY?: number; brynW?: number; klap?: number;
  mund: { x: number; y: number; w: number }; taender: Taender; svaelg?: string; laebe?: string;
  kinder: { y: number; gab: number; r: number }; /** Robotten: lysende øjne og mund på en skærm. */ skaerm?: string;
}
export interface Blik { x: number; y: number }

function oeje(g: G, f: Fjaes, i: number, m: Mimik, b: Blik, slags: Oeje, blink: number, t: number) {
  const e = f.oejne[i], r = e.r, s = e.x < 0 ? -1 : 1, vid = Math.max(0, m.aaben - 1), aa = clamp(m.aaben) * (1 - blink);
  if (f.klap === i) return;
  g.save(); g.translate(e.x, e.y);
  if (slags !== 'norm') {
    const p = 1 + Math.sin(t * 9) * 0.08; g.scale(p, p);
    if (f.skaerm) g.fillStyle = slags === 'hjerte' ? '#ff7fae' : f.skaerm;
    if (slags === 'hjerte') { const h = path((q) => heartPath(q, r * 1.15)); if (f.skaerm) g.fill(h); else { clay(g, h, '#ff4f7b', -r, r * 1.1, 3); gloss(g, -r * 0.45, -r * 0.35, r * 0.2, r * 0.3, 0.6, 0.7); } }
    else if (slags === 'stjerne') { g.rotate(Math.sin(t * 5) * 0.2); g.beginPath(); starPath(g, r * 1.35, 0.52); if (!f.skaerm) g.fillStyle = '#ffc531'; g.fill(); }
    else if (slags === 'snurre') { if (!f.skaerm) fill(g, circle(0, 0, r * 1.1), '#fff'); line(g, f.skaerm ?? INK, r * 0.2, (q) => { for (let k = 0; k <= 40; k++) { const a = k * 0.42 + t * 7 * s, d = (k / 40) * r * 0.95; q.lineTo(Math.cos(a) * d, Math.sin(a) * d); } }); }
    else line(g, f.skaerm ?? INK, r * 0.34, (q) => { q.moveTo(-r * 0.6, -r * 0.6); q.lineTo(r * 0.6, r * 0.6); q.moveTo(r * 0.6, -r * 0.6); q.lineTo(-r * 0.6, r * 0.6); });
    g.restore(); return;
  }
  if (m.smil > 0.75 || aa < 0.1) {
    const op = m.smil > 0.75; line(g, f.skaerm ?? INK, r * 0.3, (q) => { if (op) q.arc(0, r * 0.5, r * 0.86, Math.PI * 1.1, Math.PI * 1.9); else q.arc(0, -r * 0.34, r * 0.86, Math.PI * 0.12, Math.PI * 0.88); });
    if (f.vipper) line(g, INK, r * 0.16, (q) => { for (const a of op ? [0.12, 0.32] : [0.2, 0.42]) { const v = op ? -a * Math.PI : a * Math.PI, y = op ? r * 0.5 : -r * 0.34; q.moveTo(s * Math.cos(v) * r * 0.86, y + Math.sin(v) * r * 0.86); q.lineTo(s * Math.cos(v) * r * 1.28, y + Math.sin(v) * r * 1.22 + (op ? 0 : r * 0.1)); } });
    g.restore(); return;
  }
  const ry = r * (1.1 + vid * 0.32) * lerp(0.62, 1, Math.min(1, aa * 1.2)), rx = r * (1 + vid * 0.22);
  if (f.skaerm) { g.scale(1, Math.max(0.12, aa)); g.shadowColor = f.skaerm; fill(g, box(-rx * 0.75 + b.x * r * 0.3, -ry * 0.85 + b.y * r * 0.25, rx * 1.5, ry * 1.7, r * 0.6), f.skaerm); fill(g, circle(-r * 0.25 + b.x * r * 0.3, -r * 0.35 + b.y * r * 0.25, r * 0.22), 'rgba(255,255,255,.85)'); g.restore(); return; }
  const hvid = oval(0, 0, rx, ry);
  fill(g, oval(0, r * 0.06, rx + 2.5, ry + 2.5), alpha(dark(f.laag, 0.5), 0.35)); fill(g, hvid, '#ffffff'); g.save(); g.clip(hvid);
  fill(g, oval(0, -ry * 0.95, rx * 1.1, ry * 0.5), 'rgba(80,60,120,.13)');
  const ix = b.x * r * 0.36, iy = b.y * r * 0.36, ir = r * (0.7 - vid * 0.24);
  fill(g, circle(ix, iy, ir), dark(f.iris, 0.35)); fill(g, circle(ix, iy + ir * 0.1, ir * 0.88), f.iris); fill(g, oval(ix, iy + ir * 0.48, ir * 0.6, ir * 0.36), light(f.iris, 0.45));
  fill(g, circle(ix, iy, ir * 0.58), '#2b2038'); fill(g, circle(ix - ir * 0.32, iy - ir * 0.4, ir * 0.3), '#fff'); g.globalAlpha *= 0.75; fill(g, circle(ix + ir * 0.36, iy + ir * 0.36, ir * 0.15), '#fff'); g.globalAlpha /= 0.75;
  // Øjenlåg oppefra og kinden nedefra
  const ned = lerp(ry * 1.05, -ry * 1.3, aa); fill(g, path((p) => { p.rect(-rx - 4, -ry * 2, rx * 2 + 8, ry * 2 + ned); p.ellipse(0, ned, rx + 4, ry * 0.22, 0, 0, TAU); }), f.laag);
  if (m.smil > 0.05) { const op = ry * (1.25 - m.smil * 1.05); fill(g, oval(0, op + ry, rx * 1.5, ry), f.laag); }
  g.restore();
  if (aa < 0.97) { g.save(); g.beginPath(); g.ellipse(0, 0, rx + 3, ry + 3, 0, 0, TAU); g.clip(); line(g, dark(f.laag, 0.55), 3.4, (q) => q.ellipse(0, ned, rx + 1, ry * 0.22, 0, 0.05, Math.PI - 0.05)); g.restore(); }
  if (f.vipper) line(g, INK, r * 0.17, (q) => { const y = Math.max(ned, -ry); for (const [a, l] of [[0.32, 1], [0.58, 0.9]]) { const x = s * Math.cos(a) * rx, yy = lerp(y * 0.7, y, a); q.moveTo(x, yy); q.quadraticCurveTo(x + s * r * 0.3 * l, yy - r * 0.05, x + s * r * 0.42 * l, yy - r * 0.34 * l); } });
  g.restore();
}

/** Hele munden: læber, tænder og tunge. Returnerer intet, men tegner mod uret fra venstre mundvig. */
function mund(g: G, f: Fjaes, m: Mimik, t: number) {
  const { x, y, w } = f.mund, W = (w * m.bred) / 2, k = m.kurve, H = Math.max(0, m.mund) * w * 0.92, c = f.laebe ?? INK, sk = f.skaerm;
  g.save(); g.translate(x, y);
  if (H < w * 0.05) {
    line(g, sk ?? c, Math.max(4, w * 0.075), (q) => {
      if (m.boelge > 0.3) { q.moveTo(-W, 0); for (let i = 0; i < 4; i++) { const x0 = -W + (i * W) / 2; q.quadraticCurveTo(x0 + W / 4, (i % 2 ? 1 : -1) * w * 0.13 * m.boelge + Math.sin(t * 16 + i) * 1.5, x0 + W / 2, 0); } }
      else { q.moveTo(-W, -k * w * 0.1); q.quadraticCurveTo(0, k * w * 0.24, W, -k * w * 0.1); }
    });
    if (m.tunge > 0.1) tunge(g, w * 0.36, k * w * 0.05, m.tunge * w * 0.5, t);
    g.restore(); return;
  }
  const oy = -H * 0.32, cy = -k * w * 0.08, bo = m.boelge * w * 0.05, p = path((q) => {
    q.moveTo(-W, oy + cy); q.quadraticCurveTo(-W * 0.5, oy + k * w * 0.1 + bo * Math.sin(t * 17), 0, oy + k * w * 0.1); q.quadraticCurveTo(W * 0.5, oy + k * w * 0.1 - bo * Math.sin(t * 17), W, oy + cy);
    q.bezierCurveTo(W * (1.08 - Math.max(0, -k) * 0.2), oy + H * 1.25, -W * (1.08 - Math.max(0, -k) * 0.2), oy + H * 1.25, -W, oy + cy); q.closePath();
  });
  g.lineWidth = Math.max(4, w * 0.075); g.lineJoin = 'round'; g.strokeStyle = sk ?? c; g.stroke(p);
  fill(g, p, f.svaelg ?? '#7a2440'); g.save(); g.clip(p);
  fill(g, oval(0, oy + H * 1.02, W * 0.72, H * 0.42), f.taender === 'monster' ? '#9ed43c' : '#ff7f95'); fill(g, oval(0, oy + H * 0.98, W * 0.1, H * 0.3), 'rgba(120,30,70,.18)');
  taender(g, f.taender, W, oy, H, k * w * 0.1, w); g.restore();
  if (m.tunge > 0.1) tunge(g, W * 0.95, oy + H * 0.62, m.tunge * w * 0.62, t, f.taender === 'monster' ? '#9ed43c' : '#ff7f95');
  g.restore();
}
function taender(g: G, s: Taender, W: number, y: number, H: number, k: number, w: number) {
  const hv = '#fffaf0', d = Math.min(H * 0.34, w * 0.17);
  if (s === 'boern') fill(g, path((p) => { p.moveTo(-W * 0.72, y - 10); p.lineTo(W * 0.72, y - 10); p.lineTo(W * 0.62, y + k * 0.8 + d); p.quadraticCurveTo(0, y + k + d * 1.3, -W * 0.62, y + k * 0.8 + d); p.closePath(); }), hv);
  else if (s === 'hest') { for (const q of [-1, 0, 1]) fill(g, box(q * W * 0.34 - W * 0.16, y - 8, W * 0.32, 12 + k + d * 1.3, 5), hv); }
  else if (s === 'mus') { for (const q of [-1, 1]) fill(g, box(q * w * 0.105 - w * 0.1, y - 8, w * 0.195, 10 + k + Math.min(H * 0.5, w * 0.3), 5), hv); }
  else if (s === 'monster' || s === 'trold') {
    const op = s === 'monster' ? [[-0.62, 0.13, 1], [-0.12, 0.1, 0.65], [0.46, 0.15, 1.15]] : [[-0.3, 0.12, 0.7], [0.28, 0.1, 0.55]];
    for (const [a, b, l] of op) fill(g, path((p) => { const x = a * W, q = b * w, e = y + k * 0.7 + d * 1.5 * l; p.moveTo(x - q, y - 14); p.lineTo(x + q, y - 14); p.quadraticCurveTo(x + q * 0.8, e, x, e); p.quadraticCurveTo(x - q * 0.8, e, x - q, y - 14); }), a > 0 ? '#ffe9a8' : hv);
    for (const [a, b, l] of s === 'monster' ? [[-0.34, 0.1, 0.8], [0.2, 0.12, 1]] : [[-0.6, 0.12, 1.5], [0.6, 0.12, 1.5]]) fill(g, path((p) => { const x = a * W, q = b * w, bund = y + H * 1.05; p.moveTo(x - q, bund + 6); p.lineTo(x + q, bund + 6); p.quadraticCurveTo(x + q * 0.6, bund - d * 1.7 * l, x, bund - d * 1.8 * l); p.quadraticCurveTo(x - q * 0.6, bund - d * 1.7 * l, x - q, bund + 6); }), hv);
  } else if (s === 'hugtand') for (const q of [-0.7, -0.35, 0, 0.35, 0.7]) fill(g, path((p) => { const x = q * W, b = W * 0.15; p.moveTo(x - b, y - 12); p.lineTo(x + b, y - 12); p.lineTo(x, y + k * (1 - Math.abs(q)) + d * (Math.abs(q) > 0.5 ? 1.6 : 0.9)); p.closePath(); }), hv);
  else if (s === 'guld') { fill(g, path((p) => { p.moveTo(-W * 0.7, y - 10); p.lineTo(W * 0.7, y - 10); p.lineTo(W * 0.6, y + k * 0.8 + d); p.quadraticCurveTo(0, y + k + d * 1.3, -W * 0.6, y + k * 0.8 + d); p.closePath(); }), hv); fill(g, box(W * 0.08, y - 10, W * 0.27, 10 + k + d * 1.15, 3), '#ffc531'); fill(g, box(-W * 0.36, y - 10, W * 0.2, 12 + k + d * 1.2, 2), '#7a2440'); }
}
function tunge(g: G, b: number, y: number, l: number, t: number, c = '#ff7f95') {
  const v = Math.sin(t * 13) * l * 0.06, p = path((q) => { q.moveTo(-b / 2, y); q.lineTo(b / 2, y); q.bezierCurveTo(b / 2 + v, y + l * 0.7, b * 0.42 + v, y + l * 1.05, v, y + l * 1.05); q.bezierCurveTo(-b * 0.42 + v, y + l * 1.05, -b / 2 + v, y + l * 0.7, -b / 2, y); });
  clay(g, p, c, y, y + l * 1.05, 3); line(g, dark(c, 0.18), 2.6, (q) => { q.moveTo(0, y + 2); q.quadraticCurveTo(v * 0.5, y + l * 0.4, v, y + l * 0.7); });
}

/** Tegner ansigtet. Hovedet (og næsen) er allerede tegnet; alt her er levende. */
export function ansigt(g: G, f: Fjaes, m: Mimik, o: { blik: Blik; slags: Oeje; blink: number; t: number; /** 0–1: taler. */ tale: number; tyg: number }) {
  const K = f.kinder, { t } = o;
  if (m.roed > 0.02 && !f.skaerm) for (const s of [-1, 1]) { const x = f.mund.x + s * K.gab, gr = g.createRadialGradient(x, K.y, 0, x, K.y, K.r); gr.addColorStop(0, alpha('#ff6f86', 0.5 * Math.min(1.2, m.roed))); gr.addColorStop(1, alpha('#ff6f86', 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, K.y, K.r, 0, TAU); g.fill(); }
  if (m.sod > 0.05) { g.save(); g.globalAlpha *= clamp(m.sod) * 0.62; for (const [a, b, r] of [[-0.75, -0.1, 0.24], [0.7, 0.05, 0.27], [-0.35, 0.42, 0.2], [0.3, 0.45, 0.22], [0, -0.35, 0.16]]) fill(g, oval(f.mund.x + a * f.mund.w, f.mund.y + b * f.mund.w, r * f.mund.w * 1.25, r * f.mund.w), '#4a3f4c'); g.restore(); }
  for (let i = 0; i < f.oejne.length; i++) oeje(g, f, i, m, o.blik, o.slags, o.blink, t);
  // Bryn
  if (!f.skaerm || Math.abs(m.haeld) > 0.25) f.oejne.forEach((e, i) => { if (f.klap === i || (f.oejne.length === 3 && i === 1)) return; const s = e.x < 0 ? -1 : 1, y = e.y - e.r * 1.38 - (f.brynY ?? 0) - m.bryn * e.r * 0.42, h = m.haeld * e.r * 0.42, b = e.r * 0.78; line(g, f.skaerm ?? f.bryn, f.brynW ?? 7, (q) => { q.moveTo(e.x - s * b, y + h); q.quadraticCurveTo(e.x, y - e.r * 0.26, e.x + s * b, y - h * 0.8 + e.r * 0.1); }); });
  if (m.rynk > 0.15) { const a = f.oejne[0], b = f.oejne[f.oejne.length - 1], x = (a.x + b.x) / 2, y = (a.y + f.mund.y) / 2 - 6; g.save(); g.globalAlpha *= clamp(m.rynk) * 0.55; line(g, f.skaerm ?? dark(f.laag, 0.5), 3.4, (q) => { for (const [d, w] of [[-9, 11], [0, 14]]) { q.moveTo(x - w, y + d + 3); q.quadraticCurveTo(x, y + d - 5, x + w, y + d + 3); } }); g.restore(); }
  const mm = o.tale > 0 ? { ...m, mund: Math.max(m.mund * 0.4, 0.12 + o.tale * 0.6), bred: lerp(m.bred, 0.85, 0.5), tunge: 0, boelge: 0 } : o.tyg > 0 ? { ...m, bred: 0.55 + Math.sin(t * 15) * 0.14, kurve: 0.3 + Math.sin(t * 15) * 0.3 } : m;
  mund(g, f, mm, t);
  if (m.savl > 0.05) { const l = m.savl * (26 + Math.sin(t * 3) * 7), x = f.mund.x + f.mund.w * 0.42 * m.bred, y = f.mund.y + f.mund.w * 0.12; fill(g, path((p) => { p.moveTo(x - 5, y); p.quadraticCurveTo(x - 4, y + l * 0.6, x - 7, y + l); p.arc(x, y + l, 7, Math.PI, 0, true); p.quadraticCurveTo(x + 4, y + l * 0.6, x + 5, y); p.closePath(); }), 'rgba(150,215,255,.9)'); fill(g, circle(x - 2, y + l, 2.4), '#fff'); }
  if (m.taarer > 0.1) for (const e of [f.oejne[0], f.oejne[f.oejne.length - 1]]) for (let i = 0; i < 2; i++) { const q = (t * 1.5 + i * 0.5) % 1, s = e.x < 0 ? -1 : 1, x = e.x + s * e.r * (0.6 + q * 0.35), y = e.y + e.r * 0.7 + q * 62; g.save(); g.globalAlpha *= clamp(m.taarer) * Math.min(1, (1 - q) * 3); fill(g, path((p) => { p.moveTo(x, y - 13); p.quadraticCurveTo(x + 10, y + 2, x, y + 7); p.quadraticCurveTo(x - 10, y + 2, x, y - 13); }), '#6cc9fb'); g.restore(); }
}

/** Store ansigter til Ansigtsspejlet: øjenbryn, øjne, mund og hoved kan skiftes hver for sig, og figuren lever imens. */
import type { G } from '../engine/scene';
import { TAU, clamp, dark, lerp, light, mix } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { INK, PAL, blinkAt, box, cheeks, circle, clay, fill, gloss, line, oval, path, poly, shadow } from './kit';
import { FOTO } from './venner';
import { krus } from './folk';
import { store } from '../store';

export const BRYN = ['rolig', 'op', 'ned', 'skraa'] as const, OEJNE = ['aabne', 'store', 'glade', 'ned'] as const, MUND = ['smil', 'grin', 'sur', 'taender', 'o', 'boelge'] as const, HOVED = ['lige', 'op', 'ned'] as const;
export interface Ansigt { b: (typeof BRYN)[number]; e: (typeof OEJNE)[number]; m: (typeof MUND)[number]; h: (typeof HOVED)[number] }
export type Del = keyof Ansigt;
export const DELE: { [K in Del]: readonly Ansigt[K][] } = { b: BRYN, e: OEJNE, m: MUND, h: HOVED };
export const FOELELSER = ['glad', 'ked', 'vred', 'bange', 'overrasket', 'stolt', 'genert'] as const;
export type Foel = (typeof FOELELSER)[number];
/**
 * Hvad føler man med det ansigt? Få, tydelige træk afgør det, og nogle ansigter kan betyde to ting (tom = det kan man ikke se).
 * Vred: brynene ned og munden stram. Ked: skrå bryn og hængende mund. Bange: skrå bryn og store øjne. Overrasket: høje bryn eller store øjne og rund mund.
 */
export function foeler({ b, e, m, h }: Ansigt): Foel[] {
  const smil = m === 'smil' || m === 'grin', r: Foel[] = [];
  if (smil && (b === 'rolig' || b === 'op') && e !== 'ned') { if (h === 'op') r.push('stolt'); if (h !== 'ned') r.push('glad'); if (m === 'grin' && e === 'store' && b === 'op') r.push('overrasket'); }
  if (smil && h === 'ned' && e !== 'store' && b !== 'ned') r.push('genert');
  if (b === 'ned' && (m === 'sur' || m === 'taender') && e !== 'glade') r.push('vred');
  if (b === 'skraa' && m === 'sur' && e !== 'glade') r.push('ked');
  if (b === 'skraa' && ((e === 'store' && !smil) || (e === 'aabne' && (m === 'boelge' || m === 'taender')))) r.push('bange');
  if (b === 'op' && e === 'store' && m === 'boelge') r.push('bange');
  if (m === 'o' && b !== 'ned' && b !== 'skraa' && (e === 'store' || (e === 'aabne' && b === 'op'))) r.push('overrasket');
  return r;
}
/** Det tydeligste ansigt for hver følelse. */
export const REN: Record<Foel, Ansigt> = {
  glad: { b: 'rolig', e: 'aabne', m: 'smil', h: 'lige' }, ked: { b: 'skraa', e: 'aabne', m: 'sur', h: 'lige' }, vred: { b: 'ned', e: 'aabne', m: 'taender', h: 'lige' }, bange: { b: 'skraa', e: 'store', m: 'boelge', h: 'lige' },
  overrasket: { b: 'op', e: 'store', m: 'o', h: 'lige' }, stolt: { b: 'rolig', e: 'aabne', m: 'smil', h: 'op' }, genert: { b: 'skraa', e: 'ned', m: 'smil', h: 'ned' },
};

export const PERSONER = ['elin', 'rim', 'konge', 'kanin', 'raev', 'killing', 'drage', 'bjoern', 'sol', 'robot'] as const;
export type Person = (typeof PERSONER)[number];

/** Ansigtets bevægelse: brynene glider på plads, og resten popper, når det skiftes. */
export class Mimik {
  t = Math.random() * 9; nu: Ansigt; private loeft = 0; private haeld = 0; private bue = 0.5; private vid = 1; private pup = 0.95; private laag = 0; private glad = 0; hoved = 0; pop = { b: 0, e: 0, m: 0, h: 0 };
  /** Figuren spiller følelsen: 0–1. */ spil = 0; foel: Foel | null = null; blik = { x: 0, y: 0 };
  constructor(a: Ansigt) { this.nu = { ...a }; for (let i = 0; i < 60; i++) this.step(1 / 30); this.pop = { b: 0, e: 0, m: 0, h: 0 }; }
  saet<K extends Del>(d: K, v: Ansigt[K]) { if (this.nu[d] !== v) { this.nu[d] = v; this.pop[d] = 1; } }
  step(dt: number) {
    this.t += dt; const k = 1 - Math.exp(-13 * dt), { b, e, h } = this.nu, B = { rolig: [0, 0, 0.55], op: [1, 0, 1], ned: [-0.55, 1, 0.1], skraa: [0.3, -1.35, 0.3] }[b], E = { aabne: [1, 0.92, 0, 0], store: [1.42, 0.6, 0, 0], glade: [1, 0.9, 0, 1], ned: [1.02, 0.8, 0.5, 0] }[e];
    this.loeft = lerp(this.loeft, B[0], k); this.haeld = lerp(this.haeld, B[1], k); this.bue = lerp(this.bue, B[2], k); this.vid = lerp(this.vid, E[0], k); this.pup = lerp(this.pup, E[1], k); this.laag = lerp(this.laag, E[2], k); this.glad = lerp(this.glad, E[3], k);
    this.hoved = lerp(this.hoved, h === 'op' ? 1 : h === 'ned' ? -1 : 0, 1 - Math.exp(-8 * dt)); for (const d of ['b', 'e', 'm', 'h'] as const) this.pop[d] = Math.max(0, this.pop[d] - dt * 3);
  }
  /** Ørerne: 1 = oppe, −1 = hænger. */
  get oere() { const { b, m, h } = this.nu; return clamp((b === 'op' ? 0.6 : b === 'skraa' ? -0.6 : b === 'ned' ? -0.3 : 0.1) + (m === 'smil' || m === 'grin' ? 0.35 : m === 'o' ? 0.4 : -0.35) + (h === 'ned' ? -0.4 : h === 'op' ? 0.3 : 0), -1, 1); }
  private hop(v: number) { return 1 + Math.sin(v * Math.PI) * 0.35; }

  bryn(g: G, K: Skelet, c = K.bryn) {
    g.save(); const p = this.hop(this.pop.b), y = K.ey - K.r * 1.95 - this.loeft * 17; g.translate(0, y); g.scale(1, p);
    for (const s of [-1, 1]) line(g, c, K.bw ?? 9.5, (q) => { const x = s * K.gap / 2, i = x - s * 23, o = x + s * 25; q.moveTo(i, this.haeld * 13); q.quadraticCurveTo(x + s * 2, -10 - this.bue * 15 + this.haeld * 2, o, -this.haeld * 11 + this.bue * 2); }); g.restore();
  }
  oejne(g: G, K: Skelet) {
    const r = K.r, b = Math.max(blinkAt(this.t, K.gap), 0), p = this.hop(this.pop.e), ned = this.nu.e === 'ned' ? 1 : 0;
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * K.gap / 2, K.ey); g.scale(p, p);
      if (this.glad > 0.5 || b > 0.85) { line(g, K.streg, r * 0.46, (q) => { if (this.glad > 0.5) { q.moveTo(-r * 1.1, r * 0.45); q.bezierCurveTo(-r * 0.7, -r * 0.95, r * 0.7, -r * 0.95, r * 1.1, r * 0.45); } else { q.moveTo(-r, r * 0.1); q.quadraticCurveTo(0, r * 0.8, r, r * 0.1); } }); g.restore(); continue; }
      const w = r * 1.22 * this.vid, h = r * 1.4 * this.vid * (1 - b); fill(g, oval(0, 0, w + 2.4, h + 2.4), K.kant ?? 'rgba(59,47,74,.28)'); const hvid = oval(0, 0, w, h); fill(g, hvid, K.hvid ?? '#ffffff');
      g.save(); g.clip(hvid); const lx = this.blik.x * r * 0.3 + ned * -r * 0.28, ly = this.blik.y * r * 0.3 + ned * r * 0.55, q = r * this.pup; g.translate(lx, ly);
      fill(g, oval(0, 0, q, q * 1.14), K.iris ?? INK); fill(g, circle(-q * 0.28, -q * 0.42, q * 0.34), '#ffffff'); g.globalAlpha *= 0.8; fill(g, circle(q * 0.34, q * 0.44, q * 0.16), '#ffffff'); g.restore();
      const l = this.laag; if (l > 0.03) { g.save(); g.beginPath(); g.ellipse(0, 0, w + 3, h + 3, 0, 0, TAU); g.clip(); fill(g, box(-w - 6, -h - 8, w * 2 + 12, h * 2 * l + 8, 0), K.hud); g.restore(); line(g, K.streg, r * 0.24, (c) => { const y = -h + h * 2 * l; c.moveTo(-w * 0.98, y - 1); c.quadraticCurveTo(0, y + 5, w * 0.98, y - 1); }); }
      g.restore();
    }
  }
  mund(g: G, K: Skelet, uden?: boolean) { if (uden) return; g.save(); const p = this.hop(this.pop.m); g.translate(0, K.my); g.scale(p, p); mund(g, this.nu.m, this.t, K.streg, this.spil); g.restore(); }
}
/** Munden for sig, 60 bred, origo midt i. */
export function mund(g: G, m: Ansigt['m'], t: number, c = INK, tale = 0) {
  if (m === 'smil') line(g, c, 7.5, (q) => { q.moveTo(-28, -6); q.quadraticCurveTo(0, 23, 28, -6); });
  else if (m === 'sur') line(g, c, 7.5, (q) => { q.moveTo(-26, 12); q.quadraticCurveTo(0, -15, 26, 12); });
  else if (m === 'boelge') line(g, c, 7, (q) => { for (let i = 0; i <= 24; i++) q.lineTo(-28 + i * 56 / 24, Math.sin(i * 0.79 + t * 9) * 5.5); });
  else if (m === 'grin') { const h = 34 + Math.abs(Math.sin(t * 7)) * 9 * tale, p = path((q) => { q.moveTo(-36, -13); q.quadraticCurveTo(0, -4, 36, -13); q.bezierCurveTo(37, h, -37, h, -36, -13); }); fill(g, p, '#8c2f45'); g.save(); g.clip(p); fill(g, oval(0, h * 0.66, 21, 13), '#ff7f8f'); fill(g, path((q) => { q.moveTo(-36, -16); q.lineTo(36, -16); q.lineTo(33, 0); q.quadraticCurveTo(0, 8, -33, 0); }), '#fffdf6'); g.restore(); g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = 4.5; g.stroke(p); }
  else if (m === 'taender') { const p = box(-33, -14, 66, 29, 13); fill(g, p, '#fffdf6'); g.save(); g.clip(p); line(g, 'rgba(59,47,74,.45)', 3, (q) => { q.moveTo(-34, 0.5); q.lineTo(34, 0.5); for (const x of [-20, -7, 7, 20]) { q.moveTo(x, -15); q.lineTo(x, 16); } }); g.restore(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(p); }
  else { const p = oval(0, 1, 16 + Math.sin(t * 6) * tale * 2, 21 + Math.sin(t * 6) * tale * 3); fill(g, p, '#8c2f45'); g.save(); g.clip(p); fill(g, oval(0, 18, 12, 10), '#ff7f8f'); g.restore(); g.strokeStyle = c; g.lineWidth = 5.5; g.stroke(p); }
}
interface Skelet { ey: number; gap: number; r: number; my: number; streg: string; bryn: string; hud: string; hvid?: string; iris?: string; kant?: string; bw?: number }
type Ud = (g: G, m: Mimik) => void;
/** bag: bag hovedet (hår, ører). hoved: selve hovedet. midt: det, der følger ansigtet, men ligger under øjnene (snude, maske). for: hår og krone foran. krop: skuldre og tøj. */
interface Portraet { K: () => Skelet; bag?: Ud; hoved: Ud; midt?: Ud; naese: Ud; for?: Ud; krop: Ud; kind?: string }

const W = '#fffaf0';
const HO = path((p) => { p.moveTo(0, -104); p.bezierCurveTo(66, -104, 108, -64, 108, -8); p.bezierCurveTo(108, 58, 62, 98, 0, 98); p.bezierCurveTo(-62, 98, -108, 58, -108, -8); p.bezierCurveTo(-108, -64, -66, -104, 0, -104); });
const HU = path((p) => { p.moveTo(-98, -22); p.bezierCurveTo(-100, 58, -52, 100, 0, 100); p.bezierCurveTo(52, 100, 100, 58, 98, -22); p.bezierCurveTo(92, -110, -92, -110, -98, -22); });
const skuldre = (g: G, c: string, y = 92) => clay(g, path((p) => { p.moveTo(-34, y - 6); p.bezierCurveTo(-70, y + 4, -122, y + 16, -128, 210); p.lineTo(128, 210); p.bezierCurveTo(122, y + 16, 70, y + 4, 34, y - 6); p.closePath(); }), c, y, 210, 8);
const oere = (g: G, x: number, y: number, r: number, w: number, h: number, c: string, inde: string, spids = 0) => { g.save(); g.translate(x, y); g.rotate(r); const f = (k: number) => path((p) => { p.moveTo(-w * k, 6); p.bezierCurveTo(-w * k * (1.25 - spids * 0.35), -h * k * 0.62, -w * k * (0.75 - spids * 0.6), -h * k, 0, -h * k); p.bezierCurveTo(w * k * (0.75 - spids * 0.6), -h * k, w * k * (1.25 - spids * 0.35), -h * k * 0.62, w * k, 6); p.quadraticCurveTo(0, 18 * k, -w * k, 6); }); clay(g, f(1), c, -h, 14, 5); fill(g, f(0.58), inde); g.restore(); };
const naese = (c: string, y = 26, r = 13): Ud => (g) => { fill(g, path((p) => { p.moveTo(-r, y - r * 0.5); p.quadraticCurveTo(0, y - r * 1.1, r, y - r * 0.5); p.quadraticCurveTo(r * 0.8, y + r * 0.5, 0, y + r * 0.8); p.quadraticCurveTo(-r * 0.8, y + r * 0.5, -r, y - r * 0.5); }), c); gloss(g, -4, y - 5, 4, 2.4); };
const menneskenaese = (skin: string): Ud => (g) => line(g, dark(skin, 0.24), 5.5, (q) => { q.moveTo(-7, 22); q.quadraticCurveTo(0, 30, 7, 22); });
const snude = (c: string, y = 48, rx = 50, ry = 36): Ud => (g) => clay(g, oval(0, y, rx, ry), c, y - ry, y + ry, 4);
const knurhaar: Ud = (g) => { for (const s of [-1, 1]) for (const k of [-9, 8]) line(g, 'rgba(107,67,88,.35)', 3.5, (q) => { q.moveTo(s * 66, 36 + k * 0.4); q.lineTo(s * 118, 36 + k * 1.4); }); };
const hud = (skin: string, fregner = false): Ud => (g) => { for (const s of [-1, 1]) clay(g, oval(s * 97, 4, 18, 23), skin, -19, 27, 3); clay(g, HU, skin, -96, 100, 7); if (fregner) for (const s of [-1, 1]) for (const [x, y] of [[-9, 0], [4, -7], [8, 6]]) fill(g, circle(s * 63 + x, 32 + y, 3), 'rgba(170,96,60,.42)'); };
const krone = (g: G, y: number, c: string, sten: string, t = 0) => { clay(g, path((p) => { p.moveTo(-62, y + 6); p.lineTo(-70, y - 48); p.lineTo(-36, y - 22); p.lineTo(0, y - 60); p.lineTo(36, y - 22); p.lineTo(70, y - 48); p.lineTo(62, y + 6); p.quadraticCurveTo(0, y + 20, -62, y + 6); }), c, y - 60, y + 14, 5); for (const [x, d] of [[-70, -50], [0, -62], [70, -50]]) clay(g, circle(x, y + d, 8), sten, y + d - 8, y + d + 8, 2); for (const x of [-34, 0, 34]) fill(g, circle(x, y - 2 + (x ? 0 : 4), 7), x ? PAL.blue : PAL.red); void t; };
const K0 = { ey: -10, gap: 88, r: 17, my: 60, streg: INK };

const P: Record<Person, Portraet> = {
  elin: { K: () => ({ ...K0, my: 58, bryn: dark(store.hair, 0.42), hud: light(store.skin, 0.02) }),
    bag: (g, m) => { const c = store.hair, v = Math.sin(m.t * 1.6) * 0.06 - m.hoved * 0.05; g.save(); g.translate(24, -112); g.rotate(v); clay(g, path((q) => { q.moveTo(-24, 12); q.bezierCurveTo(-20, -56, 78, -62, 116, -8); q.bezierCurveTo(146, 40, 130, 100, 152, 144); q.bezierCurveTo(126, 160, 100, 156, 88, 138); q.bezierCurveTo(92, 84, 76, 36, 24, 20); q.closePath(); }), c, -56, 156, 8); line(g, dark(c, 0.18), 6, (q) => { q.moveTo(14, -10); q.bezierCurveTo(68, -34, 104, 10, 110, 76); q.quadraticCurveTo(112, 112, 126, 146); }); g.restore(); clay(g, oval(0, -26, 106, 96), dark(c, 0.1), -122, 70, 6); },
    hoved: (g) => hud(store.skin, true)(g, null!), naese: (g) => menneskenaese(store.skin)(g, null!),
    for: (g) => { const c = store.hair; clay(g, path((q) => { q.moveTo(-102, 12); q.bezierCurveTo(-132, -168, 132, -168, 102, 12); q.bezierCurveTo(98, -22, 92, -44, 76, -64); q.bezierCurveTo(58, -68, 50, -78, 44, -92); q.bezierCurveTo(12, -64, -40, -58, -74, -70); q.bezierCurveTo(-90, -48, -94, -14, -102, 12); }), c, -126, 12, 8); line(g, dark(c, 0.18), 5, (q) => { q.moveTo(40, -96); q.quadraticCurveTo(32, -118, 22, -124); q.moveTo(12, -86); q.quadraticCurveTo(-34, -80, -66, -92); }); gloss(g, -40, -102, 28, 8, -0.35, 0.32); g.save(); g.translate(20, -128); g.rotate(0.16); ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((k, i) => { const h = 18 - Math.abs(i - 2.5) * 1.4; clay(g, box(-45 + i * 15, -h, 18, h * 2, 9), k, -h, h, 3); }); g.restore(); },
    krop: (g) => { clay(g, box(-26, 70, 52, 50, 16), dark(store.skin, 0.06), 70, 120, 2); skuldre(g, store.dress, 106); line(g, light(store.dress, 0.5), 9, (q) => { q.moveTo(-40, 104); q.quadraticCurveTo(0, 138, 40, 104); }); } },
  rim: { K: () => ({ ...K0, my: 58, bryn: '#2f3a78', hud: '#ffe3d2' }),
    bag: (g, m) => { const v = Math.sin(m.t * 1.4) * 4; clay(g, path((q) => { q.moveTo(0, -128); q.bezierCurveTo(-140, -128, -134, 20, -126 + v, 168); q.quadraticCurveTo(-92, 188, -60, 170); q.lineTo(60, 170); q.quadraticCurveTo(92, 188, 126 + v, 168); q.bezierCurveTo(134, 20, 140, -128, 0, -128); }), '#3b478f', -128, 180, 8); for (const s of [-1, 1]) fill(g, path((q) => { q.moveTo(s * 124 + v, 120); q.quadraticCurveTo(s * 92, 110, s * 62, 126); q.lineTo(s * 60, 170); q.quadraticCurveTo(s * 92, 188, s * 126 + v, 168); q.closePath(); }), '#9fd4f5'); },
    hoved: hud('#ffdcc8'), naese: menneskenaese('#ffdcc8'),
    for: (g) => { clay(g, path((q) => { q.moveTo(-104, 34); q.bezierCurveTo(-136, -168, 136, -168, 104, 34); q.bezierCurveTo(98, -14, 88, -46, 0, -82); q.bezierCurveTo(-88, -46, -98, -14, -104, 34); }), '#3b478f', -126, 34, 8); gloss(g, -46, -92, 24, 8, -0.5, 0.3); for (const [x, h, r] of [[-54, 40, -0.3], [-28, 56, -0.14], [0, 74, 0], [28, 56, 0.14], [54, 40, 0.3]]) { g.save(); g.translate(x, -104 + Math.abs(x) * 0.22); g.rotate(r); clay(g, poly(-12, 0, -9, -h * 0.7, 0, -h, 9, -h * 0.7, 12, 0), '#a9e4ff', -h, 0, 3); fill(g, poly(-6, -4, -4, -h * 0.62, 0, -h * 0.8, -1, -4), 'rgba(255,255,255,.75)'); g.restore(); } clay(g, path((q) => { q.moveTo(-70, -86); q.quadraticCurveTo(0, -112, 70, -86); q.lineTo(68, -72); q.quadraticCurveTo(0, -98, -68, -72); q.closePath(); }), '#d9f3ff', -108, -72, 3); },
    krop: (g) => { clay(g, box(-24, 74, 48, 44, 14), '#f5cdb8', 74, 118, 2); skuldre(g, '#3f63c8', 108); clay(g, path((q) => { q.moveTo(-78, 112); q.quadraticCurveTo(0, 158, 78, 112); q.lineTo(88, 136); q.quadraticCurveTo(0, 190, -88, 136); q.closePath(); }), '#eaf7ff', 112, 180, 4); } },
  konge: { K: () => ({ ...K0, ey: -16, my: 52, bryn: '#8a4a20', hud: '#ffd3b5', bw: 13 }),
    bag: (g) => { clay(g, krus(0, 0, 104, 92, 12, 20), '#9a5426', -110, 112, 7); },
    hoved: (g) => { hud('#ffcfae')(g, null!); clay(g, path((q) => { q.moveTo(-104, -4); q.bezierCurveTo(-84, 22, -54, 24, -32, 20); q.quadraticCurveTo(0, 8, 32, 20); q.bezierCurveTo(54, 24, 84, 22, 104, -4); q.bezierCurveTo(116, 70, 84, 128, 52, 134); q.quadraticCurveTo(28, 158, 0, 146); q.quadraticCurveTo(-28, 158, -52, 134); q.bezierCurveTo(-84, 128, -116, 70, -104, -4); }), '#b0622c', 0, 150, 7); }, midt: (g) => { fill(g, oval(0, 54, 45, 30), '#ffd9be'); },
    naese: (g) => { clay(g, oval(0, 14, 17, 14), '#f7b18c', 0, 28, 3); for (const s of [-1, 1]) clay(g, path((q) => { q.moveTo(0, 28); q.quadraticCurveTo(s * 26, 20, s * 50, 40); q.quadraticCurveTo(s * 28, 44, 0, 34); }), '#a0541f', 22, 42, 2); },
    for: (g, m) => { clay(g, path((q) => { q.moveTo(-100, -26); q.bezierCurveTo(-104, -122, 104, -122, 100, -26); q.bezierCurveTo(80, -66, 48, -78, 0, -78); q.bezierCurveTo(-48, -78, -80, -66, -100, -26); }), '#9a5426', -104, -26, 5); krone(g, -88 - (m.nu.b === 'op' ? m.pop.b * 26 : 0) - (m.foel === 'overrasket' ? Math.abs(Math.sin(m.t * 6)) * 16 * m.spil : 0), '#ffcb3a', PAL.red); },
    krop: (g) => { skuldre(g, '#d23f4a', 104); clay(g, path((q) => { q.moveTo(-104, 122); q.quadraticCurveTo(0, 172, 104, 122); q.lineTo(118, 158); q.quadraticCurveTo(0, 214, -118, 158); q.closePath(); }), '#ffffff', 122, 206, 4); for (const [x, y] of [[-84, 146], [-46, 166], [0, 176], [46, 166], [84, 146]]) fill(g, oval(x, y, 4, 7), INK); } },
  kanin: { K: () => ({ ...K0, my: 62, bryn: '#8a5f3c', hud: '#f3dcc2' }),
    bag: (g, m) => { for (const s of [-1, 1]) oere(g, s * 44, -82, s * (0.14 + clamp(-m.oere) * 1.5 + clamp(0.3 - m.oere) * 0.2) + Math.sin(m.t * 2.3 + s) * 0.04, 27, 116 + m.oere * 14, '#f0d3b4', '#ffb3bd'); },
    hoved: (g) => { clay(g, HO, '#f0d3b4', -104, 98, 8); g.save(); g.clip(HO); fill(g, oval(0, -84, 17, 62), '#fff6ea'); g.restore(); }, midt: snude('#fff6ea', 54, 56, 38), naese: naese('#ff8fa6', 22),
    krop: (g) => { skuldre(g, '#f0d3b4', 88); clay(g, oval(0, 178, 56, 62), '#fff6ea', 116, 240, 4); clay(g, path((q) => { for (const s of [-1, 1]) { q.moveTo(0, 104); q.quadraticCurveTo(s * 30, 76, s * 56, 92); q.quadraticCurveTo(s * 62, 112, s * 54, 128); q.quadraticCurveTo(s * 28, 130, 0, 108); } }), PAL.blue, 84, 130, 4); clay(g, circle(0, 107, 12), PAL.yellow, 95, 119, 3); } },
  raev: { K: () => ({ ...K0, my: 62, bryn: '#7a4038', hud: '#ffab74' }),
    bag: (g, m) => { for (const s of [-1, 1]) oere(g, s * 66, -72, s * (0.3 + clamp(-m.oere) * 0.85), 40, 88, '#ff9350', '#7a5058', 0.9); },
    hoved: (g) => { clay(g, HO, '#ff9350', -104, 98, 8); g.save(); g.clip(HO); for (const s of [-1, 1]) fill(g, path((p) => { p.moveTo(0, 12); p.bezierCurveTo(s * 40, 10, s * 64, -14, s * 120, -10); p.lineTo(s * 116, 110); p.lineTo(0, 110); p.closePath(); }), '#fff3e2'); g.restore(); }, naese: naese('#5a4358', 20),
    krop: (g) => { skuldre(g, '#ff9350', 88); clay(g, path((q) => { q.moveTo(-54, 96); q.quadraticCurveTo(0, 126, 54, 96); q.quadraticCurveTo(48, 176, 0, 196); q.quadraticCurveTo(-48, 176, -54, 96); }), '#fff3e2', 96, 196, 4); clay(g, path((q) => { q.moveTo(-82, 92); q.quadraticCurveTo(0, 132, 82, 92); q.quadraticCurveTo(92, 112, 78, 122); q.quadraticCurveTo(0, 160, -78, 122); q.quadraticCurveTo(-92, 112, -82, 92); }), PAL.green, 92, 146, 4); } },
  killing: { K: () => ({ ...K0, my: 60, bryn: '#7d7296', hud: '#ddd6e8', iris: '#33506e' }),
    bag: (g, m) => { for (const s of [-1, 1]) oere(g, s * 66, -70, s * (0.34 + clamp(-m.oere) * 0.95) + (s > 0 ? Math.max(0, Math.sin(m.t * 1.9) - 0.94) * 4 : 0), 38, 78, '#cfc7dc', '#ffb3c6', 0.85); },
    hoved: (g) => { clay(g, HO, '#cfc7dc', -104, 98, 8); g.save(); g.clip(HO); for (const x of [-24, 0, 24]) line(g, '#aea3c2', 11, (q) => { q.moveTo(x, -112); q.lineTo(x * 0.72, -70 + Math.abs(x) * 0.5); }); for (const s of [-1, 1]) for (const y of [4, 28]) line(g, '#aea3c2', 9, (q) => { q.moveTo(s * 116, y); q.lineTo(s * 92, y + 5); }); g.restore(); }, midt: (g, m) => { snude('#fffaf4', 54, 52, 36)(g, m); knurhaar(g, m); }, naese: naese('#ff8fa6', 21, 11),
    krop: (g) => { skuldre(g, '#cfc7dc', 88); clay(g, oval(0, 180, 54, 62), '#fffaf4', 118, 242, 4); clay(g, box(-60, 92, 120, 24, 12), PAL.pink, 92, 116, 4); clay(g, circle(0, 124, 16), '#ffcb3a', 108, 140, 4); fill(g, circle(0, 130, 4), '#a86d10'); } },
  drage: { K: () => ({ ...K0, ey: -14, my: 64, bryn: '#2f7a58', hud: '#8fdab0' }),
    bag: (g, m) => { for (const s of [-1, 1]) { g.save(); g.translate(s * 98, -4); g.rotate(s * (clamp(-m.oere) * 0.7 - 0.1)); clay(g, path((p) => { p.moveTo(0, -20); p.quadraticCurveTo(s * 40, -52, s * 56, -34); p.quadraticCurveTo(s * 44, -18, s * 56, 2); p.quadraticCurveTo(s * 32, 0, 0, 20); }), '#a98be8', -46, 20, 4); g.restore(); clay(g, path((p) => { p.moveTo(s * 34, -86); p.quadraticCurveTo(s * 44, -138, s * 72, -146); p.quadraticCurveTo(s * 80, -112, s * 66, -72); }), '#ffe9b8', -146, -72, 4); } for (const [x, h] of [[-22, 34], [0, 46], [22, 34]]) clay(g, path((p) => { p.moveTo(x - 15, -92); p.quadraticCurveTo(x, -98 - h, x + 15, -92); }), '#ff9350', -98 - h, -92, 3); },
    hoved: (g) => { clay(g, HO, '#6cc99a', -104, 98, 8); for (const [x, y, r] of [[-72, -46, 8], [-58, -66, 5.5], [74, -40, 8], [62, -62, 5]]) fill(g, circle(x, y, r), '#57b585'); }, midt: snude('#9adbb2', 50, 66, 42), naese: (g) => { for (const s of [-1, 1]) fill(g, oval(s * 16, 26, 5, 7, s * 0.3), '#3f8a66'); },
    krop: (g) => { skuldre(g, '#6cc99a', 88); clay(g, oval(0, 184, 56, 72), '#fff0c8', 112, 256, 4); for (const y of [140, 164, 188]) line(g, '#e8d090', 4, (q) => { q.moveTo(-40, y); q.quadraticCurveTo(0, y + 10, 40, y); }); } },
  bjoern: { K: () => ({ ...K0, my: 62, bryn: '#6b4426', hud: '#ff7a70' }),
    bag: (g, m) => { for (const s of [-1, 1]) { const y = -78 + clamp(-m.oere) * 18; clay(g, circle(s * 74, y, 34), '#c48a5a', y - 34, y + 34, 6); fill(g, circle(s * 74, y + 3, 18), '#f7dfc0'); } },
    hoved: (g) => clay(g, HO, '#c48a5a', -104, 98, 8), midt: (g) => { clay(g, path((p) => { p.moveTo(0, -34); p.bezierCurveTo(40, -58, 104, -48, 108, -14); p.bezierCurveTo(106, 24, 70, 32, 40, 26); p.quadraticCurveTo(14, 20, 0, 6); p.quadraticCurveTo(-14, 20, -40, 26); p.bezierCurveTo(-70, 32, -106, 24, -108, -14); p.bezierCurveTo(-104, -48, -40, -58, 0, -34); }), PAL.red, -52, 30, 5); clay(g, oval(0, 56, 52, 36), '#f7dfc0', 20, 92, 4); }, naese: naese('#5a4358', 26),
    krop: (g) => { clay(g, path((p) => { p.moveTo(-90, 96); p.quadraticCurveTo(-164, 130, -160, 214); p.lineTo(160, 214); p.quadraticCurveTo(164, 130, 90, 96); p.closePath(); }), '#3f8fe8', 96, 214, 7); skuldre(g, '#c48a5a', 94); clay(g, path((p) => { p.moveTo(-76, 94); p.quadraticCurveTo(0, 130, 76, 94); p.quadraticCurveTo(84, 116, 64, 124); p.quadraticCurveTo(0, 152, -64, 124); p.quadraticCurveTo(-84, 116, -76, 94); }), '#3f8fe8', 94, 142, 4); clay(g, circle(0, 172, 28), '#ffcb3a', 144, 200, 4); g.save(); g.translate(0, 172); g.beginPath(); starPath(g, 18); g.fillStyle = W; g.fill(); g.restore(); } },
  sol: { K: () => ({ ...K0, my: 58, bryn: '#7a3a18', hud: '#c98a5c', kant: 'rgba(60,30,30,.35)' }),
    bag: (g, m) => clay(g, krus(0, -8, 122, 112, 13, 26, Math.sin(m.t * 1.2) * 0.02), '#e0702c', -146, 140, 8),
    hoved: hud('#c4855a'), naese: menneskenaese('#b0744c'),
    for: (g) => { clay(g, krus(0, -92, 88, 26, 11, 17), '#e0702c', -136, -52, 5); for (let i = -3; i <= 3; i++) { g.save(); g.translate(i * 21, -122 + Math.abs(i) * 5); g.rotate(i * 0.2); clay(g, poly(-9, 4, 0, -36 + Math.abs(i) * 5, 9, 4), '#ffb52e', -36, 4, 2); g.restore(); } clay(g, path((p) => { p.moveTo(-36, -110); p.quadraticCurveTo(-34, -148, 0, -148); p.quadraticCurveTo(34, -148, 36, -110); p.closePath(); }), '#ffcb3a', -148, -110, 4); clay(g, path((p) => { p.moveTo(-84, -96); p.quadraticCurveTo(0, -128, 84, -96); p.lineTo(82, -84); p.quadraticCurveTo(0, -114, -82, -84); p.closePath(); }), '#ffcb3a', -120, -84, 3); },
    krop: (g) => { clay(g, box(-24, 74, 48, 44, 14), '#b0744c', 74, 118, 2); skuldre(g, '#ff9a3d', 108); for (const s of [-1, 1]) clay(g, circle(s * 92, 150, 36), '#ffb04a', 114, 186, 6); clay(g, circle(0, 128, 17), '#ffcb3a', 111, 145, 4); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; fill(g, circle(Math.cos(a) * 21, 128 + Math.sin(a) * 21, 6), W); } fill(g, circle(0, 128, 11), '#ffcb3a'); } },
  robot: { K: () => ({ ey: -14, gap: 86, r: 16, my: 44, streg: '#7ff0ff', bryn: '#7ff0ff', hud: '#38456b', hvid: '#7ff0ff', iris: '#27406b', kant: 'rgba(127,240,255,.25)' }),
    bag: (g, m) => { const v = Math.sin(m.t * 3) * 4 + m.oere * 4; line(g, '#8d94ab', 9, (q) => { q.moveTo(0, -96); q.quadraticCurveTo(v, -120, v * 1.4, -142); }); clay(g, circle(v * 1.4, -148, 17), m.nu.b === 'ned' ? '#ff3b3b' : PAL.pink, -165, -131, 4); for (const s of [-1, 1]) clay(g, box(s * 116 - 15, -30, 30, 62, 11), '#ff9a5a', -30, 32, 5); },
    hoved: (g) => { clay(g, box(-108, -104, 216, 198, 54), '#7fd0d8', -104, 94, 9); clay(g, box(-88, -78, 176, 150, 38), '#38456b', -78, 72, 4); gloss(g, -58, -62, 22, 7, -0.2, 0.18); }, naese: () => {}, kind: '#ff7fd0',
    krop: (g) => { clay(g, box(-22, 82, 44, 34, 8), '#8d94ab', 82, 116, 3); clay(g, box(-104, 106, 208, 130, 34), '#7fd0d8', 106, 236, 8); clay(g, box(-52, 136, 104, 60, 16), W, 136, 196, 3); g.save(); g.translate(-22, 166); g.beginPath(); heartPath(g, 15); g.fillStyle = '#ff6b8e'; g.fill(); g.restore(); for (const [x, c] of [[12, PAL.yellow], [34, PAL.green]] as const) fill(g, circle(x, 166, 8), c); } },
};
/** Et portræt: hovedets midte er origo, ca. 220 bredt, og skuldrene går ned til 210. klip: hvor langt ned kroppen ses. */
export function portraet(g: G, id: Person, m: Mimik) {
  const p = P[id], K = p.K(), t = m.t, h = m.hoved, s = m.spil, f = m.foel, S = Math.sin; let dx = 0, dy = S(t * 2.1) * 1.8, r = S(t * 1.2) * 0.012;
  if (f && s > 0) {
    if (f === 'glad') { dy -= Math.abs(S(t * 7)) * 22 * s; r += S(t * 7) * 0.07 * s; } else if (f === 'ked') { dy += 10 * s; r += S(t * 1.6) * 0.03 * s; } else if (f === 'vred') { dx += S(t * 42) * 4 * s; dy += 5 * s; }
    else if (f === 'bange') { dx += S(t * 48) * 3.4 * s; dy += (26 + S(t * 1.8) * 26) * s; } else if (f === 'overrasket') { dy -= Math.max(0, S(t * 5)) * 26 * s; } else if (f === 'stolt') { dy -= 10 * s; r += S(t * 2.4) * 0.05 * s; } else { r += (0.1 + S(t * 1.7) * 0.1) * s; dy += 10 * s; }
  }
  g.save(); g.translate(dx * 0.5, dy * 0.5); p.krop(g, m); if (f === 'stolt' && s > 0) medalje(g, t, s); g.restore();
  g.save(); g.translate(dx, dy - h * 9); g.translate(0, 90); g.rotate(r + (h < 0 ? h * -0.05 : 0)); g.translate(0, -90); if (h) g.scale(1, 1 - Math.abs(h) * 0.035);
  g.save(); g.translate(0, h * 6); p.bag?.(g, m); g.restore(); p.hoved(g, m);
  // Løftes hovedet, glider ansigtet op, og hagen kan ses. Bøjes det, glider ansigtet ned
  const fy = -h * 17; g.save(); g.translate(0, fy); p.midt?.(g, m); const roed = h < -0.4 ? 0.85 : f === 'vred' ? 0.45 + s * 0.4 : 0.42; cheeks(g, 0, 32, 146, h < -0.4 ? 32 : 25, f === 'vred' && s > 0 ? '#ff3b3b' : p.kind ?? '#ff7f8f', roed); g.restore();
  g.save(); g.translate(0, h * 5); p.for?.(g, m); g.restore();
  g.save(); g.translate(0, fy); m.oejne(g, K); p.naese(g, m); m.mund(g, K); m.bryn(g, K); if (s > 0 && f) paa(g, K, m, f, s); g.restore();
  g.restore(); if (s > 0 && f) om(g, t, f, s);
}
const medalje = (g: G, t: number, s: number) => { g.save(); g.translate(52, 128); g.scale(s, s); g.rotate(Math.sin(t * 3) * 0.1); clay(g, poly(-16, -26, 0, -18, 16, -26, 9, 8, -9, 8), PAL.blue, -26, 8, 2); clay(g, circle(0, 24, 22), '#ffcb3a', 2, 46, 5); g.translate(0, 24); g.beginPath(); starPath(g, 14); g.fillStyle = W; g.fill(); g.restore(); };
/** Tårer og sved, der sidder på ansigtet. */
function paa(g: G, K: Skelet, m: Mimik, f: Foel, s: number) {
  const t = m.t, taare = (x: number, y: number, z: number) => clay(g, path((p) => { p.moveTo(x, y - z * 1.6); p.quadraticCurveTo(x + z * 1.25, y, x, y + z); p.quadraticCurveTo(x - z * 1.25, y, x, y - z * 1.6); }), '#7cc8fa', y - z, y + z, 2);
  if (f === 'ked') for (const k of [-1, 1]) { const u = (t * 0.7 + (k > 0 ? 0.5 : 0)) % 1; g.save(); g.globalAlpha *= Math.min(1, (1 - u) * 4) * s; taare(k * (K.gap / 2 + 14 + u * 8), K.ey + 24 + u * u * 74, Math.min(1, u * 5) * 12); g.restore(); }
  if (f === 'bange') for (const k of [-1, 1]) { const u = (t * 0.9 + (k > 0 ? 0.5 : 0)) % 1; g.save(); g.globalAlpha *= (1 - u) * s; taare(k * 92, -58 + u * 34, 10); g.restore(); }
}
/** Følelsen kan ses rundt om figuren: noder, regnsky, damp, stjerner. */
function om(g: G, t: number, f: Foel, s: number) {
  const S = Math.sin; g.save(); g.globalAlpha *= s;
  if (f === 'glad' || f === 'genert') for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1; g.save(); g.globalAlpha *= S(u * Math.PI); g.translate([-132, 130, -104, 112][i] + S(t * 2 + i) * 8, -30 - u * 110); g.beginPath(); if (f === 'genert' || i % 2) heartPath(g, 15); else starPath(g, 16, 0.5); g.fillStyle = i % 2 ? '#ff8fba' : '#ffcb3a'; g.fill(); g.restore(); }
  else if (f === 'ked') { g.translate(S(t) * 5, -172); fill(g, path((p) => { for (const [x, y, r] of [[-42, 4, 24], [-12, -12, 32], [24, -8, 28], [48, 6, 20], [0, 10, 26]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } }), '#b9c3dc'); for (let i = 0; i < 6; i++) { const u = (t * 1.4 + i * 0.37) % 1; g.globalAlpha = s * (1 - u); line(g, '#7cc8fa', 5, (q) => { const x = -46 + i * 18; q.moveTo(x, 34 + u * 60); q.lineTo(x - 2, 44 + u * 60); }); } }
  else if (f === 'vred') for (const k of [-1, 1]) for (const o of [0, 0.5]) { const u = (t * 1.2 + o + (k > 0 ? 0.25 : 0)) % 1; g.globalAlpha = s * (1 - u) * 0.95; for (const [a, b, r] of [[0, 0, 17], [15, -10, 14], [26, 4, 11]]) fill(g, circle(k * (112 + u * 36 + a), -46 - u * 30 + b, r * (0.6 + u * 0.8)), '#fffaf0'); }
  else if (f === 'overrasket' || f === 'stolt') for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + i * 0.133), l = f === 'stolt' ? 12 + S(t * 4 + i) * 6 : 20 + Math.abs(S(t * 5)) * 16; line(g, '#ffcb3a', 9, (q) => { q.moveTo(Math.cos(a) * 168, -30 + S(a) * 158); q.lineTo(Math.cos(a) * (168 + l), -30 + S(a) * (158 + l)); }); }
  else for (const k of [-1, 1]) for (const o of [0, 1, 2]) line(g, 'rgba(255,255,255,.9)', 7, (q) => { const x = k * (132 + o * 15), y = -10 + S(t * 30 + o) * 4; q.moveTo(x, y - 26 + o * 7); q.quadraticCurveTo(x + k * 9, y, x, y + 26 - o * 7); });
  g.restore();
}
/** Kuglehovedet i Dryps boble: samme træk, men ingen bestemt person. */
const FARVE: Record<Foel, string> = { glad: '#ffcf45', ked: '#86b8f5', vred: '#f5776c', bange: '#b9a0f4', overrasket: '#ffab52', stolt: '#8fd36c', genert: '#ff9fbf' };
export function kugle(g: G, f: Foel, m: Mimik) {
  const c = FARVE[f], h = m.hoved, K: Skelet = { ...K0, ey: -14, my: 50, bryn: dark(c, 0.62), hud: light(c, 0.1), streg: dark(c, 0.72) }; shadow(g, 0, 112, 92, 0.2); clay(g, circle(0, 0, 108), c, -108, 108, 12); gloss(g, -46, -76, 24, 10, -0.5, 0.4);
  g.save(); g.translate(0, -h * 24); cheeks(g, 0, 26, 144, h < -0.4 ? 34 : 24, '#ff5f6a', h < -0.4 ? 0.8 : 0.35); m.oejne(g, K); m.mund(g, K); m.bryn(g, K); g.restore();
  if (f === 'stolt') { g.save(); g.translate(0, 96); g.scale(1.5, 1.5); clay(g, poly(-20, 12, -12, -14, 12, -14, 20, 12, 0, 4), PAL.blue, -14, 12, 2); clay(g, circle(0, -10, 19), '#ffcb3a', -29, 9, 4); g.translate(0, -10); g.beginPath(); starPath(g, 12); g.fillStyle = W; g.fill(); g.restore(); }
}
/** En del for sig på en knap: brynene, øjnene, munden eller hele hovedet i en stilling. Ca. 110 bred. */
export function delTegning(g: G, d: Del, v: string, t: number) {
  if (d === 'm') { mund(g, v as Ansigt['m'], t); return; }
  const m = new Mimik({ b: 'rolig', e: 'aabne', m: 'smil', h: 'lige', [d]: v }); m.t = 1; const K: Skelet = { ...K0, gap: 70, r: 14, ey: 0, bryn: '#5a3f55', hud: mix('#fffaf0', '#ffd9bd', 0.6) };
  if (d === 'b') { g.translate(0, v === 'op' ? 42 : v === 'ned' ? 22 : 32); m.bryn(g, { ...K, bw: 11 }); } else if (d === 'e') m.oejne(g, { ...K, r: 16 });
  else { g.scale(0.36, 0.36); g.translate(0, 8); const h = m.hoved; clay(g, path((p) => { p.moveTo(-34, 84); p.quadraticCurveTo(-104, 92, -110, 150); p.lineTo(110, 150); p.quadraticCurveTo(104, 92, 34, 84); p.closePath(); }), '#9b6bdf', 84, 150, 6); g.translate(0, -h * 14); clay(g, circle(0, 0, 98), '#ffcfa0', -98, 98, 10); g.save(); g.translate(0, -h * 34); cheeks(g, 0, 30, 126, 26, '#ff5f6a', h < 0 ? 0.9 : 0.4); m.oejne(g, { ...K0, hud: '#ffcfa0', bryn: INK, r: 18 }); mund(g, 'smil', 1); g.restore(); line(g, '#4fbf63', 22, (q) => { if (h > 0.5) { q.moveTo(142, 40); q.lineTo(142, -44); q.moveTo(116, -18); q.lineTo(142, -48); q.lineTo(168, -18); } else if (h < -0.5) { q.moveTo(142, -44); q.lineTo(142, 40); q.moveTo(116, 14); q.lineTo(142, 44); q.lineTo(168, 14); } }); }
}
const kode = (a: Ansigt) => `${a.b},${a.e},${a.m},${a.h}`;
export const fotoKode = (id: Person, a: Ansigt) => `ansigt:${id}:${kode(a)}`;
FOTO.ansigt = (g, id, k) => { const [b, e, m, h] = k.split(',') as [Ansigt['b'], Ansigt['e'], Ansigt['m'], Ansigt['h']], M = new Mimik({ b, e, m, h }); M.t = 1; g.save(); g.translate(0, 8); g.scale(0.56, 0.56); portraet(g, id as Person, M); g.restore(); };

// ---- Situationerne i Dryps boble: 200 × 170 med origo i midten ----
export type Situation = 'is' | 'gave' | 'torden' | 'klodser' | 'cykel' | 'klasse' | 'edderkop' | 'ballon' | 'bedste' | 'bold' | 'tegning';
/** Hverdagen, og alt det, man godt kan føle, når det sker. Flere svar er rigtige. */
export const SITUATIONER: Record<Situation, Foel[]> = {
  is: ['ked', 'vred', 'overrasket'], gave: ['glad', 'overrasket', 'stolt'], torden: ['bange', 'overrasket'], klodser: ['vred', 'ked', 'overrasket'], cykel: ['stolt', 'glad', 'overrasket'], klasse: ['genert', 'bange', 'glad', 'stolt'],
  edderkop: ['bange', 'overrasket', 'glad'], ballon: ['overrasket', 'bange', 'ked'], bedste: ['glad', 'overrasket', 'genert'], bold: ['vred', 'ked', 'overrasket'], tegning: ['stolt', 'glad', 'genert'],
};
const lys = (g: G, x: number, y: number, r0: number, r1: number, n = 5, c = '#ffcb3a') => { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.12 + (i * 0.76) / (n - 1)); line(g, c, 6, (q) => { q.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); q.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }); } };
export function situation(g: G, id: Situation, t: number) {
  const S = Math.sin, bund = (a: string, b: string, jord: string) => { const q = g.createLinearGradient(0, -90, 0, 70); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(-110, -95, 220, 190); fill(g, oval(0, 96, 170, 48), jord); };
  if (id === 'is') { bund('#bfe8fa', '#f3fae6', '#9ad883'); clay(g, path((p) => { p.moveTo(-66, 50); p.bezierCurveTo(-72, 26, -34, 26, -22, 18); p.bezierCurveTo(0, 4, 34, 14, 42, 26); p.bezierCurveTo(72, 28, 78, 52, 54, 58); p.bezierCurveTo(20, 70, -44, 68, -66, 50); }), '#ff9dbb', 10, 66, 5); g.save(); g.translate(4, 26); g.rotate(0.16); clay(g, path((p) => { p.moveTo(-28, 4); p.lineTo(-3, -72); p.quadraticCurveTo(0, -77, 3, -72); p.lineTo(28, 4); p.quadraticCurveTo(0, 14, -28, 4); }), '#eeb266', -74, 10, 4); for (const a of [-1, 1]) line(g, 'rgba(160,96,36,.4)', 3, (q) => { q.moveTo(a * 18, 0); q.lineTo(-a * 6, -40); q.moveTo(a * 4, 4); q.lineTo(-a * 12, -24); }); g.restore(); for (const [x, y, c] of [[-58, 18, '#fff0c4'], [68, 14, '#a9764f']] as const) clay(g, circle(x, y + Math.abs(S(t * 3 + x)) * -4, 13), c, y - 13, y + 13, 3); }
  else if (id === 'gave') { bund('#ffe0ee', '#fff6e0', '#ffc9a3'); lys(g, 0, 10, 74, 92 + S(t * 4) * 4); clay(g, box(-48, -14, 96, 76, 10), PAL.purple, -14, 62, 6); fill(g, box(-10, -14, 20, 76, 0), PAL.yellow); clay(g, box(-56, -30, 112, 24, 8), light(PAL.purple, 0.15), -30, -6, 4); fill(g, box(-10, -30, 20, 24, 0), PAL.yellow); for (const k of [-1, 1]) clay(g, oval(k * 22, -44, 24, 14, k * 0.4), PAL.yellow, -58, -30, 4); }
  else if (id === 'torden') { bund('#34336f', '#6a66ad', '#3f5f6e'); const f = S(t * 2.3) > 0.72; if (f) { g.fillStyle = 'rgba(255,250,210,.3)'; g.fillRect(-110, -95, 220, 190); } clay(g, poly(6, -14, -22, 34, -2, 32, -14, 74, 30, 18, 8, 20, 26, -14), f ? '#fff0a0' : '#ffcb3a', -14, 74, 4); fill(g, path((p) => { for (const [x, y, r] of [[-54, -26, 30], [-18, -46, 38], [26, -42, 34], [58, -24, 28], [0, -20, 32]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } }), '#8f92c4'); for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i * 0.31) % 1; line(g, `rgba(170,215,255,${1 - u})`, 4, (q) => { const x = -80 + i * 32; q.moveTo(x, 4 + u * 70); q.lineTo(x - 5, 16 + u * 70); }); } }
  else if (id === 'klodser') { bund('#d9ecfb', '#fdf1dc', '#e0b07c'); const C = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple]; [[-26, 52, 0], [-12, 18, 0.24], [12, -14, 0.55], [48, -34, 0.95], [78, 4, 1.5]].forEach(([x, y, r], i) => { g.save(); g.translate(x + S(t * 3 + i) * 1.5, y); g.rotate(r + S(t * 3 + i) * 0.05); clay(g, box(-17, -17, 34, 34, 8), C[i], -17, 17, 4); g.beginPath(); if (i % 2) starPath(g, 9); else heartPath(g, 8); g.fillStyle = 'rgba(255,250,240,.88)'; g.fill(); g.restore(); }); lys(g, -56, 40, 16, 32, 4, '#ff8a5e'); }
  else if (id === 'cykel') { bund('#bfe8fa', '#f3fae6', '#9ad883'); for (const x of [-42, 42]) { g.strokeStyle = '#5a4a63'; g.lineWidth = 8; g.beginPath(); g.arc(x, 34, 29, 0, TAU); g.stroke(); g.save(); g.translate(x, 34); g.rotate(t * 3); line(g, '#c3c9dc', 3, (q) => { for (let i = 0; i < 4; i++) { q.moveTo(0, 0); q.lineTo(Math.cos(i * 1.57) * 25, S(i * 1.57) * 25); } }); g.restore(); } line(g, PAL.red, 9, (q) => { q.moveTo(-42, 34); q.lineTo(-14, -6); q.lineTo(28, -6); q.lineTo(42, 34); q.moveTo(-14, -6); q.lineTo(4, 34); q.lineTo(28, -6); q.moveTo(-42, 34); q.lineTo(4, 34); }); line(g, '#5a4a63', 7, (q) => { q.moveTo(28, -6); q.lineTo(24, -36); q.lineTo(42, -42); q.moveTo(-14, -6); q.lineTo(-18, -22); }); clay(g, oval(-20, -26, 18, 7), '#5a4a63', -33, -19, 2); line(g, '#c98f4f', 4, (q) => { q.moveTo(-60, 30); q.lineTo(-66, -46); }); clay(g, poly(-66, -48, -98, -36 + S(t * 6) * 3, -65, -24), PAL.yellow, -48, -24, 2); for (const y of [8, 28, 48]) line(g, '#ffffff', 5, (q) => { q.moveTo(84, y); q.lineTo(100, y); }); }
  else if (id === 'klasse') { bund('#4a4180', '#8a6bb8', '#6b4f94'); const q = g.createRadialGradient(0, 80, 10, 0, 80, 130); q.addColorStop(0, 'rgba(255,240,180,.75)'); q.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = q; g.fillRect(-110, -60, 220, 160); const C = ['#ffabba', '#f0d3b4', '#cfc7dc', '#ff9350', '#9adbb2', '#f3c98f', '#ffd34a']; C.forEach((c, i) => { const r = i < 4 ? 0 : 1, x = r ? (i - 5) * 60 : (i - 1.5) * 50, y = (r ? 34 : -26) + S(t * 2 + i) * 2; clay(g, circle(x, y, 26), c, y - 26, y + 26, 4); for (const s of [-1, 1]) { fill(g, circle(x + s * 9, y - 2, 8), '#fff'); fill(g, circle(x + s * 9, y + 2, 4.6), INK); } }); }
  else if (id === 'edderkop') { bund('#e4dcfa', '#fdf1dc', '#d9b48a'); const y = 8 + S(t * 1.6) * 14; line(g, '#ffffff', 4, (q) => { q.moveTo(0, -95); q.lineTo(0, y - 20); }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(g, '#4a3f66', 6, (q) => { const v = S(t * 5 + i) * 4; q.moveTo(s * 20, y + (i - 1.5) * 8); q.quadraticCurveTo(s * 50, y - 28 + i * 14 + v, s * 60, y + 2 + i * 15 + v); }); clay(g, circle(0, y, 31), '#6b5a92', y - 31, y + 31, 5); for (const s of [-1, 1]) { fill(g, circle(s * 11, y - 5, 9.5), '#fff'); fill(g, circle(s * 10, y - 3, 5), INK); } line(g, INK, 4, (q) => { q.moveTo(-7, y + 13); q.quadraticCurveTo(0, y + 19, 7, y + 13); }); }
  else if (id === 'ballon') { bund('#bfe8fa', '#fdf6e0', '#9ad883'); const k = 1 + Math.abs(S(t * 5)) * 0.08; g.save(); g.translate(0, -14); g.scale(k, k); fill(g, path((p) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = i % 2 ? 34 : 62; p.lineTo(Math.cos(a) * r, S(a) * r); } p.closePath(); }), '#ffe27a'); fill(g, path((p) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = i % 2 ? 20 : 40; p.lineTo(Math.cos(a) * r, S(a) * r); } p.closePath(); }), '#fffaf0'); for (const [a, r] of [[0.3, 58], [1.4, 64], [2.5, 56], [3.5, 66], [4.6, 58], [5.6, 64]]) { g.save(); g.translate(Math.cos(a) * r, S(a) * r); g.rotate(a); clay(g, path((p) => { p.moveTo(-14, -8); p.quadraticCurveTo(2, -16, 15, -4); p.quadraticCurveTo(4, 2, 12, 12); p.quadraticCurveTo(-8, 12, -14, -8); }), '#f2504b', -14, 12, 3); g.restore(); } g.restore(); line(g, '#ffffff', 4, (q) => { q.moveTo(4, 30); q.bezierCurveTo(20, 50, -10, 60, 8, 84); }); }
  else if (id === 'bedste') { bund('#ffe2c4', '#fff3dc', '#d9a774'); clay(g, box(-62, -84, 124, 160, [60, 60, 4, 4]), '#7fc6b4', -84, 76, 5); fill(g, box(-50, -72, 100, 150, [50, 50, 2, 2]), '#cdeef7'); const v = S(t * 5) * 0.12; for (const s of [-1, 1]) { g.save(); g.translate(s * 30, 32); g.rotate(s * (-0.9 + v)); clay(g, box(-8, -42, 16, 44, 8), '#d86fa0', -42, 2, 2); clay(g, circle(0, -46, 9), '#ffd3bb', -55, -37, 2); g.restore(); } clay(g, path((p) => { p.moveTo(-34, 84); p.quadraticCurveTo(-38, 18, 0, 16); p.quadraticCurveTo(38, 18, 34, 84); p.closePath(); }), '#d86fa0', 16, 84, 5); clay(g, circle(0, -52, 17), '#e4e2ee', -69, -35, 3); clay(g, circle(0, -14, 34), '#e4e2ee', -48, 20, 4); clay(g, oval(0, -8, 28, 27), '#ffd3bb', -35, 19, 3); for (const s of [-1, 1]) { g.strokeStyle = '#8a5bb0'; g.lineWidth = 3; g.beginPath(); g.arc(s * 11, -10, 9, 0, TAU); g.stroke(); line(g, INK, 3, (q) => q.arc(s * 11, -8, 4.5, Math.PI * 1.1, Math.PI * 1.9)); } cheeks(g, 0, 2, 38, 9); line(g, INK, 3.4, (q) => { q.moveTo(-8, 5); q.quadraticCurveTo(0, 13, 8, 5); }); g.save(); g.translate(76, -50 + S(t * 3) * 4); g.beginPath(); heartPath(g, 14); g.fillStyle = '#ff6b8e'; g.fill(); g.restore(); }
  else if (id === 'bold') { bund('#bfe8fa', '#f3fae6', '#9ad883'); for (const y of [-16, 6, 28]) line(g, '#ffffff', 6, (q) => { q.moveTo(-90, y); q.lineTo(-90 + (y === 6 ? 44 : 28), y); }); const h = Math.abs(S(t * 8)) * 5, d = (x: number, y: number, r: number) => { clay(g, circle(x, y, r), '#fffaf0', y - r, y + r, 4); g.save(); g.clip(circle(x, y, r)); fill(g, poly(x, y, x + r, y - r, x + r, y + 6), PAL.red); fill(g, poly(x, y, x - r, y - r, x - 6, y - r), PAL.blue); fill(g, poly(x, y, x - 8, y + r, x + 12, y + r), PAL.yellow); g.restore(); }; for (const x of [-16, 22]) clay(g, oval(x + S(t * 14 + x) * 8, 66, 14, 9), '#7a5058', 57, 75, 2); clay(g, path((p) => { p.moveTo(-28, 30 - h); p.bezierCurveTo(-70, 30, -82, -10, -58, -28); p.bezierCurveTo(-54, 0, -36, 6, -20, 10); p.closePath(); }), '#ff9350', -28, 34, 4); clay(g, oval(2, 34 - h, 34, 30), '#ff9350', 4, 64, 5); clay(g, circle(14, -22 - h, 36), '#ff9350', -58, 14, 5); for (const s of [-1, 1]) clay(g, poly(14 + s * 12, -50 - h, 14 + s * 34, -76 - h, 14 + s * 34, -34 - h), '#ff9350', -76, -34, 3); fill(g, oval(20, -8 - h, 24, 16), '#fff3e2'); for (const s of [-1, 1]) line(g, INK, 4, (q) => q.arc(18 + s * 13, -24 - h, 6, Math.PI * 1.1, Math.PI * 1.9)); fill(g, oval(22, -10 - h, 6, 4.5), INK); d(66, 28 - h, 25); line(g, '#7a5058', 13, (q) => { q.moveTo(24, 28 - h); q.lineTo(48, 38 - h); }); }
  else { bund('#ffe8c9', '#fff6e4', '#d9a774'); g.save(); g.rotate(-0.05 + S(t * 1.5) * 0.015); clay(g, box(-66, -56, 132, 100, 6), '#ffffff', -56, 44, 4); fill(g, circle(40, -32, 13), '#ffcb3a'); fill(g, box(-60, 22, 120, 16, 4), '#8fd67d'); for (const [x, c] of [[-26, '#9b6bdf'], [8, '#ff9350']] as const) { fill(g, circle(x, -14, 11), '#ffcfa8'); fill(g, poly(x - 14, 24, x, -6, x + 14, 24), c); } for (const s of [-1, 1]) { g.save(); g.translate(s * 60, -54); g.rotate(s * 0.7); fill(g, box(-18, -7, 36, 14, 2), 'rgba(255,220,120,.9)'); g.restore(); } g.restore(); g.save(); g.translate(60, 40); g.rotate(S(t * 2) * 0.12); const p = 1 + S(t * 4) * 0.06; g.scale(p, p); g.beginPath(); starPath(g, 30, 0.52); g.fillStyle = '#ffcb3a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fffaf0'; g.stroke(); g.restore(); }
}

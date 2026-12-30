import type { G } from '../engine/scene';
import { Agnes } from '../art/agnes';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { TAU, clamp, dark, light } from '../engine/util';
import { store } from '../store';
import { toej, type Plads, type Toej } from './garderobe';

export type Hvem = 'agnes' | 'prinsesse' | 'monster' | 'bamse' | 'enhjoerning';
export const HVEM: Hvem[] = ['agnes', 'prinsesse', 'monster', 'bamse', 'enhjoerning'];
export type Paa = Partial<Record<Plads, string>>;
const HUD: Record<Hvem, () => string> = { agnes: () => store.skin, prinsesse: () => '#a8714a', monster: () => '#8f7be0', bamse: () => '#c08a58', enhjoerning: () => '#fff4fa' };
const MANKE = ['#ff8fba', '#ffcb3a', '#7fd0f7', '#b48cf0'];

/** En figur, der kan klædes på i lag. Alle fem har samme kropsmål, så alt tøj passer til alle. */
export class Dukke extends Agnes {
  paa: Paa = {};
  /** Grimasse fra spejlet: tungen ud. */ tunge = 0; /** Vendt om sig selv: 1 = forfra, 0 = fra siden (piruetter). */ dreje = 1;
  constructor(public hvem: Hvem = 'agnes') { super(); }
  get hud() { return HUD[this.hvem](); }
  har(p: Plads) { const id = this.paa[p]; return id ? toej(id) : undefined; }
  /** Tager tøj på. Kjoler og heldragter kan godt have bukser under. */
  tag(id: string) { this.paa = { ...this.paa, [toej(id).plads]: id }; }
  af(p: Plads) { const o = { ...this.paa }; delete o[p]; this.paa = o; }
  step(dt: number) { super.step(dt); if (this.paa.hold && this.pose === 'idle') this.aR += (0.95 - this.aR) * Math.min(1, dt * 14); this.tunge = Math.max(0, this.tunge - dt); }

  draw(g: G) {
    const { t, hop, hvem, hud } = this, b = Math.sin(t * 2.1) * 1.6, alle = Object.values(this.paa).map((id) => toej(id!)), P = (p: Plads) => this.har(p), menneske = hvem === 'agnes' || hvem === 'prinsesse';
    shadow(g, 0, 2, 74 - hop * 0.5, 0.22 - hop * 0.002); g.save(); g.translate(0, -hop); if (hop > 0) g.scale(1 - hop * 0.0012, 1 + hop * 0.0016); if (this.dreje !== 1) g.scale(this.dreje || 0.01, 1);
    for (const x of alle) if (x.bag && x.plads === 'ryg') x.bag(g, t);
    this.bagpaa(g, t); for (const x of alle) if (x.bag && x.plads !== 'ryg') x.bag(g, t);
    // Ben: hud, strømper, bukser, sko
    for (const s of [-1, 1]) { clay(g, box(s * 21 - 12, -62, 24, 56, 11), hud, -62, -6, 3); if (!P('fod')) this.barfod(g, s); P('sok')?.fod?.(g, s, t); }
    if (menneske && !alle.some((x) => x.ben)) clay(g, path((p) => { p.moveTo(-35, -76); p.lineTo(35, -76); p.lineTo(36, -50); p.quadraticCurveTo(18, -44, 3, -50); p.lineTo(-3, -50); p.quadraticCurveTo(-18, -44, -36, -50); p.closePath(); }), '#fffaf0', -76, -46, 3);
    const hale = P('ben')?.id === 'havfruehale'; if (!hale) for (const s of [-1, 1]) if (P('fod') && !hoej(P('fod')!)) P('fod')!.fod!(g, s, t);
    P('krop')?.ben?.(g); P('ben')?.ben?.(g); if (!hale) for (const s of [-1, 1]) if (P('fod') && hoej(P('fod')!)) P('fod')!.fod!(g, s, t); // støvler uden på bukserne
    if (this.aL < 1.3) this.armen(g, -1, this.aL);
    this.kroppen(g, b, menneske); for (const p of ['krop', 'over', 'liv'] as const) P(p)?.lag?.(g, t);
    if (this.aR < 1.3) this.armen(g, 1, this.aR);
    P('hals')?.lag?.(g, t);
    g.save(); g.translate(0, -148 - b); g.rotate(this.tilt); this.hovedet(g); P('oejne')?.lag?.(g, t); P('hoved')?.lag?.(g, t); if (hvem === 'enhjoerning') horn(g); g.restore();
    if (this.aL >= 1.3) this.armen(g, -1, this.aL);
    if (this.aR >= 1.3) this.armen(g, 1, this.aR);
    g.restore();
  }
  protected armen(g: G, s: number, a: number) {
    const up = clamp((a - 1) / 0.6), h = this.har('hold'), k = 1 + up * 0.25; g.save(); g.translate(s * (30 + up * 14), -132 - up * 4); g.rotate(-s * a); g.scale(1, k); clay(g, box(-10, -6, 20, 66, 10), this.hud, -6, 60, 3);
    for (const p of ['krop', 'over'] as const) { const x = this.har(p); if (x?.aerme) aermet(g, x.aerme); }
    const holder = () => { if (s < 0 || !h?.hold) return; g.save(); g.translate(0, 60); g.scale(1, 1 / k); g.rotate(s * a); h.hold(g, this.t); g.restore(); };
    if (!h?.foran) holder(); const v = this.har('haand'); if (v) { g.save(); g.translate(0, 60); v.haand!(g, s); g.restore(); } else clay(g, circle(0, 60, 12.5), this.hvem === 'enhjoerning' ? '#ffc6de' : this.hud, 48, 72, 2); if (h?.foran) holder(); g.restore();
  }
  private barfod(g: G, s: number) {
    const x = s * 21, c = this.hud; if (this.hvem === 'monster') { clay(g, oval(x + s * 6, -7, 25, 13), c, -20, 6, 3); for (const k of [-10, 3, 16]) fill(g, circle(x + s * 6 + s * k, 0, 4), '#fff6e6'); } else if (this.hvem === 'enhjoerning') clay(g, path((p) => { p.moveTo(x - 12, -22); p.lineTo(x + 12, -22); p.lineTo(x + 18, 3); p.lineTo(x - 18, 3); p.closePath(); }), '#ffc6de', -22, 3, 3);
    else { clay(g, oval(x + s * 5, -8, 20, 11), c, -19, 3, 2); if (this.hvem === 'bamse') fill(g, oval(x + s * 7, -6, 9, 5.5), light(c, 0.45)); }
  }
  private kroppen(g: G, b: number, menneske: boolean) {
    const c = this.hud; if (menneske) { clay(g, path((p) => { p.moveTo(-28, -142); p.quadraticCurveTo(-36, -92, -34, -66); p.quadraticCurveTo(0, -56, 34, -66); p.quadraticCurveTo(36, -92, 28, -142); p.closePath(); }), '#fffaf0', -145 - b, -58, 5); fill(g, path((p) => { p.moveTo(0, -88); p.bezierCurveTo(-18, -102, -7, -114, 0, -104); p.bezierCurveTo(7, -114, 18, -102, 0, -88); }), '#ff8fba'); return; }
    clay(g, box(-38, -147 - b, 76, 100 + b, [28, 28, 32, 32]), c, -147, -47, 7); fill(g, oval(0, -88, 24, 32), light(c, this.hvem === 'enhjoerning' ? 0.6 : 0.42)); if (this.hvem === 'monster') for (const [x, y, r] of [[-28, -122, 6], [27, -112, 5], [30, -70, 6], [-31, -72, 5]]) fill(g, circle(x, y, r), '#6fd0c0');
  }
  /** Hår, man og hale, der hænger bag figuren. */
  private bagpaa(g: G, t: number) {
    const v = Math.sin(t * 2.3) * 0.05 + this.tilt * 0.8 - this.hop * 0.012;
    if (this.hvem === 'agnes') for (const s of [-1, 1]) { g.save(); g.translate(s * 62, -212); g.rotate(s * (0.42 + v * s)); clay(g, path((q) => { q.moveTo(-8 * s, -14); q.bezierCurveTo(s * 40, -26, s * 46, 40, s * 12, 72); q.bezierCurveTo(s * 2, 52, -s * 12, 22, -8 * s, -14); }), store.hair, -20, 72, 5); g.restore(); }
    else if (this.hvem === 'prinsesse') for (const s of [-1, 1]) for (const [x, y, r] of [[60, -218, 27], [70, -186, 24], [66, -156, 21], [58, -132, 16]]) clay(g, circle(s * x + v * 60, y, r), '#3d2a35', y - r, y + r, 4);
    else if (this.hvem === 'enhjoerning') { MANKE.forEach((c, i) => clay(g, path((p) => { const y = -62 + i * 9, k = v * 60; p.moveTo(-24, y); p.bezierCurveTo(-86, y - 26 + i * 6, -104 + k, y + 18, -84 + k, y + 40 - i * 4); p.bezierCurveTo(-72, y + 14, -52, y + 8, -24, y + 12); p.closePath(); }), c, y0(i), y0(i) + 60, 3)); for (const s of [-1, 1]) MANKE.forEach((c, i) => clay(g, circle(s * (58 + (i % 2) * 8) + v * 40, -246 + i * 27, 21 - i), c, -266 + i * 27, -226 + i * 27, 4)); }
    else if (this.hvem === 'monster') { g.save(); g.translate(30, -58); g.rotate(Math.sin(t * 3) * 0.12); line(g, dark(this.hud, 0.08), 14, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(44, 10, 52, -26); }); clay(g, poly(38, -30, 66, -30, 54, -54), '#6fd0c0', -54, -30, 3); g.restore(); }
  }
  protected bow(g: G, x: number, y: number, s: number) {
    if (this.paa.hoved) return; if (this.hvem === 'agnes') { super.bow(g, x, y, s); return; }
    if (s > 0) { clay(g, path((p) => { p.moveTo(-34, -122); p.lineTo(-38, -150); p.lineTo(-18, -136); p.lineTo(0, -160); p.lineTo(18, -136); p.lineTo(38, -150); p.lineTo(34, -122); p.quadraticCurveTo(0, -134, -34, -122); }), '#ffd24a', -158, -122, 4); fill(g, circle(0, -138, 5), '#ff6b9c'); }
  }
  private hovedet(g: G) {
    const { hvem, t } = this, c = this.hud, glad = this.pose === 'cheer', f = { look: this.look, blink: blinkAt(t), happy: glad }, lx = this.look.x * 4, ly = this.look.y * 3;
    if (hvem === 'agnes') this.head(g, c, store.hair, {}); else if (hvem === 'prinsesse') this.head(g, c, '#3d2a35', {});
    else if (hvem === 'monster') {
      for (const s of [-1, 1]) { clay(g, path((p) => { p.moveTo(s * 30, -112); p.quadraticCurveTo(s * 44, -142, s * 62, -148); p.quadraticCurveTo(s * 66, -118, s * 52, -98); p.closePath(); }), '#fff1c9', -148, -98, 4); clay(g, path((p) => { p.moveTo(s * 64, -66); p.quadraticCurveTo(s * 98, -80, s * 100, -50); p.quadraticCurveTo(s * 84, -34, s * 64, -38); p.closePath(); }), c, -76, -34, 4); }
      clay(g, path((p) => { p.moveTo(0, -130); p.bezierCurveTo(78, -132, 84, -70, 76, -38); p.quadraticCurveTo(58, 6, 0, 6); p.quadraticCurveTo(-58, 6, -76, -38); p.bezierCurveTo(-84, -70, -78, -132, 0, -130); }), c, -130, 6, 8); for (const [x, y, r] of [[-54, -88, 7], [56, -94, 6], [2, -112, 7], [-60, -28, 5]]) fill(g, circle(x, y, r), '#6fd0c0'); gloss(g, -28, -112, 18, 6, -0.3, 0.3);
      cheeks(g, 0, -26, 96, 19); eyes(g, lx, -48 + ly, 54, 17, f, true); mouth(g, lx, -20 + ly, 34, Math.max(this.open, 0)); if (this.open < 0.2) for (const s of [-1, 1]) fill(g, poly(lx + s * 9 - 4, -14 + ly, lx + s * 9 + 4, -14 + ly, lx + s * 9, -4 + ly), '#ffffff');
    } else if (hvem === 'bamse') {
      for (const s of [-1, 1]) { clay(g, circle(s * 58, -114, 25), c, -139, -89, 5); fill(g, circle(s * 58, -112, 14), light(c, 0.45)); }
      clay(g, oval(0, -60, 78, 68), c, -128, 8, 8); gloss(g, -30, -106, 18, 6, -0.3, 0.3); clay(g, oval(0, -22, 33, 24), light(c, 0.55), -46, 2, 3); cheeks(g, 0, -32, 106, 17); eyes(g, lx, -52 + ly, 54, 9.5, f); clay(g, path((p) => { p.ellipse(lx, -34 + ly, 10, 7, 0, 0, TAU); }), INK, -41, -27, 1); mouth(g, lx, -21 + ly, 22, this.open);
    } else {
      for (const s of [-1, 1]) { clay(g, path((p) => { p.moveTo(s * 34, -108); p.quadraticCurveTo(s * 48, -150, s * 64, -154); p.quadraticCurveTo(s * 74, -118, s * 62, -92); p.closePath(); }), c, -152, -92, 4); fill(g, path((p) => { p.moveTo(s * 44, -112); p.quadraticCurveTo(s * 52, -136, s * 61, -140); p.quadraticCurveTo(s * 65, -118, s * 58, -102); p.closePath(); }), '#ffc6de'); }
      clay(g, oval(0, -62, 72, 66), c, -128, 4, 7); clay(g, oval(0, -20, 42, 25), '#ffdbe9', -45, 5, 4); for (const s of [-1, 1]) fill(g, oval(s * 13, -26, 3.6, 5), '#e58bb0'); cheeks(g, 0, -36, 104, 16); eyes(g, lx, -54 + ly, 56, 12, f); if (!glad) for (const s of [-1, 1]) line(g, INK, 3, (q) => { q.moveTo(lx + s * 38, -62 + ly); q.lineTo(lx + s * 46, -67 + ly); }); mouth(g, lx, -14 + ly, 22, this.open);
      MANKE.forEach((k, i) => clay(g, circle(-34 + i * 21, -116 - Math.sin((i / 3) * Math.PI) * 12, 18), k, -146, -98, 4));
    }
    if (this.tunge > 0) { const y = (hvem === 'enhjoerning' ? -10 : -15) + ly; clay(g, path((p) => { p.moveTo(lx - 9, y); p.lineTo(lx + 9, y); p.quadraticCurveTo(lx + 11, y + 21, lx, y + 23); p.quadraticCurveTo(lx - 11, y + 21, lx - 9, y); }), '#ff6f8f', y, y + 22, 2); }
  }
}
const y0 = (i: number) => -88 + i * 9;
const horn = (g: G) => { const p = path((q) => { q.moveTo(-12, -120); q.quadraticCurveTo(0, -112, 12, -120); q.lineTo(0, -186); q.closePath(); }); clay(g, p, '#ffd24a', -186, -114, 3); g.save(); g.clip(p); for (let i = 0; i < 5; i++) line(g, '#e8a82e', 3, (q) => { q.moveTo(-14, -122 - i * 13); q.lineTo(14, -131 - i * 13); }); g.restore(); };
/** Støvler går uden på bukserne, sko og strømper ligger under. */
const hoej = (x: Toej) => /toevle|waders|stoevler|jernsko/.test(x.id);
function aermet(g: G, a: NonNullable<Toej['aerme']>) { const b = a.bred ?? 13, h = 14 + a.len * 48, p = box(-b, -10, b * 2, h, 12); clay(g, p, a.c, -10, h - 10, 3); if (a.m) { g.save(); g.clip(p); g.fillStyle = a.c2 ?? '#fffaf0'; for (let y = -6, j = 0; y < h; y += 17, j++) { if (a.m === 'stribet' || a.m === 'ternet') g.fillRect(-20, y, 40, 8); else { g.beginPath(); g.arc(j % 2 ? 6 : -5, y + 4, 4.6, 0, TAU); g.fill(); } } g.restore(); } if (a.kant) clay(g, box(-b - 1, h - 20, b * 2 + 2, 11, 5), a.kant, h - 20, h - 9, 2); }

// ---- Tøj på hylden ----
/** Ét stykke tøj uden krop, tegnet samme sted, som det sidder på figuren. */
function loes(g: G, x: Toej, t: number) {
  x.bag?.(g, t); for (const s of [-1, 1]) x.fod?.(g, s, t);
  if (x.aerme) for (const s of [-1, 1]) { g.save(); g.translate(s * 30, -132); g.rotate(-s * 0.38); aermet(g, x.aerme); g.restore(); }
  x.ben?.(g); if (x.haand) for (const s of [-1, 1]) { g.save(); g.translate(s * 24, -72); x.haand(g, s); g.restore(); }
  if (x.lag) { g.save(); if (x.plads === 'hoved' || x.plads === 'oejne') g.translate(0, -148); x.lag(g, t); g.restore(); }
  if (x.hold) { g.save(); g.translate(75, -92); x.hold(g, t); g.restore(); }
}
export interface Maal { x: number; y: number; w: number; h: number }
const maalt = new Map<string, Maal>(), maske = new Map<string, Uint8Array>(), CK = 0.25, CW = 110, CY = 95;
/** Hvor på kroppen sidder tøjet, og hvor stort er det? Måles én gang på et lille lærred, så alt tøj passer på hylden. */
export function maal(id: string): Maal {
  let m = maalt.get(id); if (m) return m; const c = document.createElement('canvas'); c.width = c.height = CW; const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(CK, 0, 0, CK, CW / 2, CY); loes(g, toej(id), 1);
  const d = g.getImageData(0, 0, CW, CW).data, u = new Uint8Array(CW * CW); let a = CW, b = 0, e = CW, f = 0; for (let y = 0; y < CW; y++) for (let x = 0; x < CW; x++) if (d[(y * CW + x) * 4 + 3] > 40) { u[y * CW + x] = 1; a = Math.min(a, x); b = Math.max(b, x); e = Math.min(e, y); f = Math.max(f, y); }
  c.width = c.height = 0; maske.set(id, u); m = { x: ((a + b + 1) / 2 - CW / 2) / CK, y: ((e + f + 1) / 2 - CY) / CK, w: (b - a + 1) / CK, h: (f - e + 1) / CK }; maalt.set(id, m); return m;
}
/** Det øverste lag først. */
const LAG: Plads[] = ['hold', 'hoved', 'oejne', 'hals', 'haand', 'liv', 'over', 'krop', 'fod', 'ben', 'sok', 'ryg'];
function roerer(d: Dukke, p: Plads, x: number, y: number, r: number) {
  const id = d.paa[p]; if (!id) return false; if (p === 'haand') return Math.min(Math.hypot(x + 46, y + 74), d.paa.hold ? 999 : Math.hypot(x - 46, y + 74)) < 19 + r; maal(id); const u = maske.get(id)!;
  for (let i = r ? 0 : 8; i < 9; i++) { const X = Math.floor((x + (i < 8 ? Math.cos((i * TAU) / 8) * r : 0)) * CK + CW / 2), Y = Math.floor((y + (i < 8 ? Math.sin((i * TAU) / 8) * r : 0)) * CK + CY); if (X >= 0 && Y >= 0 && X < CW && Y < CW && u[Y * CW + X]) return true; } return false;
}
/** Hvilket stykke tøj ses under fingeren? (x, y) er i kroppens mål. Rammer hun ved siden af, gælder det nærmeste. */
export function ramt(d: Dukke, x: number, y: number, sloer = true): Plads | null { for (const r of sloer ? [0, 8, 18, 32] : [0]) for (const p of LAG) if (roerer(d, p, x, y, r)) return p; return null; }
/** Et sted, hvor tøjet kan ses, og hvor meget af det der er synligt (i felter på 4 × 4). */
export function synligt(d: Dukke, p: Plads): { x: number; y: number; n: number } {
  if (p === 'haand') return { x: -46, y: -74, n: 40 }; const id = d.paa[p]; if (!id) return { x: 0, y: 0, n: 0 }; maal(id); const u = maske.get(id)!, l: [number, number][] = []; let sx = 0, sy = 0;
  for (let i = 0; i < u.length; i++) if (u[i]) { const x = ((i % CW) + 0.5 - CW / 2) / CK, y = (Math.floor(i / CW) + 0.5 - CY) / CK; if (ramt(d, x, y, false) === p) { l.push([x, y]); sx += x; sy += y; } }
  if (!l.length) return { x: 0, y: 0, n: 0 }; sx /= l.length; sy /= l.length; const [x, y] = l.reduce((a, b) => (Math.hypot(b[0] - sx, b[1] - sy) < Math.hypot(a[0] - sx, a[1] - sy) ? b : a)); return { x, y, n: l.length };
}
/** Så meget forstørres tøjet på hylden for at fylde ca. 140 × 140. */
export const forstoer = (id: string) => { const m = maal(id); return Math.min(1.75, 140 / m.w, 140 / m.h); };
/** Tøj på hylden, omkring (0, 0). */
export function tegnToej(g: G, id: string, zoom = 1.3) { const m = maal(id), k = forstoer(id); sprite(g, 'toj:' + id, 176, 176, (q) => { q.scale(k, k); q.translate(-m.x, -m.y); loes(q, toej(id), 1); }, zoom); }

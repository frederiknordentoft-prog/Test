import type { G } from '../engine/scene';
import { TAU, clamp, dark, mix } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, fill, gloss, line, live, mouth, oval, path, shadow } from '../art/kit';
import type { Life } from '../art/critters';
import { dyr } from '../art/dyr';

/**
 * Gårdens dyr og deres unger. Samme buttede slægt som i art/dyr.ts, men hver med sine egne kendetegn,
 * så hesten og æslet, gåsen og anden, killingen og hvalpen aldrig kan forveksles.
 */
export type Voksen = 'ko' | 'gris' | 'faar' | 'hest' | 'ged' | 'aesel' | 'hund' | 'kat' | 'kanin' | 'mus' | 'hoene' | 'hane' | 'and' | 'gaas' | 'ugle' | 'froe' | 'alpaka' | 'paafugl';
export type Unge = 'kalv' | 'pattegris' | 'lam' | 'foel' | 'kid' | 'hvalp' | 'killing' | 'kaninunge' | 'kylling' | 'aelling' | 'gaesling';
export type GK = Voksen | Unge;
export const VOKSNE: Voksen[] = ['ko', 'gris', 'faar', 'hest', 'ged', 'aesel', 'hund', 'kat', 'kanin', 'mus', 'hoene', 'hane', 'and', 'gaas', 'ugle', 'froe', 'alpaka', 'paafugl'];
export const UNGER: Unge[] = ['kalv', 'pattegris', 'lam', 'foel', 'kid', 'hvalp', 'killing', 'kaninunge', 'kylling', 'aelling', 'gaesling'];
/** Hvor stort dyret er ved siden af de andre (1 = koen). */
export const STR: Record<GK, number> = { ko: 1, gris: 0.88, faar: 0.9, hest: 1.06, ged: 0.88, aesel: 0.94, hund: 0.8, kat: 0.74, kanin: 0.7, mus: 0.58, hoene: 0.74, hane: 0.78, and: 0.72, gaas: 0.84, ugle: 0.7, froe: 0.62, alpaka: 1.04, paafugl: 0.92,
  kalv: 0.66, pattegris: 0.56, lam: 0.58, foel: 0.68, kid: 0.58, hvalp: 0.56, killing: 0.52, kaninunge: 0.5, kylling: 0.5, aelling: 0.5, gaesling: 0.56 };
/** Højden fra fødderne til toppen i egne mål, til hatte og bobler. */
export const TOP: Partial<Record<GK, number>> = { hest: 172, aesel: 172, gaas: 196, alpaka: 200, froe: 150, kylling: 140, aelling: 138, gaesling: 150, hoene: 165, and: 162, ugle: 152, ko: 172, faar: 190, hane: 190 };

type Draw = (g: G, l: Life) => void;
const NOSE = '#5a4358', LINE = '#6b4358', ORANGE = '#ff9a3d';

/** Gang, hop og glæde. Alt inden i fn tegnes, som om dyret står stille. */
function pose(g: G, l: Life, rx: number, fn: () => void, hop = false) {
  const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0); g.save();
  if (!l.sit) shadow(g, 0, 0, rx);
  if (walk && hop) { const h = Math.abs(Math.sin(t * 7)), q = 1 + (h - 0.35) * 0.1 * walk; g.translate(0, -h * 24 * walk); g.scale(2 - q, q); }
  else if (walk) { g.translate(0, -Math.abs(Math.sin(t * 9)) * 6 * walk); g.rotate(Math.sin(t * 9) * 0.07 * walk); }
  else if (l.happy && !l.asleep) g.translate(0, -Math.abs(Math.sin(t * 6)) * 8);
  fn(); g.restore();
}
/** Store, blanke øjne. Lukkes ved søvn, blink og glæde. */
function look(g: G, l: Life, y: number, gap: number, r: number, tint = '#8a6bb8', hvidt = false) {
  const b = blinkAt(l.t, l.seed), lx = (l.look?.x ?? 0) * r * 0.24, ly = (l.look?.y ?? 0) * r * 0.24;
  for (const s of [-1, 1]) {
    g.save(); g.translate((s * gap) / 2, y);
    if (l.asleep || l.happy || b > 0.8) line(g, INK, r * 0.36, (c) => { if (l.happy && !l.asleep) { c.moveTo(-r, r * 0.4); c.bezierCurveTo(-r * 0.7, -r * 0.8, r * 0.7, -r * 0.8, r, r * 0.4); } else { c.moveTo(-r, r * 0.1); c.bezierCurveTo(-r * 0.6, r * 0.75, r * 0.6, r * 0.75, r, r * 0.1); } });
    else {
      g.scale(1, 1 - b * 0.9); if (hvidt) fill(g, oval(0, 0, r * 1.42, r * 1.62), '#fff'); g.translate(lx, ly);
      const gr = g.createLinearGradient(0, -r * 1.2, 0, r * 1.2); gr.addColorStop(0, INK); gr.addColorStop(0.55, INK); gr.addColorStop(1, mix(INK, tint, 0.85)); fill(g, oval(0, 0, r * 0.98, r * 1.2), gr as unknown as string);
      fill(g, oval(-r * 0.24, -r * 0.46, r * 0.4, r * 0.44, -0.3), '#fff'); g.globalAlpha *= 0.85; fill(g, circle(r * 0.36, r * 0.46, r * 0.19), '#fff');
    }
    g.restore();
  }
}
/** Lille mund under snuden; rigtig mund, når der tales. */
function snude(g: G, l: Life, y: number, w = 9, taender = false) {
  const open = l.open ?? 0;
  if (open > 0.08 || (l.happy && !l.asleep)) { mouth(g, 0, y + 2, w * 2, Math.max(open, 0.35)); if (taender) fill(g, box(-4.5, y + 3, 9, 7, 2), '#fff'); return; }
  if (taender) fill(g, box(-5, y + 4, 10, 9, 3), '#fff');
  line(g, LINE, 2.8, (c) => { c.moveTo(-w, y + 3); c.quadraticCurveTo(-w * 0.5, y + 8.5, 0, y + 1); c.quadraticCurveTo(w * 0.5, y + 8.5, w, y + 3); });
}
const naese = (g: G, y: number, r: number, c = NOSE) => { fill(g, path((p) => { p.moveTo(-r, y - r * 0.5); p.quadraticCurveTo(0, y - r * 1.1, r, y - r * 0.5); p.quadraticCurveTo(r * 0.8, y + r * 0.5, 0, y + r * 0.8); p.quadraticCurveTo(-r * 0.8, y + r * 0.5, -r, y - r * 0.5); }), c); gloss(g, -r * 0.35, y - r * 0.4, r * 0.32, r * 0.18); };
const knurhaar = (g: G, y: number, x = 34) => { for (const s of [-1, 1]) for (const k of [-5, 4]) line(g, 'rgba(107,67,88,.35)', 2.2, (c) => { c.moveTo(s * x, y + k * 0.4); c.lineTo(s * (x + 27), y + k); }); };
/** Øre: rod i (x, y), spids opad. */
function oere(g: G, x: number, y: number, r: number, w: number, h: number, c: string, inde: string | null, spids = 0) {
  g.save(); g.translate(x, y); g.rotate(r);
  const f = (k: number, d: number) => path((p) => { p.moveTo(-w * k, d); p.bezierCurveTo(-w * k * (1.25 - spids * 0.35), -h * k * 0.62, -w * k * (0.75 - spids * 0.6), -h * k, 0, -h * k); p.bezierCurveTo(w * k * (0.75 - spids * 0.6), -h * k, w * k * (1.25 - spids * 0.35), -h * k * 0.62, w * k, d); p.quadraticCurveTo(0, d + 10 * k, -w * k, d); });
  clay(g, f(1, 4), c, -h, 9, 3.5); if (inde) fill(g, f(0.58, 0), inde); g.restore();
}

interface Krop {
  c: string; mave?: string; fod?: string; snude?: string; snudeW?: number; naese?: string; tint?: string; hop?: boolean; oeje?: [y: number, gap: number, r: number]; taender?: boolean; knurhaar?: boolean; kind?: string;
  bag?: Draw; bagHoved?: Draw; plet?: Draw; top?: Draw; bryst?: Draw; ansigt?: boolean;
}
const HOVED = path((p) => { p.moveTo(0, -162); p.bezierCurveTo(38, -162, 60, -139, 60, -110); p.bezierCurveTo(60, -80, 35, -66, 0, -66); p.bezierCurveTo(-35, -66, -60, -80, -60, -110); p.bezierCurveTo(-60, -139, -38, -162, 0, -162); });
const KROP = path((p) => { p.moveTo(-24, -80); p.bezierCurveTo(-46, -58, -52, -5, 0, -5); p.bezierCurveTo(52, -5, 46, -58, 24, -80); p.closePath(); });

/** Buttet dyr: stort hoved, lille krop, korte arme og ben. */
function krop(g: G, l: Life, k: Krop) {
  const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), hvil = l.sit || l.asleep, fod = k.fod ?? k.c, glad = l.happy && !l.asleep;
  pose(g, l, 58, () => {
    if (hvil) g.translate(0, 5); k.bag?.(g, l);
    const ben = (s: number) => { const y = walk && !k.hop ? Math.max(0, Math.sin(t * 9 + (s > 0 ? Math.PI : 0))) * -11 * walk : 0; if (hvil) clay(g, oval(s * 29, -12, 16, 17, s * 0.3), fod, -29, 5, 4); else clay(g, oval(s * 21, -8 + y, 18, 11, s * 0.06), fod, -19 + y, 3 + y, 3); };
    if (!hvil) { ben(-1); ben(1); } clay(g, KROP, k.c, -80, -5, 6); if (k.mave) fill(g, oval(0, -36, 27, 28), k.mave); if (hvil) { ben(-1); ben(1); } k.bryst?.(g, l);
    for (const s of [-1, 1]) { let a = 0.42, up = 0; if (glad) { a = 2.1 + Math.sin(t * 13 + s) * 0.22; up = 1; } else if (l.asleep) a = 0.15; else if (walk) a += Math.sin(t * 9 + (s > 0 ? 0 : Math.PI)) * 0.4 * walk; g.save(); g.translate(s * (31 + up * 9), -66 - up * 6); g.rotate(-s * a); if (up) g.scale(1.08, 1.28); clay(g, oval(0, 17, 12, 22), k.fod ?? k.c, -5, 39, 3.5); g.restore(); }
    g.translate((l.look?.x ?? 0) * 2.5, -72 + Math.sin(t * 2.2) * 1.4 + (l.asleep ? 7 : 0) + (l.look?.y ?? 0) * 1.5); g.rotate(Math.sin(t * 1.3) * 0.03 + (l.asleep ? 0.12 : 0) + (glad ? Math.sin(t * 7) * 0.05 : 0)); g.translate(0, 72);
    k.bagHoved?.(g, l); clay(g, HOVED, k.c, -162, -66, 6); if (k.plet) { g.save(); g.clip(HOVED); k.plet(g, l); g.restore(); }
    if (k.snude) clay(g, oval(0, -88, k.snudeW ?? 25, 17), k.snude, -105, -71, 2.5);
    const [ey, gap, r] = k.oeje ?? [-108, 58, 11.5]; look(g, l, ey, gap, r, k.tint); cheeks(g, 0, ey + 21, gap + 26, 13, k.kind ?? '#ff7f9a', 0.45);
    if (k.knurhaar) knurhaar(g, -90); if (k.naese) { naese(g, -94, 7.5, k.naese); snude(g, l, -89, 9, k.taender); } k.top?.(g, l);
  }, k.hop);
}
/** Lang mule med næsebor, til dem med hove. */
const mule = (c: string, w = 36, y = -84): Draw => (g, l) => { clay(g, oval(0, y, w, 23), c, y - 23, y + 23, 4); for (const s of [-1, 1]) fill(g, oval(s * w * 0.42, y - 7, 4, 5.4, s * 0.3), dark(c, 0.42)); const o = l.open ?? 0; if (o > 0.08 || (l.happy && !l.asleep)) mouth(g, 0, y + 4, 24, Math.max(o, 0.35)); else line(g, LINE, 3, (p) => { p.moveTo(-11, y + 6); p.quadraticCurveTo(0, y + 14, 11, y + 6); }); };
const hale = (c: string, w = 13, spids: string | null = null): Draw => (g, l) => { const a = Math.sin(l.t * (l.happy ? 9 : 2.6)) * (l.happy ? 12 : 7), f = (q: G) => { q.moveTo(30, -18); q.bezierCurveTo(78, -14, 58, -62, 80 + a, -78); }; line(g, dark(c, 0.12), w + 1.5, f); line(g, c, w - 2, f); if (spids) clay(g, oval(80 + a, -82, 11, 15, 0.4), spids, -96, -68, 3); };
const katteoerer = (c: string, inde: string): Draw => (g, l) => { const w = Math.max(0, Math.sin(l.t * 1.9 + (l.seed ?? 0)) - 0.94) * 4; for (const s of [-1, 1]) oere(g, s * 36, -146, s * (0.4 + (s > 0 ? w : 0)), 21, 42, c, inde, 0.85); };
const sideoerer = (c: string, inde: string, h = 40, r = 1.32): Draw => (g, l) => { for (const s of [-1, 1]) oere(g, s * 50, -128, s * (r + Math.sin(l.t * 2.1 + s) * 0.05 - (l.happy ? 0.25 : 0)), 13, h, c, inde, 0.35); };
/** Uld: en ring af bløde bolde om hovedet eller kroppen, tegnet som én samlet sky. */
const uld = (g: G, x: number, y: number, rx: number, ry: number, n: number, r: number, c: string, dybde = 5) => { const p = path((q) => { for (let i = 0; i <= n; i++) { const a = (i / n) * TAU - Math.PI / 2, b = ((i + 0.5) / n) * TAU - Math.PI / 2, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; if (!i) q.moveTo(X, Y); if (i < n) { const c2 = ((i + 1) / n) * TAU - Math.PI / 2; q.quadraticCurveTo(x + Math.cos(b) * (rx + r), y + Math.sin(b) * (ry + r), x + Math.cos(c2) * rx, y + Math.sin(c2) * ry); } } q.closePath(); }); clay(g, p, c, y - ry - r, y + ry + r, dybde); };

const manke = (c: string): Draw => (g) => { clay(g, path((p) => { p.moveTo(-15, -166); p.bezierCurveTo(-34, -152, -30, -132, -18, -122); p.bezierCurveTo(-16, -134, -8, -138, -2, -128); p.bezierCurveTo(2, -138, 12, -140, 15, -126); p.bezierCurveTo(28, -138, 28, -158, 14, -168); p.quadraticCurveTo(0, -178, -15, -166); }), c, -174, -122, 3.5); };
const hestehale = (c: string): Draw => (g, l) => { g.save(); g.translate(30, -34); g.rotate(0.15 + Math.sin(l.t * (l.happy ? 8 : 2.2)) * 0.14); clay(g, path((p) => { p.moveTo(-6, -12); p.bezierCurveTo(40, -24, 58, 8, 44, 40); p.quadraticCurveTo(36, 34, 32, 40); p.quadraticCurveTo(24, 14, -4, 6); p.closePath(); }), c, -20, 40, 4); g.restore(); };
const mankeBag = (c: string): Draw => (g) => { clay(g, path((p) => { p.moveTo(-34, -160); p.bezierCurveTo(-78, -140, -72, -90, -56, -62); p.quadraticCurveTo(-48, -72, -40, -64); p.lineTo(40, -64); p.quadraticCurveTo(48, -72, 56, -62); p.bezierCurveTo(72, -90, 78, -140, 34, -160); p.closePath(); }), c, -160, -62, 4); };

const DYR: Partial<Record<GK, Krop>> = {
  hest: { c: '#b5764a', mave: '#d9a375', fod: '#6b4a45', tint: '#8a5a3b', oeje: [-120, 66, 12], bag: hestehale('#5a3b34'), bagHoved: (g, l) => { mankeBag('#5a3b34')(g, l); for (const s of [-1, 1]) oere(g, s * 32, -150, s * 0.22, 13, 38, '#b5764a', '#e9b99a', 0.6); }, plet: (g) => fill(g, path((p) => { p.moveTo(0, -170); p.bezierCurveTo(16, -150, 12, -120, 15, -100); p.lineTo(-15, -100); p.bezierCurveTo(-12, -120, -16, -150, 0, -170); }), '#fff3e2'), top: (g, l) => { mule('#f3d3b4', 38)(g, l); manke('#5a3b34')(g, l); } },
  foel: { c: '#d99a62', mave: '#f6dcb8', fod: '#8a5a4a', tint: '#8a5a3b', oeje: [-112, 62, 14], bag: hestehale('#8a5a3b'), bagHoved: (g) => { for (const s of [-1, 1]) oere(g, s * 34, -148, s * 0.3, 13, 36, '#d99a62', '#ffd9b8', 0.6); }, plet: (g) => fill(g, oval(0, -142, 9, 13), '#fff3e2'), top: (g, l) => { mule('#f9e2c6', 30)(g, l); manke('#8a5a3b')(g, l); } },
  aesel: { c: '#a3a0b4', mave: '#eceaf2', fod: '#6f6b82', tint: '#6a6f9a', oeje: [-118, 66, 12], bag: hale('#a3a0b4', 11, '#5f5a72'), bagHoved: (g, l) => { const w = Math.sin(l.t * 2) * 0.05 + (l.open ?? 0) * 0.3; oere(g, -28, -146, -0.3 - w, 15, 82, '#a3a0b4', '#f3c9cf'); oere(g, 28, -146, 0.42 + w, 15, 82, '#a3a0b4', '#f3c9cf'); },
    plet: (g) => { for (const s of [-1, 1]) fill(g, oval(s * 33, -118, 21, 23), '#eceaf2'); }, top: (g, l) => { mule('#f4f1f8', 37)(g, l); clay(g, path((p) => { p.moveTo(-13, -158); p.quadraticCurveTo(-14, -178, -4, -174); p.quadraticCurveTo(0, -186, 6, -174); p.quadraticCurveTo(16, -176, 13, -158); p.quadraticCurveTo(0, -150, -13, -158); }), '#5f5a72', -182, -154, 3); } },
  ged: { c: '#fbf3e6', mave: '#ffffff', fod: '#7a6a72', tint: '#a88a3a', oeje: [-116, 66, 11.5], bag: (g) => clay(g, oval(36, -34, 13, 8, -0.7), '#fbf3e6', -44, -26, 2), bagHoved: (g, l) => { for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 10, -150); p.bezierCurveTo(s * 10, -182, s * 26, -200, s * 50, -196); p.bezierCurveTo(s * 34, -186, s * 32, -170, s * 32, -150); p.closePath(); }), '#c9b08a', -200, -150, 3.5); sideoerer('#e9d5bd', '#ffc3cf', 42, 1.75)(g, l); },
    plet: (g) => fill(g, path((p) => { p.moveTo(4, -170); p.bezierCurveTo(24, -140, 18, -110, 36, -92); p.lineTo(80, -96); p.lineTo(70, -170); p.closePath(); }), '#d6a273'), top: (g, l) => { clay(g, path((p) => { p.moveTo(-13, -72); p.quadraticCurveTo(-14, -46, 2, -34); p.quadraticCurveTo(14, -50, 13, -72); p.closePath(); }), '#e6dccb', -72, -34, 3); mule('#fff6ec', 30)(g, l); } },
  kid: { c: '#e2b184', mave: '#fff3e2', fod: '#7a5a52', tint: '#a88a3a', oeje: [-110, 62, 14], bag: (g) => clay(g, oval(36, -34, 11, 7, -0.7), '#e2b184', -42, -26, 2), bagHoved: (g, l) => { for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 12, -152); p.quadraticCurveTo(s * 14, -174, s * 26, -178); p.quadraticCurveTo(s * 32, -166, s * 30, -150); p.closePath(); }), '#c9b08a', -178, -150, 2.5); sideoerer('#d09a6a', '#ffc3cf', 38, 1.7)(g, l); }, plet: (g) => fill(g, path((p) => { p.moveTo(0, -170); p.bezierCurveTo(12, -140, 8, -120, 20, -100); p.lineTo(-20, -100); p.bezierCurveTo(-8, -120, -12, -140, 0, -170); }), '#fff3e2'), top: mule('#fff3e2', 27) },
  kat: { c: '#ffa65c', mave: '#fff3e2', fod: '#fff3e2', tint: '#4fae6a', snude: '#fff3e2', naese: '#ff7f8f', knurhaar: true, bag: hale('#ffa65c', 16), bagHoved: katteoerer('#ffa65c', '#ffd0c0'), plet: (g) => { for (const x of [-14, 0, 14]) line(g, '#e07b33', 7, (c) => { c.moveTo(x, -170); c.lineTo(x * 0.7, -140 + Math.abs(x) * 0.5); }); for (const s of [-1, 1]) for (const y of [-114, -99]) line(g, '#e07b33', 6, (c) => { c.moveTo(s * 66, y); c.lineTo(s * 50, y + 3); }); }, bryst: (g) => { clay(g, box(-28, -73, 56, 12, 6), '#4f9fe8', -73, -61, 2); clay(g, circle(0, -56, 8), '#ffcb3a', -64, -48, 2); } },
  killing: { c: '#ffc07f', mave: '#fff6ea', fod: '#fff6ea', tint: '#58a8d8', oeje: [-104, 62, 15.5], snude: '#fff6ea', snudeW: 21, naese: '#ff8fa6', knurhaar: true, bag: hale('#ffc07f', 14), bagHoved: katteoerer('#ffc07f', '#ffd9cf'), plet: (g) => { for (const x of [-11, 0, 11]) line(g, '#f09a50', 5, (c) => { c.moveTo(x, -170); c.lineTo(x * 0.7, -146 + Math.abs(x) * 0.5); }); } },
  hvalp: { c: '#ffe6c4', mave: '#fffaf0', tint: '#a9714b', oeje: [-106, 62, 14.5], snude: '#fffaf0', bag: (g, l) => { const a = Math.sin(l.t * (l.happy ? 18 : 7)) * 13; line(g, '#e8c89a', 12, (q) => { q.moveTo(30, -24); q.quadraticCurveTo(56, -28, 58 + a, -50); }); }, plet: (g) => fill(g, oval(-31, -110, 24, 27, -0.2), '#c98a5a'), bryst: (g) => { clay(g, box(-29, -73, 58, 12, 6), '#5fc979', -73, -61, 2); clay(g, circle(0, -56, 7.5), '#ffcb3a', -63, -49, 2); },
    top: (g, l) => { const p = Math.sin(l.t * 2.2) * 0.05 + (l.walk ? Math.sin(l.t * 18) * 0.14 : 0) + (l.happy ? 0.3 : 0); for (const s of [-1, 1]) { g.save(); g.translate(s * 46, -142); g.rotate(s * (-0.2 - p)); clay(g, oval(s * 9, 24, 17, 29, s * -0.2), s < 0 ? '#c98a5a' : '#f0cf9f', -5, 53, 4); g.restore(); } naese(g, -95, 9); if (l.happy && !l.asleep) { fill(g, box(-7, -83, 14, 19, 7), '#ff7f8f'); line(g, LINE, 2.8, (c) => { c.moveTo(-11, -84); c.quadraticCurveTo(0, -78, 11, -84); }); } else snude(g, l, -88, 10); } },
  kaninunge: { c: '#e9e2ee', mave: '#ffffff', snude: '#ffffff', snudeW: 21, naese: '#ff8fa6', taender: true, hop: true, tint: '#8a6bb8', oeje: [-105, 60, 14], bag: (g) => clay(g, circle(38, -20, 14), '#ffffff', -34, -6, 3), bagHoved: (g, l) => { const w = Math.sin(l.t * 2.3) * 0.06; for (const s of [-1, 1]) oere(g, s * 22, -150, s * (0.2 + (s < 0 ? 0.5 : 0)) + s * w, 13, 50, '#e9e2ee', '#ffc3d0'); } },
  mus: { c: '#b9b4c8', mave: '#f2eef8', tint: '#6b4f8a', naese: '#ff8fa6', knurhaar: true, taender: true, bag: (g, l) => { const a = Math.sin(l.t * 3) * 9; line(g, '#f3b3c0', 7, (q) => { q.moveTo(28, -14); q.bezierCurveTo(70, 4, 74, -40, 98 + a, -34); }); }, bagHoved: (g) => { for (const s of [-1, 1]) { clay(g, circle(s * 48, -152, 30), '#b9b4c8', -182, -122, 4); fill(g, circle(s * 47, -150, 19), '#ffc3d0'); } } },
  kalv: { c: '#fff9f0', mave: '#ffffff', fod: '#a86f4c', tint: '#8a5a3b', oeje: [-112, 64, 14.5], bag: hale('#fff3e2', 9, '#a86f4c'), bagHoved: (g, l) => { for (const s of [-1, 1]) clay(g, circle(s * 22, -160, 8), '#f0dcb8', -168, -152, 2); sideoerer('#c98a5f', '#ffc3cf', 40, 1.45)(g, l); }, plet: (g) => { fill(g, oval(34, -122, 32, 34, 0.2), '#c98a5f'); fill(g, oval(-30, -164, 26, 16, -0.4), '#c98a5f'); }, bryst: (g) => fill(g, oval(-26, -24, 13, 11, 0.4), '#c98a5f'), top: mule('#ffc2cb', 32) },
  pattegris: { c: '#ffc4d2', mave: '#ffe0e8', tint: '#c0608a', oeje: [-110, 62, 14], bag: (g, l) => { const a = Math.sin(l.t * 3) * 3; line(g, '#ff9fb8', 6, (q) => { q.moveTo(34, -30); q.bezierCurveTo(56, -28, 56, -50 + a, 46, -46); q.bezierCurveTo(38, -40, 54, -32, 64, -50 + a); }); }, bagHoved: (g, l) => { for (const s of [-1, 1]) oere(g, s * 38, -142, s * (0.62 + Math.sin(l.t * 2.2) * 0.04), 19, 36, '#ffb0c4', '#ff95ae', 0.6); }, top: (g, l) => { clay(g, oval(0, -92, 23, 16), '#ff9fb8', -108, -76, 4); for (const s of [-1, 1]) fill(g, oval(s * 8, -92, 3.6, 5.4), '#c95f80'); const o = l.open ?? 0; if (o > 0.08 || (l.happy && !l.asleep)) mouth(g, 0, -74, 18, Math.max(o, 0.35)); else line(g, LINE, 2.8, (p) => { p.moveTo(-8, -74); p.quadraticCurveTo(0, -68, 8, -74); }); } },
};
/** Lammet har uld, men et lyst ansigt, så det ikke ligner det voksne får. */
const lam: Draw = (g, l) => {
  const t = l.t + (l.seed ?? 0) * 0.8, glad = l.happy && !l.asleep, walk = clamp(l.walk ?? 0);
  pose(g, l, 56, () => {
    for (const s of [-1, 1]) clay(g, box(s * 20 - 9, -26 + Math.max(0, Math.sin(t * 9 + s * 1.57)) * -10 * walk, 18, 27, 8), '#f2c9b0', -26, 1, 3);
    uld(g, 0, -46, 42, 32, 11, 15, '#fffdf8'); g.translate((l.look?.x ?? 0) * 2.5, Math.sin(t * 2.2) * 1.4 + (l.asleep ? 7 : 0)); g.rotate(glad ? Math.sin(t * 7) * 0.05 : 0);
    sideoerer('#f7d3bd', '#ffb8c6', 38, 1.6)(g, l); clay(g, path((p) => { p.moveTo(0, -156); p.bezierCurveTo(40, -156, 54, -134, 52, -108); p.bezierCurveTo(48, -78, 30, -66, 0, -66); p.bezierCurveTo(-30, -66, -48, -78, -52, -108); p.bezierCurveTo(-54, -134, -40, -156, 0, -156); }), '#ffe6d6', -156, -66, 5);
    uld(g, 0, -150, 34, 13, 8, 13, '#fffdf8', 4); look(g, l, -110, 56, 14, '#8a5a3b'); cheeks(g, 0, -90, 82, 12, '#ff7f9a', 0.5); naese(g, -92, 7, '#ff8fa6'); snude(g, l, -86, 8);
  });
};

// ---- Fjerkræ ----
interface Fjer { c: string; hoved?: string; vinge?: string; mave?: string; naeb: 'spids' | 'bred'; nc?: string; kam?: string; tint?: string; unge?: boolean; bag?: Draw; top?: Draw; hals?: Draw; fod?: string }
function fjerkrae(g: G, l: Life, o: Fjer) {
  const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), glad = l.happy && !l.asleep, hy = o.unge ? -92 : -118, hr = o.unge ? 42 : 38, by = o.unge ? -40 : -56, bx = o.unge ? 44 : 53, bh = o.unge ? 37 : 50, fc = o.fod ?? ORANGE, vc = o.vinge ?? dark(o.c, 0.06);
  pose(g, l, bx + 6, () => {
    if (!l.sit) for (const s of [-1, 1]) { const y = Math.max(0, Math.sin(t * 9 + (s > 0 ? Math.PI : 0))) * -10 * walk; line(g, dark(fc, 0.08), 7, (p) => { p.moveTo(s * 17, -16); p.lineTo(s * 17, -4 + y); }); if (o.naeb === 'bred') clay(g, path((p) => { p.moveTo(s * 17 - 5, -8 + y); p.lineTo(s * 17 - 17, 2 + y); p.quadraticCurveTo(s * 17, 6 + y, s * 17 + 17, 2 + y); p.lineTo(s * 17 + 5, -8 + y); p.closePath(); }), fc, -8 + y, 4 + y, 2); else line(g, fc, 7, (p) => { for (const d of [-13, 0, 13]) { p.moveTo(s * 17, -4 + y); p.lineTo(s * 17 + d, 2 + y); } }); }
    if (l.sit) g.translate(0, 8); o.bag?.(g, l);
    const vinge = (s: number) => { const a = glad ? 1.5 + Math.sin(t * 15) * 0.5 : (l.open ?? 0) * 0.5 + 0.12 + Math.sin(t * 2.2) * 0.03 + walk * Math.abs(Math.sin(t * 9)) * 0.3; g.save(); g.translate(s * (bx - 5), by - bh * 0.32); g.rotate(-s * a); clay(g, path((p) => { p.moveTo(-s * 10, -8); p.bezierCurveTo(s * 18, -12, s * 22, bh * 0.6, s * 6, bh * 1.02); p.quadraticCurveTo(-s * 4, bh * 0.94, -s * 7, bh * 0.76); p.quadraticCurveTo(-s * 16, bh * 0.4, -s * 10, -8); }), vc, -12, bh, 4); g.restore(); };
    if (glad) { vinge(-1); vinge(1); }
    const p = path((q) => { q.moveTo(0, hy); q.bezierCurveTo(bx * 0.75, hy, bx * 1.04, by - bh * 0.4, bx, by + bh * 0.2); q.bezierCurveTo(bx * 0.94, by + bh * 0.96, bx * 0.4, by + bh, 0, by + bh); q.bezierCurveTo(-bx * 0.4, by + bh, -bx * 0.94, by + bh * 0.96, -bx, by + bh * 0.2); q.bezierCurveTo(-bx * 1.04, by - bh * 0.4, -bx * 0.75, hy, 0, hy); }); clay(g, p, o.c, hy, by + bh, 6);
    if (o.mave) { g.save(); g.clip(p); fill(g, oval(0, by + bh * 0.42, bx * 0.72, bh * 0.66), o.mave); g.restore(); } if (!glad) { vinge(-1); vinge(1); }
    g.translate((l.look?.x ?? 0) * 3, Math.sin(t * 2.2) * 1.6 + (l.asleep ? 8 : 0) + (l.look?.y ?? 0) * 2); g.rotate((l.asleep ? 0.14 : 0) + (glad ? Math.sin(t * 7) * 0.06 : 0)); o.hals?.(g, l);
    clay(g, circle(0, hy, hr), o.hoved ?? o.c, hy - hr, hy + hr, 6); if (o.unge) for (const r of [-0.5, 0, 0.45]) { g.save(); g.translate(r * 8, hy - hr + 3); g.rotate(r); clay(g, oval(0, -7, 4.6, 11), o.hoved ?? o.c, -18, 4, 2); g.restore(); } o.top?.(g, l);
    look(g, l, hy - 3, o.unge ? 46 : 42, o.unge ? 11.5 : 10, o.tint); cheeks(g, 0, hy + 15, o.unge ? 62 : 56, 11, '#ff7f8f', 0.5);
    const a = Math.max(l.open ?? 0, glad ? 0.35 : 0), nc = o.nc ?? ORANGE, y = hy + 11;
    if (o.naeb === 'bred') { if (a > 0.08) clay(g, oval(0, y + 5 + a * 8, 17, 7), dark(nc, 0.14), y, y + 20, 2); clay(g, path((q) => { q.moveTo(-23, y + 2); q.quadraticCurveTo(-14, y - 12, 0, y - 12); q.quadraticCurveTo(14, y - 12, 23, y + 2); q.quadraticCurveTo(0, y + 14, -23, y + 2); }), nc, y - 12, y + 9, 3); for (const s of [-1, 1]) fill(g, circle(s * 5, y - 4, 1.8), dark(nc, 0.35)); }
    else { if (a > 0.08) clay(g, path((q) => { q.moveTo(-9, y + 1); q.lineTo(9, y + 1); q.lineTo(0, y + 9 + a * 11); q.closePath(); }), dark(nc, 0.14), y, y + 20, 2); clay(g, path((q) => { q.moveTo(-13, y); q.quadraticCurveTo(0, y - 14, 13, y); q.quadraticCurveTo(7, y + 8, 0, y + 12); q.quadraticCurveTo(-7, y + 8, -13, y); }), nc, y - 9, y + 12, 3); }
  }, o.unge);
}
const kam = (c: string, y: number, s = 1): Draw => (g) => { clay(g, path((p) => { p.moveTo(-20 * s, y + 10); p.bezierCurveTo(-32 * s, y - 10 * s, -14 * s, y - 20 * s, -9 * s, y - 8 * s); p.bezierCurveTo(-8 * s, y - 30 * s, 10 * s, y - 30 * s, 9 * s, y - 8 * s); p.bezierCurveTo(16 * s, y - 20 * s, 32 * s, y - 10 * s, 20 * s, y + 10); p.closePath(); }), c, y - 26 * s, y + 10, 3); };

const EGNE: Partial<Record<GK, Draw>> = {
  lam,
  hoene: (g, l) => fjerkrae(g, l, { c: '#d9824f', hoved: '#e29560', vinge: '#c06a3c', mave: '#f3bd8c', naeb: 'spids', nc: '#ffc23d', tint: '#8a4a2a', bag: (q) => { for (const [r, c] of [[0.2, '#a85a34'], [0.6, '#c06a3c'], [1, '#d9824f']] as const) { q.save(); q.translate(36, -70); q.rotate(r); clay(q, oval(4, -30, 12, 30), c, -60, 0, 3); q.restore(); } }, top: (q, m) => { kam('#f0504e', -152, 0.8)(q, m); for (const s of [-1, 1]) clay(q, oval(s * 6, -92, 6, 9), '#f0504e', -101, -83, 2); } }),
  and: (g, l) => fjerkrae(g, l, { c: '#d9d3cc', hoved: '#2f9d6e', vinge: '#a98f7c', mave: '#f3efe9', naeb: 'bred', nc: '#ffc63d', tint: '#1f6d8a', bag: (q) => clay(q, path((p) => { p.moveTo(30, -40); p.quadraticCurveTo(70, -46, 78, -78); p.quadraticCurveTo(92, -40, 60, -22); p.closePath(); }), '#8a7466', -78, -22, 4), hals: (q) => { clay(q, path((p) => { p.moveTo(-46, -70); p.bezierCurveTo(-40, -96, 40, -96, 46, -70); p.bezierCurveTo(36, -44, -36, -44, -46, -70); }), '#a5644a', -92, -48, 4); clay(q, box(-34, -91, 68, 12, 6), '#ffffff', -91, -79, 2); }, top: (q) => gloss(q, -16, -142, 9, 5, -0.5, 0.35) }),
  kylling: (g, l) => fjerkrae(g, l, { c: '#ffd84d', vinge: '#ffc233', naeb: 'spids', unge: true, tint: '#a9714b' }),
  aelling: (g, l) => fjerkrae(g, l, { c: '#ffe58a', hoved: '#ffe07a', vinge: '#e5b95a', naeb: 'bred', nc: '#ff8f3a', unge: true, tint: '#7a5a3b', top: (q) => fill(q, path((p) => { p.moveTo(-30, -122); p.quadraticCurveTo(0, -152, 30, -122); p.quadraticCurveTo(12, -128, 0, -116); p.quadraticCurveTo(-12, -128, -30, -122); }), '#b98a4a') }),
  gaesling: (g, l) => fjerkrae(g, l, { c: '#c9cf9a', hoved: '#d9dca6', vinge: '#a9b07c', naeb: 'bred', nc: '#6f6a7c', fod: '#8a8496', unge: true, tint: '#4a5a3a' }),
  gaas: (g, l) => {
    const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), glad = l.happy && !l.asleep, w = '#fbfaf6', sh = '#d9d6e6', a = Math.max(l.open ?? 0, glad ? 0.35 : 0);
    pose(g, l, 64, () => {
      if (!l.sit) for (const s of [-1, 1]) { const y = Math.max(0, Math.sin(t * 9 + (s > 0 ? Math.PI : 0))) * -10 * walk; clay(g, path((p) => { p.moveTo(s * 20 - 5, -12 + y); p.lineTo(s * 20 - 18, 2 + y); p.quadraticCurveTo(s * 20, 6 + y, s * 20 + 18, 2 + y); p.lineTo(s * 20 + 5, -12 + y); p.closePath(); }), ORANGE, -12 + y, 4 + y, 2); } else g.translate(0, 8);
      clay(g, path((p) => { p.moveTo(34, -44); p.quadraticCurveTo(72, -48, 86, -80); p.quadraticCurveTo(94, -38, 58, -18); p.closePath(); }), sh, -80, -18, 4);
      const vinge = (s: number) => { const v = glad ? 1.5 + Math.sin(t * 14) * 0.5 : 0.14 + a * 0.6; g.save(); g.translate(s * 48, -66); g.rotate(-s * v); clay(g, path((p) => { p.moveTo(-s * 12, -8); p.bezierCurveTo(s * 20, -14, s * 24, 34, s * 8, 56); p.quadraticCurveTo(-s * 6, 50, -s * 9, 40); p.quadraticCurveTo(-s * 18, 20, -s * 12, -8); }), sh, -12, 56, 4); g.restore(); };
      if (glad) { vinge(-1); vinge(1); } clay(g, oval(0, -48, 57, 43), w, -91, -5, 6); if (!glad) { vinge(-1); vinge(1); }
      const sv = Math.sin(t * 1.8) * 3 + (glad ? Math.sin(t * 8) * 5 : 0), ned = l.asleep ? 34 : 0, hx = sv + (l.look?.x ?? 0) * 3, hy = -160 + ned + (l.look?.y ?? 0) * 2; const hals = (y: number) => (c: G) => { c.moveTo(0, y); c.quadraticCurveTo(-4, -112, hx, hy + 8); }; line(g, sh, 40, hals(-104)); line(g, w, 36, hals(-70));
      clay(g, box(-22, -98, 44, 13, 6), '#4f9fe8', -98, -85, 2); clay(g, path((p) => { p.moveTo(8, -90); p.lineTo(26, -72); p.lineTo(10, -70); p.closePath(); }), '#4f9fe8', -90, -70, 2);
      g.translate(hx, hy); clay(g, circle(0, 0, 32), w, -32, 32, 5); look(g, l, -5, 36, 9.5, '#4a7fc0'); cheeks(g, 0, 10, 48, 10, '#ff7f8f', 0.5);
      if (a > 0.08) clay(g, oval(0, 14 + a * 9, 14, 7), '#d9702a', 8, 28, 2); clay(g, path((p) => { p.moveTo(-19, 11); p.quadraticCurveTo(-10, -5, 0, -8); p.quadraticCurveTo(10, -5, 19, 11); p.quadraticCurveTo(0, 23, -19, 11); }), ORANGE, -8, 18, 3); for (const s of [-1, 1]) fill(g, circle(s * 4.5, 4, 1.8), '#b8621e');
    });
  },
  ugle: (g, l) => {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#a9784f', sp = '#e6c39a', walk = clamp(l.walk ?? 0), glad = l.happy && !l.asleep;
    pose(g, l, 56, () => {
      for (const s of [-1, 1]) clay(g, oval(s * 17, -5 + Math.max(0, Math.sin(t * 9 + s * 1.57)) * -9 * walk, 14, 8), '#ffb43d', -13, 3, 2);
      const vinge = (s: number) => { g.save(); g.translate(s * 44, -88); g.rotate(-s * (glad ? 1.3 + Math.sin(t * 13) * 0.45 : 0.1 + (l.open ?? 0) * 0.3)); clay(g, path((p) => { p.moveTo(-s * 12, -10); p.bezierCurveTo(s * 20, -16, s * 26, 30, s * 8, 66); p.quadraticCurveTo(-s * 8, 52, -s * 8, 40); p.quadraticCurveTo(-s * 16, 20, -s * 12, -10); }), '#8a5d3c', -14, 66, 4); g.restore(); };
      if (glad) { vinge(-1); vinge(1); } const b = Math.sin(t * 2.2) * 1.5;
      for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 14, -136 + b); p.quadraticCurveTo(s * 40, -150, s * 54, -172 + b); p.quadraticCurveTo(s * 62, -140, s * 50, -112 + b); p.closePath(); }), '#8a5d3c', -172, -112, 3);
      clay(g, path((p) => { p.moveTo(0, -146 + b); p.bezierCurveTo(44, -148 + b, 58, -124, 55, -84); p.bezierCurveTo(56, -22, 38, -4, 0, -4); p.bezierCurveTo(-38, -4, -56, -22, -55, -84); p.bezierCurveTo(-58, -124, -44, -148 + b, 0, -146 + b); }), c, -148, -4, 7); fill(g, oval(0, -38, 34, 30), sp); for (const [x, y] of [[-14, -48], [14, -48], [0, -38], [-14, -26], [14, -26]]) line(g, '#a9784f', 4, (q) => { q.moveTo(x - 6, y); q.quadraticCurveTo(x, y + 6, x + 6, y); });
      if (!glad) { vinge(-1); vinge(1); } g.translate((l.look?.x ?? 0) * 3, -104 + b + (l.look?.y ?? 0) * 2); g.rotate(l.asleep ? 0.08 : Math.sin(t * 0.8) > 0.7 ? 0.22 : 0); g.translate(0, 104);
      for (const s of [-1, 1]) clay(g, circle(s * 23, -106, 27), sp, -133, -79, 3.5); if (!l.asleep && !l.happy && blinkAt(l.t, l.seed) < 0.8) for (const s of [-1, 1]) fill(g, circle(s * 23, -106, 18), '#ffc93f');
      look(g, l, -106, 46, 12.5, '#b06a10'); cheeks(g, 0, -80, 78, 12, '#ff8fa6', 0.4); if ((l.open ?? 0) > 0.08) clay(g, oval(0, -84 + (l.open ?? 0) * 5, 7, 7), '#e07b22', -91, -72, 1.5);
      clay(g, path((q) => { q.moveTo(-10, -96); q.quadraticCurveTo(0, -104, 10, -96); q.quadraticCurveTo(7, -84, 0, -79); q.quadraticCurveTo(-7, -84, -10, -96); }), '#ffa03a', -101, -79, 2.5);
    });
  },
  alpaka: (g, l) => {
    const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), c = '#fff1dc', glad = l.happy && !l.asleep;
    pose(g, l, 62, () => {
      for (const s of [-1, 1]) clay(g, box(s * 24 - 11, -30 + Math.max(0, Math.sin(t * 9 + s * 1.57)) * -10 * walk, 22, 31, 9), '#e2c6a2', -30, 1, 3); uld(g, 0, -56, 50, 34, 11, 16, c); clay(g, circle(56, -66, 13), c, -79, -53, 3);
      g.translate(Math.sin(t * 1.6) * 2 + (l.look?.x ?? 0) * 3, (l.asleep ? 12 : 0) + (glad ? Math.sin(t * 8) * 3 : 0)); uld(g, 0, -104, 27, 36, 9, 11, c, 4);
      for (const s of [-1, 1]) oere(g, s * 25, -170, s * (0.35 + Math.sin(t * 2.2) * 0.05), 10, 34, c, '#ffc3cf', 0.5); clay(g, path((p) => { p.moveTo(0, -188); p.bezierCurveTo(34, -188, 44, -166, 42, -146); p.bezierCurveTo(40, -118, 24, -108, 0, -108); p.bezierCurveTo(-24, -108, -40, -118, -42, -146); p.bezierCurveTo(-44, -166, -34, -188, 0, -188); }), '#ffe9cc', -188, -108, 5);
      uld(g, 0, -184, 26, 12, 8, 13, c, 4); for (const [x, k] of [[-20, '#ff7f9d'], [0, '#ffcb3a'], [20, '#5bb8f0']] as const) clay(g, circle(x, -96 + Math.abs(x) * -0.2, 7), k, -103, -89, 2); look(g, l, -150, 44, 11, '#7a5a8a'); cheeks(g, 0, -132, 62, 11, '#ff7f9a', 0.5); clay(g, oval(0, -127, 20, 14), '#fff8ee', -141, -113, 3); naese(g, -132, 7, '#8a6a6a'); snude(g, l, -127, 8, true);
    });
  },
  paafugl: (g, l) => {
    const t = l.t + (l.seed ?? 0) * 0.8, u = l.happy ? 1 : l.asleep ? 0.2 : 0.72 + Math.sin(t * 1.1) * 0.06;
    pose(g, l, 54, () => {
      for (const [n, R, c] of [[9, 118, '#2f9d8a'], [8, 92, '#3fb89a']] as const) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.5 * u; g.save(); g.translate(0, -46); g.rotate(a); clay(g, path((p) => { p.moveTo(-6, 0); p.bezierCurveTo(-24, -R * 0.6, -20, -R, 0, -R); p.bezierCurveTo(20, -R, 24, -R * 0.6, 6, 0); p.closePath(); }), c, -R, 0, 3); fill(g, oval(0, -R + 20, 11, 14), '#ffcb3a'); fill(g, oval(0, -R + 22, 7.5, 9.5), '#3a62d8'); fill(g, circle(0, -R + 25, 4), '#33206b'); g.restore(); }
      for (const s of [-1, 1]) { line(g, '#d9a03a', 6, (p) => { p.moveTo(s * 14, -14); p.lineTo(s * 14, -1); p.moveTo(s * 14 - 10, 2); p.lineTo(s * 14, -3); p.lineTo(s * 14 + 10, 2); }); }
      const b = Math.sin(t * 2.2) * 1.5; clay(g, path((p) => { p.moveTo(0, -120 + b); p.bezierCurveTo(26, -118, 24, -84, 36, -60); p.bezierCurveTo(48, -26, 26, -10, 0, -10); p.bezierCurveTo(-26, -10, -48, -26, -36, -60); p.bezierCurveTo(-24, -84, -26, -118, 0, -120 + b); }), '#3f7fe8', -120, -10, 6); fill(g, oval(0, -34, 20, 18), '#6fa5f5');
      g.translate((l.look?.x ?? 0) * 3, b); for (const x of [-12, 0, 12]) { line(g, '#2f62c8', 3.5, (p) => { p.moveTo(x * 0.3, -148); p.quadraticCurveTo(x * 0.8, -160, x, -170 + Math.abs(x) * 0.4); }); clay(g, circle(x, -173 + Math.abs(x) * 0.4, 5.5), '#ffcb3a', -179, -167, 1.5); } clay(g, circle(0, -122, 31), '#3f7fe8', -153, -91, 5);
      for (const s of [-1, 1]) fill(g, oval(s * 16, -125, 14, 15), '#eaf2ff'); look(g, l, -125, 33, 9.5, '#33206b'); cheeks(g, 0, -108, 44, 10, '#ff7f9a', 0.5); const a = l.open ?? 0; if (a > 0.08) clay(g, path((q) => { q.moveTo(-7, -110); q.lineTo(7, -110); q.lineTo(0, -101 + a * 9); q.closePath(); }), '#d9882a', -110, -90, 1.5); clay(g, path((q) => { q.moveTo(-10, -112); q.quadraticCurveTo(0, -123, 10, -112); q.quadraticCurveTo(5, -105, 0, -101); q.quadraticCurveTo(-5, -105, -10, -112); }), '#ffc23d', -119, -101, 2.5);
    });
  },
};
/** Fra art/dyr.ts, som de er. */
const GAMLE: Partial<Record<GK, Parameters<typeof dyr>[1]>> = { ko: 'ko', gris: 'gris', faar: 'faar', hane: 'hane', kanin: 'kanin', hund: 'hund', froe: 'froe' };

/** Dyret forfra med fødderne i (0, 0) og i sin egen store størrelse; gang selv med STR. */
export function gdyr(g: G, k: GK, l: Life) { const e = EGNE[k], d = DYR[k], o = GAMLE[k]; if (e) e(g, l); else if (d) krop(g, l, d); else dyr(g, o!, l); }
/** Det samme gennem et lærred i husk, så mange dyr kan være i live på én gang. */
export function levdyr(g: G, key: string, k: GK, l: Life, zoom = 0.62) { g.save(); g.translate(0, -108); live(g, key, 290, 270, (q) => { q.translate(0, 108); gdyr(q, k, l); }, zoom); g.restore(); }

import type { G } from '../engine/scene';
import { TAU, clamp, dark, light, mix } from '../engine/util';
import { store } from '../store';
import { INK, blinkAt, box, cheeks, circle, clay, fill, gloss, line, mouth, oval, path, poly, shadow } from './kit';
import { animal, type Animal, type Life } from './critters';

export type DyrId = 'ko' | 'gris' | 'faar' | 'hane' | 'kanin' | 'killing' | 'hund' | 'svane' | 'raev' | 'pindsvin' | 'egern' | 'froe' | 'pingvin' | 'isbjoern' | 'sael' | 'rensdyr' | 'sneugle'
  | 'guli' | 'drage' | 'spoegelse' | 'robot' | 'rumvaesen' | 'superkat' | 'superkanin' | 'superbamse';

const NOSE = '#5a4358', LINE = '#6b4358';
type Draw = (g: G, l: Life) => void;

/** Fælles liv: gang, hop, flyv, vand og søvn. Alt inden i fn tegnes, som om figuren står stille. */
function pose(g: G, l: Life, rx: number, fn: () => void, o: { hop?: boolean; dip?: number; float?: boolean; bare?: boolean } = {}) {
  const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0);
  g.save();
  if (l.water) {
    g.save(); const p = new Path2D(); p.moveTo(-400, -600); p.lineTo(400, -600); p.lineTo(400, -40); p.lineTo(rx + 14, -40); p.ellipse(0, -40, rx + 14, 10, 0, 0, Math.PI); p.lineTo(-400, -40); p.closePath(); g.clip(p);
    g.translate(0, (o.dip ?? 26) + Math.sin(t * 2.4) * 2.5); g.rotate(Math.sin(t * 1.7) * 0.035);
  } else if (l.air || o.float) { g.translate(0, (l.air ? -6 : -10) + Math.sin(t * 3) * 5); g.rotate(Math.sin(t * 2.1) * 0.05); }
  else {
    if (!l.sit && !o.bare) { const lift = o.hop ? Math.abs(Math.sin(t * 7)) * walk : 0; shadow(g, 0, 0, rx * (1 - lift * 0.18)); }
    if (walk && o.hop) { const h = Math.abs(Math.sin(t * 7)), q = 1 + (h - 0.35) * 0.1 * walk; g.translate(0, -h * 24 * walk); g.scale(2 - q, q); }
    else if (walk) { g.translate(0, -Math.abs(Math.sin(t * 9)) * 6 * walk); g.rotate(Math.sin(t * 9) * 0.07 * walk); }
    else if (l.happy && !l.asleep) { const h = Math.abs(Math.sin(t * 6)); g.translate(0, -h * 8); }
  }
  fn();
  if (l.water) { g.restore(); for (const k of [0, 1]) { g.strokeStyle = `rgba(255,255,255,${0.6 - k * 0.28})`; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, -40, rx + 15 + k * 18, 11 + k * (4 + Math.sin(t * 2.4)), 0, 0.1, Math.PI - 0.1); g.stroke(); } }
  g.restore();
}

/** Store, blanke øjne med farvet bund. Lukkes ved søvn, blink og glæde. */
function look(g: G, l: Life, y: number, gap: number, r: number, tint = '#8a6bb8', white = false) {
  const b = blinkAt(l.t, l.seed), lx = (l.look?.x ?? 0) * r * 0.24, ly = (l.look?.y ?? 0) * r * 0.24;
  for (const s of [-1, 1]) {
    g.save(); g.translate((s * gap) / 2, y);
    if (l.asleep || l.happy || b > 0.8) line(g, INK, r * 0.36, (c) => { if (l.happy && !l.asleep) { c.moveTo(-r, r * 0.4); c.bezierCurveTo(-r * 0.7, -r * 0.8, r * 0.7, -r * 0.8, r, r * 0.4); } else { c.moveTo(-r, r * 0.1); c.bezierCurveTo(-r * 0.6, r * 0.75, r * 0.6, r * 0.75, r, r * 0.1); } });
    else {
      g.scale(1, 1 - b * 0.9);
      if (white) fill(g, oval(0, 0, r * 1.42, r * 1.62), '#fff');
      g.translate(lx, ly);
      const gr = g.createLinearGradient(0, -r * 1.2, 0, r * 1.2); gr.addColorStop(0, INK); gr.addColorStop(0.55, INK); gr.addColorStop(1, mix(INK, tint, 0.85));
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * 0.98, r * 1.2, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-r * 0.24, -r * 0.46, r * 0.4, r * 0.44, -0.3, 0, TAU); g.fill();
      g.globalAlpha *= 0.85; g.beginPath(); g.arc(r * 0.36, r * 0.46, r * 0.19, 0, TAU); g.fill();
    }
    g.restore();
  }
}
/** Lille w-mund under snuden; rigtig mund, når der tales. */
function snout(g: G, l: Life, y: number, w = 9, teeth = false) {
  const open = l.open ?? 0;
  if (open > 0.08 || (l.happy && !l.asleep)) { mouth(g, 0, y + 2, w * 2, Math.max(open, 0.35)); if (teeth) fill(g, box(-4.5, y + 3, 9, 7, 2), '#fff'); return; }
  if (teeth) { fill(g, box(-5, y + 4, 10, 9, 3), '#fff'); line(g, 'rgba(59,47,74,.25)', 1.4, (c) => { c.moveTo(0, y + 5); c.lineTo(0, y + 11); }); }
  line(g, LINE, 2.8, (c) => { c.moveTo(-w, y + 3); c.quadraticCurveTo(-w * 0.5, y + 8.5, 0, y + 1); c.quadraticCurveTo(w * 0.5, y + 8.5, w, y + 3); });
}
const nose = (g: G, y: number, r: number, c = NOSE) => { fill(g, path((p) => { p.moveTo(-r, y - r * 0.5); p.quadraticCurveTo(0, y - r * 1.1, r, y - r * 0.5); p.quadraticCurveTo(r * 0.8, y + r * 0.5, 0, y + r * 0.8); p.quadraticCurveTo(-r * 0.8, y + r * 0.5, -r, y - r * 0.5); }), c); gloss(g, -r * 0.35, y - r * 0.4, r * 0.32, r * 0.18); };
const whisk = (g: G, y: number, x = 34) => { for (const s of [-1, 1]) for (const k of [-5, 4]) line(g, 'rgba(107,67,88,.35)', 2.2, (c) => { c.moveTo(s * x, y + k * 0.4); c.lineTo(s * (x + 27), y + k); }); };
/** Øre: rod i (x, y), spids opad. */
function ear(g: G, x: number, y: number, r: number, w: number, h: number, c: string, inner: string | null, point = 0) {
  g.save(); g.translate(x, y); g.rotate(r);
  const f = (k: number, d: number) => path((p) => { p.moveTo(-w * k, d); p.bezierCurveTo(-w * k * (1.25 - point * 0.35), -h * k * 0.62, -w * k * (0.75 - point * 0.6), -h * k, 0, -h * k); p.bezierCurveTo(w * k * (0.75 - point * 0.6), -h * k, w * k * (1.25 - point * 0.35), -h * k * 0.62, w * k, d); p.quadraticCurveTo(0, d + 10 * k, -w * k, d); });
  clay(g, f(1, 4), c, -h, 9, 3.5); if (inner) fill(g, f(0.58, 0), inner); g.restore();
}
const star = (x: number, y: number, r: number) => path((p) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); });
const heart = (x: number, y: number, r: number) => path((p) => { p.moveTo(x, y + r); p.bezierCurveTo(x - r * 1.8, y - r * 0.2, x - r * 0.8, y - r * 1.5, x, y - r * 0.4); p.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.8, y - r * 0.2, x, y + r); });

interface Kid {
  c: string; belly?: string; feet?: string; arms?: string; muzzle?: string; nose?: string; tint?: string; s?: number; hop?: boolean;
  eye?: [y: number, gap: number, r: number]; teeth?: boolean; whiskers?: boolean; cheek?: string; dip?: number;
  /** Tørklæde eller krave uden på armene. */
  scarf?: string;
  /** Bag kroppen, bag hovedet, på hovedet (klippet) og foran ansigtet. */
  back?: Draw; behind?: Draw; mark?: Draw; top?: Draw; chest?: Draw;
  hero?: { cape: string; mask: string; badge: Draw };
  face?: Draw; arm?: number | null; hold?: Draw;
}
const HEAD = path((p) => { p.moveTo(0, -162); p.bezierCurveTo(38, -162, 60, -139, 60, -110); p.bezierCurveTo(60, -80, 35, -66, 0, -66); p.bezierCurveTo(-35, -66, -60, -80, -60, -110); p.bezierCurveTo(-60, -139, -38, -162, 0, -162); });
const BODY = path((p) => { p.moveTo(-24, -80); p.bezierCurveTo(-46, -58, -52, -5, 0, -5); p.bezierCurveTo(52, -5, 46, -58, 24, -80); p.closePath(); });

/** Buttet lille dyr: stort hoved, lille krop, korte arme og ben. Alt andet er tilbehør. */
function kid(g: G, l: Life, k: Kid) {
  const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), rest = l.sit || l.asleep, feet = k.feet ?? k.c, happy = l.happy && !l.asleep;
  pose(g, l, 58, () => {
    if (k.s) g.scale(k.s, k.s);
    if (rest) g.translate(0, 5);
    if (k.hero) { if (l.air) g.rotate(0.14); cape(g, l, k.hero.cape, t); }
    k.back?.(g, l);
    const foot = (s: number) => {
      const step = Math.sin(t * 9 + (s > 0 ? Math.PI : 0)), y = walk && !k.hop ? Math.max(0, step) * -11 * walk : l.air ? 3 + Math.sin(t * 5 + s) * 3 : 0;
      if (rest) { clay(g, oval(s * 29, -12, 16, 17, s * 0.3), feet, -29, 5, 4); fill(g, oval(s * 30, -10, 8, 8.5), mix(feet, '#ff9db0', 0.5)); }
      else clay(g, oval(s * 21, -8 + y, 18, 11, s * (l.air ? 0.5 : 0.06)), feet, -19 + y, 3 + y, 3);
    };
    if (!rest) { foot(-1); foot(1); }
    clay(g, BODY, k.c, -80, -5, 6);
    if (k.belly) fill(g, oval(0, -36, 27, 28), k.belly);
    if (rest) { foot(-1); foot(1); }
    k.chest?.(g, l);
    if (k.hero) { fill(g, circle(0, -40, 15), light(k.hero.cape, 0.75)); k.hero.badge(g, l); }
    const arm = (s: number) => {
      let a = k.arm || 0.42, up = 0; // up: armen rækker ud bag hovedet, så hånden kan ses
      if (happy) { a = 2.1 + Math.sin(t * 13 + s) * 0.22; up = 1; } else if (l.asleep) a = 0.15;
      else if (l.air && k.hero) { a = (s > 0 ? 2.5 : 0.8) + Math.sin(t * 6) * 0.05; up = s > 0 ? 1.35 : 0; }
      else if (l.air) a = 1.5 + Math.sin(t * 12) * 0.35;
      else if (l.water) a = 1.25 + Math.sin(t * 5 + s) * 0.3; else if (walk) a += Math.sin(t * 9 + (s > 0 ? 0 : Math.PI)) * 0.4 * walk;
      g.save(); g.translate(s * (31 + up * 9), -66 - up * 6); g.rotate(-s * a); if (up) g.scale(1 + up * 0.08, 1 + up * 0.28); clay(g, oval(0, 17, 12, 22), k.arms ?? k.c, -5, 39, 3.5); g.restore();
    };
    if (k.arm !== null) { arm(-1); arm(1); }
    if (k.scarf) clay(g, path((p) => { p.moveTo(-38, -74); p.quadraticCurveTo(0, -62, 38, -74); p.quadraticCurveTo(46, -60, 34, -55); p.quadraticCurveTo(0, -44, -34, -55); p.quadraticCurveTo(-46, -60, -38, -74); }), k.scarf, -74, -48, 3);
    if (k.hold && !happy) k.hold(g, l);
    // Hoved
    g.translate((l.look?.x ?? 0) * 2.5, -72 + Math.sin(t * 2.2) * 1.4 + (l.asleep ? 7 : 0) + (l.look?.y ?? 0) * 1.5); g.rotate(Math.sin(t * 1.3) * 0.03 + (l.asleep ? 0.12 : 0) + (happy ? Math.sin(t * 7) * 0.05 : 0)); g.translate(0, 72);
    k.behind?.(g, l);
    clay(g, HEAD, k.c, -162, -66, 6);
    if (k.mark) { g.save(); g.clip(HEAD); k.mark(g, l); g.restore(); }
    if (k.muzzle) clay(g, oval(0, -88, 25, 17), k.muzzle, -105, -71, 2.5);
    const [ey, gap, r] = k.eye ?? [-108, 58, 11.5];
    if (k.hero) clay(g, path((p) => { p.moveTo(0, ey - 15); p.bezierCurveTo(24, ey - 30, 56, ey - 24, 59, ey - 5); p.bezierCurveTo(60, ey + 14, 44, ey + 24, 24, ey + 19); p.quadraticCurveTo(9, ey + 14, 0, ey + 6); p.quadraticCurveTo(-9, ey + 14, -24, ey + 19); p.bezierCurveTo(-44, ey + 24, -60, ey + 14, -59, ey - 5); p.bezierCurveTo(-56, ey - 24, -24, ey - 30, 0, ey - 15); }), k.hero.mask, ey - 26, ey + 22, 3);
    if (k.face) k.face(g, l); else look(g, l, ey, gap, r, k.tint, !!k.hero);
    cheeks(g, 0, ey + 21, gap + 26, 13, k.cheek ?? '#ff7f9a', 0.45);
    if (k.whiskers) whisk(g, -90);
    if (k.nose) { nose(g, -94, 7.5, k.nose); snout(g, l, -89, 9, k.teeth); }
    k.top?.(g, l);
  }, { hop: k.hop, dip: k.dip });
}
/** Kappen bag ryggen: hænger, blafrer i luften. */
function cape(g: G, l: Life, c: string, t: number) {
  const f = Math.sin(t * (l.air ? 9 : 2)) * (l.air ? 7 : 2.5), u = l.air ? 1 : clamp(l.walk ?? 0) * 0.4;
  clay(g, path((p) => { p.moveTo(-28, -80); p.bezierCurveTo(-60 - u * 12, -56, -70 - u * 18, -28 + f, -68 - u * 26 + f, -4 + u * 16); p.quadraticCurveTo(-30, 8 + u * 22 - f, 0, -2 + u * 22 + f); p.quadraticCurveTo(30, 8 + u * 22 + f, 68 + u * 26 + f, -4 + u * 16); p.bezierCurveTo(70 + u * 18, -28 - f, 60 + u * 12, -56, 28, -80); p.closePath(); }), c, -80, 14, 5);
}
const pads = (c: string): Draw => (g) => { for (const s of [-1, 1]) for (const x of [-5, 1]) line(g, c, 2, (q) => { q.moveTo(s * 22 + x + 2, -7); q.lineTo(s * 22 + x + 2, -1); }); };
const tailCurl = (c: string, tip: string | null, w = 13): Draw => (g, l) => {
  const a = Math.sin(l.t * (l.happy ? 9 : 2.6)) * (l.happy ? 12 : 7), f = (q: G) => { q.moveTo(30, -18); q.bezierCurveTo(78, -14, 58, -62, 80 + a, -78); };
  line(g, dark(c, 0.12), w + 1.5, f); line(g, c, w - 2, f); if (tip) line(g, tip, w - 2, (q) => { q.moveTo(77 + a * 0.9, -71); q.lineTo(80 + a, -78); });
};
const catEars = (c: string, inner: string): Draw => (g, l) => { const w = Math.max(0, Math.sin(l.t * 1.9 + (l.seed ?? 0)) - 0.94) * 4; for (const s of [-1, 1]) ear(g, s * 36, -146, s * (0.4 + (s > 0 ? w : 0)), 21, 42, c, inner, 0.85); };
const bunEars = (c: string, inner: string, flop: number): Draw => (g, l) => { const w = Math.sin(l.t * 2.3 + (l.seed ?? 0)) * 0.05 + (l.walk ? Math.sin(l.t * 14) * 0.1 : 0) + (l.asleep ? 0.6 : 0); for (const s of [-1, 1]) ear(g, s * 22, -150, s * (0.16 + (s > 0 ? flop : 0)) + s * w, 13.5, 64, c, inner); };
const tuft = (g: G, c: string) => fill(g, path((p) => { p.moveTo(-13, -72); p.quadraticCurveTo(-16, -60, -8, -57); p.quadraticCurveTo(-6, -48, 0, -46); p.quadraticCurveTo(6, -48, 8, -57); p.quadraticCurveTo(16, -60, 13, -72); }), c);

const KIDS: Partial<Record<DyrId, Kid>> = {
  kanin: { c: '#f0d3b4', belly: '#fff6ea', muzzle: '#fff6ea', nose: '#ff8fa6', teeth: true, hop: true, tint: '#b07a4e', back: (g) => clay(g, circle(38, -20, 14), '#fff6ea', -34, -6, 3), behind: bunEars('#f0d3b4', '#ffb3bd', 0.42),
    mark: (g) => { fill(g, oval(0, -150, 9, 34), '#fff6ea'); } },
  killing: { c: '#cfc7dc', belly: '#fffaf4', feet: '#fffaf4', s: 0.9, dip: 14, eye: [-105, 62, 15], muzzle: '#fffaf4', nose: '#ff8fa6', whiskers: true, tint: '#58a8d8', back: tailCurl('#cfc7dc', '#fffaf4', 15), behind: catEars('#cfc7dc', '#ffb3c6'),
    chest: (g, l) => { tuft(g, '#fffaf4'); pads('rgba(107,67,88,.28)')(g, l); }, mark: (g) => { for (const x of [-13, 0, 13]) line(g, '#aea3c2', 6, (c) => { c.moveTo(x, -170); c.lineTo(x * 0.72, -143 + Math.abs(x) * 0.5); }); for (const s of [-1, 1]) for (const y of [-112, -98]) line(g, '#aea3c2', 5, (c) => { c.moveTo(s * 64, y); c.lineTo(s * 52, y + 3); }); } },
  hund: { c: '#f3c98f', belly: '#fff6e6', muzzle: '#fff6e6', tint: '#a9714b', back: (g, l) => { const a = Math.sin(l.t * (l.happy ? 18 : 6)) * 13; line(g, '#d9a566', 13, (q) => { q.moveTo(30, -24); q.quadraticCurveTo(58, -28, 62 + a, -56); }); },
    mark: (g) => { fill(g, oval(30, -114, 24, 27, 0.25), '#c98a5a'); fill(g, path((p) => { p.moveTo(-9, -164); p.quadraticCurveTo(0, -128, -13, -100); p.lineTo(13, -100); p.quadraticCurveTo(0, -128, 9, -164); }), '#fff6e6'); },
    chest: (g) => { clay(g, box(-29, -73, 58, 13, 6.5), '#ff6258', -73, -60, 2); clay(g, circle(0, -55, 8.5), '#ffcb3a', -64, -46, 2); },
    top: (g, l) => {
      const p = Math.sin(l.t * 2.2) * 0.05 + (l.walk ? Math.sin(l.t * 18) * 0.14 : 0) + (l.happy ? 0.25 : 0);
      for (const s of [-1, 1]) { g.save(); g.translate(s * 46, -146); g.rotate(s * (-0.28 - p)); clay(g, oval(s * 8, 28, 17, 33, s * -0.12), '#b97a4a', -5, 61, 4.5); g.restore(); }
      nose(g, -95, 9.5); if (l.happy && !l.asleep) { fill(g, box(-7, -83, 14, 19, 7), '#ff7f8f'); line(g, '#e0657a', 2, (c) => { c.moveTo(0, -80); c.lineTo(0, -70); }); line(g, LINE, 2.8, (c) => { c.moveTo(-11, -84); c.quadraticCurveTo(0, -78, 11, -84); }); } else snout(g, l, -88, 10);
    } },
  raev: { c: '#ff9350', belly: '#fff3e2', feet: '#7a5058', arms: '#7a5058', nose: NOSE, tint: '#4fae6a',
    back: (g, l) => { g.save(); g.translate(30, -16); g.rotate(0.15 + Math.sin(l.t * (l.happy ? 8 : 2.4)) * 0.12); const b = path((p) => { p.moveTo(-8, 6); p.bezierCurveTo(60, 18, 74, -44, 40, -92); p.bezierCurveTo(8, -70, 4, -40, -8, 6); }); clay(g, b, '#ff9350', -92, 12, 5); g.save(); g.clip(b); fill(g, path((p) => { p.moveTo(-10, -62); p.lineTo(16, -70); p.lineTo(26, -56); p.lineTo(40, -66); p.lineTo(52, -54); p.lineTo(80, -66); p.lineTo(60, -120); p.lineTo(0, -120); }), '#fff3e2'); g.restore(); g.restore(); },
    behind: (g) => { for (const s of [-1, 1]) { ear(g, s * 37, -146, s * 0.36, 23, 50, '#ff9350', '#7a5058', 0.9); } },
    mark: (g) => { for (const s of [-1, 1]) fill(g, path((p) => { p.moveTo(0, -96); p.bezierCurveTo(s * 22, -98, s * 36, -112, s * 64, -110); p.lineTo(s * 60, -50); p.lineTo(0, -50); }), '#fff3e2'); } },
  egern: { c: '#d9784a', belly: '#fff0da', muzzle: '#fff0da', nose: '#7a4040', teeth: true, hop: true, tint: '#a9714b', arm: 0.1,
    back: (g, l) => { g.save(); g.translate(18, -8); g.rotate(Math.sin(l.t * 2) * 0.04 + (l.happy ? Math.sin(l.t * 9) * 0.06 : 0)); clay(g, path((p) => { p.moveTo(-10, 6); p.bezierCurveTo(70, 16, 74, -58, 60, -96); p.bezierCurveTo(56, -140, 96, -128, 86, -160); p.bezierCurveTo(66, -196, 4, -170, 16, -108); p.bezierCurveTo(22, -66, 10, -40, -10, 6); }), '#c4622f', -180, 10, 7); fill(g, path((p) => { p.moveTo(24, -20); p.bezierCurveTo(56, -40, 44, -80, 40, -108); p.bezierCurveTo(38, -140, 58, -150, 68, -156); p.bezierCurveTo(30, -168, 24, -130, 30, -100); p.bezierCurveTo(34, -66, 34, -44, 24, -20); }), '#eb9a63'); g.restore(); },
    behind: (g) => { for (const s of [-1, 1]) { g.save(); g.translate(s * 40, -180); g.rotate(s * 0.24); fill(g, path((p) => { p.moveTo(-8, 4); p.quadraticCurveTo(-9, -12, -5, -20); p.quadraticCurveTo(-2, -12, 1, -26); p.quadraticCurveTo(4, -12, 8, -18); p.quadraticCurveTo(9, -8, 7, 4); }), '#a84f26'); g.restore(); ear(g, s * 32, -150, s * 0.24, 15, 40, '#d9784a', '#ffc7a0', 0.8); } },
    hold: (g) => { g.save(); g.translate(0, -44); clay(g, oval(0, 4, 13, 15), '#d99a4e', -11, 19, 3); clay(g, path((p) => { p.moveTo(-16, -3); p.quadraticCurveTo(-14, -17, 0, -17); p.quadraticCurveTo(14, -17, 16, -3); p.quadraticCurveTo(0, 2, -16, -3); }), '#8a5a3b', -17, 0, 2); line(g, '#8a5a3b', 4, (c) => { c.moveTo(0, -16); c.lineTo(2, -22); }); g.restore(); for (const s of [-1, 1]) clay(g, oval(s * 15, -42, 9, 8, s * 0.5), '#d9784a', -50, -34, 2); } },
  isbjoern: { c: '#f6f9ff', belly: '#ffffff', muzzle: '#ffffff', nose: '#4d4a68', tint: '#4aa3d8', cheek: '#ff9db0', scarf: '#4f9fe8',
    behind: (g) => { for (const s of [-1, 1]) { clay(g, circle(s * 42, -150, 18), '#f6f9ff', -168, -132, 3.5); fill(g, circle(s * 42, -148, 9.5), '#ffc3cf'); } },
    chest: (g, l) => { const a = Math.sin(l.t * 2.4) * 2; clay(g, path((p) => { p.moveTo(12, -68); p.lineTo(34, -70); p.lineTo(38 + a, -28); p.lineTo(18 + a, -26); p.closePath(); }), '#4f9fe8', -70, -26, 2.5); for (const y of [-52, -40]) line(g, '#fff', 4, (c) => { c.moveTo(17, y); c.lineTo(34, y - 2); });  } },
  rensdyr: { c: '#c08a5e', belly: '#f7e3c8', feet: '#6b4a45', tint: '#8a5a3b', eye: [-118, 64, 11.5],
    back: (g) => clay(g, oval(36, -26, 13, 9, -0.5), '#f7e3c8', -35, -17, 2),
    behind: (g) => { for (const s of [-1, 1]) { const f = (c: G) => { c.moveTo(s * 20, -150); c.bezierCurveTo(s * 30, -178, s * 58, -172, s * 54, -204); c.moveTo(s * 41, -176); c.quadraticCurveTo(s * 30, -186, s * 32, -200); c.moveTo(s * 53, -184); c.quadraticCurveTo(s * 68, -184, s * 72, -196); }; line(g, '#8f6a50', 11, f); line(g, '#b08a6b', 5, f); clay(g, oval(s * 64, -134, 21, 11, s * 0.42), '#c08a5e', -146, -122, 3); } },
    mark: (g) => { for (const [x, y] of [[-14, -146], [2, -152], [15, -145]]) fill(g, oval(x, y, 4, 3.4), '#f7e3c8'); },
    chest: (g) => { clay(g, box(-29, -73, 58, 13, 6.5), '#e2504e', -73, -60, 2); clay(g, circle(0, -55, 9.5), '#ffcb3a', -65, -45, 2); fill(g, circle(0, -52, 2.6), '#a86d10'); },
    top: (g, l) => { clay(g, oval(0, -86, 33, 20), '#f7e3c8', -106, -66, 3); clay(g, oval(0, -95, 13, 10.5), '#ff6258', -106, -84, 3); gloss(g, -4, -99, 4, 2.4); snout(g, l, -82, 10); } },
  superkat: { scarf: '#ff6258', c: '#8d84cf', belly: '#efeaff', muzzle: '#efeaff', nose: '#ff8fa6', whiskers: true, tint: '#4fbf63', back: tailCurl('#8d84cf', null, 14), behind: catEars('#8d84cf', '#ffb3c6'), hero: { cape: '#ff6258', mask: '#ffcb3a', badge: (g) => fill(g, star(0, -40, 12), '#ff6258') } },
  superkanin: { scarf: '#ff7fb2', c: '#fffaf4', belly: '#ffffff', muzzle: '#ffffff', nose: '#ff8fa6', teeth: true, hop: true, tint: '#e0609a', back: (g) => clay(g, circle(38, -20, 13), '#fffaf4', -33, -7, 3), behind: bunEars('#fffaf4', '#ffb3c6', 0), hero: { cape: '#ff7fb2', mask: '#35b8b0', badge: (g) => fill(g, heart(0, -39, 9), '#ff5f9d') } },
  superbamse: { scarf: '#3f8fe8', c: '#c48a5a', belly: '#f7dfc0', muzzle: '#f7dfc0', nose: NOSE, tint: '#a9714b', behind: (g) => { for (const s of [-1, 1]) { clay(g, circle(s * 42, -150, 19), '#c48a5a', -169, -131, 3.5); fill(g, circle(s * 42, -148, 10), '#f7dfc0'); } },
    hero: { cape: '#3f8fe8', mask: '#ff6258', badge: (g) => { fill(g, oval(0, -36, 6.5, 5.5), '#3f8fe8'); for (const x of [-7.5, -2.6, 2.6, 7.5]) fill(g, circle(x, -45 + Math.abs(x) * 0.45, 2.7), '#3f8fe8'); } } },
};

// ---- Guli-bas ----
const GUL = '#ffd34a';
const stitch = (g: G, f: (g: G) => void, w = 2.6) => { g.setLineDash([5, 5.5]); line(g, '#d6952a', w, f); g.setLineDash([]); };
/** Elins gule tøjdyr. shy: poterne for munden. Uden shy bliver den selv genert ind imellem. */
export function guli(g: G, l: Life, shy?: boolean) {
  const kind = store.guli, t = l.t + (l.seed ?? 0) * 0.8, busy = l.happy || l.walk || l.air || l.water || l.asleep || (l.open ?? 0) > 0.05;
  const s = shy ?? (!busy && (t % 9) > 5.4), inner = '#fff0b8';
  const button = (g: G) => {
    if (l.asleep || l.happy) { for (const k of [-1, 1]) line(g, NOSE, 3.6, (c) => { const d = l.happy && !l.asleep ? -1 : 1; c.moveTo(k * 28 - 10, -106 - d * 2); c.quadraticCurveTo(k * 28, -106 + d * 10, k * 28 + 10, -106 - d * 2); }); return; }
    const b = 1 - blinkAt(l.t, l.seed) * 0.85;
    for (const [k, c, r] of [[-1, '#5a4358', 12.5], [1, '#4d6fb5', 11]] as const) {
      g.save(); g.translate(k * 28 + (l.look?.x ?? 0) * 2, -107 + (l.look?.y ?? 0) * 2); g.scale(1, b);
      clay(g, circle(0, 0, r), c, -r, r, 2.4); g.strokeStyle = light(c, 0.3); g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, r * 0.66, 0, TAU); g.stroke();
      line(g, '#ffe9a8', 2.2, (q) => { q.moveTo(-2.6, -2.6); q.lineTo(2.6, 2.6); q.moveTo(2.6, -2.6); q.lineTo(-2.6, 2.6); });
      gloss(g, -r * 0.42, -r * 0.55, r * 0.34, r * 0.24, -0.6, 0.95); g.restore();
    }
  };
  const flop = Math.sin(t * 2) * 0.05;
  kid(g, { ...l, look: s && !l.look ? { x: -0.7, y: 0.5 } : l.look }, {
    c: GUL, belly: inner, arm: s ? null : 0.3, cheek: s ? '#ff5f6a' : '#ff8a7a', feet: kind === 'and' ? '#ffa445' : undefined, muzzle: kind === 'and' ? undefined : inner, hop: kind === 'kanin',
    back: kind === 'kat' ? tailCurl('#f5bf33', null, 14) : kind === 'and' ? (q) => clay(q, path((p) => { p.moveTo(24, -26); p.quadraticCurveTo(56, -24, 60, -48); p.quadraticCurveTo(62, -8, 26, -10); }), '#f5bf33', -48, -8, 3) : undefined,
    behind: (q) => {
      if (kind === 'bamse') for (const k of [-1, 1]) { g.save(); g.translate(k * 42, -148); g.rotate(k * (0.12 + flop)); clay(q, circle(0, 0, 20), GUL, -20, 20, 4); fill(q, circle(0, 2, 11), inner); g.restore(); }
      else if (kind === 'kat') for (const k of [-1, 1]) ear(q, k * 37, -146, k * (0.42 + (k > 0 ? 0.28 + flop : 0)), 21, 40, GUL, inner, 0.75);
      else if (kind === 'and') { for (const k of [-0.5, 0, 0.5]) { g.save(); g.translate(k * 10, -158); g.rotate(k + flop); clay(q, oval(0, -12, 6, 15), '#f5bf33', -27, 3, 2); g.restore(); } }
    },
    mark: (q) => { stitch(q, (c) => { c.moveTo(0, -162); c.lineTo(0, kind === 'and' ? -108 : -106); }); },
    chest: (q) => {
      stitch(q, (c) => { c.moveTo(0, -64); c.lineTo(0, -8); });
      // Lappen
      q.save(); q.translate(17, -25); q.rotate(0.16); const p = box(-13, -12, 26, 24, 6); clay(q, p, '#7cc4f0', -12, 12, 2); q.save(); q.clip(p); for (const x of [-7, 2, 11]) line(q, 'rgba(255,255,255,.55)', 3, (c) => { c.moveTo(x, -14); c.lineTo(x, 14); }); q.restore(); q.setLineDash([3.5, 3.5]); q.strokeStyle = '#3f6fb0'; q.lineWidth = 2; q.lineCap = 'butt'; q.stroke(box(-15.5, -14.5, 31, 29, 7)); q.setLineDash([]); q.restore();
    },
    face: button,
    top: (q) => {
      if (kind === 'kanin') for (const k of [-1, 1]) { q.save(); q.translate(k * 26, -154); q.rotate(k * (2.32 - flop * 2 - (l.air || l.happy ? 1 : 0) - (l.walk ? Math.sin(t * 14) * 0.2 : 0))); clay(q, oval(0, -33, 15, 38), GUL, -71, 5, 4); fill(q, oval(0, -36, 8, 26), inner); q.restore(); }
      if (kind === 'and') { const o = Math.max(l.open ?? 0, l.happy && !l.asleep ? 0.4 : 0); if (o > 0.08) clay(q, oval(0, -82 + o * 7, 17, 8), '#e07b22', -90, -70, 2); clay(q, path((p) => { p.moveTo(-26, -91); p.quadraticCurveTo(0, -114, 26, -91); p.quadraticCurveTo(0, -76, -26, -91); }), '#ff9a3d', -104, -82, 3); }
      else { nose(q, -95, 8, '#a86440'); if ((l.open ?? 0) > 0.08 || l.happy) mouth(q, 0, -85, 18, Math.max(l.open ?? 0, 0.3)); else line(q, '#a86440', 2.6, (c) => { c.moveTo(0, -90); c.lineTo(0, -84); c.moveTo(-9, -82); c.quadraticCurveTo(0, -77, 9, -82); }); if (kind === 'kat') whisk(q, -90); }
      // Genert: begge poter op for munden, og brynene løfter sig
      if (s) for (const k of [-1, 1]) { const u = Math.sin(t * 5 + k) * 0.7; clay(q, oval(k * 21, -75 + u, 24, 13, k * 0.72), GUL, -97 + u, -53 + u, 4); stitch(q, (c) => { c.moveTo(k * 10, -93 + u); c.lineTo(k * 4, -87 + u); }, 2.2); line(q, '#c98a20', 3, (c) => { c.moveTo(k * 19, -130); c.lineTo(k * 34, -125); }); }
    },
  });
}

// ---- Dem med egen krop ----
const OWN: Partial<Record<DyrId, Draw>> = {
  guli,
  svane(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, w = '#fffdf8', sh = '#e4e1f3', flap = l.air ? 0.5 + Math.sin(t * 12) * 0.5 : l.happy ? 0.45 + Math.sin(t * 9) * 0.25 : 0.04 + Math.sin(t * 2) * 0.03, open = l.open ?? 0;
    pose(g, l, 74, () => {
      if (!l.water && !l.sit) for (const x of [-10, 14]) { const y = l.walk ? Math.max(0, Math.sin(t * 9 + x)) * -9 : 0; clay(g, oval(x + 6, -5 + y, 17, 7), '#ff9a3d', -12 + y, 2 + y, 2); }
      const wing = (k: number, c: string) => { g.save(); g.translate(2, -58); g.rotate(flap * 1.35 * k + 0.12); for (const [i, L] of [[0, 62], [1, 74], [2, 80]]) { g.save(); g.rotate(-0.34 + i * 0.3 + flap * (1 - i) * -0.25); clay(g, path((p) => { p.moveTo(8, -12); p.bezierCurveTo(-L * 0.4, -26, -L * 0.9, -20, -L, -4); p.bezierCurveTo(-L * 0.8, 12, -L * 0.3, 16, 8, 10); p.closePath(); }), i === 1 ? mix(c, sh, 0.5) : c, -22, 14, 3); g.restore(); } g.restore(); };
      if (l.air || l.happy) { g.save(); g.translate(14, -6); wing(1.15, sh); g.restore(); }
      line(g, sh, 36, (c) => { c.moveTo(38, -56); c.bezierCurveTo(78, -76, 14, -104 + Math.sin(t * 1.8) * 2 + (l.asleep ? 26 : 0), 42 + (l.asleep ? -8 : 0), -134 + (l.asleep ? 26 : 0)); });
      clay(g, path((p) => { p.moveTo(-84, -70); p.bezierCurveTo(-60, -66, -46, -82, -10, -80); p.bezierCurveTo(30, -84, 66, -74, 64, -42); p.bezierCurveTo(60, -4, -6, -2, -34, -10); p.bezierCurveTo(-66, -20, -76, -44, -84, -70); }), w, -84, -4, 6);
      const by = Math.sin(t * 1.8) * 2 + (l.asleep ? 26 : 0), hx = 56 + (l.look?.x ?? 0) * 3 + (l.asleep ? -8 : 0), hy = -140 + by + (l.look?.y ?? 0) * 2;
      const neck = (c: G) => { c.moveTo(38, -56); c.bezierCurveTo(78, -76, 14, -104 + by, hx - 14, hy + 6); }; line(g, w, 32, neck); line(g, 'rgba(160,150,200,.22)', 4, (c) => { c.moveTo(29, -70); c.bezierCurveTo(48, -84, 14, -108 + by, hx - 28, hy + 12); });
      wing(1, w);
      g.save(); g.translate(hx, hy); g.rotate(-open * 0.12 + (l.asleep ? 0.2 : 0));
      if (open > 0.08) { g.save(); g.rotate(open * 0.3); clay(g, path((p) => { p.moveTo(24, 8); p.quadraticCurveTo(46, 10, 56, 14); p.quadraticCurveTo(42, 22, 22, 18); }), '#e07b22', 6, 22, 2); g.restore(); }
      clay(g, path((p) => { p.moveTo(22, -4); p.quadraticCurveTo(44, -4, 60, 9); p.quadraticCurveTo(62, 16, 50, 16); p.quadraticCurveTo(34, 18, 20, 16); }), '#ff9a3d', -4, 18, 3);
      clay(g, oval(0, 0, 33, 29), w, -29, 29, 5); fill(g, path((p) => { p.moveTo(23, -8); p.quadraticCurveTo(33, -5, 32, 14); p.quadraticCurveTo(24, 12, 23, -8); }), '#5a4358');
      cheeks(g, -4, 12, 1, 12, '#ff7f9a', 0.5); g.save(); g.translate(5, -3); look(g, l, 0, 0.1, 9.5, '#5a7fd0'); g.restore();
      g.translate(-4, -27); g.rotate(-0.14); clay(g, path((p) => { p.moveTo(-14, 2); p.lineTo(-17, -15); p.lineTo(-7, -8); p.lineTo(0, -20); p.lineTo(7, -8); p.lineTo(17, -15); p.lineTo(14, 2); p.quadraticCurveTo(0, 6, -14, 2); }), '#ffcb3a', -20, 4, 2); fill(g, circle(0, -3, 2.8), '#ff6f9d');
      g.restore();
    }, { dip: 14 });
  },
  pindsvin(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), quill = (r: number, n: number, k: number, y: number) => path((p) => { for (let i = 0; i <= n * 2; i++) { const a = Math.PI * 0.94 + (i / (n * 2)) * Math.PI * 1.12, q = i % 2 ? r : r * k; p.lineTo(Math.cos(a) * q * 1.06, y + Math.sin(a) * q); } p.quadraticCurveTo(0, y + r * 1.1, Math.cos(Math.PI * 0.94) * r * k, y + Math.sin(Math.PI * 0.94) * r * k); });
    pose(g, l, 62, () => {
      const b = Math.sin(t * 2.2) * 1.2, p = l.asleep ? 5 : 0;
      for (const s of [-1, 1]) clay(g, oval(s * 21, -6 + Math.max(0, Math.sin(t * 9 + s)) * -8 * walk, 15, 9), '#e2b184', -15, 3, 2.5);
      clay(g, quill(56, 11, 1.22, -52 + p + b), '#7d5a55', -122, 0, 5); fill(g, quill(47, 9, 1.2, -50 + p + b), '#9a716a');
      g.save(); g.translate(26, -110 + p + b); g.rotate(0.3); clay(g, circle(0, 0, 14), '#ff6258', -14, 14, 3); line(g, '#7a4a35', 3.5, (c) => { c.moveTo(0, -11); c.quadraticCurveTo(1, -17, 5, -20); }); fill(g, oval(10, -17, 8, 4, -0.4), '#5fc36a'); gloss(g, -5, -5, 4, 2.6); g.restore();
      g.translate((l.look?.x ?? 0) * 2, p * 1.4 + b * 0.5);
      for (const s of [-1, 1]) clay(g, circle(s * 38, -78, 12), '#e2b184', -90, -66, 2.5);
      clay(g, path((q) => { q.moveTo(0, -78); q.bezierCurveTo(16, -96, 50, -84, 48, -50); q.bezierCurveTo(46, -18, 24, -8, 0, -8); q.bezierCurveTo(-24, -8, -46, -18, -48, -50); q.bezierCurveTo(-50, -84, -16, -96, 0, -78); }), '#ffe3c2', -90, -8, 5);
      look(g, l, -54, 46, 11, '#8a5a3b'); cheeks(g, 0, -36, 70, 12, '#ff7f8f', 0.5);
      clay(g, oval(0, -42, 10, 8), NOSE, -50, -34, 2); gloss(g, -3, -45, 3, 1.8); snout(g, l, -34, 8);
      for (const s of [-1, 1]) { g.save(); g.translate(s * 26, -26); g.rotate(-s * (l.happy ? 2.2 + Math.sin(t * 12) * 0.2 : 0.2)); clay(g, oval(0, 7, 7.5, 11), '#e2b184', -4, 18, 2); g.restore(); }
    }, { dip: -4 });
  },
  pingvin(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), c = '#4d6299';
    pose(g, l, 58, () => {
      for (const s of [-1, 1]) clay(g, oval(s * 21, -6 + Math.max(0, Math.sin(t * 9 + (s > 0 ? Math.PI : 0))) * -9 * walk + (l.air ? 4 : 0), 19, 9, s * 0.12), '#ff9a3d', -15, 4, 2.5);
      const wing = (s: number) => { g.save(); g.translate(s * 46, -78); g.rotate(-s * (l.happy ? 1.5 + Math.sin(t * 16) * 0.5 : l.air ? 1.3 + Math.sin(t * 15) * 0.6 : 0.3 + Math.sin(t * 2.2) * 0.04 + walk * (0.35 + Math.sin(t * 9 + s) * 0.2))); clay(g, oval(0, 23, 12, 30), dark(c, 0.08), -7, 53, 4); g.restore(); };
      wing(-1); wing(1);
      const b = Math.sin(t * 2.2) * 1.5, top = -156 + b;
      const p = path((q) => { q.moveTo(0, top); q.bezierCurveTo(42, top, 56, -118, 57, -78); q.bezierCurveTo(60, -20, 44, -4, 0, -4); q.bezierCurveTo(-44, -4, -60, -20, -57, -78); q.bezierCurveTo(-56, -118, -42, top, 0, top); }); clay(g, p, c, top, -4, 7);
      g.save(); g.clip(p); fill(g, path((q) => { q.moveTo(0, -126 + b); q.bezierCurveTo(16, -148 + b, 48, -138, 46, -102); q.bezierCurveTo(44, -88, 46, -76, 46, -58); q.bezierCurveTo(48, -20, 30, -8, 0, -8); q.bezierCurveTo(-30, -8, -48, -20, -46, -58); q.bezierCurveTo(-46, -76, -44, -88, -46, -102); q.bezierCurveTo(-48, -138, -16, -148 + b, 0, -126 + b); }), '#fffdf8'); g.restore();
      g.translate((l.look?.x ?? 0) * 2.5, b + (l.look?.y ?? 0) * 1.5);
      look(g, l, -110, 50, 11.5, '#5a7fd0'); cheeks(g, 0, -90, 74, 13, '#ff7f9a', 0.5);
      const o = l.open ?? 0; if (o > 0.08) clay(g, oval(0, -89 + o * 7, 12, 7), '#e07b22', -96, -78, 2);
      clay(g, path((q) => { q.moveTo(-16, -97); q.quadraticCurveTo(0, -112, 16, -97); q.quadraticCurveTo(0, -84, -16, -97); }), '#ff9a3d', -106, -87, 2.5);
      // Strikhue
      clay(g, path((q) => { q.moveTo(-44, -138); q.bezierCurveTo(-42, -182, 42, -182, 44, -138); q.closePath(); }), '#ff6258', -174, -136, 4); for (const x of [-22, 0, 22]) line(g, 'rgba(255,255,255,.35)', 3.5, (q) => { q.moveTo(x, -146); q.quadraticCurveTo(x * 0.8, -160, x * 0.45, -168); });
      clay(g, box(-49, -150, 98, 17, 8.5), '#fff6e6', -150, -133, 3); clay(g, circle(0, -176, 12), '#fff6e6', -188, -164, 3);
    });
  },
  sael(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, walk = clamp(l.walk ?? 0), c = '#bccde6', lt = '#eef4ff';
    pose(g, l, 76, () => {
      const b = Math.sin(t * 2) * 1.5, cl = l.happy ? Math.sin(t * 16) * 0.25 : 0;
      g.save(); g.translate(58, -20); g.rotate(-0.5 + Math.sin(t * 2.6) * 0.14 + walk * Math.sin(t * 9) * 0.3); for (const r of [-0.35, 0.35]) clay(g, oval(20, r * 26 - 4, 20, 9, r), dark(c, 0.08), -24, 16, 3); g.restore();
      clay(g, path((p) => { p.moveTo(-54, -44); p.bezierCurveTo(-56, 2, 30, 0, 62, -6); p.bezierCurveTo(84, -14, 66, -40, 44, -56); p.bezierCurveTo(24, -78, -44, -84, -54, -44); }), c, -74, 0, 6);
      fill(g, oval(-6, -26, 34, 20), lt);
      for (const s of [-1, 1]) { g.save(); g.translate(s * 42 - 4, -30); g.rotate(-s * (l.happy ? 0.7 + cl : 0.75 + (walk ? Math.sin(t * 9 + s) * 0.35 : 0))); clay(g, oval(s * 4, 15, 12, 23), dark(c, 0.06), -8, 38, 3.5); g.restore(); }
      g.translate(-4 + (l.look?.x ?? 0) * 3, b + (l.look?.y ?? 0) * 2 + (l.asleep ? 14 : 0)); g.rotate(Math.sin(t * 1.3) * 0.03 + (l.asleep ? 0.1 : 0) - (l.open ?? 0) * 0.06);
      const h = path((p) => { p.moveTo(0, -132); p.bezierCurveTo(38, -132, 58, -110, 59, -82); p.bezierCurveTo(60, -50, 34, -36, 0, -36); p.bezierCurveTo(-34, -36, -60, -50, -59, -82); p.bezierCurveTo(-58, -110, -38, -132, 0, -132); }); clay(g, h, c, -132, -36, 6);
      for (const [x, y, r] of [[-20, -122, 5], [-6, -126, 3.4], [22, -120, 4.5]]) fill(g, oval(x, y, r, r * 0.8), dark(c, 0.12));
      look(g, l, -84, 66, 14.5, '#5a7fd0'); cheeks(g, 0, -60, 92, 13, '#ff7f9a', 0.5);
      for (const s of [-1, 1]) clay(g, oval(s * 13, -58, 16, 13), lt, -71, -45, 2.5);
      whisk(g, -58, 26); nose(g, -68, 9, '#4d4a68'); if ((l.open ?? 0) > 0.08 || (l.happy && !l.asleep)) mouth(g, 0, -53, 18, Math.max(l.open ?? 0, 0.35)); else line(g, LINE, 2.6, (q) => { q.moveTo(-8, -52); q.quadraticCurveTo(0, -46, 8, -52); });
    }, { dip: 6 });
  },
  sneugle(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#eef1fb', sp = '#b9c3de', walk = clamp(l.walk ?? 0);
    pose(g, l, 56, () => {
      for (const s of [-1, 1]) clay(g, oval(s * 17, -5 + Math.max(0, Math.sin(t * 9 + s * 1.57)) * -9 * walk + (l.air ? 3 : 0), 14, 8), '#ffb43d', -13, 3, 2);
      const wing = (s: number) => { g.save(); g.translate(s * 44, -88); g.rotate(-s * (l.air ? 1.35 + Math.sin(t * 11) * 0.65 : l.happy ? 1.3 + Math.sin(t * 13) * 0.45 : 0.1)); clay(g, path((p) => { p.moveTo(-s * 12, -10); p.bezierCurveTo(s * 20, -16, s * 26, 30, s * 8, 66); p.quadraticCurveTo(s * 1, 60, s * -2, 52); p.quadraticCurveTo(-s * 8, 50, -s * 8, 40); p.quadraticCurveTo(-s * 16, 20, -s * 12, -10); }), '#d9e0f2', -14, 66, 4); for (const y of [14, 32]) line(g, sp, 4, (q) => { q.moveTo(s * 1, y); q.quadraticCurveTo(s * 6, y + 5, s * 11, y - 1); }); g.restore(); };
      if (l.air || l.happy) { wing(-1); wing(1); }
      const b = Math.sin(t * 2.2) * 1.5;
      clay(g, path((p) => { p.moveTo(0, -150 + b); p.bezierCurveTo(44, -152 + b, 58, -126, 55, -84); p.bezierCurveTo(56, -22, 38, -4, 0, -4); p.bezierCurveTo(-38, -4, -56, -22, -55, -84); p.bezierCurveTo(-58, -126, -44, -152 + b, 0, -150 + b); }), c, -152, -4, 7);
      for (const [x, y] of [[-20, -50], [0, -50], [20, -50], [-10, -36], [10, -36], [-20, -24], [0, -22], [20, -24]]) line(g, sp, 4, (q) => { q.moveTo(x - 5, y); q.quadraticCurveTo(x, y + 5, x + 5, y); });
      if (!(l.air || l.happy)) { wing(-1); wing(1); }
      const tilt = Math.sin(t * 0.8) > 0.7 ? 0.22 : 0; // ugler lægger hovedet på skrå
      g.translate((l.look?.x ?? 0) * 3, -104 + b + (l.look?.y ?? 0) * 2); g.rotate(l.asleep ? 0.08 : tilt); g.translate(0, 104);
      for (const s of [-1, 1]) clay(g, circle(s * 23, -106, 27), '#ffffff', -133, -79, 3.5);
      for (const x of [-12, 0, 12]) line(g, sp, 4.5, (q) => { q.moveTo(x, -146 + Math.abs(x) * 0.3); q.lineTo(x * 0.8, -138 + Math.abs(x) * 0.3); });
      if (!l.asleep && !l.happy && blinkAt(l.t, l.seed) < 0.8) for (const s of [-1, 1]) fill(g, circle(s * 23, -106, 18), '#ffc93f');
      look(g, l, -106, 46, 12.5, '#b06a10'); cheeks(g, 0, -80, 78, 12, '#ff8fa6', 0.5);
      if ((l.open ?? 0) > 0.08) clay(g, oval(0, -84 + (l.open ?? 0) * 5, 7, 7), '#e07b22', -91, -72, 1.5);
      clay(g, path((q) => { q.moveTo(-10, -96); q.quadraticCurveTo(0, -104, 10, -96); q.quadraticCurveTo(7, -84, 0, -79); q.quadraticCurveTo(-7, -84, -10, -96); }), '#ffa03a', -101, -79, 2.5);
    });
  },
  drage(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#6fcf9a', open = l.open ?? 0, flap = l.air ? Math.sin(t * 13) * 0.6 : l.happy ? Math.sin(t * 11) * 0.35 : Math.sin(t * 2.2) * 0.07;
    kid(g, l, { c, belly: '#fff1c9', eye: [-117, 66, 12.5], tint: '#7a4fc0', cheek: '#ff7f8f',
      back: (q) => {
        const a = Math.sin(t * 2.4) * 6; line(q, dark(c, 0.12), 21, (p) => { p.moveTo(18, -16); p.bezierCurveTo(56, 2, 74, -16, 78 + a, -44); }); line(q, c, 17, (p) => { p.moveTo(18, -17); p.bezierCurveTo(56, 0, 74, -18, 78 + a, -45); });
        clay(q, heart(80 + a, -56, 14), '#ff9a5a', -72, -42, 3);
        for (const s of [-1, 1]) { q.save(); q.translate(s * 26, -66); q.rotate(-s * (0.1 + flap)); clay(q, path((p) => { p.moveTo(0, 8); p.bezierCurveTo(s * 18, -34, s * 44, -44, s * 66, -38); p.quadraticCurveTo(s * 60, -24, s * 62, -10); p.quadraticCurveTo(s * 50, -12, s * 43, 2); p.quadraticCurveTo(s * 31, -2, s * 22, 14); p.closePath(); }), '#b58cf0', -44, 14, 4); q.restore(); }
      },
      behind: (q) => { for (const s of [-1, 1]) { ear(q, s * 27, -152, s * 0.3, 9, 32, '#fff1c9', null, 0.8); clay(q, oval(s * 64, -118, 17, 10, -s * 0.5), dark(c, 0.06), -130, -106, 2.5); } },
      mark: (q) => { for (const [x, y, r] of [[-44, -140, 6], [-34, -152, 4], [46, -136, 5]]) fill(q, circle(x, y, r), light(c, 0.35)); },
      top: (q) => {
        for (const [x, r] of [[-14, 9], [14, 9], [0, 12]]) clay(q, path((p) => { p.moveTo(x - r, -157 + Math.abs(x) * 0.12); p.quadraticCurveTo(x - 1, -164 - r * 1.3, x + 1, -165 - r * 1.3); p.quadraticCurveTo(x + r * 0.8, -160, x + r, -157 + Math.abs(x) * 0.12); p.quadraticCurveTo(x, -150, x - r, -157 + Math.abs(x) * 0.12); }), '#ff9a5a', -180, -152, 2);
        clay(q, oval(0, -86, 33, 18), light(c, 0.3), -104, -68, 3); for (const s of [-1, 1]) fill(q, oval(s * 11, -94, 3.4, 4.2, s * 0.3), dark(c, 0.42));
        if (open > 0.08 || (l.happy && !l.asleep)) mouth(q, 0, -84, 26, Math.max(open, 0.35)); else line(q, dark(c, 0.62), 3, (p) => { p.moveTo(-13, -84); p.quadraticCurveTo(0, -75, 13, -84); });
        fill(q, poly(-10, -83.5, -3, -81.5, -7, -75), '#fff');
      } });
  },
  spoegelse(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#f3eeff', w = (x: number) => Math.sin(t * 3 + x) * 4;
    if (!l.water && !l.sit && !l.air) shadow(g, 0, 0, 48, 0.13);
    pose(g, l, 60, () => {
      const arm = (s: number) => { g.save(); g.translate(s * 48, -78); g.rotate(-s * (l.happy ? 2.1 + Math.sin(t * 12) * 0.25 : 0.95 + Math.sin(t * 2.6 + s) * 0.2)); clay(g, path((p) => { p.moveTo(-11, -12); p.quadraticCurveTo(0, -18, 11, -12); p.bezierCurveTo(13, 8, 9, 30, 0, 32); p.bezierCurveTo(-9, 30, -13, 8, -11, -12); }), c, -16, 32, 3.5); g.restore(); };
      arm(-1); arm(1);
      const y = -18, p = path((q) => { q.moveTo(0, -164); q.bezierCurveTo(44, -164, 57, -132, 57, -96); q.lineTo(60 + w(0) * 0.6, y + w(3)); q.quadraticCurveTo(48, y + 14, 38, y - 4 + w(1)); q.quadraticCurveTo(26, y - 16, 19, y + 4 + w(2)); q.quadraticCurveTo(8, y + 20, -4, y + 2 + w(4)); q.quadraticCurveTo(-16, y - 14, -24, y + 2 + w(5)); q.quadraticCurveTo(-36, y + 20, -46, y - 2 + w(6)); q.quadraticCurveTo(-54, y - 8, -60 + w(7) * 0.6, y + 4); q.lineTo(-57, -96); q.bezierCurveTo(-57, -132, -44, -164, 0, -164); });
      clay(g, p, c, -164, 0, 7); g.save(); g.clip(p); const gr = g.createLinearGradient(0, -80, 0, 0); gr.addColorStop(0, 'rgba(178,150,240,0)'); gr.addColorStop(1, 'rgba(178,150,240,.45)'); g.fillStyle = gr; g.fillRect(-90, -80, 180, 100); g.restore();
      gloss(g, -28, -144, 13, 7, -0.6, 0.8);
      g.translate((l.look?.x ?? 0) * 4, (l.look?.y ?? 0) * 3);
      look(g, l, -108, 50, 13.5, '#8a5ad0'); cheeks(g, 0, -86, 78, 14, '#ff7fae', 0.55);
      const o = l.open ?? 0; if (o > 0.08 || (l.happy && !l.asleep)) mouth(g, 0, -88, 24, Math.max(o, 0.4)); else line(g, LINE, 3, (q) => { q.moveTo(-8, -86); q.quadraticCurveTo(0, -78, 8, -86); });
      for (const s of [-1, 1]) clay(g, path((q) => { q.moveTo(0, -58); q.bezierCurveTo(s * 8, -72, s * 22, -72, s * 21, -58); q.bezierCurveTo(s * 22, -45, s * 8, -46, 0, -58); }), '#ff8fba', -70, -47, 2.5); clay(g, circle(0, -58, 6), '#ffb8d4', -64, -52, 1.5);
    }, { float: true, dip: 14 });
  },
  robot(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#6cc9d6', st = '#cfd8e6', walk = clamp(l.walk ?? 0), open = l.open ?? 0, on = l.asleep ? '#5f7a99' : '#8ff5ff';
    pose(g, l, 60, () => {
      for (const s of [-1, 1]) {
        const y = Math.max(0, Math.sin(t * 9 + (s > 0 ? Math.PI : 0))) * -10 * walk;
        if (l.air) { const f = 14 + Math.sin(t * 40 + s) * 5; fill(g, path((p) => { p.moveTo(s * 21 - 9, -2); p.quadraticCurveTo(s * 21, f * 2.4, s * 21 + 9, -2); }), '#ffb43d'); fill(g, path((p) => { p.moveTo(s * 21 - 5, -2); p.quadraticCurveTo(s * 21, f * 1.4, s * 21 + 5, -2); }), '#fff3b0'); }
        clay(g, box(s * 21 - 6, -26, 12, 18, 4), st, -26, -8, 2); clay(g, box(s * 21 - 17, -14 + y, 34, 15, [9, 9, 5, 5]), '#ff9a5a', -14 + y, 1 + y, 3);
      }
      for (const s of [-1, 1]) { const a = l.happy && !l.asleep ? 1.95 + Math.sin(t * 13 + s) * 0.25 : 0.35 + Math.sin(t * 2.2) * 0.05 + (l.air ? 0.8 : 0) + walk * Math.sin(t * 9 + s * 1.57) * 0.4; g.save(); g.translate(s * 41, -62); g.rotate(-s * a); line(g, '#a9b6cb', 11, (p) => { p.moveTo(0, 0); p.lineTo(0, 20); }); line(g, st, 5, (p) => { p.moveTo(-1, 3); p.lineTo(-1, 18); }); clay(g, path((p) => { p.arc(0, 32, 13, Math.PI * 0.72, Math.PI * 2.28); p.quadraticCurveTo(0, 30, Math.cos(Math.PI * 0.72) * 13, 32 + Math.sin(Math.PI * 0.72) * 13); }), '#ff9a5a', 18, 44, 2.5); g.restore(); }
      clay(g, box(-42, -80, 84, 60, 20), c, -80, -20, 6); clay(g, box(-27, -66, 54, 32, 10), '#f2f7ff', -66, -34, 2.5);
      const beat = 1 + Math.max(0, Math.sin(t * 5)) * 0.14; fill(g, heart(-12, -50, 8.5 * beat), '#ff6f8f'); for (const [x, q] of [[8, '#ffcb3a'], [19, '#5fc979']] as const) { fill(g, circle(x, -50, 4.6), q); gloss(g, x - 1.3, -51.5, 1.5, 1); }
      const b = Math.sin(t * 2.2) * 1.5; g.translate((l.look?.x ?? 0) * 2, b + (l.asleep ? 5 : 0)); g.rotate(Math.sin(t * 1.5) * 0.03 + (l.asleep ? 0.1 : 0));
      line(g, '#a9b6cb', 6, (p) => { p.moveTo(0, -160); p.quadraticCurveTo(2, -172, Math.sin(t * 3) * 4, -180); }); clay(g, circle(Math.sin(t * 3) * 4, -186, 10), Math.sin(t * 4) > 0 && !l.asleep ? '#ff6258' : '#ffb0a4', -196, -176, 2.5);
      for (const s of [-1, 1]) clay(g, box(s * 62 - 9, -134, 18, 34, 8), '#ff9a5a', -134, -100, 3);
      clay(g, box(-60, -164, 120, 90, 32), c, -164, -74, 7); clay(g, box(-48, -150, 96, 63, 24), '#33405f', -150, -87, 2); fill(g, path((p) => { p.moveTo(-40, -136); p.quadraticCurveTo(-36, -145, -22, -145); p.lineTo(-4, -145); p.lineTo(-30, -112); p.quadraticCurveTo(-41, -112, -40, -136); }), 'rgba(255,255,255,.09)');
      const bl = blinkAt(l.t, l.seed);
      for (const s of [-1, 1]) { const x = s * 23 + (l.look?.x ?? 0) * 5, y = -121 + (l.look?.y ?? 0) * 4; if (l.asleep || bl > 0.8) line(g, on, 5, (p) => { p.moveTo(x - 9, y + 2); p.lineTo(x + 9, y + 2); }); else if (l.happy) line(g, on, 5.5, (p) => { p.moveTo(x - 10, y + 5); p.quadraticCurveTo(x, y - 13, x + 10, y + 5); }); else { fill(g, oval(x, y, 11.5, 14 * (1 - bl)), on); fill(g, oval(x + 3, y + 4 * (1 - bl), 5, 6 * (1 - bl)), '#2f7fb0'); gloss(g, x - 4, y - 5, 3, 3.6, 0, 0.95); } }
      if (open > 0.08) fill(g, box(-13, -104, 26, 5 + open * 11, 5), on); else line(g, on, 4, (p) => { p.moveTo(-10, -101); p.quadraticCurveTo(0, -94, 10, -101); });
      cheeks(g, 0, -104, 70, 8, '#ff7fae', 0.55);
    });
  },
  rumvaesen(g, l) {
    const t = l.t + (l.seed ?? 0) * 0.8, c = '#a8e05f', suit = '#8f7ae8', open = l.open ?? 0;
    pose(g, l, l.air ? 86 : 56, () => {
      const walk = clamp(l.walk ?? 0), happy = l.happy && !l.asleep;
      if (l.air) { g.translate(0, -12); }
      else for (const s of [-1, 1]) clay(g, oval(s * 18, -7 + Math.max(0, Math.sin(t * 9 + s * 1.57)) * -10 * walk, 17, 10), '#ffcb3a', -17, 3, 3);
      clay(g, path((p) => { p.moveTo(-18, -74); p.bezierCurveTo(-42, -54, -42, -6, 0, -6); p.bezierCurveTo(42, -6, 42, -54, 18, -74); p.closePath(); }), suit, -74, -6, 5); fill(g, star(0, -36, 13), '#ffe27a');
      const arm = (s: number) => { g.save(); g.translate(s * 26, -60); g.rotate(-s * (happy ? 2.3 + Math.sin(t * 13 + s) * 0.3 : 0.55 + Math.sin(t * 2 + s) * 0.1 + (l.air ? 0.8 : 0))); clay(g, oval(0, 13, 10, 18), suit, -5, 31, 3); clay(g, circle(0, 31, 9.5), c, 21, 41, 2.5); g.restore(); };
      if (!happy) { arm(-1); arm(1); }
      g.save(); g.translate((l.look?.x ?? 0) * 3, -70 + Math.sin(t * 2.4) * 2 + (l.asleep ? 6 : 0)); g.rotate(Math.sin(t * 1.6) * 0.05 + (l.asleep ? 0.12 : 0)); g.translate(0, 70);
      for (const s of [-1, 1]) { const a = Math.sin(t * 3 + s) * 5; line(g, dark(c, 0.12), 6, (p) => { p.moveTo(s * 24, -146); p.quadraticCurveTo(s * 28, -168, s * 44 + a, -178); }); clay(g, circle(s * 46 + a, -182, 11), '#ff8fba', -193, -171, 3); }
      clay(g, path((p) => { p.moveTo(0, -156); p.bezierCurveTo(48, -156, 70, -134, 66, -108); p.bezierCurveTo(60, -78, 28, -62, 0, -62); p.bezierCurveTo(-28, -62, -60, -78, -66, -108); p.bezierCurveTo(-70, -134, -48, -156, 0, -156); }), c, -156, -62, 6);
      for (const [x, y, r] of [[-50, -128, 6], [-42, -140, 4], [51, -126, 5], [44, -88, 4]]) fill(g, circle(x, y, r), light(c, 0.4));
      if (happy) { arm(-1); arm(1); }
      look(g, l, -104, 74, 11.5, '#7a4fc0', true); g.save(); g.translate(0, -12); look(g, l, -106, 0.1, 13, '#7a4fc0', true); g.restore();
      cheeks(g, 0, -82, 84, 12, '#ff7f9a', 0.5);
      if (open > 0.08 || happy) mouth(g, 0, -86, 26, Math.max(open, 0.35)); else line(g, '#4f6b2a', 3.2, (p) => { p.moveTo(-12, -85); p.quadraticCurveTo(0, -75, 12, -85); });
      g.restore();
      if (l.air) { // Den lille ufo
        const u = path((p) => { p.moveTo(-84, -14); p.bezierCurveTo(-60, -34, 60, -34, 84, -14); p.bezierCurveTo(70, 14, -70, 14, -84, -14); }); clay(g, u, '#c9d4ea', -30, 8, 6); clay(g, oval(0, -26, 46, 9), '#8f7ae8', -35, -17, 2); clay(g, path((p) => { p.moveTo(-34, -30); p.quadraticCurveTo(0, -18, 34, -30); p.lineTo(34, -26); p.quadraticCurveTo(0, -12, -34, -26); }), '#c9d4ea', -30, -14, 0);
        for (let i = 0; i < 5; i++) { const on = Math.floor(t * 5) % 5 === i; fill(g, circle((i - 2) * 29, -5 + Math.abs(i - 2) * -2.4, 5.5), on ? '#fff3a0' : ['#ff6258', '#ffcb3a', '#5fc979', '#3f9cf0', '#ff8fba'][i]); }
      }
    });
  },
};
/** Fra søsterspillet. De kender ikke søvn, så de får et stillestående t, hvor øjnene er lukkede. */
const OLD: Partial<Record<DyrId, Animal>> = { ko: 'ko', gris: 'gris', faar: 'faar', hane: 'hane', froe: 'fro' };

/** Dyr og væsner forfra. Origo ved fødderne, 130–200 høje. guli følger store.guli. */
export function dyr(g: G, id: DyrId, l: Life) {
  const old = OLD[id], k = KIDS[id];
  if (k) kid(g, l, k);
  else if (old) pose(g, l, 66, () => {
    if (l.asleep) { const b = Math.sin((l.t + (l.seed ?? 0)) * 1.6) * 0.012; g.scale(1.03 - b, 0.95 + b); g.rotate(0.03); }
    animal(g, old, l.asleep ? { t: 0.08, open: 0 } : l);
  }, { bare: true, hop: id === 'froe' || id === 'hane', dip: id === 'froe' ? 14 : 30 });
  else OWN[id]!(g, l);
}

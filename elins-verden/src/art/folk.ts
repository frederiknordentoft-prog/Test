import type { G } from '../engine/scene';
import type { Life } from './critters';
import { TAU, alpha, clamp, dark, lerp, light } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, oval, path, shadow, sprite } from './kit';
import { starPath } from '../engine/particles';

export type FolkId = 'rim' | 'sol' | 'prinsesse' | 'prins' | 'dronning' | 'konge' | 'ridder' | 'blomsterfe' | 'stjernefe' | 'superpige' | 'superdreng';

// ---- Fælles krop: bruges også af Elin ----
/** Skelettets mål. hip/neck/sy er y, sx er skulderens x, hs er hovedets skala (hoveder tegnes 128 brede med hagen i 0). */
export interface Maal { hip: number; neck: number; sx: number; sy: number; l1: number; l2: number; hand: number; lx: number; lw: number; hs: number }
export type Mode = 'staa' | 'luft' | 'sid' | 'vand';
/** Kroppens stilling. Armvinkler: a = overarm fra lodret og ud, e = underarmens ekstra drej (negativ = ind mod kroppen). */
export interface Rig {
  t: number; mode: Mode; b: number; up: number; sq: number; aL: number; eL: number; aR: number; eR: number;
  tilt: number; lean: number; sway: number; ph: number; walk: number; turn: number; dx: number;
}
export interface Face { look: { x: number; y: number }; blink: number; happy: boolean; open: number }

type Pt = [number, number];
/** Rund pølse af tre streger. Meget billigere end clay(), så alle arme og ben kan bevæge sig frit. */
const tones = new Map<string, [string, string]>();
export function roer(g: G, c: string, w: number, f: (g: G) => void) {
  let q = tones.get(c); if (!q) tones.set(c, (q = [dark(c, 0.17), alpha(light(c, 0.55), 0.42)]));
  line(g, q[0], w, f);
  g.save(); g.translate(-w * 0.045, -w * 0.06); line(g, c, w * 0.87, f);
  g.translate(-w * 0.2, -w * 0.05); line(g, q[1], w * 0.2, f); g.restore();
}
/** Buler mellem punkter: krøller, blondekanter, skæg og kronblade som én kontur (clay tåler ikke overlap). */
export function buler(p: Path2D, pts: Pt[], b: number, start = false) {
  pts.forEach(([x, y], i) => {
    if (!i) { if (start) p.moveTo(x, y); else p.lineTo(x, y); return; }
    const [u, v] = pts[i - 1], d = Math.hypot(x - u, y - v) || 1, nx = (y - v) / d, ny = -(x - u) / d;
    p.bezierCurveTo(u + nx * b, v + ny * b, x + nx * b, y + ny * b, x, y);
  });
}
/** Krøllet sky omkring en ellipse. */
export const krus = (cx: number, cy: number, rx: number, ry: number, n: number, b: number, rot = 0) => path((p) => {
  buler(p, Array.from({ length: n + 1 }, (_, i) => { const a = rot + (i / n) * TAU; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; }), b, true); p.closePath();
});
/** Prikker langs en bue fra (x0,y) til (x1,y), der hænger dip ned i midten. */
const bue = (x0: number, x1: number, y: number, dip: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [lerp(x0, x1, u), y + 4 * dip * u * (1 - u)]; });

/** Vinkler, så hånden når (x, y). Albuen peger udad. */
export function naa(m: Maal, s: number, x: number, y: number): [number, number] {
  const dx = (x - s * m.sx) * s, dy = y - m.sy, d = clamp(Math.hypot(dx, dy), 4, m.l1 + m.l2 - 0.5), th = Math.atan2(dx, dy);
  const a = th + Math.acos(clamp((m.l1 ** 2 + d * d - m.l2 ** 2) / (2 * m.l1 * d), -1, 1));
  return [a, Math.atan2(Math.sin(th) * d - Math.sin(a) * m.l1, Math.cos(th) * d - Math.cos(a) * m.l1) - a];
}
export interface Aerme { skin: string; /** Ærme: farve, hvor langt ned (0–1) og bredde. */ c?: string; len?: number; sw?: number; cuff?: string; puff?: boolean; hand?: string; w?: number; /** Hvor meget en løftet arm strækkes, så hånden når forbi det store hoved. */ reach?: number }
/** Arm med blød albue. Returnerer håndens plads og vinkel, så den kan holde noget. */
export function arm(g: G, m: Maal, s: number, a: number, e: number, o: Aerme): { x: number; y: number; r: number } {
  const k = 1 + (o.reach ?? 0.46) * clamp((a - 1.2) / 0.9), l1 = m.l1 * k, l2 = m.l2 * k * (1 + 0.5 * clamp((-e - 2) / 0.7)), x0 = s * m.sx, y0 = m.sy;
  const ex = x0 + s * Math.sin(a) * l1, ey = y0 + Math.cos(a) * l1, x = ex + s * Math.sin(a + e) * l2, y = ey + Math.cos(a + e) * l2;
  const cx = 2 * ex - (x0 + x) / 2, cy = 2 * ey - (y0 + y) / 2, w = o.w ?? m.hand * 1.5, sw = o.sw ?? w * 1.25;
  roer(g, o.skin, w, (c) => { c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x, y); });
  if (o.c) {
    const u = o.len ?? 0.9, ax = lerp(x0, cx, u), ay = lerp(y0, cy, u), bx = lerp(cx, x, u), by = lerp(cy, y, u), px = lerp(ax, bx, u), py = lerp(ay, by, u);
    g.lineCap = 'round'; roer(g, o.c, sw, (c) => { c.moveTo(x0, y0); c.quadraticCurveTo(ax, ay, px, py); });
    if (o.cuff) { const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d, h = sw * 0.42; line(g, o.cuff, sw * 0.5, (c) => { c.moveTo(px - nx * h, py - ny * h); c.lineTo(px + nx * h, py + ny * h); }); }
  }
  if (o.puff) clay(g, circle(x0 + s * 1, y0 + 3, m.hand * 1.55), o.c ?? o.skin, y0 - m.hand * 1.5, y0 + m.hand * 1.9, 3);
  const h = m.hand; clay(g, circle(x, y, h), o.hand ?? o.skin, y - h, y + h, h * 0.18);
  return { x, y, r: -s * (a + e) };
}
/** Benenes fodpunkter i kroppens koordinater. Fødderne følger gang, svæv og siddestilling. */
export function fodder(m: Maal, r: Rig): { s: number; hx: number; hy: number; kx: number; ky: number; x: number; y: number; r: number }[] {
  return [-1, 1].map((s) => {
    const hx = s * m.lx, hy = m.hip, L = -m.hip;
    if (r.mode === 'sid') { const w = Math.sin(r.t * 2.6 + s) * 0.14; const kx = s * (m.lx + L * 0.22), ky = hy + L * 0.12; return { s, hx, hy, kx, ky, x: kx + (s * 0.1 + w) * L, y: ky + L * 0.74, r: -w - s * 0.1 }; }
    if (r.mode === 'luft') { const w = Math.sin(r.t * 3 + s * 0.9) * 0.16 + s * 0.05; return { s, hx, hy, kx: hx, ky: hy / 2, x: hx + s * 4 + Math.sin(w) * L * 0.9, y: hy + Math.cos(w) * L * 0.94, r: -w + s * 0.4 }; }
    const sw = Math.sin(r.ph + (s * Math.PI) / 2), lift = Math.max(0, Math.cos(r.ph + (s * Math.PI) / 2)) * r.walk;
    const a = sw * 0.5 * r.walk, x = hx * (1 - r.walk * 0.45) + Math.sin(a) * L, y = -lift * L * 0.2 - Math.abs(sw) * r.walk * 2;
    return { s, hx: hx * (1 - r.walk * 0.3), hy, kx: hx * (1 - r.walk * 0.3) + Math.sin(a) * L * 0.42 + lift * L * 0.16, ky: hy / 2 - lift * 3, x, y, r: -a * 0.5 + lift * 0.25 };
  });
}
/** Ansigtet i familien: runde øjne, bløde kinder, lille næse. Hagen er i (0,5), bredden er 128. */
export function ansigt(g: G, f: Face, o: { skin: string; brow: string; ears?: boolean; lash?: boolean; freckles?: boolean; gap?: boolean; mouth?: boolean; turn?: number; mask?: string }) {
  const { skin } = o, tn = (o.turn ?? 0) * 9, lx = f.look.x * 4 + tn, ly = f.look.y * 3, deep = lys(skin) < 0.5;
  g.save(); g.translate(0, -50);
  sprite(g, `fo-an${skin}${o.ears}${o.freckles}`, 170, 136, (q) => {
    q.translate(0, 50); if (o.ears !== false) for (const s of [-1, 1]) clay(q, oval(s * 64, -50, 12, 15), skin, -65, -35, 2);
    clay(q, path((p) => { p.moveTo(-64, -62); p.bezierCurveTo(-66, -14, -34, 5, 0, 5); p.bezierCurveTo(34, 5, 66, -14, 64, -62); p.bezierCurveTo(60, -118, -60, -118, -64, -62); }), skin, -112, 6, 4);
    if (o.freckles) for (const s of [-1, 1]) for (const [x, y] of [[-6, 0], [3, -5], [5, 4]]) fill(q, circle(s * 41 + x, -33 + y, 2), alpha(dark(skin, 0.35), 0.6));
  }, HZ);
  g.restore();
  cheeks(g, tn, -28, 84, 19, deep ? '#ff5d6c' : '#ff7f8f', deep ? 0.36 : 0.42);
  if (o.mask) {
    clay(g, path((p) => { p.moveTo(-66, -72); p.quadraticCurveTo(-30, -84, 0, -66 + ly * 0.4); p.quadraticCurveTo(30, -84, 66, -72); p.bezierCurveTo(68, -34, 26, -16, 0 + tn, -40); p.bezierCurveTo(-26, -16, -68, -34, -66, -72); }), o.mask, -80, -26, 3);
    for (const s of [-1, 1]) fill(g, oval(lx * 0.5 + tn * 0.5 + s * 27, -49 + ly * 0.4, 17, 18.5), '#fffaf0');
  }
  const wide = deep && !o.mask, streg = deep ? '#1d1024' : INK;
  if (wide && (f.happy || f.blink > 0.85)) for (const s of [-1, 1]) line(g, streg, 5.4, (c) => { const x = lx + s * 26.5, y = -48 + ly; if (f.happy) c.arc(x, y + 5, 10, Math.PI * 1.1, Math.PI * 1.9); else { c.moveTo(x - 9, y + 2); c.quadraticCurveTo(x, y + 8, x + 9, y + 2); } });
  else eyes(g, lx, -48 + ly, 53, wide ? 10 : 10.8, { look: f.look, blink: f.blink, happy: f.happy }, wide);
  if (o.lash && !f.happy && f.blink < 0.5) for (const s of [-1, 1]) line(g, streg, 3.4, (c) => { const x = lx + s * 26.5, y = -48 + ly, k = wide ? 1.25 : 1; c.moveTo(x + s * 8.5 * k, y - 6 * k); c.lineTo(x + s * 14.5 * k, y - 10 * k); });
  if (!f.happy && !o.mask) for (const s of [-1, 1]) line(g, o.brow, 4.2, (c) => { c.moveTo(lx + s * 17, -71 + ly); c.quadraticCurveTo(lx + s * 27, -77 + ly, lx + s * 36, -70 + ly); });
  line(g, dark(skin, deep ? 0.42 : 0.25), 3.6, (c) => { c.moveTo(lx * 1.4 - 4, -32 + ly); c.quadraticCurveTo(lx * 1.4, -28 + ly, lx * 1.4 + 4, -32 + ly); });
  if (o.mouth !== false) mund(g, lx, -19 + ly, 27, f.open, o.gap, streg);
}
const lys = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
/** Mund med tænder, så et smil kan ses helt nede i 80 px. gap = en rokketand, der er røget. */
export function mund(g: G, x: number, y: number, w: number, open: number, gap = false, c = INK) {
  if (open < 0.08) { line(g, c, 3.8, (q) => { q.moveTo(x - w / 2, y); q.quadraticCurveTo(x, y + w * 0.5, x + w / 2, y); }); return; }
  const h = w * (0.4 + open * 0.62), p = path((q) => { q.moveTo(x - w / 2, y - 2); q.quadraticCurveTo(x, y + w * 0.08, x + w / 2, y - 2); q.bezierCurveTo(x + w * 0.52, y + h, x - w * 0.52, y + h, x - w / 2, y - 2); });
  fill(g, p, '#8c2f45'); g.save(); g.clip(p);
  fill(g, oval(x, y + h * 0.84, w * 0.34, h * 0.36), '#ff7f8f');
  fill(g, box(x - w * 0.36, y - 6, w * 0.72, 5 + h * 0.27, 3), '#fffaf0');
  if (gap) fill(g, box(x + 1, y - 6, w * 0.17, 6 + h * 0.3, 1), '#8c2f45');
  g.restore();
}
/** Badering om livet: bag = halvdelen bag kroppen. Origo er vandoverfladen. */
export function badering(g: G, t: number, w: number, c: string, bag: boolean) {
  const y = -8, rx = w, ry = w * 0.27, a0 = bag ? Math.PI : 0, a1 = bag ? TAU : Math.PI, lw = w * 0.4;
  if (bag) for (let i = 0; i < 2; i++) { const u = (t * 0.45 + i / 2) % 1; g.strokeStyle = `rgba(255,255,255,${0.55 * (1 - u)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 6, w * (1.15 + u * 0.55), w * (0.3 + u * 0.16), 0, 0, TAU); g.stroke(); }
  roer(g, c, lw, (q) => q.ellipse(0, y, rx, ry, 0, a0, a1));
  g.lineCap = 'butt';
  for (let i = 0; i < 3; i++) { const m = a0 + ((i + 0.5) / 3) * Math.PI; g.strokeStyle = 'rgba(255,250,240,.92)'; g.lineWidth = lw * 0.86; g.beginPath(); g.ellipse(-1, y - 1, rx, ry, 0, m - 0.16, m + 0.16); g.stroke(); }
  if (!bag) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, y + lw * 0.42, rx * 1.12, ry * 1.12, 0, 0.35, Math.PI - 0.35); g.stroke(); }
}
/** Ballon til dem, der ikke selv kan flyve. (x, y) er hånden, der holder snoren. */
export function ballon(g: G, t: number, x: number, y: number, c: string) {
  const bx = x + Math.sin(t * 1.3) * 7, by = y - 118;
  line(g, 'rgba(59,47,74,.45)', 2.4, (q) => { q.moveTo(x, y); q.quadraticCurveTo(x + 6, y - 40, bx, by + 42); });
  clay(g, path((p) => { p.moveTo(bx, by + 40); p.bezierCurveTo(bx - 26, by + 28, bx - 40, by + 8, bx - 38, by - 12); p.bezierCurveTo(bx - 36, by - 52, bx + 36, by - 52, bx + 38, by - 12); p.bezierCurveTo(bx + 40, by + 8, bx + 26, by + 28, bx, by + 40); }), c, by - 42, by + 40, 6);
  gloss(g, bx - 15, by - 20, 8, 13, 0.5, 0.5); clay(g, path((p) => { p.moveTo(bx - 7, by + 46); p.lineTo(bx + 7, by + 46); p.lineTo(bx, by + 36); p.closePath(); }), c, by + 36, by + 46, 0);
}
export type Kraft = 'gaa' | 'fe' | 'helt';
/** Livets tilstand oversat til en kropsstilling. Alt følger t, så legetøjet ikke skal huske noget. */
export function stilling(l: Life, kraft: Kraft): Rig {
  const t = l.t + (l.seed ?? 0) * 0.7, w = l.air || l.sit || l.water ? 0 : (l.walk ?? 0), ph = t * 8.5, S = Math.sin;
  const mode: Mode = l.air ? 'luft' : l.sit ? 'sid' : l.water ? 'vand' : 'staa';
  const r: Rig = { t, mode, b: S(t * (l.asleep ? 1.3 : 2.1)) * (l.asleep ? 2.2 : 1.4), up: Math.abs(S(ph)) * 5 * w, sq: 0, aL: 0.5 + S(t * 1.7) * 0.05, eL: -0.45, aR: 0.5 + S(t * 1.7 + 0.5) * 0.05, eR: -0.45, tilt: S(t * 0.9) * 0.025, lean: S(ph) * 0.035 * w, sway: S(t * 1.9) * 2.5 + S(ph) * 7 * w, ph, walk: w, turn: w * 0.75, dx: 0 };
  if (w) { r.aL = 0.42 - S(ph) * 0.38 * w; r.aR = 0.42 + S(ph) * 0.38 * w; r.eL = r.eR = -0.35; r.tilt += S(ph) * 0.03 * w; }
  if (kraft === 'helt' && mode === 'staa' && !w) { r.aL = r.aR = 0.98; r.eL = r.eR = -1.85; }
  if (mode === 'sid') { r.aL = r.aR = 0.75; r.eL = r.eR = -1.35; r.sway = S(t * 2.6) * 1.5; }
  if (mode === 'vand') { r.up = S(t * 2.2) * 3; r.lean = S(t * 1.6) * 0.06; r.aL = r.aR = 1.05 + S(t * 2.2) * 0.08; r.eL = r.eR = -0.35; }
  if (mode === 'luft') {
    r.up = S(t * 2.4) * 5; r.sway = S(t * 2.1) * 6;
    if (kraft === 'fe') { r.aL = 0.95 + S(t * 3) * 0.12; r.aR = 0.95 - S(t * 3) * 0.12; r.eL = r.eR = 0.3; r.lean = S(t * 1.5) * 0.06; }
    else if (kraft === 'helt') { r.aR = 2.85; r.eR = 0.12; r.aL = 0.42; r.eL = -0.5; }
    else { r.aR = 2.2; r.eR = 0.5; r.aL = 0.95 + S(t * 3) * 0.2; r.eL = 0.2; r.lean = S(t * 1.4) * 0.09; }
  }
  if (l.happy && !(mode === 'luft' && kraft !== 'fe')) {
    r.aL = 2.15 + S(t * 12) * 0.22; r.aR = 2.15 - S(t * 12) * 0.22; r.eL = r.eR = 0.35;
    if (mode === 'staa') { const h = Math.abs(S(t * 6)); r.up = h * 16; r.sq = h < 0.25 ? 0.05 * (1 - h * 4) : 0; }
  }
  if (l.asleep) { r.tilt = 0.16 + S(t * 1.3) * 0.025; if (mode === 'staa') { r.aL = r.aR = 0.32; r.eL = r.eR = -0.25; } }
  return r;
}
export const mine = (l: Life, turn = 0): Face => ({ look: l.look ?? { x: Math.sin(l.t * 0.55 + (l.seed ?? 0)) * 0.45 + turn * 0.4, y: Math.sin(l.t * 0.37) * 0.2 }, blink: l.asleep ? 1 : blinkAt(l.t, l.seed), happy: !!l.happy && !l.asleep, open: l.asleep ? 0 : Math.max(l.open ?? 0, l.happy ? 0.55 : 0) });

/** Stiller verden, så figuren står, svæver, sidder (origo = sædet) eller svømmer (origo = vandoverfladen). */
export function opstil(g: G, m: Maal, r: Rig, bred: number) {
  if (r.mode === 'staa') { shadow(g, 0, 1, bred - r.up * 0.4, 0.22 - r.up * 0.003); g.translate(0, -r.up); if (r.sq) g.scale(1 + r.sq, 1 - r.sq); }
  else if (r.mode === 'sid') g.translate(0, -m.hip * 0.86);
  else if (r.mode === 'vand') { const p = new Path2D(); p.rect(-400, -600, 800, 602); g.clip(p); g.translate(0, -m.neck * 0.66 - r.up); }
  else g.translate(0, -r.up - 6);
  if (r.lean) { const y = r.mode === 'luft' ? m.neck : m.hip; g.translate(0, y); g.rotate(r.lean); g.translate(0, -y); }
}
/** Hovedets koordinater: hagen i 0, 128 bredt. */
export function vedHovedet(g: G, m: Maal, r: Rig, f: () => void) { g.save(); g.translate(r.dx, m.neck - r.b); g.rotate(r.tilt); g.scale(m.hs, m.hs); f(); g.restore(); }

/** Opløsning for sprites på hovedet: skarpe, også når barnet gør figuren stor. */
const HZ = 1.2;
/** Fast hår og hovedpynt i hovedets mål. Sparer ca. ti clay() pr. figur i hvert billede. */
export function hovedsprite(g: G, key: string, [b, y0, y1]: Flade, f: (g: G) => void) { const y = (y0 + y1) / 2; g.save(); g.translate(0, y); sprite(g, key, b * 2, y1 - y0, (q) => { q.translate(0, -y); f(q); }, HZ); g.restore(); }
/** Halv bredde, top og bund. Stramme mål sparer hukommelse på ældre iPads. */
export type Flade = [number, number, number];

// ---- De elleve ----
const M: Maal = { hip: -48, neck: -114, sx: 25, sy: -101, l1: 21, l2: 21, hand: 9.5, lx: 13, lw: 16, hs: 0.8 };
const GULD = '#ffc93c';
interface Look {
  skin: string; brow: string; kraft?: Kraft; s?: number; bred?: number; arm: Omit<Aerme, 'skin'>; ring: string;
  face?: Partial<Parameters<typeof ansigt>[2]>;
  /** Vinger og kappe (kroppens koordinater), krop og ting i hænderne tegnes levende. */
  ryg?: (g: G, r: Rig) => void; krop: (g: G, r: Rig) => void;
  /** Baghår samt forhår med krone er faste tegninger i hovedets mål, der gemmes som sprites. svaj = [omdrejningspunkt, styrke] for baghåret. */
  bag: (g: G) => void; for: (g: G) => void; svaj?: [number, number]; bagF: Flade; forF: Flade;
  /** Det på hovedet, der bevæger sig selv. */
  loest?: (g: G, r: Rig, f: Face) => void;
  haand?: (g: G, r: Rig, s: number, h: { x: number; y: number; r: number }) => void;
  ben: { c?: string; sko: string; boots?: boolean };
}

/** Kjole i ét stykke. Skørtet svajer, breder sig i luften og falder over knæene, når hun sidder. */
function kjole(r: Rig, o: { nw?: number; ww?: number; wy?: number; hw: number; hy: number; n?: number; bulge?: number }): { p: Path2D; hy: number; hw: number; x: number } {
  const nw = o.nw ?? 23, ww = o.ww ?? 21, wy = o.wy ?? -80, sid = r.mode === 'sid', luft = r.mode === 'luft';
  const hy = sid ? Math.min(o.hy, -20) : luft ? o.hy - 7 : o.hy, hw = o.hw * (sid ? 0.94 : luft ? 1.08 : 1), x = r.sway;
  const p = path((q) => {
    q.moveTo(-nw, M.neck - r.b + 1); q.bezierCurveTo(-nw - 3, -98, -ww, wy - 8, -ww, wy); q.bezierCurveTo(-ww - 8, wy + 14, -hw + x, lerp(wy, hy, 0.55), -hw + x, hy);
    if (o.n) buler(q, bue(-hw + x, hw + x, hy, 7, o.n), -(o.bulge ?? 0)); else q.bezierCurveTo(-hw * 0.86 + x, hy + 11, hw * 0.86 + x, hy + 11, hw + x, hy);
    q.bezierCurveTo(hw + x, lerp(wy, hy, 0.55), ww + 8, wy + 14, ww, wy); q.bezierCurveTo(ww, wy - 8, nw + 3, -98, nw, M.neck - r.b + 1); q.closePath();
  });
  return { p, hy, hw, x };
}
const inde = (g: G, p: Path2D, f: () => void) => { g.save(); g.clip(p); f(); g.restore(); };
const stjerne = (g: G, x: number, y: number, r: number, c: string, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); starPath(g, r); g.fillStyle = c; g.fill(); g.restore(); };
const hjerte = (x: number, y: number, r: number) => path((p) => { p.moveTo(x, y + r); p.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.8, y - r * 1.25, x, y - r * 0.4); p.bezierCurveTo(x + r * 0.8, y - r * 1.25, x + r * 1.7, y - r * 0.1, x, y + r); });
function snefnug(g: G, x: number, y: number, r: number, c = 'rgba(255,255,255,.9)') {
  line(g, c, r * 0.24, (q) => { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.52, u = Math.cos(a), v = Math.sin(a); q.moveTo(x, y); q.lineTo(x + u * r, y + v * r); for (const s of [-1, 1]) { q.moveTo(x + u * r * 0.55, y + v * r * 0.55); q.lineTo(x + Math.cos(a + s * 0.55) * r * 0.9, y + Math.sin(a + s * 0.55) * r * 0.9); } } });
}
/** Trukket bånd med to løkker. */
function sloejfe(g: G, x: number, y: number, r: number, c: string) {
  sprite2(g, 'fo-slf' + c, x, y, 60, 44, r / 20, (q) => { for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(s * 8, -18, s * 26, -16, s * 23, 0); p.bezierCurveTo(s * 26, 16, s * 8, 18, 0, 0); }), c, -14, 14, 3); clay(q, circle(0, 0, 6.5), light(c, 0.3), -6, 6, 1); });
}
const sprite2 = (g: G, k: string, x: number, y: number, w: number, h: number, s: number, f: (g: G) => void) => { g.save(); g.translate(x, y); g.scale(s, s); sprite(g, k, w, h, f, 1.5); g.restore(); };
/** Guldkrone i hovedets mål. w = halv bredde. */
function krone(g: G, y: number, w: number, h: number, gem: string, foer?: string, rot = 0, x = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  if (foer) clay(g, path((p) => { p.moveTo(-w * 0.92, 0); p.bezierCurveTo(-w * 1.15, -h * 1.15, w * 1.15, -h * 1.15, w * 0.92, 0); p.closePath(); }), foer, -h, 0, 4);
  const pts = [-1, -0.5, 0, 0.5, 1];
  clay(g, path((p) => { p.moveTo(-w * 0.94, 8); p.lineTo(-w * 1.06, -h * 0.72); pts.slice(1).forEach((u, i) => { p.quadraticCurveTo(lerp(pts[i], u, 0.5) * w, -h * 0.1, u * w * 1.06, -h * (u === 0 ? 1 : Math.abs(u) === 1 ? 0.72 : 0.9)); }); p.lineTo(w * 0.94, 8); p.quadraticCurveTo(0, 20, -w * 0.94, 8); }), GULD, -h, 16, 4);
  for (const u of pts) clay(g, circle(u * w * 1.06, -h * (u === 0 ? 1 : Math.abs(u) === 1 ? 0.72 : 0.9) - 2, 5.5), u ? '#fff1c9' : gem, -h - 8, -h * 0.6, 1);
  clay(g, circle(0, 2, 7.5), gem, -6, 10, 2); for (const s of [-1, 1]) clay(g, circle(s * w * 0.52, 0, 5.5), light(gem, 0.35), -6, 6, 1);
  g.restore();
}
/** Hermelinskrave med pletter. */
const hermelin = (g: G, w: number, b: number, y = -106) => { clay(g, path((p) => { buler(p, [[-w * 0.72, y - 8], [-w, y + 4], [-w * 0.78, y + 18], [-w * 0.3, y + 25], [w * 0.3, y + 25], [w * 0.78, y + 18], [w, y + 4], [w * 0.72, y - 8]], -5, true); p.closePath(); }), '#fffaf0', y - 10 - b, y + 28, 4); for (const [u, v] of [[-0.8, 3], [-0.58, 13], [0.58, 13], [0.8, 3]]) fill(g, oval(u * w, y + v, 2.4, 4), '#4a3b52'); };

function kappe(g: G, r: Rig, c: string, inner: string) {
  const luft = r.mode === 'luft', f = (k: number) => Math.sin(r.t * (luft ? 11 : 2.2) + k) * (luft ? 8 : 3), y = luft ? 34 : r.mode === 'sid' ? -30 : -14, w = luft ? 44 : 50, x = r.sway;
  const p = path((q) => { q.moveTo(-26, -110); q.bezierCurveTo(-36, -70, -w + f(0), -50, -w + x + f(1), y); q.quadraticCurveTo(-w * 0.5 + x, y + 12 + f(2), x, y + 2 + f(3)); q.quadraticCurveTo(w * 0.5 + x, y + 12 + f(4), w + x + f(5), y); q.bezierCurveTo(w + f(6), -50, 36, -70, 26, -110); q.closePath(); });
  clay(g, p, c, -112, y + 10, 6);
  inde(g, p, () => { for (const s of [-1, 1]) line(g, alpha(inner, 0.35), 5, (q) => { q.moveTo(s * 22, -84); q.quadraticCurveTo(s * 34, -40, s * 34 + x + f(3), y + 8); }); });
}
const kappebaand = (g: G, r: Rig, c: string) => clay(g, box(-29, -115 - r.b, 58, 13, 7), c, -115 - r.b, -102, 2);
/** Heltedragt: trøje, bælte og mærke. */
function dragt(g: G, r: Rig, c: string, belt: string, maerke: (g: G) => void) {
  clay(g, path((q) => { q.moveTo(-24, -113 - r.b); q.bezierCurveTo(-34, -96, -27, -66, -29, -42); q.quadraticCurveTo(0, -34, 29, -42); q.bezierCurveTo(27, -66, 34, -96, 24, -113 - r.b); q.closePath(); }), c, -114, -38, 5);
  clay(g, box(-30, -61, 60, 11, 5), belt, -61, -50, 2); clay(g, circle(0, -55.5, 7.5), '#fffaf0', -63, -48, 1);
  g.save(); g.translate(0, -84 - r.b * 0.6); maerke(g); g.restore();
}
/** To par vinger. Slår hurtigt i luften, folder sig roligt på jorden. */
function vinger(g: G, r: Rig, id: string, f: (g: G, over: Path2D, under: Path2D) => void) {
  const luft = r.mode === 'luft', k = luft ? 0.94 + Math.sin(r.t * 17) * 0.2 : 0.82 + Math.sin(r.t * 2.4) * 0.1;
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * 8, -88); g.scale(s * k, 1); g.rotate(luft ? Math.sin(r.t * 17) * 0.12 : r.mode === 'vand' ? -0.28 : 0); g.translate(56, -18);
    sprite(g, 'fo-vinge' + id, 130, 170, (q) => {
      q.translate(-56, 18);
      f(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(14, -62, 74, -112, 104, -82); p.bezierCurveTo(122, -54, 72, 4, 0, 6); p.closePath(); }), path((p) => { p.moveTo(0, 0); p.bezierCurveTo(48, -10, 96, 14, 86, 46); p.bezierCurveTo(74, 74, 22, 46, 0, 6); p.closePath(); }));
    }, HZ);
    g.restore();
  }
}

const kryds = (g: G, c: string, w: number, ...ls: number[][]) => line(g, c, w, (q) => { for (const [a, b, x, y, u, v] of ls) { q.moveTo(a, b); q.quadraticCurveTo(x, y, u, v); } });

const ALLE: Record<FolkId, Look> = {
  // Isprinsessen: kort midnatsblåt pagehår med rim i spidserne, krave og krone af istapper
  rim: {
    bagF: [94, -138, 30], forF: [92, -186, 28], svaj: [-110, 0.005],
    skin: '#ffdcc4', brow: '#26366e', ring: '#7fb8f5', bred: 60, arm: { c: '#2f55b8', len: 0.86, cuff: '#eef8ff' }, face: { lash: true, ears: false }, ben: { c: '#dceeff', sko: '#8fc3f7' },
    bag: (g) => clay(g, path((p) => { p.moveTo(-80, -40); p.bezierCurveTo(-94, -156, 94, -156, 80, -40); p.bezierCurveTo(84, -10, 86, 24, 54, 22); p.lineTo(-54, 22); p.bezierCurveTo(-86, 24, -84, -10, -80, -40); }), '#22305f', -134, 20, 5),
    krop: (g, r) => {
      const k = kjole(r, { hw: 56, hy: -11, n: 7, bulge: 5 }); clay(g, k.p, '#2f55b8', -115, -4, 6);
      inde(g, k.p, () => {
        fill(g, path((p) => { buler(p, bue(-k.hw - 4 + k.x, k.hw + 4 + k.x, k.hy - 17, 7, 8), 8, true); p.lineTo(80, 20); p.lineTo(-80, 20); p.closePath(); }), '#eef8ff');
        snefnug(g, -26 + k.x * 0.6, -48, 9); snefnug(g, 25 + k.x * 0.6, -44, 8); snefnug(g, 0 + k.x * 0.4, -62, 6);
      });
      line(g, '#bfe3ff', 5, (q) => { q.moveTo(-20, -80); q.quadraticCurveTo(0, -75, 20, -80); });
      // Krave af rimfrost
      clay(g, path((p) => { const n = 9; for (let i = 0; i <= n; i++) { const a = Math.PI * (1.06 - (i / n) * 1.12), R = i % 2 ? 26 : 42; p.lineTo(Math.cos(a) * R, -109 - r.b + Math.sin(a) * R * 0.62); } p.closePath(); }), '#eef8ff', -114, -82, 3);
    },
    for: (g) => {
      const p = path((q) => { q.moveTo(-60, 20); q.bezierCurveTo(-92, 4, -94, -138, 0, -138); q.bezierCurveTo(94, -138, 92, 4, 60, 20); q.bezierCurveTo(50, 10, 60, -40, 54, -76); q.bezierCurveTo(34, -66, 20, -76, 14, -88); q.bezierCurveTo(-4, -76, -34, -74, -54, -82); q.bezierCurveTo(-60, -40, -50, 10, -60, 20); });
      clay(g, p, '#2a3b78', -134, 20, 5);
      inde(g, p, () => { const gr = g.createLinearGradient(0, -34, 0, 14); gr.addColorStop(0, 'rgba(205,234,255,0)'); gr.addColorStop(0.75, 'rgba(214,238,255,.95)'); g.fillStyle = gr; g.fillRect(-100, -34, 200, 60); });
      gloss(g, -30, -112, 20, 6, -0.35, 0.28);
      g.save(); g.translate(0, -122); { const q = g;
        for (const [x, h, rot] of [[-46, 28, -0.46], [46, 28, 0.46], [-25, 42, -0.24], [25, 42, 0.24], [0, 58, 0]] as const) { q.save(); q.translate(x, x ? 6 : 2); q.rotate(rot); clay(q, path((p) => { p.moveTo(-10, 4); p.lineTo(-8, -h * 0.62); p.lineTo(0, -h); p.lineTo(8, -h * 0.62); p.lineTo(10, 4); p.closePath(); }), '#a9dcff', -h, 4, 3); fill(q, path((p) => { p.moveTo(-6, 0); p.lineTo(-5, -h * 0.6); p.lineTo(-1, -h * 0.85); p.lineTo(-1, 0); p.closePath(); }), 'rgba(255,255,255,.75)'); q.restore(); }
        clay(q, path((p) => { p.moveTo(-58, 0); p.quadraticCurveTo(0, -14, 58, 0); p.lineTo(57, 14); p.quadraticCurveTo(0, 1, -57, 14); p.closePath(); }), '#eef8ff', -8, 14, 3);
      } g.restore();
    },
  },
  // Storesøster Sol: kobberkrøller som en stor sky, solkrone og kjole med stråler
  sol: {
    bagF: [116, -170, 52], forF: [92, -186, -24],
    skin: '#c68a5c', brow: '#8a3c1d', ring: '#3f9cf0', bred: 60, arm: { c: '#ff9a3d', len: 0.34, puff: true }, face: { freckles: true, ears: false }, ben: { sko: '#ff7a3d' },
    bag: (g) => { const p = krus(0, -58, 88, 84, 13, 24, 0.2); clay(g, p, '#c4552a', -164, 44, 7); inde(g, p, () => kryds(g, 'rgba(120,42,18,.28)', 4, [-92, -78, -104, -58, -88, -46], [92, -80, 104, -60, 88, -46], [-80, -22, -90, -4, -74, 2], [80, -22, 90, -4, 74, 2], [-62, -128, -76, -112, -62, -104], [62, -128, 76, -112, 62, -104])); },
    krop: (g, r) => {
      const k = kjole(r, { hw: 58, hy: -14 }); clay(g, k.p, '#ffc93c', -115, -4, 6);
      inde(g, k.p, () => { g.fillStyle = '#ff9a3d'; for (let i = -3; i <= 3; i++) { const x = k.x + i * 20; g.beginPath(); g.moveTo(i * 5, -78); g.lineTo(x - 5.5, 6); g.lineTo(x + 5.5, 6); g.fill(); } });
      clay(g, box(-22, -86, 44, 11, 5), '#ff7a3d', -86, -75, 2);
      g.save(); g.translate(0, -99 - r.b * 0.5); g.beginPath(); for (let i = 0; i < 20; i++) { const a = (i * TAU) / 20, R = i % 2 ? 8 : 12; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fillStyle = '#ff7a3d'; g.fill(); fill(g, circle(0, 0, 6), '#fff1c9'); g.restore();
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-68, -40); p.bezierCurveTo(-94, -140, 94, -140, 68, -40); buler(p, [[68, -40], [58, -70], [38, -86], [12, -90], [-14, -88], [-38, -82], [-58, -66], [-68, -40]], 13); p.closePath(); }), '#d2602f', -130, -40, 5);
      kryds(g, 'rgba(120,42,18,.3)', 4, [-44, -92, -30, -104, -22, -92], [2, -96, 16, -108, 26, -96], [42, -86, 54, -92, 58, -80]);
      gloss(g, -24, -112, 18, 6, -0.3, 0.3);
      g.save(); g.translate(0, -126); { const q = g;
        clay(q, path((p) => { const n = 7; for (let i = 0; i <= n * 2; i++) { const a = Math.PI + (i / (n * 2)) * Math.PI, R = i % 2 ? 56 : 32; p.lineTo(Math.cos(a) * R, 8 + Math.sin(a) * R); } p.closePath(); }), '#ff9a3d', -46, 8, 3);
        clay(q, path((p) => { p.arc(0, 8, 31, Math.PI, 0); p.closePath(); }), '#ffd54d', -24, 8, 3); gloss(q, -11, -9, 8, 5, -0.6, 0.6);
        clay(q, path((p) => { p.moveTo(-60, 6); p.quadraticCurveTo(0, -8, 60, 6); p.lineTo(58, 19); p.quadraticCurveTo(0, 6, -58, 19); p.closePath(); }), GULD, -4, 19, 3);
      } g.restore();
    },
  },
  prinsesse: {
    bagF: [76, -142, 10], forF: [82, -166, -32],
    skin: '#96613f', brow: '#2f2433', ring: '#9b6bdf', bred: 66, arm: { c: '#ffb3d1', len: 0.3, puff: true, hand: '#fff6e6' }, face: { lash: true }, ben: { sko: '#ff6b9e' },
    bag: (g) => clay(g, oval(0, -66, 72, 71), '#2b2130', -137, 5, 6),
    krop: (g, r) => {
      const k = kjole(r, { hw: 66, hy: -12, n: 6, bulge: 7 }); clay(g, k.p, '#ff8fba', -115, -2, 6);
      inde(g, k.p, () => { const p = path((q) => { q.moveTo(0, -84); q.lineTo(-90, -84); q.lineTo(-90, k.hy - 14); buler(q, bue(-k.hw - 4 + k.x, k.hw + 4 + k.x, k.hy - 32, 8, 5), -10); q.lineTo(90, -84); q.closePath(); }); clay(g, p, '#ffb9d6', -84, -26, 5); for (const [x, y] of [[-36, -34], [-13, -27], [13, -27], [36, -34]]) fill(g, circle(x + k.x, y, 3.6), '#fffaf0'); });
      sloejfe(g, 0, -80, 17, '#ff5f95');
      line(g, '#fffaf0', 6, (q) => { q.moveTo(-19, -112 - r.b); q.quadraticCurveTo(0, -98 - r.b, 19, -112 - r.b); });
    },
    loest: (g, r) => {
      for (const s of [-1, 1]) { g.save(); g.translate(s * 66, -38); g.rotate(s * -0.06 + r.sway * 0.018); g.translate(0, 34); sprite(g, 'fo-flet', 60, 120, (q) => { q.translate(0, -34);
        const fl = path((p) => { buler(p, [[13, -12], [16, 14], [14, 38], [9, 60]], -7, true); buler(p, [[-9, 60], [-14, 38], [-16, 14], [-13, -12]], -7); p.closePath(); }); clay(q, fl, '#33263a', -14, 62, 4);
        inde(q, fl, () => { kryds(q, 'rgba(255,240,250,.16)', 4, [-15, 10, 0, 10, 8, 22], [-13, 34, 0, 34, 6, 46]); kryds(q, 'rgba(20,10,28,.4)', 3.4, [17, 12, 4, 16, -8, 26], [15, 36, 4, 40, -6, 49]); });
        clay(q, path((p) => { p.moveTo(-6, 62); p.bezierCurveTo(-18, 84, 18, 84, 6, 62); p.closePath(); }), '#33263a', 60, 80, 2);
      }, HZ); g.translate(0, -34); sloejfe(g, 0, 61, 17, '#ff6b9e'); g.restore(); }
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-70, -40); p.bezierCurveTo(-88, -148, 88, -148, 70, -40); p.bezierCurveTo(66, -78, 38, -92, 0, -104); p.bezierCurveTo(-38, -92, -66, -78, -70, -40); }), '#3a2c40', -132, -40, 5);
      gloss(g, -30, -111, 19, 6, -0.4, 0.25);
      g.save(); g.translate(0, -116); { const q = g;
        clay(q, path((p) => { p.moveTo(-50, 14); p.bezierCurveTo(-34, -2, -30, -10, -26, -14); p.quadraticCurveTo(-18, -2, -12, -8); p.quadraticCurveTo(-4, -20, 0, -36); p.quadraticCurveTo(4, -20, 12, -8); p.quadraticCurveTo(18, -2, 26, -14); p.bezierCurveTo(30, -10, 34, -2, 50, 14); p.quadraticCurveTo(0, -2, -50, 14); }), GULD, -36, 12, 3);
        clay(q, hjerte(0, -7, 9), '#ff5f95', -16, 3, 2); for (const s of [-1, 1]) clay(q, circle(s * 26, -15, 4.5), '#fff1c9', -20, -10, 1); clay(q, circle(0, -36, 5), '#fff1c9', -41, -31, 1);
      } g.restore();
    },
  },
  prins: {
    bagF: [86, -138, 0], forF: [86, -178, -38],
    skin: '#f0c196', brow: '#5b3621', ring: '#ff6258', bred: 52, arm: { c: '#3f6fd8', len: 0.88, cuff: GULD, hand: '#fffaf0' }, ben: { c: '#fff6e6', sko: '#6b4226', boots: true },
    bag: (g) => clay(g, path((p) => { p.moveTo(-68, -30); p.bezierCurveTo(-90, -148, 90, -148, 68, -30); p.bezierCurveTo(60, -6, -60, -6, -68, -30); }), '#5f3a22', -134, -6, 5),
    krop: (g, r) => {
      const p = path((q) => { q.moveTo(-23, -114 - r.b); q.bezierCurveTo(-36, -100, -27, -70, -34, -38); q.quadraticCurveTo(-18, -32, -5, -36); q.lineTo(0, -46); q.lineTo(5, -36); q.quadraticCurveTo(18, -32, 34, -38); q.bezierCurveTo(27, -70, 36, -100, 23, -114 - r.b); q.closePath(); });
      clay(g, p, '#3f6fd8', -114, -34, 5);
      for (const y of [-94, -80, -66]) { kryds(g, GULD, 4, [-17, y, 0, y + 6, 17, y]); for (const s of [-1, 1]) fill(g, circle(s * 18, y, 3.8), GULD); }
      line(g, '#2d53ab', 3, (q) => { q.moveTo(0, -104); q.lineTo(0, -48); }); for (const y of [-91, -77, -63]) fill(g, circle(0, y, 3.4), '#fff1c9');
      clay(g, box(-22, -116 - r.b, 44, 11, 5), GULD, -116, -104, 2);
      for (const s of [-1, 1]) clay(g, path((q) => { q.moveTo(s * 15, -108); q.quadraticCurveTo(s * 30, -115, s * 38, -100); buler(q, [[s * 38, -100], [s * 31, -96], [s * 24, -96], [s * 17, -100]], s * 4); q.closePath(); }), GULD, -112, -92, 2);
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-69, -46); p.bezierCurveTo(-90, -120, -50, -138, -8, -132); p.bezierCurveTo(48, -142, 88, -112, 69, -46); p.bezierCurveTo(66, -68, 60, -78, 48, -86); p.bezierCurveTo(26, -64, -16, -68, -30, -90); p.bezierCurveTo(-46, -84, -62, -72, -69, -46); }), '#74492c', -136, -46, 5);
      kryds(g, 'rgba(50,24,10,.25)', 4, [-26, -96, 0, -84, 34, -92], [-14, -112, 14, -102, 48, -106]); gloss(g, 20, -120, 20, 6, 0.15, 0.28);
      krone(g, -124, 34, 32, '#ff6258', undefined, -0.16, -14);
    },
  },
  dronning: {
    bagF: [84, -182, 8], forF: [84, -206, -16],
    skin: '#80503a', brow: '#cfc6dd', ring: '#ff8fba', bred: 66, arm: { c: '#7a3fb0', len: 0.86, cuff: '#fffaf0' }, face: { lash: true }, ben: { sko: GULD },
    bag: (g) => { clay(g, path((p) => { p.moveTo(-70, -40); p.bezierCurveTo(-88, -110, -74, -172, 0, -176); p.bezierCurveTo(74, -172, 88, -110, 70, -40); p.bezierCurveTo(62, 0, -62, 0, -70, -40); }), '#cfc6dd', -176, 0, 6); },
    krop: (g, r) => {
      const k = kjole(r, { hw: 62, hy: -8 }); clay(g, k.p, '#7a3fb0', -115, 0, 6);
      inde(g, k.p, () => { const p = path((q) => { q.moveTo(-8, -82); q.bezierCurveTo(-14, -50, -30 + k.x, -30, -32 + k.x, 8); q.lineTo(32 + k.x, 8); q.bezierCurveTo(30 + k.x, -30, 14, -50, 8, -82); q.closePath(); }); fill(g, p, '#f6e4ff'); line(g, GULD, 4, (q) => { q.moveTo(-8, -82); q.bezierCurveTo(-14, -50, -30 + k.x, -30, -32 + k.x, 8); q.moveTo(8, -82); q.bezierCurveTo(14, -50, 30 + k.x, -30, 32 + k.x, 8); }); for (const [x, y] of [[0, -52], [-9, -32], [10, -30], [0, -14]]) stjerne(g, x + k.x * 0.7, y, 5, '#d5a8f2'); });
      line(g, GULD, 6, (q) => { q.moveTo(-20, -80); q.quadraticCurveTo(0, -74, 20, -80); });
      hermelin(g, 38, r.b); for (const [x, y] of [[-17, -106], [-10, -100], [10, -100], [17, -106]]) fill(g, circle(x, y - r.b, 3.4), '#e3c4f4'); clay(g, hjerte(0, -96 - r.b, 8), '#ff5f95', -106, -88, 2);
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-70, -42); p.bezierCurveTo(-86, -100, -70, -140, 0, -140); p.bezierCurveTo(70, -140, 86, -100, 70, -42); p.bezierCurveTo(64, -76, 44, -92, 22, -92); p.bezierCurveTo(8, -78, -8, -78, -22, -92); p.bezierCurveTo(-44, -92, -64, -76, -70, -42); }), '#e9e2f4', -138, -42, 5);
      kryds(g, 'rgba(120,100,150,.28)', 4, [-52, -88, -44, -116, -22, -128], [52, -88, 44, -116, 22, -128], [-30, -98, -22, -112, -8, -118], [30, -98, 22, -112, 8, -118]);
      krone(g, -146, 48, 44, '#ff5f95', '#9b6bdf'); for (const s of [-1, 1]) { clay(g, circle(s * 68, -30, 6.5), GULD, -37, -23, 2); }
    },
  },
  konge: {
    bagF: [94, -116, 4], forF: [84, -172, 58],
    skin: '#ffd0b0', brow: '#9a5227', ring: '#ffcb3a', bred: 72, arm: { c: '#d8434e', len: 0.88, cuff: '#fffaf0', sw: 20 }, face: { mouth: false }, ben: { c: '#fff6e6', sko: '#7a4a2c', boots: true },
    bag: (g) => clay(g, path((p) => { buler(p, [[-60, -100], [-76, -76], [-78, -46], [-66, -20], [66, -20], [78, -46], [76, -76], [60, -100]], -9, true); p.closePath(); }), '#a85a2b', -110, -10, 5),
    ryg: (g, r) => { const p = path((q) => { q.moveTo(-30, -112); q.bezierCurveTo(-62, -80, -66, -40, -64 + r.sway, r.mode === 'sid' ? -22 : -9); q.quadraticCurveTo(r.sway, r.mode === 'sid' ? -10 : 1, 64 + r.sway, r.mode === 'sid' ? -22 : -9); q.bezierCurveTo(66, -40, 62, -80, 30, -112); q.closePath(); }); clay(g, p, '#b8323f', -112, 0, 6); },
    krop: (g, r) => {
      clay(g, path((q) => { q.moveTo(-26, -114 - r.b); q.bezierCurveTo(-48, -90, -46, -40, -38, -26); q.quadraticCurveTo(0, -16, 38, -26); q.bezierCurveTo(46, -40, 48, -90, 26, -114 - r.b); q.closePath(); }), '#ffe2a8', -114, -20, 6);
      clay(g, path((q) => { q.moveTo(-43, -57); q.quadraticCurveTo(0, -44, 43, -57); q.lineTo(43, -44); q.quadraticCurveTo(0, -31, -43, -44); q.closePath(); }), '#7a4a2c', -57, -36, 3); clay(g, box(-10, -52, 20, 17, 5), GULD, -52, -35, 2);
      for (const s of [-1, 1]) { clay(g, path((q) => { q.moveTo(s * 22, -112); q.bezierCurveTo(s * 58, -92, s * 62, -40, s * 58 + r.sway, r.mode === 'sid' ? -20 : -8); q.quadraticCurveTo(s * 46 + r.sway, r.mode === 'sid' ? -14 : -2, s * 36 + r.sway * 0.8, r.mode === 'sid' ? -18 : -5); q.bezierCurveTo(s * 44, -40, s * 42, -80, s * 16, -108); q.closePath(); }), '#d8434e', -112, 0, 5); roer(g, '#fffaf0', 9, (q) => { q.moveTo(s * 20, -104); q.bezierCurveTo(s * 42, -80, s * 44, -42, s * 37 + r.sway * 0.8, r.mode === 'sid' ? -22 : -9); }); }
      hermelin(g, 46, r.b, -108);
    },
    loest: (g, r, f) => {
      if (f.open >= 0.08) mund(g, 0, -12, 28, f.open); else line(g, '#7a3a1a', 4, (q) => { q.moveTo(-10, -11); q.quadraticCurveTo(0, -5, 10, -11); });
      clay(g, oval(f.look.x * 5 + r.turn * 9, -36 + f.look.y * 3, 12, 9.5), '#ffb798', -46, -26, 2);
    },
    for: (g) => {
      // Skægget er figurens silhuet: stort og bølget
      g.save(); g.translate(0, -20);
      clay(g, path((p) => { p.moveTo(-66, -34); p.bezierCurveTo(-54, -14, -30, -12, 0, -12); p.bezierCurveTo(30, -12, 54, -14, 66, -34); buler(p, [[66, -34], [70, -4], [58, 26], [34, 50], [0, 62], [-34, 50], [-58, 26], [-70, -4], [-66, -34]], -9); p.closePath(); }), '#b8662f', -34, 66, 6);
      kryds(g, 'rgba(110,50,18,.28)', 4.5, [-40, 14, -36, 30, -22, 38], [40, 14, 36, 30, 22, 38], [0, 30, 6, 42, 0, 52], [-54, -8, -56, 2, -50, 12], [54, -8, 56, 2, 50, 12]);
      clay(g, path((p) => { p.moveTo(0, -10); p.bezierCurveTo(16, -20, 40, -14, 50, 4); p.bezierCurveTo(32, 12, 12, 10, 0, 0); p.bezierCurveTo(-12, 10, -32, 12, -50, 4); p.bezierCurveTo(-40, -14, -16, -20, 0, -10); }), '#cf7d42', -18, 10, 4); g.restore();
      clay(g, path((p) => { p.moveTo(-70, -62); p.bezierCurveTo(-76, -120, 76, -120, 70, -62); p.bezierCurveTo(58, -92, -58, -92, -70, -62); }), '#b8662f', -112, -62, 4);
      krone(g, -100, 60, 52, '#3f9cf0', '#d8434e');
    },
  },
  ridder: {
    bagF: [86, -204, -108], forF: [86, -150, 22],
    skin: '#e3ab7e', brow: '#6b4226', ring: '#ffcb3a', bred: 54, arm: { c: '#aeb9cf', len: 0.9, sw: 17, hand: '#8d9bb5' }, face: { ears: false }, ben: { c: '#aeb9cf', sko: '#8d9bb5', boots: true },
    svaj: [-134, -0.03],
    bag: (g) => { // fjerbusk
      g.save(); g.translate(4, -138);
      clay(g, path((p) => { p.moveTo(-10, 12); p.bezierCurveTo(-26, -22, -16, -46, 8, -50); buler(p, [[8, -50], [34, -48], [56, -30], [66, -4], [58, 22]], 9); p.bezierCurveTo(44, 2, 24, -8, 10, 12); p.closePath(); }), '#ff6258', -56, 20, 5); kryds(g, 'rgba(140,30,40,.25)', 4, [2, 2, 2, -28, 26, -32], [12, 0, 22, -18, 44, -10]); g.restore();
    },
    krop: (g, r) => {
      clay(g, path((q) => { q.moveTo(-25, -114 - r.b); q.bezierCurveTo(-38, -98, -30, -66, -34, -40); q.quadraticCurveTo(0, -32, 34, -40); q.bezierCurveTo(30, -66, 38, -98, 25, -114 - r.b); q.closePath(); }), '#c3ccdd', -114, -36, 6);
      const p = path((q) => { q.moveTo(-17, -114 - r.b); q.lineTo(-20, -30); buler(q, bue(-20 + r.sway * 0.3, 20 + r.sway * 0.3, -29, 0, 3), -6); q.lineTo(17, -114 - r.b); q.closePath(); }); clay(g, p, '#3f9cf0', -114, -24, 4);
      clay(g, hjerte(0, -82 - r.b * 0.6, 12), '#ffcb3a', -94, -70, 2); clay(g, box(-32, -60, 64, 10, 5), '#8a5a3b', -60, -50, 2); clay(g, box(-7, -62, 14, 14, 4), GULD, -62, -48, 1);
      for (const s of [-1, 1]) clay(g, oval(s * 28, -103, 14, 12), '#c3ccdd', -115, -91, 3);
    },
    for: (g) => {
      // Hjelm: skal med åbning, visir slået op
      clay(g, path((p) => { p.moveTo(-74, -50); p.bezierCurveTo(-82, -152, 82, -152, 74, -50); p.bezierCurveTo(76, -20, 66, 6, 44, 14); p.bezierCurveTo(50, 2, 60, -20, 58, -56); p.bezierCurveTo(50, -92, -50, -92, -58, -56); p.bezierCurveTo(-60, -20, -50, 2, -44, 14); p.bezierCurveTo(-66, 6, -76, -20, -74, -50); }), '#b9c4d8', -134, 14, 5);
      clay(g, path((p) => { p.moveTo(-76, -82); p.bezierCurveTo(-60, -128, 60, -128, 76, -82); p.bezierCurveTo(66, -74, 54, -78, 48, -84); p.bezierCurveTo(26, -98, -26, -98, -48, -84); p.bezierCurveTo(-54, -78, -66, -74, -76, -82); }), '#d6deec', -118, -76, 4);
      for (const s of [-1, 0, 1]) line(g, '#8d9bb5', 5, (q) => { q.moveTo(s * 24, -106 + Math.abs(s) * 2); q.lineTo(s * 25, -98 + Math.abs(s) * 3); });
      for (const s of [-1, 1]) { clay(g, circle(s * 70, -74, 8), GULD, -82, -66, 2); }       clay(g, box(-9, -144, 20, 14, 6), GULD, -144, -130, 2);
    },
    haand: (g, r, s, h) => {
      if (s > 0 || r.aL > 1.5 && r.mode === 'staa') return;
      g.save(); g.translate(h.x - 5, h.y - 4); g.rotate(r.sway * 0.01 - 0.06); sprite(g, 'fo-skjold', 70, 84, (q) => {
        const p = (k: number) => path((c) => { c.moveTo(0, -30 * k); c.quadraticCurveTo(14 * k, -22 * k, 26 * k, -24 * k); c.bezierCurveTo(28 * k, 8 * k, 16 * k, 26 * k, 0, 34 * k); c.bezierCurveTo(-16 * k, 26 * k, -28 * k, 8 * k, -26 * k, -24 * k); c.quadraticCurveTo(-14 * k, -22 * k, 0, -30 * k); });
        clay(q, p(1), GULD, -30, 34, 3); clay(q, p(0.78), '#2fa89b', -24, 27, 3); inde(q, p(0.78), () => { q.rotate(0.7); fill(q, box(-40, -2, 80, 11, 0), '#fffaf0'); }); stjerne(q, 1, -1, 14, GULD, 0.1);
      }, 1.4); g.restore();
    },
  },
  blomsterfe: {
    bagF: [100, -118, 54], forF: [96, -154, -26],
    skin: '#ffd9bd', brow: '#b9662e', ring: '#ffcb3a', kraft: 'fe', s: 0.85, bred: 52, arm: { }, face: { freckles: true, lash: true }, ben: { sko: '#4fbf63' },
    ryg: (g, r) => vinger(g, r, 'blad', (q, o, u) => { clay(q, u, '#6fcf7c', -4, 60, 5); clay(q, o, '#8fdc84', -96, 6, 6); kryds(q, 'rgba(40,120,60,.35)', 3.4, [6, -4, 44, -34, 88, -74], [40, -32, 44, -52, 60, -70], [54, -42, 72, -36, 84, -38], [6, 6, 38, 14, 68, 42]); }),
    bag: (g) => { clay(g, path((p) => { p.moveTo(-62, -100); buler(p, [[-62, -100], [-82, -66], [-84, -30], [-82, 6], [-62, 34], [-34, 26]], -11); p.lineTo(34, 26); buler(p, [[34, 26], [62, 34], [82, 6], [84, -30], [82, -66], [62, -100]], -11); p.closePath(); }), '#f08a4b', -112, 44, 6); },
    krop: (g, r) => {
      const x = r.sway, hy = r.mode === 'sid' ? -26 : r.mode === 'luft' ? -30 : -22;
      const blad = (n: number, w: number, y: number, len: number, off: number) => path((p) => { p.moveTo(-18, y); for (let i = 0; i < n; i++) { const a = lerp(-w, w, i / n) + off, b = lerp(-w, w, (i + 1) / n) + off, m = (a + b) / 2; p.lineTo(a * 0.86 + x * 0.5, y + len * 0.42); p.bezierCurveTo(a - 5 + x, y + len * 0.85, m - 7 + x, y + len, m + x, y + len + 6); p.bezierCurveTo(m + 7 + x, y + len, b + 5 + x, y + len * 0.85, b * 0.86 + x * 0.5, y + len * 0.42); } p.lineTo(18, y); p.closePath(); });
      clay(g, blad(6, 56, -84, hy + 84, 0), '#ff6b9e', -84, hy + 6, 5); clay(g, blad(5, 46, -84, (hy + 84) * 0.78, 0), '#ff9cc0', -84, hy - 10, 5);
      clay(g, path((q) => { q.moveTo(-21, -113 - r.b); q.quadraticCurveTo(-25, -92, -20, -76); q.quadraticCurveTo(0, -68, 20, -76); q.quadraticCurveTo(25, -92, 21, -113 - r.b); q.closePath(); }), '#ff6b9e', -114, -72, 4);
      clay(g, path((q) => { for (let i = 0; i < 5; i++) { const a = -24 + i * 12; q.moveTo(a - 7, -83); q.quadraticCurveTo(a - 2, -70, a, -63); q.quadraticCurveTo(a + 2, -70, a + 7, -83); q.closePath(); } }), '#4fbf63', -84, -62, 0);
      clay(g, box(-22, -88, 44, 10, 5), '#4fbf63', -88, -78, 2);
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-70, -36); p.bezierCurveTo(-90, -146, 90, -146, 70, -36); p.bezierCurveTo(66, -60, 60, -74, 44, -86); p.bezierCurveTo(28, -80, -10, -78, -28, -98); p.bezierCurveTo(-36, -80, -62, -66, -70, -36); }), '#ff9d5c', -132, -36, 5); gloss(g, 20, -114, 20, 6, 0.25, 0.3);
      kryds(g, '#4fbf63', 6, [-66, -84, 0, -134, 66, -84]);
      g.save(); g.translate(0, -108); { const q = g;
        const bl = (x: number, y: number, R: number, c: string, m: string) => { for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - 1.57; clay(q, circle(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, R * 0.5), c, y - R, y + R, 2); } clay(q, circle(x, y, R * 0.38), m, y - R * 0.4, y + R * 0.4, 1); };
        for (const [x, y, rot] of [[-52, 8, -0.7], [-14, -12, -0.2], [22, -12, 0.4]] as const) clay(q, oval(x, y, 12, 6, rot), '#4fbf63', y - 8, y + 8, 2);
        bl(-34, -2, 17, '#fffaf0', '#ffcb3a'); bl(4, -13, 15, '#ffcb3a', '#ff9a3d'); bl(48, 4, 25, '#ff6b9e', '#ffcb3a');
      } g.restore();
    },
  },
  stjernefe: {
    bagF: [94, -116, 76], forF: [88, -170, -26],
    skin: '#d6a074', brow: '#6a4fa8', ring: '#ff8fba', kraft: 'fe', s: 0.85, bred: 50, arm: { c: '#3a3f94', len: 0.42 }, face: { lash: true }, ben: { sko: GULD },
    ryg: (g, r) => vinger(g, r, 'glas', (q, o, u) => { for (const p of [u, o]) { const gr = q.createLinearGradient(0, 0, 100, -40); gr.addColorStop(0, 'rgba(226,214,255,.75)'); gr.addColorStop(1, 'rgba(170,226,255,.6)'); q.fillStyle = gr; q.fill(p); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 4; q.lineJoin = 'round'; q.stroke(p); } kryds(q, 'rgba(255,255,255,.75)', 2.6, [8, -4, 44, -34, 84, -72], [44, -34, 68, -34, 88, -52], [8, 6, 38, 14, 66, 40]); stjerne(q, 80, -60, 6, '#fff1a8'); stjerne(q, 62, 34, 5, '#fff1a8', 0.5); }),
    bag: (g) => { clay(g, path((p) => { p.moveTo(-60, -104); p.bezierCurveTo(-92, -80, -78, -40, -82, -14); p.bezierCurveTo(-86, 14, -72, 26, -84, 54); p.bezierCurveTo(-88, 66, -74, 68, -62, 56); p.bezierCurveTo(-58, 74, -36, 70, -32, 50); p.lineTo(32, 50); p.bezierCurveTo(36, 70, 58, 74, 62, 56); p.bezierCurveTo(74, 68, 88, 66, 84, 54); p.bezierCurveTo(72, 26, 86, 14, 82, -14); p.bezierCurveTo(78, -40, 92, -80, 60, -104); p.closePath(); }), '#8f73dc', -110, 66, 6); },
    krop: (g, r) => {
      const k = kjole(r, { nw: 21, ww: 19, hw: 48, hy: -24, n: 5, bulge: 6 }); const p = k.p; clay(g, p, '#3a3f94', -115, -14, 5);
      inde(g, p, () => { const gr = g.createLinearGradient(0, -60, 0, -12); gr.addColorStop(0, 'rgba(124,92,214,0)'); gr.addColorStop(1, 'rgba(150,110,235,.85)'); g.fillStyle = gr; g.fillRect(-80, -60, 160, 60); for (const [x, y, s] of [[-24, -36, 6], [2, -28, 5], [26, -40, 6], [-8, -56, 4.5], [14, -58, 4], [-38, -24, 4], [40, -24, 4]]) stjerne(g, x + k.x * 0.8, y, s, '#ffe37a', x); });
      line(g, GULD, 5, (q) => { q.moveTo(-18, -80); q.quadraticCurveTo(0, -75, 18, -80); }); stjerne(g, 0, -96 - r.b * 0.5, 9, GULD);
    },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-70, -34); p.bezierCurveTo(-90, -144, 90, -144, 70, -34); p.bezierCurveTo(70, -58, 60, -74, 46, -84); p.quadraticCurveTo(22, -72, 0, -82); p.quadraticCurveTo(-22, -72, -46, -84); p.bezierCurveTo(-60, -74, -70, -58, -70, -34); }), '#a78bee', -132, -34, 5); gloss(g, -26, -112, 20, 6, -0.3, 0.32);
      g.save(); g.translate(0, -128); { const q = g; line(q, GULD, 5, (c) => { c.moveTo(-40, 16); c.quadraticCurveTo(0, 2, 40, 16); }); q.save(); q.beginPath(); starPath(q, 24); q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = GULD; q.lineWidth = 6; q.stroke(); q.fill(); q.restore(); gloss(q, -5, -7, 6, 4, -0.6, 0.65); } g.restore();
    },
    haand: (g, r, s, h) => {
      if (s < 0) return;
      g.save(); g.translate(h.x, h.y); g.rotate(r.aR > 1.6 ? 0.25 : 0.75 + Math.sin(r.t * 2.3) * 0.12);
      line(g, '#fff1c9', 6, (q) => { q.moveTo(0, 12); q.lineTo(0, -44); }); g.translate(0, -56); g.rotate(Math.sin(r.t * 1.7) * 0.25);
      sprite(g, 'fo-stav', 60, 60, (q) => { q.beginPath(); starPath(q, 19); q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = '#ffd54d'; q.lineWidth = 6; q.stroke(); q.fill(); gloss(q, -5, -6, 5, 3.5, -0.6, 0.7); }, 1.5);
      for (let i = 0; i < 3; i++) { const a = r.t * 2 + i * 2.1, u = 0.5 + 0.5 * Math.sin(r.t * 5 + i * 2); stjerne(g, Math.cos(a) * 30, Math.sin(a) * 30, 3 + u * 3, `rgba(255,240,170,${0.4 + u * 0.6})`, a); }
      g.restore();
    },
  },
  superpige: {
    bagF: [118, -170, 10], forF: [82, -138, -40],
    skin: '#9a623f', brow: '#3a2a33', ring: '#ffcb3a', kraft: 'helt', bred: 56, arm: { c: '#7d4fd0', len: 0.82, hand: '#ff5f95' }, face: { mask: '#ff5f95' }, ben: { c: '#7d4fd0', sko: '#ff5f95', boots: true },
    ryg: (g, r) => kappe(g, r, '#ffcb3a', '#c77f12'),
    bag: (g) => { for (const s of [-1, 1]) clay(g, krus(s * 66, -118, 33, 32, 9, 11, s), '#3a2a33', -162, -76, 5); clay(g, oval(0, -68, 71, 69), '#33242d', -137, 1, 5); },
    krop: (g, r) => { dragt(g, r, '#7d4fd0', '#ffcb3a', (q) => { q.save(); q.beginPath(); starPath(q, 15); q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = '#ffcb3a'; q.lineWidth = 5; q.stroke(); q.fill(); q.restore(); }); kappebaand(g, r, '#ffcb3a'); },
    for: (g) => {
      clay(g, path((p) => { p.moveTo(-69, -52); p.bezierCurveTo(-82, -142, 82, -142, 69, -52); p.bezierCurveTo(60, -84, 34, -98, 0, -100); p.bezierCurveTo(-34, -98, -60, -84, -69, -52); }), '#46323d', -130, -52, 5); line(g, 'rgba(20,10,22,.4)', 4, (q) => { q.moveTo(0, -102); q.lineTo(0, -122); }); gloss(g, -30, -112, 17, 5, -0.35, 0.22);
      for (const s of [-1, 1]) roer(g, '#ffcb3a', 9, (q) => { q.moveTo(s * 44, -118); q.quadraticCurveTo(s * 56, -108, s * 62, -94); });
    },
  },
  superdreng: {
    bagF: [78, -138, 6], forF: [88, -178, -36],
    skin: '#ffd9b5', brow: '#b9812a', ring: '#ff8a3d', kraft: 'helt', bred: 56, arm: { c: '#35b071', len: 0.82, hand: '#ff8a3d' }, face: { mask: '#33418f', freckles: true }, ben: { c: '#35b071', sko: '#ff8a3d', boots: true },
    ryg: (g, r) => kappe(g, r, '#ff8a3d', '#b34a12'),
    bag: (g) => clay(g, oval(0, -66, 70, 66), '#dd9f35', -132, 0, 5),
    krop: (g, r) => { dragt(g, r, '#35b071', '#33418f', (q) => { clay(q, circle(0, 0, 17), '#33418f', -17, 17, 2); fill(q, path((p) => { p.moveTo(4, -15); p.lineTo(-9, 3); p.lineTo(-1, 3); p.lineTo(-4, 15); p.lineTo(9, -3); p.lineTo(1, -3); p.closePath(); }), '#ffd54d'); }); kappebaand(g, r, '#ff8a3d'); },
    for: (g) => {
      clay(g, path((p) => {
        p.moveTo(-69, -44); p.bezierCurveTo(-84, -92, -78, -122, -50, -128); p.bezierCurveTo(-46, -160, 6, -172, 34, -158); p.bezierCurveTo(44, -168, 66, -164, 70, -150); p.bezierCurveTo(60, -148, 58, -140, 60, -128);
        p.bezierCurveTo(82, -112, 80, -76, 69, -44); p.bezierCurveTo(66, -66, 60, -76, 50, -84); p.bezierCurveTo(40, -92, 28, -84, 14, -92); p.bezierCurveTo(-6, -80, -26, -82, -40, -92); p.bezierCurveTo(-54, -84, -64, -70, -69, -44);
      }), '#f5bd4f', -164, -44, 6);
      kryds(g, 'rgba(170,100,20,.32)', 4.2, [-40, -112, -28, -142, 14, -146], [-20, -104, -2, -130, 38, -132], [8, -104, 24, -118, 50, -116]);
      gloss(g, -22, -136, 13, 6, -0.7, 0.4);
    },
  },
};

/**
 * Mennesker, feer og helte forfra. Origo ved fødderne, ca. 240 høje (feer 200).
 * sit: origo er sædet, benene hænger ned over det. water: origo er vandoverfladen, de har badering på.
 * air: feer og helte flyver selv, de andre holder i en ballon.
 */
export function folk(g: G, id: FolkId, l: Life) {
  const k = ALLE[id], kraft = k.kraft ?? 'gaa', r = stilling(l, kraft), f = mine(l, r.turn), S = k.s ?? 1, a: Aerme = { ...k.arm, skin: k.skin };
  if (id === 'stjernefe' && !l.happy && !l.asleep && r.mode !== 'vand') { r.aR = 1.15 + Math.sin(r.t * 2.3) * 0.08; r.eR = 0.75; }
  if (r.mode === 'vand' && !l.happy) { const v = Math.sin(r.t * 2.2) * 2; [r.aL, r.eL] = naa(M, -1, -47, -88 + v); [r.aR, r.eR] = naa(M, 1, 47, -88 - v); } // hænderne hviler på ringen
  const flyver = r.mode === 'luft' && kraft === 'helt';
  if (flyver) a.reach = 0.95;
  g.save(); g.scale(S, S);
  if (r.mode === 'vand') badering(g, r.t, 56, k.ring, true);
  g.save(); opstil(g, M, r, k.bred ?? 56);
  if (flyver) { g.translate(0, -100); g.rotate(1.05 + Math.sin(r.t * 1.8) * 0.05); g.translate(0, 100); r.tilt = -0.72; f.look = l.look ?? { x: 0.5, y: -0.3 }; }
  k.ryg?.(g, r);
  vedHovedet(g, M, r, () => { const [y0, kr] = k.svaj ?? [-110, 0.011]; g.transform(1, 0, r.sway * kr, 1, -r.sway * kr * y0, 0); hovedsprite(g, 'fo-bag' + id, k.bagF, k.bag); });
  if (r.mode !== 'vand') ben(g, r, k, flyver);
  k.krop(g, r);
  const oppe = (a: number) => a > 1.35, tegn = (s: number) => { const h = arm(g, M, s, s < 0 ? r.aL : r.aR, s < 0 ? r.eL : r.eR, a); k.haand?.(g, r, s, h); if (s > 0 && r.mode === 'luft' && kraft === 'gaa') ballon(g, r.t, h.x, h.y, k.ring); };
  if (!oppe(r.aL)) tegn(-1); if (!oppe(r.aR)) tegn(1);
  vedHovedet(g, M, r, () => { ansigt(g, f, { skin: k.skin, brow: k.brow, turn: r.turn, ...k.face }); hovedsprite(g, 'fo-for' + id, k.forF, k.for); k.loest?.(g, r, f); });
  if (oppe(r.aL)) tegn(-1); if (oppe(r.aR)) tegn(1);
  g.restore();
  if (r.mode === 'vand') badering(g, r.t, 56, k.ring, false);
  g.restore();
}
function ben(g: G, r: Rig, k: Look, flyver: boolean) {
  for (const b of fodder(M, r)) {
    const c = k.ben.c ?? k.skin, rot = b.r, td = r.walk > 0.2 ? 1 : b.s; // tæerne peger i gangretningen
    if (flyver) { // strakte ben med spidse tæer
      const w = Math.sin(r.t * 7 + b.s) * 2.5, x = b.s * 10 + w;
      roer(g, c, M.lw, (q) => { q.moveTo(b.hx, b.hy); q.lineTo(x, -12); });
      clay(g, path((p) => { p.moveTo(x - 10, -24); p.lineTo(x + 10, -24); p.bezierCurveTo(x + 10, -4, x + 8, 14, x, 16); p.bezierCurveTo(x - 8, 14, x - 10, -4, x - 10, -24); }), k.ben.sko, -24, 16, 3); continue;
    }
    roer(g, c, M.lw, (q) => { q.moveTo(b.hx, b.hy); q.quadraticCurveTo(b.kx, b.ky, b.x, b.y - 10); });
    g.save(); g.translate(b.x, b.y - 10); g.rotate(rot);
    if (k.ben.boots) clay(g, path((p) => { p.moveTo(-10.5, -16); p.lineTo(10.5, -16); p.lineTo(10, -2); p.quadraticCurveTo(td > 0 ? 21 : 11, 1, td > 0 ? 20 : 10, 7); p.quadraticCurveTo(td > 0 ? 19 : 9, 12, 3, 12); p.lineTo(-3, 12); p.quadraticCurveTo(td > 0 ? -9 : -19, 12, td > 0 ? -10 : -20, 7); p.quadraticCurveTo(td > 0 ? -11 : -21, 1, -10, -2); p.closePath(); }), k.ben.sko, -16, 12, 3);
    else clay(g, oval(td * 4, 5, 15, 8.5), k.ben.sko, -4, 13, 2.5);
    g.restore();
  }
}

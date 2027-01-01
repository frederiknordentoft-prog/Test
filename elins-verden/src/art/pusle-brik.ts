/** Puslespillets brikker: hvordan fladen skæres, og hvordan brikkerne, æsken, rammen og bordet ser ud. */
import type { G } from '../engine/scene';
import { TAU, clamp, dark, light, seeded } from '../engine/util';
import { box, circle, clay, fill, gloss, line, oval, path, shadow, type Shape } from './kit';
import { glow, lin } from './envs';
import { MH, MW } from './motiv';

// ---- Snittet ----
/** En kant mellem to brikker: tappens plads (0–1), radius, retning (+1 = ned/højre, 0 = lige kant) og to små buer, så ingen kant er ens. */
export interface Kant { c: number; r: number; s: -1 | 0 | 1; b: number; b2: number }
/** n × m brikker. H[række][kolonne] er de vandrette kanter, V[række][kolonne] de lodrette; yderst er de lige. */
export interface Snit { n: number; m: number; cw: number; ch: number; /** Den højeste tap. */ tap: number; H: Kant[][]; V: Kant[][] }
const LIGE: Kant = { c: 0.5, r: 0, s: 0, b: 0, b2: 0 }, HOEJ = 2.2;

/** En side af en brik set med uret fra dens eget hjørne: ud = tap (1), hul (−1) eller lige (0). Bruges til at måle, hvor ens to brikker er. */
interface Side { ud: number; p: number; r: number; L: number }
export function sider(z: Snit, i: number): Side[] {
  const x = i % z.n, y = (i / z.n) | 0, o = z.H[y][x], h = z.V[y][x + 1], u = z.H[y + 1][x], v = z.V[y][x], { cw, ch } = z;
  return [{ ud: -o.s, p: o.c * cw, r: o.r, L: cw }, { ud: h.s, p: h.c * ch, r: h.r, L: ch }, { ud: u.s, p: (1 - u.c) * cw, r: u.r, L: cw }, { ud: -v.s, p: (1 - v.c) * ch, r: v.r, L: ch }];
}
/** Hvor langt brik b ville stikke ud eller mangle, hvis den lå på brik a's plads, drejet k kvarte gange. 99 = passer slet ikke. */
export function afstand(a: Side[], b: Side[], k = 0) {
  let d = 0; for (let j = 0; j < 4; j++) { const p = a[j], q = b[(j + k) % 4]; d = Math.max(d, p.ud !== q.ud ? 99 : Math.abs(p.L - q.L), p.ud ? Math.max(Math.abs(p.p - q.p), Math.abs(p.r - q.r) * HOEJ) : 0); } return d;
}
/** Så meget skal to brikker mindst være forskellige, for at det ses og mærkes. */
export const forskel = (z: Snit) => Math.max(8, Math.min(z.cw, z.ch) * 0.055);
/** Brikkens ydre mål med tapper, og hvor meget dens midte er forskudt fra pladsens. */
export function omfang(z: Snit, i: number) { const [o, h, u, v] = sider(z, i).map((s) => (s.ud > 0 ? s.r * HOEJ : 0)); return { b: z.cw + h + v, h: z.ch + o + u, x: (h - v) / 2, y: (u - o) / 2 }; }
/** To huller, der støder sammen inde i brikken ved et hjørne. */
const klemt = (s: Side[]) => s.findIndex((a, j) => { const b = s[(j + 1) % 4]; return a.ud < 0 && b.ud < 0 && Math.hypot(a.L - a.p - 1.3 * b.r, 1.3 * a.r - b.p) < a.r + b.r + 8; });

/** Skærer fladen, så alle brikker har hver sin form, også når de drejes. Samme frø giver samme snit. */
export function snit(n: number, m: number, froe: number): Snit {
  const R = seeded(froe), cw = MW / n, ch = MH / m, r0 = clamp(Math.min(cw, ch) * 0.132, 15, 34);
  const ny = (): Kant => ({ c: 0.4 + R() * 0.2, r: r0 * (0.84 + R() * 0.3), s: R() < 0.5 ? -1 : 1, b: R() * 2 - 1, b2: R() * 2 - 1 });
  const z: Snit = { n, m, cw, ch, tap: r0 * 1.14 * HOEJ, H: Array.from({ length: m + 1 }, (_, y) => Array.from({ length: n }, () => (y % m ? ny() : LIGE))), V: Array.from({ length: m }, () => Array.from({ length: n + 1 }, (_, x) => (x % n ? ny() : LIGE))) };
  const krav = forskel(z), N = n * m;
  /** Giver en brik en ny indre kant. */
  const om = (i: number) => { const x = i % n, y = (i / n) | 0, l: (() => void)[] = []; if (y) l.push(() => { z.H[y][x] = ny(); }); if (y < m - 1) l.push(() => { z.H[y + 1][x] = ny(); }); if (x) l.push(() => { z.V[y][x] = ny(); }); if (x < n - 1) l.push(() => { z.V[y][x + 1] = ny(); }); l[(R() * l.length) | 0](); };
  for (let g = 0; g < 4000; g++) {
    const S = Array.from({ length: N }, (_, i) => sider(z, i)); let fejl = S.findIndex((s) => klemt(s) >= 0);
    for (let a = 0; a < N && fejl < 0; a++) for (let b = a; b < N && fejl < 0; b++) for (let k = a === b ? 1 : 0; k < 4; k++) if (afstand(S[a], S[b], k) < krav) { fejl = R() < 0.5 ? a : b; break; }
    if (fejl < 0) break; om(fejl);
  }
  return z;
}
/** Kantens 13 punkter (fire bløde buer) langs u, med tappen ud i v. */
function punkter(k: Kant, L: number): [number, number][] {
  if (!k.s) return [[0, 0], [L / 3, 0], [(L * 2) / 3, 0], [L, 0]];
  const { r, s } = k, c = k.c * L, v = (a: number) => a * r * s;
  return [[0, 0], [c * 0.5, k.b * r * 0.3], [c - 0.3 * r, v(-0.22)], [c - 0.58 * r, v(0.5)], [c - 0.98 * r, v(1.32)], [c - 0.72 * r, v(HOEJ)], [c, v(HOEJ)], [c + 0.72 * r, v(HOEJ)], [c + 0.98 * r, v(1.32)], [c + 0.58 * r, v(0.5)], [c + 0.3 * r, v(-0.22)], [L - (L - c) * 0.5, k.b2 * r * 0.3], [L, 0]];
}
/** Brikkens omrids omkring dens egen midte. ret: byt én sides tap til hul (0 = top, 1 = højre, 2 = bund, 3 = venstre), så den ligner, men ikke passer. */
export function brikSti(z: Snit, i: number, ret = -1): Path2D {
  const x = i % z.n, y = (i / z.n) | 0, { cw, ch } = z, X = cw / 2, Y = ch / 2, vend = (k: Kant, j: number): Kant => (j === ret ? { ...k, s: -k.s as Kant['s'] } : k);
  const top = punkter(vend(z.H[y][x], 0), cw).map(([u, v]) => [u - X, v - Y]), hoe = punkter(vend(z.V[y][x + 1], 1), ch).map(([u, v]) => [X + v, u - Y]), bund = punkter(vend(z.H[y + 1][x], 2), cw).map(([u, v]) => [u - X, Y + v]).reverse(), ven = punkter(vend(z.V[y][x], 3), ch).map(([u, v]) => [v - X, u - Y]).reverse();
  return path((p) => { p.moveTo(-X, -Y); for (const l of [top, hoe, bund, ven]) for (let j = 1; j < l.length; j += 3) p.bezierCurveTo(l[j][0], l[j][1], l[j + 1][0], l[j + 1][1], l[j + 2][0], l[j + 2][1]); p.closePath(); });
}
/** Midten af plads i på billedet (0–720, 0–540). */
export const midte = (z: { n: number; cw: number; ch: number }, i: number) => ({ x: ((i % z.n) + 0.5) * z.cw, y: (((i / z.n) | 0) + 0.5) * z.ch });
/** Hvor mange lige sider har brikken? 2 = hjørne, 1 = kant, 0 = midten. */
export const lige = (z: { n: number; m: number }, i: number) => { const x = i % z.n, y = (i / z.n) | 0; return +(x === 0 || x === z.n - 1) + +(y === 0 || y === z.m - 1); };

// ---- Brikarket: alle brikker færdigskåret på ét lærred ----
export interface Klip { sti: Path2D; kilde: CanvasImageSource; /** Midten af udsnittet på billedet. */ x: number; y: number }
export interface Ark { c: HTMLCanvasElement; q: number; w: number; h: number; kol: number }
export function skaer(l: Klip[], w: number, h: number, q: number): Ark {
  const kol = Math.max(1, Math.round(Math.sqrt((l.length * h) / w))), c = document.createElement('canvas'); c.width = Math.ceil(kol * w * q); c.height = Math.ceil(Math.ceil(l.length / kol) * h * q); const g = c.getContext('2d');
  if (g) { g.scale(q, q); l.forEach((k, i) => { g.save(); g.translate(((i % kol) + 0.5) * w, (((i / kol) | 0) + 0.5) * h); klip(g, k); g.restore(); }); }
  return { c, q, w, h, kol };
}
/** Én brik: billedet klippet til, lys kant foroven, mørk forneden. */
function klip(g: G, k: Klip) {
  g.save(); g.clip(k.sti); g.drawImage(k.kilde, -k.x, -k.y, MW, MH);
  const kant = (dx: number, dy: number, s: string) => { const r = new Path2D(); r.rect(-900, -900, 1800, 1800); r.addPath(k.sti, new DOMMatrix([1, 0, 0, 1, dx, dy])); g.fillStyle = s; g.fill(r, 'evenodd'); };
  kant(-1.6, -2.8, 'rgba(52,28,62,.26)'); kant(1.5, 2.3, 'rgba(255,255,255,.42)'); g.restore();
  g.strokeStyle = 'rgba(62,36,58,.42)'; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke(k.sti);
}
export function tegnBrik(g: G, a: Ark, i: number) { const w = a.w * a.q, h = a.h * a.q; g.drawImage(a.c, (i % a.kol) * w, ((i / a.kol) | 0) * h, w, h, -a.w / 2, -a.h / 2, a.w, a.h); }
/** Et lærred i billedets størrelse. */
export function laerred(q: number, f: (g: G) => void) { const c = document.createElement('canvas'); c.width = Math.ceil(MW * q); c.height = Math.ceil(MH * q); const g = c.getContext('2d'); if (g) { g.scale(q, q); f(g); } return c; }
/** Safari slipper først et lærred, når det er tomt. */
export const slip = (c?: HTMLCanvasElement | null) => { if (c) c.width = c.height = 0; };

// ---- Ting på bordet ----
/** Filtmåtten, brikkerne ligger på. w × h omkring (0, 0). */
export const maatte = (g: G, w: number, h: number) => {
  const x = -w / 2, y = -h / 2; fill(g, box(x + 3, y + 6, w, h, 34), 'rgba(92,52,30,.22)'); clay(g, box(x, y, w, h, 34), '#8ccdc4', y, y + h, 5);
  g.setLineDash([11, 9]); line(g, 'rgba(255,255,255,.55)', 3, (q) => q.roundRect(x + 10, y + 10, w - 20, h - 20, 26)); g.setLineDash([]);
};
/** Bordet set ovenfra: lyse planker. */
export function bord(g: G, w: number, h: number) {
  g.fillStyle = lin(g, 0, h, '#f6dcb2', '#e6bd88'); g.fillRect(0, 0, w, h); const r = seeded(41), P = h / 6;
  for (let i = 0; i < 6; i++) {
    const y = i * P; g.fillStyle = i % 2 ? 'rgba(255,246,222,.20)' : 'rgba(160,98,52,.06)'; g.fillRect(0, y, w, P); line(g, 'rgba(140,84,46,.22)', 2.5, (q) => { q.moveTo(0, y); q.lineTo(w, y); }); line(g, 'rgba(255,250,232,.5)', 2, (q) => { q.moveTo(0, y + 3); q.lineTo(w, y + 3); });
    const e = (0.15 + r() * 0.7) * w; line(g, 'rgba(140,84,46,.18)', 2.5, (q) => { q.moveTo(e, y); q.lineTo(e, y + P); });
    for (let j = 0; j < 4; j++) { const a = r() * w, b = y + 16 + r() * (P - 32), l = 70 + r() * 160; line(g, 'rgba(160,98,52,.13)', 2, (q) => { q.moveTo(a, b); q.bezierCurveTo(a + l * 0.3, b - 7, a + l * 0.6, b + 7, a + l, b); }); }
    if (i % 2) { const a = r() * w, b = y + P * 0.5; for (const k of [15, 9, 4]) line(g, 'rgba(150,90,48,.18)', 2, (q) => q.ellipse(a, b, k * 1.7, k, 0, 0, TAU)); }
  }
  glow(g, w * 0.62, h * 0.36, w * 0.6, '#fff8dc', 0.55);
}
/** Rammen om billedet, med (0, 0) midt i. spor: brikkernes omrids, hvis de skal kunne ses. */
export function ramme(g: G, z: Snit | null, spor: boolean) {
  const X = MW / 2, Y = MH / 2; fill(g, box(-X - 12, -Y - 6, MW + 28, MH + 26, 24), 'rgba(92,52,30,.26)'); clay(g, box(-X - 14, -Y - 14, MW + 28, MH + 28, 24), '#fffaf0', -Y - 14, Y + 14, 6);
  line(g, 'rgba(189,140,96,.35)', 2, (q) => q.roundRect(-X - 8, -Y - 8, MW + 16, MH + 16, 18)); fill(g, box(-X, -Y, MW, MH, 3), '#efe3cf');
  g.save(); g.beginPath(); g.rect(-X, -Y, MW, MH); g.clip(); g.fillStyle = 'rgba(120,78,52,.16)'; g.fillRect(-X, -Y, MW, 7); g.fillRect(-X, -Y, 6, MH); g.restore();
  if (z && spor) omrids(g, z, 'rgba(140,100,80,.45)', 2.2);
}
export function omrids(g: G, z: Snit, c: string, w: number) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < z.n * z.m; i++) { const p = midte(z, i); g.save(); g.translate(p.x - MW / 2, p.y - MH / 2); g.stroke(brikSti(z, i)); g.restore(); } }
/** Dugen over midten, mens kanten lægges. b × h omkring (0, 0). */
export function dug(g: G, b: number, h: number) {
  const X = b / 2, Y = h / 2, p = path((q) => { q.moveTo(-X, -Y); const n = Math.round(b / 44), m = Math.round(h / 44); for (let i = 1; i <= n; i++) q.quadraticCurveTo(-X + ((i - 0.5) * b) / n, -Y - 9, -X + (i * b) / n, -Y); for (let i = 1; i <= m; i++) q.quadraticCurveTo(X + 9, -Y + ((i - 0.5) * h) / m, X, -Y + (i * h) / m); for (let i = 1; i <= n; i++) q.quadraticCurveTo(X - ((i - 0.5) * b) / n, Y + 9, X - (i * b) / n, Y); for (let i = 1; i <= m; i++) q.quadraticCurveTo(-X - 9, Y - ((i - 0.5) * h) / m, -X, Y - (i * h) / m); });
  clay(g, p, '#f3a6b8', -Y, Y, 5); g.save(); g.clip(p); g.fillStyle = 'rgba(255,250,240,.38)'; for (let x = -X + 11; x < X; x += 44) g.fillRect(x, -Y - 12, 22, h + 24); for (let y = -Y + 11; y < Y; y += 44) g.fillRect(-X - 12, y, b + 24, 22); g.restore();
}
/** Æskens underdel. Brikker stikker op, så længe der er flere. */
export function aeskeBund(g: G, c: string, flere: number) {
  shadow(g, 4, 74, 104, 0.24); for (let i = 0; i < Math.min(4, flere); i++) { g.save(); g.translate(-54 + i * 36, -66 + (i % 2) * 5); g.rotate((i - 1.5) * 0.2); clay(g, path((p) => { p.roundRect(-15, -12, 30, 34, 5); p.moveTo(8, -14); p.arc(0, -14, 8, 0, TAU); }), ['#ffcb3a', '#6cc4ef', '#ff8fba', '#8fd07a'][i], -22, 22, 2); g.restore(); }
  clay(g, box(-86, -58, 172, 132, 14), dark(c, 0.16), -58, 74, 6);
}
export function laag(g: G, c: string) { clay(g, box(-90, -69, 180, 136, 14), c, -69, 67, 5); }
/** Låget på den hemmelige æske: gavepapir med prikker og sløjfe. */
export function gavepapir(g: G, c: string, W = 160, H = 120) {
  const p = box(-W / 2, -H / 2, W, H, 10), r = seeded(9); clay(g, p, c, -H / 2, H / 2, 4); g.save(); g.clip(p); for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) fill(g, circle(-W / 2 + (x + (y % 2) * 0.5) * W / 6, -H / 2 + (y + 0.5) * H / 5, W * (0.018 + r() * 0.012)), 'rgba(255,255,255,.55)');
  const b = light(c, 0.72); g.fillStyle = b; g.fillRect(-W * 0.06, -H / 2, W * 0.12, H); g.fillRect(-W / 2, -H * 0.08, W, H * 0.16); g.restore();
  for (const s of [-1, 1]) { const f: Shape = (q) => { q.moveTo(0, 0); q.bezierCurveTo(s * W * 0.06, -H * 0.34, s * W * 0.3, -H * 0.3, s * W * 0.25, -H * 0.06); q.bezierCurveTo(s * W * 0.2, H * 0.1, s * W * 0.06, H * 0.05, 0, 0); }; clay(g, path(f), b, -H * 0.3, H * 0.1, 3); fill(g, oval(s * W * 0.15, -H * 0.1, W * 0.045, H * 0.05, s * 0.5), dark(c, 0.12)); }
  clay(g, circle(0, -H * 0.02, W * 0.05), b, -H * 0.1, H * 0.06, 2); gloss(g, -W * 0.34, -H * 0.36, W * 0.08, H * 0.03, -0.1, 0.5);
}
/** Et billede i papramme til valget (bredde 300, billedet selv er 280 × 210). */
export function kortramme(g: G, c: string) { shadow(g, 0, 128, 140, 0.24); clay(g, box(-154, -119, 308, 238, 20), c, -119, 119, 7); fill(g, box(-144, -109, 288, 218, 10), '#fffaf0'); }
/** En løs pynte-brik af træ, mens der vælges. */
export function traebrik(g: G, c: string, i: number) { const z = PYNT, p = brikSti(z, 5 + (i % 2) + 4 * (i % 3 > 1 ? 1 : 0)); g.save(); g.scale(0.62, 0.62); g.save(); g.translate(4, 11); fill(g, p, 'rgba(92,52,30,.25)'); g.restore(); clay(g, p, c, -90, 90, 9); g.restore(); }
const PYNT = snit(4, 4, 5);

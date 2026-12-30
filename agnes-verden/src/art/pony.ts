import type { G } from '../engine/scene';
import type { PonySpec } from '../store';
import { TAU, alpha, clamp, dark, lerp, light, mix } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, fill, gloss, line, oval, path, shadow } from './kit';
import type { Life } from './critters';

export type PonyId = 'pony' | 'enhjoerning' | 'pegasus' | 'superpony' | 'ispony' | 'festpony';
export const PONIES: Record<PonyId, PonySpec> = {
  pony: { body: '#ffc4dc', mane: '#9b6bdf', mane2: '#c59bff', style: 'boelge' },
  enhjoerning: { body: '#fff6f0', mane: '#ff8fba', mane2: '#7fd0f7', style: 'lang', horn: true },
  pegasus: { body: '#b5e0fb', mane: '#ff9a3d', mane2: '#ffd35c', style: 'boelge', wings: true },
  superpony: { body: '#ff8a7a', mane: '#3f7fe0', mane2: '#6cc4ef', style: 'kort', cape: '#ffcb3a' },
  ispony: { body: '#e4f3ff', mane: '#74aef2', mane2: '#c3b2ff', style: 'fletning', pattern: 'stjerner', sparkle: true },
  festpony: { body: '#ffdf8c', mane: '#ff6fa8', mane2: '#5fcfcb', style: 'boelge', pattern: 'pletter', crown: true, bow: '#9b6bdf' },
};
/** Rytterens sæde i ponyens koordinater. */
export const SADDLE: [number, number] = [-38, -98];

type V = [number, number];
const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lum = (c: string) => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const far = (a: string, b: string) => { const A = rgb(a), B = rgb(b); return Math.hypot(...A.map((v, i) => v - B[i])) / 441; };
/** Barnet vælger frit i ponysalonen: ens farver skubbes lidt fra hinanden, så manken altid kan ses på kroppen. */
const apart = (c: string, from: string) => (far(c, from) > 0.13 ? c : lum(c) > 0.3 ? dark(c, 0.2) : light(c, 0.3));

/** Lukket, blød kurve gennem midtpunkterne. */
const loop = (pts: V[]) => path((p) => {
  const m = (i: number): V => { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  p.moveTo(...m(pts.length - 1)); pts.forEach((q, i) => p.quadraticCurveTo(...q, ...m(i))); p.closePath();
});
type Curve = [V, V, V, V];
const on = ([a, b, c, d]: Curve, u: number): V => { const v = 1 - u, k = (i: 0 | 1) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]; return [k(0), k(1)]; };
/** Bånd langs en kurve med skiftende tykkelse, evt. forskudt til siden. wave giver krøller. */
function band(c: Curve, w: (u: number) => number, off = 0, n = 9, wave = 0) {
  const L: V[] = [], R: V[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = on(c, u), [x1, y1] = on(c, u - 0.02), [x2, y2] = on(c, u + 0.02), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / l, ny = -(x2 - x1) / l, k = w(u), o = off * k + wave * Math.sin(u * 8.2) * (0.3 + u * 0.7);
    L.push([x + nx * (o + k), y + ny * (o + k)]); R.unshift([x + nx * (o - k), y + ny * (o - k)]);
  }
  // Rund spids
  const [ax, ay] = L[n], [bx, by] = R[0], [x0, y0] = on(c, 0.97), [x1, y1] = on(c, 1), l = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.hypot(ax - bx, ay - by) * 0.5;
  return loop([...L, [(ax + bx) / 2 + ((x1 - x0) / l) * k, (ay + by) / 2 + ((y1 - y0) / l) * k], ...R]);
}
const hairW = (w: number, tip = 0.62) => (u: number) => w * (0.68 + 0.32 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (1 - tip * Math.max(0, u) ** 4);
interface Hair { c: string; c2?: string }
/** Hårlok med stribe og glans. */
function lock(g: G, c: Curve, w: number, h: Hair, flip = 1, wave = 0) {
  const ys = c.map((p) => p[1]), W = hairW(w, wave ? 0.34 : 0.62);
  clay(g, band(c, W, 0, wave ? 14 : 9, wave), h.c, Math.min(...ys) - w * 0.5, Math.max(...ys) + w * 0.3, 4);
  if (h.c2) fill(g, band(c, (u) => W(u) * (0.3 - 0.2 * u * u), 0.9 * flip, wave ? 14 : 9, wave), h.c2);
  fill(g, band([on(c, 0.12), on(c, 0.3), on(c, 0.42), on(c, 0.62)], (u) => w * 0.1 * Math.sin(Math.PI * clamp(0.1 + u * 0.85)), -4.6 * flip, 6, 0), 'rgba(255,255,255,.4)');
}
/** Fletning langs en kurve: skiftevis skrå boller, elastik og en lille dusk. */
function braid(g: G, c: Curve, w: number, h: Hair, tie: string) {
  const pts = Array.from({ length: 25 }, (_, i) => on(c, i / 24)), run = [0]; for (let i = 1; i < 25; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = run[24], n = Math.max(3, Math.round(len / (w * 1.2)));
  const [ex, ey] = on(c, 1), [px, py] = on(c, 0.9), a = Math.atan2(ey - py, ex - px);
  g.save(); g.translate(ex, ey); g.rotate(a); lock(g, [[-4, 0], [10, -3], [18, 6], [30, -2]], w * 0.72, h); g.restore();
  for (let i = n - 1; i >= 0; i--) {
    const v = i / (n - 0.4), u = run.findIndex((q) => q >= v * len) / 24, [x, y] = on(c, u), [x2, y2] = on(c, u + 0.05), r = w * (1.06 - v * 0.28);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x) + (i % 2 ? 0.5 : -0.5));
    const k = i % 2 && h.c2 ? h.c2 : h.c; fill(g, oval(0, 0, r * 0.92, r * 0.78), dark(k, 0.13)); fill(g, oval(-0.8, -1.2, r * 0.82, r * 0.66), k); fill(g, oval(-r * 0.2, -r * 0.3, r * 0.42, r * 0.17), 'rgba(255,255,255,.4)'); g.restore();
  }
  g.save(); g.translate(ex, ey); g.rotate(a); clay(g, box(-5, -w * 0.55, 10, w * 1.1, 5), tie, -w * 0.55, w * 0.55, 2); g.restore();
}

const star = (x: number, y: number, r: number, n = 5, k = 0.52, a0 = -Math.PI / 2) => loop(Array.from({ length: n * 2 }, (_, i): V => { const a = a0 + (i * Math.PI) / n, q = i % 2 ? r * k : r * 1.25; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
const heart = (x: number, y: number, r: number, a = 0) => { const c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number): V => [x + (u * c - v * s) * r, y + (u * s + v * c) * r]; return path((p) => { p.moveTo(...q(0, 0.95)); p.bezierCurveTo(...q(-1.7, -0.2), ...q(-0.8, -1.4), ...q(0, -0.45)); p.bezierCurveTo(...q(0.8, -1.4), ...q(1.7, -0.2), ...q(0, 0.95)); }); };

const SPOTS: [number, number, number][] = [[-50, -78, 10], [-30, -56, 9], [-24, -88, 7], [-4, -72, 10], [-52, -48, 6], [18, -52, 8], [36, -74, 9], [-12, -42, 6], [10, -90, 6]];
function pattern(g: G, kind: NonNullable<PonySpec['pattern']>, c: string) {
  if (kind === 'striber') { for (let i = 0; i < 6; i++) { const x = -56 + i * 19; line(g, c, 7, (q) => { q.moveTo(x + 4, -112); q.quadraticCurveTo(x - 7, -84, x + 3, -62 + (i % 2) * 8); }); } return; }
  for (const [x, y, r] of SPOTS) fill(g, kind === 'pletter' ? oval(x, y, r * 1.1, r * 0.92, x) : kind === 'stjerner' ? star(x, y, r * 0.95, 5, 0.52, x) : heart(x, y, r * 0.85, x * 0.01), c);
}

/** Hvor hovedet og kroppen er lige nu. */
interface Pose { rot: number; x: number; y: number; head: V; tilt: number; lie: boolean }
const PIVOT: V = [-34, -50];
function poseOf(l: Life, t: number): Pose {
  const breath = Math.sin(t * 2.1), walk = clamp(l.walk ?? 0), open = l.open ?? 0;
  if (l.asleep || (l.sit && !l.air && !l.water)) return l.asleep
    ? { rot: 0, x: 0, y: 34, head: [46, -92 + Math.sin(t * 1.4) * 1.6], tilt: 0.2, lie: true }
    : { rot: 0, x: 0, y: 34, head: [38, -128 + breath * 1.2 - (l.happy ? 3 : 0)], tilt: Math.sin(t * 1.3) * 0.04 - open * 0.14, lie: true };
  const p: Pose = { rot: 0, x: 0, y: 0, head: [36, -133 + breath * 1.4], tilt: Math.sin(t * 1.3) * 0.035 - open * 0.16, lie: false };
  if (l.air) { const q = t * 8; p.rot = -0.05 + Math.sin(q) * 0.07; p.y = -8 + Math.cos(q) * 5; p.tilt += Math.sin(q + 0.8) * 0.06; }
  else if (l.water) { p.y = 16 + Math.sin(t * 2.4) * 2.5; p.rot = -0.05 + Math.sin(t * 2.4 + 1) * 0.02; }
  else if (walk) { const q = t * 18; p.y = -Math.abs(Math.sin(q / 2)) * 6 * walk; p.rot = Math.sin(q / 2) * 0.025 * walk; p.tilt += Math.sin(q / 2 - 0.7) * 0.06 * walk; p.head[1] += Math.cos(q / 2 - 0.6) * 2 * walk; }
  if (l.happy && !l.water) { p.rot -= 0.24 + Math.sin(t * 7) * 0.05; p.tilt += 0.12; }
  return p;
}
const turn = (p: Pose, x: number, y: number): V => { const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - PIVOT[0], dy = y - PIVOT[1]; return [PIVOT[0] + dx * c - dy * s + p.x, PIVOT[1] + dx * s + dy * c + p.y]; };
/** Sædet følger ryggen, når ponyen traver, stejler eller lægger sig: {x, y, rot}. */
export function seat(l: Life) { const p = poseOf(l, l.t + (l.seed ?? 0) * 0.9), [x, y] = turn(p, ...SADDLE); return { x, y, rot: p.rot }; }

/** Fire ben: [hofte-x, hvile-x, fjern, bagben, takt]. Trav: diagonale ben følges ad. */
const LEGS = [[-24, -20, true, true, 0.5], [30, 34, true, false, 0], [-42, -44, false, true, 0], [14, 12, false, false, 0.5]] as const;
function legs(g: G, l: Life, t: number, p: Pose, body: string, hoof: string) {
  const walk = clamp(l.walk ?? 0);
  for (const [hx, fx, isFar, hind, ph] of LEGS) {
    const c = isFar ? dark(body, 0.13) : body, h = turn(p, hx, isFar ? -50 : -48);
    let x: number = fx, y = isFar ? -4 : 0, r = 0, bend = 0;
    const swing = (th: number, len: number) => { x = h[0] + Math.sin(th) * len; y = h[1] + Math.cos(th) * len; r = -th * 0.8; bend = hind ? 5 : -5; };
    if (l.air) { const a = Math.sin(t * 8 + (isFar ? 0.7 : 0)); swing(hind ? -(0.75 + a * 0.5) : 0.8 + a * 0.5, 49); }
    else if (l.water) swing(Math.sin(t * 5 + ph * TAU) * 0.5, 40);
    else if (l.happy && !hind) swing(1.15 + Math.sin(t * 9 + (isFar ? 1.6 : 0)) * 0.3, 42);
    else if (walk) {
      const q = (((t * 9) / TAU + ph) % 1 + 1) % 1, s = (q - 0.55) / 0.45;
      if (q < 0.55) x += lerp(15, -15, q / 0.55) * walk;
      else { x += lerp(-15, 15, s * s * (3 - 2 * s)) * walk; y -= Math.sin(s * Math.PI) * 17 * walk; r = Math.sin(s * Math.PI) * 0.6 * walk; bend = (hind ? 6 : 9) * Math.sin(s * Math.PI) * walk; }
    }
    const ax = x + Math.sin(r) * 13, ay = y - Math.cos(r) * 13, mx = (h[0] + ax) / 2 + bend, my = (h[1] + ay) / 2;
    clay(g, band([h, [mx, my], [mx, my], [ax, ay]], (u) => 15.5 - 4 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) - u * 1.5, 0, 5), c, h[1] - 10, ay + 10, isFar ? 0 : 4);
    g.save(); g.translate(x, y); g.rotate(r); clay(g, path((q) => { q.moveTo(-12, -14); q.quadraticCurveTo(0, -18, 12, -14); q.quadraticCurveTo(17, -5, 15, -2); q.quadraticCurveTo(0, 2, -15, -2); q.quadraticCurveTo(-17, -5, -12, -14); }), isFar ? dark(hoof, 0.12) : hoof, -17, 0, isFar ? 0 : 2.5); g.restore();
  }
}
/** Foldede ben, når ponyen ligger ned. Kaldes to gange: de fjerne bag kroppen, de nære foran. */
function folded(g: G, body: string, hoof: string, isFar: boolean) {
  const c = isFar ? dark(body, 0.13) : body, f = (x: number, y: number, len: number) => {
    clay(g, oval(x + len - 2, y + 1, 12, 9.5), isFar ? dark(hoof, 0.12) : hoof, y - 9, y + 10, 2.5);
    clay(g, band([[x - 10, y - 6], [x, y - 8], [x + len * 0.5, y - 2], [x + len - 6, y]], (u) => 14 - 4 * u, 0, 5), c, y - 20, y + 10, 4);
  };
  if (isFar) f(34, -10, 34); else { f(18, -9, 32); clay(g, oval(-40, -22, 25, 20, 0.2), body, -42, -2, 4); f(-36, -8, 34); }
}

function wing(g: G, f: number, c: string, tip: string, isFar: boolean) {
  // f: 0 = foldet langs siden, 1 = løftet helt op
  const a = lerp(3.5, 4.35, f), fan = lerp(0.34, 0.44, f), len = lerp(60, 98, f);
  if (isFar) { g.save(); g.rotate(a - 0.34); clay(g, band([[0, 0], [len * 0.3, 8], [len * 0.6, 10], [len * 0.86, 0]], hairW(22, 0.4)), dark(mix(c, tip, 0.2), 0.08), -24, 24, 4); g.restore(); return; }
  clay(g, circle(-3, 2, 13), mix(c, tip, 0.3), -12, 16, 3);
  for (let k = 0; k < 3; k++) { const L = len * (1 - (2 - k) * 0.17); g.save(); g.rotate(a - (2 - k) * fan + 0.1); clay(g, band([[0, 0], [L * 0.35, 9], [L * 0.75, 10], [L, 0]], hairW(lerp(13, 19, f), 0.4)), k === 2 ? c : mix(c, tip, 0.3 + (1 - k) * 0.3), -14, 22, 3.5); g.restore(); }
}

/** Ponyøje: stort, mørkt og blankt med farvet bund, glimt og vipper. s = -1 er det nære øje. */
function eye(g: G, x: number, y: number, rx: number, ry: number, s: number, l: Life, blink: number, tint: string, ring: string | null, lash: string) {
  g.save(); g.translate(x, y);
  const lashes = (y0: number, up: number) => { for (let i = 0; i < 2; i++) { const a = 0.3 + i * 0.5; line(g, lash, 3.2, (c) => { c.moveTo(s * rx * Math.cos(a) * 1.02, y0 - up * ry * Math.sin(a) * 0.95); c.quadraticCurveTo(s * (rx * Math.cos(a) * 1.02 + 3), y0 - up * (ry * Math.sin(a) * 0.95 + 1), s * (rx * Math.cos(a) * 1.02 + 7 - i), y0 - up * (ry * Math.sin(a) + 5 + i)); }); } };
  if (l.asleep || l.happy || blink > 0.8) {
    const d = l.happy && !l.asleep;
    line(g, lash, 4.2, (c) => { if (d) { c.moveTo(-rx, 5); c.bezierCurveTo(-rx * 0.7, -ry * 0.72, rx * 0.7, -ry * 0.72, rx, 5); } else { c.moveTo(-rx, 1); c.bezierCurveTo(-rx * 0.6, ry * 0.62, rx * 0.6, ry * 0.62, rx, 1); } });
    for (const i of [0, 1]) line(g, lash, 2.8, (c) => { const px = s * rx * (1 - i * 0.42), py = d ? 4 - i * 7 : 2 + i * 5; c.moveTo(px, py); c.lineTo(px + s * (6 - i * 2), py + (d ? -3 - i * 2 : 4 + i * 2)); });
    g.restore(); return;
  }
  g.scale(1, 1 - blink * 0.9);
  if (ring) { fill(g, oval(0, 0.5, rx + 3.5, ry + 3), ring); rx *= 0.86; ry *= 0.86; }
  lashes(0, 1);
  const lx = (l.look?.x ?? 0) * rx * 0.2, ly = (l.look?.y ?? 0) * ry * 0.16;
  const gr = g.createLinearGradient(0, -ry, 0, ry); gr.addColorStop(0, INK); gr.addColorStop(0.56, INK); gr.addColorStop(1, mix(INK, tint, 0.85));
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-rx * 0.22 + lx, -ry * 0.4 + ly, rx * 0.42, ry * 0.36, -0.3, 0, TAU); g.fill();
  g.globalAlpha *= 0.85; g.beginPath(); g.arc(rx * 0.36 + lx, ry * 0.42 + ly, rx * 0.2, 0, TAU); g.fill();
  g.restore();
}

function bowTie(g: G, c: string, s = 1) {
  for (const k of [-1, 1]) clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(k * 10 * s, -16 * s, k * 26 * s, -18 * s, k * 25 * s, -2 * s); p.bezierCurveTo(k * 26 * s, 15 * s, k * 10 * s, 12 * s, 0, 0); }), c, -15 * s, 12 * s, 3);
  clay(g, circle(0, -1 * s, 6.5 * s), light(c, 0.12), -8 * s, 6 * s, 2);
}

/** Pony fra siden, ser mod højre. Origo ved hovene, ca. 200 høj og 200 bred. */
export function pony(g: G, l: Life, s: PonySpec) {
  const t = l.t + (l.seed ?? 0) * 0.9, p = poseOf(l, t), walk = clamp(l.walk ?? 0), go = l.air ? 1 : walk * 0.6, style = s.style ?? 'boelge';
  const body = lum(s.body) < 0.32 ? light(s.body, 0.16) : s.body, hair: Hair = { c: apart(s.mane, body), c2: s.mane2 && apart(s.mane2, body) };
  const tint = lum(hair.c) > 0.78 ? dark(hair.c, 0.38) : hair.c, hoof = apart(mix(s.mane, '#fff1dc', 0.55), body), open = l.open ?? 0;
  const sw = Math.sin(t * 1.9) * 4 + Math.sin(t * 9) * 3 * go, blow = go * 16;
  const tie = s.bow ?? (s.mane2 ? s.mane2 : '#ffcb3a');
  g.save();
  if (l.water) { const q = new Path2D(); q.moveTo(-400, -600); q.lineTo(400, -600); q.lineTo(400, -40); q.lineTo(88, -40); q.ellipse(-8, -40, 96, 11, 0, 0, Math.PI); q.lineTo(-400, -40); q.closePath(); g.clip(q); } else if (!l.air) shadow(g, 0, 0, 84);
  if (p.lie) folded(g, body, hoof, true);
  // Halen ligger bagerst
  g.save(); g.translate(PIVOT[0] + p.x, PIVOT[1] + p.y); g.rotate(p.rot); g.translate(-PIVOT[0], -PIVOT[1]);
  const wag = Math.sin(t * (l.happy ? 8 : 2.2)) * (l.happy ? 9 : 5), lift = l.air ? 34 : walk * 18, down = p.lie ? -34 : 0;
  const tail = (dx: number, len: number): Curve => [[-42, -80], [-90 - dx, -118 - lift * 0.7], [-96 - dx - wag * 0.4 - lift * 0.7, -70 - lift * 0.6], [-84 - dx + wag - lift, -82 + len + down - lift * 1.2]];
  if (style === 'kort') { lock(g, tail(-4, 34), 15, hair); lock(g, [[-42, -80], [-76, -110 - lift * 0.4], [-100 - lift * 0.4, -92 - lift], [-104 + wag - lift * 0.4, -70 - lift]], 13, { c: hair.c2 ?? hair.c }); }
  else if (style === 'fletning') { const c = tail(2, 58); lock(g, [[-40, -82], [-62, -106], [-84, -104], [-88, -84]], 14, hair); braid(g, [[-82, -92 - lift * 0.4], c[1].map((v, i) => v + (i ? 26 : -4)) as V, c[2], c[3]], 13, hair, tie); }
  else { const L = style === 'lang' ? 78 : 66; const wv = style === 'lang' ? 0 : 8; lock(g, tail(12, L - 10), 19, hair, -1, wv); lock(g, tail(0, L), 15.5, hair, 1, wv * 0.6); if (style === 'boelge') lock(g, [[-44, -80], [-82, -112 - lift * 0.4], [-112 - lift * 0.5, -98 - lift], [-116 + wag - lift * 0.5, -72 - lift]], 12, { c: hair.c2 ?? hair.c }); }
  g.restore();
  if (!p.lie) legs(g, l, t, p, body, hoof);
  g.translate(PIVOT[0] + p.x, PIVOT[1] + p.y); g.rotate(p.rot); g.translate(-PIVOT[0], -PIVOT[1]);
  const flap = l.air ? 0.55 + Math.sin(t * 13) * 0.45 : l.happy ? 0.6 + Math.sin(t * 12) * 0.2 : 0.02 + Math.sin(t * 2.1) * 0.02 + walk * 0.12, plume = lum(body) < 0.93 ? light(body, 0.8) : light(hair.c, 0.6);

  // Krop med hals, der følger hovedet
  const [hx, hy] = p.head, br = Math.sin(t * 2.1) * 1.2;
  const trunk = path((q) => { q.moveTo(-64, -66); q.bezierCurveTo(-67, -97, -42, -103 - br, -20, -96 - br); q.bezierCurveTo(-6, -94, -2, -100, hx - 34, hy + 8); q.lineTo(hx + 20, hy + 18); q.bezierCurveTo(53, -92, 55, -70, 46, -54); q.bezierCurveTo(36, -35, 12, -30, -14, -30); q.bezierCurveTo(-46, -30, -62, -39, -64, -66); });
  clay(g, trunk, body, -104, -30, 6);
  g.save(); g.clip(trunk);
  if (s.pattern && s.pattern !== 'ingen') pattern(g, s.pattern, far(light(body, 0.8), body) > 0.3 ? light(body, 0.8) : far(hair.c, body) > 0.22 ? mix(body, hair.c, 0.62) : dark(body, 0.24));
  fill(g, oval(hx - 4, hy + 12, 60, 46), alpha(dark(body, 0.5), 0.1)); // skygge under hovedet
  g.restore();
  if (p.lie) { g.save(); g.translate(0, -p.y); folded(g, body, hoof, false); g.restore(); }

  const cape = s.cape && apart(s.cape, body);
  if (cape) {
    const f = Math.sin(t * (go ? 9 : 2)) * (3 + go * 6), u = l.air ? 1 : walk * 0.55 + (l.happy ? 0.3 : 0), q = (a: V, b: V): V => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    clay(g, path((k) => {
      k.moveTo(hx - 24, -104); k.bezierCurveTo(...q([-22, -106], [-30, -118]), ...q([-62, -112], [-80, -134 + f]), ...q([-80, -72 + f], [-132, -112 - f]));
      k.bezierCurveTo(...q([-84, -56], [-124, -88 + f]), ...q([-76, -44 + f * 0.6], [-126, -70]), ...q([-66, -40], [-108, -64 + f]));
      k.bezierCurveTo(...q([-46, -50 - f * 0.5], [-76, -74 - f]), ...q([-24, -44 + f * 0.4], [-34, -62]), 2, -66); k.quadraticCurveTo(12, -80, hx - 4, -96); k.closePath();
    }), cape, -118, -40, 5);
    line(g, dark(cape, 0.12), 3, (c) => { c.moveTo(-14, -90); c.quadraticCurveTo(...q([-34, -76], [-50, -96]), ...q([-46, -58 + f * 0.4], [-84, -82 + f * 0.6])); });
  }
  if (cape) { g.save(); g.clip(trunk); line(g, dark(cape, 0.06), 11, (c) => { c.moveTo(-10, -100); c.quadraticCurveTo(16, -74, 60, -78); }); g.restore(); clay(g, star(36, -76, 9.5), apart(light(cape, 0.45), cape), -88, -64, 2); }

  if (s.wings && (l.air || l.happy)) { g.save(); g.translate(-34, -90); wing(g, flap, plume, hair.c, true); g.restore(); }
  // Hoved
  g.save(); g.translate(hx + (l.look?.x ?? 0) * 2, hy + (l.look?.y ?? 0) * 1.5); g.rotate(p.tilt); g.scale(1.14, 1.14);
  const x = sw - blow - (p.lie ? 8 : 0), y = -blow * 0.9, floor = (v: number) => Math.min(v, l.asleep ? 36 : p.lie ? 66 : 99), tw = Math.max(0, Math.sin(t * 1.7) - 0.93) * 5;
  if (style === 'boelge') { lock(g, [[10, -40], [-54, -76], [-82 + x * 0.4, -20 + y * 0.5], [-70 + x, 12 + y]], 21, hair, 1, 9); lock(g, [[-14, -34], [-70, -36], [-50 + x * 0.4, 14 + y * 0.5], [-66 + x, floor(44 + y)]], 19, hair, -1, -8); }
  else if (style === 'lang') { lock(g, [[8, -40], [-52, -68], [-72 + x * 0.4, -10 + y * 0.5], [-66 + x, floor(44 + y)]], 18, hair); lock(g, [[-14, -34], [-62, -32], [-54 + x * 0.5, 30 + y * 0.5], [-58 + x, floor(68 + y)]], 18, hair, -1); }
  else if (style === 'fletning') lock(g, [[10, -42], [-34, -66], [-70, -34], [-48, 8]], 20, hair);
  else for (let i = 0; i < 5; i++) { const a = -1.75 - i * 0.44, c = Math.cos(a), k = Math.sin(a), r = 34 - i * 1.5; lock(g, [[c * 34, k * 32], [c * 48, k * 46], [c * (44 + r * 0.6) - 4, k * (42 + r * 0.6)], [c * (44 + r) - 9 + x * 0.3, k * (42 + r * 0.9) + 6 + y * 0.2]], 12.5, { c: i % 2 && hair.c2 ? hair.c2 : hair.c }); }
  const ear = (ex: number, ey: number, r: number, c: string, k = 1) => { g.save(); g.translate(ex, ey); g.rotate(r); clay(g, path((q) => { q.moveTo(-13 * k, 8); q.bezierCurveTo(-16 * k, -14, -8 * k, -27, 1, -32); q.bezierCurveTo(12 * k, -24, 15 * k, -10, 13 * k, 8); q.quadraticCurveTo(0, 13, -13 * k, 8); }), c, -32, 11, k < 1 ? 0 : 3); fill(g, path((q) => { q.moveTo(-6 * k, 6); q.bezierCurveTo(-8 * k, -10, -3 * k, -18, 1, -22); q.bezierCurveTo(7 * k, -15, 8 * k, -6, 6 * k, 6); q.quadraticCurveTo(0, 11, -6 * k, 6); }), mix(light(body, 0.3), '#ff8fae', 0.5)); g.restore(); };
  const perk = l.asleep ? 0.5 : l.happy ? -0.1 : 0;
  ear(28, -36, 0.32 + perk * 0.5, dark(body, 0.07), 0.85);
  const skull = path((q) => { q.moveTo(-48, -2); q.bezierCurveTo(-48, -30, -24, -45, 2, -45); q.bezierCurveTo(30, -45, 49, -28, 50, -3); q.bezierCurveTo(51, 24, 30, 43, 0, 43); q.bezierCurveTo(-28, 43, -48, 24, -48, -2); });
  clay(g, skull, body, -45, 43, 6);
  // Lille, lys mule
  const m = oval(30, 26 + open * 3, 26, 17.5 + open * 4, -0.06); clay(g, m, mix(body, '#fff1ea', 0.58), 8, 45, 4);
  cheeks(g, -20, 21, 1, 15, '#ff6f93', 0.42);
  for (const [nx, ny] of [[22, 20], [40, 19]]) fill(g, oval(nx, ny, 2.6, 3.4, 0.2), mix(body, '#8a3f5e', 0.62));
  if (open > 0.08) { const h = 5 + open * 13, o = path((q) => { q.moveTo(20, 28); q.quadraticCurveTo(31, 32, 42, 27); q.bezierCurveTo(43, 29 + h, 20, 31 + h, 20, 28); }); fill(g, o, '#8c2f45'); g.save(); g.clip(o); fill(g, oval(31, 30 + h, 9, h * 0.55), '#ff8fa0'); g.restore(); }
  else line(g, mix(INK, '#8a3f5e', 0.35), 3, (c) => { c.moveTo(23, 29); c.quadraticCurveTo(32, 37, 41, 28); });
  const dk = lum(body) < 0.42, blink = blinkAt(l.t, l.seed), lash = dk ? light(body, 0.75) : INK, ring = dk ? '#fff' : null;
  eye(g, 39.5, 0, 7.8, 13, 1, l, blink, tint, ring, lash); eye(g, -4, 2, 12, 15.5, -1, l, blink, tint, ring, lash);

  // Hår foran hovedet
  g.save(); g.clip(skull); const sh = alpha(dark(body, 0.5), 0.13); fill(g, band([[4, -37], [24, -48], [43, -38], [44, -18]], hairW(12)), sh); g.restore();
  if (style === 'boelge') lock(g, [[-24, -32], [-52, -14], [-44 + x * 0.3, 26], [-40 + x * 0.8, floor(54 + y * 0.6)]], 14.5, hair, 1, 7);
  else if (style === 'lang') lock(g, [[-24, -30], [-52, -10], [-40 + x * 0.4, 40], [-42 + x * 0.9, floor(84 + y * 0.8)]], 15, hair);
  else if (style === 'fletning') braid(g, [[-44, 2], [-50, 22], [-44 + x * 0.4, 38 + y * 0.4], [-48 + x * 0.8, floor(60 + y * 0.8)]], 13.5, hair, tie);
  ear(-23, -36, -0.32 - perk - tw * 0.4, body);
  if (style !== 'kort') lock(g, [[8, -43], [-10, -42], [-32, -30], [-37 + sw * 0.2, -10]], 10, hair);
  lock(g, style === 'kort' ? [[0, -42], [16, -56], [34, -48], [40 + sw * 0.3, -30]] : [[2, -43], [22, -54], [42, -44], [43 + sw * 0.3, -24]], 11.5, hair, -1);
  if (s.horn) {
    g.save(); g.translate(s.crown ? 29 : 24, -34); g.rotate(s.crown ? 0.34 : 0.24); const h = path((q) => { q.moveTo(-11, 2); q.quadraticCurveTo(-7, -24, -3, -42); q.quadraticCurveTo(0, -49, 3, -42); q.quadraticCurveTo(7, -24, 11, 2); q.quadraticCurveTo(0, 8, -11, 2); });
    clay(g, h, '#ffd667', -46, 6, 3); g.save(); g.clip(h); for (let i = 0; i < 4; i++) line(g, '#fff3c4', 4, (c) => { c.moveTo(-12, -2 - i * 11); c.lineTo(12, -9 - i * 11); }); g.restore(); g.restore();
  }
  if (s.crown) {
    g.save(); g.translate(2, -44); g.rotate(-0.08);
    clay(g, path((q) => { q.moveTo(-20, 2); q.lineTo(-25, -24); q.quadraticCurveTo(-16, -14, -11, -14); q.quadraticCurveTo(-6, -18, 0, -32); q.quadraticCurveTo(6, -18, 11, -14); q.quadraticCurveTo(16, -14, 25, -24); q.lineTo(20, 2); q.quadraticCurveTo(0, 8, -20, 2); }), '#ffcb3a', -32, 5, 3);
    for (const [cx, cy, c] of [[-25, -25, '#ff8fba'], [0, -33, '#6cc4ef'], [25, -25, '#ff8fba']] as const) { fill(g, circle(cx, cy, 4.5), c); gloss(g, cx - 1.2, cy - 1.5, 1.5, 1.2); }
    fill(g, circle(0, -5, 4), '#ff6258'); g.restore();
  }
  if (s.bow) { g.save(); g.translate(-30, -28); g.rotate(-0.35 + sw * 0.01); bowTie(g, apart(s.bow, hair.c)); g.restore(); }
  g.restore();
  if (s.wings) { g.save(); g.translate(-20, -74); wing(g, flap, plume, hair.c, false); g.restore(); }
  g.restore();
  if (s.sparkle) for (let i = 0; i < 5; i++) { const q = (t * 0.7 + i * 0.37) % 1.4, a = q < 1 ? Math.sin(q * Math.PI) : 0; if (a > 0.05) { g.save(); g.globalAlpha *= a; fill(g, star([-74, -30, 96, 26, -104][i], [-128, -166, -182, -34, -40][i] + (p.lie ? 26 : 0), 9 * a, 4, 0.28), i % 2 ? '#fff' : '#fff2b0'); g.restore(); } }
  if (l.water) for (const [rx, a] of [[97, 0.6], [117, 0.32]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.ellipse(-8, -40, rx, 11 + (rx - 97) * (0.22 + Math.sin(t * 2.4) * 0.06), 0, 0.1, Math.PI - 0.1); g.stroke(); }
}

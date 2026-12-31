// Something enormous, asleep. Its back is the ground one walks on; everything below follows from that line.
import { clamp, lerp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { profileAt, type PageDef } from '../sim/page';
import { Air, Hatch, INK, LayerBuilder, Mat, mix3, type Paint, type Shade, type Skin } from './builder';
import { caps, crozier, fern, moss, twig } from './forest';
import type { Pt } from './geom';
import type { Mover } from './scene';

/** A swelling of the body: middle, reach to each side, and how far it stands out towards us. */
type Form = readonly [x: number, y: number, rx: number, ry: number, h: number];
const LIT = hex('#EADBA8'), MID = hex('#A3987A'), DIM = hex('#686A82'), DEEP = hex('#2C3450'), AMBER = hex('#F0A830'), MOSS = ['#2F4A46', '#6C8A4C', '#C3CB74'].map(hex) as [RGB, RGB, RGB];
const FOLD: Shade = { dx: 0.06, dy: 0.1, soft: 0.4, alpha: 0.42 }, HAIR: Shade = { dx: 0.05, dy: 0.07, soft: 0.1, alpha: 0.26 };
/** On the faded page it is the one thing drawn with the whole pencil. */
const TONE: [number, number] = [0.17, 0.84];
const SUN = [-0.6, -0.66, 0.45] as const;

export function beast(page: PageDef): Mover[] {
  const s = page.sleeper!, x0 = s.body.x0, x1 = s.body.x1, k0 = (x1 - x0) / 31.5, top = (x: number) => profileAt(page.ground, x), base = Math.max(top(x0), top(x1)) + 2.4;
  /** The back without its corners: what lies below it is round. */
  const soft = (x: number) => { let v = 0; for (let i = -3; i <= 3; i++) v += top(clamp(x + i * 0.5, x0, x1)); return v / 7; };
  /** A place on the body: u from the nose (0) to the rump (31.5), k from the back (0) to the ground it lies on (1). */
  const X = (u: number) => x0 + u * k0, Y = (u: number, k: number) => { const t = soft(X(u)); return t + (base - t) * k; };
  const at = (u: number, k: number, c?: 1): Pt => [X(u), Y(u, k), c];
  const form = (u: number, k: number, rx: number, ry: number, h: number): Form => [X(u), Y(u, k), rx * k0, ry, h];
  /** The line that is walked on, corner for corner. */
  const ridge = (u0: number, u1: number, lift = 0): Pt[] => [[X(u0), top(X(u0)) - lift, 1], ...page.ground.filter(([x]) => x > X(u0) + 0.05 && x < X(u1) - 0.05).map(([x, y]): Pt => [x, y - lift, 1]), [X(u1), top(X(u1)) - lift, 1]];

  const body: Form[] = [
    form(1.5, 0.46, 2.5, 1.45, 1.1), form(4.6, 0.36, 4.2, 1.9, 1.5), form(7.6, 0.4, 3.6, 2.8, 2.1), form(6.2, 0.68, 3.4, 1.5, 1.7), // muzzle, bridge, brow, jowl
    form(12, 0.4, 4.6, 3.9, 2.6), form(17.8, 0.5, 7.8, 4.6, 3.2), form(25.4, 0.6, 5.4, 3.7, 3.4), form(30, 0.72, 2.8, 2.4, 1.8), // shoulder, barrel, thigh, rump
  ];
  const height = (x: number, y: number) => {
    let a = 0;
    for (const [cx, cy, rx, ry, h] of body) { const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2; if (q > 0) { const b = h * Math.sqrt(q), d = clamp(0.5 + (0.5 * (b - a)) / 0.5, 0, 1); a = lerp(a, b, d) + 0.5 * d * (1 - d); } }
    return a;
  };
  const slope = (x: number, y: number): [number, number] => { const e = 0.12; return [(height(x + e, y) - height(x - e, y)) / (2 * e), (height(x, y + e) - height(x, y - e)) / (2 * e)]; };
  /** How much of the low light gets here, 0..1. The farther back, the more it is evening. */
  const sunlit = (x: number, y: number) => {
    const [a, b] = slope(x, y), l = Math.hypot(a, b, 1), u = (x - x0) / (x1 - x0), k = clamp((y - top(x)) / (base - top(x)), 0, 1);
    return clamp(0.18 + 0.72 * Math.max(0, (-a * SUN[0] - b * SUN[1] + SUN[2]) / l) + 0.22 * (1 - smooth(0, 0.16, k)) - 0.24 * smooth(0.5, 1, k) - 0.18 * u, 0, 1);
  };
  const ramp = (v: number): RGB => (v < 0.3 ? mix3(DEEP, DIM, v / 0.3) : v < 0.6 ? mix3(DIM, MID, (v - 0.3) / 0.3) : mix3(MID, LIT, (v - 0.6) / 0.4));
  const skin = (off = 0): Paint => (x, y) => ramp(clamp(sunlit(x, y) + off, 0, 1));
  /** Moss has grown into the hair, thickest along the back. */
  const mossy = (x: number, y: number) => { const u = (x - x0) / k0, k = (y - top(x)) / (base - top(x)); return clamp(0.62 + 0.5 * Math.sin(u * 0.83 + 1.2) + 0.3 * Math.sin(u * 2.1), 0, 1) * smooth(0.3 + 0.12 * Math.sin(u * 1.3), 0.04, k) * smooth(6.5, 10, u); };
  const hair = (off: number): Paint => (x, y) => { const v = clamp(sunlit(x, y) + off, 0, 1), c = ramp(v), m = mossy(x, y); return m > 0.02 ? mix3(c, v < 0.5 ? mix3(MOSS[0], MOSS[1], v * 2) : mix3(MOSS[1], MOSS[2], v * 2 - 1), m * 0.85) : c; };

  /** Which way the hair lies: towards the tail, and down over whatever stands out. */
  const lie = (x: number, y: number): [number, number] => { const [a, b] = slope(x, y), k = clamp((y - top(x)) / (base - top(x)), 0, 1), p = 0.95 - 0.5 * k - 0.55 * a, q = 0.3 + 0.75 * k - 0.5 * b, l = Math.hypot(p, q) || 1; return [p / l, q / l]; };
  const lock = (l: LayerBuilder, r: Rng, x: number, y: number, len: number, w: number, o: Partial<Skin> & { off?: number }) => {
    const p: Pt[] = [[x, y]], n = 4, wave = (r() - 0.5) * 0.5;
    for (let i = 1; i <= n; i++) { const [a, b] = p[i - 1]!, [dx, dy] = lie(a, b), t = i / n, c = Math.cos(wave * t), q = Math.sin(wave * t); p.push([a + ((dx * c - dy * q) * len) / n, b + ((dx * q + dy * c) * len) / n + 0.08 * t * (len / n)]); }
    l.strip(p, (t) => w * Math.min(1, 0.35 + t * 2.6) * (1 - t ** 2.2) + 0.006, { paint: hair(o.off ?? 0), step: len / (w < 0.04 ? 3.5 : 5), line: 0.25, shade: null, ...o });
  };
  /** A coat, from the ground up: every row lies over the one below. inside: where it grows. */
  const coat = (l: LayerBuilder, r: Rng, u0: number, u1: number, inside: (u: number, k: number) => boolean, len: number, row = 0.4, col = 0.36, thick = 1) => {
    for (let k = 0.96; k > 0.02; k -= row / 6) for (let u = u0 + r() * col; u < u1; u += col * (0.7 + 0.6 * r())) {
      const q = k + (r() - 0.5) * 0.05;
      if (!inside(u, q)) continue;
      const [x, y] = at(u, q); if (y < top(x) + (u0 < 5 ? 0.05 : 0.12)) continue;
      const big = r(), v = sunlit(x, y);
      if (big < 0.5) lock(l, r, x, y, len * (0.7 + 0.6 * r()), (0.05 + 0.1 * r()) * thick, { off: (r() - 0.5) * 0.2, shade: big < 0.3 ? HAIR : null });
      else lock(l, r, x, y, len * (0.6 + 0.6 * r()), 0.016 + 0.018 * r(), { off: r() < 0.5 + 0.3 * v ? 0.24 : -0.28, line: 0 });
    }
  };
  /** A crease in the hide: dark, thin at both ends, with light on its lower lip. */
  const crease = (l: LayerBuilder, p: Pt[], w = 0.05, light = 0.3) => {
    const thin = (t: number) => w * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.8;
    l.strip(p.map(([x, y]): Pt => [x + 0.03, y + w * 1.5]), thin, { paint: skin(light), mat: Mat.brush, shade: null, step: 0.2 });
    l.strip(p, thin, { paint: skin(-0.45), mat: Mat.sheet, line: 0, shade: null, step: 0.16 });
  };

  // ---- The body ----
  const torso = new LayerBuilder(0.6), r = rng(808);
  torso.sheet([...ridge(8.6, 31.5), at(31.7, 0.5), at(31.2, 0.95), at(27, 1.04), at(20, 1.05), at(12, 1.04), [X(8.6), base, 1]], { paint: skin(), shade: { dx: 0.1, dy: -0.05, soft: 0.8, alpha: 0.4 }, step: 0.25, fill: 0.5, depth: 1.6, line: INK, hatch: Hatch.slope, follow: soft });
  coat(torso, r, 8, 24, (u, k) => k > 0.03 && u > 8, 2.3, 0.4, 0.42, 1.3);
  const thigh = (u: number, k: number) => ((u - 25.7) / 5.6) ** 2 + ((k - 0.72) / 0.6) ** 2 < 1;
  torso.sheet([...ridge(24.6, 31.45, -0.03), at(31.6, 0.55), at(31, 1), at(25, 1.03), at(20.9, 1.02), at(20.3, 0.82), at(20.8, 0.55), at(22.2, 0.28), at(23.6, 0.1)], { paint: skin(0.03), shade: FOLD, step: 0.2, fill: 0.5, depth: 1.6, line: 0, hatch: Hatch.slope, follow: soft });
  coat(torso, r, 19.6, 31, (u, k) => thigh(u + 0.7, k) || (u > 25 && k > 0.03), 2, 0.4, 0.42, 1.25);
  // The hind foot, long and flat, drawn up under it.
  const foot: Pt[] = [at(25.4, 0.8), at(22, 0.78), at(19.4, 0.83), at(18.1, 0.88), at(17.7, 0.95), at(18.4, 1.02), at(22, 1.04), at(26, 1.04)];
  torso.sheet(foot, { paint: skin(0.12), shade: FOLD, step: 0.12, fill: 0.3, depth: 0.55, line: 0.6 });
  for (const u of [18.7, 19.5, 20.3]) crease(torso, [at(u + 0.5, 0.85), at(u, 0.9), at(u - 0.1, 0.97)], 0.035);
  // The tail comes round and lies along the belly; at its end the hair is long.
  const tail: Pt[] = [at(30.2, 0.55), at(30.8, 0.76), at(29.6, 0.89), at(27, 0.94), at(24, 0.97), at(21, 0.99), at(18, 1.0), at(15, 0.96), at(12.8, 0.9)], fat = (t: number) => 0.7 * (1 - 0.45 * t) * Math.min(1, 0.6 + t * 3);
  torso.strip(tail, (t) => fat(t) * (1 - t ** 8), { paint: skin(0.1), mat: Mat.sheet, shade: FOLD, step: 0.25, line: 0.6 });
  for (let i = 0; i < 420; i++) {
    const t = 0.17 + (0.83 * (i + r())) / 420, q = t * (tail.length - 1), j = Math.min(tail.length - 2, Math.floor(q)), a = tail[j]!, b = tail[j + 1]!, f = q - j, dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy), v = r() * 2 - 1, wide = fat(t), len = 1.5 + 2.1 * t * r();
    const x = a[0] + dx * f - (dy / m) * v * wide * 0.8, y = a[1] + dy * f + (dx / m) * v * wide * 0.8, spread = v * 0.24 * (0.5 + t);
    torso.strip([[x, y], [x + (dx / m) * len * 0.5, y + (dy / m) * len * 0.5 - spread * 0.5], [x + (dx / m) * len, y + (dy / m) * len - spread * 1.6 * t]], (e) => (0.045 + 0.045 * v * v) * Math.min(1, 0.1 + e * 3) * (1 - e) ** 0.7 + 0.005, { paint: skin(0.1 - 0.4 * (v * 0.5 + 0.5) * (dx < 0 ? 0 : 1) + (r() - 0.4) * 0.35), shade: i % 5 ? null : HAIR, step: len / 5, line: 0.2 });
  }

  // It has lain here so long that the forest has moved in.
  for (const [u0, u1, d] of [[9.6, 17.4, 0.34], [18, 23, 0.26], [24, 30, 0.32]] as const) moss(torso, r, X(u0), X(u1), top, d, ['#B7C36C', '#5B7549'], { line: INK, puff: 0.06 });
  const FERN = ['#8FAF62', '#6E9358', '#4F7A54'];
  for (const [u, h, a] of [[11.2, 1.1, 0.2], [13.4, 1.5, 0.35], [15.6, 0.8, 0.5], [20.6, 1.0, 0.3], [25.2, 1.35, 0.1], [28.6, 1.0, 0.5]] as const) fern(torso, r, X(u), top(X(u)) + 0.1, h, FERN, { lean: a, fronds: h > 1.2 ? 7 : 5 });
  crozier(torso, X(12.3), top(X(12.3)), 0.9, 1, '#8FAF62'); crozier(torso, X(26.6), top(X(26.6)), 0.8, -1, '#6E9358');
  caps(torso, r, X(19.2), top(X(19.2)), 4, 0.5, '#D9B88C', '#E6DCC0');
  // A rowan has taken root behind the hip.
  { const x = X(27.4), y = top(x) + 0.1, wood = '#6E6A62', leaf = ['#A9BE66', '#7FA05A', '#C9CE7E'];
    for (const [a, h, b, n] of [[-0.9, 2.3, 0.45, 9], [0.95, 2.5, 0.42, 9], [-0.55, 3.1, 0.6, 8], [0.2, 3.7, 0.1, 13]] as const) twig(torso, r, [[x, y], [x + a * 0.15, y - h * b], [x + a * 0.6, y - h * 0.8], [x + a, y - h]], 0.42, n, leaf, wood, { bare: 0.42 }); }

  // ---- The head, on its paw ----
  const head = new LayerBuilder(0.6), h = rng(17);
  const pawAt = (u: number, y: number): Pt => [X(u), base - 0.42 + y];
  head.sheet([pawAt(10, -1.1), pawAt(6, -0.95), pawAt(3.4, -0.9), pawAt(1.4, -0.85), pawAt(0.1, -0.5), pawAt(-0.4, 0.1), pawAt(0.2, 0.5), pawAt(4, 0.6), pawAt(10, 0.6)], { paint: skin(0.1), shade: FOLD, step: 0.16, fill: 0.35, depth: 0.55, line: 0.6 });
  // Three broad toes, each with a nail worn blunt as a pebble.
  for (const [u, y, w] of [[2.7, -0.2, 0.95], [1.2, -0.06, 0.95], [-0.2, 0.06, 0.85]] as const) {
    head.sheet([pawAt(u + w * 1.5, y - 0.36), pawAt(u + 0.2, y - 0.56), pawAt(u - w * 0.72, y - 0.36), pawAt(u - w * 0.98, y + 0.08), pawAt(u - w * 0.5, y + 0.4), pawAt(u + w * 1.4, y + 0.42)], { paint: skin(0.18), shade: FOLD, step: 0.1, fill: 0.25, depth: 0.55, line: 0.5 });
    head.sheet([pawAt(u - w * 0.36, y - 0.22), pawAt(u - w * 0.9, y - 0.1), pawAt(u - w * 1.14, y + 0.22), pawAt(u - w * 0.88, y + 0.36), pawAt(u - w * 0.4, y + 0.18)], { paint: (_x, q) => mix3(hex('#C2B99E'), hex('#6A6A80'), clamp((q - base + 0.42 - y + 0.2) / 0.55, 0, 1)), shade: HAIR, step: 0.07, depth: 0.24, line: 0.5 });
  }
  // Its nose is walked on too, but there it is a drawn animal and not a path: the hide swells a little between the corners, under a pencil line.
  const bridge = ridge(0, 9.4).flatMap(([x, y], i, all): Pt[] => { const n = all[i + 1]; return n ? [[x, y - (i ? 0.05 : 0)], ...[0.25, 0.5, 0.75].map((t): Pt => [lerp(x, n[0], t), lerp(y, n[1], t) - 0.05 - 0.11 * Math.sin(Math.PI * t)])] : [[x, y, 1]]; });
  head.sheet([...bridge, at(10.3, 0.2), at(10.6, 0.5), at(9.8, 0.76), at(7.8, 0.86), at(5.6, 0.86), at(3.6, 0.82), at(1.9, 0.83), at(1.0, 0.78), at(0.3, 0.73), at(-0.35, 0.62), at(-0.6, 0.38), at(-0.38, 0.13)], { paint: skin(0.08), shade: { dx: 0.12, dy: 0.12, soft: 0.6, alpha: 0.45 }, step: 0.14, fill: 0.26, depth: 1.6, line: 0.8, hatch: Hatch.slope, follow: soft });
  const eye = at(6, 0.35) as [number, number], bare = (x: number, y: number) => ((x - eye[0] - 0.1) / 1.5) ** 2 + ((y - eye[1] - 0.05) / 0.95) ** 2 < 1;
  coat(head, h, 3.2, 10.6, (u, k) => { const [x, y] = at(u, k); return k < 0.8 && !bare(x, y) && (u > 4.8 || h() < (u - 2.8) / 2.4); }, 1.15, 0.3, 0.26, 0.62);
  // The muzzle is worn: only short hair, lying close.
  for (let i = 0; i < 420; i++) { const u = 0.5 + 5.2 * h(), k = 0.04 + 0.86 * h(), [x, y] = at(u, k); if (bare(x, y) || (u < 2 && k < 0.6)) continue; lock(head, h, x, y, 0.22 + 0.09 * u * h(), 0.014 + 0.012 * h(), { off: h() < 0.55 ? 0.2 : -0.2, line: 0 }); }
  // Short hair breaks the outline, longer and closer until it is the mane.
  for (let i = 0; i < 90; i++) { const u = 0.7 + 7.6 * (i + h()) / 90, x = X(u), len = 0.16 + 0.07 * u * (0.5 + h()), y = top(x) + 0.03; head.strip([[x, y], [x + len * 0.5, lerp(y, top(x + len) - 0.12, 0.62)], [x + len, top(x + len) - 0.1 - 0.02 * u * h()]], (t) => (0.012 + 0.003 * u) * (1 - t) + 0.004, { paint: skin(-0.3 + 0.5 * h()), shade: null, step: len / 4, line: 0 }); }
  return finish();

  function finish(): Mover[] {
    face(head, h);
    const [ball, lid, brow] = look(rng(5)), pivot = { x: X(17), y: base };
    const still = { how: 'breath', amount: 0, pivot: { x: eye[0], y: eye[1] }, par: 1 } as const;
    return [
      { paper: torso, how: 'breath', pivot, amount: 0.024, par: 1, thick: 0.08, push: true, tone: TONE },
      { paper: head, ...still, thick: 0.08, push: true, tone: TONE },
      { paper: nostril(), how: 'nose', pivot: { x: X(0.85), y: Y(0.85, 0.36) }, amount: 0.3, par: 1, thick: 0.05, tone: TONE },
      { paper: ball, ...still, thick: 0.03, tone: [0.08, 0.92] },
      { paper: lid, how: 'lid', pivot: { x: eye[0], y: eye[1] - 0.7 }, par: 1, thick: 0.06, tone: TONE },
      { paper: brow, ...still, thick: 0.08, tone: TONE },
      ...breath(),
    ];
  }

  /** One nostril under a soft fold. It widens for every breath. */
  function nostril(): LayerBuilder {
    const l = new LayerBuilder(0.6);
    l.strip([at(0.22, 0.52), at(0.28, 0.4), at(0.66, 0.3), at(1.1, 0.27), at(1.5, 0.32)], (t) => 0.17 * Math.min(1, 0.01 + t * 5) ** 0.55 * (1 - t) ** 0.7 + 0.008, { paint: '#1B2036', mat: Mat.sheet, line: 0, shade: null, step: 0.08 });
    l.strip([at(0.0, 0.46), at(0.14, 0.31), at(0.6, 0.215), at(1.15, 0.195), at(1.55, 0.27)], (t) => 0.06 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: skin(0.28), mat: Mat.brush, shade: null, step: 0.12 });
    return l;
  }
  function face(l: LayerBuilder, q: Rng): void {
    crease(l, [at(1.72, 0.24), at(1.86, 0.36), at(1.72, 0.47)], 0.028);
    // The long upper lip hangs over the mouth, which runs back and down under the cheek.
    crease(l, [at(0.1, 0.72), at(0.9, 0.665), at(2, 0.62), at(3.2, 0.63), at(4.3, 0.68), at(5.1, 0.76), at(5.5, 0.85)], 0.085, 0.3);
    for (const [u, k, v] of [[1.2, 0.5, 0.7], [4.7, 0.56, 0.9], [5.4, 0.57, 0.7]] as const) crease(l, [at(u, k), at(u + 0.25 * v, k + 0.07), at(u + 0.3 * v, k + 0.14)], 0.028);
    for (const [u, k, len, c] of [[2.6, 0.1, 0.24, 0.3], [3.1, 0.07, 0.3, 0.36], [3.7, 0.09, 0.2, 0.36]] as const) crease(l, [at(u, k), at(u + c * 0.7, k + len * 0.45), at(u + c * 0.6, k + len)], 0.024);
    // Whiskers, that move when it breathes.
    for (let i = 0; i < 9; i++) { const u = 1.5 + q() * 2, k = 0.56 + q() * 0.12, [x, y] = at(u, k), len = 1.6 + q() * 1.8, a = 0.5 + q() * 0.6; l.strip([[x, y], [x - len * 0.35, y + len * 0.1 * a], [x - len * 0.75, y + len * 0.42 * a], [x - len, y + len * 0.95 * a]], (t) => 0.016 * (1 - t) + 0.004, { paint: i % 3 ? '#C9C0A0' : '#EFE5C2', shade: null, step: len / 7, line: 0, bend: { x, y: y + len, height: len * 3, flex: 0.1, wilt: 0 } }); }
    // The ear hangs over the neck.
    const ear: Pt[] = [at(8.9, 0.1), at(9.8, 0.05), at(11.2, 0.13), at(12.6, 0.3), at(13.6, 0.5), at(13.9, 0.66), at(13.2, 0.7), at(12, 0.62), at(10.6, 0.47), at(9.4, 0.3)];
    l.sheet(ear, { paint: skin(0.16), shade: { dx: 0.14, dy: 0.2, soft: 0.6, alpha: 0.5 }, step: 0.14, fill: 0.35, depth: 1.1, line: 0.6, hatch: Hatch.slope, follow: soft });
    for (let i = 0; i < 620; i++) { const t = q() * 1.05 - 0.05, v = q(), a = at(8.8 + 5 * t, 0.06 + 0.46 * t - 0.11 * Math.sin(3.1 * Math.max(t, 0))), b = at(9 + 4.3 * t, 0.3 + 0.39 * t + 0.05 * Math.sin(3.1 * Math.max(t, 0))); lock(l, q, lerp(a[0], b[0], v), lerp(a[1], b[1], v), 0.45 + q() * (0.4 + 0.9 * t), 0.018 + 0.045 * q(), { off: 0.12 - 0.16 * v + (q() - 0.5) * 0.36, shade: i % 4 ? null : HAIR }); }
    // The mane stands up a little where the neck begins, and hides that the head lies still while the back goes up and down.
    for (let i = 0; i < 56; i++) { const u = 7 + 3.6 * q(), x = X(u), len = 0.9 + 1.1 * q(), y = top(x) + 0.16 + 0.4 * q(), up = 0.05 + 0.24 * q() * q(); l.strip([[x, y], [x + len * 0.5, lerp(y, top(x + len) - up, 0.7)], [x + len, top(x + len) - up]], (t) => (0.022 + 0.035 * (i % 3)) * Math.min(1, 0.2 + t * 3) * (1 - t) ** 0.8 + 0.005, { paint: skin(0.4 * (q() - 0.6)), shade: i % 3 ? null : HAIR, step: len / 5, line: 0.2 }); }
  }

  /** Its breath: air and leaves drawn down the slope into the nose and pushed out again, as far as it can be felt. Then the snort, all at once. */
  function breath(): Mover[] {
    const [inn, out, snort, before] = [0, 1, 2, 3].map(() => new LayerBuilder()) as [LayerBuilder, LayerBuilder, LayerBuilder, LayerBuilder], leaves = new LayerBuilder(0.5), q = rng(31), nx = X(0.1), ny = Y(0.2, 0.42), CHALK = '#FFFDF4', dry = ['#C79A54', '#A9B064', '#8E6F56', '#DCC58A'];
    const over = (x: number, y: number, off = 0.4): Pt => [x, Math.min(y, top(x) - off)];
    // In: from far up the slope, straight and narrower all the way.
    for (let i = 0; i < 21; i++) {
      const leaf = i > 11, high = 0.4 + 4.6 * ((i * 0.618) % 1), far = s.reach + 1 + q();
      const way = Array.from({ length: 9 }, (_, k): Pt => { const t = k / 8, d = far * (1 - t) ** 1.25, x = nx - d; return [x, lerp(ny, Math.min(top(x), 0.2) - high * (0.5 + 0.5 * smooth(0, s.reach * 0.7, d)), smooth(0, 3.4, d))]; });
      if (leaf) (i % 4 ? inn : before).stream(way, 0.15 + 0.06 * q(), 4.4, (i * 0.382) % 1, dry[i % 4]!, Air.leaf); else inn.stream(way, (t) => 0.7 - 0.58 * t ** 1.5, 4.4, (i * 0.382) % 1, CHALK, Air.in);
    }
    // Out: wider all the way, and at the end it curls up and is gone.
    for (let i = 0; i < 18; i++) {
      const leaf = i > 11, u = (i * 0.618 + 0.2) % 1, a = 0.30 + 0.95 * u, len = 7.6 - 2.6 * u + q(), end: Pt = over(nx - Math.cos(a) * len, ny - Math.sin(a) * len), way: Pt[] = [[nx, ny], ...[0.22, 0.4, 0.58, 0.8].map((t) => over(nx - Math.cos(a) * len * t, ny - Math.sin(a) * len * t ** 1.4))], m = way[1]!;
      way.splice(1, 0, [lerp(nx, m[0], 0.42), lerp(ny, m[1], 0.6)]);
      if (leaf) { out.stream([...way, end], 0.15 + 0.06 * q(), 4.4, (i * 0.382) % 1, dry[i % 4]!, Air.leaf); continue; }
      const R = 0.75 + 0.5 * q(), b = a + 0.25, c: Pt = [end[0] + Math.sin(b) * R, end[1] - Math.cos(b) * R];
      for (let k = 0; k <= 6; k++) { const g = Math.PI / 2 + b + k * 0.72, e = R * (1 - 0.09 * k); way.push([c[0] + Math.cos(g) * e, c[1] + Math.sin(g) * e]); }
      out.stream(way, (t) => 0.12 + 0.6 * smooth(0, 0.6, t), 6.5, (i * 0.382) % 1, CHALK, Air.out);
    }
    // The snort: all of it at once along the ground and up, a little back over its own forehead.
    for (let i = 0; i < 24; i++) {
      const leaf = i % 3 === 1, u = ((i * 0.618) % 1), back = i % 6 === 5, a = back ? 1.75 + 0.5 * u : 0.1 + 1.15 * u, len = (back ? 6 : 8) + 4 * q(), dx = -Math.cos(a), dy = -Math.sin(a), k0 = 0.8 + 0.6 * q();
      const way = Array.from({ length: 7 }, (_, k): Pt => { const t = k / 6, x = nx - 0.2 + dx * len * t + (back ? 3.4 * t * t : 0); return [x, Math.min(ny + dy * len * t - 0.5 * Math.sin(Math.PI * t) + 1.4 * t * t * (back ? 0 : 1), top(x) - 0.3)]; });
      if (leaf) snort.stream(way, 0.13 + 0.06 * q(), len * 1.25, -0.2 * q(), dry[i % 4]!, Air.leaf); else snort.stream(way, (t) => 0.14 + k0 * t ** 0.8, len * 1.4, 0.26 + 0.2 * q(), CHALK, Air.snort);
    }
    for (let i = 0; i < 22; i++) {
      const d = 0.5 + q() * 4.6, x = nx - d, y = top(x) - 0.04 - (i % 3 ? 0.1 : 0.5 * d) * q(), a = q() * 6, z = 0.3 + 0.26 * q();
      leaves.strip([[x, y], [x + Math.cos(a) * z * 0.5, y + Math.sin(a) * z * 0.3 - 0.06], [x + Math.cos(a) * z, y + Math.sin(a) * z * 0.5]], (t) => 0.095 * Math.sin(Math.PI * clamp(0.05 + 0.93 * t, 0, 1)) ** 0.8 + 0.004, { paint: dry[i % 4]!, shade: HAIR, step: 0.06 });
    }
    const pivot = { x: nx, y: top(x0 - 2) }, tone: [number, number] = [0.3, 1];
    return [{ paper: leaves, how: 'nose', pivot, amount: -0.26, par: 1, thick: 0.05 }, ...([[inn, 1], [out, -1]] as const).map(([paper, amount]): Mover => ({ paper, how: 'sniff', pivot, amount, par: 1, thick: 0.05, tone })), { paper: snort, how: 'snort', pivot, par: 1, thick: 0.05, tone }, { paper: before, how: 'sniff', pivot, par: 1, thick: 0.05, tone, front: true }];
  }

  /** The eye, the lid that lies over it, and the brow over both. */
  function look(q: Rng): [LayerBuilder, LayerBuilder, LayerBuilder] {
    const [cx, cy] = eye, W = 1.12, tilt = -0.08, ball = new LayerBuilder(0.3), lid = new LayerBuilder(0.6), brow = new LayerBuilder(0.5);
    const up = (v: number) => -0.62 * Math.max(0, 1 - Math.abs(v) ** 2.2) ** 0.8, low = (v: number) => 0.52 * Math.max(0, 1 - Math.abs(v) ** 2) ** 0.8;
    const put = (v: number, y: number, c?: 1): Pt => [cx + v * W, cy + y + tilt * v, c];
    const almond = (g = 0): Pt[] => [put(-1 - g, 0.06, 1), ...[-0.8, -0.45, 0, 0.45, 0.8].map((v) => put(v * (1 + g), up(v) - g)), put(1 + g, 0, 1), ...[0.75, 0.35, -0.1, -0.5, -0.8].map((v) => put(v * (1 + g), low(v) + g))];
    ball.sheet(almond(0.07), { paint: skin(-0.4), shade: null, step: 0.07, depth: 0.24, line: 0 });
    ball.sheet(almond(), { paint: (x) => mix3(hex('#4A4238'), hex('#12161F'), smooth(W, W * 0.6, Math.abs(x - cx))), mat: Mat.ink, shade: null, step: 0.06, depth: 0.24 });
    // It looks at whoever comes: a little down and towards the path.
    const ix = cx - 0.12, iy = cy - 0.02, R = 0.66, ring = (k: number, n = 26): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * 6.2832, x = ix + Math.cos(a) * R * k, v = (x - cx) / W, c = cy + tilt * v; return [x, clamp(iy + Math.sin(a) * R * k, c + up(v) + 0.03, c + low(v) - 0.03)]; });
    ball.sheet(ring(1), { paint: (x, y) => { const d = Math.hypot(x - ix, y - iy) / R; return mix3(mix3(hex('#FFDC8C'), AMBER, smooth(0.35, 0.65, d)), hex('#4A2A10'), smooth(0.66, 1, d) * 0.9 + 0.35 * clamp((iy - y) / R, 0, 1)); }, mat: Mat.ink, shade: null, step: 0.05, fill: 0.08, depth: 0.55 });
    for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832 + q() * 0.1, a0 = R * 0.54, a1 = R * (0.72 + 0.2 * q()), p = (k: number): Pt => { const x = ix + Math.cos(a) * k, v = (x - cx) / W; return [x, clamp(iy + Math.sin(a) * k, cy + tilt * v + up(v) + 0.05, cy + tilt * v + low(v) - 0.05)]; }; ball.strip([p(a0), p((a0 + a1) / 2), p(a1)], (t) => 0.014 * (1 - t) + 0.003, { paint: i % 2 ? '#FFEDB4' : '#7A4414', mat: Mat.ink, shade: null, step: 0.06 }); }
    ball.sheet(ring(0.56), { paint: '#0B0E18', mat: Mat.ink, shade: null, step: 0.05, depth: 0.1 });
    // In it stand the gaps between the trunks.
    for (const [dx, y0, y1, w] of [[-0.27, -0.4, 0.0, 0.055], [-0.12, -0.44, -0.12, 0.03], [0.0, -0.42, -0.22, 0.02]] as const) ball.strip([[ix + dx, iy + y0], [ix + dx - 0.02, iy + (y0 + y1) / 2], [ix + dx, iy + y1]], (t) => w * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) ** 0.5, { paint: '#FFFBEA', mat: Mat.ink, shade: null, step: 0.05 });
    ball.strip([put(-0.7, low(-0.7) - 0.05), put(-0.2, low(-0.2) - 0.05), put(0.35, low(0.35) - 0.05), put(0.75, low(0.75) - 0.04)], () => 0.018, { paint: '#DCE2EE', mat: Mat.ink, shade: null, step: 0.08 });
    // The lid: heavy, paler than the rest, with the line where it is shut.
    const edge = (v: number, d = 0) => put(v, low(v) + d);
    lid.sheet([put(-1.1, 0.06, 1), ...[-0.8, -0.45, 0, 0.45, 0.8].map((v) => put(v * 1.08, up(v) - 0.1)), put(1.1, 0, 1), ...[0.8, 0.4, 0, -0.4, -0.8].map((v) => edge(v * 1.06, 0.05))], { paint: (x, y) => ramp(clamp(0.74 - 0.34 * ((x - cx) / W + 0.3) ** 2 - 0.5 * ((y - cy + 0.12) / 0.7) ** 2, 0.25, 0.8)), shade: null, step: 0.07, fill: 0.16, depth: 0.55, line: 0.12 });
    for (const [d, w] of [[0.3, 0.02], [0.52, 0.016]] as const) lid.strip([-0.85, -0.4, 0.1, 0.55, 0.88].map((v) => put(v, lerp(low(v), up(v), d))), (t) => w * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: skin(-0.25), mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
    lid.strip([-1.12, -0.7, -0.2, 0.35, 0.8, 1.12].map((v) => (Math.abs(v) > 1 ? put(v, 0.05) : edge(v, 0.03))), (t) => 0.055 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) ** 0.6, { paint: '#1B2138', mat: Mat.sheet, line: 0, shade: null, step: 0.08 });
    for (let i = 0; i < 16; i++) { const v = -1.0 + (i / 15) * 1.8 + (q() - 0.5) * 0.14, [x, y] = edge(v, 0.03), len = 0.18 + 0.34 * q(), a = -0.9 + 0.5 * v; lid.strip([[x, y], [x + a * len * 0.35, y + len * 0.6], [x + a * len, y + len * 0.85]], (t) => 0.034 * (1 - t) + 0.004, { paint: i % 3 ? '#2A2F48' : '#4A4C62', mat: Mat.sheet, line: 0, shade: null, step: 0.1 }); }
    // Brow: a fold with long hair in it, and a crease below the eye.
    brow.sheet([put(-1.35, 0.1, 1), put(-1.0, -0.42), put(-0.4, -0.78), put(0.3, -0.88), put(0.95, -0.7), put(1.5, -0.2, 1), put(0.95, -0.4), put(0.3, -0.6), put(-0.35, -0.55), put(-0.9, -0.26)], { paint: skin(0.06), shade: { dx: 0.03, dy: 0.1, soft: 0.2, alpha: 0.42 }, step: 0.07, depth: 0.24, line: 0.15 });
    for (let i = 0; i < 26; i++) { const v = -0.9 + (i / 25) * 2.2, [x, y] = put(v, -0.78 + 0.32 * Math.abs(v - 0.2) ** 1.6), len = 0.5 + 0.6 * q(); brow.strip([[x, y], [x + len * 0.45, y - 0.1 + 0.08 * q()], [x + len, y - 0.08 + 0.2 * q()]], (t) => 0.036 * (1 - t) ** 0.7 + 0.004, { paint: skin(0.24 * q()), shade: i % 3 ? null : HAIR, line: 0.2, step: 0.12 }); }
    crease(brow, [put(-0.85, 0.62), put(-0.3, 0.9), put(0.35, 0.92), put(0.95, 0.68)], 0.032); crease(brow, [put(-0.5, 1.02), put(0.05, 1.16), put(0.6, 1.08)], 0.022);
    return [ball, lid, brow];
  }
}

import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, Sketch, type Drawn } from '../sketch';

type V3 = readonly [x: number, y: number, z: number];

/** A pond skater at rest on the skin of the water. Every foot presses a dent in it, and on the sand below the dents are larger than the animal. About 54 x 44 units. */
export function strider(): Drawn {
  const s = new Sketch(151), turn = 0.2, c = Math.cos(turn), n = Math.sin(turn), FLAT = 0.44;
  /** Seen from above and a little from the side. x forwards, y towards us, z up from the film. */
  const at = ([x, y, z]: V3): XY => [26.5 + x * c - y * n, 15.6 + (x * n + y * c) * FLAT - z * 0.9];
  /** The light falls through the film and a hand's breadth of water. */
  const below = ([x, y, z]: V3): XY => { const [u, v] = at([x + z * 0.35, y + z * 0.2, 0]); return [u + 3.6, v + 17.4]; };
  // foot: where the shin meets the water; toe: the last joint lies along it.
  type Leg = { hip: V3; knee: V3; heel: V3; toe: V3; w: number; near: boolean };
  const legs: Leg[] = [
    { hip: [-1.2, -1.0, 3.5], knee: [-9.0, -7.4, 6.6], heel: [-16.0, -13.2, 0.3], toe: [-18.6, -15.0, 0], w: 0.46, near: false },
    { hip: [0.6, -1.1, 3.4], knee: [4.6, -9.6, 6.9], heel: [8.0, -17.2, 0.3], toe: [9.0, -20.0, 0], w: 0.48, near: false },
    { hip: [4.6, -0.8, 3.3], knee: [7.0, -2.9, 4.1], heel: [8.9, -3.4, 0.4], toe: [10.3, -3.3, 0], w: 0.46, near: false },
    { hip: [-1.2, 1.0, 3.5], knee: [-9.6, 7.6, 6.8], heel: [-16.6, 12.6, 0.3], toe: [-19.2, 14.0, 0], w: 0.50, near: true },
    { hip: [0.6, 1.1, 3.4], knee: [5.6, 9.8, 7.0], heel: [9.4, 17.6, 0.3], toe: [10.5, 20.4, 0], w: 0.54, near: true },
    { hip: [4.6, 0.8, 3.3], knee: [7.8, 3.1, 4.2], heel: [9.6, 3.0, 0.4], toe: [11.0, 2.7, 0], w: 0.50, near: true },
  ];
  const ring = ([x, y]: XY, rx: number, ry: number, tilt = 0, k = 24): XY[] => Array.from({ length: k }, (_, i): XY => { const a = i / k * 6.283, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]; });

  // ---- the floor: grains, a few pebbles, and the shadow ----
  const spots = legs.map((l, i) => { const m: V3 = [(l.heel[0] + l.toe[0]) / 2, (l.heel[1] + l.toe[1]) / 2, 0], a = below(l.heel), b = below(l.toe), fore = i % 3 === 2; return { c: below(m), tilt: Math.atan2(b[1] - a[1], b[0] - a[0]), rx: fore ? 1.5 : 2.7, ry: fore ? 0.95 : 1.5 }; });
  const dark = spots.map((p) => ring(p.c, p.rx, p.ry, p.tilt)), halo = spots.map((p) => ring(p.c, p.rx + 0.75, p.ry + 0.62, p.tilt));
  const floor: XY[] = curve([[2, 27.4], [10, 21.6], [25, 20.0], [40, 18.6], [52, 21.6], [56.4, 30], [54.6, 39], [46, 44.6], [32, 46.4], [16, 45], [4.6, 40.6], [0.6, 34]], true);
  const stones = ([[24.6, 40.6, 1.6, 0.9], [20.6, 42.6, 1.0, 0.55], [50.8, 36.6, 1.8, 1.0], [15.8, 26.6, 1.2, 0.6], [9.4, 39.6, 1.9, 1.1], [12.6, 40.6, 1.2, 0.7], [47.6, 38.6, 2.2, 1.2], [44.4, 40.4, 1.1, 0.65], [50.4, 30.0, 1.3, 0.7], [6.2, 30.2, 1.3, 0.7], [27.4, 41.4, 1.0, 0.55]] as const).filter(([x, y]) => spots.every((p) => Math.hypot(p.c[0] - x, p.c[1] - y) > 5)).map(([x, y, a, b]) => {
    const q = s.form([[x - a, y + b * 0.3], [x - a * 0.7, y - b * 0.7], [x + a * 0.1, y - b], [x + a * 0.8, y - b * 0.6], [x + a, y + b * 0.35], [x + a * 0.4, y + b * 0.8], [x - a * 0.5, y + b * 0.8]], { base: 0.02, weight: 0.3, search: false });
    return s.hatch(q, { angle: 0.1, gap: 0.24, p: 0, tone: (px, py) => (py - y + (px - x) * 0.4) / b }), q;
  });
  s.pelt(floor, { gap: 0.95, len: 0.28, flow: (x) => x * 3, p: 0.04, tone: (x, y) => (halo.some((h) => inside(h, x, y)) ? 0 : 0.42) });
  const shade: XY[][] = legs.map((l) => { const a = below(l.hip), b = below(l.knee), d = below(l.heel), p = curve([a, b, d], false, 0.5), w = 0.30; return [...p.map(([x, y]): XY => [x, y - w]), ...p.slice().reverse().map(([x, y]): XY => [x, y + w])]; });
  const trunk = [[-9.2, 0.2], [-8.0, 0.9], [-4, 1.3], [0, 1.4], [3.6, 1.15], [5.6, 0.8], [7.0, 0.7]] as const, cast = curve([...trunk.map(([x, w]) => below([x, -w * 1.25, 3.4])), ...trunk.slice().reverse().map(([x, w]) => below([x, w * 1.25, 3.4]))], true);
  for (const [i, q] of dark.entries()) { s.hatch(curve(q, true), { angle: 0.12, gap: 0.24, p: 0.04 }); s.line(halo[i]!.slice(1, 12), [0, 0.04, 0], { ink: 'graphite' }); }
  s.hatch(cast, { angle: 0.12, gap: 0.26, p: 0.03 });

  // ---- the film ----
  const wave = (x: number, y: number, w: number, p: number) => s.line(Array.from({ length: 9 }, (_, i): XY => { const u = i / 8; return [x + w * u, y + 0.5 * u * (1 - u) * 4 * 0.5 - 0.16 * Math.sin(i * 1.3 + x)]; }), [0, p, 0.02, p * 0.7, 0]);
  for (const [x, y, w, p] of [[0.5, 9.4, 7, 0.08], [3.4, 15.2, 6, 0.1], [13.5, 19.6, 9, 0.1], [45.4, 15.4, 8, 0.1], [30.0, 6.0, 8, 0.05], [21.6, 23.4, 9, 0.08], [47.0, 21.0, 7, 0.09], [34.0, 20.8, 6, 0.06], [-0.6, 20.8, 6, 0.06]] as const) wave(x, y, w, p);
  const dents = legs.map((l, i) => {
    const a = at(l.heel), b = at(l.toe), m: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.12], tilt = Math.atan2(b[1] - a[1], b[0] - a[0]), fore = i % 3 === 2, rx = (fore ? 1.35 : 2.5) + Math.abs(Math.cos(tilt)) * 0.3, ry = (fore ? 0.7 : 1.0) + Math.abs(Math.sin(tilt)) * 0.55;
    const rim = curve(ring(m, rx, ry, tilt), true), pit = curve(ring([m[0], m[1] + 0.06], rx * 0.62, ry * 0.55, tilt), true);
    // The near wall of the dent is the one in shade: light comes over our left shoulder.
    s.edge(rim, -1, { raw: true, base: 0.03, weight: 0.22, search: false });
    s.hatch(rim, { angle: tilt + 0.1, gap: 0.2, p: 0.02, tone: (x, y) => (inside(pit, x, y) ? 0.15 : Math.max(0, (m[1] - y) / ry * 0.8 + (m[0] - x) / rx * 0.5)) });
    for (const k of fore ? [1.5] : [1.38, 1.85]) s.line(curve(ring(m, rx * k, ry * k, tilt), false).slice(4, 46), [0, 0.05, 0.01, 0.05, 0]);
    return { rim, pit, m };
  });

  // ---- the animal ----
  const limb = (l: Leg) => {
    const mix = (a: V3, b: V3, t: number, up = 0): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + up], j = (p: V3, w: number) => [...at(p), w] as const;
    const thigh = s.limb([j(l.hip, l.w * 1.35), j(mix(l.hip, l.knee, 0.35, 0.5), l.w * 1.15), j(mix(l.hip, l.knee, 0.72, 0.5), l.w * 0.9), j(l.knee, l.w * 0.8)], { weight: 0.4, base: 0.14 }).shape;
    const shin = s.limb([j(l.knee, l.w * 0.74), j(mix(l.knee, l.heel, 0.5, 0.35), l.w * 0.55), j(l.heel, l.w * 0.44), j(mix(l.heel, l.toe, 0.5), l.w * 0.40), j(l.toe, l.w * 0.14)], { weight: 0.4, base: 0.14 }).shape;
    // Hair too fine to get wet, close to the foot.
    const p = curve([at(mix(l.knee, l.heel, 0.62)), at(l.heel), at(l.toe)], false, 0.42);
    p.forEach(([x, y], i) => { if (i % 2 === 0) for (const k of [-1, 1]) s.line([[x, y], [x + 0.2, y + k * 0.34], [x + 0.42, y + k * 0.5]], [0.08, 0.02, 0]); });
    const [kx, ky] = at(l.knee); s.line([[kx - l.w, ky + 0.1], [kx, ky + 0.35], [kx + l.w, ky + 0.1]], 0.2);
    return [thigh, shin];
  };
  const far = legs.filter((l) => !l.near).flatMap(limb);
  const back: [number, number, number][] = [[-9.6, 0.25, 4.3], [-8.6, 0.85, 4.2], [-5, 1.25, 4.1], [-1.5, 1.45, 4.2], [1.2, 1.45, 4.3], [3.8, 1.2, 4.3], [5.0, 0.95, 4.2], [5.8, 0.9, 4.1], [6.9, 0.85, 4.0], [7.8, 0.35, 3.8]];
  // Seen so far from the side, it is the height of the body that shows: back above, silvery belly below.
  const top = back.map(([x, w, z]) => at([x, -0.7, z + 0.45 + w * 0.35])), belly = back.map(([x, w, z]) => at([x, 0.7, z - 1.6 * w - 0.25]));
  const body = curve([...top, ...belly.slice().reverse()], true);
  s.over(body); s.edge(top, -1, { base: 0.16, weight: 0.3, search: false }); s.edge(belly.slice().reverse(), -1, { base: 0.18, weight: 0.5, search: false });
  const side = (x: number, k: number): XY => { const i = Math.min(back.length - 2, Math.max(0, back.findIndex((b) => b[0] > x) - 1)), a = back[i]!, b = back[i + 1]!, t = (x - a[0]) / (b[0] - a[0]), m = (p: readonly XY[]): XY => [p[i]![0] + (p[i + 1]![0] - p[i]![0]) * t, p[i]![1] + (p[i + 1]![1] - p[i]![1]) * t], u = m(top), v = m(belly); return [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]; };
  // Wing cases to the tip, the long shield over the chest, the rim of the abdomen with its joints.
  const upper = curve([...top, ...back.slice().reverse().map(([x]) => side(Math.max(-9.5, Math.min(7.7, x)), 0.56))], true), wing = curve([side(-9.3, 0.25), side(-6, 0.04), side(-1.5, 0.02), side(1.0, 0.06), side(0.4, 0.44), side(-3.0, 0.52), side(-7.0, 0.5)], true), shield = curve([side(-1.2, 0.20), side(1.0, 0.02), side(4.6, 0.02), side(5.3, 0.3), side(4.2, 0.56), side(1.6, 0.56)], true);
  s.edge(wing, -1, { raw: true, base: 0.08, weight: 0.2, search: false }); s.over(shield); s.edge(shield, -1, { raw: true, base: 0.1, weight: 0.3, search: false });
  for (const k of [0.16, 0.32]) s.line([side(0.6, k), side(-3.5, k + 0.02), side(-8.0, k + 0.02)], [0.1, 0.12, 0]);
  s.line([side(5.0, 0.18), side(2.0, 0.2), side(-0.8, 0.22)], [0.02, 0.14, 0]);
  for (const x of [-8.2, -6.9, -5.6, -4.3, -3.0, -1.7]) s.line([side(x, 0.52), side(x - 0.1, 0.72), side(x + 0.12, 0.98)], [0.1, 0.16, 0.04]);
  s.line([side(-8.8, 0.66), side(-4, 0.66), side(0, 0.64), side(4.4, 0.62)], [0, 0.1, 0.1, 0]);
  s.hatch(wing, { angle: turn * 0.5 + 0.05, gap: 0.19, p: 0.08 }); s.hatch(shield, { angle: 1.1, gap: 0.19, p: 0.05, bow: 0.2, tone: (x, y) => (inside(shield, x - 0.5, y - 0.6) ? 0.95 : 0.2) });
  s.pelt(body, { gap: 0.34, len: 0.4, flow: () => 0.3, p: 0.04, tone: (x, y) => (inside(wing, x, y) || inside(shield, x, y) ? 0 : 0.45) });
  const { skull, eyes } = head(s, side, at);
  const near = legs.filter((l) => l.near).flatMap(limb);

  const dry = [body, skull, ...far, ...near];
  const wet = [...halo, ...stones];
  s.glaze({ shapes: [floor], bare: wet, tint: TINT.sand, load: 0.55, wet: 1, loose: 1.3 });
  s.glaze({ shapes: [curve([[4, 34], [14, 31.4], [30, 34], [44, 29], [54, 32], [51, 40], [38, 45], [20, 44.4], [7, 40.4]], true)], bare: wet, tint: TINT.sienna, load: 0.32, wet: 1, loose: 1.3 });
  s.glaze({ shapes: stones, tint: TINT.slate, load: 0.6, open: 0.3, loose: 0.2 });
  s.glaze({ shapes: shade, bare: dark, tint: TINT.dusk, load: 0.5, wet: 0.9, loose: 0.3 }).glaze({ shapes: [cast], tint: TINT.dusk, load: 1.0, wet: 0.8, loose: 0.3 }).glaze({ shapes: dark, tint: TINT.dusk, load: 1.3, wet: 0.35, loose: 0.12 });
  // One pool of water over sand, shadow and all: deep and blue at the back, nearly clear in front.
  const film = (y0: number, y1: number): XY[] => curve(([[-1, 0.5], [4, 0.2], [17, 0.06], [34, 0], [48, 0.07], [56, 0.24], [57.6, 0.5], [55, 0.78], [46, 0.94], [31, 1], [15, 0.95], [3, 0.8]] as const).map(([x, k]): XY => [x, y0 + (y1 - y0) * k]), true), gleam = (x: number, y: number, w: number, h: number): XY[] => curve([[x, y], [x + w * 0.3, y - h], [x + w, y - h * 0.3], [x + w * 0.7, y + h * 0.7]], true);
  const open = [gleam(2, 9.2, 9, 0.7), gleam(21, 3.6, 10, 0.5), gleam(40, 20.6, 10, 0.6), gleam(13, 22.8, 9, 0.5), gleam(45.6, 11.6, 7, 0.5), ...dents.map((d) => d.pit), ...dry];
  s.glaze({ shapes: [film(0.5, 46.4)], bare: open, tint: TINT.sea, load: 0.36, wet: 0.9, loose: 1.3 });
  s.glaze({ shapes: [film(1.6, 31)], bare: open, tint: TINT.sea, load: 0.44, wet: 1, loose: 1.4 }).glaze({ shapes: [film(2.4, 17)], bare: open, tint: TINT.slate, load: 0.36, wet: 1, loose: 1.4 });
  s.glaze({ shapes: dents.map((d) => d.rim), bare: [...dents.map((d) => d.pit), ...dry], tint: TINT.slate, load: 0.9, wet: 0.4, loose: 0.1 });
  s.glaze({ shapes: [body, skull], tint: TINT.mist, load: 0.6, loose: 0.1 }).glaze({ shapes: [upper, skull], bare: eyes, tint: TINT.umber, load: 1.2, open: 0.2, loose: 0.1, wet: 0.5 }).glaze({ shapes: [wing], bare: [shield], tint: TINT.sienna, load: 0.5, loose: 0.1, wet: 0.7 }).glaze({ shapes: [body, skull], tint: TINT.dusk, deep: 0.6, load: 0.9, loose: 0.1, wet: 0.5 });
  s.glaze({ shapes: [...far, ...near], tint: TINT.umber, load: 1.3, loose: 0.1, wet: 0.2 }).glaze({ shapes: eyes, tint: TINT.umber, load: 1.7, loose: 0, wet: 0.2, open: 0.3 });
  return s.done();
}

/** Two round eyes wider than the head itself, a beak folded under, feelers in four joints. */
function head(s: Sketch, side: (x: number, k: number) => XY, at: (p: V3) => XY): { skull: XY[]; eyes: XY[][] } {
  for (const k of [-1, 1]) {
    const q = [at([7.4, 0.5 * k, 4.3]), at([10.0, 1.7 * k, 5.9]), at([11.8, 2.2 * k, 5.4]), at([13.4, 2.5 * k, 4.9]), at([15.2, 2.6 * k, 5.1])];
    q.slice(1).forEach((b, i) => { const a = q[i]!; for (const d of [-0.07, 0.07]) s.line([[a[0], a[1] + d], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1 + d], [b[0], b[1] + d]], [0.16, 0.2, 0.24]); });
  }
  s.limb([[...at([7.4, 0.3, 3.5]), 0.3], [...at([7.0, 0.6, 2.5]), 0.24], [...at([5.6, 0.7, 2.2]), 0.1]], { weight: 0.3, base: 0.14 });
  const skull = s.form([side(5.4, -0.02), side(6.6, -0.12), at([8.0, -0.2, 4.35]), at([8.6, 0, 3.9]), at([8.2, 0.4, 3.3]), side(6.4, 1.0), side(5.5, 0.9)], { base: 0.16, weight: 0.4, search: false });
  s.hatch(skull, { angle: 0.6, gap: 0.18, p: 0.05, tone: (_x, y) => (y - skull[0]![1]) / 2 });
  const eyes = ([[6.7, -0.95, 4.35, 0.62], [6.9, 0.85, 3.75, 0.86]] as const).map(([x, y, z, r]) => {
    const [ex, ey] = at([x, y, z]), q = s.form(Array.from({ length: 8 }, (_, i): XY => { const a = i / 8 * 6.283; return [ex + Math.cos(a) * r, ey + Math.sin(a) * r * 1.05]; }), { base: 0.24, weight: 0.4, search: false });
    s.hatch(q, { angle: 0.7, gap: 0.15, p: 0.2, tone: (px, py) => (inside(q, px - 0.32, py - 0.4) ? 1 : 0) });
    return q;
  });
  return { skull, eyes };
}

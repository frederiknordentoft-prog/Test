import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { cells, curve, inside, Sketch, type Drawn } from '../sketch';

/** A calf on its first legs: all knees, feet too far apart, neck stretched for balance. About 40 x 44 units. */
export function giraffe(): Drawn {
  const s = new Sketch(11);
  const farHind = s.limb([[17.4, 27.5, 1.9], [17.6, 30.2, 1.1], [16.0, 33.2, 0.95], [15.7, 34.5, 0.98], [16.6, 36.4, 0.52], [17.4, 39.6, 0.45], [17.9, 41.0, 0.66], [18.4, 42.2, 0.48]], { weight: 0.3 }).shape;
  hoofed(s, farHind, 18.6, 42.2, 0.25);
  const farFore = s.limb([[25.4, 26.5, 1.7], [25.0, 30.0, 0.95], [24.4, 32.8, 0.92], [24.2, 34.0, 1.02], [23.9, 35.4, 0.62], [23.4, 39.4, 0.45], [23.1, 41.0, 0.66], [23.0, 42.3, 0.48]], { weight: 0.3 }).shape;
  hoofed(s, farFore, 23.1, 42.4, 0.0);
  tail(s);
  const body: XY[] = [
    [31.6, 6.3], [30.4, 9.3], [28.6, 13.0], [26.7, 16.2], [24.6, 18.0], [21.6, 18.7], [18.4, 19.9], [15.4, 21.2], [13.4, 22.7], [12.6, 24.9], [13.0, 27.4], [14.6, 29.0],
    [17.0, 28.8], [20.2, 28.6], [23.6, 28.4], [26.6, 27.6], [28.6, 26.0], [29.5, 23.6], [29.6, 21.0], [30.6, 17.8], [32.2, 14.2], [33.6, 11.0], [34.2, 9.4], [33.4, 7.4],
  ];
  const shape = curve(body, true);
  s.over(shape);
  s.edge(body.slice(0, 11), -1); s.edge(body.slice(12, 17), -1, { weight: 0.45 }); s.edge(body.slice(17, 23), -1);
  const hind = s.limb([[15.6, 24.6, 3.0], [14.6, 28.0, 2.1], [12.2, 31.6, 1.12], [11.0, 33.6, 1.0], [10.7, 34.8, 1.04], [11.3, 36.6, 0.58], [12.5, 39.8, 0.46], [13.0, 41.3, 0.70], [13.6, 42.6, 0.50]], { from: [0.24, 0.02] });
  const fore = s.limb([[27.2, 24.6, 2.0], [27.9, 28.0, 1.25], [28.9, 31.8, 0.95], [29.5, 33.6, 1.04], [30.0, 35.0, 1.02], [30.4, 36.4, 0.58], [31.7, 39.8, 0.45], [32.2, 41.2, 0.70], [32.7, 42.5, 0.48]], { from: [0.02, 0.24] });
  shadeLeg(s, hind.shape, 11.5); shadeLeg(s, fore.shape, 30.0);
  hoof(s, 13.6, 42.7, 0.15); hoof(s, 32.7, 42.7, 0.3);
  const spots = coat(s, shape), face = head(s);
  // Shade under the belly, on the far legs, down the throat.
  s.hatch(shape, { angle: -0.95, gap: 0.3, p: 0, bow: 0.4, tone: (x, y) => (inside(hind.shape, x, y) || inside(fore.shape, x, y) ? 0 : 1) * Math.max(0, (y - 25.2) / 4) * (x < 27 ? 1 : 0.6) + (y < 21 ? Math.max(0, (x - 29.0 + (y - 12) * 0.42) / 2.6) : 0) });
  mane(s);
  s.line([[4, 43.6], [9, 43.2], [14, 43.5], [20, 43.3], [27, 43.6], [34, 43.2], [38.5, 43.5]], [0.02, 0.12, 0.03, 0.1, 0.02], { ink: 'graphite' });
  for (const [x, w] of [[13.6, 4], [18.6, 4], [23.2, 4], [32.8, 4.6]] as const) s.hatch(curve([[x - 1, 43.0], [x + w * 0.6, 42.9], [x + w, 43.4], [x + w * 0.4, 44.0], [x - 1, 43.7]], true), { angle: 0.05, gap: 0.24, p: 0.05 });
  const near = [shape, hind.shape, fore.shape, ...face];
  s.glaze({ shapes: [curve([[9, 43.4], [15, 42.9], [26, 43.1], [37, 43.0], [36, 44.1], [22, 44.5], [11, 44.2]], true)], tint: TINT.dusk, load: 0.55, wet: 0.7, loose: 0.8 });
  s.glaze({ shapes: [farHind, farFore], tint: TINT.sand, load: 0.9 }).glaze({ shapes: [farHind, farFore], tint: TINT.dusk, load: 0.5, wet: 0.8 });
  s.glaze({ shapes: near, tint: TINT.sand, open: 1.1, load: 0.85, loose: 0.45 });
  s.glaze({ shapes: spots, bare: face, tint: TINT.sienna, load: 0.85, open: 0.3, loose: 0.2, wet: 0.2 });
  s.glaze({ shapes: [shape], tint: TINT.umber, deep: 2.6, load: 0.75, wet: 0.6 }).glaze({ shapes: [hind.shape, fore.shape, ...face], tint: TINT.umber, deep: 0.8, load: 0.6, wet: 0.5 });
  return s.done();
}

/** A thin core of shadow down the side away from the light, and small marks across the knee. */
function shadeLeg(s: Sketch, shape: XY[], knee: number) {
  s.hatch(shape, { angle: 0.2, gap: 0.3, p: 0, bow: 0.1, tone: (x, y) => (y < 29 ? 0 : inside(shape, x - 0.55, y) && !inside(shape, x + 0.5, y) ? 1 : 0) });
  for (const d of [0, 0.42, 0.85]) s.line([[knee - 0.5, 34.0 + d], [knee, 34.25 + d], [knee + 0.45, 34.0 + d]], 0.03);
}
function hoof(s: Sketch, x: number, y: number, lean: number) {
  const p: XY[] = [[x - 0.62, y - 0.42], [x + 0.40, y - 0.55], [x + 0.62, y - 0.3], [x + 1.12 + lean, y + 0.62], [x + 1.02 + lean, y + 0.7], [x - 0.60, y + 0.7], [x - 0.68, y + 0.62]];
  s.over(curve(p, true, 0.2)); s.blot(p, 0.16); s.line([[x + 0.12, y - 0.4], [x + 0.32, y + 0.7]], 0.3);
}
function hoofed(s: Sketch, shape: XY[], x: number, y: number, lean: number) {
  s.hatch(shape, { angle: 0.25, gap: 0.24, p: 0, bow: 0.1 });
  hoof(s, x, y, lean);
}
function tail(s: Sketch) {
  s.limb([[13.4, 22.8, 0.5], [11.4, 25.0, 0.34], [10.5, 28.0, 0.26], [10.4, 30.4, 0.22]]);
  for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5; s.line([[10.4 + k * 0.3, 30.0], [10.3 + k * 1.3, 32.2], [10.7 + k * 1.0, 34.4 - Math.abs(k) * 1.6]], [0.3, 0.2, 0.02]); }
}

function coat(s: Sketch, shape: XY[]): XY[][] {
  const seeds: XY[] = [
    [31.3, 8.6], [32.6, 10.2], [30.6, 11.3], [32.0, 12.7], [29.6, 13.7], [31.0, 15.4], [28.3, 16.3], [30.0, 18.0], [26.6, 18.6], [28.4, 20.3], [24.2, 20.0], [26.0, 21.6], [28.4, 23.2], [21.4, 20.7], [23.4, 23.0], [26.0, 24.8],
    [18.6, 21.9], [20.6, 24.2], [22.6, 26.1], [16.0, 23.2], [18.0, 25.4], [14.3, 25.6], [15.8, 27.4], [19.2, 27.4], [25.0, 27.0],
  ];
  const rings = cells(seeds, 0.5, 1.75, (x, y) => inside(shape, x, y)).map((c) => curve(c.filter((_, i) => i % 3 === 0), true, 0.25));
  for (const ring of rings) {
    s.edge(ring, -1, { raw: true, weight: 0.1, base: 0.02, search: false, taper: 0.02 });
    s.hatch(ring, { angle: -0.75, gap: 0.19, p: 0.02, wobble: 0.1 });
  }
  return rings;
}

function mane(s: Sketch) {
  const path = curve([[31.2, 5.9], [29.9, 9.0], [28.1, 12.7], [26.2, 15.9], [24.6, 17.8]], false, 0.42);
  path.forEach(([x, y], i) => { const l = 0.75 + 0.35 * Math.sin(i * 1.7); s.line([[x + 0.1, y + 0.1], [x - 0.55 * l, y - 0.30 * l], [x - 0.75 * l, y - 0.95 * l]], [0.22, 0.14, 0.02]); });
}

/** Returns what takes colour: skull and near ear. */
function head(s: Sketch): XY[][] {
  // Far ear and horn first.
  s.form([[33.0, 4.6], [33.7, 2.6], [33.6, 1.7], [33.1, 1.7], [32.6, 2.8], [32.2, 4.6]], { base: 0.1 });
  s.blot([[33.0, 1.7], [33.7, 1.5], [33.7, 2.3], [33.1, 2.4]], 0.2);
  const skull: XY[] = [[31.0, 5.6], [31.6, 4.4], [33.0, 4.1], [34.4, 4.8], [35.8, 6.2], [37.4, 7.6], [38.9, 8.8], [39.6, 9.9], [39.3, 11.0], [38.2, 11.5], [36.9, 11.1], [35.4, 10.4], [33.8, 9.9], [32.2, 9.0], [31.2, 7.4]];
  const shape = s.form(skull);
  s.form([[31.6, 4.9], [31.3, 2.8], [31.0, 1.6], [31.4, 1.0], [32.0, 1.2], [32.3, 2.6], [32.7, 4.5]], { base: 0.12 });
  s.blot([[30.95, 1.7], [31.3, 0.9], [32.0, 1.05], [32.05, 1.9]], 0.22);
  const ear = s.form([[31.3, 5.8], [29.8, 4.4], [28.0, 3.9], [26.9, 4.3], [27.6, 5.5], [29.3, 6.5], [30.9, 6.7]], { base: 0.12 });
  s.line([[30.6, 5.9], [29.2, 5.1], [27.8, 4.6]], [0.1, 0.05]); s.hatch(curve([[30.4, 5.8], [28.6, 4.8], [28.8, 5.7], [30.2, 6.4]], true), { angle: 0.6, gap: 0.24, p: 0.06 });
  // The eye sits high and far back, with a heavy lid and long lashes.
  s.blot([[33.7, 6.5], [34.2, 6.1], [34.9, 6.4], [34.8, 7.0], [34.1, 7.1]], 0.3);
  s.line([[33.2, 6.5], [33.9, 5.8], [34.9, 5.9], [35.4, 6.7]], [0.1, 0.32, 0.2, 0.04]); s.line([[33.5, 7.3], [34.3, 7.55], [35.1, 7.2]], 0.05);
  for (const [a, b] of [[35.2, 6.0], [35.5, 6.3], [35.6, 6.75]] as const) s.line([[a - 0.2, b], [a + 0.4, b - 0.15]], 0.06);
  s.blot([[38.1, 9.2], [38.6, 9.2], [38.8, 9.6], [38.3, 9.6]], 0.12);
  s.line([[39.3, 10.5], [38.2, 10.55], [37.2, 10.2], [36.5, 9.9]], [0.12, 0.2, 0.05]);
  s.hatch(curve([[32.0, 8.2], [33.8, 8.6], [36.0, 10.0], [38.0, 11.1], [36.4, 10.9], [33.4, 9.7]], true), { angle: -0.8, gap: 0.2, p: 0 });
  s.hatch(curve([[33.0, 7.6], [34.5, 7.9], [35.0, 9.4], [33.4, 9.3]], true), { angle: 0.55, gap: 0.21, p: 0 });
  return [shape, ear];
}

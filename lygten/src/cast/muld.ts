// Muld: as big as a heap of earth, blind, walks on its long hands. Where the eyes should be, skin has grown. The ears do the looking.
// Feet of the figure: the floor is y = 0, it looks right, its shoulders are at 1,-6. Hands are put where they are told to be, and arms and fingers follow.
import { clamp, lerp } from '../core/math';
import { hex, INK, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { Mat, mix3, type LayerBuilder, type Paint } from '../paper/builder';
import { outline, type Pt } from '../paper/geom';
import { cut, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const LIT = hex('#C79A7C'), MID = hex('#8A5F55'), DARK = hex('#4A3340'), DEEP = hex('#2A1E2C'), ROSE = hex('#E09A8C'), ROSE2 = hex('#A85A5E'), HAIR = '#3A2833', PALE = '#D9AE8E';
const tone = (k: number): RGB => (k < 0 ? LIT : k < 0.4 ? mix3(LIT, MID, k / 0.4) : k < 0.8 ? mix3(MID, DARK, (k - 0.4) / 0.4) : mix3(DARK, DEEP, clamp((k - 0.8) / 0.4, 0, 1)));
const W = 0.06;
const hair = (l: LayerBuilder, x: number, y: number, a: number, len: number, w: number, paint: string) => l.strip([[x, y], [x + Math.cos(a) * len * 0.5 - Math.sin(a) * len * 0.06, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len + 0.05]], (t) => w * (1 - t) + 0.005, { paint, mat: Mat.sheet, line: 0, shade: null, step: len / 4 });
/** A line that is drawn in the colours of the skin, and so turns to pencil with the rest. */
const crease = (l: LayerBuilder, p: readonly Pt[], w: number, paint: string) => l.strip(p, (t) => w * Math.min(1, 0.35 + 6 * Math.min(t, 1 - t)) * (0.85 + 0.25 * Math.sin(t * 9 + p[0]![0] * 3)), { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.12 });
/** An outline with fur standing out of it where f says so: clumps of every length, lying the way the wind and the earth have combed them. */
function shag(pts: readonly Pt[], step: number, long: number, seed: number, where: (x: number, y: number) => number): Pt[] {
  const c = outline(pts, step * 0.36), r = rng(seed), out: Pt[] = [], n = c.length; let area = 0, wait = 0; for (let i = 0; i < n; i++) { const a = c[i]!, b = c[(i + 1) % n]!; area += a[0] * b[1] - b[0] * a[1]; }
  for (let i = 0; i < n; i++) {
    const a = c[(i + n - 1) % n]!, q = c[i]!, b = c[(i + 1) % n]!, tx = b[0] - a[0], ty = b[1] - a[1], g = Math.hypot(tx, ty) || 1, k = where(q[0], q[1]), d = area > 0 ? 1 : -1;
    if (k <= 0.05) { if (i % 2 === 0) out.push([q[0], q[1]]); continue; }
    if (--wait > 0) continue; wait = 2 + Math.floor(3 * r()); const h = long * k * (0.45 + 1.3 * r() * r() + 0.3 * r()), lean = 0.3 + 0.8 * r();
    out.push([q[0], q[1], 1], [q[0] + (ty / g) * d * h * 0.55 + tx / g * h * lean * 0.25, q[1] - (tx / g) * d * h * 0.55 + h * 0.2 + ty / g * h * lean * 0.25], [q[0] + (ty / g) * d * h + tx / g * h * lean, q[1] - (tx / g) * d * h + h * 0.6 + ty / g * h * lean, 1]);
  }
  return out;
}

const KROP: [number, number] = [-2.6, -3.9], k0 = (x: number, y: number, s?: 1): Pt => [x - KROP[0], y - KROP[1], s];
function torso(l: LayerBuilder) {
  const r = rng(31), P: Pt[] = [k0(-6.7, -0.9), k0(-7.5, -2.5), k0(-7.1, -4.9), k0(-5.5, -6.7), k0(-3.6, -7.4), k0(-2.2, -7.35), k0(-0.7, -8.1), k0(0.9, -7.9), k0(2.1, -6.6), k0(2.3, -5.2), k0(1.6, -3.8), k0(0.3, -2.6), k0(-1.4, -1.7), k0(-3.4, -1.0), k0(-5.2, -0.5)];
  const crest = (x: number) => -3.55 + 0.02 * x + (x < 0.2 ? 0.13 * (x - 0.2) ** 2 : 0) - 0.75 * Math.exp(-(((x - 2.9) / 1.3) ** 2)) + (x > 3.4 ? 0.9 * (x - 3.4) ** 2 : 0);
  const vol: Paint = (x, y) => { const h = (y - crest(x)) / 6.2, dent = 0.16 * Math.exp(-(((x - 0.9 - 0.16 * y) / 0.55) ** 2)); return tone(0.12 + 0.95 * Math.max(0, h) ** 0.85 + dent + 0.05 * Math.sin(x * 5 - y * 4) + 0.06 * Math.sin(x * 2.1 + y * 1.3)); };
  // What has taken root in its back.
  for (let i = 0; i < 15; i++) { const x = -3.9 + 7.4 * r(), y = crest(x) + 0.25, h = 0.5 + 0.9 * r(), d = -0.9 * r(); l.strip([[x, y], [x + d * h * 0.3, y - h * 0.6], [x + d * h, y - h * (0.8 + 0.3 * r())]], (t) => 0.045 * (1.05 - t), { paint: i % 3 ? '#8C7050' : '#4A3340', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); if (i % 3 === 0) l.strip([[x + d * h * 0.3, y - h * 0.6], [x + d * h * 0.3 + 0.3, y - h * 0.95]], (t) => 0.025 * (1.05 - t), { paint: '#4A3340', mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); }
  cut(l, shag(P, 0.42, 0.62, 7, (x, y) => (x > 3.9 ? 0.2 : clamp(0.9 - (y + 1.5) * 0.12, 0.45, 1))), { paint: vol, fill: 0.5, depth: 1.1, step: 0.3 }, W * 1.1);
  // Fur lies along the back and falls down the side; earth has dried in it.
  for (let i = 0; i < 330; i++) { const x = -4.3 + 8.6 * r(), q = r(), y = crest(x) + 0.35 + 5.4 * q; if (y > 2.7 - 0.13 * (x + 1.6) ** 2 - Math.max(0, x - 0.5) * 0.9 || y < crest(x) + 0.3) continue; const len = 0.55 + 0.75 * r(), a = 2.3 - 0.13 * x + 0.5 * (r() - 0.5); hair(l, x, y, a, len, 0.05, q < 0.25 ? (r() < 0.7 ? '#DDB48C' : '#8A5F55') : q < 0.6 ? (r() < 0.5 ? '#A97A63' : '#4A3240') : r() < 0.6 ? '#33222F' : '#6E4A4C'); }
  for (let i = 0; i < 13; i++) { const x = -3.2 + 5.6 * r(), y = crest(x) + 0.6 + 2.6 * r(), s = 0.1 + 0.16 * r(); l.sheet([[x - s, y], [x - s * 0.3, y - s * 0.8], [x + s, y - s * 0.2], [x + s * 0.4, y + s * 0.7]], { paint: r() < 0.5 ? '#5A3D40' : '#A57A66', step: 0.06, depth: 0.1, line: 0.3, shade: { dx: 0.03, dy: 0.06, soft: 0.08, alpha: 0.35 } }); }
}
/** Its hind legs have never been of any use: thin, and they drag. */
const hind = (dark: boolean) => (l: LayerBuilder) => {
  const t = (k: number): Paint => (x, y) => tone(k + (dark ? 0.25 : 0) + 0.12 * y + 0.03 * x);
  cut(l, [[-0.35, -0.5], [0.4, -0.4], [0.55, 0.4], [0.3, 1.2], [0.42, 1.75], [1.1, 1.95], [1.5, 2.2], [1.05, 2.32], [0.1, 2.25], [-0.1, 1.8], [-0.1, 1.0], [-0.5, 0.4]], { paint: t(0.45), step: 0.1, shade: null }, W * 0.8);
  for (const y of [2.06, 2.16, 2.26]) crease(l, [[0.85, y - 0.05], [1.2, y], [1.62, y + 0.05]], 0.028, '#C98F7E');
};
const limbPaint = (w: number, far: number): Paint => (x, y) => tone(0.34 + far + 0.5 * (y / w) + 0.06 * Math.sin(x * 5 + y * 4));
/** Long bones, sinews, and skin that is too large for them. The joint at its root is a knob: a shoulder deep in fur, or an elbow with a point. */
const bone = (len: number, a: number, m: number, b: number, far: number, seed: number) => (l: LayerBuilder) => {
  const over = a > 0.7, P: Pt[] = over ? [[-0.7, 0.1], [-0.5, -0.7], [0.1, -1.05], [0.9, -0.9], [len * 0.45, -m * 0.72], [len * 0.8, -b * 0.95], [len + b * 0.3, -b * 0.9], [len + b * 0.85, 0], [len + b * 0.3, b * 0.9], [len * 0.72, b * 1.1], [len * 0.42, m * 0.95], [0.9, 1.05], [0.1, 1.0]] : [[-0.62, 0.16], [-0.34, -0.3], [0.2, -a], [len * 0.24, -m], [len * 0.55, -m * 0.72], [len * 0.9, -b * 0.9], [len + b * 0.5, -b * 0.7], [len + b * 0.9, 0], [len + b * 0.4, b * 0.9], [len * 0.6, m * 0.62], [len * 0.25, m * 0.95], [0.2, a * 0.95], [-0.3, 0.5]];
  cut(l, shag(P, 0.3, over ? 0.55 : 0.42, seed, (x, y) => (over && x < 1.1 ? 1 : x < len * 0.8 && y > 0 ? 0.95 - (x / len) * 0.6 : 0)), { paint: limbPaint(m, far), fill: 0.3, step: 0.16, shade: far ? null : undefined }, W);
  for (const v of [-0.3, 0.12, 0.45]) crease(l, [[len * (over ? 0.34 : 0.14), m * v], [len * 0.55, m * (v * 0.75 + 0.06)], [len * 0.94, b * v]], 0.03, '#3E2A36');
  const r = rng(seed + 5); for (let i = 0; i < (over ? 26 : 14); i++) { const x = -0.3 + len * 0.62 * r() ** 1.4, y = (r() * 1.5 - 0.7) * (over && x < 1 ? 0.9 : m * 0.8); hair(l, x, y, 0.5 + 0.7 * r(), 0.35 + 0.4 * r(), 0.035, r() < 0.45 && y < 0.2 && !far ? '#CFA083' : '#35242F'); }
  if (!far) l.strip([[len * 0.3, -m * 0.55], [len * 0.55, -m * 0.5], [len * 0.95, -b * 0.5]], (t) => 0.085 * Math.sin(Math.PI * clamp(0.05 + 0.9 * t, 0, 1)), { paint: PALE, mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
};
const SKIN = hex('#D3A284'), SKIN1 = hex('#95644F'), SKIN2 = hex('#452E38');
/** Bare skin, as on a thing that has never seen the sun. */
const bare = (k: number): RGB => (k < 0.5 ? mix3(SKIN, SKIN1, clamp(k * 2, 0, 1)) : mix3(SKIN1, SKIN2, clamp(k * 2 - 1, 0, 1)));
const palm = (far: number) => (l: LayerBuilder) => {
  cut(l, [[-0.3, -0.26], [0.4, -0.36], [1.3, -0.52], [1.95, -0.56], [2.2, -0.3], [2.22, 0.06], [2.05, 0.42], [1.4, 0.55], [0.8, 0.62], [0.3, 0.46], [-0.3, 0.26]], { paint: (x, y) => mix3(tone(0.5 + far), bare(0.3 + far + 0.6 * y), clamp(0.2 + x * 0.8, 0, 1)), fill: 0.24, step: 0.1, shade: far ? null : undefined }, W);
  for (const v of [-0.36, -0.12, 0.12]) crease(l, [[0.25, v * 0.5], [1.1, v * 0.8], [1.95, v * 1.1]], 0.03, '#7A4E50');
  for (const [x, y] of KN.slice(0, 3)) l.strip([[x - 0.3, y - 0.14], [x, y - 0.19], [x + 0.2, y - 0.1]], (t) => 0.05 * Math.sin(Math.PI * clamp(0.05 + 0.9 * t, 0, 1)), { paint: '#F6D3B8', mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
};
const SEG = [2.0, 1.8, 1.25] as const, KN: [number, number][] = [[1.9, -0.34], [2.06, -0.12], [2.04, 0.12], [1.84, 0.32], [0.62, 0.42]], SIZE = [1, 1.1, 1.04, 0.9, 0.74];
/** One bone of a finger, grown by g: knobbly at both ends. */
const phalanx = (k: 0 | 1 | 2, s: number, g: number): Pt[] => { const L = SEG[k] * s, a = [0.25, 0.225, 0.19][k]! + g, b = [0.215, 0.18, 0.1][k]! + g; return [[-a * 0.9, 0], [-a * 0.3, -a * 1.05], [L * 0.3, -a * 0.72], [L * 0.75, -b * 0.85], [L + b * (k === 2 ? -1.6 : 0.6), -b * 0.85], [L + b * (k === 2 ? -0.9 : 0.98), 0], [L + b * (k === 2 ? -1.6 : 0.6), b * 0.9], [L * 0.6, b * 0.9], [L * 0.25, a * 0.8], [-a * 0.3, a * 1.05]]; };
/** The ink around it lies under the whole finger, so that the skin runs over the joints unbroken: fingers, not sticks. */
const edge = (k: 0 | 1 | 2, s: number) => (l: LayerBuilder) => l.sheet(phalanx(k, s, 0.05), { paint: INK, mat: Mat.ink, shade: null, step: 0.1, depth: 0.1, line: 0 });
/** At the tip a broad, blunt claw for digging. */
const digit = (k: 0 | 1 | 2, s: number, far: number) => (l: LayerBuilder) => {
  const L = SEG[k] * s, a = [0.25, 0.225, 0.19][k]!, b = [0.215, 0.18, 0.1][k]!;
  if (k === 2) cut(l, [[L * 0.5, -0.12], [L * 0.8, -0.15], [L * 1.12, 0.02, 1], [L * 0.9, 0.1], [L * 0.5, 0.12]], { paint: (x) => mix3(hex('#6E5A58'), hex('#2E2430'), clamp((x / L - 0.5) * 1.3 + far, 0, 1)), step: 0.05, shade: null }, 0.04);
  l.sheet(phalanx(k, s, 0), { paint: (x, y) => bare(0.36 + far + (y / a) * 0.4 - 0.05 * k - 0.1 * Math.exp(-((x / 0.3) ** 2)) + 0.07 * Math.sin(x * 9 + k)), fill: 0.16, step: 0.09, depth: 0.24, shade: null, line: 0 });
  // Loose skin over the knuckle, a sinew down the back of the bone.
  for (const x of k ? [-0.13, -0.02, 0.1] : [0.16]) crease(l, [[x + 0.03, -a * 0.85], [x + 0.06, -a * 0.3], [x + 0.02, a * 0.15]], 0.016, HAIR);
  if (k < 2) crease(l, [[L * 0.25, -a * 0.2], [L * 0.55, -a * 0.12], [L * 0.85, -b * 0.25]], 0.014, '#6B4540');
};
/** An ear as long as a girl is tall: thin skin, ribs and veins. It runs to the right from its root; sy says how far it is opened towards us. */
const ear = (far: number) => (l: LayerBuilder) => {
  const P: Pt[] = [[-0.3, -0.1], [0.25, -0.62], [1.3, -1.5], [2.8, -1.85], [4.3, -1.35], [5.2, -0.72], [5.75, 0.1, 1], [5.0, 0.36], [4.72, 0.72, 1], [4.5, 0.62], [3.2, 1.18], [1.6, 1.1], [0.4, 0.58], [-0.25, 0.28]];
  cut(l, shag(P, 0.36, 0.3, 5, (x, y) => (y < 0 && x > 0.4 && x < 3.4 ? 0.9 : 0)), { paint: (x, y) => tone(0.4 + far + 0.16 * y + 0.03 * x), fill: 0.45, step: 0.16, shade: far ? null : undefined }, W);
  l.sheet([[0.2, 0.06], [0.6, -0.45], [1.55, -1.15], [2.85, -1.48], [4.2, -1.02], [5.0, -0.52], [5.4, 0.02, 1], [4.4, 0.32], [3.1, 0.82], [1.6, 0.74], [0.6, 0.36]], { paint: (x, y) => mix3(mix3(ROSE, hex('#F7C6AE'), clamp(0.5 - y * 0.55, 0, 1)), mix3(ROSE2, DEEP, 0.55 * clamp(1.1 - x * 0.7, 0, 1)), clamp(1.15 - x * 0.34 + y * 0.28 + far, 0, 1)), step: 0.16, fill: 0.36, depth: 0.55, line: 0.5, shade: { dx: 0.04, dy: 0.1, soft: 0.2, alpha: 0.4 } });
  // Ribs that hold it up, and veins between them.
  for (const [a, b, c, d] of [[-0.95, -1.18, -0.8, 4.4], [-0.5, -0.58, -0.36, 4.8], [0.0, 0.0, -0.04, 4.7], [0.44, 0.42, 0.24, 3.9]] as const) l.strip([[0.6, a * 0.3], [1.9, a * 0.9], [3.2, b], [d, c]], (t) => 0.045 * (1.1 - t), { paint: '#B8686A', mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
  for (const [x, y, d] of [[1.9, -0.98, 0.4], [2.5, -0.55, -0.46], [2.3, 0.02, 0.38], [3.3, -0.02, -0.4], [1.6, 0.36, -0.34], [3.5, -0.9, 0.36], [3.9, -0.4, -0.3]] as const) { l.strip([[x, y], [x + 0.3, y + d * 0.5], [x + 0.8, y + d * 0.8]], (t) => 0.022 * (1.1 - t), { paint: '#A84C56', mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); l.strip([[x + 0.3, y + d * 0.5], [x + 0.45, y + d * 0.95]], (t) => 0.014 * (1.1 - t), { paint: '#A84C56', mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); }
  l.sheet([[-0.1, 0.0], [0.35, -0.38], [1.1, -0.5], [1.4, -0.06], [0.9, 0.3], [0.25, 0.24]], { paint: '#341A28', shade: null, step: 0.08, depth: 0.24, line: 0 });
};
/** A long bare face that stops short: nothing in it but a mouth, two slits to smell with, and the two bumps under the skin where eyes would have been. */
function head(l: LayerBuilder) {
  cut(l, shag([[-1.3, 0.3], [-1.3, -1.1], [-0.3, -2.0], [1.0, -1.9], [1.3, -0.4], [1.0, 1.2], [0.3, 1.9], [-0.9, 1.3]], 0.3, 0.42, 9, () => 1), { paint: (x, y) => tone(0.36 + 0.24 * y + 0.05 * Math.sin(x * 7 + y * 3)), fill: 0.35, depth: 1.1, step: 0.14 }, W);
  const g = (x: number, y: number, a: number, b: number, s: number, t = s) => Math.exp(-(((x - a) / s) ** 2) - ((y - b) / t) ** 2);
  cut(l, [[-0.1, 0.1], [0.05, -1.05], [0.8, -1.72], [1.9, -1.6], [2.9, -1.12], [3.75, -0.82], [4.12, -0.6], [4.28, 0.05], [4.15, 0.72], [3.75, 1.06], [2.7, 1.28], [1.4, 1.5], [0.35, 1.15]], { paint: (x, y) => { const q = bare(0.34 + 0.27 * y + 0.52 * g(x, y, 1.72, -0.58, 0.8, 0.52) - 0.72 * g(x, y, 1.68, -0.66, 0.36, 0.3) - 0.25 * g(x, y, 2.2, -1.25, 1.4, 0.2) + 0.25 * clamp(0.7 - x, 0, 1)); return mix3(q, ROSE, 0.4 * clamp((x - 3.2) / 1, 0, 1)); }, fill: 0.2, depth: 0.55, step: 0.12, shade: { dx: 0.05, dy: 0.1, soft: 0.25, alpha: 0.35 } }, W);
  // The skin is drawn tight over the bump, and puckers above and below it.
  for (const [x, y, d, h] of [[1.16, -0.98, -0.16, 0.42], [1.42, -1.1, -0.06, 0.5], [1.72, -1.14, 0.02, 0.52], [2.02, -1.06, 0.1, 0.44], [2.28, -0.9, 0.2, 0.34], [1.1, -0.24, -0.2, -0.4], [1.36, -0.12, -0.1, -0.5], [1.68, -0.08, 0.0, -0.54], [2.0, -0.12, 0.1, -0.46], [2.26, -0.26, 0.2, -0.34]] as const) crease(l, [[x, y], [x + d * 0.6, y - h * 0.5], [x + d, y - h]], 0.021, '#83525A');
  // The mouth goes all the way back, and down. Blunt teeth, set far apart.
  l.sheet([[4.0, 0.44, 1], [3.3, 0.52], [2.4, 0.6], [1.5, 0.74], [0.9, 0.96], [0.56, 1.24, 1], [1.0, 1.14], [1.6, 0.98], [2.4, 0.9], [3.3, 0.8], [3.94, 0.64, 1]], { paint: '#2A121E', shade: null, step: 0.1, depth: 0.1, line: 0 });
  for (let i = 0; i < 10; i++) { const x = 1.5 + i * 0.25 + 0.05 * Math.sin(i * 4), y = 0.74 - 0.13 * (x - 1.5) + 0.02 * (x - 1.5) ** 2, h = 0.15 + 0.07 * Math.sin(i * 7); l.sheet([[x, y, 1], [x + 0.13, y - 0.01, 1], [x + 0.1, y + h], [x + 0.04, y + h]], { paint: '#D3BE9C', shade: null, step: 0.05, depth: 0.05, line: 0 }); }
  crease(l, [[4.0, 0.44], [3.3, 0.51], [2.4, 0.58], [1.5, 0.72], [0.9, 0.94], [0.5, 1.28]], 0.032, '#3E1F2A'); crease(l, [[3.94, 0.66], [3.3, 0.83], [2.4, 0.93], [1.6, 1.01], [1.0, 1.17]], 0.022, '#6E4048');
  for (const p of [[[0.3, 0.86], [0.38, 1.1], [0.34, 1.32]], [[2.1, 1.16], [2.7, 1.1], [3.3, 1.0]], [[3.1, -0.9], [3.2, -0.55], [3.12, -0.2]], [[3.42, -0.8], [3.5, -0.5], [3.42, -0.22]], [[2.86, -0.96], [2.9, -0.7], [2.84, -0.5]]] as Pt[][]) crease(l, p, 0.018, '#8A5A58');
}
/** The flat end of its face: wet, two slits that open and close. */
function snout(l: LayerBuilder) {
  l.sheet([[-0.22, -0.5], [0.06, -0.58], [0.2, -0.3], [0.24, 0.1], [0.12, 0.36], [-0.14, 0.32], [-0.3, 0.0]], { paint: (x, y) => mix3(hex('#F2B5A4'), ROSE2, clamp(0.3 + y * 0.8 - x * 0.5, 0, 1)), step: 0.06, depth: 0.24, line: 0, shade: null });
  for (const p of [[[-0.14, -0.26], [0.0, -0.1], [-0.04, 0.12], [-0.2, 0.18]], [[0.12, -0.3], [0.18, -0.12], [0.14, 0.06]]] as Pt[][]) crease(l, p, 0.055, '#2E101C');
}
/** It hangs under the rest, thin-skinned and empty. */
function belly(l: LayerBuilder) {
  cut(l, [[-2.5, -0.4], [-1.9, -1.5], [0.2, -1.9], [1.9, -1.4], [2.2, -0.2], [1.5, 0.8], [0.2, 1.3], [-1.3, 1.15], [-2.2, 0.5]], { paint: (x, y) => mix3(tone(0.42 + 0.2 * y + 0.08 * Math.abs(x)), ROSE, 0.3), fill: 0.35, depth: 1.1, step: 0.16, shade: null }, W * 0.9);
  for (const y of [0.0, 0.42, 0.82]) crease(l, [[-1.4, y - 0.1], [-0.1, y + 0.16], [1.3, y - 0.05]], 0.028, '#6B4648');
}
const HALS = 2.5;
function neck(l: LayerBuilder) { cut(l, shag([[-0.9, -1.15], [0.6, -1.35], [HALS * 0.8, -1.05], [HALS + 0.5, -0.6], [HALS + 0.5, 0.6], [HALS * 0.7, 1.05], [0.5, 1.5], [-0.9, 1.3]], 0.3, 0.24, 4, (_x, y) => (Math.abs(y) > 0.8 ? 1 : 0)), { paint: (x, y) => tone(0.42 + 0.3 * y + 0.06 * Math.sin(x * 5)), fill: 0.35, step: 0.16, shade: null }, W); for (const x of [0.4, 0.9, 1.4, 1.9]) crease(l, [[x - 0.1, -0.95], [x + 0.12, 0], [x - 0.05, 0.95]], 0.026, HAIR); }

const OVER = 4.6, UNDER = 5.4, SKULF: [number, number] = [0.9, -5.7], SKULB: [number, number] = [1.5, -5.9];
const arm = (s: 'F' | 'B', far: number): PartDef[] => [
  { name: 'over' + s, at: s === 'F' ? SKULF : SKULB, draw: bone(OVER, 0.95, 0.74, 0.46, far, 11) },
  ...KN.slice(0, 4).flatMap((_, i) => finger(s, i, far)), { name: 'haand' + s, on: 'under' + s, at: [UNDER, 0], draw: palm(far) }, ...finger(s, 4, far),
  { name: 'under' + s, on: 'over' + s, at: [OVER, 0], draw: bone(UNDER, 0.52, 0.54, 0.32, far, 12) },
];
const finger = (s: string, i: number, far: number): PartDef[] => [...[2, 1, 0].map((k): PartDef => ({ name: `${'abc'[k]}${i}${s}_`, on: `${'abc'[k]}${i}${s}`, at: [0, 0], draw: edge(k as 0 | 1 | 2, SIZE[i]!) })), ...[2, 1, 0].map((k): PartDef => ({ name: `${'abc'[k]}${i}${s}`, on: k ? `${'abc'[k - 1]}${i}${s}` : 'haand' + s, at: k ? [SEG[k - 1]! * SIZE[i]!, 0] : KN[i]!, draw: digit(k as 0 | 1 | 2, SIZE[i]!, far) }))];
export const MULD: PuppetDef = {
  free: 0.16,
  parts: [
    ...arm('B', 0.24), { name: 'benB', on: 'krop', at: [-2.5, 2.0], draw: hind(true) },
    { name: 'mave', on: 'krop', at: [1.1, 2.3], draw: belly }, { name: 'krop', at: KROP, draw: torso }, { name: 'benF', on: 'krop', at: [-3.3, 2.1], draw: hind(false) },
    { name: 'oereB', on: 'hoved', at: [-0.35, -1.35], draw: ear(0.16) }, { name: 'hals', on: 'krop', at: [3.9, -2.0], draw: neck }, { name: 'hoved', on: 'hals', at: [HALS, 0], draw: head }, { name: 'snude', on: 'hoved', at: [4.02, 0.02], draw: snout }, { name: 'oereF', on: 'hoved', at: [0.1, -1.0], draw: ear(0) },
    ...arm('F', 0),
  ],
};

/** A hand: where its wrist is, how it is turned (0: points right, positive: down). greb 0: the tips stand on the floor at `tip` (x, from the wrist); 1: the fingers are bent by `krum` at each joint and spread by `spred`. bue: which way the elbow goes. */
export type Haand = { x: number; y: number; r: number; tip: number[]; greb: number; krum: [number, number, number]; spred: number; bue: number; gulv: number; /** 0..1: one finger points, the others curl away. */ peg: number };
/** krop/ned/laen: how the body is moved and leans. hals, hoved: which way neck and head point (absolute). oereF/B: the ears from the head, -1.57 straight up, 3 flat back; aaben: how far they open to us. */
export type Muld = { x: number; ned: number; laen: number; hals: number; hoved: number; oereF: number; oereB: number; aaben: number; rumle: number; F: Haand; B: Haand };
export const haand = (x: number, o: Partial<Haand> = {}): Haand => ({ x, y: -2.5, r: 0.62, tip: [4.6, 3.7, 2.7, 1.7, -0.9], greb: 0, krum: [0.1, 0.3, 0.3], spred: 0.16, bue: -1, gulv: 0, peg: 0, ...o });
export const muld = (o: Partial<Muld> = {}): Muld => ({ x: 0, ned: 0, laen: 0, hals: 0.55, hoved: 0.35, oereF: -2.5, oereB: -2.2, aaben: 0.8, rumle: 0, F: haand(1.2), B: haand(4.2), ...o });
const mixH = (a: Haand, b: Haand, k: number): Haand => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), r: lerp(a.r, b.r, k), tip: a.tip.map((v, i) => lerp(v, b.tip[i]!, k)), greb: lerp(a.greb, b.greb, k), krum: [0, 1, 2].map((i) => lerp(a.krum[i]!, b.krum[i]!, k)) as [number, number, number], spred: lerp(a.spred, b.spred, k), bue: k < 0.5 ? a.bue : b.bue, gulv: lerp(a.gulv, b.gulv, k), peg: lerp(a.peg, b.peg, k) });
export function mixMuld(a: Muld, b: Muld, k: number): Muld { if (k <= 0) return a; if (k >= 1) return b; const o = { ...a, F: mixH(a.F, b.F, k), B: mixH(a.B, b.B, k) }; for (const n of ['x', 'ned', 'laen', 'hals', 'hoved', 'oereF', 'oereB', 'aaben', 'rumle'] as const) o[n] = lerp(a[n], b[n], k); return o; }
/** Two bones from a to t: the angles they point in. */
function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, side: number): [number, number] {
  const d = clamp(Math.hypot(tx - ax, ty - ay), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.02), base = Math.atan2(ty - ay, tx - ax), a = base - side * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ex = ax + Math.cos(a) * l1, ey = ay + Math.sin(a) * l1, qx = ax + Math.cos(base) * d, qy = ay + Math.sin(base) * d;
  return [a, Math.atan2(qy - ey, qx - ex)];
}
const near = (a: number, b: number, k: number) => a + k * (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
/** A pure function of what it is told (and of now, to breathe). Everything in the figure's own measure: looking right, before flip and size. */
export function moveMuld(p: Puppet, now: number, m: Muld) {
  const j = (n: string) => p.joint(n), br = Math.sin(now * 1.15), ru = m.rumle * Math.sin(now * 31), bx = m.x, by = m.ned + 0.07 * br;
  j('krop').x = bx; j('krop').y = by; j('krop').r = m.laen; j('krop').sx = 1 + 0.008 * br; j('krop').sy = 1 + 0.014 * br;
  j('mave').sx = 1 + 0.03 * br + 0.07 * m.rumle + 0.05 * ru; j('mave').sy = 1 + 0.03 * br + 0.06 * m.rumle * Math.sin(now * 23 + 1); j('mave').y = 0.05 * ru;
  j('benB').r = -0.15 - m.laen + 0.04 * br; j('benF').r = 0.1 - m.laen - 0.04 * br;
  j('hals').r = m.hals - m.laen + 0.02 * br; j('hoved').r = m.hoved - m.hals + 0.02 * Math.sin(now * 0.8);
  j('snude').sy = 1 + 0.05 * Math.sin(now * 2.3) ** 3; j('snude').sx = 1 + 0.06 * Math.sin(now * 2.3) ** 3;
  const tw = 0.09 * Math.max(0, Math.sin(now * 0.9 + 1)) ** 12 * Math.sin(now * 26);
  j('oereF').r = m.oereF - m.hoved * 0.5 + tw + 0.02 * br; j('oereB').r = m.oereB - m.hoved * 0.5 - tw - 0.02 * br; j('oereF').sy = m.aaben; j('oereB').sy = m.aaben * 0.85;
  const c = Math.cos(m.laen), s = Math.sin(m.laen);
  for (const [n, h, at] of [['F', m.F, SKULF], ['B', m.B, SKULB]] as const) {
    const dx = at[0] - KROP[0], dy = at[1] - KROP[1], sx = KROP[0] + bx + dx * c - dy * s, sy = KROP[1] + by + dx * s + dy * c, [a1, a2] = ik(sx, sy, h.x, h.y, OVER, UNDER, h.bue);
    j('over' + n).x = sx - at[0]; j('over' + n).y = sy - at[1]; j('over' + n).r = a1; j('under' + n).r = a2 - a1; j('haand' + n).r = h.r - a2;
    // The wrist may lie out of reach: then the hand is where the arm ends.
    const wx = sx + Math.cos(a1) * OVER + Math.cos(a2) * UNDER, wy = sy + Math.sin(a1) * OVER + Math.sin(a2) * UNDER, hc = Math.cos(h.r), hs = Math.sin(h.r);
    for (let i = 0; i < 5; i++) {
      const k = KN[i]!, z = SIZE[i]!, kx = wx + k[0] * hc - k[1] * hs, ky = wy + k[0] * hs + k[1] * hc, tx = h.x + h.tip[i]!, dir = tx >= kx ? 1 : -1, l3 = SEG[2] * z * 1.1, a3 = Math.PI / 2 - dir * 0.28, [f1, f2] = ik(kx, ky, tx - Math.cos(a3) * l3, h.gulv - Math.sin(a3) * l3, SEG[0] * z, SEG[1] * z, dir);
      const free = h.r + h.spred * (i < 4 ? i - 1.5 : 4) + 0.02 * Math.sin(now * 1.7 + i), kr = i === 0 ? 0 : h.peg, q1 = free + h.krum[0] + 0.3 * kr, q2 = q1 + h.krum[1] + 0.95 * kr, q3 = q2 + h.krum[2] + 0.85 * kr, g = h.greb, r1 = near(f1, q1, g), r2 = near(f2, q2, g), r3 = near(a3, q3, g);
      j(`a${i}${n}`).r = r1 - h.r; j(`b${i}${n}`).r = r2 - r1; j(`c${i}${n}`).r = r3 - r2;
    }
  }
}
/** Its walk, hand over hand. X: where it has come to (for what looks right; its hands stay where they have been put). Returns the state with both hands set. */
export function gaaMuld(X: number, m: Muld, stride = 7.5): Muld {
  const hand = (o: number, h: Haand): Haand => { const u = X / stride + o, c = Math.floor(u), f = u - c, k = clamp((f - 0.52) / 0.48, 0, 1), e = k * k * (3 - 2 * k), up = Math.sin(Math.PI * k), wx = (c - o + 0.5 + e) * stride; return { ...h, x: wx - X + 1.3, y: h.y - 2.1 * up, r: h.r - 0.5 * up, greb: 0.85 * up, tip: h.tip }; };
  return { ...m, F: hand(0, m.F), B: hand(0.5, m.B), ned: m.ned + 0.22 * Math.sin((X / stride) * Math.PI * 4), laen: m.laen + 0.03 * Math.sin((X / stride) * Math.PI * 4 + 1), hals: m.hals + 0.07 * Math.sin((X / stride) * Math.PI * 4 + 2) };
}

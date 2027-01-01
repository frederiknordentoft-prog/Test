// Story 1, the clearing: cold blue under a dull moon, and Rod in the middle of it. The tree stays in the picture while she walks, and comes nearer each time.
import { easeInOut } from '../core/math';
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { NAT, moveNat } from '../cast/nat';
import { bend, mixBend } from '../cast/rod';
import { BLAD, kloDef, moveTrae, MUND, OEJE, paa, RODTRAE, type State } from '../cast/rodtrae';
import { LYGTE } from '../cast/sif';
import { Hatch, INK, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { caps, column, fern, litter } from '../paper/forest';
import { tuft } from '../paper/flora';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { sunDisc } from '../paper/heaven';
import { on, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { LayerDef, Scene } from '../paper/scene';
import type { PuppetDef } from '../stage/puppet';
import type { CatPose, SetDef, Show, Station } from '../stage/set';
import { LEAVES, root, row } from './skov';

const ST = [0, 24, 48, 73, 98, 122];
const ground: Profile = []; for (let x = -24; x <= 150; x += 1.5) ground.push([x, 0.12 * Math.sin(x * 0.31 + 2) + 0.08 * Math.sin(x * 0.83)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const STONE: Greys = [['#B9C3D2', '#56607E'], ['#9DA9BF', '#454E6C']], S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 };

function path(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(15), pts = ground.map(([x, y]): Pt => [x, y]);
  l.sheet(slab(pts), { paint: (x, y) => mix3(mix3(hex('#9AA0AE'), hex('#5B5F7C'), clamp((y - top(x)) / 1.5, 0, 1)), hex('#2C2E50'), clamp((y - top(x) - 1) / 2.4, 0, 1)), shade: S, step: 0.25, fill: 1.1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, -20, 146, 100, 0.9, ['#C3CAD2', '#5C6484', '#8E96AE']);
  strata(l, { x0: -24, x1: 150, pts }, top, [{ k: 1.75, amp: 0.26, f: 0.3, paint: (_x, y) => mix3(hex('#4B4D70'), hex('#262744'), clamp((y - 1.6) / 1.6, 0, 1)) }]);
  for (const x of [-10, -2, 7, 15, 20, 31, 38, 43, 56, 61, 66, 80, 86, 92, 105, 111, 116, 129, 135]) root(l, r, [[x - 1.2, top(x) + 0.9], [x - 0.3, top(x) + 0.6], [x + 0.9, top(x) + 1.15], [x + 1.9, top(x) + 1.0], [x + 2.6, top(x) + 1.7]], 0.13 + 0.07 * r());
  return l;
}
const TRUNK = { light: '#C4BCC4', mid: '#6E6A86', shade: '#3A3B5A', deep: '#191A30' };
function plants(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(19);
  const big = (x: number, w: number, lean: number) => column(l, r, { x, w, foot: top(x) + 0.5, top: -18, lean, flare: 1.2, tones: TRUNK, sun: -0.6, ridges: 6, cracks: 7, line: 0.7, knots: [{ x: x + 0.1, y: -4.6, s: 0.4 }], show: [-16, 1] });
  // The last trees of the path on one side, the first ones on the other. Between them nothing wants to grow.
  big(-9.2, 1.15, -0.9); big(-12.6, 0.9, 1); big(133, 1.1, 1.2); big(137.5, 0.9, -0.6);
  for (const [x, h] of [[-7.2, 0.9], [13, 0.7], [38.5, 0.8], [63, 0.8], [110.5, 0.9], [130.4, 1.1]] as const) fern(l, r, x, top(x) + 0.1, h, ['#8F6A6A', '#6E5670', '#A97B62'], { cast: true, lean: 0.15 });
  for (let x = -14; x < 142; x += 1.1 + 2.2 * r()) tuft(l, r, x, top(x) + 0.08, { n: 5 + Math.floor(4 * r()), h: 0.35 + 0.45 * r(), w: 0.033, lean: 0.5, paints: ['#A7B4BE', '#6F7C96', '#CBD3D2'], cast: true });
  for (const [x, w, h] of [[-3.1, 0.4, 0.28], [10.2, 0.8, 0.6], [11.3, 0.4, 0.3], [34, 0.5, 0.36], [58.8, 0.9, 0.62], [60, 0.4, 0.3], [84.5, 0.6, 0.45], [109.4, 0.8, 0.5], [129.6, 0.5, 0.36]] as const) rock(l, r, x, top(x) + 0.14, w, h, STONE, { cast: true });
  caps(l, r, -6.2, top(-6.2), 4, 0.45, '#B4543A', '#DCD6CE', true); caps(l, r, 128.2, top(128.2), 4, 0.45, '#C2482C', '#EBD9C4', true);
  litter(l, r, -18, 140, top, 120, 0.24, ['#7A5560', '#8E6A62', '#5E5672', '#A0664E']);
  return l;
}
/** Low fog: long torn banks of it, never two at one height. */
function fog(seed: number, y: number, x0: number, x1: number, gap: number, paint: string, k: number): LayerBuilder {
  const l = new LayerBuilder(0.1), r = rng(seed);
  for (let x = x0; x < x1; x += gap * (0.7 + 0.6 * r())) { const w = k * (5 + 5 * r()), v = y + k * 0.7 * (r() - 0.5), h = k * (0.7 + 0.5 * r()); l.sheet([[x - w, v + 0.1], [x - w * 0.45, v - h * 0.7], [x + w * 0.1, v - h * 0.45], [x + w * 0.45, v - h * 0.9], [x + w, v + 0.05], [x + w * 0.35, v + h * 0.8], [x - w * 0.5, v + h * 0.65]], { paint, mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.9, drift: 0.3, line: 0 }); }
  return l;
}
function moon(): LayerBuilder {
  const l = new LayerBuilder(0.2);
  sunDisc(l, 2.5, -6.9, 2.15, (x, y) => mix3(hex('#F1F3E4'), hex('#AEBFC8'), clamp(0.35 + (x - 2.5) * 0.16 + (y + 6.9) * 0.2, 0, 1)), '#4C6478');
  for (const [x, y, w, h] of [[1.7, -7.6, 0.55, 0.36], [2.9, -6.6, 0.7, 0.42], [2.1, -5.9, 0.4, 0.22], [3.5, -7.7, 0.32, 0.24], [1.3, -6.5, 0.25, 0.2]] as const) l.sheet([[x - w, y], [x - w * 0.4, y - h], [x + w * 0.6, y - h * 0.8], [x + w, y + h * 0.1], [x + w * 0.2, y + h], [x - w * 0.7, y + h * 0.7]], { paint: '#A9BAC4', shade: null, line: 0.1, step: 0.1 });
  return l;
}
/** What lies nearest the eye. It sinks away where the picture has to go black. */
function front(): LayerDef {
  const l = new LayerBuilder(0.3, false), r = rng(33), dip = (x: number) => 4 * smooth(74, 84, x) * (1 - smooth(146, 152, x)), y0 = (x: number) => -1.6 - 0.45 * Math.sin(x * 0.29 + 2) - 0.25 * Math.sin(x * 0.87) + dip(x), pts: Pt[] = [];
  for (let x = -18; x < 188; x += 3.4 + 3 * r()) { if (dip(x) > 1) continue; if (r() < 0.55) { const s = 0.8 + 0.5 * r(), y = y0(x) + 0.4, d = r() < 0.5 ? -1 : 1; l.strip([[x - d * 2.6 * s, y + 0.7], [x - d * 1.5 * s, y - 0.9 * s], [x, y - 1.15 * s], [x + d * 1.3 * s, y - 0.5 * s], [x + d * 2 * s, y + 0.8]], (t) => s * (0.34 - 0.2 * t), { paint: (_x, v) => mix3(hex('#4E4A6A'), hex('#1E1D38'), clamp((v - y + 1.2) / 1.6, 0, 1)), mat: Mat.sheet, shade: { dx: 0.1, dy: 0.1, soft: 0.5, alpha: 0.3 }, step: 0.25 }); } else fern(l, r, x, y0(x) + 0.3, 1.3 + 0.5 * r(), ['#3E3E5E', '#4F4661', '#33395A'], { shade: null }); }
  for (let x = -22; x <= 192; x += 0.8) pts.push([x, y0(x) + 0.12 * (r() - 0.5)]);
  l.sheet(slab(pts, 9), { paint: (_x, y) => mix3(hex('#35365A'), hex('#191A32'), clamp((y + 2.2) / 2.6, 0, 1)), shade: { dx: 0.12, dy: -0.1, soft: 0.55, alpha: 0.3 }, step: 0.3, depth: 1.1 });
  return { paper: l, par: 1.35, thick: 0.08, soft: 4, sill: -9.5, tone: [0.27, 0.52] };
}
const FAR = { light: '#C9D6DA', mid: '#9DB0BF', shade: '#8499AE', deep: '#6D83A0' }, MID = { light: '#A3B3C2', mid: '#647A98', shade: '#4B5F82', deep: '#374869' }, NEAR = { light: '#8C9AB2', mid: '#454F74', shade: '#30375A', deep: '#1E2342' };
const scene = (): Scene => ({
  sky: { top: hex('#1C2650'), mid: hex('#4E6C90'), low: hex('#C3D2CE'), band: hex('#7D96AC'), sun: hex('#E4EAD8'), horizon: 0.72, sunAt: [0.06, 0.02, 0.5, 0.34], cloud: [0.44, 0.45, 0.35, 0.4] },
  far: [
    { paper: moon(), par: 0.04, thick: 0.02, soft: 1.6, free: 0.75, tone: [0.9, 1.04] },
    { paper: row({ par: 0.14, seed: 23, x0: 0, x1: 122, floor: -2.1, gap: [0.45, 1.2], w: [0.08, 0.2], tones: FAR, mist: '#CBD8D8', ground: ['#B4C4CC', '#8CA0B4'], boughs: 1 }), par: 0.14, thick: 0.03, haze: 0.2, soft: 1.8 },
    { paper: fog(4, -2.4, -12, 30, 5, '#D3DEDE', 0.9), par: 0.2, thick: 0.02 },
    { paper: row({ par: 0.3, seed: 31, x0: 0, x1: 122, floor: -1.5, gap: [1.0, 3.4], w: [0.16, 0.36], tones: MID, mist: '#AFC0CC', ground: ['#8FA2B6', '#63779A'], skip: [[-4, 6], [22, 34], [52, 62], [84, 104]] }), par: 0.3, thick: 0.04, haze: 0.1, soft: 1.3 },
    { paper: fog(5, -1.7, -14, 54, 7, '#C2D0D8', 1), par: 0.4, thick: 0.02 },
    { paper: row({ par: 0.55, seed: 47, x0: 0, x1: 122, floor: -0.7, gap: [3, 6], w: [0.3, 0.5], tones: NEAR, mist: '#7F90AC', ground: ['#6C7D9C', '#434E74'], skip: [[-8, 29], [33, 58], [62, 82], [86, 116], [120, 133]] }), par: 0.55, thick: 0.06, haze: 0.03, soft: 1 },
  ],
  ground: { paper: path(), par: 1, thick: 0.09, push: true },
  near: [{ paper: plants(), par: 1, thick: 0.07, push: true }, { paper: fog(8, -0.75, -16, 138, 8.5, '#B7C6D4', 1), par: 0.9, thick: 0.02 }],
  front: [front()],
  air: hex('#BCCBD2'), shade: hex('#171A36'), sun: [2, -3, 0.3], cast: [-0.9, 0.24, 0.34],
  light: { x: -0.5, y: -0.86, color: [0.94, 1.0, 1.06] }, grade: { warm: [1.0, 1.0, 0.99], cool: [0.95, 0.99, 1.05], sun: [0.55, 0.4] },
  night: { dark: [0.44, 0.52, 0.68], dusk: [0.80, 0.81, 0.84], deep: 0.88, calm: 0.85, sky: 1.4, hue: 0.12 }, wind: 0.5,
});

const eyesDef: PuppetDef = { colour: true, free: 0.97, parts: [{ name: 'oejne', at: [0, 0], free: 0.97, draw: NAT.parts.find((p) => p.name === 'oejne')!.draw }] };
const black: PuppetDef = { colour: true, free: 0, parts: [{ name: 'sort', at: [0, 0], draw: (l) => l.sheet([[-40, -40, 1], [40, -40, 1], [40, 40, 1], [-40, 40, 1]], { paint: '#06070F', mat: Mat.ink, shade: null, step: 8, depth: 0, line: 0 }) }] };

// How the tree stands at each station: how far right of the middle, how large, how far open.
type Look = { off: number; size: number; eyes: number; mund: number; kat: [number, number]; blade: number; ild: number };
const START: Look[] = [
  { off: 3.5, size: 1, eyes: 0, mund: 0, kat: [-0.72, 0], blade: 0, ild: 0 }, { off: 4.4, size: 1.14, eyes: 1, mund: 0, kat: [1.5, 0.1], blade: 0, ild: 0 }, { off: 4.3, size: 1.08, eyes: 1, mund: 0, kat: [4.6, 0.1], blade: 0, ild: 0 },
  { off: 3.5, size: 1.36, eyes: 1, mund: 0, kat: [-0.9, 0.1], blade: 0, ild: 0 }, { off: 0.5, size: 0.9, eyes: 0.8, mund: 0, kat: [5, 0.1], blade: 0, ild: 0 }, { off: -4, size: 1, eyes: 0, mund: 0.72, kat: [0, 0], blade: 1, ild: 0.5 },
];
/** What the station before left behind. */
const END: Look[] = START.map((a, i) => ({ ...a, ...[{ eyes: 1 }, {}, {}, {}, { eyes: 0, mund: 0.72, blade: 1, ild: 0.5 }, {}][i] }));
const mixLook = (a: Look, b: Look, k: number): Look => ({ off: lerp(a.off, b.off, k), size: lerp(a.size, b.size, k), eyes: lerp(a.eyes, b.eyes, k), mund: lerp(a.mund, b.mund, k), kat: [lerp(a.kat[0], b.kat[0], k), lerp(a.kat[1], b.kat[1], k)], blade: lerp(a.blade, b.blade, k), ild: lerp(a.ild, b.ild, k) });
/** On the way here the tree and what it holds stay where they are in the picture: the same camera, read from how far Sif has come. u is 0 when she leaves the last station, 1 here. */
function stand(s: Show, i: number): Look & { cam: number; u: number } {
  s.lamps.length = 0; // only the lamps of the station that speaks last
  const a = stations[i - 1], b = stations[i]!; if (!a || s.t >= 0) return { ...START[i]!, cam: ST[i]!, u: 1 };
  const from = (a.sifEnd ?? a.sif)!.x, v = clamp((s.sif.x - from) / (b.sif!.x - from), 0, 1), u = easeInOut(clamp((v < 0.5 ? Math.cbrt(v / 4) : 1 - Math.cbrt(2 * (1 - v)) / 2) / 1.06, 0, 1)), k = u > 0.998 ? 1 : u;
  return { ...mixLook(END[i - 1]!, START[i]!, k), cam: lerp(ST[i - 1]!, ST[i]!, k), u: k };
}
const KOLD: [number, number, number] = [0.5, 0.92, 0.86], VARM: [number, number, number] = [1, 0.72, 0.36];
function trae(s: Show, st: State) {
  const p = s.p('rod'); p.shown = true; moveTrae(p, st); const ild = st.ild ?? 0;
  for (const e of [0, 1] as const) { const q = paa(st, ...OEJE[e ? 'H' : 'V']); s.lamp(q.x, q.y, 2.6 * st.size, 0.5 * clamp(st.oeje[e], 0, 1) * (1 - ild), KOLD); }
  return p;
}
/** The cat as the tree holds it: sitting quite still, however the landscape runs by. seen 0..1; eyes 0..1. */
function kat(s: Show, x: number, y: number, o: { seen?: number; eyes?: number; flip?: 1 | -1; pose?: CatPose; eyesPlane?: 'plan' | 'foran' } = {}) {
  const k = s.p('kat'), e = s.p('katteoejne'); k.x = x; k.y = top(x) + y; k.flip = o.flip ?? -1; k.order = -1; moveNat(k, { pose: o.pose ?? 'sid', now: s.now, dt: 0, speed: 0, snap: true });
  k.solve(); const q = k.point('oejne'), blink = k.joint('oejne').sy; k.shown = (o.seen ?? 1) > 0; k.alpha = o.seen ?? 1;
  e.x = q.x; e.y = q.y; e.flip = k.flip; e.plane = o.eyesPlane ?? 'plan'; e.order = o.eyesPlane === 'foran' ? 90 : 0; e.alpha = o.eyes ?? 1; e.shown = (o.eyes ?? 1) > 0; e.joint('oejne').sy = blink; return q;
}
// The hand around the cat: where each finger comes up, which way it bends, how long; before or behind it.
const GRIP = [[-1.5, 0.05, 1, 3.3, -4], [-0.55, 0, 1, 2.9, -5], [1.65, 0.05, -1, 3.2, -4], [-1.2, 0.62, 1, 2.7, 2], [1.35, 0.7, -1, 2.9, 3], [0.1, 0.85, -1, 2.3, 4]] as const;
function grow(s: Show, n: string, k: number) { const q = s.p(n); q.shown = k > 0.005; for (const j of ['r1', 'r1_']) { q.joint(j).sx = q.joint(j).sy = Math.max(0.01, k); } q.joint('muld').a = smooth(0, 0.15, k); q.joint('muld').sy = smooth(0, 0.3, k); return q; }
function grip(s: Show, x: number, y: number, close: number, up = 1, slap = 0) {
  GRIP.forEach(([dx, dy, d, , order], i) => {
    const q = grow(s, `g${i}`, up), k = clamp(close * 1.5 - 0.1 * i, 0, 1), low = order > 0; q.x = x + dx; q.y = top(x + dx) + dy + y; q.flip = d; q.order = order; q.plane = 'plan';
    const open = (t: number) => (t === 0 ? -2.05 - 0.12 * (i % 3) : 0.05 + 0.1 * Math.sin(t * 5 + i) + 0.02 * Math.sin(s.now * 1.1 + t * 4 + i)), shut = (t: number) => (t === 0 ? (low ? -1.2 : -1.45) + 0.05 * (i % 2) : t < 0.24 ? 0.02 : low ? 0.16 + 0.05 * Math.sin(t * 9 + i) : 0.26 + 0.012 * Math.sin(s.now * 1.3 + i)), flat = (t: number) => (t === 0 ? -2.9 + 0.12 * i % 0.3 : -0.04 + 0.09 * Math.sin(t * 7 + i));
    bend(q, mixBend(mixBend(open, shut, k), flat, slap));
  });
}
const gripGone = (s: Show) => { for (let i = 0; i < GRIP.length; i++) s.p(`g${i}`).shown = false; };
const blackAt = (s: Show, x: number, a: number, plane: 'plan' | 'foran') => { const q = s.p('sort'); q.x = x; q.y = -3; q.alpha = a; q.shown = a > 0.003; q.plane = plane; q.order = plane === 'plan' ? -20 : 80; };
const noFlight = (s: Show) => { s.p('kastet').shown = false; };

// Ten that come up around her: place, depth, height, and the way they lean in.
const RING = [[-3.5, 0, 4.4, 1], [3.1, 0, 4.2, -1], [-2.5, 0.05, 3.4, 1], [2.3, 0.05, 3.2, -1], [-4.3, 0.5, 3.8, 1], [3.7, 0.55, 3.5, -1], [-3.1, 1.05, 2.9, 1], [2.9, 1.1, 2.8, -1], [-1.6, 1.35, 1.9, 1], [1.5, 1.4, 1.9, -1]] as const;

const stations: Station[] = [
  { side: 6, x: ST[0]!, sif: { x: -4.9 }, sifEnd: { x: -4.5, pose: 'op' }, nat: null, dur: 6, play: (s) => {
    const a = stand(s, 0), e = s.k(3.0, 4.6), f = s.k(3.5, 4.9); blackAt(s, a.cam, 0, 'foran'); noFlight(s); gripGone(s);
    const q = kat(s, a.cam + a.kat[0], a.kat[1], { seen: s.k(1.5, 2.5), eyes: s.k(0.5, 0.75) }); s.lamp(q.x, q.y, 1.3, 0.5 * s.k(0.5, 0.9), [1, 0.85, 0.35]);
    trae(s, { now: s.now, x: a.cam + a.off, size: a.size, oeje: [e, f], blik: [lerp(0.3, -0.85, s.k(4.6, 5.1)), lerp(-0.2, 0.8, s.k(4.6, 5.1))], vrede: 0.3 * s.k(4.6, 5.4), mund: 0 });
    if (s.t > 3.4) s.pose('op'); s.lyd(0.5, 'klang', 0.3); s.lyd(3.0, 'knirk'); s.lyd(3.5, 'knirk', 0.7); s.lyd(4.6, 'brum', 0.8); s.ryst(3.0, 0.05, 1.6);
    s.burst({ kind: 'aske', at: 3.1, x: a.cam + a.off - 1.1, y: -5.4, n: 16, force: 0.9, up: -0.4, life: 2, size: 0.1, colors: ['#8B8096', '#5E5670'] });
  } },
  { side: 7, x: ST[1]!, zoom: 1.12, sif: { x: ST[1]! - 4.9 }, sifEnd: { x: ST[1]! - 3.5, pose: 'raek' }, nat: null, dur: 6.2, play: (s) => {
    const a = stand(s, 1), c = s.k(2.3, 3.9), say = (s.puls(0.3, 0.5, 0.7, 0.9) + s.puls(1.0, 1.2, 1.5, 1.8)) * 0.16; blackAt(s, a.cam, 0, 'foran'); noFlight(s);
    kat(s, a.cam + a.kat[0], a.kat[1]); grip(s, a.cam + a.kat[0], a.kat[1], c, smooth(0.45, 1, a.u));
    trae(s, { now: s.now, x: a.cam + a.off, size: a.size, oeje: [a.eyes, a.eyes], blik: [lerp(-0.85, -0.6, c), lerp(0.7, 1, s.puls(2.0, 2.5, 4.2, 4.8))], vrede: 0.3 + 0.7 * c, mund: say });
    if (s.t >= 0 && s.t < 4.5) s.sif.x = ST[1]! - 4.9; else if (s.t >= 0) { s.sif.x = ST[1]! - 4.9 + 1.4 * s.k(4.5, 5.4); if (s.t > 5) s.pose('raek'); }
    s.lyd(0.3, 'stemme'); s.lyd(1.0, 'stemme', 0.8); s.lyd(2.3, 'kravl'); s.lyd(3.0, 'knirk', 0.6); s.lyd(3.8, 'bump', 0.7); s.ryst(3.8, 0.08, 0.4); s.lyd(4.6, 'skridt');
    s.burst({ kind: 'stoev', at: 2.4, x: a.cam + a.kat[0], y: 0.4, n: 22, force: 1.8, life: 1.6, colors: ['#8C8398', '#B5B2C2'] });
  } },
  { side: 8, x: ST[2]!, sif: { x: ST[2]! - 2.4, pose: 'loeft' }, nat: null, dur: 7, play: (s) => {
    const a = stand(s, 2), X = ST[2]! - 2.4, talk = (s.puls(4.9, 5.1, 5.3, 5.5) + s.puls(5.6, 5.8, 6.3, 6.6)) * 0.2; blackAt(s, a.cam, 0, 'foran'); noFlight(s);
    kat(s, a.cam + a.kat[0], a.kat[1]); grip(s, a.cam + a.kat[0], a.kat[1], 1);
    trae(s, { now: s.now, x: a.cam + a.off, size: a.size, oeje: [a.eyes + 0.15 * s.puls(1.1, 1.3, 1.8, 2.3), a.eyes + 0.15 * s.puls(1.1, 1.3, 1.8, 2.3)], blik: [-0.9, 0.55], vrede: 0.5 + 0.5 * s.k(1, 1.4), mund: talk });
    // The one she shines on lies nearest; it flinches back to the tree.
    const q = s.p('en'), hit = s.k(0.5, 1.0), off = s.k(1.0, 1.5, 'ud'); q.shown = a.u > 0.4 && off < 1; q.plane = 'plan'; q.order = 2; q.flip = -1; q.x = ST[2]! + 3.4 + 2.4 * off; q.y = 0.55; q.alpha = smooth(0.4, 0.9, a.u) * (1 - s.k(1.35, 1.6)); bend(q, mixBend((t) => (t === 0 ? -0.5 : t < 0.5 ? 0.06 : 0.09 + 0.02 * Math.sin(s.now * 1.4 + t * 5)), (t) => -0.25 - 0.2 * Math.sin(t * 9 - s.t * 18), Math.max(0.3 * hit, off)));
    RING.forEach(([dx, dy, , d], i) => { const t0 = 2.5 + 0.17 * ((i * 7) % 10), k = s.k(t0, t0 + 0.7, 'slag'), g = grow(s, `k${i}`, k); g.x = X + dx * 1.0; g.y = top(X + dx) + dy; g.flip = d; g.plane = dy > 1 ? 'foran' : 'plan'; g.order = dy > 0.3 ? 5 + i : -6 - i; bend(g, (t) => (t === 0 ? -1.75 - 0.35 * (1 - k) : lerp(0.3, 0.045 + 0.16 * t * t, k) + 0.025 * Math.sin(s.now * 1.3 + t * 5 + i * 2))); s.lyd(t0, i % 2 ? 'kravl' : 'bump', 0.5); s.burst({ kind: 'stoev', at: t0, x: X + dx, y: dy, n: 7, force: 1.6, life: 1.1, seed: i + 3, colors: ['#8C8398', '#B5B2C2'] }); });
    if (s.t >= 0) s.pose(s.t < 1.7 ? 'raek' : s.t < 3 ? 'staa' : 'bange'); s.lantern = { k: 1 + 0.15 * s.puls(0.3, 0.8, 1.4, 2), r: lerp(0.62, 0.8, s.puls(0.3, 0.8, 1.6, 2.4)) };
    s.lyd(1.0, 'svip'); s.ryst(2.5, 0.08, 1.8); s.lyd(4.9, 'stemme'); s.lyd(5.6, 'stemme', 0.9);
  } },
  { side: 9, x: ST[3]!, sif: { x: ST[3]! - 4.9 }, nat: null, dur: 5.6, play: (s) => {
    const a = stand(s, 3), up = s.k(0.3, 1.5), snap = s.k(3.25, 3.36, 'lige'), o = (1.02 * up + 0.05 * Math.sin(s.now * 9) * s.puls(1.2, 1.5, 3, 3.2)) * (1 - snap), dark = s.k(3.34, 3.42, 'lige');
    const st: State = { now: s.now, x: a.cam + a.off, size: a.size, oeje: [a.eyes, a.eyes].map((e) => e + 0.12 * s.k(2.5, 2.8)) as [number, number], blik: [-0.8, lerp(0.75, 0.2, s.puls(2.3, 2.7, 3.2, 3.3))], vrede: 1, mund: o };
    const m = paa(st, MUND[0] + 0.1, MUND[1] + 0.1), fly = s.k(2.25, 3.1, 'lige'), hand = { x: ST[3]! - 3.5, y: -4.1 }, q = s.p('kastet');
    st.ild = 0; trae(s, st); kat(s, a.cam + a.kat[0], a.kat[1], { eyesPlane: dark > 0 ? 'foran' : 'plan' }); grip(s, a.cam + a.kat[0], a.kat[1], 1); blackAt(s, a.cam, dark, 'foran');
    q.shown = s.t >= 2.25 && dark < 1; q.plane = 'plan'; q.order = 9; q.x = lerp(hand.x, m.x, fly); q.y = lerp(hand.y, m.y, fly) - 2.6 * Math.sin(Math.PI * fly) * (1 - 0.3 * fly); q.r = 5.6 * fly; q.size = lerp(1, 0.85, fly);
    if (q.shown) { s.lantern = { k: 0, r: 0 }; s.lamp(q.x, q.y + 0.4, 6.5, 1 - dark, VARM); } else if (s.t >= 2.25) s.lantern = { k: 0, r: 0 };
    if (s.t > 0.5) s.pose('bange'); if (s.t > 1.3) s.pose('staa'); if (s.t > 1.75) s.pose('loeft'); if (s.t > 2.15 && s.t < 3.1) s.pose('kast');
    s.lyd(0.3, 'knirk'); s.lyd(0.5, 'knurre'); s.lyd(2.2, 'suk', 0.7); s.lyd(3.3, 'bid'); s.lyd(3.36, 'dunk'); s.ryst(0.3, 0.09, 1.4); s.ryst(3.3, 0.3, 0.35);
    s.burst({ kind: 'aske', at: 0.5, x: m.x, y: m.y, n: 20, force: 2, up: 0, life: 1.6, size: 0.12, colors: ['#8B8096', '#5E5670'] });
  } },
  { side: 10, x: ST[4]!, sif: { x: ST[4]! - 5.2 }, nat: { x: ST[4]! + 5, pose: 'sid', flip: -1 }, natEnd: { x: ST[4]! + 2.6, pose: 'sid', flip: -1 }, fra: { x: ST[4]! + 0.5, y: -2.8 }, farve: 0.9, dur: 7, play: (s) => {
    const a = stand(s, 4), ild = s.k(0.7, 2.4), wide = s.k(1.5, 2.1, 'ud'), free = s.k(2.6, 3.9), shut = s.k(5.5, 6.6), calm = s.k(5.4, 6.8), lit = 0.16 * s.puls(0.2, 0.5, 0.5, 0.9);
    const st: State = { now: s.now, x: a.cam + a.off, size: a.size, oeje: [Math.max(a.eyes, 1.1 * wide) * (1 - shut), Math.max(a.eyes, 1.1 * wide) * (1 - shut)], blik: [0, lerp(0.3, 0, wide)], vrede: 1 - s.k(1.4, 2), mund: lerp(0.95 * wide, 0.72, calm), ild: Math.max(lit, lerp(ild, 0.5, calm)), revner: s.k(0.5, 2.9) * (1 - 0.95 * calm), blade: s.k(3.0, 5.4, 'lige') };
    trae(s, st); noFlight(s); const u = a.u, m = paa(st, ...MUND), c = paa(st, 0, -9);
    // It follows her in the dark: first all black, then only its outline against the sky.
    if (u < 0.5) blackAt(s, a.cam, 1 - smooth(0.1, 0.5, u) * 0.18, 'foran'); else blackAt(s, a.cam, 0.82 * (1 - s.k(0.9, 2.4)), 'plan');
    const walk = s.t > 3.6, q = kat(s, a.cam + a.kat[0], a.kat[1], { eyesPlane: u < 0.5 ? 'foran' : 'plan' }); void q; if (walk) { s.p('kat').shown = false; s.p('katteoejne').shown = false; } s.nat.shown = walk;
    if (s.t >= 0) { s.nat.x = ST[4]! + 5 - 2.4 * s.k(3.8, 5.0); s.nat.y = top(s.nat.x); s.nat.flip = -1; }
    grip(s, a.cam + a.kat[0], a.kat[1], 1 - s.k(2.6, 3.5), 1 - 0.99 * s.k(4.6, 6), free);
    s.lantern = { k: 0, r: 0 }; if (s.t > 1.6) s.pose('op');
    s.lamp(m.x, m.y + 0.3, 11, 1.05 * Math.max(0.35 * lit, lerp(ild, 0.5, calm)), VARM); s.lamp(c.x, c.y, 9, 0.75 * s.k(3, 4.6) * (1 - 0.3 * calm), [1, 0.62, 0.34]); s.lamp(c.x - 5, c.y + 2, 6, 0.5 * s.k(3.2, 5), [1, 0.55, 0.3]); s.lamp(c.x + 5, c.y + 2, 6, 0.5 * s.k(3.2, 5), [1, 0.55, 0.3]);
    s.lyd(0.2, 'bump', 0.6); s.lyd(0.7, 'brum'); s.lyd(1.5, 'brag'); s.lyd(2.7, 'kravl', 0.7); s.lyd(3.1, 'sus'); s.lyd(4, 'klang', 0.6); s.lyd(5.6, 'suk'); s.ryst(0.2, 0.05, 0.4); s.ryst(1.5, 0.16, 1.1);
    s.burst({ kind: 'gnist', at: 1.55, x: m.x, y: m.y, n: 46, force: 7, up: 0.3, life: 1.8, size: 0.16 }); for (const [t, d] of [[3.4, -4], [3.8, 4], [4.3, 0]] as const) s.burst({ kind: 'blad', at: t, x: c.x + d, y: c.y + 1, n: 16, force: 3.5, up: 0.2, life: 4, size: 0.2, seed: d + 9, colors: LEAVES });
  } },
  { side: 11, x: ST[5]!, sif: { x: ST[5]! - 0.4, flip: -1 }, sifEnd: { x: ST[5]! + 5.2 }, nat: { x: ST[5]! + 2.8, pose: 'sid', flip: 1 }, natEnd: { x: ST[5]! + 2.6, pose: 'staa', flip: 1 }, dur: 8, play: (s) => {
    const a = stand(s, 5), got = s.t >= 1.75, go = s.k(2.6, 6.0), peek = s.k(6.6, 7.4), X = ST[5]!, st: State = { now: s.now, x: a.cam + a.off, size: a.size, oeje: [0, 0.72 * peek], blik: [0.95, 0.35], vrede: -0.4, mund: lerp(a.mund, 0.5, s.k(2.4, 4)), ild: a.ild * (1 - a.u), revner: 0.05 * (1 - a.u), blade: 1, lygte: !got };
    trae(s, st); noFlight(s); gripGone(s); s.p('kat').shown = s.p('katteoejne').shown = false; blackAt(s, a.cam, 0, 'foran');
    const m = paa(st, MUND[0] + 0.25, MUND[1] + 0.6), c = paa(st, 0, -9); if (!got) s.lamp(m.x, m.y, 7.5, 1, VARM);
    s.lantern = got ? { k: 1, r: 1 } : { k: 0, r: 0 }; s.lamp(c.x, c.y, 8, 0.4, [1, 0.55, 0.32]);
    if (s.t >= 0) { const near = s.k(0.3, 1.1), back = s.k(1.75, 2.5); s.sif.x = X - 0.4 - 1.9 * near + 0.5 * back + (7.0 - 0) * go; s.sif.y = top(s.sif.x); s.sif.flip = s.t < 2.55 ? -1 : 1; if (s.t > 0.9 && s.t < 2.3) s.pose('raek'); else s.pose('staa');
      s.nat.x = X + 2.8 + 0.6 * s.k(3.6, 6.2) - 0.0; s.nat.y = top(s.nat.x); s.nat.flip = 1; s.kat(s.t < 3.5 ? 'sid' : 'staa'); }
    // It licks a paw until there is somewhere to go.
    if (s.t < 3.4) s.after.push(() => { const lick = 0.5 + 0.5 * Math.sin(s.now * 5), k = s.t < 0 ? 1 : 1 - s.k(2.6, 3.3); s.nat.joint('ben4').r -= 1.25 * k; s.nat.joint('ben4').y -= 0.25 * k; s.nat.joint('hoved').r += (0.25 + 0.14 * lick) * k; s.nat.joint('hoved').y += 0.1 * k; s.nat.joint('oejne').sy *= 1 - 0.7 * k; });
    const b = s.p('blad'), f = s.k(6.3, 8, 'lige'); b.shown = s.t > 6.3; b.plane = 'plan'; b.order = -2; b.x = X - 1.3 + 0.7 * Math.sin(f * 7); b.y = lerp(-7.6, -0.25, f); b.r = 0.9 * Math.cos(f * 7) + 1.2 * f; b.size = 0.8;
    s.lyd(0.4, 'skridt'); s.lyd(1.4, 'skridt', 0.4); s.lyd(1.75, 'svup', 0.7); s.lyd(1.85, 'klang', 0.4); s.lyd(6.6, 'knirk', 0.8);
  } },
];
const set: SetDef = {
  id: '1b', ground, scene, stations,
  cast: { rod: { def: RODTRAE, plane: 'bag' }, kat: { def: NAT, order: -1 }, katteoejne: { def: eyesDef, order: 0 }, sort: { def: black, plane: 'foran', order: 80 }, kastet: { def: LYGTE, order: 9 }, blad: { def: BLAD }, en: { def: kloDef(4.6, 0.34) },
    ...Object.fromEntries(GRIP.map(([, , , len], i) => [`g${i}`, { def: kloDef(len, 0.21 + 0.03 * (i % 3), [0.45, 0, 0.5, 0.35, 0, 0.5][i]) }])), ...Object.fromEntries(RING.map(([, , h], i) => [`k${i}`, { def: kloDef(h, 0.17 + 0.025 * h, i % 3 ? 0 : 0.45) }])) },
  weather: [{ kind: 'stoev', rate: 0.1, wind: 0.12, colors: ['#D5DEE6'] }],
  lygte: { r: 7, k: 1 }, sound: [{ bed: 'skov' }], step: 'loev', music: 'rod',
};
export default set;

// Story 2, above ground: a grey field of dead straw, and a hole that is far too large. Much further right the same field at sunset, for the last page.
import { clamp, lerp, smooth, stroll } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { KANIN, moveKanin } from '../cast/kanin';
import { haand, moveMuld, MULD, muld } from '../cast/muld';
import { STOEVLE } from '../cast/sif';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { seedheads, tuft } from '../paper/flora';
import { foliage } from '../paper/forest';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { cloud, rag, sunDisc } from '../paper/heaven';
import { on, pocket, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import type { Puppet, PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

/** The stations, and how far off the evening lies. */
const A = 0, B = 18.9, C = 240, EVE = C - 26, PAN = 4.9;
const HOLES = [{ c: B + 1.6, w: 6.3 }, { c: C + 8.7, w: 4.7 }];
const S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 };
const level = (x: number) => 0.12 * Math.sin(x * 0.31) + 0.07 * Math.sin(x * 0.83 + 2);
/** 0 outside a hole, 1 in the middle of its mouth. */
const mouth = (x: number) => { let k = 0; for (const h of HOLES) { const u = Math.abs((x - h.c) / h.w); if (u < 1) k = Math.max(k, (1 - u ** 2.4) ** 0.6); } return k; };
const ground: Profile = []; for (let x = -26; x <= C + 30; x += x < 54 || x > EVE - 8 ? 0.75 : 4) ground.push([x, level(x)]);
const lip = (x: number) => level(x) + 1.75 * mouth(x);
const STRAW = ['#E9C767', '#C99A43', '#F3DC94', '#A8773A'], GOLD = ['#FFD36A', '#F0A23C', '#FFE9A4', '#C8702E'], STONE: Greys = [['#CFC8B8', '#77737A'], ['#B8AF9F', '#625E68']];
const mixHex = (a: string, b: string, k: number): RGB => mix3(hex(a), hex(b), clamp(k, 0, 1));

function path(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(21);
  for (const [x0, x1, e] of [[-26, 54, 0], [EVE - 6, C + 30, 1]] as const) {
    const pts: Pt[] = []; for (let x = x0; x <= x1; x += 0.5) pts.push([x, lip(x) + (mouth(x) > 0 ? 0.07 * Math.sin(x * 5) : 0)]); const top = on(pts), hi = e ? '#D98A45' : '#BE8450', lo = e ? '#7A3E36' : '#7C4B38';
    l.sheet(slab(pts), { paint: (x, y) => mix3(mixHex(hi, lo, (y - top(x)) / 1.5), hex(e ? '#3E2436' : '#3F2E34'), clamp((y - top(x) - 1) / 2.4, 0, 1)), shade: S, step: 0.25, fill: 1, line: INK, hatch: Hatch.slope, follow: top });
    slopeStrokes(l, r, (x) => top(x) + 0.3, x0 + 2, x1 - 2, 44, 0.9, e ? ['#FFC070', '#A65A3C'] : ['#E0B071', '#8A5538', '#CF9A5C'], 0.9);
    strata(l, { x0, x1, pts }, top, [{ k: 1.6, amp: 0.22, f: 0.34, paint: (_x, y) => mixHex(e ? '#7C3F3C' : '#754638', '#3A2730', (y - 1.5) / 1.8) }]);
    for (const x of e ? [C - 9, C - 2] : [-5, 33, 40]) pocket(l, r, x, top(x) + 1.15, 1.3, ['#D8B98C', '#A98A74', '#8C6C5C', '#C29A72']);
  }
  return l;
}
/** What is behind the front edge of a hole: the earth that was thrown up, the black, and the marks of whoever dug it. */
function pits(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(33);
  HOLES.forEach(({ c, w }, i) => {
    const e = i === 1, h = e ? 3.5 : 4.3, hi = e ? '#E59A4E' : '#BC8655', mid = e ? '#9A4F3C' : '#825240', lo = e ? '#4A2836' : '#4A3236';
    const rim = (u: number, k: number, up: number): Pt => [c + u * w * k, 0.5 - h * up * Math.max(0, 1 - Math.abs(u) ** 2.3) ** 0.62 + 0.14 * Math.sin(u * 17 + k * 9)], arch = (k: number, up: number, dx: number, dy: number, n = 22): Pt[] => [...Array.from({ length: n + 1 }, (_, j): Pt => { const q = rim((j / n) * 2 - 1, k, up); return [q[0] + dx, q[1] + dy, j % n ? undefined : 1]; }), [c + w * k + dx, 7, 1], [c - w * k + dx, 7, 1]];
    l.sheet(arch(1.36, 1.27, 0.3, 0.35, 30), { paint: (x, y) => mix3(mixHex(hi, mid, (y + h * 1.2) / (h * 0.8)), hex(lo), clamp((x - c) / w * 0.5 + 0.25, 0, 1) * 0.6), step: 0.25, fill: 0.7, shade: S, line: 0.9, hatch: Hatch.slope });
    for (let j = 0; j < 46; j++) { const u = -1.25 + 2.5 * r(), q = rim(clamp(u / 1.36, -1, 1), 1.36, 1.27), s = 0.1 + 0.22 * r(), x = q[0] + 0.3, y = Math.min(0.1, q[1] + 0.45 + 1.1 * r()); l.sheet([[x - s, y + s * 0.3], [x - s * 0.6, y - s * 0.6], [x + s * 0.4, y - s * 0.7], [x + s, y + s * 0.1], [x + s * 0.3, y + s * 0.6]], { paint: wash(r() < 0.5 ? hi : mid, lo, y - s, y + s), step: 0.1, depth: 0.1, line: 0.5, shade: { dx: 0.04, dy: 0.07, soft: 0.1, alpha: 0.3 } }); }
    // One opening inside the other, each darker.
    const DARK = [['#5B3A37', '#2E1F2A'], ['#3A2630', '#1D1520'], ['#1C1420', '#0D0A12']] as const;
    DARK.forEach(([a, b], j) => l.sheet(arch(1 - 0.14 * j, 1 - 0.1 * j, 0.32 * j, 0.5 * j, 26), { paint: j === 2 ? '#0E0A13' : wash(a, b, -h + 0.5, 0.6), step: 0.2, fill: 0.8, shade: j ? null : { dx: 0.1, dy: 0.26, soft: 0.5, alpha: 0.5 }, line: j ? 0 : 0.8, hatch: Hatch.cross }));
    // Long scratches, four and four, over the edge and in. Nothing that digs rabbit holes has such fingers.
    for (const [u, lean] of e ? [[-0.6, 0.5], [0.3, -0.1]] as const : [[-0.74, 0.62], [-0.3, 0.3], [0.2, -0.1], [0.66, -0.5]] as const) for (let f = 0; f < 4; f++) { const q = rim(u + f * 0.055, 1, 1), len = 1.25 + 0.35 * Math.sin(f * 1.1 + 0.6); l.strip([[q[0] - lean * 0.45, q[1] - 0.5], [q[0] + lean * 0.3, q[1] + len * 0.4], [q[0] + lean, q[1] + len]], (t) => 0.085 * Math.sin(Math.PI * clamp(0.08 + 0.9 * t, 0, 1)) ** 0.6, { paint: (_x, y) => mixHex(e ? '#F7B36A' : '#D9A878', '#3A2630', (y - q[1]) / len), mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); }
    for (let j = 0; j < 9; j++) { const q = rim(-0.8 + 1.6 * r(), 1, 1), len = 0.7 + 1.1 * r(), d = (r() - 0.5) * 0.8; l.strip([[q[0], q[1] - 0.15], [q[0] + d * 0.6, q[1] + len * 0.5], [q[0] + d * 0.3, q[1] + len]], (t) => 0.05 * (1.05 - t), { paint: '#8A6250', mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); }
    for (let j = 0; j < 17; j++) { const q = rim((-0.96 + 1.92 * ((j + 0.6 * r()) / 17)), 1.33, 1.27); tuft(l, r, q[0] + 0.3, q[1] + 0.4, { n: 5, h: 0.5 + 0.7 * r(), w: 0.045, lean: 0.25, paints: e ? GOLD : STRAW, shade: null }); }
  });
  return l;
}
function plants(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(4);
  for (const [x0, x1, e] of [[-16, 42, 0], [EVE, C + 20, 1]] as const) {
    const top = lip, P = e ? GOLD : STRAW;
    for (let x = x0; x < x1; x += 0.7 + 1.3 * r()) { if (mouth(x) > 0.05) { tuft(l, r, x, top(x) + 0.05, { n: 4, h: 0.3 + 0.3 * r(), w: 0.035, lean: 0.3, paints: P, shade: null }); continue; } tuft(l, r, x, top(x) + 0.1, { n: 5 + Math.floor(5 * r()), h: 0.45 + 0.75 * r() * r(), w: 0.05, lean: 0.5, paints: P, cast: true }); }
    for (const x of e ? [C - 9.4, C - 8.1, C + 3.9, C + 16] : [-9.6, 3.1, B + 10.5, B + 15]) { tuft(l, r, x, top(x) + 0.12, { n: 13, h: 1.7 + 0.5 * r(), w: 0.07, lean: 0.35, paints: P, cast: true }); seedheads(l, r, x + 0.2, top(x), 4, 2.1, P[3]!, 0.3); }
    for (const [x, w] of e ? [[C - 8.4, 0.4], [C + 1.2, 0.3]] as const : [[-2.9, 0.36], [9.4, 0.3], [B + 13, 0.5]] as const) rock(l, r, x, top(x) + 0.14, w, w * 0.7, STONE, { cast: true });
  }
  return l;
}
/** Field behind field, as rows of stubble that run together. */
function field(o: { par: number; floor: number; amp: number; hi: string; lo: string; far: string; ev: [string, string, string]; seed: number; straw: number; posts?: boolean; trees?: boolean }): LayerBuilder {
  const l = new LayerBuilder(0.2 + 0.4 * o.par), r = rng(o.seed), p = o.par, top = (x: number) => o.floor + o.amp * Math.sin(x * 0.28 + o.seed) + o.amp * 0.4 * Math.sin(x * 0.71 + 2 * o.seed);
  for (const [a, b, e] of [[A * p - 14, B * p + 15, 0], [C * p - 14, C * p + 14, 1]] as const) {
    const [hi, lo, far] = e ? [o.ev[0], o.ev[1], o.ev[2]] : [o.hi, o.lo, o.far], pts: Pt[] = []; for (let x = a; x <= b; x += 0.8) pts.push([x, top(x)]);
    if (o.trees) for (let x = a + 1; x < b; x += 1.2 + 4.5 * r()) { const n = 1 + Math.floor(3 * r()); for (let k = 0; k < n; k++) foliage(l, r, x + k * 0.75, top(x) - 0.2 - 0.25 * r(), 0.45 + 0.35 * r(), 0.42 + 0.3 * r(), 0.16, far, { crude: true, shade: null, line: 0.1 }); }
    if (o.posts) { let was: Pt | null = null; for (let x = a + 1.2; x < b; x += 2.3 + 0.5 * r()) { const y = top(x), d = (r() - 0.45) * 0.4, h = 1.25 + 0.2 * r(), q: Pt = [x + d * 0.8, y - h * 0.8]; l.strip([[x, y + 0.2], [x + d * 0.5, y - h * 0.5], [x + d, y - h]], () => 0.075, { paint: wash(e ? '#C77B4C' : '#8D8580', e ? '#5E3040' : '#55505A', y - h, y), shade: null, step: 0.4, mat: Mat.sheet, line: 0.4 }); if (was) for (const k of [0, 0.42]) l.strip([[was[0], was[1] + k], [(was[0] + q[0]) / 2, (was[1] + q[1]) / 2 + k + 0.16], [q[0], q[1] + k]], () => 0.014, { paint: e ? '#6E3A44' : '#67626C', shade: null, mat: Mat.sheet, line: 0, step: 0.4 }); was = q; } }
    l.sheet(slab(pts, 9), { paint: (x, y) => mixHex(hi, lo, (y - top(x)) / (0.8 + 2.4 * p)), shade: { dx: 0.05, dy: -0.07, soft: 0.4, alpha: 0.18 }, step: 0.3, fill: 1, depth: 1.1, hatch: Hatch.slope, follow: top });
    for (let i = 0; i < 26; i++) { const x = a + (b - a) * r(), k = 0.15 + 1.3 * p * r(), w = 0.8 + 2 * r(); l.strip([[x, top(x) + k], [x + w, top(x + w) + k * 0.95]], (t) => 0.03 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: i % 2 ? far : hi, mat: Mat.brush, shade: null, step: 0.4 }); }
    if (o.straw) for (let x = a; x < b; x += 0.34 + 0.5 * r()) tuft(l, r, x, top(x) + 0.05, { n: 4, h: o.straw * (0.5 + 0.8 * r()), w: 0.03 * (0.6 + p), lean: 0.4, paints: e ? ['#F3A94C', '#C8692E', '#FFD27C'] : [hi, far, '#D9C07C'], shade: null });
  }
  return l;
}
/** The sky of the last page, hung up in front of the grey one. */
function evening(par: number): LayerBuilder {
  const l = new LayerBuilder(0.1), m = C * par, r = rng(8);
  l.sheet([[m - 15, -30, 1], [m + 15, -30, 1], [m + 15, 6, 1], [m - 15, 6, 1]], { paint: (x, y) => { const k = clamp((y + 15) / 13, 0, 1), c = k < 0.45 ? mixHex('#4C3A66', '#B5526A', k / 0.45) : k < 0.78 ? mixHex('#B5526A', '#F28C4A', (k - 0.45) / 0.33) : mixHex('#F28C4A', '#FFD98C', (k - 0.78) / 0.22); return mix3(c, hex('#FFE7A8'), 0.55 * Math.exp(-(((x - m + 3.6) / 4.5) ** 2) - ((y + 3) / 3) ** 2)); }, shade: null, step: 0.6, fill: 0.9, line: 0 });
  sunDisc(l, m - 3.6, -3.1, 1.35, '#FFF0BE', '#FF9A4A');
  for (const [x, y, w, h, a, b] of [[-11, -8.2, 11, 1.1, '#E06A56', '#7C3F62'], [1.5, -9.6, 12, 1.2, '#C4566A', '#5C3A68'], [-6, -5.4, 13, 0.8, '#FFB45E', '#C2524E'], [3.5, -4.3, 9, 0.6, '#FFC878', '#D9604A'], [-13, -3.6, 8, 0.5, '#FFD08A', '#E27248']] as const) rag(l, r, m + x, y, w, h, [a, b], 0.25, 0.01, 1, true);
  return l;
}
function clouds(par: number): LayerBuilder {
  const l = new LayerBuilder(0.1), m = ((A + B) / 2) * par;
  cloud(l, 'bank', m - 12, -5.4, 13, 2.1, ['#B9BAC0', '#7D808C'], 0.3, { dx: 0.05, dy: 0.1, k: 1.05 }); cloud(l, 'slope', m - 2, -6.5, 15, 2.6, ['#A9ABB4', '#6C707E'], 0.35, { dx: -0.06, dy: 0.1, k: 1.05 }); cloud(l, 'thread', m - 9, -3.3, 12, 0.9, ['#DCD8CC', '#A7A6AC'], 0.2); cloud(l, 'train', m + 3, -3.7, 9, 1.1, ['#CFCCC6', '#9696A0'], 0.25); cloud(l, 'anvil', m - 10, -8.6, 24, 2.4, ['#8D909C', '#5E6272'], 0.4);
  return l;
}
const scene = (): Scene => ({
  sky: { top: hex('#6A6F7E'), mid: hex('#A3A6AE'), low: hex('#E4DCC6'), band: hex('#8B8D98'), sun: hex('#FFF1C8'), horizon: 0.72, sunAt: [0.1, 0.16, 0.4, 0.14], cloud: [0.5, 0.6, 0.1, 0.5] },
  far: [
    { paper: clouds(0.06), par: 0.06, thick: 0.02, soft: 1.8 }, { paper: evening(0.15), par: 0.15, thick: 0.01, soft: 2, free: 0.5 },
    { paper: field({ par: 0.16, floor: -1.9, amp: 0.25, hi: '#B9B7AE', lo: '#9A9896', far: '#8E909A', ev: ['#C96A4C', '#8E4650', '#7A3E58'], seed: 2, straw: 0, trees: true }), par: 0.16, thick: 0.03, haze: 0.1, soft: 1.7 },
    { paper: field({ par: 0.34, floor: -1.25, amp: 0.2, hi: '#D8C48C', lo: '#A79A80', far: '#9C907C', ev: ['#F2A04C', '#A8533E', '#8C4444'], seed: 5, straw: 0.16 }), par: 0.34, thick: 0.03, haze: 0.06, soft: 1.3 },
    { paper: field({ par: 0.6, floor: -0.72, amp: 0.14, hi: '#DDB964', lo: '#8F7350', far: '#8C6C44', ev: ['#FFB050', '#9C4A34', '#8A3E34'], seed: 9, straw: 0.42, posts: true }), par: 0.6, thick: 0.05, haze: 0.02, soft: 1 },
    { paper: pits(), par: 1, thick: 0.07, tone: [0.2, 0.8] },
  ],
  ground: { paper: path(), par: 1, thick: 0.09, push: true },
  near: [{ paper: plants(), par: 1, thick: 0.06, push: true }],
  front: [-1, 1].map((k) => bank({ x0: k < 0 ? -18 : C * 1.35 - 16, x1: k < 0 ? 46 : C * 1.35 + 16, seed: rng(k < 0 ? 12 : 64), sill: -9.5, earth: k < 0 ? ['#5E4A48', '#2C242C'] : ['#6A3440', '#2C1A2C'], stone: k < 0 ? ['#857A78', '#3E3842'] : ['#8E5050', '#3A2236'], plant: (l, x, y, s) => tuft(l, rng(Math.round(x * 10)), x, y, { n: 11, h: 1.7 * s, w: 0.085, lean: 0.35, paints: k < 0 ? ['#9A7440', '#6E5238', '#B58C4A'] : ['#B5602E', '#7A3A30', '#D9823C'], shade: null }) })),
  air: hex('#D8CFBC'), shade: hex('#2A2230'), sun: [-2, -1.6, 0.7], cast: [-0.9, 0.22, 0.3],
  light: { x: -0.5, y: -0.86, color: [1.02, 0.98, 0.92] }, grade: { warm: [1.05, 1.0, 0.93], cool: [0.97, 0.98, 1.03], sun: [0.42, 0.55] },
  night: { dark: [0.66, 0.66, 0.72], dusk: [0.84, 0.84, 0.86], deep: 0.8, calm: 0.85, sky: 1.3, hue: 0.12 }, wind: 1.1,
});

/** Straw that does what it is told: every stalk two pieces, so that it bends. */
const straw = (seed: number): PuppetDef => { const r = rng(seed), n = 9; return { free: 0.3, parts: Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * 0.13 + 0.1 * (r() - 0.5), h = 1.1 + 1.0 * r(), w = 0.045 + 0.02 * r(), c = STRAW[i % 4]!, head = i % 3 === 0; return [{ name: `a${i}`, at: [x, 0.1] as [number, number], draw: (l: LayerBuilder) => l.strip([[0, 0.05], [0, -h * 0.52]], () => w, { paint: c, shade: null, step: 0.2 }) },
  { name: `b${i}`, on: `a${i}`, at: [0, -h * 0.5] as [number, number], draw: (l: LayerBuilder) => { l.strip([[0, 0.02], [0.02, -h * 0.25], [0, -h * 0.5]], (t) => w * (1.05 - t), { paint: c, shade: null, step: 0.15 }); if (head) for (let k = 0; k < 6; k++) l.strip([[0, -h * 0.5 + k * 0.08], [(k % 2 ? 1 : -1) * 0.07, -h * 0.5 + k * 0.08 - 0.12]], (t) => 0.03 * Math.sin(Math.PI * (0.1 + 0.85 * t)), { paint: '#A8773A', shade: null, step: 0.05 }); } }]; }).flat() }; };
/** Breath one can see: warm damp that rolls, each billow on its own joint. */
const BILLOWS = 9;
const breath: PuppetDef = { free: 0.3, parts: Array.from({ length: BILLOWS }, (_, i) => ({ name: `p${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { const r = rng(70 + i); for (const k of [1, 0.74, 0.5]) { const P: Pt[] = Array.from({ length: 11 }, (_, j): Pt => { const a = (j / 11) * 6.2832, d = k * (0.85 + 0.35 * r()); return [Math.cos(a) * 2.1 * d, Math.sin(a) * 1.35 * d]; }); l.sheet(P, { paint: wash(i % 2 ? '#FBE3C2' : '#E9C6A2', i % 2 ? '#C39A7C' : '#A97C66', -1.2 * k, 1.1 * k), mat: Mat.mist, shade: null, step: 0.25, depth: 0.55, fill: 0.5, line: 0 }); } } })) };
/** One rabbit's tracks, in the earth it has trodden light: two long feet in front, two small ones behind, again and again. */
const PRINTS = 10;
const track: PuppetDef = { free: 0.5, colour: true, parts: Array.from({ length: PRINTS }, (_, i) => ({ name: `p${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { l.strip([[-0.9, 0], [0, 0], [0.9, 0]], (t) => 0.15 * Math.sin(Math.PI * clamp(0.03 + 0.94 * t, 0, 1)) ** 0.3, { paint: '#CB8C54', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); for (const [x, y, w, h] of [[0.2, -0.085, 0.19, 0.062], [0.26, 0.075, 0.19, 0.062], [-0.17, -0.02, 0.07, 0.055], [-0.36, 0.03, 0.07, 0.055]] as const) { const p: Pt[] = [[x - w, y], [x, y], [x + w, y]], q = (t: number) => h * Math.sin(Math.PI * clamp(0.14 + 0.72 * t, 0, 1)) ** 0.5; l.strip(p.map(([a, b]): Pt => [a, b + 0.026]), q, { paint: '#DF9C62', mat: Mat.ink, shade: null, step: 0.05 }); l.strip(p, q, { paint: '#33161A', mat: Mat.ink, shade: null, step: 0.05 }); } } })) };

/** All that is seen of Muld here. */
const EARS: PuppetDef = { ...MULD, parts: MULD.parts.map((p) => (/oere|hoved|snude/.test(p.name) ? p : { ...p, draw: undefined })) };
const LEAN = [[B - 10.4, 0, 0.9], [B - 8.6, 0, 1.1], [B - 6.1, 0, 0.9], [B - 4.7, 0.25, 1.1], [B - 2.2, -3.9, 1.0], [B + 0.9, -4.7, 1.2], [B + 4.6, -4.3, 1]] as const;
/** What the wind from the hole does, 1: out of it, towards her; -1: into it. */
const gust = (s: Show) => s.puls(0.9, 1.4, 2.8, 3.4) - s.puls(3.5, 4.1, 4.8, 5.6);
type Kanin = Omit<Parameters<typeof moveKanin>[1], 'now'>;
/** From one way a rabbit can be to another, k 0..1: moveKanin only knows the whole ones, and nothing alive changes from one picture to the next. */
function mellem(p: Puppet, now: number, a: Kanin, b: Kanin, k: number) {
  moveKanin(p, { ...a, now }); if (k <= 0) return; const was = Object.values(p.j).map((q) => ({ ...q })); moveKanin(p, { ...b, now });
  Object.values(p.j).forEach((q, i) => { for (const f of ['r', 'x', 'y', 'sx', 'sy'] as const) q[f] = lerp(was[i]![f], q[f], k); });
}
const KX = [-7.3, -5.65, -4.0, -2.35] as const;
const set: SetDef = {
  id: '2a', ground, scene,
  cast: { ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`spor${i}`, { def: track, order: -4 }])), ...Object.fromEntries(LEAN.map((q, i) => [`straa${i}`, { def: straw(40 + i), order: q[1] ? 2 : -3, plane: q[1] ? 'bag' as const : 'plan' as const }])), aande: { def: breath, order: -2 },
    ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`kanin${i}`, { def: KANIN, order: i === 5 ? 0 : 2 }])), muld: { def: EARS, plane: 'bag', order: 0 }, stoevle: { def: STOEVLE, order: 4 } },
  weather: [{ kind: 'stoev', rate: 0.14, wind: 0.5, colors: ['#E8DDC4'] }],
  sound: [{ bed: 'mark' }], step: 'straa', music: 'ro', // step 'straa': boots in dry straw
  stations: [
    // The camera stands well to the right of the station: so the colour stops short of the hole, and it stays grey.
    { side: 1, x: A, sif: { x: PAN - 5.2 }, nat: { x: PAN - 7.3 }, dur: 5.4, farve: 0.5, play: (s) => {
      if (s.t > 0.2) s.pose('loeft'); if (s.t > 4.6) s.pose('raek'); s.cam.x = PAN;
      s.cam.y = 1.35;
      // Five rabbits, five tracks: each has its own lane, they close in on each other, and each goes over the edge at its own place.
      for (let i = 0; i < 5; i++) {
        const q = s.p(`spor${i}`), t0 = 0.8 + i * 0.6, x0 = PAN - 3.3 - 0.35 * i, x1 = B - 5.4 + i * 1.05, y0 = 0.38 + i * 0.52; q.x = q.y = 0; q.alpha = s.t < 0 ? 0 : 1;
        const at = (u: number): [number, number] => { const x = lerp(x0, x1, u), k = smooth(0.5, 1, u); return [x, lerp(y0 + level(x), lip(x) + 0.16, k) + 0.04 * Math.sin(u * 9 + i * 2)]; };
        for (let k = 0; k < PRINTS; k++) { const u = k / (PRINTS - 1), [x, y] = at(u), [xn, yn] = at(u + 0.02), j = q.joint(`p${k}`), on = s.k(t0 + k * 0.065, t0 + 0.14 + k * 0.065, 'ud'); j.x = x; j.y = y; j.sx = j.sy = lerp(1.12, 0.9, u) * (1.4 - 0.4 * on); j.r = Math.atan2(yn - y, xn - x); j.a = on; }
        for (const k of [0, 3, 6]) s.lyd(t0 + k * 0.07, 'pote', 0.5);
      }
      s.lantern = { k: 1, r: 1 + 0.25 * s.k(0.3, 1) }; s.lamp(PAN + lerp(-2.5, 5.5, s.k(0.9, 4.2)), 0.6, 4.4, 0.85 * s.k(0.6, 1.1), [1, 0.82, 0.5]);
    } },
    { side: 2, x: B, sif: { x: B - 5.3, pose: 'raek' }, nat: { x: B - 7.0, flip: -1 }, dur: 6, play: (s) => {
      // Nat turns its back on the hole the last moment of the walk: narrow, and then wide the other way.
      { const n = s.nat, u = s.t >= 0 ? 1 : smooth(0.975, 1, (n.x - PAN + 7.3) / (B - PAN + 0.3)); n.flip = u < 0.5 ? 1 : -1; n.sx = Math.max(0.12, Math.abs(1 - 2 * u)); }
      const g = gust(s), out = s.k(0.85, 2.9, 'lige'), back = s.k(3.5, 5.3, 'lige'), q = s.t >= 0 ? 1 : clamp((s.sif.x - PAN + 5.2) / (B - PAN - 0.1), 0, 1);
      LEAN.forEach(([x, y, z], i) => { const q = s.p(`straa${i}`), late = clamp(g, -1, 1); q.x = x; q.y = (y || lip(x)) + 0.02; q.size = z; for (let k = 0; k < 9; k++) { const f = 0.13 * Math.sin(s.now * (8 + k) + k * 2) * Math.abs(late) + 0.05 * Math.sin(s.now * 1.3 + k + i), rest = (k - 4) * 0.09 + 0.12; q.joint(`a${k}`).r = lerp(rest, -Math.sign(late) * 0.85 + rest * 0.3, Math.abs(late)) + f; q.joint(`b${k}`).r = lerp(rest * 0.6, -Math.sign(late) * 0.5, Math.abs(late)) + f; } });
      const a = s.p('aande'); a.x = a.y = 0; a.shown = s.t > 0.8 && s.t < 5.6;
      for (let i = 0; i < BILLOWS; i++) { const j = a.joint(`p${i}`), lag = i * 0.11, u = stroll(clamp(out * 1.7 - lag, 0, 1)), v = stroll(clamp(back * 1.6 - (BILLOWS - 1 - i) * 0.07, 0, 1)), x1 = B - 12 + i * 1.35; j.x = lerp(lerp(B + 2.2, x1, u), B + 2.4, v); j.y = lerp(lerp(0.4, -2.3 + 1.5 * Math.sin(i * 2.4) - 0.9 * u, Math.sin(u * 1.57)), 0.6, v * v); j.r = (i % 2 ? 1 : -1) * 1.4 * u - 1.6 * v; j.sx = j.sy = lerp(0.7, 1.75 + 0.3 * (i % 3), Math.sqrt(u)) * (1 - 0.65 * v); j.a = smooth(0, 0.1, u) * (1 - 0.4 * u) * (1 - smooth(0.7, 1, v)); }
      // Her scarf, and every hair on the cat.
      if (Math.abs(g) > 0.02) s.after.push(() => { const k = Math.abs(g), f = (n: number) => 0.2 * Math.sin(s.now * 9 - n * 1.3), to = g > 0 ? 0.08 : -3.0, j = s.sif.joint('toerk1'); j.r = lerp(j.r, to - s.sif.joint('krop').r + f(0) * 0.5, k); s.sif.joint('toerk2').r = lerp(s.sif.joint('toerk2').r, f(1), k); s.sif.joint('toerk3').r = lerp(s.sif.joint('toerk3').r, f(2), k); });
      if (s.t > 0.9 && s.t < 5) s.pose(g > 0.3 ? 'bange' : 'raek'); if (s.t > 1) s.kat('hvaes');
      s.cam.x = -0.12 * g; s.lantern = { k: 1 - 0.45 * Math.max(0, g) * (0.6 + 0.4 * Math.sin(s.now * 11)), r: lerp(1.25, 1, q) }; // as wide as on the page before when she sets off
      s.lyd(0.9, 'pust', 1); s.lyd(3.5, 'suk', 0.9); s.ryst(0.95, 0.06, 1.8);
      for (let i = 0; i < 5; i++) s.burst({ kind: 'stoev', at: 0.95 + i * 0.22, x: B + 1 - i * 2.2, y: -0.9 - 0.3 * i, n: 26, force: 4.2, up: 0.3, life: 1.9, size: 0.17, seed: i + 1, colors: ['#D9B48C', '#B98E6C'] });
      s.burst({ kind: 'blad', at: 1.0, x: B - 3, y: -1, n: 16, force: 7, up: 0.7, life: 2.4, size: 0.1, colors: STRAW });
    } },
    { side: 11, x: C, sif: { x: C + 0.3 }, nat: { x: C + 2.6, pose: 'sid' }, dur: 7.1, farve: 0.1, play: (s) => {
      s.sko = [0, 1];
      for (let i = 0; i < 4; i++) { const k = s.p(`kanin${i + 1}`), at = 0.5 + i * 0.32, up = Math.max(s.puls(at, at + 0.2, at + 0.5, at + 0.75), i === 3 ? s.k(5.1, 5.35) : 0); k.x = C + KX[i]!; k.y = level(k.x) + 0.02; k.flip = i === 1 ? -1 : 1; k.size = 0.95 + 0.05 * (i % 2); mellem(k, s.now, { pose: 'sid' }, { pose: 'lyt' }, up); s.lyd(at, 'pote', 0.4); }
      // Number five: up from behind the edge, where nobody saw it, and onto the cat.
      const f = s.p('kanin5'), h = s.k(1.75, 2.55, 'lige'), cat = C + 2.6, y0 = level(cat); f.shown = s.t > 1.75; f.size = 0.82; f.flip = -1; f.x = lerp(C + 4.9, cat - 0.08, h); f.y = lerp(y0 + 2.9, y0 - 1.3, h) - 1.9 * Math.sin(Math.PI * h); f.shadow = 0; f.order = 0; if (h < 0.45) { f.plane = 'bag'; f.order = 3; }
      if (s.t < 3) mellem(f, s.now, { pose: 'hop', fase: Math.PI * h }, { pose: 'sid' }, s.k(2.55, 2.8)); else mellem(f, s.now, { pose: 'sid' }, { pose: 'lyt' }, s.k(4.9, 5.15)); if (s.t > 1.7) s.kat('staa'); s.lyd(2.5, 'pote', 1);
      // Two ears come up in the hole, and a boot.
      const m = s.p('muld'), up = s.puls(2.8, 3.75, 5.0, 6.4), fly = s.k(3.7, 5.0, 'lige'), b = s.p('stoevle'); m.flip = -1; m.size = 0.82; m.x = C + 10.1; m.y = 12.0 - 4.9 * up; m.shown = up > 0; moveMuld(m, s.now, muld({ hals: 0.1, hoved: -0.1, oereF: -2.05 + 0.35 * s.k(4.8, 5.4), oereB: -1.15 - 0.3 * s.k(4.8, 5.4), aaben: 0.95, F: haand(-2, { y: 2 }), B: haand(-1, { y: 2 }) }));
      b.shown = s.t > 3.7; b.order = 4; if (fly < 0.2) b.plane = 'bag'; if (s.t > 2.9) s.pose('op');
      s.after.push(() => { const a = s.k(3.5, 4.7), p = s.sif; p.joint('armB').r = lerp(p.joint('armB').r, -1.75, a); p.joint('underB').r = lerp(p.joint('underB').r, -0.55, a); p.solve(); const q = p.point('haandB', 0.05, 0.12), x0 = C + 7, y0 = 2.8; b.x = lerp(x0, q.x + 0.12, fly); b.y = lerp(y0, q.y + 0.78, fly) - 5.6 * 4 * fly * (1 - fly); b.r = lerp(-6.16, 0.12, fly) + 0.05 * s.k(5, 5.5) * Math.sin(s.now * 2); });
      s.lyd(3.7, 'svip', 0.8); s.lyd(5.0, 'bump', 0.7); s.ryst(5.0, 0.04, 0.2); s.burst({ kind: 'stoev', at: 3.75, x: C + 7, y: 0.6, n: 16, force: 3, size: 0.25, colors: ['#FFC98A'] });
      s.lamp(C - 6, -4.5, 15, 0.5, [1, 0.62, 0.34]); s.lantern = { k: 0.9, r: 0.8 };
    } },
  ],
};
export default set;

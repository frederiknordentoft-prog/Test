// Where she lives: a hollow tree on a hill in the blue hour, with a lamp in the window. Whoever has been read home is there.
import { smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { KANIN, moveKanin } from '../cast/kanin';
import { killingDef, moveKilling } from '../cast/killing';
import { LILLE, moveLille } from '../cast/konge';
import { RAEV, RAEVUNGE, moveRaev } from '../cast/raev';
import { SAELUNGE, moveSael } from '../cast/sael';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { column, crown, fern, limb, litter, moss, type Wood } from '../paper/forest';
import { seedheads, tuft } from '../paper/flora';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { stars } from '../paper/heaven';
import { on, slab, slopeStrokes, strata } from '../paper/land';
import type { Scene } from '../paper/scene';
import { cut, ink, type PuppetDef } from '../stage/puppet';
import type { SetDef } from '../stage/set';
import { reddet } from './reddet';
import { branches } from './skov';

const ground: Profile = []; for (let x = -34; x <= 34; x += 1.2) ground.push([x, 0.1 * Math.sin(x * 0.5) + 0.9 * smooth(7, 26, Math.abs(x)) ]);
const top = on(ground.map(([x, y]): Pt => [x, y])), S: Shade = { dx: 0.06, dy: -0.08, soft: 0.6, alpha: 0.3 };
const OAK: Wood = { light: '#C9A98C', mid: '#6F6470', shade: '#3A3A56', deep: '#1B1D34' };

/** A hill far off, with the small trees that stand along it. */
function hill(par: number, seed: number, floor: number, amp: number, c: [string, string], tree: string, h: number): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(seed), y = (x: number) => floor - amp * Math.sin(x * 0.11 / par + seed) - amp * 0.35 * Math.sin(x * 0.31 / par + seed * 2), p: Pt[] = [];
  for (let x = -24; x <= 24; x += 0.8) p.push([x, y(x)]);
  for (let x = -21; x < 21; x += h * (0.35 + 0.9 * r())) { const s = h * (0.6 + 0.7 * r()), g = y(x) + 0.08, q: Pt[] = [[x - 0.04 * s, g, 1]]; if (r() < 0.55) { const w = s * 0.2; for (let i = 0; i < 4; i++) q.push([x - w * (1 - i * 0.22), g - s * (0.14 + 0.2 * i), 1], [x - w * 0.4 * (1 - i * 0.2), g - s * (0.3 + 0.19 * i), 1]); q.push([x, g - s, 1]); for (let i = 3; i >= 0; i--) q.push([x + w * 0.4 * (1 - i * 0.2), g - s * (0.3 + 0.19 * i), 1], [x + w * (1 - i * 0.22), g - s * (0.14 + 0.2 * i), 1]); } else { const w = s * 0.26, m = g - s * 0.62; q.push([x - 0.03 * s, m + w, 1]); for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.7 + 1.6 * (i / 10)); q.push([x + Math.cos(a) * w * (1 + 0.12 * Math.sin(i * 2.3)), m + Math.sin(a) * w * 1.15 * (1 + 0.1 * Math.sin(i * 3.1))]); } q.push([x + 0.03 * s, m + w, 1]); } q.push([x + 0.04 * s, g, 1]); l.sheet(q, { paint: tree, shade: null, step: 0.12, depth: 0.12, line: 0.15 }); }
  l.sheet(slab(p, 9), { paint: (x, v) => mix3(hex(c[0]), hex(c[1]), Math.min(1, Math.max(0, (v - y(x)) / 2.2))), shade: S, step: 0.3, fill: 1, depth: 1.1, hatch: Hatch.slope, follow: y }); slopeStrokes(l, r, y, -20, 20, 26, 0.8, [c[1], tree], 0.6);
  return l;
}
function moon(): LayerBuilder {
  const l = new LayerBuilder(0.1), x = -0.55, y = -7.6, r = 0.95; stars(l, rng(4), 90, -14, 14, -17, -4.2); l.glow(x, y, 5, 4.4, '#3A4A5E');
  l.sheet(Array.from({ length: 22 }, (_, i): Pt => { const a = (i / 22) * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), { paint: (a, b) => mix3(hex('#FFF6DA'), hex('#E8D3A6'), Math.min(1, Math.hypot(a - x + 0.3, b - y + 0.3) / 1.5)), shade: null, step: 0.12, depth: 0.55, fill: 0.5, line: 0 });
  for (const [a, b, s] of [[-0.3, -0.25, 0.26], [0.25, 0.15, 0.2], [-0.1, 0.45, 0.16]] as const) l.sheet(Array.from({ length: 8 }, (_, i): Pt => { const q = (i / 8) * 6.2832; return [x + a + Math.cos(q) * s, y + b + Math.sin(q) * s * 0.8]; }), { paint: '#D6BE96', mat: Mat.mist, shade: null, step: 0.08, depth: 0.2, line: 0 });
  return l;
}
function earth(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(6), pts = ground.map(([x, y]): Pt => [x, y]);
  l.sheet(slab(pts), { paint: (x, y) => mix3(mix3(hex('#7E9A74'), hex('#3F6064'), Math.min(1, Math.max(0, (y - top(x)) / 1.5))), hex('#1E2E48'), Math.min(1, Math.max(0, (y - top(x) - 0.9) / 2.4))), shade: S, step: 0.25, fill: 1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.3, -30, 32, 54, 0.9, ['#A9BE8A', '#45686A', '#8DAB80']); strata(l, { x0: -34, x1: 34, pts }, top, [{ k: 1.8, amp: 0.25, f: 0.3, paint: wash('#37506088'.slice(0, 7), '#1C2A42', 1.4, 3.6) }]);
  moss(l, r, -12, -2, top, 0.26, ['#A8BC78', '#3F6058'], { line: INK, puff: 0.04 }); return l;
}
/** The tree: as wide as a room, and there is one in it. */
function oak(): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(21), X = 5.3;
  for (const [x, y, a, len, w] of [[X - 1.1, -7.6, Math.PI + 0.32, 5.4, 0.5], [X + 1.2, -8.2, -0.25, 5, 0.5], [X - 0.4, -9.2, -1.9, 5, 0.45], [X + 0.5, -9.4, -1.1, 5.4, 0.42]] as const) branches(l, r, x, y, a, len, w, '#3D3B56', 3, 0.42);
  column(l, r, { x: X, w: 1.75, foot: 0.6, top: -15, lean: -0.4, flare: 0.8, tones: OAK, sun: -0.5, ridges: 9, cracks: 10, line: 0.8, knots: [{ x: X + 0.9, y: -5.6, s: 0.5 }], show: [-15, 1] });
  for (const [a, b, w] of [[[X - 2.2, -0.5], [X - 4.3, 0.34], 0.36], [[X + 2, -0.5], [X + 4.4, 0.4], 0.38]] as const) limb(l, r, { pts: [[a[0], a[1]], [(a[0] + b[0]) / 2, -0.24], [b[0], b[1]]], w: [w, 0.07], tones: OAK, sun: { x: -0.5, y: -0.86 }, rings: 3, line: 0.6 });
  // The door, a round window, and the lamp behind it.
  const door: Pt[] = [[X - 1.28, 0.14, 1], [X - 1.3, -1.9], [X - 0.92, -2.75], [X - 0.36, -3.0], [X + 0.18, -2.7], [X + 0.5, -1.9], [X + 0.46, 0.12, 1]];
  cut(l, door, { paint: wash('#8C5A3C', '#4E3238', -3, 0.1), fill: 0.3, shade: null }, 0.06); for (const x of [X - 0.96, X - 0.62, X - 0.26, X + 0.12]) ink(l, [[x, -2.5 - 0.2 * Math.sin((x - X + 1.2) * 2)], [x + 0.02, -1.2], [x, 0.05]], 0.018, { open: true, paint: '#3A2430' });
  ink(l, [[X - 1.16, -2.1], [X - 0.7, -2.06], [X - 0.34, -2.12]], 0.04, { open: true }); ink(l, [[X - 1.18, -0.6], [X - 0.72, -0.57], [X - 0.36, -0.62]], 0.04, { open: true });
  l.sheet([[X + 0.2, -1.32], [X + 0.28, -1.41], [X + 0.36, -1.32], [X + 0.28, -1.23]], { paint: '#E3B766', shade: null, step: 0.03, depth: 0.1 });
  l.glow(X + 0.34, -4.5, 2.6, 2.3, '#6A4A1E'); const pane = Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 6.2832; return [X + 0.34 + Math.cos(a) * 0.68, -4.5 + Math.sin(a) * 0.7]; });
  l.sheet(pane, { paint: (x, y) => mix3([1, 0.94, 0.72] as RGB, hex('#F2A43C'), Math.min(1, Math.hypot(x - X - 0.25, y + 4.35) / 0.8)), mat: Mat.ink, shade: null, step: 0.08, depth: 0.3, fill: 0.2, line: 0 }); ink(l, pane, 0.075, { paint: '#3A2430' }); ink(l, [[X + 0.34, -5.2], [X + 0.35, -3.8]], 0.035, { open: true, paint: '#3A2430', taper: false }); ink(l, [[X - 0.34, -4.5], [X + 1.02, -4.49]], 0.035, { open: true, paint: '#3A2430', taper: false });
  // What she sits on.
  limb(l, r, { pts: [[-3.3, -0.24], [-1.9, -0.3], [-0.5, -0.26]], w: [0.44, 0.4], tones: OAK, sun: { x: -0.4, y: -0.9 }, rings: 5, line: 0.7 }); cut(l, [[-3.5, -0.24], [-3.3, -0.66], [-3.08, -0.24], [-3.3, 0.19]], { paint: '#CDA987', shade: null }, 0.035); ink(l, [[-3.4, -0.24], [-3.3, -0.46], [-3.2, -0.24], [-3.3, -0.04]], 0.014, { paint: '#6B4A3E' });
  return l;
}
function leaves(): LayerBuilder { const l = new LayerBuilder(0.4), r = rng(31), P = ['#9BB98A', '#4F7A72', '#25405A'] as const, sun = { x: -0.6, y: -0.8 }; crown(l, r, 1.0, -11.2, 3.6, 1.9, 0.34, P, sun, { n: 11 }); crown(l, r, 6.2, -12.6, 4.6, 2.3, 0.36, P, sun, { n: 13 }); crown(l, r, 10.6, -10.9, 3.4, 1.9, 0.34, P, sun, { n: 10 }); return l; }
function meadow(): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(12); for (let x = -30; x < 30; x += 0.7 + 1.5 * r()) if (x < 2.6 || x > 8) tuft(l, r, x, top(x) + 0.08, { n: 5 + Math.floor(4 * r()), h: 0.28 + 0.4 * r(), w: 0.035, lean: 0.35, paints: ['#A8C08A', '#5D8676', '#D2D39A'], cast: true });
  for (const [x, h] of [[-9.6, 1.1], [-13, 1], [9.9, 1.2], [13, 1]] as const) fern(l, r, x, top(x) + 0.1, h, ['#7FA37A', '#4E7A6E', '#A9BE86'], { cast: true }); for (const x of [-7.4, -11.4, 11.4]) seedheads(l, r, x, top(x) + 0.1, 5, 1.5, '#D9CDA2'); litter(l, r, -14, 14, top, 34, 0.2, ['#D9A24A', '#B5682E', '#8FA070']); return l;
}
function near(): LayerBuilder { const l = new LayerBuilder(0.3, false), r = rng(70); for (let x = -26; x < 26; x += 1 + 2.2 * r()) tuft(l, r, x, 0.7, { n: 9, h: 1.3 + 1.2 * r(), w: 0.08, lean: 0.35, paints: ['#1E3046', '#2A4254', '#17243A'] }); l.sheet(slab(Array.from({ length: 44 }, (_, i): Pt => [-28 + i * 1.3, -0.9 + 0.5 * Math.sin(i * 0.8)]), 6), { paint: wash('#22344A', '#111B2E', -1.2, 1.5), shade: S, step: 0.3, depth: 0.6 }); return l; }
const scene = (): Scene => ({
  sky: { top: hex('#14213F'), mid: hex('#2F5570'), low: hex('#B9C79E'), band: hex('#5E8790'), sun: hex('#F2DDA0'), horizon: 0.66, sunAt: [-0.3, 0.1, 0.35, 0.16], cloud: [0.35, 0.5, 0.6, 0.3], bare: [0.93, 0.95, 0.9] },
  far: [{ paper: moon(), par: 0.04, thick: 0.02, free: 0.9 }, { paper: hill(0.14, 3, -2.5, 0.5, ['#8FA99A', '#6E9192'], '#557C86', 1.1), par: 0.14, thick: 0.03, haze: 0.14, soft: 1.6 }, { paper: hill(0.32, 7, -1.5, 0.5, ['#6B8F84', '#436A74'], '#345A68', 1.9), par: 0.32, thick: 0.04, haze: 0.06, soft: 1.2 }, { paper: hill(0.6, 5, -0.5, 0.4, ['#57806F', '#2F5260'], '#27465A', 3), par: 0.6, thick: 0.06, haze: 0.02 }],
  ground: { paper: earth(), par: 1, thick: 0.09, push: true }, near: [{ paper: leaves(), par: 1, thick: 0.07 }, { paper: oak(), par: 1, thick: 0.08 }, { paper: meadow(), par: 1, thick: 0.06, push: true }], front: [{ paper: near(), par: 1.3, thick: 0.08, soft: 3.2, sill: -9.5, tone: [0.2, 0.46] }],
  air: hex('#A9BDA6'), shade: hex('#101A33'), sun: [-6, -4, 0.5], cast: [0.9, 0.24, 0.32], light: { x: -0.5, y: -0.86, color: [0.98, 1.0, 1.0] }, grade: { warm: [1.05, 1.0, 0.92], cool: [0.94, 0.99, 1.05], sun: [0.68, 0.55] },
  night: { dark: [0.44, 0.54, 0.70], dusk: [0.8, 0.8, 0.83], deep: 0.9, calm: 0.9, sky: 1.3, hue: 0.12 }, wind: 0.5,
});
/** A washtub, for a guest from the sea. */
const tub: PuppetDef = { free: 0.3, shadow: 1.1, parts: [{ name: 'kar', at: [0, 0], draw: (l) => {
  cut(l, [[-1.2, -0.85, 1], [1.2, -0.85, 1], [1.02, 0, 1], [-1.02, 0, 1]], { paint: wash('#9FB2B4', '#546A7C', -0.9, 0), fill: 0.3 }, 0.04); for (const y of [-0.62, -0.2]) ink(l, [[-1.15 + 0.2 * (y + 0.85), y], [0, y + 0.05], [1.15 - 0.2 * (y + 0.85), y]], 0.03, { open: true, taper: false }); ink(l, [[-1.26, -0.86], [0, -0.82], [1.26, -0.86]], 0.05, { open: true, taper: false });
} }] };
const rabbits = [[-6.1, 1], [-5.2, -1], [-7.4, 1], [2.1, -1], [-8.5, 1]] as const, cats = [['roed', 7.9, -0.02, 1], ['hvid', 9.0, 0, -1], ['stribet', 3.3, -0.1, -1]] as const;
const hjem: SetDef = {
  id: 'hjem', ground, scene,
  cast: { ...Object.fromEntries(rabbits.map((_, i) => [`k${i}`, { def: KANIN, order: -4 + (i % 2) }])), ...Object.fromEntries(cats.map(([k]) => [k, { def: killingDef(k), order: 2 }])), raev: { def: RAEV, order: -6 }, unge: { def: RAEVUNGE, order: -5 }, sael: { def: SAELUNGE, order: -3 }, kar: { def: tub, order: -2 }, lille: { def: LILLE, order: 3 } },
  weather: [{ kind: 'gnist', rate: 0.035, wind: 0.1, colors: ['#E8E29A', '#CFE08A'] }], sound: [{ bed: 'mark', level: 0.6 }], music: 'ro',
  stations: [{ side: 1, x: 0, sif: { x: -1.7, pose: 'sid' }, nat: { x: 0.8, pose: 'sid', flip: -1 }, dur: 1, play: (s) => {
    const has = (n: number) => reddet.has(n), t = s.now; s.nat.shown = has(1); s.lamp(5.6, -4.4, 5.5, 0.85 + 0.04 * Math.sin(t * 2.1), [1, 0.76, 0.4]); s.sif.y -= 0.1;
    rabbits.forEach(([x, d], i) => { const p = s.p(`k${i}`), ear = Math.sin(t * 0.37 + i * 2) > 0.55; p.shown = has(2); p.x = x; p.y = top(x) + 0.04; p.flip = d; p.size = 0.92; moveKanin(p, { pose: ear ? 'lyt' : 'sid', now: t + i * 1.7, graa: 0 }); });
    const f = s.p('raev'), u = s.p('unge'); f.shown = u.shown = has(3); f.x = -9.6; f.y = top(-9.6) + 0.02; u.x = -4.1; u.y = top(-4.1) + 0.04; u.flip = 1; moveRaev(f, { pose: 'sid', now: t }); moveRaev(u, { pose: 'sid', now: t + 2 });
    cats.forEach(([k, x, y, d], i) => { const p = s.p(k); p.shown = has(4); p.x = x; p.y = top(x) + y; p.flip = d; moveKilling(p, { pose: i === 1 ? 'staa' : 'sid', now: t + i * 2.3 }); });
    const o = s.p('lille'); o.shown = has(6); o.x = 4.55; o.y = top(4.55) + 0.14; o.size = 1.1; moveLille(o, { pose: 'staa', now: t, groen: 1, vendt: 1 });
    const q = s.p('sael'), b = s.p('kar'); q.shown = b.shown = has(5); b.x = 11.4; b.y = top(11.4) + 0.05; q.x = 11.3; q.y = b.y - 0.55; q.flip = -1; q.size = 0.8; moveSael(q, { pose: 'op', now: t });
  } }],
};
export default hjem;

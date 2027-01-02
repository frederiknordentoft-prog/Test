// Story 3, out in the bog and home again: tussocks and reeds in black water, Slam, and at last firm ground in the first light.
import { clamp, lerp, smooth, stroll } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { RAEV, RAEVUNGE, moveRaev } from '../cast/raev';
import { LYGTE } from '../cast/sif';
import { moveRinge, moveSlam, ringDef, SLAM } from '../cast/slam';
import { INK, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { caps, fern, moss } from '../paper/forest';
import { tuft } from '../paper/flora';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on } from '../paper/land';
import type { Scene } from '../paper/scene';
import type { Puppet, PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';
import { brink, dis, efter, HIMMEL, kant, klynge, KRUS, LUFT, maane, maaneglans, MAANELYS, maanelys, mose, MOSELYS, moveKrus, moveLuft, moveSiv, sifDel, SIV, sivDef, spejl, spejlCast, trin, VAND, vand } from './3a';

const ST = [0, 24, 48.5, 73], LAND = 68.5, LYS: Shade = { dx: 0.06, dy: -0.06, soft: 0.3, alpha: 0.3 };
// Tussock by tussock: firm enough to step on, water between them.
const TUER = [[-14, 2.6], [-9.2, 2.1], [-4.7, 2.9], [0.6, 2.9], [5.0, 1.6], [8.5, 2.1], [12.9, 2.5], [18.7, 3.3], [23.6, 1.7], [27.0, 2.0], [31.6, 2.7], [36.2, 1.9], [42.6, 3.5], [47.5, 1.6], [50.8, 1.9], [55.2, 2.7], [59.6, 1.8], [63.4, 2.3]] as const;
const tue = (x: number) => { let y = 0.62; for (const [m, w] of TUER) { const u = Math.abs(x - m) / (w * 0.92); if (u < 1) y = Math.min(y, 0.62 - 0.72 * (1 - u ** 3.4) ** 0.8); } const k = clamp((x - LAND + 2) / 3, 0, 1); return lerp(y, -0.05 + 0.06 * Math.sin(x * 0.8) - 0.012 * Math.max(0, x - 74), k); };
const vaad = (x: number) => smooth(LAND - 2, LAND - 4, x);
const ground: Profile = []; for (let x = -24; x <= 100; x += 0.4) ground.push([x, tue(x)]);
const top = on(ground.map(([x, y]): Pt => [x, y])), SOD: [string, string, string] = ['#8D9A54', '#4F5B3A', '#1B2822'];

function jord(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(23); vand(l, r, -32, 104); maaneglans(l, r, ST.slice(0, 3), -3.6);
  for (const [x, h, n] of [[7.6, 3.8, 9], [13, 4.9, 11], [33, 4.5, 10], [37.5, 3.4, 8], [57.5, 4.6, 10], [61.5, 3.4, 8]] as const) klynge(l, r, x, -0.05, n, h, 2.2, SIV);
  for (const [m, w] of TUER) {
    // Its image, its foot, its head, and the hair on it.
    l.sheet([[m - w * 1.02, 1.0], [m, 0.9], [m + w * 1.02, 1.0], [m + w * 0.8, 1.8], [m + w * 0.15, 2.5], [m - w * 0.5, 2.3], [m - w * 0.9, 1.6]], { paint: '#050E0F', mat: Mat.mist, shade: null, step: 0.3, depth: 0.55, fill: 0.5, line: 0, drift: 0.05 });
    const c: Pt[] = [[m - w * 0.72, 1.1], [m - w * 0.86, 0.72], [m - w * 0.95, 0.5]]; for (let k = 1; k < 11; k++) { const x = m + w * (-0.94 + (1.88 * k) / 11); c.push([x, top(x)]); } c.push([m + w * 0.95, 0.5], [m + w * 0.86, 0.72], [m + w * 0.74, 1.1], [m + w * 0.3, 1.2], [m - w * 0.4, 1.19]);
    l.sheet(c, { paint: (_x, y) => (y < 0.45 ? mix3(hex(SOD[0]), hex(SOD[1]), clamp((y + 0.1) / 0.5, 0, 1)) : mix3(hex(SOD[1]), hex(SOD[2]), clamp((y - 0.45) / 0.45, 0, 1))), shade: LYS, step: 0.16, fill: 0.5, depth: 0.55, line: INK });
    for (let k = 0; k < 30; k++) { const u = -0.97 + (1.94 * (k + r())) / 30, x = m + w * u, y = top(x) + 0.03 + 0.14 * r(), h = (0.3 + 0.45 * r()) * (1 + 0.5 * Math.abs(u)), d = u * 0.3; l.strip([[x, y], [x + d * 0.6, y + h * 0.5], [x + d * 0.75 + 0.05 * (r() - 0.5), Math.min(y + h, 1.12)]], (t) => 0.045 * (1 - t) ** 0.8 + 0.006, { paint: ['#7F8F4E', '#A5A65A', '#4C6040', '#C0B568'][k % 4]!, line: 0.4, shade: null, step: 0.2 }); }
    l.strip([[m - w * 0.95, 1.1], [m - w * 0.3, 1.22], [m + w * 0.5, 1.21], [m + w * 0.98, 1.08]], (t) => 0.018 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) + 0.004, { paint: '#C3CFAE', line: 0, shade: null, step: 0.3 });
  }
  brink(l, r, LAND - 1.6, 104, -1, top, { sod: ['#B7AE58', '#5A5A36'], peat: ['#6A5A3C', '#473F30', '#171F20'], hair: ['#C9B65E', '#8F9A4C', '#E0C878', '#6F7F44'], rod: '#B09A66' });
  return l;
}
function vaekst(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(31), G = ['#8A9A4E', '#5C7A48', '#B3A95A'];
  for (const [m, w] of TUER) for (const u of [-0.85, -0.45, 0.1, 0.55, 0.9]) tuft(l, r, m + u * w, top(m + u * w) + 0.1, { n: 6, h: (Math.abs(u) > 0.7 ? 1.0 : 0.4) * (0.7 + 0.6 * r()), w: 0.04, lean: 0.2, paints: G, shade: null });
  for (let x = LAND; x < 98; x += 0.9 + 1.5 * r()) tuft(l, r, x, top(x) + 0.08, { n: 6, h: 0.35 + 0.5 * r(), w: 0.04, lean: 0.3, paints: ['#B7B05C', '#7F8E4A', '#D8C272'], shade: null, cast: true });
  for (const [x, h] of [[80.2, 1.5], [83, 1.1], [86, 1.6]] as const) fern(l, r, x, top(x) + 0.1, h, ['#B98A42', '#8F7A3E', '#D8A850'], { cast: true, lean: -0.1 });
  moss(l, r, 69.2, 72.4, top, 0.2, ['#A9A94E', '#5E6A3C'], { puff: 0.04 }); caps(l, r, 79, top(79), 3, 0.42, '#C9793A', '#F0DEC4', true);
  return l;
}
const scene = (): Scene => ({
  sky: HIMMEL,
  far: [
    { paper: maane(-3.6, -5.6, 1.6), par: 0.03, thick: 0, haze: 0.06, soft: 7, free: 0.55 },
    { paper: mose({ par: 0.12, seed: 14, x0: 0, x1: 73, floor: -1.95, tree: '#9DB59A', mist: '#E9E4C2', water: ['#EDE6C4', '#C9D2B0'], dead: 0.7, rush: 1.6, h: 4.4 }), par: 0.12, thick: 0.02, haze: 0.2, soft: 2 },
    dis(-3.2, 0, 73, 0.2, 81, { h: 1.9, gap: 5 }),
    { paper: mose({ par: 0.3, seed: 19, x0: 0, x1: 73, floor: -1.55, tree: '#6B9080', mist: '#CFD9B8', water: ['#D5DCBC', '#A3B79A'], dead: 0.45, rush: 1.3, h: 6, gry: 28.4 }), par: 0.3, thick: 0.03, haze: 0.1, soft: 1.4 },
    dis(-2.4, 0, 73, 0.42, 82, { h: 1.7, gap: 7 }),
    { paper: mose({ par: 0.56, seed: 27, x0: 0, x1: 73, floor: -1.12, tree: '#3C6155', mist: '#9DB49A', water: ['#B4C4A4', '#8FA68C'], dead: 0.34, rush: 1.1, h: 8 }), par: 0.56, thick: 0.05, haze: 0.05, soft: 1 },
    dis(-1.2, 0, 73, 0.74, 83, { h: 0.8, gap: 9 }),
  ],
  ground: { paper: jord(), par: 1, thick: 0.08, push: true },
  near: [{ paper: vaekst(), par: 1, thick: 0.06, push: true }],
  front: [kant(ST, 91)],
  ...MOSELYS,
});

const P1 = -0.5, VED = -1.6, P2 = 19.7, P3 = 43.9, KURV = -4.75;
// How feet go over the tussocks: a step is longer than the gap between two of them, so nobody falls into it and jolts up again.
const X0 = -24, TRIN = 0.1, N = 1240, near = (f: (i: number) => number, join: (v: number[]) => number) => (i: number) => join(Array.from({ length: 15 }, (_, k) => f(clamp(i + k - 7, 0, N)))), HOEJ = Array.from({ length: N + 1 }, (_, i) => tue(X0 + i * TRIN)), TOP = HOEJ.map((_, i) => near((k) => HOEJ[k]!, (v) => Math.min(...v))(i)), STI = TOP.map((_, i) => near((k) => TOP[k]!, (v) => v.reduce((a, b) => a + b) / v.length)(i));
const sti = (x: number) => { const q = clamp((x - X0) / TRIN, 0, N - 1e-6), i = Math.floor(q); return lerp(STI[i]!, STI[i + 1]!, q - i); }, paaTuer = (...who: Puppet[]) => { for (const p of who) p.y = p.mem.ground = sti(p.x); };
/** How far the time of a walk has come when this much of the way is behind her: stroll backwards. */
const tid = (u: number, r = 0.22) => { const v = Math.min(u, 1 - u) * (1 - r), q = v < r / 2 ? Math.sqrt(2 * r * Math.max(0, v)) : v + r / 2; return u < 0.5 ? q : 1 - q; };
/** The cub's hind legs: from sitting (0) to hanging over an arm (1). */
function ben(u: Puppet, k: number) { for (const n of ['1', '2']) { const b = u.joint(`ben${n}`), f = u.joint(`fod${n}`); b.r = lerp(b.r, 0.25, k); b.y = lerp(b.y, 0.24, k); f.r = lerp(f.r, 0.5, k); f.sy = lerp(f.sy, 0.8, k); f.sx = lerp(f.sx, 1, k); } }
/** The cub in her arms: the near one goes round it, the far hand has the lantern, low or high (lift). from: where the cub sat before she took it (k 0..1). slip 0..1: she lets go of it again. */
function favn(s: Show, o: { lift?: number; from?: number; k?: number; ryst?: number; slip?: number }) {
  const q = s.sif, j = (n: string) => q.joint(n), lift = o.lift ?? 0, hold = 1 - (o.slip ?? 0), was = q.point('lygte', 0, 0), f = q.flip, k = o.from === undefined ? 1 : clamp(o.k ?? 1, 0, 1), t = hold * k;
  j('arm').r = lerp(j('arm').r, -0.3, t); j('under').r = lerp(j('under').r, -1.2, t); j('armB').r = lerp(j('armB').r, lerp(-1.0, -2.2, lift), t); j('underB').r = lerp(j('underB').r, lerp(-0.45, 0.1, lift), t); q.solve();
  const u = s.p('unge'), a = s.p('arm'), l = s.p('loes'), h = q.point('krop', 0.3 - 0.16 * lift, -0.42 + 0.14 * lift), g = q.point('haandB', 0.02, 0.12);
  moveRaev(u, { pose: 'sid', now: s.now, mudder: 1, ryst: lerp(1, o.ryst ?? 0.5, k), ned: lerp(0.8, 0.35, k) }); ben(u, k);
  u.shown = true; u.alpha = 1; u.size = lerp(1.2, 1, k); u.order = 2; u.flip = o.from === undefined ? f : -f as 1 | -1; u.r = 0.1 * u.flip * k; u.x = lerp(o.from ?? 0, h.x, k); u.y = lerp(top(o.from ?? 0), h.y + 0.62, k); u.shadow = 0.55 * (1 - k);
  efter(a, q); a.order = 3; a.shown = true; a.joint('lygte').a = 0; l.shown = true; l.order = 3.5; l.flip = f; l.x = lerp(was.x, g.x, t); l.y = lerp(was.y, g.y, t); l.r = 0.07 * Math.sin(s.now * 2.1); l.joint('lys').a = Math.min(1, s.lantern.k);
  // The light goes where the lantern went.
  const p0 = q.point('haand', 0, 0), px = q.point('haand', 1, 0), py = q.point('haand', 0, 1), ax = px.x - p0.x, ay = px.y - p0.y, bx = py.x - p0.x, by = py.y - p0.y, d = ax * by - ay * bx || 1, dx = l.x - p0.x, dy = l.y - p0.y; j('lygte').x = (dx * by - dy * bx) / d - 0.02; j('lygte').y = (ax * dy - ay * dx) / d - 0.14; s.p('glimt').x = l.x;
  j('arm').a = 0; q.solve();
}
/** Everything Slam is, at x; op: how far it is out of the water. */
function rejs(s: Show, x: number, op: number, o: Parameters<typeof moveSlam>[1], y = -0.35) { const q = s.p('slam'); q.plane = 'bag'; q.x = x; q.y = y + 13.5 * (1 - op); q.shown = op > 0.01; moveSlam(q, o); const d = s.p('dyb'); d.x = x; d.y = 0; d.order = -9; d.alpha = clamp(op * 1.6, 0, 1); d.shown = op > 0.01; }
const ring = (s: Show, x: number, k: number, r = 5.4) => { const a = s.p('krus'), b = s.p('krus2'); a.x = b.x = x + 0.2; a.y = -0.36; b.y = -0.3; a.plane = b.plane = 'plan'; a.order = b.order = -6; a.sy = b.sy = 0.2; a.alpha = b.alpha = k; moveKrus(a, k > 0 ? s.now : -9, { r, tid: 3.2, evig: k > 0 }); moveKrus(b, k > 0 ? s.now + 0.5 : -9, { r: r * 1.15, tid: 4.1, evig: k > 0 }); };
const ALLE = ['slam', 'unge', 'arm', 'krus', 'krus2', 'lyd', 'svar', 'raev', 'blaa', 'loes'] as const;
const skjul = (s: Show, but: readonly (typeof ALLE)[number][]) => { for (const n of ALLE) if (!but.includes(n)) s.p(n).shown = false; };
const SIVX = [[-7.4, 0.7], [-6.2, 1.0], [-5.3, 0.85], [-9.0, 0.9], [-3.9, 0.35], [-2.9, 0.3]] as const;
/** The wall of reeds opens like a curtain: what stands left of the cub goes left, before it; the rest right, behind Sif. */
const siv = (s: Show, skil: number) => SIVX.forEach(([x, y], i) => { const q = s.p(`siv${i}`), d = x < KURV ? -1 : 1; q.x = x + d * (d < 0 ? 2.5 - 0.3 * (x + 9) : 1.9) * skil; q.y = y; q.order = d < 0 ? 4 + i : -3; if (d > 0) q.joint('fod').a = 0; q.joint('fod').sy = 0.75; moveSiv(q, s.now, d * (d < 0 ? 0.55 : 0.8) * skil, 0); });

/** The dark of its body on the water it stands in, and the water it has pushed up, in broken rims. */
const DYB: PuppetDef = { free: 0.1, parts: [{ name: 'd', at: [0, 0], draw: (l) => { const r = rng(44); for (const [w, h] of [[8.6, 0.5], [7.2, 0.36]] as const) l.glow(0.3, -0.42, w, h, '#0000FF', Mat.shadow); for (let i = 0; i < 26; i++) { const a = Math.PI * (0.03 + 0.94 * ((i + r()) / 26)), k = 1 + 0.16 * r(), w = 0.35 + 0.8 * r(), x = 0.3 - Math.cos(a) * 7.3 * k, y = -0.55 + Math.sin(a) * 0.3 * k; l.strip([[x - w, y - 0.02 * Math.cos(a)], [x, y + 0.03], [x + w, y + 0.02 * Math.cos(a)]], (t) => 0.026 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) + 0.003, { paint: i % 3 ? '#8FA67C' : '#D3DEB0', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); } } }] };
/** Foul light behind it, so that one sees how big it is. */
const GROEN: PuppetDef = { parts: [{ name: 'g', at: [0, 0], draw: (l) => { l.glow(-0.5, -6.2, 13, 8, '#55682A'); l.glow(-1, -5.6, 9.5, 6.5, '#7C8E36'); l.glow(0, -0.8, 12, 1.5, '#8E9C4A'); } }] };
/** Daybreak: rose and violet high up, then gold, and long thin clouds that are lit from below. */
const DAGGRY: PuppetDef = { free: 1, parts: [
  { name: 'rod', at: [0, 0], draw: (l) => { l.glow(-5, -11, 24, 6.5, '#7A4E86'); l.glow(-7, -6.2, 13, 5.5, '#A8627E'); l.glow(-6.5, -4.6, 9, 4.5, '#C47A72'); l.glow(-7, -3, 13, 3.4, '#DB8E74'); l.glow(2, -8.6, 23, 5, '#C4607E'); l.glow(3, -6.4, 21, 4.4, '#E8745E'); l.glow(3, -5, 19, 4.6, '#F08A58'); } },
  { name: 'guld', at: [0, 0], draw: (l) => { const r = rng(12); l.glow(3.5, -4, 17, 3.8, '#FFA452'); l.glow(4.3, -2.4, 12.5, 2.9, '#FFC46A'); l.glow(4.3, -1.8, 7.5, 3, '#FFE09A'); for (let i = 0; i < 11; i++) { const y = -7.6 + 0.48 * i + 0.3 * r(), w = 1.6 + 3.6 * r(); l.glow(-7 + 19 * r(), y, w, 0.1 + 0.14 * r(), i % 3 ? '#FFD9A0' : '#FFB3A0'); } for (let i = 0; i < 7; i++) l.glow(-11 + 4 * i, -1 - 0.4 * r(), 3.4 + r(), 0.5 + 0.3 * r(), '#FFD8AE', Mat.mist); } },
] };
const SOL: PuppetDef = { free: 1, parts: [{ name: 's', at: [0, 0], draw: (l) => { l.glow(0, 0, 6.5, 5.5, '#FFB45A'); l.sheet(Array.from({ length: 18 }, (_, i): Pt => { const a = (i / 18) * 6.2832; return [Math.cos(a) * 1.85 * (1 + 0.012 * Math.sin(i * 2.4)), Math.sin(a) * 1.85]; }), { paint: (x, y) => mix3(hex('#FFF8DC'), hex('#FFD27C'), clamp(Math.hypot(x, y) / 1.9, 0, 1) ** 2), mat: Mat.sheet, shade: null, step: 0.14, fill: 0.4, depth: 0.55, line: 0.3 }); l.glow(0, 0, 3.2, 3.2, '#FFEFC0'); } }] };
/** The sun in the water under the brink. */
const SOLGLANS: PuppetDef = { free: 1, parts: [{ name: 'skaer', at: [0, 0], draw: (l) => { l.glow(0, 2.5, 6, 1.1, '#E88A48'); l.glow(-10, 2.3, 9, 1.3, '#B8665C'); for (const x of [-13, -3, 7]) for (const c of ['#E8946A', '#FFC078']) l.glow(x, -0.34, 10, 0.42, c); } }, ...Array.from({ length: 9 }, (_, i) => ({ name: `g${i}`, at: [0, 1.72 + i * 0.19] as [number, number], draw: (l: LayerBuilder) => { const w = 0.5 + 1.5 * Math.sin(1.1 + i * 2.3) ** 2; l.strip([[-w, 0.01], [0, 0], [w, 0.01]], (t) => 0.045 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) + 0.004, { paint: i % 2 ? '#FFD58A' : '#FFB25E', mat: Mat.sheet, line: 0, shade: null, step: 0.1 }); } }))] };

const set: SetDef = {
  id: '3b', ground, scene,
  cast: { ...spejlCast(-32, 104), haand: { def: sifDel([]) }, slam: { def: SLAM, plane: 'bag' }, unge: { def: RAEVUNGE, order: 2 }, raev: { def: RAEV, order: 1 }, arm: { def: sifDel(['arm', 'under', 'haand']), order: 3 }, loes: { def: LYGTE, order: 3 }, lyd: { def: ringDef(false), order: 7 }, svar: { def: ringDef(true), order: 7 }, krus: { def: KRUS }, krus2: { def: KRUS }, blaa: { def: BLAA() }, dyb: { def: DYB }, maane: { def: MAANELYS, plane: 'bag' }, ...Object.fromEntries([8, 9, 10].map((n) => [`luft${n}`, { def: LUFT, plane: 'bag' as const }])), groen: { def: GROEN, plane: 'bag' }, groen10: { def: GROEN, plane: 'bag' }, daggry: { def: DAGGRY, plane: 'bag' }, sol: { def: SOL, plane: 'bag' }, solglans: { def: SOLGLANS },
    ...Object.fromEntries(SIVX.map((_, i) => [`siv${i}`, { def: sivDef(i + 2, [1.05, 0.9, 0.96, 1.1, 0.8, 1][i]!), order: 4 + i }])) },
  weather: [{ kind: 'stoev', rate: 0.1, wind: 0.2, colors: ['#F3F0D8', '#D8E2B8'] }],
  sound: [{ bed: 'mose' }], step: 'grus', music: 'slam', lygte: { r: 7.2, k: 1 },
  stations: [
    { side: 8, x: ST[0]!, y: 0.5, sif: { x: P1 }, sifEnd: { x: VED, flip: -1 }, nat: { x: 2.5, flip: 1 }, dur: 6.6, play: (s) => {
      paaTuer(s.sif, s.nat); spejl(s, vaad); skjul(s, ['unge', 'svar']); s.p('dyb').shown = false; maanelys(s.p('maane'), -3.6, -5.6); const a = s.p('svar'), b = s.p('lyd'), part = s.k(2.9, 4.7), u = s.p('unge'), call = s.now % 3.4; a.alpha = 1 - s.k(0.7, 1.5); a.x = 10.5; a.y = -3.4; a.flip = -1; a.order = 7; moveRinge(a, call, { til: 5.4, vokser: 2.1, n: 4, tid: 2.3, hver: 0.34 }); b.shown = false;
      if (s.t >= 0) s.nat.flip = s.t > 1.5 ? -1 : 1; s.nat.order = 3; if (s.t >= 0) { s.sif.flip = s.t > 2.2 ? -1 : 1; s.sif.x = lerp(P1, VED, s.k(2.4, 3.8)); paaTuer(s.sif); } if (s.t > 2.2) s.pose(s.t > 2.6 ? 'raek' : 'staa'); siv(s, part); s.lyd(1.5, 'pote', 0.6); s.lyd(2.9, 'kravl', 0.6); s.lyd(4.6, 'pust', 0.5);
      moveRaev(u, { pose: 'sid', now: s.now, mudder: 1, ryst: 1, ned: 0.8 }); u.x = KURV; u.y = top(KURV) - 0.02; u.mem.ground = u.y; u.flip = 1; u.order = -3.5; u.size = 1.2; u.alpha = s.k(2.9, 3.7); u.shown = s.t > 2.9; s.lamp(KURV, -1.3, 3.8, 1.1 * part, [1, 0.74, 0.4]);
      s.after.push(() => { const k = s.k(2.6, 3.2); for (const n of ['laarF', 'laarB']) s.sif.joint(n).r *= 1 - 0.55 * k; }); moveLuft(s.p('luft8'), ST[0]!, { nat: 0.1 + 0.55 * s.k(0, 4.5), kulde: 0.5 * s.k(0.5, 3) }); const naer = s.k(2.8, 5.4); s.cam.x = -2.1 * naer; s.cam.zoom = 1 + 0.2 * naer; s.cam.y = 0.25 * naer;
    } },
    { side: 9, x: ST[1]!, zoom: 0.94, y: -0.35, sif: { x: P2 }, nat: { x: P2 - 2.3 }, gang: 1, dur: 7.8, play: (s) => {
      // The first part of the walk here she goes to the cub and takes it up, and the picture, which has 24 + 2.1 tern to go, waits for her. tog: how far it has come from its tussock into her arms.
      let tog = 1, slap = 0, ned = 0; if (s.t < 0 && !s.live) {
        const u = clamp((s.sif.x - VED) / (P2 - VED), 0, 1), t = tid(u), gaar = stroll(clamp((t - 0.23) / 0.77, 0, 1)), der = VED - 1.0 * smooth(0, 0.11, t);
        tog = smooth(0.08, 0.22, t); slap = 1 - smooth(0, 0.07, t); ned = smooth(0, 0.1, t) * (1 - smooth(0.12, 0.22, t)); s.sif.x = lerp(der, P2, gaar); s.nat.x = lerp(2.5, P2 - 2.3, gaar); if (t < 0.22) { s.sif.flip = s.nat.flip = -1; s.pose('raek'); } s.cam.x = u > 1e-5 ? 26.1 * (stroll(clamp((t - 0.08) / 0.92, 0, 1)) / u - 1) : -26.1;
      }
      paaTuer(s.sif, s.nat); spejl(s, vaad); skjul(s, ['unge', 'arm', 'loes', 'slam', 'lyd', 'svar', 'krus', 'krus2']); const up = stroll(s.k(1.0, 3.9, 'lige')), x = 29.1 - 0.8 * s.k(3, 4.6), hers = s.puls(4.4, 4.5, 5.1, 5.2), its = s.puls(5.5, 5.7, 6.5, 6.75), chat = 0.5 - 0.5 * Math.cos(s.t * 15);
      rejs(s, x, up, { now: s.now, laen: s.k(3.0, 4.8), gab: 0.26 * its * (0.5 + 0.5 * chat), slit: 1, look: [-0.7, 0.9], open: (i) => s.k(2.5 + i * 0.09, 3.0 + i * 0.09) }); ring(s, x, s.k(0.3, 1.4));
      for (let i = 0; i < 4; i++) { s.burst({ kind: 'regn', at: 1.3 + i * 0.45, x: x - 3 + 2 * i, y: -0.6, n: 16, force: 5, up: 0.8, life: 1, size: 0.16, seed: i + 2, colors: ['#A9BE86', '#4F6A4C', '#DCE6C0'] }); s.burst({ kind: 'boble', at: 0.4 + i * 0.25, x: x - 1.5 + i, y: 0, n: 5, force: 0.8, up: 1, life: 1, size: 0.16, seed: i, colors: ['#CFE0B0'] }); }
      s.lyd(0.4, 'dryp'); s.lyd(1.0, 'plask', 1); s.lyd(1.3, 'brum', 1); s.ryst(1.2, 0.09, 2.2); s.lyd(4.4, 'stemme', 0.7); s.lyd(5.5, 'stemme', 1);
      // Her question goes up to it; the same question comes down again, from its mouth to her face.
      const a = s.p('lyd'), b = s.p('svar'), q = s.p('slam'), my = -3.75 + top(P2); q.solve(); const m = q.point('mund', -1.2, 0.5); b.alpha = 1; a.x = P2 + 0.9; a.y = my; moveRinge(a, s.t - 4.4, { til: 3.6, vokser: 1.6, n: 3, tid: 1.1, fald: -0.7 }); b.x = m.x; b.y = m.y; b.flip = -1; moveRinge(b, s.t - 5.5, { til: Math.max(1, m.x - P2 - 1.1), vokser: 1.9, n: 4, tid: 1.5, hver: 0.24, fald: my - m.y });
      const moerkt = s.k(0.6, 3.6); moveLuft(s.p('luft9'), ST[1]! + 1, { nat: 0.08 + 0.72 * moerkt, kulde: 0.8 * moerkt }); const g = s.p('groen'); g.x = x; g.y = 0; g.order = -12; g.alpha = s.k(2, 4.2); g.shown = g.alpha > 0;
      s.lamp(x - 2, -7.2, 7, 0.24 * s.k(2.8, 4), [0.75, 0.9, 0.45]); if (s.t > 1.2) s.pose(s.t > 3.8 ? 'staa' : 'op'); if (s.t > 1.5) s.kat('hvaes'); s.after.push(() => { if (slap > 0) for (const n of ['laarF', 'laarB']) s.sif.joint(n).r *= 1 - 0.55 * slap; s.sif.joint('krop').r += 0.45 * ned; s.sif.joint('hoved').r -= 0.3 * ned; favn(s, tog < 1 ? { from: KURV, k: tog } : { lift: 0.25 * s.k(2, 4) }); if (hers > 0.3) { s.sif.joint('mundO').a = 1; s.sif.joint('mund').a = 0; s.sif.joint('mundO').sy = 0.5 + 0.6 * chat; } });
    } },
    { side: 10, x: ST[2]!, zoom: 0.94, y: -0.35, sif: { x: P3 }, nat: { x: P3 - 2.3, pose: 'hvaes' }, dur: 9.6, play: (s) => {
      // While she walks on, it comes along, under the water.
      paaTuer(s.sif, s.nat); spejl(s, vaad); skjul(s, ['unge', 'arm', 'loes', 'slam', 'krus', 'krus2', 'blaa']); const u = clamp((s.sif.x - P2) / (P3 - P2), 0, 1), dyk = s.t < 0 ? Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.7 : 0, x = lerp(28.3, 48.4, u) - 0.5 * s.k(0.4, 1.8), g = stroll(s.k(0.6, 2.2, 'lige')) * (1 - s.k(4.9, 6.2)), ned = stroll(s.k(5.2, 8.1, 'lige'));
      rejs(s, x, 1 - 0.62 * dyk - 1.0 * ned, { now: s.now, laen: 1, gab: g, slit: 1, slap: ned, look: [lerp(-0.7, -0.9, u), lerp(0.9, 0.95, u)], open: (i) => 1 - s.k(3.5 + i * 0.16, 3.75 + i * 0.16) }, -0.35 - 0.6 * s.k(0.5, 1.8)); ring(s, x, 1 - s.k(8, 9.5), lerp(5.4, 5, u));
      s.lyd(0.7, 'sus', 0.8); s.ryst(0.9, 0.07, 1); s.lyd(5.3, 'pust', 0.9); s.lyd(5.8, 'plask', 0.8); s.lyd(8.9, 'pling', 0.6);
      for (let i = 0; i < 4; i++) s.burst({ kind: 'boble', at: 6.2 + i * 0.45, x: x - 3 + 2 * i, y: 0.1, n: 7, force: 0.9, up: 1, life: 1.1, size: 0.18, seed: i + 5, colors: ['#CFE0B0', '#BCD3E0'] }); s.burst({ kind: 'boble', at: 7.9, x: x - 0.5, y: -0.25, n: 1, force: 0.15, up: 1, life: 1.9, size: 0.6, colors: ['#DDEBE6'] });
      const b = s.p('blaa'), k = s.k(6.4, 9.2); b.x = 0; b.joint('b').a = k; b.order = -10; b.shown = k > 0; s.lamp(P3 + 1.5, -3.2, 6.5, 0.55 * s.k(0.9, 2) * (1 - ned), [1, 0.8, 0.46]); s.lamp(x - 1, 0.8, 8, 0.9 * k, [0.36, 0.6, 1]);
      const gl = s.p('groen10'); moveLuft(s.p('luft10'), ST[2]! + 1, { nat: s.t < 0 ? 0.3 : lerp(0.3, 0.85, s.k(0, 2)) - 0.5 * ned, kulde: 0.9 * s.k(0.2, 2) }); gl.x = x; gl.y = 0; gl.order = -12; gl.alpha = s.k(0, 1.6) * (1 - ned); gl.shown = gl.alpha > 0;
      if (s.t > 8.1) s.kat('staa'); s.after.push(() => { favn(s, { lift: s.t < 0 ? Math.max(0.25 * smooth(0.15, 0, u), smooth(0.85, 1, u)) : 1 - s.k(8, 9.3), ryst: 0.8 }); s.sif.joint('hoved').r -= 0.18 * s.puls(0.6, 1.1, 7.6, 8.3); });
    } },
    { side: 11, x: ST[3]!, y: 0.4, sif: { x: 69.6 }, nat: { x: 67.4 }, natEnd: { x: 77.9 }, dur: 9, play: (s) => {
      paaTuer(s.sif, s.nat); spejl(s, vaad); skjul(s, ['unge', 'arm', 'loes', 'raev', 'svar']); const q = s.p('raev'), u = s.p('unge'), set = s.k(0.5, 1.5), wash = s.puls(2.1, 2.5, 4.9, 5.3); s.p('slam').shown = s.p('dyb').shown = false;
      const hen = s.k(1.2, 2.3); q.x = 75.4 - 0.9 * hen; q.y = top(q.x); q.mem.ground = q.y; q.flip = -1; q.shown = true; trin(q, s.puls(1.1, 1.4, 2, 2.4), { now: s.now, fase: 2.2 * hen - 1.1, slik: wash });
      s.nat.x = s.t < 0 ? s.nat.x : 67.4 + 10.5 * stroll(s.k(4.7, 8.6, 'lige')); paaTuer(s.nat); if (s.t >= 0 || s.sif.x > 57) s.nat.order = 4; if (s.t > 0.4 && s.t < 2) s.pose('knael'); else if (s.t > 6.5) { s.pose('staa'); s.sif.flip = -1; }
      s.lyd(1.4, 'pote', 0.6); for (const t of [2.5, 3.3, 4.1]) s.lyd(t, 'svup', 0.25); s.lyd(6.1, 'mjav', 0.35); const a = s.p('svar'); a.alpha = 1; a.x = 59.5; a.y = -2.6; a.flip = 1; a.order = 0; moveRinge(a, s.t - 5.5, { til: 8.3, vokser: 1.7, n: 3, tid: 2.7, hver: 0.36, fald: 0.2 });
      // The day comes up behind them, out of the water, and puts out the moon.
      s.p('maane').alpha = 1 - s.k(0, 2);
      const op = s.k(0.8, 7.5), d = s.p('daggry'), o = s.p('sol'), v = s.p('solglans'); d.x = 73; d.y = 0; d.order = -15; d.joint('rod').a = s.k(0.5, 4); d.joint('guld').a = s.k(2, 7); d.shown = s.t > 0; o.x = 77.3; o.y = lerp(2.2, -2.15, op); o.order = -14; o.alpha = s.k(0.7, 2); o.shown = s.t > 0.7; v.x = 77.3; v.y = 0; v.order = -9; v.alpha = s.k(2.5, 6.5); v.shown = v.alpha > 0; for (let i = 0; i < 9; i++) { const j = v.joint(`g${i}`); j.x = 0.12 * Math.sin(s.now * 1.6 + i * 1.9); j.sx = 0.85 + 0.2 * Math.sin(s.now * 1.3 + i * 2.6); }
      s.lamp(77, -3, 11, 0.75 * s.k(0.6, 5), [1, 0.80, 0.52]); s.lamp(73.2, -1.2, 3.6, 0.5 * s.k(2, 4.5), [1, 0.7, 0.42]); s.lamp(66, -4, 9, 0.5 * s.k(2, 7), [1, 0.72, 0.56]);
      s.after.push(() => { if (s.t < 1.5) favn(s, { ryst: 0.3, slip: set }); else s.p('arm').shown = s.p('loes').shown = false; if (s.t <= 0) return; const px = u.x, py = u.y; if (set > 0) { moveRaev(u, { pose: 'sid', now: s.now, mudder: 1 - s.k(2.5, 4.8), ryst: 0.3 * (1 - wash), ned: lerp(0.35, 0.5, set) * (1 - s.k(1.5, 2.5)) }); ben(u, 1 - set); u.shown = true; u.size = lerp(1, 1.05, set); u.order = 2; u.flip = 1; u.r = 0.1 * (1 - set); u.x = s.t < 1.5 ? lerp(px, 72.4, set) : 72.4; u.y = s.t < 1.5 ? lerp(py, top(72.4), set) : top(72.4); u.mem.ground = top(72.4); u.shadow = 0.55 * set; } });
    } },
  ],
};
/** The water when the bog has gone out of it: deep blue. */
function BLAA(): PuppetDef { return { parts: [{ name: 'b', at: [0, 0], draw: (l) => { for (const y of [0.3, 0.6]) l.sheet([[-32, 9, 1], [-32, VAND + y, 1], [104, VAND + y, 1], [104, 9, 1]], { paint: (_x, v) => mix3(hex('#3E8CC4'), hex('#143F78'), clamp((v - 0.9) / 1.6, 0, 1)), mat: Mat.mist, shade: null, step: 2, fill: 2, depth: 1.1, line: 0 }); } }] }; }
export default set;

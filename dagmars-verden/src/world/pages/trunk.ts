import { clamp, smooth } from '../../core/math';
import { hex, type RGB } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { tuft } from '../flora';
import { beard, caps, column, crown, crozier, deep, fern, foliage, limb, litter, moss, round, seam, shine, stem, twig, type Knot, type Wood } from '../forest';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { shaft } from '../heaven';
import { on, pocket, roots, slopeStrokes, strata, type Block } from '../land';
import type { Greys } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 26, y: -17 }, SUN = { x: -0.62, y: -0.78 }, sunny = SUN;
/** The giant itself: smooth, warm, almost bare. */
const GIANT: Wood = { light: '#F3DFB6', mid: '#CBA67C', shade: '#80695C', deep: '#44343A' };
const BOUGH: Wood = { light: '#ECD6A8', mid: '#B99870', shade: '#735E54', deep: '#3E2F32' };
const NEXT: Wood = { light: '#D9D3AC', mid: '#A3A583', shade: '#5F7566', deep: '#34493F' };
const LEAF = { near: ['#D9D06A', '#8FA84A', '#4C7444'], mid: ['#CBD083', '#8DB072', '#4F8064'], far: ['#DCDFA8', '#AFC79A', '#84AC93'], haze: ['#E8E6BE', '#CBD8B4', '#AFCAB4'] } as const;
const MOSS = ['#C0C25E', '#6E8A42'] as const, FERN = ['#7F9F4C', '#A3B955', '#5F8A4A'];
const PEBBLE: Greys = [['#E2D8BC', '#94907E'], ['#CFC8B0', '#7F8478'], ['#EADFC0', '#A89E86']];

/**
 * The forest around it in true perspective: every tree stands on the same ground, as tall as it is. From below one looks
 * up into the crowns; from above there is a sea of them, and mist between.
 */
function woods(par: number): LayerBuilder {
  const l = new LayerBuilder(par > 0.5 ? 0.4 : 0.2), r = rng(Math.round(par * 1000)), at = deep(ANCHOR, par), near = par > 0.5, mid = par > 0.25, set = near ? LEAF.mid : mid ? LEAF.far : LEAF.haze;
  const mist = near ? '#9DBE9C' : mid ? '#BED3B0' : '#D9E3C2', tones: Wood = near ? { light: '#C3BE98', mid: '#8B9A7C', shade: '#54705F', deep: '#345046' } : mid ? { light: '#C6CBA8', mid: '#A3B698', shade: '#7F9D88', deep: '#6A8A78' } : { light: '#D8DFBC', mid: '#C2D1AE', shade: '#A9C2A6', deep: '#97B59C' };
  // Real places, tern along the path, and how high each one reaches.
  const half = 21 / par, step = near ? 9.5 : mid ? 11 : 10, trees: [number, number, number][] = [];
  for (let X = ANCHOR.x - half - 6; X < ANCHOR.x + half + 22; X += step * (0.75 + 0.6 * r())) trees.push([X, 17.5 + 9 * r(), 5.6 + 2.6 * r()]);
  const [, floor] = at(0, 0), ground = (x: number) => floor + par * (0.8 * Math.sin(x * 0.9 + par * 30) + 0.5 * Math.sin(x * 2.1)), line: Pt[] = [];
  for (const [X, H, W] of trees) {
    const [x, y] = at(X, -H), skip = near && x > 27 && x < 46;
    if (skip) continue;
    column(l, r, { x, w: (0.55 + W * 0.09) * par, lean: (r() - 0.5) * par * 2, foot: floor + 0.5 * par + 0.2, top: y + 2.2 * par, tones, sun: -0.5, flare: 0.8, ridges: near ? 6 : 0, sink: { from: at(0, -11)[1], to: floor, into: mist, most: 0.85 }, shade: { dx: 0.05, dy: 0.03, soft: 0.25, alpha: 0.16 } });
    if (mid) for (let i = 0; i < 3; i++) { const Y = -H * (0.42 + 0.14 * i), d = i % 2 ? 1 : -1, a = at(X, Y), b = at(X + d * W * 0.75, Y - 2.4), c = at(X + d * W * 0.35, Y - 0.8); limb(l, r, { pts: [a, c, b], w: [0.2 * par, 0.03 * par], tones, sun: SUN, line: 0.15, shade: null }); }
    crown(l, r, x, y + 5.4 * par, W * par, 6.4 * par, (near ? 0.6 : mid ? 0.9 : 1.7) * par, set, sunny, { n: near ? 12 : mid ? 8 : 4, line: 0.25, shade: near ? { dx: 0.04, dy: 0.1, soft: 0.28, alpha: 0.28 } : null });
  }
  for (let x = ANCHOR.x - 32; x <= ANCHOR.x + 44; x += 1.4) line.push([x, ground(x)]);
  l.sheet([[line[0]![0], 16, 1], [line[0]![0], line[0]![1], 1], ...line.slice(1, -1), [line.at(-1)![0], line.at(-1)![1], 1], [line.at(-1)![0], 16, 1]], { paint: wash(near ? '#8FAE6E' : mid ? '#B7CB98' : '#D2DEB6', near ? '#54785C' : mid ? '#8FB093' : '#B4CCAE', floor - 0.4, floor + 3), shade: null, step: 0.4, fill: 1.8, depth: 0.55, hatch: Hatch.slope, follow: ground });
  if (mid) for (let i = 0; i < 16; i++) { const x = ANCHOR.x - 24 + 52 * ((i * 0.618) % 1); fern(l, r, x, ground(x) + 0.1, 1.5 * par * (0.7 + 0.6 * r()), near ? ['#7FA25C', '#9DB968', '#648C54'] : ['#A9C285', '#BCCF92'], { fronds: near ? 5 : 3, shade: null }); }
  if (near) for (let i = 0; i < 12; i++) { const x = ANCHOR.x - 25 + 54 * ((i * 0.618 + 0.3) % 1), w = 1.3 + 1.5 * r(), y = ground(x) - 0.1; foliage(l, r, x, y, w, w * 0.42, 0.34, wash('#8DB072', '#5C8A66', y - w * 0.5, y + 0.4), { line: 0.2 }); }
  // Mist, thickest where nobody goes.
  for (let i = 0; i < 7; i++) { const x = ANCHOR.x - 26 + i * 8.6 + r() * 5, w = 5 + r() * 4, h = 2.0 * par + 0.3, y = at(0, -2 - 5 * r())[1]; l.sheet([[x - w, y], [x - w * 0.4, y - h * 0.8], [x + w * 0.3, y - h * 0.5], [x + w, y + 0.1], [x + w * 0.3, y + h * 0.7], [x - w * 0.5, y + h * 0.6]], { paint: '#EDF0D2', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.7, step: 0.4, drift: 0.5 }); }
  return l;
}
/** The furthest there is: crown behind crown until it is only light. */
function ridges(): LayerBuilder {
  const l = new LayerBuilder(0.12), r = rng(14);
  for (const [i, [y, amp, hi, lo]] of ([[-17.5, 0.35, '#E6E8C8', '#DCE4C4'], [-16.9, 0.4, '#DBE2C0', '#CDDABA'], [-16.1, 0.45, '#CDDAB6', '#BDD0B2']] as const).entries()) {
    const p: Pt[] = [[-10, 0, 1], [-10, y, 1]];
    for (let x = -10; x < 64;) { const w = 0.5 + 0.9 * r(), h = 0.14 + 0.24 * r(), b = y - amp * Math.sin(x * 0.21 + i * 2) - 0.2 * Math.sin(x * 0.7 + i); p.push([x + w * 0.2, b - h * 0.8], [x + w * 0.55, b - h], [x + w * 0.9, b - h * 0.4], [x + w, b, 1]); x += w; }
    p.push([64, 0, 1]);
    l.sheet(p, { paint: wash(hi, lo, y - 0.6, y + 2.2), shade: { dx: 0, dy: -0.06, soft: 0.3, alpha: 0.1 }, step: 0.2, depth: 0.24 });
  }
  return l;
}

type Giant = { face: (y: number) => number; back: (y: number) => number; foot: number; crown: number; x0: number; x1: number; left: Block; top: Block; walk: (x: number) => number };
function read(page: PageDef): Giant {
  // The steepest stretch of the walk is the trunk.
  const g = page.ground, i = g.findIndex(([x, y], k) => { const n = g[k + 1]; return !!n && y - n[1] > 5 * (n[0] - x); }), a = g[i]!, b = g[i + 1]!, pt = ([x, y]: readonly [number, number]): Pt => [x, y, 1];
  const left = g.slice(0, i + 1).map(pt), top = g.slice(i + 1).map(pt);
  return {
    foot: a[1], crown: b[1], x0: a[0], x1: b[0], face: (y) => a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]),
    back: (y) => a[0] + 13.4 + 3.4 * Math.exp((y - a[1]) / 2.6) + 1.5 * Math.exp((y - a[1]) / 9) + 3.6 * smooth(b[1] + 8, b[1] + 1, y) ** 2,
    left: { x0: left[0]![0], x1: a[0], pts: left }, top: { x0: b[0], x1: top.at(-1)![0], pts: top }, walk: on(g.map(pt)),
  };
}
const KNOTS: readonly Knot[] = [{ x: 34.6, y: -5.4, s: 0.95 }, { x: 39.6, y: -10.8, s: 0.7 }, { x: 36.2, y: -14.6, s: 0.55 }, { x: 41.2, y: -4.2, s: 0.5 }];
/** One tree. The wall one climbs, the bough one walks on, and the stem that goes on up out of the picture. */
function giant(g: Giant, page: PageDef): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), { foot, crown: high, x1, left, top, walk } = g, tl = on(left.pts), far = top.x1;
  // Its stem goes on behind the path, forks, and takes the light. It is never seen to end: from where the leaves begin it tapers hardly at all.
  const up = (y: number) => { const h = high - y; return h < 18 ? h : 18 + 8 * (1 - Math.exp((18 - h) / 8)); };
  limb(l, r, { pts: [[x1 + 9.4, high + 1.5], [x1 + 10.8, high - 5], [x1 + 13.6, high - 11], [x1 + 18.6, high - 17], [x1 + 22, high - 24], [x1 + 24, high - 34], [x1 + 25, high - 46]], w: [1.7, 0.4], tones: BOUGH, sun: SUN, rings: 7, line: 0.7 });
  stem(l, r, { left: (y) => x1 + 0.5 + 0.12 * up(y) + 0.35 * Math.sin((y - high) * 0.3), right: (y) => x1 + 11.4 - 0.13 * up(y) + 1.6 * Math.exp((y - high) / 2.4) + 0.3 * Math.sin(y * 0.26 + 1), top: high - 46, foot: high + 1.4, tones: GIANT, sun: -0.6, flutes: 7, knots: [{ x: x1 + 4.4, y: high - 8.4, s: 0.6 }, { x: x1 + 7.4, y: high - 13.6, s: 0.5 }], line: 0.8, show: [high - 18, high + 1], sink: { from: high - 3.4, to: high + 0.6, into: GIANT.shade, most: 0.55 } });
  // The ground, and the wall that stands in it.
  l.sheet([[left.x0, 15, 1], ...left.pts, [g.x0 + 30, foot + 0.3, 1], [g.x0 + 30, 15, 1]], { paint: wash('#C3B47C', '#7D7350', -0.5, 1.9), shade: { dx: 0.1, dy: -0.06, soft: 0.7, alpha: 0.32 }, step: 0.25, line: INK, hatch: Hatch.slope, follow: tl });
  slopeStrokes(l, r, (x) => tl(x) + 0.35, left.x0, g.x0 - 1, 34, 0.5, ['#DCCB8E', '#9A9358', '#B7A76C']);
  strata(l, { ...left, x1: g.x0 + 30 }, (x) => tl(Math.min(x, g.x0)), [{ k: 1.8, amp: 0.34, f: 0.22, paint: wash('#8E7150', '#6B5544', 1.2, 3.2) }, { k: 4, amp: 0.5, f: 0.17, paint: wash('#5A4A44', '#3A3438', 3.4, 6) }]);
  for (const [x, d, w] of [[3, 2.5, 1.1], [9.6, 2.8, 0.8], [15.4, 2.4, 1.2]] as const) pocket(l, r, x, tl(x) + d, w, ['#D6CDAE', '#94907E', '#B0946C']);
  for (const [x, h] of [[-3, 1.5], [1.8, 1.4], [7.4, 1.2], [12.6, 1.5]] as const) roots(l, r, x, tl(x) + 0.35, h, '#C09A68');
  const under = (x: number) => walk(x) + 1.3 + 3.4 * Math.exp(-(x - x1 - 11) / 5) + 1.1 * smooth(far, x1 + 14, x) + 0.3 * Math.sin(x * 0.6);
  // The bough: the walk from here to the edge of the picture. Its lower side is in shade, with the forest far below.
  const low: Pt[] = [];
  for (let x = far; x > x1 + 11; x -= 1.4) low.push([x, under(x)]);
  const wood = round(GIANT), boughPaint: Paint = (x, y) => { const v = clamp((y - walk(x)) / Math.max(1, under(x) - walk(x)), 0, 1); return mix3(wood(0.95 - 1.5 * v), hex('#9DB48A'), 0.28 * smooth(0.6, 1, v)); };
  l.sheet([[x1 + 5, high + 4, 1], [x1 + 3, high + 0.4, 1], ...top.pts.slice(1), ...low.slice(1)], { paint: boughPaint, shade: { dx: 0.05, dy: 0.3, soft: 0.8, alpha: 0.4 }, step: 0.3, fill: 0.9, depth: 1.6, line: INK, hatch: Hatch.slope, follow: walk });
  for (let i = 0; i < 26; i++) { const x = x1 + 12 + (far - x1 - 18) * ((i * 0.618) % 1), len = 2.5 + 5 * r(), v = 0.22 + 0.68 * r(), q = (u: number): Pt => { const px = x + u * len; return [px, walk(px) + (under(px) - walk(px)) * (v + 0.05 * Math.sin(u * 5 + i))]; }; seam(l, [q(0), q(0.3), q(0.6), q(1)], 0.035, (px, py) => mix3(boughPaint(px, py) as ReturnType<typeof wood>, hex(GIANT.deep), 0.45)); }
  branches(l, g, page, true);
  const fibre = stem(l, r, { left: g.face, right: g.back, top: high, foot: foot + 0.6, tones: GIANT, sun: -0.68, flutes: 9, knots: KNOTS.map((k) => ({ ...k, x: k.x + g.x0 - 30, y: k.y + foot })), line: INK, shade: { dx: -0.12, dy: 0.05, soft: 0.9, alpha: 0.34 } });
  // Fine grain, close together, swinging around every knot.
  for (let i = 0; i < 60; i++) { const t = 0.02 + 0.96 * ((i * 0.618) % 1), a = high + 0.8 + (foot - high) * 0.7 * r(), b = Math.min(foot - 0.3, a + 1.5 + 5 * r()), p: Pt[] = []; for (let y = a; y < b; y += 0.7) p.push([fibre(t + 0.004 * Math.sin(y * 0.6 + i), y), y]); if (p.length > 2) seam(l, p, 0.012, i % 3 ? '#A07B5C' : '#FBEBC8'); }
  base(l, r, g);
  resin(l, g);
  moss(l, r, left.x0, g.x0 - 0.05, tl, 0.42, MOSS, { line: INK, puff: 0 });
  // Up here rain and leaves have turned to earth.
  moss(l, r, x1 + 0.35, far, walk, 0.6, MOSS, { line: INK, puff: 0 });
  for (const [u, h, w] of [[13.6, 1.4, 1.1], [18.4, 2.0, 1.5], [25, 1.5, 1.2], [31, 2.1, 1.6]] as const) beard(l, r, x1 + u, under(x1 + u) - 0.1, h, w, ['#A9B65E', '#7F9A50', '#C0C25E']);
  for (const [u, s] of [[15.4, 0.9], [22, 1.1], [28.4, 0.9]] as const) fern(l, r, x1 + u, under(x1 + u) - 0.6, s, FERN, { hang: true });
  return l;
}
/** It holds on: its folds run out into roots as thick as trees, and the earth has come up between them. */
function base(l: LayerBuilder, r: Rng, { x0, foot, face, back }: Giant) {
  const wood = round(GIANT), lit = shine(-0.68), trunk: Paint = (x, y) => wood(lit((x - face(y)) / (back(y) - face(y))));
  const earth = (x: number) => foot + 0.12 + 0.3 * Math.sin((x - x0) * 0.9 + 0.6) * Math.sin((x - x0) * 0.37) + 0.12 * Math.sin(x * 2.3) - 0.25 * smooth(x0 + 13, x0 + 22, x), top: Pt[] = [];
  const root = (w: number, x: number, up: number, ...p: [number, number][]) => limb(l, r, { pts: [[x0 + x, foot - up], ...p.map(([u, v]): Pt => [x0 + x + u, foot + v])], w: [w, 0.06], tones: GIANT, sun: SUN, rings: 5, line: 0.15, grown: 0.55, from: trunk, shade: { dx: 0.05, dy: 0.12, soft: 0.5, alpha: 0.16 } });
  root(0.5, 12.4, 1.2, [-0.2, 0.4], [-1.5, 1.8], [-3.0, 2.5], [-3.8, 3.8]); root(0.42, 7.4, 1.4, [0.5, 0.6], [1.1, 2.1], [0.8, 3.8]);
  for (let x = x0 + 0.2; x < x0 + 30; x += 1.1) top.push([x, earth(x)]);
  l.sheet([[x0 - 1.2, foot + 0.9], [x0 - 0.5, foot + 0.14], [x0 + 0.2, foot + 0.04], ...top.slice(1), [x0 + 30, foot + 2.2, 1], ...top.slice(1).reverse().map(([x, y]): Pt => [x, y + 1.7 + 0.2 * Math.sin(x)])], { paint: wash('#A89A66', '#7D7350', foot, foot + 1.8), shade: { dx: 0.02, dy: -0.12, soft: 0.45, alpha: 0.4 }, step: 0.2, fill: 0.8, depth: 1.1, line: 0.5, hatch: Hatch.slope, follow: earth });
  moss(l, r, x0 + 0.5, x0 + 24, (x) => earth(x) - 0.02, 0.42, MOSS, { line: 0.5, puff: 0.08 });
  root(1.2, 13.4, 6, [0.3, -2.6], [1.8, -0.4], [1.8, 0.5], [3.6, 1.6], [6.4, 2.4], [9, 3.8]); root(1.15, 11.4, 6.6, [0.2, -3], [0.9, -0.9], [1.0, 0.9], [1.9, 2.8], [2.2, 6]);
  root(1.1, 9.2, 5.6, [-0.1, -2.6], [0.1, -0.7], [0.1, 0.9], [0.8, 2.6], [0.1, 6]); root(1.05, 6.4, 6.4, [0.1, -3], [0, -0.8], [-0.4, 0.9], [-1.4, 2.2], [-1.6, 5.5]);
  root(0.9, 3.6, 5.4, [0.1, -2.6], [0, -0.7], [-0.5, 0.7], [-1.9, 2.1], [-3.5, 3.4], [-3.9, 5.5]); root(0.62, 1.7, 4.6, [0, -2.2], [-0.1, -0.6], [-0.5, 0.35], [-1.7, 1.1], [-4.4, 1.7], [-7.0, 2.4], [-9.2, 3.9]);
  root(0.3, 0.9, 2.6, [0, -1.2], [-0.15, -0.35], [-0.6, 0.42], [-2.6, 0.85], [-4.4, 1.0], [-6.0, 1.7]);
  for (const [x, s] of [[4.9, 1.1], [7.9, 0.8], [11.0, 1.2], [16.8, 1.0], [2.5, 0.6]] as const) fern(l, r, x0 + x, earth(x0 + x) + 0.12, s, FERN, { fronds: 6 });
}
/** Three places to rest. Each is as strong as it looks as far as one can stand on it; what is beyond bends. */
function branches(l: LayerBuilder, g: Giant, page: PageDef, mine: boolean) {
  const r = rng(23), sit: Shade = { dx: 0.08, dy: 0.3, soft: 0.5, alpha: 0.34 };
  for (const b of page.ledges) {
    const own = b.x1 > g.x0 - 1.5;
    if (own !== mine) continue;
    const d = own ? -1 : 1, x0 = own ? g.face(b.y) + 1.4 : b.x0 - 1.9, end = own ? b.x0 : b.x1, len = Math.abs(end - x0), e = (u: number, v: number): Pt => [end + d * u, b.y + v];
    // What still grows on it, behind and below.
    for (const [u, v, k] of [[-0.3, 0.3, 1], [-len * 0.45, 0.5, 0.75]] as const) twig(l, r, [e(u, v), e(u + 0.8 * k, v + 0.25), e(u + 1.7 * k, v + 0.95), e(u + 2.3 * k, v + 1.9 * k)], 0.72, 11, LEAF.near, '#7A5E54', { bare: 0.25 });
    twig(l, r, [e(-0.2, 0.15), e(0.8, -0.35), e(1.9, -0.5), e(2.8, -0.2)], 0.7, 11, LEAF.near, '#7A5E54', { bare: 0.3 });
    limb(l, r, { pts: [[x0, b.y], ...[0.3, 0.55, 0.8].map((t): Pt => [x0 + (end - x0) * t, b.y]), [end, b.y]], w: [0.74, 0.28], tones: own ? BOUGH : NEXT, sun: SUN, flat: true, line: INK, rings: 9, shade: sit });
    // The end: broken off long ago and healed.
    l.sheet([e(-0.1, 0.02), e(0.10, 0.1), e(0.14, 0.32), e(0.02, 0.56), e(-0.14, 0.5), e(-0.18, 0.2)], { paint: '#E2BD88', step: 0.06, depth: 0.1, line: 0.6, shade: null });
    moss(l, r, Math.min(x0 + d * 0.4, end - d * 0.5), Math.max(x0 + d * 0.4, end - d * 0.5), () => b.y, 0.34, MOSS, { line: INK, puff: 0 });
  }
}
/** Resin has run here for a thousand years: ribs of it, and drops that hardened on the way. */
function resin(l: LayerBuilder, g: Giant) {
  const h = g.foot - g.crown, amber = ['#A8702F', '#DDA24C'].map(hex) as [RGB, RGB], tear = (x: number, y: number, s: number) => {
    l.sheet([[x - 0.35 * s, y - 2.2 * s], [x + 0.05 * s, y - 2.5 * s], [x + 0.30 * s, y - 1.2 * s], [x + 0.55 * s, y], [x + 0.3 * s, y + 0.55 * s], [x - 0.25 * s, y + 0.55 * s], [x - 0.55 * s, y], [x - 0.32 * s, y - 1.1 * s]], { paint: (_x, v) => mix3(amber[0], amber[1], clamp((v - y + 2 * s) / (2.6 * s), 0, 1)), mat: Mat.ink, shade: { dx: 0.05, dy: 0.08, soft: 0.14, alpha: 0.36 }, step: 0.08, depth: 0.24, line: 0.5 });
    l.strip([[x - 0.18 * s, y - 0.5 * s], [x - 0.22 * s, y + 0.05 * s]], () => 0.07 * s, { paint: '#FFF0C8', mat: Mat.ink, shade: null, step: 0.1 });
  };
  for (const [u, v, s] of [[2.3, 0.16, 0.5], [3.0, 0.21, 0.32], [2.2, 0.43, 0.38], [2.8, 0.62, 0.56], [2.2, 0.68, 0.3], [3.3, 0.84, 0.4]] as const) { const y = g.crown + h * v; tear(g.face(y) + u, y, s); }
  // Where the runs reach the ground they gather.
  for (const [u, w] of [[-0.1, 0.55], [1.15, 0.42], [0.5, 0.7]] as const) l.sheet([[g.x0 + u - w, g.foot + 0.12], [g.x0 + u - w * 0.4, g.foot - 0.06], [g.x0 + u + w * 0.5, g.foot - 0.05], [g.x0 + u + w, g.foot + 0.14], [g.x0 + u + w * 0.3, g.foot + 0.36], [g.x0 + u - w * 0.6, g.foot + 0.3]], { paint: (_x, v) => mix3(amber[1], amber[0], clamp((v - g.foot) / 0.3, 0, 1)), mat: Mat.ink, shade: { dx: 0.03, dy: 0.05, soft: 0.12, alpha: 0.36 }, step: 0.1, depth: 0.12, line: 0.5 });
}
/** The tree beside it, younger; its branch reaches out over the path. */
function neighbour(page: PageDef, g: Giant): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(33), b = page.ledges.find((q) => q.x1 < g.x0 - 1.5);
  const x = b ? b.x0 - 1.5 : 17;
  branches(l, g, page, false);
  column(l, r, { x, w: 1.05, lean: -1.4, foot: g.foot + 0.6, top: g.foot - 46, tones: NEXT, sun: -0.6, flare: 0.9, ridges: 16, cracks: 24, show: [-38, 0], knots: [{ x: x + 0.2, y: -14.2, s: 0.4 }, { x: x - 0.1, y: -3.4, s: 0.34 }] });
  limb(l, r, { pts: [[x - 0.1, -16.9], [x - 2.6, -19.4], [x - 5.6, -20.2], [x - 9, -22.4]], w: [0.42, 0.08], tones: NEXT, sun: SUN, rings: 5, line: 0.5, grown: 0.22 });
  limb(l, r, { pts: [[x - 0.1, -25.6], [x + 1.6, -28], [x + 4, -28.8], [x + 6, -30.5]], w: [0.34, 0.06], tones: NEXT, sun: SUN, rings: 5, line: 0.5, grown: 0.22 });
  return l;
}
/** Leaves with the light in them, high above the path. */
function leaves(g: Giant): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(52), h = g.crown;
  for (const [x, y, w, k] of [[20, h - 17, 6, 0.8], [30, h - 17.6, 4.6, 0.7], [35, h - 19.6, 7, 0.9], [42.5, h - 18.4, 4.6, 0.7], [50.5, h - 23.4, 5, 0.6], [57, h - 24, 7, 0.9], [66, h - 19.6, 5.5, 0.7], [24.2, h - 13, 2.6, 0.7], [11, h - 12.4, 4.4, 0.8], [6, h - 4.8, 3.6, 0.8]] as const) crown(l, r, x, y, w, w * k * 0.8, 0.36, LEAF.near, sunny, { n: 12, line: 0.35 });
  return l;
}
function props(page: PageDef, g: Giant): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), top = g.walk, gx = page.goal.x, x1 = g.x1;
  for (const [x, s] of [[-3, 1.4], [2.4, 1.1], [7.6, 0.9], [12.4, 1.0], [22.4, 0.7]] as const) fern(l, r, x, top(x) + 0.14, s, FERN, { cast: true });
  for (const [x, s] of [[x1 + 3.4, 0.7], [x1 + 8.6, 0.9], [gx + 5.4, 1.1], [gx + 10, 0.9], [gx + 14.6, 1.3], [gx + 20, 1.1]] as const) fern(l, r, x, top(x) + 0.14, s, FERN, { cast: true });
  for (const [x, h, d] of [[3.6, 0.8, 1], [x1 + 9.6, 0.7, -1], [gx + 6.8, 0.9, 1]] as const) crozier(l, x, top(x) + 0.1, h, d, '#B9C25A');
  for (const [x, n, h] of [[0, 9, 0.9], [15.6, 8, 0.6], [26.4, 7, 0.5], [gx + 7.6, 9, 0.8], [gx + 17, 10, 1.0]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.045, cast: true, paints: ['#A3B955', '#7F9F4C', '#C9C46A'] });
  litter(l, r, -6, g.x0 - 0.8, top, 34, 0.34, ['#C8A25A', '#A67E48', '#D9BC6E']); litter(l, r, x1 + 1, g.top.x1, top, 34, 0.34, ['#C8A25A', '#A67E48', '#D9BC6E']);
  caps(l, r, x1 + 5.6, top(x1 + 5.6) + 0.05, 4, 0.5, '#C99A5E', '#F0E3C2', true);
  return [l, well(l, gx, top, ['#D9CE8A', '#94884E'], PEBBLE)];
}
function light(g: Giant): LayerBuilder {
  const l = new LayerBuilder(), h = g.crown;
  shaft(l, 9, h - 20, 30.5, h + 4, 1.2, 3.6, [0.50, 0.42, 0.22]); shaft(l, 16, h - 22, 41, h - 0.5, 0.7, 2.4, [0.46, 0.38, 0.20]); shaft(l, 27, h - 22, 54, h - 0.5, 1.0, 3.0, [0.42, 0.35, 0.19]); shaft(l, 2, h - 14, 21, -3, 0.8, 3.0, [0.26, 0.25, 0.14]);
  return l;
}
const SILL = -11.5;
function build(page: PageDef): Scene {
  const g = read(page), [things, rim] = props(page, g), f = rng(87), layer = (par: number, haze: number, soft: number): LayerDef => ({ paper: woods(par), par, thick: 0.05, haze, soft });
  return {
    anchor: ANCHOR,
    sky: { top: hex('#93BBA0'), mid: hex('#DCE0B4'), low: hex('#FBEEC2'), band: hex('#E3D6A2'), sun: hex('#FFF1C4'), horizon: 0.56, sunAt: [-0.26, -0.22, 0.40, 0.34], cloud: [0.46, 0.5, 0.6, 0.25] },
    far: [
      { paper: new LayerBuilder(), par: 0.04, thick: 0.03 }, { paper: ridges(), par: 0.06, thick: 0.03, haze: 0.2, soft: 2 }, layer(0.13, 0.26, 1.8), layer(0.3, 0.10, 1.3), layer(0.58, 0.03, 1.1),
      { paper: neighbour(page, g), par: 1, thick: 0.08 },
    ],
    ground: { paper: giant(g, page), par: 1, thick: 0.1, push: true },
    near: [{ paper: leaves(g), par: 0.94, thick: 0.06, soft: 1.1 }, { paper: things, par: 1, thick: 0.06, push: true }, { paper: light(g), par: 0.9, thick: 0.05 }],
    over: rim, resin: { color: hex('#C9781E'), light: hex('#F0A830') },
    front: [bank({
      x0: -22, x1: 60, seed: rng(88), sill: SILL, earth: ['#6B6440', '#2E3428'], stone: ['#9A9A7C', '#47564A'], wood: ['#A08A66', '#4C463A'],
      plant: (p, x, y, s) => fern(p, f, x, y, 1.5 * s, ['#4E6A3C', '#6A8046', '#3A5436'], { shade: null }),
    })],
    wisp: { x: 23.4, y: -17.2, size: 1.18, par: 0.05, after: 1, paper: hex('#FFFBE8'), graphite: hex('#7A7458'), lead: 0.8, fade: [-1.6, 1.2], pose: { yaw: 112, hip: [0, 4.6], spine: [16, 44, 84], right: [70, 96], left: [12, 26], legRight: [6, -4], legLeft: [-8, -12] } },
    birds: [{ x: 21, y: -20, size: 0.32, fly: 4, par: 0.13 }, { x: 23, y: -21, size: 0.28, fly: 4.6, par: 0.13 }, { x: 33, y: -22.5, size: 0.36, fly: 3.4, par: 0.13 }],
    air: hex('#EDEBC6'), shade: hex('#4A3A3E'), sun: [-9, -8, 0.9], cast: [0.8, 0.28, 0.42], sand: hex('#E9D9A6'), dust: [0.10, 0.16],
  };
}
export const trunk: Place = {
  light: { x: SUN.x, y: SUN.y, color: [1.05, 1.01, 0.88] },
  grade: { warm: [1.05, 1.02, 0.94], cool: [0.96, 1.0, 1.0], sun: [0.16, 0.34] },
  build,
};

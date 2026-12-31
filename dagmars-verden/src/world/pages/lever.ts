import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { Lever, PageDef } from '../../sim/page';
import { leverEnds } from '../../sim/things';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { tuft } from '../flora';
import { beard, boulder, caps, column, crozier, deep, fern, foliage, limb, litter, moss, seam, twig, type Wood } from '../forest';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { shaft } from '../heaven';
import { bed, FLOOR, on, pocket, roots, slab, slopeStrokes, strata, type Block } from '../land';
import type { Greys } from '../rock';
import type { LayerDef, Mover, Scene } from '../scene';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 30, y: -7.4 }, SUN = { x: 0.42, y: -0.91 }, ACCENT = '#F0A830';
const FOG: Wood = { light: '#D3DDB4', mid: '#B9CBA0', shade: '#A3BB98', deep: '#8FAA8A' };
const FAR: Wood = { light: '#AFC292', mid: '#8DA886', shade: '#6F9179', deep: '#587C68' };
const MID: Wood = { light: '#94A67A', mid: '#66836A', shade: '#436554', deep: '#2F4F42' };
const NEAR: Wood = { light: '#A39B72', mid: '#68725A', shade: '#364F42', deep: '#1A3029' };
const LOG: Wood = { light: '#F0E0B8', mid: '#C8B08A', shade: '#877760', deep: '#352F27' };
const ROOT: Wood = { light: '#E6C390', mid: '#B2845A', shade: '#664835', deep: '#2F211B' };
const STONE: Wood = { light: '#D3D6C0', mid: '#97A596', shade: '#57706A', deep: '#2C443F' };
const MOSS = ['#A9BF62', '#4F7A45'] as const, DIM = ['#7C9A5C', '#335C43'] as const;
const FERN = ['#5F8F52', '#7FAA5C', '#467A4C', '#93B565'], RUST = ['#A8764E', '#8A5A40', '#BB9262', '#74503C'];
const PEBBLE: Greys = [['#C9CDB8', '#6F857B'], ['#B2BBA8', '#5B736B'], ['#D5D2BA', '#87968A']];

/** Trunk behind trunk until there is only light between them. */
function depths(par: number): LayerBuilder {
  const near = par > 0.35, some = par > 0.18, l = new LayerBuilder(near ? 0.35 : some ? 0.25 : 0.15), r = rng(Math.round(par * 900)), at = deep(ANCHOR, par), foot = at(0, 0.4)[1], tones = near ? MID : some ? FAR : FOG;
  const ground = (x: number) => foot + par * (0.9 * Math.sin(x * 0.7 + par * 20) + 0.5 * Math.sin(x * 1.9));
  const trees: readonly (readonly [number, number, number])[] = near ? [[9.5, 1.05, 0.7], [19.4, 0.62, -0.5], [38.4, 0.8, 0.9], [47.6, 1.35, -0.4], [60, 1.0, 0.6]] : some
    ? [[6, 0.55, 0.3], [13.8, 0.36, -0.4], [16.6, 0.62, 0.2], [24.9, 0.42, 0.7], [35.4, 0.34, -0.2], [42.8, 0.66, 0.3], [46, 0.3, -0.5], [53.5, 0.5, 0.4]]
    : [[10, 0.3, 0.1], [13, 0.18, 0], [17.7, 0.34, -0.1], [20.6, 0.2, 0.2], [22.2, 0.14, 0], [26.6, 0.24, -0.2], [32.7, 0.16, 0.1], [34, 0.28, 0], [37.2, 0.2, 0.2], [40.4, 0.36, -0.2], [44.4, 0.18, 0], [48, 0.3, 0.2]];
  for (const [x, w, lean] of trees) {
    column(l, r, { x, w, lean, foot: ground(x) + 0.3, top: near ? -27 : -24, tones, sun: 0.55, flare: 0.7, ridges: near ? 9 : some ? 4 : 0, cracks: near ? 12 : 0, show: [-22, ground(x)], shade: { dx: -0.06, dy: 0.03, soft: near ? 0.4 : 0.22, alpha: near ? 0.3 : 0.16 }, sink: { from: -8, to: ground(x) + 0.3, into: near ? '#7E9C77' : some ? '#B4C89C' : '#D6E0B8', most: 0.7 } });
    // Dead branches, short and all on the side where there was light once.
    if (some) for (let y = -8 - 3 * r(), i = r() < 0.5 ? 1 : 0; i < 3; i++, y -= 1.6 + 3.4 * r()) {
      const d = r() < 0.7 ? 1 : -1, k = (1 + 1.6 * r()) * par * 3.4, up = (r() - 0.35) * 0.9, e = (u: number, v = 0): Pt => [x + d * (w * 0.5 + u * k), y - up * u * k + 0.22 * k * u * u + v];
      limb(l, r, { pts: [e(0), e(0.4), e(0.75, 0.05), e(1)], w: [0.16 * w, 0.015], tones, sun: SUN, line: 0.15, shade: null });
      limb(l, r, { pts: [e(0.45), e(0.62, -0.16 * k), e(0.7, -0.34 * k)], w: [0.07 * w, 0.012], tones, sun: SUN, line: 0.1, shade: null });
    }
  }
  const line: Pt[] = [];
  for (let x = -14; x <= 76; x += 1.4) line.push([x, ground(x)]);
  l.sheet(slab(line, 12), { paint: near ? wash('#A79C68', '#5C6448', foot - 0.5, foot + 3) : some ? wash('#C0BF88', '#93A077', foot - 0.4, foot + 2) : wash('#C9D8A6', '#A6C092', foot - 0.3, foot + 1), shade: { dx: 0.03, dy: -0.1, soft: 0.5, alpha: near ? 0.26 : 0.14 }, step: 0.35, fill: 1.6, depth: 1.1, hatch: Hatch.slope, follow: ground });
  if (some) for (let i = 0; i < (near ? 13 : 16); i++) fern(l, r, -4 + 68 * ((i * 0.618) % 1), ground(-4 + 68 * ((i * 0.618) % 1)) + 0.1, (near ? 1.0 : 0.5) * (0.7 + 0.6 * r()), near ? ['#6C9558', '#86AB66', '#527F56'] : ['#93B179', '#A8C088'], { fronds: near ? 5 : 3, shade: null });
  // Mist lies where the ground dips.
  for (let i = 0; i < 6; i++) { const x = -4 + i * 12.5 + r() * 6, w = 4.5 + r() * 4, h = near ? 0.75 : 0.5, y = foot - 0.35 - 0.3 * r(); l.sheet([[x - w, y], [x - w * 0.4, y - h * 0.8], [x + w * 0.3, y - h * 0.5], [x + w, y + 0.1], [x + w * 0.3, y + h * 0.7], [x - w * 0.5, y + h * 0.6]], { paint: '#E3EAC8', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.7, step: 0.4, drift: 0.4 }); }
  return l;
}
/** The roof: dark leaves right across, torn open where the tree stood that lies here now, and arched over whoever stands out there when one looks from the well. */
function roof(par: number): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(Math.round(par * 700)), near = par > 0.35, base = near ? -17.6 : -16.2;
  const seen = near ? 48.5 : 43, hole = (x: number) => 4.2 * Math.exp(-(((x - 33.5) / 7.5) ** 2)) + 3.8 * Math.exp(-(((x - seen) / 6) ** 2));
  for (let i = 0; i < 24; i++) {
    const x = -8 + 80 * ((i * 0.618 + 0.1) % 1), y = base - hole(x) - r() * 2.2 + (i % 3) * 0.5, w = (near ? 5 : 3.6) * (0.7 + 0.6 * r());
    foliage(l, r, x, y, w, w * 0.4, near ? 0.6 : 0.42, near ? wash('#3C6850', '#234A40', y - 1.6, y + 1.4) : wash('#8FAE80', '#6C9470', y - 1.4, y + 1.2), { line: 0.2, shade: { dx: 0.05, dy: 0.3, soft: 0.6, alpha: near ? 0.3 : 0.16 } });
  }
  // Sprays that hang into the light.
  for (let i = 0; i < (near ? 26 : 16); i++) { const x = -8 + 80 * ((i * 0.618 + 0.4) % 1), y = base - hole(x) - 0.6 + 2 * r(), w = (near ? 1.5 : 1.2) * (0.6 + 0.7 * r()); foliage(l, r, x, y, w, w * 0.34, near ? 0.5 : 0.36, near ? wash('#7FA05A', '#3F6E50', y - 0.5, y + 0.6) : wash('#B2C68C', '#86A878', y - 0.4, y + 0.5), { line: 0.2, shade: { dx: 0.05, dy: 0.2, soft: 0.35, alpha: near ? 0.3 : 0.14 } }); }
  return l;
}
function shoulder(): LayerBuilder {
  const l = new LayerBuilder(0.45), r = rng(27), top = (x: number) => -1.7 - 0.9 * Math.exp(-(((x - 13) / 5) ** 2)) + 0.5 * Math.exp(-(((x - 31) / 7) ** 2)) - 3.2 * smooth(38, 47, x) + 0.28 * Math.sin(x * 0.8) + 0.12 * Math.sin(x * 2.2), p: Pt[] = [];
  for (let x = -14; x <= 78; x += 1.6) p.push([x, top(x)]);
  column(l, r, { x: 3.2, w: 1.5, lean: -0.6, foot: top(3.2) + 0.8, top: -34, tones: NEAR, sun: 0.6, flare: 0.8, ridges: 14, cracks: 26, show: [-23, -1], sink: { from: -5, to: 0, into: '#5E7F5E', most: 0.45 } });
  column(l, r, { x: 57.6, w: 1.7, lean: 0.8, foot: top(57.6) + 0.9, top: -38, tones: NEAR, sun: 0.5, flare: 0.8, ridges: 14, cracks: 26, show: [-26, -4], sink: { from: -9, to: -4, into: '#5E7F5E', most: 0.45 } });
  l.sheet(slab(p), { paint: wash('#A58657', '#4A4334', -3.6, 1.2), shade: { dx: -0.1, dy: -0.08, soft: 0.7, alpha: 0.32 }, step: 0.3, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -12, 76, 38, 0.9, ['#C4A46C', '#7C6242', '#8E8A50']);
  for (const [a, b] of [[-13, 1], [6.4, 14.5], [24, 29.5], [33.5, 41], [49, 77]] as const) moss(l, r, a, b, (x) => top(x) - 0.04, 0.5, ['#9DAE5C', '#66804A'], { line: 0.35, shade: null });
  litter(l, r, -12, 76, top, 90, 0.34, ['#C49A66', '#8E6444', '#A8764E'], 1.1);
  for (let i = 0; i < 22; i++) { const x = -10 + 86 * ((i * 0.618 + 0.3) % 1); if (Math.abs(x - 31) < 6 && i % 2) continue; fern(l, r, x, top(x) + 0.15, 1.0 + 0.9 * r(), i % 2 ? FERN : ['#4C7A50', '#3E6B52', '#6A9656'], { lean: 0.15 }); }
  for (const [x, h, d] of [[8.8, 1.2, 1], [9.4, 0.8, -1], [21.6, 1.1, -1], [36.6, 1.0, 1], [50, 1.2, -1]] as const) crozier(l, x, top(x) + 0.1, h, d, '#9DB768');
  return l;
}

type Rest = { l: Lever; far: number; ledge: number; left: Block; right: Block; line: (x: number) => number };
/** The page as it lies before anybody has touched it, whatever has happened since. */
function atRest(page: PageDef): Rest {
  const l = page.lever!, far = leverEnds(l, 0).far, i = page.ground.findIndex(([x]) => x === l.near), j = page.ground.findLastIndex(([x]) => x === l.far), pt = ([x, y]: readonly [number, number]): Pt => [x, y, 1];
  const left = page.ground.slice(0, i + 1).map(pt), right = page.ground.slice(j).map(pt);
  return { l, far, ledge: right[0]![1], left: { x0: left[0]![0], x1: l.near, pts: left }, right: { x0: l.far, x1: right.at(-1)![0], pts: right }, line: on([[l.near, l.y], [l.pivot, l.y], [l.far, far]]) };
}
/** The hollow the trunk lies across: its far side, its floor, and the stone. Then the land on both sides, cut through. */
function ground(g: Rest): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), { l: L, left, right, ledge } = g, x0 = L.near, x1 = L.far, bottom = L.y + L.drop + 2.2;
  const floor = (x: number) => bottom + 0.28 * Math.sin(x * 0.8 + 1) + 0.1 * Math.sin(x * 2.3) + 0.5 * smooth(x1 - 6, x1 - 1.5, x) - 0.5 * smooth(x0 + 2.4, x0 + 0.4, x);
  const rim = (x: number) => L.y + 1.0 + 0.16 * Math.sin(x * 1.3) - 0.95 * smooth(x0 + 0.6, x0 - 0.8, x) - 2.6 * smooth(x1 - 3, x1 + 1, x), back: Pt[] = [];
  for (let x = x0 - 1.5; x <= x1 + 1.5; x += 1) back.push([x, rim(x)]);
  // The tree beside the path, and the one on the ledge whose roots hold the bank together.
  column(l, r, { x: 9.8, w: 1.55, lean: 0.5, foot: on(left.pts)(9.8) + 1.2, top: -36, tones: NEAR, sun: 0.55, flare: 0.85, ridges: 18, cracks: 40, show: [-22, 0.4], knots: [{ x: 9.3, y: -5.6, s: 0.42 }, { x: 10.7, y: -12.4, s: 0.34 }] });
  column(l, r, { x: x1 + 5.4, w: 1.35, lean: 0.7, foot: ledge + 1.2, top: -42, tones: NEAR, sun: 0.5, flare: 1, ridges: 16, cracks: 34, show: [-32, ledge], knots: [{ x: x1 + 5.1, y: ledge - 6.6, s: 0.4 }] });
  // The back of the hollow: earth in shade, and what grows through it.
  const pit: Paint = (x, y) => { const c = mix3(hex('#294431'), hex('#0B1D17'), smooth(0.8, 3.4, y)); return mix3(c, hex('#6E8A50'), 0.4 * Math.exp(-(((x - 31.5 - (y - 1) * 0.4) / 3.4) ** 2)) * smooth(5, 0.6, y)); };
  l.sheet(slab(back, 9), { paint: pit, shade: { dx: 0, dy: -0.06, soft: 0.5, alpha: 0.3 }, step: 0.25, fill: 0.9, line: 0.5, hatch: Hatch.cross });
  moss(l, r, x0 - 1.4, x1 + 1, (x) => rim(x) - 0.03, 0.5, ['#7FA052', '#3C6642'], { line: 0.4 });
  for (let i = 0; i < 9; i++) { const x = x0 + 1 + (x1 - x0 - 3) * ((i * 0.618 + 0.2) % 1); roots(l, r, x, rim(x) + 0.35, 1.1 + 1.2 * r(), '#5F5A3E'); }
  for (const [x, s] of [[24.6, 0.9], [30.4, 1.2], [33.6, 1.0], [35.6, 1.25]] as const) fern(l, r, x, rim(x) + 0.1, s, FERN, { fronds: 7 });
  // The stone: broad at the foot, worn round where the trunk rests.
  boulder(l, r, L.pivot + 1.5, bottom + 0.35, 1.7, 1.2, STONE, { sun: 0.45, moss: DIM });
  boulder(l, r, L.pivot - 0.1, bottom - 0.75, 1.75, 2.25, STONE, { sun: 0.45, line: 0.8 });
  boulder(l, r, L.pivot - 1.7, bottom + 0.55, 1.0, 0.8, STONE, { sun: 0.45, moss: DIM });
  const low: Pt[] = [];
  for (let x = x0 - 0.7; x <= x1 + 1; x += 0.9) low.push([x, floor(x)]);
  l.sheet(slab(low), { paint: wash('#5C6E44', '#26352A', bottom - 0.4, bottom + 2.4), shade: { dx: 0.03, dy: -0.08, soft: 0.5, alpha: 0.34 }, step: 0.25, line: 0.7, hatch: Hatch.slope, follow: floor });
  moss(l, r, x0 + 0.1, x1 - 0.1, (x) => floor(x) - 0.03, 0.42, ['#94AC58', '#4A7245'], { line: 0.5 });
  litter(l, r, x0 + 0.6, x1 - 4.5, (x) => floor(x) - 0.05, 46, 0.4, RUST, 0.35);
  for (const [x, s] of [[23.4, 0.75], [30.8, 0.9], [33.4, 0.7], [36, 0.8]] as const) fern(l, r, x, floor(x) + 0.1, s, FERN, { fronds: 6 });
  caps(l, r, 32.2, floor(32.2), 4, 0.5, '#B98A58', '#E6D9B8');
  // Left: the path, torn off where the hollow begins. Under its lip the earth has fallen away, so that the end of the trunk hangs free.
  const cutL: Pt[] = [[x0 - 0.04, L.y + 0.2, 1], [x0 - 0.5, L.y + 0.36], [x0 - 1.0, L.y + 0.8, 1], [x0 - 0.86, L.y + 1.6], [x0 - 0.98, L.y + 2.5, 1], [x0 - 0.84, bottom - 0.6], [x0 - 0.8, 15, 1]];
  l.sheet([[left.x0, 15, 1], ...left.pts, ...cutL], { paint: wash('#A8AE72', '#5C6B47', -0.6, 1.8), shade: { dx: 0.14, dy: 0.02, soft: 0.6, alpha: 0.42 }, step: 0.25, line: INK, hatch: Hatch.slope, follow: on(left.pts) });
  // Right: the ledge.
  l.sheet([[x1 + 0.7, 15, 1], [x1 + 0.55, bottom + 0.6], [x1 + 0.12, bottom - 0.9, 1], [x1 + 0.3, L.y + 1.9], [x1, L.y + 0.4, 1], [x1 - 0.02, ledge * 0.55, 1], [x1, ledge, 1], ...right.pts.slice(1), [right.x1, 15, 1]], { paint: wash('#8E9560', '#33462F', ledge, ledge + 5), shade: { dx: -0.14, dy: 0.02, soft: 0.7, alpha: 0.42 }, step: 0.25, fill: 2, line: INK, hatch: Hatch.fall });
  return l;
}
/** What the two sides are made of. */
function banks(l: LayerBuilder, g: Rest) {
  const r = rng(12), { l: L, left, right, ledge } = g, tl = on(left.pts), tr = on(right.pts), x0 = L.near, x1 = L.far;
  slopeStrokes(l, r, (x) => tl(x) + 0.35, left.x0, x0 - 0.6, 30, 0.5, ['#C2C488', '#7F8A55', '#8E9A60']);
  // Where the earth broke off its beds broke with it, each a little differently.
  for (const [k, amp, f, paint, out] of [[1.7, 0.34, 0.22, wash('#7A5A41', '#5A4335', 1.2, 3.2), [1.08, 1.3, 1.02, 1.24, 1.12]], [3.9, 0.5, 0.17, wash('#4A3B33', '#2F2E2C', 3.4, 6), [1.2, 1.04, 1.26, 1.1, 1.2]]] as const) {
    const top = bed({ ...left, x1: x0 - out[0] }, tl, k, amp, f), [ex, ey] = top.at(-1)!;
    l.sheet([[left.x0, FLOOR, 1], ...top.slice(0, -1), [ex - 0.35, ey - 0.02], [ex, ey + 0.22, 1], ...out.slice(1).map((d, i): Pt => [x0 - d, ey + 0.7 + i * 0.85, i % 2 ? undefined : 1]), [x0 - 1.15, FLOOR, 1]], { paint, shade: { dx: 0.04, dy: -0.14, soft: 0.45, alpha: 0.3 }, step: 0.35, line: 0.4, depth: 1.1 });
  }
  for (const [x, d, w] of [[1.5, 2.6, 1.1], [7.4, 2.4, 0.8], [13.6, 2.7, 1.3], [18.6, 2.5, 0.9]] as const) pocket(l, r, x, tl(x) + d, w, ['#B9BBA2', '#7D8B7E', '#A08A6C']);
  for (const [x, h] of [[-3, 1.6], [2.4, 1.3], [6.6, 1.7], [11.6, 1.8], [13, 1.4], [17, 1.5], [20.4, 1.7]] as const) roots(l, r, x, tl(x) + 0.35, h, '#A97F55');
  // The bank on the right is held up by stones that lie on each other, and by roots over them.
  strata(l, { ...right, x0: x1 + 0.4 }, tr, [{ k: 3.7, amp: 0.4, f: 0.2, paint: wash('#4A3B33', '#2F2E2C', ledge + 3, ledge + 7) }, { k: 6.6, amp: 0.7, f: 0.16, paint: wash('#3A332F', '#23262A', ledge + 6, ledge + 10) }]);
  const h = L.y + 5.5 - ledge, beds = [0.05, 0.145, 0.215, 0.36, 0.45, 0.6, 0.68, 0.83, 1.0];
  for (let i = beds.length - 2; i >= 0; i--) {
    const y0 = ledge + h * beds[i]!, y1 = ledge + h * beds[i + 1]!, t = y1 - y0, inset = i === 0 ? 0.02 : 0.05 + 0.4 * r(), len = 7 + 4 * r(), dip = 0.05 + 0.05 * r(), e = (u: number, v: number, c?: 1): Pt => [x1 + inset + u, y0 + v * t + dip * u * 0.6, c];
    l.sheet([e(0, 0.04, 1), e(len * 0.3, -0.04), e(len * 0.62, 0.05, 1), e(len * 0.66, -0.06, 1), e(len, 0.06, 1), e(len * 0.97, 0.6), e(len * 0.8, 1.2, 1), e(len * 0.45, 1.12), e(0.35, 1.16, 1), e(0.1 + 0.2 * r(), 0.72, 1), e(-0.03, 0.5)], { paint: (x, y) => { const v = (y - y0) / t; return mix3(mix3(hex('#DADABC'), hex(i ? '#7E8E7E' : '#B4BA9C'), smooth(0, 0.35, v)), hex('#40584F'), smooth(0.3, 1.1, v) * 0.8 + 0.2 * smooth(0, len, x - x1)); }, shade: { dx: 0.03, dy: 0.22, soft: 0.4, alpha: 0.42 }, step: 0.16, fill: 0.7, depth: 0.55, line: 0.7, hatch: Hatch.level });
    for (let k = 0; k < 2; k++) { const u = 0.8 + (len - 2) * r(); if (t > 0.7) seam(l, [e(u, 0.1), e(u + 0.1, 0.4), e(u + 0.02, 0.7), e(u + 0.12, 1.02)], 0.03, '#33493F'); }
    if (t > 0.7) moss(l, r, x1 + inset + 0.05, x1 + inset + len * 0.6, (x) => y0 - 0.02 + dip * (x - x1 - inset) * 0.6, 0.3, DIM, { line: 0.3, fringe: false, shade: null });
  }
  for (const [u, v, w, k] of [[13.2, 2.1, 1.5, 0.7], [15.4, 2.9, 0.7, 0.45], [22.6, 2.6, 1.0, 0.8], [24, 3.2, 1.7, 0.6], [31, 2.2, 0.8, 0.5], [36, 2.9, 1.4, 0.8]] as const) boulder(l, r, x1 + u, tr(x1 + u) + v, w, k, STONE, { sun: 0.4, line: 0.4 });
  for (const [u, v, w, k] of [[8.6, 4.9, 1.1, 0.6], [12.4, 5.5, 0.6, 0.45], [16.8, 5.2, 1.4, 0.7], [20.4, 6.0, 0.8, 0.5]] as const) boulder(l, r, x1 + u, ledge + v, w, k, { ...STONE, light: '#A9B2A0', mid: '#718076' }, { sun: 0.4, line: 0.3 });
  for (const [u, v, w] of [[18, 2.3, 1.2], [28, 2.6, 0.9], [10.4, 4.6, 0.9], [14.4, 6.2, 1.3]] as const) pocket(l, r, x1 + u, tr(x1 + u) + v, w, ['#B9BBA2', '#7D8B7E', '#A08A6C']);
  for (const [x, k] of [[x1 + 12, 1.6], [x1 + 9.6, 2.4], [x1 + 15.2, 2.8], [x1 + 17, 1.9], [x1 + 22.5, 1.5]] as const) roots(l, r, x, tr(x) + 0.35, k, '#A97F55');
  const from: Pt = [x1 + 5.2, ledge - 0.05];
  const run = (w: number, ...p: [number, number][]) => limb(l, r, { pts: [from, ...p.map(([u, v]): Pt => [x1 + u, ledge + v])], w: [w, 0.05], tones: ROOT, sun: SUN, rings: 5, line: 0.6, grown: 0.22 });
  run(0.34, [4.2, 0.35], [2.6, 0.5], [1.1, 1.2], [0.75, 2.6], [1.05, 4.2], [0.7, 6.2], [1.0, 8]);
  run(0.3, [4.9, 0.8], [3.7, 1.9], [3.5, 3.4], [2.7, 4.8], [2.9, 6.6]);
  run(0.24, [5.8, 1.0], [6.2, 2.4], [5.4, 3.9], [5.9, 5.6]);
  for (const [x, a, b] of [[x1 + 1.7, 0.6, 1.6], [x1 + 3.2, 2.6, 1.9]] as const) limb(l, r, { pts: [[x, ledge + a], [x - 0.5, ledge + a + 0.6], [x - 0.45, ledge + a + b]], w: [0.1, 0.02], tones: ROOT, sun: SUN, line: 0.4, shade: null });
  moss(l, r, left.x0, x0 - 0.02, tl, 0.46, MOSS, { line: INK, puff: 0 });
  moss(l, r, x1 + 0.01, right.x1, tr, 0.55, MOSS, { line: INK, puff: 0 });
}

/** Half the width of the end of the trunk as one sees it: the near end begins that much further in. */
const END = 0.46;
const NEAT: Shade = { dx: 0.05, dy: 0.2, soft: 0.45, alpha: 0.42 };
/** The one that fell. Its crown is long gone; the root still holds the earth it stood in. Painted as it lies at rest. */
function fallen(g: Rest): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(44), { l: L, far, line } = g, x0 = L.near, x1 = L.far, W: [number, number] = [0.74, 1.35], cx = x1 - 1.3, cy = far + 2.3;
  // The trunk.
  const top: Pt[] = []; for (let x = x0 + END; x < x1 - 1; x += 1.35) top.push([x, line(x)]);
  limb(l, r, { pts: [...top, [x1 - 0.35, line(x1 - 0.35)]], w: W, tones: LOG, sun: SUN, flat: true, line: INK, rings: 26, shade: NEAT });
  const thick = (x: number) => 2 * (W[0] + (W[1] - W[0]) * clamp((x - x0) / (x1 - x0), 0, 1) ** 0.8);
  // Plates of bark still on it, long ones, and the bare wood between.
  for (let i = 0; i < 15; i++) {
    const u = (i * 0.618 + 0.05) % 1, x = x0 + 1.4 + u * (x1 - x0 - 5.4), v = 0.28 + 0.56 * r(), len = 1.2 + 2.6 * r(), h = 0.12 + 0.16 * r(), y = (q: number) => line(q) + thick(q) * v;
    l.sheet([[x, y(x), 1], [x + len * 0.3, y(x + len * 0.3) - h], [x + len * 0.75, y(x + len * 0.75) - h * 0.7], [x + len, y(x + len) - h * 0.2, 1], [x + len * 0.8, y(x + len * 0.8) + h * 0.7], [x + len * 0.35, y(x + len * 0.35) + h]], { paint: v < 0.5 ? wash('#D8C091', '#9A8262', y(x) - h, y(x) + h) : wash('#8E7B5E', '#574D3F', y(x) - h, y(x) + h), shade: { dx: 0.03, dy: 0.06, soft: 0.12, alpha: 0.34 }, step: 0.15, depth: 0.24, line: 0.4, hatch: Hatch.level });
  }
  // Stumps of branches, the pale break towards us.
  for (const [x, v, s, d] of [[25.4, 0.62, 0.24, -1], [32.2, 0.4, 0.3, 1], [34.9, 0.66, 0.2, -1]] as const) { const y = line(x) + thick(x) * v; limb(l, r, { pts: [[x, y], [x + d * s * 1.4, y + s * 0.7], [x + d * s * 2.6, y + s * 1.7]], w: [s, s * 0.62], tones: LOG, sun: SUN, line: 0.6 }); const e = [x + d * s * 2.6, y + s * 1.7] as const; l.sheet(Array.from({ length: 8 }, (_, i): Pt => { const a = i * 0.785, q = s * 0.6 * (i % 2 ? 1.05 : 0.86); return [e[0] + Math.cos(a) * q * 0.8, e[1] + Math.sin(a) * q]; }), { paint: '#E8C894', shade: null, step: 0.05, depth: 0.1, line: 0.5 }); }
  // The end towards the path, turned a little to us: bark around it, and every year it lived. In grey, too, one must see that this is a trunk.
  const ex = x0 + END, ey = L.y + 0.75, oval = (k: number, n = 22, dx = 0, dy = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * 6.2832, q = k * (1 + 0.025 * Math.sin(a * 3 + 1) + 0.015 * Math.sin(a * 5)); return [ex + dx + Math.cos(a) * END * q, ey + dy + Math.sin(a) * 0.76 * q]; });
  l.sheet(oval(1), { paint: wash('#8F7C62', '#4A3E34', L.y, L.y + 1.5), shade: { dx: -0.05, dy: 0.1, soft: 0.3, alpha: 0.5 }, step: 0.08, depth: 0.1, line: 0.9 });
  l.sheet(oval(0.86), { paint: (x, y) => mix3(hex('#FBE6BC'), hex('#D09A62'), clamp(Math.hypot((x - ex) / END, (y - ey) / 0.76) * 0.7 + (y - ey) * 0.3, 0, 1)), shade: null, step: 0.07, depth: 0.1, fill: 0.2, line: 0.5 });
  for (const [k, w] of [[0.72, 0.022], [0.57, 0.016], [0.45, 0.024], [0.31, 0.016], [0.17, 0.022]] as const) { const o = oval(k, 16, 0.05 * (0.86 - k), 0.09 * (0.86 - k)); seam(l, [...o, o[0]!], w, '#8E5B38'); }
  for (const a of [-1.9, 0.5, 2.6]) seam(l, [[ex + 0.05, ey + 0.08], [ex + 0.2 * Math.cos(a), ey + 0.36 * Math.sin(a)], [ex + END * 0.84 * Math.cos(a + 0.1), ey + 0.64 * Math.sin(a + 0.1)]], 0.022, '#6E3E2C');
  // The root plate: earth, stones and roots, torn out of the ground in one piece.
  const soil = (k: number, dx: number, dy: number, hi: string, lo: string, weight: number) => { const p: Pt[] = []; for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.2832, q = 1 + 0.07 * Math.sin(a * 3 + k * 5) + (r() - 0.5) * 0.13, x = cx + dx + Math.cos(a) * 2.35 * k * q, y = cy + dy + Math.sin(a) * 2.6 * k * q; p.push([x, Math.max(y, line(Math.min(x, x1)) + 0.1), i % 3 === 1 ? 1 : undefined]); } l.sheet(p, { paint: wash(hi, lo, cy + dy - 2.2 * k, cy + dy + 2.3 * k), shade: { dx: -0.06, dy: 0.14, soft: 0.5, alpha: 0.44 }, step: 0.14, fill: 0.7, depth: 1.1, line: weight, hatch: Hatch.cross }); };
  const root = (w: number, ...p: [number, number][]) => limb(l, r, { pts: p.map(([x, y]): Pt => [x1 + x, far + y]), w: [w, 0.035], tones: ROOT, sun: SUN, rings: 3, line: 0.7, grown: 0.22 });
  root(0.2, [-2.6, 3.4], [-3.8, 4.0], [-4.3, 4.6]); root(0.14, [-1.6, 4.4], [-1.3, 5.0], [-0.6, 5.2]); root(0.16, [0.2, 2.6], [1.2, 3.4], [1.3, 4.4]);
  root(0.12, [-0.6, 0.5], [-0.2, -0.4], [0.15, -0.8], [0.1, -1.25]); root(0.09, [-1.3, 0.4], [-1.2, -0.3], [-1.45, -0.75]);
  soil(1, 0, 0, '#CDB792', '#8A745A', 0.9); soil(0.86, 0.16, 0.1, '#D6BC92', '#94795C', 0.5); soil(0.62, 0.3, 0.1, '#A88C68', '#5E4C3C', 0.4);
  for (const [u, v, s] of [[-1.55, 1.1, 0.36], [0.9, 1.5, 0.42], [-0.35, 2.05, 0.3], [1.5, -0.2, 0.28], [-1.0, 0.2, 0.2], [0.35, 0.75, 0.2], [1.75, 0.7, 0.17], [-0.6, 1.2, 0.14]] as const) boulder(l, r, cx + u, cy + v, s, s * 0.8, STONE, { sun: 0.4, moss: null, shade: { dx: 0.03, dy: 0.08, soft: 0.12, alpha: 0.4 }, line: 0.6 });
  // Fine roots hang out of it everywhere.
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.2832 + r() * 0.2, x = cx + Math.cos(a) * 2.05, y = cy + Math.sin(a) * 2.3, k = 0.35 + 0.8 * r(); if (y < line(Math.min(x, x1)) + 0.5) continue; l.strip([[x, y], [x + Math.cos(a) * k * 0.6 + 0.08, y + Math.sin(a) * k * 0.45 + 0.1], [x + Math.cos(a) * k * 0.7, y + Math.sin(a) * k * 0.6 + 0.5 * k]], (t) => 0.035 * (1.1 - t), { paint: i % 2 ? '#C99E6C' : '#8F6644', mat: Mat.sheet, line: 0, shade: null, step: 0.15 }); }
  // The trunk goes into it like a wrist into a hand.
  root(0.42, [-4.6, 2.0], [-3.2, 2.5], [-2.5, 3.5], [-2.6, 4.7]); root(0.46, [-4.8, 1.6], [-2.6, 2.1], [-1.2, 3.2], [-0.8, 4.6]); root(0.4, [-4.4, 1.15], [-2, 1.35], [-0.2, 2.1], [0.75, 3.5]);
  root(0.2, [-1.9, 1.5], [-0.9, 2.7], [0.0, 3.3]); root(0.16, [-0.9, 0.75], [0.5, 0.95], [1.15, 1.5], [1.2, 2.05]);
  // This one will catch on the ledge.
  root(0.36, [-4.2, 0.62], [-1.6, 0.5], [0.8, 0.55], [1.72, 1.05], [1.95, 1.75]);
  // Moss lies along its back.
  moss(l, r, x0 + 1.7, x1 - 0.1, line, 0.5, MOSS, { line: INK, puff: 0 });
  for (const [x, s] of [[30.2, 0.55], [34.4, 0.7], [37.4, 0.6]] as const) fern(l, r, x, line(x) + 0.5, s, FERN, { hang: true, fronds: 5 });
  beard(l, r, 29, line(29) + thick(29) * 0.93, 0.8, 0.9, ['#8EA45A', '#6B8A50']); beard(l, r, 33.2, line(33.2) + thick(33.2) * 0.95, 1.0, 1.2, ['#8EA45A', '#6B8A50']);
  ember(l, x0 + 1.02, L.y + 1.14, 0.3); ember(l, x0 + 1.46, L.y + 0.92, 0.2);
  // Weak and wide, so that it dies away in the dark around it.
  l.glow(x0 + 1.1, L.y + 1.05, 2.4, 2.0, '#875814', Mat.pulse); l.glow(x0 + 1.1, L.y + 1.05, 1.2, 1.0, '#6E4810', Mat.pulse); l.glow(x0 + 1.1, L.y + 1.0, 2.2, 1.7, '#B07A26');
  return l;
}
/** Yellow brain fungus on the broken end. It has kept its colour when nothing else has. */
function ember(l: LayerBuilder, x: number, y: number, s: number) {
  for (const [u, v, k, c] of [[0.5, 0.2, 0.62, '#B97718'], [-0.45, 0.25, 0.66, '#C98420'], [0.05, 0.42, 0.6, '#D9922A'], [0.1, -0.12, 0.74, ACCENT], [-0.12, 0.08, 0.36, '#FFD27A']] as const)
    l.sheet(Array.from({ length: 9 }, (_, i): Pt => { const a = i * 0.698, q = s * k * (1 + 0.09 * Math.sin(i * 2.7 + u * 9)); return [x + u * s + Math.cos(a) * q, y + v * s + Math.sin(a) * q * 0.8]; }), { paint: c, mat: Mat.ink, shade: { dx: 0.02, dy: 0.05, soft: 0.08, alpha: 0.3 }, step: 0.05, depth: 0.1 });
}

function props(page: PageDef, g: Rest): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), tl = on(g.left.pts), tr = on(g.right.pts), gx = page.goal.x, x0 = g.l.near, x1 = g.l.far;
  for (const [x, s] of [[-3, 1.5], [1.6, 1.2], [6.9, 1.0], [12.6, 1.15], [16.4, 0.75], [x0 - 0.9, 0.7]] as const) fern(l, r, x, tl(x) + 0.14, s, FERN, { cast: true });
  for (const [x, s] of [[x1 + 2.2, 0.8], [x1 + 5, 1.0], [gx + 5.2, 1.3], [gx + 9.6, 1.1], [gx + 13.8, 1.5], [gx + 18, 1.3]] as const) fern(l, r, x, tr(x) + 0.14, s, FERN, { cast: true });
  for (const [x, h, d] of [[13.7, 0.95, 1], [14.1, 0.6, -1], [-1.4, 1.1, 1]] as const) crozier(l, x, tl(x) + 0.1, h, d, '#A9BF62');
  for (const [x, h, d] of [[x1 + 6.1, 0.9, -1], [gx + 6.8, 1.1, 1]] as const) crozier(l, x, tr(x) + 0.1, h, d, '#A9BF62');
  litter(l, r, -6, x0 - 0.5, tl, 60, 0.42, RUST); litter(l, r, x1 + 0.5, g.right.x1, tr, 60, 0.42, RUST);
  caps(l, r, 4.4, tl(4.4) + 0.05, 5, 0.6, '#B98A58', '#E6D9B8', true); caps(l, r, gx - 5.4, tr(gx - 5.4) + 0.05, 4, 0.55, '#B98A58', '#E6D9B8', true); caps(l, r, gx + 8, tr(gx + 8) + 0.05, 4, 0.6, '#A06A48', '#E6D9B8', true);
  for (const [x, n, h] of [[9, 8, 0.7], [18.6, 8, 0.6]] as const) tuft(l, r, x, tl(x) + 0.12, { n, h, w: 0.05, cast: true, paints: ['#6E9152', '#93B165', '#527F4B'] });
  return [l, well(l, gx, tr, ['#B4BC7C', '#6E7F4C'], PEBBLE)];
}
/** Light falls in where the tree stood: on its back, and on the ledge. */
function light(g: Rest): LayerBuilder {
  const l = new LayerBuilder(), { l: L, ledge } = g;
  shaft(l, 38.5, -24, 27.5, L.y + 0.4, 1.0, 3.2, [0.5, 0.48, 0.28]); shaft(l, 36, -24, 23.6, L.y, 0.4, 1.2, [0.26, 0.26, 0.14]); shaft(l, 44.5, -26, 36.5, L.y + 1, 0.5, 1.5, [0.26, 0.26, 0.15]); shaft(l, 52, -29, L.far + 4.2, ledge + 0.3, 0.8, 2.6, [0.46, 0.44, 0.25]);
  return l;
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(78), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 };
  for (const [x, k] of [[-5, 3.4], [-2.4, 2.6], [3.6, 3.0], [6.2, 2.2], [57, 3.2], [59.6, 2.4], [75, 3.4]] as const) fern(l, r, x, -0.6, k, ['#1C3B31', '#2B5142', '#142E27'], { fronds: 7, shade: s });
  return l;
}
/** Leaves right over the eye: they hang in over the upper edge of the picture, and nobody sees from what. */
function eaves(): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(71);
  for (const [x, d] of [[-7, 1], [-3.6, 1], [0.4, 1], [66, -1], [70.5, -1], [76, -1]] as const) twig(l, r, [[x, -2.4], [x + d * 2, -1.1], [x + d * 4.2, 0.2], [x + d * 5.6, 1.9]], 1.25, 17, ['#1F4234', '#2B5341', '#173529'], '#142720', { shade: null });
  return l;
}

// Low, so that it hides nothing of the hollow.
const SILL = -7.2;
function build(page: PageDef): Scene {
  const g = atRest(page), land = ground(g), [things, rim] = props(page, g), f = rng(87), far = (par: number, haze: number, soft: number): LayerDef => ({ paper: depths(par), par, thick: 0.04, haze, soft });
  banks(land, g);
  const trunk: Mover = { paper: fallen(g), how: 'lever', pivot: { x: g.l.pivot, y: g.l.y }, par: 1, thick: 0.09, push: true, tone: [0.2, 0.86] };
  return {
    anchor: ANCHOR,
    sky: { top: hex('#4F7A5C'), mid: hex('#9FBA85'), low: hex('#DBE4B6'), band: hex('#EDF2D0'), sun: hex('#F0F0C6'), horizon: 0.55, sunAt: [0.08, -0.12, 0.34, 0.30], cloud: [0.5, 0.8, 0.3, 0.25] },
    far: [
      { paper: new LayerBuilder(), par: 0.04, thick: 0.03 }, far(0.11, 0.34, 2), far(0.24, 0.16, 1.4), { paper: roof(0.3), par: 0.3, thick: 0.04, haze: 0.14, soft: 1.4 }, far(0.46, 0.06, 1.1), { paper: roof(0.5), par: 0.5, thick: 0.05, soft: 1.4 },
      { paper: shoulder(), par: 0.74, thick: 0.07 },
    ],
    ground: { paper: land, par: 1, thick: 0.09, push: true, tone: [0.165, 0.71] }, movers: [trunk],
    near: [{ paper: things, par: 1, thick: 0.07, push: true }, { paper: light(g), par: 0.95, thick: 0.05 }],
    over: rim,
    front: [{ paper: eaves(), par: 1.25, thick: 0.08, soft: 4, sill: 1, tone: [0.2, 0.42] }, { paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.22, 0.5] }, bank({
      x0: -22, x1: 100, seed: rng(86), sill: SILL, earth: ['#3A4A33', '#16261F'], stone: ['#6E8272', '#253E37'],
      plant: (p, x, y, s) => fern(p, f, x, y, 1.5 * s, ['#2B5142', '#3A6349', '#1C3B31'], { shade: null }),
    })],
    wisp: { x: 30.4, y: -7.0, size: 0.92, par: 0.06, after: 1, paper: hex('#FBF9E6'), graphite: hex('#56705C'), lead: 0.8, fade: [-2, 1], pose: { yaw: 128, hip: [0, 4.6], spine: [22, 50, 100], right: [20, 40], left: [8, 20], legRight: [6, -4], legLeft: [-8, -12] } },
    birds: [{ x: 26, y: -11.5, size: 0.3, fly: 3.4, par: 0.2 }],
    air: hex('#D3DEB2'), shade: hex('#0F2620'), sun: [3, -9, 0.7], cast: [-0.5, 0.28, 0.46], sand: hex('#B9A878'), dust: [0.06, 0.12],
  };
}
export const lever: Place = {
  light: { x: SUN.x, y: SUN.y, color: [1.02, 1.03, 0.90] },
  grade: { warm: [1.04, 1.05, 0.94], cool: [0.94, 1.01, 0.99], sun: [0.12, 0.40] },
  build,
};

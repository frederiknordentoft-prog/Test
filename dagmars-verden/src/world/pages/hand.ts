import { clamp, lerp, smooth } from '../../core/math';
import { hex, type RGB } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import { VOID, type PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, type Paint, type Shade } from '../builder';
import { seedheads, sward, tuft } from '../flora';
import { deep, fern, foliage } from '../forest';
import type { Pt } from '../geom';
import { rag, shaft, sunDisc } from '../heaven';
import { ammonite, blocks, on, pocket, roots, slab, slopeStrokes, strata, type Block } from '../land';
import type { Place } from '../places';
import { rock, type Greys } from '../rock';
import type { Scene } from '../scene';
import { surf, water } from '../sea';
import { well } from '../well';

/**
 * Back through the whole book: crags, the forest with its great trunks, the dunes, a last shore. One long walk from night to morning, so every colour
 * is a question of how far along (X, in the plane of play) and how near (0 the horizon .. 1 right behind the path).
 */
const ANCHOR = { x: 70, y: -7 };
/** Where the crags give way to trees, the trees to dunes, and the dunes to water. */
const TREES = 38, DUNES = 84, SHORE = 116;
const NIGHT = ['#7F8ECC', '#4D5EA4', '#2B3A72'].map(hex) as [RGB, RGB, RGB], DUSK = ['#B3A3D6', '#7A6EAE', '#47427C'].map(hex) as [RGB, RGB, RGB], DAWN = ['#F8D2C8', '#DBAAB8', '#A07CA4'].map(hex) as [RGB, RGB, RGB];
const shade3 = (c: [RGB, RGB, RGB], k: number) => (k < 0.5 ? mix3(c[0], c[1], k * 2) : mix3(c[1], c[2], k * 2 - 1));
const hue = (X: number, k: number): RGB => (X < 72 ? mix3(shade3(NIGHT, k), shade3(DUSK, k), smooth(18, 72, X)) : mix3(shade3(DUSK, k), shade3(DAWN, k), smooth(72, 128, X)));
const SOFT: Shade = { dx: 0.08, dy: -0.05, soft: 0.6, alpha: 0.28 }, GREY: Greys = [['#B4BFE8', '#5A679F'], ['#9DAADB', '#4C598F'], ['#C6C4E6', '#6D6DA4']];

// ---------------------------------------------------------------- what stands behind

/** A belt of country, `par` deep: one line of hills from end to end, and on it what grows there. k: how near it looks. */
function belt(par: number, k: number): LayerBuilder {
  const l = new LayerBuilder(par > 0.5 ? 0.4 : 0.2), r = rng(Math.round(par * 977)), at = deep(ANCHOR, par), half = 18 / par, world = (x: number) => ANCHOR.x + (x - ANCHOR.x) / par, from = Math.max(-34, ANCHOR.x - 90 - half), to = 156 + half;
  const paint = (top: number, d = 0): Paint => (x, y) => mix3(hue(world(x), clamp(k + d, 0, 1)), hue(world(x), clamp(k + d - 0.34, 0, 1)), smooth(top, top + 9 * par, y));
  const big = 1 / (0.35 + par), line: Pt[] = [];
  /** Height of the land here: broken rock, then the floor of a forest, then round dunes that sink into the water. */
  const land = (X: number) => {
    const u = X * big * 0.16, crag = (5.5 + 3 * Math.sin(u * 1.3 + k * 9)) * big * (par > 0.5 ? 0.62 : 0.62 + 0.8 * (1 - smooth(0, TREES, X))), dune = (2.0 + 1.7 * Math.sin(X * big * 0.19 + k * 5) + 0.6 * Math.sin(X * big * 0.43)) * big * 0.5;
    return -(crag * (1 - smooth(TREES - 16, TREES + 4, X)) + (0.8 + 0.5 * Math.sin(u * 3)) * smooth(TREES - 16, TREES, X) * (1 - smooth(DUNES - 8, DUNES + 10, X)) + dune * smooth(DUNES - 10, DUNES + 10, X) * (1 - smooth(SHORE - 6, SHORE + 30, X)));
  };
  // Rock is broken: a steep side and a long one, peak after peak.
  const peaks: Pt[] = [];
  for (let X = from, up = true; X < to; up = !up) {
    const rocky = X < TREES - 4, tall = r(), rise = rocky ? (up ? -0.4 - 5.6 * tall * tall : 1.8) * big * 1.25 : 0, [x, y] = at(X, land(X) + rise);
    line.push([x, y, rocky ? 1 : undefined]); if (rocky && up && tall > 0.3) peaks.push([x, y]);
    if (rocky && up && r() < 0.6) { const w = (0.5 + 1.3 * r()) * par * big * 1.5; line.push([x + w, y + w * (0.1 + 0.35 * r()), 1], [x + w * 1.15, y + w * 0.9, 1]); X += w / par; }
    X += (rocky ? (up ? 1.6 + 3.4 * tall : 2.4 + 8 * r() * r()) : 2.6) / Math.min(1, par * 1.5);
  }
  const a = line[0]!, z = line.at(-1)!, top = Math.min(...line.map((p) => p[1]));
  const ground = on(line);
  // Firs on the rocks, and then the trunks, which are never seen to end.
  const fir = (X: number, h: number) => {
    // Tier under tier, each a little wider, its boughs hanging.
    const [x] = at(X, 0), y = ground(x) + 0.2, s = h * par, n = Math.max(5, Math.round(h * 0.75));
    l.strip([[x, y + 0.2], [x, y - s * 0.94]], (t) => 0.035 * s * (1.1 - t), { paint: paint(y - s, 0.3), mat: Mat.sheet, shade: null, step: s / 3, line: 0 });
    for (let i = n; i > 0; i--) {
      const t = i / n, w = s * (0.035 + 0.17 * t ** 0.9) * (0.85 + 0.3 * r()), v = y - s * (1 - 0.86 * t), up = s * (0.10 + 0.13 * t), q = (d: number, e: number): Pt => [x + d * w, v + e * up, 1];
      l.sheet([q(0.03, -1.15), [x + 0.42 * w, v - 0.42 * up], q(1, 0.16 * r()), q(0.66, 0.02), q(0.5, 0.2), q(0.2, 0.04), q(0, 0.24), q(-0.26, 0.04), q(-0.52, 0.2), q(-0.7, 0), q(-1, 0.16 * r()), [x - 0.42 * w, v - 0.42 * up]], { paint: (px, py) => mix3(hue(world(x), clamp(k + 0.20 - 0.14 * (px - x) / w, 0, 1)), hue(world(x), clamp(k - 0.05, 0, 1)), smooth(y - s * 0.5, y + 1, py)), shade: par > 0.5 && i < n ? { dx: 0.02, dy: 0.1, soft: 0.25, alpha: 0.24 } : null, step: 0.4, depth: 0.55, line: 0.2 });
    }
  };
  const trunk = (X: number, w: number, lean: number) => {
    const [x] = at(X, 0), y = ground(x) + 1.7 * par, s = w * par, edge = (d: 1 | -1, t: number): Pt => [x + lean * par * t * t * 8 + d * s * (1 - 0.3 * t + 1.1 * Math.exp(-t * 26) + 0.05 * Math.sin(t * 19 + X + d)), y - t * 34], T = [0, 0.03, 0.08, 0.16, 0.3, 0.5, 0.75, 1], lit = (px: number, py: number) => clamp(0.5 + (px - x - lean * par * ((y - py) / 34) ** 2 * 8) / (2.2 * s), 0, 1);
    l.sheet([...T.map((t) => edge(-1, t)), ...[...T].reverse().map((t) => edge(1, t))].map(([p, q], i): Pt => (i === 0 || i === 7 || i === 8 || i === 15 ? [p, q, 1] : [p, q])), { paint: (px, py) => mix3(hue(world(x), clamp(k + 0.24, 0, 1)), hue(world(x), clamp(k - 0.34, 0, 1)), smooth(0.35, 1, lit(px, py))), shade: { dx: -0.06, dy: 0, soft: 0.5, alpha: 0.24 }, step: 1, depth: 0.55, fill: Math.max(0.6, s * 0.7), line: 0.35, hatch: Hatch.fall });
    if (par > 0.5) for (let i = 0; i < 4; i++) { const t0 = 0.02 + 0.5 * r(), u = -0.7 + 1.4 * r(), p = [0, 0.04, 0.09, 0.15].map((d): Pt => { const e = edge(1, t0 + d), q = edge(-1, t0 + d); return [lerp(q[0], e[0], 0.5 + u / 2 + 0.01 * Math.sin(d * 50 + i)), e[1]]; }); l.strip(p, (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: () => hue(world(x), clamp(k + 0.4, 0, 1)), mat: Mat.sheet, line: 0, shade: null, step: 0.8 }); }
  };
  if (par > 0.2) {
    const s = 1 / par;
    for (let X = -24; X < TREES + 6; X += (4.4 + 6 * r()) * Math.sqrt(s)) fir(X, 7 + 8 * r());
    for (let X = TREES - 6; X < DUNES + 2; X += (6.5 + 5.5 * r()) * Math.sqrt(s) * 0.8) trunk(X, (0.8 + 1.1 * r()) * (par > 0.5 ? 1.15 : 1.3), (r() - 0.5) * 0.9);
  }
  l.sheet([[a[0], 14, 1], [a[0], a[1], 1], ...line.slice(1, -1), [z[0], z[1], 1], [z[0], 14, 1]], { paint: paint(top, 0.04), shade: SOFT, step: par > 0.5 ? 0.5 : 0.35, depth: 0.55, fill: 2.4, hatch: Hatch.slope, follow: ground });
  // Each peak turns one side away from the morning.
  for (const [x, y] of peaks) { const w = (1.2 + 2 * r()) * par * big * 1.5, h = (3 + 3.5 * r()) * par * big * 1.3; l.sheet([[x, y + 0.02, 1], [x + w * 0.16, y + h * 0.3, 1], [x - w * 0.05, y + h * 0.55, 1], [x + w * 0.1, y + h, 1], [x - w * 0.55, y + h * 0.92, 1], [x - w * 0.8, y + h * 0.6, 1]], { paint: (_x, v) => mix3(hue(world(x), clamp(k + 0.3, 0, 1)), hue(world(x), clamp(k, 0, 1)), smooth(y + h * 0.2, y + h * 0.95, v)), shade: null, step: 0.6, depth: 0.24, line: 0 }); }
  if (par > 0.5) {
    for (let X = TREES - 2; X < DUNES; X += 5 + 5 * r()) { const [x] = at(X, 0); fern(l, r, x, ground(x) + 0.15, 1.5 + r(), [hue(X, 0.35), hue(X, 0.62)].map((c): Paint => () => c), { fronds: 4, shade: null }); }
    for (let X = DUNES + 2; X < SHORE + 8; X += 4 + 4 * r()) { const [x] = at(X, 0); tuft(l, r, x, ground(x) + 0.1, { n: 9, h: 1.5 + 0.8 * r(), w: 0.06, lean: 0.6, dir: -1, shade: null, paints: [hue(X, 0.3), hue(X, 0.7), hue(X, 0.5)].map((c): Paint => () => c) }); }
  }
  return l;
}
/** Long clouds, lit from below where the morning is, a thin old moon, and the last star. */
function sky(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(12);
  const moon: Pt[] = []; for (let i = 0; i <= 12; i++) { const a = -1.9 + (i / 12) * 3.5; moon.push([60.4 + 1.15 * Math.cos(a), -15.6 + 1.15 * Math.sin(a), i % 12 ? undefined : 1]); } for (let i = 11; i > 0; i--) { const a = -1.9 + (i / 12) * 3.5; moon.push([60.05 + 1.02 * Math.cos(a), -15.72 + 1.06 * Math.sin(a)]); }
  l.sheet(moon, { paint: '#FFF8E4', shade: null, step: 0.12, depth: 0.1, line: 0.3 });
  for (const [x, y, w, h, t] of [[48, -12.6, 17, 0.9, 0.02], [66, -14.4, 15, 1.0, -0.03], [75, -11.2, 18, 0.9, -0.02], [58, -9.6, 13, 0.6, 0.01], [80, -17.6, 14, 1.2, -0.05], [72, -8.4, 16, 0.5, -0.01]] as const) { const d = smooth(52, 84, x + w / 2); rag(l, r, x, y, w, h, d > 0.5 ? ['#A48FC0', '#FFC4B2'] : ['#6F7CC0', '#B7A4D0'], 0.5, t, 1, true); }
  return l;
}

// ---------------------------------------------------------------- the path

/** Colour of the ground: moonlit rock, moss in the forest, sand that the morning has reached. */
const COVER: [number, string, string][] = [[6, '#9CACE2', '#5564A4'], [TREES + 2, '#86A9BE', '#45618C'], [DUNES - 4, '#8FA5B4', '#58648E'], [DUNES + 10, '#CDB3C6', '#8C7FA8'], [SHORE + 8, '#F0CABB', '#B694AC']];
const cover = (X: number, low: 0 | 1): RGB => { const n = COVER.findIndex(([x]) => x > X), i = n < 0 ? COVER.length - 1 : Math.max(1, n), a = COVER[i - 1]!, b = COVER[i]!; return mix3(hex(a[1 + low] as string), hex(b[1 + low] as string), smooth(a[0], b[0], X)); };
/** The path itself. What grows on it hangs over every edge, and below is one bed of stone. tear: where the page ends; its edge there is the white inside of the paper. */
function ground(l: LayerBuilder, land: Block[], tear: number): LayerBuilder {
  const r = rng(5);
  // A crack is as dark as it is deep.
  land.slice(1).forEach((b, i) => { const a = land[i]!, y = Math.max(on(a.pts)(a.x1), on(b.pts)(b.x0)) + 0.5; l.sheet([[a.x1 - 0.3, y + 0.2, 1], [(a.x1 + b.x0) / 2, y], [b.x0 + 0.3, y + 0.2, 1], [b.x0 + 0.3, 15, 1], [a.x1 - 0.3, 15, 1]], { paint: '#1B2350', shade: null, step: 0.6, depth: 0.24, line: 0 }); });
  for (const b of land) {
    const top = on(b.pts), rags: Pt[] = [], P = b.pts.slice();
    l.sheet(slab(b.pts), { paint: (x, y) => mix3(cover(x, 0), cover(x, 1), smooth(0, 5, y - top(x))), shade: { dx: 0.1, dy: -0.06, soft: 0.8, alpha: 0.36 }, step: 0.4, fill: 2, depth: 0.55, line: INK, hatch: Hatch.slope, follow: top });
    slopeStrokes(l, r, (x) => top(x) + 0.3, b.x0, b.x1, Math.round((b.x1 - b.x0) * 0.7), 0.6, ['#B7C0E8', '#7C86BE', '#D9BCCB']);
    strata(l, b, top, [{ k: 2.3, amp: 0.4, f: 0.19, paint: (x, y) => mix3(cover(x, 1), hue(x, 1), smooth(0, 3, y - top(x) - 2)) }]);
    for (let x = b.x0 + 1.5 + 2 * r(); x < b.x1 - 1.5; x += 3.4 + 3.6 * r()) { const c = [0.1, 0.5].map((k) => mix3(cover(x, 0), hue(x, 1), k)).map((q) => '#' + q.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')) as [string, string], y = top(x), k = r(); if (k < 0.42) roots(l, r, x, y + 0.5, 1.8 + 1.8 * r(), c[0]); else if (k < 0.86) pocket(l, r, x, y + 2.6 + 2 * r(), 0.9 + 0.9 * r(), [...c, '#8C86B8']); else ammonite(l, x, y + 4, 0.6 + 0.7 * r(), r() < 0.5 ? 1 : -1, c[0]); }
    for (let x = b.x1 - 0.3; x > b.x0 + 0.3; x -= 0.7) rags.push([x, top(x) + 0.66 + 0.13 * Math.sin(x * 1.9) + 0.10 * Math.sin(x * 4.3) + 0.24 * r() ** 3]);
    l.sheet([...P, ...rags], { paint: (x, y) => mix3(mix3(cover(x, 0), [1, 1, 1], 0.28), cover(x, 0), smooth(0, 0.5, y - top(x))), shade: { dx: 0.06, dy: 0.14, soft: 0.3, alpha: 0.2 }, step: 0.28, depth: 0.24, fill: 0.5, line: INK });
    if (b.x1 === tear) for (const d of [0, 1]) l.sheet(torn(b.x1 - 0.42 + d * 0.16, top(b.x1) + 0.02, 15, 0.5 - d * 0.14, r), { paint: d ? '#FFFDF6' : '#DCD3DC', mat: Mat.torn, shade: { dx: 0.1, dy: 0.05, soft: 0.3, alpha: 0.3 }, step: 0.25, depth: 0.55 });
  }
  return l;
}
/** A strip along a tear, ragged on both sides. */
function torn(x: number, y0: number, y1: number, w: number, r: Rng): Pt[] {
  const a: Pt[] = [], b: Pt[] = [], far = (y: number) => 0.22 * Math.sin(y * 0.55) + 0.12 * Math.sin(y * 1.7 + 1);
  for (let y = y0; y <= y1; y += 0.55) { a.push([x + far(y) * Math.min(1, (y - y0) * 0.5) + 0.1 * r(), y]); b.unshift([x + w * (0.8 + 0.4 * r()) + far(y) * Math.min(1, (y - y0) * 0.5), y]); }
  return [...a, ...b];
}
/** A new page lies behind the tear: one clean sheet with the morning on it, as high as one can see. */
function morning(b: Block, end: number): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(31), x = b.x0 - 0.5, y0 = -42, H = -6.4, left: Pt[] = [], sun = { x: x + 15.5, y: H - 2.1 };
  for (let y = 15; y > y0; y -= 0.6) left.push([x + 0.3 * Math.sin(y * 0.5 + 2) + 0.16 * Math.sin(y * 1.9) + 0.14 * r(), y]);
  const sheet = (d: number, far: readonly Pt[], m: typeof Mat.torn | typeof Mat.sheet, paint: Paint, shade: Shade | null) => l.sheet([...left.map(([px, y], i): Pt => [px + d, y, i ? undefined : 1]), ...far], { paint, mat: m, shade, step: 0.3, fill: far.length > 2 ? 0 : 3, depth: 1.1 });
  const day = (px: number, y: number): RGB => { const v = clamp((y - H + 16) / 16, 0, 1), c = v < 0.55 ? mix3(hex('#A9B4E0'), hex('#E3C3D8'), v / 0.55) : mix3(hex('#E3C3D8'), hex('#FFDDC0'), (v - 0.55) / 0.45), s = Math.exp(-(((px - sun.x) / 9) ** 2) - ((y - sun.y) / 5) ** 2); return mix3(c, hex('#FFF1D2'), 0.85 * s); };
  sheet(0.3, [[end, y0, 1], [end, 15, 1]], Mat.sheet, day, { dx: -0.3, dy: 0.1, soft: 0.9, alpha: 0.42 });
  sunDisc(l, sun.x, sun.y, 1.35, '#FFFDF0', '#6A3A2E');
  for (const [u, y, w, h] of [[3, H - 8.6, 12, 0.8], [13, H - 11.4, 13, 1.0], [6, H - 5.2, 8, 0.4]] as const) rag(l, r, x + u, y, w, h, ['#F6D8DC', '#E8A9A8'], 0.4, -0.02, 1, true);
  const wide = end - x - 0.3, sea = (y: number, k: number) => ({ y, amp: 0.02 + k * 0.05, len: 4, top: k ? '#8FA3CC' : '#A9A8CC', low: k ? '#D9BFD0' : '#E9C4BE', glint: '#FFF0DC', drift: 0, deep: 9 });
  water(l, r, x + 0.5, x + wide, sea(H, 0), { x: sun.x, spread: 2.2, color: '#FFF6DE' }, null); surf(l, r, x + 0.5, x + wide, { ...sea(H + 2.1, 1), deep: 16 }, '#FFF9EE');
  ground(l, [b], NaN);
  // Its torn edge is the white inside of the paper, and goes all the way up.
  sheet(0, left.map(([px, y]): Pt => [px + 0.62 + 0.3 * r(), y]).reverse(), Mat.torn, '#FFFCF4', { dx: 0.14, dy: 0.06, soft: 0.4, alpha: 0.3 });
  return l;
}

/** What stands on the path: little, and only where nobody needs the ground to be clear. */
function props(page: PageDef, land: Block[]): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(9), gx = page.goal.x, inside = (x: number, m = 0.7) => land.find((b) => x > b.x0 + m && x < b.x1 - m), tint = (X: number): Paint[] => [0.2, 0.55, 0.8].map((k) => { const c = mix3(hue(X, k), cover(X, 0), 0.4); return () => c; });
  for (let x = -12; x < page.width + 16; x += 2.2 + 3.4 * r()) {
    const b = inside(x);
    if (!b || Math.abs(x - gx) < 4) continue;
    const y = on(b.pts)(x), rocky = x < TREES - 6, sandy = x > DUNES;
    if (Math.abs(on(b.pts)(x + 0.4) - on(b.pts)(x - 0.4)) > 0.7) continue;
    if (rocky && r() < 0.5) { const w = 0.3 + 0.4 * r(); rock(l, r, x, y + 0.16, w, w * 0.7, GREY, { cast: true }); if (r() < 0.6) rock(l, r, x + w * 1.3, y + 0.14, w * 0.5, w * 0.34, GREY, { cast: true }); }
    else if (!rocky && !sandy && r() < 0.62) fern(l, r, x, y + 0.14, 0.9 + 0.7 * r(), tint(x), { fronds: 5, cast: true });
    else if (sandy && r() < 0.25) seedheads(l, r, x, y + 0.1, 4, 1.5, tint(x)[1]!, -0.6);
    else tuft(l, r, x, y + 0.12, { n: 8, h: 0.8 + (sandy ? 0.9 : 0.4) * r(), w: 0.055, lean: 0.55, dir: -1, cast: true, paints: tint(x) });
  }
  for (const b of land) if (b.x1 > DUNES) sward(l, r, Math.max(b.x0 + 0.3, DUNES), Math.min(b.x1, gx - 3.5) - 0.3, on(b.pts), { step: 0.34, h: 0.6, w: 0.036, paints: tint(DUNES + 20), lean: 0.8, dir: -1 });
  logs(l, page);
  return l;
}
/** A raised box in the ground that is no longer than a step is a log: round, with its rings towards us. */
function logs(l: LayerBuilder, page: PageDef) {
  const g = page.ground;
  for (let i = 0; i + 3 < g.length; i++) {
    const [a, b, c, d] = [g[i]!, g[i + 1]!, g[i + 2]!, g[i + 3]!];
    if (a[0] !== b[0] || c[0] !== d[0] || c[0] - b[0] > 2.4 || b[1] >= a[1] || c[1] >= d[1] || [a, b, c, d].some((p) => p[1] >= VOID)) continue;
    const x0 = b[0], x1 = c[0], w = x1 - x0, y = Math.min(b[1], c[1]), h = Math.min(0.75, w * 0.42), m = (x0 + x1) / 2, wood = [hue(m, 0.1), hue(m, 0.62)] as const;
    l.sheet([[x0, y, 1], [m, y - 0.01], [x1, y, 1], [x1 + 0.1, y + h * 0.5], [x1 - 0.04, y + h, 1], [x0 + 0.05, y + h * 1.06, 1], [x0 - 0.1, y + h * 0.5]], { paint: (_x, v) => mix3(wood[0], wood[1], smooth(0, h, v - y)), shade: { dx: 0.08, dy: 0.1, soft: 0.3, alpha: 0.4 }, step: 0.12, fill: 0.2, depth: 0.24, line: INK });
    for (const k of [0.34, 0.66]) l.strip([[x0 + 0.06, y + h * k], [m, y + h * (k + 0.05)], [x1 - 0.04, y + h * k]], (t) => 0.02 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: () => wood[1], mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
  }
}
/** Low along the edge of the picture, all the way across: what one runs past. Ferns in the forest, grass before and after. */
function verge(): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(83), par = 1.35, x = (X: number) => ANCHOR.x + (X - ANCHOR.x) * par, dark = (X: number): Paint[] => [0.35, 0.6, 0.78].map((k) => { const c = mix3(hue(X, 1), [0.05, 0.06, 0.16], k); return () => c; });
  for (let X = -12; X < 124; X += 3.2 + 3.4 * r()) {
    const u = x(X), p = dark(X), h = 3.4 + 1.4 * r();
    if (X > TREES - 4 && X < DUNES && r() < 0.75) fern(l, r, u, 0.2, h, p, { fronds: 5, shade: null });
    else tuft(l, r, u, 0.2, { n: 8, h: h * 0.95, w: 0.12, lean: 0.6, dir: -1, shade: null, paints: p, wilt: 0.3 });
  }
  return l;
}
/** Right before the eye and gone again: dark grass and ferns from below, boughs from above. Nothing tells more about speed. */
function rush(above: boolean): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(above ? 81 : 80), par = 1.5, x = (X: number) => ANCHOR.x + (X - ANCHOR.x) * par, dark = (X: number): Paint[] => [0.2, 0.45, 0.65].map((k) => { const c = mix3(hue(X, 1), [0.06, 0.07, 0.18], k); return () => c; });
  if (above) for (let X = TREES + 2; X < DUNES + 2; X += 9 + 6 * r()) for (const [u, v, w] of [[-1.6, 0.2, 2.6], [1.4, 0.6, 2.2], [0.2, 1.4, 1.7]] as const) foliage(l, r, x(X) + u, v - 0.6, w, w * 0.42, 0.38, dark(X)[0]!, { shade: null, line: 0.1, fill: 2 });
  else for (let X = -8; X < 126; X += 7 + 7 * r()) if (X > TREES && X < DUNES) fern(l, r, x(X), 0.2, 3.2 + 1.4 * r(), dark(X), { fronds: 5, shade: null }); else tuft(l, r, x(X), 0.1, { n: 9, h: 2.6 + 1.2 * r(), w: 0.13, lean: 0.7, dir: -1, shade: null, paints: dark(X), wilt: 0.3 });
  return l;
}

function build(page: PageDef): Scene {
  const land = blocks(page.ground), last = land.at(-1)!, tear = land.at(-2)!.x1, spring = new LayerBuilder(0.9), rim = well(spring, page.goal.x, on(last.pts), ['#F3D3C2', '#B998AC'], GREY), beams = new LayerBuilder();
  shaft(beams, last.x0 + 17, -12, last.x0 - 14, 3, 0.6, 3.4, [0.30, 0.17, 0.13]); shaft(beams, last.x0 + 16, -14, last.x0 - 22, -2, 0.6, 2.6, [0.24, 0.13, 0.12]);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#3F4C96'), mid: hex('#8779B8'), low: hex('#F0A9A4'), band: hex('#C98BA8'), sun: hex('#FFD2B4'), bare: hex('#A9A6DA'), horizon: 0.60, sunAt: [0.42, 0.09, 0.42, 0.17], cloud: [0.5, 0.3, 0.55, 0.3] },
    far: [
      { paper: sky(), par: 0.04, thick: 0.03, soft: 1.8, free: 0.35, tone: [0.5, 0.98] }, { paper: belt(0.14, 0.14), par: 0.14, thick: 0.03, haze: 0.05, soft: 1.8, free: 0.3, tone: [0.40, 0.84] },
      { paper: belt(0.34, 0.4), par: 0.34, thick: 0.05, haze: 0.04, soft: 1.3, free: 0.15, tone: [0.30, 0.74] }, { paper: belt(0.62, 0.7), par: 0.62, thick: 0.07, tone: [0.22, 0.66] },
      { paper: morning(last, page.width + 24), par: 1, thick: 0.09, free: 0.8, tone: [0.44, 0.97] },
    ],
    ground: { paper: ground(new LayerBuilder(1), land.slice(0, -1), tear), par: 1, thick: 0.1, push: true }, near: [{ paper: props(page, land), par: 1, thick: 0.06, push: true }, { paper: spring, par: 1, thick: 0.06, free: 0.7 }, { paper: beams, par: 0.9, thick: 0.05 }], over: { ...rim, free: 0.7 },
    front: [{ paper: verge(), par: 1.35, thick: 0.1, soft: 3.2, sill: -60, tone: [0.18, 0.46] }, { paper: rush(true), par: 1.5, thick: 0.1, soft: 4, sill: 1, tone: [0.2, 0.5] }, { paper: rush(false), par: 1.5, thick: 0.1, soft: 4, duck: true, sill: -60, tone: [0.18, 0.46] }],
    // It does not stand on the horizon here.
    wisp: { x: 70, y: -5, size: 0.001, par: 0.05, after: 0, paper: hex('#FFF9EC'), graphite: hex('#5E6480'), lead: 0, fade: [-2, 1], pose: { yaw: 90, hip: [0, 4.6], spine: [4, 10, 20], right: [6, 10], left: [6, 10], legRight: [2, -2], legLeft: [-2, -4] } },
    birds: [{ x: last.x0 + 9, y: -15, size: 0.5, fly: 4.5, par: 0.96 }, { x: last.x0 + 11, y: -17, size: 0.4, fly: 5, par: 0.96 }],
    air: hex('#C9A6C6'), shade: hex('#232B5C'), sun: [11, -1, 0.7], cast: [-1.5, 0.26, 0.4], sand: hex('#D8C4DC'), dust: [-0.3, -0.05],
    night: { dark: [0.44, 0.48, 0.74], deep: 0.92, calm: 0.22, hue: 0.45 },
  };
}
export const hand: Place = {
  light: { x: 0.80, y: -0.60, color: [1.04, 0.95, 0.98] },
  grade: { warm: [1.05, 1.0, 0.98], cool: [0.96, 0.98, 1.05], sun: [0.84, 0.5] },
  build,
};

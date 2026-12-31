import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import { profileAt, type PageDef } from '../../sim/page';
import { Air, Hatch, INK, LayerBuilder, mix3, wash, type Shade } from '../builder';
import { reed, seedheads, sward, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { rag, shaft, sunDisc } from '../heaven';
import { ammonite, blocks, on, pocket, roots, slab, slopeStrokes, strata, type Block } from '../land';
import { chalk, rock, thorn, turf, type Greys, type Tones } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { surf, water } from '../sea';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 28, y: -9 }, HORIZON = -6.6, SUN = { x: 16.4, y: -9.4 };
const FACE: Tones = { light: '#FCE9C9', mid: '#EFD5B0', shade: '#A9A3B4', deep: '#C9AE9C', flint: '#8C8496' };
const TALL: Tones = { light: '#F8E2C4', mid: '#E6CDB6', shade: '#B0A9BB', deep: '#D9C2B4', flint: '#A79FAF' };
const GRASS = ['#B9B27C', '#D3C48A', '#93A07C', '#E2D09A'], WARMSTONE: Greys = [['#F0E0C4', '#A99CA2'], ['#E2D2BC', '#948D9C'], ['#F6E8CE', '#BBA9A4']];

function air(): LayerBuilder {
  const l = new LayerBuilder(0.25), r = rng(15);
  sunDisc(l, SUN.x, SUN.y, 1.5, '#FFFBEA', '#7A4E22');
  for (const [x, y, w, h, t] of [[29, -21, 17, 1.5, -0.03], [9, -23.5, 15, 1.2, -0.05], [22.5, -15.2, 12, 0.8, -0.03], [37, -16.6, 13, 1.1, -0.02], [10.5, -13.2, 8, 0.5, -0.02], [44, -25, 12, 1.3, -0.04]] as const) rag(l, r, x, y, w, h, ['#FFF6E6', '#D6B4AE'], 0.9, -t, -1);
  return l;
}
function sea(): LayerDef[] {
  const a = new LayerBuilder(0.2), b = new LayerBuilder(0.3), r = rng(40), sun = { x: SUN.x + 0.6, spread: 2.0, color: '#FFF0C8' };
  a.sheet([[-14, -6, 1], [-14, -8.4, 1], [-4, -8.2], [2, -7.8], [7, -7.1], [9.5, -6.55, 1], [9.5, -6, 1]], { paint: wash('#CDB3B0', '#E8CDB6', -8.4, -6.6), shade: null, step: 0.3 });
  water(a, r, -20, 74, { y: HORIZON, amp: 0.012, len: 5, top: '#7E9FAF', low: '#A9B8B6', glint: '#FBE6C0', drift: 0.4, deep: 9 }, sun, null);
  water(b, r, -20, 78, { y: HORIZON + 1.5, amp: 0.06, len: 3.6, top: '#7497A8', low: '#A3B9BA', glint: '#F8E2BE', drift: 0.7, deep: 7 }, { ...sun, spread: 3.2 }, { dx: 0.1, dy: -0.12, soft: 0.4, alpha: 0.16 });
  surf(b, r, -20, 80, { y: HORIZON + 3.1, amp: 0.13, len: 3.4, top: '#8FB0B6', low: '#BFC9BE', glint: '#FBEBD0', drift: 0.9, deep: 5 }, '#FFF7E6');
  surf(b, r, -20, 80, { y: HORIZON + 4.5, amp: 0.11, len: 3.4, top: '#B4C6C0', low: '#DCD5BE', glint: '#FBEBD0', drift: 1.1, deep: 14 }, '#FFF9EC');
  return [{ paper: a, par: 0.08, thick: 0.03, haze: 0.16, soft: 1.5, tone: [0.58, 0.86] }, { paper: b, par: 0.16, thick: 0.05, haze: 0.06, soft: 1.1, tone: [0.54, 0.93] }];
}
/** Sheets of rock standing out of the water, one behind the other: the coast this wind has made. */
function stacks(par: number): LayerBuilder {
  const near = par > 0.3, l = new LayerBuilder(near ? 0.35 : 0.2), r = rng(near ? 51 : 50);
  const list: [number, number, number, number][] = near ? [[3.4, 6.6, -9.6, 0.4], [48.4, 53.9, -19.5, 0.25], [55.6, 71, -17.4, 0.35]] : [[23.5, 26, -10.2, 0.3], [34.6, 39.8, -10.9, 0.45], [41.5, 58, -9.5, 0.5]];
  for (const [i, [x0, x1, y, amp]] of list.entries()) {
    const top = (x: number) => y + amp * Math.sin(x * 0.9 + y) - 0.6 * smooth(x0, x1, x), foot = near ? 0 : -3.4;
    const side = (x: number, d: 1 | -1): Pt[] => { const p: Pt[] = [[x, top(x), 1]]; let k = 0; for (let v = top(x) + 1.2; v < foot - 1.2; v += 1.1 + r() * 1.7) p.push([x + d * ((v - y) * 0.06 + (r() - 0.3) * 0.5 * (k++ % 2)), v, 1]); p.push([x + d * (foot - y) * 0.08, foot, 1]); return p; };
    chalk(l, r, { x0, x1, top, foot, fold: near ? 2.4 : 1.8, wander: 0.3, tones: TALL, beds: near ? [-14.5, -11.6, -8.8, -6] : [], crack: near && i === 1 ? 0.4 : 0, left: side(x0, -1), right: side(x1, 1), shade: { dx: 0.06, dy: 0.03, soft: 0.3, alpha: near ? 0.26 : 0.16 } });
    turf(l, r, x0, x1, (x) => top(x) - 0.16, near ? 0.36 : 0.22, near ? '#BDB383' : '#D3C7A2', 0.25);
    if (near) sward(l, r, x0 + 0.2, x1 - 0.2, (x) => top(x) - 0.14, { step: 0.16, h: 0.6, w: 0.03, paints: GRASS, lean: 0.8, dense: 0.2, dir: -1 });
  }
  if (near) { thorn(l, r, 50.5, -19.75, 1.5, '#AFA878', '#8A8C74', '#7F6F70', -1); thorn(l, r, 62, -17.85, 1.7, '#AFA878', '#8A8C74', '#7F6F70', -1); }
  return l;
}
function dune(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(33);
  const P: Pt[] = [[-14, -3.4], [-6, -3.2], [1, -2.6], [7, -1.7], [13, -1.0], [19, -1.0], [25, -1.6], [32, -2.4], [80, -3]], top = on(P);
  l.sheet(slab(P), { paint: wash('#EBD5A8', '#C9B994', -3, 0.6), shade: { dx: 0.12, dy: -0.05, soft: 0.7, alpha: 0.28 }, step: 0.3, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -12, 34, 40, 1.2, ['#CDB47E', '#FBEBC6', '#AFAE88']);
  sward(l, r, -13, 21, top, { step: 0.12, h: 1.5, w: 0.045, paints: GRASS, lean: 0.75, dir: -1 });
  for (const [x, n, h] of [[-1, 13, 2.0], [3.6, 12, 1.6], [12.5, 11, 1.2]] as const) tuft(l, r, x, top(x) + 0.2, { n, h, lean: 0.75, dir: -1, paints: GRASS });
  return l;
}
/** The highest and the steepest stretch of the walk. */
function climb(b: Block): { x0: number; x1: number } {
  let x0 = b.x1, x1 = b.x0;
  for (let i = 1; i < b.pts.length; i++) { const [p, q] = [b.pts[i - 1]!, b.pts[i]!]; if (p[1] - q[1] > 1.1 * (q[0] - p[0])) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, q[0]); } }
  return { x0, x1 };
}
function ground(b: Block): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), top = on(b.pts), c = climb(b);
  l.sheet(slab(b.pts), { paint: wash('#F6E3BE', '#D9BE94', -15, 2), shade: { dx: 0.1, dy: -0.06, soft: 0.8, alpha: 0.36 }, step: 0.25, fill: 1.6, line: INK, hatch: Hatch.slope, follow: top });
  // The cliff: folded sheets hanging from the walking line itself.
  chalk(l, r, { x0: c.x0 - 1.4, x1: b.x1 - 0.2, top: (x) => top(x) + 0.5 - 0.34 * smooth(c.x0 - 1.4, c.x0 - 0.2, x), foot: 2.6, fold: 2.9, wander: 0.22, tones: FACE, beds: [-12.3, -10.4, -8.1, -6.0, -3.7, -1.6], crack: 1, line: 0.45, sink: [-3, 4], left: [[c.x0 - 0.35, top(c.x0 - 0.35) + 0.3, 1], [c.x0 - 0.75, 0.6], [c.x0 - 1.05, 1.5], [c.x0 - 1.9, 2.6, 1]], right: [[b.x1 - 0.2, top(b.x1) + 0.5, 1], [b.x1 - 0.2, 2.6, 1]] });
  slopeStrokes(l, r, (x) => top(x) + 0.3, b.x0, c.x0 - 1.5, 28, 0.5, ['#D8BC86', '#FFF3D6', '#C9B07E']);
  strata(l, { x0: b.x0, x1: b.x1, pts: b.pts }, (x) => (x < c.x0 ? top(x) : 0), [
    { k: 1.8, amp: 0.36, f: 0.21, paint: wash('#D9B489', '#B59378', 1.2, 3) }, { k: 3.9, amp: 0.5, f: 0.17, paint: wash('#A48B80', '#75697A', 3.2, 6.5) },
  ]);
  for (const [x, d, w] of [[2.4, 2.4, 1.3], [9.6, 2.8, 0.8], [15.8, 2.3, 1.1], [27, 2.5, 1.4]] as const) pocket(l, r, x, (x < c.x0 ? top(x) : 0) + d, w, ['#F4E2C2', '#A9979A', '#D7B98C']);
  for (const [x, h] of [[-3, 1.5], [1.4, 1.4], [11, 1.2], [16.4, 1.6]] as const) roots(l, r, x, top(x) + 0.3, h, '#BE9B76');
  ammonite(l, 12.6, top(12.6) + 2.8, 0.5, 1, '#EBD9BE');
  // Turf where the ground is level enough to hold it.
  const sheer = (i: number) => b.pts[i]![0] - b.pts[i - 1]![0] < 0.1, lip = (i: number, over: number) => (sheer(i) ? 0.01 : over), after = b.pts.filter(([x]) => x >= c.x1 - 0.01).map(([x]) => x), last = b.pts.findLastIndex(([x]) => x === c.x1);
  for (let i = 1; i + 1 < b.pts.length; i++) {
    const [p, q] = [b.pts[i - 1]!, b.pts[i]!];
    if (p[0] > c.x0 && q[0] <= c.x1 && Math.abs(q[1] - p[1]) < 1) turf(l, r, p[0] - 0.12, q[0] + (sheer(i + 1) ? -0.02 : 0.12), top, 0.34, wash('#CDBE84', '#9A9C74', p[1] - 0.2, p[1] + 0.6), INK);
  }
  turf(l, r, c.x1 + lip(last, -0.12), b.x1, top, 0.46, (x, y) => mix3(hex('#D6C588'), hex('#979A72'), clamp((y - top(x)) / 0.7, 0, 1)), INK, after);
  return l;
}
/** Air you can see: paper streamers and torn grass that ride the wind of each zone, up the face and away over the top. */
function wind(page: PageDef): LayerBuilder {
  const l = new LayerBuilder(), r = rng(66), g = (x: number) => profileAt(page.ground, x), c = climb(blocks(page.ground)[0]!);
  const paints = ['#FFFDF6', '#FFFDF6', '#DCE6EA', '#FBEBD2'], leaves = ['#B9B27C', '#93A07C', '#D9A05E', '#FFFDF6'];
  for (const z of page.zones) {
    if (z.kind !== 'wind') continue;
    const up = Math.abs(z.fy) > Math.abs(z.fx), q = z.rect, n = up ? 26 : 16;
    for (let i = 0; i < n; i++) {
      const leaf = i % (up ? 2 : 3) === 1, u = (i + r()) / n, w = leaf ? 0.09 + r() * 0.07 : 0.07 + r() * r() * 0.15, speed = up ? 5.5 + r() * 3.5 : 5 + r() * 3, paint = (leaf ? leaves : paints)[(i >> 1) % 4]!;
      if (up) {
        // Rises in the open, leans in along the slope, and is thrown back where the gale takes over.
        const x = q.x0 + 0.6 + u * (c.x1 - q.x0 - 1.5), base = Math.min(g(x), g(x + 1)) - 0.5 - r() * 2, off = 0.5 + r() * 2.2, p: Pt[] = [[x, base]];
        for (let y = base - 2.4; y > q.y0 + 1; y -= 2.4) { const slope = c.x0 + ((c.x1 - c.x0) * clamp(-y / Math.max(1, -g(c.x1)), 0, 1)); p.push([Math.min(x + Math.sin(y * 0.3 + i * 0.4) * 0.5, slope - off * 0.6), y]); }
        const [ex, ey] = p[p.length - 1]!;
        const back = r(); p.push([ex + 0.3, ey - 1.6], [ex - 1.2 - back, ey - 3.2 - back], [ex - 5, ey - 4.4 - back * 1.5], [ex - 11, ey - 4.8 - back * 2]);
        l.stream(p, w, speed, r(), paint, leaf ? Air.leaf : Air.strip);
      } else {
        const y = q.y1 - 0.4 - u * Math.min(11, q.y1 - q.y0 - 1), dir = Math.sign(z.fx), a = dir > 0 ? q.x0 - 2 : q.x1 + 2, p: Pt[] = [];
        for (let k = 0; k <= 8; k++) p.push([a + (dir * (q.x1 - q.x0 + 4) * k) / 8, y + 0.4 * Math.sin(k * 0.9 + y * 0.35)]);
        l.stream(p, w, speed * 1.3, r(), paint, leaf ? Air.leaf : Air.strip);
      }
    }
  }
  return l;
}
function props(page: PageDef, b: Block): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), top = on(b.pts), gx = page.goal.x, c = climb(b), w = 0.055;
  for (const [x, n, h] of [[-3, 12, 1.7], [1.4, 10, 1.2], [11, 9, 0.9], [16.4, 9, 0.8], [gx + 6, 12, 1.4], [gx + 11, 13, 1.7], [gx + 16, 12, 1.5]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w, lean: 0.8, dir: -1, cast: true, paints: ['#8E9068', '#C3B67C', '#75805F'] });
  // Along the slope everything grows the way the air goes: up and in.
  for (let i = 1; i < b.pts.length; i++) {
    const [p, q] = [b.pts[i - 1]!, b.pts[i]!];
    if (p[0] < c.x0 - 0.1 || q[0] > c.x1 + 0.1) continue;
    const flat = Math.abs(q[1] - p[1]) < 1, m = flat ? 16 : q[0] - p[0] < 0.5 ? 3 : 7;
    for (let k = 0; k < m; k++) { const t = (k + r()) / m, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; tuft(l, r, x + 0.06, y + 0.1, { n: flat ? 3 : 5, h: flat ? 0.5 + r() * 0.4 : 0.55 + r() * 0.5, w: 0.035, lean: flat ? 0.7 : 0.35, dir: -1, spread: 0.6, shade: null, paints: GRASS }); }
  }
  sward(l, r, c.x1 + 0.2, b.x1 - 1, top, { step: 0.12, h: 0.62, w: 0.032, paints: GRASS, lean: 1.0, dense: 0.1, dir: -1 });
  seedheads(l, r, gx + 8, top(gx + 8) + 0.1, 6, 1.7, '#B08F62', -0.7); seedheads(l, r, 3.4, top(3.4) + 0.1, 5, 1.6, '#B08F62', -0.6); seedheads(l, r, gx - 6.8, top(gx - 6.8) + 0.1, 4, 1.3, '#B08F62', -0.7);
  for (const [x, a, h] of [[9.4, 0.36, 0.25], [10.1, 0.2, 0.14], [18.6, 0.3, 0.2], [gx - 5, 0.32, 0.22], [gx + 4.4, 0.26, 0.18]] as const) rock(l, r, x, top(x) + 0.2, a, h, WARMSTONE, { cast: true });
  // Fallen pieces and grass where the face meets the sand.
  for (const [d, a, h] of [[-0.5, 0.62, 0.46], [-1.25, 0.42, 0.3], [-1.95, 0.22, 0.15]] as const) rock(l, r, c.x0 + d, top(c.x0 + d) + 0.16, a, h, WARMSTONE, { cast: true });
  tuft(l, r, c.x0 - 0.95, top(c.x0 - 0.95) + 0.1, { n: 9, h: 0.9, w, lean: 0.5, dir: -1, paints: ['#8E9068', '#C3B67C', '#75805F'] });
  return [l, well(l, gx, top, ['#E2CE98', '#B5A57C'], WARMSTONE)];
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(80), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 };
  const dark = { stem: '#6C6476', leaf: '#5F5D73', leaf2: '#7E7280', plume: '#9C8788', plume2: '#B89F94', shade: s, w: 1.3, wilt: 0.16 };
  for (const [x, h] of [[-5, 4], [3.2, 3.6], [4.2, 2.8]] as const) reed(l, r, x, -0.6, { h: h + 1.6, lean: -1.8, leaves: 5, ...dark });
  for (const [x, h] of [[-4, 2.6], [2.2, 2.6], [5.6, 2]] as const) tuft(l, r, x, -0.8, { n: 11, h: h + 1, w: 0.11, lean: 0.8, dir: -1, paints: ['#5F5D73', '#7E7280', '#514F68'], shade: s, wilt: 0.3 });
  return l;
}

const SILL = -11;
function build(page: PageDef): Scene {
  const b = blocks(page.ground)[0]!, top = on(b.pts), beams = new LayerBuilder(), [things, rim] = props(page, b), g = rng(89), [open, breakers] = sea() as [LayerDef, LayerDef];
  shaft(beams, 13, -20, 27, 0.5, 0.8, 2.6, [0.30, 0.20, 0.10]); shaft(beams, 17, -24, 34, -6, 0.6, 1.8, [0.24, 0.16, 0.09]);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#5E86A8'), mid: hex('#D3BFC4'), low: hex('#F5D3A8'), band: hex('#D9A99F'), sun: hex('#FCE3B8'), horizon: 0.576, sunAt: [-0.345, -0.02, 0.36, 0.22], cloud: [0.46, 0.32, 0.4, 0.55] },
    far: [
      { paper: air(), par: 0.04, thick: 0.03, haze: 0.05, soft: 1.8 }, open, { paper: stacks(0.14), par: 0.14, thick: 0.03, haze: 0.26, soft: 1.8 }, breakers,
      { paper: stacks(0.34), par: 0.34, thick: 0.05, haze: 0.12, soft: 1.2 }, { paper: dune(), par: 0.8, thick: 0.07 },
    ],
    ground: { paper: ground(b), par: 1, thick: 0.1, push: true },
    near: [{ paper: wind(page), par: 1, thick: 0.05 }, { paper: things, par: 1, thick: 0.06, push: true }, { paper: beams, par: 0.9, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.22, 0.5] }, bank({
      x0: -22, x1: 70, seed: rng(88), sill: SILL, earth: ['#83706C', '#4F475C'], stone: ['#A5959A', '#5E566C'], wood: ['#B09C90', '#6A5C68'],
      plant: (l, x, y, s) => tuft(l, g, x, y, { n: 10, h: 1.4 * s, w: 0.08, lean: 0.7, dir: -1, paints: ['#6C6A62', '#8E8468', '#57566A'], shade: null }),
    })],
    wisp: { x: 31.6, y: -4.8, size: 1.16, par: 0.06, after: 0, paper: hex('#FFF9EC'), graphite: hex('#6E6473'), lead: 1, fade: [-3.4, -0.4], pose: { yaw: 68, hip: [0, 4.6], spine: [14, 50, 104], right: [14, 24], left: [10, 16], legRight: [4, -4], legLeft: [-6, -10] }, leave: { to: 47, y0: -8.6, y1: -5.6 } },
    birds: [{ x: 24, y: -17, size: 0.42, fly: 6, par: 0.12 }, { x: 26, y: -18.4, size: 0.34, fly: 6.6, par: 0.12 }, { x: 31, y: -21, size: 0.55, fly: 5, par: 0.85 }, { x: 33.4, y: -23, size: 0.5, fly: 4.4, par: 0.85 }, { x: 14, y: top(14) - 0.28, size: 0.6, fly: 0, par: 1 }],
    air: hex('#F6E3C8'), shade: hex('#4A4766'), sun: [-11.4, -1.2, 0.8], cast: [1.7, 0.26, 0.42], wind: -1, sand: hex('#FBE9C4'), dust: [1.8, -0.4],
  };
}
export const gale: Place = {
  light: { x: -0.88, y: -0.47, color: [1.07, 0.98, 0.84] },
  grade: { warm: [1.05, 1.01, 0.95], cool: [0.99, 0.97, 1.02], sun: [0.14, 0.42] },
  build,
};

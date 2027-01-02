// Story 5, the shore: a storm at night. Storm blue, bottle green, foam, and one yellow beam that goes out.
import { clamp, easeInOut, lerp, smooth, stroll } from '../core/math';
import { hex } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { along, arm, armDef, between, DYB, EYE, lay, moveDyb } from '../cast/dyb';
import { moveSael, SAELUNGE } from '../cast/sael';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on, pocket, slab, slopeStrokes, strata } from '../paper/land';
import { ribbons } from '../paper/reef';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, ink, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const ST = [0, 24, 48, 72, 96];
/** The shelf of rock the lighthouse stands on. */
const rise = (x: number) => -1.1 * smooth(97.8, 100.8, x);
const ground: Profile = []; for (let x = -24; x <= 124; x += 1.5) ground.push([x, 0.1 * Math.sin(x * 0.33 + 1) + 0.07 * Math.sin(x * 0.87) + rise(x)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const STONE: Greys = [['#8FA6A8', '#34506A'], ['#6F8C92', '#28415A'], ['#A9B8B0', '#4A6272']];
const SAND: Shade = { dx: 0.06, dy: -0.08, soft: 0.5, alpha: 0.3 };
const FOAM = '#EEF3E6';

/** Storm swell: sharp crests, long round troughs, foam torn off the tops and running down their backs. */
export function swell(l: LayerBuilder, r: Rng, x0: number, x1: number, o: { y: number; amp: number; len: number; top: string; low: string; vein: string; foam: number; deep: number; drift: number; lip?: string; line?: number }) {
  const ph = r() * 9, seed = r(), high = (x: number) => o.amp * (0.55 + 0.45 * Math.sin(x * 1.7 / o.len + ph)), up = (x: number) => { const q = Math.abs(Math.sin(Math.PI * (x / o.len + 0.13 * Math.sin(x * 2.1 / o.len)))); return o.y - high(x) * (1 - q) ** 1.35 - 0.1 * o.amp * Math.sin(x * 7 / o.len); };
  const p: Pt[] = []; for (let x = x0; x <= x1; x += o.len / 9) p.push([x, up(x)]);
  const a = p[0]!, z = p[p.length - 1]!; l.sheet([[a[0], o.y + o.deep, 1], [a[0], a[1], 1], ...p.slice(1, -1), [z[0], z[1], 1], [z[0], o.y + o.deep, 1]], { paint: wash(o.top, o.low, o.y - o.amp * 0.7, o.y + Math.min(o.deep, 1.4 + o.amp)), shade: { dx: 0.05, dy: -0.12, soft: 0.4, alpha: 0.28 }, drift: o.drift, step: o.len / 9, depth: 0.55, fill: 1.3, seed, hatch: Hatch.level, line: o.line ?? 0.35 });
  const vein = (x: number, y: number, w: number, h: number, paint: string) => l.strip([[x, y], [x + w * 0.3, y - 0.07 * h * 6], [x + w * 0.7, y + 0.05 * h * 6], [x + w, y + 0.02]], (t) => h * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) * (0.7 + 0.5 * Math.sin(t * 15 + x)), { paint, mat: Mat.sheet, line: 0, drift: o.drift, seed, shade: null, step: w / 7 });
  for (let k = 0, n = (x1 - x0) / o.len * 7; k < n; k++) { const x = x0 + (x1 - x0) * r(), d = r() ** 1.5; vein(x, up(x) + 0.12 + d * (0.7 + o.amp), o.len * (0.14 + 0.3 * r()), 0.014 + 0.02 * o.amp * r(), k % 3 ? o.vein : o.low); }
  for (let c = Math.ceil(x0 / o.len); c <= x1 / o.len; c++) { // crests
    let x = c * o.len, best = 9; for (let q = -0.25; q <= 0.25; q += 0.02) { const v = up(c * o.len + q * o.len); if (v < best) { best = v; x = (c + q) * o.len; } }
    if (high(x) < 0.4 * o.amp || r() > o.foam) continue;
    const w = o.len * (0.1 + 0.1 * r()), t: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= 8; i++) { const q = -0.7 + (i / 8) * 1.9, X = x + q * w; t.push([X, up(X) - 0.05 * o.amp - 0.02]); b.unshift([X, up(X) + o.amp * (0.04 + 0.24 * r() * (1 - Math.abs(q - 0.2) / 1.3)) + 0.02]); }
    l.sheet([...t, ...b], { paint: o.lip ?? FOAM, mat: Mat.torn, shade: null, drift: o.drift, seed, step: w / 8, depth: 1.1, line: 0.4 });
    for (let i = 0; i < 3; i++) vein(x + w * (0.2 + 0.5 * i), up(x + w * (0.2 + 0.5 * i)) + 0.25 * o.amp + 0.08, w * (1.2 + r()), 0.02 + 0.025 * o.amp, o.lip ?? FOAM);
  }
}
type Storm = { y: number; /** Height of the waves, here and there along the shore. */ amp: (x: number) => number; len: number; top: string; mid: string; low: string; vein: string; deep: number; drift?: number; foam?: number; line?: number; /** Share of them that break. */ brk?: number };
/** A storm sea that runs to the left, before the wind: every wave has a long back and a steep hollow front, and the largest throw their crest over. */
export function storm(l: LayerBuilder, r: Rng, x0: number, x1: number, o: Storm) {
  const drift = o.drift ?? 0, seed = r(), foam = o.foam ?? 1, top: Pt[] = [[x0 - 1, o.y]], waves: { x: number; w: number; h: number; over: boolean; b: number }[] = [];
  for (let x = x0, k = 0; x < x1; k++) { const w = o.len * (0.72 + 0.6 * r()), big = k % 3 === 1 ? 1 : 0.5 + 0.3 * r(), h = o.amp(x + w * 0.3) * big; waves.push({ x, w, h, over: big > 0.9 && r() < (o.brk ?? 1), b: o.y + 0.1 * (r() - 0.5) }); x += w; }
  const at = (q: (typeof waves)[number], u: number, v: number): Pt => [q.x + u * q.w, q.b - v * q.h], lip = (q: (typeof waves)[number], u: number) => q.x + 0.31 * q.w - u * q.h;
  for (const q of waves) {
    if (q.over) top.push(at(q, 0.02, 0.02), at(q, 0.15, 0.13), [lip(q, -0.02), q.b - 0.4 * q.h], [lip(q, 0.06), q.b - 0.72 * q.h], [lip(q, 0.34), q.b - 0.8 * q.h], [lip(q, 0.62), q.b - 0.62 * q.h, 1], [lip(q, 0.46), q.b - 0.93 * q.h], [lip(q, 0.1), q.b - 1.06 * q.h], at(q, 0.46, 0.86), at(q, 0.66, 0.44), at(q, 0.86, 0.12));
    else top.push(at(q, 0.03, 0.02), at(q, 0.16, 0.24), at(q, 0.25, 0.68), at(q, 0.3, 1).concat(1) as unknown as Pt, at(q, 0.42, 0.66), at(q, 0.62, 0.28), at(q, 0.84, 0.06));
  }
  const e = waves[waves.length - 1]!, X = e.x + e.w, hi = Math.max(...waves.map((q) => q.h));
  l.sheet([[x0 - 1, o.y + o.deep, 1], [x0 - 1, o.y, 1], ...top.slice(1), [X, o.y, 1], [X, o.y + o.deep, 1]], { paint: (_x, y) => (y < o.y - 0.35 * hi ? mix3(hex(o.top), hex(o.mid), clamp((y - o.y + hi) / (0.65 * hi), 0, 1)) : mix3(hex(o.mid), hex(o.low), clamp((y - o.y + 0.35 * hi) / (0.35 * hi + 1.3), 0, 1))), shade: { dx: -0.1, dy: -0.12, soft: 0.45, alpha: 0.32 }, drift, step: 0.24 + 0.022 * o.len, depth: 0.55, fill: 1.1, seed, hatch: Hatch.level, line: o.line ?? 0.45 });
  const s0 = { mat: Mat.sheet, line: 0, drift, seed, shade: null }, soft = (w: number, f = 11) => (t: number) => w * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) * (0.75 + 0.4 * Math.sin(t * f + w * 90));
  for (const q of waves) {
    if (q.h < 0.12) continue; const k = Math.sqrt(q.h);
    // Lines that follow the water: up the hollow of the front, and down the long back.
    for (let i = 0; i < (q.over ? 4 : 2); i++) { const d = 0.13 + 0.16 * i; l.strip([at(q, 0.02 + d * 0.2, -0.1 - d * 0.5), at(q, 0.19 + d * 0.16, 0.12 - d * 0.5), at(q, 0.3 + d * 0.1, 0.5 - d * 0.35), at(q, q.over ? 0.31 + d * 0.2 : 0.33, (q.over ? 0.9 : 0.8) - d)], soft(0.018 + 0.022 * k), { ...s0, paint: i % 2 ? o.low : o.vein, step: q.w / 16 }); }
    for (let i = 0; i < 4; i++) { const u = 0.4 + 0.09 * i + 0.05 * r(), v = 0.72 - 0.2 * i - 0.1 * r(); l.strip([at(q, u, v), at(q, u + 0.14, v - 0.26), at(q, u + 0.3, v - 0.44), at(q, u + 0.42 + 0.1 * r(), v - 0.5)], soft(0.014 + 0.02 * k * r()), { ...s0, paint: i % 3 === 1 ? o.low : o.vein, step: q.w / 14 }); }
    if (r() > foam) continue;
    if (q.over) {
      // The crest: white, torn into fingers that fall down the front, and blown off it in long threads.
      const c: Pt[] = [[lip(q, 0.66), q.b - 0.58 * q.h, 1], [lip(q, 0.5), q.b - 0.97 * q.h], [lip(q, 0.1), q.b - 1.12 * q.h], at(q, 0.45, 0.9), at(q, 0.57, 0.62), at(q, 0.66, 0.42), at(q, 0.58, 0.5), at(q, 0.47, 0.72)];
      for (const [u, v] of [[0.0, 0.84], [0.08, 0.66], [0.14, 0.84], [0.22, 0.58], [0.3, 0.78], [0.4, 0.48], [0.46, 0.7], [0.56, 0.4]] as const) c.push([lip(q, u), q.b - (v + 0.05 * (r() - 0.5)) * q.h]);
      l.sheet(c, { paint: (_x, y) => mix3(hex('#F4F8EC'), hex('#A9CBC6'), clamp((y - q.b + q.h) / (0.75 * q.h), 0, 1)), mat: Mat.torn, shade: { dx: -0.05, dy: 0.1, soft: 0.16, alpha: 0.4 }, drift, seed, step: 0.09 + 0.07 * q.h, depth: 1.1, line: 0.4 });
      for (let i = 0; i < 5; i++) { const y = q.b - (0.92 + 0.1 * i - 0.06 * r()) * q.h, x = lip(q, 0.5 - 0.2 * i), m = q.h * (0.5 + 0.9 * r()); l.strip([[x, y], [x - m * 0.5, y - 0.04 * q.h], [x - m, y + 0.13 * q.h]], (t) => (0.012 + 0.03 * k) * (1 - t) ** 0.7 * (0.7 + 0.5 * Math.sin(t * 17 + i)), { ...s0, paint: i % 2 ? '#CFE2DA' : FOAM, step: 0.12 }); }
      l.sheet([at(q, -0.06, -0.02), at(q, 0.04, 0.1), at(q, 0.16, 0.2), at(q, 0.25, 0.3), at(q, 0.22, 0.08), at(q, 0.1, -0.03), at(q, -0.02, -0.1)], { paint: '#D5E6DC', mat: Mat.torn, shade: null, drift, seed, step: 0.12 + 0.05 * q.h, depth: 0.55, line: 0.3 });
    } else l.sheet([at(q, 0.265, 0.82), at(q, 0.3, 1.1), at(q, 0.36, 0.9), at(q, 0.46, 0.62), at(q, 0.52, 0.42), at(q, 0.43, 0.52), at(q, 0.35, 0.66), at(q, 0.31, 0.6)], { paint: '#E4EFE2', mat: Mat.torn, shade: null, drift, seed, step: 0.1 + 0.06 * q.h, depth: 0.55, line: 0.3 });
  }
}
const uro = (par: number, seed: number, o: Storm) => { const l = new LayerBuilder(0.2 + 0.3 * par); storm(l, rng(seed), -15, 96 * par + 15, o); return l; };

/** dy: how much higher it hangs, seen from the top of the lighthouse. */
export function clouds(dy = 0): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(31), seam: Shade = { dx: 0.06, dy: 0.22, soft: 0.6, alpha: 0.34 }, T = -0.125, lean = (x: number) => T * (x - 5) + dy;
  // The storm comes down from the right to the left, bank before bank, darkest on top; on the left it lies on the sea, and behind the lighthouse there is one pale tear left.
  const bank_ = (y: number, h: number, a: string, b: string, f: number) => { const p: Pt[] = [[-17, y - h - 6, 1]], n = 18, o = r() * 9; p.push([22, y - h - 6, 1]); for (let i = n; i >= 0; i--) { const x = -17 + (39 * i) / n; p.push([x + r(), y + lean(x) - h * (0.5 + 0.5 * Math.sin(x * f + o) * Math.sin(x * f * 0.37 + o * 2)) + 0.34 * h * (r() - 0.5)]); } l.sheet(p, { paint: (x, v) => mix3(mix3(hex(a), hex(b), clamp((y + lean(x) - v) / (h * 1.5 + 0.6), 0, 1)), hex('#7FA6A4'), 0.2 * Math.exp(-(((x - 8) / 5) ** 2)) * smooth(y + lean(x) - h * 1.2, y + lean(x), v)), mat: Mat.torn, shade: seam, drift: 0.3, step: 0.45, depth: 1.1, fill: 1.1 }); };
  // Rags torn off them, thin at both ends and hollow below.
  const rags = (y: number, n: number, a: string, b: string) => { for (let i = 0; i < n; i++) { const x = -17 + 34 * ((i + 0.8 * r()) / n), w = 9 + 7 * r(), h = 0.9 + 0.6 * r(), v = y + 0.5 * (r() - 0.5), m = 12, u: Pt[] = [], d: Pt[] = []; for (let k = 0; k <= m; k++) { const t = k / m, X = x + w * t, e = Math.sin(Math.PI * t) ** 0.8; u.push([X, v + lean(X) - h * e * (0.55 + 0.45 * r()) - 0.16]); d.unshift([X + 0.2 * r(), v + lean(X) + h * e * (0.1 + 0.3 * r()) + 0.16]); } l.sheet([...u, ...d], { paint: (px, py) => mix3(hex(a), hex(b), clamp((py - v - lean(px) + h) / (1.3 * h), 0, 1)), mat: Mat.torn, shade: seam, drift: 0.3, step: 0.4, depth: 1.1, fill: 0.7 }); } };
  bank_(-4.3, 0.8, '#6E9497', '#4A7280', 0.55); rags(-4.6, 3, '#567F8B', '#3A6276');
  bank_(-5.5, 1.3, '#50798A', '#365C73', 0.42); rags(-5.9, 4, '#3F6A7E', '#284F68');
  bank_(-6.9, 1.5, '#3A657A', '#24475F', 0.5); rags(-7.3, 3, '#2C556C', '#1A3C55'); bank_(-8.4, 1.7, '#284E67', '#183650', 0.38); rags(-8.9, 4, '#1F425B', '#122C46'); bank_(-10.2, 2.0, '#1B3A54', '#0F233B', 0.47); bank_(-12.6, 2.2, '#122942', '#081527', 0.4);
  return l;
}
function beach(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), pts = ground.map(([x, y]): Pt => [x, y]), wetS = hex('#A7AE9C'), mid = hex('#566E76'), deep = hex('#1C3148');
  l.sheet(slab(pts), { paint: (x, y) => { const d = y - top(x); return mix3(mix3(mix3(wetS, hex('#7C949A'), smooth(84, 96, x)), mid, clamp(d / 1.3, 0, 1)), deep, clamp((d - 0.9) / 2.2, 0, 1)); }, shade: SAND, step: 0.4, fill: 1.3, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.3, -20, 98, 80, 0.8, ['#C9CDB6', '#4E6872', '#8FA29A']);
  strata(l, { x0: -24, x1: 124, pts }, top, [{ k: 1.5, amp: 0.3, f: 0.27, paint: (_x, y) => mix3(hex('#3C5A68'), hex('#16283F'), clamp((y - 1.3) / 1.8, 0, 1)) }]);
  for (const [x, w] of [[-9, 0.6], [5, 0.8], [15, 0.5], [29, 0.7], [39, 0.6], [55, 0.8], [66, 0.6], [79, 0.7]] as const) pocket(l, r, x, top(x) + 0.75, w, ['#9DB0AC', '#5E7C86', '#C9CDBB', '#3E5B6C']);
  // Weed the sea has thrown up, in a long uneven line.
  for (let x = -18; x < 92; x += 1.4 + 3 * r()) { const w = 0.6 + 1.1 * r(); l.strip([[x, top(x) + 0.14], [x + w * 0.4, top(x + w * 0.4) + 0.05 + 0.1 * r()], [x + w, top(x + w) + 0.16]], (t) => (0.04 + 0.05 * r()) * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) * (0.7 + 0.5 * Math.sin(t * 17)), { paint: r() < 0.5 ? '#2F5A4A' : '#41483E', shade: { dx: 0.02, dy: 0.05, soft: 0.06, alpha: 0.35 }, mat: Mat.sheet, line: 0.2, step: 0.12 }); }
  return l;
}
function shore(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(19);
  for (let x = -14; x < 90; x += 2.8 + 5 * r()) tuft(l, r, x, top(x) + 0.08, { n: 6 + Math.floor(5 * r()), h: 0.55 + 0.7 * r(), w: 0.035, lean: -0.75, dir: 1, paints: ['#7FA08C', '#4E7A6E', '#B7BE98'], cast: true });
  // Marram grass that the wind has laid flat.
  for (const [x, n, h] of [[-12.5, 12, 1.7], [-8.9, 9, 1.3], [0.6, 15, 2.1], [2.1, 9, 1.4], [8.3, 12, 1.7], [18.2, 9, 1.3], [26.6, 11, 1.6], [34.0, 13, 1.9], [37.2, 8, 1.2], [50.2, 9, 1.3], [58.6, 13, 1.8], [75.5, 9, 1.3], [83.6, 12, 1.7], [88.6, 9, 1.3]] as const) for (let i = 0; i < n; i++) {
    const u = i / (n - 1), bx = x + (u - 0.5) * 0.5 * h * 0.5, y = top(bx) + 0.1, L = h * (0.55 + 0.75 * r()), a = 0.5 + 0.85 * (1 - u) + 0.3 * (r() - 0.5), q = (t: number, sag: number): Pt => [bx - Math.sin(a) * L * t - L * 0.3 * t * t, y - Math.cos(a) * L * t * 0.85 + L * sag * t * t];
    l.strip([[bx, y + 0.06], q(0.3, 0.05), q(0.65, 0.2), q(1, 0.3 + 0.1 * r())], (t) => 0.045 * Math.min(1, 0.5 + 3 * t) * (1 - t) ** 0.7 + 0.005, { paint: ['#8FAE90', '#56806F', '#C3C79B', '#3C6560'][Math.floor(4 * r())]!, bend: { x: bx, y, height: h, flex: 0.2, wilt: 0.2 }, shade: i % 2 ? null : { dx: 0.05, dy: 0.09, soft: 0.1, alpha: 0.3 }, step: L / 7 });
  }
  for (const [x, w, h] of [[-8.6, 0.8, 0.5], [-7.4, 0.4, 0.28], [6.6, 0.5, 0.3], [9.5, 1.0, 0.6], [10.9, 0.5, 0.35], [34.5, 0.9, 0.55], [36, 0.45, 0.3], [39, 0.7, 0.4], [57.2, 0.8, 0.45], [60, 1.1, 0.7], [61.6, 0.5, 0.35], [78.5, 0.9, 0.5], [81, 0.5, 0.3], [85.5, 1.2, 0.75], [87.2, 0.6, 0.4], [91, 0.5, 0.3], [103.8, 0.5, 0.3], [107.6, 0.9, 0.6]] as const) rock(l, r, x, top(x) + 0.16, w, h, STONE, { cast: true });
  // Flat stones for steps, up to the lighthouse.
  for (let i = 0; i < 3; i++) { const x = 97.6 + i * 1.12, y = top(x + 0.5) - 0.02; cut(l, [[x - 0.05, y + 0.12, 1], [x + 0.06, y - 0.1], [x + 0.98, y - 0.16], [x + 1.08, y + 0.06, 1], [x + 0.9, y + 0.24], [x + 0.1, y + 0.3]], { paint: wash('#B9C4BA', '#54707C', y - 0.15, y + 0.3), cast: y + 0.2 }, 0.025); }
  // A boat that will not sail again.
  const b = 13.2, y = top(b); cut(l, [[b - 2.6, y + 0.16, 1], [b - 2.1, y - 0.75], [b - 0.9, y - 1.35], [b + 0.9, y - 1.42], [b + 2.3, y - 0.95], [b + 3.1, y + 0.1, 1], [b + 0.3, y + 0.24]], { paint: (_x, v) => mix3(hex('#5E8B88'), hex('#22404E'), clamp((v - y + 1.3) / 1.3, 0, 1)), step: 0.12, cast: y + 0.1 }, 0.045);
  for (const k of [0.28, 0.56, 0.82]) ink(l, [[b - 2.45 + 0.1 * k, y + 0.1 - k * 0.9], [b - 1, y + 0.1 - k * 1.28], [b + 1, y + 0.1 - k * 1.34], [b + 2.9 - 0.5 * k, y + 0.05 - k * 0.95]], 0.022, { open: true }); ink(l, [[b - 2.2, y - 0.72], [b - 0.9, y - 1.4], [b + 0.9, y - 1.47], [b + 2.35, y - 0.97]], 0.06, { open: true, paint: '#8FB3A8' });
  return l;
}
/** The lighthouse, 9.6 tern high on its cliff; joint `lys` is its lamp. */
export const LAMPE_Y = -8.45;
export const FYR: PuppetDef = { free: 0.18, parts: [
  { name: 'klippe', at: [0, 0], draw: (l) => {
    const r = rng(8), c: Pt[] = [[-5.6, 3.4, 1], [-5.1, 2.2, 1], [-4.2, 1.7], [-3.7, 0.9, 1], [-2.7, 0.55], [-2.1, 0.05, 1], [0, -0.1], [2.1, 0.02, 1], [2.9, 0.6], [3.6, 0.8, 1], [4.4, 1.9], [5.5, 2.2, 1], [6.6, 3.4, 1]];
    cut(l, c, { paint: (x, y) => mix3(hex('#48677A'), hex('#14283C'), clamp(0.15 + y * 0.28 + x * 0.05, 0, 1)), step: 0.2, fill: 0.7, shade: null }, 0.05);
    for (let i = 0; i < 13; i++) { const x = -4 + 8.4 * r(), y = 0.3 + 0.28 * Math.abs(x) + 0.5 * r(), h = 0.8 + 1.3 * r(), w = 0.3 + 0.7 * r(); l.sheet([[x, y, 1], [x + w, y + 0.12 * h, 1], [x + w * 0.8, y + h, 1], [x - w * 0.2, y + h * 0.8, 1]], { paint: i % 2 ? '#5C7E8C' : '#203A50', shade: null, step: 0.2, depth: 0.24, line: 0.2, hatch: Hatch.fall }); }
  } },
  { name: 'taarn', at: [0, 0], draw: (l) => {
    const w = (y: number) => 1.3 + 0.056 * y + 0.02 * Math.max(0, 2 + y) ** 2, side = (d: number, y: number): Pt => [d * w(y), y], L = hex('#EDF0E4'), M = hex('#A3BAB8'), D = hex('#3F6070'), G = hex('#2E5F5B'), G2 = hex('#15343F');
    const ys = [0.1, -1, -2.5, -4.5, -7.35], round = (x: number, y: number) => { const u = x / w(y), k = smooth(-1.1, 1, u + 0.25), band = y < -2.7 && y > -4.9; return band ? mix3(G, G2, k) : mix3(mix3(L, M, smooth(0, 0.6, k)), D, smooth(0.5, 1, k)); };
    cut(l, [...ys.map((y, i): Pt => { const q = side(-1, y); return i === 0 || i === ys.length - 1 ? [q[0], q[1], 1] : q; }), ...ys.slice().reverse().map((y, i): Pt => { const q = side(1, y); return i === 0 || i === ys.length - 1 ? [q[0], q[1], 1] : q; })], { paint: round, step: 0.16, fill: 0.22, shade: null }, 0.05);
    const r = rng(77); for (let y = -0.4; y > -7.2; y -= 0.37) { const h = w(y); ink(l, [[-h, y], [0, y + 0.1], [h, y]], 0.009, { open: true, paint: '#5D7C86' }); for (let k = 0; k < 4; k++) { const x = (-0.9 + 1.8 * ((k + r()) / 4)) * h; ink(l, [[x, y + 0.08], [x, y - 0.25]], 0.009, { open: true, paint: '#5D7C86' }); } }
    for (const [x, y, h] of [[-0.55, -6.9, 1.9], [0.3, -7.1, 1.3], [0.7, -6.8, 2.4], [-0.2, -2.4, 1.2]] as const) l.strip([[x, y], [x + 0.03, y + h * 0.5], [x - 0.02, y + h]], (t) => 0.06 * (1 - t) + 0.01, { paint: '#8A7A64', mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
    for (const [x, y] of [[-0.25, -2.0], [0.2, -3.9], [-0.15, -5.9]] as const) { const c: Pt[] = [[x - 0.17, y + 0.3, 1], [x - 0.17, y - 0.12], [x, y - 0.3], [x + 0.17, y - 0.12], [x + 0.17, y + 0.3, 1]]; cut(l, c, { paint: wash('#0E2034', '#1F3B4E', y - 0.3, y + 0.3), shade: null, step: 0.06 }, 0.035); ink(l, [[x - 0.17, y + 0.02], [x + 0.17, y + 0.02]], 0.014, { open: true }); ink(l, [[x, y - 0.28], [x, y + 0.3]], 0.014, { open: true }); }
    cut(l, [[-0.42, 0.1, 1], [-0.42, -0.75], [0, -1.12], [0.42, -0.75], [0.42, 0.1, 1]], { paint: wash('#1B3444', '#0C1B2A', -1, 0.1), shade: null, step: 0.08 }, 0.045); for (const x of [-0.2, 0, 0.2]) ink(l, [[x, -0.9 + Math.abs(x)], [x, 0.08]], 0.012, { open: true, paint: '#3F6070' });
  } },
  { name: 'glas', at: [0, 0], draw: (l) => { cut(l, [[-0.62, -7.7, 1], [-0.62, -9.1, 1], [0.62, -9.1, 1], [0.62, -7.7, 1]], { paint: (x, y) => mix3(hex('#4E7480'), hex('#12283A'), clamp(Math.hypot(x, y + 8.4) * 1.1, 0, 1)), shade: null, step: 0.12 }, 0.035); } },
  { name: 'lys', at: [0, LAMPE_Y], free: 1, draw: (l) => { l.sheet([[-0.6, 0.72, 1], [-0.6, -0.62, 1], [0.6, -0.62, 1], [0.6, 0.72, 1]], { paint: (x, y) => mix3(hex('#FFFBE2'), hex('#F8BE58'), smooth(0.1, 0.85, Math.hypot(x, y))), mat: Mat.ink, shade: null, step: 0.1, fill: 0.14, line: 0 }); l.glow(0, 0, 2.6, 2.3, '#FFD070'); } },
  { name: 'tag', at: [0, 0], draw: (l) => {
    for (const x of [-0.6, -0.2, 0.2, 0.6]) ink(l, [[x, -7.7], [x, -9.1]], 0.022, { open: true }); ink(l, [[-0.62, -8.4], [0.62, -8.4]], 0.018, { open: true });
    cut(l, [[-0.85, -9.05, 1], [-0.66, -9.45], [-0.3, -9.78], [0, -9.9], [0.3, -9.78], [0.66, -9.45], [0.85, -9.05, 1]], { paint: (x, y) => mix3(hex('#3F7F74'), hex('#12303C'), clamp(0.45 + x * 0.5 + (y + 9.5) * 0.4, 0, 1)), shade: null, step: 0.08 }, 0.045); ink(l, [[0, -9.85], [0, -10.5]], 0.03, { open: true }); ink(l, [[-0.32, -10.3], [0.3, -10.38]], 0.025, { open: true });
    cut(l, [[-1.25, -7.7, 1], [1.25, -7.7, 1], [1.12, -7.46], [0.9, -7.25, 1], [-0.9, -7.25, 1], [-1.12, -7.46]], { paint: wash('#8FA9A8', '#2C4A58', -7.7, -7.2), shade: null, step: 0.1 }, 0.04);
    for (let x = -1.2; x < 1.25; x += 0.3) ink(l, [[x, -7.7], [x, -8.2]], 0.014, { open: true }); ink(l, [[-1.22, -8.2], [1.22, -8.2]], 0.024, { open: true, taper: false });
  } },
] };
/** A beam from 0,0 to the right, and the flash when it looks straight at us. */
export const STRAALE: PuppetDef = { colour: true, free: 1, parts: [
  { name: 'b', at: [0, 0], draw: (l) => {
    const fade = (x: number) => (1 - smooth(6, 25.5, x)) ** 0.8, soft = (k: number, w: number, a: string) => l.beam([[0.1, 0], [9, 0], [18, 0], [26, 0]], (t) => w * (0.1 + 1.9 * t), (x) => mix3([0, 0, 0], hex(a), k * fade(x)));
    // A cut edge, as if it were paper too; and a core that is almost white.
    const cone = (k: number, a: number, b: number, c: string) => { const u: Pt[] = [], d: Pt[] = []; for (let x = 0; x <= 26; x += 2) { const w = a + (b - a) * (x / 26); u.push([x, -w, x === 0 || x === 26 ? 1 : undefined]); d.unshift([x, w, x === 0 || x === 26 ? 1 : undefined]); } l.sheet([...u, ...d], { paint: (x) => mix3([0, 0, 0], hex(c), k * fade(x)), mat: Mat.glow, shade: null, step: 0.9, fill: 1.2, depth: 1.1, line: 0 }); };
    soft(0.8, 1.9, '#FFCF7A'); cone(0.85, 0.2, 2.3, '#FFDC92'); cone(0.95, 0.12, 1.05, '#FFF2C4'); soft(0.9, 0.5, '#FFFBE4');
  } },
  { name: 'blink', at: [0, 0], draw: (l) => { l.glow(0, 0, 3.6, 3.3, '#FFE2A0'); l.glow(0, 0, 1.3, 1.2, '#FFF8DC'); } },
] };
const bro: PuppetDef = { parts: [{ name: 'bro', at: [0, 0], draw: (l) => {
  const r = rng(3), dy = (x: number) => -1.05 - 0.085 * (x - 21);
  for (let x = 21.4; x < 37; x += 1.75) for (const d of [0, 0.5]) { const y = dy(x), w = 0.15 - 0.004 * (x - 21); cut(l, [[x + d - w, y + d * 0.1, 1], [x + d + w, y + d * 0.1, 1], [x + d + w * 1.05, 2.4, 1], [x + d - w * 1.05, 2.4, 1]], { paint: d ? wash('#5E7672', '#1F3A48', y, 1) : wash('#33505A', '#122638', y, 1), shade: null, step: 0.2 }, 0.03); if (!d) ink(l, [[x - 0.7, y + 1.5], [x + 1.1, y + 0.25]], 0.05, { open: true, paint: '#1F3644', taper: false }); }
  cut(l, [[20.6, dy(20.6) - 0.02, 1], [37.4, dy(37.4) - 0.02, 1], [37.4, dy(37.4) + 0.22, 1], [20.6, dy(20.6) + 0.34, 1]], { paint: (x, y) => mix3(hex('#A7B3A0'), hex('#3A5660'), clamp((y - dy(x)) / 0.3, 0, 1)), shade: null, step: 0.2 }, 0.04);
  for (let x = 21; x < 37.2; x += 0.42 + 0.1 * r()) ink(l, [[x, dy(x)], [x + 0.03, dy(x) + 0.3]], 0.016, { open: true });
  l.strip([[20.7, dy(20.7) - 0.03], [29, dy(29) - 0.03], [37.3, dy(37.3) - 0.03]], () => 0.022, { paint: '#DDE5D2', mat: Mat.sheet, line: 0, shade: null, step: 0.5 });
  for (const x of [22.5, 25.9, 31, 34.6]) ink(l, [[x, dy(x)], [x, dy(x) - 0.55], [x + 0.02, dy(x) - 0.6]], 0.075, { open: true, paint: '#22404E', taper: false });
} }] };
/** One lamp on its post, its foot in 0,0; joint `lys` is the flame. */
const pael = (h: number): PuppetDef => ({ colour: false, free: 0.25, parts: [
  { name: 'stolpe', at: [0, 0], draw: (l) => { cut(l, [[-0.1, 0.1, 1], [-0.075, -h, 1], [0.075, -h, 1], [0.1, 0.1, 1]], { paint: wash('#56727A', '#1C3444', -h, 0), shade: null, step: 0.2 }, 0.03); ink(l, [[0, -h + 0.5], [-0.3, -h + 0.18], [0, -h + 0.05]], 0.02, { open: true }); cut(l, [[-0.34, -h, 1], [0.34, -h, 1], [0.26, -h - 0.9, 1], [-0.26, -h - 0.9, 1]], { paint: '#2C4A5A', shade: null, step: 0.08 }, 0.03); } },
  { name: 'lys', at: [0, -h - 0.45], free: 1, draw: (l) => { l.sheet([[-0.27, 0.4, 1], [0.27, 0.4, 1], [0.2, -0.4, 1], [-0.2, -0.4, 1]], { paint: (x, y) => mix3(hex('#FFF8DA'), hex('#FFB84E'), smooth(0, 0.42, Math.hypot(x, y - 0.05))), mat: Mat.ink, shade: null, step: 0.06, fill: 0.08, line: 0 }); } },
  { name: 'haette', at: [0, -h - 0.9], draw: (l) => { cut(l, [[-0.42, 0.04, 1], [-0.16, -0.22], [0, -0.34, 1], [0.16, -0.22], [0.42, 0.04, 1]], { paint: '#35606A', shade: null, step: 0.06 }, 0.03); ink(l, [[0, 0], [0, 0.9]], 0.014, { open: true }); ink(l, [[-0.3, 0.9], [0.3, 0.9]], 0.03, { open: true, taper: false }); } },
] });
const glow: PuppetDef = { colour: true, free: 1, parts: [{ name: 'g', at: [0, 0], draw: (l) => l.glow(0, 0, 2.2, 2, '#FFC566') }] };
const skaer: PuppetDef = { free: 0.2, parts: [{ name: 'sten', at: [0, 0], draw: (l) => {
  const c: Pt[] = [[-3.6, 2.4, 1], [-3.0, 1.0], [-2.3, 0.62, 1], [-1.75, 0.12], [-0.9, -0.03], [0.8, 0.05], [1.7, 0.0], [2.15, 0.5, 1], [3.1, 0.9], [3.7, 2.4, 1]];
  cut(l, c, { paint: (x, y) => mix3(mix3(hex('#7FA0A4'), hex('#2C4A5E'), clamp(y * 1.1 + 0.1 * Math.sin(x * 4), 0, 1)), hex('#0F2034'), clamp((y - 0.7) / 1.2, 0, 1)), step: 0.16, fill: 0.4 }, 0.045);
  for (const p of [[[-1.6, 0.35], [-1.3, 0.9], [-1.5, 1.6]], [[0.2, 0.2], [0.35, 0.7], [0.05, 1.3]], [[1.5, 0.3], [1.45, 0.9], [1.8, 1.4]]] as Pt[][]) ink(l, p, 0.035, { open: true }); l.strip([[-1.7, 0.17], [-0.6, 0.06], [0.7, 0.13], [1.6, 0.09]], (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: '#C7D8CC', mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
  const r = rng(4); for (const x of [-2.4, -0.7, 1.0, 2.4]) ribbons(l, r, x, 0.5 + 0.25 * Math.abs(x) * 0.5, 7, 0.8, 0.2, ['#3E6E56', '#23483F'], true);
} }] };
/** Water that stands about a rock: torn white, and a splash that comes and goes. */
const skum: PuppetDef = { free: 0.3, parts: [{ name: 'skum', at: [0, 0], draw: (l) => { const r = rng(9), p: Pt[] = []; for (let i = 0; i <= 16; i++) { const x = -4.1 + i * 0.52, e = Math.sin(Math.PI * i / 16); p.push([x, -0.05 - 0.34 * r() ** 2 * e - (i % 5 === 2 ? 0.28 * e : 0)]); } const q = p.slice().reverse().map(([x], i): Pt => [x, 0.06 + 0.2 * r() * Math.sin(Math.PI * i / 16)]); l.sheet([...p, ...q], { paint: FOAM, mat: Mat.torn, shade: null, step: 0.16, depth: 1.1, line: 0.3 }); } }] };
/** One breaker by itself, its crest near 0,0: let it rise and fall with sy. */
const SPROEJT: PuppetDef = { free: 0.2, parts: [{ name: 's', at: [0, 0], draw: (l) => storm(l, rng(6), -4.3, 2, { y: 0, amp: () => 3, len: 3.6, top: '#5E9797', mid: '#28606C', low: '#143A4E', vein: '#A9CDC2', deep: 2.5, line: 0.4 }) }] };
/** The same lighthouse from its own doorstep: one looks up along it, so it narrows fast, and its courses arch. Joint `doer` is the leaf of the door. */
const NAER_H = 6.7, vid = (y: number) => 1.32 + 1.25 * clamp((NAER_H + y) / NAER_H, 0, 1.1) ** 1.5, bue = (x: number, y: number) => (y + 1.6) * 0.1 * (1 - (x / vid(y)) ** 2);
const NAER: PuppetDef = { free: 0.14, parts: [
  { name: 'taarn', at: [0, 0], draw: (l) => {
    const r = rng(66), L = hex('#DDE4D8'), M = hex('#8CA6A8'), D = hex('#2C4A5C'), G = hex('#2E6A62'), G2 = hex('#102C38'), ys = [0.25, -1.2, -2.8, -4.6, -NAER_H], up = ys.map((y, i): Pt => [-vid(y), y, i === 0 || i === ys.length - 1 ? 1 : undefined]), down = ys.slice().reverse().map((y, i): Pt => [vid(y), y, i === 0 || i === ys.length - 1 ? 1 : undefined]);
    cut(l, [...up, ...down], { paint: (x, y) => { const u = x / vid(y), k = smooth(-1.15, 1, u + 0.2 + 0.05 * Math.sin(y * 3)), q = y - bue(x, y); return q < -3.95 && q > -5.3 ? mix3(G, G2, k) : mix3(mix3(L, M, smooth(0, 0.6, k)), D, smooth(0.5, 1, k)); }, step: 0.2, fill: 0.3, shade: null }, 0.06);
    let y = 0.1, h = 0.62, k = 0; while (y > -NAER_H + 0.2) { const w = vid(y), arc = (x: number): Pt => [x, y + bue(x, y)]; ink(l, [arc(-w * 0.98), arc(-w * 0.5), arc(0), arc(w * 0.5), arc(w * 0.98)], 0.014, { open: true, paint: '#4C6B78' });
      for (let i = 0; i < 6; i++) { const u = -0.95 + (1.9 * (i + (k % 2) * 0.5 + 0.25 * r())) / 6, x = u * w; if (Math.abs(u) < 0.97 && r() < 0.85) ink(l, [arc(x), [x * 0.985, y + bue(x, y) - h * 0.96]], 0.013, { open: true, paint: '#4C6B78' }); }
      if (k % 2 === 0) { const x = (-0.8 + 1.3 * r()) * w, b = 0.28 * w; l.sheet([[x, y + bue(x, y) - 0.05, 1], [x + b, y + bue(x + b, y) - 0.05, 1], [x + b * 0.98, y + bue(x + b, y) - h + 0.05, 1], [x, y + bue(x, y) - h + 0.05, 1]], { paint: y < -3.3 && y > -5.3 ? '#1C4A4C' : '#9DB3AE', shade: null, step: 0.3, depth: 0.1, line: 0.3 }); } y -= h; h *= 0.93; k++; }
    for (const [x, q, n] of [[-1.15, -6.3, 3.2], [0.75, -6.5, 2.2], [1.25, -5.9, 3.4], [-0.5, -6.55, 1.5], [1.7, -3.1, 2.0]] as const) l.strip([[x, q], [x * 1.12, q + n * 0.5], [x * 1.25, q + n]], (t) => 0.075 * (1 - t) + 0.01, { paint: '#7E6A54', mat: Mat.sheet, line: 0, shade: null, step: 0.25 });
    const v: Pt[] = [[-0.3, -4.65, 1], [-0.28, -5.25], [0, -5.52], [0.28, -5.25], [0.3, -4.65, 1]]; cut(l, v.map(([x, q, c]): Pt => [x * 1.45, -5.06 + (q + 5.06) * 1.3, c]), { paint: '#93AAA6', shade: null, step: 0.1 }, 0.03); cut(l, v, { paint: wash('#0C1C2E', '#21404F', -5.5, -4.65), shade: null, step: 0.08 }, 0.03); ink(l, [[0, -5.5], [0, -4.66]], 0.02, { open: true }); ink(l, [[-0.29, -5.0], [0.29, -5.0]], 0.02, { open: true });
  } },
  { name: 'top', at: [0, 0], draw: (l) => {
    for (const x of [-1.15, -0.6, 0, 0.6, 1.15]) cut(l, [[x - 0.1, -6.2, 1], [x + 0.1, -6.2, 1], [x * 1.22 + 0.13, -6.75, 1], [x * 1.22 - 0.13, -6.75, 1]], { paint: wash('#4F6C74', '#1C3644', -6.8, -6.1), shade: null, step: 0.1 }, 0.025);
    cut(l, [[-0.74, -7.0, 1], [-0.68, -8.35, 1], [0.68, -8.35, 1], [0.74, -7.0, 1]], { paint: (x, y) => mix3(hex('#1E3B4A'), hex('#060F1A'), clamp(Math.hypot(x, y + 7.7) * 0.9, 0, 1)), shade: null, step: 0.12 }, 0.04); for (const x of [-0.36, 0, 0.36]) ink(l, [[x * 1.04, -7.0], [x * 0.96, -8.35]], 0.026, { open: true }); ink(l, [[-0.7, -7.7], [0, -7.74], [0.7, -7.7]], 0.02, { open: true });
    cut(l, [[-0.98, -8.25, 1], [-0.72, -8.66], [-0.3, -8.95], [0, -9.04], [0.3, -8.95], [0.72, -8.66], [0.98, -8.25, 1], [0, -8.4]], { paint: (x, y) => mix3(hex('#3C7A70'), hex('#0E2833'), clamp(0.5 + x * 0.45 + (y + 8.7) * 0.4, 0, 1)), shade: null, step: 0.1 }, 0.045); ink(l, [[0, -9.0], [0, -9.5]], 0.032, { open: true }); ink(l, [[-0.26, -9.32], [0.26, -9.38]], 0.026, { open: true });
    cut(l, [[-1.78, -6.98, 1], [0, -7.12], [1.78, -6.98, 1], [1.64, -6.62, 1], [0, -6.8], [-1.64, -6.62, 1]], { paint: wash('#8FA9A8', '#26444F', -7.1, -6.6), shade: null, step: 0.14 }, 0.045);
    for (let x = -1.7; x < 1.75; x += 0.34) ink(l, [[x, -7.0 - 0.1 * (1 - (x / 1.78) ** 2)], [x, -7.55 - 0.1 * (1 - (x / 1.78) ** 2)]], 0.016, { open: true }); ink(l, [[-1.74, -7.55], [0, -7.66], [1.74, -7.55]], 0.03, { open: true, taper: false });
  } },
  { name: 'aaben', at: [0, 0], draw: (l) => {
    const c: Pt[] = [[-0.98, 0.1, 1], [-0.98, -2.75], [-0.66, -3.5], [0, -3.85], [0.66, -3.5], [0.98, -2.75], [0.98, 0.1, 1]]; cut(l, c.map(([x, y, q]): Pt => [x * 1.34, y < 0 ? y * 1.1 : y, q]), { paint: (x, y) => mix3(hex('#C4D0C0'), hex('#4E6E74'), clamp(0.4 + x * 0.3 + y * 0.04, 0, 1)), step: 0.16, fill: 0.4 }, 0.045);
    for (const a of [-2.75, -2.25, -1.8, -1.34, -0.9, -0.4]) ink(l, [[Math.cos(a) * 1.02, -2.75 + Math.sin(a) * 1.13], [Math.cos(a) * 1.3, -2.75 + Math.sin(a) * 1.48]], 0.02, { open: true }); for (const y of [-0.7, -1.5, -2.2]) for (const d of [-1, 1]) ink(l, [[d * 1.0, y], [d * 1.3, y]], 0.018, { open: true });
    cut(l, c, { paint: wash('#050C16', '#14303A', -3.8, 0.1), shade: null, step: 0.14, fill: 0.5 }, 0.045);
    // The first steps, in the dark of it.
    for (let i = 0; i < 4; i++) l.sheet([[-0.94 + i * 0.3, -0.12 - i * 0.34, 1], [0.94, -0.12 - i * 0.34, 1], [0.94, -i * 0.34, 1], [-0.94 + i * 0.3, -i * 0.34, 1]], { paint: wash('#3E6468', '#1B3A44', -0.12 - i * 0.34, -i * 0.34), shade: null, step: 0.2, depth: 0.1, line: 0.5 });
  } },
  { name: 'doer', at: [0.96, 0], draw: (l) => {
    const X = -0.96, c: Pt[] = [[X - 0.94, 0.08, 1], [X - 0.94, -2.75], [X - 0.62, -3.46], [X, -3.78], [X + 0.62, -3.46], [X + 0.94, -2.75], [X + 0.94, 0.08, 1]]; cut(l, c, { paint: (x, y) => mix3(hex('#4B8377'), hex('#17343E'), clamp(0.3 + (x - X) * 0.22 - y * 0.05 + 0.12 * Math.sin(x * 9), 0, 1)), shade: null, step: 0.14, fill: 0.4 }, 0.045);
    for (const q of [-0.56, -0.19, 0.19, 0.56]) ink(l, [[X + q, 0.05], [X + q * 1.01, -3.62 + 0.9 * q * q]], 0.018, { open: true }); for (const y of [-0.7, -2.7]) { l.strip([[X + 0.9, y], [X + 0.1, y - 0.03], [X - 0.55, y]], (t) => 0.085 * (1 - 0.7 * t), { paint: '#1A2A34', mat: Mat.ink, line: 0, shade: null, step: 0.2 }); } l.strip(Array.from({ length: 13 }, (_, i): Pt => [X - 0.66 + 0.14 * Math.cos(i * 0.5236), -1.62 + 0.17 * Math.sin(i * 0.5236)]), () => 0.032, { paint: '#C9A65E', mat: Mat.ink, line: 0, shade: null, step: 0.06 });
  } },
  { name: 'fod', at: [0, 0], draw: (l) => {
    const r = rng(23), G: Greys = [['#8FA6A8', '#2E495C'], ['#6F8C92', '#223C50']]; for (const [x, w, h] of [[-2.5, 0.7, 0.55], [-1.75, 0.45, 0.35], [1.75, 0.6, 0.45], [2.55, 0.9, 0.7], [3.3, 0.5, 0.35]] as const) rock(l, r, x, 0.22, w, h, G);
    cut(l, [[-1.5, 0.3, 1], [-1.35, 0.02, 1], [1.35, 0.02, 1], [1.5, 0.3, 1]], { paint: wash('#C6D0BF', '#64808A', 0, 0.3), step: 0.2 }, 0.03);
  } },
] };
const water = (o: Storm, seed: number): PuppetDef => ({ free: 0.12, parts: [{ name: 'hav', at: [0, 0], draw: (l) => storm(l, rng(seed), -26, 126, o) }] });

const scene = (): Scene => ({
  sky: { top: hex('#0F2038'), mid: hex('#2F566C'), low: hex('#7E9F9C'), band: hex('#4A6F7C'), sun: hex('#B9CDBB'), horizon: 0.55, sunAt: [0.22, 0.03, 0.26, 0.09], cloud: [0.5, 0.6, 0.3, 0.5] },
  far: [
    { paper: clouds(), par: 0.05, thick: 0.04, haze: 0.04, soft: 2 },
    { paper: uro(0.1, 2, { y: -3.15, amp: () => 0.42, len: 2.3, top: '#7FA3A0', mid: '#4C7683', low: '#2A5065', vein: '#A9C6BC', foam: 0.7, deep: 9, drift: 0.15, line: 0.2, brk: 0 }), par: 0.1, thick: 0.02, haze: 0.1, soft: 1.5 },
    { paper: uro(0.2, 9, { y: -2.7, amp: (x) => (x < 7 ? 1.05 : 0.8), len: 4.2, top: '#5A8A8C', mid: '#2F5F6E', low: '#173B52', vein: '#8FB5AC', deep: 9, drift: 0.35, line: 0.25 }), par: 0.2, thick: 0.03, haze: 0.06, soft: 1.2 },
    { paper: uro(0.36, 5, { y: -2.0, amp: (x) => (x < 13 ? 1.5 : 1.0), len: 6.2, top: '#447B7E', mid: '#1E4A5C', low: '#0F2C42', vein: '#7CA8A0', deep: 9, drift: 0.6, line: 0.3 }), par: 0.36, thick: 0.05, haze: 0.03, soft: 1 },
  ],
  ground: { paper: beach(), par: 1, thick: 0.09, push: true },
  near: [{ paper: shore(), par: 1, thick: 0.07, push: true }],
  front: [bank({ x0: -14, x1: 146, seed: rng(52), sill: -9.5, earth: ['#1F3A50', '#0D1C30'], stone: ['#4E7080', '#1A3044'], wood: ['#5A6E6E', '#22384A'], plant: (l, x, y, s) => tuft(l, rng(Math.round(x * 10)), x, y, { n: 8, h: 1.5 * s, w: 0.05, lean: -0.5, paints: ['#2F5F5A', '#1C4048', '#4A7A6A'], shade: null }) })],
  air: hex('#A9C6C0'), shade: hex('#0A1830'), sun: [3, -1.6, 0.25], cast: [-1.1, 0.24, 0.34],
  light: { x: -0.4, y: -0.9, color: [0.9, 1, 1] }, grade: { warm: [1.02, 1.0, 0.97], cool: [0.94, 1.0, 1.05], sun: [0.5, 0.5] },
  night: { dark: [0.44, 0.56, 0.72], dusk: [0.80, 0.82, 0.85], deep: 0.85, calm: 0.85, sky: 1.35, hue: 0.12 }, wind: 1.5,
});

/**
 * Where the camera is, read from where they walk: what belongs to the sea and the sky follows it more slowly than the shore, so that one lighthouse,
 * one skerry and one Dyb keep her company all the way. w: 0..1, how far she has come from the station before.
 */
export function kamera(s: Show, st: SetDef['stations'], i: number): { c: number; w: number } {
  const b = st[i]!, a = st[i - 1]; if (!a || s.t >= 0 || !b.sif || !b.nat) return { c: b.x, w: 1 };
  // Both as far off: they come in from the side, and the camera stands still.
  if (Math.abs(s.sif.x - b.sif.x - s.nat.x + b.nat.x) < 1e-6) return { c: b.x, w: 1 };
  // `stroll` backwards. Nat sets off last and arrives with the camera; before he does, Sif tells.
  const way = (x: number, from: number, to: number) => { const k = clamp((x - from) / (to - from), 0, 1), q = Math.min(k, 1 - k) * 0.78, u = q < 0.11 ? Math.sqrt(0.44 * q) : q + 0.11; return k < 0.5 ? u : 1 - u; };
  const n = way(s.nat.x, (a.natEnd ?? a.nat)!.x, b.nat.x), w = stroll(n > 0 ? (n + 0.06) / 1.06 : way(s.sif.x, (a.sifEnd ?? a.sif)!.x, b.sif.x) / 1.06); return { c: lerp(a.x, b.x, w), w };
}
/** [dx, y, size, first turn, turn of every joint, more towards the tip, swing] */
type Arm = [number, number, number, number, number, number, number];
type Hav = { fyr: [number, number, number]; dyb: [number, number, number, number, number, number, number]; sten: [number, number, number]; flod: number; arm: Arm[] };
const gone: Arm = [0, 16, 1, -1.5, 0, 0, 0], ARMS = 8, FLIP = [1, 1, 1, 1, -1, -1, -1, -1] as const;
/** The sea at a station: everything in tern from the middle of the picture. k(a, b): 0..1 between seconds a and b. */
function hav(n: number, k: (a: number, b: number) => number): Hav {
  const S = 16, none = Array.from({ length: ARMS }, () => gone), away: Hav['dyb'] = [3, 10.5, 0.95, 0, 0, 0, 0];
  if (n === 1) return { fyr: [5.4, -2.35, 0.57], dyb: away, sten: [26, -0.9, 0], flod: 0, arm: none };
  if (n === 2) return { fyr: [9.4, -2.35, 0.6], dyb: away, sten: [25, -0.9, 0], flod: 0, arm: none };
  const stille: Arm[] = [[-4.6, S, 1.0, -1.5, 0.02, 0, 0.1], [-6.0, S, 0.9, -1.5, 0.02, 0, 0.1], [-2.6, S, 0.9, -1.5, 0.02, 0, 0.1], [-7.4, S, 0.9, -1.5, 0.02, 0, 0.1], [6.6, S, 1, -1.5, 0.02, 0, 0.1], [8.2, S, 0.9, -1.5, 0.02, 0, 0.1], [4.6, S, 0.9, -1.5, 0.02, 0, 0.1], [9.6, S, 0.9, -1.5, 0.02, 0, 0.1]];
  if (n === 3) { const u = k(2.4, 5.0); return { fyr: [20, -2.3, 0.7], dyb: [3.4, lerp(10.5, -0.5, u), 0.9, 0, 0, 0, u * (1 - 0.75 * k(5, 6.4))], sten: [1.6, -1.95, k(0.5, 2.4)], flod: 0.5 * k(0.3, 2.6), arm: stille }; }
  if (n === 4) {
    const open = k(2.7, 3.9), look = k(5.1, 5.5), roll = (q: number) => Math.sin(Math.PI * q), q = k(3.7, 5.1), up = (i: number) => k(0.3 + i * 0.17, 2.2 + i * 0.17), L: Arm[] = [[-3.9, 0.6, 1.05, -1.75, 0.04, -0.22, 0.1], [-8.1, 0.7, 0.9, -1.62, -0.04, -0.1, 0.1], [-2.5, 0.9, 0.62, -1.45, -0.05, 0.16, 0.1], [-10.2, 0.9, 0.9, -1.3, -0.05, -0.12, 0.12], [7.5, 0.6, 1.05, -1.72, 0.0, -0.12, 0.1], [8.6, 0.8, 0.9, -1.3, -0.06, -0.14, 0.12], [7.4, 0.9, 0.7, -2.2, 0.02, 0.1, 0.1], [8.8, 0.9, 0.85, -2.1, 0.07, 0.12, 0.1]];
    return { fyr: [24, -1.7, 0.8], dyb: [1.9, -0.4, 1.06, open, lerp(0.75 * roll(2 * q) + 0.1, -0.95, look), lerp(-0.8 * Math.sin(3 * Math.PI * q) * (1 - q), 0.62, look), 0.2], sten: [4.3, -1.75, 1], flod: 0.5, arm: stille.map((a, i) => a.map((v, j) => lerp(v, L[i]![j]!, up(i))) as Arm) };
  }
  const A: Arm[] = [[-2.6, 0.9, 1, -1.5, 0, 0, 0.08], [-10.2, 0.7, 0.9, -1.75, -0.02, -0.1, 0.12], [-3, S, 0.8, -1.5, 0, 0, 0.1], [-12.6, 0.9, 0.85, -1.5, 0.04, 0.1, 0.1], [-0.3, S, 0.9, -1.5, 0.02, 0, 0.1], [-1.2, S, 0.8, -1.5, 0, 0, 0.1], [-1.6, S, 0.5, -2.3, 0.1, 0.1, 0.1], [-11.4, 0.9, 0.7, -2.2, 0.0, 0.0, 0.1]];
  return { fyr: [30, -1.95, 0.8], dyb: [-6.2, -0.4, 1.1, 0.95, 0, 0, 0.1], sten: [-5.0, -1.6, 1], flod: 0.5, arm: A };
}
const mixN = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => lerp(v, b[i]!, t)) as T;
/** A breaker that runs in from the right against stone and falls over it, again and again. */
const slag = (s: Show, name: string, x: number, y: number, size: number, every: number, from: number, order: number, k = 1) => { const p = s.p(name), q = clamp((((s.now + from) % every) / every) * 1.5, 0, 1); p.plane = 'bag'; p.order = order; p.x = x + 2.0 - 3.0 * easeInOut(q); p.y = y; p.size = size; p.sy = Math.max(0.02, k * Math.sin(Math.PI * q ** 1.15)); p.sx = 1.1 - 0.15 * q; p.shown = q < 1 && k > 0.02; };
/** Set up everything that lies behind the shore. Every station says all of it; the one she is at, last. */
function sea_(s: Show, n: number, se?: [number, number]): Hav & { c: number; w: number } {
  const { c, w } = kamera(s, set.stations, n - 1), k = (a: number, b: number) => smooth(a, b, s.t); let h = hav(n, k); // what is as large as this moves evenly
  if (w < 1) { const a = hav(n - 1, () => 1); h = { fyr: mixN(a.fyr, h.fyr, w), dyb: mixN(a.dyb, h.dyb, w), sten: mixN(a.sten, h.sten, w), flod: lerp(a.flod, h.flod, w), arm: h.arm.map((q, i) => mixN(a.arm[i]!, q, w)) }; }
  const now = s.now, put = (name: string, x: number, y: number, size: number) => { const p = s.p(name); p.plane = 'bag'; p.x = c + x; p.y = y; p.size = size; return p; }, heave = 0.1 * Math.sin(now * 0.9);
  const f = put('fyr', ...h.fyr); f.order = -12; f.joint('lys').a = 0;
  const d = put('dyb', h.dyb[0], h.dyb[1] + 0.06 * Math.sin(now * 0.7), h.dyb[2]); d.order = -9; d.shown = h.dyb[1] < 10; moveDyb(d, { aaben: h.dyb[3], se: se ?? [h.dyb[4], h.dyb[5]], now, foss: h.dyb[6], pupil: n === 5 ? lerp(1, 1.15, w) : 1 });
  const h1 = s.p('hav1'); h1.plane = 'bag'; h1.order = -7; h1.y = -0.35 * h.flod + heave; h1.x = 0.5 * Math.sin(now * 0.35); const h2 = s.p('hav2'); h2.plane = 'bag'; h2.order = -2; h2.y = -0.6 * h.flod + 0.12 * Math.sin(now * 1.1 + 1); h2.x = 0.6 * Math.sin(now * 0.5 + 2);
  const t = put('skaer', h.sten[0], h.sten[1], 1); t.order = -6; const u = put('sael', h.sten[0] - 0.1, h.sten[1] + 0.12, 1.25); u.order = -5; moveSael(u, { pose: 'lig', now, hale: h.sten[2], kig: 0.35 * h.sten[2] + (n > 4 ? 0.35 : n === 4 ? 0.35 * w : 0), hoved: -0.1 }); u.flip = -1; if (n === 5) u.sx = lerp(1, -1, smooth(0.1, 0.5, w));
  const m = put('skum', h.sten[0], h.sten[1] + lerp(1.25, 0.5, h.sten[2]) + 0.08 * Math.sin(now * 1.7), 0.95); m.order = -4; m.sy = 1 + 0.35 * Math.sin(now * 1.7); m.sx = 1 + 0.03 * Math.sin(now * 1.1);
  h.arm.forEach((a, i) => { const q = put(`arm${i}`, a[0], a[1], a[2]); q.order = i === 2 || i === 6 || (n === 5 && i === 0 && w > 0.5) ? -3 : i % 2 ? -10 : -8; q.flip = FLIP[i]!; q.shown = a[1] < 15.9; const fine = i ? 1 : 0.6; arm(q, (v) => (v === 0 ? a[3] + 0.05 * Math.sin(now * 0.8 + i) : fine * (a[4] + a[5] * v ** 2 + a[6] * Math.sin(v * 5.5 - now * 1.1 + i * 1.9) * (0.35 + v)))); });
  // The sea breaks at the foot of the lighthouse, as long as that is near.
  slag(s, 'sproejt1', c + h.fyr[0] + 1.05, h.fyr[1] + 1.5, 1.0, 5.2, 1.2, -8, n < 3 ? 1 : n === 3 ? 1 - smooth(0, 0.5, w) : 0); if (s.sif.x < 14) slag(s, 'sproejt2', c + h.fyr[0] - 3.6, h.fyr[1] + 1.4, 0.75, 6.1, 3.4, -8, 1 - smooth(9, 13.5, s.sif.x));
  return { ...h, c, w };
}
/** The gale takes her scarf; she leans into it. g: how much of the scarf it has. */
const blaest = (s: Show, lean = 0.05, g = 1) => { if (!s.live && s.t >= 0) return; s.sif.r += lean * s.sif.flip; s.after.push(() => { const w = s.now * 7, q = (n: string, r: number) => { const j = s.sif.joint(n); j.r = lerp(j.r, r, g); }; q('toerk1', -0.2 - s.sif.joint('krop').r + 0.14 * Math.sin(w)); q('toerk2', -0.03 + 0.2 * Math.sin(w - 1.1)); q('toerk3', 0.02 + 0.26 * Math.sin(w - 2.2)); }); };
/** The three lamps on the pier. */
const P = [[24.3, 4.0], [27.5, 3.5], [30.5, 3.1]] as const, py = (x: number) => -1.05 - 0.085 * (x - 21);

const set: SetDef = {
  id: '5a', ground, scene,
  cast: { fyr: { def: FYR }, straale: { def: STRAALE, plane: 'foran' }, dyb: { def: DYB }, hav1: { def: water({ y: -1.25, amp: (x) => 1.9 - 1.25 * smooth(30, 44, x), len: 8, top: '#3A7B7D', mid: '#1A4A5A', low: '#0D2A3F', vein: '#86B6AA', deep: 9 }, 21) }, hav2: { def: water({ y: -0.4, amp: (x) => 0.85 - 0.35 * smooth(30, 44, x), len: 5.6, top: '#418481', mid: '#1D5260', low: '#0F3148', vein: '#BFD8CA', deep: 9 }, 22) },
    naer: { def: NAER, order: -3 }, lampearm: { def: armDef(14.6, 0.66, 38), plane: 'bag', order: -3 }, sproejt1: { def: SPROEJT }, sproejt2: { def: SPROEJT }, skaer: { def: skaer }, sael: { def: SAELUNGE }, skum: { def: skum }, bro: { def: bro, plane: 'bag', order: -6.5 }, ...Object.fromEntries(P.map(([, h], i) => [`pael${i}`, { def: pael(h), plane: 'bag' as const, order: -6.4 }])), ...Object.fromEntries(P.map((_, i) => [`skin${i}`, { def: glow, plane: 'foran' as const }])),
    ...Object.fromEntries(FLIP.map((_, i) => [`arm${i}`, { def: armDef([12.5, 11, 9.5, 10, 12.5, 11, 9.5, 11][i]!, [0.72, 0.56, 0.5, 0.5, 0.72, 0.56, 0.5, 0.56][i]!, [30, 15, 13, 13, 18, 15, 13, 15][i]!) }])) },
  weather: [{ kind: 'regn', rate: 0.75, wind: -10, colors: ['#BFD6DC', '#8FB0BC'] }],
  sound: [{ bed: 'storm' }, { bed: 'hav', level: 0.8 }], step: 'grus', music: 'dyb', lygte: { r: 7, k: 1 },
  stations: [
    // The beam goes round: cos is how far out to the side it points, sin how far towards us. Once over the sea and her, twice, and the third time it stops halfway.
    { side: 1, x: ST[0]!, sif: { x: -4.6, pose: 'op' }, nat: { x: -6.5, pose: 'snig' }, sifEnd: { x: -3.2, pose: 'op' }, natEnd: { x: -5.2, pose: 'snig' }, dur: 7.2, fra: { x: 5.4, y: -7 }, farve: 0.05, play: (s) => {
      const h = sea_(s, 1), b = s.p('straale'), f = s.p('fyr'), x = h.c + h.fyr[0], y = h.fyr[1] + LAMPE_Y * h.fyr[2]; b.x = x; b.y = y; b.order = -5; s.p('lampearm').shown = false;
      const t = s.t, ph = t < 0 ? 0.9 : 0.9 + Math.min(t, 5.2) / 1.06 + (t > 5.2 ? 0.62 * s.k(5.2, 6.7, 'ud') : 0), a = Math.PI * (ph + 0.17 * Math.sin(Math.PI * ph)), dying = (1 - s.k(5.9, 6.5)) * (t < 5.15 ? 1 : 1 - 0.6 * Math.sin((t - 5.15) * 7) ** 2), on = h.w < 1 || t >= 7 ? 0 : dying, c = Math.cos(a), z = Math.sin(a), k = 0.5 + 0.5 * s.k(0, 0.4), side = smooth(0.04, 0.3, Math.abs(c));
      b.shown = s.sif.x < 9 && on > 0.01; b.joint('b').sx = c * (1 + 0.15 * Math.max(0, z)); b.joint('b').r = -c * (0.05 - 0.55 * Math.max(0, z)); b.joint('b').sy = 0.9 + 0.5 * Math.max(0, z); b.joint('b').a = on * k * side * lerp(0.22, 1, smooth(-0.35, 0.1, z)); b.joint('blink').a = on * (0.45 + 0.55 * Math.max(0, z) ** 3) * k; b.joint('blink').sx = b.joint('blink').sy = 0.55 + 1.5 * Math.max(0, z) ** 5; f.joint('lys').a = on;
      // What it strikes: the sea, the beach, and she.
      if (b.shown && t >= 0) { const q = on * s.k(0, 0.4) * Math.max(0, Math.min(1, 0.35 + z * 1.4)); s.lamp(x + 9.5 * c, -3.2, 7.5, 0.95 * q, [1, 0.86, 0.52]); s.lamp(x + 17 * c, -2.6, 8, 0.95 * q, [1, 0.88, 0.58]); s.lamp(x, y, 5, 0.5 * on * s.k(0, 0.4), [1, 0.82, 0.48]); }
      blaest(s, 0.07); if (s.live && t > 6.3) s.pose('staa');
      s.lyd(1.9, 'svup', 0.5); s.lyd(4.0, 'svup', 0.5); s.lyd(5.3, 'suk', 0.7); s.lyd(6.4, 'sluk', 0.8);
    } },
    { side: 2, x: ST[1]!, sif: { x: 19.0, pose: 'staa' }, nat: { x: 17.3, pose: 'sid' }, dur: 6, play: (s) => {
      const { w } = sea_(s, 2), off = [4.95, 2.2, 1.0]; if (s.sif.x >= 14) slag(s, 'sproejt2', 29.2, -1.1, 0.7, 6.1, 3.4, -6.6, smooth(14, 18, s.sif.x) * (1 - smooth(31, 36, s.sif.x)));
      P.forEach(([x], i) => { const q = s.p(`pael${i}`), g = s.p(`skin${i}`), a = off[i]!, u = clamp((s.t - a) / 0.6, 0, 1), k = (1 - u) * (1 - 0.7 * Math.sin(u * 4.7) ** 2), flame = k * (0.94 + 0.06 * Math.sin(s.now * 9 + i * 2)); q.x = x; q.y = py(x); q.joint('lys').a = k; const y = py(x) - P[i]![1] - 0.45; g.x = x; g.y = y; g.order = -4; g.alpha = flame * 0.85; if (Math.abs(s.sif.x - 21) < 15) s.lamp(x, y, 4.6, 0.9 * flame, [1, 0.8, 0.45]); s.lyd(a, 'sluk', 0.8); });
      // Out of the water, up over the last lamp; it waits a moment; and shuts about it.
      const arm_ = s.p('lampearm'), X = (dx: number, y: number): Pt => [24 + dx, y], root = X(3.3, 0.9), up = along(arm_, [root, X(3.5, -1.8), X(3.1, -4.6), X(2.1, -7.2), X(0.7, -8.7), X(-0.9, -8.6), X(-1.7, -7.6)], 0.16), shut = along(arm_, [root, X(3.5, -1.6), X(3.1, -4.0), X(2.0, -6.3), X(0.6, -7.35), X(-0.5, -6.9), X(-0.72, -5.8), X(-0.1, -5.05), X(0.8, -5.2), X(1.05, -5.9), X(0.6, -6.35)], 0.55), rise_ = smooth(2.7, 4.3, s.t), snap = s.k(4.6, 4.95, 'lige');
      arm_.shown = s.t > 2.7 && s.sif.x < 50; if (arm_.shown) lay(arm_, root[0], root[1] + 11.5 * (1 - rise_), between(up, shut, snap, 0.25), s.now, 0.03 * (1 - 0.6 * snap));
      blaest(s, lerp(0.07, 0.03, w)); if (!s.live) return; if (s.t > 1.1) s.pose('op'); if (s.t > 3.5) { s.pose('bange'); s.kat('hvaes'); } s.lyd(3.25, 'plask'); s.lyd(3.7, 'kravl'); s.lyd(4.68, 'svip'); s.lyd(4.9, 'glas', 0.7); s.burst({ kind: 'regn', at: 3.2, x: 26, y: -0.9, n: 40, force: 8, up: 1, life: 1.2, size: 0.32, colors: [FOAM, '#A9CFC8'] }); s.burst({ kind: 'gnist', at: 4.92, x: 24.4, y: -5.8, n: 12, force: 2.4, up: 0.3, life: 0.9 }); s.ryst(4.88, 0.1, 0.3);
    } },
    { side: 3, x: ST[2]!, sif: { x: 43.0, pose: 'staa' }, nat: { x: 41.3 }, dur: 6.6, play: (s) => {
      const h = sea_(s, 3); blaest(s, 0.03); if (s.t > 3.2) { s.pose('op'); } if (s.t > 4.6) s.pose('bange'); s.lyd(0.4, 'plask', 0.6); s.lyd(2.5, 'brum'); s.lyd(3.4, 'plask'); s.ryst(3.4, 0.05, 0.7);
      if (s.live && s.t > 0) for (let i = 0; i < 3; i++) s.burst({ kind: 'regn', at: 3.2 + i * 0.4, x: h.c - 1.5 + i * 4.6, y: -1.7, n: 30, force: 6, up: 1, life: 1.3, size: 0.3, seed: i + 2, colors: [FOAM, '#A9CFC8'] });
    } },
    { side: 4, x: ST[3]!, sif: { x: 66.9, pose: 'staa' }, nat: { x: 65.1, pose: 'snig' }, dur: 7.7, play: (s) => {
      sea_(s, 4); blaest(s, 0.03); if (s.t > 0.6) { s.pose('op'); s.kat('hvaes'); } if (s.t > 5.3) s.pose('bange'); s.lyd(0.8, 'plask'); s.lyd(1.2, 'kravl'); s.lyd(2.7, 'brum'); s.lyd(5.3, 'dunk'); s.ryst(0.6, 0.06, 1.6); s.lantern = { k: 1, r: 1.05 };
      for (let i = 0; i < 4; i++) s.burst({ kind: 'regn', at: 0.8 + i * 0.25, x: 68 + i * 3.6, y: -1.2, n: 20, force: 6, up: 1, life: 1.1, size: 0.3, seed: i + 7, colors: [FOAM, '#A9CFC8'] });
    } },
    { side: 5, x: ST[4]!, zoom: 0.88, y: -0.6, sif: { x: 96.5, flip: -1 }, nat: { x: 98.6, flip: -1 }, dur: 6.6, play: (s) => {
      const t = s.t, a = 0.55 * Math.sin((t - 0.6) * 2.7) * s.puls(0.5, 0.9, 3.1, 3.6), up = s.puls(0.2, 0.8, 3.55, 3.75), go = s.k(3.6, 5.3), lx = 96.5 - 1.5 - 1.5 * a, ly = lerp(-2.4, -5.6 + 0.8 * Math.abs(a), up), h = sea_(s, 5, [0, 0]), ex = h.c + h.dyb[0] + EYE.x * h.dyb[2], ey = h.dyb[1] + EYE.y * h.dyb[2];
      const w = h.w, tx = lerp(lx, 102.5, go); moveDyb(s.p('dyb'), { aaben: h.dyb[3], now: s.now, se: [lerp(-0.95, clamp(1.05 * (tx - ex) / 7 - 0.55 * a, -1, 1), w), lerp(0.62, clamp((ly - ey) / 4, -1, 1), w)], foss: h.dyb[6], pupil: lerp(1, 1.15, w) + 0.3 * up });
      // The arm: it stands still, it bends over her, it strikes where the lantern was.
      const q = s.p('arm0'), X = (dx: number, y: number): Pt => [h.c + dx, y], R = X(-2.6, 0.9), rest = along(q, [R, X(-2.7, -1.8), X(-2.2, -4.2), X(-2.7, -6.8), X(-2.0, -9.2)], 0.1);
      // On her way here it comes to rest, from how it lay at the station before.
      if (w < 1) { let v = 0; const lie = rest.map((_, i) => (v += q.joint(`a${i + 1}`).r)); lay(q, q.x, q.y, lie.map((v, i) => lerp(v, rest[i]!, smooth(0, 1, w))), s.now, 0.045 * w); }
      else { const over = along(q, [R, X(-2.9, -2.2), X(-2.5, -5.0), X(-1.7, -7.4), X(-0.3, -9.0), X(1.3, -8.9), X(2.0, -7.8)], 0.3), bite = along(q, [R, X(-3.0, -1.6), X(-3.0, -4.0), X(-2.4, -4.7), X(-1.4, -5.5), X(-0.35, -4.9), X(0.05, -3.6), X(-0.35, -2.5), X(-1.2, -2.3), X(-1.6, -3.0)], 0.5), fald = along(q, [R, X(-2.5, -1.4), X(-1.5, -2.7), X(-0.1, -2.5), X(1.1, -1.3), X(2.2, -0.7), X(3.2, -0.8)], -0.42);
        let v = between(rest, over, s.k(1.5, 3.1), 0.45); v = between(v, bite, s.k(3.3, 3.58, 'lige'), 0.1); v = between(v, fald, s.k(3.85, 4.5, 'lige'), 0.3); lay(q, R[0], R[1], v, s.now, 0.045); q.order = -3; }
      const n = s.p('naer'); n.x = 102.9; n.y = top(102.9) + 0.06; n.shown = s.sif.x > 76; n.joint('doer').sx = 1 - 0.84 * s.k(4.3, 4.9, 'ud');
      blaest(s, lerp(0.03, 0, w), 1 - smooth(0.02, 0.25, w)); if (!s.live) return; // running and turned away, the scarf minds itself
      if (t >= 0.2 && t < 3.6) { s.pose('loeft'); s.after.push(() => { s.sif.joint('arm').r += a; s.sif.joint('lygte').r -= a; }); }
      if (t >= 3.3) { s.nat.flip = 1; s.nat.x = lerp(98.6, 103.1, s.k(3.3, 4.9)); s.nat.y = top(s.nat.x); } if (t >= 3.6) { s.sif.flip = t > 5.7 ? -1 : 1; s.sif.x = lerp(96.5, 101.55, go); s.sif.y = top(s.sif.x); }
      if (t > 1) s.kat(t < 3.3 ? 'hvaes' : 'staa'); s.lyd(0.9, 'brum', 0.7); s.lyd(1.6, 'kravl', 0.6); s.lyd(3.38, 'svip'); s.lyd(3.6, 'bid', 0.7); s.lyd(3.8, 'skridt'); s.lyd(4.3, 'plask'); s.lyd(4.5, 'knirk'); s.ryst(3.58, 0.14, 0.35); s.ryst(4.35, 0.08, 0.4);
      s.burst({ kind: 'regn', at: 3.58, x: h.c - 0.6, y: -3.2, n: 18, force: 4.5, up: 0.2, life: 0.7, size: 0.26, colors: [FOAM, '#A9CFC8'] }); s.burst({ kind: 'regn', at: 4.32, x: h.c + 1.4, y: -0.7, n: 40, force: 8, up: 1, life: 1.1, size: 0.32, colors: [FOAM, '#A9CFC8'] });
    } },
  ],
};
export default set;

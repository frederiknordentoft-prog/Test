// Story 5, the top of the lighthouse: a round room of glass about one great lamp, and the gallery outside it. Almost black, and then all the light there is.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { along, armDef, between, DYB, EYE, lay, moveDyb } from '../cast/dyb';
import { moveSael, SAEL, SAELUNGE } from '../cast/sael';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { foliage } from '../paper/forest';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { peaks } from '../paper/reef';
import { rock } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';
import { clouds, kamera, storm, STRAALE, swell } from './5a';

const ST = [0, 24, 48, 72, 96], OUT = 61, HOR = -5.4;
const ground: Profile = [[-30, 0], [126, 0]];
const SOFT: Shade = { dx: 0.1, dy: 0.18, soft: 0.5, alpha: 0.4 }, BRASS = ['#E2C07A', '#7A5A34'] as const, IRON = ['#55787C', '#142B38'] as const;
const oval = (w: number, h: number, n = 18, x0 = 0, y0 = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => [x0 + Math.cos(i / n * 6.2832) * w, y0 + Math.sin(i / n * 6.2832) * h]);

const deepSea = (par: number, seed: number, o: Parameters<typeof swell>[4]) => { const l = new LayerBuilder(0.25); swell(l, rng(seed), -14, 96 * par + 14, o); return l; };
/** What one sees from the gallery: first the sea, straight down and very blue, then the coast, and all the land she has walked through. */
function view(): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(44), coast = 85;
  for (const [y, amp, len, a, b, v] of [[HOR, 0.07, 1.5, '#7FB6C4', '#4C8FB4', '#BFE0DC'], [-4.7, 0.13, 2.2, '#4E97BC', '#2F74A4', '#A9D6D8'], [-3.7, 0.2, 3.1, '#3884B0', '#1F5E92', '#8FC8D2'], [-2.3, 0.3, 4.2, '#2A72A4', '#164C80', '#8AC4D0'], [-0.4, 0.42, 5.6, '#1F6296', '#0F3B6C', '#7FB8CC'], [1.8, 0.5, 7, '#184F82', '#0A2A54', '#6FA8C4']] as const) swell(l, r, OUT, coast + 5, { y, amp, len, top: a, low: b, vein: v, foam: 0.6, deep: 8, drift: 0, line: 0.25 });
  // The land. Row behind row, each in its own colour: it comes alive where the beam goes.
  const edge = (y: number, a: number, f: number, o: number) => (x: number) => y + a * Math.sin(x * f + o) + a * 0.5 * Math.sin(x * f * 2.3 + o * 2), hill = (x0: number, x1: number, top: (x: number) => number, a: string, b: string, deep: number, head = 1.2) => { const p: Pt[] = [[x0, 9, 1]]; for (let x = x0; x <= x1; x += 0.8) p.push([x, top(x) + (x < x0 + head * 3 ? 6 * (1 - smooth(x0 - 0.1, x0 + head * 3, x)) ** 2.2 : 0), x === x0 ? 1 : undefined]); p.push([x1, 9, 1]); l.sheet(p, { paint: (x, y) => mix3(hex(a), hex(b), clamp((y - top(x)) / deep, 0, 1)), shade: SOFT, step: 0.3, fill: 0.9, depth: 0.55, line: 0.4, hatch: Hatch.slope, follow: top }); };
  const h0 = edge(-7.5, 0.35, 0.42, 1), h1 = edge(-4.5, 0.25, 0.42, 2), h2 = edge(-3.2, 0.3, 0.37, 0.4), h3 = edge(-1.5, 0.3, 0.3, 3), h4 = edge(0.7, 0.3, 0.33, 1);
  hill(coast + 1, 126, h0, '#3F6674', '#23465C', 2.4); hill(coast + 1, 126, edge(-5.5, 0.25, 0.6, 4), '#345C66', '#234A52', 1.6); 
  // The mountain. Nothing in it has any colour, and never gets any.
  peaks(l, rng(5), 95.5, 113, -3.0, [[102.0, -9.1, 6.0], [107.4, -6.2, 3.4], [97.9, -4.9, 2.0], [111.0, -5.4, 3.0]], { lit: '#8B8E95', mid: '#565963', dark: '#272A33', air: '#4A4D56' }, { sun: -1 });
  hill(coast + 1.6, 126, h1, '#C2693A', '#7E3B34', 1.6);
  const tree = (x: number, y: number, s: number, c: readonly string[]) => { l.strip([[x, y + 0.1], [x + 0.03, y - s * 0.7]], () => 0.05 * s + 0.01, { paint: '#4A3038', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); foliage(l, r, x, y - s * 0.95, s * 0.5, s * 0.55, 0.17 * s + 0.05, c[Math.floor(r() * c.length)]!, { shade: { dx: 0.03, dy: 0.06, soft: 0.1, alpha: 0.35 }, line: 0.3, crude: true }); };
  const RUST = ['#D5662F', '#B9472B', '#E58B3C', '#9E3A2C', '#C9552C'];
  for (let x = coast + 3; x < 100; x += 0.55 + 0.2 * r()) tree(x, h1(x) + 0.05, 0.8 + 0.25 * r(), RUST); for (let x = coast + 3.3; x < 98.5; x += 0.62 + 0.25 * r()) tree(x, h1(x) + 0.75, 1.0 + 0.3 * r(), RUST);
  hill(coast + 0.4, 126, h2, '#7FA04E', '#3F6A48', 1.8);
  for (let i = 0; i < 24; i++) { const x = 94 + 11 * r(), y = h2(x) + 0.25 + 1.1 * r(), w = 0.3 + 0.9 * r(); l.sheet(oval(w, w * 0.13, 8, x, y), { paint: i % 3 ? '#2F5D5C' : '#CFE2C0', shade: null, step: 0.2, depth: 0.1, line: 0.2 }); } // the bog and its pools
  for (let i = 0; i < 34; i++) { const x = 93.5 + 12 * r(), y = h2(x) + 0.1 + 1.3 * r(), h = 0.25 + 0.3 * r(); for (const d of [-0.08, 0, 0.09]) l.strip([[x + d, y], [x + d * 2, y - h]], (t) => 0.025 * (1.1 - t), { paint: i % 2 ? '#A8BF62' : '#557F48', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  for (let x = coast + 3; x < 92.5; x += 0.8 + 0.3 * r()) tree(x, h2(x) + 0.2, 1.3 + 0.35 * r(), RUST);
  { const k = 1.35, x = 98.3, y = h2(98.3) + 0.75, a: Pt[] = [[x - 0.72 * k, y, 1], [x - 0.72 * k, y - 0.85 * k, 1], [x + 0.72 * k, y - 0.85 * k, 1], [x + 0.72 * k, y, 1]]; l.sheet(a, { paint: (u) => mix3(hex('#FFD75E'), hex('#D99A2E'), smooth(-0.2, 0.8, u - x)), shade: SOFT, step: 0.14, line: 0.8 }); l.sheet([[x - 0.95 * k, y - 0.78 * k, 1], [x - 0.55 * k, y - 1.5 * k, 1], [x + 0.55 * k, y - 1.5 * k, 1], [x + 0.95 * k, y - 0.78 * k, 1]], { paint: wash('#8E4A3A', '#5E2E32', y - 1.5 * k, y - 0.8), shade: { dx: 0.02, dy: 0.08, soft: 0.1, alpha: 0.4 }, step: 0.14, line: 0.8 }); l.sheet([[x + 0.22 * k, y - 1.35 * k, 1], [x + 0.22 * k, y - 1.85 * k, 1], [x + 0.42 * k, y - 1.85 * k, 1], [x + 0.42 * k, y - 1.35 * k, 1]], { paint: '#7A3E36', shade: null, step: 0.1, line: 0.6 }); for (const q of [-0.45, 0.42]) l.sheet([[x + q - 0.13 * k, y - 0.25 * k, 1], [x + q - 0.13 * k, y - 0.6 * k, 1], [x + q + 0.13 * k, y - 0.6 * k, 1], [x + q + 0.13 * k, y - 0.25 * k, 1]], { paint: '#33465A', shade: null, step: 0.1, line: 0.5 }); l.sheet([[x - 0.16 * k, y, 1], [x - 0.16 * k, y - 0.55 * k, 1], [x + 0.12 * k, y - 0.55 * k, 1], [x + 0.12 * k, y, 1]], { paint: '#5A3A2C', shade: null, step: 0.1, line: 0.5 }); }
  hill(coast + 0.1, 126, h3, '#A9AE86', '#54705E', 2.2); hill(coast - 0.6, 126, h4, '#7F9A84', '#2C4E56', 2.6);
  for (let x = coast + 1.5; x < 110; x += 1.1 + 1.6 * r()) { const y = h3(x) + 0.6 + 0.9 * r(); foliage(l, r, x, y, 0.45 + 0.3 * r(), 0.28, 0.12, r() < 0.5 ? '#6E8E56' : '#8E9E5C', { shade: null, line: 0.3, crude: true }); }
  for (const [x, y, w] of [[coast + 0.3, 1.9, 1.0], [coast - 0.9, 2.5, 0.8], [coast + 1.6, 0.9, 0.7], [coast - 1.8, 2.9, 0.5]] as const) rock(l, r, x, y, w, w * 0.7, [['#9DB4B4', '#3F6078']]);
  for (let i = 0; i < 9; i++) l.sheet(oval(0.5 + 0.5 * r(), 0.07, 8, coast - 0.6 + 1.6 * (r() - 0.5), -4.3 + i * 0.75), { paint: '#F2F7EA', mat: Mat.torn, shade: null, step: 0.2, depth: 0.55 });
  return l;
}
const POSTS = [-19, -13, -7.4, -2.4, 4.6, 11, 17, 25.6, 31.6, 37.4, 43.4, 49.6, 56.8, OUT];
/** The glass room itself: floor, low wall, iron and panes, the roof; and outside, the gallery. */
function house(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(15), I = [hex(IRON[0]), hex(IRON[1])] as const, iron = (y0: number, y1: number) => wash(IRON[0], IRON[1], y0, y1);
  // Shine and rain on the panes.
  for (let i = 0; i + 1 < POSTS.length; i++) { const a = POSTS[i]!, b = POSTS[i + 1]!, w = b - a; for (const q of [0.03, 0.07, 0.8]) l.strip([[a + w * q, -2.6], [a + w * (q + 0.05), -4.2], [a + w * (q + 0.1), -6 - r()]], (t) => (q === 0.07 ? 0.02 : 0.05) * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#9CC4C4', mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); for (let k = 0; k < 9; k++) { const x = a + w * r(), y = -9 + 6.5 * r(), h = 0.3 + 0.9 * r(); l.strip([[x, y], [x + 0.04 * (r() - 0.5), y + h * 0.5], [x + 0.03, y + h]], (t) => 0.014 + 0.03 * t ** 3, { paint: k % 2 ? '#CFE8E0' : '#7FB0B4', mat: Mat.sheet, line: 0, shade: null, step: 0.25 }); } }
  // Roof: iron ribs towards the middle, planks between them.
  l.sheet([[-30, -24, 1], [OUT + 1.2, -24, 1], [OUT + 1.2, -9.3, 1], [-30, -9.3, 1]], { paint: wash('#0C1C2B', '#2B4C58', -14, -9.3), shade: { dx: 0, dy: 0.3, soft: 0.6, alpha: 0.5 }, step: 0.8, fill: 2, depth: 0.55, line: 0.6, hatch: Hatch.fall });
  for (let x = -30; x < OUT; x += 1.45) l.strip([[x, -9.4], [x + 0.02, -12], [x, -17]], () => 0.022, { paint: '#0C1B28', mat: Mat.sheet, line: 0, shade: null, step: 1 });
  cut(l, [[-30, -9.75, 1], [OUT + 1, -9.75, 1], [OUT + 1, -9.05, 1], [-30, -9.05, 1]], { paint: iron(-9.8, -9.0), step: 0.5, fill: 0.5 }, 0.035); for (let x = -29; x < OUT; x += 0.8) l.sheet(oval(0.07, 0.07, 6, x, -9.4), { paint: '#8FB0AC', shade: null, step: 0.08, depth: 0, line: 0.3 });
  // Low wall of boards under the panes, with a brass rail.
  l.sheet([[-30, -2.15, 1], [OUT + 0.4, -2.15, 1], [OUT + 0.4, 0.1, 1], [-30, 0.1, 1]], { paint: (x, y) => mix3(hex('#5E8A84'), hex('#1F3F4A'), clamp((y + 2.1) / 2.2 + 0.1 * Math.sin(x * 2.2), 0, 1)), shade: SOFT, step: 0.5, fill: 0.9, depth: 0.55, line: 0.5, hatch: Hatch.fall });
  for (let x = -29.5; x < OUT; x += 0.86) l.strip([[x, -2.0], [x + 0.02, -1], [x, 0]], () => 0.022, { paint: '#17323D', mat: Mat.sheet, line: 0, shade: null, step: 0.6 });
  cut(l, [[-30, -2.35, 1], [OUT + 0.5, -2.35, 1], [OUT + 0.5, -2.05, 1], [-30, -2.05, 1]], { paint: wash('#C9B277', '#6A5A3C', -2.35, -2.05), step: 0.5 }, 0.03);
  for (const x of POSTS) { const w = x === OUT ? 0.34 : 0.17; cut(l, [[x - w, -9.1, 1], [x + w, -9.1, 1], [x + w, -2.3, 1], [x - w, -2.3, 1]], { paint: (u) => mix3(I[0], I[1], smooth(-w, w, u - x)), step: 0.3 }, 0.035); for (const d of [-1, 1]) if (x !== OUT || d < 0) l.sheet([[x + d * w, -9.1, 1], [x + d * (w + 0.7), -9.1, 1], [x + d * (w + 0.15), -8.7], [x + d * w, -8.3, 1]], { paint: IRON[1], shade: null, step: 0.14, depth: 0.1, line: 0.5 }); }
  // Floor of iron plates, all the way out on the gallery; out there it is only a shelf in the air.
  l.sheet([[-30, 0, 1], [OUT, 0, 1], [OUT, 14, 1], [-30, 14, 1]], { paint: (x, y) => mix3(mix3(hex('#9DB7AA'), hex('#3E636A'), clamp(y / 1.1, 0, 1)), hex('#0D1F2E'), smooth(0.9, 3, y + 0.15 * Math.sin(x))), shade: { dx: 0, dy: -0.06, soft: 0.3, alpha: 0.3 }, step: 0.5, fill: 1, depth: 0.55, line: INK });
  l.sheet([[-30, 1.25, 1], [OUT, 1.25, 1], [OUT, 14, 1], [-30, 14, 1]], { paint: wash('#2E4F59', '#0B1A28', 1.25, 3.4), shade: { dx: 0, dy: -0.12, soft: 0.4, alpha: 0.4 }, step: 0.8, fill: 1.5, depth: 0.55, line: 0.6 });
  for (let x = -29; x < OUT; x += 2.3) { l.strip([[x, 0.05], [x - 0.3, 0.6], [x - 0.6, 1.2]], () => 0.025, { paint: '#23434D', mat: Mat.sheet, line: 0, shade: null, step: 0.4 }); for (const d of [0.25, 2.0]) l.sheet(oval(0.07, 0.04, 6, x + d, 0.3), { paint: '#C9D8C6', shade: null, step: 0.08, depth: 0, line: 0.2 }); }
  cut(l, [[OUT, 0, 1], [126, 0, 1], [126, 0.55, 1], [OUT, 0.55, 1]], { paint: wash('#A9C0B2', '#33555E', 0, 0.55), step: 0.5, line: INK }, 0.035); for (let x = OUT + 1; x < 126; x += 1.5) { l.strip([[x, 0.04], [x, 0.5]], () => 0.022, { paint: '#23434D', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); }
  for (let x = OUT + 2.5; x < 126; x += 5.2) cut(l, [[x - 0.14, 0.55, 1], [x + 0.14, 0.55, 1], [x + 0.14, 1.2], [x - 0.3, 2.3], [x - 1.5, 3.3, 1], [x - 1.7, 3.1, 1], [x - 0.55, 2.0], [x - 0.14, 1.1]], { paint: iron(0.5, 3.2), step: 0.16, shade: null }, 0.035);
  for (let x = OUT + 1.6; x < 126; x += 1.3) { const big = Math.round((x - OUT - 1.6) / 1.3) % 4 === 0; l.strip([[x, 0], [x, -1], [x, -2.05]], () => (big ? 0.075 : 0.028), { paint: big ? '#31525C' : '#4A6C74', mat: Mat.sheet, line: 0.3, shade: null, step: 0.4 }); if (big) l.sheet(oval(0.15, 0.15, 9, x, -2.28), { paint: '#8FAFA8', shade: null, step: 0.08, depth: 0.1, line: 0.5 }); }
  for (const [y, w] of [[-2.08, 0.085], [-1.05, 0.04]] as const) l.strip([[OUT, y], [90, y], [126, y]], () => w, { paint: y < -2 ? '#9DBBB0' : '#4A6C74', mat: Mat.sheet, line: 0.5, shade: { dx: 0.02, dy: 0.08, soft: 0.1, alpha: 0.35 }, step: 1 });
  // At the far end one looks in at the lamp from outside: the last of the glass room.
  const g = 96 - 8.4; cut(l, [[g - 3, -2.2, 1], [g + 3.9, -2.2, 1], [g + 3.9, 0.05, 1], [g - 3, 0.05, 1]], { paint: wash('#6C958C', '#2A4D57', -2.2, 0), step: 0.3, fill: 0.6 }, 0.035); cut(l, [[g - 3, -2.4, 1], [g + 4.0, -2.4, 1], [g + 4.0, -2.12, 1], [g - 3, -2.12, 1]], { paint: wash('#C9B277', '#6A5A3C', -2.4, -2.1), step: 0.3 }, 0.03); for (let x = g - 2.6; x < g + 3.7; x += 0.86) l.strip([[x, -2.1], [x, 0]], () => 0.022, { paint: '#1D3B46', mat: Mat.sheet, line: 0, shade: null, step: 0.6 });
  return l;
}
const tag: PuppetDef = { free: 0.2, parts: [{ name: 'tag', at: [0, 0], draw: (l) => { const g = 96 - 8.4; cut(l, [[g - 4, -9.0, 1], [g + 4.5, -9.0, 1], [g + 3.6, -10.2], [g + 1.5, -11.6], [g - 1, -12.6], [g - 4, -13, 1]], { paint: (x, y) => mix3(hex('#4B8A7C'), hex('#15323E'), clamp((x - g) / 5 + (y + 10) * 0.16 + 0.3, 0, 1)), step: 0.3, fill: 0.7, shade: null }, 0.05); cut(l, [[g - 4, -9.15, 1], [g + 4.7, -9.15, 1], [g + 4.6, -8.7, 1], [g - 4, -8.7, 1]], { paint: wash(IRON[0], IRON[1], -9.1, -8.7), step: 0.3, shade: null }, 0.04); cut(l, [[g + 3.55, -8.8, 1], [g + 3.85, -8.8, 1], [g + 3.85, -2.3, 1], [g + 3.55, -2.3, 1]], { paint: wash(IRON[0], IRON[1], -9, -2), step: 0.3, shade: null }, 0.035); } }] };

/** The great lamp, 7.9 tern high: a beehive of cut glass on an iron foot. */
const half = (y: number) => 1.95 * Math.sqrt(Math.max(0, 1 - ((y + 4.9) / 3.4) ** 2)) + 0.12, hive = (k: number, y0 = -7.35, y1 = -2.45): Pt[] => { const a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= 8; i++) { const y = lerp(y0, y1, i / 8), c = i === 0 || i === 8 ? 1 : undefined; a.push([-half(y) * k, y, c as 1 | undefined]); b.unshift([half(y) * k, y, c as 1 | undefined]); } return [...a, ...b]; };
const SKIVER = 12;
const LAMPE: PuppetDef = { free: 0.2, shadow: 2.2, parts: [
  { name: 'fod', at: [0, 0], draw: (l) => {
    cut(l, [[-1.7, 0.02, 1], [-1.6, -0.3, 1], [-0.75, -0.5], [-0.5, -1.1], [-0.55, -1.6], [-1.3, -1.95], [-1.45, -2.3, 1], [1.45, -2.3, 1], [1.3, -1.95], [0.55, -1.6], [0.5, -1.1], [0.75, -0.5], [1.6, -0.3, 1], [1.7, 0.02, 1]], { paint: (x, y) => mix3(hex('#6E8F8E'), hex('#142C39'), clamp(0.35 + x * 0.32 + (y + 1) * 0.1, 0, 1)), step: 0.12, fill: 0.3 }, 0.045);
    const c: Pt[] = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, q = i % 4 < 2 ? 0.62 : 0.5; c.push([0.95 + Math.cos(a) * q, -1.12 + Math.sin(a) * q, 1]); } cut(l, c, { paint: wash(...BRASS, -1.7, -0.5), step: 0.1 }, 0.03); ink(l, oval(0.3, 0.3, 12, 0.95, -1.12), 0.025); ink(l, oval(0.08, 0.08, 8, 0.95, -1.12), 0.04);
  } },
  { name: 'glas', at: [0, 0], draw: (l) => cut(l, hive(1), { paint: (x, y) => mix3(mix3(hex('#2F6068'), hex('#12303F'), smooth(0, 1.6, Math.hypot(x, (y + 4.9) * 0.62))), hex('#7FB4AE'), 0.5 * smooth(0.72, 1, Math.abs(x) / half(y))), step: 0.14, fill: 0.3 }, 0.045) },
  // The light in it, in twelve slices that each fit the glass where they stand, so it can rise and sink like a liquid.
  ...Array.from({ length: SKIVER }, (_, i): PartDef => { const y1 = -2.5 - i * 4.7 / SKIVER, y0 = y1 - 4.7 / SKIVER - (i < SKIVER - 1 ? 0.09 : 0); return { name: `guld${i}`, at: [0, y1], free: 1, draw: (l) => { const c = (y: number) => mix3(hex('#FFF3B8'), hex('#F2A53A'), smooth(-4.4, 0, y)); l.sheet([[-half(y0) * 0.94, y0 - y1, 1], [half(y0) * 0.94, y0 - y1, 1], [half(y1) * 0.94, 0, 1], [-half(y1) * 0.94, 0, 1]], { paint: (_x, y) => c(y + y1 + 2.5), mat: Mat.ink, shade: null, step: 0.25, fill: 0.6, line: 0 }); } }; }),
  { name: 'skin', at: [0, 0], free: 1, draw: (l) => { l.sheet(hive(0.97), { paint: (x, y) => mix3(hex('#FFFFF0'), hex('#FFD777'), smooth(0.3, 2, Math.hypot(x, (y + 4.9) * 0.7))), mat: Mat.ink, shade: null, step: 0.16, fill: 0.4, line: 0 }); l.glow(0, -4.9, 6.5, 6, '#FFDB90'); } },
  // Rings of cut glass above and below, a bright edge and a dark one each.
  { name: 'ringe', at: [0, 0], draw: (l) => { for (let i = 0; i < 11; i++) { const y = -7.05 + i * 0.43; if (y > -5.9 && y < -3.75) continue; const w = half(y) * 0.97, bow = (y + 4.9) * 0.075; l.strip([[-w, y], [-w * 0.5, y + bow], [0, y + bow * 1.3], [w * 0.5, y + bow], [w, y]], () => 0.085, { paint: (x) => mix3(hex('#DDF1E4'), hex('#5B969A'), smooth(-0.5, 0.9, x / w)), mat: Mat.sheet, line: 0.6, shade: { dx: 0, dy: 0.09, soft: 0.08, alpha: 0.5 }, step: 0.25 }); ink(l, [[-w, y + 0.13], [0, y + 0.13 + bow * 1.3], [w, y + 0.13]], 0.016, { open: true }); } } },
  // The round eyes of the lens, four of them, a quarter of a turn apart.
  ...[0, 1, 2, 3].map((i): PartDef => ({ name: `linse${i}`, at: [0, -4.85], draw: (l) => { for (const [q, w] of [[1.02, 0.1], [0.76, 0.075], [0.52, 0.06], [0.28, 0.05]] as const) { const c = oval(q * 0.98, q * 1.04, 18); l.strip([...c, c[0]!, c[1]!], () => w, { paint: (x, y) => mix3(hex('#E9F8EC'), hex('#4F8C92'), smooth(-0.9, 0.9, (x + y) / q * 0.7)), mat: Mat.sheet, line: 0.7, shade: { dx: 0.03, dy: 0.06, soft: 0.08, alpha: 0.5 }, step: 0.13 }); } } })),
  { name: 'stel', at: [0, 0], draw: (l) => {
    cut(l, [[-1.55, -2.6, 1], [1.55, -2.6, 1], [1.6, -2.2, 1], [-1.6, -2.2, 1]], { paint: wash(...BRASS, -2.6, -2.2), step: 0.16 }, 0.04);
    cut(l, [[-1.4, -7.15, 1], [1.4, -7.15, 1], [1.15, -7.45], [0.55, -7.75], [0.3, -8.1], [0, -8.2], [-0.3, -8.1], [-0.55, -7.75], [-1.15, -7.45]], { paint: (x, y) => mix3(hex(BRASS[0]), hex(BRASS[1]), clamp(0.3 + x * 0.35 + (y + 7.6) * 0.5, 0, 1)), step: 0.12 }, 0.04);
    for (const d of [-1, 1]) { const p: Pt[] = []; for (let i = 0; i <= 6; i++) { const y = lerp(-7.2, -2.55, i / 6); p.push([d * half(y), y]); } l.strip(p, () => 0.1, { paint: d < 0 ? BRASS[0] : BRASS[1], mat: Mat.sheet, line: 0.5, shade: null, step: 0.2 }); ink(l, p.map(([x, y]): Pt => [x + d * 0.1, y]), 0.03, { open: true, taper: false }); }
  } },
  { name: 'tragt', at: [0, 0], draw: (l) => { l.strip([[-1.3, -2.42], [-2.1, -2.36], [-2.35, -2.6]], () => 0.11, { paint: BRASS[1], mat: Mat.sheet, line: 0.5, shade: null, step: 0.15 }); cut(l, [[-2.95, -3.15, 1], [-1.75, -3.15, 1], [-2.18, -2.68], [-2.24, -2.45, 1], [-2.46, -2.45, 1], [-2.52, -2.68]], { paint: (x) => mix3(hex(BRASS[0]), hex(BRASS[1]), smooth(-2.7, -1.95, x)), step: 0.1 }, 0.035); ink(l, [[-2.95, -3.15], [-2.35, -3.08], [-1.75, -3.15]], 0.03, { open: true }); } },
  { name: 'greb', at: [0, 0], draw: (l) => { ink(l, [[-1.5, -2.4], [-2.0, -2.5], [-2.1, -2.9], [-2.1, -3.2]], 0.07, { open: true, paint: '#3A4A4C', taper: false }); } },
] };
/** turn: how far round the lens has been pushed, in radians. guld: how full it is, 0..1. */
function moveLampe(p: Puppet, s: { turn?: number; guld?: number; guldA?: number; skin?: number; now: number }) {
  const j = (n: string) => p.joint(n), th = s.turn ?? 0; for (let i = 0; i < 4; i++) { const a = th + i * Math.PI / 2 - 0.35, c = Math.cos(a), q = j(`linse${i}`); q.x = 1.62 * Math.sin(a); q.sx = Math.max(0.04, c); q.a = smooth(0.02, 0.2, c); }
  for (let i = 0; i < SKIVER; i++) { const k = clamp((s.guld ?? 0) * SKIVER - i, 0, 1), q = j(`guld${i}`); q.sy = Math.max(0.01, k); q.a = k > 0 ? s.guldA ?? 1 : 0; } j('skin').a = s.skin ?? 0;
}
/** What glows inside it: a dot, and then a flame. It lies over the dark. */
const gloed: PuppetDef = { colour: true, free: 1, parts: [
  { name: 'prik', at: [0, -4.9], free: 1, draw: (l) => { l.glow(0, 0, 0.9, 0.9, '#FF9A3A'); l.sheet(oval(0.085, 0.085, 8), { paint: '#FFD070', mat: Mat.ink, shade: null, step: 0.05, depth: 0 }); } },
  { name: 'flamme', at: [0, -4.45], free: 1, draw: (l) => { l.glow(0, -0.6, 2.6, 2.6, '#FFAE4A'); l.sheet([[0, -1.55, 1], [0.32, -0.8], [0.4, -0.25], [0.2, 0.1], [0, 0.16], [-0.2, 0.1], [-0.4, -0.25], [-0.28, -0.85]], { paint: (x, y) => mix3(hex('#FFF9DC'), hex('#FF9C2E'), smooth(0.1, 0.75, Math.hypot(x * 1.8, y + 0.3))), mat: Mat.ink, shade: null, step: 0.07, fill: 0.1, line: 0 }); } },
] };
/** The light as it runs: a string of short pieces that `flyd` lays along its fall. */
const LED = 22, gold: PuppetDef = { colour: true, free: 1, parts: [
  ...Array.from({ length: LED }, (_, i): PartDef => ({ name: `s${i}`, at: [0, 0], draw: (l) => { if (i % 3 === 0) l.glow(0.5, 0, 0.75, 0.62, '#FFB54A'); } })),
  ...Array.from({ length: LED }, (_, i): PartDef => ({ name: `g${i}`, at: [0, 0], draw: (l) => l.strip([[-0.12, 0], [0.5, 0], [1.12, 0]], () => 0.085, { paint: '#FFB640', mat: Mat.ink, shade: null, step: 0.2 }) })),
  ...Array.from({ length: LED }, (_, i): PartDef => ({ name: `k${i}`, at: [0, 0], draw: (l) => l.strip([[-0.12, 0], [0.5, 0], [1.12, 0]], () => 0.045, { paint: '#FFF6CE', mat: Mat.ink, shade: null, step: 0.2 }) })),
] };
/** From a to b, thrown out a little and then falling; only the stretch u0..u1 of it is there. */
function flyd(p: Puppet, a: { x: number; y: number }, b: { x: number; y: number }, u0: number, u1: number, now: number) {
  const A = [a.x, a.y], B = [a.x + 0.62 * (b.x - a.x), a.y - 0.42], C = [b.x + 0.04, a.y + 0.1 * (b.y - a.y)], D = [b.x, b.y], at = (u: number) => [0, 1].map((k) => (1 - u) ** 3 * A[k]! + 3 * u * (1 - u) ** 2 * B[k]! + 3 * u * u * (1 - u) * C[k]! + u ** 3 * D[k]!) as [number, number];
  p.shown = u1 - u0 > 0.01; for (let i = 0; i < LED; i++) { const u = lerp(u0, u1, i / LED), v = lerp(u0, u1, (i + 1) / LED), P = at(u), Q = at(v), w = (1.5 - 0.75 * u) * (1 + 0.28 * Math.sin(u * 15 - now * 15) + 0.14 * Math.sin(u * 31 - now * 17)) * smooth(0, 0.08, v - u0 + 0.03) * (i === LED - 1 ? 0.8 : 1); for (const n of ['s', 'g', 'k']) { const j = p.joint(n + i); j.x = P[0]; j.y = P[1]; j.r = Math.atan2(Q[1] - P[1], Q[0] - P[0]); j.sx = Math.hypot(Q[0] - P[0], Q[1] - P[1]); j.sy = n === 's' ? 1 : w; if (n === 's') { j.r = 0; j.sx = 1; } } }
}
const dark: PuppetDef = { colour: true, free: 0, parts: [{ name: 'm', at: [0, -3.5], draw: (l) => l.glow(0, 0, 170, 170, '#0000FF', Mat.shadow) }] }; // only shadow, so wide that it is even
const eyes: PuppetDef = { colour: true, free: 1, parts: [0, 1].map((i) => ({ name: `o${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { l.glow(0, 0, 0.36, 0.3, '#8E6416'); l.sheet([[-0.1, 0.01], [-0.01, -0.085], [0.1, -0.015], [0.01, 0.075]], { paint: '#FFD65A', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, [[0, -0.07], [0.002, 0], [0, 0.06]], 0.028, { open: true, paint: '#14141E', step: 0.02 }); } })) };
/** Wet tracks on the pane, where it has dragged itself along. */
const spor: PuppetDef = { free: 0.35, parts: [{ name: 's', at: [0, 0], draw: (l) => { const r = rng(7); for (let i = 0; i < 9; i++) { const y = (i < 4 ? -8.7 + i * 0.35 : -4.1 + i * 0.16) + 0.2 * r(), a = r() * 1.5; l.strip([[-3 + a, y], [-1 + a * 0.5, y + 0.14 * Math.sin(i)], [1.4, y + 0.2], [3 - 0.8 * r(), y + 0.1]], (t) => (0.03 + 0.07 * r()) * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: i % 2 ? '#8FCFAE' : '#D6F2D8', mat: Mat.brush, shade: null, step: 0.3 }); } } }] };
/** What the sea does when a hill falls into it: a great breaker, its crest at 0,0, that runs to the left. Two of them, back to back. */
const braad: PuppetDef = { free: 0.3, parts: [{ name: 'b', at: [0, 0], draw: (l) => storm(l, rng(6), -8.2, 4, { y: 0, amp: () => 5.2, len: 6.6, top: '#6FB0B4', mid: '#2F7488', low: '#123F5C', vein: '#BFE0DA', deep: 3, line: 0.5 }) }] };
/** The beam over the land, in three strands: where it ends it is not faded but bitten off. */
const over: PuppetDef = { colour: true, free: 1, parts: [0, 1, 2, 3, 4, 5].map((i) => ({ name: `b${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => {
  const [y0, y1, a, b, k, c] = ([[0, 0, 0.2, 1.05, 1, '#FFCE78'], [0, 0, 0.15, 0.72, 1, '#FFE096'], [0, 0, 0.1, 0.42, 1, '#FFF0BE'], [0, 0, 0.05, 0.2, 1, '#FFFBE6'], [0, 0, 0.12, 0.56, 1, '#FFE7A6'], [0, 0, 0.08, 0.32, 1, '#FFF4CC']] as const)[i]!, u: Pt[] = [], d: Pt[] = [];
  for (let n = 0; n <= 10; n += 2) { const t = n / 10, m = lerp(y0, y1, t), w = lerp(a, b, t); u.push([n, m - w, n % 10 ? undefined : 1]); d.unshift([n, m + w, n % 10 ? undefined : 1]); }
  // Where it ends it has been bitten.
  const bid: Pt[] = [0.7, 0.35, 0.05, -0.3, -0.66].map((q, n): Pt => [10 - (n % 2 ? 0.05 : 0.42) - 0.1 * (i % 4), y1 - q * b, 1]);
  l.sheet([...u, ...bid, ...d], { paint: (x) => mix3([0, 0, 0], hex(c), k * (1 - 0.22 * x / 10)), mat: Mat.glow, shade: null, step: 0.5, fill: 0.8, depth: 1.1, line: 0 });
} })) };
/** What the mountain breathes: the colour goes out of whatever it touches. */
const graa: PuppetDef = { free: 0.55, parts: [{ name: 'g', at: [0, 0], draw: (l) => { for (const [x, y, w, h] of [[1.2, 0.2, 2.6, 1.5], [0.2, -0.3, 1.7, 0.8], [0.0, 0.9, 1.9, 0.7], [2.4, -0.8, 2.2, 1.1], [1.6, 1.7, 2.9, 0.9]] as const) l.sheet(oval(w, h, 12, x, y).map(([a, b], i): Pt => [a, b + 0.2 * Math.sin(i * 2.3)]), { paint: '#9DA0A8', mat: Mat.mist, shade: null, step: 0.4, depth: 1.1, fill: 0.7, drift: 0.15, line: 0 }); } }] };
const skaer: PuppetDef = { free: 0.2, parts: [{ name: 's', at: [0, 0], draw: (l) => { cut(l, [[-2.2, 1.1, 1], [-1.9, 0.5], [-1.3, 0.22, 1], [-0.8, 0.0], [0.6, 0.04], [1.1, 0.25, 1], [1.8, 0.55], [2.3, 1.1, 1]], { paint: (x, y) => mix3(hex('#8FAAB0'), hex('#1F3E5C'), clamp(y * 0.95 + 0.1 * Math.sin(x * 4), 0, 1)), step: 0.12, fill: 0.3 }, 0.04); for (const p of [[[-1.0, 0.25], [-0.8, 0.7]], [[0.3, 0.15], [0.4, 0.6]]] as Pt[][]) ink(l, p, 0.028, { open: true }); } }] };
/** The white that stands about what swims. */
const top: PuppetDef = { free: 0.3, parts: [{ name: 'v', at: [0, 0], draw: (l) => { for (let i = 0; i < 2; i++) l.sheet([[-2.9, 0.1], [-1.6, 0.0], [0, 0.03], [1.6, 0.0], [2.7, 0.12], [2.3, 0.8], [0.4, 1.0], [-1.8, 0.95], [-2.7, 0.6]], { paint: wash('#5FB4C6', '#1F6A9C', 0, 0.9), mat: Mat.mist, shade: null, step: 0.25, depth: 1.1, fill: 0.4, line: 0 }); const r = rng(21), p: Pt[] = [], q: Pt[] = []; for (let i = 0; i <= 12; i++) { const x = -2.1 + i * 0.35, e = Math.sin(Math.PI * i / 12); p.push([x, -0.02 - 0.13 * e * r()]); q.unshift([x, 0.04 + 0.2 * e * r()]); } l.sheet([...p, ...q], { paint: '#F2F7EA', mat: Mat.torn, shade: null, step: 0.14, depth: 0.55, line: 0.3 }); for (const [x, y, w] of [[-2.9, 0.26, 2.2], [-0.6, 0.34, 2.4], [0.9, 0.2, 1.8]] as const) l.strip([[x, y], [x + w / 2, y - 0.07], [x + w, y + 0.02]], (t) => 0.045 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#CFEBE4', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); } }] };

const scene = (): Scene => ({
  sky: { top: hex('#0F2038'), mid: hex('#2F566C'), low: hex('#7E9F9C'), band: hex('#4A6F7C'), sun: hex('#B9CDBB'), horizon: 0.44, sunAt: [0.22, -0.09, 0.28, 0.09], cloud: [0.5, 0.6, 0.3, 0.5] },
  far: [{ paper: clouds(-1.9), par: 0.05, thick: 0.04, haze: 0.04, soft: 2 },
    { paper: deepSea(0.1, 2, { y: HOR, amp: 0.1, len: 1.9, top: '#7FA9AC', low: '#456F82', vein: '#A9C8C0', foam: 0.5, deep: 12, drift: 0.1, line: 0.2 }), par: 0.1, thick: 0.02, haze: 0.1, soft: 1.5 }, { paper: deepSea(0.22, 3, { y: -4.5, amp: 0.25, len: 3, top: '#45788A', low: '#24506A', vein: '#8FB8B6', foam: 0.8, deep: 12, drift: 0.2, line: 0.25 }), par: 0.22, thick: 0.03, haze: 0.05, soft: 1.2 },
    { paper: view(), par: 1, thick: 0.04, tone: [0.42, 0.9] }],
  ground: { paper: house(), par: 1, thick: 0.08, tone: [0.24, 0.8] }, near: [], front: [],
  air: hex('#A9C6C0'), shade: hex('#081526'), sun: [3, -1.6, 0.2], cast: [-1.1, 0.24, 0.34], light: { x: -0.4, y: -0.9, color: [0.96, 1, 0.98] },
  grade: { warm: [1.03, 1.0, 0.95], cool: [0.94, 1.0, 1.05], sun: [0.5, 0.5] }, night: { dark: [0.40, 0.50, 0.66], dusk: [0.76, 0.79, 0.83], deep: 0.92, calm: 0.9, sky: 1.25, hue: 0.12 }, wind: 0.8,
});

/** On her way to this station, and not waiting at another: w as `kamera` gives it. */
const paavej = (w: number) => w > 1e-6 && w < 1;
/** The lamp stands still in the middle while she walks round it: it keeps its place in the picture, and the panes go by behind. */
const LX = [1.9, -1.0, -0.5, -14.5, -8.4] as const, MOERK = [0, 0.58, 0.46, 0, 0] as const, SLUT = [0.4, 0.36, 0, 0, 0] as const;
function moveGloed(p: Puppet, e: number, f: number, now: number) { const j = (n: string) => p.joint(n); j('prik').a = e; j('prik').sx = j('prik').sy = 0.9 + 1.1 * e + 0.08 * Math.sin(now * 5); j('flamme').a = smooth(0, 0.15, f); j('flamme').sy = f * (1 + 0.06 * Math.sin(now * 13)); j('flamme').sx = f * (1 + 0.04 * Math.sin(now * 17)); }
function rum(s: Show, n: number, m: { moerk: number; lampe?: Parameters<typeof moveLampe>[1] }) {
  const i = n - 8, { c, w } = kamera(s, set.stations, i), lampe = s.p('lampe'), d = s.p('moerke'), lit = n > 10; s.sko = [2, 0];
  lampe.x = c + lerp(LX[i - 1] ?? LX[i]!, LX[i]!, w); if (n === 12) lampe.x = 96 + LX[4]; lampe.y = 0; lampe.plane = 'plan'; lampe.order = -3; s.p('gloed').shown = false; lampe.joint('tragt').a = n < 10 ? 1 : n === 10 ? 1 - w : 0; moveLampe(lampe, { now: s.now, ...(lit ? { skin: 0.95, turn: s.now * 0.5 } : {}), ...m.lampe });
  d.plane = 'foran'; d.order = 0; d.x = c; d.y = 0; d.alpha = w < 1 ? lerp(SLUT[i - 1]!, MOERK[i]!, w) : m.moerk; d.shown = d.alpha > 0.01;
  return { c, w };
}
/** Dyb outside the panes: where its eye is in the picture. */
const ude = (s: Show, x: number, y: number, size: number, m: Parameters<typeof moveDyb>[1]) => { const p = s.p('dyb'); p.plane = 'bag'; p.order = -5; p.size = size; p.x = x - EYE.x * size; p.y = y - EYE.y * size; moveDyb(p, m); return p; };
const hide = (s: Show, ...names: string[]) => { for (const n of names) s.p(n).shown = false; };
const ARMS = ['arm0', 'arm1', 'arm2', 'arm3'];

const set: SetDef = {
  id: '5c', ground, scene,
  cast: { dyb: { def: DYB, plane: 'bag' }, ...Object.fromEntries(ARMS.map((n, i) => [n, { def: armDef([13, 12, 11, 12][i]!, [0.7, 0.6, 0.52, 0.56][i]!, 20, 0.34), plane: 'bag' as const }])), lampe: { def: LAMPE }, guld: { def: gold, order: 3 }, moerke: { def: dark, plane: 'foran' }, oejne: { def: eyes, plane: 'foran' }, spor: { def: spor, plane: 'bag' }, gloed: { def: gloed, plane: 'foran' }, straale: { def: STRAALE, plane: 'foran' }, over: { def: over, plane: 'bag' }, graa: { def: graa, plane: 'bag' }, skaer: { def: skaer, plane: 'bag' }, unge: { def: SAELUNGE, plane: 'bag' }, mor: { def: SAEL, plane: 'bag' }, top: { def: top, plane: 'bag' }, braad0: { def: braad, plane: 'bag' }, braad1: { def: braad, plane: 'bag' }, tag: { def: tag, order: -2 } },
  weather: [{ kind: 'stoev', rate: 0.05, wind: 0.1, colors: ['#CFE0D0'] }], sound: [{ bed: 'storm', level: 0.5 }, { bed: 'hav', level: 0.5 }], step: 'sten', music: 'dyb', lygte: { r: 8, k: 1.05 },
  stations: [
    { side: 8, x: ST[0]!, zoom: 1.14, y: -0.75, sif: { x: -4.0, pose: 'op' }, nat: { x: -5.7, pose: 'sid' }, sifEnd: { x: -2.25 }, dur: 7, play: (s) => {
      // She climbs to it, tips the lantern, and the light runs out of it like honey.
      const full = s.k(1.7, 3.6), sink = s.k(4.1, 5.9), a = 1 - sink; rum(s, 8, { moerk: 0.4 * s.k(4.3, 6.2), lampe: { now: s.now, guld: full * (1 - sink), guldA: 0.95 * (1 - s.k(5.2, 6.1)), skin: 0.28 * s.k(2.6, 3.8) * (1 - s.k(4.0, 5.2)) } });
      hide(s, ...ARMS); s.p('dyb').shown = false; const g = s.p('guld'), L = s.p('lampe'); g.shown = false; if (!s.live) return;
      s.lantern = { k: 1 - s.k(1.8, 3.7), r: 1 - 0.3 * s.k(1.8, 3.6) }; if (s.t >= 0) { s.sif.x = lerp(-4.0, -2.25, s.k(0.1, 1.0)); s.pose(s.t < 4.2 ? 'loeft' : 'raek'); if (s.t > 5.4) s.pose('op'); }
      if (s.t > 0.9 && s.t < 4.2) s.after.push(() => { const k = s.puls(1.1, 1.5, 3.7, 4.1); s.sif.joint('arm').r -= 0.1 * k; s.sif.joint('under').r -= 0.25 * k; s.sif.joint('lygte').r += 0.35 * k - 1.75 * k; s.sif.solve(); const q = s.sif.point('lygte', 0.06, 0.34), u1 = s.k(1.25, 1.65, 'lige') ** 1.4, u0 = s.k(3.5, 3.85, 'lige') ** 1.4; flyd(g, q, { x: L.x - 2.35, y: -2.95 }, u0, u1, s.now); });
      s.lamp(L.x, -4.6, 8, 0.95 * full * a, [1, 0.8, 0.45]); s.lamp(-3.4, -4.2, 6.5, 0.42 * s.k(4.6, 6), [0.62, 0.82, 1]); s.burst({ kind: 'gnist', at: 1.66, x: L.x - 2.35, y: -3.1, n: 14, force: 1.8, up: 0.8, life: 1 }); s.burst({ kind: 'gnist', at: 2.5, x: L.x - 2.35, y: -3.1, n: 10, force: 1.6, up: 0.8, life: 1, seed: 3 }); s.lyd(1.0, 'klang', 0.4); s.lyd(1.5, 'plask', 0.4); s.lyd(4.1, 'suk'); s.lyd(5.6, 'sluk');
    } },
    { side: 9, x: ST[1]!, zoom: 1.14, y: -0.75, sif: { x: 18.5, pose: 'knael' }, nat: { x: 20.9, pose: 'sid', flip: 1 }, dur: 6.6, play: (s) => {
      const see = smooth(0.3, 2.9, s.t), { c, w } = rum(s, 9, { moerk: lerp(0.58, 0.36, s.k(0.8, 2.6)) }), ex = lerp(c + 15, c + 4.7, see), dark = s.k(4.4, 5.0); hide(s, ...ARMS, 'guld');
      // It looks for light, finds two small ones, and then there are none.
      ude(s, ex, -5.35 + 0.15 * Math.sin(s.now * 0.8), 1.12, { aaben: 0.92, now: s.now, se: [lerp(0.5 * Math.sin(s.t * 2.4), -0.95, s.k(2.6, 3.1)) + 0.5 * s.puls(5.2, 5.6, 5.9, 6.4), lerp(0.2, 0.95, s.k(2.6, 3.1))], pupil: 1 + 0.45 * dark, foss: 0.3 }).shown = s.t > 0.2;
      const q = s.p('spor'); q.shown = s.t > 0.5; q.x = c + 4.9; q.order = -4; q.alpha = 0.8 * s.k(1.2, 3); if (see > 0.05) { s.lamp(ex - 0.4, -5.2, 7.5, 0.5 * see, [0.62, 0.95, 0.78]); } if (paavej(w)) s.lamp(-3.4, -4.2, 6.5, 0.42 * (1 - smooth(0, 0.5, w)), [0.62, 0.82, 1]); // the night from the page before
      const o = s.p('oejne'), e = smooth(0.7, 1, w); o.shown = false; s.lantern = { k: 0, r: 1 }; o.order = 5;
      s.after.push(() => { s.nat.joint('oejne').a = 1 - e; s.nat.solve(); o.shown = e > 0.01; o.alpha = e; for (const i of [0, 1]) { const p = s.nat.point('oejne', (i ? 0.19 : -0.19), 0), j = o.joint(`o${i}`), shut = i ? s.k(4.3, 4.45) : s.k(3.5, 3.65); j.x = p.x; j.y = p.y; j.sx = 1.15; j.sy = 1.15 * (1 - 0.93 * shut) * ((s.now % 5.3) > 5.15 && !shut ? 0.1 : 1); j.a = 1 - 0.55 * shut; } });
      s.lyd(0.4, 'kravl', 0.7); s.lyd(1.6, 'knirk', 0.5); s.lyd(2.7, 'brum', 0.6);
    } },
    { side: 10, x: ST[2]!, zoom: 1.14, y: -0.75, sif: { x: 43.9, pose: 'staa' }, nat: { x: 42.3, pose: 'snig' }, sifEnd: { x: 44.6 }, dur: 9.6, fra: { x: 48.5, y: -5 }, farve: 3.35, play: (s) => {
      const t = s.t, glow = s.k(1.1, 2.0), fl = s.k(1.7, 2.6), turn = s.k(2.6, 3.9), fire = s.k(3.85, 4.15), eat = s.k(4.1, 5.8), fall = s.k(6.5, 8.5, 'lige') ** 2, { c, w } = rum(s, 10, { moerk: lerp(lerp(0.46, 0.38, fl), 0.34, fire) * (1 - s.k(6.9, 8.6)), lampe: { now: s.now, skin: 0.95 * fire + 0.16 * fl, turn: -1.2 * kamera(s, set.stations, 2).w + 1.55 * turn + 0.25 * s.k(3.9, 9) } });
      const g = s.p('gloed'); if (w > 0.5 && s.t < 99) { g.shown = true; g.order = 4; g.x = s.p('lampe').x; g.y = 0; g.alpha = smooth(0.6, 1, w); moveGloed(g, lerp(0.35, 1, glow) * (1 - fl), fl * (1 - fire), s.now); }
      const L = s.p('lampe'), ex = c + 5.4, tremble = 0.05 * eat * (1 - fall) * Math.sin(s.now * 15), d = ude(s, lerp(c + 4.7, ex, w) + tremble + 5 * fall, lerp(-5.35 + 0.15 * Math.sin(s.now * 0.8), -5.2, w) + 17 * fall, lerp(1.12, 1.2, w), { aaben: 0.92 + 0.08 * fire, now: s.now, se: [lerp(lerp(-0.95, -0.5, w), -0.75, fl), lerp(lerp(0.95, 0.2, w), 0.05, fl)], pupil: lerp(lerp(1.45, 1.35, w), 0.35, fire), fuld: 0.92 * eat ** 1.5, foss: lerp(0.3, 0.15, w) }); d.r = 0.5 * fall; d.shown = t < 8.5;
      // Its arms lie about the room, and let go one after the other.
      const P = (x: number, y: number): Pt => [c + x, y], A: [Pt[], number][] = [[[P(9.6, 1), P(8.9, -3.4), P(7.9, -7.9), P(4.6, -9.1), P(1.2, -8.3), P(0.3, -6.6)], -0.5], [[P(9.9, 2), P(7.5, -1.6), P(3.9, -2.9), P(0.9, -3.3), P(-1.4, -4.6)], 0.55], [[P(11, -2), P(9.6, -6.6), P(6.8, -9.3), P(3.4, -8.4)], -0.4], [[P(-7.6, 2.5), P(-7.9, -2.4), P(-6.6, -6.6), P(-4.0, -8.6), P(-1.6, -8.1)], 0.5]];
      ARMS.forEach((n, i) => { const q = s.p(n), go = clamp((t - 5.6 - i * 0.16) / 1.2, 0, 1), to: Pt[] = A[i]![0].map(([x, y], k) => [x + (i === 3 ? -2 : 2.4) * k * 0.5, y - 1.6 * k]), W = between(along(q, A[i]![0], A[i]![1]), along(q, to, -0.1), go, 0.4), dn = clamp((t - 6.5 - i * 0.1) / 1.8, 0, 1) ** 2; q.order = i === 1 ? -3 : -6; lay(q, A[i]![0][0]![0], A[i]![0][0]![1] + 17 * dn, W, s.now, 0.035); q.shown = (w > 0.6 || t >= 0) && dn < 1; q.alpha = t < 0 ? smooth(0.6, 1, w) : 1; });
      const b = s.p('straale'); b.order = 6; b.x = L.x + 0.6; b.y = -4.9; b.shown = fire > 0.01 && t < 99; b.joint('blink').a = 0.75 * fire; b.joint('blink').x = -0.6; b.joint('blink').sx = b.joint('blink').sy = 1.05 + 0.05 * Math.sin(s.now * 9); b.joint('b').a = fire * (0.9 + 0.1 * Math.sin(s.now * 17)); b.joint('b').sx = lerp(0.36, 1, fall) * fire; b.joint('b').sy = lerp(1.15 + 0.1 * eat, 0.85, fall); b.joint('b').r = lerp(-0.04, 0.05, fall);
      for (const i of [0, 1]) { const p = s.p(`braad${i}`), q = (t - 7.35 - 0.16 * i) / 1.7, k = clamp(q, 0, 1); p.shown = s.live && q > 0 && q < 1; p.order = -2 - i; p.flip = i ? -1 : 1; p.x = c + (i ? lerp(6.4, 9.6, k) : lerp(4.6, 1.6, k)); p.y = -1.65; p.sy = Math.max(0.02, Math.sin(Math.PI * k ** 0.62)); p.sx = 0.85 + 0.25 * k; } if (!s.live && t < 0) b.shown = false; const sp = s.p('spor'); if (w > 0) { sp.shown = t < 99; sp.x = c + lerp(4.9, 5, w); sp.alpha = lerp(0.8, 0.55, w) * (1 - s.k(6.5, 8)); }
      if (t < 0 ? w > 0.5 : s.live) { s.lamp(L.x, -4.9, 4 + 9 * fire, 0.5 * glow + 0.5 * fire, [1, 0.8, 0.45]); s.lamp(d.x, -5, 7, (0.3 + 0.7 * eat) * (1 - fall) * smooth(0.5, 1, w), eat > 0.2 ? [1, 0.95, 0.75] : [0.62, 0.95, 0.78]); }
      s.lantern = { k: 0, r: 1 }; if (!s.live) return;
      if (t >= 0) { const x = t < 2.5 ? lerp(43.9, 44.2, s.k(0, 0.6)) : lerp(44.2, 44.6, turn); s.sif.x = x; s.pose(t < 0.4 ? 'op' : t < 1.0 ? 'op' : t < 2.5 ? 'raek' : t < 4.6 ? 'skub' : 'op'); if (t > 0.7 && t < 2.4) s.after.push(() => { s.sif.joint('krop').r += 0.16 * s.puls(0.7, 1.1, 2.0, 2.4); }); if (t > 3.9) s.kat('staa'); }
      s.burst({ kind: 'stoev', at: 1.1, x: 46, y: -4.9, n: 8, force: 2, up: 0, life: 0.9, size: 0.1, colors: ['#FFD08A'] }); s.burst({ kind: 'gnist', at: 1.9, x: L.x, y: -5, n: 16, force: 2, up: 0.8, life: 1.2 }); for (let i = 0; i < 3; i++) s.burst({ kind: 'regn', at: 7.95 + i * 0.12, x: c + 3 + i * 3, y: -2.4, n: 40, force: 10, up: 1, life: 1.5, size: 0.34, seed: i + 5, colors: ['#F6FAEC', '#A9DDE0', '#FFE9B0'] });
      s.lyd(0.9, 'pust'); s.lyd(1.8, 'taend'); s.lyd(2.7, 'knirk'); s.lyd(3.9, 'klang'); s.lyd(4.2, 'brum'); s.lyd(6.5, 'svup'); s.lyd(7.95, 'plask'); s.lyd(8.0, 'brag'); s.ryst(3.9, 0.05, 2); s.ryst(7.95, 0.2, 0.7);
    } },
    { side: 11, x: ST[3]!, sif: { x: 66.0, pose: 'op' }, nat: { x: 68.4, pose: 'sid' }, dur: 7, fra: { x: 60, y: -9 }, farve: 0.3, play: (s) => {
      const { w } = rum(s, 11, { moerk: 0, lampe: { now: s.now, skin: 0.95, turn: 0.6 + 2.5 * kamera(s, set.stations, 3).w } }), t = s.t, b = s.p('straale'), sweep = s.k(0.3, 2.5), sx = 75.9, sy = -3.15, near = Math.abs(s.sif.x - 70) < 13, off = 1 - smooth(70, 82, s.sif.x);
      // The great light stays behind with the lamp, and goes out of the picture with it.
      if (paavej(w)) { const x = s.p('lampe').x, k = 1 - smooth(0, 0.45, w); hide(s, 'dyb', ...ARMS); b.x = x + 0.6; b.shown = k > 0; b.joint('b').a *= k; b.joint('blink').a *= k; s.lamp(x, -4.9, 13, k, [1, 0.8, 0.45]); }
      else if (near) { hide(s, 'dyb', ...ARMS, 'spor', 'guld'); b.shown = t >= 0.2 && t < 99; b.order = -20; b.plane = 'bag'; b.x = 57.5; b.y = -9.8; b.joint('b').r = lerp(1.15, Math.atan2(sy + 0.4 - b.y, sx - b.x), sweep); b.joint('b').sx = 1.12; b.joint('b').sy = 0.92; b.joint('b').a = s.k(0.2, 0.6); b.joint('blink').a = 0; if (t >= 0) { s.lamp(lerp(61, sx, sweep), sy + lerp(3, 0, sweep), 7.5, 1.1 * s.k(0.2, 0.6) * off, [1, 0.9, 0.6]); s.lamp(72, -3, 15, 0.4 * s.k(0.6, 2.4) * off, [0.9, 0.95, 1]); } }
      const r = s.p('skaer'), u = s.p('unge'), m = s.p('mor'), v = s.p('top'), up = s.k(2.9, 4.0), go = s.k(4.6, 5.7), swim = 0.06 * Math.sin(s.now * 1.3); for (const q of [r, u, m, v]) q.plane = 'bag'; r.order = 1; u.order = 3; m.order = 2; v.order = 4; r.x = sx; r.y = sy; r.size = 0.95; v.x = sx - 4.2; v.y = sy + 0.66 + swim * 0.5; v.alpha = 0.95 * s.k(2.8, 3.3); v.shown = s.t > 2.8; 
      m.x = sx - 4.35 + 0.35 * go; m.y = lerp(1.9, 0.98, up) + sy + swim; m.alpha = s.k(2.8, 3.7); m.size = 0.72; m.r = -0.1; m.shown = up > 0; moveSael(m, { pose: 'op', now: s.now, kig: 1 - 0.5 * go, hoved: 0.05 + 0.2 * go }); u.size = 0.85; u.flip = -1; u.x = lerp(sx, sx - 1.15, go); u.y = sy + 0.1 + 0.5 * go ** 1.5; u.r = -0.34 * go; moveSael(u, { pose: 'lig', now: s.now, kig: 0.15 + 0.55 * s.k(1.9, 2.4) - 0.2 * go, fase: 0 });
      s.lantern = { k: 0, r: 1 }; if (!s.live) return; if (t > 3.1 && t < 3.6) s.pose('op'); s.burst({ kind: 'regn', at: 2.95, x: m.x + 1.2, y: sy + 0.5, n: 18, force: 3.4, up: 1, life: 0.9, size: 0.2, colors: ['#F6FAEC', '#A9DDE0'] }); s.burst({ kind: 'regn', at: 5.3, x: u.x - 0.4, y: sy + 0.7, n: 12, force: 2.6, up: 1, life: 0.8, size: 0.18, colors: ['#F6FAEC', '#A9DDE0'] });
      s.lyd(0.4, 'svup', 0.5); s.lyd(2.95, 'plask', 0.7); s.lyd(5.3, 'plask', 0.5);
    } },
    { side: 12, x: ST[4]!, sif: { x: 93.2, pose: 'raek', flip: -1 }, nat: { x: 95.5, y: -1.98, pose: 'sid', flip: -1 }, dur: 7.4, fra: { x: 88, y: -5 }, farve: 1.1, play: (s) => {
      const t = s.t, near = Math.abs(s.sif.x - 92) < 15 && s.sif.x > 80, { w } = rum(s, 12, { moerk: 0 }); if (near) { hide(s, 'dyb', ...ARMS, 'spor', 'guld', 'straale'); }
      const fill = s.k(0.6, 1.3), go = smooth(1.6, 3.8, t), eaten = s.k(4.1, 5.8), b = s.p('over'), L = lerp(0.5, 12.6, go) - 2.6 * eaten, m = s.p('graa'); b.shown = t > 1.5; b.order = 2; b.x = 88; b.y = -5.2; b.r = lerp(0.12, -0.17, go); [0, -0.25, -0.55, -0.9, -0.4, -0.7].forEach((d, i) => { const j = b.joint(`b${i}`); j.sx = Math.max(0.02, (L + d * (0.3 + eaten) + 0.12 * eaten * Math.sin(s.now * (5 + i) + i)) / 10); j.a = s.k(1.5, 1.9) * (0.95 + 0.05 * Math.sin(s.now * 9 + i)); }); m.shown = t > 3.8; m.order = 3; m.x = 99.4 - 1.2 * eaten; m.y = -6.6; m.alpha = s.k(3.9, 5.2); m.size = 0.6 + 0.3 * eaten;
      if (near) s.lamp(87.5, -5, 7, smooth(80, 90, s.sif.x) * (0.5 + 0.45 * s.k(0, 0.5)), [1, 0.88, 0.62]); if (t > 1.4) { s.lamp(88 + Math.min(L, 5), -6.6, 5, 0.6 * s.k(1.6, 2.4), [1, 0.95, 0.85]); s.lamp(90 + Math.min(L, 8.4), -4.6, 5, 0.75 * s.k(2.4, 3.4) * (1 - 0.25 * eaten), [1, 0.95, 0.85]); }
      // Nat walks along the floor like anybody else, and hops up on the rail when he is there.
      if (paavej(w)) { const h = smooth(0.8, 0.97, (s.nat.x - 68.4) / 27.1); s.nat.y = -1.98 * h - 0.7 * Math.sin(Math.PI * h); if (h > 0 && h < 1) s.kat('hop'); }
      s.after.push(() => { s.nat.joint('hoved').r += 0.3 * smooth(0.9, 1, w) * (1 - s.k(1.7, 2.2)); });
      s.lantern = { k: fill, r: 0.8 }; if (!s.live) return; s.pose(t < 1.5 ? 'raek' : 'op'); if (t >= 1.7) s.sif.flip = 1; if (t >= 2.2) s.nat.flip = 1;
      s.burst({ kind: 'aske', at: 4.0, x: 99.2, y: -7.0, n: 26, force: 3.2, up: 0.3, life: 2.8, size: 0.07, colors: ['#8E9097', '#C4C6CC'] }); s.lyd(0.8, 'taend'); s.lyd(1.7, 'svup', 0.5); s.lyd(4.1, 'suk'); s.lyd(5.4, 'sluk', 0.6);
    } },
  ],
};
export default set;

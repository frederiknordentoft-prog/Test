// What an hour of the day does to the last page: one row of colours for each, and everything in between.
import { clamp, lerp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';

/** tint: what white paper looks like then. air and shade are seen under the tint, and by day they are those of the page itself: see `day`. halo: the sky close to the sun or the moon. */
export type Hour = { night: number; day: number; tint: RGB; top: RGB; mid: RGB; low: RGB; band: RGB; bare: RGB; halo: RGB; light: RGB; air: RGB; shade: RGB; warm: RGB; cool: RGB };
type Row = [hour: number, night: number, day: number, tint: RGB, top: string, mid: string, low: string, band: string, bare: string, halo: string, light: RGB, air: RGB, shade: string, warm: RGB, cool: RGB];

const DARK = (h: number): Row => [h, 1, 0, [0.27, 0.34, 0.56], '#131A39', '#2A3968', '#6678A6', '#232D56', '#8490B8', '#9DB0DC', [0.62, 0.74, 1], [1.12, 1.14, 1.06], '#0B1026', [0.99, 1, 1.05], [0.97, 1, 1.06]];
const ROWS: readonly Row[] = [
  DARK(0), DARK(4.4),
  [5.5, 0.55, 0, [0.58, 0.56, 0.72], '#36487F', '#8A80AC', '#E6AFA4', '#6F658F', '#C4AFC6', '#F3BFA4', [0.95, 0.78, 0.78], [1.06, 0.98, 1], '#2A2C55', [1.03, 1, 0.99], [0.98, 0.99, 1.04]],
  [6.7, 0.06, 0.25, [0.98, 0.86, 0.82], '#7C9AC2', '#D9BBC3', '#F9D2B2', '#C79FAB', '#FBEFE6', '#FFDDB0', [1.07, 0.86, 0.72], [0.98, 0.96, 1.02], '#3A3F68', [1.06, 1.01, 0.95], [0.99, 0.99, 1.03]],
  [8.6, 0, 1, [1, 0.985, 0.95], '#68A0CA', '#BBD8E7', '#F7EDDC', '#B7C1CC', '#FDFBF5', '#FFF4D6', [1.04, 0.97, 0.87], [0.9, 0.93, 0.93], '#17324D', [1.05, 1.02, 0.96], [0.98, 1, 1.02]],
  [13, 0, 1, [1, 1, 1], '#4C93C4', '#A4CDE2', '#ECEFE8', '#A7BAC8', '#FCFCF8', '#FFFAE8', [1, 0.98, 0.93], [0.9, 0.93, 0.93], '#17324D', [1.03, 1.02, 0.97], [0.98, 1, 1.02]],
  [16.8, 0, 1, [1, 0.965, 0.89], '#6297C1', '#CBD5DB', '#F9E4C2', '#BFABB0', '#FDF6EB', '#FFECC0', [1.08, 0.91, 0.72], [0.93, 0.91, 0.88], '#22345A', [1.06, 1.02, 0.94], [0.98, 0.99, 1.02]],
  [19, 0.05, 0.15, [0.99, 0.76, 0.62], '#6B7CAA', '#DE9E95', '#FAB478', '#9F6C82', '#F6C5A4', '#FFCB88', [1.16, 0.72, 0.46], [0.99, 0.95, 1.02], '#45345F', [1.08, 1, 0.92], [1, 0.97, 1.02]],
  [20.2, 0.5, 0, [0.62, 0.50, 0.63], '#2D386D', '#80628F', '#DC8F80', '#584A7A', '#A98CAA', '#E79A84', [0.95, 0.66, 0.62], [1.08, 1, 1.04], '#211D45', [1.04, 0.99, 0.98], [0.99, 0.98, 1.04]],
  DARK(21.7), DARK(24),
];
type Key = Exclude<keyof Hour, 'night' | 'day'>;
const KEYS: readonly Key[] = ['tint', 'top', 'mid', 'low', 'band', 'bare', 'halo', 'light', 'air', 'shade', 'warm', 'cool'];
const TABLE = ROWS.map((r) => r.map((v) => (typeof v === 'string' ? hex(v) : v)) as unknown as [number, number, number, ...RGB[]]);
const blank = (): RGB => [0, 0, 0];
export const newHour = (): Hour => ({ night: 0, day: 0, tint: blank(), top: blank(), mid: blank(), low: blank(), band: blank(), bare: blank(), halo: blank(), light: blank(), air: blank(), shade: blank(), warm: blank(), cool: blank() });
export const toward = (out: RGB | Float32Array, to: RGB, k: number) => { for (let i = 0; i < 3; i++) out[i] = lerp(out[i]!, to[i]!, k); };

/** Clear weather at that hour, written into out. */
export function atHour(hour: number, out: Hour): Hour {
  let i = 1;
  while (i < TABLE.length - 1 && TABLE[i]![0] < hour) i++;
  const a = TABLE[i - 1]!, b = TABLE[i]!, k = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  out.night = lerp(a[1], b[1], k); out.day = lerp(a[2], b[2], k);
  for (let n = 0; n < KEYS.length; n++) { const o = out[KEYS[n]!], p = a[n + 3] as RGB, q = b[n + 3] as RGB; for (let c = 0; c < 3; c++) o[c] = lerp(p[c]!, q[c]!, k); }
  return out;
}

/** The sun is up from 5.6 to 20, the moon from 19.6 to 6. 0 where it rises .. 1 where it sets. */
export const SUN = { from: 5.6, hours: 14.4 }, MOON = { from: 19.6, hours: 10.4 };
export const sunWay = (hour: number) => (hour - SUN.from) / SUN.hours;
export const moonWay = (hour: number) => ((hour < 12.8 ? hour + 24 : hour) - MOON.from) / MOON.hours;
/** 1 highest .. 0 on the horizon, and on down below it. */
export const height = (way: number) => Math.sin(Math.PI * clamp(way, -0.5, 1.5));
/** How much light comes from there. */
export const shines = (way: number) => smooth(-0.06, 0.4, height(way));

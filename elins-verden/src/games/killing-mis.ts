/** En killing, der kan hoppe, kigge, mjave og bære et tal. Fælles for Killingebussen og Lige mange til alle. */
import type { Game, Pt } from '../scenes/game';
import type { G } from '../engine/scene';
import { fx } from '../engine/particles';
import { tone } from '../engine/audio';
import { shadow } from '../art/kit';
import { clamp, ease, rand } from '../engine/util';
import { Hopper, badge } from './tal';
import { kitten, mjav } from './killing';

export class Mis extends Hopper { f = 0; seed = 0; glad = 0; gab = 0; no = 0; noT = 0; sover = false; plads = -1; hjem: Pt = { x: 0, y: 0 } }
export const kig = (s: Game, k: { x: number; y: number; seed: number }): Pt => { const f = s.finger; return f && s.t - f.t < 2.5 ? { x: clamp((f.x - k.x) / 160, -1, 1), y: clamp((f.y - k.y + 90) / 160, -1, 1) } : { x: Math.sin(s.t * 0.7 + k.seed) * 0.6, y: 0.1 }; };
/** foran tegnes oven på killingen, fx det, den har fået. */
export function mis(s: Game, f: number, p: Pt, sc: number, foran?: (g: G, k: Mis) => void) {
  const k: Mis = new Mis((g) => {
    shadow(g, 0, k.lift / k.scale + 2, 60, 0.26); kitten(g, f, { t: s.t, seed: k.seed, look: kig(s, k), open: clamp((k.gab - s.t) * 2), happy: s.t < k.glad, air: k.lift > 14, asleep: k.sover }); foran?.(g, k);
    if (k.no) { const q = ease.back(clamp((s.t - k.noT) / 0.25)) / k.scale; g.save(); g.translate(0, -186); g.scale(q, q); badge(g, k.no); g.restore(); }
  }, { x: p.x, y: p.y, scale: sc, z: 20 + p.y / 100, hitW: 132, hitH: 170, hitY: -82, tag: 'killing' });
  k.f = f; k.seed = Math.random() * 9; k.hjem = p; k.onDown = () => ae(s, k); s.nodes.push(k); return k;
}
/** Et kæl: den mjaver, og nogle gange kommer der hjerter. */
export function ae(s: Game, k: Mis) { k.gab = s.t + 0.5; k.glad = s.t + 0.8; k.poke(7); mjav(rand(1.3, 0.85), 0.16); if (Math.random() < 0.4) fx.hearts(k.x, k.y - 130 * k.scale, 2); }
/** Hopper derhen i små spring. */
export async function hop(s: Game, k: Mis, til: Pt, vent = 0, h = 54) {
  if (vent) await s.wait(vent); const x0 = k.x, y0 = k.y + k.lift, n = clamp(Math.round(Math.hypot(til.x - x0, til.y - y0) / 190), 1, 5);
  for (let i = 1; i <= n; i++) { await k.leap(s, x0 + ((til.x - x0) * i) / n, y0 + ((til.y - y0) * i) / n, 0.24, h * k.scale); if (Math.random() < 0.5) tone(rand(240, 190), { to: 120, dur: 0.05, vol: 0.12 }); }
  k.z = 20 + til.y / 100;
}

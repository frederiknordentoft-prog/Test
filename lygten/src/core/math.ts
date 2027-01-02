export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Frame-rate independent approach. rate = 1/seconds to close ~63 %. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Sets off, keeps an even pace, and slows down again: r of the time goes to each. Never faster than 1 / (1 - r) of the average. */
export const stroll = (t: number, r = 0.22) => { const q = Math.min(t, 1 - t), s = (q < r ? (q * q) / (2 * r) : q - r / 2) / (1 - r); return t < 0.5 ? s : 1 - s; };
export const easeBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
/** Critically-ish damped spring step. Mutates s. */
export function spring(s: { x: number; v: number }, target: number, freq: number, damping: number, dt: number) {
  const w = freq * 6.2831853;
  s.v += (w * w * (target - s.x) - 2 * damping * w * s.v) * dt;
  s.x += s.v * dt;
}

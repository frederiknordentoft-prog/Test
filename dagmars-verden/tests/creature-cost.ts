/** What a call costs, in units of a plain loop over 4000 sines, 0.054 ms on an idle machine: a busy one slows both alike. The best of many short runs, taken in turn, so that one that is interrupted does not count. */
export function cost(one: () => void): number {
  const v = new Float32Array(4000), time = (f: () => void) => { const t = performance.now(); for (let i = 0; i < 5; i++) f(); return performance.now() - t; };
  let mine = Infinity, plain = Infinity;
  for (let k = 0; k < 60; k++) { mine = Math.min(mine, time(one)); plain = Math.min(plain, time(() => { for (let i = 0; i < v.length; i++) v[i] = Math.sin(i * 0.01 + v[i]!); })); }
  return mine / plain;
}
/** As much as 0.6 ms of it: what one creature may take of a picture. */
export const CHEAP = 11;

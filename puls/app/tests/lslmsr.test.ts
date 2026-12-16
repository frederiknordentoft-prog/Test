import { describe, expect, it } from 'vitest';
import { alphaFor, cost, houseByOutcome, MARGIN, maxLoss, prices, probs, rawSell, sellValue, sharesFor } from '../src/engine/lslmsr';

const rnd = (() => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
})();

describe('LS-LMSR', () => {
  it('gives the set overround at 50/50 for any number of outcomes', () => {
    for (const n of [2, 3, 5, 8]) {
      const a = alphaFor(n);
      const p = prices(Array(n).fill(100_000), a);
      expect(p.reduce((s, x) => s + x, 0)).toBeCloseTo(1 + MARGIN, 6);
    }
  });

  it('analytic prices equal the numeric gradient of the cost function', () => {
    const a = alphaFor(3);
    const q = [120_000, 95_000, 101_000];
    const p = prices(q, a);
    for (let i = 0; i < 3; i++) {
      const r = q.slice();
      r[i] += 1e-3;
      expect(p[i]).toBeCloseTo((cost(r, a) - cost(q, a)) / 1e-3, 4);
    }
  });

  it('probabilities sum to 1', () => {
    const p = probs([130_000, 90_000], alphaFor(2));
    expect(p[0] + p[1]).toBeCloseTo(1, 12);
  });

  it('a 1.000 kr buy at 50/50 with q0 = 100.000 moves JA to about 56 %', () => {
    const a = alphaFor(2);
    const q = [100_000, 100_000];
    const s = sharesFor(q, a, 0, 1000);
    expect(cost([q[0] + s, q[1]], a) - cost(q, a)).toBeCloseTo(1000, 6);
    expect(probs([q[0] + s, q[1]], a)[0]).toBeCloseTo(0.559, 3);
  });

  it('never loses more than C(q0) − q0 = MARGIN × q0, whatever the order flow', () => {
    const a = alphaFor(2);
    const q0 = [100_000, 100_000];
    const bound = maxLoss(q0, a);
    expect(bound).toBeCloseTo(MARGIN * 100_000, 0);
    for (let run = 0; run < 20; run++) {
      const q = q0.slice();
      let cash = 0;
      const bias = rnd();
      for (let k = 0; k < 400; k++) {
        const i = rnd() < bias ? 0 : 1;
        const kr = 50 + rnd() * 950;
        q[i] += sharesFor(q, a, i, kr);
        cash += kr;
      }
      for (const r of houseByOutcome(q, q0, cash)) expect(r).toBeGreaterThan(-bound - 1e-6);
    }
  });

  it('raw buy-then-sell is free (path independence); selling at probability is not', () => {
    const a = alphaFor(2);
    const q = [110_000, 100_000];
    const s = sharesFor(q, a, 0, 500);
    const q2 = [q[0] + s, q[1]];
    expect(rawSell(q2, a, 0, s)).toBeCloseTo(500, 6);
    const back = sellValue(q2, a, 0, s);
    expect(back).toBeLessThan(500);
    expect(back).toBeGreaterThan(500 / (1 + MARGIN));
  });
});

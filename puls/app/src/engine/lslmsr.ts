// LS-LMSR (Othman, Pennock, Reeves & Sandholm): a cost-function market maker whose
// liquidity b = α·Σq grows with volume. Prices sum to 1 + overround; the overround is
// the house margin. Quantities q include the house's virtual seed q0.

// 5 % at 50/50. Margins shrink at skewed prices and price impact costs the house: with the
// cash-out fee below, the whole book lands at about 4 % of handle (a week of new flow alone
// at about 4,8 %). At 4 % overround and no fee the book landed near 3 %.
export const MARGIN = 0.05;

/** Fee on cash-outs, taken from what the customer receives. Holding to settlement is free. */
export const CASHOUT_FEE = 0.02;

/** α that gives `margin` overround when all outcomes are equally likely. */
export const alphaFor = (n: number, margin = MARGIN) => margin / (n * Math.log(n));

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export function cost(q: number[], a: number): number {
  const b = a * sum(q);
  const m = Math.max(...q) / b;
  let s = 0;
  for (const x of q) s += Math.exp(x / b - m);
  return b * (m + Math.log(s));
}

/** Marginal price of one contract of each outcome (pays 1 kr if it wins). */
export function prices(q: number[], a: number): number[] {
  const Q = sum(q);
  const b = a * Q;
  const m = Math.max(...q) / b;
  const e = q.map((x) => Math.exp(x / b - m));
  const S = sum(e);
  const W = q.reduce((s, x, i) => s + x * e[i], 0);
  const lnS = m + Math.log(S);
  return e.map((ei) => a * lnS + (Q * ei - W) / (Q * S));
}

/** Prices normalised to sum to 1: what the app shows as probability. */
export function probs(q: number[], a: number): number[] {
  const p = prices(q, a);
  const s = sum(p);
  return p.map((x) => x / s);
}

/** Contracts of outcome i that `kr` buys. */
export function sharesFor(q: number[], a: number, i: number, kr: number): number {
  if (kr <= 0) return 0;
  const c0 = cost(q, a);
  const r = q.slice();
  let lo = 0;
  let hi = kr * 4;
  r[i] = q[i] + hi;
  while (cost(r, a) - c0 < kr) {
    hi *= 2;
    r[i] = q[i] + hi;
  }
  for (let k = 0; k < 64; k++) {
    const mid = (lo + hi) / 2;
    r[i] = q[i] + mid;
    if (cost(r, a) - c0 > kr) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** Raw LS-LMSR refund for selling `shares` of outcome i (path-independent). */
export function rawSell(q: number[], a: number, i: number, shares: number): number {
  const r = q.slice();
  r[i] -= shares;
  return cost(q, a) - cost(r, a);
}

/**
 * Cash-out pays the raw refund divided by the current price sum, i.e. contracts are
 * sold at probability, not at price. The spread equals the overround, so a round trip
 * still pays the house margin.
 */
export function sellValue(q: number[], a: number, i: number, shares: number): number {
  return rawSell(q, a, i, shares) / sum(prices(q, a));
}

/** House result per outcome: cash taken in minus contracts owed if that outcome wins. */
export function houseByOutcome(q: number[], q0: number[], cash: number): number[] {
  return q.map((x, i) => cash - (x - q0[i]));
}

/** Upper bound on the house's loss in a fresh market: C(q0) − q0 = margin · q0. */
export const maxLoss = (q0: number[], a: number) => cost(q0, a) - Math.max(...q0);

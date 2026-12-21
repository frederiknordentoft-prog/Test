/**
 * Two ways to take a bet behind one interface.
 *
 * Maker: LS-LMSR (Othman et al.). The house quotes a price and is the counterparty; depth b = α·Σq grows with volume.
 *   In closed form the price of outcome i is its probability plus α times the entropy of the market,
 *   so the margin is the same for every outcome and largest when the outcome is most uncertain.
 * Pool: stakes share the pot less a rake. The only form open to bets on asset prices.
 *
 * Books are immutable: a trade returns a new one.
 */
export const MARGIN = 0.05; // overround when all outcomes are equally likely
export const FEE = 0.02; // on cash-outs; holding to settlement is free
export const RAKE = 0.04;

export interface Book {
  kind: 'maker' | 'pool';
  q: number[]; // maker: contracts outstanding, house seed included. pool: kroner staked
  seed: number; // the house's own contracts per outcome
  cash: number; // kroner taken in, less cash-outs paid
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const alpha = (n: number) => MARGIN / (n * Math.log(n));
const depth = (q: number[]) => alpha(q.length) * sum(q);
const add = (q: number[], i: number, x: number) => q.map((v, k) => (k === i ? v + x : v));

export const softmax = (xs: number[]) => {
  const top = Math.max(...xs);
  const e = xs.map((x) => Math.exp(x - top));
  const s = sum(e);
  return e.map((x) => x / s);
};

/** What the house would have collected to reach q. */
const cost = (q: number[]) => {
  const b = depth(q),
    top = Math.max(...q);
  return top + b * Math.log(sum(q.map((x) => Math.exp((x - top) / b))));
};

/** The house's cut per contract: α times the entropy. */
const cut = (p: number[]) => alpha(p.length) * -sum(p.map((x) => (x > 0 ? x * Math.log(x) : 0)));

export const chance = ({ kind, q }: Book) => {
  if (kind === 'maker') return softmax(q.map((x) => x / depth(q)));
  const pot = sum(q);
  return q.map((x) => x / pot);
};

/** Kroner today for 1 krone if the outcome wins. 1 / price is the decimal odds. */
export const prices = (b: Book) => {
  const p = chance(b);
  return b.kind === 'maker' ? p.map((x) => x + cut(p)) : p.map((x) => x / (1 - RAKE));
};

/** A book that stands at `start` after `volume` kroner of bets. */
export function open(kind: Book['kind'], start: number[], volume: number, seed: number): Book {
  if (kind === 'pool') return { kind, q: start.map((p) => p * volume), seed: 0, cash: volume };
  const n = start.length,
    a = alpha(n);
  const logs = start.map(Math.log);
  const level = volume + cost(start.map(() => seed));
  const b = (a * n * level) / (1 - a * sum(logs));
  return { kind, q: logs.map((l) => level + b * l), seed, cash: volume };
}

/** What `units` of outcome i pay if it wins: contracts pay 1 kr each, pool stakes their share of the pot. */
export const payout = (b: Book, i: number, units: number) =>
  b.kind === 'maker' ? units : (units / b.q[i]) * sum(b.q) * (1 - RAKE);

export function buy(b: Book, i: number, kr: number): { book: Book; units: number } {
  let units = kr;
  if (b.kind === 'maker') {
    // Newton from above on a convex cost, so it closes in without overshooting
    const target = cost(b.q) + kr;
    units = kr / prices(b)[i];
    for (let k = 0; k < 6; k++) {
      const q = add(b.q, i, units);
      units -= (cost(q) - target) / prices({ ...b, q })[i];
    }
  }
  return { book: { ...b, q: add(b.q, i, units), cash: b.cash + kr }, units };
}

/** Cash-out at probability, not price, less the fee: a round trip still pays the margin. Pools can't be sold. */
export function sell(b: Book, i: number, units: number): { book: Book; kr: number } | null {
  if (b.kind === 'pool') return null;
  const q = add(b.q, i, -units);
  const kr = ((cost(b.q) - cost(q)) / sum(prices(b))) * (1 - FEE);
  return { book: { ...b, q, cash: b.cash - kr }, kr };
}

/** The house's result per outcome, should it win. */
export const results = (b: Book) => b.q.map((x) => (b.kind === 'maker' ? b.cash - (x - b.seed) : b.cash * RAKE));

export const expected = (b: Book) => sum(chance(b).map((p, i) => p * results(b)[i]));

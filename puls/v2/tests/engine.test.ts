import { expect, test } from 'vitest';
import { buy, chance, expected, FEE, MARGIN, open, payout, prices, RAKE, results, sell } from '../src/engine';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

test.each([[[0.5, 0.5]], [[0.14, 0.86]], [[0.38, 0.27, 0.21, 0.08, 0.06]]])('a book opens at %j', (start) => {
  const b = open('maker', start, 1_000_000, 100_000);
  chance(b).forEach((p, i) => expect(p).toBeCloseTo(start[i], 10));
});

test('the overround is the margin at even odds and never more', () => {
  expect(sum(prices(open('maker', [0.5, 0.5], 1e6, 1e5)))).toBeCloseTo(1 + MARGIN, 10);
  const skewed = sum(prices(open('maker', [0.05, 0.95], 1e6, 1e5)));
  expect(skewed).toBeGreaterThan(1);
  expect(skewed).toBeLessThan(1 + MARGIN);
});

test('the price is what the next krone pays', () => {
  const b = open('maker', [0.3, 0.7], 1e6, 1e5);
  expect(0.01 / buy(b, 0, 0.01).units).toBeCloseTo(prices(b)[0], 5);
});

test('one order costs the same as the same order in parts', () => {
  const b = open('maker', [0.3, 0.7], 2e5, 1e5);
  const whole = buy(b, 0, 1000);
  const half = buy(b, 0, 500);
  expect(half.units + buy(half.book, 0, 500).units).toBeCloseTo(whole.units, 6);
});

test('buying and selling at once costs the margin and the fee', () => {
  const b = open('maker', [0.5, 0.5], 1e6, 1e5);
  const { book, units } = buy(b, 0, 100);
  expect(sell(book, 0, units)!.kr).toBeCloseTo((100 / (1 + MARGIN)) * (1 - FEE), 2);
});

test('the house can lose at most the margin of its seed on a new market', () => {
  let b = open('maker', [0.5, 0.5], 0, 1e5);
  for (let k = 0; k < 400; k++) b = buy(b, 0, 1000).book;
  expect(Math.min(...results(b))).toBeGreaterThanOrEqual(-MARGIN * 1e5 - 1e-6);
});

test('a pool pays out its pot less the rake, and the house cannot lose', () => {
  const { book, units } = buy(open('pool', [0.4, 0.6], 1e5, 0), 0, 1000);
  expect(payout(book, 0, book.q[0])).toBeCloseTo(book.cash * (1 - RAKE), 6);
  expect(payout(book, 0, units)).toBeGreaterThan(1000);
  expect(expected(book)).toBeCloseTo(book.cash * RAKE, 6);
  expect(sell(book, 0, units)).toBeNull();
});

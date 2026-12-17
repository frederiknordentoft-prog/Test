import { describe, expect, test } from 'vitest';
import { CASHOUT_FEE } from '../src/engine/lslmsr';
import { buy, deposit, house, init, POOL_RAKE, potTotal, price, prob, quote, S, sell, sellQuote, settle, signUp, skipToNext, valueOf } from '../src/state/store';

describe('account and cash-out', () => {
  test('buying needs an account, then money on it', () => {
    init();
    expect(quote('hvid-jul', 0, 100).error).toBe('Opret en konto for at købe');
    signUp(10_000, 'Måned');
    expect(quote('hvid-jul', 0, 100).error).toBe('Ikke nok saldo');
    deposit(1000);
    expect(quote('hvid-jul', 0, 100).error).toBeUndefined();
  });

  test('a cash-out pays the value at probability less the fee; the house keeps the fee', () => {
    init();
    signUp(10_000, 'Måned');
    deposit(1000);
    buy('hvid-jul', 0, 500);
    const m = S.byId['hvid-jul'];
    const q = sellQuote(S.positions[0]);
    const cash = m.cash;
    const got = sell('hvid-jul', 0);
    expect(q.fee).toBeCloseTo(q.gross * CASHOUT_FEE, 6);
    expect(got).toBeCloseTo(q.net, 6);
    expect(cash - m.cash).toBeCloseTo(q.net, 6);
    expect(S.balance).toBeCloseTo(500 + q.net, 6);
  });
});

describe('fixed series', () => {
  test('every series has one open round that closes in the future', () => {
    init();
    expect(S.series.length).toBeGreaterThan(0);
    for (const s of S.series) {
      expect(S.byId[s.cur].result).toBeNull();
      expect(s.close).toBeGreaterThan(Date.now());
      expect(s.past.length).toBe(14);
    }
  });

  test('fast-forward settles the next round, pays the holder and opens the next round', () => {
    init();
    signUp(10_000, 'Måned');
    deposit(1000);
    const s = S.series.filter((x) => !x.def.pool).reduce((a, b) => (b.close < a.close ? b : a));
    const mid = s.cur;
    buy(mid, 0, 200);
    const shares = S.positions[0].shares;
    const before = S.balance;
    const past = s.past.length;
    for (let k = 0; k < 5 && S.byId[mid].result === null; k++) skipToNext(); // a pool round may close first
    const m = S.byId[mid];
    expect(m.result).not.toBeNull();
    expect(m.measured).toBeTruthy();
    expect(s.cur).not.toBe(mid);
    expect(S.byId[s.cur].result).toBeNull();
    expect(s.past.length).toBe(past + 1);
    expect(s.past[s.past.length - 1].yes).toBe(m.result === 0);
    expect(S.balance).toBeCloseTo(before + (m.result === 0 ? shares : 0), 6);
    expect(S.positions.length).toBe(0);
  });

  test('a settled value sits on the side of the line its outcome says', () => {
    init();
    for (let k = 0; k < 20; k++) skipToNext();
    for (const s of S.series) for (const r of s.past) expect(r.value > s.def.line).toBe(r.yes);
  });
});

describe('pool bets', () => {
  test('the quote pays the pot less the rake, split by stake', () => {
    init();
    signUp(10_000, 'Måned');
    deposit(2000);
    const m = S.byId['btc-eth'];
    const pot = m.pot!.slice();
    const total = pot.reduce((s, x) => s + x, 0);
    const q = quote('btc-eth', 0, 500);
    expect(q.shares).toBeCloseTo((500 / (pot[0] + 500)) * (total + 500) * (1 - POOL_RAKE), 6);
    expect(q.after).toBeCloseTo((pot[0] + 500) / (total + 500), 9);
    expect(prob(m)[0]).toBeCloseTo(pot[0] / total, 9);
    expect(price(m).reduce((s, x) => s + x, 0)).toBeCloseTo(1 / (1 - POOL_RAKE), 9);
  });

  test('a stake goes into the pot, cannot be sold, and settles at the closing split', () => {
    init();
    signUp(10_000, 'Måned');
    deposit(2000);
    const m = S.byId['btc-eth'];
    buy('btc-eth', 1, 400);
    expect(m.pot![1]).toBeGreaterThan(400);
    expect(sell('btc-eth', 1)).toBe(0);
    expect(S.positions[0].shares).toBe(400);
    expect(valueOf(S.positions[0])).toBeCloseTo(400 * (1 - POOL_RAKE), 6);
    const total = potTotal(m);
    const expected = (400 / m.pot![1]) * total * (1 - POOL_RAKE);
    const before = S.realized;
    settle(m, 1);
    expect(S.balance).toBeCloseTo(1600 + expected, 6);
    expect(S.realized - before).toBeCloseTo(total * POOL_RAKE, 6);
  });

  test('the house cannot lose on a pool', () => {
    init();
    const row = house().rows.find((r) => r.m.def.id === 'c25-bedst')!;
    expect(row.worst).toBeGreaterThan(0);
    expect(row.worst).toBeCloseTo(potTotal(row.m) * POOL_RAKE, 6);
  });
});

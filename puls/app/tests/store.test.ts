import { describe, expect, test } from 'vitest';
import { CASHOUT_FEE } from '../src/engine/lslmsr';
import { buy, deposit, init, quote, S, sell, sellQuote, signUp } from '../src/state/store';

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

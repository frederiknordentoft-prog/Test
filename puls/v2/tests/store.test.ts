import { beforeEach, expect, test } from 'vitest';
import { chance, expected, MARGIN, prices, results } from '../src/engine';
import { DAY } from '../src/format';
import { MARKETS, SAID, WORD_MARKETS } from '../src/markets';
import { closing, measured, SERIES } from '../src/series';
import { advance, advanceToNext, advanceWeek, nextClose } from '../src/sim';
import {
  cashOut,
  chanceAt,
  comboPrice,
  deposit,
  isOpen,
  MAX_BET,
  MAX_MARKET,
  MAX_WIN,
  now,
  openAccount,
  pause,
  place,
  reset,
  room,
  settle,
  startSpeech,
  toggleLeg,
  useStore,
  valueOf,
} from '../src/store';

const s = () => useStore.getState();
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

beforeEach(() => {
  reset();
  openAccount(20_000);
  deposit(20_000);
});

test('every market opens at its stated chance, 24 h change and a future close', () => {
  for (const m of Object.values(s().markets)) {
    const p = chance(m.book),
      stated = typeof m.p === 'number' ? [m.p, 1 - m.p] : Object.values(m.p);
    expect(total(stated), m.id).toBeCloseTo(1, 6);
    p.forEach((x, i) => expect(x, m.id).toBeCloseTo(stated[i], 6));
    if (m.day !== undefined) expect(100 * (p[0] - chanceAt(m, 0, now() - DAY)), m.id).toBeCloseTo(m.day, -0.5);
    expect(m.close, m.id).toBeGreaterThan(now());
  }
  expect(new Set([...MARKETS, ...WORD_MARKETS].map((m) => m.id)).size).toBe(MARKETS.length + WORD_MARKETS.length);
});

test('a winning single pays its contracts, a losing one nothing', () => {
  place([{ id: 'hvid-jul', i: 0 }], 500);
  const won = place([{ id: 'hvid-jul', i: 1 }], 500)!;
  settle({ 'hvid-jul': 1 });
  expect(s().bets.map((b) => b.end!.how)).toEqual(['Vundet', 'Tabt']);
  expect(s().account!.balance).toBeCloseTo(19_000 + won.units, 6);
});

test('a round trip costs the margin and the fee', () => {
  const bet = place([{ id: 'hvid-jul', i: 0 }], 1_000)!;
  cashOut(bet.id);
  expect(s().account!.balance).toBeLessThan(20_000 - 1_000 * 0.03);
  expect(s().account!.balance).toBeGreaterThan(20_000 - 1_000 * 0.15);
  cashOut(bet.id);
  expect(s().bets[0].end!.how).toBe('Lukket');
});

test('a combo multiplies the prices and pays only when every leg wins', () => {
  const legs = [
    { id: 'hvid-jul', i: 0 },
    { id: 'kongen-ai', i: 0 },
  ];
  const price = comboPrice(s(), legs),
    bet = place(legs, 100)!;
  expect(bet.units).toBeCloseTo(100 / price, 6);
  const before = valueOf(s(), bet)!;
  settle({ 'hvid-jul': 0 });
  expect(valueOf(s(), s().bets[0])!).toBeGreaterThan(before);
  settle({ 'kongen-ai': 0 });
  expect(s().account!.balance).toBeCloseTo(19_900 + bet.units, 6);
  place(
    [
      { id: 'kongen-zelenskyj', i: 0 },
      { id: 'storm', i: 0 },
    ],
    100,
  );
  settle({ storm: 1 });
  expect(s().bets[0].end).toMatchObject({ how: 'Tabt', kr: 0 });
});

test('a combo takes one leg per event and no pools', () => {
  toggleLeg('kongen-ai', 0);
  toggleLeg('kongen-zelenskyj', 0);
  expect(s().slip).toEqual([{ id: 'kongen-zelenskyj', i: 0 }]);
  toggleLeg('hvid-jul', 1);
  toggleLeg(Object.values(s().markets).find((m) => m.pool)!.id, 0);
  expect(s().slip).toHaveLength(2);
  toggleLeg('hvid-jul', 1);
  expect(s().slip).toHaveLength(1);
});

test('limits: per bet, per market, per combo win, deposits and a pause', () => {
  const leg = [{ id: 'hvid-jul', i: 0 }];
  expect(place(leg, MAX_BET + 1)).toBeNull();
  for (let k = 0; k < MAX_MARKET / MAX_BET; k++) expect(place(leg, MAX_BET)).not.toBeNull();
  expect(room(s(), leg)).toBe(0);
  const open = Object.values(s().markets)
    .filter((m) => !m.pool && !m.event)
    .slice(0, 5);
  const long = open.map((m) => {
    const p = chance(m.book);
    return { id: m.id, i: p.indexOf(Math.min(...p)) };
  });
  expect(room(s(), long) / comboPrice(s(), long)).toBeLessThanOrEqual(MAX_WIN);
  deposit(1);
  expect(s().account!.deposited).toBe(20_000);
  pause();
  expect(place([{ id: 'kongen-ai', i: 0 }], 100)).toBeNull();
});

test('a series settles on the number in its history and opens the next round', () => {
  const first = nextClose(),
    serie = SERIES.find((x) => x.id === first.serie)!;
  advanceToNext();
  const closed = s().markets[first.id];
  expect(closed.winner).toBe(Number(measured(serie, first.close) <= serie.line));
  expect(closing(serie, now(), -1)).toBe(first.close);
  expect(Object.values(s().markets).filter((m) => m.serie === serie.id && isOpen(m))).toHaveLength(1);
});

test('past rounds land on JA about as often as the odds say', () => {
  for (const x of SERIES) {
    const ja =
      Array.from({ length: 400 }, (_, k) => measured(x, closing(x, now(), -1 - k)) > x.line).filter(Boolean).length /
      400;
    expect(ja, x.id).toBeGreaterThan(x.p - 0.1);
    expect(ja, x.id).toBeLessThan(x.p + 0.1);
  }
});

test('the book holds about 4 % after a simulated week', () => {
  advanceWeek();
  const { markets, settled } = s();
  const books = Object.values(markets);
  const staked = total(books.map((m) => m.volume));
  const result = settled.maker + settled.pool + total(books.filter(isOpen).map((m) => expected(m.book)));
  expect(result / staked).toBeGreaterThan(0.03);
  expect(result / staked).toBeLessThan(0.05);
  for (const m of books.filter((x) => isOpen(x) && !x.pool))
    expect(Math.min(...results(m.book)), m.id).toBeGreaterThan(-MARGIN * m.book.seed - 1);
});

test('the speech opens fresh words only after they settled', () => {
  const [id] = Object.keys(SAID);
  place([{ id, i: 0 }], 100);
  startSpeech();
  expect(s().bets[0].end).toBeUndefined();
  settle({ [id]: 0 });
  startSpeech();
  expect(isOpen(s().markets[id])).toBe(true);
  expect(s().bets[0].end!.how).toBe('Vundet');
});

test('advancing a day keeps prices valid', () => {
  advance(DAY);
  for (const m of Object.values(s().markets).filter(isOpen))
    for (const x of prices(m.book)) expect(x > 0 && x < 1.1, m.id).toBe(true);
});

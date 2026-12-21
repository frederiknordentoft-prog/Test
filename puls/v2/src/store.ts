import { create } from 'zustand';
import * as engine from './engine';
import { closeTime, DAY } from './format';
import { gauss, pick, seeded } from './random';
import { MARKETS, TRADERS, WORD_MARKETS, type Info } from './markets';
import { measured, roundOf, SERIES } from './series';

export interface Trade {
  t: number;
  i: number;
  kr: number;
  who: string;
} // kr below 0 is a cash-out
export interface Point {
  t: number;
  p: number[];
}

export interface Market extends Info {
  outcomes: string[];
  book: engine.Book;
  close: number;
  history: Point[]; // append-only and shared between versions of the market, as is trades
  trades: Trade[];
  winner?: number;
}

export interface Leg {
  id: string;
  i: number;
  price: number;
}
export interface Bet {
  id: number;
  t: number;
  legs: Leg[]; // one for a single, more for a combo
  stake: number;
  units: number; // kroner paid if it wins; for pools the stake, which buys a share of the pot
  end?: { t: number; kr: number; how: 'Vundet' | 'Tabt' | 'Lukket' };
}

export interface Account {
  balance: number;
  limit: number;
  deposited: number;
  pausedUntil: number;
}

export const MAX_BET = 1_000; // kr per bet
export const MAX_MARKET = 5_000; // kr per customer in one market
export const MAX_WIN = 50_000; // kr per combo: the house carries it alone, with no market to lay it off in
export const MAX_LEGS = 6;

interface State {
  lead: number; // ms the demo clock is ahead of the real one
  markets: Record<string, Market>;
  bets: Bet[];
  slip: { id: string; i: number }[];
  account: Account | null;
  asOdds: boolean;
  speech: number | null; // when the replay of the New Year speech began
  combos: { staked: number; expected: number }; // the crowd's and the customer's
  settled: { maker: number; pool: number }; // the house's result on closed markets
}

/** The demo is set in the days before New Year, whenever it is shown. */
const START = Math.min(Date.now(), +new Date('2026-12-30T12:00'));

function pastOf(p: number[], day: number | undefined, now: number, span: number, rnd: () => number): Point[] {
  const N = 480;
  const walk = p.map(() => 0);
  const points: Point[] = [{ t: now, p }];
  let shift = 0,
    reached = day === undefined; // moves the first outcome so that it changed by `day` over the last 24 hours
  for (let k = 1; k <= N; k++) {
    const age = span * (k / N) ** 3,
      dt = (age - span * ((k - 1) / N) ** 3) / DAY;
    walk.forEach(
      (w, i) =>
        (walk[i] =
          w * (1 - 0.015 * dt) + 0.16 * Math.sqrt(dt) * gauss(rnd) + (rnd() < 0.12 * dt ? 0.35 * gauss(rnd) : 0)),
    );
    const free = engine.softmax(p.map((x, i) => Math.log(x) + walk[i]));
    if (!reached) {
      const logit = (x: number) => Math.log(x / (1 - x));
      const target = Math.min(0.99, Math.max(0.01, p[0] - day! / 100));
      shift = (logit(target) - logit(free[0])) * Math.min(1, age / DAY);
      reached = age >= DAY;
    }
    points.push({ t: now - age, p: engine.softmax(free.map((x, i) => Math.log(x) + (i ? 0 : shift))) });
  }
  return points.reverse();
}

export function openMarket(info: Info, now: number): Market {
  const rnd = seeded(info.id);
  const outcomes = typeof info.p === 'number' ? ['JA', 'NEJ'] : Object.keys(info.p);
  const p = typeof info.p === 'number' ? [info.p, 1 - info.p] : Object.values(info.p);
  const kind = info.pool ? 'pool' : 'maker';
  const history = pastOf(p, info.day, now, info.serie ? 6 * DAY : 60 * DAY, rnd);
  const trades = Array.from({ length: 60 }, (_, k): Trade => ({
    t: now - 30 * DAY * ((60 - k) / 60) ** 5,
    i: rnd() < p[0] ? 0 : Math.floor(rnd() * p.length),
    kr: (rnd() < 0.15 ? -1 : 1) * Math.min(MAX_BET, Math.round(4 * Math.exp(gauss(rnd) + 1)) * 10),
    who: TRADERS[Math.floor(rnd() * TRADERS.length)],
  }));
  return {
    ...info,
    outcomes,
    book: engine.open(kind, p, info.volume, Math.max(4_000, info.volume * 0.02)),
    close: closeTime(info.closes),
    history,
    trades,
  };
}

const index = (list: Market[]) => Object.fromEntries(list.map((m) => [m.id, m]));

const initial = (): State => ({
  lead: START - Date.now(),
  markets: index(
    [...MARKETS, ...WORD_MARKETS, ...SERIES.map((s) => roundOf(s, START))]
      .map((i) => openMarket(i, START))
      .filter((m) => m.close > START),
  ),
  bets: [],
  slip: [],
  account: null,
  asOdds: false,
  speech: null,
  combos: { staked: 2_900_000, expected: 2_900_000 * 0.12 }, // before the demo began; what follows is computed
  settled: { maker: 0, pool: 0 },
});

export const useStore = create<State>(initial);
const { getState: get, setState: set } = useStore;
export const reset = () => set(initial());

export const now = () => Date.now() + get().lead;

// Reading

export const isOpen = (m: Market) => m.winner === undefined;
/** The chance of outcome i; certain once settled. */
export const chanceOf = (m: Market, i: number) => (isOpen(m) ? engine.chance(m.book)[i] : Number(m.winner === i));
/** The named outcome that leads: JA for a yes/no market, never »Andet«. */
export const leader = (m: Market) => {
  if (typeof m.p === 'number') return 0;
  const p = engine.chance(m.book).map((x, i) => (m.outcomes[i] === 'Andet' ? 0 : x));
  return p.indexOf(Math.max(...p));
};

export function chanceAt(m: Market, i: number, t: number) {
  let lo = 0,
    hi = m.history.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (m.history[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return m.history[lo].p[i];
}
export const dayChange = (m: Market, i: number) => 100 * (engine.chance(m.book)[i] - chanceAt(m, i, now() - DAY));

export const comboPrice = (s: State, legs: { id: string; i: number }[]) =>
  legs.reduce((x, l) => x * engine.prices(s.markets[l.id].book)[l.i], 1);

/** What the bet pays if it wins. */
export const winOf = (s: State, b: Bet) =>
  b.legs.length > 1 ? b.units : engine.payout(s.markets[b.legs[0].id].book, b.legs[0].i, b.units);

/** What the customer would get for it now, or null when it can't be sold. */
export function valueOf(s: State, b: Bet): number | null {
  const [{ id, i }] = b.legs;
  if (b.legs.length === 1)
    return isOpen(s.markets[id]) ? (engine.sell(s.markets[id].book, i, b.units)?.kr ?? null) : null;
  return b.units * b.legs.reduce((x, l) => x * chanceOf(s.markets[l.id], l.i), 1) * (1 - engine.FEE);
}

/** The most the customer may stake on these outcomes now. */
export function room(s: State, legs: { id: string; i: number }[]) {
  if (!s.account) return MAX_BET;
  const inMarket = s.bets
    .filter((b) => !b.end && b.legs.some((l) => l.id === legs[0]?.id))
    .reduce((x, b) => x + b.stake, 0);
  const cap = legs.length > 1 ? MAX_WIN * comboPrice(s, legs) : MAX_MARKET - inMarket;
  return Math.max(0, Math.floor(Math.min(MAX_BET, cap, s.account.balance)));
}

// Trading

/** Applies a trade and logs it. Pure but for the two append-only logs. */
export function trade(m: Market, book: engine.Book, log: Trade): Market {
  m.history.push({ t: Math.max(log.t, m.history.at(-1)!.t), p: engine.chance(book) });
  m.trades.push(log);
  return { ...m, book, volume: m.volume + Math.abs(log.kr) };
}

const pay = (a: Account | null, kr: number) => a && { ...a, balance: a.balance + kr };
let nextBet = 1;

export function place(legs: { id: string; i: number }[], stake: number): Bet | null {
  const s = get(),
    t = now();
  if (
    !s.account ||
    t < s.account.pausedUntil ||
    stake < 1 ||
    stake > room(s, legs) ||
    !legs.every((l) => isOpen(s.markets[l.id]))
  )
    return null;
  const priced = legs.map((l) => ({ ...l, price: engine.prices(s.markets[l.id].book)[l.i] }));
  const bet: Bet = { id: nextBet++, t, legs: priced, stake, units: 0 };
  if (legs.length === 1) {
    const { id, i } = legs[0],
      { book, units } = engine.buy(s.markets[id].book, i, stake);
    bet.units = units;
    bet.legs[0].price = s.markets[id].pool ? priced[0].price : stake / units;
    set({ markets: { ...s.markets, [id]: trade(s.markets[id], book, { t, i, kr: stake, who: 'Dig' }) } });
  } else {
    bet.units = stake / comboPrice(s, legs);
    set({ slip: [], combos: withCombo(s, legs, stake) });
  }
  set({ bets: [bet, ...s.bets], account: pay(s.account, -stake) });
  return bet;
}

/** Combos sit in the house's own ledger: the margins of the legs multiply. */
export const withCombo = (s: State, legs: { id: string; i: number }[], stake: number) => {
  const fair = legs.reduce((x, l) => x * chanceOf(s.markets[l.id], l.i), 1);
  return { staked: s.combos.staked + stake, expected: s.combos.expected + stake * (1 - fair / comboPrice(s, legs)) };
};

export function cashOut(id: number) {
  const s = get(),
    t = now(),
    bet = s.bets.find((b) => b.id === id)!,
    kr = valueOf(s, bet);
  if (bet.end || kr === null) return;
  if (bet.legs.length === 1) {
    const [leg] = bet.legs,
      m = s.markets[leg.id];
    set({
      markets: {
        ...s.markets,
        [m.id]: trade(m, engine.sell(m.book, leg.i, bet.units)!.book, { t, i: leg.i, kr: -kr, who: 'Dig' }),
      },
    });
  }
  set({
    bets: s.bets.map((b) => (b === bet ? { ...b, end: { t, kr, how: 'Lukket' } } : b)),
    account: pay(s.account, kr),
  });
}

/** Adds or removes a leg. One per event, and no pools: their odds are unknown until they close. */
export function toggleLeg(id: string, i: number) {
  const { slip, markets } = get();
  if (slip.some((l) => l.id === id && l.i === i)) return set({ slip: slip.filter((l) => l.id !== id) });
  const event = (x: string) => markets[x].event ?? x;
  const rest = slip.filter((l) => event(l.id) !== event(id));
  if (!markets[id].pool && rest.length < MAX_LEGS) set({ slip: [...rest, { id, i }] });
}

/** Closes markets, pays every bet they decide at once (§ 9) and opens the next round of a series. */
export function settle(winners: Record<string, number>) {
  const s = get(),
    t = now();
  const markets = { ...s.markets },
    settled = { ...s.settled };
  for (const [id, winner] of Object.entries(winners)) {
    const m = { ...markets[id], winner };
    markets[id] = m;
    m.history.push({ t, p: m.outcomes.map((_, i) => Number(i === winner)) });
    settled[m.book.kind] += engine.results(m.book)[winner];
    const serie = SERIES.find((x) => x.id === m.serie);
    if (serie) {
      const next = openMarket(roundOf(serie, Math.max(t, m.close)), t);
      markets[next.id] = next;
    }
  }
  let won = 0;
  const bets = s.bets.map((b): Bet => {
    if (b.end) return b;
    const lost = b.legs.some((l) => markets[l.id].winner !== undefined && markets[l.id].winner !== l.i);
    if (!lost && b.legs.some((l) => isOpen(markets[l.id]))) return b;
    const kr = lost ? 0 : winOf({ ...s, markets }, b);
    won += kr;
    return { ...b, end: { t, kr, how: lost ? 'Tabt' : 'Vundet' } };
  });
  set({ markets, settled, bets, account: pay(s.account, won), slip: s.slip.filter((l) => isOpen(markets[l.id])) });
}

/** The outcome of a market that has closed: measured for a series, drawn at its own odds otherwise. */
export function outcomeOf(m: Market) {
  const serie = SERIES.find((x) => x.id === m.serie);
  return serie ? Number(measured(serie, m.close) <= serie.line) : pick(engine.chance(m.book));
}

// The customer

export const openAccount = (limit: number) => set({ account: { balance: 0, limit, deposited: 0, pausedUntil: 0 } });
export const deposit = (kr: number) => {
  const a = get().account!;
  if (kr > 0 && a.deposited + kr <= a.limit)
    set({ account: { ...a, balance: a.balance + kr, deposited: a.deposited + kr } });
};
export const pause = () => set({ account: { ...get().account!, pausedUntil: now() + DAY } });

/** Starts the replay of the New Year speech, with fresh word markets if it has run before. */
export function startSpeech() {
  const t = now();
  set(({ markets }) => ({
    speech: t,
    markets: {
      ...markets,
      ...index(WORD_MARKETS.filter((i) => !markets[i.id] || !isOpen(markets[i.id])).map((i) => openMarket(i, t))),
    },
  }));
}

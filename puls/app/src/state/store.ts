import { useSyncExternalStore } from 'react';
import { alphaFor, CASHOUT_FEE, houseByOutcome, maxLoss, prices, probs, sellValue, sharesFor } from '../engine/lslmsr';
import { DEFS, MarketDef, SPEECH_SECONDS, TRADERS } from '../data/markets';
import { fmtVal, SerieDef, SERIES, shift, tickOf } from '../data/series';

export const LIMIT_TRADE = 1000;
export const LIMIT_MARKET = 5000; // per customer per market (net stake)
export type Period = 'Dag' | 'Uge' | 'Måned';
export const TAX = 0.28;
/** The house's take from a pool bet: stakes share the pot, and winners split it less this. */
export const POOL_RAKE = 0.04;

export interface Point { t: number; p: number[] }
export interface Trade { id: number; t: number; who: string; i: number; kr: number; sell?: boolean }
export interface Market {
  def: MarketDef; a: number; q: number[]; q0: number[]; cash: number; volume: number; traders: number;
  hist: Point[]; trades: Trade[]; result: number | null; belief: number[];
  measured?: string; // a settled round: the value its source reported
  pot?: number[]; // a pool bet: kroner staked on each outcome
}
export interface Round { no: number; close: number; label: string; tick: string; value: number; yes: boolean }
/** A fixed series: the open round's market id and close, and the rounds already settled. */
export interface Series { def: SerieDef; cur: string; close: number; past: Round[] }
export interface Position { mid: string; i: number; shares: number; cost: number; p0: number; t: number; told?: boolean }
export interface Closed { mid: string; i: number; shares: number; cost: number; payout: number; kind: 'vundet' | 'tabt' | 'solgt'; p0: number; t: number }
export interface Notice { mid: string; i: number; won: boolean; payout: number; cost: number; shares: number; t: number; p0: number }
export type Step = 'open' | 'signup' | 'buy' | 'live' | 'resolved' | 'profile' | 'round' | 'week';

let seed = 20261216;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const pickW = (w: number[]) => { let r = rnd() * w.reduce((s, x) => s + x, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; };
const STAKES = [50, 100, 100, 150, 200, 250, 250, 500, 500, 1000];
const stake = () => STAKES[Math.floor(rnd() * STAKES.length)];
const HOUR = 3_600_000;

export const S = {
  markets: [] as Market[],
  byId: {} as Record<string, Market>,
  balance: 0,
  user: { signed: false, deposited: 0, limit: 10_000, period: 'Måned' as Period },
  funnel: { start: 0, buy: 0 }, // first tap on Køb before an account existed, and the first trade after it
  positions: [] as Position[],
  closed: [] as Closed[],
  realized: 0,
  notices: [] as Notice[],
  banner: null as null | { text: string; mid: string; id: number },
  live: { status: 'idle' as 'idle' | 'running' | 'done', start: 0, elapsed: 0, log: [] as { at: number; word: string; said: boolean }[] },
  steps: new Set<Step>(),
  week: 0, // progress 0..1 while a week is simulated
  focus: null as string | null, // the market on screen gets more of the simulated flow
  last: null as null | { mid: string; trade: Trade }, // newest trade anywhere, for the activity line
  big: 0, // id of the newest buy of 500 kr or more: the logo's dot pings
  series: [] as Series[],
  skew: 0, // ms the demo clock runs ahead of the wall clock: the panel's fast-forward and the simulated week move it
};

/** The demo's clock for series closes and countdowns. */
export const demoNow = () => Date.now() + S.skew;

let tid = 0;
const record = (m: Market, tr: Omit<Trade, 'id'>) => {
  const trade = { ...tr, id: ++tid };
  m.trades.push(trade);
  if (m.trades.length > 40) m.trades.shift();
  S.last = { mid: m.def.id, trade };
  if (trade.kr >= 500 && !trade.sell) S.big = trade.id;
  return trade;
};

let version = 0;
const subs = new Set<() => void>();
export const emit = () => { version++; subs.forEach((f) => f()); };
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
export const mark = (s: Step) => { if (!S.steps.has(s)) { S.steps.add(s); emit(); } };

/* Pool bets: no price set by the house. The pot's split is the crowd's chance, and the winners share the pot less the rake. */
export const isPool = (m: Market) => !!m.pot;
export const potTotal = (m: Market) => m.pot!.reduce((s, x) => s + x, 0);
/** What 1 kr on outcome i pays if the pool closed now. */
export const odds = (m: Market, i: number) => (potTotal(m) * (1 - POOL_RAKE)) / m.pot![i];
const poolPay = (m: Market, units: number, i: number) => (units / m.pot![i]) * potTotal(m) * (1 - POOL_RAKE);

const p = (m: Market) => (m.pot ? m.pot.map((x) => x / potTotal(m)) : probs(m.q, m.a));
const push = (m: Market, now = Date.now()) => {
  const last = m.hist[m.hist.length - 1];
  const pt = { t: now, p: p(m) };
  if (last && now - last.t < 1500) m.hist[m.hist.length - 1] = pt;
  else m.hist.push(pt);
};
const houseBuy = (m: Market, i: number, kr: number) => {
  if (m.pot) m.pot[i] += kr;
  else m.q[i] += sharesFor(m.q, m.a, i, kr);
  m.cash += kr;
  m.volume += kr;
};

/** History in 1 h steps: a random walk in log-odds with rare news jumps, back from today, bent so it passes the stated 24 h change. */
function history(def: MarketDef, now: number, steps: number): Point[] {
  const n = def.outcomes.length;
  const out: Point[] = [];
  const target24 = def.start[0] - def.chg / 100;
  let cur = def.start.map((x) => Math.log(x));
  const walk: number[][] = [];
  const vol = def.tale ? 0.028 : 0.04;
  for (let k = 0; k <= steps; k++) {
    walk.push(cur.slice());
    cur = cur.map((x) => x + gauss() * vol);
    if (rnd() < 0.012) { const j = Math.floor(rnd() * n); cur[j] += (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.3); }
  }
  const soft = (v: number[]) => { const e = v.map(Math.exp); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
  const p24 = soft(walk[24])[0];
  const shift = Math.log(Math.max(0.01, Math.min(0.99, target24)) / Math.max(0.01, 1 - target24)) - Math.log(p24 / (1 - p24));
  for (let k = 0; k <= steps; k++) {
    const w = Math.min(1, k / 24);
    const v = walk[k].slice();
    v[0] += shift * w * (n === 2 ? 0.5 : 1);
    if (n === 2) v[1] -= shift * w * 0.5;
    out.push({ t: now - k * HOUR, p: soft(v) });
  }
  return out.reverse();
}

function build(def: MarketDef, now: number, steps = def.tale ? 360 : 1080): Market {
  const n = def.outcomes.length;
  const a = alphaFor(n);
  const q0 = Array(n).fill(def.seed);
  const m: Market = { def, a, q: q0.slice(), q0, cash: 0, volume: 0, traders: def.traders, hist: [], trades: [], result: null, belief: def.start.slice() };
  const chunk = Math.max(200, def.volume / 300);
  if (def.pool) { m.pot = def.start.map((x) => x * def.volume); m.cash = m.volume = def.volume; }
  while (m.volume < def.volume) {
    const cur = p(m);
    let i = 0;
    for (let k = 1; k < n; k++) if (def.start[k] - cur[k] > def.start[i] - cur[i]) i = k;
    if (def.start[i] - cur[i] < 0.003) i = pickW(def.start);
    houseBuy(m, i, chunk);
  }
  for (let k = 0; k < 400 && !def.pool; k++) {
    const cur = p(m);
    let i = 0;
    for (let j = 1; j < n; j++) if (def.start[j] - cur[j] > def.start[i] - cur[i]) i = j;
    if (def.start[i] - cur[i] < 0.002) break;
    houseBuy(m, i, chunk / 4);
  }
  if (steps > 0) {
    m.hist = history(def, now, steps);
    m.hist[m.hist.length - 1] = { t: now, p: p(m) };
    for (let k = 8; k > 0; k--) record(m, { t: now - k * 47_000 * (1 + rnd()), who: TRADERS[Math.floor(rnd() * TRADERS.length)], i: pickW(m.belief), kr: stake(), sell: !def.pool && rnd() < 0.25 });
  } else m.hist = [{ t: now - 60_000, p: p(m) }, { t: now, p: p(m) }]; // a round that just opened
  return m;
}

/* Fixed series */

const STEPS = { Dag: 30, Uge: 168, Måned: 720 };
const EPOCH = new Date(2026, 0, 1).getTime();
const roundNo = (sd: SerieDef, close: Date) =>
  sd.cadence === 'Måned' ? (close.getFullYear() - 2026) * 12 + close.getMonth() + 1 : Math.round((close.getTime() - EPOCH) / (sd.cadence === 'Uge' ? 7 : 1) / 86_400_000);
const fmtClose = (d: Date) => `${d.toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })} kl. ${d.getHours()}`;

/** A value the source could report, on the side of the line the outcome says. JA means strictly above. */
function measure(sd: SerieDef, yes: boolean) {
  const step = 10 ** -sd.dp;
  const r = (v: number) => +(Math.round(v / step) * step).toFixed(sd.dp);
  const d = Math.abs(gauss()) * sd.sd * 0.9;
  const v = yes ? r(Math.max(sd.line + step, sd.line + d)) : r(Math.min(sd.line, sd.line - d));
  return sd.lo === undefined ? v : Math.max(sd.lo, v);
}

function openRound(sd: SerieDef, close: Date, chance: number, fresh: boolean) {
  const label = sd.label(sd.about(close));
  const no = roundNo(sd, close);
  const def: MarketDef = {
    id: `${sd.id}-${no}`, cat: sd.cat, q: sd.q, short: `${sd.short} · ${label}`,
    outcomes: ['JA', 'NEJ'], start: [chance, 1 - chance], chg: fresh ? 0 : Math.round(gauss() * 4),
    seed: sd.cadence === 'Dag' ? 50_000 : 100_000,
    // a fresh round has only the first minutes of trading behind it
    volume: fresh ? sd.volume * 0.04 : sd.volume, traders: fresh ? Math.round(sd.traders * 0.04) : sd.traders,
    closes: fmtClose(close), rule: sd.rule(label), source: sd.source, serie: sd.id, round: no, label, closeAt: close.getTime(), pool: sd.pool, auto: true,
  };
  const m = build(def, Date.now(), fresh ? 0 : STEPS[sd.cadence]);
  S.markets.push(m);
  S.byId[def.id] = m;
  return m;
}

function initSeries(now: number) {
  S.series = SERIES.map((sd) => {
    const close = sd.first(new Date(now));
    const past: Round[] = [];
    for (let k = 14; k >= 1; k--) {
      const c = shift(close, sd.cadence, -k);
      const yes = rnd() < 0.3 + rnd() * 0.4;
      past.push({ no: roundNo(sd, c), close: c.getTime(), label: sd.label(sd.about(c)), tick: tickOf(sd, c), value: measure(sd, yes), yes });
    }
    const m = openRound(sd, close, sd.p, false);
    return { def: sd, cur: m.def.id, close: close.getTime(), past };
  });
}

/** Settle the open round as the crowd's chance says, and open the next one at once. */
function resolveRound(s: Series) {
  const m = S.byId[s.cur];
  const yes = rnd() < p(m)[0];
  const v = measure(s.def, yes);
  m.measured = fmtVal(s.def, v);
  settle(m, yes ? 0 : 1);
  const c = new Date(s.close);
  s.past.push({ no: m.def.round!, close: s.close, label: m.def.label!, tick: tickOf(s.def, c), value: v, yes });
  if (s.past.length > 30) s.past.shift();
  const next = shift(c, s.def.cadence, 1);
  s.cur = openRound(s.def, next, 0.3 + rnd() * 0.4, true).def.id;
  s.close = next.getTime();
}

/** Every round whose close has passed on the demo clock. Returns how many were settled. */
export function rollDue() {
  const now = demoNow();
  let n = 0;
  for (const s of S.series) while (s.close <= now) { resolveRound(s); n++; }
  return n;
}

/** The panel's fast-forward: move the demo clock to the next close and settle that round. */
export function skipToNext() {
  if (!S.series.length || S.week > 0) return;
  const next = Math.min(...S.series.map((s) => s.close));
  S.skew += Math.max(0, next - demoNow());
  rollDue();
  S.steps.add('round');
  emit();
}

export const seriesOf = (m: Market) => (m.def.serie ? S.series.find((s) => s.def.id === m.def.serie) : undefined);

export function init() {
  seed = 20261216;
  const now = Date.now();
  S.skew = 0;
  S.markets = DEFS.map((d) => build(d, now));
  S.byId = Object.fromEntries(S.markets.map((m) => [m.def.id, m]));
  initSeries(now);
  S.balance = 0;
  S.user = { signed: false, deposited: 0, limit: 10_000, period: 'Måned' };
  S.funnel = { start: 0, buy: 0 };
  S.positions = [];
  S.closed = [];
  S.realized = 0;
  S.notices = [];
  S.banner = null;
  S.live = { status: 'idle', start: 0, elapsed: 0, log: [] };
  S.steps = new Set();
  S.week = 0;
  S.last = null;
  S.big = 0;
  emit();
}

/** Account opening, simulated: MitID, a deposit limit, then money in. */
export function startFunnel() { if (!S.funnel.start) S.funnel.start = Date.now(); }
export function signUp(limit: number, period: Period) { S.user = { ...S.user, signed: true, limit, period }; emit(); }
export function deposit(kr: number) {
  S.balance += kr;
  S.user.deposited += kr;
  S.steps.add('signup');
  emit();
}

export const prob = (m: Market) => p(m);
/** Cost of 1 kr of payout. A pool's prices sum to 1/(1 − rake): the rake is its overround. */
export const price = (m: Market) => (m.pot ? m.pot.map((_, i) => 1 / odds(m, i)) : prices(m.q, m.a));
export const change24 = (m: Market, i = 0) => {
  const cut = Date.now() - 24 * HOUR;
  const old = m.hist.find((h) => h.t >= cut) ?? m.hist[0];
  return Math.round((p(m)[i] - old.p[i]) * 100);
};
export const stakeIn = (mid: string) => S.positions.filter((x) => x.mid === mid).reduce((s, x) => s + x.cost, 0);
export const positionsIn = (mid: string) => S.positions.filter((x) => x.mid === mid);

export interface Quote { shares: number; avg: number; price: number; before: number; after: number; error?: string }
export function quote(mid: string, i: number, kr: number): Quote {
  const m = S.byId[mid];
  const before = p(m)[i];
  const pr = price(m)[i];
  let error: string | undefined;
  if (m.result !== null) error = 'Markedet er afgjort';
  else if (kr > LIMIT_TRADE) error = 'Maks. 1.000 kr pr. handel';
  else if (stakeIn(mid) + kr > LIMIT_MARKET) error = 'Loftet på 5.000 kr i dette marked er nået';
  else if (!S.user.signed) error = 'Opret en konto for at købe';
  else if (kr > S.balance) error = 'Ikke nok saldo';
  if (m.pot) {
    // shares: the payout if the pool closed right after this stake
    const pot = m.pot[i] + kr, total = potTotal(m) + kr;
    const shares = (kr / pot) * total * (1 - POOL_RAKE);
    return { shares, avg: kr / Math.max(shares, 1e-9), price: pr, before, after: pot / total, error };
  }
  const shares = sharesFor(m.q, m.a, i, kr);
  const q2 = m.q.slice();
  q2[i] += shares;
  return { shares, avg: kr / Math.max(shares, 1e-9), price: pr, before, after: probs(q2, m.a)[i], error };
}

export function buy(mid: string, i: number, kr: number): Quote | null {
  const qt = quote(mid, i, kr);
  if (qt.error || kr <= 0) return null;
  const m = S.byId[mid];
  if (!positionsIn(mid).length) m.traders++;
  const units = m.pot ? kr : qt.shares; // in a pool a position holds its stake, and the payout is set at close
  if (m.pot) m.pot[i] += kr;
  else m.q[i] += qt.shares;
  m.cash += kr;
  m.volume += kr;
  S.balance -= kr;
  const pos = S.positions.find((x) => x.mid === mid && x.i === i);
  if (pos) {
    pos.p0 = (pos.p0 * pos.cost + qt.before * kr) / (pos.cost + kr);
    pos.shares += units;
    pos.cost += kr;
  } else S.positions.push({ mid, i, shares: units, cost: kr, p0: qt.before, t: Date.now() });
  record(m, { t: Date.now(), who: 'Dig', i, kr });
  push(m);
  S.steps.add('buy');
  if (S.funnel.start && !S.funnel.buy) S.funnel.buy = Date.now();
  emit();
  return qt;
}

/** What a cash-out pays now: the value at probability, less the fee. */
export function sellQuote(pos: Position) {
  const m = S.byId[pos.mid];
  const gross = sellValue(m.q, m.a, pos.i, pos.shares);
  const fee = gross * CASHOUT_FEE;
  return { gross, fee, net: gross - fee };
}

/** A pool position's payout if the pool closed now and its outcome won. */
export const poolPayout = (pos: Position) => poolPay(S.byId[pos.mid], pos.shares, pos.i);

/** A position's worth: the payout once settled, otherwise what selling now would pay.
 *  A pool can't be sold; its worth is the payout weighed by the pot's chance, which is the stake less the rake. */
export const valueOf = (pos: Position) => {
  const m = S.byId[pos.mid];
  if (m.result !== null) return m.result === pos.i ? (m.pot ? poolPay(m, pos.shares, pos.i) : pos.shares) : 0;
  return m.pot ? pos.cost * (1 - POOL_RAKE) : sellQuote(pos).net;
};

export function sell(mid: string, i: number) {
  const pos = S.positions.find((x) => x.mid === mid && x.i === i);
  const m = S.byId[mid];
  if (!pos || m.result !== null || m.pot) return 0;
  const v = sellQuote(pos).net; // the house keeps the fee
  m.q[i] -= pos.shares;
  m.cash -= v;
  S.balance += v;
  S.positions = S.positions.filter((x) => x !== pos);
  S.closed.unshift({ mid, i, shares: pos.shares, cost: pos.cost, payout: v, kind: 'solgt', p0: pos.p0, t: Date.now() });
  record(m, { t: Date.now(), who: 'Dig', i, kr: v, sell: true });
  push(m);
  emit();
  return v;
}

export function settle(m: Market, w: number) {
  if (m.result !== null) return;
  m.result = w;
  S.realized += m.pot ? potTotal(m) * POOL_RAKE : m.cash - (m.q[w] - m.q0[w]);
  for (const pos of positionsIn(m.def.id)) {
    const won = pos.i === w;
    const payout = won ? (m.pot ? poolPay(m, pos.shares, w) : pos.shares) : 0;
    S.balance += payout;
    S.closed.unshift({ mid: pos.mid, i: pos.i, shares: pos.shares, cost: pos.cost, payout, kind: won ? 'vundet' : 'tabt', p0: pos.p0, t: Date.now() });
    S.notices.push({ mid: pos.mid, i: pos.i, won, payout, cost: pos.cost, shares: pos.shares, t: pos.t, p0: pos.p0 });
  }
  S.positions = S.positions.filter((x) => x.mid !== m.def.id);
  m.hist.push({ t: Date.now(), p: m.def.outcomes.map((_, k) => (k === w ? 1 : 0)) });
}

/** Contracts of outcome i held by customers: everything above the house seed. */
const held = (m: Market, i: number) => Math.max(0, m.q[i] - m.q0[i]);

/** Someone else cashes out about `kr` of outcome i. Returns the payout, or 0 if nobody holds enough. */
const houseSell = (m: Market, i: number, kr: number) => {
  const pi = price(m)[i];
  if (pi < 0.05) return 0;
  const shares = Math.min(held(m, i) * 0.05, kr / pi);
  if (shares < 1) return 0;
  const v = sellValue(m.q, m.a, i, shares) * (1 - CASHOUT_FEE);
  m.q[i] -= shares;
  m.cash -= v;
  return v;
};

/** One simulated trade by someone else: mostly buys, about a quarter cash-outs. Beliefs drift; now and then news moves a market. */
function simTrade(pool: Market[], now: number, quiet = false) {
  const m = pool[pickW(pool.map((x) => (x.def.id === S.focus ? 30 : x.def.hot ? 3 : x.def.serie ? 2 : 1)))];
  m.belief = m.belief.map((b) => Math.max(0.01, b * Math.exp(gauss() * 0.012)));
  if (rnd() < 0.004) { const k = Math.floor(rnd() * m.belief.length); m.belief[k] *= rnd() < 0.5 ? 1.35 : 0.75; }
  const bs = m.belief.reduce((s, x) => s + x, 0);
  m.belief = m.belief.map((b) => b / bs);
  let i = pickW(m.belief);
  let kr = stake();
  let sold = false;
  if (!m.pot && rnd() < 0.18) {
    // cash-outs come from holders of a side that now looks overpriced against the crowd's belief
    const pr = p(m);
    const w = m.belief.map((b, k) => (Math.max(0, pr[k] - b) + 0.02) * held(m, k));
    const j = w.some((x) => x > 0) ? pickW(w) : -1;
    const v = j < 0 ? 0 : houseSell(m, j, kr);
    if (v > 0) { i = j; kr = v; sold = true; }
  }
  if (!sold) houseBuy(m, i, kr);
  if (rnd() < 0.03) m.traders++;
  if (!quiet) {
    record(m, { t: now, who: TRADERS[Math.floor(rnd() * TRADERS.length)], i, kr, sell: sold });
    push(m, now);
  }
  return m;
}

const openPool = () => S.markets.filter((m) => m.result === null && !(m.def.tale && S.live.status === 'running'));

export function tick() {
  if (S.week > 0) return;
  const rolled = rollDue();
  const pool = openPool();
  if (!pool.length) { if (rolled) emit(); return; }
  const m = simTrade(pool, Date.now());
  for (const pos of positionsIn(m.def.id)) {
    const moved = Math.round((p(m)[pos.i] - pos.p0) * 100);
    if (!pos.told && Math.abs(moved) >= 5) {
      pos.told = true;
      S.banner = { text: `${m.def.short} rykkede ${moved > 0 ? '+' : '−'}${Math.abs(moved)} point siden dit køb.`, mid: m.def.id, id: Date.now() };
    }
  }
  emit();
}

/** A week of order flow: about 6.000 trades, run in batches so the page stays responsive. */
export function simulateWeek(done?: () => void) {
  if (S.week > 0) return;
  const total = 6000;
  const from = S.skew;
  const WEEK = 7 * 24 * HOUR;
  let n = 0;
  S.week = 0.001;
  const step = () => {
    let pool = openPool().filter((m) => !m.def.tale);
    for (let k = 0; k < 300 && n < total; k++, n++) {
      // the demo clock runs through the week, so the fixed series settle and reopen as they go
      if (n % 100 === 0) { S.skew = from + (n / total) * WEEK; if (rollDue()) pool = openPool().filter((m) => !m.def.tale); }
      simTrade(pool, Date.now(), n < total - 400); // the last trades are shown, so every list has recent rows
    }
    for (const m of pool) if (m.result === null) push(m);
    S.week = n / total;
    if (n >= total) { S.skew = from + WEEK; rollDue(); S.week = 0; S.steps.add('week'); done?.(); }
    emit();
    if (n < total) setTimeout(step, 16);
  };
  step();
}

export function startLive() {
  if (S.live.status !== 'idle') return;
  S.live = { status: 'running', start: performance.now(), elapsed: 0, log: [] };
  S.steps.add('live');
  emit();
}

export function liveTick() {
  if (S.live.status !== 'running') return;
  const el = (performance.now() - S.live.start) / 1000;
  S.live.elapsed = Math.min(el, SPEECH_SECONDS);
  const now = Date.now();
  for (const m of S.markets) {
    if (!m.def.tale || m.result !== null) continue;
    const at = m.def.tale.saidAt;
    if (at !== null && el >= at) {
      settle(m, 0);
      S.live.log.unshift({ at, word: m.def.tale.word, said: true });
    } else if (el >= SPEECH_SECONDS) {
      settle(m, 1);
      S.live.log.unshift({ at: SPEECH_SECONDS, word: m.def.tale.word, said: false });
    } else {
      // Time running out pushes unspoken words down; nervous buyers push back now and then.
      const press = 90 * (1 + el / 25) * (0.5 + rnd());
      houseBuy(m, 1, press);
      const who = () => TRADERS[Math.floor(rnd() * TRADERS.length)];
      if (rnd() < 0.3) record(m, { t: now, who: who(), i: 1, kr: Math.round(press) });
      if (rnd() < 0.12) { const k = stake(); houseBuy(m, 0, k); record(m, { t: now, who: who(), i: 0, kr: k }); }
      if (rnd() < 0.1) { const v = houseSell(m, 0, stake()); if (v > 0) record(m, { t: now, who: who(), i: 0, kr: v, sell: true }); }
      push(m, now);
    }
  }
  if (el >= SPEECH_SECONDS) S.live.status = 'done';
  emit();
}

export function resetLive() {
  const now = Date.now();
  seed = 4242;
  for (const def of DEFS.filter((d) => d.tale)) {
    const old = S.byId[def.id];
    const m = build(def, now);
    S.markets[S.markets.indexOf(old)] = m;
    S.byId[def.id] = m;
  }
  S.live = { status: 'idle', start: 0, elapsed: 0, log: [] };
  emit();
}

export function house() {
  let handle = 0, open = 0, worst = 0, bound = 0;
  const rows = S.markets.map((m) => {
    handle += m.volume;
    if (m.pot) {
      // a pool pays out what it took in, less the rake: the house can't lose
      const take = potTotal(m) * POOL_RAKE;
      if (m.result === null) { open += take; worst += take; }
      return { m, exp: m.result !== null ? 0 : take, worst: take, sum: price(m).reduce((s, x) => s + x, 0), b: 0 };
    }
    const by = houseByOutcome(m.q, m.q0, m.cash);
    const pr = p(m);
    const exp = m.result !== null ? 0 : by.reduce((s, x, i) => s + x * pr[i], 0);
    if (m.result === null) { open += exp; worst += Math.min(...by); bound += maxLoss(m.q0, m.a); }
    return { m, exp, worst: Math.min(...by), sum: price(m).reduce((s, x) => s + x, 0), b: m.a * m.q.reduce((s, x) => s + x, 0) };
  });
  const ggr = S.realized + open;
  const tax = Math.max(0, ggr) * TAX;
  return { handle, ggr, realized: S.realized, open, tax, net: ggr - tax, margin: ggr / handle, worst, bound, rows };
}

/** Accuracy: Brier score over settled predictions, including a seeded history for the demo user. */
const PAST: [number, number][] = [];
{
  let s = 99;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 42; k++) { const p0 = 0.15 + r() * 0.75; PAST.push([p0, r() < p0 + 0.06 ? 1 : 0]); }
}
export function accuracy() {
  const all = [...PAST, ...S.closed.filter((c) => c.kind !== 'solgt').map((c) => [c.p0, c.kind === 'vundet' ? 1 : 0] as [number, number])];
  const brier = all.reduce((s, [p0, o]) => s + (p0 - o) ** 2, 0) / all.length;
  const score = Math.round((1 - brier) * 100);
  const pct = Math.max(1, Math.min(99, Math.round(100 / (1 + Math.exp(-(score - 78) / 4)))));
  const buckets = [0.2, 0.4, 0.6, 0.8].map((c) => {
    const inB = all.filter(([p0]) => p0 >= c - 0.1 && p0 < c + 0.1);
    return { c, n: inB.length, hit: inB.length ? inB.reduce((s, [, o]) => s + o, 0) / inB.length : c };
  });
  return { score, pct, n: all.length, buckets };
}

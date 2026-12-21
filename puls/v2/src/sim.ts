import * as engine from './engine';
import { DAY } from './format';
import { SAID, SPEECH, TRADERS } from './markets';
import { gauss, pick } from './random';
import { isOpen, MAX_BET, now, outcomeOf, settle, trade, useStore, withCombo, type Market } from './store';

const { getState: get, setState: set } = useStore;
const TRADES_PER_DAY = 4_000;

/** What the crowd thinks each outcome is worth, as log-weights. It drifts, and the crowd trades the price towards it. */
const belief = new Map<string, number[]>();

function crowdTrade(m: Market, t: number): Market {
  const p = engine.chance(m.book);
  const fair = (belief.get(m.id) ?? p.map(Math.log)).map((x) => x + 0.03 * gauss());
  belief.set(m.id, fair);
  const f = engine.softmax(fair);
  const i = pick(p.map((x, k) => Math.max(0.02, x + 5 * (f[k] - x))));
  const kr = Math.min(MAX_BET, 10 * Math.ceil(4 * Math.exp(gauss() + 1)));
  const who = TRADERS[Math.floor(Math.random() * TRADERS.length)];
  const sold = Math.random() < 0.14 && f[i] < p[i] ? engine.sell(m.book, i, kr / p[i]) : null;
  return sold && sold.book.q[i] > m.book.seed
    ? trade(m, sold.book, { t, i, kr: -Math.round(sold.kr), who })
    : trade(m, engine.buy(m.book, i, kr).book, { t, i, kr, who });
}

/** `n` trades spread over [from, to]. Half go to the market on screen, and about one krone in ten to combos. */
function crowd(n: number, from: number, to: number, focus?: string | null) {
  const s = get(),
    markets = { ...s.markets };
  const live = Object.values(markets).filter(isOpen),
    weights = live.map((m) => Math.sqrt(m.volume));
  const any = () => live[pick(weights)].id;
  let { combos } = s;
  for (let k = 0; k < n; k++) {
    const id = focus && isOpen(markets[focus]) && Math.random() < 0.5 ? focus : any();
    markets[id] = crowdTrade(markets[id], from + ((k + 1) / n) * (to - from));
    if (Math.random() > 0.1) continue;
    const legs = [any(), any(), any()].filter(
      (x, j, all) => !markets[x].pool && all.findIndex((y) => markets[y].event === markets[x].event) === j,
    );
    if (legs.length > 1)
      combos = withCombo(
        { ...s, markets, combos },
        legs.map((x) => ({ id: x, i: pick(engine.chance(markets[x].book)) })),
        110,
      );
  }
  set({ markets, combos });
}

const settleDue = () => {
  const { markets, speech } = get(),
    t = now();
  const due = Object.values(markets).filter((m) => isOpen(m) && m.close <= t && !(speech && m.id in SAID));
  if (due.length) settle(Object.fromEntries(due.map((m) => [m.id, outcomeOf(m)])));
};

/** Moves the clock ahead and lets the crowd fill the time. */
export function advance(ms: number) {
  crowd(Math.ceil((ms / DAY) * TRADES_PER_DAY), now(), now() + ms);
  set((s) => ({ lead: s.lead + ms }));
  settleDue();
}
export const advanceWeek = () => {
  for (let d = 0; d < 7; d++) advance(DAY);
};
export const nextClose = () =>
  Object.values(get().markets)
    .filter(isOpen)
    .reduce((a, b) => (a.close < b.close ? a : b));
export const advanceToNext = () => advance(nextClose().close - now() + 1);

function speechTick(t: number) {
  const { speech, markets } = get();
  if (!speech) return;
  const at = (t - speech) / 1000,
    x = at / SPEECH.seconds;
  const winners: Record<string, number> = {};
  for (const id of Object.keys(SAID).filter((k) => isOpen(markets[k]))) {
    const said = SAID[id],
      p = markets[id].p as number;
    if (said && at >= said) winners[id] = 0;
    else if (x >= 1) winners[id] = 1;
    else belief.set(id, [p * (1 - x), 1 - p].map(Math.log)); // the chance left when the word hasn't come yet
  }
  if (Object.keys(winners).length) settle(winners);
  if (x >= 1) set({ speech: null });
}

let focus: string | null = null;
export const watch = (id: string | null) => void (focus = id);

export function run() {
  let last = now();
  const timer = setInterval(() => {
    const t = now();
    speechTick(t);
    crowd(get().speech ? 14 : 3, last, t, focus);
    settleDue();
    last = t;
  }, 700);
  return () => clearInterval(timer);
}

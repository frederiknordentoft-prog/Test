import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { change24, demoNow, isPool, Market, odds, positionsIn, price, prob, S, Series, useStore } from '../state/store';
import { CADENCE } from '../data/series';
import { kr, mio, mult, num, ore, pct, pts, until } from '../format';
import { Num } from './ui';
import { CardChip, colorFor, Gauge, Spark } from './charts';
import { Thumb } from './graphics';

export type Open = (id: string) => void;
export type Trade = (mid: string, i: number) => void;

export const Chg = ({ m, i = 0, suffix = ' i dag' }: { m: Market; i?: number; suffix?: string }) => {
  const c = change24(m, i);
  return <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'dn' : ''}`}>{pts(c)}{suffix}</span>;
};

/** Days until the New Year speech, as the hero says it. */
const untilNewYear = () => {
  const d = Math.ceil((new Date(2027, 0, 1).getTime() - demoNow()) / 86_400_000);
  return d > 1 ? `Om ${d} dage` : d === 1 ? 'I morgen' : 'I dag';
};

/** A pool shows what 1 kr pays back now; a priced market shows what a contract costs. */
export const Tag = ({ m, i }: { m: Market; i: number }) =>
  isPool(m) ? <Num value={odds(m, i)} fmt={mult} /> : <Num value={price(m)[i]} fmt={ore} />;
export const verb = (m: Market) => (isPool(m) ? 'Sæt på' : 'Køb');

export function YesNo({ m, trade, big }: { m: Market; trade: Trade; big?: boolean }) {
  return (
    <div className={`yn ${big ? 'big' : ''}`}>
      <button className="yes press" onClick={(e) => { e.stopPropagation(); trade(m.def.id, 0); }}>{verb(m)} JA <small><Tag m={m} i={0} /></small></button>
      <button className="no press" onClick={(e) => { e.stopPropagation(); trade(m.def.id, 1); }}>{verb(m)} NEJ <small><Tag m={m} i={1} /></small></button>
    </div>
  );
}

/** The question doubles as the card's keyboard target; a click anywhere else on the card opens it too. */
const Q = ({ m, open }: { m: Market; open: Open }) => (
  <h3><button className="plain qbtn" onClick={(e) => { e.stopPropagation(); open(m.def.id); }}>{m.def.q}</button></h3>
);

const Foot = ({ m, left }: { m: Market; left?: string }) => (
  <footer className="cfoot">
    <span>{left ?? `${mio(m.volume)} ${isPool(m) ? 'i puljen' : 'handlet'}`}</span>
    <CardChip m={m} />
    {positionsIn(m.def.id).length > 0 ? <span className="mine">{isPool(m) ? 'Du har en indsats' : 'Du har kontrakter'}</span> : <span>{m.def.cat}</span>}
  </footer>
);

export function HeroCard({ m, open, trade }: { m: Market; open: Open; trade: Trade }) {
  const p = prob(m);
  return (
    <article className="card hero press" onClick={() => open(m.def.id)}>
      <div className="herotop">
        <span className="livetag"><i className="live" aria-hidden="true" />Nytårstalen · 1. januar</span>
        <span className="pill">{untilNewYear()}</span>
      </div>
      <div className="crow">
        <Thumb m={m} size={44} />
        <Q m={m} open={open} />
      </div>
      <div className="bigp">
        <Num value={p[0]} fmt={pct} className="huge" />
        <span className="lbl">chance</span>
        <Chg m={m} />
      </div>
      <Spark m={m} h={64} />
      <YesNo m={m} trade={trade} big />
      <Foot m={m} left={`${mio(m.volume)} · ${num(m.traders)} handlende`} />
    </article>
  );
}

export function MarketCard({ m, open, trade }: { m: Market; open: Open; trade: Trade }) {
  const p = prob(m);
  const multi = m.def.outcomes.length > 2;
  const order = m.def.outcomes.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const done = m.result !== null;
  return (
    <article className="card press" onClick={() => open(m.def.id)}>
      <div className="crow">
        <Thumb m={m} />
        <Q m={m} open={open} />
        {!multi && <Gauge p={p[0]} />}
      </div>
      {multi ? (
        <div className="rows">
          {order.slice(0, 3).map((i) => (
            <div className="orow" key={i}>
              <i className="dotkey" style={{ background: colorFor(m, i) }} aria-hidden="true" />
              <span className="oname">{m.def.outcomes[i]}</span>
              <Num value={p[i]} fmt={pct} className="op" />
              <button className="buyo sm press" disabled={done} onClick={(e) => { e.stopPropagation(); trade(m.def.id, i); }} aria-label={`${verb(m)} ${m.def.outcomes[i]}`}>{isPool(m) ? 'Sæt' : 'Køb'}</button>
            </div>
          ))}
          {m.def.outcomes.length > 3 && <p className="fine more">+{m.def.outcomes.length - 3} flere udfald</p>}
        </div>
      ) : (
        <YesNo m={m} trade={trade} />
      )}
      <Foot m={m} />
    </article>
  );
}

/** Time left on the demo clock; the store ticks every second, so this re-renders with it. */
export function Countdown({ to }: { to: number }) {
  useStore();
  return <span className="cd">{until(to - demoNow())}</span>;
}

/** The last rounds as a strip: JA a bar above the midline, NEJ below, so the outcome never rests on colour alone. */
export function Streak({ s, n = 7 }: { s: Series; n?: number }) {
  const last = s.past.slice(-n);
  const yes = last.filter((r) => r.yes).length;
  return (
    <span className="streak" role="img" aria-label={`Seneste ${last.length} runder: ${yes} JA, ${last.length - yes} NEJ`}>
      {last.map((r) => <i key={r.no} className={r.yes ? 'ja' : 'nej'} />)}
    </span>
  );
}

/** A card in the »Fast rytme« row: the open round of one series. */
export function RoundCard({ s, open, trade }: { s: Series; open: Open; trade: Trade }) {
  const m = S.byId[s.cur];
  const p = prob(m);
  return (
    <article className="rcard press" onClick={() => open(m.def.id)}>
      <div className="rtop">
        <span className="cad">{CADENCE[s.def.cadence]}</span>
        <span className="fine">Lukker om <Countdown to={s.close} /></span>
      </div>
      <div className="crow">
        <Thumb m={m} size={34} />
        <Q m={m} open={open} />
      </div>
      <div className="rmid">
        <Num value={p[0]} fmt={pct} className="rp" />
        <span className="fine">{m.def.label}</span>
        <Streak s={s} />
      </div>
      <YesNo m={m} trade={trade} />
    </article>
  );
}

export function MiniCard({ m, open }: { m: Market; open: Open }) {
  const p = prob(m);
  const show = m.def.outcomes.length > 2 ? p.reduce((b, x, k) => (m.def.outcomes[k] !== 'Andet' && x > p[b] ? k : b), 0) : 0;
  return (
    <button className="mini press" onClick={() => open(m.def.id)}>
      <span className="mtop"><Thumb m={m} size={28} /><span className="mq">{m.def.short}</span></span>
      <span className="mrow">
        <span>{m.def.outcomes.length > 2 ? m.def.outcomes[show] : 'JA'} <Num value={p[show]} fmt={pct} /></span>
        <Chg m={m} i={show} suffix="" />
      </span>
      <Spark m={m} i={show} h={30} />
    </button>
  );
}

const newest = () => S.last ?? S.markets.flatMap((m) => m.trades.map((trade) => ({ mid: m.def.id, trade }))).sort((a, b) => b.trade.t - a.trade.t)[0];

/** The newest trade on the whole exchange, one line at a time, so the feed visibly lives. */
export function Activity({ open }: { open: Open }) {
  useStore();
  const [cur, setCur] = useState(newest);
  useEffect(() => { const id = setInterval(() => setCur(newest()), 2400); return () => clearInterval(id); }, []);
  if (!cur) return null;
  const m = S.byId[cur.mid];
  const t = cur.trade;
  return (
    <button className="activity" onClick={() => open(cur.mid)}>
      <span className="actlabel">Nu</span>
      <span className="actline">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={t.id} className="actrow" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
            <i className="dotkey" style={{ background: colorFor(m, t.i) }} aria-hidden="true" />
            <b>{t.who}</b> {t.sell ? 'solgte' : 'købte'} {m.def.outcomes[t.i]} for {kr(t.kr)}<span className="fine"> · {m.def.short}</span>
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

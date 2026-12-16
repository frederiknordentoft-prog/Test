import { change24, Market, positionsIn, price, prob } from '../state/store';
import { mio, ore, pct, pts } from '../format';
import { img, LINE, Num, Spark, Thumb } from './ui';

export type Open = (id: string) => void;
export type Trade = (mid: string, i: number) => void;

const Chg = ({ m, i = 0 }: { m: Market; i?: number }) => {
  const c = change24(m, i);
  return <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'dn' : ''}`}>{pts(c)} i dag</span>;
};

const Meta = ({ m }: { m: Market }) => (
  <div className="meta">
    {m.def.tale && <span className="livetag"><i className="live" aria-hidden="true" />Live 1. jan.</span>}
    <span>{m.def.cat}</span><span>·</span><span>{mio(m.volume)}</span>
    {positionsIn(m.def.id).length > 0 && <span className="mine">Du har kontrakter</span>}
  </div>
);

export function YesNo({ m, trade, big }: { m: Market; trade: Trade; big?: boolean }) {
  const pr = price(m);
  return (
    <div className={`yn ${big ? 'big' : ''}`}>
      <button className="yes" onClick={(e) => { e.stopPropagation(); trade(m.def.id, 0); }}>Køb JA <small><Num value={pr[0]} fmt={ore} /></small></button>
      <button className="no" onClick={(e) => { e.stopPropagation(); trade(m.def.id, 1); }}>Køb NEJ <small><Num value={pr[1]} fmt={ore} /></small></button>
    </div>
  );
}

export function HeroCard({ m, open, trade }: { m: Market; open: Open; trade: Trade }) {
  const p = prob(m);
  return (
    <article className="card hero" onClick={() => open(m.def.id)}>
      <div className="heroimg" aria-hidden="true"><img src={img('hero-nytaarstale')} alt="" /></div>
      <Meta m={m} />
      <h3>{m.def.q}</h3>
      <div className="bigp"><Num value={p[0]} fmt={pct} className="huge" /><Chg m={m} /></div>
      <Spark m={m} h={70} />
      <YesNo m={m} trade={trade} big />
      <p className="fine">Afgøres {m.def.closes} · {m.traders.toLocaleString('da-DK')} handlende</p>
    </article>
  );
}

export function MarketCard({ m, open, trade }: { m: Market; open: Open; trade: Trade }) {
  const p = prob(m);
  const multi = m.def.outcomes.length > 2;
  const order = m.def.outcomes.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  return (
    <article className="card" onClick={() => open(m.def.id)}>
      <Meta m={m} />
      <div className="crow">
        <Thumb m={m} />
        <h3>{m.def.q}</h3>
        {!multi && <div className="cp"><Num value={p[0]} fmt={pct} className="mid" /><Chg m={m} /></div>}
      </div>
      {multi ? (
        <div className="rows">
          {order.slice(0, 3).map((i, k) => (
            <div className="orow" key={i}>
              <span>{m.def.outcomes[i]}</span>
              <Num value={p[i]} fmt={pct} />
              <i className="obar"><b style={{ width: `${p[i] * 100}%`, background: LINE[k] }} /></i>
            </div>
          ))}
          {m.def.outcomes.length > 3 && <p className="fine">+{m.def.outcomes.length - 3} flere udfald</p>}
        </div>
      ) : (
        <>
          <Spark m={m} />
          <YesNo m={m} trade={trade} />
        </>
      )}
    </article>
  );
}

export function MiniCard({ m, open }: { m: Market; open: Open }) {
  const p = prob(m);
  const show = m.def.outcomes.length > 2 ? p.reduce((b, x, k) => (m.def.outcomes[k] !== 'Andet' && x > p[b] ? k : b), 0) : 0;
  return (
    <button className="mini" onClick={() => open(m.def.id)}>
      <span className="mtop"><Thumb m={m} size={30} /><span className="mq">{m.def.short}</span></span>
      <span className="mrow">
        <span>{m.def.outcomes.length > 2 ? m.def.outcomes[show] : 'JA'} <Num value={p[show]} fmt={pct} /></span>
        <Chg m={m} i={show} />
      </span>
      <Spark m={m} i={show} h={28} color={change24(m, show) >= 0 ? LINE[0] : LINE[1]} />
    </button>
  );
}

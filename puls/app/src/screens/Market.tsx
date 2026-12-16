import { useState } from 'react';
import { COMMENTS, NEWS } from '../data/markets';
import { change24, S, positionsIn, price, prob, useStore, valueOf } from '../state/store';
import { ago, kr, mio, num, ore, pct, pct1, pts, signedKr } from '../format';
import { Chart, Icon, LINE, Num, Range, Seg, Thumb } from '../components/ui';
import { Trade } from '../components/cards';

export function MarketScreen({ id, back, trade, sell }: { id: string; back: () => void; trade: Trade; sell: (mid: string, i: number) => void }) {
  useStore();
  const [range, setRange] = useState<Range>('1U');
  const [star, setStar] = useState(false);
  const m = S.byId[id];
  const p = prob(m);
  const pr = price(m);
  const n = m.def.outcomes.length;
  const multi = n > 2;
  const order = m.def.outcomes.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const lines = multi ? order.slice(0, 4) : [0];
  const now = Date.now();
  const pins = (NEWS[id] ?? []).map((x) => ({ t: now - x.ago * 3_600_000, text: x.text }));
  const comments = COMMENTS[id] ?? COMMENTS.default;
  const mine = positionsIn(id);
  const done = m.result !== null;
  const c = change24(m);
  return (
    <div className="scroll-y market">
      <header className="navbar">
        <button className="navbtn" onClick={back}><Icon n="back" /> Pulsen</button>
        <span className="navr">
          <button className={`iconbtn ${star ? 'on' : ''}`} onClick={() => setStar(!star)} aria-pressed={star} aria-label="Følg marked"><Icon n="star" size={22} /></button>
          <button className="iconbtn" aria-label="Del"><Icon n="share" size={22} /></button>
        </span>
      </header>
      <div className="pad">
        <div className="meta">
          {m.def.tale && <span className="livetag"><i className="live" aria-hidden="true" />Live 1. jan.</span>}
          <span>{m.def.cat}</span><span>·</span><span>Afgøres {m.def.closes}</span>
        </div>
        <div className="mhead"><Thumb m={m} size={56} /><h1 className="mq-title">{m.def.q}</h1></div>
        {multi ? (
          <div className="legend">
            {lines.map((i, k) => <span key={i}><i style={{ background: LINE[k] }} />{m.def.outcomes[i]} <b>{pct(p[i])}</b></span>)}
          </div>
        ) : (
          <div className="bigp">
            <Num value={p[0]} fmt={pct} className="huge" />
            <span className="lbl">chance for JA</span>
            <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'dn' : ''}`}>{pts(c)} i dag</span>
          </div>
        )}
        {done && <p className="resolved">Afgjort: {m.def.outcomes[m.result!]}</p>}
      </div>
      <Chart m={m} range={range} lines={lines} pins={pins} />
      <div className="pad">
        <Seg label="Tidsrum" value={range} options={['1D', '1U', '1M', 'Alt']} onChange={setRange} />
      </div>

      {multi && (
        <section className="group">
          {order.map((i) => (
            <div className="olist" key={i}>
              <span className="oname">{m.def.outcomes[i]}</span>
              <Num value={p[i]} fmt={pct} className="op" />
              <button className="buyo" disabled={done} onClick={() => trade(id, i)}>Køb <Num value={pr[i]} fmt={ore} /></button>
            </div>
          ))}
        </section>
      )}

      {mine.length > 0 && (
        <section className="group pos">
          <h2>Din position</h2>
          {mine.map((x) => {
            const v = valueOf(x);
            return (
              <div className="posrow" key={x.i}>
                <div>
                  <b>{num(x.shares)} {m.def.outcomes[x.i]}</b>
                  <span className="fine">Købt for {kr(x.cost)} · værdi <Num value={v} fmt={kr} /></span>
                </div>
                <span className={v >= x.cost ? 'gain' : 'loss'}><Num value={v - x.cost} fmt={signedKr} /></span>
                <button className="ghost" onClick={() => sell(id, x.i)}>Sælg</button>
              </div>
            );
          })}
        </section>
      )}

      <section className="stats">
        <div><b>{mio(m.volume)}</b><span>handlet</span></div>
        <div><b>{num(m.traders)}</b><span>handlende</span></div>
        <div><b>{pct1(pr.reduce((s, x) => s + x, 0) - 1)}</b><span>husets margin nu</span></div>
      </section>

      <section className="group rule">
        <h2>Sådan afgøres</h2>
        <p>{m.def.rule}</p>
        <p className="fine">Kilde: {m.def.source} · Afgøres {m.def.closes}</p>
      </section>

      <section className="group">
        <h2>Seneste handler</h2>
        {[...m.trades].reverse().slice(0, 6).map((t, k) => (
          <div className="trow" key={k}>
            <span className={t.who === 'Dig' ? 'me' : ''}>{t.who}</span>
            <span>{t.sell ? 'solgte' : 'købte'} <b className={m.def.outcomes.length === 2 ? (t.i === 0 ? 'ja' : 'nej') : ''}>{m.def.outcomes[t.i]}</b></span>
            <span className="tkr">{kr(t.kr)}</span>
            <span className="fine">{ago(t.t)}</span>
          </div>
        ))}
      </section>

      <section className="group">
        <h2>Kommentarer <span className="fine">sorteret efter træfsikkerhed</span></h2>
        {comments.map((cm, k) => (
          <div className="cmt" key={k}>
            <div className="cwho"><span className="av">{cm.who[0]}</span><b>{cm.who}</b><span className="badge">Træfsikkerhed {cm.score}</span><span className="fine">{cm.ago}</span></div>
            <p>{cm.text}</p>
            <span className="holds">Holder {cm.holds}</span>
          </div>
        ))}
      </section>
      <div style={{ height: multi ? 40 : 120 }} />
      {!multi && !done && (
        <div className="dock">
          <button className="yes" onClick={() => trade(id, 0)}>Køb JA <small><Num value={pr[0]} fmt={ore} /></small></button>
          <button className="no" onClick={() => trade(id, 1)}>Køb NEJ <small><Num value={pr[1]} fmt={ore} /></small></button>
        </div>
      )}
    </div>
  );
}

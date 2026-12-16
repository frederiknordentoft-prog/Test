import { useEffect, useRef, useState } from 'react';
import { COMMENTS, NEWS } from '../data/markets';
import { change24, Point, S, positionsIn, price, prob, useStore, valueOf } from '../state/store';
import { ago, kr, mio, num, ore, pct, pts, signedKr } from '../format';
import { Icon, Num, Seg, useScrolledPast } from '../components/ui';
import { Chart, colorFor, Flow, fmtWhen, Range, RANGES } from '../components/charts';
import { Thumb } from '../components/graphics';
import { Trade } from '../components/cards';

export function MarketScreen({ id, back, trade, sell }: { id: string; back: () => void; trade: Trade; sell: (mid: string, i: number) => void }) {
  useStore();
  const [range, setRange] = useState<Range>('1D');
  const [star, setStar] = useState(false);
  const [at, setAt] = useState<Point | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const past = useScrolledPast(title);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; }, []);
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
  const shown = at ? at.p : p;
  return (
    <div className="scroll-y market">
      <header className={`navbar ${past ? 'solid' : ''}`}>
        <button className="navbtn" onClick={back}><Icon n="back" /> Pulsen</button>
        <span className="navtitle" aria-hidden={!past}>{m.def.short}</span>
        <span className="navr">
          <button className={`iconbtn ${star ? 'on' : ''}`} onClick={() => setStar(!star)} aria-pressed={star} aria-label="Følg marked"><Icon n="star" size={22} on={star} /></button>
          <button className="iconbtn" aria-label="Del"><Icon n="share" size={22} /></button>
        </span>
      </header>
      <div className="pad">
        <div className="mhead">
          <Thumb m={m} size={48} />
          <div>
            <div className="meta">
              {m.def.tale && <span className="livetag"><i className="live" aria-hidden="true" />Live 1. jan.</span>}
              <span>{m.def.cat}</span><span>·</span><span>Afgøres {m.def.closes}</span>
            </div>
            <h1 className="mq-title" ref={title}>{m.def.q}</h1>
          </div>
        </div>
        {multi ? (
          <div className="legend" aria-live="off">
            {lines.map((i) => <span key={i}><i style={{ background: colorFor(m, i) }} />{m.def.outcomes[i]} <b>{pct(shown[i])}</b></span>)}
          </div>
        ) : (
          <div className="bigp">
            <span className="num huge">{pct(shown[0])}</span>
            <span className="lbl">chance</span>
            {!at && <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'dn' : ''}`}>{pts(c)} i dag</span>}
          </div>
        )}
        <p className="fine when2">{at ? fmtWhen(at.t) : done ? `Afgjort: ${m.def.outcomes[m.result!]}` : 'Nu · opdateres ved hver handel'}</p>
      </div>
      <Chart m={m} range={range} lines={lines} pins={pins} onScrub={setAt} />
      <div className="pad">
        <Seg label="Tidsrum" value={range} options={RANGES} onChange={setRange} />
      </div>

      <Flow m={m} />

      {multi && (
        <section className="group">
          {order.map((i) => (
            <div className="olist" key={i}>
              <i className="dotkey" style={{ background: colorFor(m, i) }} aria-hidden="true" />
              <span className="oname">{m.def.outcomes[i]}</span>
              <Num value={p[i]} fmt={pct} className="op" />
              <button className="buyo press" disabled={done} onClick={() => trade(id, i)}>Køb <Num value={pr[i]} fmt={ore} /></button>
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
                <button className="ghost press" onClick={() => sell(id, x.i)}>Sælg</button>
              </div>
            );
          })}
        </section>
      )}

      <section className="stats">
        <div><b>{mio(m.volume)}</b><span>handlet</span></div>
        <div><b>{num(m.traders)}</b><span>handlende</span></div>
        <div><b>{m.def.closes}</b><span>afgøres</span></div>
      </section>

      <section className="group">
        <h2>Seneste handler</h2>
        {[...m.trades].reverse().slice(0, 6).map((t) => (
          <div className={`trow trade ${mounted.current ? 'enter' : ''}`} key={t.id}>
            <span className={`tico ${t.sell ? 'out' : 'in'}`} style={{ ['--c' as string]: colorFor(m, t.i) }}><Icon n={t.sell ? 'out' : 'in'} size={14} /></span>
            <span><span className={t.who === 'Dig' ? 'me' : ''}>{t.who}</span> {t.sell ? 'solgte' : 'købte'} <b>{m.def.outcomes[t.i]}</b></span>
            <span className="tkr">{t.sell ? '−' : '+'}{kr(t.kr)}</span>
            <span className="fine">{ago(t.t)}</span>
          </div>
        ))}
      </section>

      <section className="group rule">
        <h2>Sådan afgøres</h2>
        <p>{m.def.rule}</p>
        <p className="fine">Kilde: {m.def.source}</p>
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
          <button className="yes press" onClick={() => trade(id, 0)}>Køb JA <small><Num value={pr[0]} fmt={ore} /></small></button>
          <button className="no press" onClick={() => trade(id, 1)}>Køb NEJ <small><Num value={pr[1]} fmt={ore} /></small></button>
        </div>
      )}
    </div>
  );
}
